'use strict';
const {execFile}=require('node:child_process');const path=require('node:path');const {existsSync}=require('node:fs');
// A fixed script, no arbitrary shell or SSML. Text is base64 over stdin, not an argument.
const SCRIPT=String.raw`
$ErrorActionPreference='Stop'
try {
  Add-Type -AssemblyName System.Speech
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $voices = @($s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'pt' })
  $v = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' -and $_.VoiceInfo.Gender -eq 'Female' } | Select-Object -First 1
  if ($null -eq $v) { $v = $voices | Where-Object { $_.VoiceInfo.Gender -eq 'Female' } | Select-Object -First 1 }
  if ($null -eq $v) { $v = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | Select-Object -First 1 }
  if ($null -eq $v) { $v = $voices | Select-Object -First 1 }
  if ($null -eq $v) { Write-Output 'no_voice'; return }
  $s.SelectVoice($v.VoiceInfo.Name)
  $s.SetOutputToDefaultAudioDevice()
  $s.Rate = 0
  $text = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd().Trim()))
  if ($text.Length -lt 1 -or $text.Length -gt 600) { throw 'Invalid text' }
  $s.Speak($text)
  Write-Output 'spoken'
} catch { Write-Output 'unavailable' } finally { if ($null -ne $s) { $s.Dispose() } }
`;
// Optional user-installed Piper, isolated Python venv; never downloaded or installed by NEXO.
const PIPER_SCRIPT=String.raw`
import base64, io, sys, wave, winsound
from piper import PiperVoice
text=base64.b64decode(sys.stdin.read().strip(), validate=True).decode('utf-8')
if not 1 <= len(text) <= 600:
    raise ValueError('Invalid narration')
voice=PiperVoice.load(sys.argv[1])
buf=io.BytesIO()
with wave.open(buf, 'wb') as wav:
    voice.synthesize_wav(text, wav)
winsound.PlaySound(buf.getvalue(), winsound.SND_MEMORY | winsound.SND_NODEFAULT)
print('spoken')
`;
function piperPaths(base,exists=existsSync){if(typeof base!=='string'||!path.win32.isAbsolute(base))return null;const root=path.win32.join(base,'NEXO-Voice');const exe=path.win32.join(root,'venv','Scripts','python.exe');const model=path.win32.join(root,'dii_pt-BR.onnx');return [exe,model,model+'.json'].every(exists)?{exe,model}:null;}
function checkedText(text){if(typeof text!=='string'||!text.trim()||text.length>600||/[\u0000-\u001f\u007f]/.test(text))throw Error('Narração inválida.');return text.trim();}
// Opt-in cloud voice. No SDK, keys in headers, no redirects or retries.
const MODEL='gemini-3.8-flash-tts';
const STYLES=Object.freeze({assistant:'Natural Brazilian Portuguese, friendly, clear, conversational, warm and efficient; subtle smile.',regal:'Natural Brazilian Portuguese, elegant, measured, precise and calmly confident.'});
const WAV_LIMIT=5*1024*1024;
const PLAY_SCRIPT=String.raw`
$ErrorActionPreference='Stop'
try {
  $bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd().Trim())
  if ($bytes.Length -gt 5242880 -or $bytes.Length -lt 44) { throw 'Invalid audio' }
  $stream=New-Object IO.MemoryStream(,$bytes)
  $player=New-Object System.Media.SoundPlayer($stream)
  $player.PlaySync()
  Write-Output 'spoken'
} catch { Write-Output 'unavailable' } finally {
  if ($null -ne $player) { $player.Dispose() }
  if ($null -ne $stream) { $stream.Dispose() }
}
`;
function modeValue(mode){return ['assistant','regal','local','windows'].includes(mode)?mode:'local';}
function cloudAllowed(stage){return ['clock','location','weather','news','summary'].includes(stage);}
function wavFromAudio(data,mime){
  if(typeof data!=='string'||data.length>Math.ceil(WAV_LIMIT/3)*4||!data||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Áudio inválido.');
  const b=Buffer.from(data,'base64');if(!b.length||b.length>WAV_LIMIT)throw Error('Áudio inválido.');
  if(/^audio\/(wav|wave|x-wav)(;|$)/i.test(mime)&&b.length>=44&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WAVE'&&b.readUInt32LE(4)+8===b.length)return b;
  if(!/^audio\/L16(?:;|$)/i.test(mime)||b.length%2||b.length+44>WAV_LIMIT)throw Error('Formato de áudio não suportado.');
  const rate=Number(/(?:^|;)\s*rate=(\d+)/i.exec(mime)?.[1]||24000);if(![16000,22050,24000,44100,48000].includes(rate))throw Error('Taxa de áudio inválida.');
  const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(b.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(b.length,40);return Buffer.concat([h,b]);
}
async function boundedJson(response){if(!response.ok)throw Error('HTTP '+response.status);const limit=8*1024*1024;if(!response.body?.getReader){const t=await response.text();if(Buffer.byteLength(t)>limit)throw Error('Resposta excessiva');return JSON.parse(t);}const reader=response.body.getReader();let size=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Resposta excessiva');chunks.push(Buffer.from(value));}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}}
async function generateFola({text,key,mode,signal,fetcher=fetch}){
  if(!Object.hasOwn(STYLES,mode)||typeof key!=='string'||!key||key.length>512||/\s/.test(key))throw Error('Chave de voz indisponível.');
  const response=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':generateContent',{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},redirect:'error',signal,body:JSON.stringify({contents:[{role:'user',parts:[{text:checkedText(text),speechMetadata:{style:STYLES[mode]}}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Fola'}}}}})});
  const json=await boundedJson(response);const c=json?.candidates?.[0];if(!c||c.finishReason!=='STOP')throw Error('Áudio incompleto.');const parts=c.content?.parts?.filter(p=>p.inlineData?.data)||[];if(parts.length!==1)throw Error('Resposta de voz inválida.');const audio=parts[0].inlineData;return wavFromAudio(audio.data,audio.mimeType||'');
}
function createDailyVoice({runner=execFile,platform=process.platform,localAppData=process.env.LOCALAPPDATA,exists=existsSync,fetcher=fetch,getGeminiKey=async()=>null}={}){let active=null,blockedUntil=0,requests=0,day='';
  function stop(){const old=active;active=null;if(old){old.controller.abort();old.finish('cancelled');try{old.child?.kill();}catch{}}}
  const powershell=()=>path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const psArgs=script=>['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')];
  function run(job,exe,args,input,timeout){return new Promise(resolve=>{if(active!==job){resolve('cancelled');return;}try{job.child=runner(exe,args,{windowsHide:true,shell:false,timeout,maxBuffer:16384,encoding:'utf8'},(error,stdout)=>{const status=String(stdout||'').trim();resolve(!error&&['spoken','no_voice'].includes(status)?status:'unavailable');});job.child.stdin?.on('error',()=>{});job.child.stdin.end(input);}catch{try{job.child?.kill();}catch{}resolve('unavailable');}});}
  function speak(text,{mode='local',stage=''}={}){const input=checkedText(text);mode=modeValue(mode);stop();if(platform!=='win32')return Promise.resolve({status:'unavailable'});
    return new Promise(resolve=>{let settled=false;const job={controller:new AbortController(),child:null,finish:(status,engine)=>{if(settled)return;settled=true;if(active===job)active=null;resolve({status,...(engine?{engine}:{})});}};active=job;
      async function local(){if(active!==job)return;const encoded=Buffer.from(input,'utf8').toString('base64');const piper=mode!=='windows'?piperPaths(localAppData,exists):null;
        if(piper){const status=await run(job,piper.exe,['-I','-c',PIPER_SCRIPT,piper.model],encoded,60000);if(active!==job)return;if(status==='spoken'){job.finish(status,'dii');return;}}
        const status=await run(job,powershell(),psArgs(SCRIPT),encoded,30000);if(active===job)job.finish(status,status==='spoken'?'windows':undefined);
      }
      async function work(){const today=new Date().toISOString().slice(0,10);if(today!==day){day=today;requests=0;}if(Object.hasOwn(STYLES,mode)&&cloudAllowed(stage)&&Date.now()>=blockedUntil&&requests<20){try{const key=await getGeminiKey();if(active!==job)return;if(key){requests++;const audio=await generateFola({text:input,key,mode,fetcher,signal:AbortSignal.any([job.controller.signal,AbortSignal.timeout(20000)])});if(active!==job)return;const status=await run(job,powershell(),psArgs(PLAY_SCRIPT),audio.toString('base64'),60000);if(active!==job)return;if(status==='spoken'){job.finish(status,'fola');return;}throw Error('Reprodução indisponível');}}catch{if(active!==job)return;blockedUntil=Date.now()+5*60*1000;}}await local();}
      work().catch(()=>{if(active===job)job.finish('unavailable');});
    });
  }
  return {speak,stop};
}
module.exports={checkedText,createDailyVoice,piperPaths,modeValue,cloudAllowed,wavFromAudio,generateFola};
