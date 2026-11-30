'use strict';
// Local visibility and position policy. No key contents or screen capture.
const MODES=Object.freeze({smart:'Inteligente',discreet:'Discreto',always:'Sempre visível'});
const validMode=mode=>typeof mode==='string'&&Object.hasOwn(MODES,mode);
const POLL_MS=100, WORK_MS=1200, RETURN_IDLE_SECONDS=3, CLEAR_MS=650, SWITCH_MS=600;
function compactBounds(a){const w=Math.min(320,Math.max(1,a.width-12)),h=Math.min(60,Math.max(1,a.height-8));return {x:Math.round(a.x+(a.width-w)/2),y:a.y,width:w,height:h};}
function cornerBounds(a,side){const w=Math.min(86,Math.max(1,a.width)),h=Math.min(60,Math.max(1,a.height)),mx=Math.min(12,Math.floor((a.width-w)/2)),my=Math.min(10,a.height-h);return {x:side==='left'?a.x+mx:a.x+a.width-w-mx,y:a.y+a.height-h-my,width:w,height:h};}
function nearBounds(p,b,pad=30){return !!(p&&b&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=b.x-pad&&p.x<=b.x+b.width+pad&&p.y>=b.y-pad&&p.y<=b.y+b.height+pad);}
function pointerZones(p,b){return {near:nearBounds(p,b,36),activation:!!(p&&b&&p.x>=b.x+b.width-45&&p.x<=b.x+b.width&&p.y>=b.y+b.height-18&&p.y<=b.y+b.height+18)};}
const opposite=s=>s==='left'?'right':'left';
function chooseCorner(a,p,preferred='right'){const other=opposite(preferred);return nearBounds(p,cornerBounds(a,preferred),38)&&!nearBounds(p,cornerBounds(a,other),38)?other:preferred;}
function createPolicy(){
  let activeSince=null,clearSince=null,graceUntil=0,lastSwitch=-Infinity;
  function reset(now,grace=0){activeSince=null;clearSince=null;graceUntil=now+grace;lastSwitch=-Infinity;}
  function decide({now,mode,placement='top',expanded,focused,locked,manualHidden,idleSeconds,cursor,workArea}){
    if(locked||manualHidden){activeSince=null;clearSince=null;return 'hidden';}
    if(expanded||focused)return placement;
    if(!validMode(mode)||mode==='always')return 'top';
    const {near,activation}=pointerZones(cursor,compactBounds(workArea));
    const active=Number.isFinite(idleSeconds)&&idleSeconds<=1;
    if(active){if(activeSince===null)activeSince=now;}else activeSince=null;
    if(placement==='top'){
      clearSince=null;
      if((near&&!activation)||(mode==='smart'&&activeSince!==null&&now-activeSince>=WORK_MS&&now>=graceUntil&&!activation)){
        lastSwitch=now;return chooseCorner(workArea,cursor);
      }
      return 'top';
    }
    if(placement==='hidden'){clearSince=null;return near||(mode==='smart'&&active)?chooseCorner(workArea,cursor):'top';}
    const current=placement==='left'?'left':'right';
    if(nearBounds(cursor,cornerBounds(workArea,current),30)&&now-lastSwitch>=SWITCH_MS&&!nearBounds(cursor,cornerBounds(workArea,opposite(current)),38)){
      lastSwitch=now;clearSince=null;return opposite(current);
    }
    const mayReturn=!near&&(mode==='discreet'||(Number.isFinite(idleSeconds)&&idleSeconds>=RETURN_IDLE_SECONDS));
    if(!mayReturn){clearSince=null;return current;}
    if(clearSince===null)clearSince=now;
    if(now-clearSince<CLEAR_MS)return current;
    clearSince=null;activeSince=null;return 'top';
  }
  return {reset,decide};
}
module.exports={MODES,validMode,compactBounds,cornerBounds,nearBounds,pointerZones,chooseCorner,createPolicy,POLL_MS,WORK_MS,RETURN_IDLE_SECONDS,CLEAR_MS,SWITCH_MS};
