const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url')
async function inspect(p){
 const root=path.join(__dirname,'..')
 const remote=[]
 await p.route(/^https?:/,route=>{
  remote.push(route.request().url())
  return route.abort()
 })
 await p.goto(url.pathToFileURL(path.join(root,'project/research/preview3d.html')).href,{waitUntil:'load',timeout:90000})
 await p.waitForFunction(()=>window.__m3dReady,null,{timeout:90000})
 const counts=await p.evaluate(()=>window.__3dStats)
 console.table(counts)
 assert.equal(counts.roofs+counts.pins,37,'all 37 building records should extrude')
 assert.equal(counts.chimneys,29,'all 29 chimney records should extrude')
 assert.equal(counts.tanks,8,'all 8 tank records should extrude')
 assert(counts.rail>0,'plant rail records missing')
 assert(counts.zones>0,'1994 works zones missing')
 // Tilted camera over the whole plant: extrusions, zones and rail must be in view.
 await p.evaluate(()=>{const m=window.__m3d;window.__frame3d(m,window.__3dBounds);m.easeTo({pitch:58,bearing:-32})})
 await p.waitForFunction(()=>!window.__m3d.isMoving(),null,{timeout:30000})
 await p.waitForTimeout(800)
 const view=await p.evaluate(()=>{const m=window.__m3d,q=(l,f)=>m.queryRenderedFeatures({layers:[l],filter:f}),keys=l=>new Set(m.queryRenderedFeatures({layers:[l]}).map(x=>x.properties.key)).size;return {
  pitch:Math.round(m.getPitch()),
  roofs:q('ext-buildings',['==',['get','group'],'Buildings']).length,
  chimneys:q('ext-chimneys',['==',['get','group'],'Stacks']).length,
  zones:m.queryRenderedFeatures({layers:['fill-zones']}).length,
  rail:keys('line-rail')}})
 console.log('3D view',view)
 assert.equal(view.pitch,58)
 assert(view.roofs>0,'no building extrusions in view')
 assert(view.chimneys>0,'no chimney extrusions in view')
 assert(view.zones>0,'no works zones in view')
 assert(view.rail>0,'no rail lines in view')
 // A selected zone follows the year while the federal base stays fixed.
 await p.click('#zones summary')
 const battery=p.getByRole('button',{name:/Coke batteries/})
 await battery.click()
 assert.match(await battery.innerText(),/Demolition residue/)
 for(const [year,phase] of [['1987','No. 6 battery'],['1989','Battery demolition'],['2000','Further removals']]){
  await p.selectOption('#zoneYear',year)
  await p.waitForFunction(phase=>window.__m3d.querySourceFeatures('zones')
   .some(f=>f.properties.zone===4&&f.properties.label===phase),phase)
  assert.equal(await battery.getAttribute('aria-pressed'),'true')
  assert((await battery.innerText()).includes(phase))
  assert.match(await p.innerText('#detail small'),/Joint Review Panel/)
  assert.match(await p.innerText('#title'),/1994 BASE/)
 }
 await p.click('#whole')
 await p.waitForFunction(()=>!window.__m3d.isMoving()&&window.__m3d.getPitch()===0)
 assert.equal(await p.locator('#zones').evaluate(el=>el.open),false)
 await p.selectOption('#zoneYear','1989')
 // Straight-down camera for the flat export look.
 await p.evaluate(()=>window.__m3d.easeTo({pitch:0,bearing:0,zoom:15.3}))
 await p.waitForFunction(()=>!window.__m3d.isMoving(),null,{timeout:30000})
 await p.waitForTimeout(500)
 await p.click('#streetSource')
 assert.match(await p.innerText('.street-reader'),/NTDB 011K01/)
 assert.equal(await p.locator('.street-reader svg path').count(),1)
 await p.keyboard.press('Escape')
 // The timeline swaps physical geometry without changing the camera.
 await p.evaluate(()=>window.__m3d.jumpTo({center:[-60.1853,46.1501],zoom:14.85,pitch:53,bearing:-32}))
 const camera=()=>p.evaluate(()=>{
  const read=m=>[...m.getCenter().toArray(),m.getZoom(),m.getPitch(),m.getBearing()].map(x=>x.toFixed(6))
  return [read(window.__m3d),read(window.__later3d)]
 })
 const before=(await camera())[0]
 await p.click('[data-scene="2006"]')
 assert.deepEqual(await camera(),[before,before])
 assert(await p.isHidden('#zones'))
 assert(await p.isHidden('#zoneYear'))
 assert.match(await p.innerText('#legend'),/Roof traces/)
 await p.waitForFunction(()=>window.__later3d.loaded())
 const traces=await p.evaluate(()=>window.__later3d.queryRenderedFeatures({layers:['ext-buildings']}).map(f=>f.properties))
 assert(traces.length>0&&traces.every(f=>f.src==='AIR'&&f.h>0))
 await p.click('#streetSource')
 assert.match(await p.innerText('.street-reader'),/2006 · Aerial photograph/)
 await p.keyboard.press('Escape')
 await p.click('[data-scene="compare"]')
 const slider=p.locator('#divider')
 await p.mouse.move(640,344)
 await p.mouse.down()
 await p.mouse.move(384,344,{steps:5})
 await p.mouse.up()
 assert.equal(await slider.getAttribute('aria-valuenow'),'30')
 await slider.press('ArrowRight')
 assert.match(await p.locator('#later').evaluate(el=>getComputedStyle(el).clipPath),/32%/)
 // Pan from the aerial side. Both canvases must still share a camera.
 await p.mouse.move(850,360)
 await p.mouse.down()
 await p.mouse.move(930,390,{steps:6})
 await p.mouse.up()
 await p.waitForFunction(()=>!window.__m3d.isMoving())
 const [left,right]=await camera()
 assert.notDeepEqual(left,before)
 assert.deepEqual(left,right)
 await p.setViewportSize({width:375,height:740})
 await p.waitForFunction(()=>[window.__m3d,window.__later3d].every(m=>m.getCanvas().clientWidth===375))
 assert.deepEqual((await camera())[0],(await camera())[1])
 await p.click('[data-scene="1994"]')
 assert(await slider.isHidden())
 assert.equal(await p.inputValue('#zoneYear'),'1989')
 assert(await p.isVisible('#zones'))
 assert.deepEqual(remote,[],'3D preview attempted external requests')
}

async function run(){
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:688},offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await inspect(p)
  assert.deepEqual(errors,[])
  console.log('Standalone 3D comparison passed offline')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
