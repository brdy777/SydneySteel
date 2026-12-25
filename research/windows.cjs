'use strict'
const {BrowserWindow,ipcMain,screen,dialog}=require('electron')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const changes=require('./changes.cjs')

module.exports=function pair(atlas,port,test){
  const store=changes(path.dirname(__dirname))
  const url='http://127.0.0.1:'+port+'/'
  const area=screen.getPrimaryDisplay().workArea
  const side=area.width>=1780
  const width=side?Math.floor(area.width*.50):Math.min(1240,area.width)
  const desk=new BrowserWindow({show:false,title:'Sydney · Archive desk',backgroundColor:'#151b1d',
    width,height:area.height,minWidth:830,minHeight:600,
    x:area.x+area.width-width,y:area.y,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,nodeIntegration:false,
      contextIsolation:true,backgroundThrottling:false}})
  const view=atlas.webContents,editor=desk.webContents
  let ready=false, active=null, confirmed=null
  function inform(data){if(!desk.isDestroyed())editor.send('desk-result',data)}
  function focus(win){if(!test){if(win.isMinimized())win.restore();win.show();win.focus()}}
  function invalidate(){
    ready=false
    active=confirmed=null
    inform({type:'reset'})
  }
  view.on('did-start-loading',invalidate)
  editor.on('will-navigate',e=>e.preventDefault())
  editor.on('will-attach-webview',e=>e.preventDefault())
  editor.setWindowOpenHandler(({url:target})=>{
    if(target.startsWith(url+'image/'))return {action:'allow',overrideBrowserWindowOptions:{
      webPreferences:{preload:undefined,sandbox:true,nodeIntegration:false,contextIsolation:true}}}
    return {action:'deny'}
  })
  function canClose(){
    return dialog.showMessageBoxSync(desk,{type:'warning',buttons:['Keep working','Discard unsaved review'],
      defaultId:0,cancelId:0,message:'There are unsaved review or Atlas edits.'})===1
  }
  let dirty=false, pendingDraft=false
  desk.on('close',event=>{
    if(!atlas.isDestroyed()&&!test){event.preventDefault();desk.hide()}
  })
  atlas.on('close',event=>{
    if((dirty||pendingDraft)&&!test&&!canClose())event.preventDefault()
    else if(!desk.isDestroyed())desk.destroy()
  })
  ipcMain.on('map-result',(event,data)=>{
    if(event.sender!==view||event.senderFrame!==view.mainFrame)return
    if(data.type==='ready'){ready=true;inform({type:'ready'});return}
    if(data.type==='desk'){focus(desk);return}
    if(!active||data.id!==active.id)return
    if(data.type==='shown')confirmed=active.row
    if(data.type==='picked'||data.type==='error')focus(desk)
    inform(data)
    active=null
  })
  ipcMain.handle('desk-action',(event,action,data)=>{
    if(event.sender!==editor||event.senderFrame!==editor.mainFrame||editor.getURL()!==url)return
    try {
      if(action==='draft'){pendingDraft=!!data;return {}}
      if(action==='dirty'){dirty=!!data;return {}}
      if(action==='status')return {...store.status(),ready}
      if(action==='focus'){focus(atlas);return {}}
      if(action==='apply'||action==='undo'){
        if(action==='apply'&&(!confirmed||JSON.stringify(confirmed)!==JSON.stringify(store.validate(data.row))))
          throw Error('Preview this exact edit first.')
        const result=store.write(action,data.token,confirmed)
        confirmed=active=null
        return result
      }
      if(!ready)throw Error('Wait for the atlas to finish opening.')
      if(!['preview','clear','point','feature'].includes(action))throw Error('Unknown command.')
      const row=action==='preview'?store.validate(data):null
      active={action,id:randomUUID(),row}
      confirmed=null
      view.send('desk-command',active)
      if(action!=='clear')focus(atlas)
      return {}
    }catch(error){return {error:error.message}}
  })
  if(!test){
    atlas.setMinimumSize(820,580)
    atlas.setBounds({...area,width:side?area.width-width:Math.min(1240,area.width)})
    atlas.show()
    desk.once('ready-to-show',()=>focus(desk))
  }
  desk.loadURL(url).catch(error=>{if(!desk.isDestroyed())console.error(error)})
}
