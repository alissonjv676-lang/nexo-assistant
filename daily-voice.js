'use strict';
const {execFile}=require('node:child_process');const path=require('node:path');
// A fixed script, no arbitrary shell or SSML. Text is base64 over stdin, not an argument.
const SCRIPT=String.raw`
$ErrorActionPreference='Stop'
try {
  Add-Type -AssemblyName System.Speech
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $voices = @($s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'pt' })
  $v = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | Select-Object -First 1
  if ($null -eq $v) { $v = $voices | Select-Object -First 1 }
  if ($null -eq $v) { Write-Output 'no_voice'; return }
  $s.SelectVoice($v.VoiceInfo.Name)
  $s.SetOutputToDefaultAudioDevice()
  $s.Rate = 1
  $text = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd().Trim()))
  if ($text.Length -lt 1 -or $text.Length -gt 600) { throw 'Invalid text' }
  $s.Speak($text)
  Write-Output 'spoken'
} catch { Write-Output 'unavailable' } finally { if ($null -ne $s) { $s.Dispose() } }
`;
function checkedText(text){if(typeof text!=='string'||!text.trim()||text.length>600||/[\u0000-\u001f\u007f]/.test(text))throw Error('Narração inválida.');return text.trim();}
function createDailyVoice({runner=execFile,platform=process.platform}={}){let active=null;
  function stop(){const old=active;active=null;if(old){old.finish('cancelled');try{old.child?.kill();}catch{}}}
  function speak(text){const input=checkedText(text);stop();if(platform!=='win32')return Promise.resolve({status:'unavailable'});
    return new Promise(resolve=>{let settled=false;const job={child:null,finish:status=>{if(settled)return;settled=true;if(active===job)active=null;resolve({status});}};active=job;
      const exe=path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
      try{job.child=runner(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(SCRIPT,'utf16le').toString('base64')],{windowsHide:true,shell:false,timeout:30000,maxBuffer:16384,encoding:'utf8'},(error,stdout)=>{const s=String(stdout||'').trim();job.finish(!error&&['spoken','no_voice'].includes(s)?s:'unavailable');});job.child.stdin?.on('error',()=>{});job.child.stdin.end(Buffer.from(input,'utf8').toString('base64'));}catch{job.finish('unavailable');try{job.child?.kill();}catch{}}
    });
  }
  return {speak,stop};
}
module.exports={checkedText,createDailyVoice};
