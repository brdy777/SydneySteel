const assert=require('node:assert/strict')

async function expectYear(p,expected){
 const readings=await p.evaluate(()=>[year,+$('slider').value,+$('timeYear').value,+$('year').textContent])
 assert.deepEqual(readings,[expected,expected,expected,expected])
}

async function enter(p,n){
 await p.fill('#timeYear',String(n))
 await p.press('#timeYear','Enter')
}

async function checkScale(p,min,max){
 const scale=await p.evaluate(()=>{
  const rect=slider.getBoundingClientRect()
  const ticks=Array.from($('ticks').children,b=>{
   const box=b.getBoundingClientRect()
   return {n:Number(b.textContent),x:box.x+box.width/2,width:box.width}
  })
  // The thumb is 16px wide. Its centre travels between the two inset edges.
  return {start:rect.x+8,width:rect.width-16,min:+slider.min,max:+slider.max,ticks}
 })
 assert.deepEqual([scale.min,scale.max],[min,max])
 assert.deepEqual([scale.ticks[0].n,scale.ticks.at(-1).n],[min,max])
 let right=-Infinity
 for(const {n,x,width} of scale.ticks){
  const expected=scale.start+scale.width*(n-min)/(max-min)
  assert(Math.abs(x-expected)<1,'Misaligned tick for '+n)
  assert(x-width/2>=right,'Overlapping tick for '+n)
  right=x+width/2
 }
 const middle=scale.ticks[Math.floor(scale.ticks.length/2)].n
 await p.click('[data-tick="'+middle+'"]')
 await expectYear(p,middle)
}

module.exports=async p=>{
 const now=await p.evaluate(()=>new Date().getFullYear())
 await p.evaluate(()=>{
  window.traces=[]
  window.motion=[]
  map.on('move zoom',()=>motion.push([year,map.getZoom()]))
  const old=change
  change=y=>{old(y);traces.push([year,map.getCenter().lat,map.getCenter().lng,map.getZoom(),era])}
 })
 for(const proj of ['steel','city']){
  await p.setViewportSize({width:proj==='steel'?1450:1080,height:800})
  await p.evaluate(proj=>{
   switchProject(proj)
   map.setView(proj==='steel'?[46.14993,-60.18654]:[46.13862,-60.1947],proj==='steel'?17:16,{animate:false})
  },proj)
  await p.waitForTimeout(200)
  const start=await p.evaluate(()=>{motion=[];traces=[];return [map.getCenter().lat,map.getCenter().lng,map.getZoom()]})
  await checkScale(p,1900,now)
  const box=await p.locator('#slider').boundingBox()
  const y=box.y+box.height/2
  await p.mouse.move(box.x+3,y)
  await p.mouse.down()
  await p.mouse.move(box.x+box.width-2,y,{steps:24})
  await p.mouse.up()
  await expectYear(p,now)
  assert(await p.isDisabled('#stepForward'))
  for(const n of [1900,1920,1934,1955,1978,1979,1987,1994,2000,2006,2008,2024]){
   await enter(p,n)
   await expectYear(p,n)
  }
  await enter(p,1899)
  await expectYear(p,2024)
  await p.click('#rangeYears')
  await expectYear(p,2000)
  await checkScale(p,1987,2000)
  const short=await p.locator('#slider').boundingBox()
  const cy=short.y+short.height/2
  await p.mouse.move(short.x+8,cy)
  await p.mouse.down()
  for(let n=1987;n<=2000;n++){
   await p.mouse.move(short.x+8+(n-1987)*(short.width-16)/13,cy)
   await p.waitForFunction(n=>year===n,n,{timeout:2000})
   await expectYear(p,n)
  }
  await p.mouse.up()
  await p.click('#stepBack')
  await expectYear(p,1999)
  await p.click('#stepForward')
  await expectYear(p,2000)
  if(proj==='steel'){
   const plans=()=>p.evaluate(()=>visible.filter(f=>f.properties.src==='EPS').length)
   assert.equal(await plans(),0)
   await p.click('#planSwitch')
   assert((await plans())>0)
   await p.selectOption('#mode','strict')
   assert(await p.isDisabled('#planSwitch'))
   assert.equal(await plans(),0)
   await p.selectOption('#mode','asof')
   assert((await plans())>0)
   await p.click('#planSwitch')
   assert.equal(await plans(),0)
  }
  await p.click('#play')
  await p.waitForFunction(()=>year===1987,null,{timeout:5000})
  await p.click('#play')
  await expectYear(p,1987)
  await p.click('#rangeYears')
  await enter(p,1900)
  assert(await p.isDisabled('#stepBack'))
  const a=await p.evaluate(()=>({traces,motion}))
  for(const t of a.traces)assert.deepEqual(t.slice(1,4),start)
  assert.equal(a.motion.length,0)
  assert(a.traces.some(t=>t[0]===1900)&&a.traces.some(t=>t[0]===now))
  console.log(proj,start,'updates',a.traces.length,'sets',Array.from(new Set(a.traces.map(t=>t[4]))),'camera movements',a.motion.length)
 }
}
