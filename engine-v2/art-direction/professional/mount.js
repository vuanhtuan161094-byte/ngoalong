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
 function mount(){
  clear();
  if(!matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches)return;
  const hero=document.querySelector('#view .nlh-root[data-premium-system="hero"][data-nlux-rebuild="heroes-r2"]:not(.nl-pane-hidden)');
  const city=app.dataset.nlScreen==='city'&&app.dataset.nluxCityMode==='map'?document.querySelector('#view .rc-v3-city[data-nlux-city-design="r4"]:not(.nl-pane-hidden)'):null;
  if(!hero&&!city)return;
  tag(app,'paint text','shell');
  tag(document.getElementById('view'),'paint','view');
  all(app,'.topbar,#rc-bottom-dock,#nl-screen-toolbar','paint text','chrome');
  all(app,'.topbar .res,.topbar #save,#rc-bottom-dock .nav,#nl-screen-toolbar button,#nl-screen-toolbar select','paint text','chrome-action');
  all(app,'.topbar .res b,#rc-bottom-dock .nav b,#nl-screen-title,#nl-screen-caption','text paint','chrome-label');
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
   all(hero,'.nlh-hero-stat,.nlh-hero-gear-slot','paint text','cell');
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
 return {mount,clear};
})();
