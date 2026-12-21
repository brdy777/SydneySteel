'use strict'
// The studio and the standalone 3D preview use the same source reader.
const StreetSources=(()=>{
 const archive=(title,id,note)=>({
  title,file:id+'.jpg',credit:'Nova Scotia Archives · '+id,note,
  url:'https://archives.novascotia.ca/maps/archives/?ID='+id
 })
 const plans={
  1900:archive('1900 · Plan of Sydney',1265,'Partial town plan. Junctions are approximate and street spellings may be normalized.'),
  1934:{title:'1934 · Illustrated plan',file:'beaton1934.jpg',size:[1694,976],credit:'Beaton Institute · bi-map-216',
   url:'https://archives.novascotia.ca/communityalbums/capebreton/archives/?ID=741',
   note:'The illustration distorts distances. The street drawing follows its labelled routes and approximate junctions.'},
  1955:archive('1952–57 · City of Sydney',1639,'The archive dates this sheet to a range. It cannot establish the opening year of a street.'),
  1978:archive('1978 · Town street map',1966,'Routes follow printed junctions. Exact bends, endpoints and individual lanes are approximate.')
 }
 const federal={title:'1988–96 · Federal roads',credit:'NRCan · NTDB 011K01 · edition 4.6',
  url:'https://ftp.maps.canada.ca/pub/nrcan_rncan/vector/ntdb_bndt/50k_shp_en/011/k/bndt_011k01_shp_en.zip',
  note:'These lines come from the digital road and bridge layers. The 1994 index groups several survey years.'}
 const aerial={title:'2006 · Aerial photograph',credit:'Service Nova Scotia · 1:2,000 mosaic',file:'ortho2.jpg',size:[1200,1154.4],
  url:'https://nsgiwa.novascotia.ca/arcgis/rest/services/BASE/BASE_NSODB_2k_WM84/MapServer',
  note:'The traces follow visible road surfaces around the works. The photograph does not establish when they opened.'}
 function source(p,sheet){
  if(p.src==='ST')return plans[sheet]
  if(p.src==='NT')return federal
  if(p.src==='AIR')return aerial
  if(p.src==='RN')return {title:p.validYear+' · CanVec roads',credit:'NRCan · CanVec 011K01 · edition 12.0',
   url:censusRoads.source,note:'Only segments with this source year are shown. Earlier versions and removed roads can be missing.'}
  if(p.src==='NS'){
   const crossings=p.key.startsWith('62ap')
   return {title:crossings?'Modern · Crossings':'Modern · Roads',credit:'Province of Nova Scotia · mixed dates',
    url:'https://data.novascotia.ca/d/'+(crossings?'62ap-bhwk':'a6gf-w68e'),
    note:'The modern extract combines several capture dates. The 2024 index is a viewing date.'}
  }
  return {title:'Project observations',credit:p.source||'Project record',note:p.note||''}
 }
 function groups(records,sheet){
  const byTitle=new Map()
  for(const f of records){
   if(f.properties.group!=='Streets')continue
   const info=source(f.properties,sheet)
   if(!byTitle.has(info.title))byTitle.set(info.title,{...info,roads:[]})
   byTitle.get(info.title).roads.push(f)
  }
  return [...byTitle.values()].sort((a,b)=>a.title.localeCompare(b.title))
 }
 function element(parent,tag,text,cls){
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text!=null)node.textContent=text
  parent.append(node)
  return node
 }
 function drawing(roads,selected){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  const paths=['','']
  for(const {geometry:g,properties:p} of roads){
   const lines=g.type==='LineString'?[g.coordinates]:g.coordinates
   for(const line of lines){
    const points=line.map(([lng,lat])=>{
     const x=Math.round((lng+60.2)*771400),y=Math.round((46.15-lat)*1111600)
     left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)
     return x+','+y
    })
    paths[Number(p.key===selected)]+='M'+points.join('L')
   }
  }
  const pad=Math.max(right-left,bottom-top,100)*.045
  svg.setAttribute('viewBox',[left-pad,top-pad,right-left+2*pad,bottom-top+2*pad].join(' '))
  paths.forEach((d,i)=>{
   if(!d)return
   const path=document.createElementNS(svg.namespaceURI,'path')
   path.setAttribute('d',d)
   path.setAttribute('vector-effect','non-scaling-stroke')
   path.setAttribute('stroke',i?'#ffab64':'#84dfd0')
   path.setAttribute('stroke-width',i?4:1.5)
   path.setAttribute('fill','none')
   svg.append(path)
  })
  return svg
 }
 // Only draw on the original where the traced pixel coordinates were retained.
 function original(parent,item,selected){
  const wrap=document.createElement('div')
  const img=element(wrap,'img')
  img.alt=item.title
  img.src='assets/'+item.file
  const bar=pane(parent,'Original layout',wrap)
  if(!item.size)return
  const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg')
  overlay.setAttribute('viewBox','0 0 '+item.size.join(' '))
  for(const {properties:p} of item.roads){
   if(!p.pixels)continue
   const line=document.createElementNS(overlay.namespaceURI,'polyline')
   line.setAttribute('points',p.pixels)
   line.setAttribute('stroke',p.key===selected?'#ffab64':'#42ffe7')
   line.setAttribute('stroke-width',p.key===selected?'8':'4')
   line.setAttribute('fill','none')
   overlay.append(line)
  }
  wrap.append(overlay)
  const toggle=element(bar,'button','Trace')
  bar.children[0].after(toggle)
  function reveal(on){
   overlay.style.display=on?'block':'none'
   toggle.setAttribute('aria-pressed',String(on))
  }
  toggle.onclick=()=>reveal(toggle.getAttribute('aria-pressed')!=='true')
  reveal(Boolean(selected&&item.roads.some(f=>f.properties.key===selected)))
 }
 function pane(parent,label,content){
  const box=element(parent,'section'),bar=element(box,'div',null,'ss-row')
  element(bar,'b',label)
  const viewport=element(box,'div',null,'ss-viewport')
  viewport.append(content)
  let x=0,y=0,scale=1
  function apply(){content.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'}
  function zoom(amount,dx=0,dy=0){
   const next=Math.max(1,Math.min(32,scale*amount))
   x=dx+(x-dx)*next/scale
   y=dy+(y-dy)*next/scale
   scale=next
   if(scale===1)x=y=0
   apply()
  }
  for(const [name,action] of [['−',()=>zoom(1/1.6)],['+',()=>zoom(1.6)],['Fit',()=>zoom(0)]]){
   const b=element(bar,'button',name)
   b.setAttribute('aria-label',label+' · '+({'−':'Zoom out','+':'Zoom in',Fit:'Fit'}[name]))
   b.onclick=action
  }
  viewport.onwheel=e=>{
   e.preventDefault()
   const r=viewport.getBoundingClientRect()
   zoom(e.deltaY<0?1.25:.8,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
  }
  viewport.onpointerdown=e=>viewport.setPointerCapture(e.pointerId)
  viewport.onpointermove=e=>{
   if(!viewport.hasPointerCapture(e.pointerId)||scale===1)return
   x+=e.movementX;y+=e.movementY;apply()
  }
  viewport.ondblclick=()=>zoom(0)
  return bar
 }
 function open({title,records,sheet,selected,message}){
  const items=groups(records,sheet)
  const dialog=element(document.body,'dialog',null,'street-reader')
  dialog.setAttribute('aria-label','Street sources')
  dialog.onclose=()=>dialog.remove()
  dialog.onkeydown=e=>e.stopPropagation()
  const header=element(dialog,'div',null,'ss-row ss-header')
  element(header,'b','Street sources · '+title)
  element(header,'button','Close').onclick=()=>dialog.close()
  if(message)element(dialog,'p',message,'ss-warning')
  if(items.length){
   const controls=element(dialog,'div',null,'ss-row ss-controls')
   const picker=element(controls,'select')
   picker.setAttribute('aria-label','Street source')
   items.forEach(({title,roads},i)=>{
    const option=element(picker,'option',title+' · '+roads.length.toLocaleString()+' segments')
    option.value=i
    if(selected&&roads.some(f=>f.properties.key===selected))option.selected=true
   })
   const citation=element(controls,'span')
   const link=element(controls,'a')
   link.target='_blank';link.rel='noopener'
   const panels=element(dialog,'div',null,'ss-panels')
   const note=element(dialog,'p')
   function show(){
    const item=items[picker.selectedIndex]
    citation.textContent=item.credit
    link.hidden=!item.url
    link.href=item.url||''
    link.textContent=item.url?.endsWith('.zip')?'Source ZIP ↗':'Source record ↗'
    panels.replaceChildren()
    const road=item.roads.find(f=>f.properties.key===selected)
    pane(panels,'Street skeleton',drawing(item.roads,selected))
    if(item.file)original(panels,item,selected)
    note.textContent=(road?road.properties.name+' is highlighted in orange. ':'')+item.note+
     (item.size?' Use Trace to see the recorded lines on the original.':item.file?' The original keeps its printed orientation.':'')+' Drag to pan after zooming.'
   }
   picker.onchange=show
   show()
  }
  dialog.showModal()
 }
 return {open,plans,source}
})()
