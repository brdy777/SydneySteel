'use strict'
const $ = id => document.getElementById(id)
const sources = [
  {key:'plan-1265',label:'1900',caption:'City plan · Approximate streets and sites',credit:'Nova Scotia Archives · V7 240, Sydney · Provincial control © Nova Scotia, OGL–NS'},
  {key:'plan-1934',label:'1934',caption:'Illustrated plan · Schematic streets and wharves',credit:'Beaton Institute · bi-map-216'},
  {key:'plan-1639',label:'1952–1957',caption:'City plan · Approximate street network',credit:'Nova Scotia Archives · 1639'},
  {key:'plan-1966',label:'1978',caption:'Schematic plan · Approximate streets',credit:'Nova Scotia Archives · 1966'},
  {key:'federal',label:'1988–1996',caption:'1988–96 survey · Streets, buildings and land cover',credit:'Natural Resources Canada · NTDB 011K01'}
]
const periods = [1900,1934,1952,1978,1988].map((year,i)=>({...sources[i],year,end:[1900,1934,1957,1978,1996][i]}))
function atYear(year) {
  if (year>1996) return {year,key:'year-'+year,label:String(year),...atlasCoverage(year)}
  const base=periods.findLast(p=>p.year<=year)
  const caption=year===1907 || year===1908 ? '1900 plan · McAlpine’s 1907–08 directory · Approximate blocks' :
    year>=1909 && year<1934 ? '1900 plan · 1907–08 streets carried forward' :
    year>base.end ? 'Using '+base.label+' reference · No separate survey for '+year : base.caption
  return {...base,year,caption}
}
const storage = 'sydney.maplibre.camera.v1'
const home = {center:[-60.1933,46.1414],zoom:14.45,bearing:0,pitch:0}
const camera = () => ({center:map.getCenter().toArray(),zoom:map.getZoom(),bearing:map.getBearing(),pitch:map.getPitch()})
let saved
try { saved = JSON.parse(localStorage.getItem(storage)) } catch {}
const initial = saved && Number.isInteger(saved.year) && saved.year>=1900 && saved.year<=2026 && Array.isArray(saved.center) &&
  saved.center.length===2 && [...saved.center,saved.zoom,saved.bearing,saved.pitch].every(Number.isFinite)
let period = initial ? atYear(saved.year) : periods[0]
let records = [], selection = [], choices = [], cursor = -1, sequence = 0
function fail(error) {
  $('error').textContent = 'The map could not update. ' + error.message
  $('error').hidden = false
  $('live').dataset.state = 'error'
  $('live').textContent = 'Check map'
}
window.addEventListener('error',e => fail(e.error || Error(e.message)))
window.addEventListener('unhandledrejection',e => fail(e.reason))
const map = new maplibregl.Map({
  container:'map',style:atlasStyle(),minZoom:12,maxZoom:18.7,maxPitch:60,
  maxBounds:[[-60.248,46.08],[-60.119,46.199]],
  attributionControl:false,fadeDuration:0,renderWorldCopies:false,
  ...(initial ? {center:saved.center,zoom:saved.zoom,bearing:saved.bearing,pitch:saved.pitch} : home)
})
map.addControl(new maplibregl.ScaleControl({unit:'metric',maxWidth:115}),'bottom-left')
map.on('error',e => fail(e.error))
function remember() {
  try { localStorage.setItem(storage,JSON.stringify({...camera(),year:period.year,key:period.key,
    selected:selection[0]?.properties.key,query:$('search').value})) } catch {}
}
window.addEventListener('pagehide',remember)
map.on('moveend',remember)
map.on('rotate',()=>{$('needle').style.transform='rotate(' + (-map.getBearing()) + 'deg)'})
$('plus').onclick=()=>map.zoomIn()
$('minus').onclick=()=>map.zoomOut()
$('north').onclick=()=>map.resetNorth()
$('home').onclick=()=>{clearSelection(); map.easeTo({...home,pitch:map.getPitch()})}
$('city').onclick=()=>{clearSelection(); map.fitBounds([[-60.204,46.127],[-60.168,46.168]],{padding:{top:95,bottom:125,left:55,right:55}})}
const typeNames = {Buildings:'Building',Streets:'Street',Rail:'Railway',Industry:'Industrial site',Ground:'Grounds',
  Trees:'Surveyed land cover',Docks:'Waterfront',Landmark:'Landmark',Park:'Park',District:'District',Stacks:'Chimney'}
