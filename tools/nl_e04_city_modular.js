/* E04 city: one authored landscape, native transparent hotspots, existing management art.
 * No gameplay, economy, Save, or external asset requests. */
(()=>{
'use strict';
const pack=__NL_E04_CITY_PACK__,app=document.getElementById('app');
if(!app||!pack||pack.schema!==1)return;
// F03 reuses the exact embedded architecture derivatives without duplicating assets.
window.__NL_F03_ARCHITECTURE__=Object.freeze({...pack.sprites});
const alias=id=>({palace:'nl_city_hall',wall:'walls',warehouse:'nl_city_warehouse'}[id]||id);
// Fixed navigation zones on the original capital courtyard painting.
// Farm/mine and similar functions are labeled district shortcuts, not new painted structures.
const spots={"palace":[31,0,38,31,"10% 28%, 24% 15%, 35% 3%, 76% 2%, 91% 19%, 87% 38%, 98% 55%, 94% 82%, 81% 98%, 19% 98%, 0% 76%, 4% 52%"],"academy":[4,10,26,19,"0% 44%, 15% 30%, 32% 1%, 62% 0%, 79% 26%, 96% 43%, 100% 76%, 78% 98%, 29% 100%, 0% 82%"],"barracks":[70,10,29,21,"0% 40%, 16% 15%, 37% 28%, 50% 0%, 73% 18%, 94% 36%, 100% 78%, 86% 98%, 8% 100%"],"tavern":[3,29,25,20,"0% 30%, 23% 0%, 46% 10%, 58% 20%, 78% 14%, 97% 36%, 91% 86%, 70% 100%, 13% 93%, 0% 73%"],"market":[30,32,30,17,"0% 45%, 15% 13%, 35% 25%, 49% 0%, 65% 18%, 86% 8%, 100% 47%, 95% 86%, 77% 100%, 17% 93%"],"warehouse":[66,32,32,17,"0% 39%, 15% 24%, 37% 1%, 58% 12%, 72% 26%, 82% 15%, 99% 30%, 100% 80%, 79% 99%, 15% 93%"],"farm":[1,49,28,18,"0% 22%, 16% 4%, 45% 9%, 66% 0%, 89% 11%, 100% 53%, 94% 91%, 56% 100%, 12% 87%"],"mine":[30,49,21,15,"0% 50%, 21% 1%, 42% 0%, 57% 35%, 72% 10%, 90% 23%, 100% 82%, 79% 100%, 20% 92%"],"lumberyard":[59,49,30,15,"0% 35%, 20% 4%, 47% 0%, 64% 22%, 83% 12%, 100% 53%, 94% 91%, 70% 100%, 10% 86%"],"wall":[40,65,24,31,"0% 14%, 18% 0%, 73% 0%, 100% 16%, 98% 42%, 84% 49%, 86% 91%, 64% 100%, 14% 95%, 5% 56%"],"walls":[66,65,33,22,"0% 22%, 30% 17%, 49% 8%, 77% 3%, 90% 0%, 100% 17%, 99% 56%, 75% 65%, 49% 80%, 24% 89%, 0% 100%"]};
const names={"palace":"Thành Chính","academy":"Học Viện","barracks":"Doanh Trại","tavern":"Tửu Quán","market":"Chợ","warehouse":"Kho","farm":"Nông Trại","mine":"Mỏ","lumberyard":"Xưởng Gỗ","wall":"Cổng Thành","walls":"Tường Thành"};
const css=document.createElement('style');css.dataset.e04CityVfx='1';
css.textContent=`
#app #rc-bottom-dock [data-e04-build-dock]{position:absolute;right:3px;top:2px;z-index:3;font:700 10px/1.1 "Be Vietnam Pro",sans-serif;color:#ffe7a2;background:#552b17;border:1px solid #d9a65c;border-radius:4px;padding:2px 3px;font-variant-numeric:tabular-nums;pointer-events:none}
#app #view .city-visual [data-e04-build-open]{position:absolute;bottom:7px;left:7px;z-index:14;max-width:75%;padding:6px 8px 9px;display:flex;align-items:center;gap:8px;background:#281a1cf2;border:1px solid #d1a75d;border-radius:5px;color:#f9e6bb;font:600 11px/1.2 "Be Vietnam Pro",sans-serif;cursor:pointer;text-align:left;overflow:hidden}
#app #view .city-visual [data-e04-build-open]>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#app #view .city-visual [data-e04-build-open]>b{color:#fff2ac;font-variant-numeric:tabular-nums;flex-shrink:0}
#app #view .city-visual [data-e04-build-open]>i{position:absolute;bottom:0;left:0;height:3px;background:#d9b76b}
#app #view .e04-detail-phase{font-variant-numeric:tabular-nums}

@media(min-width:900px){
#app #view .city-visual[data-e04-modular-city="1"]{container-type:size;isolation:isolate;background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important;background-color:#241e1b!important}
#app #view .city-visual[data-e04-modular-city="1"]::before,#app #view .city-visual[data-e04-modular-city="1"]::after{display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]{display:flex!important;align-items:center!important;justify-content:center!important;gap:0!important;overflow:visible!important;box-sizing:border-box!important;cursor:pointer}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] .symbol,
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] small{display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]::before,
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]::after{content:none!important;display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot] b{display:none!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]:is(:hover,:focus,:focus-visible,.selected,.chosen){outline:0!important;border:0!important;box-shadow:none!important;filter:none!important;background:transparent!important}
#app #view .city-visual[data-e04-modular-city="1"] .building[data-e04-hotspot]:focus-visible .e04-glow{opacity:1!important}
#app #view .city-visual .building[data-e04-hotspot] .e04-glow{
 position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .18s;filter:drop-shadow(0 0 4px #ffdc79) drop-shadow(0 0 9px #ffac35);
}
#app #view .city-visual .building[data-e04-hotspot] .e04-glow i{
 position:absolute;inset:0;display:block!important;background-repeat:no-repeat;clip-path:var(--e04-mask);filter:brightness(1.32) saturate(1.15);
}
#app #view .city-visual .building[data-e04-hotspot]:is(:hover,:focus-visible) .e04-glow{opacity:.65}
#app #view .city-visual .building[data-e04-hotspot][data-e04-city-state="selected"] .e04-glow{opacity:1}
#app #view .city-visual .building[data-e04-hotspot][data-e04-city-state="building"] .e04-glow{opacity:1;animation:e04MaskBuild 1.6s ease-in-out infinite}
#app #view .city-visual .building[data-e04-hotspot][data-e04-city-state="complete"] .e04-glow{opacity:1;animation:e04MaskFinish 3.2s ease-out}
@keyframes e04MaskBuild{0%,100%{opacity:.45}50%{opacity:1;filter:drop-shadow(0 0 5px #ffe7a0) drop-shadow(0 0 15px #ffad30)}}
@keyframes e04MaskFinish{0%{opacity:.6}25%{opacity:1;filter:drop-shadow(0 0 8px #fff5cf) drop-shadow(0 0 20px #ffe0a0)}100%{opacity:.35}}
}
@media(prefers-reduced-motion:reduce){.e04-glow{animation:none!important;transition:none!important}}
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
const backgroundUrl=artUrl(pack.background);
function buildCountdown(job,now=Date.now()){
 if(!job?.id||!Number.isFinite(job.finishAt)||!Number.isFinite(job.startedAt))return null;
 const seconds=Math.max(0,Math.ceil((job.finishAt-now)/1000)),span=Math.max(1,job.finishAt-job.startedAt);
 const pad=n=>String(n).padStart(2,'0'),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
 return {id:job.id,targetLevel:job.targetLevel,seconds,text:(hours?pad(hours)+':':'')+pad(minutes)+':'+pad(seconds%60),percent:Math.max(0,Math.min(100,100*(now-job.startedAt)/span))};
}
function setBuildText(node,value){if(node.textContent!==value)node.textContent=value;}
function renderBuildReadout(scene){
 const job=game.nlCity?.construction,quote=buildCountdown(job);
 const nav=app.querySelector('#rc-bottom-dock .nav[data-tab="city"]');
 let dock=nav?.querySelector('[data-e04-build-dock]');
 let button=scene?.querySelector('[data-e04-build-open]');
 if(!quote){dock?.remove();button?.remove();return;}
 const label=NL_CITY_CATALOG.buildings.find(b=>b.id===alias(quote.id))?.name||BUILDINGS[quote.id]?.name||quote.id;
 if(nav){
  if(!dock){dock=document.createElement('span');dock.dataset.e04BuildDock='1';dock.dataset.e04BuildReadout='1';dock.setAttribute('aria-hidden','true');nav.append(dock);}
  dock.title='Đang xây '+label+' → cấp '+quote.targetLevel+' · Còn '+quote.text;
  setBuildText(dock,quote.text);
 }
 if(scene){
  if(!button){button=document.createElement('button');button.type='button';button.dataset.e04BuildOpen='1';button.dataset.e04BuildReadout='1';button.innerHTML='<span></span><b></b><i aria-hidden="true"></i>';scene.append(button);}
  button.dataset.e04Building=quote.id;button.title='Xem công trình đang xây';
  setBuildText(button.firstElementChild,'Đang xây · '+label+' → cấp '+quote.targetLevel);
  setBuildText(button.querySelector('b'),quote.text);
  const width=quote.percent.toFixed(1)+'%';if(button.querySelector('i').style.width!==width)button.querySelector('i').style.width=width;
 }
}
const attr=(el,k,v)=>{if(v==null){if(el.hasAttribute(k))el.removeAttribute(k);}else if(el.getAttribute(k)!==String(v))el.setAttribute(k,String(v));};
const prop=(el,k,v,priority='')=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!==priority)el.style.setProperty(k,v,priority);};
const cityPages=new Map();
const atlasBrowse={group:'all',status:'all',query:''};
const atlasKey=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
window.__NL_CITY_ATLAS_FILTER__=(status='all')=>{
 if(!['all','upgrade','building','harvest','collect','locked','max'].includes(status))return false;
 atlasBrowse.group='all';atlasBrowse.status=status;atlasBrowse.query='';cityPages.clear();schedule();return true;
};
for(const type of ['input','change'])document.addEventListener(type,ev=>{
 const target=ev.target,field=target?.hasAttribute?.('data-nlux-atlas-query')?'query':target?.hasAttribute?.('data-nlux-atlas-group')?'group':target?.hasAttribute?.('data-nlux-atlas-status')?'status':'';
 if(!field||!target.closest('[data-nlux-city-atlas]')||atlasBrowse[field]===target.value)return;
 atlasBrowse[field]=target.value;cityPages.clear();schedule();
});
let selected='', selectedSpot='', owner=null, previous=null, activeJob='', finished=new Map(), queued=false, finishTimer=0,cityObserver=null,cityPasses=0;
function snapshot(){ 
 const g=game, levels={...(g.buildings||{}),...(g.nlCity?.levels||{})};
 if(levels.palace!==undefined)levels.nl_city_hall=Math.max(Number(levels.nl_city_hall)||0,Number(levels.palace)||0);
 const job=g.nlCity?.construction;
 return {g,levels,job:job?.id?alias(job.id):'',jobKey:job?.id?String(job.id)+'|'+String(job.finishAt)+'|'+String(job.targetLevel):''};
}
function observeState(){
 const s=snapshot(), now=Date.now();
 if(owner!==s.g||!previous){owner=s.g;previous=s;selected='';selectedSpot='';cityPages.clear();finished.clear();clearTimeout(finishTimer);finishTimer=0;activeJob=s.job;return;}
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
function paginateCity(){
 const root=app.querySelector('#view [data-nl-city-panel]');
 if(!root)return;
 const groups=Array.from(root.querySelectorAll('.nlcity-grid'));
 const adaptive=root.matches('[data-nlux-city-atlas]')&&app.dataset.nluxCityMode==='atlas'&&matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches;
 const dto=adaptive?window.__NL_CITY_PRESENTATION_BRIDGE__?.adaptiveView?.():null;
 const rows=dto?new Map([...dto.buildings.map(b=>[b.id,{b,legacy:false}]),...dto.legacy.map(b=>[b.id,{b,legacy:true}])]):null;
 if(adaptive)for(const field of ['group','status','query']){
  const control=root.querySelector('[data-nlux-atlas-'+field+']');if(control&&control.value!==atlasBrowse[field])control.value=atlasBrowse[field];
 }
 let matchesTotal=0;
 for(const [index,grid] of groups.entries()){
  const all=Array.from(grid.querySelectorAll(':scope > .nlcity-tile'));
  if(rows)for(const tile of all){
   const row=rows.get(tile.dataset.nlCityId);if(!row)continue;
   const flags=NLCityPanel.adaptiveFlags(row.b,dto,row.legacy);
   attr(tile,'data-nlux-city-flags',flags.join(' '));
   const state=tile.querySelector('.nlux-atlas-state'),label=NLCityPanel.adaptiveStatus(flags,row.legacy);if(state&&state.textContent!==label)state.textContent=label;
  }
  const tiles=adaptive?all.filter(t=>(atlasBrowse.group==='all'||t.dataset.nluxCityGroup===atlasBrowse.group)&&(atlasBrowse.status==='all'||String(t.dataset.nluxCityFlags||'').split(' ').includes(atlasBrowse.status))&&(!atlasBrowse.query||atlasKey(t.querySelector('b')?.textContent+' '+t.dataset.nlCityId).includes(atlasKey(atlasBrowse.query)))):all;
  matchesTotal+=tiles.length;
  const size=9,total=Math.max(1,Math.ceil(tiles.length/size));
  const key='city-grid-'+index;
  let page=Math.min(total-1,Math.max(0,cityPages.get(key)||0));
  const selectedIndex=tiles.findIndex(t=>t.getAttribute('aria-pressed')==='true');
  if(!cityPages.has(key)&&selectedIndex>=0)page=Math.floor(selectedIndex/size);
  const visible=new Set(tiles.slice(page*size,(page+1)*size));
  for(const tile of all)attr(tile,'data-e04-page-hidden',visible.has(tile)?null:'1');
  attr(grid,'data-nlux-empty',adaptive&&!tiles.length?'1':null);
  let pager=root.querySelector('.e04-city-pager[data-e04-city-grid="'+key+'"]');
  const empty=grid.parentElement.querySelector('[data-nlux-atlas-empty="'+key+'"]');
  if(adaptive&&!tiles.length){
   if(!empty){const info=document.createElement('p');info.className='nlux-atlas-empty';info.dataset.nluxAtlasEmpty=key;info.textContent='Không có công trình phù hợp.';grid.after(info);}
  }else empty?.remove();
  if(total<=1){if(pager)pager.hidden=true;continue;}
  if(!pager?.matches('.e04-city-pager')){
   pager=document.createElement('div');pager.className='e04-city-pager';pager.dataset.e04CityGrid=key;
   pager.innerHTML='<button type="button" data-e04-city-page="-1">Trước</button><span></span><button type="button" data-e04-city-page="1">Sau</button>';
   grid.after(pager);
  }
  if(adaptive&&pager.nextElementSibling!==grid)grid.before(pager);
  else if(!adaptive&&grid.nextElementSibling!==pager)grid.after(pager);
  pager.hidden=false;
  const label='Trang '+(page+1)+'/'+total+' · '+tiles.length+' công trình';
  if(pager.querySelector('span').textContent!==label)pager.querySelector('span').textContent=label;
  pager.firstElementChild.disabled=page===0;pager.lastElementChild.disabled=page===total-1;
 }
 const count=root.querySelector('[data-nlux-atlas-count]');if(adaptive&&count){const total=root.querySelectorAll('[data-nl-city-kind="select"]').length;const label=matchesTotal+'/'+total+' công trình phù hợp';if(count.textContent!==label)count.textContent=label;}
}
function apply(){
 queued=true;
 try{
 if(typeof game==='undefined'||!game)return;
 cityPasses++;
 observeState();
 // Keep native completion observation even offscreen, but do not scan or
 // decorate absent city DOM on unrelated routes.
 if(!app.querySelector('#view .city-visual,#view #detail-building,#view [data-nl-city-panel]'))return;
 if(window.matchMedia('(min-width:1000px)').matches)paginateCity();
 else{
  // Desktop-only pagination must not leave stale hidden tiles on a narrow viewport.
  for(const tile of app.querySelectorAll('#view .nlcity-tile[data-e04-page-hidden]'))attr(tile,'data-e04-page-hidden',null);
  for(const pager of app.querySelectorAll('#view .e04-city-pager'))pager.remove();
 }
 const scene=app.querySelector('#view .city-visual'),desktop=window.matchMedia('(min-width:900px)').matches;
 renderBuildReadout(scene);
 // The map remains locked; use only the selected native building's exact existing asset in management.
 const legacyDetail=app.querySelector('#view #detail-building');
 if(legacyDetail){
  const label=legacyDetail.querySelector('.rc-v3-building-overview h3,h3')?.textContent||'';
  const id=/nông|ruộng|điền/i.test(label)?'farm':/chợ/i.test(label)?'market':/mỏ/i.test(label)?'mine':/quân sư|học viện/i.test(label)?'academy':/doanh trại/i.test(label)?'barracks':/thành chính/i.test(label)?'palace':/tường thành|cổng thành/i.test(label)?'walls':/kho/i.test(label)?'warehouse':/lâm trại|xưởng gỗ/i.test(label)?'lumberyard':/tửu quán/i.test(label)?'tavern':selectedSpot||selected;
  const art=pack.sprites[alias(id)]||pack.sprites[id];
  if(art&&id){attr(legacyDetail,'data-e04-legacy-art',id);prop(legacyDetail,'--e04-legacy-sprite',artUrl(art));}
  else{attr(legacyDetail,'data-e04-legacy-art',null);legacyDetail.style.removeProperty('--e04-legacy-sprite');}
 }
 if(scene&&desktop){
  attr(scene,'data-e04-modular-city','1');
  // Bind the large background only once per mounted scene. All hotspots
  // reuse the same inherited CSS image instead of copying its data URI.
  if(!scene.style.getPropertyValue('--e04-shared-background'))scene.style.setProperty('--e04-shared-background',backgroundUrl);
  prop(scene,'background-image','var(--e04-shared-background)','important');prop(scene,'background-size','contain','important');
  const adaptive=scene.closest('[data-nlux-rebuild="city-r3"]');
  const cityView=adaptive?window.__NL_CITY_PRESENTATION_BRIDGE__?.adaptiveView?.():null,rows=cityView?new Map(cityView.buildings.map(b=>[b.id,b])):null;
  const aspect=1672/941;
  const dim=(p,hor)=>'min('+p+(hor?'cqw':'cqh')+', '+p*(hor?aspect:1/aspect)+(hor?'cqh':'cqw')+')';
  const axis=(p,hor)=>'calc(50% '+(p<50?'-':'+')+' '+dim(Math.abs(p-50),hor)+')';
  for(const id of Object.keys(spots)){
   if(scene.querySelector('.building[data-focus-building="'+id+'"]'))continue;
   const n=document.createElement('button');n.type='button';n.className='building';n.dataset.focusBuilding=id;n.dataset.e04Proxy='1';scene.appendChild(n);
  }
  for(const node of scene.querySelectorAll('.building[data-focus-building]')){
   const id=node.dataset.focusBuilding,spot=spots[id];if(!spot)continue;
   const [x,y,w,h,mask]=spot,phase=state(id);
   attr(node,'data-e04-hotspot','1');attr(node,'aria-label',names[id]);attr(node,'title',names[id]);
   attr(node,'data-e04-city-state',phase==='selected'&&selectedSpot&&selectedSpot!==id?null:phase);
   for(const [k,v] of [['position','absolute'],['left',axis(x+w/2,true)],['top',axis(y+h/2,false)],['right','auto'],['bottom','auto'],['transform','translate(-50%, -50%)'],['width',dim(w,true)],['height',dim(h,false)],['min-width','0'],['min-height','0'],['max-width','none'],['max-height','none'],['margin','0'],['padding','0'],['box-sizing','border-box'],['border','0'],['background','transparent'],['background-image','none'],['box-shadow','none'],['backdrop-filter','none'],['filter','none'],['z-index','10']])prop(node,k,v,'important');
   const symbol=node.querySelector('.symbol');if(symbol)prop(symbol,'display','none','important');
   let glow=node.querySelector('.e04-glow');
   if(!glow){glow=document.createElement('span');glow.className='e04-glow';glow.setAttribute('aria-hidden','true');glow.appendChild(document.createElement('i'));node.appendChild(glow);}
   const image=glow.firstElementChild;
   prop(image,'--e04-mask','polygon('+mask+')');prop(image,'background-image','var(--e04-shared-background)');
   prop(image,'background-size',(10000/w)+'% '+(10000/h)+'%');prop(image,'background-position',(100*x/(100-w))+'% '+(100*y/(100-h))+'%');
   if(cityView){
    const row=rows.get(alias(id)),level=row?.level??cityView.legacyLevels[id==='wall'?'walls':id];
    const flags=row?NLCityPanel.adaptiveFlags(row,cityView):[],flag=phase==='building'?'building':flags.includes('harvest')?'harvest':flags.includes('locked')?'locked':flags.includes('upgrade')?'upgrade':'';
    let label=node.querySelector('.nlux-city-level');
    if(!label){label=document.createElement('span');label.className='nlux-city-level';label.setAttribute('aria-hidden','true');node.append(label);}
    const text=flag==='building'?'Đang xây':flag==='locked'?'Chưa mở':level==null?'':(level?'Cấp '+level:'Chưa xây')+(flag==='upgrade'?' ↑':flag==='harvest'?' •':'');
    if(label.textContent!==text)label.textContent=text;
    attr(label,'data-nlux-city-flag',flag||null);label.hidden=!text;
    attr(node,'aria-label',names[id]+(text?' · '+text:''));
   }
  }
 }else if(scene){
  if(scene.hasAttribute('data-e04-modular-city')){
   for(const n of scene.querySelectorAll('[data-e04-proxy]'))n.remove();
   for(const n of scene.querySelectorAll('.e04-glow,.nlux-city-level'))n.remove();
   scene.removeAttribute('data-e04-modular-city');scene.style.removeProperty('background-image');scene.style.removeProperty('background-size');scene.style.removeProperty('--e04-shared-background');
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
   const quote=buildCountdown(job);
   const label=phase==='complete'?'HOÀN THÀNH · CẤP '+(previous.levels[id]??''):'ĐANG THI CÔNG · CÒN '+(quote?.text||'00:00');
   if(phase==='building'&&quote){line.dataset.e04BuildSeconds=String(quote.seconds);line.dataset.e04BuildReadout='1';}else{delete line.dataset.e04BuildSeconds;delete line.dataset.e04BuildReadout;}
   if(line.textContent!==label)line.textContent=label;
  }else if(line)line.remove();
 }
 for(const node of app.querySelectorAll('#view .nlcity-tile[data-nl-city-id]')){
  const id=alias(node.dataset.nlCityId),art=pack.sprites[id];
  if(art){attr(node,'data-e04-city-art','1');prop(node,'--e04-sprite',artUrl(art));}
  const visualState=state(id);attr(node,'data-e04-city-state',visualState);if(art)smoke(node,id);
  if(node.dataset.nlCityKind==='select'){
   let status=node.querySelector('.e04-city-status');
   if(visualState==='building'||visualState==='complete'){
    if(!status){status=document.createElement('span');status.className='e04-city-status';node.appendChild(status);}
    const quote=buildCountdown(game.nlCity?.construction);
    const label=visualState==='complete'?'HOÀN THÀNH · CẤP '+(previous.levels[id]??''):'CÒN '+(quote?.text||'00:00');
    if(status.textContent!==label)status.textContent=label;
   }else if(status)status.remove();
  }
 }
 }finally{cityObserver?.takeRecords();queued=false;}
}
function schedule(){if(!queued){queued=true;if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('city',20,apply);else requestAnimationFrame(apply);}}
document.addEventListener('click',ev=>{
 const open=ev.target.closest?.('[data-e04-build-open]');
 if(open){
  ev.preventDefault();ev.stopImmediatePropagation();
  const job=game.nlCity?.construction;
  if(job?.native){window.__NL_PLAYER_GUIDE_REVEAL__?.('city','.city-visual');requestAnimationFrame(()=>requestAnimationFrame(()=>app.querySelector('[data-focus-building="'+job.id+'"]')?.click()));}
  else if(job&&window.__NL_PLAYER_GUIDE_CITY__?.(job.id))requestAnimationFrame(()=>requestAnimationFrame(()=>window.__NL_PLAYER_GUIDE_REVEAL__?.('city','[data-nl-city-detail="'+job.id+'"]')));
  return;
 }
 const pageButton=ev.target.closest?.('[data-e04-city-page]');
 if(pageButton&&!pageButton.disabled){
  ev.preventDefault();ev.stopImmediatePropagation();
  const pager=pageButton.closest('.e04-city-pager'),key=pager.dataset.e04CityGrid;
  const shown=Number(pager.querySelector('span').textContent.match(/\d+/)?.[0]||1)-1;
  cityPages.set(key,shown+Number(pageButton.dataset.e04CityPage));schedule();return;
 }
 const node=ev.target.closest?.('#app #view .city-visual [data-focus-building],#app #view .nlcity-tile[data-nl-city-kind="select"]');
 if(!node||node.disabled)return;
 const id=node.dataset.focusBuilding||node.dataset.nlCityId;
 selected=alias(id);selectedSpot=node.dataset.focusBuilding||Object.keys(spots).find(k=>alias(k)===selected)||'';
 if(node.dataset.e04Proxy){
  ev.preventDefault();ev.stopImmediatePropagation();
  const map=node.closest('.city-visual');
  const native=(id==='wall'||id==='walls')&&map?.querySelector('[data-focus-building="'+(id==='wall'?'walls':'wall')+'"]:not([data-e04-proxy])');
  if(native){native.click();selected=alias(id);selectedSpot=id;}
  else{
   const chooser=document.querySelector('#nl-screen-select');
   const option=chooser&&Array.from(chooser.options).find(o=>o.textContent.includes('Quản lý thành trì'));
   if(option){chooser.value=option.value;chooser.dispatchEvent(new Event('change',{bubbles:true}));}
   const tile=Array.from(app.querySelectorAll('[data-nl-city-kind="select"]')).find(n=>n.dataset.nlCityId===alias(id));
   if(tile)tile.click();
   selected=alias(id);selectedSpot=id;
  }
 }
 schedule();
},true);
cityObserver=new MutationObserver(records=>{
 if(records.some(r=>r.target===app||r.target.closest?.('#view .city-visual,#view #detail-building,#view [data-nl-city-panel]')||r.target.id==='view'))schedule();
});
cityObserver.observe(app,{childList:true,subtree:true});
window.addEventListener('resize',schedule,{passive:true});
const priorRender=render;render=function(){const result=priorRender.apply(this,arguments);schedule();return result;};
const priorTick=tick;tick=function(){const result=priorTick.apply(this,arguments);schedule();return result;};
if(window.__P2_ENABLE_QA__)window.__NL_E04_CITY_QA__=Object.freeze({source:'E04-APPROVED-BUILDING-MASKS',spriteIds:()=>Object.keys(pack.sprites),isActive:()=>!!app.querySelector('.city-visual[data-e04-modular-city="1"]'),state:id=>state(id),ambient:()=>[...app.querySelectorAll('.e04-city-ambient>i')].map(x=>x.className),sync:apply,buildCountdown,metrics:()=>({cityPasses,pending:queued})});
schedule();
})();
