/* === R5: single ordered presentation-frame coordinator. UI only. === */
(()=>{
 if(window.__NL_UI_FRAME__)return;
 const jobs=new Map(),samples=Object.create(null);
 let frame=0,flushing=false,frames=0,lastMs=0,lastOrder=[],maxMs=0;
 function request(){if(!frame&&!flushing)frame=requestAnimationFrame(flush);}
 function enqueue(key,priority,run){jobs.set(key,{key,priority,run});request();}
 function flush(){
  frame=0;flushing=true;frames++;const start=performance.now(),seen=new Set();lastOrder=[];
  try{
   // Jobs raised by an earlier phase run in the same frame. A requeued
   // already-run phase waits for the next frame, preventing observer loops.
   while(true){
    const job=[...jobs.values()].filter(x=>!seen.has(x.key)).sort((a,b)=>a.priority-b.priority)[0];
    if(!job)break;jobs.delete(job.key);seen.add(job.key);lastOrder.push(job.key);
    const at=performance.now();
    try{job.run();}catch(error){console.error('R5 UI phase '+job.key,error);window.dispatchEvent(new ErrorEvent('error',{error,message:String(error)}));}
    const ms=performance.now()-at,old=samples[job.key]||{count:0,maxMs:0};
    samples[job.key]={count:old.count+1,lastMs:Math.round(ms*10)/10,maxMs:Math.max(old.maxMs,Math.round(ms*10)/10)};
   }
  }finally{lastMs=Math.round((performance.now()-start)*10)/10;maxMs=Math.max(maxMs,lastMs);flushing=false;if(jobs.size)request();}
 }
 const api={enqueue};
 if(window.__P2_ENABLE_QA__)api.metrics=()=>({frames,pending:[...jobs.keys()],lastMs,maxMs,lastOrder:[...lastOrder],jobs:structuredClone(samples)});
 window.__NL_UI_FRAME__=Object.freeze(api);
})();
/* === NL-WINDOW-UI-V2: semantic screens, no per-word atomization === */
(()=>{'use strict';
 const view=document.getElementById('view');
 const main=view?.closest('.main');
 if(!view||!main||document.getElementById('nl-screen-toolbar'))return;
 const bar=document.createElement('div');
 bar.id='nl-screen-toolbar';bar.className='nl-screen-toolbar';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Điều khiển cửa sổ Ngọa Long');
 bar.innerHTML='<strong id="nl-screen-title" class="nl-screen-title">Thành Trì</strong><span id="nl-screen-caption" class="nl-screen-caption">Một màn hình · một cửa sổ · bấm để chuyển mục</span><div class="nl-screen-ctrl"><select id="nl-screen-select" aria-label="Chọn trang trong chức năng"></select><button id="nl-screen-prev" type="button" title="Trang trước">◀</button><span id="nl-screen-count" class="nl-screen-count">1/1</span><button id="nl-screen-next" type="button" title="Trang sau">▶</button></div>';
 main.insertBefore(bar,view);
 const chooser=bar.querySelector('#nl-screen-select');
 const prev=bar.querySelector('#nl-screen-prev');const next=bar.querySelector('#nl-screen-next');
 const count=bar.querySelector('#nl-screen-count');const title=bar.querySelector('#nl-screen-title');
 // Imperial UI: UI-only page families, no save state or transaction hooks.
 const screenFamily={heroes:'E01',equipment:'E02',city:'E04',formation:'E05',barracks:'E05',tech:'E05',campaign:'E05',world:'E06',tower:'E06',arena:'E06',nation:'E06',quests:'E06',replays:'E06',journal:'E06',settings:'E06'};
 const hidden='nl-pane-hidden';const pageIndex=Object.create(null),pageKey=Object.create(null),preferredPageKey=Object.create(null);
 // User-selected pages and guide-requested temporary pages have different lifetimes.
 let requestedResumeTab='';
 // Session-only navigation memory; city, formation and campaign keep their canonical entry.
 const resumeTabs=new Set(['heroes','equipment','barracks','tech','quests','world','tower','arena','journal','replays','settings']);
 let pages=[],activeTab='',busy=false,pending=false,ready=false,requestedCityDetail=false,visibleRoot=null,observer=null,rebuildCount=0;
 const nav=()=>document.querySelector('.nav.active[data-tab]');
 const currentTab=()=>nav()?.dataset.tab||'city';
 const viewportNarrow=()=>window.innerWidth<=650;
 function children(el){return [...el.children].filter(c=>c.tagName!=='SCRIPT'&&c.tagName!=='STYLE')}
 function semanticLabel(el,alt){return (el.querySelector('h1,h2,h3,.section-label,.section-break')?.textContent||el.textContent||alt).replace(/\s+/g,' ').trim().slice(0,40)||alt}
 function restore(){
   view.querySelectorAll('.'+hidden).forEach(el=>el.classList.remove(hidden));
   view.querySelectorAll('.nl-pane-scaling').forEach(el=>{el.classList.remove('nl-pane-scaling');el.style.transform='';el.style.transformOrigin='';el.style.width=''});
 }
 // R2: retain exact ordered native option identities. Large inactive
 // lists carry one selected option and a compact snapshot until their page opens.
 const rosterEscape=value=>String(value??'').replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));
 window.__NL_RENDER_ROSTER_OPTIONS__=(ids,selected,name)=>{
   if(window.innerWidth<1000||!Array.isArray(ids)||ids.length<=32)return null;
   const rows=ids.map(id=>[String(id),String(name(id)??id)]);
   const exact=String(selected??''),row=rows.find(r=>r[0]===exact)||rows[0];
   return '<option data-nl-roster-rows="'+rosterEscape(JSON.stringify(rows))+'" data-nl-roster-selected="'+rosterEscape(exact)+'" value="'+rosterEscape(row[0])+'"'+(row[0]===exact?' selected':'')+'>'+rosterEscape(row[1])+'</option>';
 };
 function hydrateRosterSelect(select){
   const stub=select?.querySelector('option[data-nl-roster-rows]');if(!stub)return;
   const rows=JSON.parse(stub.dataset.nlRosterRows),selected=stub.dataset.nlRosterSelected,current=select.value;
   const fragment=document.createDocumentFragment();
   for(const [id,name] of rows)fragment.append(new Option(name,id,id===selected,id===current));
   select.dataset.nlRosterHydrated='1';select.replaceChildren(fragment);select.value=current;
 }
 function hydrateVisibleRoster(root){
   if(!root)return;
   for(const select of root.querySelectorAll('select'))if(!select.closest('.'+hidden))hydrateRosterSelect(select);
 }
 for(const type of ['focusin','pointerdown'])document.addEventListener(type,event=>{
   const select=event.target.closest?.('#view select');if(select)hydrateRosterSelect(select);
 },true);
 // R3: factories are view-session presentation state only. The native
 // renderer is invoked at page activation, with live Save and original handlers.
 // Keep small-roster and narrow compatibility paths unchanged.
 const lazyFactories=new Map();
 let lazyMounts=0,lazyBuildMs=0,lastRebuildMs=0,legacyEquipmentOpen=false,requestedLegacyDetail=false;
 // Engine Save is lexical/private to its script. Native callers supply only
 // the roster count; this independent DOM controller never reads game or QA.
 function deferHeavy(rosterCount){return innerWidth>=1000&&Number.isSafeInteger(rosterCount)&&rosterCount>32;}
 window.__NL_DEFER_PANEL__=(id,attrs,label,factory,rosterCount)=>{
   if(!deferHeavy(rosterCount))return factory();
   lazyFactories.set(id,factory);
   return '<section '+attrs+' data-nl-lazy-panel="'+rosterEscape(id)+'"><h3>'+rosterEscape(label)+'</h3></section>';
 };
 window.__NL_RENDER_LEGACY_EQUIPMENT__=(factory,rosterCount)=>{
   if(!deferHeavy(rosterCount)||legacyEquipmentOpen)return factory();
   lazyFactories.set('equipment-legacy',factory);
   return '<section data-nl-lazy-group="equipment-legacy"><h3>Trang bị di sản · danh mục</h3></section>';
 };
 function mountLazyPanel(root){
   const id=root?.dataset.nlLazyPanel;if(!id)return root;
   const factory=lazyFactories.get(id);if(!factory)throw Error('Missing native lazy factory: '+id);
   const start=performance.now(),template=document.createElement('template');
   template.innerHTML=factory();
   const nodes=children(template.content);
   if(nodes.length!==1)throw Error('Expected one native semantic root: '+id);
   const next=nodes[0];next.classList.toggle(hidden,root.classList.contains(hidden));
   next.dataset.rcScreen=activeTab;imperialLayout(next,activeTab);
   root.replaceWith(next);
   for(const page of pages)if(page.root===root)page.root=next;
   // No semantic page count change for these single-root factories.
   observer?.takeRecords();lazyMounts++;lazyBuildMs+=performance.now()-start;
   return next;
 }
 // A composed world pane can own a deferred native child, not a new page.
 window.__NL_MOUNT_LAZY_PANEL__=root=>root?.isConnected?mountLazyPanel(root):null;
 function legacyPage(p){return !!p.root&&!p.root.matches('[data-nl-item-bridge],[data-nl-consumables-bridge],[data-nl-lazy-group]');}
 function mountLegacyGroup(root){
   if(!root?.isConnected)return;
   const factory=lazyFactories.get('equipment-legacy');if(!factory)throw Error('Missing native legacy equipment factory');
   const start=performance.now(),template=document.createElement('template');
   template.innerHTML=factory();
   if(!template.content.children.length)throw Error('Empty native legacy equipment');
   root.replaceWith(template.content);
   observer?.takeRecords();legacyEquipmentOpen=true;requestedLegacyDetail=true;
   lazyMounts++;lazyBuildMs+=performance.now()-start;rebuild();
 }
 function pushPage(root,label,choices=[]){
   const kind=root?.getAttribute('data-nlc-panel')||root?.getAttribute('data-nlw-b4-panel')||root?.id||'';
   // Stable semantic identity for the lineage screen across native rerenders.
   const lineage=root?.matches('[data-r03-lineage]');
   // Stable native identities are independent of the lazy placeholder heading.
   const stable=root?.matches('[data-nl-consumables-bridge]')?'equipment:warehouse':root?.matches('[data-nl-item-bridge]')?'equipment:armory':lineage?'barracks:r03-lineage':'';
   pages.push({root,label,choices,key:stable||kind+'|'+label});
 }
 // R5: one live roster page. Native button identities for every owned ID
 // remain in an ordered per-render registry, not in the document/layout tree.
 const virtualRosters=new WeakMap();
 function makeChunks(root,holder,items,chunkSize,label,virtual=false){
    for(let i=0;i<items.length;i+=chunkSize){
      const allowed=items.slice(i,i+chunkSize);
      pushPage(root,label+' · '+(Math.floor(i/chunkSize)+1),[{holder,items,allowed,virtual}]);
    }
 }
 // Read-only composition of real native controls. Moving nodes preserves data
 // attributes and delegated handlers. All transactions still use the same engine.
 function imperialLayout(root,tab){
   if(window.innerWidth<900||root.dataset.nlImperialComposed)return;
   const wrap=(nodes,cls,host=root)=>{nodes=nodes.filter(Boolean);if(!nodes.length)return null;
     const group=document.createElement('div');group.className=cls;host.insertBefore(group,nodes[0]);for(const node of nodes)group.append(node);return group;};
   const scene=window.__NL_PREMIUM_SCENES__||{};
   const panel=root.matches('[data-nlc-panel]')?root:root.querySelector('[data-nlc-panel="campaign"],[data-nlc-panel="mobile-troops"]');
   if(panel?.dataset.nlcPanel==='mobile-troops'&&panel.querySelector('.nl-rc-barracks-layout')){
     panel.classList.add('nl-rc-barracks');
     const bg=scene.barracks||scene.battle;
     if(bg)panel.style.setProperty('--nl-rc-barracks-scene','url("'+bg+'")');
   }
   if(panel&&['campaign','mobile-troops'].includes(panel.dataset.nlcPanel)){
     const military=panel.dataset.nlcPanel==='mobile-troops',parts=[...panel.children];
     const rows=parts.filter(x=>x.classList.contains('nlc-row'));
     const cards=military?rows:rows.filter(x=>!x.hasAttribute('data-nlc-campaign-objective')&&x.querySelector('[data-nlc-action="npc"],[data-nlc-action="npc-repeat"]'));
     if(cards.length){
       const grid=wrap(cards,'nl-imperial-card-grid',panel);
       for(const card of cards){
         card.classList.add('nl-imperial-operation-card');
         const name=card.querySelector('b')?.textContent||'';
         const src=military?window.__NL_PREMIUM_ICONS__?.troop?.[name]:null;
         if(src){const img=document.createElement('img');img.className='nl-imperial-troop-icon';img.src=src;img.alt='';card.prepend(img);}
         const copy=card.querySelector('small');if(copy){copy.classList.add('nl-imperial-card-copy');copy.title=copy.textContent;}
       }
       const weekly=panel.querySelector('.nlc-weekly-campaign');
       if(weekly&&weekly.parentNode===panel){
         const side=wrap([weekly],'nl-imperial-campaign-side',panel);
         const shell=wrap([side,grid],'nl-imperial-campaign-body',panel);shell.classList.add('nl-imperial-two-column');
       }
       const navs=[...panel.children].filter(x=>x.classList.contains('nlc-nav'));
       for(const nav of navs)nav.classList.add('nl-imperial-card-nav');
       panel.classList.add(military?'nl-imperial-barracks':'nl-imperial-campaign');
       const bg=military?scene.barracks||scene.battle:scene.campaign||scene.world;
       if(bg)panel.style.setProperty('--rc-panel-scene','url("'+bg+'")');
     }
   }
   const gear=root.querySelector('.nli-panel');
   if(gear){
     const direct=[...gear.children],slots=gear.querySelector('.nli-slots'),list=gear.querySelector('.nli-list'),tools=gear.querySelector('.nli-tools'),pages=gear.querySelector('.nli-pages');
     if(slots&&list&&tools&&pages&&slots.parentNode===gear&&list.parentNode===gear){
       const stats=direct.filter(x=>x===slots||x.matches('h3,.nli-total,.nli-sets'));
       const left=wrap(stats,'nl-imperial-gear-left',gear),right=wrap([tools,list,pages],'nl-imperial-gear-right',gear);
       const shell=wrap([left,right],'nl-imperial-gear-body',gear);
       const owner=root.querySelector('[data-nli-hero]');
       const art=owner&&window.__NL_HERO_SHOWCASE_ART__?.(owner.value);
       const src=art?.character||art?.portrait;
       if(src){const img=document.createElement('img');img.className='nl-imperial-gear-hero';img.src=src;img.alt='';left.prepend(img);}
       if(shell)gear.classList.add('nl-imperial-gear-panel');
     }
   }
   root.dataset.nlImperialComposed='1';
 }
 function addPageForRoot(root,tab){
   if(root.matches('[data-nl-guide-roadmap]')){pushPage(root,'Lộ trình tân thủ & phát triển');return;}
   imperialLayout(root,tab);
   root.dataset.rcScreen=tab;
   const narrow=viewportNarrow();
   if(root.matches('[data-r03-lineage]')){pushPage(root,'Tiến hóa · tương thích R03');return;}
   if(root.classList.contains('nl-equipment-workspace')){
     const inventory=root.querySelector('.feature-grid'),items=inventory?children(inventory):[];
     const size=narrow?3:4;
     if(items.length<=size){pushPage(root,'Trang bị và kho');return;}
     makeChunks(root,inventory,items,size,'Trang bị và kho');return;
   }
   const recruitList=root.matches('[data-nla-recruit-panel]')
     ?root.querySelector('.nl-a-hero-list')
     :root.querySelector('[data-nla-recruit-panel] .nl-a-hero-list');
   const recruitRows=recruitList&&children(recruitList);
   if(recruitRows?.length){root.classList.add('nl-imperial-recruit');recruitList.classList.add('nl-imperial-recruit-gallery');}
   if(root.matches('[data-nl-hero207]'))root.classList.add('nl-imperial-recruit');
   // Desktop: keep the entire tactical board visible while paging the actual
   // selectable native roster controls, never cloning or replacing handlers.
   if(!narrow&&tab==='formation'&&root.matches('.nl-command-deployment')){
     const roster=root.querySelector('.nl-deploy-roster');
     let cards=roster?(virtualRosters.get(roster)||children(roster)):[];
     const stash=root.dataset.warRoom==='1'?roster?.querySelector(':scope > template[data-war-roster-stash]'):null;
     if(stash){
       // Native order is the live first page followed by the inert remainder.
       // Detach the template once: subsequent filters reuse the same registry.
       cards=cards.filter(card=>card!==stash).concat(children(stash.content));
       stash.remove();
     }
     const size=window.innerHeight<700?4:6,war=root.dataset.warRoom==='1',virtual=war||cards.length>32&&innerWidth>=1000;
     if(virtual&&roster)virtualRosters.set(roster,cards);
     if(war&&roster){
       const filtered=window.__NL_WAR_MATCH_ROSTER__?.(cards)||cards;
       const status=root.querySelector('[data-nlux-roster-status]');if(status)status.textContent=filtered.length+'/'+cards.length+' phù hợp';
       if(filtered.length)makeChunks(root,roster,filtered,size,'Bày binh · Võ tướng',true);
       else pushPage(root,'Bày binh · Võ tướng · Không có kết quả',[{holder:roster,items:cards,allowed:[],virtual:true}]);
       return;
     }
     if(cards.length>size){makeChunks(root,roster,cards,size,'Bày binh · Võ tướng',virtual);return;}
   }
   if(recruitRows&&recruitRows.length>4){
     makeChunks(root,recruitList,recruitRows,narrow?3:8,'Chiêu mộ');
     return;
   }
   if((root.classList.contains('grid-2')||root.classList.contains('formation-wrap'))&&children(root).length>=2){
     const sides=children(root);
     if(tab==='city'&&root.querySelector('.city-visual')){
       const mapSide=sides.find(s=>s.matches('.city-visual')||s.querySelector('.city-visual'));
       if(mapSide){
         root.classList.add('nl-city-map-root');
         // Desktop city combines the map and native command rail in one page.
         // Splitting its children can hide the only page selector.
         // Keep the existing narrow/mobile presentation unchanged.
         pushPage(root,'Bản đồ thành trì');return;
       }
     }
     const scene=tab==='campaign'?root.querySelector('.stage-grid'):null;
     const cards=scene&&children(scene);
     if(cards&&cards.length>=10){
       if(narrow){
         for(let i=0;i<cards.length;i+=8)pushPage(root,'Bản đồ · '+(1+Math.floor(i/8)),[
           {holder:root,items:sides,allowed:[sides[0]]},{holder:scene,items:cards,allowed:cards.slice(i,i+8)}]);
         for(let k=1;k<sides.length;k++)pushPage(root,semanticLabel(sides[k],'Địch quân'),[{holder:root,items:sides,allowed:[sides[k]]}]);
       }else{
         for(let i=0;i<cards.length;i+=12)pushPage(root,'Phó bản · '+(1+Math.floor(i/12)),[{holder:scene,items:cards,allowed:cards.slice(i,i+12)}]);
       }
       return;
     }
     if(narrow){
       for(let i=0;i<sides.length;i++)pushPage(root,i===0?(tab==='city'?'Bản đồ thành trì':'Phần chính'):semanticLabel(sides[i],'Quản lý'),[{holder:root,items:sides,allowed:[sides[i]]}]);
       return;
     }
     pushPage(root,tab==='city'?'Bản đồ thành trì':root.classList.contains('nl-command-deployment')?'Bày Binh Bố Trận':semanticLabel(root,'Chiến thuật'));
     return;
   }
   const listRoot=['hero-grid','feature-grid','shop-grid','world-regions','nlcity-grid','nl-chapter-steps','replay-list','quest-list','log-list','stage-grid'].find(cls=>root.classList.contains(cls));
   if(listRoot){
     const items=children(root);
     const size=narrow?(/grid|list/.test(listRoot)?3:4):Math.max(4,(listRoot==='hero-grid'?6:8));
     if(items.length>size){makeChunks(root,root,items,size,semanticLabel(root,listRoot));return;}
   }
   if(root.classList.contains('world-scene')){
     const list=root.querySelector('.world-regions');const items=list&&children(list);
     if(items&&items.length>(narrow?2:5)){
       makeChunks(root,list,items,narrow?2:5,'Châu quận');return;
     }
   }
   if(root.classList.contains('nl-command')&&narrow){
     const two=root.querySelector('.nl-content');const parts=two&&children(two);
     if(parts&&parts.length>=2){
       for(let i=0;i<parts.length;i++)pushPage(root,i===0?'Trung quân · Mệnh lệnh':'Trận đồ · Tham mưu', [{holder:two,items:parts,allowed:[parts[i]]}]);return;
     }
   }
   // Large dynamic panels: split only at actual direct child cards/sections.
   if(narrow&&root.children.length>8&&root.getBoundingClientRect().height>view.clientHeight*1.2){
     makeChunks(root,root,children(root),4,semanticLabel(root,'Danh mục'));return;
   }
   pushPage(root,semanticLabel(root,'Cửa sổ'));
 }
 function rebuild(){
   if(busy)return;pending=false;busy=true;
   const oldTab=activeTab,oldKey=pageKey[activeTab],oldScroll=view.scrollTop,start=performance.now();
   try{
     rebuildCount++;
     restore();
     const tab=currentTab();activeTab=tab;document.getElementById('app')?.setAttribute('data-nl-screen',tab);
     bar.querySelector('.nl-screen-ctrl')?.toggleAttribute('inert',tab==='city');
     title.textContent=(nav()?.getAttribute('title')||nav()?.textContent||'Thành Trì').replace(/\s+/g,' ').trim();
     bar.querySelector('#nl-screen-caption').textContent=tab==='formation'&&viewportNarrow()?'Chọn võ tướng → đặt ô trận đồ':tab==='city'?'Chọn công trình để quản lý':'Chọn mục chức năng';
     let roots=children(view);const head=roots.find(el=>el.classList.contains('head'));
     // Compose the actual legacy slot and owned-item controls into one workbench.
     // Existing Group04 shop/consumable pages and their ledger remain untouched.
     if(tab==='equipment'&&!view.querySelector(':scope > .nl-equipment-workspace')){
       const slotPanel=roots.find(el=>el.querySelector('.equipment-slots'));
       const inventory=roots.find(el=>el.classList.contains('feature-grid')&&el.querySelector('[data-equip]'));
       if(slotPanel&&inventory&&slotPanel!==inventory){
         const workspace=document.createElement('section');workspace.className='nl-equipment-workspace';
         const right=document.createElement('div');right.className='nl-equipment-inventory';
         const label=inventory.previousElementSibling;
         view.insertBefore(workspace,slotPanel);
         workspace.appendChild(slotPanel);
         if(label?.classList.contains('section-break'))right.appendChild(label);
         else{const title=document.createElement('h3');title.textContent='Kho trang bị sở hữu';right.appendChild(title);}
         right.appendChild(inventory);workspace.appendChild(right);
       }
     }
     // Make the city scene the actual first screen, not an isolated text fragment.
     if(tab==='city'){
       const cityRoot=view.querySelector('.city-visual')?.closest('.grid-2');
       if(cityRoot&&cityRoot.parentElement===view&&head&&head.nextElementSibling!==cityRoot)view.insertBefore(cityRoot,head.nextElementSibling);
     }
     // Retain legacy catalogues as reachable compatibility pages, not default routes.
     // B3 troop catalogue must be a real standalone semantic Barracks window,
     // not a descendant stranded inside an older hidden inventory/page root.
     if(tab==='barracks'){
       const troopCatalog=view.querySelector('[data-nlb3-troops]');
       if(troopCatalog&&head&&(troopCatalog.parentElement!==view||head.nextElementSibling!==troopCatalog))
         view.insertBefore(troopCatalog,head.nextElementSibling);
     }
     // Preserve WEB presets and catalogues; Mobile-first order is set below.
     if(tab==='barracks'||tab==='formation'){
       const newPanel=view.querySelector('[data-nlw-b4-panel="'+(tab==='barracks'?'troops':'formations')+'"]');
       if(newPanel&&head&&(newPanel.parentElement!==view||head.nextElementSibling!==newPanel))
         view.insertBefore(newPanel,head.nextElementSibling);
     }
     if(tab==='heroes'){
       const heroRoot=view.querySelector('[data-nla-recruit-panel]')||view.querySelector('.hero-grid');
       if(heroRoot&&heroRoot.parentElement===view&&head&&head.nextElementSibling!==heroRoot)view.insertBefore(heroRoot,head.nextElementSibling);
       // Classic A2 Hero207 recruitment belongs immediately after the
       // main three-route recruit panel, ahead of the long owned-hero grid.
       const secondRecruit=view.querySelector('[data-nl-hero207]');
       if(secondRecruit&&heroRoot&&secondRecruit.parentElement===view&&heroRoot.nextElementSibling!==secondRecruit)
         view.insertBefore(secondRecruit,heroRoot.nextElementSibling);
     }
     // The unified tavern owns all 374 recruitment IDs. The old 207-only
     // teaser is a text-only root and no longer needs its own city window.
     if(tab==='city'&&document.querySelector('.nav[data-tab="heroes"]')){
       for(const root of roots)if(root.matches('.nl-hero207-cta[data-nl-hero207-link]')&&!root.querySelector('button,a,input,select,textarea,[role="button"]'))root.remove();
     }
     // Preserve the actual faction warning in the same window as its controls.
     if(tab==='nation'){
       const faction=roots.find(root=>root.matches('.feature-grid')&&root.querySelector('[data-nation]'));
       const note=roots.find(root=>root.matches('p.tiny')&&root.textContent.trim().startsWith('Lưu ý: thay đổi thế lực'));
       if(faction&&note&&!note.querySelector('button,a,input,select,textarea')){note.style.gridColumn='1 / -1';note.style.margin='4px 0 0';faction.append(note);}
     }
     roots=children(view);pages=[];
     let pendingLabel=null;
     for(let i=0;i<roots.length;i++){
       const root=roots[i];if(root===head)continue;
       const isLabel=root.classList.contains('section-break')||root.classList.contains('section-label');
       if(isLabel){pendingLabel=root;continue}
       const before=pages.length;addPageForRoot(root,tab);
       if(pendingLabel){for(let k=before;k<pages.length;k++)pages[k].preLabel=pendingLabel;pendingLabel=null;}
     }
     if(pendingLabel)pushPage(pendingLabel,semanticLabel(pendingLabel,'Mục'));
     // U1: canonical Mobile entry first; old routes remain reachable until
     // legacy gate migration is verified. No state, reward or payment mutation.
     // Semantic pages may share a native root.
     const rootMatches=new Map();
     const has=(p,sel)=>{
       if(!p.root)return false;
       let cache=rootMatches.get(p.root);if(!cache){cache=new Map();rootMatches.set(p.root,cache);}
       if(!cache.has(sel))cache.set(sel,!!(p.root.matches(sel)||p.root.querySelector(sel)));
       return cache.get(sel);
     };
     const promote=(sel,label)=>{
       const primary=pages.find(p=>has(p,sel));
       if(primary){primary.label=label;pages=[primary,...pages.filter(p=>p!==primary)];}
     };
     // The single nation window contains all three cards; its label must
     // describe the window, not the heading of its first (Shu) card.
     if(tab==='nation')promote('[data-nation]','Thế lực');
     if(tab==='campaign'){
       for(const p of pages){
         if(has(p,'[data-nlc-panel="campaign-preparation"]'))p.label='Chuẩn bị xuất chiến';
         else if(has(p,'.stage-grid'))p.label='Di sản · 28 ải · '+p.label;
       }
       promote('[data-nlc-panel="campaign"]','Chinh Phạt · Thiên Hạ');
     }
     if(tab==='equipment'){
       for(const p of pages){
         if(has(p,'[data-nl-consumables-bridge]'))p.label='Kho vật phẩm';
         else if(has(p,'.nl-equipment-workspace'))p.label='Trang bị đang mặc';
       }
       promote('[data-nl-item-bridge]','Trang bị · Kho chung');
     }
     if(tab==='heroes'){
       for(const p of pages){
         if(has(p,'[data-nla-recruit-panel]'))p.label='Tửu quán · '+p.label;
         else if(has(p,'[data-nl-hero207]'))p.label='Tửu quán · Danh tướng';
         else if(has(p,'.nlh-root'))p.label='Phát triển võ tướng';
       }
       promote('.nlh-root','Phát triển võ tướng');
     }
     if(tab==='barracks'){
       for(const p of pages){
         if(has(p,'[data-nlw-b4-panel="troops"]'))p.label='Di sản WEB · '+p.label;
         else if(has(p,'[data-nlb3-troops],[data-nlc-panel="troops"]'))p.label='Di sản · '+p.label;
       }
       promote('[data-nlc-panel="mobile-troops"]','Binh chủng · Mobile');
     }
     if(tab==='formation'){
       for(const p of pages)if(has(p,'[data-nlw-b4-panel="formations"]'))p.label='Trận pháp · tương thích WEB';
     }
     // City should open on its playable map, not the legacy command-center preface.
     // Prioritize playable city pages without changing campaign or Save v5 data.
     if(tab==='city'){
       const mapPage=pages.findIndex(p=>p.root?.querySelector?.('.city-visual'));
       if(mapPage>0)pages.unshift(...pages.splice(mapPage,1));
       // The first economic action should be available immediately after the map.
       const taxPage=pages.findIndex(p=>p.root?.matches?.('[data-nla-tax-panel]'));
       if(taxPage>1)pages.splice(1,0,...pages.splice(taxPage,1));
     }
     // On mobile the native board and hero picker are the first two windows.
     // B4 presets and C seals remain selectable, but must not displace slot editing.
     if(tab==='formation'&&!viewportNarrow()&&pages.some(p=>p.root?.matches('.nl-command-deployment'))){
       // Desktop native board and picker are already one composed root.
       // Avoid testing every roster button against all 63 semantic pages.
       const main=pages.find(p=>p.root?.matches('.nl-command-deployment'));
       pages=[main,...pages.filter(p=>p!==main)];
     }else if(tab==='formation'){
       const includesVisible=(p,selector)=>{
         const target=p.root?.matches?.(selector)?p.root:p.root?.querySelector?.(selector);
         return !!target&&!(p.choices||[]).some(pick=>pick.items.some(item=>
           !pick.allowed.includes(item)&&(item===target||item.contains(target))));
       };
       const board=pages.find(p=>includesVisible(p,'.formation-board')&&!includesVisible(p,'.roster-list'));
       const picker=pages.find(p=>includesVisible(p,'.roster-list')&&!includesVisible(p,'.formation-board'));
       if(board&&picker){pages=[board,picker,...pages.filter(p=>p!==board&&p!==picker)];}
       else {const main=pages.find(p=>includesVisible(p,'.formation-board'));if(main)pages=[main,...pages.filter(p=>p!==main)];}
     }
     if(pages.length===0)pages=[{root:null,label:'Tổng quan',choices:[]}];
     chooser.replaceChildren(...pages.map((p,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=`${i+1} · ${p.label}`;opt.title=p.label;return opt}));
     let idx=Math.min(Math.max(0,pageIndex[tab]||0),pages.length-1);
     const preferred=requestedResumeTab===tab&&preferredPageKey[tab]?pages.findIndex(p=>p.key===preferredPageKey[tab]):-1;
     requestedResumeTab='';
     const stable=pageKey[tab]?pages.findIndex(p=>p.key===pageKey[tab]):-1;
     if(preferred>=0)idx=preferred;else if(stable>=0)idx=stable;
     else if(oldTab!==tab&&pageKey[tab]&&resumeTabs.has(tab)){idx=0;}
      else if(tab==='city'&&pageKey[tab]){
       // Building detail panes are conditional: an action can remove the detail
       // root during render. If its page key disappears, return to the playable
       // city map instead of clamping the old page index to an unrelated screen.
       const mapFallback=pages.findIndex(p=>p.root?.querySelector?.('.city-visual'));
       if(mapFallback>=0)idx=mapFallback;
     }
     if(requestedCityDetail&&tab==='city'){
       const detail=document.querySelector('#detail-building');
       const hit=pages.findIndex(p=>detail&&p.root?.contains(detail)&&!(p.choices||[]).some(c=>c.items.some(x=>!c.allowed.includes(x)&&(x===detail||x.contains(detail)))));
       if(hit>=0)idx=hit;
     }
     requestedCityDetail=false;
     if(requestedLegacyDetail&&tab==='equipment'){
       const hit=pages.findIndex(legacyPage);
       if(hit>=0){idx=hit;preferredPageKey.equipment=pages[hit].key;}
     }
     requestedLegacyDetail=false;
     showPage(idx,false,true);ready=true;
     if(oldTab===tab&&oldKey&&oldKey===pageKey[tab])view.scrollTop=oldScroll;
   }catch(e){restore();console.error('NL screen navigation:',e)}finally{observer?.takeRecords();lastRebuildMs=performance.now()-start;busy=false}
 }
 function showPage(index,remember=false,alreadyRestored=false){
   if(!pages.length)return;
   const idx=Math.max(0,Math.min(pages.length-1,index));const p=pages[idx];
   if(p.root?.dataset.nlLazyGroup==='equipment-legacy'){
     if(busy)queueMicrotask(()=>mountLegacyGroup(p.root));else mountLegacyGroup(p.root);
     return;
   }
   if(!alreadyRestored)restore();
   if(p.root?.dataset.nlLazyPanel)mountLazyPanel(p.root);
   pageIndex[activeTab]=idx;pageKey[activeTab]=p.key||'';
   if(remember&&resumeTabs.has(activeTab))preferredPageKey[activeTab]=p.key||'';
   if(activeTab==='equipment')legacyEquipmentOpen=legacyPage(p);
   const roots=children(view),head=roots.find(el=>el.classList.contains('head'));
   const app=document.getElementById('app');
   const recruit=activeTab==='heroes'&&!!(p.root?.matches('[data-nla-recruit-panel],[data-nl-hero207],.nlh-root[data-premium-system="recruit"]')||p.root?.querySelector('[data-nla-recruit-panel],[data-nl-hero207],.nlh-root[data-premium-system="recruit"]'));
   if(app)app.dataset.nlImperialFamily=recruit?'E03':screenFamily[activeTab]||'E06';
   // Place the selected owner's existing canonical portrait next to the
   // inventory selector. Never invent a character or request external files.
   if(activeTab==='equipment'&&p.root){
     const owner=p.root.querySelector('.nli-owner-switch'),select=owner?.querySelector('[data-nli-hero]');
     if(owner&&select&&typeof window.__NL_HERO_PORTRAIT__==='function'){
       const src=window.__NL_HERO_PORTRAIT__(select.value);
       let portrait=owner.querySelector('.nl-imperial-owner-art');
       if(src&&typeof src==='string'&&src.startsWith('data:image/')){
         if(!portrait){portrait=document.createElement('img');portrait.className='nl-imperial-owner-art';portrait.alt='';owner.prepend(portrait);}
         if(portrait.getAttribute('src')!==src)portrait.src=src;
       }else portrait?.remove();
     }
   }
   for(const root of roots)if(root!==head&&root!==p.root&&root!==p.preLabel)root.classList.add(hidden);
   // Reconcile only the live page. Detaching offscreen native buttons keeps
   // their identity and data attributes, and frees expensive portrait markup.
   const roster=view.querySelector('.nl-command-deployment .nl-deploy-roster');
   if(roster&&virtualRosters.has(roster)){
     const active=p.choices.find(x=>x.virtual&&x.holder===roster),desired=active?.allowed||[],keep=new Set(desired);
     const mounted=children(roster);
     for(const button of mounted)if(!keep.has(button)&&button.dataset.nlhDeployReady){
       button.replaceChildren();button.classList.remove('nl-native-hero-bound');delete button.dataset.nlhDeployReady;
     }
     if(mounted.length!==desired.length||mounted.some((button,i)=>button!==desired[i]))roster.replaceChildren(...desired);
     for(const button of desired)button.classList.remove(hidden);
   }
   for(const pick of p.choices){if(pick.virtual)continue;const allowed=new Set(pick.allowed);for(const item of pick.items)if(!allowed.has(item))item.classList.add(hidden)}
   hydrateVisibleRoster(p.root);
   if(activeTab==='formation'&&p.root?.dataset.warRoom==='1'){
     const local=pages.filter(x=>x.root===p.root),i=local.indexOf(p);
     const output=p.root.querySelector('[data-war-roster-page]');if(output)output.textContent=(i+1)+'/'+local.length;
     for(const b of p.root.querySelectorAll('[data-war-roster-step]'))b.disabled=Number(b.dataset.warRosterStep)<0?i<=0:i>=local.length-1;
   }
   bar.classList.toggle('nl-single-page',pages.length===1);
   const tavernRoot=!!p.root?.matches('.nlh-root[data-premium-system="recruit"]');
   bar.classList.toggle('rc-tavern-single',tavernRoot&&pages.length===1);
   title.textContent=tavernRoot?'Tửu Quán':(nav()?.getAttribute('title')||nav()?.textContent||'Thành Trì').replace(/\s+/g,' ').trim();
   bar.dataset.imperialSection=p.label;
   if(app&&activeTab==='city'){
     app.dataset.cityContext=p.root?.querySelector?.('.city-visual')?'map':'detail';
     if(matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){
       const mapRoot=roots.find(r=>r.querySelector('.city-visual'));
       const contextual=p.root?.matches('#detail-building')&&mapRoot&&mapRoot!==p.root;
       app.dataset.nluxCityMode=contextual?'context':p.root===mapRoot?'map':p.root?.querySelector('[data-nl-city-panel]')?'atlas':'detail';
       if(contextual)mapRoot.classList.remove(hidden);
     }else delete app.dataset.nluxCityMode;
   }else if(app){delete app.dataset.cityContext;delete app.dataset.nluxCityMode;}
   bar.querySelector('#nl-screen-caption').textContent=p.label;
   count.textContent=`${idx+1}/${pages.length}`;chooser.value=String(idx);chooser.title=p.label;prev.disabled=idx===0;next.disabled=idx===pages.length-1;
   // Fit a complete semantic component, never break a battle grid or hide all its cells.
   const budget=Math.max(100,view.clientHeight-(head?head.getBoundingClientRect().height+12:0));
   for(const root of [p.root]){
     if(!root)continue;
     // D09 has a flex workbench, not an intrinsic-height list. Give its actual
     // semantic page the viewport budget instead of shrinking a collapsed parent.
     if(root.matches('[data-nl-item-bridge]')&&root.querySelector('[data-d09-armory]')){
       root.style.setProperty('--d09-window-height',Math.max(100,budget-8)+'px');
       continue;
     }
     // Royal world composition owns the final desktop geometry; do not force
     // layout/scale of the temporary full native grid immediately before it.
     if(activeTab==='city'&&app?.dataset.nluxCityMode&&['map','context','atlas'].includes(app.dataset.nluxCityMode))continue;
     if(activeTab==='formation'&&root.dataset.warRoom==='1')continue;
     if(root.matches('.nlh-root,.nl-equipment-workspace,.rc-v3-world-atlas,.nl-guide-roadmap')||(!viewportNarrow()&&root.matches('.cl-map-grid')&&window.NLPresentationV3)||(viewportNarrow()&&root.matches('.nl-city-map-root')))continue;
     const fullHeight=root.getBoundingClientRect().height;
     if(fullHeight>budget+8){const scale=Math.max(.62,Math.min(1,budget/fullHeight));root.classList.add('nl-pane-scaling');root.style.transform='scale('+scale+')';root.style.width=(100/scale)+'%';}
   }
   view.scrollTop=0;
   // Visibility can change without a childList mutation; notify the owner
   // for all real navigation paths (select, buttons, keyboard and swipe).
   document.dispatchEvent(new CustomEvent('nl:screen-page-changed',{detail:{tab:activeTab,index:idx}}));
 }
 window.__NL_PLAYER_GUIDE_REVEAL__=(screen,selector)=>{
   if(currentTab()!==screen)return false;
   if(!ready||activeTab!==screen||pending||pages.some(p=>p.root&&!p.root.isConnected))rebuild();
   if(activeTab!==screen)return false;
   const containsTarget=p=>{
    // Virtual controls are disconnected until selected; resolve their exact
    // native IDs for guide navigation as well as ordinary mounted selectors.
    const hero=selector.match(/\[data-choose-hero=["']([^"']+)["']\]/)?.[1];
    if(hero&&p.choices?.some(c=>c.virtual&&c.allowed.some(x=>x.dataset.chooseHero===hero)))return true;
    const targets=p.root?.matches?.(selector)?[p.root]:Array.from(p.root?.querySelectorAll?.(selector)||[]);
    return targets.some(target=>!(p.choices||[]).some(c=>c.items.some(x=>!c.allowed.includes(x)&&(x===target||x.contains(target)))));
   };
   let idx=pages.findIndex(containsTarget);
   // A native guide may reveal an owned hero outside the user's session filter.
   if(idx<0&&screen==='formation'&&window.__NL_WAR_FILTER_ACTIVE__?.()){
     const root=view.querySelector('[data-war-room="1"]'),roster=root?.querySelector('.nl-deploy-roster'),hero=selector.match(/\[data-choose-hero=["']([^"']+)["']\]/)?.[1];
     if(hero&&roster&&(virtualRosters.get(roster)||children(roster)).some(b=>b.dataset.chooseHero===hero)){
       window.__NL_WAR_CLEAR_FILTERS__?.(root);delete pageKey.formation;pageIndex.formation=0;rebuild();idx=pages.findIndex(containsTarget);
     }
   }
   // Explicit guide navigation can request a descendant of a deferred root.
   if(idx<0){
     for(const page of pages){
       if(!page.root?.dataset.nlLazyPanel)continue;
       mountLazyPanel(page.root);if(containsTarget(page)){idx=pages.indexOf(page);break;}
     }
   }
   if(idx<0)return false;if(chooser.value!==String(idx)||pages[idx].root?.dataset.nlLazyPanel)showPage(idx);return true;
 };
 window.__NL_WAR_REPAGE__=()=>{if(currentTab()!=='formation'||busy)return;delete pageKey.formation;pageIndex.formation=0;rebuild();};
 document.addEventListener('click',e=>{
   const b=e.target.closest?.('[data-war-roster-step]'),root=b?.closest('[data-war-room="1"]');if(!root||b.disabled||activeTab!=='formation')return;
   const local=pages.map((p,i)=>({p,i})).filter(x=>x.p.root===root),at=local.findIndex(x=>x.i===pageIndex.formation),to=local[at+Number(b.dataset.warRosterStep)];
   if(to)showPage(to.i,true);
 });
 function schedule(){if(pending||busy)return;pending=true;window.__NL_UI_FRAME__.enqueue('window',10,()=>{if(!pending)return;pending=false;rebuild()})}
 // Native actions may replace #view synchronously before its RAF rebuild.
 // Resolve a user-selected semantic page against the CURRENT connected roots,
 // retaining the requested native key instead of using a stale numeric index.
 function choosePage(index){
   const requested=pages[index],screen=currentTab();
   if(!ready||activeTab!==screen||pages.some(p=>p.root&&!p.root.isConnected)){
     const key=activeTab===screen?requested?.key:null,label=activeTab===screen?requested?.label:null;
     rebuild();
     const exact=key?pages.findIndex(p=>p.key===key):-1;
     const byLabel=label?pages.findIndex(p=>p.label===label):-1;
     if(exact>=0)index=exact;
     else if(byLabel>=0)index=byLabel;
     else return;
   }
   showPage(index,true);
 }
 prev.addEventListener('click',()=>{if(activeTab!=='city')choosePage(Math.max(0,(pageIndex[activeTab]||0)-1));});
 next.addEventListener('click',()=>{if(activeTab!=='city')choosePage(Math.min(pages.length-1,(pageIndex[activeTab]||0)+1));});
 chooser.addEventListener('change',()=>choosePage(Number(chooser.value)));
 window.addEventListener('resize',schedule);
 document.addEventListener('keydown',ev=>{
   if(activeTab==='city'||!ready||ev.defaultPrevented||ev.altKey||ev.ctrlKey||ev.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))return;
   if(ev.key==='PageDown'){ev.preventDefault();showPage((pageIndex[activeTab]||0)+1,true)}
   if(ev.key==='PageUp'){ev.preventDefault();showPage((pageIndex[activeTab]||0)-1,true)}
   if(ev.key==='Home'){ev.preventDefault();showPage(0,true)}
   if(ev.key==='End'){ev.preventDefault();showPage(pages.length-1,true)}
 });
 let swipe=null;
 view.addEventListener('touchstart',ev=>{if(ev.touches.length===1)swipe={x:ev.touches[0].clientX,y:ev.touches[0].clientY}},{passive:true});
 view.addEventListener('touchend',ev=>{
   if(!swipe||ev.changedTouches.length!==1)return;
   const dx=ev.changedTouches[0].clientX-swipe.x,dy=ev.changedTouches[0].clientY-swipe.y;
   if(activeTab!=='city'&&Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.6)showPage((pageIndex[activeTab]||0)+(dx<0?1:-1),true);swipe=null;
 },{passive:true});
 observer=new MutationObserver(m=>{if(!busy&&m.some(x=>x.target===view||x.type==='childList'&&!x.target.closest?.('#nl-screen-toolbar')))schedule()});
 if(window.__P2_ENABLE_QA__)window.__NL_WINDOW_PERF_QA__=Object.freeze({metrics:()=>({rebuilds:rebuildCount,pending,lastRebuildMs:Math.round(lastRebuildMs*10)/10,lazyMounts,lazyBuildMs:Math.round(lazyBuildMs*10)/10}),formationRoster:()=>{
   const roster=view.querySelector('.nl-command-deployment .nl-deploy-roster'),items=roster&&(virtualRosters.get(roster)||children(roster));
   return {ids:(items||[]).map(x=>x.dataset.chooseHero),mounted:roster?children(roster).map(x=>x.dataset.chooseHero):[],pages:pages.flatMap(p=>p.choices.filter(c=>c.virtual).map(c=>c.allowed.map(x=>x.dataset.chooseHero)))};
 }});
 // Original game re-renders entire #view when the selected screen or data changes.
 observer.observe(view,{childList:true});
 document.addEventListener('click',ev=>{
   const tabButton=ev.target.closest?.('.nav[data-tab]');
   if(tabButton&&resumeTabs.has(tabButton.dataset.tab))requestedResumeTab=tabButton.dataset.tab;
   if(tabButton&&(tabButton.dataset.tab==='city'||(tabButton.dataset.tab!==activeTab&&!resumeTabs.has(tabButton.dataset.tab)))){pageIndex[tabButton.dataset.tab]=0;delete pageKey[tabButton.dataset.tab];}
   if(ev.target.closest?.('[data-focus-building]'))requestedCityDetail=true;
   if(viewportNarrow()&&ev.target.closest?.('[data-choose-hero]')){pageIndex.formation=0;delete pageKey.formation;}
   // Actual child-list replacement schedules rebuild. An unrelated click on
   // a selector or a rejected transaction must not hide its current pane.
   if(tabButton||ev.target.closest?.('[data-focus-building],[data-choose-hero]'))schedule();
 },true);
 // Native form handlers and the childList observer already refresh pages.
 // Scheduling on each select/input event hid the R03 evolution selector
 // while the user was choosing a branch on slower browsers.
 schedule();
})();
/* === END NL-WINDOW-UI-V2 === */
