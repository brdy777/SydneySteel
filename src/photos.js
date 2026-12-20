'use strict'
src.AIR='Service Nova Scotia · 2006 index'

let photoMode='off',showHeritage=false,photoHits=[],photoLink='',focusedPhoto=null
const locs=photodata.filter(o=>!/^Sydney[ _]Tar[ _]Pond[ _]No/i.test(o.name)).map(o=>({...o,kind:'Photo',key:'C'+o.id}))
for(const p of stories)locs.push({kind:'History',key:'S'+p.id,name:p.title,lat:p.latitude,lng:p.longitude,note:p.address,year:({25:1901,112:1923})[p.id],url:'https://historicnovascotia.ca/items/show/'+p.id,credit:'Historic Nova Scotia'})
for(let p of heritage)locs.push({kind:'Heritage',key:p.unique_identifier_file_no,name:p.property_name,lat:+p.latitude,lng:+p.longitude,year:parseInt((p.year_built||'').replace('c.',''))||null,registered:+p.notice_of_registration_date.slice(0,4),note:p.civic_address+' · '+(p.year_built?'Build date field '+p.year_built:'Construction date unresolved')+' · registered '+p.notice_of_registration_date.slice(0,4)+'. Registration establishes a site reference, not unchanged fabric or continued use.',url:'https://data.novascotia.ca/d/7pnv-7sdm',credit:'Province of Nova Scotia'})
function eligible(o){
 if(o.kind==='Heritage')return showHeritage&&(mode==='strict'?(year===o.registered||year===o.year):year>=(o.year||o.registered))
 return photoMode==='all'||photoMode==='exact'&&o.year===year||photoMode==='near'&&o.year&&Math.abs(o.year-year)<=5
}
function paintPhotos(){
 photoHits=[]
 const clusters=[],w=paper.clientWidth,h=paper.clientHeight
 for(let o of locs){
  if(!eligible(o)&&o!==focusedPhoto)continue
  let {x,y}=map.latLngToContainerPoint([o.lat,o.lng]);if(x<0||y<0||x>w||y>h)continue
  let a=clusters.find(t=>Math.hypot(x-t.x,y-t.y)<31)
  if(a)a.list.push(o);else clusters.push({x,y,list:[o]})
 }
 for(let a of clusters){
  let {x,y,list}=a,n=list.length,mon=list[0].kind==='Heritage',sel=list.includes(focusedPhoto)
  c.save();c.beginPath();c.arc(x,y,n>1?14:10,0,Math.PI*2);c.fillStyle=sel?'#b43b2c':mon?'#565480':'#0b6a68';c.shadowColor='#17262366';c.shadowBlur=5;c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke();c.fillStyle='white';c.textAlign='center';c.font='bold 11px Segoe UI'
  if(n>1)c.fillText(n,x,y+4)
  else if(mon)c.fillText('H',x,y+4)
  else{c.fillRect(x-5,y-3,10,7);c.fillRect(x-3,y-5,5,3);c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fillStyle='#12645e';c.fill()}
  c.restore();photoHits.push(a)
 }
}
function pickPhoto(pt){
 let a=photoHits.find(q=>Math.hypot(pt.x-q.x,pt.y-q.y)<15)
 if(!a)return false
 if(a.list.length===1)photoDetail(a.list[0]);else photoList(a.list)
 return true
}
function photoList(list){
 $('detail').innerHTML='<h2>'+list.length+' references</h2><p>Coordinates fall within one marker at this zoom.</p>'+row('closer','zoom-in','Zoom in')+list.map((p,i)=>row('loc'+i,'camera',p.name,p.year||'')).join('')
 click('closer',()=>map.setView([list[0].lat,list[0].lng],Math.min(20,map.getZoom()+1)))
 list.forEach((p,i)=>click('loc'+i,()=>photoDetail(p)));icons()
}
function photoDetail(o,zoom=false){
 selection=null;focusedPhoto=o
 if(zoom)showMap();if(zoom)map.setView([o.lat,o.lng],frameZoom(17),{animate:false})
 let d=$('detail'),related=o.kind==='Heritage'?photodata.filter(q=>(q.name+' '+q.note).toLowerCase().includes(o.name.toLowerCase())):[]
 d.innerHTML='<span class=tag>'+esc(o.kind)+'</span><h2>'+esc(o.name)+'</h2>'+line('Date',o.date||o.year||'Unknown')+line('Location',o.lat.toFixed(5)+', '+o.lng.toFixed(5))+'<p>'+esc(o.note)+'</p>'+(o.thumb?'<button class=primary id=preview>Load photo preview</button><p><small>Source geotag • may indicate camera or subject</small></p>':'')+(o.files||[]).map((f,i)=>'<button class=row id=subject'+i+'><img width=60 src="assets/'+f+'">'+esc(library.find(a=>a.file===f)?.name)+'</button>').join('')+'<p><a target=_blank href="'+esc(o.url)+'">View original record ↗</a></p><small>'+esc(o.credit)+' · '+esc(o.license||'Check source terms')+'</small>'+row('goto','map-pin','Show surroundings')+row('photoClose','zoom-in','Close-up')+related.map(q=>row('match'+q.id,'image',q.name,q.year)).join('')+row('nearby','camera','Within 150 metres')
 if(o.thumb)click('preview',()=>{
  present('remote'+o.key,o.name,'<div id=viewer><img id=remote referrerpolicy=no-referrer src="'+esc(o.thumb)+'"></div><p>'+esc(o.credit)+' · '+esc(o.license)+'　<a href="'+esc(o.url)+'" target=_blank>Pop out · original ↗</a></p>',()=>{photoDetail(o);$('preview').click()})
  $('remote').onerror=()=>$('viewer').innerHTML='<p>Preview unavailable. Open the original record below.</p>'
 })
 for(let [i,f] of (o.files||[]).entries())click('subject'+i,()=>viewByFile(f))
 for(let q of related)click('match'+q.id,()=>photoDetail(locs.find(a=>a.id===q.id)))
 click('goto',()=>photoDetail(o,true));click('photoClose',()=>{showMap();map.setView([o.lat,o.lng],18,{animate:false})});click('nearby',()=>photoList(locs.filter(p=>map.distance([o.lat,o.lng],[p.lat,p.lng])<150)))
 icons();draw()
}
function photosPane(p){
 p.innerHTML='<h4>Photo locations</h4><select id=plMode class=field><option value=off>Photos off</option><option value=all>All source dates</option><option value=exact>Selected year</option><option value=near>Within five years</option></select>'+row('herit',showHeritage?'check-square':'square','Heritage sites')+'<p>Teal marks source geotags or site records. Camera positions are unverified. Purple H marks a heritage site. Counts group nearby records.</p><input id=photoFilter class=field placeholder="Find photos and places"><div id=plCount></div><div id=locList></div>'
 $('plMode').value=photoMode
 $('plMode').onchange=e=>{photoMode=e.target.value;focusedPhoto=null;draw();render()}
 click('herit',()=>{showHeritage=!showHeritage;focusedPhoto=null;draw();photosPane(p)})
 function render(){
 let term=$('photoFilter').value.toLowerCase()
 let a=locs.filter(o=>[o.name,o.year,o.note,o.kind].join(' ').toLowerCase().includes(term))
 a.sort((x,y)=>Number(eligible(y))-Number(eligible(x))||Number(y.kind!=='Photo')-Number(x.kind!=='Photo'))
 $('plCount').innerHTML='<small>'+a.filter(eligible).length+' enabled · '+a.length+' indexed</small>'
 $('locList').innerHTML=a.map((o,i)=>row('ph'+i,o.kind==='Photo'?'camera':'map-pin',o.name,o.year||'–')).join('')
 a.forEach((o,i)=>click('ph'+i,()=>photoDetail(o,true)));icons()
 }
 $('photoFilter').oninput=render;render()
}
tabs.Photos='camera'
$('rail').insertAdjacentHTML('afterbegin',btn('navPhotos','camera','Photo locations'))
click('navPhotos',()=>{if(photoMode==='off')photoMode='exact';openTab('Photos');draw()})
$('ticks').insertAdjacentHTML('beforeend','')
icons()

