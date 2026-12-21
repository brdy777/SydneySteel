'use strict'
const library=[],addAsset=(name,file,group,note,url='',key='')=>library.push({name,file,group,note,url,key})
const museum='https://sydneysteelmuseum.ca/gallery/sydney-steel-plant/'
const federal='https://ftp.maps.canada.ca/pub/nrcan_rncan/raster/canmatrix/50k_300dpi/011/k/canmatrix_011k01_tif.zip'
const geo='https://nsgiwa.novascotia.ca/arcgis/rest/services/BASE/'
for(let n of [41,13,34,36,37,6,23,31,49,70,72,...Array.from({length:72},(_,i)=>i+1).filter(i=>![41,13,34,36,37,6,23,31,49,70,72].includes(i))]){
 let item=catalog.find(r=>r.Key==='M'+String(n).padStart(2,'0'))
 addAsset(item.Item.replace(/^Gallery \d+ • /,''),'m'+n+'.jpg',[13,34,36,41].includes(n)?'Aerial views':n>=42&&n<=67?'Mills':n>=19&&n<=33?'Steelmaking':'Plant photographs',item.Key+' · Sydney Steel Museum · '+item['Date or scope']+' · '+item['Research use'],museum,item.Key)
}
for(let k of ['North','North2'])addAsset('Harbourside · '+k,k+'.jpg','Aerial views','Build Nova Scotia · looking north after redevelopment. Capture date unverified.','https://buildns.ca/projects/harbourside-commercial-park/photo-gallery/')
for(let [k,u] of Object.entries({map94:'period.png',air06:'ortho2.jpg',air24:'ortho.jpg',site08:'plan.png'}))
 addAsset(names[k],u,'Registered sheets',({map94:'NRCan 11 K/1, edition 6. Published 2001. General detail 1994, roads 1996, boundaries and names 2000.',site08:'SLR • general registration only. Four control matches, two road checks within about 13–17 m. A tentative bay match misses by 56 m.',air06:'Service Nova Scotia · 1:2,000. Provincial index lists 2006 across 12 tiles.',air24:'Service Nova Scotia · 1:10,000. Four index sheets dated 2024.'})[k],k==='map94'?federal:k==='site08'?catalog[3].URL:geo+'BASE_NSODB_'+(k==='air06'?'2':'10')+'k_WM84/MapServer',k)
