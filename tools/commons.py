import json,requests,time,html,re
from pathlib import Path
base=Path(__file__).resolve().parents[1]
s=requests.Session()
s.headers['User-Agent']='SydneyAtlasLocalResearch/1.0 (mapping desktop, public metadata)'
out=[]
def request(**args):
 r=s.get('https://commons.wikimedia.org/w/api.php',params={'action':'query','format':'json',**args},timeout=35)
 r.raise_for_status()
 return r.json()['query']
points=request(list='geosearch',gscoord='46.143|-60.192',gsradius=5000,gsnamespace=6,gslimit=500)['geosearch']
def clean(s):
 return ' '.join(html.unescape(re.sub('<[^>]+>','',s)).split())[:380]
for i in range(0,len(points),50):
 group=points[i:i+50]
 pages=request(pageids='|'.join(str(p['pageid']) for p in group),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=800)['pages']
 for pt in group:
  p=pages.get(str(pt['pageid']),{})
  if not p.get('imageinfo'):continue
  if not re.search(r'\.(jpg|jpeg|png|webp)$',pt['title'],re.I):continue
  d=p['imageinfo'][0];m=d.get('extmetadata',{})
  field=lambda x:clean(m.get(x,{}).get('value',''))
  dt=field('DateTimeOriginal')
  y=re.search(r'\b(19\d\d|20[0-2]\d)\b',dt)
  out.append(dict(id=pt['pageid'],name=pt['title'][5:],lat=pt['lat'],lng=pt['lon'],date=dt,year=int(y[1]) if y else None,note=field('ImageDescription'),url=d['descriptionurl'],thumb=d.get('thumburl',d['url']),credit=field('Artist'),license=field('LicenseShortName'),licenseURL=field('LicenseUrl')))
 print(i,len(out),flush=True)
 (base/'data/commons.js').write_text('window.photodata='+json.dumps(out)+';',encoding='utf8')
 time.sleep(1)

