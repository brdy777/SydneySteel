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
const references=new Map()
const row=k=>k===key?draft:references.get(k)??db.rows[k]
function editable(k){
  if(k!==key&&!references.has(k))references.set(k,structuredClone(db.rows[k]))
  return row(k)
}
const label=k=>db.items[k].date+' · '+db.items[k].title
const dirtyEdit=()=>{dirty=true; window.deskPair?.send('dirty',true); message(references.size?'Unsaved · '+references.size+' reference(s) included':'Unsaved edits')}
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
  if(id!=='links'&&(editing?.view===secondary||drawing===secondary))choose('pan')
  if(id!=='links')closeComparison()
  all('[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);$(b.dataset.page).hidden=b.dataset.page!==id})
  $('scroll').scrollTop=0
  if(id==='transfer')window.syncAtlasDraft?.()
  if(id==='references')renderReferences()
  if(id==='objects')showObjects()
  if(id==='locate') initMap()
  if(id==='links'){targets()}
}
function openItem(k,force=false) {
  if (!k||saving||(!force&&dirty&&!confirm('Discard all unsaved edits, including any reference photos?'))) return
  references.clear()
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
  return true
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
    const edits=[key,...references.keys()].map(k=>({key:k,rev:db.revisions[k],row:row(k)}))
    const response=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({edits})})
    const result=await response.json()
    if (!response.ok) throw Error(result.error)
    for(const edit of edits){
      db.revisions[edit.key]=result.revisions[edit.key]
      db.rows[edit.key]=structuredClone(edit.row)
    }
    references.clear()
    dirty=false
    window.deskPair?.send('dirty',false)
    message('Saved · '+(edits.length>1?edits.length+' photos':db.revisions[key]))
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
      references.clear()
      choose('pan')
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
    this.observer=new ResizeObserver(()=>{
      const w=this.canvas.clientWidth,h=this.canvas.clientHeight
      if(!w||!h||!this.img)return
      if(this.frame)return this.focus(this.frame)
      if(!this.custom)return this.fit()
      this.x+=(w-this.width)/2
      this.y+=(h-this.height)/2
      this.width=w
      this.height=h
      this.paint()
    })
    this.observer.observe(this.canvas)
    const c=this.canvas
    c.onwheel=e=>{e.preventDefault();this.zoom(e.deltaY<0?1.2:1/1.2,e.offsetX,e.offsetY)}
    c.onpointerdown=e=>{
      if(!this.img||e.button!==0)return
      const p=this.normal(e)
      if(tool!=='pan'){
        if((drawing&&drawing!==this)||p.some(v=>v<0||v>1))return
        drawing=this
        points.push(p)
        if(tool==='point'||(!multi()&&points.length===2))finish()
        else{
          $('finish').disabled=points.length<(tool==='polygon'?3:2)
          $('trace').disabled=true
          this.paint()
        }
        return
      }
      const hit=this.hit(e)
      c.setPointerCapture(e.pointerId)
      this.drag={x:e.clientX,y:e.clientY,left:this.x,top:this.y}
      if(hit){
        this.drag.hit=hit
        this.drag.before=row(this.key).marks[hit.i][3]
      }
    }
    c.onpointermove=e=>{
      const d=this.drag
      if(!d){
        if(this.img&&tool==='pan')c.style.cursor=this.hit(e)?'move':'grab'
        return
      }
      const dx=e.clientX-d.x,dy=e.clientY-d.y
      if(d.hit){
        if(!d.moved&&Math.hypot(dx,dy)<3)return
        d.moved=true
        const {i,j}=d.hit,whole=j===0&&!e.shiftKey
        const offsets=[dx/(this.img.width*this.scale),dy/(this.img.height*this.scale)]
        for(const pt of whole?d.before:[d.before[j]]){
          offsets.forEach((v,k)=>offsets[k]=Math.max(-pt[k],Math.min(1-pt[k],v)))
        }
        resetDecision(editable(this.key),i)
        editable(this.key).marks[i][3]=d.before.map((pt,n)=>whole||n===j?pt.map((v,k)=>v+offsets[k]):pt)
        dirtyEdit()
      }else{
        this.frame=null
        this.custom=true
        this.x=d.left+dx
        this.y=d.top+dy
      }
      this.paint()
    }
    c.onpointerup=()=>{
      const hit=this.drag?.hit
      this.drag=null
      if(hit)selectMark(this,hit.i)
    }
    c.onlostpointercapture=()=>this.drag=null
    c.ondblclick=e=>{if(tool==='pan'&&this.img&&!this.hit(e))this.fit()}
  }
  normal(e){
    return [(e.offsetX-this.x)/(this.scale*this.img.width),(e.offsetY-this.y)/(this.scale*this.img.height)]
  }
  hit(e){
    if(!showMarks)return
    const marks=row(this.key).marks
    for(let i=marks.length-1;i>=0;i--){
      const j=marks[i][3].findIndex(([a,b],n)=>Math.hypot(
        e.offsetX-this.x-a*this.img.width*this.scale,e.offsetY-this.y-b*this.img.height*this.scale)<(n?7:12))
      if(j>=0)return {i,j}
    }
  }
  // Bookmarks are rectangles in scan pixels. They never alter mark coordinates.
  focus(frame) {
    this.frame=frame
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(!this.img||!w||!h)return
    const [x,y,width,height]=frame
    this.width=w
    this.height=h
    this.scale=Math.min(w/width,h/height)
    this.x=w/2-x*this.scale
    this.y=h/2-y*this.scale
    this.custom=true
    this.paint()
  }
  load(k) {
    this.frame=null
    this.key=k
    this.img=null
    this.paint()
    const img=new Image()
    img.onload=()=>{
      if(img!==this.loading)return
      this.img=img
      if(this.frame)this.focus(this.frame)
      else this.fit()
    }
    this.loading=img
    img.onerror=()=>{if(img===this.loading)message('Image unavailable. Check the original.')}
    img.src=imageURL(k)
  }
  fit() {
    this.frame=null
    if(!this.img||!this.canvas.clientWidth)return
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    this.width=w
    this.height=h
    this.custom=false
    this.scale=Math.min(w/this.img.width,h/this.img.height)
    this.x=(w-this.scale*this.img.width)/2
    this.y=(h-this.scale*this.img.height)/2
    this.paint()
  }
  zoom(factor,a=this.canvas.clientWidth/2,b=this.canvas.clientHeight/2) {
    if(!this.img)return
    this.frame=null
    this.custom=true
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
    if(this===drawing&&points.length)marks.push(['',tool,'',points])
    ctx.shadowBlur=3
    ctx.shadowColor='#000'
    ctx.font='bold 12px system-ui'
    marks.forEach(([mid,kind,name,pts],i)=>{
      const xy=pts.map(([a,b])=>[this.x+a*w,this.y+b*h])
      ctx.strokeStyle=ctx.fillStyle=mid&&!(editing?.view===this&&editing.i===i)?'#ffd076':'#8ae4d0'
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
      for(const pt of xy.slice(1)){
        ctx.beginPath()
        ctx.arc(...pt,4,0,Math.PI*2)
        ctx.fill()
      }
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
let editing=null,drawing=null
const multi=()=>tool==='polygon'||(tool==='line'&&$('trace').checked)
function closeEditor(){
  editing=null
  $('markEdit').hidden=true
  primary.paint()
  secondary.paint()
}
function selectMark(view,i){
  const [id,,name]=row(view.key).marks[i]
  editing={view,i}
  const right=view===secondary
  if(!right&&!$('references').hidden)renderReferences(id)
  if(!right&&!$('objects').hidden){
    const hit=draft.objects?.find(o=>o.mark===id)
    showObjects(hit?.id??$('objectId').value,id)
  }
  $(right?'to':'from').value=id
  $('markEdit').hidden=false
  $('markSide').textContent=(right?'Right ':$('second').hidden?'Mark ':'Left ')+(i+1)
  $('markLabel').value=name
  $('removeMark').hidden=right
  primary.paint()
  secondary.paint()
}
$('markLabel').oninput=()=>{
  const {view,i}=editing,name=$('markLabel').value.trim()
  if(!name)return
  resetDecision(editable(view.key),i)
  editable(view.key).marks[i][2]=name
  dirtyEdit()
  renderMarks()
  connections()
}
$('markLabel').onblur=()=>{
  if(editing)$('markLabel').value=row(editing.view.key).marks[editing.i][2]
}
$('removeMark').onclick=()=>$('marks').children[editing.i].lastElementChild.click()
$('doneMark').onclick=closeEditor
$('markLabel').onkeydown=e=>{if(e.key==='Enter')closeEditor()}
$('trace').onchange=()=>choose('line')
function choose(kind) {
  tool=kind
  points=[]
  drawing=null
  closeEditor()
  for(const id of ['photo','other'])$(id).style.cursor=kind==='pan'?'grab':'crosshair'
  all('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool))
  $('traceOption').hidden=kind!=='line'
  $('trace').disabled=false
  $('finish').hidden=!multi()
  $('finish').disabled=true
  $('cancel').hidden=kind==='pan'
  $('hint').textContent={
    pan:'Scroll to zoom · Drag background to pan · Drag a number to move, a dot to reshape · Double-click to fit',
    point:'Click a landmark, such as a street corner. Give it a name below.',
    polygon:'Click at least three corners of a block or roof. Finish closes the shape.',
    line:multi()?'Click along a visible edge. Finish ends the trace without closing it.':'Click both ends of a street segment. For a shoreline, choose Trace bends.',
    arrow:'Click the tail, then the detail you want to point to.'
  }[kind]
  if(kind!=='pan'&&!showMarks)$('overlay').click()
}
function finish() {
  if(!drawing||points.length<(tool==='polygon'?3:tool==='point'?1:2))return
  const view=drawing,marks=editable(view.key).marks,i=marks.length
  marks.push([crypto.randomUUID(),tool,tool[0].toUpperCase()+tool.slice(1)+' '+(i+1),points])
  dirtyEdit()
  renderMarks()
  choose('pan')
  selectMark(view,i)
  $('markLabel').select()
}
function renderMarks() {
  $('markHelp').textContent=(['rcaf','nsis-19719'].includes(key)&&!db.revisions[key]?'Starter marks are suggestions. Check References. ':'')+'Click a number to edit. Delete removes a mark. Hide marks only changes the view.'
  $('marks').replaceChildren()
  draft.marks.forEach(([id,kind,name],i)=>{
    const div=node('div','','entry pair'),input=node('input')
    input.value=name
    input.setAttribute('aria-label','Mark '+(i+1))
    input.onchange=()=>{
      if(!input.value.trim()){input.value=draft.marks[i][2];return}
      resetDecision(draft,i)
      draft.marks[i][2]=input.value
      dirtyEdit();markOptions();connections()
    }
    div.append(button(String(i+1),()=>{choose('pan');selectMark(primary,i)}),input,button('Delete',()=>{
      if(draft.objects?.some(o=>o.mark===id)){
        message('Unlink this mark in Objects first.');return
      }
      if(draft.links.some(l=>l[0]===id)||Object.values(db.rows).some(r=>r.links.some(l=>l[1]===key&&l[2]===id))){
        message('Remove the link before deleting its mark.');return
      }
      closeEditor()
      resetDecision(draft,i)
      if(draft.checks)delete draft.checks[id]
      draft.marks.splice(i,1)
      dirtyEdit();renderMarks();primary.paint()
    }))
    $('marks').append(div)
  })
  markOptions()
  if(!$('references').hidden)renderReferences(draft.marks[editing?.i]?.[0])
}
const markName=(k,id)=>row(k).marks.find(m=>m[0]===id)?.[2]||'Whole image'
function markOptions(){
  const select=(id,k)=>{
    const previous=$(id).value
    options(id,[['','Whole image'],...row(k).marks.map(([mid,,name],i)=>[mid,(i+1)+' · '+name])])
    if(row(k).marks.some(m=>m[0]===previous))$(id).value=previous
  }
  if(!$('objects').hidden){
    const old=$('objectMark').value
    refreshObjectMarks(old,true)
  }
  select('from',key)
  if($('target').value)select('to',$('target').value)
}
function targets(){
  const keys=Object.keys(db.items).filter(k=>k!==key&&($('find').value.trim()||db.rows[k].status!=='Unusable'||draft.links.some(l=>l[1]===k))&&matches(k,$('find').value))
  const score=k=>draft.links.some(l=>l[1]===k)||db.rows[k].links.some(l=>l[1]===key)?10:draft.areas.filter(a=>a!=='Unplaced'&&db.rows[k].areas.includes(a)).length
  keys.sort((a,b)=>score(b)-score(a))
  options('target',keys.map(k=>[k,label(k)]))
  const exact=$('find').value.trim()
  if(keys.includes(exact))$('target').value=exact
  markOptions()
  if(!$('links').hidden)compare()
}
function closeComparison(){
  $('second').hidden=true
  $('focusStudy').disabled=true
  $('studyQuestion').replaceChildren()
}
function compare() {
  closeComparison()
  if(editing?.view===secondary||drawing===secondary)choose('pan')
  $('to').value=''
  const target=$('target').value
  $('second').hidden=!target
  if(target){
    secondary.load(target)
    $('closeCompare').textContent='Close · '+db.items[target].date
  }
}
// Each pair opens original catalogue items. Questions are review prompts only.
const streetStudies=[
  ['1934 / 1952–57 · Fork',
    ['plan-1934',966,173,156,192],['plan-1639',2135,655,256,277],
    'Follow the narrow wedge above Whitney. Which arm reaches Sutherland, Cornishtown and St Peters? Check the branch separately from its name.'],
  ['1900 / 1934 · Road names',
    ['plan-1265',1587,803,244,243],['plan-1934',966,174,146,195],
    'Look for Old Cow Bay Road beside Grand Lake. Does the 1934 curve follow the same route? Compare the labels before using the current Atlas names.'],
  ['Blueprint / 1952–57 · Whitney',
    ['ns-1618-1',1882,2330,536,417],['plan-1639',2147,751,280,238],
    'The blueprint is undated. Starting at Sheriff, compare Stornaway, Davenport, Ashby and Whitney in order. Check where Whitney meets Prince.'],
  ['1900 / Burns plan · North side',
    ['plan-1265',1505,782,255,205],['ns-1266-1',1440,1420,1660,1160],
    'Check Cabot, Vulcan and the Cornish Town crossing. A subdivision drawing alone cannot establish which streets were built.'],
  ['1952–57 / 1978 · Welton',
    ['plan-1639',2089,608,361,427],['plan-1966',859,661,272,244],
    'Compare Grand Lake with Welton using the sports centre, Margaret and Willow. Look for the Prince arm separately. The sheets do not date a renaming.'],
  ['1978 / 1980 · Sports centre',
    ['plan-1966',875,654,286,244],['ns-1996-2',856,664,295,250],
    'Check Gray, Lorne, St Peters and the approaches to the sports centre. Similar drawings may share a source.'],
  ['1934 / 1952–57 · Cornishtown',
    ['plan-1934',964,186,115,119],['plan-1639',2118,673,184,190],
    'Start at Margaret, then find Cornishtown on each side. Is it one crossing or two offset streets? Look for Norwood and Kane.'],
  ['1978 / 1980 · East of Welton',
    ['plan-1966',916,596,139,151],['ns-1996-2',925,608,149,159],
    'Check Dixon, Rosewood, Lynne and Tillock against Lorne and the sports centre. Verify each extent separately.'],
  ['1952–57 / 1980 · St Peters',
    ['plan-1639',2182,551,268,253],['ns-1996-2',864,662,188,173],
    'Trace St Peters back from Gray and Spruce. Where does the Prince branch meet it? Keep an open end if the later line is unclear.']
]
options('studyPair',streetStudies.map(([title],i)=>[String(i),title]))
function focusStudy(){
  const [,left,right,question]=streetStudies[$('studyPair').value]
  if(key!==left[0]||secondary.key!==right[0]||$('second').hidden)return
  primary.focus(left.slice(1))
  secondary.focus(right.slice(1))
  $('studyQuestion').replaceChildren(node('strong',db.items[key].date+' left · '+db.items[right[0]].date+' right'),question)
  $('focusStudy').disabled=false
}
$('studyPair').onchange=()=>{
  $('focusStudy').disabled=true
  $('studyQuestion').replaceChildren()
}
$('focusStudy').onclick=focusStudy
$('openStudy').onclick=()=>{
  const [,left,right]=streetStudies[$('studyPair').value]
  if(saving)return
  if(key!==left[0]&&!openItem(left[0]))return
  choose('pan')
  $('find').value=right[0]
  page('links')
  focusStudy()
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
$('closeCompare').onclick=()=>{choose('pan');closeComparison()}
$('find').oninput=targets
$('target').onchange=()=>{markOptions();compare()}
$('finish').onclick=finish
$('cancel').onclick=()=>choose('pan')
$('overlay').onclick=()=>{
  if(showMarks)choose('pan')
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
// Keep the photograph reachable even when both panes are fully extended.
function setupPanes(){
  const panes=[
    {side:'left',name:'Library',min:200,width:Math.min(310,innerWidth*.21)},
    {side:'right',name:'Inspector',min:288,width:Math.min(400,innerWidth*.25)}
  ]
  function layout(priority){
    let room=innerWidth-350
    for(const pane of panes){
      pane.size=pane.closed?0:Math.max(pane.min,pane.width)
      room-=pane.size
    }
    for(const p of priority===panes[0]?[...panes].reverse():panes){
      const cut=Math.max(0,Math.min(-room,p.size-p.min))
      p.size-=cut
      room+=cut
    }
    for(const p of panes){
      const toggle=$(p.side+'Toggle'),bar=$(p.side+'Split')
      $(p.name.toLowerCase()).hidden=!!p.closed
      toggle.textContent=(p.closed?'Show ':'Hide ')+p.name
      toggle.setAttribute('aria-expanded',String(!p.closed))
      bar.hidden=!!p.closed
      bar.setAttribute('aria-valuenow',Math.round(p.size))
      bar.setAttribute('aria-valuemin',p.min)
      bar.setAttribute('aria-valuemax',innerWidth-350-(panes.find(x=>x!==p).closed?0:panes.find(x=>x!==p).min))
      document.body.style.setProperty('--'+p.side,p.size+'px')
    }
  }
  for(const p of panes){
    const bar=$(p.side+'Split'),sign=p.side==='left'?1:-1
    $(p.side+'Toggle').onclick=()=>{p.closed=!p.closed;layout(p)}
    bar.title='Drag to resize or use arrow keys. Double-click to reset.'
    const size=w=>{p.width=w;layout(p);p.width=p.size}
    let start
    bar.onpointerdown=e=>{
      if(e.button!==0)return
      start=[e.clientX,p.size]
      bar.setPointerCapture(e.pointerId)
    }
    bar.onpointermove=e=>{if(start)size(start[1]+sign*(e.clientX-start[0]))}
    bar.onlostpointercapture=()=>start=null
    bar.ondblclick=()=>size(sign===1?260:350)
    bar.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.stopPropagation()
      e.preventDefault()
      size(p.size+sign*(e.key==='ArrowLeft'?-24:24))
    }
  }
  addEventListener('resize',()=>layout())
  layout()
}
setupPanes()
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

// Build the index from current reviews so discard, restore and exports agree.
function refreshObjectMarks(preferred,keep=false){
  options('objectMark',draft.marks.map(([id,,name],i)=>[id,(i+1)+' · '+name]))
  if(draft.marks.some(m=>m[0]===preferred))$('objectMark').value=preferred
  $('objectAdd').disabled=!draft.marks.length
  if(!keep||$('objectMark').value!==preferred)loadSighting()
}
function showObjects(selected,mark){
  const local=draft.objects||[]
  const names=new Map()
  for(const k of Object.keys(db.items))
    for(const o of row(k).objects||[])names.set(o.id,o.name)
  $('hereObjects').replaceChildren()
  if(!local.length)$('hereObjects').textContent=draft.marks.length?
    'Choose an existing object or create one below.':'Draw a mark on the photograph first.'
  for(const o of local){
    const n=draft.marks.findIndex(m=>m[0]===o.mark)
    const el=entry('hereObjects',o.name)
    el.append(button('Mark '+(n+1)+' · '+o.confidence,()=>{
      choose('pan')
      if(!showMarks)$('overlay').click()
      selectMark(primary,n)
      showObjects(o.id,o.mark)
    }))
  }
  options('objectId',[['','+ Create new object'],...[...names].sort((a,b)=>a[1].localeCompare(b[1]))])
  const focus=local.find(o=>o.mark===draft.marks[editing?.i]?.[0])
  const id=selected??focus?.id??local[0]?.id??''
  $('objectId').value=names.has(id)?id:''
  $('objectName').value=''
  displayObject(mark??focus?.mark)
}
function displayObject(mark){
  const id=$('objectId').value
  $('newObject').hidden=!!id
  $('objectHistory').replaceChildren()
  const keys=Object.keys(db.items).sort((a,b)=>(db.items[a].start??Infinity)-(db.items[b].start??Infinity))
  for(const k of keys)for(const o of row(k).objects||[]){
    if(o.id!==id)continue
    const n=row(k).marks.findIndex(m=>m[0]===o.mark)
    const el=entry('objectHistory',label(k),o.note)
    el.append(node('div','Mark '+(n+1)+' · '+markName(k,o.mark)+' · '+o.confidence,'caption'))
    if(o.citation)el.append(node('p',o.citation,'caption'))
    if(k===key){
      el.append(button('Edit',()=>{
        refreshObjectMarks(o.mark)
        $('objectNote').focus()
      }),button('Unlink',()=>{
        draft.objects=draft.objects.filter(v=>v!==o)
        dirtyEdit()
        showObjects(id)
      }))
    }else el.append(button('Open mark '+(n+1),()=>{
      openItem(k)
      if(key!==k)return
      page('objects')
      if(!showMarks)$('overlay').click()
      selectMark(primary,n)
      showObjects(id,o.mark)
    }))
  }
  refreshObjectMarks(mark??draft.objects?.find(o=>o.id===id)?.mark??draft.marks[editing?.i]?.[0]??'')
}
function currentSighting(){
  return draft.objects?.find(o=>o.id===$('objectId').value&&o.mark===$('objectMark').value)
}
function loadSighting(){
  const o=currentSighting()
  $('objectConfidence').value=o?.confidence||'Possible'
  $('objectNote').value=o?.note||''
  $('objectCitation').value=o?.citation||''
  $('objectAdd').textContent=o?'Update sighting':'Link mark'
}
$('objectId').onchange=()=>displayObject()
$('objectMark').onchange=loadSighting
$('objectAdd').onclick=()=>{
  const picker=$('objectId'),mark=$('objectMark').value
  const name=picker.value?picker.selectedOptions[0].textContent:$('objectName').value.trim()
  const note=$('objectNote').value.trim()
  if(!name||!note||!mark)return message('Choose a mark, name the object and describe the evidence.')
  if(!picker.value&&[...picker.options].some(o=>o.value&&o.textContent.toLowerCase()===name.toLowerCase()))
    return message('Choose the existing object or give this one a distinct name.')
  const id=picker.value||crypto.randomUUID()
  const sighting={id,name,mark,note,confidence:$('objectConfidence').value,citation:$('objectCitation').value.trim()}
  const old=currentSighting()
  if(old)Object.assign(old,sighting)
  else (draft.objects??=[]).push(sighting)
  dirtyEdit()
  showObjects(id,mark)
  $('objectHistory').scrollIntoView({block:'nearest'})
}

// Review the image independently of any proposed map location.
function resetDecision(r,i){
  const id=r.marks[i][0]
  if(r.checks?.[id])r.checks[id].state='Pending'
  for(const item of r.geometry?.items||[])if(item.sourceMark===id){
    delete item.sourceMark
    item.confidence='Rejected'
    item.name=('Superseded · '+item.name).slice(0,120)
  }
}
let activeRef
function renderReferences(id){
  activeRef=draft.marks.find(m=>m[0]===id)
  const date=db.items[key].date
  $('refDate').textContent=date+' · Photo references'
  $('refContext').textContent=key==='rcaf'?
    'Winter · Check the George Street openings behind Victoria Park. The proposed street names and house positions need review.':
    key==='nsis-19719'?'Leaf-on view · Exposure year unknown. Review the North End, railway, creek and plant separately from 1942.':
    'Decisions apply only to this source. Select a mark or draw one above.'
  const other=key==='rcaf'?'nsis-19719':key==='nsis-19719'?'rcaf':null
  $('refOther').hidden=!other
  $('refOther').textContent=key==='rcaf'?'Open undated aerial':'Open 1942 aerial'
  $('refOther').onclick=()=>{
    openItem(other)
    if(key===other)page('references')
  }
  const state=mid=>draft.checks?.[mid]?.state||'Pending'
  $('refCount').textContent=draft.marks.length+' marks · '+draft.marks.filter(m=>state(m[0])==='Pending').length+' pending'
  $('refList').replaceChildren()
  draft.marks.forEach(([mid,,name,pts],i)=>{
    const b=button((i+1)+' · '+name,()=>{
      if(!primary.img)return message('Wait for the image to load.')
      choose('pan')
      if(!showMarks)$('overlay').click()
      primary.fit()
      const [a,b]=pts[0]
      primary.zoom(3)
      primary.x=primary.width/2-a*primary.img.width*primary.scale
      primary.y=primary.height/2-b*primary.img.height*primary.scale
      selectMark(primary,i)
      $('refEdit').scrollIntoView({block:'nearest'})
    })
    b.dataset.mark=mid
    b.classList.toggle('active',id===mid)
    b.append(node('span',state(mid)))
    $('refList').append(b)
  })
  $('refEdit').hidden=!activeRef
  if(!activeRef)return
  const [,kind,name,[[x,y]]]=activeRef
  $('refName').textContent=name+' · '+state(id)
  $('refPixel').textContent=kind+' · '+Math.round(x*db.items[key].width)+', '+Math.round(y*db.items[key].height)+' px on original'
  $('refNote').value=draft.checks?.[id]?.note||''
  $('refMap').disabled=kind!=='point'||state(id)!=='Confirmed'
  $('refMap').textContent=kind!=='point'?'Draw a point to map a detail':state(id)!=='Confirmed'?'Confirm before mapping':'Choose map point'
}
function decideReference(state){
  const id=activeRef[0],note=$('refNote').value
  if(state!=='Pending'&&!note.trim())return message('Describe your evidence before deciding.')
  if(state!=='Confirmed')resetDecision(draft,draft.marks.indexOf(activeRef))
  ;(draft.checks??={})[id]={state,note}
  dirtyEdit()
  renderReferences(id)
}
$('refNote').oninput=()=>{
  const id=activeRef[0]
  const check=(draft.checks??={})[id]??={state:'Pending',note:''}
  check.note=$('refNote').value
  if(!check.note.trim()&&check.state!=='Pending')decideReference('Pending')
  else dirtyEdit()
}
$('refConfirm').onclick=()=>decideReference('Confirmed')
$('refReject').onclick=()=>decideReference('Rejected')
$('refReset').onclick=()=>decideReference('Pending')
$('refMap').onclick=()=>{
  if(activeRef?.[1]==='point'&&draft.checks?.[activeRef[0]]?.state==='Confirmed')
    window.linkReviewedPoint(activeRef)
}
