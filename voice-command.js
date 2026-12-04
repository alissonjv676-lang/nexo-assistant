'use strict';
// Deterministic voice routing. No network, OS access, or arbitrary execution.
(function(){
  const AUTO=new Set(['clock','weather','battery','pc','daily','hello','coin']);
  const MEDIA=new Set(['status','play','pause','next','previous','toggle']);
  const VOLUME=new Set(['get','set','delta','mute','unmute']);
  const UNITS=['zero','um','dois','tres','quatro','cinco','seis','sete','oito','nove'];
  const TEENS=['dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
  const TENS=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
  function number(value){const n=fold(value);if(/^\d{1,3}$/.test(n))return Number(n);if(n==='cem')return 100;if(n==='uma')return 1;if(n==='duas')return 2;if(n==='catorze')return 14;if(UNITS.includes(n))return UNITS.indexOf(n);if(TEENS.includes(n))return TEENS.indexOf(n)+10;const [ten,unit,...rest]=n.split(' e '),i=TENS.indexOf(ten);if(i>=2&&!rest.length&&(!unit||UNITS.indexOf(unit)>0))return i*10+(unit?UNITS.indexOf(unit):0);return null;}
  function prepare(text,parse){
    if(typeof text!=='string'||text.length>2000||/[\u0000-\u001f\u007f]/.test(text))return '';
    const original=text.trim();if(!original)return '';
    if(parse(original).type==='daily')return original;
    let s=original.replace(/^(?:(?:ei|oi|ol[aá])[, ]+)?nexo(?:[,:! ]+|$)/i,'').trim();
    s=s.replace(/[, ]+(?:por favor|por gentileza)[.!?]*$/i,'').trim();
    if(!s)return '';
    const n=fold(s).replace(/[.!?]+$/,'').trim();
    const vol=n.match(/^(?:(?:coloca|coloque|ajusta|ajuste|define|defina) (?:o )?volume(?: (?:em|para))?|volume) (.+?)(?:\s*%| por cento)?$/);
    if(vol){const v=number(vol[1]);if(v!==null)return 'volume '+v;}
    const timer=n.match(/^(timer(?: de)?|pomodoro(?: de)?|(?:cria|crie) (?:um )?timer(?: de)?) (.+?) (segundos?|minutos?|horas?)$/);
    if(timer){const v=number(timer[2]);if(v!==null)return 'timer '+v+' '+timer[3];}
    // Speech recognizers often add terminal punctuation to otherwise exact commands.
    if(parse(s).type==='unknown'&&parse(s.replace(/[.!?]+$/,'')).type!=='unknown')s=s.replace(/[.!?]+$/,'');
    return s;
  }
  function routeVoice(result,parse){
    if(!result||result.status!=='ok')return {mode:'none',text:''};
    const text=prepare(result.text,parse);if(!text)return {mode:'none',text:''};
    const c=parse(text),safe=AUTO.has(c.type)||(c.type==='media'&&MEDIA.has(c.action))||(c.type==='volume'&&VOLUME.has(c.action));
    const confident=Number.isFinite(result.confidence)&&result.confidence>=0.75&&result.confidence<=1;
    return {mode:safe&&confident?'execute':'review',text,type:c.type};
  }
  // Only bounded, non-private replies can be spoken automatically after a voice command.
  function spokenReply(type,text){
    if(!AUTO.has(type)&&type!=='media'&&type!=='volume')return '';
    if(type==='daily')return ''; // Daily remains visual-only.
    return typeof text==='string'?text.split('\n')[0].replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,400):'';
  }
  const api={number,prepare,routeVoice,spokenReply};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.NexoVoiceCommand=Object.freeze(api);
})();
