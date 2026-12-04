'use strict';
// Fixed, on-demand local recognizer. No microphone use during status checks.
const path=require('node:path');
const {existsSync}=require('node:fs');
const MODEL='vosk-model-small-pt-0.3';
function voskPaths(base,exists=existsSync){
  if(typeof base!=='string'||!path.win32.isAbsolute(base))return null;
  const root=path.win32.join(base,'NEXO-Recognition');
  const exe=path.win32.join(root,'venv','Scripts','python.exe');
  const model=path.win32.join(root,MODEL);
  return [exe,path.win32.join(model,'am','final.mdl'),path.win32.join(model,'conf','model.conf')].every(exists)?{exe,model}:null;
}
const PYTHON=String.raw`
import json, sys, time, queue

def report(status, **extra):
    print(json.dumps(dict(status=status, **extra), ensure_ascii=True), flush=True)

def run():
    try:
        import vosk
        import sounddevice as sd
    except Exception:
        return report('missing_packages')
    try:
        device = sd.query_devices(kind='input')
        rate = int(device['default_samplerate'])
        sd.check_input_settings(channels=1, dtype='int16', samplerate=rate)
    except Exception:
        return report('microphone_unavailable')
    if sys.argv[1] == 'check':
        return report('ready')
    try:
        vosk.SetLogLevel(-1)
        model = vosk.Model(sys.argv[2])
        recognizer = vosk.KaldiRecognizer(model, rate)
        recognizer.SetWords(True)
    except Exception:
        return report('model_error')
    chunks = queue.Queue(maxsize=24)
    def callback(indata, frames, time_info, status):
        try:
            chunks.put_nowait(bytes(indata))
        except queue.Full:
            pass
    result = None
    try:
        with sd.RawInputStream(samplerate=rate, blocksize=max(1, rate//5), dtype='int16', channels=1, callback=callback):
            deadline = time.monotonic() + 20
            while time.monotonic() < deadline:
                try:
                    data = chunks.get(timeout=0.25)
                except queue.Empty:
                    continue
                if recognizer.AcceptWaveform(data):
                    candidate = json.loads(recognizer.Result())
                    if candidate.get('text', '').strip():
                        result = candidate
                        break
            if result is None:
                result = json.loads(recognizer.FinalResult())
    except Exception:
        return report('microphone_unavailable')
    text = result.get('text', '').strip()
    if not text:
        return report('empty')
    words = result.get('result', [])
    confidences = [w.get('conf') for w in words if isinstance(w.get('conf'), (int, float))]
    # Conservative: use the weakest reported word, not invented certainty.
    extra = {'confidence': min(confidences)} if confidences else {}
    report('ok', text=text, **extra)

try:
    run()
except Exception:
    report('unavailable')
`;
function voskInvocation(paths,mode){
  if(!paths||!['listen','check'].includes(mode))throw Error('Reconhecedor local indisponível.');
  return {exe:paths.exe,args:['-I','-u','-c',PYTHON,mode,paths.model],timeout:mode==='check'?12000:45000};
}
module.exports={voskPaths,voskInvocation,PYTHON,MODEL};
