/* R5.1 native P2 presentation: reads the actual current action and its hit targets.
   No resolver, receipt, RNG, roster or Save changes. */
(()=>{
'use strict';
const artUris=__NL_R51_ART__, palette={fire:['#ff6936','#3c140f'],dragon:['#55e8ad','#10372d'],bagua:['#f7c56e','#423014'],flame:['#ff743b','#3c140f'],slash:['#efb84c','#423014'],comet:['#81dafa','#102a3b'],lotus:['#3ce4a6','#10372d'],glint:['#b487ff','#291a38']};
// Read-only art references for the formation tooltip/insignia; no duplicate
// image bytes, no new combat hook and no changes to draw/resolve timing.
window.__NL_WAR_R51_ART__=Object.freeze({r4_fire:artUris.r4_fire,r4_bagua:artUris.r4_bagua,r4_dragon:artUris.r4_dragon});
const originals={scene:drawScene,battle:drawBattle};
const cache=new Map(), featherCache=new WeakMap();
let rosterArt=new WeakMap(),preloadedOwner=null;
let owner=null, flow=null, mode='adaptive',seenCasts=new Set(),skipped=null;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function image(src){if(!src)return null;if(!cache.has(src)){const im=new Image();im.src=src;cache.set(src,im);}return cache.get(src);}
const ready=im=>im?.complete&&im.naturalWidth>0;
function artIdentity(u){
 // Recorded event actors may carry only identity/slot fields. Resolve the
 // matching live unit, never another slot or a donor hero.
 const group=u?.team==='e'?battle?.e:battle?.p;
 const live=group?.find(x=>x.id===u?.id&&x.slot===u?.slot&&x.team===u?.team);
 return window.__NL_BATTLE_HERO_ART_ID__?.(live||u)||String(u?.id||'');
}
function artFor(u){
 if(!u)return null;
 // Actual live identity and recorded actor snapshots may be different objects;
 // retain the same resolver, cache only the immutable art URI.
 if(rosterArt.has(u))return rosterArt.get(u);
 const src=window.__NL_HERO_SHOWCASE_ART__?.(artIdentity(u))?.character||null;
 if(src)rosterArt.set(u,src);return src;
}
function prepare(){if(!battle)return;if(owner!==battle){owner=battle;flow=null;seenCasts.clear();skipped=null;cache.clear();rosterArt=new WeakMap();preloadedOwner=null;}
 if(preloadedOwner!==battle){preloadedOwner=battle;for(const u of [...battle.p,...battle.e]){image(artFor(u));window.__NL_SPINE_HERO__?.warm(u.name);}for(const uri of Object.values(artUris))image(uri);}
}
function choose(cur){
 const kind=String(cur.kind||'').toLowerCase(),troop=String(cur.attacker?.troop||'');
 const p=window.__NL_ART_D2_PRESENTATION__?.actionProfile(cur);
 // Retain the eight approved R4 masters; the equipped action, not a hero ID,
 // decides which master is used. No new artwork or scheduling changes.
 if(p==='heal')return 'lotus';
 if(p==='rage')return 'slash';
 if(p==='fire')return cur.attacker?.id==='zhou'?'fire':'flame';
 if(p==='dragon')return 'dragon';
 if(p==='strategy')return 'bagua';
 if(p==='morale'||p==='guard'||p==='lightning')return 'glint';
 if(p==='water'||p==='arrow')return 'comet';
 if(/magic/.test(kind))return 'bagua';
 if(/archer|spear/.test(troop))return 'comet';
 return 'slash';
}
function update(now){prepare();const cur=battle?.current;if(!cur||battle.mode==='cltq'||(battle.finished&&!window.__NL_BATTLE_FINAL_PRESENTING__?.())||mode==='fast'||battle.speed!==1||!cur.skill||!cur.attacker?.id||cur.mode==='stunned'||cur.mode==='dot'){if(cur&&flow?.cur===cur&&!battle.finished&&(mode==='fast'||battle.speed!==1))battle.next=Math.min(battle.next,Date.now()+Math.max(170,1100/battle.speed));flow=null;return null;}if(flow?.cur===cur)return flow;if(!ready(image(artFor(cur.attacker)))){flow=null;return null;}
 const key=cur.attacker.team+':'+cur.attacker.id+':'+cur.skill;
 // Adaptive mode keeps the first signature cast cinematic; repeats use native rhythm.
 if(mode==='adaptive'&&(skipped===cur||seenCasts.has(key))){skipped=cur;flow=null;return null;}
 seenCasts.add(key);
 const duration=mode==='cinematic'?2400:1340,lead=mode==='cinematic'?220:120,cutEnd=mode==='cinematic'?1080:430,impact=mode==='cinematic'?1670:760;
 flow={cur,start:cur.time,duration,lead,cutEnd,impact,art:choose(cur)};return flow;
}
function frame(f,now){const t=clamp(now-f.start,0,f.duration);if(t<f.lead)return {phase:'lead',native:219*t/f.lead,t};if(t<f.cutEnd)return {phase:'cutin',native:219,t};if(t<f.impact)return {phase:'release',native:220+209*(t-f.cutEnd)/(f.impact-f.cutEnd),t};return {phase:'result',native:430+530*(t-f.impact)/(f.duration-f.impact),t};}
function feather(im){if(featherCache.has(im))return featherCache.get(im);const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='destination-in';let mask=g.createLinearGradient(0,0,c.width,0);for(const [p,col] of [[0,'transparent'],[.075,'black'],[.925,'black'],[1,'transparent']])mask.addColorStop(p,col);g.fillStyle=mask;g.fillRect(0,0,c.width,c.height);mask=g.createLinearGradient(0,0,0,c.height);for(const [p,col] of [[0,'transparent'],[.035,'black'],[.97,'black'],[1,'transparent']])mask.addColorStop(p,col);g.fillStyle=mask;g.fillRect(0,0,c.width,c.height);featherCache.set(im,c);return c;}
function label(ctx,s,x,y,max,fs,color,italic=false){ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';for(;fs>10;fs--){ctx.font=(italic?'italic ':'')+'bold '+fs+'px Georgia, serif';if(ctx.measureText(s).width<=max)break;}ctx.strokeStyle='#20100e';ctx.lineWidth=3;ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore();}
function ring(ctx,p,rx,ry,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(p.x,p.y+18,rx,ry,0,0,Math.PI*2);ctx.stroke();}
function markers(ctx,f){ctx.save();const source=coords(f.cur.attacker);
 const targets=window.__NL_ART_D2_PRESENTATION__?.targetRoles(f.cur)||[];
 for(const {target:u,role} of targets){const p=coords(u),friendly=u.team===f.cur.attacker.team,damage=role==='damage',color=damage?'#ed9767':'#86e3b5';
   ring(ctx,p,40,13,color,2);
   if(mode==='cinematic'&&u!==f.cur.attacker)label(ctx,(damage?(friendly?'ĐÍCH ĐỒNG MINH':'ĐÍCH'):'HỖ TRỢ')+' · '+(u.slot+1),p.x,p.y+44,125,12,color);
 }
 ring(ctx,source,48,18,'#ffe0a0',3);ring(ctx,source,39,12,'#ffe0a0',1);if(mode==='cinematic')label(ctx,'THI TRIỂN · Ô '+(f.cur.attacker.slot+1),source.x,source.y+44,150,13,'#ffe0a0');ctx.restore();}
function cutin(ctx,c,f,t){const im=image(artFor(f.cur.attacker));if(!ready(im))return;const W=1056,H=480,bh=H*(mode==='adaptive'?.29:.48),cy=H*(mode==='adaptive'?.17:.29),top=cy-bh/2,enter=smooth((t-f.lead)/130),exit=smooth((f.cutEnd-t)/150),alpha=Math.min(enter,exit),shift=(1-enter)*-W*.21+(1-exit)*-W*.13,[color,dark]=palette[f.art];ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='rgba(4,6,8,.30)';ctx.fillRect(0,top,W,bh);ctx.save();ctx.beginPath();ctx.rect(0,top,W,bh);ctx.clip();let bg=ctx.createLinearGradient(0,0,W,0);bg.addColorStop(0,'#100a0a');bg.addColorStop(.34,dark);bg.addColorStop(.68,'#100b10');bg.addColorStop(1,dark);ctx.fillStyle=bg;ctx.fillRect(0,top,W,bh);
 const motif=image(artUris['r4_'+f.art]||artUris[f.art]);if(ready(motif)){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha*.96;const w=W*.46,h=bh*.80;ctx.drawImage(motif,W*.814-w/2+(1-enter)*W*.11,cy-h/2,w,h);ctx.restore();}
 for(let j=0;j<7;j++){ctx.save();ctx.globalAlpha=alpha*(.12+j*.025);ctx.strokeStyle=color;ctx.lineWidth=1+j*.6;ctx.shadowColor=color;ctx.shadowBlur=7;ctx.beginPath();ctx.moveTo(W*.31+shift*.15,cy+bh*.125+j*3);ctx.bezierCurveTo(W*.485,cy+bh*.18+j*2,W*.653,cy+bh*.11+j*2,W*.865,cy-bh*.09+j*3);ctx.stroke();ctx.restore();}
 const sc=Math.min(W*.324/im.naturalWidth,(bh-18)/im.naturalHeight),pw=im.naturalWidth*sc,ph=im.naturalHeight*sc;
 const sourceIdle=window.__NL_SPINE_HERO__,sourceName=f.cur.attacker.name;
 if(!sourceIdle?.paint(ctx,sourceName,W*.172+shift-W*.162,top+6,W*.324,bh-12,Math.max(0,t-f.lead),'cutin'))ctx.drawImage(feather(im),W*.172+shift-pw/2,cy-ph/2,pw,ph);
 let sh=ctx.createLinearGradient(W*.28,0,W*.77,0);for(const [p,col] of [[0,'transparent'],[.18,'#140d11a0'],[.52,'#140d11bb'],[.82,'#140d1140'],[1,'transparent']])sh.addColorStop(p,col);ctx.fillStyle=sh;ctx.fillRect(W*.334,top,W*.436,bh);
 const tx=W*.545+(1-enter)*W*.075-(1-exit)*W*.075,title=String(f.cur.skill).toUpperCase();ctx.shadowColor=color;ctx.shadowBlur=12;label(ctx,title,tx,cy,W*.39,Math.round(H*.065),'#f8dda0',true);ctx.shadowBlur=0;label(ctx,String(f.cur.attacker.name||'').toUpperCase(),tx,cy-bh*.16,W*.38,18,'#f5d49a');if(mode==='cinematic')label(ctx,'CHIẾN PHÁP · '+String(f.cur.kind||'').toUpperCase(),tx,cy+bh*.16,W*.38,12,'#f1d9ae');ctx.restore();for(const y of [top,top+bh]){ctx.strokeStyle='#d9a955';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}ctx.restore();}
function controls(){const tools=document.querySelector('.battle-tools');if(!tools||tools.querySelector('[data-nl-r51-mode]'))return;const b=document.createElement('button');b.type='button';b.className='dark-button';b.dataset.nlR51Mode='1';const sync=()=>{b.textContent=mode==='adaptive'?'Chiến pháp: Chuẩn':mode==='cinematic'?'Chiến pháp: Điện ảnh':'Chiến pháp: Nhanh';};sync();b.addEventListener('click',()=>{mode=mode==='adaptive'?'cinematic':mode==='cinematic'?'fast':'adaptive';flow=null;if(battle)battle.next=Math.min(battle.next,Date.now()+Math.max(170,1100/battle.speed));sync();});tools.append(b);}
// Native scheduler continues to own the next action; only its display deadline is extended.
drawScene=function(now){if(!battle)return originals.scene.apply(this,arguments);controls();const f=update(now);if(!f||now-f.start>=f.duration){const c=document.getElementById('battle-canvas');if(c)delete c.dataset.nlR51Phase;return originals.scene.apply(this,arguments);}const p=frame(f,now),c=document.getElementById('battle-canvas');const result=originals.scene.call(this,f.cur.time+p.native);if(c){const ctx=c.getContext('2d');if(p.phase==='cutin')cutin(ctx,c,f,p.t);else markers(ctx,f);c.dataset.nlR51Phase=p.phase;}return result;};
drawBattle=function(now){const f=update(now);if(f&&now-f.start<f.duration&&(!battle.replay||battle.playing))battle.next=Math.max(battle.next,Date.now()+Math.max(0,f.duration-(now-f.start)));const result=originals.battle.apply(this,arguments);const next=flow;if(battle&&next&&next.cur===battle.current&&now-next.start<next.duration&&(!battle.replay||battle.playing))battle.next=Math.max(battle.next,Date.now()+Math.max(0,next.duration-(now-next.start)));return result;};
window.__NL_R51_FINAL_DURATION__=()=>flow?.cur===battle?.current?flow.duration:0;
if(window.__P2_ENABLE_QA__)window.__NL_R51_QA__=Object.freeze({state:()=>flow?{actor:flow.cur.attacker.id,slot:flow.cur.attacker.slot,team:flow.cur.attacker.team,skill:flow.cur.skill,targets:flow.cur.hits.map(h=>[h.target?.team,h.target?.slot]),...frame(flow,performance.now())}:null,mode:()=>mode,chooseArt:choose,artIdentity,captureAt:(offset)=>{const f=update(performance.now());if(!f)throw Error('No actual native cinematic');drawScene(f.start+offset);const c=document.getElementById('battle-canvas');return {phase:c.dataset.nlR51Phase,art:f.art,actor:f.cur.attacker.id,skill:f.cur.skill,targets:f.cur.hits.map(h=>[h.target?.team,h.target?.slot]),png:c.toDataURL('image/png')};}});
})();
