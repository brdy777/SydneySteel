"""Register Joint Review Panel figure 4 (PDF p.41, rotated 90 degrees, 1.7x)."""
from register import *
from shapely.geometry import Polygon, mapping
# Approximate local similarity, Victoria Road rail crossing and cooling pond centre.
a=complex(750-843,947-653)/complex(408-500,695-395)
def grid(x,y):return a*complex(x-500,y-395)+complex(843,653)
def gps(x,y):
 q=grid(x,y);return lonlat(q.real,q.imag)
def trace(s):
 poly=Polygon([gps(*map(float,t.split(','))) for t in s.split()])
 assert poly.is_valid
 return mapping(poly)
print('Check Victoria Rd / brook',grid(570,519),'vs 912,783')
zones=[
('Domtar','504,404 553,404 681,383 659,405 658,421 679,455 675,483 643,483 639,506 649,520 618,545 601,556 568,504 521,438', [12,13],
 [(1987,'Tar storage','The tar lagoon had been emptied in 1981. Tank storage still occupied this part of the site.'),
 (1988,'Tank removals','CBCL describes demolition of most tanks in early 1988. Counts differ between sections. One tank remained.'),
 (1997,'Tank and tar cell','The 1997 field inventory recorded an open tank and the former lagoon. The tank is not located individually.')]),
('Benzol','679,455 694,443 750,437 759,505 692,513 668,524 665,537 689,554 664,568 618,545 649,520 639,506 643,483 675,483',[12,14],
 [(1987,'Light oil works','The 1983 above-ground tank is described as 23 m in diameter and 16 m high. Its exact position is unresolved.'),
 (1989,'Dismantling','Underground tanks were removed in 1989. Hydraulic shears were used on the plant.'),
 (1997,'Tank inventory','The field survey distinguishes the 1983 benzol tank from another vessel of unknown function.')]),
('Coal and coke','681,383 966,339 971,390 945,402 915,402 887,420 895,470 845,478 845,490 759,505 750,437 694,443 679,455 658,421 659,405',[4,12],
 [(1987,'Storage yards','The northern coal runway covered about nine hectares. A trestle served it. The nearby coke storage area was about 6.3 hectares.'),
 (1988,'Storage winds down','CBCL dates the end of coal runway and coke storage use to 1988. This does not mean the stockpiles had disappeared.'),
 (1997,'Residual piles','Surveyors recorded both coal and coke piles. The unloading structure had already been demolished.'),
 (1998,'Partial removal','Only part of the planned coal and coke removal had been completed by the January 1999 report.')]),
('Coke batteries','665,537 668,524 692,513 759,505 845,490 845,478 895,470 907,468 889,503 872,503 863,517 862,544 717,603 689,554',[4,12,14],
 [(1987,'No. 6 battery','No. 6 had 61 ovens and had resumed partial operation in 1985. No. 5, with 53 ovens, was already shut.'),
 (1988,'Final shutdown','No. 6 closed in February. Dismantling began that spring. A December fire involved wooden cooling grids.'),
 (1989,'Battery demolition','By January the quench tower, blending plant and gas holder had been taken down. Shears arrived in May for batteries 5 and 6.'),
 (1990,'Demolition residue','Work was winding down in May. Cooling grids caught fire in November. The report does not date every removal.'),
 (1997,'Foundations','The field survey found flooded battery basements and a deteriorating by-products building. Two abandoned exhaust stacks were recorded on the site.'),
 (1998,'Further removals','The transfer building, standpipe and steam-line supports were among site-wide removals. Their exact positions are unresolved.')]),
('Mullins Bank vicinity','966,339 1004,332 1044,530 957,562 862,624 700,744 677,639 630,569 614,577 601,556 618,545 664,568 689,554 717,603 862,544 863,517 872,503 889,503 907,468 895,470 887,420 915,402 945,402 971,390',[],
 [(1987,'Coal transfer','The southern part of the site included a rail-served coal bank used into the late 1980s. The larger assessment zone includes other lands.'),
 (1998,'Regraded land','By the 1999 assessment the bank had been stripped, graded and seeded. Exact completion year unknown.')])]
out=[]
for n,(name,path,photos,states) in enumerate(zones,1):
 for i,(start,title,desc) in enumerate(states):
  end=states[i+1][0]-1 if i+1<len(states) else 2000
  props={'from':start,'to':end,'src':'PROJECT','group':'Works areas','name':name+' · '+title,'key':f'CO-{n}-{start}','source':'Joint Review Panel fig. 4 · CBCL 98628B pp. 33, 36–41, 69–70, 75–78','note':desc+' Approximate 2006 study zone, not a footprint. Figure 4 legend used because the prose numbers zones 2–4 differently.','photos':photos,'zone':n,'label':title,'observed':start,'confidence':'regional context','site':True}
  out.append({'type':'Feature','geometry':trace(path),'properties':props})
(root/'data/worksAtlas.js').write_text('window.worksAtlas='+json.dumps(out)+';',encoding='utf8')
print(len(out),'dated area states')

# Environment Canada EPS 5-AR-80-5, fig.2. Pixel coordinates at page width 1100.
control=[(268,302,363,509),(283,294,387,495),(293,308,402,519),(277,319,380,534),(118,226,151,390),(317,109,427,215),(523,613,750,947),(590,423,843,653),(630,510,915,788)]
u=np.array([complex(i,j) for i,j,*_ in control]);v=np.array([complex(i,j) for _,_,i,j in control])
A,B=np.linalg.lstsq(np.column_stack((u,np.ones(len(u)))),v,rcond=None)[0]
print('1979 alignment residuals m',np.round(abs(A*u+B-v)*2.52))
def gps(x,y):
 m=complex(x,y)*A+B
 return lonlat(m.real,m.imag)
