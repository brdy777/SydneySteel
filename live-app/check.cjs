'use strict'
const { _electron } = require('playwright-core')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')

async function check(folder) {
  const root = path.dirname(__dirname)
  const project = path.join(folder,'Sydney Atlas')
  const files = fs.readFileSync(path.join(__dirname,'map.html'),'utf8').matchAll(/(?:src|href)="([^"]+)"/g)
  for (const relative of ['package.json','live-app/main.cjs','live-app/map.html',
    ...Array.from(files,m=>path.join('live-app',m[1]))]) {
    const dest = path.join(project,relative)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(path.join(root,relative),dest)
  }
  const photos=JSON.parse(fs.readFileSync(path.join(root,'data/library.js'),'utf8').split(/^window.atlasLibrary=/)[1].trim().replace(/;$/,''))
  for(const r of photos.filter(r=>((r.start<=1900 && r.end>=1900) || (r.start<=1943 && r.end>=1943)) && ['Photo','Aerial','Postcard'].includes(r.kind) && r.file)){
    const dest=path.join(project,r.file)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(path.join(root,r.file),dest)
  }
  const app = await _electron.launch({executablePath:require('electron'),args:[
    project,'--user-data-dir='+path.join(folder,'profile'),'--atlas-test','--no-first-run'
  ],timeout:25000})
  try {
    const page = await app.firstWindow()
    page.setDefaultTimeout(18000)
    const errors = []
    page.on('pageerror',error=>{console.error(error.message); errors.push(error.message)})
    page.on('request',req=>{if (/^https?:/.test(req.url())) errors.push(req.url())})
    const ready=async year=>{
      await page.waitForFunction(y=>document.body.dataset.ready===String(y)||!document.querySelector('#error').hidden,year)
      assert.equal(await page.innerText('#error'),'')
    }
    const click=id=>page.locator(id).evaluate(el=>el.click())
    const capture=async name=>{
      if(!process.argv[2]) return
      await page.waitForTimeout(700)
      const data=await app.evaluate(async ({BrowserWindow})=>{
        // A hidden Electron window can return the previous frame on first capture.
        await BrowserWindow.getAllWindows()[0].capturePage(undefined,{stayHidden:true})
        await new Promise(resolve=>setTimeout(resolve,300))
        const shot=await BrowserWindow.getAllWindows()[0].capturePage(undefined,{stayHidden:true})
        return shot.resize({width:1000}).toPNG().toString('base64')
      })
      fs.writeFileSync(path.join(process.argv[2],name+'.png'),Buffer.from(data,'base64'))
    }
    await ready(1900)
    assert.equal(app.windows().length,1)
    assert.equal(await page.inputValue('#theme'),'dark')
    await capture('downtown')
    await page.fill('#search','Open Hearth')
    assert.match(await page.innerText('#matches'),/No matching place/)
    await page.keyboard.press('Escape')
    await click('#following')
    await ready(1901)
    for (const [term,expected] of [['Open Hearth',/ten 50-ton/],['Cokeville',/Hankard/],['Whitney Ave',/28 detached/]]) {
      await page.fill('#search',term)
      await click('#item-0')
      await page.waitForFunction(()=>!map.isMoving() && !document.querySelector('#info').hidden)
      assert.match(await page.innerText('#history-list'),expected)
      if (term==='Open Hearth') assert.match(await page.innerText('#history-list article:first-child strong'),/Open Hearth/)
      assert.match(await page.innerText('#history-list'),/history.pdf/)
      await page.waitForFunction(()=>map.loaded())
      await capture(term)
    }
    await click('#previous')
    await ready(1900)
    assert.equal(await page.innerText('#history-list'),'')
    const goToYear=async year=>{
      await page.evaluate(y=>{
        const slider=document.querySelector('#timeline')
        slider.value=y
        slider.dispatchEvent(new Event('input'))
      },year)
      await ready(year)
    }
    await goToYear(1903)
    await page.fill('#search','Morley double house')
    await click('#item-0')
    await page.waitForFunction(()=>!map.isMoving() && map.loaded())
    assert.match(await page.innerText('#history-list'),/Open Hearth foreman/)
    await goToYear(1907)
    for (const [query,match] of [['Royal Oak',/572–576/],['119-121 Tupper',/Martinello/],
      ['1199 Victoria',/Ward 5/],['1287 Victoria',/post office/],['Whitney Pier school',/1076/],
      ['Cokeville school',/Henry/]]) {
      await page.fill('#search',query)
      await click('#item-0')
      await page.waitForFunction(()=>!map.isMoving() && map.loaded() && !document.querySelector('#info').hidden)
      const first=await page.innerText('#history-list article:first-child')
      assert.match(first,match)
      assert.match(first,/1907–08.*McAlpine/s)
      if (['1199 Victoria','1287 Victoria','Whitney Pier school','Cokeville school'].includes(query)) {
        assert.match(await page.innerText('#category'),/Approximate site/i)
        assert(await page.evaluate(()=>map.queryRenderedFeatures({layers:['pin']}).some(f=>f.properties.key===selection[0].properties.key)))
        if (query==='1199 Victoria' || query==='Cokeville school') {
          await page.evaluate(()=>map.jumpTo({zoom:15.25}))
          await page.waitForFunction(()=>map.loaded())
          await capture(query)
        }
      }
      if (query==='Royal Oak') {
        assert(await page.evaluate(()=>map.queryRenderedFeatures({layers:['pin']}).some(f=>f.properties.key==='directory-royal-oak')))
        await capture('directory')
        await goToYear(1908)
        assert.match(await page.innerText('#name'),/Royal Oak/)
      }
    }
    await page.fill('#search','Brookland Hospital')
    await click('#item-0')
    await page.waitForFunction(()=>!map.isMoving() && map.loaded() && !document.querySelector('#info').hidden)
    assert.match(await page.innerText('#category'),/Approximate site/i)
    assert.match(await page.innerText('#history-list'),/Hospital Street/)
    await page.evaluate(()=>map.jumpTo({zoom:14.2,center:[-60.181,46.135]}))
    await page.waitForFunction(()=>map.loaded())
    await capture('1907-ashby')
    await goToYear(1909)
    assert.equal(await page.evaluate(()=>records.filter(f=>f.properties.src==='DIRECTORY').length),0)
    await goToYear(1914)
    await page.fill('#search','Victoria Road hotels')
    await click('#item-0')
    assert.match(await page.innerText('#history-list'),/Individual 1914 listings/)
    await goToYear(1934)
    await page.evaluate(()=>map.jumpTo({zoom:13.3,center:[-60.184,46.148]}))
    await page.waitForFunction(()=>map.loaded())
    await capture('1934-extended')
    await goToYear(1943)
    await click('#photos')
    await page.waitForFunction(()=>document.querySelector('#photo-image').naturalWidth>0)
    assert.match(await page.innerText('#photo-source'),/1943/)
    await click('#photo-close')
    await goToYear(1955)
    await page.evaluate(()=>map.jumpTo({zoom:13.2,center:[-60.183,46.143]}))
    await page.waitForFunction(()=>map.loaded())
    await capture('1955-extended')
    await goToYear(1900)
    await click('#home')
    await click('#photos')
    await page.waitForFunction(()=>document.querySelector('#photo-image').naturalWidth>0)
    await click('#photo-close')
    await page.fill('#search','Victoria Park')
    await click('#matches button')
    await page.waitForFunction(()=>!map.isMoving() && !document.querySelector('#info').hidden)
    assert.match(await page.innerText('#name'),/Victoria Park/)
    await click('#home')
    await click('[data-key=federal]')
    await ready(1988)
    await page.fill('#search','Charlotte')
    assert.match(await page.innerText('#matches'),/Charlotte/)
    await page.keyboard.press('Escape')
    assert(await page.evaluate(()=>map.queryRenderedFeatures({layers:['side-street','avenue']}).some(f=>f.properties.src==='NT-label')))
    await capture('survey')
    await page.evaluate(()=>map.jumpTo({center:[-60.17532,46.14109],zoom:15.4}))
    for (const year of [1933,1934,1951,1952,1987,1988,1996,1997,2006,2007,2012,2013,2016,2025,2026]) {
      await goToYear(year)
      await page.fill('#search','Prince Street')
      assert.equal(await page.locator('#item-0').evaluate(el=>el.firstChild.textContent),'Prince St')
      await page.keyboard.press('Escape')
      const result=await page.evaluate(()=>{
        const streets=records.filter(f=>f.properties.group==='Streets')
        const prince=streets.find(f=>f.properties.name==='Prince St')
        return [streets.length,streets.filter(f=>f.properties.src?.startsWith('NT')).length,
          prince.properties.note?.includes('Fork under review')||false,records.some(f=>f.properties.src==='AIR')]
      })
      assert.equal(result[2],year<1952)
      assert.equal(result[3],false)
      console.log(year, result[0],'street records,',result[1],'federal')
      if ([1933,1934,1952,1987,1988,2006,2007,2013,2026].includes(year)) await capture('prince-'+year)
    }
    await click('#home')
    await page.waitForFunction(()=>!map.isMoving())
    for(const year of [1996,1997,2006,2007,2016,2026,1900]){
      await goToYear(year)
      console.log(year,await page.innerText('#coverage'))
      if(year===2026) await capture('latest')
    }
    await page.selectOption('#theme','paper')
    await page.selectOption('#theme','coast')
    await click('#dimension')
    await page.waitForFunction(()=>map.getPitch()>51 && !map.isMoving())
    assert.equal(await page.evaluate(()=>map.getLayoutProperty('volumes','visibility')),'visible')
    await page.evaluate(()=>map.jumpTo({zoom:16,center:[-60.193,46.14]}))
    await page.waitForFunction(()=>map.loaded())
    await capture('tilted')
    await click('#following')
    await ready(1901)
    const state=()=>page.evaluate(()=>[...map.getCenter().toArray(),map.getZoom(),map.getPitch()].map(n=>n.toFixed(4)).concat(theme.value))
    const before=await state()
    for(const file of ['data/viewLabels.js','live-app/viewport.js']){
      const target=path.join(project,file)
      fs.writeFileSync(target+'.tmp',fs.readFileSync(target,'utf8')+'\nwindow.lastSaved='+JSON.stringify(file))
      fs.renameSync(target+'.tmp',target)
      await page.waitForFunction(name=>window.lastSaved===name,file)
      await ready(1901)
      assert.deepEqual(await state(),before)
    }
    assert.deepEqual(errors,[])
    console.log('Verified one offline window, search, dates, themes, 3D, live data and code reloads with saved view')
  } finally { await app.close() }
}
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'sydney-atlas-live-'))
check(folder).finally(()=>fs.rmSync(folder,{recursive:true,force:true,maxRetries:5}))
  .catch(error=>{console.error(error);process.exitCode=1})
