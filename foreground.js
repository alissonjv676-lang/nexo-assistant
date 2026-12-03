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
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
 [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attr, out Rect r, int size);
 public static string Sample(uint ownPid) {
   IntPtr h = GetForegroundWindow();
   if(h == IntPtr.Zero || IsIconic(h)) return "{\"kind\":\"unknown\"}";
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
   Rect r; bool ok=false;
   try { ok=DwmGetWindowAttribute(h,9,out r,Marshal.SizeOf(typeof(Rect)))==0; } catch {r=new Rect();}
   if(!ok) {
     try {SetThreadDpiAwarenessContext(new IntPtr(-4));} catch {}
     if(!GetWindowRect(h,out r)) return "{\"kind\":\"unknown\"}";
   }
   if(r.Right<=r.Left || r.Bottom<=r.Top) return "{\"kind\":\"unknown\"}";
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
function parseSample(line){try{const v=JSON.parse(line);if(['desktop','self','unknown'].includes(v.kind))return {kind:v.kind};const b=v.bounds;if(v.kind==='app'&&b&&['x','y','width','height'].every(k=>Number.isSafeInteger(b[k]))&&b.width>0&&b.height>0)return {kind:'app',bounds:{x:b.x,y:b.y,width:b.width,height:b.height}};}catch{}return UNKNOWN;}
function createForegroundMonitor({platform=process.platform,launch=spawn,now=Date.now,convert=b=>b,pid=process.pid,onChange=()=>{}}={}){
 let child=null,latest=UNKNOWN,lastAt=-Infinity,buffer='',stopped=false,failed=false;
 function start(){if(platform!=='win32'||child||stopped)return;try{
  const exe=path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const script='$ownPid = '+Number(pid)+'\n'+SCRIPT;
  child=launch(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:['ignore','pipe','ignore'],shell:false});
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{if(stopped)return;buffer+=chunk;if(buffer.length>16384){buffer='';return;}let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);const v=parseSample(line);if(v.kind!=='unknown'){const changed=JSON.stringify(v)!==JSON.stringify(latest);latest=v;lastAt=now();if(changed)try{onChange(v);}catch{}}}});
  child.on('error',()=>{failed=true;});child.on('exit',()=>{if(!stopped)failed=true;child=null;});
 }catch{failed=true;}}
 function sample(){if(failed||now()-lastAt>2000)return UNKNOWN;if(latest.kind!=='app')return latest;try{return {kind:'app',bounds:convert(latest.bounds)};}catch{return UNKNOWN;}}
 function stop(){stopped=true;if(child){try{child.kill();}catch{}child=null;}}
 return {start,sample,stop,unavailable:()=>failed};
}
module.exports={parseSample,createForegroundMonitor,SCRIPT};
