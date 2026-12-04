const {app,BrowserWindow,ipcMain,screen,Notification,safeStorage,shell,session,powerMonitor,globalShortcut,Tray,Menu,nativeImage,clipboard,dialog}=require('electron');
const path=require('node:path');const os=require('node:os');const {MODELS,validModel}=require('./ai');const {createStore}=require('./storage');const {gazeVector}=require('./robot');const {compactBounds}=require('./presence');const {createMediaController}=require('./media');const {createDesktopPresence}=require('./desktop-presence');
const {createDailyService}=require('./daily');
const {createForegroundMonitor}=require('./foreground');
const foregroundMonitor=createForegroundMonitor({convert:b=>screen.screenToDipRect(null,b),onChange:()=>presence?.tick()});
const {dailyBounds,interpolateBounds,validScene}=require('./daily-layout');
const {createDailyVoice,piperPaths}=require('./daily-voice');
const {createCore,parseLrc}=require('./core-plus');const {markdownFiles}=require('./memory');const {createWindowsTools}=require('./windows-tools');const nativeTools=createWindowsTools();let widgetWin=null,coreTimer=null,coreBusy=false,dictationBusy=false,dictationShortcut='',voiceShortcut='',voiceCapture=false;
const notifyLocal=label=>{if(Notification.isSupported())new Notification({title:'NEXO',body:String(label).slice(0,180)}).show();};
const dailyVoice=createDailyVoice();const assistantVoice=createDailyVoice();
let currentDailyScene='';
const daily=createDailyService({openExternal:url=>shell.openExternal(url),backupEnabled:true});
const media=createMediaController({openExternal:url=>shell.openExternal(url)});
let win,presence,modalDepth=0;let storeQueue=Promise.resolve();
const sites=Object.freeze({'google ads':'https://ads.google.com/','google analytics':'https://analytics.google.com/','youtube':'https://www.youtube.com/','chatgpt':'https://chatgpt.com/','claude':'https://claude.ai/','spotify':'https://open.spotify.com/','google':'https://www.google.com/','github':'https://github.com/'});
let dailyResizeTimer=null,dailyResizeResolve=null;
function cancelDailyResize(){if(dailyResizeTimer!==null)clearInterval(dailyResizeTimer);dailyResizeTimer=null;const resolve=dailyResizeResolve;dailyResizeResolve=null;if(resolve)resolve(false);}
function resize(expanded,presentation='panel'){cancelDailyResize();const {x,y,width,height}=screen.getDisplayMatching(win.getBounds()).workArea;const full=expanded&&presentation!=='daily';if(!full){win.setBounds(compactBounds({x,y,width,height}));return;}const w=Math.min(width-12,960),h=Math.min(height-8,680);win.setBounds({x:Math.round(x+(width-w)/2),y,width:w,height:h});}
const dailyActive=()=>!!presence&&!!win&&!win.isDestroyed()&&presence.snapshot().expanded&&presence.snapshot().presentation==='daily'&&win.isVisible();
function animateDaily(scene,reducedMotion){if(!validScene(scene)||typeof reducedMotion!=='boolean')throw Error('Etapa inválida.');if(!dailyActive())return false;currentDailyScene=scene;cancelDailyResize();const from=win.getBounds(),target=dailyBounds(screen.getDisplayMatching(from).workArea,scene);if(Object.keys(target).every(k=>target[k]===from[k]))return true;if(reducedMotion){win.setBounds(target);return true;}return new Promise(resolve=>{dailyResizeResolve=resolve;const start=Date.now();let last=from;dailyResizeTimer=setInterval(()=>{if(!dailyActive()){cancelDailyResize();return;}const t=Math.min(1,(Date.now()-start)/560);try{const next=interpolateBounds(from,target,t);if(Object.keys(next).some(k=>next[k]!==last[k])){win.setBounds(next);last=next;}}catch{cancelDailyResize();return;}if(t>=1){clearInterval(dailyResizeTimer);dailyResizeTimer=null;dailyResizeResolve=null;resolve(true);}},33);});}
async function create(){
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));session.defaultSession.setPermissionCheckHandler(()=>false);
  let initialMode='smart';try{initialMode=(await serial(()=>read('presence'))).mode;}catch{}
  win=new BrowserWindow({width:290,height:40,show:false,frame:false,transparent:true,resizable:false,alwaysOnTop:true,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
  resize(false);
  presence=createDesktopPresence({win,screen,powerMonitor,globalShortcut,Tray,Menu,nativeImage,app,resize,initialMode,foreground:()=>foregroundMonitor.sample(),foregroundUnavailable:()=>foregroundMonitor.unavailable(),keepOpen:()=>modalDepth>0,saveMode:mode=>serial(()=>write('presence',{mode})),onState:state=>{if(!state.expanded||state.presentation==='daily'||!state.visible){if(voiceCapture)nativeTools.stop();assistantVoice.stop();}if(!state.expanded||state.presentation!=='daily'||!state.visible){cancelDailyResize();currentDailyScene='';dailyVoice.stop();}if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('presence:state',state);}});
  await win.loadFile('index.html');foregroundMonitor.start();presence.start();
  const initial=await core.snapshot(); if(initial.desktopWidget)await showWidgets(true).catch(e=>console.warn('Widgets:',e.message));
  powerMonitor.on('lock-screen',()=>{nativeTools.stop();assistantVoice.stop();if(widgetWin&&!widgetWin.isDestroyed())widgetWin.hide();});powerMonitor.on('unlock-screen',()=>{if(widgetWin&&!widgetWin.isDestroyed())widgetWin.showInactive();});
  coreTimer=setInterval(runCoreTick,1000);runCoreTick();
  try{if(globalShortcut.register('Control+Alt+D',()=>startDictation(true).catch(e=>notifyLocal(e.message))))dictationShortcut='Ctrl + Alt + D';}catch{}
  try{if(globalShortcut.register('Control+Alt+V',()=>{if(!win||win.isDestroyed())return;if(voiceCapture){nativeTools.stop();win.webContents.send('voice:shortcut',{cancel:true});return;}if(dictationBusy){notifyLocal('Termine o ditado antes de usar comandos de voz.');return;}const state=presence.open();if(state.expanded&&state.visible&&state.presentation!=='daily')win.webContents.send('voice:shortcut',{state});}))voiceShortcut='Ctrl + Alt + V';}catch{}
}
function trusted(e){if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Origem invalida');}
function handle(name,fn){ipcMain.handle(name,(e,...args)=>{trusted(e);return fn(...args);});}
let store;const recoveryWarnings=new Map();
function getStore(){return store??=createStore(app.getPath('userData'),(name,restored)=>{const warning=(name==='ai-settings'?'Configurações':name==='notes'?'Notas':name==='presence'?'Preferências de presença':'Tarefas')+(restored?' recuperadas do backup.':' danificadas; cópia original preservada em userData.')+(name==='ai-settings'?' Confira os modelos e recadastre as chaves.':'');recoveryWarnings.set(name,warning);console.warn(warning);if(Notification.isSupported())new Notification({title:'NEXO · Recuperação',body:warning}).show();});}
const read=n=>getStore().read(n);const write=(n,data)=>getStore().write(n,data);
function serial(fn){const result=storeQueue.then(fn);storeQueue=result.catch(()=>{});return result;}
function checkText(s,max=2000){if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('Texto inválido.');return s.trim();}
async function settings(){return read('ai-settings');}
function publicSettings(s){return {provider:'local',models:s.models,configured:{gemini:!!s.keys.gemini,groq:!!s.keys.groq},secure:safeStorage.isEncryptionAvailable(),warning:recoveryWarnings.get('ai-settings')||''};}
// Only a normalized gaze vector and idle duration are exposed; no cursor history.
handle('robot:gaze',(options)=>{const b=win.getContentBounds();const idleSeconds=options?.idle===true?powerMonitor.getSystemIdleTime():0;if(options?.track!==true)return {x:0,y:0,idleSeconds};const {x,y}=options;if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>b.width||y<0||y>Math.min(60,b.height))throw Error('Referência de olhar inválida.');const p=screen.getCursorScreenPoint();return {...gazeVector(p.x-(b.x+x),p.y-(b.y+y)),idleSeconds};});
handle('window:expand',v=>presence.setExpanded(v));handle('window:quit',()=>app.quit());
handle('presence:get',()=>presence.snapshot());handle('presence:set',mode=>presence.changeMode(mode));handle('presence:hide',()=>presence.hideManually());
handle('notes:read',()=>serial(()=>read('notes')));handle('notes:add',s=>serial(async()=>{const notes=await read('notes');notes.push({text:checkText(s),date:new Date().toISOString()});await write('notes',notes);return notes.length;}));
handle('tasks:read',()=>serial(()=>read('tasks')));handle('tasks:add',s=>serial(async()=>{const tasks=await read('tasks');const item={id:require('node:crypto').randomUUID(),text:checkText(s,500),done:false};tasks.push(item);await write('tasks',tasks);return item;}));handle('tasks:toggle',(id,done)=>serial(async()=>{const tasks=await read('tasks');const item=tasks.find(t=>t.id===id);if(!item||typeof done!=='boolean')throw Error('Tarefa inválida.');item.done=done;await write('tasks',tasks);}));
handle('timer:notify',label=>{if(Notification.isSupported())new Notification({title:'NEXO · Alerta',body:checkText(label).slice(0,100)}).show();});
handle('pc:info',async()=>{const sample=()=>os.cpus().reduce((a,c)=>({idle:a.idle+c.times.idle,total:a.total+Object.values(c.times).reduce((x,y)=>x+y,0)}),{idle:0,total:0});const a=sample();await new Promise(r=>setTimeout(r,350));const b=sample();const total=os.totalmem();return {cpu:Math.round(100*(1-(b.idle-a.idle)/Math.max(1,b.total-a.total))),ram:Math.round(100*(1-os.freemem()/total)),totalGB:(total/1073741824).toFixed(1),platform:os.platform()};});
handle('site:open',async name=>{if(typeof name!=='string'||!Object.hasOwn(sites,name))throw Error('Site não autorizado.');await shell.openExternal(sites[name]);});
handle('daily:open',()=>presence.openDaily());
handle('daily:layout',(scene,reducedMotion)=>animateDaily(scene,reducedMotion));
handle('daily:voice',(text,mode)=>{if(!dailyActive())return {status:'cancelled'};return dailyVoice.speak(text,{mode:mode==='windows'?'windows':'local',stage:currentDailyScene});});
handle('daily:voice-stop',()=>dailyVoice.stop());
handle('daily:location',city=>daily.location(city));
let widgetCity='Criciúma, Santa Catarina';handle('daily:weather',async city=>{const r=await daily.weather(city);widgetCity=r.city||city;return r;});
handle('daily:news',()=>daily.news());
handle('daily:article',url=>daily.openNews(url));
handle('daily:source',key=>daily.source(key));
handle('media:control',action=>media.control(action));
handle('media:open',()=>media.open());
handle('media:search',query=>media.search(query));
handle('ai:settings',()=>serial(async()=>publicSettings(await settings())));
handle('ai:save',data=>serial(async()=>{if(!data||data.provider!=='local')throw Error('Provedor inválido.');const s=await settings();for(const p of Object.keys(MODELS)){if(!validModel(data.models?.[p])||(p==='gemini'&&data.models[p].includes('/')))throw Error('Nome de modelo inválido.');s.models[p]=data.models[p];if(data.remove?.[p]===true)delete s.keys[p];const key=data.keys?.[p];if(key!==undefined&&key!==''){if(typeof key!=='string'||key.length>512||/\s/.test(key))throw Error('Chave inválida.');if(!safeStorage.isEncryptionAvailable())throw Error('Proteção de chaves indisponível neste computador.');s.keys[p]=safeStorage.encryptString(key).toString('base64');}}s.provider=data.provider;if(s.provider!=='local'&&!s.keys[s.provider])throw Error('Cadastre uma chave para o provedor escolhido.');await write('ai-settings',s);recoveryWarnings.delete('ai-settings');return publicSettings(s);}));
handle('ai:ask',()=>{throw Error('A inteligência artificial está desativada nesta versão do NEXO Core.');});

const core=createCore({read:()=>read('core-plus'),write:s=>write('core-plus',s),notify:notifyLocal,runDaily:()=>{if(presence)presence.openDaily();}});
function sendCore(state,expired=[]){if(win&&!win.isDestroyed())win.webContents.send('core:state',{state,expired});if(widgetWin&&!widgetWin.isDestroyed())widgetWin.webContents.send('widget:state',widgetState(state));}
function widgetState(s){return {widgets:s.widgets,timers:s.timers.map(t=>({end:t.end,kind:t.kind})),todayEvents:s.events.filter(e=>e.date===require('./core-plus').localDay(new Date())).length};}
async function runCoreTick(){if(coreBusy)return;coreBusy=true;try{const r=await core.tick();if(r.changed)sendCore(r.state,r.expired||[]);}catch(e){console.warn('Core tick',e.message);}finally{coreBusy=false;}}
async function showWidgets(enabled){if(!enabled){if(widgetWin&&!widgetWin.isDestroyed())widgetWin.close();widgetWin=null;return;}if(widgetWin&&!widgetWin.isDestroyed())return;const a=screen.getPrimaryDisplay().workArea;widgetWin=new BrowserWindow({width:260,height:Math.min(420,a.height),x:a.x+Math.max(0,a.width-276),y:a.y+Math.max(0,a.height-440),show:false,frame:false,resizable:false,skipTaskbar:true,focusable:false,transparent:true,alwaysOnTop:false,webPreferences:{preload:path.join(__dirname,'widgets-preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});widgetWin.webContents.setWindowOpenHandler(()=>({action:'deny'}));widgetWin.webContents.on('will-navigate',e=>e.preventDefault());widgetWin.setIgnoreMouseEvents(true);widgetWin.on('closed',()=>{widgetWin=null;});await widgetWin.loadFile('widgets.html');widgetWin.showInactive();}
async function startDictation(copy){if(dictationBusy)throw Error('Ditado em andamento.');dictationBusy=true;assistantVoice.stop();dailyVoice.stop();try{if(copy)notifyLocal('Ditado iniciado. Fale em português e faça uma pausa para concluir.');const r=await nativeTools.dictate();if(copy){if(r.status==='ok'&&r.text){clipboard.writeText(r.text);notifyLocal('Ditado copiado. Pressione Ctrl + V no campo desejado.');}else if(r.status!=='cancelled')notifyLocal(r.status==='no_recognizer'?'Instale um reconhecedor de fala pt-BR compatível com System.Speech.':'Não consegui reconhecer a fala.');}return r;}finally{dictationBusy=false;}}
handle('core:snapshot',async()=>({state:await core.snapshot(),dictationShortcut}));
handle('core:change',async(op,p)=>{const r=await core.change(op,p);if(op==='desktopWidget')await showWidgets(r.state.desktopWidget);sendCore(r.state);return r;});
async function openLocalDialog(options){modalDepth++;try{return await dialog.showOpenDialog(win,options);}finally{modalDepth--;}}
handle('memory:export',async()=>{const selected=await openLocalDialog({title:'Escolha a pasta para exportar memórias do NEXO',properties:['openDirectory','createDirectory']});if(selected.canceled)return null;const fs=require('node:fs/promises'),files=markdownFiles((await core.snapshot()).memory);const folder=await fs.mkdtemp(path.join(selected.filePaths[0],'NEXO-Memorias-'));try{for(const f of files)await fs.writeFile(path.join(folder,f.name),f.content,{encoding:'utf8',flag:'wx'});}catch(e){throw Error('Exportação incompleta. Confira a pasta criada.');}return {count:files.length-1,folder};});
handle('native:volume',(op,n=0)=>nativeTools.volume(op,n));
let batteryCache=null,batteryAt=0;async function battery(){if(batteryCache&&Date.now()-batteryAt<60000)return batteryCache;const r=await nativeTools.battery();batteryCache={...r,onBattery:powerMonitor.isOnBatteryPower()};batteryAt=Date.now();return batteryCache;}
handle('native:battery',battery);
handle('native:dictate',()=>startDictation(false));handle('native:dictate-stop',()=>nativeTools.stop());handle('native:copy',s=>{clipboard.writeText(checkText(s,5000));return true;});
const voicePanelActive=()=>!!(win&&!win.isDestroyed()&&win.isVisible()&&presence?.snapshot().expanded&&presence.snapshot().presentation!=='daily');
handle('voice:status',()=>({shortcut:voiceShortcut,piperReady:!!piperPaths(process.env.LOCALAPPDATA)}));
handle('voice:listen',async()=>{if(!voicePanelActive())throw Error('Abra o painel para usar comandos por voz.');if(dictationBusy||voiceCapture)throw Error('Já existe uma sessão de reconhecimento em andamento.');voiceCapture=true;try{return await startDictation(false);}finally{voiceCapture=false;}});
handle('voice:cancel',()=>{if(voiceCapture)nativeTools.stop();assistantVoice.stop();});
handle('voice:speak',text=>{if(!voicePanelActive()||dictationBusy)return {status:'cancelled'};return assistantVoice.speak(checkText(text,400),{mode:'local',stage:'assistant-local'});});
handle('voice:stop',()=>assistantVoice.stop());
handle('media:lyrics',async()=>{const selected=await openLocalDialog({title:'Escolha uma letra LRC que você tem direito de usar',properties:['openFile'],filters:[{name:'Letras sincronizadas',extensions:['lrc']}]});if(selected.canceled)return null;const fs=require('node:fs/promises'),file=selected.filePaths[0];const info=await fs.stat(file);if(!info.isFile()||info.size>200000)throw Error('Arquivo LRC inválido ou muito grande.');return parseLrc(await fs.readFile(file,'utf8'));});
function widgetTrust(e){if(!widgetWin||widgetWin.isDestroyed()||e.sender!==widgetWin.webContents||e.senderFrame!==widgetWin.webContents.mainFrame)throw Error('Origem inválida.');}
ipcMain.handle('widget:snapshot',async e=>{widgetTrust(e);const s=await core.snapshot();return widgetState(s);});ipcMain.handle('widget:battery',e=>{widgetTrust(e);return battery();});ipcMain.handle('widget:weather',e=>{widgetTrust(e);return daily.weather(widgetCity);});ipcMain.handle('widget:tasks',async e=>{widgetTrust(e);return (await serial(()=>read('tasks'))).filter(t=>!t.done).length;});ipcMain.handle('widget:pc',e=>{widgetTrust(e);const total=os.totalmem();return {ram:Math.round(100*(1-os.freemem()/total))};});

if(!app.requestSingleInstanceLock()){app.quit();}else{app.on('second-instance',()=>{if(presence)presence.open();});app.whenReady().then(create).catch(e=>{console.error('Falha ao iniciar NEXO:',e.message);app.quit();});app.on('will-quit',()=>{clearInterval(coreTimer);nativeTools.stop();if(dictationShortcut)globalShortcut.unregister('Control+Alt+D');if(voiceShortcut)globalShortcut.unregister('Control+Alt+V');cancelDailyResize();dailyVoice.stop();assistantVoice.stop();foregroundMonitor.stop();presence?.dispose();});app.on('window-all-closed',()=>app.quit());}
