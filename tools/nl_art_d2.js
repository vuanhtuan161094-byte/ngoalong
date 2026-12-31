// === NL-ART-D2-V1: native battle presentation, no game-state writes ===
(()=>{
'use strict';
// Expose only immutable display fields to the separate fixed-window art script.
window.__NL_ART_CATALOG__=Object.freeze(Object.fromEntries(Object.entries({...Object.fromEntries(NL_HERO207_ROWS.map(h=>[h.id,h])),...HEROES}).map(([id,h])=>[id,Object.freeze({name:h.name,faction:h.faction,type:h.type,role:h.role,skill:typeof h.skill==='string'?h.skill:''})])));
window.__NL_ART_MAP_CATALOG__=Object.freeze(Object.fromEntries(NL_CONTENT_C.maps.map(m=>[m.id,Object.freeze({name:m.name,level:m.sourceLevel})])));
// R11: the native game runs in a closed IIFE; the later Royal presentation
// script cannot read its lexical data. Expose bounded, detached display
// projections, not the catalogue, game, battle or any transaction function.
const raidCampaign=NL_GAME_DATA.campaign;
const raidStages=new Map(raidCampaign.encounters.map(e=>[e.stage,e]));
const raidNpcs=new Map(raidCampaign.npcs.map(n=>[n.id,n]));
const raidMaps=new Map(NL_CONTENT_C.maps.map(m=>[String(m.id),m]));
const raidNameKey=v=>String(v||'').normalize('NFC').trim();
let raidAliasesByName=null;
const raidSeenBattles=new WeakSet();
window.__NL_RAID_PRESENTATION__=Object.freeze({
 bossStages:Object.freeze(raidCampaign.encounters.filter(e=>e.boss===true).map(e=>e.stage)),
 classicStage(stage){
  const e=raidStages.get(Number(stage)),n=e&&raidNpcs.get(e.npcId);if(!e||!n)return null;
  const explicit=(n.units||[]).find(u=>u.heroId&&raidNameKey(u.nameOverride)===raidNameKey(n.name))?.heroId||null;
  return Object.freeze({stage:e.stage,boss:e.boss===true,npc:Object.freeze({id:n.id,name:n.name,heroId:explicit})});
 },
 mobileNpc(mapId,npcId){
  const n=raidMaps.get(String(mapId))?.npcs?.find(x=>String(x.id)===String(npcId));if(!n)return null;
  return Object.freeze({id:n.id,name:n.name,boss:n.boss===true,level:n.level,
   sourceFormationIncomplete:!!n.sourceFormationIncomplete,
   source:Object.freeze({level:n.source?.level,troops:n.source?.troops,power:n.source?.power}),
   units:Object.freeze((n.units||[]).map(u=>Object.freeze({slot:u.slot,name:u.name,role:u.role,sourceTroopId:u.sourceTroopId,sourceTroopType:u.sourceTroopType,sourceHp:u.sourceHp,provenance:u.provenance})))});
 },
 heroAlias(name){
  if(!raidAliasesByName){
   raidAliasesByName=new Map();const source=NL_CONTENT_C.mobileHeroSource,byId=new Map();
   for(const [runtimeId,sid] of Object.entries(source?.runtimeAliases||{})){
    const key=String(sid),ids=byId.get(key)||[];ids.push(runtimeId);byId.set(key,ids);
   }
   for(const [id,entry] of Object.entries(source?.index||{})){
    const key=raidNameKey(entry.name),ids=byId.get(id)||[];if(!key)continue;
    raidAliasesByName.set(key,raidAliasesByName.has(key)||ids.length!==1?null:ids[0]);
   }
  }
  return raidAliasesByName.get(raidNameKey(name))||'';
 },
 takeCampaignEntry(){
  // One-shot presentation receipt; not a combat or Save receipt.
  const b=battle;
  if(!b||typeof b!=='object'||b.mode!=='campaign'||b.replay||b.finished||(b.nlContentC&&b.nlContentC.kind!=='npc')||raidSeenBattles.has(b))return false;
  raidSeenBattles.add(b);return true;
 }
});
// Keep the exact encoded assets offline, but do not request battle images
// until a visible consumer asks for them. The cache keeps native Image objects.
const pendingImageSources=new WeakMap();
let imageRequests=0;
function deferredImage(src){
 const im=new Image();
 pendingImageSources.set(im,src);
 return im;
}
function requestImage(im){
 if(im&&pendingImageSources.has(im)){
  const src=pendingImageSources.get(im);
  pendingImageSources.delete(im);
  im.src=src;
  imageRequests++;
  const timing=window.__NL_BOOT_TIMING__;
  if(timing&&timing.readyMs===null)timing.spriteImagesRequested=imageRequests;
 }
 return im;
}
if(window.__NL_BOOT_TIMING__)window.__NL_BOOT_TIMING__.spriteImagesRequested=0;
const source=__NL_D2_SHEETS__, sheets=new Map();
for(const [id,src] of Object.entries(source))sheets.set(id,deferredImage('data:image/svg+xml;base64,'+src));
const fx=deferredImage('data:image/svg+xml;base64,'+__NL_D2_FX__);
// D4: original P41/P5 raster sprites are used for four family groups; the
// specialist R06 spear, support and war-drum art remains identifiable.
const raster=__NL_D4_RASTER__;
// Optional, local-only source atlas preview. Canonical/public builds contain none.
const privateAtlases=new Map();
for(const [id,a] of Object.entries(raster.privateWly2||{}))privateAtlases.set(id,{...a,im:deferredImage('data:image/png;base64,'+a.png)});
const wly2=raster.wly2||{},sourceTroops=wly2.soldiers||{},sourceEffects=wly2.effects||{};
const nativeSourceVfx=/*NL_WLY2_VFX_MAPPING*/null;
const nativeVfxFullscreen=new WeakMap();
function nativeVfxPlan(ev){const key=vfxKey(ev?.skill);return nativeSourceVfx?.combatOnly?.adaptations?.[key]||nativeSourceVfx?.crosswalk?.[key]||null;}
const heroVfxPlanCache=new WeakMap();
function heroVfxQuality(ev){
 const u=ev?.attacker||{},live=u.team==='p'&&!battle?.replay&&!u.nlClassicWebUnit&&!u.branch&&!u.r03Branch;
 const rank=u.nlMobileHero?.quality??(live?game.nlContentC?.mobileHeroRanks?.[u.id]:null);
 return Number.isInteger(rank)&&rank>=1&&rank<=8?rank:0;
}
function heroVfxPlan(ev,profile,kind){
 if(!ev?.skill)return null;
 const role=['heal','support'].includes(kind)?kind:'damage',cfg=nativeSourceVfx?.heroSkillVisual;
 if(!cfg)return null;
 profile=simpleRoleProfile(profile,kind);
 const key=vfxKey(ev.skill),q=heroVfxQuality(ev),cache=heroVfxPlanCache.get(ev)||new Map(),ck=profile+':'+role+':'+q;
 if(cache.has(ck))return cache.get(ck);
 heroVfxPlanCache.set(ev,cache);
 const pool=cfg.pools[profile]||cfg.pools[role==='heal'?'heal':role==='support'?'morale':'blade'];
 const authored=cfg.recipes[key],existing=nativeVfxPlan(ev);
 const old=existing&&existing.review!=='HOLD_VISUAL_MISMATCH'&&(!existing.role||existing.role===role)?existing:null;
 const pick=(xs,n)=>xs[((n%xs.length)+xs.length)%xs.length];
 const cell=art6.skills?.[key],seed=Array.isArray(cell)?cell[0]:Array.from(key).reduce((n,ch)=>(Math.imul(n,31)+ch.codePointAt(0))>>>0,0),match=authored?.profile===profile;
 const charge=match?authored.charge:pick(pool.charge,seed),cast=match?authored.cast:pick(pool.cast,seed+(authored?.path||0)),impact=match?authored.impact:pick(pool.impact,Math.floor(seed/pool.cast.length)+(authored?.spread||0));
 const clip=tx=>({tx,classification:'PROJECT_COMPOSED_SKILL'});
 let plan=old?{...old,charge:clip(charge)}:{id:null,role,classification:'PROJECT_COMPOSED_SKILL',charge:clip(charge),cast:clip(cast),impacts:[clip(impact)]};
 const area=cfg.area[key];
 if(!old&&area&&role==='damage'&&area[0]===profile)plan={...plan,cast:clip(area[1]),impacts:[{...clip(area[2]),full:true,minTargets:3,singleTx:area[3]}]};
 plan={...plan,key,profile,quality:q,visualScale:cfg.quality.scale[q]||1,authored:!!authored,identityMark:!old};
 cache.set(ck,plan);return plan;
}
function nativeVfxPhase(ev,phase,kind,opts,timing,profile){
 if(opts.cue)return null;
 const plan=heroVfxPlan(ev,profile,kind);if(!plan)return null;
 const present=clip=>clip&&sourceEffects[clip.tx];
 const info={skillId:plan.id,quality:plan.quality,visualScale:plan.visualScale,identityMark:plan.identityMark,planKey:plan.key};
 if(phase===0){
  for(const clip of [plan.charge,plan.cast,...plan.impacts])if(present(clip)){atlasImage(clip.tx,sourceEffects[clip.tx]);nativeHdImage(clip.tx);}
  return present(plan.charge)?{...plan.charge,...info,clipT:timing.t}:null;
 }
 if(phase===1&&present(plan.cast))return {...plan.cast,...info,clipT:timing.t};
 if(phase>=2){
  const impacts=plan.impacts.filter(present);
  if(impacts.length){
   const t=timing.t*impacts.length,i=Math.min(impacts.length-1,Math.floor(t)),clip=impacts[i];
   const full=!!clip.full&&(!clip.minTargets||opts.damageTargets>=clip.minTargets)&&kind!=='heal'&&kind!=='support';
   return {...clip,...info,tx:!full&&clip.singleTx?clip.singleTx:clip.tx,full,clipT:clamp(t-i,0,1)};
  }
 }
 return null;
}

// Canonical source registry is immutable; avoid allocating its key array per coordinate.
const sourceTroopCount=Object.keys(sourceTroops).length;
const atlasImages=new Map();
const premium48=raster.premium48||null,premiumArt=window.NLPremium48Art;

 // Exact original project-owned Mobile troop assets. Same native event and
 // same formation geometry as PREMIUM48; keep all other IDs on existing art.
 const art6=window.__NL_C6__;
 const originalChibi={...raster.originalChibi};
 for(const [sid,row] of Object.entries(art6.models)){
  const old=originalChibi[sid];
  if(old&&old.pack!=='DTA02')throw Error('C6 collision '+sid);
  const base=old||{id:'c6_'+sid,sourceId:sid,pack:'C6',family:sid==='86'?'archer':sid==='199'?'spear':'cavalry',cell:[320,320],pivot:[160,300]};
  originalChibi[sid]={...base,frames:{...base.frames,...row.frames},nativeRects:row.rects,nativeFrameSizes:Object.fromEntries(Object.keys(row.frames).map(key=>[key,[320,320]]))};
 }
 // One bounded visual layer per active unit. Never add events or infer targets.
 const vfxKey=value=>String(value||'').split(' · ')[0].trim().normalize('NFC').toLowerCase();
 // Catalogue coverage is separate from the 583 authored C9 cells.
 // Lazy build only when a catalogue/inspection is requested, not at boot.
 let npcVfxCatalogue=null;
 function npcVfxCoverage(){
  if(npcVfxCatalogue)return npcVfxCatalogue;
  const names=new Map();
  function scan(o,where){
   if(!o||typeof o!=='object')return;
   if(Array.isArray(o)){for(const x of o)scan(x,where);return;}
   for(const [k,v] of Object.entries(o)){
    if(k==='skill'&&v){const name=typeof v==='string'?v:v.name||v.tag,key=vfxKey(name);
     if(key){let row=names.get(key);if(!row){row={key,name,count:0,source:'campaign-catalogue',exactCell:!!art6.skills?.[key],first:where};names.set(key,row);}row.count++;}
    }
    if(v&&typeof v==='object')scan(v,where);
   }
  }
  for(const m of NL_CONTENT_C.maps||[])for(const n of m.npcs||[])scan(n,{mapId:m.id,npcId:n.id});
  npcVfxCatalogue=names;return names;
 }
 const castStyles=new WeakMap();
 function skillStyle(ev){
  if(!ev?.skill)return null;
  if(castStyles.has(ev))return castStyles.get(ev);
  const key=vfxKey(ev.skill),recipe=art6.skills?.[key];
  if(!Array.isArray(recipe))return null;
  const actor=ev.attacker||{},hero=actor.id;
  const live=actor.team==='p'&&!battle?.replay&&!actor.nlClassicWebUnit&&!actor.branch&&!actor.r03Branch;
  const rank=actor.nlMobileHero?.quality??(live?game.nlContentC?.mobileHeroRanks?.[hero]:null);
  const q=Number.isInteger(rank)&&rank>=1&&rank<=8?rank:0;
  const awake=live?game.heroDevelopment?.heroes?.[hero]?.awakening:null;
  const stage=awake?.gold?3:awake?.orange?2:live&&game.nlClassicAdvanced?.growth?.[hero]?.awakened?1:0;
  const [tile,motif,path,spread]=recipe,bank='V'+Math.floor(tile/121);
  const style={key,q,stage,tile,motif,path,spread,bank,index:tile%121};
  castStyles.set(ev,style);
  return style;
 }
 function drawSkillLayer(ctx,v,phase,pos,kind,secondary,compact=false){
  if(phase<0||phase>3||!v.ev?.skill)return false;
  const casting=phase<2;
  if(casting?!v.actor:(!v.hit||secondary&&v.elapsed>=800))return false;
  const style=skillStyle(v.ev);
  if(!style)return false;
  const {bank,index,path,spread,q,stage}=style,a=art6.fx[bank],id='skill_'+bank;
  if(!a||!ready(atlasImage(id,a)))return false;
  const clock=spriteTiming(v.elapsed,phase,!casting&&secondary);
  if(compact){
   // Exact C9 mark during the short release only. No ritual lines, extra
   // geometric master, or added glow. Rank/awakening varies the mark subtly.
   const calm=kind==='heal'||kind==='support',t=clock.t,base=calm?48:62;
   const size=base*(.88+.12*Math.sin(Math.PI*t))*(1+q*.012+stage*.025);
   ctx.save();ctx.translate(pos.x,pos.y-23);ctx.scale(v.ev.attacker?.team==='e'?-1:1,1);
   ctx.globalAlpha*=clock.alpha*.70;
   const drawn=atlasCel(ctx,id,a,index,0,size*.5,size,size);ctx.restore();
   if(drawn&&window.__P2_ENABLE_QA__)metrics.lastSkillLayer={...style,phase,compact:true};
   return drawn;
  }
  const t=clock.t,pi=Math.PI,tau=pi*2,pulse=Math.sin(t*pi);
  const calm=kind==='heal'||kind==='support',sign=v.ev.attacker?.team==='e'?-1:1;
  const crowded=(v.ev.hits?.length||0)>3;
  const size=(casting?phase===0?75:109:calm?98:127)*(crowded&&!casting?.86:1);
  ctx.save();ctx.translate(pos.x,pos.y+(casting?-38:-35));ctx.scale(sign,1);
  ctx.globalAlpha*=clock.alpha*(casting?phase===0?.55:.86:calm?.5:.87);
  // Stage-specific geometry: focus, split wings, orbit, triple blades,
  // dual rings, crossing lances, expanding crown, eight-point formation.
  const radius=size*(.29+.12*(casting?1-t:t));
  ctx.save();
  ctx.rotate((casting?-1:1)*t*(.32+spread*.15));ctx.lineWidth=1.4;
  ctx.strokeStyle=calm?'#aeffda':'#ffe7a0';ctx.fillStyle='#fffbdf';
  if(q>=2){
   const count=[0,0,2,3,4,2,3,6,8][q];
   for(let i=0;i<count;i++){
    ctx.rotate(tau/count);ctx.beginPath();
    if(q===3||q===5||q===8)ctx.arc(0,0,radius,-.2,pi/count);
    if(q===2||q===6||q===7){ctx.moveTo(radius*.58,0);ctx.quadraticCurveTo(radius,-13,radius*1.25,0);ctx.lineTo(radius,-3)}
    if(q===4||q===5||q===8){ctx.moveTo(radius-7,-5);ctx.lineTo(radius+7,0);ctx.lineTo(radius-7,5)}
    ctx.stroke();
    if(q>=5){ctx.beginPath();ctx.arc(radius,0,2+pulse,0,tau);ctx.fill()}
   }
  }
  if(stage){
   ctx.rotate(-t*pi);ctx.strokeStyle='#fff7cc';
   for(let i=0;i<stage+2;i++){
    ctx.rotate(tau/(stage+2));ctx.beginPath();
    ctx.moveTo(radius*.8,0);ctx.bezierCurveTo(radius,-19,radius*1.45,-6,radius*1.35,0);
    ctx.quadraticCurveTo(radius,17,radius*.8,0);ctx.stroke();
   }
   if(stage===3){ctx.beginPath();ctx.ellipse(0,0,radius*1.34,radius*.62,0,0,tau);ctx.stroke()}
  }
  ctx.restore();
  const travel=casting?1-t:Math.pow(1-t,3),d=travel*size*(.13+.035*spread);
  if(calm&&!casting)ctx.translate(0,-t*14);
  else switch(path){
   case 0:ctx.translate(-d,0);break;
   case 1:ctx.translate(-d,d);ctx.rotate(-.48*travel);break;
   case 2:ctx.translate(0,-d);break;
   case 3:ctx.translate(0,d);break;
   case 4:ctx.rotate(.84*travel);break;
   case 5:ctx.translate(d*Math.cos(t*tau),-d*Math.sin(t*tau));break;
   case 6:ctx.translate(-d,-pulse*13);break;
   case 7:ctx.rotate(-.65*travel);ctx.translate(d*.4,-d);break;
  }
  // Shared C9 motion envelope for every registered cell: anticipation,
  // release acceleration, contact expansion and a soft dissipating echo.
  // One extra source-cel draw at release/contact only; no new atlas bytes.
  const ease=t*t*(3-2*t),burst=1-Math.pow(1-t,3);
  const scale=(phase===0?.58+.42*ease:phase===1?.78+.22*burst:phase===2?.82+.25*burst:1.07+.16*ease)*(1+q*.012+stage*.024);
  ctx.scale(scale,scale);
  if((phase===1||phase===2)&&clock.alpha>.12){
   ctx.save();ctx.globalAlpha*=.22*(1-t);ctx.globalCompositeOperation='screen';
   const halo=size*(1.14+.14*burst);
   ctx.translate(-Math.min(12,d*.55),calm?-4:-3);
   atlasCel(ctx,id,a,index,0,halo/2,halo,halo);ctx.restore();
  }
  const drawn=atlasCel(ctx,id,a,index,0,size/2,size,size);
  ctx.restore();
  if(drawn&&window.__P2_ENABLE_QA__)metrics.lastSkillLayer={...style,phase};
  return drawn;
 }
 const c6Fx=(ctx,v,k,phase,pos,skill,secondary,profile)=>{
  const cast=skill&&v.actor&&phase===1&&(k==='heal'||k==='support');
  if(!cast&&(!v.hit||phase<2||k==='heal'||k==='support'||(secondary&&v.elapsed>=800)))return false;
  const actor=v.ev?.attacker,raw=String(v.ev?.skill||'').split(' · ')[0].trim().normalize('NFC').toLowerCase();
  let id=null,offset=0;
  if(!skill&&k==='physical'&&actor&&!actor.nlMobileElite&&!actor.nlClassicWebUnit&&!actor.branch&&!actor.r03Branch)id=art6.impact[actor.nlMobileTroop?.id??actor.nlMobileSource?.troopId];
  if(skill){
   const match=[/thanh long/,/hỏa phượng|phượng hoàng/,/bạch hổ/,/huyền vũ/,/thần thương|thiên thương/,/thiên kiếm|vạn kiếm/,/khôi lỗi/,/thủy long/,/phong ấn/].findIndex(re=>re.test(raw));
   const sig=art6.signatures?.[raw];
   if(cast&&!Number.isInteger(sig))return false;
   if(Number.isInteger(sig)){id='SIG';offset=sig;}
   else if(match>=0){id='AURA';offset=match;}
   else if(/trảo kích|sóng âm|đóng băng|linh thú vồ/.test(raw)){id='FX0';offset=(/trảo kích/.test(raw)?1:/sóng âm/.test(raw)?2:/đóng băng/.test(raw)?3:0)*16;}
   else if(/phá giáp/.test(raw)){id='FX1';offset=48;}
   else if(/phản kích/.test(raw)){id='FX2';offset=16;}
   else if(/linh năng bộc phát/.test(raw)){id='FX3';offset=48;}
  }
  if(!id)return false;
  const a=art6.fx[id],timing=spriteTiming(v.elapsed,phase,secondary),spirit=id==='AURA'||id==='SIG';
  const index=offset+(spirit?0:Math.min(15,Math.floor(timing.t*16))),size=(spirit?162:skill?144:102)*timing.scale;
  ctx.save();ctx.globalAlpha*=timing.alpha;ctx.translate(pos.x,pos.y+28);
  if(actor?.team==='e')ctx.scale(-1,1);
  if(id==='SIG'){
   const t=timing.t;
   // Pivot around the impact centre, leaving unit positions and hit timing alone.
   ctx.translate(0,-size/2);
   if(offset===13||offset===14)ctx.rotate((offset===13?-1:1)*t*Math.PI*1.5);
   if(offset===11||offset===15)ctx.translate(28*(t-0.35),34*(t-0.35));
   const scale=.72+.28*Math.min(1,t*4)+.08*Math.sin(t*Math.PI);
   ctx.scale(scale,scale);
   ctx.translate(0,size/2);
  }
  const drawn=atlasCel(ctx,'C6_'+id,a,index,0,0,size,size);
  ctx.restore();
  if(drawn&&window.__P2_ENABLE_QA__)metrics.lastC6={id,index,profile};
  return drawn;
 };
 const originalImages=new Map();
 const directCombatMasterCache=new Map(),directCombatMasterDraws={};
 // Sources and decoded Image objects are immutable after initialization.
 // Cache only successful full-pose dimension validation. An incomplete decode
 // remains eligible for retry; no fallback or frame substitution is introduced.
 // Instantiate just the requested master pose; retain every encoded source.
 // Positive validation applies to the immutable decoded frame object.
 const validatedDirectFrames=new WeakSet();
 function directCombatMaster(m,pose){
  const bank=m.verifiedCoreMaster||m.directCombatMaster,value=bank?.[pose];
  if(!value)return null;
  const sid=String(m.sourceId);
  let images=directCombatMasterCache.get(sid);
  if(!images){images=Object.create(null);directCombatMasterCache.set(sid,images);}
  let frame=images[pose];
  if(!frame){frame={...value,im:deferredImage('data:image/png;base64,'+value.png)};images[pose]=frame;}
  if(validatedDirectFrames.has(frame))return frame;
  if(!ready(frame.im)||frame.im.naturalWidth!==frame.size[0]||frame.im.naturalHeight!==frame.size[1])return null;
  validatedDirectFrames.add(frame);return frame;
 }
 // Release references to inactive HD decode banks only on a new native
 // battle; never evict a pose in the active fight. Browser owns reclamation.
 function trimInactiveDirectMasters(next){
  if(!next||!Array.isArray(next.p)||!Array.isArray(next.e))return;
  const active=new Set([...next.p,...next.e].map(u=>originalModel(u)?.sourceId).filter(id=>id!=null).map(String));
  for(const id of directCombatMasterCache.keys())if(!active.has(id))directCombatMasterCache.delete(id);
 }

 function originalImageSet(model){
  const sid=String(model.sourceId);
  if(!originalImages.has(sid)){
   const images={};
   for(const [pose,data] of Object.entries(model.frames))images[pose]=deferredImage('data:image/'+(model.format==='webp'?'webp':'png')+';base64,'+data);
   originalImages.set(sid,images);
  }
  return originalImages.get(sid);
 }
 function originalModel(u){
  if(!u||u.nlMobileElite?.id!=null||u.nlClassicWebUnit||u.r03Branch||u.branch)return null;
  const sid=String(u.nlMobileTroop?.id??u.nlMobileSource?.troopId??'');
  return Object.prototype.hasOwnProperty.call(originalChibi,sid)?originalChibi[sid]:null;
 }
 // Display-only derivative. Combat pack, originalModel and pose selection are unchanged.
 window.__NL_TROOP_DISPLAY_IMAGE__=id=>{
  const sid=String(id??''),m=raster.troopDisplay?.[sid];
  if(!m||m.sourceId!==sid||!['master-display-id','hd-derivative-display-id'].includes(m.binding))return null;
  return {src:'data:image/png;base64,'+m.frames.idle_00,sourceId:sid,modelId:m.modelId,pack:m.pack,
   binding:m.binding,masterSha256:m.masterSha256||null,sourceDerivativeSha256:m.sourceDerivativeSha256||null,
   sha256:m.sha256,dimensions:[...m.dimensions],crop:[...m.crop]};
 };
 // R8: exact original Idle raster, never borrowed from another ID.
 window.__NL_TROOP_ORIGINAL_IMAGE__=id=>{
  const m=originalModel({nlMobileTroop:{id:String(id??'')}});
  return m&&m.frames.idle_00?{src:'data:image/'+(m.format==='webp'?'webp':'png')+';base64,'+m.frames.idle_00,sourceId:String(m.sourceId),pack:m.pack,binding:'original-source-id'}:null;
 };
 const originalCell=m=>m.cell||[128,128];
 const validatedOriginalModels=new WeakSet();
 function originalReady(m){
  if(!m)return false;
  // At 5v5, the same complete pose bank was revalidated for each of the
  // 90 soldiers on every frame. Keep exact source/dimension checks on first
  // successful decode, then reuse the positive receipt for this model.
  if(validatedOriginalModels.has(m))return true;
  const entries=Object.entries(originalImageSet(m));
  entries.forEach(([,im])=>requestImage(im));
  const valid=entries.length===Object.keys(m.frames).length&&entries.every(([pose,im])=>{
   const [w,h]=m.nativeFrameSizes?.[pose]||originalCell(m);
   return ready(im)&&im.naturalWidth===w&&im.naturalHeight===h;
  });
  if(valid)validatedOriginalModels.add(m);
  return valid;
 }
 function originalPose(m,v,now,offset){
  const frames=m.frames,t=Number.isFinite(v.elapsed)?v.elapsed:0;
  if(v.action==='disappear'&&frames.death)return 'death';
  if(v.action==='hit'&&frames.hit)return 'hit';
  if(v.actor){
   if(t<220&&frames.attack_anticipation)return 'attack_anticipation';
   if(t>=220&&t<650){if(v.action==='skill'&&frames.skill)return 'skill';return frames.attack_contact?'attack_contact':'idle_00';}
   if(t>=650&&frames.attack_recovery)return 'attack_recovery';
  }
  return frames.idle_01&&Math.floor(now/330+offset)%2?'idle_01':'idle_00';
 }
 // Read-only scale registry measured from the exact retained sprite pixels.
 // A pose has one target height, independent of HD/derivative/atlas decoding.
 const troopScaleLock=/*NL_TROOP_SCALE_LOCK*/null;
 const troopScaleStats={original:0,premium:0,source:0,legacy:0,hd:0,derivative:0,poses:{},units:{}};
 function scaleReceipt(u,pose,source,height){
  if(!window.__P2_ENABLE_QA__)return;
  troopScaleStats[source]=(troopScaleStats[source]||0)+1;
  troopScaleStats.poses[pose]=(troopScaleStats.poses[pose]||0)+1;
  const id=String(u?.sourceId??u?.id??'unknown'),key=id+':'+pose;
  const row=troopScaleStats.units[key]||=( {id,pose,draws:0,min:height,max:height,sources:{}} );
  row.draws++;row.min=Math.min(row.min,height);row.max=Math.max(row.max,height);row.sources[source]=(row.sources[source]||0)+1;
 }
 function lockedOriginalPose(m,v,now,offset){
  const pose=originalPose(m,v,now,offset);
  return troopScaleLock?.original?.[String(m.sourceId)]?.poses?.[pose]||null;
 }
 function premiumLockedPaint(ctx,model,original,v,x,y,height,offset,now,team,motion){
  const row=troopScaleLock?.premium?.[model.id],m=motion||premiumArt.motion(v,now,offset,team),f=row?.frames?.[m.frame];
  if(!f||!Number.isFinite(f.raw)||f.raw<=0)return premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y,height,offset,now,team,m);
  // Use the exact assigned troop's target even on a temporary family atlas.
  // Motion is not scaled, and the shared 3x3 points remain unchanged.
  const exact=original&&lockedOriginalPose(original,v,now,offset);
  const desired=exact?.bodyTarget??f.bodyTarget??f.target,k=desired/(f.bodyRaw||f.raw),adjusted=height*k;
  const drawn=premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y-adjusted*f.bottom,adjusted,offset,now,team,m);
  if(drawn)scaleReceipt(original||model,m.frame?'attack_contact':'idle_00','premium',desired);
  return drawn;
 }
 function warmCombatTroops(b){
  if(!b||b.mode==='cltq')return;
  requestImage(premiumImage);
  for(const u of [...(b.p||[]),...(b.e||[])]){
   const m=originalModel(u);
   if(m){originalReady(m);directCombatMaster(m,'idle_00');directCombatMaster(m,'attack_contact');}
   const id=sourceTroopId(u,family(u));if(sourceTroops[id])atlasImage(id,sourceTroops[id]);
  }
 }
 function originalPaint(ctx,m,v,x,y,h,offset,now,team,scaleMode='battle',sharedMotion=null){
  const locked=scaleMode==='battle'&&insideCombatPaint&&troopScaleLock;
  if(!locked)h*=m.displayScale?.[scaleMode]||1;
  if(!originalReady(m))return null;
  const pose=originalPose(m,v,now,offset),im=originalImages.get(m.sourceId)[pose],motion=sharedMotion||premiumArt.motion(v,now,offset,team),dir=team==='e'?-1:1;
  ctx.save();ctx.translate(x+motion.x,y+motion.y);ctx.scale(dir,1);
  if(v.action==='disappear'&&!m.frames.death){ctx.rotate(motion.angle);ctx.globalAlpha*=motion.alpha;}
  if(motion.flash&&!m.frames.hit)ctx.filter='brightness(1.55) saturate(.8)';
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const [sw,sh]=originalCell(m),[px,py]=m.pivot||[64,121];
  const master=directCombatMaster(m,pose);
  const geometry=locked?troopScaleLock.original?.[String(m.sourceId)]?.poses?.[pose]:null;
  if(master){const [dx,dy,dw,dh]=geometry?.hd||master.rect;ctx.drawImage(master.im,h*dx,h*dy,h*dw,h*dh);
   if(window.__P2_ENABLE_QA__){const counts=directCombatMasterDraws[m.sourceId]||=(Object.create(null));counts[pose]=(counts[pose]||0)+1;if(geometry){troopScaleStats.hd++;scaleReceipt(m,pose,'original',geometry.bodyTarget??geometry.target);}}
  }
  else if(geometry){const [dx,dy,dw,dh]=geometry.base;ctx.drawImage(im,h*dx,h*dy,h*dw,h*dh);if(window.__P2_ENABLE_QA__){troopScaleStats.derivative++;scaleReceipt(m,pose,'original',geometry.bodyTarget??geometry.target);}}
  else if(m.nativeRects?.[pose]){const [dx,dy,dw,dh]=m.nativeRects[pose];ctx.drawImage(im,h*dx,h*dy,h*dw,h*dh);}
  else ctx.drawImage(im,-h*px/sw,-h*py/sh,h,h);
  ctx.restore();return pose;
 }

