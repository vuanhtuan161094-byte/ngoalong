/* E04 city-only art + VFX. No Save writes, no economy/repair/combat rules. */
(()=>{
'use strict';
const pack=__NL_E04_CITY_PACK__;
const app=document.getElementById('app');
if(!app||!pack||pack.schema!==1)return;
const alias=id=>({palace:'nl_city_hall',wall:'walls',warehouse:'nl_city_warehouse'}[id]||id);
// Fixed logical grid; 72x36 diamond tiles, 1280x720 reference scene.
const iso={cols:14,rows:14,tw:72,th:36,ox:640,oy:86};
const plots={palace:[2,2,3,3],academy:[2,6,2,2],barracks:[6,2,2,2],tavern:[6,6,2,2],market:[2,10,2,2],mine:[10,2,2,2],farm:[9,9,2,2],lumberyard:[6,10,2,2],warehouse:[10,6,2,2],wall:[10,12,1,1],walls:[12,10,1,1]};
const project=(u,v)=>[iso.ox+(u-v)*iso.tw/2,iso.oy+(u+v)*iso.th/2];
const svgNS='http://www.w3.org/2000/svg';
function svgEl(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
function diamond(u,v,w=1,h=1){return [project(u,v),project(u+w,v),project(u+w,v+h),project(u,v+h)].map(p=>p.join(',')).join(' ');}
function ground(scene,nodes){
 const layer=scene.querySelector('.e04-city-ambient');if(!layer)return;
 let board=layer.querySelector('.e04-iso-ground');
 if(!board){
  board=svgEl('svg',{class:'e04-iso-ground',viewBox:'0 0 1280 720','aria-hidden':'true'});
  const add=(tag,attrs,p=board)=>{const e=svgEl(tag,attrs);p.appendChild(e);return e;};
  const defs=add('defs',{}),grad=add('linearGradient',{id:'e04land',x1:'0',y1:'0',x2:'.7',y2:'1'},defs);
  for(const [offset,color] of [['0%','#89967a'],['52%','#6e8264'],['100%','#4c684e']])add('stop',{offset,'stop-color':color},grad);
  const river=add('linearGradient',{id:'e04river',x1:'0',y1:'0',x2:'0',y2:'1'},defs);
  for(const [offset,color] of [['0%','#779b91'],['100%','#416f6a']])add('stop',{offset,'stop-color':color},river);
  const grain=add('filter',{id:'e04grain',x:'0%',y:'0%',width:'100%',height:'100%'},defs);
  add('feTurbulence',{type:'fractalNoise',baseFrequency:'.18',numOctaves:'3',seed:'19',stitchTiles:'stitch'},grain);
  let seed=4817;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  add('rect',{width:1280,height:720,fill:'url(#e04land)'});
  // Layered foothills, riverbank and water, authored independently of BG02.
  add('path',{d:'M0 178 Q125 63 240 115 T467 66 T690 106 T932 72 T1280 156 L1280 0 H0Z',fill:'#b3bba0'});
  add('path',{d:'M0 145 Q100 58 170 112 T350 102 T540 40 T760 89 T965 44 T1280 118 L1280 0 H0Z',fill:'#c9cbb4',opacity:'.8'});
  add('path',{d:'M0 580 Q160 512 315 590 T650 636 T970 582 T1280 584 V720 H0Z',fill:'#a69f78'});
  add('path',{d:'M0 602 Q160 537 315 613 T650 657 T970 606 T1280 604 V720 H0Z',fill:'url(#e04river)'});
  for(let i=0;i<180;i++){const x=rnd()*1280,y=635+rnd()*85;add('path',{d:'M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+(7+rnd()*28).toFixed(1),stroke:'#c2dbba','stroke-opacity':.12+rnd()*.21,'stroke-width':.7});}
  add('polygon',{points:diamond(0,0,iso.cols,iso.rows),fill:'#697854',stroke:'#b1aa85','stroke-width':2});
  const occupied=(u,v)=>nodes.find(n=>{const p=plots[n.dataset.focusBuilding];return p&&u>=p[0]&&v>=p[1]&&u<p[0]+p[2]&&v<p[1]+p[3];});
  const road=(u,v)=>u===0||v===0||u===13||v===13||u===5||v===5||u===8||v===8||u===12||v===12;
  const stone=['#a7a18a','#9b9884','#b0aa91','#a29b82','#b6ad95'];
  const grass=['#788763','#84916b','#75845e','#8a956f','#79896a'];
  for(let v=0;v<iso.rows;v++)for(let u=0;u<iso.cols;u++){
   const owner=occupied(u,v), paved=!!owner||road(u,v);
   const cell=add('polygon',{points:diamond(u,v),class:'e04-iso-cell '+(paved?'stone':'grass'),fill:(paved?stone:grass)[Math.floor(rnd()*5)],stroke:paved?'#817d69':'#849271','stroke-width':paved?.65:.22,'data-e04-cell':u+','+v,...(owner?{'data-e04-cell-owner':owner.dataset.focusBuilding}:{})});
   if(paved){
    // Staggered individual stone blocks follow the isometric projection.
    for(let j=0;j<3;j++)for(let k=0;k<3;k++){
     const x=u+k/3+.018,y=v+j/3+.018;
     add('polygon',{points:diamond(x,y,.30,.30),fill:stone[Math.floor(rnd()*5)],stroke:'#777362','stroke-opacity':'.42','stroke-width':'.65'});
     const [ax,ay]=project(x,y),[bx,by]=project(x+.30,y);
     add('path',{d:'M'+ax+' '+ay+'L'+bx+' '+by,stroke:'#ded5b6','stroke-opacity':'.45','stroke-width':'.7'});
    }
   }else{
    for(let k=0;k<7;k++){
     const [x,y]=project(u+rnd(),v+rnd());
     add('path',{d:'M'+x+' '+y+'l-2 -3m2 3l1 -4m-1 4l3 -2',stroke:k%2?'#526b43':'#a7ad78','stroke-width':'.8','stroke-opacity':'.65'});
    }
   }
  }
  // A subtle noise veil replaces the flat checkerboard, without covering the sprites.
  add('rect',{width:1280,height:720,filter:'url(#e04grain)',opacity:'.045','pointer-events':'none'});
  const decor=add('g',{'data-e04-scenery':'1'});
  function tree(x,y,k){
   add('ellipse',{cx:x+9,cy:y+3,rx:21*k,ry:7*k,fill:'#263d2c',opacity:'.35'},decor);
   add('path',{d:'M'+x+' '+y+'l'+(-2*k)+' '+(-28*k),stroke:'#78664b','stroke-width':4*k,'stroke-linecap':'round'},decor);
   for(let i=0;i<18;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd())*18*k,tx=x+Math.cos(a)*r,ty=y-31*k+Math.sin(a)*r*.73;
    add('ellipse',{cx:tx,cy:ty,rx:(7+rnd()*6)*k,ry:(5+rnd()*5)*k,fill:['#35543c','#4d6c45','#648353','#7e9663'][Math.floor(rnd()*4)]},decor);
   }
   for(let i=0;i<110;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd())*20*k,tx=x+Math.cos(a)*r,ty=y-32*k+Math.sin(a)*r*.73;
    add('ellipse',{cx:tx,cy:ty,rx:(.8+rnd()*2.2)*k,ry:(.6+rnd()*1.5)*k,fill:['#8f9e63','#aec18a','#63844f','#354e39'][Math.floor(rnd()*4)],opacity:.6+rnd()*.3},decor);
   }
  }
  // Scenic perimeter and unoccupied courtyards: no decorative object owns gameplay state.
  for(const [u,v] of [[1,1],[1,4],[1,8],[1,12],[4,1],[8,1],[12,1],[4,12],[7,12],[12,4],[12,8],[13,7],[7,13],[3,9],[9,4],[7,7]]){
   if(occupied(u,v))continue;const [x,y]=project(u+.5,v+.5);tree(x,y,.75+rnd()*.35);
  }
  for(const [x,y] of [[100,220],[155,170],[220,150],[1080,170],[1150,210],[1200,280],[95,400],[1180,420],[200,560],[1050,560]])tree(x,y,1.1+rnd()*.4);
  function image(id,x,y,w,h){
   if(!pack.sprites[id])return;
   add('image',{href:pack.sprites[id],x:x-w/2,y:y-h,width:w,height:h,preserveAspectRatio:'xMidYMax meet'},decor);
  }
  // Actual independent architecture modules: wall, gate, tower, bridge and pavilion.
  // Continuous masonry wall along the two back edges of the city.
  for(const axis of [0,1]){
   for(let i=0;i<14;i++){
    const [x,y]=axis?project(0,i):project(i,0),[X,Y]=axis?project(0,i+1):project(i+1,0),dx=axis?7:-7,dy=4;
    add('polygon',{points:[[x,y],[X,Y],[X,Y-23],[x,y-23]].map(p=>p.join(',')).join(' '),fill:axis?'#88867a':'#9e9782',stroke:'#777768','stroke-width':.65},decor);
    add('polygon',{points:[[x,y-23],[X,Y-23],[X+dx,Y-23+dy],[x+dx,y-23+dy]].map(p=>p.join(',')).join(' '),fill:'#bcb49a',stroke:'#817e70','stroke-width':.5},decor);
    for(let j=1;j<4;j++){const yy=-j*5.5;add('path',{d:'M'+x+' '+(y+yy)+'L'+X+' '+(Y+yy),stroke:'#6d6d60','stroke-width':.65,'stroke-opacity':.65},decor);}
    for(let j=0;j<3;j++){const a=(j+.5)/3,xx=x+(X-x)*a,yy=y+(Y-y)*a;add('path',{d:'M'+xx+' '+(yy-22)+'v-5',stroke:'#c6bda3','stroke-width':3,'stroke-linecap':'square'},decor);}
   }
  }
  for(const [u,v] of [[0,0],[0,14],[14,0]]){const [x,y]=project(u,v);image('art_watchtower',x,y+8,100,118);}
  const gate=project(14,14);image('art_gate',gate[0],gate[1]+9,118,96);
  image('art_bridge',640,683,116,80);
  image('art_pavilion',1080,490,100,100);
  // Highlight overlay follows the exact footprint, above individual stone textures.
  for(const n of nodes){const p=plots[n.dataset.focusBuilding];if(p)add('polygon',{points:diamond(...p),class:'e04-iso-highlight','data-e04-highlight':n.dataset.focusBuilding,fill:'transparent',stroke:'transparent','stroke-width':2});}
  layer.appendChild(board);
 }
 for(const cell of board.querySelectorAll('[data-e04-cell-owner]'))attr(cell,'data-e04-ground-state',state(cell.dataset.e04CellOwner));
 for(const p of board.querySelectorAll('[data-e04-highlight]'))attr(p,'data-e04-ground-state',state(p.dataset.e04Highlight));
}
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
css.textContent+="\n/* E04 R3: painted capital and its management interface share a single material palette.\n   Scope: desktop city only. Existing interactive rectangles, actions and page routing stay intact. */\n@media(min-width:900px){\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"]{\n background-color:#344a40!important;border:1px solid #9e9874!important;border-radius:4px!important;\n box-shadow:inset 0 0 0 1px #172d26!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]{\n border:0!important;background:transparent!important;box-shadow:none!important;\n border-radius:0!important;backdrop-filter:none!important;filter:none!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]::before{content:none!important;display:none!important}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol{\n display:block!important;background-color:transparent!important;border:0!important;box-shadow:none!important;\n border-radius:0!important;transform:scale(1.25);transform-origin:center bottom;\n filter:saturate(.88) contrast(.95) drop-shadow(0 3px 2px #283a2e80);\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol::after{content:none!important;display:none!important}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]:not([data-e04-city-state])::after{content:none!important;display:none!important}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] b{\n position:relative;z-index:2;width:auto!important;max-width:100%!important;overflow:hidden!important;\n text-overflow:ellipsis!important;padding:2px 5px!important;border-radius:2px!important;\n background:#20332bea!important;color:#f4e8c5!important;border:1px solid #b4aa7b90!important;\n font:600 10px/1.15 \"Be Vietnam Pro\",sans-serif!important;box-shadow:0 1px 3px #14251c88;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] small{\n position:relative;z-index:2;font:9px/1.1 \"Be Vietnam Pro\",sans-serif!important;\n background:#20332be0!important;color:#ded3ac!important;border-radius:0 0 2px 2px!important;padding:1px 4px!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art][data-e04-city-state=\"selected\"] .symbol{\n filter:drop-shadow(0 0 4px #fff1bc) drop-shadow(0 0 8px #d9b866)!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel]{\n box-sizing:border-box!important;width:100%!important;padding:8px 12px!important;\n color:#e9e5d2!important;background:linear-gradient(110deg,#14251ff5,#23362bed 60%,#182b24f5)!important;\n border:1px solid #9e987466!important;border-radius:5px!important;\n font-family:\"Be Vietnam Pro\",sans-serif!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-toolbar{margin:0 0 6px!important;gap:5px!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-pill{\n padding:3px 8px!important;border:1px solid #a69b704d!important;border-radius:2px!important;background:#1a3026!important;color:#e9dbb5!important;font-size:11px!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-layout{\n grid-template-columns:minmax(0,2.05fr) minmax(245px,1fr)!important;gap:12px!important;align-items:start!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-layout>div{min-width:0!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-grid{\n grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:4px!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] h3{\n color:#e8d7a6!important;font-family:\"Viaoda Libre\",\"Be Vietnam Pro\",serif!important;font-size:16px!important;\n line-height:1.2!important;margin:3px 0 6px!important;letter-spacing:.1px;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-section{margin:6px 0 4px!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile[data-e04-city-art]{\n grid-template-columns:42px minmax(0,1fr)!important;column-gap:4px!important;row-gap:0!important;\n align-content:center!important;min-height:45px!important;height:45px!important;padding:2px 4px!important;\n border:1px solid #a3966e40!important;border-radius:3px!important;\n background:linear-gradient(135deg,#34483bf5,#23372cf5)!important;color:#eee6d1!important;\n box-shadow:inset 0 1px #e5ddaf12!important;overflow:hidden!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile[data-e04-city-art]::before{\n width:42px!important;height:40px!important;grid-row:1/4!important;background-color:transparent!important;\n filter:drop-shadow(0 2px 2px #0e201a9a);align-self:center!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile b{\n font:600 10px/1.15 \"Be Vietnam Pro\",sans-serif!important;color:#f4ead3!important;\n overflow:hidden!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile small{\n color:#c8c9b1!important;font:9px/1.05 \"Be Vietnam Pro\",sans-serif!important;\n white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile small:last-of-type{display:none!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile:is(:hover,[aria-pressed=\"true\"]){\n border-color:#e4c480!important;background:linear-gradient(135deg,#465b45,#314435)!important;\n box-shadow:inset 0 0 0 1px #bda76c55!important;outline:none!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile[data-e04-city-state=\"building\"]{\n border-color:#e4c480!important;outline:1px dashed #e4c480!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-tile[data-e04-city-state=\"complete\"]{\n border-color:#f5dfa0!important;background:#546749!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .e04-city-status{font-size:8px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-detail{\n box-sizing:border-box!important;padding:10px 12px!important;border-radius:4px!important;\n border:1px solid #b9a67790!important;background:linear-gradient(145deg,#34483b,#1e3128)!important;\n color:#eee5cc!important;box-shadow:0 4px 12px #0b1d1755!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-detail[data-e04-detail-art]::before{\n content:\"\";display:block;height:88px;margin:0 0 5px;\n background:var(--e04-detail-sprite) center/contain no-repeat,radial-gradient(ellipse at center,#a6aa7940,transparent 72%);\n filter:drop-shadow(0 3px 3px #12231b88);border-bottom:1px solid #b6a97944;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-detail h3{font-size:20px!important;text-align:center!important;margin:5px 0!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-hint{color:#dfdfcb!important;opacity:1!important;font-size:11px!important;line-height:1.45!important;margin:5px 0!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-action{\n background:linear-gradient(180deg,#a18b58,#695c39)!important;color:#fff2cf!important;\n border:1px solid #c7b17a!important;border-radius:3px!important;font-size:11px!important;padding:5px 9px!important;\n box-shadow:inset 0 1px #f9deb533!important;\n}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-action:disabled{opacity:.48!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .nlcity-operations{gap:4px!important;margin-top:5px!important}\n#app[data-e04-ui] #view [data-nl-city-panel] .e04-detail-phase{\n margin:5px 0;padding:6px 8px;border:1px solid #d6bc7b80;background:#233b2a;color:#f4e1a2;\n font-size:11px;font-weight:600;text-align:center;border-radius:3px;pointer-events:none;\n}\n}\n@media(prefers-reduced-motion:reduce){\n #app #view .nlcity-tile[data-e04-city-state]{animation:none!important}\n}\n";
css.textContent+="\n/* Isometric ground is a continuous landscape, not a list of UI cards. */\n@media(min-width:900px){\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-city-ambient{\n background:linear-gradient(180deg,#263b3022,#425b3f55 44%,#23392e55);\n}\n.e04-iso-ground{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}\n.e04-iso-field{fill:#566b4e;stroke:#c1b38b;stroke-width:2;filter:drop-shadow(0 7px 5px #1e38296b)}\n.e04-iso-cell{fill:#78876a;stroke:#a8b18b;stroke-width:.65;stroke-opacity:.65}\n.e04-iso-cell.alt{fill:#819071}\n.e04-iso-cell[data-e04-cell-owner]{fill:#a39e7a;stroke:#c3b68d;stroke-width:1}\n.e04-iso-cell[data-e04-ground-state=\"selected\"]{fill:#b6ad78;stroke:#fff0b8;stroke-width:2}\n.e04-iso-cell[data-e04-ground-state=\"building\"]{fill:#bda068;stroke:#f9db89;stroke-width:2;animation:e04IsoWork 1.8s ease-in-out infinite}\n.e04-iso-cell[data-e04-ground-state=\"complete\"]{fill:#d9c68a;stroke:#fff3b8;stroke-width:2;animation:e04IsoWork .65s ease-in-out 4}\n@keyframes e04IsoWork{0%,100%{fill-opacity:.75}50%{fill-opacity:1}}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]{\n padding:0!important;gap:0!important;overflow:visible!important;border-radius:0!important;\n background:none!important;border:0!important;box-shadow:none!important;outline:none!important;filter:none!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]::before,\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]::after{display:none!important;content:none!important}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol{\n position:absolute!important;top:0!important;left:0!important;right:0!important;width:100%!important;\n margin:0!important;transform:none!important;min-height:0!important;max-height:none!important;\n background-position:center bottom!important;background-size:contain!important;\n background-color:transparent!important;box-shadow:none!important;border:0!important;\n filter:saturate(.90) drop-shadow(1px 3px 2px #26372988);\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol:before{\n left:12%;right:12%;bottom:2%;height:10%;background:radial-gradient(ellipse,#2b382d70,transparent 70%);\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] b{\n position:absolute!important;top:var(--e04-art-h)!important;left:0!important;width:100%!important;\n max-width:100%!important;line-height:1.05!important;font-size:clamp(8px,1.05cqw,12px)!important;\n text-align:center!important;background:none!important;border:0!important;padding:0!important;\n color:#f8eed4!important;text-shadow:0 1px 3px #1d3025,0 0 3px #1d3025!important;box-shadow:none!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] small{\n position:absolute!important;bottom:0!important;left:0!important;width:100%!important;text-align:center!important;\n background:none!important;padding:0!important;font-size:clamp(7px,.85cqw,10px)!important;line-height:1!important;\n color:#efdfad!important;text-shadow:0 1px 2px #243528!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]:hover .symbol,\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art][data-e04-city-state=\"selected\"] .symbol{\n filter:drop-shadow(0 0 4px #fff1b9) drop-shadow(0 0 6px #c9b268)!important;\n}\n#app[data-e04-ui] #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]:focus-visible b{\n outline:1px solid #fff0b6!important;outline-offset:2px;\n}\n}\n@media(prefers-reduced-motion:reduce){.e04-iso-cell{animation:none!important}}\n";
css.textContent+="\n@media(min-width:900px){\n#app #view .city-visual[data-e04-modular-city=\"1\"]{background-image:none!important;background-color:#64795d!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-city-ambient{background:none!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-iso-cell{stroke-opacity:.8}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-iso-highlight[data-e04-ground-state=\"selected\"]{fill:#ffdf7b30;stroke:#ffe19b}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-iso-highlight[data-e04-ground-state=\"building\"]{fill:#ffdb7544;stroke:#ffe19b;stroke-dasharray:6 4;animation:e04IsoWork 1.8s infinite}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .e04-iso-highlight[data-e04-ground-state=\"complete\"]{fill:#fff1a555;stroke:#fff5bf;animation:e04IsoWork .65s 4}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]{background:transparent!important;border:0!important;box-shadow:none!important;outline:none!important;overflow:visible!important;filter:none!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol{\n position:absolute!important;top:auto!important;bottom:50%!important;left:50%!important;right:auto!important;\n width:var(--e04-art-w)!important;height:var(--e04-art-h)!important;transform:translateX(-50%)!important;\n background-color:transparent!important;border:0!important;box-shadow:none!important;\n color:transparent!important;font-size:0!important;pointer-events:none!important;\n}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol>*{display:none!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol::before,\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] .symbol::after,\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]::before,\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]::after{display:none!important;content:none!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] b{\n position:absolute!important;top:50%!important;left:50%!important;transform:translateX(-50%)!important;\n width:max-content!important;max-width:140%!important;overflow:hidden!important;text-overflow:ellipsis!important;\n background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;\n font:600 11px/1.05 \"Be Vietnam Pro\",sans-serif!important;color:#fff5d6!important;text-shadow:0 1px 2px #23382b,0 0 4px #23382b!important;\n}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art] small{display:none!important}\n#app #view .city-visual[data-e04-modular-city=\"1\"] .building[data-e04-map-art]:focus-visible b{outline:1px solid #ffe5a0!important}\n}\n";
document.head.appendChild(css);
function ambient(scene){
 if(scene.querySelector('.e04-city-ambient'))return;
 const layer=document.createElement('div');layer.className='e04-city-ambient';layer.setAttribute('aria-hidden','true');
 scene.appendChild(layer);
}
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
 queued=false;
 if(typeof game==='undefined'||!game)return;
 observeState();
 const scene=app.querySelector('#view .city-visual');
 const desktop=window.matchMedia('(min-width:900px)').matches;
 if(scene&&desktop){
  attr(scene,'data-e04-modular-city','1');ambient(scene);
  prop(scene,'background-image','none','important');
  prop(scene,'background-size','contain','important');
  const nodes=[...scene.querySelectorAll('.building[data-focus-building]')].filter(n=>n.querySelector('.symbol')&&pack.sprites[alias(n.dataset.focusBuilding)]&&plots[n.dataset.focusBuilding]);
  ground(scene,nodes);
  // Uniform conversion from authored pixels to the actual contained image rectangle.
  const px=v=>'min('+Math.abs(v)/12.8+'cqw, '+Math.abs(v)/7.2+'cqh)';
  const axis=(value,mid)=>'calc(50% '+(value<mid?'-':'+')+' '+px(value-mid)+')';
  for(const node of nodes){
   const id=node.dataset.focusBuilding,key=alias(id),symbol=node.querySelector('.symbol'),[u,v,w,h]=plots[id];
   const [fx,fy]=project(u+w,v+h);
   const artH=w===3?164:w===1?80:125, artW=w===3?220:w===1?86:160, width=w===1?40:58, hitH=22;
   attr(node,'data-e04-map-art','1');attr(node,'data-e04-baked-wall',null);
   attr(node,'data-e04-plot',u+','+v);attr(node,'data-e04-footprint',w+'x'+h);
   attr(node,'data-e04-foot-x',fx);attr(node,'data-e04-foot-y',fy);
   for(const [k,value] of [['background','transparent'],['background-image','none'],['border','0'],['box-shadow','none'],['backdrop-filter','none']])prop(node,k,value,'important');
   prop(node,'left',axis(fx,640),'important');prop(node,'top',axis(fy,360),'important');
   prop(node,'right','auto','important');prop(node,'bottom','auto','important');
   prop(node,'transform','translate(-50%, -50%)','important');
   prop(node,'width',px(width),'important');prop(node,'height',px(hitH),'important');
   for(const [k,v] of [['min-width','0'],['max-width',px(width)],['min-height','0'],['max-height',px(hitH)],['padding','0'],['margin','0'],['box-sizing','border-box'],['overflow','visible']])prop(node,k,v,'important');
   prop(node,'--e04-hit-h',px(hitH));prop(node,'--e04-art-h',px(artH));prop(node,'--e04-art-w',px(artW));
   prop(node,'z-index',String(10+fy),'important');
   for(const [k,value] of [['background-size','contain'],['background-position','center bottom'],['background-repeat','no-repeat'],['background-image',artUrl(pack.sprites[key])],['height','var(--e04-art-h)'],['width','var(--e04-art-w)'],['position','absolute'],['top','auto'],['bottom','50%'],['left','50%'],['right','auto'],['transform','translateX(-50%)'],['max-width','none'],['max-height','none'],['pointer-events','none']])prop(symbol,k,value,'important');
   const label=node.querySelector('b');if(label){for(const [k,v] of [['position','absolute'],['top','50%'],['left','50%'],['right','auto'],['bottom','auto'],['transform','translateX(-50%)'],['width','max-content'],['max-width',px(156)],['background','transparent'],['border','0'],['box-shadow','none'],['padding','0'],['pointer-events','none']])prop(label,k,v,'important');}
   const level=node.querySelector('small');if(level)prop(level,'display','none','important');
   attr(node,'data-e04-city-state',state(id));
  }
 }else if(scene){
  if(scene.hasAttribute('data-e04-modular-city')){
   scene.querySelector('.e04-city-ambient')?.remove();scene.removeAttribute('data-e04-modular-city');scene.style.removeProperty('background-image');scene.style.removeProperty('background-size');
   for(const node of scene.querySelectorAll('[data-e04-map-art]')){
    node.removeAttribute('data-e04-map-art');node.removeAttribute('data-e04-baked-wall');node.removeAttribute('data-e04-plot');node.removeAttribute('data-e04-footprint');node.removeAttribute('data-e04-foot-x');node.removeAttribute('data-e04-foot-y');
    for(const key of ['left','top','right','bottom','transform','width','height','min-width','max-width','min-height','max-height','padding','margin','box-sizing','overflow','--e04-art-h','--e04-art-w','--e04-hit-h','z-index','background','background-image','border','box-shadow','backdrop-filter'])node.style.removeProperty(key);
    node.querySelector('.symbol')?.style.removeProperty('background-image');node.querySelector('.symbol')?.style.removeProperty('height');
    for(const k of ['background-size','background-position','background-repeat'])node.querySelector('.symbol')?.style.removeProperty(k);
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
if(window.__P2_ENABLE_QA__)window.__NL_E04_CITY_QA__=Object.freeze({source:'E04-ISO-NATIVE-TERRAIN',spriteIds:()=>Object.keys(pack.sprites),isActive:()=>!!app.querySelector('.city-visual[data-e04-modular-city="1"]'),state:id=>state(id),ambient:()=>[...app.querySelectorAll('.e04-city-ambient>i')].map(x=>x.className),sync:apply});
schedule();
})();
