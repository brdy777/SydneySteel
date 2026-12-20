# Retrieve public USGS Level-2 surface reflectance renderings and retain capture dates.
import requests,json,time,concurrent.futures,io
from PIL import Image
from pathlib import Path
from datetime import date
import numpy as np
root=Path(__file__).resolve().parents[1]; dest=root/'assets'/'observations';dest.mkdir(exist_ok=True)
bbox='-60.231,46.09,-60.135,46.183'
api='https://planetarycomputer.microsoft.com/api/'
def one(year):
 meta=dest/f'{year}.json'
 if meta.exists() and '_006028_' in json.loads(meta.read_text())['id']:return json.loads(meta.read_text())
 try:
  params=dict(collections='landsat-c2-l2',bbox=bbox,datetime=f'{year}-03-01T00:00:00Z/{year}-11-25T23:59:59Z',limit=100)
  items=requests.get(api+'stac/v1/search',params=params,timeout=25).json()['features']
  for f in sorted([i for i in items if '_006028_' in i['id']],key=lambda i:i['properties']['eo:cloud_cover'])[:12]:
   id=f['id'];prop=f['properties']
   if year>=2013 and id.startswith('LE07'):continue
   if not id.endswith(('T1','T2')):continue
   q=api+'data/v1/item/bbox/'+bbox+'/300x420.png?collection=landsat-c2-l2&item='+id+'&assets=red&assets=green&assets=blue&rescale=7273,16700'
   r=requests.get(q,timeout=25)
   if not r.ok:continue
   img=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGBA'))
   if (img[:,:,3]<255).mean()>.05 or (img[:,:,:3].min(2)>200).mean()>.10:continue
   record=dict(id=id,date=prop['datetime'][:10],year=year,sensor=prop['platform'],cloud=prop['eo:cloud_cover'],url=q,source=api+'stac/v1/collections/landsat-c2-l2/items/'+id)
   (dest/f'{year}.png').write_bytes(r.content);meta.write_text(json.dumps(record));print(year,id,flush=True);return record
  print('No clear selection',year,flush=True)
  if meta.exists():return json.loads(meta.read_text())
 except Exception as e:print(year,str(e)[:100],flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
 list(ex.map(one,range(1982,date.today().year+1)))
 rows=[json.loads(p.read_text()) for p in sorted(dest.glob('*.json'))]
(root/'data/scenes.js').write_text('window.scenes='+json.dumps(rows)+';')
print('Total',len(rows))

