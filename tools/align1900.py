# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1", "pyproj==3.8.0"]
# ///
"""Rebuild the offline review from the preserved NSRN subset and scan observations."""
from pathlib import Path
import csv, json, collections
import numpy as np
from scipy.interpolate import RBFInterpolator
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/alignment'
utm = Transformer.from_crs(4326, 26920, always_xy=True)
roads = json.loads((DATA/'roads.json').read_text())
junctions = collections.defaultdict(set)
for segment, name, line in roads:
    for lon, lat in line:
        junctions[lon, lat].add(name)
points = list(csv.DictReader((DATA/'points.csv').read_text().splitlines()))
for p in points:
    candidates = [xy for xy, names in junctions.items() if {p['street'], p['cross']} <= names]
    assert 1 <= len(candidates) <= 2, (p,candidates)
    coords = np.array(utm.transform(*np.array(candidates).T)).T
    assert np.max(np.ptp(coords, axis=0)) < 8
    p['target'] = coords.mean(axis=0)
    p['lonlat'] = np.mean(candidates,axis=0).tolist()
X = np.array([(float(p['x']),float(p['y'])) for p in points])
Y = np.array([p['target'] for p in points])
train = np.array([p['role']=='fit' for p in points])
def similarity(x,y):
    z = x[:,0] - 1j*x[:,1]
    a,b = np.linalg.lstsq(np.column_stack([z,np.ones(len(z))]),y[:,0]+1j*y[:,1],rcond=None)[0]
    def transform(q):
        m = (q[:,0]-1j*q[:,1])*a+b
        return np.column_stack([m.real,m.imag])
    return transform

def model(x, y, method):
    if method=='similarity':
        return similarity(x,y)
    if method=='affine':
        coef = np.linalg.lstsq(np.c_[x,np.ones(len(x))],y,rcond=None)[0]
        return lambda q: np.c_[q,np.ones(len(q))] @ coef
    return RBFInterpolator(x,y,smoothing=float(method))

def rms(delta):
    return np.sqrt(np.mean(np.sum(delta**2,axis=1)))

def validate(method):
    delta = []
    for i in np.flatnonzero(train):
        mask = train.copy()
        mask[i] = False
        delta.append(model(X[mask],Y[mask],method)(X[i:i+1])[0]-Y[i])
    return np.array(delta)

methods = ['similarity','affine',100000,30000,10000,3000,1000,300]
scores = {k:rms(validate(k)) for k in methods}
best = min(scores,key=scores.get)
warp = model(X[train],Y[train],best)
pred = warp(X)
err = np.linalg.norm(pred-Y,axis=1)
if __name__ == '__main__':
    print(scores, 'Selected', best, 'Check RMS',rms((pred-Y)[~train]))
    for i in np.flatnonzero(~train):
        print(points[i]['street'],points[i]['cross'],round(err[i],1))

def render(transform, folder):
    import subprocess
    width, height = 2953, 2083
    cols, rows = 370, 261
    px, py = np.meshgrid(np.linspace(0,width,cols+1),np.linspace(0,height,rows+1))
    xy = transform(np.column_stack([px.flatten(),py.flatten()])).reshape(rows+1,cols+1,2)
    dx = np.diff(xy,axis=1)/(width/cols)
    dy = np.diff(xy,axis=0)/(height/rows)
    for a,b in [(dx[:-1],dy[:,:-1]),(dx[1:],dy[:,1:])]:
        assert np.all(a[:,:,1]*b[:,:,0]-a[:,:,0]*b[:,:,1]>1), 'Fold in mesh'
    origin = np.array([np.floor(xy[:,:,0].min()),np.ceil(xy[:,:,1].max())])
    scale = np.array([2.,-2.])
    def local(q):
        return ((q-origin)/scale).round(3)
    grid = local(xy)
    w,h = np.ceil(grid.max(axis=(0,1))).astype(int).tolist()
    print('Output',w,h,'origin',origin)
    mesh = dict(w=w,h=h,cols=cols,rows=rows,grid=grid.tolist())
    subprocess.run(['node','tools/warp1900.cjs',str(folder/'plan.webp')],cwd=ROOT,input=json.dumps(mesh),text=True,check=True)
    (folder/'plan.wld').write_text(f'2\n0\n0\n-2\n{origin[0]+1}\n{origin[1]-1}\n')
    return origin, w, h, local

