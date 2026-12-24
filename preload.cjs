const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desk',{reveal:()=>ipcRenderer.send('reveal'),copySelection:picks=>ipcRenderer.invoke('copy-selection',picks)})
