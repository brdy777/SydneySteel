const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url')
module.exports=async p=>{
 const root=path.join(__dirname,'..')
 const remote=[]
 await p.route(/^https?:/,route=>{
  remote.push(route.request().url())
  return route.abort()
 })
 await p.goto(url.pathToFileURL(path.join(root,'preview3d.html')).href,{waitUntil:'load',timeout:90000})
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
 await p.screenshot({path:'3d.png'})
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
 await p.screenshot({path:'3d-top.png'})
 await p.click('#streetSource')
 assert.match(await p.innerText('.street-reader'),/NTDB 011K01/)
 assert.equal(await p.locator('.street-reader svg path').count(),1)
 await p.keyboard.press('Escape')
 assert.deepEqual(remote,[],'3D preview attempted external requests')
}
