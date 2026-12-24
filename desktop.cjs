const {app,BrowserWindow,Menu,shell,dialog,ipcMain}=require('electron'),path=require('path'),fs=require('fs')
const root=__dirname
let win,watcher
app.setName('Sydney Atlas')
function start(){
  win=new BrowserWindow({title:'Sydney Atlas',width:1620,height:1020,minWidth:960,minHeight:640,backgroundColor:'#152d31',show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(root,'preload.cjs')}})
  win.setMenuBarVisibility(false)
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Project',submenu:[{label:'Show source folder',click:()=>shell.openPath(root)},{role:'reload'},{role:'quit'}]},{label:'Edit',submenu:[{role:'undo'},{role:'redo'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'View',submenu:[{role:'togglefullscreen'},{role:'toggleDevTools'},{role:'zoomIn'},{role:'zoomOut'},{role:'resetZoom'}]}]))
  win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);else if(url.startsWith('file:')){let file=require('url').fileURLToPath(url);if(file.startsWith(path.join(root,'assets')+path.sep)&&/\.(pdf|png|jpg)$/i.test(file))shell.openPath(file)}return {action:'deny'}})
  win.webContents.on('will-navigate',e=>e.preventDefault())
  ipcMain.on('reveal',()=>shell.openPath(root))
  ipcMain.handle('copy-selection',async (event,picks)=>{
    if(event.senderFrame!==win.webContents.mainFrame)throw Error('Invalid window')
    const result=await dialog.showOpenDialog(win,{title:'Save a new folder of sources and notes',properties:['openDirectory','createDirectory']})
    if(result.canceled)return null
    return require('./src/copy-selection.cjs')(picks,result.filePaths[0])
  })
  win.maximize();win.show();win.loadFile(path.join(root,'project/research/studio.html'))
  let timer
  watcher=fs.watch(path.join(root,'src'),()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!win.isDestroyed())win.webContents.reloadIgnoringCache()},900)})
}
if(!app.requestSingleInstanceLock())app.quit()
else{app.on('second-instance',()=>{if(win){win.restore();win.focus()}});app.whenReady().then(start)}
app.on('window-all-closed',()=>{watcher?.close();app.quit()})
