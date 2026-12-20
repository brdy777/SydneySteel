"""Build map geography. Source frames are documented pixel grids, never photo pins."""
from register import *
from shapely.geometry import shape,mapping,Polygon,box,LineString
from shapely import STRtree,union_all
from shapely.ops import transform
from collections import Counter
data=root/'data'
def load(name):
 return json.loads((data/(name+'.js')).read_text(encoding='utf8').split('=',1)[1].strip(';\n'))['features']
def write(name,d):
 (data/(name+'.js')).write_text('window.'+name+'='+json.dumps(d,separators=(',',':'))+';',encoding='utf8')
nt=load('historic');ns=load('modern');early=load('early')
def project(x,y):return utm.transform(*TransformerToWeb.transform(x,y))
TransformerToWeb=Transformer.from_crs(4326,3857,always_xy=True)
inverse=Transformer.from_crs(26920,4326,always_xy=True)
def metric(f):return transform(project,shape(f['geometry']))
def item(g,group,name,key,source,note,**kw):
 return dict(type='Feature',geometry=mapping(g),properties=dict(group=group,name=name,key=key,source=source,note=note,**kw))
# Printed coast edges from Nova Scotia Archives 1265, 1639 and 1966.
# Origin and similarity transform into the grid used by register.py.
sheets={
1900:((200,450),.2102706+1.066168j,1123.2923-418.5644j,1265,
'0,688 88,703 148,738 197,795 248,809 318,791 383,807 326,850 418,927 500,806 548,805 616,839 642,836 652,868 687,863 680,814 760,799 816,776 864,755 892,694 937,654 997,665 1080,663 1118,641 1160,665 1219,668 1260,643 1237,605 1200,606 1195,594 1242,596 1270,654 1254,690 1312,709 1343,731 1364,751 1299,740 1256,748 1209,740 1158,735 1122,766 1092,759 1038,786 1004,842 940,865 924,893 936,934 924,991 867,1052 884,1066 898,1102 918,1071 998,1090 1100,1075 1157,1029 1263,966 1331,954 1430,952 1436,1013 1452,1011 1451,949 1580,976 1732,1005 1799,1050'),
1955:((800,500),-.1551568+1.0045703j,1485.0052-211.6504j,1639,
'0,1129 81,1042 197,1024 258,1050 378,1096 445,1066 525,1089 605,1020 641,1006 678,1040 775,965 796,975 792,1034 869,1055 945,1095 1009,1022 1048,903 1119,761 1190,694 1236,769 1157,867 1111,902 1090,959 1113,1006 1090,1110 1106,1143 1185,1131 1237,1133 1289,1095 1360,1096 1364,1035 1447,979 1417,952 1433,929 1465,945 1458,910 1476,891 1524,873 1625,842 1661,811 1771,805 1888,797 1961,817 2053,875 2200,982'),
1978:((400,250),-.8128962+2.0546571j,2370.9589+280.8349j,1966,
'52,1118 120,1113 194,1007 293,992 329,965 345,970 349,1007 365,1004 359,963 384,950 421,932 440,907 455,886 460,919 448,948 510,939 538,897 547,844 537,812 545,757 552,724 553,710 565,688 584,697 581,722 566,732 569,755 551,785 552,801 566,811 582,818 594,854 593,888 600,891 622,873 650,863 664,845 680,834 699,811 696,793 715,755 702,748 702,736 722,737 725,713 748,692 775,669 798,636 838,621 899,596 977,597 1091,649 1204,654 1292,663 1376,709 1410,757')}
# Clip at an interior harbour seam. The opposite bank is independent reference data.
seam=[(-60.231,46.109),(-60.218,46.115),(-60.214,46.12),(-60.209,46.125),(-60.203,46.13),(-60.201,46.135),(-60.203,46.14),(-60.209,46.145),(-60.213,46.15),(-60.213,46.155),(-60.21,46.16),(-60.209,46.17),(-60.211,46.183)]
east=Polygon(seam+[(-60.135,46.183),(-60.135,46.109)])
terrain={};context={}
def parse(s):return [tuple(map(float,q.split(','))) for q in s.split()]
from scipy.interpolate import RBFInterpolator
# 1978 is diagrammatic. Match independent neighbourhood junctions instead of
# extrapolating the four intersections on Prince and Townsend across the city.
controls78=np.array([
[402,666,843,653],[369,711,844,575],[336,797,803,474],[222,875,673,171],
[226,755,898,121],[288,692,933,359],[473,546,1017,1010],[519,507,1036,1105],
[554,616,750,947],[605,703,525,914],[623,855,244,804],[621,807,302,870],[657,661,577,1045],[655,734,396,978],[689,735,345,1021],
[654,791,271,937],[675,799,247,959],[681,767,291,1008],[661,762,315,988],
[692,752,320,1042],[653,714,431,1020],[693,705,413,1113],[705,708,382,1128],
[747,670,408,1246],[718,638,505,1224],[728,648,471,1231],[737,659,440,1239],
[798,621,442,1400],[767,590,538,1379],[775,600,504,1387],
[797,516,750,1332],[671,602,640,1197],[650,510,792,1164]
])
warp=RBFInterpolator(controls78[:,:2],controls78[:,2:],smoothing=130)
for y,(origin,a,b,id,line) in sheets.items():
 def gps(q):
  if y==1978:return lonlat(*warp([q])[0])
  m=complex(*q)*a+b
  return lonlat(m.real,m.imag)
 v=parse(line);edge=list(map(gps,v));leftX=min(i[0] for i in edge)-.06
 poly=Polygon(edge+[(leftX,edge[-1][1]),(leftX,edge[0][1])]).buffer(0).intersection(box(-60.231,46.09,-60.135,46.183))
 poly=poly.intersection(east)
 note='Approximate printed edge. Downtown registration becomes less reliable toward the plant. Outer closure is a rendering boundary.'
 if y==1978:note+=' Schematic street map with substantial distortion. Do not use for measurement.'
 terrain[y]=[item(poly,'Water','Sydney Harbour · '+str(y),'shore-'+str(y),'Nova Scotia Archives · '+str(id),note,src=str(y),pixelOrigin=origin,confidence='schematic' if y==1978 else 'approximate')]
 if y==1978:
  for k,s in enumerate(['530,655 549,642 560,630 594,630 633,617 682,599 648,618 611,657 596,692 567,679','542,610 550,602 563,603 568,618 559,628 545,625']):
   terrain[y].append(item(Polygon(list(map(gps,parse(s)))),'Water',['South pond','Round pond'][k],'pond78-'+str(k),'Nova Scotia Archives · 1966',note,src=str(y)))
 print(y,poly.geom_type,poly.bounds)
water=union_all([shape(f['geometry']) for f in nt if f['properties']['group']=='Water' and 'Polygon' in f['geometry']['type']])
for y in [1900,1955,1978,2006]:
 fs=terrain.get(y,load('after'))
 wet=union_all([shape(f['geometry']) for f in fs if f['properties']['group']=='Water'])
 context[y]=[]
 # Use the federal harbour only outside the latitude range of the traced sheet.
 if y!=2006:
  ys=[wet.bounds[1],wet.bounds[3]]
  rest=water.difference(box(-61,min(ys),-60,max(ys)).intersection(east))
 else:rest=water.difference(box(-60.20900748,46.14,-60.16999252,46.166))
 context[y].append(item(rest,'Water','Harbour · reference only','refwater'+str(y),'NRCan 011K01 · 1988–96','Outside the local trace. Other dates unverified.',src='NT',context=True))
write('terrainAtlas',terrain);write('contextAtlas',context)
