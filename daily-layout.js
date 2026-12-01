'use strict';
// Named, bounded window shapes; renderer never supplies arbitrary coordinates.
const SCENES=Object.freeze({clock:[400,112],location:[510,190],weather:[510,232],tasks:[480,154],news:[700,252],summary:[700,188],music:[450,140]});
const validScene=key=>typeof key==='string'&&Object.hasOwn(SCENES,key);
function dailyBounds(area,scene){if(!validScene(scene))throw Error('Etapa de rotina inválida.');const [w,h]=SCENES[scene];const width=Math.min(w,Math.max(1,area.width-12)),height=Math.min(h,Math.max(1,area.height-8));return {x:Math.round(area.x+(area.width-width)/2),y:area.y,width,height};}
function interpolateBounds(from,to,t){const u=1-Math.pow(1-Math.max(0,Math.min(1,t)),3);return Object.fromEntries(['x','y','width','height'].map(k=>[k,Math.round(from[k]+(to[k]-from[k])*u)]));}
module.exports={SCENES,validScene,dailyBounds,interpolateBounds};
