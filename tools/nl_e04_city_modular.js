/* E04 city-only art + VFX. No Save writes, no economy/repair/combat rules. */
(()=>{
'use strict';
const pack=__NL_E04_CITY_PACK__;
const app=document.getElementById('app');
if(!app||!pack||pack.schema!==1)return;
const alias=id=>({palace:'nl_city_hall',wall:'walls',warehouse:'nl_city_warehouse'}[id]||id);
const mapPos={
 palace:[50,26,17,21],academy:[36,36,9.5,10.5],market:[18,53,10,10.5],
 tavern:[35,53,10,10.5],barracks:[65,53,10.5,11],farm:[35,70,10.5,10.5],
 mine:[18,70,10,10.5],lumberyard:[20,36,10,10.5],
 warehouse:[80,70,10.5,10.5],wall:[46,80,7,7],walls:[54,80,7,7]
};
const css=document.createElement('style');css.dataset.e04CityVfx='1';
css.textContent=[
 '#app #view .nlcity-tile[data-e04-city-art]{display:grid!important;grid-template-columns:58px minmax(0,1fr)!important;column-gap:7px!important;align-content:center;min-height:66px!important}',
 '#app #view .nlcity-tile[data-e04-city-art]::before{content:"";grid-row:1/4;width:58px;height:58px;align-self:center;background:var(--e04-sprite) center/contain no-repeat;filter:drop-shadow(0 2px 3px #170f12aa);pointer-events:none}',
 '#app #view .nlcity-tile[data-e04-city-art]>*{grid-column:2}',
 '#app #view [data-e04-city-state="selected"]{outline:1px solid #ffd98c!important;outline-offset:1px}',
 '#app #view .city-visual [data-e04-city-state="selected"]{outline:none!important}',
 '#app #view .city-visual [data-e04-city-state="selected"] .symbol{filter:drop-shadow(0 0 2px #ffefb9) drop-shadow(0 0 7px #efb65b) brightness(1.12)!important}',
 '#app #view .nlcity-tile[data-e04-city-state="selected"]::before{filter:drop-shadow(0 0 5px #ffe29b)!important}',
 '#app #view [data-e04-city-state="building"]{outline:1px solid #ffd17b!important;animation:e04CityBuild 1.7s ease-in-out infinite}',
 '#app #view .city-visual [data-e04-city-state="building"]{outline:none!important}',
 '#app #view .city-visual [data-e04-city-state="building"] .symbol{animation:e04CityGlow 1.7s ease-in-out infinite}',
 '#app #view [data-e04-city-state="complete"]{animation:e04CityFinish 1.35s ease-out}',
 '#app #view .city-visual [data-e04-city-state="complete"] .symbol{animation:e04CityGlow 1.35s ease-out}',
 '#app #view .city-visual .building[data-e04-city-state]::after{content:"";position:absolute;pointer-events:none;left:12%;right:12%;bottom:15%;height:20%;border:1px solid #ffe29a;border-radius:50%;box-shadow:0 0 9px #ffcf6e88;opacity:.85;z-index:-1}',
 '#app #view .city-visual .building[data-e04-city-state="complete"]::after{animation:e04CityRing 1.35s ease-out forwards}',
 '@keyframes e04CityGlow{0%,100%{filter:drop-shadow(0 2px 4px #130c0980)}50%{filter:drop-shadow(0 0 4px #fff3b5) drop-shadow(0 0 12px #eeb35b) brightness(1.19)}}',
 '@keyframes e04CityBuild{0%,100%{box-shadow:0 0 0 #eec77a00}50%{box-shadow:0 0 10px #eec77a88}}',
 '@keyframes e04CityFinish{0%{box-shadow:0 0 3px #ffe1a2}35%{box-shadow:0 0 14px #ffe1a2}100%{box-shadow:0 0 0 #ffe1a200}}',
 '@keyframes e04CityRing{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.5);opacity:0}}',
 '@media(prefers-reduced-motion:reduce){#app #view [data-e04-city-state],#app #view [data-e04-city-state] .symbol,#app #view [data-e04-city-state]::after{animation:none!important}}',
 '@media(min-width:900px){#app #view .city-visual[data-e04-modular-city="1"]{background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important;background-color:#253934!important;container-type:size;isolation:isolate}',
 '#app #view .city-visual[data-e04-modular-city="1"]::before,#app #view .city-visual[data-e04-modular-city="1"]::after{display:none!important}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art]{overflow:visible!important;box-shadow:none!important;background:transparent!important;border:0!important}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] .symbol{background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;filter:drop-shadow(0 3px 4px #20190f88);height:var(--e04-art-h)!important;min-height:0!important;width:100%!important;pointer-events:none}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] b{font-size:10px!important;padding:2px 5px!important;max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] small{font-size:9px!important;line-height:1.05!important}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-baked-wall] .symbol{height:16px!important;background-image:none!important}',
 '#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-baked-wall]::after{bottom:0!important;height:100%!important;border-radius:5px!important}}'
].join('\n');
document.head.appendChild(css);
const u=s=>'url("'+s+'")';
const attr=(el,k,v)=>{if(v==null){if(el.hasAttribute(k))el.removeAttribute(k);}else if(el.getAttribute(k)!==String(v))el.setAttribute(k,String(v));};
const prop=(el,k,v,priority='')=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!==priority)el.style.setProperty(k,v,priority);};
let selected='', owner=null, previous=null, activeJob='', finished=new Map(), queued=false;
function snapshot(){
 const g=game, levels={...(g.buildings||{}),...(g.nlCity?.levels||{})};
 if(levels.palace!==undefined)levels.nl_city_hall=Math.max(Number(levels.nl_city_hall)||0,Number(levels.palace)||0);
 const job=g.nlCity?.construction;
 return {g,levels,job:job?.id?alias(job.id):'',jobKey:job?.id?String(job.id)+'|'+String(job.finishAt)+'|'+String(job.targetLevel):''};
}
function observeState(){
 const s=snapshot(), now=Date.now();
 if(owner!==s.g||!previous){owner=s.g;previous=s;selected='';finished.clear();activeJob=s.job;return;}
 for(const [id,lv] of Object.entries(s.levels)){
  if(id==='palace'&&s.levels.nl_city_hall!==undefined)continue;
  if(Number.isFinite(lv)&&Number.isFinite(previous.levels[id])&&lv>previous.levels[id])finished.set(alias(id),now+1350);
 }
 activeJob=s.job;previous=s;
 for(const [id,end] of finished)if(end<=now)finished.delete(id);
 if(finished.size)setTimeout(schedule,1400);
}
function state(id){id=alias(id);return finished.has(id)?'complete':activeJob===id?'building':selected===id?'selected':null;}
function apply(){
 queued=false;
 if(typeof game==='undefined'||!game)return;
 observeState();
 const scene=app.querySelector('#view .city-visual');
 const desktop=window.matchMedia('(min-width:900px)').matches;
 if(scene&&desktop){
  attr(scene,'data-e04-modular-city','1');
  prop(scene,'background-image',u(pack.background),'important');
  prop(scene,'background-size','contain','important');
  const aspect=16/9;
  const axis=(p,hor)=>{const d=p-50;return 'calc(50% '+(d<0?'-':'+')+' min('+Math.abs(d)+(hor?'cqw':'cqh')+', '+Math.abs(d)*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+'))';};
  for(const node of scene.querySelectorAll('.building[data-focus-building]')){
   const id=node.dataset.focusBuilding,key=alias(id), pos=mapPos[id],symbol=node.querySelector('.symbol');
   if(!pos||!symbol||!pack.sprites[key])continue;
   attr(node,'data-e04-map-art','1');
   prop(node,'left',axis(pos[0],true),'important');prop(node,'top',axis(pos[1],false),'important');
   prop(node,'right','auto','important');prop(node,'bottom','auto','important');
   prop(node,'transform','translate(-50%, -86%)','important');
   prop(node,'width','min('+pos[2]+'cqw, '+(pos[2]*aspect)+'cqh)','important');
   prop(node,'--e04-art-h','min('+pos[3]+'cqh, '+(pos[3]/aspect)+'cqw)');
   prop(node,'z-index',String(10+Math.round(pos[1])),'important');
   if(key==='walls'){attr(node,'data-e04-baked-wall','1');prop(symbol,'background-image','none','important');prop(symbol,'height','16px','important');}
   else {prop(symbol,'background-image',u(pack.sprites[key]),'important');prop(symbol,'height','var(--e04-art-h)','important');}
   attr(node,'data-e04-city-state',state(id));
  }
 }else if(scene){
  if(scene.hasAttribute('data-e04-modular-city')){
   scene.removeAttribute('data-e04-modular-city');scene.style.removeProperty('background-image');scene.style.removeProperty('background-size');
   for(const node of scene.querySelectorAll('[data-e04-map-art]')){
    node.removeAttribute('data-e04-map-art');node.removeAttribute('data-e04-baked-wall');
    for(const key of ['left','top','right','bottom','transform','width','--e04-art-h','z-index'])node.style.removeProperty(key);
    node.querySelector('.symbol')?.style.removeProperty('background-image');node.querySelector('.symbol')?.style.removeProperty('height');
   }
  }
  for(const node of scene.querySelectorAll('[data-focus-building]'))attr(node,'data-e04-city-state',state(node.dataset.focusBuilding));
 }
 for(const node of app.querySelectorAll('#view .nlcity-tile[data-nl-city-id]')){
  const id=alias(node.dataset.nlCityId),art=pack.sprites[id];if(!art)continue;
  attr(node,'data-e04-city-art','1');prop(node,'--e04-sprite',u(art));attr(node,'data-e04-city-state',state(id));
 }
}
function schedule(){if(!queued){queued=true;queueMicrotask(apply);}}
document.addEventListener('click',ev=>{
 const node=ev.target.closest?.('#app #view .city-visual [data-focus-building],#app #view .nlcity-tile[data-nl-city-kind="select"]');
 if(!node||node.disabled)return;selected=alias(node.dataset.focusBuilding||node.dataset.nlCityId);schedule();
},true);
new MutationObserver(schedule).observe(app,{childList:true,subtree:true});
window.addEventListener('resize',schedule,{passive:true});
const priorRender=render;render=function(){const result=priorRender.apply(this,arguments);schedule();return result;};
const priorTick=tick;tick=function(){const result=priorTick.apply(this,arguments);schedule();return result;};
if(window.__P2_ENABLE_QA__)window.__NL_E04_CITY_QA__=Object.freeze({source:'BG02-R2',spriteIds:()=>Object.keys(pack.sprites),isActive:()=>!!app.querySelector('.city-visual[data-e04-modular-city="1"]'),state:id=>state(id),sync:apply});
schedule();
})();
