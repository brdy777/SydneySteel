'use strict'
if(window.atlasPair){
  const bridge=window.atlasPair
  const open=document.createElement('button')
  open.textContent='Archive desk'
  open.id='open-desk'
  open.className='float'
  open.onclick=()=>bridge.report({type:'desk'})
  document.body.append(open)
  let picking=null,previous=null,latest
  if(map.loaded())bridge.report({type:'ready'})
  else map.once('load',()=>bridge.report({type:'ready'}))
  function finishPick(){
    picking=null
    open.textContent='Archive desk'
    map.getCanvas().style.cursor=''
  }
  window.pickArchivePoint=event=>{
    if(!picking)return false
    const {action,id}=picking
    const feature=action==='feature'?hit(event):null
    const p=feature?.properties
    if(action==='feature'&&(!p?.key||!p.name||p.src==='ARCHIVE'||records.filter(r=>r.properties.key===p.key).length!==1)){
      open.textContent='Choose a named feature · Esc cancels'
      return true
    }
    finishPick()
    bridge.report({type:'picked',id,point:event.lngLat.toArray(),target:p?.key||'',name:p?.name||'',year:period.year})
    return true
  }
  document.addEventListener('keydown',e=>{
    if(picking&&e.key==='Escape'){
      bridge.report({type:'error',id:picking.id,error:'Pick cancelled.'})
      finishPick()
    }
  })
  bridge.receive(async ({action,id,row})=>{
    latest=id
    finishPick()
    if(action==='point'||action==='feature'){
      picking={action,id}
      open.textContent=(action==='point'?'Click a location':'Click a feature')+' · Esc cancels'
      map.getCanvas().style.cursor='crosshair'
      return
    }
    clearTimeout(scrubTimer)
    if(action==='clear'){
      const restore=previous
      previous=archiveDraft=null
      if(restore){
        if(!await show(atYear(restore.year))||latest!==id)return
        map.jumpTo(restore.view)
        select(records.filter(r=>restore.keys.includes(r.properties.key)))
      }
      bridge.report({id,type:'cleared'})
      return
    }
    if(!previous)previous={view:camera(),keys:selection.map(r=>r.properties.key).filter(Boolean),year:period.year}
    archiveDraft=row
    if(!await show(atYear(row.year))||latest!==id)return
    const match=records.find(r=>r.properties.key===(row.target||'archive-'+row.source+'-'+row.year))
    if(!match){
      archiveDraft=null
      bridge.report({id,type:'error',error:'Feature missing in this year. Pick it on the correct map.'})
      return
    }
    select([match],true)
    bridge.report({id,type:'shown'})
  })
}
