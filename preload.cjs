const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desk',{reveal:()=>ipcRenderer.send('reveal')})
