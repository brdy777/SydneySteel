const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url')
module.exports=async p=>{
 const root=path.join(__dirname,'..')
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
  roofs:q('hit-ext',['==',['get','group'],'Buildings']).length,
  chimneys:q('hit-ext',['==',['get','group'],'Stacks']).length,
  zones:m.queryRenderedFeatures({layers:['fill-zones']}).length,
  rail:keys('line-rail')}})
 console.log('3D view',view)
 assert.equal(view.pitch,58)
 assert(view.roofs>0,'no building extrusions in view')
 assert(view.chimneys>0,'no chimney extrusions in view')
 assert(view.zones>0,'no works zones in view')
 assert(view.rail>0,'no rail lines in view')
 // Works-zone year switch must update the zones source.
 await p.selectOption('#zoneYear','1989')
 await p.waitForTimeout(500)
 assert((await p.evaluate(()=>window.__m3d.queryRenderedFeatures({layers:['fill-zones']}).length))>0,'1989 zones missing')
 // Straight-down camera for the flat export look.
 await p.evaluate(()=>window.__m3d.easeTo({pitch:0,bearing:0,zoom:15.3}))
 await p.waitForFunction(()=>!window.__m3d.isMoving(),null,{timeout:30000})
 await p.waitForTimeout(500)
 await p.screenshot({path:'3d-top.png'})
}
