'use strict';
const {MODES,validMode,compactBounds,cornerBounds,chooseCorner,createPolicy,POLL_MS}=require('./presence');
// Native Electron integration. No global keyboard hook, screen capture, window titles or process enumeration.
const ICON_DATA='data:image/png;base64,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';
function createDesktopPresence({win,screen,powerMonitor,globalShortcut,Tray,Menu,nativeImage,app,resize,initialMode,saveMode,onState,foreground=()=>({kind:'unknown'}),foregroundUnavailable=()=>false,foregroundStatus=()=>foregroundUnavailable()?'retrying':'ready',keepOpen=()=>false,now=Date.now}){
  const policy=createPolicy();
  let mode=validMode(initialMode)?initialMode:'smart',expanded=false,manualHidden=false,locked=false,placement='top',presentation='panel';
  let tray=null,shortcut='',revision=0,timer=null,blurTimer=null,started=false,disposed=false,warning='',monitorStatus='starting',foregroundKind='unknown',openedAt=-Infinity;
  let lastTopmost=null,lastSkipTaskbar=null;
  const alive=()=>!disposed&&!win.isDestroyed();
  const recoverable=()=>!!(shortcut||tray);
  function snapshot(){return {revision,mode,expanded,placement,presentation,visible:alive()&&win.isVisible(),manualHidden,shortcut,trayAvailable:!!tray,canHide:recoverable(),warning,monitorStatus,foregroundKind};}
  function emit(){revision++;const state=snapshot();if(alive())onState(state);return state;}
  const area=()=>screen.getDisplayMatching(win.getBounds()).workArea;
  function windowStyle(topmost,skipTaskbar){
    // Secondary protection: a compact automatic island is an ordinary window,
    // never an always-on-top window over Chrome tabs, even if detection fails.
    if(lastTopmost!==topmost){win.setAlwaysOnTop(topmost);lastTopmost=topmost;}
    if(lastSkipTaskbar!==skipTaskbar){win.setSkipTaskbar?.(skipTaskbar);lastSkipTaskbar=skipTaskbar;}
  }
  function setPlacement(next){
    if(!alive())return;
    const before=placement,visible=win.isVisible();
    windowStyle(next!=='hidden'&&mode==='always',recoverable());
    if(next==='hidden'){
      if(visible)win.hide();
      placement='hidden';if(before!=='hidden'||visible)emit();
      return;
    }
    const corner=next==='left'||next==='right';
    const bounds=corner?cornerBounds(area(),next):compactBounds(area());
    const old=win.getBounds();
    const changed=before!==next||Object.keys(bounds).some(k=>bounds[k]!==old[k]);
    if(corner&&(changed||!visible))win.setIgnoreMouseEvents(true);
    if(changed)win.setBounds(bounds);
    placement=next;
    if(!corner&&(changed||!visible))win.setIgnoreMouseEvents(false);
    if(!visible||win.isMinimized?.()){win.showInactive();emit();}
    else if(changed)emit();
  }
  function readForeground(){
    let fg;try{fg=foreground()||{kind:'unknown'};}catch{fg={kind:'unknown'};}
    let health;try{health=foregroundStatus();}catch{health='retrying';}
    const nextKind=['app','desktop','self','unknown'].includes(fg.kind)?fg.kind:'unknown';
    if(health!=='ready'){fg={kind:'unknown'};}
    const kind=health==='ready'?nextKind:'unknown';
    const changed=monitorStatus!==health||foregroundKind!==kind;
    monitorStatus=health;foregroundKind=kind;
    return {fg,changed};
  }
  function tick(){
    if(!alive()||!started)return;
    if(locked||manualHidden){setPlacement('hidden');return;}
    try{
      const {fg,changed}=readForeground();
      if(expanded){
        // Backup for a missed blur event. Never override a deliberate Daily or modal.
        if(presentation!=='daily'&&!keepOpen()&&!win.isFocused()&&now()-openedAt>=600&&fg.kind!=='self')return collapse(true);
        if(changed)emit();return;
      }
      const next=policy.decide({now:now(),mode,placement,expanded,focused:false,locked,manualHidden,cursor:mode==='discreet'?screen.getCursorScreenPoint():null,workArea:area(),foreground:fg});
      const rev=revision;setPlacement(next);
      if(changed&&rev===revision&&win.isVisible())emit();
    }catch{if(recoverable())try{setPlacement('hidden');}catch{}}
  }
  function open(kind='panel'){
    if(!alive()||locked)return snapshot();
    clearTimeout(blurTimer);manualHidden=false;expanded=true;openedAt=now();policy.reset();
    presentation=kind==='daily'?'daily':'panel';placement='top';resize(true,presentation);windowStyle(true,false);win.setIgnoreMouseEvents(false);win.show();win.focus();return emit();
  }
  function collapse(hideForWork=false){
    if(!alive())return snapshot();
    clearTimeout(blurTimer);expanded=false;presentation='panel';policy.reset();
    // Hide before blurring an automatic panel, rather than briefly pinning it over the new app.
    if(locked||manualHidden||mode!=='always')setPlacement('hidden');
    if(win.isFocused())win.blur();
    if(!locked&&!manualHidden){
      if(mode==='always')setPlacement('top');
      else if(!hideForWork&&readForeground().fg.kind==='desktop')setPlacement('top');
      else tick();
    }
    return emit();
  }
  function openScheduledDaily(){
    if(!alive()||locked||manualHidden||expanded||readForeground().fg.kind!=='desktop')return false;
    open('daily');return true;
  }
  function setExpanded(value){if(typeof value!=='boolean')throw Error('Estado da janela inválido.');return value?open():collapse(false);}
  function toggle(){return expanded?collapse(true):open();}
  function hideManually(){if(!recoverable())return snapshot();manualHidden=true;collapse(true);return emit();}
  function rebuildTray(){if(!tray)return;try{
    tray.setContextMenu(Menu.buildFromTemplate([
      {label:'Abrir NEXO'+(shortcut?'  ('+shortcut+')':''),click:open},
      {label:'Rotina diária',click:()=>open('daily')},
      {label:'Recolher painel',click:()=>collapse(false)},
      {label:'Ocultar até chamar',click:hideManually},
      {type:'separator'},
      ...Object.entries(MODES).map(([key,label])=>({label,type:'radio',checked:key===mode,click:()=>changeMode(key).catch(()=>{})})),
      {type:'separator'},{label:'Sair do NEXO',click:()=>app.quit()}
    ]));
    tray.setToolTip('NEXO · '+MODES[mode]);
  }catch{/* A registered shortcut remains an independent recovery path. */}}
  async function changeMode(value){
    if(!validMode(value))throw Error('Modo de presença inválido.');
    if(value!=='always'&&!recoverable())throw Error('Atalho e bandeja indisponíveis. Mantenha o NEXO visível.');
    await saveMode(value);if(!alive())return snapshot();mode=value;manualHidden=false;policy.reset(now(),3000);rebuildTray();if(!expanded){if(mode==='always')setPlacement('top');tick();}return emit();
  }
  function onBlur(){clearTimeout(blurTimer);blurTimer=setTimeout(()=>{if(alive()&&expanded&&presentation!=='daily'&&!win.isFocused()&&!keepOpen())collapse(true);},100);}
  function onLock(){locked=true;if(expanded)collapse(true);else setPlacement('hidden');}
  function onUnlock(){locked=false;policy.reset(now(),0);tick();}
  function start(){
    if(started||!alive())return snapshot();
    started=true;
    for(const candidate of ['Ctrl+Alt+N','Ctrl+Alt+Shift+N']){
      try{if(globalShortcut.register(candidate,toggle)){shortcut=candidate;break;}}catch{}
    }
    try{const icon=nativeImage.createFromDataURL(ICON_DATA);if(icon.isEmpty())throw Error('Ícone vazio');tray=new Tray(icon);tray.on('click',open);tray.on('double-click',open);rebuildTray();}catch{if(tray)try{tray.destroy();}catch{}tray=null;}
    if(!recoverable()){mode='always';warning='Atalho e ícone da bandeja indisponíveis. Ocultação automática desativada para não perder acesso ao NEXO.';}
    else if(!shortcut)warning='Atalho ocupado. Abra o NEXO pelo ícone do NEXO na bandeja do Windows.';
    win.on('blur',onBlur);powerMonitor.on('lock-screen',onLock);powerMonitor.on('unlock-screen',onUnlock);
    try{locked=powerMonitor.getSystemIdleState(1)==='locked';}catch{}
    resize(false);policy.reset();if(!locked&&(mode==='always'||readForeground().fg.kind==='desktop'))setPlacement('top');else setPlacement('hidden');tick();timer=setInterval(tick,POLL_MS);return emit();
  }
  function dispose(){disposed=true;clearInterval(timer);clearTimeout(blurTimer);win.removeListener('blur',onBlur);powerMonitor.removeListener('lock-screen',onLock);powerMonitor.removeListener('unlock-screen',onUnlock);if(shortcut)try{globalShortcut.unregister(shortcut);}catch{}if(tray)try{tray.destroy();}catch{}tray=null;}
  return {start,dispose,tick,snapshot,open,openDaily:()=>open('daily'),openScheduledDaily,toggle,setExpanded,changeMode,hideManually};
}
module.exports={createDesktopPresence};