const premiumImage=premium48?deferredImage('data:image/webp;base64,'+premium48.webp):null;
const premiumModel=u=>premiumArt?.resolve(premium48,u)||null;
const premiumReady=()=>!!premium48&&!!premiumArt&&ready(premiumImage)&&premiumImage.naturalWidth===premium48.cols*premium48.cell[0]&&premiumImage.naturalHeight===premium48.rows*premium48.cell[1];

// SPRITE RECOVERY: ordinary Mobile IDs and Elite appearance IDs are separate.
// This is a read-only presentation receipt; never owns native assignment or combat.
function resolvedTroopArtIdentity(u,{preferOriginal=false}={}){
 const model=premiumModel(u),original=originalModel(u);
 if(preferOriginal&&original)return {binding:'original-source-id',modelId:original.id,sourceId:String(original.sourceId),pack:original.pack,ready:ready(originalImageSet(original).idle_00)};
 if(!model)return null;
 if(original&&originalReady(original))return {binding:'original-source-id',modelId:original.id,sourceId:String(original.sourceId),pack:original.pack,ready:true};
 const elite=model.sourceAppearanceId!=null;
 return {binding:elite?'elite-source-id':'premium-source-family-tier',modelId:model.id,sourceId:elite?String(model.sourceAppearanceId):String(u?.nlMobileTroop?.id??u?.nlMobileSource?.troopId??''),pack:'PREMIUM48',ready:premiumReady()};
}
window.__NL_TROOP_ART_IDENTITY__=resolvedTroopArtIdentity;
function troopArtReceipt(el,a){
 if(!el)return;
 for(const k of ['troopArtBinding','troopArtModel','troopArtSourceId'])delete el.dataset[k];
 if(a){el.dataset.troopArtBinding=a.binding;el.dataset.troopArtModel=a.modelId;el.dataset.troopArtSourceId=a.sourceId;}
}

