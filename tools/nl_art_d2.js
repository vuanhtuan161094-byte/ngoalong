// === NL-ART-D2-V1: native battle presentation, no game-state writes ===
(()=>{
'use strict';
// Expose only immutable display fields to the separate fixed-window art script.
window.__NL_ART_CATALOG__=Object.freeze(Object.fromEntries(Object.entries({...Object.fromEntries(NL_HERO207_ROWS.map(h=>[h.id,h])),...HEROES}).map(([id,h])=>[id,Object.freeze({name:h.name,faction:h.faction,type:h.type,role:h.role,skill:typeof h.skill==='string'?h.skill:''})])));
window.__NL_ART_MAP_CATALOG__=Object.freeze(Object.fromEntries(NL_CONTENT_C.maps.map(m=>[m.id,Object.freeze({name:m.name,level:m.sourceLevel})])));
const source=__NL_D2_SHEETS__, sheets=new Map();
for(const [id,src] of Object.entries(source)){const im=new Image();im.src='data:image/svg+xml;base64,'+src;sheets.set(id,im)}
const fx=new Image();fx.src='data:image/svg+xml;base64,'+__NL_D2_FX__;
// D4: original P41/P5 raster sprites are used for four family groups; the
// specialist R06 spear, support and war-drum art remains identifiable.
const raster=__NL_D4_RASTER__;
// Optional, local-only source atlas preview. Canonical/public builds contain none.
const privateAtlases=new Map();
for(const [id,a] of Object.entries(raster.privateWly2||{})){const im=new Image();im.src='data:image/png;base64,'+a.png;privateAtlases.set(id,{...a,im});}
const wly2=raster.wly2||{},sourceTroops=wly2.soldiers||{},sourceEffects=wly2.effects||{};
const atlasImages=new Map();
function atlasImage(id,atlas){if(!atlasImages.has(id)){const im=new Image();im.src='data:image/webp;base64,'+atlas.webp;atlasImages.set(id,im);}return atlasImages.get(id);}
for(const [id,a] of Object.entries(sourceTroops))atlasImage(id,a);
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
const semanticProfiles=Object.freeze({"rage":["txf_96_2","TX_sf_0122","TX_hit_0122"],"fire":["txf_72_1","TX_skill_0027","TX_hit_1052"],"water":["txf_26_3","TX_skill_0019","TX_hit_0019"],"lightning":["txf_17_2","TX_sf_0138","TX_hit_1082"],"poison":["TX_sf_0147","txf_3_8","TX_hit_0147"],"heal":["txf_96_4","TX_hit_0107","TX_hit_0129"],"guard":["txf_0_10","TX_sf_0130","TX_hit_0130"],"strategy":["txf_6_3","TX_sf_0146","TX_hit_0146"],"curse":["TX_anji_BUFF","TX_sf_0020","TX_hit_0020"],"dragon":["txf_14_1","TX_skill_0015","TX_hit_0154"],"blade":["txf_0_1","TX_sf_0122","TX_hit_0152"],"arrow":["txf_16_9","TX_sf_0152","TX_hit_0157"],"charge":["txf_36_3","TX_sf_0108","TX_hit_0108"],"morale":["txf_0_0","TX_shiqi_BUFF","TX_shiqi_BUFF"]});
const liveFxIds=new Set([...mappedFxIds,...extraFxIds,...Object.values(semanticProfiles).flat()]);
function semanticProfile(ev,f,k){
 if(!ev?.skill)return null;
 const name=String(ev.skill).toLowerCase().normalize('NFC');
 if(k==='heal'||/hồi xuân|hồi phục|trị liệu|tử sanh|cứu viện/.test(name))return 'heal';
 if(/nộ sát|cuồng nộ|bạo nộ/.test(name))return 'rage';
 if(/hỏa|liệt diễm|phần thiên|thiêu/.test(name))return 'fire';
 if(/lôi|sấm|sét/.test(name))return 'lightning';
 if(/băng|hàn|thủy|sóng/.test(name))return 'water';
 if(/độc|ôn dịch/.test(name))return 'poison';
 if(/thanh long|long ngâm|long kích/.test(name))return 'dragon';
 if(/thiết bích|hộ thể|hộ chủ|kim cương|phòng ngự/.test(name))return 'guard';
 if(/hỗn loạn|nguyền|mê hoặc|ám chú/.test(name))return 'curse';
 if(/bát quái|kỳ môn|thiên cơ|mưu|trận pháp/.test(name))return 'strategy';
 if(/sĩ khí|cổ vũ|hiệu lệnh/.test(name)||k==='support')return 'morale';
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
for(const id of liveFxIds)if(sourceEffects[id])atlasImage(id,sourceEffects[id]);
function atlasCel(ctx,id,a,i,x,y,w,h){if(!a||!Number.isInteger(i)||i<0||i>=a.frames)return false;const im=atlasImage(id,a);if(!ready(im))return false;ctx.drawImage(im,(i%a.cols)*a.cell,Math.floor(i/a.cols)*a.cell,a.cell,a.cell,x-w/2,y-h,w,h);return true;}
const p41=new Image(),p5=new Image();
p41.src='data:image/webp;base64,'+raster.p41;p5.src='data:image/webp;base64,'+raster.p5;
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
const metrics={groups:0,soldiers:0,fx:0,projectiles:0,raster:0,vector:0,polishFx:0,sourceTroops:0,sourceFx:0,byAction:{},byFamily:{},byFxKind:{},bySourceFx:{},byPhase:{}};
const ready=im=>im?.complete&&im.naturalWidth>0;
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
p2ApplyFrame=function(event){
 const result=baseFrame.apply(this,arguments);
 if(battle?.current&&event)recordedFrames.set(battle.current,event);
 return result;
};
function recordedCue(current,u){
 const e=recordedFrames.get(current);if(!e||!u)return null;
 const idx=battle.events?.indexOf(e)??-1;
 const prev=idx>0?battle.events[idx-1]?.state:idx===0?battle.opening:null;
 const old=prev?.[u.team]?.find(x=>x.slot===u.slot);
 const next=e.state?.[u.team]?.find(x=>x.slot===u.slot);
 const newEffects=(next?.effects||[]).filter(x=>!(old?.effects||[]).some(y=>y.kind===x.kind&&Number(y.turns||0)>=Number(x.turns||0)&&Number(y.stacks||0)>=Number(x.stacks||0)));
 const status=newEffects.find(x=>fxStatus[x.kind])?.kind;
 if(old&&next&&status)return fxStatus[status];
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
 const hit=active&&(ev.hits||[]).some(h=>same(h.target,u));
 const actor=active&&same(ev.attacker,u);
 const phase=elapsed<220?'charge':elapsed<430?'release':elapsed<650?'contact':'fade';
 const skill=actor&&(/skill|tactic|magic|heal|buff|morale/i.test(String(ev.kind))||Boolean(ev.skill));
 let action='idle',frame=Math.floor(now/180)%4;
 if(hit&&elapsed>=430){action=u.hp<=0?'disappear':'hit';frame=clamp(Math.floor((elapsed-430)/100),0,3)}
 else if(actor){action=skill?'skill':'attack';frame=clamp(Math.floor(elapsed/180),0,3)}
 return {ev,elapsed,phase,actor,hit,cue,action,frame,active};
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
 if(atlasCel(ctx,id,a,clip[t%clip.length],x,y,w,h)){metrics.sourceTroops++;return true;}return false;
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
 const e=v.ev||{},kind=String([e.kind,e.type,e.tag,e.skill?.kind,e.skill?.tag, ...((e.hits||[]).slice(0,3).map(h=>h.kind))].join(' ')).toLowerCase();
 if(/heal|restore|hồi|trị/.test(kind))return 'heal';
 if(/buff|morale|support|sĩ khí/.test(kind)||f==='drum'||f==='support')return 'support';
 if(/magic|spell|pháp/.test(kind)||f==='strategist')return 'magic';
 if(/tactic|skill|chiến pháp/.test(kind))return 'tactic';
 return 'physical';
}
function polishedFx(ctx,u,pos,v,f){
 const k=effectKind(v,f),palette={physical:['#fff0bb','#d4944f'],tactic:['#ffe3a4','#f39852'],magic:['#d6f1ff','#6ba8da'],heal:['#d5f7b8','#75ca99'],support:['#ffefb3','#d2b86d']}[k];
 const phase=v.phase,at=phase==='charge'?v.elapsed/220:phase==='release'?(v.elapsed-220)/210:phase==='contact'?(v.elapsed-430)/220:(v.elapsed-650)/350;
 const t=clamp(at,0,1),x=pos.x,y=pos.y+7,side=u.team==='e'?-1:1;
 ctx.save();ctx.globalCompositeOperation='screen';
 const ring=(rx,ry,alpha,w)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=palette[0];ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();};
 if(v.actor&&phase==='charge'){
   ring(16+t*8,7+t*4,.42+.18*t,1.4);
   for(let i=0;i<5;i++){const a=i*1.256+t*2.2;ctx.globalAlpha=.5;ctx.fillStyle=palette[1];ctx.fillRect(x+Math.cos(a)*(21-9*t),y-13+Math.sin(a)*10-11*t,2,4);}
 }else if(v.actor&&phase==='release'){
   if(k==='heal'||k==='support'){ring(18+15*t,8+7*t,.65*(1-t),2);ring(11+10*t,5+4*t,.5*(1-t),1);}
   else{ctx.globalAlpha=.72*(1-t*.5);ctx.strokeStyle=palette[0];ctx.lineWidth=2.5;ctx.shadowColor=palette[1];ctx.shadowBlur=9;ctx.beginPath();ctx.moveTo(x-side*9,y+3);ctx.quadraticCurveTo(x+side*20,y-39,x+side*(37+13*t),y-12);ctx.stroke();}
 }else if(v.hit&&(phase==='contact'||phase==='fade')){
   const a=phase==='contact'?1-t*.55:.45*(1-t);
   ring(14+20*t,8+10*t,.55*a,2);
   ctx.globalAlpha=a;ctx.strokeStyle=palette[0];ctx.lineWidth=1.7;
   for(let i=0;i<7;i++){const ang=i*Math.PI*2/7;const r=9+20*t;ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*r,y-16+Math.sin(ang)*r*.65);ctx.lineTo(x+Math.cos(ang)*(r+7),y-16+Math.sin(ang)*(r+7)*.65);ctx.stroke();}
 }else{ctx.restore();return;}
 ctx.restore();metrics.polishFx++;metrics.byFxKind[k]=(metrics.byFxKind[k]||0)+1;
}
// Short sprite clips: one release and one continuous impact. No new
// particle system, atlas generation, event or gameplay clock.
// The 570 ms impact runs once instead of restarting its animation at fade.
const spriteTints=Object.freeze({rage:'#f8be65',fire:'#ff994d',water:'#84d9ff',lightning:'#c8adff',poison:'#9ede7a',heal:'#a9efb3',guard:'#f5d897',strategy:'#e3c68d',curse:'#ba89e8',dragon:'#81e1b8',blade:'#ffe2a0',arrow:'#f5dfa0',charge:'#edb67d',morale:'#ffe0a0'});
function spriteTiming(elapsed,phase,secondary){
 const start=phase===0?0:phase===1?220:secondary&&elapsed>=800?800:430;
 const end=phase===0?220:phase===1?430:secondary&&elapsed<800?800:1000;
 const t=clamp((elapsed-start)/(end-start),0,1);
 const alpha=clamp(t/.10,0,1)*clamp((1-t)/.24,0,1);
 return {t,alpha:alpha*.97,scale:1+.10*Math.sin(Math.PI*t)};
}
function effects(ctx,u,now,pos,v){
 if(!v.active||(!v.actor&&!v.hit&&!v.cue))return;
 const f=family(u),af=family(v.ev?.attacker),row=families.indexOf(af),phase=['charge','release','contact','fade'].indexOf(v.phase);
 polishedFx(ctx,u,pos,v,af);
 // Explicit presentation mappings; do not equate WLY2 IDs with Mobile skill IDs.
 const direct=(v.ev?.hits||[]).filter(h=>same(h.target,u));
 const k=direct.length&&direct.every(h=>h.heal===true||h.kind==='heal')?'heal':effectKind(v,af),sourceId=v.actor&&phase===0?'TX_juqi_BUFF':v.actor&&phase===1?(k==='magic'?'TX_sf_0104':k==='support'||k==='heal'?'TX_shiqi_BUFF':'TX_sf_0106'):v.hit&&phase>=2?(k==='magic'?'TX_hit_0104':'TX_hit_0106'):null;
 // Only recorded hit data is used for status cues. The target's troop
 // family must never determine the attacker's impact visual.
 const hitRows=(v.ev?.hits||[]).filter(h=>same(h.target,u));
 const tags=String(hitRows.map(h=>[h.kind,h.tag,h.status?.kind||h.status,h.statusId,h.nlEffectBlock].join(' ')).join(' ')).toLowerCase();
 const statusRules=[[/poison|trúng độc|nhiễm độc/,'poison'],[/burn|thiêu đốt/,'burn'],[/confus|hỗn loạn/,'confusion'],[/ironwall|shield|guard|ward|khiên/,'guard'],[/lifesteal|hút máu/,'lifesteal'],[/stun|daze|choáng/,'daze'],[/focus/,'focus']];
 const statusId=fxStatus[statusRules.find(([re])=>re.test(tags))?.[1]];
 const familyPair={infantry:['TX_sf_0106','TX_hit_0106'],spear:['TX_sf_0115','TX_hit_0115'],cavalry:['TX_sf_0125','TX_hit_0125'],archer:['TX_sf_0111','TX_hit_0111'],strategist:['TX_sf_0104','TX_hit_0104'],support:['TX_shiqi_BUFF','TX_shiqi_BUFF'],drum:['TX_shiqi_BUFF','TX_shiqi_BUFF']}[af];
 const skill=Boolean(v.ev?.skill);
 let desired=null;
 const profile=semanticProfile(v.ev,af,k),motif=semanticProfiles[profile];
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
 let painted=false;
 if(a){
   const secondary=Boolean(v.hit&&(v.cue||statusId));
   const timing=spriteTiming(v.elapsed,phase,secondary);
   // Single source sprite per unit. Modest glow and a smooth fade, no extra
   // full-screen layers; use actual atlas frames in chronological order.
   const size=(skill?(phase===0?126:152):98)*timing.scale;
   const index=Math.floor(timing.t*(a.frames-1));
   ctx.save();ctx.globalAlpha=timing.alpha;
   ctx.shadowColor=spriteTints[profile]||'#efd6a2';ctx.shadowBlur=skill?5:2;
   painted=atlasCel(ctx,actualId,a,index,pos.x,pos.y+28,size,size);
   if(painted&&timing.alpha>.01){
     metrics.sourceFx++;metrics.bySourceFx[actualId]=(metrics.bySourceFx[actualId]||0)+1;metrics.byPhase[v.phase]=(metrics.byPhase[v.phase]||0)+1;
     metrics.lastSprite={id:actualId,index,frames:a.frames,elapsed:v.elapsed,alpha:timing.alpha,phase:v.phase};
   }
   ctx.restore();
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
 // Ranged trail is anchored to actual native recorded hit targets.
 if(v.actor&&phase===1&&(['archer','strategist','spear'].includes(f)||Boolean(v.ev?.skill))){
   const targets=[...new Map((v.ev.hits||[]).filter(h=>h.target).map(h=>[h.target.team+':'+h.target.slot,h.target])).values()];for(const target of targets){
   const end=coords(target);if(!end||!Number.isFinite(end.x))continue;
   const t=clamp((v.elapsed-220)/210,0,1),x=pos.x+(end.x-pos.x)*t,y=pos.y+(end.y-pos.y)*t-18-Math.sin(t*Math.PI)*22;
   const dx=end.x-pos.x,dy=end.y-pos.y,dist=Math.hypot(dx,dy)||1;
   ctx.save();ctx.strokeStyle=f==='strategist'?'#b6e4ff':'#f6dd96';ctx.lineWidth=f==='strategist'?2.5:1.6;ctx.shadowBlur=5;ctx.shadowColor=ctx.strokeStyle;
   // Ranged squads share the recorded target; extra trails are visual only.
   const lanes=f==='archer'?[-5,0,5]:[0];
   for(const lane of lanes){const ox=-dy/dist*lane,oy=dx/dist*lane;ctx.beginPath();ctx.moveTo(x+ox-dx/dist*21,y+oy-dy/dist*21);ctx.lineTo(x+ox,y+oy);ctx.stroke();metrics.projectiles++;}
   ctx.restore();
 }
 }
}
// Source-native squads replace legacy drawing; fallback only if assets are unavailable.
const legacyCoords=coords;
coords=function(u){if(!Object.keys(sourceTroops).length||battle?.mode==='cltq')return legacyCoords(u);const row=Math.floor(u.slot/3),col=u.slot%3;return {x:u.team==='p'?176+col*112:880-col*112,y:148+row*110};};
function sourceSquadPosition(u,pos,v){
 const f=family(u),target=v.ev?.hits?.[0]?.target;let mx=0,my=0;
 const moving=v.actor&&['infantry','spear','cavalry'].includes(f)&&target&&v.elapsed>=170&&v.elapsed<940;
 if(moving){const end=coords(target),dx=end.x-pos.x,dy=end.y-pos.y,dist=Math.hypot(dx,dy)||1;const distance=Math.max(0,dist-94);const t=v.elapsed<430?clamp((v.elapsed-170)/260,0,1):v.elapsed<650?1:clamp((940-v.elapsed)/290,0,1);mx=dx/dist*distance*t;my=dy/dist*distance*t;}
 return {x:pos.x+mx,y:pos.y+my,moving:Boolean(moving&&v.elapsed<430)};
}
function sourceSquad(ctx,u,now,pos,v){
 const f=family(u),id=sourceTroopId(u,f),a=sourceTroops[id];if(!a||!ready(atlasImages.get(id)))return false;if(u.hp<=0&&!v.hit)return pos;
 const row=Math.floor(u.slot/3),sz=(f==='cavalry'?53:42)*(0.86+row*.07),display=sourceSquadPosition(u,pos,v),{x,y}=display;
 const dense=['infantry','spear','archer'].includes(f),dir=u.team==='e'?-1:1;const offsets=(dense?[-1,0,1].flatMap(r=>[-1,0,1].map(c=>[(c*27+r*8)*dir,r*18])):[[0,-13],[-26,2],[26,2],[-17,20],[17,20]]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);ctx.save();if(v.action==='disappear')ctx.globalAlpha=1-v.frame*.23;
 for(const [i,[dx,dy]] of offsets.entries()){const px=x+dx,py=y+dy+22;ctx.fillStyle='rgba(12,20,13,.36)';ctx.beginPath();ctx.ellipse(px,py-2,sz*.19,2.7,0,0,Math.PI*2);ctx.fill();if(sourceTroopCel(ctx,u,f,{...v,moving:display.moving},px,py,sz,sz,i)){metrics.soldiers++;metrics.raster++;}}
 ctx.restore();const name=String(u.name||u.id||''),bx=x-39,by=y+38,hp=clamp(Number(u.hp||0)/Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),0,1),morale=clamp((u.morale||0)/100,0,1);ctx.save();ctx.textAlign='center';ctx.font='600 12px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#14201b';ctx.strokeText(name,x,y-38);ctx.fillStyle='#f7ead3';ctx.fillText(name,x,y-38);ctx.fillStyle='rgba(15,22,20,.84)';ctx.fillRect(x-30,y-31,60,5);ctx.fillStyle=u.team==='e'?'#d87b69':'#7ccce1';ctx.fillRect(x-30,y-31,60*hp,5);ctx.fillStyle='#efce87';ctx.fillRect(x-30,y-24,60*morale,2);ctx.restore();metrics.groups++;metrics.byAction[v.action]=(metrics.byAction[v.action]||0)+1;metrics.byFamily[f]=(metrics.byFamily[f]||0)+1;return display;
}
// Barracks: use the same genuine troop atlas as the battlefield, not a
// placeholder badge. No troop selection, Save or battle-rule changes.
let barracksDrawn=0,barracksScheduled=false;
function paintBarracksTroops(){
 barracksScheduled=false;
 if(!Object.keys(sourceTroops).length)return;
 for(const card of document.querySelectorAll('#view .nlw-unit')){
  if(card.querySelector('.nlw-source-preview'))continue;
  const crest=card.querySelector('.nlw-crest');if(!crest)continue;
  const familyClass=[...crest.classList].find(v=>v.startsWith('nlw-family-'))||'';
  const type=familyClass.replace('nlw-family-','');
  const name=(card.querySelector('.nlw-txt b')?.textContent||'').toLowerCase();
  const mapping={infantry:'BZ1000',spear:'BZ2000',cavalry:'BZ3000',archer:'BZ4000',strategist:'BZ5100',drum:'BZ5230',dancer:'BZ5000'};
  const id=(/trống|đánh trống|cổ vũ/.test(name)?'BZ5230':/vũ cơ|ca cơ/.test(name)?'BZ5000':mapping[type]||'BZ1000')+'_1';
  const a=sourceTroops[id],im=a&&atlasImages.get(id);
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
 requestAnimationFrame(paintBarracksTroops);
}
const barracksRoot=document.getElementById('view');
if(barracksRoot){
 new MutationObserver(scheduleBarracks).observe(barracksRoot,{childList:true});
 for(const id of Object.keys(sourceTroops))atlasImages.get(id)?.addEventListener('load',scheduleBarracks,{once:true});
 document.addEventListener('click',scheduleBarracks,true);scheduleBarracks();
}


let premiumPreviewTimer=0;
function premiumPaintHeroTroops(){
 for(const c of document.querySelectorAll('.nlh-stage-troop,.nl-deploy-army')){if(!c.isConnected||!c.offsetWidth)continue;
 const u={team:'p',troop:c.dataset.premiumTroop,branch:c.dataset.premiumBranch},f=family(u),id=sourceTroopId(u,f),a=sourceTroops[id],im=a&&atlasImages.get(id);
 const ctx=c.getContext('2d');if(!ctx)continue;
 ctx.clearRect(0,0,c.width,c.height);const clip=a&&(a.clips.idle||a.clips.attack);const frame=Math.floor(performance.now()/130);
 const points=Array.from({length:9},(_,i)=>[145+(i%3)*86+Math.floor(i/3)*12,174+Math.floor(i/3)*67]);
 for(const [i,[x,y]] of points.entries()){ctx.fillStyle='#060b1460';ctx.beginPath();ctx.ellipse(x,y+5,24,6,0,0,Math.PI*2);ctx.fill();if(a&&ready(im)&&clip?.length)atlasCel(ctx,id,a,clip[(frame+i)%clip.length],x,y,88,88);else rasterCel(ctx,f,'p',{action:'idle',frame:frame%4,moving:false,elapsed:0},x,y,88,88,i);}
 }
}
premiumPreviewTimer=setInterval(premiumPaintHeroTroops,120);
const oldDraw=drawUnit;
drawUnit=function(ctx,u,now){
 if(!u||!battle||battle.mode==='cltq'||!Number.isFinite(now))return oldDraw.apply(this,arguments);
 const pos=coords(u);if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return oldDraw.apply(this,arguments);
 const v=visual(u,now);
 const display=sourceSquad(ctx,u,now,pos,v);
 if(!display){companions(ctx,u,now,pos,v);oldDraw.apply(this,arguments);}
 effects(ctx,u,now,display||pos,v);
};
if(window.__P2_ENABLE_QA__)window.__NL_ART_D2_QA__=Object.freeze({
 ready:()=>[...sheets.values()].every(ready)&&ready(fx)&&ready(p41)&&ready(p5)&&[...privateAtlases.values()].every(a=>ready(a.im)),count:()=>sheets.size,
 sourceAtlasCount:()=>Object.keys(sourceTroops).length||privateAtlases.size,
 nativeSourceRenderer:()=>Object.keys(sourceTroops).length>0,
 barracksPreviews:()=>document.querySelectorAll('#view .nlw-source-preview').length,
 barracksCumulative:()=>barracksDrawn,
 sourceEffectCount:()=>Object.keys(sourceEffects).length,
 sourceInventory:()=>fxInventory.map(x=>({...x})),
 semanticProfiles:()=>JSON.parse(JSON.stringify(semanticProfiles)),
 semanticProfile:(ev,f,k)=>semanticProfile(ev,f,k),
 spriteTiming:(elapsed,phase,secondary=false)=>spriteTiming(elapsed,phase,secondary),
 sourceReady:()=>Object.keys(sourceTroops).every(id=>ready(atlasImages.get(id)))&&[...liveFxIds].filter(id=>sourceEffects[id]).every(id=>ready(atlasImages.get(id))),
 raster:()=>({p41:[p41.naturalWidth,p41.naturalHeight],p5:[p5.naturalWidth,p5.naturalHeight]}),
 sourcePosition:(u,now)=>sourceSquadPosition(u,coords(u),visual(u,now)),
 layout:(f,team)=>squadLayout(f,team),advance:(elapsed,f,team)=>advance({actor:true,elapsed},f,team),
 visual:(u,now)=>{const v=visual(u,now);return {action:v.action,phase:v.phase,actor:v.actor,hit:v.hit,sheet:sheet(u)}},
 metrics:()=>JSON.parse(JSON.stringify(metrics)),
});
})(); // === END NL-ART-D2-V1 ===
