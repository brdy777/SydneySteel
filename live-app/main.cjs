'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {app, BrowserWindow, Menu} = require('electron')

const root = path.dirname(__dirname)
const deskPort=Number(process.env.SYDNEY_DESK_PORT)
const paired=Number.isInteger(deskPort)&&deskPort>0&&deskPort<65536
const page = path.join(__dirname, 'map.html')
const watches = []
// Watch the resources actually loaded by the window.
const inputs = ['live-app/main.cjs','live-app/map.html',
  ...Array.from(fs.readFileSync(page,'utf8').matchAll(/(?:src|href)="([^"]+)"/g),
    match => path.relative(root,path.resolve(__dirname,match[1])))]
let window, timer, restart = false, busy = false, pending = false
app.setName('Sydney Atlas')

function problem(error) {
  console.error(error)
  if (window && !window.isDestroyed()) window.setTitle('Sydney Atlas · Update failed')
}

async function refresh() {
  if (busy) { pending = true; return }
  if (!window || window.isDestroyed()) return
  busy = true
  try {
    if (restart) {
      if(paired){
        window.setTitle('Restart Atlas with Research to load desktop changes')
        restart=false
        return
      }
      app.relaunch()
      app.quit()
      return
    }
    await window.loadFile(page)
  } catch (error) {
    problem(error)
  } finally {
    busy = false
    if (pending) {
      pending = false
      schedule()
    }
  }
}

function schedule() {
  clearTimeout(timer)
  timer = setTimeout(refresh, 350)
}

// Watching the containing folders also catches editors that replace a file on save.
function watchMap() {
  const folders = new Map()
  for (const input of inputs) {
    const folder = path.dirname(path.join(root, input))
    if (!folders.has(folder)) folders.set(folder, new Set())
    folders.get(folder).add(path.basename(input))
  }
  for (const [folder, files] of folders) {
    try {
      const watcher = fs.watch(folder, (_, name) => {
        if (name && !files.has(name)) return
        if (name === 'main.cjs') restart = true
        schedule()
      })
      watcher.on('error', problem)
      watches.push(watcher)
    } catch (error) { problem(error) }
  }
}

function start() {
  Menu.setApplicationMenu(null)
  window = new BrowserWindow({
    title:'Sydney Atlas',width:1520,height:940,minWidth:920,minHeight:580,
    backgroundColor:'#14212a',show:false,
    webPreferences:{...(paired?{preload:path.join(root,'research','preload.cjs')}:{}),sandbox:true,contextIsolation:true,nodeIntegration:false,
      backgroundThrottling:!app.commandLine.hasSwitch('atlas-test')}
  })
  const content = window.webContents
  content.setWindowOpenHandler(() => ({action:'deny'}))
  content.on('will-navigate', event => event.preventDefault())
  content.on('will-attach-webview', event => event.preventDefault())
  content.on('before-input-event', (event, key) => {
    if (key.type === 'keyDown' && key.control && key.key.toLowerCase() === 'r') {
      event.preventDefault()
      schedule()
    }
  })
  window.on('closed', () => {
    clearTimeout(timer)
    for (const watcher of watches) watcher.close()
    app.quit()
  })
  if (paired) {
    require('../research/windows.cjs')(window,deskPort,app.commandLine.hasSwitch('atlas-test'))
  } else if (!app.commandLine.hasSwitch('atlas-test')) {
    window.maximize()
    window.show()
  }
  watchMap()
  refresh()
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!window || window.isDestroyed()) return
    if (window.isMinimized()) window.restore()
    window.show()
    window.focus()
  })
  app.whenReady().then(start)
}
