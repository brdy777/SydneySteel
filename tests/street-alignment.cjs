'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const app=path.resolve(__dirname,'../live-app')
const ctx=vm.createContext({})
ctx.window=ctx
for (const [,file] of fs.readFileSync(path.join(app,'map.html'),'utf8').matchAll(/<script src="([^"]+)"/g)) {
  if (file.startsWith('../vendor')) continue
  vm.runInContext(fs.readFileSync(path.resolve(app,file),'utf8'),ctx,{filename:file})
  if (file==='alignment.js') break
}
const view=vm.runInContext('atlasFeatures',ctx)
const coords=(a,n)=>a.find(f=>f.properties.name===n && f.properties.group==='Streets')?.geometry.coordinates
const metres=(a,b)=>Math.hypot((a[0]-b[0])*77300,(a[1]-b[1])*111150)

async function check() {
  const initial=JSON.stringify(ctx.beatonAtlas)
  const modern=await view('year-2026')
  const names=new Set()
  let argyle, kings
  for (let year=1900;year<=1951;year++) {
    const source=await view(year<1934?'plan-1265':'plan-1934')
    const rows=ctx.historicalPlaces(year,source)
    const aligned=ctx.alignStreets(year,rows)
    assert.deepEqual(aligned.map(f=>f.properties.key),rows.map(f=>f.properties.key))
    if (!argyle) argyle=coords(aligned,'Argyle St')
    assert.deepEqual(coords(aligned,'Argyle St'),argyle)
    assert.equal(!!coords(aligned,'Queen St'),year>=1907)
    assert.equal(!!coords(aligned,'Kings Rd'),year>=1907)
    if (year>=1907) {
      for (const name of year<1934?['Queen St']:['Queen St','Harrison Ave','Gritton Ave']) {
        assert(argyle.some(p=>metres(p,coords(aligned,name)[0])<2),name)
      }
    }
    if (year===1907) kings=coords(aligned,'Kings Rd')
    if (year===1934) {
      const later=coords(aligned,'Kings Rd')
      assert(kings.length<later.length)
      assert.deepEqual(kings,later.slice(0,kings.length))
      for (const name of ['Bay St','Henry St','Muggah St','Mt Pleasant St']) {
        const arms=aligned.filter(f=>f.properties.name===name && f.properties.group==='Streets')
        assert.equal(arms.length,2)
        assert.deepEqual(arms[0].geometry.coordinates[0],arms[1].geometry.coordinates[0])
      }
    }
    if (![1900,1907,1934].includes(year)) continue
    const changed=aligned.filter((f,i)=>f!==rows[i] && f.properties.group==='Streets')
    assert.equal(changed.length,({1900:12,1907:15,1934:91})[year])
    console.log(year,changed.length,'adjusted street sections')
    for (const f of changed) {
      names.add(f.properties.name)
      assert(f.geometry.coordinates.length>=2)
      assert(f.geometry.coordinates.flat().every(Number.isFinite))
    }
    for (const name of ['Argyle St',year===1900?'Cottage Road':'Kings Rd',
      ...(year===1934?['Ferris St','Bryan St','Center St','Union St','High St','Terrace St','Nepean St']:[])]) {
      const reference=modern.filter(f=>f.properties.name===name.replace(' Road',' Rd'))
        .flatMap(f=>f.geometry.type==='LineString'?f.geometry.coordinates:f.geometry.coordinates.flat())
      const line=coords(aligned,name)
      assert(line.every(p=>reference.some(q=>metres(p,q)<1 || (name==='Union St' && p===line[0]))),name)
    }
  }
  const schematic=await view('plan-1966')
  const before=JSON.stringify(schematic)
  const bridge=[-60.19506,46.13256] // NTDB bridge at Wentworth Creek
  const rawKings=coords(schematic,'Kings Rd')
  for (let year=1978;year<=1987;year++) {
    const rows=ctx.historicalPlaces(year,schematic)
    const aligned=ctx.alignStreets(year,rows)
    assert.deepEqual(aligned.map(f=>f.properties.key),rows.map(f=>f.properties.key))
    assert.equal(aligned.filter((f,i)=>f!==rows[i]).length,5)
    const road=coords(aligned,'Kings Rd')
    assert(road.some(p=>metres(p,bridge)<12))
    assert(road.every(([x,y])=>y<46.132 || x<=-60.1944))
    assert.deepEqual(road.slice(-5),rawKings.slice(-5))
    const approach=aligned.find(f=>f.properties.key==='street-esplanade-443-1400-1978')
    assert.deepEqual(approach.geometry.coordinates.at(-1),road[0])
    assert.deepEqual(coords(aligned,'Byng Ave')[0],road[0])
    for (const name of ['Crescent St','Alexandra St']) {
      const line=coords(aligned,name)
      assert(road.some(p=>metres(p,line[0])<0.01))
      assert(coords(aligned,'Argyle St').some(p=>metres(p,line[name==='Crescent St'?line.length-1:1])<0.01))
    }
  }
  assert.equal(JSON.stringify(schematic),before)
  console.log('1978–87 Wentworth bridge and connecting streets verified')
  for (const [year,key] of [[1952,'plan-1639'],[1977,'plan-1639'],[1988,'federal'],[2026,'year-2026']]) {
    const original=await view(key)
    assert.equal(ctx.alignStreets(year,original),original)
  }
  assert.equal(JSON.stringify(ctx.beatonAtlas),initial)
  console.log(names.size,'street labels across both sheets')
}
check().catch(e=>{console.error(e);process.exitCode=1})
