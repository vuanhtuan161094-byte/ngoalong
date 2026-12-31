/* Recovery adapter: exact R4 renderer injected by existing packer.
   The original Studio's preview controls, fake data and grant actions are
   intentionally excluded. Native quality and actual receipt drive visuals. */
const nlR4Gear=(()=>{
 const C=['#c9cbd0','#77c9ff','#d6a0ff','#ffcf75','#ff9b9b'];
 const qualities=/*__R4_QUALITY_TABLE__*/;
 const receiptStarts=new Map();
 const active=Object.fromEntries(['metal','mirror','beam','rainbow','foil','spark','corner','aura','trail','particles','gem','dragon','hover','upgrade','loot','myth'].map(k=>[k,true]));
 let power=.85,eventTime=-100,eventKind='';
 /*__R4_EXACT_CANVAS__*/
 const stages=new Set(),known=new WeakMap(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,last=0,serial=0;
 const data=(node,key,value)=>{if(node.dataset[key]!==value)node.dataset[key]=value;};
 const prop=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value);};
 const selector='.d09-tile[data-e04-quality],.nlh-hero-gear-slot[data-e04-owned="1"],.nlh-gear-art-slot[data-e04-owned="1"],.nli-slot[data-e04-owned="1"],.d09-inspector .nli-gear[data-d09-selected="1"][data-e04-quality],dialog[data-e04-quality] .e04-item-visual,#d08-item-tooltip[data-e04-quality] header';
 function attach(root){
  for(const el of root.querySelectorAll(selector)){
   if(!el.getClientRects().length)continue;
   const owner=el.closest('[data-e04-quality]'),art=el.querySelector(':scope>img.nli-icon,:scope>img.nli-item-atlas-icon,:scope>img');
   if(!owner||!art)continue;
   // Use exact native source quality, not a default tier 0 for dialog/tooltip.
   const quality=qualities[owner.dataset.e04QualitySystem]?.[owner.dataset.e04Quality];
   if(!quality)continue;
   const tier=quality.frameFamily;
   const band=Math.max(0,Math.min(4,Number(owner.dataset.e04EnhanceBand)||0));
   let record=known.get(el);
   if(!record||!record.stage.isConnected){
    const stage=document.createElement('span');stage.className='nl-r4-gear-stage';stage.setAttribute('aria-hidden','true');
    for(const cls of ['nl-r4-frame','nl-r4-metal','nl-r4-foil','nl-r4-glare','nl-r4-mirror']){
     const layer=document.createElement('i');layer.className=cls;stage.append(layer);
    }
    stage.append(document.createElement('canvas'));
    el.append(stage);el.classList.add('nl-r4-gear-host');
    record={stage,el,art,owner,id:serial++,settled:false,started:-100};
    known.set(el,record);stages.add(record);
   }
   record.art=art;record.owner=owner;record.measureAt=0;
   data(record.stage,'tier',String(tier));data(record.stage,'band',String(band));
   data(record.stage,'big',el.matches('.nli-gear,.e04-item-visual')?'1':'0');
   data(record.stage,'anchor',el.matches('.d09-tile')?'tile':'art');
   data(record.stage,'quality',owner.dataset.e04Quality);
   data(record.stage,'qualitySystem',owner.dataset.e04QualitySystem);
   data(record.stage,'tooltip',el.closest('#d08-item-tooltip')?'1':'0');
   prop(record.stage,'--r4-frame','var('+quality.frameToken+')');
   data(record.stage,'frameToken',quality.frameToken);
   prop(record.stage,'--r4-q',quality.presentationColor);
   record.color=quality.presentationColor;
   const settled=el.closest('dialog[data-e04-item-settled="1"]');
   const receipt=settled?.dataset.nlR4Receipt;
   if(receipt){
    if(!receiptStarts.has(receipt))receiptStarts.set(receipt,performance.now()/1000);
    record.started=receiptStarts.get(receipt);
    record.stage.dataset.receiptAction=settled.dataset.nlR4Action||'';
    if(receiptStarts.size>32)receiptStarts.delete(receiptStarts.keys().next().value);
   }else{record.started=-100;delete record.stage.dataset.receiptAction;}
  }
  if(stages.size&&!raf)raf=requestAnimationFrame(tick);
 }
 function tick(now){
  raf=0;if(now-last<50){if(stages.size)raf=requestAnimationFrame(tick);return;}last=now;
  for(const r of stages){
   if(!r.el.isConnected||!r.stage.isConnected){stages.delete(r);continue;}
   const big=r.stage.dataset.big==='1',artAnchor=r.stage.dataset.anchor==='art';
   const activeView=!document.hidden&&r.stage.dataset.tooltip!=='1'&&(big||r.el.matches(':hover,:focus-visible,[data-d09-selected="1"]')||r.el.closest('dialog[open]'));
   // Static shelf cells have stable relative geometry. Recheck only on
   // attach, activation, or a bounded 250ms refresh; do not force layout
   // and style recalculation for all 24 tiles on every animation tick.
   if(!r.geometry||now>=(r.measureAt||0)||activeView!==r.wasActive){
    const h=r.el.getBoundingClientRect(),a=r.art.getBoundingClientRect();
    const size=Math.max(0,Math.min(artAnchor?Math.max(a.width,a.height)+(big?12:4):h.width-2,artAnchor?Math.max(a.width,a.height)+(big?12:4):h.height-2));
    r.measureAt=now+250;r.visible=h.width>0&&h.height>0&&size>=4;
    if(r.visible){
     const x=artAnchor?a.left-h.left+(a.width-size)/2:(h.width-size)/2;
     const y=artAnchor?a.top-h.top+(a.height-size)/2:(h.height-size)/2;
     const geometry=[x,y,size].join(',');
     if(r.geometry!==geometry){Object.assign(r.stage.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});r.geometry=geometry;}
     const src=r.art.currentSrc||r.art.src;
     if(src&&src!==r.src){prop(r.stage,'--r4-art','url('+JSON.stringify(src)+')');r.src=src;}
    }
   }
   r.wasActive=activeView;
   if(!r.visible){data(r.stage,'live','0');continue;}
   data(r.stage,'live',activeView&&!reduced.matches?'1':'0');
   const cv=r.stage.querySelector('canvas');
   if(!activeView||reduced.matches){if(cv.width>1){cv.width=1;cv.height=1;}continue;}
   C[Number(r.stage.dataset.tier)]=r.color;
   power=.48+.15*Number(r.stage.dataset.band||0);
   eventTime=r.started;eventKind='upgrade';
   fx(r.stage,now/1000,r.id);
  }
  if(stages.size)raf=requestAnimationFrame(tick);
 }
 return {attach,qualityInfo:el=>qualities[el.dataset.e04QualitySystem]?.[el.dataset.e04Quality]||null};
})();
window.__NL_R4_ATTACH__=root=>{nlR4Gear.attach(root);if(root.matches?.('dialog.e04-item-dialog'))nlPremiumSkin.paintItemWindow(root);};
/* Attached to existing native full-composition cycle. No observers, timers,
   replicated buttons, transactions, fixture data, save writes or input handlers. */
