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
    await p.goto(pathToFileURL(path.join(root,'alignment.html')).href)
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
    if(process.argv.includes('--previews')){
      await p.screenshot({path:path.join(root,'previews','Alignment1900.png')})
      await p.selectOption('#place','City overview')
      await p.screenshot({path:path.join(root,'previews','AlignmentCity.png')})
      await p.selectOption('#place','Downtown')
    }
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
    if(process.argv.includes('--previews')){
      const sheet=await browser.newPage({viewport:{width:1120,height:650},offline:true})
      await sheet.setContent(`<style>
        body{margin:0;background:#102f35;color:white;font:16px Segoe UI;display:grid;grid-template-columns:1fr 1fr;gap:2px}
        h1{margin:0;padding:14px 20px;font:23px Georgia;color:#f5d6a4}
        article{position:relative;height:275px}img{width:100%;height:100%;object-fit:cover}
        b{position:absolute;left:12px;top:10px;padding:6px 11px;background:#fffdf7;color:#112f35;border-radius:5px}
        footer{padding:10px 18px;grid-column:1/-1;font-size:14px}
        </style><h1>1900 · First fit</h1><h1>1900 · Revised fit</h1>`)
      for(const name of ['High St × Whitney Ave','Gunn St × French St']){
        await choose(name)
        for(const version of ['first','local']){
          await p.selectOption('#version',version)
          const {x,y,width,height}=await p.locator('canvas').boundingBox()
          const data=await p.screenshot({clip:{x:x+width/2-280,y:y+height/2-138,width:560,height:275}})
          await sheet.evaluate(([label,png])=>{
            const el=document.createElement('article')
            const img=new Image()
            img.src='data:image/png;base64,'+png
            const caption=document.createElement('b')
            caption.textContent=label
            el.append(img,caption)
            document.body.append(el)
            return img.decode()
          },[await p.innerText('#hint'),data.toString('base64')])
        }
      }
      await sheet.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<footer>○ Modern junction　 ◆ 1900 reading　 ·　 Blue lines show modern roads　 ·　 Nova Scotia Archives, V7 240 Sydney　 /　 NSRN</footer>'))
      await sheet.screenshot({path:path.join(root,'previews','AlignmentChanges.png')})
      await sheet.close()
    }
    for(const area of ['Ashby','North End','Whitney Pier','Steelworks','Full sheet']){
      await p.selectOption('#place',area)
      await p.click('#in')
      await p.click('#reset')
    }
    await p.setViewportSize({width:390,height:810})
    await p.click('#points')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.click('#report')
    await p.click('a[href="docs/ashby.html"]')
    await p.waitForSelector('body[data-ready]')
    assert.equal(await p.locator('canvas').count(),5)
    assert.match(await p.innerText('#lead'),/4.43 m.*92.31 m/)
    assert.match(await p.innerText('nav'),/Wash Brook/)
    await p.click('summary')
    assert.match(await p.innerText('#corridor'),/48\.9%.*50\.7%.*69\.7%.*665\.8 m/)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.click('summary')
    await p.setViewportSize({width:1160,height:800})
    const first=p.locator('canvas').first()
    const marked=await first.screenshot()
    await p.uncheck('#marks')
    assert(!marked.equals(await first.screenshot()))
    await p.check('#marks')
    if(process.argv.includes('--previews')){
      await p.screenshot({path:path.join(root,'previews','Ashby.png'),fullPage:true})
    }
    await p.click('a[href="../alignment.html#ashby"]')
    await p.waitForSelector('canvas[data-ready]')
    assert.match(await p.innerText('#hint'),/4.43 m candidate/)
    await p.selectOption('#version','first')
    assert(await p.isHidden('#hint'))
    await p.click('#report')
    await p.click('#branch')
    assert.equal(await p.inputValue('#version'),'local')
    assert.match(await p.innerText('#hint'),/4.43 m candidate/)
    assert.deepEqual(errors,[])
    console.log('Offline alignment passed. Road count, checks and RMS from rounded gaps',measures)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
