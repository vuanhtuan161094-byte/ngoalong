// === NL-CLASSIC-WEB-B4-V1: 55 named classic WEB troops, ten battle formations and original battle art ===
// The 2018 Lequ historical table supplies tier/name/coefficient reference data.
// All playable damage scalars, placement patterns, unlocks and change costs are PROJECT_SIMULATED.
// One native P2 battle; no added tick, Save owner, hit, morale receipt or reward resolver.
const NLW_B4=__NL_B4_DATA__;
if(NLW_B4.troops.length!==55||NLW_B4.formations.length!==10||
   [1,2,3].some((tier,i)=>NLW_B4.troops.filter(t=>t.tier===tier).length!==[5,10,40][i]))
  throw Error('NLW_B4: classic WEB 5/10/40 or formation contract drift');
const NLW_B4_BY_ID=new Map(NLW_B4.troops.map(unit=>[unit.id,unit]));
if(NLW_B4_BY_ID.size!==55)throw Error('NLW_B4: duplicate troop IDs');
const NLW_B4_FAMILIES={infantry:'Bộ',spear:'Thương',cavalry:'Kỵ',archer:'Cung',strategist:'Văn'};
const NLW_B4_OLD_P3_COUNT=P3_PRESETS.length;
// Add exactly the five families absent from B3; retain all 24 old Save-v5 presets.
for(const row of NLW_B4.formations){
 if(FORMATIONS[row.id])continue;
 if(!row.modifiers)throw Error('NLW_B4: missing project modifiers for '+row.id);
 FORMATIONS[row.id]={name:row.name,desc:row.role,...row.modifiers};
 P3_PRESETS.push({id:row.id+'-van',formation:row.id,title:row.name,
   slots:[...row.slots],style:'counter',desc:row.role,source:'CLASSIC_WEB_NAME_PROJECT_BALANCE'});
}
if(P3_PRESETS.length!==NLW_B4_OLD_P3_COUNT+5)throw Error('NLW_B4: conflicting historical formation families');
const NLW_B4_FORM_BY_ID=new Map(NLW_B4.formations.map(f=>[f.id,f]));
function nlwB4State(){
 if(!game.nlClassicWebB4||typeof game.nlClassicWebB4!=='object'||Array.isArray(game.nlClassicWebB4))
   game.nlClassicWebB4={version:1,assigned:{},selectionReceipts:[],source:'PROJECT_SIMULATED_55_WEB'};
 const state=game.nlClassicWebB4;
 if(!state.assigned||typeof state.assigned!=='object'||Array.isArray(state.assigned))state.assigned={};
 if(!Array.isArray(state.selectionReceipts))state.selectionReceipts=[];
 return state;
}
function nlwB4Active(heroId){return NLW_B4_BY_ID.get(nlwB4State().assigned[heroId])||null;}
function nlwB4Cost(tier){return tier===1?0:250*(tier-1);}
function nlwB4CanSelect(heroId,troopId){
 const troop=NLW_B4_BY_ID.get(troopId);
 return !!(troop&&game.hero?.[heroId]&&game.roster.includes(heroId)&&!battle&&
   (game.buildings.barracks||0)>=troop.tier&&game.silver>=nlwB4Cost(troop.tier));
}
function nlwB4Select(heroId,troopId){
 const troop=NLW_B4_BY_ID.get(troopId),state=nlwB4State();
 if(!troop||!nlwB4CanSelect(heroId,troopId)){
   toast('Chưa đủ cấp Doanh Trại hoặc Bạc để chuyển quân.');return false;
 }
 if(state.assigned[heroId]===troopId)return false;
 const silver=nlwB4Cost(troop.tier);
 if(!payment({silver}))return false;
 state.assigned[heroId]=troopId;
 state.selectionReceipts.push({heroId,troopId,silver,at:Date.now(),source:'PROJECT_SIMULATED'});
 if(state.selectionReceipts.length>250)state.selectionReceipts.splice(0,state.selectionReceipts.length-250);
 log('Đổi quân cho '+(HEROES[heroId]?.name||heroId)+' → '+troop.name+' (hệ số chiến đấu mô phỏng).');
 save();render();toast('Đã chuyển sang '+troop.name);return true;
}
// Use the six displayed source coefficients ONLY as inputs into bounded PROJECT
// normalization; original WEB combat formulas are not asserted or recreated.
const NLW_B4_BASE={atk:1,catk:1,matk:1,def:.3,tdef:.3,mdef:.3};
function nlwB4Factor(key,value,tier){
 const scaled=Number(value)/NLW_B4_BASE[key];
 return Math.max(.78,Math.min(1.25,(.82+.13*scaled)*(1+.07*(tier-1))));
}
const nlwB4PriorUnit=p2Unit;
p2Unit=function(id,team,slot,stage){
 const u=nlwB4PriorUnit(id,team,slot,stage);
 if(team!=='p'||battle?.mode==='cltq'||!u)return u;
 const troop=nlwB4Active(id);if(!troop)return u;
 const k=troop.sourceCoefficients;
 for(const [prop,source] of Object.entries({atk:'physicalAttack',catk:'tacticAttack',
   matk:'magicAttack',def:'physicalDefense',tdef:'tacticDefense',mdef:'magicDefense'})){
   if(Number.isFinite(u[prop]))u[prop]=Math.max(1,Math.round(u[prop]*nlwB4Factor(prop,k[source],troop.tier)));
 }
 u.nlClassicWebUnit=troop.id;u.nlClassicWebName=troop.name;
 u.nlClassicWebAbility=troop.ability;u.nlClassicWebPattern=troop.skillPattern;u.nlClassicWebTier=troop.tier;
 u.troop=troop.ability==='drum'?'drum':troop.ability==='dancer'?'dancer':troop.family;
 u.type=troop.family==='spear'?'infantry':troop.family;
 if(troop.ability==='drum'||troop.ability==='dancer')u.type='support';
 return u;
};
// Native target selector / skill resolver retain all attack, morale and receipt ownership.
// The project approximation for long-range / line skills applies to ONE original action.
const nlwB4PriorTarget=p2Target;
p2Target=function(actor,mode='front'){
 if(actor?.team==='p'&&battle?.mode==='campaign'&&actor.nlClassicWebPattern==='back'&&mode==='front')
   mode='back';
 return nlwB4PriorTarget(actor,mode);
};
const nlwB4PriorSkill=p2Skill;
p2Skill=function(actor){
 const descriptor=nlwB4PriorSkill(actor);
 if(!actor||actor.team!=='p'||battle?.mode!=='campaign'||!descriptor)return descriptor;
 const kind=actor.nlClassicWebPattern;
 let out={...descriptor};
 if(['row','column','back'].includes(kind)&&out.pattern==='single'){out.pattern=kind;out.mult*=.75;}
 if(actor.nlClassicWebAbility==='control'&&out.pattern!=='heal'&&!out.apply){out.apply='daze';out.applyChance=.18+.03*(actor.nlClassicWebTier||1);}
 return out;
};
const nlwB4PriorHit=p2Hit;
p2Hit=function(actor,target,kind,mult=1,opts={}){
 if(battle?.mode!=='campaign'||!actor||!target)return nlwB4PriorHit(actor,target,kind,mult,opts);
 if(actor.team==='p'&&actor.nlClassicWebAbility==='crit'&&['physical','tactic'].includes(kind))
   opts={...opts,crit:(opts.crit||0)+.045};
 if(target.team==='p'&&target.nlClassicWebAbility==='guard'&&kind==='physical')mult*=.93;
 // Counter specialists exploit an existing matchup advantage; no extra hit or retaliation resolver.
 if(actor.team==='p'&&actor.nlClassicWebAbility==='counter'&&typeof p3CounterFactor==='function'&&p3CounterFactor(actor.troop,target.troop)>1)mult*=1.12;
 return nlwB4PriorHit(actor,target,kind,mult,opts);
};
// Original 2D courtyard art: project-generated, NOT a source-game image.
const NLW_B4_BACKGROUND=new Image();
NLW_B4_BACKGROUND.src='data:image/webp;base64,__NL_B4_IMAGE_BASE64__';
const NLW_B4_ALTERNATES=__NL_WLY2_BATTLE_ALTERNATES__.map(src=>{const im=new Image();im.src=src;return im;});
// Approved original R1 art: campaign land only; other modes retain their terrain.
const nlwB4AncientPve=new Image();
nlwB4AncientPve.src='data:image/webp;base64,__NL_B4_ANCIENT_PVE_BASE64__';
// Golden R2 trial: original HD artwork, no crop or blur. The R1
// source remains embedded for recovery and prior artwork acceptance.
const nlwB4GoldenR2=new Image();
nlwB4GoldenR2.src='data:image/png;base64,__NL_B4_GOLDEN_R2_BASE64__';
const nlwB4GoldenReady=()=>nlwB4GoldenR2.complete&&nlwB4GoldenR2.naturalWidth===1859&&nlwB4GoldenR2.naturalHeight===846;
const nlwB4AncientEligible=b=>b?.mode==='campaign'&&b?.nlContentC?.kind!=='naval';
const nlwB4AncientReady=()=>nlwB4AncientPve.complete&&nlwB4AncientPve.naturalWidth===1056&&nlwB4AncientPve.naturalHeight===480;
let nlwB4LastTerrain='none';
const nlwB4PriorBackground=drawBackground;
// COMBAT R2: grade only terrain, never the live canvas, units or effects.
const nlwB4GradedTerrain=new WeakMap();
function nlwB4GradeTerrain(image){
 let layer=nlwB4GradedTerrain.get(image);if(layer)return layer;
 // Preserve source texels in the cached graded layer. Only the draw
 // transform maps to the logical 1056x480 battlefield; never pre-resample HD.
 layer=document.createElement('canvas');layer.width=image.naturalWidth;layer.height=image.naturalHeight;
 const g=layer.getContext('2d');
 g.setTransform(layer.width/1056,0,0,layer.height/480,0,0);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.filter='saturate(0.92) brightness(0.91) contrast(1.02)';
 g.drawImage(image,0,0,1056,480);g.filter='none';
 g.fillStyle='rgba(44,35,28,0.08)';g.fillRect(0,0,1056,480);
 const light=g.createRadialGradient(528,258,100,528,258,560);
 light.addColorStop(0,'rgba(231,214,171,0.045)');
 light.addColorStop(0.52,'rgba(24,38,38,0.025)');
 light.addColorStop(1,'rgba(12,23,28,0.32)');
 g.fillStyle=light;g.fillRect(0,0,1056,480);
 const depth=g.createLinearGradient(0,0,0,480);
 depth.addColorStop(0,'rgba(20,32,38,0.18)');
 depth.addColorStop(0.28,'rgba(20,32,38,0)');
 depth.addColorStop(0.82,'rgba(20,32,38,0)');
 depth.addColorStop(1,'rgba(20,28,32,0.16)');
 g.fillStyle=depth;g.fillRect(0,0,1056,480);
 nlwB4GradedTerrain.set(image,layer);return layer;
}
// COMBAT R3: an original matte battlefield stage over the existing terrain.
 // Retain the scenic upper edge and stage identity; let the actual troops,
 // nameplates, portraits and native effects own contrast in the combat area.
 const nlwB4QuietTerrain=new WeakMap();
 function nlwB4StageTerrain(image){
  let layer=nlwB4QuietTerrain.get(image);if(layer)return layer;
  layer=document.createElement('canvas');layer.width=image.naturalWidth;layer.height=image.naturalHeight;
  const g=layer.getContext('2d');
  g.setTransform(layer.width/1056,0,0,layer.height/480,0,0);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.filter='saturate(0.70) brightness(0.84) contrast(0.94)';
  g.drawImage(image,0,0,1056,480);g.filter='none';
  const earth=g.createLinearGradient(0,0,0,480);
  earth.addColorStop(0,'rgba(27,35,35,0.05)');
  earth.addColorStop(0.18,'rgba(37,43,40,0.22)');
  earth.addColorStop(0.35,'rgba(53,57,49,0.77)');
  earth.addColorStop(0.62,'rgba(53,56,49,0.88)');
  earth.addColorStop(1,'rgba(42,47,45,0.92)');
  g.fillStyle=earth;g.fillRect(0,0,1056,480);
  // Broad, barely visible atmospheric light, not bright tile lines or props.
  const haze=g.createRadialGradient(528,255,60,528,255,620);
  haze.addColorStop(0,'rgba(186,165,116,0.075)');
  haze.addColorStop(0.58,'rgba(120,123,99,0.025)');
  haze.addColorStop(1,'rgba(10,18,25,0.30)');
  g.fillStyle=haze;g.fillRect(0,0,1056,480);
  nlwB4QuietTerrain.set(image,layer);return layer;
 }
