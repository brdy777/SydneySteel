const assert=require('node:assert/strict')

module.exports=async p=>{
 assert.equal(await p.inputValue('#mode'),'asof')
 // Inspect the actual canvas paths, including casings, rather than searching source text for dash syntax.
 const results=await p.evaluate(()=>{
  const out=[]
  const stroke=c.stroke
  try{
   for(const n of [1900,1934,1955,1978,1994,2006,2024]){
    change(n)
    map.setView([46.145,-60.189],13,{animate:false})
    const calls=[]
    c.stroke=function(path){
     if(path)calls.push({path,dash:this.getLineDash(),colour:this.strokeStyle})
     return stroke.apply(this,arguments)
    }
    paint()
    c.stroke=stroke
    const roads=visible.filter(f=>f.properties.group==='Streets')
    const paths=new Set(hit.filter(([,f])=>f.properties.group==='Streets').map(([path])=>path))
    const draws=calls.filter(call=>paths.has(call.path))
    const inner=draws.map(call=>call.colour===color('Streets'))
    const invalid=roads.filter(({properties:q})=>q.context||q.src==='ST'&&(!q.sheets?.includes(n)||!q.source||!q.note))
    out.push({
     n,era,count:roads.length,sources:[...new Set(roads.map(f=>f.properties.src))],
     invalid:invalid.slice(0,3).map(f=>f.properties.key),
     paths:paths.size,drawn:new Set(draws.map(call=>call.path)).size,
     dashed:draws.filter(call=>call.dash.length).length,
     centres:inner.filter(Boolean).length,
     uninterrupted:inner.lastIndexOf(false)<inner.indexOf(true)
    })
   }
  }finally{c.stroke=stroke}
  return out
 })
 console.table(results.map(({invalid,sources,...r})=>({...r,sources:sources.join('+')})))
 for(const r of results){
  const note='Source year '+r.n
  assert.equal(r.era,r.n,note)
  assert.deepEqual(r.invalid,[],note+' has off-sheet or context roads')
  if(r.n<1987)assert.deepEqual(r.sources,['ST'],note)
  if(r.n===1994)assert.deepEqual(r.sources,['NT'],note)
  if(r.n===2006)assert(r.sources.includes('AIR')&&r.sources.every(s=>['AIR','RN'].includes(s)),note)
  if(r.n===2024)assert.deepEqual(r.sources,['NS'],note)
  assert(r.paths>0,note+' has no street paths in view')
  assert.equal(r.paths,r.drawn,note+' has unpainted streets')
  assert.equal(r.dashed,0,note+' has dashed streets')
  assert.equal(r.centres,r.paths,note+' has missing or duplicated road centres')
  assert(r.uninterrupted,note+' draws street edging over road centres')
 }
 // Test the same visible feature list used by picking and export, including years between sheets.
 const summary=await p.evaluate(()=>{
  const failures=[]
  let checked=0
  for(const key of ['steel','city']){
   switchProject(key)
   const startYear=year,initialMode=mode
   for(const policy of Array.from($('mode').options,o=>o.value)){
    mode=policy
    const allowed=new Set([1900,1934,1978,1994,2006])
    for(year=1900;year<=now;year++){
     rebuild()
     const roads=visible.filter(f=>f.properties.group==='Streets')
     const extra=roads.find(({properties:q})=>q.context||q.src==='NS'&&(era!==2024||year<2024)||q.src==='ST'&&!q.sheets.includes(era)||q.src==='NT'&&era!==1994||q.src==='RN'&&(era!==2006||q.from>year||q.to<year))
     if(extra)failures.push([key,policy,year,era,extra.properties.key])
     if(mode==='strict'&&!allowed.has(year)&&!(year>=1952&&year<=1957)&&roads.length)failures.push([key,policy,year,'unmatched'])
     if(mode!=='strict'&&!roads.length)failures.push([key,policy,year,'empty'])
     if(mode==='asof'&&year<era&&!(year>=1952&&era===1955)&&!(year>=1987&&era===1994))failures.push([key,policy,year,'future map'])
     if(mode!=='strict'&&year>=1987&&year<=2000&&era!==1994)failures.push([key,policy,year,'plant'])
     checked++
    }
   }
   mode=initialMode
   change(startYear)
  }
  return {checked,failures:failures.slice(0,10)}
 })
 assert.deepEqual(summary.failures,[])
 console.log('Street source checks',summary.checked)

 // Migrate an old saved project without promoting its modern context roads.
 await p.evaluate(()=>{
  localStorage.setItem('workspace.steel',JSON.stringify({year:1920,mode:'nearest',disabled:['Points']}))
  switchProject('steel')
  map.setView([46.14,-60.19],14,{animate:false})
 })
 assert.deepEqual(await p.evaluate(()=>[year,mode,era]),[1920,'asof',1900])
 await p.click('#compare')
 await p.selectOption('#compareEra','v2024')
 await p.click('#yrCompare')
 await p.waitForFunction(()=>compare&&ref==='v2024'&&!frame)
 const sources=await p.evaluate(()=>[...new Set(hit.filter(([,f])=>f.properties.group==='Streets').map(([,f])=>f.properties.src))])
 assert.deepEqual(sources,['ST'],'Right-side comparison leaked into historical picking')
 await p.click('#none')
 await p.click('#navLayers')
 await p.click('[data-g="Streets"]')
 await p.fill('#timeYear','2024')
 await p.press('#timeYear','Enter')
 const visibleRoutes=()=>p.evaluate(()=>visible.filter(f=>['Streets','Driveways','Culverts','Paths'].includes(f.properties.group)).length)
 assert.equal(await visibleRoutes(),0)
 await p.click('[data-g="Streets"]')
 assert.equal(await visibleRoutes(),await p.evaluate(()=>counts.Streets))
}
