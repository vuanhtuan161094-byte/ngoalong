/* E04 city-only art + VFX. No Save writes, no economy/repair/combat rules. */
(()=>{
'use strict';
const pack=__NL_E04_CITY_PACK__;
const app=document.getElementById('app');
if(!app||!pack||pack.schema!==1)return;
const alias=id=>({palace:'nl_city_hall',wall:'walls',warehouse:'nl_city_warehouse'}[id]||id);
const mapPos={
 palace:[50,26,17.5,22],academy:[36,36,10,11],market:[18,53,10,11],
 tavern:[35,53,10.5,11],barracks:[65,53,11,11.5],farm:[35,70,10.5,10.5],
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
/* Polish is scoped to the existing city view; ambient elements never receive input. */
css.textContent+=`
@media(min-width:900px){
#app #view .city-visual[data-e04-modular-city="1"] .e04-city-ambient{position:absolute;left:50%;top:50%;width:min(100cqw,177.7778cqh);height:min(100cqh,56.25cqw);transform:translate(-50%,-50%);pointer-events:none;overflow:hidden;z-index:1}
.e04-city-ambient>i{position:absolute;display:block;pointer-events:none}
.e04-city-water{width:12%;height:2.8%;margin-left:-6%;border-radius:50%;background:repeating-linear-gradient(176deg,transparent 0 5px,#d6f4e63b 6px 7px,transparent 8px 12px);mask-image:radial-gradient(ellipse,#000 22%,transparent 72%);animation:e04Water 5.8s ease-in-out infinite}
.e04-city-water:nth-child(2){animation-delay:-2.2s;width:9%}
.e04-city-water:nth-child(3){animation-delay:-3.6s;width:5%;height:4%}
.e04-city-flag{width:.85%;height:1.2%;background:linear-gradient(100deg,#7d362a,#ae5141 65%,#bc694d);clip-path:polygon(0 0,100% 16%,76% 53%,100% 90%,0 76%);transform-origin:left top;animation:e04Flag 2.7s ease-in-out infinite}
.e04-city-flag:nth-last-child(1){animation-delay:-1.3s}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art]{isolation:isolate;min-width:0!important;min-height:0!important;box-sizing:border-box!important;height:var(--e04-hit-h)!important;gap:0!important;padding:0!important;margin:0!important;backdrop-filter:none!important;display:flex!important;flex-direction:column!important;align-items:center!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] .symbol{position:relative;flex:1 1 0!important;min-height:0!important;margin:0!important;filter:drop-shadow(1px 4px 3px #29201485);color:transparent!important;font-size:0!important;line-height:0!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] .symbol:before{content:"";position:absolute;left:15%;right:15%;bottom:0;height:13%;border-radius:50%;background:radial-gradient(ellipse,#29211359,transparent 74%);z-index:-1;pointer-events:none}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] b,#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] small{box-sizing:border-box;display:block!important;flex:none;max-width:100%!important;margin:0!important;color:#fae9c6!important;text-shadow:0 1px 2px #130d0b;background:#252b24e8!important;line-height:1.15!important;border-radius:3px;pointer-events:none}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] b{font-size:clamp(8px,min(1.25cqw,3cqh),12px)!important;padding:1px 4px!important;border-bottom:1px solid #bba17190}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art] small{font-size:clamp(7px,min(1.05cqw,2.4cqh),9px)!important;padding:0 4px!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art]:hover .symbol{filter:drop-shadow(0 0 4px #f4da8f9c) brightness(1.08)}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-map-art]:focus-visible{outline:2px solid #ffe0a2!important;outline-offset:2px}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-city-state="building"]::after{border-style:dashed;border-color:#f6ce86;animation:e04WorkRing 2s linear infinite}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-city-state="complete"]::after{border:2px solid #fff0b1;animation:e04CityRing 1.8s ease-out forwards}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-city-state="complete"] .symbol{animation:e04CityGlow 1.8s ease-out}
}
#app #view .nlcity-tile[data-e04-smoke]{position:relative}
#app #view .e04-city-smoke{position:absolute;pointer-events:none;display:block;width:15px;height:21px;left:27px;top:5px;background:radial-gradient(ellipse at 60% 25%,#d5d5cc8c,transparent 64%),radial-gradient(ellipse at 35% 70%,#b2b5ad80,transparent 67%);animation:e04Smoke 3.4s ease-out infinite;z-index:1}
#app #view .nlcity-tile[data-e04-city-state="complete"]{animation:e04CityFinish 3.2s ease-out!important;outline:2px solid #ffe3a0!important;outline-offset:1px}
#app #view .nlcity-tile[data-e04-city-state="building"]{outline:2px dashed #f4c77b!important}
#app #view .nlcity-tile[data-e04-city-state="selected"]{outline:2px solid #e8c67e!important}
#app #view .nlcity-tile[data-e04-city-state="complete"]::before{filter:drop-shadow(0 0 6px #ffe2a0) brightness(1.22)!important}
#app #view .e04-city-status{display:block;grid-column:2;font-size:10px;line-height:1.1;color:#ffe4a5;font-weight:600;pointer-events:none}
#app #view [data-nl-city-panel] .e04-city-detail-polish{background:linear-gradient(145deg,#46263df2,#21131ff5)!important;border:1px solid #d9aa9e80!important;border-radius:5px!important;color:#f7e5df!important}
@keyframes e04Water{0%,100%{opacity:.23;transform:translateX(-3%) scaleX(.94)}50%{opacity:.63;transform:translateX(3%) scaleX(1.06)}}
@keyframes e04Flag{0%,100%{transform:skewY(-5deg) scaleX(.86)}50%{transform:skewY(8deg) scaleX(1)}}
@keyframes e04Smoke{0%{opacity:0;transform:translate(0,2px) scale(.6)}25%{opacity:.58}100%{opacity:0;transform:translate(8px,-15px) scale(1.4)}}
@keyframes e04WorkRing{0%,100%{opacity:.45;transform:scale(.94)}50%{opacity:.9;transform:scale(1.06)}}
@media(prefers-reduced-motion:reduce){#app #view .e04-city-ambient>i,#app #view .e04-city-smoke{animation:none!important}#app #view .e04-city-water{opacity:.18}#app #view .e04-city-smoke{display:none!important}}
`;
document.head.appendChild(css);
function ambient(scene){
 if(scene.querySelector('.e04-city-ambient'))return;
 const layer=document.createElement('div');layer.className='e04-city-ambient';layer.setAttribute('aria-hidden','true');
 // Coordinates measured from the embedded 1280x720 BG02-R2, inside water / existing flag regions.
 for(const [kind,x,y] of [['water',32,92],['water',74,94],['water',96,67],['flag',35.1,8.8],['flag',65.1,8.8]]){
  const item=document.createElement('i');item.className='e04-city-'+kind;item.style.left=x+'%';item.style.top=y+'%';layer.appendChild(item);
 }
 scene.appendChild(layer);
}
function smoke(tile,id){
 if(id!=='nl_city_ironworks')return;
 attr(tile,'data-e04-smoke','1');
 if(!tile.querySelector('.e04-city-smoke')){const el=document.createElement('span');el.className='e04-city-smoke';el.setAttribute('aria-hidden','true');tile.appendChild(el);}
}
const u=s=>'url("'+s+'")';
const attr=(el,k,v)=>{if(v==null){if(el.hasAttribute(k))el.removeAttribute(k);}else if(el.getAttribute(k)!==String(v))el.setAttribute(k,String(v));};
const prop=(el,k,v,priority='')=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!==priority)el.style.setProperty(k,v,priority);};
let selected='', owner=null, previous=null, activeJob='', finished=new Map(), queued=false, finishTimer=0;
function snapshot(){ 
 const g=game, levels={...(g.buildings||{}),...(g.nlCity?.levels||{})};
 if(levels.palace!==undefined)levels.nl_city_hall=Math.max(Number(levels.nl_city_hall)||0,Number(levels.palace)||0);
 const job=g.nlCity?.construction;
 return {g,levels,job:job?.id?alias(job.id):'',jobKey:job?.id?String(job.id)+'|'+String(job.finishAt)+'|'+String(job.targetLevel):''};
}
function observeState(){
 const s=snapshot(), now=Date.now();
 if(owner!==s.g||!previous){owner=s.g;previous=s;selected='';finished.clear();clearTimeout(finishTimer);finishTimer=0;activeJob=s.job;return;}
 for(const [id,lv] of Object.entries(s.levels)){
  if(id==='palace'&&s.levels.nl_city_hall!==undefined)continue;
  if(Number.isFinite(lv)&&Number.isFinite(previous.levels[id])&&lv>previous.levels[id])finished.set(alias(id),now+3200);
 }
 const completedJob=activeJob && !s.job && finished.has(activeJob);
 activeJob=s.job;previous=s;
 // Re-render the existing city view once after the native job settles, so level and button text are not stale.
 if(completedJob && app.querySelector('#view [data-nl-city-panel]')) render();
 for(const [id,end] of finished)if(end<=now)finished.delete(id);
 clearTimeout(finishTimer);finishTimer=0;
 if(finished.size)finishTimer=setTimeout(schedule,Math.max(1,Math.min(...finished.values())-now+20));
}
function state(id){id=alias(id);return finished.has(id)?'complete':activeJob===id?'building':selected===id?'selected':null;}
function apply(){
 queued=false;
 if(typeof game==='undefined'||!game)return;
 observeState();
 const scene=app.querySelector('#view .city-visual');
 const desktop=window.matchMedia('(min-width:900px)').matches;
 if(scene&&desktop){
  attr(scene,'data-e04-modular-city','1');ambient(scene);
  prop(scene,'background-image',u(pack.background),'important');
  prop(scene,'background-size','contain','important');
  const aspect=16/9;
  const axis=(p,hor)=>{const d=p-50;return 'calc(50% '+(d<0?'-':'+')+' min('+Math.abs(d)+(hor?'cqw':'cqh')+', '+Math.abs(d)*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+'))';};
  for(const node of scene.querySelectorAll('.building[data-focus-building]')){
   const id=node.dataset.focusBuilding,key=alias(id), pos=mapPos[id],symbol=node.querySelector('.symbol');
   if(!pos||!symbol||!pack.sprites[key])continue;
   attr(node,'data-e04-map-art','1');
   // Override legacy palace card decorations without changing its native button.
   for(const [k,v] of [['background','transparent'],['background-image','none'],['border','0'],['box-shadow','none'],['backdrop-filter','none']])prop(node,k,v,'important');
   for(const [k,v] of [['background-size','contain'],['background-position','center bottom'],['background-repeat','no-repeat']])prop(symbol,k,v,'important');
   prop(node,'left',axis(pos[0],true),'important');prop(node,'top',axis(pos[1],false),'important');
   prop(node,'right','auto','important');prop(node,'bottom','auto','important');
   prop(node,'transform','translate(-50%, -86%)','important');
   prop(node,'width','min('+pos[2]+'cqw, '+(pos[2]*aspect)+'cqh)','important');
   prop(node,'--e04-art-h','min('+pos[3]+'cqh, '+(pos[3]/aspect)+'cqw)');
   // Cap the complete clickable box (including labels) in painted-map units.
   // Adjacent rows are 17% apart; reserve at least 2% clearance.
   const hitH=id==='palace'?25:id==='wall'||id==='walls'?9:15;
   prop(node,'--e04-hit-h','min('+hitH+'cqh, '+(hitH/aspect)+'cqw)');
   prop(node,'z-index',String(10+Math.round(pos[1])),'important');
   if(key==='walls'){attr(node,'data-e04-baked-wall','1');prop(symbol,'background-image','none','important');prop(symbol,'height','16px','important');}
   else {prop(symbol,'background-image',u(pack.sprites[key]),'important');prop(symbol,'height','var(--e04-art-h)','important');}
   attr(node,'data-e04-city-state',state(id));
  }
 }else if(scene){
  if(scene.hasAttribute('data-e04-modular-city')){
   scene.querySelector('.e04-city-ambient')?.remove();scene.removeAttribute('data-e04-modular-city');scene.style.removeProperty('background-image');scene.style.removeProperty('background-size');
   for(const node of scene.querySelectorAll('[data-e04-map-art]')){
    node.removeAttribute('data-e04-map-art');node.removeAttribute('data-e04-baked-wall');
    for(const key of ['left','top','right','bottom','transform','width','--e04-art-h','--e04-hit-h','z-index','background','background-image','border','box-shadow','backdrop-filter'])node.style.removeProperty(key);
    node.querySelector('.symbol')?.style.removeProperty('background-image');node.querySelector('.symbol')?.style.removeProperty('height');
    for(const k of ['background-size','background-position','background-repeat'])node.querySelector('.symbol')?.style.removeProperty(k);
   }
  }
  for(const node of scene.querySelectorAll('[data-focus-building]'))attr(node,'data-e04-city-state',state(node.dataset.focusBuilding));
 }
 for(const node of app.querySelectorAll('#view .nlcity-tile[data-nl-city-id]')){
  const id=alias(node.dataset.nlCityId),art=pack.sprites[id];if(!art)continue;
  attr(node,'data-e04-city-art','1');prop(node,'--e04-sprite',u(art));const visualState=state(id);attr(node,'data-e04-city-state',visualState);smoke(node,id);
  if(node.dataset.nlCityKind==='select'){
   let status=node.querySelector('.e04-city-status');
   if(visualState==='building'||visualState==='complete'){
    if(!status){status=document.createElement('span');status.className='e04-city-status';node.appendChild(status);}
    const label=visualState==='complete'?'HOÀN THÀNH · CẤP '+(previous.levels[id]??''):'ĐANG THI CÔNG';
    if(status.textContent!==label)status.textContent=label;
   }else if(status)status.remove();
  }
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
if(window.__P2_ENABLE_QA__)window.__NL_E04_CITY_QA__=Object.freeze({source:'BG02-R2',spriteIds:()=>Object.keys(pack.sprites),isActive:()=>!!app.querySelector('.city-visual[data-e04-modular-city="1"]'),state:id=>state(id),ambient:()=>[...app.querySelectorAll('.e04-city-ambient>i')].map(x=>x.className),sync:apply});
schedule();
})();
