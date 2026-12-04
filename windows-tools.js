'use strict';
const {execFile}=require('node:child_process');const path=require('node:path');const {voskPaths,voskInvocation}=require('./vosk-bridge');
const VOLUME=String.raw`
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("A95664D2-9614-4F35-A746-DE8DB63617E6")] interface IEnum { void EnumAudioEndpoints(int a,int b,out IntPtr c); void GetDefaultAudioEndpoint(int a,int b,out IDevice c); }
[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("D666063F-1587-4E43-81F1-B948E807363F")] interface IDevice { void Activate(ref Guid iid,int ctx,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)]out object o); }
[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("5CDF2C82-841E-4546-9722-0CF74078229A")] interface IVol { void RegisterControlChangeNotify(IntPtr a); void UnregisterControlChangeNotify(IntPtr a); void GetChannelCount(out uint a); void SetMasterVolumeLevel(float a,ref Guid b); void SetMasterVolumeLevelScalar(float a,ref Guid b); void GetMasterVolumeLevel(out float a); void GetMasterVolumeLevelScalar(out float a); void SetChannelVolumeLevel(uint a,float b,ref Guid c); void SetChannelVolumeLevelScalar(uint a,float b,ref Guid c); void GetChannelVolumeLevel(uint a,out float b); void GetChannelVolumeLevelScalar(uint a,out float b); void SetMute([MarshalAs(UnmanagedType.Bool)]bool a,ref Guid b); void GetMute([MarshalAs(UnmanagedType.Bool)]out bool a); }
public static class NexoAudio { public static int[] Run(string op,int n){ IDevice d; object o; Guid g=typeof(IVol).GUID; Guid e=Guid.Empty; var en=(IEnum)new Enumerator(); en.GetDefaultAudioEndpoint(0,1,out d); d.Activate(ref g,23,IntPtr.Zero,out o); var v=(IVol)o; float f; bool m; v.GetMasterVolumeLevelScalar(out f); v.GetMute(out m); if(op=="set")v.SetMasterVolumeLevelScalar(n/100f,ref e); if(op=="delta")v.SetMasterVolumeLevelScalar(Math.Max(0,Math.Min(1,f+n/100f)),ref e); if(op=="mute")v.SetMute(true,ref e); if(op=="unmute")v.SetMute(false,ref e); v.GetMasterVolumeLevelScalar(out f); v.GetMute(out m); return new int[]{(int)Math.Round(f*100),m?1:0}; } }
'@
$r=[NexoAudio]::Run($Op,$Level); @{volume=$r[0];muted=($r[1] -eq 1)} | ConvertTo-Json -Compress
`;
const BATTERY=String.raw`$ErrorActionPreference='Stop'; $b=@(Get-CimInstance -ClassName Win32_Battery); if($b.Count -eq 0){@{available=$false}|ConvertTo-Json -Compress;return}; $v=$b[0]; @{available=$true;percent=$v.EstimatedChargeRemaining;status=$v.BatteryStatus}|ConvertTo-Json -Compress`;
const RECOGNIZER_CHECK=String.raw`
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
try { Add-Type -AssemblyName System.Speech; $r=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()|Where-Object {$_.Culture.Name -eq 'pt-BR'}|Select-Object -First 1; if($r){@{status='ready'}|ConvertTo-Json -Compress}else{@{status='no_recognizer'}|ConvertTo-Json -Compress} }catch{@{status='unavailable'}|ConvertTo-Json -Compress}
`;
const DICTATION=String.raw`
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
try { Add-Type -AssemblyName System.Speech; $r=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()|Where-Object {$_.Culture.Name -eq 'pt-BR'}|Select-Object -First 1; if(!$r){@{status='no_recognizer'}|ConvertTo-Json -Compress;return}; $e=New-Object System.Speech.Recognition.SpeechRecognitionEngine($r); $e.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar)); $e.SetInputToDefaultAudioDevice(); $e.InitialSilenceTimeout=[TimeSpan]::FromSeconds(7); $e.EndSilenceTimeout=[TimeSpan]::FromSeconds(1.5); $result=$e.Recognize([TimeSpan]::FromSeconds(20)); if($null -eq $result){@{status='empty'}|ConvertTo-Json -Compress}else{@{status='ok';text=$result.Text;confidence=[double]$result.Confidence}|ConvertTo-Json -Compress} }catch{@{status='unavailable'}|ConvertTo-Json -Compress}finally{if($e){$e.Dispose()}}
`;
function volumeScript(op,n=0){if(!['get','set','delta','mute','unmute'].includes(op)||!Number.isInteger(n)||n<-100||n>100||(op==='set'&&n<0))throw Error('Volume inválido.');return `$Op='${op}'; $Level=${n}\n`+VOLUME;}
function createWindowsTools({runner=execFile,platform=process.platform,findVosk=()=>voskPaths(process.env.LOCALAPPDATA)}={}){
  let recognition=null;
  function runProcess(exe,args,timeout,onChild){
    if(platform!=='win32')return Promise.reject(Error('Recurso disponível apenas no Windows.'));
    return new Promise((resolve,reject)=>{
      const child=runner(exe,args,{shell:false,windowsHide:true,timeout,maxBuffer:65536,encoding:'utf8'},(e,out)=>{
        if(e)return reject(Error('Recurso nativo indisponível ou cancelado.'));
        try{resolve(JSON.parse(String(out).replace(/^\uFEFF/,'').trim()));}catch{reject(Error('Resposta do Windows inválida.'));}
      });
      onChild?.(child);
    });
  }
  function run(script,timeout=10000,onChild){return runProcess(path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],timeout,onChild);}
  function runVosk(paths,mode,onChild){const v=voskInvocation(paths,mode);return runProcess(v.exe,v.args,v.timeout,onChild);}
  function normalized(r){
    const status=['ok','empty','no_recognizer','unavailable','microphone_unavailable','missing_packages','model_error'].includes(r?.status)?r.status:'unavailable';
    const text=status==='ok'&&typeof r.text==='string'?r.text.slice(0,5000):'';
    const confidence=status==='ok'&&Number.isFinite(r.confidence)&&r.confidence>=0&&r.confidence<=1?r.confidence:undefined;
    return {status,text,...(confidence===undefined?{}:{confidence})};
  }
  return {
    async volume(op,n){const r=await run(volumeScript(op,n));if(!Number.isInteger(r.volume)||r.volume<0||r.volume>100||typeof r.muted!=='boolean')throw Error('Volume indisponível.');return r;},
    async battery(){const r=await run(BATTERY);return {available:r.available===true,percent:Number.isInteger(r.percent)&&r.percent>=0&&r.percent<=100?r.percent:null,status:r.status};},
    recognitionInstalled:()=>platform==='win32'&&!!findVosk(),
    async recognitionStatus(){
      if(platform!=='win32')return {engine:'none',status:'unavailable'};
      if(recognition)return {engine:'none',status:'busy'};
      const paths=findVosk();
      try{
        const r=paths?await runVosk(paths,'check'):await run(RECOGNIZER_CHECK);
        const status=['ready','no_recognizer','unavailable','microphone_unavailable','missing_packages','model_error'].includes(r?.status)?r.status:'unavailable';
        return {engine:paths?'vosk':'windows',status};
      }catch{return {engine:paths?'vosk':'windows',status:'unavailable'};}
    },
    async dictate(){
      if(recognition)throw Error('Ditado já em andamento.');
      const job={cancelled:false};recognition=job;
      try{
        const paths=findVosk();
        const onChild=c=>{job.child=c;if(job.cancelled)try{c?.kill();}catch{}};
        const r=paths?await runVosk(paths,'listen',onChild):await run(DICTATION,30000,onChild);
        if(job.cancelled)return {status:'cancelled',text:''};
        return normalized(r);
      }catch(e){if(job.cancelled)return {status:'cancelled',text:''};throw e;}
      finally{if(recognition===job)recognition=null;}
    },
    stop(){if(!recognition)return;recognition.cancelled=true;try{recognition.child?.kill();}catch{}}
  };
}
module.exports={createWindowsTools,volumeScript,BATTERY,DICTATION,RECOGNIZER_CHECK};