// Static scouting preview: reuse the already decoded native battle artwork.
// Crop transparent padding once per model; no extra decoded atlas or animation.
const raidCropCache=new Map();
function raidCrop(im,key,sx,sy,sw,sh){
 if(raidCropCache.has(key))return raidCropCache.get(key);
 let bounds=[0,0,sw,sh];
 try{
  const c=document.createElement('canvas');c.width=sw;c.height=sh;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  if(ctx){
   ctx.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);
   const pixels=ctx.getImageData(0,0,sw,sh).data;
   let x0=sw,y0=sh,x1=-1,y1=-1;
   for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(pixels[(y*sw+x)*4+3]>20){
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   }
   if(x1>=x0&&y1>=y0){x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(sw-1,x1+2);y1=Math.min(sh-1,y1+2);bounds=[x0,y0,x1-x0+1,y1-y0+1];}
  }
 }catch(_){/* retain the whole native cell if pixel access is unavailable */}
 raidCropCache.set(key,bounds);return bounds;
}
window.__NL_RAID_TROOP_PREVIEW__=(canvas,{role,sourceId}={})=>{
 if(!canvas||!role)return null;
 const id=String(sourceId||''),unit=id?{troop:role,nlMobileTroop:{id}}:{troop:role};
 const original=originalModel(unit),model=original?null:premiumModel(unit);
 const im=original?originalImageSet(original).idle_00:model?premiumImage:null;
 if(!im)return null;
 const binding=original?'original-source-id':id?'premium-source-family-tier':'premium-family-representative';
 const identity={binding,modelId:original?.id||model.id,sourceId:id,pack:original?.pack||'PREMIUM48'};
 const draw=()=>{
  if(!ready(im))return;
  const [sw,sh]=original?[im.naturalWidth,im.naturalHeight]:premium48.cell;
  const index=original?0:model.frames[0].index,sx=original?0:index%premium48.cols*sw,sy=original?0:Math.floor(index/premium48.cols)*sh;
  if(!sw||!sh)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const [cx,cy,cw,ch]=raidCrop(im,binding+':'+(original?id:model.id),sx,sy,sw,sh);
  const inset=canvas.hasAttribute('data-combat-preview-id')?Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*.025)):4;
  const scale=Math.min((canvas.width-inset)/cw,(canvas.height-inset)/ch),w=cw*scale,h=ch*scale;
  if(canvas.hasAttribute('data-combat-preview-id')){
   canvas.dataset.combatSourceCrop=cw+'x'+ch;
   canvas.dataset.combatPreviewScale=scale.toFixed(3);
  }
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,sx+cx,sy+cy,cw,ch,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
  troopArtReceipt(canvas,identity);canvas.dataset.troopArtPack=identity.pack;canvas.dataset.raidFrameReady='1';
 };
 if(ready(im))draw();else {im.addEventListener('load',draw,{once:true});requestImage(im);}
 return {binding,id:original?id:model.id,modelId:identity.modelId,sourceId:id,pack:identity.pack};
};
// Reuse the existing raid preview painter for visible B03 static combat art.
function paintStaticCombatTroops(root=document){
 for(const c of root.querySelectorAll('canvas[data-combat-preview-id]')){
  if(!c.isConnected||!c.offsetWidth||c.dataset.combatPreviewRequested)continue;
  // Match the backing store to the visible square content box, not an
  // intermediate 160px canvas resampled a second time by CSS. Preserve art.
  const style=getComputedStyle(c),padding=k=>parseFloat(style[k])||0;
  const w=c.clientWidth-padding('paddingLeft')-padding('paddingRight');
  const h=c.clientHeight-padding('paddingTop')-padding('paddingBottom');
  if(Math.min(w,h)<4)continue;
  const dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  const side=Math.max(4,Math.round(Math.min(w,h)*dpr));
  c.width=side;c.height=side;
  const receipt=window.__NL_RAID_TROOP_PREVIEW__(c,{role:c.dataset.combatPreviewRole,sourceId:c.dataset.combatPreviewId});
  if(receipt){c.dataset.combatPreviewRequested='1';c.title=receipt.binding==='original-source-id'?'Chibi Combat đúng ID':'Model Combat dùng chung · '+receipt.modelId;}
  else {c.dataset.combatPreviewRequested='missing';c.title='Chưa có model Combat';c.setAttribute('aria-label',c.getAttribute('aria-label')+' · Chưa có model Combat');}
 }
}
window.__NL_PAINT_STATIC_COMBAT_TROOPS__=paintStaticCombatTroops;
function atlasImage(id,atlas){
 if(!atlas)return null;
 if(!atlasImages.has(id)){
  const im=deferredImage('data:image/webp;base64,'+atlas.webp);
  atlasImages.set(id,im);
  if(sourceTroops[id])im.addEventListener('load',scheduleBarracks,{once:true});
 }
 return requestImage(atlasImages.get(id));
}
// Awakening presentation consumes only these reviewed native atlas clips.
window.__NL_AWAKENING_ATLAS__=Object.freeze({
 get(id){
  if(!['txf_6_3','TX_sf_0146','TX_hit_0107','TX_juqi_BUFF'].includes(id))return null;
  const a=sourceEffects[id];if(!a)return null;
  return Object.freeze({image:atlasImage(id,a),cell:a.cell,cols:a.cols,frames:a.frames});
 }
});
// Only preload effects used by the current event adapter; the other source
// effects stay encoded and are decoded on demand, not during startup.
const mappedFxIds=['TX_juqi_BUFF','TX_sf_0104','TX_shiqi_BUFF','TX_sf_0106','TX_hit_0104','TX_hit_0106','TX_zhongdu_BUFF','TX_zhuoshao_BUFF','TX_hunluan_BUFF','TX_tiebi_BUFF','TX_xixue_BUFF','TX_yinyun_BUFF','TX_sf_0115','TX_hit_0115','TX_sf_0125','TX_hit_0125','TX_sf_0111','TX_hit_0111'];
// Source IDs describe presentation phases, not VNG skill identities. Numeric
// txf groups and card/UI effects are inventoried but not arbitrarily fired.
const fxStatus=Object.freeze({
 poison:'TX_zhongdu_BUFF',burn:'TX_zhuoshao_BUFF',confusion:'TX_hunluan_BUFF',
 guard:'TX_tiebi_BUFF',ward:'TX_tiebi_BUFF',ironwall:'TX_tiebi_BUFF',
 lifesteal:'TX_xixue_BUFF',stun:'TX_yinyun_BUFF',daze:'TX_yinyun_BUFF',
 focus:'TX_shifa_BUFF'
});
const extraFxIds=['TX_shifa_BUFF','TX_yayi_BUFF'];
// R3: visually reviewed source motifs (nine sheets, CI #137).
// These are original project presentation adaptations, not source skill-ID equivalences.
const semanticProfiles=Object.freeze(nativeSourceVfx?.combatOnly?.profiles||{"rage":["txf_96_2","TX_sf_0122","TX_hit_0122"],"fire":["txf_72_1","TX_skill_0027","TX_hit_1052"],"water":["txf_26_3","TX_skill_0019","TX_hit_0019"],"lightning":["txf_17_2","TX_sf_0138","TX_hit_1082"],"poison":["TX_sf_0147","txf_3_8","TX_hit_0147"],"heal":["txf_96_4","TX_hit_0107","TX_hit_0129"],"guard":["txf_0_10","TX_sf_0130","TX_hit_0130"],"strategy":["txf_6_3","TX_sf_0146","TX_hit_0146"],"curse":["TX_anji_BUFF","TX_sf_0020","TX_hit_0020"],"dragon":["txf_14_1","TX_skill_0015","TX_hit_0154"],"blade":["txf_0_1","TX_sf_0122","TX_hit_0152"],"arrow":["txf_16_9","TX_sf_0152","TX_hit_0157"],"charge":["txf_36_3","TX_sf_0108","TX_hit_0108"],"morale":["txf_0_0","TX_shiqi_BUFF","TX_shiqi_BUFF"]});
const liveFxIds=new Set([...mappedFxIds,...extraFxIds,...Object.values(semanticProfiles).flat(),...(nativeSourceVfx?.combatOnly?.selectedIds||[]),...Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review!=='HOLD_VISUAL_MISMATCH').flatMap(r=>[r.cast,...r.impacts].filter(Boolean).map(x=>x.tx))]);
const semanticCache=new WeakMap();
function semanticProfile(ev,f,k){
 if(!ev?.skill)return null;
 let cache=semanticCache.get(ev);if(!cache){cache=new Map();semanticCache.set(ev,cache);}
 const key=f+':'+k+':'+ev.skill;
 if(!cache.has(key))cache.set(key,semanticProfileRaw(ev,f,k));
 return cache.get(key);
}
function semanticProfileRaw(ev,f,k){
 // Project fallback descriptors append " · Hero name"; that is not the skill.
 const raw=String(ev.skill).trim().normalize('NFC'),suffix=' · '+String(ev.attacker?.name||'').trim().normalize('NFC');
 const name=(suffix.length>3&&raw.endsWith(suffix)?raw.slice(0,-suffix.length):raw).toLowerCase();
 const token=words=>new RegExp('(^|[^\\p{L}])(?:'+words+')(?=$|[^\\p{L}])','u').test(name);
 if(k==='heal')return 'heal';
 if(!k&&token('hồi xuân|hồi phục|trị liệu|tử sanh|cứu viện'))return 'heal';
 if(/nộ sát|cuồng nộ|bạo nộ/.test(name))return 'rage';
 if(token('hỏa|liệt diễm|phần thiên|thiêu|đại viêm đế'))return 'fire';
 if(token('lôi|sấm|sét'))return 'lightning';
 if(token('băng|hàn|thủy|sóng'))return 'water';
 if(token('kịch độc|độc tố|độc công|độc khí|độc vụ|độc vũ|trúng độc|nhiễm độc|ôn dịch')||name==='độc')return 'poison';
 if(/thanh long|thiên long|ngân long|bạch long|đằng long|xích long|long ngâm|long kích|long uy/.test(name))return 'dragon';
 if(/thiết bích|hộ thể|hộ chủ|thủ hộ|bảo hộ|kim cương|phòng ngự/.test(name))return 'guard';
 if(/hỗn loạn|nguyền|mê hoặc|ám chú/.test(name))return 'curse';
 if(/bát quái|kỳ môn|thiên cơ|mưu|trận pháp/.test(name))return 'strategy';
 const authored=nativeSourceVfx?.heroSkillVisual?.recipes?.[vfxKey(ev.skill)]?.profile;
 if(k==='support'||(!k&&token('sĩ khí|cổ vũ|hiệu lệnh')))return authored==='guard'?'guard':authored==='curse'?'curse':'morale';
 if(token('tiễn|nỏ|xạ|thư kích|truy hồn'))return 'arrow';
 if(authored&&!['heal','guard','morale'].includes(authored))return authored;
 if(k==='magic')return 'strategy';
 if(f==='archer')return 'arrow';
 if(f==='cavalry')return 'charge';
 return 'blade';
}
function sourceClass(id){
 if(liveFxIds.has(id))return 'mapped-native';
 if(/^TX_(?:hit|hit1|hit2)_/.test(id))return 'impact-unreviewed';
 if(/^TX_sf_/.test(id))return 'release-unreviewed';
 if(/^TX_skill_/.test(id))return 'skill-unreviewed';
 if(/^TX_.*_BUFF$/.test(id))return 'status-unreviewed';
 if(/^txf_/.test(id))return 'numbered-unreviewed';
 if(/^CK_|^kapaifanzhuan$|^zhanlitisheng$/.test(id))return 'noncombat-card-ui';
 return 'misc-unreviewed';
}
const fxInventory=Object.freeze(Object.keys(sourceEffects).sort().map(id=>Object.freeze({
 id,category:sourceClass(id),frames:sourceEffects[id].frames,cell:sourceEffects[id].cell
})));
// Mapped VFX atlases are requested by the existing phase renderer on demand.
const nativeHdImages=new Map();
function nativeHdImage(id){
 const hd=nativeSourceVfx?.hd?.[id];if(!hd)return null;
 let entry=nativeHdImages.get(id);
 if(entry){nativeHdImages.delete(id);nativeHdImages.set(id,entry);return requestImage(entry.im);}
 const bytes=(hd.sourceTexture?.[0]||2048)*(hd.sourceTexture?.[1]||2048)*4;
 let held=[...nativeHdImages.values()].reduce((n,v)=>n+v.bytes,0);
 while(nativeHdImages.size&&(nativeHdImages.size>=8||held+bytes>128*1024*1024)){
   const key=nativeHdImages.keys().next().value;held-=nativeHdImages.get(key).bytes;nativeHdImages.delete(key);
 }
 entry={im:deferredImage('data:image/png;base64,'+hd.png),bytes};nativeHdImages.set(id,entry);
 return requestImage(entry.im);
}
function atlasCel(ctx,id,a,i,x,y,w,h){
 if(!a||!Number.isInteger(i)||i<0||i>=a.frames)return false;
 const hd=nativeSourceVfx?.hd?.[id],f=hd?.frames?.[i];
 if(f&&hd.frames.length===a.frames){
   const im=nativeHdImage(id);
   if(ready(im)){
     const [sx,sy,sw,sh]=f.rect,[dx,dy,dw,dh]=f.dst;
     const left=x-w/2+dx*w,top=y-h+dy*h,width=dw*w,height=dh*h;
     if(f.rotated){ctx.save();ctx.translate(left,top+height);ctx.rotate(-Math.PI/2);ctx.drawImage(im,sx,sy,sw,sh,0,0,height,width);ctx.restore();}
     else ctx.drawImage(im,sx,sy,sw,sh,left,top,width,height);
     if(window.__P2_ENABLE_QA__){metrics.hdDraws=(metrics.hdDraws||0)+1;(metrics.hdById??={})[id]=(metrics.hdById[id]||0)+1;metrics.lastHd={id,index:i,source:f.source,rect:f.rect};}
     return true;
   }
 }
 const im=atlasImage(id,a);if(!ready(im))return false;
 ctx.drawImage(im,(i%a.cols)*a.cell,Math.floor(i/a.cols)*a.cell,a.cell,a.cell,x-w/2,y-h,w,h);return true;
}
const p41=deferredImage('data:image/webp;base64,'+raster.p41),p5=deferredImage('data:image/webp;base64,'+raster.p5);
const families=['infantry','spear','cavalry','archer','strategist','support','drum'];
const actions=['idle','attack','hit','skill','disappear'];
// Original presentation layouts, independent of the logical 3x3 formation.
const squadLayouts=Object.freeze({
 infantry:[[-21,-24],[21,-24],[-38,-6],[38,-6],[-24,10],[24,10]],
 spear:[[-23,-24],[23,-24],[-40,-7],[40,-7],[-25,10],[25,10]],
 cavalry:[[-26,-19],[26,-19],[-34,5],[34,5]],
 archer:[[-22,-27],[22,-27],[-39,-11],[39,-11],[-23,6],[23,6]],
 strategist:[[-26,-19],[26,-19],[-30,6],[30,6]],
 support:[[-26,-19],[26,-19],[-30,6],[30,6]],
 drum:[[-27,-19],[27,-19],[-31,6],[31,6]]
});
function squadLayout(f,team){const dir=team==='e'?-1:1;return (squadLayouts[f]||squadLayouts.infantry).map(([x,y])=>[x*dir,y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
function advance(v,f,team){if(!v.actor||v.elapsed<0||v.elapsed>=1000||!['infantry','spear','cavalry'].includes(f))return 0;const t=v.elapsed,dir=team==='e'?-1:1,reach=f==='cavalry'?42:28;return dir*reach*(t<220?0:t<430?(t-220)/210:t<650?1:(1000-t)/350);}
const metrics={groups:0,soldiers:0,fx:0,projectiles:0,raster:0,vector:0,polishFx:0,sourceTroops:0,sourceFx:0,premiumTroops:0,premiumGroups:0,premiumByModel:{},premiumByFrame:{},originalTroops:0,originalGroups:0,premiumExpectedTroops:0,originalExpectedTroops:0,originalById:{},originalByPose:{},byAction:{},byFamily:{},byFxKind:{},bySourceFx:{},byPhase:{}};
const ready=im=>{requestImage(im);return !!im?.complete&&im.naturalWidth>0;};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function family(u){
 const t=u?.troop||u?.type||'infantry';
 if(t==='dancer')return 'support';
 const map={bulwark:'infantry',crusher:'infantry',spearwall:'spear',shock:'cavalry',raider:'cavalry',marksman:'archer',volley:'archer',ember:'strategist',disrupt:'strategist',medic:'support',rally:'drum'};
 return families.includes(t)?t:(map[t]||'infantry');
}
function sheet(u){
 const candidates=[u?.troop,u?.nlClassicWebUnit,u?.branch,u?.type];
 return candidates.find(x=>sheets.has(x))||family(u);
}
const same=(a,b)=>!!a&&!!b&&(a===b||(a.id===b.id&&a.team===b.team&&a.slot===b.slot));
// Read the exact event passed to the existing native frame owner. No event,
 // unit, resolver or Save field is changed here, including during replay.
const recordedFrames=new WeakMap(),baseFrame=p2ApplyFrame;
// A single native render timestamp is shared by all squads. Cache only read
// projections inside that frame; no reuse across P2 events, replays or resizes.
let combatPaintFrame=null;
function paintFrame(now){
 if(!combatPaintFrame||combatPaintFrame.now!==now||combatPaintFrame.battle!==battle||combatPaintFrame.current!==battle?.current){
  if(combatPaintFrame?.battle!==battle){trimInactiveDirectMasters(battle);warmCombatTroops(battle);}
  combatPaintFrame={now,battle,current:battle?.current,desktop:!!document.querySelector('.nl-side-battle-cards'),
   focus:window.__NL_BT_FOCUS__?.()||'',hits:null,positions:new Map()};
 }
 return combatPaintFrame;
}
let insideCombatPaint=false;
function paintDesktop(){return insideCombatPaint&&combatPaintFrame?.battle===battle?combatPaintFrame.desktop:!!document.querySelector('.nl-side-battle-cards');}
function paintHits(ev,now){const f=paintFrame(now);return f.hits||(f.hits=displayHits(ev));}
// Immutable model/side formations: the HP filter never mutates these arrays.
const combatFormationCache=new WeakMap();
function combatFormation(model,team,desktop){
 let cache=combatFormationCache.get(model);if(!cache){cache=new Map();combatFormationCache.set(model,cache);}
 const key=team+':'+desktop;
 if(!cache.has(key))cache.set(key,premiumArt.formation(model,team,desktop));
 return cache.get(key);
}
p2ApplyFrame=function(event){
 const result=baseFrame.apply(this,arguments);
 if(battle?.current&&event)recordedFrames.set(battle.current,event);
 return result;
};
// Read final authoritative hit rows (including post-native extensions); never
// edit battle.current or the recorded event. Current rows remain the fallback.
function displayHits(cur){
 const recorded=recordedFrames.get(cur)?.hits;
 if(Array.isArray(recorded)&&recorded.length&&battle){
   const resolved=recorded.map(h=>({...h,target:battle[h.team]?.find(u=>u.slot===h.slot)}));
   if(resolved.every(h=>h.target))return resolved;
 }
 return cur?.hits||[];
}
function hitRole(h){
 if(h?.heal===true||(typeof h?.heal==='number'&&h.heal>0)||h?.kind==='heal')return 'heal';
 if(/^(?:buff|morale|support|drum)$/.test(String(h?.kind||'')))return 'support';
 return 'damage';
}
function targetRoles(cur,rows=displayHits(cur)){
 const targets=new Map();
 for(const h of rows){if(!h.target)continue;const key=h.target.team+':'+h.target.slot,prev=targets.get(key),role=hitRole(h);
   // Mixed hits on one unit retain damage semantics, rather than painting an
   // allied damage recipient as a healer's target.
   if(!prev||role==='damage'||(role==='heal'&&prev.role==='support'))targets.set(key,{target:h.target,role});
 }
 return [...targets.values()];
}
function statusFx(kind){
 const key=String(kind||'');
 return fxStatus[key]||fxStatus[key.replace(/^mobile-source-/,'')]||
   (key==='mobile-source-heavenly-fire'?fxStatus.burn:null);
}
let cePrevious=null;
function previousState(current){
 const event=recordedFrames.get(current),timeline=battle?.replay?battle.report?.events:battle?.events;
 if(!event||!timeline)return null;
 if(cePrevious?.owner===battle&&cePrevious.event===event&&cePrevious.timeline===timeline)return cePrevious.state;
 const idx=timeline.indexOf(event),state=idx>0?timeline[idx-1]?.state:idx===0?(battle.replay?battle.report?.opening:battle.opening):null;
 cePrevious={owner:battle,event,timeline,state};return state;
}
function recordedCue(current,u){
 const e=recordedFrames.get(current);if(!e||!u)return null;
 const prev=previousState(current);
 const old=prev?.[u.team]?.find(x=>x.slot===u.slot);
 const next=e.state?.[u.team]?.find(x=>x.slot===u.slot);
 const newEffects=(next?.effects||[]).filter(x=>!(old?.effects||[]).some(y=>y.kind===x.kind&&Number(y.turns||0)>=Number(x.turns||0)&&Number(y.stacks||0)>=Number(x.stacks||0)));
 const status=newEffects.find(x=>statusFx(x.kind))?.kind;
 if(old&&next&&status)return statusFx(status);
 // Target IDs are accepted only when unambiguous in the actual battle.
 const units=[...battle.p,...battle.e],unique=units.filter(x=>x.id===u.id).length===1;
 const changes=unique?(e.mobileSourceMoraleChanges||[]).filter(x=>x.targetId===u.id):[];
 if(changes.some(x=>x.appliedDelta<0))return 'TX_yayi_BUFF';
 if(changes.some(x=>x.appliedDelta>0))return 'TX_shiqi_BUFF';
 return null;
}
function visual(u,now){
 const ev=battle?.current,elapsed=ev?now-ev.time:Infinity;
 const active=Number.isFinite(elapsed)&&elapsed>=0&&elapsed<1000;
 const cue=active?recordedCue(ev,u):null;
 const rows=active?paintHits(ev,now).filter(h=>same(h.target,u)):[],hit=rows.length>0,damage=rows.some(h=>hitRole(h)==='damage');
 const actor=active&&same(ev.attacker,u);
 const phase=elapsed<220?'charge':elapsed<430?'release':elapsed<650?'contact':'fade';
 const skill=actor&&(/skill|tactic|magic|heal|buff|morale/i.test(String(ev.kind))||Boolean(ev.skill));
 let action='idle',frame=Math.floor(now/180)%4;
 if(damage&&elapsed>=430){action=u.hp<=0?'disappear':'hit';frame=clamp(Math.floor((elapsed-430)/100),0,3)}
 else if(actor){action=skill?'skill':'attack';frame=clamp(Math.floor(elapsed/180),0,3)}
 return {ev,elapsed,phase,actor,hit,damage,rows,cue,action,frame,active};
}
function cel(ctx,im,row,frame,x,y,w,h,flip){
 if(!ready(im))return false;
 ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
 ctx.drawImage(im,frame*160,row*168,160,168,-w/2,-h,w,h);ctx.restore();return true;
}
function privateCel(ctx,f,team,v,x,y,w,h,offset){
 const a=privateAtlases.get(f+'/'+(team==='e'?2:1));if(!a||!ready(a.im))return false;
 const action=v.moving?'move':v.action==='disappear'?'death':v.action;
 const clip=a.clips[action]||(action==='skill'?a.clips.attack:null)||a.clips.idle;if(!clip?.length)return false;
 const n=clip.length,i=action==='idle'?(Math.floor(performance.now()/110)+offset)%n:Math.min(n-1,Math.floor(clamp(v.frame/3,0,1)*(n-1)));
 const d=a.frames[clip[i]];if(!d)return false;
 const [sx,sy,sw,sh,rot,ox,oy,fw,fh,tw,th]=d;
 const scale=Math.min(w/fw,h/fh),dw=tw*scale,dh=th*scale;
 const dx=x+ox*scale-dw/2,dy=y-fh*scale/2-oy*scale-dh/2;
 ctx.save();
 if(rot){ctx.translate(dx,dy+dh);ctx.rotate(-Math.PI/2);ctx.drawImage(a.im,sx,sy,sw,sh,0,0,dh,dw);}
 else ctx.drawImage(a.im,sx,sy,sw,sh,dx,dy,dw,dh);
 ctx.restore();return true;
}
function sourceTroopId(u,f){
 const t=String(u?.branch||u?.troop||u?.type||'').toLowerCase();
 const specific={bulwark:'BZ1100',crusher:'BZ1200',spearwall:'BZ2100',halberd:'BZ2200',shock:'BZ3100',raider:'BZ3200',marksman:'BZ4100',volley:'BZ4100',ember:'BZ5100',disrupt:'BZ5100',medic:'BZ5000',rally:'BZ5230'};
 const base={infantry:'BZ1000',spear:'BZ2000',cavalry:'BZ3000',archer:'BZ4000',strategist:'BZ5100',support:'BZ5000',drum:'BZ5230'};
 return (specific[t]||base[f]||'BZ1000')+'_'+(u?.team==='e'?2:1);
}
function sourceTroopCel(ctx,u,f,v,x,y,w,h,offset){
 const id=sourceTroopId(u,f),a=sourceTroops[id];if(!a)return false;
 const action=v.moving?'move':v.action==='disappear'?'death':v.action;
 const clip=a.clips[action]||(action==='skill'?a.clips.attack:null)||a.clips.idle;
 const t=action==='idle'?Math.floor(performance.now()/100)+offset:action==='move'?Math.floor(clamp((v.elapsed-220)/210,0,1)*(clip.length-1)):action==='hit'||action==='death'?Math.floor(clamp((v.elapsed-430)/570,0,1)*(clip.length-1)):Math.floor(clamp(v.elapsed/650,0,1)*(clip.length-1));
 const index=clip[t%clip.length],geometry=insideCombatPaint&&troopScaleLock?.source?.[id],g=geometry?.frames?.[index];
 if(g&&g.raw>0){
  const m=originalModel(u),exact=m&&lockedOriginalPose(m,v,combatPaintFrame?.now||0,offset),pm=premiumModel(u),motion=pm&&premiumArt.motion(v,combatPaintFrame?.now||0,offset,u.team),pg=pm&&troopScaleLock.premium?.[pm.id]?.frames?.[motion.frame];
  const target=action==='death'?(g.bodyTarget??g.target):(exact?.bodyTarget??pg?.bodyTarget??g.bodyTarget??g.target),k=target/(g.bodyRaw||g.raw),im=atlasImage(id,a);
  if(ready(im)){
   const cel=a.cell;ctx.drawImage(im,index%a.cols*cel,Math.floor(index/a.cols)*cel,cel,cel,x-w*k/2,y-h*k-h*k*g.bottom,w*k,h*k);
   metrics.sourceTroops++;scaleReceipt(m||pm||{id},action,'source',target);return true;
  }
 }
 if(atlasCel(ctx,id,a,index,x,y,w,h)){metrics.sourceTroops++;return true;}return false;
}
function rasterCel(ctx,f,team,v,x,y,w,h,offset){
 if(privateCel(ctx,f,team,v,x,y,w,h,offset))return true;
 const dir=team==='e'?'left':'right';
 if(f==='infantry'&&ready(p5)){
   const act=v.moving?'move':v.action==='disappear'?'death':v.action==='hit'?'hurt':v.action==='skill'?'attack':v.action;
   let row=raster.p5Rows.indexOf(act+'/'+dir);
   if(row<0&&v.moving)row=raster.p5Rows.indexOf('attack/'+dir);
   if(row<0)return false;
   const frame=v.action==='idle'?(v.frame+offset)%4:v.frame;
   ctx.drawImage(p5,frame*100,row*144,100,144,x-w/2,y-h,w,h);
   return true;
 }
 if(!ready(p41)||!raster.p41Units[f])return false;
 const action=v.action==='disappear'?'hit':v.action==='skill'?'attack':v.action;
 const frames=raster.p41Units[f]?.[dir]?.[action];if(!frames)return false;
 const frame=v.action==='idle'?(v.frame+offset)%frames.length:Math.min(frames.length-1,Math.round(v.frame*(frames.length-1)/3));
 const i=frames[frame];
 ctx.drawImage(p41,(i%8)*100,Math.floor(i/8)*144,100,144,x-w/2,y-h,w,h);
 return true;
}
function companions(ctx,u,now,pos,v){
 const im=sheets.get(sheet(u));if(!ready(im)||(!v.hit&&u.hp<=0))return;
 const f=family(u),dir=u.team==='e'?-1:1;
 const lift=advance(v,f,u.team);
 const frame=v.frame,row=actions.indexOf(v.action),sz=f==='cavalry'?43:33;
 const offsets=squadLayout(f,u.team);
 ctx.save();
 if(v.action==='disappear')ctx.globalAlpha=1-frame*.24;
 for(let i=0;i<offsets.length;i++){
   const [dx,dy]=offsets[i],x=pos.x+dx+lift,y=pos.y+dy+24;
   const moving=v.actor&&['infantry','spear','cavalry'].includes(f)&&v.phase==='release';
   const cv={...v,moving};
   ctx.fillStyle='rgba(8,18,19,.29)';ctx.beginPath();ctx.ellipse(x,y-1,sz*.30,3,0,0,Math.PI*2);ctx.fill();
   if(sourceTroopCel(ctx,u,f,cv,x,y,sz*1.44,sz*1.44,i)||rasterCel(ctx,f,u.team,cv,x,y,sz,sz*1.44,i)){metrics.soldiers++;metrics.raster++;}
   else if(cel(ctx,im,row,frame,x,y,sz,sz*1.05,dir<0)){metrics.soldiers++;metrics.vector++;}
   ctx.fillStyle=u.team==='e'?'#b36a54':'#6ea0a3';
   ctx.fillRect(x-3,y+1,6,1.5);
 }
 ctx.restore();
 metrics.groups++;metrics.byAction[v.action]=(metrics.byAction[v.action]||0)+1;metrics.byFamily[f]=(metrics.byFamily[f]||0)+1;
}
function effectKind(v,f){
 const e=v.ev||{},all=()=>insideCombatPaint&&combatPaintFrame?.current===e?paintHits(e,combatPaintFrame.now):displayHits(e),rows=v.actor?all():(v.rows||all());
 const damage=rows.filter(h=>hitRole(h)==='damage');
 if(rows.length&&!damage.length)return rows.some(h=>hitRole(h)==='heal')?'heal':'support';
 if(!rows.length&&!v.actor&&v.cue)return 'support';
 const recorded=recordedFrames.get(e);
 const kind=String([e.kind,e.type,e.mode,recorded?.kind,recorded?.mode,...damage.map(h=>h.kind)].join(' ')).toLowerCase();
 if(!damage.length&&/heal|restore|hồi|trị/.test(kind))return 'heal';
 if(!damage.length&&(/buff|morale|support|drum|sĩ khí/.test(kind)||recorded?.mobileSourceHeroMoraleCast))return 'support';
 if(/magic|spell|mưu công/.test(kind))return 'magic';
 if(/tactic|chiến pháp/.test(kind))return 'tactic';
 if(/physical|vật công/.test(kind))return 'physical';
 if(f==='strategist')return 'magic';
 if(!damage.length&&(f==='drum'||f==='support'))return 'support';
 if(/skill/.test(kind))return 'tactic';
 return 'physical';
}
function actionProfile(cur){
 const f=family(cur?.attacker),k=effectKind({ev:cur,actor:true},f);
 return semanticProfile(cur,f,k);
}
// Both sprite and R4 cut-in read the same action classification.
// Standalone visual sample. Reuse the registered native VFX cel renderer
// and the source phase atlases. No scheduler, resolver, HP or Save mutations.
function makeSkillPreview(name,unit,descriptor,record){
 const ev={skill:String(name||''),attacker:unit||{},hits:[],kind:record?.kind||descriptor?.kind||''};
 if(!ev.skill||!unit)return null;
 const f=family(unit),kind=record?.healing>0&&!record.damage?'heal':descriptor?.pattern==='heal'?'heal':/magic/i.test(ev.kind)?'magic':/tactic/i.test(ev.kind)?'tactic':/support|morale|buff|drum/i.test(ev.kind)||['support','drum'].includes(f)?'support':'physical';
 const profile=semanticProfile(ev,f,kind),motif=semanticProfiles[profile]||[],style=skillStyle(ev);
 const layers=motif.map(id=>{const a=sourceEffects[id];return a?{id,a,im:atlasImage(id,a)}:null;});
 const cell=style?art6.fx[style.bank]:null,im=cell?atlasImage('skill_'+style.bank,cell):null;
 const actorKey=unit.team+':'+unit.slot,observed=record?.team===unit.team&&record?.slot===unit.slot;
 const rows=new Map(observed?record.rows.map(r=>[r.team+':'+r.slot,r]):[]);
 // Freeze the visual roster when the popup opens. The mini field shows
 // current native troop artwork, not a claim of exact historical sprite poses.
 // Only a matching recorded event supplies target changes; never run the AI.
 const roster=[...(battle?.p||[]),...(battle?.e||[])].filter(u=>u.hp>0||rows.has(u.team+':'+u.slot)||u.team+':'+u.slot===actorKey);
 const models=roster.map(u=>{
  const key=u.team+':'+u.slot,original=originalModel(u),model=premiumModel(u),familyId=family(u);
  const sourceId=sourceTroopId(u,familyId),source=sourceTroops[sourceId];
  const offsets=model?premiumArt.formation(model,u.team,true):squadLayout(familyId,u.team);
  // A readable, representative three-figure squad; never infer troop count.
  const figures=offsets.slice(0,3).map(([x,y])=>[x*.42,y*.38]);
  if(original)originalReady(original);
  if(model)requestImage(premiumImage);
  if(!model&&source)atlasImage(sourceId,source);
  const col=u.slot%3,row=Math.floor(u.slot/3);
  return {u:{...u},key,original,model,familyId,source,sourceId,figures,x:u.team==='p'?72+col*76:488-col*76,y:103+row*98};
 });
 const actor=models.find(m=>m.key===actorKey);
 if(!actor||(!style&&!layers.some(Boolean)))return null;
 const usable=m=>originalReady(m.original)||!!(m.model&&premiumReady())||!!(!m.model&&m.source&&ready(atlasImage(m.sourceId,m.source)));
 const targetKeys=[...rows.keys()].filter(k=>models.some(m=>m.key===k));
 // A single-target offensive descriptor may illustrate one opponent from
 // the visible roster. This is an example slot, never a P2 prediction or receipt.
 const example=!observed&&descriptor?.pattern==='single'&&Number.isFinite(descriptor?.warImpact?.mult)&&descriptor.warImpact.mult>0&&['physical','tactic','magic'].includes(kind)
  ?models.filter(m=>m.u.team!==unit.team&&m.u.hp>0).sort((a,b)=>Math.hypot(a.x-actor.x,a.y-actor.y)-Math.hypot(b.x-actor.x,b.y-actor.y)||a.u.slot-b.u.slot)[0]||null:null;
 const target=observed?models.find(m=>m.key!==actorKey&&rows.get(m.key)?.damage>0):example;
 const approach=!!target&&kind!=='magic'&&['infantry','spear','cavalry'].includes(f);
 const moraleClips=Object.fromEntries([['gain','TX_shiqi_BUFF'],['loss','TX_yayi_BUFF']].map(([key,id])=>{const a=sourceEffects[id];return [key,a?{id,a,im:atlasImage(id,a)}:null];}));
 const ease=x=>x*x*(3-2*x);
 const font=(ctx,text,x,y,color,size=11,maxWidth=72)=>{ctx.font='600 '+size+'px "Be Vietnam Pro",system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#11191b';ctx.strokeText(text,x,y,maxWidth);ctx.fillStyle=color;ctx.fillText(text,x,y,maxWidth);};
 function point(m,elapsed){
  if(m!==actor||!approach)return {x:m.x,y:m.y,moving:false};
  const dx=target.x-m.x,dy=target.y-m.y,dist=Math.hypot(dx,dy)||1,travel=Math.max(0,dist-78);
  const t=elapsed<430?ease(clamp((elapsed-170)/260,0,1)):elapsed<650?1:ease(clamp((940-elapsed)/290,0,1));
  return {x:m.x+dx/dist*travel*t,y:m.y+dy/dist*travel*t,moving:elapsed>=170&&elapsed<430||elapsed>=650&&elapsed<940};
 }
 function paintLayer(ctx,elapsed,phase,pos,role){
  ctx.save();ctx.translate(pos.x,pos.y-10);ctx.scale(.66,.66);
  const result=paintSimpleSkill(ctx,ev,elapsed,phase,{x:0,y:14},profile,role,{targets:phase>=2?(observed?targetKeys.length:example?1:0):1});
  ctx.restore();return result.drawn;
 }
 return Object.freeze({
  source:style?'registered-skill':npcVfxCoverage().has(vfxKey(name))?'npc-source-family':'semantic-family',profile,atlas:style?style.bank:null,index:style?.index??null,
  phases:layers.map(l=>l?.id||null),mode:observed?'recorded-event':example?'descriptor-example':'unresolved-preview',actorKey,targetKeys,exampleKey:example?.key||'',
  ready:()=>!!(usable(actor)&&(style?ready(im):layers.some(l=>l&&ready(l.im)))),
  paint(ctx,ms,w,h){
   const elapsed=clamp(ms,0,999),phase=elapsed<220?0:elapsed<430?1:elapsed<650?2:3;
   ctx.clearRect(0,0,w,h);ctx.save();ctx.scale(w/560,h/380);
   // Restrained field surface; no substitute soldier graphics.
   const g=ctx.createLinearGradient(0,0,0,380);g.addColorStop(0,'#202a29');g.addColorStop(.55,'#485043');g.addColorStop(1,'#292e2a');ctx.fillStyle=g;ctx.fillRect(0,0,560,380);
   ctx.strokeStyle='#b8a16c1b';ctx.lineWidth=1;
   for(const team of ['p','e'])for(let n=0;n<9;n++){const col=n%3,row=Math.floor(n/3),x=team==='p'?72+col*76:488-col*76,y=103+row*98;ctx.strokeRect(x-35,y-44,70,84);}
   font(ctx,'QUÂN TA',147,22,'#b9e3e1',13,150);font(ctx,'QUÂN ĐỊCH',413,22,'#f1b5a7',13,150);
   ctx.strokeStyle='#ccb58566';ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(280,35);ctx.lineTo(280,360);ctx.stroke();ctx.setLineDash([]);
   const positions=new Map(models.map(m=>[m.key,point(m,elapsed)])),drawnKeys=[];
   for(const m of [...models].sort((a,b)=>positions.get(a.key).y-positions.get(b.key).y)){
    const pos=positions.get(m.key),r=rows.get(m.key),isActor=m===actor,hit=phase>=2&&(!!r?.damage||m===example);
    const v={actor:isActor,elapsed,active:true,moving:pos.moving,action:hit?'hit':isActor?'skill':'idle',frame:Math.min(3,Math.floor(elapsed/180)),family:m.familyId};
    const color=m.u.team==='p'?'#9dd9d9':'#eb9b89';
    ctx.fillStyle='#151a1770';ctx.beginPath();ctx.ellipse(pos.x,pos.y+9,29,6,0,0,Math.PI*2);ctx.fill();
    if(isActor||phase>=2&&r){ctx.strokeStyle=isActor?'#f2d38b':r.damage?'#ee8275':r.heal?'#92e8a8':r.delta<0?'#d2a1ed':r.delta>0?'#9ddcfa':'#e9cc87';ctx.lineWidth=isActor?2:1.5;ctx.beginPath();ctx.ellipse(pos.x,pos.y+9,32,9,0,0,Math.PI*2);ctx.stroke();}
    let painted=0;
    for(const [i,[dx,dy]] of m.figures.entries()){
     const x=pos.x+dx,y=pos.y+dy+5,size=m.familyId==='cavalry'?62:54;
     if(m.original&&originalPaint(ctx,m.original,v,x,y,size,i,elapsed,m.u.team))painted++;
     else if(m.model&&premiumReady()&&premiumArt.paint(ctx,premiumImage,premium48,m.model,v,x,y,size,i,elapsed,m.u.team))painted++;
     else if(!m.model&&m.source&&sourceTroopCel(ctx,m.u,m.familyId,v,x,y,size,size,i))painted++;
    }
    if(painted)drawnKeys.push(m.key);
    font(ctx,String(m.u.name||m.u.id),pos.x,pos.y+24,isActor?'#ffe0a1':color,11,75);
    if(m===example){ctx.strokeStyle='#f1d79d';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.strokeRect(pos.x-34,pos.y-47,68,65);ctx.setLineDash([]);font(ctx,'MỤC TIÊU MẪU',pos.x,pos.y-55,'#ffe0a1',10,88);}
    if(!painted)font(ctx,'Chưa tải hình',pos.x,pos.y-18,'#c6b5a0',10);
   }
   let drawn=false;
   const ap=positions.get(actorKey);
   if(phase<2)drawn=paintLayer(ctx,elapsed,phase,ap,kind);
   else if(observed){
    for(const m of models){const r=rows.get(m.key);if(!r)continue;const p=positions.get(m.key);
     // Actual damage/heal may trigger contact art. Net morale is displayed
     // as an observed number, never as a fabricated projectile or hit.
     if(r.damage||r.heal)drawn=paintLayer(ctx,elapsed,phase,p,r.damage?kind:'heal')||drawn;
     else if(r.delta){const clip=moraleClips[r.delta>0?'gain':'loss'],timing=spriteTiming(elapsed,phase,false);if(clip&&ready(clip.im)){ctx.save();ctx.globalAlpha=timing.alpha*.76;drawn=atlasCel(ctx,clip.id,clip.a,Math.floor(timing.t*(clip.a.frames-1)),p.x,p.y+12,70,70)||drawn;ctx.restore();}}
     const values=[r.damage?'−'+Math.round(r.damage)+' ST':'',r.heal?'+'+Math.round(r.heal)+' HP':'',r.delta?(r.delta>0?'+':'')+r.delta+' SK':''].filter(Boolean);
     if(values.length)font(ctx,values.join(' · '),p.x,p.y-54,r.damage?'#ffc0aa':r.heal?'#b0ffbf':r.delta<0?'#e1b8ff':'#b0e8ff',12,92);
    }
    if(!drawn)drawn=paintLayer(ctx,elapsed,phase,ap,kind)||drawn;
   }else if(example)drawn=paintLayer(ctx,elapsed,phase,positions.get(example.key),kind);
   else drawn=paintLayer(ctx,elapsed,phase,ap,kind);
   // Observed damage recipients or the explicitly labelled example slot only.
   if(phase===1&&(observed||example)&&!approach){
    const t=clamp((elapsed-220)/210,0,1);
    for(const m of models){if(m===actor||!(observed?rows.get(m.key)?.damage:m===example))continue;const p=positions.get(m.key),x=ap.x+(p.x-ap.x)*t,y=ap.y+(p.y-ap.y)*t-25-Math.sin(Math.PI*t)*18;
     ctx.strokeStyle='#ffe0a5';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-(p.x-ap.x)*.05,y-(p.y-ap.y)*.05);ctx.lineTo(x,y);ctx.stroke();}
   }
   ctx.restore();return {drawn,phase,drawnKeys,targetKeys};
  }
 });
}
window.__NL_ART_D2_PRESENTATION__=Object.freeze({actionProfile,targetRoles,makeSkillPreview});
// QA-only render adapter. It has no battle scheduler or invented targets.
// Inputs come from the checked source audit, not from a guessed name classifier.
function gallerySkill(row){
 const [id,tier,origin,declared,skill,profile,sourceMeta]=row;
 const actor={id,team:'p',troop:sourceMeta?.role,nlMobileHero:{quality:Number.isInteger(tier)?tier:0},nlClassicWebUnit:true};
 const ev={skill,attacker:actor,hits:[]},style=skillStyle(ev),ids=semanticProfiles[profile]||[];
 const layers=ids.map(id=>({id,a:sourceEffects[id]}));
 const cell=style?art6.fx[style.bank]:null;
 const kind=profile==='heal'?'heal':profile==='morale'||profile==='guard'?'support':['strategy','fire','water','lightning','poison','curse'].includes(profile)?'magic':'physical';
 const familyOnly=origin==='npc-source'&&!style;
 return {style,profile,key:vfxKey(skill),binding:style?'exact-c9-cell':familyOnly?'npc-source-family':'unresolved',ready:()=>((!!cell&&ready(atlasImage('skill_'+style.bank,cell)))||familyOnly)&&layers.length===3&&layers.every(l=>l.a&&ready(atlasImage(l.id,l.a))),
  paint(ctx,elapsed,pos){
   const phase=elapsed<220?0:elapsed<430?1:elapsed<650?2:3,l=layers[Math.min(phase,2)],timing=spriteTiming(elapsed,phase,false);
   const sprite=l?paintSkillSourceFrame(ctx,l.id,l.a,profile,heroSpriteSignature(id),timing,pos,phase===0?126:152,true,style,phase,1)>=0:false;
   const exact=drawSkillLayer(ctx,{ev,elapsed,actor:phase<2,hit:phase>=2},phase,pos,kind,false);
   return {sprite,exact};
  }};
}
function polishedFx(ctx,u,pos,v,f){
 const k=effectKind(v,f),profile=semanticProfile(v.ev,f,k);
 const lane={physical:['#fff0bb','#d4944f'],tactic:['#ffe3a4','#f39852'],magic:['#d6f1ff','#6ba8da'],heal:['#d5f7b8','#75ca99'],support:['#ffefb3','#d2b86d']}[k];
 const motif={dragon:['#b2ffde','#37b98a'],rage:['#ffe0a4','#e05835'],arrow:['#fff4d4','#d3ad61'],charge:['#d4edff','#70aacf'],fire:['#fff0ac','#ff7035'],water:['#d3faff','#63b9df'],lightning:['#e4d8ff','#a18af3'],poison:['#d6ff9a','#7ca74b'],curse:['#f0d5ff','#a66cce'],strategy:['#f9e1ad','#ac8bd1'],guard:['#fff1c1','#b7a46b'],morale:['#ffe3a0','#d3a64a']};
 const palette=k==='heal'||k==='support'?lane:(motif[profile]||lane);
 const phase=v.phase,at=phase==='charge'?v.elapsed/220:phase==='release'?(v.elapsed-220)/210:phase==='contact'?(v.elapsed-430)/220:(v.elapsed-650)/350;
 const t=clamp(at,0,1),x=pos.x,y=pos.y+7,side=u.team==='e'?-1:1;
 ctx.save();ctx.globalCompositeOperation='screen';
 const ring=(rx,ry,alpha,w)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=palette[0];ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();};
 if(v.actor&&phase==='charge'){
   ring(16+t*8,7+t*4,.42+.18*t,1.4);
   for(let i=0;i<5;i++){const a=i*1.256+t*2.2;ctx.globalAlpha=.5;ctx.fillStyle=palette[1];ctx.fillRect(x+Math.cos(a)*(21-9*t),y-13+Math.sin(a)*10-11*t,2,4);}
 }else if(v.actor&&phase==='release'){
   if(k==='heal'||k==='support'){ring(18+15*t,8+7*t,.65*(1-t),2);ring(11+10*t,5+4*t,.5*(1-t),1);}
   else if(['archer','strategist'].includes(f)||k==='magic'){
     // Ranged and spell release do not swing a generic melee blade.
     ctx.globalAlpha=.52*(1-t);ctx.strokeStyle=palette[0];ctx.lineWidth=1.7;
     if(k==='magic'||['strategy','curse','lightning','water','fire','poison'].includes(profile)){ring(20+12*t,8+7*t,.45*(1-t),1.6);}
     else {ctx.beginPath();ctx.moveTo(x-side*12,y-15);ctx.lineTo(x+side*(28+16*t),y-18);ctx.stroke();}
   }else{
     const reach=profile==='dragon'||f==='spear'?54:f==='cavalry'?46:35;
     ctx.globalAlpha=.76*(1-t*.65);ctx.strokeStyle=palette[0];ctx.lineWidth=profile==='rage'?4:2.8;ctx.shadowColor=palette[1];ctx.shadowBlur=7;
     ctx.beginPath();ctx.moveTo(x-side*12,y+2);
     if(f==='spear'||profile==='dragon')ctx.quadraticCurveTo(x+side*21,y-16,x+side*(reach+13*t),y-19);
     else ctx.quadraticCurveTo(x+side*23,y-43,x+side*(reach+13*t),y-12);
     ctx.stroke();
   }
 }else if(v.hit&&(phase==='contact'||phase==='fade')){
   const a=phase==='contact'?1-t*.55:.45*(1-t);
   // Match contact accent to the native hit lane/profile; no additional hit.
   if(k==='heal'||k==='support'){
     ring(16+20*t,7+10*t,.6*a,2);ring(9+15*t,4+8*t,.35*a,1.2);
     // Positive outcomes rise from the actual recipient; no damage sparks.
     if(phase==='contact'){ctx.globalAlpha=.72*a;ctx.strokeStyle=palette[0];ctx.lineWidth=1.6;
      for(let i=0;i<3;i++){const dx=(i-1)*13,yy=y-12-24*t-i*3;ctx.beginPath();ctx.moveTo(x+dx-3,yy+4);ctx.lineTo(x+dx,yy);ctx.lineTo(x+dx+3,yy+4);ctx.stroke();}}
   }
   else if((v.rows||[]).some(h=>h.nlEffectBlock||h.blocked===true)){ctx.globalAlpha=.62*a;ctx.strokeStyle=palette[0];ctx.lineWidth=2.2;ctx.beginPath();ctx.ellipse(x,y-12,21+8*t,25,0,-Math.PI*.82,Math.PI*.82);ctx.stroke();}
   else if(k==='magic'||['fire','water','lightning','strategy','curse','poison'].includes(profile)){
     ring(17+23*t,8+12*t,.45*a,1.7);
     ctx.globalAlpha=.75*a;ctx.strokeStyle=palette[0];ctx.lineWidth=1.5;
     for(let i=0;i<5;i++){const dx=(i-2)*9*(1+t);ctx.beginPath();ctx.moveTo(x+dx,y-5);ctx.lineTo(x+dx*.75,y-22-19*t-(i%2)*8);ctx.stroke();}
   }else{
     ctx.globalAlpha=.8*a;ctx.strokeStyle=palette[0];ctx.lineWidth=profile==='rage'?2.6:1.7;
     const dir=v.ev?.attacker?.team==='e'?-1:1;
     // Compact contact footprint, anchored to the struck unit. The existing
     // raster atlas remains the main effect; this accent is phase-local.
     if(phase==='contact'&&v.damage){ring(14+23*t,5+8*t,.38*a,1.4);ctx.globalAlpha=.8*a;}
     for(let i=0;i<5;i++){const dx=(7+i*4)*(1+t);ctx.beginPath();ctx.moveTo(x+dir*dx*.3,y-13+(i-2)*5);ctx.lineTo(x+dir*(dx+15*t),y-25+(i-2)*10);ctx.stroke();}
   }
 }else{ctx.restore();return;}
 ctx.restore();metrics.polishFx++;metrics.byFxKind[k]=(metrics.byFxKind[k]||0)+1;
}
// Short sprite clips: one release and one continuous impact. No new
// particle system, atlas generation, event or gameplay clock.
// The 570 ms impact runs once instead of restarting its animation at fade.
const spriteTints=Object.freeze({rage:'#f8be65',fire:'#ff994d',water:'#84d9ff',lightning:'#c8adff',poison:'#9ede7a',heal:'#a9efb3',guard:'#f5d897',strategy:'#e3c68d',curse:'#ba89e8',dragon:'#81e1b8',blade:'#ffe2a0',arrow:'#f5dfa0',charge:'#edb67d',morale:'#ffe0a0'});
// Owner-approved reusable hero signatures. The key is the exact canonical
// art ID; the family still comes from the real equipped Native P2 action.
// No skill semantics, target selection, resolver, sprite assets or Save writes.
const heroSpriteRegistry=Object.freeze({"cao":{"n":"Tào Tháo","style":0},"dian":{"n":"Điển Vi","style":1},"guan":{"n":"Quan Vũ","style":2},"huang":{"n":"Hoàng Trung","style":3},"liu":{"n":"Lưu Bị","style":4},"lu":{"n":"Lữ Bố","style":5},"ma":{"n":"Mã Siêu","style":6},"mobile-vng-hero-3488":{"n":"Mã Hưu","style":7},"mobile-vng-hero-3531":{"n":"Vương Nguyên Cơ","style":8},"mobile-vng-hero-3972":{"n":"Phục Thọ","style":9},"mobile-vng-hero-3973":{"n":"Tào Tiết","style":10},"mobile-vng-hero-3974":{"n":"Trương Tinh Thái","style":11},"mobile-vng-hero-3975":{"n":"Bộ Luyện Sư","style":12},"sun":{"n":"Tôn Thượng Hương","style":13},"sunquan":{"n":"Tôn Quyền","style":14},"wiki-mobile-hero-001":{"n":"Bàng Đức","style":15},"wiki-mobile-hero-002":{"n":"Chân Cơ","style":16},"wiki-mobile-hero-004":{"n":"Giả Hử","style":17},"wiki-mobile-hero-005":{"n":"Hạ Hầu Đôn","style":18},"wiki-mobile-hero-006":{"n":"Tào Chương","style":19},"wiki-mobile-hero-007":{"n":"Tào Duệ","style":20},"wiki-mobile-hero-008":{"n":"Tào Thực","style":21},"wiki-mobile-hero-009":{"n":"Trương Hợp","style":22},"wiki-mobile-hero-010":{"n":"Trương Liêu","style":23},"wiki-mobile-hero-011":{"n":"Tuân Vực","style":24},"wiki-mobile-hero-012":{"n":"Hạ Hầu Uyên","style":25},"wiki-mobile-hero-013":{"n":"Hứa Chử","style":26},"wiki-mobile-hero-014":{"n":"Mãn Sủng","style":27},"wiki-mobile-hero-015":{"n":"Mao Giới","style":28},"wiki-mobile-hero-016":{"n":"Quách Gia","style":29},"wiki-mobile-hero-017":{"n":"Tào Hồng","style":30},"wiki-mobile-hero-018":{"n":"Tào Nhân","style":31},"wiki-mobile-hero-019":{"n":"Trần Thái","style":32},"wiki-mobile-hero-020":{"n":"Trình Dục","style":33},"wiki-mobile-hero-021":{"n":"Tuân Du","style":34},"wiki-mobile-hero-022":{"n":"Từ Hoảng","style":35},"wiki-mobile-hero-023":{"n":"Tào Phi","style":36},"wiki-mobile-hero-024":{"n":"Xa Trụ","style":37},"wiki-mobile-hero-025":{"n":"Hách Chiêu","style":38},"wiki-mobile-hero-026":{"n":"Lý Điển","style":39},"wiki-mobile-hero-027":{"n":"Tào Hưu","style":40},"wiki-mobile-hero-028":{"n":"Vương Song","style":41},"wiki-mobile-hero-029":{"n":"Chung Dao","style":42},"wiki-mobile-hero-030":{"n":"Dương Tu","style":43},"wiki-mobile-hero-031":{"n":"Đặng Trung","style":44},"wiki-mobile-hero-032":{"n":"Hạ Hầu Bá","style":45},"wiki-mobile-hero-033":{"n":"Hí Chí Tài","style":46},"wiki-mobile-hero-034":{"n":"Hoa Hâm","style":47},"wiki-mobile-hero-035":{"n":"Lạc Tiến","style":48},"wiki-mobile-hero-036":{"n":"Lưu Diệp","style":49},"wiki-mobile-hero-037":{"n":"Lý Thông","style":50},"wiki-mobile-hero-038":{"n":"Trần Quần","style":51},"wiki-mobile-hero-039":{"n":"Vu Cấm","style":52},"wiki-mobile-hero-040":{"n":"Nghiêm Chính","style":53},"wiki-mobile-hero-041":{"n":"Bàng Thống","style":54},"wiki-mobile-hero-042":{"n":"Giản Ung","style":55},"wiki-mobile-hero-043":{"n":"Hoàng Nguyệt Anh","style":56},"wiki-mobile-hero-045":{"n":"Lưu Thiện","style":57},"wiki-mobile-hero-046":{"n":"Mã Tốc","style":58},"wiki-mobile-hero-047":{"n":"Ngụy Diên","style":59},"wiki-mobile-hero-051":{"n":"Từ Thứ","style":60},"wiki-mobile-hero-053":{"n":"Khương Duy","style":61},"wiki-mobile-hero-054":{"n":"Mã Lương","style":62},"wiki-mobile-hero-056":{"n":"Mã Vân Lộc","style":63},"wiki-mobile-hero-057":{"n":"Pháp Chính","style":64},"wiki-mobile-hero-058":{"n":"Quan Bình","style":65},"wiki-mobile-hero-059":{"n":"Tôn Càn","style":66},"wiki-mobile-hero-060":{"n":"Trương Bao","style":67},"wiki-mobile-hero-061":{"n":"Trương Nghi","style":68},"wiki-mobile-hero-062":{"n":"Y Tịch","style":69},"wiki-mobile-hero-063":{"n":"Chu Thương","style":70},"wiki-mobile-hero-064":{"n":"Mã Đại","style":71},"wiki-mobile-hero-065":{"n":"Tưởng Uyển","style":72},"wiki-mobile-hero-066":{"n":"Bào Tam Nương","style":73},"wiki-mobile-hero-067":{"n":"Liêu Hóa","style":74},"wiki-mobile-hero-068":{"n":"Quan Hưng","style":75},"wiki-mobile-hero-069":{"n":"Sa Ma Kha","style":76},"wiki-mobile-hero-070":{"n":"Lưu Phong","style":77},"wiki-mobile-hero-071":{"n":"Lý Khôi","style":78},"wiki-mobile-hero-072":{"n":"Mạnh Đạt","style":79},"wiki-mobile-hero-073":{"n":"Phí Huy","style":80},"wiki-mobile-hero-074":{"n":"Phó Thiêm","style":81},"wiki-mobile-hero-075":{"n":"Quan Sách","style":82},"wiki-mobile-hero-076":{"n":"Trần Đăng","style":83},"wiki-mobile-hero-077":{"n":"Triệu Quảng","style":84},"wiki-mobile-hero-078":{"n":"Triệu Thống","style":85},"wiki-mobile-hero-079":{"n":"Cam Ninh","style":86},"wiki-mobile-hero-080":{"n":"Chu Thái","style":87},"wiki-mobile-hero-081":{"n":"Đại Kiều","style":88},"wiki-mobile-hero-082":{"n":"Lỗ Túc","style":89},"wiki-mobile-hero-083":{"n":"Lục Tốn","style":90},"wiki-mobile-hero-084":{"n":"Thái Sử Từ","style":91},"wiki-mobile-hero-085":{"n":"Tiểu Kiều","style":92},"wiki-mobile-hero-086":{"n":"Tôn Kiên","style":93},"wiki-mobile-hero-087":{"n":"Tôn Lượng","style":94},"wiki-mobile-hero-088":{"n":"Tôn Sách","style":95},"wiki-mobile-hero-091":{"n":"Chu Hoàn","style":96},"wiki-mobile-hero-092":{"n":"Chu Trị","style":97},"wiki-mobile-hero-093":{"n":"Cố Ung","style":98},"wiki-mobile-hero-094":{"n":"Gia Cát Cẩn","style":99},"wiki-mobile-hero-095":{"n":"Gia Cát Khác","style":100},"wiki-mobile-hero-096":{"n":"Hàn Đương","style":101},"wiki-mobile-hero-097":{"n":"Hoàng Cái","style":102},"wiki-mobile-hero-098":{"n":"Lữ Mông","style":103},"wiki-mobile-hero-099":{"n":"Phan Chương","style":104},"wiki-mobile-hero-100":{"n":"Từ Thịnh","style":105},"wiki-mobile-hero-101":{"n":"Chu Nhiên","style":106},"wiki-mobile-hero-102":{"n":"Lục Kháng","style":107},"wiki-mobile-hero-103":{"n":"Lữ Đại","style":108},"wiki-mobile-hero-104":{"n":"Trương Hoành","style":109},"wiki-mobile-hero-105":{"n":"Tôn Hoàn","style":110},"wiki-mobile-hero-106":{"n":"Tôn Thiều","style":111},"wiki-mobile-hero-107":{"n":"Trình Phổ","style":112},"wiki-mobile-hero-108":{"n":"Trương Thừa","style":113},"wiki-mobile-hero-109":{"n":"Đinh Phụng","style":114},"wiki-mobile-hero-110":{"n":"Đổng Tập","style":115},"wiki-mobile-hero-111":{"n":"Lăng Tháo","style":116},"wiki-mobile-hero-112":{"n":"Lăng Thống","style":117},"wiki-mobile-hero-113":{"n":"Tổ Mậu","style":118},"wiki-mobile-hero-114":{"n":"Tôn Hưu","style":119},"wiki-mobile-hero-115":{"n":"Trần Võ","style":120},"wiki-mobile-hero-116":{"n":"Trương Chiêu","style":121},"wiki-mobile-hero-117":{"n":"Tưởng Khâm","style":122},"wiki-mobile-hero-118":{"n":"Cao Lãm","style":123},"wiki-mobile-hero-119":{"n":"Cao Thuận","style":124},"wiki-mobile-hero-120":{"n":"Chúc Dung","style":125},"wiki-mobile-hero-121":{"n":"Chung Hội","style":126},"wiki-mobile-hero-122":{"n":"Công Tôn Toản","style":127},"wiki-mobile-hero-123":{"n":"Đặng Ngải","style":128},"wiki-mobile-hero-124":{"n":"Điêu Thuyền","style":129},"wiki-mobile-hero-125":{"n":"Đổng Trác","style":130},"wiki-mobile-hero-126":{"n":"Hoa Đà","style":131},"wiki-mobile-hero-127":{"n":"Hoa Hùng","style":132},"wiki-mobile-hero-129":{"n":"Mạnh Hoạch","style":133},"wiki-mobile-hero-130":{"n":"Tả Từ","style":134},"wiki-mobile-hero-131":{"n":"Trần Cung","style":135},"wiki-mobile-hero-132":{"n":"Trương Giác","style":136},"wiki-mobile-hero-133":{"n":"Tư Mã Huy","style":137},"wiki-mobile-hero-134":{"n":"Văn Phượng Khanh","style":138},"wiki-mobile-hero-135":{"n":"Văn Sính","style":139},"wiki-mobile-hero-136":{"n":"Viên Thiệu","style":140},"wiki-mobile-hero-137":{"n":"Vu Cát","style":141},"wiki-mobile-hero-138":{"n":"Công Tôn Tu","style":142},"wiki-mobile-hero-139":{"n":"Củng Chí","style":143},"wiki-mobile-hero-140":{"n":"Điền Phong","style":144},"wiki-mobile-hero-141":{"n":"Đồng Uyên","style":145},"wiki-mobile-hero-142":{"n":"Gia Cát Đản","style":146},"wiki-mobile-hero-143":{"n":"Lữ Linh Khởi","style":147},"wiki-mobile-hero-144":{"n":"Lư Thực","style":148},"wiki-mobile-hero-145":{"n":"Lưu Biểu","style":149},"wiki-mobile-hero-146":{"n":"Lý Nho","style":150},"wiki-mobile-hero-147":{"n":"Nhan Lương","style":151},"wiki-mobile-hero-148":{"n":"Thái Văn Cơ","style":152},"wiki-mobile-hero-149":{"n":"Trương Nhiệm","style":153},"wiki-mobile-hero-150":{"n":"Trương Ninh","style":154},"wiki-mobile-hero-151":{"n":"Trương Trọng Cảnh","style":155},"wiki-mobile-hero-152":{"n":"Trương Tú","style":156},"wiki-mobile-hero-153":{"n":"Trương Xuân Hoa","style":157},"wiki-mobile-hero-154":{"n":"Tư Mã Chiêu","style":158},"wiki-mobile-hero-155":{"n":"Tư Mã Du","style":159},"wiki-mobile-hero-156":{"n":"Tư Mã Viêm","style":160},"wiki-mobile-hero-157":{"n":"Tư Mã Ý","style":161},"wiki-mobile-hero-158":{"n":"Văn Sửu","style":162},"wiki-mobile-hero-159":{"n":"Văn Ương","style":163},"wiki-mobile-hero-160":{"n":"Vương Dị","style":164},"wiki-mobile-hero-161":{"n":"Vương Doãn","style":165},"wiki-mobile-hero-162":{"n":"Phan Phượng","style":166},"wiki-mobile-hero-163":{"n":"Bùi Nguyên Thiệu","style":167},"wiki-mobile-hero-164":{"n":"Hàn Toại","style":168},"wiki-mobile-hero-165":{"n":"Khoái Lương","style":169},"wiki-mobile-hero-166":{"n":"Mã Đằng","style":170},"wiki-mobile-hero-167":{"n":"Mã Thiết","style":171},"wiki-mobile-hero-168":{"n":"Mê Đương","style":172},"wiki-mobile-hero-169":{"n":"Nha Đan","style":173},"wiki-mobile-hero-170":{"n":"Phí Sạn","style":174},"wiki-mobile-hero-171":{"n":"Thẩm Phối","style":175},"wiki-mobile-hero-172":{"n":"Tiên Vu Phụ","style":176},"wiki-mobile-hero-173":{"n":"Tỏa Nô","style":177},"wiki-mobile-hero-174":{"n":"Công Tôn Phạm","style":178},"wiki-mobile-hero-175":{"n":"Dương Bách","style":179},"wiki-mobile-hero-176":{"n":"Dương Cổ","style":180},"wiki-mobile-hero-177":{"n":"Hoàng Loạn","style":181},"wiki-mobile-hero-178":{"n":"Kha Ngô","style":182},"wiki-mobile-hero-179":{"n":"Lãnh Bao","style":183},"wiki-mobile-hero-180":{"n":"Ngạc Hoán","style":184},"wiki-mobile-hero-181":{"n":"Ngô Ý","style":185},"wiki-mobile-hero-182":{"n":"Ô Diên","style":186},"wiki-mobile-hero-183":{"n":"Thái Diễm","style":187},"wiki-mobile-hero-184":{"n":"Tữ Thụ","style":188},"wiki-mobile-hero-185":{"n":"Việt Cát","style":189},"wiki-mobile-hero-186":{"n":"Ba Tài","style":190},"wiki-mobile-hero-187":{"n":"Bào Long","style":191},"wiki-mobile-hero-188":{"n":"Cao Bái","style":192},"wiki-mobile-hero-189":{"n":"Chu Chỉ","style":193},"wiki-mobile-hero-190":{"n":"Cốt Tiến","style":194},"wiki-mobile-hero-191":{"n":"Diêm Phố","style":195},"wiki-mobile-hero-192":{"n":"Diêm Tượng","style":196},"wiki-mobile-hero-193":{"n":"Dương Nghi","style":197},"wiki-mobile-hero-194":{"n":"Điền Dự","style":198},"wiki-mobile-hero-195":{"n":"Đóa Tư Vương","style":199},"wiki-mobile-hero-196":{"n":"Đổng Thừa","style":200},"wiki-mobile-hero-197":{"n":"Kỷ Linh","style":201},"wiki-mobile-hero-198":{"n":"Lạc Tựu","style":202},"wiki-mobile-hero-199":{"n":"Lôi Bạc","style":203},"wiki-mobile-hero-200":{"n":"Lôi Đồng","style":204},"wiki-mobile-hero-201":{"n":"Lưu Chương","style":205},"wiki-mobile-hero-202":{"n":"Lưu Hiền","style":206},"wiki-mobile-hero-203":{"n":"Lưu Tông","style":207},"wiki-mobile-hero-204":{"n":"Lý Nghiêm","style":208},"wiki-mobile-hero-205":{"n":"Mộc Lộc Vương","style":209},"wiki-mobile-hero-206":{"n":"Nghiêm Nhan","style":210},"wiki-mobile-hero-207":{"n":"Ngô Ban","style":211},"wiki-mobile-hero-208":{"n":"Ngu Phiên","style":212},"wiki-mobile-hero-209":{"n":"Ngưu Kim","style":213},"wiki-mobile-hero-210":{"n":"Tang Bá","style":214},"wiki-mobile-hero-211":{"n":"Tào Tính","style":215},"wiki-mobile-hero-212":{"n":"Tân Tì","style":216},"wiki-mobile-hero-213":{"n":"Thái Mạo","style":217},"wiki-mobile-hero-214":{"n":"Thạp Đốn","style":218},"wiki-mobile-hero-215":{"n":"Thuần Vu Quỳnh","style":219},"wiki-mobile-hero-216":{"n":"Tống Hiến","style":220},"wiki-mobile-hero-217":{"n":"Trình Viễn Chí","style":221},"wiki-mobile-hero-218":{"n":"Trương Anh","style":222},"wiki-mobile-hero-219":{"n":"Trương Bảo","style":223},"wiki-mobile-hero-220":{"n":"Trương Doãn","style":224},"wiki-mobile-hero-221":{"n":"Trương Hổ","style":225},"wiki-mobile-hero-222":{"n":"Trương Lương","style":226},"wiki-mobile-hero-223":{"n":"Trương Tùng","style":227},"wiki-mobile-hero-224":{"n":"Trương Vệ","style":228},"wiki-mobile-hero-225":{"n":"Trương Yên","style":229},"wiki-mobile-hero-226":{"n":"Từ Vinh","style":230},"wiki-mobile-hero-227":{"n":"Vu Độc","style":231},"wiki-mobile-hero-228":{"n":"Vương Cơ","style":232},"wiki-mobile-hero-229":{"n":"Vương Lãng","style":233},"wiki-mobile-hero-230":{"n":"A Hội Nam","style":234},"wiki-mobile-hero-231":{"n":"A Quý","style":235},"wiki-mobile-hero-232":{"n":"Bộ Độ Căn","style":236},"wiki-mobile-hero-233":{"n":"Công Tôn Độ","style":237},"wiki-mobile-hero-234":{"n":"Công Tôn Uyên","style":238},"wiki-mobile-hero-235":{"n":"Cung Đô","style":239},"wiki-mobile-hero-236":{"n":"Dương Ngang","style":240},"wiki-mobile-hero-237":{"n":"Dương Nhiệm","style":241},"wiki-mobile-hero-238":{"n":"Dương Tùng","style":242},"wiki-mobile-hero-239":{"n":"Điền Khải","style":243},"wiki-mobile-hero-240":{"n":"Đinh Nguyên","style":244},"wiki-mobile-hero-241":{"n":"Đơn Kinh","style":245},"wiki-mobile-hero-242":{"n":"Giả Phạm","style":246},"wiki-mobile-hero-243":{"n":"Hà Tiến","style":247},"wiki-mobile-hero-244":{"n":"Hàn Hạo","style":248},"wiki-mobile-hero-245":{"n":"Hàn Huyền","style":249},"wiki-mobile-hero-246":{"n":"Hàn Tung","style":250},"wiki-mobile-hero-247":{"n":"Hình Đạo Vinh","style":251},"wiki-mobile-hero-248":{"n":"Hoàng Tổ","style":252},"wiki-mobile-hero-249":{"n":"Kha Tỉ Năng","style":253},"wiki-mobile-hero-250":{"n":"Khoái Việt","style":254},"wiki-mobile-hero-251":{"n":"Khứ Ti","style":255},"wiki-mobile-hero-252":{"n":"Kim Hoàn","style":256},"wiki-mobile-hero-253":{"n":"Lâu Ban","style":257},"wiki-mobile-hero-254":{"n":"Lưu Độ","style":258},"wiki-mobile-hero-255":{"n":"Lưu Kỳ","style":259},"wiki-mobile-hero-256":{"n":"Lý Giác","style":260},"wiki-mobile-hero-257":{"n":"Mang Trung","style":261},"wiki-mobile-hero-258":{"n":"Nga Hà Thiêu","style":262},"wiki-mobile-hero-259":{"n":"Nghị Già Tắc","style":263},"wiki-mobile-hero-260":{"n":"Nghiêm Bạch Hổ","style":264},"wiki-mobile-hero-261":{"n":"Nghiêm Cương","style":265},"wiki-mobile-hero-262":{"n":"Ngột Đột Cốt","style":266},"wiki-mobile-hero-263":{"n":"Ngụy Tục","style":267},"wiki-mobile-hero-264":{"n":"Phan Lâm","style":268},"wiki-mobile-hero-265":{"n":"Phàn Thị","style":269},"wiki-mobile-hero-266":{"n":"Phạt Đồng","style":270},"wiki-mobile-hero-267":{"n":"Phù Kiện","style":271},"wiki-mobile-hero-268":{"n":"Quách Đồ","style":272},"wiki-mobile-hero-269":{"n":"Quách Tị","style":273},"wiki-mobile-hero-270":{"n":"Quản Lộ","style":274},"wiki-mobile-hero-271":{"n":"Quan Tịnh","style":275},"wiki-mobile-hero-272":{"n":"Thái Hòa","style":276},"wiki-mobile-hero-273":{"n":"Thái Trung","style":277},"wiki-mobile-hero-274":{"n":"Thành Luật Quy","style":278},"wiki-mobile-hero-275":{"n":"Tố Lợi","style":279},"wiki-mobile-hero-276":{"n":"Trần Đam","style":280},"wiki-mobile-hero-277":{"n":"Trần Lâm","style":281},"wiki-mobile-hero-278":{"n":"Trần Ưng","style":282},"wiki-mobile-hero-279":{"n":"Trâu Đan","style":283},"wiki-mobile-hero-280":{"n":"Triệt Lý Cát","style":284},"wiki-mobile-hero-281":{"n":"Triệu Hoằng","style":285},"wiki-mobile-hero-282":{"n":"Triệu Phạm","style":286},"wiki-mobile-hero-283":{"n":"Trịnh Thái","style":287},"wiki-mobile-hero-284":{"n":"Trương Khải","style":288},"wiki-mobile-hero-285":{"n":"Trương Lỗ","style":289},"wiki-mobile-hero-286":{"n":"Văn Khâm","style":290},"wiki-mobile-hero-287":{"n":"Viên Thuật","style":291},"wiki-mobile-hero-288":{"n":"Vô Khâu Kiệm","style":292},"wiki-mobile-hero-289":{"n":"Vu Phù La","style":293},"wiki-mobile-hero-290":{"n":"Vương Lũy","style":294},"wiki-mobile-hero-291":{"n":"Vương Môn","style":295},"wiki-mobile-hero-292":{"n":"Bàng Nghĩa","style":296},"wiki-mobile-hero-293":{"n":"Cao Can","style":297},"wiki-mobile-hero-294":{"n":"Cao Định","style":298},"wiki-mobile-hero-295":{"n":"Cao Nhu","style":299},"wiki-mobile-hero-296":{"n":"Cao Thăng","style":300},"wiki-mobile-hero-297":{"n":"Chu Bao","style":301},"wiki-mobile-hero-298":{"n":"Chu Hân","style":302},"wiki-mobile-hero-299":{"n":"Cúc Nghĩa","style":303},"wiki-mobile-hero-300":{"n":"Du Thiệp","style":304},"wiki-mobile-hero-301":{"n":"Dương Hoài","style":305},"wiki-mobile-hero-302":{"n":"Dương Hoằng","style":306},"wiki-mobile-hero-303":{"n":"Dương Sửu","style":307},"wiki-mobile-hero-304":{"n":"Dương Thu","style":308},"wiki-mobile-hero-305":{"n":"Đặng Mậu","style":309},"wiki-mobile-hero-306":{"n":"Đổng Hòa","style":310},"wiki-mobile-hero-307":{"n":"Đổng Mân","style":311},"wiki-mobile-hero-308":{"n":"Đổng Trà Na","style":312},"wiki-mobile-hero-309":{"n":"Hà Nghi","style":313},"wiki-mobile-hero-310":{"n":"Hàn Dận","style":314},"wiki-mobile-hero-311":{"n":"Hàn Trung","style":315},"wiki-mobile-hero-312":{"n":"Hầu Thành","style":316},"wiki-mobile-hero-313":{"n":"Hậu Tuyển","style":317},"wiki-mobile-hero-314":{"n":"Hoàng Quyền","style":318},"wiki-mobile-hero-315":{"n":"Hoàng Sùng","style":319},"wiki-mobile-hero-316":{"n":"Hồ Chẩn","style":320},"wiki-mobile-hero-317":{"n":"Hứa Cống","style":321},"wiki-mobile-hero-318":{"n":"Hứa Du","style":322},"wiki-mobile-hero-319":{"n":"Kiều Nhuy","style":323},"wiki-mobile-hero-320":{"n":"Lữ Khoáng","style":324},"wiki-mobile-hero-321":{"n":"Lữ Tường","style":325},"wiki-mobile-hero-322":{"n":"Lữ Uy Hoàng","style":326},"wiki-mobile-hero-323":{"n":"Lương Hưng","style":327},"wiki-mobile-hero-324":{"n":"Lưu Dao","style":328},"wiki-mobile-hero-325":{"n":"Lưu Huân","style":329},"wiki-mobile-hero-326":{"n":"Lưu Nhàn","style":330},"wiki-mobile-hero-327":{"n":"Lưu Tích","style":331},"wiki-mobile-hero-328":{"n":"Lưu Tuân","style":332},"wiki-mobile-hero-329":{"n":"Lý Kham","style":333},"wiki-mobile-hero-330":{"n":"Lý Túc","style":334},"wiki-mobile-hero-331":{"n":"Mã Ngoạn","style":335},"wiki-mobile-hero-332":{"n":"Mang Nha Trường","style":336},"wiki-mobile-hero-333":{"n":"Mạnh Ưu","style":337},"wiki-mobile-hero-334":{"n":"Nghiêm Dư","style":338},"wiki-mobile-hero-335":{"n":"Ngô Lan","style":339},"wiki-mobile-hero-336":{"n":"Ngu Tị","style":340},"wiki-mobile-hero-337":{"n":"Ngưu Phụ","style":341},"wiki-mobile-hero-338":{"n":"Phàn Trù","style":342},"wiki-mobile-hero-339":{"n":"Phùng Kỷ","style":343},"wiki-mobile-hero-340":{"n":"Quản Hợi","style":344},"wiki-mobile-hero-341":{"n":"Thành Nghi","style":345},"wiki-mobile-hero-342":{"n":"Thôi Diễm","style":346},"wiki-mobile-hero-343":{"n":"Tô Do","style":347},"wiki-mobile-hero-344":{"n":"Trách Dung","style":348},"wiki-mobile-hero-345":{"n":"Trần Chấn","style":349},"wiki-mobile-hero-346":{"n":"Trần Hoành","style":350},"wiki-mobile-hero-347":{"n":"Trần Kỷ","style":351},"wiki-mobile-hero-348":{"n":"Trần Lan","style":352},"wiki-mobile-hero-349":{"n":"Trình Ngân","style":353},"wiki-mobile-hero-350":{"n":"Trương Dương","style":354},"wiki-mobile-hero-351":{"n":"Trương Hoành","style":355},"wiki-mobile-hero-352":{"n":"Trương Huân","style":356},"wiki-mobile-hero-353":{"n":"Trương Mạc","style":357},"wiki-mobile-hero-354":{"n":"Trương Man Thành","style":358},"wiki-mobile-hero-355":{"n":"Trương Tế","style":359},"wiki-mobile-hero-356":{"n":"Tưởng Nghĩa Cừ","style":360},"wiki-mobile-hero-357":{"n":"Ung Khải","style":361},"wiki-mobile-hero-358":{"n":"Viên Dận","style":362},"wiki-mobile-hero-359":{"n":"Viên Diệu","style":363},"wiki-mobile-hero-360":{"n":"Viên Đàm","style":364},"wiki-mobile-hero-361":{"n":"Viên Hi","style":365},"wiki-mobile-hero-362":{"n":"Viên Thượng","style":366},"wiki-mobile-hero-363":{"n":"Vương Túc","style":367},"wiki-mobile-hero-364":{"n":"Vương Uy","style":368},"xun":{"n":"Tuân Úc","style":369},"zhang":{"n":"Trương Phi","style":370},"zhao":{"n":"Triệu Vân","style":371},"zhou":{"n":"Chu Du","style":372},"zhuge":{"n":"Gia Cát Lượng","style":373}});
const signatureCache=new Map();
function heroSpriteSignature(id){
 const row=heroSpriteRegistry[id];if(!row)return null;
 if(signatureCache.has(id))return signatureCache.get(id);
 const n=row.style;
 // 374 distinct combinations: subtle hue, scale and pulse accent, not 374
 // independently authored sprites. Keep element colors recognizable.
 const signature=Object.freeze({id,name:row.n,style:n,
   hue:((n%17)-8)*1.5,scale:0.94+Math.floor(n/17)*0.006,
   glow:4+(n%5)*0.5,curve:0.92+(n%11)*0.016});
 signatureCache.set(id,signature);return signature;
}
function spriteTiming(elapsed,phase,secondary){
 const start=phase===0?0:phase===1?220:secondary&&elapsed>=800?800:430;
 const end=phase===0?220:phase===1?430:secondary&&elapsed<800?800:1000;
 const t=clamp((elapsed-start)/(end-start),0,1);
 const alpha=clamp(t/.10,0,1)*clamp((1-t)/.24,0,1);
 return {t,alpha:alpha*.97,scale:1+.10*Math.sin(Math.PI*t)};
}
// Shared source frame painter: popup, native combat and QA gallery use the
// same decoded frame, phase clock, signature and scale. Return exact index.
// Authored route choreography is independent of the source clip clock.
 // Repeated blade crescents and ritual pillars are deliberately subordinate
 // to the exact C9 identity. No additional textures or per-skill RGB swaps.
 // Premium master layer: deterministic, bounded, source-atlas backed.
 // The expressive ribbon/volume/fragment shapes are presentation only.
 // No random allocations per particle, no simulation or secondary hit.
 const masterPalette=Object.freeze({
  blade:['#fff9d8','#e5ba6e','#a65b25'],charge:['#fff4d3','#efb45e','#b05129'],
  arrow:['#fffde8','#bddcf6','#507fbc'],dragon:['#f2ffd0','#60e4b0','#227d7b'],
  fire:['#fff9c4','#ffa137','#d32a15'],water:['#edffff','#69d8ff','#326ac7'],
  lightning:['#fffaff','#c4c9ff','#6756e8'],poison:['#ecffba','#8ed960','#417844'],
  heal:['#fffed4','#a5efbc','#369b7a'],guard:['#fff7b4','#e9bf63','#8b773e'],
  morale:['#fff0b0','#e1a852','#a2552c'],rage:['#fff0c1','#fa7647','#b62228'],
  strategy:['#fff6da','#b8a0ff','#6553ad'],curse:['#f7dbff','#c686df','#65376c']
 });
 function paintPremiumMaster(ctx,profile,timing,pos,size,phase,side,route){
  const pal=masterPalette[profile];if(!pal||phase<0||timing.alpha<.015)return false;
  const t=timing.t,cast=phase<2,release=phase===1,impact=phase===2,
   e=t*t*(3-2*t),power=phase===0?.30+.34*e:release?.85:impact?1:.50*(1-t),
   opacity=timing.alpha*power,variant=(route?.path||0)%8;
  const tau=Math.PI*2;
  ctx.save();ctx.translate(pos.x,pos.y+28-size*.5);ctx.scale(side*size/150,size/150);
  ctx.globalCompositeOperation='screen';ctx.globalAlpha*=opacity;
  // Wide tapered ribbon with a bright narrow leading edge; no opaque fill.
  function ribbon(x0,y0,x1,y1,x2,y2,x3,y3,w,alpha=1){
   const dx=x3-x0,dy=y3-y0,dist=Math.hypot(dx,dy)||1,nx=-dy/dist*w,ny=dx/dist*w;
   const g=ctx.createLinearGradient(x0,y0,x3,y3);g.addColorStop(0,pal[2]+'00');g.addColorStop(.28,pal[2]+'88');g.addColorStop(.68,pal[1]+'d9');g.addColorStop(1,pal[0]);
   ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x0,y0);
   ctx.bezierCurveTo(x1+nx,y1+ny,x2+nx,y2+ny,x3,y3);
   ctx.bezierCurveTo(x2-nx*.45,y2-ny*.45,x1-nx*.22,y1-ny*.22,x0,y0);ctx.fill();
   ctx.strokeStyle=g;ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(x0,y0);ctx.bezierCurveTo(x1+nx*.63,y1+ny*.63,x2+nx*.72,y2+ny*.72,x3,y3);ctx.stroke();ctx.restore();
  }
  function volume(x,y,rx,ry,alpha){
   ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);ctx.globalAlpha*=alpha;
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,pal[0]+'cc');g.addColorStop(.23,pal[1]+'85');g.addColorStop(.6,pal[2]+'35');g.addColorStop(1,pal[2]+'00');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function spark(x,y,dx,dy,w,alpha){ribbon(x-dx,y-dy,x-dx*.68,y-dy*.68,x-dx*.18,y-dy*.18,x,y,w,alpha);}
  function arc(radius,from,to,ell=1,angle=0,alpha=1){
   ctx.save();ctx.rotate(angle);ctx.scale(1,ell);ctx.globalAlpha*=alpha;
   const g=ctx.createLinearGradient(-radius,-radius,radius,radius);g.addColorStop(0,pal[2]+'00');g.addColorStop(.5,pal[1]+'bb');g.addColorStop(1,pal[0]);
   ctx.strokeStyle=g;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,radius,from,to);ctx.stroke();ctx.restore();
  }
  const turn=variant===1?-.55:variant===2?.55:variant===7?1.05:variant===4?.55*e:variant===5?.9*e:0;
  // R2: a continuous action clock through charge, release and impact.
  const aTime=phase===0?t*.22:phase===1?.22+t*.21:.43+t*.57;
  const advance=Math.max(0,Math.min(1,(aTime-.16)/.32));
  const swing=advance*advance*(3-2*advance);
  const decay=Math.max(0,1-Math.max(0,aTime-.48)/.52);
  function strokePath(points,color,width,alpha=1){
   if(points.length<2)return;
   ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;
   ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke();ctx.restore();
  }
  function fillShape(points,fill,alpha=1){
   ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fill();ctx.restore();
  }
  if(profile==='blade'){
   // Crescent with inner and outer edge, drawn from a moving swept arc.
   // The tip advances continuously instead of rotating a complete static cel.
   ctx.rotate(turn-.52+.83*swing);
   const front=-2.55+3.2*swing,span=.65+1.75*swing;
   const outer=[],inner=[],spine=[];
   for(let i=0;i<=28;i++){
    const u=i/28,a=front-span+span*u,r=62+7*u;
    const thickness=(4+13*Math.sin(Math.PI*u)**.8)*decay;
    outer.push([Math.cos(a)*r,Math.sin(a)*r*.78]);
    inner.push([Math.cos(a)*(r-thickness),Math.sin(a)*(r-thickness)*.78]);
    spine.push([Math.cos(a)*(r-thickness*.21),Math.sin(a)*(r-thickness*.21)*.78]);
   }
   const g=ctx.createLinearGradient(-62,32,62,-26);
   g.addColorStop(0,pal[2]+'00');g.addColorStop(.35,pal[2]+'99');g.addColorStop(.72,pal[1]);g.addColorStop(1,pal[0]);
   fillShape([...outer,...inner.reverse()],g,.92);
   strokePath(outer,pal[1],6,.18);strokePath(spine,pal[0],1.9,.95);
   if(variant===3||variant===6){
    ctx.save();ctx.rotate(-1.12);ctx.scale(.76,.76);strokePath(spine,pal[1],5,.36);strokePath(spine,pal[0],1.2,.7);ctx.restore();
   }
   for(let i=0;i<9;i++){const a=front-i*.17,r=58+(i%3)*5,dx=Math.cos(a),dy=Math.sin(a);spark(dx*r,dy*r*.78,-dy*8,dx*7,1.2,.64*decay);}
  }else if(profile==='rage'){
   ctx.rotate(turn+.28);
   const shift=phase===0?-20*(1-e):release?-18+30*e:10*e;
   ctx.translate(shift,0);
   ribbon(-66,29,-31,-67,43,-56,59,4,14);
   ribbon(-51,31,-20,-39,29,-35,50,9,4,.65);
   ctx.rotate(-1.05);ribbon(-58,29,-16,-49,34,-40,53,6,9,.78);
  }else if(profile==='charge'){
   const shift=cast?-28+45*e:24*e;ctx.translate(shift,0);
   for(let i=-1;i<=1;i++)ribbon(-76,i*19+8,-33,i*15-3,28,i*9-6,63,i*6,8-Math.abs(i)*2,.82);
   if(impact)volume(37,-4,31,18,.8);
  }else if(profile==='arrow'){
   const shift=cast?-35+60*e:15*e;ctx.translate(shift,0);
   for(let i=-1;i<=1;i++){let y=i*21;ribbon(-62,y+13,-32,y+5,5,y-6,57,y-19,3.6,.92);spark(59,y-19,13,-5,2.4,1);}
  }else if(profile==='dragon'){
   // A segmented, tapered spectral serpent, with a coherent spine, depth
   // shading, scaled belly, horned head, jaw, mane and trailing whiskers.
   // All body stations follow one continuous wave; no random frame jumps.
   const travel=-10+27*swing,coil=1.2+aTime*3.9;
   const spine=[],left=[],right=[];
   for(let i=0;i<=32;i++){
    const u=i/32,x=-68+u*112+travel*.43;
    const y=24-44*u+Math.sin(u*8.3-coil)*23*(.45+.55*u);
    spine.push([x,y]);
   }
   for(let i=0;i<spine.length;i++){
    const u=i/32,p=spine[i],prev=spine[Math.max(0,i-1)],next=spine[Math.min(32,i+1)];
    const dx=next[0]-prev[0],dy=next[1]-prev[1],l=Math.hypot(dx,dy)||1,w=(1+Math.pow(u,.68)*10)*(.8+.2*Math.cos(u*5));
    left.push([p[0]-dy/l*w,p[1]+dx/l*w]);right.push([p[0]+dy/l*w,p[1]-dx/l*w]);
   }
   strokePath(spine,pal[2],22,.18);
   const skin=ctx.createLinearGradient(-64,28,62,-24);skin.addColorStop(0,pal[2]+'22');skin.addColorStop(.40,pal[2]+'b0');skin.addColorStop(.78,pal[1]+'e0');skin.addColorStop(1,pal[0]);
   fillShape([...left,...right.slice().reverse()],skin,.86);
   strokePath(left,pal[1],1.8,.85);strokePath(right,pal[0],1.25,.78);
   for(let i=7;i<32;i+=3){
    const p=spine[i],l=left[i],r=right[i],q=spine[i-2];
    strokePath([l,[(p[0]+q[0])*.5,(p[1]+q[1])*.5],r],pal[0],.75,.47);
    if(i%2===1)ribbon(l[0],l[1],l[0]-7,l[1]-10,l[0]-13,l[1]-15,l[0]-19,l[1]-9,3,.6);
   }
   const h=spine[32],p=spine[29],ang=Math.atan2(h[1]-p[1],h[0]-p[0]);
   ctx.save();ctx.translate(...h);ctx.rotate(ang);ctx.scale(.95,.95);
   volume(-3,-1,21,17,.25);
   const head=ctx.createLinearGradient(-16,12,21,-10);head.addColorStop(0,pal[2]);head.addColorStop(.65,pal[1]);head.addColorStop(1,pal[0]);
   fillShape([[-17,0],[-10,-12],[0,-14],[8,-8],[22,-6],[24,1],[15,4],[5,5],[-4,12],[-14,9]],head,.97);
   fillShape([[-9,5],[7,8],[20,6],[10,15],[-3,13]],pal[1],.78);
   strokePath([[-8,-9],[-16,-22],[-25,-28]],pal[0],2.7,.94);
   strokePath([[1,-11],[-2,-23],[3,-32]],pal[0],2.1,.92);
   fillShape([[3,-7],[12,-4],[4,-2]],'#fffbe4',1);
   fillShape([[20,-3],[23,-1],[19,0]],pal[2],.85);
   ribbon(13,6,1,19,-20,9,-35,23,1.8,.82);
   ribbon(13,1,1,-11,-18,3,-32,-15,1.6,.78);
   for(let i=0;i<4;i++)ribbon(-9,-8+i*4,-23,-25+i*11,-30,-14+i*9,-40,-20+i*10,4,.75);
   ctx.restore();
   if(impact)volume(h[0]+9,h[1]+12,26,17,.65);
  }else if(profile==='fire'){
   for(let i=-2;i<=2;i++){const x=i*16,drift=Math.sin(i*2.2+e*4)*10;
    ribbon(x,39,x-17+drift,-7,x+26+drift,-27,x+drift,-65+Math.abs(i)*9,12-Math.abs(i)*2,.85);
    volume(x,20,22,34,.52);}
  }else if(profile==='water'){
   for(let i=0;i<3;i++){const x=-48+i*17,y=28-i*17; ribbon(x,y,x+10,-57+i*14,x+73,36-i*13,x+99,-23-i*9,10-i*2,.8);}
   for(let i=0;i<7;i++){const a=i*2.4;volume(Math.cos(a)*48,Math.sin(a)*31-12,4,7,.6);}
  }else if(profile==='lightning'){
   // One connected leader and branches with fixed topology, smooth
   // displacement, bright ionized core and separate blue corona.
   const reveal=Math.max(.12,Math.min(1,(aTime-.15)/.31));
   const trunk=[];
   for(let i=0;i<=10;i++){
    const u=i/10,dx=Math.sin(i*3.7+1.3)*13*Math.sin(Math.PI*u)+Math.sin(aTime*18+i*1.8)*3;
    trunk.push([dx+10*(1-u),-70+116*u]);
   }
   function bolt(points,alpha,width){
    strokePath(points,pal[2],width*5,.21*alpha);
    strokePath(points,pal[1],width*2.6,.53*alpha);
    strokePath(points,pal[0],width,.97*alpha);
   }
   const visible=trunk.slice(0,Math.max(2,Math.ceil(reveal*10)+1));
   bolt(visible,1,2.4);
   for(let j=2;j<=8;j+=2){
    if(j>=visible.length-1)continue;
    const p=trunk[j],sign=j%4===0?-1:1,points=[p];
    for(let k=1;k<=4;k++)points.push([p[0]+sign*k*11+Math.sin(j*2+k*4+aTime*12)*5,p[1]+k*9-3*Math.sin(k*2)]);
    bolt(points,.72*decay,1.05);
    if(j===4||j===8){const q=points[2];bolt([q,[q[0]+sign*8,q[1]-9],[q[0]+sign*17,q[1]-12]],.44, .7);}
   }
   const tip=visible[visible.length-1];
   volume(tip[0],tip[1],17,12,.46);
   if(aTime>.43){
    for(let i=0;i<5;i++){const a=i*tau/5+.2,d=16+28*(1-decay);bolt([[0,44],[Math.cos(a)*d*.6,44+Math.sin(a)*d*.2],[Math.cos(a)*d,44+Math.sin(a)*d*.45]],.6*decay,.85);}
   }
  }else if(profile==='poison'||profile==='curse'){
   for(let i=0;i<6;i++){const a=i*tau/6+e*1.3,x=Math.cos(a)*(19+e*33),y=Math.sin(a)*17+18-e*22;
    volume(x,y,22+8*e,13+14*e,.56);
    ribbon(x-15,y+17,x+17,y-7,x-12,y-25,x+4,y-39,5,.46);}
   if(profile==='curse')for(let i=0;i<3;i++)arc(29+i*9,i*1.7,i*1.7+2.7,.65,.5*e,.45);
  }else if(profile==='heal'||profile==='morale'){
   for(let i=-2;i<=2;i++){const x=i*17,drift=Math.sin(i+e*3)*11;
    ribbon(x,48,x-18+drift,17,x+17,-12,x+drift,-48+Math.abs(i)*9,profile==='heal'?5:8,.83);
    volume(x,20-e*32,9,18,.55);}
   if(profile==='morale')ribbon(-53,15,-19,1,19,-29,54,-39,10,.72);
  }else if(profile==='guard'){
   const r=44+e*8;ctx.save();ctx.translate(0,-7);
   for(let i=0;i<6;i++){const a=i*tau/6-Math.PI/2,b=(i+1)*tau/6-Math.PI/2;
    const x=Math.cos(a)*r,y=Math.sin(a)*r*1.17,xx=Math.cos(b)*r,yy=Math.sin(b)*r*1.17;
    ribbon(x,y,x,y,xx,yy,xx,yy,3.4,.84);}
   ctx.restore();volume(0,1,35,46,.27);arc(51,-2.5,.75,.9,0,.75);
  }else if(profile==='strategy'){
   // Articulated formation: projected outer ring, eight trigram gates,
   // inward-flowing energy channels, central raised seal. Separate ground
   // plane and hovering elements give the formation readable depth.
   const radius=35+16*swing,rotation=aTime*.86*(variant%2?-1:1);
   ctx.save();ctx.translate(0,24);ctx.scale(1,.52);ctx.rotate(rotation);
   for(const [r,w,alpha] of [[radius+12,1.5,.85],[radius+7,.8,.64],[radius-5,1.5,.78],[radius-17,.9,.65]]){
    ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=pal[1];ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();ctx.restore();
   }
   for(let i=0;i<8;i++){
    ctx.save();ctx.rotate(i*tau/8);ctx.translate(0,-radius);
    const mask=[7,3,5,1,6,2,4,0][i];
    for(let bit=0;bit<3;bit++){const y=bit*4-3;const segments=mask&(1<<bit)?[[-8,8]]:[[-8,-2],[2,8]];
     for(const [l,r] of segments)strokePath([[l,y],[r,y]],pal[0],1.9,.95);}
    strokePath([[-10,8],[0,13],[10,8]],pal[1],1,.65);ctx.restore();
   }
   for(let j=0;j<2;j++){
    const pts=[];for(let i=0;i<=4;i++){const a=i*tau/4+j*Math.PI/4;pts.push([Math.cos(a)*(radius-7),Math.sin(a)*(radius-7)]);}
    strokePath(pts,pal[1],1.15,.72);
   }
   ctx.restore();
   for(let i=0;i<8;i++){
    const a=i*tau/8+rotation,x=Math.cos(a)*radius,y=24+Math.sin(a)*radius*.52;
    ribbon(x,y,x*.8,y-17,x*.3,-18,0,-24,2.8,.68);
    volume(x,y,5,4,.55);
   }
   ctx.save();ctx.translate(0,-24);ctx.rotate(-rotation*.7);
   const seal=[[0,-23],[17,0],[0,23],[-17,0]];
   fillShape(seal,pal[2],.48);strokePath([...seal,seal[0]],pal[0],1.6,.94);
   strokePath([[-8,0],[8,0]],pal[0],1.8,.9);strokePath([[0,-12],[0,12]],pal[1],1.8,.9);
   volume(0,0,19,23,.3);ctx.restore();
  }
  // Bounded local light and debris at the real visual impact, not a second hit.
  if(impact||release){
   volume(0,25,42,11,impact?.62:.23);
   if(impact&&['blade','dragon','lightning','strategy'].includes(profile)){
    ctx.save();ctx.translate(0,31);ctx.scale(1,.30);
    const r=16+41*swing+8*t;
    arc(r,0,tau,1,0,.45*decay);arc(r*.68,0,tau,1,0,.25*decay);
    ctx.restore();
   }
   if(impact)for(let i=0;i<8;i++){const a=i*2.39996+variant*.21,d=12+e*(27+(i%3)*12),x=Math.cos(a)*d,y=Math.sin(a)*d*.7;
    spark(x,y,Math.cos(a)*13,Math.sin(a)*10,1.6,.74*(1-e*.6));}
  }
  ctx.restore();return true;
 }
 // Cache geometry only. Exact source cels keep their original frame timing.
 // LRU cap: 32 x 256 x 256 RGBA, at most 8 MiB of pixel payload.
 const premiumMasterFrames=new Map();
 function compositePremiumMaster(ctx,profile,timing,pos,size,phase,side,route){
  if(!masterPalette[profile]||phase<0||timing.alpha<.015)return;
  const step=Math.round(timing.t*60),variant=(route?.path||0)%8,
   alpha=Math.round(timing.alpha*32)/32,key=profile+':'+phase+':'+step+':'+variant+':'+alpha;
  let c=premiumMasterFrames.get(key);
  if(c){premiumMasterFrames.delete(key);premiumMasterFrames.set(key,c);}
  else{
   if(premiumMasterFrames.size>=32){
    const first=premiumMasterFrames.keys().next().value;c=premiumMasterFrames.get(first);premiumMasterFrames.delete(first);
    c.getContext('2d').clearRect(0,0,256,256);
   }else{c=document.createElement('canvas');c.width=c.height=256;}
   // Paint a positive-facing normalized cell, then mirror at the destination.
   paintPremiumMaster(c.getContext('2d'),profile,{t:step/60,alpha},{x:128,y:175},150,phase,1,{path:variant});
   premiumMasterFrames.set(key,c);
  }
  const w=256*size/150;
  ctx.save();ctx.translate(pos.x,pos.y+28-size*.5);ctx.scale(side,1);
  ctx.globalCompositeOperation='screen';ctx.drawImage(c,-w/2,-w/2,w,w);ctx.restore();
 }
 function paintSkillSourceFrame(ctx,id,a,profile,signature,timing,pos,baseSize,allowHue=true,route=null,phase=-1,side=1,premium=true){
 if(!a)return -1;
 const size=baseSize*timing.scale*(signature?.scale||1);
 const index=Math.floor(Math.pow(timing.t,signature?.curve||1)*(a.frames-1));
 // Keep normal attacks and secondary status clips on their existing path.
 if(baseSize>=126&&premium)compositePremiumMaster(ctx,profile,timing,pos,size,phase,side,route);
 ctx.save();ctx.globalAlpha*=timing.alpha;
 ctx.shadowColor=spriteTints[profile]||'#efd6a2';ctx.shadowBlur=signature?.glow||5;
 if(allowHue&&signature?.hue)ctx.filter='hue-rotate('+signature.hue+'deg)';
 let painted=false;
 if(route&&['blade','strategy'].includes(profile)&&phase>=0){
  const t=timing.t,e=t*t*(3-2*t),path=Number(route.path)||0,spread=Number(route.spread)||0;
  // Eight geometry families: thrust, rising cut, descending cut, cross,
  // turning sweep, orbit, split advance, plunging strike. Strategy uses
  // convergence / translation / orbit of the source seal, not sword slashes.
  ctx.translate(pos.x,pos.y+28-size/2);ctx.scale(side,1);
  let dx=0,dy=0,angle=0,scale=1;
  if(profile==='blade'){
   const d=size*.24*(phase===0?1-e:phase===1?e:1-e);
   const arcs=[[d,0,0],[d,-d,-.55],[d,d,.58],[d*.65,-d*.45,.72],[0,0,.95*(e-.5)],[d*Math.cos(e*Math.PI*2),d*.45*Math.sin(e*Math.PI*2),e*.8],[d*.9,-d*.4,.22],[-d*.25,-d,.95]];
   [dx,dy,angle]=arcs[path%8];scale=phase===1?.76+.12*e:phase===2?.82+.18*e:.7;
  }else{
   const d=size*.16*(phase===0?1-e:phase===1?e:1-e);
   const arcs=[[0,d,0],[d,-d,0],[0,-d,0],[-d,d,0],[0,0,.12*(e-.5)],[d*Math.cos(e*Math.PI*2),d*.5*Math.sin(e*Math.PI*2),.12*e],[d,0,0],[0,-d*1.4,0]];
   [dx,dy,angle]=arcs[path%8];scale=(phase===1?.57+.11*e:phase===2?.70+.18*e:.65)*(1+Math.min(3,spread)*.035);
  }
  ctx.translate(dx,dy);ctx.rotate(angle);ctx.scale(scale,scale);
  painted=atlasCel(ctx,id,a,index,0,size/2,size,size);
 }else painted=atlasCel(ctx,id,a,index,pos.x,pos.y+28,size,size);
 ctx.restore();return painted?index:-1;
}
// SIMPLE VFX CLOSURE: native animated source is the primary master for
// all 14 families. R1/R2 geometry and R3 offline Blender sources remain
// available for production review, not stacked over every battle action.
// Nothing here selects targets, changes P2 time, or changes damage/Save.
const simpleVfxSizes=Object.freeze({blade:124,rage:132,charge:128,arrow:112,dragon:140,fire:130,water:126,lightning:130,poison:116,heal:108,guard:110,morale:100,strategy:132,curse:114});
const simpleVfxPolicy=Object.freeze({revision:'SIMPLE_SOURCE_LOCK_CANDIDATE',profiles:14,source:'native-animated-atlas',releaseMark:'registered C9 compact or exact SIG',visualEndMs:940,geometryOverlay:false,offlineR3:'retained, not deployed'});
function simpleRoleProfile(profile,kind){
 if(kind==='heal')return 'heal';
 if(kind==='support')return ['guard','curse','poison'].includes(profile)?profile:'morale';
 return semanticProfiles[profile]?profile:'blade';
}
function simpleTiming(elapsed,phase){
 const start=phase===0?0:phase===1?220:430,end=phase===0?220:phase===1?430:940;
 const t=clamp((elapsed-start)/(end-start),0,1),rise=clamp(t/.10,0,1),fall=clamp((1-t)/.26,0,1);
 return {t,alpha:rise*fall*.96,scale:1+.055*Math.sin(Math.PI*t)};
}
function paintSimpleSkill(ctx,ev,elapsed,phase,pos,profile,kind,opts={}){
 if(phase<0||elapsed<0||elapsed>=940)return {drawn:false,source:false,mark:false,id:null};
 profile=simpleRoleProfile(profile,kind);
 const cue=phase>=2&&sourceEffects[opts.cue]?opts.cue:null;
 const timing=simpleTiming(elapsed,phase),signature=heroSpriteSignature(ev?.attacker?.id);
 const recovered=nativeVfxPhase(ev,phase,kind,opts,timing,profile);
 const id=recovered?.tx||cue||semanticProfiles[profile][Math.min(phase,2)],a=sourceEffects[id];
 if(phase===0&&opts.native&&!recovered){for(const next of semanticProfiles[profile].slice(1))if(sourceEffects[next]){atlasImage(next,sourceEffects[next]);nativeHdImage(next);}}
 const crowd=opts.targets>=4?.80:opts.targets>=2?.91:1,base=simpleVfxSizes[profile],size=Math.round((phase===0?Math.min(92,base):base)*crowd);
 let drawn=false,source=false,mark=false,index=-1;
 if(a){
  const curve=signature?.curve||1;
  index=Math.min(a.frames-1,Math.max(0,Math.floor(Math.pow(timing.t,curve)*(a.frames-1))));
  ctx.save();ctx.globalAlpha*=timing.alpha;ctx.translate(pos.x,pos.y+25);
  if(!cue&&['blade','rage','arrow','charge','dragon'].includes(profile)&&ev?.attacker?.team==='e')ctx.scale(-1,1);
  let w=size*timing.scale;
  if(recovered){
    // Packed atlas uses normalized 128px cels. Translate original offsets
    // to native squad scale; compress the original 12fps order into the
    // existing P2 presentation window, not the combat clock.
    w*=clamp(Number(recovered.scale)||1,.65,1.65)*(phase===0?Math.min(1.08,recovered.visualScale||1):recovered.visualScale||1);
    const flip=ev?.attacker?.team==='e';
    ctx.translate(clamp(Number(flip?recovered.X2:recovered.X1)||0,-120,120)*.35,-clamp(Number(flip?recovered.Y2:recovered.Y1)||0,-160,160)*.35);
    if(recovered.isAdd===1)ctx.globalCompositeOperation='lighter';
    index=Math.min(a.frames-1,Math.max(0,Math.floor((recovered.clipT??timing.t)*(a.frames-1))));
    if(recovered.full&&opts.native){
      if(nativeVfxFullscreen.get(ev)===elapsed){ctx.restore();return {drawn:true,source:false,mark:false,id,profile,index,size};}
      nativeVfxFullscreen.set(ev,elapsed);
      ctx.restore();ctx.save();ctx.globalAlpha*=timing.alpha;
      w=Math.min(ctx.canvas.width*.65,ctx.canvas.height*.86)*timing.scale*Math.min(1.10,recovered.visualScale||1);
      source=atlasCel(ctx,id,a,index,ctx.canvas.width*.5,ctx.canvas.height*.5+w*.5,w,w);
    }else source=atlasCel(ctx,id,a,index,0,0,w,w);
  }else source=atlasCel(ctx,id,a,index,0,0,w,w);
  ctx.restore();drawn=source;
  if(source&&recovered&&opts.native&&window.__P2_ENABLE_QA__){metrics.nativeSourceDraws=(metrics.nativeSourceDraws||0)+1;metrics.lastNativeSource={skill:ev.skill,skillId:recovered.skillId,tx:id,classification:recovered.classification||'SOURCE_ID_LINK',phase,index,quality:recovered.quality,key:recovered.planKey};}
  if(source&&timing.alpha>.01&&window.__P2_ENABLE_QA__&&opts.native){
   metrics.sourceFx++;metrics.bySourceFx[id]=(metrics.bySourceFx[id]||0)+1;
   const label=['charge','release','contact','fade'][phase];
   metrics.byPhase[label]=(metrics.byPhase[label]||0)+1;
   metrics.lastSprite={id,index,frames:a.frames,elapsed,alpha:timing.alpha,phase:label,hero:signature?.id||null,style:signature?.style??null,profile};
  }
 }
 // Preserve exact registered-name identity, but only as a compact release
 // mark. Existing named signature art is preferred over generic geometry.
 // Do not paint an attack mark over a pure heal or morale recipient.
 const style=ev&&skillStyle(ev);
 if(phase===1&&(!recovered||recovered.identityMark)&&opts.mark!==false&&style&&!['heal','support'].includes(kind)){
  const sig=art6.signatures?.[style.key],v={ev,elapsed,actor:true,hit:false};
  if(Number.isInteger(sig)){
   const a=art6.fx.SIG,w=68*timing.scale;
   ctx.save();ctx.globalAlpha*=timing.alpha*.76;ctx.translate(pos.x,pos.y-22);
   if(ev?.attacker?.team==='e')ctx.scale(-1,1);
   mark=atlasCel(ctx,'C6_SIG',a,sig,0,w*.5,w,w);ctx.restore();
   if(mark&&window.__P2_ENABLE_QA__){metrics.lastC6={id:'SIG',index:sig,profile};metrics.lastSkillLayer={...style,phase,compact:true};}
  }
  if(!mark)mark=drawSkillLayer(ctx,v,phase,pos,kind,false,true);
  drawn=drawn||mark;
 }
 // A missing/late-decoding source may use its exact cell, not another
 // skill's sprite. No fallback art on explicit morale/status outcomes.
 if(!drawn&&!cue&&style&&!['heal','support'].includes(kind)){
  drawn=drawSkillLayer(ctx,{ev,elapsed,actor:phase<2,hit:phase>=2},phase,pos,kind,false,true);
  mark=drawn;
 }
 return {drawn,source,mark,id,profile,index,size};
}
function effects(ctx,u,now,pos,v){
 if(!v.active||(!v.actor&&!v.hit&&!v.cue))return;
 const f=family(u),af=family(v.ev?.attacker),row=families.indexOf(af),phase=['charge','release','contact','fade'].indexOf(v.phase);
 if(v.ev?.skill){
  const direct=v.rows||[],k=effectKind(v,af),kind=phase>=2&&direct.length?effectKind({...v,actor:false},af):k;
  // Charge/release are actor-only; contact/fade only actual native recipients.
  if(phase<0||v.elapsed>=940||(phase<2?!v.actor:!v.hit&&!v.cue))return;
  const profile=semanticProfile(v.ev,af,kind);
  const actualDamage=direct.some(h=>hitRole(h)==='damage'),actualHeal=direct.some(h=>hitRole(h)==='heal');
  const cue=phase>=2&&(!actualDamage&&!actualHeal||v.elapsed>=800)?v.cue:null;
  const count=phase>=2?Math.max(1,targetRoles(v.ev,paintHits(v.ev,now)).length,new Set((recordedFrames.get(v.ev)?.mobileSourceMoraleChanges||[]).filter(x=>x.appliedDelta!==0).map(x=>x.targetId)).size):1;
  const damageTargets=phase>=2?targetRoles(v.ev,paintHits(v.ev,now)).filter(x=>x.role==='damage').length:0;
  const result=paintSimpleSkill(ctx,v.ev,v.elapsed,phase,pos,profile,kind,{cue,targets:count,damageTargets,native:true});
  if(result.drawn)metrics.fx++;
  else if(v.elapsed<920&&ready(fx)){
   // Last resort: existing family atlas, never add a second hit or cue.
   const timing=simpleTiming(v.elapsed,phase);
   if(!cue&&!['heal','support'].includes(kind)){ctx.save();ctx.globalAlpha=timing.alpha;ctx.globalCompositeOperation='screen';if(cel(ctx,fx,row,phase,pos.x,pos.y+22,98,100,u.team==='e'))metrics.fx++;ctx.restore();}
  }
  // Retain a single small projectile on the true damage path, no duplicates.
  if(v.actor&&phase===1&&(['archer','strategist'].includes(af)||kind==='magic')){
   const t=clamp((v.elapsed-220)/210,0,1);
   for(const {target,role} of targetRoles(v.ev,paintHits(v.ev,now))){
    if(role!=='damage'||same(target,v.ev.attacker))continue;
    const end=coords(target);if(!end||!Number.isFinite(end.x))continue;
    const dx=end.x-pos.x,dy=end.y-pos.y,dist=Math.hypot(dx,dy)||1;
    const x=pos.x+dx*t,y=pos.y+dy*t-18-Math.sin(t*Math.PI)*18;
    const projectile=profile==='poison'?'txf_3_8':kind==='magic'?'TX_sf_0125':'TX_hit1_0111',atlas=sourceEffects[projectile];
    let drawn=false;
    if(atlas){const n=Math.min(atlas.frames-1,Math.floor(t*atlas.frames)),size=kind==='magic'?42:58;
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx)+(projectile==='TX_hit1_0111'?.35:0));ctx.globalAlpha=.88;
     drawn=atlasCel(ctx,projectile,atlas,n,0,size*.5,size,size);ctx.restore();
     if(drawn&&window.__P2_ENABLE_QA__){metrics.nativeProjectileDraws=(metrics.nativeProjectileDraws||0)+1;metrics.lastNativeProjectile={id:projectile,team:target.team,slot:target.slot};}
    }
    if(!drawn){ctx.save();ctx.strokeStyle=kind==='magic'?'#c5e4ff':'#f5dfa0';ctx.lineWidth=1.8;ctx.globalAlpha=.8;
     ctx.beginPath();ctx.moveTo(x-dx/dist*18,y-dy/dist*18);ctx.lineTo(x,y);ctx.stroke();ctx.restore();}
    metrics.projectiles++;
   }
  }
  return;
 }
 polishedFx(ctx,u,pos,v,af);
 // Explicit presentation mappings; do not equate WLY2 IDs with Mobile skill IDs.
 const direct=v.rows||[];
 const k=direct.length&&phase>=2?effectKind({...v,actor:false},af):effectKind(v,af),sourceId=v.actor&&phase===0?'TX_juqi_BUFF':v.actor&&phase===1?(k==='magic'?'TX_sf_0104':k==='support'||k==='heal'?'TX_shiqi_BUFF':'TX_sf_0106'):v.hit&&phase>=2?(k==='magic'?'TX_hit_0104':'TX_hit_0106'):null;
 // Only recorded hit data is used for status cues. The target's troop
 // family must never determine the attacker's impact visual.
 const hitRows=direct;
 const tags=String(hitRows.map(h=>[h.kind,h.tag,h.status?.kind||h.status,h.statusId,h.nlEffectBlock].join(' ')).join(' ')).toLowerCase();
 const statusRules=[[/poison|trúng độc|nhiễm độc/,'poison'],[/burn|thiêu đốt/,'burn'],[/confus|hỗn loạn/,'confusion'],[/ironwall|shield|guard|ward|khiên/,'guard'],[/lifesteal|hút máu/,'lifesteal'],[/stun|daze|choáng/,'daze'],[/focus/,'focus']];
 const statusId=fxStatus[statusRules.find(([re])=>re.test(tags))?.[1]];
 const familyPair={infantry:['TX_sf_0106','TX_hit_0106'],spear:['TX_sf_0115','TX_hit_0115'],cavalry:['TX_sf_0125','TX_hit_0125'],archer:['TX_sf_0111','TX_hit_0111'],strategist:['TX_sf_0104','TX_hit_0104'],support:['TX_shiqi_BUFF','TX_shiqi_BUFF'],drum:['TX_shiqi_BUFF','TX_shiqi_BUFF']}[af];
 const skill=Boolean(v.ev?.skill);
 let desired=null;
 const profile=semanticProfile(v.ev,af,k),motif=semanticProfiles[profile];
 const signature=skill?heroSpriteSignature(v.ev?.attacker?.id):null;
 if(v.actor&&phase===0)desired=motif?.[0]||(skill?'TX_shifa_BUFF':'TX_juqi_BUFF');
 else if(v.actor&&phase===1)desired=motif?.[1]||(k==='heal'||k==='support'?'TX_shiqi_BUFF':k==='magic'?'TX_sf_0104':familyPair?.[0]);
 else if((v.hit||v.cue)&&phase>=2){
   // A status cue must not swallow the actual damage impact.
   const impact=motif?.[2]||(k==='heal'||k==='support'?'TX_shiqi_BUFF':k==='magic'?'TX_hit_0104':familyPair?.[1]);
   const secondary=v.cue||statusId;
   desired=v.hit&&v.elapsed<800?impact:(secondary||impact);
 }
 const actualId=sourceEffects[desired]?desired:sourceEffects[sourceId]?sourceId:null;
 const a=sourceEffects[actualId];
 const custom=skill&&skillStyle(v.ev);
 let painted=!custom&&c6Fx(ctx,v,k,phase,pos,skill,Boolean(v.cue||statusId),profile);
 if(a&&!painted){
   const secondary=Boolean(v.hit&&(v.cue||statusId));
   const timing=spriteTiming(v.elapsed,phase,secondary);
   // Single source sprite per unit. Modest glow and a smooth fade, no extra
   // full-screen layers; use actual atlas frames in chronological order.
   const index=paintSkillSourceFrame(ctx,actualId,a,profile,signature,timing,pos,skill?(phase===0?126:152):98,!(v.cue||statusId),v.cue||statusId?null:custom,phase,v.ev?.attacker?.team==='e'?-1:1,!!skill&&(phase<2||!!v.hit&&v.elapsed<800||!(v.cue||statusId)));
   painted=index>=0;
   if(painted&&timing.alpha>.01){
     metrics.sourceFx++;metrics.bySourceFx[actualId]=(metrics.bySourceFx[actualId]||0)+1;metrics.byPhase[v.phase]=(metrics.byPhase[v.phase]||0)+1;
     metrics.lastSprite={id:actualId,index,frames:a.frames,elapsed:v.elapsed,alpha:timing.alpha,phase:v.phase,hero:signature?.id||null,style:signature?.style??null,profile};
   }
 }
 const show=v.actor&&phase<2||(v.hit||v.cue)&&phase>=2;
 if(show&&ready(fx)){
   ctx.save();ctx.globalAlpha=phase===3?.55:.88;ctx.globalCompositeOperation='screen';
   if(!painted){
     const timing=spriteTiming(v.elapsed,phase,Boolean(v.hit&&(v.cue||statusId)));
     ctx.globalAlpha=timing.alpha;
     if(cel(ctx,fx,row,phase,pos.x,pos.y+22,skill?100:82,skill?105:85,u.team==='e'))metrics.fx++;
   }else metrics.fx++;
   ctx.restore();
 }
 if(custom)drawSkillLayer(ctx,v,phase,pos,k,Boolean(v.cue||statusId));
 // Ranged trail is anchored to actual native recorded hit targets.
 if(v.actor&&phase===1&&(['archer','strategist'].includes(f)||k==='magic')){
   const targets=targetRoles(v.ev,paintHits(v.ev,now)).filter(x=>x.role==='damage'&&!same(x.target,v.ev.attacker)).map(x=>x.target);for(const target of targets){
   const end=coords(target);if(!end||!Number.isFinite(end.x))continue;
   const t=clamp((v.elapsed-220)/210,0,1),x=pos.x+(end.x-pos.x)*t,y=pos.y+(end.y-pos.y)*t-18-Math.sin(t*Math.PI)*22;
   const dx=end.x-pos.x,dy=end.y-pos.y,dist=Math.hypot(dx,dy)||1;
   ctx.save();ctx.strokeStyle=f==='strategist'?'#b6e4ff':'#f6dd96';ctx.lineWidth=f==='strategist'?2.5:1.6;ctx.shadowBlur=5;ctx.shadowColor=ctx.strokeStyle;
   // Ranged squads share the recorded target; extra trails are visual only.
   const lanes=f==='archer'?[-7,0,7]:[0];
   for(const lane of lanes){const ox=-dy/dist*lane,oy=dx/dist*lane;ctx.beginPath();ctx.moveTo(x+ox-dx/dist*21,y+oy-dy/dist*21);ctx.lineTo(x+ox,y+oy);ctx.stroke();metrics.projectiles++;}
   ctx.restore();
 }
 }
}
// R2 visual evidence: the legacy P4 aura is an opaque cropped illustration
// (a visible gold rectangle in drum-support and morale-lock screenshots).
// Native land combat already has exact source atlas FX. Do not stack the
// old illustration over it. CL/naval/asset-load fallback stays unchanged.
const legacyP41Aura=p41DrawAura;
p41DrawAura=function(ctx,kind,x,y,progress,alpha,scale=1){
 if(!battle||battle.mode==='cltq'||battle.nlContentC?.kind==='naval'||!premiumReady())
  return legacyP41Aura.apply(this,arguments);
 if(kind!==0)return; // exact D2 strike/heal/status sprites own these effects
 // A drum is a rally, not a damaging explosion. Two small ground ripples;
 // actual morale recipients are rendered separately from the native event.
 const t=clamp(progress||0,0,1),a=clamp(alpha||0,0,1);
 ctx.save();ctx.globalAlpha=a*.62;ctx.strokeStyle='#efca7a';ctx.lineWidth=2;
 ctx.shadowColor='#e5b866';ctx.shadowBlur=5;
 for(const r of [25+14*t,36+16*t]){
  ctx.beginPath();ctx.ellipse(x,y+56,r,r*.30,0,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
};
const legacyP41Trajectory=p41DrawTrajectory;
p41DrawTrajectory=function(ctx,from,to,t,kind){
 if(!battle||battle.mode==='cltq'||battle.nlContentC?.kind==='naval'||!premiumReady())
  return legacyP41Trajectory.apply(this,arguments);
 // Source D2 owns the actual projectile or melee approach, not an
 // additional generic glowing orb over every attack.
};
// Source-native squads replace legacy drawing; fallback only if assets are unavailable.
const legacyCoords=coords;
// E03 composition: close the opposing 3x3 formations and enlarge native land silhouettes.
// Coordinates remain canvas-space; P2 slots, target selection and Save are untouched.
const battleLayout=desktop=>desktop?{center:528,column:148,edgeGap:60,top:104,row:140}:{left:176,right:880,column:112,top:148,row:110};
coords=function(u){
 if((!sourceTroopCount&&!premiumReady())||battle?.mode==='cltq'||battle?.nlContentC?.kind==='naval')return legacyCoords(u);
 const row=Math.floor(u.slot/3),col=u.slot%3,desktop=paintDesktop(),layout=battleLayout(desktop);
 if(!desktop)return {x:u.team==='p'?layout.left+col*layout.column:layout.right-col*layout.column,y:layout.top+row*layout.row};
 // Center the occupied slot columns around the battlefield midpoint with a
 // constant 60px formation-edge gap, for both 1v1 and full 5v5 lineups.
 const side=Array.isArray(battle?.[u.team])?battle[u.team]:[];
 let minCol=side.length?2:0,maxCol=side.length?0:2;
 for(const v of side){const col=Math.max(0,Math.min(2,Number(v.slot)%3));minCol=Math.min(minCol,col);maxCol=Math.max(maxCol,col);}
 const width=(maxCol-minCol)*layout.column+layout.column,mid=(minCol+maxCol)/2;
 const center=layout.center+(u.team==='p'?-1:1)*(width/2+layout.edgeGap/2);
 return {x:center+(u.team==='p'?1:-1)*(col-mid)*layout.column,y:layout.top+row*layout.row};
};
function battleSize(model,desktop,row){const f=model?.family||'',land=desktop&&battle?.mode!=='cltq'&&battle?.nlContentC?.kind!=='naval',scale=land?(f==='support'?1.06:1.12):1;return premiumArt.height(model,desktop,row)*scale;}
// R1: troop silhouette strength follows recorded HP, never changes troops/HP.
function identityFormation(points,u,v){
 const before=v.active?previousState(v.ev):null;
 const old=before?.[u.team]?.find(x=>x.slot===u.slot);
 // Do not remove figures before the actual contact. Preserve death poses.
 const hp=(v.active&&(v.elapsed<430||v.action==='disappear')&&old)?old.hp:u.hp;
 const ratio=clamp(Number(hp||0)/Math.max(1,Number(u.maxHp||1)),0,1);
 const count=ratio<=0?1:Math.max(1,Math.ceil(points.length*ratio));
 if(count>=points.length)return points;
 return [...points].sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||a[1]-b[1]||a[0]-b[0]).slice(0,count).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
function sourceSquadPosition(u,pos,v){
 const f=family(u),target=v.active&&v.actor?(v.rows&&insideCombatPaint?paintHits(v.ev,combatPaintFrame.now):displayHits(v.ev)).find(h=>h.target&&hitRole(h)==='damage'&&!same(h.target,u))?.target:null;let mx=0,my=0;
 const moving=v.actor&&['infantry','spear','cavalry'].includes(f)&&target&&v.elapsed>=170&&v.elapsed<940;
 if(moving){const end=coords(target),dx=end.x-pos.x,dy=end.y-pos.y,dist=Math.hypot(dx,dy)||1;const gap=paintDesktop()?(f==='spear'?132:f==='cavalry'?104:112):(f==='spear'?112:f==='cavalry'?76:94);const distance=Math.max(0,dist-gap);const q=clamp((v.elapsed-170)/260,0,1),back=clamp((940-v.elapsed)/290,0,1);// CE04: preserve the exact contact/return phases and travel distance;
 // use zero-velocity endpoints rather than snapping into the contact hold.
 const ease=x=>x*x*(3-2*x),approach=f==='cavalry'?q*q*q*(10+q*(-15+6*q)):f==='spear'?ease(q):ease(q);
 const t=v.elapsed<430?approach:v.elapsed<650?1:ease(back);mx=dx/dist*distance*t;my=dy/dist*distance*t;}
 return {x:pos.x+mx,y:pos.y+my,moving:Boolean(moving&&(v.elapsed<430||v.elapsed>=650))};
}
// Soft ground contact, cached once per silhouette footprint. Keep team rim
// small and opaque enough to identify factions; no blur/filter on soldiers.
const troopContactShadows=new Map();
function troopGroundContact(ctx,px,py,size,mounted,team,motion=null){
 const wide=mounted?1:0,key=wide;
 let im=troopContactShadows.get(key);
 if(!im){
  im=document.createElement('canvas');im.width=96;im.height=48;
  const g=im.getContext('2d');g.translate(48,24);g.scale(1,.48);
  const shadow=g.createRadialGradient(0,0,0,0,0,44);
  shadow.addColorStop(0,'rgba(13,20,18,.64)');shadow.addColorStop(.42,'rgba(13,20,18,.40)');shadow.addColorStop(1,'rgba(13,20,18,0)');
  g.fillStyle=shadow;g.fillRect(-48,-50,96,100);troopContactShadows.set(key,im);
 }
 const w=size*(mounted?.75:.57),h=size*(mounted?.27:.22);
 const x=px+(motion?.x||0),y=py+Math.min(1,motion?.y||0)*.15;
 ctx.save();ctx.drawImage(im,x-w*.5,y-h*.5+1,w,h);
 ctx.fillStyle='rgba(14,22,17,.42)';ctx.beginPath();ctx.ellipse(x,y,w*.27,h*.17,0,0,Math.PI*2);ctx.fill();
 if(team){ctx.strokeStyle=team;ctx.globalAlpha*=.78;ctx.lineWidth=1.05;ctx.beginPath();ctx.ellipse(x,y+1,w*.29,h*.19,0,.12,Math.PI-.12);ctx.stroke();}
 ctx.restore();
}
function sourceSquad(ctx,u,now,pos,v){
 const f=family(u),id=sourceTroopId(u,f),a=sourceTroops[id];if(!a||!ready(atlasImage(id,a)))return false;if(u.hp<=0&&!v.hit)return pos;
 const row=Math.floor(u.slot/3),desktop=paintDesktop(),pm=premiumModel(u),model=pm||{family:f,mountedVisual:f==='cavalry'},sz=pm||desktop?battleSize(model,desktop,row):(f==='cavalry'?53:42)*(0.86+row*.07),display=sourceSquadPosition(u,pos,v),{x,y}=display;
 const dense=['infantry','spear','archer'].includes(f),dir=u.team==='e'?-1:1;const offsets=pm?combatFormation(pm,u.team,desktop):desktop?premiumArt.formation(model,u.team,true):(dense?[-1,0,1].flatMap(r=>[-1,0,1].map(c=>[(c*27+r*8)*dir,r*18])):[[0,-13],[-26,2],[26,2],[ -17,20],[17,20]]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);ctx.save();if(v.action==='disappear')ctx.globalAlpha=1-v.frame*.23;
 for(const [i,[dx,dy]] of identityFormation(offsets,u,v).entries()){const px=x+dx,py=y+dy+(pm||desktop?8:22),size=pm?sz*(1+dy/1500):sz;troopGroundContact(ctx,px,py,size,model.mountedVisual||f==='cavalry',u.team==='e'?'#e2816b':'#8ad9ee');if(sourceTroopCel(ctx,u,f,{...v,moving:display.moving},px,py,size,size,i)){metrics.soldiers++;metrics.raster++;}}
 ctx.restore();if(!document.querySelector('.nl-side-battle-cards')){const name=String(u.name||u.id||''),bx=x-39,by=y+38,hp=clamp(Number(u.hp||0)/Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),0,1),morale=clamp((u.morale||0)/100,0,1);ctx.save();ctx.textAlign='center';ctx.font='600 12px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#14201b';ctx.strokeText(name,x,y-38);ctx.fillStyle='#f7ead3';ctx.fillText(name,x,y-38);ctx.fillStyle='rgba(15,22,20,.84)';ctx.fillRect(x-30,y-31,60,5);ctx.fillStyle=u.team==='e'?'#d87b69':'#7ccce1';ctx.fillRect(x-30,y-31,60*hp,5);ctx.fillStyle='#efce87';ctx.fillRect(x-30,y-24,60*morale,2);ctx.restore();}metrics.groups++;metrics.byAction[v.action]=(metrics.byAction[v.action]||0)+1;metrics.byFamily[f]=(metrics.byFamily[f]||0)+1;return display;
}
// PREMIUM48 presentation consumes the native event and exact assigned appearance.
// Keep sourceSquad as the fallback for excluded NPCs, naval units and load failures.
function premiumSquad(ctx,u,now,pos,v){
 const model=premiumModel(u);if(!model||!premiumReady()||battle?.nlContentC?.kind==='naval')return false;
 if(u.hp<=0&&!v.hit)return pos;
 const original=originalModel(u),useOriginal=originalReady(original);
 const f=model.family,row=Math.floor(u.slot/3),mounted=model.mountedVisual||f==='cavalry';
 // Tighter chibi silhouettes: enlarge desktop land figures, retain established narrow layout.
 const sideCards=paintDesktop();
 const size=battleSize(model,sideCards,row);
 const display=sourceSquadPosition(u,pos,v),{x,y}=display,offsets=combatFormation(model,u.team,sideCards);
 const team=u.team==='e'?'#e2816b':'#8ad9ee',cv={...v,moving:display.moving,family:f};
 const figures=identityFormation(offsets,u,v);
 if(useOriginal)metrics.originalExpectedTroops+=figures.length;else metrics.premiumExpectedTroops+=figures.length;
 ctx.save();
 for(const [i,[dx,dy]] of figures.entries()){
  const px=x+dx,py=y+dy+8,celSize=size*(1+dy/1500);
  ctx.save();ctx.globalAlpha=v.action==='disappear'?Math.max(.1,1-v.frame*.23):1;
  const motion=premiumArt.motion(cv,now,i,u.team);
  troopGroundContact(ctx,px,py,celSize,mounted,team,motion);ctx.restore();
  const pose=useOriginal?originalPaint(ctx,original,cv,px,py,celSize,i,now,u.team,'battle',motion):null;
  if(pose){
   metrics.originalTroops++;metrics.soldiers++;metrics.raster++;
   metrics.originalById[original.sourceId]=(metrics.originalById[original.sourceId]||0)+1;
   metrics.originalByPose[pose]=(metrics.originalByPose[pose]||0)+1;
  }else if(premiumLockedPaint(ctx,model,original,cv,px,py,celSize,i,now,u.team,motion)){
   metrics.premiumTroops++;metrics.soldiers++;metrics.raster++;
   metrics.premiumByModel[model.id]=(metrics.premiumByModel[model.id]||0)+1;
   const frame=motion.frame;
   metrics.premiumByFrame[frame]=(metrics.premiumByFrame[frame]||0)+1;
  }
 }
 ctx.restore();
 // Read the native HP and morale values; team identity remains unambiguous
 // even if a historical elite uniform or tier-IV armor has the enemy color.
 if(!sideCards){
 const name=String(u.name||u.id||''),top=y-53,hp=clamp(Number(u.hp||0)/Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),0,1),morale=clamp((u.morale||0)/100,0,1);
 ctx.save();ctx.textAlign='center';ctx.font='600 12px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#121e20';ctx.strokeText(name,x,top);ctx.fillStyle='#fff2d7';ctx.fillText(name,x,top);
 ctx.fillStyle='rgba(11,20,20,.92)';ctx.fillRect(x-33,top+5,66,6);ctx.fillStyle=team;ctx.fillRect(x-33,top+5,66*hp,6);
 ctx.fillStyle='#efce87';ctx.fillRect(x-33,top+12,66*morale,2);
 const marks=model.sourceAppearanceId?4:model.visualTier||1;ctx.fillStyle=model.sourceAppearanceId?'#f4ca70':team;
 for(let i=0;i<marks;i++)ctx.fillRect(x-(marks-1)*4+i*8-2,top+16,4,2);
 ctx.restore();}metrics.groups++;if(useOriginal)metrics.originalGroups++;else metrics.premiumGroups++;metrics.byAction[v.action]=(metrics.byAction[v.action]||0)+1;metrics.byFamily[f]=(metrics.byFamily[f]||0)+1;
 return display;
}
// Barracks: use the same genuine troop atlas as the battlefield, not a
// placeholder badge. No troop selection, Save or battle-rule changes.
let barracksDrawn=0,barracksScheduled=false;
function paintBarracksTroops(){
 barracksScheduled=false;
 if(!Object.keys(sourceTroops).length)return;
 for(const card of document.querySelectorAll('#view .nlw-unit')){
  if(card.closest('.nl-pane-hidden,[hidden]')||card.querySelector('.nlw-source-preview'))continue;
  const crest=card.querySelector('.nlw-crest');if(!crest)continue;
  const familyClass=[...crest.classList].find(v=>v.startsWith('nlw-family-'))||'';
  const type=familyClass.replace('nlw-family-','');
  const name=(card.querySelector('.nlw-txt b')?.textContent||'').toLowerCase();
  const mapping={infantry:'BZ1000',spear:'BZ2000',cavalry:'BZ3000',archer:'BZ4000',strategist:'BZ5100',drum:'BZ5230',dancer:'BZ5000'};
  const id=(/trống|đánh trống|cổ vũ/.test(name)?'BZ5230':/vũ cơ|ca cơ/.test(name)?'BZ5000':mapping[type]||'BZ1000')+'_1';
  const a=sourceTroops[id],im=a&&atlasImage(id,a);
  if(!a||!ready(im))continue;
  const preview=document.createElement('canvas');preview.width=100;preview.height=100;
  preview.className='nlw-source-preview';preview.dataset.sourceAtlas=id;
  preview.setAttribute('role','img');preview.setAttribute('aria-label','Hình binh chủng trong chiến đấu');
  const ctx=preview.getContext('2d'),idle=a.clips.idle||a.clips.stand||a.clips.attack;
  if(!ctx||!idle?.length||!atlasCel(ctx,id,a,idle[0],50,95,79,88))continue;
  crest.replaceWith(preview);barracksDrawn++;
 }
}
function scheduleBarracks(){
 if(barracksScheduled)return;barracksScheduled=true;
 if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('troop-catalogue',80,paintBarracksTroops);else requestAnimationFrame(paintBarracksTroops);
}
const barracksRoot=document.getElementById('view');
if(barracksRoot){
 new MutationObserver(scheduleBarracks).observe(barracksRoot,{childList:true});
 // The atlas cache attaches the repaint listener when each atlas is requested.
 document.addEventListener('nl:screen-page-changed',scheduleBarracks);scheduleBarracks();
}


