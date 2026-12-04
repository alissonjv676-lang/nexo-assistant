'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {voskPaths,voskInvocation}=require('./vosk-bridge');
const {createWindowsTools}=require('./windows-tools');
const paths=voskPaths('C:\\Users\\User\\AppData\\Local',()=>true);
test('Vosk uses only fixed paths; requires runtime and actual model markers',()=>{
  assert.equal(voskPaths('relative',()=>true),null);
  assert.equal(voskPaths('C:\\Local',p=>!p.endsWith('final.mdl')),null);
  assert.match(paths.exe,/NEXO-Recognition\\venv\\Scripts\\python\.exe$/);
  assert.match(paths.model,/vosk-model-small-pt-0\.3$/);
  assert.throws(()=>voskInvocation(paths,'exec'));
});
test('diagnostic checks dependencies without entering listen mode',async()=>{
  const n=createWindowsTools({platform:'win32',findVosk:()=>paths,runner:(exe,args,opts,cb)=>{
    assert.equal(exe,paths.exe);assert.deepEqual(args.slice(0,3),['-I','-u','-c']);assert.equal(args.at(-2),'check');assert.equal(args.at(-1),paths.model);assert.equal(opts.shell,false);cb(null,'{"status":"ready"}');return {};
  }});
  assert.equal(n.recognitionInstalled(),true);
  assert.deepEqual(await n.recognitionStatus(),{engine:'vosk',status:'ready'});
});
test('Vosk captures only on explicit call and preserves verified transcript confidence',async()=>{
  const n=createWindowsTools({platform:'win32',findVosk:()=>paths,runner:(exe,args,opts,cb)=>{
    assert.equal(exe,paths.exe);assert.equal(args.at(-2),'listen');assert.equal(opts.timeout,45000);assert.equal(opts.shell,false);cb(null,'{"status":"ok","text":"pausa a música","confidence":0.91}');return {};
  }});
  assert.deepEqual(await n.dictate(),{status:'ok',text:'pausa a música',confidence:.91});
});
test('diagnostic errors and microphone failures are not converted into success',async()=>{
  for(const status of ['microphone_unavailable','missing_packages','model_error']){
    const n=createWindowsTools({platform:'win32',findVosk:()=>paths,runner:(_e,_a,_o,cb)=>{cb(null,JSON.stringify({status,text:'do not use'}));return {};}});
    assert.deepEqual(await n.recognitionStatus(),{engine:'vosk',status});assert.deepEqual(await n.dictate(),{status,text:''});
  }
});
test('Vosk capture cancellation discards late results and terminates helper',async()=>{
  let callback,killed=0;const n=createWindowsTools({platform:'win32',findVosk:()=>paths,runner:(_e,_a,_o,cb)=>{callback=cb;return {kill(){killed++;}};}});
  const p=n.dictate();assert.deepEqual(await n.recognitionStatus(),{engine:'none',status:'busy'});n.stop();callback(null,'{"status":"ok","text":"pausa a música","confidence":0.99}');assert.deepEqual(await p,{status:'cancelled',text:''});assert.equal(killed,1);
});
test('Windows fallback when Vosk is absent reports missing Portuguese recognizer',async()=>{
  const n=createWindowsTools({platform:'win32',findVosk:()=>null,runner:(exe,args,opts,cb)=>{assert.match(exe,/powershell\.exe$/i);assert.equal(opts.shell,false);cb(null,'{"status":"no_recognizer"}');return {};}});
  assert.equal(n.recognitionInstalled(),false);assert.deepEqual(await n.recognitionStatus(),{engine:'windows',status:'no_recognizer'});assert.deepEqual(await n.dictate(),{status:'no_recognizer',text:''});
});
