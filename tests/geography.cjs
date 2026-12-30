'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const context = vm.createContext({window:{}})
for (const script of ['src/atlas-scenes','data/early','data/streetAtlas','data/terrainAtlas',
  'data/beatonAtlas','data/historic','data/censusRoads','data/modern','data/viewLabels',
  'live-app/grid','live-app/plan1900','live-app/geography']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',script+'.js'),'utf8'),context,{filename:script})
}
const view = vm.runInContext('atlasFeatures',context)
const {historic,streetAtlas,censusRoads,viewLabels} = context.window
const water = rows => rows.filter(f=>f.properties.group==='Water')
const named = rows => rows.filter(f=>f.properties.src==='NT-label')

async function run() {
  const federal = await view('federal')
  const streets = named(federal)
  const names = new Set(streets.map(f=>f.properties.name))
  assert(names.has('Charlotte St') && names.has('George St') && names.has('Whitney Ave'))
  const earlier = new Map(streetAtlas.lines.filter(f=>f.properties.sheets.includes(1978)).map(f=>[f.properties.key,f.properties.name]))
  const later = new Set(censusRoads.features.map(f=>f.properties.segment))
  for (const {properties:p, geometry} of streets) {
    const label = viewLabels.labels[p.key]
    assert(label.earlier.length && label.earlier.every(k=>earlier.get(k)===p.name))
    assert(label.later.length && label.later.every(k=>later.has(k)))
    assert.match(p.note,/Inferred/)
    const original = historic.features.find(f=>f.properties.key===p.key)
    assert.equal(original.geometry,geometry)
    assert.equal(original.properties.name,'Road')
  }
  const reference = water(historic.features)
  assert(reference.some(f=>f.geometry.type==='Polygon') && reference.some(f=>f.geometry.type==='LineString'))
  for (const key of ['plan-1265','plan-1934','plan-1639','plan-1966','federal',
    ...Array.from({length:30},(_,i)=>'year-'+(1997+i))]) {
    const rows = await view(key)
    assert.deepEqual(water(rows),reference,key)
    assert.equal(new Set(rows.map(f=>f.properties.key)).size, rows.length,key)
    const year = Number(key.slice(5))
    if (key.startsWith('plan-')) assert.equal(named(rows).length,0)
    if (!key.startsWith('year-')) continue
    assert(context.atlasCoverage(year).caption)
    assert(rows.some(f=>f.properties.group==='Streets'))
    assert(!rows.some(f=>f.properties.src==='AIR'))
    if (year<2026) {
      const keys=new Set(rows.map(f=>f.properties.key))
      for (const {properties:p} of federal.filter(f=>f.properties.group==='Streets')) {
        assert.equal(keys.has(p.key),!(viewLabels.replaced[p.key]<=year),key+' '+p.key)
      }
      assert.equal(rows.filter(f=>f.properties.src==='RN').length,
        censusRoads.features.filter(f=>f.properties.validYear<=year).length)
      if (year>=2007) {
        assert(rows.some(f=>f.properties.src==='RN' && f.properties.name==='Prince St'))
        assert(rows.some(f=>f.properties.group==='Streets' && f.properties.src==='NT'))
      }
    }
    assert.equal(rows.some(f=>f.properties.src==='NS'),year===2026)
    assert.equal(rows.some(f=>f.properties.src==='RN'),year>=2005 && year<2026)
    assert(rows.every(f=>!f.properties.validYear || f.properties.validYear<=year))
    assert(!rows.some(f=>f.properties.src==='NT' && ['Buildings','Industry'].includes(f.properties.group)))
  }
  const join = (await view('year-2007')).find(f=>f.properties.key==='N419322650')
  assert.equal(join.geometry.type,'MultiLineString')
  assert.equal(join.geometry.coordinates.length,1)
  const [start,end]=join.geometry.coordinates[0]
  assert((end[0]-start[0])*77300>15)
  assert(!(await view('year-2013')).some(f=>f.properties.key===join.properties.key))
  await assert.rejects(view('year-2027'),/Unsupported/)
  console.log('35 views, '+reference.length+' shared water features, '+names.size+' inferred names on '+streets.length+' surveyed roads')
}
run().catch(error=>{console.error(error);process.exitCode=1})