// FORMATION-01.9: a single large representative of the exact active battle model.
// Crop transparent source padding once; never paint a miniature 9-soldier grid
// in desktop War Room. The logical army, combat renderer and formation stay unchanged.
const warShowcasePainted=new WeakMap();
function paintWarTroopShowcase(c,ctx,appearance,model){
 const original=originalModel(appearance),useOriginal=originalReady(original);
 const image=useOriginal?originalImages.get(original.sourceId)?.idle_00:premiumImage;
 if(!model||!ready(image)||(!useOriginal&&!premiumReady()))return false;
 const [sw,sh]=useOriginal?[image.naturalWidth,image.naturalHeight]:premium48.cell;
 const index=useOriginal?0:model.frames[0].index;
 const sx=useOriginal?0:index%premium48.cols*sw,sy=useOriginal?0:Math.floor(index/premium48.cols)*sh;
 const source=useOriginal?'original-chibi':'premium48';
 const [cx,cy,cw,ch]=raidCrop(image,'war-showcase:'+source+':'+(useOriginal?original.sourceId:model.id),sx,sy,sw,sh);
 const scale=Math.min((c.width-8)/cw,(c.height-8)/ch),w=cw*scale,h=ch*scale;
 ctx.clearRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,sx+cx,sy+cy,cw,ch,(c.width-w)/2,(c.height-h)/2,w,h);
 c.dataset.e01Model=model.id;c.dataset.e01ArtSource=source;c.dataset.e01Painted='1';
 c.dataset.warShowcaseReady='1';c.dataset.warShowcaseSource=useOriginal?String(original.sourceId):model.id;
 troopArtReceipt(c,resolvedTroopArtIdentity(appearance));
 // If an exact original is still decoding, keep repainting until it is available.
 if(!original||useOriginal)warShowcasePainted.set(c,c.dataset.e01Appearance);
 return true;
}

 // A02-ID-ART: use the selected Mobile ID, never resolve a named troop by role alone.
 // Existing original images are reused without modifying the combat renderer.
 const a02StaticPainted=new WeakMap();
 function paintA02Troop(c){
  const id=String(c.dataset.a02TroopId||'');
  if(!id)return;
  const card=c.closest('.nl-a02-card-art'),parade=c.closest('.nl-a02-parade');
  if(!(card||c).offsetWidth)return;
  const u={team:'p',troop:c.dataset.premiumTroop,nlMobileTroop:{id}},
    original=originalModel(u),model=original?null:premiumModel(u),
    binding=original?'original-source-id':model?'premium-source-family-tier':'unavailable',
    modelId=original?original.id:model?.id||'';
  // Single native canvas owns the Combat-role catalogue card.
  const ctx=c.getContext('2d');if(!ctx)return;
  const note=parade?.querySelector('.nl-a02-art-note');
  if(!original&&!model){
   c.dataset.a02ArtBinding='unavailable';c.dataset.a02ArtModel='';c.dataset.a02Painted='0';
   if(card)card.dataset.a02ArtBinding=card.dataset.a02HasPortrait==='1'?'source-portrait':'unavailable';
   if(note)note.textContent='Chưa có sprite riêng';
   return;
  }
  if(original?!originalReady(original):!premiumReady())return;
  if(card){
   const key=binding+':'+id+':'+modelId;
   if(a02StaticPainted.get(c)===key)return;
   const im=original?originalImages.get(id).idle_00:premiumImage;
   const [sw,sh]=original?(original.targetedRecovery?[im.naturalWidth,im.naturalHeight]:originalCell(original)):premium48.cell;
   const index=original?0:model.frames[0].index,sx=original?0:index%premium48.cols*sw,sy=original?0:Math.floor(index/premium48.cols)*sh;
   const [cx,cy,cw,ch]=raidCrop(im,'a02:'+binding+':'+modelId,sx,sy,sw,sh);
   const scale=Math.min((c.width-4)/cw,(c.height-4)/ch),w=cw*scale,h=ch*scale;
   ctx.clearRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(im,sx+cx,sy+cy,cw,ch,(c.width-w)/2,(c.height-h)/2,w,h);
   a02StaticPainted.set(c,key);card.dataset.a02ArtBinding=binding;
   card.title=original?'Sprite đúng binh chủng':'Sprite tham chiếu theo loại và bậc';
   c.dataset.a02Painted='1';
  }else{
   const now=performance.now(),pose=c.dataset.nlA02Pose||'idle';
   const family=original?.family||model.family,mounted=family==='cavalry'||model?.mountedVisual;
   // A02: nine presentation-only figures, same selected identity and pose.
   const detail=c.classList.contains('nl-a02-detail-squad'),elapsed=pose==='idle'?0:Math.floor(now%950),
     v={action:pose,actor:pose==='attack',elapsed,moving:false,family};
   // Presentation only: retain nine figures, give the nearer rows a modest perspective scale.
   const points=(detail?[.42,.68,.94]:[.39,.66,.92]).flatMap((py,r)=>[.19,.50,.81].map(px=>[px+(mounted?0:(r-1)*.024),py,r]));
   ctx.clearRect(0,0,c.width,c.height);let painted=0,actualPose='';
   for(const [i,[px,py,row]] of points.entries()){
    const x=c.width*px,y=c.height*py,h=detail?(mounted?78:82):(mounted?88:92)*[.91,1,1.10][row];
    const rx=h*(mounted?.40:.30),ry=h*.072;
    // Soft outer contact shadow and a darker centre, below each native sprite.
    const shadow=ctx.createRadialGradient(x,y+2,0,x,y+2,rx);
    shadow.addColorStop(0,'rgba(10,9,13,.64)');shadow.addColorStop(1,'rgba(10,9,13,0)');
    ctx.save();ctx.translate(x,y+2);ctx.scale(1,ry/rx);ctx.translate(-x,-y-2);ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(x,y+2,rx,0,Math.PI*2);ctx.fill();ctx.restore();
    if(original){const frame=originalPaint(ctx,original,v,x,y,h,i,now,'p','preview');if(frame){painted++;actualPose=frame;}}
    else if(premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y,h,i,now,'p')){painted++;actualPose=String(premiumArt.motion(v,now,i,'p').frame);}
   }
   c.dataset.a02Painted=String(painted);c.dataset.a02ActualPose=actualPose;
   if(window.__P2_ENABLE_QA__)c.dataset.a02PaintTime=String(now);
   if(note){const label=original?'Đội hình 3 × 3':'Đội hình tham chiếu';note.title=original?'Nguồn sprite: '+original.pack:'Sprite tham chiếu theo loại và bậc';if(note.textContent!==label)note.textContent=label;}
  }
  c.dataset.a02ArtBinding=binding;c.dataset.a02ArtModel=modelId;
  c.dataset.a02ArtSourceId=id;
 }


