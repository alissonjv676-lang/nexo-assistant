'use strict';
// Shared, deterministic personality rules. No network, file or system access.
(function(){
  const EXPRESSIONS=Object.freeze({idle:'Repouso',listen:'Ouvindo',think:'Pensando',talk:'Respondendo',happy:'Feliz',laugh:'Rindo',love:'Carinho',cool:'Descolado',surprise:'Surpreso',angry:'Bravo',cry:'Chorando',sleep:'Dormindo',success:'Conseguiu!'});
  function gazeVector(dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return {x:0,y:0};const length=Math.max(75,Math.hypot(dx,dy));return {x:dx/length,y:dy/length};}
  function gazeTarget(mood,play,gaze){
    if(play==='ball')return {x:5,y:3};
    if(play==='fly')return {x:5,y:-3};
    if(mood!=='idle'&&mood!=='listen'&&mood!=='talk')return {x:0,y:0};
    return {x:Math.max(-1,Math.min(1,gaze?.x||0))*5.5,y:Math.max(-1,Math.min(1,gaze?.y||0))*4};
  }
  function idleBehavior(seconds,{enabled=true,busy=false,manual=false,reducedMotion=false}={}){
    if(!enabled||busy||manual||!Number.isFinite(seconds))return {mood:'idle',play:'none'};
    if(seconds>=180)return {mood:'sleep',play:'none'};
    if(!reducedMotion&&seconds>=45){const step=Math.floor((seconds-45)/45),phase=(seconds-45)%45;if(phase<7)return {mood:'idle',play:step%2?'fly':'ball'};}
    return {mood:'idle',play:'none'};
  }
  function reaction(text){
    const n=String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    if(/^(?:te amo|adoro voce|gosto de voce|voce e fofo)[!.]*$/.test(n))return 'love';
    if(/^(?:kkk+|ha(?:ha)+|rsrs+|que engracado)[!.]*$/.test(n))return 'laugh';
    if(/^(?:uau|caramba|nossa|eita)[!.]*$/.test(n))return 'surprise';
    if(/^(?:obrigad[oa]|valeu|mandou bem|boa)[!.]*$/.test(n))return 'success';
    if(/^(?:voce e demais|voce e brabo|show de bola|que massa)[!.]*$/.test(n))return 'cool';
    return 'talk';
  }
  const api={EXPRESSIONS,gazeVector,gazeTarget,idleBehavior,reaction};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.NexoRobot=Object.freeze(api);
})();