drawBackground=function(ctx,now){
 const ancient=nlwB4AncientEligible(battle)&&nlwB4AncientReady();
 const golden=nlwB4AncientEligible(battle)&&nlwB4GoldenReady();
 if(!golden&&!ancient&&(!NLW_B4_BACKGROUND.complete||NLW_B4_BACKGROUND.naturalWidth<1)){
   if(window.__P2_ENABLE_QA__)nlwB4LastTerrain='fallback';
   return nlwB4PriorBackground(ctx,now);
 }
 const backgrounds=[NLW_B4_BACKGROUND,...NLW_B4_ALTERNATES],stage=Number(battle?.stage?.id||battle?.stageId||battle?.stage||1)||1;
 const bg=backgrounds[(Math.max(1,stage)-1)%backgrounds.length];const selected=bg.complete&&bg.naturalWidth?bg:NLW_B4_BACKGROUND;
 const land=battle?.mode!=='cltq'&&battle?.nlContentC?.kind!=='naval';
 const desktop=land&&!!document.querySelector('.nl-side-battle-cards');
 const terrain=golden?nlwB4GoldenR2:ancient?nlwB4GradeTerrain(nlwB4AncientPve):land?(desktop?nlwB4GradeTerrain(selected):nlwB4StageTerrain(selected)):nlwB4GradeTerrain(selected);
 ctx.save();
 // Ground-biased, 11:5 native-aspect crop. The previous ancient region
 // was only 572x260 texels; magnification softened even on a HiDPI canvas.
 // Use 880x400 equivalent texels, keeping the camp framing and all gameplay
 // coordinates. Normalize the crop to the actual source dimensions.
 const crop=golden?[0,0,1056,480]:desktop?(ancient?[88,80,880,400]:[55,50,946,430]):[0,0,1056,480];
 const sx=terrain.width/1056,sy=terrain.height/480;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(terrain,crop[0]*sx,crop[1]*sy,crop[2]*sx,crop[3]*sy,0,0,1056,480);
 if(window.__P2_ENABLE_QA__){const c=ctx.canvas;c.dataset.nlTerrainSource=terrain.width+'x'+terrain.height;c.dataset.nlTerrainCrop=Math.round(crop[2]*sx)+'x'+Math.round(crop[3]*sy);}
 if(window.__P2_ENABLE_QA__)nlwB4LastTerrain=golden?'golden-battlefield-r2':ancient?'ancient-pve-r1':land?'land-r3':'legacy-r2';
 const sideCards=!!document.querySelector('.nl-side-battle-cards'),shadeH=sideCards?54:125;
 let shade=ctx.createLinearGradient(0,0,0,shadeH);shade.addColorStop(0,sideCards?'rgba(4,17,19,.32)':'rgba(4,17,19,.75)');shade.addColorStop(1,'rgba(4,17,19,0)');
 ctx.fillStyle=shade;ctx.fillRect(0,0,1056,shadeH);
 ctx.textAlign='center';ctx.font='bold 17px Georgia';ctx.fillStyle='#f7e3ba';
 ctx.shadowColor='#132126';ctx.shadowBlur=5;
 if(!document.querySelector('.nl-premium-versus')){ctx.fillText((NATIONS[game.nation]?.name||'ĐỒNG MINH').toUpperCase()+' QUÂN',190,43);ctx.fillText('QUÂN ĐỊCH',858,43);ctx.font='bold 27px Georgia';ctx.fillText('VS',526,51);}
 ctx.restore();
};
const nlwB4PriorDrawUnit=drawUnit;
drawUnit=function(ctx,unit,now){
 nlwB4PriorDrawUnit(ctx,unit,now);
 if(!unit?.nlClassicWebName||document.querySelector('.nl-side-battle-cards'))return;
 const pos=coords(unit);ctx.save();ctx.textAlign='center';ctx.font='bold 10px sans-serif';
 ctx.lineWidth=3;ctx.strokeStyle='rgba(7,19,19,.85)';ctx.fillStyle='#fff1cb';
 ctx.strokeText(unit.nlClassicWebName,pos.x,pos.y+61);ctx.fillText(unit.nlClassicWebName,pos.x,pos.y+61);
 ctx.restore();
};
const NLW_B4_GLYPHS={
 infantry:'<path d="M31 7l19 10-4 26-15 13-15-13-4-26z M31 14v34"/>',
 spear:'<path d="M32 5l8 13-6 7v33h-5V25l-6-7z M18 42h29"/>',
 cavalry:'<path d="M17 50l3-16 9-9 9 5 8 2 3 9-5 12h-6v-9H25l-2 9z M21 31l1-13 11-7 11 7-5 11"/>',
 archer:'<path d="M20 8q34 24 0 48 M17 7l29 24-29 24 M42 31H9 M40 27l7 4-7 4"/>',
 strategist:'<path d="M19 9h27v44H19z M25 17h15 M25 26h14 M25 35h11 M31 9v44"/>'
};
function nlwB4Glyph(u){return '<span class="nlw-crest nlw-family-'+u.family+' nlw-tier-'+u.tier+'">'+
 '<svg viewBox="0 0 64 64" width="47" height="47" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+
 (NLW_B4_GLYPHS[u.family]||NLW_B4_GLYPHS.infantry)+'</g></svg></span>';}
