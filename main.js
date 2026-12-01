const {app,BrowserWindow,ipcMain,screen,Notification,safeStorage,shell,session,powerMonitor,globalShortcut,Tray,Menu,nativeImage}=require('electron');
const path=require('node:path');const os=require('node:os');const {MODELS,validModel,ask}=require('./ai');const {createStore}=require('./storage');const {gazeVector}=require('./robot');const {createMediaController}=require('./media');const {createDesktopPresence}=require('./desktop-presence');
const {createDailyService}=require('./daily');
const {createForegroundMonitor}=require('./foreground');
const foregroundMonitor=createForegroundMonitor({convert:b=>screen.screenToDipRect(null,b)});
const {dailyBounds,interpolateBounds,validScene}=require('./daily-layout');
const {createDailyVoice}=require('./daily-voice');
const dailyVoice=createDailyVoice({getGeminiKey:async()=>{const s=await serial(settings);if(!s.keys.gemini||!safeStorage.isEncryptionAvailable())return null;try{return safeStorage.decryptString(Buffer.from(s.keys.gemini,'base64'));}catch{return null;}}});
let currentDailyScene='';
const daily=createDailyService({openExternal:url=>shell.openExternal(url),backupEnabled:true});
const media=createMediaController({openExternal:url=>shell.openExternal(url)});
let win,presence;let storeQueue=Promise.resolve();let aiBusy=false;
const sites=Object.freeze({'google ads':'https://ads.google.com/','google analytics':'https://analytics.google.com/','youtube':'https://www.youtube.com/','chatgpt':'https://chatgpt.com/','claude':'https://claude.ai/','spotify':'https://open.spotify.com/','google':'https://www.google.com/','github':'https://github.com/'});
let dailyResizeTimer=null,dailyResizeResolve=null;
function cancelDailyResize(){if(dailyResizeTimer!==null)clearInterval(dailyResizeTimer);dailyResizeTimer=null;const resolve=dailyResizeResolve;dailyResizeResolve=null;if(resolve)resolve(false);}
function resize(expanded,presentation='panel'){cancelDailyResize();const {x,y,width,height}=screen.getDisplayMatching(win.getBounds()).workArea;const full=expanded&&presentation!=='daily';const w=Math.min(width-12,full?940:320);const h=Math.min(height-8,full?620:60);win.setBounds({x:Math.round(x+(width-w)/2),y,width:w,height:h});}
const dailyActive=()=>!!presence&&!!win&&!win.isDestroyed()&&presence.snapshot().expanded&&presence.snapshot().presentation==='daily'&&win.isVisible();
function animateDaily(scene,reducedMotion){if(!validScene(scene)||typeof reducedMotion!=='boolean')throw Error('Etapa inválida.');if(!dailyActive())return false;currentDailyScene=scene;cancelDailyResize();const from=win.getBounds(),target=dailyBounds(screen.getDisplayMatching(from).workArea,scene);if(reducedMotion||Object.keys(target).every(k=>target[k]===from[k])){win.setBounds(target);return true;}return new Promise(resolve=>{dailyResizeResolve=resolve;const start=Date.now();dailyResizeTimer=setInterval(()=>{if(!dailyActive()){cancelDailyResize();return;}const t=Math.min(1,(Date.now()-start)/430);try{win.setBounds(interpolateBounds(from,target,t));}catch{cancelDailyResize();return;}if(t>=1){clearInterval(dailyResizeTimer);dailyResizeTimer=null;dailyResizeResolve=null;resolve(true);}},16);});}
async function create(){
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));session.defaultSession.setPermissionCheckHandler(()=>false);
  let initialMode='smart';try{initialMode=(await serial(()=>read('presence'))).mode;}catch{}
  win=new BrowserWindow({width:320,height:60,show:false,frame:false,transparent:true,resizable:false,alwaysOnTop:true,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
  resize(false);
  presence=createDesktopPresence({win,screen,powerMonitor,globalShortcut,Tray,Menu,nativeImage,app,resize,initialMode,foreground:()=>foregroundMonitor.sample(),foregroundUnavailable:()=>foregroundMonitor.unavailable(),saveMode:mode=>serial(()=>write('presence',{mode})),onState:state=>{if(!state.expanded||state.presentation!=='daily'||!state.visible){cancelDailyResize();currentDailyScene='';dailyVoice.stop();}if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('presence:state',state);}});
  await win.loadFile('index.html');foregroundMonitor.start();presence.start();
}
function trusted(e){if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Origem invalida');}
function handle(name,fn){ipcMain.handle(name,(e,...args)=>{trusted(e);return fn(...args);});}
let store;const recoveryWarnings=new Map();
function getStore(){return store??=createStore(app.getPath('userData'),(name,restored)=>{const warning=(name==='ai-settings'?'Configurações':name==='notes'?'Notas':name==='presence'?'Preferências de presença':'Tarefas')+(restored?' recuperadas do backup.':' danificadas; cópia original preservada em userData.')+(name==='ai-settings'?' Confira os modelos e recadastre as chaves.':'');recoveryWarnings.set(name,warning);console.warn(warning);if(Notification.isSupported())new Notification({title:'NEXO · Recuperação',body:warning}).show();});}
const read=n=>getStore().read(n);const write=(n,data)=>getStore().write(n,data);
function serial(fn){const result=storeQueue.then(fn);storeQueue=result.catch(()=>{});return result;}
function checkText(s,max=2000){if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('Texto inválido.');return s.trim();}
async function settings(){return read('ai-settings');}
function publicSettings(s){return {provider:s.provider,models:s.models,configured:{gemini:!!s.keys.gemini,groq:!!s.keys.groq},secure:safeStorage.isEncryptionAvailable(),warning:recoveryWarnings.get('ai-settings')||''};}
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
handle('daily:voice',(text,mode)=>{if(!dailyActive())return {status:'cancelled'};return dailyVoice.speak(text,{mode,stage:currentDailyScene});});
handle('daily:voice-stop',()=>dailyVoice.stop());
handle('daily:location',city=>daily.location(city));
handle('daily:weather',city=>daily.weather(city));
handle('daily:news',()=>daily.news());
handle('daily:article',url=>daily.openNews(url));
handle('daily:source',key=>daily.source(key));
handle('media:control',action=>media.control(action));
handle('media:open',()=>media.open());
handle('media:search',query=>media.search(query));
handle('ai:settings',()=>serial(async()=>publicSettings(await settings())));
handle('ai:save',data=>serial(async()=>{if(!data||!['local','gemini','groq'].includes(data.provider))throw Error('Provedor inválido.');const s=await settings();for(const p of Object.keys(MODELS)){if(!validModel(data.models?.[p])||(p==='gemini'&&data.models[p].includes('/')))throw Error('Nome de modelo inválido.');s.models[p]=data.models[p];if(data.remove?.[p]===true)delete s.keys[p];const key=data.keys?.[p];if(key!==undefined&&key!==''){if(typeof key!=='string'||key.length>512||/\s/.test(key))throw Error('Chave inválida.');if(!safeStorage.isEncryptionAvailable())throw Error('Proteção de chaves indisponível neste computador.');s.keys[p]=safeStorage.encryptString(key).toString('base64');}}s.provider=data.provider;if(s.provider!=='local'&&!s.keys[s.provider])throw Error('Cadastre uma chave para o provedor escolhido.');await write('ai-settings',s);recoveryWarnings.delete('ai-settings');return publicSettings(s);}));
handle('ai:ask',async(text,history)=>{if(aiBusy)throw Error('Já estou processando uma mensagem.');aiBusy=true;try{const s=await serial(settings);const p=s.provider;if(p==='local'||!Object.hasOwn(MODELS,p)||!s.keys[p])throw Error('Escolha Gemini ou Groq nas configurações.');if(!safeStorage.isEncryptionAvailable())throw Error('Proteção de chaves indisponível.');let key;try{key=safeStorage.decryptString(Buffer.from(s.keys[p],'base64'));}catch{throw Error('Não consegui recuperar a chave. Cadastre novamente.');}return await ask({provider:p,key,model:s.models[p],text:checkText(text),history});}finally{aiBusy=false;}});
if(!app.requestSingleInstanceLock()){app.quit();}else{app.on('second-instance',()=>{if(presence)presence.open();});app.whenReady().then(create).catch(e=>{console.error('Falha ao iniciar NEXO:',e.message);app.quit();});app.on('will-quit',()=>{cancelDailyResize();dailyVoice.stop();foregroundMonitor.stop();presence?.dispose();});app.on('window-all-closed',()=>app.quit());}
