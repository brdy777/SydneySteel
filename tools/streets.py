"""Reconstruct named corridors shown on the archive street plans.

Coordinates are in the local registration grid of register.py (about 2.5 m
per unit), not the pixels of a single map. Read street runs, branches and
endpoints on assets/{1265,1639,1966}.jpg. Anchor the shared junctions on
the provincial grid where routes correspond. A line records the approximate
route across blocks, not every bend, separate traffic lane or centre line
in the modern network. Modern features are not imported into these sheets.

Groups below are explicit observations, not inferred start/end dates.
An abbreviation or simplified spelling is used for some street labels.
"""
from pathlib import Path
import collections
import json
from shapely.geometry import shape,box,mapping,LineString
from shapely import STRtree,union_all
from shapely import transform
from register import lonlat
from pyproj import Transformer

data=Path(__file__).resolve().parents[1]/'data'
def read(name):return json.loads((data/(name+'.js')).read_text(encoding='utf8').split('=',1)[1].strip(';\n'))
def write(name,v):(data/(name+'.js')).write_text('window.'+name+'='+json.dumps(v,separators=(',',':'))+';',encoding='utf8')
def rect(a,b,c,d):return box(*lonlat(a,d),*lonlat(c,b))
mt=Transformer.from_crs(4326,26920,always_xy=True).transform
def m(g):return transform(g,mt,interleaved=False)

archives={1900:1265,1955:1639,1978:1966}
all3=[1900,1955,1978]
mid=[1955,1978]
streets=[]
def routes(years,area,rows):
    for row in rows.strip().splitlines():
        name,points=row.split('|')
        path=[lonlat(*map(int,q.split(','))) for q in points.split()]
        line=LineString(path)
        assert line.is_simple and line.length>0, row
        identifier='street-'+name.lower().replace(' ', '-')+'-'+points.split()[0].replace(',','-')+'-'+str(years[0])
        props=dict(name=name,group='Streets',key=identifier,src='ST',sheets=years.copy(),
                   confidence='approximate',district=area,
                   note='Route redrawn from printed junctions in '+area+'. Shared intersections aligned to the provincial grid where identifiable. Bends and endpoints estimated. Street label spelling may be normalized.')
        streets.append(dict(type='Feature',geometry=mapping(line),properties=props))

