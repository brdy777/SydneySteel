from register import *
from pyproj import Transformer
# Manual observations relative to cropped scan origins. Local fit only.
pts=[(-60.19558,46.140911),(-60.194676,46.138093),(-60.193593,46.134608),(-60.192571,46.13842),(-60.191514,46.134926),(-60.183255,46.140178),(-60.198762,46.143745),(-60.193955,46.135736),(-60.194326,46.136965)]
meters=Transformer.from_crs(4326,26920,always_xy=True)
gps=Transformer.from_crs(26920,4326,always_xy=True)
targets=np.array([complex(*meters.transform(*pt)) for pt in pts])
items=[]
def begin(year,coords,origin,fit):
 global y,a,b,base
 y=year;base=origin
 # Fit using the central junctions, independent residuals below.
 z=np.array([complex(x,-v) for x,v in coords])
 a,b=np.linalg.lstsq(np.column_stack((z[fit],np.ones(len(fit)))),targets[fit],rcond=None)[0]
 print(year,'residual m',np.round(abs(z*a+b-targets[:len(z)])),'fit',fit)
def point(x,v):
 m=complex(x,-v)*a+b
 return list(gps.transform(m.real,m.imag))
def add(group,name,s,ty='LineString'):
 c=[point(*map(int,p.split(','))) for p in s.split()]
 if ty=='Polygon':c=[c+[c[0]]]
 if ty=='Point':c=c[0]
 p=dict(name=name,src=str(y),group=group,key='E'+str(y)+'-'+str(len(items)),note='Manual interpretation of a printed symbol or centreline. Approximate, particularly away from downtown.',site=group in ['Industry','Rail'],pixelOrigin=base,pixels=s)
 items.append(dict(type='Feature',geometry=dict(type=ty,coordinates=c),properties=p))
def roads(s):
 for l in s.splitlines():add('Streets',*l.split('|'))
begin(1900,[(700,916),(818,913),(958,907),(817,852),(956,847),(815,572),(562,979),(909,908),(864,910)],(760,450),[0,1,2,3,4,6])
roads("""Charlotte Street|490,1017 562,979 700,916 818,913 958,907 1008,906
Great George Street|454,951 577,896 691,860 817,852 956,847 1030,842
Bentinck Street|702,888 817,882 955,876 1017,872
Esplanade|534,1025 711,947 962,934 1013,932
Prince Street|819,938 817,852 816,753 814,535 811,421 784,340 778,50
Dorchester Street|713,940 690,861 686,770
Townsend Street|962,934 956,847 948,765 944,681
Wentworth Street|864,938 864,910 863,852 861,773
Falmouth Street|909,936 909,853 904,765
Pitt Street|770,940 766,776
Amelia Street|581,1007 531,931
Desbarres Street|527,1024 474,955
Dodd Street|691,776 850,770 982,772
Ritchie Street|690,814 810,812
Douglas Street|910,820 1009,814
Terrace Street|869,603 1000,480
Whitney Avenue|944,532 1094,690
Cornwallis Road|408,360 623,347 782,346 926,372
Inglis Street approach|687,765 809,760 954,760 1024,799
Ferry approach|545,663 580,766 630,869""")
for n,s in [('Railway shops','482,558 537,540 544,555 489,572'),('Blooming mill','342,628 396,612 400,628 347,642'),('Steel mills','213,706 284,686 292,707 223,726'),('Freight house','717,762 776,761 776,768 718,769')]:add('Industry',n,s,'Polygon')
for n,s in [('Hospital','388,992'),('Post office','681,925'),('Rink','787,836'),('Station marker','958,942'),('Church symbol','619,926'),('Shops outbuilding','488,528')]:add('Buildings',n,s,'Point')
add('Rail','Sydney & Louisburg Railway','37,718 225,650 312,600 376,528 407,420 419,257 420,54')
add('Rail','Intercolonial branch','415,350 443,396 531,444 695,530 804,531 864,593 887,755')
add('Rail','Mill sidings','37,764 172,718 293,680 345,631 407,609 482,555 611,539 699,556')
add('Water','Muggah’s Creek · sketch','310,1099 338,997 373,887 489,793 562,766 705,732 820,750 757,692 697,691 706,645 653,595 666,656 608,648 526,663 375,655 328,694 298,752 188,803 101,812 102,851 299,1070','Polygon')
add('Water','Harbour edge','320,1098 451,1070 562,1053 626,995 711,955 875,954 879,1008 891,1008 891,953 967,943 1182,1003 1306,1096')
begin(1955,[(417,528),(540,479),(685,424),(510,407),(657,365),(402,146),(316,636),(633,444),(584,461)],(1830,820),[0,1,2,3,4,6])
roads("""Charlotte Street|277,689 316,636 417,528 540,479 685,424 729,404
George Street|222,654 374,468 510,407 657,365 741,322
Bentinck Street|472,477 726,386
Esplanade|298,709 430,554 692,453 735,437
Townsend Street|692,453 654,358 589,187 527,126 455,84 345,30
Prince Street|551,508 510,407 446,248 402,146 373,59
Dorchester Street|435,552 374,468 332,391
Pitt Street|503,522 433,351
Falmouth Street|648,474 591,337
Wentworth Street|595,490 547,368
Amelia Street|346,661 218,551
Desbarres Street|299,709 178,617
Inglis Street|236,424 121,286 208,165 402,146 522,159
Argyle Street|747,319 778,354 874,448 969,459
Cottage Road|792,221 800,8
Brookland Street|690,312 655,158 635,84
Whitney Avenue|578,22 716,116 789,144
Kings Road|742,457 868,447 976,458 1221,575
Dodd Street|227,466 337,374 470,322""")
add('Buildings','Isle Royale Hotel · indicated','424,549','Point')
add('Buildings','C.N.R. station · indicated','402,336','Point')
add('Water','Creek edge','95,703 110,520 207,437 108,280 183,253 269,284 375,291 458,313')
begin(1978,[(647,612),(679,560),(737,521),(654,533),(714,500),(629,508)],(450,342),[1,2,3,4])
roads("""Prince Street|696,578 650,529 600,476
Townsend Street|748,530 716,497 665,450
Charlotte Street|654,588 679,560 737,521
George Street|630,558 654,533 714,500 741,474
Esplanade|670,603 695,579 752,528
Inglis Street|432,495 494,477 559,479 629,508 680,461
Victoria Road|362,612 388,538 421,443 463,406 497,372
Whitney Avenue|494,372 546,370 671,380 744,381 758,407
Disco Street|466,412 550,425
Cottage Road|741,474 758,407 790,261 866,25
Argyle Street|750,423 873,464
Kings Road|738,540 783,514 872,476 992,484
Alexandra Street|873,464 882,428 982,424 1117,394""")
items=[r for r in items if r['properties']['src']!='1978' or r['properties']['name'] in ['George Street','Charlotte Street','Townsend Street','Prince Street','Esplanade']]
(root/'data/early.js').write_text('window.early='+json.dumps({'type':'FeatureCollection','features':items})+';')

