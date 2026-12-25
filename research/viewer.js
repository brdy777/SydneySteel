'use strict'
const $ = id => document.getElementById(id)
const all = selector => [...document.querySelectorAll(selector)]
const node = (tag,text='',cls='') => {
  const n = document.createElement(tag)
  n.textContent = text
  n.className = cls
  return n
}
function button(text,action) {
  const b=node('button',text)
  b.onclick=action
  return b
}
function options(id,values) {
  $(id).replaceChildren(...values.map(v=>Array.isArray(v)?new Option(v[1],v[0]):new Option(v,v)))
}
function entry(container,title,note='') {
  const el=node('div','','entry')
  el.append(node('b',title),node('div',note))
  $(container).append(el)
  return el
}
const fields=['tags','notes','question','progress','owner','bearing','status']
const message=text=>$('message').textContent=text
const imageURL=k=>'/image/'+encodeURIComponent(k)
let db, key, draft, visible=[], queued=false, dirty=false, saving=false
let tool='pan', points=[], showMarks=true
const row=k=>k===key?draft:db.rows[k]
const label=k=>db.items[k].date+' · '+db.items[k].title
const dirtyEdit=()=>{dirty=true; window.deskPair?.send('dirty',true); message('Unsaved edits')}
function matches(k,q) {
  const r=db.rows[k], item=db.items[k]
  return [k,item.title,item.credit,item.note,item.date,item.reason,r.tags,r.notes,r.question,r.owner,
    ...r.areas,...r.marks.map(m=>m[2]),...r.evidence.flat()].join(' ').toLowerCase().includes(q.trim().toLowerCase())
}
function list() {
  const area=$('district').value,period=$('period').value,filter=$('filter').value
  visible=Object.keys(db.items).filter(k=>{
    const r=db.rows[k],item=db.items[k]
    return (area==='All areas'||r.areas.includes(area)) &&
      (period==='All dates'||item.period===(period==='1900–1950'?'Within':period)) &&
      (filter==='All states'||(filter==='Useful'?['Priority','Usable'].includes(r.status):
      filter==='Active'?r.status!=='Unusable':r.status===filter)) &&
      (!queued||(r.question.trim()&&r.progress!=='Resolved')) && matches(k,$('search').value)
  }).sort((a,b)=>db.states.indexOf(db.rows[a].status)-db.states.indexOf(db.rows[b].status))
  $('count').textContent=visible.length+' results'
  $('list').replaceChildren()
  for (const k of visible) {
    const b=button('',()=>openItem(k)), img=node('img'), title=node('span')
    b.className='card'+(k===key?' selected':'')
    b.dataset.id=k
    img.loading='lazy'
    img.src=imageURL(k)
    img.alt=''
    title.append(node('strong',db.items[k].title),node('small',db.items[k].date+' · '+db.rows[k].status))
    b.append(img,title)
    $('list').append(b)
  }
  $('outside').hidden=!key||visible.includes(key)
  if(!visible.length) $('list').append(node('p','No results. Try all dates or clear filters.'))
  $('questions').classList.toggle('active',queued)
}
function reset() {
  $('district').value='All areas'
  $('period').value='All dates'
  $('filter').value='Active'
  $('search').value=''
  queued=false
  list()
}
function page(id) {
  if(id!=='links')$('second').hidden=true
  all('[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);$(b.dataset.page).hidden=b.dataset.page!==id})
  $('scroll').scrollTop=0
  if(id==='transfer')window.syncAtlasDraft?.()
  if(id==='locate') initMap()
  if(id==='links'){targets()}
}
function openItem(k,force=false) {
  if (!k||saving||(!force&&dirty&&!confirm('Discard the unsaved edits to this image?'))) return
  key=k
  $('outside').hidden=visible.includes(key)
  draft=structuredClone(db.rows[k])
  dirty=false
  window.deskPair?.send("dirty",false)
  const item=db.items[k]
  $('meta').textContent=item.date+'  /  '+item.kind+'  /  '+k+'  /  '+item.period
  $('title').textContent=item.title
  $('credit').textContent=item.credit+' · '+item.width+' × '+item.height+' · '+item.rights
  $('original').href=imageURL(k)
  $('reason').textContent=item.reason
  $('source').textContent=[item.note,item.basis,item.file,item.url,item.rights].join('\n\n')
  $('log').open=false
  $('lookup').value=({rcaf:'Victoria Park','ns-5093-1':'Wentworth','nsis-14226':'Wentworth'})[key]||
    (draft.areas.includes('Whitney Pier')?'Victoria Road':draft.areas.includes('Downtown')?'Charlotte':'')
  $('lookup').oninput()
  $('second').hidden=true
  $('find').value=$('why').value=$('building').value=$('basis').value=''
  $('confidence').selectedIndex=$('observation').selectedIndex=0
  choose('pan')
  window.syncAtlasDraft?.()
  primary.load(k)
  fill()
  page('review')
  message(db.revisions[k]?'Saved · '+db.revisions[k]:'First pass')
  all('.card').forEach(b=>b.classList.toggle('selected',b.dataset.id===k))
  document.querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function fill() {
  fields.forEach(f=>$(f).value=draft[f])
  all('#areas input').forEach(c=>c.checked=draft.areas.includes(c.value))
  $('areaLabel').textContent=draft.areas.join(' · ')
  renderMarks()
  connections()
  targets()
  observations()
  primary.paint()
}
async function save() {
  if (!dirty||saving) return
  saving=true
  $('inspector').inert=$('viewer').inert=true
  try {
    const response=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({key,rev:db.revisions[key],row:draft})})
    const result=await response.json()
    if (!response.ok) throw Error(result.error)
    db.revisions[key]=result.rev
    db.rows[key]=structuredClone(draft)
    dirty=false
    window.deskPair?.send('dirty',false)
    message('Saved · '+result.rev)
    $('log').open=false
    list()
    if(!$('geometry').open)document.querySelector('.selected')?.scrollIntoView({block:'nearest'})
  } catch(err) {message('Unsaved. '+err.message)}
  finally {saving=false; $('inspector').inert=$('viewer').inert=false}
}
$('log').ontoggle=async()=>{
  if(!$('log').open)return
  const k=key
  const history=await (await fetch('/history/'+encodeURIComponent(k))).json()
  if(k!==key)return
  $('history').replaceChildren()
  for (const h of history) {
    const el=entry('history',h.saved+(h.rev?' UTC':''),h.row.status+' · '+h.row.marks.length+' marks')
    el.append(button('Load revision '+h.rev,()=>{
      if(dirty&&!confirm('Replace unsaved changes with this revision?'))return
      draft=structuredClone(h.row)
      fill()
      dirtyEdit()
      $('log').open=false
      message('Restored draft. Save to keep.')
    }))
  }
}

