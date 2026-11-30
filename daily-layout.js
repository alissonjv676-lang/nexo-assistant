'use strict';
// Named, bounded window shapes; renderer never supplies arbitrary coordinates.
const SCENES=Object.freeze({clock:[365,176],weather:[590,302],tasks:[475,245],news:[660,268],summary:[545,240],music:[440,224]});
const validScene=key=>typeof key==='string'&&Object.hasOwn(SCENES,key);
function dailyBounds(area,scene){if(!validScene(scene))throw Error('Etapa de rotina inválida.');const [w,h]=SCENES[scene];const width=Math.min(w,Math.max(1,area.width-12)),height=Math.min(h,Math.max(1,area.height-8));return {x:Math.round(area.x+(area.width-width)/2),y:area.y,width,height};}
function interpolateBounds(from,to,t){const u=1-Math.pow(1-Math.max(0,Math.min(1,t)),3);return Object.fromEntries(['x','y','width','height'].map(k=>[k,Math.round(from[k]+(to[k]-from[k])*u)]));}
module.exports={SCENES,validScene,dailyBounds,interpolateBounds};
