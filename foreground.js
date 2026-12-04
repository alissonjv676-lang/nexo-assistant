'use strict';
// The helper reports only a category and the active window rectangle. No titles,
// application names, keyboard input, screenshots, or network requests.
const {spawn}=require('node:child_process');
const path=require('node:path');
const UNKNOWN=Object.freeze({kind:'unknown'});
const SCRIPT=String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class NexoForeground {
 [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern IntPtr GetShellWindow();
 [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint flags);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
 [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attr, out Rect r, int size);
 public static string Sample(uint ownPid) {
   IntPtr h = GetForegroundWindow();
   if(h == IntPtr.Zero || IsIconic(h)) return "{\"kind\":\"unknown\"}";
   IntPtr root = GetAncestor(h, 2); if(root != IntPtr.Zero) h = root;
   uint pid; GetWindowThreadProcessId(h, out pid);
   if(pid == ownPid) return "{\"kind\":\"self\"}";
   IntPtr shell = GetShellWindow(); uint shellPid=0;
   if(shell != IntPtr.Zero) GetWindowThreadProcessId(shell, out shellPid);
   if(h == shell) return "{\"kind\":\"desktop\"}";
   if(shellPid != 0 && pid == shellPid) {
     StringBuilder cls=new StringBuilder(128); GetClassName(h,cls,cls.Capacity);
     string c=cls.ToString();
     if(c=="Progman" || c=="WorkerW") return "{\"kind\":\"desktop\"}";
     if(c=="Shell_TrayWnd" || c=="Shell_SecondaryTrayWnd") return "{\"kind\":\"unknown\"}";
   }
   try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch {}
   Rect r; bool ok=false;
   try { ok=DwmGetWindowAttribute(h,9,out r,Marshal.SizeOf(typeof(Rect)))==0; } catch {r=new Rect();}
   if(!ok) {
     if(!GetWindowRect(h,out r)) return "{\"kind\":\"app\"}";
   }
   if(r.Right<=r.Left || r.Bottom<=r.Top) return "{\"kind\":\"app\"}";
   return String.Format(System.Globalization.CultureInfo.InvariantCulture,"{{\"kind\":\"app\",\"bounds\":{{\"x\":{0},\"y\":{1},\"width\":{2},\"height\":{3}}}}}",r.Left,r.Top,r.Right-r.Left,r.Bottom-r.Top);
 }
}
'@
$parent = [System.Diagnostics.Process]::GetProcessById($ownPid)
$lastSample = ''; $lastEmit = [DateTime]::MinValue
while (-not $parent.HasExited) {
  $sample = [NexoForeground]::Sample([uint32]$ownPid)
  $stamp = [DateTime]::UtcNow
  if ($sample -ne $lastSample -or ($stamp - $lastEmit).TotalMilliseconds -ge 850) {
    [Console]::WriteLine($sample)
    $lastSample = $sample; $lastEmit = $stamp
  }
  Start-Sleep -Milliseconds 140
}
`;
const HEARTBEAT_MS=2600, STARTUP_MS=15000;
const validBounds=b=>b&&['x','y','width','height'].every(k=>Number.isSafeInteger(b[k]))&&b.width>0&&b.height>0;
function parseSample(line){
  try{
    const v=JSON.parse(line);
    if(!v||typeof v!=='object')return UNKNOWN;
    if(['desktop','self','unknown'].includes(v.kind))return {kind:v.kind};
    if(v.kind==='app'){
      if(v.bounds===undefined)return {kind:'app'};
      if(validBounds(v.bounds)){const {x,y,width,height}=v.bounds;return {kind:'app',bounds:{x,y,width,height}};}
    }
  }catch{}return UNKNOWN;
}
function createForegroundMonitor({platform=process.platform,launch=spawn,now=Date.now,convert=b=>b,pid=process.pid,onChange=()=>{}}={}){
  let child=null,latest=UNKNOWN,lastAt=-Infinity,startedAt=-Infinity,buffer='',stopped=false,started=false,failed=false,failures=0,nextRetry=0;
  const changed=v=>{const different=JSON.stringify(v)!==JSON.stringify(latest);latest=v;if(different)try{onChange(v);}catch{}};
  function invalidate(){latest=UNKNOWN;lastAt=-Infinity;}
  function failure(c){
    if(stopped||c!==child)return;
    child=null;failed=true;invalidate();buffer='';
    // Never spawn in a tight loop if PowerShell is blocked or crashes.
    nextRetry=now()+Math.min(30000,2000*2**Math.min(failures++,4));
    if(c)try{c.kill();}catch{}
  }
  function launchHelper(){
    if(platform!=='win32'||child||stopped||now()<nextRetry)return;
    failed=false;startedAt=now();invalidate();buffer='';
    try{
      const exe=path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
      const script='$ownPid = '+Number(pid)+'\n'+SCRIPT;
      const c=launch(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:['ignore','pipe','ignore'],shell:false});
      child=c;
      c.stdout.setEncoding('utf8');c.stdout.on('data',chunk=>{
        if(stopped||child!==c)return;
        buffer+=chunk;if(buffer.length>16384){buffer='';return;}
        let i;while((i=buffer.indexOf('\n'))>=0){
          const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);
          // Unknown is a legitimate fresh observation, not permission to keep a stale desktop.
          let decoded;try{decoded=JSON.parse(line);}catch{continue;}
          if(!decoded||!['desktop','self','unknown','app'].includes(decoded.kind))continue;
          const v=parseSample(line);lastAt=now();failed=false;failures=0;changed(v);
        }
      });
      c.on('error',()=>failure(c));c.on('exit',()=>failure(c));
    }catch{failure(child);}
  }
  function start(){if(stopped||started)return;started=true;launchHelper();}
  function maintain(){
    if(!started||stopped||platform!=='win32')return;
    if(child&&((lastAt===-Infinity&&now()-startedAt>STARTUP_MS)||(lastAt!==-Infinity&&now()-lastAt>HEARTBEAT_MS)))failure(child);
    if(!child)launchHelper();
  }
  function sample(){
    maintain();if(!child||failed||now()-lastAt>HEARTBEAT_MS)return UNKNOWN;
    if(latest.kind!=='app'||!latest.bounds)return latest;
    try{const b=convert(latest.bounds);return validBounds(b)?{kind:'app',bounds:b}:{kind:'app'};}catch{return {kind:'app'};}
  }
  function status(){if(platform!=='win32'||stopped)return 'unavailable';if(failed)return 'retrying';if(lastAt===-Infinity)return 'starting';if(now()-lastAt>HEARTBEAT_MS)return 'stale';return 'ready';}
  function stop(){stopped=true;const c=child;child=null;invalidate();if(c)try{c.kill();}catch{}}
  return {start,sample,stop,status,unavailable:()=>['retrying','stale','unavailable'].includes(status())};
}
module.exports={parseSample,createForegroundMonitor,SCRIPT,HEARTBEAT_MS,STARTUP_MS};
