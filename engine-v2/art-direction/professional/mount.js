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
  // Native shell is persistent across all routes, not only four pilots.
  // Leave non-pilot view backgrounds and scene geometry to native composers.
  if(!app.classList.contains('nl-rc-v3'))return;
  tag(app,'paint text','shell');
  const view=document.getElementById('view');
  if(hero||city||equipment||battleRoot)tag(view,'paint','view');
  // Existing RC component IDs already identify these non-scene surfaces.
  // Share material only, never replace art-led stages or target maps.
  if(view){
   all(view,'[data-rc-component="campaign-intel"],[data-rc-component="world-command-deck"],[data-rc-component="quest-lane"],[data-rc-component="saved-reports"],[data-rc-component="building-detail-card"],[data-rc-component="native-market-operations"],[data-rc-component="separate-mining-sources"]','paint','management-surface');
  }
  all(app,'.topbar,#rc-bottom-dock,#nl-screen-toolbar,#rc-global-menu','paint text','chrome');
  all(app,'.topbar .res,.topbar #save,#rc-bottom-dock .nav,#rc-global-menu .nav,#nl-screen-toolbar button,#nl-screen-toolbar select','paint text','chrome-action');
  all(app,'.topbar .res b,#rc-bottom-dock .nav b,#nl-screen-title,#nl-screen-caption','text paint','chrome-label');
  for(const el of app.querySelectorAll('.topbar .res'))if(!el.matches('button,a,[tabindex]'))el.tabIndex=0;
  if(hero)for(const el of hero.querySelectorAll('.nlh-hero-stat'))if(!el.hasAttribute('tabindex'))el.tabIndex=0;
  if(equipment){
   // Retain D09 geometry, rarity textures, seven native slots, filter and actions.
   tag(equipment,'paint text','inventory');
   all(equipment,'.d09-inspector,.d09-filter-rail,.d09-roster,.nli-switch,.d09-shelf,.d09-workbench,.nli-heading,.nli-tools,.nli-meta,.d09-icon-grid,.nli-tabs,.nli-pages','paint','inventory-surface');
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
 }
 return {mount,clear,paintBattle};
})();
