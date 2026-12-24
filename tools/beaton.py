"""Interpret the 1694 x 976 px Beaton Institute illustrated plan, bi-map-216.
Input is pictorial. Use only approximate centre lines, not individual building shapes.
Control targets in the common register.py grid are corresponding junctions or
landmarks. Do not infer 1934 operation or survey precision from the illustration.
"""
from register import lonlat,root,json,np,assets,Image
from shapely.geometry import LineString,Polygon,shape,box,mapping
from shapely import union_all
from scipy.interpolate import RBFInterpolator
assert Image.open(assets/'beaton1934.jpg').size==(1694,976)
data=root/'data'
def load(name):
 return json.loads((data/(name+'.js')).read_text(encoding='utf8').split('=',1)[1].strip(';\n'))
# Downtown intersections. Additional waterfront controls use Battery Point,
# the rail crossing and the industrial waterfront to constrain outer distortion.
control=np.array([
 [625,652,271,937],[630,602,320,891],[676,645,315,988],[682,592,366,943],
 [734,632,345,1021],[750,575,396,978],[811,669,382,1128],[812,626,413,1113],
 [817,571,474,1081],[917,647,429,1189],[922,588,492,1175],
 [982,696,408,1246],[986,658,440,1239],[986,597,505,1224],[968,494,609,1202],
 [1046,666,451,1289],[1084,672,462,1343],[1081,612,526,1329],
 [1128,711,442,1400],[1122,679,474,1393],[1113,622,538,1379],
 [1094,483,689,1346],[968,425,792,1146],[961,300,905,1141],[961,226,1036,1105],
 [402,665,163,716],[751,463,524,916],[753,340,704,820],
 [427,247,673,171],[554,235,718,344],[643,227,803,474],[678,236,844,575],
 [762,230,843,653],[457,113,898,121],[548,158,933,359],[699,188,974,573],
 [245,332,277,10],[366,428,285,237],[586,408,471,664],[834,315,831,852],
 [1215,735,449,1497],[1187,624,590,1482],[1328,770,412,1625],
 [258,210,655,-161],[325,224,657,33],[315,326,440,77],[258,322,408,-121],
 [363,232,670,126],
 [956,200,1064,1089],[954,152,1154,1055],[952,102,1252,1026],
 [895,110,1192,948],[886,60,1282,930],
 [1080,214,1057,1262],[1185,360,895,1460],[1140,396,836,1413],[1072,326,927,1299],
 [1270,495,726,1567],[1298,464,798,1582],
 [1268,560,648,1554],[1335,505,710,1642],[1388,472,758,1684],[1438,438,802,1724],
 [1498,398,874,1810],[1524,382,894,1833],
 [1328,492,736,1612],[1412,424,841,1677],[1482,366,946,1773],[1406,362,1002,1674],
 [1302,636,557,1594],[1408,750,414,1706],[1400,774,393,1691],[1475,818,299,1809]
])
warp=RBFInterpolator(control[:,:2],control[:,2:],smoothing=0)
def trace(s):
 return [lonlat(*q) for q in warp([list(map(float,pt.split(','))) for pt in s.split()])]
source='Beaton Institute · bi-map-216 · August 1934'
def item(g,kind,n,raw):
 return dict(type='Feature',geometry=mapping(g),properties=dict(group=kind,name=n,key='BI34-'+str(len(fs)),src='ST' if kind=='Streets' else '1934',sheets=[1934],pixels=raw,source=source,note='Traced from an illustrated plan. Junctions approximately aligned to the common street grid. Schematic only.'))
