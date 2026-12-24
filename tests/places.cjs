'use strict'
const assert = require('node:assert/strict')
global.window = {}
require('../data/heritage.js')
require('../data/worksAtlas.js')
require('../data/placeHistory.js')
require('../data/directory1907.js')
const places = require('../live-app/places.js')
const fs=require('node:fs'), vm=require('node:vm')
const context=vm.createContext({window})
for (const file of ['grid','plan1900']) {
  vm.runInContext(fs.readFileSync(__dirname+'/../live-app/'+file+'.js','utf8'),context)
}
const sheet=vm.runInContext('plan1900()',context)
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
  assert.equal(pins.length,edition ? directory.blocks.length : 0)
  assert.equal(new Set(pins.map(f=>f.geometry.coordinates.join(','))).size,pins.length)
  const listings=[]
  for (const {properties:p} of rows) {
    for (const e of p.history || []) {
      assert(e.year<=year && e.place===p.place)
      if (e.pages) {
        assert.equal(e.end,1908)
        assert.equal(e.year,1907)
        assert(e.source.includes('McAlpine'))
        e.pages.split(', ').forEach(n=>pages.add(Number(n)))
        // St Patrick’s has both a plan symbol and a point for selection.
        if (p.name!=='St Patrick’s Church' || p.group==='Landmark') listings.push(e.subject)
        continue
      }
      assert(e.source.includes('.pdf') || e.source.includes('Chronicle'))
      linked.add(e)
    }
  }
  assert.deepEqual(listings.sort(),year<1907 ? [] : directory.entries.map(e=>e.subject).sort())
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