const c04Painted=new WeakMap();
function paintC04Elite(c){
 const id=String(c.dataset.c04AppearanceId||''),u={troop:c.dataset.premiumTroop,team:'p',nlMobileElite:{id}},
  model=premiumModel(u);
 if(!model||String(model.sourceAppearanceId)!==id){troopArtReceipt(c,null);c.dataset.c04Painted='0';const caption=c.closest('.nl-e-unit-art')?.querySelector('figcaption');if(caption)caption.textContent='Chưa có chibi đúng ID';return;}
 if(!premiumReady()||c04Painted.get(c)===id)return;
 const ctx=c.getContext('2d');if(!ctx)return;
 ctx.clearRect(0,0,c.width,c.height);
 const mounted=model.mountedVisual||model.family==='cavalry',h=mounted?121:129,
  points=[.36,.63,.90].flatMap((py,r)=>[.20,.50,.80].map(px=>[px+(mounted?0:(r-1)*.018),py])),v={action:'idle',actor:false,elapsed:0,moving:false};
 let n=0;
 for(const [i,[px,py]] of points.entries()){
  const x=c.width*px,y=c.height*py;
  ctx.fillStyle='rgba(12,14,20,.48)';ctx.beginPath();ctx.ellipse(x,y+1,mounted?32:25,6,0,0,Math.PI*2);ctx.fill();
  if(premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y,h,i,0,'p'))n++;
 }
 c.dataset.c04Painted=String(n);troopArtReceipt(c,resolvedTroopArtIdentity(u));
 if(n===points.length)c04Painted.set(c,id);
}

