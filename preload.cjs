const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desk',{reveal:()=>ipcRenderer.send('reveal'),open3d:()=>ipcRenderer.send('open3d')})