from shapely.geometry import Point,LineString
fs=[]
def historic(name,s,photos='',kind='area',note=''):
 if kind=='area':geom=trace(s)
 if kind=='line':geom=mapping(LineString([gps(*map(float,t.split(','))) for t in s.split()]))
 if kind=='symbol':geom=mapping(Point(gps(*map(float,s.split(',')))))
 props=dict(key='EPS-'+str(len(fs)+1),name=name,src='EPS',group='1979 plan',site=True,source='Environment Canada · EPS 5-AR-80-5 · fig. 2, p. 10',photos=[int(i) for i in photos.split()],note=note+' June 1979 layout. Approximate symbol or outline. No later survival implied.',pixels=s,observed=1979,confidence='schematic')
 fs.append(dict(type='Feature',properties=props,geometry=geom))
historic('Furnace block','294,178 300,174 305,183 309,181 315,191 318,189 326,203 320,206 329,219 323,221 317,209 306,213 303,207 307,203 299,185 297,186','6 7 11 19 20 21 34',note='Blast furnace vicinity. See stations 16–19. The 1980s rebuild changed the equipment.')
historic('Open hearth corridor','336,241 351,233 390,305 404,297 424,333 422,335 446,377 437,383 427,364 423,364 409,341 399,345 392,333 398,329 393,321 383,326','22 23 24 25 26 27 28 29 30',note='Open hearth and casting area inferred from alignment and sampling labels. Internal shop divisions unresolved.')
historic('Northwest mill block','456,395 465,389 481,416 489,410 495,421 485,426 495,445 487,449 492,459 484,464 469,437 466,440 454,416 464,410','36 59 60',note='Near the billet mill sampling references 30 and 31.')
historic('Central rolling block','482,394 496,386 506,404 511,402 522,416 527,414 544,443 539,446 553,467 527,481 510,450 503,437','36 42 43 44 45 46 47 48 49 50 51',note='Bloom and rail mill scale pit references 28–29 and 32–33 flank this group.')
historic('Small east hall','547,439 558,433 570,454 559,461','36 37')
historic('South mill group','580,455 590,450 609,489 590,499 591,495 580,500 573,471 585,465','37')
historic('South annex','591,501 603,494 611,511 604,515 612,530 596,539 585,518 577,521 566,499 573,495 579,505 588,500 596,515 600,513','37')
historic('Cross hall','527,482 555,468 565,485 536,501','53 54 55 56',note='Near bar and rod mill scale pit references 26 and 27.')
historic('Southwest long hall','505,485 516,479 550,546 539,552','37')
historic('Parallel long hall','518,478 526,474 540,501 547,498 548,503 544,505 554,526 562,523 572,538 562,544','37')
historic('Short annex','547,494 556,489 564,505 556,510','37')
historic('Cooling pond approach building','513,575 522,571 531,587 521,592')
historic('Ore and coke yard','311,124 336,110 351,135 373,164 398,207 410,239 413,258 393,270 379,249 363,218 345,184 326,154','6 17 34',note='Stockyard east of the furnaces. Drainage references 3 and 4.')
historic('Coal yard','710,444 721,425 738,422 787,418 868,408 878,409 883,423 876,435 851,436 837,430 814,441 783,450 754,449 722,457','12 13')
historic('Southern storage outline','723,574 731,567 786,558 820,545 851,528 855,536 817,590 785,615 737,641 725,640 721,606')
for name,s in [('West battery block','703,526 724,525 724,530 703,532'),('East battery block','740,524 761,522 762,527 740,530'),('Quench area','692,526 699,525 701,533 692,534'),('Cooling area','789,530 801,529 802,534 789,535'),('By-products group','738,546 749,543 750,536 757,535 757,531 774,533 772,548 738,551'),('Benzol west','713,495 719,494 720,490 725,490 725,500 714,502'),('Benzol east','726,484 731,483 733,489 742,488 744,497 727,498'),('North service west','711,466 724,465 725,471 712,472'),('North service east','753,463 775,460 777,467 759,469 759,466 754,467'),('Southern service','726,557 733,557 734,566 726,566')]:
 historic(name,s,'4 12 14',note='Descriptive reference to plan symbols. Exact function uncertain.')
for name,s in [('Harbour conveyor','118,227 317,110'),('Victoria Road','486,74 484,145 491,179 514,220 542,266 586,345 592,402 592,431 605,470 625,505 677,590 696,714'),('Works crossing','369,594 448,558'),('Coal feed alignment','739,429 751,501 727,534'),('Rail corridor','418,309 453,342 498,377 552,407 597,425 648,426 791,408 1034,387'),('Brook alignment','882,446 711,462 698,482 661,484 633,502 616,522 599,583 584,604 552,621 515,632 457,627')]:
 historic(name,s,'13 34 41','line')
for n,pt in enumerate(['268,302','283,294','293,308','277,319','300,96','310,95','678,528','684,533','727,540','733,540','315,216']):
 historic('Circular symbol '+str(n+1),pt,'','symbol','Centre only. Equipment identity unresolved.')
historic('Cooling pond','523,613','','symbol','Stations 34 and 35. Later field inventory in CBCL table 2-15.')
writefile=root/'data/epsAtlas.js'
writefile.write_text('window.epsAtlas='+json.dumps(fs)+';',encoding='utf8')
print(len(fs),'EPS records')
