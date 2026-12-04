/* E04 city: one authored landscape, native transparent hotspots, existing management art.
 * No gameplay, economy, Save, or external asset requests. */
(()=>{
'use strict';
const pack=__NL_E04_CITY_PACK__,app=document.getElementById('app');
if(!app||!pack||pack.schema!==1)return;
const alias=id=>({palace:'nl_city_hall',wall:'walls',warehouse:'nl_city_warehouse'}[id]||id);
// Fixed navigation zones on the original capital courtyard painting.
// Farm/mine and similar functions are labeled district shortcuts, not new painted structures.
const spots={palace:[26,23],academy:[63,28],barracks:[11,18],tavern:[72,38],market:[89,29],farm:[37,67],mine:[86,58],lumberyard:[13,53],warehouse:[66,69],wall:[48,25],walls:[48,36]};
const css=document.createElement('style');css.dataset.e04CityVfx='1';
css.textContent=`
@media(min-width:900px){
#app #view .city-visual[data-e04-modular-city="1"]{container-type:size;isolation:isolate;background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important;background-color:#241e1b!important}
#app #view .city-visual[data-e04-modular-city="1"]::before,#app #view .city-visual[data-e04-modular-city="1"]::after{display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]{display:flex!important;align-items:center!important;justify-content:center!important;gap:0!important;overflow:visible!important;box-sizing:border-box!important;cursor:pointer}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] .symbol,
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] small{display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]::before,
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]::after{content:none!important;display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] b{
 display:block!important;pointer-events:none!important;white-space:nowrap!important;max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;
 font:600 12px/1.2 "Be Vietnam Pro",sans-serif!important;color:#fff0cc!important;
 text-shadow:0 1px 3px #1b130f!important;background:#2b211ed9!important;
 border:1px solid #d2b67f99!important;border-radius:3px!important;padding:3px 6px!important;
}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]:is(:hover,:focus-visible,[data-e04-city-state="selected"]) b{
 color:#fff9e8!important;border-color:#ffe4a1!important;box-shadow:0 0 10px #ffda7baa!important;
}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot][data-e04-city-state="building"] b{animation:e04CityBuild 1.7s ease-in-out infinite}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot][data-e04-city-state="complete"] b{animation:e04CityFinish 3.2s ease-out}
}
#app #view .nlcity-tile[data-e04-city-art]{display:grid!important;grid-template-columns:42px minmax(0,1fr)!important;column-gap:5px!important;align-content:center}
#app #view .nlcity-tile[data-e04-city-art]::before{content:"";grid-row:1/4;width:42px;height:42px;align-self:center;background:var(--e04-sprite) center/contain no-repeat;pointer-events:none}
#app #view .nlcity-tile[data-e04-city-art]>*{grid-column:2}
#app #view .nlcity-detail[data-e04-detail-art]::before{content:"";display:block;height:76px;background:var(--e04-detail-sprite) center/contain no-repeat;pointer-events:none}
#app #view .nlcity-tile[data-e04-city-state="selected"]{outline:1px solid #dfc084!important}
#app #view .nlcity-tile[data-e04-city-state="building"]{outline:1px dashed #dfc084!important;animation:e04CityBuild 1.7s infinite}
#app #view .nlcity-tile[data-e04-city-state="complete"]{outline:2px solid #ffe2a0!important;animation:e04CityFinish 3.2s ease-out!important}
#app #view .e04-city-status,#app #view .e04-detail-phase{color:#ffe0a0;font-size:10px;font-weight:600}
@keyframes e04CityBuild{0%,100%{box-shadow:0 0 0 #eec77a00}50%{box-shadow:0 0 10px #eec77a88}}
@keyframes e04CityFinish{0%{box-shadow:0 0 3px #ffe1a2}35%{box-shadow:0 0 14px #ffe1a2}100%{box-shadow:0 0 0 #ffe1a200}}
@media(prefers-reduced-motion:reduce){#app #view [data-e04-city-state],#app #view [data-e04-city-state] b{animation:none!important}}
`;
document.head.appendChild(css);
function smoke(tile,id){
 if(id!=='nl_city_ironworks')return;
 attr(tile,'data-e04-smoke','1');
 if(!tile.querySelector('.e04-city-smoke')){const el=document.createElement('span');el.className='e04-city-smoke';el.setAttribute('aria-hidden','true');tile.appendChild(el);}
}
const artUrl=s=>'url("'+s+'")';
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
 queued=false;if(typeof game==='undefined'||!game)return;
 observeState();
 const scene=app.querySelector('#view .city-visual'),desktop=window.matchMedia('(min-width:900px)').matches;
 if(scene&&desktop){
  attr(scene,'data-e04-modular-city','1');
  prop(scene,'background-image',artUrl(pack.background),'important');prop(scene,'background-size','contain','important');
  const aspect=1400/788;
  const dim=(p,hor)=>'min('+p+(hor?'cqw':'cqh')+', '+p*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+')';
  const axis=(p,hor)=>'calc(50% '+(p<50?'-':'+')+' '+dim(Math.abs(p-50),hor)+')';
  for(const node of scene.querySelectorAll('.building[data-focus-building]')){
   const id=node.dataset.focusBuilding,spot=spots[id];if(!spot)continue;
   attr(node,'data-e04-hotspot','1');attr(node,'data-e04-city-state',state(id));
   for(const [k,v] of [['left',axis(spot[0],true)],['top',axis(spot[1],false)],['right','auto'],['bottom','auto'],['transform','translate(-50%, -50%)'],['width',dim(12,true)],['height',dim(8,false)],['min-width','0'],['min-height','0'],['max-width','none'],['max-height','none'],['margin','0'],['padding','0'],['box-sizing','border-box'],['border','0'],['background','transparent'],['background-image','none'],['box-shadow','none'],['backdrop-filter','none'],['filter','none'],['z-index','10']])prop(node,k,v,'important');
   const symbol=node.querySelector('.symbol');if(symbol)prop(symbol,'display','none','important');
  }
 }else if(scene){
  if(scene.hasAttribute('data-e04-modular-city')){
   scene.removeAttribute('data-e04-modular-city');scene.style.removeProperty('background-image');scene.style.removeProperty('background-size');
   for(const node of scene.querySelectorAll('[data-e04-hotspot]')){
    node.removeAttribute('data-e04-hotspot');for(const k of ['left','top','right','bottom','transform','width','height','min-width','min-height','max-width','max-height','margin','padding','box-sizing','border','background','background-image','box-shadow','backdrop-filter','filter','z-index'])node.style.removeProperty(k);
    node.querySelector('.symbol')?.style.removeProperty('display');
   }
  }
  for(const node of scene.querySelectorAll('[data-focus-building]'))attr(node,'data-e04-city-state',state(node.dataset.focusBuilding));
 }
 for(const detail of app.querySelectorAll('#view .nlcity-detail[data-nl-city-detail]')){
  const id=alias(detail.dataset.nlCityDetail),art=pack.sprites[id],phase=state(id);
  if(art){attr(detail,'data-e04-detail-art','1');prop(detail,'--e04-detail-sprite',artUrl(art));}
  let line=detail.querySelector('.e04-detail-phase');
  if(phase==='building'||phase==='complete'){
   if(!line){line=document.createElement('div');line.className='e04-detail-phase';detail.querySelector('h3')?.after(line);}
   const job=game.nlCity?.construction;
   const seconds=job?Math.max(0,Math.ceil((job.finishAt-Date.now())/1000)):0;
   const label=phase==='complete'?'HOÀN THÀNH · CẤP '+(previous.levels[id]??''):'ĐANG THI CÔNG · CÒN '+seconds+' GIÂY';
   if(line.textContent!==label)line.textContent=label;
  }else if(line)line.remove();
 }
 for(const node of app.querySelectorAll('#view .nlcity-tile[data-nl-city-id]')){
  const id=alias(node.dataset.nlCityId),art=pack.sprites[id];if(!art)continue;
  attr(node,'data-e04-city-art','1');prop(node,'--e04-sprite',artUrl(art));const visualState=state(id);attr(node,'data-e04-city-state',visualState);smoke(node,id);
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
if(window.__P2_ENABLE_QA__)window.__NL_E04_CITY_QA__=Object.freeze({source:'E04-PAINTED-HOTSPOTS',spriteIds:()=>Object.keys(pack.sprites),isActive:()=>!!app.querySelector('.city-visual[data-e04-modular-city="1"]'),state:id=>state(id),ambient:()=>[...app.querySelectorAll('.e04-city-ambient>i')].map(x=>x.className),sync:apply});
schedule();
})();