def export():
    import hashlib
    origin, w, h, local = render(warp, DATA)
    def project(line):
        return local(np.column_stack(utm.transform(*np.array(line).T))).round(2).tolist()
    lines = [[name,project(line)] for _,name,line in roads]
    context = json.loads((ROOT/'data/modern.js').read_text(encoding='utf8').split('=',1)[1].strip(';\r\n '))['features']
    coast = []
    for f in context:
        if f['properties']['note'].startswith('Coast') and f['geometry']['type']=='MultiLineString':
            coast.extend(project(line) for line in f['geometry']['coordinates'])
    markers, table = [], []
    for i,p in enumerate(points):
        name = p['street']+' × '+p['cross']
        markers.append(dict(name=name,area=p['district'],test=not train[i],gap=round(float(err[i]),1),
                            pos=local(Y[i]).tolist(),scan=local(pred[i]).tolist()))
        table.append([p['district'],name,p['role'],*X[i],*p['lonlat'],*Y[i].round(2),*pred[i].round(2),round(err[i],2)])
    with (DATA/'residuals.csv').open('w',encoding='utf8',newline='') as f:
        writer = csv.writer(f,lineterminator='\n')
        writer.writerow('district junction role x y longitude latitude targetEast targetNorth mappedEast mappedNorth errorMetres'.split())
        writer.writerows(table)
    payload = dict(lines=lines,coast=coast,markers=markers,width=w,height=h,origin=origin.tolist())
    (DATA/'map.js').write_text('window.reviewMap='+json.dumps(payload,separators=(',',':'))+';\n',encoding='utf8')
    checks = ~train
    summary = ['# Sydney 1900 alignment measurements','',
        'Generated by `uv run tools/align1900.py`. All errors are metres in NAD83 / UTM zone 20N (EPSG 26920).',
        'Each scan coordinate uses the original upper left corner. The north-up derivative uses 2 metres per pixel. The world file gives the centre of the first pixel.',
        '',f'{train.sum()} controls and {checks.sum()} reserved junctions. Selection uses only the controls. Lower error wins. The spline smoothing floor of 300 square pixels limits distortion around closely spaced points.',
        '', '| Model | Leave one control out RMS | Reserved RMS |','|---|---:|---:|']
    for method,score in scores.items():
        label = method if isinstance(method,str) else f'Thin plate spline, smoothing {method}'
        other = model(X[train],Y[train],method)(X[checks])
        summary.append(f'| {label}{" (selected)" if method==best else ""} | {score:.2f} | {rms(other-Y[checks]):.2f} |')
    summary.extend(['','| District | Controls | Checks | Median | RMS | Worst |','|---|---:|---:|---:|---:|---:|'])
    for area in ['All']+list(dict.fromkeys(p['district'] for p in points)):
        mask = np.array([area=='All' or p['district']==area for p in points])
        m = mask & checks
        summary.append(f'| {area} | {sum(mask & train)} | {sum(m)} | {np.median(err[m]):.2f} | {rms(pred[m]-Y[m]):.2f} | {max(err[m]):.2f} |')
    cv = np.linalg.norm(validate(best),axis=1)
    hardest = np.flatnonzero(train)[np.argmax(cv)]
    summary.extend(['',f'Largest leave-one-out miss was {max(cv):.1f} m at {markers[hardest]["name"]}. Sparse areas depend heavily on individual matches.',
       'These are offsets between mapped intersections. Nearby checks share road geometry with controls. Neither the results nor the display resolution imply survey accuracy.',
       '','[Every junction](residuals.csv) · [Source notes and limitations](../../docs/ALIGNMENT.md)','', '## Input fingerprints',''])
    for file in [ROOT/'assets/1265.jpg',DATA/'points.csv',DATA/'roads.json',ROOT/'data/modern.js']:
        content = file.read_bytes()
        if file.suffix!='.jpg':
            content=content.replace(b'\r\n',b'\n')
        summary.append(f'- `{file.name}` SHA256 `{hashlib.sha256(content).hexdigest()}`')
    (DATA/'report.md').write_text('\n'.join(summary)+'\n',encoding='utf8')

if __name__ == '__main__':
    export()