let premiumPreviewTimer=0;
function premiumPaintHeroTroops(){
 for(const c of document.querySelectorAll('#view .nlh-stage-troop,#view .nl-deploy-army')){if(!c.isConnected||c.closest('.nl-pane-hidden,[hidden]')||!c.offsetWidth)continue;
 if(c.dataset.a02TroopId){paintA02Troop(c);continue;}
 if(c.classList.contains('rc-c04-squad')&&c.dataset.c04AppearanceId){paintC04Elite(c);continue;}
 // C03: respect the selected Mobile ID instead of the generic role atlas.
 if(c.dataset.c03PreviewId){
  const u={team:'p',troop:c.dataset.premiumTroop,nlMobileTroop:{id:c.dataset.c03PreviewId}},
   original=originalModel(u),model=premiumModel(u),ctx=c.getContext('2d');
  if(!ctx)continue;
  if(original?!originalReady(original):model&&!premiumReady())continue;
  ctx.clearRect(0,0,c.width,c.height);
  if(!original&&!model){troopArtReceipt(c,null);c.dataset.c03Painted='0';c.dataset.c03ArtBinding='unavailable';continue;}
  const now=performance.now(),v={action:'idle',actor:false,elapsed:0,moving:false,family:original?.family||model.family};
  const mounted=v.family==='cavalry'||model?.mountedVisual,h=mounted?96:104;
  const points=Array.from({length:9},(_,i)=>[c.width*(.20+(i%3)*.30+(mounted?0:(Math.floor(i/3)-1)*.015)),c.height*(.38+Math.floor(i/3)*.27)]);
  let painted=0;
  for(const [i,[x,y]] of points.entries()){
   ctx.fillStyle='#060b1460';ctx.beginPath();ctx.ellipse(x,y+5,24,6,0,0,Math.PI*2);ctx.fill();
   if(original?originalPaint(ctx,original,v,x,y,h,i,now,'p','preview'):premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y,h,i,now,'p'))painted++;
  }
  const binding=original?'original-source-id':'premium-source-family-tier';
  troopArtReceipt(c,{binding,modelId:original?.id||model.id,sourceId:String(c.dataset.c03PreviewId)});
  c.dataset.c03Painted=String(painted);c.dataset.c03ArtBinding=binding;
  continue;
 }
 const showcase=c.dataset.warTroopShowcase==='1';
 if(showcase&&c.dataset.e01Appearance&&warShowcasePainted.get(c)===c.dataset.e01Appearance)continue;
 const u={team:'p',troop:c.dataset.premiumTroop,branch:c.dataset.premiumBranch},f=family(u),id=sourceTroopId(u,f),a=sourceTroops[id],im=a&&atlasImage(id,a);
 const ctx=c.getContext('2d');if(!ctx)continue;
 ctx.clearRect(0,0,c.width,c.height);
 // E01 desktop formation only: reuse the exact battle appearance resolver
 // and existing two-pose atlas. Neither this preview nor its fallback
 // creates units, events or writes game state.
 if(c.dataset.e01Appearance&&c.closest('[data-e01-premium]')){
  let appearance;try{appearance=JSON.parse(c.dataset.e01Appearance);}catch(_e){}
  const model=premiumModel(appearance);
  if(showcase&&paintWarTroopShowcase(c,ctx,appearance,model))continue;
  if(!showcase&&model&&premiumReady()){
   const now=performance.now(),v={action:'idle',elapsed:0,actor:false,moving:false};
   const mounted=model.mountedVisual||model.family==='cavalry',height=mounted?83:94;
   const original=originalModel(appearance),useOriginal=originalReady(original);
   let painted=0;for(const [i,[dx,dy]] of premiumArt.formation(model,'p').entries()){
    const x=c.width/2+dx*3.4,y=c.height*.60+dy*3.25;
    ctx.fillStyle='#11151688';ctx.beginPath();ctx.ellipse(x,y+2,mounted?31:25,7,0,0,Math.PI*2);ctx.fill();
    if(useOriginal?originalPaint(ctx,original,v,x,y,height,i,now,'p','preview'):premiumArt.paint(ctx,premiumImage,premium48,model,v,x,y,height,i,now,'p'))painted++;
   }
   c.dataset.e01Model=model.id;c.dataset.e01ArtSource=useOriginal?'original-chibi':'premium48';c.dataset.e01Painted=String(painted);troopArtReceipt(c,resolvedTroopArtIdentity(appearance));continue;
  }
  delete c.dataset.e01Model;delete c.dataset.e01ArtSource;delete c.dataset.warShowcaseReady;delete c.dataset.warShowcaseSource;c.dataset.e01Painted='0';troopArtReceipt(c,null);
 }
 const pose=c.dataset.nlA02Pose||'idle',clip=a&&((pose==='hit'&&(a.clips.hit||a.clips.hurt))||a.clips[pose]||a.clips.idle||a.clips.attack);const frame=Math.floor(performance.now()/130);
 if(showcase){
  // Temporary one-figure fallback until the exact model atlas is ready.
  // Do not claim an exact-model receipt on the fallback.
  const size=Math.min(c.width,c.height)-12,x=c.width/2,y=c.height-6;
  if(a&&ready(im)&&clip?.length)atlasCel(ctx,id,a,clip[0],x,y,size,size);
  else rasterCel(ctx,f,'p',{action:'idle',frame:0,moving:false,elapsed:0},x,y,size,size,0);
  continue;
 }
 const points=Array.from({length:9},(_,i)=>[145+(i%3)*86+Math.floor(i/3)*12,174+Math.floor(i/3)*67]);
 for(const [i,[x,y]] of points.entries()){ctx.fillStyle='#060b1460';ctx.beginPath();ctx.ellipse(x,y+5,24,6,0,0,Math.PI*2);ctx.fill();if(a&&ready(im)&&clip?.length)atlasCel(ctx,id,a,clip[(frame+i)%clip.length],x,y,88,88);else rasterCel(ctx,f,'p',{action:'idle',frame:frame%4,moving:false,elapsed:0},x,y,88,88,i);}
 }
}