fs=[]
# Follow the water edge. Avoid treating decorative ships or the industrial
# illustrations as surveyed footprints. Close the polygon inside the harbour.
coast='35,290 180,290 233,330 242,355 268,374 306,390 334,410 362,435 375,458 394,458 423,448 448,478 494,483 521,472 552,470 590,443 625,425 656,368 673,362 685,396 714,405 755,403 772,369 793,369 819,394 864,395 890,422 960,460 871,440 845,442 800,426 775,435 752,415 735,453 699,465 655,458 626,467 588,493 535,503 522,522 495,577 426,622 401,662 438,684 454,728 485,740 542,737 585,732 674,713 681,697 761,691 789,701 821,703 873,714 983,719 1058,736 1127,749 1174,743 1187,787 1241,809 1335,828 1392,866'
edge=trace(coast)
bank=Polygon(edge+[(-60.24,edge[-1][1]),(-60.24,edge[0][1])]).buffer(0).intersection(box(-60.231,46.09,-60.135,46.183))
# Reuse the same mid-harbour seam as geography.py.
from geography import east
bank=bank.intersection(east)
fs.append(item(bank,'Water','Sydney Harbour',coast))
for row in """George St|525,615 630,602 682,592 750,575 817,571 922,588 986,597 1046,606 1081,612 1113,622 1161,629 1187,624 1260,574 1268,560 1296,536 1335,505 1360,488 1388,472 1414,454 1438,438 1476,414 1498,398 1524,382 1556,360 1598,330
Charlotte St|510,685 625,652 676,645 734,632 812,626 917,647 986,658 1046,666 1084,672 1122,679 1193,692
Esplanade|510,685 526,700 627,686 679,682 739,675 811,669 912,686 982,696 1042,703 1084,706 1128,711 1160,712
Bentinck St|812,608 918,628 987,635 1042,643 1100,652 1118,658 1200,670
South Bentinck St|1200,670 1244,672 1266,672 1302,636 1348,592 1388,554 1438,512
Desbarres St|627,686 625,652 630,602 642,536
Amelia St|679,682 676,645 682,592 694,551
York St|739,675 734,632 750,575 755,505 755,483
Nepean St|739,652 750,608 755,575
Campbell St|625,630 679,620 740,609
Louisa St|556,605 588,554
Pleasant St|578,603 610,552
Cross St|588,554 610,552 630,548
Cossitt St|604,600 630,548
Fairview St|636,559 694,551 712,548
Havelock St|702,516 755,505
Dolbin St|755,505 818,496
Intercolonial St|755,483 819,476
Dodd St|819,476 850,482 906,490 968,494
Dorchester St|811,669 812,626 812,608 817,571 818,518 818,496 819,476
Johnston St|818,518 849,524 910,536 979,548
Kendall St|854,548 912,559
Mitchell St|981,568 1034,578
Pitt St|912,686 917,647 918,628 922,588 910,536 906,490
Prince St|982,696 986,658 987,635 986,597 979,548 968,494 968,425 961,300 961,284 961,267 961,252 961,226
Wentworth St|1042,703 1046,666 1042,643 1046,606 1038,557
Falmouth St|1084,706 1084,672 1081,612 1072,555
Townsend St|1128,711 1122,679 1118,658 1113,622 1105,580 1102,548 1094,483 1083,429 1047,380 1004,335 961,300
Brookland St|1161,629 1154,562 1150,488 1143,422 1143,396
Mackenzie St|1094,483 1150,488
Morrison St|1102,518 1152,532
Hugh St|1102,548 1154,562
Douglas St|1046,574 1105,580
Glenwood St|1161,629 1216,650
Byng Ave|1160,712 1188,690 1200,670 1216,650
Crescent St|1215,735 1236,700 1244,672 1244,642 1260,574
Trinity Ave|1176,580 1234,628
Lorway Ave|1192,550 1252,598
Kings Rd|1160,712 1172,729 1215,735 1280,756 1328,770 1400,774 1475,818 1560,868
Argyle St|1260,574 1284,612 1302,636 1330,668 1368,708 1408,750
Queen St|1284,612 1324,580
Cromarty St|1288,546 1344,548 1388,554
Shandwick St|1318,518 1368,518 1424,518
Tain St|1344,548 1356,518
Ankerville St|1374,552 1388,518
Harrison Ave|1320,656 1368,622
Gritton Ave|1346,684 1396,650
School Ave|1312,720 1358,692
Richardson Ave|1286,704 1328,676
Alexandra St|1400,774 1408,750 1468,714 1528,746
Cottage Rd|1268,560 1284,516 1298,464 1318,430 1346,396 1380,368 1406,362 1440,322
Rockdale Ave|1328,492 1348,474 1368,456 1390,444 1412,424 1452,390 1482,366 1514,340
Beacon St|1335,505 1328,492 1288,482
Woodill St|1360,488 1348,474 1298,464
Milton St|1388,472 1368,456 1314,442
Highland St|1414,454 1390,444
Oxford St|1438,438 1412,424 1362,394
Newbury St|1476,414 1452,390
Spring St|1498,398 1468,380
Grandview St|1524,382 1482,366 1406,362
Grove St|1550,362 1504,348 1430,336
Champlain Ave|1380,368 1420,330
Victoria Rd|240,214 258,210 296,214 325,224 344,226 363,232 427,247 475,241 554,235 604,229 643,227 678,236 699,246 762,230 847,217 961,226
Lingan Rd|457,113 486,132 548,158 612,177 699,188 730,192
Dominion St|315,326 320,276 325,224
Shore Rd|258,322 315,326
Broadway|258,322 256,266 258,210
St Ann St|256,286 318,292
Catherine St|325,224 366,184
St Albans Ave|338,226 378,184
Columbus Ave|363,232 406,186
Matilda St|340,226 334,274
James St|363,232 356,282
Church St|386,238 380,286
Furnace St|416,245 408,296
Jameson St|440,248 430,296
Roberts St|408,274 446,278 486,284 524,284
Ferris St|486,242 478,298
Bryan St|468,244 462,296
Bay St|540,236 532,292
Bay St|540,236 566,174
Henry St|564,234 556,292
Henry St|564,234 612,177
Mt Pleasant St|592,230 578,282
Mt Pleasant St|592,230 626,180
Muggah St|616,228 602,276
Muggah St|616,228 648,182
Hankard St|678,236 699,188
Laurier St|656,232 674,185
Tupper St|696,244 716,190
East St|520,174 562,190
West St|506,188 552,204
Buller St|532,126 574,142
Kitchener St|546,112 588,132
French St|560,104 600,124
Gatacre St|574,98 614,116
Grand Lake Rd|961,226 956,200 955,176 954,152 952,102 950,48
Vulcan Ave|880,220 886,180 890,144 895,110 886,60
Margaret St|882,202 956,200
Cornishtown Rd|886,182 955,176 1044,166
Willow St|890,152 954,152
Beech St|895,110 952,102
Ash St|890,82 951,78
Forrest St|886,60 950,58
Richmond St|798,247 850,238 901,242
Mechanic St|912,236 961,236
State St|961,252 1007,249
Davenport Rd|961,267 1037,264
Stornaway St|961,284 1040,281
Sheriff Ave|961,300 1022,300
Ashby Rd|961,236 1026,238 1080,214 1112,188
Sutherland St|956,208 1046,192
Whitney Ave|987,230 1040,281 1072,326 1140,396 1212,448 1270,495
Terrace St|1004,335 1044,310 1072,326
High St|1047,380 1076,366 1102,358
Center St|1192,550 1216,506 1244,468 1270,432
Hospital St|1140,396 1185,360 1220,336
Inglis St|1047,380 1098,426 1122,470
Union St|1143,422 1196,466 1252,516 1276,536
Park St|1044,310 1106,368 1143,422 1206,476 1266,522
Howe St|1078,299 1152,368 1210,418
St Peters Rd|952,102 1028,158 1080,214 1146,304 1185,360 1244,418 1298,464
Royal Ave|1104,234 1180,318 1220,356 1274,404
Rigby Rd|1224,458 1280,492""".splitlines():
 n,s=row.split('|')
 line=LineString(trace(s))
 if line.intersects(bank):
  print('Hold for shore review',n)
  continue
 fs.append(item(line,'Streets',n,s))
