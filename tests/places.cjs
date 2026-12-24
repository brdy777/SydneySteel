'use strict'
const assert = require('node:assert/strict')
global.window = {}
require('../data/heritage.js')
require('../data/worksAtlas.js')
require('../data/placeHistory.js')
require('../data/directory1907.js')
require('../data/streetAtlas.js')
require('../live-app/pier.js')
require('../live-app/earlyTown.js')
const places = require('../live-app/places.js')
const fs=require('node:fs'), vm=require('node:vm')
const context=vm.createContext({window})
for (const file of ['grid','plan1900']) {
  vm.runInContext(fs.readFileSync(__dirname+'/../live-app/'+file+'.js','utf8'),context)
}
const sheet=vm.runInContext('plan1900()',context)
const original=JSON.stringify(sheet)
const linked=new Set()
const directory=window.directory1907
const pages=new Set()
for (let year=1900;year<=1933;year++) {
  const rows=places(year,sheet)
  const find=name=>rows.find(f=>f.properties.name===name)?.properties
  assert.equal(Boolean(find('Cokeville')),year>=1901)
  assert.equal(Boolean(find('Whitney Ave').history),year>=1901)
  assert.equal(Boolean(find('Railroad St').history),year>=1907)
  const pins=rows.filter(f=>f.properties.src==='DIRECTORY')
  const edition=year===1907 || year===1908
  const roads=rows.filter(f=>f.properties.src==='PIER' && f.properties.group==='Streets')
  assert.equal(roads.length,year<1903 ? 0 : year<1904 ? 1 : year<1907 ? 4 : 24)
  const earlyRoads=rows.filter(f=>f.properties.src==='EARLY' && f.properties.group==='Streets')
  assert.equal(earlyRoads.length,year<1907 ? 0 : 33)
  assert.equal(Boolean(find('Scotia House')),year>=1901 && year<=1912)
  assert.equal(Boolean(find('Morley double house')),year>=1903 && year<=1908)
  assert.equal(Boolean(find('General Office')),year>=1903 && year<=1908)
  assert.equal(Boolean(find('Sydney Cement Company')),year>=1905 && year<=1908)
  assert.equal(Boolean(find('Royal Oak Hotel block')),year>=1907 && year<=1918)
  assert.equal(Boolean(find('Ward 5 fire station')),year>=1904 && year<=1908)
  assert.equal(Boolean(find('Brookland Hospital')),edition)
  assert.equal(new Set(rows.map(f=>f.properties.key)).size,rows.length)
  assert.equal(rows.filter(f=>f.properties.name==='School (1900)').length,year>=1907 ? 2 : 0)
  assert.equal(rows.filter(f=>f.properties.name==='Post office (1900)').length,year>=1907 ? 2 : 0)
  assert.equal(rows.filter(f=>f.properties.name==='Post office').length,year>=1907 ? 2 : 4)
  for (const r of [...roads,...earlyRoads]) {
    const c=r.geometry.coordinates
    for (let i=1;i<c.length-1;i++) {
      const ax=c[i][0]-c[i-1][0], ay=c[i][1]-c[i-1][1]
      const bx=c[i+1][0]-c[i][0], by=c[i+1][1]-c[i][1]
      assert((ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by))>0.7,'Sharp turn on '+r.properties.name)
    }
  }
  if(year===1914) {
    assert.match(find('Royal Oak Hotel block').note,/inferred/)
    assert.match(find('Whitney Pier').history.find(e=>e.subject==='Victoria Road hotels').text,/unverified/)
  }
  if(edition) {
    const path=name=>roads.find(f=>f.properties.name===name).geometry.coordinates
    const point=name=>rows.find(f=>f.properties.name===name).geometry.coordinates
    const lat=name=>point(name)[1]
    const touches=(a,line)=>line.slice(1).some((b,i)=>{
      const c=line[i], dx=b[0]-c[0], dy=b[1]-c[1]
      const t=((a[0]-c[0])*dx+(a[1]-c[1])*dy)/(dx*dx+dy*dy)
      return t>=-1e-8 && t<=1+1e-8 && Math.hypot(c[0]+t*dx-a[0],c[1]+t*dy-a[1])<1e-9
    })
    const v=path('Victoria Rd')
    for(const name of ['James St','Matilda St','Dominion St','Catherine St','Columbus Ave',
      'Broadway','Henry St','Bay St','Ferris St','Bryan St','Muggah St','Mount Pleasant St']) {
      assert(path(name).some(p=>touches(p,v)),name+' to Victoria')
    }
    for(const name of ['Bay St','Henry St','Muggah St','Mount Pleasant St'])
      assert(touches(path(name).at(-1),point('Lingan Road')),name+' to Lingan')
    for(const name of ['Bryan St','Bay St','Ferris St'])
      assert(path(name).some(p=>touches(p,path('Roberts St'))),name+' to Roberts')
    const james=path('James St').find(p=>touches(p,v))[1], matilda=path('Matilda St')[0][1]
    assert(james>point('Jameson St')[0][1])
    assert(james<lat('Ward 5 fire station') && lat('Ward 5 fire station')<matilda)
    assert(matilda<lat('Whitney Pier post office') && lat('Whitney Pier post office')<path('Dominion St').at(-1)[1])
    assert(path('Henry St').at(-1)[1]<lat('Cokeville school') && lat('Cokeville school')<path('Bay St').at(-1)[1])
    assert(path('Ferris St').at(-1)[1]<lat('Whitney Pier school') && lat('Whitney Pier school')<path('Columbus Ave')[0][1])
    const sites=rows.filter(f=>f.properties.src==='PIER' && f.properties.site)
    assert.equal(sites.length,16)
    assert(sites.every(f=>f.geometry.type==='Point' && f.properties.history.length))
    const earlySites=rows.filter(f=>f.properties.src==='EARLY' && f.properties.site)
    assert.equal(earlySites.length,12)
    assert(earlySites.every(f=>f.geometry.type==='Point' && f.properties.history.length))
  }
  assert.equal(pins.length,edition ? directory.blocks.length : 0)
  assert.equal(new Set(pins.map(f=>f.geometry.coordinates.join(','))).size,pins.length)
  // One observation can apply to both halves of a road or to a point and outline.
  const listings=new Set()
  for (const {properties:p} of rows) {
    for (const e of p.history || []) {
      assert(e.year<=year && e.place===p.place)
      if (e.pages) {
        assert.equal(e.end,1908)
        assert.equal(e.year,1907)
        assert(e.source.includes('McAlpine'))
        e.pages.split(', ').forEach(n=>pages.add(Number(n)))
        listings.add(e)
        continue
      }
      assert(e.source.includes('.pdf') || e.source.includes('Chronicle') || e.source.includes('Notre-Dame Archives') || e.source.includes('NS Archives'))
      if (window.placeHistory.includes(e)) linked.add(e)
    }
  }
  assert.deepEqual([...listings].map(e=>e.subject).sort(),year<1907 ? [] : directory.entries.map(e=>e.subject).sort())
  if (edition) {
    assert(find('Royal Oak Hotel block').history.some(e=>e.text.includes('572–576')))
    assert(find('Tupper St').history.some(e=>e.text.includes('119–121')))
    assert(!find('William St').history)
  }
}
for(let page=1286;page<=1303;page++) assert(pages.has(page))
console.log(directory.entries.length+' directory entries, '+directory.blocks.length+' blocks, all 18 street pages represented.')
assert.equal(linked.size,window.placeHistory.length)
for(let y=1900;y<=1909;y++) assert(window.placeHistory.some(e=>e.year===y))
assert(!sheet.some(f=>f.properties.history))
assert.equal(JSON.stringify(sheet),original)
console.log('Verified 24 Pier + 33 Ashby/Downtown early street sections, 28 approximate sites and the 1903–1918 boundaries.')
assert(!places(1934,[]).some(f=>f.properties.place==='pier'))
assert(places(1963,[]).some(f=>f.properties.place==='domtar'))
assert(!places(1964,[]).some(f=>f.properties.place==='domtar'))
console.log('Checked '+linked.size+' documentary entries against the early map.')
const seen = new Set()
for (let year=1900;year<=2026;year++) {
  const rows = places(year,[])
  assert.equal(new Set(rows.map(f=>f.properties.key)).size,rows.length)
  for (const {properties:p,geometry:g} of rows) {
    assert.equal(g.type,'Point')
    const [x,y] = g.coordinates
    assert(x>-60.248 && x<-60.119 && y>46.08 && y<46.199)
    assert(p.note.includes(p.source))
    if (p.observed) assert(p.observed<=year)
    seen.add(p.key)
  }
}
for (const r of window.heritage) assert(seen.has(r.unique_identifier_file_no))
for (const f of window.worksAtlas) assert(seen.has(f.properties.key))
const has = (year,key) => places(year,[]).some(f=>f.properties.key===key)
assert(!has(1903,'Prov_file_2') && has(1904,'Prov_file_2'))
assert(!has(2011,'Prov_file_285') && has(2012,'Prov_file_285'))
assert(!has(1951,'coke-event-1952') && has(1952,'coke-event-1952'))
assert(!has(1987,'CO-4-1988') && has(1988,'CO-4-1988'))
assert(!has(1998,'CO-5-1998') && has(1999,'CO-5-1998'))
assert(!has(2001,'CO-4-1998'))
const existing = [{properties:{name:'St Patrick’s Church'}}]
assert(!places(1900,existing).some(f=>f.properties.key==='Prov_file_3'))
assert.equal(existing.length,1)
console.log('Checked '+seen.size+' dated place records across 1900–2026.')