# Downtown. See the harbour bend below the railway station on all three sheets.
# No traffic islands or auxiliary Prince/Inglis or Townsend/Inglis turns.
routes(all3,'Downtown',"""
Charlotte St|474,1394 490,1467
Bentinck St|504,1387 524,1491
Charlotte St|272,938 315,988 346,1022 373,1054 413,1114 430,1190 441,1239 452,1289 463,1344 474,1394
Esplanade|248,959 291,1009 321,1043 349,1075 382,1129 399,1198 408,1246 420,1296 431,1351 443,1400
Bentinck St|467,1181 472,1232 483,1283 495,1336 504,1387
Prince St|408,1246 441,1239 472,1232 506,1225 543,1217 561,1213 609,1203 640,1197 792,1164 879,1147 905,1141 937,1135 966,1128 983,1125 997,1122 1007,1119 1036,1106
Desbarres St|248,959 272,938 296,917 321,893
Campbell St|296,917 339,968
Amelia St|291,1009 315,988 339,968 367,944 392,922
York St|321,1043 346,1022 396,978 421,956 453,928
Nepean St|349,1075 373,1054 422,1009
Dorchester St|382,1129 413,1114 474,1081
Glebe St|512,1067 483,1032
Pitt St|399,1198 430,1190 467,1181 493,1176 533,1167 551,1161 597,1153
Wentworth St|420,1296 452,1289 483,1283 515,1275
Falmouth St|431,1351 463,1344 495,1336 527,1330 568,1321
Townsend St|443,1400 474,1394 504,1387 538,1380 580,1371 617,1362 653,1354 689,1346 751,1332
Ferry St|432,1020 470,988 484,974 490,968 505,954 510,950
Dodd St|578,1046 583,1086 597,1153 609,1203
Ritchie St|537,1094 583,1086
Dolbin St|484,974 547,1055
Intercolonial St|510,950 578,1046
Douglas St|568,1321 580,1371 590,1416
""")
routes([1900],'Downtown',"""
Matthew St|474,1081 512,1067 530,1061 547,1055 578,1046
Great George St|243,800 321,893 367,944 396,978 422,1009 432,1020 474,1081 493,1176 506,1225 515,1275 527,1330 538,1380 556,1439
""")
routes(mid,'Downtown',"""
Dorchester St|474,1081 512,1067 530,1061 547,1055 578,1046
George St|244,805 254,815 284,849 302,870 321,893 367,944 396,978 422,1009 432,1020 474,1081 493,1176 506,1225 515,1275 527,1330 538,1380 556,1439 582,1477 590,1482 610,1495 636,1529 640,1538 648,1554 664,1584 693,1621 710,1642 730,1666 758,1684 782,1700 802,1724 836,1765 855,1785 874,1810 894,1833 917,1855 945,1877 971,1906 1021,1968
Louisa St|254,815 303,793
Pleasant St|284,849 322,818
Cross St|303,793 322,818 341,839
Cossitt St|302,870 341,839
Desbarres St|321,893 344,870
Fairview St|344,870 392,922 421,956
Havelock St|453,928 490,968
Walker St|487,897 525,935
Ferry St|510,950 525,935
Johnston St|530,1061 537,1094 551,1161 561,1213
Kendall St|522,1116 533,1167
Mitchell St|543,1217 553,1258
Townsend St|751,1332 792,1300 846,1233 907,1156
Brookland St|556,1439 610,1430 623,1428 661,1424 707,1417 747,1409 792,1408 827,1405
Hugh St|617,1362 623,1428
Morrison St|653,1354 661,1424
Mackenzie St|689,1346 694,1373 704,1404 707,1417
Styles Lane|764,1277 712,1292
Dillon St|704,1404 759,1371
Glenwood St|582,1477 610,1430
Byng Ave|470,1458 490,1467 524,1491 590,1482
Trinity Ave|610,1495 685,1449
Lorway Ave|636,1529 694,1455
Cottage Rd|648,1554 690,1561 726,1567 764,1575 798,1582 827,1595 869,1641 891,1654 908,1661 927,1662 1002,1674 1032,1684 1065,1695 1144,1686
Argyle St|640,1538 610,1550 587,1568 557,1594 535,1611 504,1636 481,1654 459,1670 439,1687 414,1706
Rockdale Ave|736,1612 762,1627 789,1644 814,1660 841,1677 864,1692 886,1714 902,1730 924,1752 946,1773 969,1796 994,1821 1019,1846
Beacon St|710,1642 736,1612 764,1575
Woodill St|730,1666 762,1627 798,1582
Milton St|758,1684 789,1644 827,1595
Highland St|782,1700 814,1660
Oxford St|802,1724 841,1677 869,1641
Ingleside St|864,1692 891,1654
Newbury St|855,1785 902,1730
Spring St|874,1810 924,1752
Grandview St|894,1833 946,1773 962,1745 982,1708 1002,1674
Central St|905,1690 962,1745
Champlain Ave|908,1661 982,1708 1010,1724 1039,1742 1081,1766
Grove St|917,1855 969,1796 1010,1724 1032,1684
Harold St|945,1877 994,1821 1039,1742 1065,1695
Common St|971,1906 1019,1846 1081,1766 1144,1686
Cromarty St|664,1584 647,1616 638,1657 628,1696
Shandwick St|693,1621 684,1663 670,1698 660,1735
Tain St|647,1616 684,1663
Ankerville St|638,1657 670,1698
South Bentinck St|524,1491 525,1534 557,1594 588,1646 628,1696 660,1735 686,1767
Queen St|587,1568 610,1596
Harrison Ave|535,1611 588,1678
Gritton Ave|504,1636 558,1705
Kent St|481,1654 513,1698
Court St|459,1670 493,1714
Yendys St|439,1687 472,1731
Haig St|513,1698 493,1714 472,1731 451,1748
Alexandra St|414,1706 427,1726 451,1748 463,1761 457,1789 428,1827 381,1917 349,1999
""")
routes([1955],'Downtown',"""
Esplanade|443,1400 448,1454
Essex St|694,1373 757,1360
Kings Rd|448,1454 429,1501 417,1591 406,1641 393,1691 383,1706 350,1750 299,1809 261,1875 216,1930 144,1985
Alexandra St|393,1691 414,1706
Crescent St|429,1501 525,1534 610,1550
""")
routes([1978],'Downtown',"""
Esplanade|443,1400 470,1458
Crescent St|484,1491 525,1534 610,1550
Kings Rd|470,1458 484,1491 456,1572 414,1706 350,1750 299,1809 261,1875 216,1930 144,1985
""")

