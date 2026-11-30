const {app,BrowserWindow,ipcMain,screen,Notification}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
let win;
function resize(expanded){const {x,y,width,height}=screen.getDisplayMatching(win.getBounds()).workArea;const w=Math.min(width-12,expanded?850:282);const h=Math.min(height-8,expanded?548:68);win.setBounds({x:Math.round(x+(width-w)/2),y,width:w,height:h});}
function create(){win=new BrowserWindow({width:282,height:76,frame:false,transparent:true,resizable:false,alwaysOnTop:true,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());resize(false);win.loadFile('index.html');}
function trusted(e){if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Origem invalida');}
const notesPath=()=>path.join(app.getPath('userData'),'notes.json');
ipcMain.handle('window:expand',(e,value)=>{trusted(e);resize(value===true);});
ipcMain.handle('window:quit',e=>{trusted(e);app.quit();});
ipcMain.handle('notes:read',async e=>{trusted(e);try{return JSON.parse(await fs.readFile(notesPath(),'utf8'));}catch(err){if(err.code==='ENOENT')return [];throw err;}});
ipcMain.handle('notes:add',async(e,note)=>{trusted(e);if(typeof note!=='string'||!note.trim()||note.length>2000)throw Error('Nota invalida');let notes=[];try{notes=JSON.parse(await fs.readFile(notesPath(),'utf8'));}catch(err){if(err.code!=='ENOENT')throw err;}notes.push({text:note.trim(),date:new Date().toISOString()});await fs.writeFile(notesPath(),JSON.stringify(notes,null,2));return notes.length;});
ipcMain.handle('timer:notify',(e,label)=>{trusted(e);if(Notification.isSupported())new Notification({title:'NEXO · Timer concluido',body:String(label).slice(0,100)}).show();});
if(!app.requestSingleInstanceLock()){app.quit();}else{app.on('second-instance',()=>{if(win){win.show();win.focus();}});app.whenReady().then(create);app.on('window-all-closed',()=>app.quit());}
