/* === NL-ROYAL-PRESENTATION-V3 ===
 * Shared Royal Crimson components and rebuilt layouts for the canonical game.
 * The DOM nodes which own native actions are reparented, never cloned.
 */
(()=>{'use strict';
 const app=document.getElementById('app'),kit=window.__NL_RC_UI_KIT__;
 if(!app||!kit)return;
 const iconIds=new Set(['palace','hero','formation','campaign','equipment','quests','nation','settings','menu','silver','grain','merit','battle','market','academy','barracks','mine','tavern','inventory','world','tower','weapon','armor','horse','tome','cloak','shield','relic']);
 const c6icons=window.__NL_C6__?.icons||{};
 const c6style=document.createElement('style');
 const img=k=>'url("'+c6icons[k]+'")';
 c6style.textContent='#app#app.nl-rc-v3 #view .rc-v3-hero-dialog-close{background:'+img('CONTROL_close')+' center/contain no-repeat!important;color:transparent!important;text-shadow:none!important}'+
 '#app#app.nl-rc-v3 #view .rc-v3-hero-quick-button{background:'+img('PLATE_red')+' center/100% 100% no-repeat!important}'+
 '#app#app.nl-rc-v3 #view .rc-v3-hero-quick-button:hover{background-image:'+img('PLATE_hover')+'!important}'+
 '#app#app.nl-rc-v3 #view .rc-v3-hero-quick-button:active{background-image:'+img('PLATE_pressed')+'!important}'+
 '#app#app.nl-rc-v3 #view .rc-v3-hero-quick-button:disabled{background-image:'+img('PLATE_disabled')+'!important}'+
 '#app.nl-rc-v3 #view .progress>div,#app.nl-rc-v3 #view .nlh-bar i{background-image:'+img('BARS_xp')+'!important;background-size:100% 100%!important}';
 if(c6icons.CONTROL_close)document.head.appendChild(c6style);
 const rasterNames={palace:'icon_city',hero:'icon_heroes',campaign:'icon_campaign',equipment:'icon_equipment',silver:'icon_silver',grain:'icon_grain',barracks:'icon_barracks',tavern:'icon_tavern',world:'icon_world',weapon:'gear_weapon_sword',armor:'gear_armor_breastplate',tome:'gear_book_tactics_scroll',shield:'gear_shield_dragon'};
 const icon=(name,cls='')=>{
  const src=c6icons['HUD_'+name]||window.__RC_UI_ASSETS__?.[rasterNames[name]]||window.__NL_C6__?.gear?.['b_'+name];
  return typeof src==='string'&&src.startsWith('data:image/')?'<img class="rc-v3-icon '+cls+'" data-c6="'+name+'" alt="" style="object-fit:contain" src="'+src+'">':iconIds.has(name)?'<svg class="rc-v3-icon '+cls+'" viewBox="0 0 48 48" aria-hidden="true"><use href="#rc-ico-'+name+'" xlink:href="#rc-ico-'+name+'"></use></svg>':'';
 };
 let cityControlHome=null;
 function restoreCityControls(){
  if(!cityControlHome)return;
  const {toolbar,controls,marker}=cityControlHome;
  if(marker?.isConnected&&marker.parentNode)marker.parentNode.insertBefore(controls,marker);
  else if(toolbar?.isConnected&&controls?.parentNode!==toolbar)toolbar.append(controls);
  marker?.remove();cityControlHome=null;
 }
 function syncCityControls(){restoreCityControls();}
 const mountSprite=()=>{
  if(document.getElementById('nl-rc-v3-sprite'))return;
  const holder=document.createElement('div');holder.innerHTML=kit.spriteMarkup;
  const sprite=holder.firstElementChild;if(!sprite)return;
  sprite.id='nl-rc-v3-sprite';sprite.setAttribute('aria-hidden','true');sprite.setAttribute('focusable','false');
  sprite.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.prepend(sprite);
 };
 function promotePresentationStyle(){
  const own=document.getElementById('nl-royal-presentation-v3-style'),head=document.head;
  if(!own||!head)return;
  const sheets=[...head.querySelectorAll('style,link[rel="stylesheet"]')];
  if(sheets.at(-1)!==own)head.append(own);
 }
 function foundation(){
  app.dataset.nlArchitecture='royal-crimson-v3';app.dataset.nlArtDirection='royal-crimson';
  app.classList.add('nl-rc-v3');
  if(app.dataset.rcV3StaticAssets!=='1'){
   if(kit.titlePlaque)app.style.setProperty('--rc-v3-title-plaque','url("'+kit.titlePlaque+'")');
   if(kit.cornerFiligree)app.style.setProperty('--rc-v3-corner','url("'+kit.cornerFiligree+'")');
   app.dataset.rcV3StaticAssets='1';
  }
  const shell=app.querySelector(':scope > .shell'),side=app.querySelector(':scope > .shell > .sidebar'),main=app.querySelector(':scope > .shell > .main');
  if(!shell||!side||!main)return;
  shell.classList.add('rc-v3-master-shell');main.classList.add('rc-v3-content');
  side.hidden=true;side.setAttribute('aria-hidden','true');
  const dock=shell.querySelector('#rc-bottom-dock');
  if(dock){dock.classList.add('rc-v3-bottom-dock');dock.setAttribute('aria-label','Điều hướng chính');}
  const menu=shell.querySelector('#rc-global-menu');
  if(menu){menu.classList.add('rc-v3-global-menu');menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','false');}
  const opener=document.getElementById('rc-open-menu');
  if(opener&&dock){
   opener.classList.add('rc-v3-menu-button');opener.setAttribute('aria-label','Mở tổng menu');
   if(!opener.querySelector('use[href="#rc-ico-menu"],[data-c6="menu"]')){const mark=document.createElement('span');mark.className='ico';mark.innerHTML=icon('menu');mark.setAttribute('aria-hidden','true');opener.replaceChildren(mark,document.createTextNode('Danh mục'));}
   if(dock.firstElementChild!==opener)dock.prepend(opener);
  }
  const title=document.getElementById('nl-screen-toolbar');
  if(title){title.classList.add('rc-v3-title-ribbon');title.dataset.rcComponent='screen-title';}
  const view=document.getElementById('view');if(view){view.classList.add('rc-v3-screen-canvas');view.dataset.rcComponent='screen-canvas';}
  const tabs={city:'palace',heroes:'hero',formation:'formation',campaign:'campaign',equipment:'equipment',quests:'quests',nation:'nation',settings:'settings'};
  for(const button of dock?.querySelectorAll('.nav[data-tab]')||[]){
   const id=tabs[button.dataset.tab];if(!id)continue;
   const ico=button.querySelector('.ico');if(ico&&!ico.querySelector('use[href="#rc-ico-'+id+'"],[data-c6="'+id+'"]')){ico.innerHTML=icon(id);ico.setAttribute('aria-hidden','true');}
   button.dataset.rcComponent='dock-item';
  }
  for(const node of document.querySelectorAll('#resources .res')){
   const text=node.querySelector('span')?.textContent||'';
   const id=/Bạc|Đồng/.test(text)?'silver':/Lương/.test(text)?'grain':/Uy danh|Chiến công/.test(text)?'merit':/Chiến Tích/.test(text)?'battle':'';
   if(!id)continue;
   const img=node.querySelector('.rc-resource-icon');if(img){img.replaceWith(document.createRange().createContextualFragment(icon(id,'rc-v3-resource-icon')));}
   node.dataset.rcComponent='resource';
  }
  for(const [id,label] of [['nl-rc-v3-overlay','Lớp cửa sổ'],['nl-rc-v3-tooltip','Mô tả'],['nl-rc-v3-notify','Thông báo']]){
   if(document.getElementById(id))continue;
   const layer=document.createElement('div');layer.id=id;layer.className='rc-v3-layer';layer.dataset.rcComponent=id.replace('nl-rc-v3-','');layer.setAttribute('aria-live',id.endsWith('notify')?'polite':'off');layer.setAttribute('aria-label',label);app.append(layer);
  }
 }
 function parse(html){const t=document.createElement('template');t.innerHTML=String(html||'');return t;}
 // Apply the exact existing city composition directly to the mounted nodes.
 // Avoid parsing and serializing the complete city HTML a second time.
 function cityLayout(content){
  if(innerWidth<=650||!content)return;
  const scene=content.querySelector('.city-visual'),grid=scene?.closest('.grid-2');
  if(!scene||!grid||content.querySelector('.rc-v3-city'))return;
  const head=content.querySelector(':scope > .head');
  const stats=grid.querySelector('.small-data');
  const sourceSide=grid.children[1];
  const panels=[...(sourceSide?.querySelectorAll(':scope > .panel')||[])];
  const orderPanel=panels[0]||null,missionPanel=panels[1]||null;
  for(const building of scene.querySelectorAll('.building[data-focus-building]')){
   const name=building.dataset.focusBuilding;
   const alias={palace:'palace',farm:'grain',market:'market',mine:'mine',barracks:'barracks',academy:'academy',tavern:'tavern'}[name];
   const symbol=building.querySelector('.symbol');if(alias&&symbol){symbol.innerHTML=icon(alias);symbol.setAttribute('aria-hidden','true');}
   building.dataset.rcComponent='city-building';
  }
  const root=grid;root.classList.add('rc-v3-city');root.dataset.rcScreen='A01';root.dataset.rcComponent='city-scene';
  const panorama=document.createElement('div');panorama.className='rc-v3-city-panorama';panorama.append(scene);
  const command=document.createElement('aside');command.className='rc-v3-city-command';command.dataset.rcComponent='city-command';
  if(orderPanel){orderPanel.classList.add('rc-v3-panel','rc-v3-city-edict');command.append(orderPanel);}
  if(missionPanel){missionPanel.classList.add('rc-v3-panel','rc-v3-city-objectives');command.append(missionPanel);}
  const nativeDetails=[...content.children].filter(n=>n!==head&&n!==grid);
  root.replaceChildren(panorama,command);
  content.replaceChildren(root,...nativeDetails);
  if(head){const description=head.querySelector('p');if(description){const kicker=document.createElement('div');kicker.className='rc-v3-city-kicker';kicker.textContent=description.textContent||'';root.prepend(kicker);}}
 }
 function decorateCityPanels(edict,objectives){
  for(const [panel,id] of [[edict,'palace'],[objectives,'quests']]){
   const heading=panel?.querySelector('h3');if(!heading||heading.dataset.rcIconBound)return;
   const label=heading.textContent.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\s]*/u,'').trim();
   const mark=document.createElement('span');mark.className='rc-v3-panel-mark';mark.innerHTML=icon(id);mark.setAttribute('aria-hidden','true');
   const text=document.createElement('span');text.textContent=label;heading.replaceChildren(mark,text);heading.dataset.rcIconBound='1';
  }
  for(const button of edict?.querySelectorAll('button[data-tab]')||[]){
   if(button.dataset.rcIconBound)continue;
   const id={campaign:'campaign',quests:'quests',tech:'academy',equipment:'equipment'}[button.dataset.tab];
   const label=button.textContent.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\s]*/u,'').trim();
   const mark=document.createElement('span');mark.className='rc-v3-action-mark';mark.innerHTML=icon(id||'formation');mark.setAttribute('aria-hidden','true');
   button.replaceChildren(mark,document.createTextNode(label));button.dataset.rcIconBound='1';button.dataset.rcComponent='context-action';
  }
 }
 function composeMountedCity(){
  const view=document.getElementById('view');
  if(!view||view.querySelector('.rc-v3-city'))return;
  const grid=view.querySelector('.nl-city-map-root.grid-2,.grid-2:has(.city-visual)');
  const scene=grid?.querySelector('.city-visual');
  if(!grid||!scene)return;
  const bg=getComputedStyle(scene).backgroundImage,asset=bg.match(/url\((?:"([^"]+)"|'([^']+)'|([^)]*))\)/);
  if(asset)window.__NL_RC_CITY_ART__=(asset[1]||asset[2]||asset[3]||'').trim();
  const stats=grid.querySelector('.small-data');
  const sourceSide=grid.children[1];
  const sourcePanels=[...(sourceSide?.querySelectorAll(':scope > .panel')||[])];
  const edict=sourcePanels[0]||null,objectives=sourcePanels[1]||null;
  const root=grid;root.classList.add('rc-v3-city');root.dataset.rcScreen='A01';root.dataset.rcComponent='city-scene';
  const panorama=document.createElement('div');panorama.className='rc-v3-city-panorama';panorama.append(scene);
  for(const building of scene.querySelectorAll('.building[data-focus-building]')){
   const name=building.dataset.focusBuilding,alias={palace:'palace',farm:'grain',market:'market',mine:'mine',barracks:'barracks',academy:'academy',tavern:'tavern'}[name];
   const symbol=building.querySelector('.symbol');if(alias&&symbol){symbol.innerHTML=icon(alias);symbol.setAttribute('aria-hidden','true');}
   building.dataset.rcComponent='city-building';
  }
  const command=document.createElement('aside');command.className='rc-v3-city-command';command.dataset.rcComponent='city-command';
  if(stats){stats.dataset.rcComponent='city-stat-strip';stats.hidden=true;stats.setAttribute('aria-hidden','true');command.append(stats);}
  if(edict){edict.classList.add('rc-v3-panel','rc-v3-city-edict');edict.classList.remove('nl-pane-hidden');command.append(edict);}
  if(objectives){objectives.classList.add('rc-v3-panel','rc-v3-city-objectives');objectives.classList.remove('nl-pane-hidden');command.append(objectives);}
  decorateCityPanels(edict,objectives);
  command.prepend(cityUXResourceDesk());
  command.append(cityUXServiceDesk());
  const title=document.createElement('div');title.className='rc-v3-city-title';title.dataset.rcComponent='screen-title';title.textContent=document.getElementById('nl-screen-title')?.textContent||'Thành Trì';
  panorama.append(title);
  if(matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){
   root.dataset.nluxRebuild='city-r3';title.remove();
   const resources=command.querySelector('.rc-v3-city-resources'),services=command.querySelector('.city-ux-services');
   const heading=resources?.querySelector('header');if(heading)heading.innerHTML='<small>NGÂN KHỐ</small><h3>Thu nhập</h3>';
   const breakdown=resources?.querySelector('.city-ux-breakdown'),note=resources?.querySelector('.city-ux-note');
   if(breakdown&&note){const more=document.createElement('details');more.className='nlux-city-income-more';const summary=document.createElement('summary');summary.textContent='Chi tiết';more.append(summary,breakdown,note);resources.append(more);}
   for(const [key,label] of [['residence','Dân Cư'],['mill','Cối Xay']]){const b=resources?.querySelector('[data-city-ux-route="'+key+'"]');if(b)b.textContent=label;}
   const right=document.createElement('aside');right.className='nlux-city-edge';
   const crest=document.createElement('header');crest.className='nlux-city-crest';crest.innerHTML=icon('palace')+'<small>THÀNH TRÌ</small><b>Toàn cảnh</b>';
   const manage=services?.querySelector('[data-city-ux-route="buildings"]');if(manage){manage.classList.add('nlux-city-manage');manage.textContent='Quản lý ›';}
   const tasks=document.createElement('section');tasks.className='nlux-city-tasks';tasks.innerHTML='<h4>Việc cần xử lý</h4><button type="button" data-nlux-city-open-filter="building"><small>Xây dựng</small><strong data-nlux-city-task="building">—</strong></button><button type="button" data-nlux-city-open-filter="harvest"><small>Thu hoạch</small><strong data-nlux-city-task="harvest">—</strong></button><button type="button" data-nlux-city-open-filter="collect"><small>Thành phẩm</small><strong data-nlux-city-task="collect">—</strong></button>';
   const guide=document.createElement('section');guide.className='nlux-city-guide-host';
   right.append(crest);if(manage)right.append(manage);right.append(tasks);
   if(services){services.querySelector('h4').textContent='Chính vụ';right.append(services);}
   // Keep the native objectives and their action node; defer only the details
   // disclosure so a full-options account can still reach every command.
   if(objectives){
    objectives.classList.add('nlux-city-objectives');
    const daily=document.createElement('details');daily.className='nlux-city-daily';
    const summary=document.createElement('summary');summary.innerHTML=icon('quests')+'<span>Mục tiêu hôm nay</span>';
    daily.append(summary,objectives);right.append(daily);
   }
   root.replaceChildren(command,panorama,right,guide);root.dataset.nluxCityDesign='r4';
   decorateCityCommandDeck(root);
  }else root.replaceChildren(panorama,command);
 }
 // NUX05-R6: decorate the existing controls without replacing their native
 // action nodes or creating a second state model. Icons are from our sprite.
 function decorateCityCommandDeck(root){
  const actions={residence:'silver',mill:'grain',buildings:'palace',exterior:'world',court:'nation',manor:'hero'};
  const tasks={building:'equipment',harvest:'grain',collect:'inventory'};
  for(const button of root.querySelectorAll('button[data-city-ux-route],button[data-nlux-city-open-filter],button[data-city-ux-tax]')){
   const key=button.hasAttribute('data-city-ux-tax')?'silver':actions[button.dataset.cityUxRoute]||tasks[button.dataset.nluxCityOpenFilter];
   if(!key||button.querySelector('.nlux-city-action-icon'))continue;
   button.insertAdjacentHTML('afterbegin',icon(key,'nlux-city-action-icon'));
   button.dataset.nluxCityDecorated='1';
  }
  for(const [key,label,tip] of [['silverHour','Bạc','Sản lượng bạc tự động mỗi giờ'],['grainHour','Lương','Sản lượng lương tự động mỗi giờ']]){
   const card=root.querySelector('[data-city-ux-value="'+key+'"]')?.parentElement;
   const name=card?.querySelector(':scope > span');
   if(name){name.replaceChildren(document.createRange().createContextualFragment(icon(key==='silverHour'?'silver':'grain')),document.createTextNode(label));card.title=tip;}
  }
  const manage=root.querySelector('.nlux-city-manage');
  if(manage)manage.title='Quản lý xây dựng';
 }
 let cityAtlasIntent=false;
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-nlux-city-open-filter]');if(!b||b.disabled)return;
  cityAtlasIntent=true;
  try{window.__NL_CITY_ATLAS_FILTER__?.(b.dataset.nluxCityOpenFilter);cityUXNavigate('buildings');}
  finally{cityAtlasIntent=false;}
 });
 function refreshAdaptiveCity(){
  if(app.dataset.nlScreen!=='city')return;
  const root=document.querySelector('#view [data-nlux-rebuild="city-r3"]:not(.nl-pane-hidden)');if(!root)return;
  const dto=window.__NL_CITY_PRESENTATION_BRIDGE__?.adaptiveView?.();if(!dto)return;
  const harvest=dto.buildings.filter(b=>Number(b.stock)>0).length,collect=[...dto.buildings,...dto.legacy].filter(b=>b.pendingOperation?.ready).length;
  const totals={building:dto.construction?'1 / 1':'Trống',harvest:harvest+' kho',collect:collect+' lệnh'};
  const states={building:dto.construction?'busy':'idle',harvest:harvest?'ready':'idle',collect:collect?'ready':'idle'};
  for(const n of root.querySelectorAll('[data-nlux-city-task]')){
   const key=n.dataset.nluxCityTask,value=totals[key],button=n.closest('button');
   if(n.textContent!==value)n.textContent=value;
   if(button&&button.dataset.nluxTaskState!==states[key])button.dataset.nluxTaskState=states[key];
  }
  const job=root.querySelector('[data-nlux-city-open-filter="building"]');if(job)job.title=dto.construction?'Đang xây '+(dto.buildings.find(b=>b.id===dto.construction.id)?.name||'công trình'):'Chưa có công trình đang xây';
  const yieldNode=document.querySelector('#detail-building .nlux-context-yield');
  if(yieldNode){const rates=cityUXProduction(window.__NL_CLASSIC_PRODUCTION_QUOTE__?.()),key=yieldNode.dataset.nluxRate;
   if(rates&&Number.isFinite(rates[key])){const label='+'+cityUXNumber(rates[key])+' '+(key==='grain'?'Lương':'Bạc')+' / 10 giây · +'+cityUXNumber(rates[key]*360)+' / giờ';if(yieldNode.textContent!==label)yieldNode.textContent=label;}
  }
 }
 // === CITY UX R1: direct native routes, no alternate transaction owner ===
 const CITY_UX_ROUTES=Object.freeze({
  map:{selector:'.city-visual',label:'Bản đồ thành trì'},
  tax:{selector:'[data-nla-tax-panel]',label:'Thành Chính · Trưng thu'},
  buildings:{selector:'#nl-city-panel-root',label:'Quản lý xây dựng'},
  exterior:{selector:'[data-nla4-panel]',label:'Ngoại thành · Chính vụ'},
  court:{selector:'[data-nla59-panel]',label:'Triều chính · Quốc gia'},
  advancedTech:{selector:'[data-nlc-panel="mobile-tech"]',label:'Khoa kỹ cao cấp'},
  beauties:{selector:'[data-nlc-panel="mobile-beauties"]',label:'Dinh Phủ · Tri kỷ'},
  child:{selector:'[data-nlc-panel="mobile-child"]',label:'Dinh Phủ · Tư thục'},
  training:{selector:'[data-nlc-panel="mobile-training"]',label:'Huấn luyện chuyên sâu'},
  residence:{building:'nl_city_residence',label:'Dân Cư · Thu Bạc'},
  mill:{building:'nl_city_mill',label:'Cối Xay · Tương thích'},
  granary:{building:'nl_city_granary',label:'Kho Lương · Tương thích'},
  warehouse:{building:'nl_city_warehouse',label:'Kho'},
  manor:{building:'nl_city_manor',label:'Dinh Phủ'},
  tech:{screen:'tech',label:'Học Viện · Khoa kỹ'},
  campaign:{screen:'campaign',label:'Chinh Phạt'},
  quests:{screen:'quests',label:'Nhiệm Vụ'},
  formation:{screen:'formation',label:'Bày Trận'}
 });
 const cityUXNumber=n=>Number(n||0).toLocaleString('vi-VN');
 const cityUXButton=(id,label,primary=false)=>'<button type="button" class="'+(primary?'gold-button':'dark-button')+'" data-city-ux-route="'+id+'">'+(label||CITY_UX_ROUTES[id].label)+'</button>';
 function cityUXProduction(rates){
  if(!rates||!['market','mine','grain'].every(k=>Number.isFinite(Number(rates[k]))))return null;
  const market=Number(rates.market),mine=Number(rates.mine),grain=Number(rates.grain);
  return {market,mine,grain,silver:market+mine,silverHour:(market+mine)*360,grainHour:grain*360};
 }
 function cityUXNavigate(id){
  const route=CITY_UX_ROUTES[id];if(!route)return false;
  if(route.screen)return !!window.__NL_PLAYER_GUIDE_ROUTE__?.(route.screen);
  if(id==='buildings'&&app.dataset.nluxCityMode==='map'&&!cityAtlasIntent)window.__NL_CITY_ATLAS_FILTER__?.('all');
  if(route.building){
   window.__NL_CITY_ATLAS_FILTER__?.('all');if(!window.__NL_PLAYER_GUIDE_CITY__?.(route.building))return false;
   guideReveal('city','[data-nl-city-detail="'+route.building+'"]');return true;
  }
  return !!window.__NL_PLAYER_GUIDE_REVEAL__?.('city',route.selector);
 }
 function cityUXResourceDesk(){
  const root=document.createElement('section');root.className='rc-v3-city-resources';root.dataset.cityUxResources='1';
  root.innerHTML='<header><small>NGÂN KHỐ · QUÂN LƯƠNG</small><h3>Thu nhập thành trì</h3></header>'+
   '<div class="city-ux-income"><div><span>'+icon('silver')+' Bạc tự động</span><b data-city-ux-value="silverHour">—</b><small>/ giờ</small></div><div><span>'+icon('grain')+' Lương tự động</span><b data-city-ux-value="grainHour">—</b><small>/ giờ</small></div></div>'+
   '<div class="city-ux-breakdown"><span>Chợ +<b data-city-ux-value="market">—</b> · Mỏ +<b data-city-ux-value="mine">—</b> Bạc / 10 giây</span><span>Nông Trại +<b data-city-ux-value="grain">—</b> Lương / 10 giây</span></div>'+
   '<div class="city-ux-tax"><div><b>Trưng thu <span data-city-ux-value="taxSilver">—</span> Bạc</b><small>Còn <span data-city-ux-value="taxRemaining">—</span> lượt hôm nay</small></div><button type="button" class="gold-button" data-nla-tax="1" data-city-ux-tax="1" disabled>Thu thuế</button></div>'+
   '<div class="city-ux-actions">'+cityUXButton('residence')+'</div>'+
   '<p class="city-ux-note">Sản lượng gộp, chưa trừ chi phí. Dân Cư cần thu hoạch kho. Cối Xay cũ nằm trong hồ sơ tương thích. Chiến thắng và nhiệm vụ có thưởng riêng.</p>';
  return root;
 }
 function cityUXRefreshResources(){
  const root=document.querySelector('#view [data-city-ux-resources]');if(!root)return;
  const r=cityUXProduction(window.__NL_CLASSIC_PRODUCTION_QUOTE__?.()),q=window.__NL_CITY_TAX_QUOTE__?.();
  const values={...(r||{}),taxSilver:q?.silver,taxRemaining:q?String(q.remaining)+'/'+String(q.limit):undefined};
  for(const el of root.querySelectorAll('[data-city-ux-value]')){
   const value=values[el.dataset.cityUxValue],next=value===undefined?'—':typeof value==='string'?value:cityUXNumber(value);
   if(el.textContent!==next)el.textContent=next;
  }
  const button=root.querySelector('[data-city-ux-tax]'),disabled=!q||q.inBattle||q.remaining<=0;
  if(button&&button.disabled!==disabled)button.disabled=disabled;
 }
 function cityUXServiceDesk(){
  const root=document.createElement('section');root.className='city-ux-services';root.dataset.cityUxServices='1';
  root.innerHTML='<h4>Điều hành thành trì</h4><div class="city-ux-actions">'+cityUXButton('buildings','Quản lý xây dựng',true)+cityUXButton('exterior','Ngoại thành')+cityUXButton('court','Triều chính')+cityUXButton('manor','Dinh Phủ')+'</div>';
  return root;
 }
 function cityUXContextLinks(){
  const view=document.getElementById('view'),toolbar=document.getElementById('nl-screen-toolbar');
  if(!view||!toolbar)return;
  let back=toolbar.querySelector('[data-city-ux-back]');
  if(!back){back=document.createElement('button');back.type='button';back.className='dark-button city-ux-back';back.dataset.cityUxBack='1';back.dataset.cityUxRoute='map';back.textContent='← Thành Trì';toolbar.append(back);}
  const city=app.dataset.nlScreen==='city',map=app.dataset.cityContext==='map';
  back.hidden=!city||map;
  const detail=city?view.querySelector('#detail-building:not(.nl-pane-hidden)'):null;
  if(detail&&!detail.querySelector('[data-city-ux-context]')){
   const title=detail.querySelector('h3')?.textContent||'',row=document.createElement('div');row.className='city-ux-context';row.dataset.cityUxContext='1';
   const id=/nông|ruộng|điền/i.test(title)?'farm':/chợ/i.test(title)?'market':/mỏ/i.test(title)?'mine':/học|quân sư/i.test(title)?'academy':/thành chính/i.test(title)?'palace':'';
   const ids=id==='palace'?['tax','buildings','court','residence']:id==='farm'?['mill','granary']:id==='academy'?['tech','advancedTech','training']:id==='market'?['exterior']:id==='mine'?['exterior']:[];
   if(ids.length){row.innerHTML=ids.map(k=>cityUXButton(k)).join('');(detail.querySelector('.nlux-city-context-more')||detail).append(row);}
  }
  const project=city?view.querySelector('#nl-city-panel-root:not(.nl-pane-hidden) [data-nl-city-detail]'):null;
  if(project&&!project.querySelector('[data-city-ux-context]')){
   const id=project.dataset.nlCityDetail,ids=id==='nl_city_manor'?['beauties','child']:['nl_city_stable','nl_city_engraving','nl_city_drillground','nl_city_general_altar','nl_city_military_office'].includes(id)?['training']:id==='nl_city_hall'||id==='nl_city_tax_office'?['tax','court']:[];
   if(ids.length){const row=document.createElement('div');row.className='city-ux-context';row.dataset.cityUxContext='1';row.innerHTML=ids.map(k=>cityUXButton(k)).join('');project.append(row);}
  }
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-city-ux-route]');if(!b||b.disabled)return;
  ev.preventDefault();cityUXNavigate(b.dataset.cityUxRoute);
 });
 // === END CITY UX R1 ===
 // B03-R4: crop only transparent padding, never painted V5/V6 portrait pixels.
 function fitFocusedHeroArt(root){
  if(!root?.isConnected||root.dataset.premiumSystem!=='hero'||innerWidth<741)return;
  const art=root.querySelector('.rc-v3-hero-artwell .nlh-hero-art');
  const img=art?.querySelector('img.nlh-character');
  if(!img||img.dataset.rcPortraitReady==='1')return;
  if(!img.complete||!img.naturalWidth){
   if(img.dataset.rcPortraitWaiting!=='1'){
    img.dataset.rcPortraitWaiting='1';
    img.addEventListener('load',()=>requestAnimationFrame(()=>fitFocusedHeroArt(root)),{once:true});
   }
   return;
  }
  const width=art.clientWidth,height=art.clientHeight;
  if(width<100||height<100)return;
  let bounds={left:0,top:0,right:1,bottom:1};
  try{
   const canvas=document.createElement('canvas');canvas.width=72;canvas.height=72;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   if(ctx){
    ctx.drawImage(img,0,0,72,72);
    const data=ctx.getImageData(0,0,72,72).data;
    let l=72,t=72,r=-1,b=-1;
    for(let y=0;y<72;y++)for(let x=0;x<72;x++){
     if(data[(y*72+x)*4+3]<8)continue;
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    if(r>=l&&b>=t)bounds={left:l/72,top:t/72,right:(r+1)/72,bottom:(b+1)/72};
   }
  }catch(_){/* Full containment remains safe if the source cannot be sampled. */}
  const ratio=Math.min(width/img.naturalWidth,height/img.naturalHeight);
  const dw=img.naturalWidth*ratio,dh=img.naturalHeight*ratio;
  const left=(width-dw)/2+bounds.left*dw,right=(width-dw)/2+bounds.right*dw;
  const top=(height-dh)/2+bounds.top*dh,bottom=(height-dh)/2+bounds.bottom*dh;
  const zoom=Math.max(1,Math.min(1.34,(width-24)/Math.max(1,right-left),(height-24)/Math.max(1,bottom-top)));
  const pad=zoom>1.001?10:0;
  const offset=(size,lo,hi,goal)=>{
   const transformed=v=>size/2+(v-size/2)*zoom;
   const min=pad-transformed(lo),max=size-pad-transformed(hi);
   return min<=max?Math.max(min,Math.min(max,goal-transformed((lo+hi)/2))):0;
  };
  const dx=offset(width,left,right,width/2),dy=offset(height,top,bottom,height*.46);
  const x0=width/2+(left-width/2)*zoom+dx,x1=width/2+(right-width/2)*zoom+dx;
  const y0=height/2+(top-height/2)*zoom+dy,y1=height/2+(bottom-height/2)*zoom+dy;
  const alphaSafe=x0>=-1&&x1<=width+1&&y0>=-1&&y1<=height+1;
  if(!art.querySelector('.rc-v3-hero-softback')){
   const soft=document.createElement('img');soft.className='rc-v3-hero-softback';
   soft.src=img.currentSrc||img.src;soft.alt='';soft.setAttribute('aria-hidden','true');
   soft.decoding='async';art.prepend(soft);
  }
  img.classList.add('rc-v3-hero-focal');
  img.style.setProperty('transform','translate('+dx.toFixed(2)+'px,'+dy.toFixed(2)+'px) scale('+zoom.toFixed(4)+')','important');
  img.dataset.rcPortraitMetrics=JSON.stringify({zoom:Number(zoom.toFixed(4)),alphaSafe,viewportWidth:width,viewportHeight:height});
  img.dataset.rcPortraitReady='1';
  root.dataset.rcPortraitFitMode=zoom>1.01?'alpha-fit':'contain';
 }
 // B03-R2: focus on the genuine V5/V6 heroine art, not two permanent rails.
 let rcHeroOverlayMode='';
 function setRcHeroOverlay(root,mode,focus){
  if(!root)return;
  const allowed=mode==='roster'||(mode==='stats'&&root.dataset.premiumSystem==='hero');
  rcHeroOverlayMode=allowed?mode:'';
  root.dataset.rcHeroOverlay=rcHeroOverlayMode||'none';
  for(const button of root.querySelectorAll('[data-rc-hero-open]')){
   button.setAttribute('aria-expanded',String(button.dataset.rcHeroOpen===rcHeroOverlayMode));
  }
  for(const dialog of root.querySelectorAll('[data-rc-hero-dialog]')){
   dialog.setAttribute('aria-hidden',String(dialog.dataset.rcHeroDialog!==rcHeroOverlayMode));
  }
  if(focus){
   const target=rcHeroOverlayMode
    ?root.querySelector('[data-rc-hero-dialog="'+rcHeroOverlayMode+'"] .rc-v3-hero-dialog-close')
    :root.querySelector('[data-rc-hero-open="roster"]');
   target?.focus({preventScroll:true});
  }
 }
 function heroDialog(kind,title,content,note){
  const dialog=document.createElement('section');
  dialog.className='rc-v3-hero-dialog rc-v3-hero-dialog-'+kind;
  dialog.dataset.rcHeroDialog=kind;dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',title);
  const head=document.createElement('header');head.className='rc-v3-hero-dialog-head';
  head.innerHTML='<div class="rc-v3-hero-dialog-label">'+icon(kind==='roster'?'hero':'battle')+
   '<strong>'+title+'</strong><small>'+note+'</small></div>';
  const close=document.createElement('button');close.type='button';
  close.className='rc-v3-hero-dialog-close';close.dataset.rcHeroClose='1';
  close.setAttribute('aria-label','Đóng '+title);close.textContent='Đóng ✕';
  head.append(close);dialog.append(head,content);
  return dialog;
 }
 // B03 only: already embedded, original offline art. No new payload or native action owner.
 function bindB03Art(){
  const rc=window.__RC_UI_ASSETS__||{},f02=window.__NL_F02_MODULAR__?.ui||{};
  const set=(node,key,src)=>{if(typeof src==='string'&&src.startsWith('data:image/')){node.style.setProperty(key,'url("'+src+'")');return true;}return false;};
  set(app,'--rc-b03-city',window.__NL_PREMIUM_SCENES__?.originalCourtyard);
  set(app,'--rc-b03-banner',f02['title-banner']);
  set(app,'--rc-b03-action',f02['battle-button']);
  set(app,'--rc-b03-nameplate',f02['nameplate']);
  set(app,'--rc-b03-gold',rc.icon_gold);
  // Existing C6 state plates and original Royal Crimson raster icons.
  // Presentation only: no new asset payload, no changes to native controls.
  for(const [state,key] of [['normal','PLATE_red'],['hover','PLATE_hover'],['pressed','PLATE_pressed'],['disabled','PLATE_disabled']])set(app,'--rc-b03-plate-'+state,c6icons[key]);
  const keys={city:'icon_city',heroes:'icon_heroes',formation:'icon_commander',campaign:'icon_campaign',equipment:'icon_equipment',quests:'icon_quests',nation:'icon_nation',settings:'icon_settings'};
  for(const button of app.querySelectorAll('#rc-bottom-dock .nav[data-tab]')){
   const mark=button.querySelector('.ico');
   if(mark&&set(mark,'--rc-b03-nav',rc[keys[button.dataset.tab]]))mark.dataset.b03Raster='1';
  }
 }
 function composeHeroRoot(root){
  if(!root||root.dataset.rcV3Composed)return;
  const system=root.dataset.premiumSystem||'hero';if(system==='recruit')return;
  const roster=root.querySelector(':scope > .nlh-roster');
  const main=root.querySelector(':scope > .nlh-main');
  const systems=root.querySelector(':scope > .nlh-toolbar');
  if(!roster||!main||!systems)return;
  // Shared original art for every composed hero workspace.
  bindB03Art();
  const stage=main.querySelector(':scope > .nlh-showcase,:scope > .nlh-profile');
  const detail=main.querySelector(':scope > .nlh-detail');
  const rail=document.createElement('aside');rail.className='rc-v3-hero-roster';
  rail.dataset.rcComponent='hero-picker';rail.append(roster);
  const art=document.createElement('section');art.className='rc-v3-hero-artwell';
  art.dataset.rcComponent='hero-artwell';
  const info=document.createElement('section');info.className='rc-v3-hero-infowell';
  info.dataset.rcComponent=system==='equipment'?'equipment-detail':'hero-detail';
  if(stage){
   stage.dataset.rcComponent=system==='equipment'?'equipment-showcase':'hero-showcase';
   const tabs=system==='hero'?stage.querySelector('.nlh-art-tabs'):null;
   if(tabs){const bar=document.createElement('div');bar.className='rc-v3-art-tabs-bar';bar.dataset.rcComponent='art-variant-picker';bar.append(tabs);art.append(bar);}
   art.append(stage);
  }
  if(detail){detail.dataset.rcComponent=system==='equipment'?'equipment-native-workbench':'hero-native-profile';info.append(detail);}
  main.className='nlh-main rc-v3-hero-main';
  if(system==='hero'&&matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){
   root.dataset.nluxRebuild='heroes-r2';
   const overview=info.querySelector('.nlh-hero-overview');
   if(overview){
    // B03: reparent live nodes; never clone native transactions or data.
    const heading=overview.querySelector(':scope > .nlh-section-head');
    const power=overview.querySelector(':scope > .nlh-hero-power');
    const meta=overview.querySelector(':scope > .nlh-overview-meta');
    const stats=overview.querySelector(':scope > .nlh-hero-stat-grid');
    const skill=overview.querySelector(':scope > .nlh-overview-skill');
    if(heading&&power&&meta&&stats&&skill){
     const summary=document.createElement('header');summary.className='nlux-hero-summary';
     heading.before(summary);summary.append(heading,power,meta);
     const readout=document.createElement('section');readout.className='nlux-hero-readout';
     readout.setAttribute('aria-label','Năng lực và chiến pháp');
     stats.before(readout);
     const combat=document.createElement('section');combat.className='nlux-hero-combat-sheet';
     const label=document.createElement('h4');label.textContent='Năng lực chiến đấu';
     combat.append(label,stats);
     const skillLabel=document.createElement('h4');skillLabel.className='nlux-hero-skill-title';skillLabel.textContent='Chiến pháp hiện tại';skill.prepend(skillLabel);
     readout.append(combat,skill);
    }
   }
   // B03 design lock: keep the native roster available on demand, not as a permanent third column.
   const picker=document.createElement('details');picker.className='nlux-b03-picker';
   const toggle=document.createElement('summary');toggle.textContent='Đổi võ tướng';
   const pickerPanel=document.createElement('div');pickerPanel.className='nlux-b03-picker-panel';pickerPanel.append(rail);picker.append(toggle,pickerPanel);
   main.replaceChildren(art,info);systems.classList.add('rc-v3-system-dock');systems.dataset.rcComponent='hero-subnavigation';
   root.classList.add('rc-v3-hero-screen');root.dataset.rcV3Composed='1';root.dataset.rcHeroFocus='overview';root.dataset.rcLayout='profile';root.setAttribute('aria-label','Tổng quan võ tướng');
   const frame=document.createElement('div');frame.className='rc-b03-ornament-frame';frame.setAttribute('aria-hidden','true');
   for(const side of ['tl','tr','bl','br']){const corner=document.createElement('i');corner.dataset.corner=side;frame.append(corner);}
   root.replaceChildren(systems,main,picker,frame);
   root.dataset.b03ArtParity='1';rcHeroOverlayMode='';return;
  }
  if(system==='hero')main.replaceChildren(art);else main.replaceChildren(art,info);
  systems.classList.add('rc-v3-system-dock');systems.dataset.rcComponent='hero-subnavigation';
  root.classList.add('rc-v3-hero-screen');root.dataset.rcV3Composed='1';
  root.dataset.rcHeroFocus='1';root.dataset.rcLayout=system==='equipment'?'equipment':'profile';
  root.setAttribute('aria-label',system==='equipment'?'Trang bị tướng':'Hồ sơ võ tướng');
  const buttons=document.createElement('div');buttons.className='rc-v3-hero-quick-actions';
  buttons.innerHTML='<button type="button" class="rc-v3-hero-quick-button" data-rc-hero-open="roster" aria-expanded="false">'+icon('hero')+'<span>Đổi võ tướng</span></button>'+
   (system==='hero'?'<button type="button" class="rc-v3-hero-quick-button" data-rc-hero-open="stats" aria-expanded="false">'+icon('battle')+'<span>Thuộc tính chiến đấu</span></button>':'');
  const shade=document.createElement('button');shade.type='button';
  shade.className='rc-v3-hero-modal-shade';shade.dataset.rcHeroClose='1';
  shade.setAttribute('aria-label','Đóng cửa sổ võ tướng');shade.tabIndex=-1;
  // B03: put the real roster trigger in the title flow; never overlay the roll CTA.
  const actionHead=system==='troops'?info.querySelector('.rc-c03-head'):
   system==='training'?info.querySelector('.nlh-section-head'):null;
  if(actionHead)actionHead.append(buttons);
  const pieces=[systems,main,...(actionHead?[]:[buttons]),shade,heroDialog('roster','Danh sách võ tướng',rail,'Chọn tướng theo chân dung V5/V6')];
  if(system==='hero')pieces.push(heroDialog('stats','Thuộc tính chiến đấu',info,'Chỉ số hiện hành'));
  root.replaceChildren(...pieces);
  setRcHeroOverlay(root,rcHeroOverlayMode,false);
 }
 function heroLayout(html){
  const t=parse(html),root=t.content.querySelector('.nlh-root');
  composeHeroRoot(root);return t.innerHTML;
 }
 function composeMountedHero(){
  if(app.dataset.nlScreen!=='heroes'){rcHeroOverlayMode='';return;}
  for(const root of document.querySelectorAll('#view .nlh-root:not([data-rc-v3-composed])'))composeHeroRoot(root);
  for(const root of document.querySelectorAll('#view .nlh-root[data-rc-hero-focus="1"]'))fitFocusedHeroArt(root);
 }
 document.addEventListener('click',event=>{
  const open=event.target.closest?.('[data-rc-hero-open]');
  const close=event.target.closest?.('[data-rc-hero-close]');
  if(open||close){
   event.preventDefault();setRcHeroOverlay(event.target.closest('.nlh-root'),open?.dataset.rcHeroOpen||'',true);
   return;
  }
  if(event.target.closest?.('[data-nlh-action="hero"],[data-nlh-action="system"],[data-tab]'))rcHeroOverlayMode='';
 });
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!rcHeroOverlayMode)return;
  const root=document.querySelector('#view .nlh-root[data-rc-hero-focus="1"]');
  if(root){event.preventDefault();setRcHeroOverlay(root,'',true);}
 });
 function syncHeroTitle(){
  if(app.dataset.nlScreen!=='heroes')return;
  const system=document.querySelector('#view .nlh-root')?.dataset.premiumSystem;
  const title=document.getElementById('nl-screen-title');
  const labels={hero:'Võ Tướng',training:'Huấn Luyện',troops:'Binh Chủng',commander:'Thống Soái',specialWeapon:'Vũ Khí Đặc Biệt',inheritance:'Ấn Kế Thừa',destiny:'Mệnh Cách',equipment:'Trang Bị Tướng',formation:'Trận Pháp',rewards:'Thưởng Phát Triển',recruit:'Tửu Quán',awakening:'Giác Ngộ'};
  const name=document.querySelector('#view .nlh-root')?.dataset.heroName;
  const heading=labels[system]&&(system!=='recruit'&&name?labels[system]+' · '+name:labels[system]);
  if(title&&heading&&title.textContent!==heading)title.textContent=heading;
 }
 let a02UiLast=null;
 function rebuildBarracksWorkspace(){
  if(app.dataset.nlScreen!=='barracks'||!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches)return;
  const root=document.querySelector('#view .nl-a02-layout');if(!root||root.dataset.nluxRebuild)return;
  const head=root.querySelector(':scope>.nl-rc-barracks-heading'),catalog=root.querySelector(':scope>.nl-a02-catalog'),stage=root.querySelector(':scope>.nl-a02-stage'),logistics=stage?.querySelector('.nl-a02-logistics');
  if(!head||!catalog||!stage||!logistics)return;
  root.dataset.nluxRebuild='barracks-r2';
  bindB03Art();
  const preview=stage.querySelector('.nl-a02-parade')?.dataset.a02PreviewId||'';
  const pose=stage.querySelector('[data-nlc-a02-pose][aria-pressed="true"]')?.dataset.nlcA02Pose||'';
  const reserve=Number(logistics.querySelector('.nl-a02-reserve-meter')?.getAttribute('aria-valuenow')||0);
  const army=Number(logistics.querySelector('.nl-a02-hero-meter')?.getAttribute('aria-valuenow')||0);
  const hero=catalog.querySelector('[data-nlc-hero]')?.value||'';
  if(a02UiLast&&a02UiLast.hero===hero){
   if(preview!==a02UiLast.preview||pose!==a02UiLast.pose)stage.dataset.a02UiTransition='1';
   if(reserve>a02UiLast.reserve||army>a02UiLast.army)logistics.dataset.a02UiGain='1';
  }
  a02UiLast={hero,preview,pose,reserve,army};
  const tray=document.createElement('section');tray.className='nlux-army-logistics';
  const title=document.createElement('header');title.innerHTML='<small>QUÂN NHU</small><h3>Quân số &amp; bổ sung</h3>';tray.append(title,logistics);
  root.insertBefore(catalog,stage);stage.after(tray);
  const roster=catalog.querySelector('.nl-a02-roster'),toolbar=catalog.querySelector('header');
  if(toolbar&&roster){
   const nav=document.createElement('div');nav.className='nlux-army-pages';
   for(const el of [...toolbar.children])if(el.matches('button[data-nlc-action="mobile-troop-page"],span'))nav.append(el);
   if(nav.children.length)roster.after(nav);
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-nlux-item-route]');if(!b||b.disabled)return;
  const selector=b.dataset.nluxItemRoute==='warehouse'?'[data-nl-consumables-bridge]':'[data-nl-item-bridge]';
  window.__NL_PLAYER_GUIDE_REVEAL__?.('equipment',selector);
 });
 function decorateEquipmentCards(){
  const roots=document.querySelectorAll('#view .nlh-root[data-rc-layout="equipment"]');
  for(const root of roots){
   for(const slot of root.querySelectorAll('.nlh-gear-art-slot')){
    if(slot.querySelector(':scope>img[data-art-binding="exact"]'))continue;
    const label=(slot.querySelector('b')?.textContent||'').toLowerCase();
    const id=/vũ khí|kiếm|weapon/.test(label)?'weapon':/giáp|armor/.test(label)?'armor':/chiến mã|ngựa|horse/.test(label)?'horse':/binh thư|sách|tome/.test(label)?'tome':/áo choàng|phi phong|cloak/.test(label)?'cloak':/thuẫn|khiên|shield/.test(label)?'shield':/bảo vật|dẫn binh|relic/.test(label)?'relic':'equipment';
    const mark=slot.querySelector(':scope>.e04-slot-symbol');
    if(mark&&!mark.dataset.rcIconBound){mark.innerHTML=icon(id);mark.classList.add('rc-v3-equipment-slot-icon');mark.dataset.rcIconBound=id;}
   }
   for(const card of root.querySelectorAll('.nli-gear[data-nl-art-kind]')){
    if(card.dataset.rcItemMark)continue;
    const kind=String(card.dataset.nlArtKind||'').toLowerCase();
    const id=/weapon|sword|blade/.test(kind)?'weapon':/armor|armour|helm/.test(kind)?'armor':/horse|mount/.test(kind)?'horse':/book|tome|manual/.test(kind)?'tome':/cloak|robe/.test(kind)?'cloak':/shield/.test(kind)?'shield':/relic|treasure|artifact/.test(kind)?'relic':'equipment';
    const mark=document.createElement('span');mark.className='rc-v3-item-mark';mark.innerHTML=icon(id);mark.setAttribute('aria-hidden','true');card.prepend(mark);card.dataset.rcItemMark=id;
    card.dataset.rcComponent='equipment-item';
   }
  }
 }
 // Campaign premium: read-only presentation. NPC identity and actual battle
 // transactions remain native; never use a different hero as a portrait fallback.
 let rcRaidNpcPreview='';
 // R10: transient visual state only. No Save fields, timer, gameplay
 // callback, canvas animation loop or additional combat action.
 let rcRaidLastStage=null,rcRaidLastCleared=null;
 let rcRaidDossierState={stage:null,expanded:false,scrollTop:0};
 function raidAnimate(node,frames,duration){
  if(!node||typeof node.animate!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  node.animate(frames,{duration,easing:'cubic-bezier(.2,.75,.25,1)',fill:'none'});
 }
 function raidSelectionEffect(node){
  raidAnimate(node?.querySelector('.stage-icon')||node,[{transform:'scale(.88)',opacity:.85},{transform:'scale(1.08)',opacity:1,offset:.62},{transform:'scale(1)',opacity:1}],240);
 }
 const raidRoleIcons={infantry:'shield',spear:'weapon',cavalry:'horse',archer:'battle',strategist:'tome',support:'hero',drum:'formation',dancer:'hero'};
 const raidRoleNames={infantry:'Bộ binh',spear:'Thương binh',cavalry:'Kỵ binh',archer:'Cung binh',strategist:'Quan Văn',support:'Hỗ trợ',drum:'Trống trận',dancer:'Vũ cơ'};
 function raidNameKey(v){return String(v||'').normalize('NFC').trim();}
 function raidHeroByUniqueName(name){return window.__NL_RAID_PRESENTATION__?.heroAlias(name)||'';}
 function raidPortrait(name,heroId,npc){
  let id=String(heroId||''),binding=id?'hero-id':'unbound';
  if(!id&&npc){
   // Reuse the production battle identity resolver only for verified source
   // formations whose named leader is present as an exact source unit.
   const source=(npc.units||[]).find(u=>u.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER'&&raidNameKey(u.name)===raidNameKey(name));
   if(source&&/^wiki-m\d+-ai\d+$/.test(String(npc.id))){
    id=window.__NL_BATTLE_HERO_ART_ID__?.({id:npc.id,team:'e',name,nlMobileSource:{npcId:npc.id,adapter:source.provenance}})||'';
    binding='source-identity';
   }
  }else if(!id){
   // Alpha's synthetic NPCs have no authoritative hero ID. A unique exact
   // name/alias may be displayed as catalogue art, explicitly not an NPC binding.
   id=raidHeroByUniqueName(name);binding='catalogue-name';
  }
  const src=id&&window.__NL_HERO_PORTRAIT__?.(id);
  return src?{id,src,binding}:{id:'',src:null,binding:'unbound'};
 }
 // R18 exact native NPC overrides, independent of the hero catalogue.
 function raidClassicPortrait(npc){
  const pack=window.__NL_F02_R18__;
  const entry=pack?.portraits?.[npc.id];
  if(!npc.heroId&&entry?.src&&raidNameKey(entry.name)===raidNameKey(npc.name)){
   return {id:'',npcId:npc.id,src:entry.src,binding:'native-npc-art'};
  }
  return raidPortrait(npc.name,npc.heroId,null);
 }
 function raidPortraitNode(name,art,boss){
  const frame=document.createElement('span');frame.className='rc-raid-portrait';frame.dataset.raidArtBinding=art.binding;
  if(art.src){
   if(art.id)frame.dataset.raidHeroId=art.id;if(art.npcId)frame.dataset.raidNpcId=art.npcId;const img=document.createElement('img');img.alt='Chân dung '+name;img.decoding='async';img.src=art.src;frame.append(img);
   if(art.binding==='catalogue-name')frame.title='Chân dung danh tướng đối chiếu theo tên; chưa có liên kết NPC–heroId xác nhận';
  }else{frame.innerHTML=icon(boss?'tower':'battle');frame.title='Chưa có chân dung thủ lĩnh được xác nhận';frame.setAttribute('aria-label',frame.title);}
  return frame;
 }
 function raidBadge(label,cls=''){const el=document.createElement('span');el.className='rc-raid-label '+cls;el.textContent=label;return el;}
 function raidTroopMark(role,sourceId){
  const mark=document.createElement('span');mark.className='rc-raid-troop-mark';mark.innerHTML=icon(raidRoleIcons[role]||'formation');mark.setAttribute('aria-hidden','true');
  if(!raidRoleIcons[role]&&!sourceId)return mark;
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=64;
  const result=window.__NL_RAID_TROOP_PREVIEW__?.(canvas,{role,sourceId});
  if(result){mark.dataset.raidTroopArt=result.id;mark.dataset.raidTroopBinding=result.binding;mark.title=result.binding==='original-source-id'?'Hình binh chủng':'Hình binh chủng';mark.append(canvas);}
  return mark;
 }
 function raidMobileIntel(intel,npc,reward,action){
  if(!npc)return;
  const name=npc.name||'Địch quân',art=raidPortrait(name,'',npc);
  const top=document.createElement('header');top.className='rc-raid-mobile-enemy';top.append(raidPortraitNode(name,art,npc.boss));
  const copy=document.createElement('div');copy.className='rc-raid-mobile-identity';
  const title=document.createElement('h4');title.textContent=name;
  copy.append(raidBadge(npc.boss?'THỦ LĨNH BOSS':'ĐỊCH QUÂN',npc.boss?'boss':''),title);
  const unitCount=document.createElement('small');unitCount.textContent=(npc.units||[]).length+' đội tham chiến';copy.append(unitCount);
  if(!art.src){const missing=document.createElement('small');missing.textContent='Chưa có chân dung';copy.append(missing);}
  top.append(copy);
  const stats=document.createElement('div');stats.className='rc-raid-mobile-stats';
  const values=[['Cấp',npc.source?.level??npc.level],['Quân số',npc.source?.troops],['Chiến lực',npc.source?.power]];
  for(const [label,value] of values){const stat=document.createElement('div'),key=document.createElement('small'),v=document.createElement('b');key.textContent=label;v.textContent=value==null?'—':Number(value).toLocaleString('vi-VN');stat.append(key,v);stats.append(stat);}
  const board=document.createElement('section');board.className='rc-raid-mobile-formation';
  const boardTitle=document.createElement('h5');boardTitle.textContent='Đội hình địch 3×3';board.append(boardTitle);
  const grid=document.createElement('div');grid.className='rc-raid-mobile-grid';grid.setAttribute('aria-label','Đội hình địch');
  const units=new Map((npc.units||[]).filter(u=>Number.isInteger(u.slot)&&u.slot>=0&&u.slot<9).map(u=>[u.slot,u]));
  for(let i=0;i<9;i++){
   const u=units.get(i),slot=document.createElement('div');slot.className='rc-raid-mobile-slot'+(u?'':' empty');slot.dataset.raidSlot=String(i);
   if(u){
    const label=u.sourceTroopType||raidRoleNames[u.role]||u.role||'Đơn vị';
    const b=document.createElement('b');b.textContent=label;
    slot.title=(u.name||label)+(u.sourceHp!=null?' · Quân '+u.sourceHp:'');slot.append(raidTroopMark(u.role,u.sourceTroopId),b);slot.dataset.raidTroop=u.role||'unknown';
   }else slot.textContent='—';
   grid.append(slot);
  }
  board.append(grid);
  // GDR04: scout from the native deterministic descriptor, not a second simulation.
  const scout=window.__NL_GDR_NPC_INTEL__?.(npc.id);
  if(scout?.length){
   const details=document.createElement('details');details.className='rc-raid-tactical-intel';
   const summary=document.createElement('summary');summary.textContent='Quân tình · '+scout.length+' đạo quân';details.append(summary);
   const patterns={single:'Đơn mục tiêu',row:'Cùng hàng màn hình',column:'Cùng cột màn hình',all:'Toàn phe',back:'Hậu quân',heal:'Hồi phục',morale:'Sĩ khí',double:'Hai đòn'},kinds={physical:'Vật lý',tactic:'Chiến pháp',magic:'Mưu thuật'};
   const label=p=>patterns[p]||'Chưa xác minh';
   for(const unit of scout){
    const item=document.createElement('div'),name=document.createElement('b'),normal=document.createElement('small'),skill=document.createElement('small');
    name.textContent='Ô '+(unit.slot+1)+' · '+unit.name+' · '+unit.troop;
    const p=unit.normal,a=p?[label(p.pattern),p.selfMorale?'Tự +'+p.selfMorale+' SK':'',p.teamMorale?'Đồng đội +'+p.teamMorale+' SK':'',p.drain?'Địch -'+p.drain+' SK':'',p.noMorale?'Không tăng SK địch':p.oneMorale?'Chỉ tăng SK một địch':'',p.moraleGuard?'Giữ SK '+p.moraleGuard+' lượt':'',p.defDown==='def'?'Giảm vật phòng':p.defDown?'Giảm phòng thủ':''].filter(Boolean):['Chưa xác minh binh chủng nguồn'];
    normal.textContent='Thường: '+a.join(' · ');
    skill.textContent='Kỹ năng: '+unit.skill+' · '+[kinds[unit.kind],label(unit.pattern),unit.cost+' SK'].filter(Boolean).join(' · ')+(unit.donor?' · P2 thích nghi NPC':'');
    name.style.display=normal.style.display=skill.style.display='block';item.style.margin='5px 0';item.append(name,normal,skill);details.append(item);
   }
   const note=document.createElement('small');note.textContent='Dự kiến từ descriptor xuất chiến; đòn đánh thực tế theo trạng thái P2.';details.append(note);board.append(details);
  }
  const status=document.createElement('p');status.className='rc-raid-mobile-status';status.textContent=action.disabled?'Chưa thể xuất chiến hoặc tái chiến':'Có thể '+(action.dataset.nlcAction==='npc-repeat'?'tái chiến':'xuất chiến')+' ngay ở thẻ NPC.';
  const brief=window.__NL_BATTLE_DEPLOYMENT_BRIEF__?.(),own=document.createElement('section');own.className='bux-launch-brief';
  if(brief){
   const ready=brief.slots.filter(x=>x?.ready),header=document.createElement('h5');header.textContent='Quân ta · '+ready.length+'/5 đủ quân';own.append(header);
   const formation=document.createElement('small');formation.textContent=brief.formation+' · '+brief.plan;own.append(formation);
   const grid=document.createElement('div');grid.className='bux-launch-grid';
   brief.slots.forEach((u,i)=>{const cell=document.createElement('span');cell.dataset.buxPreviewSlot=String(i);if(u){cell.dataset.buxHero=u.id;cell.dataset.buxReady=String(u.ready);cell.title=u.name+' · '+u.troop+' · '+u.troops+' quân';cell.textContent=u.name+' · '+u.troops;}else cell.textContent='—';grid.append(cell);});own.append(grid);
   const edit=document.createElement('button');edit.type='button';edit.className='dark-button';edit.textContent='Chỉnh bày trận';edit.addEventListener('click',()=>document.querySelector('.nav[data-tab="formation"]')?.click());own.append(edit);
  }
  intel.replaceChildren(top,stats,board,status,own,reward);
  intel.dataset.raidPreviewNpc=npc.id;
 }
 function composeCampaignAtlas(panel){
  if(panel.dataset.rcCampaignComposed==='1')return;
  const heading=panel.querySelector(':scope>h3'),progress=panel.querySelector(':scope>p'),objective=panel.querySelector(':scope>.nlc-row'),search=panel.querySelector(':scope>input[data-nlc-search]'),mapSelect=panel.querySelector(':scope>select[data-nlc-map]'),mapTitle=panel.querySelector(':scope>b'),body=panel.querySelector(':scope>.nl-imperial-campaign-body');
  const navs=[...panel.querySelectorAll(':scope>.nlc-nav')],mapNav=navs[0],stageNav=navs[1],reward=[...panel.querySelectorAll(':scope>p')].find(x=>x.textContent.includes('Thành tựu Wiki:'));
  const weekly=body?.querySelector('.nlc-weekly-campaign'),stages=body?.querySelector('.nl-imperial-card-grid');
  if(!heading||!progress||!objective||!search||!mapSelect||!mapTitle||!body||!weekly||!stages||!mapNav||!stageNav||!reward)return;
  panel.dataset.rcCampaignComposed='1';panel.dataset.rcComponent='campaign-atlas';panel.classList.remove('nl-pane-scaling');panel.style.transform='';panel.style.transformOrigin='';panel.style.width='';
  const brief=document.createElement('div');brief.className='rc-v3-campaign-brief';
  const weeklyButton=document.createElement('button');weeklyButton.type='button';weeklyButton.className='dark-button rc-v3-campaign-weekly-toggle';weeklyButton.dataset.rcCampaignWeekly='open';weeklyButton.innerHTML=icon('quests')+'<span>Nhiệm vụ tuần</span>';
  progress.className='rc-v3-campaign-progress';brief.append(progress,objective,weeklyButton);
  const map=document.createElement('section');map.className='rc-v3-campaign-map';map.dataset.rcComponent='campaign-route';
  const tools=document.createElement('div');tools.className='rc-v3-campaign-map-tools';
  const mapLabel=document.createElement('label');mapLabel.className='rc-v3-campaign-map-search';mapLabel.innerHTML=icon('campaign');mapLabel.append(search);
  const mapPicker=document.createElement('div');mapPicker.className='rc-v3-campaign-map-picker';mapPicker.append(mapSelect,mapNav);
  tools.append(mapLabel,mapPicker);
  const mapHead=document.createElement('header');mapHead.className='rc-v3-campaign-map-head';
  const mapCaption=document.createElement('small');mapCaption.textContent='Chiến dịch';mapHead.append(mapCaption,mapTitle);
  const stageBoard=document.createElement('div');stageBoard.className='rc-v3-campaign-stage-board';stageBoard.append(stages);
  const raidSource=window.__NL_RAID_PRESENTATION__;
  const previewRows=[];
  for(const card of stages.querySelectorAll('.nl-imperial-operation-card')){
   const action=card.querySelector('[data-nlc-action="npc"],[data-nlc-action="npc-repeat"]');
   if(!action)continue;
   card.dataset.rcRaidReady=action.disabled?'locked':'ready';
   const npc=raidSource?.mobileNpc(mapSelect.value,action.dataset.nlcId);
   if(!npc){const crest=document.createElement('span');crest.className='rc-raid-npc-crest';crest.setAttribute('aria-hidden','true');crest.innerHTML=icon(action.disabled?'campaign':'palace');card.prepend(crest);continue;}
   card.dataset.rcRaidNpc=npc.id;if(npc.boss)card.dataset.rcRaidBoss='1';
   const crest=document.createElement('button');crest.type='button';crest.className='rc-raid-npc-crest';crest.dataset.rcRaidPreview=npc.id;crest.setAttribute('aria-label','Trinh sát '+npc.name);crest.title='Trinh sát '+npc.name;crest.setAttribute('aria-pressed','false');
   crest.append(raidPortraitNode(npc.name,raidPortrait(npc.name,'',npc),npc.boss));card.prepend(crest);
   previewRows.push({card,npc,action,crest});
  }
  const mapFoot=document.createElement('footer');mapFoot.className='rc-v3-campaign-map-foot';mapFoot.append(stageNav);
  map.append(tools,mapHead,stageBoard,mapFoot);
  const intel=document.createElement('aside');intel.className='rc-v3-campaign-intel';intel.dataset.rcComponent='campaign-intel';
  const seal=document.createElement('div');seal.className='rc-v3-campaign-seal';seal.innerHTML=icon('campaign');
  const intelHeading=document.createElement('h4');intelHeading.textContent='Quân lệnh hành trình';
  const intelCopy=document.createElement('p');intelCopy.textContent='Chọn ải để trinh sát.';
  intel.append(seal,intelHeading,reward,intelCopy);
  const selectPreview=(row,interactive=false)=>{
   if(!row||intel.dataset.raidPreviewNpc===row.npc.id)return;
   rcRaidNpcPreview=row.npc.id;
   for(const x of previewRows){x.crest.setAttribute('aria-pressed',String(x===row));x.card.dataset.rcRaidSelected=x===row?'yes':'no';}
   raidMobileIntel(intel,row.npc,reward,row.action);
   if(interactive){
    raidSelectionEffect(row.crest);
    raidAnimate(intel.querySelector('.rc-raid-mobile-enemy'),[{opacity:.75,transform:'translateX(5px)'},{opacity:1,transform:'translateX(0)'}],180);
   }
  };
  for(const row of previewRows)row.crest.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();selectPreview(row,true);});
  selectPreview(previewRows.find(x=>x.npc.id===rcRaidNpcPreview)||previewRows.find(x=>!x.action.disabled)||previewRows[0]);
  const workspace=document.createElement('div');workspace.className='rc-v3-campaign-workspace';workspace.append(map,intel);
  const weeklyWindow=document.createElement('section');weeklyWindow.className='rc-v3-campaign-weekly-window';weeklyWindow.dataset.rcCampaignWeeklyPanel='1';weeklyWindow.setAttribute('role','dialog');weeklyWindow.setAttribute('aria-label','Nhiệm vụ chinh chiến tuần');weeklyWindow.setAttribute('aria-hidden','true');
  const weeklyHead=document.createElement('header');weeklyHead.className='rc-v3-campaign-weekly-head';
  const weeklyTitle=document.createElement('h4');weeklyTitle.innerHTML=icon('quests')+'<span>Nhiệm vụ chinh chiến tuần</span>';
  const weeklyClose=document.createElement('button');weeklyClose.type='button';weeklyClose.className='dark-button';weeklyClose.dataset.rcCampaignWeekly='close';weeklyClose.setAttribute('aria-label','Đóng nhiệm vụ tuần');weeklyClose.textContent='Đóng';weeklyHead.append(weeklyTitle,weeklyClose);
  weekly.replaceWith(weeklyWindow);weeklyWindow.append(weeklyHead,weekly);
  panel.replaceChildren(heading,brief,workspace,weeklyWindow);
 }
 function handleCampaignWeekly(event){
  const button=event.target.closest?.('[data-rc-campaign-weekly]');if(!button)return;
  const panel=button.closest('.rc-v3-campaign-atlas');if(!panel)return;
  event.preventDefault();event.stopPropagation();
  const open=button.dataset.rcCampaignWeekly==='open'&&panel.dataset.rcWeeklyOpen!=='yes';panel.dataset.rcWeeklyOpen=open?'yes':'no';
  panel.querySelector('[data-rc-campaign-weekly-panel]')?.setAttribute('aria-hidden',open?'false':'true');
 }
 function composeQuestBoard(){
  const board=document.querySelector('#view>.feature-grid');
  if(!board||board.dataset.rcQuestBoard==='1')return;
  const cards=[...board.querySelectorAll(':scope>.feature-card')];
  const groups=[
   {id:'inner',title:'Nội Chính',eyebrow:'THÀNH TRÌ · KHOA KỸ',mark:'palace',claims:['upgrade','research']},
   {id:'army',title:'Quân Vụ',eyebrow:'HUẤN LUYỆN · CHIÊU BINH',mark:'barracks',claims:['train','enlist']},
   {id:'campaign',title:'Chinh Phạt',eyebrow:'CHIẾN TRƯỜNG · TUẦN TRA',mark:'campaign',claims:['battle','patrol']}
  ];
  const byClaim=new Map(cards.map(card=>[card.querySelector('[data-claim]')?.dataset.claim,card]));
  if(cards.length!==6||groups.some(group=>group.claims.some(claim=>!byClaim.has(claim))))return;
  board.classList.remove('feature-grid');board.classList.add('rc-v3-quest-board');board.dataset.rcQuestBoard='1';board.dataset.rcComponent='quest-board';
  const lanes=groups.map(group=>{
   const lane=document.createElement('section');lane.className='rc-v3-quest-lane';lane.dataset.rcComponent='quest-lane';lane.dataset.rcQuestGroup=group.id;
   const header=document.createElement('header');header.className='rc-v3-quest-lane-head';
   const seal=document.createElement('span');seal.className='rc-v3-quest-lane-seal';seal.innerHTML=icon(group.mark);seal.setAttribute('aria-hidden','true');
   const identity=document.createElement('span');identity.className='rc-v3-quest-lane-identity';
   const eyebrow=document.createElement('small');eyebrow.textContent=group.eyebrow;
   const title=document.createElement('b');title.textContent=group.title;identity.append(eyebrow,title);
   const ready=document.createElement('span');ready.className='rc-v3-quest-lane-ready';
   const readyCount=group.claims.reduce((count,claim)=>{
    const card=byClaim.get(claim),progress=card?.querySelector('.tiny')?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    return count+(progress&&Number(progress[1])>=Number(progress[2])?1:0);
   },0);
   ready.setAttribute('aria-label',readyCount+' trong '+group.claims.length+' mục tiêu đã hoàn tất');
   const readyLabel=document.createElement('small');readyLabel.textContent='ĐẠT';
   const readyValue=document.createElement('b');readyValue.textContent=readyCount+' / '+group.claims.length;
   ready.append(readyLabel,readyValue);
   header.append(seal,identity,ready);
   const taskList=document.createElement('div');taskList.className='rc-v3-quest-lane-tasks';
   for(const claim of group.claims){
    const card=byClaim.get(claim);card.classList.add('rc-v3-quest-task');card.dataset.rcQuestTask=claim;
    const cost=card.querySelector('.cost');
    if(cost&&!cost.dataset.rcIcons){
     const symbols={'🪙':'silver','🌾':'grain','🏅':'merit','⛓':'mine'},segments=(cost.textContent||'').split(' · '),nodes=[];
     for(const segment of segments){
      const match=segment.match(/^(🪙|🌾|🏅|⛓)\s*(.*)$/u),item=document.createElement('span');item.className='rc-v3-quest-cost-item';
      if(match){const mark=document.createElement('span');mark.className='rc-v3-quest-cost-icon';mark.innerHTML=icon(symbols[match[1]]);mark.setAttribute('aria-hidden','true');item.append(mark,document.createTextNode(match[2]));}
      else item.textContent=segment;
      nodes.push(item);
     }
     cost.replaceChildren(...nodes);cost.dataset.rcIcons='1';
    }
    taskList.append(card);
   }
   lane.append(header,taskList);return lane;
  });
  board.replaceChildren(...lanes);
 }
 function decorateFeatureCards(){
  const screen=app.dataset.nlScreen;
  if(screen==='campaign')for(const panel of document.querySelectorAll('#view .nl-imperial-campaign')){
   panel.classList.add('rc-v3-campaign-atlas');
   const head=panel.querySelector(':scope>h3');if(head&&!head.dataset.rcIconBound){const label=head.textContent.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\s]*/u,'').trim();const mark=document.createElement('span');mark.className='rc-v3-panel-mark';mark.innerHTML=icon('campaign');mark.setAttribute('aria-hidden','true');const text=document.createElement('span');text.textContent=label;head.replaceChildren(mark,text);head.dataset.rcIconBound='1';}
   composeCampaignAtlas(panel);
  }
  if(screen==='quests')for(const card of document.querySelectorAll('#view .feature-grid>.feature-card')){
   card.dataset.rcComponent='quest-card';card.classList.add('rc-v3-quest-card');
   const head=card.querySelector('h2,h3,h4');if(!head||head.dataset.rcIconBound)continue;
   const label=head.textContent.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\s]*/u,'').trim();
   const id=/thành trì|công trình/i.test(label)?'palace':/luyện|tướng/i.test(label)?'hero':/khoa kỹ|nghiên cứu/i.test(label)?'academy':/chiến|tuần tra/i.test(label)?'campaign':'quests';
   const mark=document.createElement('span');mark.className='rc-v3-panel-mark';mark.innerHTML=icon(id);mark.setAttribute('aria-hidden','true');
   const text=document.createElement('span');text.textContent=label;head.replaceChildren(mark,text);head.dataset.rcIconBound='1';
  }
  if(screen==='quests')composeQuestBoard();
  if(screen==='nation')for(const card of document.querySelectorAll('#view .faction-card')){
   card.dataset.rcComponent='faction-card';card.classList.add('rc-v3-faction-card');
   const label=card.querySelector('h2,h3')?.textContent||card.innerText||'';
   const faction=/thục|shu/i.test(label)?'shu':/ngụy|wei/i.test(label)?'wei':/ngô|wu/i.test(label)?'wu':'';
   const scene=faction&&window.__RC_UI_ASSETS__?.['nation_'+faction];
   if(scene){card.dataset.rcFaction=faction;card.style.setProperty('--rc-faction-scene','url("'+scene+'")');}
  }
 }
 function decorateReplayArchive(){
  if(app.dataset.nlScreen!=='replays')return;
  const grid=document.querySelector('#view .feature-grid');
  if(!grid||grid.dataset.rcArchiveComposed==='1')return;
  grid.dataset.rcArchiveComposed='1';grid.dataset.rcComponent='combat-archive';
  const cards=[...grid.children],archive=document.createElement('section');archive.className='rc-v3-replay-archive';archive.dataset.rcComponent='replay-archive';
  const list=document.createElement('div');list.className='rc-v3-replay-list';list.dataset.rcComponent='saved-reports';
  const listHead=document.createElement('header');listHead.className='rc-v3-replay-list-head';
  const count=document.querySelector('#view .head .pill')?.textContent?.trim()||`${cards.filter(x=>x.matches('.feature-card')).length}/5 chiến báo`;
  listHead.innerHTML=`<span class="rc-v3-replay-mark">${icon('battle')}</span><span><b>Quân sử</b><small>Chiến báo đã lưu</small></span><strong>${count}</strong>`;
  const rows=document.createElement('div');rows.className='rc-v3-replay-rows';
  const showcase=document.createElement('section');showcase.className='rc-v3-replay-showcase';showcase.dataset.rcComponent='replay-showcase';
  const scene=window.__NL_PREMIUM_SCENES__?.battle;if(scene)showcase.style.setProperty('--rc-v3-battle-art',`url("${scene}")`);
  const emblem=document.createElement('div');emblem.className='rc-v3-replay-emblem';emblem.innerHTML=icon('battle');emblem.setAttribute('aria-hidden','true');showcase.append(emblem);
  const eyebrow=document.createElement('div');eyebrow.className='rc-v3-replay-eyebrow';eyebrow.textContent=cards.some(x=>x.matches('.feature-card'))?'BẢN GHI MỚI NHẤT':'LƯU TRỮ CHIẾN TRẬN';showcase.append(eyebrow);
  if(cards.some(x=>x.matches('.feature-card'))){
   const first=cards.find(x=>x.matches('.feature-card'));
   const title=document.createElement('h2');title.className='rc-v3-replay-title';title.textContent=first.querySelector('h3')?.textContent?.trim()||'Giao tranh';showcase.append(title);
   const sourceMarkup=first.querySelector('p')?.innerHTML||'';
   const sourceText=sourceMarkup.replace(/<br\s*\/?\s*>/gi,' · ').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
   const summary=document.createElement('p');summary.className='rc-v3-replay-summary';summary.textContent=sourceText;showcase.append(summary);
   const eventCount=first.querySelector('.feature-footer .tiny')?.textContent?.trim()||'';
   const metrics=document.createElement('div');metrics.className='rc-v3-replay-metrics';
   const chunks=sourceText.split('·').map(x=>x.trim()).filter(Boolean);
   const outcome=chunks.find(x=>/Chiến thắng|Thất bại/.test(x))||'Đã lưu';
   const rounds=chunks.find(x=>/lượt/.test(x))||'— lượt';
   const actions=chunks.find(x=>/hành động/.test(x))||'— hành động';
   for(const [label,value] of [['Kết quả',outcome],['Vòng đấu',rounds],['Diễn biến',eventCount||actions]]){const cell=document.createElement('div');cell.className='rc-v3-replay-metric';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('b');strong.textContent=value;cell.append(small,strong);metrics.append(cell);}
   showcase.append(metrics);
   const hint=document.createElement('div');hint.className='rc-v3-replay-hint';hint.textContent='Chọn “Xem trận” để phát lại.';showcase.append(hint);
  }else{
   const title=document.createElement('h2');title.className='rc-v3-replay-title';title.textContent='Chưa có chiến báo';showcase.append(title);
   const empty=cards.find(x=>x.querySelector('[data-tab="campaign"]'));
   const message=document.createElement('p');message.className='rc-v3-replay-summary';message.textContent='Hoàn thành một trận để lưu chiến báo.';showcase.append(message);
   const action=empty?.querySelector('[data-tab="campaign"]');if(action){action.classList.add('rc-v3-replay-empty-action');showcase.append(action);}
  }
  list.append(listHead,rows);
  for(const card of cards){
   if(card.matches('.feature-card')){card.dataset.rcComponent='saved-battle-report';card.classList.add('rc-v3-replay-row');rows.append(card);}
  }
  if(!rows.children.length){const emptyMark=document.createElement('div');emptyMark.className='rc-v3-replay-empty-mark';emptyMark.innerHTML=icon('journal');emptyMark.setAttribute('aria-hidden','true');const emptyText=document.createElement('p');emptyText.textContent='Chiến báo mới sẽ xuất hiện sau trận đầu tiên.';list.append(emptyMark,emptyText);}
  archive.append(list,showcase);grid.replaceWith(archive);
 }
 function marketModel(){
  const bridge=window.__NL_CITY_PRESENTATION_BRIDGE__;
  if(!bridge||typeof bridge.legacyView!=='function')return null;
  const view=bridge.legacyView('market'),market=view?.building;
  if(!market)return null;
  return {market,resources:{silver:Number(view.resources?.silver)||0,grain:Number(view.resources?.grain)||0}};
 }
 function marketAmount(values){
  const names={silver:'Bạc',grain:'Lương',iron:'Sắt',prestige:'Uy danh'};
  return Object.entries(values||{}).map(([key,value])=>({key,label:names[key]||key,value:Number(value)||0}));
 }
 function createMarketDesk(){
  const model=marketModel();if(!model)return null;
  const root=document.createElement('section');root.className='rc-v3-market-desk';root.dataset.rcComponent='native-market-operations';
  const head=document.createElement('header');head.className='rc-v3-market-heading';
  const copy=document.createElement('div'),eyebrow=document.createElement('small'),title=document.createElement('h3');
  eyebrow.textContent='CHỢ THÀNH TRÌ';title.textContent='Mua bán lương thực';copy.append(eyebrow,title);
  const balances=document.createElement('div');balances.className='rc-v3-market-balances';
  for(const [key,label] of [['silver','Bạc'],['grain','Lương']]){const chip=document.createElement('span');chip.className='rc-v3-market-balance';chip.innerHTML=icon(key);const value=document.createElement('b');value.dataset.rcMarketBalance=key;value.textContent=new Intl.NumberFormat('vi-VN').format(model.resources[key]);chip.append(value,document.createTextNode(label));balances.append(chip);}
  head.append(copy,balances);root.append(head);
  const grid=document.createElement('div');grid.className='rc-v3-market-trade-grid';
  const operations=model.market.operations||[];
  for(const id of ['buy_grain','sell_grain']){
   const op=operations.find(row=>row.id===id);if(!op)continue;
   const buy=id==='buy_grain',cost=marketAmount(op.cost),reward=marketAmount(op.reward);
   const available=op.availableAt>Date.now()?Math.ceil((op.availableAt-Date.now())/1000):0;
   const pending=Boolean(model.market.pendingOperation),dailyDone=Number(op.dailyUsed)>=Number(op.dailyLimit);
   const affordable=cost.every(row=>model.resources[row.key]===undefined||model.resources[row.key]>=row.value);
   const disabled=!model.market.level||pending||dailyDone||available>0||!affordable;
   const card=document.createElement('article');card.className='rc-v3-market-trade-card'+(buy?' is-buy':' is-sell');
   const cardTop=document.createElement('div');cardTop.className='rc-v3-market-trade-top';
   const emblem=document.createElement('span');emblem.className='rc-v3-market-trade-icon';emblem.innerHTML=icon(buy?'grain':'silver');
   const description=document.createElement('div'),tag=document.createElement('small'),name=document.createElement('h4');
   tag.textContent=buy?'GIAO DỊCH LƯƠNG':'ĐỔI LƯƠNG LẤY BẠC';name.textContent=buy?'Mua lương thực':'Bán lương thực';description.append(tag,name);cardTop.append(emblem,description);
   const flow=document.createElement('div');flow.className='rc-v3-market-flow';
   const renderAmounts=(kind,rows)=>{const group=document.createElement('div');group.className='rc-v3-market-amounts '+kind;const label=document.createElement('small');label.textContent=kind==='pay'?'CHI PHÍ':'NHẬN ĐƯỢC';group.append(label);const values=document.createElement('div');for(const row of rows){const chip=document.createElement('span');chip.innerHTML=icon(row.key);const text=document.createElement('b');text.textContent=new Intl.NumberFormat('vi-VN').format(row.value)+' '+row.label;chip.append(text);values.append(chip);}group.append(values);return group;};
   flow.append(renderAmounts('pay',cost));const arrow=document.createElement('span');arrow.className='rc-v3-market-flow-arrow';arrow.textContent='›';flow.append(arrow,renderAmounts('receive',reward));
   const footer=document.createElement('div');footer.className='rc-v3-market-trade-footer';
   const quota=document.createElement('small');quota.textContent=available?'Hồi giao dịch sau '+available+' giây':Number(op.dailyUsed||0)+'/'+Number(op.dailyLimit||0)+' lượt hôm nay';
   const button=document.createElement('button');button.type='button';button.className=buy?'gold-button':'dark-button';button.dataset.rcMarketOperation=id;button.disabled=disabled;button.textContent=buy?'Mua lương':'Bán lương';
   footer.append(quota,button);card.append(cardTop,flow,footer);grid.append(card);
  }
  root.append(grid);return root;
 }
 function refreshMarketDesk(){
  const current=document.querySelector('#view .rc-v3-market-desk'),next=createMarketDesk();
  if(current&&next)current.replaceWith(next);
 }
 function handleMarketAction(event){
  const button=event.target.closest?.('[data-rc-market-operation]');if(!button||button.disabled)return;
  event.preventDefault();event.stopPropagation();
  const bridge=window.__NL_CITY_PRESENTATION_BRIDGE__;if(!bridge||typeof bridge.legacyOperation!=='function')return;
  const result=bridge.legacyOperation('market',button.dataset.rcMarketOperation);
  if(result?.ok)refreshMarketDesk();
 }
 function mineModel(){
  const city=window.__NL_CITY_PRESENTATION_BRIDGE__?.miningView?.(),world=window.__NL_WORLD_PRESENTATION_BRIDGE__?.silverMineView?.();
  return city&&world?{city,world}:null;
 }
 function createMineDesk(){
  const model=mineModel();if(!model)return null;
  const {city,world}=model,root=document.createElement('section');root.className='rc-v3-mine-desk';root.dataset.rcComponent='separate-mining-sources';
  const head=document.createElement('header');head.className='rc-v3-mine-heading';
  const title=document.createElement('div'),eyebrow=document.createElement('small'),name=document.createElement('h3');eyebrow.textContent='BA NGUỒN KHAI THÁC · QUẢN LÝ RIÊNG';name.textContent='Sản lượng và điểm mỏ';title.append(eyebrow,name);
  const resources=document.createElement('div');resources.className='rc-v3-mine-resources';for(const [key,label] of [['silver','Bạc'],['iron','Sắt']]){const chip=document.createElement('span');chip.className='rc-v3-mine-resource';chip.innerHTML=icon(key);const value=document.createElement('b');value.textContent=new Intl.NumberFormat('vi-VN').format(Number(city.resources?.[key])||0);chip.append(value,document.createTextNode(label));resources.append(chip);}head.append(title,resources);root.append(head);
  const old=document.createElement('article');old.className='rc-v3-mine-source legacy';
  const oldTitle=document.createElement('h4');oldTitle.innerHTML=icon('mine')+'<span>Mỏ bạc di sản</span>';const oldLevel=document.createElement('small');oldLevel.textContent='Cấp '+(Number(city.classicLevel)||0)+' · Tick nguyên bản';const oldDesc=document.createElement('p');oldDesc.textContent='Mỗi Sắt mới do tick mỏ cũ tạo ra được quy đổi thành 4 Bạc. Sắt di sản đang lưu: '+new Intl.NumberFormat('vi-VN').format(city.legacyIron||0)+'.';old.append(oldTitle,oldLevel,oldDesc);
  const iron=city.ironworks||{},mineJob=city.construction?.id==='nl_city_ironworks',forge=document.createElement('article');forge.className='rc-v3-mine-source ironworks';
  const forgeTitle=document.createElement('h4');forgeTitle.innerHTML=icon('weapon')+'<span>Lò Luyện Thiết</span>';const forgeLevel=document.createElement('small');forgeLevel.textContent=mineJob?'Đang xây · hoàn thành sau '+Math.max(1,Math.ceil((city.construction.finishAt-Date.now())/60000))+' phút':iron.level?'Cấp '+iron.level+' · Kho sắt thành trì':'Chưa xây · Cấp tối đa '+(iron.maxLevel||5);const forgeDesc=document.createElement('p');forgeDesc.textContent=mineJob?'Lò Luyện Thiết đang được xây. Sau khi hoàn tất, sản lượng sẽ tích lũy trong kho thành trì.':iron.level?'Sắt '+new Intl.NumberFormat('vi-VN').format(iron.productionPerMinute||0)+'/phút · Đang lưu '+new Intl.NumberFormat('vi-VN').format(iron.stock||0)+'/'+new Intl.NumberFormat('vi-VN').format(iron.capacity||0):'Xưởng riêng của kho thành trì; sắt tích lũy theo công trình.';forge.append(forgeTitle,forgeLevel,forgeDesc);
  const cost=marketAmount(iron.nextCost),costLine=document.createElement('small');costLine.className='rc-v3-mine-cost';costLine.textContent=mineJob?'Giao dịch xây dựng đang xử lý':cost.length?'Phí '+cost.map(x=>new Intl.NumberFormat('vi-VN').format(x.value)+' '+x.label).join(' · '):'Đã đạt cấp tối đa';forge.append(costLine);
  const forgeActions=document.createElement('div');forgeActions.className='rc-v3-mine-actions';
  const affordable=cost.every(row=>city.resources?.[row.key]===undefined||city.resources[row.key]>=row.value),build=document.createElement('button');build.type='button';build.className='gold-button';build.dataset.rcMineAction='build-forge';build.textContent=mineJob?'Đang xây':iron.level?'Nâng cấp xưởng':'Xây xưởng';build.disabled=Boolean(mineJob||iron.unlocked===false||!iron.nextCost||iron.level>=iron.maxLevel||city.construction||!affordable);forgeActions.append(build);
  const harvest=document.createElement('button');harvest.type='button';harvest.className='dark-button';harvest.dataset.rcMineAction='harvest-forge';harvest.textContent=Number(iron.stock)>0?'Thu hoạch sắt':'Đang tích trữ';harvest.disabled=!(Number(iron.stock)>0);forgeActions.append(harvest);forge.append(forgeActions);
  const lease=document.createElement('article');lease.className='rc-v3-mine-source exterior';const leaseTitle=document.createElement('h4');leaseTitle.innerHTML=icon('world')+'<span>Mỏ bạc ngoại thành</span>';const plot=world.plot,leaseLevel=document.createElement('small');let leaseText,action,actionLabel,disabled;
  if(plot){const remaining=Math.max(0,Number(plot.until)-Date.now());leaseText=remaining>0?'Đang khai thác tại '+(world.plotCity||world.city)+' · còn '+Math.ceil(remaining/60000)+' phút':'Sẵn sàng · '+new Intl.NumberFormat('vi-VN').format(plot.amount||0)+' Bạc';action='harvest';actionLabel=remaining>0?'Chờ thu hoạch':'Thu hoạch';disabled=remaining>0||world.inBattle;}
  else{leaseText=!world.unlocked?'Chưa mở · cần thắng ải 2':world.orders<1?'Thiếu 1 Quân lệnh':world.inBattle?'Không khả dụng trong trận':'Thuê 3 giờ · 1 Quân lệnh';action='lease';actionLabel='Thuê điểm mỏ';disabled=!world.unlocked||world.orders<1||world.inBattle;}
  leaseLevel.textContent=leaseText;const leaseDesc=document.createElement('p');leaseDesc.textContent='Nguồn thế giới riêng biệt với mỏ cũ và kho Sắt của Lò Luyện Thiết.';lease.append(leaseTitle,leaseLevel,leaseDesc);const leaseButton=document.createElement('button');leaseButton.type='button';leaseButton.className='dark-button';leaseButton.dataset.rcMineAction='exterior-'+action;leaseButton.textContent=actionLabel;leaseButton.disabled=disabled;lease.append(leaseButton);
  root.append(old,forge,lease);return root;
 }
 function refreshMineDesk(){
  const current=document.querySelector('#view .rc-v3-mine-desk'),next=createMineDesk();if(current&&next)current.replaceWith(next);
 }
 function handleMineAction(event){
  const button=event.target.closest?.('[data-rc-mine-action]');if(!button||button.disabled)return;
  event.preventDefault();event.stopPropagation();const action=button.dataset.rcMineAction;let result;
  if(action==='build-forge'||action==='harvest-forge')result=window.__NL_CITY_PRESENTATION_BRIDGE__?.cityAction?.(action==='build-forge'?'build':'harvest','nl_city_ironworks');
  else if(action==='exterior-lease'||action==='exterior-harvest')result=window.__NL_WORLD_PRESENTATION_BRIDGE__?.silverMineAction?.(action==='exterior-lease'?'lease':'harvest');
  if(result?.ok)setTimeout(refreshMineDesk,100);
 }
 function handleAcademyResearch(event){
  const button=event.target.closest?.('[data-rc-open-native-screen="tech"]');if(!button)return;
  event.preventDefault();event.stopPropagation();
  const menu=document.getElementById('rc-global-menu'),opener=document.getElementById('rc-open-menu');
  let route=menu?.querySelector('.nav[data-tab="tech"]');
  if(!route)return;
  if(menu.getAttribute('aria-hidden')==='true')opener?.click();
  route=menu.querySelector('.nav[data-tab="tech"]');route?.click();
 }
 function decorateBuildingDetail(){
  const root=document.querySelector('#view #detail-building');if(!root)return;
  root.dataset.rcComponent='building-showcase';
  const scene=window.__NL_PREMIUM_SCENES__?.city||window.__NL_RC_CITY_ART__;if(scene)root.style.setProperty('--rc-building-scene','url("'+scene+'")');
  const panel=root.querySelector(':scope>.panel.mini-box')||root.querySelector('.panel');if(!panel)return;
  for(const upgrade of panel.querySelectorAll('[data-upgrade]:not([disabled])')){
   if(upgrade.textContent.trim()==='Nâng cấp')upgrade.textContent='Nâng cấp ngay';
   upgrade.title='Nâng cấp tức thì · Không mất thời gian xây dựng';
  }
  panel.classList.add('rc-v3-building-detail');panel.dataset.rcComponent='building-detail-card';
  const head=panel.querySelector(':scope>h3');if(!head)return;
  let pill=head.querySelector('.pill');
  let label=head.textContent.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\s]*/u,'').replace(pill?.textContent||'','').trim();
  const id=/nông|ruộng|lương/i.test(label)?'grain':/chợ|thương/i.test(label)?'market':/mỏ|khai thác/i.test(label)?'mine':/học|khoa|phủ|quân sư/i.test(label)?'academy':/quân|trại/i.test(label)?'barracks':/rượu|tửu/i.test(label)?'tavern':'palace';
  if(!head.dataset.rcIconBound){
   const mark=document.createElement('span');mark.className='rc-v3-panel-mark';mark.innerHTML=icon(id);mark.setAttribute('aria-hidden','true');
   head.replaceChildren(mark,document.createTextNode(label),...(pill?[pill]:[]));head.dataset.rcIconBound='1';
  }
  if(panel.dataset.rcBuildingComposed==='1')return;
  const description=panel.querySelector(':scope>p'),line=panel.querySelector(':scope>.line'),cost=line?.querySelector('.cost');
  if(!description||!line)return;
  pill=head.querySelector('.pill');
  const currentLevel=Number(pill?.textContent.match(/\d+/)?.[0])||1;
  const upgradeControl=line.querySelector('[data-upgrade]');
  const capped=!!upgradeControl?.disabled&&/tối đa/i.test(upgradeControl.textContent||'');
  const showcase=document.createElement('section');showcase.className='rc-v3-building-showcase';
  const top=document.createElement('div');top.className='rc-v3-building-showcase-top';
  const bigMark=head.querySelector('.rc-v3-panel-mark')?.cloneNode(true);if(bigMark){bigMark.className='rc-v3-building-emblem';bigMark.setAttribute('aria-hidden','true');}
  const kicker=document.createElement('small');kicker.textContent='CÔNG TRÌNH THÀNH TRÌ';
  top.append(kicker);if(bigMark)top.append(bigMark);
  const overview=document.createElement('div');overview.className='rc-v3-building-overview';overview.append(head,description);
  const returnButton=document.createElement('button');returnButton.type='button';returnButton.className='rc-v3-building-back';returnButton.dataset.rcWorldOpenMap='1';returnButton.innerHTML=icon('city')+'<span>Toàn cảnh thành trì</span>';
  showcase.append(top,overview,returnButton);
  const transactionTitle=document.createElement('div');transactionTitle.className='rc-v3-building-transaction-title';
  transactionTitle.innerHTML='<small>ĐIỀU HÀNH THÀNH TRÌ</small><h2>'+(capped?'Đã đạt cấp tối đa':'Chi phí nâng cấp')+'</h2>';
  const levelTrack=document.createElement('div');levelTrack.className='rc-v3-building-level-track';
  const current=document.createElement('div');current.innerHTML='<small>CẤP HIỆN TẠI</small><b>Cấp '+currentLevel+'</b>';
  const next=document.createElement('div');next.innerHTML=capped?'<small>TRẠNG THÁI</small><b>Đã tối đa</b>':'<small>CẤP SAU KHI NÂNG</small><b>Cấp '+(currentLevel+1)+'</b>';
  const arrow=document.createElement('span');arrow.className='rc-v3-building-level-arrow';arrow.textContent='›';
  levelTrack.append(current,arrow,next);
  if(capped&&cost)cost.remove();
  if(cost&&!capped){
   const raw=cost.textContent.trim(),items=raw.split('·').map(part=>part.trim()).filter(Boolean),resourceNames=[];
   for(const part of items){
    const clean=part.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu,' ').replace(/\s+/g,' ').trim();
    const match=clean.match(/^(.+?)\s+([\d][\d.,]*(?:\s*[KMB])?)$/i);if(!match)continue;
    const resource=match[1].trim(),key=/bạc/i.test(resource)?'silver':/lương|lúa/i.test(resource)?'grain':/sắt/i.test(resource)?'iron':/uy danh/i.test(resource)?'merit':null;
    if(!key)continue;
    const chip=document.createElement('span');chip.className='rc-v3-building-resource';chip.innerHTML=icon(key)+'<span><small>'+resource+'</small><b>'+match[2].trim()+'</b></span>';resourceNames.push(chip);
   }
   if(resourceNames.length){cost.classList.add('rc-v3-building-costs');cost.replaceChildren(...resourceNames);}
  }
  const resourceGroup=document.createElement('div');resourceGroup.className='rc-v3-building-resource-group';
  if(!capped&&cost?.classList.contains('rc-v3-building-costs')){
   const resourceHeading=document.createElement('small');resourceHeading.className='rc-v3-building-resource-heading';resourceHeading.textContent='TÀI NGUYÊN YÊU CẦU';
   resourceGroup.append(resourceHeading,cost);
  }
  const costNote=document.createElement('p');costNote.className='rc-v3-building-native-note';costNote.textContent=capped?'Công trình đã đạt giới hạn hiện hành. Không cần thêm tài nguyên nâng cấp.':'Tài nguyên cần thiết lấy từ trạng thái thành chủ hiện tại.';
  const inner=document.createElement('div');inner.className='rc-v3-building-transaction-body';inner.append(transactionTitle,levelTrack);if(resourceGroup.childElementCount)inner.append(resourceGroup);inner.append(costNote,line);
  panel.replaceChildren(inner);panel.dataset.rcBuildingComposed='1';
  const layout=document.createElement('div');layout.className='rc-v3-building-layout';layout.append(showcase,panel);root.replaceChildren(layout);root.classList.add('rc-v3-building-screen');
  if(id==='academy'){const actions=document.createElement('div');actions.className='rc-v3-building-actions';const research=document.createElement('button');research.type='button';research.className='gold-button rc-v3-building-research-link';research.dataset.rcOpenNativeScreen='tech';research.innerHTML=icon('academy')+'<span>Mở Khoa Kỹ</span>';returnButton.replaceWith(actions);actions.append(returnButton,research);}
  if(id==='market'){const desk=createMarketDesk(),overview=showcase.querySelector('.rc-v3-building-overview'),top=showcase.querySelector('.rc-v3-building-showcase-top'),back=showcase.querySelector('.rc-v3-building-back');if(desk&&overview)overview.after(desk);if(top&&back){back.classList.add('rc-v3-market-back');top.append(back);}}
  if(id==='mine'){const desk=createMineDesk(),overview=showcase.querySelector('.rc-v3-building-overview'),top=showcase.querySelector('.rc-v3-building-showcase-top'),back=showcase.querySelector('.rc-v3-building-back');if(desk&&overview)overview.after(desk);if(top&&back){back.classList.add('rc-v3-mine-back');top.append(back);}}
  if(matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){
   root.dataset.nluxCityContext='1';layout.classList.add('nlux-city-context-layout');
   if(capped){panel.dataset.nluxCapped='1';costNote.textContent='Không cần thêm tài nguyên nâng cấp.';}
   const header=document.createElement('header');header.className='nlux-city-context-head';
   const back=showcase.querySelector('[data-rc-world-open-map]');if(back){back.textContent='‹ Toàn cảnh';header.append(back);}
   const details=showcase.querySelector('.rc-v3-building-overview');if(details)header.append(details);
   const rateKey=id==='grain'?'grain':id==='market'?'market':id==='mine'?'mine':'';
   if(rateKey){const yieldNode=document.createElement('p');yieldNode.className='nlux-context-yield';yieldNode.dataset.nluxRate=rateKey;header.append(yieldNode);}
   const more=document.createElement('section');more.className='nlux-city-context-more';
   for(const node of showcase.querySelectorAll('.rc-v3-market-desk,.rc-v3-mine-desk,.rc-v3-building-research-link'))more.append(node);
   layout.replaceChildren(header,panel,more);
  }
 }
 let worldPane='march';
 function mountActiveWorldCommander(deck){
  const pane=deck?.querySelector('[data-rc-world-panel="commanders"]:not([hidden])');
  const stub=pane?.querySelector('[data-nl-lazy-panel="world-commanders"]');
  if(stub)window.__NL_MOUNT_LAZY_PANEL__?.(stub);
 }
 function composeWorldMap(){
  const layout=document.querySelector('#view .cl-map-grid');
  if(!layout||layout.dataset.rcWorldComposed==='1')return;
  const left=layout.children[0],right=layout.children[1],map=left?.querySelector('.cl-map'),legend=left?.querySelector('.cl-map-legend'),army=right?.querySelector('.cl-map-panel'),commanders=left?.querySelector('.cl-map-panel'),field=left?.querySelector('.cl-field-panel');
  if(!map||!legend||!army||!commanders||!field)return;
  const scene=document.createElement('section');scene.className='rc-v3-world-map-stage';scene.dataset.rcComponent='world-map-stage';scene.append(map,legend);
  const worldArt=window.__NL_PREMIUM_SCENES__?.world||window.__NL_PREMIUM_SCENES__?.campaign;if(worldArt)scene.style.setProperty('--rc-v3-world-art','url("'+worldArt+'")');
  map.dataset.rcComponent='world-map';
  const deck=document.createElement('aside');deck.className='rc-v3-world-command-deck';deck.dataset.rcComponent='world-command-deck';
  const tabs=document.createElement('nav');tabs.className='rc-v3-world-command-tabs';tabs.setAttribute('aria-label','Bảng thao tác bản đồ');
  const panes=document.createElement('div');panes.className='rc-v3-world-command-panes';
  const entries=[['march','Hành Quân','campaign',army],['commanders','Bố Trận','formation',commanders],['field','Tập Trận','battle',field]];
  for(let i=0;i<entries.length;i++){
   const [id,label,mark,panel]=entries[i],button=document.createElement('button');button.type='button';button.className='rc-v3-world-tab';button.dataset.rcWorldPane=id;button.setAttribute('aria-pressed',id===worldPane?'true':'false');button.innerHTML=icon(mark)+'<span>'+label+'</span>';tabs.append(button);
   const pane=document.createElement('section');pane.className='rc-v3-world-pane';pane.dataset.rcWorldPanel=id;pane.dataset.rcComponent='world-command-pane';pane.hidden=id!==worldPane;pane.append(panel);panes.append(pane);
  }
  const symbols={capital:'palace',outpost:'barracks',farm:'grain',river:'world',mine:'mine',village:'palace',pass:'campaign',fort:'barracks',city:'palace',capital2:'palace'};
  // F03 art only: preserve native button identity, inline coordinates, routes and handlers.
  const exactAssets={capital:'nl_city_hall',outpost:'barracks',farm:'farm',river:'nl_city_naval_port',mine:'mine',village:'nl_city_residence',pass:'art_gate',fort:'walls',city:'nl_city_state_office',capital2:'nl_city_manor'};
  const source=window.__NL_F03_ARCHITECTURE__;
  const desktop=window.matchMedia('(min-width:1000px)').matches;
  for(const node of map.querySelectorAll('[data-cl-node]')){
   const mark=node.querySelector('.cl-node-icon'),id=node.dataset.clNode,symbol=symbols[id]||'world',asset=exactAssets[id],art=source?.[asset];
   if(mark){
    mark.setAttribute('aria-hidden','true');
    if(desktop&&typeof art==='string'&&art.startsWith('data:image/webp;base64,')){
     const img=document.createElement('img');img.className='f03-native-sprite';img.src=art;img.alt='';img.draggable=false;img.decoding='async';
     mark.replaceChildren(img);node.dataset.f03Asset=asset;
    }else{mark.innerHTML=icon(symbol,'rc-v3-map-node-icon');}
   }
   node.dataset.rcComponent='world-map-node';
  }
  if(desktop&&map.querySelectorAll('[data-f03-asset]').length===10)map.dataset.f03ExactAssets='1';
  const legendIcons=['palace','campaign','world','formation'];
  [...legend.children].forEach((item,index)=>{
   const text=(item.textContent||'').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,'').trim(),mark=document.createElement('span');
   mark.className='rc-v3-world-legend-mark rc-v3-world-legend-'+index;mark.innerHTML=icon(legendIcons[index]||'world');mark.setAttribute('aria-hidden','true');
   item.replaceChildren(mark,document.createTextNode(text));item.dataset.rcComponent='world-map-legend';
  });
  deck.append(tabs,panes);layout.classList.remove('nl-pane-scaling');layout.classList.add('rc-v3-world-atlas');layout.dataset.rcWorldComposed='1';layout.dataset.rcComponent='world-atlas';layout.style.transform='none';layout.style.transformOrigin='top left';layout.style.width='100%';layout.style.height='100%';layout.replaceChildren(scene,deck);
  mountActiveWorldCommander(deck);
 }

 // F02 R17: one chapter-aware composer; Chapter II retains its accepted R16 art and geometry.
 // Existing stage buttons and launch action are never cloned or replaced.
 function composeCinematicChapter(ctx){
  const {layout,scene,stages,panel,nodes,selected,raidSource,architecture,routeHead,routeTitle,routeCount,progress,fill,legend,svg,body,intel,chapter,v2,extras}=ctx;
  const chapters=window.__NL_RAID_CHAPTERS__?.();
  if(!Array.isArray(chapters)||chapters.length!==8||nodes.length!==28||!chapter?.dataset.nlChapter)return false;
  const group=chapters.find(c=>c.id===chapter.dataset.nlChapter),byStage=new Map(nodes.map(n=>[Number(n.dataset.stage),n]));
  const all=chapters.flatMap(c=>c.stages);
  if(all.length!==28||new Set(all).size!==28||all.some(id=>!byStage.has(id))||!group||![2,3,4].includes(group.stages.length)||!group.stages.includes(selected))return false;
  const pilots=group.stages.map(id=>({id,node:byStage.get(id),enc:raidSource?.classicStage(id)}));
  if(pilots.some(p=>!p.enc?.npc?.name||p.enc.stage!==p.id))return false;
  const chapterII=group.id==='nl-chapter-02';
  if(chapterII&&pilots.map(p=>p.enc?.npc?.name).join('|')!=='Hồ Chẩn|Hoa Hùng|Lý Giác')return false;
  layout.dataset.rcCinematic=group.id.replace(/^nl-/,'');
  layout.dataset.rcChapterSize=String(pilots.length);
  const modular=window.__NL_F02_MODULAR__,ui=modular?.ui||{};
  if(modular?.revision==='R14'){
   layout.dataset.rcF02Pack='r14';
   for(const [id,uri] of Object.entries(ui))layout.style.setProperty('--f02-'+id,'url("'+uri+'")');
  }
  const f02Image=(id,cls)=>{
   if(!ui[id])return null;
   const img=document.createElement('img');img.src=ui[id];img.className=cls;img.alt='';img.draggable=false;img.dataset.f02Asset=id;img.setAttribute('aria-hidden','true');return img;
  };
  // New original environment includes the large fortress in the same perspective.
  // Do not duplicate it with the old small representative gate.
  // Other chapters reuse existing production campaign scenery as REPRESENTATIVE,
  // not as a verified or newly authored location-specific environment.
  const r18Environment=window.__NL_F02_R18__?.environments?.[group.id];
  const environment=chapterII?window.__NL_F02_CHAPTER_ART__?.['chapter-02']:r18Environment?.src||window.__NL_PREMIUM_SCENES__?.campaign;
  if(typeof environment==='string'&&environment.startsWith('data:image/webp;base64,')){
   layout.dataset.rcF02Environment=chapterII?'chapter-02-hulao-luoyang':r18Environment?.asset||'campaign-representative';
   stages.style.setProperty('--rc-f02-environment','url("'+environment+'")');
  }
  const tabs=document.createElement('nav');tabs.className='rc-cinematic-chapters';tabs.setAttribute('aria-label','Tám chương chiến dịch');
  const romans=['I','II','III','IV','V','VI','VII','VIII'];
  chapters.forEach((c,i)=>{
   const candidates=c.stages.map(id=>byStage.get(id)),available=candidates.filter(n=>!n.disabled);
   const target=available.find(n=>!n.classList.contains('done'))||available[available.length-1];
   const b=document.createElement('button');b.type='button';b.className='rc-cinematic-chapter-tab';b.dataset.rcChapterTab=c.id;
   b.setAttribute('aria-current',c.id===group.id?'page':'false');b.disabled=!target;
   const numeral=document.createElement('b');numeral.textContent=romans[i];const count=document.createElement('small');count.textContent=candidates.filter(n=>n.classList.contains('done')).length+'/'+candidates.length;
   b.title=c.name+(target?'':' · Chưa mở');b.setAttribute('aria-label',c.name+' · '+count.textContent);
   b.append(numeral,count);b.addEventListener('click',()=>{if(c.id!==group.id&&target&&!target.disabled)target.click();});tabs.append(b);
  });
  const summary=document.createElement('div');summary.className='rc-cinematic-total';summary.textContent=chapters.length+' chương · '+all.length+' ải';tabs.append(summary);
  scene.prepend(tabs);
  const completed=pilots.filter(p=>p.node.classList.contains('done')).length;
  routeTitle.textContent=romans[chapters.indexOf(group)]+' · '+group.name;routeCount.textContent=completed+'/'+pilots.length+' ải';
  progress.setAttribute('aria-valuemax',String(pilots.length));progress.setAttribute('aria-valuenow',String(completed));fill.style.width=(100*completed/pilots.length)+'%';
  // R16 Chapter II coordinates and curves remain exactly unchanged.
  const positions=pilots.length===2?[[27,49],[73,63]]:pilots.length===3?[[19,48],[49,68],[80,54]]:[[14,42],[38,65],[62,43],[86,65]];
  nodes.forEach(n=>{n.dataset.rcCinematicOutside=group.stages.includes(Number(n.dataset.stage))?'0':'1';});
  pilots.forEach(({id,node,enc},i)=>{
   const [x,y]=positions[i];node.style.setProperty('--cin-x',x+'%');node.style.setProperty('--cin-y',y+'%');
   const npc=enc.npc,mark=node.querySelector('.stage-icon'),name=node.querySelector('strong');
   if(name){node.title=(name.textContent||'')+' · '+npc.name;name.textContent=npc.name;}
   if(mark){
    const art=raidClassicPortrait(npc);
    if(art.src){const portrait=raidPortraitNode(npc.name,art,enc.boss);const tags=[...mark.querySelectorAll('.rc-raid-stage-no,.rc-raid-boss-tag')];mark.replaceChildren(portrait,...tags);
     const identity=modular?.portraits?.find(p=>p.stage===id&&p.npcId===npc.id&&p.name===npc.name&&p.catalogueHeroId===art.id);
     if(identity)portrait.dataset.f02Asset=identity.id;
     if(!chapterII)node.dataset.rcF02Identity=art.binding;
    }else if(!chapterII){
     // No verified hero match: retain the existing representative structure,
     // never substitute an unrelated female portrait or invent a hero binding.
     node.dataset.rcF02Identity='unbound';
     mark.title='Biểu trưng đại diện · chưa có chân dung xác nhận';
    }
    const seal=document.createElement('span');seal.className='rc-f02-march-seal';
    const badge=node.disabled?'badge-locked':node.classList.contains('done')?'badge-cleared':'';
    const badgeArt=badge&&f02Image(badge,'rc-f02-status-art');
    if(badgeArt){seal.append(badgeArt);seal.dataset.f02Badge=badge;}
    else if(!badge){
     // Use the existing imperial battle glyph geometry directly. No hidden
     // external SVG-symbol gradient dependency inside the small seal.
     seal.innerHTML='<svg class="rc-f02-seal-glyph" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 8 40 40M40 8 8 40M5 5l12 2-10 10L5 5Zm38 38-12-2 10-10 2 12ZM43 5 41 17 31 7l12-2ZM5 43l2-12 10 10-12 2Z" fill="none" stroke="#ffe5a0" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    }else seal.innerHTML=icon(node.disabled?'shield':'palace');
    seal.setAttribute('aria-hidden','true');mark.append(seal);
    if(enc.boss){const tag=mark.querySelector('.rc-raid-boss-tag'),bossArt=f02Image('badge-boss','rc-f02-boss-art');if(tag&&bossArt)tag.prepend(bossArt);}

   }
  });
  const gate=architecture.art_gate;
  if(!layout.dataset.rcF02Environment&&typeof gate==='string'&&gate.startsWith('data:image/webp;base64,')){
   const img=document.createElement('img');img.className='rc-cinematic-gate';img.src=gate;img.alt='';img.draggable=false;img.decoding='async';img.dataset.rcArchitecture='art_gate';stages.prepend(img);
  }
  svg.setAttribute('viewBox','0 0 100 100');svg.replaceChildren();
  const route=(d,cls)=>{const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);p.setAttribute('class',cls);p.setAttribute('fill','none');p.setAttribute('vector-effect','non-scaling-stroke');svg.append(p);};
  const segments=chapterII?['M 19 58 C 29 59 34 78 49 78','M 49 78 C 64 78 66 65 80 64']:positions.slice(1).map(([x,y],i)=>{
   const [px,py]=positions[i],mid=(px+x)/2;
   return 'M '+px+' '+(py+10)+' C '+mid+' '+(py+10)+' '+mid+' '+(y+10)+' '+x+' '+(y+10);
  });
  for(let i=0;i<segments.length;i++){
   const d=segments[i],next=pilots[i+1].node,open=!next.disabled,done=pilots[i].node.classList.contains('done');
   route(d,'rc-raid-route-shadow');
   route(d,'rc-raid-route-track '+(open?'rc-f02-path-open':'rc-f02-path-locked'));
   if(done&&open)route(d,'rc-raid-route-travelled');
   if(open)route(d,'rc-f02-route-flow');
  }
  // Preserve the original chapter route as a compact journey strip, not a second stage list.
  chapter.classList.add('rc-cinematic-journey');
  chapter.querySelectorAll('.nl-chapter-step').forEach(step=>{
   step.title=step.textContent.trim();
   // This compact strip shows progression, not an untranslated tactical rule.
   // Preserve the exact source rule in the existing title and data attribute.
   if(step.dataset.nlBoss==='1'){
    const node=byStage.get(Number(step.dataset.nlChapterStep)),small=step.querySelector('small');
    if(node&&small){
     small.dataset.rcBossRuleSource=small.textContent;small.title=small.textContent;
     small.textContent=node.classList.contains('done')?'Đã thắng':node.disabled?'Chưa mở':Number(node.dataset.stage)===selected?'Đang chọn':'Có thể đánh';
    }
   }
  });
  scene.insertBefore(chapter,legend);
  // Resource artwork is presentation only: retain native quantity text and IDs.
  const nativeReward=body.querySelector('.rc-raid-rewards>.reward');
  if(nativeReward){
   for(const chip of nativeReward.querySelectorAll(':scope>span')){
    const raw=chip.textContent.trim();
    const id=raw.includes('đồng')?'silver':raw.includes('lương')?'grain':raw.includes('uy danh')?'merit':'';
    if(!id)continue;
    const label=document.createElement('span');label.className='rc-f02-reward-value';label.textContent=raw.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,'').trim();
    if(!label.textContent)continue;
    chip.dataset.rcF02Reward=id;chip.title=raw;chip.setAttribute('aria-label',raw);
    const artwork=document.createElement('span');artwork.className='rc-f02-reward-icon';
    const rewardArt=f02Image('reward-'+id,'rc-f02-reward-art');
    if(rewardArt)artwork.append(rewardArt);else artwork.innerHTML=icon(id);
    artwork.setAttribute('aria-hidden','true');chip.replaceChildren(artwork,label);
   }
  }
  // Three contextual views, same native reward/scouting/preparation nodes.
  // The first view is the no-scroll battle preview. Long source detail remains accessible.
  const menu=document.createElement('nav');menu.className='rc-cinematic-dossier-tabs';menu.setAttribute('aria-label','Hồ sơ cửa ải');
  const sections=[...body.children];
  const pages=[['preview','Trận hình'],['tactics','Chiến thuật'],['prepare','Chuẩn bị']];
  const pageButtons=[];
  const activate=id=>{
   body.dataset.rcCinematicActive=id;body.scrollTop=0;
   sections.forEach(child=>{
    const show=child===intel?(id==='preview'||id==='tactics'):child.classList.contains('rc-raid-rewards')?id==='preview':child===v2?id==='tactics':id==='prepare';
    child.hidden=!show;
   });
   if(id==='prepare'&&extras)extras.open=true;
   pageButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rcCinematicPage===id)));
  };
  pages.forEach(([id,label])=>{const b=document.createElement('button');b.type='button';b.dataset.rcCinematicPage=id;b.textContent=label;b.addEventListener('click',()=>activate(id));menu.append(b);pageButtons.push(b);});
  body.prepend(menu);activate('preview');
  return true;
 }
 function composeCampaignChapterMap(){
  if(app.dataset.nlScreen!=='campaign')return;
  const layout=document.querySelector('#view>.grid-2:not(.rc-v3-campaign-atlas)'),scene=layout?.querySelector('.campaign-scene'),stages=scene?.querySelector('.stage-grid'),panel=layout?.querySelector('.chapter-panel');
  if(!layout||!scene||!stages||!panel||layout.dataset.rcRaidRoute==='1')return;
  layout.classList.remove('nl-pane-scaling');layout.classList.add('rc-v3-campaign-chapter-map');layout.dataset.rcChapterMap='1';layout.dataset.rcComponent='campaign-stage-select';layout.style.transform='none';layout.style.transformOrigin='top left';layout.style.width='100%';layout.style.height='100%';
  const art=window.__NL_PREMIUM_SCENES__?.campaign;if(art)scene.style.setProperty('--rc-v3-chapter-art','url("'+art+'")');
  for(const button of stages.querySelectorAll('[data-stage]')){button.dataset.rcComponent='campaign-stage-node';const mark=button.querySelector('.stage-icon');if(mark&&!mark.dataset.rcIconComposed){const glyph=button.disabled?'campaign':'palace';mark.innerHTML=icon(glyph,'rc-v3-stage-icon');mark.setAttribute('aria-hidden','true');mark.dataset.rcIconComposed='1';}}
  const intel=panel.querySelector('.nl-enemy-intel'),simNote=intel?.querySelector('p:last-child'),v2Note=panel.querySelector('.nl-v2-intel>small');
  for(const note of [simNote,v2Note])if(note&&!note.dataset.rcDisclosure){note.title=note.textContent.trim();note.dataset.rcDisclosure='simulated';note.textContent=note===simNote?(note.title.includes('Wiki chưa xác nhận')?'SIMULATED · Wiki chưa xác nhận':note.title):'SIMULATED · Native P2 xử lý chiến đấu và thưởng';}
  if(!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches||layout.dataset.rcRaidRoute==='1')return;
  const nodes=[...stages.querySelectorAll(':scope > [data-stage]')];
  const launch=panel.querySelector(':scope > button[data-battle]'),heading=panel.querySelector(':scope > h2'),desc=panel.querySelector(':scope > p.muted');
  if(!nodes.length||!launch||!heading||!desc)return;
  layout.dataset.rcRaidRoute='1';
  const raidSource=window.__NL_RAID_PRESENTATION__;
  const selected=Number(launch.dataset.battle),encounter=raidSource?.classicStage(selected),npc=encounter?.npc;
  const bossStages=new Set(raidSource?.bossStages||[]);
  const columns=Math.ceil(nodes.length/4),rows=Math.ceil(nodes.length/columns);
  const currentCleared=new Set(nodes.filter(n=>n.classList.contains('done')).map(n=>Number(n.dataset.stage)));
  const cleared=currentCleared.size,previousCleared=rcRaidLastCleared;
  const newlyCleared=previousCleared?[...currentCleared].filter(id=>!previousCleared.has(id)):[];
  // Reflect only a single forward native progression. No celebrations on
  // initial load, rollback or a large imported-save jump.
  const advanced=previousCleared&&newlyCleared.length===1&&[...previousCleared].every(id=>currentCleared.has(id));
  const changedSelection=rcRaidLastStage!==null&&rcRaidLastStage!==selected;
  rcRaidLastStage=selected;rcRaidLastCleared=currentCleared;
  const architecture=window.__NL_F03_ARCHITECTURE__||{};
  stages.style.setProperty('--raid-columns',String(columns));stages.style.setProperty('--raid-rows',String(rows));
  const routeHead=document.createElement('header');routeHead.className='rc-raid-route-head';
  const routeTitle=document.createElement('h3');routeTitle.textContent='Đường chinh phạt';
  const routeCount=document.createElement('span');routeCount.textContent=cleared+'/'+nodes.length+' ải đã vượt';
  routeHead.append(routeTitle,routeCount);
  const progress=document.createElement('div');progress.className='rc-raid-progress';progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Tiến độ chinh phạt');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(nodes.length));progress.setAttribute('aria-valuenow',String(cleared));
  const fill=document.createElement('i');fill.style.width=100*cleared/nodes.length+'%';progress.append(fill);routeHead.append(progress);
  const legend=document.createElement('footer');legend.className='rc-raid-legend';
  for(const [state,label] of [['cleared','Đã vượt'],['current','Đang chọn'],['open','Có thể đánh'],['locked','Chưa mở'],['boss','Boss']]){
   const item=document.createElement('span');item.dataset.raidLegend=state;item.textContent=label;legend.append(item);
  }
  scene.prepend(routeHead);scene.append(legend);
  const points=[];
  nodes.forEach((node,index)=>{
   const row=Math.floor(index/columns),offset=index%columns,col=row%2?columns-1-offset:offset;
   node.style.setProperty('--raid-col',String(col+1));node.style.setProperty('--raid-row',String(row+1));
   points.push([(col+.5)*100,row*100+26]);
   const mark=node.querySelector('.stage-icon'),isBoss=bossStages.has(Number(node.dataset.stage));
   if(isBoss){node.dataset.rcRaidBoss='1';node.title='Boss · '+(node.querySelector('strong')?.textContent||node.dataset.stage);}
   if(mark){
    const asset=isBoss?'art_watchtower':'art_gate',src=architecture[asset];
    if(typeof src==='string'&&src.startsWith('data:image/webp;base64,')){
     const img=document.createElement('img');img.className='rc-raid-stage-art';img.src=src;img.alt='';img.draggable=false;img.decoding='async';
     mark.replaceChildren(img);node.dataset.raidArchitecture=asset;node.dataset.raidArchitectureBinding='representative';
    }else if(isBoss)mark.innerHTML=icon('tower','rc-v3-stage-icon');
    const number=document.createElement('span');number.className='rc-raid-stage-no';number.textContent=String(node.dataset.stage).padStart(2,'0');mark.append(number);
    if(isBoss){const bossTag=document.createElement('span');bossTag.className='rc-raid-boss-tag';bossTag.textContent='BOSS';mark.append(bossTag);}
   }
   const chosen=node.classList.contains('chosen'),done=node.classList.contains('done');
   node.setAttribute('aria-current',chosen?'step':'false');
   node.dataset.raidState=chosen?'current':done?'cleared':node.disabled?'locked':'open';
  });
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','rc-raid-route-line');svg.setAttribute('viewBox','0 0 '+columns*100+' '+rows*100);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  const path=(points,cls)=>{if(points.length<2)return;const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('class',cls);line.setAttribute('points',points.map(p=>p.join(',')).join(' '));svg.append(line);};
  path(points,'rc-raid-route-shadow');path(points,'rc-raid-route-track');
  path(points.slice(0,Math.min(points.length,cleared+1)),'rc-raid-route-travelled');stages.prepend(svg);
  // Reparent, never clone, the native dossier and launch control. The
  // reading pane may scroll for long boss/preparation data; the CTA never does.
  const header=document.createElement('header');header.className='rc-raid-dossier-head';
  const eyebrow=panel.querySelector(':scope > .section-label');if(eyebrow)header.append(eyebrow);header.append(heading);
  if(npc){
   const leader=document.createElement('div');leader.className='rc-raid-classic-leader';
   const art=raidClassicPortrait(npc);
   leader.append(raidPortraitNode(npc.name,art,encounter?.boss));
   const copy=document.createElement('div'),name=document.createElement('b');name.textContent=npc.name;
   copy.append(raidBadge(encounter?.boss?'BOSS · THỦ LĨNH':'THỦ LĨNH ĐỊCH',encounter?.boss?'boss':''),name);
   const note=document.createElement('small');note.textContent=art.binding==='native-npc-art'?'Chân dung NPC':art.binding==='catalogue-name'?'Chân dung đối chiếu theo tên':!art.src?'Chưa có chân dung':'Chân dung theo hero ID';
   copy.append(note);leader.append(copy);header.append(leader);
  }
  const body=document.createElement('div');body.className='rc-raid-dossier-body';body.setAttribute('aria-label','Thông tin chuẩn bị xuất chiến, lộ trình chương và chiến thuật');body.tabIndex=0;
  const reward=panel.querySelector(':scope > .reward'),lines=[...panel.querySelectorAll(':scope > .line')],rewardLabel=[...panel.querySelectorAll(':scope > .tiny')].find(n=>n.textContent.includes('Chiến lợi phẩm'));
  if(reward){const section=document.createElement('section');section.className='rc-raid-rewards';if(rewardLabel)section.append(rewardLabel);section.append(reward);body.append(section);}
  if(lines.length){const stats=document.createElement('div');stats.className='rc-raid-stats';stats.append(...lines);body.append(stats);}
  // Preserve all nine native scouting cells. Add only role symbols, not
  // invented troops or counts. Move scouting above lower-priority text.
  if(intel){
   const labels=Object.entries(raidRoleNames);
   for(const cell of intel.querySelectorAll('[data-nl-intel-slot]:not(.empty)')){
    const name=cell.querySelector('b')?.textContent?.trim(),role=labels.find(([,label])=>label===name)?.[0]||'unknown';
    cell.dataset.raidTroop=role;cell.prepend(raidTroopMark(role));
   }
   body.append(intel);
  }
  // CI709/710: the native tactical dossier and multi-NPC chapter route
  // are core content, not optional disclosures. Preserve all original
  // nodes and IDs in the accessible main reading pane.
  const chapter=panel.querySelector(':scope > .nl-chapter-route');if(chapter)body.append(chapter);
  const v2=panel.querySelector(':scope > .nl-v2-intel');if(v2)body.append(v2);
  // Only supplemental preparation and description remain expandable.
  const sameDossier=rcRaidDossierState.stage===selected;
  if(!sameDossier)rcRaidDossierState={stage:selected,expanded:false,scrollTop:0};
  const extras=document.createElement('details');extras.className='rc-raid-extra';
  extras.open=rcRaidDossierState.expanded;
  const summary=document.createElement('summary');summary.textContent='Thông tin chuẩn bị bổ sung';extras.append(summary);
  extras.addEventListener('toggle',()=>{if(extras.isConnected&&rcRaidDossierState.stage===selected)rcRaidDossierState.expanded=extras.open;});
  body.addEventListener('scroll',()=>{if(body.isConnected&&rcRaidDossierState.stage===selected)rcRaidDossierState.scrollTop=body.scrollTop;},{passive:true});
  extras.append(desc);
  for(const child of [...panel.children]){if(child!==launch){
   if(child.matches('[data-nl-preparation],p.tiny'))extras.append(child);
   else body.append(child);
  }}
  body.append(extras);
  const foot=document.createElement('footer');foot.className='rc-raid-launch';foot.append(launch);
  panel.replaceChildren(header,body,foot);
  const cinematic=composeCinematicChapter({layout,scene,stages,panel,nodes,selected,raidSource,architecture,routeHead,routeTitle,routeCount,progress,fill,legend,svg,body,intel,chapter,v2,extras});
  if(!cinematic&&sameDossier&&rcRaidDossierState.scrollTop>0)body.scrollTop=rcRaidDossierState.scrollTop;
  if(cinematic){
   if(changedSelection)layout.dataset.rcF02Effect='select';
   if(advanced){
    layout.dataset.rcF02Effect='advance';
    const won=nodes.find(n=>Number(n.dataset.stage)===newlyCleared[0]);
    const unlocked=nodes.find(n=>Number(n.dataset.stage)===newlyCleared[0]+1&&!n.disabled&&!n.classList.contains('done'));
    if(won)won.dataset.rcF02Event='victory';
    if(unlocked)unlocked.dataset.rcF02Event='unlock';
   }
  }
  if(changedSelection)raidSelectionEffect(nodes.find(n=>n.classList.contains('chosen')));
  if(advanced){
   const finished=nodes.find(n=>Number(n.dataset.stage)===newlyCleared[0]);
   raidAnimate(finished?.querySelector('.stage-icon'),[{transform:'scale(1)',opacity:.8},{transform:'scale(1.16)',opacity:1,offset:.45},{transform:'scale(1)',opacity:1}],420);
   const next=nodes.find(n=>Number(n.dataset.stage)===newlyCleared[0]+1&&!n.disabled&&!n.classList.contains('done'));
   if(next)raidAnimate(next.querySelector('.stage-icon'),[{opacity:.45,transform:'scale(.9)'},{opacity:1,transform:'scale(1)'}],380);
   if(cleared>0&&!cinematic)raidAnimate(fill,[{transform:'scaleX('+previousCleared.size/cleared+')'},{transform:'scaleX(1)'}],350);
  }
 }
 function handleWorldPane(event){
  const node=event.target.closest?.('[data-cl-node]');if(node){worldPane='march';const march=node.closest('.rc-v3-world-atlas')?.querySelector('[data-rc-world-pane="march"]');if(march)march.click();return;}
  const button=event.target.closest?.('[data-rc-world-pane]');if(!button)return;
  const deck=button.closest('.rc-v3-world-command-deck');if(!deck)return;
  const id=button.dataset.rcWorldPane;worldPane=id;
  for(const tab of deck.querySelectorAll('[data-rc-world-pane]'))tab.setAttribute('aria-pressed',tab===button?'true':'false');
  for(const pane of deck.querySelectorAll('[data-rc-world-panel]'))pane.hidden=pane.dataset.rcWorldPanel!==id;
  if(id==='commanders')mountActiveWorldCommander(deck);
 }
 function trialRouteButton(key,label){const b=document.createElement('button');b.type='button';b.className='gold-button nlux-trial-route';b.dataset.nluxTrialRoute=key;b.textContent=label;return b;}
 function trialMetric(label,value){const box=document.createElement('span'),small=document.createElement('small'),b=document.createElement('b');small.textContent=label;b.textContent=String(value);box.append(small,b);return box;}
 function rebuildTowerDesk(root,v){
  const art=root.querySelector('.tower-art'),iconNode=art?.querySelector('.tower-icon'),reward=root.children[1];if(!art||!iconNode||!reward||!v)return false;
  root.dataset.nluxRebuild='tower-r2';
  const source=window.__NL_PREMIUM_SCENES__?.towerBackground||window.__NL_PREMIUM_SCENES__?.battle;if(source)art.style.setProperty('--rc-v3-tower-art','url("'+source+'")');
  const completed=Math.min(v.nativeFloors,v.completed),next=Math.min(v.nativeFloors,completed+1);
  const monument=document.createElement('section');monument.className='nlux-tower-monument';
  const k=document.createElement('small');k.textContent=completed===v.nativeFloors?'TUYẾN GỐC HOÀN TẤT':'TẦNG KẾ TIẾP';
  const num=document.createElement('strong');num.textContent=completed===v.nativeFloors?String(v.nativeFloors)+'/'+v.nativeFloors:String(next).padStart(2,'0');
  const mark=document.createElement('div');mark.className='nlux-tower-mark';mark.innerHTML=icon('tower');const progress=document.createElement('p');progress.textContent=completed+'/'+v.nativeFloors+' tầng gốc đã vượt';
  monument.append(mark,k,num,progress);iconNode.replaceChildren(monument);iconNode.removeAttribute('aria-hidden');
  const track=document.createElement('div');track.className='rc-v3-tower-track nlux-tower-track';track.setAttribute('aria-label','Tiến độ tầng gốc');
  for(let hi=v.nativeFloors;hi>0;hi-=5){
   const lo=Math.max(1,hi-4),band=document.createElement('section');band.className='nlux-tower-band';
   const label=document.createElement('header');label.textContent='TẦNG '+lo+'–'+hi;const row=document.createElement('div');
   for(let n=hi;n>=lo;n--){
    const cell=document.createElement('span');cell.className='rc-v3-tower-floor'+(n<=completed?' is-cleared':'')+(n===completed+1?' is-next':'')+(n%5===0?' is-milestone':'');cell.dataset.towerFloor=String(n);cell.textContent=String(n).padStart(2,'0');cell.title='Tầng '+n+' · '+(n<=completed?'Đã vượt':n===completed+1?'Kế tiếp':'Chưa vượt');row.append(cell);
   }band.append(label,row);track.append(band);
  }
  art.append(track);
  const overview=document.createElement('section');overview.className='nlux-trial-overview';
  overview.append(trialMetric('TOÀN TUYẾN',v.completed+'/'+v.maxFloor),trialMetric('LƯỢT CÒN LẠI',v.towerTries+'/3'),trialMetric('TƯỚNG HỒN',v.soul));
  const extension=document.createElement('section');extension.className='nlux-trial-extension';
  const title=document.createElement('h4');title.textContent='Tầng '+(v.nativeFloors+1)+'–'+v.maxFloor;
  const copy=document.createElement('p');copy.textContent=v.completed<v.nativeFloors?'Mở sau tầng '+v.nativeFloors+'.':'Đã mở';
  extension.append(title,copy,trialRouteButton('tower-extension','Xem tuyến mở rộng ›'));
  reward.prepend(overview);reward.append(extension);root.dataset.rcTowerComposed='1';root.dataset.rcComponent='trial-tower';return true;
 }
 function rebuildArenaDesk(root,v){
  const emblem=root.querySelector('.arena-emblem'),right=root.children[1],brief=window.__NL_BATTLE_DEPLOYMENT_BRIEF__?.();if(!emblem||!right||!brief||!v)return false;
  root.dataset.nluxRebuild='arena-r2';
  const scene=window.__NL_PREMIUM_SCENES__?.arenaBackground||window.__NL_PREMIUM_SCENES__?.battle;if(scene)emblem.style.setProperty('--rc-v3-arena-art','url("'+scene+'")');
  const active=brief.slots.filter(Boolean),ready=active.filter(x=>x.ready).length,showcase=document.createElement('section');showcase.className='nlux-arena-squad';
  const head=document.createElement('header');const name=document.createElement('h3');name.textContent='Đội hình lôi đài';const status=document.createElement('span');status.textContent=ready+'/'+active.length+' sẵn sàng · '+(brief.formation||'Trận pháp hiện tại');head.append(name,status);
  const cards=document.createElement('div');cards.className='nlux-arena-cards';
  for(let i=0;i<5;i++){
   const u=active[i],card=document.createElement('article');card.className='nlux-arena-hero';card.dataset.ready=String(!!u?.ready);
   if(u){const src=window.__NL_HERO_PORTRAIT__?.(u.id);if(src){const img=document.createElement('img');img.src=src;img.alt='';img.dataset.heroId=u.id;card.append(img);}
    const b=document.createElement('b');b.textContent=u.name;const small=document.createElement('small');small.textContent=u.troop+' · '+Number(u.troops||0).toLocaleString('vi-VN')+' quân';card.append(b,small);
   }else{const empty=document.createElement('span');empty.textContent='Vị trí dự bị';card.append(empty);}
   cards.append(card);
  }
  const foot=document.createElement('footer');foot.append(trialRouteButton('formation','Chỉnh đội hình ›'));showcase.append(head,cards,foot);emblem.replaceChildren(showcase);emblem.removeAttribute('role');emblem.setAttribute('aria-label','Đội hình hiện tại');
  const summary=document.createElement('section');summary.className='nlux-trial-overview';summary.append(trialMetric('THẮNG NPC',v.arenaWins),trialMetric('ĐIỂM ĐỔI TƯỚNG',v.arenaCredits));
  const exchange=document.createElement('section');exchange.className='nlux-trial-extension';const title=document.createElement('h4');title.textContent='Đổi võ tướng';const desc=document.createElement('p');desc.textContent='Không trừ điểm xếp hạng.';exchange.append(title,desc,trialRouteButton('arena-exchange','Mở danh mục đổi tướng ›'));
  right.prepend(summary);right.append(exchange);root.dataset.rcArenaComposed='1';root.dataset.rcComponent='offline-arena';return true;
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-nlux-trial-route]');if(!b||b.disabled)return;
  const key=b.dataset.nluxTrialRoute;
  if(key==='formation'){guideRoute('formation','.formation-board');return;}
  const routes={'tower-extension':['tower','[data-nlc-panel="tower"]'],'tower-main':['tower','.grid-2[data-rc-screen="tower"]'],'arena-exchange':['arena','[data-nlc-panel="mobile-arena-exchange"]'],'arena-main':['arena','.grid-2[data-rc-screen="arena"]']};
  const r=routes[key];if(r)window.__NL_PLAYER_GUIDE_REVEAL__?.(r[0],r[1]);
 });
 function decorateTowerArena(){
  const desktop=matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches,v=window.__NL_TRIAL_HUB_VIEW__?.();
  if(desktop&&['tower','arena'].includes(app.dataset.nlScreen)){
   const screen=app.dataset.nlScreen,root=document.querySelector('#view .grid-2[data-rc-screen="'+screen+'"]');
   if(root&&!root.dataset.nluxRebuild){if(screen==='tower')rebuildTowerDesk(root,v);else rebuildArenaDesk(root,v);}
   const extra=document.querySelector('#view [data-nlc-panel="'+(screen==='tower'?'tower':'mobile-arena-exchange')+'"]');
   if(extra&&!extra.querySelector('[data-nlux-trial-route]'))extra.prepend(trialRouteButton(screen+'-main',screen==='tower'?'‹ Tuyến gốc':'‹ Lôi đài'));
   if(root?.dataset.nluxRebuild)return;
  }
  if(app.dataset.nlScreen==='tower'){
   const root=document.querySelector('#view .grid-2[data-rc-screen="tower"]');
   if(root&&!root.dataset.rcTowerComposed){
    const art=root.querySelector('.tower-art'),iconNode=art?.querySelector('.tower-icon'),source=window.__NL_PREMIUM_SCENES__?.towerBackground||window.__NL_PREMIUM_SCENES__?.battle;
    if(art&&iconNode){
     const clearedMatch=document.querySelector('#nl-screen-toolbar')?.textContent?.match(/(\d+)\s*\/\s*20/)||document.querySelector('#view .head .pill')?.textContent?.match(/(\d+)\s*\/\s*20/),cleared=Math.max(0,Math.min(20,Number(clearedMatch?.[1]||0)));
     const seal=document.createElement('span');seal.className='rc-v3-tower-seal';seal.innerHTML=icon('tower');iconNode.replaceChildren(seal);iconNode.setAttribute('aria-hidden','true');
     if(source)art.style.setProperty('--rc-v3-tower-art','url("'+source+'")');
     const track=document.createElement('div');track.className='rc-v3-tower-track';track.setAttribute('role','img');track.setAttribute('aria-label','Tiến trình tháp: '+cleared+' trên 20 tầng hoàn thành');
     for(let floor=1;floor<=20;floor++){const mark=document.createElement('span');mark.className='rc-v3-tower-floor'+(floor<=cleared?' is-cleared':'')+(floor===cleared+1?' is-next':'')+(floor%5===0?' is-milestone':'');mark.textContent=String(floor).padStart(2,'0');mark.dataset.towerFloor=String(floor);track.append(mark);}
     art.append(track);
     const rewardPanel=root.children[1],stats=rewardPanel?.querySelector('.small-data');
     if(stats&&!rewardPanel.querySelector('.rc-v3-tower-milestones')){const milestones=document.createElement('div');milestones.className='rc-v3-tower-milestones';for(const floor of [5,10,15,20]){const tile=document.createElement('div');tile.className='rc-v3-tower-milestone'+(cleared>=floor?' is-earned':'');tile.innerHTML='<small>TẦNG '+floor+'</small><b>Trang bị hiếm</b>';milestones.append(tile);}stats.after(milestones);}
     root.dataset.rcTowerComposed='1';root.dataset.rcComponent='trial-tower';
    }
   }
  }
  if(app.dataset.nlScreen==='arena'){
   const root=document.querySelector('#view .grid-2[data-rc-screen="arena"]'),emblem=root?.querySelector('.arena-emblem');
   if(root&&emblem&&!root.dataset.rcArenaComposed){const scene=window.__NL_PREMIUM_SCENES__?.arenaBackground||window.__NL_PREMIUM_SCENES__?.battle;if(scene)emblem.style.setProperty('--rc-v3-arena-art','url("'+scene+'")');emblem.replaceChildren(Object.assign(document.createElement('span'),{className:'rc-v3-arena-seal',innerHTML:icon('battle')}));emblem.setAttribute('role','img');emblem.setAttribute('aria-label','Huy hiệu Lôi Đài');root.dataset.rcArenaComposed='1';root.dataset.rcComponent='offline-arena';}
  }
 }
 function decorateWorldLegacy(){
  if(app.dataset.nlScreen!=='world')return;
  composeWorldMap();
  const panel=[...document.querySelectorAll('#view .cl-old-patrol')].find(x=>x.getClientRects().length);if(!panel||panel.dataset.rcPatrolComposed)return;
  panel.dataset.rcPatrolComposed='1';panel.classList.add('rc-v3-world-patrol');panel.dataset.rcComponent='legacy-world-activity';if(panel.tagName==='DETAILS')panel.open=true;
  const scene=window.__NL_PREMIUM_SCENES__?.world;if(scene)panel.style.setProperty('--rc-world-scene','url("'+scene+'")');
  const title=document.createElement('h2');title.innerHTML=icon('world')+'<span>Tuần tra tài nguyên vùng cũ</span>';
  const copy=document.createElement('p');copy.textContent='Mở bản đồ cương vực để điều quân và quản lý các cứ điểm hiện tại.';
  const action=document.createElement('button');action.type='button';action.className='gold-button';action.dataset.rcWorldOpenMap='1';action.textContent='Mở bản đồ cương vực';
  panel.prepend(title,copy,action);
 }
 // Group E presentation: actual native slots, selected plan and battle controls.
 function eNativeControlHint(node,copy){
  if(!node||!copy)return;
  if(!node.title)node.title=copy;
  if(!node.getAttribute('aria-label'))node.setAttribute('aria-label',node.textContent.trim()||copy);
 }
 function eRoyalAssets(node){
  if(!node||node.dataset.eRoyalAssets==='1')return;
  const style=getComputedStyle(app);
  for(const key of ['--rc-v3-corner','--rc-b03-nameplate','--rc-b03-action','--rc-b03-plate-normal','--rc-b03-plate-hover','--rc-b03-plate-pressed','--rc-b03-plate-disabled']){
   const value=style.getPropertyValue(key).trim();if(value)node.style.setProperty(key,value);
  }
  node.dataset.eRoyalAssets='1';
 }
 function polishGroupF(){
  const screen=app.dataset.nlScreen,view=document.getElementById('view');
  if(!view||!['campaign','world','tower','arena'].includes(screen))return;
  view.dataset.fGroupPresentation=screen;
  if(screen==='campaign'){
   for(const node of view.querySelectorAll('[data-stage]'))eNativeControlHint(node,node.innerText.trim()||('Ải '+node.dataset.stage));
   for(const node of view.querySelectorAll('[data-nlc-action="npc"],[data-nlc-action="npc-repeat"],button[data-battle]')){
    eNativeControlHint(node,node.innerText.trim());node.classList.add('rc-f-native-action');
   }
  }
  if(screen==='world')for(const node of view.querySelectorAll('.cl-map [data-cl-node]'))eNativeControlHint(node,node.innerText.trim());
  if(screen==='tower'||screen==='arena'){
   const root=view.querySelector('.grid-2[data-rc-screen="'+screen+'"]');
   for(const node of root?.querySelectorAll('button[data-battle],button[data-tower],button[data-arena],button[data-nlux-trial-route]')||[]){
    eNativeControlHint(node,node.innerText.trim());node.classList.add('rc-f-native-action');
   }
  }
 }
 function polishGroupE(){
  const root=document.querySelector('#view .nl-command-deployment[data-e01-premium]');
  if(!root)return;
  root.dataset.eGroupPresentation='1';
  for(const slot of root.querySelectorAll('.nl-deploy-grid [data-slot]')){
   const name=slot.querySelector('.nl-deploy-name')?.textContent?.trim();
   if(!slot.title)slot.title=name||('Vị trí '+(Number(slot.dataset.slot)+1)+' · Chọn võ tướng');
  }
  for(const [selector,copy] of [['[data-war-plans]','Xem trận pháp và hiệu lực trước khi áp dụng'],['[data-bux-arrange]','Sắp xếp đội hình theo trận pháp hiện tại'],['[data-bux-remove]','Đưa võ tướng đang chọn về dự bị']])eNativeControlHint(root.querySelector(selector),copy);
  // Move technical provenance into a disclosure, retaining its exact native text.
  for(const note of root.querySelectorAll('.e01-provenance')){
   if(note.closest('details')||note.querySelector('button,input,select,a'))continue;
   const detail=document.createElement('details');detail.className='rc-e-source';
   const summary=document.createElement('summary');summary.textContent='Nguồn trận pháp';
   note.before(detail);detail.append(summary,note);
  }
 }
 function polishEPlan(){
  const dialog=document.querySelector('.war-plan-dialog[open]');if(!dialog)return;
  eRoyalAssets(dialog);
  dialog.dataset.eGroupPresentation='1';
  eNativeControlHint(dialog.querySelector('[data-war-apply-plan]'),'Áp dụng trận pháp đang xem; không tự di chuyển võ tướng');
  for(const b of dialog.querySelectorAll('[data-war-plan-id]'))eNativeControlHint(b,b.textContent.trim());
 }
 function polishEResult(){
  const result=document.querySelector('#battle-result[data-e04-settled="true"]');
  if(!result)return;
  eRoyalAssets(result);result.dataset.eGroupPresentation='1';
  eNativeControlHint(result.querySelector('[data-replay-last]'),'Phát lại chiến báo đã ghi; không nhận thưởng lần nữa');
 }
 document.addEventListener('click',ev=>{
  if(ev.target.closest?.('[data-war-plans],[data-war-plan-id]'))requestAnimationFrame(polishEPlan);
 });
 function battleLayout(){
  polishEResult();
  const root=document.querySelector('#battle-mount .battle-window');if(!root)return;
  eRoyalAssets(root);root.dataset.eGroupPresentation='1';
  for(const b of root.querySelectorAll('[data-speed]'))eNativeControlHint(b,'Tốc độ phát trận ×'+b.dataset.speed);
  for(const [selector,copy] of [['[data-replay-toggle]','Phát hoặc tạm dừng chiến báo'],['[data-replay-step]','Tiến một bước chiến báo'],['[data-replay-reset]','Về đầu chiến báo'],['[data-end-battle]','Đóng giao diện trận đánh']])eNativeControlHint(root.querySelector(selector),copy);
  const seek=root.querySelector('#replay-slider');if(seek&&!seek.getAttribute('aria-label'))seek.setAttribute('aria-label','Vị trí trong chiến báo đã ghi');
  root.classList.add('rc-v3-battle');root.dataset.rcComponent='live-battle';
  const pieces=[['.battle-head','rc-v3-battle-command'],['.battle-canvas-wrap','rc-v3-battlefield'],['.battle-footer','rc-v3-battle-log'],['.battle-tools','rc-v3-battle-controls']];
  for(const [selector,cls] of pieces){const node=root.querySelector(selector);if(node)node.classList.add(cls);}
  root.querySelectorAll('.battle-tools button').forEach(b=>b.dataset.rcComponent='battle-control');
  root.querySelectorAll('.nl-battle-hero-tile').forEach(b=>b.dataset.rcComponent='battle-commander');
  const canvas=root.querySelector('.battle-canvas-wrap canvas');if(canvas){canvas.dataset.rcComponent='native-p2-battle-canvas';canvas.setAttribute('aria-label','Chiến trường Native P2 đang diễn ra');}
  // Animate the command header only once per real native campaign battle.
  // The battlefield and hitboxes are never covered or delayed.
  const command=root.querySelector('.battle-head');
  if(command&&window.__NL_RAID_PRESENTATION__?.takeCampaignEntry()){
   raidAnimate(command,[{opacity:.8,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],200);
  }
 }
 function install(){
  mountSprite();promotePresentationStyle();foundation();
  if(typeof window.renderBattleShell==='function'&&!window.renderBattleShell.__rcV3){const prior=window.renderBattleShell;const next=function(){const result=prior.apply(this,arguments);requestAnimationFrame(battleLayout);return result;};next.__rcV3=true;window.renderBattleShell=next;}
  const toolbar=document.getElementById('nl-screen-toolbar');
  if(toolbar){const title=toolbar.querySelector('#nl-screen-title');if(title)title.dataset.rcComponent='screen-title-text';}
  composeMountedCity();battleLayout();
 }
 /* G01/G03/G05/G06 only: player-facing copy and presentation. Native controls remain intact. */
 // Group G keeps all native actions and data owners, including destructive confirmations.
 function polishGroupG(){
  const view=document.getElementById('view'),screen=app.dataset.nlScreen;
  if(!view)return;
  const active=['tech','nation','quests','replays','journal','settings'].includes(screen);
  if(active){
   view.dataset.gGroupPresentation=screen;
   for(const b of view.querySelectorAll('button')){
    const label=b.textContent.trim();if(!label)continue;
    eNativeControlHint(b,label);
    if(b.matches('[data-research],[data-claim],[data-replay],[data-replay-id],.gold-button,.rc-primary'))b.classList.add('rc-g-native-action');
   }
   if(screen==='tech'){
    for(const node of view.querySelectorAll('[data-rc-tech-node]'))eNativeControlHint(node,node.textContent.trim());
   }
   if(screen==='settings'){
    for(const input of view.querySelectorAll('[data-nl-audio-settings] input')){
     const label=input.closest('label')?.querySelector('b')?.textContent?.trim();
     if(label&&!input.getAttribute('aria-label'))input.setAttribute('aria-label',label);
    }
   }
   if(screen==='journal'){
    for(const b of view.querySelectorAll('button')){
     const label=b.textContent.trim();
     if(/^(Xuất dữ liệu|Nhập dữ liệu)$/.test(label))eNativeControlHint(b,label==='Xuất dữ liệu'?'Sao lưu Save v5 (JSON)':'Khôi phục từ tệp JSON; xem cảnh báo thay thế');
    }
   }
  }else delete view.dataset.gGroupPresentation;
  const menu=document.getElementById('rc-global-menu');
  if(menu){menu.dataset.gGroupPresentation='menu';for(const b of menu.querySelectorAll('.nav[data-tab]'))eNativeControlHint(b,b.textContent.trim());}
 }
 function polishGFinal(){
  const view=document.getElementById('view'),screen=app.dataset.nlScreen;
  if(!view)return;
  const replaceText=(root,pattern,replacement)=>{
   if(!root)return;
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   for(let node=walker.nextNode();node;node=walker.nextNode()){
    const next=node.nodeValue.replace(pattern,replacement);
    if(next!==node.nodeValue)node.nodeValue=next;
   }
  };
  if(screen==='tech'){
   const tech=view.querySelector('[data-rc-tech-root]');
   if(tech){
    replaceText(tech,/Chiến công là mức phí mô phỏng của dự án\./g,'Cần đủ Chiến công để nghiên cứu.');
    replaceText(tech,/Tiến trình từng ngành lưu theo Save v5\./g,'Tiến trình từng ngành được lưu tự động.');
   }
  }
  if(screen==='quests'){
   for(const cost of view.querySelectorAll('.rc-v3-quest-task .cost'))replaceText(cost,/Sắt\s*\(nguyên liệu cũ\)/gi,'Sắt');
  }
  // Match the existing backup guidance, not a global screen or item-name rewrite.
  const journal=[...view.querySelectorAll('p')].find(p=>p.textContent.includes('Heoofgaia')&&p.textContent.includes('JSON'));
  if(journal){
   journal.textContent='Xuất dữ liệu để sao lưu tiến độ dưới dạng tệp JSON. Dùng Nhập dữ liệu để khôi phục bản sao lưu. Hãy sao lưu tiến độ hiện tại trước khi thay thế.';
  }
  if(journal||[...view.querySelectorAll('p')].some(p=>p.textContent.startsWith('Xuất dữ liệu để sao lưu tiến độ dưới dạng tệp JSON.'))){
   const exportButton=[...view.querySelectorAll('button')].find(b=>b.textContent.trim()==='Xuất dữ liệu');
   if(exportButton)exportButton.style.setProperty('margin-inline-end','8px','important');
  }
  if(screen==='settings'){
   const audio=view.querySelector('[data-nl-audio-settings]');
   if(audio){
    replaceText(audio.querySelector('.rc-audio-source'),/0 âm thanh trong thư viện offline/g,'Âm thanh tổng hợp trên thiết bị');
    const master=audio.querySelector('[data-nlaudio-mute]')?.closest('label');
    if(master){
     replaceText(master.querySelector('b'),/^Âm thanh hiệu ứng$/,'Âm thanh tổng');
     replaceText(master.querySelector('small'),/^Tiếng thao tác, kỹ năng và trận chiến$/,'Bật hoặc tắt toàn bộ âm thanh');
    }
   }
  }
 }
 function installGFinalStyle(){
  if(document.getElementById('nl-g-final-polish-style'))return;
  const style=document.createElement('style');style.id='nl-g-final-polish-style';
  style.textContent=
   '#app.nl-rc-v3[data-nl-screen="tech"] #view .rc-tech-advisor img{mask-image:linear-gradient(to right,#000 0%,#000 66%,transparent 100%);-webkit-mask-image:linear-gradient(to right,#000 0%,#000 66%,transparent 100%)}'+
   '@media(min-width:1000px){#app.nl-rc-v3[data-nl-screen="quests"] #nl-screen-toolbar .nl-screen-ctrl{right:60px!important}#app.nl-rc-v3[data-nl-screen="quests"] #nl-screen-toolbar #nl-screen-select{width:205px!important;max-width:205px!important;min-width:205px!important;flex:0 0 205px!important}}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row{grid-template-columns:minmax(0,1fr) 36px 48px!important}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row:after{grid-column:2;grid-row:1;content:"TẮT";color:#cfb4a4;font:600 10px/1.1 "Be Vietnam Pro",sans-serif;text-align:center;pointer-events:none}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row:has(input[data-nlaudio-mute]:not(:checked)):after,#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row:has(input[data-nlaudio-music]:checked):after{content:"BẬT";color:#f1d18a}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input{grid-column:3;grid-row:1;appearance:none!important;width:44px!important;height:25px!important;padding:0!important;border-radius:14px!important;background:#2c2029!important}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input:before{display:block!important;transform:none!important}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input[data-nlaudio-mute]:not(:checked),#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input[data-nlaudio-music]:checked{border-color:#e7c77e!important;background:#84334f!important}'+
   '#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input[data-nlaudio-mute]:not(:checked):before,#app.nl-rc-v3[data-nl-screen="settings"] #view .rc-audio-switch-row input[data-nlaudio-music]:checked:before{transform:translateX(18px)!important}';
  document.head.append(style);
 }
 /* Player guide is presentation-only. The native Save and receipt owners determine each step. */
 let playerGuide=null,guideDismissed=false,guideKey='',guideTarget=null;
 const guideBuildings=['palace','market','farm','mine'];
 function playerGuideStep(){return window.__NL_PLAYER_GUIDE_STATE__?.().activeMission||'';}
 const guideVisible=e=>!!(e?.isConnected&&!e.closest('.nl-pane-hidden,[hidden]')&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
 const guideFind=selector=>[...document.querySelectorAll(selector)].find(guideVisible);
 function guideReveal(screen,selector,callback){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   window.__NL_PLAYER_GUIDE_REVEAL__?.(screen,selector);
   requestAnimationFrame(()=>{if(callback)callback();});
  }));
 }
 function guideRoute(screen,selector){
  window.__NL_PLAYER_GUIDE_ROUTE__?.(screen);
  if(selector)guideReveal(screen,selector);
 }
 function playerGuideNavigate(id){
  const state=window.__NL_PLAYER_GUIDE_STATE__?.();if(!state||state.battle)return;
  const mission=state.missions.find(m=>m.id===id),route=mission?.route||id;
  if(route==='roadmap'){guideRoute('quests','[data-nl-guide-roadmap]');return;}
  if(route==='recruit'){window.__NL_PLAYER_GUIDE_HERO__?.('recruit');return;}
  if(route==='training'){window.__NL_PLAYER_GUIDE_HERO__?.('training');return;}
  if(route.startsWith('hero:')){
   const kind=route.slice(5);
   if(kind==='recruit'){window.__NL_PLAYER_GUIDE_HERO__?.('tavern');return;}
   window.__NL_PLAYER_GUIDE_HERO__?.(kind,mission?.heroId);return;
  }
  if(route.startsWith('build:')){
   const b=route.slice(6);if(window.__NL_PLAYER_GUIDE_CITY__?.(b))guideReveal('city','[data-nl-city-detail="'+b+'"]');
   return;
  }
  const building=route.startsWith('legacy:')?route.slice(7):guideBuildings.includes(route)?route:'';
  if(building){
   guideRoute('city');
   guideReveal('city','.city-visual',()=>{
    const target=guideFind('#view .city-visual [data-focus-building="'+building+'"]');
    if(target)target.click();
    else if(building==='barracks')guideRoute('barracks','[data-upgrade="barracks"]');
    else if(building==='academy')guideRoute('tech','[data-research]');
    else if(building==='tavern')guideRoute('heroes','.nlh-root');
    if(building==='barracks')guideReveal('barracks','[data-upgrade="barracks"]');
   });return;
  }
  if(route==='campaign'){
   guideRoute('campaign');
   guideReveal('campaign','[data-nlc-panel="campaign"]',()=>{
    const next=guideFind('[data-nlc-action="next-objective"]:not([disabled])');if(next)next.click();
   });return;
  }
  if(route==='barracks'){
   guideRoute('barracks');
   guideReveal('barracks','[data-nlc-panel="mobile-troops"]',()=>{
    const select=guideFind('#view [data-nlc-panel="mobile-troops"] [data-nlc-hero]');
    if(mission?.heroId&&select&&Array.from(select.options).some(o=>o.value===mission.heroId)&&select.value!==mission.heroId){select.value=mission.heroId;select.dispatchEvent(new Event('change',{bubbles:true}));}
   });return;
  }
  if(route==='equipment'){guideRoute('equipment','[data-nl-item-bridge]');return;}
  if(route==='tech'){guideRoute('tech',mission?.selector||'[data-research]');return;}
  if(route==='quests-native'){guideRoute('quests',mission?.selector||'[data-claim]');return;}
  if(['formation','nation','city','quests','tower','arena','world','heroes','journal'].includes(route))guideRoute(route);
 }
 document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-nl-guide-open]');if(b&&!b.disabled)playerGuideNavigate(b.dataset.nlGuideOpen);});
 function updateClassicCityReadout(p){
  cityUXRefreshResources();refreshAdaptiveCity();
  const city=document.querySelector('#view .rc-v3-city');if(!city)return;
  const rates=window.__NL_CLASSIC_PRODUCTION_QUOTE__?.();
  if(rates){for(const line of city.querySelectorAll('.line')){
   const label=line.querySelector(':scope > span'),amount=line.querySelector(':scope > b.stat');if(!label||!amount)continue;
   const entries=[[/^Sản lượng bạc|^Bạc từ Chợ/i,'Bạc từ Chợ / 10 giây',rates.market],[/^Sản lượng lương|^Lương từ Nông Trại/i,'Lương từ Nông Trại / 10 giây',rates.grain],[/^Sản lượng sắt|^Bạc từ Mỏ/i,'Bạc từ Mỏ / 10 giây',rates.mine]];
   const row=entries.find(x=>x[0].test(label.textContent.trim()));if(!row)continue;
   if(label.textContent!==row[1])label.textContent=row[1];const value='+'+Number(row[2]).toLocaleString('vi-VN');if(amount.textContent!==value)amount.textContent=value;
  }}
  if(p)for(const box of city.querySelectorAll('.small-data .box')){
   const label=box.querySelector('span'),value=box.querySelector('b');if(label&&value&&/^(Chinh phạt|NPC đã thắng)$/.test(label.textContent.trim())){
    if(label.textContent!=='NPC đã thắng')label.textContent='NPC đã thắng';const count=Number(p.mobileClears).toLocaleString('vi-VN');if(value.textContent!==count)value.textContent=count;
   }
  }
 }
 function syncPlayerGuide(){
  const state=window.__NL_PLAYER_GUIDE_STATE__?.();if(!state)return;
  updateClassicCityReadout(state);
  const step=state.activeMission||'',city=app.dataset.nlScreen==='city',command=city?(['map','context'].includes(app.dataset.nluxCityMode)?document.querySelector('#view [data-nlux-rebuild="city-r3"] .rc-v3-city-command')||guideFind('#view .rc-v3-city-command'):guideFind('#view .rc-v3-city-command')):null;
  if(!playerGuide){
   playerGuide=document.createElement('section');playerGuide.id='nl-player-guide';playerGuide.setAttribute('aria-label','Hướng dẫn tân thủ');
   playerGuide.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-nl-guide]');if(!b)return;const a=b.dataset.nlGuide;
    if(a==='dismiss'){guideDismissed=true;syncPlayerGuide();return;}
    if(a==='reopen'){guideDismissed=false;syncPlayerGuide();return;}
    const current=playerGuideStep();if(a===current||['roadmap','campaign','barracks'].includes(a))playerGuideNavigate(a);
   });app.append(playerGuide);
  }
  const active=!!step&&!guideDismissed&&!state.battle;
  const adaptive=command?.closest('[data-nlux-rebuild="city-r3"]');
  const objectives=(adaptive||command)?.querySelector('.rc-v3-city-objectives');
  let target=null;
  if(active&&!city){
   if(step==='recruit')target=guideFind('.rc-b04-shade [data-nl-unified-recruit-id="zhao"]:not([disabled])')||guideFind('[data-nl-unified-recruit-id="zhao"]:not([disabled])');
   if(step==='formation'&&app.dataset.nlScreen==='formation'){
    const empty=state.slots.findIndex(x=>!x);
    target=state.selectedHero==='zhao'&&empty>=0?guideFind('#view [data-slot="'+empty+'"]'):guideFind('#view [data-choose-hero="zhao"]');
   }
   if((step==='campaign'||step==='campaign-next')&&app.dataset.nlScreen==='campaign')target=guideFind('#view [data-nlc-panel="campaign"] [data-nlc-action="npc"]:not([disabled])');
   if(step==='supply'&&app.dataset.nlScreen==='barracks')target=guideFind('[data-nlc-action="claim-militia"]:not([disabled])')||guideFind('.nl-a02-enlist-open:not([disabled])');
   if(step==='garrison'&&app.dataset.nlScreen==='barracks')target=guideFind('#view [data-nlc-panel="mobile-troops"] [data-nlc-action="prepare-garrison"]:not([disabled])');
   if(step==='equip'&&app.dataset.nlScreen==='equipment')target=guideFind('[data-nl-item-bridge] [data-nli-action="equip"]:not([disabled])');
   if(step==='reinforce'&&app.dataset.nlScreen==='equipment')target=guideFind('[data-nl-item-bridge] [data-nli-action="reinforce"]:not([disabled])');
   if(step==='research'&&app.dataset.nlScreen==='tech')target=guideFind('#view [data-research]:not([disabled])');
   if(step==='training')target=guideFind('#view .nlh-root[data-premium-system="training"] [data-nlh-action="trainBatch"][data-nlh-count="1"]:not([disabled])');
  }
  if(guideTarget!==target){guideTarget?.removeAttribute('data-nl-guide-target');guideTarget=target;target?.setAttribute('data-nl-guide-target','1');}
  const popup=guideFind('[data-rc-recruit-success-close], [data-rc-tavern-close]');
  const cityAtlas=city&&app.dataset.nluxCityMode==='atlas',compactCity=!!adaptive&&['map','context'].includes(app.dataset.nluxCityMode);
  const visible=!state.battle&&!popup&&!cityAtlas&&(active?!target:city&&(guideDismissed||!step));
  playerGuide.hidden=!visible;
  // Never overlay the playable canvas. Keep full instructions in the city rail,
  // use existing desktop title-ribbon space elsewhere, and reserve a normal-flow
  // compact row when the ribbon is hidden or the viewport is narrow.
  const view=document.getElementById('view'),main=view?.parentElement;
  const toolbar=document.getElementById('nl-screen-toolbar');
  const cityHost=visible?(adaptive?.querySelector('.nlux-city-guide-host')||command):null;
  const ribbon=visible&&!city&&!cityHost&&innerWidth>=1000&&guideVisible(toolbar)&&toolbar.querySelector('.nl-screen-ctrl')?toolbar:null;
  const host=cityHost||ribbon||main||app;
  const suppressObjectives=!!cityHost&&!!objectives&&active;
  for(const n of document.querySelectorAll('[data-nl-guide-suppressed]'))if(n!==objectives||!suppressObjectives)n.removeAttribute('data-nl-guide-suppressed');
  if(suppressObjectives)objectives.setAttribute('data-nl-guide-suppressed','1');
  toolbar?.classList.toggle('nl-guide-host',!!ribbon);
  playerGuide.classList.toggle('nl-player-guide-city',!!cityHost);
  playerGuide.classList.toggle('nl-player-guide-ribbon',!!ribbon);
  playerGuide.classList.toggle('nl-player-guide-inline',!cityHost&&!ribbon);
  if(playerGuide.parentNode!==host){if(host===main&&view)main.insertBefore(playerGuide,view);else host.append(playerGuide);}
  playerGuide.dataset.step=step;
  const mission=state.missions.find(m=>m.id===step),done=state.missions.filter(m=>m.done||m.surpassed).length;
  playerGuide.title=mission?mission.title+': '+mission.desc:'Lộ trình phát triển';
  playerGuide.classList.toggle('nlux-guide-compact',compactCity);
  const key=(guideDismissed?'closed':step||'done')+'|'+done+'|'+(mission?.title||'')+'|'+(mission?.desc||'')+'|'+(compactCity?'compact':'normal');
  if(key!==guideKey){guideKey=key;
   if(guideDismissed)playerGuide.innerHTML='<button type="button" data-nl-guide="reopen">Hướng dẫn tân thủ</button>';
   else if(mission){const no=mission.group==='intro'?(state.missions.filter(m=>m.group==='intro').indexOf(mission)+1)+'/9':({main:'CƯỜNG QUÂN',city:'KIẾN THÀNH',continuous:'CHINH PHẠT','optional-city':'MỞ RỘNG','optional-tech':'KHOA KỸ','optional-hero':'VÕ TƯỚNG'}[mission.group]||'CHÍNH TUYẾN');playerGuide.innerHTML='<header><span>NHIỆM VỤ · '+no+'</span><button type="button" data-nl-guide="dismiss" aria-label="Ẩn hướng dẫn">×</button></header><h3>'+String(mission.title).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</h3><p>'+String(mission.desc).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</p><footer><button type="button" data-nl-guide="'+step+'">'+mission.cta+' →</button>'+(step==='training'||step==='formation'||step==='campaign'?'<button type="button" data-nl-guide="barracks">Bổ sung quân</button>':'')+'<button type="button" data-nl-guide="roadmap">Lộ trình</button></footer>';}
   else playerGuide.innerHTML='<footer><button type="button" data-nl-guide="roadmap">Lộ trình phát triển</button><button type="button" data-nl-guide="campaign">Chinh phạt tiếp</button></footer>';
   if(compactCity&&mission&&!guideDismissed){
    const description=playerGuide.querySelector(':scope>p');
    if(description){const disclosure=document.createElement('details');disclosure.className='nlux-guide-explain';const summary=document.createElement('summary');summary.textContent='Chi tiết';description.before(disclosure);disclosure.append(summary,description);}
   }
  }
 }
 function installPlayerGuideStyle(){
  const style=document.createElement('style');style.id='nl-player-guide-style';style.textContent="\n  #app [data-nl-guide-suppressed=\"1\"]{display:none!important}\n  #nl-player-guide[hidden]{display:none!important}\n  #nl-player-guide{box-sizing:border-box;position:fixed;right:18px;bottom:86px;z-index:45;width:min(310px,calc(100vw - 36px));padding:11px 13px;border:1px solid #c6a66a;border-radius:7px;background:linear-gradient(135deg,#39212b,#211720);color:#f6e6c8;box-shadow:0 5px 18px #100b10aa;font:13px/1.4 \"Be Vietnam Pro\",sans-serif;pointer-events:auto}\n  #nl-player-guide.nl-player-guide-city{position:static;width:100%;margin:0;box-shadow:none;flex:0 0 auto}\n  #nl-player-guide header{display:flex;justify-content:space-between;align-items:center;color:#e5bb72;font-size:11px;font-weight:700;letter-spacing:.05em}\n  #nl-player-guide h3{margin:5px 0;color:#f9e4b6;font-size:17px;font-weight:700}\n  #nl-player-guide p{margin:4px 0 10px;color:#e9d3bf;font-size:12px;line-height:1.4}\n  #nl-player-guide footer{display:flex;gap:7px;flex-wrap:wrap}\n  #nl-player-guide button{cursor:pointer;border:1px solid #bd9b62;border-radius:5px;background:#58313b;color:#f8e5bf;padding:7px 10px;font:600 12px/1.2 \"Be Vietnam Pro\",sans-serif}\n  #nl-player-guide footer button:first-child{background:#e4c18a;color:#342021;flex:1}\n  #nl-player-guide header button{padding:2px 8px;background:none;border:none;font-size:20px;color:#e9c89d}\n  #app [data-nl-guide-target=\"1\"]{outline:3px solid #f5d18a!important;outline-offset:2px!important;box-shadow:0 0 14px #e2b76d99!important}\n ";
  // Compact ribbon shares layout with the existing title/selector, not the view.
  style.textContent+=`
  #app #nl-player-guide{position:static;right:auto;bottom:auto;z-index:auto;max-width:100%;width:100%;min-width:0;box-shadow:none}
  #app #nl-player-guide[hidden]{display:none!important}
  #app #nl-player-guide.nl-player-guide-city{display:block;min-height:0;overflow:auto;max-height:100%;align-self:start}
  #app #nl-screen-toolbar.nl-guide-host{display:grid!important;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center!important;gap:6px!important;padding:3px 12px!important}
  #app #nl-screen-toolbar.nl-guide-host #nl-screen-title{grid-column:2;grid-row:1;max-width:100%!important;min-width:0;font-size:clamp(18px,2vw,27px)!important}
  #app #nl-screen-toolbar.nl-guide-host #nl-screen-caption{display:none!important}
  #app #nl-screen-toolbar.nl-guide-host .nl-screen-ctrl{grid-column:3;grid-row:1;position:static!important;justify-self:end;right:auto!important;min-width:0!important;max-width:100%!important}
  #app #nl-screen-toolbar.nl-guide-host .nl-screen-ctrl select{min-width:0!important;max-width:min(180px,100%)!important}
  #app #nl-player-guide.nl-player-guide-ribbon,#app #nl-player-guide.nl-player-guide-inline{display:flex;align-items:center;gap:6px;flex:0 0 auto;padding:3px 6px;min-height:30px;border-radius:4px}
  #app #nl-player-guide.nl-player-guide-ribbon{grid-column:1;grid-row:1;justify-self:start;max-width:100%;overflow:hidden}
  #app #nl-player-guide.nl-player-guide-inline{margin:0;flex-wrap:wrap;justify-content:space-between}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) header{display:flex;gap:3px;align-items:center;white-space:nowrap;font-size:9px;flex:0 0 auto}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) h3,#app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) p{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) footer{display:flex;gap:3px;flex-wrap:wrap;min-width:0;justify-content:flex-end}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) button{font-size:10px;line-height:1.1;padding:4px 6px;min-height:22px;white-space:nowrap}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) footer button:first-child{flex:0 0 auto}
  #app #nl-player-guide:is(.nl-player-guide-ribbon,.nl-player-guide-inline) header button{font-size:15px;padding:0 4px}
  @media(max-width:650px){#app #nl-player-guide.nl-player-guide-inline{gap:3px;padding:2px 5px;min-height:27px}#app #nl-player-guide.nl-player-guide-inline button{font-size:9px;padding:3px 5px}}
  `;
  style.textContent+=`
#app #nl-player-guide:not(.nl-player-guide-city) [data-nl-guide="roadmap"]{display:none}
#app .nl-guide-roadmap{height:100%;max-height:100%;overflow:auto;box-sizing:border-box;padding:12px 16px} #app .nl-guide-building{padding:8px;border:1px solid #78624e;border-radius:5px;background:#21191e;color:#f3e1c5;min-width:0} #app .nl-guide-building small{display:block;color:#d7bc92;font-size:11px} #app .nl-guide-building p{font-size:11px;margin:4px 0} #app .nl-guide-reason{color:#e3bd80} #app .nl-guide-roadmap summary{cursor:pointer;padding:6px;font-weight:700}
#app .nl-guide-roadmap-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 12px}
#app .nl-guide-mission-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#app .nl-guide-mission{padding:8px;border:1px solid #78624e;border-radius:5px;background:#21191e;min-width:0;color:#f3e1c5}
#app .nl-guide-mission small{color:#d7bc92;font-size:10px}
#app .nl-guide-mission p{font-size:11px;margin:4px 0;line-height:1.35}
#app .nl-guide-mission[data-status=active]{border-color:#f4ce87}
#app .nl-guide-mission:is([data-status=done],[data-status=surpassed]){border-color:#68805a}
#app .nl-guide-roadmap details{margin-top:9px;border:1px solid #78624e;padding:7px;border-radius:4px}
#app .nl-guide-roadmap details p{font-size:12px;line-height:1.5}
@media(max-width:650px){#app .nl-guide-mission-list{grid-template-columns:1fr}}
`;
  document.head.append(style);
 }
 // At most one composition per frame; consume our own synchronous DOM
 // mutations so this observer cannot start an endless decoration loop.
 let compositionPending=false,compositionRunning=false,compositionObserver=null,compositionCount=0,passiveCount=0,fullCompositionRequested=false;
 let lastRenderMs=0,lastCityComposeMs=0,lastCompositionMs=0,lastGuideMs=0;
 // Player-facing copy normalization on existing full composition only.
 // No observer, no repeated scan on animation frames, no data mutations.
 function cleanPlayerCopy(){
  const root=document.getElementById('view');if(!root)return;
  // Pure provenance notes are not player guidance. Preserve costs, gates,
  // descriptions, native actions and acquisition sources. No data mutation.
  const diagnostic=/^(?:Wiki index \d+ danh tính;|Nguồn: Wiki Xuất Sư|Chỉ số, giá và cấp mở lấy nguyên bảng Wiki|Giữ bảng EXP, vật liệu, quà và tăng trưởng nguồn|Bảng chỉ số theo cấp lấy nguyên nguồn|Tên, chỉ số và bậc: nguồn\.|Dự kiến từ descriptor xuất chiến; đòn đánh thực tế theo trạng thái P2\.|SIMULATED · Native P2 xử lý chiến đấu và thưởng|SIMULATED · Wiki chưa xác nhận)$/i;
  const intro=/^(?:Wiki index \d+ danh tính;|Nguồn: Wiki Xuất Sư|Chỉ số, giá và cấp mở lấy nguyên bảng Wiki|Giữ bảng EXP, vật liệu, quà và tăng trưởng nguồn|Bảng chỉ số theo cấp lấy nguyên nguồn|Tên, chỉ số và bậc: nguồn\.)/i;
  for(const el of root.querySelectorAll('p,small,[data-rc-disclosure="simulated"]')){
   if(el.closest('button,label,select,summary')||el.querySelector('button,input,select,a'))continue;
   const copy=el.textContent.trim();
   if(diagnostic.test(copy)||intro.test(copy))el.hidden=true;
  }
  for(const el of root.querySelectorAll('details.rc-e-source')){
   if(!el.querySelector('button,input,select,a'))el.hidden=true;
  }
  // Exact visible labels; do not touch Wiki IDs, URLs, source fields, or
  // action attributes. Keep all prices, effects and requirements.
  const phrases=[
   [/Thiên Hạ Wiki/g,'Thiên Hạ'],[/Cấp mở Wiki/g,'Cấp mở'],[/Wiki Lv /g,'Cấp '],
   [/Thành tựu Wiki:/g,'Thưởng hoàn thành:'],[/Chiến công Wiki/g,'Chiến công'],
   [/theo Wiki Mobile/g,''],[/từ Wiki Mobile/g,''],[/theo Wiki:/g,':'],
   [/ · \d+ danh tính runtime/g,''],[/ · (?:PROJECT_SIMULATED|SIMULATED)(?![\w_])/g,''],
   [/Mùa giải AI offline/g,'Mùa giải'],[/Đối thủ AI offline/g,'Đối thủ'],
   [/Xếp hạng mùa · AI offline/g,'Xếp hạng mùa'],[/Vũ khí AI/g,'Vũ khí'],[/Phòng cụ AI/g,'Phòng cụ'],
   [/Đối thủ mô phỏng/g,'Đối thủ'],[/NPC mô phỏng/g,'Địch quân'],
   [/ · (?:ngoại suy đội hình|đội hình nguồn 3×3|đội hình nguồn)/g,''],
   [/\s*\(Bạc\/Vàng theo nguồn; Tướng Hồn mô phỏng\)/g,''],
   [/\s*\(mô phỏng\)/gi,''],[/Bạc mô phỏng/g,'Bạc'],[/Thưởng mô phỏng:/g,'Thưởng:'],
   [/Chinh Chiến tuần · SIMULATED/g,'Chinh Chiến tuần'],
   [/ Nhiệm vụ và thưởng tuần chưa có bảng công khai trong nguồn Wiki\./g,''],
   [/EXP Chỉ huy V3;/g,'EXP Chỉ huy:'],[/Nguồn thu mô phỏng:/g,'Cách nhận:'],
   [/Giá mua mô phỏng/g,'Giá mua'],[/Sáu chỉ số nguồn/g,'Sáu chỉ số'],
   [/Chưa xác nhận \(mô phỏng mở\)/g,'Chưa rõ'],
   [/ · PROJECT_SIMULATED/g,''],[/ · mô phỏng(?=\s|$)/gi,''],
   [/MÔ PHỎNG · /g,''],[/ · MÔ PHỎNG/g,''],
   [/Chiến pháp nguồn:/g,'Chiến pháp:'],[/tăng trưởng nguồn/gi,'tăng trưởng'],
   [/Mô tả nguồn/g,'Mô tả chi tiết'],[/Chiến pháp nền \/ dự kiến/g,'Chiến pháp hiện tại'],
   [/Theo dữ liệu nguồn/g,''],[/theo dữ liệu nguồn/g,''],
   [/Ảnh đại diện cùng nhóm/g,'Hình minh họa'],[/Chibi đại diện/g,'Binh chủng minh họa'],
   [/ · adapter có thể đổi/g,''],[/ · Native P2/g,''],
   [/SIMULATED · Wiki chưa xác nhận/g,''],[/SIMULATED · Native P2 xử lý chiến đấu và thưởng/g,''],
   [/Nguồn trận pháp/g,'Trận pháp'],[/Save v5 \(JSON\)/g,'tiến độ (JSON)'],
   [/Chân dung chưa có asset theo ID/g,'Chưa có chân dung'],
   [/Mùa giải AI offline/g,'Mùa giải'],[/Đối thủ AI offline/g,'Đối thủ máy'],
   [/Thuộc tính P2/g,'Thuộc tính'],[/VŨ KHÍ BẢN MỆNH · NGUỒN MOBILE/g,'VŨ KHÍ BẢN MỆNH'],
   [/chỉ số theo cấp nguồn/gi,'chỉ số theo cấp'],[/Lộ trình mô phỏng của dự án/g,'Hướng phát triển Mệnh Cách'],
   [/Điều kiện sau ải 24, mọi cấp, giá và công thức \+Công\/\+HP\/\+Thủ là mô phỏng; không phải dữ liệu gốc Mobile\./g,'Mở sau ải 24. Xem thuộc tính và chi phí tại từng cấp.'],
   [/Không gán ảnh hoặc chỉ số Mệnh Cách Mobile khi nguồn không có hồ sơ\./g,''],
   [/Các mức âm lượng được lưu riêng trên trình duyệt này, không thay đổi Save v5\./g,'Âm lượng được lưu trên thiết bị này.'],
   [/không thay đổi Save v5\./g,'không ảnh hưởng tiến độ.'],
   [/Nhạc nền và hiệu ứng MatrixHan đã sẵn sàng phát offline\./g,'Nhạc nền và hiệu ứng âm thanh Tam Quốc.'],
   [/Giao tranh NPC offline\./g,'Giao tranh với địch quân.'],
   [/Đối thủ là NPC được tạo theo dữ liệu đội hình, không kết nối người chơi thật\./g,'Thử chiến với đối thủ máy.'],
   [/Binh chủng · Mobile/g,'Binh chủng'],
   [/Lưu cục bộ/g,'Lưu trên thiết bị'],
   [/Các mức âm lượng được lưu riêng trên trình duyệt này, không làm thay đổi Save v5\./gi,'Âm lượng được lưu riêng trên thiết bị này.'],
   [/Đối thủ là NPC được tạo theo điểm lôi đài; không kết nối người chơi thật\./gi,'Đối thủ máy được chọn theo điểm lôi đài.'],
   [/TRẬN PHÁP NỀN ĐANG CHẠY/g,'TRẬN PHÁP'],[/10 ID tương thích/g,'10 trận pháp'],
   [/PRESET CHIẾN THUẬT DỰ ÁN/g,'PHƯƠNG ÁN CHIẾN THUẬT'],
   [/Đây là hệ thống nền được giữ tương thích Save; chưa khẳng định cùng cơ chế Mobile\. Giao diện không nhân đôi hiệu ứng\./g,''],
   [/Ảnh gốc · Idle/g,'Đứng chờ'],[/Ảnh gốc · Attack/g,'Tấn công'],
   [/Biểu trưng theo loại/g,''],[/Ảnh đại diện cùng loại/g,'']
  ];
  // Include the visible screen selector label, without changing option values.
  for(const el of document.querySelectorAll('#nl-screen-toolbar option,#nl-screen-toolbar #nl-screen-caption')){
   if(el.tagName==='OPTION'&&!el.hasAttribute('value'))continue;
   const copy=el.textContent;let next=copy;for(const [re,label] of phrases)next=next.replace(re,label);
   if(next!==copy)el.textContent=next;
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())){
   const parent=node.parentElement;
   if(!parent||parent.closest('script,style,textarea,code,pre,[contenteditable]'))continue;
   let next=node.nodeValue;
   if(!/wiki|simulated|mô phỏng|AI offline|nguồn|runtime|Vũ khí AI|Phòng cụ AI|EXP Chỉ huy V3|adapter|native p2|asset theo ID|Save v5|ảnh đại diện cùng nhóm|chibi đại diện|chiến pháp nền|thuộc tính p2|matrixhan|NPC offline|Mobile|đối thủ là NPC|Lưu cục bộ|TRẬN PHÁP NỀN|ID tương thích|PRESET CHIẾN THUẬT|Ảnh gốc ·|Biểu trưng theo loại|Ảnh đại diện cùng loại/i.test(next))continue;
   for(const [re,label] of phrases)next=next.replace(re,label);
   if(next!==node.nodeValue)node.nodeValue=next;
  }
  for(const el of root.querySelectorAll('[title],[aria-label]')){
   for(const attr of ['title','aria-label']){
    const copy=el.getAttribute(attr);if(!copy)continue;
    if(/^SIMULATED · (?:Wiki chưa xác nhận|Native P2 xử lý chiến đấu và thưởng)$/.test(copy)){el.removeAttribute(attr);continue;}
    let next=copy;for(const [re,label] of phrases)next=next.replace(re,label);
    if(next!==copy)el.setAttribute(attr,next.trim());
   }
  }
 }
 function measuredGuide(){const start=performance.now();syncPlayerGuide();lastGuideMs=performance.now()-start;}
 function scheduleComposition(mode){
  // Coalesce queued requests, but consume synchronous self-decoration just
  // as before. Do not turn a page-changed callback into a fresh RAF loop.
  if(compositionRunning)return;
  if(mode!=='passive')fullCompositionRequested=true;
  if(compositionPending)return;
  compositionPending=true;
  const run=()=>{
   const full=fullCompositionRequested,start=performance.now();fullCompositionRequested=false;compositionRunning=true;
   try{
    if(full){
     compositionCount++;
     if(app.dataset.nlScreen!=='city')restoreCityControls();
     promotePresentationStyle();foundation();
     const cityAt=performance.now();composeMountedCity();if(app.dataset.nlScreen==='city')lastCityComposeMs=performance.now()-cityAt;
     if(app.dataset.nlScreen==='city')syncCityControls();
     composeMountedHero();syncHeroTitle();rebuildBarracksWorkspace();decorateEquipmentCards();decorateFeatureCards();
     polishGFinal();decorateReplayArchive();polishGroupG();decorateBuildingDetail();cityUXContextLinks();decorateTowerArena();
     composeCampaignChapterMap();decorateWorldLegacy();polishGroupF();polishGroupE();polishEPlan();battleLayout();measuredGuide();cleanPlayerCopy();
    }else{
     // Passive resource updates do not replace the view. Refresh the HUD and
     // native guide quote, not every scene/card/layout/portrait again.
     passiveCount++;foundation();measuredGuide();
    }
   }finally{
    compositionObserver?.takeRecords();lastCompositionMs=performance.now()-start;compositionPending=false;compositionRunning=false;
   }
  };
  if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('royal',30,run);else requestAnimationFrame(run);
 }
 if(window.__P2_ENABLE_QA__)window.__NL_UI_PERF_QA__=Object.freeze({schedule:scheduleComposition,metrics:()=>({compositions:compositionCount,passiveUpdates:passiveCount,pending:compositionPending,lastRenderMs:Math.round(lastRenderMs*10)/10,lastCityComposeMs:Math.round(lastCityComposeMs*10)/10,lastCompositionMs:Math.round(lastCompositionMs*10)/10,lastGuideMs:Math.round(lastGuideMs*10)/10})});
 installGFinalStyle();
 installPlayerGuideStyle();
 install();
 // Native renderer lives inside the engine closure, not window.render.
 document.addEventListener('nl:native-view-before',restoreCityControls);
 document.addEventListener('nl:native-view-rendered',event=>{
   lastRenderMs=Number(event.detail?.totalMs)||0;lastCityComposeMs=0;
   scheduleComposition();
 });
 const view=document.getElementById('view');
 if(view&&typeof MutationObserver==='function'){
  compositionObserver=new MutationObserver(records=>{
   // Countdown text is a local readout, not a structural render.
   // These detail mutations already belong to the fixed-window page event.
   const local='[data-e04-build-readout],.e04-detail-phase,.e04-city-status,select[data-nl-roster-hydrated],[data-nlh-deploy-deferred]';
   if(records.some(r=>!r.target.parentElement?.closest(local)&&!r.target.closest?.(local)))scheduleComposition();
  });
  compositionObserver.observe(view,{childList:true,subtree:true});
 }
 const battleMount=document.getElementById('battle-mount');
 let battleLayoutPending=false,lastBattleWindow=!!battleMount?.querySelector('.battle-window');
 if(battleMount&&typeof MutationObserver==='function')new MutationObserver(()=>{
  if(battleLayoutPending)return;
  battleLayoutPending=true;
  requestAnimationFrame(()=>{
   battleLayoutPending=false;battleLayout();
   const mounted=!!battleMount.querySelector('.battle-window');
   // The full guide projection reads hundreds of records. It is needed on
   // opening/closing the battle, not for every damage or log animation.
   if(mounted!==lastBattleWindow){lastBattleWindow=mounted;syncPlayerGuide();}
  });
 }).observe(battleMount,{childList:true,subtree:true});
 document.addEventListener('click',ev=>{if(!ev.target.closest?.('[data-rc-world-open-map]'))return;if(app.dataset.nlScreen==='city'){cityUXNavigate('map');return;}const select=document.querySelector('#nl-screen-select');if(!select)return;select.value='0';select.dispatchEvent(new Event('change',{bubbles:true}));});
 document.addEventListener('nl:screen-page-changed',()=>{
  if(app.dataset.nlScreen==='city')syncCityControls();else restoreCityControls();
  scheduleComposition();
 });
 document.addEventListener('change',ev=>{if(ev.target?.id==='nl-screen-select')scheduleComposition();});
 document.addEventListener('nl:passive-resource-update',()=>scheduleComposition('passive'));
  document.addEventListener('click',handleMarketAction);
  document.addEventListener('click',handleMineAction);
  document.addEventListener('click',handleAcademyResearch);
  document.addEventListener('click',handleCampaignWeekly);
 document.addEventListener('click',handleWorldPane);
 if(document.head&&typeof MutationObserver==='function')new MutationObserver(()=>queueMicrotask(promotePresentationStyle)).observe(document.head,{childList:true});
 scheduleComposition();
 window.NLPresentationV3=Object.freeze({version:3,components:['master-shell','resource-bar','dock','global-menu','screen-title','ornament-frame','status-chip','hero-frame','item-frame','scroll-paper','result-banner','tooltip-layer','notification-layer'],icon,install,battleLayout});
})();
/* === END NL-ROYAL-PRESENTATION-V3 === */
