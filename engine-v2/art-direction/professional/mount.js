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
 // Popup state belongs to the existing native presentation controller, not
 // to a transient city DOM node. The native renderer can replace that node.
 let cityPopup='',cityIncomeOpen=false,cityPopupEventsBound=false;
 const cityMapRoot=()=>app.dataset.nlScreen==='city'&&app.dataset.nluxCityMode==='map'?document.querySelector('#view .rc-v3-city[data-nlux-city-design="r4"]:not(.nl-pane-hidden)'):null;
 function syncCityPopup(root){
  if(!root)return;
  root.dataset.nlCityPopup=cityPopup;
  for(const b of root.querySelectorAll(':scope>.nl-city-popup-dock button[data-nl-city-popup-toggle]')){
   b.setAttribute('aria-expanded',String(b.dataset.nlCityPopupToggle===cityPopup));
  }
  const more=root.querySelector('.nlux-city-income-more');
  if(more&&more.open!==cityIncomeOpen)more.open=cityIncomeOpen;
 }
 function setCityPopup(key,root){
  cityPopup=key;
  if(key!=='treasury')cityIncomeOpen=false;
  syncCityPopup(root);
 }
 function bindCityPopupEvents(){
  if(cityPopupEventsBound)return;
  cityPopupEventsBound=true;
  // Capture only our presentation controls on the persistent document.
  // Native gameplay buttons and building hitboxes keep their existing handlers.
  document.addEventListener('click',e=>{
   const root=cityMapRoot();if(!root||!root.contains(e.target))return;
   const toggle=e.target.closest('button[data-nl-city-popup-toggle]');
   if(toggle&&root.contains(toggle)){
    e.preventDefault();e.stopPropagation();
    setCityPopup(cityPopup===toggle.dataset.nlCityPopupToggle?'':toggle.dataset.nlCityPopupToggle,root);
    return;
   }
   const summary=e.target.closest('.nlux-city-income-more>summary');
   if(summary&&cityPopup==='treasury'){
    e.preventDefault();e.stopPropagation();
    cityIncomeOpen=!cityIncomeOpen;syncCityPopup(root);
    return;
   }
   if(e.target.closest('.city-visual'))setCityPopup('',root);
  },true);
  document.addEventListener('keydown',e=>{
   const root=cityMapRoot();
   if(e.key!=='Escape'||!root||!cityPopup)return;
   const key=cityPopup;setCityPopup('',root);
   root.querySelector('[data-nl-city-popup-toggle="'+key+'"]')?.focus();
   e.preventDefault();e.stopPropagation();
  },true);
 }
 const clear=()=>{cityPopup='';cityIncomeOpen=false;for(const node of owned){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}owned.clear();};
 function paintBattle(root){
  if(!root||(!root.classList.contains('nl-side-battle-cards')&&root.dataset.nlR3Clover!=='1'))return;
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
 // Shared vector pictograms, purpose-designed for semantic readability.
 // Existing item paintings and rarity borders retain their native owners.
 const semPaths={
 physical:['#f3bd7b','M5 19L19 5M14 5h5v5M3 17l4 4M6 16l2 2M4 20l-1 1'],
 tactic:['#e9aaef','M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM12 8v8M8 12h8'],
 strategy:['#99d6fa','M4 20C5 10 9 4 20 3 20 14 14 19 4 20zM4 20L17 7M8 16l1-6M12 12l6-1'],
 tank:['#a6c5ea','M12 3l8 3v7c0 4-4 7-8 9-4-2-8-5-8-9V6zM12 6v12M7 11h10'],
 tdef:['#c6a8ed','M12 2l9 5v7l-9 8-9-8V7zM7 10l5-4 5 4-5 7z'],
 mdef:['#7fdce0','M12 2l9 5v10l-9 5-9-5V7zM12 6l5 6-5 6-5-6z'],
 hp:['#e9a19a','M12 21S2 15 2 8c0-5 7-7 10-1 3-6 10-4 10 1 0 7-10 13-10 13z'],
 critical:['#ffad83','M12 2l2.5 7.5L22 7l-5 6 5 5-8-1-2 5-2-5-8 1 5-5-5-6 7.5 2.5z'],
 dodge:['#8be3c7','M3 18l6-6-3-3 9-5-3 6 5 3-6 7M2 11h4M17 7h5M16 20h5'],
 counter:['#efcf83','M19 9a8 8 0 10 0 8M19 3v6h-6M15 15l-6 6M9 15v6h6'],
 speed:['#a5e5eb','M13 2L5 14h7l-1 8 8-12h-7z'],
 accuracy:['#f2d58c','M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 1v6M12 17v6M1 12h6M17 12h6'],
 lifesteal:['#dc8eac','M12 2C9 7 5 12 5 15a7 7 0 0014 0c0-3-4-8-7-13zM9 15h6M12 12v6'],
 morale:['#f2d18a','M5 5v17M5 6c5-4 9 3 15-1v11c-6 4-10-3-15 1'],
 heal:['#8ce5a0','M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
 weapon:['#e0c494','M5 19L19 5M14 4l6 0v6M3 17l4 4'],
 armor:['#c4d3e0','M7 3l-5 4 3 5 2-2v11h10V10l2 2 3-5-5-4-5 4z'],
 horse:['#dbbe8c','M7 20l-2-7 8-10 5 4 3 8-6 2-2-3-2 6zM15 9h1'],
 book:['#a6d4eb','M3 5c4-2 7-2 9 1 2-3 5-3 9-1v15c-4-2-7-2-9 1-2-3-5-3-9-1zM12 6v15'],
 cloak:['#ccb0ed','M8 3h8l5 18H3zM8 3l4 7 4-7'],
 shield:['#a6c5ea','M12 3l8 3v7c0 4-4 7-8 9-4-2-8-5-8-9V6zM12 7v10'],
 artifact:['#c4e4aa','M12 2l8 7-8 13-8-13zM4 9h16M8 9l4 13 4-13'],
 silver:['#c4cfdf','M3 14l4-6h10l4 6-4 4H7zM3 14h18M9 8l3-3 3 3'],
 gold:['#f7ce72','M3 14l4-6h10l4 6-4 4H7zM3 14h18M9 8l3-3 3 3'],
 jade:['#8de1b0','M12 2l8 6v8l-8 6-8-6V8zM4 8h16M8 8l4 14 4-14M12 2l-4 6 4 5 4-5z'],
 iron:['#b9c6cc','M3 8h18v8H3zM3 8l4-4h10l4 4M6 16v4h12v-4'],
 grain:['#e2ce92','M12 22V3M12 8C4 8 4 2 4 2c8 0 8 6 8 6M12 13c8 0 8-6 8-6-8 0-8 6-8 6M12 18c-8 0-8-6-8-6 8 0 8 6 8 6'],
 arrow:['#d6c7af','M3 12h18m-6-6 6 6-6 6'],
 up:['#8ce5a0','M12 3l-7 8h4v10h6V11h4z'],
 down:['#ff9a97','M12 21l-7-8h4V3h6v10h4z'],
 check:['#8ce5a0','M3 12l6 6L21 6'],
 lock:['#c9b8ac','M6 10V7a6 6 0 0112 0v3M4 10h16v11H4z'],
 forge:['#e9ba77','M4 21l9-9M9 5l5-3 7 7-3 5-9-9z'],
 refine:['#c6a8ed','M12 2l8 8-8 12-8-12zM4 10h16M8 10l4 12 4-12'],
 equip:['#e8c78b','M12 2l8 4v8l-8 8-8-8V6zM7 12l3 3 7-7']
 };
 const semKey={atk:'physical',catk:'tactic',matk:'strategy',int:'strategy',def:'tank',tdef:'tdef',mdef:'mdef',hp:'hp',crit:'critical',counter:'counter',dodge:'dodge',speed:'speed',accuracy:'accuracy',lifesteal:'lifesteal',heal:'heal',morale:'morale',weaponAtk:'weapon',horseAtk:'horse'};
 const semLabels={'Vật công':'physical','Pháp công':'tactic','Mưu công':'strategy','Vật phòng':'tank','Chiến phòng':'tdef','Mưu phòng':'mdef','Dẫn binh':'hp','Sinh lực':'hp','Bạo kích':'critical','Phản kích':'counter','Né tránh':'dodge','Tốc độ':'speed','Chính xác':'accuracy','Hút máu':'lifesteal','Sĩ khí':'morale','Trị liệu':'heal','Bạc':'silver','Vàng':'gold','Tranh Ngọc':'jade','Tranh Long Ngọc':'jade','Ngọc':'jade','Sắt':'iron','Lương':'grain','Vũ khí':'weapon','Giáp':'armor','Ngựa':'horse','Binh thư':'book','Áo choàng':'cloak','Thuẫn':'shield','Bảo vật':'artifact'};
 const semAction={equip:'equip',unequip:'equip',reinforce:'forge',refine:'refine','mobile-refine':'refine','mobile-promote':'up',buy:'silver',sell:'silver',use:'equip'};
 function semIcon(key){
   const def=semPaths[key];if(!def)return null;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('nl-sem-icon');svg.style.color=def[0];
   const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',def[1]);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.65');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);return svg;
 }
 function markIcon(el,key){if(!el||!semPaths[key])return;if(el.dataset.nlVisualIcon===key&&el.querySelector(':scope>.nl-sem-icon'))return;el.querySelector(':scope>.nl-sem-icon')?.remove();el.dataset.nlVisualIcon=key;el.prepend(semIcon(key));}
 function visualEquipment(root){
   if(!root)return;
   for(const el of root.querySelectorAll('[data-nl-stat-key]'))markIcon(el,semKey[el.dataset.nlStatKey]);
   for(const el of root.querySelectorAll('.d09-stat-sheet :is(section,details)>div>span:first-child,.d09-forge-lines>div>span:first-child,.nli-compare-grid>span,.nli-slot>span:first-of-type'))markIcon(el,semLabels[el.textContent.trim()]);
   for(const el of root.querySelectorAll('[data-nl-sem-key]'))markIcon(el,el.dataset.nlSemKey);
   for(const b of root.querySelectorAll('button[data-nli-tab]'))markIcon(b,b.dataset.nliTab);
   for(const tile of root.querySelectorAll('.d09-tile[data-nl-visual-roles]')){
     const key=tile.dataset.nlArtKind,roles=tile.dataset.nlVisualRoles.split(' ').filter(Boolean);
     let tag=tile.querySelector(':scope>.nl-gear-sem');if(!tag){tag=document.createElement('span');tag.className='nl-gear-sem';tile.append(tag);}
     const signature=[key,...roles].join('|');if(tag.dataset.signature!==signature){tag.replaceChildren();const slot=semIcon(key);if(slot)tag.append(slot);for(const r of roles.slice(0,2)){const icon=semIcon(r);if(icon)tag.append(icon);}tag.dataset.signature=signature;tag.title=[Object.keys(semLabels).find(k=>semLabels[k]===key)||key,...roles.map(r=>Object.keys(semLabels).find(k=>semLabels[k]===r)||r)].join(' · ');}
   }
   for(const card of root.querySelectorAll('.nli-gear[data-nl-visual-roles]')){
     const head=card.querySelector('.nl-commercial-item-meta');if(!head)continue;
     const roles=card.dataset.nlVisualRoles.split(' ').filter(Boolean);
     const signature=roles.join('|');let group=head.querySelector('.nl-gear-role-strip');
     if(!group){group=document.createElement('span');group.className='nl-gear-role-strip';head.append(group);}
     if(group.dataset.signature!==signature){group.replaceChildren();for(const r of roles){const icon=semIcon(r);if(icon){const wrap=document.createElement('span');const label=({physical:'Vật công',tactic:'Pháp công',strategy:'Mưu công',tank:'Phòng thủ / Dẫn binh'})[r]||Object.keys(semLabels).find(k=>semLabels[k]===r)||r;wrap.title=label;wrap.append(icon,document.createTextNode(label));group.append(wrap);}}group.dataset.signature=signature;}
     for(const v of head.querySelectorAll('[data-kind=state]'))markIcon(v,head.dataset.state==='equipped'?'check':head.dataset.state==='locked'?'lock':'equip');
     for(const v of head.querySelectorAll('[data-kind=enhance]'))markIcon(v,'forge');
   }
   for(const b of root.querySelectorAll('button[data-nli-action],button[data-nli-item-action],button.e04-item-open,button[data-nli-preview]')){
     const key=b.matches('[data-nli-preview]')?'accuracy':b.matches('.e04-item-open')?'forge':semAction[b.dataset.nliAction||b.dataset.nliItemAction];
     markIcon(b,key);
   }
   for(const v of root.querySelectorAll('.nli-compare-grid strong.up,.nli-compare-grid strong.down'))markIcon(v,v.classList.contains('up')?'up':'down');
   for(const v of root.querySelectorAll('.d09-forge-lines [data-nl-affordability]'))markIcon(v,v.dataset.nlAffordability==='enough'?'check':'lock');
 }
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
  tag(dialog,'paint','item-window');semanticHierarchy(dialog);composeArmory(dialog);visualEquipment(dialog);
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
 // World popup visibility is presentation-only and survives native rerenders.
 let worldPopupOpen=false,worldPopupBound=false;
 const worldRoot=()=>app.dataset.nlScreen==='world'?document.querySelector('#view .rc-v3-world-atlas:not(.nl-pane-hidden)'):null;
 function syncWorldPopup(root){
  if(!root)return;
  const value=worldPopupOpen?'1':'0';
  if(root.dataset.nlWorldPopup!==value)root.dataset.nlWorldPopup=value;
  for(const b of root.querySelectorAll('[data-rc-world-pane]')){
   const expanded=String(worldPopupOpen&&b.dataset.rcWorldPane===worldPane);
   if(b.getAttribute('aria-expanded')!==expanded)b.setAttribute('aria-expanded',expanded);
  }
 }
 function bindWorldPopup(){
  if(worldPopupBound)return;
  worldPopupBound=true;
  document.addEventListener('click',e=>{
   const root=worldRoot();if(!root||!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches)return;
   const target=e.target;
   if(!root.contains(target))return;
   if(target.closest('[data-nl-world-close]')){
    e.preventDefault();e.stopPropagation();worldPopupOpen=false;syncWorldPopup(root);
    root.querySelector('[data-rc-world-pane="'+worldPane+'"]')?.focus();return;
   }
   // Do not intercept native node selection or native tab/lazy-panel handlers.
   if(target.closest('[data-cl-node],[data-rc-world-pane]')){
    worldPopupOpen=true;syncWorldPopup(root);
   }
  },true);
  document.addEventListener('keydown',e=>{
   const root=worldRoot();if(!root||!worldPopupOpen||e.key!=='Escape')return;
   worldPopupOpen=false;syncWorldPopup(root);
   root.querySelector('[data-rc-world-pane="'+worldPane+'"]')?.focus();
   e.preventDefault();e.stopPropagation();
  },true);
 }
 function mount(){
  if(!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){clear();return;}
  const previous=new Set(owned);owned.clear();
  if(app.dataset.nlScreen!=='world')worldPopupOpen=false;
  const hero=document.querySelector('#view .nlh-root[data-premium-system="hero"][data-nlux-rebuild="heroes-r2"]:not(.nl-pane-hidden)');
  const city=app.dataset.nlScreen==='city'&&['map','context'].includes(app.dataset.nluxCityMode)?document.querySelector('#view .rc-v3-city[data-nlux-city-design="r4"]:not(.nl-pane-hidden)'):null;
  if(app.dataset.nlScreen!=='city'||app.dataset.nluxCityMode!=='map'){cityPopup='';cityIncomeOpen=false;}
  const equipment=Array.from(document.querySelectorAll('#view .nli-panel[data-d09-armory]')).find(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  const battleRoot=document.querySelector('#battle-mount .battle-window:is(.nl-side-battle-cards,[data-nl-r3-clover="1"])');
  // Native shell is persistent across all routes, not only four pilots.
  // Leave non-pilot view backgrounds and scene geometry to native composers.
  if(!app.classList.contains('nl-rc-v3')){for(const node of previous){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}return;}
  tag(app,'paint text','shell');
  const view=document.getElementById('view');semanticHierarchy(view);if(view)for(const panel of view.querySelectorAll('.nli-items-panel'))visualEquipment(panel);
  if(hero||city||equipment||battleRoot)tag(view,'paint','view');
  if(city&&app.dataset.nluxCityMode==='context'){
   tag(view,'paint geometry','city-context-view');
   const detail=view.querySelector(':scope>#detail-building[data-nlux-city-context="1"]:not(.nl-pane-hidden)');
   tag(detail,'paint geometry','city-building-popup');
   if(detail){
    all(detail,'.nlux-city-context-head','paint','city-popup-head');
    all(detail,'.nlux-city-context-layout>.rc-v3-building-detail','paint','city-popup-body');
    all(detail,'.rc-v3-building-level-track,.rc-v3-building-resource','paint','city-popup-track');
    all(detail,'.nlux-city-context-head .rc-v3-building-back','paint text','city-popup-back');
   }
  }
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
    const root=worldRoot();
    if(root){
     tag(root,'geometry','world-atlas');
     all(root,':scope>.rc-v3-world-map-stage','paint geometry','world-stage');
     all(root,'.cl-map','paint geometry','world-scene');
     all(root,'.cl-map-legend','paint geometry text','world-legend');
     all(root,':scope>.rc-v3-world-command-deck','paint geometry','world-deck');
     all(root,'.rc-v3-world-command-tabs','geometry','world-tabs');
     all(root,'.rc-v3-world-command-tabs .rc-v3-world-tab','paint geometry text','world-tab');
     all(root,'.rc-v3-world-command-panes','paint geometry','world-panes');
     all(root,'.rc-v3-world-pane','geometry','world-pane');
     all(root,'.rc-v3-world-pane>.cl-map-panel,.rc-v3-world-pane>.cl-field-panel','geometry','world-native-panel');
     all(root,'.cl-node[data-f03-asset] strong,.cl-node[data-f03-asset] small','text','world-marker-label');
     const panes=root.querySelector('.rc-v3-world-command-panes');
     if(panes&&!panes.querySelector(':scope>[data-nl-world-close]')){
      const close=document.createElement('button');close.type='button';close.dataset.nlWorldClose='1';
      close.setAttribute('aria-label','Đóng bảng bản đồ');close.textContent='Đóng ×';panes.prepend(close);
     }
     bindWorldPopup();syncWorldPopup(root);
    }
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
   tag(equipment,'paint text','inventory');composeArmory(equipment);visualEquipment(equipment);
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
   tag(hero,'paint geometry text','hero');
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
       // Put the actual current skill immediately below identity. Keep stats
       // and equipment in the same native scrollable sheet, not over the art.
       overview.append(summary,skill,readout,gear);
       const quote=skill.querySelector('.rc-training-quote');
       if(quote){
         const details=document.createElement('details');details.className='nl-skill-training-disclosure';
         const title=document.createElement('summary');title.textContent='Chi phí huấn luyện';
         details.append(title,quote);overview.append(details);
       }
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
   // Native skill readout already supplies verified pattern, axis, multiplier
   // and source morale cost. Present only known categories in the overview.
   // Keep original mechanics text in DOM for existing tooltip and B05 detail.
   if(entry&&!entry.dataset.nlSkillHierarchy){
     const mechanics=entry.querySelector('.rc-skill-effect'),copy=entry.querySelector(':scope>div'),button=entry.querySelector('[data-nlh-action="skillDetail"]');
     if(copy){
       const values=(mechanics?.textContent||'').split(' · ').map(x=>x.trim()).filter(Boolean);
       const patterns=new Set(['Một mục tiêu','Hai đòn','Hàng ngang','Hàng dọc','Toàn phe','Hậu quân','Hồi phục','Hỗ trợ sĩ khí']);
       const axes=new Set(['Vật công','Chiến công','Mưu công']);
       const summary=document.createElement('div');summary.className='nl-skill-facts';
       const add=(key,value)=>{const fact=document.createElement('span');fact.className='nl-skill-fact';fact.dataset.kind=key;fact.textContent=value;summary.append(fact);};
       const scope=values.find(x=>patterns.has(x)),axis=values.find(x=>axes.has(x));
       const cost=values.find(x=>/^Tiêu hao\s+\d+(?:[.,]\d+)?\s+sĩ khí$/i.test(x));
       if(axis)add('axis',axis);
       if(scope)add('scope',scope);
       if(cost)add('morale',cost.replace(/^Tiêu hao\s+/i,''));
       if(!summary.children.length)add('unknown','Xem hiệu lực');
       if(mechanics){mechanics.classList.add('nl-skill-tooltip-source');mechanics.after(summary);}else copy.append(summary);
       // The same native button opens the existing full detail dialog.
       if(button){button.textContent='Chi tiết';button.setAttribute('aria-label','Chi tiết chiến pháp '+(name||''));}
       entry.dataset.nlSkillHierarchy='1';
     }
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
   // One original city painting. The native E04 controller uses the same
   // cover projection for the picture, masks, and eleven hit targets.
   const scene=city.querySelector('.city-visual');
   if(scene){
    const box=scene.getBoundingClientRect(),ratio=box.width/Math.max(1,box.height);
    const mode=ratio>=1672/941&&ratio<=2.48?'camera-cover':'native';
    if(scene.dataset.nlResetCity!==mode)scene.dataset.nlResetCity=mode;
   }
   all(city,':scope>.rc-v3-city-command','paint geometry text','treasury');
   all(city,':scope>.nlux-city-edge','paint geometry text','city-command');
   all(city,':scope>.nlux-city-guide-host','paint geometry text','guide-host');
   // Own the exact rail nodes, never the native map, sprite or building hitboxes.
   all(city,'.rc-v3-city-command :is(h3,h4,b,strong,small,p,span,summary),.nlux-city-edge :is(h3,h4,b,strong,small,p,span,summary)','paint text','body-copy');
   all(city,'.rc-v3-city-resources,.nlux-city-tasks,.city-ux-services,.nlux-city-crest,.nlux-city-daily,.nlux-city-income-more,.city-ux-tax,.city-ux-income','paint geometry text','city-block');
   all(city,'.rc-v3-city-resources>header,.city-ux-income>div,.city-ux-tax>div,.city-ux-actions,.nlux-city-crest svg,.nlux-city-crest b,.nlux-city-crest small,.nlux-city-tasks>h4,.city-ux-services>h4,.nlux-city-income-more>summary,.nlux-city-daily>summary','paint geometry text','city-detail');
   all(city,'.rc-v3-city-command button:not([data-focus-building]),.nlux-city-edge button:not([data-focus-building])','paint geometry text','city-action');
   const guide=city.querySelector('#nl-player-guide');tag(guide,'paint text','guide');
   // Popups reuse original action elements; opening them never reflows the map.
   const panels={treasury:city.querySelector(':scope>.rc-v3-city-command'),command:city.querySelector(':scope>.nlux-city-edge')};
   let dock=city.querySelector(':scope>.nl-city-popup-dock');
   if(!dock){
    dock=document.createElement('nav');dock.className='nl-city-popup-dock';dock.setAttribute('aria-label','Điều khiển thành trì');
    for(const [key,label] of [['treasury','Ngân khố'],['command','Điều hành']]){
     const button=document.createElement('button');button.type='button';button.dataset.nlCityPopupToggle=key;button.textContent=label;
     button.setAttribute('aria-controls','nl-city-popup-'+key);button.setAttribute('aria-expanded','false');dock.append(button);
    }
    city.append(dock);
   }
   bindCityPopupEvents();
   tag(dock,'paint geometry text','city-popup-dock');
   all(dock,'button','paint geometry text','city-popup-toggle');
   for(const [key,panel] of Object.entries(panels))if(panel)panel.id='nl-city-popup-'+key;
   syncCityPopup(city);
  }
  for(const node of previous)if(!owned.has(node)&&node.isConnected){delete node.dataset.nlV3Own;delete node.dataset.nlV3Role;}
  nlR4Gear.attach(document);
 }
 return {mount,clear,paintBattle,paintItemWindow};
})();