# Street plans around Prince, Terrace and High. In 1900 the creek,
# rail sidings and new subdivisions are drawn differently from the later plans.
routes(all3,'Ashby',"""
Terrace St|831,1221 846,1233 872,1254 897,1274 927,1299
Sheriff Ave|905,1141 907,1156 917,1197 925,1237
High St|764,1277 792,1300 818,1321 844,1340 874,1365 905,1390
Whitney Ave|771,1500 836,1413 874,1365 927,1299 973,1242 1022,1235
Davenport Rd|973,1242 978,1182 975,1169 969,1143 966,1128
Center St|685,1449 694,1455 718,1468 744,1482 771,1500 798,1519 831,1541
""")
routes([1900],'Ashby',"""
Cornish Town Rd|848,651 950,808 1017,1009 1036,1106 1077,1216
Grand Lake Rd|1036,1106 1093,1097 1150,1076 1239,1018
Townsend St|751,1332 772,1326
""")
routes(mid,'Ashby',"""
Whitney Ave|726,1567 771,1500
Whitney Ave|1022,1235 1033,1134 1036,1106
Inglis St|793,971 793,1042 792,1164 764,1277 751,1332 757,1360 759,1371 767,1386
Cape Breton St|793,971 845,939 897,903 919,872 921,854 948,835
Victoria Rd|845,621 867,719 912,783 948,835 999,928 1017,1009 1021,1029 1036,1106
Richmond St|982,1038 961,937 919,872
Inverness St|922,946 961,937 999,928
Disco St|879,1147 937,1082 967,1052 982,1038 988,1033 1017,1009
Mechanic St|1007,1119 1001,1089 988,1033
State St|983,1125 975,1095 967,1052
Stornaway St|937,1135 948,1190 957,1230
Union St|664,1548 718,1468 747,1409 767,1386 818,1321 872,1254
Park St|690,1561 744,1482 792,1408 806,1388 844,1340 897,1274 925,1237 943,1232 957,1230 973,1242
Howe St|867,1436 905,1390 958,1324 1026,1238
High St|905,1390 934,1413
St Peters Rd|798,1582 831,1541 895,1460 934,1413 987,1346 1057,1262 1088,1222 1118,1188 1171,1140 1204,1096 1237,1052 1252,1026
Ashby Rd|997,1122 1000,1136 1006,1161 1010,1176 1022,1235 1026,1238 1057,1262 1075,1278 1100,1298 1125,1318 1149,1339 1174,1359 1199,1379
Royal Ave|888,1508 914,1476 952,1428 979,1395 1006,1363 1041,1321 1075,1278 1106,1240 1136,1203
Columbia St|939,1496 977,1449 1004,1416 1031,1383 1065,1340 1100,1298 1131,1260
Cabot St|964,1516 1002,1469 1029,1436 1055,1403 1090,1360 1125,1318 1155,1280
Cartier St|988,1537 1027,1490 1053,1456 1081,1424 1114,1381 1149,1339
Atlantic St|1013,1557 1052,1510 1078,1477 1105,1444 1140,1401 1174,1359
Herbert St|1076,1529 1131,1465 1199,1379
Hospital St|806,1388 827,1405 836,1413 852,1425 867,1436 895,1460 914,1476 939,1496 964,1516 988,1537
Hillview St|888,1508 932,1538
Garden St|979,1395 1004,1416 1029,1436 1053,1456 1078,1477
Rigby Rd|798,1519 825,1477
Sutherland St|1088,1222 1064,1110
Vulcan Ave|1021,1029 1046,1013 1074,992 1134,961 1163,956 1192,948 1222,942 1252,936 1282,930 1364,911
Margaret St|1046,1013 1064,1089
Cornishtown Rd|1074,992 1095,1073 1118,1188
Willow St|1134,961 1154,1055 1164,1124
Spruce St|1163,956 1184,1046 1204,1096 1226,1112 1250,1130
Beech St|1184,912 1192,948 1212,1037
Beech St|1237,1052 1259,1068 1283,1086
Birch St|1210,893 1222,942
Ash St|1238,876 1252,936
Forrest St|1265,859 1282,930 1300,1011
Gray St|1192,1158 1226,1112 1259,1068 1296,1012
Lorne St|1219,1173 1250,1130 1283,1086 1349,995
Lisgard St|1118,1188 1136,1203 1170,1231 1261,1304
Ainsley St|1041,1321 1065,1340 1090,1360 1114,1381 1140,1401 1165,1422
""")
routes([1955],'Ashby',"""
Grand Lake Rd|1036,1106 1064,1089 1095,1073 1154,1055 1184,1046 1212,1037 1252,1026 1300,1011 1349,995 1486,945
""")
routes([1978],'Ashby',"""
Massey Dr|897,903 922,946 932,997 937,1082
Welton St|1036,1106 1064,1089 1095,1073 1154,1055 1184,1046 1212,1037 1252,1026 1300,1011 1349,995 1486,945
""")

