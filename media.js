'use strict';
// Fixed Windows media bridge. Never execute user text as PowerShell or as code.
const {execFile}=require('node:child_process');
const path=require('node:path');
const ACTIONS=Object.freeze(['status','play','pause','next','previous','toggle']);
const STATES=Object.freeze(['Closed','Opened','Changing','Stopped','Playing','Paused','Unknown']);
const BRIDGE=String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
function Write-Result($Value) {
    [Console]::Out.WriteLine(($Value | ConvertTo-Json -Compress -Depth 5))
}
function Is-Spotify([string]$Id) {
    return $Id -match '^(?:Spotify(?:\.exe)?|SpotifyAB\.SpotifyMusic_[a-z0-9]+![a-z0-9._-]+)$' -or $Id -match '[\\/]Spotify\.exe$'
}
function Await-Operation($Operation, [type]$ResultType) {
    $task = $script:asTask.MakeGenericMethod($ResultType).Invoke($null, @($Operation))
    if (-not $task.Wait(3500)) { throw 'Windows media operation timed out.' }
    return $task.Result
}
try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
    $propertiesType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime]
    $script:asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq ('IAsyncOperation' + [char]96 + '1')
    } | Select-Object -First 1
    if ($null -eq $script:asTask) { throw 'WinRT async bridge unavailable.' }
    $manager = Await-Operation ($managerType::RequestAsync()) $managerType
    $sessions = @($manager.GetSessions() | Where-Object { Is-Spotify $_.SourceAppUserModelId })
    if ($sessions.Count -eq 0) { Write-Result @{connected=$false; reason='not_found'}; return }
    # Never fall back to Chrome, YouTube or another application.
    $session = $manager.GetCurrentSession()
    if ($null -eq $session -or -not (Is-Spotify $session.SourceAppUserModelId)) {
        $playing = @($sessions | Where-Object { [string]$_.GetPlaybackInfo().PlaybackStatus -eq 'Playing' })
        if ($playing.Count -eq 1) { $session = $playing[0] }
        elseif ($sessions.Count -eq 1) { $session = $sessions[0] }
        else { Write-Result @{connected=$false; reason='ambiguous'}; return }
    }
    $accepted = $null
    if ($Action -ne 'status') {
        try {
            switch ($Action) {
                'play' { $accepted = Await-Operation ($session.TryPlayAsync()) ([bool]) }
                'pause' { $accepted = Await-Operation ($session.TryPauseAsync()) ([bool]) }
                'next' { $accepted = Await-Operation ($session.TrySkipNextAsync()) ([bool]) }
                'previous' { $accepted = Await-Operation ($session.TrySkipPreviousAsync()) ([bool]) }
                'toggle' { $accepted = Await-Operation ($session.TryTogglePlayPauseAsync()) ([bool]) }
                default { throw 'Invalid action' }
            }
        } catch {
            # The command may have reached Windows even if its response timed out.
            # Do not retry a transport operation automatically.
            Write-Result @{connected=$true; reason='action_uncertain'; accepted=$null; status='Unknown'; title=''; artist=''; album=''; controls=@{}}
            return
        }
        Start-Sleep -Milliseconds 250
    }
    $title=''; $artist=''; $album=''; $status='Unknown'; $controls=@{}
    try {
        $info = $session.GetPlaybackInfo()
        $status = [string]$info.PlaybackStatus
        $c = $info.Controls
        $controls = @{play=[bool]$c.IsPlayEnabled; pause=[bool]$c.IsPauseEnabled; next=[bool]$c.IsNextEnabled; previous=[bool]$c.IsPreviousEnabled; toggle=[bool]$c.IsPlayPauseToggleEnabled}
    } catch {}
    try {
        $props = Await-Operation ($session.TryGetMediaPropertiesAsync()) $propertiesType
        $title=[string]$props.Title; $artist=[string]$props.Artist; $album=[string]$props.AlbumTitle
    } catch {}
    Write-Result @{connected=$true; accepted=$accepted; status=$status; title=$title; artist=$artist; album=$album; controls=$controls}
} catch {
    Write-Result @{connected=$false; reason='unavailable'}
}
`;
function actionScript(action){
  if(!ACTIONS.includes(action))throw Error('Controle de mídia não permitido.');
  return `$Action = '${action}'\n`+BRIDGE;
}
function cleanString(v,max=240){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';}
function normalizeResult(raw,action){
  if(!raw||typeof raw!=='object'||typeof raw.connected!=='boolean')throw Error('Resposta inválida do controle de mídia.');
  if(!raw.connected){const reason=['not_found','ambiguous','unavailable'].includes(raw.reason)?raw.reason:'unavailable';return {connected:false,reason};}
  const accepted=typeof raw.accepted==='boolean'?raw.accepted:null;
  return {connected:true,accepted,reason:raw.reason==='action_uncertain'||(action!=='status'&&accepted===null)?'action_uncertain':null,status:STATES.includes(raw.status)?raw.status:'Unknown',title:cleanString(raw.title),artist:cleanString(raw.artist),album:cleanString(raw.album),controls:Object.fromEntries(ACTIONS.filter(a=>a!=='status').map(a=>[a,raw.controls?.[a]===true]))};
}
function runBridge(action,runner=execFile,platform=process.platform){
  const source=actionScript(action);
  if(platform!=='win32')return Promise.reject(Error('Controle local do Spotify disponível apenas no Windows.'));
  const exe=path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const encoded=Buffer.from(source,'utf16le').toString('base64');
  return new Promise((resolve,reject)=>{
    runner(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded],{windowsHide:true,timeout:14000,maxBuffer:65536,encoding:'utf8',shell:false},(err,stdout)=>{
      if(err)return reject(Error('Não consegui consultar o controle de mídia do Windows. Nenhum comando será repetido automaticamente.'));
      try{resolve(normalizeResult(JSON.parse(String(stdout).replace(/^\uFEFF/,'').trim()),action));}catch{reject(Error('O Windows não retornou uma resposta de mídia válida.'))}
    });
  });
}
function searchUrl(query){
  if(typeof query!=='string'||!query.trim()||query.trim().length>120||/[\u0000-\u001f\u007f]/.test(query))throw Error('Digite o nome da música ou do artista (até 120 caracteres).');
  let encoded;try{encoded=encodeURIComponent(query.trim());}catch{throw Error('Texto de pesquisa inválido.');}
  return 'https://open.spotify.com/search/'+encoded;
}
function createMediaController({bridge=runBridge,openExternal,now=Date.now}={}){
  let busy=false,lastStart=-Infinity;
  return {
    async control(action){
      if(!ACTIONS.includes(action))throw Error('Controle de mídia não permitido.');
      if(busy)throw Error('Aguarde o comando de mídia atual terminar.');
      if(now()-lastStart<500)throw Error('Aguarde um instante antes de outro controle de mídia.');
      busy=true;lastStart=now();try{return await bridge(action);}finally{busy=false;}
    },
    async open(){
      try{await openExternal('spotify:');return {destination:'app'};}
      catch{await openExternal('https://open.spotify.com/');return {destination:'web'};}
    },
    async search(query){await openExternal(searchUrl(query));return {destination:'search'};}
  };
}
module.exports={ACTIONS,actionScript,normalizeResult,runBridge,searchUrl,createMediaController};
