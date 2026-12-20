from register import *
# Interpretation of the 1:2000 2006 index mosaic, image scaled to 1200 x 1154.
fs=[]
def mark(group,name,s,ty='Polygon'):
 pts=[lonlat(*map(int,t.split(','))) for t in s.split()]
 if ty=='Polygon':pts=[pts+[pts[0]]]
 fs.append(dict(type='Feature',properties=dict(name=name,group=group,src='AIR',site=True,key='A06-'+str(len(fs)+1),note='Approximate trace of visible 2006 surface. Earlier use and removal date unverified.',pixels=s),geometry=dict(type=ty,coordinates=pts)))
mark('Water','Sydney Harbour · shoreline','0,0 340,0 297,52 244,93 239,141 325,192 332,267 309,294 275,306 202,347 136,402 90,519 126,570 204,606 373,678 487,715 531,759 598,819 600,880 559,905 498,867 461,783 396,731 323,747 252,723 221,672 166,709 157,805 222,922 273,985 322,1059 360,1154 0,1154')
mark('Water','Industrial inlet','276,307 333,265 355,339 384,381 384,414 291,373')
mark('Water','South pond','556,916 705,844 720,907 698,943 704,975 668,1035 650,1154 582,1154 585,1003')
mark('Ground','Cleared mill band','474,524 565,460 632,555 707,700 749,752 624,817 520,671')
mark('Ground','North industrial ground','333,217 445,224 515,320 557,453 480,492 387,355')
mark('Ground','Western fill and quarry','103,515 143,410 253,324 305,403 250,479 231,541 263,628 184,589')
mark('Ground','East works clearing','927,660 1197,620 1198,762 1000,850 945,788 906,701')
mark('Ground','Southern clearing','694,788 847,710 904,790 845,938 800,923 724,854')
for i,s in enumerate(['385,330 400,327 403,339 389,341','729,651 741,643 770,688 757,696','785,681 800,673 813,694 798,701','789,708 815,695 822,706 797,720','638,851 685,826 701,840 650,868','591,445 600,444 601,451 592,453','819,775 829,769 841,790 831,796','870,767 881,781 872,788 861,774','773,670 786,663 789,668 776,675','550,474 561,466 569,480 560,484']):
 mark('Buildings','Roof-like feature '+str(i+1),s)
for n,s in [('Main railway curve','424,179 480,199 532,250 569,354 575,441 616,528 716,603 819,644 963,653 1197,625'),('Adjacent rail alignment','380,174 456,202 515,259 555,360 565,457 606,526 700,608 814,651 925,667 1197,640'),('South junction','793,651 845,706 899,789 857,912 768,1057'),('Harbour loop','412,181 336,173 299,139 303,79 339,50 383,54 409,90 418,148 438,178')]:mark('Rail',n,s,'LineString')
for n,s in [('Plant diagonal','382,350 427,419 470,463 531,553 608,677 717,790 790,885'),('Inside access','469,479 512,531 634,717 720,790'),('Crossing road','504,946 585,900 694,797 851,708 921,680'),('Victoria corridor','749,353 799,439 840,551 842,663 851,706 902,784 945,825'),('Yard approach','119,402 179,384 245,369 307,397 404,441 466,475'),('South access','444,503 493,623 551,694 619,762'),('West approach','479,491 602,445 711,423 790,395')]:mark('Streets',n,s,'LineString')
for s in ['243,98 193,61 182,104','195,62 210,38','192,63 176,96 198,132','184,106 241,91','221,266 284,249','278,308 336,272','126,547 84,526 79,560']:mark('Docks','Waterfront line',s,'LineString')
(root/'data/after.js').write_text('window.after='+json.dumps(dict(type='FeatureCollection',features=fs))+';')
print('2006 records',len(fs))

