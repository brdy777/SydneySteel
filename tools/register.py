from pathlib import Path
import json,zipfile
import numpy as np
from PIL import Image
from pyproj import Transformer
root=Path(__file__).resolve().parents[1]
assets=root/'assets'
Image.MAX_IMAGE_PIXELS=110000000
left,bottom,right,top=-6702436.0537840864,5802812.7722724751,-6698092.9284193935,5806990.8588733096
tr=Transformer.from_crs(3857,4326,always_xy=True)
utm=Transformer.from_crs(3857,26920,always_xy=True)
bounds=[tr.transform(left,bottom)[::-1],tr.transform(right,top)[::-1]]
print(bounds)
def xy(i,j):return left+(right-left)*i/1200,top-(top-bottom)*j/1154.4
def lonlat(i,j):return list(tr.transform(*xy(i,j)))
a=.33301835542602554+.5321693307073374j
b=625.6627471382131+248.75897465843502j
def slr(i,j):
 z=complex(i,j)*a+b
 return lonlat(z.real,z.imag)
if __name__=='__main__':
 with zipfile.ZipFile(assets/'topo.zip') as z:
  im=Image.open(z.open('011k01_1_1.tif'))
  print(im.tag_v2[33922])
  im.crop((1100,7600,2110,8180)).convert('RGB').save(assets/'legend.png')
  part=im.crop((6200,2600,7400,3700)).convert('RGB')
  def src(x,y):
   u,v=utm.transform(*xy(x/2,y/2))
   return (u-688166.0318538251)/4.2334-6200,(5128681.969390987-v)/4.2334-2600
  out=Image.new('RGB',(2400,2309))
  mesh=[]
  for x in range(0,2400,100):
   for y in range(0,2309,100):
    mesh.append(((x,y,x+100,y+100),src(x,y)+src(x,y+100)+src(x+100,y+100)+src(x+100,y)))
  out=part.transform(out.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
  out.save(assets/'period.png')
  out.resize((1200,1154)).save(assets/'overview.png')
 im=Image.open(assets/'survey.png').convert('RGBA')
 k=im.width/1360
 c=k/2/a;d=-k*b/a
 im=im.transform((2400,2309),Image.Transform.AFFINE,(c.real,-c.imag,d.real,c.imag,c.real,d.imag),Image.Resampling.BICUBIC)
 im.save(assets/'plan.png')