const nlA02SourcePainter=premiumPaintHeroTroops;
premiumPaintHeroTroops=function(){
 nlA02SourcePainter();paintStaticCombatTroops();
 for(const c of document.querySelectorAll('#view .nl-a02-mini-sprite[data-a02-troop-id]')){
  if(!c.isConnected||c.closest('.nl-pane-hidden,[hidden]'))continue;
  paintA02Troop(c);
 }
};
premiumPreviewTimer=setInterval(premiumPaintHeroTroops,120);

/* BT04–07: rendered troop coordinates and native hit receipt. */
const btPositions=new WeakMap();
// Read-only render coordinates used by native pointer acceptance. No unit
// construction, target prediction or battle clock changes.
window.__NL_BT_PICK_POINTS__=()=>[...(btPositions.get(battle)||[])].map(([key,p])=>({key,x:p.x,y:p.y-18}));
window.__NL_BT_PICK__=(x,y)=>{
 if(!battle)return '';const rows=btPositions.get(battle);if(!rows)return '';
 let best='',distance=Infinity;
 for(const [key,p] of rows){const [side,slot]=key.split(':');if(!battle[side]?.some(u=>String(u.slot)===slot&&u.hp>0))continue;const dx=x-p.x,dy=y-(p.y-18),d=(dx/70)**2+(dy/67)**2;if(d<=1&&d<distance){best=key;distance=d;}}
 return best;
};
window.__NL_BT_ACTION__=()=>{
 const c=battle?.current;if(!c?.attacker)return null;const event=recordedFrames.get(c);
 // One classification for battlefield, miniature maps and the portrait strip.
 const targets=targetRoles(c).map(({target,role})=>({team:target.team,slot:target.slot,role}));
 return {actorKey:c.attacker.team+':'+c.attacker.slot,actor:String(c.attacker.name||event?.actor||''),name:String(event?.skill||c.skill||(event?.mode==='drum'?'Cổ vũ':event?.mode==='stunned'?'Mất lượt':'Đánh thường')),targets};
};
function btDrawIdentity(ctx,u,pos){
 if(!paintDesktop()||battle?.nlContentC?.kind==='naval')return;
 let rows=btPositions.get(battle);if(!rows){rows=new Map();btPositions.set(battle,rows);}
 const key=u.team+':'+u.slot;if(u.hp<=0){rows.delete(key);return;}rows.set(key,{x:pos.x,y:pos.y});
 const focused=(insideCombatPaint?combatPaintFrame.focus:window.__NL_BT_FOCUS__?.())===key;
 const cur=battle.current,elapsed=(combatPaintFrame?.now??0)-Number(cur?.time);
 const casting=!!cur?.skill&&cur.attacker?.team===u.team&&cur.attacker?.slot===u.slot&&elapsed>=0&&elapsed<430;
 if(!focused&&!casting)return;
 const x=pos.x,y=pos.y-78,team=u.team==='e'?'#f5a095':'#a9e9eb',hp=clamp(Number(u.hp||0)/Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),0,1),morale=clamp(Number(u.morale||0)/Math.max(100,Number(u.nlSourceMoraleCap)||100),0,1);
 ctx.save();ctx.strokeStyle=casting?'#f6d07f':'#ffe4a1';ctx.lineWidth=casting?2.5:2;ctx.beginPath();ctx.ellipse(x,pos.y+40,65,15,0,0,Math.PI*2);ctx.stroke();
 if(casting&&!focused){ctx.font='700 13px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#211914';const label=String(cur.skill);ctx.strokeText(label,x,y,148);ctx.fillStyle='#ffe4a1';ctx.fillText(label,x,y,148);ctx.restore();return;}
 // The highlighted squad carries its actual troop name, not its sprite ID.
 const troop=window.__NL_BT_TROOP_NAME__?.(u)||String(u.troop||'');
 const labelX=Math.max(78,Math.min(978,x)),labelY=Math.max(34,y);
 ctx.font='700 11px "Be Vietnam Pro",sans-serif';ctx.textAlign='center';
 ctx.fillStyle='rgba(18,25,27,.95)';ctx.fillRect(labelX-74,labelY-26,148,39);
 ctx.strokeStyle='#ffe4a1';ctx.lineWidth=.8;ctx.strokeRect(labelX-74,labelY-26,148,39);
 ctx.fillStyle='#fff5df';ctx.fillText(String(u.name||u.id||''),labelX,labelY-14,140);
 ctx.font='700 12px "Be Vietnam Pro",sans-serif';ctx.fillStyle='#ffe2a0';ctx.fillText(troop,labelX,labelY-1,140);
 ctx.fillStyle='#515054';ctx.fillRect(labelX-70,labelY+3,140,4);ctx.fillRect(labelX-70,labelY+9,140,2);
 ctx.fillStyle=team;ctx.fillRect(labelX-70,labelY+3,140*hp,4);ctx.fillStyle='#f5ca65';ctx.fillRect(labelX-70,labelY+9,140*morale,2);
 ctx.restore();
}