addAsset('1934 · Illustrated Sydney plan','beaton1934.jpg','City archive','Beaton Institute · bi-map-216 · August 1934',StreetSources.plans[1934].url)
for(let [id,t] of [[1265,'1900 · Plan of Sydney'],[1361,'1916 · South Charlotte Street'],[1639,'1952–57 · City of Sydney'],[1966,'1978 · Street map'],[1276,'1900 · Coke works design']])addAsset(t,id===1276?'plan.jpg':id+'.jpg','City archive','Nova Scotia Archives · original sheet orientation. Check the cartouche and update dates.','https://archives.novascotia.ca/maps/archives/?ID='+id)
addAsset('2008 · SLR drawing 1','survey.png','Engineering','Original sheet orientation. Blue building symbols reflect the post-closure survey.',catalog[3].URL)
addAsset('1994 · Map source dates','legend.png','Engineering','NRCan printed source note · see date exceptions.',federal)
for(let [k,n,u] of [['records','1987 · Drawing inventory',10],['works','2008 · Harbourside report',4],['modern','2021 · Monitoring report',5],['panel','2006 · Cleanup plan',6]])addAsset(n,k+'.pdf','Engineering',catalog[u-1]['Research use'],catalog[u-1].URL)
references.forEach(a=>addAsset(...a))
for(let [g,list,dir] of [['Landsat',scenes,'observations'],['Sentinel-2',sentinel,'sentinel']])for(let a of list)addAsset(a.date+' · '+a.sensor,dir+'/'+a.year+'.png',g,(g==='Landsat'?'USGS Landsat':'Contains modified Copernicus Sentinel data')+' · '+a.id+' · Broad land change only. Check for cloud and gaps.',a.source)
leads.forEach(([Item,date,note,URL],i)=>catalog.push({Item,Key:'R'+(i+1),'Date or scope':date,URL,Type:'Research','Research use':note}))
const folders=['All assets',...new Set(library.map(a=>a.group)),'Favourites']
const stars=new Set(JSON.parse(localStorage.favs||'[]'))
let expanded=false,collapsed=false,current=-1,subset=[]
$('collection').innerHTML=folders.map(n=>'<option>'+n+'</option>').join('')
function renderCards(){
 const term=$('filter').value.toLowerCase(),group=$('collection').value
 subset=library.map((a,i)=>i).filter(i=>{let a=library[i];return (group==='All assets'||group===a.group||group==='Favourites'&&stars.has(a.file))&&[a.group,a.key,a.name,a.note,a.file].join(' ').toLowerCase().includes(term)})
 $('cards').innerHTML=subset.map(i=>{let a=library[i];return '<button data-i="'+i+'" title="'+esc(a.name)+'">'+(a.file.endsWith('pdf')?'<span class=file>PDF　↗</span>':'<img loading=lazy src="assets/'+a.file+'">')+(stars.has(a.file)?'★ ':'')+esc(a.name)+'</button>'}).join('')||'<p>No matching assets.</p>'
 $('total').textContent=subset.length+' / '+library.length
}
$('cards').onclick=e=>{let b=e.target.closest('button');if(b)view(+b.dataset.i)}
$('filter').oninput=renderCards;$('collection').onchange=renderCards
$('size').oninput=e=>$('cards').style.setProperty('--size',e.target.value+'px')
function resizeDock(){grid.classList.remove('focus');applyDock()}
click('expand',()=>{expanded=!expanded;collapsed=false;resizeDock()});click('collapse',()=>{collapsed=!collapsed;expanded=false;resizeDock()})
function viewByFile(name){let i=library.findIndex(a=>a.file===name);if(i>=0)view(i)}
function nextAsset(d){let list=subset.includes(current)?subset:library.map((_,i)=>i);view(list[(list.indexOf(current)+d+list.length)%list.length])}
function view(i){
 current=i;let a=library[i],pdf=a.file.endsWith('.pdf')
 let url='assets/'+a.file+(a.file==='EPS1980.pdf'?'#page=28':a.file==='CBCL1999.pdf'?'#page=49':a.file==='cbu.pdf'?'#page=148':a.file==='steel.pdf'?'#page=3':a.file==='archive.pdf'?'#page=2':a.file==='history.pdf'?'#page=150':a.file==='panel.pdf'?'#page=41':a.file==='records.pdf'?'#page=10':a.file==='works.pdf'?'#page=8':a.file==='modern.pdf'?'#page=20':'')
 present(a.file,a.name,'<div class=line>'+btn('prev','chevron-left','Previous')+btn('next','chevron-right','Next')+btn('fav','star','Favourite')+(pdf?'':btn('minus','zoom-out','Zoom out')+btn('plus','zoom-in','Zoom in')+btn('fit','maximize','Fit')+btn('rotate','rotate-cw','Rotate'))+'<small>'+esc(a.group)+'　/　'+a.file+'</small><span class=grow></span>'+(names[a.key]?'<button id=overlay class=primary>Compare on map</button>':'')+'<a href="'+url+'" target=_blank title="Open in a new window using the system viewer">Pop out ↗</a>　<a href="'+esc(a.url)+'" target=_blank>Source ↗</a></div>'+(pdf?'<iframe title="PDF preview" src="'+url+'"></iframe>':'<div id=viewer><img id=large src="'+url+'"></div>')+'<p>'+esc(a.note)+'</p><small>Local research copy. Check permissions for publication. Use arrow keys to browse.</small>',()=>view(i),pdf)
 click('prev',()=>nextAsset(-1));click('next',()=>nextAsset(1))
 $('fav').classList.toggle('on',stars.has(a.file))
 click('fav',()=>{stars.has(a.file)?stars.delete(a.file):stars.add(a.file);localStorage.favs=JSON.stringify([...stars]);$('fav').classList.toggle('on',stars.has(a.file));renderCards()})
 if(names[a.key])click('overlay',()=>{showMap();compare=true;setSource(a.key);openTab('Evidence');go('Steelworks')})
 let subjectRecord=locs.find(o=>o.files?.includes(a.file))
 if(subjectRecord){$('prev').parentElement.insertAdjacentHTML('beforeend','<button id=locateSubject>Locate</button>');click('locateSubject',()=>{photoMode='all';photoDetail(subjectRecord,true)})}
 if(pdf)return
 let x=0,y=0,m=1,r=0,v=$('viewer')
 function update(s=1){m=Math.max(.2,Math.min(30,m*s));$('large').style.transform='translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+m+')'}
 v.onwheel=e=>{e.preventDefault();update(e.deltaY>0?.83:1.2)}
 v.onpointerdown=e=>v.setPointerCapture(e.pointerId)
 v.onpointermove=e=>{if(v.hasPointerCapture(e.pointerId)){x+=e.movementX;y+=e.movementY;update()}}
 click('plus',()=>update(1.4));click('minus',()=>update(.71));click('rotate',()=>{r+=90;update()});click('fit',()=>{m=1;r=x=y=0;update()})
}
function setSource(k){showMap();
 ref=k; for(let id of ['split','divider'])$(id).hidden=!(compare&&ref)
 $('divider').style.left=$('split').value+'%';change(year)
}
$('split').oninput=()=>{$('divider').style.left=$('split').value+'%';draw()}
function secondary(p){
 if(tab==='Library'){
 p.innerHTML='<h4>Collections</h4>'+folders.map((n,i)=>row('lib'+i,'folder',n,i===0?library.length:n==='Favourites'?stars.size:library.filter(a=>a.group===n).length)).join('')+'<h4>Project files</h4>'+row('show','folder-open','Open project')+row('register','book-open','Source register',catalog.length)
 folders.forEach((n,i)=>click('lib'+i,()=>{$('collection').value=n;$('filter').value='';collapsed=false;expanded=true;resizeDock();renderCards()}))
 click('show',()=>$('files').click());click('register',()=>search(true))
 }else if(tab==='Evidence'){
 p.innerHTML='<h4>Comparison surface</h4>'+row('none','map','Vectors only')+Object.entries(names).filter(([k])=>['map94','air06','air24','site08'].includes(k)).map(([k,n])=>row(k,'image',n)).join('')+'<h4>Display</h4>'+row('wipe',compare?'check-square':'square','Swipe comparison')+'<p>Opacity</p><input class=field type=range min=0 max=100 id=fade value="'+alpha*100+'"><div class=box>Left is the reconstruction. The evidence on the right has its own date. Drag the divider thumb.<p>Survey sheet alignment is approximate. Some candidate matches differ by over 50 m.</p></div>'+row('records','file','Drawing inventory')
 compareControls(p);for(let k in imgs){if(!$(k))continue;$(k).classList.toggle('on',ref===k);click(k,()=>setSource(k))}
 click('none',()=>{compare=false;setSource('')});click('wipe',()=>{if(ref.startsWith('v')){compare=false;setSource('');return}compare=!compare;setSource(ref||'map94')})
 $('fade').oninput=e=>{alpha=e.target.value/100;compare=false;$('split').hidden=$('divider').hidden=true;draw()}
 click('records',()=>viewByFile('records.pdf'))
 }else if(tab==='Research'){
 p.innerHTML='<h4>Acquisition queue</h4>'+row('log','book','Sources',catalog.length)+row('eng','files','1987 engineering')+'<div class=box>Stage II · Volume 4<p>1992-244/013 - 05<br>1994-004/014 - 05</p>Finding aid pp. 10 and 16. Sheets outstanding.</div><h4>Federal aerial search</h4><p>Sheet 011K01 references NRCan 1994 aerial photography. Original exposures outstanding.</p><a href="https://natural-resources.canada.ca/maps-tools-publications/satellite-elevation-air-photos/air-photos-library/national-air-photo-library" target=_blank>Air photo library ↗</a><h4>Milestones</h4><p>1987–88 · Coke closure dates differ<br>1989 · Electric conversion<br>2000 · Last rail<br>2001 · Liquidation</p><a href="'+esc(catalog[22].URL)+'" target=_blank>Museum chronology ↗</a>'
 for(let [file,title] of [['archive.pdf','Drawing vaults'],['steel.pdf','Steel Project'],['cbu.pdf','Finding aid 117'],['r42-1.jpg','1942 aerial']]){p.insertAdjacentHTML('beforeend',row(file,'file',title));click(file,()=>viewByFile(file))}
 click('log',()=>search(true));click('eng',()=>viewByFile('records.pdf'))
 }else if(tab==='Help')p.innerHTML='<h4>Controls</h4>'+[['Ctrl K','Search'],['Space','Timeline'],['F','Frame selection'],['D','Dark map'],['← →','Browse photos']].map(a=>line(...a)).join('')+'<p>Click a feature to inspect it. Use Years to browse reconstructions, Style to change colours and Photos to show locations. Hold and drag the map to pan. Use the wheel to zoom.</p><h4>Dates</h4><p>Period map uses the last mapped period, with the federal survey for the final steel years. Closest date may use a later historical sheet. Strict dates hides unmatched periods. 1955 indexes the 1952–57 sheet.</p><h4>Attribution</h4><p>NRCan NTDB 011K01. Contains information licensed under the Open Government Licence – Nova Scotia. Microsoft Canadian Building Footprints under ODbL. Leaflet and Lucide.</p>'
}
function extendDetail(){
 const a=$('extra');if(!a)return
 const p=selection?.properties
 if(p?.photos){
 a.innerHTML=row('evidenceDoc','book-open',p.zone?'2006 study zones':'1979 source plan')+(p.zone?row('areaText','book','1999 assessment'):'')+'<h4>Related images · location unverified</h4>'
 click('evidenceDoc',()=>viewByFile(p.zone?'panel.pdf':'EPS1980.pdf'))
 if(p.zone)click('areaText',()=>viewByFile('CBCL1999.pdf'))
 pictureRows(a,p.photos);return
 }
 if(p?.group==='Streets'){
  const item=StreetSources.source(p,streetSheet(year))
  a.replaceChildren()
  if(item.file){
   a.innerHTML=row('originalScan','scan','Open original layout')
   click('originalScan',()=>viewByFile(item.file))
  }
  return
 }
 const evidenceEra=era
 let files=p?.src==='RN'?[]:p?.src==='SLR'?['survey.png']:p?.src==='NT'?(p.group==='Stacks'?['m34.jpg','m23.jpg','period.png']:p.group==='Rail'?['m36.jpg','m41.jpg','period.png']:['period.png','m41.jpg','m49.jpg']):era===1994?['m34.jpg','m36.jpg','period.png']:evidenceEra===2006?['ortho2.jpg','survey.png']:evidenceEra===2024?['North.jpg','ortho.jpg']:evidenceEra?[{1900:'1265.jpg',1934:'beaton1934.jpg',1955:'1639.jpg',1978:'1966.jpg'}[evidenceEra]]:[]
 a.innerHTML='<h4>Context · verify matches</h4>'+files.map((n,i)=>'<button class=row id=related'+i+'><img width=54 height=36 style="object-fit:cover" src="assets/'+n+'">'+esc(library.find(t=>t.file===n)?.name)+'</button>').join('')
 files.forEach((n,i)=>click('related'+i,()=>viewByFile(n)))
}
function search(register=false){
 dialog(register?'Source register':'Find in project','<input id=find class=field placeholder="Search features, assets, references or places…"><div id=results></div>')
 let q=$('find');q.focus()
 q.oninput=()=>{
  let v=q.value.trim().toLowerCase(),a=[]
  function match(name,i,fn,meta=''){if(a.length<130&&[name,meta].join(' ').toLowerCase().includes(v))a.push({name,i,fn,meta})}
  if(!register){Object.keys(places).forEach(k=>match(k,'map-pin',()=>go(k),'Place'));library.forEach((f,i)=>match(f.name,'image',()=>view(i),f.key));for(let f of visible){match(f.properties.name,'locate',()=>{select(f);fly(f)},f.properties.key);if(a.length>=120)break}}
  for(let r of catalog)match(r.Item,'book',()=>window.open(r.URL,'_blank'),r.Key+' · '+r['Date or scope'])
  $('results').innerHTML=a.map((t,i)=>row('result'+i,t.i,t.name,esc(t.meta))).join('')||'No results in this view.'
  a.forEach((t,i)=>click('result'+i,()=>{$('modal').close();t.fn()}));icons()
 }
 q.oninput()
}
click('cmd',()=>search());renderCards();detail()

