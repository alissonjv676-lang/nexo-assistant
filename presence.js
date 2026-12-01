'use strict';
// Local visibility and position policy. No key contents or screen capture.
const MODES=Object.freeze({smart:'Inteligente',discreet:'Discreto',always:'Sempre visível'});
const validMode=mode=>typeof mode==='string'&&Object.hasOwn(MODES,mode);
const POLL_MS=100, WORK_MS=1200, RETURN_IDLE_SECONDS=3, CLEAR_MS=650, SWITCH_MS=600;
function compactBounds(a){const w=Math.min(290,Math.max(1,a.width-12)),h=Math.min(40,Math.max(1,a.height-8));return {x:Math.round(a.x+(a.width-w)/2),y:a.y,width:w,height:h};}
function cornerBounds(a,side){const w=Math.min(86,Math.max(1,a.width)),h=Math.min(60,Math.max(1,a.height)),mx=Math.min(12,Math.floor((a.width-w)/2)),my=Math.min(10,a.height-h);return {x:side==='left'?a.x+mx:a.x+a.width-w-mx,y:a.y+a.height-h-my,width:w,height:h};}
function nearBounds(p,b,pad=30){return !!(p&&b&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=b.x-pad&&p.x<=b.x+b.width+pad&&p.y>=b.y-pad&&p.y<=b.y+b.height+pad);}
function pointerZones(p,b){return {near:nearBounds(p,b,36),activation:!!(p&&b&&p.x>=b.x+b.width-45&&p.x<=b.x+b.width&&p.y>=b.y+b.height-18&&p.y<=b.y+b.height+18)};}
const opposite=s=>s==='left'?'right':'left';
function chooseCorner(a,p,preferred='right'){const other=opposite(preferred);return nearBounds(p,cornerBounds(a,preferred),38)&&!nearBounds(p,cornerBounds(a,other),38)?other:preferred;}
function overlaps(a,b,pad=0){return !!(a&&b&&a.x<b.x+b.width+pad&&a.x+a.width>b.x-pad&&a.y<b.y+b.height+pad&&a.y+a.height>b.y-pad);}
function createPolicy(){
  let clearSince=null,lastSwitch=-Infinity;
  function reset(){clearSince=null;lastSwitch=-Infinity;}
  function decide({now,mode,placement='top',expanded,focused,locked,manualHidden,cursor,workArea,foreground}){
    if(locked||manualHidden){reset();return 'hidden';}
    if(expanded||focused){clearSince=null;return placement;}
    if(!validMode(mode)||mode==='always'){reset();return 'top';}
    const kind=foreground?.kind;
    if(kind==='unknown'||!kind){clearSince=null;return placement==='hidden'?'hidden':'top';}
    const obstructs=kind==='app'&&overlaps(compactBounds(workArea),foreground.bounds,4);
    if(!obstructs){
      if(placement==='top'){clearSince=null;return 'top';}
      if(clearSince===null)clearSince=now;
      if(now-clearSince<450)return placement;
      clearSince=null;return 'top';
    }
    clearSince=null;
    if(mode==='smart')return 'hidden';
    const candidates=['right','left'].filter(side=>!overlaps(cornerBounds(workArea,side),foreground.bounds,4));
    if(!candidates.length)return 'hidden';
    const current=candidates.includes(placement)?placement:candidates[0];
    const alternate=opposite(current);
    if(candidates.includes(alternate)&&nearBounds(cursor,cornerBounds(workArea,current),30)&&now-lastSwitch>=SWITCH_MS){lastSwitch=now;return alternate;}
    return current;
  }
  return {reset,decide};
}
module.exports={MODES,validMode,compactBounds,cornerBounds,nearBounds,pointerZones,chooseCorner,overlaps,createPolicy,POLL_MS,WORK_MS,RETURN_IDLE_SECONDS,CLEAR_MS,SWITCH_MS};
