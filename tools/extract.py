from register import *
import shapefile,io,csv,collections
from shapely.geometry import shape,mapping,box,Polygon
from shapely import get_coordinates
data=root/'data'
city=box(-60.231,46.09,-60.135,46.183)
site=Polygon([lonlat(*x) for x in [(55,50),(450,-40),(612,480),(830,640),(922,814),(834,916),(601,855),(401,714),(35,560)]])
def save(key,rows):
 print(key,len(rows),collections.Counter(i['properties']['group'] for i in rows if i['properties']['site']))
 payload=json.dumps(dict(type='FeatureCollection',features=rows),separators=(',',':'),allow_nan=False)
 (data/(key+'.js')).write_text('window.'+key+'='+payload+';',encoding='utf8')
 with zipfile.ZipFile(data/(key+'.zip'),'w',8) as f:f.writestr(key+'.geojson',payload)
def feat(rows,g,group,name,source,ident,note='',extra=None):
 if g.is_empty:return
 if not g.is_valid:g=g.buffer(0)
 if g.is_empty or not city.intersects(g):return
 if not city.contains(g):g=g.intersection(city)
 if g.is_empty or g.geom_type=='GeometryCollection':return
 props=dict(group=group,name=name,src=source,key=ident,site=bool(g.intersects(site)),note=note)
 if extra:props.update(extra)
 def rnd(co):return [round(float(v),7) if isinstance(v,(int,float)) else rnd(v) for v in co]
 d=mapping(g);d['coordinates']=rnd(d['coordinates'])
 rows.append(dict(type='Feature',properties=props,geometry=d))
period=[]
classes={'water_b':'Water','water_c':'Water','railway':'Rail','buildin':'Buildings','road':'Streets','tank':'Industry','chimney':'Stacks','conveyo':'Industry','crane':'Industry','wharf':'Docks','seawall':'Docks','li_depo':'Ground','so_depo':'Ground','trans_s':'Industry','trans_l':'Power','turntab':'Rail','bridge':'Streets','breakwa':'Docks','vegetat':'Trees','wetland':'Trees','cemeter':'Ground','park_sp':'Trees','tower':'Industry','embankm':'Ground','sport_t':'Ground','mininga':'Ground','pond_pa':'Water'}
names={419319946:'Steel mill · connected halls',419320101:'North mill group',419320102:'South end · east hall',419320105:'South end · long hall',419319632:'High dump · solid waste',419327285:'Liquid waste area',419319575:'Waterfront conveyor',419319674:'Mill yard crane',419319671:'Northern crane',419319673:'Harbour crane'}
with zipfile.ZipFile(assets/'nt.zip') as z:
 for filename in sorted(z.namelist()):
  if not filename.endswith('.shp'):continue
  k=filename[7:-6]
  if k not in classes:continue
  reader=shapefile.Reader(**{ext:io.BytesIO(z.read(filename[:-3]+ext)) for ext in ['shp','shx','dbf']},encoding='latin1')
  for entry in reader.iterShapeRecords(bbox=city.bounds):
   p=entry.record.as_dict();g=shape(entry.shape.__geo_interface__);num=p['ID']
   desc=names.get(num,p['ENTITYNAME'].capitalize())
   if k=='chimney':desc='Chimney '+str(num-419319489).zfill(2)
   note='Cartographic outline. Individual bays and uses are unresolved.' if num in names and k=='buildin' else ''
   if k=='buildin' and g.geom_type=='Point':note='Location only. No dimensions recorded here.'
   if k=='chimney':note='Mapped stack. A marked stack does not prove a furnace was operating.'
   feat(period,g,classes[k],desc,'NT','N'+str(num),note,{'entity':p['ENTITYNAME'],'code':p['ATC']})
assert len(period)>1000
save('historic',period)
modern=[]
with zipfile.ZipFile(data/'city.zip') as z:
 for fn in z.namelist():
  fs=json.loads(z.read(fn))['features'];assert 0<len(fs)<50000
  print(fn,len(fs))
  for n,f in enumerate(fs):
   p=f['properties'];t=p['feat_desc'];g=shape(f['geometry'])
   group={'a6gf':'Rail' if 'RAILROAD' in t else 'Streets','fpca':'Water','h8jb':'Water','t5xr':'Buildings','n7be':'Points','62ap':'Streets'}.get(fn[:4],'Industry')
   feat(modern,g,group,p.get('name') or t,'NS',fn[:9]+'-'+str(n),t)
save('modern',modern)
ms=[]
for i,f in enumerate(json.loads((data/'microsoft.geojson').read_text())['features']):
 feat(ms,shape(f['geometry']),'ML roofs','Detected building','MS','MS'+str(i),'Machine-detected polygon. Image date unknown, source file from 2019. May duplicate or disagree with provincial footprints.')
save('detected',ms)
rows=[]
def marked(group,name,coords,note):
 g={'type':'Polygon','coordinates':[[slr(*q) for q in coords+[coords[0]]]]} if isinstance(coords,list) else {'type':'Point','coordinates':slr(*coords)}
 feat(rows,shape(g),group,name,'SLR','H'+str(len(rows)+1),note)
for name,coords in [('Mills office',(703,319)),('Mills maintenance',(735,322)),('Administration building',(1042,322)),('Truck / train scale',(258,382)),('North substation',(217,210)),('Water tower',(824,236)),('Former static VAR station',(278,417)),('North lunch trailer',(468,431)),('Closed EAF dust landfill',(290,520)),('Mobile repair garage',(774,510)),('Transfer station',(837,541)),('Slag quarry',(150,695)),('Millcreek Environmental Services',(552,303)),('Harbourside Place',(898,177)),('8 bay extension',(774,141)),('South substation',(570,98))]:
 marked('Survey pins',name,coords,'Approximate 2008 label or leader position. Check the original plan before assigning an operating-era name.')
for name,coords in [('Mills area 13',[(496,229),(609,179),(617,222),(744,222),(743,345),(633,331),(497,337)]),('South end 6',[(803,223),(917,219),(918,357),(802,369)]),('Southwest 24',[(665,398),(785,379),(785,421),(762,451),(728,438),(670,473)]),('High dump · study area',[(212,547),(270,546),(271,519),(523,536),(555,479),(661,477),(661,572),(546,602),(392,665),(286,644),(210,602)]),('Warehouse strip',[(618,180),(661,164),(788,170),(789,211),(618,212)])]:
 marked('Survey zones',name,coords,'Interpretive area traced from the 2008 monitoring plan. This is a reference boundary, not a building.')
save('survey',rows)
with (data/'Source-register.csv').open(encoding='utf-8-sig') as f:
 (data/'catalog.js').write_text('window.catalog='+json.dumps(list(csv.DictReader(f)))+';',encoding='utf8')