const nlPremiumSkin=(()=>{
 const owned=new Set();
 const componentOwners=/*__GOLDEN_COMPONENT_OWNERS__*/;
 const tag=(node,groups,role)=>{
  if(!node)return;
  if(node.dataset.nlV3Own!==groups)node.dataset.nlV3Own=groups;
  if(role&&node.dataset.nlV3Role!==role)node.dataset.nlV3Role=role;
  owned.add(node);
 };
 const all=(root,selector,groups,role)=>root.querySelectorAll(selector).forEach(n=>tag(n,groups,role));
 const clear=()=>{for(const node of owned){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}owned.clear();};
 function paintBattle(root){
  if(!root||!root.classList.contains('nl-side-battle-cards'))return;
  // Only existing HUD containers: NEVER own canvas, its wrapper geometry,
  // portrait images, team health tracks, native hit cells or effect chips.
  all(root,'.battle-head,.battle-footer','paint','hud-chrome');
  all(root,'.bt-unit-inspector','paint text','hud-inspector');
  all(root,'.bt-action-receipt','paint text','hud-receipt');
  all(root,'.battle-tools button,.bt-close,.bt-ce-history-button','paint text','hud-control');
  all(root,'.nl-battle-hero-tile','paint text','hud-commander');
  all(root,'.nl-battle-hero-tile small','text','hud-name');
  all(root,'.nl-battle-card-numbers','geometry','hud-numbers');
  all(root,'.nl-battle-card-value,.nl-battle-card-morale-value','geometry text','hud-number');
  all(root,'.nlux-round','paint text','hud-round');
 }
 // R15: presentation semantics on actual native controls. Never add fake
 // values, duplicate buttons, grant actions or change native disabled state.
 function semanticHierarchy(root){
  if(!root)return;
  for(const b of root.querySelectorAll('button[data-nli-action],button.e04-item-open,button[data-nlc-action],button[data-nlh-action],button[data-city-action],button[data-nli-shop]')){
    const action=(b.dataset.nliAction||b.dataset.nlcAction||b.dataset.nlhAction||b.dataset.cityAction||'').toLowerCase();
    const role=b.matches('.e04-item-open')?'primary':/^(sell|discard|reset|divorce|unequip|remove)$/.test(action)?'destructive':/^(equip|buy|reinforce|upgrade|train|recruit|claim|build|collect|start|awaken|promote|refine|mobile-promote|mobile-refine)$/.test(action)?'primary':'secondary';
    b.dataset.nlSemanticAction=role;
  }
  for(const card of root.querySelectorAll('.d09-tile[data-e04-quality]')){
    card.dataset.nlSemanticQuality='1';
  }
  for(const v of root.querySelectorAll('.d09-stat-sheet em,.nli-compare-grid em,.nli-compare-grid b,.nli-compare-grid span')){
    const t=v.textContent.trim().replace(/\u2212/g,'-');
    if(/^\s*\+\s*[\d.,]/.test(t))v.dataset.nlSemanticDelta='up';
    else if(/^\s*-\s*[\d.,]/.test(t))v.dataset.nlSemanticDelta='down';
    else if(v.hasAttribute('data-nl-semantic-delta'))delete v.dataset.nlSemanticDelta;
  }
 }
 // Commercial hierarchy: enrich the existing native selection, do not
 // substitute an inventory renderer. DOM annotations survive only this view.
 function composeArmory(root){
  if(!root)return;
  for(const tile of root.querySelectorAll('.d09-tile[data-e04-quality]')){
   const q=nlR4Gear.qualityInfo(tile);if(!q)continue;
   tile.style.setProperty('--nl-item-quality',q.presentationColor);
   let label=tile.querySelector(':scope>.nl-commercial-quality');
   if(!label){label=document.createElement('span');label.className='nl-commercial-quality';tile.append(label);}
   const mark=tile.querySelector('.d09-worn-mark'),status=mark?(mark.classList.contains('d09-other')?'Tướng khác':'Đang dùng'):'';
   label.textContent=q.name;label.title=q.name+(status?' · '+status:'');
   tile.dataset.nlCommercialOwner=mark?(mark.classList.contains('d09-other')?'other':'current'):'bag';
  }
  for(const card of root.querySelectorAll('.nli-gear[data-e04-quality]')){
   const q=nlR4Gear.qualityInfo(card),head=card.querySelector(':scope>header');if(!head||!q)continue;
   card.style.setProperty('--nl-item-quality',q.presentationColor);
   let meta=head.querySelector('.nl-commercial-item-meta');
   if(!meta){meta=document.createElement('div');meta.className='nl-commercial-item-meta';head.append(meta);}
   const owned=card.dataset.e04Owned==='1',level=Number(card.dataset.e04Level)||1,cap=Number(card.dataset.e04Cap)||1;
   const existing=card.querySelector('[data-nli-action="unequip"]'),buy=card.querySelector('[data-nli-action="buy"]'),equip=card.querySelector('[data-nli-action="equip"]');
   const state=existing?'Đang trang bị':buy?(buy.disabled?'Chưa thể mua':'Có thể mua'):owned?(equip?.disabled?'Chưa thể trang bị':'Trong kho'):'';
   const parts=[['quality',q.name],...(owned?[['enhance','+'+Math.max(0,level-1)+' / +'+Math.max(0,cap-1)]]:[]),...(state?[['state',state]]:[])];
   const key=JSON.stringify(parts);if(meta.dataset.key!==key){meta.replaceChildren();for(const [kind,text] of parts){const span=document.createElement('span');span.dataset.kind=kind;span.textContent=text;meta.append(span);}meta.dataset.key=key;}
   meta.dataset.state=existing?'equipped':(buy?.disabled||equip?.disabled)?'locked':'ready';
   card.dataset.nlCommercialArmory='1';
   const h4=card.querySelector('.d09-stat-sheet>section:first-child>h4');
   if(h4&&!h4.dataset.nlCommercialTitle){h4.replaceChildren(document.createTextNode('Chỉ số thực chiến'));const small=document.createElement('small');small.textContent='Hiện tại · tăng do nâng cấp';h4.append(small);h4.dataset.nlCommercialTitle='1';}
   const actions=card.querySelector(':scope>.nli-buttons');
   if(actions){
    const primary=existing||equip||buy;
    for(const b of actions.querySelectorAll('button')){
     const destructive=b.dataset.nliAction==='sell'||b.dataset.nliAction==='unequip';
     b.dataset.nlCommercialAction=b===primary?(existing?'secondary':'primary'):destructive?'danger':'secondary';
    }
   }
   const open=card.querySelector(':scope>.e04-item-open');if(open)open.dataset.nlCommercialAction='secondary';
  }
  for(const v of root.querySelectorAll('.nli-compare-grid strong.up,.nli-compare-grid strong.down')){
   v.dataset.nlSemanticDelta=v.classList.contains('up')?'up':'down';
  }
 }
 function paintItemWindow(dialog){
  if(!dialog?.matches('dialog.e04-item-dialog'))return;
  tag(dialog,'paint','item-window');semanticHierarchy(dialog);composeArmory(dialog);
  all(dialog,'.e04-item-dialog-head','paint','window-heading');
  // Keep the transaction controls and source facts. Collapse only the
  // existing explanatory Wiki paragraphs into an accessible disclosure.
  if(dialog.matches('[data-d09-forge]')){
   const card=dialog.querySelector('.nli-gear[data-uid]');
   if(card&&!card.querySelector(':scope>.nl-native-source-detail')){
    const notes=[...card.querySelectorAll(':scope>p')].filter(e=>/^(Chỉ số gốc Wiki|Wiki · cấp trang bị)/.test(e.textContent.trim())&&!e.querySelector('button,input,select,a'));
    if(notes.length){
     const detail=document.createElement('details');detail.className='nl-native-source-detail';
     const summary=document.createElement('summary');summary.textContent='Thông số nguồn';detail.append(summary);
     notes[0].before(detail);notes.forEach(e=>detail.append(e));
    }
   }
  }
 }
 function mount(){
  if(!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){clear();return;}
  const previous=new Set(owned);owned.clear();
  const hero=document.querySelector('#view .nlh-root[data-premium-system="hero"][data-nlux-rebuild="heroes-r2"]:not(.nl-pane-hidden)');
  const city=app.dataset.nlScreen==='city'&&app.dataset.nluxCityMode==='map'?document.querySelector('#view .rc-v3-city[data-nlux-city-design="r4"]:not(.nl-pane-hidden)'):null;
  const equipment=Array.from(document.querySelectorAll('#view .nli-panel[data-d09-armory]')).find(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  const battleRoot=document.querySelector('#battle-mount .battle-window.nl-side-battle-cards');
  // Native shell is persistent across all routes, not only four pilots.
  // Leave non-pilot view backgrounds and scene geometry to native composers.
  if(!app.classList.contains('nl-rc-v3')){for(const node of previous){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}return;}
  tag(app,'paint text','shell');
  const view=document.getElementById('view');semanticHierarchy(view);
  if(hero||city||equipment||battleRoot)tag(view,'paint','view');
  // Existing RC component IDs already identify these non-scene surfaces.
  // Share material only, never replace art-led stages or target maps.
  if(view){
   for(const node of view.querySelectorAll('[data-rc-component]')){
    const owner=componentOwners[node.dataset.rcComponent];
    if(owner==='shared-panel'&&!node.querySelector('[data-rc-component="native-p2-battle-canvas"],canvas'))tag(node,'paint','management-surface');
   }
   // Restore the same Royal Crimson surface hierarchy on the native
   // deployment and task views. Keep terrain, map and faction art as
   // native scenes; only claim known non-art containers and leaf cards.
   if(app.dataset.nlScreen==='formation'){
    all(view,'.nl-command-deployment .nl-deploy-head,.nl-command-deployment .nl-deploy-command,.nl-command-deployment .nl-deploy-roster,.nl-command-deployment .nl-deploy-foot,.nl-command-deployment .nlux-selected-intel,.nl-command-deployment>.e01-formation-info','paint','formation-panel');
    all(view,'.nl-command-deployment .nl-deploy-grid .nl-deploy-position.occupied','paint','formation-position');
    all(view,'.nl-command-deployment .e01-formation-info>header','paint','family-heading');
    all(view,'.nl-command-deployment .e01-formation-info details,.nl-command-deployment .e01-formation-choice','paint','formation-decision');
    all(view,'.nl-command-deployment .e01-formation-info select,.nl-command-deployment .nl-deploy-roster select,.nl-command-deployment .nl-deploy-roster input','paint','native-choice');
    all(view,'.nl-command-deployment .e01-modifiers','paint','formation-modifiers');
    all(view,'.nl-command-deployment[data-war-room="1"] .e01-section-title','paint text','formation-subtitle');
    all(view,'.nl-command-deployment[data-war-room="1"] .war-plan-details','paint','formation-decision');
    all(view,'.nl-command-deployment .nlux-selected-intel','paint','decision-panel');
    all(view,'.nl-command-deployment .nl-deploy-card','paint','formation-card');
    all(view,'.nl-command-deployment .nl-deploy-lanes','paint','formation-lanes');
    all(view,'.nl-command-deployment .nl-deploy-card-copy','paint text','formation-caption');
    all(view,'.nl-command-deployment .nl-deploy-card-state','paint text','formation-status');
    all(view,'.nl-command-deployment .nl-deploy-name','text','formation-name');
   }
   if(app.dataset.nlScreen==='quests'){
    all(view,'.rc-v3-quest-lane','paint','quest-lane');
    all(view,'.rc-v3-quest-lane-head','paint','quest-heading');
    all(view,'.rc-v3-quest-lane-tasks','geometry','quest-task-list');
    for(const task of view.querySelectorAll('.rc-v3-quest-task')){
     tag(task,'paint geometry','quest-task');
     const progress=task.querySelector('.tiny')?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
     const action=task.querySelector('.feature-footer button');
     if(progress&&Number(progress[2])>0){
      const n=Number(progress[1]),total=Number(progress[2]);
      task.dataset.nlV3Progress=n>=total?'complete':n>0?'active':'empty';
     }else delete task.dataset.nlV3Progress;
     task.dataset.nlV3Action=action&&!action.disabled&&action.getAttribute('aria-disabled')!=='true'?'available':'unavailable';
     const footer=task.querySelector(':scope>.feature-footer');
     const destination={upgrade:['city','Đến Thành trì'],research:['tech','Đến Khoa kỹ'],train:['heroes','Đến Võ tướng'],enlist:['barracks','Đến Doanh trại'],battle:['campaign','Đến Chinh phạt'],patrol:['world','Đến Bản đồ']}[task.dataset.rcQuestTask];
     if(footer&&destination&&progress&&Number(progress[1])<Number(progress[2])){
       const nativeNav=app.querySelector('.nav[data-tab="'+destination[0]+'"]');
       if(nativeNav&&!footer.querySelector('.nl-commercial-quest-go')){
         const go=document.createElement('button');go.type='button';go.className='nl-commercial-quest-go';go.textContent=destination[1];go.dataset.route=destination[0];
         go.addEventListener('click',event=>{
           event.preventDefault();event.stopPropagation();
           const candidates=[...app.querySelectorAll('.nav[data-tab="'+destination[0]+'"]')];
           const target=candidates.find(n=>n.getClientRects().length)||candidates[0];
           target?.click();
         });
         footer.append(go);
       }
     }else footer?.querySelector('.nl-commercial-quest-go')?.remove();
     const title=task.querySelector(':scope>h3');
     if(title&&progress&&Number(progress[2])>0){
       let chip=task.querySelector(':scope>.nl-commercial-quest-status');
       if(!chip){chip=document.createElement('span');chip.className='nl-commercial-quest-status';title.after(chip);}
       chip.textContent=Number(progress[1])>=Number(progress[2])?'Đủ mục tiêu':Number(progress[1])>0?'Đang thực hiện':'Chưa thực hiện';
     }
     all(task,':scope>h3','text','objective-name');
     all(task,':scope>p','text','objective-copy');
     all(task,':scope>.feature-footer','paint','objective-footer');
    }
   }
   if(app.dataset.nlScreen==='nation'){
    all(view,'.rc-v3-faction-card :is(h2,h3)','text','faction-title');
    // Scene URL is already authored by the native faction component.
    // Claim only paint where that URL is actually present.
    for(const node of view.querySelectorAll('.rc-v3-faction-card[data-rc-faction]')){
      if(node.style.getPropertyValue('--rc-faction-scene'))tag(node,'paint','faction-stage');
    }
   }
   if(app.dataset.nlScreen==='world'){
    all(view,'.rc-v3-world-command-deck','paint','decision-panel');
    all(view,'.rc-v3-world-command-tabs .rc-v3-world-tab','paint','native-tab');
   }
   if(app.dataset.nlScreen==='tech'){
    all(view,'.rc-tech-inspector','paint','decision-panel');
    all(view,'.rc-tech-node-grid','geometry','research-grid');
    all(view,'.rc-tech-node','paint geometry','research-node');
    all(view,'.rc-tech-node-icon','paint geometry','research-icon');
    all(view,'.rc-tech-node-copy strong','text','research-name');
    all(view,'.rc-tech-node-copy>span','text','research-level');
    all(view,'.rc-tech-inspector h2','text','decision-title');
   }
   if(app.dataset.nlScreen==='tower'){
    all(view,'.rc-v3-tower-track','paint','progress-track');
    all(view,'.rc-v3-tower-floor','paint text','progress-node');
    all(view,'.rc-v3-tower-milestone','paint','progress-milestone');
   }
   if(app.dataset.nlScreen==='replays'){
    all(view,'.rc-v3-replay-archive','paint','archive-panel');
    all(view,'.rc-v3-replay-list-head','paint','family-heading');
   }
   for(const dialog of view.querySelectorAll('dialog.e04-item-dialog[open]'))paintItemWindow(dialog);
  }
  all(app,'.topbar,#rc-bottom-dock,#nl-screen-toolbar,#rc-global-menu','paint text','chrome');
  all(app,'.topbar .res,.topbar #save,#rc-bottom-dock .nav,#rc-global-menu .nav,#nl-screen-toolbar button,#nl-screen-toolbar select','paint text','chrome-action');
  all(app,'.topbar .res b,#rc-bottom-dock .nav b,#nl-screen-title,#nl-screen-caption','text paint','chrome-label');
  for(const el of app.querySelectorAll('.topbar .res'))if(!el.matches('button,a,[tabindex]'))el.tabIndex=0;
  if(hero)for(const el of hero.querySelectorAll('.nlh-hero-stat'))if(!el.hasAttribute('tabindex'))el.tabIndex=0;
  if(equipment){
   // Native D09 owns layout/actions; only top-level shell and inspector
   // retain shared paint. Release the redundant inner surfaces to D09.
   tag(equipment,'paint text','inventory');composeArmory(equipment);
   all(equipment,'.d09-inspector','paint','inventory-surface');
   if(app.dataset.nlScreen==='equipment'){
    all(equipment,'.d09-shelf','paint','inventory-shelf');
    all(equipment,'.d09-icon-grid','paint geometry','inventory-grid');
   }
   all(equipment,'.d09-inspector .nli-gear[data-d09-selected="1"]','paint geometry','inventory-detail');
   all(equipment,'.nli-heading h2','paint text','inventory-heading');
   all(equipment,'.nli-tabs button,.nli-switch button,.nli-buttons button,.nli-pages button,.d09-roster-pager button,[data-nli-action="buy"],[data-nli-action="equip"],[data-nli-action="unequip"]','paint text','inventory-control');
   all(equipment,'.d09-tile[data-d09-select]','text','inventory-tile');
   all(equipment,'.d09-tile small,.d09-tile b','text','inventory-label');
  }
  if(battleRoot)paintBattle(battleRoot);
  if(hero){
   tag(hero,'paint geometry text','hero');window.__NL_SPINE_HERO__?.mount(hero);
   all(hero,':scope>.rc-v3-system-dock','paint geometry text','hero-nav');
   all(hero,':scope>.rc-v3-hero-main','paint geometry','hero-main');
   all(hero,'.rc-v3-hero-artwell','paint geometry','artwell');
   all(hero,'.rc-v3-hero-infowell','paint geometry text','infowell');
   all(hero,'.nlh-detail,.nlh-main-body','paint text','infowell');
   all(hero,'.nlh-hero-overview','paint geometry text','overview');
   // Compose the existing live sections in natural document flow. The legacy
   // two-dimensional grid reserved rows for nodes that live in a nested grid.
   // Reparent only existing presentation nodes, no clone or replacement action.
   const overview=hero.querySelector('.nlh-hero-overview');
   if(overview&&!overview.dataset.nlImperialLayout){
     const summary=overview.querySelector('.nlux-hero-summary'),readout=overview.querySelector('.nlux-hero-readout'),stats=overview.querySelector('.nlux-hero-combat-sheet'),gear=overview.querySelector('.nlh-hero-gear-preview'),skill=overview.querySelector('.nlh-overview-skill'),actions=overview.querySelector('.nlh-hero-actions');
     if(summary&&readout&&stats&&gear&&skill&&actions){
       readout.append(stats);readout.setAttribute('aria-label','Năng lực chiến đấu');
       overview.append(summary,readout,gear,skill);
       // Reserve a permanent action strip outside the scrollable detail.
       // Move the real buttons, preserving handlers and disabled state.
       const body=overview.closest('.nlh-main-body'),detail=body?.closest('.nlh-detail');
       if(body&&detail){body.after(actions);detail.dataset.nlImperialActions='1';}
       else overview.append(actions);
       overview.dataset.nlImperialLayout='1';
     }
   }
   all(hero,'.nlh-profile','paint','portrait-profile');
   all(hero,'.nlh-hero-art','paint','portrait-stage');
   all(hero,'.nlh-art-identity','paint geometry text','portrait-caption');
   all(hero,'.nlh-art-identity h2,.nlh-art-identity .nlh-rank-ribbon,.nlh-grade-badge','paint text','duplicate-identity');
   const skill=overview?.querySelector('.nlh-overview-skill'),entry=skill?.querySelector('.rc-b05-entry'),name=entry?.querySelector('b')?.textContent?.trim(),source=name&&window.__NL_AF_SKILL_ART__?.[name];
   if(entry&&source?.uri&&!entry.querySelector('[data-nl-imperial-skill-art]')){
     const icon=document.createElement('img');icon.src=source.uri;icon.alt='';icon.dataset.nlImperialSkillArt=source.id||name;entry.prepend(icon);
   }
   all(hero,'.nlux-hero-summary','paint geometry text','summary');
   all(hero,'.nlh-section-head,.nlh-hero-power,.nlh-overview-meta','paint text','readout');
   all(hero,'.nlh-section-head :is(strong,span,b),.nlh-hero-power :is(strong,span,small),.nlh-overview-meta :is(span,b)','paint text','readout-text');
   all(hero,'.nlux-hero-readout','geometry','readout-grid');
   all(hero,'.nlux-hero-combat-sheet','paint geometry text','stats');
   all(hero,'.nlh-hero-gear-preview','paint geometry text','gear');
   all(hero,'.nlh-overview-skill','paint geometry text','skill');
   all(hero,'.nlh-hero-actions','paint geometry text','actions');
   all(hero,'.nlh-hero-stat-grid','geometry','stat-grid');
   all(hero,'.nlh-hero-stat','paint geometry text','stat-cell');
   all(hero,'.nlh-hero-gear-grid','geometry','gear-grid');
   all(hero,'.nlh-hero-gear-slot','paint geometry text','gear-slot');
   all(hero,'.nlh-hero-stat :is(b,small),.nlh-hero-gear-slot :is(b,small,em),.nlh-hero-gear-preview header :is(b,span),.nlux-hero-combat-sheet h4,.nlux-hero-skill-title,.nlh-overview-skill :is(b,p,span,small,.rc-skill-effect,.rc-training-quote)','paint text','body-copy');
   all(hero,'.rc-v3-system-dock :is(.nlh-ux-group,.nlh-system-button),.nlh-hero-actions button,.nlh-hero-gear-preview header button,.rc-b05-entry button,.nlux-b03-picker>summary,.nlh-art-tab','paint text','control');
   all(hero,'.rc-v3-art-tabs-bar,.nlh-art-tabs,.nlux-b03-picker-panel,.nlh-roster','paint text','secondary-surface');
   all(hero,'.nlux-b03-picker','geometry','picker');
   all(hero,'.rc-b03-ornament-frame','paint geometry','retired-ornament');
   // Native portrait, splash, cropping, art variants and original icon sources stay untouched.
  }
  if(city){
   tag(city,'paint geometry text','city');
   all(city,':scope>.rc-v3-city-panorama','paint geometry','panorama');
   all(city,':scope>.rc-v3-city-command','paint geometry text','treasury');
   all(city,':scope>.nlux-city-edge','paint geometry text','city-command');
   all(city,':scope>.nlux-city-guide-host','paint geometry text','guide-host');
   all(city,'.rc-v3-city-resources,.nlux-city-tasks,.city-ux-services,.nlux-city-crest,.nlux-city-daily,.nlux-city-income-more,.city-ux-tax,.city-ux-resource,.city-ux-income','paint text','city-block');
   // Native map, building labels, hitboxes and their generated CSS are excluded.
   all(city,'.rc-v3-city-command :is(h3,h4,b,strong,small,p,span,summary),.nlux-city-edge :is(h3,h4,b,strong,small,p,span,summary)','paint text','body-copy');
   all(city,'.rc-v3-city-command button:not([data-focus-building]),.nlux-city-edge button:not([data-focus-building])','paint text','control');
   const guide=city.querySelector('#nl-player-guide');tag(guide,'paint text','guide');
  }
  for(const node of previous)if(!owned.has(node)&&node.isConnected){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}
  nlR4Gear.attach(document);
 }
 return {mount,clear,paintBattle,paintItemWindow};
})();
