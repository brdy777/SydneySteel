'use strict'
// Local equirectangular display around Sydney. Pins are hypotheses in WGS84.
const mapCanvas=$('map')
let center=[-60.19,46.15],scale=0.052,mode='move',drag=null
let streets=[],homes=[],filtered=[],selected=null,loading,mapKey
const xy=([x,y])=>[(x-center[0])*77000*scale+mapCanvas.clientWidth/2,
                   (center[1]-y)*111100*scale+mapCanvas.clientHeight/2]
const lonlat=(x,y)=>[(x-mapCanvas.clientWidth/2)/(77000*scale)+center[0],
                     center[1]-(y-mapCanvas.clientHeight/2)/(111100*scale)]
const byArea={'Victoria Park':[-60.199,46.15],'Whitney Pier':[-60.182,46.157],
  'Downtown':[-60.195,46.137],'Steel Plant':[-60.178,46.15],'Wentworth':[-60.195,46.13]}
function mapFit(){
  center=draft.camera||draft.subject||byArea[draft.areas[0]]||[-60.19,46.14]
  scale=.054
  selected=null
  paintMap()
}
async function localData(){
  await new Promise((resolve,reject)=>{
    const script=node('script')
    script.onload=resolve
    script.onerror=reject
    script.src='/modern.js'
    document.head.append(script)
  })
  for(const f of window.modern.features){
    const {group,name}=f.properties,g=f.geometry
    if(!['Water','Rail','Streets'].includes(group))continue
    const lines=g.type==='MultiPolygon'?g.coordinates.flat():g.type==='LineString'?[g.coordinates]:g.coordinates
    for(const line of lines){
      if(line.length<2)continue
      const xs=line.map(p=>p[0]),ys=line.map(p=>p[1])
      streets.push({group,name,line,box:[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]})
    }
  }
  if(db.properties){
    const data=await (await fetch('/comparison')).json()
    homes=data.rows
    for(const h of homes)h.source=data.sources.map(s=>s.sha256.slice(0,10)).join('/')
  }
}
async function initMap(){
  if(mapKey!==key){
    mapKey=key
    mapFit()
    setMode('move')
  }
  $('propertyNote').textContent='Loading local reference…'
  try{
    await (loading??=localData())
    $('propertyNote').textContent=db.properties?
      'PVSC year built through selected year. CBRM outlines are a modern comparison only. Click an address to inspect.':
      'Optional dwelling data unavailable. See the local research guide.'
    searchHomes()
  }catch(e){$('propertyNote').textContent='Reference unavailable. Check local data.'}
}
function paintMap(){
  const c=mapCanvas,w=c.clientWidth,h=c.clientHeight,d=devicePixelRatio
  if(!w||!draft)return
  c.width=w*d;c.height=h*d
  const ctx=c.getContext('2d')
  ctx.scale(d,d)
  const [west,north]=lonlat(0,0),[east,south]=lonlat(w,h)
  const labels=[],names=new Set()
  const path=points=>{for(const p of points)ctx.lineTo(...xy(p))}
  ctx.font='11px system-ui'
  for(const {group,name,line,box:[x0,x1,y0,y1]} of streets){
    if(x0>east||x1<west||y0>north||y1<south)continue
    ctx.beginPath();path(line)
    ctx.strokeStyle=group==='Water'?'#4796ba':group==='Rail'?'#ad7969':'#46555a'
    ctx.lineWidth=group==='Streets'?2:1
    ctx.stroke()
    if(group!=='Streets'||names.has(name)||/ line$|^Unnamed/i.test(name))continue
    const [x,y]=xy(line[Math.floor(line.length/2)])
    if(x<4||y<15||x>w-60||y>h-20||labels.some(([a,b])=>Math.abs(a-x)<95&&Math.abs(b-y)<32))continue
    names.add(name);labels.push([x,y,name])
  }
  for(const [x,y,text] of labels){ctx.fillStyle='#c4d1cd';ctx.fillText(text,x,y)}
  if(selected)for(const o of selected.outlines){
    ctx.beginPath()
    for(const ring of o.rings){path(ring);ctx.closePath()}
    ctx.fillStyle='#f9bd7644';ctx.fill('evenodd')
    ctx.strokeStyle='#f9bd76';ctx.stroke()
  }
  function dot(p,color,text=''){
    const [x,y]=xy(p)
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,text?5:2.6,0,2*Math.PI);ctx.fill()
    if(text)ctx.fillText(text,x+7,y-6)
  }
  for(const r of filtered)if(r.point)dot(r.point,r.match==='Residential overlap'?'#94d7bb':'#e6b571')
  if(selected?.point)dot(selected.point,'#fff',selected.address)
  if(draft.camera&&draft.subject){
    ctx.strokeStyle='#fff';ctx.beginPath();path([draft.camera,draft.subject]);ctx.stroke()
  }
  const captions=[]
  for(const f of ['camera','subject'])if(draft[f]){
    dot(draft[f],f==='camera'?'#69daff':'#ff8a85',f)
    captions.push(f+' '+draft[f].map(n=>n.toFixed(5)).join(', '))
  }
  $('position').textContent=captions.join(' · ')||'No pins. Scroll to zoom. Select Camera or Subject and click to propose a position.'
  const meters=[1,5,10,20,50,100,200,500,1000,2000,5000].filter(m=>m*scale<90).pop()
  ctx.fillStyle='#fff';ctx.fillRect(10,h-11,meters*scale,2);ctx.fillText(meters+' m',10,h-16)
}
function searchHomes(){
  const q=$('address').value.trim().toUpperCase(),year=Number($('cutoff').value)
  filtered=homes.filter(h=>h.year&&h.year<=year&&h.address.includes(q)&&
    (!$("residential").checked||h.match==="Residential overlap"))
    .sort((a,b)=>a.address.localeCompare(b.address,'en',{numeric:true}))
  $('matches').replaceChildren()
  if(db.properties){
    $('matches').append(node('div',filtered.length+' records · green residential overlap · amber needs review','caption'))
    let limit=0
    function more(){
      for(const r of filtered.slice(limit,limit+60)){
        const el=entry('matches',r.address+' · '+r.year,[r.style,r.match].filter(Boolean).join(' · '))
        if(r.point)el.append(button('Locate',()=>{selected=r;center=r.point;scale=3;paintMap();mapCanvas.scrollIntoView({block:'nearest'})}))
        el.append(button('Use as lead',()=>{
          page('tasks')
          $('building').value='PVSC '+r.account+' / '+r.address
          $('basis').value='Reported year '+r.year+'. '+r.match+'. PVSC / CBRM snapshot '+r.source+'. Check dated evidence.'
          $('observation').value='Possible'
          $('building').scrollIntoView({block:'nearest'})
        }))
      }
      limit+=60
      if(limit<filtered.length){
        const next=button('More addresses',()=>{next.remove();more()})
        $('matches').append(next)
      }
    }
    more()
  }
  paintMap()
}
function setMode(value){
  mode=value
  all('[data-mode]').forEach(b=>b.classList.toggle('active',mode===b.dataset.mode))
  mapCanvas.style.cursor=mode==='move'?'grab':'crosshair'
}
mapCanvas.onwheel=e=>{
  e.preventDefault()
  const a=lonlat(e.offsetX,e.offsetY)
  scale=Math.min(12,Math.max(.01,scale*(e.deltaY<0?1.35:1/1.35)))
  const b=lonlat(e.offsetX,e.offsetY)
  center=[center[0]+a[0]-b[0],center[1]+a[1]-b[1]]
  paintMap()
}
mapCanvas.onpointerdown=e=>{
  if(e.button!==0)return
  if(mode!=='move'){
    draft[mode]=lonlat(e.offsetX,e.offsetY)
    setMode('move');dirtyEdit();paintMap()
  }else{
    mapCanvas.setPointerCapture(e.pointerId)
    const pin=['subject','camera'].find(k=>{
      if(!draft[k])return false
      const [x,y]=xy(draft[k])
      return Math.hypot(e.offsetX-x,e.offsetY-y)<11
    })
    drag=[e.clientX,e.clientY,center,pin]
  }
}
mapCanvas.onpointermove=e=>{
  if(!drag)return
  if(drag[3]){
    const p=lonlat(e.offsetX,e.offsetY)
    if(Math.abs(p[0])<=180&&Math.abs(p[1])<=90){
      draft[drag[3]]=p
      dirtyEdit()
      paintMap()
    }
    return
  }
  center=[drag[2][0]-(e.clientX-drag[0])/77000/scale,drag[2][1]+(e.clientY-drag[1])/111100/scale]
  paintMap()
}
mapCanvas.onlostpointercapture=()=>drag=null
$('unpin').onclick=()=>{draft.camera=draft.subject=null;dirtyEdit();paintMap()}
$('residential').onchange=$('address').oninput=$('cutoff').oninput=()=>{selected=null;searchHomes()}
$('mapFit').onclick=mapFit
all('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
new ResizeObserver(paintMap).observe(mapCanvas)

$('mapSize').onclick=()=>{
  $('mapSize').textContent=mapCanvas.classList.toggle('large')?'Smaller map':'Larger map'
  mapCanvas.scrollIntoView({block:'nearest'})
}