# Whitney Pier. The 1900 plan names the north-south road by destination
# ("Low Point Light ... to Lingan"). Do not apply Victoria Rd retroactively.
routes(all3,'Whitney Pier',"""
Furnace St|620,270 649,264 680,258
Roberts St|614,240 619,268 620,270 628,309
Brow St|619,268 598,251
Hankard St|844,576 889,566 909,561 970,547
Laurier St|847,602 914,588 975,573
Tupper St|855,629 919,614 980,600
William St|919,614 914,588 909,561
Gatacre St|1000,214 1009,261 1027,339
French St|968,220 978,269 996,346
Kitchener St|934,228 944,257 953,299 965,353
Buller St|922,305 953,299
""")
routes([1900],'Whitney Pier',"""
Pier Rd|440,77 488,68 511,63 657,33
Road to Low Point Light|650,-35 657,33 663,73 670,126 673,173 680,258 688,297 703,325 734,364 755,396 771,422 788,450 803,475 828,519 844,576 847,602 848,651
Lingan Rd|898,122 901,177 911,246 919,290 922,305 928,334 934,360
Road to Bridgeport|934,360 945,414 955,467 959,489 964,515 970,547 975,573 980,600 988,631
Buller St|953,299 988,290 1017,284
""")
routes(mid,'Whitney Pier',"""
Victoria Rd|615,-298 637,-214 655,-161 663,-140 661,-126 653,-84 651,-64 650,-35 650,-27 651,-17 657,33 660,57 663,73 666,91 670,126 673,173 680,258 688,297 700,322 703,325 719,345 724,351 734,364 737,368 755,396 771,422 788,450 803,475 817,498 828,519 844,576 847,602 845,621
East Broadway|655,-161 701,-178 759,-193 814,-205
McLean St|661,-126 692,-129 743,-139
Borden St|620,-20 620,-56 629,-120 633,-135 623,-160 607,-208
Manse St|573,-123 568,-146 558,-199 547,-256
Mercer St|552,-117 573,-123 633,-135 663,-140
Broadway|408,-121 454,-126 479,-130 509,-136 568,-146 655,-161
Catherine St|650,-35 759,-57 842,-73
Seaview St|653,-84 684,-89 750,-102
Taylor St|495,-27 524,-34 555,-41 582,-47 620,-56 651,-64
Connaught St|501,8 545,-3 585,-12 620,-20 650,-27
St Anns St|479,-130 495,-27 501,8 511,63
MacLeod St|509,-136 524,-34
Shore Rd|408,-121 440,77
Dominion St|440,77 488,68 511,63 657,33
St Albans Ave|660,57 729,42 780,31
Matilda St|663,73 626,81 581,91
Columbus Ave|666,91 733,77 803,61 869,46
James St|547,153 591,142 625,134 634,131 670,126 739,111 812,94 841,88
St Lawrence St|729,42 733,77 739,111 746,155
Neville St|634,131 626,81
Carlin St|636,178 625,134
Church St|612,182 636,178 673,173 746,155 829,136 852,130 898,122
Lingan Rd|985,10 954,57 926,87 898,122 901,177 911,246 919,290 922,305 928,334 934,360 945,414 955,467 959,489 964,515 970,547 975,573 980,600 986,623 988,631
Brooks St|901,177 956,165 989,158
Gatacre St|989,158 1000,214
Gatacre St|1027,339 1033,370 1042,419
French St|956,165 968,220
French St|996,346 1009,400 1013,426
Kitchener St|965,353 976,408 982,434
Gunn St|934,360 965,353 996,346 1027,339
Cameron St|644,235 649,264 658,303
Roberts St|628,309 634,339 641,369 647,398 664,479 670,505
Jameson St|609,311 628,309 658,303 688,297 851,260 880,252 911,246
East St|880,252 889,297 898,341 909,393
West St|851,260 860,303 866,338 868,347 872,368 880,398 890,420
North St|919,290 889,297 860,303
South St|928,334 898,341 868,347
Franklin St|700,322 766,306
Breton St|634,339 703,325
Harvard St|719,345 763,334
Wesley St|737,368 803,351 866,338
Bryan St|590,379 641,369 724,351
Swan St|755,396 811,382 872,368
Ferris St|587,409 647,398 708,381 734,364
Webster St|736,430 771,422 817,413 880,398
Meadow St|736,430 708,381
Fisher St|934,360 909,393 890,420 890,428 878,457 876,485 881,507 884,551 889,566
Bay St|664,479 717,467 731,464 788,450 825,442 890,428 945,414 976,408 1009,400
Henry St|670,505 737,489 803,475 878,457 951,440 982,434
Mt Pleasant St|743,515 817,498 876,485 955,467
Summit St|731,464 737,489 743,515 748,537 756,568
Muggah St|748,537 828,519 859,512 881,507 959,489
Maloney St|899,530 914,527 964,515 1161,468
Currys Lane|956,630 986,623
Frederick St|988,631 1016,624
""")
routes([1978],'Whitney Pier',"""
Gibbons St|842,-73 869,46 898,122
Tupper St|980,600 1073,578
""")