let archiveDraft=null
function category(f) {
  const p=f.properties
  if (p.group==='Streets' && p.note?.includes('Fork under review')) return 'Street · Fork under review'
  if (p.src==='ARCHIVE') return 'Approximate photo location'
  if ((p.src==='PIER' || p.src==='EARLY') && p.site) return 'Approximate site'
  return p.src==='DIRECTORY'?'Directory block':typeNames[p.group] || p.group
}
function clearSelection() {
  for (const f of selection) map.removeFeatureState({source:'city',id:f.id},'selected')
  selection=[]
  $('info').hidden = true
}
function select(features,focus=false,subject='') {
  clearSelection()
  selection=features
  if (!features.length) return
  const f = features[0], p=f.properties
  for (const item of features) map.setFeatureState({source:'city',id:item.id},{selected:true})
  $('category').textContent=period.year + ' · ' + category(f)
  $('name').textContent=p.name
  const mixed=p.group==='Streets' && features.some(i=>i.properties.src!==p.src || i.properties.validDate!==p.validDate)
  $('detail').textContent=(mixed?'Sections have different sources or dates. Select a section to check its record. ':'')+(p.note || (period.key==='federal' ?
    'The survey combines several years. Point symbols mark a location only.' :
    period.key==='plan-1265' ? 'Approximate position on the 1900 plan. Construction and opening dates are uncertain.' :
    'Approximate location. Coverage varies between dates.'))
  const list=$('history-list')
  list.replaceChildren()
  const entries=[...(p.history || [])]
  if (subject) entries.sort((a,b)=>Number(b.subject===subject)-Number(a.subject===subject))
  for (const entry of entries) {
    const item=document.createElement('article')
    const title=document.createElement('strong'), source=document.createElement('div')
    const date=entry.end ? entry.year+'–'+String(entry.end).slice(-2) : entry.year
    title.textContent=date+' · '+entry.subject
    source.textContent=entry.source
    item.append(title,entry.text,source)
    if (entry.archiveId) {
      const link=document.createElement('button')
      link.textContent='View source image'
      link.onclick=()=>openArchiveImage(entry.archiveId)
      item.append(link)
    }
    list.append(item)
  }
  $('info').hidden=false
  $('info').scrollTop=0
  if (focus) {
    const box=new maplibregl.LngLatBounds()
    function include(c) {if (typeof c[0]==='number') box.extend(c); else c.forEach(include)}
    for (const item of features) include(item.geometry.coordinates)
    map.fitBounds(box,{padding:{left:Math.min(325,innerWidth*.30),right:90,top:120,bottom:145},
      maxZoom:p.group==='District'?14.6:16.5,duration:550})
  }
  remember()
}
$('close').onclick=clearSelection
const pickLayers=['pin','volumes','landmark','points','structures','pier','rail','streets','main-streets','side-street','avenue','green','district','dock','grounds']
function hit(event) {
  const {x,y}=event.point
  const hits=map.queryRenderedFeatures([[x-3,y-3],[x+3,y+3]],{layers:pickLayers})
  return hits.map(h=>records[h.id]).find(Boolean)
}
function related(f) {
  const p=f.properties
  if (p.group!=='Streets' || p.anonymous || p.src==='NT') return [f]
  // Keep the clicked segment first so its own date and evidence are shown.
  return [f,...records.filter(i=>i!==f && i.properties.group===p.group && i.properties.name===p.name)]
}
map.on('click', e=>{
  if (window.pickArchivePoint?.(e)) return
  const f=hit(e)
  if (!f) return clearSelection()
  const p=f.properties
  select(related(f))
})
map.on('mousemove',e=>{if (!map.isMoving()) map.getCanvas().style.cursor=hit(e)?'pointer':''})
const input=$('search'), matches=$('matches')
function dismiss() {
  matches.hidden=true
  input.setAttribute('aria-expanded','false')
  input.removeAttribute('aria-activedescendant')
}
const normalize=s=>streetName(s.trim().replace(/\.$/,'')).toLowerCase().replace(/[.’']/g,'').replace(/[–—]/g,'-').trim()
function matchedSubject(p,term) {
  if (normalize(p.name).includes(term)) return
  return p.history?.find(e=>normalize(e.subject).includes(term))?.subject ||
    p.history?.find(e=>e.pages && normalize(e.text).includes(term))?.subject
}
function choose(i) {
  if (!choices[i]) return
  const subject=matchedSubject(choices[i][0].properties,normalize(input.value))
  input.value=''
  dismiss()
  input.blur()
  select(choices[i],true,subject)
}
function suggestions() {
  const term=normalize(input.value)
  const groups=new Map()
  for (const f of records) {
    const p=f.properties
    if (p.anonymous || !p.name || p.group==='Water' || p.group==='Water label' || p.name==='Wharf' ||
        (p.src==='NT' && !p.site)) continue
    if (!normalize(p.name).includes(term) && !matchedSubject(p,term)) continue
    const key=p.place || p.group+'|'+p.name
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key).push(f)
  }
  const rank=([{properties:p}])=>normalize(p.name)===term ? 0 :
    normalize(p.name).startsWith(term) ? 1 : normalize(p.name).includes(term) ? 2 :
    p.history?.some(e=>normalize(e.subject).includes(term)) ? 3 : 4
  choices=[...groups.values()].sort((a,b)=>rank(a)-rank(b)||a[0].properties.name.localeCompare(b[0].properties.name)).slice(0,9)
  matches.replaceChildren()
  cursor=-1
  choices.forEach((group,i)=>{
    const b=document.createElement('button'), label=document.createElement('span')
    b.setAttribute('role','option')
    b.id='item-'+i
    b.textContent=group[0].properties.name
    const p=group[0].properties
    label.textContent=matchedSubject(p,term) || category(group[0])
    b.append(label)
    b.onmousedown=e=>e.preventDefault()
    b.onclick=()=>choose(i)
    matches.append(b)
  })
  if (!choices.length) {
    const message=document.createElement('p')
    message.textContent='No matching place in '+period.year+'.'
    matches.append(message)
  }
  input.setAttribute('aria-expanded','true')
  matches.hidden=false
}
input.oninput=input.onfocus=suggestions
input.onblur=dismiss
input.onkeydown=e=>{
  if (e.key==='Enter') choose(Math.max(0,cursor))
  if (!choices.length || !['ArrowDown','ArrowUp'].includes(e.key)) return
  e.preventDefault()
  cursor=(cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length
  for (const option of matches.children) option.setAttribute('aria-selected',option.id==='item-'+cursor)
  input.setAttribute('aria-activedescendant','item-'+cursor)
  matches.children[cursor].scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{
  if ($('photograph').open) return
  if (e.key==='Escape') {
    if (document.activeElement===input) {input.value='';input.blur()}
    else clearSelection()
  } else if ((e.key==='/' && document.activeElement!==input) || (e.ctrlKey&&e.key==='k')) {
    e.preventDefault()
    input.focus()
    input.select()
  }
})
async function show(next, restore=false) {
  const step=++sequence
  delete document.body.dataset.ready
  const baseRows=window.alignStreets(next.year,historicalPlaces(next.year,await atlasFeatures(next.key)))
  if (step!==sequence) return false
  const rows=archivePlaces(baseRows,next.year,window.archiveObservations,window.atlasLibrary,archiveDraft)
  const wanted=restore?saved?.selected:selection[0]?.properties.key
  clearSelection()
  dismiss()
  input.value=restore?saved?.query||'':''
  period=next
  records=rows.map((row,id)=>({...row,id}))
  map.getSource('city').setData({type:'FeatureCollection',features:records})
  for (const button of $('dates').children) button.setAttribute('aria-pressed',button.dataset.key===next.key && next.year<=Number(button.dataset.end))
  $('timeline').value=$('year').value=next.year
  $('previous').disabled=next.year===1900
  $('following').disabled=next.year===2026
  $('caption').textContent=next.caption
  photosFor(next.year)
  $('credit').textContent=next.credit+' · Shared water reference © NRCan 1988–96'
  const retained=records.find(f=>wanted && f.properties.key===wanted)
  if (retained) select(related(retained))
  remember()
  map.once('idle',()=>{
    if (step!==sequence || !$('error').hidden) return
    document.title=(window.atlasPair?'Sydney Atlas · Research · ':'Sydney Atlas · ')+next.year
    document.body.dataset.ready=String(next.year)
    $('live').textContent=location.protocol==='file:' && navigator.userAgent.includes('Electron')?'Live':'Offline'
    if(window.atlasPair)$('live').textContent=archiveDraft?.year===next.year?'Preview':'Research'
    $('live').dataset.state='ok'
  })
  return true
}
let scrubTimer
function navigate(year,delay=0) {
  clearTimeout(scrubTimer)
  const y=Math.max(1900,Math.min(2026,year))
  $('year').value=$('timeline').value=y
  scrubTimer=setTimeout(()=>show(atYear(y)),delay)
}
$('timeline').oninput=e=>navigate(+e.target.value,90)
$('previous').onclick=()=>navigate(+$('timeline').value-1)
$('following').onclick=()=>navigate(+$('timeline').value+1)
for (const next of [...periods,...[2006,2016,2026].map(atYear)]) {
  const button=document.createElement('button')
  button.textContent=next.label.replace('–19','–')
  button.dataset.key=next.key
  button.dataset.end=next.end||next.year
  button.onclick=()=>navigate(next.year)
  $('dates').append(button)
}
map.once('load',()=>show(period,true))
