'use strict'
const $=id=>document.getElementById(id),str=x=>String(x??''),esc=x=>str(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const map=L.map('map',{zoomControl:false,attributionControl:false,zoomAnimation:false,fadeAnimation:false,inertia:true,preferCanvas:true,minZoom:12,maxZoom:20,doubleClickZoom:false}).setView([46.1519,-60.1897],15)
const scope=[[46.14,-60.20900748],[46.166,-60.16999252]],now=new Date().getFullYear()
const layers={'Water':'#74baca','Trees':'#91b699','Ground':'#caa876','Works areas':'#b27639','Survey zones':'#deaf46','Streets':'#c1bbb0','Power':'#9478ba','Rail':'#515364','Docks':'#926957','ML roofs':'#9d9b91','Buildings':'#cc673d','Points':'#9c8879','Industry':'#975435','Stacks':'#e94732','Survey pins':'#a47823'}
const src={1934:'Beaton Institute · bi-map-216',AIR:'Service Nova Scotia · 2006 imagery',NT:'NRCan · 011K01, edition 4.6 · 1988–96',NS:'Nova Scotia · mixed capture dates',MS:'Microsoft · machine extraction, 2019 file',SLR:'SLR · drawing 1 · 2008',1900:'Plan of Sydney · 1900',1955:'Sydney · 1952–57',1978:'Street map · 1978',PROJECT:'Project reconstruction'}
const secondaryRoutes={'Culverts':'#5499a6','Paths':'#b09979','Driveways':'#d4cdbf'}
Object.assign(layers,secondaryRoutes)
for(const {properties:p} of modern.features){
 if(p.group!=='Streets')continue
 if(p.note.startsWith('CULVERT'))p.group='Culverts'
 else if(/^(TRACK|TRAIL|FOOT BRIDGE|BRIDGE - (Trail|Track))/.test(p.note))p.group='Paths'
 else if(p.note==='DRIVEWAY')p.group='Driveways'
}
let project='steel'
let year=1994,mode='asof',theme='paper',labels=true,disabled=new Set(['Points',...Object.keys(secondaryRoutes)]),pins=false,selection=null,ref='',compare=false,alpha=.54,hit=[],frame=0,era='',visible=[],counts={},hover=null,dirty=false
const paper=$('paper'),c=paper.getContext('2d'),cache=new WeakMap(),imgs={}
for(let [k,u] of Object.entries({map94:'period.png',air06:'ortho2.jpg',air24:'ortho.jpg',site08:'plan.png'})){let im=new Image();im.onload=draw;im.src='assets/'+u;imgs[k]=im}
const names={map94:'1994 map',air06:'2006 aerial',air24:'2024 aerial',site08:'2008 survey'}
// Replace the early sketch roads. Each sheet is an independent observation.
const periodData={1934:beatonAtlas.features,1994:historic.features,2006:after.features,2024:modern.features.concat(detected.features)}
contextAtlas[1934]=beatonAtlas.context
for(const y of [1900,1955,1978]){
 const other=early.features.filter(f=>f.properties.src===String(y)&&f.properties.group!=='Streets')
 periodData[y]=other.concat(streetAtlas.lines.filter(f=>f.properties.sheets.includes(y)))
}
const streetSheets={1900:'1900',1934:'1934',1955:'1952–57',1978:'1978',1994:'1988–96',2006:'2006',2024:'mixed modern dates'}
const roadsBySheet={},otherBySheet={}
let showBase=localStorage.showBase!=='off'
for(const y in terrainAtlas)periodData[y]=periodData[y].filter(f=>f.properties.group!=='Water').concat(terrainAtlas[y])
for(const y in contextAtlas)contextAtlas[y]=contextAtlas[y].filter(f=>typeof f!=='string')
for(const [y,records] of Object.entries(periodData)){
 roadsBySheet[y]=records.filter(f=>f.properties.group==='Streets')
 otherBySheet[y]=records.filter(f=>f.properties.group!=='Streets')
}
// A later base selected for imagery or plant history must never supply future streets.
function annualStreets(y){return mode==='strict'||(mode==='dated'&&y<2024)}
function streetSheet(y){
 if(annualStreets(y))return [1900,1934,1978,2006].includes(y)?y:0
 if(y>=2024)return 2024
 if(y>=2006)return 2006
 if(y===2005)return 0
 if(y>=1994)return 1994
 if(y>=1978)return 1978
 if(y>=1952)return 1955
 return y>=1934?1934:1900
}
function recordsFor(base,y,comparison=false){
 const sheet=comparison?base:streetSheet(y)
 const records=(otherBySheet[base]||[]).concat(roadsBySheet[sheet]||[])
 if(y<2005||y>=2024)return records
 // VALDATE records a source observation. CREDATE is an administrative date.
 const exact=annualStreets(y)&&!comparison
 const extra=censusRoads.features.filter(({properties:p})=>
  (exact?p.validYear===y:p.validYear<=y)&&!(sheet===2006&&p.overlapsAir))
 return records.concat(extra)
}
function streetDate(){
 const sheet=streetSheet(year)
 if(year>=2005&&year<=2013&&(annualStreets(year)||year===2005))return year+' · partial coverage'
 if(!sheet)return 'no dated coverage'
 if(sheet===2006)return '2005–'+Math.min(year,2013)+' · partial reference'
 if(sheet===2024)return streetSheets[sheet]
 const annual=[1900,1934,1978].includes(sheet)&&year===sheet
 return streetSheets[sheet]+(annual?' · mapped':' · reference only')
}
function layerEnabled(g){return !disabled.has(g)&&(!(g in secondaryRoutes)||!disabled.has('Streets'))}
function baseFor(y){return showBase&&mode!=='strict'?(contextAtlas[y]||[]):[]}
function choose(){
 const keys=Object.keys(periodData).map(Number).sort((a,b)=>a-b)
 if(mode==='strict')return year>=1952&&year<=1957?1955:[1900,1934,1978,1994,2006].includes(year)?year:0
 if(year>=1987&&year<=2001)return 1994
 // The modern composite is never a substitute for historical evidence.
 if(year>=2024)return 2024
 if(year>=1952&&year<=1957)return 1955
 if(mode==='asof'||mode==='dated')return keys.filter(k=>k<=year).at(-1)
 keys.pop()
 return keys.reduce((a,b)=>Math.abs(year-a)<=Math.abs(year-b)?a:b)
}
function rebuild(){
 era=choose()
 let arr=[...baseFor(era),...worksFor(year),...recordsFor(era,year),...(pins||year===2008?survey.features:[]),...datedFeatures.filter(f=>year>=f.properties.from&&year<=f.properties.to)]
 counts={};for(const f of arr)counts[f.properties.group]=(counts[f.properties.group]||0)+1
 visible=arr.filter(f=>layerEnabled(f.properties.group)).sort((u,v)=>order[u.properties.group]-order[v.properties.group])
 if(selection&&!visible.includes(selection))selection=null
 draw()
}
indexPlant()
layers['1979 plan']='#006b85'
const order=Object.fromEntries(Object.keys(layers).map((k,i)=>[k,i]))
function prepare(f){
 if(cache.has(f))return cache.get(f)
 const g=f.geometry,t=g.type,r=g.coordinates,point=t.includes('Point'),poly=t.includes('Polygon'),ps=t==='Point'?[[r]]:t==='MultiPoint'?[r]:t==='MultiPolygon'?r.flat():t==='LineString'?[r]:r
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,length=0,area=0
 const paths=ps.map(p=>{let last,a=0;return p.map(ll=>{
  let x=ll[0],y=ll[1];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
  if(last){length+=Math.hypot((x-last[0])*77140,(y-last[1])*111160);area+=((last[0]+60.19)*(y-46.15)-(x+60.19)*(last[1]-46.15))*77140*111160/2}
  last=ll;return map.project([y,x],18)
 })})
 const obj={paths,poly,point,x0,x1,y0,y1,center:[(y0+y1)/2,(x0+x1)/2],length,area:Math.abs(area)}
 cache.set(f,obj);return obj
}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(rightSide=false){
 rightSide=rightSide===true
 frame=0;hit=[];if(typeof color!=='function')return
 const w=paper.clientWidth,h=paper.clientHeight,dpr=window.devicePixelRatio||1
 if(!w||!h)return
 if(paper.width!==Math.round(w*dpr)||paper.height!==Math.round(h*dpr)){paper.width=Math.round(w*dpr);paper.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round'
 const z=map.getZoom(),k=2**(z-18),b=map.getBounds(),origin=map.project(map.getCenter(),18),dx=w/2-origin.x*k,dy=h/2-origin.y*k
 const night=theme==='night',ink=night?'#e2e9ef':'#243d46',land=typeof color==='function'?color('Land'):'#eae8dd'
 c.fillStyle=land;c.fillRect(0,0,w,h)
 let stack=[],text=[],roadLabels=[],chosen=[],n=0
 for(let f of visible){
 const v=prepare(f),p=f.properties,g=p.group

 if(paintStyle.mapDetail==='Overview'&&['Points','Power','Stacks','Industry'].includes(g))continue
 if(v.x1<b.getWest()||v.x0>b.getEast()||v.y1<b.getSouth()||v.y0>b.getNorth())continue
 const q=new Path2D(),radius=g==='Stacks'?Math.max(3,Math.min(9,18*k)):g==='Survey pins'?6:z<15?1.5:3
 for(let ring of v.paths){
 let j=0
 for(let pt of ring){let x=pt.x*k+dx,y=pt.y*k+dy;if(v.point){q.moveTo(x+radius,y);q.arc(x,y,radius,0,Math.PI*2)}else if(!j++)q.moveTo(x,y);else q.lineTo(x,y)}
 if(v.poly)q.closePath()
 }
 stack.push([f,v,q,p,g]);n++
 }
 c.setLineDash([])
 function stroke(q,col,size){c.strokeStyle=col;c.lineWidth=size;c.stroke(q)}
 function fill(q,col){c.fillStyle=col;c.fill(q,'evenodd')}
 const streetWidth=p=>{
  const factor=/Arterial|Highway/.test(p.note)?1.42:/Collector/.test(p.note)?1.17:/Resource Access/.test(p.note)?.62:1
  return Math.min(32,Math.max(1.55,5*2**(z-15))*factor)
 }
 let outlined=false
 for(let [f,v,q,p,g] of stack){
 let col=color(g),isArea=v.poly||v.point
 if(g==='Works areas'){
 let tone=['','#926746','#bc803f','#53736e','#b25136','#85719b'][p.zone]
 if(year>=1989)tone=['','#91796c','#967e60','#63837f','#97716b','#827793'][p.zone]
 if(year>=1998)tone='#6a8780'
 tone=paintStyle.custom[g]||tone
 fill(q,tone+'44');stroke(q,tone,1.45)
 }else if(g==='1979 plan'){
 if(isArea)fill(q,col+(v.point?'cc':'26'))
 stroke(q,paintStyle.custom[g]||(night?'#83edef':col),2)
 }else if(['Tanks','Substations','Structure pins'].includes(g)){
 let pt=v.paths[0][0],x=pt.x*k+dx,y=pt.y*k+dy,r=Math.min(9,Math.max(3,4+1.5*(z-15)))
 q=new Path2D()
 if(g==='Tanks')q.arc(x,y,r,0,Math.PI*2)
 else q.rect(x-r,y-r,r*2,r*2)
 fill(q,col);stroke(q,'#fff8ed',1.25)
 let inner=new Path2D()
 if(g==='Tanks')inner.arc(x,y,r*.55,0,Math.PI*2)
 if(g==='Substations'){inner.moveTo(x+r*.4,y-r*.7);inner.lineTo(x-r*.45,y);inner.lineTo(x+r*.4,y);inner.lineTo(x-r*.4,y+r*.7)}
 stroke(inner,'white',1)
 }else if(['Cranes','Conveyors','Wharves'].includes(g)){
 stroke(q,night?'#eee4c6':'#fff9e8',6);stroke(q,col,4)
 if(g!=='Wharves')stroke(q,'#fff5d7',1)
 if(g==='Cranes')for(let path of v.paths)for(let pt of [path[0],path.at(-1)]){c.fillStyle=col;c.fillRect(pt.x*k+dx-3,pt.y*k+dy-3,6,6)}
 }else if(g==='Water'){if(v.poly){fill(q,p.context?col+'aa':col);c.save();c.clip(q,'evenodd');stroke(q,night?'#467782':'#ffffff5a',6);c.restore()}stroke(q,night?'#416d83':'#69a9bc',v.poly?1.1:1.8)}
 else if(g==='Ground'||g==='Trees'||g==='Survey zones'){
 fill(q,g==='Survey zones'?col+'44':col);stroke(q,col,1)
 }else if(g==='Streets'){
 // Draw every outside edge first so internal end caps cannot divide a junction.
 if(!outlined){
  for(const [,,path,info,kind] of stack)if(kind==='Streets')stroke(path,night?'#111f2a':'#b9b5a7',streetWidth(info)+1.65)
  outlined=true
 }
 stroke(q,col,streetWidth(p))
 if(labels&&paintStyle.mapDetail!=='Overview'&&z>=14&&p.name&&!/^(ROAD\b|BRIDGE\b|RAMP\b|DRIVEWAY|TRACK|CULVERT|TRAIL|FOOT BRIDGE|RAILROAD)/i.test(p.name)){
  const size=z>=17?12:10.5
  c.font='600 '+size+'px Segoe UI'
  const need=c.measureText(p.name).width+8
  let best=0,candidate
  for(const path of v.paths)for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],ux=(b.x-a.x)*k,uy=(b.y-a.y)*k,len=Math.hypot(ux,uy)
   if(len<need)continue
   // Place the text on a visible straight span, even when zoomed into a long road.
   const x0=a.x*k+dx,y0=a.y*k+dy
   const t=Math.max(need/2/len,Math.min(1-need/2/len,((w/2-x0)*ux+(h/2-y0)*uy)/(len*len)))
   const x=x0+t*ux,y=y0+t*uy
   if(x<0||y<0||x>w||y>h)continue
   const score=len/(1+Math.hypot(x-w/2,y-h/2)/300)
   if(score<=best)continue
   best=score
   candidate=[p.name,null,size,Math.atan2(uy,ux)+(ux<0?Math.PI:0),x,y]
  }
  if(candidate)roadLabels.push(candidate)
 }
 }else if(g in secondaryRoutes){stroke(q,col,Math.min(10,Math.max(1,2.4*2**(z-15))))}
 else if(g==='Rail'&&!v.point){stroke(q,col,Math.max(1.7,Math.min(8,16*k)));if(z>=15)stroke(q,night?'#293a4c':'#faf6e9',Math.max(.65,Math.min(5,8*k)))}
 else if(g==='Stacks'){fill(q,'#fffcf3');stroke(q,'#a93a26',1.7);let j=v.paths[0][0];c.fillStyle=col;c.beginPath();c.arc(j.x*k+dx,j.y*k+dy,Math.max(1.3,Math.min(5,9*k)),0,Math.PI*2);c.fill()}
 else if(g==='Buildings'||g==='ML roofs'||g==='Points'){
 let paint=p.site&&project==='steel'&&g==='Buildings'?color('Plant roofs'):col
 if(!v.point&&z>=15&&paintStyle.mapDetail==='Detailed'){
 let depth=Math.min(8,2.1*2**((z-15)/2))
 c.save();c.translate(depth*.9,depth);c.shadowColor='#14233144';c.shadowBlur=depth;fill(q,'#17212844');c.restore()
 c.save();c.translate(0,depth*.65);fill(q,p.site?'#914528':'#736d62');c.restore()
 }
 fill(q,paint);if(!v.point&&z>=16){c.save();c.clip(q,'evenodd');c.translate(1,1);stroke(q,'#ffffff69',2.3);c.restore()}
 if(!v.point)stroke(q,p.site&&project==='steel'?'#8a4127':night?'#8796a2':'#817e73',z>15?1:.55)
 }else if(isArea){fill(q,v.poly?col+'88':col);stroke(q,'#fef8e9',1.4)}
 else stroke(q,col,g==='Power'?1.3:2.2)
 hit.push([q,f,isArea]);if(selection===f)chosen.push(q)
 }
 if(labels){
 const label=(s,x,y,r=12)=>text.unshift([s,[x,y],r])
 if(era===1994||era===2024||era===2006){label('W H I T N E Y   P I E R',46.158,-60.1796);label('S Y D N E Y   H A R B O U R',46.156,-60.207,11);label('D O W N T O W N',46.1375,-60.1955,12);label('A S H B Y',46.139,-60.173);label('S Y D N E Y   R I V E R',46.1,-60.221)
 if(z>=14){label(era===1994?'STEEL MILL':era===2006?'CLEARED WORKS':'HARBOURSIDE',46.1495,-60.1863,13);label(era===1994?'High dump':'Former high dump',46.154,-60.199);label(era!==2024?'Muggah Creek':'Open Hearth Park',46.145,-60.1888)}
 }else if(era){for(let f of visible)if(f.properties.src===String(era)&&!['Water','Streets'].includes(f.properties.group))text.push([f.properties.name,prepare(f).center,11])}
 if(z>=16&&era===1994){
 for(let [f,v] of stack){
 let k=f.properties.key,t={N419320101:'North mill group',N419320102:'East hall',N419320105:'Long hall',N419319575:'Conveyor',N419319671:'Crane',N419319674:'Yard crane',N419319632:'Solid waste area'}[k]
 if(!t&&z>=17&&f.properties.site&&plantSymbols[f.properties.entity])t=f.properties.name
 if(t)text.push([t,v.center,11])
 if(z>=18&&f.properties.group==='Stacks')text.push([f.properties.name,[v.center[0]+.000077,v.center[1]],10])
 }
 }
 for(let [f,v] of stack){
 if(z>=16&&f.properties.src==='SLR')text.unshift([f.properties.name,v.center,11])
 if(f.properties.zone&&z>=15)text.unshift([f.properties.label,v.center,11])
 if(f.properties.src==='EPS'&&z>=16&&!v.point)text.unshift([f.properties.name,v.center,11])
 }
 }
 if(ref&&imgs[ref]?.naturalWidth){let box=ref==='annual'?[[46.09,-60.231],[46.183,-60.135]]:scope;let x=map.latLngToContainerPoint([box[1][0],box[0][1]]),y=map.latLngToContainerPoint([box[0][0],box[1][1]])
 c.save();if(compare){c.beginPath();c.rect(w*$('split').value/100,0,w,h);c.clip()}c.globalAlpha=compare?1:alpha;c.drawImage(imgs[ref],x.x,x.y,y.x-x.x,y.y-x.y);c.restore()}
 const used=[],cut=compare&&(ref.startsWith('v')||imgs[ref]?.naturalWidth)?w*$('split').value/100:w
 for(const [s,ll,r,angle=0,sx,sy] of text.concat(roadLabels)){
 const {x,y}=ll?map.latLngToContainerPoint(ll):{x:sx,y:sy}
 if(x<0||y<0||x>cut||y>h)continue
 c.font='600 '+r+'px Segoe UI'
 const half=c.measureText(s).width/2,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle))
 const rx=half*cos+8*sin+4,ry=half*sin+8*cos+2
 if(x<rx||x+rx>cut||y<ry||y+ry>h)continue
 if(used.some(t=>Math.abs(t.x-x)<rx+t.rx&&Math.abs(t.y-y)<ry+t.ry||s===t.s&&Math.hypot(x-t.x,y-t.y)<310))continue
 used.push({x,y,rx,ry,s});c.save();c.translate(x,y);c.rotate(angle)
 c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle=night?'#182634dc':'#fffef3ea';c.strokeText(s,0,0);c.fillStyle=ink;c.fillText(s,0,0);c.restore()}
 for(let q of chosen){stroke(q,'#fff',6);stroke(q,'#007b92',3)}
 if(rightSide)return
 if(typeof paintPhotos==='function'){c.save();if(compare&&(ref.startsWith('v')||imgs[ref]?.naturalWidth)){c.beginPath();c.rect(0,0,w*$('split').value/100,h);c.clip()}paintPhotos();c.restore()}
 if(compare&&ref.startsWith('v'))secondScene(w,h)
 $('status').textContent=n.toLocaleString()+' in view   /   '+visible.length.toLocaleString()+' visible features    ·    '+locs.length+' location records'
 $('scale').textContent='Z'+z+'  •  100 px ≈ '+Math.round(map.distance(map.containerPointToLatLng([0,0]),map.containerPointToLatLng([100,0])))+' m'
}
function picked(x,y){let d=window.devicePixelRatio||1;c.lineWidth=8;for(let j=hit.length-1;j>=0;j--){let [q,f,area]=hit[j];if(area?c.isPointInPath(q,x*d,y*d,'evenodd'):c.isPointInStroke(q,x*d,y*d))return f}return null}
map.on('move resize zoomend',draw)
new ResizeObserver(()=>{map.invalidateSize();draw()}).observe($('stage'))
map.on('mousemove',e=>{$('coords').textContent=e.latlng.lat.toFixed(5)+'° N  '+Math.abs(e.latlng.lng).toFixed(5)+'° W'})

