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

function checkPonds(aligned) {
  // Neither street should intersect the mapped pond shore.
  const side=([x,y],[u,v],[a,b])=>Math.sign((u-x)*(b-y)-(v-y)*(a-x))
  const shores=aligned.filter(f=>f.properties.group==='Water' && f.geometry.type==='Polygon')
  assert(shores.length)
  for (const name of ['Trinity Ave','Crescent St']) {
    const street=coords(aligned,name)
    for (const shore of shores) for (const ring of shore.geometry.coordinates) {
      for (let i=1;i<ring.length;i++) {
        const a=ring[i-1], b=ring[i]
        for (let j=1;j<street.length;j++) {
          const c=street[j-1], d=street[j]
          assert(side(a,b,c)*side(a,b,d)>=0 || side(c,d,a)*side(c,d,b)>=0,name+' crosses water')
        }
      }
    }
  }
}

async function check() {
  const initial=JSON.stringify(ctx.beatonAtlas)
  const modern=await view('year-2026')
  const names=new Set()
  let argyle, kings, western, eastern, park
  for (let year=1900;year<=1951;year++) {
    const source=await view(year<1934?'plan-1265':'plan-1934')
    const rows=ctx.historicalPlaces(year,source)
    const streets=rows.filter(f=>f.properties.group==='Streets')
    const beforeStreets=JSON.stringify(streets)
    const aligned=ctx.alignStreets(year,rows)
    assert.equal(JSON.stringify(streets),beforeStreets)
    const line=name=>coords(aligned,name)
    const parts=name=>aligned.filter(f=>f.properties.group==='Streets' && f.properties.name===name)
    const meets=(a,b)=>assert(line(a).some(p=>line(b).some(q=>metres(p,q)<0.01)),year+' '+a+' / '+b)
    const onLine=(p,c)=>assert(c.slice(1).some((q,i)=>metres(p,q)+metres(p,c[i])-metres(q,c[i])<1e-5),year+' disconnected junction')
    const street=year<1907?'Meadow Road':'Union St'
    const cottage=line(year<1934?'Cottage Road':'Cottage Rd')
    if (!western) western=line(street)
    assert.equal(parts('Meadow Road').length,year<1907?1:0)
    assert.equal(parts('Union St').length,year<1907?0:year<1934?2:1)
    assert.deepEqual(line(street).slice(0,western.length),western)
    onLine(western[0],cottage)
    meets(street,'Center St')
    for (const f of parts(street)) {
      assert.equal(f.properties.place,'early-road-union')
      assert.match(f.properties.note,/date of the name change is unknown/)
    }
    if (year<1907) {
      eastern=line('Sheriff Ave').slice().reverse()
      assert.deepEqual(eastern[0],western.at(-1))
    } else {
      if (!park) park=line('Park St')
      onLine(line('Rigby Rd')[0],cottage)
      meets('Rigby Rd','Center St')
      assert.deepEqual(line('Park St'),park)
      const east=year<1934?parts(street)[1].geometry.coordinates:line(street).slice(western.length-1)
      assert.deepEqual(east,eastern)
      onLine(western.at(-1),line('Brookland St'))
      for (const cross of ['Center St','Brookland St','High St','Terrace St','Whitney Ave','Sheriff Ave']) meets('Park St',cross)
      if (year<1934) {
        const [middle,start,end]=parts('Whitney Ave').map(f=>f.geometry.coordinates)
        assert.deepEqual(start.at(-1),middle[0])
        assert.deepEqual(middle.at(-1),end[0])
        onLine(start[0],cottage)
        assert.deepEqual(line('Great George St').at(-1),cottage[0])
        assert.deepEqual(line('George St')[0],cottage[0])
        onLine(line('Sheriff Ave')[0],line('Prince St'))
        onLine(line('Brookland St').at(-1),line('Hospital St'))
      }
    }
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
    if (year>=1934) {
      meets('Trinity Ave','George St')
      meets('Trinity Ave','Center St')
      for (const road of ['Kings Rd','South Bentinck St','Argyle St']) meets('Crescent St',road)
      assert(!line('George St').some(p=>metres(p,line('Crescent St').at(-1))<50))
    }
    if (year===1934) {
      checkPonds(aligned)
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
    assert.equal(changed.length,({1900:17,1907:28,1934:92})[year])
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
  const mid=await view('plan-1639')
  for (const year of [1952,1977]) {
    const aligned=ctx.alignStreets(year,mid)
    assert.equal(aligned.filter((f,i)=>f!==mid[i]).length,2)
    checkPonds(aligned)
    const crescent=coords(aligned,'Crescent St')
    assert(crescent.length>3)
    for (const point of coords(mid,'Crescent St')) assert(crescent.includes(point))
    const path=coords(aligned,'Union St')
    assert.deepEqual(path.slice(1),coords(mid,'Union St'))
    assert(metres(path[0],path[1])<25)
    const [a,b]=coords(mid,'Cottage Rd')
    assert(Math.abs(metres(a,path[0])+metres(path[0],b)-metres(a,b))<1e-5)
  }
  for (const [year,key] of [[1988,'federal'],[2026,'year-2026']]) {
    const original=await view(key)
    assert.equal(ctx.alignStreets(year,original),original)
  }
  assert.equal(JSON.stringify(ctx.beatonAtlas),initial)
  console.log(names.size,'street labels across both sheets')
}
check().catch(e=>{console.error(e);process.exitCode=1})
