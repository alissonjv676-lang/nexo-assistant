const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('nexo',{expand:v=>ipcRenderer.invoke('window:expand',v),quit:()=>ipcRenderer.invoke('window:quit'),readNotes:()=>ipcRenderer.invoke('notes:read'),addNote:s=>ipcRenderer.invoke('notes:add',s),notify:s=>ipcRenderer.invoke('timer:notify',s)});