let nlwB4ActiveFamily='all',nlwB4Search='',nlwB4SelectedHero='',nlwB4Page=0;
function nlwB4Panel(){
 const known=game.roster.filter(id=>game.hero?.[id]);
 const shared=game.heroDevelopment?.selectedHero;
 if(known.includes(shared))nlwB4SelectedHero=shared;
 else if(!known.includes(nlwB4SelectedHero))nlwB4SelectedHero=known[0]||'';
 const phrase=nlwB4Search.trim().toLocaleLowerCase('vi-VN');
 const list=NLW_B4.troops.filter(u=>
   (nlwB4ActiveFamily==='all'||u.family===nlwB4ActiveFamily)&&
   (!phrase||(u.name+' '+u.sourceName).toLocaleLowerCase('vi-VN').includes(phrase)));
 const pageMax=Math.max(0,Math.ceil(list.length/8)-1);nlwB4Page=Math.min(nlwB4Page,pageMax);
 const shown=list.slice(nlwB4Page*8,(nlwB4Page+1)*8);
 const selected=nlwB4Active(nlwB4SelectedHero);
 const tabs=[['all','Toàn bộ'],...Object.entries(NLW_B4_FAMILIES)];
 return '<section class="panel mini-box nlw-panel" data-nlw-b4-panel="troops">'+
 '<div class="nlw-title"><span class="nlw-seal">兵</span><div><h3>Ngũ Đại Binh Hệ · 55 Quân Chủng</h3><p class="tiny">5 cơ bản · 10 cấp hai · 40 cấp ba · Dữ liệu tên và chỉ số tham chiếu Lequ 2018; hiệu lực trận đánh thiết kế mô phỏng.</p></div></div>'+
 '<div class="nlw-toolbar"><label>Võ tướng <select data-nlw-hero>'+(window.__NL_RENDER_ROSTER_OPTIONS__?.(known,nlwB4SelectedHero,id=>HEROES[id]?.name||id)??known.map(id=>'<option value="'+esc(id)+'" '+(id===nlwB4SelectedHero?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join(''))+'</select></label>'+
 '<span class="nlw-current">'+esc(selected?'Đang chỉ huy: '+selected.name:'Chưa chọn quân chủng cổ điển')+'</span></div>'+
 '<div class="nlw-tabs">'+tabs.map(([id,n])=>'<button class="dark-button '+(id===nlwB4ActiveFamily?'picked':'')+'" data-nlw-filter="'+id+'">'+esc(n)+'</button>').join('')+'</div>'+
 '<label class="nlw-search">Tìm quân chủng <input type="search" data-nlw-search value="'+esc(nlwB4Search)+'" placeholder="Ví dụ: Hổ Báo Kỵ / 舞姬"></label>'+
 '<div class="nlw-grid">'+shown.map(u=>{
   const owned=selected?.id===u.id,level=game.buildings?.barracks||0,ready=nlwB4CanSelect(nlwB4SelectedHero,u.id),
     fee=nlwB4Cost(u.tier);
   return '<article class="nlw-unit" data-nlw-unit="'+esc(u.id)+'">'+nlwB4Glyph(u)+
   '<div class="nlw-txt"><b>'+esc(u.name)+'</b><small>'+esc(u.sourceName)+' · '+esc(u.familyName)+' · cấp '+u.tier+'</small>'+
   '<small>'+esc(({drum:'Cổ vũ sĩ khí',dancer:'Nhiễu loạn sĩ khí',line:'Đòn lan tuyến',back:'Tập kích hậu quân',guard:'Chống đỡ',crit:'Đòn chí mạng',counter:'Tăng 12% sát thương khi khắc chế',control:'Chiến pháp có xác suất choáng',standard:'Công thủ cân bằng'})[u.ability]||'Hỗ trợ')+'</small></div>'+
   '<button class="gold-button" data-nlw-choose="'+esc(u.id)+'" '+(!ready||owned?'disabled':'')+'>'+
     (owned?'Đang dùng':level<u.tier?'Doanh Trại '+u.tier:'Chọn'+(fee?' · '+fmt(fee)+' Bạc':''))+'</button></article>';
 }).join('')+'</div>'+(!shown.length?'<p class="tiny">Không có kết quả.</p>':'')+
 '<div class="nlw-page"><button class="dark-button" data-nlw-page="prev" '+(nlwB4Page===0?'disabled':'')+'>◀ Trước</button>'+
 '<span>Trang '+(nlwB4Page+1)+'/'+(pageMax+1)+' · '+list.length+' loại quân</span>'+
 '<button class="dark-button" data-nlw-page="next" '+(nlwB4Page>=pageMax?'disabled':'')+'>Sau ▶</button></div>'+
 '<p class="tiny">Khi chuyển quân, đội hình và quân số vẫn giữ nguyên; chỉ số, chức năng dòng quân được áp dụng trong P2 và không tính hai lần. Cấp Doanh Trại/phí chuyển và hiệu ứng chiến thuật do dự án mô phỏng.</p></section>';
}
const nlwB4PriorBarracks=renderBarracks;
renderBarracks=function(){return nlwB4PriorBarracks()+(window.__NL_DEFER_PANEL__?.('b4-troops','data-nlw-b4-panel="troops"','Ngũ Đại Binh Hệ · 55 Quân Chủng',nlwB4Panel,game.roster?.length??0)??nlwB4Panel());};
// === GDR10 NATIVE FORMATION PLANS ===
// One source of geometry: the P3 preset that p3AssignPreset actually consumes.
// B4 historical reference masks are never shown as the active native preset.
let gdr10PlanOwner=null,gdr10PlanCurrent=null,gdr10DraftPlans={};
function gdr10FamilyPlans(id){
 return P3_PRESETS.filter(p=>p.formation===id&&Array.isArray(p.slots)&&p.slots.length===5&&new Set(p.slots).size===5&&p.slots.every(i=>Number.isInteger(i)&&i>=0&&i<9));
}
function gdr10ResolvePlan(id,requested,active){
 const plans=gdr10FamilyPlans(id);
 return plans.find(p=>p.id===requested)||plans.find(p=>p.id===active)||plans.find(p=>p.id===id+'-van')||plans[0]||null;
}
function gdr10PlanDraft(id){
 if(gdr10PlanOwner!==game||gdr10PlanCurrent!==game.p3PresetId){
  gdr10PlanOwner=game;gdr10PlanCurrent=game.p3PresetId;gdr10DraftPlans={};
 }
 return gdr10ResolvePlan(id,gdr10DraftPlans[id],game.formation===id?game.p3PresetId:null);
}
function gdr10SelectPlan(id,preset){
 if(battle||!gdr10FamilyPlans(id).some(p=>p.id===preset))return false;
 gdr10PlanDraft(id);gdr10DraftPlans[id]=preset;render();return true;
}
function gdr10ApplyPlan(id){
 if(battle)return false;
 const p=gdr10PlanDraft(id);
 if(!p||!FORMATIONS[p.formation])return false;
 return !!p3AssignPreset(p.id);
}
// D01/D02 B are approved for calibration, not active formation modifiers or fees.
// The current native geometry is a project-original mask; candidate levels use
// its ordered positions only for preview. Do not remove deployed generals.
const GDR10_AXES=Object.freeze({fish:'Vật công',spear:'Chiến công',arc:'Chiến phòng',shield:'Vật phòng',goose:'Mưu phòng',jihang:'Mưu công',hutao:'Chí mạng'});
function gdr10ProgressionPreview(p){
 if(!p||!gdr10FamilyPlans(p.formation).some(x=>x.id===p.id))return null;
 const native=gdr10FamilyPlans(p.formation).find(x=>x.id===p.id),axis=GDR10_AXES[p.formation]||null;
 return {axis,preset:native.id,rows:[[1,2],[2,3],[5,4],[10,5]].map(([level,cap])=>{
  let silver=0,merit=0;for(let l=2;l<=level;l++){silver+=550*l*l;merit+=35*l;}
  return {level,cap,slots:native.slots.slice(0,cap),bonus:axis?Number((level*(p.formation==='hutao'?.5:1.5)).toFixed(2)):null,
   bonusUnit:p.formation==='hutao'?'đ.%':'%',silver,merit,academy:Math.ceil(level/2)};
 })};
}
function gdr10Grid(slots,occupied=null){
 return '<div class="nlw-mini-grid" aria-label="'+(occupied?'Đội hình hiện tại':'Vị trí mẫu')+'">'+Array.from({length:9},(_,i)=>'<span class="'+(slots.includes(i)?'filled':'')+'" title="'+(occupied&&occupied[i]?esc(HEROES[occupied[i]]?.name||occupied[i]):'Ô '+(i+1))+'">'+(occupied&&occupied[i]?'●':'')+'</span>').join('')+'</div>';
}
function gdr10NativeEffectText(f){
 const labels={atk:'Công',def:'Thủ',int:'Mưu',crit:'Chí mạng'};
 return Object.entries(labels).filter(([key])=>Number.isFinite(f?.[key])&&f[key]!==0).map(([key,label])=>label+' '+(f[key]>0?'+':'')+Number((f[key]*100).toFixed(2))+(key==='crit'?' đ.%':'%')).join(' · ')||'Không đổi';
}
function gdr10LinkedText(f){
 // Read the same active-set helper used by the native seal stat layer.
 // No p2Unit/army normalization or save is called while previewing.
 if(!f||typeof gdr08ActiveSeals!=='function')return '';
 const s=game.nlContentC;if(!s)return '';
 const linked=gdr08ActiveSeals(s,f.name).find(r=>r.linkedFormation===f.name);
 return linked?'Ấn liên kết có hiệu lực: '+linked.name:'Không có ấn liên kết tác dụng với bộ ấn hiện tại';
}
function gdr10FormationCard(id,source,legacy=false){
 const f=FORMATIONS[id],p=gdr10PlanDraft(id),plans=gdr10FamilyPlans(id);
 if(!f||!p)return '';
 const on=game.formation===id&&game.p3PresetId===p.id,linked=gdr10LinkedText(f);
 const select=plans.length>1?'<label class="tiny">Thế trận <select data-gdr10-formation-plan="'+esc(id)+'" '+(battle?'disabled':'')+'>'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+esc(x.title||x.id)+'</option>').join('')+'</select></label>':'';
 const attr=legacy?'data-gdr10-legacy-family="'+esc(id)+'"':'data-nlw-form="'+esc(id)+'"';
 return '<div class="nlw-form" '+attr+' data-gdr10-preset="'+esc(p.id)+'">'+gdr10Grid(p.slots)+
  '<div><b>'+esc(f.name)+'</b><small>'+esc(f.desc||source?.role||'')+'</small><small>'+esc(gdr10NativeEffectText(f))+'</small>'+select+
  (linked?'<small>'+esc(linked)+'</small>':'')+'</div>'+
  '<button class="gold-button" data-nlw-formation="'+esc(id)+'" '+(on||battle?'disabled':'')+'>'+(on?'Đang dùng':'Bày trận')+'</button></div>';
}
function gdr10ProgressionMarkup(){
 const id=game.formation,p=gdr10PlanDraft(id),plan=gdr10ProgressionPreview(p);
 if(!plan)return '';
 const deployed=game.slots.filter(Boolean).length,academy=Number(game.buildings?.academy)||0;
 const rows=plan.rows.map(r=>'<tr><td>Lv'+r.level+'</td><td>'+r.cap+'/5'+(deployed>r.cap?' · thiếu ô':'')+'</td><td>'+(r.bonus===null?'Chưa chốt':'+'+r.bonus+r.bonusUnit)+'</td><td>'+fmt(r.silver)+' / '+fmt(r.merit)+'</td><td>'+r.academy+(academy>=r.academy?' ✓':'')+'</td></tr>').join('');
 return '<details data-gdr10-formation-progression="1"><summary>Tiến trình trận pháp · dự kiến Lv1–10</summary><p class="tiny">'+esc(FORMATIONS[id]?.name||'')+' · '+esc(plan.axis||'Chưa xác định trục chỉ số')+' · Học viện Lv'+academy+'. Bản xem trước theo D01/D02; không mua cấp, không đổi hệ số, không giảm ô hiện tại.</p><div style="overflow:auto"><table style="width:100%;font-size:11px"><thead><tr><th>Cấp</th><th>Ô</th><th>Hiệu ứng thử</th><th>Bạc / Chiến công từ Lv1</th><th>Học viện</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="tiny">Mức phí chỉ để đối chiếu với nghiên cứu native. Chưa áp dụng thanh toán. Giữ 5 trận vị hiện có; mẫu 2/3/4/5 ô không ép rút tướng.</p></details>';
}
function nlwB4FormationPanel(){
 const active=P3_PRESETS.find(p=>p.id===game.p3PresetId&&p.formation===game.formation),occupied=game.slots||[];
 const current=gdr10Grid(occupied.flatMap((id,i)=>id?[i]:[]),occupied);
 const known=new Set(NLW_B4.formations.map(f=>f.id));
 const legacy=Object.keys(FORMATIONS).filter(id=>!known.has(id)&&gdr10FamilyPlans(id).length);
 return '<section class="panel mini-box nlw-panel" data-nlw-b4-panel="formations">'+
 '<div class="nlw-title"><span class="nlw-seal">陣</span><div><h3>Thập Đại Trận Pháp · 10 Trận Cổ Điển</h3><p class="tiny">Trận đồ lấy trực tiếp từ preset P2. Chọn thế trận rồi Bày trận để áp dụng; không đổi binh lực hoặc trang bị.</p></div></div>'+
 '<div class="nlc-row" data-gdr10-current-formation="1">'+current+'<div><b>'+esc(FORMATIONS[game.formation]?.name||'')+' · '+occupied.filter(Boolean).length+'/5 tướng</b><small>'+esc(active?.title||'Bày trận thủ công')+'</small><small>Vị trí tướng hiện tại</small></div></div>'+
 '<div class="nlw-form-grid">'+NLW_B4.formations.map(f=>gdr10FormationCard(f.id,f)).join('')+'</div>'+
 (legacy.length?'<details><summary>Trận pháp tương thích Save cũ</summary><div class="nlw-form-grid">'+legacy.map(id=>gdr10FormationCard(id,null,true)).join('')+'</div></details>':'')+
 gdr10ProgressionMarkup()+'<p class="tiny">Giữ nguyên toàn bộ '+P3_PRESETS.length+' mẫu và các ID Save v5. Các thế trận và hệ số hiện hành là mô phỏng của dự án.</p></section>';
}
// === END GDR10 NATIVE FORMATION PLANS ===
const nlwB4PriorFormation=renderFormation;
renderFormation=function(){return nlwB4PriorFormation()+(window.__NL_DEFER_PANEL__?.('b4-formations','data-nlw-b4-panel="formations"','Thập Đại Trận Pháp · 10 Trận Cổ Điển',nlwB4FormationPanel,game.roster.length)??nlwB4FormationPanel());};
document.addEventListener('click',ev=>{
 const b=ev.target.closest?.('[data-nlw-filter],[data-nlw-page],[data-nlw-choose],[data-nlw-formation]');
 if(!b||b.disabled)return;
 if(b.dataset.nlwFilter){nlwB4ActiveFamily=b.dataset.nlwFilter;nlwB4Page=0;render();}
 else if(b.dataset.nlwPage){nlwB4Page=Math.max(0,nlwB4Page+(b.dataset.nlwPage==='next'?1:-1));render();}
 else if(b.dataset.nlwChoose)nlwB4Select(nlwB4SelectedHero,b.dataset.nlwChoose);
 else if(b.dataset.nlwFormation){const id=b.dataset.nlwFormation;
   if(gdr10ApplyPlan(id))toast('Đã dùng '+FORMATIONS[id].name);}
});
document.addEventListener('change',ev=>{
 if(ev.target.matches?.('[data-gdr10-formation-plan]')){
  gdr10SelectPlan(ev.target.dataset.gdr10FormationPlan,ev.target.value);return;
 }
 if(ev.target.matches?.('[data-nlw-hero]')){
  nlwB4SelectedHero=ev.target.value;
  if(game.roster.includes(nlwB4SelectedHero)&&typeof nlhsState==='function'){nlhsState().selectedHero=nlwB4SelectedHero;save();}
  render();
 }
 if(ev.target.matches?.('[data-nlw-search]')){nlwB4Search=ev.target.value;nlwB4Page=0;render();}
});
const nlwB4Style=document.createElement('style');
nlwB4Style.textContent=__NL_B4_CSS__;document.head.appendChild(nlwB4Style);
if(window.__P2_ENABLE_QA__)window.__NL_WEB55_QA__=Object.freeze({
 troops:NLW_B4.troops,formations:NLW_B4.formations,choose:nlwB4Select,
 state:()=>structuredClone(nlwB4State()),active:nlwB4Active,
 terrain:()=>({goldenReady:nlwB4GoldenReady(),goldenWidth:nlwB4GoldenR2.naturalWidth,goldenHeight:nlwB4GoldenR2.naturalHeight,ready:nlwB4AncientReady(),width:nlwB4AncientPve.naturalWidth,height:nlwB4AncientPve.naturalHeight,last:nlwB4LastTerrain,eligible:nlwB4AncientEligible(battle),scope:['campaign','arena','cltq','naval'].map(mode=>nlwB4AncientEligible(mode==='naval'?{mode:'campaign',nlContentC:{kind:'naval'}}:{mode}))}),
 unit:p2Unit,panel:nlwB4Panel,formationPanel:nlwB4FormationPanel,
 oldPresets:NLW_B4_OLD_P3_COUNT,newPresets:P3_PRESETS.length,
 source:'2018_DETAILS_2011_STRUCTURE',effectCoefficients:'PROJECT_SIMULATED',nativeAuthority:'P2_ONLY'});
// === end NL-CLASSIC-WEB-B4-V1 ===
