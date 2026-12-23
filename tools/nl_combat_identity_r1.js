// === NL COMBAT IDENTITY R1 ===
// Single native P2 presentation. Observe authoritative event receipts only.
// No gameplay coefficients, RNG, AI target choices, rewards or Save writes.
(()=>{
'use strict';
const frames=new WeakMap();
let owner=null,lastCur=null,lastState=null,lastSummary=null;
const num=x=>Number.isFinite(x)?x:0, key=(team,slot)=>team+':'+slot;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const names={guard:'HỘ VỆ',ward:'HỘ THUẪN',ironwall:'THIẾT BÍCH',break:'PHÁ GIÁP',burn:'THIÊU ĐỐT',daze:'CHOÁNG',sleep:'NGỦ',fear:'HOẢNG SỢ',focus:'TẬP TRUNG','morale-seal':'KHÓA SĨ KHÍ'};
const doctrines={'shield-wall':'Thiết vệ thủ trận','morale-lock':'Khóa quân tâm','protected-rear':'Bảo vệ hậu quân','last-stand-rally':'Phản công khi suy yếu','dual-flank':'Hai mũi giáp công','armored-core':'Thiết vệ và khinh kỵ','elite-five':'Ngũ tướng tinh nhuệ','final-war-drum':'Tổng công sĩ khí'};
const profiles={'morale-siege':'Cướp sĩ khí','counter-offense':'Khắc chế binh chủng','rear-hunter':'Tập kích hậu quân','rear-guard':'Bảo vệ hậu tuyến','medic':'Cứu viện','boss-guard':'Phòng thủ','boss-pressure':'Tấn công dồn ép','boss-desperate':'Phản công cuối trận','boss-support':'Hiệp lực'};
const phaseNames={opening:'Khai trận',pressure:'Giao tranh',desperate:'Phản công cuối trận',defeated:'Tan trận'};
const counterplay={
 'shield-wall':'Ưu tiên phá phòng ngự, tập trung hạ tuyến trước; không dàn đều sát thương.',
 'morale-lock':'Duy trì nguồn sĩ khí, bảo vệ tướng hỗ trợ, cân nhắc chủ lực ít phụ thuộc chiến pháp.',
 'protected-rear':'Đánh giá đường tiếp cận hậu tuyến; dùng cung hoặc chiến pháp đúng phạm vi.',
 'last-stand-rally':'Tập trung dứt điểm đơn vị yếu, ngăn hỗ trợ hồi phục hoặc tích sĩ khí.',
 'dual-flank':'Bảo vệ cả hai cánh; chọn binh chủng khắc chế theo đội hình thực.',
 'armored-core':'Phân biệt mũi giáp dày và mũi kỵ; chọn tuyến sát thương phù hợp.',
 'elite-five':'Xác định tướng hỗ trợ, khống chế và chủ lực đối phương trước khi bố trận.',
 'final-war-drum':'Ngăn chuỗi tiếp sức sĩ khí; bố trí tướng chống chịu bảo vệ đội chủ lực.'
};
const roleNames={control:'Khống chế',rally:'Tiếp sức',drain:'Phá sĩ khí',heal:'Trị liệu',guard:'Phòng hộ',multi:'Đánh nhiều mục tiêu',pierce:'Công phá',strike:'Chủ công',normal:'Đánh thường',status:'Hiệu ứng'};
function classifyAction(event,rows,actor){
 const enemy=rows.filter(r=>r.team!==event.actorTeam&&r.damage>0),ally=rows.filter(r=>r.team===event.actorTeam);
 const distinct=enemy.length;
 const support=ally.some(r=>r.allyGain),drain=rows.some(r=>r.hostileDrain),heal=ally.some(r=>r.heal>0),guard=ally.some(r=>r.block||r.gained.some(k=>['guard','ward','ironwall'].includes(k)));
 const control=rows.some(r=>r.team!==event.actorTeam&&r.gained.some(k=>['daze','sleep','fear','morale-seal','mobile-source-silence'].includes(k)));
 const traits=[control&&'control',drain&&'drain',support&&'rally',heal&&'heal',guard&&'guard',distinct>1&&'multi',enemy.some(r=>r.gained.includes('break'))&&'pierce'].filter(Boolean);
 const role=traits[0]||(event.mode==='dot'?'status':event.skill?'strike':'normal');
 const shape=distinct>1?(new Set(enemy.map(r=>Math.floor(r.slot/3))).size===1?'row':new Set(enemy.map(r=>r.slot%3)).size===1?'column':'spread'):distinct===1?'single':'none';
 return {role,traits,shape,targetCount:distinct,actorTroop:actor?.troop||actor?.type||null};
}
// R5 root: quantize exactly once at the OUTERMOST unit constructor,
// after equipment, seals, training, troop capacity and hero development.
// All existing P2 state mutators consume whole HP; no Save/replay migration.
// A live unit with positive fractional construction HP remains alive at 1.
function normalizeConstructedHp(u){
 if(!u||!Number.isFinite(u.maxHp)||!Number.isFinite(u.hp))return u;
 u.maxHp=Math.max(1,Math.round(u.maxHp));
 u.hp=u.hp>0?Math.max(1,Math.min(u.maxHp,Math.round(u.hp))):0;
 u.alive=u.hp>0;
 return u;
}
const r5PriorUnit=p2Unit;
p2Unit=function(id,team,slot,stage){
 const u=r5PriorUnit.apply(this,arguments);
 return battle?.mode==='cltq'||battle?.replay?u:normalizeConstructedHp(u);
};
const origFrame=p2ApplyFrame;
p2ApplyFrame=function(event){
 const result=origFrame.apply(this,arguments);
 if(battle?.current&&event)frames.set(battle.current,event);
 return result;
};
function findEvent(cur){
 const exact=frames.get(cur);
 if(exact)return exact;
 const events=battle?.replay?battle.report?.events:battle?.events;
 const e=battle?.replay?events?.[battle.replayIndex-1]:events?.at(-1);
 return e&&((e.actorTeam===cur.attacker?.team&&e.actorSlot===cur.attacker?.slot)||(!e.actorTeam&&!cur.attacker))?e:null;
}
function summarize(event,previous){
 const before=new Map(),after=new Map();
 for(const team of ['p','e']){
  for(const u of previous?.[team]||[])before.set(key(team,u.slot),u);
  for(const u of event.state?.[team]||[])after.set(key(team,u.slot),u);
 }
 const actorKey=key(event.actorTeam,event.actorSlot),rows=[];
 for(const [k,u] of after){
  const old=before.get(k);if(!old)continue;
  const team=k.split(':')[0],delta=Math.round(num(u.morale)-num(old.morale));
  const gained=(u.effects||[]).filter(e=>!(old.effects||[]).some(o=>o.kind===e.kind&&num(o.turns)>=num(e.turns)&&num(o.stacks)>=num(e.stacks)));
  const gainedNames=gained.map(e=>names[e.kind]).filter(Boolean);
  const ended=(old.effects||[]).filter(e=>!(u.effects||[]).some(n=>n.kind===e.kind)).map(e=>String(e.mobileSource?.sourceName||e.name||names[e.kind]||e.kind));
  const hpDelta=num(u.hp)-num(old.hp);
  const hits=(event.hits||[]).filter(h=>(h.team??h.target?.team)===team&&(h.slot??h.target?.slot)===u.slot);
  const block=hits.some(h=>h.nlEffectBlock||h.blocked===true);
  const counter=hits.some(h=>h.mobileCounter||h.counter===true);
  const heal=hits.filter(h=>h.heal||h.kind==='heal').reduce((s,h)=>s+Math.max(0,num(h.amount)),0);
  const damage=hits.filter(h=>!h.heal&&h.kind!=='heal').reduce((s,h)=>s+Math.max(0,num(h.amount)),0);
  const defeated=old.hp>0&&u.hp<=0;
  // Highlight allies actually receiving morale; enemy hit-induced morale is
  // not mislabelled as cooperation. Show real hostile drains separately.
  const allyGain=k!==actorKey&&team===event.actorTeam&&delta>0;
  const hostileDrain=team!==event.actorTeam&&!!event.actorTeam&&delta<0;
  const crossing=allyGain&&num(old.morale)<100&&num(u.morale)>=100;
  const tags=[];
  if(defeated)tags.push('BẠI TRẬN');
  if(block)tags.push('CHẶN ĐÒN');
  if(counter)tags.push('PHẢN KÍCH');
  if(allyGain||hostileDrain)tags.push((delta>0?'+':'')+delta+' KHÍ');
  if(crossing)tags.push('ĐỦ 100 KHÍ');
  if(gainedNames.length)tags.push(...gainedNames.slice(0,1));
  if(tags.length||damage||heal||gained.length||ended.length||delta||hpDelta)rows.push({team,slot:u.slot,name:u.name||u.id,delta,hpDelta,ended,allyGain,hostileDrain,crossing,block,counter,heal,damage,defeated,gained:gained.map(e=>String(e.kind)),effects:gained.map(e=>({kind:String(e.kind),name:String(e.mobileSource?.sourceName||e.name||names[e.kind]||e.kind),turns:Number.isFinite(e.turns)?e.turns:null,stacks:Number.isFinite(e.stacks)?e.stacks:null})),tags:tags.slice(0,2)});
 }
 const actor=after.get(actorKey)||before.get(actorKey),identity=classifyAction(event,rows,actor);
 return {actor:actor?.name||String(event.actor||''),actorId:actor?.id||null,team:event.actorTeam,slot:event.actorSlot,skill:event.skill||null,mode:event.mode,kind:event.kind,
  round:event.round,profile:event.nativeV2?.profile||null,phase:event.nativeV2?.phase||null,identity,
  ai:event.aiDecision?{reason:String(event.aiDecision.reason||''),style:event.aiDecision.style,edge:event.aiDecision.edge,targetSlot:event.aiDecision.targetSlot}:null,
  damage:rows.reduce((s,r)=>s+r.damage,0),healing:rows.reduce((s,r)=>s+r.heal,0),rows};
}
function getSummary(){
 if(!battle?.current)return null;
 const cur=battle.current,event=findEvent(cur);
 if(!event||!event.state)return null;
 if(owner===battle&&lastCur===cur&&lastState===event.state)return lastSummary;
 owner=battle;lastCur=cur;lastState=event.state;
 const events=battle.replay?battle.report?.events:battle.events;
 const idx=events?.indexOf(event)??-1,previous=idx>0?events[idx-1]?.state:idx===0?(battle.replay?battle.report?.opening:battle.opening):null;
 lastSummary=summarize(event,previous);
 return lastSummary;
}
// CE02/06/07/11/12: read the same native event snapshots, including replay.
 // Deliberately report morale as a net event change, not inferred causality.
 window.__NL_BATTLE_INTELLIGENCE__=Object.freeze({
  current:()=>getSummary(),
  history:()=>{
   if(!battle||battle.mode==='cltq')return [];
   const replay=!!battle.replay,events=replay?(battle.report?.events||[]):(battle.events||[]);
   const end=replay?Math.max(0,Math.min(events.length,Number(battle.replayIndex)||0)):events.length;
   const opening=replay?battle.report?.opening:battle.opening;
   return events.slice(0,end).flatMap((event,i)=>event?.state?[{...summarize(event,i?events[i-1]?.state:opening),index:i+1}]:[]);
  }
 });
function compactText(s){
 const action=s.skill||({drum:'Cổ vũ',dancer:'Nhiễu loạn',stunned:'Bị khống chế',dot:'Hiệu ứng duy trì',normal:'Đánh thường'}[s.mode]||'Giao tranh');
 const changed=s.rows.filter(r=>r.allyGain||r.hostileDrain||r.block||r.counter||r.defeated);
 const extras=changed.slice(0,2).map(r=>r.name+' '+r.tags[0]).filter(Boolean);
 const styleNames={pressure:'dồn ép',counter:'khắc chế',finish:'kết liễu',protect:'bảo vệ'};
 const troops={infantry:'Bộ',spear:'Thương',cavalry:'Kỵ',archer:'Cung',strategist:'Mưu sĩ',drum:'Trống',support:'Hỗ trợ'};
 const reason=s.ai?.reason.split(';')[0].replace(/\b(infantry|spear|cavalry|archer|strategist|drum|support|pressure|counter|finish|protect)\b/g,k=>troops[k]||styleNames[k]||k).trim();
 const ai=s.ai&&reason?'AI: '+reason:'';
 return [s.actor+' · '+action,s.identity.role!=='normal'?roleNames[s.identity.role]:'',s.damage?fmt(s.damage)+' ST':'',s.healing?'Hồi '+fmt(s.healing):'',ai,...extras].filter(Boolean).join('  |  ');
}
function setText(node,value){if(node&&node.textContent!==value)node.textContent=value;}
function syncHeader(s){
 const banner=document.querySelector('[data-nl-a1-live]');
 if(banner&&battle?.nlA1?.boss){
  const identity=doctrines[battle.nlA1.identity]||'Đội hình thủ lĩnh';
  const detail=profiles[s?.profile]||phaseNames[s?.phase]||'';
  setText(banner,'THỦ LĨNH · '+identity+(detail?'  ·  '+detail:''));
  banner.title='Gợi ý đối sách: '+(counterplay[battle.nlA1.identity]||'Quan sát đội hình và vai trò chiến pháp thực tế.');
 }
 const log=document.getElementById('combat-log');
 if(log&&s){setText(log,compactText(s));log.dataset.nlCombatIdentity='1';log.title=String(findEvent(battle.current)?.description||'');}
}
function label(ctx,x,y,t,color,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.font='bold 13px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const w=Math.min(146,ctx.measureText(t).width+16);
 ctx.lineJoin='round';ctx.strokeStyle='#181514';ctx.lineWidth=3.5;
 ctx.strokeText(t,x,y,w-8);ctx.fillStyle=color;ctx.fillText(t,x,y,w-8);ctx.restore();
}
function pulse(ctx,pos,color,alpha,t){
 ctx.save();ctx.globalAlpha=alpha*.52;ctx.strokeStyle=color;ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(pos.x,pos.y+25,22+t*24,8+t*7,0,0,Math.PI*2);ctx.stroke();
 ctx.restore();
}
function drawCues(ctx,c,s,now){
 if(!s||!battle?.current||battle.finished)return;
 const phase=c.dataset.nlR51Phase,elapsed=(now-battle.current.time)*(battle.speed||1);
 if(phase&&phase!=='result')return;
 if(!phase&&(elapsed<430||elapsed>=1040))return;
 const t=phase==='result'?.40:clamp((elapsed-430)/610,0,1),alpha=phase==='result'?.90:Math.min(1,(1-t)*1.6);
 // No prediction, no permanent labels, no obscuring portraits or damage text.
 for(const row of s.rows){
  if(!row.tags.length)continue;
  const u=battle[row.team]?.find(x=>x.slot===row.slot);if(!u)continue;
  const p=coords(u),color=row.defeated?'#ef9991':row.block?'#f4d290':row.hostileDrain?'#e4a3f2':row.allyGain?'#86e4c5':'#f1d0a0';
  pulse(ctx,p,color,alpha,t);
  label(ctx,clamp(p.x,76,BATTLE_LOGICAL_W-76),clamp(p.y+42-t*8,20,BATTLE_LOGICAL_H-20),row.tags[0],color,alpha);
 }
}
// HD backing store. Native world/pick/cue coordinates remain 1056 x 480.
const BATTLE_LOGICAL_W=1056,BATTLE_LOGICAL_H=480;
function battleHDContext(canvas){
 if(!canvas)return null;
 const r=canvas.getBoundingClientRect();
 if(!(r.width>0&&r.height>0))return null;
 const dpr=Number(window.devicePixelRatio)||1;
 // Preserve the exact 11:5 intrinsic aspect to avoid CSS layout feedback.
 const step=Math.max(1,Math.round(Math.min(r.width/11,r.height/5)*dpr));
 const w=11*step,h=5*step;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 canvas.dataset.nlBattleBacking=w+'x'+h;
 canvas.dataset.nlBattleDpr=String(dpr);
 ctx.save();
 ctx.setTransform(w/BATTLE_LOGICAL_W,0,0,h/BATTLE_LOGICAL_H,0,0);
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';
 return ctx;
}
const priorScene=drawScene;
drawScene=function(now){
 const c=battle?document.getElementById('battle-canvas'):null,hd=battleHDContext(c);
 try{
  const result=priorScene.apply(this,arguments);
  if(!battle||battle.mode==='cltq')return result;
  const summary=getSummary();
  syncHeader(summary);
  if(c&&summary){const ctx=c.getContext('2d');if(ctx)drawCues(ctx,c,summary,now);}
  return result;
 }finally{if(hd)hd.restore();}
};
if(window.__P2_ENABLE_QA__)window.__NL_COMBAT_IDENTITY_QA__=Object.freeze({
 state:()=>getSummary(),
 summarize:(event,previous)=>summarize(event,previous),
 captureAt:offset=>{
  if(!battle?.current)throw Error('No native current action');
  drawScene(battle.current.time+offset);
  const c=document.getElementById('battle-canvas');
  return {summary:getSummary(),phase:c.dataset.nlR51Phase||'native',png:c.toDataURL('image/png')};
 }
});
})();
// === END NL COMBAT IDENTITY R1 ===
