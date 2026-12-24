'use strict'
const $=s=>document.querySelector(s)
const map=window.reviewMap, canvas=$('canvas'), ctx=canvas.getContext('2d')
// The standalone research page supplies extra inputs and controls.
const research=!!$('#report')
const plans=research ? {first:new Image(),local:new Image()} : {local:new Image()}
const toPixel=p=>p.map((value,i)=>(value-map.origin[i])/(i?-2:2))
const branch=research && {name:'Near branch at Whitney',area:'Ashby',test:true,gap:window.ashby.near.gap,
  pos:toPixel(window.ashby.hospital),scan:toPixel(window.ashby.near.utm)}
let plan=plans.local, markers=research ? window.revision.markers : []
const presets={
  'Downtown':[1658,2639,670,440],
  'North End':[1484,2375,545,365],
  'Whitney Pier':[2068,1611,870,655],
  'Ashby':[2190,2750,720,560],
  'Steelworks':[1795,1960,1270,1030],
  'City overview':[1860,2200,2300,2170],
  'Full sheet':[map.width/2,map.height/2,map.width,map.height]
}
let W,H,x,y,z,drag,selected,mode='overlay',opacity=.78,split=.5,marked=false
function path(lines){
  const p=new Path2D()
  for(const line of lines) line.forEach(([a,b],i)=> i?p.lineTo(a,b):p.moveTo(a,b))
  return p
}
const streets=path(map.lines.map(r=>r[1])), shore=path(map.coast)
function switchFit(){
  const first=$('#version').value==='first'
  plan=plans[$('#version').value]
  markers=first ? [...map.markers.filter(m=>!m.test),...window.revision.markers.filter(m=>m.test)
    .map(m=>({...m,gap:m.firstGap,scan:m.firstScan}))] : window.revision.markers
  selected=markers.find(m=>m.name===selected?.name)
  const checks=markers.filter(m=>m.test).sort((a,b)=>b.gap-a.gap)
  const old=checks.filter(m=>!m.fresh), fresh=checks.filter(m=>m.fresh)
  const median=window.revision.medians[$('#version').value]
  $('#report').textContent='Street checks ↗'
  $('#stats').textContent='Median gap  ·  '+old.length+' original '+median.original+' m  ·  '+fresh.length+' tentative '+median.new+' m'
  $('#summary').textContent=(markers.length-checks.length)+' junctions set the fit. Both Hospital Street tests retain the earlier, unlikely match. A shorter branch closer to High is the leading candidate at Whitney.'
  $('#list').replaceChildren()
  for(const [label,group] of [['Original checks',old],['Tentative matches',fresh]]){
    const heading=document.createElement('h3')
    heading.textContent=label
    $('#list').append(heading)
    for(const m of group)addCheck(m)
  }
  draw()
}
function labelRoads(){
  const used=[],names=new Set()
  const preferred=/^(George St|Charlotte St|Prince St|Victoria Rd|Townsend St|Lingan Rd|Whitney Ave|Esplanade|Dorchester St)$/
  const options=[]
  for(const [name,line] of map.lines){
    if(!name || /driveway|track|railroad|dryweather/i.test(name))continue
    const [a,b]=line[0],[c,d]=line.at(-1)
    const [px,py]=screen([(a+c)/2,(b+d)/2])
    if(px<70||px>W-70||py<35||py>H-45)continue
    const len=Math.hypot(c-a,d-b)*z
    if(len<Math.max(54,name.length*5))continue
    options.push({name,px,py,angle:Math.atan2(d-b,c-a),score:len+(preferred.test(name)?500:0)})
  }
  ctx.font='600 12px Segoe UI'
  ctx.textAlign='center'
  ctx.lineWidth=3.5
  ctx.lineJoin='round'
  ctx.strokeStyle='#fffdf4'
  ctx.fillStyle='#074669'
  for(let {name,px,py,angle} of options.sort((a,b)=>b.score-a.score)){
    if(names.has(name)||used.some(([a,b])=>Math.hypot(a-px,b-py)<130))continue
    names.add(name)
    used.push([px,py])
    ctx.save()
    ctx.translate(px,py)
    ctx.rotate(Math.abs(angle)>Math.PI/2?angle+Math.PI:angle)
    ctx.strokeText(name,0,-5)
    ctx.fillText(name,0,-5)
    ctx.restore()
  }
}
function screen([a,b]){return [(a-x)*z+W/2,(b-y)*z+H/2]}
function visibleMarkers(){
  return selected===branch ? [branch,...markers.filter(m=>m.name!=='Hospital St × Whitney Ave')] : markers
}
function draw(){
  if(!plan.naturalWidth||!W)return
  const scale=canvas.width/W
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.fillStyle='#eee9dd'
  ctx.fillRect(0,0,W,H)
  function camera(){
    ctx.translate(W/2,H/2)
    ctx.scale(z,z)
    ctx.translate(-x,-y)
  }
  if(mode!=='roads'){
    ctx.save()
    camera()
    ctx.drawImage(plan,0,0)
    ctx.restore()
  }
  if(mode!=='scan'){
    ctx.save()
    if(mode==='swipe'){
      ctx.beginPath()
      ctx.rect(split*W,0,W,H)
      ctx.clip()
      ctx.fillRect(0,0,W,H)
    }else if(mode==='overlay')ctx.globalAlpha=opacity
    ctx.save()
    camera()
    const width=Math.max(.85,Math.min(3,z*1.3))
    ctx.lineJoin='round'
    ctx.lineCap='round'
    function stroke(p,color,w){
      ctx.strokeStyle=color
      ctx.lineWidth=w/z
      ctx.stroke(p)
    }
    stroke(shore,'#158878',width)
    stroke(streets,'#fffef2',width+1.65)
    stroke(streets,'#00589e',width)
    ctx.restore()
    if(z>.5 && !marked)labelRoads()
    ctx.restore()
    if(mode==='swipe'){
      ctx.fillStyle='#112f35'
      ctx.fillRect(split*W-1,0,3,H)
      ctx.beginPath()
      ctx.arc(split*W,H/2,18,0,Math.PI*2)
      ctx.fill()
      ctx.fillStyle='white'
      ctx.font='21px Segoe UI'
      ctx.textAlign='center'
      ctx.fillText('↔',split*W,H/2+6)
    }
  }
  if(marked)for(const m of visibleMarkers()){
    const [a,b]=screen(m.pos),[c,d]=screen(m.scan)
    ctx.strokeStyle=m.test?'#032e39':'#fff'
    ctx.lineWidth=2
    ctx.fillStyle=m.test?'#fffef4':'#104c43'
    ctx.beginPath()
    ctx.arc(a,b,m.test?7:4,0,Math.PI*2)
    ctx.fill()
    ctx.stroke()
    if(!m.test)continue
    ctx.beginPath()
    ctx.moveTo(a,b)
    ctx.lineTo(c,d)
    ctx.stroke()
    ctx.save()
    ctx.translate(c,d)
    ctx.rotate(Math.PI/4)
    ctx.fillStyle='#ce371c'
    ctx.fillRect(-3,-3,6,6)
    ctx.restore()
  }
  const dist=[1,2,5,10,20,50,100,200,500,1000,2000].filter(d=>d*z/2<110).at(-1)||1
  $('#distance').textContent=dist+' m'
  $('#scale div').style.width=dist*z/2+'px'
  if(!research)return
  const msg=marked&&selected?selected.name+' · '+selected.gap+' m '+(selected===branch?'candidate':selected.name.startsWith('Hospital St ×')?'unlikely match':selected.fresh?'tentative':selected.test?'check':'fit'):
    (['Full sheet','Steelworks','City overview'].includes($('#place').value)?'Unverified away from street checks':'')
  $('#hint').hidden=!msg
  $('#hint').textContent=msg
}
function reset(){
  const [a,b,w,h]=presets[$('#place').value]
  x=a
  y=b
  z=Math.min(W/w,H/h)
  selected=null
  draw()
}
function resize(){
  W=canvas.clientWidth
  H=canvas.clientHeight
  canvas.width=Math.round(W*devicePixelRatio)
  canvas.height=Math.round(H*devicePixelRatio)
  if(!z)reset()
  else draw()
}
function zoom(k,a=W/2,b=H/2){
  const next=Math.max(.03,Math.min(14,z*k))
  x+=(a-W/2)*(1/z-1/next)
  y+=(b-H/2)*(1/z-1/next)
  z=next
  draw()
}
function setMode(value){
  mode=value
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
  $('#strengthBox').style.display=['scan','roads'].includes(mode)?'none':'flex'
  $('#sliderLabel').textContent=mode==='swipe'?'Divider':'Road opacity'
  $('#strength').value=Math.round((mode==='swipe'?split:opacity)*100)
  $('#pct').textContent=$('#strength').value+'%'
  $('#oldKey').hidden=mode==='roads'
  $('#currentKey').hidden=mode==='scan'
  draw()
}
function mark(value){
  marked=value
  $('#points').setAttribute('aria-pressed',value)
  $('#pointKey').hidden=!value
  draw()
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
$('#strength').oninput=e=>{
  if(mode==='swipe')split=e.target.value/100
  else opacity=e.target.value/100
  setMode(mode)
}
if(research)$('#points').onclick=()=>mark(!marked)
$('#place').onchange=reset
$('#reset').onclick=reset
$('#in').onclick=()=>zoom(1.5)
$('#out').onclick=()=>zoom(1/1.5)
if(research){
  $('#report').onclick=()=>$('dialog').showModal()
  $('#close').onclick=()=>$('dialog').close()
}
function inspectBranch(){
  $('dialog').close()
  $('#version').value='local'
  switchFit()
  $('#place').value='Ashby'
  selected=branch
  ;[x,y]=branch.pos
  z=Math.min(6,Math.min(W,H)/120)
  opacity=.78
  setMode('overlay')
  mark(true)
}
if(research)$('#branch').onclick=inspectBranch
function addCheck(m){
  const button=document.createElement('button')
  button.textContent=m.name
  const gap=document.createElement('b')
  gap.textContent=m.gap+' m'
  button.append(gap)
  button.onclick=()=>{
    $('dialog').close()
    $('#place').value=m.area
    selected=m
    x=m.pos[0]
    y=m.pos[1]
    z=Math.min(6,Math.min(W,H)*.72/Math.max(m.firstGap,m.gap))
    opacity=.78
    setMode('overlay')
    mark(true)
  }
  $('#list').append(button)
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={x,y,a:e.offsetX,b:e.offsetY,slide:mode==='swipe'&&Math.abs(e.offsetX-W*split)<26}
}
canvas.onpointermove=e=>{
  if(!drag)return
  if(drag.slide){
    split=Math.min(.99,Math.max(.01,e.offsetX/W))
    setMode(mode)
  }else{
    x=drag.x-(e.offsetX-drag.a)/z
    y=drag.y-(e.offsetY-drag.b)/z
    draw()
  }
}
canvas.onlostpointercapture=()=>drag=null
canvas.onclick=e=>{
  if(!marked)return
  selected=visibleMarkers().find(m=>{
    const [a,b]=screen(m.pos)
    return Math.hypot(a-e.offsetX,b-e.offsetY)<12
  })
  draw()
}
canvas.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(1.5)
  if(e.key==='-')zoom(1/1.5)
  if(e.key.startsWith('Arrow')){
    e.preventDefault()
    x+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*80/z
    y+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*80/z
    draw()
  }
}
new ResizeObserver(resize).observe(canvas)
if(research){
  $('#version').onchange=switchFit
  plans.first.src='data/alignment/plan.webp'
}
plans.local.src='data/alignment/v2/plan.webp'
Promise.all(Object.values(plans).map(img=>img.decode())).then(()=>{
  if(research)switchFit()
  resize()
  reset()
  if(research && location.hash==='#ashby')inspectBranch()
  canvas.dataset.ready='true'
}).catch(()=>{$('#stats').textContent=research?'Could not load both local maps. Check the alignment files.':'The local map could not load.'})