const oldDraw=drawUnit;
drawUnit=function(ctx,u,now){
 if(!u||!battle||battle.mode==='cltq'||!Number.isFinite(now))return oldDraw.apply(this,arguments);
 paintFrame(now);insideCombatPaint=true;
 try{
  const pos=coords(u);if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return oldDraw.apply(this,arguments);
  const v=visual(u,now);
  const display=premiumSquad(ctx,u,now,pos,v)||sourceSquad(ctx,u,now,pos,v);
  if(!display){if(window.__P2_ENABLE_QA__)troopScaleStats.legacy++;companions(ctx,u,now,pos,v);oldDraw.apply(this,arguments);}
  effects(ctx,u,now,display||pos,v);
  btDrawIdentity(ctx,u,display||pos);
 }finally{insideCombatPaint=false;}
};
if(window.__P2_ENABLE_QA__)window.__NL_ART_D2_QA__=Object.freeze({
 nativeHdReady:ids=>ids.every(id=>ready(nativeHdImage(id))),
 nativeHdReceipt:()=>({assets:Object.keys(nativeSourceVfx?.hd||{}),cacheEntries:nativeHdImages.size,cacheEstimatedBytes:[...nativeHdImages.values()].reduce((n,v)=>n+v.bytes,0),draws:metrics.hdDraws||0,byId:{...metrics.hdById},last:metrics.lastHd||null}),
 nativeSourceVfx:()=>({counts:nativeSourceVfx?.counts||null,combatOnly:nativeSourceVfx?.combatOnly?.counts||null,projectileDraws:metrics.nativeProjectileDraws||0,lastProjectile:metrics.lastNativeProjectile||null,available:Object.values(nativeSourceVfx?.crosswalk||{}).flatMap(r=>[r.cast,...r.impacts]).filter(x=>x&&sourceEffects[x.tx]).length,draws:metrics.nativeSourceDraws||0,last:metrics.lastNativeSource||null,reviewed:Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review!=='HOLD_VISUAL_MISMATCH').length,held:Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review==='HOLD_VISUAL_MISMATCH').length}),
 castSheetReady:()=>{const s=skillStyle(battle?.current);return !!s&&ready(atlasImage("skill_"+s.bank,art6.fx[s.bank]))},
 ready:()=>{
  const images=[premiumImage,...sheets.values(),fx,p41,p5,...[...privateAtlases.values()].map(a=>a.im)].filter(Boolean);
  images.forEach(requestImage);
  return premiumReady()&&images.every(ready);
 },count:()=>sheets.size,
 troopScaleLockReceipt:()=>({summary:troopScaleLock?.summary||null,draws:{original:troopScaleStats.original,premium:troopScaleStats.premium,source:troopScaleStats.source,legacy:troopScaleStats.legacy,hd:troopScaleStats.hd,derivative:troopScaleStats.derivative},poses:{...troopScaleStats.poses},units:Object.values(troopScaleStats.units)}),
 originalChibiReady:()=>{
  const states=Object.values(originalChibi).map(originalReady);
  return states.length===225&&states.every(Boolean);
 },
 originalChibiResolve:u=>originalModel(u)?.sourceId||null,
 directMasterIds:()=>Object.keys(originalChibi).filter(id=>originalChibi[id].directCombatMaster),
 verifiedCoreMasterIds:()=>Object.keys(originalChibi).filter(id=>originalChibi[id].verifiedCoreMaster),
 directMasterReady:id=>!!directCombatMaster(originalChibi[String(id)]||{},'idle_00'),
 directMasterDraws:id=>({...directCombatMasterDraws[String(id)]}),
 directMasterCacheStats:()=>({models:directCombatMasterCache.size,poses:[...directCombatMasterCache.values()].reduce((n,b)=>n+Object.keys(b).length,0),requests:imageRequests}),
 originalChibiProbe:(u,action=false)=>{
  const m=originalModel(u);if(!originalReady(m))return null;
  const c=document.createElement('canvas');c.width=c.height=160;const ctx=c.getContext('2d');
  const v={action:action?'attack':'idle',actor:action,elapsed:action?520:0};
  const pose=originalPaint(ctx,m,v,80,145,128,0,0,u.team||'p');
  const data=ctx.getImageData(0,0,160,160).data;let alpha=0,hash=2166136261;
  for(let i=0;i<data.length;i++){if(i%4===3&&data[i]>24)alpha++;hash=Math.imul(hash^data[i],16777619)>>>0;}
  return {sourceId:m.sourceId,pack:m.pack,pose,alpha,hash,cell:originalCell(m),displayScale:m.displayScale||{preview:1,battle:1},scaleReceipt:m.scaleReceipt||null};
 },
 premium48Ready:premiumReady,
 premium48ModelCount:()=>Object.keys(premium48?.models||{}).length,
 premium48Resolve:u=>premiumModel(u)?.id||null,
 premium48Layout:u=>{const m=premiumModel(u);return m?{id:m.id,family:m.family,wide:!!(m.mountedVisual||m.family==='cavalry'),points:premiumArt.formation(m,u.team),footOffset:8,labelBaseline:-53,slotPitch:110}:null;},
 premium48DesktopScaleProbe:(u,action=false)=>{
  const model=premiumModel(u);if(!model||!premiumReady())return null;
  const c=document.createElement('canvas');c.width=c.height=180;const ctx=c.getContext('2d',{willReadFrequently:true});
  const team=u.team||'p',points=premiumArt.formation(model,team,true),height=battleSize(model,true,2);
  const v={action:action?'attack':'idle',actor:action,elapsed:action?430:0};
  const masks=[],counts=[];
  // Resting/attack silhouette check uses the exact runtime atlas and painter.
  // Equal time and phase intentionally exclude charge translation between squads.
  for(const [dx,dy] of points){
   ctx.clearRect(0,0,180,180);
   premiumArt.paint(ctx,premiumImage,premium48,model,v,90+dx,90+dy+8,height*(1+dy/1500),0,0,team);
   const raw=ctx.getImageData(0,0,180,180).data,mask=new Uint8Array(180*180);
   let n=0;for(let k=0;k<mask.length;k++){mask[k]=raw[k*4+3]>=128?1:0;n+=mask[k];}
   masks.push(mask);counts.push(n);
  }
  let overlap=0;for(let i=0;i<masks.length;i++)for(let j=i+1;j<masks.length;j++){
   let n=0;for(let k=0;k<masks[i].length;k++)n+=masks[i][k]&masks[j][k];
   overlap=Math.max(overlap,n/Math.max(1,Math.min(counts[i],counts[j])));
  }
  return {id:model.id,height,points,minAlpha:Math.min(...counts),overlap};
 },
 premium48Probe:(u,action=false)=>{
  const model=premiumModel(u);if(!model||!premiumReady())return null;
  const c=document.createElement('canvas');c.width=240;c.height=130;const ctx=c.getContext('2d');
  const v={action:action?'attack':'idle',actor:action,elapsed:action?300:0};
  if(!premiumArt.paint(ctx,premiumImage,premium48,model,v,120,110,110,0,1000,u.team||'p'))return null;
  const data=ctx.getImageData(0,0,c.width,c.height).data;let alpha=0,hash=2166136261;
  for(let i=0;i<data.length;i++){if(i%4===3&&data[i]>24)alpha++;hash=Math.imul(hash^data[i],16777619)>>>0;}
  return {id:model.id,index:model.frames[action?1:0].index,alpha,hash};
 },
 premium48LegacyProbe:()=>{
  const c=document.createElement('canvas');c.width=96;c.height=96;
  const id='BZ1000_1',a=sourceTroops[id];if(!a)return null;
  return atlasCel(c.getContext('2d'),id,a,a.clips.idle[0],48,90,88,88);
 },
 sourceAtlasCount:()=>Object.keys(sourceTroops).length||privateAtlases.size,
 nativeSourceRenderer:()=>Object.keys(sourceTroops).length>0,
 barracksPreviews:()=>document.querySelectorAll('#view .nlw-source-preview').length,
 barracksCumulative:()=>barracksDrawn,
 sourceEffectCount:()=>Object.keys(sourceEffects).length,
 sourceInventory:()=>fxInventory.map(x=>({...x})),
 gallerySkill,npcVfxCoverage:()=>[...npcVfxCoverage().values()],
 simpleVfxPolicy:()=>({...simpleVfxPolicy,sizes:{...simpleVfxSizes}}),
 simpleFamilySample:profile=>{
  const ids=semanticProfiles[profile]||[],kind=profile==='heal'?'heal':['guard','morale','curse','poison'].includes(profile)?'support':['strategy','fire','water','lightning'].includes(profile)?'magic':'physical';
  return {ready:()=>ids.length===3&&ids.every(id=>sourceEffects[id]&&ready(atlasImage(id,sourceEffects[id]))),
   paint:(ctx,ms,pos,targets=1)=>paintSimpleSkill(ctx,null,ms,ms<220?0:ms<430?1:ms<650?2:3,pos,profile,kind,{targets,mark:false})};
 },
 premiumMaster:profile=>{
  const ids=semanticProfiles[profile]||[],layers=ids.map(id=>({id,a:sourceEffects[id]}));
  return {profile,sourceIds:ids.slice(),ready:()=>layers.length===3&&layers.every(l=>l.a&&ready(atlasImage(l.id,l.a))),
   paint(ctx,elapsed,pos,premium=true){
    const phase=elapsed<220?0:elapsed<430?1:elapsed<650?2:3,l=layers[Math.min(phase,2)],timing=spriteTiming(elapsed,phase,false);
    return !!l&&paintSkillSourceFrame(ctx,l.id,l.a,profile,null,timing,pos,phase===0?126:152,true,null,phase,1,premium)>=0;
   }};
 },
 semanticProfiles:()=>JSON.parse(JSON.stringify(semanticProfiles)),
 heroSkillVfxCensus:existingRows=>{
 const catalogue=NL_CONTENT_C.mobileHeroSource||{},rows=[],nativeById=new Map();
 for(const r of existingRows||[]){if(!nativeById.has(r.id))nativeById.set(r.id,[]);nativeById.get(r.id).push(r);}
 const names=Object.keys(heroSpriteRegistry),nativeName=d=>typeof d==='string'?d:d?.tag||d?.name||d?.skill?.name||null;
 const sourceRole=(d,desc)=>{
  if(d?.pattern==='heal'||d?.kind==='heal')return 'heal';
  if(d?.pattern==='support'||d?.kind==='support'||d?.kind==='morale')return 'support';
  if(d?.kind)return d.kind;
  const t=String(desc||'');
  if(/trị liệu|hồi phục/i.test(t)&&!/sát thương|tấn công mục tiêu địch|tấn công địch/i.test(t))return 'heal';
  if(/sĩ khí|hộ thuẫn|bảo hộ/i.test(t)&&!/sát thương|tấn công mục tiêu địch|tấn công địch/i.test(t))return 'support';
  return /mưu công|kế sách/i.test(t)?'magic':/pháp công|chiến pháp/i.test(t)?'tactic':'physical';
 };
 function row(id,q,name,d,desc,classification){
  if(!name){rows.push({id,q,classification,skill:null,plan:null});return;}
  const kind=sourceRole(d,desc),troop=kind==='magic'?'strategist':kind==='heal'?'support':kind==='support'?'drum':'infantry';
  const ev={skill:name,attacker:{id,name:heroSpriteRegistry[id]?.n,team:'p',troop,nlMobileHero:{quality:q||0}},kind,hits:[]};
  const profile=simpleRoleProfile(semanticProfile(ev,family(ev.attacker),kind),kind),plan=heroVfxPlan(ev,profile,kind);
  const assets=plan?[plan.charge?.tx,plan.cast?.tx,...plan.impacts.flatMap(x=>[x.tx,x.singleTx])].filter(Boolean):[];
  rows.push({id,q,skill:name,kind,profile,classification,plan:plan?{charge:plan.charge?.tx||null,cast:plan.cast?.tx||null,impacts:plan.impacts.map(x=>x.tx),quality:plan.quality,visualScale:plan.visualScale,classification:plan.classification||'RETAINED_SOURCE_MAPPING',identityMark:plan.identityMark,authored:plan.authored}:null,missing:assets.filter(x=>!sourceEffects[x])});
 }
 for(const id of names){
  const rec=catalogue.details?.[catalogue.runtimeAliases?.[id]],native=nativeById.get(id)||[],base=P2_SKILLS[id]||NL_GAME_DATA.skills.heroById?.[id]||NL_GAME_DATA.skills.hero207ById?.[id]||NL_CONTENT_C.heroes.find(h=>h.id===id)?.descriptor||null;
  const levels=(rec?.growth||[]).filter(x=>Number.isInteger(x.q)&&[x.lead,x.war,x.int].every(Number.isFinite));
  if(levels.length){
   for(const x of levels){
    const n=native.find(y=>y.q===x.q),stage=(rec.stages||[]).filter(y=>Number.isInteger(y.q)&&y.q<=x.q&&y.skill?.name).sort((a,b)=>a.q-b.q).at(-1);
    const name=n?.skill||stage?.skill?.name||nativeName(base);
    row(id,x.q,name,n?.skill?n:!stage?.skill?.name?base:null,stage?.skill?.desc,n?.skill?'NATIVE_DESCRIPTOR':stage?.skill?.name?'SOURCE_QUALITY_PREVIEW':name?'NATIVE_BASE_COMPATIBILITY':'UNRESOLVED_DESCRIPTOR');
   }
  }else{
   const n=native.find(y=>y.skill),name=n?.skill||nativeName(base);
   row(id,n?.q??null,name,n?.skill?n:base,null,name?'NATIVE_BASE_COMPATIBILITY':'UNRESOLVED_DESCRIPTOR');
  }
 }
 const unique=new Set(rows.filter(x=>x.plan).map(x=>[x.skill,x.profile,x.plan.charge,x.plan.cast,x.plan.impacts.join(','),x.plan.visualScale].join('|')));
 return {summary:{heroes:names.length,qualityRows:rows.length,heroesWithPlans:new Set(rows.filter(x=>x.plan).map(x=>x.id)).size,plannedRows:rows.filter(x=>x.plan).length,nativeDescriptorRows:rows.filter(x=>x.classification==='NATIVE_DESCRIPTOR').length,sourcePreviewRows:rows.filter(x=>x.classification==='SOURCE_QUALITY_PREVIEW').length,baseRows:rows.filter(x=>x.classification==='NATIVE_BASE_COMPATIBILITY').length,unresolvedRows:rows.filter(x=>!x.plan).length,missingAssetRows:rows.filter(x=>x.missing?.length).length,distinctNamedGradePlans:unique.size},rows};
 },
 heroSpriteSignatures:()=>Object.keys(heroSpriteRegistry).map(heroSpriteSignature),
 heroSpriteSignature:id=>heroSpriteSignature(id),
 semanticProfile:(ev,f,k)=>semanticProfile(ev,f,k),
 actionProfile,targetRoles,hitRole,statusFx,
 skillAuditRecords:id=>({base:P2_SKILLS[id]||NL_GAME_DATA.skills.heroById?.[id]||NL_GAME_DATA.skills.hero207ById?.[id]||NL_CONTENT_C.heroes.find(h=>h.id===id)?.descriptor||null,awakening:NL_CONTENT_C.awakeningSkills?.[id]?.stages||{}}),
 spriteTiming:(elapsed,phase,secondary=false)=>spriteTiming(elapsed,phase,secondary),
 sourceReady:()=>{
  const images=[...Object.entries(sourceTroops).map(([id,a])=>atlasImage(id,a)),...[...liveFxIds].filter(id=>sourceEffects[id]).map(id=>atlasImage(id,sourceEffects[id]))];
  return premiumReady()&&images.every(ready);
 },
 raster:()=>({p41:[p41.naturalWidth,p41.naturalHeight],p5:[p5.naturalWidth,p5.naturalHeight]}),
 battlePosition:u=>({...coords(u)}),
 battleUnitSize:u=>{const model=premiumModel(u)||{family:family(u),mountedVisual:family(u)==='cavalry'};return battleSize(model,!!document.querySelector('.nl-side-battle-cards'),Math.floor(u.slot/3));},
 sourcePosition:(u,now)=>sourceSquadPosition(u,coords(u),visual(u,now)),
 identityCount:(u,now,n=9)=>identityFormation(Array.from({length:n},(_,i)=>[i%3-1,Math.floor(i/3)-1]),u,visual(u,now)).length,
 layout:(f,team)=>squadLayout(f,team),advance:(elapsed,f,team)=>advance({actor:true,elapsed},f,team),
 visual:(u,now)=>{const v=visual(u,now);return {action:v.action,phase:v.phase,actor:v.actor,hit:v.hit,damage:v.damage,sheet:sheet(u)}},
 metrics:()=>JSON.parse(JSON.stringify(metrics)),
});
})(); // === END NL-ART-D2-V1 ===

