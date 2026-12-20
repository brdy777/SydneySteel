from pathlib import Path
import json,zipfile
root=Path(__file__).resolve().parents[1]
with zipfile.ZipFile(root/'data/Sydney-GIS.zip') as z:
 d=[]
 for f in z.namelist():
  if not f.endswith('.geojson'):continue
  for item in json.loads(z.read(f))['features']:
   p=item['properties']
   item['properties']={'name':p.get('name') or p['feat_desc'],'type':p['feat_desc'],'file':f[:6]}
   d.append(item)
(root/'data/base.js').write_text('window.base='+json.dumps(d,separators=(',',':')))

