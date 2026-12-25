'use strict'
const {ipcRenderer,contextBridge}=require('electron')
const receive=(channel,callback)=>ipcRenderer.on(channel,(_,data)=>callback(data))
if(process.isMainFrame){
  if(location.protocol==='file:'){
    contextBridge.exposeInMainWorld('atlasPair',{
      receive:callback=>receive('desk-command',callback),
      report:data=>ipcRenderer.send('map-result',data)
    })
  }else if(location.hostname==='127.0.0.1'){
    contextBridge.exposeInMainWorld('deskPair',{
      send:(action,data)=>ipcRenderer.invoke('desk-action',action,data),
      receive:callback=>receive('desk-result',callback)
    })
  }
}
