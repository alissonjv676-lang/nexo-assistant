'use strict';
// Pure local display helpers; no audio capture or network access.
(function(){
  function playback(snapshot,checkedAt,now=Date.now()){
    if(!snapshot?.connected)return 'disconnected';
    if(!Number.isFinite(checkedAt)||checkedAt<=0||now-checkedAt>30000)return 'unknown';
    return snapshot.status==='Playing'?'playing':snapshot.status==='Paused'?'paused':['Stopped','Closed','Opened'].includes(snapshot.status)?'stopped':'unknown';
  }
  function timeline(snapshot,checkedAt,now=Date.now()){
    if(!snapshot?.connected||!Number.isFinite(snapshot.duration)||snapshot.duration<=0||!Number.isFinite(snapshot.position))return null;
    const state=playback(snapshot,checkedAt,now);if(state==='unknown'||state==='disconnected')return null;
    const elapsed=state==='playing'?Math.max(0,now-checkedAt):0;
    const position=Math.max(0,Math.min(snapshot.duration,snapshot.position+elapsed));
    return {position,duration:snapshot.duration,remaining:snapshot.duration-position,fraction:position/snapshot.duration};
  }
  function format(ms){if(!Number.isFinite(ms)||ms<0)return '—:—';const seconds=Math.floor(ms/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
  function equalizer(element,state){if(!element)return;if(element.dataset.playback===state&&element.getAttribute('aria-label'))return;element.dataset.playback=state;const label={playing:'Reproduzindo',paused:'Pausado',disconnected:'Sem reprodução',stopped:'Sem reprodução',unknown:'Estado de reprodução indisponível'}[state]||'Estado indisponível';element.setAttribute('aria-label',label);element.title=label;}
  const api={playback,timeline,format,equalizer};if(typeof module!=='undefined')module.exports=api;else window.NexoIslandMedia=api;
})();
