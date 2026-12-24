'use strict'

const {_electron} = require('playwright-core')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')

async function run() {
  const project = path.resolve(__dirname,'..')
  const output = path.join(project,'.test-previews')
  fs.mkdirSync(output,{recursive:true})
  const data = fs.mkdtempSync(path.join(output,'desktop-'))
  const packaged = path.join(project,'runtime','Sydney Atlas.exe')
  const options = fs.existsSync(packaged)
    ? {executablePath:packaged,args:[]}
    : {executablePath:require('electron'),args:[project]}
  options.args.push('--user-data-dir='+data,'--no-first-run')
  const app = await _electron.launch({...options,timeout:25000})
  try {
    const p = await app.firstWindow()
    p.setDefaultTimeout(15000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await app.evaluate(({BrowserWindow,dialog,shell},data)=>{
      const w=BrowserWindow.getAllWindows()[0]
      w.unmaximize()
      w.setBounds({x:-1800,y:0,width:1320,height:820})
      // Supply a test folder in place of the native directory picker. Keep all
      // other IPC, file-copy and renderer behaviour unchanged.
      dialog.showOpenDialog=async()=>({canceled:false,filePaths:[data]})
      globalThis.externalCalls = []
      shell.openPath=shell.openExternal=async file=>{globalThis.externalCalls.push(file)}
    },data)
    await p.waitForSelector('#original')
    assert.match(p.url(),/\/studio\.html$/)
    assert(await p.evaluate(()=>!!window.desk.copySelection && !window.desk.open3d))
    await p.click('[data-view="map"]')
    await p.waitForSelector('#atlasMap:visible')
    assert(await p.evaluate(()=>AtlasMap.instance.getPitch()>0 && AtlasMap.instance.loaded()))
    await p.click('[data-id="air-2006"]')
    await p.waitForFunction(()=>document.querySelector('#mapStatus').textContent==='36 features')
    await p.click('[data-id="EPS1980"]')
    await p.click('#pair')
    await p.waitForSelector('iframe')
    const frame = await p.locator('iframe').getAttribute('src')
    assert.match(frame,/EPS1980.pdf#page=28/)
    await p.waitForTimeout(1200)
    assert(p.frames().some(f=>f.url().startsWith('chrome-extension:')),'PDF reader did not load')
    assert.equal(app.windows().length,1)
    assert.deepEqual(await app.evaluate(()=>globalThis.externalCalls),[])
    console.log('Verified',path.basename(options.executablePath),'with 3D, 2006 traces and page 28 in a single application window')
    await p.click('[data-mark="EPS1980"]')
    await p.click('[data-mark="roads-2006"]')
    await p.click('[data-mark="plan-1934"]')
    await p.click('[data-view="selection"]')
    await p.click('[data-id="EPS1980"]')
    await p.fill('#memo','Compare with 2006')
    await p.click('[data-id="roads-2006"]')
    await p.fill('#memo','Compare only roads with 2006 source dates')
    await p.fill('#search','compare')
    assert.equal(await p.locator('.pick').count(),2)
    assert.equal(await p.innerText('#savedCount'),'3')
    await p.click('#files')
    await p.waitForSelector('#notice')
    const note = await p.textContent('#notice')
    assert.match(note,/^Saved /)
    const result = fs.readdirSync(data).find(n=>n.startsWith('Sydney Atlas - '))
    const read = file=>JSON.parse(fs.readFileSync(path.join(data,result,file),'utf8'))
    const saved = read('selection.json').sources
    assert.equal(saved.length,2)
    const roads = saved.find(r=>r.id==='roads-2006')
    assert.equal(roads.memo,'Compare only roads with 2006 source dates')
    assert(!fs.existsSync(path.join(data,result,'assets','beaton1934.jpg')))
    const geometry=read(roads.geometry)
    assert(geometry.features.length>0 && geometry.features.every(f=>f.properties.validYear===2006))
    assert.equal(read('maps/EPS1980.geojson').features.length,43)
    assert(fs.existsSync(path.join(data,result,'assets','EPS1980.pdf')))
    assert.deepEqual(errors,[])
    console.log('Verified desktop export with original PDF, notes, 43 plan features and',geometry.features.length,'2006 road segments')
  } finally {
    await app.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
