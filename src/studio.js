'use strict'
const icons=()=>lucide.createIcons(),ic=n=>'<i data-lucide="'+n+'"></i>'
const btn=(id,icon,t,txt='')=>'<button id="'+id+'" title="'+t+'" aria-label="'+t+'">'+ic(icon)+txt+'</button>'
const click=(id,fn)=>$(id).onclick=fn
const row=(id,icon,t,n='')=>'<button class=row id="'+id+'">'+ic(icon)+esc(t)+'<small>'+n+'</small></button>'
const line=(x,t)=>'<div class=line><small>'+esc(x)+'</small><b>'+esc(t)+'</b></div>'
let tab='Layers',timer,playing,last=1994
function tell(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',3800)}
function dialog(t,s,wide=false){$('title').textContent=t;$('body').innerHTML=s;$('modal').classList.toggle('wide',wide);$('modal').showModal();icons()}
click('close',()=>$('modal').close())
const stops=[...new Set([1900,1934,1955,1978,1979,1987,1988,1989,1994,1998,2000,2006,2008,2024,now])]
let shortRange=false
const slider=$('slider')
$('year').insertAdjacentHTML('afterend',btn('stepBack','chevron-left','Previous year')+'<input id=timeYear aria-label="Enter year" maxlength=4 inputmode=numeric>'+btn('stepForward','chevron-right','Next year')+'<button id=rangeYears title="Switch between the plant years and full timeline"></button>')
function timelineMarks(){
 const min=shortRange?1987:1900,max=shortRange?2000:now
 slider.min=min;slider.max=max
 $('rangeYears').textContent=shortRange?'Show all years':'Zoom 1987–2000'
 const size=Math.max(140,slider.clientWidth-16),step=shortRange?(size>=520?1:size>=265?2:4):(size>=825?10:size>=330?20:40)
 let list=[min]
 for(let y=min+step;y<max;y+=step)if((max-y)*size/(max-min)>33)list.push(y)
 list.push(max)
 $('ticks').innerHTML=list.map(y=>'<button style="left:'+100*(y-min)/(max-min)+'%" data-tick="'+y+'">'+y+'</button>').join('')
 $('ticks').querySelectorAll('button').forEach(el=>el.onclick=()=>seek(+el.dataset.tick))
 syncYear()
}
function syncYear(){
 slider.value=year
 $('timeYear').value=year
 slider.style.setProperty('--pos',100*(year-slider.min)/(slider.max-slider.min)+'%')
 $('ticks').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.tick===year))
 $('stepBack').disabled=year===1900;$('stepForward').disabled=year===now
}
function seek(y){
 if(playing)$('play').click()
 cancelAnimationFrame(sliderFrame);sliderFrame=0
 change(y);saveView()
}
click('stepBack',()=>seek(year-1));click('stepForward',()=>seek(year+1))
click('rangeYears',()=>{shortRange=!shortRange;timelineMarks();seek(Math.max(+slider.min,Math.min(+slider.max,year)))})
$('timeYear').onfocus=e=>e.target.select()
$('timeYear').onchange=e=>{let n=Number(e.target.value);if(Number.isInteger(n)&&n>=1900&&n<=now)seek(n);else{syncYear();tell('Enter a year from 1900 to '+now)}}
$('timeYear').onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){syncYear();e.target.blur()}}
new ResizeObserver(timelineMarks).observe(slider)
timelineMarks()
const eraTitle=()=>({1900:'1900 · harbour & town',1934:'1934 · illustrated plan',1955:'1952–57 · Sydney',1978:'1978 · street plan',1994:'1988–96 · federal survey',2006:'2006 · cleared site',2024:'Modern · mixed dates'}[era]||'No annual survey')
function openStreetSources(right=false){
 if(playing)$('play').click()
 const y=right?Number(ref.slice(1)):year
 const sheet=right?y:streetSheet(y)
 const records=recordsFor(right?y:era,y,right)
 const selected=right?null:selection?.properties.key
 const title=(right?'Right · ':'')+y
 if(records.some(f=>f.properties.group==='Streets')){
  StreetSources.open({title,records,sheet,selected,message:disabled.has('Streets')?'The street layer is hidden on the map. Showing its source records here.':''})
  return
 }
 // Keep an undated year empty on the map. A reference here never changes the timeline.
 const reference=[2024,2006,1994,1978,1955,1934,1900].find(k=>k<=y||(k===1955&&y>=1952))
 StreetSources.open({title,records:recordsFor(reference,reference,true),sheet:reference,
  message:'No streets are documented specifically for '+y+' in this view. The layout below is for reference only. It is not drawn on your map.'})
}
function change(y){
 year=Math.round(Math.max(1900,Math.min(now,+y)))
 if(shortRange&&(year<1987||year>2000)){shortRange=false;timelineMarks()}
 syncYear();if(window.photodata&&typeof paintPhotos==='function')focusedPhoto=null;$('slider').value=year;$('year').textContent=year;if($('mapTab'))$('mapTab').lastChild.textContent='Map · '+year
 if(ref==='annual')annualSource()
 rebuild()
 $('epoch').textContent=year===1987?'Integrated era':year===1988?'Coke works transition':year===1989?'Electric transition':year===2000?'Last rail':year===2001?'Liquidation':eraTitle()
 $('badge').innerHTML='<b>'+eraTitle()+'</b>　'+(year===2008||pins?'2008 reference · ':'')+(ref?names[ref]:era===1994?'Redrawn map':era===2024?'Mixed vectors':era?'Partial reconstruction':'Evidence gap')
 if(year===1979||planOn&&year>=1987&&year<=2000&&mode!=='strict')$('badge').innerHTML+='<br>1979 layout · approximate'
 if(year>=1987&&year<=2000&&mode!=='strict')$('badge').innerHTML+=' · 2006 zones'
 if(baseFor(era).length)$('badge').innerHTML+='<br>1988–96 reference · outer shore only'
 const splitMaps=compare&&ref.startsWith('v')
 $('badge').insertAdjacentHTML('beforeend','<div class="ss-row"><span>Streets · '+(disabled.has('Streets')?'hidden':streetDate())+'</span><button id="streetSource">'+(splitMaps?'Left sources':'Street sources')+'</button>'+(splitMaps?'<button id="rightSource">Right sources</button>':'')+'</div>')
 click('streetSource',()=>openStreetSources())
 if(splitMaps)click('rightSource',()=>openStreetSources(true))
 $('credit').textContent=era===1934?'Beaton Institute · bi-map-216':era===1994?'Natural Resources Canada · NTDB 011K01':era===2006?'Service Nova Scotia · 2006 imagery':era===2024?'Nova Scotia OGL · Microsoft ODbL':era?'Nova Scotia Archives · manual interpretation':'Source-year filter'

 if(visible.some(f=>f.properties.src==='RN'))$('credit').textContent+=' · NRCan CanVec'
 pane();detail();icons()
}
function frameZoom(z){
 const pref=localStorage.frameChoice||'wide'
 return pref==='keep'?map.getZoom():Math.min(pref==='district'?14:pref==='detail'?17:15,z)
}
function frameOptions(){
 return '<h4>When locating</h4><select class=field id=frameChoice aria-label="Location framing">'+[['wide','Wide · neighbourhood'],['district','Wider · district'],['keep','Keep current zoom'],['detail','Detailed']].map(([v,t])=>'<option value="'+v+'" '+((localStorage.frameChoice||'wide')===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'
}
const places={'Coke works':[46.149,-60.174,16],'Cooling pond':[46.14465,-60.18462,16],'Steelworks':[46.1519,-60.1897,15],'Rail mills':[46.1496,-60.1856,17],'Stack rows':[46.1575,-60.1943,17],'Harbour works':[46.1625,-60.1985,16],'Whitney Pier':[46.1585,-60.179,15],'Downtown':[46.1382,-60.194,16],'Sydney overview':[46.136,-60.186,13]}
function go(s){showMap();let [x,y,z]=places[s];map.setView([x,y],frameZoom(z),{animate:false})}
let sliderFrame=0
$('slider').oninput=e=>{
 if(playing)$('play').click()
 cancelAnimationFrame(sliderFrame)
 sliderFrame=requestAnimationFrame(()=>{sliderFrame=0;change(+$('slider').value)})
}
$('slider').onchange=()=>{if(sliderFrame){cancelAnimationFrame(sliderFrame);sliderFrame=0;change(+$('slider').value)}}
$('mode').onchange=e=>{mode=e.target.value;change(year)}
click('play',()=>{if(playing){clearInterval(playing);playing=null;$('play').innerHTML=ic('play')}else{playing=setInterval(()=>change(shortRange?(year>=2000?1987:year+1):stops.find(x=>x>year)||1900),2400);$('play').innerHTML=ic('pause')}icons()})
const tabs={Layers:'layers',Places:'map-pin',Evidence:'scan',Library:'images',Research:'book-open',Help:'circle-help'}
$('rail').innerHTML=Object.entries(tabs).map(([t,i])=>btn('nav'+t,i,t)).join('')
function openTab(t){if(t==='Library'&&collapsed){collapsed=false;resizeDock()}tab=t;togglePanel('Left',false);pane();icons()}
for(let t in tabs)click('nav'+t,()=>openTab(t))
function pane(){
 for(let t in tabs)$('nav'+t).classList.toggle('on',t===tab)
 $('section').innerHTML=(tab==='Evidence'?'Compare':tab)+btn('fold','panel-left-close','Hide panel')
 click('fold',()=>togglePanel('Left',true))
 for(let key of ['Years','Style','Photos','Evidence'])$(key==='Evidence'?'compare':'menu'+key)?.classList.toggle('on',key===tab)
 let p=$('pane'),scroll=p.dataset.panel===tab?p.scrollTop:0;p.dataset.panel=tab
 if(tab==='Layers'){
 p.innerHTML='<h4>Workspace</h4>'+row('home','factory','Steel plant')+row('town','map','Sydney')+row('referenceBase',baseFor(era).length?'check-square':'square','Outer shoreline')+'<h4>Map layers</h4>'+Object.keys(layers).map((g,i)=>'<button class="row '+(counts[g]?'':'empty')+'" title="'+(counts[g]?'Toggle layer':'No mapped records for this source year. Toggle visibility across years.')+'" data-g="'+g+'">'+ic(disabled.has(g)?'eye-off':'eye')+'<span class=sw style="background:'+(typeof color==='function'?color(g):layers[g])+'"></span>'+g+'<small>'+(counts[g]||0).toLocaleString()+'</small></button>').join('')+'<h4>Reference</h4>'+row('showpins',pins?'check-square':'square','2008 survey')+row('labels',labels?'check-square':'square','Place labels')+row('theme','contrast',theme==='night'?'Light map':'Dark map')+'<div class=box><small>'+eraTitle()+'</small><p>Period map uses the last mapped period. For 1987–2000 it uses the federal survey. Source dates appear on the map.</p></div>'
 $('referenceBase').disabled=mode==='strict'||!contextAtlas[era];$('referenceBase').title='Show the 1988–96 outer harbour bank outside the historic trace.'
 click('referenceBase',()=>{showBase=!showBase;localStorage.showBase=showBase?'on':'off';change(year)})
 click('home',()=>{if(project==='steel')go('Steelworks');else switchProject('steel')});click('town',()=>{if(project==='city')go('Sydney overview');else switchProject('city')});$(project==='city'?'town':'home').classList.add('on')
 p.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{let g=b.dataset.g;if(g==='1979 plan'&&plantHistory[year]){togglePlan();return}disabled.has(g)?disabled.delete(g):disabled.add(g);change(year)})
 click('showpins',()=>{pins=!pins;change(year)});click('labels',()=>{labels=!labels;change(year)});click('theme',()=>{$('dark').click()})
 }else if(tab==='Places'){
 p.innerHTML=frameOptions()+'<h4>Saved views</h4>'+Object.keys(places).map((n,i)=>row('place'+i,'map-pin',n)).join('')
 $('frameChoice').onchange=e=>localStorage.frameChoice=e.target.value
 Object.keys(places).forEach((n,i)=>click('place'+i,()=>go(n)))
 }else if(tab==='Style')styles(p);else if(tab==='Years')years(p);else if(tab==='Photos')photosPane(p);else secondary(p)
 p.scrollTop=scroll
 icons()
}
function detail(){
 let p=$('detail')
 if(!selection){
 let isSteel=era===1994&&project==='steel',photo=isSteel?'m41.jpg':({1994:'period.png',1934:'beaton1934.jpg',1900:'1265.jpg',1955:'1639.jpg',1978:'1966.jpg',2006:'ortho2.jpg',2024:'North.jpg'}[era]||'legend.png')
 p.innerHTML='<img class=hero id=hero src="assets/'+photo+'"><small>'+(isSteel?'Museum M41 · undated aerial':'Reference material')+'</small><h2>'+(isSteel?'Sydney Steel':eraTitle())+'</h2><span class=tag>'+(isSteel?'MIXED SURVEY YEARS':'PARTIAL COVERAGE')+'</span><p>'+(isSteel?'The main mill is mapped as one connected outline. Select a roof, stack or track to inspect the record.':era===2024?'Building detections are older than some roads. Check the source before dating a feature.':'The printed shoreline is approximate. Lighter outer water is reference geography. Their date may differ from this view.')+'</p>'+line('Selected year',year)+line('Source',eraTitle())+(isSteel?line('Plant area records',historic.features.filter(f=>f.properties.site).length)+line('Chimneys in study area',29):'')+row('inspectSource','scan','Compare evidence')+'<div id=extra></div>'
 click('inspectSource',()=>openTab('Evidence'));click('hero',()=>viewByFile(photo))
 }else{
 const f=selection,pv=f.properties,v=prepare(f)
 p.innerHTML='<span class=tag>'+esc(pv.group)+'</span><h2>'+esc(pv.name)+'</h2><p>'+esc(pv.note||'Source geometry. Operating dates and individual functions require corroboration.')+'</p>'+(pv.group==='Streets'?line('Street evidence',pv.validDate||(pv.src==='AIR'?'2006 imagery':streetDate())):'')+line('Source',pv.source||src[pv.src])+(pv.src==='NT'&&streetAtlas.names?.[pv.key]?line('Possible modern name',streetAtlas.names[pv.key]):'')+line('Reference',pv.key)+line('Geometry',f.geometry.type)+(!v.point?line(v.poly?'Mapped area':'Length',Math.round(v.poly?v.area:v.length).toLocaleString()+(v.poly?' m²':' m')):'')+line('Centre',v.center.map(x=>x.toFixed(5)).join(', '))+row('focus','focus','Show surroundings')+row('closeView','zoom-in','Close-up')+'<div id=extra></div>'
 click('focus',()=>fly(f));click('closeView',()=>fly(f,true))
 }
 if(typeof extendDetail==='function')extendDetail()
 if(!selection&&typeof library!=='undefined'&&typeof go==='function')plantPanel(p)
 if(!selection||selection.properties.group==='Streets'){
  const missing=annualStreets(year)&&!counts.Streets
  const summary=document.createElement('section')
  summary.className='street-summary'
  summary.innerHTML='<small>'+year+' · '+(disabled.has('Streets')?'Streets hidden':streetDate())+'</small>'+
   row('streetOriginal','map','Street sources',counts.Streets?.toLocaleString()||'')+
   (missing?'<small>No street records dated specifically to '+year+'. Coverage is incomplete.</small>'+row('referenceStreets','layers','Show period reference'):'')
  p.prepend(summary)
  click('streetOriginal',()=>openStreetSources())
  if(missing)click('referenceStreets',()=>{$('mode').value=mode='asof';disabled.delete('Streets');change(year)})
 }
 icons()
}
function fly(f,close=false){
 showMap();let v=prepare(f)
 if(!close&&localStorage.frameChoice==='keep')return map.panTo(v.center,{animate:false})
 const pad=Math.max(18,Math.round(Math.min(paper.clientWidth,paper.clientHeight)*(close?.09:.20)))
 map.fitBounds([[v.y0,v.x0],[v.y1,v.x1]],{padding:[pad,pad],maxZoom:close?18:frameZoom(17),animate:false})
}
function select(f){focusedPhoto=null;selection=f;detail();draw()}
$('zoom').innerHTML=btn('zin','plus','Zoom in')+btn('zout','minus','Zoom out')+btn('reset','locate-fixed','Frame project')
click('zin',()=>map.zoomIn());click('zout',()=>map.zoomOut());click('reset',()=>go(workspaces[project].focus))
click('clear',()=>select(null));click('files',()=>window.desk?desk.reveal():tell('Open SydneySteel in File Explorer'))
click('open3d',()=>window.desk?desk.open3d():window.open('preview3d.html','_blank'))
map.on('click',e=>{if(compare&&ref&&(ref.startsWith('v')||imgs[ref]?.naturalWidth)&&e.containerPoint.x>paper.clientWidth*$('split').value/100)return tell('Inspect the left side. Drag the divider to reveal more.');if(pickPhoto(e.containerPoint))return;select(picked(e.containerPoint.x,e.containerPoint.y))})
function secondary(p){p.innerHTML='Loading…'}
change(1994)

