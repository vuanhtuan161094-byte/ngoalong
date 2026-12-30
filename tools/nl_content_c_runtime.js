// === NL-CONTENT-C-V1: sourced roster and project-simulated native P2 expansion ===
const NL_CONTENT_C=__NL_CONTENT_C_DATA__;
const NL_C_TIER4=__NL_CONTENT_C_TIER4__;
const NL_CONTENT_C_TOWER=__NL_TOWER_DATA__;
let nlContentCSettle,nlContentCHeroPanel,nlMobileHeroApi,nlMobileHeroBuildModifiers,nlContentCNaval;
(()=>{
'use strict';
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x), nat=x=>Number.isSafeInteger(x)&&x>=0?x:0, clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const owned=id=>game.roster.includes(id)&&!!game.hero[id];
const MOBILE_TROOPS=NL_CONTENT_C.mobileTroops;
const MOBILE_ELITE=NL_CONTENT_C.mobileElite;
const MOBILE_ELITE_APPEARANCES=new Map();
const MOBILE_ELITE_FORCES=new Map((MOBILE_ELITE?.forces||[]).map(force=>[String(force.id),force]));
for(const force of MOBILE_ELITE_FORCES.values())for(const appearance of force.appearances||[])MOBILE_ELITE_APPEARANCES.set(String(appearance.id),{force,appearance});
const MOBILE_ELITE_ROLE_TYPES=Object.freeze({infantry:1,spear:2,cavalry:3,archer:4});
const MOBILE_ELITE_MATERIAL_NAMES=Object.freeze({'mat_63':'Quỷ Cốc Thư','mat_73':'Sách Dũng Khí','mat_74':'Sách Ý Chí','mat_75':'Sách Sức Bền','mat_76':'Sách Võ Kỹ','mat_77':'Sách Nhanh Nhẹn'});
const MOBILE_HERO_SOURCE=NL_CONTENT_C.mobileHeroSource;
const MOBILE_BEAUTIES=NL_CONTENT_C.mobileBeauties||{beauties:{},exp:{},gifts:[]};
const BEAUTY_STAT={'Tăng Vật Công':'atk','Tăng Pháp Công':'catk','Tăng Mưu Công':'matk','Tăng Vật Phòng':'def','Tăng Pháp Phòng':'tdef','Tăng Mưu Phòng':'mdef'};
function mobileBeautyLevel(id){return clamp(nat(state().mobileBeautyLevels[id]),0,(MOBILE_BEAUTIES.beauties[id]?.growth?.length||1)-1);}
function mobileBeautyQuote(id){
 const b=MOBILE_BEAUTIES.beauties[id],lv=mobileBeautyLevel(id),t=b&&MOBILE_BEAUTIES.exp[String(b.tier)],next=lv+1;
 if(!b||!t||next>=b.growth.length)return null;
 return {next,exp:t.exp[next],material:t.material[next],stat:b.statName,value:b.growth[next],classification:'SOURCE_TABLE_DESTINATION_LEVEL_ADAPTER'};
}
function mobileBeautyGift(id,giftId,qty){
 const b=MOBILE_BEAUTIES.beauties[id],gift=MOBILE_BEAUTIES.gifts.find(g=>g.id===giftId&&g.famousType===0),s=state();
 if(battle||!b||!gift||!Number.isSafeInteger(qty)||qty<1||qty>1000||!mobileBeautyQuote(id)||!(game.nlCity?.levels?.nl_city_manor>=1))return false;
 // Wiki provides gift EXP and score requirements, not a public earned-only price.
 const have=nat(s.mobileBeautyExp[id]),lv=mobileBeautyLevel(id),score=MOBILE_BEAUTIES.exp[String(b.tier)].exp.slice(1,lv+1).reduce((a,v)=>a+v,0)+have;
 if(score<gift.needScore)return false;
 const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
 return nlItemApply(nlItemConsumableApi.giveBeautyGiftForSilver(game,'mobile-vng-item-'+giftId,receipt,id,qty,score,2),{actionNonce:nonce});
}
function mobileBeautyGiftOwned(id,giftId,qty){
 const b=MOBILE_BEAUTIES.beauties[id],gift=MOBILE_BEAUTIES.gifts.find(g=>g.id===giftId&&[0,1].includes(g.famousType)),s=state();
 if(battle||!b||!gift||!mobileBeautyQuote(id)||!Number.isSafeInteger(qty)||qty<1||qty>1000)return false;
 const have=nat(s.mobileBeautyExp[id]),lv=mobileBeautyLevel(id),score=MOBILE_BEAUTIES.exp[String(b.tier)].exp.slice(1,lv+1).reduce((a,v)=>a+v,0)+have;
 const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
 return nlItemApply(nlItemConsumableApi.giveBeautyGift(game,'mobile-vng-item-'+giftId,receipt,id,qty,score),{actionNonce:nonce});
}
function mobileBeautyBuyPendants(qty){
 const s=state();if(battle||!(game.nlCity?.levels?.nl_city_manor>=1)||!Number.isSafeInteger(qty)||qty<1||qty>1000||!payment({silver:1000*qty,merit:10*qty}))return false;
 s.mobileBeautyPendants+=qty;save();render();return true;
}
function mobileBeautyUpgrade(id){
 const s=state(),q=mobileBeautyQuote(id);
 if(battle||!q||!(game.nlCity?.levels?.nl_city_manor>=1)||nat(s.mobileBeautyExp[id])<q.exp||s.mobileBeautyPendants<q.material)return false;
 s.mobileBeautyExp[id]-=q.exp;s.mobileBeautyPendants-=q.material;s.mobileBeautyLevels[id]=q.next;save();render();return true;
}
function mobileBeautyAssign(heroId,id){
 const s=state();if(battle||(state().mobileChild?.stage==='expecting'&&state().mobileChild.parent===heroId&&state().mobileChild.beauty!==id)||!owned(heroId)||!MOBILE_BEAUTIES.beauties[id]||mobileBeautyLevel(id)<1||Object.entries(s.mobileBeautyAssigned).some(([h,v])=>h!==heroId&&v===id))return false;
 s.mobileBeautyAssigned[heroId]=id;save();render();return true;
}
function mobileBeautyBonus(id){
 const selected=state().mobileBeautyAssigned[id],b=MOBILE_BEAUTIES.beauties[selected],level=mobileBeautyLevel(selected);
 if(!b||!level||!BEAUTY_STAT[b.statName])return null;
 return {id:selected,name:b.name,level,stat:BEAUTY_STAT[b.statName],raw:b.growth[level],flat:b.growth[level]*.001};
}
function mobileBeautyRefundQuote(id){
 const b=MOBILE_BEAUTIES.beauties[id],level=mobileBeautyLevel(id),growth=b&&MOBILE_BEAUTIES.exp[String(b.tier)];
 if(!b||!growth||!Array.isArray(growth.exp)||!Array.isArray(growth.material))return null;
 const expSpent=growth.exp.slice(1,level+1).reduce((n,x)=>n+nat(x),0),pendantsSpent=growth.material.slice(1,level+1).reduce((n,x)=>n+nat(x),0);
 return {level,expSpent,pendantsSpent,classification:'SOURCE_GROWTH_TABLE'};
}
function mobileBeautyDivorce(heroId,beautyId){
 if(battle||!(game.nlCity?.levels?.nl_city_manor>=1)||!owned(heroId)||state().mobileBeautyAssigned[heroId]!==beautyId)return false;
 const growth=mobileBeautyRefundQuote(beautyId),itemId='mobile-vng-item-res_101';
 if(!growth||!(game.nlItemsV1?.stacks?.[itemId]>0))return false;
 const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
 const result=nlItemConsumableApi.divorceBeauty(game,itemId,receipt,heroId,beautyId,growth.expSpent,growth.pendantsSpent);
 return nlItemApply(result,{actionNonce:nonce});
}
// Quý Tử: first two school phases. Source caps and daily allowance are retained;
 // offline season clock, probability bands, and mastery gate are explicitly simulated.
const MOBILE_CHILDREN=NL_CONTENT_C.mobileChildren||{order:[],stages:{}};
const CHILD_SCHOOL=[
 ['lead','base','Đá Cầu'],['lead','base','Đánh Cờ'],['lead','base','Chèo Thuyền'],['lead','base','Đua Ngựa'],
 ['lead','growth','Xây Thành'],['lead','growth','Liệt Trận'],['lead','growth','Thủy Chiến'],['lead','growth','Xung Phong'],
 ['war','base','Xạ Tiễn'],['war','base','Đấu Vật'],['war','base','Cưỡi Ngựa'],['war','base','Múa Kiếm'],
 ['war','growth','Thương Côn'],['war','growth','Thợ Mộc'],['war','growth','Cưỡi Ngựa Bắn Cung'],['war','growth','Săn Bắt'],
 ['intellect','base','Đọc Sách'],['intellect','base','Học Lễ'],['intellect','base','Tập Viết'],['intellect','base','Luận Bàn'],
 ['intellect','growth','Bày Mưu'],['intellect','growth','Đọc Binh Thư'],['intellect','growth','Học Kế'],['intellect','growth','Nghiên Cứu']
];
const CHILD_LANES=['Hỗ Trợ','Vật Lý','Chiến Pháp','Kế Sách'];
const CHILD_DAY=86400000;
function childDay(now){return Math.floor((now+3*3600000)/CHILD_DAY);}
function childState(){const s=state();if(!obj(s.mobileChild))s.mobileChild={stage:'none'};return s.mobileChild;}
function childAllowance(now=Date.now()){
 const c=childState(),day=childDay(now);
 if(c.stage!=='school1'&&c.stage!=='school2')return 0;
 if(!Number.isInteger(c.lastDay)){c.lastDay=day;c.tickets=12;}
 if(day>c.lastDay){c.tickets=Math.min(30,nat(c.tickets)+12*(day-c.lastDay));c.lastDay=day;}
 return nat(c.tickets);
}
function childStart(parent,now=Date.now()){
 const c=childState(),s=state(),beauty=s.mobileBeautyAssigned[parent];
 if(battle||c.stage!=='none'||!owned(parent)||!beauty||mobileBeautyLevel(beauty)<10||!(game.nlCity?.levels?.nl_city_manor>=1))return false;
 s.mobileChild={stage:'expecting',parent,beauty,readyAt:now+3*CHILD_DAY};save();render();return true;
}
function childBirth(name,now=Date.now()){
 const c=childState();
 if(battle||c.stage!=='expecting'||now<c.readyAt||typeof name!=='string'||!name.trim()||name.trim().length>24)return false;
 Object.assign(c,{stage:'school1',name:name.trim(),attempts:0,secondAttempts:0,lastDay:childDay(now),tickets:12,base:{lead:0,war:0,intellect:0},growth:{lead:10,war:10,intellect:10},mastery:{},favorite:Math.floor(now/1000)%24,reroll:0});
 save();render();return true;
}
function childHash(n){let x=Math.imul(n+1,2654435761)>>>0;x^=x>>>16;x=Math.imul(x,2246822519)>>>0;return (x^(x>>>13))>>>0;}
function childCards(){
 const c=childState(),offset=childHash(nat(c.attempts)+37*nat(c.reroll))%24;
 return Array.from({length:4},(_,i)=>{const id=(offset+7*i)%24,t=CHILD_SCHOOL[id],band=childHash(id+nat(c.attempts)*31+nat(c.reroll)*71)%3;
  return {id,name:t[2],stat:t[0],kind:t[1],band,amount:t[1]==='base'?[3,4,5][band]:[5,8,10][band],chance:[.95,.8,.65][band],favorite:id===c.favorite};
 });
}
function childTrain(cardId,guaranteed=false,now=Date.now()){
 const c=childState(),card=childCards().find(x=>x.id===cardId);
 if(battle||c.stage!=='school1'||c.attempts>=120||childAllowance(now)<1||!card)return false;
 if(guaranteed&&!card.favorite&&!payment({gold:10}))return false;
 const success=card.favorite||guaranteed||childHash(c.attempts*101+card.id*11+nat(c.reroll))%10000/10000<card.chance;
 c.tickets--;c.attempts++;c.reroll=0;
 if(success){const dst=card.kind==='base'?c.base:c.growth,cap=card.kind==='base'?100:310;dst[card.stat]=Math.min(cap,nat(dst[card.stat])+card.amount);}
 if(c.attempts===120)c.stage='school2';
 c.lastTraining={name:card.name,success};save();render();return true;
}
function childReroll(now=Date.now()){
 const c=childState();if(battle||c.stage!=='school1'||childAllowance(now)<1||nat(c.reroll)>0&&!payment({gold:2}))return false;
 c.reroll=nat(c.reroll)+1;save();render();return true;
}
function childSecond(lane,now=Date.now()){
 const c=childState();
 if(battle||c.stage!=='school2'||!CHILD_LANES.includes(lane)||c.secondAttempts>=48||childAllowance(now)<1)return false;
 c.tickets--;c.secondAttempts++;c.mastery[lane]=nat(c.mastery[lane])+1;
 if(c.secondAttempts===48)c.stage='chooseSkill';save();render();return true;
}
function childSkills(){
 const c=childState(),max=Math.max(0,...Object.values(c.mastery||{}));
 const all=Object.entries(MOBILE_CHILDREN.stages?.xuatSu||{}),forced=c.manualName&&all.find(([,x])=>mobileTextKey(x.name)===mobileTextKey(c.manualName));
 return forced?[forced]:all.filter(([id,x])=>max>0&&nat(c.mastery[x.category])===max);
}
const MOBILE_CHILD_ID='mobile-quy-tu';
const CHILD_PHASE_NAMES={xuatSu:'Xuất Sư',thucTinh:'Thức Tỉnh',renLuyen:'Rèn Luyện',chuChinh:'Chủ Chính',giamQuoc:'Giám Quốc'};
const CHILD_PHASE_RULES=[{commander:0,level:1,silver:0,merit:0},{commander:220,level:20,silver:20000,merit:500},{commander:300,level:30,silver:40000,merit:1000},{commander:380,level:40,silver:80000,merit:2000},{commander:420,level:40,silver:160000,merit:4000}];
function childSkillDescriptor(c){
 const current=MOBILE_CHILDREN.stages?.[c.phase||'xuatSu']?.[c.skillId];
 if(!current)return null;
 const role=({ 'Hỗ Trợ':'support','Vật Lý':'infantry','Chiến Pháp':'cavalry','Kế Sách':'strategist'})[current.category]||'infantry';
 const d=descriptor(current,role,false,[]);
 if(d.sourceSkillClassification?.startsWith('SIMULATED_FALLBACK'))return {...inferredDescriptor(current.name,role,false),sourceDescription:current.desc,sourceSkillClassification:'SIMULATED_CHILD_FALLBACK'};
 return {...d,nlMobileHeroSkill:true};
}
// School growth is stored in hundredths. Apply earned growth per hero level, once, in P2.
function childGrowthBonus(c,level){
 const n=Math.max(0,Math.min(109,nat(level)-1)),g=c?.growth||{};
 return Object.fromEntries(['lead','war','intellect'].map(k=>[k,Math.floor(n*Math.min(310,nat(g[k]))/100)]));
}
function childSyncRoster(){
 const c=game.nlContentC?.mobileChild;if(c?.stage!=='graduated'){delete HEROES[MOBILE_CHILD_ID];delete P2_SKILLS[MOBILE_CHILD_ID];return false;}
 if(c.manualName){const forced=Object.entries(MOBILE_CHILDREN.stages?.[c.phase||'xuatSu']||{}).find(([,x])=>mobileTextKey(x.name)===mobileTextKey(c.manualName));if(forced){c.skillId=forced[0];c.skillName=forced[1].name;c.skillDesc=forced[1].desc;delete c.manualName;}}
 const current=MOBILE_CHILDREN.stages?.[c.phase||'xuatSu']?.[c.skillId];if(!current)return false;
 const role=({'Hỗ Trợ':'support','Vật Lý':'infantry','Chiến Pháp':'cavalry','Kế Sách':'strategist'})[current.category]||'infantry';
 const attrs=c.base||{},p={id:MOBILE_CHILD_ID,name:c.name||'Quý Tử',role:current.category,type:role,rarity:'Quý Tử',icon:'📜',lead:Math.max(20,nat(attrs.lead)),atk:Math.max(20,nat(attrs.war)),int:Math.max(20,nat(attrs.intellect)),def:Math.max(20,Math.round((nat(attrs.lead)+nat(attrs.war))/2)),agi:60,skill:current.name,skillDesc:current.desc,provenance:{classification:'SIMULATED_CHILD_UNIT_WITH_SOURCE_SKILL'}};
 HEROES[MOBILE_CHILD_ID]=p;P2_SKILLS[MOBILE_CHILD_ID]=childSkillDescriptor(c);
 if(!game.hero[MOBILE_CHILD_ID])game.hero[MOBILE_CHILD_ID]=c.savedHero&&typeof c.savedHero==='object'?structuredClone(c.savedHero):{level:1,xp:0,troops:160};
 if(!game.roster.includes(MOBILE_CHILD_ID))game.roster.push(MOBILE_CHILD_ID);
 if(!game.troopModes[MOBILE_CHILD_ID])game.troopModes[MOBILE_CHILD_ID]=role;
 return true;
}
function childGraduate(id){
 const c=childState(),skill=childSkills().find(x=>x[0]===id)?.[1];
 if(battle||c.stage!=='chooseSkill'||!skill)return false;
 c.stage='graduated';c.phase='xuatSu';c.skillId=id;c.skillName=skill.name;c.skillDesc=skill.desc;if(c.manualName&&mobileTextKey(c.manualName)===mobileTextKey(skill.name))delete c.manualName;childSyncRoster();save();render();return true;
}
function childNextPhase(){
 const c=childState(),index=MOBILE_CHILDREN.order.indexOf(c.phase||'xuatSu'),next=MOBILE_CHILDREN.order[index+1],q=CHILD_PHASE_RULES[index+1],current=MOBILE_CHILDREN.stages?.[c.phase||'xuatSu']?.[c.skillId];
 if(c.stage!=='graduated'||!next||!q||!current)return null;
 return {...q,phase:next,name:CHILD_PHASE_NAMES[next],choices:Object.entries(MOBILE_CHILDREN.stages[next]||{}).filter(([,x])=>x.category===current.category).map(([id,x])=>({id,name:x.name,desc:x.desc}))};
}
function childPromote(skillId){
 const c=childState(),q=childNextPhase(),choice=q?.choices.find(x=>x.id===skillId);
 if(battle||!q||!choice||state().mobileCommanderLevel<q.commander||(game.hero[MOBILE_CHILD_ID]?.level||0)<q.level||!payment({silver:q.silver,merit:q.merit}))return false;
 c.phase=q.phase;c.skillId=choice.id;c.skillName=choice.name;c.skillDesc=choice.desc;childSyncRoster();save();render();return true;
}
const childPriorSave=save;
save=function(){const c=game.nlContentC?.mobileChild;if(c?.stage==='graduated'&&game.hero?.[MOBILE_CHILD_ID])c.savedHero=structuredClone(game.hero[MOBILE_CHILD_ID]);return childPriorSave.apply(this,arguments);};
const childPriorRender=render;
render=function(){childSyncRoster();return childPriorRender.apply(this,arguments);};
// Source-backed late-game training. Exact quantities/relations; offline acquisition and assignment scope explicitly simulated.
const MOBILE_BOOKS=NL_CONTENT_C.mobileBooks?.books||[],BOOKS=new Map(MOBILE_BOOKS.map(x=>[String(x.key),x]));
const MOBILE_HORSES=NL_CONTENT_C.mobileHorses?.horses||[],HORSES=new Map(MOBILE_HORSES.map(x=>[String(x.key),x]));
const MOBILE_ETCH=NL_CONTENT_C.mobileEtch?.items||[],ETCH=new Map(MOBILE_ETCH.map(x=>[x.id,x]));
const MOBILE_NGOC='mobile-vng-resource-res_16';
function bookGrade(id){return clamp(nat(state().bookGrades[id]),0,BOOKS.get(id)?.grades.length||0);}
function bookLevel(id){const b=BOOKS.get(id),g=bookGrade(id);return clamp(nat(state().bookLevels[id]),0,b?.grades[g]?.levels.length||0);}
function bookQuote(id){
 const b=BOOKS.get(id),g=bookGrade(id),row=b?.grades[g],lv=bookLevel(id);
 return row?{grade:g+1,fragment:row.frag,exp:row.levels.slice(lv).reduce((n,x)=>n+x.exp,0),levels:row.levels.slice(lv),gate:b.unlockLevel}:null;
}
function bookStepQuote(id){const q=bookQuote(id),lv=bookLevel(id);if(!q)return null;
 return q.levels.length?{grade:q.grade,level:lv+1,exp:q.levels[0].exp,fragment:0,gate:q.gate,complete:false}:{grade:q.grade,level:0,exp:0,fragment:q.fragment,gate:q.gate,complete:true};}
function bookStep(id){const s=state(),q=bookStepQuote(id);if(battle||!q||s.mobileCommanderLevel<q.gate||s.bookFragments<q.fragment||s.bookExp<q.exp)return false;
 s.bookFragments-=q.fragment;s.bookExp-=q.exp;
 if(q.complete){s.bookGrades[id]=q.grade;s.bookLevels[id]=0;}else s.bookLevels[id]=q.level;
 save();render();return true;}
function bookUpgrade(id){const s=state(),q=bookQuote(id);if(battle||!q||s.mobileCommanderLevel<q.gate||s.bookFragments<q.fragment||s.bookExp<q.exp)return false;
 s.bookFragments-=q.fragment;s.bookExp-=q.exp;s.bookGrades[id]=q.grade;s.bookLevels[id]=0;save();render();return true;}
function horseTier(id){const h=HORSES.get(id);return h?clamp(nat(state().horseTiers[id]),0,h.tiers.length-1):0;}
function horseStar(id){const h=HORSES.get(id),t=horseTier(id);return clamp(nat(state().horseStars[id]),0,h?.tiers[t]?.top?0:Math.max(0,h?.tiers[t]?.star||0));}
function horseGate(id,tier){
 const h=HORSES.get(id);if(!h?.tiers[tier])return false;
 const text=h.tiers[tier].unlock||'',city=text.match(/Thành Chính(?: đạt)?(?: Lv)?\s*(\d+)/i);
 if(city&&state().mobileCommanderLevel<Number(city[1]))return false;
 let rest=text.replace(/Thành Chính(?: đạt)?(?: Lv)?\s*\d+/i,'').replace(/^\s*·\s*/,'').trim();
 if(!rest||rest==='Mở ngay')return true;
 for(const part of rest.split('·').map(x=>x.trim())){
  const m=part.match(/^(.+?)\s+(?:đạt\s+)?bậc\s+(\d+)(?:[\s-]+(\d+)\s*sao)?$/i);
  if(!m)return false;const alias=m[1]==='Trọng Kỵ La Mã'?'Trọng Kỵ Roma':m[1],p=MOBILE_HORSES.find(x=>x.name===alias);
  if(!p)return false;const t=horseTier(String(p.key)),star=horseStar(String(p.key)),need=Number(m[2]);
  if(t<need||(t===need&&star<Number(m[3]||0)))return false;
 }
 return true;
}
// Only the total points per tier are published. Per-star split is simulated, exactly conserving that total.
function horseSpent(row,stars){return Math.floor(row.points*stars/row.star);}
function horseQuote(id){const h=HORSES.get(id),t=horseTier(id),row=h?.tiers[t],star=horseStar(id);return row&&!row.top&&h.tiers[t+1]?{from:t,to:t+1,points:row.points-horseSpent(row,star),gate:horseGate(id,t)&&horseGate(id,t+1)}:null;}
function horseStepQuote(id){
 const h=HORSES.get(id),t=horseTier(id),row=h?.tiers[t],star=horseStar(id);
 if(!row||row.top||!h.tiers[t+1])return null;
 const complete=star===row.star;
 return {tier:t,star:complete?star:star+1,complete,points:complete?0:horseSpent(row,star+1)-horseSpent(row,star),gate:horseGate(id,t)&&(!complete||horseGate(id,t+1))};
}
function horseStep(id){const s=state(),q=horseStepQuote(id);if(battle||!q?.gate||s.horsePoints<q.points)return false;
 s.horsePoints-=q.points;if(q.complete){s.horseTiers[id]=q.tier+1;s.horseStars[id]=0;}else s.horseStars[id]=q.star;save();render();return true;}
function horseUpgrade(id){const s=state(),q=horseQuote(id);if(battle||!q?.gate||s.horsePoints<q.points)return false;
 s.horsePoints-=q.points;s.horseTiers[id]=q.to;s.horseStars[id]=0;save();render();return true;}
function trainingAssign(kind,hero,id){
 const s=state(),wallet=kind==='book'?s.bookAssigned:kind==='horse'?s.horseAssigned:null;
 if(!wallet||battle||!owned(hero)||Object.entries(wallet).some(([h,v])=>h!==hero&&v===id))return false;
 if(kind==='book'?!BOOKS.has(id)||bookGrade(id)<1:!HORSES.has(id)||!horseGate(id,0))return false;
 if(wallet[hero]===id)return false;wallet[hero]=id;save();render();return true;
}
function trainingBuy(kind,n){
 if(battle||!Number.isSafeInteger(n)||n<=0||n>10000000)return false;
 const s=state(),rates={fragment:['bookFragments',150],exp:['bookExp',2],horse:['horsePoints',1]};
 const pair=Object.hasOwn(rates,kind)?rates[kind]:null;
 if(!pair||!Number.isSafeInteger(s[pair[0]]+n)||!payment({silver:n*pair[1]}))return false;
 s[pair[0]]+=n;save();render();return true;
}
// Earned-only daily training rewards: single claim per milestone and day.
const DAILY_TRAINING=[{wins:3,fragment:15,exp:15000,horse:50000,ngoc:100,stone:1},{wins:6,fragment:25,exp:25000,horse:100000,ngoc:200,stone:2},{wins:10,fragment:40,exp:40000,horse:200000,ngoc:350,stone:3,tuLong:5}];
function trainingDaily(){const s=state(),day=contentBudgetDay(s.trainingDaily?.day,dayId());if(s.trainingDaily?.day!==day)s.trainingDaily={day,wins:0,claimed:{}};return s.trainingDaily;}
function trainingVictory(){const d=trainingDaily();d.wins=Math.min(10,nat(d.wins)+1);}
function trainingClaim(index){
 const q=DAILY_TRAINING[index],d=trainingDaily();
 if(battle||!q||d.wins<q.wins||d.claimed[index]||typeof nlItemApi==='undefined')return false;
 const wallet=state();
 if(![['bookFragments',q.fragment],['bookExp',q.exp],['horsePoints',q.horse]].every(([key,qty])=>Number.isSafeInteger(wallet[key]+qty)))return false;
 // Inventory grant is the atomic owner. A failed capacity check leaves the entire reward pending.
 const receipt='nl-training:'+d.day+':'+index;
 const entries=[{id:MOBILE_NGOC,quantity:q.ngoc},{id:'mobile-vng-resource-res_62',quantity:q.stone}];
 // Source currency is known, public acquisition is unresolved. Original daily route, no premium purchase.
 if(q.tuLong)entries.push({id:'mobile-vng-resource-res_15',quantity:q.tuLong});
 // Earned-only EXP boxes, distinct daily receipt; exact source range, reward route simulated.
 entries.push({id:'mobile-vng-item-'+['539','540','541'][index],quantity:1});
 nlItemHydrate();
 const result=nlItemApi.grant(game,entries,receipt);
 if(!result.ok||result.duplicate)return false;
 Object.assign(game,result.state);
 const s=state();s.bookFragments+=q.fragment;s.bookExp+=q.exp;s.horsePoints+=q.horse;trainingDaily().claimed[index]=true;
 save();render();return true;
}
function etchCount(id){return nat(state().etchStacks[id]);}
function etchTake(id,n){const s=state();s.etchStacks[id]-=n;if(!s.etchStacks[id])delete s.etchStacks[id];}
function etchBuy(attr){const id=attr+'-1-1',s=state();if(battle||!ETCH.has(id)||s.mobileCommanderLevel<100||!payment({silver:1000}))return false;s.etchStacks[id]=etchCount(id)+1;save();render();return true;}
function etchQuote(id,kind){
 if(!['upgrade','mix'].includes(kind))return null;
 const r=ETCH.get(id),link=kind==='upgrade'?r?.upgrade:r?.ghep?.mode==='to'?r.ghep:null,to=link&&(kind==='upgrade'?link.toId:link.otherId);
 if(!r||!ETCH.has(to)||!Number.isSafeInteger(kind==='upgrade'?link.bac:0)||!Number.isSafeInteger(kind==='upgrade'?link.ngoc:0)||!(kind==='upgrade'||Number.isSafeInteger(link.count)&&link.count>0))return null;
 return {to,count:kind==='upgrade'?1:link.count,silver:kind==='upgrade'?link.bac:0,ngoc:kind==='upgrade'?link.ngoc:0};
}
function etchChange(id,kind){const q=etchQuote(id,kind),s=state(),bag=game.nlItemsV1?.stacks;
 if(battle||!q||etchCount(id)<q.count||game.silver<q.silver||(bag?.[MOBILE_NGOC]||0)<q.ngoc||!payment({silver:q.silver}))return false;
 if(q.ngoc){bag[MOBILE_NGOC]-=q.ngoc;if(!bag[MOBILE_NGOC])delete bag[MOBILE_NGOC];}
 etchTake(id,q.count);s.etchStacks[q.to]=etchCount(q.to)+1;save();render();return true;}
function etchEquip(hero,id){const s=state(),r=ETCH.get(id);if(battle||!owned(hero)||!r||!etchCount(id))return false;
 const slots=s.etchAssigned[hero]||(s.etchAssigned[hero]={}),old=slots[r.attr];if(old===id)return false;
 etchTake(id,1);if(ETCH.has(old))s.etchStacks[old]=etchCount(old)+1;slots[r.attr]=id;save();render();return true;}
function etchRemove(hero,attr){const s=state(),slots=s.etchAssigned[hero],id=slots?.[attr];if(battle||!owned(hero)||!ETCH.has(id))return false;delete slots[attr];s.etchStacks[id]=etchCount(id)+1;save();render();return true;}
function trainingModifiers(id){
 const s=state(),b=BOOKS.get(s.bookAssigned[id]),g=b?bookGrade(String(b.key)):0,h=HORSES.get(s.horseAssigned[id]),t=h&&horseGate(String(h.key),0)?h.tiers[horseTier(String(h.key))]:null;
 const out={flat:{},pct:{},hp:0,lead:0,war:0,intellect:0,crit:0,dodge:0,book:null,resist:{}};
 const labels={'Vật Công':'atk','Pháp Công':'catk','Mưu Công':'matk','Vật Phòng':'def','Pháp Phòng':'tdef','Mưu Phòng':'mdef'};
 const add=(bag,k,v)=>bag[k]=(bag[k]||0)+v;
 if(b&&g){const row=b.statGrowth.find(x=>x.grade===g);if(row){
  for(let i=0;i<b.statLabels.length;i++){const n=row.vals[i],label=b.statLabels[i];
   if(label==='Tất cả công')for(const k of ['atk','catk','matk'])add(out.flat,k,n*.001);
   else if(label==='Tất cả phòng')for(const k of ['def','tdef','mdef'])add(out.flat,k,n*.001);
   else if(label==='Lính')out.hp+=n*.001*.82;
   else if(label.startsWith('Toàn thể kháng '))out.resist[label.replace('Toàn thể kháng ','').replace(' (%)','')]=n/100;
  }out.book={id:String(b.key),name:b.name,grade:g,desc:b.ranks[g-1]};}}
 if(t){for(const x of t.stats){const k=labels[x.label];if(k){add(out.flat,k,x.base*.001);add(out.pct,k,x.pct/100);}}
 for(const x of t.special||[]){const k=labels[x.label];if(k)add(x.pct?out.pct:out.flat,k,x.pct?x.value/100:x.value*.001);
 else if(x.label==='C.Huy')out.lead+=x.value;else if(x.label==='Võ Lực')out.war+=x.value;else if(x.label==='Trí')out.intellect+=x.value;else if(x.label==='Tỷ lệ bạo kích')out.crit+=x.value/100;else if(x.label==='Phần trăm Né')out.dodge+=x.value/100;}}
 for(const etchId of Object.values(s.etchAssigned[id]||{})){const e=ETCH.get(etchId);if(!e)continue;
 if(e.attr===1)for(const k of ['atk','catk','matk'])add(out.flat,k,e.value*.001);
 else if(e.attr===2)for(const k of ['def','tdef','mdef'])add(out.flat,k,e.value*.001);
 else if(e.attr===3)out.hp+=e.value*.001*.82;}
 return out;
}
function trainingCombat(u,m){if(!m)return u;
 for(const k of ['atk','catk','matk','def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]=(u[k]+(m.flat[k]||0))*(1+(m.pct[k]||0));
 u.hp+=m.hp;u.maxHp+=m.hp;u.crit=Math.min(.95,(u.crit||0)+m.crit);u.dodge=Math.min(.95,(u.dodge||0)+m.dodge);u.nlMobileTraining=m;return u;
}
const MOBILE_TECH=NL_CONTENT_C.mobileAdvancedTech?.tech||[];
const MOBILE_TECH_BY_ID=new Map(MOBILE_TECH.map(t=>[String(t.key),t]));
function mobileTechLevel(id){const t=MOBILE_TECH_BY_ID.get(String(id));return t?clamp(nat(state().mobileTechLevels[id]),0,t.effect.length):0;}
function mobileTechValue(id){const t=MOBILE_TECH_BY_ID.get(String(id)),lv=mobileTechLevel(id);return lv?t.effect[lv-1]:0;}
function mobileTechQuote(id,to){
 const t=MOBILE_TECH_BY_ID.get(String(id)),from=mobileTechLevel(id);
 if(!t||!Number.isInteger(to)||to<=from||to>t.effect.length)return null;
 return {from,to,point:t.pointCost.slice(from,to).reduce((a,b)=>a+b,0),tripod:t.tripodCost.slice(from,to).reduce((a,b)=>a+b,0)};
}
function mobileTechUpgrade(id,to){
 const t=MOBILE_TECH_BY_ID.get(String(id)),q=mobileTechQuote(id,to),s=state();
 if(battle||!t||!q||s.mobileCommanderLevel<t.unlockLevel||s.mobileTechPoints<q.point||s.mobileTechTripods<q.tripod)return false;
 s.mobileTechPoints-=q.point;s.mobileTechTripods-=q.tripod;s.mobileTechLevels[id]=to;save();render();return true;
}
function mobileTechCombat(u){
 if(!u||u.team!=='p')return u;
 const atk=mobileTechValue('10')/100,def=mobileTechValue('11')/100,hp=mobileTechValue('8')*.001*.82;
 for(const k of ['atk','catk','matk'])if(Number.isFinite(u[k]))u[k]*=1+atk;
 for(const k of ['def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]*=1+def;
 if(Number.isFinite(u.hp)&&Number.isFinite(u.maxHp)){u.hp+=hp;u.maxHp+=hp;}
 u.nlMobileTech={damage:mobileTechValue('13')/100,protect:mobileTechValue('7')/100,dodge:mobileTechValue('14')/100,
    vs:{'Thục':mobileTechValue('1')/100,'Ngụy':mobileTechValue('2')/100,'Ngô':mobileTechValue('3')/100,'Quần':mobileTechValue('9')/100},
    resist:{'Thục':mobileTechValue('4')/100,'Ngụy':mobileTechValue('5')/100,'Ngô':mobileTechValue('6')/100,'Quần':mobileTechValue('12')/100}};
 if(Number.isFinite(u.dodge))u.dodge=Math.min(.95,u.dodge+u.nlMobileTech.dodge);
 return u;
}
function mobileTechDamage(a,t){
 const af=a?.nlMobileHero?.faction,tf=t?.nlMobileHero?.faction;
 const out=(a?.nlMobileTech?.damage||0)+(a?.nlMobileTech?.vs?.[tf]||0);
 const resist=(t?.nlMobileTech?.protect||0)+(t?.nlMobileTech?.resist?.[af]||0);
 return (1+out)*Math.max(0,1-resist);
}
function mobileHeroRecord(id){const key=MOBILE_HERO_SOURCE?.runtimeAliases?.[id];return key?MOBILE_HERO_SOURCE.details[key]||null:null;}
// B03/B05/B08: source rank list remains authoritative. A voucher floor is
// permanent; a stale saved rank cannot undo a legitimate grant. Read only.
function mobileHeroEffectiveRank(ranks,requested,grantFloor){
 const available=ranks.filter(r=>Number.isInteger(r.q)).slice().sort((a,b)=>a.q-b.q);
 if(!available.length)return null;
 const floor=Number.isInteger(grantFloor)?(available.filter(r=>r.q<=grantFloor).at(-1)||available[0]).q:available[0].q;
 const want=Math.max(floor,Number.isInteger(requested)?requested:available[0].q);
 return available.filter(r=>r.q<=want).at(-1)||available[0];
}
function mobileHeroQuality(id){
 const record=mobileHeroRecord(id);if(!record)return null;
 const ranks=(record.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite)).sort((a,b)=>a.q-b.q);
 if(!ranks.length)return null;
 const flags=game.heroDevelopment?.heroes?.[id]?.awakening,advanced=game.nlClassicAdvanced?.growth?.[id]?.awakened;
 const starting=Number.isInteger(HEROES[id]?.mobileStartingQuality)?HEROES[id].mobileStartingQuality:null;
 const migrated=flags?.gold?8:flags?.orange?7:advanced?6:starting??ranks[0].q;
 const s=state(),stored=s.mobileHeroRanks[id],requested=Number.isInteger(stored)?stored:migrated;
 const growth=mobileHeroEffectiveRank(ranks,requested,s.mobileHeroGrantFloors?.[id]);
 const stage=(record.stages||[]).filter(t=>Number.isInteger(t.q)&&t.q<=growth.q).sort((a,b)=>a.q-b.q).at(-1)||null;
 return {sourceId:record.id,name:record.name,faction:record.faction,growth,stage,requested,classification:'SOURCE_EXACT_GROWTH_WITH_LEGACY_QUALITY_MIGRATION'};
}
// Stage quantities are retained verbatim. The offline merchant is a simulated acquisition adapter.
function mobileHeroNext(id){
 const record=mobileHeroRecord(id),current=mobileHeroQuality(id);
 if(!record||!current)return null;
 const next=(record.growth||[]).filter(r=>Number.isInteger(r.q)&&r.q>current.growth.q&&[r.lead,r.war,r.int].every(Number.isFinite)).sort((a,b)=>a.q-b.q)[0];
 if(!next)return null;
 const stage=(record.stages||[]).find(t=>t.q===next.q),cost=stage?.cost;
 const material=Object.create(null);
 let exact=Array.isArray(cost)&&cost.length>0;
 for(const m of Array.isArray(cost)?cost:[]){
   if(!m||typeof m.name!=='string'||!m.name.trim()||m.name.length>160||['__proto__','prototype','constructor'].includes(m.name)||!Number.isSafeInteger(m.qty)||m.qty<1||!Number.isSafeInteger((material[m.name]||0)+m.qty)){exact=false;continue;}
   material[m.name]=(material[m.name]||0)+m.qty;
 }
 // Keep every valid observed cost; only an unpublished/incomplete cost table
 // receives an explicitly separate simulated material. It uses the same paid
 // merchant and receipt-backed reset, not a free upgrade or fictional Wiki row.
 if(!exact){
   const fallback='Ấn Giác Ngộ mô phỏng · bậc '+next.q;
   material[fallback]=Math.max(1,100*next.q*next.q);
 }
 const classification=exact?'SOURCE_EXACT_QUANTITIES':'SIMULATED_MISSING_AWAKENING_COST';
 return {from:current.growth.q,to:next.q,name:next.qn,stage,material,valid:true,classification,gate:({2:10,3:30,4:60,5:80,6:130,7:300,8:380})[next.q]??Math.min(440,Math.max(10,next.q*45))};
}
// The public item names and requirement names differ. These six scoped
// offline aliases are DERIVED/SIMULATED equivalences, not asserted VNG identities.
// Thiên Mai and Hoàng Trung Lý deliberately remain independent.
const AWAKENING_ALIASES=Object.freeze({'Ngọc':'Ngọc Bôi','Tuyết Liên':'Băng Tuyết Liên','Linh Chi':'Linh Chi Rừng','Hà Thủ Ô':'Hà Thủ Ô Trăm Năm','Bàn Đào':'Đào','Nhân Sâm Quả':'Quả Nhân Sâm'});
// SIMULATED earned supply pace: CI702 used 88 daily claims before all five reached Q3.
// Double early caps only (Q2/Q3/Q5); preserve exact source costs, win/city gates,
// one shared daily receipt, all higher rank caps and bundle provenance.
const AWAKENING_DAILY=Object.freeze({
 2:{wins:3,caps:{'Bánh Bao':600,'Thịt':300,'Rượu':60},boxes:['703']},
 3:{wins:3,caps:{'Bánh Bao':1200,'Thịt':600,'Rượu':150,'Trân Châu':1600,'Ngọc':700,'Kim Lô':240},boxes:['703','704']},
 5:{wins:6,caps:{'Hổ Phách':2000,'Lam Bảo Thạch':900,'Lang Nha Ngọc':240},boxes:['705']},
 6:{wins:6,caps:{'Tuyết Liên':1200,'Linh Chi':500,'Hà Thủ Ô':140},boxes:['706']},
 7:{wins:10,caps:{'Thanh Liên':1200,'Bàn Đào':300,'Nhân Sâm Quả':120},boxes:['858']},
 8:{wins:10,caps:{'Quỳnh Tương':1200,'Chu Quả':300,'Thiên Mai':120},boxes:['1147']}
});
function mobileHeroMaterialAvailable(name,wallet=state().mobileHeroMaterials){
 return nat(wallet[name])+(Object.hasOwn(AWAKENING_ALIASES,name)?nat(wallet[AWAKENING_ALIASES[name]]):0);
}
function mobileHeroSpendPlan(material,wallet=state().mobileHeroMaterials){
 const left={...wallet},spent=Object.create(null);
 for(const [name,qty] of Object.entries(material||{})){
  let need=qty;
  for(const key of [name,AWAKENING_ALIASES[name]].filter(Boolean)){
   const take=Math.min(need,nat(left[key]));
   if(take){spent[key]=(spent[key]||0)+take;left[key]=nat(left[key])-take;need-=take;}
  }
  if(need)return null;
 }
 return spent;
}
function mobileHeroSupplyPlan(id){
 const q=mobileHeroNext(id),d=trainingDaily();if(!q?.valid||!owned(id))return null;
 const s=state(),policy=AWAKENING_DAILY[q.to]||{wins:q.to>=7?10:q.to>=5?6:3,caps:{},boxes:[]};
 const target=Object.create(null);
 for(const [name,n] of Object.entries(q.material)){
  // Only incomplete-source simulated seals use a proportional cap.
  const cap=policy.caps[name]||Math.max(1,Math.ceil(n/(q.to===5?7:14)));
  const quantity=Math.min(Math.max(0,n-mobileHeroMaterialAvailable(name,s.mobileHeroMaterials)),cap);
  if(quantity>0)target[name]=quantity;
 }
 const left={...target},boxes=[];
 for(const sourceId of policy.boxes){
  const boxId='mobile-vng-item-'+sourceId;
  const effect=typeof nlItemConsumableApi!=='undefined'?nlItemConsumableApi.inspect(boxId).effect:null;
  if(effect?.kind!=='OPEN_SOURCE_BUNDLE'||!effect.outputs?.length||!effect.outputs.every(x=>x.wallet==='awakening'&&Number.isSafeInteger(x.qty)&&x.qty>0))continue;
  const rows=effect.outputs.map(x=>({name:x.name,key:Object.hasOwn(q.material,x.name)?x.name:Object.keys(AWAKENING_ALIASES).find(k=>AWAKENING_ALIASES[k]===x.name&&Object.hasOwn(q.material,k)),qty:x.qty}));
  // The gold box's third ingredient is not a proven alias. Keep it separate,
  // and award the actual required Thiên Mai through the capped supplement.
  if(rows.some(x=>!x.key&&!(sourceId==='1147'&&x.name==='Hoàng Trung Lý')))continue;
  const matched=rows.filter(x=>x.key);if(!matched.length)continue;
  const quantity=Math.min(sourceId==='1147'?1:20,...matched.map(x=>Math.floor((left[x.key]||0)/x.qty)));
  if(quantity<1)continue;
  boxes.push({id:boxId,quantity});for(const x of matched)left[x.key]-=quantity*x.qty;
 }
 const direct=Object.entries(left).filter(([,qty])=>qty>0).map(([name,qty])=>({name,qty}));
 const claimed=!!d.awakeningSupply,ready=!battle&&s.mobileCommanderLevel>=q.gate&&d.wins>=policy.wins&&!claimed&&Object.keys(target).length>0;
 return {heroId:id,stage:q.to,gate:q.gate,day:d.day,wins:d.wins,requiredWins:policy.wins,claimed,ready,boxes,direct,preview:target,classification:'SIMULATED_EARNED_DAILY_SUPPLY'};
}
function mobileHeroClaimSupply(id){
 const plan=mobileHeroSupplyPlan(id);if(!plan?.ready||typeof nlItemConsumableApi==='undefined')return false;
 nlItemHydrate();const result=nlItemConsumableApi.grantAwakeningSupply(game,plan,'nl-awakening:'+plan.day);
 return nlItemApply(result);
}
// Retain compatibility entry points, but no instant conversion of Bạc into
// source awakening materials. Old holdings and refunds remain legal.
function mobileHeroMaterialQuote(){return null;}
function mobileHeroBuyMaterial(){return false;}
function mobileHeroCanAwaken(id){
 const q=mobileHeroNext(id),s=state();
 return !!(!battle&&owned(id)&&q?.valid&&s.mobileCommanderLevel>=q.gate&&mobileHeroSpendPlan(q.material,s.mobileHeroMaterials));
}
function mobileHeroAwaken(id){
 if(!mobileHeroCanAwaken(id))return false;
 const q=mobileHeroNext(id),s=state(),spent=mobileHeroSpendPlan(q.material,s.mobileHeroMaterials);
 if(!spent)return false;
 if(!obj(s.mobileHeroGrantFloors))s.mobileHeroGrantFloors={};
 if(!s.mobileHeroRankReceipts[id+':'+q.from])s.mobileHeroGrantFloors[id]=Math.max(nat(s.mobileHeroGrantFloors[id]),q.from);
 for(const [n,v] of Object.entries(spent))s.mobileHeroMaterials[n]-=v;
 s.mobileHeroRanks[id]=q.to;
 // Preserve the actual debited wallet keys so reset never changes aliases.
 s.mobileHeroRankReceipts[id+':'+q.to]={sourceId:mobileHeroRecord(id).id,from:q.from,to:q.to,materials:spent,classification:q.classification};
 save();render();return true;
}
function mobileHeroResetQuote(id,kind){
 if(!owned(id)||id==='mobile-quy-tu'||!['normal','super'].includes(kind))return null;
 const rec=mobileHeroRecord(id),quality=mobileHeroQuality(id),st=state();if(!rec||!quality)return null;
 // Standard source token requires red or higher. Do not guess numeric quality index.
 if(kind==='normal'&&!/(đỏ|tím|cam|vàng|ám kim|thần|huyền)/iu.test(String(quality.growth.qn||'')))return null;
 const from=quality.growth.q,base=Math.max(Math.min(...rec.growth.filter(g=>Number.isInteger(g.q)).map(g=>g.q)),nat(st.mobileHeroGrantFloors?.[id]));
 if(st.mobileHeroRanks[id]!==from||from<=base)return null;
 let rank=from;const refund={},keys=[];
 while(rank>base){const key=id+':'+rank,r=st.mobileHeroRankReceipts[key];if(!r||String(r.sourceId)!==String(rec.id)||r.to!==rank||!Number.isInteger(r.from)||r.from>=rank||r.from<base||!['SOURCE_EXACT_QUANTITIES','SIMULATED_MISSING_AWAKENING_COST'].includes(r.classification))return null;
  for(const [name,qty] of Object.entries(r.materials||{})){if(!Number.isSafeInteger(qty)||qty<=0)return null;refund[name]=(refund[name]||0)+qty;}keys.push(key);rank=r.from;}
 const itemId='mobile-vng-item-'+(kind==='super'?'1235':'842');
 return {from,to:base,sourceId:String(rec.id),itemId,owned:nat(game.nlItemsV1?.stacks?.[itemId]),refund,steps:keys.length};
}
function mobileHeroReset(id,kind){
 const q=mobileHeroResetQuote(id,kind);if(battle||!q||!q.owned)return false;
 const nonce=nlItemHydrate().actionNonce+1;
 return nlItemApply(nlItemConsumableApi.resetMobileQuality(game,q.itemId,'nli:ui:'+nonce,id,q.sourceId,q.from,q.to),{actionNonce:nonce});
}
// B10/C02: source exact restrictions take precedence; missing/partial source
// uses a bounded role adapter, never universal access. Retain the current
// legacy-owned troop line when source eligibility is incomplete.
function mobileHeroTypePolicy(units,baseRole,assignedType){
 const mapping={'步兵':1,'枪兵':2,'槍兵':2,'骑兵':3,'騎兵':3,'弓兵':4,'文官':5,'官文':5};
 const roleTypes={infantry:1,spear:2,cavalry:3,archer:4,strategist:5,support:5,drum:5,dancer:5};
 const rows=Array.isArray(units)?units:[],mapped=rows.map(x=>mapping[x]).filter(Boolean);
 if(mapped.length&&mapped.length===rows.length)return {types:new Set(mapped),classification:'SOURCE_EXACT'};
 const types=new Set(mapped);
 if(Object.hasOwn(roleTypes,baseRole))types.add(roleTypes[baseRole]);
 if(Number.isInteger(assignedType)&&assignedType>=1&&assignedType<=5)types.add(assignedType);
 return {types,classification:'PROJECT_SIMULATED_ROLE_FALLBACK'};
}
function mobileHeroAllowedTypes(id){
 const profile=HEROES[id],record=mobileHeroRecord(id);
 const verifiedPair=NL_CONTENT_C.mobileTroopFamilies?.byHero?.[id]?.types;
 if(Array.isArray(verifiedPair)&&verifiedPair.length===2&&new Set(verifiedPair).size===2)return new Set(verifiedPair);
 const assigned=game.nlContentC?.mobileTroopAssigned?.[id];
 const current=assigned?MOBILE_TROOP_SELECTABLE.get(assigned):null;
 const policy=mobileHeroTypePolicy(record?.units,profile?.type,current?.type);
 // Explicitly preserve the previously earned native Lưu Bị / Thuẫn Binh
 // route (qa/nl_hero_production_browser.py). This is project compatibility,
 // not a claim of a source-published troop restriction.
 if(policy.classification==='PROJECT_SIMULATED_ROLE_FALLBACK'&&id==='liu')policy.types.add(1);
 return policy.types;
}
function mobileHeroTroopAllowed(id,type){return mobileHeroAllowedTypes(id).has(type);}

const MOBILE_BUFFS=NL_CONTENT_C.mobileBuffCatalog;
const MOBILE_ITEM_SOURCE=NL_ITEM_CATALOGUE.mobileSource;
const MOBILE_DAMAGE_ONE_STATUS='mobile-damage-one';
if(MOBILE_BUFFS?.sourceEdition!=='CURRENT_VNG_MOBILE_WIKI_VIETNAMESE'||Object.keys(MOBILE_BUFFS.records||{}).length!==320)throw Error('MOBILE_BUFF_SOURCE_COVERAGE_MISMATCH');
NL_GAME_DATA.statusEffects.effects[MOBILE_DAMAGE_ONE_STATUS]={duration:1,polarity:'beneficial',
 dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
 provenance:{classification:'DERIVED_FROM_SOURCE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI_VIETNAMESE',sourceEffectId:'3'}};
const MOBILE_CONTROL_STATUS='mobile-source-control',MOBILE_SLEEP_STATUS='mobile-source-sleep',
 MOBILE_P2_BASE_CRIT_DAMAGE_MULTIPLIER=1.42,
 MOBILE_MORALE_LOCK_STATUS='mobile-source-morale-lock',MOBILE_INCOMING_STATUS='mobile-source-incoming',
 MOBILE_ATTACK_UP_STATUS='mobile-source-attack-up',MOBILE_ATTACK_STACK_STATUS='mobile-source-attack-stack-up',
 MOBILE_SOURCE_MAGIC_ATTACK_STACK='mobile-source-magic-attack-stack',
 MOBILE_CRIT_UP_STATUS='mobile-source-crit-up',MOBILE_SOURCE_CRIT_DAMAGE='mobile-source-crit-damage',MOBILE_SOURCE_DI_KE='mobile-source-di-ke',MOBILE_DEFENSE_DOWN_STATUS='mobile-source-defense-down',
 MOBILE_PHYSICAL_ATTACK_UP_STATUS='mobile-source-physical-attack-up',MOBILE_MAGIC_ATTACK_UP_STATUS='mobile-source-magic-attack-up',
 MOBILE_TACTIC_ATTACK_UP_STATUS='mobile-source-tactic-attack-up',MOBILE_PHYSICAL_ATTACK_DOWN_STATUS='mobile-source-physical-attack-down',
 MOBILE_MAGIC_ATTACK_DOWN_STATUS='mobile-source-magic-attack-down',MOBILE_TACTIC_ATTACK_DOWN_STATUS='mobile-source-tactic-attack-down',
 MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS='mobile-source-all-defense-up',MOBILE_SOURCE_LAST_STAND_DEFENSE_STATUS='mobile-source-last-stand-defense',
 MOBILE_SOURCE_MORALE_IMMUNITY='mobile-source-morale-immunity',MOBILE_SOURCE_HEAL_RECEIVED_UP='mobile-source-heal-received-up',
 MOBILE_SOURCE_SILENCE_STATUS='mobile-source-skill-silence',
 MOBILE_SOURCE_STUN_STATUS='mobile-source-stun',
 MOBILE_SOURCE_HEAL_REACTIVE_STATUS='mobile-source-heal-reactive',
 MOBILE_SOURCE_THI_HUYET_STATUS='mobile-source-thi-huyet',MOBILE_SOURCE_FURY_STATUS='mobile-source-fury',MOBILE_SOURCE_LIEN_CHIEN_STATUS='mobile-source-lien-chien',
 MOBILE_SOURCE_BOUNTY_MARK='mobile-source-bounty-mark',MOBILE_SOURCE_INSIGHT='mobile-source-insight',
 MOBILE_SOURCE_CONFUSION='mobile-source-confusion',
 MOBILE_SOURCE_MAX_HP_SHIELD='mobile-source-max-hp-shield',
 MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY='mobile-source-progressive-vulnerability',
 MOBILE_SOURCE_FORTUNE='mobile-source-fortune',
 MOBILE_SOURCE_HEAVENLY_FIRE='mobile-source-heavenly-fire',
 MOBILE_SOURCE_FIRE_GOD='mobile-source-fire-god',
 MOBILE_SOURCE_POISON_TRANSMISSION='mobile-source-poison-transmission',
 MOBILE_SOURCE_OCTAGRAM='mobile-source-octagram-redirect',
 MOBILE_SOURCE_REVIVAL='mobile-source-revival',
MOBILE_SOURCE_TURN_MORALE='mobile-source-turn-morale',
 MOBILE_SOURCE_NGHIA_TUYET='mobile-source-nghia-tuyet',
 MOBILE_SOURCE_MAX_TROOPS_REDUCTION='mobile-source-max-troops-reduction',
 MOBILE_SOURCE_TAN_VO='mobile-source-tan-vo',
 MOBILE_SOURCE_BAI_REN_STATUS='mobile-source-bai-ren',
 MOBILE_DRAGON_ATTACK_STATUS='mobile-source-dragon-attack-up',MOBILE_ALL_DEFENSE_DOWN_STATUS='mobile-source-all-defense-down',
 MOBILE_MAGIC_DEFENSE_DOWN_STATUS='mobile-source-magic-defense-down',MOBILE_TACTIC_DEFENSE_DOWN_STATUS='mobile-source-tactic-defense-down',
 MOBILE_PURIFICATION_STATUS='mobile-source-purification',
 MOBILE_HEAL_REDUCTION_STATUS='mobile-source-heal-reduction',MOBILE_LIFESTEAL_STATUS='mobile-source-lifesteal',MOBILE_ONE_HIT_SHIELD_STATUS='mobile-source-one-hit-shield',
 MOBILE_ATTACK_DOWN_STATUS='mobile-source-attack-down',
 MOBILE_NO_BUFFS_STATUS='mobile-source-no-buffs',MOBILE_BOOK_GUARD_STATUS='mobile-book-guard',MOBILE_BOOK_SHIELD_STATUS='mobile-book-shield',
 MOBILE_BOOK_BREAK='mobile-book-break',MOBILE_BOOK_BREAK2='mobile-book-break2',MOBILE_BOOK_SILENCE='mobile-book-silence',MOBILE_BOOK_ATTR='mobile-book-attr',MOBILE_BOOK_SPRING='mobile-book-spring',MOBILE_BOOK_MOON='mobile-book-moon',MOBILE_BOOK_IMMUNE='mobile-book-immune',MOBILE_BOOK_VITAL='mobile-book-vital',MOBILE_BOOK_MORALE_GUARD='mobile-book-morale-guard',MOBILE_SOURCE_NO_HEAL='mobile-source-no-heal',MOBILE_SOURCE_IMMUNITY='mobile-source-immunity',MOBILE_SOURCE_HALF_MORALE='mobile-source-half-morale',MOBILE_SOURCE_DEBUFF_IMMUNE='mobile-source-debuff-immune',MOBILE_SOURCE_COUNTER_UP='mobile-source-counter-up',MOBILE_SOURCE_DESERTION='mobile-source-desertion',MOBILE_SOURCE_MORALE_DOT='mobile-source-morale-dot',MOBILE_SOURCE_REGEN='mobile-source-regen',MOBILE_SOURCE_FREEZE='mobile-source-freeze',MOBILE_SOURCE_RAGE='mobile-source-rage',MOBILE_SOURCE_RESIST='mobile-source-resist',MOBILE_SOURCE_FRENZY='mobile-source-frenzy',MOBILE_SOURCE_POISON='mobile-source-poison',MOBILE_SOURCE_BURN='mobile-source-burn';
for(const [kind,spec] of Object.entries({
 [MOBILE_SOURCE_POISON]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_BURN]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_RESIST]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_FRENZY]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_FREEZE]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'owner-action',removeAfterOwnAction:true,skipActionChance:1},
 [MOBILE_SOURCE_RAGE]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_DESERTION]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_MORALE_DOT]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_REGEN]:{"duration":1,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_NO_HEAL]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_IMMUNITY]:{"duration":1,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_HALF_MORALE]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_DEBUFF_IMMUNE]:{"duration":1,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_SOURCE_COUNTER_UP]:{"duration":1,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_BREAK]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_BREAK2]:{"duration":1,"polarity":"harmful","dispelPolicy":"undispellable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_SILENCE]:{"duration":1,"polarity":"harmful","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_ATTR]:{"duration":2,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_SPRING]:{"duration":99,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_MOON]:{"duration":2,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_IMMUNE]:{"duration":1,"polarity":"beneficial","dispelPolicy":"undispellable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_VITAL]:{"duration":3,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_MORALE_GUARD]:{"duration":3,"polarity":"beneficial","dispelPolicy":"removable","stackingPolicy":"replace-duration","expirePhase":"round-end","removeAfterOwnAction":false},
 [MOBILE_BOOK_SHIELD_STATUS]:{duration:2,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_BOOK_GUARD_STATUS]:{duration:3,polarity:'beneficial',dispelPolicy:'undispellable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_CONTROL_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'owner-action',removeAfterOwnAction:true,skipActionChance:1},
 [MOBILE_SOURCE_STUN_STATUS]:{name:'Tê Liệt',duration:3,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,skipActionChance:1,
  provenance:{classification:'SOURCE_EXACT_STUN_CONTROL_AND_DURATION',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'86'}},
 [MOBILE_SOURCE_HEAL_REACTIVE_STATUS]:{name:'Huyết Cúc',duration:2,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_TRIGGER_WITH_SIMULATED_DAMAGE_RATIO_AND_REFRESH_RULE',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'105'}},
 [MOBILE_SOURCE_THI_HUYET_STATUS]:{name:'Thị Huyết',duration:3,polarity:'beneficial',dispelPolicy:'undispellable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_APPLICATION_WITH_SOURCE_LOW_TROOP_THRESHOLDS',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'118'}},
 [MOBILE_SOURCE_FURY_STATUS]:{name:'Cuồng Bạo',duration:30,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_TRIGGER_AND_DURATION_WITH_SIMULATED_DAMAGE_MULTIPLIERS',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'119'}},
 [MOBILE_SOURCE_LIEN_CHIEN_STATUS]:{name:'Liên Chiến',duration:30,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_RELATIONSHIP_WITH_SIMULATED_UNMAPPED_EFFECT',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceRelationshipId:'nlew-rel-063'}},
 [MOBILE_SLEEP_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'owner-action',removeAfterOwnAction:true,skipActionChance:1,wakeOnDamage:true},
 [MOBILE_MORALE_LOCK_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,moraleGainMultiplier:0},
 [MOBILE_INCOMING_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_ATTACK_UP_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_ATTACK_STACK_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'add-stack',stackLimit:99,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'DERIVED_FROM_SOURCE_WITH_SIMULATED_STACK_SCALING',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'49'}},
 [MOBILE_SOURCE_MAGIC_ATTACK_STACK]:{name:'Kiêu Binh 2',duration:4,polarity:'beneficial',dispelPolicy:'undispellable',stackingPolicy:'add-stack',stackLimit:10,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_TACTIC_ATTACK_INCREASE_WITH_SIMULATED_STACK_CAP',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'160',sourceStackRule:'stackable',sourcePerStackPercent:10,engineSafetyStackCap:10}},
 [MOBILE_CRIT_UP_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'5'}},
 [MOBILE_SOURCE_CRIT_DAMAGE]:{duration:3,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_TARGET_WITH_DERIVED_P2_BASELINE',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'127',behavior:'sets critical damage to the published source target; conversion uses the simulated P2 base critical multiplier'}},
 [MOBILE_SOURCE_DI_KE]:{duration:30,polarity:'beneficial',dispelPolicy:'undispellable',stackingPolicy:'add-stack',stackLimit:99,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_DEATH_AND_STACK_TRIGGER_WITH_SIMULATED_DAMAGE_COEFFICIENT',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'121'}},
 [MOBILE_PHYSICAL_ATTACK_UP_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_MAGIC_ATTACK_UP_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_TACTIC_ATTACK_UP_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS]:{name:'Kiên Thủ',duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'add-stack',stackLimit:99,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'50',sourceStackRule:'add-stack',sourcePerStackDefensePct:6,engineSafetyStackCap:99}},
 [MOBILE_SOURCE_LAST_STAND_DEFENSE_STATUS]:{name:'Tử Thủ',duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MECHANIC_WITH_SIMULATED_SCALING',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'58',formula:'linear defense bonus by missing troop ratio; maximum +30% at zero troops'}},
 [MOBILE_SOURCE_MORALE_IMMUNITY]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'33',behavior:'negative morale changes blocked'}},
 [MOBILE_SOURCE_HEAL_RECEIVED_UP]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_PERCENT_WITH_DERIVED_HEAL_RECEIVED_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'74'}},
 [MOBILE_SOURCE_SILENCE_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'184',behavior:'blocks skill actions while active'}},
 [MOBILE_SOURCE_BOUNTY_MARK]:{duration:2,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MECHANIC_WITH_SOURCE_EXACT_DURATION_AND_TARGET_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'54',behavior:'marks target for effect 55; effect 54 alone does not change damage'}},
 [MOBILE_SOURCE_INSIGHT]:{duration:2,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MECHANIC_WITH_SIMULATED_DAMAGE_INTERPRETATION',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'55',behavior:'modifies damage against effect-54 targets; raw magnitude and duration remain attached'}},
 [MOBILE_SOURCE_CONFUSION]:{duration:2,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MECHANIC_WITH_SIMULATED_NORMAL_ATTACK_REDIRECT',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'51',behavior:'forces a normal attack against a random living ally while preserving stored morale'}},
 [MOBILE_SOURCE_MAX_HP_SHIELD]:{duration:3,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MAX_HP_RATIO_WITH_NATIVE_DAMAGE_ABSORPTION',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'108',behavior:'absorbs damage from a shield pool derived from maximum HP'}},
 [MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY]:{duration:30,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_TARGET_TURN_RAMP',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'29',behavior:'increases incoming damage by source magnitude per affected target action, capped at five stacks'}},
 [MOBILE_SOURCE_FORTUNE]:{duration:2,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MAX_DAMAGE_MULTIPLIER_WITH_SIMULATED_UNIFORM_INTEGER_PICK',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'65',behavior:'each action draws one integer damage multiplier from 1 through the source maximum'}},
 [MOBILE_SOURCE_HEAVENLY_FIRE]:{duration:2,polarity:'harmful',dispelPolicy:'unremovable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_UNREMOVABLE_SPREADING_BURN_WITH_SIMULATED_TICK_AND_SPREAD',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'68',behavior:'burns current HP each affected action and may spread using a simulated chance'}},
 [MOBILE_SOURCE_FIRE_GOD]:{duration:4,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_BURN_HIT_TRIGGER_WITH_SIMULATED_EXTRA_DAMAGE_MULTIPLIER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'124',behavior:'on hit against a target carrying ID 22 Thiêu Đốt or ID 68 Thiên Hỏa, grants the source morale from its effect detail; ID 124 also grants a simulated 20% direct damage bonus against burning targets; ID 213 is morale-only'}},
 [MOBILE_SOURCE_POISON_TRANSMISSION]:{duration:2,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_TRANSFER_SIDE_MAGNITUDE_AND_DURATION',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'34',behavior:'on damage, applies Trúng Độc to living units on the affected unit’s side; side reference, tick magnitude and transferred duration are simulated'}},
 [MOBILE_SOURCE_OCTAGRAM]:{duration:2,polarity:'beneficial',dispelPolicy:'unknown',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ONE_HIT_REDIRECT_WITH_SOURCE_MAGNITUDE_AND_DISPEL_UNRESOLVED',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'123',behavior:'blocks one incoming hit and redirects its damage to a random enemy'}},
 [MOBILE_SOURCE_REVIVAL]:{duration:2,polarity:'beneficial',dispelPolicy:'unknown',stackingPolicy:'add-stack',stackLimit:99,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_STACK_CONSUMED_ON_DAMAGE_WITH_SIMULATED_FLAT_HEAL',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'152',behavior:'consumes one stack after damage and restores troop; healing amount interpretation and stack cap are simulated'}},
 [MOBILE_SOURCE_TURN_MORALE]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_MORALE_PER_TURN_WITH_SIMULATED_POINT_UNIT',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'171'}},
 [MOBILE_SOURCE_NGHIA_TUYET]:{name:'Nghĩa Tuyệt',duration:31,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_MORALE_COUNTER_AND_ATTACK_SCALING',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'99',behavior:'on each direct received hit, restores morale, performs one non-recursive physical counter, and gains a capped physical attack layer; source magnitudes and safety cap are simulated'}},
 [MOBILE_SOURCE_MAX_TROOPS_REDUCTION]:{name:'Ma Ám',duration:3,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'add-stack',stackLimit:30,expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_STACKING_MAX_TROOPS_REDUCTION_WITH_SIMULATED_DETAIL_UNIT_AND_SAFETY_CAP',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'122',behavior:'each active layer reduces maximum troop capacity; the 3% layer interpretation and 30-layer/90% safety cap are simulated'}},
 ['mobile-source-taunt-296']:{name:'Khiêu Khích',duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_TARGET_RELATIONSHIP_WITH_SIMULATED_MISSING_MAGNITUDE',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'296',behavior:'reduces damage dealt to targets other than the applying unit; does not force target selection'}},
 [MOBILE_SOURCE_TAN_VO]:{name:'Tan Vỡ',duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_LOW_TROOP_CONTROL_VULNERABILITY_WITH_SIMULATED_CONTROL_CHANCE_RAMP',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'92',behavior:'low current troop ratio increases source confusion application chance; the linear chance bonus and HP proxy are simulated'}},
 [MOBILE_SOURCE_BAI_REN_STATUS]:{name:'Bạch Nhẫn',duration:5,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_NORMAL_AND_COUNTER_STACK_TRIGGER_WITH_SIMULATED_SKILL_DAMAGE_SCALING',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'120',behavior:'adds one layer after a normal attack or counter; layers raise skill damage; 10-layer cap and percent interpretation are simulated'}},
 [MOBILE_PHYSICAL_ATTACK_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_MAGIC_ATTACK_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_TACTIC_ATTACK_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_DRAGON_ATTACK_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'DERIVED_FROM_SOURCE_WITH_UNRESOLVED_BUFF_COUNT_SCALING',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'70'}},
 [MOBILE_DEFENSE_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'18'}},
 [MOBILE_MAGIC_DEFENSE_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'20'}},
 [MOBILE_TACTIC_DEFENSE_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'19'}},
 [MOBILE_ALL_DEFENSE_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'21'}},
 [MOBILE_PURIFICATION_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'46'}},
 [MOBILE_HEAL_REDUCTION_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'30'}},
 [MOBILE_LIFESTEAL_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'DERIVED_FROM_SOURCE',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'31'}},
 [MOBILE_ONE_HIT_SHIELD_STATUS]:{duration:1,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false,
  provenance:{classification:'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:'37'}},
 [MOBILE_ATTACK_DOWN_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'refresh-longer',expirePhase:'round-end',removeAfterOwnAction:false},
 [MOBILE_NO_BUFFS_STATUS]:{duration:1,polarity:'harmful',dispelPolicy:'unremovable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false}
}))NL_GAME_DATA.statusEffects.effects[kind]={...spec,provenance:{...(spec.provenance||{}),classification:spec.provenance?.classification||'SOURCE_EXACT_ADAPTER',sourceEdition:MOBILE_BUFFS.sourceEdition}};
const MOBILE_SOURCE_STATUS_RULES=Object.freeze({
 '1':{kind:MOBILE_SOURCE_POISON,mechanic:'periodic-poison'},
 '34':{kind:MOBILE_SOURCE_POISON_TRANSMISSION,mechanic:'poison-transmission'},
 '22':{kind:MOBILE_SOURCE_BURN,mechanic:'periodic-burn'},
 '43':{kind:'mobile-instant-cleanse',mechanic:'instant-cleanse'},
 '47':{kind:'mobile-instant-dispel',mechanic:'instant-dispel'},
 '2':{kind:MOBILE_CONTROL_STATUS,mechanic:'one-action-control'},
 '6':{kind:MOBILE_SOURCE_COUNTER_UP,mechanic:'counter-increase'},
 '8':{kind:MOBILE_SOURCE_DESERTION,mechanic:'periodic-desertion'},
 '35':{kind:MOBILE_SOURCE_RAGE,mechanic:'morale-on-damage'},
 '45':{kind:MOBILE_SOURCE_FRENZY,mechanic:'damage-per-harmful'},
 '52':{kind:MOBILE_SOURCE_RESIST,mechanic:'debuff-resistance'},
 '41':{kind:MOBILE_SOURCE_FREEZE,mechanic:'one-action-control'},
 '24':{kind:MOBILE_SOURCE_MORALE_DOT,mechanic:'periodic-morale-loss'},
 '25':{kind:MOBILE_SOURCE_REGEN,mechanic:'periodic-healing'},
 '17':{kind:MOBILE_SOURCE_NO_HEAL,mechanic:'no-healing-received'},
 '23':{kind:MOBILE_SOURCE_IMMUNITY,mechanic:'reject-all-new-status'},
 '32':{kind:MOBILE_SOURCE_HALF_MORALE,mechanic:'half-morale-gain'},
 '42':{kind:MOBILE_SOURCE_DEBUFF_IMMUNE,mechanic:'reject-new-harmful-status'},
 '3':{kind:MOBILE_DAMAGE_ONE_STATUS,mechanic:'damage-to-one'},
 '4':{kind:MOBILE_INCOMING_STATUS,mechanic:'damage-reduction'},
 '5':{kind:MOBILE_CRIT_UP_STATUS,mechanic:'critical-increase'},
 '7':{kind:MOBILE_MORALE_LOCK_STATUS,mechanic:'no-morale-gain'},
 '9':{kind:MOBILE_PHYSICAL_ATTACK_UP_STATUS,mechanic:'physical-attack-increase'},
 '10':{kind:MOBILE_TACTIC_ATTACK_UP_STATUS,mechanic:'tactic-attack-increase'},
 '11':{kind:MOBILE_MAGIC_ATTACK_UP_STATUS,mechanic:'magic-attack-increase'},
 '12':{kind:MOBILE_ATTACK_UP_STATUS,mechanic:'attack-increase'},
 '13':{kind:MOBILE_PHYSICAL_ATTACK_DOWN_STATUS,mechanic:'physical-attack-reduction'},
 '14':{kind:MOBILE_TACTIC_ATTACK_DOWN_STATUS,mechanic:'tactic-attack-reduction'},
 '15':{kind:MOBILE_MAGIC_ATTACK_DOWN_STATUS,mechanic:'magic-attack-reduction'},
 '18':{kind:MOBILE_DEFENSE_DOWN_STATUS,mechanic:'defense-reduction'},
 '19':{kind:MOBILE_TACTIC_DEFENSE_DOWN_STATUS,mechanic:'tactic-defense-reduction'},
 '20':{kind:MOBILE_MAGIC_DEFENSE_DOWN_STATUS,mechanic:'magic-defense-reduction'},
 '21':{kind:MOBILE_ALL_DEFENSE_DOWN_STATUS,mechanic:'all-defense-reduction'},
 '30':{kind:MOBILE_HEAL_REDUCTION_STATUS,mechanic:'healing-reduction'},
 '31':{kind:MOBILE_LIFESTEAL_STATUS,mechanic:'lifesteal'},
 '37':{kind:MOBILE_ONE_HIT_SHIELD_STATUS,mechanic:'one-hit-shield'},
 '46':{kind:MOBILE_PURIFICATION_STATUS,mechanic:'skill-damage-per-beneficial-buff'},
 '49':{kind:MOBILE_ATTACK_STACK_STATUS,mechanic:'stackable-attack-increase'},
 '50':{kind:MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS,mechanic:'all-defense-increase-stackable'},
 '58':{kind:MOBILE_SOURCE_LAST_STAND_DEFENSE_STATUS,mechanic:'low-troop-defense'},
 '33':{kind:MOBILE_SOURCE_MORALE_IMMUNITY,mechanic:'negative-morale-immunity'},
 '74':{kind:MOBILE_SOURCE_HEAL_RECEIVED_UP,mechanic:'healing-received-increase'},
 '184':{kind:MOBILE_SOURCE_SILENCE_STATUS,mechanic:'skill-silence'},
 '86':{kind:MOBILE_SOURCE_STUN_STATUS,mechanic:'one-action-control'},
 '105':{kind:MOBILE_SOURCE_HEAL_REACTIVE_STATUS,mechanic:'damage-on-healed'},
 '118':{kind:MOBILE_SOURCE_THI_HUYET_STATUS,mechanic:'low-troop-target-trigger'},
 '119':{kind:MOBILE_SOURCE_FURY_STATUS,mechanic:'damage-dealt-and-received-increase'},
 '54':{kind:MOBILE_SOURCE_BOUNTY_MARK,mechanic:'bounty-mark'},
 '55':{kind:MOBILE_SOURCE_INSIGHT,mechanic:'damage-to-bounty-target'},
 '51':{kind:MOBILE_SOURCE_CONFUSION,mechanic:'random-ally-attack'},
 '108':{kind:MOBILE_SOURCE_MAX_HP_SHIELD,mechanic:'max-hp-shield'},
 '29':{kind:MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY,mechanic:'progressive-vulnerability'},
 '65':{kind:MOBILE_SOURCE_FORTUNE,mechanic:'random-maximum-damage'},
 '68':{kind:MOBILE_SOURCE_HEAVENLY_FIRE,mechanic:'spreading-burn'},
 '124':{kind:MOBILE_SOURCE_FIRE_GOD,mechanic:'fire-god'},
 '213':{kind:MOBILE_SOURCE_FIRE_GOD,mechanic:'fire-god'},
 '127':{kind:MOBILE_SOURCE_CRIT_DAMAGE,mechanic:'critical-damage-target'},
 '121':{kind:MOBILE_SOURCE_DI_KE,mechanic:'death-stack'},
 '120':{kind:MOBILE_SOURCE_BAI_REN_STATUS,mechanic:'skill-damage-per-basic-or-counter-stack'},
 '88':{kind:'mobile-source-death-scaling',mechanic:'attack-defense-per-ally-withdrawal'},
 '143':{kind:'mobile-source-defense-per-buff',mechanic:'defense-per-beneficial-effect'},
 '192':{kind:'mobile-source-lure-morale',mechanic:'morale-on-normal-or-counter'},
 '193':{kind:'mobile-source-lure-morale',mechanic:'morale-on-normal-or-counter'},
 '99':{kind:MOBILE_SOURCE_NGHIA_TUYET,mechanic:'damage-triggered-counter'},
 '122':{kind:MOBILE_SOURCE_MAX_TROOPS_REDUCTION,mechanic:'stacking-max-troops-reduction'},
 '92':{kind:MOBILE_SOURCE_TAN_VO,mechanic:'low-troop-confusion-vulnerability'},
 '238':{kind:'mobile-source-attribute-increase',mechanic:'attribute-increase'},
 '279':{kind:'mobile-source-attribute-increase',mechanic:'attribute-increase'},
 '117':{kind:MOBILE_BOOK_BREAK,mechanic:'damage-and-healing-capped-to-one'},
 '123':{kind:MOBILE_SOURCE_OCTAGRAM,mechanic:'one-hit-random-redirect'},
 '152':{kind:MOBILE_SOURCE_REVIVAL,mechanic:'consume-stack-and-heal-on-damage'},
 '160':{kind:MOBILE_SOURCE_MAGIC_ATTACK_STACK,mechanic:'tactic-attack-increase-stackable'},
 '70':{kind:MOBILE_DRAGON_ATTACK_STATUS,mechanic:'dragon-attack-increase'},
 '16':{kind:MOBILE_ATTACK_DOWN_STATUS,mechanic:'attack-reduction'},
 '26':{kind:MOBILE_SLEEP_STATUS,mechanic:'sleep-wakes-on-damage'},
 '77':{kind:MOBILE_NO_BUFFS_STATUS,mechanic:'reject-new-beneficial-effects'},
 '296':{kind:'mobile-source-taunt-296',mechanic:'damage-reduction-to-non-taunter'}
});
// The public buff catalog and skill pages sometimes use different display
// names for the same source effect ID. Keep aliases ID-scoped.
const MOBILE_SOURCE_SKILL_TAG_ALIASES=Object.freeze({'6':['Phản'],'24':['Ám Vân'],'192':['Lôi Cổ 2'],'193':['Lôi Cổ 2']});
const MOBILE_DROP_BINDINGS=new Map((MOBILE_ITEM_SOURCE?.campaignDropBindings||[]).map(x=>[
 [String(x.mapId),String(x.npcId),String(x.sourceId),String(x.category||''),String(x.name||'')].join('|'),x.binding
]));
if(!MOBILE_TROOPS||Object.keys(MOBILE_TROOPS.units||{}).length!==408||Object.keys(MOBILE_TROOPS.baseRuntimeProfiles||{}).length!==5)throw Error('MOBILE_TROOP_SOURCE_COVERAGE_MISMATCH');
if(!MOBILE_ELITE||MOBILE_ELITE.forces?.length!==16||MOBILE_ELITE_APPEARANCES.size!==20||Object.keys(MOBILE_ELITE.levelStats||{}).length!==20)throw Error('MOBILE_ELITE_SOURCE_COVERAGE_MISMATCH');
const MOBILE_TROOP_ATTACK=Object.freeze({strengthAtk:'atk',leaderAtk:'catk',intellectAtk:'matk'});
const MOBILE_TROOP_DEFENSE=Object.freeze({strengthDef:'def',leaderDef:'tdef',intellectDef:'mdef'});
function mobileTroopSourceId(role){return MOBILE_TROOPS.baseRuntimeRoleMap?.[role]||null;}
function mobileTroopProfile(role){const id=mobileTroopSourceId(role),row=id?MOBILE_TROOPS.units[id]:null;return row?{...row,id,role}:null;}
// Source tier/name/coefficients are exact. Recruit gates and prices are offline simulations.
const MOBILE_TROOP_ROLES={1:'infantry',2:'spear',3:'cavalry',4:'archer',5:'strategist'};
const MOBILE_TROOP_BASE_IDS=new Set(Object.values(MOBILE_TROOPS.baseRuntimeRoleMap));
const MOBILE_TROOP_ROWS=Object.entries(MOBILE_TROOPS.units).map(([id,r])=>({id,...r}));
const MOBILE_TROOP_PLAYABLE=MOBILE_TROOP_ROWS.filter(r=>MOBILE_TROOP_ROLES[r.type]&&!r.npc&&!r.pbOnly&&(MOBILE_TROOP_BASE_IDS.has(r.id)||r.tier>0));
const MOBILE_TROOP_SELECTABLE=new Map(MOBILE_TROOP_PLAYABLE.map(r=>[r.id,r]));
function mobileTroopAssigned(id){return MOBILE_TROOP_SELECTABLE.get(state().mobileTroopAssigned[id])||null;}
// U1.4: one active lineage per owned hero. Preserve conflicting old selections
// as migration references; do not invent an equivalence between source IDs.
let armyLegacyMutation=false;
function archiveArmy(id,fields){
 const s=state(),old=s.mobileTroopLegacy[id]||{};
 s.mobileTroopLegacy[id]={...old,...fields};
}
function normalizeArmy(id){
 if(armyLegacyMutation||!owned(id))return;
 const s=state(),web=nlwB4State().assigned,branches=game.nlr03?.evolutions;
 const mobile=MOBILE_TROOP_SELECTABLE.get(s.mobileTroopAssigned[id]);
 if(mobile){
  if(web[id]||branches?.[id])archiveArmy(id,{web:web[id]||null,r03:branches?.[id]||null});
  delete web[id];if(branches)delete branches[id];
  game.troopModes[id]=MOBILE_TROOP_ROLES[mobile.type];
 }else if(nlwB4Active(id)&&branches?.[id]){
  archiveArmy(id,{r03:branches[id]});delete branches[id];
 }
 const info=mobileTroopSlotInfo(id);
 if(info)s.mobileTroopSlots[id]={types:info.types,slots:info.slots,activeType:info.activeType,classification:info.classification};
}
function armyProfile(id){
 normalizeArmy(id);
 const mobile=mobileTroopAssigned(id),web=nlwB4Active(id),branch=typeof nlr03BranchFor==='function'?nlr03BranchFor(id):null;
 if(mobile)return {owner:'mobile',id:mobile.id,name:mobile.name,tier:mobile.tier,description:mobile.desc||mobile.typeName,role:MOBILE_TROOP_ROLES[mobile.type],kind:'Binh chủng Mobile'};
 if(web)return {owner:'web',id:web.id,name:web.name,tier:web.tier,description:web.ability||web.role,role:web.ability==='drum'?'drum':web.ability==='dancer'?'dancer':web.family,kind:'Tương thích WEB'};
 if(branch)return {owner:'r03',id:branch.id,name:branch.name,tier:branch.tier||1,description:branch.description||'',role:game.troopModes?.[id]||HEROES[id]?.type,kind:'Tiến hóa di sản'};
 const role=game.troopModes?.[id]||HEROES[id]?.type||'infantry',source=MOBILE_TROOP_SELECTABLE.get(mobileTroopSourceId(role));
 return {owner:'base',id:source?.id||role,name:source?.name||({drum:'Cổ Vũ Sĩ',dancer:'Vũ Nữ',infantry:'Bộ binh',archer:'Cung binh',cavalry:'Kỵ binh',strategist:'Mưu sĩ'})[role]||role,tier:source?.tier||1,description:source?.desc||'',role,kind:'Binh chủng cơ sở'};
}
window.__NL_ARMY_PROFILE__=armyProfile;
if(window.__P2_ENABLE_QA__)window.__NL_ARMY_QA__=Object.freeze({profile:armyProfile,normalize:normalizeArmy});

// B03: two independently retained family slots. Only source-backed pairs may
// initialize a second base slot. No arbitrary exact-ID purchase or paid roll.
const MOBILE_TROOP_FAMILY_AUTHORITY=NL_CONTENT_C.mobileTroopFamilies||{byHero:{}};
function mobileTroopSlotInfo(id){
 const pair=MOBILE_TROOP_FAMILY_AUTHORITY.byHero?.[id],types=pair?.types;
 if(!owned(id)||!Array.isArray(types)||types.length!==2||new Set(types).size!==2||!types.every(t=>Object.hasOwn(MOBILE_TROOP_ROLES,t)))return null;
 const st=game.nlContentC||{},assigned=MOBILE_TROOP_SELECTABLE.get(st.mobileTroopAssigned?.[id]);
 // Never supersede an active classic/legacy army or a saved out-of-pair selection.
 if(!assigned&&(nlwB4State().assigned[id]||game.nlr03?.evolutions?.[id]))return null;
 const active=assigned||MOBILE_TROOP_SELECTABLE.get(mobileTroopSourceId(game.troopModes?.[id]||HEROES[id]?.type));
 if(!active||!types.includes(active.type))return null;
 const stored=st.mobileTroopSlots?.[id],slots={};
 for(const type of types){
  const previous=MOBILE_TROOP_SELECTABLE.get(stored?.slots?.[type]);
  const starter=MOBILE_TROOP_SELECTABLE.get(mobileTroopSourceId(MOBILE_TROOP_ROLES[type]));
  // Source initial family variant is the pinned tier-0 base, not an advanced grant.
  const unit=type===active.type?active:previous?.type===type?previous:starter?.type===type&&starter.tier===0?starter:null;
  if(unit)slots[type]=unit.id;
 }
 return {types:[...types],slots,activeType:active.type,activeId:active.id,classification:pair.classification};
}
function mobileTroopQuote(t,switching=false){
 return switching?{operation:'switch',currency:null,gold:0,classification:'SOURCE_DERIVED_FREE_SWITCH'}:
  {operation:'retrain',currency:'gold',gold:null,classification:'OWNER_APPROVED_OFFLINE_USE_FAMILY_ROLL'};
}
function mobileTroopChoice(id,tid,projection=null){
 const t=MOBILE_TROOP_SELECTABLE.get(String(tid));
 if(!t)return {id:String(tid),allowed:false,reasons:['Không phải binh chủng bộ chiến có thể chọn']};
 const info=mobileTroopSlotInfo(id),active=projection?projection.assigned?.[id]===t.id||info?.activeId===t.id:(info?.activeId||mobileTroopAssigned(id)?.id)===t.id;
 const switching=!!info&&info.activeType!==t.type&&info.slots[t.type]===t.id;
 const reasons=[];
 if(!owned(id))reasons.push('Chưa sở hữu võ tướng');
 if(battle)reasons.push('Đang chiến đấu');
 if(mobileTroopRollLedger()?.pending)reasons.push('Cần xử lý kết quả Trùng tu trước');
 if(active)reasons.push('Đang dùng');
 else if(!info)reasons.push('Chưa xác minh đủ hai dòng hoặc đang dùng quân di sản');
 else if(!info.types.includes(t.type))reasons.push('Tướng không tương thích dòng quân');
 else if(!switching)reasons.push('Hồ sơ tham khảo · Dùng nút Trùng tu để roll');
 return {id:t.id,name:t.name,tier:t.tier,type:t.type,quote:mobileTroopQuote(t,switching),active,allowed:switching&&reasons.length===0,reasons};
}
function mobileTroopCanSelect(id,tid){return mobileTroopChoice(id,tid).allowed;}
function mobileTroopChoose(id,tid){
 const choice=mobileTroopChoice(id,tid);if(!choice.allowed||choice.quote.operation!=='switch')return false;
 const t=MOBILE_TROOP_SELECTABLE.get(String(tid)),info=mobileTroopSlotInfo(id);
 if(!info||info.activeType===t.type||info.slots[t.type]!==t.id)return false;
 return mobileTroopRollPersist(st=>{
  const eliteId=st.mobileEliteAssigned[id],eliteRole=MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[eliteId];
  st.mobileTroopSlots[id]={types:info.types,slots:{...info.slots},activeType:t.type,classification:info.classification};
  st.mobileTroopAssigned[id]=t.id;game.troopModes[id]=MOBILE_TROOP_ROLES[t.type];
  if(eliteId&&eliteRole!==game.troopModes[id]){archiveArmy(id,{elite:eliteId});delete st.mobileEliteAssigned[id];}
  st.mobileTroopSwitchReceipts[id]={from:info.activeId,to:t.id,fromType:info.activeType,toType:t.type,gold:0};
 });
}
// === B03 OFFLINE TROOP RETRAINING BEGIN ===
// OWNER_APPROVED_OFFLINE: account-wide daily 5/10/15/20, no VIP,
// one slot per roll; equal odds among other eligible variants at selected unlocked tier.
const MOBILE_TROOP_ROLL_POLICY=Object.freeze({fees:Object.freeze([5,10,15,20]),classification:'OWNER_APPROVED_OFFLINE'});
function mobileTroopRollGate(tier){
 return {hall:tier>0?1:0,barracks:Math.min(4,1+tier),commander:[10,20,40,80,140,220,300,380][tier]||440};
}
function mobileTroopRollLedger(){
 const old=game.nlContentC?.mobileTroopRoll;
 const day=contentBudgetDay(old?.day,dayId());
 if(old&&(!Number.isSafeInteger(old.serial)||old.serial<0||!Number.isSafeInteger(old.count)||old.count<0))return null;
 return {day,count:old?.day===day?old.count:0,serial:old?.serial||0,pending:old?.pending||null,last:old?.last||null};
}
function mobileTroopRollQuote(id,type,tier){
 const info=mobileTroopSlotInfo(id),ledger=mobileTroopRollLedger(),reasons=[];
 const t=Number(type),k=Number(tier),old=info?.slots[t];
 if(!info||!info.types.includes(t)||!old)reasons.push('Chưa xác minh dòng binh chủng');
 if(battle)reasons.push('Đang chiến đấu');
 if(!ledger||ledger.serial>=Number.MAX_SAFE_INTEGER||ledger.count>=Number.MAX_SAFE_INTEGER)reasons.push('Dữ liệu Trùng tu không hợp lệ');
 if(ledger?.pending)reasons.push('Cần xử lý kết quả trước');
 const validTier=Number.isInteger(k)&&k>=1&&k<=7;
 const gate=validTier?mobileTroopRollGate(k):null;
 if(!gate)reasons.push('Bậc Trùng tu không hợp lệ');
 else{
  if(nat(game.nlCity?.levels?.nl_city_hall)<gate.hall)reasons.push('Thành Chính cấp '+gate.hall);
  if(nat(game.buildings?.barracks)<gate.barracks)reasons.push('Doanh Trại cấp '+gate.barracks);
  if(nat(game.nlContentC?.mobileCommanderLevel)<gate.commander)reasons.push('Chỉ huy cấp '+gate.commander);
 }
 const pool=info&&info.types.includes(t)&&validTier?MOBILE_TROOP_PLAYABLE.filter(u=>u.type===t&&u.tier===k&&u.id!==old).map(u=>u.id).sort():[];
 if(!pool.length)reasons.push('Không có biến thể khác hợp lệ');
 const fee=ledger?MOBILE_TROOP_ROLL_POLICY.fees[Math.min(ledger.count,3)]:null;
 if(fee===null||!Number.isSafeInteger(game.gold)||game.gold<fee)reasons.push('Thiếu Vàng');
 return {id,type:t,tier:k,old,pool,fee,gate,day:ledger?.day,serial:ledger?.serial,allowed:reasons.length===0,reasons};
}
// Snapshot only the touched state. Use the existing Save v5 persistence contract.
function mobileTroopRollPersist(mutate){
 const st=state(),fields=['mobileTroopRoll','mobileTroopSlots','mobileTroopAssigned','mobileTroopSwitchReceipts','mobileEliteAssigned','mobileTroopLegacy'];
 const before=fields.map(k=>[k,Object.hasOwn(st,k),structuredClone(st[k])]),gold=game.gold,modes=structuredClone(game.troopModes);
 try{mutate(st);if(save()===false)throw Error('SAVE_NOT_PERSISTED');}
 catch(_){for(const [k,had,value] of before){if(had)st[k]=value;else delete st[k];}game.gold=gold;game.troopModes=modes;return false;}
 render();return true;
}
function mobileTroopRollStart(id,type,tier,serial,day,fee){
 const q=mobileTroopRollQuote(id,type,tier);
 if(!q.allowed||q.serial!==serial||q.day!==day||q.fee!==fee)return false;
 // Randomness is deliberately independent of P2. One draw, persisted before reveal.
 const result=q.pool[Math.floor(Math.random()*q.pool.length)];
 if(!result)return false;
 const ledger=mobileTroopRollLedger(),info=mobileTroopSlotInfo(id);
 return mobileTroopRollPersist(st=>{
  game.gold-=q.fee;
  st.mobileTroopSlots[id]={types:info.types,slots:{...info.slots},activeType:info.activeType,classification:info.classification};
  st.mobileTroopRoll={day:q.day,count:ledger.count+1,serial:serial+1,last:ledger.last,
   pending:{serial:serial+1,heroId:id,type:q.type,tier:q.tier,old:q.old,result,fee:q.fee,day:q.day,poolSize:q.pool.length}};
 });
}
function mobileTroopRollResolve(id,serial,accept){
 const ledger=mobileTroopRollLedger(),p=ledger?.pending;
 if(battle||!p||p.heroId!==id||p.serial!==serial||typeof accept!=='boolean')return false;
 const info=mobileTroopSlotInfo(id),unit=MOBILE_TROOP_SELECTABLE.get(p.result);
 // Keeping old is always permitted outside battle, even if source data changes.
 if(accept&&(!info||info.slots[p.type]!==p.old||!unit||unit.type!==p.type||unit.tier!==p.tier))return false;
 return mobileTroopRollPersist(st=>{
  if(accept){
   const slots={...info.slots,[p.type]:unit.id};
   st.mobileTroopSlots[id]={types:info.types,slots,activeType:info.activeType,classification:info.classification};
   if(info.activeType===p.type){st.mobileTroopAssigned[id]=unit.id;game.troopModes[id]=MOBILE_TROOP_ROLES[p.type];}
  }
  st.mobileTroopRoll={...ledger,pending:null,last:{...p,accepted:accept}};
 });
}
// === B03 OFFLINE TROOP RETRAINING END ===
function mobileTroopRollOpenButton(id){
 const pending=mobileTroopRollLedger()?.pending;
 if(pending)return '<button type="button" class="nlh-button" data-nl-roll-open="'+esc(pending.heroId)+'" title="'+esc('Kết quả đang chờ của '+(HEROES[pending.heroId]?.name||pending.heroId))+'">Kết quả Trùng tu · '+esc(HEROES[pending.heroId]?.name||pending.heroId)+'</button>';
 return mobileTroopSlotInfo(id)?'<button type="button" class="nlh-button" data-nl-roll-open="'+esc(id)+'" '+(battle?'disabled':'')+' title="Roll bằng Vàng · xem báo giá trước khi xác nhận">Trùng tu</button>':'';
}
function mobileTroopRollDialog(id,type=null,tier=null,fresh=false,focusSelector=null){
 const old=document.getElementById('nl-troop-roll-dialog');if(old){old.close();old.remove();}
 const ledger=mobileTroopRollLedger(),pending=ledger?.pending;
 if(pending)id=pending.heroId;
 const info=mobileTroopSlotInfo(id);if(!info&&!pending)return;
 const d=document.createElement('dialog');d.id='nl-troop-roll-dialog';d.className='nl-a02-detail-window rc-b03-roll-dialog';d.setAttribute('aria-labelledby','rc-b03-roll-title');
 const app=document.getElementById('app'),artKit=window.__NL_F02_MODULAR__?.ui||{};
 const appStyle=app?getComputedStyle(app):null;
 for(const key of ['--rc-v3-corner','--rc-v3-title-plaque','--rc-b03-banner','--rc-b03-action']){
  const value=appStyle?.getPropertyValue(key).trim();if(value&&value!=='none')d.style.setProperty(key,value);
 }
 for(const [key,src] of [['--rc-b03-banner',artKit['title-banner']],['--rc-b03-action',artKit['battle-button']],['--rc-b03-nameplate',artKit['nameplate']]]){
  if(!d.style.getPropertyValue(key)&&typeof src==='string'&&src.startsWith('data:image/'))d.style.setProperty(key,'url("'+src+'")');
 }
 const name=HEROES[id]?.name||id;
 let body='';
 const goldIcon=window.__RC_UI_ASSETS__?.icon_gold;
 if(typeof goldIcon==='string'&&goldIcon.startsWith('data:image/'))d.style.setProperty('--rc-b03-gold','url("'+goldIcon+'")');
 const unitHtml=tid=>{const u=MOBILE_TROOP_SELECTABLE.get(tid);if(!u)return '<b>Chưa có quân</b>';return '<span class="rc-b03-roll-figure">'+nlFeaturedTroopIllustration(u,'rc-b03-roll-unit-art')+'</span><b>'+esc(u.name)+'</b><small class="rc-b03-unit-tier">Bậc '+u.tier+'</small>';};
 const compareStats=(oldId,newId)=>{
  const a=MOBILE_TROOP_SELECTABLE.get(oldId)?.stats,b=MOBILE_TROOP_SELECTABLE.get(newId)?.stats;
  if(!a||!b)return '';
  const groups=[['Công','attack',[['Võ','strengthAtk'],['Chỉ huy','leaderAtk'],['Mưu','intellectAtk']]],['Thủ','defense',[['Võ','strengthDef'],['Chỉ huy','leaderDef'],['Mưu','intellectDef']]]];
  const num=n=>Number.isFinite(n)?n.toLocaleString('vi-VN',{maximumFractionDigits:3}):'—';
  return '<section class="rc-b03-roll-stats" aria-label="So sánh hệ số binh chủng">'+groups.map(([label,kind,fields])=>'<div class="rc-b03-roll-stat-group" data-c03-kind="'+kind+'"><h4>'+label+'</h4>'+fields.map(([name,key])=>{
   const x=Number(a[key]),y=Number(b[key]),delta=Number.isFinite(x)&&Number.isFinite(y)?Math.round((y-x)*1000)/1000:null;
   return '<div class="rc-b03-roll-stat-row" data-roll-stat="'+key+'"><span>'+name+'</span><span class="rc-b03-roll-stat-pair">'+num(x)+' <span aria-hidden="true">›</span> <strong>'+num(y)+'</strong></span>'+(delta!==null&&delta!==0?'<em data-roll-delta="'+(delta>0?'up':'down')+'">'+(delta>0?'+':'')+num(delta)+'</em>':'<span class="rc-b03-roll-stat-same" aria-label="Không đổi">—</span>')+'</div>';
  }).join('')+'</div>').join('')+'</section>';
 };
 if(pending){
  d.dataset.rollMode='compare';if(fresh)d.dataset.rollReveal='1';
  body='<p class="rc-b03-roll-fee"><span class="rc-b03-roll-gold" aria-hidden="true"></span><b>'+pending.fee+' Vàng</b><span>Đã trả · Không hoàn phí</span></p><div class="rc-b03-roll-compare"><div class="rc-b03-roll-unit" data-c03-state="old"><small class="rc-b03-roll-unit-label">Quân cũ</small>'+unitHtml(pending.old)+'</div><div class="rc-b03-roll-arrow" aria-hidden="true">→</div><div class="rc-b03-roll-unit" data-c03-state="new"><small class="rc-b03-roll-unit-label">Biến thể mới</small>'+unitHtml(pending.result)+'</div></div>'+compareStats(pending.old,pending.result)+'<div class="nl-a02-modal-actions"><button type="button" data-nl-roll-resolve="keep" '+(battle?'disabled':'')+'>Giữ cũ</button><button type="button" data-nl-roll-resolve="accept" '+(battle?'disabled':'')+'>Nhận mới</button></div><small class="rc-b03-roll-saved">✓ Kết quả đã lưu</small>';
 }else{
  const selected=info.types.includes(Number(type))?Number(type):info.activeType;
  const selectedTier=Number.isInteger(Number(tier))&&Number(tier)>=1&&Number(tier)<=7?Number(tier):Math.max(1,MOBILE_TROOP_SELECTABLE.get(info.slots[selected])?.tier||1);
  const q=mobileTroopRollQuote(id,selected,selectedTier);
  body='<div class="rc-b03-roll-fields"><label>Dòng quân <select data-nl-roll-type>'+info.types.map(t=>'<option value="'+t+'" '+(t===selected?'selected':'')+'>'+esc(MOBILE_TROOP_SELECTABLE.get(info.slots[t])?.typeName||MOBILE_TROOP_ROLES[t])+'</option>').join('')+'</select></label> <label>Bậc <select data-nl-roll-tier>'+Array.from({length:7},(_,i)=>i+1).map(k=>'<option value="'+k+'" '+(k===selectedTier?'selected':'')+'>'+k+'</option>').join('')+'</select></label></div><p class="rc-b03-roll-current">Đang lưu: '+unitHtml(info.slots[selected])+'</p><p class="rc-b03-roll-fee"><span class="rc-b03-roll-gold" aria-hidden="true"></span><b>'+q.fee+' Vàng</b><span>Số dư '+fmt(game.gold)+'</span></p><p>'+q.pool.length+' biến thể khác · '+(q.pool.length?(100/q.pool.length).toLocaleString('vi-VN',{maximumFractionDigits:2})+'% mỗi loại':'—')+'</p><details><summary>Nhóm kết quả</summary><p>'+q.pool.map(tid=>esc(MOBILE_TROOP_SELECTABLE.get(tid).name)).join(' · ')+'</p></details><p>'+esc(q.reasons.join(' · '))+'</p><button type="button" data-nl-roll-start="1" '+(!q.allowed?'disabled':'')+'>Trùng tu · '+q.fee+' Vàng</button>';
  d.addEventListener('change',e=>{if(e.target.matches('[data-nl-roll-type],[data-nl-roll-tier]'))mobileTroopRollDialog(id,Number(d.querySelector('[data-nl-roll-type]').value),Number(d.querySelector('[data-nl-roll-tier]').value),false,e.target.hasAttribute('data-nl-roll-type')?'[data-nl-roll-type]':'[data-nl-roll-tier]');});
  d.addEventListener('click',e=>{if(e.target.closest('[data-nl-roll-start]')&&mobileTroopRollStart(id,selected,selectedTier,q.serial,q.day,q.fee))mobileTroopRollDialog(id,null,null,true);});
 }
 d.innerHTML='<header class="rc-b03-roll-head"><h3 id="rc-b03-roll-title">Trùng tu · '+esc(name)+'</h3><button type="button" data-nl-roll-close="1">Đóng ×</button></header>'+body;
 d.addEventListener('click',e=>{if(e.target.closest('[data-nl-roll-close]')){d.close();d.remove();return;}const b=e.target.closest('[data-nl-roll-resolve]');if(b&&!b.disabled&&pending&&mobileTroopRollResolve(id,pending.serial,b.dataset.nlRollResolve==='accept'))mobileTroopRollDialog(id);});
 d.addEventListener('close',()=>{d.remove();if(!document.getElementById('nl-troop-roll-dialog')){const buttons=[...document.querySelectorAll('[data-nl-roll-open]:not([disabled])')].filter(b=>b.getClientRects().length);(buttons.find(b=>b.dataset.nlRollOpen===id)||buttons[0])?.focus({preventScroll:true});}},{once:true});
 document.body.appendChild(d);d.showModal();if(focusSelector)d.querySelector(focusSelector)?.focus({preventScroll:true});window.__NL_PAINT_STATIC_COMBAT_TROOPS__?.(d);
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-nl-roll-open]');if(b&&!b.disabled)mobileTroopRollDialog(b.dataset.nlRollOpen);});
if(window.__P2_ENABLE_QA__)window.__NL_TROOP_ROLL_QA__=Object.freeze({quote:mobileTroopRollQuote,start:mobileTroopRollStart,resolve:mobileTroopRollResolve,ledger:mobileTroopRollLedger,slots:mobileTroopSlotInfo});
function mobileTroopSlotButtons(id,heroView){
 const info=mobileTroopSlotInfo(id);
 if(!info)return '<small>Hai dòng: chưa đủ dữ liệu tương thích; giữ quân hiện có.</small>'+mobileTroopRollOpenButton(id);
 return '<div class="nlh-ux-troop-tiers'+(heroView?' rc-b03-retained-slots':'')+'" aria-label="Hai dòng binh chủng">'+info.types.map(type=>{
  const t=MOBILE_TROOP_SELECTABLE.get(info.slots[type]);if(!t)return '<span>Chưa có quân</span>';
  const choice=mobileTroopChoice(id,t.id),label=t.typeName+' · '+t.name+(choice.active?' (Đang dùng)':' (Đổi dòng)');
  return heroView?'<button type="button" class="nlh-button rc-b03-retained-slot" aria-pressed="'+choice.active+'" data-hero-troop-confirm="'+esc(id)+'" data-hero-troop-id="'+esc(t.id)+'" '+(!choice.allowed?'disabled':'')+'>'+nlUnifiedTroopIllustration(t,'rc-b03-slot-art')+'<small>'+esc(t.typeName)+'</small><strong>'+esc(t.name)+'</strong><span data-c03-state="'+(choice.active?'active':'switch')+'">'+ (choice.active?'✓ Đang dùng':'Đổi dòng')+'</span></button>':
   btn('mobile-troop',t.id,label,!choice.allowed);
 }).join('')+mobileTroopRollOpenButton(id)+'</div>';
}
window.__NL_TROOP_FAMILY_AUDIT__=()=>{const ids=Object.keys(HEROES),rows=MOBILE_TROOP_FAMILY_AUTHORITY.byHero||{},unresolved=ids.filter(id=>!rows[id]);return {total:ids.length,exact:ids.filter(id=>rows[id]?.classification==='SOURCE_EXACT').length,derived:ids.filter(id=>rows[id]?.classification==='DERIVED_GUIDE_PROFESSION').length,unresolved:unresolved.length,rollTermsVerified:false,offlineRollApproved:true,unresolvedHeroes:unresolved.map(id=>({id,name:HEROES[id].name,sourceId:MOBILE_HERO_SOURCE.runtimeAliases?.[id]||null,sourceUnits:mobileHeroRecord(id)?.units||[]}))};};
// Mobile source trait rates; one equipped trait and purchase/rank gates are offline design.
const MOBILE_TRAITS=new Map(MOBILE_TROOPS.specials.map((t,i)=>[String(i),t]));
const MOBILE_TRAIT_SUPPORTED=new Set(MOBILE_TROOPS.specials.map(t=>t.name));
const MOBILE_NO_NORMAL='mobile-trait-no-normal';
NL_GAME_DATA.statusEffects.effects[MOBILE_NO_NORMAL]={duration:1,polarity:'harmful',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'owner-action',removeAfterOwnAction:true,skipActionChance:1};
function mobileTraitQuote(rank){return {silver:500*rank*rank,merit:30*rank};}
function mobileTraitChoice(id){
 const chosen=state().mobileTroopTraits[id],unit=mobileTroopAssigned(id),t=MOBILE_TRAITS.get(chosen?.id);
 return unit&&t&&MOBILE_TRAIT_SUPPORTED.has(t.name)&&t.types.includes(unit.type)&&Number.isInteger(chosen.rank)&&chosen.rank>=1&&chosen.rank<=Math.min(3,unit.tier)?{id:chosen.id,name:t.name,rank:chosen.rank,text:t.levels[chosen.rank-1]}:null;
}
function mobileTraitChoose(id,tid){
 const t=MOBILE_TRAITS.get(String(tid)),u=mobileTroopAssigned(id),old=mobileTraitChoice(id);
 if(battle||!owned(id)||!u||!t||!MOBILE_TRAIT_SUPPORTED.has(t.name)||!t.types.includes(u.type))return false;
 const rank=old?.id===String(tid)?old.rank+1:1;
 if(rank>3||u.tier<rank||!payment(mobileTraitQuote(rank)))return false;
 state().mobileTroopTraits[id]={id:String(tid),rank};save();render();return true;
}
const mobileTraitRate=(u,values)=>values[(u?.nlMobileTrait?.rank||1)-1]||0;
function mobileTraitFactors(a,t,kind,pattern,round){
 let outgoing=1,incoming=1;
 const an=a?.nlMobileTrait?.name,tn=t?.nlMobileTrait?.name,low=u=>u?.maxHp>0&&u.hp/u.maxHp<.5;
 if(an==='Lợi Nhẫn')outgoing*=1+mobileTraitRate(a,[.03,.05,.08]);
 if(tn==='Trọng Giáp')incoming*=1-mobileTraitRate(t,[.03,.05,.08]);
 if(an==='Bạch Nhẫn'&&['physical','tactic'].includes(kind))outgoing*=1+mobileTraitRate(a,[.04,.07,.12]);
 if(tn==='Bất Khuất'&&low(t))incoming*=1-mobileTraitRate(t,[.06,.10,.16]);
 if(an==='Hãm Trận'&&low(a))outgoing*=1+mobileTraitRate(a,[.06,.10,.16]);
 if(an==='Hoành Tảo'&&['row','column'].includes(pattern))outgoing*=1+mobileTraitRate(a,[.04,.07,.12]);
 if(an==='Nhiễu Hậu'&&t?.troop==='strategist')outgoing*=1+mobileTraitRate(a,[.09,.15,.24]);
 if(an==='Phương Viên'&&['cavalry','archer'].includes(t?.troop))outgoing*=1+mobileTraitRate(a,[.09,.15,.24]);
 if(['Sách Phản','Xạ Thủ'].includes(an)&&['single','all'].includes(pattern))outgoing*=1+mobileTraitRate(a,[.04,.07,.12]);
 if(an==='Trù Sách'&&kind==='magic')outgoing*=1+mobileTraitRate(a,[.04,.07,.12]);
 if(an==='Tật Hành'&&round<=3)outgoing*=1+mobileTraitRate(a,[.09,.15,.24]);
 if(tn==='Ẩn Nấp'&&round<=3)incoming*=1-mobileTraitRate(t,[.09,.15,.24]);
 return {outgoing,incoming};
}
function mobileEliteMultiplier(){const mode=state().mobileEliteNationMode;return MOBILE_ELITE.meta.nationMult[mode]||1;}
function mobileEliteItemId(id){return 'mobile-vng-item-'+String(id);}
function mobileEliteInventoryCount(id){return nat(game.nlItemsV1?.stacks?.[mobileEliteItemId(id)]);}
// C08/A03: retain source thresholds; late source city levels are mapped to
// the existing commander progression axis, not the capped local hall axis.
// PROJECT_SIMULATED_GATE_ADAPTER: hall 1 + commander 180/185, as applicable.
function mobileEliteGate(openLevel,hall=nat(game.nlCity?.levels?.nl_city_hall),commander=state().mobileCommanderLevel){
 if(!Number.isSafeInteger(openLevel)||openLevel<0)return {ready:false,hallRequired:null,commanderRequired:null};
 if(openLevel>12&&![180,185].includes(openLevel))return {ready:false,hallRequired:null,commanderRequired:null};
 const hallRequired=openLevel<=12?openLevel:1,commanderRequired=openLevel<=12?0:openLevel;
 return {ready:hall>=hallRequired&&commander>=commanderRequired,hallRequired,commanderRequired};
}
function mobileEliteGateLabel(openLevel){
 const g=mobileEliteGate(openLevel);
 return g.hallRequired===null?'Điều kiện chưa xác định':'Thành Chính Lv '+g.hallRequired+(g.commanderRequired?' · Chỉ huy Lv '+g.commanderRequired:'');
}
function mobileEliteUpgradeQuote(id){
 const entry=MOBILE_ELITE_APPEARANCES.get(String(id));if(!entry)return null;
 mobileEliteSettleTimers();
 const s=state(),appearance=entry.appearance,pending=s.mobileElitePending[id],level=nat(s.mobileEliteLevels[id]);
 if(pending)return {kind:'PENDING',id:String(id),from:pending.from,to:pending.to,readyAt:pending.readyAt,
  timeMinutes:pending.timeMinutes,classification:'SOURCE_EXACT_TIME_AND_COST'};
 if(!s.mobileEliteUnlocked[id]||level===0){
  const first=appearance.levels[0],factor=mobileEliteMultiplier();
  return {kind:'UNLOCK',id:String(id),from:0,to:1,openLevel:appearance.openLevel,gate:mobileEliteGate(appearance.openLevel),
   material:{id:'mat_63',quantity:Math.round(first.cost*factor)},silver:0,timeMinutes:first.time,
   multiplier:factor,classification:'SOURCE_EXACT_WITH_SIMULATED_NATION_SELECTION'};
 }
 if(level<1||level>=20)return null;
 const next=level+1,rows=appearance.levels.slice(level,next),factor=mobileEliteMultiplier();
 return {kind:'UPGRADE',id:String(id),from:level,to:next,openLevel:appearance.openLevel,gate:mobileEliteGate(appearance.openLevel),
  material:{id:'mat_63',quantity:Math.round(rows.reduce((sum,row)=>sum+row.cost,0)*factor)},silver:0,
  timeMinutes:Math.max(0,appearance.levels[next-1].time-appearance.levels[level-1].time),
  multiplier:factor,classification:'SOURCE_EXACT_WITH_SIMULATED_NATION_SELECTION'};
}
function mobileEliteSettleTimers(){
 const s=state(),now=Date.now();let changed=false;
 for(const [id,pending] of Object.entries(s.mobileElitePending)){
  if(!MOBILE_ELITE_APPEARANCES.has(id)||!pending||!Number.isSafeInteger(pending.from)||!Number.isSafeInteger(pending.to)||pending.to!==pending.from+1||pending.from<0||pending.to>20||!Number.isFinite(pending.readyAt)){delete s.mobileElitePending[id];changed=true;continue;}
  if(pending.readyAt>now)continue;
  const current=clamp(nat(s.mobileEliteLevels[id]),0,20);
  // A stale timer must not overwrite a newer level or grant skipped levels.
  if(s.mobileEliteUnlocked[id]&&current===pending.from){s.mobileEliteUnlocked[id]=true;s.mobileEliteLevels[id]=pending.to;}
  delete s.mobileElitePending[id];changed=true;
 }
 if(changed)save();return changed;
}
function mobileEliteLevel(id){mobileEliteSettleTimers();return clamp(nat(state().mobileEliteLevels[String(id)]),0,20);}
function mobileEliteSkillLevels(id){
 const entry=MOBILE_ELITE_APPEARANCES.get(String(id));if(!entry)return [];
 const s=state(),saved=s.mobileEliteSkills[id];
 return entry.appearance.skills.map((skill,pos)=>clamp(nat(Array.isArray(saved)?saved[pos]:undefined)||(pos===0?1:0),0,skill.levels.length));
}
function mobileEliteSkillQuote(id,pos){
 const entry=MOBILE_ELITE_APPEARANCES.get(String(id)),skill=entry?.appearance.skills[pos],track=MOBILE_ELITE.meta.skillUpgrades.find(x=>x.pos===pos);
 if(!entry||!skill||!track||mobileEliteLevel(id)<1||!state().mobileEliteUnlocked[String(id)])return null;
 const current=mobileEliteSkillLevels(id)[pos],next=current+1;if(next>skill.levels.length)return null;
 const rule=track.levels.find(x=>x.level===next);if(!rule)return null;
 const exclusive=new Set(entry.appearance.exclusiveMaterialIds||[]),costs=Object.entries(MOBILE_ELITE.meta.materials).map(([mid,name])=>({id:'mat_'+mid,name,
  quantity:exclusive.has(Number(mid))?rule.exclusiveItemNum:rule.itemNum})).filter(x=>x.quantity>0);
 return {appearanceId:String(id),pos,next,current,requiredEliteLevel:rule.reqEliteLevel,costs,
  text:skill.levels[next-1],name:skill.name,icon:skill.icon,classification:'SOURCE_EXACT'};
}
function mobileEliteCanPayMaterials(costs){return (costs||[]).every(x=>mobileEliteInventoryCount(x.id)>=x.quantity);}
function mobileEliteBuyMaterial(id,quantity){
 if(battle||!Object.hasOwn(MOBILE_ELITE_MATERIAL_NAMES,String(id))||!Number.isSafeInteger(quantity)||quantity<1||quantity>10000)return false;
 const nonce=nlItemHydrate().actionNonce+1,result=nlItemConsumableApi.buySourceMaterials(game,mobileEliteItemId(id),quantity,'nli:ui:'+nonce);
 return nlItemApply(result,{actionNonce:nonce,noRender:true});
}
function mobileEliteConsumeMaterials(costs,scope){
 const rows=(costs||[]).filter(x=>x.quantity>0).map(x=>({id:mobileEliteItemId(x.id),quantity:x.quantity}));
 if(!rows.length)return true;
 const nonce=nlItemHydrate().actionNonce+1;
 const result=nlItemConsumableApi.consumeSourceMaterials(game,rows,'nli:ui:'+nonce,'mobile-elite:'+scope);
 return nlItemApply(result,{actionNonce:nonce,noRender:true});
}
function mobileEliteReset(id){
 if(battle||!MOBILE_ELITE_APPEARANCES.has(String(id)))return false;
 const quote=nlItemConsumableApi.quoteEliteReset(game,id);
 if(!quote||!nat(game.nlItemsV1?.stacks?.['mobile-vng-item-856']))return false;
 if(!window.confirm('Giải giáp Tinh Nhuệ đã chọn và hoàn trả nguyên liệu đã dùng?'))return false;
 const nonce=nlItemHydrate().actionNonce+1;
 return nlItemApply(nlItemConsumableApi.resetElite(game,id,'nli:ui:'+nonce),{actionNonce:nonce});
}
function mobileEliteUpgrade(id){
 const q=mobileEliteUpgradeQuote(id);
 if(battle||!q||q.kind==='PENDING'||!q.gate?.ready||!mobileEliteCanPayMaterials([q.material]))return false;
 if(!mobileEliteConsumeMaterials([q.material],q.kind.toLowerCase()+':'+id+':'+q.to))return false;
 const current=state(),now=Date.now();current.mobileEliteUnlocked[id]=true;
 current.mobileElitePending[id]={from:q.from,to:q.to,readyAt:now+q.timeMinutes*60000,timeMinutes:q.timeMinutes,
  sourceMaterialId:q.material.id,sourceMaterialCount:q.material.quantity,classification:'SOURCE_EXACT_TIME_AND_COST'};
 save();render();return true;
}
function mobileEliteForceRole(id){
 const profile=armyProfile(id);
 // Legacy coefficients are a mutually exclusive compatibility build.
 return profile.owner==='web'||profile.owner==='r03'?null:profile.role;
}
// Only a legal, owned hero with the matching active lineage can reserve an elite.
function mobileEliteReservationValid(heroId,id){
 const key=String(id),entry=MOBILE_ELITE_APPEARANCES.get(key),role=entry&&MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[key],roleType=MOBILE_ELITE_ROLE_TYPES[role];
 return !!(owned(heroId)&&entry&&state().mobileEliteUnlocked[key]===true&&mobileEliteLevel(key)>=1&&roleType&&mobileEliteForceRole(heroId)===role&&mobileHeroTroopAllowed(heroId,roleType));
}
function mobileEliteCanAssign(heroId,id){
 if(battle||!mobileEliteReservationValid(heroId,id)||String(state().mobileEliteAssigned[heroId])===String(id))return false;
 return !Object.entries(state().mobileEliteAssigned).some(([other,assigned])=>other!==heroId&&String(assigned)===String(id)&&mobileEliteReservationValid(other,assigned));
}
function mobileEliteAssign(heroId,id){
 if(!mobileEliteCanAssign(heroId,id))return false;
 const assigned=state().mobileEliteAssigned;
 if(String(assigned[heroId])===String(id))return false;
 // Archive stale reservations only when committing a valid selection.
 for(const [other,value] of Object.entries(assigned)){
   if(other!==heroId&&String(value)===String(id)&&!mobileEliteReservationValid(other,value)){
     archiveArmy(other,{elite:value});delete assigned[other];
   }
 }
 assigned[heroId]=String(id);save();render();return true;
}
function mobileEliteUnassign(heroId){if(battle||!state().mobileEliteAssigned[heroId])return false;delete state().mobileEliteAssigned[heroId];save();render();return true;}
function mobileEliteAssigned(heroId){
 const id=state().mobileEliteAssigned[heroId],entry=id&&MOBILE_ELITE_APPEARANCES.get(String(id));
 if(!entry||!mobileEliteReservationValid(heroId,id))return null;
 return {id:String(id),name:entry.appearance.name,forceName:entry.force.name,role:MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[String(id)],level:mobileEliteLevel(id)};
}
function mobileEliteSkillUpgrade(id,pos){
 const q=mobileEliteSkillQuote(id,pos),level=mobileEliteLevel(id);
 if(battle||!q||level<q.requiredEliteLevel||!mobileEliteCanPayMaterials(q.costs))return false;
 if(!mobileEliteConsumeMaterials(q.costs,'skill:'+id+':'+pos+':'+q.next))return false;
 const prior=mobileEliteSkillLevels(id),next=[...prior];next[pos]=q.next;state().mobileEliteSkills[id]=next;save();render();return true;
}
// === WIKI-ELITE-SKILLS ===
function mobileElitePlan(id,pos,text){
 const root=({'29':'9','28':'21','30':'22','31':'16'})[String(id)]||String(id);
 const f=mobileTextKey(text),ps=[...f.matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(m=>Number(m[1].replace(',','.'))/100),
 ms=[...f.matchAll(/(\d+)\s*si khi/g)].map(m=>Number(m[1])),duration=Number(f.match(/(?:duy tri|trong)\s+(\d+)\s+luot/)?.[1])||3,
 first=Number(f.match(/(\d+)\s+luot dau/)?.[1])||0;
 const p={id:root,pos,text,turns:duration,first,
  undispellable:/hii?eu qua khong the (?:bi )?giai tru/.test(f)||/nguyet hon khong the giai tru|bao thuong khong the giai tru/.test(f)||root==='23'&&pos===1||root==='16'&&pos===1,
  battleStart:(/khai chien|dau tran|bat dau tran/.test(f)&&!/\d+ luot dau tran|moi luot/.test(f)),
  ownerTurnStart:/khi bat dau (?:moi )?luot/.test(f),
  classification:'SOURCE_TEXT_WITH_SIMULATED_P2_TIMING'};
 const q=ps[0]??.15,second=ps[1]??q,m=ms[0]||0;
 if(pos===0){
  p.phase='normal';p.noMorale=/khong (?:lam )?tang si khi (?:cho )?(?:doi phuong|dich|muc tieu)|dich khong tang si khi/.test(f);p.selfMorale=/ban than.*(?:hoi|tang).*si khi/.test(f)?m:0;
  if(root==='9'){p.crit=.20;p.selfMorale=m;}
  if(root==='12'){p.healChance=q;p.healLow=.12;p.shield=true;p.shieldLow=ps.length>1?second:0;}
  if(root==='23'){p.moraleGuard=3;p.selfMorale=m;}
  if(root==='1'){p.pattern='all';p.mult=Number(f.match(/sat thuong x([\d.,]+)/)?.[1]?.replace(',','.'))||.6;p.randomHits=Number(f.match(/ngau nhien (\d+) lan/)?.[1])||0;}
  if(root==='3'){p.pattern='column';p.kind='magic';p.enemyMorale=m;}
  if(root==='21'){p.moraleGuard=3;p.enemyDefense=q;p.defenseFields=['def','tdef'];}
  if(root==='5'){p.healChance=q;p.healTeam=.12;p.extraHeal=ps[1]||0;}
  if(root==='8'){p.pattern='column';p.repeat=2;}
  if(root==='22')p.critDamage=q;
  if(root==='24')p.magicAttack=q;
  if(root==='16')p.selfMorale=m;
  if(root==='32'){p.teamMorale=m;p.teamShield=q;}
  if(root==='20'){p.pattern='column';p.enemyDefense=q;p.defenseFields=['def'];}
  if(root==='27'){p.pattern='column';p.selfMorale=m;p.otherMorale=ms[1]||0;p.moraleGuard=2;}
  if(root==='26'){p.pattern='row';p.trample=3;p.extraDebuff=q;}
  if(root==='25'){p.pattern='column';p.enemyAttack=q;}
  return p;
 }
 p.phase='turn';
 switch(root+':'+pos){
  case '9:1':p.damage=q;p.first=first||5;break;
  case '9:2':p.pierce=q;p.first=31;break;
  case '12:1':p.teamDefense=q;p.defenseFields=['tdef','mdef'];p.first=duration;break;
  case '12:2':p.selfDefense=q;p.defenseFields=['def'];p.first=first||10;p.highImmunity=ps[1]||0;p.highImmunityUndispellable=/loai bo\]? khong the giai tru/.test(f);break;
  case '23:1':p.stackDamage=q;p.first=first||6;break;
  case '23:2':p.shieldLow=q;break;
  case '1:1':p.attack=q;p.attackFields=['atk'];p.first=duration;break;
  case '1:2':p.crit=.20;p.critDamage=q;p.first=duration;break;
  case '3:1':p.immunity=true;p.first=duration;break;
  case '3:2':p.attack=q;p.attackFields=['matk'];p.first=duration;break;
  case '21:1':p.attack=q;p.attackFields=['atk','catk'];p.first=duration;break;
  case '21:2':p.lowerDamage=q;p.undispellableReduction=second;p.first=duration;break;
  case '5:1':p.moraleGuard=duration;p.first=duration;break;
  case '5:2':{const bonus=Number(f.match(/tang\s*(\d+(?:[.,]\d+)?)\s*%/)?.[1]?.replace(',','.'))/100;p.conditionalAttack=Number.isFinite(bonus)&&bonus>0?bonus:q;p.conditionalDefense=p.conditionalAttack;break;}
  case '8:1':p.noBuffsLine=true;p.pattern='column';p.first=1;{
    const explicit=f.match(/hu nhuoc\s+(\d+)\s+luot/);if(explicit)p.turns=Number(explicit[1]);
  }break;
  case '8:2':p.lineMorale=m;p.lineHit=.60;break;
  case '22:1':p.onDamageMorale=m;p.battleStart=true;p.turns=31;break;
  case '22:2':p.attack=q;p.attackFields=['catk','matk'];p.first=duration;break;
  case '24:1':p.vulnerabilityLayers=Number(f.match(/(\d+)\s+tang am hon/)?.[1])||1;p.first=first||5;break;
  case '24:2':p.selfMorale=m;break;
  case '16:1':p.lowHealthScaling=q;p.maxScaling=second;break;
  case '16:2':p.cleanseBeforeAction=1;p.first=duration;break;
  case '32:1':p.from=2;p.healSelf=.12;p.teamMorale=m;p.healReceived=.25;break;
  case '32:2':p.teamReduction=q;p.first=first||7;break;
  case '20:1':p.attack=q;p.attackFields=['atk'];p.first=duration;break;
  case '20:2':{
    // The shield probability is before the shield clause, never the
    // separate stacking Kiên Thủ defense percentage.
    const shieldChance=f.match(/(\d+(?:[.,]\d+)?)\s*%\s*tang cho ban than\s+1\s+tang ho thuan/);
    const defense=f.match(/phong thu tang\s*(\d+(?:[.,]\d+)?)\s*%/);
    const defenseDuration=f.match(/kien thu[^.]{0,140}duy tri\s*(\d+)\s*luot/);
    p.shieldChance=shieldChance?Number(shieldChance[1].replace(',','.'))/100:1;
    p.defenseStack=defense?Number(defense[1].replace(',','.'))/100:0;
    p.defenseStackTurns=defenseDuration?Number(defenseDuration[1]):3;
    p.ownerTurnStart=true;break;}
  case '27:1':p.allHitBeforeAction=.60;p.attributeBeforeAction=Number(f.match(/(\d+)\s+diem/)?.[1])||6;p.attributeStackCap=Number(f.match(/toi da cong don (\d+) tang/)?.[1])||5;break;
  case '27:2':p.only=3;p.healSelf=q;p.healLow=second;p.teamCritDamage=ps[2]||.2;break;
  case '26:1':p.undispellableReduction=q;p.first=duration;break;
  case '26:2':p.onDamageTrample=5;p.onDamageChance=ps.length?q:1;p.battleStart=true;p.turns=31;break;
  case '25:1':p.perAllyAttack=q;p.perAllyDefense=second;break;
  case '25:2':p.teamDefense=q;p.defenseFields=['tdef','mdef'];p.first=duration;break;
  default:return null;
 }
 return p;
}
function mobileEliteConditionalBonuses(unit){
 const ratio=Number.isFinite(unit?.hp)&&Number.isFinite(unit?.maxHp)&&unit.maxHp>0?unit.hp/unit.maxHp:null;
 if(ratio===null)return {attack:0,defense:0};
 return (unit?.nlMobileElite?.plans||[]).reduce((bonus,p)=>{
  if(ratio>.5)bonus.attack+=Number(p.conditionalAttack)||0;
  else bonus.defense+=Number(p.conditionalDefense)||0;
  // Vũ Lâm: live allies, not the last owner turn's stale head count.
  if(p.perAllyAttack||p.perAllyDefense){const team=unit.team==='p'?battle?.p:battle?.e,others=(team||[]).filter(u=>u!==unit&&u.id!==unit.id&&u.hp>0).length;bonus.attack+=others*(Number(p.perAllyAttack)||0);bonus.defense+=others*(Number(p.perAllyDefense)||0);}
  return bonus;
 },{attack:0,defense:0});
}
function wikiEliteBeforeAction(actor){
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.team!=='p'||actor.hp<=0)return 0;
 const turn=nat(actor.nlWikiEliteTurns)+1;
 let removed=0;
 for(const p of actor.nlMobileElite?.plans||[]){
  if(p.phase!=='turn'||p.battleStart||!p.cleanseBeforeAction||(p.first&&turn>p.first))continue;
  removed+=mobileBookCleanseRandom(actor,p.cleanseBeforeAction);
 }
 const blocked=(actor.effects||[]).some(e=>e.turns>0&&(Number(NL_GAME_DATA.statusEffects.effects[e.kind]?.skipActionChance)||0)>=1);
 const preHits=[];
 if(!blocked){
  const enemies=wikiLiving(actor,false);
  for(const p of actor.nlMobileElite?.plans||[]){
   if(p.phase!=='turn'||p.first&&turn>p.first||p.from&&turn<p.from||p.only&&turn!==p.only)continue;
   if(p.allHitBeforeAction){
    for(const target of enemies){
     if(target.hp<=0||actor.hp<=0)continue;
     const hit=mobileSingleHit(actor,target,'physical',p.allHitBeforeAction);
     if(hit){hit.mobileSourceElitePreAction=true;hit.mobileSource='Tinh Nhuệ · Pháo Xạ';preHits.push(hit);}
    }
   }
   if(p.attributeBeforeAction){
    const prefix='mobile-wiki-elite-'+actor.id+'-'+p.pos+'-attr-';
    const active=(actor.effects||[]).filter(e=>e.turns>0&&String(e.kind).startsWith(prefix)).length;
    if(active<p.attributeStackCap){
     const stack=actor.nlWikiEliteAttributeStacks=(actor.nlWikiEliteAttributeStacks||0)+1;
     const values=Object.fromEntries(['atk','catk','matk'].map(k=>['wiki-'+k,p.attributeBeforeAction*.01]));
     wikiTimed(actor,'elite-'+actor.id+'-'+p.pos+'-attr-'+stack,p.turns,values,'beneficial',p.undispellable);
    }
   }
  }
 }
 if(preHits.length)actor.nlWikiElitePreActionHits=preHits;
 return removed;
}
// === END WIKI-ELITE-SKILLS ===
function mobileElitePlans(id){
 const entry=MOBILE_ELITE_APPEARANCES.get(String(id));if(!entry)return [];
 return mobileEliteSkillLevels(id).map((rank,pos)=>rank?mobileElitePlan(id,pos,entry.appearance.skills[pos].levels[rank-1]):null).filter(Boolean);
}
function wikiLiving(u,same=true){return (u.team==='p'?(same?battle.p:battle.e):(same?battle.e:battle.p)).filter(x=>x.hp>0);}
function wikiLowest(a){return [...a].sort((x,y)=>x.hp/Math.max(1,x.maxHp)-y.hp/Math.max(1,y.maxHp)||x.slot-y.slot)[0];}
function wikiTimed(u,key,turns,values,polarity='beneficial',undispellable=false){
 if(!u||u.hp<=0)return false;
 const kind='mobile-wiki-'+key;
 if(!NL_GAME_DATA.statusEffects.effects[kind])NL_GAME_DATA.statusEffects.effects[kind]={duration:1,polarity,dispelPolicy:undispellable?'undispellable':'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false};
 return applyMobileSourceStatus(u,{kind,turns:Math.max(1,Math.min(31,Math.floor(turns)||1)),values,sourceName:key,formulaClassification:'SIMULATED_WIKI_P2_ADAPTER',dispelPolicy:undispellable?'undispellable':'removable'});
}
function wikiValue(u,key){return (u?.effects||[]).filter(e=>e&&e.turns>0).reduce((n,e)=>n+(Number(e.mobileSourceValues?.[key])||0)*(e.mobileSource?.wikiStack?Math.max(1,Math.min(10,nat(e.stacks)||1)):1),0);}
function wikiEliteShield(u){return u&&applyMobileSourceStatus(u,{kind:MOBILE_ONE_HIT_SHIELD_STATUS,turns:2,values:{},sourceName:'Hộ Thuẫn Tinh Nhuệ',formulaClassification:'SOURCE_EFFECT_WITH_P2_ADAPTER'});}
function wikiEliteNoBuffs(u,turns,sourceName){return u&&applyMobileSourceStatus(u,{sourceId:'77',kind:MOBILE_NO_BUFFS_STATUS,turns:Math.max(1,Math.floor(turns)||1),values:{},sourceName,dispelPolicy:'unremovable',formulaClassification:'SOURCE_EXACT_BEHAVIOR_WITH_P2_ADAPTER'});}
function wikiEliteProgressiveSoul(u,stacks){
 if(!u||!Number.isInteger(stacks)||stacks<1)return false;
 return applyMobileSourceStatus(u,{sourceId:'29',sourceName:'Âm Hồn Tinh Nhuệ',sourceDescription:MOBILE_BUFFS.records?.['29']?.ing||'Sát thương đối với mục tiêu tăng dần.',kind:MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY,turns:31,
  values:{damageTakenIncreasePerTargetAction:.03},progressiveStackAdd:stacks,simulatedStackLimit:5,dispelPolicy:'removable',
  formulaClassification:'SOURCE_QUALITATIVE_WITH_SIMULATED_MAGNITUDE_AND_DURATION',valueEvidence:'Mobile source confirms progressive vulnerability and rank layer count; 3% per layer, five-layer cap and 31-turn duration are P2 balance choices.',unresolvedMechanics:['SOURCE_MAGNITUDE_UNPUBLISHED','SOURCE_DURATION_UNPUBLISHED']});
}
function wikiEliteTrample(u,n){
 if(!u||u.hp<=0)return;u.nlWikiTrample=(u.nlWikiTrample||0)+1;
 if(u.nlWikiTrample>=n){u.nlWikiTrample=0;applyMobileSourceStatus(u,{sourceId:'51',sourceName:'Hỗn Loạn · Giẫm Đạp',kind:MOBILE_SOURCE_CONFUSION,turns:1,values:{},formulaClassification:'SOURCE_EXACT_CONFUSION_WITH_P2_ADAPTER'});}
}
function wikiEliteApply(actor,event,options={}){
 if(!battle||battle.replay||battle.mode==='cltq'||!actor?.nlMobileElite?.plans?.length||event?.actor!==actor.name||actor.hp<=0)return false;
 // A skipped owner action still advances the same owner-turn clock. Do not
 // execute post-action skills on a stunned turn or extend first-N-turn bonuses.
 if(event.mode==='stunned'){if(!options.battleStart&&!options.ownerTurnStart)actor.nlWikiEliteTurns=nat(actor.nlWikiEliteTurns)+1;return false;}
 const plans=actor.nlMobileElite.plans,turn=options.battleStart?1:options.ownerTurnStart?(actor.nlWikiEliteTurns||0)+1:actor.nlWikiEliteTurns=(actor.nlWikiEliteTurns||0)+1,allies=wikiLiving(actor),enemies=wikiLiving(actor,false);
 const firstHit=(event.hits||[]).find(h=>h.team!==actor.team&&!h.heal&&!h.mobileSourceReflected&&!h.mobileSourceElitePreAction&&!h.mobileSourceRedirect),primary=firstHit?(actor.team==='p'?battle.e:battle.p).find(u=>u.slot===firstHit.slot):enemies[0],low=wikiLowest(allies),normal=event.mode==='normal';
 const chance=n=>n>=1||n>0&&p2Random()<n,labels=[];
 const addHit=(u,kind,mult,noMorale=false)=>{
   if(!u||u.hp<=0||actor.hp<=0)return;
   const before=u.morale,h=mobileSingleHit(actor,u,kind,mult);
   if(noMorale&&Number.isFinite(before)&&u.hp>0&&u.morale>before)u.morale=before;
   if(h)(event.hits||(event.hits=[])).push({...h,mobileSourceEliteFollowup:true});
 };
 const timed=(u,k,p,v,harmful=false)=>wikiTimed(u,k,p.turns||2,v,harmful?'harmful':'beneficial',p.undispellable);
 const stats=(fields,n,def=false)=>Object.fromEntries((fields|| (def?['def','tdef','mdef']:['atk','catk','matk'])).map(k=>['wiki-'+k,n]));
 const shield=(u,n)=>{if(u?.hp>0&&chance(n))wikiEliteShield(u);};
 const heal=(u,ratio)=>{
   if(!u||u.hp<=0)return 0;
   const amount=mobileBookRestore(u,ratio);
   if(amount>0)(event.hits||(event.hits=[])).push({team:u.team,slot:u.slot,kind:'heal',heal:true,amount,number:'+'+amount,mobileSourceEliteHeal:true});
   return amount;
 };
 for(const p of plans){
   if(options.battleStart?(!p.battleStart||p.phase!=='turn'):options.ownerTurnStart?(!p.ownerTurnStart||p.phase!=='turn'):(p.battleStart||p.ownerTurnStart))continue;
   if(p.phase==='normal'&&!normal||p.phase==='turn'&&(p.first&&turn>p.first||p.from&&turn<p.from||p.only&&turn!==p.only))continue;
   const key='elite-'+actor.id+'-'+p.pos,targets=primary?(p.pattern==='all'?enemies:p.pattern==='row'?enemies.filter(u=>Math.floor(u.slot/3)===Math.floor(primary.slot/3)):p.pattern==='column'?enemies.filter(u=>u.slot%3===primary.slot%3):primary.hp>0?[primary]:[]):[];
   if(normal&&p.phase==='normal'){
    for(const u of targets)if(u!==primary)addHit(u,p.kind||'physical',p.mult||1,p.noMorale);
    for(let j=1;j<(p.repeat||1);j++)for(const u of targets)addHit(u,p.kind||'physical',p.mult||1,p.noMorale);
    for(let j=0;j<(p.randomHits||0);j++){const pool=wikiLiving(actor,false);if(pool.length)addHit(pool[Math.floor(p2Random()*pool.length)],'physical',1.2,p.noMorale);}
   }
   if(p.selfMorale)p2Morale(actor,p.selfMorale);
   if(p.teamMorale)for(const u of allies)p2Morale(u,p.teamMorale);
   if(p.otherMorale)for(const u of allies)if(u!==actor)p2Morale(u,p.otherMorale);
   if(p.enemyMorale)for(const u of targets)p2Morale(u,-p.enemyMorale);
   if(p.moraleGuard)applyMobileSourceStatus(actor,{kind:MOBILE_SOURCE_MORALE_IMMUNITY,turns:p.moraleGuard,values:{},sourceName:'Nguyệt Hồn Tinh Nhuệ'});
   if(p.healChance&&chance(p.healChance)){if(p.healLow&&low)heal(low,p.healLow);if(p.healTeam)for(const u of allies)heal(u,p.healTeam);}
   if(p.extraHeal&&chance(p.extraHeal)&&allies.length)heal(allies[Math.floor(p2Random()*allies.length)],.12);
   if(p.shield)wikiEliteShield(actor);if(p.shieldLow)shield(low,p.shieldLow);if(p.shieldChance)shield(actor,p.shieldChance);
   if(p.immunity)applyMobileSourceStatus(actor,{kind:MOBILE_SOURCE_DEBUFF_IMMUNE,turns:p.turns,values:{},sourceName:'Loại Bỏ Tinh Nhuệ'});
   if(p.highImmunity&&chance(p.highImmunity)){const high=[...allies].sort((x,y)=>y.hp-x.hp)[0];if(high)applyMobileSourceStatus(high,{kind:MOBILE_SOURCE_DEBUFF_IMMUNE,turns:2,values:{},sourceName:'Can Đảm Tinh Nhuệ',dispelPolicy:p.highImmunityUndispellable?'undispellable':'removable'});}
   if(p.attack)timed(actor,key+'-attack',p,stats(p.attackFields,p.attack));
   if(p.magicAttack)timed(actor,key+'-magic',p,stats(['matk'],p.magicAttack));
   if(p.selfDefense)timed(actor,key+'-def',p,stats(p.defenseFields,p.selfDefense,true));
   if(p.defenseStack)wikiTimed(actor,key+'-def-stack-'+turn,p.defenseStackTurns,stats(null,p.defenseStack,true),'beneficial',p.undispellable);
   if(p.teamDefense)for(const u of allies)timed(u,key+'-teamdef',p,stats(p.defenseFields,p.teamDefense,true));
   if(p.enemyDefense)for(const u of targets)timed(u,key+'-enemydef',p,stats(p.defenseFields,-p.enemyDefense,true),true);
   if(p.enemyAttack)for(const u of targets)timed(u,key+'-enemyatk',p,stats(['matk'],-p.enemyAttack),true);
   if(p.damage)timed(actor,key+'-damage',p,{wikiDamage:p.damage});
   if(p.stackDamage)timed(actor,key+'-stack-'+turn,p,{wikiDamage:p.stackDamage});
   if(p.crit||p.critDamage)timed(actor,key+'-crit',p,{criticalChanceAdd:p.crit||0,wikiCritDamage:p.critDamage||0});
   if(p.pierce)timed(actor,key+'-pierce',p,{wikiPierce:p.pierce});
   if(p.lowerDamage||p.undispellableReduction)timed(actor,key+'-conditional',p,{wikiLowerDamage:p.lowerDamage||0,wikiUndispellableReduction:p.undispellableReduction||0});
   if(p.healthSplit)timed(actor,key+'-split',p,{wikiHealthSplit:p.healthSplit});
   if(p.weakLine&&primary)for(const u of enemies.filter(x=>x.slot%3===primary.slot%3))timed(u,key+'-weak',p,{wikiDamage:-p.weakLine},true);
   if(p.noBuffsLine)for(const u of targets)wikiEliteNoBuffs(u,p.turns,'Hư Nhược Tinh Nhuệ');
   if(p.lineMorale&&primary)for(const u of enemies.filter(x=>x.slot%3===primary.slot%3)){p2Morale(u,-p.lineMorale);if(p.lineHit)addHit(u,'physical',p.lineHit);}
   if(p.onDamageMorale||p.onDamageTrample)timed(actor,key+'-react',p,{wikiOnHitMorale:p.onDamageMorale||0,wikiOnHitTrample:p.onDamageTrample||0,wikiOnHitChance:p.onDamageChance||0});
   if(p.vulnerabilityLayers)for(const u of enemies)wikiEliteProgressiveSoul(u,p.vulnerabilityLayers);
   if(p.lowHealthScaling)timed(actor,key+'-low',p,{wikiLowBase:p.lowHealthScaling,wikiLowMax:p.maxScaling||.8});
   if(p.cleanse)mobileBookCleanse(actor,p.cleanse);
   if(p.healSelf)heal(actor,p.healSelf);if(p.healLow&&!p.healChance&&low)heal(low,p.healLow);
   if(p.healReceived)timed(actor,key+'-heal',p,{incomingHealingMultiplier:1+p.healReceived});
   if(p.teamShield)for(const u of allies)applyMobileSourceStatus(u,{kind:MOBILE_SOURCE_MAX_HP_SHIELD,turns:p.turns,values:{maxHpShieldRatio:p.teamShield},sourceName:'Đề Kháng Tinh Nhuệ'});
   if(p.teamReduction)for(const u of allies)timed(u,key+'-protect',p,{wikiTaken:-p.teamReduction});
   if(p.teamCritDamage)for(const u of allies)timed(u,key+'-teamcrit',p,{wikiCritDamage:p.teamCritDamage});
   if(p.trample)for(const u of targets){wikiEliteTrample(u,p.trample);if(p.extraDebuff&&chance(p.extraDebuff)){wikiEliteNoBuffs(u,p.turns,'Hư Nhược Tinh Nhuệ');applyMobileSourceStatus(u,{sourceId:'17',kind:MOBILE_SOURCE_NO_HEAL,turns:p.turns,values:{},sourceName:'Tỏa Binh Tinh Nhuệ',dispelPolicy:'unremovable',formulaClassification:'SOURCE_EXACT_BEHAVIOR_WITH_P2_ADAPTER'});}}
   // Cấm Quân is evaluated in mobileEliteConditionalBonuses on every hit; no second timed copy.
   labels.push(p.pos===0?'Đánh Thường':('Kỹ năng '+(p.pos+1)));
 }
 if(labels.length){event.description+=' · Tinh Nhuệ: '+labels.join(', ');event.state=p2Snapshot();battle.log=event.description;}
 return labels.length>0;
}
function wikiEliteBattleStart(){
 if(!battle||battle.replay||battle.mode==='cltq')return 0;
 let applied=0;
 for(const actor of battle.p||[]){
  if(!actor?.nlMobileElite?.plans?.some(p=>p.phase==='turn'&&p.battleStart))continue;
  const event={round:battle.round,actorTeam:actor.team,actorSlot:actor.slot,actor:actor.name,mode:'elite-battle-start',kind:'normal',skill:'Tinh Nhuệ',description:'Khai chiến',hits:[],cleansed:[]};
  if(!wikiEliteApply(actor,event,{battleStart:true}))continue;
  event.mobileSourceEliteBattleStart=true;event.state=p2Snapshot();battle.events.push(event);battle.log=event.description;
  if(typeof p2ApplyFrame==='function')p2ApplyFrame(event);
  applied++;
 }
 if(applied&&battle.opening)battle.opening=p2Snapshot();
 return applied;
}
function wikiEliteOwnerTurnStart(actor){
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.team!=='p'||actor.hp<=0)return false;
 const turn=nat(actor.nlWikiEliteTurns)+1,plans=(actor.nlMobileElite?.plans||[]).filter(p=>p.phase==='turn'&&p.ownerTurnStart&&(!p.first||turn<=p.first));
 if(!plans.length)return false;
 const event={round:battle.round,turn,actorTeam:actor.team,actorSlot:actor.slot,actor:actor.name,mode:'elite-turn-start',kind:'normal',skill:'Tinh Nhuệ',description:'Bắt đầu lượt',hits:[],cleansed:[]};
 if(!wikiEliteApply(actor,event,{ownerTurnStart:true}))return false;
 event.mobileSourceEliteOwnerTurnStart=true;event.state=p2Snapshot();battle.events.push(event);battle.log=event.description;
 if(typeof p2ApplyFrame==='function')p2ApplyFrame(event);
 return true;
}
const nlContentCNativeBeginBattle=beginBattle;
// Content objectives use stage 1 only as a launch template. Opening effects
// must target the final deployed enemies, not the discarded template roster.
let nlContentCDeferOpening=false;
function nlContentCApplyOpening(){
 if(!battle||battle.replay||battle.mode==='cltq'||battle.nlContentCOpeningApplied)return false;
 battle.nlContentCOpeningApplied=true;
 mobileHeroOpeningPassives();wikiEliteBattleStart();return true;
}
beginBattle=function(stage,mode='campaign'){
 const previous=battle,result=nlContentCNativeBeginBattle(stage,mode);
 if(!previous&&!nlContentCDeferOpening)nlContentCApplyOpening();
 return result;
};
if(window.__P2_QA__)window.__P2_QA__.beginBattle=beginBattle;

function mobileEliteRuntimeAudit(){
 let rows=0,axes=0,allFinite=true,costRows=0,timeRows=0,skillTracks=0;
 for(const [id,entry] of MOBILE_ELITE_APPEARANCES){
  const role=MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[id],baseId=MOBILE_TROOPS.baseRuntimeRoleMap?.[role],base=baseId&&MOBILE_TROOPS.units[baseId]?.stats;
  const levels=MOBILE_ELITE.levelStats[id]||[];rows+=levels.length;costRows+=entry.appearance.levels?.length||0;skillTracks+=entry.appearance.skills?.length||0;
  timeRows+=(entry.appearance.levels||[]).every((x,i,a)=>Number.isFinite(x.time)&&x.time>=0&&(!i||x.time>=a[i-1].time))?entry.appearance.levels.length:0;
  for(const row of levels)for(const key of ['leaderAtk','leaderDef','strengthAtk','strengthDef','intellectAtk','intellectDef']){axes++;allFinite=allFinite&&Number.isFinite(row[key])&&Number.isFinite(base?.[key]);}
 }
 return {forces:MOBILE_ELITE_FORCES.size,appearances:MOBILE_ELITE_APPEARANCES.size,levelRows:rows,coefficientAxes:axes,costRows,timeRows,skillTracks,sourceStatsFinite:allFinite};
}
// === WIKI-TROOP-DESCRIPTION-ADAPTER ===
// Parse source normal-attack clauses separately from hero skills and selectable traits.
// Unknown probabilities/coefficients use bounded, labeled offline defaults.
// GDR03: native slot depth; both teams are mirrored only by the renderer.
function gdrRearDepth(unit){return Number(unit.slot)%3;}
function gdrRearPrimary(living){return living.filter(u=>u.hp>0).sort((a,b)=>gdrRearDepth(a)-gdrRearDepth(b)||a.hp-b.hp||a.slot-b.slot)[0]||null;}
function gdrRearLine(living,primary){return primary?living.filter(u=>u.hp>0&&gdrRearDepth(u)===gdrRearDepth(primary)):[];}
function gdrTroopPlanOverrides(p,sourceId){
 switch(String(sourceId)){
  case '182':p.defDown='def';break;
  case '281':p.selfMorale=50;p.moraleGuard=2;p.noMorale=true;break;
  case '298':p.teamMorale=15;p.noMorale=true;break;
 }
 return p;
}
function wikiTroopPlan(source,sourceId=null){
 const f=mobileTextKey(source?.desc||''),p={pattern:'single',kind:null,control:0,moraleLock:0,drain:0,selfMorale:0,teamMorale:0,allMorale:false,oneMorale:false,noMorale:false,burn:0,poison:0,defDown:0,defTurns:2,lowDamage:0,extraMagic:0,cleanse:0,moraleGuard:0,lifeSteal:0,classification:'SIMULATED_SOURCE_TROOP_SEMANTICS'};
 if(!f||source?.npc||source?.type>5)return p;
 if(/tan cong.{0,30}(?:hang ngang|duong ngang)/.test(f))p.pattern='row';
 else if(/(?:tan cong|phap cong|muu cong|chien cong).{0,35}(?:duong thang|hang doc)/.test(f))p.pattern='column';
 else if(/(?:tan cong|muu cong).{0,25}(?:toan dien|toan the dich)/.test(f))p.pattern='all';
 else if(/tan cong.{0,30}(?:hau phuong|hang sau)/.test(f))p.pattern='back';
 const control=f.match(/(\d+)\s*%[^.]{0,75}hon loan/);
 if(control)p.control=Number(control[1])/100;
 else if(/xac suat.{0,65}hon loan/.test(f))p.control=/xac suat cao/.test(f)?.25:.10;
 const lock=f.match(/(\d+)\s*%[^.]{0,75}mat si khi/);if(lock)p.moraleLock=Number(lock[1])/100;
 const self=f.match(/(?:tang|\+)\s*(\d+)\s*(?:diem\s*)?si khi (?:cho )?ban than/);
 if(self)p.selfMorale=Number(self[1]);
 else if(/moi lan tan cong tang 50 (?:diem )?si khi/.test(f))p.selfMorale=50;
 const team=f.match(/moi (?:luot|dot) tang\s*(\d+)?\s*(?:diem )?si khi (?:cho )?(?:phe minh|quan ta|dong doi)/);
 if(team)p.teamMorale=Number(team[1])||20;
 const drain=f.match(/(?:giam|-\s*)\s*(\d+)\s*(?:diem\s*)?si khi/);
 if(drain&&!/ban than khong giam|khong giam si khi/.test(f))p.drain=Number(drain[1]);
 else if(/(?:tan cong giam|giam) si khi (?:quan dich|ke dich|cua tat ca ke dich|cua doi phuong)/.test(f))p.drain=15;
 p.allMorale=/giam.{0,35}si khi.{0,35}(?:tat ca|toan the)|tat ca dich giam/.test(f);
 p.oneMorale=/chi tang si khi (?:don le|don the|1 ke dich)|chi tang si khi cho dich don le/.test(f);
 p.noMorale=/khong (?:lam )?tang si khi (?:cho )?(?:doi phuong|dich|muc tieu)|dich khong tang si khi/.test(f);
 if(/thieu dot/.test(f))p.burn=Number(f.match(/thieu dot[^.]{0,40}(\d+)\s*luot/)?.[1])||2;
 if(/trung doc/.test(f))p.poison=Number(f.match(/trung doc\s*(\d+)\s*luot/)?.[1])||2;
 if(/giam (?:vat phong|muu phong|phong thu)/.test(f)){p.defDown=/muu phong/.test(f)?'mdef':/vat phong/.test(f)?'def':'all';p.defTurns=Number(f.match(/giam (?:vat phong|muu phong|phong thu)[^.]{0,40}(\d+)\s*luot/)?.[1])||2;}
 if(/linh cang it sat thuong cang cao/.test(f))p.lowDamage=.30;
 if(/kem theo sat thuong (?:ke sach|muu luoc)|kem 1 lan phap cong/.test(f))p.extraMagic=.45;
 if(/xoa hieu qua bat loi cua ban than/.test(f))p.cleanse=1;
 if(/ban than khong giam si khi|si khi ban than khong bi anh huong/.test(f))p.moraleGuard=Number(f.match(/(\d+) luot/)?.[1])||2;
 if(/hap huyet|hut hp/.test(f))p.lifeSteal=.10;
 return gdrTroopPlanOverrides(p,sourceId??source?.id);
}
function wikiTroopAction(actor,event,moraleStart){
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.hp<=0||!event||event.actor!==actor.name||event.mode!=='normal'||actor.nlMobileConfusionRedirect||actor.nlMobileElite?.plans?.some(p=>p.pos===0))return false;
 const p=actor.nlMobileTroop?.plan;if(!p)return false;
 const opposing=actor.team==='p'?battle.e:battle.p,allies=actor.team==='p'?battle.p:battle.e,first=(event.hits||[]).find(h=>h.team!==actor.team&&!h.heal&&!h.mobileSourceRedirect);
 const primary=first&&opposing.find(u=>u.slot===first.slot),living=opposing.filter(u=>u.hp>0);
 if(!primary)return false;
 const targets=p.pattern==='all'?living:p.pattern==='row'?living.filter(u=>Math.floor(u.slot/3)===Math.floor(primary.slot/3)):p.pattern==='column'?living.filter(u=>u.slot%3===primary.slot%3):p.pattern==='back'?gdrRearLine(living,primary):living.filter(u=>u===primary);
 const affected=[...new Set([primary,...targets])],done=new Set((event.hits||[]).filter(h=>h.team!==actor.team&&!h.heal&&!h.mobileSourceRedirect).map(h=>h.slot));
 let changed=false;
 for(const u of targets)if(!done.has(u.slot)&&u.hp>0&&actor.hp>0){
  const old=u.morale,h=mobileSingleHit(actor,u,p.kind||'physical',.75,{});
  if(h){event.hits.push({...h,mobileTroopFollowup:true});changed=true;}
  if(p.noMorale||p.oneMorale)u.morale=old;
 }
 if(p.extraMagic&&primary.hp>0&&actor.hp>0){const old=primary.morale,h=mobileSingleHit(actor,primary,'magic',p.extraMagic,{});if(h){event.hits.push({...h,mobileTroopFollowup:true});changed=true;}if(p.noMorale)primary.morale=old;}
 const apply=(u,kind,turns,values,name)=>applyMobileSourceStatus(u,{kind,turns,values,sourceName:name,formulaClassification:'SIMULATED_SOURCE_TROOP_SEMANTICS'});
 for(const u of affected.filter(x=>x.hp>0)){
  if(p.control>0&&p2Random()<p.control)changed=apply(u,MOBILE_CONTROL_STATUS,1,{skipActionChance:1},'Hỗn Loạn binh chủng')||changed;
  if(p.moraleLock>0&&p2Random()<p.moraleLock)changed=apply(u,MOBILE_MORALE_LOCK_STATUS,1,{moraleGainMultiplier:0},'Mất Sĩ Khí binh chủng')||changed;
  if(p.burn)changed=apply(u,MOBILE_SOURCE_BURN,p.burn,{currentTroopLossRatio:.05},'Thiêu Đốt binh chủng')||changed;
  if(p.poison)changed=apply(u,MOBILE_SOURCE_POISON,p.poison,{currentTroopLossRatio:.05},'Trúng Độc binh chủng')||changed;
  if(p.defDown){const keys=p.defDown==='all'?['def','tdef','mdef']:[p.defDown];changed=wikiTimed(u,'troop-def-'+actor.id,p.defTurns,Object.fromEntries(keys.map(k=>['wiki-'+k,-.15])),'harmful')||changed;}
 }
 if(p.drain)for(const u of (p.allMorale?opposing:affected).filter(x=>x.hp>0)){p2Morale(u,-p.drain);changed=true;}
 if(p.selfMorale&&actor.hp>0){p2Morale(actor,Math.max(0,p.selfMorale-Math.max(0,actor.morale-moraleStart)));changed=true;}
 if(p.teamMorale)for(const u of allies.filter(x=>x.hp>0&&x!==actor)){p2Morale(u,p.teamMorale);changed=true;}
 if(p.cleanse)changed=mobileBookCleanse(actor,p.cleanse)>0||changed;
 if(p.moraleGuard)changed=apply(actor,MOBILE_SOURCE_MORALE_IMMUNITY,p.moraleGuard,{},'Nguyệt Hồn binh chủng')||changed;
 if(p.lifeSteal){const n=(event.hits||[]).filter(h=>h.team!==actor.team&&!h.heal&&!h.mobileSourceRedirect).reduce((v,h)=>v+Math.max(0,Number(h.amount)||0),0);if(mobileSourceRestoreFlat(actor,n*p.lifeSteal)>0)changed=true;}
 if(changed){event.description+=' · '+actor.nlMobileTroop.name;event.state=p2Snapshot();battle.log=event.description;}
 return changed;
}
// === END WIKI-TROOP-DESCRIPTION-ADAPTER ===
function mobileTroopCoefficients(u,sourceId,statsOverride=null){
 const source=MOBILE_TROOPS.units[String(sourceId)];if(!u||!source)return u;
 const stats=statsOverride?{...source.stats,...statsOverride}:source.stats;
 for(const [key,target] of Object.entries(MOBILE_TROOP_ATTACK))if(Number.isFinite(u[target]))u[target]=Math.max(1,Math.round(u[target]*stats[key]));
 for(const [key,target] of Object.entries(MOBILE_TROOP_DEFENSE))if(Number.isFinite(u[target]))u[target]=Math.max(1,Math.round(u[target]*stats[key]));
 const classCrit=u.type==='archer'?.10:.04;u.crit=Math.max(0,(Number(u.crit)||0)-classCrit+(Number(stats.critical)||0));
 u.nlMobileTroop={id:String(sourceId),name:source.name,typeName:source.typeName,tier:source.tier,critical:stats.critical,strikeBack:stats.strikeBack,sourceEdition:MOBILE_TROOPS.sourceEdition,plan:wikiTroopPlan(source,sourceId)};return u;
}
function mobileTroopRuntimeProfileAudit(){
 let applied=0,attackDefenseExact=true,criticalExact=true,counterChanceExact=true;
 for(const row of MOBILE_TROOP_ROWS){
  const role=MOBILE_TROOP_ROLES[row.type]||'infantry',baseCrit=role==='archer'?.10:.04;
  const probe={type:role,atk:100,catk:100,matk:100,def:100,tdef:100,mdef:100,crit:baseCrit};
  mobileTroopCoefficients(probe,row.id);const s=row.stats;
  attackDefenseExact=attackDefenseExact&&probe.atk===Math.max(1,Math.round(100*s.strengthAtk))&&
   probe.catk===Math.max(1,Math.round(100*s.leaderAtk))&&probe.matk===Math.max(1,Math.round(100*s.intellectAtk))&&
   probe.def===Math.max(1,Math.round(100*s.strengthDef))&&probe.tdef===Math.max(1,Math.round(100*s.leaderDef))&&
   probe.mdef===Math.max(1,Math.round(100*s.intellectDef));
  criticalExact=criticalExact&&probe.nlMobileTroop?.critical===s.critical&&Math.abs(probe.crit-s.critical)<1e-9;
  counterChanceExact=counterChanceExact&&probe.nlMobileTroop?.strikeBack===s.strikeBack;
  if(probe.nlMobileTroop?.id===row.id)applied++;
 }
 return {profiles:MOBILE_TROOP_ROWS.length,applied,attackDefenseExact,criticalExact,counterChanceExact};
}
function applyMobileTroopProfile(u,team){
 if(!u||team!=='p'||battle?.mode==='cltq'||u.nlClassicWebUnit||game.nlr03?.evolutions?.[u.id])return u;
 const assigned=mobileTroopAssigned(u.id),sourceId=assigned?.id||mobileTroopSourceId(u.troop);
 if(assigned){u.troop=MOBILE_TROOP_ROLES[assigned.type];u.type=u.troop==='spear'?'infantry':u.troop;}
 const elite=mobileEliteAssigned(u.id),eliteData=elite&&MOBILE_ELITE.levelStats[elite.id]?.[elite.level-1],eliteRole=elite&&MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[elite.id];
 const eliteStats=elite&&u.troop===eliteRole?eliteData:null;
 const result=mobileTroopCoefficients(u,sourceId,eliteStats),trait=assigned&&mobileTraitChoice(u.id);
 if(eliteStats)result.nlMobileElite={id:elite.id,name:elite.name,force:elite.forceName,level:elite.level,
  sourceStats:{...eliteStats},criticalRetainedFromStandardTroop:true,strikeBackRetainedFromStandardTroop:true,
  classification:'SOURCE_EXACT_COEFFICIENTS_WITH_NATIVE_P2_ROUNDING',plans:mobileElitePlans(elite.id)};
 if(trait){result.nlMobileTrait={...trait};
   if(trait.name==='Can Đảm')result.nlMobileControlCharges=mobileTraitRate(result,[2,3,5]);
   if(trait.name==='Vững Chắc')result.nlMobileAbsorb=Math.floor((result.maxHp||0)*mobileTraitRate(result,[.09,.15,.24]));
 }
 return result;
}
// A deliberate legacy selection deactivates the Mobile assignment, not the source catalogue.
const mobilePriorWebSelect=nlwB4Select;
nlwB4Select=function(id,tid){
 const s=state(),prior={mobile:s.mobileTroopAssigned[id]||null,r03:game.nlr03?.evolutions?.[id]||null,elite:s.mobileEliteAssigned[id]||null};
 let ok;armyLegacyMutation=true;try{ok=mobilePriorWebSelect(id,tid);}finally{armyLegacyMutation=false;}
 if(ok){archiveArmy(id,prior);delete s.mobileTroopAssigned[id];delete s.mobileEliteAssigned[id];if(game.nlr03?.evolutions)delete game.nlr03.evolutions[id];save();render();}return ok;
};
const mobilePriorR03Evolve=nlr03Evolve;
nlr03Evolve=function(id,tid){
 const s=state(),prior={mobile:s.mobileTroopAssigned[id]||null,web:nlwB4State().assigned[id]||null,elite:s.mobileEliteAssigned[id]||null};
 let ok;armyLegacyMutation=true;try{ok=mobilePriorR03Evolve(id,tid);}finally{armyLegacyMutation=false;}
 if(ok){archiveArmy(id,prior);delete s.mobileTroopAssigned[id];delete s.mobileEliteAssigned[id];delete nlwB4State().assigned[id];save();render();}return ok;
};

const MAPS=NL_CONTENT_C.maps, HERO=new Map(NL_CONTENT_C.heroes.map(h=>[h.id,h]));
const NPC=new Map(), MAP=new Map(MAPS.map(m=>[m.id,m])),MAP_INDEX=new Map(MAPS.map((m,i)=>[m.id,i]));
for(const m of MAPS)m.npcs.forEach((n,i)=>NPC.set(n.id,{map:m,n,index:i}));
// Read valid, unique source NPC IDs only; no save mutation or fake clear.
window.__NL_MOBILE_CLEAR_COUNT__=g=>nlR4MemoRead(g,'mobile-clears',()=>Object.entries(g?.nlContentC?.cleared||{}).filter(([id,won])=>won===true&&NPC.has(id)).length);
// A03/F01/G01: actual campaign progress is distinct from the legacy 28-step
// compatibility band and from map reward receipts. Read only; never grant or repair a save.
function mobileCampaignProgress(g,maps=MAPS,npcs=NPC){
 const standard=maps===MAPS&&npcs===NPC,read=()=>{
 const cleared=g?.nlContentC?.cleared||{},rewarded=g?.nlContentC?.mapsCleared||{};
 const npcCleared=standard?window.__NL_MOBILE_CLEAR_COUNT__(g):Object.entries(cleared).filter(([id,won])=>won===true&&npcs.has(id)).length;
 const mapsCompleted=maps.filter(m=>m.npcs.length>0&&m.npcs.every(n=>npcs.has(n.id)&&cleared[n.id]===true)).length;
 const mapsRewarded=maps.filter(m=>rewarded[m.id]===true).length;
 return {npcCleared,npcTotal:npcs.size,mapsCompleted,mapsRewarded,mapTotal:maps.length,
  campaignComplete:npcs.size>0&&maps.length>0&&npcCleared===npcs.size&&mapsCompleted===maps.length};
 };
 return standard?nlR4MemoRead(g,'mobile-campaign-progress',read):read();
}
window.__NL_MOBILE_CAMPAIGN_PROGRESS__=g=>mobileCampaignProgress(g);
// === I05-I06 SEASON CORE BEGIN ===
// Project-simulated, additive Save v5. No source map, currency or combat resolver changes.
const SEASON_ATTEMPTS=3, SEASON_CHAPTER_SIZE=10;
const SEASON_ROLES=[
 ['infantry','Thiết vệ','Thiết Bích'],['spear','Thương thủ','Liên kích'],
 ['cavalry','Kỵ tướng','Xung phong'],['archer','Cung thủ','Liên Nỏ'],
 ['strategist','Mưu sĩ','Hỏa Công'],['support','Quân sư','Trị liệu']
];
function campaignMapReady(map,level){
 return !!map&&(!Number.isFinite(map.sourceUnlockLevel)||map.sourceUnlockLevel<=level);
}
function campaignGateLabel(map){
 return Number.isFinite(map.sourceUnlockLevel)?String(map.sourceUnlockLevel):'Chưa xác nhận (mô phỏng mở)';
}
// Owner-approved commercial progression correction (2026-12-23).
// Preserve source gates, normal victory XP, all wallets and the shared XP curve.
// Only after EVERY currently accessible map is completed and its native reward
// settled, cover the exact deficit to the nearest unfinished locked map.
function campaignChapterBridgeQuote(s,maps=MAPS){
 const level=s.mobileCommanderLevel,xp=s.mobileCommanderXp;
 if(!Number.isSafeInteger(level)||level<10||level>=440||!Number.isSafeInteger(xp)||xp<0)return null;
 let completed=0,next=null;
 for(const m of maps){
  if(!m.npcs.length)continue;
  const done=m.npcs.every(n=>s.cleared?.[n.id]===true);
  if(campaignMapReady(m,level)){
   if(!done||s.mapsCleared?.[m.id]!==true)return null;
   completed++;
  }else if(!done&&Number.isInteger(m.sourceUnlockLevel)&&m.sourceUnlockLevel<=440&&
    (!next||m.sourceUnlockLevel<next.sourceUnlockLevel))next=m;
 }
 if(!completed||!next)return null;
 let amount=-xp;
 for(let n=level;n<next.sourceUnlockLevel;n++)amount+=100+5*n;
 return amount>0?{amount,fromLevel:level,fromXp:xp,toLevel:next.sourceUnlockLevel,mapId:next.id,classification:'OWNER_APPROVED_CHAPTER_XP_FLOOR'}:null;
}
function campaignChapterBridge(s,maps=MAPS){
 const quote=campaignChapterBridgeQuote(s,maps);
 if(!quote)return null;
 nlItemConsumableApi.advanceCommanderXp(s,quote.amount);
 return {...quote,level:s.mobileCommanderLevel,xp:s.mobileCommanderXp};
}
function campaignGateAudit(maps){
 const pending=maps.slice(),unknown=maps.filter(m=>!Number.isFinite(m.sourceUnlockLevel)).map(m=>m.id);
 let level=10,clears=0,rounds=0,bridgeXp=0;const bridges=[],sim={mobileCommanderLevel:10,mobileCommanderXp:0,cleared:{},mapsCleared:{}};
 while(pending.length){
  const ready=pending.filter(m=>campaignMapReady(m,level)&&m.npcs.length>0);
  if(!ready.length)break;
  for(const m of ready){clears+=m.npcs.length;for(const n of m.npcs){const scale=npcDifficulty(NPC.get(n.id));nlItemConsumableApi.advanceCommanderXp(sim,(30+2*scale)*(n.boss?3:1));sim.cleared[n.id]=true;}nlItemConsumableApi.advanceCommanderXp(sim,300+10*npcDifficulty(NPC.get(m.npcs.at(-1).id)));sim.mapsCleared[m.id]=true;pending.splice(pending.indexOf(m),1);}
  const bridge=campaignChapterBridge(sim,maps);if(bridge){bridges.push(bridge);bridgeXp+=bridge.amount;}
  level=sim.mobileCommanderLevel;rounds++;
 }
 return {classification:'STATIC_GATE_REACHABILITY_NOT_COMBAT_ACCEPTANCE',maps:maps.length,reachable:maps.length-pending.length,
  npcCount:clears,commanderLevel:level,rounds,unknown,bridgeXp,bridges,blocked:pending.map(m=>({id:m.id,required:m.sourceUnlockLevel}))};
}
function contentBudgetDay(previous,current){
 const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
 return ((iso(previous)&&iso(current))||(Number.isSafeInteger(previous)&&Number.isSafeInteger(current)))&&previous>current?previous:current;
}
function seasonSnapshot(g=game,day=dayId()){
 const raw=g?.nlContentC?.season;
 const z=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const number=nat(z.number),wins=number?nat(z.wins):0;
 // Keep the latest observed local day; a backwards device clock must not reopen the daily budget.
 // dayId uses a sortable YYYY-MM-DD key. Retain legacy/non-date test keys as before.
 const budgetDay=contentBudgetDay(z.day,day);
 return {number,wins,totalWins:Math.max(wins,nat(z.totalWins)),bestWins:Math.max(wins,nat(z.bestWins)),
  serial:nat(z.serial),day:budgetDay,attempts:z.day===budgetDay?Math.min(SEASON_ATTEMPTS,nat(z.attempts)):0,
  pending:typeof z.pending==='string'?z.pending:null,rivalWins:Object.fromEntries(SEASON_AI_PROFILES.map(p=>[p.id,Math.min(nat(z.rivalWins?.[p.id]),wins)]))};
}
function seasonHash(text){
 let n=2166136261;
 for(const ch of String(text)){n^=ch.charCodeAt(0);n=Math.imul(n,16777619);}
 return n>>>0;
}
// Six recurrent local rivals. Profiles are deterministic, not network users.
// Growth is a bounded simulated activity budget; no access to the player's inventory.
const SEASON_AI_PROFILES=[
 {id:'white-tiger',name:'Bạch Hổ',style:'pressure',roles:[2,1,0,3,4],slots:[1,3,5,0,8]},
 {id:'azure-dragon',name:'Thanh Long',style:'counter',roles:[0,1,4,3,5],slots:[0,4,8,2,6]},
 {id:'black-tortoise',name:'Huyền Vũ',style:'protect',roles:[0,0,5,4,3],slots:[3,4,5,1,7]},
 {id:'vermillion-bird',name:'Chu Tước',style:'finish',roles:[3,4,2,1,5],slots:[1,3,5,2,7]},
 {id:'qilin',name:'Kỳ Lân',style:'counter',roles:[1,2,0,4,5],slots:[0,3,6,4,8]},
 {id:'flying-eagle',name:'Phi Ưng',style:'pressure',roles:[2,3,3,4,0],slots:[0,2,4,6,8]}
];
function seasonRivalProfile(number,encounter,index=null){
 if(!Number.isSafeInteger(number)||number<1||!Number.isSafeInteger(encounter)||encounter<1)return null;
 const match=Math.max(0,Math.floor((encounter-1)/5)),i=index===null?match%SEASON_AI_PROFILES.length:index;
 const base=SEASON_AI_PROFILES[i];if(!base)return null;
 const cycles=Math.floor(match/SEASON_AI_PROFILES.length);
 const training=Math.min(50,12+Math.min(20,number-1)+Math.min(30,cycles*2)+i);
 const enhancement=Math.min(12,Math.floor(training/4));
 const score=Math.min(3000,600+training*32+i*17);
 return {...base,training,enhancement,score,classification:'PROJECT_SIMULATED_LOCAL_AI'};
}
function seasonGear(role,profile){
 const attackLane=role==='strategist'||role==='support'?'matk':role==='cavalry'||role==='spear'?'catk':'atk';
 const defenseLane=role==='strategist'||role==='support'?'mdef':role==='infantry'?'def':'tdef';
 const rate=Math.min(.10,profile.enhancement*.008);
 return [{slot:'weapon',name:'Vũ khí AI',level:profile.training,enhancement:profile.enhancement,stat:attackLane,rate},
  {slot:'armor',name:'Phòng cụ AI',level:profile.training,enhancement:profile.enhancement,stat:defenseLane,rate}];
}
function seasonApplyGear(unit,gear){
 for(const item of gear||[]){
  if(!['atk','catk','matk','def','tdef','mdef'].includes(item.stat)||!Number.isFinite(unit[item.stat])||!Number.isFinite(item.rate))continue;
  unit[item.stat]=Math.max(1,Math.round(unit[item.stat]*(1+Math.max(0,Math.min(.10,item.rate)))));
 }
 return unit;
}
function seasonLeaderboard(z){
 if(!z.number)return [];
 const encounter=Math.min(Number.MAX_SAFE_INTEGER,z.wins+1);
 const rows=SEASON_AI_PROFILES.map((_,i)=>{const p=seasonRivalProfile(z.number,encounter,i);return {id:p.id,name:p.name,score:p.score,training:p.training,defeats:nat(z.rivalWins?.[p.id]),kind:'AI_OFFLINE'};});
 rows.push({id:'player',name:'Người chơi',score:Math.min(3000,600+Math.min(60,Math.floor(z.wins/5))*40),kind:'PLAYER'});
 return rows.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).map((x,i)=>({...x,rank:i+1}));
}
function seasonPlan(number,encounter){
 if(!Number.isSafeInteger(number)||number<1||!Number.isSafeInteger(encounter)||encounter<1)return null;
 const id='nl-season-'+number+'-'+encounter,seed=seasonHash(id),chapter=Math.floor((encounter-1)/SEASON_CHAPTER_SIZE)+1;
 const rival=encounter%5===0,boss=encounter%SEASON_CHAPTER_SIZE===0;
 // Difficulty reaches the existing P2 ceiling; never scales HP, cost or payouts without bound.
 const scale=Math.min(90,65+Math.min(25,Math.floor((encounter-1)/3))+Math.min(5,number-1));
 const profile=rival?seasonRivalProfile(number,encounter):null;
 const count=rival?5:3+(seed%3),slots=profile?profile.slots:[[1,3,5,0,8],[0,4,8,2,6],[3,4,5,1,7]][seed%3];
 const units=slots.slice(0,count).map((slot,i)=>{
  const r=SEASON_ROLES[profile?profile.roles[i]:(seed+i*5)%SEASON_ROLES.length];
  return {slot,role:r[0],name:(profile?profile.name+' · ':'')+r[1],label:r[1],skill:r[2],
   troops:250+scale*90,gear:profile?seasonGear(r[0],profile):[],provenance:'PROJECT_SIMULATED_SEASON_AI'};
 });
 const reward={silver:Math.floor((350+scale*85)*.4),grain:Math.floor((120+scale*25)*.4)};
 return {kind:'season',id,number,encounter,chapter,seed,rival,boss,scale,units,reward,
  aiStyle:profile?.style||'counter',rivalProfile:profile?{id:profile.id,name:profile.name,training:profile.training,enhancement:profile.enhancement,score:profile.score,classification:profile.classification,roster:units.map(u=>({slot:u.slot,role:u.role,gear:u.gear}))}:null,
  title:'Mùa '+number+' · Vùng '+chapter+' · '+(rival?'Đối thủ AI offline '+profile.name:'Ải '+encounter),
  xp:Math.floor((95+scale*12)*.4),classification:'PROJECT_SIMULATED'};
}
function seasonQuote(){
 const z=seasonSnapshot(),complete=mobileCampaignProgress(game).campaignComplete;
 const plan=z.number?seasonPlan(z.number,z.wins+1):null;
 const safe=!!plan&&['silver','grain'].every(k=>Number.isSafeInteger(game[k])&&game[k]>=0&&Number.isSafeInteger(game[k]+plan.reward[k]));
 const ready=complete&&safe&&!battle&&z.attempts<SEASON_ATTEMPTS&&z.serial<Number.MAX_SAFE_INTEGER&&z.totalWins<Number.MAX_SAFE_INTEGER&&
  nlAState().orders>=1&&game.slots.some(id=>id&&game.hero[id]?.troops>=30);
 return {complete,state:z,plan,ready,leaderboard:seasonLeaderboard(z),newReady:complete&&!battle&&z.number<Number.MAX_SAFE_INTEGER&&z.serial<Number.MAX_SAFE_INTEGER&&z.totalWins<Number.MAX_SAFE_INTEGER&&(!z.number||z.wins>=SEASON_CHAPTER_SIZE)};
}
function startSeason(){
 const q=seasonQuote(),z=q.state;if(!q.newReady)return false;
 state().season={...z,number:z.number+1,wins:0,bestWins:Math.max(z.bestWins,z.wins),pending:null,rivalWins:{}};
 save();render();return true;
}
function startSeasonEncounter(id){
 const q=seasonQuote(),z=q.state,p=q.plan;
 if(!q.ready||!p||p.id!==id)return false;
 const serial=z.serial+1,attempt=p.id+':'+serial;
 const {units,reward,...objective}=p;
 // beginBattle/openObjective own the normal order, grain, HP and P2 pipeline.
 if(!openObjective({...objective,attempt},units,p.scale))return false;
 state().season={...z,serial,attempts:z.attempts+1,pending:attempt};
 save();return true;
}
function settleSeason(o){
 const z=seasonSnapshot(),p=seasonPlan(z.number,z.wins+1);
 if(!p||!mobileCampaignProgress(game).campaignComplete||o.id!==p.id||o.number!==z.number||o.encounter!==p.encounter||
  !z.pending||o.attempt!==z.pending||z.pending!==p.id+':'+z.serial||z.totalWins>=Number.MAX_SAFE_INTEGER)return {};
 if(!['silver','grain'].every(k=>Number.isSafeInteger(game[k])&&game[k]>=0&&Number.isSafeInteger(game[k]+p.reward[k])))return {};
 const wins=z.wins+1;
 const rivalWins={...z.rivalWins};if(p.rivalProfile)rivalWins[p.rivalProfile.id]=nat(rivalWins[p.rivalProfile.id])+1;
 state().season={...z,wins,totalWins:z.totalWins+1,bestWins:Math.max(z.bestWins,wins),pending:null,rivalWins};
 // Seasonal encounters are renewable, order-limited native victories.
 // Count only after the unique pending encounter has been settled.
 trainingVictory();
 // Only native finishBattle credits these values; no replay or separate grant.
 return {...p.reward};
}
// === I05-I06 SEASON CORE END ===

if(MAPS.length!==249||NPC.size!==5063||Object.keys(NL_CONTENT_C.heroAliases).length!==364)throw Error('C source counts');
const MOBILE_CAMPAIGN_TROOP_SOURCE_IDS=new Set();let MOBILE_CAMPAIGN_TROOP_ROWS=0;const MOBILE_CAMPAIGN_TROOP_LINK_ERRORS=[];
for(const mapRow of MAPS)for(const npcRow of mapRow.npcs)for(const unitRow of npcRow.units||[]){
 const sourceId=String(unitRow.sourceTroopId||'');
 if(sourceId&&!MOBILE_TROOPS.units[sourceId])MOBILE_CAMPAIGN_TROOP_LINK_ERRORS.push({mapId:mapRow.id,npcId:npcRow.id,unit:unitRow.name,sourceId});
 if(unitRow.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER'){
  MOBILE_CAMPAIGN_TROOP_ROWS++;
  if(!sourceId||!MOBILE_TROOPS.units[sourceId])MOBILE_CAMPAIGN_TROOP_LINK_ERRORS.push({mapId:mapRow.id,npcId:npcRow.id,unit:unitRow.name,sourceId});
  else MOBILE_CAMPAIGN_TROOP_SOURCE_IDS.add(sourceId);
 }
}
if(MOBILE_CAMPAIGN_TROOP_ROWS!==23944||MOBILE_CAMPAIGN_TROOP_SOURCE_IDS.size!==346||MOBILE_CAMPAIGN_TROOP_LINK_ERRORS.length)
 throw Error('MOBILE_CAMPAIGN_TROOP_LINK_COVERAGE_MISMATCH:'+JSON.stringify({rows:MOBILE_CAMPAIGN_TROOP_ROWS,ids:MOBILE_CAMPAIGN_TROOP_SOURCE_IDS.size,errors:MOBILE_CAMPAIGN_TROOP_LINK_ERRORS.length}));
const MOBILE_TROOP_ACTIVE_SOURCE_IDS=new Set([...MOBILE_CAMPAIGN_TROOP_SOURCE_IDS,...MOBILE_TROOP_SELECTABLE.keys(),
 ...MOBILE_TROOP_ROWS.filter(row=>row.type>=6).map(row=>row.id)]);
const MOBILE_TROOP_TRIAL_IDS=new Set(MOBILE_TROOP_ROWS.filter(row=>!MOBILE_TROOP_ACTIVE_SOURCE_IDS.has(row.id)).map(row=>row.id));
const MOBILE_TROOP_RUNTIME_COVERAGE=Object.freeze({sourceProfiles:Object.keys(MOBILE_TROOPS.units).length,playerSelectableProfiles:MOBILE_TROOP_SELECTABLE.size,
 campaignFormationUnits:MOBILE_CAMPAIGN_TROOP_ROWS,campaignResolvedSourceIds:MOBILE_CAMPAIGN_TROOP_SOURCE_IDS.size,
 campaignUnknownSourceIds:0,campaignMaps:MAPS.length,campaignNpcs:NPC.size,sourceTraitsBound:MOBILE_TROOPS.specials.length,
 sourceCatalogueOnlyProfiles:0,sourceTrialProfiles:MOBILE_TROOP_TRIAL_IDS.size});
for(const h of HERO.values()){
 const {descriptor,gate,silver,provenance,...profile}=h;HEROES[h.id]=profile;P2_SKILLS[h.id]={...descriptor};
}
for(const [id,sourceId] of Object.entries(MOBILE_HERO_SOURCE?.runtimeAliases||{})){
 const profile=HEROES[id],record=MOBILE_HERO_SOURCE.details[sourceId];
 if(profile&&record){profile.mobileSourceId=sourceId;profile.faction=record.faction||profile.faction;}
}
const originalAddExp=addExp;
addExp=function(id,amount){
 const h=game.hero[id],cap=typeof nlClassicGrowthPolicy==='undefined'?40:nlClassicGrowthPolicy.cap(id);
 if(!h||cap<=40)return originalAddExp(id,amount);
 h.xp=nat(h.xp)+Math.max(0,nat(amount));while(h.level<cap&&h.xp>=h.level*90){h.xp-=h.level*90;h.level++;}
};
function state(){
 if(!obj(game.nlContentC))game.nlContentC={};
 const s=game.nlContentC;
 for(const k of ['cleared','mapsCleared','seals','recruits','sealLevels','sealActivations','npcRepeat'])if(!obj(s[k]))s[k]={};
 if(!Array.isArray(s.equippedSeals))s.equippedSeals=[];
 if(!obj(s.mobileTroopAssigned))s.mobileTroopAssigned={};
 if(!obj(s.mobileTroopSlots))s.mobileTroopSlots={};
 if(!obj(s.mobileTroopSwitchReceipts))s.mobileTroopSwitchReceipts={};
 if(!obj(s.mobileTroopLegacy))s.mobileTroopLegacy={};
 if(!obj(s.mobileTroopTraits))s.mobileTroopTraits={};
 for(const k of ['mobileEliteUnlocked','mobileEliteLevels','mobileEliteAssigned','mobileElitePending','mobileEliteSkills'])if(!obj(s[k]))s[k]={};
 if(!['same','quan','diff'].includes(s.mobileEliteNationMode))s.mobileEliteNationMode='same';
 if(!obj(s.mobileTechLevels))s.mobileTechLevels={};
 for(const k of ['mobileHeroRanks','mobileHeroMaterials','mobileHeroRankReceipts','mobileBeautyLevels','mobileBeautyExp','mobileBeautyAssigned'])if(!obj(s[k]))s[k]={};
 s.mobileBeautyPendants=nat(s.mobileBeautyPendants);
 for(const k of ['bookGrades','bookLevels','bookAssigned','horseTiers','horseStars','horseAssigned','etchStacks','etchAssigned'])if(!obj(s[k]))s[k]={};
 for(const k of ['bookFragments','bookExp','horsePoints'])s[k]=nat(s[k]);
 s.mobileTechPoints=nat(s.mobileTechPoints);s.mobileTechTripods=nat(s.mobileTechTripods);
 if(!obj(s.mobileSealLevels))s.mobileSealLevels={};
 if(!obj(s.mobileSealActivations))s.mobileSealActivations={};
 s.chienTich=nat(s.chienTich);s.hoPhu=nat(s.hoPhu);if(!Number.isSafeInteger(game.gold)||game.gold<0)game.gold=0;
 // The immutable ceiling dominates the inferred clear-based lower bound.
 // At cap, re-counting all 5063 NPC records cannot change the result.
 const storedCommander=nat(s.mobileCommanderLevel);
 if(!s.progressionV3Commander){
  s.mobileCommanderLevel=Math.min(440,Math.max(10,storedCommander,Number(nlV3State(game).legacyCommanderFloor)||0));
  s.progressionV3Commander=true;
 }
 nlItemConsumableApi.advanceCommanderXp(s,0);
 // One-time migration for a legitimately exhausted pre-commercial Save.
 // The quote checks canonical NPC clears AND existing map settlement receipts.
 // No repeat reward or currency is issued; existing excess XP is untouched.
 if(s.mobileChapterBridgeV1!==true){
  const migrated=campaignChapterBridge(s);
  if(migrated)s.mobileChapterBridgeMigration=migrated;
  s.mobileChapterBridgeV1=true;
 }
 migrateMobileSeals(s);
 s.version=2;
 const repeatDay=contentBudgetDay(s.repeatDay,dayId());
 if(s.repeatDay!==repeatDay){s.repeatDay=repeatDay;s.npcRepeat={};}
 s.extraFloor=clamp(nat(s.extraFloor),0,NL_CONTENT_C_TOWER.maxFloor-NL_CONTENT_C_TOWER.nativeFloors);s.soul=nat(s.soul);
 return s;
}
// Keep offline Chinh Chiến weeklies in the same Save-v5 content state and
// advance them from existing gameplay actions; task definitions/rewards are SIMULATED.
if(typeof countTask==='function'&&typeof nlItemConsumableApi!=='undefined'&&
   typeof nlItemConsumableApi.recordWeeklyTask==='function'){
 const nlContentCPriorCountTask=countTask;
 countTask=function(key,n=1){
  nlContentCPriorCountTask(key,n);
  const result=nlItemConsumableApi.recordWeeklyTask(game,key,n);
  if(result?.ok&&!result.duplicate)Object.assign(game,result.state);
 };
}
function nlContentCRecordCityResult(result){
 if(!result?.ok||result.duplicate||result.kind!=='build'||typeof countTask!=='function')return false;
 countTask('upgrade');save();return true;
}
const floor=()=>Math.max(0,Math.min(NL_CONTENT_C_TOWER.nativeFloors,nat(game.towerFloor)))+state().extraFloor;

// === D03-VOUCHER-RECRUIT ===
// Source variants are quality/skin names of the original identity, not extra deployable copies.
const D03_VOUCHERS=Object.freeze({
 "mobile-hero-voucher-truong-tinh-thai": {
  "name": "Trương Tinh Thái",
  "sourceId": "3974",
  "q": 6,
  "classification": "SIMULATED_TOKEN_REDEMPTION"
 },
 "mobile-hero-voucher-tao-tiet": {
  "name": "Tào Tiết",
  "sourceId": "3973",
  "q": 6,
  "classification": "SIMULATED_TOKEN_REDEMPTION"
 },
 "mobile-hero-voucher-bo-luyen-su": {
  "name": "Bộ Luyện Sư",
  "sourceId": "3975",
  "q": 6,
  "classification": "SIMULATED_TOKEN_REDEMPTION"
 },
 "mobile-hero-voucher-phi-tuong-lu-bo": {
  "name": "Phi Tướng Lữ Bố",
  "sourceId": "4128",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-khuynh-thanh-dieu-thuyen": {
  "name": "Khuynh Thành Điêu Thuyền",
  "sourceId": "4127",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-anh-kiet-lu-bo": {
  "name": "Anh Kiệt Lữ Bố",
  "sourceId": "4128",
  "q": 7,
  "classification": "SIMULATED_VARIANT_QUALITY"
 },
 "mobile-hero-voucher-dung-tuong-truong-hop": {
  "name": "Dũng Tướng Trương Hợp",
  "sourceId": "4126",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-long-dam-trieu-van": {
  "name": "Long Đảm Triệu Vân",
  "sourceId": "4124",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-hung-ho-chu-thai": {
  "name": "Hùng Hổ Chu Thái",
  "sourceId": "4125",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-xa-than-dien-vi": {
  "name": "Xả Thân Điển Vi",
  "sourceId": "4172",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-au-lan-khuong-duy": {
  "name": "Ấu Lân Khương Duy",
  "sourceId": "3944",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-bach-y-lu-mong": {
  "name": "Bạch Y Lữ Mông",
  "sourceId": "3943",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-than-muu-quach-gia": {
  "name": "Thần Mưu Quách Gia",
  "sourceId": "3971",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-ky-mon-gia-cat": {
  "name": "Kỳ Môn Gia Cát",
  "sourceId": "3969",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-vuong-ta-chu-du": {
  "name": "Vương Tá Chu Du",
  "sourceId": "3970",
  "q": 7,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-luong-tuong-truong-hop": {
  "name": "Lương Tướng Trương Hợp",
  "sourceId": "4126",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-co-dam-trieu-van": {
  "name": "Cô Đảm Triệu Vân",
  "sourceId": "4124",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 },
 "mobile-hero-voucher-ho-than-chu-thai": {
  "name": "Hổ Thần Chu Thái",
  "sourceId": "4125",
  "q": 6,
  "classification": "SOURCE_SKIN_IDENTITY_WITH_SIMULATED_GRANT"
 }
});
// R10: owner-requested local legendary recruitment; no new currency or combat formula.
const NL_R10_LEGENDARY=Object.freeze({"wiki-mobile-hero-007":{"title":"Khai triều Ngụy quốc","commander":240,"tower":120,"maps":["wiki-map-152"],"silver":180000},"wiki-mobile-hero-087":{"title":"Hưng nghiệp Đông Ngô","commander":250,"tower":125,"maps":["wiki-map-95","wiki-map-163"],"silver":180000},"wiki-mobile-hero-133":{"title":"Thủy Kính luận đạo","commander":280,"tower":150,"maps":["wiki-map-184"],"silver":250000},"wiki-mobile-hero-137":{"title":"Âm dương trấn ma","commander":300,"tower":200,"maps":["wiki-map-91","wiki-map-156"],"silver":400000},"wiki-mobile-hero-148":{"title":"Khúc cầm hồi hương","commander":250,"tower":120,"maps":["wiki-map-162"],"silver":120000},"mobile-vng-hero-3973":{"title":"Bách lý truy hồn","commander":280,"tower":175,"maps":["wiki-map-159","wiki-map-168"],"silver":0,"voucherKey":"mobile-hero-voucher-tao-tiet"},"mobile-vng-hero-3974":{"title":"Thương long xuất hải","commander":290,"tower":180,"maps":["wiki-map-164","wiki-map-174"],"silver":0,"voucherKey":"mobile-hero-voucher-truong-tinh-thai"},"mobile-vng-hero-3975":{"title":"Thiên lôi phá trận","commander":320,"tower":220,"maps":["wiki-map-207","wiki-map-208"],"silver":0,"voucherKey":"mobile-hero-voucher-bo-luyen-su"}});
function mobileLegendaryGate(target,id){
 const rule=NL_R10_LEGENDARY[id];if(!rule||!Object.hasOwn(NL_R10_LEGENDARY,id))return null;
 const c=target?.nlContentC||{},commander=nat(c.mobileCommanderLevel),tower=Math.max(0,Math.min(NL_CONTENT_C_TOWER.nativeFloors,nat(target?.towerFloor)))+nat(c.extraFloor);
 const steps=[{label:'Chỉ huy '+rule.commander,done:commander>=rule.commander},
  ...rule.maps.map(mid=>{const map=MAP.get(mid);return {label:'Thắng toàn bộ '+(map?.name||mid),done:!!map&&map.npcs.length>0&&map.npcs.every(n=>c.cleared?.[n.id]===true)};}),
  {label:'Tháp tầng '+rule.tower,done:tower>=rule.tower}];
 return {...rule,steps,ready:steps.every(x=>x.done),classification:'PROJECT_SIMULATED_OWNER_REQUESTED_LEGENDARY_QUEST'};
}
function mobileSettleRecruitVouchers(target,aliases,details,profiles,grant,onlyId=null){
 const c=target?.nlContentC,unlocks=c?.mobileAvatarUnlocks;
 if(!unlocks||!Array.isArray(target.roster)||!target.hero)return [];
 const claims=c.mobileHeroVoucherClaims||(c.mobileHeroVoucherClaims={});
 const ranks=c.mobileHeroRanks||(c.mobileHeroRanks={}),floors=c.mobileHeroGrantFloors||(c.mobileHeroGrantFloors={});
 const results=[];
 for(const [key,v] of Object.entries(D03_VOUCHERS)){
  if(unlocks[key]!==true||claims[key])continue;
  const ids=Object.keys(aliases||{}).filter(id=>String(aliases[id])===v.sourceId&&profiles[id]);
  if(ids.length!==1)continue;
  const id=ids[0],record=details?.[v.sourceId],profile=profiles[id];
  if(onlyId!==null&&id!==onlyId)continue;
  const legendary=mobileLegendaryGate(target,id);
  if(!target.roster.includes(id)&&legendary&&!legendary.ready)continue;
  const available=(record?.growth||[]).map(g=>g.q).filter(Number.isInteger).sort((a,b)=>a-b);
  if(!available.length)continue;
  const rank=available.filter(q=>q<=v.q).at(-1)||available[0],owned=target.roster.includes(id)&&!!target.hero[id];
  const roleBySource={'步兵':'infantry','枪兵':'spear','槍兵':'spear','骑兵':'cavalry','騎兵':'cavalry','弓兵':'archer','文官':'strategist','官文':'strategist'};
  const legal=(record.units||[]).map(x=>roleBySource[x]).filter(Boolean);
  const role=legal.length&&!legal.includes(profile.type)?legal[0]:profile.type;
  if(!owned&&!grant(target,{id,type:role,method:'source-box',silver:0,source:v.classification}))continue;
  const flags=target.heroDevelopment?.heroes?.[id]?.awakening,advanced=target.nlClassicAdvanced?.growth?.[id]?.awakened;
  const migrated=flags?.gold?8:flags?.orange?7:advanced?6:Number.isInteger(profile.mobileStartingQuality)?profile.mobileStartingQuality:available[0];
  const prior=available.filter(q=>q<=(Number.isInteger(ranks[id])?ranks[id]:owned?migrated:available[0])).at(-1)||available[0];
  ranks[id]=Math.max(prior,rank);
  // Voucher quality is a permanent floor, even when the hero is already above it.
  floors[id]=Math.max(Number(floors[id])||available[0],rank);
  claims[key]={heroId:id,sourceId:v.sourceId,rank,classification:v.classification};
  results.push({heroId:id,name:v.name,rank:ranks[id],recruited:!owned});
 }
 return results;
}
// === END D03-VOUCHER-RECRUIT ===
// Source-scoped guide routes: exact stable ID and exact name only. Preserve old adapters.
const NL_TAVERN_GUIDE=[{"id":"wiki-mobile-hero-045","name":"Lưu Thiện","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":500,"recruitFeeSilver":2000},{"id":"wiki-mobile-hero-070","name":"Lưu Phong","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":2000,"recruitFeeSilver":3000},{"id":"wiki-mobile-hero-067","name":"Liêu Hóa","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":5000,"recruitFeeSilver":3000},{"id":"wiki-mobile-hero-042","name":"Giản Ung","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":10000,"recruitFeeSilver":5000},{"id":"wiki-mobile-hero-078","name":"Triệu Thống","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":15000,"recruitFeeSilver":5000},{"id":"wiki-mobile-hero-063","name":"Chu Thương","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":23000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-075","name":"Quan Sách","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":32000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-073","name":"Phí Huy","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":42000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-058","name":"Quan Bình","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":58000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-071","name":"Lý Khôi","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":100000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-072","name":"Mạnh Đạt","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":150000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-064","name":"Mã Đại","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":210000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-060","name":"Trương Bao","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":270000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-054","name":"Mã Lương","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":330000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-047","name":"Ngụy Diên","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":390000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-057","name":"Pháp Chính","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":500000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-051","name":"Từ Thứ","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":580000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-044","name":"Hoàng Trung","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"RENOWN","requiredRenown":700000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-076","name":"Trần Đăng","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":5,"soulCost":100},{"id":"wiki-mobile-hero-161","name":"Vương Doãn","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":10,"soulCost":1000},{"id":"wiki-mobile-hero-062","name":"Y Tịch","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":15,"soulCost":1500},{"id":"wiki-mobile-hero-160","name":"Vương Dị","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":15,"soulCost":2000},{"id":"wiki-mobile-hero-077","name":"Triệu Quảng","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":20,"soulCost":3000},{"id":"wiki-mobile-hero-162","name":"Phan Phượng","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":20,"soulCost":5000},{"id":"wiki-mobile-hero-152","name":"Trương Tú","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":25,"soulCost":7500},{"id":"wiki-mobile-hero-043","name":"Hoàng Nguyệt Anh","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":33,"soulCost":11500},{"id":"wiki-mobile-hero-053","name":"Khương Duy","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":38,"soulCost":13000},{"id":"wiki-mobile-hero-046","name":"Mã Tốc","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":43,"soulCost":15000},{"id":"wiki-mobile-hero-069","name":"Sa Ma Kha","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":48,"soulCost":18000},{"id":"wiki-mobile-hero-050","name":"Trương Phi","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":58,"soulCost":28000},{"id":"wiki-mobile-hero-126","name":"Hoa Đà","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":58,"soulCost":35000},{"id":"wiki-mobile-hero-041","name":"Bàng Thống","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":63,"soulCost":48000},{"id":"wiki-mobile-hero-049","name":"Triệu Vân","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":68,"soulCost":60000},{"id":"wiki-mobile-hero-055","name":"Mã Siêu","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":73,"soulCost":80000},{"id":"wiki-mobile-hero-048","name":"Quan Vũ","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":78,"soulCost":100000},{"id":"wiki-mobile-hero-052","name":"Gia Cát Lượng","realm":"THUC","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-thuc-quoc.html","kind":"TRIAL_TOWER","minFloor":83,"soulCost":120000},{"id":"wiki-mobile-hero-106","name":"Tôn Thiều","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":5,"soulCost":100},{"id":"wiki-mobile-hero-103","name":"Lữ Đại","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":10,"soulCost":400},{"id":"wiki-mobile-hero-110","name":"Đổng Tập","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":15,"soulCost":1500},{"id":"wiki-mobile-hero-092","name":"Chu Trị","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":20,"soulCost":3000},{"id":"wiki-mobile-hero-095","name":"Gia Cát Khác","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":33,"soulCost":11500},{"id":"wiki-mobile-hero-086","name":"Tôn Kiên","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":38,"soulCost":13000},{"id":"wiki-mobile-hero-097","name":"Hoàng Cái","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":43,"soulCost":15000},{"id":"wiki-mobile-hero-105","name":"Tôn Hoàn","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":48,"soulCost":18000},{"id":"wiki-mobile-hero-082","name":"Lỗ Túc","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":53,"soulCost":22000},{"id":"wiki-mobile-hero-079","name":"Cam Ninh","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":58,"soulCost":28000},{"id":"wiki-mobile-hero-080","name":"Chu Thái","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":63,"soulCost":48000},{"id":"wiki-mobile-hero-091","name":"Chu Hoàn","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":68,"soulCost":60000},{"id":"wiki-mobile-hero-083","name":"Lục Tốn","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":73,"soulCost":80000},{"id":"wiki-mobile-hero-090","name":"Chu Du","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":78,"soulCost":100000},{"id":"wiki-mobile-hero-088","name":"Tôn Sách","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"TRIAL_TOWER","minFloor":83,"soulCost":120000},{"id":"wiki-mobile-hero-114","name":"Tôn Hưu","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":500,"recruitFeeSilver":2000},{"id":"wiki-mobile-hero-101","name":"Chu Nhiên","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":5000,"recruitFeeSilver":3000},{"id":"wiki-mobile-hero-117","name":"Tưởng Khâm","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":15000,"recruitFeeSilver":5000},{"id":"wiki-mobile-hero-111","name":"Lăng Tháo","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":32000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-115","name":"Trần Võ","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":42000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-096","name":"Hàn Đương","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":58000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-109","name":"Đinh Phụng","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":78000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-116","name":"Trương Chiêu","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":100000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-094","name":"Gia Cát Cẩn","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":150000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-112","name":"Lăng Thống","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":210000,"recruitFeeSilver":8000},{"id":"wiki-mobile-hero-107","name":"Trình Phổ","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":270000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-099","name":"Phan Chương","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":330000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-100","name":"Từ Thịnh","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":390000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-102","name":"Lục Kháng","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":450000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-098","name":"Lữ Mông","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":580000,"recruitFeeSilver":10000},{"id":"wiki-mobile-hero-084","name":"Thái Sử Từ","realm":"NGO","source":"https://ngoalong.vnggames.com/tin-tuc/huong-dan/cam-nang-ngo-quoc.html","kind":"RENOWN","requiredRenown":700000,"recruitFeeSilver":10000}];
const guideNorm=s=>String(s||'').normalize('NFC').trim().toLocaleLowerCase('vi');
const guideRowsFor=id=>{
 const h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);if(!h)return [];
 const legacy={zhao:'wiki-mobile-hero-049',ma:'wiki-mobile-hero-055',guan:'wiki-mobile-hero-048',zhuge:'wiki-mobile-hero-052',zhang:'wiki-mobile-hero-050',huang:'wiki-mobile-hero-044'};
 return NL_TAVERN_GUIDE.filter(r=>(r.id===id||r.id===legacy[id]||NL_CONTENT_C.heroAliases?.[r.id]===id)&&guideNorm(r.name)===guideNorm(h.name));
};
function guideQuote(id){
 const matches=guideRowsFor(id);
 if(!matches.length)return null;
 const first=matches[0];
 if(matches.some(x=>x.kind!==first.kind||x.soulCost!==first.soulCost||x.minFloor!==first.minFloor||x.requiredRenown!==first.requiredRenown||x.recruitFeeSilver!==first.recruitFeeSilver))return null;
 const tower=first.kind==='TRIAL_TOWER';
 return {id,name:first.name,method:tower?'tower':'renown',stage:0,prestige:first.requiredRenown||0,silver:tower?0:first.recruitFeeSilver||0,soul:first.soulCost||0,tower:first.minFloor||0,source:first.source,realm:first.realm,classification:'GUIDE_20260930',ready:tower?floor()>=first.minFloor&&state().soul>=first.soulCost:String(game.nation).toUpperCase()===first.realm&&game.prestige>=first.requiredRenown};
}
function guideRecruit(id){
 const q=guideQuote(id),h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);if(!q||!h||battle||owned(id)||!q.ready||game.silver<q.silver)return false;
 // Register native descriptors from the same engine, never an independent roster.
 if(typeof nlRecruitCommit!=='function')return false;
 const acquisition=mobileHeroAcquisition({id}),profile=mobileSourceRecruitProfile(h,{...q,acquisition});
 return nlRecruitCommit({id,name:h.name,type:profile.type,method:q.method,stage:0,silver:q.silver,soul:q.soul,source:'GUIDE_20260930',ready:()=>{const now=guideQuote(id);return !!now?.ready&&!owned(id)&&game.silver>=now.silver;},after:()=>mobileSourceRecruitFinalize(q,profile)});
}
// B02: pinned hero 3488, viTiers q1 access, campaign map15/NPC413.
// Retain the existing simulated silver cost; only the acquisition gate changes.
const MOBILE_HERO_NPC_RECRUIT_GATES=Object.freeze({
 'mobile-vng-hero-3488':Object.freeze({npcId:'wiki-m15-ai413',mapName:'Thiên Thủy',npcName:'Mã Hưu',sourceHeroId:'3488',classification:'SOURCE_EXACT_NPC_GATE_SIMULATED_RECRUIT_FEE'})
});
function mobileHeroNpcRecruitGate(h,registry=NPC,cleared=state().cleared){
 const pinned=h&&MOBILE_HERO_NPC_RECRUIT_GATES[h.id],derived=h&&mobileHeroAcquisition(h)?.npcGate;
 const gate=pinned||derived;if(!gate)return null;
 const row=registry.get(gate.npcId);
 return {...gate,ready:!!row&&row.n.name===gate.npcName&&(pinned?String(row.map.sourceId)==='15':row.map.name===gate.mapName)&&cleared?.[gate.npcId]===true};
}
// Build once per canonical identity from pinned source, never from roster order.
const mobileHeroAcquisitionCache=new Map();
const recruitNameKey=v=>String(v||'').normalize('NFC').trim().toLocaleLowerCase('vi').replace(/\s+/g,' ').replace(/\s*[-–—]\s*/g,'-');
const recruitFold=v=>mobileTextKey(recruitNameKey(v));
const recruitMapKey=m=>recruitFold([m.sourceSub,m.name].filter(Boolean).join('-'));
const recruitNpcNameIndex=new Map();
for(const [npcId,row] of NPC){
 const key=recruitFold(row.n.name);
 if(!recruitNpcNameIndex.has(key))recruitNpcNameIndex.set(key,[]);
 recruitNpcNameIndex.get(key).push({npcId,mapName:row.map.name,npcName:row.n.name,mapKey:recruitFold(row.map.name),fullMapKey:recruitMapKey(row.map)});
}
// Explicit offline migration of six retired source map names. The exact NPC
// still wins on the replacement map; otherwise require paid recruitment after
// actual completion of the matching campaign chapter, never an arbitrary stage.
const MOBILE_RETIRED_RECRUIT_MAPS=Object.freeze({
 'luu chuong-vinh an':{mapId:'wiki-map-13',sourceSub:'Lưu Chương',kind:'chapter'},
 'ma dang-tay luong':{mapId:'wiki-map-15',sourceSub:'Mã Đằng',kind:'chapter'},
 'nguy-phan thanh':{mapId:'wiki-map-34',sourceSub:'Ngụy',kind:'renamed'},
 'duong nghi-thon an si':{mapId:'wiki-map-87',sourceSub:'Dương Nghi',kind:'renamed'},
 'vien thuat-huynh duong':{mapId:'wiki-map-8',sourceSub:'Viên Thuật',kind:'chapter'},
 'vien thieu-o sao':{mapId:'wiki-map-17',sourceSub:'Viên Thiệu',kind:'chapter'}
});
function mobileRetiredRecruitGate(mapName,npcName,record,sourceMap,sourceNpc){
 const rule=MOBILE_RETIRED_RECRUIT_MAPS[mapName],map=rule&&MAP.get(rule.mapId);
 if(!map||map.sourceSub!==rule.sourceSub||!map.npcs.length)return null;
 const rows=map.npcs.filter(n=>recruitFold(n.name)===npcName);
 if(rows.length===1)return {npcGate:{npcId:rows[0].id,npcName:rows[0].name,mapName:map.name,sourceHeroId:String(record.id),sourceMap,sourceNpc,
  classification:'SIMULATED_RETIRED_MAP_EXACT_NPC_IDENTITY'}};
 // sourceHidden is a retained wiki flag, not a native unlock restriction. Native readyNpc checks commander level and prior NPC for these playable maps.
 if(rule.kind!=='chapter'||!map.sourceMain)return null;
 return {mapGate:{mapId:map.id,mapName:map.name,sourceMap,sourceNpcName:sourceNpc,sourceHeroId:String(record.id),
  classification:'SIMULATED_RETIRED_MAP_SAME_CHAPTER_COMPLETION'}};
}
function mobileHeroAcquisition(h){
 if(!h?.id)return null;
 if(mobileHeroAcquisitionCache.has(h.id))return mobileHeroAcquisitionCache.get(h.id);
 const record=mobileHeroRecord(h.id);if(!record){mobileHeroAcquisitionCache.set(h.id,null);return null;}
 const first=(record.stages||[]).filter(t=>Number.isInteger(t.q)&&typeof t.access==='string'&&t.access.trim()).sort((a,b)=>a.q-b.q)[0];
 if(!first){mobileHeroAcquisitionCache.set(h.id,null);return null;}
 const voucher=Object.entries(D03_VOUCHERS).find(([key,v])=>v.sourceId===String(record.id)&&v.q===first.q&&v.classification==='SIMULATED_TOKEN_REDEMPTION');
 const voucherOnly=!!voucher&&/^Nhận từ ghép Tín Vật[.!]?$/i.test(first.access.trim());
 const text=first.access.normalize('NFC').trim().replace(/\s+/g,' '),match=text.match(/^Trong phó bản\s+(.+?)\s+đánh bại\s+(.+?)(?:\s*[,，]\s*chiêu mộ trong Tửu Quán)?\s+nhận được[.!。]?$/i);
 let npcGate=null,mapGate=null;
 if(match){
  const mapName=recruitFold(match[1]),npcName=recruitFold(match[2]);
  const candidates=(recruitNpcNameIndex.get(npcName)||[]).filter(r=>r.mapKey&&(mapName===r.fullMapKey||mapName===r.mapKey||mapName.endsWith('-'+r.mapKey)));
  const exact=candidates.filter(r=>r.fullMapKey===mapName||r.mapKey===mapName),pool=exact.length?exact:candidates.filter(r=>r.mapKey.length===Math.max(...candidates.map(x=>x.mapKey.length)));
  if(pool.length===1){const {mapKey,fullMapKey,...candidate}=pool[0];npcGate={...candidate,sourceHeroId:String(record.id),classification:'SOURCE_EXACT_NPC_GATE_SIMULATED_RECRUIT_FEE'};}
  // Current Mobile removed some legacy named NPCs. Require completion of
  // the same unambiguous source map, not an unrelated early campaign stage.
  if(!npcGate){
   const full=MAPS.filter(m=>recruitMapKey(m)===mapName);
   const matches=full.length?full:MAPS.filter(m=>mapName===recruitFold(m.name)||mapName.endsWith('-'+recruitFold(m.name)));
   const main=matches.filter(m=>m.sourceMain&&!m.sourceHidden);
   const map=matches.length===1?matches[0]:main.length===1?main[0]:null;
   if(map)mapGate={mapId:map.id,mapName:map.name,sourceNpcName:match[2],classification:'SIMULATED_MISSING_NPC_SAME_MAP_COMPLETION'};
  }
  if(!npcGate&&!mapGate){const migrated=mobileRetiredRecruitGate(mapName,npcName,record,match[1],match[2]);npcGate=migrated?.npcGate||null;mapGate=migrated?.mapGate||null;}
 }
 const special=/^(?:Nhận khi tìm tại Tửu Quán|Quán rượu)[.!]?$/i.test(text)?'tavern':/Tướng ban đầu, lần đầu đăng nhập nhận/i.test(text)?'starter':/Sinh nhật 10 năm/i.test(text)?'anniversary':/giác ngộ/i.test(text)?'missing-base-awakening':match&&!npcGate&&!mapGate?'missing-campaign-map':null;
 const arena= /Đấu Trường/i.test(text)?text.match(/Thành Chính đạt Lv\s*(\d+)/i):null;
 const renown=text.match(/^Uy danh đạt\s+(\d+(?:[.,]\d{3})*)\s+nhận được[.!。]?$/i),tower=text.match(/^Vượt Tháp Thí Luyện Tầng\s+(\d+)\s+(?:sẽ\s+)?nhận được(?: ở giữa tháp)?[.!。]?$/i);
 const result=Object.freeze({sourceId:String(record.id),quality:first.q,access:first.access,
  method:voucherOnly?'voucher':null,voucherKey:voucherOnly?voucher[0]:null,npcGate,mapGate,special,
  sourceMethod:voucherOnly?'voucher':npcGate?'npc':mapGate?'map-completion':arena?'arena':renown?'renown':tower?'tower':special||'unresolved',
  sourceRenown:renown?Number(renown[1].replace(/[.,]/g,'')):null,sourceTower:tower?Number(tower[1]):null,
  sourceHall:arena?Number(arena[1]):null,
  classification:voucherOnly?'SOURCE_VOUCHER_ROUTE_SIMULATED_REDEMPTION':npcGate?npcGate.classification==='SIMULATED_RETIRED_MAP_EXACT_NPC_IDENTITY'?npcGate.classification:'SOURCE_EXACT_NPC_CANDIDATE':mapGate?mapGate.classification:'SOURCE_ACCESS_TEXT'});
 mobileHeroAcquisitionCache.set(h.id,result);return result;
}
// Existing NPC arena victories finance the offline exchange. Ranking score
// is deliberately independent; no premium currency, no parallel roster.
const MOBILE_ARENA_RECRUIT=Object.freeze({'3531':{level:170,cost:500},'3972':{level:220,cost:750},'3840':{level:240,cost:850},'4083':{level:200,cost:650}});
// Preserve the exact source unlock threshold. Fees are an offline simulation
// using the same 25-credit-per-win currency and the existing two priced anchors.
function mobileArenaRecruitRule(ac){
 if(ac?.sourceMethod!=='arena'||!Number.isSafeInteger(ac.sourceHall)||ac.sourceHall<1||ac.sourceHall>440)return null;
 const pinned=MOBILE_ARENA_RECRUIT[ac.sourceId];
 if(pinned)return pinned.level===ac.sourceHall?pinned:null;
 return {level:ac.sourceHall,cost:Math.max(25,25*Math.ceil((500+5*(ac.sourceHall-170))/25))};
}
function mobileArenaCredits(g=game){
 const earned=25*Math.min(Math.floor(Number.MAX_SAFE_INTEGER/25),nat(g.arenaWins));
 const receipts=Array.isArray(g.nlClassicA?.recruitReceipts)?g.nlClassicA.recruitReceipts:[];
 const spent=[...new Set(receipts.filter(x=>x.method==='arena').map(x=>x.id))].reduce((n,id)=>n+(mobileArenaRecruitRule(mobileHeroAcquisition({id}))?.cost||0),0);
 return Math.max(0,earned-spent);
}
function mobileHeroArenaGate(h){
 const ac=mobileHeroAcquisition(h),rule=mobileArenaRecruitRule(ac);
 if(!rule||ac.sourceHall!==rule.level||ac.sourceMethod!=='arena')return null;
 const commander=state().mobileCommanderLevel,hall=nat(game.nlCity?.levels?.nl_city_hall),credits=mobileArenaCredits();
 return {sourceHall:rule.level,commanderRequired:rule.level,hallRequired:1,commander,hall,credits,cost:rule.cost,
  ready:arenaAvailable()&&hall>=1&&commander>=rule.level&&credits>=rule.cost,
  classification:'SOURCE_ARENA_ROUTE_SIMULATED_COMMANDER_GATE_AND_WIN_CREDITS'};
}
function mobileHeroSourceProgressionGate(h){
 const ac=mobileHeroAcquisition(h);if(!ac)return null;
 const guide=guideQuote(h.id);
 if(ac.mapGate){
  const map=MAP.get(ac.mapGate.mapId);
  return {method:'story',stage:0,prestige:0,tower:0,soul:0,silver:h.silver,mapGate:ac.mapGate,
   ready:!!map&&map.npcs.length>0&&map.npcs.every(n=>state().cleared[n.id]===true),classification:ac.mapGate.classification};
 }
 if(ac.special){
  const stage=Number.isSafeInteger(h.gate)?h.gate:0;
  const unlocked=stage<=0||(typeof nlProgressionGate==='function'?nlProgressionGate(stage):game.cleared.includes(stage));
  if(ac.special==='tavern')return {method:'tavern',stage,prestige:0,tower:0,soul:0,silver:h.silver,ready:unlocked&&(game.buildings.tavern||0)>=1&&nlAState().talkUsed<NL_A_TALK_DAILY,classification:'SIMULATED_SOURCE_TAVERN_SEARCH_EXISTING_QUOTA'};
  if(ac.special==='starter')return {method:'story',stage:0,prestige:0,tower:0,soul:0,silver:0,ready:true,classification:'SIMULATED_SOURCE_STARTER_MANUAL_CLAIM'};
  return {method:'story',stage,prestige:0,tower:0,soul:0,silver:h.silver,ready:unlocked,classification:'SIMULATED_SOURCE_SPECIAL_OFFLINE_PROGRESS_'+ac.special.toUpperCase()};
 }
 if(ac.sourceMethod==='renown'&&Number.isSafeInteger(ac.sourceRenown)&&ac.sourceRenown>=0){
  const realm=guide?.method==='renown'?guide.realm:null;
  return {method:'renown',prestige:ac.sourceRenown,tower:0,soul:0,silver:guide?.method==='renown'?guide.silver:h.silver,realm,
   ready:game.prestige>=ac.sourceRenown&&(!realm||String(game.nation).toUpperCase()===realm),
   classification:'SOURCE_RENOWN_GATE_EXISTING_RECRUIT_FEE'};
 }
 if(ac.sourceMethod==='tower'&&Number.isSafeInteger(ac.sourceTower)&&ac.sourceTower>0){
  const matchingGuide=guide?.method==='tower'&&guide.tower===ac.sourceTower;
  const soul=matchingGuide?guide.soul:nat(h.soulCost),silver=matchingGuide?guide.silver:h.silver;
  return {method:'tower',prestige:0,tower:ac.sourceTower,soul,silver,
   ready:floor()>=ac.sourceTower&&state().soul>=soul,classification:'SOURCE_TOWER_GATE_EXISTING_RECRUIT_FEE'};
 }
 return null;
}
function heroReady(h){if(mobileHeroAcquisition(h)?.method==='voucher')return false;const arena=mobileHeroArenaGate(h);if(arena)return arena.ready;const npcGate=mobileHeroNpcRecruitGate(h);if(npcGate)return npcGate.ready;const progress=mobileHeroSourceProgressionGate(h);if(progress)return progress.ready;return h.towerGate?floor()>=h.towerGate&&state().soul>=h.soulCost:(typeof nlProgressionGate==='function'?nlProgressionGate(h.gate):game.cleared.includes(h.gate));}
function mobileHeroRecruitQuote(h){
 const acquisition=mobileHeroAcquisition(h),npcGate=mobileHeroNpcRecruitGate(h),arenaGate=mobileHeroArenaGate(h),progress=mobileHeroSourceProgressionGate(h);
 const requiresTavern=!!(npcGate||progress?.mapGate)&&/chiêu mộ trong Tửu Quán/i.test(acquisition?.access||'');
 const method=arenaGate?'arena':acquisition?.method==='voucher'?'voucher':requiresTavern?'tavern':npcGate?'story':progress?.method||(h.towerGate?'tower':'story');
 const legendary=mobileLegendaryGate(game,h.id),voucherReady=!!(legendary?.voucherKey&&game.nlContentC?.mobileAvatarUnlocks?.[legendary.voucherKey]===true&&!game.nlContentC?.mobileHeroVoucherClaims?.[legendary.voucherKey]);
 return {id:h.id,name:h.name,faction:h.faction||'',method,stage:npcGate?.npcId||(progress?progress.stage||0:h.gate),
  silver:['voucher','arena'].includes(method)?0:Math.max(progress?.silver??h.silver,legendary?.silver||0),soul:method==='tower'?(progress?.soul??h.soulCost):0,tower:method==='tower'?(progress?.tower??h.towerGate):0,
  prestige:progress?.prestige||0,realm:progress?.realm||null,mapGate:progress?.mapGate||null,sourceProgression:progress,npcGate,arenaGate,acquisition,legendary,voucherReady,ready:(!legendary||legendary.ready)&&(method==='voucher'?voucherReady:heroReady(h)&&(!requiresTavern||((game.buildings.tavern||0)>=1&&nlAState().talkUsed<NL_A_TALK_DAILY))),source:arenaGate?.classification||npcGate?.classification||progress?.classification||h.provenance};
}
// Expose verified Mobile gates on canonical classic/Hero207 identities too.
function mobileCanonicalSourceQuote(id){
 const h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);
 if(!h)return null;
 const ac=mobileHeroAcquisition({id});if(!ac)return null;
 const classic=typeof NL_A_RECRUIT_BY_ID!=='undefined'?NL_A_RECRUIT_BY_ID.get(id):null,legacy=typeof nlHero207Unlock==='function'?nlHero207Unlock(id):null;
 const cost=HERO.get(id)?.silver??(classic?nlARecruitCost(classic):legacy?.silverCost);
 if(!Number.isSafeInteger(cost)||cost<0)return null;
 const candidate={...h,id,silver:cost,gate:h.gate??legacy?.stage??classic?.stage??0};
 const q=mobileHeroRecruitQuote(candidate);
 return q.npcGate||q.arenaGate||q.sourceProgression||q.method==='voucher'?q:null;
}
// Apply the source acquisition rank only on a successful, source-gated recruit.
function mobileSourceRecruitProfile(h,q){
 const record=mobileHeroRecord(q.id),ranks=(record?.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite));
 const quality=mobileHeroEffectiveRank(ranks,q.acquisition?.quality,null)?.q;
 const roles={1:'infantry',2:'spear',3:'cavalry',4:'archer',5:'strategist'},types=mobileHeroTypePolicy(record?.units,h.type,null).types;
 const baseType=Object.keys(roles).find(k=>roles[k]===h.type);
 const type=types.size&&!types.has(Number(baseType))?roles[types.values().next().value]||h.type:h.type;
 return {type,quality};
}
function mobileSourceRecruitFinalize(q,profile){
 const s=state();
 if(q.soul)s.soul-=q.soul;if(q.method==='tavern')nlAState().talkUsed++;s.recruits[q.id]=true;
 if(Number.isInteger(profile.quality)){
  s.mobileHeroRanks[q.id]=Math.max(nat(s.mobileHeroRanks[q.id]),profile.quality);
  if(!obj(s.mobileHeroGrantFloors))s.mobileHeroGrantFloors={};
  s.mobileHeroGrantFloors[q.id]=Math.max(nat(s.mobileHeroGrantFloors[q.id]),profile.quality);
 }
 if(typeof NL_HERO207_BY_ID!=='undefined'&&NL_HERO207_BY_ID.has(q.id))nlHero207Register(q.id);
}
// Whole-catalogue route coverage. Existing paid progression is deliberately
// retained for source clauses that cannot be mapped without guessing.
function mobileRecruitRouteRegistry(){
 return Object.entries(MOBILE_HERO_SOURCE.runtimeAliases).map(([id,sourceId])=>{
  const ac=mobileHeroAcquisition({id}),source=mobileCanonicalSourceQuote(id),guide=guideQuote(id);
  const classic=typeof NL_A_RECRUIT_BY_ID!=='undefined'?NL_A_RECRUIT_BY_ID.get(id):null,
   legacy=typeof nlHero207Unlock==='function'?nlHero207Unlock(id):null,h=HERO.get(id);
  const fallback=classic?{method:classic.method,stage:classic.stage||0,prestige:classic.prestige||0,silver:nlARecruitCost(classic),adapter:'classic'}:
   legacy?{method:'story',stage:legacy.stage,silver:legacy.silverCost,adapter:'hero207'}:
   h?{method:h.towerGate?'tower':'story',stage:h.gate,tower:h.towerGate||0,silver:h.silver,soul:h.soulCost||0,adapter:'mobile'}:null;
  return {id,sourceId,name:mobileHeroRecord(id)?.name||id,access:ac?.access||null,
   sourceMethod:ac?.sourceMethod||'missing',source:source?{method:source.method,stage:source.stage,silver:source.silver,soul:source.soul,tower:source.tower,prestige:source.prestige,npcGate:source.npcGate,arenaGate:source.arenaGate,mapGate:source.mapGate,classification:source.source}:null,
   guide:guide?{method:guide.method,silver:guide.silver,soul:guide.soul,tower:guide.tower,prestige:guide.prestige}:null,
   fallback,classification:source?(String(source.source).startsWith('SIMULATED_')?'SOURCE_ROUTE_OFFLINE_SUBSTITUTION':'SOURCE_ROUTE_ADAPTED'):guide?'GUIDE_ROUTE_ADAPTED':fallback?'EXISTING_PROJECT_SIMULATED_ROUTE':'NO_RUNTIME_ROUTE'};
 });
}
function mobileCanonicalSourceRecruit(id){
 const q=mobileCanonicalSourceQuote(id),h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);
 if(!q?.ready||!h||battle||owned(id)||typeof nlRecruitCommit!=='function')return false;
 if(q.method==='voucher'){
  const next=structuredClone(game),result=mobileSettleRecruitVouchers(next,MOBILE_HERO_SOURCE.runtimeAliases,MOBILE_HERO_SOURCE.details,HEROES,nlRecruitGrant,id);
  if(!result.some(x=>x.heroId===id&&x.recruited))return false;
  Object.assign(game,next);countTask('recruit');log('Chiêu mộ '+h.name+' · Tín Vật đã đủ thử thách.');save();render();return true;
 }
 const profile=mobileSourceRecruitProfile(h,q);
 return nlRecruitCommit({...q,canonicalSource:true,type:profile.type,ready:()=>!!mobileCanonicalSourceQuote(id)?.ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});
}
function recruit(id){
 const h=HERO.get(id),s=state();
 if(battle||!h||owned(id))return false;
 const q=mobileHeroRecruitQuote(h);if(!q.ready)return false;
 if(q.method==='voucher')return mobileCanonicalSourceRecruit(id);
 if(typeof nlRecruitCommit==='function'){
   const hasSource=!!(q.npcGate||q.arenaGate||q.sourceProgression),profile=hasSource?mobileSourceRecruitProfile(h,q):{type:h.type};
   return nlRecruitCommit({...q,canonicalSource:!!mobileCanonicalSourceQuote(id),type:profile.type,ready:()=>mobileHeroRecruitQuote(h).ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});
 }
 if(q.method==='arena')return false;
 if(!payment({silver:q.silver}))return false;
 if(q.soul)s.soul-=q.soul;
 game.roster.push(id);game.hero[id]={level:1,xp:0,troops:160};game.troopModes[id]=h.type;
 s.recruits[id]=true;countTask('recruit');save();render();return true;
}
function family(label){
 const s=String(label||'').toLocaleLowerCase('vi');
 if(/trống|cổ thủ|cổ hiệu|kỳ cổ|cổ vũ|鼓/.test(s))return 'drum';
 if(/vũ nữ|vũ cơ|舞/.test(s))return 'dancer';
 if(/cung|nỏ|xạ|tiễn|pháo|弓|弩/.test(s))return 'archer';
 if(/kỵ|mã|tượng|骑/.test(s))return 'cavalry';
 if(/thương|kích|mâu|枪/.test(s))return 'spear';
 if(/văn|sĩ|sư|pháp|thuật|quan văn|文/.test(s))return 'strategist';
 if(/y quan|hồi phục|hỗ trợ/.test(s))return 'support';
 return 'infantry';
}
function inferredDescriptor(label,role,boss){
 const s=String(label||'Chiến pháp'),l=s.toLocaleLowerCase('vi'),mult=boss?1.6:1.35;
 if(/hồi|trị|cứu|nhân đức|y thuật/.test(l)||role==='support')return {tag:s,pattern:'heal',kind:'magic',mult,healCount:2,bonusMorale:8};
 if(/hoành|hàng ngang|quét/.test(l))return {tag:s,pattern:'row',kind:'tactic',mult:.95};
 if(/xuyên|liên|đột phá/.test(l))return {tag:s,pattern:'column',kind:'tactic',mult:1.05};
 if(/ly gián|li gián|huyễn|loạn|trấn/.test(l))return {tag:s,pattern:'single',kind:'magic',mult,drainMorale:20};
 if(/hỏa|viêm|lửa/.test(l))return {tag:s,pattern:'row',kind:'magic',mult:1.05,apply:'burn',applyChance:.35};
 if(role==='archer')return {tag:s,pattern:'back',kind:'physical',mult};
 return {tag:s,pattern:'single',kind:role==='strategist'?'magic':role==='cavalry'?'tactic':'physical',mult};
}
function mobileTextKey(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('vi').replace(/đ/g,'d');}
// Parse literal Mobile skill morale clauses. Where the Wiki publishes `n+{X}`
// but not X's formula, preserve n and label the bounded project estimate.
// === WIKI-SKILL-MORALE-ADAPTER ===
// The Mobile Wiki exposes fixed morale plus an unresolved {X} in some skills.
// Preserve the fixed source value and apply one bounded, explicitly simulated
// contribution instead of silently dropping the variable component.
const MOBILE_SOURCE_MORALE_VARIABLE_RULE=Object.freeze({classification:'SIMULATED_10_PERCENT_OF_FIXED_AMOUNT_CAPPED_AT_20',rate:.10,cap:20,minimum:1});
function mobileSourceMoraleVariableAmount(amount){
 return Math.min(MOBILE_SOURCE_MORALE_VARIABLE_RULE.cap,Math.max(MOBILE_SOURCE_MORALE_VARIABLE_RULE.minimum,
   Math.round(Math.max(0,amount)*MOBILE_SOURCE_MORALE_VARIABLE_RULE.rate)));
}
function mobileSourceMoraleEffects(description){
 const text=mobileTextKey(description),rows=[],seen=new Set(),explicitRanges=[];
 const subject='(tuong khac(?: cua)? phe ta|cac tuong khac(?: cua)? phe ta|cac dong doi khac|dong doi khac|toan phe ta|ban than|toan phe dich|muc tieu(?: dich)?)';
 const direct=new RegExp(subject+'\\s+(?:se\\s+)?(hoi(?: phuc)?|tang|giam|mat)\\s+(\\d+)(?:\\s*\\+\\s*\\{([^}]+)\\})?\\s+si\\s+khi','g');
 const grant=new RegExp('tang\\s+cho\\s+'+subject+'\\s+(\\d+)(?:\\s*\\+\\s*\\{([^}]+)\\})?\\s+si\\s+khi','g');
 const scopeOf=label=>/tuong khac|dong doi khac/.test(label)?'other-allies':label==='toan phe ta'||label==='doi phe ta'?'allies':label==='ban than'?'self':label==='toan phe dich'?'enemies':'targets';
 const add=(match,subjectLabel,verb,rawAmount,variable)=>{
  const at=match.index||0,key=at+':'+subjectLabel+':'+verb+':'+rawAmount;if(seen.has(key))return;seen.add(key);
  const amount=Number(rawAmount);if(!Number.isSafeInteger(amount)||amount<0||amount>10000)return;
  const start=Math.max(text.lastIndexOf('.',at-1),text.lastIndexOf(';',at-1))+1,context=text.slice(start,at);
  explicitRanges.push([at,at+String(match[0]||'').length]);
  // In "Nếu diệt được mục tiêu sẽ hồi N", the regex can consume
  // "mục tiêu" as a subject. It is the object of the kill clause, so
  // the reward belongs to the caster, conditional on the primary kill.
  const implicitKill=subjectLabel==='muc tieu'&&/neu (?:diet|ha|danh bai) duoc\s*$/.test(context);
  if(implicitKill)subjectLabel='ban than';
  const condition=implicitKill?'TARGET_KILLED':/neu khong(?:\s|,)/.test(context)?'TARGET_SURVIVES':/neu (?:diet|ha) duoc muc tieu/.test(context)?'TARGET_KILLED':'ACTION';
  const simulatedVariableAmount=variable?mobileSourceMoraleVariableAmount(amount):0;
  rows.push({scope:scopeOf(subjectLabel),delta:(verb==='giam'||verb==='mat'?-1:1)*(amount+simulatedVariableAmount),amount,condition,
   variable:variable||null,simulatedVariableAmount,variableClassification:variable?MOBILE_SOURCE_MORALE_VARIABLE_RULE.classification:null,
   classification:variable?'SOURCE_FIXED_PLUS_SIMULATED_MORALE_VARIABLE':'SOURCE_EXACT',sourceText:match[0]});
 };
 // Explicit postposed recipients must be handled before inherited clauses.
 const postposed=/(giam|mat|hoi(?: phuc)?|tang)\s+(\d+)(?:\s*\+\s*\{([^}]+)\})?\s+si\s+khi\s+(toan phe dich|toan phe ta)(?![a-z])/g;
 for(const m of text.matchAll(postposed))add(m,m[4],m[1],m[2],m[3]);
 for(const m of text.matchAll(direct)){
   const at=m.index||0;if(explicitRanges.some(([from,to])=>at<to&&at+m[0].length>from))continue;
   add(m,m[1],m[2],m[3],m[4]);
 }
 for(const m of text.matchAll(grant))add(m,m[1],'tang',m[2],m[3]);
 const teamGrant=/hoi\s+cho\s+doi phe ta\s+(\d+)(?:\s*\+\s*\{([^}]+)\})?\s+si\s+khi/g;
 for(const m of text.matchAll(teamGrant))add(m,'doi phe ta','hoi',m[1],m[2]);
 const implicitCaster=/hoi(?: phuc)?\s+(\d+)(?:\s*\+\s*\{([^}]+)\})?\s+si khi/g;
 for(const m of text.matchAll(implicitCaster)){
  const at=m.index||0;if(explicitRanges.some(([from,to])=>at>=from&&at<to))continue;
  const start=Math.max(text.lastIndexOf('.',at-1),text.lastIndexOf(';',at-1),text.lastIndexOf(',',at-1))+1,prefix=text.slice(start,at);
  if(/(?:phe ta|phe dich|tuong|dong doi|doi phe|muc tieu)/.test(prefix))continue;
  const amount=Number(m[1]);if(!Number.isSafeInteger(amount)||amount<0||amount>10000)continue;
  const simulatedVariableAmount=m[2]?mobileSourceMoraleVariableAmount(amount):0;
  // A subjectless kill reward still belongs to its explicit conditional branch.
  const context=text.slice(Math.max(text.lastIndexOf('.',at-1),text.lastIndexOf(';',at-1))+1,at);
  const condition=/neu khong(?:\s|,)/.test(context)?'TARGET_SURVIVES':/neu (?:diet|ha) duoc muc tieu/.test(context)?'TARGET_KILLED':'ACTION';
  rows.push({scope:'self',delta:amount+simulatedVariableAmount,amount,condition,variable:m[2]||null,
   simulatedVariableAmount,variableClassification:m[2]?MOBILE_SOURCE_MORALE_VARIABLE_RULE.classification:null,
   classification:'DERIVED_SOURCE_IMPLICIT_SKILL_CASTER',sourceText:m[0]});
  explicitRanges.push([at,at+m[0].length]);
 }
 const drainHighest=/giam\s+tat ca\s+si\s+khi\s+cua\s+(?:tuong\s+)?dich\s+si\s+khi\s+cao\s+nhat/;
 const drainAll=text.match(drainHighest);
 if(drainAll)rows.push({scope:'highest-morale-enemy',delta:null,amount:null,condition:'ACTION',variable:null,
   simulatedVariableAmount:0,variableClassification:null,classification:'SOURCE_EXACT',mode:'DRAIN_CURRENT_MORALE',sourceText:drainAll[0]});
 // Mobile Wiki often omits the subject on the clause immediately following a
 // damage clause (for example, “toàn phe địch chịu 52% Mưu Công, giảm 10 sĩ
 // khí”). Inherit only an explicit target phrase from the closest preceding
 // comma-delimited source clause; never guess a team from the skill role tag.
 const scopeCue=clause=>{
  if(/toan phe dich/.test(clause))return 'enemies';
  if(/dich(?: tren)? hang(?: thang| doc| ngang)|muc tieu|cac muc tieu|ke dich|tuong dich/.test(clause))return 'targets';
  if(/cac tuong khac(?: cua)? phe ta|tuong khac(?: cua)? phe ta/.test(clause))return 'other-allies';
  if(/toan phe ta/.test(clause))return 'allies';
  if(/ban than/.test(clause))return 'self';
  return null;
 };
 let inheritedScope=null;
 for(const clause of text.matchAll(/[^,.;]+/g)){
  const cue=scopeCue(clause[0]);if(cue)inheritedScope=cue;
  if(!inheritedScope)continue;
  const bare=/(hoi(?: phuc)?|tang|giam|mat)\s+(\d+)(?:\s*\+\s*\{([^}]+)\})?\s+si\s+khi/g;
  for(const m of clause[0].matchAll(bare)){
   const at=clause.index+m.index;
   if(explicitRanges.some(([from,to])=>at>=from&&at<to))continue;
   const amount=Number(m[2]);if(!Number.isSafeInteger(amount)||amount<0||amount>10000)continue;
   const prefix=text.slice(Math.max(text.lastIndexOf('.',at-1),text.lastIndexOf(';',at-1))+1,at);
   const condition=/neu khong(?:\s|,)/.test(prefix)?'TARGET_SURVIVES':/neu (?:diet|ha) duoc muc tieu/.test(prefix)?'TARGET_KILLED':'ACTION';
   const key=at+':'+inheritedScope+':'+m[1]+':'+m[2];if(seen.has(key))continue;seen.add(key);
   const simulatedVariableAmount=m[3]?mobileSourceMoraleVariableAmount(amount):0;
   rows.push({scope:inheritedScope,delta:(m[1]==='giam'||m[1]==='mat'?-1:1)*(amount+simulatedVariableAmount),amount:Number(m[2]),condition,
    variable:m[3]||null,simulatedVariableAmount,variableClassification:m[3]?MOBILE_SOURCE_MORALE_VARIABLE_RULE.classification:null,
    classification:m[3]?'SOURCE_FIXED_PLUS_SIMULATED_MORALE_VARIABLE':'SOURCE_EXACT',sourceText:m[0]});
  }
 }
 return rows;
}
// === END WIKI-SKILL-MORALE-ADAPTER ===
// === WIKI-SHARED-STATUS-ADAPTER ===
function wikiExtraSourceApplications(skill,effects,existing){
 const rows=[],done=new Set(existing.map(x=>x.sourceId)),f=mobileTextKey(skill?.desc||'');
 const spec={
  '27':{kind:MOBILE_SOURCE_CONFUSION,values:{}},
  '28':{values:n=>({wikiDamage:n,'wiki-def':-n,'wiki-tdef':-n,'wiki-mdef':-n})},
  '38':{values:n=>({wikiHealthyDamage:n})},
  '44':{values:n=>({wikiCounterAny:n})},
  '53':{values:n=>({wikiConfusionResist:n})},
  '56':{stack:true,values:n=>({wikiDamage:n})},
  '63':{values:n=>({wikiLowerDamage:n})},
  '64':{values:n=>({wikiHigherDamage:n})},
  '57':{values:n=>({wikiExecuteBelow:n})},
  '59':{values:()=>({wikiExtraHits:1})},
  '60':{values:n=>({wikiNormalMagic:n,moraleGainMultiplier:0})},
  '61':{values:n=>({wikiNormalTactic:n,moraleGainMultiplier:0})},
  '62':{values:n=>({wikiNormalPhysical:n,moraleGainMultiplier:0})},
  '66':{values:n=>({wikiLastLife:n})},
  '69':{values:()=>({wikiKillMorale:25})},
  '171':{kind:MOBILE_SOURCE_TURN_MORALE,values:()=>({})},
  '71':{stack:true,values:n=>({'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '72':{values:n=>({wikiHitCapRatio:n})},
  '75':{stack:true,values:()=>({wikiTrampleStack:1})},
  '76':{control:true,values:{}},
  '79':{values:n=>({'wiki-def':-n,'wiki-tdef':-n,'wiki-mdef':-n})},
  '80':{values:n=>({wikiDamage:n})},
  '81':{values:n=>({'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '84':{values:()=>({wikiPreCleanse:1})},
  '85':{kind:MOBILE_SOURCE_CONFUSION,values:{},clearOnDamage:true},
  '89':{values:()=>({wikiMoraleGuard:1})},
  '93':{values:n=>({wikiControlledBonus:n})},
  '94':{values:n=>({wikiDecayAttack:n})},
  '95':{values:n=>({wikiLateAttack:n})},
  '96':{instant:'instant-cleanse-limited',values:()=>({count:1})},
  '97':{instant:'instant-cleanse-limited',values:()=>({count:2})},
  '98':{instant:'instant-dispel-limited',values:()=>({count:2})},
  '133':{values:n=>({oneLifeRecovery:n})},
  '159':{values:()=>({supplyMarker:1})},
  '199':{values:()=>({bodyguard:1})},
  '200':{values:()=>({bodyguardShare:.50})},
  '82':{instant:'instant-cleanse-morale-team',values:()=>({cleanseMorale:15})},
  '247':{stack:true,values:n=>({severePoisonMagicRatio:n})},
  '249':{instant:'instant-dot-detonation',values:()=>({detonationSourceId:'247',detonationCount:1})},
  '251':{instant:'instant-dot-detonation',values:()=>({detonationSourceId:'22',detonationCount:1})},
  '252':{instant:'instant-dot-detonation',values:()=>({detonationSourceId:'68',detonationCount:1})},
  '317':{values:n=>({moraleGainMultiplier:0,teamPeriodicDamageRatio:n})},
  '138':{values:n=>({lowTroopDefense:n})},
  '148':{values:n=>({damageToAttackRatio:n})},
  '150':{values:n=>({damagePerTargetDebuff:n})},
  '156':{values:n=>({'wiki-tdef':n})},
  '158':{values:n=>({undamagedTurnAttack:n})},
  '165':{values:n=>({alternatingAttackDefense:n})},
  '166':{values:n=>({defensePerReceivedHit:n})},
  '175':{values:n=>({'wiki-atk':n,'wiki-catk':n,'wiki-matk':n,'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '179':{values:n=>({defenseLossPerDebuff:n})},
  '182':{stack:true,values:n=>({wikiDamage:-n})},
  '183':{values:n=>({excessMoraleDamage:n})},
  '185':{values:n=>({shieldBreakBonus:n})},
  '188':{values:()=>({preActionDispel:1})},
  '191':{values:n=>({undamagedTurnAttack:n})},
  '196':{kind:MOBILE_LIFESTEAL_STATUS,values:n=>({lifestealDamageMultiplier:n})},
  '204':{values:n=>({consecutiveSkillAttack:n})},
  '211':{values:n=>({extraReceivedTroopLoss:n})},
  '214':{stack:true,values:n=>({'wiki-atk':n})},
  '222':{values:n=>({cleanAttackDefense:n})},
  '227':{kind:MOBILE_NO_BUFFS_STATUS,values:{}},
  '230':{values:n=>({troopRatioPierce:n})},
  '232':{values:n=>({'wiki-catk':n})},
  '236':{values:n=>({teamDamageHeal:n})},
  '239':{values:n=>({attackPerBeneficial:n})},
  '240':{values:n=>({skillDamagePenalty:n})},
  '241':{values:n=>({lowTroopAttackPenalty:n})},
  '242':{values:n=>({criticalChanceReduction:n})},
  '243':{values:n=>({'wiki-atk':-n,'wiki-catk':-n,'wiki-matk':-n,'wiki-def':-n,'wiki-tdef':-n,'wiki-mdef':-n})},
  '250':{stack:true,values:n=>({'wiki-matk':n,'wiki-mdef':n})},
  '258':{values:n=>({fullTroopAttackAndTaken:n})},
  '262':{values:()=>({moraleCostControlThreshold:100})},
  '270':{stack:true,values:n=>({'wiki-atk':n,'wiki-catk':n,'wiki-matk':n,'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '271':{values:n=>({wikiLowerDamage:n})},
  '286':{values:()=>({bountyStealMorale:15})},
  '287':{stack:true,values:n=>({'wiki-atk':n,'wiki-catk':n,'wiki-matk':n,'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '295':{values:()=>({preserveSleepFear:1})},
  '297':{values:()=>({tauntDamageException:1})},
  '306':{values:n=>({lowTroopAttackPenalty:n})},
  '318':{values:n=>({normalLostTroopRecovery:n})},
  '39':{instant:'instant-morale-steal',values:()=>({})},
  '87':{values:()=>({extraHitsAgainstImmunity:1})},
  '209':{values:()=>({})},
  '221':{instant:'pre-hit-moon-soul-break',values:()=>({})},
  '36':{values:n=>({reflectReceivedDamageRatio:n})},
  '40':{instant:'instant-restore-troops',values:n=>({restoreMaxTroopsRatio:n})},
  '90':{instant:'instant-dispel-limited',values:()=>({count:1})},
  '162':{instant:'instant-dispel-all',values:()=>({})},
  // D02: shared source status variants; unknown magnitudes are SIMULATED.
  '101':{values:n=>({d02Counter:n})},
  '104':{values:n=>({d02TeamAttack:n})},
  '106':{kind:'mobile-source-sleep',values:n=>({d02SleepChance:n}),scope:'targets'},
  '107':{kind:'mobile-source-one-hit-shield',values:{}},
  '109':{values:n=>({d02CurrentHeal:n})},
  '110':{values:n=>({d02HitHeal:n})},
  '112':{values:n=>({d02FearResist:n})},
  '113':{values:n=>({d02FreezeResist:n})},
  '125':{values:n=>({d02DelayedAttack:n})},
  '128':{values:n=>({d02BurnAttackerReduction:n})},
  '129':{values:n=>({wikiUndispellableReduction:n})},
  '131':{scope:'allies',values:n=>({'wiki-atk':n,'wiki-catk':n,'wiki-matk':n,'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '134':{values:n=>({'wiki-mdef':-n})},
  '136':{values:n=>({wikiHealthSplit:n})},
  '139':{values:n=>({wikiOnHitMorale:Math.max(1,Math.round(n*100))})},
  '140':{values:n=>({'wiki-catk':n})},
  '141':{values:n=>({'wiki-matk':n})},
  '142':{values:n=>({'wiki-atk':-n,'wiki-catk':-n,'wiki-matk':-n})},
  '144':{kind:'mobile-source-defense-per-buff',values:n=>({defenseBonusPerBeneficialEffect:n,defenseBonusCap:.6})},
  '145':{kind:'mobile-source-turn-morale',values:n=>({moralePerTurn:Math.max(1,Math.round(n*100))})},
  '146':{values:()=>({d02ControlCharges:2})},
  '147':{values:n=>({d02BurnTickTaken:n})},
  '149':{values:n=>({wikiControlledBonus:n})},
  '151':{values:n=>({'wiki-atk':n})},
  '153':{values:n=>({'wiki-mdef':n})},
  '154':{values:n=>({d02TurnAttack:n})},
  '157':{values:n=>({d02CleanseHeal:n})},
  '161':{values:n=>({fullTroopAttackAndTaken:n})},
  '163':{stack:true,values:n=>({d02IncomingLayer:n})},
  '164':{values:n=>({d02DebuffAttackLoss:n})},
  '167':{stack:true,values:n=>({'wiki-matk':n})},
  '168':{values:n=>({wikiPierce:n})},
  '169':{values:n=>({d02LowAttack:n})},
  '170':{values:n=>({'wiki-def':n})},
  '173':{values:n=>({d02DecayDefense:n})},
  '180':{values:n=>({d02ControlResist:n})},
  '186':{values:n=>({defenseLossPerDebuff:n})},
  '190':{values:n=>({d02MaxHeal:n})},
  '195':{values:n=>({d02TeamAttack:n,d02TeamDefense:n})},
  '197':{kind:'mobile-source-no-heal',values:{}},
  '201':{values:n=>({criticalChanceAdd:n})},
  '202':{values:n=>({d02MoraleGain:n})},
  '203':{values:n=>({d02MoraleLossReduction:n})},
  '205':{stack:true,values:n=>({'wiki-matk':n})},
  '207':{values:n=>({d02DirectHeal:n})},
  '208':{values:n=>({incomingHealingMultiplier:1+n})},
  '215':{values:n=>({d02DirectHeal:n})},
  '217':{values:n=>({d02DirectHeal:n})},
  '218':{values:n=>({wikiDamage:-n})},
  '219':{values:n=>({skillDamagePenalty:n})},
  '220':{kind:'mobile-source-immunity',values:()=>({d02CleanseOnApply:1})},
  '223':{values:n=>({d02MoraleGain:-n})},
  '224':{values:n=>({d02MoraleGain:-n})},
  '225':{values:n=>({shieldBreakBonus:n})},
  '226':{values:n=>({shieldBreakBonus:n})},
  '228':{kind:'mobile-book-break2',values:{}},
  '231':{scope:'enemies',values:n=>({'wiki-atk':-n,'wiki-catk':-n,'wiki-matk':-n,'wiki-def':-n,'wiki-tdef':-n,'wiki-mdef':-n})},
  '233':{values:n=>({alternatingAttackDefense:n})},
  '234':{values:n=>({'wiki-tdef':-n})},
  '235':{values:n=>({d02MoraleLossReduction:n})},
  '244':{values:n=>({'wiki-catk':n,'wiki-tdef':n})},
  '245':{values:n=>({'wiki-atk':n,'wiki-def':n})},
  '246':{values:n=>({'wiki-matk':n,'wiki-mdef':n})},
  '248':{values:n=>({d02DotAttackerTaken:n})},
  '253':{values:n=>({'wiki-catk':n,'wiki-tdef':n})},
  '254':{values:n=>({'wiki-atk':n,'wiki-def':n})},
  '255':{values:n=>({'wiki-matk':n,'wiki-mdef':n})},
  '256':{stack:true,values:n=>({wikiDamage:n})},
  '259':{values:n=>({d02InfantryDefense:n})},
  '260':{values:n=>({d02ArcherAttack:n})},
  '261':{values:n=>({wikiPierce:n})},
  '273':{values:n=>({d02SingleSkill:n})},
  '274':{values:n=>({d02LineSkill:n})},
  '275':{scope:'allies',values:n=>({d02AllSkill:n})},
  '276':{values:n=>({d02AllSkillResist:n})},
  '277':{values:n=>({d02LineSkillResist:n})},
  '278':{values:n=>({d02AllSkillResist:n})},
  '280':{stack:true,values:n=>({'wiki-atk':-n,'wiki-def':-n})},
  '281':{stack:true,values:n=>({'wiki-atk':n,'wiki-def':n})},
  '282':{values:n=>({'wiki-def':-n})},
  '283':{values:n=>({'wiki-atk':-n})},
  '284':{values:n=>({'wiki-catk':-n})},
  '285':{values:n=>({'wiki-matk':-n})},
  '288':{values:n=>({d02VsCavalry:n})},
  '289':{values:n=>({d02VsArcher:n})},
  '290':{values:n=>({d02VsSpear:n})},
  '291':{values:n=>({d02VsInfantry:n})},
  '292':{values:n=>({d02PoisonTickResist:n})},
  '293':{values:n=>({d02DesertionResist:n})},
  '299':{values:n=>({d02LowHitHeal:n})},
  '304':{values:n=>({'wiki-atk':-n,'wiki-catk':-n,'wiki-matk':-n,'wiki-def':-n,'wiki-tdef':-n,'wiki-mdef':-n})},
  '305':{kind:'mobile-source-skill-silence',values:{}},
  '307':{values:n=>({'wiki-atk':n,'wiki-catk':n,'wiki-matk':n,'wiki-def':n,'wiki-tdef':n,'wiki-mdef':n})},
  '308':{kind:'mobile-source-max-hp-shield',values:n=>({maxHpShieldRatio:n})},
  '309':{values:()=>({d02ControlCharges:2})},
  '310':{values:n=>({d02LowTakenReduction:n})},
  '311':{values:n=>({d02LowAttack:n})},
  '313':{values:n=>({wikiDamage:n})},
  '314':{values:n=>({wikiTaken:-n})},
  '315':{values:n=>({wikiPierce:n})},
  '316':{values:n=>({'wiki-matk':n})},
  '320':{values:n=>({d02LowTurnAttack:n})}
 };
 for(const ef of effects||[]){
  const id=String(ef.id),rule=spec[id],source=MOBILE_BUFFS.records?.[id];
  if(!rule||!source||done.has(id))continue;
  const detail=mobileTextKey(ef.detail||''),name=mobileTextKey(source.name),at=f.indexOf('['+name+']'),context=at>=0?f.slice(Math.max(0,at-110),at+150):'';
  const pct=detail.match(/(\d+(?:[.,]\d+)?)\s*%/)||context.match(/(?:tang|giam|toi da|thap hon|khong vuot qua)\s*(\d+(?:[.,]\d+)?)\s*%/),
    rawControlledMultiplier=id==='93'?detail.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/):null;
  let n=pct?clamp(Number(pct[1].replace(',','.'))/100,0,id==='93'?1:.95):.15,
    controlledFormula=null,controlledValueEvidence=null,controlledUnresolved=[];
  if(id==='93'){
    if(pct){
      n=Number(pct[1].replace(',','.'))/100;
      controlledFormula='SOURCE_EXACT_PERCENT_TO_CONTROLLED_TARGET_DAMAGE_BONUS';
      controlledValueEvidence={classification:'SOURCE_EXACT_EFFECT_PERCENT',sourceDetail:ef.detail,sourceValue:Number(pct[1].replace(',','.')),unit:'percent_attack_bonus_when_target_controlled'};
    }else if(rawControlledMultiplier){
      const observed=Number(rawControlledMultiplier[1].replace(',','.'));
      n=Math.max(0,observed-1);
      controlledFormula='SIMULATED_SOURCE_DETAIL_AS_CONTROLLED_TARGET_DAMAGE_MULTIPLIER';
      controlledValueEvidence={classification:'SOURCE_VALUE_OBSERVED_SEMANTICS_UNKNOWN',sourceEffectId:id,sourceDetail:ef.detail,
        sourceValue:observed,sourceUnit:'unpublished',simulatedAttackBonus:n,simulatedInterpretation:`${observed}x attack component against controlled targets`};
      controlledUnresolved=['SOURCE_CONTROLLED_DAMAGE_MULTIPLIER_UNIT_NOT_PUBLISHED'];
    }else{
      n=.15;controlledFormula='SIMULATED_DEFAULT_15_PERCENT_CONTROLLED_TARGET_ATTACK_BONUS';
      controlledValueEvidence={classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:id,defaultAttackBonus:n};
      controlledUnresolved=['SOURCE_CONTROLLED_DAMAGE_BONUS_NOT_PUBLISHED'];
    }
  }
  const sourceUndispellable=id==='209'||!!source.und||/khong the giai tru/.test(context);
  const fearChance=id==='85'?(detail.match(/(?:ti le|xac suat)\s*(\d+(?:[.,]\d+)?)\s*%/)||context.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:khien|co hoi|ti le)/)):null,
    fearPvpChance=id==='85'?f.match(/chien dau voi nguoi choi khac[^)]*?xac suat la\s*(\d+(?:[.,]\d+)?)\s*%/):null,
    fearApplicationChance=fearChance?clamp(Number(fearChance[1].replace(',','.'))/100,0,1):1,
    fearPvpApplicationChance=fearPvpChance?clamp(Number(fearPvpChance[1].replace(',','.'))/100,0,1):fearApplicationChance;
  const stackedConfusion=id==='75'?f.match(/cong don\s+(\d+)\s+tang[\s\S]{0,80}?\[hon loan\]\s*(\d+)\s*luot/):null,
    stackTrigger=stackedConfusion?{sourceId:'2',sourceName:MOBILE_BUFFS.records?.['2']?.name||'Hỗn Loạn',
      kind:MOBILE_CONTROL_STATUS,turns:clamp(Number(stackedConfusion[2])||1,1,31),
      dispelPolicy:MOBILE_BUFFS.records?.['2']?.und?'unremovable':'removable',
      formulaClassification:'SOURCE_EXACT_STACK_THRESHOLD_AND_CONTROL'}:null;
  const turns=clamp(Number((detail.match(/(\d+)\s*luot/)||context.match(/duy tri\s*(\d+)\s*luot/))?.[1])||2,1,31);
  const polarity=source.type==='debuff'?'harmful':'beneficial',scope=/toan phe ta/.test(context)?'allies':/toan phe dich/.test(context)?'enemies':/dong doi khac/.test(context)?'other-allies':/ban than|tu than/.test(context)?'self':polarity==='harmful'?'targets':'self';
  // IDs 90/162 are instant commands, not beneficial status objects. Match
  // explicit source rows and avoid duplicating an already mapped dispel.
  if(['90','162'].includes(id)&&[...existing,...rows].some(app=>String(app.mechanic||'').startsWith('instant-dispel')&&(app.scope==='targets'||app.scope==='enemies')))continue;
  const kind=rule.kind||'mobile-wiki-source-'+id;
  if(!NL_GAME_DATA.statusEffects.effects[kind])NL_GAME_DATA.statusEffects.effects[kind]={duration:1,polarity,dispelPolicy:sourceUndispellable?'undispellable':'removable',stackingPolicy:'replace-duration',expirePhase:rule.control?'owner-action':'round-end',removeAfterOwnAction:!!rule.control,...(rule.control?{skipActionChance:1}:{})};
  let values=typeof rule.values==='function'?rule.values(n):rule.values,sourceMagnitude=id==='93'?(pct?Number(pct[1].replace(',','.')):rawControlledMultiplier?Number(rawControlledMultiplier[1].replace(',','.')):null):null,
    valueEvidence=id==='93'?controlledValueEvidence:null,formulaClassification=id==='93'?controlledFormula:id==='85'?'SOURCE_EXACT_RANDOM_ALLY_CONTROL_WITH_CLEAR_ON_DAMAGE':stackTrigger?'SOURCE_EXACT_STACK_THRESHOLD_AND_CONTROL_WITH_SIMULATED_RESET':'SIMULATED_SOURCE_SEMANTICS_SCOPE_AND_MISSING_MAGNITUDE',
    unresolvedMechanics=id==='93'?controlledUnresolved:id==='85'?[...(!fearChance?['SOURCE_FEAR_APPLICATION_CHANCE_NOT_PUBLISHED']:[]),...(!fearPvpChance?['SOURCE_FEAR_PVP_CHANCE_NOT_PUBLISHED']:[])]:[];
  if(id==='171'){
    const rawMorale=detail.match(/^(\d+(?:[.,]\d+)?)/),parsed=rawMorale?Number(rawMorale[1].replace(',','.')):null,
      moralePerTurn=Number.isFinite(parsed)&&parsed>0?Math.floor(parsed):5;
    values={moralePerTurn};sourceMagnitude=parsed;formulaClassification=rawMorale?'SOURCE_MORALE_MAGNITUDE_WITH_SIMULATED_POINT_UNIT_PER_OWNER_TURN':'SIMULATED_DEFAULT_5_MORALE_POINTS_PER_OWNER_TURN';
    valueEvidence=rawMorale?{classification:'SOURCE_EXACT_MAGNITUDE_WITH_SIMULATED_UNIT',sourceEffectId:'171',sourceDetail:ef.detail,sourceValue:parsed,unit:'unpublished',simulatedInterpretation:'morale points restored once after each affected unit action'}:
      {classification:'SIMULATED_DEFAULT_FROM_SOURCE_DESCRIPTION',sourceEffectId:'171',defaultMoralePerOwnerTurn:moralePerTurn};
    unresolvedMechanics=['SOURCE_MORALE_DETAIL_UNIT_UNPUBLISHED'];
  }
  if(['133','159','199','200'].includes(id)){
   if(id==='133')values={oneLifeRecovery:pct?clamp(Number(pct[1].replace(',','.'))/100,.01,1):.20};
   if(id==='200')values={bodyguardShare:clamp(Number(f.match(/chiu\s+(\d+(?:[.,]\d+)?)\s*%\s*sat thuong/)?.[1]?.replace(',','.'))/100||.50,0,1)};
   formulaClassification=id==='159'?'SOURCE_EXACT_INERT_SUPPLY_MARKER':'SOURCE_BEHAVIOR_WITH_SIMULATED_P2_PARAMETERS';
   valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDetail:ef.detail||'',parameters:structuredClone(values)};
  }
  if(['82','247','249','251','252','317'].includes(id)){
    const percent=detail.match(/(\d+(?:[.,]\d+)?)\s*%/),ratio=percent?clamp(Number(percent[1].replace(',','.'))/100,0,2):.15;
    values=typeof rule.values==='function'?rule.values(ratio):structuredClone(rule.values||{});
    if(id==='82')values.cleanseMorale=clamp(Number(detail.match(/(\d+)\s*si khi/)?.[1])||15,0,130);
    if(['249','251','252'].includes(id))values.detonationCount=clamp(Number(detail.match(/(\d+)\s*lan/)?.[1])||1,1,10);
    formulaClassification='SOURCE_BEHAVIOR_WITH_SIMULATED_P2_PARAMETERS';
    valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDetail:ef.detail||'',parameters:structuredClone(values)};
    unresolvedMechanics=['SOURCE_EXACT_MAGNITUDE_OR_TIMING_NOT_FULLY_PUBLISHED'];
  }
  const sharedRuntimeIds=new Set(['138','148','150','156','158','165','166','175','179','182','183','185','188','191','196','204','211','214','222','227','230','232','236','239','240','241','242','243','250','258','262','270','271','286','287','295','297','306','318']);
  if(sharedRuntimeIds.has(id)){
    const explicit=detail.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const ratio=explicit?clamp(Number(explicit[1].replace(',','.'))/100,0,1):.10;
    values=typeof rule.values==='function'?rule.values(ratio):structuredClone(rule.values||{});
    if(id==='188')values.preActionDispel=clamp(Number(detail.match(/^(\d+)\b/)?.[1])||1,1,5);
    if(id==='262')values.moraleCostControlThreshold=clamp(Number(detail.match(/(\d+)\s*si khi/)?.[1])||100,1,200);
    formulaClassification=explicit?'SOURCE_PERCENT_WITH_SHARED_P2_ADAPTER':'SOURCE_BEHAVIOR_WITH_SIMULATED_PARAMETERS';
    valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDetail:ef.detail||'',parameters:structuredClone(values)};
    unresolvedMechanics=explicit?[]:['SOURCE_MAGNITUDE_OR_TIMING_NOT_FULLY_PUBLISHED'];
  }
  if(id==='39'||id==='209'||id==='87'||id==='221'){
    const explicit=detail.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const point=detail.match(/(\d+)\s*si khi/);
    if(id==='39'){
      values={stealMoralePoints:point?clamp(Number(point[1]),0,200):20,stealMoraleRatio:explicit?clamp(Number(explicit[1].replace(',','.'))/100,0,1):null};
      // A source clause already adapted as a literal transfer owns the debit.
      if(mobileSourceMoraleEffects(skill?.desc||'').some(x=>x.delta<0&&['targets','enemies'].includes(x.scope)))continue;
      formulaClassification=point||explicit?'SOURCE_MORALE_MAGNITUDE_WITH_TRANSFER_ADAPTER':'SIMULATED_STEAL_20_MORALE_POINTS';
    }else if(id==='209'){
      const targets=detail.match(/(\d+)\s*muc tieu/),cap=detail.match(/toi da\s*(\d+)\s*si khi/);
      values={stealMoraleRatio:explicit?clamp(Number(explicit[1].replace(',','.'))/100,0,1):.20,stealTargetCount:targets?clamp(Number(targets[1]),1,5):2,stealGainCap:cap?clamp(Number(cap[1]),0,200):30};
      formulaClassification='SOURCE_PERIODIC_TRANSFER_WITH_SIMULATED_MISSING_PARAMETERS';
    }else if(id==='87'){
      const count=detail.match(/(\d+)\s*lan/);
      values={extraHitsAgainstImmunity:count?clamp(Number(count[1])-1,1,5):1};
      formulaClassification='SOURCE_CONDITIONAL_MULTI_HIT_WITH_SIMULATED_COUNT';
    }else{
      values={moonSoulDamageBonus:explicit?clamp(Number(explicit[1].replace(',','.'))/100,0,2):.25};
      formulaClassification=explicit?'SOURCE_PERCENT_WITH_MOON_SOUL_REMOVAL_ADAPTER':'SIMULATED_25_PERCENT_MOON_SOUL_BREAK_BONUS';
    }
    valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDetail:ef.detail||'',parameters:structuredClone(values)};
  }
  if(id==='36'||id==='40'){
    const explicit=detail.match(/(\d+(?:[.,]\d+)?)\s*%/),ratio=explicit?clamp(Number(explicit[1].replace(',','.'))/100,0,1):(id==='36'?.20:.15);
    values=id==='36'?{reflectReceivedDamageRatio:ratio}:{restoreMaxTroopsRatio:ratio};
    formulaClassification=explicit?'SOURCE_PERCENT_WITH_SIMULATED_P2_HP_BASIS':id==='36'?'SIMULATED_REFLECT_20_PERCENT_RECEIVED_DAMAGE':'SIMULATED_RESTORE_15_PERCENT_MAX_TROOPS';
    valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDetail:ef.detail||'',ratio,basis:id==='36'?'actual received HP loss':'maximum HP as troops proxy'};
  }
  if(id==='90'||id==='162'){
    formulaClassification=id==='90'?'SOURCE_EXACT_REMOVE_ONE_BENEFICIAL_EFFECT':'DERIVED_SOURCE_REMOVE_ALL_REMOVABLE_BENEFICIAL_EFFECTS';
    valueEvidence={classification:formulaClassification,sourceEffectId:id,sourceDescription:source.ing,scope:'actual struck enemies',preservesUndispellable:true};
  }
  rows.push({sourceId:id,sourceName:source.name,sourceDescription:source.ing,detail:ef.detail||'',kind,mechanic:rule.instant||'wiki-shared',scope:rule.scope||(id==='159'?'random-supply-ally':id==='200'?'lowest-other-ally':id==='199'||id==='133'?'self':id==='82'?'allies':['247','249','251','252','39','221'].includes(id)?'targets':id==='317'?'self':['87','209'].includes(id)?'self':rule.instant?.startsWith('instant-dispel')?(id==='162'&&/toan phe dich/.test(context)?'enemies':'targets'):id==='96'?'self':scope),turns:rule.instant?0:id==='199'?31:id==='159'||id==='200'?2:turns,
    chance:id==='85'?fearApplicationChance:1,chanceClassification:id==='85'?(fearChance?'SOURCE_EXACT_EFFECT_CHANCE':'SIMULATED_DEFAULT_100_PERCENT_APPLICATION_CHANCE'):null,
    pvpChance:id==='85'?fearPvpApplicationChance:null,pvpChanceClassification:id==='85'?(fearPvpChance?'SOURCE_EXACT_PVP_CHANCE_OVERRIDE':'SIMULATED_INHERIT_PVE_APPLICATION_CHANCE'):null,
    clearOnDamage:!!rule.clearOnDamage,stack:!!rule.stack,values,dispelPolicy:sourceUndispellable?'undispellable':'removable',
    stackThreshold:stackTrigger?Number(stackedConfusion[1]):null,stackTrigger,stackTriggerClassification:stackTrigger?'SOURCE_EXACT_STACK_THRESHOLD_AND_CONTROL':null,
    stackResetClassification:stackTrigger?'SIMULATED_RESET_AFTER_TRIGGER':null,
    sourceMagnitude,valueEvidence,formulaClassification,unresolvedMechanics});
  done.add(id);
 }
 return rows;
}
function mobileSourceConditionalApplications(skill,effects,existing=[]){
 const text=String(skill?.desc||''),fold=mobileTextKey(text),rows=[];
 // Hổ Tiếu Sơn Lâm explicitly checks for the target's Nguyệt Hồn status before
 // applying one turn of Hỗn Loạn. The source effect row (33) names the required
 // marker, while the skill text publishes the control duration and no random rate.
 const moonSoul=/neu\s+(?:ca\s+nhan\s+)?dich\s+phia\s+truoc\s+co\s+\[nguyet\s+hon\][\s\S]{0,90}?(?:roi\s+vao|bi)\s+hon\s+loan[\s\S]{0,65}?duy\s+tri\s+(\d+)\s+luot/.exec(fold),
  hasMoonSoul=(effects||[]).some(effect=>String(effect?.id)==='33'),hasConfusion=(effects||[]).some(effect=>String(effect?.id)==='2')||!!MOBILE_BUFFS.records?.['2'];
 if(moonSoul&&hasMoonSoul&&hasConfusion&&!existing.some(app=>String(app.sourceId)==='2')){
  const source=MOBILE_BUFFS.records?.['2'];
  rows.push({sourceId:'2',sourceName:source?.name||'Hỗn Loạn',sourceDescription:source?.ing||'',detail:'',kind:MOBILE_CONTROL_STATUS,
   mechanic:'one-action-control',scope:'targets',turns:clamp(Number(moonSoul[1])||1,1,31),chance:1,
   requiresSourceEffectId:'33',conditionSourceName:MOBILE_BUFFS.records?.['33']?.name||'Nguyệt Hồn',conditionClassification:'SOURCE_EXACT_TARGET_HAS_STATUS',
   chanceClassification:'SOURCE_EXACT_UNCONDITIONAL_WHEN_CONDITION_MET',formulaClassification:'SOURCE_EXACT_CONDITIONAL_CONTROL_AND_DURATION',
   dispelPolicy:source?.und?'unremovable':'removable',unresolvedMechanics:[]});
 }
 // Công Tâm (116) is an interaction, not a flat buff. The six source
 // hero records specify the trigger and result directly in the skill text.
 if((effects||[]).some(e=>String(e.id)==='116')){
   const add=(id,kind,required,turns)=>{
    if([...existing,...rows].some(a=>String(a.sourceId)===id))return;
    const source=MOBILE_BUFFS.records?.[id];
    rows.push({sourceId:id,sourceName:source?.name||id,sourceDescription:source?.ing||'',kind,mechanic:'wiki-shared',scope:'targets',turns,chance:1,values:{},
      requiresAnySourceEffectIds:required,triggeredBySourceEffectId:'116',formulaClassification:'SOURCE_EXACT_CONDITIONAL_EFFECT',dispelPolicy:source?.und?'undispellable':'removable',unresolvedMechanics:[]});
   };
   if(/(?:neu|khi danh trung)[^.!]{0,160}\[thien hoa\]/.test(fold)){
     if(/\[vo tran\]/.test(fold))add('117',MOBILE_BOOK_BREAK,['68'],1);
     if(/\[toa binh\]/.test(fold))add('17',MOBILE_SOURCE_NO_HEAL,['68'],2);
     if(/hon loan/.test(fold))add('2',MOBILE_CONTROL_STATUS,['68'],1);
   }
   if(/\[nguyet hon\]\s*hoac\s*\[nguyet huy\]/.test(fold)&&/hon loan/.test(fold))add('2',MOBILE_CONTROL_STATUS,['33','89','203'],1);
 }
 return rows;
}
// === END WIKI-SHARED-STATUS-ADAPTER ===

function mobileSourceApplications(skill,effects){
 const text=String(skill?.desc||''),fold=mobileTextKey(text),rows=[];
 const statPattern={
  '9':/vat cong[\s\S]{0,130}(?:tang|giam)/,'10':/phap cong[\s\S]{0,130}(?:tang|giam)/,'11':/muu cong[\s\S]{0,130}(?:tang|giam)/,
  '13':/vat cong[\s\S]{0,130}(?:tang|giam)/,'14':/phap cong[\s\S]{0,130}(?:tang|giam)/,'15':/muu cong[\s\S]{0,130}(?:tang|giam)/
 };
 for(const sourceEffect of Array.isArray(effects)?effects:[]){
  const id=String(sourceEffect?.id??'');
  const rule=MOBILE_SOURCE_STATUS_RULES[id],catalog=MOBILE_BUFFS.records?.[id];
  if(!rule||!catalog||!sourceEffect?.name)continue;
  const name=mobileTextKey(sourceEffect.name),catalogName=mobileTextKey(catalog.name),aliases=(MOBILE_SOURCE_SKILL_TAG_ALIASES[id]||[]).map(mobileTextKey),names=[...new Set([name,catalogName,...aliases])].filter(Boolean),markers=names.map(value=>'['+value+']');
  let marker=markers.find(value=>fold.includes(value))||markers[0]||'',at=marker?fold.indexOf(marker):-1,markerLength=marker.length,context='';
  if(at<0){
    const isWord=value=>!!value&&/[a-z0-9]/.test(value);
    for(const candidate of names){let pos=fold.indexOf(candidate);while(pos>=0&&(isWord(fold[pos-1])||isWord(fold[pos+candidate.length])))pos=fold.indexOf(candidate,pos+1);
      if(pos>=0){marker=candidate;markerLength=candidate.length;at=pos;break;}}
  }
  if(at>=0)context=fold.slice(Math.max(0,at-110),at);
  else if(statPattern[id]?.test(fold)){at=fold.search(statPattern[id]);context=fold.slice(at,at+200);}
  else if(id==='21'&&/(?:tat ca phong|tat ca nang luc phong thu)/.test(fold)){
    at=fold.search(/(?:tat ca phong|tat ca nang luc phong)/);context=fold.slice(Math.max(0,at-100),at+140);
  }
  else if(id==='18'&&/vat phong.{0,100}giam/.test(fold)){at=fold.search(/vat phong/);context=fold.slice(at,at+180);}
  else if(id==='19'&&/phap phong.{0,100}giam/.test(fold)){at=fold.search(/phap phong/);context=fold.slice(Math.max(0,at-100),at+180);}
  else if(id==='20'&&/muu phong.{0,100}giam/.test(fold)){at=fold.search(/muu phong/);context=fold.slice(Math.max(0,at-100),at+180);}
  else if(id==='30'&&/hieu qua tri lieu.{0,90}giam\s+\d+(?:[.,]\d+)?\s*%/.test(fold)){at=fold.search(/hieu qua tri lieu/);context=fold.slice(Math.max(0,at-120),at+180);}
  else if(id==='16'&&/tan cong.{0,90}giam\s+\d+(?:[.,]\d+)?\s*%/.test(fold)){at=fold.search(/tan cong.{0,90}giam\s+\d+(?:[.,]\d+)?\s*%/);context=fold.slice(Math.max(0,at-45),at+110);}
  else if(id==='12'&&/tan cong cua tuong toan phe ta tang\s+\d+(?:[.,]\d+)?\s*%/.test(fold)){at=fold.search(/tan cong cua tuong toan phe ta tang/);context=fold.slice(at,at+100);}
  else if(id==='12'&&/tang.{0,60}(?:tan cong|cong)/.test(fold)){at=fold.search(/tang.{0,60}(?:tan cong|cong)/);context=fold.slice(Math.max(0,at-45),at+100);}
  else if(id==='108'&&/(?:ho thuan|de khang)/.test(fold)){at=fold.search(/(?:ho thuan|de khang)/);context=fold.slice(Math.max(0,at-130),at+100);}
  else if(['43','47'].includes(id)&&/(?:giai tru|xoa bo).{0,120}hieu qua (?:bat loi|co loi)/.test(fold)){at=fold.search(/(?:giai tru|xoa bo)/);context=fold.slice(Math.max(0,at-110),at+180);}
  else if(id==='12'&&/tat ca tan cong cua (?:don vi )?linh nhieu nhat phe ta tang/.test(fold)){at=fold.search(/tat ca tan cong cua (?:don vi )?linh nhieu nhat phe ta tang/);context=fold.slice(Math.max(0,at-25),at+160);}
  else if(['238','279'].includes(id)&&/chi huy.{0,90}vo.{0,90}tri/.test(fold)){at=fold.search(/chi huy/);context=fold.slice(Math.max(0,at-100),at+100);}
  if(at<0)continue;
  let scope=null;
  // Thiên Nhẫn Tố Giang states that Vỡ Trận applies only when the struck
  // target already has Thiên Hỏa. Keep this condition attached to the exact
  // target hit by native P2; a catalogue row alone does not make it global.
  const breakAfterHeavenlyFire=id==='117'?fold.match(/neu muc tieu co \[thien hoa\][\s\S]{0,75}?(?:se\s+)?bi\s+\[vo tran\][\s\S]{0,45}?duy tri\s+(\d+)\s+luot/):null,
    hasHeavenlyFire=(effects||[]).some(effect=>String(effect?.id)==='68');
  if(id==='120'&&/toan phe ta\s+nhan\s*\[\s*bach nhan\s*\]/.test(fold))scope='allies';
  else if(id==='160'&&/ban than vao trang thai/.test(context))scope='self';
  else if(/(?:ban than|tu than)\s+(?:se\s+)?(?:nhan|duoc|roi vao|mang)(?:\s+(?:hieu qua|trang thai))*\s*(?:\[[^\]]+\]\s*,?\s*)*$/.test(context))scope='self';
  else if(/toan phe ta\s+nhan(?:\s+hieu qua)?(?:\s+\[[^\]]+\]\s*,?)*\s*$/.test(context))scope='allies';
  else if(/(?:tat ca tuong phe ta|toan phe ta|tat ca phe ta)\s+(?:nhan|nhan duoc|thi trien|duoc)\s*(?:\[[^\]]+\]\s*,?\s*)*$/.test(context))scope='allies';
  else if(/(?:tat ca tuong phe dich|toan phe dich|tat ca phe dich)\s+(?:bi|nhan|nhan duoc|chiu|thi trien)\s*(?:\[[^\]]+\]\s*,?\s*)*$/.test(context))scope='enemies';
  else {
   const allyInstruction=fold.lastIndexOf('thi trien cho phe ta',at),enemyInstruction=fold.lastIndexOf('thi trien len phe dich',at),instruction=Math.max(allyInstruction,enemyInstruction),boundary=Math.max(fold.lastIndexOf(';',at),fold.lastIndexOf('.',at));
   if(instruction>boundary)scope=allyInstruction>enemyInstruction?'allies':'enemies';
  }
  if(!scope&&id==='184'&&/(?:phe dich|toan phe dich)/.test(fold)&&/(?:vo ngon|giai tru hieu qua co loi)/.test(fold))scope='enemies';
  if(!scope&&id==='47'&&/(?:tuong|don vi) dich linh it nhat/.test(fold)&&/(?:giai tru|xoa bo).{0,100}hieu qua co loi/.test(fold))scope='least-troops-enemy';
  else if(!scope&&id==='47'&&/hieu qua co loi cua phe dich/.test(fold))scope='enemies';
  else if(['9','10','11','13','14','15'].includes(id)&&/toan phe ta/.test(context))scope='allies';
  else if(['9','10','11','13','14','15'].includes(id)&&/ban than|tu than/.test(context))scope='self';
  else if(['9','10','11','13','14','15'].includes(id)&&/toan phe dich|\bdich\b/.test(context))scope='enemies';
  else if(['9','10','11','13','14','15'].includes(id)&&/muc tieu|doi phuong/.test(context))scope='targets';
  else if(id==='2'&&/(?:don vi\d*|tuong|ke)\s+dich.{0,90}linh nhieu nhat/.test(fold))scope='highest-enemy';
  else if(id==='12'&&/linh nhieu nhat phe ta/.test(fold))scope='highest-ally';
  else if(id==='33'&&/ban than.{0,80}dong doi linh nhieu nhat(?: phe ta)?/.test(fold))scope='self-and-highest-ally';
  else if(['37','58'].includes(id)&&/(?:don vi|dong doi|tuong) linh it nhat(?: phe ta)?/.test(fold))scope='lowest-ally';
  else if(['12','37'].includes(id)&&/(?:don vi|dong doi|tuong) linh nhieu nhat phe ta/.test(fold))scope='highest-ally';
  else if(id==='123'&&/tuong linh it nhat phe ta/.test(context))scope='lowest-ally';
  else if(id==='152'&&/(?:tuong linh it nhat phe ta|dong doi linh it nhat phe ta)/.test(context))scope='lowest-ally';
  else if(id==='152'&&/(?:ban than|tu than).{0,65}(?:nhan|duoc)\s+\d+\s+tang/.test(context))scope='self';
  else if(id==='152'&&/(?:muc tieu|dong doi|tuong phe ta).{0,65}(?:nhan|duoc)\s+\d+\s+tang/.test(context))scope='targets';
  else if(id==='117'&&breakAfterHeavenlyFire&&hasHeavenlyFire)scope='targets';
  else if(['238','279'].includes(id)&&/(?:toan phe ta|tat ca tuong phe ta|chi huy.{0,90}vo.{0,90}tri)/.test(fold))scope='allies';
  else if(id==='108'&&/toan phe ta.{0,90}(?:nhan|ho thuan|de khang)/.test(context))scope='allies';
  else if(id==='108'&&/(?:ban than|tu than).{0,90}(?:nhan|ho thuan|de khang)/.test(context))scope='self';
  else if(id==='54'&&/(?:tuong dich linh nhieu nhat|don vi dich linh nhieu nhat).{0,70}(?:va\s+\d+\s+tuong dich ngau nhien khac)/.test(context))scope='highest-troops-and-random';
  else if(id==='54'&&/(?:don vi|muc tieu|tuong) dich linh (?:it|thap) nhat/.test(context))scope='least-enemy';
  else if(id==='54'&&/\d+ ke dich ngau nhien/.test(context))scope='random-enemies';
  else if(id==='54'&&/toan phe dich/.test(context))scope='enemies';
  else if(id==='54'&&/(?:muc tieu|doi phuong)\s+(?:bi|nhan)\s*$/.test(context))scope='targets';
  else if(id==='43'&&/toan phe ta/.test(fold)&&/(?:giai tru|xoa bo).{0,120}hieu qua bat loi/.test(fold))scope='allies';
  else if(id==='43'&&/(?:muc tieu|doi phuong)/.test(fold)&&/(?:giai tru|xoa bo).{0,120}hieu qua bat loi/.test(fold))scope='targets';
  else if(id==='47'&&/muc tieu/.test(fold)&&/(?:giai tru|xoa bo).{0,120}hieu qua co loi/.test(fold))scope='targets';
  else if(id==='47'&&/toan phe dich/.test(fold)&&/(?:giai tru|xoa bo).{0,120}hieu qua co loi/.test(fold))scope='enemies';
  else if(id==='77'&&/(?:ke dich|don vi dich|muc tieu|doi phuong)/.test(context)&&/(?:bi|nhan)\s*$/.test(context))scope='targets';
  else if(id==='21'&&/toan phe dich|\bdich\b/.test(context))scope='enemies';
  else if(id==='21'&&/muc tieu|doi phuong/.test(context))scope='targets';
  else if(id==='18'&&/vat phong\s+toan phe dich/.test(context))scope='enemies';
  else if(id==='18'&&/(?:vat phong.{0,70}muc tieu|muc tieu.{0,70}vat phong)/.test(context))scope='targets';
  else if(['19','20'].includes(id)&&/(?:muc tieu|toan phe dich|\bdich\b|doi phuong)/.test(context))scope='targets';
  else if(id==='30'&&/(?:muc tieu|toan phe dich|doi phuong)/.test(context))scope='targets';
  else if(/toan phe dich\s+(?:bi|nhan)\s*$/.test(context))scope='enemies';
  else if(/(?:muc tieu|doi phuong|ke dich|don vi dich|tuong dich)\s+(?:bi|nhan|nhan duoc)\s*(?:\[[^\]]+\]\s*,?\s*)*$/.test(context)||id==='16')scope='targets';
  else if(id==='12'&&/toan phe ta/.test(context))scope='allies';
  else if(id==='12'&&/(?:ban than|tu than)/.test(context))scope='self';
  else if(id==='12'&&/muc tieu|doi phuong/.test(context))scope='targets';
  else if(id==='3'&&/toan phe ta.{0,60}(?:nhan|nhan duoc)\s*$/.test(context))scope='allies';
  else if(id==='3'&&/ban than.{0,100}thiet bich/.test(fold))scope='self';
  if(id==='122'&&/toan phe dich/.test(fold))scope='enemies';
  if(id==='296'&&!scope){
    if(/toan phe dich|tat ca tuong dich/.test(context))scope='enemies';
    else if(/muc tieu|ke dich|tuong dich|don vi dich|doi phuong/.test(context))scope='targets';
  }
  if(!scope&&rule.mechanic==='death-stack'&&/(?:ban than|tu than).{0,45}\[di ke\]/.test(fold))scope='self';
  if(!scope)continue;
  const detail=String(sourceEffect.detail||''),detailFold=mobileTextKey(detail);
  const following=['18','21','108'].includes(id)?fold.slice(at,at+260):fold.slice(at+markerLength,at+markerLength+140);
  const duration=detailFold.match(/(\d+)\s*luot/)||following.match(/(?:duy tri|keo dai)\s+(\d+)\s*luot/);
  const instant=['instant-cleanse','instant-dispel'].includes(rule.mechanic);
  if(!duration&&!instant)continue;
  const chanceText=detailFold.match(/(?:ti le|xac suat)\s*(\d+(?:[.,]\d+)?)\s*%/)||
    (['86','118'].includes(id)?detailFold.match(/^(\d+(?:[.,]\d+)?)\s*%/):null);
  const contextualChance=context.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:khien|co hoi|ti le)/),directActionChance=['43','47'].includes(id)?fold.slice(Math.max(0,at-30),at).match(/(\d+(?:[.,]\d+)?)\s*%\s*$/):null;
  const chance=chanceText?Number(chanceText[1].replace(',','.'))/100:
      contextualChance?Number(contextualChance[1].replace(',','.'))/100:
      directActionChance?Number(directActionChance[1].replace(',','.'))/100:1;
  const magnitude=detailFold.match(/(\d+(?:[.,]\d+)?)\s*%/);
  const rawHeal74=id==='74'&&!magnitude?detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/):null;
  // Source 74 has numeric detail and duration but omits the unit. Preserve the
  // row-specific number as a simulated percentage, never mark it source exact.
  const percent=magnitude?Number(magnitude[1].replace(',','.'))/100:rawHeal74?clamp(Number(rawHeal74[1].replace(',','.'))/100,0,2):null;
  const sourceBuffScale=rule.mechanic==='skill-damage-per-beneficial-buff'&&percent===null?
    detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/):null;
  const sourceBuffScaleValue=sourceBuffScale?Number(sourceBuffScale[1].replace(',','.')):null;
  const perHit=/moi lan\s+(?:gay\s+)?sat thuong/.test(fold);
  const app={sourceId:id,sourceName:sourceEffect.name,sourceDescription:catalog.ing||'',sourceEffectDescription:sourceEffect.desc||'',detail,
    kind:rule.kind,mechanic:rule.mechanic,scope,turns:instant?0:Number(duration[1]),chance,values:{},
    trigger:perHit?'EACH_HIT_TO_TARGET':'ONCE_PER_TARGET',
    triggerClassification:perHit?'SOURCE_EXACT_TEXT':'SIMULATED_DEFAULT_ACTION_TRIGGER'};
  if(id==='160'){
    const localDuration=following.match(/(?:duy tri|keo dai)\s+(\d+)\s+luot/),effectDuration=detailFold.match(/(\d+)\s*luot/);
    if(localDuration)app.turns=clamp(Number(localDuration[1]),1,31);
    app.chance=1;app.chanceClassification='SOURCE_EXACT_UNCONDITIONAL_SELF_APPLICATION';
    app.sourceEffectRowDuration=effectDuration?Number(effectDuration[1]):null;
    app.sourceSkillDuration=localDuration?Number(localDuration[1]):null;
    app.durationConflict=app.sourceSkillDuration!==null&&app.sourceEffectRowDuration!==null&&app.sourceSkillDuration!==app.sourceEffectRowDuration;
  }
  if(id==='86'){
    app.chanceClassification=chanceText?'SOURCE_EXACT_EFFECT_ROW_STUN_CHANCE':'SOURCE_EXACT_SKILL_STATED_STUN_CHANCE';
    app.triggerClassification='SOURCE_EXACT_ON_HIT_STUN_APPLICATION';
    app.formulaClassification='SOURCE_EXACT_STUN_CHANCE_AND_DURATION';
    app.unresolvedMechanics=[];
  }
  if(id==='105'){
    const rawHuyetCuc=detailFold.match(/^(\d+(?:[.,]\d+)?)/),sourceMagnitude=rawHuyetCuc?Number(rawHuyetCuc[1].replace(',','.')):null,
      damageMultiplier=sourceMagnitude!==null?sourceMagnitude/100:.24,sourceUndispellable=!!catalog.und||/khong the giai tru/.test(following);
    app.sourceMagnitude=sourceMagnitude;app.values={healerMagicAttackMultiplier:damageMultiplier,damageHitsPerPositiveHealing:1};
    app.trigger='ON_POSITIVE_HEAL_RECEIVED';app.triggerClassification='SOURCE_EXACT_ON_HEAL_RECEIVED';
    app.chanceClassification=chanceText?'SOURCE_EXACT_EFFECT_ROW_CHANCE':contextualChance?'SOURCE_EXACT_SKILL_STATED_CHANCE':'SIMULATED_DEFAULT_APPLICATION_CHANCE';
    app.dispelPolicy=sourceUndispellable?'undispellable':'removable';
    app.formulaClassification=sourceMagnitude!==null?'SIMULATED_SOURCE_DETAIL_AS_PERCENT_OF_HEALER_MAGIC_ATTACK':'SIMULATED_DEFAULT_24_PERCENT_OF_HEALER_MAGIC_ATTACK';
    app.valueEvidence=sourceMagnitude!==null?{classification:'SOURCE_DETAIL_WITH_SIMULATED_UNIT',sourceDetail:sourceEffect.detail,sourceValue:sourceMagnitude,sourceUnit:'unpublished',
      simulatedInterpretation:`${damageMultiplier*100}% of healer Magic Attack per positive heal`}:
      {classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:'105',defaultHealerMagicAttackMultiplier:damageMultiplier};
    app.unresolvedMechanics=['SOURCE_HUYET_CUC_DAMAGE_MAGNITUDE_UNIT_UNPUBLISHED','SOURCE_HUYET_CUC_STACKING_RULE_UNPUBLISHED','SOURCE_HUYET_CUC_COUNTER_RESPONSE_NOT_PUBLISHED'];
  }
  if(id==='118'){
    const sourceChance=chanceText?Number(chanceText[1].replace(',','.')):null;
    app.chanceClassification=sourceChance!==null?'SOURCE_EXACT_EFFECT_ROW_CHANCE':'SIMULATED_DEFAULT_100_PERCENT_APPLICATION_CHANCE';
    app.trigger='ON_ATTACK_AGAINST_LOW_TROOP_TARGET';
    app.triggerClassification='SOURCE_EXACT_75_AND_50_PERCENT_TROOP_THRESHOLDS_WITH_SIMULATED_PRE_HIT_TIMING';
    app.dispelPolicy=catalog.und?'undispellable':'removable';
    app.values={troopRatioThresholds:[.75,.5],furyOutgoingDamageMultiplier:1.1,furyIncomingDamageMultiplier:1.1,lianChienOutgoingDamageMultiplier:1.15};
    app.formulaClassification='SOURCE_EXACT_TROOP_THRESHOLDS_WITH_SIMULATED_HP_PROXY_AND_GRANTED_BUFF_VALUES';
    app.valueEvidence={classification:'SOURCE_EXACT_THRESHOLDS_WITH_SIMULATED_METRIC_AND_GRANTED_BUFF_VALUES',sourceEffectId:'118',sourceChance,
      sourceDetail:detail,sourceTroopRatioThresholds:[.75,.5],simulatedMetric:'target current P2 HP divided by maximum HP',
      simulatedFuryDamageMultipliers:{outgoing:1.1,incoming:1.1},sourceRelationshipId:'nlew-rel-063',simulatedLienChienOutgoingDamageMultiplier:1.15};
    app.unresolvedMechanics=['P2_CURRENT_HP_AS_TROOP_COUNT_PROXY','SOURCE_THI_HUYET_THRESHOLD_TIMING_UNPUBLISHED',
      'SOURCE_FURY_DAMAGE_PERCENT_UNPUBLISHED','SOURCE_LIAN_ZHAN_EFFECT_ID_UNPUBLISHED','SOURCE_LIAN_ZHAN_DAMAGE_VALUE_UNPUBLISHED'];
  }
  if(id==='119'){
    app.values={outgoingDamageMultiplier:1.1,incomingDamageMultiplier:1.1};
    app.formulaClassification='SIMULATED_10_PERCENT_FINAL_DAMAGE_DEALT_AND_RECEIVED';
    app.valueEvidence={classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_MULTIPLIER',sourceEffectId:'119',
      sourceDescription:catalog.ing,simulatedOutgoingDamageMultiplier:1.1,simulatedIncomingDamageMultiplier:1.1};
    app.unresolvedMechanics=['SOURCE_FURY_DAMAGE_MULTIPLIER_UNPUBLISHED'];
  }
  if(id==='99'){
    const raw=detailFold.match(/^(\d+(?:[.,]\d+)?)(?:\s*[·x*]\s*\d+\s*luot)?/),sourceValue=raw?Number(raw[1].replace(',','.')):null,
      afterEffect=fold.slice(at+markerLength,at+markerLength+150),pvpClause=(fold.match(/\([^)]*chien dau voi nguoi choi[^)]*\)/)||[])[0]||'',pvpTurns=pvpClause.match(/nghia tuyet chi duy tri\s+(\d+)\s+luot/);
    app.sourceMagnitude=sourceValue;
    app.values={physicalAttackBonusPerCounter:sourceValue!==null?sourceValue/100:.015,moraleOnDamage:15,counterAttackMultiplier:.6,stackLimit:10};
    app.stackLimit=10;app.pvpTurns=pvpTurns?clamp(Number(pvpTurns[1]),1,31):null;
    app.dispelPolicy=/khong the giai tru/.test(afterEffect)?'unremovable':(catalog.und?'unremovable':'removable');
    app.stackingClassification='SIMULATED_ADD_ONE_PHYSICAL_ATTACK_LAYER_PER_COUNTER_CAP_10';
    app.formulaClassification='SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_MORALE_COUNTER_AND_ATTACK_SCALING';
    app.valueEvidence={classification:sourceValue!==null?'SOURCE_MAGNITUDE_WITH_SIMULATED_UNIT_INTERPRETATION':'SIMULATED_DEFAULT_FROM_OBSERVED_SOURCE_ROWS',
      sourceDetail:detail,sourceValue,sourceUnit:'unpublished',simulatedPhysicalAttackBonusPerCounter:app.values.physicalAttackBonusPerCounter,
      simulatedCounterDamageMultiplier:app.values.counterAttackMultiplier,simulatedMoralePerReceivedHit:app.values.moraleOnDamage,
      simulatedCounterStackCap:app.values.stackLimit};
    app.unresolvedMechanics=['SOURCE_NGHIA_TUYET_MORALE_AMOUNT_UNPUBLISHED','SOURCE_NGHIA_TUYET_COUNTER_DAMAGE_COEFFICIENT_UNPUBLISHED',
      'SOURCE_NGHIA_TUYET_DETAIL_UNIT_UNPUBLISHED','SOURCE_NGHIA_TUYET_STACK_CAP_SIMULATED'];
  }
  if(id==='122'){
    const raw=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/),sourceValue=raw?Number(raw[1].replace(',','.')):null,
      afterEffect=fold.slice(at+markerLength,at+markerLength+150),perLayer=sourceValue!==null?sourceValue/100:.03;
    app.sourceMagnitude=sourceValue;app.stack=true;app.stackLimit=30;
    app.values={maximumTroopReductionPerStack:perLayer,simulatedMaximumTroopReductionCap:.9,stackLimit:30};
    app.dispelPolicy=/khong the giai tru/.test(afterEffect)?'unremovable':(catalog.und?'unremovable':'removable');
    app.stackingClassification='SOURCE_EXACT_STACKABLE_WITH_SIMULATED_30_LAYER_90_PERCENT_SAFETY_CAP';
    app.formulaClassification='SIMULATED_SOURCE_DETAIL_AS_MAX_TROOP_REDUCTION_PERCENT_PER_LAYER';
    app.valueEvidence={classification:sourceValue!==null?'SOURCE_VALUE_WITH_SIMULATED_PERCENT_UNIT':'SIMULATED_DEFAULT_FROM_SOURCE_DESCRIPTION',
      sourceEffectId:'122',sourceDetail:detail,sourceValue,sourceUnit:'unpublished',simulatedPercentMaximumTroopsReductionPerLayer:perLayer*100,
      simulatedMaximumTroopReductionCap:90,simulatedLayerSafetyCap:30};
    app.unresolvedMechanics=['SOURCE_MAX_TROOP_REDUCTION_DETAIL_UNIT_UNPUBLISHED','SOURCE_MAX_TROOP_REDUCTION_STACK_CAP_UNPUBLISHED'];
  }
  if(id==='92'){
    const sourceChance=chanceText?Number(chanceText[1].replace(',','.')):null;
    app.sourceMagnitude=sourceChance;app.values={controlChanceBonusAtZeroTroops:.2};
    app.chanceClassification=sourceChance!==null?'SOURCE_EXACT_EFFECT_APPLICATION_CHANCE':'SIMULATED_DEFAULT_STATUS_APPLICATION_CHANCE';
    app.formulaClassification='SOURCE_LOW_TROOP_CONFUSION_VULNERABILITY_WITH_SIMULATED_LINEAR_CHANCE_RAMP';
    app.stackingClassification='SIMULATED_REFRESH_DURATION_NO_ACCUMULATING_CHANCE';
    app.valueEvidence={classification:'SOURCE_APPLICATION_CHANCE_WITH_SIMULATED_CONTROL_VULNERABILITY_MAGNITUDE',sourceEffectId:'92',
      sourceDetail:detail,sourceApplicationChance:sourceChance,simulatedControlChanceBonusAtZeroTroops:.2,
      simulatedTroopMetric:'CURRENT_HP_OVER_EFFECTIVE_MAX_HP'};
    app.unresolvedMechanics=['SOURCE_TAN_VO_CONTROL_CHANCE_BONUS_BY_TROOPS_UNPUBLISHED','P2_CURRENT_HP_AS_TROOP_COUNT_PROXY'];
  }
  if(id==='120'){
    const raw=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*%/),sourcePercent=raw?Number(raw[1].replace(',','.')):null;
    if(sourcePercent===null||scope!=='allies')continue;
    app.sourceMagnitude=sourcePercent;
    app.stackLimit=10;
    app.values={skillDamageBonusPerStack:sourcePercent/100,stackLimit:10};
    app.trigger='ON_SKILL_APPLICATION';
    app.triggerClassification='SOURCE_EXACT_ALLY_STATUS_APPLICATION';
    app.stackingClassification='SOURCE_EXACT_ONE_LAYER_PER_NORMAL_ATTACK_OR_COUNTER_WITH_SIMULATED_CAP_10';
    app.formulaClassification='SIMULATED_SOURCE_PERCENT_AS_SKILL_DAMAGE_PER_STACK';
    app.valueEvidence={classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_SKILL_DAMAGE_INTERPRETATION',sourceDetail:detail,
      sourceValue:sourcePercent,sourceUnit:'unpublished',simulatedSkillDamageBonusPerStack:sourcePercent/100,simulatedStackCap:10};
    app.unresolvedMechanics=['SOURCE_BAI_REN_DETAIL_UNIT_NOT_PUBLISHED','SOURCE_BAI_REN_STACK_CAP_NOT_PUBLISHED'];
  }
  if(id==='117'&&breakAfterHeavenlyFire&&hasHeavenlyFire){
    app.requiresSourceEffectId='68';app.conditionSourceName=MOBILE_BUFFS.records?.['68']?.name||'Thiên Hỏa';
    app.conditionClassification='SOURCE_EXACT_TARGET_HAS_STATUS';
    app.chanceClassification='SOURCE_EXACT_UNCONDITIONAL_WHEN_CONDITION_MET';
    app.triggerClassification='SOURCE_EXACT_ONCE_PER_TARGET_AFTER_SKILL_HIT';
    app.formulaClassification='SOURCE_EXACT_HEAVENLY_FIRE_CONDITION_AND_VO_TRAN_DURATION';
    app.unresolvedMechanics=[];
  }
  if(['highest-ally','self-and-highest-ally','lowest-ally','highest-enemy','least-enemy','least-troops-enemy'].includes(scope)&&/(?:linh nhieu nhat|linh it nhat)/.test(fold))
    app.targetMetricClassification='SIMULATED_CURRENT_HP_PROXY_FOR_SOURCE_TROOP_RANKING';
  if(id==='47'){
    const pveText=fold.replace(/\([^)]*khi chien dau voi nguoi choi[^)]*\)/g,' '),limited=pveText.match(/(?:giai tru|xoa bo)\s+(?:toi da\s+)?(\d+)\s+hieu qua co loi/);
    const pvpClause=(fold.match(/\([^)]*chien dau voi nguoi choi[^)]*\)/)||[])[0]||'',pvpLimit=pvpClause.match(/(?:giai tru|xoa bo)\s+toi da\s+(\d+)\s+hieu qua/);
    if(pvpLimit){app.pvpMax=Number(pvpLimit[1]);app.pvpLimitClassification='SOURCE_EXACT_PVP_DISPEL_CAP_PER_TARGET';}
    if(/khong co hieu qua giai tru/.test(pvpClause)){app.pvpDisabled=true;app.pvpLimitClassification='SOURCE_EXACT_NO_PVP_DISPEL_EFFECT';}
    if(limited){app.mechanic='instant-dispel-limited';app.values.count=Number(limited[1]);app.formulaClassification='SOURCE_EXACT_BENEFICIAL_DISPEL_COUNT';}
    else if(/(?:giai tru|xoa bo).{0,100}(?:tat ca|toan bo) hieu qua co loi/.test(pveText)||/hieu qua co loi toan phe dich/.test(pveText)||
      /(?:xoa bo|giai tru).{0,80}(?:tat ca|toan bo).{0,30}(?:trang thai|hieu qua) co loi/.test(mobileTextKey(sourceEffect.desc||''))){
      app.mechanic='instant-dispel-all';app.formulaClassification='SOURCE_EXACT_REMOVE_ALL_BENEFICIAL_EFFECTS';
    }else if(/toan phe dich/.test(pveText)&&/(?:giai tru|xoa bo).{0,100}hieu qua co loi/.test(pveText)){
      app.mechanic='instant-dispel-all';app.formulaClassification='SOURCE_EXACT_REMOVE_ALL_BENEFICIAL_EFFECTS';
    }else app.formulaClassification='SOURCE_EXACT_REMOVE_ONE_BENEFICIAL_EFFECT';
  }
  if(id==='43'){
    app.formulaClassification='SOURCE_EXACT_CLEANSE_HARMFUL_EFFECTS';
    const pvpClause=(fold.match(/\([^)]*chien dau voi nguoi choi[^)]*\)/)||[])[0]||'',pvpLimit=pvpClause.match(/(?:giai tru|xoa bo)\s+toi da\s+(\d+)\s+hieu qua/);
    if(pvpLimit){app.pvpMax=Number(pvpLimit[1]);app.pvpLimitClassification='SOURCE_EXACT_PVP_CLEANSE_CAP_PER_TARGET';}
  }
  if(id==='54'&&scope==='random-enemies')app.targetCount=Number(context.match(/(\d+)\s+ke dich ngau nhien/)?.[1])||1;
  if(id==='54'&&scope==='highest-troops-and-random')app.additionalRandomTargets=1;
  const afterMarker=fold.slice(at+markerLength,at+markerLength+180);
  if(['54','55'].includes(id)&&/khong the giai tru/.test(afterMarker))app.dispelPolicy='undispellable';
  if(id==='68')app.dispelPolicy='unremovable';
  if(id==='54'){
    const rawValue=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/);
    if(rawValue){app.sourceMagnitude=Number(rawValue[1].replace(',','.'));app.valueEvidence={classification:'SOURCE_VALUE_OBSERVED_SEMANTICS_UNKNOWN',sourceDetail:detail,sourceValue:app.sourceMagnitude};}
    if(!/khong the giai tru/.test(afterMarker))app.formulaClassification='SOURCE_EXACT_MARK_WITH_SOURCE_TEXT_DISPEL_POLICY';
  }
  if(id==='55'){
    const rawValue=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*(?:[·x*])\s*\d+\s*luot/);
    if(rawValue){
      const magnitude=Number(rawValue[1].replace(',','.'));
      app.values.damageToBountyMultiplier=magnitude;
      app.formulaClassification='SIMULATED_DIRECT_DAMAGE_MULTIPLIER_FROM_SOURCE_MAGNITUDE';
      app.valueEvidence={classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_MULTIPLIER_INTERPRETATION',sourceDetail:detail,sourceValue:magnitude};
    }else app.unresolvedMechanics=['SOURCE_DAMAGE_MODIFIER_MAGNITUDE_OR_FORMULA_UNKNOWN'];
  }
  if(id==='51')app.formulaClassification='SOURCE_MECHANIC_WITH_SIMULATED_NORMAL_ATTACK_REDIRECT';
  if(id==='108'){
    const exactShield=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*%/)||fold.match(/ho thuan.{0,70}?(\d+(?:[.,]\d+)?)\s*%[^.]{0,45}(?:binh luc|sinh luc|hp)/);
    if(exactShield){const raw=Number(exactShield[1].replace(',','.'));app.values.maxHpShieldRatio=raw/100;app.sourceMagnitude=raw;
      app.formulaClassification='SOURCE_MAX_HP_SHIELD_RATIO';app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_MAGNITUDE',sourceDetail:detail,sourceValue:raw,unit:'percent_max_hp'};
    }else{app.values.maxHpShieldRatio=.07;app.formulaClassification='SIMULATED_DEFAULT_7_PERCENT_MAX_HP_SHIELD_WHEN_SOURCE_VALUE_MISSING';
      app.valueEvidence={classification:'SIMULATED_DEFAULT_FROM_MOST_COMMON_SOURCE_DETAIL',sourceEffectId:'108',observedSourceValue:7,sourceDetail:detail,defaultPercent:7};
      app.unresolvedMechanics=['SOURCE_SHIELD_PERCENT_NOT_PUBLISHED_FOR_THIS_ROW'];}
  }
  if(id==='29'&&percent!==null){app.sourceMagnitude=percent*100;app.values.damageTakenIncreasePerTargetAction=percent;app.simulatedStackLimit=5;
    app.stackingClassification='SIMULATED_PER_TARGET_ACTION_RAMP_MAX_5_STACKS';
    app.formulaClassification='SIMULATED_PROGRESSIVE_VULNERABILITY_FROM_SOURCE_MAGNITUDE';
    app.valueEvidence={classification:'SOURCE_EXACT_MAGNITUDE_WITH_SIMULATED_RAMP',sourceDetail:detail,sourceValue:percent*100,unit:'percent_per_target_action'};}
  if(id==='65'){
    const rawFortune=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/);
    if(rawFortune){const maximum=Number(rawFortune[1].replace(',','.'));app.values.maxDamageMultiplier=maximum;app.sourceMagnitude=maximum;
      app.formulaClassification='SOURCE_MAX_MULTIPLIER_WITH_SIMULATED_UNIFORM_INTEGER_PICK';
      app.valueEvidence={classification:'SOURCE_EXACT_RANDOM_MULTIPLIER_MAX',sourceDetail:detail,sourceValue:maximum,sourceRange:[1,maximum]};}
    else app.unresolvedMechanics=['SOURCE_RANDOM_DAMAGE_MULTIPLIER_MAX_UNKNOWN'];
  }
  if(id==='68'){
    const rawBurn=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*%?\s*[·x*]\s*\d+\s*luot/);
    const rawValue=rawBurn?Number(rawBurn[1].replace(',','.')):null,magnitude=rawValue??36;
    app.values.currentTroopLossRatio=Math.min(1,Math.max(0,magnitude/100));app.values.spreadChance=.25;app.simulatedSpreadChance=.25;
    app.sourceMagnitude=rawValue;app.dispelPolicy='unremovable';
    app.formulaClassification=rawValue!==null?'SIMULATED_SOURCE_MAGNITUDE_AS_CURRENT_HP_BURN_WITH_25_PERCENT_SPREAD':'SIMULATED_36_PERCENT_BURN_FALLBACK_WITH_25_PERCENT_SPREAD';
    app.valueEvidence=rawValue!==null?{classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_CURRENT_HP_RATIO',sourceDetail:detail,sourceValue:rawValue,unit:'percent'}:
      {classification:'SIMULATED_DEFAULT_FROM_MOST_COMMON_SOURCE_DETAIL',sourceEffectId:'68',mostCommonObservedSourceValue:36,sourceDetail:detail,defaultPercent:36};
    if(rawValue===null)app.unresolvedMechanics=['SOURCE_BURN_MAGNITUDE_NOT_PUBLISHED_FOR_THIS_ROW'];
  }
  if(id==='34'){
    const rawTransmission=detailFold.match(/^(\d+(?:[.,]\d+)?)/),observed=rawTransmission?Number(rawTransmission[1].replace(',','.')):null,
      magnitude=observed??3.5;
    app.sourceMagnitude=observed;
    app.values={poisonDamageRatio:Math.min(1,Math.max(0,magnitude/100))};
    app.formulaClassification=observed!==null?'SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_TRANSFER_SIDE_TICK_MAGNITUDE_AND_DURATION':'SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_COMMON_TRANSFER_SIDE_TICK_MAGNITUDE_AND_DURATION';
    app.valueEvidence=observed!==null?{classification:'SOURCE_EXACT_TRIGGER_WITH_SIMULATED_TRANSFER_INTERPRETATION',sourceEffectId:'34',sourceDetail:detail,sourceValue:observed,simulatedPercentCurrentTroopsPerTick:magnitude,simulatedRecipientTeam:'affected_unit_team',simulatedTransferredPoisonDuration:app.turns}:
      {classification:'SIMULATED_DEFAULT_FROM_MOST_COMMON_SOURCE_DETAIL',sourceEffectId:'34',observedSourceMagnitude:3.5,sourceDetail:detail,defaultPercentCurrentTroopsPerTick:magnitude,simulatedRecipientTeam:'affected_unit_team',simulatedTransferredPoisonDuration:app.turns};
    app.unresolvedMechanics=['SOURCE_POISON_MAGNITUDE_SEMANTICS_UNPUBLISHED','SOURCE_POISON_TRANSFER_TEAM_REFERENCE_UNPUBLISHED','SOURCE_TRANSFERRED_POISON_DURATION_UNPUBLISHED'];
  }
  if(id==='123'){
    const rawShield=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/);
    if(rawShield){app.sourceMagnitude=Number(rawShield[1].replace(',','.'));app.valueEvidence={classification:'SOURCE_VALUE_OBSERVED_SEMANTICS_UNKNOWN',sourceDetail:detail,sourceValue:app.sourceMagnitude};}
    app.values.damageBlockCharges=1;app.formulaClassification='SOURCE_EXACT_ONE_HIT_REDIRECT_WITH_SIMULATED_UNIFORM_RANDOM_TARGET';
    app.targetSelectionClassification='SIMULATED_UNIFORM_RANDOM_LIVING_ENEMY';app.dispelPolicy='unknown';
    app.stackingClassification='SIMULATED_REPLACE_DURATION';app.unresolvedMechanics=['SOURCE_MAGNITUDE_SEMANTICS_UNPUBLISHED','SOURCE_DISPELLABILITY_UNPUBLISHED','SOURCE_STACKING_RULE_UNPUBLISHED'];
  }
  if(rule.mechanic==='death-stack'){
    const raw=detailFold.match(/^(-?\d+(?:[.,]\d+)?)/),sourceValue=raw?Number(raw[1].replace(',','.')):54,
      noDispel=/khong the giai tru/.test(fold.slice(at+markerLength,at+markerLength+90));
    app.kind=MOBILE_SOURCE_DI_KE;app.scope='self';app.stack=true;app.stackLimit=99;app.dispelPolicy=noDispel?'undispellable':'removable';
    app.values={tacticMultiplierPerStack:Math.max(0,sourceValue/100)};app.sourceMagnitude=raw?sourceValue:null;
    app.trigger='ON_SKILL_CAST_STACK';app.triggerClassification='SOURCE_EXACT_ONE_STACK_PER_SKILL_CAST';
    app.formulaClassification=raw?'SIMULATED_SOURCE_DETAIL_AS_TACTIC_ATTACK_PERCENT_PER_STACK':'SIMULATED_COMMON_54_PERCENT_TACTIC_ATTACK_PER_STACK';
    app.stackingClassification='SOURCE_EXACT_ADD_ONE_LAYER_PER_SKILL_CAST_WITH_SIMULATED_SAFETY_CAP_99';
    app.valueEvidence=raw?{classification:'SOURCE_DETAIL_WITH_SIMULATED_UNIT_INTERPRETATION',sourceDetail:detail,sourceValue,sourceUnit:'unpublished',simulatedTacticAttackMultiplierPerStack:app.values.tacticMultiplierPerStack}:
      {classification:'SIMULATED_DEFAULT_FROM_COMMON_SOURCE_DETAIL',sourceEffectId:'121',sourceValue:54,sourceUnit:'unpublished',defaultTacticAttackMultiplierPerStack:app.values.tacticMultiplierPerStack};
    app.unresolvedMechanics=['SOURCE_DI_KE_DETAIL_UNIT_NOT_PUBLISHED','SOURCE_DI_KE_CRITICAL_RULE_NOT_PUBLISHED','SOURCE_DI_KE_STACK_CAP_NOT_PUBLISHED'];
  }
  if(id==='152'){
    const rawHeal=detailFold.match(/^(\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/),rawValue=rawHeal?Number(rawHeal[1].replace(',','.')):null,
      stackMatch=context.match(/(\d+)\s+tang\s*$/),stackCount=stackMatch?Number(stackMatch[1]):1;
    app.sourceMagnitude=rawValue;app.values.healPerConsumedStack=rawValue??50000;app.values.stackCount=stackCount;
    app.stackCountClassification=stackMatch?'SOURCE_EXACT_STACK_COUNT':'SIMULATED_DEFAULT_ONE_STACK';
    app.stackingClassification='SIMULATED_ADDITIVE_STACKS_CAP_99';app.dispelPolicy='unknown';
    app.formulaClassification='SIMULATED_SOURCE_MAGNITUDE_AS_FLAT_TROOP_HEAL_PER_CONSUMED_STACK';
    app.valueEvidence=rawValue!==null?{classification:'SOURCE_VALUE_OBSERVED_SEMANTICS_UNKNOWN',sourceDetail:detail,sourceValue:rawValue}:
      {classification:'SIMULATED_DEFAULT_FROM_MOST_COMMON_SOURCE_DETAIL',sourceEffectId:'152',mostCommonObservedSourceValue:50000,sourceDetail:detail,defaultValue:50000};
    app.unresolvedMechanics=['SOURCE_HEAL_AMOUNT_SEMANTICS_UNPUBLISHED','SOURCE_STACKING_RULE_UNPUBLISHED','SOURCE_DISPELLABILITY_UNPUBLISHED'];
  }
  if(id==='77'&&/neu khong/.test(context))app.condition='TARGET_SURVIVES';
  if(rule.mechanic==='damage-reduction'&&percent!==null)app.values.incomingDamageMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='attack-increase'&&percent!==null)app.values.outgoingDamageMultiplier=1+percent;
  if(rule.mechanic==='stackable-attack-increase'&&percent!==null){app.values.outgoingDamageMultiplier=1+percent;app.stackingClassification='SIMULATED_ADDITIVE_PER_STACK';}
  if(rule.mechanic==='tactic-attack-increase-stackable'&&percent!==null){
    app.stack=true;app.stackLimit=10;app.values={tacticDamageMultiplierPerStack:percent,stackLimit:10};app.dispelPolicy='undispellable';
    app.formulaClassification='SOURCE_EXACT_TACTIC_ATTACK_PERCENT_WITH_SIMULATED_PER_APPLICATION_STACKING';
    app.stackingClassification='SOURCE_EXACT_STACKABLE_WITH_SIMULATED_ADD_ONE_LAYER_PER_APPLICATION_AND_CAP_10';
    app.valueEvidence={classification:'SOURCE_DETAIL_PERCENT_WITH_SIMULATED_STACK_UNIT',sourceEffectId:'160',sourceDetail:detail,
      sourceValue:percent*100,sourceUnit:'percent Pháp Công per stack',simulatedMultiplierPerStack:1+percent,simulatedStackCap:10,
      effectRowDuration:app.sourceEffectRowDuration,skillDuration:app.sourceSkillDuration,durationConflict:!!app.durationConflict};
    app.unresolvedMechanics=['SOURCE_STACK_INCREMENT_AND_STACK_CAP_UNPUBLISHED',...(app.durationConflict?['SOURCE_EFFECT_ROW_DURATION_CONFLICTS_WITH_SKILL_DURATION']:[])];
  }
  if(['physical-attack-increase','magic-attack-increase','tactic-attack-increase'].includes(rule.mechanic)&&percent!==null){
    const field={ 'physical-attack-increase':'physicalDamageMultiplier','magic-attack-increase':'magicDamageMultiplier','tactic-attack-increase':'tacticDamageMultiplier'}[rule.mechanic];app.values[field]=1+percent;
  }
  if(['physical-attack-reduction','magic-attack-reduction','tactic-attack-reduction'].includes(rule.mechanic)&&percent!==null){
    const field={ 'physical-attack-reduction':'physicalDamageMultiplier','magic-attack-reduction':'magicDamageMultiplier','tactic-attack-reduction':'tacticDamageMultiplier'}[rule.mechanic];app.values[field]=Math.max(0,1-percent);
  }
  if(rule.mechanic==='dragon-attack-increase'&&percent!==null){
    app.sourceMagnitude=percent*100;
    app.values.outgoingDamageMultiplier=1+percent;
    app.values.damageBonusPerAdditionalBeneficialType=percent*.10;
    app.values.additionalBuffBonusCap=.50;
    app.formulaClassification='SIMULATED_SOURCE_BASE_ATTACK_BONUS_PLUS_10_PERCENT_OF_BASE_PER_ADDITIONAL_BUFF';
    app.valueEvidence={classification:'SOURCE_EXACT_BASE_PERCENT_WITH_SIMULATED_BUFF_SCALING',sourceDetail:detail,sourceBaseBonusPercent:percent*100,
      sourceUnit:'percent',simulatedBonusPerAdditionalBeneficialType:percent*10,simulatedAdditionalBonusCapPercent:50};
    app.unresolvedMechanics=['SOURCE_BUFF_COUNT_SCALING_UNQUANTIFIED'];
  }
  if(rule.mechanic==='critical-increase'&&percent!==null)app.values.criticalChanceAdd=percent;
  if(rule.mechanic==='defense-reduction'&&percent!==null)app.values.incomingPhysicalDefenseMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='magic-defense-reduction'&&percent!==null)app.values.incomingMagicDefenseMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='tactic-defense-reduction'&&percent!==null)app.values.incomingTacticDefenseMultiplier=Math.max(0,1-percent);
  if(['magic-defense-reduction','tactic-defense-reduction'].includes(rule.mechanic)&&percent!==null&&/vat phong/.test(context))app.values.incomingPhysicalDefenseMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='all-defense-reduction'&&percent!==null)app.values.incomingDefenseMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='all-defense-increase-stackable'){
    // Prefer the exact effect detail on campaign units; the current hero fact is a 6% fallback.
    app.values.incomingDefensePerStack=percent??.06;app.stackingClassification='SOURCE_EXACT_ADD_STACK';
    app.valueEvidence=percent!==null?{classification:'SOURCE_EXACT_EFFECT_DETAIL',sourceDetail:detail,sourceValue:percent*100}:
      {classification:'SOURCE_EXACT_SKILL_FALLBACK',sourceUrl:'https://ngoalong.vnggames.com/su-kien-2022/pbm-than-binh-pha-tran/he-thong-tuong-vang-15536.html',sourceFile:'data/ngoalong/modules/heroes/wiki_gold_skills_2026_v1.json',sourceSkillId:'wiki-wiki-mobile-hero-136-gold-20260607',sourceField:'allDefensePctPerStack',sourceValue:6};
  }
  if(rule.mechanic==='low-troop-defense'){
    app.values.defenseBonusAtZeroTroops=percent??.30;
    app.formulaClassification=percent!==null?'SOURCE_MAGNITUDE_WITH_SIMULATED_LINEAR_INTERPOLATION':'SIMULATED_LINEAR_BY_MISSING_TROOP_RATIO';
    if(percent!==null)app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL',sourceDetail:detail,sourceValue:percent*100};
    else app.unresolvedMechanics=['SOURCE_DEFENSE_BONUS_NOT_PUBLISHED'];
  }
  if(rule.mechanic==='negative-morale-immunity')app.values.moraleLossMultiplier=0;
  if(['defense-reduction','magic-defense-reduction','tactic-defense-reduction','all-defense-reduction'].includes(rule.mechanic))
    app.stackingClassification='SIMULATED_MULTIPLICATIVE_CROSS_EFFECTS';
  if(rule.mechanic==='skill-damage-per-beneficial-buff'&&percent!==null){
    app.values.damageBonusPerBeneficialBuff=percent;
    app.values.beneficialBuffCountClassification='SIMULATED_DISTINCT_ACTIVE_STATUS_TYPES';
    app.formulaClassification='SOURCE_EXACT_WITH_SIMULATED_BUFF_COUNTING';
  }else if(rule.mechanic==='skill-damage-per-beneficial-buff'&&sourceBuffScaleValue!==null){
    app.sourceMagnitude=sourceBuffScaleValue;
    app.values.damageBonusPerBeneficialBuff=sourceBuffScaleValue/100;
    app.values.beneficialBuffCountClassification='SIMULATED_DISTINCT_ACTIVE_STATUS_TYPES';
    app.formulaClassification='SIMULATED_SOURCE_MAGNITUDE_AS_PERCENT_PER_BENEFICIAL_STATUS_TYPE';
    app.valueEvidence={classification:'SOURCE_VALUE_OBSERVED_SEMANTICS_UNKNOWN',sourceEffectId:id,sourceDetail:detail,
      sourceValue:sourceBuffScaleValue,sourceUnit:'unpublished',simulatedPercentPerBeneficialStatusType:sourceBuffScaleValue};
    app.unresolvedMechanics=['SOURCE_EFFECT_DETAIL_UNIT_NOT_PUBLISHED','SOURCE_BENEFICIAL_BUFF_COUNTING_RULE_UNPUBLISHED'];
  }
  if(rule.mechanic==='healing-reduction'&&percent!==null)app.values.incomingHealingMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='healing-received-increase'&&percent!==null){
    app.values.incomingHealingMultiplier=1+percent;app.formulaClassification='SOURCE_PERCENT_WITH_DERIVED_HEAL_RECEIVED_ADAPTER';
    app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL',sourceDetail:detail,sourceValue:percent*100};
    if(rawHeal74){app.formulaClassification='SIMULATED_SOURCE_74_DETAIL_AS_HEAL_RECEIVED_PERCENT';app.sourceMagnitude=Number(rawHeal74[1].replace(',','.'));app.valueEvidence={classification:'SOURCE_DETAIL_WITH_SIMULATED_UNIT',sourceDetail:detail,sourceValue:app.sourceMagnitude,sourceUnit:'unpublished',simulatedHealReceivedPercent:percent*100};app.unresolvedMechanics=['SOURCE_74_MAGNITUDE_UNIT_UNPUBLISHED'];}
  }
  if(rule.mechanic==='lifesteal'&&percent!==null){app.values.lifestealDamageMultiplier=percent;app.formulaClassification='DERIVED_FROM_SOURCE_DAMAGE_RATIO';}
  if(rule.mechanic==='one-hit-shield')app.values.damageBlockCharges=1;
  if(rule.mechanic==='damage-to-one'){
    app.formulaClassification='SOURCE_DAMAGE_CAPPED_TO_ONE';
    app.valueEvidence={classification:'SOURCE_EFFECT_DESCRIPTION',sourceDetail:detail,sourceEffectDescription:sourceEffect.desc||'',sourceValue:1,unit:'damage_per_hit'};
  }
  if(rule.mechanic==='attack-reduction'&&percent!==null)app.values.outgoingDamageMultiplier=Math.max(0,1-percent);
  if(rule.mechanic==='one-action-control'||rule.mechanic==='sleep-wakes-on-damage')app.values.skipActionChance=1;
  if(rule.mechanic==='no-morale-gain')app.values.moraleGainMultiplier=0;
  if(rule.mechanic==='half-morale-gain')app.values.moraleGainMultiplier=.5;
  if(rule.mechanic==='counter-increase'){
    if(percent!==null){app.values.counterChanceAdd=percent;app.formulaClassification='SOURCE_COUNTER_CHANCE_PERCENT';}
    else{
      const rawCounter=detailFold.match(/^(-?\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/),sourceValue=rawCounter?Number(rawCounter[1].replace(',','.')):null;
      app.values.counterChanceAdd=.25;app.formulaClassification='SIMULATED_DEFAULT_25_PERCENTAGE_POINT_COUNTER_CHANCE';
      app.valueEvidence={classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_SEMANTICS',sourceDetail:detail,sourceValue,unit:'unknown',defaultPercentagePoints:25};
      app.unresolvedMechanics=['SOURCE_COUNTER_CHANCE_MAGNITUDE_SEMANTICS_NOT_PUBLISHED'];
    }
  }
  if(rule.mechanic==='damage-per-harmful'&&percent!==null){app.values.damagePerHarmful=Math.min(1,percent);app.formulaClassification='SIMULATED_DISTINCT_ACTIVE_STATUS_TYPES';}
  if(rule.mechanic==='debuff-resistance'&&percent!==null)app.values.debuffResistance=Math.min(1,percent);
  if(['periodic-poison','periodic-burn'].includes(rule.mechanic)){
   const m=detailFold.match(/(?:sat thuong|mat|giam)\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:linh|binh luc|sinh luc|hp)/)||following.match(/(?:sat thuong|mat|giam)\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:linh|binh luc|sinh luc|hp)/);
   if(m){app.values.currentTroopLossRatio=Math.min(1,Number(m[1].replace(',','.'))/100);app.formulaClassification='SIMULATED_SOURCE_MAGNITUDE_AS_CURRENT_HP_TICK_RATIO';
    app.valueEvidence={classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_CURRENT_HP_INTERPRETATION',sourceDetail:detail,sourceValue:Number(m[1].replace(',','.')),unit:'percent_current_hp_per_turn'};
   }else{app.values.currentTroopLossRatio=.05;app.formulaClassification='SIMULATED_DEFAULT_5_PERCENT_CURRENT_HP_TICK_SOURCE_MAGNITUDE_UNKNOWN';
    app.valueEvidence={classification:'SIMULATED_DEFAULT_FROM_EXISTING_MOBILE_PERIODIC_TICK',sourceEffectId:id,sourceDetail:detail,defaultPercentCurrentHpPerTurn:5};
    app.unresolvedMechanics=['SOURCE_PERIODIC_DAMAGE_MAGNITUDE_NOT_PUBLISHED'];}
  }
  if(rule.mechanic==='periodic-desertion'&&percent!==null){app.values.currentTroopLossRatio=Math.min(1,percent);app.formulaClassification='SIMULATED_CURRENT_HP_RATIO';}
  if(rule.mechanic==='periodic-healing'){
    if(percent!==null){app.values.maxTroopHealRatio=Math.min(1,percent);app.formulaClassification='SIMULATED_SOURCE_MAGNITUDE_AS_MAX_HP_TICK_RATIO';
      app.valueEvidence={classification:'SOURCE_MAGNITUDE_WITH_SIMULATED_MAX_HP_INTERPRETATION',sourceDetail:detail,sourceValue:percent*100,unit:'percent_max_hp_per_turn'};
    }else{const rawHeal=detailFold.match(/^(-?\d+(?:[.,]\d+)?)\s*[·x*]\s*\d+\s*luot/);
      app.values.maxTroopHealRatio=.05;app.formulaClassification='SIMULATED_DEFAULT_5_PERCENT_MAX_HP_TICK_SOURCE_MAGNITUDE_UNKNOWN';
      app.valueEvidence={classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_SEMANTICS',sourceDetail:detail,sourceValue:rawHeal?Number(rawHeal[1].replace(',','.')):null,unit:'unknown',defaultPercentMaxHpPerTurn:5};
      app.unresolvedMechanics=['SOURCE_PERIODIC_HEALING_MAGNITUDE_SEMANTICS_NOT_PUBLISHED'];}
  }
  if(rule.mechanic==='morale-on-damage'){
    const m=detailFold.match(/(\d+)\s*si khi/)||following.match(/(?:tang|hoi)\s+(\d+)\s*si khi/),raw=!m&&detailFold.match(/^(-?\d+(?:[.,]\d+)?)(?:\s*[·x*]\s*\d+\s*luot)?/);
    if(m)app.values.moraleOnDamage=Math.min(130,Number(m[1]));
    else if(raw&&/si khi/.test(mobileTextKey(catalog.ing||''))){
      app.values.moraleOnDamage=Math.min(130,Math.max(0,Number(raw[1].replace(',','.'))));
      app.formulaClassification='SOURCE_EXACT_EFFECT_DETAIL_WITH_MORALE_ON_DAMAGE_DESCRIPTION';
      app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL_AND_CATALOG_DESCRIPTION',sourceDetail:detail,sourceValue:app.values.moraleOnDamage,unit:'morale_on_each_damage_event'};
    }else continue;
  }
  if(rule.mechanic==='periodic-morale-loss'){
    const m=detailFold.match(/(\d+)\s*si khi/)||following.match(/(?:giam|mat)\s+(\d+)\s*si khi/),raw=!m&&detailFold.match(/^(-?\d+(?:[.,]\d+)?)/);
    if(m)app.values.periodicMoraleLoss=Math.min(130,Number(m[1]));
    else if(raw&&/si khi.{0,50}(?:moi luot|giam)|(?:giam|mat).{0,50}si khi/.test(mobileTextKey(catalog.ing||'')+' '+mobileTextKey(sourceEffect.desc||''))){
      app.values.periodicMoraleLoss=Math.min(130,Math.abs(Number(raw[1].replace(',','.'))));
      app.formulaClassification='SOURCE_EXACT_EFFECT_DETAIL_WITH_PERIODIC_MORALE_LOSS_DESCRIPTION';
      app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL_AND_CATALOG_DESCRIPTION',sourceDetail:detail,sourceValue:app.values.periodicMoraleLoss,unit:'morale_per_owner_turn'};
    }else continue;
  }
  if(rule.mechanic==='attack-defense-per-ally-withdrawal'){
    app.values={attackPerLostAlly:.25,attackPerLostEnemy:.5,defensePerLostAlly:.10,defensePerLostEnemy:.20,defenseCap:.80};
    app.formulaClassification='SOURCE_EXACT_STACK_COUNTS_AND_RATES_WITH_NATIVE_BATTLE_WITHDRAWAL_COUNTS';
    app.valueEvidence={classification:'SOURCE_EXACT_BUFF_DESCRIPTION',sourceEffectId:id,attackPerLayer:.25,defensePerLayer:.10,
      layersPerAllyWithdrawn:1,layersPerEnemyWithdrawn:2,defenseCap:.80};
  }
  if(rule.mechanic==='defense-per-beneficial-effect'){
    app.values={defenseBonusPerBeneficialEffect:percent??.10,defenseBonusCap:.80};
    app.formulaClassification=percent!==null?'SOURCE_EXACT_PERCENT_PER_BENEFICIAL_EFFECT_WITH_SIMULATED_80_PERCENT_CAP':'SIMULATED_10_PERCENT_PER_BENEFICIAL_EFFECT_WITH_80_PERCENT_CAP';
    app.valueEvidence=percent!==null?{classification:'SOURCE_EXACT_EFFECT_DETAIL_WITH_SIMULATED_STATUS_COUNT_AND_CAP',sourceDetail:detail,
      sourcePercentPerBeneficialStatus:percent*100,simulatedCapPercent:80}:
      {classification:'SIMULATED_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:id,sourceDescription:catalog.ing,defaultPercentPerBeneficialStatus:10,simulatedCapPercent:80};
    if(percent===null)app.unresolvedMechanics=['SOURCE_DEFENSE_PER_BENEFICIAL_EFFECT_MAGNITUDE_NOT_PUBLISHED'];
  }
  if(rule.mechanic==='morale-on-normal-or-counter'){
    const raw=detailFold.match(/^(-?\d+(?:[.,]\d+)?)/),description=mobileTextKey(catalog.ing||'');
    if(raw&&/(?:si khi|quan si khi)/.test(description)){
      app.values={moraleOnNormalOrCounter:Math.max(0,Number(raw[1].replace(',','.')))};
      app.formulaClassification='SOURCE_EXACT_MORALE_DETAIL_WITH_NORMAL_AND_COUNTER_TRIGGER_FROM_CATALOG';
      app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL_AND_CATALOG_DESCRIPTION',sourceDetail:detail,
        sourceMoralePerNormalOrCounter:app.values.moraleOnNormalOrCounter};
    }else{
      app.values={moraleOnNormalOrCounter:15};app.formulaClassification='SIMULATED_15_MORALE_TO_LIVING_ALLIES_ON_NORMAL_ATTACK_OR_COUNTER';
      app.valueEvidence={classification:'SIMULATED_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:id,sourceDescription:catalog.ing,
        defaultMoralePerNormalOrCounter:15};app.unresolvedMechanics=['SOURCE_MORALE_AMOUNT_NOT_PUBLISHED'];
    }
  }
  if(rule.mechanic==='damage-reduction-to-non-taunter'){
    const reduction=percent!==null&&percent>=0&&percent<=1?percent:.30;
    app.values.nonTaunterDamageMultiplier=1-reduction;
    app.formulaClassification=percent!==null&&percent>=0&&percent<=1?'SOURCE_PERCENT_WITH_TARGET_RELATIONSHIP_ADAPTER':'SIMULATED_30_PERCENT_NON_TAUNTER_DAMAGE_REDUCTION';
    app.valueEvidence={classification:app.formulaClassification,sourceDetail:detail,damageReductionPercent:reduction*100};
  }
  if(rule.mechanic==='fire-god'){
    const raw=detailFold.match(/^(\d+(?:[.,]\d+)?)/),description=mobileTextKey(catalog.ing||sourceEffect.desc||'');
    if(raw&&/hoi.{0,35}si khi/.test(description)){
      app.values={moraleOnBurningHit:Math.max(0,Number(raw[1].replace(',','.')))};
      app.formulaClassification='SOURCE_EXACT_EFFECT_DETAIL_WITH_BURNING_HIT_MORALE_TRIGGER';
      app.valueEvidence={classification:'SOURCE_EXACT_EFFECT_DETAIL_AND_CATALOG_DESCRIPTION',sourceDetail:detail,
        sourceMoralePerHitAgainstBurningTarget:app.values.moraleOnBurningHit,requiredTargetEffectIds:['22','68']};
    }else{
      app.values={moraleOnBurningHit:15};app.formulaClassification='SIMULATED_15_MORALE_ON_HIT_AGAINST_BURNING_TARGET';
      app.valueEvidence={classification:'SIMULATED_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:id,sourceDescription:catalog.ing,
        defaultMoralePerHitAgainstBurningTarget:15};app.unresolvedMechanics=['SOURCE_FIRE_GOD_MORALE_AMOUNT_NOT_PUBLISHED'];
    }
    if(id==='124'){
      // Source specifies additional damage against burning units, but no coefficient.
      app.values.damageToBurningMultiplier=1.20;
      app.valueEvidence={...app.valueEvidence,damageMultiplierClassification:'SIMULATED_20_PERCENT_EXTRA_DIRECT_DAMAGE',simulatedDamageMultiplier:1.20};
    }
  }
  if(rule.mechanic==='attribute-increase'){
    const amountMatch=fold.match(/(?:tang\s+)?toan bo chi huy,\s*vo,\s*tri cua ta\s*(\d+)(?:\s*\+\s*\{([^}]+)\})?\s*diem/)||
      detailFold.match(/^(\d+)(?:\s*\+\s*\{?([^}]+)\}?)?/);
    const fixed=amountMatch?Number(amountMatch[1]):null,variable=amountMatch?.[2]||null;
    if(Number.isFinite(fixed)){
      const simulatedVariableAmount=variable?mobileSourceMoraleVariableAmount(fixed):0;
      app.values.attributeFlat=fixed+simulatedVariableAmount;
      app.values.attributeFlatFixed=fixed;
      app.values.attributeFlatVariable=variable;
      app.values.attributeFlatSimulatedVariable=simulatedVariableAmount;
      app.formulaClassification=variable?'SOURCE_FIXED_ATTRIBUTE_PLUS_SIMULATED_BOUNDED_VARIABLE':'SOURCE_EXACT_ATTRIBUTE_FLAT';
      app.valueEvidence={classification:variable?'SOURCE_FIXED_WITH_SIMULATED_VARIABLE':'SOURCE_EXACT_ATTRIBUTE_DETAIL',sourceDetail:detail,
        sourceFixedValue:fixed,sourceVariable:variable,simulatedVariableAmount,unit:'flat_attack_attributes'};
    }else{
      app.values.attributeFlat=30;app.formulaClassification='SIMULATED_30_FLAT_ATTRIBUTE_FALLBACK';
      app.valueEvidence={classification:'SIMULATED_WITH_UNPUBLISHED_SOURCE_MAGNITUDE',sourceEffectId:id,defaultFlatAttribute:30};
      app.unresolvedMechanics=['SOURCE_ATTRIBUTE_MAGNITUDE_NOT_PUBLISHED'];
    }
  }
  const needsValue=['damage-per-harmful','debuff-resistance','periodic-desertion','periodic-healing','counter-increase','damage-reduction','attack-increase','stackable-attack-increase','attack-reduction','critical-increase','defense-reduction','magic-defense-reduction','tactic-defense-reduction','all-defense-reduction','dragon-attack-increase',
   'physical-attack-increase','magic-attack-increase','tactic-attack-increase','physical-attack-reduction','magic-attack-reduction','tactic-attack-reduction','progressive-vulnerability','random-maximum-damage','spreading-burn',
   'skill-damage-per-beneficial-buff','healing-reduction','healing-received-increase','lifesteal'].includes(rule.mechanic);
  if(needsValue&&percent===null&&sourceBuffScaleValue===null&&!['random-maximum-damage','spreading-burn','periodic-healing','counter-increase'].includes(rule.mechanic))continue;
  rows.push(app);
 }
 const extra=wikiExtraSourceApplications(skill,effects,rows),conditional=mobileSourceConditionalApplications(skill,effects,[...rows,...extra]),statusKinds={
  all:MOBILE_ATTACK_UP_STATUS,physical:MOBILE_PHYSICAL_ATTACK_UP_STATUS,magic:MOBILE_MAGIC_ATTACK_UP_STATUS,tactic:MOBILE_TACTIC_ATTACK_UP_STATUS
 };
 return rows.concat(extra,conditional,mobileSourceStatApplications(skill,statusKinds,[...rows,...extra,...conditional]),mobileSourceCriticalDamageApplications(skill,effects));
}
// === WIKI-SKILL-STAT-ADAPTER ===
function mobileSourceStatApplications(skill,statusKinds,existing=[]){
 const text=mobileTextKey(skill?.desc||''),rows=[],seen=new Set();
 const pattern=/(tat ca tan cong|vat cong|phap cong|muu cong)\s+(?:cua\s+)?(toan phe ta|toan phe dich|ban than|muc tieu|doi phuong)\s+(tang|giam)\s+(\d+(?:[.,]\d+)?)(?:\s*\+\s*\{([^}]+)\})?\s*%/g;
 const specs={
  'tat ca tan cong':['all','outgoingDamageMultiplier'],'vat cong':['physical','physicalDamageMultiplier'],
  'phap cong':['tactic','tacticDamageMultiplier'],'muu cong':['magic','magicDamageMultiplier']
 };
 const scopes={'toan phe ta':'allies','toan phe dich':'enemies','ban than':'self','muc tieu':'targets','doi phuong':'targets'};
 for(const match of text.matchAll(pattern)){
  const [kindKey,field]=specs[match[1]],scope=scopes[match[2]],kind=statusKinds?.[kindKey];
  if(!kind||!scope)continue;
  const value=Number(match[4].replace(',','.')),end=match.index+match[0].length;
  if(!Number.isFinite(value)||value<0||value>1000)continue;
  const tail=text.slice(end,end+80),duration=tail.match(/^\s*,?\s*duy tri\s+(\d+)\s+luot/);
  if(!duration)continue;
  const duplicate=existing.some(app=>app.kind===kind&&app.scope===scope&&Number.isFinite(app.values?.[field]));
  if(duplicate)continue;
  const key=match.index+':'+field+':'+scope;if(seen.has(key))continue;seen.add(key);
  const pct=value/100,sign=match[3]==='giam'?-1:1;
  const percentFactor=Math.max(0,1+sign*pct),variable=match[5]||null;
  const prefix=text.slice(Math.max(0,match.index-70),match.index),chanceMatch=[...prefix.matchAll(/(\d+(?:[.,]\d+)?)\s*%\s*(?:khien|giup)/g)].at(-1);
  const chance=chanceMatch?clamp(Number(chanceMatch[1].replace(',','.'))/100,0,1):1;
  const displayName={'tat ca tan cong':'Toàn bộ tấn công','vat cong':'Vật Công','phap cong':'Pháp Công','muu cong':'Mưu Công'}[match[1]];
  rows.push({sourceId:'skill-stat:'+String(skill?.name||'unnamed')+':'+field,sourceName:displayName,
   sourceDescription:String(skill?.desc||''),kind,mechanic:'source-literal-stat-modifier',scope,turns:clamp(Number(duration[1]),1,31),chance,values:{[field]:percentFactor},
   formulaClassification:variable?'SOURCE_FIXED_PERCENT_COMPONENT_WITH_UNKNOWN_VARIABLE':'SOURCE_EXACT_LITERAL_PERCENT_AND_DURATION',
   unresolvedMechanics:variable?['SOURCE_STAT_PERCENT_VARIABLE_UNRESOLVED']:[]});
 }
 return rows;
}
function mobileSourceCriticalDamageApplications(skill,effects=[]){
 const text=mobileTextKey(skill?.desc||''),effect=(effects||[]).find(row=>String(row?.id)==='127');
 if(!effect)return [];
 const target=text.match(/(?:sat thuong bao kich cua ban than|ban than.{0,35}sat thuong bao kich).{0,45}(?:tang den|tang len)\s*(\d+(?:[.,]\d+)?)\s*%/);
 if(!target)return [];
 const detailText=mobileTextKey(effect.detail||''),turns=detailText.match(/(\d+)\s*luot/)||text.slice(target.index+target[0].length).match(/^\s*,?\s*duy tri\s+(\d+)\s*luot/);
 if(!turns)return [];
 const targetMultiplier=Number(target[1].replace(',','.'))/100,detailPercent=detailText.match(/(\d+(?:[.,]\d+)?)\s*%/);
 if(!Number.isFinite(targetMultiplier)||targetMultiplier<1||targetMultiplier>10)return [];
 return [{sourceId:'127',sourceName:MOBILE_BUFFS.records?.['127']?.name||effect.name||'Bạo Thương',
   sourceDescription:MOBILE_BUFFS.records?.['127']?.ing||'Sát thương bạo kích tăng.',sourceEffectDescription:effect.desc||'',detail:effect.detail||'',
   kind:MOBILE_SOURCE_CRIT_DAMAGE,mechanic:'critical-damage-target',scope:'self',turns:clamp(Number(turns[1]),1,31),chance:1,
   values:{criticalDamageTargetMultiplier:targetMultiplier,sourceEffectDetailBonus:detailPercent?Number(detailPercent[1].replace(',','.'))/100:null},
   trigger:'ON_CRITICAL_HIT',triggerClassification:'SOURCE_EXACT_TARGET_TEXT',
   formulaClassification:'SOURCE_EXACT_CRITICAL_DAMAGE_TARGET_DERIVED_FROM_SIMULATED_P2_BASE',
   valueEvidence:{classification:'SOURCE_EXACT_TARGET_WITH_SIMULATED_BASELINE_CONVERSION',sourceTargetCriticalDamageMultiplier:targetMultiplier,
     sourceEffectDetailBonus:detailPercent?Number(detailPercent[1].replace(',','.'))/100:null,simulatedP2BaseCriticalDamageMultiplier:MOBILE_P2_BASE_CRIT_DAMAGE_MULTIPLIER},
   unresolvedMechanics:['P2_BASE_CRITICAL_DAMAGE_MULTIPLIER_SIMULATED_AS_142_PERCENT']}];
}
// === END WIKI-SKILL-STAT-ADAPTER ===
function mobileDescriptorCore(skill,role,boss,effects=[]){
 const source=skill&&typeof skill==='object'&&!Array.isArray(skill)?skill:null;
 if(!source)return inferredDescriptor(skill,role,boss);
 const name=String(source.name||'Chiến pháp'),text=String(source.desc||''),fold=text.toLocaleLowerCase('vi');
 const out=inferredDescriptor(name,role,boss),sourceFold=mobileTextKey(text);
 out.tag=name;out.sourceSkillName=name;out.sourceDescription=text;
 const sourceCost=sourceFold.match(/\[\s*(\d+)\s+si khi\s*\]/)||sourceFold.match(/(?:can|dung|tan cong)\s+(\d+)\s+si khi(?:\s+de thi trien)?/);
 if(sourceCost){
  const raw=Number(sourceCost[1]);
  if(Number.isSafeInteger(raw)){
   out.sourceMoraleCostRaw=raw;out.sourceMoraleCost=clamp(raw,100,200);
   out.sourceMoraleCostClassification=raw===out.sourceMoraleCost?'SOURCE_EXACT_BRACKETED_SKILL_COST':'PROJECT_SIMULATED_NATIVE_P2_MORALE_COST_BOUND';
  }
 }
 if(/(?:kẻ địch|đơn vị địch|tướng địch)\s+ngẫu nhiên/i.test(text))out.sourceTargetMode='RANDOM_ENEMY';
 if(/(?:đơn vị|tướng|mục tiêu).{0,60}sinh lực thấp nhất/i.test(text))out.sourceTargetMode='LOWEST_HP_ENEMY';
 if(/tat ca don vi tren san ngoai tru ban than/.test(sourceFold))out.sourceTargetMode='ALL_UNITS_EXCEPT_SELF';
 // One source skill can use different targets for damage and a secondary
 // effect. Keep the primary low-HP target here; the dispel has its own scope.
 if(!/don vi sinh luc thap nhat/.test(sourceFold)&&/(?:don vi dich|dich).{0,40}(?:linh it nhat|it quan nhat)/.test(sourceFold))out.sourceTargetMode='LEAST_TROOPS';
 if(/cang it.{0,55}cang cao/.test(sourceFold))out.sourceLowTroopScaling='SIMULATED_LINEAR_50_PERCENT_AT_ZERO_CURRENT_HP';
 const moraleBranch=sourceFold.match(/neu (?:diet duoc|danh bai) muc tieu[\s\S]{0,160}?hoi\s+(\d+)\s+si khi/);
 if(moraleBranch){
   const tail=sourceFold.slice(moraleBranch.index+moraleBranch[0].length),survivalMorale=tail.match(/neu khong[\s\S]{0,360}?ban than hoi\s+(\d+)\s+si khi/);
   out.sourceConditionalMorale={onKill:Number(moraleBranch[1]),onSurvival:survivalMorale?Number(survivalMorale[1]):0,classification:'SOURCE_EXACT'};
   const onActionMorale=sourceFold.match(/(?:ban than|toan phe ta) hoi\s+(\d+)\s+si khi[\s\S]{0,80}?neu diet duoc muc tieu/);
   if(onActionMorale)out.sourceConditionalMorale.onAction=Number(onActionMorale[1]);
   const noKillAt=tail.indexOf('neu khong'),noKillClause=noKillAt>=0?tail.slice(noKillAt,noKillAt+280):'',
     controlDuration=noKillClause.match(/duy tri\s+(\d+)\s+luot/),
     survivalControl=/(?:muc tieu|don vi dich)/.test(noKillClause)&&/hon loan/.test(noKillClause)?controlDuration:null;
   if(survivalControl)out.sourceConditionalMorale.onSurvivalStatus={sourceId:'2',sourceName:'Hỗn Loạn',sourceDescription:MOBILE_BUFFS.records?.['2']?.ing||'',
     kind:MOBILE_CONTROL_STATUS,turns:Number(survivalControl[1]),chance:1,values:{skipActionChance:1},classification:'SOURCE_EXACT'};
 }
 const conditionalDeathSource=(effects||[]).find(effect=>['48','73'].includes(String(effect?.id))&&
   mobileTextKey(effect?.name||'')===mobileTextKey(MOBILE_BUFFS.records?.[String(effect.id)]?.name||'Tử Thần'));
 if(out.sourceConditionalMorale&&conditionalDeathSource){
   out.sourceConditionalMorale.sourceEffectId=String(conditionalDeathSource.id);out.sourceConditionalMorale.sourceEffectName=conditionalDeathSource.name;
   out.sourceConditionalMorale.sourceEffectClassification='SOURCE_EXACT_CONDITIONAL_KILL_MORALE_AND_SURVIVAL_CONTROL';
 }
 out.sourceApplications=mobileSourceApplications(source,effects);
 // Reuse explicitly granted, supported catalogue tags for both heroes and NPCs.
 const supplemental=mobileHeroExplicitTagApps(source,out.sourceApplications);if(supplemental.length)out.sourceApplications.push(...supplemental);
 out.sourceMoraleEffects=mobileSourceMoraleEffects(text);
 const sourceMoraleHasVariable=out.sourceMoraleEffects.some(effect=>effect.variable),
   sourceMoraleVariableUnresolved=out.sourceMoraleEffects.some(effect=>effect.variable&&!Number.isFinite(effect.simulatedVariableAmount));
 const roleTagParts=new Set(['vat ly','thuong','c. phap','c.phap','ke','ke sach','ho tro','chien','chien phap']);
 const isSourceRoleTag=tag=>tag.split('+').every(part=>roleTagParts.has(part.trim()));
 const isSourceCostTag=tag=>/^\s*\d+\s+si khi\s*$/.test(tag)&&Number.isSafeInteger(out.sourceMoraleCostRaw)&&Number(tag.match(/\d+/)[0])===out.sourceMoraleCostRaw;
 // Effect records are keyed by the captured Wiki ID. Some skill text uses the
 // short buff-page name while the NPC effect row exposes the longer effect
 // name (for example `[Phản]` versus effect ID 6 `Phản Kích`). Count a tag as
 // covered only after its matching source effect has actually been adapted.
 const appliedSourceTags=new Set(out.sourceApplications.flatMap(app=>[
   mobileTextKey(app.sourceName),mobileTextKey(MOBILE_BUFFS.records?.[String(app.sourceId)]?.name),
  mobileTextKey(app.conditionSourceName),
   mobileTextKey(app.stackTrigger?.sourceName),
   ...(MOBILE_SOURCE_SKILL_TAG_ALIASES[String(app.sourceId)]||[]).map(mobileTextKey)
 ]).filter(Boolean));
 if(out.sourceConditionalMorale?.sourceEffectId){
   const sourceId=String(out.sourceConditionalMorale.sourceEffectId),sourceName=mobileTextKey(out.sourceConditionalMorale.sourceEffectName||MOBILE_BUFFS.records?.[sourceId]?.name);
   if(sourceName)appliedSourceTags.add(sourceName);
 }
 const unresolvedSourceTags=[...sourceFold.matchAll(/\[([^\]]+)\]/g)].map(match=>mobileTextKey(match[1]))
   .filter(tag=>!isSourceRoleTag(tag)&&!isSourceCostTag(tag)&&!appliedSourceTags.has(tag));
 const unresolvedMoraleText=/(?:hoi(?: phuc)?|tang|giam|mat)\s+\d+(?:\s*\+\s*\{[^}]+\})?\s+si\s+khi/.test(sourceFold)&&!out.sourceMoraleEffects.length;
 const unresolvedDuration=/duy tri\s+\d+\s+luot/.test(sourceFold)&&!out.sourceApplications.length;
 const hasUnresolvedSecondary=unresolvedSourceTags.length>0||unresolvedMoraleText||unresolvedDuration;
 if(out.sourceApplications.length){out.sourceSkillClassification='SOURCE_TEXT_AND_EFFECT_ADAPTER';
   out.skillFieldProvenance={name:'SOURCE_EXACT',description:'SOURCE_EXACT',coefficient:'UNRESOLVED',target:'UNRESOLVED',secondaryEffects:'SOURCE_EFFECT_CATALOG_ADAPTED'};
   if(/^\s*\[Hỗ Trợ\]/i.test(text)&&!/trị liệu|hồi phục.{0,12}(?:binh|lính)/i.test(text)){
     out.pattern='heal';out.kind='magic';out.mult=0;out.healCount=5;out.sourceNoHealing=true;
   }
 }
 if(!out.skillFieldProvenance)out.skillFieldProvenance={name:'SOURCE_EXACT',description:'SOURCE_EXACT',coefficient:'UNRESOLVED',target:'UNRESOLVED',secondaryEffects:'UNRESOLVED'};
 if(!out.sourceSkillClassification)out.sourceSkillClassification='SOURCE_TEXT_WITH_P2_ADAPTER';
 const pureMorale=out.sourceMoraleEffects.length&&!/(?:gây|chịu|tấn công|trị liệu|hồi phục)\b/i.test(text);
 if(pureMorale){
   const ally=out.sourceMoraleEffects.find(effect=>effect.delta>0&&['allies','other-allies','self'].includes(effect.scope));
   out.pattern='morale';out.kind='tactic';out.mult=0;out.bonusMorale=ally?.delta||0;
   out.sourceMoraleOnly=true;out.sourceMoraleScope=ally?.scope==='other-allies'?'OTHER_ALLIES':ally?.scope==='allies'?'ALL_ALLIES':'SOURCE_SCOPED';
   out.sourceSkillClassification='SOURCE_MORALE_ONLY_ADAPTED';
   out.skillFieldProvenance.coefficient='NOT_APPLICABLE_MORALE_ONLY';
   out.skillFieldProvenance.target='DERIVED_FROM_SOURCE';
   out.skillFieldProvenance.secondaryEffects=sourceMoraleVariableUnresolved?'UNRESOLVED_SOURCE_MORALE_VARIABLE':
     sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':'SOURCE_MORALE_EFFECTS_ADAPTED';
   return out;
 }
 const selfHeal=sourceFold.match(/ban than nhan tri lieu\s*\(\s*muc tri lieu bang\s*(\d+(?:[.,]\d+)?)\s*%\s*muu cong\s*\)/);
 if(selfHeal){
   out.pattern='heal';out.kind='magic';out.mult=Number(selfHeal[1].replace(',','.'))/100;out.healCount=1;out.sourceHealTargetMode='SELF';
   out.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';out.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';
   out.skillFieldProvenance.target='SOURCE_EXACT';out.skillFieldProvenance.secondaryEffects=sourceMoraleVariableUnresolved?'UNRESOLVED_SOURCE_MORALE_VARIABLE':
     sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':out.sourceMoraleEffects.length?'SOURCE_HEAL_AND_MORALE_ADAPTED':out.sourceApplications.length?'SOURCE_HEAL_AND_STATUS_ADAPTED':'SOURCE_TEXT_RETAINED';
   return out;
 }
 const randomAllyHeal=sourceFold.match(/tri lieu\s+1\s+tuong phe ta ngau nhien\s*\(\s*muc tri lieu bang\s*(\d+(?:[.,]\d+)?)\s*%\s*muu cong\s*\)/);
 if(randomAllyHeal){
   out.pattern='heal';out.kind='magic';out.mult=Number(randomAllyHeal[1].replace(',','.'))/100;out.healCount=1;out.sourceHealTargetMode='RANDOM_ALLY';
   out.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';out.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';
   out.skillFieldProvenance.target='SOURCE_EXACT';out.skillFieldProvenance.secondaryEffects=sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':out.sourceMoraleEffects.length?'SOURCE_HEAL_AND_MORALE_ADAPTED':'SOURCE_HEAL_COEFFICIENT_ADAPTED';
   return out;
 }
 const teamHealWaves=sourceFold.match(/tri lieu toan phe ta\s+(\d+)\s+lan\s*\(\s*muc tri lieu lan luot bang\s*([^)]+?)\s*muu cong\s*\)/);
 if(teamHealWaves){
   const count=Number(teamHealWaves[1]),coefficients=[...teamHealWaves[2].matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(match=>Number(match[1].replace(',','.'))/100);
   if(Number.isInteger(count)&&count>0&&count<=5&&coefficients.length===count&&coefficients.every(value=>Number.isFinite(value)&&value>=0&&value<=20)){
     out.pattern='heal';out.kind='magic';out.mult=coefficients[0];out.healCount=5;out.sourceHealTargetMode='ALL_ALLIES';
     out.sourceHealWaves=coefficients.map(mult=>({targetMode:'ALL_ALLIES',mult,classification:'SOURCE_EXACT_ORDERED_COEFFICIENT'}));
     out.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';out.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';
     out.skillFieldProvenance.target='SOURCE_EXACT';out.skillFieldProvenance.secondaryEffects=sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':out.sourceMoraleEffects.length?'SOURCE_HEAL_WAVES_AND_MORALE_ADAPTED':'SOURCE_HEAL_WAVES_ADAPTED';
     return out;
   }
 }
 const unmeasuredTeamHeal=sourceFold.match(/hoi phuc toan bo linh cua ta\s+(\d+)\s+lan/);
 if(unmeasuredTeamHeal){
   const count=Number(unmeasuredTeamHeal[1]);
   if(Number.isInteger(count)&&count>0&&count<=5){
     const mult=.20;
     out.pattern='heal';out.kind='magic';out.mult=mult;out.healCount=5;out.sourceHealTargetMode='ALL_ALLIES';
     out.sourceHealWaves=Array.from({length:count},()=>({targetMode:'ALL_ALLIES',mult,classification:'SIMULATED_20_PERCENT_MAGIC_ATTACK_HEAL'}));
     out.sourceSkillClassification='SIMULATED_SOURCE_HEAL_WAVES_WITH_SOURCE_TARGET';out.skillFieldProvenance.coefficient='SIMULATED_20_PERCENT_PER_WAVE';
     out.skillFieldProvenance.target='SOURCE_EXACT';out.skillFieldProvenance.secondaryEffects=out.sourceApplications.length?'SOURCE_STATUS_AND_SIMULATED_HEAL_WAVES_ADAPTED':'SIMULATED_SOURCE_HEAL_WAVES';
     out.sourceHealClassification='SIMULATED_20_PERCENT_MAGIC_ATTACK_PER_UNMEASURED_WAVE';
     return out;
   }
 }
 // A source cast-cost prefix ("Tấn công 500 sĩ khí") is not a damage clause.
 const damageStart=fold.search(/(?:gây|chịu|tấn công)\s+(?:cho\s+)?(?!\d+\s+sĩ khí)/);
 const damageClause=damageStart>=0?text.slice(damageStart,damageStart+240).split(/[;。]/,1)[0]:'';
 const targetContext=damageStart>=0?fold.slice(0,Math.min(fold.length,damageStart+120)):fold;
 const percent=damageClause.match(/(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*%/);
 // Read the lane adjacent to the primary damage coefficient, not a later buff or recoil clause.
 const damageLane=(percent?damageClause.slice(percent.index+percent[0].length,percent.index+percent[0].length+55).split(/[,.;。]/,1)[0]:damageClause).toLocaleLowerCase('vi');
 // Native P2 axes: Vật = atk/def; Pháp = catk/tdef; Mưu = matk/mdef.
 const sourceKind=/mưu công/.test(damageLane)?'magic':
   /pháp công|sát thương phép/.test(damageLane)?'tactic':
   /sát thương vật lý|vật công/.test(damageLane)?'physical':
   /\[c\. pháp\]/i.test(text)?'tactic':
   /\[kế sách\]/i.test(text)?'magic':
   /\[vật lý\]|\[thường\]/i.test(text)?'physical':out.kind;
 let sourcePattern=null,targetProvenance='SOURCE_TARGET_TEXT_NOT_MAPPED';
 if(/tat ca don vi tren san ngoai tru ban than/.test(mobileTextKey(targetContext))){sourcePattern='all';targetProvenance='SOURCE_ALL_FIELD_ENTITIES_EXCEPT_SELF_WITH_NATIVE_P2_CROSS_TEAM_ADAPTER';}
 else if(/toàn phe địch/.test(targetContext)){sourcePattern='all';targetProvenance='DERIVED_FROM_SOURCE';}
 else if(/hàng ngang/.test(targetContext)){sourcePattern='row';targetProvenance='DERIVED_FROM_SOURCE';}
 else if(/hàng dọc|hàng thẳng/.test(targetContext)){sourcePattern='column';targetProvenance='DERIVED_FROM_SOURCE';}
 else if(/hàng sau/.test(targetContext)){sourcePattern='back';targetProvenance='DERIVED_FROM_SOURCE';}
 else if(/(?:đơn vị|tướng|mục tiêu).{0,60}sinh lực thấp nhất/i.test(targetContext)){sourcePattern='single';targetProvenance='SOURCE_LOWEST_HP_TARGET';}
 else if(/(?:kẻ địch|đơn vị địch|tướng địch)\s+ngẫu nhiên/i.test(targetContext)){sourcePattern='single';targetProvenance='SOURCE_RANDOM_ENEMY';}
 else if(/1 kẻ địch|một kẻ địch|cho 1 địch|cho một địch|đơn vị địch.{0,40}(?:lính ít nhất|ít quân nhất)|địch.{0,40}lính ít nhất/.test(targetContext)){sourcePattern='single';targetProvenance='DERIVED_FROM_SOURCE';}
 // Mixed damage + explicit team healing is a secondary action, not a replacement
 // of the primary damage lane. Keep source ordering and existing native heal.
 const postHeal=fold.match(/trị liệu toàn phe ta(?:\s+(\d+)\s+lần)?\s*\(\s*mức trị liệu bằng\s*(\d+(?:[.,]\d+)?)\s*%\s*mưu công\s*\)/);
 const primaryBeforeHeal=!!(postHeal&&percent&&sourcePattern&&damageStart>=0&&damageStart+percent.index<postHeal.index&&/mưu công|pháp công|vật công|sát thương vật lý|sát thương phép/.test(damageLane));
 if(primaryBeforeHeal){
   const count=Number(postHeal[1]||1),mult=Number(postHeal[2].replace(',','.'))/100;
   if(Number.isInteger(count)&&count>=1&&count<=5&&Number.isFinite(mult)&&mult>0&&mult<=20)
     out.sourcePostDamageHeal={count,mult,targetMode:'ALL_ALLIES',classification:'SOURCE_EXACT_POST_DAMAGE_MAGIC_HEAL'};
 }
 if(/trị liệu toàn phe ta/.test(fold)&&!primaryBeforeHeal){
   const heal=text.match(/(?:mức trị liệu bằng|trị liệu bằng|trị liệu toàn phe ta[^()]*\()\s*(\d+(?:[.,]\d+)?)\s*%\s*mưu công/i);
   if(heal){out.pattern='heal';out.kind='magic';out.mult=Number(heal[1].replace(',','.'))/100;out.healCount=5;
     out.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';out.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';
     out.skillFieldProvenance.target='DERIVED_FROM_SOURCE';
     const repeatHeal=fold.match(/(\d+)\s*lần\s+trị liệu|trị liệu toàn phe ta\s+(\d+)\s*lần/);
     const count=Number(repeatHeal?.[1]||repeatHeal?.[2]||1);
     if(Number.isInteger(count)&&count>1&&count<=5){
       out.sourceHealTargetMode='ALL_ALLIES';
       out.sourceHealWaves=Array.from({length:count},()=>({targetMode:'ALL_ALLIES',mult:out.mult,classification:'DERIVED_REPEATED_SOURCE_HEAL_COEFFICIENT'}));
       out.skillFieldProvenance.secondaryEffects=hasUnresolvedSecondary?'SOURCE_HEAL_WAVES_ADAPTED_WITH_UNRESOLVED_CLAUSES':'SOURCE_HEAL_WAVES_ADAPTED';
     }else out.skillFieldProvenance.secondaryEffects='SOURCE_TEXT_RETAINED';
     return out;}
 }
 if(percent&&sourcePattern){
   let raw=percent[1],amount;
   if(raw.includes('.')&&/^\d{1,3}(?:\.\d{3})+$/.test(raw))amount=Number(raw.replaceAll('.',''));
   else amount=Number(raw.replace(',','.'));
   const orderedHits=sourceFold.match(/(\d+)\s+lan sat thuong\s*,?\s*lan luot (?:la|bang|thanh)\s*((?:\d+(?:[.,]\d+)?\s*%\s*(?:[,/]\s*)?)+)/),orderedCoefficients=orderedHits?[...orderedHits[2].matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(match=>Number(match[1].replace(',','.'))/100):[];
   const repeated=damageClause.match(/(\d+)\s*lần\s+(?:gây\s+)?(?:\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*%/i);
   out.pattern=sourcePattern;out.kind=sourceKind;out.mult=amount/100;
   if(sourcePattern!=='single'&&out.sourceTargetMode==='RANDOM_ENEMY')delete out.sourceTargetMode;
   const recoil=sourceFold.match(/(?:^|[,.;])\s*ban than chiu\s*(\d+(?:[.,]\d+)?)\s*%\s*(vat|phap|muu) cong(?:[,. ;]|$)/);
   if(recoil){const coefficient=Number(recoil[1].replace(',','.'))/100;if(Number.isFinite(coefficient)&&coefficient>0)out.sourceSelfDamage={kind:{vat:'physical',phap:'tactic',muu:'magic'}[recoil[2]],mult:Math.min(20,coefficient),sourceMultiplier:coefficient,classification:coefficient>20?'SOURCE_RECOIL_WITH_P2_SAFETY_CAP':'SOURCE_EXACT_RECOIL_COEFFICIENT'};}
   const moraleColumnAdditionalHit=sourceFold.match(/si khi giam cang nhieu.{0,50}st cang cao.{0,45}gay them cho dich hang thang\s+(\d+(?:[.,]\d+)?)\s*%\s*phap cong.{0,50}si khi muc tieu cang thap.{0,40}st cang cao/),
    moraleColumnDrain=out.sourceMoraleEffects.find(effect=>effect.scope==='targets'&&effect.delta<0);
   if(sourcePattern==='column'&&moraleColumnAdditionalHit&&moraleColumnDrain&&amount>0){
    const additionalCoefficient=Number(moraleColumnAdditionalHit[1].replace(',','.'));
    if(Number.isFinite(additionalCoefficient)&&additionalCoefficient>0){
     out.sourceHitCount=2;out.sourceHitMultipliers=[1,additionalCoefficient/amount];
     out.sourceHitCoefficientClassification='SOURCE_EXACT_TWO_COLUMN_CLAUSE_COEFFICIENTS';
     out.sourceMoraleDamageScaling={sourceDrain:Math.abs(moraleColumnDrain.delta),simulatedMaximumBonus:.5,moraleCap:130,
      classification:'SIMULATED_LINEAR_50_PERCENT_FROM_MORALE_DRAIN_AND_POST_DRAIN_MORALE',
      sourceClauses:['Sĩ khí giảm càng nhiều, sát thương càng cao','Sĩ khí mục tiêu càng thấp, sát thương càng cao']};
    }
   }
   // Explicit per-hit attack axes. Do not infer a missing lane from later buffs.
   const mixedHits=sourceFold.match(/(\d+)\s+lan sat thuong\s*,?\s*lan luot (?:la|bang|thanh)\s*((?:\d+(?:[.,]\d+)?\s*%\s*(?:vat|phap|muu) cong\s*(?:(?:[,/]|va)\s*)?)+)/);
   const mixedParts=mixedHits?[...mixedHits[2].matchAll(/(\d+(?:[.,]\d+)?)\s*%\s*(vat|phap|muu) cong/g)].map(m=>({mult:Number(m[1].replace(',','.'))/100,kind:{vat:'physical',phap:'tactic',muu:'magic'}[m[2]]})):[];
   if(mixedHits&&Number(mixedHits[1])===mixedParts.length&&mixedParts.length>1&&mixedParts.length<=20&&mixedParts[0].mult>0&&mixedParts.every(x=>Number.isFinite(x.mult)&&x.mult>=0&&x.mult<=20)){
     out.kind=mixedParts[0].kind;out.mult=mixedParts[0].mult;out.sourceHitCount=mixedParts.length;
     out.sourceHitMultipliers=mixedParts.map(x=>x.mult/out.mult);out.sourceHitKinds=mixedParts.map(x=>x.kind);
     out.sourceHitCoefficientClassification='SOURCE_EXACT_ORDERED_DAMAGE_AXES_AND_COEFFICIENTS';
   }else if(orderedHits&&Number(orderedHits[1])===orderedCoefficients.length&&orderedCoefficients.length>1&&orderedCoefficients[0]>0&&orderedCoefficients.every(value=>Number.isFinite(value)&&value>=0&&value<=20)){
     out.sourceHitCount=orderedCoefficients.length;out.sourceHitMultipliers=orderedCoefficients.map(value=>value/orderedCoefficients[0]);
     out.mult=orderedCoefficients[0];out.sourceHitCoefficientClassification='SOURCE_EXACT_ORDERED_COEFFICIENTS';
   }
   out.sourceSkillClassification='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED';
   out.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';out.skillFieldProvenance.target=targetProvenance;
   const sourceDamageOne=/bản thân nhận\s+\[\s*thiết bích\s*\]/i.test(text),duration=fold.match(/duy trì\s+(\d+)\s+lượt/);
   if(sourceDamageOne){out.applyAlly=MOBILE_DAMAGE_ONE_STATUS;if(duration)out.applyAllyDuration=Number(duration[1]);}
   if(out.sourceMoraleDamageScaling)out.skillFieldProvenance.secondaryEffects='SIMULATED_SOURCE_MORALE_DAMAGE_SCALING';
   else if(out.sourceHitCount>1)out.skillFieldProvenance.secondaryEffects=hasUnresolvedSecondary?'PRIMARY_MULTI_HIT_ADAPTED_OTHER_CLAUSES_UNRESOLVED':'SOURCE_MULTI_HIT_COEFFICIENTS_ADAPTED';
   else if(repeated&&Number(repeated[1])>1&&Number(repeated[1])<=20){out.sourceHitCount=Number(repeated[1]);out.sourceHitMultipliers=Array(out.sourceHitCount).fill(1);out.sourceHitCoefficientClassification='SOURCE_EXACT_REPEATED_EQUAL_COEFFICIENT';out.skillFieldProvenance.secondaryEffects=hasUnresolvedSecondary?'PRIMARY_MULTI_HIT_ADAPTED_OTHER_CLAUSES_UNRESOLVED':'SOURCE_MULTI_HIT_COEFFICIENTS_ADAPTED';}
   else if(sourceDamageOne)out.skillFieldProvenance.secondaryEffects=out.sourceApplications.length?'SOURCE_DAMAGE_ONE_AND_CATALOG_STATUSES_ADAPTED':'PARTIAL_SOURCE_DAMAGE_ONE_STATUS_ADAPTED';
   else if(out.sourceLowTroopScaling)out.skillFieldProvenance.secondaryEffects='SIMULATED_LOW_TROOP_DAMAGE_SCALING_WITH_SOURCE_TARGET_ADAPTED';
   else if(hasUnresolvedSecondary)out.skillFieldProvenance.secondaryEffects='UNRESOLVED_SECONDARY_EFFECTS';
   else if(sourceMoraleVariableUnresolved)out.skillFieldProvenance.secondaryEffects='UNRESOLVED_SOURCE_MORALE_VARIABLE';
   else if(sourceMoraleHasVariable)out.skillFieldProvenance.secondaryEffects='SIMULATED_SOURCE_MORALE_VARIABLE';
   else if(out.sourceApplications.length&&out.sourceMoraleEffects.length)out.skillFieldProvenance.secondaryEffects='SOURCE_STATUS_AND_MORALE_ADAPTED';
   else if(out.sourceApplications.length)out.skillFieldProvenance.secondaryEffects='SOURCE_EFFECT_CATALOG_ADAPTED';
   else if(out.sourceMoraleEffects.length)out.skillFieldProvenance.secondaryEffects='SOURCE_MORALE_EFFECTS_ADAPTED';
   else out.skillFieldProvenance.secondaryEffects='SOURCE_TEXT_RETAINED';
   return out;
 }
 const repeatedAllHit=sourceFold.match(/(?:toan phe dich|toan bo quan dich|tat ca don vi dich).{0,80}(\d+)\s+lan sat thuong/);
 if(repeatedAllHit&&sourcePattern==='all'){
   const count=Number(repeatedAllHit[1]);
   if(Number.isInteger(count)&&count>0&&count<=20){
     out.pattern='all';out.kind=sourceKind;out.mult=1;out.sourceHitCount=count;
     out.sourceHitMultipliers=Array(count).fill(1);out.sourceTargetMode='ALL_ENEMIES';
     out.sourceSkillClassification='SIMULATED_SOURCE_DAMAGE_WITH_SOURCE_TARGET_AND_HIT_COUNT_ADAPTED';
     out.skillFieldProvenance.coefficient='SIMULATED_100_PERCENT_PER_HIT';out.skillFieldProvenance.target='SOURCE_EXACT_ALL_ENEMIES';
     out.skillFieldProvenance.secondaryEffects=hasUnresolvedSecondary?'SOURCE_HIT_COUNT_AND_STATUSES_ADAPTED_WITH_UNRESOLVED_CLAUSES':
       sourceMoraleVariableUnresolved?'UNRESOLVED_SOURCE_MORALE_VARIABLE':sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':
       out.sourceApplications.length&&out.sourceMoraleEffects.length?'SOURCE_HIT_COUNT_STATUS_AND_MORALE_ADAPTED':
       out.sourceApplications.length?'SOURCE_HIT_COUNT_AND_STATUS_ADAPTED':'SOURCE_HIT_COUNT_ADAPTED';
     out.sourceHitCoefficientClassification='SIMULATED_EQUAL_100_PERCENT_COEFFICIENTS';
     return out;
   }
 }
 if(sourcePattern==='single'&&out.sourceTargetMode==='LOWEST_HP_ENEMY'&&/(?:gay|chiu|tan cong|phap cong)/.test(sourceFold)){
   out.pattern='single';out.kind=sourceKind;out.mult=1;
   out.sourceSkillClassification='SIMULATED_SOURCE_DAMAGE_WITH_SOURCE_LOWEST_HP_TARGET';
   out.skillFieldProvenance.coefficient='SIMULATED_100_PERCENT_ATTACK_ATTRIBUTE';out.skillFieldProvenance.target='SOURCE_LOWEST_HP_TARGET';
   out.skillFieldProvenance.secondaryEffects=hasUnresolvedSecondary?'SOURCE_TARGET_AND_STATUSES_ADAPTED_WITH_UNRESOLVED_CLAUSES':
     sourceMoraleVariableUnresolved?'UNRESOLVED_SOURCE_MORALE_VARIABLE':sourceMoraleHasVariable?'SIMULATED_SOURCE_MORALE_VARIABLE':
     out.sourceApplications.length&&out.sourceMoraleEffects.length?'SOURCE_TARGET_STATUS_AND_MORALE_ADAPTED':
     out.sourceApplications.length?'SOURCE_TARGET_AND_STATUS_ADAPTED':out.sourceMoraleEffects.length?'SOURCE_TARGET_AND_MORALE_ADAPTED':'SOURCE_TARGET_ADAPTED';
   return out;
 }
 if(out.sourceApplications.length&&out.sourceNoHealing){
   out.sourceSkillClassification='SOURCE_EFFECT_STATUS_ONLY_ADAPTED';
   out.skillFieldProvenance.coefficient='NOT_APPLICABLE_STATUS_ONLY';
   out.skillFieldProvenance.target='DERIVED_FROM_SOURCE';out.skillFieldProvenance.secondaryEffects='SOURCE_EFFECT_CATALOG_ADAPTED';
   return out;
 }
 if(/trị liệu toàn phe ta/.test(fold))out.sourceSkillClassification='SIMULATED_FALLBACK_HEAL';
 else out.sourceSkillClassification='SIMULATED_FALLBACK_COMPLEX_OR_UNPARSED';
 return out;
}
// Ordered source phases: only explicitly matched clauses; retain other unresolved clauses.
function descriptor(skill,role,boss,effects=[]){
 const d=mobileDescriptorCore(skill,role,boss,effects),f=mobileTextKey(skill?.desc||'');
 if(!skill?.desc)return d;
 const apps=d.sourceApplications||[],pre=[],rows=Array.isArray(effects)?effects:[],num=s=>Number(String(s).replace(',','.'));
 // The original self-heal parser returned before examining the preceding damage.
 // Parse the literal damage prefix separately, preserve the full source's effects.
 const mixedSelf=f.match(/^(?:\[[^\]]+\]\s*)?(?:gay cho (?:1|mot) ke dich|toan phe dich chiu|dich tren hang (?:doc|ngang) chiu)\s+\d+(?:[.,]\d+)?\s*%\s*(?:vat cong|phap cong|muu cong|sat thuong vat ly)[.,;]\s*ban than nhan tri lieu\s*\(\s*muc tri lieu bang\s*(\d+(?:[.,]\d+)?)\s*%\s*muu cong\s*\)/);
 if(mixedSelf){
   const prefix=String(skill.desc).split(/[,.;]\s*Bản thân nhận trị liệu/i)[0];
   const main=mobileDescriptorCore({...skill,desc:prefix},role,boss,[]);
   if(main.sourceSkillClassification==='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED'){
     d.pattern=main.pattern;d.kind=main.kind;d.mult=main.mult;delete d.sourceHealTargetMode;delete d.sourceHealWaves;delete d.healCount;delete d.sourceNoHealing;
     d.sourcePostDamageHeal={count:1,mult:num(mixedSelf[1])/100,kind:'magic',targetMode:'SELF',classification:'SOURCE_EXACT_DAMAGE_THEN_SELF_HEAL'};
     d.sourceOrderedPhaseAdapter='DAMAGE_THEN_SELF_HEAL';
     d.sourceSkillClassification=main.sourceSkillClassification;d.skillFieldProvenance.coefficient=main.skillFieldProvenance.coefficient;d.skillFieldProvenance.target=main.skillFieldProvenance.target;
   }
 }
 const sourceRow=id=>rows.find(e=>String(e.id)===id);
 const add=(id,scope,turns,values,extra={})=>{
   const row=sourceRow(id);if(!row)return null;
   const old=apps.find(a=>String(a.sourceId)===id);
   const app={...(old||{}),sourceId:id,sourceName:row.name,sourceDescription:MOBILE_BUFFS.records?.[id]?.ing||'',detail:row.detail,scope,turns,chance:1,values,...extra};
   if(old)apps.splice(apps.indexOf(old),1);apps.push(app);return app;
 };
 const phaseHeal=f.match(/tri lieu (?:cho )?(?:tuong (?:co )?|dong doi )linh it nhat(?: phe ta)?\s+(\d+)(?:-(\d+))?\s+lan\s*\(\s*muc tri lieu bang\s*(\d+(?:[.,]\d+)?)\s*%\s*(vat|phap|muu) cong\s*\)/);
 const guard=f.match(/ban than nhan \[than toc\]\s+va\s+\[thu ho\],\s*duy tri\s*(\d+)\s*luot/);
 const guardDamage=f.match(/dich tren hang doc chiu\s+(\d+)\s+lan\s+(\d+(?:[.,]\d+)?)\s*%\s*phap cong/);
 if(phaseHeal&&guard&&guardDamage){
   d.pattern='column';d.kind='tactic';d.mult=num(guardDamage[2])/100;d.sourceHitCount=num(guardDamage[1]);d.sourceHitMultipliers=Array(d.sourceHitCount).fill(1);
   d.sourceHitCoefficientClassification='SOURCE_EXACT_REPEATED_EQUAL_COEFFICIENT';
   d.sourceSkillClassification='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED';d.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';d.skillFieldProvenance.target='DERIVED_FROM_SOURCE';
   const row=sourceRow('4'),p=String(row?.detail||'').match(/(\d+(?:[.,]\d+)?)\s*%/);
   if(p)add('4','self',num(guard[1]),{incomingDamageMultiplier:Math.max(0,1-num(p[1])/100)},{kind:MOBILE_INCOMING_STATUS,mechanic:'damage-reduction',formulaClassification:'SOURCE_EXACT_EFFECT_DETAIL'});
   d.sourcePostDamageHeal={count:num(phaseHeal[1]),maxCount:num(phaseHeal[2]||phaseHeal[1]),mult:num(phaseHeal[3])/100,kind:{vat:'physical',phap:'tactic',muu:'magic'}[phaseHeal[4]],targetMode:'LOWEST_TROOPS_ALLY',classification:'SOURCE_EXACT_HEAL_RANGE_WITH_SEEDED_RESELECTION'};
   d.sourceOrderedPhaseAdapter='DAMAGE_THEN_LOWEST_ALLY_HEAL';
 }
 const preDefense=f.match(/giam\s+(\d+(?:[.,]\d+)?)\s*%\s*muu phong toan phe dich,\s*duy tri\s*(\d+)\s*luot,\s*sau do gay\s*(\d+)\s*lan tan cong lan luot bang\s*((?:\d+(?:[.,]\d+)?\s*%\s*,?\s*)+)\s*muu cong cho ke dich/);
 if(preDefense){
   const coeff=[...preDefense[4].matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(m=>num(m[1])/100);
   if(coeff.length===num(preDefense[3])&&coeff[0]>0){
     d.pattern='single';d.kind='magic';d.mult=coeff[0];d.sourceHitCount=coeff.length;d.sourceHitMultipliers=coeff.map(x=>x/coeff[0]);
     d.sourceHitCoefficientClassification='SOURCE_EXACT_ORDERED_COEFFICIENTS';
     const a=add('20','enemies',num(preDefense[2]),{incomingMagicDefenseMultiplier:Math.max(0,1-num(preDefense[1])/100)},{kind:MOBILE_MAGIC_DEFENSE_DOWN_STATUS,mechanic:'magic-defense-reduction',formulaClassification:'SOURCE_EXACT_PRE_DAMAGE_DEFENSE_REDUCTION'});
     if(a)pre.push(a);
     const heal=f.match(/tri lieu ban than va toan phe ta\s+(\d+)\s+lan\s*\(\s*muc tri lieu bang\s*(\d+(?:[.,]\d+)?)\s*%\s*muu cong\s*\)/);
     if(heal)d.sourcePostDamageHeal={count:num(heal[1]),mult:num(heal[2])/100,kind:'magic',targetMode:'ALL_ALLIES',classification:'SOURCE_TEAM_INCLUDES_CASTER_ONCE'};
     d.sourceOrderedPhaseAdapter='DEFENSE_DOWN_THEN_ORDERED_DAMAGE_THEN_TEAM_HEAL';
     d.sourceSkillClassification='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED';d.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';d.skillFieldProvenance.target='SIMULATED_SINGLE_TARGET_FOR_UNSPECIFIED_DAMAGE_RECIPIENT';
   }
 }
 const dual=f.match(/gay cho muc tieu\s+2\s+lan\s+(\d+(?:[.,]\d+)?)\s*%\s*phap cong,\s*lan 1 si khi muc tieu cang cao sat thuong cang cao,\s*lan 2 linh muc tieu cang it sat thuong cang cao/);
 if(dual&&/dich tren hang doc/.test(f)&&/\[huyet cuc\]/.test(f)){
   d.pattern='column';d.kind='tactic';d.mult=num(dual[1])/100;d.sourceHitCount=2;d.sourceHitMultipliers=[1,1];delete d.sourceLowTroopScaling;
   d.sourcePerHitScaling='SIMULATED_LINEAR_50_PERCENT_MORALE_THEN_LOW_TROOPS';
   const row=sourceRow('105'),raw=String(row?.detail||'').match(/^(\d+(?:[.,]\d+)?)/);
   const a=add('105','targets',2,{healerMagicAttackMultiplier:raw?num(raw[1])/100:.24,damageHitsPerPositiveHealing:1},{kind:MOBILE_SOURCE_HEAL_REACTIVE_STATUS,mechanic:'damage-on-healed',dispelPolicy:'undispellable',trigger:'ON_POSITIVE_HEAL_RECEIVED',formulaClassification:'SIMULATED_SOURCE_DETAIL_AS_PERCENT_OF_HEALER_MAGIC_ATTACK',unresolvedMechanics:['SOURCE_HUYET_CUC_DAMAGE_MAGNITUDE_UNIT_UNPUBLISHED']});
   if(a)pre.push(a);
   const self=apps.find(a=>String(a.sourceId)==='94');if(self)pre.push(self);
   d.sourceOrderedPhaseAdapter='BUFF_AND_MARK_THEN_TWO_SCALED_HITS';
   d.sourceSkillClassification='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED';d.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';d.skillFieldProvenance.target='DERIVED_FROM_SOURCE';
 }
 if(/don vi linh it nhat va si khi nhieu nhat phe ta nhan \[kinh cuc 2\]/.test(f)){
   const a=apps.find(a=>String(a.sourceId)==='36');if(a){a.scope='lowest-troops-and-highest-morale-allies';a.formulaClassification='SOURCE_PERCENT_WITH_SIMULATED_P2_HP_BASIS';d.sourceOrderedPhaseAdapter='DAMAGE_THEN_TWO_ALLY_SELECTORS';}
 }
 // R8: source-clause recovery. Reuse existing effect mechanics and actual
 // row values; only recover a recipient/duration when the full clause states it.
 const recover=(id,scope,turns)=>{
   const row=sourceRow(id);if(!row)return false;
   let app=apps.find(x=>String(x.sourceId)===id);
   if(!app){
     const recipient=scope==='self'?'Bản thân nhận':scope==='allies'?'Toàn phe ta nhận':scope==='enemies'?'Toàn phe địch nhận':'Mục tiêu nhận';
     app=mobileSourceApplications({...skill,desc:recipient+' ['+row.name+'], duy trì '+turns+' lượt.'},[row]).find(x=>String(x.sourceId)===id);
     if(!app)return false;
     apps.push(app);
   }
   if(app.turns!==turns){app.sourceEffectRowDuration=app.turns;app.sourceSkillDuration=turns;app.durationConflict=true;}
   app.scope=scope;app.turns=turns;app.scopeClassification='SOURCE_EXACT_EXPLICIT_CLAUSE_RECIPIENT';
   return true;
 };
 const teamPair=f.match(/toan phe ta nhan \[than binh\]\s*,\s*\[kieu binh(?: 2)?\]\s*,\s*duy tri\s+(\d+)\s+luot/);
 if(teamPair&&/linh muc tieu cang it sat thuong cang cao/.test(f)&&sourceRow('38')&&sourceRow('161')){
   const ok=recover('38','allies',num(teamPair[1]))&&recover('161','allies',num(teamPair[1]));
   if(ok){d.sourceR8Adapter='COLUMN_DAMAGE_LOW_TROOPS_TEAM_BUFFS';d.sourceR8TargetLowTroopScaling=true;}
 }
 const enemyPair=f.match(/khien dich chiu \[am hon\]\s*,\s*\[vo luc\]\s*,\s*duy tri\s+(\d+)\s+luot/);
 if(enemyPair&&recover('29','enemies',num(enemyPair[1]))&&recover('182','enemies',num(enemyPair[1])))d.sourceR8Adapter='ALL_ENEMY_VULNERABILITY_AND_WEAKNESS';
 const wounded=f.match(/khien muc tieu nhan \[ap uc\]\s*,\s*\[thuong tich\]\s*,\s*duy tri\s+(\d+)\s+luot/);
 if(wounded&&recover('32','targets',num(wounded[1]))&&recover('211','targets',num(wounded[1])))d.sourceR8Adapter='TARGET_SUPPRESSION_AND_TROOP_LOSS';
 const fortune=f.match(/ban than vao trang thai \[hoi tam\]\s*,\s*\[thien van\]\s*,\s*duy tri\s+(\d+)\s+luot/);
 if(fortune&&recover('5','self',num(fortune[1]))&&recover('65','self',num(fortune[1])))d.sourceR8Adapter='SELF_CRIT_AND_FORTUNE';
 const burn=f.match(/khien muc tieu bi trung \[thien hoa\]\s*,\s*duy tri\s+(\d+)\s+luot/);
 if(burn&&recover('68','targets',num(burn[1]))){
   if(/linh muc tieu cang nhieu sat thuong cang cao/.test(f))d.sourceR8TargetHighTroopScaling=true;
   d.sourceR8Adapter='HEAVENLY_FIRE_AND_TARGET_TROOP_SCALING';
 }
 // R9: explicit two-axis damage and marker-dependent effects.
 const twoAxes=f.match(/hang ngang phia sau chiu\s+(\d+(?:[.,]\d+)?)\s*%\s*phap cong va muu cong/),
 twoCoefficients=f.match(/gay\s+(\d+(?:[.,]\d+)?)\s*%\s*sat thuong vat ly va\s+(\d+(?:[.,]\d+)?)\s*%\s*muu cong cho hang ngang dich phia sau/);
 if((twoAxes||twoCoefficients)&&/neu muc tieu co \[thien hoa\]/.test(f)&&sourceRow('116')){
   const first=num((twoAxes||twoCoefficients)[1])/100,second=twoAxes?first:num(twoCoefficients[2])/100;
   if(first>0&&second>0){
     d.kind=twoAxes?'tactic':'physical';d.pattern='column';d.sourceTargetMode='REAR_DEPTH_LINE';d.mult=first;d.sourceHitCount=2;
     d.sourceHitKinds=[d.kind,'magic'];d.sourceHitMultipliers=[1,second/first];
     d.sourceHitCoefficientClassification='SOURCE_EXACT_TWO_AXES_WITH_SEPARATE_HITS';
     d.sourceSkillClassification='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED';
     d.skillFieldProvenance.coefficient='DERIVED_FROM_SOURCE';d.skillFieldProvenance.target='DERIVED_FROM_SOURCE';
     for(const [id,turns,tag] of [['117',1,'vo tran'],['17',2,'toa binh']]){
       if(!f.includes('['+tag+']')||!sourceRow(id))continue;
       const kind=id==='117'?MOBILE_BOOK_BREAK:MOBILE_SOURCE_NO_HEAL;
       const app=apps.find(x=>String(x.sourceId)===id)||add(id,'targets',turns,{}, {kind,mechanic:'wiki-shared',dispelPolicy:'removable'});
       if(app){app.scope='targets';app.turns=turns;app.requiresAnySourceEffectIds=['68'];delete app.requiresSourceEffectId;app.formulaClassification='SOURCE_EXACT_CONDITIONAL_EFFECT';app.triggeredBySourceEffectId='116';}
     }
     // Thiên Hỏa is a condition marker here, never an applied effect.
     const marker=apps.find(a=>String(a.sourceId)==='68');if(marker)apps.splice(apps.indexOf(marker),1);
     const fate=f.match(/\[thien van\]\s*,\s*duy tri\s+(\d+)\s+luot/);
     if(fate)recover('65','self',num(fate[1]));
     d.sourceR9Adapter='BACK_ROW_DUAL_AXIS_CONDITIONAL_HEAVENLY_FIRE';
   }
 }
 if(/ban than va dong doi linh nhieu nhat nhan \[nguyet hon\]/.test(f)&&/cac dong doi khac nhan \[thien tuong\]/.test(f)&&/ban than va dong doi linh it nhat nhan \[bat quai\]/.test(f)){
   const duration=Number(f.match(/tat ca hieu qua duy tri\s+(\d+)\s+luot/)?.[1])||2;
   if(recover('33','self-and-highest-ally',duration)&&recover('183','allies-except-self-and-highest',duration)&&recover('123','self-and-lowest-other-ally',duration)){
     d.sourceR9Adapter='THREE_DISTINCT_ALLY_RECIPIENT_GROUPS';
   }
 }
 const shieldClause=f.match(/(?:chong do sat thuong bang|ca noi)\s*(\d+(?:[.,]\d+)?)\s*%\s*binh luc toi da/);
 if(shieldClause&&/\[do hiem\s*2\]/.test(f)&&sourceRow('108')&&sourceRow('158')){
   const duration=Number(f.match(/\[do hiem\s*2\][^.]{0,55}duy tri\s*(\d+)\s*luot/)?.[1])||3;
   if(recover('108','self',duration)&&recover('158','self',duration)){
     const shield=apps.find(a=>String(a.sourceId)==='108');shield.values.maxHpShieldRatio=num(shieldClause[1])/100;
     shield.formulaClassification='SOURCE_EXACT_MAX_HP_SHIELD_RATIO_AND_SKILL_DURATION';
     d.sourceR9Adapter='SELF_MAX_HP_SHIELD_AND_UNDAMAGED_TURN_ATTACK';
   }
 }
 if(pre.length)d.sourcePreDamageApplications=pre;
 d.sourceApplications=apps;
 // Do not clear legacy unresolved labels; retain exact original audit and expose new executable phase coverage separately.
 return d;
}
function mobileSkillAudit(){
 const rows={totalUnits:0,sourceExactUnits:0,sourceExactWithNameAndDescription:0,withNameAndDescription:0,
   sourceExactDamageAdapted:0,sourceExactHealAdapted:0,sourceDamageAdapted:0,sourceHealAdapted:0,
   sourceExactMoraleAdapted:0,sourceMoraleEffectUnits:0,sourceMoraleEffectRows:0,sourceMoraleVariablesSimulated:0,sourceMoraleVariablesUnresolved:0,
   sourceEffectUnits:0,sourceEffectRows:0,sourceEffectIds:new Set(),sourceEffectNames:new Set(),
   sourceStatusAdapted:0,sourceStatusAdaptedUnits:0,sourceStatusIds:new Set(),sourceStatusOnlyAdapted:0,
   sourceLeastTroopsTargets:0,sourceLowTroopScaledSkills:0,sourceConditionalMoraleBranches:0,
   simulatedFallback:0,skillNames:new Set(),sourceExactSkillNames:new Set(),unresolvedSecondaryEffects:0,partialSecondaryEffects:0,retainedSecondaryText:0,secondaryEffectClassifications:{},unresolvedSkillNames:new Set(),secondaryGroups:{},postDamageHealUnits:0,orderedHitUnits:0,mixedAxisHitUnits:0,orderedSourcePhaseUnits:0,orderedSourcePhaseGroups:{},r8ClauseUnits:0,r8ClauseGroups:{},r9ClauseUnits:0,r9ClauseGroups:{},retainedTextReview:{}};
 for(const map of MAPS)for(const npc of map.npcs)for(const unit of npc.units||[]){
   rows.totalUnits++;const skill=unit.skill;
   const sourceExact=unit.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER';
   if(sourceExact)rows.sourceExactUnits++;
   if(sourceExact&&Array.isArray(unit.effects)&&unit.effects.length){rows.sourceEffectUnits++;for(const effect of unit.effects){
     rows.sourceEffectRows++;if(effect?.id!=null)rows.sourceEffectIds.add(String(effect.id));if(effect?.name)rows.sourceEffectNames.add(effect.name);
   }}
   if(!skill||typeof skill!=='object'||!skill.name||!skill.desc)continue;
   rows.withNameAndDescription++;rows.skillNames.add(skill.name);
   if(sourceExact){rows.sourceExactWithNameAndDescription++;rows.sourceExactSkillNames.add(skill.name);}
   const d=descriptor(skill,unit.role||'infantry',npc.boss,unit.effects);
   if(d.sourceTargetMode==='LEAST_TROOPS')rows.sourceLeastTroopsTargets++;
   if(d.sourceLowTroopScaling)rows.sourceLowTroopScaledSkills++;
   if(d.sourceConditionalMorale)rows.sourceConditionalMoraleBranches++;
   if(d.sourceMoraleEffects?.length){rows.sourceMoraleEffectUnits++;rows.sourceMoraleEffectRows+=d.sourceMoraleEffects.length;
     if(sourceExact)rows.sourceExactMoraleAdapted++;
   rows.sourceMoraleVariablesSimulated+=d.sourceMoraleEffects.filter(effect=>effect.variable&&Number.isFinite(effect.simulatedVariableAmount)).length;
   rows.sourceMoraleVariablesUnresolved+=d.sourceMoraleEffects.filter(effect=>effect.variable&&!Number.isFinite(effect.simulatedVariableAmount)).length;
   }
   if(d.sourceApplications?.length){rows.sourceStatusAdapted+=d.sourceApplications.length;rows.sourceStatusAdaptedUnits++;
     for(const effect of d.sourceApplications)rows.sourceStatusIds.add(effect.sourceId);}
   if(d.sourceSkillClassification==='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED'){
     rows.sourceDamageAdapted++;if(sourceExact)rows.sourceExactDamageAdapted++;
   }else if(d.sourceSkillClassification.startsWith('SIMULATED_SOURCE_DAMAGE_WITH_SOURCE_')){
     rows.sourceDamageAdapted++;
   }else if(d.sourceSkillClassification==='SOURCE_HEAL_COEFFICIENT_ADAPTED'){
     rows.sourceHealAdapted++;if(sourceExact)rows.sourceExactHealAdapted++;
   }else if(d.sourceSkillClassification.startsWith('SIMULATED_SOURCE_HEAL_')){
     rows.sourceHealAdapted++;
   }else if(d.sourceSkillClassification==='SOURCE_EFFECT_STATUS_ONLY_ADAPTED'){
     if(sourceExact)rows.sourceStatusOnlyAdapted++;
   }else rows.simulatedFallback++;
   const secondary=String(d.skillFieldProvenance?.secondaryEffects||'UNCLASSIFIED');
   rows.secondaryEffectClassifications[secondary]=(rows.secondaryEffectClassifications[secondary]||0)+1;
   if(d.sourcePostDamageHeal)rows.postDamageHealUnits++;
   if(d.sourceOrderedPhaseAdapter){rows.orderedSourcePhaseUnits++;rows.orderedSourcePhaseGroups[d.sourceOrderedPhaseAdapter]=(rows.orderedSourcePhaseGroups[d.sourceOrderedPhaseAdapter]||0)+1;}
   if(d.sourceR8Adapter){rows.r8ClauseUnits++;rows.r8ClauseGroups[d.sourceR8Adapter]=(rows.r8ClauseGroups[d.sourceR8Adapter]||0)+1;}
   if(d.sourceR9Adapter){rows.r9ClauseUnits++;rows.r9ClauseGroups[d.sourceR9Adapter]=(rows.r9ClauseGroups[d.sourceR9Adapter]||0)+1;}
   if(secondary==='SOURCE_TEXT_RETAINED'){
     const f=mobileTextKey(skill.desc).replace(/^\[[^\]]+\]\s*/,'').trim().replace(/\.$/,'');
     const k=/^(?:gay cho (?:1|mot) ke dich|(?:toan phe dich|dich tren hang (?:doc|ngang)) chiu)\s+\d+(?:[.,]\d+)?\s*%\s*(?:vat cong|phap cong|muu cong|sat thuong vat ly)$/.test(f)?'DAMAGE_ONLY':
       /^(?:tri lieu toan phe ta|ban than nhan tri lieu)\s*\(muc tri lieu bang\s*\d+(?:[.,]\d+)?\s*%\s*muu cong\)$/.test(f)?'HEAL_ONLY':
       /(?:gay|chiu).*\bban than nhan tri lieu/.test(f)?'DAMAGE_THEN_SELF_HEAL':/ban than chiu\s+\d+.*%/.test(f)?'RECOIL':
       /\[[^\]]+\]/.test(f)?'EXPLICIT_STATUS_TAG_REVIEW':/tri lieu/.test(f)?'HEAL_OTHER_CLAUSES_REVIEW':/si khi/.test(f)?'MORALE_CLAUSES_REVIEW':'OTHER_CLAUSES_REVIEW';
     rows.retainedTextReview[k]=(rows.retainedTextReview[k]||0)+1;
   }
   if(d.sourceHitCoefficientClassification==='SOURCE_EXACT_ORDERED_COEFFICIENTS')rows.orderedHitUnits++;
    if(d.sourceHitCoefficientClassification==='SOURCE_EXACT_ORDERED_DAMAGE_AXES_AND_COEFFICIENTS')rows.mixedAxisHitUnits++;
   if(secondary.includes('UNRESOLVED')||secondary.startsWith('PARTIAL')){
     const key=JSON.stringify([skill.name,secondary]);
     const group=rows.secondaryGroups[key]||={name:skill.name,classification:secondary,count:0,example:skill.desc};
     group.count++;
   }
   if(secondary.includes('UNRESOLVED')){rows.unresolvedSecondaryEffects++;rows.unresolvedSkillNames.add(skill.name);}
   else if(secondary.startsWith('PARTIAL')){rows.partialSecondaryEffects++;rows.unresolvedSkillNames.add(skill.name);}
   else if(secondary==='SOURCE_TEXT_RETAINED')rows.retainedSecondaryText++;
 }
 return {...rows,secondaryGroups:Object.values(rows.secondaryGroups).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)),unresolvedSkillNames:rows.unresolvedSkillNames.size,skillNames:rows.skillNames.size,sourceExactSkillNames:rows.sourceExactSkillNames.size,
   sourceEffectIds:rows.sourceEffectIds.size,sourceEffectNames:rows.sourceEffectNames.size,sourceStatusIds:rows.sourceStatusIds.size,legacySourceStatusIds:[...rows.sourceStatusIds].filter(id=>!['1','6','8','17','22','23','24','25','32','33','34','35','41','42','43','45','47','50','51','52','58','74','184','54','55','108','29','65','68','123','124','127','121','152','160','27','28','38','44','53','56','63','64','57','59','60','61','62','66','69','70','71','72','75','76','79','80','81','84','85','86','105','118','119','89','93','94','95','96','97','98','88','143','192','238','117','120','99','122','92','101','104','106','107','109','110','112','113','125','128','129','131','134','136','139','140','141','142','144','145','146','147','149','151','153','154','157','161','163','164','167','168','169','170','173','180','186','190','195','197','201','202','203','205','207','208','215','217','218','219','220','223','224','225','226','228','231','233','234','235','244','245','246','248','253','254','255','256','259','260','261','273','274','275','276','277','278','280','281','282','283','284','285','288','289','290','291','292','293','299','304','305','307','308','309','310','311','313','314','315','316','320'].includes(id)).length,newSourceStatusIds:[...rows.sourceStatusIds].filter(id=>['1','6','8','17','22','23','24','25','32','33','34','35','41','42','43','45','47','50','51','52','58','74','184','54','55','108','29','65','68','123','124','127','121','152','160','27','28','38','44','53','56','63','64','57','59','60','61','62','66','69','70','71','72','75','76','79','80','81','84','85','86','105','118','119','89','93','94','95','96','97','98','88','143','192','238','117','120','99','122','92','101','104','106','107','109','110','112','113','125','128','129','131','134','136','139','140','141','142','144','145','146','147','149','151','153','154','157','161','163','164','167','168','169','170','173','180','186','190','195','197','201','202','203','205','207','208','215','217','218','219','220','223','224','225','226','228','231','233','234','235','244','245','246','248','253','254','255','256','259','260','261','273','274','275','276','277','278','280','281','282','283','284','285','288','289','290','291','292','293','299','304','305','307','308','309','310','311','313','314','315','316','320'].includes(id)).sort(),
   sourceEdition:NL_CONTENT_C.sourceEdition};
}
function skillProbe(name){
 for(const map of MAPS)for(let npcIndex=0;npcIndex<map.npcs.length;npcIndex++){
   const npc=map.npcs[npcIndex];for(let unitIndex=0;unitIndex<(npc.units||[]).length;unitIndex++){
     const unit=npc.units[unitIndex],skill=unit.skill;
     if(unit.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER'&&skill?.name===name)
     return {mapId:map.id,npcId:npc.id,npcIndex,unitIndex,slot:unit.slot,skill:structuredClone(skill),effects:structuredClone(unit.effects||[])};
   }
 }
 return null;
}
function mobileRefreshSourceMaxTroops(unit){
 if(!unit)return {changed:false,maximumLoss:0,currentLoss:0};
 const status=(unit.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_MAX_TROOPS_REDUCTION&&Number(effect.turns)>0&&
   String(effect.mobileSource?.sourceEffectId)==='122');
 const priorMax=Math.max(1,Number(unit.maxHp)||1),priorHp=Math.max(0,Number(unit.hp)||0);
 if(status){
  const values=status.mobileSourceValues||{},savedBase=Number(values.maxTroopBaselineHp)||Number(unit.nlMobileSourceMaxTroopBaseHp)||priorMax;
  unit.nlMobileSourceMaxTroopBaseHp=savedBase;values.maxTroopBaselineHp=savedBase;
  const perLayer=Math.max(0,Number(values.maximumTroopReductionPerStack)||0),layers=Math.max(1,nat(status.stacks)||1),cap=clamp(Number(values.simulatedMaximumTroopReductionCap)||.9,0,.95);
  const reduction=clamp(perLayer*layers,0,cap),nextMax=Math.max(1,Math.floor(savedBase*(1-reduction)));
  unit.maxHp=nextMax;if(unit.hp>nextMax)unit.hp=nextMax;
  return {changed:nextMax!==priorMax||unit.hp!==priorHp,maximumLoss:Math.max(0,priorMax-nextMax),currentLoss:Math.max(0,priorHp-unit.hp),baseMaxHp:savedBase,
   maxHp:nextMax,stacks:layers,reduction,classification:status.mobileSource?.formulaClassification||'SIMULATED_SOURCE_DETAIL_AS_MAX_TROOP_REDUCTION_PERCENT_PER_LAYER'};
 }
 const base=Number(unit.nlMobileSourceMaxTroopBaseHp);
 if(Number.isFinite(base)&&base>0){unit.maxHp=Math.max(1,Math.floor(base));delete unit.nlMobileSourceMaxTroopBaseHp;
  return {changed:unit.maxHp!==priorMax,maximumLoss:0,currentLoss:0,baseMaxHp:base,maxHp:unit.maxHp,stacks:0,reduction:0};}
 return {changed:false,maximumLoss:0,currentLoss:0};
}
const nlContentCMobileBaseSnapshot=p2Snapshot;
p2Snapshot=function(...args){
 if(battle){for(const unit of [...(battle.p||[]),...(battle.e||[])])mobileRefreshSourceMaxTroops(unit);}
 return nlContentCMobileBaseSnapshot(...args);
};
const nlContentCMobileBaseStatus=p2Status;
p2Status=function(unit,kind,turns,...rest){
 const polarity=NL_GAME_DATA.statusEffects.effects[kind]?.polarity;
 const controlledKind=NL_GAME_DATA.statusEffects.effects[kind]?.skipActionChance>0||[MOBILE_SOURCE_CONFUSION,MOBILE_SOURCE_SILENCE_STATUS].includes(kind);
 if(controlledKind&&battle&&!battle.replay){const charge=(unit?.effects||[]).find(e=>e.turns>0&&e.mobileSourceValues?.d02ControlCharges>0);if(charge){charge.mobileSourceValues.d02ControlCharges--;return false;}const resist=wikiValue(unit,'d02ControlResist')+(kind===MOBILE_SOURCE_CONFUSION?wikiValue(unit,'d02FearResist'):0)+(kind===MOBILE_SOURCE_FREEZE?wikiValue(unit,'d02FreezeResist'):0);if(resist>0&&p2Random()<clamp(resist,0,.95))return false;}
 if(mobileBookHas(unit,MOBILE_SOURCE_IMMUNITY)&&['beneficial','harmful'].includes(polarity))return false;
 if(mobileBookHas(unit,MOBILE_SOURCE_DEBUFF_IMMUNE)&&polarity==='harmful')return false;
 if(kind===MOBILE_SOURCE_CONFUSION&&battle&&!battle.replay&&battle.mode!=='cltq'&&wikiValue(unit,'wikiConfusionResist')>0&&p2Random()<Math.min(1,wikiValue(unit,'wikiConfusionResist')))return false;
 if(polarity==='harmful'&&battle&&!battle.replay&&battle.mode!=='cltq'){const resist=(unit?.effects||[]).filter(e=>e.kind===MOBILE_SOURCE_RESIST&&e.turns>0).reduce((v,e)=>v+(Number(e.mobileSourceValues?.debuffResistance)||0),0);if(resist>0&&p2Random()<Math.min(1,resist))return false;}
 if(mobileBookHas(unit,MOBILE_BOOK_IMMUNE)&&NL_GAME_DATA.statusEffects.effects[kind]?.polarity==='harmful')return false;
 if(unit?.nlMobileControlCharges>0&&['daze','sleep','fear',MOBILE_CONTROL_STATUS,MOBILE_SLEEP_STATUS,MOBILE_SOURCE_FREEZE,MOBILE_NO_NORMAL].includes(kind)){unit.nlMobileControlCharges--;return false;}
 if(unit?.effects?.some(effect=>effect.kind===MOBILE_NO_BUFFS_STATUS&&effect.turns>0)&&
    NL_GAME_DATA.statusEffects.effects[kind]?.polarity==='beneficial')return false;
 if(unit?.team==='e'&&battle?.nlContentC&&kind===MOBILE_DAMAGE_ONE_STATUS&&
   Number.isInteger(unit.nlCDescriptor?.applyAllyDuration))turns=unit.nlCDescriptor.applyAllyDuration;
 return nlContentCMobileBaseStatus(unit,kind,turns,...rest);
};
const nlContentCMobileBaseStatusValue=p2StatusValue;
p2StatusValue=function(effect,field){
 const sourceValue=effect?.mobileSourceValues?.[field];
 if(field==='outgoingDamageMultiplier'&&effect?.kind===MOBILE_ATTACK_STACK_STATUS&&Number.isFinite(sourceValue))
   return 1+((sourceValue-1)*Math.max(1,nat(effect.stacks)||1));
 if(field==='incomingDefenseMultiplier'&&effect?.kind===MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS){
   const stackValues=effect.mobileSourceValues?.incomingDefenseStackValues;
   if(Array.isArray(stackValues)&&stackValues.every(Number.isFinite))return 1+stackValues.reduce((sum,value)=>sum+value,0);
   const perStack=Number(effect.mobileSourceValues?.incomingDefensePerStack);
   if(Number.isFinite(perStack))return 1+perStack*Math.max(1,nat(effect.stacks)||1);
 }
 return Number.isFinite(sourceValue)?sourceValue:nlContentCMobileBaseStatusValue(effect,field);
};
const nlContentCMobileBaseStatusFactor=p2StatusFactor;
p2StatusFactor=function(unit,field){
 const base=nlContentCMobileBaseStatusFactor(unit,field);
 if(field!=='incomingDefenseMultiplier'||battle?.mode==='cltq'||!unit||!Number.isFinite(unit.maxHp)||unit.maxHp<=0)return base;
 const missingRatio=1-clamp((Number(unit.hp)||0)/unit.maxHp,0,1);
 const lastStand=(unit.effects||[]).filter(effect=>effect.kind===MOBILE_SOURCE_LAST_STAND_DEFENSE_STATUS&&effect.turns>0)
   .reduce((factor,effect)=>{const max=Number(effect.mobileSourceValues?.defenseBonusAtZeroTroops)||0;return factor*(1+clamp(max,0,.5)*missingRatio);},1);
 return base*lastStand;
};
const nlContentCMobileBaseMorale=p2Morale;
p2Morale=function(unit,delta){
 if(unit&&delta>0)delta=Math.floor(delta*p2StatusFactor(unit,'moraleGainMultiplier')*clamp(1+wikiValue(unit,'d02MoraleGain'),0,3));
 if(unit&&delta<0&&!unit.nlMobileMoraleCostPayment)delta=Math.ceil(delta*(1-clamp(wikiValue(unit,'d02MoraleLossReduction'),0,.95)));
 if(!(unit?.nlMobileMoraleCostPayment&&delta<0)){
  if(unit&&delta<0&&((unit.effects||[]).some(effect=>effect.kind===MOBILE_SOURCE_MORALE_IMMUNITY&&effect.turns>0)||wikiValue(unit,'wikiMoraleGuard')>0))delta=0;
  else if(unit&&delta<0&&mobileBookHas(unit,MOBILE_BOOK_MORALE_GUARD))delta=Math.ceil(delta*.5);
 }
 return nlContentCMobileBaseMorale(unit,delta);
};
function applyMobileSourceStatus(unit,app,sourceActor=null){
 const appliedTurns=battle?.mode==='cltq'&&Number.isInteger(app?.pvpTurns)?app.pvpTurns:app?.turns;
 if(!unit||!app||!Number.isInteger(appliedTurns)||appliedTurns<1)return false;
 if(mobileBookHas(unit,MOBILE_BOOK_IMMUNE)&&NL_GAME_DATA.statusEffects.effects[app.kind]?.polarity==='harmful')return false;
 const existing=unit.effects?.find(effect=>effect.kind===app.kind);
 let values=structuredClone(app.values||{});
 if(String(app.sourceId)==='247')values.sourceMagicAttack=Math.max(1,Number(sourceActor?.matk)||Number(existing?.mobileSourceValues?.sourceMagicAttack)||1);
 if(['148','158','166','191','204'].includes(String(app.sourceId))){
   values.runtimeLayers=existing?.mobileSourceValues?.runtimeLayers||0;
   values.tookDamageSinceAction=existing?.mobileSourceValues?.tookDamageSinceAction||false;
 }
 if(app.sourceId==='200'){
   if(!sourceActor||sourceActor===unit||sourceActor.team!==unit.team)return false;
   values.bodyguardId=sourceActor.id;values.bodyguardTeam=sourceActor.team;
 }
 if(app.sourceId==='296'){
   if(!sourceActor||sourceActor.team===unit.team||!sourceActor.id)return false;
   values.taunterId=sourceActor.id;values.taunterTeam=sourceActor.team;
 }
 if(app.sourceId==='122')values.maxTroopBaselineHp=Number(existing?.mobileSourceValues?.maxTroopBaselineHp)||
   Number(unit.nlMobileSourceMaxTroopBaseHp)||Math.max(1,Number(unit.maxHp)||1);
 if(app.kind===MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS){
   const prior=existing?.mobileSourceValues?.incomingDefenseStackValues;
   const priorValues=Array.isArray(prior)?prior:(existing?[...Array(Math.max(1,nat(existing.stacks)||1))].map(()=>Number(existing.mobileSourceValues?.incomingDefensePerStack)||.06):[]);
   values.incomingDefenseStackValues=[...priorValues,Number(values.incomingDefensePerStack)||.06];
 }
 if(app.kind===MOBILE_SOURCE_MAX_HP_SHIELD){
   const ratio=Number(values.maxHpShieldRatio);
   if(!Number.isFinite(ratio)||ratio<0)return false;
   values.shieldMaximum=Math.max(0,Math.round(Math.max(0,Number(unit.maxHp)||0)*ratio));
   values.shieldRemaining=values.shieldMaximum;
 }
 if(values.d02TurnAttack||values.d02LowTurnAttack)values.runtimeLayers=nat(existing?.mobileSourceValues?.runtimeLayers);
 if(values.d02CleanseOnApply)mobileBookCleanse(unit,Infinity);
 const priorWikiStacks=nat(existing?.stacks),priorProgressiveStacks=existing?.stacks,
   priorBaiRenStacks=existing?.kind===MOBILE_SOURCE_BAI_REN_STATUS?Math.max(0,nat(existing.stacks)):0,
   priorNghiaTuyetStacks=existing?.kind===MOBILE_SOURCE_NGHIA_TUYET?Math.max(0,nat(existing.stacks)):0;
 const priorRevivalStacks=existing?.kind===MOBILE_SOURCE_REVIVAL?nat(existing.stacks):0;
 if(!p2Status(unit,app.kind,appliedTurns))return false;
 const status=unit.effects.find(effect=>effect.kind===app.kind);
 if(!status)return false;
 status.mobileSourceValues=values;
 if(app.sourceId==='120')status.stacks=priorBaiRenStacks;
 if(app.sourceId==='99')status.stacks=priorNghiaTuyetStacks;
 if(app.stack)status.stacks=Math.min(Math.max(1,nat(app.stackLimit)||10),priorWikiStacks+1);
 if(app.kind===MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY){
   const limit=Math.min(5,nat(app.simulatedStackLimit)||5),added=nat(app.progressiveStackAdd);
   status.stacks=clamp((Number.isInteger(priorProgressiveStacks)?priorProgressiveStacks:0)+Math.max(0,added),1,limit);
 }
 if(app.kind===MOBILE_SOURCE_REVIVAL)status.stacks=clamp(priorRevivalStacks+Math.max(1,nat(values.stackCount)||1),1,99);
 status.mobileSource={sourceEdition:MOBILE_BUFFS.sourceEdition,sourceEffectId:app.sourceId||null,
   sourceName:app.sourceName,sourceDescription:app.sourceDescription,sourceDetail:app.detail,
   transmittedBySourceEffectId:app.transmittedBySourceEffectId||null,
   clearOnDamage:!!app.clearOnDamage,
   triggeredBySourceEffectId:app.triggeredBySourceEffectId||null,sourceStackThreshold:app.sourceStackThreshold||null,
   stackOutcomeSourceEffectId:app.stackTrigger?.sourceId||app.stackOutcomeSourceEffectId||null,stackResetClassification:app.stackResetClassification||null,
   applicationChanceClassification:app.chanceClassification||null,pvpChanceClassification:app.pvpChanceClassification||null,
   pvpTurns:app.pvpTurns||null,
   dispelPolicy:app.dispelPolicy||NL_GAME_DATA.statusEffects.effects[app.kind]?.dispelPolicy||'removable',
   sourceRelationshipId:app.sourceRelationshipId||null,
   formulaClassification:app.formulaClassification||'SOURCE_EXACT_BEHAVIOR_WITH_P2_ADAPTER',wikiStack:!!app.stack,valueEvidence:app.valueEvidence||null,
   unresolvedMechanics:app.unresolvedMechanics||[]};
 if(app.sourceId==='122')mobileRefreshSourceMaxTroops(unit);
 if(app.sourceId==='75'&&status.stacks>=(nat(app.stackThreshold)||3)){
   unit.effects=unit.effects.filter(effect=>effect!==status);
   const trigger=app.stackTrigger||{sourceId:'76',sourceName:'Hôn Mê',kind:'mobile-wiki-source-76',turns:1,dispelPolicy:'undispellable',formulaClassification:'SOURCE_EXACT_STACKED_STUN_ADAPTER'};
   if(trigger.sourceId==='76')NL_GAME_DATA.statusEffects.effects[trigger.kind]={duration:1,polarity:'harmful',dispelPolicy:'undispellable',stackingPolicy:'replace-duration',expirePhase:'owner-action',removeAfterOwnAction:true,skipActionChance:1};
   applyMobileSourceStatus(unit,{sourceId:String(trigger.sourceId),sourceName:trigger.sourceName,sourceDescription:MOBILE_BUFFS.records?.[String(trigger.sourceId)]?.ing||'',
     kind:trigger.kind,turns:trigger.turns,values:{},dispelPolicy:trigger.dispelPolicy,triggeredBySourceEffectId:'75',
     sourceStackThreshold:nat(app.stackThreshold)||3,stackOutcomeSourceEffectId:String(trigger.sourceId),
     stackResetClassification:app.stackResetClassification||'SIMULATED_RESET_AFTER_TRIGGER',
     formulaClassification:trigger.formulaClassification});
 }
 return true;
}
function awakeningDescriptor(id){
 const record=NL_CONTENT_C.awakeningSkills?.[id],growth=game.heroDevelopment?.heroes?.[id]?.awakening;
 if(!record)return null;
 return growth?.gold?(record.stages?.GOLD||record.stages?.ORANGE||record.stages?.PURPLE):
     growth?.orange?(record.stages?.ORANGE||record.stages?.PURPLE):
     game.nlClassicAdvanced?.growth?.[id]?.awakened?record.stages?.PURPLE:null;
}
// I05: share the canonical predecessor/commander predicate across selection, launch and settlement.
function campaignNpcReady(row,s){
 if(!row||s.cleared[row.n.id]===true||!campaignMapReady(row.map,s.mobileCommanderLevel))return false;
 return row.index===0||s.cleared[row.map.npcs[row.index-1].id]===true;
}
function readyNpc(id){return campaignNpcReady(NPC.get(id),state());}
// PROJECT_SIMULATED: repeat battles and map completion rewards.
const REPEAT_LIMIT=3;
// Continuous campaign progression, independent of the 28-stage legacy unlock band.
function npcDifficulty(row){
 const i=MAP_INDEX.get(row.map.id)||0,within=row.index/Math.max(1,row.map.npcs.length-1);
 return clamp(1+Math.floor(i*89/Math.max(1,MAPS.length-1)+within*3),1,90);
}
function npcMerit(row,repeat=false){if(Number.isFinite(row?.n?.source?.merit))return Math.max(0,Math.floor(row.n.source.merit));return repeat?4+Math.floor(npcDifficulty(row)/5):12+Math.floor(npcDifficulty(row)*1.5)+(row.n.boss?20:0);}
function awardMerit(o,amount){
 const a=nlAState();if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(a.merit+amount))return;
 a.merit+=amount;o.meritAward=amount;
}
const ROLE_COEFFICIENTS={
 infantry:{def:1.12,tdef:1.06},spear:{atk:1.08,catk:1.12},cavalry:{catk:1.18,def:.92},
 archer:{atk:1.15,def:.86},strategist:{matk:1.20,mdef:1.10,def:.84},
 support:{matk:1.12,atk:.82},drum:{atk:.75,def:.95},dancer:{atk:.78,matk:1.07}
};
function npcRepeatCount(id){return nat(state().npcRepeat[id]);}
function campaignRepeatReady(id,s){return NPC.has(id)&&s.cleared[id]===true&&nat(s.npcRepeat[id])<REPEAT_LIMIT;}
function canReplayNpc(id){return campaignRepeatReady(id,state());}
function npcReward(row,repeat=false){
 const scale=npcDifficulty(row),boss=!!row.n.boss;
 const base={silver:350+scale*85,grain:120+scale*25,prestige:boss?30+scale*3:10+scale};
 return repeat?{silver:Math.floor(base.silver*.4),grain:Math.floor(base.grain*.4),prestige:0}:base;
}
function rollMobileCampaignDrops(row){
 const source=row.n.source||{},drops=Array.isArray(source.drops)?source.drops:[],rows=[];
 for(const drop of drops){
  const name=String(drop?.name||''),category=String(drop?.category||''),sourceId=String(drop?.id??'0');
  const key=[String(row.map.sourceId||''),String(source.ident),sourceId,category,name].join('|'),binding=MOBILE_DROP_BINDINGS.get(key);
  if(!binding){rows.push({sourceId,name,category,rate:drop?.rate??null,hit:false,runtimeId:null,status:'UNRESOLVED_SOURCE_ITEM_BINDING'});continue;}
  const rate=Math.max(0,Math.min(100,Number(drop?.rate)||0)),roll=p2Random(),hit=roll<rate/100;
  const simulatedPool=binding.kind==='material-pool';
  const pool=simulatedPool?binding.materialIds:[];
  if(simulatedPool&&(!Array.isArray(pool)||pool.length!==32||pool.some(id=>!/^\d+$/.test(String(id)))))throw Error('MOBILE_GENERIC_MATERIAL_POOL_DRIFT');
  const choiceRoll=hit&&simulatedPool?p2Random():null;
  const selectedMaterialId=choiceRoll===null?null:String(pool[Math.min(pool.length-1,Math.floor(choiceRoll*pool.length))]||'');
  rows.push({sourceId,name,category,rate,roll,hit,
   runtimeId:hit?(simulatedPool?'mobile-vng-item-'+selectedMaterialId:binding.kind!=='wallet'?binding.runtimeId:null):null,
   bindingKind:binding.kind,wallet:binding.kind==='wallet'?binding.wallet:null,
   bindingClassification:binding.classification||null,quantity:hit?1:0,
   quantityClassification:binding.quantityClassification||'SIMULATED_DEFAULT_ONE',
   ...(simulatedPool?{sourceIdentityStatus:'SOURCE_GENERIC_ITEM_ID_UNPUBLISHED',poolId:binding.poolId,
     selectedMaterialId,choiceRoll,selectionClassification:binding.selectionClassification}:{}),
   status:hit?(simulatedPool?'SIMULATED_MATERIAL_POOL_DROP':'SOURCE_DROP_ROLLED'):'SOURCE_DROP_MISSED'});
 }
 return {sourceEdition:'CURRENT_VNG_MOBILE_WIKI_VIETNAMESE',classification:'SOURCE_EXACT_RATE_WITH_DERIVED_SEEDED_ROLL',
  sourceRateUnit:'percent',independentRolls:true,rows};
}
function mapBonus(m){
 const source=Array.isArray(m.sourceAchievementRewards)?m.sourceAchievementRewards:[];
 if(source.length){const out={silver:0,gold:0,grain:0,prestige:0,soul:20+m.gate*2,sourceExact:true,sourceRows:source.length};
  for(const r of source){const name=String(r?.name||'').toLocaleLowerCase('vi'),amount=nat(r?.amount);
   if(name.includes('bạc'))out.silver+=amount;else if(name.includes('vàng'))out.gold+=amount;else if(name.includes('lương'))out.grain+=amount;else if(name.includes('uy danh'))out.prestige+=amount;else if(name.includes('tướng hồn'))out.soul+=amount;
  }return out;
 }
 return {silver:800+m.gate*180,grain:300+m.gate*50,prestige:50+m.gate*8,soul:20+m.gate*2,sourceExact:false};
}
// SIMULATED earned-only acquisition; Wiki gives seal spend tables, not drop rates.
function sealCurrencyReward(row,repeat=false){
 const scale=npcDifficulty(row),first=650+scale*240+(row.n.boss?500:0);
 if(!repeat)return {chienTich:first,hoPhu:0};
 const next=npcRepeatCount(row.n.id);
 return {chienTich:Math.max(100,Math.floor(first*.08)),hoPhu:row.n.boss&&next%3===0?1:0};
}
// Compress Mobile source progression into the native 28-stage stat curve.
function npcBaseStage(scale){return clamp(1+Math.floor((scale-1)*27/89),1,28);}
function enemyScale(o,units,scale,raw){
 const stage=o.kind==='npc'?npcBaseStage(scale):clamp(scale,1,28);
 const soldier=x=>Math.max(1,Number(Array.isArray(x)?x[4]:x.troops)||1);
 const avg=units.reduce((sum,u)=>sum+soldier(u),0)/Math.max(1,units.length);
 const ratio=o.kind==='npc'?clamp(Math.sqrt(soldier(raw)/avg),.82,1.22):clamp(Math.sqrt(soldier(raw)/Math.max(200,250+scale*90)),.75,1.45);
 return {stage,ratio,difficulty:clamp(1+Math.max(0,scale-28)*.025,1,2.8)};
}
// D functional closure: NPCs need playable role-compatible skills, not exact
// Wiki secondary clauses. Source metadata remains immutable for inspection.
function mobileNpcSkillNeedsReplacement(d){
 const secondary=String(d?.skillFieldProvenance?.secondaryEffects||'');
 return !d||String(d.sourceSkillClassification||'').startsWith('SIMULATED_FALLBACK')||/UNRESOLVED|PARTIAL/.test(secondary)||!Number.isFinite(d.mult)||!d.pattern||!d.kind;
}
let mobileNpcHeroSkillPool;
function mobileNpcSkillPool(){
 if(mobileNpcHeroSkillPool)return mobileNpcHeroSkillPool;
 const pool=[];
 for(const record of Object.values(MOBILE_HERO_SOURCE?.details||{})){
   for(const stage of (record.stages||[]).slice().sort((a,b)=>a.q-b.q)){
     const skill=stage.skill;if(!skill?.name||!skill.desc)continue;
     const rows=(skill.buffs||[]).map(id=>({id:String(id),name:MOBILE_BUFFS.records?.[String(id)]?.name})).filter(x=>x.name);
     const d=descriptor(skill,'infantry',false,rows);
     if(mobileNpcSkillNeedsReplacement(d)||d.sourceNoHealing||d.sourceMoraleOnly||d.mult<=0||d.sourceTargetMode==='ALL_UNITS_EXCEPT_SELF')continue;
     if(!['single','row','column','back','all','heal'].includes(d.pattern)||!['physical','magic','tactic'].includes(d.kind))continue;
     if((d.sourceApplications||[]).some(a=>a.unresolvedMechanics?.length))continue;
     pool.push({sourceId:String(record.id),name:skill.name,descriptor:d});break;
   }
 }
 mobileNpcHeroSkillPool=pool;return pool;
}
function mobileNpcPlayableSkill(unit,role,boss,scale,objectiveId,sourceProbe=false,original=null){
 const d=original||descriptor(unit.skill,role,boss,unit.effects);
 if(sourceProbe||!mobileNpcSkillNeedsReplacement(d))return d;
 if((d.sourceOrderedPhaseAdapter||d.sourceR8Adapter||d.sourceR9Adapter)&&Number.isFinite(d.mult)&&d.mult>0){
   const own=structuredClone(d),band=clamp((Number(scale)||1)/90,0,1),budget=(boss?1.85:1.45)+band*.65;
   const multi=own.sourceHitMultipliers?.reduce((sum,v)=>sum+Math.max(0,Number(v)||0),0)||own.sourceHitCount||1,spread=own.pattern==='all'?2.6:['row','column'].includes(own.pattern)?1.5:1;
   own.sourceNativeOriginalMultiplier=own.mult;own.mult=Math.min(own.mult,budget/Math.max(1,multi*spread));
   own.sourceNativePhaseBudget={classification:'PROJECT_BOUNDED_SOURCE_PHASES_NO_DONOR',budget,sourceMultiplier:own.sourceNativeOriginalMultiplier,appliedMultiplier:own.mult};
   return own;
 }
 const support=['support','drum','dancer'].includes(role),kind=role==='strategist'?'magic':role==='cavalry'?'tactic':'physical';
 const pool=mobileNpcSkillPool(),preferred=pool.filter(x=>support?x.descriptor.pattern==='heal':x.descriptor.pattern!=='heal'&&x.descriptor.kind===kind);
 const broad=preferred.length?preferred:pool.filter(x=>support?x.descriptor.pattern==='heal':x.descriptor.pattern!=='heal');
 let hash=2166136261;for(const ch of String(objectiveId)+'|'+unit.slot+'|'+unit.name+'|'+role)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 const donor=broad.length?broad[hash%broad.length]:null;
 // Stat scaling is already handled in enemyScale. Bound skill budget so
 // importing a late-game coefficient never destroys low-level encounters.
 const band=clamp((Number(scale)||1)/90,0,1),budget=(boss?1.85:1.45)+band*.65;
 const base=donor?structuredClone(donor.descriptor):inferredDescriptor(support?'Hồi quân':role==='archer'?'Xuyên trận':'Chiến pháp',role,boss);
 const multi=Array.isArray(base.sourceHitMultipliers)?base.sourceHitMultipliers.reduce((n,v)=>n+Math.max(0,Number(v)||0),0):Math.max(1,Number(base.sourceHitCount)||1);
 const spread=base.pattern==='all'?2.6:['row','column'].includes(base.pattern)?1.5:base.pattern==='heal'?Math.max(1,(base.healCount||2)*.6):1;
 const waves=base.sourceHealWaves?.length||1;
 base.mult=clamp(Number(base.mult)||1,.05,budget/Math.max(1,multi*spread*waves));
 if(base.sourceHealWaves)base.sourceHealWaves=base.sourceHealWaves.map(w=>({...w,mult:Math.min(Number(w.mult)||0,base.mult)}));
 if(base.sourcePostDamageHeal)base.sourcePostDamageHeal={...base.sourcePostDamageHeal,mult:Math.min(base.sourcePostDamageHeal.mult,base.mult),classification:'PROJECT_SIMULATED_NPC_PLAYABLE_BUDGET'};
 base.sourceMoraleCost=100;
 base.sourceSkillClassification='PROJECT_SIMULATED_NPC_PLAYABLE_SKILL';
 base.npcSkillAdapter={policy:'ROLE_MATCHED_STABLE_HERO_POOL',sourceSkill:d?.sourceSkillName||d?.tag||null,donorHeroId:donor?.sourceId||null,donorSkill:donor?.name||base.tag,scale:Number(scale)||1,budget};
 return base;
}
function openObjective(o,units,scale,sourceProbe=false){
 if(battle||nlAState().orders<1||!game.slots.some(id=>id&&game.hero[id]?.troops>=30))return false;
 // A fresh player may start the first Mobile NPC directly. Other objective
 // kinds still require milestone 1; stage 1 is only a native P2 launch template.
 if(o.kind!=='npc'&&!(typeof nlProgressionGate==='function'?nlProgressionGate(1):game.cleared.includes(1)))return false;
 nlContentCDeferOpening=true;
 try{beginBattle(1,'campaign');}finally{nlContentCDeferOpening=false;}
 if(!battle||battle.replay||battle.finished||battle.stage!==1||battle.mode!=='campaign')return false;
 battle.nlContentC=o;
 battle.e=units.map((raw,i)=>{
  const u=Array.isArray(raw)?{slot:raw[0],name:raw[1],label:raw[2],skill:raw[3],troops:raw[4],level:raw[5]}:raw;
  const role=u.role||family(u.label),slot=u.slot,boss=!!o.boss&&i===units.length-1;
  const power=enemyScale(o,units,scale,raw),e=p2Unit('e','e',boss?4:i,power.stage);
  e.id='c-'+i;e.slot=slot;delete e.nlTroopV2;delete e.nlA1BossSkill;delete e.skillId;delete e.skillKey;delete e.npcUnitId;delete e.npcProfileId;e.name=u.name;e.troop=role;e.type=role==='spear'?'infantry':(['drum','dancer','support'].includes(role)?'support':role);
  e.icon=({archer:'🏹',cavalry:'🐎',spear:'🔱',strategist:'🪶',support:'📜',drum:'🥁',dancer:'💃'})[role]||'🛡️';
  e.skill=typeof u.skill==='object'?String(u.skill?.name||'Chiến pháp'):String(u.skill||'Chiến pháp');
  e.nlCDescriptor=o.kind==='npc'?mobileNpcPlayableSkill(u,role,boss,scale,o.id,sourceProbe):descriptor(u.skill,role,boss,u.effects);
  if(e.nlCDescriptor.npcSkillAdapter)e.skill=e.nlCDescriptor.tag;
  if(Number.isFinite(e.nlCDescriptor?.sourceMoraleCost)&&e.nlCDescriptor.sourceMoraleCost>130)
    e.nlSourceMoraleCap=clamp(e.nlCDescriptor.sourceMoraleCost,131,200);
  e.nlMobileSource={npcId:o.id||null,troopId:u.sourceTroopId||null,troopType:u.sourceTroopType||null,
   sourceHp:u.sourceHp??null,sourceSkillName:u.sourceSkillName||u.skill?.name||u.skill||null,
   sourceSkillDescription:u.skill&&typeof u.skill==='object'?u.skill.desc||null:null,
   sourceEffects:structuredClone(Array.isArray(u.effects)?u.effects:[]),
   sourceEffectsOwnerNpcId:u.sourceEffectsOwnerNpcId||o.id||null,
   sourceEffectsClassification:u.provenance==='SOURCE_EXACT_WITH_P2_ADAPTER'?'SOURCE_EXACT':
     (Array.isArray(u.effects)&&u.effects.length?'SOURCE_EXACT_FROM_DONOR':'SIMULATED_OR_EMPTY'),
   skillAdapter:e.nlCDescriptor.sourceSkillClassification||'SIMULATED_LEGACY_LABEL',npcSkillAdapter:e.nlCDescriptor.npcSkillAdapter||null,
   adapter:u.provenance||'PROJECT_SIMULATED'};
  const {ratio,difficulty}=power,sourceTroop=MOBILE_TROOPS.units[String(u.sourceTroopId||'')];
  if(u.sourceTroopId&&!sourceTroop)throw Error('UNKNOWN_MOBILE_NPC_TROOP:'+u.sourceTroopId);
  const simulatedTroopFallback=!sourceTroop&&String(u.provenance||'').startsWith('SIMULATED_');
  if(o.kind==='npc'&&!sourceTroop&&!simulatedTroopFallback)throw Error('MOBILE_NPC_WITHOUT_SOURCE_TROOP:'+String(u.name||''));
  if(sourceTroop)mobileTroopCoefficients(e,u.sourceTroopId);
  for(const k of ['atk','catk','matk','def','tdef','mdef'])e[k]=Math.max(1,Math.round(e[k]*ratio*difficulty*(sourceTroop?1:(ROLE_COEFFICIENTS[role]?.[k]||1))*(boss?1.12:1)));
  if(o.kind==='season'&&o.rivalProfile){seasonApplyGear(e,u.gear);e.nlSeasonGear=structuredClone(u.gear||[]);}
  e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*ratio*difficulty*(boss?1.18:1)));e.effects=[];e.morale=boss?60:40;
  return e;
 });
 delete battle.nlA1;delete battle.nlA1Focus;
 battle.order=null;battle.orderIndex=0;battle.opening=p2Snapshot();
 // Naval player troop coefficients are applied by startNaval before its opening.
 if(o.kind!=='naval')nlContentCApplyOpening();
 if(o.kind==='tower'){game.activity.towerTries--;battleLastTab='tower';}
 save();renderBattleShell();return true;
}
// Offline naval campaign: source ship identities and coefficients, original routes/gates/rewards.
// Keep native P2 HP, turns, report, grain, order, XP and settlement authority.
const NAVAL_ROUTES=[
 {id:'river',name:'Tuần Giang · Trường Giang',gate:8,port:1,ships:1,stage:8,ids:['112','113','115'],roles:['strategist','infantry','archer'],silver:1200,grain:400,merit:70},
 {id:'lake',name:'Hồ Bà Dương · Thủy trại',gate:16,port:2,ships:2,stage:16,ids:['115','116','117','113'],roles:['strategist','spear','cavalry','infantry'],silver:2600,grain:700,merit:140},
 {id:'sea',name:'Đông Hải · Hải tặc',gate:24,port:3,ships:3,stage:24,ids:['118','119','120','116','117'],roles:['strategist','spear','cavalry','archer','infantry'],silver:4800,grain:1000,merit:240}
];
function navalState(){
 const s=state();if(!obj(s.navalCombat))s.navalCombat={};
 const n=s.navalCombat;
 if(!obj(n.cleared))n.cleared={};if(!obj(n.settled))n.settled={};
 n.serial=nat(n.serial);
 // Older saves only retain boolean receipt IDs. All pre-migration launches
 // precede the next serial; no live battle is restored from Save v5.
 if(!Number.isSafeInteger(n.settledThrough)||n.settledThrough<0){n.settledThrough=n.serial;n.pendingId=null;n.pendingRoute=null;}
 n.settledThrough=Math.min(n.serial,n.settledThrough);
 if(Object.keys(n.settled).length>64)n.settled=Object.fromEntries(Object.entries(n.settled).slice(-64));
 const day=contentBudgetDay(n.day,dayId());if(n.day!==day){n.day=day;n.attempts=0;}n.attempts=nat(n.attempts);
 return n;
}
function navalQuote(id){
 const i=NAVAL_ROUTES.findIndex(x=>x.id===id),r=NAVAL_ROUTES[i];if(!r)return null;
 const n=navalState(),city=game.nlCity?.levels||{},ships=nat(game.nlClassicAdvanced?.naval?.ships);
 const first=!n.cleared[id],reward={silver:Math.floor(r.silver*(first?1:.45)),grain:Math.floor(r.grain*(first?1:.45)),prestige:first?Math.floor(r.merit/2):0,merit:Math.floor(r.merit*(first?1:.45))};
 const ready=!battle&&(typeof nlProgressionGate==='function'?nlProgressionGate(r.gate):game.cleared.includes(r.gate))&&nat(city.nl_city_naval_port)>=r.port&&nat(city.nl_city_naval_drill)>=1&&ships>=r.ships&&n.serial<Number.MAX_SAFE_INTEGER&&n.attempts<2&&(i===0||!!n.cleared[NAVAL_ROUTES[i-1].id])&&nlAState().orders>=1&&game.slots.some(h=>h&&game.hero[h]?.troops>=30);
 return {...r,first,reward,ready,attempts:n.attempts};
}
function navalPlayerShip(u,drill){
 const id=u.troop==='strategist'||u.troop==='support'||u.troop==='drum'||u.troop==='dancer'?'112':u.troop==='cavalry'?'114':'113';
 const next=MOBILE_TROOPS.units[id],old=MOBILE_TROOPS.units[u.nlMobileTroop?.id];if(!next)return;
 const bonus=1+Math.min(.25,Math.max(0,drill)*.035);
 for(const [key,k] of Object.entries({...MOBILE_TROOP_ATTACK,...MOBILE_TROOP_DEFENSE})){
   if(Number.isFinite(u[k]))u[k]=Math.max(1,Math.round(u[k]*next.stats[key]/Math.max(.01,old?.stats?.[key]||1)*bonus));
 }
 u.crit=clamp((u.crit||0)-(old?.stats?.critical||0)+next.stats.critical,0,.95);
 u.nlMobileTroop={id,name:next.name,typeName:next.typeName,tier:next.tier,critical:next.stats.critical,strikeBack:next.stats.strikeBack,sourceEdition:MOBILE_TROOPS.sourceEdition};
}
function startNaval(id){
 const q=navalQuote(id);if(!q?.ready)return false;
 const n=navalState(),serial=n.serial+1;
 const units=q.ids.map((ship,i)=>{const t=MOBILE_TROOPS.units[ship];return {slot:[1,3,5,0,8][i],name:t?.name||'Thủy quân',label:t?.typeName||'Thuyền',role:q.roles[i],skill:i===0?'Thủy Công':i===q.ids.length-1?'Hỏa Công':'Liên Nỏ',troops:250+q.stage*90,sourceTroopId:ship,sourceTroopType:t?.typeName,provenance:'SOURCE_SHIP_SIMULATED_NAVAL_OBJECTIVE'};});
 const objective={kind:'naval',id:'naval-'+serial,routeId:id,title:q.name,boss:true,scale:q.stage,xp:95+q.stage*12,first:q.first,reward:q.reward};
 if(!openObjective(objective,units,q.stage))return false;
 const saved=navalState();saved.serial=serial;saved.attempts++;saved.pendingId=objective.id;saved.pendingRoute=id;
 const drill=nat(game.nlCity?.levels?.nl_city_naval_drill);
 for(const u of battle.p)navalPlayerShip(u,drill);
 battle.opening=p2Snapshot();nlContentCApplyOpening();save();renderBattleShell();return true;
}
function settleNaval(o){
 const n=navalState(),r=NAVAL_ROUTES.find(x=>x.id===o.routeId);
 if(!r||o.id!=='naval-'+n.serial||o.id!==n.pendingId||o.routeId!==n.pendingRoute||n.serial<=n.settledThrough||n.settled[o.id]||!obj(o.reward))return {};
 const first=!n.cleared[r.id],reward={silver:Math.floor(r.silver*(first?1:.45)),grain:Math.floor(r.grain*(first?1:.45)),prestige:first?Math.floor(r.merit/2):0};
 n.settled[o.id]=true;n.settledThrough=n.serial;n.pendingId=null;n.pendingRoute=null;
 n.settled=Object.fromEntries(Object.entries(n.settled).slice(-64));n.cleared[r.id]=true;trainingVictory();awardMerit(o,Math.floor(r.merit*(first?1:.45)));
 return reward;
}
nlContentCNaval=Object.freeze({routes:()=>NAVAL_ROUTES.map(x=>navalQuote(x.id)),start:startNaval,state:()=>structuredClone(navalState())});
function troopTrialReady(id){return MOBILE_TROOP_TRIAL_IDS.has(String(id))&&!state().mobileTroopTrialCleared?.[id]&&!battle&&(typeof nlProgressionGate==='function'?nlProgressionGate(1):game.cleared.includes(1))&&nlAState().orders>=1;}
function startTroopTrial(id){
 if(!troopTrialReady(id))return false;const row=MOBILE_TROOPS.units[id],scale=clamp(2+nat(row.tier)*3,2,28),role=MOBILE_TROOP_ROLES[row.type]||'infantry';
 return openObjective({kind:'troop-trial',id:String(id),title:'Diễn võ · '+row.name,boss:false,scale,xp:95+scale*12},[{slot:4,name:row.name,role,label:row.typeName,sourceTroopId:String(id),sourceTroopType:row.type,troops:250+scale*90,skill:'Diễn võ',provenance:'SIMULATED_TRIAL_SOURCE_COEFFICIENTS'}],scale);
}
// GDR04: deterministic read-only encounter projection; never construct P2 units or spend an order.
if(typeof window!=='undefined')window.__NL_GDR_NPC_INTEL__=id=>{
 const r=NPC.get(String(id));if(!r)return null;
 const units=r.n.units||[],scale=npcDifficulty(r);
 return units.map((raw,i)=>{
  const u=Array.isArray(raw)?{slot:raw[0],name:raw[1],label:raw[2],skill:raw[3],troops:raw[4],level:raw[5]}:raw;
  const role=u.role||family(u.label),boss=!!r.n.boss&&i===units.length-1,d=mobileNpcPlayableSkill(u,role,boss,scale,r.n.id||String(id),false);
  const sourceId=String(u.sourceTroopId||''),source=MOBILE_TROOPS.units[sourceId],p=source?wikiTroopPlan(source,sourceId):null;
  return {slot:u.slot,name:u.name||'',troop:source?.name||u.sourceTroopType||role,normal:p?{pattern:p.pattern,selfMorale:p.selfMorale,teamMorale:p.teamMorale,drain:p.drain,noMorale:p.noMorale,oneMorale:p.oneMorale,moraleGuard:p.moraleGuard,defDown:p.defDown}:null,skill:d.tag||u.skill?.name||u.skill||'Chiến pháp',kind:d.kind||null,pattern:d.pattern||null,cost:Math.max(100,Math.min(200,Number(d.sourceMoraleCost)||100)),donor:!!d.npcSkillAdapter,sourceSkill:d.npcSkillAdapter?.sourceSkill||null};
 });
};
function startNpc(id,repeat=false,sourceProbe=false){
 if(repeat?!canReplayNpc(id):!readyNpc(id))return false;const r=NPC.get(id),scale=npcDifficulty(r);
 return openObjective({kind:'npc',id,mapId:r.map.id,title:r.map.name+' · '+r.n.name+(repeat?' · Tái chiến':''),boss:r.n.boss,scale,repeat:!!repeat,xp:repeat?Math.floor((95+scale*12)*.4):95+scale*12,
  mobileSource:{url:r.n.sourceUrl||null,record:structuredClone(r.n.source||{}),formation:structuredClone(r.n.units||[]),formationAdapter:r.n.provenance}},r.n.units,scale,sourceProbe&&window.__P2_ENABLE_QA__===true);
}
const TOWER_ROLE_NAMES={infantry:'Bộ binh',spear:'Thương binh',cavalry:'Kỵ binh',archer:'Cung thủ',strategist:'Mưu sĩ',support:'Hỗ trợ',drum:'Cổ thủ',dancer:'Vũ cơ'};
function towerPlan(n){
 if(!Number.isInteger(n)||n<=NL_CONTENT_C_TOWER.nativeFloors||n>NL_CONTENT_C_TOWER.maxFloor)return null;
 const expansion=NL_CONTENT_C_TOWER.generatedExpansion,generated=n>=expansion.firstFloor;
 let arc,local,templateIndex=0,cycle=0;
 if(generated){
  const offset=n-expansion.firstFloor,segment=Math.floor(offset/expansion.arcLength);
  templateIndex=segment%NL_CONTENT_C_TOWER.arcs.length;cycle=Math.floor(segment/ NL_CONTENT_C_TOWER.arcs.length)+1;
  const template=NL_CONTENT_C_TOWER.arcs[templateIndex],firstFloor=expansion.firstFloor+segment*expansion.arcLength;
  arc={...template,id:template.id+'-sim-'+cycle,firstFloor,name:template.name+' · Vòng mô phỏng '+cycle};
  local=n-firstFloor;
 }else{
  arc=NL_CONTENT_C_TOWER.arcs.find(x=>n>=x.firstFloor&&n<x.firstFloor+10);local=arc?n-arc.firstFloor:-1;
 }
 if(!arc||local<0||local>=NL_CONTENT_C_TOWER.layouts.length)return null;
 const layoutIndex=(local+(generated?(cycle-1)*3:0))%NL_CONTENT_C_TOWER.layouts.length;
 const layout=NL_CONTENT_C_TOWER.layouts[layoutIndex],band=NL_CONTENT_C_TOWER.enemyCountBands.find(x=>n>=x.first&&n<=x.last);
 if(!band)return null;
 const boss=n%NL_CONTENT_C_TOWER.eliteEvery===0,chapterBoss=n%NL_CONTENT_C_TOWER.chapterBossEvery===0;
 const units=layout.order.slice(0,band.count).map((idx,i)=>{
  const rotation=generated?(templateIndex+cycle-1)%arc.roster.length:0,source=arc.roster[(idx+rotation)%arc.roster.length],isLeader=boss&&i===band.count-1;
  return {slot:layout.slots[i],name:(isLeader?'Thủ lĩnh ':'')+source.name,role:source.role,skill:source.skill,
   troops:Math.round((500+n*90)*(source.troopScale||1)),level:n,boss:isLeader};
 });
 return {kind:'tower',id:'tower-'+n,floor:n,arcId:arc.id,arcName:arc.name,doctrine:arc.doctrine,counterplay:arc.counterplay,
  title:'Tháp Thí Luyện · Tầng '+n+' · '+arc.name,rank:chapterBoss?'Boss chương':boss?'Tinh anh':'Thường',boss,
  chapterBoss,aiStyle:arc.aiStyle,layoutIndex,generated,cycle:generated?cycle:null,provenance:'PROJECT_SIMULATED',units};
}
function towerRewards(n){
 const f=NL_CONTENT_C_TOWER.rewardFormula,b=f.normal,bonus=n%NL_CONTENT_C_TOWER.chapterBossEvery===0?f.chapterBossBonus:{silver:0,grain:0,prestige:0,soul:0};
 return {silver:b.silverBase+n*b.silverPerFloor+bonus.silver,grain:b.grainBase+n*b.grainPerFloor+bonus.grain,
  prestige:b.prestigeBase+n*b.prestigePerFloor+bonus.prestige,soul:b.soulBase+n*b.soulPerFloor+bonus.soul};
}
function startTower(){
 const n=floor()+1,plan=towerPlan(n);if(!plan||battle||!game.activity||game.activity.towerTries<=0||!towerAvailable())return false;
 return openObjective({...plan,xp:95+n*12},plan.units,n);
}
// Called only inside native finishBattle's victory branch. Native credit, losses, XP,
// report and replay are still the sole settlement owner; no legacy stage reward/loot.
nlContentCSettle=function(o){
 const s=state();
 if(o.kind==='season')return settleSeason(o);
 if(o.kind==='advanced')return typeof nlAdvancedSettle==='function'?nlAdvancedSettle(o):{};
 if(o.kind==='naval')return settleNaval(o);
 if(o.kind==='troop-trial'){if(!MOBILE_TROOP_TRIAL_IDS.has(o.id))return {};s.mobileTroopTrialCleared=s.mobileTroopTrialCleared||{};if(s.mobileTroopTrialCleared[o.id])return {};s.mobileTroopTrialCleared[o.id]=true;awardMerit(o,15+nat(o.scale)*3);trainingVictory();return {silver:300+nat(o.scale)*40,grain:100+nat(o.scale)*10};}
 if(o.kind==='npc'){
  const r=NPC.get(o.id);if(!r||o.mapId!==r.map.id)return {};
  if(o.repeat){if(!campaignRepeatReady(o.id,s))return {};o.mobileDropRolls=rollMobileCampaignDrops(r);s.npcRepeat[o.id]=npcRepeatCount(o.id)+1;trainingVictory();nlV3RepeatXp(npcDifficulty(r),!!r.n.boss);awardMerit(o,npcMerit(r,true));return {...npcReward(r,true),...sealCurrencyReward(r,true)};}
  if(!campaignNpcReady(r,s))return {};
  o.mobileDropRolls=rollMobileCampaignDrops(r);
  s.cleared[o.id]=true;contentCredit(s,'soul',r.n.boss?15:5);trainingVictory();nlV3CommanderEarn((30+2*npcDifficulty(r))*(r.n.boss?3:1));
  contentCredit(s,'bookExp',100+npcDifficulty(r)*10);contentCredit(s,'horsePoints',1000+npcDifficulty(r)*50);if(r.n.boss)contentCredit(s,'bookFragments',5);
  // Public technology price tables are exact; earned-only currency sources are simulated.
  const science=1+Math.floor(npcDifficulty(r)/10);o.mobileTechPoints=contentCredit(s,'mobileTechPoints',science);
  const reward={...npcReward(r),...sealCurrencyReward(r)};let merit=npcMerit(r);
  if(s.mapsCleared[r.map.id]!==true&&r.map.npcs.every(n=>s.cleared[n.id]===true)){
   s.mapsCleared[r.map.id]=true;nlV3CommanderEarn(300+10*npcDifficulty(r));const tripod=2+Math.floor(npcDifficulty(r)/5);o.mobileTechTripods=contentCredit(s,'mobileTechTripods',tripod);const bonus=mapBonus(r.map);contentCredit(s,'soul',bonus.soul);merit+=40+Math.floor(npcDifficulty(r)*2);
   for(const k of ['silver','gold','grain','prestige'])reward[k]=(reward[k]||0)+(bonus[k]||0);
   reward.chienTich+=1000+r.map.gate*150;
   if(Object.entries(s.mapsCleared).filter(([id,won])=>won===true&&MAP.has(id)).length%25===0)reward.hoPhu+=1;
  }
  // This path is reached only by a native first victory; duplicate/repeat
  // settlement returns above. Normal XP and map reward have already settled.
  const chapterBridge=campaignChapterBridge(s);
  if(chapterBridge)o.mobileChapterBridge=chapterBridge;
  awardMerit(o,merit);return reward;
 }
 if(o.kind==='tower'&&o.floor===floor()+1&&o.floor<=NL_CONTENT_C_TOWER.maxFloor){
  s.extraFloor++;trainingVictory();const reward=towerRewards(o.floor);contentCredit(s,'soul',reward.soul);awardMerit(o,15+o.floor*2);return {silver:reward.silver,grain:reward.grain,prestige:reward.prestige,chienTich:1000+o.floor*200,hoPhu:o.floor%10===0?1:0};
 }
 return {};
};
function mobileHeroExplicitTagApps(skill,existing=[]){
 const text=String(skill?.desc||''),f=mobileTextKey(text),rows=[];
 const tags=new Set([...f.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1]));
 if(!tags.size)return rows;
 // An exact source row owns its named status. A second catalogue ID with
 // the same label must not overwrite its source magnitude/duration.
 // Stack outcomes are conditional, not standalone applications from tags.
 const known=new Set(existing.flatMap(x=>[x.sourceId,x.stackTrigger?.sourceId].filter(v=>v!=null).map(String)));
 const knownTags=new Set(existing.flatMap(x=>[
   x.sourceName,MOBILE_BUFFS.records?.[String(x.sourceId)]?.name,
   x.stackTrigger?.sourceName,MOBILE_BUFFS.records?.[String(x.stackTrigger?.sourceId)]?.name
 ].filter(Boolean).map(mobileTextKey)));
 for(const [id,record] of Object.entries(MOBILE_BUFFS.records||{})){
   if(known.has(id)||!MOBILE_SOURCE_STATUS_RULES[id]||!record?.name)continue;
   const tag=mobileTextKey(record.name);if(!tags.has(tag)||knownTags.has(tag))continue;
   const at=f.indexOf('['+tag+']'),prefix=f.slice(Math.max(0,at-100),at);
   if(!/(?:nhan|duoc|bi|roi vao|thi trien|mang)\s*(?:(?:hieu qua|trang thai)\s*)?(?:\[[^\]]+\]\s*,?\s*)*$/.test(prefix))continue;
   const following=f.slice(at,at+140),duration=following.match(/(?:duy tri|keo dai)\s+(\d+)\s*luot/);
   const detail=duration?duration[1]+' lượt':'2 lượt';
   const apps=mobileSourceApplications(skill,[{id,name:record.name,detail}]);
   for(const app of apps)if(!known.has(String(app.sourceId))){
     rows.push({...app,formulaClassification:duration?app.formulaClassification||'DERIVED_FROM_HERO_TAG':'SIMULATED_HERO_TAG_DEFAULT_TWO_TURNS'});known.add(String(app.sourceId));knownTags.add(tag);
   }
 }
 return rows;
}
// R13 combat: narrowly adapt source-identified legendary skills, without
// changing legacy role fallbacks or the approved R5.1 damage scaling.
function mobileLegendarySkillAdapter(d,skill,quality){
 const f=mobileTextKey(skill.desc),sid=String(quality.sourceId),q=quality.growth.q;
 const app=(sourceId,scope,turns,values,extra={})=>({sourceId,sourceName:MOBILE_BUFFS.records[sourceId]?.name,sourceDescription:MOBILE_BUFFS.records[sourceId]?.ing||'',scope,turns,values,chance:1,trigger:'ONCE_PER_TARGET',formulaClassification:'SOURCE_EXACT_TEXT_WITH_NATIVE_STATUS_ADAPTER',...extra});
 if(sid==='3775'){
   const heal=f.match(/(?:nhan tri lieu bang|muc tri lieu bang)\s*(\d+(?:[.,]\d+)?)\s*%\s*muu cong/);
   const attack=f.match(/(?:tat ca (?:tan|tan) cong cua don vi linh nhieu nhat phe ta tang|dong doi linh nhieu nhat tang)\s*(\d+(?:[.,]\d+)?)\s*%/);
   const protect=f.match(/linh it nhat(?: phe ta)? nhan \[(ho thuan|bat quai)\]/);
   if(!heal||!protect||!/toan phe ta/.test(f))return false;
   d.pattern='heal';d.kind='magic';d.mult=Number(heal[1].replace(',','.'))/100;d.healCount=5;d.sourceHealTargetMode='ALL_ALLIES';
   delete d.sourceNoHealing;delete d.sourceHealWaves;
   d.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';
   d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:'SOURCE_EXACT',target:'SOURCE_EXACT_ALL_ALLIES',secondaryEffects:'SOURCE_EXACT_SELECTOR_AND_DURATION_WITH_NATIVE_ADAPTER'};
   const atk=attack||f.match(/linh nhieu nhat[^,.]{0,45}(?:tang)\s*(\d+(?:[.,]\d+)?)\s*%/);
   const attackDuration=f.match(/khong the giai tru,?\s*duy tri\s*(\d+)\s*luot/);
   const shield=protect[1]==='ho thuan'?'37':'123',shieldDuration=f.match(/\[(?:ho thuan|bat quai)\],?\s*duy tri\s*(\d+)\s*luot/);
   const retained=(d.sourceApplications||[]).filter(x=>!['80','12','37','123'].includes(String(x.sourceId))&&x.kind!==MOBILE_ATTACK_UP_STATUS);
   if(atk&&attackDuration)retained.push(app('80','highest-ally',Number(attackDuration[1]),{outgoingDamageMultiplier:1+Number(atk[1].replace(',','.'))/100},{kind:MOBILE_ATTACK_UP_STATUS,mechanic:'attack-increase',dispelPolicy:'undispellable'}));
   if(shieldDuration)retained.push(app(shield,'lowest-ally',Number(shieldDuration[1]),{damageBlockCharges:1},{kind:shield==='37'?MOBILE_ONE_HIT_SHIELD_STATUS:MOBILE_SOURCE_OCTAGRAM,mechanic:shield==='37'?'one-hit-shield':'one-hit-random-redirect',dispelPolicy:shield==='37'?'removable':'unknown'}));
   d.sourceApplications=retained;
   const waves=f.match(/tri lieu them\s*(\d+)\s*lan cho hang truoc phe ta/);
   if(waves)d.sourcePostDamageHeal={count:Number(waves[1]),mult:d.mult,kind:'magic',targetMode:'FRONT_ALLIES',classification:'SOURCE_EXTRA_FRONT_HEAL_COUNT_WITH_PRIMARY_HEAL_COEFFICIENT'};
   d.sourceR13Adapter='SIMA_HUI_SOURCE_HEAL_AND_PROTECTION';return true;
 }
 if(sid==='3973'&&/linh it nhat/.test(f)&&/neu (?:diet duoc|danh bai) muc tieu/.test(f)){
   const raw=f.match(/chiu\s*(\d+(?:[.,]\d+)?)\s*%\s*sat thuong vat ly/);
   const kill=f.match(/neu (?:diet duoc|danh bai) muc tieu[^.;]{0,100}?hoi\s*(\d+)\s*si khi/);
   const survival=f.match(/neu khong[\s\S]{0,180}?ban than hoi\s*(\d+)\s*si khi/);
   const weak=f.match(/hu nhuoc[^.]{0,90}?duy tri\s*(\d+)\s*luot/)||f.match(/hu nhuoc trong\s*(\d+)\s*luot/);
   if(!kill||!survival||!weak)return false;
   d.pattern='single';d.kind='physical';d.mult=raw?Number(raw[1].replace(',','.'))/100:2;
   d.sourceTargetMode='LEAST_TROOPS';d.sourceLowTroopScaling='SIMULATED_LINEAR_50_PERCENT_AT_ZERO_CURRENT_HP';
   d.sourceSkillClassification=raw?'SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED':'SOURCE_TARGET_WITH_RETAINED_NATIVE_COEFFICIENT';
   d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:raw?'SOURCE_EXACT':'RETAINED_NATIVE_2_UNPUBLISHED_SOURCE',target:'SOURCE_EXACT_LEAST_TROOPS',secondaryEffects:'SOURCE_CONDITIONAL_MORALE_AND_WEAKNESS_ADAPTED'};
   delete d.sourceNoHealing;delete d.sourceConditionalMorale;
   d.sourceMoraleEffects=[{scope:'self',delta:Number(kill[1]),amount:Number(kill[1]),condition:'TARGET_KILLED',classification:'SOURCE_EXACT'},{scope:'self',delta:Number(survival[1]),amount:Number(survival[1]),condition:'TARGET_SURVIVES',classification:'SOURCE_EXACT'}];
   d.sourceApplications=(d.sourceApplications||[]).filter(x=>!['48','77'].includes(String(x.sourceId)));
   d.sourceApplications.push(app('77','primary-survivors',Number(weak[1]),{},{sourceName:'Hư Nhược',kind:MOBILE_NO_BUFFS_STATUS,mechanic:'reject-new-beneficial-effects',dispelPolicy:/khong the giai tru/.test(f)?'undispellable':'removable',condition:'TARGET_SURVIVES',formulaClassification:'SOURCE_WEAKNESS_TEXT_WITH_EXISTING_NO_BUFFS_ADAPTER'}));
   // Owner-approved independent game design: explicit missing magnitudes use
   // modest project defaults rather than dropping the named mechanics.
   const selfTurns=3;
   const buffScope=q===6?'self-on-primary-survival':'self';
   if(!d.sourceApplications.some(x=>String(x.sourceId)==='5'))d.sourceApplications.push(app('5',buffScope,selfTurns,{criticalChanceAdd:.15},{kind:MOBILE_CRIT_UP_STATUS,mechanic:'critical-increase',formulaClassification:'PROJECT_DEFAULT_15_PERCENT_CRITICAL_CHANCE'}));
   if(!d.sourceApplications.some(x=>String(x.sourceId)==='49'))d.sourceApplications.push(app('49',buffScope,selfTurns,{outgoingDamageMultiplier:1.10},{kind:MOBILE_ATTACK_STACK_STATUS,mechanic:'stackable-attack-increase',formulaClassification:'PROJECT_DEFAULT_10_PERCENT_ATTACK_PER_STACK'}));
   d.sourceR13Unresolved=[];
   d.sourceR13Adapter='CAO_JIE_LOWEST_TROOP_CONDITIONAL';return true;
 }
 return false;
}
function mobileHeroSkill(id){
 if(id===MOBILE_CHILD_ID){const d=childSkillDescriptor(childState());return d?.nlMobileHeroSkill?d:null;}
 const quality=mobileHeroQuality(id),record=mobileHeroRecord(id),skill=quality?.stage?.skill?.desc?quality.stage.skill:(record?.stages||[]).filter(t=>Number.isInteger(t.q)&&t.q<=quality?.growth?.q&&t.skill?.name&&t.skill?.desc).sort((a,b)=>a.q-b.q).at(-1)?.skill;
 if(!skill?.name||!skill.desc)return null;
 const effects=(skill.buffs||[]).map(id=>({id:String(id),name:MOBILE_BUFFS.records[String(id)]?.name})).filter(x=>x.name);
 // Missing magnitudes are explicit project design, not new source facts.
 // Only recover named, recognised effects not already handled by the source adapter.
 const projectDefaultEffectMagnitude=Object.freeze({'5':15,'49':10,'9':15,'10':15,'11':15,'12':15,'13':15,'14':15,'15':15,'18':15,'19':15,'20':15,'21':15,'30':25,'31':10});

 const d=descriptor(skill,HEROES[id]?.type||'infantry',false,effects),fold=mobileTextKey(skill.desc);
 const supplementary=mobileHeroExplicitTagApps(skill,d.sourceApplications||[]);if(supplementary.length)d.sourceApplications=[...(d.sourceApplications||[]),...supplementary];
 // Only literal, unambiguous support amounts. A variable in braces is deliberately not invented.
 const ally=fold.match(/(tuong khac cua phe ta|toan phe ta) (?:hoi|tang) (\d+)(?:\+\{[^}]+\})? si khi/);
 const enemy=fold.match(/(?:toan phe dich giam|giam) (\d+) si khi(?: toan phe dich)?/);
 // A support tag alone must not erase a parsed damage/healing phase.
 if(/^\s*\[ho tro\]/.test(fold)&&ally&&!/tri lieu|hoi phuc|sat thuong|(?:gay|chiu)\s+\d+(?:[.,]\d+)?\s*%\s*(?:vat|phap|muu) cong|tan cong/.test(fold)&&!(d.mult>0&&/SOURCE_(?:DAMAGE|HEAL)_COEFFICIENT/.test(d.sourceSkillClassification||''))){
   d.pattern='morale';d.kind='tactic';d.mult=0;d.bonusMorale=Number(ally[2]);d.sourceMoraleOnly=true;
   d.sourceMoraleScope=ally[1].includes('tuong khac')?'OTHER_ALLIES':'ALL_ALLIES';
   d.sourceEnemyMorale=enemy?Number(enemy[1]):0;d.sourceSkillClassification='SOURCE_HERO_MORALE_ADAPTER';
   if(/\+\{/.test(ally[0]))d.sourceVariableMoraleUnresolved=true;
 }
 mobileLegendarySkillAdapter(d,skill,quality);
 for(const e of effects){
   if(!Object.hasOwn(projectDefaultEffectMagnitude,e.id)||(d.sourceApplications||[]).some(x=>String(x.sourceId)===e.id))continue;
   const name=mobileTextKey(e.name),at=fold.indexOf('['+name+']');
   if(at<0)continue; // explicit named application only, never infer an unmentioned effect
   const prefix=fold.slice(Math.max(0,at-100),at),tail=fold.slice(at,at+100);
   if(!/(?:nhan|duoc|bi|tang|giam|hieu qua)\s*(?:\[[^\]]+\]\s*,?\s*)*$/.test(prefix))continue;
   const duration=Number(tail.match(/duy tri\s*(\d+)\s*luot/)?.[1])||2;
   const n=projectDefaultEffectMagnitude[e.id];
   const recovered=mobileSourceApplications(skill,[{...e,detail:n+'% · '+duration+' lượt'}]);
   for(const app of recovered)if(!(d.sourceApplications||[]).some(x=>String(x.sourceId)===String(app.sourceId))){
     (d.sourceApplications||(d.sourceApplications=[])).push({...app,formulaClassification:'PROJECT_DEFAULT_UNPUBLISHED_EFFECT_MAGNITUDE',valueEvidence:{classification:'PROJECT_DESIGN_DEFAULT',percent:n,turns:duration}});
   }
 }
 if(d.sourceSkillClassification?.startsWith('SIMULATED_FALLBACK')&&!d.sourceMoraleOnly){
   // Preserve the validated native/awakening skill at initial quality. The
   // simulated source fallback is restricted to earned higher-quality builds.
   const record=mobileHeroRecord(id),initialQuality=Number.isInteger(HEROES[id]?.mobileStartingQuality)?HEROES[id].mobileStartingQuality:Math.min(...(record?.growth||[]).map(row=>row.q).filter(Number.isInteger));
   if(quality.growth.q<6||quality.growth.q<=initialQuality){
     const base=awakeningDescriptor(id)?.descriptor||P2_SKILLS[id];
     if(base&&Number.isFinite(base.mult)&&typeof base.pattern==='string'&&typeof base.kind==='string'){
       d.pattern=base.pattern;d.kind=base.kind;d.mult=base.mult;
       for(const key of ['healCount','bonusMorale','applyAlly','applyEnemy','applyAllyDuration','applyEnemyDuration'])if(base[key]!==undefined&&d[key]===undefined)d[key]=base[key];
       d.sourceSkillClassification='PROJECT_NATIVE_BASELINE_WITH_SOURCE_IDENTITY';
       d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:'PROJECT_RETAINED_NATIVE_BASELINE',target:'PROJECT_RETAINED_NATIVE_BASELINE'};
       d.nlMobileHeroSkill=true;d.sourceHeroId=quality.sourceId;d.sourceQuality=quality.growth.q;return d;
     }
   }
   // Keep the player's own skill identity. Missing coefficients use a bounded
   // native role template; explicit healing/support and known applications win.
   const support=/^\s*\[ho tro\]/.test(fold),healing=/tri lieu|hoi phuc (?:linh|binh luc)|hoi (?:linh|binh luc)/.test(fold);
   if(support&&!healing&&d.sourceApplications?.length){d.pattern='heal';d.kind='magic';d.mult=0;d.healCount=5;d.sourceNoHealing=true;}
   else if(healing&&support){d.pattern='heal';d.kind='magic';d.mult=1.1;d.healCount=/toan phe ta/.test(fold)?5:2;}
   else {d.kind=/muu cong|\[ke sach\]/.test(fold)?'magic':/phap cong|\[c\.\s*phap\]/.test(fold)?'tactic':'physical';
     d.pattern=/toan phe dich/.test(fold)?'all':/hang ngang/.test(fold)?'row':/hang doc|duong thang/.test(fold)?'column':'single';
     const magnitude=fold.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:vat|phap|muu) cong/);
     d.mult=magnitude?clamp(Number(magnitude[1].replace(',','.'))/100,.1,20):d.pattern==='all'?1.1:1.5;}
   d.sourceSkillClassification='SIMULATED_HERO_NATIVE_FALLBACK';
   d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:'SIMULATED_HERO_NATIVE_FALLBACK',target:'DERIVED_OR_SIMULATED_ROLE_PATTERN'};
 }
 d.nlMobileHeroSkill=true;d.sourceHeroId=quality.sourceId;d.sourceQuality=quality.growth.q;
 return d;
}
// VT-D08: quality/base preview only. Actual cast remains native P2.
window.__NL_HERO_SKILL_READOUT__=id=>{
 if(!HEROES[id])return null;
 const mobile=mobileHeroSkill(id),chosen=awakeningDescriptor(id),source=mobileHeroQuality(id);
 return {descriptor:mobile||chosen?.descriptor||P2_SKILLS[id]||null,quality:source?.growth?.qn||null,
  provenance:mobile?'quality':chosen?.descriptor?'awakening':'base',roleOverride:['drum','dancer'].includes(game.troopModes?.[id])};
};
const nlContentCSourceCostBaseUnit=p2Unit;
p2Unit=function(id,team,slot,stage){
 const unit=nlContentCSourceCostBaseUnit(id,team,slot,stage);
 if(unit&&team==='p'){
  const preview=mobileHeroSkill(id),cost=Number(preview?.sourceMoraleCost);
  if(preview){try{window.__NL_BT_CAPTURE_PREVIEW__?.(unit,preview);}catch(_){/* no simulation changes */}}
  if(Number.isFinite(cost)&&cost>130)unit.nlSourceMoraleCap=clamp(cost,131,200);
 }
 return unit;
};
// Explicit classic morale role is a separate formation choice; do not overlay a Mobile hero skill on its native action.
function mobileUsesLegacySupport(actor){return actor?.team==='p'&&['drum','dancer'].includes(actor.troop)&&game.troopModes?.[actor.id]===actor.troop;}
const oldSkill=p2Skill;
p2Skill=function(actor){
 if(actor?.team==='e'&&battle?.nlContentC&&actor.nlCDescriptor)return actor.nlCDescriptor;
 if(actor?.team!=='p'||battle?.mode==='cltq'||battle?.replay)return oldSkill(actor);
 // A paid R03 lineage selects the project's live combat skill. Preserve the
 // adapted Mobile skill for other heroes, but do not shadow an explicit build.
 if(actor.r03Branch)return oldSkill(actor);
 if(mobileUsesLegacySupport(actor))return oldSkill(actor);
 if(actor.id===MOBILE_CHILD_ID){const d=childSkillDescriptor(childState());if(d)return d;}
 const exact=mobileHeroSkill(actor.id);if(exact)return exact;
 const chosen=awakeningDescriptor(actor.id);
 if(!chosen?.descriptor)return oldSkill(actor);
 const d={...chosen.descriptor},pattern=actor.nlClassicWebPattern;
 if(['row','column','back'].includes(pattern)&&d.pattern==='single'){d.pattern=pattern;d.mult*=.75;}
 if(actor.nlClassicWebAbility==='control'&&d.pattern!=='heal'&&!d.apply){d.apply='daze';d.applyChance=.18+.03*(actor.nlClassicWebTier||1);}
 return d;
};
const nlContentCBaseHit=p2Hit;
// Owner decision C (2026-12-03): one percent damage per morale point above 100.
// Only the native cast and explicit cross-team extension own this synchronous context.
let mobileMoraleDamageCast=null;
function withMobileMoraleDamageCast(actor,ready,morale,fn){
 const prior=mobileMoraleDamageCast;
 mobileMoraleDamageCast=ready&&Number.isFinite(morale)&&morale>=100?{actor,morale}:null;
 try{return fn();}finally{mobileMoraleDamageCast=prior;}
}
// Each layer consumes one positive native hit; no extra attack or reward.
function mobileBookHas(u,kind){return !!u?.effects?.some(e=>e.kind===kind&&e.turns>0);}
function mobileBookBroken(u){return mobileBookHas(u,MOBILE_BOOK_BREAK)||mobileBookHas(u,MOBILE_BOOK_BREAK2);}
function mobileBookAttribute(u){return (u?.effects||[]).filter(e=>e.kind===MOBILE_BOOK_ATTR&&e.turns>0).reduce((sum,e)=>sum+(Number(e.mobileSourceValues?.attributeFlat)||0),0);}
function mobileSourceFlatAttribute(u){return (u?.effects||[]).filter(e=>e.kind==='mobile-source-attribute-increase'&&e.turns>0).reduce((sum,e)=>sum+(Number(e.mobileSourceValues?.attributeFlat)||0),0);}
function mobileSourceWithdrawalDynamics(u){
 const effects=(u?.effects||[]).filter(e=>e.kind==='mobile-source-death-scaling'&&e.turns>0);
 if(!effects.length||!battle)return {attackBonus:0,defenseBonus:0,allyWithdrawals:0,enemyWithdrawals:0,layers:0};
 const allies=u.team==='p'?battle.p:battle.e,enemies=u.team==='p'?battle.e:battle.p;
 const allyWithdrawals=allies.filter(unit=>unit!==u&&unit.hp<=0).length,enemyWithdrawals=enemies.filter(unit=>unit.hp<=0).length;
 let attackBonus=0,defenseBonus=0;
 for(const effect of effects){const values=effect.mobileSourceValues||{},layers=allyWithdrawals+enemyWithdrawals*2;
   attackBonus+=allyWithdrawals*(Number(values.attackPerLostAlly)||.25)+enemyWithdrawals*(Number(values.attackPerLostEnemy)||.5);
   defenseBonus+=allyWithdrawals*(Number(values.defensePerLostAlly)||.10)+enemyWithdrawals*(Number(values.defensePerLostEnemy)||.20);
 }
 const cap=Math.max(0,...effects.map(effect=>Number(effect.mobileSourceValues?.defenseCap)||.80));
 return {attackBonus,defenseBonus:Math.min(cap,defenseBonus),allyWithdrawals,enemyWithdrawals,layers:allyWithdrawals+enemyWithdrawals*2};
}
function mobileSourceDefensePerBuffMultiplier(u){
 const effects=(u?.effects||[]).filter(effect=>effect.kind==='mobile-source-defense-per-buff'&&effect.turns>0);
 if(!effects.length)return 1;
 const kinds=new Set((u.effects||[]).filter(effect=>effect.turns>0&&NL_GAME_DATA.statusEffects.effects[effect.kind]?.polarity==='beneficial').map(effect=>effect.kind));
 return effects.reduce((factor,effect)=>{const values=effect.mobileSourceValues||{},per=Math.max(0,Number(values.defenseBonusPerBeneficialEffect)||0),cap=Math.max(0,Number(values.defenseBonusCap)||.50);
   return factor*(1+Math.min(cap,per*kinds.size));},1);
}
function mobileApplySourceLureMorale(unit,event,trigger){
 if(!battle||battle.replay||!unit||unit.hp<=0||!event||!['normal','counter'].includes(trigger))return 0;
 const amount=(unit.effects||[]).filter(effect=>effect.kind==='mobile-source-lure-morale'&&effect.turns>0)
   .reduce((sum,effect)=>sum+Math.max(0,Number(effect.mobileSourceValues?.moraleOnNormalOrCounter)||0),0);
 if(!amount)return 0;
 const allies=(unit.team==='p'?battle.p:battle.e).filter(target=>target.hp>0),changes=[];
 for(const target of allies){const before=target.morale;p2Morale(target,amount);const after=target.morale;if(after!==before)changes.push({unit:target.name,delta:after-before});}
 if(changes.length){event.mobileSourceLureMorale=(event.mobileSourceLureMorale||[]).concat(changes.map(change=>({...change,trigger,sourceAmount:amount,classification:'SIMULATED_SOURCE_MORALE_MAGNITUDE'})));
   event.description+=' · Lôi Cổ '+(trigger==='normal'?'đánh thường':'phản kích')+': '+changes.map(change=>change.unit+' +'+change.delta+' sĩ khí').join(', ')+'.';
   event.state=p2Snapshot();battle.log=event.description;const log=document.getElementById('combat-log');if(log)log.textContent=event.description;}
 return changes.length;
}
function mobileApplyBaiRenStack(unit,event,trigger){
 if(!battle||battle.replay||!unit||unit.hp<=0||!event||!['normal','counter'].includes(trigger))return [];
 const holders=(unit.team==='p'?battle.p:battle.e).filter(target=>target.hp>0&&
   (target.effects||[]).some(effect=>effect.kind===MOBILE_SOURCE_BAI_REN_STATUS&&effect.turns>0&&String(effect.mobileSource?.sourceEffectId)==='120'));
 const changes=[];
 for(const holder of holders){
  const effect=holder.effects.find(row=>row.kind===MOBILE_SOURCE_BAI_REN_STATUS&&row.turns>0&&String(row.mobileSource?.sourceEffectId)==='120');
  if(!effect)continue;
  const cap=Math.max(1,Math.min(99,nat(effect.mobileSourceValues?.stackLimit)||10)),previous=clamp(nat(effect.stacks),0,cap),stacks=Math.min(cap,previous+1);
  if(stacks===previous)continue;
  effect.stacks=stacks;
  changes.push({team:holder.team,slot:holder.slot,unit:holder.name,previousStacks:previous,stacks,trigger,
   bonusPerStack:Number(effect.mobileSourceValues?.skillDamageBonusPerStack)||.1,stackCap:cap,
   sourceEffectId:'120',classification:'SOURCE_EXACT_TRIGGER_WITH_SIMULATED_PERCENT_AND_CAP'});
 }
 if(changes.length){
  event.mobileSourceBaiRenTriggers=(event.mobileSourceBaiRenTriggers||[]).concat(changes);
  event.description+=' · Bạch Nhẫn: '+changes.map(row=>row.unit+' '+row.stacks+'/'+row.stackCap+' tầng').join(', ')+'.';
  event.state=p2Snapshot();battle.log=event.description;
 }
 return changes;
}
function mobileBookSpring(u){
 const e=u?.effects?.find(x=>x.kind===MOBILE_BOOK_SPRING&&x.turns>0);
 if(!e||u.hp<=0)return 0;
 const layers=Math.max(1,nat(e.mobileSourceValues?.layers));
 // 50,000 source troops -> 41 P2 HP using the established .001*.82 conversion.
 const healed=mobileBookRestore(u,41/Math.max(1,u.maxHp));
 if(layers>1)e.mobileSourceValues.layers=layers-1;else u.effects=u.effects.filter(x=>x!==e);
 return healed;
}
function mobileConsumeShield(target,shield){
 const layers=shield.kind===MOBILE_BOOK_SHIELD_STATUS?Math.max(1,nat(shield.mobileSourceValues?.shieldLayers)):1;
 if(layers>1)shield.mobileSourceValues.shieldLayers=layers-1;
 else target.effects=target.effects.filter(effect=>effect!==shield);
}
function mobileSourceFuryDamageFactor(unit,field){
 return (unit?.effects||[]).filter(effect=>effect.kind===MOBILE_SOURCE_FURY_STATUS&&effect.turns>0)
  .reduce((factor,effect)=>{const value=Number(effect.mobileSourceValues?.[field]);return Number.isFinite(value)?factor*Math.max(0,value):factor;},1);
}
function mobileApplySourceThiHuyetOnHit(attacker,target,hit,targetTroopRatio,opts={}){
 if(opts?.mobileSourceNoStatusTriggers||!battle||battle.replay||!hit||hit.amount<=0||!attacker||!target||
   ![...(battle.p||[]),...(battle.e||[])].includes(attacker))return null;
 const status=(attacker.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_THI_HUYET_STATUS&&effect.turns>0&&
   String(effect.mobileSource?.sourceEffectId||'')==='118');
 if(!status)return null;
 const thresholds=status.mobileSourceValues?.troopRatioThresholds||[.75,.5],furyThreshold=Number(thresholds[0])||.75;
 if(!Number.isFinite(targetTroopRatio)||targetTroopRatio>=furyThreshold)return null;
 const values=status.mobileSourceValues||{},outgoing=Number(values.furyOutgoingDamageMultiplier)||1.1,incoming=Number(values.furyIncomingDamageMultiplier)||1.1,
  duration=30,source=MOBILE_BUFFS.records?.['119'],unresolvedMechanics=[...(status.mobileSource?.unresolvedMechanics||[]),
   'SOURCE_FURY_STACK_REFRESH_POLICY_UNPUBLISHED'];
 const applied=applyMobileSourceStatus(attacker,{sourceId:'119',sourceName:source?.name||'Cuồng Bạo',sourceDescription:source?.ing||'',detail:'',
  kind:MOBILE_SOURCE_FURY_STATUS,turns:duration,chance:1,values:{outgoingDamageMultiplier:outgoing,incomingDamageMultiplier:incoming},
  dispelPolicy:source?.und?'undispellable':'removable',formulaClassification:'SIMULATED_10_PERCENT_FINAL_DAMAGE_DEALT_AND_RECEIVED',
  valueEvidence:{classification:'SIMULATED_DEFAULT_WITH_UNPUBLISHED_SOURCE_MULTIPLIER',sourceEffectId:'119',
   sourceDescription:source?.ing||'',simulatedOutgoingDamageMultiplier:outgoing,simulatedIncomingDamageMultiplier:incoming},
  unresolvedMechanics});
 if(!applied)return null;
 const belowHalf=targetTroopRatio<Number(thresholds[1]||.5),lianMultiplier=Number(values.lianChienOutgoingDamageMultiplier)||1.15,
  lianApplied=belowHalf&&applyMobileSourceStatus(attacker,{sourceName:'Liên Chiến',sourceDescription:'Được cấp bởi Thị Huyết khi mục tiêu dưới 50% quân.',
   sourceRelationshipId:'nlew-rel-063',kind:MOBILE_SOURCE_LIEN_CHIEN_STATUS,turns:duration,chance:1,
   values:{outgoingDamageMultiplier:lianMultiplier},dispelPolicy:'removable',formulaClassification:'SIMULATED_UNMAPPED_LIEN_CHIEN_15_PERCENT_OUTGOING_DAMAGE',
   valueEvidence:{classification:'SOURCE_RELATIONSHIP_WITH_SIMULATED_UNMAPPED_EFFECT',sourceRelationshipId:'nlew-rel-063',
    sourceEdition:'VNG_WIKI_MOBILE_CURRENT',sourceUrl:'https://ngoalong.vnggames.com/ngoa-long-wiki/hieu-ung',
    simulatedOutgoingDamageMultiplier:lianMultiplier},unresolvedMechanics:['SOURCE_LIAN_ZHAN_EFFECT_ID_UNPUBLISHED','SOURCE_LIAN_ZHAN_DAMAGE_VALUE_UNPUBLISHED']}),
  trigger={sourceEffectId:'118',resultSourceEffectId:'119',actor:attacker.name,target:target.name,team:target.team,slot:target.slot,
  targetTroopRatioBefore:targetTroopRatio,threshold:furyThreshold,furyApplied:true,furyDuration:duration,
  outgoingDamageMultiplier:outgoing,incomingDamageMultiplier:incoming,linkedCombatThreshold:belowHalf,
  lianChienApplied:lianApplied,lianChienSourceRelationshipId:belowHalf?'nlew-rel-063':null,lianChienOutgoingDamageMultiplier:lianApplied?lianMultiplier:null,
  classification:'SOURCE_EXACT_THRESHOLD_AND_FURY_DURATION_WITH_SIMULATED_HP_PROXY_AND_DAMAGE_VALUES',
  unresolvedMechanics:[...new Set([...unresolvedMechanics,...(belowHalf?['SOURCE_LIAN_ZHAN_EFFECT_ID_UNPUBLISHED','SOURCE_LIAN_ZHAN_DAMAGE_VALUE_UNPUBLISHED']:[])])]};
 hit.mobileSourceThiHuyetTrigger=trigger;
 if(Array.isArray(battle.nlContentCPendingThiHuyetTriggers))battle.nlContentCPendingThiHuyetTriggers.push(trigger);
 return trigger;
}
// Source 57/66/72 share one settlement path; thresholds/caps are simulated
// when no magnitude is exposed. Do not bypass one-hit shields or settle rewards twice.
function wikiHitLimits(hp,maxHp,damage,cap,threshold,revive){
 let n=Math.min(hp,Math.max(0,Math.floor(damage)));
 // Preserve a lethal fractional remainder rather than flooring it twice.
 // Integral combat units are unaffected; CL remains unchanged.
 if(battle?.mode!=='cltq'&&hp>0&&hp<1&&damage>=hp)n=hp;
 if(n>0&&cap>0)n=Math.min(n,Math.max(1,Math.floor(maxHp*Math.min(1,cap))));
 if(n>0&&threshold>0&&(hp-n)/Math.max(1,maxHp)<Math.min(.95,threshold))n=hp;
 let restored=0;
 if(n>=hp&&hp>0&&revive>0){restored=Math.max(1,Math.min(hp,Math.floor(maxHp*Math.min(1,revive))));n=hp-restored;}
 return {damage:n,restored};
}
function mobileSharedEffectValues(unit,key){
 return (unit?.effects||[]).filter(e=>e.turns>0&&Number.isFinite(e.mobileSourceValues?.[key])).reduce((sum,e)=>sum+e.mobileSourceValues[key],0);
}
function mobileSharedLayerValue(unit,key){
 return (unit?.effects||[]).filter(e=>e.turns>0&&Number.isFinite(e.mobileSourceValues?.[key])).reduce((sum,e)=>sum+e.mobileSourceValues[key]*clamp(nat(e.mobileSourceValues.runtimeLayers),0,5),0);
}
function mobileSharedCombatFactors(unit,other,casting){
 const ratio=clamp((Number(unit?.hp)||0)/Math.max(1,Number(unit?.maxHp)||1),0,1),enemyRatio=clamp((Number(other?.hp)||0)/Math.max(1,Number(other?.maxHp)||1),0,1);
 const count=(u,polarity)=>new Set((u?.effects||[]).filter(e=>e.turns>0&&NL_GAME_DATA.statusEffects.effects[e.kind]?.polarity===polarity).map(e=>e.kind)).size;
 const harmful=count(unit,'harmful'),beneficial=count(unit,'beneficial'),targetHarmful=count(other,'harmful');
 const v=k=>mobileSharedEffectValues(unit,k),layers=k=>mobileSharedLayerValue(unit,k);
 const odd=(Math.max(1,nat(unit?.nlWikiActionCount)||1)%2)===1,clean=harmful===0?v('cleanAttackDefense'):0,
   full=ratio>=1?v('fullTroopAttackAndTaken'):0;
 const attack=layers('damageToAttackRatio')+layers('undamagedTurnAttack')+layers('consecutiveSkillAttack')+
   (odd?v('alternatingAttackDefense'):0)+clean+full+Math.min(1,beneficial*v('attackPerBeneficial'))+
   Math.min(1,targetHarmful*v('damagePerTargetDebuff'))-(ratio<.5?v('lowTroopAttackPenalty'):0)-
   (casting?v('skillDamagePenalty'):0)+(casting?v('excessMoraleDamage')*clamp((Number(unit?.nlMobileMoraleAtAction)||0)-100,0,100)/100:0);
 const defense=v('lowTroopDefense')*(1-ratio)+layers('defensePerReceivedHit')+(odd?0:v('alternatingAttackDefense'))+clean-Math.min(.8,harmful*v('defenseLossPerDebuff'));
 return {attack:clamp(attack,-.8,3),defense:clamp(defense,-.8,3),pierce:clamp(v('troopRatioPierce')*ratio,0,.8),taken:Math.max(1,1+full),critReduction:clamp(v('criticalChanceReduction'),0,.95)};
}

// === D02-CONDITIONAL-FACTORS ===
function mobileD02Factors(attacker,target,kind,casting,pattern,liveAllies=1){
 const a=k=>wikiValue(attacker,k),t=k=>wikiValue(target,k),ratio=u=>clamp((Number(u?.hp)||0)/Math.max(1,Number(u?.maxHp)||1),0,1);
 const activeIds=u=>new Set((u?.effects||[]).filter(e=>e.turns>0).map(e=>String(e.mobileSource?.sourceEffectId)));
 const harmful=u=>new Set((u?.effects||[]).filter(e=>e.turns>0&&NL_GAME_DATA.statusEffects.effects[e.kind]?.polarity==='harmful').map(e=>e.kind)).size;
 const ar=ratio(attacker),tr=ratio(target),source=activeIds(attacker),round=Math.max(1,nat(attacker?.nlWikiActionCount)||1);
 const role=attacker?.nlMobileTroop?.role||attacker?.troop,defRole=target?.nlMobileTroop?.role||target?.troop;
 const line=['row','column'].includes(pattern),all=pattern==='all',single=['single','back','front'].includes(pattern);
 let attack=(1-ar)*a('d02LowAttack')+a('d02TeamAttack')*Math.max(0,liveAllies-1)+(round>=3?a('d02DelayedAttack'):0)-Math.min(.8,harmful(attacker)*a('d02DebuffAttackLoss'));
 for(const e of attacker?.effects||[])if(e.turns>0){const v=e.mobileSourceValues||{};attack+=(v.d02TurnAttack||v.d02LowTurnAttack||0)*clamp(nat(v.runtimeLayers),0,5);}
 if(role==='archer'&&kind==='physical')attack+=a('d02ArcherAttack');
 if(casting)attack+=a('d02AllSkill')+(single?a('d02SingleSkill'):0)+(line?a('d02LineSkill'):0);
 const targetRound=Math.max(1,nat(target?.nlWikiActionCount)||1);
 const defense=t('d02DecayDefense')*Math.max(0,1-(targetRound-1)/4)+(defRole==='infantry'?t('d02InfantryDefense'):0);
 const key={cavalry:'d02VsCavalry',archer:'d02VsArcher',spear:'d02VsSpear',infantry:'d02VsInfantry'}[role];
 const reduction=(source.has('22')||source.has('68')?t('d02BurnAttackerReduction'):0)+(tr<.6?t('d02LowTakenReduction'):0)+(key?t(key):0)+(casting?(line?t('d02LineSkillResist'):0)+(all?t('d02AllSkillResist'):0):0);
 const extra=t('d02IncomingLayer')+(['1','22','34','68','105','247'].some(id=>source.has(id))?t('d02DotAttackerTaken'):0);
 return {attack:clamp(1+attack,.05,4),defense:clamp(1+defense,.05,4),taken:clamp(1-reduction+extra,.05,4)};
}
// === END D02-CONDITIONAL-FACTORS ===
function mobileSingleHit(attacker,target,kind,mult=1,opts={}){
 const trait=mobileTraitFactors(attacker,target,kind,attacker?.nlMobileActionPattern||'single',battle?.round||1);
 const taunt=(attacker?.effects||[]).find(effect=>effect.kind==='mobile-source-taunt-296'&&effect.turns>0&&effect.mobileSourceValues?.taunterId);
 const taunter=taunt&&[...(battle?.p||[]),...(battle?.e||[])].find(unit=>unit.id===taunt.mobileSourceValues.taunterId&&unit.team===taunt.mobileSourceValues.taunterTeam&&unit.hp>0);
 const tauntFactor=taunter&&!mobileSharedEffectValues(target,'tauntDamageException')&&target!==taunter&&!(target?.id===taunter.id&&target?.team===taunter.team)?clamp(Number(taunt.mobileSourceValues.nonTaunterDamageMultiplier)||0,0,1):1;
 const sharedAttacker=mobileSharedCombatFactors(attacker,target,!!attacker?.nlMobileSourceSkillAction),sharedTarget=mobileSharedCombatFactors(target,attacker,false);
 const shieldBreaker=mobileSharedEffectValues(attacker,'shieldBreakBonus');
 const removedShields=shieldBreaker>0?(target?.effects||[]).filter(e=>e.turns>0&&[MOBILE_SOURCE_MAX_HP_SHIELD,MOBILE_ONE_HIT_SHIELD_STATUS,MOBILE_BOOK_SHIELD_STATUS].includes(e.kind)):[];
 if(removedShields.length){target.effects=target.effects.filter(e=>!removedShields.includes(e));mult*=1+shieldBreaker;}
 const d02=mobileD02Factors(attacker,target,kind,!!attacker?.nlMobileSourceSkillAction,attacker?.nlMobileActionPattern||'single',(attacker?.team==='p'?battle?.p:battle?.e)?.filter(u=>u.hp>0).length||1);
 mult*=Math.max(.05,1+sharedAttacker.attack)*sharedTarget.taken*d02.attack*d02.taken;
 const normalElite=attacker?.nlWikiEliteNormal,normalPlan=normalElite&&attacker.nlMobileElite?.plans?.find(p=>p.pos===0),troopPlan=attacker?.nlWikiTroopNormal&&!normalPlan?attacker.nlMobileTroop?.plan:null;
 if(normalPlan?.kind)kind=normalPlan.kind;
 if(normalPlan?.mult)mult*=normalPlan.mult;
 const aHp=attacker?.hp/Math.max(1,attacker?.maxHp||1),tHp=target?.hp/Math.max(1,target?.maxHp||1),ak=({physical:'atk',tactic:'catk',magic:'matk'})[kind],dk=({physical:'def',tactic:'tdef',magic:'mdef'})[kind];
 const lowBonus=u=>wikiValue(u,'wikiLowBase')+(wikiValue(u,'wikiLowMax')-wikiValue(u,'wikiLowBase'))*(1-u.hp/Math.max(1,u.maxHp));
 const normal=!attacker?.nlMobileSourceSkillAction&&attacker?.morale<100,normalKey=({physical:'wikiNormalPhysical',magic:'wikiNormalMagic',tactic:'wikiNormalTactic'})[kind];
 const controlled=(target?.effects||[]).some(e=>e.turns>0&&NL_GAME_DATA.statusEffects.effects[e.kind]?.skipActionChance>0);
 const eliteAttack=mobileEliteConditionalBonuses(attacker).attack,eliteDefense=mobileEliteConditionalBonuses(target).defense;
 const attackerWithdrawal=mobileSourceWithdrawalDynamics(attacker),targetWithdrawal=mobileSourceWithdrawalDynamics(target);
 const atkWiki=(troopPlan?.lowDamage||0)*(1-aHp)+wikiValue(attacker,'wikiHealthyDamage')*aHp+(normal?wikiValue(attacker,normalKey):0)+(controlled?wikiValue(attacker,'wikiControlledBonus'):0)+wikiValue(attacker,'wikiDecayAttack')*Math.max(0,1-((attacker.nlWikiActionCount||1)-1)/4)+wikiValue(attacker,'wikiLateAttack')*Math.min(5,Math.max(0,(attacker.nlWikiActionCount||1)-4))+wikiValue(attacker,'wikiDamage')+wikiValue(attacker,'wiki-'+ak)+(aHp>.5?wikiValue(attacker,'wikiHealthSplit'):0)+lowBonus(attacker)+eliteAttack+attackerWithdrawal.attackBonus+(aHp>tHp?wikiValue(attacker,'wikiLowerDamage'):wikiValue(attacker,'wikiHigherDamage'));
 const defWiki=wikiValue(target,'wiki-'+dk)+(tHp<=.5?wikiValue(target,'wikiHealthSplit'):0)+lowBonus(target)+eliteDefense+targetWithdrawal.defenseBonus;
 mult*=Math.max(.05,1+atkWiki)*Math.max(.05,1+wikiValue(target,'wikiTaken'));
 if((attacker?.effects||[]).some(e=>e.turns>0&&['undispellable','unremovable'].includes(e.mobileSource?.dispelPolicy)))mult*=Math.max(.05,1-wikiValue(target,'wikiUndispellableReduction'));
 const ar=attacker?.nlMobileRefine,tr=target?.nlMobileRefine,af=attacker?.nlMobileHero?.faction,tf=target?.nlMobileHero?.faction;
 const ab=attacker?.nlMobileHeroBuild,tb=target?.nlMobileHeroBuild,pattern=attacker?.nlMobileActionPattern||'single';
 mult*=Math.max(0,1+(ab?.finalDamage||0)+(ab?.patterns?.[pattern]||0)+(ab?.troopAttack?.[attacker?.troop]||0)+(ab?.factionAttack?.[tf]||0))*Math.max(0,1-(tb?.troopDefense?.[attacker?.troop]||0)-(tb?.finalResist||0));
 const bookResist=(target?.team==='p'?battle?.p:battle?.e)?.reduce((a,u)=>a+(u.hp>0?(u.nlMobileTraining?.resist?.[af]||0):0),0)||0;
 mult*=Math.max(0,1-bookResist);
 mult*=trait.outgoing*trait.incoming*mobileTechDamage(attacker,target)*(1+(ar?.finalDamage||0)+(ar?.vs?.[tf]||0))*Math.max(0,1-(tr?.resist?.[af]||0));
 const insightEffects=(attacker?.effects||[]).filter(effect=>effect.kind===MOBILE_SOURCE_INSIGHT&&effect.turns>0);
 const bountyMarked=(target?.effects||[]).some(effect=>effect.kind===MOBILE_SOURCE_BOUNTY_MARK&&effect.turns>0);
 const bountyDamageMultiplier=bountyMarked?insightEffects.reduce((factor,effect)=>{
   const value=effect.mobileSourceValues?.damageToBountyMultiplier;
   return Number.isFinite(value)?factor*Math.max(0,value):factor;
 },1):1;
 const progressiveDamageMultiplier=(target?.effects||[]).filter(effect=>effect.kind===MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY&&effect.turns>0)
   .reduce((factor,effect)=>factor*(1+Math.max(0,Number(effect.mobileSourceValues?.damageTakenIncreasePerTargetAction)||0)*clamp(nat(effect.stacks)||1,1,5)),1);
 const fortuneMultiplier=Math.max(1,Number(attacker?.nlMobileFateDamageMultiplier)||1);
 const burningAtImpact=(target?.effects||[]).some(effect=>effect.turns>0&&['22','68'].includes(String(effect.mobileSource?.sourceEffectId)));
 const fireGodDamageStatus=burningAtImpact?(attacker?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_FIRE_GOD&&effect.turns>0&&String(effect.mobileSource?.sourceEffectId)==='124'):null;
 const fireGodDamageMultiplier=fireGodDamageStatus?Math.max(1,Number(fireGodDamageStatus.mobileSourceValues?.damageToBurningMultiplier)||1):1;
 const protectedBySource=target?.effects?.some(effect=>effect.kind===MOBILE_DAMAGE_ONE_STATUS&&effect.turns>0);
 const oneHitShield=target?.effects?.find(effect=>effect.kind===MOBILE_SOURCE_OCTAGRAM&&effect.turns>0)||
   target?.effects?.find(effect=>(effect.kind===MOBILE_ONE_HIT_SHIELD_STATUS||effect.kind===MOBILE_BOOK_SHIELD_STATUS)&&effect.turns>0);
 const skillAccuracy=attacker?.nlMobileSourceSkillAction?Math.max(0,Math.min(.95,ab?.skillAccuracy||0)):0;
 const resolvedTarget=oneHitShield?{...target,effects:structuredClone(target.effects)}:target;
 const d03PriorDodge=resolvedTarget?.dodge;
 const beforeHp=target?.hp,beforeMorale=target?.morale;
 const critAdd=(attacker?.effects||[]).filter(effect=>effect.turns>0).reduce((sum,effect)=>sum+(Number(effect.mobileSourceValues?.criticalChanceAdd)||0)*(effect.stacks||1),0);
 const attribute=mobileBookAttribute(attacker),sourceAttribute=mobileSourceFlatAttribute(attacker),effectiveAttacker=critAdd||attribute||sourceAttribute||sharedTarget.critReduction?{...attacker,crit:clamp((Number(attacker.crit)||0)+critAdd-sharedTarget.critReduction,0,.95)}:attacker;
 if(attribute||sourceAttribute)for(const k of ['atk','catk','matk'])if(Number.isFinite(effectiveAttacker[k]))effectiveAttacker[k]+=attribute+sourceAttribute;
 const vectorField=({physical:'physicalDamageMultiplier',tactic:'tacticDamageMultiplier',magic:'magicDamageMultiplier'})[kind];
 const vectorMultiplier=vectorField?(attacker?.effects||[]).filter(effect=>effect.turns>0).reduce((factor,effect)=>{
   const value=effect.mobileSourceValues?.[vectorField];
   if(Number.isFinite(value))return factor*value;
   if(kind==='tactic'&&effect.kind===MOBILE_SOURCE_MAGIC_ATTACK_STACK){
     const perStack=Math.max(0,Number(effect.mobileSourceValues?.tacticDamageMultiplierPerStack)||0),
       cap=Math.max(1,Math.min(99,nat(effect.mobileSourceValues?.stackLimit)||10)),stacks=clamp(nat(effect.stacks)||1,1,cap);
     return factor*(1+perStack*stacks);
   }
   return factor;
 },1):1;
 const activeBeneficialKinds=new Set((target?.effects||[]).filter(effect=>effect.turns>0&&
   NL_GAME_DATA.statusEffects.effects[effect.kind]?.polarity==='beneficial').map(effect=>effect.kind));
 const attackerBeneficialKinds=new Set((attacker?.effects||[]).filter(effect=>effect.turns>0&&
   NL_GAME_DATA.statusEffects.effects[effect.kind]?.polarity==='beneficial').map(effect=>effect.kind));
 const perBuffDamage=(attacker?.nlMobileSourceSkillAction?(attacker?.effects||[])
   .filter(effect=>effect.kind===MOBILE_PURIFICATION_STATUS&&effect.turns>0)
   .reduce((sum,effect)=>sum+(Number(effect.mobileSourceValues?.damageBonusPerBeneficialBuff)||0),0):0);
 const harmfulKinds=new Set((target?.effects||[]).filter(e=>e.turns>0&&NL_GAME_DATA.statusEffects.effects[e.kind]?.polarity==='harmful').map(e=>e.kind));
 const frenzy=attacker?.nlMobileSourceSkillAction?(attacker.effects||[]).filter(e=>e.kind==='mobile-source-frenzy'&&e.turns>0).reduce((v,e)=>v+(Number(e.mobileSourceValues?.damagePerHarmful)||0),0):0;
 const purificationMultiplier=(perBuffDamage?1+activeBeneficialKinds.size*perBuffDamage:1)*(1+harmfulKinds.size*frenzy);
 const baiRenStatus=attacker?.nlMobileSourceSkillAction?(attacker.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_BAI_REN_STATUS&&effect.turns>0&&String(effect.mobileSource?.sourceEffectId)==='120'):null,
   baiRenStacks=baiRenStatus?clamp(nat(baiRenStatus.stacks),0,Math.min(99,nat(baiRenStatus.mobileSourceValues?.stackLimit)||10)):0,
   baiRenPerStack=Number(baiRenStatus?.mobileSourceValues?.skillDamageBonusPerStack)||0,
   baiRenMultiplier=baiRenStatus?1+baiRenStacks*baiRenPerStack:1;
 const nghiaTuyetStatus=kind==='physical'?(attacker?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_NGHIA_TUYET&&effect.turns>0&&String(effect.mobileSource?.sourceEffectId)==='99'):null,
   nghiaTuyetStacks=nghiaTuyetStatus?clamp(nat(nghiaTuyetStatus.stacks),0,Math.min(99,nat(nghiaTuyetStatus.mobileSourceValues?.stackLimit)||10)):0,
   nghiaTuyetPerCounter=Math.max(0,Number(nghiaTuyetStatus?.mobileSourceValues?.physicalAttackBonusPerCounter)||0),
   nghiaTuyetMultiplier=nghiaTuyetStatus?1+nghiaTuyetStacks*nghiaTuyetPerCounter:1;
 const dragonAttackEffects=(attacker?.effects||[]).filter(effect=>effect.kind===MOBILE_DRAGON_ATTACK_STATUS&&effect.turns>0),
   extraBeneficialTypes=Math.max(0,attackerBeneficialKinds.size-1),
   dragonAttackMultiplier=dragonAttackEffects.reduce((factor,effect)=>{
     const base=Number(effect.mobileSourceValues?.outgoingDamageMultiplier)||1,
       per=Math.max(0,Number(effect.mobileSourceValues?.damageBonusPerAdditionalBeneficialType)||0),
       cap=Math.max(0,Number(effect.mobileSourceValues?.additionalBuffBonusCap)||.5);
     return factor*(base+Math.min(cap,per*extraBeneficialTypes));
   },1);
 const guardField=({physical:'def',tactic:'tdef',magic:'mdef'})[kind];
 const defenseValueField=({physical:'incomingPhysicalDefenseMultiplier',tactic:'incomingTacticDefenseMultiplier',magic:'incomingMagicDefenseMultiplier'})[kind];
 const sourceDefenseMultiplier=guardField?(resolvedTarget?.effects||[]).filter(effect=>effect.turns>0)
   .reduce((factor,effect)=>{const value=effect.mobileSourceValues?.[defenseValueField];return Number.isFinite(value)?factor*value:factor;},1)*mobileSourceDefensePerBuffMultiplier(resolvedTarget):1;
 const teamDefense=(target?.team==='p'?battle?.p:battle?.e)?.reduce((a,u)=>a+(u.hp>0?(u.nlMobileRefine?.teamDefense||0):0),0)||0;
 const guardFactor=sourceDefenseMultiplier*d02.defense*(1+wikiValue(target,'d02TeamDefense')*Math.max(0,((target?.team==='p'?battle?.p:battle?.e)?.filter(u=>u.hp>0).length||1)-1))*Math.max(.05,1+sharedTarget.defense)*(1-sharedAttacker.pierce)*(attacker?.nlMobilePierceActive?.9:1)*(1+teamDefense)*Math.max(.05,1+defWiki)*Math.max(.05,1-wikiValue(attacker,'wikiPierce'));
 const previousGuard=guardField?resolvedTarget?.[guardField]:undefined;
 if(Number.isFinite(previousGuard))resolvedTarget[guardField]=Math.max(0,(previousGuard+mobileBookAttribute(target))*guardFactor-(ar?.pierceFlat||0));
 let hit;
 if(skillAccuracy&&Number.isFinite(d03PriorDodge))resolvedTarget.dodge=Math.max(0,d03PriorDodge-skillAccuracy);
 // GDR09: only the native default morale receipt is budgeted across a troop's
 // two direct sub-hits. Source-specific reactions below still run per hit.
 const gdr09Budget=opts.gdr09TroopMoraleBudget,gdr09Spent=gdr09Budget?.spent===true;
 const gdr09PriorMorale=p2Morale;
 if(gdr09Spent)p2Morale=function(unit,delta){
   return gdr09PriorMorale(unit,unit===resolvedTarget&&delta===(unit.type==='strategist'?34:25)?0:delta);
 };
 try{hit=nlContentCBaseHit(effectiveAttacker,resolvedTarget,kind,mult*vectorMultiplier*purificationMultiplier*baiRenMultiplier*nghiaTuyetMultiplier*dragonAttackMultiplier*bountyDamageMultiplier*progressiveDamageMultiplier*fortuneMultiplier*fireGodDamageMultiplier*tauntFactor,opts);}
 finally{if(gdr09Spent)p2Morale=gdr09PriorMorale;if(Number.isFinite(previousGuard))resolvedTarget[guardField]=previousGuard;if(Number.isFinite(d03PriorDodge))resolvedTarget.dodge=d03PriorDodge;}
 if(baiRenStatus&&baiRenStacks>0)hit.mobileSourceBaiRenDamage={sourceEffectId:'120',stacks:baiRenStacks,bonusPerStack:baiRenPerStack,
  multiplier:baiRenMultiplier,classification:'SIMULATED_SOURCE_PERCENT_PER_STACK_SKILL_DAMAGE'};
 if(nghiaTuyetStatus&&nghiaTuyetStacks>0)hit.mobileSourceNghiaTuyetAttack={sourceEffectId:'99',stacks:nghiaTuyetStacks,bonusPerCounter:nghiaTuyetPerCounter,
  multiplier:nghiaTuyetMultiplier,classification:'SIMULATED_SOURCE_DETAIL_AS_PHYSICAL_ATTACK_PERCENT_PER_COUNTER',
  unresolvedMechanics:nghiaTuyetStatus.mobileSource?.unresolvedMechanics||[]};
 if(dragonAttackEffects.length)hit.mobileSourceDragonAttack={sourceEffectId:'70',beneficialTypes:attackerBeneficialKinds.size,
  extraBeneficialTypes,bonusPerAdditionalType:Math.max(...dragonAttackEffects.map(effect=>Number(effect.mobileSourceValues?.damageBonusPerAdditionalBeneficialType)||0)),
  multiplier:dragonAttackMultiplier,classification:'SIMULATED_SOURCE_BASE_ATTACK_BONUS_PLUS_BUFF_COUNT_SCALING'};
 if(fireGodDamageMultiplier>1)hit.mobileSourceFireGodDamage={sourceEffectId:'124',multiplier:fireGodDamageMultiplier,classification:'SIMULATED_20_PERCENT_EXTRA_DIRECT_DAMAGE'};
 if(tauntFactor<1)hit.mobileSourceTaunt={sourceEffectId:'296',taunterId:taunter.id,multiplier:tauntFactor,classification:taunt.mobileSource?.formulaClassification||'SIMULATED_30_PERCENT_NON_TAUNTER_DAMAGE_REDUCTION'};
 const baseRawDamage=beforeHp-resolvedTarget.hp;
 const castMorale=opts.nlProjectCastMorale;
 const moraleBonus=Number.isFinite(castMorale)?Math.max(0,castMorale-100):0;
 // Scale the resolved direct hit, not attack power; keep all native defensive settlement below.
 const rawDamage=baseRawDamage*(100+moraleBonus)/100;
 if(Number.isFinite(castMorale))hit.nlProjectMoraleDamage={moraleAtCast:castMorale,bonusPercent:moraleBonus,multiplier:1+moraleBonus/100,classification:'OWNER_LOCKED_C'};
 if(oneHitShield&&rawDamage>0){
   mobileConsumeShield(target,oneHitShield);
   hit.amount=0;hit.number='-0';hit.mobileSourceShieldBlocked=true;
   if(oneHitShield.kind===MOBILE_SOURCE_OCTAGRAM&&!battle?.replay&&battle?.mode!=='cltq'){
     const redirectSide=target.team==='p'?battle.e:battle.p,redirectTargets=redirectSide.filter(unit=>unit.hp>0);
     if(redirectTargets.length){const redirected=redirectTargets[Math.floor(p2Random()*redirectTargets.length)],redirectedDamage=Math.min(redirected.hp,Math.max(1,Math.floor(rawDamage)));
       redirected.hp-=redirectedDamage;if(redirected.hp<=0)redirected.alive=false;else p2Morale(redirected,redirected.type==='strategist'?34:25);
       hit.mobileSourceRedirectInfo={team:redirected.team,slot:redirected.slot,unit:redirected.name,amount:redirectedDamage,sourceEffectId:'123'};
     }
   }
   return hit;
 }
 const damageReduction=(target?.effects||[]).filter(effect=>effect.kind===MOBILE_INCOMING_STATUS&&effect.turns>0)
   .reduce((factor,effect)=>factor*(Number.isFinite(effect.mobileSourceValues?.incomingDamageMultiplier)?effect.mobileSourceValues.incomingDamageMultiplier:1),1);
 // The native P2 status-factor path already applies the attacker's outgoing
 // multiplier before producing `hit`; only the incoming damage modifier is
 // settled here to avoid counting the outgoing bonus twice.
 const sourceFuryOutgoingMultiplier=mobileSourceFuryDamageFactor(attacker,'outgoingDamageMultiplier'),
   sourceFuryIncomingMultiplier=mobileSourceFuryDamageFactor(target,'incomingDamageMultiplier'),
   sourceFuryDamageMultiplier=sourceFuryIncomingMultiplier;
 const sourceCritEffect=(attacker?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_CRIT_DAMAGE&&effect.turns>0),
   sourceCritTarget=Number(sourceCritEffect?.mobileSourceValues?.criticalDamageTargetMultiplier),
   otherCritDamageAdd=(ar?.critDamage||0)+(ab?.critDamage||0)+wikiValue(attacker,'wikiCritDamage'),
   sourceCritScale=Number.isFinite(sourceCritTarget)?sourceCritTarget/MOBILE_P2_BASE_CRIT_DAMAGE_MULTIPLIER+otherCritDamageAdd:null,
   criticalHit=hit.critical===true||hit.crit===true,
   criticalDamageScale=sourceCritScale??(1+otherCritDamageAdd);
 // R5: live deployment HP is integral. Preserve the actual last fraction
 // in a pre-R5 transient/diagnostic target if a positive scaled hit is lethal.
 // Never turn an explicit zero/immunity or shield absorption into damage.
 const scaledDamage=rawDamage*damageReduction*(criticalHit?criticalDamageScale:1)*sourceFuryDamageMultiplier;
 let damage=Math.min(beforeHp,Math.floor(scaledDamage));
 if(battle?.mode!=='cltq'&&beforeHp>0&&beforeHp<1&&scaledDamage>=beforeHp)damage=beforeHp;
 if(sourceFuryOutgoingMultiplier!==1||sourceFuryIncomingMultiplier!==1)hit.mobileSourceFuryDamageScaling={sourceEffectId:'119',
  multiplier:sourceFuryOutgoingMultiplier*sourceFuryIncomingMultiplier,
  outgoingMultiplier:sourceFuryOutgoingMultiplier,incomingMultiplier:sourceFuryIncomingMultiplier,
  formulaClassification:'SIMULATED_FINAL_DAMAGE_DEALT_AND_RECEIVED'};
 const lianChienStatus=(attacker?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_LIEN_CHIEN_STATUS&&effect.turns>0);
 if(lianChienStatus)hit.mobileSourceLienChienScaling={sourceRelationshipId:lianChienStatus.mobileSource?.sourceRelationshipId||'nlew-rel-063',
  multiplier:Number(lianChienStatus.mobileSourceValues?.outgoingDamageMultiplier)||1.15,
  formulaClassification:lianChienStatus.mobileSource?.formulaClassification||'SIMULATED_UNMAPPED_LIEN_CHIEN_15_PERCENT_OUTGOING_DAMAGE'};
 if(sourceCritEffect&&criticalHit)hit.mobileSourceCriticalDamage={sourceEffectId:sourceCritEffect.mobileSource?.sourceEffectId||'127',
   sourceTargetMultiplier:sourceCritTarget,simulatedP2BaseMultiplier:MOBILE_P2_BASE_CRIT_DAMAGE_MULTIPLIER,
   relativeDamageMultiplier:sourceCritTarget/MOBILE_P2_BASE_CRIT_DAMAGE_MULTIPLIER,
   sourceEffectDetailBonus:sourceCritEffect.mobileSourceValues?.sourceEffectDetailBonus??null,
   classification:sourceCritEffect.mobileSource?.formulaClassification||'SOURCE_EXACT_CRITICAL_DAMAGE_TARGET_DERIVED_FROM_SIMULATED_P2_BASE',
   unresolvedMechanics:sourceCritEffect.mobileSource?.unresolvedMechanics||['P2_BASE_CRITICAL_DAMAGE_MULTIPLIER_SIMULATED_AS_142_PERCENT']};
 const pierce=attacker?.nlMobilePierceStack;
 if(pierce&&rawDamage>0&&attacker.team!==target.team&&!battle?.replay&&!opts.mobileSourceNoStatusTriggers){
   const prior=pierce.value; // source flat figures scaled to project HP units
   pierce.value=Math.min(pierce.baseCap+pierce.capBonus,pierce.value+pierce.step);
   const bonus=Math.max(0,Math.floor(prior*.001));
   damage=Math.min(beforeHp,damage+bonus);
   hit.mobileSourcePierceStack={sourceEffectId:'130',added:bonus,sourceAccumulated:pierce.value,sourceCap:pierce.baseCap+pierce.capBonus,classification:'SOURCE_FIXED_INCREMENT_AND_CAP_WITH_P2_0_001_HP_SCALE'};
 }
 if((protectedBySource||mobileBookBroken(attacker))&&rawDamage>0)damage=Math.min(damage||1,1);
 let mobileSourceShieldAbsorbed=0;
 const hpShield=(target?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_MAX_HP_SHIELD&&effect.turns>0&&Number(effect.mobileSourceValues?.shieldRemaining)>0);
 if(damage>0&&hpShield){
   mobileSourceShieldAbsorbed=Math.min(damage,Math.max(0,Number(hpShield.mobileSourceValues.shieldRemaining)||0));
   hpShield.mobileSourceValues.shieldRemaining-=mobileSourceShieldAbsorbed;damage-=mobileSourceShieldAbsorbed;
   if(hpShield.mobileSourceValues.shieldRemaining<=0)target.effects=target.effects.filter(effect=>effect!==hpShield);
 }
 if(damage>0&&target?.nlMobileAbsorb>0){const blocked=Math.min(damage,target.nlMobileAbsorb);target.nlMobileAbsorb-=blocked;damage-=blocked;hit.mobileTraitAbsorbed=blocked;}
 if(damage>0){const revive=(target.effects||[]).find(e=>e.turns>0&&Number(e.mobileSourceValues?.wikiLastLife)>0),limit=wikiHitLimits(beforeHp,target.maxHp,damage,wikiValue(target,'wikiHitCapRatio'),wikiValue(target,'wikiExecuteBelow'),revive?.mobileSourceValues?.wikiLastLife||0);damage=limit.damage;if(limit.restored&&revive){target.effects=target.effects.filter(e=>e!==revive);hit.mobileSourceLastLife=limit.restored;}}
 // Hộ Chủ: redirect a bounded share of settled direct damage to the
 // explicitly linked living protector; no nested hit or counter chain.
 const protection=damage>0?(target.effects||[]).find(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)==='200'):null;
 const protector=protection&&battle&&!battle.replay?(target.team==='p'?battle.p:battle.e).find(u=>u!==target&&u.hp>0&&u.id===protection.mobileSourceValues?.bodyguardId&&u.team===protection.mobileSourceValues?.bodyguardTeam&&mobileSharedEffectValues(u,'bodyguard')>0):null;
 if(protector){const shared=Math.min(protector.hp,Math.floor(damage*clamp(Number(protection.mobileSourceValues.bodyguardShare)||0,0,1)));
   if(shared>0){protector.hp-=shared;protector.alive=protector.hp>0;damage-=shared;hit.mobileSourceBodyguard={sourceEffectId:'199',team:protector.team,slot:protector.slot,amount:shared};}}
 const oneLife=damage>0&&beforeHp-damage<=1?(target.effects||[]).find(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)==='133'):null;
 if(oneLife){
   // One use only, keep at least one troop before applying the recovery.
   damage=Math.max(0,beforeHp-1);target.effects=target.effects.filter(e=>e!==oneLife);
   hit.mobileSourceOneLife={sourceEffectId:'133',ratio:clamp(Number(oneLife.mobileSourceValues?.oneLifeRecovery)||.20,.01,1)};
 }
 if(damage!==baseRawDamage||mobileSourceShieldAbsorbed>0){target.hp=beforeHp-damage;target.alive=target.hp>0;target.morale=beforeMorale;
   if(damage>0&&!gdr09Spent)p2Morale(target,target.type==='strategist'?34:25);
   hit.amount=damage;hit.number='-'+damage;}
 if(gdr09Budget&&damage>0&&!gdr09Spent){
   gdr09Budget.spent=true;
   hit.gdr09BaseMoraleReceipt=true;
 }
 if(hit.mobileSourceOneLife){const healed=mobileSourceRestoreFlat(target,Math.floor(target.maxHp*hit.mobileSourceOneLife.ratio));hit.mobileSourceOneLife.healed=healed;
   applyMobileSourceStatus(target,{sourceId:'3',sourceName:'Vô Địch · Bất Khuất 2',kind:MOBILE_DAMAGE_ONE_STATUS,turns:1,values:{},formulaClassification:'SOURCE_ONE_USE_RECOVERY_WITH_SIMULATED_HP_RATIO'});}
 if(mobileSourceShieldAbsorbed>0)hit.mobileSourceShieldAbsorbed=mobileSourceShieldAbsorbed;
 if(removedShields.length)hit.mobileSourceShieldBreak={sourceEffectId:'185',count:removedShields.length,bonus:shieldBreaker};
 if(hit.amount>0&&!mobileSharedEffectValues(target,'preserveSleepFear')&&target?.effects?.some(effect=>effect.kind===MOBILE_SLEEP_STATUS))
   target.effects=target.effects.filter(effect=>effect.kind!==MOBILE_SLEEP_STATUS);
 if(hit.amount>0&&target.hp>0){const rage=(target.effects||[]).filter(e=>e.kind==='mobile-source-rage'&&e.turns>0).reduce((n,e)=>n+(Number(e.mobileSourceValues?.moraleOnDamage)||0),0);if(rage>0)p2Morale(target,Math.min(130,rage));const recovered=mobileBookSpring(target);if(recovered)hit.mobileBookSpringHealing=recovered;}
 if(hit.amount>0&&target.hp>0){const revival=(target.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_REVIVAL&&effect.turns>0&&nat(effect.stacks)>0);
   if(revival){const stacks=nat(revival.stacks),heal=mobileSourceRestoreFlat(target,Number(revival.mobileSourceValues?.healPerConsumedStack)||0);
     revival.stacks=stacks-1;hit.mobileSourceRevivalStackConsumed=1;hit.mobileSourceRevivalHealing=heal;
     if(revival.stacks<=0)target.effects=target.effects.filter(effect=>effect!==revival);}}
 if(hit.amount>0&&target.hp>0&&!battle?.replay){const ratio=wikiValue(target,'d02HitHeal')+(target.hp/Math.max(1,target.maxHp)<.6?wikiValue(target,'d02LowHitHeal'):0);if(ratio>0)hit.mobileSourceRevivalHealing=(hit.mobileSourceRevivalHealing||0)+mobileSourceRestoreFlat(target,Math.floor(target.maxHp*clamp(ratio,0,.5)));}
 const fireGod=hit.amount>0?(attacker?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_FIRE_GOD&&effect.turns>0):null,
   burningEffects=fireGod?(target?.effects||[]).filter(effect=>effect.turns>0&&['22','68'].includes(String(effect.mobileSource?.sourceEffectId))):[];
 if(fireGod&&burningEffects.length){
   const requested=Number(fireGod.mobileSourceValues?.moraleOnBurningHit)||0,before=Number(attacker.morale)||0;
   if(requested>0)p2Morale(attacker,requested);
   hit.mobileSourceFireGodMorale={sourceEffectId:fireGod.mobileSource?.sourceEffectId||null,targetEffectIds:[...new Set(burningEffects.map(effect=>String(effect.mobileSource.sourceEffectId)))],
     sourceAmount:requested,appliedDelta:(Number(attacker.morale)||0)-before,classification:fireGod.mobileSource?.formulaClassification||'SOURCE_EXACT_EFFECT_DETAIL_WITH_BURNING_HIT_MORALE_TRIGGER',
     unresolvedMechanics:fireGod.mobileSource?.unresolvedMechanics||[]};
 }
 const fear=hit.amount>0&&!mobileSharedEffectValues(target,'preserveSleepFear')?(target.effects||[]).find(effect=>effect.turns>0&&effect.kind===MOBILE_SOURCE_CONFUSION&&
   effect.mobileSource?.sourceEffectId==='85'&&effect.mobileSource?.clearOnDamage===true):null;
 if(fear){target.effects=target.effects.filter(effect=>effect!==fear);hit.mobileSourceFearCleared='85';}
 if(hit.amount>0&&target.hp>0&&battle?.mode!=='cltq'&&!battle?.replay){
   const morale=wikiValue(target,'wikiOnHitMorale');if(morale)p2Morale(target,morale);
   const trample=wikiValue(target,'wikiOnHitTrample'),chance=wikiValue(target,'wikiOnHitChance');if(trample&&p2Random()<Math.min(1,chance))wikiEliteTrample(attacker,trample);
 }
 if(beforeHp>0&&target.hp<=0&&wikiValue(attacker,'wikiKillMorale')>0)p2Morale(attacker,wikiValue(attacker,'wikiKillMorale'));
 if((normalPlan?.noMorale||troopPlan?.noMorale)&&Number.isFinite(beforeMorale)&&target.hp>0)target.morale=beforeMorale;
 const lifeSteal=(attacker?.effects||[]).filter(effect=>effect.kind===MOBILE_LIFESTEAL_STATUS&&effect.turns>0)
   .reduce((sum,effect)=>sum+(Number(effect.mobileSourceValues?.lifestealDamageMultiplier)||0),0);
 if(hit.amount>0&&lifeSteal>0&&!mobileBookHas(attacker,MOBILE_SOURCE_NO_HEAL)&&Number.isFinite(attacker.hp)&&Number.isFinite(attacker.maxHp)){
   const healed=Math.min(Math.max(0,attacker.maxHp-attacker.hp),mobileBookBroken(attacker)?1:Math.floor(hit.amount*Math.min(1,lifeSteal)));
   attacker.hp+=healed;if(healed>0)attacker.alive=true;hit.mobileSourceHealing=healed;
 }
 if(hit.amount>0&&attacker.team!==target.team&&!battle?.replay){
   for(const effect of target.effects||[]){
     if(effect.turns<=0)continue;
     const v=effect.mobileSourceValues||{};
     if(v.undamagedTurnAttack)v.tookDamageSinceAction=true;
     if(v.damageToAttackRatio||v.defensePerReceivedHit)v.runtimeLayers=Math.min(5,nat(v.runtimeLayers)+1);
   }
   const extra=mobileSharedEffectValues(target,'extraReceivedTroopLoss');
   if(extra>0&&target.hp>0){
     const amount=Math.min(target.hp,Math.floor(target.hp*clamp(extra,0,.5)));target.hp-=amount;target.alive=target.hp>0;
     hit.amount+=amount;hit.number='-'+hit.amount;hit.mobileSourceExtraTroopLoss=amount;
   }
   const steal=mobileSharedEffectValues(attacker,'bountyStealMorale');
   if(steal>0&&bountyMarked&&attacker.hp>0&&target.hp>0)hit.mobileSourceBountyMorale=mobileTransferMorale(attacker,target,steal);
 }
 mobileApplySourceThiHuyetOnHit(attacker,target,hit,tHp,opts);
 // Kinh Cúc reflects actual settled direct damage, not a second attack.
 // Restrict to opposing living units and never recursively trigger reflection.
 if(battle&&!battle.replay&&!opts.mobileSourceNoStatusTriggers&&hit.amount>0&&attacker.team!==target.team&&attacker.hp>0&&target.hp>0){
   const reflect=(target.effects||[]).find(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)==='36');
   if(reflect){
     const ratio=clamp(Number(reflect.mobileSourceValues?.reflectReceivedDamageRatio)||0,0,1);
     const requested=Math.floor(hit.amount*ratio),damage=Math.min(attacker.hp,mobileBookBroken(target)||mobileBookHas(attacker,MOBILE_DAMAGE_ONE_STATUS)?Math.min(1,requested):requested);
     if(damage>0){
       attacker.hp-=damage;attacker.alive=attacker.hp>0;
       if(attacker.hp>0)p2Morale(attacker,attacker.type==='strategist'?34:25);
       hit.mobileSourceReflection={sourceEffectId:'36',team:attacker.team,slot:attacker.slot,amount:damage,ratio,classification:reflect.mobileSource?.formulaClassification||'SIMULATED_REFLECT_20_PERCENT_RECEIVED_DAMAGE'};
     }
   }
 }
 // Resolve direct hit reactions after damage, without issuing another attack.
 if(battle&&!battle.replay&&battle.mode!=='cltq'&&!opts.mobileSourceNoStatusTriggers&&attacker?.team!==target?.team&&beforeHp>0&&Number(hit?.amount)>0){
   if(target.hp>0){
     mobileHeroReactiveDispatch(target,'attacked',{target:attacker});
     mobileHeroReactiveDispatch(target,'damaged',{target:attacker});
   }else if(attacker.hp>0)mobileHeroReactiveDispatch(attacker,'kill',{target});
   if(opts.mobileHeroCounter===true&&attacker.hp>0)mobileHeroReactiveDispatch(attacker,'counter',{target});
 }
 return hit;
}
function mobileRepeatHit(single,attacker,target,kind,mult,opts,count,perHitMultipliers=null,perHitKinds=null){
 const hits=[];let amount=0;
 for(let i=0;i<count&&target.hp>0&&attacker.hp>0;i++){
   const dynamic=typeof perHitMultipliers==='function'?perHitMultipliers(i,target):null,
     multiplier=Number.isFinite(dynamic)?dynamic:Array.isArray(perHitMultipliers)&&Number.isFinite(perHitMultipliers[i])?perHitMultipliers[i]:
       Number.isFinite(dynamic?.multiplier)?dynamic.multiplier:1;
   const lane=Array.isArray(perHitKinds)&&['physical','tactic','magic'].includes(perHitKinds[i])?perHitKinds[i]:kind;
   const appliedCoefficient=mult*multiplier;
   const h=single(attacker,target,lane,appliedCoefficient,opts);if(!h)break;
   // Record the ordered input before per-strike P2 modifiers; raw damage
   // is not a coefficient oracle (crit, defence and effects can differ).
   if(window.__P2_ENABLE_QA__===true)h.mobileSourceHitCoefficient={index:i,relative:multiplier,input:appliedCoefficient};
   if(Array.isArray(perHitKinds)&&i<perHitKinds.length)h.mobileSourceHitAxis=lane;
   if(dynamic&&typeof dynamic==='object')h.mobileSourceMoraleDamageScaling=dynamic;
   hits.push({...h});amount+=Math.max(0,Number(h.amount)||0);
 }
 if(!hits.length)return {team:target.team,slot:target.slot,kind,amount:0,number:'-0',mobileSourceHitCount:0,mobileSourceRequestedHits:count,mobileSourceHits:[]};
 const last=hits[hits.length-1];
 if(hits.length===1&&count===1)return last;
 return {...last,amount,number:'-'+amount,mobileSourceHitCount:hits.length,mobileSourceRequestedHits:count,mobileSourceHits:hits};
}
// Wiki states the direction of low-troop scaling but publishes no formula.
// Use current P2 HP as the troop proxy and disclose a linear 0–50% bonus.
// === WIKI-SKILL-LOW-TROOP-DAMAGE ===
function mobileSourceLowTroopDamageMultiplier(descriptor,target,clampRatio=(value,min,max)=>Math.min(max,Math.max(min,value))){
 if(!descriptor?.sourceR8TargetLowTroopScaling&&(descriptor?.sourceTargetMode!=='LEAST_TROOPS'||descriptor?.sourceLowTroopScaling!=='SIMULATED_LINEAR_50_PERCENT_AT_ZERO_CURRENT_HP'))return 1;
 const maximum=Math.max(1,Number(target?.maxHp)||1),current=clampRatio((Number(target?.hp)||0)/maximum,0,1);
 return 1+.5*(1-current);
}
function mobileSourceMoraleDamageMultiplier(descriptor,target,hitIndex){
 const scaling=descriptor?.sourceMoraleDamageScaling,drain=Math.max(0,Number(scaling?.sourceDrain)||0),
  cap=Math.max(1,Number(target?.nlSourceMoraleCap)||Number(scaling?.moraleCap)||130),
  maximumBonus=Math.max(0,Math.min(.5,Number(scaling?.simulatedMaximumBonus)||0)),morale=Math.max(0,Number(target?.morale)||0),
  expectedDamageMoraleGain=hitIndex===0?(target?.type==='strategist'?34:25):0,
  projectedBeforeDrain=Math.min(cap,morale+expectedDamageMoraleGain),hasMoraleImmunity=(target?.effects||[]).some(effect=>effect.turns>0&&effect.kind===MOBILE_SOURCE_MORALE_IMMUNITY)||wikiValue(target,'wikiMoraleGuard')>0,
  halfMoraleLoss=mobileBookHas(target,MOBILE_BOOK_MORALE_GUARD),potentialDrain=hasMoraleImmunity?0:Math.min(drain,projectedBeforeDrain),
  appliedDrain=halfMoraleLoss?Math.ceil(potentialDrain/2):potentialDrain,projectedAfterDrain=Math.max(0,projectedBeforeDrain-appliedDrain),
  multiplier=hitIndex===0?1+maximumBonus*(drain>0?appliedDrain/drain:0):
   1+maximumBonus*(1-Math.max(0,Math.min(1,projectedAfterDrain/cap)));
 return {sourceEffectId:'MORALE_DRAIN_AND_LOW_MORALE',hitIndex:hitIndex+1,multiplier,targetMoraleBefore:morale,
  simulatedDamageMoraleGain:expectedDamageMoraleGain,sourceMoraleDrain:drain,projectedMoraleAfterDrain:projectedAfterDrain,
  simulatedMaximumBonus:maximumBonus,classification:scaling.classification};
}
// === END WIKI-SKILL-LOW-TROOP-DAMAGE ===
function mobileSharedDotDamage(unit,effect){
 const v=effect?.mobileSourceValues||{};
 if(effect?.mobileSource?.sourceEffectId==='247')return Math.max(1,Math.floor((Number(v.sourceMagicAttack)||1)*clamp(Number(v.severePoisonMagicRatio)||0,0,2)*clamp(nat(effect.stacks)||1,1,10)));
 return Math.max(1,Math.floor(unit.hp*clamp(Number(v.currentTroopLossRatio)||0,0,1)));
}
function mobileSharedDetonate(target,app,event){
 const active=(target.effects||[]).filter(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)===app.values.detonationSourceId);
 let total=0;
 for(let n=0;n<clamp(nat(app.values.detonationCount)||1,1,10)&&target.hp>0;n++)for(const effect of active){
   if(target.hp<=0)break;
   const damage=Math.min(target.hp,mobileSharedDotDamage(target,effect));target.hp-=damage;target.alive=target.hp>0;total+=damage;
   (event.hits||(event.hits=[])).push({team:target.team,slot:target.slot,kind:'magic',amount:damage,number:'-'+damage,mobilePeriodic:true,mobileSourceNoCounter:true,mobileSourceDetonation:app.sourceId});
 }
 return total;
}
function mobileSupplyPassiveKind(passive){
 const f=mobileTextKey(passive?.desc||'');
 if(!/don dien/.test(f))return '';
 if(/ho thu an|ho thuan/.test(f))return 'shield';
 if(/tan cong tang\s*\d+/.test(f))return 'attack';
 if(/kien thu/.test(f))return 'defense';
 if(/hoi linh/.test(f))return 'heal';
 return '';
}
function mobileSupplyMark(unit,actor){
 const kind='mobile-wiki-source-159';
 if(!NL_GAME_DATA.statusEffects.effects[kind])NL_GAME_DATA.statusEffects.effects[kind]={duration:2,polarity:'beneficial',dispelPolicy:'removable',stackingPolicy:'replace-duration',expirePhase:'round-end',removeAfterOwnAction:false};
 return applyMobileSourceStatus(unit,{sourceId:'159',kind,turns:2,values:{supplyMarker:1},sourceName:'Đồn Điền',formulaClassification:'SOURCE_EXACT_SUPPLY_MARKER'},actor);
}
function mobileSupplyBeforeAction(actor){
 if(actor.team!=='p'||battle.mode==='cltq')return [];
 const labels=[],heals=[],allies=wikiLiving(actor);
 for(const passive of actor.nlMobileHeroBuild?.passives||[]){
   const f=mobileTextKey(passive.desc||''),kind=mobileSupplyPassiveKind(passive);
   if(!kind)continue;
   if(/ban than (?:va |nhan)|ban than nhan/.test(f))mobileSupplyMark(actor,actor);
   if(/dong doi ngau nhien nhan|cho tuong phe ta ngau nhien/.test(f)){
     const pool=allies.filter(u=>u!==actor);if(pool.length)mobileSupplyMark(pool[Math.floor(p2Random()*pool.length)],actor);
   }
   const targets=allies.filter(u=>(u.effects||[]).some(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)==='159'));
   for(const u of targets){
     if(kind==='shield'&&u!==actor&&(!/75%/.test(f)||p2Random()<.75)){
       const old=(u.effects||[]).find(e=>e.kind===MOBILE_BOOK_SHIELD_STATUS&&e.turns>0),layers=Math.min(10,(Number(old?.mobileSourceValues?.shieldLayers)||0)+1);
       applyMobileSourceStatus(u,{kind:MOBILE_BOOK_SHIELD_STATUS,turns:2,values:{shieldLayers:layers},sourceName:'Mượn Lương',formulaClassification:'SOURCE_SHIELD_LAYER_WITH_P2_ADAPTER'},actor);
     }else if(kind==='attack'&&u!==actor){
       const n=clamp(Number(f.match(/tan cong tang\s*(\d+)%/)?.[1]||30)/100,0,1);
       wikiTimed(u,'supply-atk-'+actor.id,2,{'wiki-atk':n,'wiki-catk':n,'wiki-matk':n});
     }else if(kind==='defense'){
       applyMobileSourceStatus(u,{sourceId:'50',kind:MOBILE_SOURCE_ALL_DEFENSE_UP_STATUS,turns:2,values:{incomingDefensePerStack:.06},sourceName:'Trữ Lương · Kiên Thủ',formulaClassification:'SOURCE_CONDITIONAL_DEFENSE_WITH_SIMULATED_MAGNITUDE'},actor);
     }else if(kind==='heal'){
       const amount=mobileSourceRestoreFlat(u,Math.floor(u.maxHp*.15));
       if(amount>0)heals.push({team:u.team,slot:u.slot,kind:'heal',heal:true,amount,number:'+'+amount,mobileSourceSupply:true});
     }
   }
   if(targets.length)labels.push(passive.name||'Đồn Điền');
 }
 if(labels.length)actor.nlMobileSupplyAction={labels,heals};
 return labels;
}
function mobilePierceStackPlan(actor){
 const rows=[];
 for(const p of actor?.nlMobileHeroBuild?.passives||[]){
   const f=mobileTextKey(p.desc||''),m=f.match(/tang\s*(\d+)\s*sat thuong bo qua phong thu[^.]{0,50}toi da\s*(\d+)/)||f.match(/sat thuong bo qua phong thu tang\s*(\d+)[^.]{0,50}toi da\s*(\d+)/);
   if(m)rows.push({step:Number(m[1]),cap:Number(m[2]),name:p.name});
 }
 return rows.reduce((a,b)=>!a||b.step>a.step?b:a,null);
}
function mobileSharedBeforeAction(actor){
 if(!actor||actor.hp<=0||!battle||battle.replay)return;
 delete actor.nlMobileSupplyAction;
 mobileSupplyBeforeAction(actor);
 const before=mobileHeroPhasePassives(actor,'before');
 if(before.labels.length){const pending=actor.nlMobileSupplyAction||(actor.nlMobileSupplyAction={labels:[],heals:[]});pending.labels.push(...before.labels);pending.heals.push(...before.event.hits);}
 const plan=mobilePierceStackPlan(actor);
 if(plan){
   const p=actor.nlMobilePierceStack||(actor.nlMobilePierceStack={value:0,capBonus:0,capStep:0,capMax:0});
   p.step=plan.step;p.baseCap=plan.cap;p.name=plan.name;
   p.capBonus=Math.min(p.capMax,p.capBonus+p.capStep);
 }
 const cleanseHeal=wikiValue(actor,'d02CleanseHeal');
 if(cleanseHeal>0){const removed=mobileBookCleanse(actor,2),healed=mobileSourceRestoreFlat(actor,Math.floor(actor.maxHp*clamp(cleanseHeal*removed,0,.5)));if(healed){const p=actor.nlMobileSupplyAction||(actor.nlMobileSupplyAction={labels:[],heals:[]});p.labels.push('Sùng Kiệm +'+healed);p.heals.push({team:actor.team,slot:actor.slot,kind:'heal',heal:true,amount:healed,number:'+'+healed,mobileSourceEffectId:'157'});}}
 const count=Math.floor(mobileSharedEffectValues(actor,'preActionDispel'));
 if(count>0)mobileBookDispel(actor,Math.min(5,count));
 for(const effect of actor.effects||[]){
   if(effect.turns<=0)continue;
   const v=effect.mobileSourceValues||{};
   if(v.undamagedTurnAttack){v.runtimeLayers=v.tookDamageSinceAction?0:Math.min(5,nat(v.runtimeLayers)+1);v.tookDamageSinceAction=false;}
 }
}
function mobileSharedAfterAction(actor,event,sourceCost){
 if(!actor||actor.hp<=0||!event||!battle||battle.replay||event.actor!==actor.name)return;
 const cast=event.mode!=='normal'&&event.mode!=='stunned'&&sourceCost>0;
 const supply=actor.nlMobileSupplyAction;
 if(supply){delete actor.nlMobileSupplyAction;event.hits.push(...supply.heals);event.description+=' · '+supply.labels.join(' · ');event.state=p2Snapshot();battle.log=event.description;}
 if(cast&&actor.nlMobilePierceStack&&actor.nlMobilePierceCapPlan){
   const p=actor.nlMobilePierceStack,rule=actor.nlMobilePierceCapPlan;
   p.capStep=rule.step;p.capMax=rule.cap;
 }
 for(const effect of actor.effects||[]){
   if(effect.turns<=0)continue;
   const v=effect.mobileSourceValues||{};
   if(v.consecutiveSkillAttack)v.runtimeLayers=cast?Math.min(5,nat(v.runtimeLayers)+1):0;
   if(event.mode!=='stunned'&&(v.d02TurnAttack||v.d02LowTurnAttack&&actor.hp/Math.max(1,actor.maxHp)<.6))v.runtimeLayers=Math.min(5,nat(v.runtimeLayers)+1);
   if(cast&&v.moraleCostControlThreshold&&sourceCost>=v.moraleCostControlThreshold)
     applyMobileSourceStatus(actor,{sourceId:'2',sourceName:'Hỗn Loạn · Khóa Vây',kind:MOBILE_CONTROL_STATUS,turns:1,values:{},formulaClassification:'SOURCE_COST_TRIGGER_WITH_SIMULATED_THRESHOLD'});
 }
 if(event.mode==='stunned')return;
 const heals=[],heal=(unit,amount)=>{const n=mobileSourceRestoreFlat(unit,amount);if(n>0)heals.push({team:unit.team,slot:unit.slot,kind:'heal',heal:true,amount:n,number:'+'+n,mobileSourceSharedHeal:true});};
 const ratio=mobileSharedEffectValues(actor,'teamDamageHeal'),damage=(event.hits||[]).filter(h=>h.team!==actor.team&&!h.heal&&!h.mobileSourceReflected&&!h.mobileCounter&&!h.mobilePeriodic).reduce((a,h)=>a+Math.max(0,Number(h.amount)||0),0);
 if(ratio>0&&damage>0){const allies=wikiLiving(actor);for(const ally of allies)heal(ally,Math.floor(damage*clamp(ratio,0,1)/Math.max(1,allies.length)));}
 const recover=mobileSharedEffectValues(actor,'normalLostTroopRecovery');
 if(recover>0&&event.mode==='normal')heal(actor,Math.floor((actor.maxHp-actor.hp)*clamp(recover,0,1)));
 if(heals.length){event.hits.push(...heals);event.description+=' · Hồi binh '+heals.reduce((n,h)=>n+h.amount,0);event.state=p2Snapshot();battle.log=event.description;}
}
function mobileAppendReflectionHits(event){
 if(!event?.hits?.length)return 0;
 const extra=event.hits.flatMap(h=>Array.isArray(h.mobileSourceHits)?h.mobileSourceHits:[h]);
 for(const hit of extra){
   const guard=hit.mobileSourceBodyguard;
   if(guard&&!guard.logged){guard.logged=true;event.hits.push({...guard,kind:'physical',number:'-'+guard.amount,mobileSourceNoCounter:true,mobileSourceRedirect:true});event.description+=' · Hộ Chủ -'+guard.amount;event.state=p2Snapshot();battle.log=event.description;}
   const life=hit.mobileSourceOneLife;
   if(life&&!life.logged){life.logged=true;if(life.healed>0)event.hits.push({team:hit.team,slot:hit.slot,kind:'heal',heal:true,amount:life.healed,number:'+'+life.healed,mobileSourceEffectId:'133'});event.description+=' · Bất Khuất 2';event.state=p2Snapshot();battle.log=event.description;}
 }
 const reflected=event.hits.flatMap(h=>Array.isArray(h.mobileSourceHits)?h.mobileSourceHits:[h]).map(h=>h.mobileSourceReflection).filter(h=>h&&!h.logged);
 if(!reflected.length)return 0;
 for(const hit of reflected){hit.logged=true;event.hits.push({...hit,number:'-'+hit.amount,kind:'physical',mobileSourceNoCounter:true,mobileSourceReflected:true});}
 event.description+=' · Kinh Cúc phản thương '+reflected.reduce((sum,h)=>sum+h.amount,0);event.state=p2Snapshot();battle.log=event.description;return reflected.length;
}
function mobileAppendSourceRedirectHits(event){
 if(!event?.hits?.length)return 0;
 const sourceHits=event.hits.flatMap(hit=>hit.mobileSourceHits||[hit]),redirected=[];
 for(const hit of sourceHits){const info=hit.mobileSourceRedirectInfo;if(!info)continue;
   redirected.push({team:info.team,slot:info.slot,number:'-'+info.amount,amount:info.amount,mobileSourceRedirectAmount:info.amount,kind:hit.kind||'physical',mobileSourceRedirect:true,
     mobileSourceRedirectFrom:hit.slot,mobileSourceEffectId:info.sourceEffectId,unit:info.unit});
 }
 if(!redirected.length)return 0;
 event.hits.push(...redirected);event.description+=' · Bát Quái chuyển '+redirected.map(hit=>hit.amount+' sát thương sang '+hit.unit).join(', ');
 event.state=p2Snapshot();battle.log=event.description;return redirected.length;
}
// R5.1 selected source direct-damage conversion, not a stat or HP nerf.
// Expressive was measured on the earned NPC266/Tower500 anchors. Keep the
// source descriptors untouched, apply only at the existing direct-hit path.
// Explicit QA overrides remain isolated for exact baseline comparisons.
const nlR5ScaleProfiles=Object.freeze({conservative:.10,expressive:.30});
function nlR5SourceCoefficient(value,profile){
 const gain=nlR5ScaleProfiles[profile],pivot=2.5;
 return Number.isFinite(value)&&value>pivot&&Number.isFinite(gain)?pivot+gain*Math.log(value/pivot):value;
}
function nlR5SourceScale(d,mult){
 const live=!!battle&&!battle.replay&&battle.mode!=='cltq';
 const mode=live?(window.__P2_ENABLE_QA__===true&&Object.hasOwn(window,'__NL_R5_SCALE_PROFILE__')?window.__NL_R5_SCALE_PROFILE__:'expressive'):null;
 const eligible=d?.sourceSkillClassification==='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED'&&d.pattern!=='heal'&&Number.isFinite(d.mult)&&d.mult>0;
 if(!eligible||!Object.hasOwn(nlR5ScaleProfiles,mode))return {mult,perHit:d?.sourceHitMultipliers,receipt:null};
 const mapped=nlR5SourceCoefficient(d.mult,mode),perHit=Array.isArray(d.sourceHitMultipliers)?
  d.sourceHitMultipliers.map(x=>Number.isFinite(x)?nlR5SourceCoefficient(d.mult*x,mode)/mapped:x):d.sourceHitMultipliers;
 return {mult:mult*mapped/d.mult,perHit,receipt:{profile:mode,sourceMultiplier:d.mult,projectMultiplier:mapped,classification:'PROJECT_R51_DIRECT_DAMAGE_SCALE'}};
}
if(window.__P2_ENABLE_QA__===true)window.__NL_R5_SCALE_QA__=Object.freeze({coefficient:nlR5SourceCoefficient});
p2Hit=function(attacker,target,kind,mult=1,opts={}){
 const cast=mobileMoraleDamageCast;
 if(cast?.actor===attacker&&!opts.mobileHeroCounter&&!opts.mobileSourceNoStatusTriggers){opts={...opts,nlProjectCastMorale:cast.morale};}
 const d=attacker?.nlMobileSourceSkillAction?(attacker.team==='e'?attacker.nlCDescriptor:mobileHeroSkill(attacker.id)):null;
 if(d?.sourcePreDamageApplications?.length&&!battle?.replay&&!opts.mobileSourceNoStatusTriggers&&target?.team!==attacker.team){
   const seen=attacker.nlSourcePreDamageSeen||(attacker.nlSourcePreDamageSeen=new Set()),applied=[];
   for(const app of d.sourcePreDamageApplications){
     const units=app.scope==='self'?[attacker]:app.scope==='enemies'?wikiLiving(attacker,false):[target];
     for(const u of units){const key=String(app.sourceId)+'|'+u.team+'|'+u.slot;if(seen.has(key)||u.hp<=0)continue;seen.add(key);if(applyMobileSourceStatus(u,app,attacker))applied.push({sourceId:app.sourceId,team:u.team,slot:u.slot});}
   }
   if(applied.length)(attacker.nlSourcePreDamageReceipts||(attacker.nlSourcePreDamageReceipts=[])).push(...applied);
 }
 const immuneTarget=(target?.effects||[]).some(e=>e.turns>0&&['23','42','220'].includes(String(e.mobileSource?.sourceEffectId)));
 const holy=immuneTarget&&(attacker?.effects||[]).find(e=>e.turns>0&&String(e.mobileSource?.sourceEffectId)==='87');
 const holyExtra=holy?clamp(nat(holy.mobileSourceValues?.extraHitsAgainstImmunity)||1,1,5):0;
 const moonBreak=!battle?.replay&&d?.sourceApplications?.find(app=>app.sourceId==='221'&&app.mechanic==='pre-hit-moon-soul-break');
 const moonEffects=moonBreak?(target.effects||[]).filter(e=>e.turns>0&&['33','89'].includes(String(e.mobileSource?.sourceEffectId))):[];
 // Source ID 221 explicitly removes both Moon Soul variants, even the otherwise
 // undispellable variant. Do not remove any other effect or create a second hit.
 if(moonEffects.length)target.effects=target.effects.filter(e=>!moonEffects.includes(e));
 const moonBonus=moonEffects.length?1+clamp(Number(moonBreak.values?.moonSoulDamageBonus)||0,0,2):1;
 const count=clamp((Number.isSafeInteger(d?.sourceHitCount)?d.sourceHitCount:1)+holyExtra+(!battle?.replay&&battle?.mode!=='cltq'?Math.floor(wikiValue(attacker,'wikiExtraHits')):0),1,20);
 const sourceScale=nlR5SourceScale(d,mult);
 const lowTroopMultiplier=mobileSourceLowTroopDamageMultiplier(d,target),highTroopMultiplier=d?.sourceR8TargetHighTroopScaling?1+.5*clamp(target.hp/Math.max(1,target.maxHp),0,1):1,adjustedMult=sourceScale.mult*lowTroopMultiplier*highTroopMultiplier*moonBonus;
 const perHitMultipliers=d?.sourcePerHitScaling?((index,u)=>index===0?1+.5*clamp(u.morale/Math.max(130,Number(u.nlSourceMoraleCap)||130),0,1):1+.5*(1-clamp(u.hp/Math.max(1,u.maxHp),0,1))):d?.sourceMoraleDamageScaling?((index,currentTarget)=>mobileSourceMoraleDamageMultiplier(d,currentTarget,index)):sourceScale.perHit;
 // Each hit is the existing P2 hit path; no additional action, reward or skill settlement.
 const gdr09TroopMulti=!!(attacker?.nlWikiTroopNormal&&!d&&!opts.mobileHeroCounter&&!opts.mobileSourceNoStatusTriggers&&!battle?.replay&&battle?.mode!=='cltq'&&count===1&&attacker.team!==target.team&&!attacker.nlMobileElite?.plans?.some(p=>p.pos===0)&&['67','182'].includes(attacker.nlMobileTroop?.id));
 const troopMoraleBudget=gdr09TroopMulti?{spent:false}:null;
 const hit=gdr09TroopMulti?mobileRepeatHit(mobileSingleHit,attacker,target,kind,adjustedMult,{...opts,gdr09TroopMoraleBudget:troopMoraleBudget},2,[.5,.5]):count>1&&!battle?.replay?mobileRepeatHit(mobileSingleHit,attacker,target,kind,adjustedMult,opts,count,perHitMultipliers,d?.sourceHitKinds):mobileSingleHit(attacker,target,kind,adjustedMult,opts);
 if(gdr09TroopMulti&&hit)hit.gdr09TroopMultiHit={sourceId:attacker.nlMobileTroop.id,weights:[.5,.5],baseMoraleReceipts:troopMoraleBudget.spent?1:0,classification:'PROJECT_SIMULATED_TWO_HITS_ONE_BASE_MORALE_BUDGET'};
 if(hit&&sourceScale.receipt)hit.nlR5ScaleCandidate=sourceScale.receipt;
 if(hit&&holyExtra)hit.mobileSourceHolyBreak={sourceEffectId:'87',extraHits:holyExtra};
 if(hit&&moonEffects.length)hit.mobileSourceMoonBreak={sourceEffectId:'221',removed:moonEffects.map(e=>String(e.mobileSource?.sourceEffectId)),multiplier:moonBonus,classification:moonBreak.formulaClassification};
 if(hit&&lowTroopMultiplier>1){hit.mobileSourceLowTroopMultiplier=lowTroopMultiplier;hit.mobileSourceLowTroopScaling=d.sourceLowTroopScaling;}
 if(hit&&d?.sourceR8TargetHighTroopScaling){hit.mobileSourceHighTroopMultiplier=highTroopMultiplier;hit.mobileSourceHighTroopScaling='SIMULATED_LINEAR_50_PERCENT_AT_FULL_CURRENT_HP';}
 if(hit&&d?.sourceMoraleDamageScaling)hit.mobileSourceMoraleDamageFormulaClassification=d.sourceMoraleDamageScaling.classification;
 return hit;
};
const nlContentCBaseHeal=p2Heal;
function mobileSourceHealingMultiplier(target){
 return (target?.effects||[]).filter(effect=>effect.turns>0).reduce((factor,effect)=>{
   const value=effect.mobileSourceValues?.incomingHealingMultiplier;
   return Number.isFinite(value)?factor*Math.max(0,value):factor;
 },1);
}
function mobileSourceRestoreFlat(target,amount){
 if(!target||target.hp<=0||mobileBookHas(target,MOBILE_SOURCE_NO_HEAL)||!Number.isFinite(target.maxHp))return 0;
 const raw=Math.max(0,Math.round(amount*mobileSourceHealingMultiplier(target))),healed=Math.min(Math.max(0,target.maxHp-target.hp),mobileBookBroken(target)?Math.min(1,raw):raw);
 target.hp+=healed;return healed;
}
function mobileAppendSourceRevivalHits(event){
 if(!event?.hits?.length)return 0;
 const healing=event.hits.flatMap(hit=>hit.mobileSourceHits||[hit]).filter(hit=>hit.mobileSourceRevivalHealing>0)
  .map(hit=>({team:hit.team,slot:hit.slot,number:'+'+hit.mobileSourceRevivalHealing,amount:hit.mobileSourceRevivalHealing,kind:'heal',heal:true,mobileSourceRevival:true}));
 if(!healing.length)return 0;
 event.hits.push(...healing);event.description+=' · Hồi Xuân hồi quân '+healing.map(hit=>hit.amount).join(', ');
 event.state=p2Snapshot();battle.log=event.description;return healing.length;
}
function mobileAppendSourceHuyetCucHits(event){
 const pending=battle?.nlContentCPendingHuyetCucHits;
 if(!Array.isArray(pending)||!pending.length)return 0;
 battle.nlContentCPendingHuyetCucHits=[];
 if(!event)return 0;
 event.hits||(event.hits=[]);
 for(const row of pending)event.hits.push(row.damageHit);
 event.mobileSourceHuyetCucReactions=pending.map(row=>({sourceEffectId:'105',team:row.damageHit.team,slot:row.damageHit.slot,
  healer:row.healer,target:row.target,sourceMultiplier:row.sourceMultiplier,damage:row.damageHit.amount,
  classification:row.classification,unresolvedMechanics:row.unresolvedMechanics}));
 event.description+=' · Huyết Cúc phản ứng: '+pending.map(row=>row.target+' chịu '+row.damageHit.amount+' sát thương phép').join(', ')+'.';
 event.description+=' SIMULATED: chi tiết 24 được diễn giải là 24% Mưu Công của người trị liệu; phản kích của sát thương này chưa được nguồn công bố.';
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
 return pending.length;
}
function mobileAppendSourceThiHuyetTriggers(event){
 const pending=battle?.nlContentCPendingThiHuyetTriggers;
 if(!Array.isArray(pending)||!pending.length)return 0;
 battle.nlContentCPendingThiHuyetTriggers=[];
 if(!event)return 0;
 event.mobileSourceThiHuyetTriggers=pending.map(row=>({...row}));
 event.description+=' · Thị Huyết: Cuồng Bạo được kích hoạt khi đánh mục tiêu dưới 75% quân ('+
  pending.map(row=>row.target+' '+Math.round(row.targetTroopRatioBefore*100)+'%').join(', ')+').';
 const lien=pending.filter(row=>row.linkedCombatThreshold),lienApplied=lien.filter(row=>row.lianChienApplied);
 if(lienApplied.length)event.description+=' · Liên Chiến mô phỏng: +15% sát thương gây ra trong 30 lượt.';
 event.description+=' SIMULATED: P2 dùng tỉ lệ HP làm đại diện quân; Cuồng Bạo +10% sát thương cuối gây/nhận và Liên Chiến +15% sát thương gây ra. ID/công thức Liên Chiến chưa được nguồn xác nhận.';
 if(lien.length!==lienApplied.length)event.description+=' Liên Chiến không được áp dụng cho '+lien.filter(row=>!row.lianChienApplied).map(row=>row.actor).join(', ')+' do hiệu ứng cấm nhận buff.';
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
 return pending.length;
}
function mobileAppendSourceDeathHits(event,applyHit=p2Hit){
 if(!battle||battle.replay||!event?.hits?.length)return [];
 const queue=event.hits.flatMap(hit=>Array.isArray(hit.mobileSourceHits)&&hit.mobileSourceHits.length?hit.mobileSourceHits:[hit]),procs=[];
 // Resolve cascading Di Kế deaths in the same event. Each holder is marked
 // before its native P2 hits are applied, so even a lethal chain can fire once.
 for(let cursor=0;cursor<queue.length;cursor++){
  const hit=queue[cursor];
  if(!(Number(hit?.amount)>0)||hit.heal)continue;
  const side=hit.team==='e'?battle.e:hit.team==='p'?battle.p:null,unit=side?.find(row=>row.slot===hit.slot);
  if(!unit||unit.hp>0)continue;
  const effect=unit.effects?.find(row=>row.kind===MOBILE_SOURCE_DI_KE&&row.turns>0&&nat(row.stacks)>0&&!row.mobileSourceValues?.deathTriggered);
  if(!effect)continue;
  const targets=(unit.team==='e'?battle.p:battle.e).filter(target=>target.hp>0),values=effect.mobileSourceValues||{},
    stacks=Math.max(1,nat(effect.stacks)||1),perStack=Number(values.tacticMultiplierPerStack);
  if(!targets.length||!Number.isFinite(perStack)||perStack<=0)continue;
  values.deathTriggered=true;
  const hits=[];
  for(const target of targets){
   const deathHit=applyHit(unit,target,'tactic',perStack*stacks,{});
   if(deathHit){deathHit.mobileSourceDeathStack=true;deathHit.mobileSourceNoCounter=true;deathHit.mobileSourceEffectId='121';deathHit.mobileSourceStackCount=stacks;
    hits.push(deathHit);event.hits.push(deathHit);queue.push(deathHit);}
  }
  procs.push({sourceEffectId:'121',unit:unit.name,team:unit.team,slot:unit.slot,stacks,sourceDetail:effect.mobileSource?.sourceDetail||'',
   sourceMagnitude:effect.mobileSource?.valueEvidence?.sourceValue??null,tacticMultiplierPerStack:perStack,damageMultiplier:perStack*stacks,
   damage:hits.reduce((sum,row)=>sum+(Number(row.amount)||0),0),targetSlots:hits.map(row=>row.slot),
   classification:effect.mobileSource?.formulaClassification||'SIMULATED_SOURCE_DETAIL_AS_TACTIC_ATTACK_PERCENT_PER_STACK',
   unresolvedMechanics:effect.mobileSource?.unresolvedMechanics||['SOURCE_DI_KE_DETAIL_UNIT_NOT_PUBLISHED','SOURCE_DI_KE_CRITICAL_RULE_NOT_PUBLISHED','SOURCE_DI_KE_STACK_CAP_NOT_PUBLISHED']});
 }
 if(!procs.length)return [];
 event.mobileSourceDeathProcs=[...(event.mobileSourceDeathProcs||[]),...procs];
 event.description+=' · Di Kế bùng nổ: '+procs.map(row=>row.unit+' ×'+row.stacks+' tầng, '+row.damage+' sát thương chiến thuật').join(' · ')+'.';
 event.description+=' SIMULATED: diễn giải chi tiết nguồn thành phần trăm Mưu Công mỗi tầng; đơn vị gốc chưa công bố.';
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
 return procs;
}
p2Heal=function(attacker,target,mult){
 if(mobileBookHas(target,MOBILE_SOURCE_NO_HEAL))return {team:target.team,slot:target.slot,amount:0,number:'+0',heal:true,kind:'heal'};
 if((attacker?.team==='e'&&battle?.nlContentC&&attacker.nlCDescriptor?.sourceNoHealing)||(attacker?.team==='p'&&attacker.nlMobileSourceSkillAction&&mobileHeroSkill(attacker.id)?.sourceNoHealing))
   return {team:target.team,slot:target.slot,amount:0,number:'+0',heal:true,kind:'heal'};
 const received=mobileSourceHealingMultiplier(target);
 const before=target.hp,vital=mobileBookHas(attacker,MOBILE_BOOK_VITAL)?1.4:1;
 const hit=nlContentCBaseHeal(attacker,target,mult*received*vital*clamp(1+wikiValue(attacker,'d02DirectHeal'),0,3));
 if(mobileBookBroken(target)&&target.hp-before>1){target.hp=before+1;hit.amount=1;hit.number='+1';}
 const huyetCuc=(target.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_HEAL_REACTIVE_STATUS&&effect.turns>0&&
   String(effect.mobileSource?.sourceEffectId||'')==='105');
 if(hit.amount>0&&huyetCuc&&attacker&&battle&&!battle.replay){
   const configured=Number(huyetCuc.mobileSourceValues?.healerMagicAttackMultiplier),sourceMultiplier=Number.isFinite(configured)?configured:.24,
     damageHit=mobileSingleHit(attacker,target,'magic',sourceMultiplier,{});
   if(damageHit){
     const unresolvedMechanics=huyetCuc.mobileSource?.unresolvedMechanics||['SOURCE_HUYET_CUC_DAMAGE_MAGNITUDE_UNIT_UNPUBLISHED',
       'SOURCE_HUYET_CUC_STACKING_RULE_UNPUBLISHED','SOURCE_HUYET_CUC_COUNTER_RESPONSE_NOT_PUBLISHED'];
     damageHit.mobileSourceHuyetCuc=true;damageHit.mobileSourceEffectId='105';damageHit.mobileSourceNoCounter=true;
     damageHit.mobileSourceHuyetCucMultiplier=sourceMultiplier;
     damageHit.mobileSourceFormulaClassification=huyetCuc.mobileSource?.formulaClassification||'SIMULATED_SOURCE_DETAIL_AS_PERCENT_OF_HEALER_MAGIC_ATTACK';
     damageHit.mobileSourceUnresolvedMechanics=unresolvedMechanics;
     hit.mobileSourceHuyetCucReaction={sourceEffectId:'105',damage:damageHit.amount,sourceMultiplier,
       classification:damageHit.mobileSourceFormulaClassification,unresolvedMechanics};
     if(Array.isArray(battle.nlContentCPendingHuyetCucHits))battle.nlContentCPendingHuyetCucHits.push({healHit:hit,damageHit,
       healer:attacker.name||'người trị liệu',target:target.name||'mục tiêu',sourceMultiplier,
       classification:damageHit.mobileSourceFormulaClassification,unresolvedMechanics});
   }
 }
 return hit;
};
// Preserve the source Cổ Vũ support action on the native P2 turn/event path.
// The temporary drum role is an adapter only; the original troop identity returns
// before the stored snapshot is finalized, and no damage resolver is added.
const nlContentCNativePerform=p2Perform;
function mobileTransferMorale(actor,target,requested,cap=Infinity){
 if(!actor||!target||actor===target||actor.hp<=0||target.hp<=0||actor.team===target.team)return {lost:0,gained:0};
 const before=Number(target.morale)||0,old=Number(actor.morale)||0;
 p2Morale(target,-Math.max(0,Math.min(before,Math.floor(requested)||0)));
 const lost=Math.max(0,before-(Number(target.morale)||0));
 p2Morale(actor,Math.min(lost,Math.max(0,cap)));
 return {lost,gained:Math.max(0,(Number(actor.morale)||0)-old)};
}
function mobileSourceApplicationTargets(actor,event,app,descriptor){
 const same=event.actorTeam==='e'?battle.e:battle.p,opposite=event.actorTeam==='e'?battle.p:battle.e;
 if(app.scope==='self')return [actor];
 if(app.scope==='primary-survivors')return mobileSourcePrimaryHitUnits(actor,event).filter(u=>u.hp>0);
 if(app.scope==='self-on-primary-survival'){const hit=mobileSourcePrimaryHitUnits(actor,event);return hit.length&&hit.every(u=>u.hp>0)?[actor]:[];}
 if(app.scope==='lowest-troops-and-highest-morale-allies'){const living=same.filter(u=>u.hp>0);return [...new Set([living.slice().sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0],living.slice().sort((a,b)=>b.morale-a.morale||a.slot-b.slot)[0]].filter(Boolean))];}
 if(app.scope==='other-allies')return same.filter(unit=>unit!==actor&&unit.hp>0);
 if(app.scope==='allies-except-self-and-highest'){const living=same.filter(u=>u!==actor&&u.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot);return living.slice(1);}
 if(app.scope==='self-and-lowest-other-ally'){const living=same.filter(u=>u!==actor&&u.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot);return [actor,...living.slice(0,1)];}
 if(app.scope==='lowest-other-ally')return same.filter(u=>u!==actor&&u.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot).slice(0,1);
 if(app.scope==='random-supply-ally'){const pool=same.filter(u=>u!==actor&&u.hp>0);return pool.length?[pool[Math.floor(p2Random()*pool.length)]]:[];}
 if(app.scope==='allies')return same.filter(unit=>unit.hp>0);
 if(app.scope==='highest-ally'){
   const living=same.filter(unit=>unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot);
   return living.length?[living[0]]:[];
 }
 if(app.scope==='self-and-highest-ally'){
   const living=same.filter(unit=>unit!==actor&&unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot);
   return [actor,...(living.length?[living[0]]:[])];
 }
 if(app.scope==='lowest-ally'){
   const living=same.filter(unit=>unit.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot);
   return living.length?[living[0]]:[];
 }
 if(app.scope==='highest-enemy'){
   const living=opposite.filter(unit=>unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot);
   return living.length?[living[0]]:[];
 }
 if(app.scope==='least-enemy'){
   const living=opposite.filter(unit=>unit.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot);
   return living.length?[living[0]]:[];
 }
 if(app.scope==='least-troops-enemy'){
   const living=opposite.filter(unit=>unit.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot);
   return living.length?[living[0]]:[];
 }
 if(app.scope==='random-enemies'||app.scope==='highest-troops-and-random'){
   const living=opposite.filter(unit=>unit.hp>0).sort((a,b)=>a.slot-b.slot);
   let picked=[];
   if(app.scope==='highest-troops-and-random'&&living.length){
     const ranked=[...living].sort((a,b)=>b.hp-a.hp||a.slot-b.slot);picked.push(ranked.shift());
     if(ranked.length){const index=Math.floor(p2Random()*ranked.length);picked.push(ranked.splice(index,1)[0]);}
   }else{
     const pool=[...living],count=Math.max(1,Math.min(pool.length,nat(app.targetCount)||1));
     for(let i=0;i<count;i++)picked.push(pool.splice(Math.floor(p2Random()*pool.length),1)[0]);
   }
   return picked.filter(Boolean);
 }
 if(app.scope==='enemies')return opposite.filter(unit=>unit.hp>0);
 if(app.mechanic==='instant-morale-steal')return (event.hits||[]).filter(hit=>hit.team!==actor.team&&!hit.heal&&!hit.mobileSourceReflected).map(hit=>opposite.find(unit=>unit.slot===hit.slot&&unit.hp>0)).filter(Boolean);
 if(app.scope==='targets'&&descriptor.sourceNoHealing){const target=opposite.find(unit=>unit.hp>0);return target?[target]:[];}
 if(String(app.mechanic||'').startsWith('instant-dispel'))return (event.hits||[]).filter(hit=>hit.team!==actor.team&&!hit.heal&&!hit.mobileSourceReflected).map(hit=>opposite.find(unit=>unit.slot===hit.slot&&unit.hp>0)).filter(Boolean);
 return (event.hits||[]).map(hit=>(hit.team==='e'?battle.e:battle.p).find(unit=>unit.slot===hit.slot)).filter(unit=>unit&&unit.hp>0);
}
function mobileSourceHitAttempts(event,target){
 if(!event||!target||!Array.isArray(event.hits))return 0;
 const hits=event.hits.flatMap(hit=>Array.isArray(hit.mobileSourceHits)?hit.mobileSourceHits:[hit]);
 const matched=hits.filter(hit=>hit?.team===target.team&&hit?.slot===target.slot&&!hit.heal&&!hit.mobileSourceReflected&&!hit.mobileSourceRedirect&&!hit.mobileSourceDeathStack&&!hit.mobileSourceElitePreAction&&!hit.mobileSourceEliteFollowup&&!hit.mobileSourceHeroPassive&&!hit.mobilePeriodic&&Number(hit.amount)>0);
 if(!matched.length)return 0;
 return Math.max(1,matched.reduce((sum,hit)=>sum+(!Array.isArray(hit.mobileSourceHits)&&Number.isSafeInteger(hit.mobileSourceHitCount)?
   Math.max(1,hit.mobileSourceHitCount):1),0));
}
function applyMobileSourceApplications(actor,event,descriptor){
 if(!battle||(!battle.nlContentC&&!descriptor?.nlMobileHeroSkill)||event?.actor!==actor?.name||event.mode==='stunned'||!descriptor?.sourceApplications?.length)return;
 const applied=[],checks=[],conditionalChecks=[];
 const initialSourceIds=new Map([...(battle.p||[]),...(battle.e||[])].map(u=>[u,new Set((u.effects||[]).filter(e=>e.turns>0).map(e=>String(e.mobileSource?.sourceEffectId||'')))]));
 for(const app of descriptor.sourceApplications){
  if(descriptor.sourcePreDamageApplications?.some(a=>String(a.sourceId)===String(app.sourceId)))continue; // already settled by native hit path
  if(battle.mode==='cltq'&&app.pvpDisabled)continue;
  if(app.mechanic==='pre-hit-moon-soul-break')continue; // settled once in p2Hit before damage
  for(const target of new Set(mobileSourceApplicationTargets(actor,event,app,descriptor))){
   if(Array.isArray(app.requiresAnySourceEffectIds)){
    const active=initialSourceIds.get(target)||new Set(),conditionMet=app.requiresAnySourceEffectIds.some(id=>active.has(id));
    conditionalChecks.push({targetId:target.id,sourceEffectId:app.sourceId,requiredSourceEffectIds:app.requiresAnySourceEffectIds,conditionMet,classification:'SOURCE_EXACT'});
    if(!conditionMet)continue;
   }
   if(app.requiresSourceEffectId){
    const sourceEffectId=String(app.requiresSourceEffectId),conditionMet=(target.effects||[]).some(effect=>effect.turns>0&&
      String(effect.mobileSource?.sourceEffectId||effect.sourceEffectId||'')===sourceEffectId);
    conditionalChecks.push({targetId:target.id,sourceEffectId:app.sourceId,requiredSourceEffectId:sourceEffectId,
      condition:app.conditionClassification||'SOURCE_EXACT_TARGET_HAS_STATUS',conditionMet,classification:'SOURCE_EXACT'});
    if(!conditionMet)continue;
   }
   if(app.condition==='TARGET_SURVIVES'&&target.hp<=0)continue;
  const tanVo=(app.sourceId==='2'&&app.kind===MOBILE_CONTROL_STATUS)?(target.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_TAN_VO&&effect.turns>0&&
    String(effect.mobileSource?.sourceEffectId)==='92'):null;
  const tanVoTroopRatio=tanVo&&Number(target.maxHp)>0?clamp((Number(target.hp)||0)/Number(target.maxHp),0,1):1,
    tanVoChanceBonus=tanVo?clamp(Number(tanVo.mobileSourceValues?.controlChanceBonusAtZeroTroops)||0,0,.5)*(1-tanVoTroopRatio):0;
   const attempts=app.trigger==='EACH_HIT_TO_TARGET'?mobileSourceHitAttempts(event,target):1;
   for(let hitIndex=0;hitIndex<attempts;hitIndex++){
    const baseApplicationChance=battle.mode==='cltq'&&Number.isFinite(app.pvpChance)?app.pvpChance:app.chance,
      applicationChance=clamp((app.values?.d02SleepChance?clamp(Number(app.values.d02SleepChance)*(.5+.5*target.hp/Math.max(1,target.maxHp)),0,1):Number(baseApplicationChance))+tanVoChanceBonus,0,1),
      roll=applicationChance<1?p2Random():null,passed=roll===null||roll<applicationChance;
    const pvpCap=battle.mode==='cltq'&&Number.isSafeInteger(app.pvpMax)?app.pvpMax:null;
    const maxTroopsBefore=app.sourceId==='122'?{maximum:Number(target.maxHp)||0,current:Number(target.hp)||0}:null;
    let commandAccepted=false;
    if(passed&&app.mechanic==='instant-cleanse-morale-team'){const removed=mobileBookCleanse(target,Infinity),before=target.morale;p2Morale(target,app.values.cleanseMorale);commandAccepted=removed>0||target.morale>before;}
    if(passed&&app.mechanic==='instant-dot-detonation')commandAccepted=mobileSharedDetonate(target,app,event)>0;
    const transfer=passed&&app.mechanic==='instant-morale-steal'?mobileTransferMorale(actor,target,Number.isFinite(app.values.stealMoraleRatio)?target.morale*app.values.stealMoraleRatio:app.values.stealMoralePoints):null;
    if(transfer?.lost){event.mobileSourceMoraleTransfers||=[];event.mobileSourceMoraleTransfers.push({sourceEffectId:'39',target:target.id,...transfer});}
    const restored=passed&&app.mechanic==='instant-restore-troops'?mobileSourceRestoreFlat(target,Math.floor(target.maxHp*clamp(Number(app.values.restoreMaxTroopsRatio)||0,0,1))):0;
    if(restored>0){event.hits.push({team:target.team,slot:target.slot,amount:restored,number:'+'+restored,kind:'heal',heal:true,mobileSourceEffectId:'40'});}
    const accepted=passed&&(['instant-cleanse-morale-team','instant-dot-detonation'].includes(app.mechanic)?commandAccepted:app.mechanic==='instant-morale-steal'?transfer.lost>0:app.mechanic==='instant-restore-troops'?restored>0:app.mechanic==='instant-cleanse'?mobileBookCleanse(target,pvpCap??Infinity)>0:
      app.mechanic==='instant-dispel'?mobileBookDispel(target,1)>0:
      app.mechanic==='instant-dispel-all'?mobileBookDispel(target,pvpCap??Infinity)>0:
      app.mechanic==='instant-cleanse-limited'?mobileBookCleanse(target,app.values.count)>0:
      app.mechanic==='instant-dispel-limited'?mobileBookDispel(target,app.values.count)>0:applyMobileSourceStatus(target,app,actor));
    if(accepted&&maxTroopsBefore){
      const status=target.effects?.find(effect=>effect.kind===MOBILE_SOURCE_MAX_TROOPS_REDUCTION&&String(effect.mobileSource?.sourceEffectId)==='122');
      if(status){event.mobileSourceMaxTroopReductions||=[];event.mobileSourceMaxTroopReductions.push({target:target.name,slot:target.slot,
        previousMaximum:maxTroopsBefore.maximum,currentMaximum:Number(target.maxHp)||0,currentTroopsBefore:maxTroopsBefore.current,
        currentTroopsAfter:Number(target.hp)||0,maximumLoss:Math.max(0,maxTroopsBefore.maximum-(Number(target.maxHp)||0)),
        currentLoss:Math.max(0,maxTroopsBefore.current-(Number(target.hp)||0)),stacks:status.stacks,
        percentPerLayer:status.mobileSourceValues?.maximumTroopReductionPerStack,cap:status.mobileSourceValues?.simulatedMaximumTroopReductionCap,
        classification:status.mobileSource?.formulaClassification,unresolvedMechanics:status.mobileSource?.unresolvedMechanics||[]});}
    }
    if(accepted&&app.sourceId==='34'){
      const transmission=target.effects?.find(effect=>effect.kind===MOBILE_SOURCE_POISON_TRANSMISSION);
      if(transmission)transmission.mobileSourceAppliedEventIndex=battle.events.indexOf(event);
    }
    if(app.trigger==='EACH_HIT_TO_TARGET'||app.sourceId==='85'||tanVo)checks.push({targetId:target.id,sourceEffectId:app.sourceId,trigger:app.trigger||'ONCE_PER_TARGET',
      hitIndex:hitIndex+1,attempts,chance:applicationChance,roll,passed,accepted,mode:battle.mode,
      baseChance:baseApplicationChance,controlChanceBonus:tanVoChanceBonus,currentTroopRatio:tanVo?tanVoTroopRatio:null,
      classification:tanVo?'SIMULATED_TAN_VO_CONTROL_CHANCE_FROM_CURRENT_HP_PROXY':app.sourceId==='85'?app.chanceClassification:app.triggerClassification,
      pvpChanceClassification:app.pvpChanceClassification||null});
    if(accepted)applied.push({target:target.name,name:app.sourceName,turns:app.turns,hitIndex:hitIndex+1,
      attempts,trigger:app.trigger||'ONCE_PER_TARGET'});
   }
  }
 }
 if(!applied.length&&!checks.length&&!conditionalChecks.length)return;
 if(checks.length)event.mobileSourceEffectChecks=checks;
 if(conditionalChecks.length)event.mobileSourceConditionalChecks=conditionalChecks;
 const labels=[...new Set(applied.map(row=>row.name))].join(' · ');
 if(applied.length){
  const perHit=applied.some(row=>row.trigger==='EACH_HIT_TO_TARGET');
  event.description=descriptor.sourceNoHealing?
    '✦ '+actor.name+' thi triển '+actor.skill+', áp dụng '+labels+'.':
    event.description+' Hiệu ứng'+(perHit?' theo từng hit':'')+': '+labels+'.';
  if(event.mobileSourceMaxTroopReductions?.length){const reduction=event.mobileSourceMaxTroopReductions[0];
    event.description+=' SIMULATED Ma Ám: giảm tối đa binh lực '+(Number(reduction.percentPerLayer)*100).toFixed(1)+'% mỗi tầng ('+reduction.stacks+' tầng).';}
 }else if(checks.some(row=>row.trigger==='EACH_HIT_TO_TARGET')){
  const attempted=checks.filter(row=>row.trigger==='EACH_HIT_TO_TARGET').length;
  event.description+=' Hiệu ứng theo hit không kích hoạt ('+attempted+' lần kiểm tra).';
 }
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
}
// Native action ownership: reaction, periodic and elite pre/follow-up damage
// cannot satisfy a source skill's on-kill / on-survival condition.
function mobileSourcePrimaryHitUnits(actor,event){
 const opposing=actor.team==='p'?'e':'p';
 return [...new Set((event?.hits||[]).filter(hit=>hit.team===opposing&&!hit.heal&&!hit.mobileSourceReflected&&!hit.mobileSourceRedirect&&!hit.mobileSourceElitePreAction&&!hit.mobileSourceEliteFollowup&&!hit.mobilePeriodic&&!hit.mobileSourceHeroPassive&&Number(hit.amount)>0)
  .map(hit=>battle[opposing].find(unit=>unit.slot===hit.slot)).filter(Boolean))];
}
function applyMobileSourceConditionalMorale(actor,event,descriptor){
 const branch=descriptor?.sourceConditionalMorale;
 if(!battle||(!battle.nlContentC&&!descriptor?.nlMobileHeroSkill)||event?.actor!==actor?.name||event.mode==='stunned'||!branch)return;
 const hitUnits=mobileSourcePrimaryHitUnits(actor,event);
 if(!hitUnits.length)return;
 const killed=hitUnits.some(unit=>unit.hp<=0),moraleBefore=actor.morale,requested=killed?branch.onKill:branch.onSurvival;
 if(!killed&&branch.onSurvivalStatus){
   for(const target of hitUnits.filter(unit=>unit.hp>0))applyMobileSourceStatus(target,branch.onSurvivalStatus);
 }
 if(descriptor.sourceMoraleEffects?.some(effect=>effect.scope==='self'))return;
 if(Number.isFinite(branch.onAction))p2Morale(actor,branch.onAction);
 p2Morale(actor,requested);
 const gained=actor.morale-moraleBefore;
 event.description+=' '+(killed?'Diệt mục tiêu':'Mục tiêu sống sót')+', sĩ khí '+(gained>=0?'+':'')+gained+'.';
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
}
function applyMobileSourceMoraleEffects(actor,event,descriptor,applyMorale=p2Morale){
 if(!battle||(!battle.nlContentC&&!descriptor?.nlMobileHeroSkill)||battle.replay||event?.actor!==actor?.name||event.mode==='stunned'||!descriptor?.sourceMoraleEffects?.length)return;
 const same=actor.team==='e'?battle.e:battle.p,opposite=actor.team==='e'?battle.p:battle.e;
 const hitUnits=mobileSourcePrimaryHitUnits(actor,event);
 const killed=hitUnits.some(unit=>unit.hp<=0),rows=[];
 for(const effect of descriptor.sourceMoraleEffects){
  if(effect.condition==='TARGET_KILLED'&&!killed)continue;
  if(effect.condition==='TARGET_SURVIVES'&&(!hitUnits.length||killed))continue;
  let targets=[];
  if(effect.scope==='self')targets=[actor];
  else if(effect.scope==='allies')targets=same.filter(unit=>unit.hp>0);
  else if(effect.scope==='other-allies')targets=same.filter(unit=>unit!==actor&&unit.hp>0);
  else if(effect.scope==='enemies')targets=opposite.filter(unit=>unit.hp>0);
  else if(effect.scope==='highest-morale-enemy')targets=[...opposite].filter(unit=>unit.hp>0).sort((a,b)=>b.morale-a.morale||a.slot-b.slot).slice(0,1);
  else if(effect.scope==='targets')targets=hitUnits.filter(unit=>unit.hp>0);
  for(const target of new Set(targets)){
   const before=Number(target.morale)||0,requestedDelta=effect.mode==='DRAIN_CURRENT_MORALE'?-before:effect.delta;applyMorale(target,requestedDelta);const after=Number(target.morale)||0;
   rows.push({scope:effect.scope,targetId:target.id,target:target.name,requestedDelta,appliedDelta:after-before,
    sourceAmount:effect.amount,condition:effect.condition,variable:effect.variable||null,
    simulatedVariableAmount:effect.simulatedVariableAmount||0,variableClassification:effect.variableClassification||null,
    classification:effect.classification});
  }
 }
 if(!rows.length)return;
 event.mobileSourceMoraleChanges=rows;
 const variableRows=rows.filter(row=>row.simulatedVariableAmount>0),variableNote=variableRows.length?
  ' SIMULATED {X}: '+variableRows.map(row=>{const delta=Math.sign(row.requestedDelta)*row.simulatedVariableAmount;return row.target+' '+(delta>=0?'+':'')+delta;}).join(' · '):'';
 event.description+=' Sĩ khí nguồn: '+rows.map(row=>row.target+' '+(row.appliedDelta>=0?'+':'')+row.appliedDelta).join(' · ')+'.'+variableNote+(variableNote?'.':'');
 event.state=p2Snapshot();battle.log=event.description;
 const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
}
function applyMobileSourcePostDamageHeal(actor,event,d){
 const plan=d?.sourcePostDamageHeal;
 if(!battle||battle.replay||battle.mode==='cltq'||!actor||actor.hp<=0||!plan||event?.actor!==actor.name||event.mode!=='skill'||event.mobileSourcePostDamageHeal)return false;
 const same=actor.team==='e'?battle.e:battle.p,receipts=[];
 const waves=plan.maxCount>plan.count?plan.count+Math.floor(p2Random()*(plan.maxCount-plan.count+1)):plan.count;
 for(let wave=0;wave<waves&&actor.hp>0;wave++){
   const living=same.filter(u=>u.hp>0),front=living.length?Math.min(...living.map(p2FrontDistance)):0,targets=plan.targetMode==='SELF'?[actor]:plan.targetMode==='LOWEST_TROOPS_ALLY'?living.sort((a,b)=>a.hp-b.hp||a.slot-b.slot).slice(0,1):plan.targetMode==='FRONT_ALLIES'?living.filter(u=>p2FrontDistance(u)===front):living;
   for(const target of targets){
     if(actor.hp<=0)break;
     const lane=plan.kind==='tactic'?'catk':plan.kind==='physical'?'atk':'matk',base=Math.max(1,(Number(actor.matk)||0)*.85+45),factor=((Number(actor[lane])||0)*.85+45)/base;
     const hit=p2Heal(actor,target,plan.mult*factor);
     if(hit){event.hits.push({...hit,mobileSourcePostDamageHeal:true,mobileSourceHealWave:wave+1});receipts.push({targetId:target.id,wave:wave+1,amount:hit.amount});}
   }
 }
 event.mobileSourcePostDamageHeal={...plan,receipts};
 event.description+=' · '+(plan.targetMode==='FRONT_ALLIES'?'Trị liệu thêm hàng trước':'Trị liệu sau sát thương')+': '+receipts.reduce((sum,row)=>sum+(Number(row.amount)||0),0)+' quân.';
 event.state=p2Snapshot();battle.log=event.description;
 return true;
}
function applyMobileSourceSelfDamage(actor,event,d){
 const recoil=d?.sourceSelfDamage;
 if(!battle||battle.replay||battle.mode==='cltq'||!actor||actor.hp<=0||event?.actor!==actor.name||event.mode!=='skill'||!recoil||event.mobileSourceSelfDamage)return false;
 const hit=mobileSingleHit(actor,actor,recoil.kind,recoil.mult,{mobileSourceNoStatusTriggers:true});
 if(!hit)return false;
 (event.hits||(event.hits=[])).push({...hit,mobileSourceSelfDamage:true,mobileSourceNoCounter:true});
 event.mobileSourceSelfDamage={...recoil,amount:hit.amount};
 event.description+=' · Tự chịu '+hit.amount+' sát thương.';
 event.state=p2Snapshot();battle.log=event.description;
 return true;
}
function applyMobileSourceCrossTeamDamage(actor,event,descriptor,applyHit=p2Hit){
 if(!battle||battle.replay||(!battle.nlContentC&&!descriptor?.nlMobileHeroSkill)||event?.actor!==actor?.name||event.mode==='stunned'||descriptor?.sourceTargetMode!=='ALL_UNITS_EXCEPT_SELF'||!descriptor?.sourceSkillClassification?.startsWith('SOURCE_DAMAGE_'))return 0;
 const same=actor.team==='e'?battle.e:battle.p,alreadyHit=new Set((event.hits||[]).filter(hit=>hit.team===actor.team).map(hit=>hit.slot));
 const targets=same.filter(unit=>unit!==actor&&unit.hp>0&&!alreadyHit.has(unit.slot));if(!targets.length)return 0;
 const hadSkill=Object.hasOwn(actor,'nlMobileSourceSkillAction'),priorSkill=actor.nlMobileSourceSkillAction,
  hadPattern=Object.hasOwn(actor,'nlMobileActionPattern'),priorPattern=actor.nlMobileActionPattern;
 actor.nlMobileSourceSkillAction=true;actor.nlMobileActionPattern=descriptor.pattern;
 const hits=[];
 try{for(const target of targets){const hit=applyHit(actor,target,descriptor.kind,descriptor.mult);if(hit)hits.push({...hit,mobileSourceCrossTeam:true,mobileSourceTargetMode:'ALL_UNITS_EXCEPT_SELF'});}}
 finally{if(hadSkill)actor.nlMobileSourceSkillAction=priorSkill;else delete actor.nlMobileSourceSkillAction;if(hadPattern)actor.nlMobileActionPattern=priorPattern;else delete actor.nlMobileActionPattern;}
 if(!hits.length)return 0;
 event.hits.push(...hits);event.mobileSourceCrossTeamTargets=hits.map(hit=>({team:hit.team,slot:hit.slot,amount:hit.amount}));
 event.description+=' · Ảnh hưởng toàn chiến trường: '+hits.map(hit=>hit.unit||same.find(unit=>unit.slot===hit.slot)?.name||'đồng minh').join(', ');
 event.state=p2Snapshot();battle.log=event.description;const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
 return hits.length;
}
// D03 reactive passives: explicit source triggers, no new attack engine.
function mobileHeroThreshold(passive){
 const f=mobileTextKey(passive?.desc||''),m=f.match(/^(?:khi|neu)\s+(?:ban than\s+)?(binh luc|sinh luc|si khi)(?:\s+cua ban than)?\s+(thap hon|duoi|cao hon|vuot qua|dat|lon hon hoac bang)\s*(\d+(?:[.,]\d+)?)\s*(%?)/);
 if(!m)return null;
 const value=Number(m[3].replace(',','.')),morale=m[1]==='si khi';
 if(!Number.isFinite(value)||(!morale&&!m[4])||(morale&&m[4])||value<0||value>(morale?200:100))return null;
 return {field:morale?'morale':'hp',value:morale?value:value/100,op:/thap hon|duoi/.test(m[2])?'lt':/cao hon|vuot qua/.test(m[2])?'gt':'gte'};
}
function mobileHeroReactivePhase(passive){
 const f=mobileTextKey(passive?.desc||'');
 if(mobileHeroThreshold(passive))return 'threshold';
 if(/^(?:khi|sau khi|moi lan)\s+(?:ban than\s+)?(?:bi tan cong|bi danh trung)/.test(f))return 'attacked';
 if(/^(?:khi|sau khi|moi lan)\s+(?:ban than\s+)?(?:nhan sat thuong|bi sat thuong|chiu sat thuong)/.test(f))return 'damaged';
 if(/^(?:khi|sau khi|moi lan)\s+(?:ban than\s+)?phan kich/.test(f))return 'counter';
 if(/^(?:khi|sau khi|moi lan)\s+(?:mot\s+)?(?:dong doi|tuong phe ta)\s+(?:tu tran|bi ha guc)/.test(f))return 'ally-death';
 if(/^(?:khi|sau khi)\s+ban than\s+(?:tu tran|bi ha guc)/.test(f))return 'self-death';
 if(/^(?:khi|sau khi|moi lan)\s+(?:ban than\s+)?(?:ha guc|tieu diet)\s+(?:dich|ke dich|muc tieu)/.test(f))return 'kill';
 return null;
}
function mobileHeroThresholdCrosses(rule,before,unit){
 if(!rule||!before||!unit||unit.hp<=0)return false;
 const old=rule.field==='hp'?before.hp/Math.max(1,before.maxHp):before.morale,
 now=rule.field==='hp'?unit.hp/Math.max(1,unit.maxHp):unit.morale;
 if(!Number.isFinite(old)||!Number.isFinite(now))return false;
 const meets=v=>rule.op==='lt'?v<rule.value:rule.op==='gt'?v>rule.value:v>=rule.value;
 return !meets(old)&&meets(now);
}
function mobileHeroPassiveWindow(f,turn){
 const range=f.match(/(?:luot danh thu|tu luot)\s*(\d+)\s*[-–—]\s*(\d+)/),first=f.match(/(\d+)\s+luot dau/),from=f.match(/tu luot\s*(\d+)\s*tro di/),only=f.match(/^luot thu\s*(\d+)\s*[,.:]/);
 if(range&&(turn<Number(range[1])||turn>Number(range[2])))return false;
 if(first&&turn>Number(first[1]))return false;
 if(from&&turn<Number(from[1]))return false;
 return !only||turn===Number(only[1]);
}
function mobileHeroPassiveStackCount(f,old){
 const cap=Number(f.match(/toi da(?: cong don)?\s*(\d+)\s*tang/)?.[1]);
 if(!/cong don|tich luy/.test(f))return 1;
 const limit=Number.isInteger(cap)&&cap>=1?Math.min(99,cap):/co the cong don/.test(f)?31:1;
 return Math.min(limit,Math.max(0,nat(old))+1);
}
// D03: shared lifecycle dispatcher.
function mobileHeroPassivePhase(passive){
 const f=mobileTextKey(passive?.desc||'');
 if(!f||mobileSupplyPassiveKind(passive))return null;
 const reactive=mobileHeroReactivePhase(passive);if(reactive)return reactive;
 if(/khi (?:bi (?:tan cong|sat thuong|danh trung)|nhan sat thuong|doi phuong|dong doi (?:tu tran|bi)|ban than tu tran)|sau khi (?:bi tan cong|nhan sat thuong)|moi lan (?:bi|nhan) sat thuong/.test(f))return null;
 if(/khai chien|bat dau tran|^dau tran/.test(f)&&!/moi luot|\d+\s+luot dau/.test(f))return 'opening';
 if(/^toan phe ta tang\s+\d+(?:[.,]\d+)?\s*%\s*tan cong,\s*duy tri\s*\d+\s*luot/.test(f))return 'opening';
 if(/truoc khi hanh dong|truoc moi hanh dong|khi bat dau (?:moi )?luot|khi ban than bat dau luot/.test(f))return 'before';
 if(/(?:khi|sau khi) (?:ban than )?(?:thi trien|dung|phat dong|su dung) (?:ky nang|chien phap)/.test(f))return 'skill';
 if(/(?:khi|sau khi) (?:ban than )?(?:danh thuong|tan cong thuong)/.test(f))return 'normal';
 if(/moi luot|sau khi hanh dong|khi tan cong|\d+\s+luot dau tran/.test(f))return 'after';
 if(/(?:vat|phap|muu) (?:cong|phong) cua ban than tang|ban than (?:duoc )?giam sat thuong/.test(f)&&!/khi |neu /.test(f))return 'opening';
 return null;
}
// Only documented per-turn clauses that can be parsed without guessing.
function mobilePassivePlan(passive){
 const text=mobileTextKey(passive?.desc),plan={name:passive?.name,limit:0,allyMorale:0,selfMorale:0,enemyMorale:0,dispel:0,line:false};
 const limit=text.match(/(\d+) luot dau tran/);if(limit)plan.limit=Number(limit[1]);
 if(mobileHeroPassivePhase(passive)!=='after'||!/moi luot/.test(text)||/neu |xac suat|co hoi|tu luot|\d+\s*%\s*khien/.test(text))return null;
 const ally=text.match(/tang cho cac tuong khac phe ta (\d+) si khi/),self=text.match(/ban than tang (\d+) si khi/),enemy=text.match(/khien dich giam (\d+) si khi/),dispel=text.match(/giai tru (\d+) (?:trang thai|hieu qua) co loi cua (?:muc tieu|dich tren duong thang)/);
 if(ally)plan.allyMorale=Number(ally[1]);if(self)plan.selfMorale=Number(self[1]);if(enemy)plan.enemyMorale=Number(enemy[1]);if(dispel)plan.dispel=Number(dispel[1]);
 plan.line=/dich tren duong thang/.test(text);
 return plan.allyMorale||plan.selfMorale||plan.enemyMorale||plan.dispel?plan:null;
}
function mobileBookCleanse(u,max){
 let n=0;u.effects=(u.effects||[]).filter(e=>{const spec=NL_GAME_DATA.statusEffects.effects[e.kind],policy=e.mobileSource?.dispelPolicy||spec?.dispelPolicy;if(e.turns>0&&n<max&&spec?.polarity==='harmful'&&policy==='removable'){n++;return false;}return true;});return n;
}
function mobileBookCleanseRandom(u,max){
 if(!u||!Array.isArray(u.effects)||max<=0)return 0;
 const eligible=u.effects.filter(e=>{const spec=NL_GAME_DATA.statusEffects.effects[e.kind],policy=e.mobileSource?.dispelPolicy||spec?.dispelPolicy;return e.turns>0&&spec?.polarity==='harmful'&&policy==='removable';});
 const count=Math.min(eligible.length,Math.max(0,Math.floor(max))),removed=new Set();
 for(let i=0;i<count;i++)removed.add(eligible.splice(Math.floor(p2Random()*eligible.length),1)[0]);
 if(removed.size)u.effects=u.effects.filter(e=>!removed.has(e));
 return removed.size;
}
function mobileBookRestore(u,ratio){if(!u||u.hp<=0||!Number.isFinite(ratio)||ratio<=0||mobileBookHas(u,MOBILE_SOURCE_NO_HEAL))return 0;const old=u.hp,received=(u.effects||[]).filter(effect=>effect.turns>0).reduce((factor,effect)=>{const value=effect.mobileSourceValues?.incomingHealingMultiplier;return Number.isFinite(value)?factor*Math.max(0,value):factor;},1),amount=Math.max(0,Math.round(u.maxHp*ratio*received));u.hp=Math.min(u.maxHp,u.hp+(mobileBookBroken(u)?Math.min(1,amount):amount));return u.hp-old;}
function mobileBookDispel(u,max){let n=0;u.effects=(u.effects||[]).filter(e=>{const spec=NL_GAME_DATA.statusEffects.effects[e.kind],policy=e.mobileSource?.dispelPolicy||spec?.dispelPolicy;if(e.turns>0&&n<max&&spec?.polarity==='beneficial'&&policy==='removable'){n++;return false;}return true;});return n;}
function mobileBookAction(actor,event){
 const b=actor?.nlMobileTraining?.book;if(!b||!battle||battle.replay||battle.mode==='cltq'||actor.hp<=0||event?.actor!==actor.name||event.mode==='stunned')return false;
 actor.nlMobileBookTurns=nat(actor.nlMobileBookTurns)+1;
 if(![3,6].includes(actor.nlMobileBookTurns))return false;
 const desc=mobileTextKey(b.desc),enemies=battle.e.filter(x=>x.hp>0),allies=battle.p.filter(x=>x.hp>0);
 let changed=false;
 const g=b.grade,turns=actor.nlMobileBookTurns===6?2:1,apply=(u,kind,n,values={})=>applyMobileSourceStatus(u,{kind,turns:n,values,sourceName:b.name,sourceDescription:b.desc});
 if(b.id==='1'&&enemies.length){
  const target=enemies.slice().sort((a,b)=>b.morale-a.morale||a.slot-b.slot)[0],n=desc.match(/giam (\d+) si khi/);
  if(/giam toan bo si khi/.test(desc)){p2Morale(target,-target.morale);changed=true;}
  else if(n){p2Morale(target,-Number(n[1]));changed=true;}
  if(g>=2&&mobileBookHas(target,MOBILE_BOOK_MOON))changed=apply(target,MOBILE_CONTROL_STATUS,g===2?1:2)||changed;
  const extra=desc.match(/giam them (\d+) si khi/);if(extra)for(const e of enemies)p2Morale(e,-Number(extra[1]));
 }else if(b.id==='2'&&allies.length){
  const targets=allies.slice().sort((a,b)=>a.hp-b.hp||a.slot-b.slot),u=targets[0],g=b.grade;
  const removed=mobileBookCleanse(u,g>=3?Infinity:g),healed=mobileBookRestore(u,[.5,.7,1,1,1][g-1]);
  changed=removed>0||healed>0;if(g>=4&&targets[1])changed=mobileBookRestore(targets[1],g===4?.2:.4)>0||changed;
 }else if(b.id==='3'&&allies.length){
  // Võ Hầu Kỳ Thư: exact rank odds and layers from Mobile source; duration uses P2 round-end semantics.
  const g=b.grade,layer=g===5?2:g===4?1+(p2Random()<.5?1:0):p2Random()<[.5,.75,1][g-1]?1:0;
  if(layer)for(const u of allies){
   const old=u.effects?.find(e=>e.kind===MOBILE_BOOK_SHIELD_STATUS&&e.turns>0);
   // Additive layers and a refreshed two-round duration are project adapter choices.
   const total=Math.min(99,layer+(old?Math.max(1,nat(old.mobileSourceValues?.shieldLayers)):0));
   changed=applyMobileSourceStatus(u,{kind:MOBILE_BOOK_SHIELD_STATUS,turns:2,values:{shieldLayers:total},sourceName:b.name,sourceDescription:b.desc})||changed;
  }
 }else if(b.id==='4'&&allies.length){const n=desc.match(/hoi (\d+) si khi/);if(n){const target=allies.slice().sort((a,b)=>a.morale-b.morale||a.slot-b.slot)[0];p2Morale(target,Number(n[1]));changed=true;if(g>=2)apply(target,MOBILE_BOOK_MOON,g===2?1:2);const extra=desc.match(/hoi them cho toan phe ta (\d+) si khi/);if(extra)for(const u of allies)p2Morale(u,Number(extra[1]));}}
 else if(b.id==='5'){const power=[.4,.6,.6,.8,1][b.grade-1],turns=b.grade<=2?1:2;for(const u of allies)changed=applyMobileSourceStatus(u,{kind:MOBILE_ATTACK_UP_STATUS,turns,values:{outgoingDamageMultiplier:1+power},sourceName:b.name,sourceDescription:b.desc})||changed;}
 else if(b.id==='9'){const def=[.6,.6,.7,.7,.8][b.grade-1];for(const u of allies)changed=applyMobileSourceStatus(u,{kind:MOBILE_BOOK_GUARD_STATUS,turns:3,values:{outgoingDamageMultiplier:.4,incomingPhysicalDefenseMultiplier:1+def,incomingTacticDefenseMultiplier:1+def,incomingMagicDefenseMultiplier:1+def},sourceName:b.name,sourceDescription:b.desc})||changed;
  for(const u of allies){if(g>=2)changed=apply(u,MOBILE_BOOK_VITAL,3)||changed;if(g>=4)changed=apply(u,MOBILE_BOOK_MORALE_GUARD,3)||changed;}}
 else if(b.id==='6'){const immunity=g===5||(g===4&&p2Random()<.5);for(const u of allies){const removed=mobileBookCleanse(u,g===1?1:2);if(removed){p2Morale(u,removed*(g<=2?10:20));changed=true;}if(immunity)changed=apply(u,MOBILE_BOOK_IMMUNE,1)||changed;}}
 else if(b.id==='7'){const chance=[.25,.5,.5,1,1][g-1];if(chance===1||p2Random()<chance)for(const u of enemies)changed=apply(u,g>=3?MOBILE_BOOK_BREAK2:MOBILE_BOOK_BREAK,turns)||changed;
  if(g===5)for(const u of allies)changed=apply(u,MOBILE_BOOK_SPRING,99,{layers:2})||changed;}
 else if(b.id==='8'){const n=desc.match(/giam (\d+) si khi/);if(n){for(const e of enemies){p2Morale(e,-Number(n[1]));if(g>=4&&e.morale<(g===4?10:50))apply(e,MOBILE_CONTROL_STATUS,1);}changed=!!enemies.length;}}
 else if(b.id==='10'&&enemies.length){const u=enemies.slice().sort((a,b)=>b.morale-a.morale||a.slot-b.slot)[0];if(g>=3)changed=mobileBookDispel(u,g===5?4:2)>0;const chance=[.33,.66,.66,1,1][g-1];if(chance===1||p2Random()<chance)changed=apply(u,MOBILE_BOOK_SILENCE,turns)||changed;}
 else if(b.id==='11'){// SIMULATED: 0.1 P2 attack/defense per source attribute point; no permanent growth.
  for(const u of allies)changed=apply(u,MOBILE_BOOK_ATTR,2,{attributeFlat:(100+25*(g-1))*.1})||changed;}
 if(changed){event.description+=' · '+b.name;event.state=p2Snapshot();battle.log=event.description;}
 return changed;
}
function wikiHeroPassive(actor,event,passive,skipMoraleDispel=false,phase='after'){
 const f=mobileTextKey(passive?.desc||''),trigger=mobileHeroPassivePhase(passive);
 if(!trigger)return false;
 if(phase==='after'){
   if(trigger==='normal'&&event.mode!=='normal'||trigger==='skill'&&!(event.mode==='skill'||event.mobileSourceHeroMoraleCast===true)||!['after','normal','skill'].includes(trigger))return false;
 }else if(trigger!==phase)return false;
 const turn=phase==='before'?nat(actor.nlMobilePassiveTurns)+1:phase==='opening'?1:actor.nlMobilePassiveTurns||1;
 const duration=clamp(Number(f.match(/(?:duy tri|trong)\s+(\d+)\s+luot/)?.[1])||(/(?:den khi|toi khi) ket thuc (?:tran|chien dau)|co the cong don/.test(f)?31:2),1,31);
 if(!mobileHeroPassiveWindow(f,turn))return false;
 const controlled=/neu ban than bi khong che/.test(f),hasControl=(actor.effects||[]).some(e=>e.turns>0&&[MOBILE_CONTROL_STATUS,MOBILE_SLEEP_STATUS,'mobile-source-freeze'].includes(e.kind));
 if(controlled&&!hasControl)return false;
 const requirement=f.match(/neu (?:muc tieu|ke dich|dich) (?:co|mang) \[([^\]]+)\]/);
 if(requirement){
   const opposite=wikiLiving(actor,false),picked=event.reactiveTarget||mobilePassiveTargets(opposite,event,actor.team==='p'?'e':'p').target;
   if(!picked||(picked.effects||[]).every(e=>e.turns<=0||mobileTextKey(e.mobileSource?.sourceName||MOBILE_BUFFS.records?.[String(e.mobileSource?.sourceEffectId)]?.name)!==requirement[1]))return false;
 }
 if(/(?:xac suat|ti le) \{/.test(f)||trigger!=='threshold'&&(!controlled&&!requirement&&/neu /.test(f)||/khi .* (?:thap hon|cao hon|duoi|vuot qua) \d+/.test(f)))return false;
 const probability=f.match(/(?:co\s+)?(\d+(?:[.,]\d+)?)\s*%\s*(?:xac suat|co hoi)|(?:xac suat|ti le)\s*(\d+(?:[.,]\d+)?)\s*%/);
 if(probability){const chance=clamp(Number((probability[1]||probability[2]).replace(',','.'))/100,0,1);if(chance<1&&p2Random()>=chance)return false;}
 let hash=2166136261;for(const ch of String(passive.name||'')+'|'+String(passive.desc||''))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 const key='hero-'+actor.id+'-'+hash.toString(36),allies=wikiLiving(actor),enemies=wikiLiving(actor,false);
 const hitTargets=mobilePassiveTargets(enemies,event.reactiveTarget?{hits:[{team:event.reactiveTarget.team,slot:event.reactiveTarget.slot}]}:event,actor.team==='p'?'e':'p');
 const target=/toan phe ta|toan bo dong doi|tat ca (?:tuong phe ta|dong doi)/.test(f)?allies:/cac tuong khac phe ta|cac dong doi khac/.test(f)?allies.filter(u=>u!==actor):/dong doi co (?:binh luc|sinh luc) thap nhat|tuong phe ta co (?:binh luc|sinh luc) thap nhat/.test(f)?[wikiLowest(allies)].filter(Boolean):[actor];
 const enemyTargets=/toan phe dich|toan bo dich|tat ca (?:ke )?dich/.test(f)?enemies:/dich tren duong thang/.test(f)?hitTargets.lineTargets:hitTargets.target?[hitTargets.target]:[];
 let changed=false;
 const undispellable=/khong the (?:bi )?giai tru/.test(f);
 const timed=(u,k,values)=>{
   if(!u||u.hp<=0)return false;
   const old=(u.effects||[]).find(e=>e.kind==='mobile-wiki-'+k&&e.turns>0);
   const count=mobileHeroPassiveStackCount(f,old?.mobileSourceValues?.heroPassiveLayers);
   const scaled=Object.fromEntries(Object.entries(values).map(([name,value])=>[name,value*count]));
   if(!wikiTimed(u,k,duration,{...scaled,heroPassiveLayers:count},'beneficial',undispellable))return false;
   return true;
 };
 const fields={'vat cong':'atk','phap cong':'catk','muu cong':'matk','vat phong':'def','phap phong':'tdef','muu phong':'mdef'};
 for(const [label,field] of Object.entries(fields)){
   const m=f.match(new RegExp(label+'\\s*(?:cua ban than\\s*)?tang\\s*(\\d+(?:[.,]\\d+)?)\\s*%'))||f.match(new RegExp('tang\\s*(\\d+(?:[.,]\\d+)?)\\s*%\\s*'+label));
   if(m){for(const u of target)changed=timed(u,key+'-'+field,{['wiki-'+field]:Number(m[1].replace(',','.'))/100})||changed;}
 }
 const teamAttack=f.match(/^toan phe ta tang\s+(\d+(?:[.,]\d+)?)\s*%\s*tan cong,\s*duy tri\s*\d+\s*luot/);
 if(teamAttack&&phase==='opening'){const v=Number(teamAttack[1].replace(',','.'))/100;for(const u of allies)changed=timed(u,key+'-teamattack',{'wiki-atk':v,'wiki-catk':v,'wiki-matk':v})||changed;}
 const damage=f.match(/(?:sat thuong gay ra|sat thuong cua ban than)\s*tang\s*(\d+(?:[.,]\d+)?)\s*%/),taken=f.match(/sat thuong (?:phai )?(?:nhan|chiu)\s*giam\s*(\d+(?:[.,]\d+)?)\s*%/),crit=f.match(/(?:ty le|ti le|xac suat) bao kich\s*tang\s*(\d+(?:[.,]\d+)?)\s*%/);
 if(damage||taken||crit)for(const u of target){
   const values={};if(damage)values.wikiDamage=Number(damage[1].replace(',','.'))/100;if(taken)values.wikiTaken=-clamp(Number(taken[1].replace(',','.'))/100,0,.95);if(crit)values.criticalChanceAdd=clamp(Number(crit[1].replace(',','.'))/100,0,.95);
   changed=timed(u,key+'-combat',values)||changed;
 }
 const heal=f.match(/hoi\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:(?:binh luc|sinh luc|linh)(?: toi da)?)/);
 if(heal)for(const u of target){const amount=mobileBookRestore(u,Number(heal[1].replace(',','.'))/100);if(amount>0){(event.hits||(event.hits=[])).push({team:u.team,slot:u.slot,kind:'heal',heal:true,amount,number:'+'+amount,mobileSourceHeroPassive:true});changed=true;}}
 const randomHeal=f.match(/^khi ban than bat dau luot,\s*tri lieu dong doi ngau nhien\s+(\d+)\s*lan[.!]?$/);
 if(randomHeal&&phase==='before'){
   const count=clamp(Number(randomHeal[1]),1,10);
   for(let i=0;i<count&&actor.hp>0;i++){const pool=wikiLiving(actor).filter(u=>u!==actor);if(!pool.length)break;const u=pool[Math.floor(p2Random()*pool.length)],hit=p2Heal(actor,u,.35);
     if(hit&&hit.amount>0){(event.hits||(event.hits=[])).push({...hit,mobileSourceHeroPassive:true,mobileSourcePassiveClassification:'SIMULATED_UNPUBLISHED_RANDOM_HEAL_COEFFICIENT_035',mobileSourceHealWave:i+1});changed=true;}
   }
 }
 const morale=f.match(/(?:hoi|tang)\s*(\d+)\s*si khi/);
 if(!skipMoraleDispel&&morale&&(!/dich|doi phuong/.test(f)||/ban than (?:hoi|tang)\s*\d+\s*si khi/.test(f))){for(const u of target.filter(u=>u.hp>0)){const old=u.morale;p2Morale(u,Number(morale[1]));changed=u.morale!==old||changed;}}
 const drain=f.match(/(?:giam|mat)\s*(\d+)\s*si khi/);
 if(!skipMoraleDispel&&drain&&/dich|doi phuong/.test(f)){for(const u of enemyTargets){const old=u.morale;p2Morale(u,-Number(drain[1]));changed=u.morale!==old||changed;}}
 const cleanse=f.match(/giai tru\s*(?:ngau nhien\s*)?(?:(\d+)|toan bo|tat ca)?\s*(?:trang thai|hieu qua)?\s*(?:bat loi|debuff)/);
 if(!skipMoraleDispel&&cleanse)for(const u of target)changed=mobileBookCleanse(u,cleanse[1]?Number(cleanse[1]):/toan bo|tat ca/.test(cleanse[0])?Infinity:1)>0||changed;
 const dispel=f.match(/giai tru\s*(?:(\d+)|toan bo|tat ca)?\s*(?:trang thai|hieu qua)\s*co loi/);
 if(!skipMoraleDispel&&dispel)for(const u of enemyTargets)changed=mobileBookDispel(u,dispel[1]?Number(dispel[1]):/toan bo|tat ca/.test(dispel[0])?Infinity:1)>0||changed;
 // Explicit additional attack on a normal owner action. Reuse P2 hit settlement, no recursive reaction/counter.
 const extra=f.match(/(?:khien|gay cho)\s+(toan phe dich|muc tieu|1 ke dich)\s+(?:chiu\s*)?(\d+(?:[.,]\d+)?)\s*%\s*(vat|phap|muu) cong/);
 if(extra&&phase==='after'&&actor.hp>0){
   const targets=extra[1]==='toan phe dich'?enemies:hitTargets.target?[hitTargets.target]:[],kind={vat:'physical',phap:'tactic',muu:'magic'}[extra[3]];
   for(const u of targets){if(actor.hp<=0)break;const hit=mobileSingleHit(actor,u,kind,clamp(Number(extra[2].replace(',','.'))/100,.1,20),{mobileSourceNoStatusTriggers:true});if(hit){(event.hits||(event.hits=[])).push({...hit,mobileSourceHeroPassive:true,mobileSourceNoCounter:true});changed=true;}}
 }
 // Apply independent tagged statuses even if an earlier numeric clause succeeded.
 {
   const apps=mobileHeroExplicitTagApps(passive).filter(app=>!String(app.mechanic).startsWith('instant-')&&app.mechanic!=='pre-hit-moon-soul-break');
    const initialIds=new Map([...allies,...enemies].map(u=>[u,new Set((u.effects||[]).filter(e=>e.turns>0).map(e=>String(e.mobileSource?.sourceEffectId||e.sourceEffectId||'')))]));
   for(const app of apps){
      if(app.condition&&app.condition!=='TARGET_SURVIVES')continue;
      const scopedEvent={...event,actorTeam:actor.team};
      const units=app.scope==='targets'?enemyTargets:mobileSourceApplicationTargets(actor,scopedEvent,app,{});
      for(const u of new Set(units)){
        if(!u||u.hp<=0)continue;
        const active=initialIds.get(u)||new Set();
        if(Array.isArray(app.requiresAnySourceEffectIds)&&!app.requiresAnySourceEffectIds.some(id=>active.has(String(id))))continue;
        if(app.requiresSourceEffectId&&!active.has(String(app.requiresSourceEffectId)))continue;
        const attempts=app.trigger==='EACH_HIT_TO_TARGET'?mobileSourceHitAttempts(event,u):1;
        for(let i=0;i<attempts;i++)if((app.chance>=1||p2Random()<clamp(Number(app.chance)||0,0,1))&&applyMobileSourceStatus(u,{...app,formulaClassification:app.formulaClassification||'SIMULATED_HERO_PASSIVE_STATUS'},actor))changed=true;
      }
   }
 }
 return changed;
}
function mobileHeroReactiveDispatch(actor,phase,context={}){
 const event={actor:actor?.name,mode:'hero-passive-'+phase,description:'Nội tại phản ứng',hits:[],reactiveTarget:context.target},labels=[];
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.team!=='p'||(phase==='self-death'?actor.hp>0:actor.hp<=0))return {labels,event};
 for(const passive of actor.nlMobileHeroBuild?.passives||[]){
   if(mobileHeroReactivePhase(passive)!==phase)continue;
   if(phase==='threshold'&&!mobileHeroThresholdCrosses(mobileHeroThreshold(passive),context.before,actor))continue;
   if(wikiHeroPassive(actor,event,passive,false,phase))labels.push(passive.name);
 }
 if(labels.length&&Array.isArray(battle.nlHeroReactiveQueue))battle.nlHeroReactiveQueue.push({unit:actor.name,phase,labels,hits:event.hits});
 return {labels,event};
}
function mobileHeroReactiveSnapshot(){
 return new Map([...(battle?.p||[]),...(battle?.e||[])].map(u=>[u,{hp:u.hp,maxHp:u.maxHp,morale:u.morale}]));
}
function mobileHeroReactiveEnd(before,event){
 if(!battle||battle.replay||battle.mode==='cltq'||!event||!before)return;
 const players=battle.p||[],dead=players.filter(u=>before.get(u)?.hp>0&&u.hp<=0&&!u.nlHeroPassiveDeathResolved);
 for(const u of dead){
   u.nlHeroPassiveDeathResolved=true;
   mobileHeroReactiveDispatch(u,'self-death');
   for(const ally of players.filter(x=>x!==u&&x.hp>0))mobileHeroReactiveDispatch(ally,'ally-death');
 }
 for(const u of players.filter(x=>x.hp>0)){
   u.nlHeroPassiveDeathResolved=false;
   mobileHeroReactiveDispatch(u,'threshold',{before:before.get(u)});
 }
 const procs=battle.nlHeroReactiveQueue||[];
 if(procs.length){
   event.mobileHeroReactivePassives=procs.map(({unit,phase,labels})=>({unit,phase,labels}));
   (event.hits||(event.hits=[])).push(...procs.flatMap(p=>p.hits));
   event.description+=' · Nội tại: '+procs.map(p=>p.unit+' '+p.labels.join(', ')).join(' · ');
   event.state=p2Snapshot();battle.log=event.description;
 }
 battle.nlHeroReactiveQueue=[];
}
function mobileHeroPhasePassives(actor,phase){
 const event={actor:actor?.name,mode:'hero-passive-'+phase,description:'Nội tại võ tướng',hits:[]},labels=[];
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.team!=='p'||actor.hp<=0||!['opening','before'].includes(phase))return {labels,event};
 if(phase==='opening'){if(actor.nlMobileHeroOpeningApplied)return {labels,event};actor.nlMobileHeroOpeningApplied=true;}
 for(const passive of actor.nlMobileHeroBuild?.passives||[])if(wikiHeroPassive(actor,event,passive,false,phase))labels.push(passive.name);
 if(labels.length){event.description+=' · '+labels.join(' · ');event.state=p2Snapshot();}
 return {labels,event};
}
function mobileHeroOpeningPassives(){
 if(!battle||battle.replay||battle.mode==='cltq')return 0;
 let count=0;
 for(const actor of battle.p||[]){
   const {labels,event}=mobileHeroPhasePassives(actor,'opening');if(!labels.length)continue;
   Object.assign(event,{round:battle.round,actorTeam:actor.team,actorSlot:actor.slot,kind:'normal',skill:'Nội tại',cleansed:[],mobileSourceHeroOpening:true});
   battle.events.push(event);battle.log=event.description;if(typeof p2ApplyFrame==='function')p2ApplyFrame(event);count++;
 }
 if(count&&battle.opening)battle.opening=p2Snapshot();
 return count;
}
// Preserve explicit hit identity even if the target died during this action.
function mobilePassiveTargets(enemies,event,enemyTeam='e'){
 const living=enemies.filter(u=>u.hp>0),hit=(event?.hits||[]).find(h=>h.team===enemyTeam&&Number.isInteger(h.slot)&&!h.heal&&!h.mobileSourceReflected&&!h.mobileSourceRedirect&&!h.mobileSourceElitePreAction&&!h.mobileSourceEliteFollowup&&!h.mobilePeriodic);
 const slot=hit?hit.slot:living[0]?.slot;
 return {target:living.find(u=>u.slot===slot)||null,lineTargets:Number.isInteger(slot)?living.filter(u=>u.slot%3===slot%3):[]};
}
function mobileApplyTurnPassives(actor,event){
 if(!battle||battle.replay||battle.mode==='cltq'||actor?.team!=='p'||!event||event.actor!==actor.name||actor.hp<=0||event.mode==='elite-preaction')return [];
 const passives=actor.nlMobileHeroBuild?.passives||[];if(!passives.length)return [];
 // Match the owner-turn clock used by elite skills: a skipped action consumes a turn.
 actor.nlMobilePassiveTurns=nat(actor.nlMobilePassiveTurns)+1;
 if(event.mode==='stunned')return [];
 const {target,lineTargets}=mobilePassiveTargets(battle.e,event),labels=[];
 for(const passive of passives){
  if(!mobileHeroPassiveWindow(mobileTextKey(passive?.desc||''),actor.nlMobilePassiveTurns))continue;
  const p=mobilePassivePlan(passive);if(!p){if(wikiHeroPassive(actor,event,passive))labels.push(passive.name);continue;}if(p.limit&&actor.nlMobilePassiveTurns>p.limit)continue;
  let changed=false;
  if(p.allyMorale)for(const u of battle.p.filter(u=>u!==actor&&u.hp>0)){p2Morale(u,p.allyMorale);changed=true;}
  if(p.selfMorale){p2Morale(actor,p.selfMorale);changed=true;}
  if(target&&p.enemyMorale){p2Morale(target,-p.enemyMorale);changed=true;}
  if(p.dispel)for(const u of p.line?lineTargets:target?[target]:[]){
    let remain=p.dispel;
    const prev=u.effects||[];
    u.effects=prev.filter(effect=>{const spec=NL_GAME_DATA.statusEffects.effects[effect.kind],policy=effect.mobileSource?.dispelPolicy||spec?.dispelPolicy;if(remain>0&&spec?.polarity==='beneficial'&&policy==='removable'){remain--;return false;}return true;});
    if(u.effects.length!==prev.length)changed=true;
  }
  if(wikiHeroPassive(actor,event,passive,true))changed=true;
  if(changed)labels.push(p.name);
 }
 if(labels.length){event.description+=' · '+labels.join(' · ');event.state=p2Snapshot();battle.log=event.description;}
 return labels;
}
// Source strikeBack is a probability, not an additional turn. Original counter rule:
 // normal positive hits only; living defenders, one counter per defender/action,
 // 60% physical attack, no counter chains, use the same seeded RNG and native hit owner.
function mobileCounterChance(unit){const rate=Number(unit?.nlMobileTroop?.strikeBack)||0,add=(unit?.effects||[]).filter(e=>e.kind==='mobile-source-counter-up'&&e.turns>0).reduce((n,e)=>n+(Number(e.mobileSourceValues?.counterChanceAdd)||0),0);return Math.max(0,Math.min(1,rate+add+wikiValue(unit,'d02Counter')));}
// Periodic source effects tick once after the owner's action, including a skipped action.
 // Existing round-end duration is retained; do not trigger attacks, morale gain or counter chains.
function mobileTickPeriodic(actor,event,prior){
 if(!battle||battle.replay||battle.mode==='cltq'||!actor||actor.hp<=0||!event||event.actor!==actor.name)return [];
 const labels=[];
 for(const e of prior||[]){
  if(actor.hp<=0)break;
  if(!(actor.effects||[]).includes(e)||e.turns<=0)continue;
  const v=e.mobileSourceValues||{};
  if(v.d02CurrentHeal>0||v.d02MaxHeal>0){const healed=mobileSourceRestoreFlat(actor,Math.floor(actor.hp*(v.d02CurrentHeal||0)+actor.maxHp*(v.d02MaxHeal||0)));if(healed){(event.hits||(event.hits=[])).push({team:actor.team,slot:actor.slot,kind:'heal',number:'+'+healed,amount:healed,heal:true,mobilePeriodic:true,mobileSourceEffectId:e.mobileSource?.sourceEffectId});labels.push('Hồi phục +'+healed);}}
  else if(String(e.mobileSource?.sourceEffectId)==='247'){
   const damage=Math.min(actor.hp,mobileSharedDotDamage(actor,e));actor.hp-=damage;actor.alive=actor.hp>0;
   (event.hits||(event.hits=[])).push({team:actor.team,slot:actor.slot,kind:'magic',number:'-'+damage,amount:damage,mobilePeriodic:true,mobileSourceNoCounter:true,mobileSourceEffectId:'247'});labels.push('Kịch Độc -'+damage);
  }else if(String(e.mobileSource?.sourceEffectId)==='317'){
   const targets=(actor.team==='p'?battle.e:battle.p).filter(u=>u.hp>0);
   for(const target of targets){
     const damage=Math.min(target.hp,Math.max(1,Math.floor((Number(actor.matk)||1)*clamp(Number(v.teamPeriodicDamageRatio)||.15,0,2))));
     target.hp-=damage;target.alive=target.hp>0;
     (event.hits||(event.hits=[])).push({team:target.team,slot:target.slot,kind:'magic',number:'-'+damage,amount:damage,mobilePeriodic:true,mobileSourceNoCounter:true,mobileSourceEffectId:'317'});
   }
   if(targets.length)labels.push('Lực Đoạn');
  }else if([MOBILE_SOURCE_DESERTION,'mobile-source-poison','mobile-source-burn','mobile-source-heavenly-fire'].includes(e.kind)&&v.currentTroopLossRatio>0){
   const modifier=e.kind===MOBILE_SOURCE_BURN||e.kind===MOBILE_SOURCE_HEAVENLY_FIRE?1+wikiValue(actor,'d02BurnTickTaken'):e.kind===MOBILE_SOURCE_POISON?1-wikiValue(actor,'d02PoisonTickResist'):e.kind===MOBILE_SOURCE_DESERTION?1-wikiValue(actor,'d02DesertionResist'):1;
   const tickFactor=clamp(modifier,0,3);
   const damage=tickFactor>0?Math.min(actor.hp,Math.max(1,Math.floor(actor.hp*v.currentTroopLossRatio*tickFactor))):0;
   actor.hp-=damage;if(actor.hp<=0)actor.alive=false;
   (event.hits||(event.hits=[])).push({team:actor.team,slot:actor.slot,number:'-'+damage,amount:damage,kind:'physical',mobilePeriodic:true});
   labels.push((e.kind==='mobile-source-heavenly-fire'?'Thiên Hỏa':e.kind==='mobile-source-poison'?'Trúng Độc':e.kind==='mobile-source-burn'?'Thiêu Đốt':'Đào Binh')+' -'+damage);
   if(e.kind==='mobile-source-heavenly-fire'&&actor.hp>0&&Number(v.spreadChance)>0&&p2Random()<Number(v.spreadChance)){
     const side=actor.team==='p'?battle.p:battle.e,candidates=side.filter(unit=>unit!==actor&&unit.hp>0&&!mobileBookHas(unit,'mobile-source-heavenly-fire'));
     if(candidates.length){const target=candidates[Math.floor(p2Random()*candidates.length)],spread=applyMobileSourceStatus(target,{sourceId:'68',sourceName:MOBILE_BUFFS.records?.['68']?.name||'Thiên Hỏa',
       sourceDescription:MOBILE_BUFFS.records?.['68']?.ing||'',detail:e.mobileSource?.sourceDetail||'',kind:'mobile-source-heavenly-fire',turns:e.turns,
       values:{currentTroopLossRatio:v.currentTroopLossRatio,spreadChance:v.spreadChance},dispelPolicy:'unremovable',
       formulaClassification:e.mobileSource?.formulaClassification||'SIMULATED_36_PERCENT_BURN_FALLBACK_WITH_25_PERCENT_SPREAD',
       valueEvidence:e.mobileSource?.valueEvidence||null,unresolvedMechanics:e.mobileSource?.unresolvedMechanics||[]});
       if(spread)labels.push('Thiên Hỏa lây sang '+target.name);}
   }
  }else if(String(e.mobileSource?.sourceEffectId)==='209'){
   const targets=(actor.team==='p'?battle.e:battle.p).filter(t=>t.hp>0).sort((a,b)=>b.morale-a.morale||a.slot-b.slot).slice(0,clamp(nat(v.stealTargetCount)||2,1,5));
   let total=0,remaining=clamp(nat(v.stealGainCap),0,200);
   for(const target of targets){const result=mobileTransferMorale(actor,target,target.morale*clamp(Number(v.stealMoraleRatio)||0,0,1),remaining);remaining-=result.gained;total+=result.gained;
    if(result.lost){event.mobileSourceMoraleTransfers||=[];event.mobileSourceMoraleTransfers.push({sourceEffectId:'209',target:target.id,...result});}}
   if(total)labels.push('Đoạt Khí 3 +'+total+' sĩ khí');
  }else if(e.kind===MOBILE_SOURCE_MORALE_DOT&&v.periodicMoraleLoss>0){
   const before=actor.morale;p2Morale(actor,-v.periodicMoraleLoss);labels.push('Ám Vân -'+(before-actor.morale)+' sĩ khí');
  }else if(e.kind===MOBILE_SOURCE_TURN_MORALE&&v.moralePerTurn>0){
   const before=actor.morale;p2Morale(actor,Math.max(0,Math.floor(Number(v.moralePerTurn)||0)));
   const gained=actor.morale-before;if(gained>0)labels.push('Phấn Chấn +'+gained+' sĩ khí');
  }else if(e.kind===MOBILE_SOURCE_REGEN&&v.maxTroopHealRatio>0){
   const ratio=v.maxTroopHealRatio*p2StatusFactor(actor,'incomingHealingMultiplier'),healed=mobileBookRestore(actor,ratio);
   if(healed){(event.hits||(event.hits=[])).push({team:actor.team,slot:actor.slot,number:'+'+healed,amount:healed,kind:'heal',heal:true,mobilePeriodic:true});labels.push('Hồi Phục +'+healed);}
  }
 }
 if(labels.length){event.description+=' · '+labels.join(' · ');event.state=p2Snapshot();battle.log=event.description;}
 return labels;
}
function mobileApplyPoisonTransmission(actor,event){
 if(!battle||!actor||!event||event.actor!==actor.name||event.mode==='stunned')return [];
 const eventIndex=battle.events.indexOf(event),transmissions=[];
 const hits=(event.hits||[]).flatMap(hit=>Array.isArray(hit.mobileSourceHits)&&hit.mobileSourceHits.length?hit.mobileSourceHits:[hit]);
 for(const hit of hits){
  if(!(Number(hit?.amount)>0)||hit.heal)continue;
  const side=hit.team==='e'?battle.e:hit.team==='p'?battle.p:null,target=side?.find(unit=>unit.slot===hit.slot);
  const source=target?.effects?.find(effect=>effect.kind===MOBILE_SOURCE_POISON_TRANSMISSION&&effect.turns>0);
  if(!target||!source||eventIndex<=Number(source.mobileSourceAppliedEventIndex??-1))continue;
  const ratio=Number(source.mobileSourceValues?.poisonDamageRatio),sourceMeta=source.mobileSource||{};
  if(!Number.isFinite(ratio)||ratio<=0)continue;
  const living=side.filter(unit=>unit.hp>0),spread=[];
  for(const recipient of living){
   if(applyMobileSourceStatus(recipient,{sourceId:'1',sourceName:MOBILE_BUFFS.records?.['1']?.name||'Trúng Độc',
     sourceDescription:MOBILE_BUFFS.records?.['1']?.ing||'',detail:sourceMeta.sourceDetail||'',kind:MOBILE_SOURCE_POISON,
     turns:Math.max(1,Number(source.turns)||1),values:{currentTroopLossRatio:ratio,transmissionSourceEffectId:'34'},
     transmittedBySourceEffectId:'34',formulaClassification:sourceMeta.formulaClassification||'SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_POISON_MAGNITUDE',
     valueEvidence:sourceMeta.valueEvidence||null,unresolvedMechanics:sourceMeta.unresolvedMechanics||['SOURCE_POISON_MAGNITUDE_SEMANTICS_UNPUBLISHED']}))spread.push(recipient);
  }
  if(spread.length)transmissions.push({sourceSlot:target.slot,sourceName:target.name,sourceEffectId:'34',poisonedSlots:spread.map(unit=>unit.slot),poisonedNames:spread.map(unit=>unit.name),turns:Math.max(1,Number(source.turns)||1),currentTroopLossRatio:ratio,transferScopeClassification:'SIMULATED_AFFECTED_UNIT_TEAM',durationClassification:'SIMULATED_INHERIT_TRANSMITTER_DURATION'});
 }
 if(transmissions.length){
  event.mobileSourcePoisonTransmissions=transmissions;
  event.description+=' · Thi Độc truyền Trúng Độc cho '+[...new Set(transmissions.flatMap(row=>row.poisonedNames))].join(', ')+'.';
  event.state=p2Snapshot();battle.log=event.description;
  const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
 }
 return transmissions;
}
// D07/D09: expand actual sub-hits, never count aggregate damage again.
function mobileCounterDirectHits(event){
 const out=[];
 for(const hit of event?.hits||[]){
  if(!hit||hit.heal||hit.mobileCounter||hit.mobilePeriodic||hit.mobileSourceRedirect||hit.mobileSourceReflected||hit.mobileSourceNoCounter)continue;
  for(const h of Array.isArray(hit.mobileSourceHits)?hit.mobileSourceHits:[hit]){
   if(h&&h.amount>0&&!h.heal&&!h.mobileCounter&&!h.mobilePeriodic&&!h.mobileSourceRedirect&&!h.mobileSourceReflected&&!h.mobileSourceNoCounter)out.push(h);
  }
 }
 return out;
}
function mobileResolveCounters(actor,event){
 if(!battle||battle.replay||!actor||actor.hp<=0||!event||event.actor!==actor.name||(event.actorTeam!=null&&event.actorTeam!==actor.team)||(event.actorSlot!=null&&event.actorSlot!==actor.slot)||event.mode==='stunned'||event.mobileCountersResolved)return [];
 // One processing pass for each action event; per-hit effect 99 remains separate.
 event.mobileCountersResolved=true;
 const enemies=actor.team==='p'?battle.e:battle.p,seen=new Set(),out=[],nghiaTuyetTriggers=[];
 for(const hit of mobileCounterDirectHits(event)){
  if(actor.hp<=0)break;
  if(hit.team===actor.team)continue;
  const u=enemies.find(x=>x.slot===hit.slot&&x.hp>0);
  if(!u)continue;
  const nghiaTuyet=(u.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_NGHIA_TUYET&&effect.turns>0&&String(effect.mobileSource?.sourceEffectId)==='99');
  if(nghiaTuyet){
   // Effect 99 counters on each direct received hit. Its unreported morale,
   // damage coefficient and attack-layer unit are explicit project simulations.
   if(hit.mobileCounter)continue;
   const values=nghiaTuyet.mobileSourceValues||{},counterMultiplier=Math.max(0,Number(values.counterAttackMultiplier)||.6),moraleRequested=Math.max(0,Math.floor(Number(values.moraleOnDamage)||15));
   const counter=mobileSingleHit(u,actor,'physical',counterMultiplier,{mobileHeroCounter:true});
   if(counter){
    const moraleBefore=u.morale,cap=Math.max(1,Math.min(99,nat(values.stackLimit)||10)),previousStacks=clamp(nat(nghiaTuyet.stacks),0,cap);
    p2Morale(u,moraleRequested);nghiaTuyet.stacks=Math.min(cap,previousStacks+1);
    const attackBonusPerCounter=Math.max(0,Number(values.physicalAttackBonusPerCounter)||0),moraleApplied=u.morale-moraleBefore;
    out.push({...counter,mobileCounter:true,mobileSourceNghiaTuyet:true,counterActorTeam:u.team,counterActorSlot:u.slot,counterActor:u.name});
    nghiaTuyetTriggers.push({sourceEffectId:'99',unit:u.name,trigger:'ON_EACH_DIRECT_HIT',receivedHitSlot:hit.slot,
     counterDamage:counter.amount,counterMultiplier,moraleRequested,moraleApplied,previousStacks,stacks:nghiaTuyet.stacks,
     attackBonusPerCounter,stackCap:cap,classification:'SOURCE_EXACT_DAMAGE_TRIGGER_WITH_SIMULATED_COUNTER_MORALE_ATTACK_AND_CAP',
     unresolvedMechanics:nghiaTuyet.mobileSource?.unresolvedMechanics||[]});
   }
   continue;
  }
  if(battle.mode==='cltq'||seen.has(hit.slot))continue;
  seen.add(hit.slot);
  const chance=Math.min(1,(event.mode==='normal'?mobileCounterChance(u):0)+wikiValue(u,'wikiCounterAny'));
  if(!u||!chance||mobileBookHas(u,MOBILE_CONTROL_STATUS)||mobileBookHas(u,MOBILE_SLEEP_STATUS)||mobileBookHas(u,'mobile-source-freeze')||p2Random()>=chance)continue;
  const counter=mobileSingleHit(u,actor,'physical',.6,{mobileHeroCounter:true});
  if(counter){out.push({...counter,mobileCounter:true,counterActorTeam:u.team,counterActorSlot:u.slot,counterActor:u.name});
    mobileApplySourceLureMorale(u,event,'counter');mobileApplyBaiRenStack(u,event,'counter');}
 }
 if(nghiaTuyetTriggers.length)event.mobileSourceNghiaTuyetTriggers=nghiaTuyetTriggers;
 if(out.length){event.hits.push(...out);event.description+=' · Phản kích: '+out.map(h=>h.counterActor+' '+h.amount).join(', ');event.state=p2Snapshot();battle.log=event.description;}
 if(nghiaTuyetTriggers.length){
  const summary=nghiaTuyetTriggers.map(row=>row.unit+' +'+row.moraleApplied+' sĩ khí, +'+(row.attackBonusPerCounter*100).toFixed(1)+'% Vật Công').join('; ');
  event.description+=' · Nghĩa Tuyệt (SIMULATED lượng sĩ khí/hệ số phản kích/đơn vị chỉ số): '+summary+'.';event.state=p2Snapshot();battle.log=event.description;
 }
 return out;
}
function mobileAdvanceProgressiveVulnerability(actor,event){
 if(!battle||battle.replay||battle.mode==='cltq'||!actor||actor.hp<=0||!event||event.actor!==actor.name||event.mode==='stunned')return [];
 const advanced=[];
 for(const effect of actor.effects||[]){
   if(effect.kind!==MOBILE_SOURCE_PROGRESSIVE_VULNERABILITY||effect.turns<=0)continue;
   const previous=clamp(nat(effect.stacks)||1,1,5),next=Math.min(5,previous+1);
   if(next!==previous){effect.stacks=next;advanced.push(next);}
 }
 if(advanced.length){event.description+=' · Âm Hồn tăng dần ('+advanced.join('/')+'/5)';event.state=p2Snapshot();battle.log=event.description;}
 return advanced;
}
p2Perform=function(actor){
 const heroReactiveBefore=battle&&!battle.replay?mobileHeroReactiveSnapshot():null;
 if(battle&&!battle.replay){battle.nlHeroReactiveQueue=[];battle.nlContentCPendingHuyetCucHits=[];battle.nlContentCPendingThiHuyetTriggers=[];}
 if(battle&&!battle.replay){for(const unit of [...(battle.p||[]),...(battle.e||[])])mobileRefreshSourceMaxTroops(unit);}
 // A silence blocks the morale action, not the normal action or stored morale.
 if(actor&&battle&&!battle.replay&&battle.mode!=='cltq'){actor.nlWikiActionCount=(actor.nlWikiActionCount||0)+1;const cleanse=wikiValue(actor,'wikiPreCleanse');if(cleanse>0)mobileBookCleanse(actor,cleanse);}
 mobileSharedBeforeAction(actor);
 const savedMorale=actor?.morale;
 if(actor)actor.nlMobileMoraleAtAction=savedMorale;
 const silenced=!!actor&&savedMorale>=100&&(mobileBookHas(actor,MOBILE_BOOK_SILENCE)||(actor.effects||[]).some(effect=>effect.kind===MOBILE_SOURCE_SILENCE_STATUS&&effect.turns>0));
 const confusionActive=!!actor&&mobileBookHas(actor,MOBILE_SOURCE_CONFUSION)&&battle?.mode!=='cltq'&&!battle?.replay;
 const locked=!!actor&&savedMorale>=100&&(silenced||confusionActive)&&battle?.mode!=='cltq'&&!battle?.replay;
 if(locked)actor.morale=99;
 let moraleRestored=false;
 const restoreLockedMorale=()=>{if((locked||sourceCostGated)&&!moraleRestored){actor.morale=clamp(savedMorale+(actor.morale-99),0,Math.max(130,Number(actor.nlSourceMoraleCap)||130));moraleRestored=true;}};
 const evolvedProjectHero=actor?.team==='p'&&!!actor.r03Branch;
 const d=actor?.team==='e'&&battle?.nlContentC?actor.nlCDescriptor:
   actor?.team==='p'&&battle&&!battle.replay&&battle.mode!=='cltq'&&actor.morale>=100&&!mobileUsesLegacySupport(actor)&&!evolvedProjectHero?mobileHeroSkill(actor.id):null;
 const sourceMoraleCost=Math.max(100,Math.min(200,Number(d?.sourceMoraleCost)||100));
 const sourceCostGated=!!actor&&!!d&&savedMorale>=100&&savedMorale<sourceMoraleCost;
 if(sourceCostGated)actor.morale=99;
 if(actor&&d&&actor.nlMobilePierceStack){
   const f=mobileTextKey(d.sourceDescription||''),cap=f.match(/gioi han toi da[^.]{0,90}\[diep nhan\][^.]{0,60}tang\s*(\d+)[^.]{0,50}toi da tang\s*(\d+)/);
   if(cap)actor.nlMobilePierceCapPlan={step:Number(cap[1]),cap:Number(cap[2])};
 }
 const sourceSkillReady=!!actor&&!!d&&!locked&&!sourceCostGated&&actor.morale>=sourceMoraleCost;
 const sourceSkillAction=sourceSkillReady;
 const moraleOnly=sourceSkillReady&&d?.sourceMoraleOnly&&Number.isFinite(d.bonusMorale);
 const originalTroop=actor?.troop,originalMorale=p2Morale;let eventIndex=battle?.events?.length||0;
 const priorFateMultiplier=actor?.nlMobileFateDamageMultiplier,hadFateMultiplier=!!actor&&Object.hasOwn(actor,'nlMobileFateDamageMultiplier');
 const hadCostPayment=!!actor&&Object.hasOwn(actor,'nlMobileMoraleCostPayment'),priorCostPayment=actor?.nlMobileMoraleCostPayment;
 // Native legacy casts must pay their own morale cost too. Loss resistance
 // protects against hostile drain, not the cost of casting a strategy.
 const nativeCostReady=!!actor&&!!battle&&!battle.replay&&battle.mode!=='cltq'&&!locked&&!sourceCostGated&&actor.morale>=100;
 if(nativeCostReady&&actor)actor.nlMobileMoraleCostPayment=true;
 const restoreCostPayment=()=>{if(!actor)return;if(hadCostPayment)actor.nlMobileMoraleCostPayment=priorCostPayment;else delete actor.nlMobileMoraleCostPayment;};
 let appliedFateMultiplier=0;
 const fortuneStatus=(actor?.effects||[]).find(effect=>effect.kind===MOBILE_SOURCE_FORTUNE&&effect.turns>0);
 if(actor&&fortuneStatus){const max=Math.max(1,Math.floor(Number(fortuneStatus.mobileSourceValues?.maxDamageMultiplier)||1));appliedFateMultiplier=1+Math.floor(p2Random()*max);actor.nlMobileFateDamageMultiplier=appliedFateMultiplier;}
 const priorPeriodic=(actor?.effects||[]).filter(e=>[MOBILE_SOURCE_DESERTION,MOBILE_SOURCE_MORALE_DOT,MOBILE_SOURCE_TURN_MORALE,MOBILE_SOURCE_REGEN,MOBILE_SOURCE_POISON,MOBILE_SOURCE_BURN,MOBILE_SOURCE_HEAVENLY_FIRE].includes(e.kind)||['209','247','317','109','190'].includes(String(e.mobileSource?.sourceEffectId)));
 const previousSkillAction=actor?.nlMobileSourceSkillAction,hadSkillAction=!!actor&&Object.hasOwn(actor,'nlMobileSourceSkillAction');
 if(moraleOnly){
  actor.troop='drum';
  p2Morale=function(unit,delta){
    if(unit?.team===actor.team&&delta>0){
      if(d.sourceMoraleEffects?.length)return originalMorale(unit,0);
      if(unit===actor&&d.sourceMoraleScope==='OTHER_ALLIES')return originalMorale(unit,0);
      return originalMorale(unit,d.bonusMorale);
    }
    if(unit?.team!==actor.team&&delta<0)return originalMorale(unit,d.sourceMoraleEffects?.length?0:delta);
    return originalMorale(unit,delta);
  };
 }
 try{
   if(actor)actor.nlMobileSourceSkillAction=!!(d&&actor.morale>=100&&!moraleOnly);
   if(actor&&confusionActive)actor.nlMobileConfusionRedirect=true;
   // Chước Giới blocks only the next normal action, not a morale skill.
   if(actor?.nlMobileNoNormal){
     actor.nlMobileNoNormal=false;
     if(actor.morale<100)p2Status(actor,MOBILE_NO_NORMAL,1);
   }
   if(actor?.nlMobileTrait?.name==='Kình Nỏ')actor.nlMobilePierceActive=p2Random()<mobileTraitRate(actor,[.15,.24,.40]);
   if(actor){
     const resolved=actor.morale>=100?p2Skill(actor):null;
     actor.nlMobileActionPattern=resolved?.pattern||'single';
     if(resolved){try{window.__NL_BT_CAPTURE_SKILL__?.(actor,resolved);}catch(_){/* presentation must not affect native resolution */}}
   }
   if(actor?.nlMobileElite?.plans?.length&&battle?.mode!=='cltq')actor.nlWikiEliteNormal=actor.morale<100;
   if(actor?.nlMobileTroop?.plan&&battle?.mode!=='cltq'&&!battle?.replay&&!confusionActive)actor.nlWikiTroopNormal=actor.morale<100;
   wikiEliteOwnerTurnStart(actor);
   eventIndex=battle?.events?.length||0;
   const elitePreActionCleanse=wikiEliteBeforeAction(actor);
   const elitePreActionHits=actor?.nlWikiElitePreActionHits||[];
   if(actor)delete actor.nlWikiElitePreActionHits;
   let result;try{result=withMobileMoraleDamageCast(actor,nativeCostReady&&!moraleOnly,savedMorale,()=>nlContentCNativePerform(actor));}finally{if(actor)delete actor.nlWikiEliteNormal;}
   restoreLockedMorale();
   if(actor){actor.troop=originalTroop;if(hadSkillAction)actor.nlMobileSourceSkillAction=previousSkillAction;else delete actor.nlMobileSourceSkillAction;}
   let event=battle?.events?.[eventIndex],synthesizedElitePreAction=false;
   if(sourceSkillReady&&sourceMoraleCost>100&&actor&&event&&event.mode!=='stunned'){
    p2Morale(actor,-(sourceMoraleCost-100));
    if(event?.actor===actor.name){event.mobileSourceMoraleCost=sourceMoraleCost;event.mobileSourceMoraleCostRaw=d.sourceMoraleCostRaw??sourceMoraleCost;event.mobileSourceMoraleCostClassification=d.sourceMoraleCostClassification||'PROJECT_SIMULATED';event.description+=' · Chi phí chiến pháp '+sourceMoraleCost+' sĩ khí'+(event.mobileSourceMoraleCostRaw!==sourceMoraleCost?' (giới hạn P2; nguồn '+event.mobileSourceMoraleCostRaw+')':'');event.state=p2Snapshot();battle.log=event.description;}
   }
   restoreCostPayment();
   if(!event&&battle&&!battle.finished&&actor&&elitePreActionHits.length&&!p2CountAlive(actor.team==='p'?'e':'p').length){
     actor.actions=(actor.actions||0)+1;battle.turns=(battle.turns||0)+1;
     event={round:battle.round,actorTeam:actor.team,actorSlot:actor.slot,actor:actor.name,mode:'elite-preaction',kind:'physical',skill:null,
       description:'Tinh Nhuệ: Pháo Xạ trước hành động, gây '+elitePreActionHits.reduce((sum,h)=>sum+(Number(h.amount)||0),0)+' sát thương.',
       hits:elitePreActionHits,cleansed:[],mobileSourceElitePreAction:true,state:p2Snapshot()};
     battle.events.push(event);battle.log=event.description;p2ApplyFrame(event);synthesizedElitePreAction=true;
   }
   if(!synthesizedElitePreAction&&event?.actor===actor?.name&&elitePreActionHits.length){
     event.hits=[...elitePreActionHits,...(event.hits||[])];event.mobileSourceElitePreAction=true;
     event.description='Tinh Nhuệ: Pháo Xạ trước hành động · '+event.description;event.state=p2Snapshot();battle.log=event.description;
   }
   if(sourceSkillAction&&event?.mode!=='stunned')withMobileMoraleDamageCast(actor,nativeCostReady&&!moraleOnly,savedMorale,()=>applyMobileSourceCrossTeamDamage(actor,event,d));
   if(elitePreActionCleanse&&event?.actor===actor.name){event.description+=' · Tỏ Chí: giải '+elitePreActionCleanse+' hiệu ứng bất lợi trước hành động';event.state=p2Snapshot();battle.log=event.description;}
   if(event&&actor?.nlSourcePreDamageReceipts?.length)event.mobileSourcePreDamageApplications=actor.nlSourcePreDamageReceipts;
   if(sourceSkillAction&&event?.mode==='skill')applyMobileSourceSelfDamage(actor,event,d);
   mobileAppendSourceRedirectHits(event);
   mobileAppendReflectionHits(event);
   mobileAppendSourceRevivalHits(event);
   mobileAppendSourceDeathHits(event);
   if(confusionActive&&event?.actor===actor.name){event.mobileSourceConfusionRedirected=true;event.description+=' · Mê Hoặc: đánh nhầm đồng minh';event.state=p2Snapshot();battle.log=event.description;}
   if(appliedFateMultiplier&&event?.actor===actor.name){event.mobileSourceFateDamageMultiplier=appliedFateMultiplier;event.description+=' · Thiên Vận ×'+appliedFateMultiplier;event.state=p2Snapshot();battle.log=event.description;}
   if(locked&&silenced&&event){event.description+=' · Thanh Lĩnh';event.state=p2Snapshot();battle.log=event.description;}
   const multi=(event?.hits||[]).filter(h=>h.mobileSourceHitCount>1);if(multi.length){event.description+=' · '+multi.map(h=>h.mobileSourceHitCount+' đòn').join(' / ');event.state=p2Snapshot();battle.log=event.description;}
   if(moraleOnly&&!d.sourceMoraleEffects?.length&&event?.actor===actor.name&&event.mode==='drum'){
     const audience=d.sourceMoraleScope==='OTHER_ALLIES'?'các tướng đồng minh khác':'toàn phe ta';
     event.description='🥁 '+actor.name+' thi triển '+actor.skill+': '+audience+' hồi '+d.bonusMorale+' sĩ khí.';
     event.state=p2Snapshot();battle.log=event.description;
     const log=document.getElementById('combat-log');if(log)log.textContent=event.description;
   }
   if(moraleOnly&&!d.sourceMoraleEffects?.length&&d.nlMobileHeroSkill&&event?.actor===actor.name&&event.mode==='drum'&&d.sourceEnemyMorale){
     for(const target of (actor.team==='p'?battle.e:battle.p).filter(u=>u.hp>0))originalMorale(target,-d.sourceEnemyMorale);
     event.description+=' · giảm '+d.sourceEnemyMorale+' sĩ khí toàn địch.';event.state=p2Snapshot();battle.log=event.description;
   }
   if(moraleOnly&&event?.mode==='drum'&&event.actor===actor.name)event.mobileSourceHeroMoraleCast=true;
   if((moraleOnly||sourceSkillAction)&&event&&event.mode!=='stunned'){applyMobileSourceApplications(actor,event,d);applyMobileSourceConditionalMorale(actor,event,d);applyMobileSourceMoraleEffects(actor,event,d,originalMorale);}
   if(sourceSkillAction&&event?.mode==='skill')applyMobileSourcePostDamageHeal(actor,event,d);
   // Restore the native morale function before independent per-turn passives.
   p2Morale=originalMorale;wikiTroopAction(actor,event,savedMorale);if(actor)delete actor.nlWikiTroopNormal;mobileApplyTurnPassives(actor,event);mobileBookAction(actor,event);wikiEliteApply(actor,event);
   if(actor?.nlMobileTrait&&event&&event.mode!=='stunned'&&actor.hp>0){
     actor.nlMobileTraitTurns=(actor.nlMobileTraitTurns||0)+1;
     let label='';
     if(actor.nlMobileTrait.name==='Khích Lệ'&&actor.nlMobileTraitTurns>=2&&actor.nlMobileTraitTurns<=6){p2Morale(actor,mobileTraitRate(actor,[10,15,25]));label='Khích Lệ';}
     if(actor.nlMobileTrait.name==='Công Tâm'&&p2Random()<mobileTraitRate(actor,[.30,.50,.80])){
       const target=(actor.team==='p'?battle.e:battle.p).find(u=>u.hp>0);if(target){p2Morale(target,-15);label='Công Tâm';}
     }
     const enemies=(actor.team==='p'?battle.e:battle.p).filter(u=>u.hp>0);
     const hit=(event.hits||[]).find(h=>h.team!==actor.team),target=enemies.find(u=>u.slot===hit?.slot)||enemies[0];
     if(actor.nlMobileTrait.name==='Chước Giới'&&target&&p2Random()<mobileTraitRate(actor,[.15,.24,.40])){target.nlMobileNoNormal=true;label='Chước Giới';}
     if(actor.nlMobileTrait.name==='Giẫm Đạp'&&target&&p2Random()<mobileTraitRate(actor,[.09,.15,.24])){
       for(const t of enemies.filter(u=>Math.floor(u.slot/3)===Math.floor(target.slot/3))){
         t.nlMobileTrample=(t.nlMobileTrample||0)+1;
         if(t.nlMobileTrample>=4){t.nlMobileTrample=0;p2Status(t,MOBILE_CONTROL_STATUS,1);}
       }label='Giẫm Đạp';
     }
     if(actor.nlMobilePierceActive)label='Kình Nỏ';
     if(label){event.description+=' · '+label;event.state=p2Snapshot();battle.log=event.description;}
   }
   mobileAppendSourceHuyetCucHits(event);
   mobileAppendSourceThiHuyetTriggers(event);
   mobileResolveCounters(actor,event);
   mobileAppendReflectionHits(event);
   mobileAppendSourceDeathHits(event);
   const fireGodTriggers=(event?.hits||[]).map(hit=>hit.mobileSourceFireGodMorale).filter(Boolean);
   if(fireGodTriggers.length){
     const morale=fireGodTriggers.reduce((sum,row)=>sum+row.appliedDelta,0),units=[...new Set((event.hits||[]).filter(hit=>hit.mobileSourceFireGodMorale).map(hit=>hit.target||battle[hit.team]?.find(unit=>unit.slot===hit.slot)?.name).filter(Boolean))];
     event.mobileSourceFireGodTriggers=fireGodTriggers;
     event.description+=' · Hỏa Thần: +'+morale+' sĩ khí khi đánh trúng '+(units.length?units.join(', '):'địch')+' mang Thiên Hỏa/Thiêu Đốt';
     if((event.hits||[]).some(hit=>hit.mobileSourceFireGodDamage?.classification==='SIMULATED_20_PERCENT_EXTRA_DIRECT_DAMAGE'))
       event.description+=' · SIMULATED: tăng 20% sát thương trực tiếp lên mục tiêu cháy';
     else if(fireGodTriggers.some(row=>row.unresolvedMechanics.includes('SOURCE_FIRE_GOD_EXTRA_DAMAGE_MULTIPLIER_NOT_PUBLISHED')))
       event.description+=' · SIMULATED chưa định lượng bội số sát thương cộng thêm';
     event.state=p2Snapshot();battle.log=event.description;
   }
   if(event?.actor===actor?.name&&event.mode==='normal'){
     mobileApplySourceLureMorale(actor,event,'normal');mobileApplyBaiRenStack(actor,event,'normal');
   }
   mobileSharedAfterAction(actor,event,sourceSkillReady?sourceMoraleCost:0);
   mobileTickPeriodic(actor,event,priorPeriodic);
   mobileApplyPoisonTransmission(actor,event);
   mobileAppendSourceDeathHits(event);
   mobileAppendReflectionHits(event);
   mobileAdvanceProgressiveVulnerability(actor,event);
   mobileHeroReactiveEnd(heroReactiveBefore,event);
   if(synthesizedElitePreAction&&battle&&!battle.finished)finishBattle();
   return result;
 }finally{if(battle){delete battle.nlContentCPendingHuyetCucHits;delete battle.nlContentCPendingThiHuyetTriggers;delete battle.nlHeroReactiveQueue;}restoreLockedMorale();restoreCostPayment();p2Morale=originalMorale;if(actor){delete actor.nlWikiTroopNormal;delete actor.nlMobileActionPattern;delete actor.nlSourcePreDamageSeen;delete actor.nlSourcePreDamageReceipts;delete actor.nlMobileMoraleAtAction;delete actor.nlMobilePierceActive;delete actor.nlMobileConfusionRedirect;if(hadFateMultiplier)actor.nlMobileFateDamageMultiplier=priorFateMultiplier;else delete actor.nlMobileFateDamageMultiplier;actor.troop=originalTroop;if(hadSkillAction)actor.nlMobileSourceSkillAction=previousSkillAction;else delete actor.nlMobileSourceSkillAction;}}
};
const nlContentCBaseTarget=p2Target;
p2Target=function(actor,mode){
 const plan=battle?.nlContentC;
 // Source skill targeting is scoped to a cast, not the ordinary attack.
 const casting=!!actor&&(Object.hasOwn(actor,'nlMobileSourceSkillAction')?actor.nlMobileSourceSkillAction:actor.morale>=100);
 const sourceSkill=casting&&actor?.team==='e'&&plan?actor.nlCDescriptor:
   casting&&actor?.team==='p'&&battle&&!battle.replay&&battle.mode!=='cltq'&&!actor.r03Branch&&!mobileUsesLegacySupport(actor)?mobileHeroSkill(actor.id):null;
 if(sourceSkill?.sourceTargetMode==='REAR_DEPTH_LINE'){
   const enemies=(actor.team==='p'?battle.e:battle.p).filter(unit=>unit.hp>0);
   return enemies.sort((a,b)=>p2FrontDistance(b)-p2FrontDistance(a)||a.slot-b.slot)[0]||null;
 }
 if(sourceSkill?.sourceTargetMode==='RANDOM_ENEMY'){
   const enemies=(actor.team==='p'?battle.e:battle.p).filter(unit=>unit.hp>0);
   if(enemies.length)return enemies[Math.floor(p2Random()*enemies.length)];
 }
 if(sourceSkill?.sourceTargetMode==='LOWEST_HP_ENEMY'){
   const enemies=(actor.team==='p'?battle.e:battle.p).filter(unit=>unit.hp>0);
   return enemies.sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0]||null;
 }
 if(sourceSkill?.sourceHealTargetMode==='SELF')return actor;
 if(actor?.nlMobileConfusionRedirect&&battle&&!battle.replay){
   const allies=(actor.team==='p'?battle.p:battle.e).filter(unit=>unit!==actor&&unit.hp>0);
   if(allies.length)return allies[Math.floor(p2Random()*allies.length)];
 }
 if(actor?.team==='p'&&sourceSkill?.sourceTargetMode==='LEAST_TROOPS')return battle.e.filter(u=>u.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0]||null;
 if(actor?.nlWikiTroopNormal&&actor.nlMobileTroop?.plan?.pattern==='back'&&!actor.nlMobileElite?.plans?.some(p=>p.pos===0)){const target=gdrRearPrimary(actor.team==='p'?battle.e:battle.p);if(target)return target;}
 if(actor?.team!=='e'||!plan)return nlContentCBaseTarget(actor,mode);
 if(sourceSkill?.sourceTargetMode==='LEAST_TROOPS')
   return battle.p.filter(unit=>unit.hp>0).sort((a,b)=>(Number(a.hp)||0)-(Number(b.hp)||0)||a.slot-b.slot)[0]||null;
 const style=plan.kind==='tower'||plan.kind==='season'?plan.aiStyle:({cavalry:'pressure',spear:'counter',archer:'finish',strategist:'finish',support:'protect',drum:'protect',dancer:'protect'}[actor.troop]||'counter');
 const stage=battle.stage,styleStage={pressure:0,counter:1,finish:2,protect:3}[style]??1;
 try{battle.stage=styleStage;return nlContentCBaseTarget(actor,mode);}finally{battle.stage=stage;}
};
const oldReport=p2StoreReport;
p2StoreReport=function(rewards,loot){
 oldReport(rewards,loot);
 if(battle?.nlContentC&&battle.report)battle.report.nlContentC=structuredClone(battle.nlContentC);
 // The first 20 native tower floors and the five daily arena attempts use
 // the original P2 settlement, not nlContentCSettle. They were omitted from
 // the existing training/supply victory counter. Do not count campaign
 // legacy replays, custom objectives, defeats or presentation events.
 if(battle?.finished&&battle.won&&!battle.replay&&!battle.nlContentC&&!battle.nlAdvancedObjective&&
    ['tower','arena'].includes(battle.mode)&&!battle.nlTrainingVictoryCounted){
  battle.nlTrainingVictoryCounted=true;trainingVictory();
 }
};
const oldShell=renderBattleShell;
renderBattleShell=function(){oldShell();const o=battle?.nlContentC||battle?.report?.nlContentC;
 if(o){const head=document.querySelector('.battle-head');if(head&&!document.querySelector('[data-nlc-battle]'))head.insertAdjacentHTML('afterend','<div data-nlc-battle class="nl-a1-live">'+esc(o.title)+' · PROJECT_SIMULATED</div>');}
};
// Tier 4 names and six historical source coefficients use the B4 assignment map,
// without mutating the original 55-entry catalogue or introducing another unit owner.
for(const t of NL_C_TIER4)NLW_B4_BY_ID.set(t.id,t);
const tier4=new Map(NL_C_TIER4.map(t=>[t.id,t])),oldCan=nlwB4CanSelect;
nlwB4CanSelect=function(id,tid){if(tier4.has(tid))return false;return oldCan(id,tid);};
function choose4(id,tid){
 const t=tier4.get(tid),s=state();
 if(battle||!t||!owned(id)||game.buildings.barracks<4||floor()<40||nat(game.nlClassicWorldA4?.rebirth?.[id])<10||s.soul<300||nlwB4Active(id)?.id===tid||!payment({silver:5000}))return false;
 s.soul-=300;archiveArmy(id,{mobile:s.mobileTroopAssigned[id]||null,r03:game.nlr03?.evolutions?.[id]||null,elite:s.mobileEliteAssigned[id]||null});delete s.mobileTroopAssigned[id];delete s.mobileEliteAssigned[id];if(game.nlr03?.evolutions)delete game.nlr03.evolutions[id];const b=nlwB4State();b.assigned[id]=tid;b.selectionReceipts.push({heroId:id,troopId:tid,silver:5000,at:Date.now(),source:'PROJECT_SIMULATED_C'});b.selectionReceipts=b.selectionReceipts.slice(-250);save();render();return true;
}
// Mobile Seal V2: raw per-level values and destination-level prices come from the
// pinned public Wiki payload. Only unknown activation/acquisition details are simulated.
const SEAL_DATA=NL_CONTENT_C.mobileSeals;
const SEALS=SEAL_DATA.seals,SEAL_BY_ID=new Map(SEALS.map(x=>[x.id,x]));
const SEAL_MAX=SEAL_DATA.levelCap,SEAL_ACTIVATION_MAX=SEAL_DATA.activationRanks;
const SEAL_COST_BY_LEVEL=new Map(SEAL_DATA.upgradeCosts.map(x=>[x.lv,x]));
const SEAL_ADAPTER=SEAL_DATA.runtimeAdapter,SEAL_FLAT_SCALE=SEAL_ADAPTER.flatPointScale;
const sealKey=x=>String(x);
function sealReady(r){
 if(!r)return false;
 return !r.linkedFormation||Object.values(FORMATIONS).some(f=>f.name===r.linkedFormation);
}
// GDR08 voluntary deck pilot: legacy remains default; no slot payments.
// Commander thresholds reuse GDR05 B / GDR06 measured trajectory, not official gates.
function gdr08DeckCapacity(s){
 const n=nat(s?.mobileCommanderLevel)||10;
 return n>=380?10:n>=300?9:n>=140?8:n>=40?6:4;
}
function gdr08DeckConfig(s){
 const d=s?.gdr08SealDeck;
 if(!d||d.version!==1||typeof d.enabled!=='boolean'||!Array.isArray(d.ids)||!d.ids.length||d.ids.length>gdr08DeckCapacity(s))return null;
 if(d.ids.some(id=>typeof id!=='string'||!sealReady(SEAL_BY_ID.get(id)))||new Set(d.ids).size!==d.ids.length||d.ids.filter(id=>SEAL_BY_ID.get(id).linkedFormation).length>1)return null;
 return d;
}
function gdr08ActiveSeals(s,formationName){
 const d=gdr08DeckConfig(s),ids=d?.enabled?new Set(d.ids):null;
 return SEALS.filter(r=>sealReady(r)&&(!ids||ids.has(r.id))&&(!r.linkedFormation||r.linkedFormation===formationName));
}
function sealActive(r){return !!r&&gdr08ActiveSeals(game.nlContentC,FORMATIONS[game.formation]?.name||'').some(x=>x.id===r.id);}
function migrateMobileSeals(s){
 if(s.mobileSealSchema===2)return;
 const ledger=[],aliases=SEAL_DATA.legacyAliases||{},levels=s.mobileSealLevels,activations=s.mobileSealActivations;
 for(const [alias,target] of Object.entries(aliases)){
  if(!s.seals[alias])continue;
  const oldLevel=clamp(nat(s.sealLevels[alias])||1,1,5),oldRank=clamp(nat(s.sealActivations[alias]),0,25);
  const beforeLevel=clamp(nat(levels[target])||1,1,SEAL_MAX),beforeRank=clamp(nat(activations[target]),0,25);
  levels[target]=Math.max(beforeLevel,oldLevel);activations[target]=Math.max(beforeRank,oldRank);
  ledger.push({legacyId:alias,mobileId:target,oldLevel,oldActivation:oldRank,
   retainedLevel:levels[target],retainedActivation:activations[target],collisionMergedByMax:beforeLevel>1||beforeRank>0});
 }
 s.mobileSealMigration={version:2,aliases:ledger,legacyEquippedSnapshot:[...s.equippedSeals]};
 s.mobileSealSchema=2;
}
const sealLevel=(s,id)=>{const r=SEAL_BY_ID.get(sealKey(id));if(!r||!sealReady(r))return 0;return clamp(nat(s.mobileSealLevels[r.id])||1,1,SEAL_MAX);};
const sealActivation=(s,id)=>{const r=SEAL_BY_ID.get(sealKey(id));return r&&sealLevel(s,r.id)?clamp(nat(s.mobileSealActivations[r.id]),0,SEAL_ACTIVATION_MAX):0;};
function sealActivationValue(r,rank){return Math.round(r.activation.maxTotal*clamp(nat(rank),0,SEAL_ACTIVATION_MAX)/SEAL_ACTIVATION_MAX);}
function sealActivationCost(rank){return {chienTich:500+250*clamp(nat(rank),1,SEAL_ACTIVATION_MAX)};}
function sealQuote(from,to){
 const a=clamp(nat(Number(from)),1,SEAL_MAX),b=clamp(nat(Number(to)),1,SEAL_MAX),low=Math.min(a,b),high=Math.max(a,b);
 let chienTich=0,hoPhu=0;
 for(let lv=low+1;lv<=high;lv++){const row=SEAL_COST_BY_LEVEL.get(lv);if(!row)throw Error('Missing exact seal price Lv'+lv);chienTich+=row.ct;hoPhu+=row.hp;}
 return {from:low,to:high,chienTich,hoPhu,classification:'SOURCE_EXACT'};
}
function sealValue(r,s){
 const level=sealLevel(s,r.id);if(!level)return [];
 const flat=r.attributes.filter(a=>a.kind==='levelSeries'),rank=sealActivation(s,r.id),active=sealActivationValue(r,rank);
 const each=flat.length?Math.floor(active/flat.length):0,remainder=flat.length?active%flat.length:0;
 return r.attributes.map(a=>a.kind==='fixedPercent'?{label:a.label,kind:a.kind,value:a.fixed}:
  {label:a.label,kind:a.kind,value:a.series[level-1]+each+(flat.indexOf(a)<remainder?1:0)});
}
function spendSealCurrency(cost){
 const s=state();if(s.chienTich<cost.chienTich||s.hoPhu<(cost.hoPhu||0))return false;
 s.chienTich-=cost.chienTich;s.hoPhu-=cost.hoPhu||0;return true;
}
function activateSeal(id){
 const s=state(),r=SEAL_BY_ID.get(sealKey(id)),rank=sealActivation(s,id);
 if(battle||!r||!sealReady(r)||!sealLevel(s,id)||rank>=SEAL_ACTIVATION_MAX)return false;
 if(!spendSealCurrency(sealActivationCost(rank+1)))return false;
 s.mobileSealActivations[r.id]=rank+1;save();render();return true;
}
function upgradeSeal(id,target=undefined){
 const s=state(),r=SEAL_BY_ID.get(sealKey(id)),level=sealLevel(s,id),to=target===undefined?level+1:Math.trunc(Number(target));
 if(battle||!r||!sealReady(r)||!level||!Number.isInteger(to)||to<=level||to>SEAL_MAX)return false;
 const cost=sealQuote(level,to);if(!spendSealCurrency(cost))return false;
 s.mobileSealLevels[r.id]=to;sealFrom=to;sealTo=Math.min(SEAL_MAX,to+1);save();render();return true;
}
function sealStatsForRuntime(id,level,rank){
 const r=SEAL_BY_ID.get(sealKey(id));if(!r)return null;
 const active=sealActivationValue(r,rank),flat=r.attributes.filter(a=>a.kind==='levelSeries'),each=flat.length?Math.floor(active/flat.length):0,rem=flat.length?active%flat.length:0;
 return r.attributes.map(a=>({label:a.label,kind:a.kind,sourceValue:a.kind==='fixedPercent'?a.fixed:a.series[clamp(nat(level)||1,1,SEAL_MAX)-1],
  value:a.kind==='fixedPercent'?a.fixed:a.series[clamp(nat(level)||1,1,SEAL_MAX)-1]+each+(flat.indexOf(a)<rem?1:0)}));
}
// === GDR06 READ-ONLY SEAL DECK CALIBRATION ===
// Same stored levels/ranks, same formation, same P2 stat mapping; no equip, save or payment.
// This compares the seal layer only, not final hero stats or a new combat resolver.
const GDR_SEAL_AXES=['atk','catk','matk','def','tdef','mdef'];
function gdrSealProjection(s,ids,formationName){
 if(!Array.isArray(ids)||ids.length>SEALS.length)return null;
 const keys=ids.map(sealKey);
 if(new Set(keys).size!==keys.length)return null;
 const pct=Object.fromEntries(GDR_SEAL_AXES.map(k=>[k,0])),flat={...pct},entries=[];
 let troopCapacity=0,healing=0;
 for(const id of keys){
  const r=SEAL_BY_ID.get(id),level=sealLevel(s,id),rank=sealActivation(s,id);
  if(!r||!level||(r.linkedFormation&&r.linkedFormation!==formationName))return null;
  entries.push({id:r.id,name:r.name,level,rank,linked:r.linkedFormation||null});
  for(const a of sealStatsForRuntime(id,level,rank)){
   const targets=SEAL_ADAPTER.statTargets[a.label];if(!targets)continue;
   for(const k of (Array.isArray(targets)?targets:[targets])){
    if(a.kind==='fixedPercent'){
     if(k==='healingMultiplier')healing+=a.value/100;
     else pct[k]=(pct[k]||0)+a.value/100;
    }else{
     const bonus=a.value*SEAL_FLAT_SCALE;
     if(k==='troopCapacity')troopCapacity+=bonus;
     else if(k==='healingMultiplier')healing+=bonus;
     else flat[k]=(flat[k]||0)+bonus;
    }
   }
  }
 }
 return {entries,pct,flat,troopCapacity,hpBonus:troopCapacity*.82,healingMultiplier:1+healing};
}
function gdrSealComparators(s,formationName){
 const active=SEALS.filter(r=>sealReady(r)&&(!r.linkedFormation||r.linkedFormation===formationName));
 const current=gdrSealProjection(s,gdr08ActiveSeals(s,formationName).map(r=>r.id),formationName);
 const linked=active.find(r=>r.linkedFormation)?.id||null;
 const defs=[
  ['Vật công',['1001','1010','1012'], '1005'],
  ['Chiến pháp',['1002','1011','1012'], '1006'],
  ['Mưu công',['1003','1010','1011'], '1007'],
  ['Phòng thủ và hồi phục',['1004','1005','1009'], '1008'],
  ['Cân bằng',['1001','1002','1003','1004','1005','1006','1007','1009','1012'], '1008']
 ];
 return {formationName,current,candidates:defs.map(([name,ids,fallback])=>({name,projection:gdrSealProjection(s,[...ids,linked||fallback],formationName)})).filter(x=>x.projection)};
}
function gdrSealCompareMarkup(s){
 const c=gdrSealComparators(s,FORMATIONS[game.formation]?.name||'');
 if(!c.current)return '';
 const labels=['Vật công','Pháp công','Mưu công','Vật phòng','Pháp phòng','Mưu phòng'];
 const number=n=>Number(n.toFixed(3)).toLocaleString('vi-VN');
 const signed=n=>(n>=0?'+':'')+number(n);
 const layers=p=>GDR_SEAL_AXES.map((k,i)=>({label:labels[i],pct:p.pct[k]*100,flat:p.flat[k]}));
 const baseline=layers(c.current);
 const line=(label,oldValue,newValue,suffix='')=>'<tr><td>'+esc(label)+'</td><td>'+number(oldValue)+suffix+'</td><td>'+number(newValue)+suffix+'</td><td>'+signed(newValue-oldValue)+suffix+'</td></tr>';
 const comparisons=c.candidates.map(({name,projection:p})=>{
  const rows=layers(p).map((x,i)=>line(x.label+' %',baseline[i].pct,x.pct,'%')+line(x.label+' phẳng',baseline[i].flat,x.flat)).join('')
   +line('Hồi phục',(c.current.healingMultiplier-1)*100,(p.healingMultiplier-1)*100,'%')
   +line('Dẫn binh',c.current.troopCapacity,p.troopCapacity)
   +line('HP từ dẫn binh',c.current.hpBonus,p.hpBonus);
  const entries=p.entries.map(x=>esc(x.name)+' Lv'+x.level+' / Bậc '+x.rank+(x.linked?' (liên kết)':'')).join(' · ');
  return '<details style="margin:5px 0"><summary>'+esc(name)+' · '+p.entries.length+' ấn</summary><p class="tiny">'+entries+'</p><div style="overflow:auto;max-height:190px"><table style="width:100%;font-size:11px;text-align:right"><thead><tr><th>Chỉ số</th><th>Hiện tại</th><th>Thử</th><th>Chênh</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>';
 }).join('');
 return '<details data-gdr06-seal-preview="1" style="margin:5px 0"><summary>So sánh bộ ấn · 4 / 10 ô thử nghiệm</summary><p class="tiny">Cùng '+esc(c.formationName||'trận pháp hiện tại')+' · '+c.current.entries.length+' ấn đang tác dụng. Dùng cấp và bậc kích hoạt thật; chỉ so lớp ấn, chưa phải chỉ số cuối của tướng. Không trang bị, không trừ tài nguyên, không đổi Save.</p>'+comparisons+'</details>';
}
// === END GDR06 READ-ONLY SEAL DECK CALIBRATION ===
// === GDR08 VOLUNTARY NATIVE SEAL DECK ===
let gdr08DraftOwner=null,gdr08DraftFormation=null,gdr08DraftIds=[];
function gdr08DraftSelection(s){
 if(gdr08DraftOwner!==game||gdr08DraftFormation!==game.formation){
  gdr08DraftOwner=game;gdr08DraftFormation=game.formation;gdr08DraftIds=[...(gdr08DeckConfig(s)?.ids||[])];
 }
 return gdr08DraftIds;
}
function gdr08DraftLegal(s,ids,f){
 if(!Array.isArray(ids))return false;
 const d=gdr08DeckConfig({...s,gdr08SealDeck:{version:1,enabled:true,ids:[...ids]}});
 return !!d&&ids.every(id=>{const r=SEAL_BY_ID.get(id);return !r.linkedFormation||r.linkedFormation===f;});
}
function gdr08CommitDeck(enabled,ids){
 if(battle||typeof enabled!=='boolean')return false;
 const s=state(),old=s.gdr08SealDeck,had=Object.hasOwn(s,'gdr08SealDeck'),f=FORMATIONS[game.formation]?.name||'';
 if(enabled&&!gdr08DraftLegal(s,ids,f))return false;
 if(!enabled&&!gdr08DeckConfig(s)?.enabled)return false;
 s.gdr08SealDeck=enabled?{version:1,enabled:true,ids:[...ids]}:{version:1,enabled:false,ids:[...old.ids]};
 try{if(save()===false)throw Error('SAVE_NOT_PERSISTED');}
 catch(_){if(had)s.gdr08SealDeck=old;else delete s.gdr08SealDeck;return false;}
 gdr08DraftOwner=null;render();return true;
}
function gdr08ToggleDraft(id){
 if(battle)return false;
 const s=state(),ids=gdr08DraftSelection(s),f=FORMATIONS[game.formation]?.name||'';
 if(ids.includes(id)){gdr08DraftIds=ids.filter(x=>x!==id);render();return true;}
 if(!gdr08DraftLegal(s,[...ids,id],f))return false;
 gdr08DraftIds=[...ids,id];render();return true;
}
function gdr08ChooseDraftPreset(index){
 if(battle)return false;
 const s=state(),f=FORMATIONS[game.formation]?.name||'';
 gdr08DraftSelection(s);
 const ids=gdrSealComparators(s,f).candidates[index]?.projection.entries.map(x=>x.id);
 if(!ids||!gdr08DraftLegal(s,ids,f))return false;
 gdr08DraftIds=ids;render();return true;
}
function gdr08DraftMarkup(s){
 const f=FORMATIONS[game.formation]?.name||'',d=gdr08DeckConfig(s),ids=gdr08DraftSelection(s),cap=gdr08DeckCapacity(s),active=gdr08ActiveSeals(s,f);
 const legal=gdr08DraftLegal(s,ids,f),p=legal?gdrSealProjection(s,ids,f):null,base=gdrSealProjection(s,active.map(r=>r.id),f);
 const linked=SEALS.find(r=>r.linkedFormation===f&&sealReady(r));
 const delta=n=>(n>=0?'+':'')+Number(n.toFixed(3)).toLocaleString('vi-VN');
 const labels=['Vật công','Pháp công','Mưu công','Vật phòng','Pháp phòng','Mưu phòng'];
 const changes=p&&base?GDR_SEAL_AXES.map((k,i)=>labels[i]+' '+delta((p.pct[k]-base.pct[k])*100)+' đ.% / '+delta(p.flat[k]-base.flat[k])+' phẳng').concat(['Hồi phục '+delta((p.healingMultiplier-base.healingMultiplier)*100)+' đ.%','Dẫn binh '+delta(p.troopCapacity-base.troopCapacity)]).join(' · '):'Chọn bộ ấn hợp lệ để xem.';
 const picked=ids.map(id=>{const r=SEAL_BY_ID.get(id);return r?'<span>'+esc(r.name)+' Lv'+sealLevel(s,id)+' / Bậc '+sealActivation(s,id)+(r.linkedFormation&&r.linkedFormation!==f?' (chờ đúng trận)':'')+' '+btn('gdr08-seal-toggle',id,'Bỏ',!!battle)+'</span>':'';}).join(' ');
 const presets=gdrSealComparators(s,f).candidates.map((x,i)=>btn('gdr08-seal-preset',String(i),x.name+' '+x.projection.entries.length,!!battle||x.projection.entries.length>cap)).join(' ');
 return '<section data-gdr08-seal-deck="1" class="mini-box"><b>'+(d?.enabled?'Bộ ấn đang dùng':'Ấn đồng thời · chế độ cũ')+'</b><p class="tiny">Thử nghiệm tự nguyện · '+ids.length+'/'+cap+' ô · '+esc(f)+' · '+(linked?'Ấn liên kết: '+esc(linked.name):'Chưa có ấn liên kết hợp lệ')+'. Không mất cấp/bậc, không tốn phí, có thể quay lại chế độ cũ ngoài trận.</p>'
 +(s.gdr08SealDeck&&!d?'<p class="tiny">Bộ ấn lưu không hợp lệ hoặc quá số ô; đang giữ nguyên hiệu lực cũ, không xóa dữ liệu.</p>':'')
 +'<div class="nlc-actions" style="max-width:100%;justify-content:flex-start">'+presets+'</div><p class="tiny">'+(picked||'Chọn mẫu hoặc từng ấn bên dưới.')+'</p>'
 +'<details><summary>Chênh lệch khi áp dụng</summary><p class="tiny">'+changes+'</p></details>'
 +(!legal&&ids.length?'<p class="tiny">Bỏ ấn sai trận hoặc vượt giới hạn trước khi áp dụng.</p>':'')
 +'<div class="nlc-actions" style="max-width:100%;justify-content:flex-start">'+btn('gdr08-seal-apply','deck','Áp dụng bộ ấn vào P2',!!battle||!legal)+btn('gdr08-seal-legacy','legacy','Quay về ấn đồng thời',!!battle||!d?.enabled)+'</div></section>';
}
// === END GDR08 VOLUNTARY NATIVE SEAL DECK ===
function legacySealStats(){return {classification:'SIMULATED',activationCost:'500 + 250 × destination rank Chiến Tích',flatPointScale:SEAL_FLAT_SCALE,discount:'UNRESOLVED'};}
const oldMobileSealCredit=credit;
// Saturate only at JS's representable integer ceiling, never wrap or reset an earned wallet.
function contentCredit(owner,key,amount){const old=nat(owner[key]),added=Math.min(nat(amount),Number.MAX_SAFE_INTEGER-old);owner[key]=old+added;return added;}
credit=function(kind,amount){if(kind==='chienTich'||kind==='hoPhu'){contentCredit(state(),kind,amount);return;}if(kind==='gold'){state();contentCredit(game,'gold',amount);return;}return oldMobileSealCredit(kind,amount);};
const oldMobileSealPayment=payment;
payment=function(cost){
 if(cost&&['chienTich','hoPhu','gold'].some(k=>Object.hasOwn(cost,k)&&(!Number.isSafeInteger(cost[k])||cost[k]<0)))return false;
 const sealCost={chienTich:nat(cost?.chienTich),hoPhu:nat(cost?.hoPhu)},goldCost=nat(cost?.gold),other={...(cost||{})};delete other.chienTich;delete other.hoPhu;delete other.gold;
 const s=state();if(s.chienTich<sealCost.chienTich||s.hoPhu<sealCost.hoPhu)return false;
 if(game.gold<goldCost)return false;
 if(!oldMobileSealPayment(other))return false;
 s.chienTich-=sealCost.chienTich;s.hoPhu-=sealCost.hoPhu;game.gold-=goldCost;return true;
};
const oldMobileSealResources=renderResources;
renderResources=function(){oldMobileSealResources();const box=$('resources');if(!box)return;for(const [key,label,value] of [['gold','🪙 Vàng',game.gold],['chienTich','⚔ Chiến Tích',state().chienTich],['hoPhu','虎 Hổ Phù',state().hoPhu]]){let el=box.querySelector('[data-nlc-wallet="'+key+'"]');const text=fmt(value);if(!el){box.insertAdjacentHTML('beforeend','<div class="res" data-nlc-wallet="'+key+'"><span>'+label+'</span><b>'+text+'</b></div>');}else{const b=el.querySelector('b');if(b){if(b.textContent!==text)b.textContent=text;}else el.innerHTML='<span>'+label+'</span><b>'+text+'</b>';}}};
const oldMobileSealEarnedText=earnedText;
earnedText=function(rewards){const rest={...(rewards||{})},ct=nat(rest.chienTich),hp=nat(rest.hoPhu),gold=nat(rest.gold);delete rest.chienTich;delete rest.hoPhu;delete rest.gold;const labels=[];if(Object.keys(rest).length)labels.push(oldMobileSealEarnedText(rest));if(gold)labels.push('Vàng '+fmt(gold));if(ct)labels.push('Chiến Tích '+fmt(ct));if(hp)labels.push('Hổ Phù '+fmt(hp));return labels.filter(Boolean).join(' · ');};
const priorUnit=p2Unit;
p2Unit=function(id,team,slot,stage){
 if(team==='p'&&battle?.mode!=='cltq')normalizeArmy(id);
 const exact=team==='p'&&battle?.mode!=='cltq'?mobileHeroQuality(id):null,prior=HEROES[id];
 const child=team==='p'&&id===MOBILE_CHILD_ID&&battle?.mode!=='cltq'?childGrowthBonus(childState(),game.hero[id]?.level):null;
 const talent=team==='p'&&battle?.mode!=='cltq'?mobileTraitChoice(id):null;
 const allRound=talent?.name==='Toàn Năng'?[9,15,24][talent.rank-1]:0;
 const training=team==='p'&&owned(id)&&battle?.mode!=='cltq'?trainingModifiers(id):null;
 const build=team==='p'&&owned(id)&&battle?.mode!=='cltq'&&typeof nlMobileHeroBuildModifiers==='function'?nlMobileHeroBuildModifiers(id):null;
 const refine=team==='p'&&battle?.mode!=='cltq'&&owned(id)&&typeof nlItemApi?.mobileRefineModifiers==='function'?nlItemApi.mobileRefineModifiers(game,id):null;
 let u;
 if((exact||child||allRound||refine?.lead||refine?.war||refine?.intellect||build?.lead||build?.war||build?.intellect||training?.lead||training?.war||training?.intellect)&&prior){
   // Apply the source attribute bonus before the single native stat formula.
   const g=exact?.growth;HEROES[id]={...prior,lead:(g?.lead??prior.lead??0)+(child?.lead||0)+allRound+(refine?.lead||0)+(build?.lead||0)+(training?.lead||0),atk:(g?.war??prior.atk??0)+(child?.war||0)+allRound+(refine?.war||0)+(build?.war||0)+(training?.war||0),int:(g?.int??prior.int??0)+(child?.intellect||0)+allRound+(refine?.intellect||0)+(build?.intellect||0)+(training?.intellect||0)};
   try{u=priorUnit(id,team,slot,stage);}finally{HEROES[id]=prior;}
 }else u=priorUnit(id,team,slot,stage);
 if(team!=='p'||!u||battle?.mode==='cltq')return u;
 if(child)u.nlMobileChildGrowth=child;
 if(exact)u.nlMobileHero={sourceId:exact.sourceId,quality:exact.growth.q,leadership:exact.growth.lead,war:exact.growth.war,intellect:exact.growth.int,traitAttributeBonus:allRound,skill:exact.stage?.skill?.name||null,faction:exact.faction};
 applyMobileTroopProfile(u,team);
 const sourceSkill=mobileHeroSkill(id),awake=awakeningDescriptor(id);
 if(!u.r03Branch){if(sourceSkill)u.skill=sourceSkill.tag;else if(awake?.descriptor)u.skill=awake.descriptor.tag;}
 u.nlArmyProfile=armyProfile(id);
 const s=state(),flat={},pct={};let troopCapacity=0,healing=0;
 // D01 simulated war flags: each collected flag for the deployed troop role
 // gives 0.5% attack/defense, max 2.5%; city Tiger skin gives 0.1%.
 const unlocks=s.mobileAvatarUnlocks||{},flagRole=u.nlMobileTroop?.role||u.nlArmyProfile?.role||u.troop;
 const flagCount=['bh','ct','hv','tl','kl'].filter(f=>unlocks['mobile-war-flag-'+f+'-'+flagRole]===true).length;
 const flagBonus=flagCount*.005+(unlocks['mobile-cosmetic-city-855']===true?.001:0);
 if(flagBonus){for(const k of ['atk','catk','matk','def','tdef','mdef'])pct[k]=(pct[k]||0)+flagBonus;
  u.nlWarFlagBonus={count:flagCount,role:flagRole,bonus:flagBonus,classification:'SIMULATED'};}

 for(const r of gdr08ActiveSeals(s,FORMATIONS[game.formation]?.name||'')){const values=sealStatsForRuntime(r.id,sealLevel(s,r.id),sealActivation(s,r.id));
  for(const a of values){const targets=SEAL_ADAPTER.statTargets[a.label];if(!targets)continue;const keys=Array.isArray(targets)?targets:[targets];
   if(a.kind==='fixedPercent')for(const k of keys){if(k==='healingMultiplier')healing+=a.value/100;else pct[k]=(pct[k]||0)+a.value/100;}
   else {const bonus=a.value*SEAL_FLAT_SCALE;for(const k of keys){if(k==='troopCapacity')troopCapacity+=bonus;else if(k==='healingMultiplier')healing+=bonus;else flat[k]=(flat[k]||0)+bonus;}}
  }
 }
 for(const k of ['atk','catk','matk','def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]=(u[k]+(flat[k]||0))*(1+(pct[k]||0));
 if(troopCapacity){const hpBonus=troopCapacity*.82;u.troopCapacity=(u.troopCapacity||0)+troopCapacity;u.maxHp+=hpBonus;u.hp+=hpBonus;}
 u.nlSealHealingMultiplier=1+healing;
 if(tier4.has(nlwB4Active(id)?.id))for(const k of ['atk','catk','matk','def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]=Math.round(u[k]*1.08);
 if(refine){
  for(const k of ['atk','catk','matk','def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]*=1+(refine[k]||0)+(['def','tdef','mdef'].includes(k)?refine.allDefense:0);
  u.hp+=refine.hp;u.maxHp+=refine.hp;u.crit=Math.min(.95,(u.crit||0)+refine.crit);u.dodge=Math.min(.95,(u.dodge||0)+refine.dodge);u.nlMobileRefine=refine;
 }
 const beauty=mobileBeautyBonus(id);if(beauty&&Number.isFinite(u[beauty.stat])){u[beauty.stat]+=beauty.flat;u.nlMobileBeauty=beauty;}
 const gems=state().mobileGemSlots?.[id];if(gems){u.crit=Math.min(.95,(u.crit||0)+clamp(nat(gems.bao),0,9)*.015);u.dodge=Math.min(.95,(u.dodge||0)+clamp(nat(gems.ne),0,9)*.012);if(u.nlMobileTroop)u.nlMobileTroop.strikeBack=Math.min(1,(u.nlMobileTroop.strikeBack||0)+clamp(nat(gems.phan),0,9)*.015);u.nlWikiGems={...gems};}
 return mobileTechCombat(trainingCombat(u,training));
};
const priorSealHeal=p2Heal;
p2Heal=function(a,t,mult){return priorSealHeal(a,t,mult*(a?.nlSealHealingMultiplier||1));};
let mapPage=0,npcPage=0,heroPage=0,unitPage=0,sealPage=0,mapId=MAPS[0].id,heroId='',search='',heroSearch='',sealId='1002',sealSearch='',sealFrom=1,sealTo=2;
const btn=(a,id,label,disabled=false)=>'<button class="gold-button" data-nlc-action="'+a+'" data-nlc-id="'+esc(id)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const row=(title,desc,action='',campaignObjective=false)=>'<div class="nlc-row"'+(campaignObjective?' data-nlc-campaign-objective="1"':'')+'><div><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></div><div class="nlc-actions">'+action+'</div></div>';
const pane=(name,title,body)=>'<section class="panel mini-box nlc-pane" data-nlc-panel="'+name+'"><h3>'+title+'</h3>'+body+'</section>';
const pages=(a,n,cb,action)=>a.slice(n*4,n*4+4).map(cb).join('')+'<div class="nlc-nav">'+btn(action,'prev','Trước',n===0)+' <span>'+(n+1)+'/'+Math.max(1,Math.ceil(a.length/4))+'</span> '+btn(action,'next','Sau',n>=Math.ceil(a.length/4)-1)+'</div>';
function nextNpc(){
 // One hydrated snapshot: avoid recomputing the full clear count for each of 5063 candidates.
 const s=state();
 for(const m of MAPS){if(!campaignMapReady(m,s.mobileCommanderLevel))continue;
   const n=m.npcs.find(n=>campaignNpcReady(NPC.get(n.id),s));if(n)return {map:m,n};
 }return null;
}
function nlGuideCommanderLevel(){
 const stored=nat(game.nlContentC?.mobileCommanderLevel);
 return Math.min(440,Math.max(10,stored));
}
window.__NL_GUIDE_TROOP_STATUS__=()=>{
 const assigned=game.nlContentC?.mobileTroopAssigned||{};
 if(Object.values(assigned).some(Boolean))return {ready:true,assigned:true};
 const projection={assigned,commander:nlGuideCommanderLevel(),merit:nat(game.nlClassicA?.merit)};
 const heroes=[...new Set((game.slots||[]).filter(owned).concat((game.roster||[]).filter(owned)))];
 for(const heroId of heroes){
  const allowed=mobileHeroAllowedTypes(heroId);
  for(const t of MOBILE_TROOP_SELECTABLE.values()){
   if(!allowed.has(t.type))continue;
   if(mobileTroopChoice(heroId,t.id,projection).allowed)return {ready:true,heroId,troopId:t.id};
  }
 }
 return {ready:false};
};
window.__NL_GUIDE_CAMPAIGN_TARGET__=()=>{
 const saved=game.nlContentC||{};
 const level=nlGuideCommanderLevel();
 if(level>=440&&mobileCampaignProgress(game).campaignComplete)return {next:null,total:NPC.size,level,complete:true};
 const projected={cleared:saved.cleared||{},mobileCommanderLevel:level};
 for(const m of MAPS){if(!campaignMapReady(m,level))continue;
  const n=m.npcs.find(n=>campaignNpcReady(NPC.get(n.id),projected));
  if(n)return {next:{id:n.id,name:n.name,mapId:m.id,mapName:m.name},total:NPC.size,level,complete:false};
 }
 const actual=mobileCampaignProgress(game);
 return {next:null,total:NPC.size,level,complete:actual.campaignComplete};
};
function jumpNextNpc(){if(battle)return false;const x=nextNpc();if(!x)return false;
 search='';mapId=x.map.id;mapPage=Math.floor(MAP_INDEX.get(mapId)/20);npcPage=Math.floor(NPC.get(x.n.id).index/4);save();render();return true;
}
function weeklyCampaignPanel(){
 if(typeof nlItemConsumableApi==='undefined'||typeof nlItemConsumableApi.weeklyTasks!=='function')return '';
 const tasks=nlItemConsumableApi.weeklyTasks(game);
 const resourceName={silver:'Bạc',grain:'Lương',iron:'Sắt',prestige:'Uy danh'};
 const body=tasks.map(task=>{
  const status=task.claimed?'Đã nhận thưởng':task.complete?'Đã hoàn thành · chưa nhận':task.progress+'/'+task.target;
  const action=task.claimed?'<small>Đã nhận</small>':btn('claim-weekly-task',task.id,'Nhận thưởng',!!battle||!task.complete);
  return row(task.name,status+' · SIMULATED · Thưởng '+Object.entries(task.reward).map(([k,v])=>(resourceName[k]||k)+' '+fmt(v)).join(' / '),action);
 }).join('');
 return '<div class="panel mini-box nlc-weekly-campaign"><h3>📅 Chinh Chiến tuần · SIMULATED</h3><p>Tuần từ '+esc(tasks[0]?.weekKey||'')+' · Tiến độ làm mới vào thứ Hai theo giờ thiết bị. Nhiệm vụ và thưởng tuần chưa có bảng công khai trong nguồn Wiki.</p>'+body+'</div>';
}
function seasonPanel(){
 const q=seasonQuote(),z=q.state,p=q.plan;
 if(!q.complete)return '';
 return pane('season','Thiên Hạ mở rộng · Mùa giải AI offline',
  '<p>Thế giới sinh theo nhu cầu · PROJECT_SIMULATED. Không thay đổi 249 phó bản, Tháp 500 tầng hoặc tài sản đã sở hữu.</p>'+
  row('Mùa '+(z.number||'chưa mở'),'Tiến độ '+z.wins+' ải · Tổng '+z.totalWins+' · Kỷ lục '+z.bestWins+' · '+z.attempts+'/'+SEASON_ATTEMPTS+' lượt hôm nay',
   btn('season-new','',z.number?'Mở mùa mới (giữ tài sản)':'Mở mùa đầu tiên',!q.newReady))+
  (p?row(p.title,p.units.length+' đội · '+(p.rival?'Đối thủ mô phỏng':'NPC mô phỏng')+' · Thưởng '+fmt(p.reward.silver)+' Bạc / '+fmt(p.reward.grain)+' Lương',
   btn('season-fight',p.id,'Xuất chiến',!q.ready)):'<p>Mở mùa để bắt đầu vùng mới.</p>')+
  (p?.rivalProfile?'<p>AI '+esc(p.rivalProfile.name)+' · Luyện '+p.rivalProfile.training+' · Trang bị +'+p.rivalProfile.enhancement+' · Chiến thuật '+esc(p.aiStyle)+'</p>':'')+
  (z.number?'<p><b>Xếp hạng mùa · AI offline</b> · '+q.leaderboard.map(x=>esc(x.rank+'. '+x.name+' '+x.score)).join(' / ')+'</p>':'')+
  '<p>Chỉ mở mùa sau khi hoàn thành chiến dịch chính. Mùa sau yêu cầu ít nhất 10 ải của mùa hiện tại; tối đa 3 lần xuất chiến/ngày, dùng quân lệnh và lương theo luật hiện hành.</p>');
}
function campaignLevelObjective(s){
 // Reaching a level boundary is different from clearing the campaign.
 // Use the nearest unfinished source gate, even with out-of-order old saves.
 const level=s.mobileCommanderLevel;
 let gate=null;
 for(const m of MAPS){
  if(campaignMapReady(m,level)||m.sourceUnlockLevel>440||
    (gate&&m.sourceUnlockLevel>=gate.sourceUnlockLevel)||!m.npcs.some(n=>s.cleared[n.id]!==true))continue;
  gate=m;
 }
 if(!gate)return '<p>Chưa có mục tiêu mới. Kiểm tra điều kiện mở bản đồ.</p>';
 // Project the same threshold shown on the commander bar. Never credit XP here.
 let remaining=-s.mobileCommanderXp;
 for(let n=level;n<gate.sourceUnlockLevel;n++)remaining+=100+5*n;
 const title=gate.name+' · Cấp '+gate.sourceUnlockLevel;
 const gap='Còn '+fmt(remaining)+' EXP Chỉ huy';
 const hasLegacy=game.cleared.length<STAGES.length;
 // Preview the existing V3 repeat budget; this route never grants XP itself.
 const prior=game.nlProgressionV3?.repeatXp,today=dayId();
 const used=prior?.day!=null&&prior.day>=today&&Number.isSafeInteger(prior.count)?Math.max(0,prior.count):0;
 const left=Math.max(0,10-used);
 let repeat=null;
 if(left)for(const id of Object.keys(s.cleared)){
  if(!campaignRepeatReady(id,s))continue;
  const target=NPC.get(id),xp=Math.floor((30+2*npcDifficulty(target))*(target.n.boss?3:1)*.1);
  if(xp>0&&(!repeat||xp>repeat.xp))repeat={id,xp,name:target.n.name};
 }
 const detail=left?' · Còn '+left+'/10 lượt nhận EXP tái chiến hôm nay':' · Đã hết lượt EXP tái chiến hôm nay';
 const repeatAction=repeat?btn('npc-repeat',repeat.id,'Tái chiến '+repeat.name+' · +'+repeat.xp+' EXP nếu thắng',!!battle):'';
 return row(title,gap+detail,
  repeatAction+(hasLegacy?btn('legacy-campaign','','Di sản',!!battle):''),true);
}
function campaignPanel(){const s=state(),list=MAPS.filter(x=>x.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')));
 if(list.length&&!list.some(x=>x.id===mapId)){mapId=list[0].id;npcPage=0;}
 const m=MAP.get(mapId)||MAPS[0];
 mapPage=clamp(mapPage,0,Math.max(0,Math.ceil(list.length/20)-1));npcPage=clamp(npcPage,0,Math.max(0,Math.ceil(m.npcs.length/4)-1));
 const options=list.slice(mapPage*20,mapPage*20+20).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===m.id?'selected':'')+'>'+esc(x.name)+' · '+x.npcs.length+' NPC · Cấp mở Wiki '+esc(campaignGateLabel(x))+'</option>').join('');
 if(!list.length)return pane('campaign','Thiên Hạ Wiki','<input data-nlc-search placeholder="Tìm phó bản" value="'+esc(search)+'"><p>Không tìm thấy phó bản.</p>');
 const progress=m.npcs.filter(n=>s.cleared[n.id]===true).length,bonus=mapBonus(m),actual=mobileCampaignProgress(game);
 // All NPCs cleared means campaignNpcReady cannot return an eligible NPC.
 const next=actual.campaignComplete?null:nextNpc();
 return pane('campaign','Chinh Phạt · Thiên Hạ','<p>Đã vượt '+actual.npcCleared+'/'+actual.npcTotal+' NPC · '+actual.mapsCompleted+'/'+actual.mapTotal+' bản đồ · Cấp Chỉ huy '+s.mobileCommanderLevel+' · EXP '+s.mobileCommanderXp+'/'+(s.mobileCommanderLevel===440?'MAX':100+5*s.mobileCommanderLevel)+' · '+s.soul+' Tướng Hồn. EXP Chỉ huy V3; hoàn thành toàn bộ bản đồ đang mở sẽ bù EXP còn thiếu tới mốc kế tiếp.</p>'+weeklyCampaignPanel()+(next?row('Mục tiêu tiếp theo',next.map.name+' · '+next.n.name,btn('next-objective','','Đi tới',!!battle)):actual.campaignComplete?'<p>Đã hoàn thành chiến dịch chính.</p>':campaignLevelObjective(s))+'<input data-nlc-search placeholder="Tìm phó bản" value="'+esc(search)+'"><select data-nlc-map>'+options+'</select><div class="nlc-nav">'+btn('map-page','prev','Bản đồ trước',mapPage===0)+btn('map-page','next','Bản đồ sau',mapPage>=Math.ceil(list.length/20)-1)+'</div><b>'+esc(m.name)+' · '+progress+'/'+m.npcs.length+' · Cấp mở '+esc(campaignGateLabel(m))+'</b><p>Thành tựu Wiki: '+fmt(bonus.silver)+' Bạc · '+fmt(bonus.gold)+' Vàng · '+fmt(bonus.soul)+' Tướng Hồn '+(bonus.sourceExact?'(Bạc/Vàng theo nguồn; Tướng Hồn mô phỏng)':'(mô phỏng)')+'</p>'+pages(m.npcs,npcPage,n=>row(n.name,(n.boss?'Boss · ':'')+n.units.length+' đội · Wiki Lv '+fmt(n.source?.level||n.level)+' · '+fmt(n.source?.troops||0)+' quân · lực '+fmt(n.source?.power||0)+' · '+fmt(npcReward(NPC.get(n.id),s.cleared[n.id]===true).silver)+' Bạc mô phỏng · '+npcMerit(NPC.get(n.id),s.cleared[n.id]===true)+' Chiến công Wiki · '+(n.sourceFormationIncomplete?'ngoại suy đội hình':'đội hình nguồn 3×3'),s.cleared[n.id]===true?btn('npc-repeat',n.id,'Tái chiến '+npcRepeatCount(n.id)+'/'+REPEAT_LIMIT,!!battle||!canReplayNpc(n.id)):btn('npc',n.id,'Xuất chiến',!readyNpc(n.id)||!!battle)),'npc-page'));
}
function heroPanel(){const s=state(),query=heroSearch.trim().toLocaleLowerCase('vi'),rows=[...HERO.values()].filter(h=>[h.name,h.faction,h.skill].some(v=>String(v||'').toLocaleLowerCase('vi').includes(query)));heroPage=Math.max(0,Math.min(heroPage,Math.ceil(rows.length/4)-1));return pane('heroes','Danh tướng mở rộng · '+HERO.size,'<p>Wiki index 364 danh tính; nguồn client có 373 hồ sơ. Ba ID Lưu Bị/Tôn Quyền/Tào Tháo nối vào tướng nền, sáu võ tướng ngoài index đã thêm theo ID detail. Điều kiện NPC và Tín Vật đã nối nguồn cho các ID tương ứng; những đường chiêu mộ còn lại và hệ số P2 có thể là mô phỏng. Chỉ số, phe và mô tả kỹ năng lấy từ nguồn.</p><input data-nlc-hero-search placeholder="Tìm tên, phe hoặc kỹ năng" value="'+esc(heroSearch)+'"><p>Kết quả: '+rows.length+' · '+NL_CONTENT_C.counts.runtimeHeroes+' danh tính runtime</p>'+pages(rows,heroPage,h=>row(h.name,(h.faction||'')+' · '+h.skill+' · '+(mobileHeroAcquisition(h)?.method==='voucher'?'Ghép Tín Vật':mobileHeroNpcRecruitGate(h)?'Thắng '+mobileHeroNpcRecruitGate(h).npcName+' · '+mobileHeroNpcRecruitGate(h).mapName:h.towerGate?'Tháp '+h.towerGate+' · '+h.soulCost+' Tướng Hồn':'ải '+h.gate)+(mobileHeroAcquisition(h)?.method==='voucher'?'':' · '+h.silver+' Bạc'),btn('recruit',h.id,owned(h.id)?'Đã có':'Chiêu mộ',owned(h.id)||!!battle||!heroReady(h)||game.silver<h.silver)),'hero-page'));}
let mobileTroopSearch='',mobileTroopType='all',mobileTroopPage=0;

let nlA02Preview='',nlA02Pose='idle',nlA02Modal='';
const nlA02Fields=[['strengthAtk','Vật công'],['leaderAtk','Chiến công'],['intellectAtk','Mưu công'],['strengthDef','Vật phòng'],['leaderDef','Chiến phòng'],['intellectDef','Mưu phòng']];
// Source troop rows are static catalogue identities, not player state.
const nlA02GradeCache=new WeakMap();
function nlA02Grade(t,key){
 if(!t||typeof t!=='object')return '';
 let cache=nlA02GradeCache.get(t);if(!cache){cache=new Map();nlA02GradeCache.set(t,cache);}
 if(cache.has(key))return cache.get(key);
 const grade=nlA02ComputeGrade(t,key);cache.set(key,grade);return grade;
}
function nlA02ComputeGrade(t,key){
 const value=Number(t?.stats?.[key]);
 if(!t?.stats||!Number.isFinite(value))return '';
 const peers=MOBILE_TROOP_PLAYABLE.filter(x=>x.tier===t.tier&&Number.isFinite(Number(x.stats?.[key])));
 if(peers.length<5)return '';
 const low=peers.filter(x=>x.stats[key]<value).length,tie=peers.filter(x=>x.stats[key]===value).length;
 const p=(low+(tie-1)/2)/(peers.length-1);
 return p>=.98?'SSS':p>=.9?'SS':p>=.75?'S':'';
}
function nlA02Badge(t,key){const g=nlA02Grade(t,key);return g?'<strong class="nl-a02-badge grade-'+g.toLowerCase()+'" title="Xếp hạng tương quan cùng bậc" aria-label="Hạng '+g+'">'+g+'</strong>':'';}
function nlA02Stats(t){return '<div class="nl-a02-stats">'+nlA02Fields.map(([key,label])=>'<div class="nl-a02-stat"><small>'+label+'</small><b>'+((t?.stats&&Number.isFinite(Number(t.stats[key])))?Number(t.stats[key]).toLocaleString('vi-VN',{maximumFractionDigits:2}):'—')+'</b>'+nlA02Badge(t,key)+'</div>').join('')+'</div>';}

function mobileTraitPanel(){
 const u=mobileTroopAssigned(heroId),active=mobileTraitChoice(heroId);
 if(!u)return '<p>Chọn binh chủng Mobile trước khi học đặc tính.</p>';
 return '<p>Đặc tính đang dùng: '+esc(active?active.name+' · '+active.rank:'Chưa có')+'</p>'+[...MOBILE_TRAITS].filter(([id,t])=>t.types.includes(u.type)).map(([id,t])=>{
  const supported=MOBILE_TRAIT_SUPPORTED.has(t.name),rank=active?.id===id?active.rank+1:1,q=mobileTraitQuote(rank);
  return row(t.name,t.levels[Math.min(rank,3)-1],supported?btn('mobile-trait',id,rank>3?'Tối đa':'Học '+rank+' · '+q.silver+' Bạc / '+q.merit+' Chiến công',!!battle||rank>3||u.tier<rank||game.silver<q.silver||nlAState().merit<q.merit):'<small>Chưa nối hiệu ứng</small>');
 }).join('');
}
// U1: share the saved selected hero across Mobile troop and elite screens.
function mobileSelectedHero(fallback){
 const id=game.heroDevelopment?.selectedHero;
 return owned(id)?id:owned(fallback)?fallback:(game.roster.find(owned)||'');
}
function mobileSelectHero(id){
 if(!owned(id))return false;
 heroId=id;mobileEliteHeroId=id;
 if(typeof nlhsState==='function')nlhsState().selectedHero=id;
 else if(game.heroDevelopment)game.heroDevelopment.selectedHero=id;
 save();return true;
}

// A02A read-only quote. Keep native enlist() unchanged.
function nlA02EnlistQuote(){
 // Read the native technology effect via its key; the legacy builder binds its two own capacity sites separately.
 const capacityStat='reserveCapacityFlat';
 const cap=500+(game.buildings?.barracks||0)*400+nlTechValue(capacityStat);
 const reserve=Math.max(0,Number(game.reserve)||0),gain=Math.max(0,Math.min(300,cap-reserve));
 const paid=game.silver>=600&&game.grain>=450;
 return {cap,reserve,gain,paid,allowed:!battle&&gain>0&&paid};
}

// HYBRID-PARITY C01: Ngọa Long Mobile 2017 documents free Nghĩa Binh.
// Two claims of 80 soldiers per local day are PROJECT_SIMULATED (not a VNG formula).
// Optional recovery only; paid native enlist(), costs, tech and battle are unchanged.
const NL_A02_MILITIA_CLAIMS=2,NL_A02_MILITIA_PER_CLAIM=80;
function nlA02MilitiaQuote(current=state()){
 const old=current.nlMilitiaA02;
 const day=contentBudgetDay(old?.day,dayId());
 const claimed=old?.day===day?Math.min(NL_A02_MILITIA_CLAIMS,nat(old?.claimed)):0;
 const paidQuote=nlA02EnlistQuote();
 const gain=Math.min(NL_A02_MILITIA_PER_CLAIM,Math.max(0,paidQuote.cap-paidQuote.reserve));
 return {day,claimed,remaining:NL_A02_MILITIA_CLAIMS-claimed,gain,
  allowed:!battle&&!!game.buildings?.barracks&&claimed<NL_A02_MILITIA_CLAIMS&&gain>0};
}
window.__NL_GUIDE_ARMY_STATUS__=()=>({enlist:nlA02EnlistQuote(),militia:nlA02MilitiaQuote(game.nlContentC||{})});
function nlA02MilitiaClaim(){
 const quote=nlA02MilitiaQuote();
 if(!quote.allowed)return false;
 const s=state();s.nlMilitiaA02={day:quote.day,claimed:quote.claimed+1,
  classification:'PROJECT_SIMULATED_2_X_80_DAILY'};
 game.reserve+=quote.gain;
 log('Nghĩa Binh miễn phí +'+quote.gain+' quân dự bị (mô phỏng '+(quote.claimed+1)+'/'+NL_A02_MILITIA_CLAIMS+' lượt/ngày).');
 save();render();toast('Nhận '+quote.gain+' Nghĩa Binh miễn phí.');
 return true;
}

 // A02-ID-ART: exact source portrait and original chibi are separate art identities.
 // Source catalogue IDs are presentation-only; no selection or army transaction here.
 function nlA02Portrait(t){
  const src=mobileSourceIcon('troop',t.id,t.icon);
  return src?'<img class="nl-a02-source-portrait" data-source-icon-id="'+esc(t.id)+'" data-source-icon-file="'+esc(t.icon)+'" src="'+src+'" alt="'+esc(t.name)+'" draggable="false">':'';
 }
 // R8: prominent illustrations prefer integrated owner-created exact art.
 function nlExactTroopIllustration(t,cls=''){
  const a=window.__NL_TROOP_ORIGINAL_IMAGE__?.(t.id);
  return a?.sourceId===String(t.id)?'<img'+(cls?' class="'+esc(cls)+'"':'')+' data-original-troop-id="'+esc(t.id)+'" data-troop-art-binding="original-source-id" data-troop-art-pack="'+esc(a.pack)+'" src="'+a.src+'" alt="'+esc(t.name)+'" draggable="false">':'';
 }
 // Combat is the visual authority. Existing exact idle images use the same
 // originalModel source as battle; other units use the native combat atlas.
 // Source catalogue icons remain references only, never a combat-art fallback.
 function nlCombatTroopIllustration(t,cls=''){
  const role=MOBILE_TROOP_ROLES[t.type];
  return role?'<canvas class="nl-combat-troop-preview '+esc(cls)+'" width="160" height="160" data-combat-preview-id="'+esc(t.id)+'" data-combat-preview-role="'+esc(role)+'" role="img" aria-label="'+esc(t.name)+'"></canvas>':'<span class="rc-b03-art-missing '+esc(cls)+'" title="Chưa có model Combat" aria-label="Chưa có model Combat">—</span>';
 }
 // Featured art uses the verified native master crop, otherwise the existing
 // Combat preview. Catalogue references never become master-derived art.
 function nlDisplayTroopIllustration(t,cls=''){
  const a=window.__NL_TROOP_DISPLAY_IMAGE__?.(t.id);
  return a?.sourceId===String(t.id)?'<img class="nl-troop-display-art '+esc(cls)+'" data-display-troop-id="'+esc(t.id)+'" data-troop-art-binding="'+esc(a.binding)+'" data-troop-art-model="'+esc(a.modelId)+'" data-troop-art-pack="'+esc(a.pack)+'"'+(a.masterSha256?' data-display-master-sha256="'+esc(a.masterSha256)+'"':' data-display-derivative-sha256="'+esc(a.sourceDerivativeSha256)+'"')+' data-display-sha256="'+esc(a.sha256)+'" src="'+a.src+'" alt="'+esc(t.name)+'" draggable="false">':'';
 }
 function nlFeaturedTroopIllustration(t,cls=''){
  return nlDisplayTroopIllustration(t,cls)||nlCombatTroopIllustration(t,cls);
 }
 function nlUnifiedTroopIllustration(t,cls=''){
  return nlExactTroopIllustration(t,cls)||nlCombatTroopIllustration(t,cls);
 }
 function nlA02CardArt(t,role){
  // One visual per card; only records without Combat roles use catalogue reference images.
  const portrait=role?'':nlA02Portrait(t)||nlExactTroopIllustration(t,'nl-a02-source-portrait');
  const art=role?'<canvas class="nl-a02-mini-sprite" width="128" height="128" data-premium-troop="'+esc(role)+'" data-a02-troop-id="'+esc(t.id)+'" role="img" aria-label="'+esc(t.name)+'"></canvas><span class="nl-a02-no-art nl-a02-unavailable">Chưa có sprite</span>':portrait||'<span class="nl-a02-no-art">Chưa có hình</span>';
  return '<span class="nl-a02-card-art" data-a02-card-art-id="'+esc(t.id)+'" data-a02-has-portrait="'+(portrait?'1':'0')+'">'+art+'</span>';
 }
 function nlA02Parade(t,role,detail=false){
  const display=nlDisplayTroopIllustration(t,'nl-a02-source-portrait'),original=nlExactTroopIllustration(t,'nl-a02-source-portrait'),portrait=display||original||(role?nlCombatTroopIllustration(t,'nl-a02-source-portrait'):nlA02Portrait(t)),pose=detail?'idle':nlA02Pose;
  return '<div class="nl-a02-parade'+(detail?' nl-a02-parade-detail':'')+'" data-a02-preview-id="'+esc(t.id)+'"><figure class="nl-a02-identity">'+
   '<div class="nl-a02-identity-art">'+(portrait||'<span class="nl-a02-no-art">Chưa có ảnh nguồn</span>')+'</div><figcaption>'+esc(t.name)+'</figcaption><small>'+(display?(window.__NL_TROOP_DISPLAY_IMAGE__?.(t.id)?.binding==='master-display-id'?'Ảnh gốc · Idle':'HD · Idle'):original?'Chibi gốc đúng ID':role?'Model Combat':portrait?'Ảnh nguồn tham chiếu':'Chưa có ảnh nguồn')+'</small></figure>'+
   '<div class="nl-a02-parade-scene">'+(role?'<canvas class="nlh-stage-troop '+(detail?'nl-a02-detail-squad':'nl-a02-squad')+'" width="'+(detail?420:560)+'" height="'+(detail?260:280)+'" data-premium-troop="'+esc(role)+'" data-a02-troop-id="'+esc(t.id)+'" data-nl-a02-pose="'+esc(pose)+'" role="img" aria-label="'+esc('Duyệt binh '+t.name)+'"></canvas>':'')+
   '<span class="nl-a02-art-note">'+(role?'Đang nạp chibi…':'Chưa có sprite thủy quân')+'</span></div></div>';
 }

function mobileTroopPanel(){
 heroId=mobileSelectedHero(heroId);
 const active=mobileTroopAssigned(heroId),hero=HEROES[heroId]||{},gameHero=game.hero[heroId];
 const query=mobileTextKey(mobileTroopSearch);
 const matches=MOBILE_TROOP_ROWS.filter(t=>(mobileTroopType==='all'||String(t.type)===mobileTroopType)&&(!query||mobileTextKey([t.name,t.typeName,t.id,t.desc||''].join(' ')).includes(query)));
 const per=7,pgCount=Math.max(1,Math.ceil(matches.length/per));mobileTroopPage=clamp(mobileTroopPage,0,pgCount-1);
 const pick=MOBILE_TROOP_ROWS.find(t=>t.id===nlA02Preview)||active||MOBILE_TROOP_PLAYABLE.find(t=>mobileHeroTroopAllowed(heroId,t.type))||MOBILE_TROOP_PLAYABLE[0];
 if(!pick)return pane('mobile-troops','Doanh Trại','<p>Chưa có dữ liệu binh chủng.</p>');
 const role=MOBILE_TROOP_ROLES[pick.type]||'',on=active?.id===pick.id,canTrade=MOBILE_TROOP_SELECTABLE.has(pick.id),quote=canTrade?mobileTroopChoice(heroId,pick.id):null;
 const heroArt=window.__NL_HERO_SHOWCASE_ART__?.(heroId)||{},heroSrc=heroArt.portrait||heroArt.character||heroArt.splash||'';
 const current=armyProfile(heroId),enlistQuote=nlA02EnlistQuote(),militiaQuote=nlA02MilitiaQuote(),reserveCap=enlistQuote.cap;
  const garrisonGain=gameHero?Math.max(0,Math.min(160,game.reserve,heroCap(heroId)-gameHero.troops)):0;
 const heroOptions=(window.__NL_RENDER_ROSTER_OPTIONS__?.(game.roster,heroId,id=>HEROES[id]?.name||id)??game.roster.map(id=>'<option value="'+esc(id)+'" '+(id===heroId?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join(''));
 const typeOptions=[['all','Tất cả'],['1','Bộ'],['2','Thương'],['3','Kỵ'],['4','Cung'],['5','Mưu sĩ'],['6','Thuyền nhỏ'],['7','Thuyền vừa'],['8','Thuyền lớn']].map(([id,name])=>'<option value="'+id+'" '+(mobileTroopType===id?'selected':'')+'>'+name+'</option>').join('');
 const highest=nlA02Fields.map(([key,label])=>({key,label,rank:nlA02Grade(pick,key),n:Number(pick.stats?.[key])})).filter(x=>x.rank).sort((a,b)=>b.rank.length-a.rank.length||b.n-a.n).slice(0,3);
 const aura='<div class="nl-a02-aura" aria-hidden="true"></div>';
 const stage='<section class="nl-a02-stage" data-nl-a02-family="'+esc(role||'naval')+'">'+aura
  +'<div class="nl-a02-intro"><small>DUYỆT BINH · '+(on?'ĐANG DÙNG':'XEM TRƯỚC')+'</small><h3>'+esc(pick.name)+'</h3><p>'+esc(pick.typeName||'')+' · Bậc '+fmt(pick.tier)+'</p><div class="nl-a02-strengths">'+(highest.length?highest.map(x=>'<span>'+nlA02Badge(pick,x.key)+' '+x.label+'</span>').join(''):'<span>Chỉ số cân bằng cùng bậc</span>')+'</div><button type="button" data-nlc-a02-modal="detail">Hồ sơ & chuyển quân ›</button></div>'
  +nlA02Parade(pick,role)
  +'<aside class="nl-a02-logistics"><header>'+(heroSrc?'<img src="'+heroSrc+'" alt="">':'')+'<span><small>VÕ TƯỚNG</small><b>'+esc(hero.name||heroId)+'</b></span></header>'
  +'<p>Đang dùng <b>'+esc(current.name==='support'?'Hỗ trợ':current.name)+'</b></p><p>Quân dự bị <b>'+fmt(enlistQuote.reserve)+' / '+fmt(reserveCap)+'</b></p>'
  +'<div class="nl-a02-reserve-meter" role="progressbar" aria-label="Quân dự bị" aria-valuemin="0" aria-valuemax="'+reserveCap+'" aria-valuenow="'+enlistQuote.reserve+'"><i style="width:'+Math.min(100,Math.max(0,enlistQuote.reserve/Math.max(1,reserveCap)*100))+'%"></i></div>'
  +(enlistQuote.gain>0?'<p class="nl-a02-enlist-preview">Lượt này nhận <b>+'+fmt(enlistQuote.gain)+' / 300 quân</b></p>':'<p class="nl-a02-enlist-preview">Kho dự bị <b>Đã đầy</b></p>')
  +(enlistQuote.gain>0&&enlistQuote.gain<300?'<p class="nl-a02-enlist-notice">Kho gần đầy — vẫn thu đủ 600 Bạc + 450 Lương.</p>':'')
  +'<p>Quân của tướng <b>'+fmt(gameHero?.troops||0)+' / '+fmt(gameHero?heroCap(heroId):0)+'</b></p><div class="nl-a02-hero-meter" role="progressbar" aria-label="Quân của tướng" aria-valuemin="0" aria-valuemax="'+(gameHero?heroCap(heroId):0)+'" aria-valuenow="'+(gameHero?.troops||0)+'"><i style="width:'+Math.min(100,Math.max(0,(gameHero?.troops||0)/Math.max(1,gameHero?heroCap(heroId):0)*100))+'%"></i></div>'
  +'<div class="nl-a02-army-actions"><button type="button" class="nl-a02-enlist-open" data-nlc-a02-modal="enlist" '+(enlistQuote.allowed?'':'disabled')+'>'+(enlistQuote.gain<=0?'Kho quân đã đầy':!enlistQuote.paid?'Thiếu Bạc/Lương':'Chiêu binh +'+fmt(enlistQuote.gain)+' · 600 Bạc / 450 Lương')+'</button>'
  +'<button type="button" class="nl-a02-militia" data-nlc-action="claim-militia" title="Nghĩa Binh miễn phí; hạn mức 2 lượt × 80 quân mỗi ngày là mô phỏng của Mưu Định Tam Quốc." '+(militiaQuote.allowed?'':'disabled')+'>'+(militiaQuote.remaining<=0?'Nghĩa Binh · Hết lượt':militiaQuote.gain<=0?'Nghĩa Binh · Kho đầy':'Nghĩa Binh +'+fmt(militiaQuote.gain)+' ('+militiaQuote.remaining+'/2)')+'</button>'
  +btn('prepare-garrison',heroId,garrisonGain>0?'Cấp +'+fmt(garrisonGain)+' cho tướng':gameHero&&gameHero.troops>=heroCap(heroId)?'Tướng đã đủ quân':!game.reserve?'Không có quân dự bị':'Chưa thể cấp quân',!!battle||!gameHero||garrisonGain<=0)
  +'</div><button type="button" data-nlc-a02-modal="traits">Đặc tính binh chủng ›</button></aside>'
  +'<section class="nlux-army-axis"><h4>HỆ SỐ BINH CHỦNG</h4>'+nlA02Fields.map(([key,label],i)=>{const rank=nlA02Grade(pick,key);return '<div data-a02-axis="'+(i<3?'attack':'defense')+'" data-a02-grade="'+esc(rank)+'"><small>'+esc(label)+'</small><b>'+esc(String(pick.stats?.[key]??'—'))+'</b></div>';}).join('')+'</section><div class="nl-a02-pose">'+[['idle','Đứng chờ'],['attack','Tấn công'],['hit','Trúng đòn']].map(([id,name])=>'<button type="button" data-nlc-a02-pose="'+id+'" aria-pressed="'+(nlA02Pose===id)+'" '+(role?'':'disabled')+'>'+name+'</button>').join('')+'</div></section>';
 const cards=matches.slice(mobileTroopPage*per,mobileTroopPage*per+per).map(t=>{
  const tRole=MOBILE_TROOP_ROLES[t.type]||'',isCurrent=active?.id===t.id,isPick=pick.id===t.id,playable=MOBILE_TROOP_SELECTABLE.has(t.id);
  const top=nlA02Fields.map(([key])=>({key,g:nlA02Grade(t,key)})).filter(x=>x.g).sort((a,b)=>b.g.length-a.g.length)[0];
  return '<button type="button" class="nl-a02-card '+(isPick?'is-picked ':'')+(isCurrent?'is-current ':'')+'" data-nlc-a02-preview="'+esc(t.id)+'" aria-pressed="'+isPick+'" title="'+esc(t.name+' · '+(t.desc||t.typeName))+'">'
  +nlA02CardArt(t,tRole)
  +'<span class="nl-a02-card-label"><b>'+esc(t.name)+'</b><small>'+esc(t.typeName||'')+' · Bậc '+fmt(t.tier)+'</small>'
  +((top||isCurrent||!playable)?'<span class="nl-a02-card-status">'+(top?nlA02Badge(t,top.key):'')+(isCurrent?'<em class="nl-a02-current-label">Đang dùng</em>':!playable?'<em>Tham khảo</em>':'')+'</span>':'')+'</span></button>';
 }).join('');
 const catalog='<section class="nl-a02-catalog"><header><strong>BINH CHỦNG</strong><label>Võ tướng <select data-nlc-hero aria-label="Chọn võ tướng">'+heroOptions+'</select></label><label>Phân loại <select data-nlc-mobile-troop-type aria-label="Phân loại binh chủng">'+typeOptions+'</select></label><label class="nl-a02-search">Tìm kiếm <input data-nlc-mobile-troop-search placeholder="Tên, loại hoặc ID" value="'+esc(mobileTroopSearch)+'"></label>'+btn('mobile-troop-page','prev','‹',mobileTroopPage===0)+'<span>'+fmt(mobileTroopPage+1)+'/'+fmt(pgCount)+'</span>'+btn('mobile-troop-page','next','›',mobileTroopPage>=pgCount-1)+'</header><div class="nl-a02-roster">'+cards+'</div><footer>'+fmt(matches.length)+' / '+fmt(MOBILE_TROOP_ROWS.length)+' hồ sơ · '+fmt(MOBILE_TROOP_PLAYABLE.length)+' bộ chiến · <span title="Hạng S/SS/SSS biểu thị tương quan chỉ số cùng bậc, không cộng sức mạnh">Hạng theo bậc ⓘ</span></footer></section>';
 const nlA02EnlistDialog='<div class="nl-a02-overlay"><div class="nl-a02-detail-window nl-a02-enlist-window" role="dialog" aria-modal="true" aria-label="Xác nhận tuyển quân"><header><div><small>QUÂN NHU · QUYẾT TOÁN</small><h3>Xác nhận chiêu binh</h3></div><button type="button" data-nlc-a02-close="1">Đóng ✕</button></header><div class="nl-a02-enlist-review">'
  +'<p>Chiêu binh bổ sung vào <b>kho dự bị</b>; loại binh chủng chọn riêng cho tướng.</p>'
  +'<div class="nl-a02-enlist-facts"><div><small>Quân dự bị hiện có</small><strong>'+fmt(enlistQuote.reserve)+' / '+fmt(reserveCap)+'</strong></div><div><small>Thực nhận</small><strong class="nl-a02-enlist-gain">+'+fmt(enlistQuote.gain)+' quân</strong></div><div><small>Sau tuyển</small><strong>'+fmt(enlistQuote.reserve+enlistQuote.gain)+' / '+fmt(reserveCap)+'</strong></div><div><small>Phí mỗi lần (cố định)</small><strong>600 Bạc + 450 Lương</strong></div></div>'
  +(enlistQuote.gain>0&&enlistQuote.gain<300?'<p class="nl-a02-enlist-alert" role="note">Kho gần đầy: chỉ còn '+fmt(enlistQuote.gain)+' chỗ trống. Nếu xác nhận, vẫn trừ đủ 600 Bạc và 450 Lương.</p>':'<p>Mỗi lượt nhận tối đa 300 quân. Không giới hạn số lượt trong ngày; phụ thuộc kho và tài nguyên.</p>')
  +'<p>Đang có '+fmt(game.silver)+' Bạc · '+fmt(game.grain)+' Lương.</p><footer class="nl-a02-enlist-confirm-actions"><button type="button" data-nlc-a02-close="1">Quay lại</button>'+btn('prepare-enlist','','Xác nhận tuyển +'+fmt(enlistQuote.gain)+' quân',!enlistQuote.allowed)+'</footer></div></div></div>';
 const modal=nlA02Modal==='enlist'?nlA02EnlistDialog:nlA02Modal?'<div class="nl-a02-overlay"><div class="nl-a02-detail-window" role="dialog" aria-modal="true" aria-label="Hồ sơ quân vụ"><header><div><small>HỒ SƠ QUÂN VỤ</small><h3>'+esc(nlA02Modal==='traits'?'Đặc tính đang sử dụng':pick.name)+'</h3></div><button type="button" data-nlc-a02-close="1">Đóng ✕</button></header>'
  +(nlA02Modal==='traits'?'<p class="nl-a02-trait-note">Đặc tính áp dụng cho binh chủng tướng đang sử dụng, không phải binh chủng xem trước.</p><div class="nl-a02-trait-rows">'+mobileTraitPanel()+'</div>'
   :'<div class="nl-a02-detail-grid"><div class="nl-a02-detail-art">'+nlA02Parade(pick,role,true)+'</div><div class="nl-a02-metrics"><h4>Sở trường chiến đấu</h4>'+nlA02Stats(pick)+'<p>Bạo kích '+(Number(pick.stats?.critical||0)*100).toLocaleString('vi-VN')+'% · Phản kích '+(Number(pick.stats?.strikeBack||0)*100).toLocaleString('vi-VN')+'%</p><p class="nl-a02-desc">'+esc(pick.desc||pick.typeName||'')+'</p></div></div><section class="nl-a02-gates"><b>ĐIỀU KIỆN CHUYỂN QUÂN</b><span>'+(quote?.quote?(quote.quote.operation==='switch'?'Đổi dòng đã lưu · Miễn phí':'Trùng tu riêng dòng · 5–20 Vàng/lượt'):'Không có giao dịch chuyển quân cho hồ sơ này')+'</span><span>'+(quote?.quote?'Không trừ tài nguyên khi xem trước':'')+'</span><span>'+esc(quote?.active?'Đang sử dụng':quote?.reasons?.join(' · ')||'')+'</span></section><footer class="nl-a02-modal-actions">'+(quote?mobileTroopSlotButtons(heroId,false):MOBILE_TROOP_TRIAL_IDS.has(pick.id)?btn('mobile-troop-trial',pick.id,'Diễn võ',!troopTrialReady(pick.id)):'<span>Chỉ tham khảo</span>')+'</footer>')+'</div></div>':'';
 const body='<div class="nl-rc-barracks-layout nl-a02-layout"><header class="nl-rc-barracks-heading"><div><small>QUÂN VỤ HOÀNG GIA</small><h2>Doanh Trại</h2><span>Duyệt binh · chuyển quân · quản lý quân dự bị</span></div><button class="gold-button" data-nl-army-commander="1">Thống Soái · Tinh Nhuệ</button></header>'+stage+catalog+modal+'</div>';
 return pane('mobile-troops','Doanh Trại · '+MOBILE_TROOP_ROWS.length+' hồ sơ',body);
}

let mobileEliteForcePage=0,mobileEliteForceId=String(MOBILE_ELITE.forces[0].id),mobileEliteAppearanceId=String(MOBILE_ELITE.forces[0].appearances[0].id),mobileEliteHeroId='';
function mobileEliteMaterialShortages(costs){
 return (costs||[]).map(x=>({...x,missing:Math.max(0,x.quantity-mobileEliteInventoryCount(x.id))})).filter(x=>x.missing>0);
}
function mobileEliteBuyButtons(costs){
 return mobileEliteMaterialShortages(costs).map(x=>{
  const entry=NL_ITEM_CATALOGUE.items.find(item=>item.id===mobileEliteItemId(x.id)),unit=nat(entry?.acquisitionRule?.shopCost?.silver),price=unit*x.missing;
  return btn('mobile-elite-buy',x.id+':'+x.missing,'Mua '+esc(x.name||MOBILE_ELITE_MATERIAL_NAMES[x.id])+' ×'+fmt(x.missing)+' · '+fmt(price)+' Bạc',!!battle||!price||game.silver<price);
 }).join('');
}
let eliteUiTab='overview',eliteUiSkill=0;
// E01.1: read-only contextual windows; no additional save state.
// Exact source identity, not a display-name lookup. Never borrow a mismatched icon.
function mobileSourceIcon(kind,id,filename){
 const pack=window.__NL_PREMIUM_ICONS__||{},refs=kind==='troop'?pack.troopIconRefs:pack.eliteSkillIconRefs;
 if(!filename||refs?.[String(id)]!==filename)return '';
 const ref=pack.sourceIconFileRefs?.[filename];
 return (ref&&pack[ref[0]]?.[ref[1]])||pack.sourceIconExtra?.[filename]||'';
}
function mobileEliteSkillIcon(appearanceId,pos,skill){
 const key=String(appearanceId)+':'+pos,src=mobileSourceIcon('eliteSkill',key,skill?.icon);
 return src?'<img class="nl-source-skill-icon" data-source-icon-id="'+esc(key)+'" data-source-icon-file="'+esc(skill.icon)+'" src="'+src+'" alt="">':'';
}
function mobileEliteSkillPanel(id,appearance,only=null){
 const ranks=mobileEliteSkillLevels(id),level=mobileEliteLevel(id);
 return appearance.skills.map((skill,pos)=>{
  if(only!==null&&pos!==only)return '';
  const current=ranks[pos],quote=mobileEliteSkillQuote(id,pos),currentText=current?skill.levels[current-1]:'Chưa mở cấp kỹ năng';
  const costs=quote?.costs||[],can=!!quote&&level>=quote.requiredEliteLevel&&mobileEliteCanPayMaterials(costs),shortage=mobileEliteBuyButtons(costs);
  const materials=costs.map(x=>esc(x.name)+' ×'+fmt(x.quantity)).join(' · ')||'Không cần vật liệu';
  const skillButton=quote?btn('mobile-elite-skill-upgrade',id+':'+pos,'Nâng Lv'+quote.next+' · cần Tinh Nhuệ Lv'+quote.requiredEliteLevel,!!battle||!can):'<small>Đã đạt tối đa</small>';
  return '<div class="elite-skill-card"><header><b>'+mobileEliteSkillIcon(id,pos,skill)+esc(skill.name)+'</b><span>Lv '+current+'/'+skill.levels.length+'</span></header><p class="elite-skill-excerpt" title="'+esc(currentText)+'">'+esc(currentText)+'</p>'+(quote?'<small>Cần Tinh Nhuệ Lv '+quote.requiredEliteLevel+' · '+materials+'</small>':'')+'<div class="elite-inline-actions"><button type="button" data-elite-dialog-open="skill">Xem đầy đủ</button>'+skillButton+shortage+'</div></div>';
 }).join('');
}
function mobileElitePanel(legacyBody=''){
 const s=state();mobileEliteSettleTimers();
 mobileEliteHeroId=mobileSelectedHero(mobileEliteHeroId);
 if(!MOBILE_ELITE_FORCES.has(mobileEliteForceId)){mobileEliteForceId=String(MOBILE_ELITE.forces[0].id);mobileEliteAppearanceId=String(MOBILE_ELITE.forces[0].appearances[0].id);}
 let force=MOBILE_ELITE_FORCES.get(mobileEliteForceId);
 if(!force.appearances.some(x=>String(x.id)===mobileEliteAppearanceId))mobileEliteAppearanceId=String(force.appearances[0].id);
 let appearance=MOBILE_ELITE_APPEARANCES.get(mobileEliteAppearanceId)?.appearance;
 const hall=nat(game.nlCity?.levels?.nl_city_hall),quote=mobileEliteUpgradeQuote(appearance.id),level=mobileEliteLevel(appearance.id),pending=s.mobileElitePending[appearance.id];
 const selected=mobileEliteAssigned(mobileEliteHeroId),role=MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[appearance.id],roleType=MOBILE_ELITE_ROLE_TYPES[role];
 const stats=MOBILE_ELITE.levelStats[appearance.id]||[],activeStats=stats[Math.max(0,level-1)],nextStats=stats[Math.min(19,level)];
 const costText=q=>q?.kind==='UNLOCK'?'Mở khóa · '+fmt(q.material.quantity)+' Quỷ Cốc Thư':q?.kind==='UPGRADE'?'Lv'+q.from+' → Lv'+q.to+' · '+fmt(q.material.quantity)+' Quỷ Cốc Thư':q?.kind==='PENDING'?'Đang nâng Lv'+q.from+' → Lv'+q.to:'Đã đạt Lv20';
 const pendingText=pending?' · còn '+fmt(Math.max(0,Math.ceil((pending.readyAt-Date.now())/60000)))+' phút':'';
 const qCost=quote?.material?[quote.material]:[];
 const quoteMaterial={id:quote?.material?.id||'mat_63',name:MOBILE_ELITE_MATERIAL_NAMES[quote?.material?.id||'mat_63'],quantity:quote?.material?.quantity||0};
 const upgradeReady=quote&&quote.kind!=='PENDING'&&quote.gate?.ready&&mobileEliteCanPayMaterials([quote.material]);
 const upgradeLabel=quote?.kind==='PENDING'?'Đang nghiên cứu'+pendingText:quote?costText(quote)+' · '+fmt(quote.timeMinutes)+' phút':'Đã đạt giới hạn';
 const upgradeButton=quote&&quote.kind!=='PENDING'?btn('mobile-elite-upgrade',appearance.id,quote.kind==='UNLOCK'?'Mở khóa Lv1':'Nâng lên Lv'+quote.to,!!battle||!upgradeReady):'';
 const shortages=mobileEliteBuyButtons(qCost);
 const resetQuote=nlItemConsumableApi.quoteEliteReset(game,appearance.id),resetOwned=nat(game.nlItemsV1?.stacks?.['mobile-vng-item-856']);
 const resetRow=resetQuote?row('Giải Giáp Điền Lệnh','Hoàn trả '+Object.entries(resetQuote.refund).map(([id,qty])=>(MOBILE_ELITE_MATERIAL_NAMES[id.replace('mobile-vng-item-','')]||id)+' ×'+fmt(qty)).join(' · ')+' · Có '+resetOwned+' lệnh',btn('mobile-elite-reset',appearance.id,'Giải giáp',!!battle||!resetOwned)):'';

 const forceRows=pages(MOBILE_ELITE.forces,mobileEliteForcePage,f=>row(f.name,f.camp+' · '+f.appearances.length+' ngoại hình · '+mobileEliteGateLabel(Math.min(...f.appearances.map(a=>a.openLevel))),
  btn('mobile-elite-force',String(f.id),String(f.id)===mobileEliteForceId?'Đang chọn':'Chọn')),'mobile-elite-force-page');
 const appearanceOptions=force.appearances.map(a=>'<option value="'+esc(a.id)+'" '+(String(a.id)===mobileEliteAppearanceId?'selected':'')+'>'+esc(a.name)+' · '+esc(a.troopType||'')+'</option>').join('');
 const heroOptions=(window.__NL_RENDER_ROSTER_OPTIONS__?.(game.roster.filter(id=>owned(id)),mobileEliteHeroId,id=>HEROES[id]?.name||id)??game.roster.filter(id=>owned(id)).map(id=>'<option value="'+esc(id)+'" '+(id===mobileEliteHeroId?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join(''));
 const modeOptions=[['same','Cùng nước ×1'],['quan','Quần ×1,5'],['diff','Khác nước ×2']].map(([id,label])=>'<option value="'+id+'" '+(s.mobileEliteNationMode===id?'selected':'')+'>'+label+'</option>').join('');
 const currentStats=activeStats?Object.entries({leaderAtk:'Công Chỉ Huy',leaderDef:'Thủ Chỉ Huy',strengthAtk:'Công Võ',strengthDef:'Thủ Võ',intellectAtk:'Công Trí',intellectDef:'Thủ Trí'}).map(([key,label])=>label+' '+fmt(activeStats[key])).join(' · '):'Chưa mở cấp';
 const nextPreview=level<20&&nextStats?'Tiếp theo Lv'+(level+1)+': '+Object.entries({leaderAtk:'C.C',strengthAtk:'V.C',intellectAtk:'M.C',leaderDef:'C.P',strengthDef:'V.P',intellectDef:'M.P'}).map(([key,label])=>label+' '+fmt(nextStats[key])).join(' · '):'';
 const selectedRole=mobileEliteForceRole(mobileEliteHeroId),compatible=selectedRole===role&&mobileHeroTroopAllowed(mobileEliteHeroId,roleType);
 const assignLabel=selected?.id===appearance.id?'Đang dùng':selected?'Thay Tinh Nhuệ':'Gán cho tướng';
 const assignAction=selected?.id===appearance.id?btn('mobile-elite-unassign',mobileEliteHeroId,'Gỡ tướng',!!battle):btn('mobile-elite-assign',appearance.id,assignLabel,!!battle||!mobileEliteCanAssign(mobileEliteHeroId,appearance.id));
 const materialWallet=Object.entries(MOBILE_ELITE_MATERIAL_NAMES).map(([id,name])=>row(name,'Trong kho: '+fmt(mobileEliteInventoryCount(id))+' · Giá mua mô phỏng 12 Bạc/đơn vị',btn('mobile-elite-buy',id+':10','Mua ×10 · 120 Bạc',!!battle||game.silver<120))).join('');
 const iconFor=name=>window.__NL_PREMIUM_ICONS__?.elite?.[name]||'';
 const cardIcon=(name)=>iconFor(name)?'<img src="'+iconFor(name)+'" alt="">':'<span class="elite-emblem">◆</span>';
 const pageSize=4,forcePageCount=Math.max(1,Math.ceil(MOBILE_ELITE.forces.length/pageSize));
 mobileEliteForcePage=clamp(mobileEliteForcePage,0,forcePageCount-1);
 const forceCards=MOBILE_ELITE.forces.slice(mobileEliteForcePage*pageSize,(mobileEliteForcePage+1)*pageSize).map(f=>{
   const a=f.appearances[0],gate=Math.min(...f.appearances.map(x=>x.openLevel)),active=String(f.id)===mobileEliteForceId;
   const preview=f.name+' · '+f.camp+' · '+f.appearances.length+' ngoại hình · '+mobileEliteGateLabel(gate)+'\n'+f.appearances.map(x=>x.name+' · '+(x.troopType||'')+' · Lv '+mobileEliteLevel(x.id)+'/20').join('\n');
   return '<button type="button" class="elite-force-card '+(active?'active':'')+'" data-nlc-action="mobile-elite-force" data-nlc-id="'+esc(f.id)+'" aria-pressed="'+active+'" title="'+esc(preview)+'">'+cardIcon(a.name)+'<span><b>'+esc(f.name)+'</b><small>'+esc(f.camp)+' · '+(!mobileEliteGate(gate).ready?mobileEliteGateLabel(gate):'Có thể mở')+'</small></span></button>';
 }).join('');
 const tabs=[['overview','Tổng quan'],['skills','Kỹ năng'],['materials','Vật liệu'],['command','Chỉ huy']];
 if(!legacyBody&&eliteUiTab==='command')eliteUiTab='overview';
 const tabBar=tabs.filter(([k])=>k!=='command'||legacyBody).map(([k,label])=>'<button type="button" data-nlc-action="mobile-elite-tab" data-nlc-id="'+k+'" aria-pressed="'+(k===eliteUiTab)+'" class="'+(k===eliteUiTab?'active':'')+'">'+label+'</button>').join('');
 const statFields=Object.entries({leaderAtk:'Công Chỉ Huy',leaderDef:'Thủ Chỉ Huy',strengthAtk:'Công Võ',strengthDef:'Thủ Võ',intellectAtk:'Công Trí',intellectDef:'Thủ Trí'});
 // C04-R1: preserve source exact coefficients, expose read-only current/next values.
 const c04StatSource=level&&activeStats?activeStats:nextStats;
 const c04Peak=keys=>{
  const values=keys.map(k=>Number(c04StatSource?.[k])),high=Math.max(...values);
  return values.every(Number.isFinite)&&values.filter(v=>v===high).length===1?keys[values.indexOf(high)]:null;
 };
 const c04Peaks=[c04Peak(['leaderAtk','strengthAtk','intellectAtk']),c04Peak(['leaderDef','strengthDef','intellectDef'])].filter(Boolean);
 const statsGrid=statFields.map(([k,label])=>'<div class="rc-c04-stat '+(c04Peaks.includes(k)?'is-peak':'')+'" data-c04-stat="'+k+'" data-c04-current="'+(level&&activeStats?activeStats[k]:'')+'" data-c04-next="'+(level<20&&nextStats?nextStats[k]:'')+'" title="'+esc(label+' · hiện tại '+(level&&activeStats?fmt(activeStats[k]):'Chưa mở')+(level<20&&nextStats?' · cấp tiếp '+fmt(nextStats[k]):''))+'"><small>'+label+'</small><b>'+(level&&activeStats?fmt(activeStats[k]):'—')+'</b>'+(level<20&&nextStats&&(!level||!activeStats||nextStats[k]!==activeStats[k])?'<em>→ '+fmt(nextStats[k])+'</em>':'')+'</div>').join('');
 const c04Gate=mobileEliteGate(appearance.openLevel),c04BookCount=mobileEliteInventoryCount('mat_63'),c04BookNeed=quote?.material?.quantity||0;
 const c04GateChip=(key,name,have,need)=>'<span class="rc-c04-gate '+(need!==null&&have>=need?'ready':'locked')+'" data-c04-gate="'+key+'" data-c04-have="'+have+'" data-c04-need="'+(need===null?'unknown':need)+'" data-c04-ready="'+(need!==null&&have>=need?'1':'0')+'">'+name+' · '+(need===null?'Chưa xác định':need===0?'Không yêu cầu':'Lv '+fmt(have)+'/'+fmt(need))+'</span>';
 const c04MaterialLine=quote?.kind==='PENDING'?'Đang nâng cấp · '+fmt(Math.max(0,Math.ceil((quote.readyAt-Date.now())/60000)))+' phút còn lại':quote?'Quỷ Cốc Thư '+fmt(c04BookCount)+'/'+fmt(c04BookNeed)+' · '+fmt(quote.timeMinutes)+' phút · Hệ số ×'+mobileEliteMultiplier():'Đã đạt Lv20';
 const c04Conditions='<div class="rc-c04-conditions" data-c04-quote-kind="'+(quote?.kind||'MAX')+'" data-c04-quote-qty="'+c04BookNeed+'" data-c04-quote-time="'+(quote?.timeMinutes??0)+'"><div class="rc-c04-gates">'+c04GateChip('hall','Thành Chính',hall,c04Gate.hallRequired)+c04GateChip('commander','Chỉ huy',s.mobileCommanderLevel,c04Gate.commanderRequired)+'</div><small title="'+esc(c04MaterialLine)+'">'+esc(c04MaterialLine)+'</small></div>';
 const selectedHero=HEROES[mobileEliteHeroId]?.name||'Chọn tướng';
 const skillRanks=mobileEliteSkillLevels(appearance.id);
 eliteUiSkill=clamp(eliteUiSkill,0,appearance.skills.length-1);
 const skillTabs=appearance.skills.map((sk,i)=>'<button data-nlc-action="mobile-elite-skill-tab" data-nlc-id="'+i+'" class="'+(i===eliteUiSkill?'active':'')+'"><b>'+mobileEliteSkillIcon(appearance.id,i,sk)+esc(sk.name)+'</b><small>Lv '+skillRanks[i]+'/'+sk.levels.length+'</small></button>').join('');
 const overview='<div class="elite-section-label"><b>Sáu chỉ số nguồn</b><button type="button" data-elite-dialog-open="stats">Bảng 20 cấp ›</button></div><div class="elite-stat-grid">'+statsGrid+'</div>'+c04Conditions+'<div class="elite-upgrade"><div><small>Tiến độ Tinh Nhuệ</small><b>'+level+' / 20</b><div class="elite-progress"><i style="width:'+(level*5)+'%"></i></div><small title="'+esc(upgradeLabel)+'">'+esc(upgradeLabel)+'</small><button class="elite-text-button" type="button" data-elite-dialog-open="upgrade">Điều kiện & giá ›</button></div><div class="elite-actions">'+upgradeButton+'</div></div><div class="elite-assignment"><span><small>Đội quân · '+esc(selectedHero)+'</small><b>'+esc(compatible?'Tương thích · '+appearance.troopType:'Cần binh chủng '+appearance.troopType)+'</b></span>'+assignAction+'</div>';
 const materials='<div class="elite-material-list">'+materialWallet+'</div>'+resetRow;
 const assignedOther=Object.entries(s.mobileEliteAssigned||{}).find(([id,v])=>id!==mobileEliteHeroId&&String(v)===String(appearance.id)&&mobileEliteReservationValid(id,v));
 const body=eliteUiTab==='skills'?'<div class="elite-skill-tabs">'+skillTabs+'</div><div class="elite-skill-detail">'+mobileEliteSkillPanel(appearance.id,appearance,eliteUiSkill)+'</div>':eliteUiTab==='materials'?materials:eliteUiTab==='command'?legacyBody:overview;
 const dialog=(id,title,pages)=>'<dialog class="elite-dialog" data-elite-dialog="'+id+'"><header><h3>'+esc(title)+'</h3><button type="button" data-elite-dialog-close aria-label="Đóng">×</button></header><div class="elite-dialog-pages">'+pages.map((page,i)=>'<section data-elite-dialog-page="'+i+'" '+(i?'hidden':'')+'>'+page+'</section>').join('')+'</div>'+(pages.length>1?'<footer><button type="button" data-elite-dialog-step="-1">‹ Trước</button><span data-elite-dialog-counter>1 / '+pages.length+'</span><button type="button" data-elite-dialog-step="1">Sau ›</button></footer>':'')+'</dialog>';
 const chunk=(arr,n)=>Array.from({length:Math.ceil(arr.length/n)},(_,i)=>arr.slice(i*n,(i+1)*n));
 const statsPages=chunk(stats,5).map((group,p)=>'<table class="elite-full-stats"><thead><tr><th>Cấp</th>'+statFields.map(([,label])=>'<th>'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+group.map((r,i)=>'<tr class="'+(p*5+i+1===level?'active':'')+'"><td>'+ (p*5+i+1)+'</td>'+statFields.map(([k])=>'<td>'+fmt(r[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
 const levelPages=chunk(appearance.levels||[],5).map((group,p)=>'<table class="elite-full-stats"><thead><tr><th>Cấp</th><th>Quỷ Cốc Thư (gốc)</th><th>Thời gian tích lũy (phút)</th></tr></thead><tbody>'+group.map((r,i)=>'<tr><td>'+(p*5+i+1)+'</td><td>'+fmt(r.cost)+'</td><td>'+fmt(r.time)+'</td></tr>').join('')+'</tbody></table>');
 const skill=appearance.skills[eliteUiSkill],skillQuote=skill?mobileEliteSkillQuote(appearance.id,eliteUiSkill):null;
 const skillPages=skill?skill.levels.map((desc,i)=>'<div class="elite-dialog-copy"><small>Cấp '+(i+1)+(skillRanks[eliteUiSkill]===i+1?' · Đang dùng':'')+'</small><p>'+esc(desc)+'</p></div>'):[];
 const lore='<div class="elite-dialog-copy"><b>'+esc(force.name)+' · '+esc(appearance.name)+'</b><p>'+esc(appearance.desc||'Chưa có mô tả.')+'</p><p>'+esc(force.camp)+' · '+esc(appearance.troopType||'')+' · '+esc(mobileEliteGateLabel(appearance.openLevel))+'</p><p>'+force.appearances.length+' ngoại hình · '+appearance.skills.length+' kỹ năng</p></div>';
 const upgrade='<div class="elite-dialog-copy"><b>'+esc(upgradeLabel)+'</b><p>'+esc(mobileEliteGateLabel(appearance.openLevel))+' · Hiện tại: Thành Chính Lv '+hall+' / Chỉ huy Lv '+s.mobileCommanderLevel+' · Quỷ Cốc Thư trong kho: '+fmt(mobileEliteInventoryCount('mat_63'))+'</p><p>Hệ số nước: ×'+mobileEliteMultiplier()+' · Giá mua nguyên liệu: 12 Bạc/đơn vị.</p><p>'+esc(assignedOther?'Đang được '+(HEROES[assignedOther[0]]?.name||assignedOther[0])+' sử dụng.':selected?'Tinh Nhuệ đang dùng: '+selected.name:'Võ tướng chưa gán Tinh Nhuệ.')+'</p><p>'+esc(compatible?'Binh chủng tương thích.':'Binh chủng hiện tại: '+(selectedRole||'Chưa chọn')+' · Cần '+appearance.troopType)+'</p></div>';
 const dialogs=dialog('lore','Thông tin lực lượng',[lore])+dialog('stats','Chỉ số Tinh Nhuệ · '+appearance.name,statsPages.length?statsPages:['Chưa có dữ liệu.'])+dialog('upgrade','Điều kiện và bảng nâng cấp',[upgrade,...levelPages])+dialog('skill',skill?.name||'Kỹ năng',skillPages.length?skillPages:['Chưa có dữ liệu.']);
 const heroArt=window.__NL_HERO_SHOWCASE_ART__?.(mobileEliteHeroId)||{},scene=window.__NL_PREMIUM_SCENES__||{},portrait=heroArt.character||heroArt.portrait||heroArt.splash;
 const artClass=heroArt.character?'character':heroArt.portrait?'portrait':'splash';
 const heroVisual='<figure class="elite-hero-scene">'+(portrait?'<img class="elite-hero-art '+artClass+'" src="'+portrait+'" alt="'+esc(selectedHero)+'">':'')+'<div class="elite-hero-caption"><small>CHỦ TƯỚNG</small><h2>'+esc(selectedHero)+'</h2><span>'+esc(selected?'Đang dùng · '+selected.name:'Chưa trang bị Tinh Nhuệ')+'</span></div></figure>';
 const stageArt=iconFor(appearance.name),sceneArt=scene.battle||scene.city||'';
 const unitVisual='<figure class="nl-e-unit-art" data-c04-stage-id="'+esc(appearance.id)+'" data-c04-role="'+esc(role)+'">'+(sceneArt?'<img class="nl-e-unit-background" src="'+sceneArt+'" alt="">':'')+'<canvas class="nlh-stage-troop rc-c04-squad" width="480" height="370" data-premium-troop="'+esc(role)+'" data-c04-appearance-id="'+esc(appearance.id)+'" role="img" aria-label="'+esc('Chibi tinh nhuệ '+appearance.name)+'"></canvas>'+(stageArt?'<div class="rc-c04-crest" title="Huy hiệu '+esc(appearance.name)+'"><img src="'+stageArt+'" alt=""></div>':'')+'<figcaption>Chibi tinh nhuệ · '+esc(appearance.name)+'</figcaption></figure>';
 const title='<header class="nl-e-elite-heading"><div><small>'+esc(force.camp)+' · '+esc(appearance.troopType||'')+'</small><h3>'+esc(appearance.name)+'</h3><button type="button" data-elite-dialog-open="lore" class="elite-text-button">Thông tin lực lượng ›</button></div><div class="nl-e-rank"><span>Cấp Tinh Nhuệ</span><b>'+level+' / 20</b></div></header>';
 const gallery='<footer class="elite-art-gallery nl-e-gallery"><div class="elite-gallery-head"><b>Lực lượng ('+MOBILE_ELITE.forces.length+')</b><small>'+MOBILE_ELITE_APPEARANCES.size+' ngoại hình</small><div class="elite-force-pager">'+btn('mobile-elite-force-page','prev','‹',mobileEliteForcePage===0)+'<span>'+(mobileEliteForcePage+1)+' / '+forcePageCount+'</span>'+btn('mobile-elite-force-page','next','›',mobileEliteForcePage>=forcePageCount-1)+'</div></div><div class="elite-force-grid">'+forceCards+'</div></footer>';
 return '<section class="elite-workspace elite-art-workspace nl-e-elite nlc-pane" data-nlc-panel="mobile-elite" data-c04-force-id="'+esc(force.id)+'" data-c04-appearance-id="'+esc(appearance.id)+'" data-c04-hero-id="'+esc(mobileEliteHeroId)+'" data-c04-level="'+level+'"'+(sceneArt?' style="--nl-e-elite-scene:url(\''+sceneArt+'\')"':'')+'><header class="elite-top nl-e-banner"><div><small>QUÂN ĐOÀN TINH NHUỆ</small><h2>Thống Soái</h2><span>Chỉ huy tinh binh · Bày trận thiên hạ</span></div><div class="elite-top-controls"><label>Võ tướng<select data-nlc-elite-hero>'+heroOptions+'</select></label><label>Hệ số nước<select data-nlc-elite-mode>'+modeOptions+'</select></label><span class="elite-hall">Thành Chính <b>Lv '+hall+'</b></span></div></header><div class="elite-art-main nl-e-elite-main">'+heroVisual+'<article class="nl-e-elite-panel"><div class="nl-e-elite-visual">'+unitVisual+'<label class="elite-appearance-select">Ngoại hình<select data-nlc-elite-appearance>'+appearanceOptions+'</select></label></div><div class="nl-e-elite-controls">'+title+'<nav class="elite-tabs" aria-label="Chi tiết Tinh Nhuệ">'+tabBar+'</nav><div class="elite-tab-body" data-elite-tab="'+eliteUiTab+'">'+body+'</div></div></article></div>'+gallery+dialogs+'</section>';
}
// Hero screen: explicitly bind to selected hero, not Barracks' separate heroId.
const heroTroopPreview=new Map(),heroTroopTierView=new Map(),heroTroopPageView=new Map();
// C03-R1: a read-only stage projection of the exact native troop choice.
// Preview never buys, equips, saves or changes the combat resolver.
function heroTroopVisual(id){
 if(!owned(id))return null;
 const rows=MOBILE_TROOP_PLAYABLE.filter(t=>mobileHeroTroopAllowed(id,t.type)).sort((a,b)=>a.type-b.type||a.tier-b.tier||a.name.localeCompare(b.name,'vi'));
 if(!rows.length)return null;
 const active=mobileTroopAssigned(id),current=active||rows.find(t=>t.id===mobileTroopSourceId(game.troopModes?.[id]||HEROES[id]?.type));
 const pick=rows.find(t=>t.id===heroTroopPreview.get(id))||current||rows.find(t=>mobileTroopCanSelect(id,t.id))||rows[0];
 return pick?Object.freeze({id:pick.id,name:pick.name,tier:pick.tier,role:MOBILE_TROOP_ROLES[pick.type],active:pick.id===current?.id}):null;
}
window.__NL_HERO_TROOP_PREVIEW__=heroTroopVisual;
function heroTroopPanel(id){
 if(!owned(id))return '';
 const active=mobileTroopAssigned(id);
 const rows=MOBILE_TROOP_PLAYABLE.filter(t=>mobileHeroTroopAllowed(id,t.type)).sort((a,b)=>a.type-b.type||a.tier-b.tier||a.name.localeCompare(b.name,'vi'));
 if(!rows.length)return '<p>Chưa có binh chủng tương thích.</p>';
 const current=active||rows.find(t=>t.id===mobileTroopSourceId(game.troopModes?.[id]||HEROES[id]?.type));
 const pick=rows.find(t=>t.id===heroTroopPreview.get(id))||current||rows.find(t=>mobileTroopCanSelect(id,t.id))||rows[0];
 const choice=mobileTroopChoice(id,pick.id),q=choice.quote,on=choice.active,st=pick.stats,allowed=choice.allowed,reasons=choice.reasons.filter(x=>x!=='Đang dùng');
 const original=nlDisplayTroopIllustration(pick)||nlUnifiedTroopIllustration(pick);
 const opt=rows.map(t=>'<option value="'+esc(t.id)+'" '+(t.id===pick.id?'selected':'')+'>'+esc(t.name)+' · Bậc '+t.tier+(active?.id===t.id?' · Đang dùng':' · Tham khảo')+'</option>').join('');
 const stats=[['V.C','Võ công','strengthAtk'],['C.C','Chỉ huy công','leaderAtk'],['M.C','Mưu công','intellectAtk'],['V.P','Võ phòng','strengthDef'],['C.P','Chỉ huy phòng','leaderDef'],['M.P','Mưu phòng','intellectDef']];
 const deltaHtml=key=>{
  if(!current?.stats||!Number.isFinite(Number(current.stats[key]))||!Number.isFinite(Number(st[key])))return '';
  const delta=Math.round((Number(st[key])-Number(current.stats[key]))*1000)/1000;
  return delta===0?'':'<em class="nlh-ux-troop-delta" data-c03-delta="'+(delta>0?'up':'down')+'" aria-label="'+(delta>0?'Tăng ':'Giảm ')+Math.abs(delta)+'">'+(delta>0?'+':'')+delta+'</em>';
 };
 const tiers=[...new Set(rows.map(t=>t.tier))],tier=tiers.includes(heroTroopTierView.get(id))?heroTroopTierView.get(id):pick.tier;
 const tierRows=rows.filter(t=>t.tier===tier),pages=Math.max(1,Math.ceil(tierRows.length/6)),page=Math.max(0,Math.min(pages-1,heroTroopPageView.get(id)||0));
 const projection={assigned:state().mobileTroopAssigned,commander:state().mobileCommanderLevel,merit:nlAState().merit};
 const tierCards=tierRows.slice(page*6,page*6+6).map(t=>{
  const c=mobileTroopChoice(id,t.id,projection),original=nlFeaturedTroopIllustration(t),on=current?.id===t.id;
  return '<button type="button" class="nlh-ux-troop-card '+(t.id===pick.id?'selected':'')+'" data-vt-troop-card="'+esc(t.id)+'" data-vt-troop-owner="'+esc(id)+'" aria-pressed="'+(t.id===pick.id)+'">'+original+'<b>'+esc(t.name)+'</b><small>'+esc(t.typeName)+' <span class="rc-b03-card-state" data-c03-state="'+(on?'active':c.allowed?'switch':'reference')+'">'+(on?'✓ Đang dùng':c.allowed?'Đổi dòng':'Tham khảo')+'</span></small></button>';
 }).join('');
 const cards='<section class="nlh-ux-troop-list"><div class="nlh-ux-troop-tiers">'+tiers.map(t=>'<button type="button" data-vt-troop-tier="'+t+'" data-vt-troop-owner="'+esc(id)+'" aria-pressed="'+(tier===t)+'">Bậc '+t+'</button>').join('')+'</div><div class="nlh-ux-troop-cards">'+tierCards+'</div><div class="nlh-ux-troop-pager"><button type="button" data-vt-troop-page="-1" data-vt-troop-owner="'+esc(id)+'" '+(page===0?'disabled':'')+'>‹</button><span>'+(page+1)+'/'+pages+'</span><button type="button" data-vt-troop-page="1" data-vt-troop-owner="'+esc(id)+'" '+(page>=pages-1?'disabled':'')+'>›</button></div><details class="rc-b03-source-help"><summary>ⓘ Nguồn dữ liệu</summary><small>Nhóm theo bậc nguồn; chưa xác minh mọi quan hệ tiến hóa.</small></details></section>';
 const statStrong=(index)=>{
  const values=stats.slice(index<3?0:3,index<3?3:6).map(x=>Number(st[x[2]])||0),value=Number(st[stats[index][2]])||0;
  return value>0&&values.filter(v=>v>=value).length===1;
 };
 return '<section class="nl-hero-troop-picker rc-c03-panel" data-hero-troop-owner="'+esc(id)+'" data-c03-unit-id="'+esc(pick.id)+'" data-c03-tier="'+pick.tier+'">'+
 '<div class="nlh-section-head rc-c03-head"><span>Hai dòng quân</span><span class="rc-c03-count" title="'+rows.length+' hồ sơ tham khảo">'+rows.length+' hồ sơ</span></div>'+
 '<p class="rc-c03-active'+(mobileTroopSlotInfo(id)?' rc-b03-active-duplicate':'')+'">Đang dùng: <b>'+esc(active?.name||current?.name||'Binh chủng hiện tại')+'</b></p>'+mobileTroopSlotButtons(id,true)+
 '<aside class="nlh-ux-troop-browser">'+cards+'<details class="nlh-ux-troop-names"><summary>Tìm trong danh sách đầy đủ</summary><label class="rc-c03-selector">Chọn theo tên<select data-hero-troop-preview="'+esc(id)+'">'+opt+'</select></label></details></aside><section class="nlh-ux-troop-inspector"><div class="rc-b03-inspector-scroll">'+
 '<div class="nl-hero-troop-summary rc-c03-summary" data-c03-preview-id="'+esc(pick.id)+'">'+original+'<div><b>'+esc(pick.name)+'</b><small>'+esc(pick.typeName)+' · <span class="rc-b03-card-state" data-c03-state="'+(on?'active':allowed?'switch':'reference')+'">'+(on?'✓ Đang dùng':allowed?'Đổi dòng':'Tham khảo')+'</span></small></div><span class="rc-c03-tier">BẬC '+pick.tier+'</span></div>'+
 '<div class="nl-hero-troop-stats rc-c03-stats">'+stats.map(([abbr,label,key],index)=>'<div class="rc-c03-stat" data-c03-stat="'+key+'" data-c03-kind="'+(index<3?'attack':'defense')+'" data-c03-peak="'+(statStrong(index)?'1':'0')+'" title="'+esc(label)+'"><small>'+abbr+'<span>'+esc(label)+'</span></small><b>'+esc(String(st[key]))+'</b>'+deltaHtml(key)+'</div>').join('')+'</div>'+
 '<p class="rc-c03-description">'+esc(pick.desc||'')+'</p>'+

 (reasons.length?'<p class="nl-hero-troop-lock rc-c03-lock">'+esc(reasons.join(' · '))+'</p>':'')+
 '<details class="rc-b03-source-help rc-c03-note"><summary>ⓘ Cơ chế binh chủng</summary><small>Xem hồ sơ không phải mua quân. Trùng tu riêng dòng; giữ cũ hoặc nhận mới.</small></details></div>'+ 
 '<footer class="rc-b03-inspector-actions">'+
 '<p class="rc-c03-cost"><span>'+ (q.operation==='switch'?'Đổi dòng':'Trùng tu')+'</span><strong>'+(q.operation==='switch'?'Miễn phí':mobileTroopSlotInfo(id)?'5–20 Vàng/lượt':'Chưa đủ dữ liệu hai dòng')+'</strong></p>'+
 '<button class="nlh-button rc-c03-switch" data-hero-troop-confirm="'+esc(id)+'" data-hero-troop-id="'+esc(pick.id)+'" '+(!allowed?'disabled':'')+'>'+(on?'Đang dùng':allowed?'Đổi dòng':'Chỉ tham khảo')+'</button>'+
 '</footer></section></section>';
}
window.__NL_HERO_TROOP_VIEW__=heroTroopPanel;
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-vt-troop-owner]');if(!b||b.disabled)return;
 const id=b.dataset.vtTroopOwner;if(id!==game.heroDevelopment?.selectedHero||!owned(id))return;
 if(b.hasAttribute('data-vt-troop-card')){
  const t=MOBILE_TROOP_SELECTABLE.get(b.dataset.vtTroopCard);if(!t||!mobileHeroTroopAllowed(id,t.type))return;
  heroTroopPreview.set(id,t.id);heroTroopTierView.set(id,t.tier);
 }else if(b.hasAttribute('data-vt-troop-tier')){
  const tier=Number(b.dataset.vtTroopTier);if(!MOBILE_TROOP_PLAYABLE.some(t=>t.tier===tier&&mobileHeroTroopAllowed(id,t.type)))return;
  heroTroopTierView.set(id,tier);heroTroopPageView.set(id,0);
 }else if(b.hasAttribute('data-vt-troop-page'))heroTroopPageView.set(id,Math.max(0,(heroTroopPageView.get(id)||0)+Number(b.dataset.vtTroopPage)));
 else return;
 render();
});
document.addEventListener('change',e=>{
 const el=e.target;if(!el.matches?.('[data-hero-troop-preview]'))return;
 const id=el.dataset.heroTroopPreview,t=MOBILE_TROOP_SELECTABLE.get(el.value);
 if(id!==game.heroDevelopment?.selectedHero||!owned(id)||!t||!mobileHeroTroopAllowed(id,t.type))return;
 heroTroopPreview.set(id,t.id);heroTroopTierView.set(id,t.tier);heroTroopPageView.set(id,0);render();
});
document.addEventListener('click',e=>{
 const el=e.target.closest?.('[data-hero-troop-confirm]');if(!el||el.disabled)return;
 const id=el.dataset.heroTroopConfirm,tid=el.dataset.heroTroopId;
 if(id!==game.heroDevelopment?.selectedHero)return;
 if(mobileTroopCanSelect(id,tid)){heroTroopPreview.set(id,tid);mobileTroopChoose(id,tid);}
});
window.__NL_PREMIUM_ELITE_VIEW__=(legacy,id)=>{if(id&&owned(id))mobileEliteHeroId=id;return mobileElitePanel(legacy);};
document.addEventListener('click',e=>{
 const open=e.target.closest?.('[data-elite-dialog-open]'),close=e.target.closest?.('[data-elite-dialog-close]'),step=e.target.closest?.('[data-elite-dialog-step]');
 if(open){const d=open.closest('.elite-workspace')?.querySelector('dialog[data-elite-dialog="'+open.dataset.eliteDialogOpen+'"]');if(d&&!d.open)d.showModal();return;}
 if(close){close.closest('dialog')?.close();return;}
 if(step){const d=step.closest('dialog'),pages=[...d.querySelectorAll('[data-elite-dialog-page]')],i=pages.findIndex(p=>!p.hidden),next=clamp(i+Number(step.dataset.eliteDialogStep),0,pages.length-1);pages.forEach((p,j)=>p.hidden=j!==next);d.querySelector('[data-elite-dialog-counter]').textContent=(next+1)+' / '+pages.length;d.querySelector('[data-elite-dialog-step="-1"]').disabled=next===0;d.querySelector('[data-elite-dialog-step="1"]').disabled=next===pages.length-1;}
});
function troopPanel(){heroId=mobileSelectedHero(heroId);return pane('troops','Quân WEB cấp 4 · '+tier4.size,'<p>Nhánh WEB 2011 · yêu cầu 10 lần chuyển sinh, Tháp 40, Doanh Trại 4 · 300 Tướng Hồn + 5.000 Bạc.</p><select data-nlc-hero>'+(window.__NL_RENDER_ROSTER_OPTIONS__?.(game.roster,heroId,id=>HEROES[id]?.name||id)??game.roster.map(id=>'<option value="'+esc(id)+'" '+(id===heroId?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join(''))+'</select>'+pages(NL_C_TIER4,unitPage,t=>row(t.name,t.sourceName+' · '+t.familyName,btn('tier4',t.id,nlwB4Active(heroId)?.id===t.id?'Đang dùng':'Chuyển quân',!!battle||!owned(heroId)||floor()<40||nat(game.nlClassicWorldA4?.rebirth?.[heroId])<10||game.buildings.barracks<4||state().soul<300||game.silver<5000)),'unit-page'));}
window.__NL_TRIAL_HUB_VIEW__=()=>({completed:floor(),nativeFloors:NL_CONTENT_C_TOWER.nativeFloors,maxFloor:NL_CONTENT_C_TOWER.maxFloor,towerTries:Math.max(0,Number(game.activity?.towerTries)||0),soul:state().soul,arenaCredits:mobileArenaCredits(),arenaWins:nat(game.arenaWins)});
function towerPanel(){
 const completed=floor(),locked=completed<NL_CONTENT_C_TOWER.nativeFloors,done=completed>=NL_CONTENT_C_TOWER.maxFloor,
  next=locked?NL_CONTENT_C_TOWER.nativeFloors+1:Math.min(NL_CONTENT_C_TOWER.maxFloor,completed+1),plan=!locked&&!done?towerPlan(next):null,
  tries=game.activity?.towerTries||0,reward=plan?towerRewards(next):null;
 const roster=plan?plan.units.map(u=>esc(u.name)+' · '+esc(TOWER_ROLE_NAMES[u.role]||u.role)+' · '+esc(u.skill)).join('<br>'):'';
 const preview=plan?'<div class="nlc-tower-plan"><b>'+esc(plan.arcName)+' · '+esc(plan.rank)+'</b><small>'+esc(plan.doctrine)+' · PROJECT_SIMULATED</small><p>'+esc(plan.counterplay)+'</p><div class="nlc-tower-lineup">'+roster+'</div></div>':locked?'<div class="nlc-tower-plan"><b>Mở rộng từ tầng '+next+'</b><small>Hoàn thành 20 tầng gốc để mở tuyến mô phỏng đến tầng '+NL_CONTENT_C_TOWER.maxFloor+'. Dữ liệu phát sinh là mô phỏng, không phải hồ sơ tầng chính thức.</small></div>':row('Tháp đã chinh phục','Đã hoàn thành đủ '+NL_CONTENT_C_TOWER.maxFloor+' tầng.');
 const loot=reward?'<p class="nlc-tower-reward">Thưởng mô phỏng: Bạc +'+fmt(reward.silver)+' · Lương +'+fmt(reward.grain)+' · Uy danh +'+fmt(reward.prestige)+' · Tướng Hồn +'+fmt(reward.soul)+(plan.chapterBoss?' · thưởng Boss chương':'')+'</p>':'';
 const progress=locked?'Đã vượt '+completed+'/'+NL_CONTENT_C_TOWER.nativeFloors+' tầng gốc':`Đã vượt ${completed}/${NL_CONTENT_C_TOWER.maxFloor}`;
 return pane('tower','Tháp Thí Luyện · '+NL_CONTENT_C_TOWER.maxFloor+' tầng','<p>'+progress+' · lượt hôm nay '+tries+'/3 · Tướng Hồn '+state().soul+'</p>'+preview+loot+row(done?'Hoàn tất':locked?'Tầng '+NL_CONTENT_C_TOWER.nativeFloors+' → '+next:'Tầng '+next,locked?'Mở rộng sau khi vượt đủ 20 tầng gốc.':done?'Đã hoàn thành Tháp Thí Luyện.':'Đội hình '+plan.units.length+' quân · '+plan.aiStyle+' · PROJECT_SIMULATED',btn('tower','','Khiêu chiến',!!battle||locked||done||!tries)));
}
function sealPanel(part='both'){
 const s=state(),query=sealSearch.trim().toLocaleLowerCase('vi'),list=SEALS.filter(r=>[r.id,r.name,r.linkedFormation||'Ấn cơ bản',...r.attributes.map(a=>a.label)].join(' ').toLocaleLowerCase('vi').includes(query));
 sealPage=Math.max(0,Math.min(sealPage,Math.max(0,Math.ceil(list.length/4)-1)));
 let r=SEAL_BY_ID.get(sealId);if(!r||!list.some(x=>x.id===r.id))r=list[0]||SEALS[0];if(r)sealId=r.id;
 const eligible=sealReady(r),active=sealActive(r),level=sealLevel(s,r.id),rank=sealActivation(s,r.id),values=sealValue(r,s),byLabel=new Map(values.map(x=>[x.label,x]));
 if(!sealFrom||sealFrom<1)sealFrom=Math.max(1,level||1);if(!sealTo||sealTo<1)sealTo=Math.min(SEAL_MAX,(level||1)+1);
 sealFrom=clamp(Math.trunc(sealFrom),1,SEAL_MAX);sealTo=clamp(Math.trunc(sealTo),1,SEAL_MAX);
 const quote=sealQuote(sealFrom,sealTo),nextRank=rank+1,rankCost=sealActivationCost(nextRank),rankGain=sealActivationValue(r,nextRank)-sealActivationValue(r,rank);
 const unlock=r.linkedFormation?'Mở khi sở hữu '+r.linkedFormation+' · '+(eligible?'đã có trong danh mục trận pháp':'chưa có Trận pháp nguồn trong game'):'Ấn cơ bản · không cần trận pháp';
 const attrHtml=r.attributes.map(a=>a.kind==='fixedPercent'
  ?'<div class="nlc-seal-attr"><span>'+esc(a.label)+' <i>cố định</i></span><b>+'+fmt(a.fixed)+'%</b></div>'
  :'<div class="nlc-seal-attr"><span>'+esc(a.label)+' <i>Lv1 → Lv250</i></span><b>+'+fmt(a.series[0])+' → +'+fmt(a.series[249])+'</b><small>Hiện tại '+(level?'Lv'+level+' · +'+fmt(byLabel.get(a.label)?.value||0):'đang khóa')+'</small></div>').join('');
 const draft=gdr08DraftSelection(s),currentFormation=FORMATIONS[game.formation]?.name||'';
 const rows=pages(list,sealPage,x=>{const ok=sealReady(x),on=sealActive(x),lv=sealLevel(s,x.id),chosen=draft.includes(x.id),detail=on?'· Đang tác dụng':x.linkedFormation&&x.linkedFormation!==currentFormation?'· Cần '+x.linkedFormation:ok?'· Chưa tác dụng':'· Chưa có trận pháp';return row(x.name,'ID '+x.id+' · '+(x.linkedFormation||'Cơ bản')+' · '+(ok?'Lv '+lv+'/'+SEAL_MAX:'Khóa')+' '+detail,btn('select-seal',x.id,x.id===r.id?'Đang xem':'Chi tiết')+btn('gdr08-seal-toggle',x.id,chosen?'Bỏ':'Chọn',!!battle||!chosen&&!gdr08DraftLegal(s,[...draft,x.id],currentFormation)));},'seal-page');
 const activationText=rank<SEAL_ACTIVATION_MAX?'<p class="tiny">Bậc kế '+nextRank+'/'+SEAL_ACTIVATION_MAX+': mô phỏng +'+fmt(rankGain)+' tổng chỉ số · '+fmt(rankCost.chienTich)+' Chiến Tích.</p>'+btn('activate-seal',r.id,'Kích hoạt bậc '+nextRank,!!battle||!eligible||!level||s.chienTich<rankCost.chienTich):'<p class="tiny">Đã đạt tổng kích hoạt tối đa theo Wiki: +'+fmt(r.activation.maxTotal)+'.</p>';
 const upgradeDisabled=!!battle||!eligible||!level||sealFrom!==level||sealTo<=level||s.chienTich<quote.chienTich||s.hoPhu<quote.hoPhu;
 const listBody='<div class="nlc-seal-wallet">Chiến Tích <b>'+fmt(s.chienTich)+'</b> · Hổ Phù <b>'+fmt(s.hoPhu)+'</b> · '+SEALS.filter(sealActive).length+' ấn đang tác dụng</div><p class="tiny">Hiệu lực lấy từ bộ ấn đang dùng; giữ nguyên cấp và bậc của từng ấn.</p>'+gdr08DraftMarkup(s)+gdrSealCompareMarkup(s)+
  '<input data-nlc-seal-search placeholder="Tìm ấn, chỉ số hoặc trận pháp" value="'+esc(sealSearch)+'"><div class="nlc-seal-rows">'+rows+'</div>';
 const detail='<div class="nlc-seal-detail"><h4>'+esc(r.name)+' <small>ID '+esc(r.id)+(r.new?' · Mới':'')+'</small></h4><p>'+esc(unlock)+(r.linkedFormation&&active?' · Hiệu lực trong đội hình hiện tại':'')+'</p>'+attrHtml+
   '<p class="tiny">Kích hoạt tối đa: +'+fmt(r.activation.maxTotal)+' qua 25 bậc. Phân bổ từng bậc và chi phí kích hoạt: SIMULATED vì Wiki chỉ công bố tổng.</p>'+activationText+
   '<div class="nlc-seal-calc"><b>Tính chỉ số và chi phí cường hóa</b><label>Từ Lv <input data-nlc-seal-from type="number" min="1" max="250" value="'+sealFrom+'"></label><label>đến Lv <input data-nlc-seal-to type="number" min="1" max="250" value="'+sealTo+'"></label>'+
   '<span>Chiến Tích '+fmt(quote.chienTich)+' · Hổ Phù '+fmt(quote.hoPhu)+'</span>'+btn('upgrade-seal',r.id,'Cường hóa → Lv'+sealTo,upgradeDisabled)+'</div>'+
   '<p class="tiny">Giá gốc theo từng cấp Wiki; Hổ Phù chỉ trừ tại các mốc có trong bảng. Quy tắc giảm giá riêng của Ấn chưa được công bố, nên chưa áp dụng. P2 quy đổi chỉ số phẳng theo hệ số 1/1000; số Wiki hiển thị giữ nguyên.</p></div>';
 const listMarkup=()=>pane('seals','Ấn Trận Mobile · '+SEALS.length+' mẫu',listBody),detailMarkup=()=>pane('seal-detail','Chi tiết Ấn Trận · '+r.name,detail);
 return part==='list'?listMarkup():part==='detail'?detailMarkup():listMarkup()+detailMarkup();
}
nlContentCHeroPanel=heroPanel;
// Adapter supplies the original Content C eligibility and price, not a second catalogue UI.
// Canonical route policy shared by UI and existing paid transaction.
const heroV2CanonicalIds=new Set([...Object.keys(MOBILE_HERO_SOURCE.runtimeAliases),'xun']);
function heroV2Tutorial(id){return id==='zhao'&&game.freeRecruit===true;}
window.__NL_HERO_V2_ROUTE__=Object.freeze({
 ids:()=>[...heroV2CanonicalIds],
 tutorial:heroV2Tutorial,
 requiresSource:id=>heroV2CanonicalIds.has(id)&&!heroV2Tutorial(id)&&!!mobileCanonicalSourceQuote(id),
 allows:q=>heroV2CanonicalIds.has(q.id)&&(heroV2Tutorial(q.id)||!mobileCanonicalSourceQuote(q.id)||q.canonicalSource===true)
});
window.__NL_MOBILE_RECRUIT__=Object.freeze({guideQuote,guideRecruit,sourceQuote:mobileCanonicalSourceQuote,sourceRecruit:mobileCanonicalSourceRecruit,legendaryGate:(target,id)=>mobileLegendaryGate(target,id),routeRegistry:mobileRecruitRouteRegistry,acquisition:id=>mobileHeroAcquisition({id}),resources:()=>({floor:floor(),soul:state().soul,arenaCredits:mobileArenaCredits()}),acquisitionRows:()=>Object.entries(MOBILE_HERO_SOURCE.runtimeAliases).map(([id,sourceId])=>({id,sourceId,acquisition:mobileHeroAcquisition({id})})),rows:()=>[...HERO.values()].map(mobileHeroRecruitQuote),recruit,settleVouchers:target=>mobileSettleRecruitVouchers(target,MOBILE_HERO_SOURCE.runtimeAliases,MOBILE_HERO_SOURCE.details,HEROES,nlRecruitGrant)});
let beautyPage=0,beautyHero='',beautyGiftId='fam_9';
function mobileBeautyPanel(){
 if(!owned(beautyHero))beautyHero=game.roster[0]||'';
 const s=state(),rows=Object.entries(MOBILE_BEAUTIES.beauties),manor=game.nlCity?.levels?.nl_city_manor||0;
 const chooser='<select data-nlc-beauty-hero>'+game.roster.map(id=>'<option value="'+esc(id)+'" '+(id===beautyHero?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join('')+'</select>';
 const giftChoice='<label>Quà trong kho <select data-nlc-beauty-gift>'+MOBILE_BEAUTIES.gifts.filter(g=>[0,1].includes(g.famousType)).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===beautyGiftId?'selected':'')+'>'+esc(g.name||g.id)+' · '+g.effect+' EXP · ×'+nat(game.nlItemsV1?.stacks?.['mobile-vng-item-'+g.id])+'</option>').join('')+'</select></label>';
 return pane('mobile-beauties','Tri kỷ Mobile · '+rows.length+' hồ sơ',chooser+giftChoice+'<p>Danh phẩm sở thích: +5 thiện cảm, chưa có bảng ghép sở thích từng Tri Kỷ (mô phỏng dùng chung).</p><p>Long Phượng Bội '+fmt(s.mobileBeautyPendants)+' · Dinh Phủ '+manor+'</p>'+btn('beauty-pendant','1','Đổi 1 Bội · 1.000 Bạc / 10 Chiến công',!manor||!!battle)+
 pages(rows,beautyPage,([id,b])=>{
   const lv=mobileBeautyLevel(id),q=mobileBeautyQuote(id),exp=nat(s.mobileBeautyExp[id]),gift=MOBILE_BEAUTIES.gifts.find(g=>g.id==='fam_9');
   const selectedGift=MOBILE_BEAUTIES.gifts.find(g=>g.id===beautyGiftId&&[0,1].includes(g.famousType)),ownedGift=nat(game.nlItemsV1?.stacks?.['mobile-vng-item-'+beautyGiftId]),giftScore=MOBILE_BEAUTIES.exp[String(b.tier)].exp.slice(1,lv+1).reduce((a,v)=>a+v,0)+exp;
   const assigned=s.mobileBeautyAssigned[beautyHero]===id,used=Object.entries(s.mobileBeautyAssigned).some(([h,v])=>h!==beautyHero&&v===id);
   const refundQuote=mobileBeautyRefundQuote(id),divorceToken='mobile-vng-item-res_101',divorceOwned=nat(game.nlItemsV1?.stacks?.[divorceToken]);
   const divorcePreview=assigned&&refundQuote?nlItemConsumableApi.quoteBeautyDivorce(game,divorceToken,beautyHero,id,refundQuote.expSpent,refundQuote.pendantsSpent):null;
   const divorceDetail=assigned?(divorcePreview?.ok?' · Hoàn '+divorcePreview.items.reduce((n,x)=>n+x.quantity,0)+' quà, '+fmt(divorcePreview.silverRefund)+' Bạc'+(divorcePreview.pendantRefund?' và '+fmt(divorcePreview.pendantRefund)+' Bội':'')+(divorcePreview.legacySilverClassification?' (phần bạc cũ mô phỏng)':''):' · Chưa thể đối soát lịch sử quà'):
     used?' · Đã gán cho tướng khác':'';
   const giftQty=q&&gift?Math.max(1,Math.min(1000,Math.ceil(Math.max(0,q.exp-exp)/gift.effect))):0;
   return row(b.name,'Lv '+lv+'/'+(b.growth.length-1)+' · '+b.statName+' '+fmt(b.growth[lv])+(q?' → '+fmt(q.value)+' · EXP '+fmt(exp)+'/'+fmt(q.exp)+' · Bội '+q.material:' · MAX')+divorceDetail,
   (q&&gift&&exp<q.exp?btn('beauty-gift',id+':'+giftQty,'Tơ lụa ×'+giftQty+' · '+fmt(giftQty*gift.effect*2)+' Bạc',!!battle||!manor):'')+
   (q&&selectedGift?btn('beauty-gift-owned',id,'Tặng 1 quà trong kho',!!battle||!manor||!ownedGift||giftScore<selectedGift.needScore):'')+
   (q?btn('beauty-level',id,'Tăng cấp',!!battle||!manor||exp<q.exp||s.mobileBeautyPendants<q.material):'')+
   btn('beauty-assign',id,assigned?'Đang dùng':used?'Đã gán':'Gán tri kỷ',!!battle||!lv||assigned||used)+
   (assigned?btn('beauty-divorce',id,'Đường Ai Nấy Đi · '+(divorceOwned?'Hoàn quà':'cần Đơn Ly Dị'),!!battle||!manor||!divorceOwned||!divorcePreview?.ok):''));
 },'beauty-page')+'<p class="tiny">Giữ bảng EXP, vật liệu, quà và tăng trưởng nguồn đến 220. Mỗi tướng chọn một tri kỷ, giá đổi và cách áp dụng chỉ số vào P2 là mô phỏng. Khi chia tay, receipt ghi nhận quà để hoàn đúng số; bảng Wiki tính lại EXP/Bội đã dùng. Đặt lại cấp và hoàn phần Bội là mô phỏng. Chưa áp dụng thiên tính, tỷ lệ phụ trợ hoặc Quý tử.</p>');
}
let childName='Quý Tử',childSkillPage=0;
function childPanel(){
 const c=childState(),s=state(),allow=childAllowance(),manor=game.nlCity?.levels?.nl_city_manor||0;
 let body='';
 if(c.stage==='none')body='<p>Chọn tướng có Tri kỷ Lv10 trở lên (ngưỡng mô phỏng).</p>'+btn('child-start',beautyHero,'Sinh con',!!battle||!manor||!s.mobileBeautyAssigned[beautyHero]||mobileBeautyLevel(s.mobileBeautyAssigned[beautyHero])<10);
 else if(c.stage==='expecting')body='<p>Đang chờ sinh con · '+Math.max(0,Math.ceil((c.readyAt-Date.now())/3600000))+' giờ</p><input data-nlc-child-name maxlength="24" value="'+esc(childName)+'">'+btn('child-birth','','Đặt tên và mở Tư Thục',!!battle||Date.now()<c.readyAt);
 else if(c.stage==='school1')body='<p>'+esc(c.name)+' · '+c.attempts+'/120 lượt · '+allow+'/30 lượt tích lũy · '+Object.entries(c.base).map(([k,v])=>k+' '+v+' (+'+c.growth[k]/100+')').join(' · ')+'</p>'+childCards().map(x=>row(x.name,x.stat+' · '+(x.kind==='base'?x.amount:x.amount/100)+' · '+(x.favorite?'Sở thích · 100%':Math.round(x.chance*100)+'% mô phỏng'),btn('child-train',String(x.id),'Luyện',!!battle||!allow)+btn('child-train-safe',String(x.id),'Thần Hựu · 10 Vàng',!!battle||!allow||game.gold<10))).join('')+btn('child-reroll','','Tạo mới'+(c.reroll?' · 2 Vàng':' · miễn phí'),!!battle||!allow);
 else if(c.stage==='school2')body='<p>'+esc(c.name)+' · '+c.secondAttempts+'/48 lượt · '+allow+'/30 lượt</p>'+CHILD_LANES.map(lane=>row(lane,'Thuần thục '+nat(c.mastery[lane]),btn('child-second',lane,'Học',!!battle||!allow))).join('');
 else if(c.stage==='chooseSkill')body='<p>Chọn kỹ năng theo hệ đã luyện nhiều nhất.</p>'+pages(childSkills(),childSkillPage,([id,x])=>row(x.name,x.desc,btn('child-graduate',id,'Xuất Sư',!!battle)),'child-skill-page');
 else {const q=childNextPhase();body='<p>'+esc(c.name)+' · '+esc(CHILD_PHASE_NAMES[c.phase||'xuatSu'])+' · '+esc(c.skillName)+' · '+esc(c.skillDesc)+'</p><p>Tăng thuộc tính từ trưởng thành: '+Object.entries(childGrowthBonus(c,game.hero[MOBILE_CHILD_ID]?.level)).map(([k,v])=>esc(k)+' +'+v).join(' · ')+' (quy đổi mô phỏng).</p><p>Đã gia nhập danh sách tướng. Xếp đội hình như tướng thường (tối đa 5).</p>'+(q?'<p>'+q.name+' · Chỉ huy '+q.commander+' · Tướng Lv'+q.level+' · '+fmt(q.silver)+' Bạc / '+fmt(q.merit)+' Chiến công (mô phỏng)</p>'+pages(q.choices,childSkillPage,x=>row(x.name,x.desc,btn('child-promote',x.id,'Tiến giai',!!battle||s.mobileCommanderLevel<q.commander||(game.hero[MOBILE_CHILD_ID]?.level||0)<q.level||game.silver<q.silver||nlAState().merit<q.merit)),'child-skill-page'):'<p>Đã đạt Giám Quốc.</p>');}
 return pane('mobile-child','Quý Tử · Tư Thục',body+'<p class="tiny">Nguồn: Wiki Xuất Sư (120 + 48 lượt, 12 lượt/ngày, tối đa 30, Thần Hựu 10 Vàng). Một mùa offline = 24 giờ; ngưỡng thân mật, xác suất, tên một số thẻ Trí và thuần thục mô phỏng. Chưa hoàn thiện lọc quốc gia, sư phụ, thẻ học vấn và binh chủng.</p>');
}
let trainHero='',bookPage=0,horsePage=0,etchPage=0;
function trainingPanel(){
 const s=state(),daily=trainingDaily();if(!owned(trainHero))trainHero=game.roster[0]||'';
 const selector='<select data-nlc-train-hero>'+game.roster.map(id=>'<option value="'+esc(id)+'" '+(id===trainHero?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join('')+'</select>';
 const books=pages(MOBILE_BOOKS,bookPage,b=>{const id=String(b.key),g=bookGrade(id),q=bookQuote(id),step=bookStepQuote(id),used=Object.entries(s.bookAssigned).some(([h,v])=>h!==trainHero&&v===id);
 return row(b.name,'Bậc '+g+'/5 · Cấp '+bookLevel(id)+'/9 · Chỉ huy '+b.unlockLevel+' · '+(g?b.ranks[g-1]:b.ranks[0]),(step?btn('book-step',id,step.complete?'Lên bậc · '+fmt(step.fragment)+' Mảnh':'Luyện cấp '+step.level+' · '+fmt(step.exp)+' Thư Linh',!!battle||s.mobileCommanderLevel<step.gate||s.bookFragments<step.fragment||s.bookExp<step.exp):'')+(q?btn('book-up',id,'Nâng '+q.grade+' · '+fmt(q.fragment)+' Mảnh / '+fmt(q.exp)+' Thư Linh',!!battle||s.mobileCommanderLevel<q.gate||s.bookFragments<q.fragment||s.bookExp<q.exp):'')+btn('book-equip',id,s.bookAssigned[trainHero]===id?'Đang dùng':'Trang bị',!!battle||!g||used||s.bookAssigned[trainHero]===id));},'book-page');
 const horses=pages(MOBILE_HORSES,horsePage,h=>{const id=String(h.key),t=horseTier(id),q=horseQuote(id),step=horseStepQuote(id),used=Object.entries(s.horseAssigned).some(([a,v])=>a!==trainHero&&v===id);
 return row(h.name,'Bậc '+t+' · '+horseStar(id)+' Sao · '+(h.tiers[0].unlock||'Mở ngay')+' · '+h.tiers[t].stats.map(x=>x.label+' '+x.base+' / '+x.pct+'%').join(' · '),(step?btn('horse-step',id,(step.complete?'Lên bậc '+(step.tier+1):'Luyện sao '+step.star)+' · '+fmt(step.points)+' điểm',!!battle||!step.gate||s.horsePoints<step.points):'')+(q?btn('horse-up',id,'Nâng · '+fmt(q.points)+' điểm',!!battle||!q.gate||s.horsePoints<q.points):'')+btn('horse-equip',id,s.horseAssigned[trainHero]===id?'Đang dùng':'Cưỡi',!!battle||!horseGate(id,0)||used||s.horseAssigned[trainHero]===id));},'horse-page');
 const own=MOBILE_ETCH.filter(x=>etchCount(x.id));etchPage=clamp(etchPage,0,Math.max(0,Math.ceil(own.length/4)-1));
 const etch=pages(own,etchPage,x=>{const up=etchQuote(x.id,'upgrade'),mix=etchQuote(x.id,'mix');return row(x.qname+' '+x.stat+' Lv'+x.level,'×'+etchCount(x.id)+' · '+fmt(x.value),(up?btn('etch-up',x.id,'Nâng · '+fmt(up.silver)+' Bạc / '+fmt(up.ngoc)+' Ngọc',!!battle||game.silver<up.silver||(game.nlItemsV1?.stacks?.[MOBILE_NGOC]||0)<up.ngoc):'')+(mix?btn('etch-mix',x.id,'Ghép '+mix.count,!!battle||etchCount(x.id)<mix.count):'')+btn('etch-equip',x.id,'Khảm',!!battle));},'etch-page');
 return pane('mobile-training','Binh Thư · Mã Trường · Khắc Văn',selector+'<h4>Thưởng luyện tập hằng ngày · '+daily.wins+'/10 trận</h4>'+DAILY_TRAINING.map((q,i)=>row(q.wins+' trận thắng',q.fragment+' Mảnh · '+fmt(q.exp)+' Thư Linh · '+fmt(q.horse)+' điểm mã · '+q.ngoc+' Ngọc · '+q.stone+' Đá'+(q.tuLong?' · '+q.tuLong+' Tử Long Ngọc':'')+' · 1 Rương EXP Chúa Công',btn('training-claim',String(i),daily.claimed[i]?'Đã nhận':'Nhận thưởng',!!battle||daily.wins<q.wins||!!daily.claimed[i]))).join('')+'<p class="tiny">Thưởng mô phỏng, kiếm qua NPC Wiki (cả đánh lại) hoặc tầng tháp bổ sung. Không cần nạp tài nguyên debug.</p><h4>Binh Thư</h4><p>Mảnh '+fmt(s.bookFragments)+' · Thư Linh '+fmt(s.bookExp)+'</p>'+btn('training-buy','fragment:100','Đổi 100 Mảnh · 15.000 Bạc',!!battle||game.silver<15000)+btn('training-buy','exp:10000','Đổi 10.000 Thư Linh · 20.000 Bạc',!!battle||game.silver<20000)+books+'<h4>Mã Trường</h4><p>Điểm '+fmt(s.horsePoints)+'</p>'+btn('training-buy','horse:100000','Đổi 100.000 điểm · 100.000 Bạc',!!battle||game.silver<100000)+horses+'<h4>Khắc Văn</h4><p>Tranh Ngọc '+fmt(game.nlItemsV1?.stacks?.[MOBILE_NGOC]||0)+'</p>'+[1,2,3].map(i=>btn('etch-buy',String(i),'Mua '+(['Công','Phòng','Binh'][i-1])+' · 1.000 Bạc',!!battle||s.mobileCommanderLevel<100||game.silver<1000)).join('')+Object.entries(s.etchAssigned[trainHero]||{}).map(([a,id])=>row(ETCH.get(id)?.stat||id,'Lv'+(ETCH.get(id)?.level||0),btn('etch-remove',a,'Tháo',!!battle))).join('')+etch+'<p class="tiny">Bảng nguồn nguyên vẹn. Binh Thư có từng cấp theo bảng và nâng trọn bậc; chiến mã từng sao, chia điểm mô phỏng bảo toàn tổng từng tầng; chỉ số nguồn cập nhật khi đủ bậc; cấp Thành Chính dùng Chỉ huy đại diện. Khắc Văn dùng đúng chi phí nâng/ghép, nguồn mua cơ bản và đổi điểm mô phỏng. Chỉ số P2 quy đổi; 11 Binh Thư có adapter theo lượt 3/6; Vỡ Trận, Hồi Xuân, khóa chiến pháp và tăng thuộc tính dùng P2. Quy đổi thuộc tính và thời hạn là mô phỏng; chờ kiểm thử trận thực.</p>');
}
function mobileTechPanel(){
 const s=state();
 return pane('mobile-tech','Khoa kỹ cao cấp · '+MOBILE_TECH.length+' loại','<p>Điểm Khoa Kỹ '+fmt(s.mobileTechPoints)+' · Huân Đỉnh '+fmt(s.mobileTechTripods)+' · Chỉ huy '+s.mobileCommanderLevel+'</p><p>Nguồn thu mô phỏng: thắng NPC lần đầu và hoàn thành bản đồ.</p>'+MOBILE_TECH.map(t=>{
   const lv=mobileTechLevel(t.key),q=mobileTechQuote(t.key,lv+1),cap=t.effect.length;
   return row(t.name,t.stat+' · Lv '+lv+'/'+cap+' · '+mobileTechValue(t.key)+' → '+(q?t.effect[lv]:'MAX')+' · Chỉ huy '+t.unlockLevel,
    q?btn('mobile-tech',String(t.key),'Nâng · '+q.point+' Điểm / '+q.tripod+' Đỉnh',!!battle||s.mobileCommanderLevel<t.unlockLevel||s.mobileTechPoints<q.point||s.mobileTechTripods<q.tripod):'');
 }).join('')+'<p class="tiny">Chỉ số, giá và cấp mở lấy nguyên bảng Wiki. P2 chuyển đổi Dẫn binh theo thang hiện có; Bảo Hộ được mô phỏng như giảm sát thương. Diệt/kháng chỉ áp dụng khi phe địch được xác định từ nguồn, không tự gán phe cho NPC.</p>');
}
function campaignPreparationPanel(){
 const slots=game.slots.filter(id=>id&&game.hero[id]),stage=Math.min(28,(typeof nlUnifiedProgression==='function'?nlUnifiedProgression().milestone:game.cleared.length)+1),report=game.battleReports?.[0];
 const lastLoss=report&&!report.won,eligible=typeof nlARecruitHero==='function'&&typeof nlARouteReady==='function'&&typeof NL_A_RECRUIT_BY_ID!=='undefined'&&!owned('huang')&&nlARouteReady(NL_A_RECRUIT_BY_ID.get('huang'));
 return pane('campaign-preparation','Chuẩn bị xuất chiến',
  '<p>'+slots.length+'/5 võ tướng · '+fmt(game.reserve)+' quân dự bị · '+fmt(nlAState().orders)+' quân lệnh · '+fmt(game.grain)+' lương</p>'+
  (lastLoss?'<p>Trận trước thất bại. Hãy bổ sung quân, luyện cấp và thay đổi đội hình trước khi tái chiến.</p>':'<p>Chuẩn bị đủ binh lực trước khi xuất chiến. Mốc mở khóa kế tiếp: '+stage+'.</p>')+
  row('Quân dự bị','Chiêu binh trả phí ngay; Nghĩa Binh miễn phí 2 lần × 80 quân/ngày (mô phỏng)',btn('prepare-enlist','','Chiêu binh',!!battle||game.silver<600||game.grain<450)+btn('claim-militia','','Nghĩa Binh +'+fmt(nlA02MilitiaQuote().gain)+' · '+nlA02MilitiaQuote().remaining+'/2 lượt',!nlA02MilitiaQuote().allowed))+
  (eligible?row('Hoàng Trung','Chiêu mộ theo tuyến phó bản',btn('prepare-recruit','huang','Chiêu mộ',!!battle)):'')+
  slots.map(id=>{const g=game.hero[id],cap=heroCap(id);return row(HEROES[id]?.name||id,'Lv '+g.level+' · '+fmt(g.troops)+'/'+fmt(cap)+' quân',btn('prepare-garrison',id,'Bổ sung',!!battle||game.reserve<=0||g.troops>=cap)+btn('prepare-train',id,'Luyện ×5',!!battle||game.silver<700));}).join('')+
  '<p class="tiny">Tất cả thao tác dùng tài nguyên thật, không cấp miễn phí. Đổi vị trí tướng tại Bày Binh Bố Trận.</p>');
}
const c0=renderCampaign,h0=renderHeroes,b0=renderBarracks,t0=renderTower,f0=renderFormation,city0=renderCity,arena0=renderArena;
renderArena=function(){// Source route is invariant; only arena candidates need dynamic quotes.
 const rows=[...HERO.values()].filter(h=>mobileArenaRecruitRule(mobileHeroAcquisition(h))).map(mobileHeroRecruitQuote).filter(q=>q.arenaGate);return arena0()+pane('mobile-arena-exchange','Đổi võ tướng Đấu Trường','<p>Điểm đổi: '+fmt(mobileArenaCredits())+' · +25 mỗi trận thắng NPC; không trừ điểm xếp hạng.</p>'+rows.map(q=>row(q.name,'Chỉ huy '+q.arenaGate.commanderRequired+' · Thành Chính 1 · '+q.arenaGate.cost+' điểm đổi',btn('recruit',q.id,owned(q.id)?'Đã có':'Đổi tướng',owned(q.id)||!!battle||!q.ready))).join(''));};
// Preserve the original selected beauty hero initialization before the
// independently accessible child panel. Native transaction/Save logic is unchanged.
const deferredContent=(id,label,factory)=>window.__NL_DEFER_PANEL__?.(id,'data-nlc-panel="'+id+'"',label,factory,game.roster?.length??0)??factory();
renderCity=function(){
 if(!owned(beautyHero))beautyHero=game.roster[0]||'';
 return city0()+deferredContent('mobile-tech','Khoa kỹ cao cấp · '+MOBILE_TECH.length+' loại',mobileTechPanel)
 +deferredContent('mobile-beauties','Tri kỷ Mobile · '+Object.keys(MOBILE_BEAUTIES.beauties).length+' hồ sơ',mobileBeautyPanel)
 +deferredContent('mobile-child','Quý Tử · Tư Thục',childPanel)
 +deferredContent('mobile-training','Binh Thư · Mã Trường · Khắc Văn',trainingPanel);
};
renderCampaign=function(){return c0()+deferredContent('campaign-preparation','Chuẩn bị xuất chiến',campaignPreparationPanel)+campaignPanel()+seasonPanel();};renderHeroes=function(){return h0()+heroPanel();};renderBarracks=function(){return b0()+deferredContent('troops','Quân WEB cấp 4 · '+tier4.size,troopPanel)+mobileTroopPanel();};renderTower=function(){return t0()+towerPanel();};renderFormation=function(){return f0()+deferredContent('seals','Ấn Trận Mobile · '+SEALS.length+' mẫu',()=>sealPanel('list'))+deferredContent('seal-detail','Chi tiết Ấn Trận',()=>sealPanel('detail'));};
document.addEventListener('change',e=>{if(e.target.matches?.('[data-nlc-map]')&&MAP.has(e.target.value)){mapId=e.target.value;npcPage=0;render();}else if(e.target.matches?.('[data-nlc-train-hero]')){trainHero=e.target.value;render();}else if(e.target.matches?.('[data-nlc-child-name]')){childName=e.target.value;}else if(e.target.matches?.('[data-nlc-beauty-gift]')){beautyGiftId=e.target.value;render();}else if(e.target.matches?.('[data-nlc-beauty-hero]')){beautyHero=e.target.value;render();}else if(e.target.matches?.('[data-nlc-mobile-troop-search]')){mobileTroopSearch=e.target.value;mobileTroopPage=0;render();}else if(e.target.matches?.('[data-nlc-mobile-troop-type]')){mobileTroopType=e.target.value;mobileTroopPage=0;render();}else if(e.target.matches?.('[data-nlc-elite-force]')){mobileEliteForceId=e.target.value;const f=MOBILE_ELITE_FORCES.get(mobileEliteForceId);mobileEliteAppearanceId=String(f?.appearances?.[0]?.id||'');render();}else if(e.target.matches?.('[data-nlc-elite-appearance]')){mobileEliteAppearanceId=e.target.value;render();}else if(e.target.matches?.('[data-nlc-elite-hero]')){if(mobileSelectHero(e.target.value))render();}else if(e.target.matches?.('[data-nlc-elite-mode]')){state().mobileEliteNationMode=e.target.value;save();render();}else if(e.target.matches?.('[data-nlc-hero-search]')){heroSearch=e.target.value;heroPage=0;render();}else if(e.target.matches?.('[data-nlc-hero]')){if(mobileSelectHero(e.target.value))render();}else if(e.target.matches?.('[data-nlc-search]')){search=e.target.value;mapPage=0;const match=MAPS.find(x=>x.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')));if(match){mapId=match.id;npcPage=0;}render();}else if(e.target.matches?.('[data-nlc-seal-search]')){sealSearch=e.target.value;sealPage=0;render();}else if(e.target.matches?.('[data-nlc-seal-from]')){sealFrom=clamp(Math.trunc(Number(e.target.value)||1),1,SEAL_MAX);render();}else if(e.target.matches?.('[data-nlc-seal-to]')){sealTo=clamp(Math.trunc(Number(e.target.value)||1),1,SEAL_MAX);render();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nlA02Modal&&document.querySelector('.nl-a02-overlay')){nlA02Modal='';render();}});
 document.addEventListener('click',e=>{const p=e.target.closest?.('[data-nlc-a02-preview]');if(p){nlA02Preview=p.dataset.nlcA02Preview;nlA02Modal='';nlA02Pose='idle';render();return;}const pose=e.target.closest?.('[data-nlc-a02-pose]');if(pose&&!pose.disabled){nlA02Pose=pose.dataset.nlcA02Pose;render();return;}const modal=e.target.closest?.('[data-nlc-a02-modal]');if(modal){nlA02Modal=modal.dataset.nlcA02Modal;render();return;}if(e.target.closest?.('[data-nlc-a02-close]')){nlA02Modal='';render();return;}const b=e.target.closest?.('[data-nlc-action]');if(!b||b.disabled)return;const a=b.dataset.nlcAction,id=b.dataset.nlcId,delta=id==='next'?1:-1;
 if(a==='next-objective'){jumpNextNpc();return;}
 if(a==='legacy-campaign'){
  if(!battle&&!window.__NL_PLAYER_GUIDE_REVEAL__?.('campaign','.stage-grid'))toast('Chọn Di sản · 28 ải trong Chinh Phạt.');
  return;
 }
 if(a==='season-new'){if(!startSeason())toast('Chưa đủ điều kiện mở mùa.');return;}
 if(a==='season-fight'){if(!startSeasonEncounter(id))toast('Chưa đủ điều kiện hoặc tài nguyên.');return;}
 if(a==='claim-weekly-task'){
  if(battle)return;
  const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
  const result=nlItemConsumableApi.claimWeeklyTask(game,id,receipt);
  if(!result.ok){toast('Chưa hoàn thành nhiệm vụ tuần.');return;}
  nlItemApply(result,{actionNonce:nonce});return;
 }
 if(a==='prepare-enlist'){if(!battle){nlA02Modal='';enlist();}return;}
 if(a==='claim-militia'){if(!nlA02MilitiaClaim())toast('Nghĩa Binh đã hết lượt hoặc kho quân đầy.');return;}
 if(a==='prepare-recruit'){if(!battle&&id==='huang')nlARecruitHero(id);return;}
 if(a==='prepare-garrison'){if(!battle&&owned(id))giveTroops(id);return;}
 if(a==='prepare-train'){if(!battle&&owned(id)&&typeof nlCampaignTrainBatch==='function')nlCampaignTrainBatch(id,5);return;}
 if(a==='gdr08-seal-toggle'){if(!gdr08ToggleDraft(id))toast('Ấn không hợp lệ hoặc đã đủ ô thử nghiệm.');return;}
 if(a==='gdr08-seal-preset'){if(!gdr08ChooseDraftPreset(Number(id)))toast('Mẫu chưa đủ ô hoặc không hợp trận.');return;}
 if(a==='gdr08-seal-apply'){if(!gdr08CommitDeck(true,gdr08DraftSelection(state())))toast('Chưa thể lưu bộ ấn; giữ nguyên hiệu lực hiện tại.');return;}
 if(a==='gdr08-seal-legacy'){if(!gdr08CommitDeck(false,[]))toast('Chưa thể khôi phục bộ ấn cũ; giữ nguyên hiệu lực hiện tại.');return;}
 if(a==='select-seal'){sealId=id;const lv=sealLevel(state(),id)||1;sealFrom=lv;sealTo=Math.min(SEAL_MAX,lv+1);render();requestAnimationFrame(()=>setTimeout(()=>document.querySelector('#nl-screen-next')?.click(),0));return;}
 if(a==='map-page'){mapPage=Math.max(0,mapPage+delta);const list=MAPS.filter(x=>x.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')));if(list[mapPage*20]){mapId=list[mapPage*20].id;npcPage=0;}render();return;}
 if(a==='mobile-elite-tab'){if(['overview','skills','materials','command'].includes(id))eliteUiTab=id;render();return;}
 if(a==='mobile-elite-skill-tab'){eliteUiSkill=Math.max(0,Number(id)||0);render();return;}
 if(a==='mobile-elite-force'){eliteUiSkill=0;mobileEliteForceId=id;const f=MOBILE_ELITE_FORCES.get(id);mobileEliteAppearanceId=String(f?.appearances?.[0]?.id||'');render();return;}
 if(a==='mobile-elite-force-page'){mobileEliteForcePage=Math.max(0,mobileEliteForcePage+delta);render();return;}
 if(a==='npc-page')npcPage=Math.max(0,npcPage+delta);else if(a==='hero-page')heroPage=Math.max(0,heroPage+delta);else if(a==='book-page')bookPage=Math.max(0,bookPage+delta);else if(a==='horse-page')horsePage=Math.max(0,horsePage+delta);else if(a==='etch-page')etchPage=Math.max(0,etchPage+delta);else if(a==='child-skill-page')childSkillPage=Math.max(0,childSkillPage+delta);else if(a==='beauty-page')beautyPage=Math.max(0,beautyPage+delta);else if(a==='mobile-troop-page')mobileTroopPage=Math.max(0,mobileTroopPage+delta);else if(a==='unit-page')unitPage=Math.max(0,unitPage+delta);else if(a==='seal-page')sealPage=Math.max(0,sealPage+delta);else {const fn={npc:startNpc,'npc-repeat':id=>startNpc(id,true),recruit,'mobile-troop':tid=>mobileTroopChoose(heroId,tid),'mobile-troop-trial':startTroopTrial,'mobile-trait':tid=>mobileTraitChoose(heroId,tid),'mobile-tech':id=>mobileTechUpgrade(id,mobileTechLevel(id)+1),'mobile-elite-upgrade':mobileEliteUpgrade,'mobile-elite-reset':mobileEliteReset,'mobile-elite-assign':id=>mobileEliteAssign(mobileEliteHeroId,id),'mobile-elite-unassign':mobileEliteUnassign,'mobile-elite-skill-upgrade':key=>{const [eid,pos]=key.split(':');return mobileEliteSkillUpgrade(eid,Number(pos));},'mobile-elite-buy':key=>{const [mid,qty]=key.split(':');return mobileEliteBuyMaterial(mid,Number(qty));},'beauty-pendant':()=>mobileBeautyBuyPendants(1),'beauty-gift':key=>{const [id,n]=key.split(':');return mobileBeautyGift(id,'fam_9',Number(n));},'beauty-gift-owned':id=>mobileBeautyGiftOwned(id,beautyGiftId,1),'beauty-level':mobileBeautyUpgrade,'beauty-assign':id=>mobileBeautyAssign(beautyHero,id),'beauty-divorce':id=>mobileBeautyDivorce(beautyHero,id),'book-step':bookStep,'book-up':bookUpgrade,'book-equip':id=>trainingAssign('book',trainHero,id),'horse-step':horseStep,'horse-up':horseUpgrade,'horse-equip':id=>trainingAssign('horse',trainHero,id),'training-claim':id=>trainingClaim(Number(id)),'training-buy':id=>{const [k,n]=id.split(':');return trainingBuy(k,Number(n));},'etch-buy':etchBuy,'etch-up':id=>etchChange(id,'upgrade'),'etch-mix':id=>etchChange(id,'mix'),'etch-equip':id=>etchEquip(trainHero,id),'etch-remove':id=>etchRemove(trainHero,id),'child-start':id=>childStart(id),'child-birth':()=>childBirth(childName),'child-train':id=>childTrain(Number(id)),'child-train-safe':id=>childTrain(Number(id),true),'child-reroll':()=>childReroll(),'child-second':id=>childSecond(id),'child-graduate':childGraduate,'child-promote':id=>{const ok=childPromote(id);if(ok)childSkillPage=0;return ok;},tier4:tid=>choose4(heroId,tid),tower:startTower,'upgrade-seal':id=>upgradeSeal(id,sealTo),'activate-seal':activateSeal}[a];if(fn&&!fn(id))toast('Chưa đủ điều kiện hoặc tài nguyên.');return;}render();});
const style=document.createElement('style');style.textContent='.nlc-row{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #665e43}.nlc-row b,.nlc-row small{display:block}.nlc-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:3px;max-width:57%}.nlc-actions button{white-space:normal!important;text-align:center}.nlc-row small,.nlc-pane p{font-size:10px}.nlc-row button,.nlc-nav button{font-size:11px;padding:5px 8px;white-space:nowrap}.nlc-nav{display:flex;align-items:center;gap:6px;margin:4px 0}.nlc-pane input,.nlc-pane select{max-width:100%;font-size:12px}.nlc-pane h3{margin:4px 0}.nlc-seal-wallet{padding:6px 8px;margin:4px 0;background:#102d28;border:1px solid #927849;border-radius:5px;font-size:11px}.nlc-seal-wallet b{color:#f0d18a}.nlc-seal-detail{margin-top:7px;padding:8px;border:1px solid #91764a;background:linear-gradient(140deg,#172c28,#17221f);border-radius:6px}.nlc-seal-detail h4{font-size:14px;margin:0 0 3px;color:#f1dcaa}.nlc-seal-detail h4 small{font-size:10px;color:#b9aa83}.nlc-seal-attr{display:grid;grid-template-columns:minmax(100px,1fr) auto;gap:2px 8px;padding:3px 0;border-bottom:1px solid #554d39;font-size:10px}.nlc-seal-attr b{color:#e7cf94}.nlc-seal-attr small{grid-column:1/-1;color:#aeb4a6;font-size:9px}.nlc-seal-attr i{font-style:normal;color:#87cdb0}.nlc-seal-calc{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:6px;border-top:1px solid #746342;font-size:10px}.nlc-seal-calc>b{flex-basis:100%;color:#edd59d}.nlc-seal-calc label{white-space:nowrap}.nlc-seal-calc input{width:48px;padding:3px;border:1px solid #806e49;border-radius:4px;background:#0b1c19;color:#fff;text-align:center}.nlc-seal-calc span{color:#e5d3a4}.nlc-seal-calc button{font-size:10px;padding:5px 7px}.nlc-tower-plan{margin:8px 0;padding:9px 11px;border:1px solid #786a47;border-radius:6px;background:linear-gradient(135deg,#29362f,#172522)}.nlc-tower-plan>b{display:block;color:#f1d797}.nlc-tower-plan>small{display:block;margin-top:3px;color:#c5b68e;font-size:10px}.nlc-tower-plan p{line-height:1.55;margin:6px 0;color:#c4cdc0}.nlc-tower-lineup{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:3px 10px;color:#e0d4b4;font-size:10px}.nlc-tower-reward{padding:7px 9px;background:#172c27;border-left:3px solid #c3a262;color:#e5d4a9;line-height:1.6}@media(max-width:560px){.nlc-tower-lineup{grid-template-columns:1fr}}';document.head.appendChild(style);
nlMobileHeroApi=Object.freeze({quality:mobileHeroQuality,record:mobileHeroRecord,next:mobileHeroNext,materialQuote:mobileHeroMaterialQuote,buyMaterial:mobileHeroBuyMaterial,materialAvailable:mobileHeroMaterialAvailable,supplyPlan:mobileHeroSupplyPlan,claimSupply:mobileHeroClaimSupply,canAwaken:mobileHeroCanAwaken,awaken:mobileHeroAwaken,resetQuote:mobileHeroResetQuote,reset:mobileHeroReset,skill:mobileHeroSkill});
if(window.__P2_ENABLE_QA__)window.__NL_CONTENT_C_QA__=Object.freeze({r13SkillCensus:()=>{
 const s=state(),ranks=s.mobileHeroRanks,floors=s.mobileHeroGrantFloors,rows=[];
 try{
  s.mobileHeroRanks={...ranks};s.mobileHeroGrantFloors={};
  for(const id of Object.keys(HEROES)){
   const rec=mobileHeroRecord(id),levels=(rec?.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite));
   if(!levels.length){rows.push({id,q:null,classification:'NO_SOURCE_GROWTH'});continue;}
   for(const rank of levels){
    s.mobileHeroRanks[id]=rank.q;const quality=mobileHeroQuality(id),d=mobileHeroSkill(id);
    rows.push({id,sourceId:rec.id,q:rank.q,actual:quality?.growth?.q,sourceName:quality?.stage?.skill?.name||null,skill:d?.tag||null,kind:d?.kind||null,pattern:d?.pattern||null,mult:d?.mult??null,classification:d?.sourceSkillClassification||'NATIVE_COMPATIBILITY',adapter:d?.sourceR13Adapter||null,unresolved:d?.sourceR13Unresolved||[],applications:d?.sourceApplications?.map(x=>({id:x.sourceId,scope:x.scope,turns:x.turns}))||[],morale:d?.sourceMoraleEffects||[]});
   }
  }
 }finally{s.mobileHeroRanks=ranks;s.mobileHeroGrantFloors=floors;}
 return rows;
},r14EliteCensus:()=>[...MOBILE_ELITE_APPEARANCES].flatMap(([id,entry])=>entry.appearance.skills.map((skill,pos)=>({id,name:entry.appearance.name,pos,skill:skill.name,ranks:skill.levels.map((text,i)=>({rank:i+1,text,plan:mobileElitePlan(id,pos,text)}))}))),r14TraitCensus:()=>[...MOBILE_TRAITS].map(([id,t])=>({id,name:t.name,types:t.types,levels:t.levels})),counts:NL_CONTENT_C.counts,enlistQuote:nlA02EnlistQuote,state:()=>structuredClone(state()),map:id=>MAP.get(id),npc:id=>NPC.get(id)?.n,readyNpc,startNpc,nextNpc:()=>structuredClone(nextNpc()),skillProbe,startNpcSourceProbe:(id,repeat=false)=>startNpc(id,repeat,true),mobileNpcPlayableSkill,mobileNpcSkillNeedsReplacement,awakeningDescriptor:id=>structuredClone(awakeningDescriptor(id)),canReplayNpc,npcRepeatCount,npcDifficulty:id=>NPC.has(id)?npcDifficulty(NPC.get(id)):null,npcBaseStage,enemyScale,npcMerit:id=>NPC.has(id)?npcMerit(NPC.get(id)):null,npcReward:id=>{const r=NPC.get(id);return r?npcReward(r,true):null;},mapBonus:id=>MAP.has(id)?mapBonus(MAP.get(id)):null,startTower,towerPlan,towerRewards,seasonQuote,seasonPlan,startSeason,startSeasonEncounter,seasonRivalProfile,seasonApplyGear,seasonLeaderboard,campaignGateAudit:()=>campaignGateAudit(MAPS),campaignIdCrosswalk:()=>structuredClone(NL_CONTENT_C.campaignIdCrosswalk),campaignNpcIds:()=>[...NPC.keys()],navalQuote,startNaval,navalState:()=>structuredClone(navalState()),towerTarget:p2Target,recruit,choose4,upgradeSeal,activateSeal,sealReady:id=>sealReady(SEAL_BY_ID.get(sealKey(id))),sealActive:id=>sealActive(SEAL_BY_ID.get(sealKey(id))),sealActivation:id=>sealActivation(state(),id),sealActivationValue:(id,rank)=>{const r=SEAL_BY_ID.get(sealKey(id));return r?sealActivationValue(r,rank):0;},sealActivationCost,sealLevel:id=>sealLevel(state(),id),sealValue:id=>{const r=SEAL_BY_ID.get(sealKey(id));return r?sealValue(r,state()):null;},sealStatsForRuntime,sealQuote,gdr08DeckCapacity:()=>gdr08DeckCapacity(state()),gdr08DeckConfig:()=>structuredClone(gdr08DeckConfig(state())),gdr08ActiveSealIds:()=>gdr08ActiveSeals(state(),FORMATIONS[game.formation]?.name||'').map(r=>r.id),gdr08CommitDeck,gdr08SealComparators:()=>gdrSealComparators(state(),FORMATIONS[game.formation]?.name||''),sealMigration:legacySealStats,p2Unit,p2Hit,p2Heal,p2Morale,p2Status,p2StatusValue,p2StatusFactor,mobileSourceApplications,applyMobileSourceApplications,applyMobileSourceStatus,mobileRefreshSourceMaxTroops,mobileAppendSourceDeathHits,mobileSourceApplicationTargets,mobileSourceHitAttempts,mobileApplyPoisonTransmission,mobileBookCleanse,mobileBookDispel,mobileTechLevel,mobileTechValue,mobileTechQuote,mobileTechUpgrade,mobileTechCombat,mobileTechDamage,mobileTechCount:()=>MOBILE_TECH.length,mobileBeautyLevel,mobileBeautyQuote,mobileBeautyGift,mobileBeautyGiftOwned,mobileBeautyBuyPendants,mobileBeautyUpgrade,mobileBeautyAssign,mobileBeautyBonus,mobileBeautyRefundQuote,mobileBeautyDivorce,mobileBeautyCount:()=>Object.keys(MOBILE_BEAUTIES.beauties).length,bookGrade,bookLevel,bookQuote,bookStepQuote,bookStep,bookUpgrade,horseTier,horseStar,horseGate,horseQuote,horseStepQuote,horseStep,horseUpgrade,trainingAssign,trainingBuy,etchCount,etchBuy,etchQuote,etchChange,etchEquip,etchRemove,trainingModifiers,trainingCombat,trainingDaily:()=>structuredClone(trainingDaily()),trainingClaim,trainingCounts:()=>[MOBILE_BOOKS.length,MOBILE_HORSES.length,MOBILE_ETCH.length],childStart,childBirth,childCards,childGrowthBonus,childTrain,childReroll,childSecond,childGraduate,childNextPhase,childPromote,childSyncRoster,childSkillDescriptor,childAllowance,childSkills,childState:()=>structuredClone(childState()),mobileHeroRecord,mobileHeroQuality,mobileHeroNext,mobileHeroMaterialQuote,mobileHeroBuyMaterial,mobileHeroMaterialAvailable,mobileHeroSupplyPlan,mobileHeroClaimSupply,mobileHeroCanAwaken,mobileHeroAwaken,mobileHeroSkill,mobileHeroTroopAllowed,applyMobileTroopProfile,mobileTroopSourceId,mobileTroopProfile,mobileTroopRuntimeCoverage:()=>({...MOBILE_TROOP_RUNTIME_COVERAGE}),mobileTroopRuntimeProfileAudit,mobileEliteRuntimeAudit,mobileEliteForceCount:()=>MOBILE_ELITE_FORCES.size,mobileEliteRecord:id=>{const entry=MOBILE_ELITE_APPEARANCES.get(String(id));return entry?structuredClone({force:{id:entry.force.id,name:entry.force.name},appearance:entry.appearance,levelStats:MOBILE_ELITE.levelStats[String(id)],role:MOBILE_ELITE.runtimeAdapter.roleByAppearanceId[String(id)]}):null;},mobileEliteGate,mobileEliteConditionalBonuses,mobileElitePlan,wikiEliteApply,mobileEliteUpgradeQuote,mobileEliteLevel,mobileEliteSkillLevels,mobileEliteSkillQuote,mobileEliteUpgrade,mobileEliteSkillUpgrade,mobileEliteBuyMaterial,mobileEliteAssign,mobileEliteUnassign,mobileEliteAssigned,mobileEliteCanAssign,mobileEliteForceRole,mobileEliteUnassign,mobileEliteAssigned,mobileEliteCanAssign,mobileEliteForceRole,mobileEliteAppearanceCount:()=>MOBILE_ELITE_APPEARANCES.size,mobileEliteInventoryCount,mobileTroopAssigned,mobileTraitChoose,mobileTraitChoice,mobileTraitFactors,mobileTraitSupported:()=>[...MOBILE_TRAIT_SUPPORTED],mobileTroopChoose,mobileTroopCanSelect,mobileTroopChoice,mobileTroopQuote,mobileTroopRecord:id=>structuredClone(MOBILE_TROOP_SELECTABLE.get(String(id))||null),mobileTroopCoefficients,mobileTroopPlayable:()=>MOBILE_TROOP_PLAYABLE.map(r=>r.id),mobileTroopCount:()=>Object.keys(MOBILE_TROOPS.units).length,mobileBuffCount:()=>Object.keys(MOBILE_BUFFS.records).length,mobileBuffSourceInfo:id=>({rule:MOBILE_SOURCE_STATUS_RULES[String(id)]||null,catalog:MOBILE_BUFFS.records?.[String(id)]||null}),credit,days:()=>dayId(),floor,descriptor,describeSkill:descriptor,skillAudit:mobileSkillAudit,mobileRepeatHit,mobilePassivePlan,mobilePassiveTargets,mobileHeroPassivePhase,mobileHeroPhasePassives,mobileHeroThreshold,mobileHeroThresholdCrosses,mobileHeroPassiveStackCount,mobileHeroReactiveDispatch,mobileApplyTurnPassives,mobileBookAction,mobileCampaignDrops:rollMobileCampaignDrops,family,tiers:()=>NL_C_TIER4.length,seals:()=>SEALS.length,sealCatalog:()=>structuredClone(SEALS),panels:()=>[campaignPanel(),heroPanel(),mobileTroopPanel(),mobileElitePanel(),troopPanel(),towerPanel(),sealPanel()]});
})();
if(window.__P2_ENABLE_QA__&&window.__NL_CONTENT_C_QA__)window.__NL_CONTENT_C_QA__=Object.freeze({...window.__NL_CONTENT_C_QA__,nativeSkill:actor=>p2Skill(actor),perform:(...args)=>p2Perform(...args)});
// === end NL-CONTENT-C-V1 ===