for name,s in [('Sydney & Louisburg Railway','658,380 736,331 840,325 830,279 762,230 705,175 748,42'),('Railway across Prince','749,42 706,175 834,279 895,359 961,445 1090,503'),('Waterfront railway','410,662 500,578 629,484 751,463 860,452 978,468')]:
 fs.append(item(LineString(trace(s)),'Rail',name,s))
for x,y,x2,y2 in [(686,701,684,737),(763,692,761,727),(848,710,851,743),(929,719,932,746),(980,721,985,741),(1042,733,1045,750)]:
 s=f'{x},{y} {x2},{y2}'
 fs.append(item(LineString(trace(s)),'Docks','Wharf symbol',s))
wet=union_all([shape(f['geometry']) for f in load('historic')['features'] if f['properties']['group']=='Water' and 'Polygon' in f['geometry']['type']])
context=wet.difference(box(-61,bank.bounds[1],-60,bank.bounds[3]).intersection(east))
outer=item(context,'Water','Harbour · reference only','')
outer['properties'].update(src='NT',source='NRCan 011K01 · 1988–96',context=True,note='Outside the illustrated plan. Other dates unverified.')
print('1934 features',len(fs),bank.geom_type,bank.bounds)
(data/'beatonAtlas.js').write_text('window.beatonAtlas='+json.dumps(dict(features=fs,context=[outer]),separators=(',',':'))+';',encoding='utf8')