class Photo {
  constructor(id) {
    this.canvas=$(id)
    this.observer=new ResizeObserver(()=>this.fit())
    this.observer.observe(this.canvas)
    const c=this.canvas
    c.onwheel=e=>{e.preventDefault();this.zoom(e.deltaY<0?1.2:1/1.2,e.offsetX,e.offsetY)}
    c.onpointerdown=e=>{
      if(!this.img||e.button!==0)return
      if(id==='photo'&&tool!=='pan') {
        const x=(e.offsetX-this.x)/(this.scale*this.img.width)
        const y=(e.offsetY-this.y)/(this.scale*this.img.height)
        if(x<0||x>1||y<0||y>1)return
        points.push([x,y])
        if(tool==='point'||(tool!=='polygon'&&points.length===2)) finish()
        else this.paint()
      } else {
        c.setPointerCapture(e.pointerId)
        this.drag=[e.clientX-this.x,e.clientY-this.y]
      }
    }
    c.onpointermove=e=>{
      if(!this.drag)return
      this.x=e.clientX-this.drag[0]
      this.y=e.clientY-this.drag[1]
      this.paint()
    }
    c.onlostpointercapture=()=>this.drag=null
    c.ondblclick=()=>{if(id!=='photo'||tool==='pan')this.fit()}
  }
  load(k) {
    this.key=k
    this.img=null
    this.paint()
    const img=new Image()
    img.onload=()=>{if(k===this.key){this.img=img; this.fit()}}
    img.onerror=()=>{if(k===this.key)message('Image unavailable. Check the original.')}
    img.src=imageURL(k)
  }
  fit() {
    if(!this.img||!this.canvas.clientWidth)return
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    this.scale=Math.min(w/this.img.width,h/this.img.height)
    this.x=(w-this.scale*this.img.width)/2
    this.y=(h-this.scale*this.img.height)/2
    this.paint()
  }
  zoom(factor,a=this.canvas.clientWidth/2,b=this.canvas.clientHeight/2) {
    if(!this.img)return
    const s=Math.min(20,Math.max(.005,this.scale*factor))
    this.x=a-(a-this.x)*s/this.scale
    this.y=b-(b-this.y)*s/this.scale
    this.scale=s
    this.paint()
  }
  paint() {
    const c=this.canvas, d=devicePixelRatio
    c.width=c.clientWidth*d
    c.height=c.clientHeight*d
    if(!this.img||!c.width)return
    const ctx=c.getContext('2d')
    ctx.scale(d,d)
    const w=this.scale*this.img.width,h=this.scale*this.img.height
    ctx.drawImage(this.img,this.x,this.y,w,h)
    if(!showMarks)return
    const marks=[...row(this.key).marks]
    if(c.id==='photo'&&points.length)marks.push(['',tool,'',points])
    ctx.shadowBlur=3
    ctx.shadowColor='#000'
    ctx.font='bold 12px system-ui'
    marks.forEach(([mid,kind,name,pts],i)=>{
      const xy=pts.map(([a,b])=>[this.x+a*w,this.y+b*h])
      ctx.strokeStyle=ctx.fillStyle=mid?'#ffd076':'#8ae4d0'
      ctx.lineWidth=2
      ctx.beginPath()
      xy.forEach(p=>ctx.lineTo(...p))
      if(kind==='polygon')ctx.closePath()
      if(kind==='arrow'&&xy.length===2){
        const [[a,b],[x,y]]=xy, angle=Math.atan2(y-b,x-a)
        for(const d of [-.45,.45]){
          ctx.moveTo(x,y)
          ctx.lineTo(x-14*Math.cos(angle+d),y-14*Math.sin(angle+d))
        }
      }
      ctx.stroke()
      const [x,y]=xy[0]
      ctx.beginPath()
      ctx.arc(x,y,10,0,2*Math.PI)
      ctx.fill()
      ctx.fillStyle='#16191a'
      ctx.fillText(String(i+1),x-4,y+4)
    })
  }
}
const primary=new Photo('photo'),secondary=new Photo('other')
function choose(kind) {
  tool=kind
  points=[]
  $('photo').style.cursor=kind==='pan'?'grab':'crosshair'
  all('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool))
  $('finish').hidden=kind!=='polygon'
  $('cancel').hidden=kind==='pan'
  $('hint').textContent=kind==='pan'?'Scroll to zoom · Drag to pan · Double-click to fit':
    kind==='polygon'?'Click three or more corners, then Finish.':kind==='point'?'Click the feature.':'Click a start point and an end point.'
  if(kind!=='pan'&&!showMarks)$('overlay').click()
  primary.paint()
}
function finish() {
  if(tool==='polygon'&&points.length<3)return
  const name=prompt('What does this mark show?')
  if(name?.trim()){
    draft.marks.push([crypto.randomUUID(),tool,name.trim(),points])
    dirtyEdit()
    renderMarks()
    page('review')
    $('marks').scrollIntoView({block:'nearest'})
  }
  choose('pan')
}
function renderMarks() {
  $('marks').replaceChildren()
  draft.marks.forEach(([id,kind,name],i)=>{
    const div=node('div','','entry pair'),input=node('input')
    input.value=name
    input.setAttribute('aria-label','Mark '+(i+1))
    input.onchange=()=>{
      if(!input.value.trim()){input.value=draft.marks[i][2];return}
      draft.marks[i][2]=input.value
      dirtyEdit();markOptions();connections()
    }
    div.append(node('b',String(i+1)),input,button('×',()=>{
      if(draft.links.some(l=>l[0]===id)||Object.values(db.rows).some(r=>r.links.some(l=>l[1]===key&&l[2]===id))){
        message('Remove the link before deleting its mark.');return
      }
      draft.marks.splice(i,1)
      dirtyEdit();renderMarks();primary.paint()
    }))
    $('marks').append(div)
  })
  markOptions()
}
const markName=(k,id)=>row(k).marks.find(m=>m[0]===id)?.[2]||'Whole image'
function markOptions(){
  const select=(id,k)=>options(id,[['','Whole image'],...row(k).marks.map(([mid,,name],i)=>[mid,(i+1)+' · '+name])])
  select('from',key)
  if($('target').value)select('to',$('target').value)
}
function targets(){
  const keys=Object.keys(db.items).filter(k=>k!==key&&($('find').value.trim()||db.rows[k].status!=='Unusable'||draft.links.some(l=>l[1]===k))&&matches(k,$('find').value))
  const score=k=>draft.links.some(l=>l[1]===k)||db.rows[k].links.some(l=>l[1]===key)?10:draft.areas.filter(a=>a!=='Unplaced'&&db.rows[k].areas.includes(a)).length
  keys.sort((a,b)=>score(b)-score(a))
  options('target',keys.map(k=>[k,label(k)]))
  markOptions()
  if(!$('links').hidden)compare()
}
function compare() {
  const target=$('target').value
  $('second').hidden=!target
  if(target){
    secondary.load(target)
    $('closeCompare').textContent='Close · '+target
  }
}
function connections(){
  $('chain').replaceChildren()
  function show(source,link,i){
    const [a,b,c,confidence,note]=link
    const k=source===key?b:source
    const el=entry('chain',confidence+' · '+label(k),markName(source,a)+' → '+markName(b,c)+' · '+note)
    el.append(button('Compare',()=>{
      $('find').value=db.rows[k].status==='Unusable'?k:''; targets(); $('target').value=k; markOptions(); compare()
      $('from').value=source===key?a:c
      $('to').value=source===key?c:a
    }),button('Open',()=>openItem(k)))
    if(source===key)el.append(button('Remove',()=>{draft.links.splice(i,1);dirtyEdit();connections()}))
    else el.append(node('small','Edit on linked view'))
  }
  draft.links.forEach((l,i)=>show(key,l,i))
  for(const [k,r] of Object.entries(db.rows))if(k!==key)r.links.forEach((l,i)=>{if(l[1]===key)show(k,l,i)})
  if(!$('chain').children.length)$('chain').textContent='No connections yet.'
}
$('join').onclick=()=>{
  const note=$('why').value.trim(),target=$('target').value
  if(!target||!note){message('Choose a view and describe the evidence.');return}
  const link=[$('from').value,target,$('to').value,$('confidence').value,note]
  const idx=draft.links.findIndex(l=>l[0]===link[0]&&l[1]===target&&l[2]===link[2])
  if(idx>=0&&!confirm('Replace the existing connection between these marks?'))return
  if(idx>=0)draft.links[idx]=link
  else draft.links.push(link)
  $('why').value=''
  dirtyEdit();connections()
}
function timeline() {
  const selected=$('site').value
  $('timeline').replaceChildren()
  if(!selected)return
  const ids=Object.keys(db.items).sort((a,b)=>(db.items[a].start??Infinity)-(db.items[b].start??Infinity))
  for(const k of ids)for(const [id,state,note] of row(k).evidence){
    if(id!==selected)continue
    const item=db.items[k]
    const el=entry('timeline',item.date+' · '+state,note)
    if(k===key)el.append(node('div',item.title,'caption'))
    else el.append(button(item.title,()=>openItem(k)))
  }
  $('timeline').append(node('p','Dates belong to sources. Check ranges, visibility and identity before inferring a change.','caption'))
}
$('site').onchange=timeline
function observations(){
  const sites=new Set(Object.keys(db.items).flatMap(k=>row(k).evidence.map(v=>v[0])))
  options('sites',[...sites])
  options('site',[['','Choose a site or building'],...[...sites]])
  if(draft.evidence.length)$('site').value=draft.evidence.at(-1)[0]
  timeline()
  $('observations').replaceChildren()
  for(const [i,[id,state,basis]] of draft.evidence.entries()){
    const el=entry('observations',id+' · '+state,basis)
    el.append(button('Remove',()=>{draft.evidence.splice(i,1);dirtyEdit();observations()}))
    for(const [k,r] of Object.entries(db.rows))if(k!==key&&r.evidence.some(v=>v[0]===id)){
      el.append(button(label(k),()=>openItem(k)))
    }
  }
}
$('record').onclick=()=>{
  const name=$('building').value.trim(),note=$('basis').value.trim()
  if(!name||!note){message('Enter a building ID and supporting evidence.');return}
  draft.evidence.push([name,$('observation').value,note])
  $('basis').value=''
  dirtyEdit();observations()
}
$('lookup').oninput=()=>{
  $('directory').replaceChildren()
  const q=$('lookup').value.toLowerCase()
  if(!q)return
  for(const r of window.directory1907.entries)if([r.place,r.subject,r.text].join(' ').toLowerCase().includes(q)){
    entry('directory',r.subject+' · p. '+r.pages,r.text)
  }
}
function download(name,content,mime){
  const a=node('a')
  a.href=URL.createObjectURL(new Blob([content],{type:mime}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('csv').onclick=()=>{
  if(dirty)return message('Save edits before exporting.')
  const rows=[['ID','Title','Area','Date','Question','Assigned to','Status','Source','Rights']]
  for(const k of visible){
    const r=db.rows[k],item=db.items[k]
    if(r.question.trim())rows.push([k,item.title,r.areas.join(' / '),item.date,r.question,r.owner,r.progress,item.url,item.rights])
  }
  const quote=s=>'"'+(/^[\s=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
  download('sydney-questions.csv',rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv')
}
$('backup').onclick=async()=>{
  if(dirty)return message('Save edits before exporting.')
  const latest=await (await fetch('/api')).json()
  download('sydney-observations.json',JSON.stringify(latest,null,2),'application/json')
}
function step(n) {
  const index=visible.indexOf(key)
  if(visible.length)openItem(visible[index<0?0:(index+n+visible.length)%visible.length])
}
$('previous').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
$('fit').onclick=()=>primary.fit()
$('actual').onclick=()=>primary.zoom(1/primary.scale)
$('less').onclick=()=>primary.zoom(.8)
$('more').onclick=()=>primary.zoom(1.25)
$('large').onclick=()=>{$('large').textContent=document.body.classList.toggle('wide')?'Collapse':'Expand'}
$('closeCompare').onclick=()=>$('second').hidden=true
$('find').oninput=targets
$('target').onchange=()=>{markOptions();compare()}
$('finish').onclick=finish
$('cancel').onclick=()=>choose('pan')
$('overlay').onclick=()=>{
  showMarks=!showMarks
  $('overlay').textContent=showMarks?'Hide marks':'Show marks'
  primary.paint();secondary.paint()
}
$('save').onclick=save
$('discard').onclick=()=>openItem(key)
$('questions').onclick=()=>{if(!queued){$('period').value='All dates';$('filter').value='Active';$('search').value=''}queued=!queued;list()}
$('reset').onclick=reset
all('[data-tool]').forEach(b=>b.onclick=()=>choose(b.dataset.tool))
all('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page))
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
document.onkeydown=e=>{
  if($('geometry').open)return
  if(e.key==='Escape')choose('pan')
  if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save();return}
  if(['TEXTAREA','INPUT','SELECT'].includes(e.target.tagName))return
  if(e.key==='ArrowLeft')step(-1)
  if(e.key==='ArrowRight')step(1)
}
async function start() {
  db=await (await fetch('/api')).json()
  $('summary').textContent=Object.keys(db.items).length+' sources · Local only'
  options('district',['All areas',...db.areas])
  options('filter',['Active','Useful','All states',...db.states])
  options('status',db.states)
  for(const a of db.areas){
    const input=node('input'),label=node('label')
    input.type='checkbox';input.value=a
    input.onchange=()=>{
      draft.areas=all('#areas input:checked').map(c=>c.value)
      if(!draft.areas.length){input.checked=true;draft.areas=[a]}
      $('areaLabel').textContent=draft.areas.join(' · ')
      dirtyEdit()
    }
    label.append(input,a)
    $('areas').append(label)
  }
  for(const id of ['filter','period','district','search'])$(id).oninput=list
  for(const id of fields)$(id).oninput=()=>{draft[id]=$(id).value;dirtyEdit()}
  list()
  openItem('rcaf')
}
start().catch(e=>{message(e.message);console.error(e)})

// Only the paired desktop exposes this bridge. Review saves remain independent.
if(window.deskPair){
  const bridge=window.deskPair, drafts=new Map()
  const feedback=text=>$('atlasStatus').textContent=text
  const row=()=>drafts.get(key)
  let state={}, request=null, confirmed=null
  $('atlasTab').hidden=false
  function update(){
    const r=row()
    const eligible=r && db.items[key].kind!=='Map' && db.items[key].start!=null &&
      r.year>=db.items[key].start && r.year<=db.items[key].end
    $('applyEdit').disabled=!state.writable || !eligible || !r.note.trim() ||
      confirmed!==JSON.stringify(r) || !!request
    $('undoEdit').disabled=!state.undo || !!request
    $('undoEdit').textContent=state.undo?'Undo · '+state.undo:'Undo last edit'
    $('pickPin').disabled=$('pickFeature').disabled=!state.ready || !!request
    $('previewEdit').disabled=!state.ready || !r?.point || !!request
    $('pickPin').title=$('pickFeature').title=state.ready?'':'Waiting for the atlas to open'
    $('pickLabel').textContent=r?.point?
      (r.target?'Feature · '+r.name:'Pin · '+r.point.map(n=>n.toFixed(5)).join(', ')):'No location selected'
    bridge.send('draft',[...drafts.values()].some(v=>v.changed))
  }
  const proposal=r=>({source:r.source,year:r.year,name:r.name,note:r.note,point:r.point,target:r.target})
  window.syncAtlasDraft=()=>{
    const item=db.items[key]
    if(!drafts.has(key)) drafts.set(key,{source:key,year:item.start||'',name:'',note:draft.notes||'',point:draft.subject,target:''})
    const r=row()
    if(!r.changed&&!r.target)r.point=draft.subject
    $('atlasYear').value=r.year
    $('atlasName').value=r.name
    $('atlasNote').value=r.note
    feedback(item.date+' · Preview before applying. Use the catalogue date range for photo edits.')
    update()
  }
  for(const id of ['atlasYear','atlasName','atlasNote'])$(id).oninput=()=>{
    Object.assign(row(),{year:Number($('atlasYear').value),name:$('atlasName').value,note:$('atlasNote').value,changed:true})
    confirmed=null
    update()
  }
  async function refresh(){
    state=await bridge.send('status')
    if(state.error)feedback(state.error)
    update()
  }
  bridge.receive(data=>{
    if(data.type==='reset'||data.type==='ready'){
      request=confirmed=null
      refresh()
      return
    }
    const pending=request
    request=null
    if(data.type==='error')feedback(data.error)
    if(data.type==='cleared')feedback('Preview cleared. Your draft is still here.')
    if(pending?.source===key){
      if(data.type==='picked'){
        Object.assign(row(),{year:data.year,name:data.name||row().name,point:data.point,target:data.target,changed:true})
        window.syncAtlasDraft()
        feedback('Location selected. Add a name and evidence, then preview.')
      }
      if(data.type==='shown'&&pending.snapshot===JSON.stringify(row())){
        confirmed=pending.snapshot
        feedback('Preview only. Check the atlas. Applying requires a dated photo and evidence.')
      }
    }
    update()
  })
  async function send(action){
    const r=row()
    const write=action==='apply'||action==='undo'
    if(write&&!confirm(action==='apply'?'Save this observation in the research copy? This replaces any entry for this source and year.':'Undo the last applied atlas observation?'))return
    const pending={source:key,snapshot:JSON.stringify(r)}
    request=pending
    confirmed=null
    feedback(['point','feature'].includes(action)?'Click the atlas, or press Esc in the atlas to cancel.':'Waiting for atlas…')
    update()
    try{
      const result=await bridge.send(action,write?{token:state.token,row:proposal(r)}:proposal(r))
      if(result.error)throw Error(result.error)
      if(write){
        state={...result,ready:false}
        if(action==='apply'&&pending.snapshot===JSON.stringify(r))r.changed=false
        feedback(action==='apply'?'Applied to the research copy.':'Last change undone.')
        request=null
        await refresh()
      }
    }catch(e){
      request=null
      feedback(e.message)
      await refresh()
    }
  }
  for(const [id,action] of Object.entries({pickPin:'point',pickFeature:'feature',previewEdit:'preview',clearEdit:'clear',applyEdit:'apply',undoEdit:'undo'}))
    $(id).onclick=()=>send(action)
  refresh()
}
