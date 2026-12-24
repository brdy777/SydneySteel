const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const root=path.join(__dirname,'..')
async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1360,height:850},offline:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('requestfailed',r=>errors.push(r.url()))
    await p.goto(pathToFileURL(path.join(root,'project/research/alignment.html')).href)
    await p.waitForSelector('canvas[data-ready]',{timeout:5000})
    const measures=await p.evaluate(()=>{
      const check=reviewMap.markers.filter(m=>m.test)
      for(const m of reviewMap.markers){
        if(Math.abs(2*Math.hypot(m.pos[0]-m.scan[0],m.pos[1]-m.scan[1])-m.gap)>.055)throw Error(m.name)
      }
      return [reviewMap.lines.length,check.length,Math.sqrt(check.reduce((a,b)=>a+b.gap**2,0)/check.length)]
    })
    assert.equal(measures[0],3757)
    assert.equal(measures[1],15)
    assert(measures[2]<7)
    assert.match(await p.innerText('#stats'),/15 original 2.53 m.*8 tentative 9.92 m/)
    const shots=[]
    for(const mode of ['scan','overlay','roads','swipe']){
      await p.click('[data-mode='+mode+']')
      shots.push((await p.locator('canvas').screenshot()).toString('base64'))
    }
    assert.equal(new Set(shots).size,4)
    await p.mouse.move(680,430)
    await p.mouse.down()
    await p.mouse.move(850,430)
    await p.mouse.up()
    assert.equal(await p.inputValue('#strength'),'63')
    await p.click('#report')
    assert.equal(await p.locator('#list button').count(),23)
    await p.locator('#list button').first().click()
    assert.match(await p.innerText('#hint'),/Bentinck.*Pitt.*17.71 m/)
    const choose=async text=>{
      await p.click('#report')
      await p.locator('#list button').filter({hasText:text}).click()
    }
    await choose('High St × Whitney Ave')
    assert.match(await p.innerText('#hint'),/2.48 m/)
    const revised=await p.locator('canvas').screenshot()
    const camera=()=>p.evaluate(()=>[x,y,z])
    const view=await camera()
    await p.selectOption('#version','first')
    assert.match(await p.innerText('#stats'),/15 original 2.92 m.*8 tentative 24.73 m/)
    assert.match(await p.innerText('#hint'),/13.1 m/)
    assert.deepEqual(await camera(),view)
    assert(!revised.equals(await p.locator('canvas').screenshot()))
    await p.selectOption('#version','local')
    assert(revised.equals(await p.locator('canvas').screenshot()))
    await choose('Hospital St × Whitney Ave')
    assert.match(await p.innerText('#hint'),/92.31 m unlikely match/)
    for(const area of ['Ashby','North End','Whitney Pier','Steelworks','Full sheet']){
      await p.selectOption('#place',area)
      await p.click('#in')
      await p.click('#reset')
    }
    await p.setViewportSize({width:390,height:810})
    await p.click('#points')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.click('#report')
    await p.click('#branch')
    assert.equal(await p.inputValue('#version'),'local')
    assert.match(await p.innerText('#hint'),/4.43 m candidate/)
    await p.selectOption("#version","first")
    assert(await p.isHidden("#hint"))
    assert.deepEqual(errors,[])
    console.log('Offline alignment passed. Road count, checks and RMS from rounded gaps',measures)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
