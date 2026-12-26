/* Attached to existing native full-composition cycle. No observers, timers,
   replicated buttons, transactions, fixture data, save writes or input handlers. */
const nlPremiumSkin=(()=>{
 const owned=new Set();
 const tag=(node,groups,role)=>{
  if(!node)return;
  node.dataset.nlV3Own=groups;
  if(role)node.dataset.nlV3Role=role;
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
 function mount(){
  clear();
  if(!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches)return;
  const hero=document.querySelector('#view .nlh-root[data-premium-system="hero"][data-nlux-rebuild="heroes-r2"]:not(.nl-pane-hidden)');
  const city=app.dataset.nlScreen==='city'&&app.dataset.nluxCityMode==='map'?document.querySelector('#view .rc-v3-city[data-nlux-city-design="r4"]:not(.nl-pane-hidden)'):null;
  const equipment=Array.from(document.querySelectorAll('#view .nli-panel[data-d09-armory]')).find(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  const battleRoot=document.querySelector('#battle-mount .battle-window.nl-side-battle-cards');
  if(!hero&&!city&&!equipment&&!battleRoot)return;
  tag(app,'paint text','shell');
  tag(document.getElementById('view'),'paint','view');
  all(app,'.topbar,#rc-bottom-dock,#nl-screen-toolbar','paint text','chrome');
  all(app,'.topbar .res,.topbar #save,#rc-bottom-dock .nav,#nl-screen-toolbar button,#nl-screen-toolbar select','paint text','chrome-action');
  all(app,'.topbar .res b,#rc-bottom-dock .nav b,#nl-screen-title,#nl-screen-caption','text paint','chrome-label');
  if(equipment){
   // Retain D09 geometry, rarity textures, seven native slots, filter and actions.
   tag(equipment,'paint text','inventory');
   all(equipment,'.d09-inspector,.d09-filter-rail,.d09-roster,.nli-switch','paint','inventory-surface');
   all(equipment,'.d09-inspector .nli-gear[data-d09-selected="1"]','paint geometry','inventory-detail');
   all(equipment,'.nli-heading h2','paint text','inventory-heading');
   all(equipment,'.nli-tabs button,.nli-switch button,.nli-buttons button,[data-nli-action="buy"],[data-nli-action="equip"],[data-nli-action="unequip"]','paint text','inventory-control');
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
   // Inventory and forge use zero-based enhancement labels (stored lv starts at 1).
   // Read the existing equipped UID; never write game state or change the bonus.
   const heroId=hero.dataset.heroId||hero.querySelector('[data-nlh-hero-summary]')?.dataset.nlhHeroSummary;
   const equipped=game.gear?.[heroId]||{};
   for(const slot of hero.querySelectorAll('.nlh-hero-gear-slot[data-gear-slot]')){
     const key=slot.dataset.gearSlot,uid=key==='banner'?(equipped.artifact??equipped.banner):equipped[key];
     const item=(game.items||[]).find(x=>uid!=null&&String(x.uid)===String(uid));
     const label=slot.querySelector('em');
     if(!item||!label)continue;
     const level=Math.max(0,(Number(item.lv)||1)-1);
     label.textContent=label.textContent.replace(/^\+\d+/, '+'+level);
     slot.title=slot.title.replace(/Cường hóa \+?\d+/, 'Cường hóa +'+level);
   }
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
 }
 return {mount,clear,paintBattle};
})();