# No road from a later layer is used to fill an older sheet. Reject a route
# when its registered position conflicts with that sheet's reconstructed water.
wet={y:union_all([m(shape(f['geometry'])) for f in read('terrainAtlas')[str(y)]]) for y in all3}
keys=set()
for f in streets:
    g=m(shape(f['geometry']))
    p=f['properties']
    assert p['key'] not in keys, p['key']
    keys.add(p['key'])
    for y in p['sheets']:
        overlap=g.intersection(wet[y]).length
        if y==1978 and p['name']=='Prince St' and 0<overlap<10:
            # The published line crosses the head of South Pond around
            # (1079,850) on the unmodified 1966.jpg. Do not extrapolate a bridge.
            pond=m(shape(read('terrainAtlas')['1978'][1]['geometry']))
            assert g.intersection(wet[y]).difference(pond).length < 0.01
            p['note']+=' The 1978 plan shows a crossing at the head of South Pond. Structure unknown.'
            print('Prince St, 1978 mapped pond crossing', round(overlap,1), 'm reconstructed overlap')
        elif overlap>0:
            raise ValueError(f"{p['key']} overlaps the {y} shoreline by {overlap:.1f} m")
    p['source']='NS Archives '+', '.join(str(archives[k]) for k in p['sheets'])+' / Provincial junction alignment'
for y in all3:
    local=[s for s in streets if y in s['properties']['sheets']]
    lines=[shape(s['geometry']) for s in local]
    lookup=STRtree(lines)
    for i,line in enumerate(lines):
        neighbours=[j for j in lookup.query(line,predicate='intersects') if i!=j]
        assert neighbours, ('isolated line',y,local[i]['properties']['key'])
        for j in neighbours:
            assert line.intersection(lines[j]).length==0, ('duplicate stretch',y,i,j)
    print(y,len(local),'lines,',len(set(s['properties']['name'] for s in local)),'names')

# Modern aliases for federal lines only. Count coverage once where provincial
# buffers meet and avoid duplicate coverage at intersections.
allroads=[];owners=[]
for f in read('modern')['features']:
    p=f['properties']
    if p['group']!='Streets':continue
    name=p['name']
    if not name.endswith((' St',' Ave',' Rd',' Dr',' Terr',' Lane',' Pl')) and name not in ['Esplanade','Broadway']:continue
    allroads.append(m(shape(f['geometry'])));owners.append(name)
tree=STRtree(allroads)
fed=read('historic')['features'];names={}
for f in fed:
    p=f['properties']
    if p['group']!='Streets':continue
    g=m(shape(f['geometry']))
    if g.length<=30:continue
    matches=collections.defaultdict(list)
    for i in tree.query(g.buffer(15)):
        matches[owners[i]].append(g.intersection(allroads[i].buffer(15)))
    candidates=sorted(((name,union_all(parts).length) for name,parts in matches.items()),key=lambda v:-v[1])
    if candidates and candidates[0][1]>.8*g.length and (len(candidates)==1 or candidates[1][1]<.55*g.length):
        names[p['key']]=candidates[0][0]
print('Federal matches',len(names))

# Candidate outlying federal lines, not confirmation of 2006 use.
outer=[]
study=rect(65,0,938,928)
for f in fed:
    p=f['properties']
    if p['key'] in names and not p['site'] and not shape(f['geometry']).intersects(study):
        outer.append(p['key'])
write('streetAtlas',dict(lines=streets,names=names,outer=outer))

