// === NL-CLASSIC-A5-A9-V1: offline classic WEB systems ===
// All amounts, gates, AI opponents and rewards are PROJECT_SIMULATED.
// Historical references: 17173 2011-05-16 (official rank), Lequ 2012-05-31
// (morale/levy, appointment, dispatch, city siege), Lequ 2011-09-17 (trial, seals,
// fourth-tier after rebirth). No multiplayer server, no second combat or save owner.
const nlClassicGrowthPolicy=(()=>{
 const n=id=>Math.min(10,Math.max(0,Math.floor(Number(game.nlClassicWorldA4?.rebirth?.[id])||0)));
 const advanced=id=>Boolean(game.nlClassicAdvanced?.growth?.[id]?.advanced);
 // A02/B04/B06: existing city hall scale, with palace as legacy-save fallback.
 // Only future breakthrough/rebirth transactions acquire new requirements;
 // already earned ranks and level caps are never lowered.
 const hall=()=>{const h=game.nlCity?.levels?.nl_city_hall;return Math.min(12,Math.max(0,Number.isSafeInteger(h)?h:Number.isSafeInteger(game.buildings?.palace)?game.buildings.palace:0));};
 const breakthroughHall=()=>3,rebirthHall=id=>Math.min(12,n(id)+4);
 return {cap:id=>advanced(id)?Math.min(110,60+5*n(id)):40,rebirthGate:id=>advanced(id)?60+5*n(id):Infinity,limit:10,hall,breakthroughHall,rebirthHall,canBreakthrough:()=>hall()>=breakthroughHall(),canRebirth:id=>hall()>=rebirthHall(id),
  bonus:id=>Math.min(10,n(id))*.03,trainingBonus:()=>Math.min(.18,Math.max(0,(game.nlCity?.levels?.nl_city_drillground||0)*.03+(game.nlCity?.levels?.nl_city_manor||0)*.02))};
})();
let nlAdvancedSettle;
(()=>{
'use strict';
const VERSION=1, HOUR=3600000;
const RANKS=[['Bạch thân',0,0],['Hiệu Úy',80,250],['Đô Úy',200,450],['Thái Thú',450,800],['Trung Lang Tướng',900,1300],['Đại Tướng Quân',1800,2200],['Châu Mục',3500,3400],['Vương',6000,5000]];
const TARGETS=[['changan','Trường An',2,'neutral'],['xuchang','Hứa Xương',4,'wei'],['chengdu','Thành Đô',5,'shu'],['jianye','Kiến Nghiệp',8,'wu'],['hefei','Hợp Phì',12,'wei'],['hanzhong','Hán Trung',16,'shu'],['wuchang','Vũ Xương',20,'wu'],['luoyang','Lạc Dương',24,'neutral']];
const MERCHANTS=[['horse','Thương nhân chiến mã',500,1,850,0],['book','Thương nhân binh thư',800,2,0,180],['treasure','Thương nhân bảo vật',1200,3,1800,60]];
const TREASURE_ROUTES=[['trade-road','Thương lộ Quan Trung',5,30,150,80,650,18],['han-ruins','Di tích Hán Trung',12,60,350,140,1250,36],['royal-vault','Kho cổ Lạc Dương',20,90,700,260,2100,60]];
const TREASURE_COOLDOWN=22*HOUR;
const TASKS=[['rank','Thăng quan lần đầu',1,500,40],['dispatch','Hoàn thành ủy phái',1,400,50],['guild','Gia nhập quân đoàn',1,500,60],['capture','Chiếm thành PvE',1,800,100],['advanced','Đột phá võ tướng',1,1000,150],['trial','Thắng thử thách',1,500,70],['naval','Hoàn thành vận tải biển',1,650,80],['treasure','Hoàn thành Thám Bảo',1,750,100]];
const EVENTS=[['relief','Cứu tế dân chúng',300,100,30],['supply','Tiếp tế quân nhu',0,250,65],['investment','Đầu tư thương mại',500,0,90]];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const owned=id=>typeof id==='string'&&game.roster.includes(id)&&Object.hasOwn(game.hero,id);
const completed=n=>typeof nlProgressionGate==='function'?nlProgressionGate(n):game.cleared.includes(n);
const lv=id=>clamp(nat(game.nlCity?.levels?.[id]),0,20);
const nation=()=>game.nlClassicWorldA4?.nation||'neutral';
const today=()=>{const previous=game.nlClassicAdvanced?.day,current=dayId(),iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);return ((iso(previous)&&iso(current))||(Number.isSafeInteger(previous)&&Number.isSafeInteger(current)))&&previous>current?previous:current;};
function state(){
 if(!obj(game.nlClassicAdvanced))game.nlClassicAdvanced={};
 const s=game.nlClassicAdvanced;s.version=VERSION;
 for(const k of ['growth','territories','milestones','daily','guild','dispatch','naval','treasure','family'])if(!obj(s[k]))s[k]={};
 if(!Array.isArray(s.treasure.discoveries))s.treasure.discoveries=[];
 s.treasure.lastTripAt=nat(s.treasure.lastTripAt);
 if(!obj(s.treasure.job))s.treasure.job=null;
 if(!obj(s.treasure.pendingLoot))s.treasure.pendingLoot=null;
 for(const k of ['claimed','receipts'])if(!Array.isArray(s[k]))s[k]=[];
 s.rank=clamp(nat(s.rank),0,RANKS.length-1);s.happiness=Number.isFinite(s.happiness)?clamp(Math.round(s.happiness),0,100):80;
 if(s.day!==today()){s.day=today();s.daily={};}
 for(const k of ['relief','invest','event','war','trial','donate','ship','treasure','bond','heir'])s.daily[k]=nat(s.daily[k]);
 s.guild.level=clamp(nat(s.guild.level),0,10);s.guild.contribution=nat(s.guild.contribution);
 s.naval.ships=clamp(nat(s.naval.ships),0,10);
 return s;
}
function mark(s,k){s.milestones[k]=nat(s.milestones[k])+1;}
function record(s,id,delta={}){
 s.receipts.push({id,at:Date.now(),delta});s.receipts=s.receipts.slice(-200);save();return true;
}
function done(s,id,delta={}){record(s,id,delta);renderResources();render();return true;}
function canGain(delta){
 return obj(delta)&&Object.entries(delta).every(([k,v])=>['silver','grain','prestige','merit'].includes(k)&&Number.isSafeInteger(v)&&v>=0&&Number.isSafeInteger((k==='merit'?nlAState():game)[k]+v));
}
function gain(delta){for(const [k,v] of Object.entries(delta))(k==='merit'?nlAState():game)[k]+=v;}
function pay(cost){return !battle&&payment(cost);}
function rankUp(){
 const s=state(),next=RANKS[s.rank+1];
 if(battle||nation()==='neutral'||!next||game.prestige<next[1])return false;
 s.rank++;mark(s,'rank');return done(s,'rank:'+s.rank);
}
function salary(){
 const s=state(),r=RANKS[s.rank],delta={silver:Math.floor(r[2]*(.5+s.happiness/200))};
 if(battle||!s.rank||s.salaryDay===today()||!canGain(delta))return false;
 s.salaryDay=today();gain(delta);return done(s,'salary:'+today(),delta);
}
function relief(){
 const s=state();if(s.happiness>=100||s.daily.relief>=3||!pay({grain:120}))return false;
 s.happiness=Math.min(100,s.happiness+12);s.daily.relief++;return done(s,'relief:'+today()+':'+s.daily.relief,{grain:-120});
}
function invest(){
 const s=state(),delta={prestige:25+lv('nl_city_state_office')*4};
 if(nation()==='neutral'||s.daily.invest>=5||!canGain(delta)||!pay({silver:400}))return false;
 gain(delta);s.daily.invest++;return done(s,'investment:'+today()+':'+s.daily.invest,delta);
}
// Existing 12-tax owner still calculates and credits the tax once; A5 only records sentiment.
const priorTax=nlATax;
nlATax=function(){const before=nlAState().taxUsed,out=priorTax.apply(this,arguments);
 if(nlAState().taxUsed>before){const s=state();s.happiness=Math.max(0,s.happiness-3);record(s,'tax-sentiment:'+today()+':'+nlAState().taxUsed);render();}
 return out;
};
function dispatch(id){
 const s=state(),m=MERCHANTS.find(x=>x[0]===id);
 if(!m||s.dispatch.job||!completed(4)||!pay({silver:m[2]}))return false;
 const bonus=Math.min(.25,Math.max(lv('nl_city_bank')*.04+lv('nl_city_trade_society')*.02,lv('nl_city_trade_society')*.04));
 const reward={silver:Math.floor(m[4]*(1+bonus)),merit:m[5]};
 s.dispatch.job={id,until:Date.now()+m[3]*HOUR,reward};return done(s,'dispatch:'+id,{silver:-m[2]});
}
function collectDispatch(){
 const s=state(),j=s.dispatch.job;if(battle||!obj(j)||Date.now()<j.until||!canGain(j.reward))return false;
 delete s.dispatch.job;gain(j.reward);mark(s,'dispatch');return done(s,'dispatch-collect:'+j.id,j.reward);
}
// A6: offline guild and territorial objectives; the actual battle is native P2 campaign.
// Cleared stages are used as garrison opponents; no original stage or skill ID is mutated.
function joinGuild(){
 const s=state();if(s.guild.level||nation()==='neutral'||!completed(4)||!pay({silver:1000}))return false;
 s.guild={level:1,nation:nation(),contribution:0};mark(s,'guild');return done(s,'guild-join',{silver:-1000});
}
function donate(){
 const s=state();if(!s.guild.level||s.daily.donate>=5||s.guild.level>=10||!pay({silver:500}))return false;
 s.guild.contribution+=100;s.daily.donate++;s.guild.level=Math.min(10,1+Math.floor(s.guild.contribution/500));return done(s,'guild-donate:'+today()+':'+s.daily.donate,{silver:-500});
}
// Single native report/settlement route for offline war, defence and trial.
function attachAdvancedObjective(o,t){
 battle.nlAdvancedObjective=o;
 if(typeof nlContentCSettle==='function'){
   battle.nlContentC={kind:'advanced',id:'advanced:'+o.kind+':'+o.id+':'+Date.now(),advancedKind:o.kind,targetId:o.id,nation:o.nation,day:o.day||today(),title:({war:'Công thành',defend:'Thủ thành',trial:'Thí luyện'})[o.kind]+' · '+t[1],xp:95+t[2]*12};
 }
}
nlAdvancedSettle=function(o){
 const s=state(),t=TARGETS.find(x=>x[0]===o.targetId);
 if(!t||typeof o.id!=='string'||s.receipts.some(r=>r.id===o.id))return {};
 let reward,merit;
 if(o.advancedKind==='war'){
   if(s.territories[o.targetId]||o.nation!==nation())return {};
   reward={silver:500+t[2]*65,grain:120+t[2]*18,prestige:20+t[2]*3};merit=30+t[2]*4;
 }else if(o.advancedKind==='defend'){
   const terr=s.territories[o.targetId];
   if(!terr||terr.nation!==o.nation||terr.defenseDay!==o.day||terr.defenseWonDay===o.day)return {};
   reward={silver:300+t[2]*35};merit=20+t[2]*3;
 }else if(o.advancedKind==='trial'){
   reward={silver:350+t[2]*45,grain:80+t[2]*15,prestige:10+t[2]};merit=15+t[2]*3;
 }else return {};
 if(!canGain({...reward,merit}))return {};
 if(o.advancedKind==='war'){s.territories[o.targetId]={nation:o.nation,at:Date.now(),fortLevel:1};mark(s,'capture');}
 else if(o.advancedKind==='defend'){s.territories[o.targetId].defenseWonDay=o.day;mark(s,'defend');}
 else if(!s.milestones['trial:'+o.targetId]){s.milestones['trial:'+o.targetId]=1;mark(s,'trial');}
 nlAState().merit+=merit;o.meritAward=merit;
 // Do not save intermediate state: finishBattle credits the returned reward, records report and saves once.
 s.receipts.push({id:o.id,at:Date.now(),delta:{...reward,merit}});s.receipts=s.receipts.slice(-200);
 return reward;
};
function challenge(kind,id){
 const s=state(),t=TARGETS.find(x=>x[0]===id);
 if(battle||!t||!completed(t[2])||!Array.isArray(game.slots)||!game.slots.some(Boolean)||nlAState().orders<1)return false;
 if(kind==='war'&&(!s.guild.level||nation()==='neutral'||s.territories[id]||t[3]===nation()||s.daily.war>=3))return false;
 if(kind==='trial'&&(s.daily.trial>=3||!completed(4)))return false;
 if(!['war','trial'].includes(kind))return false;
 const prior=battle;beginBattle(t[2],'campaign');
 if(prior||!battle||battle.replay||battle.mode!=='campaign'||battle.stage!==t[2]||battle.finished)return false;
 attachAdvancedObjective({kind,id,nation:nation(),stage:t[2]},t);
 s.daily[kind]++;record(s,kind+'-start:'+id);return true;
}
const priorFinish=finishBattle;
finishBattle=function(){
 const b=battle,o=b?.nlAdvancedObjective,live=b&&!b.finished&&!b.replay&&o;
 const result=priorFinish.apply(this,arguments);
 if(!live||battle!==b||!b.finished||!b.won||b.nlAdvancedSettled||b.nlContentC?.kind==='advanced')return result;
 b.nlAdvancedSettled=true;const s=state();
 // Native first-clear/loot settlement has already happened. This is a distinct one-time objective reward.
 if(o.kind==='war'&&!s.territories[o.id]){s.territories[o.id]={nation:o.nation,at:Date.now()};mark(s,'capture');}
 if(o.kind==='defend'&&s.territories[o.id]?.nation===o.nation&&s.territories[o.id].defenseDay===o.day&&s.territories[o.id].defenseWonDay!==o.day){
  const t=TARGETS.find(x=>x[0]===o.id),reward={silver:300+t[2]*35,merit:20+t[2]*3};
  if(canGain(reward)){s.territories[o.id].defenseWonDay=o.day;gain(reward);mark(s,'defend');record(s,'defend-reward:'+o.id+':'+o.day,reward);}
 }
 if(o.kind==='trial'&&!s.milestones['trial:'+o.id]){s.milestones['trial:'+o.id]=1;mark(s,'trial');}
 record(s,o.kind+'-victory:'+o.id);return result;
};
// A captured city is a persistent asset: fort level and optional native defence.
 // All costs/rewards are original offline balance, not a Mobile server contract.
function territoryQuote(id){
 const s=state(),t=TARGETS.find(x=>x[0]===id),owned=s.territories[id];
 if(!t||!owned||owned.nation!==nation())return null;
 const level=clamp(nat(owned.fortLevel)||1,1,5),next=level+1;
 return {id,level,max:5,upgrade:next<=5?{silver:800*next+t[2]*50,grain:200*next}:null,
  income:{silver:350+120*(level-1),prestige:15+3*(level-1)},defended:owned.defenseDay===today(),
  canDefend:!battle&&owned.defenseDay!==today()&&s.daily.war<3&&nlAState().orders>=1&&game.slots.some(Boolean)};
}
function fortify(id){
 const s=state(),q=territoryQuote(id);if(!q?.upgrade||!pay(q.upgrade))return false;
 s.territories[id].fortLevel=q.level+1;return done(s,'fort:'+id+':'+(q.level+1),Object.fromEntries(Object.entries(q.upgrade).map(([k,v])=>[k,-v])));
}
function defend(id){
 const s=state(),q=territoryQuote(id),t=TARGETS.find(x=>x[0]===id);if(!q?.canDefend||!t)return false;
 beginBattle(t[2],'campaign');
 if(!battle||battle.replay||battle.finished||battle.stage!==t[2]||battle.mode!=='campaign')return false;
 attachAdvancedObjective({kind:'defend',id,nation:nation(),stage:t[2],day:today()},t);
 // Defence is a new challenge, not a second capture. Forts improve actual physical defence.
 for(const u of battle.p||[])for(const k of ['def','tdef','mdef'])if(Number.isFinite(u[k]))u[k]=Math.max(1,Math.round(u[k]*(1+.04*(q.level-1))));
 if(typeof p2Snapshot==='function')battle.opening=p2Snapshot();
 s.daily.war++;s.territories[id].defenseDay=today();record(s,'defend-start:'+id+':'+today());return true;
}
function territoryIncome(){
 const s=state(),count=Object.keys(s.territories).filter(id=>TARGETS.some(t=>t[0]===id)&&s.territories[id]?.nation===nation()).length;
 const delta=Object.keys(s.territories).map(territoryQuote).filter(Boolean).reduce((sum,q)=>({silver:sum.silver+q.income.silver,prestige:sum.prestige+q.income.prestige}),{silver:0,prestige:0});
 if(battle||!count||s.territoryDay===today()||!canGain(delta))return false;
 s.territoryDay=today();gain(delta);return done(s,'territory-income:'+today(),delta);
}
// A7: same hero records and existing A4 rebirth map. No second rebirth count.
function growth(id){const s=state();if(!owned(id))return null;if(!obj(s.growth[id]))s.growth[id]={};return s.growth[id];}
function breakthrough(id){
 const s=state(),h=owned(id)?game.hero[id]:null,g=growth(id);
 if(!h||h.level<40||g.advanced||!nlV3WebGate(12)||!nlClassicGrowthPolicy.canBreakthrough()||!pay({silver:3000,merit:300}))return false;
 g.advanced=true;mark(s,'advanced');return done(s,'breakthrough:'+id,{silver:-3000,merit:-300});
}
function advancedTrain(id){
 const s=state(),h=owned(id)?game.hero[id]:null,g=growth(id),d=NL_GAME_DATA.heroes.training;
 if(!h||!g.advanced||h.level>=nlClassicGrowthPolicy.cap(id)||!pay({silver:900,merit:60}))return false;
 const xp=Math.floor(900*(1+nlClassicGrowthPolicy.trainingBonus()));h.xp=nat(h.xp)+xp;
 while(h.level<nlClassicGrowthPolicy.cap(id)&&h.xp>=h.level*d.xpRequiredPerHeroLevel){h.xp-=h.level*d.xpRequiredPerHeroLevel;h.level++;}
 countTask('train');return done(s,'advanced-train:'+id,{silver:-900,merit:-60});
}
// Keep already purchased A7 bonuses; future awakening uses the canonical hero panel.
function awaken(id){return false;}
// Dinh Phủ / Tri kỷ / Quý tử — offline original progression (all rates SIMULATED).
const FAMILY_PATHS=[['martial','Võ học','atk','catk'],['guardian','Hộ quốc','def','tdef'],['strategy','Mưu học','matk','mdef']];
function familyState(){const s=state(),f=s.family;
 if(!obj(f.bonds))f.bonds={};if(!obj(f.heirs))f.heirs={};
 return f;
}
function familyPath(path){return FAMILY_PATHS.find(x=>x[0]===path);}
function familyProfile(id){const f=familyState(),b=f.bonds[id],h=f.heirs[id];
 return {bond:familyPath(b?.path)?{path:b.path,level:clamp(nat(b.level),1,5)}:null,heir:familyPath(h?.path)?{path:h.path,level:clamp(nat(h.level),1,10)}:null};
}
function familyOpen(id){return owned(id)&&completed(8)&&lv('nl_city_manor')>=1&&game.hero[id].level>=15;}
function bondCost(level){return {silver:500*level,grain:100*level};}
function heirCost(level){return {silver:1000*level,merit:30*level};}
function visitBond(id,path){
 const s=state(),f=familyState(),p=familyProfile(id),next=(p.bond?.level||0)+1,def=familyPath(path);
 if(game.nlContentC?.mobileBeautyAssigned?.[id]||!def||!familyOpen(id)||s.daily.bond>=5||next>5||(p.bond&&p.bond.path!==path))return false;
 const cost=bondCost(next);if(!pay(cost))return false;
 f.bonds[id]={path,level:next};s.daily.bond++;return done(s,'bond:'+id+':'+next,{silver:-cost.silver,grain:-cost.grain});
}
function trainHeir(id,path){
 const s=state(),f=familyState(),p=familyProfile(id),next=(p.heir?.level||0)+1,def=familyPath(path);
 if(!def||!familyOpen(id)||!completed(16)||!p.bond||p.bond.level<3||lv('nl_city_manor')<2||s.daily.heir>=3||next>10||(p.heir&&p.heir.path!==path))return false;
 const cost=heirCost(next);if(!pay(cost))return false;
 f.heirs[id]={path,level:next};s.daily.heir++;return done(s,'heir:'+id+':'+next,{silver:-cost.silver,merit:-cost.merit});
}
function familyBonus(id){
 const f=familyProfile(id),out={};
 for(const [p,rate] of [[game.nlContentC?.mobileBeautyAssigned?.[id]?null:f.bond,.01],[f.heir,.005]])if(p){const def=familyPath(p.path);for(const k of def.slice(2))out[k]=(out[k]||0)+p.level*rate;}
 return out;
}
const priorUnit=p2Unit;
p2Unit=function(id,team,slot,stage){
 const u=priorUnit(id,team,slot,stage);
 if(team!=='p'||!u||!owned(id)||battle?.mode==='cltq')return u;
 const g=game.nlClassicAdvanced?.growth?.[id];
 if(g?.awakened)for(const k of ['atk','catk','matk'])if(Number.isFinite(u[k]))u[k]=Math.round(u[k]*1.05);
 for(const [k,v] of Object.entries(familyBonus(id)))if(Number.isFinite(u[k]))u[k]=Math.round(u[k]*(1+v));
 return u;
};
// A8: achievements, daily activities, repeatable native battles and first-win progress.
function event(id){
 const s=state(),e=EVENTS.find(x=>x[0]===id),delta=e?{merit:e[4]}:{};
 if(!e||s.daily.event>=3||!completed(2)||!canGain(delta)||!pay({silver:e[2],grain:e[3]}))return false;
 if(id==='relief')s.happiness=Math.min(100,s.happiness+8);
 gain(delta);s.daily.event++;return done(s,'event:'+today()+':'+s.daily.event,delta);
}
function achievement(id){
 const s=state(),q=TASKS.find(x=>x[0]===id),delta=q?{silver:q[3],merit:q[4]}:{};
 if(battle||!q||s.claimed.includes(id)||nat(s.milestones[id])<q[2]||!canGain(delta))return false;
 s.claimed.push(id);gain(delta);return done(s,'achievement:'+id,delta);
}
// A9: consume actual built facility levels, not duplicate city production/timers.
// Cargo logistics; native naval battles are delegated to Content C below.
function buildShip(){
 const s=state(),cap=Math.min(10,lv('nl_city_dock'));
 if(s.naval.ships>=cap||lv('nl_city_naval_port')<1||!pay({silver:2500,grain:600}))return false;
 s.naval.ships++;return done(s,'ship-build:'+s.naval.ships,{silver:-2500,grain:-600});
}
function seaTrade(){
 const s=state();if(!s.naval.ships||s.naval.job||Math.max(lv('nl_city_cargo_port'),lv('nl_city_naval_port'))<1||s.daily.ship>=2||!pay({grain:400,silver:600}))return false;
 const cap=Math.min(2000,Math.max(lv('nl_city_navy_warehouse'),lv('nl_city_dock'))*200),training=Math.min(.21,lv('nl_city_naval_drill')*.035),
 bonus=Math.min(.25,Math.max(lv('nl_city_cargo_port'),lv('nl_city_naval_port'))*.03),time=Math.floor(2*HOUR*(1-Math.min(.12,Math.max(lv('nl_city_lighthouse'),lv('nl_city_naval_port'))*.02)));
 const reward={silver:Math.floor((1100+s.naval.ships*100+cap*.1)*(1+bonus)),merit:Math.floor(50*(1+training))};
 s.naval.job={until:Date.now()+time,reward};s.daily.ship++;return done(s,'sea-start:'+today()+':'+s.daily.ship,{grain:-400,silver:-600});
}
function collectSea(){
 const s=state(),j=s.naval.job;if(battle||!obj(j)||Date.now()<j.until||!canGain(j.reward))return false;
 delete s.naval.job;gain(j.reward);mark(s,'naval');return done(s,'sea-collect',j.reward);
}
function treasureLootLabel(id){
 return EQUIPMENT[id]?.name||(typeof NL_ITEM_CATALOGUE!=='undefined'?NL_ITEM_CATALOGUE.items.find(x=>x.id===id)?.name:null)||id;
}
function startTreasure(id){
 const s=state(),r=TREASURE_ROUTES.find(x=>x[0]===id),now=Date.now();
 if(battle||!r||s.treasure.job||s.treasure.pendingLoot||!completed(r[2])||s.daily.treasure>=1||
    (s.treasure.lastTripAt&&now<s.treasure.lastTripAt+TREASURE_COOLDOWN)||!pay({silver:r[4],grain:r[5]}))return false;
 const trip={routeId:id,startedAt:now,until:now+r[3]*60000,reward:{silver:r[6],merit:r[7]},
  lootStage:r[2],lootReceipt:'nla59:treasure:'+id+':'+now};
 s.treasure.job=trip;s.treasure.lastTripAt=now;s.daily.treasure++;
 return done(s,'treasure-start:'+id+':'+now,{silver:-r[4],grain:-r[5]});
}
function collectTreasure(){
 const before=state(),job=before.treasure.job,route=job&&TREASURE_ROUTES.find(x=>x[0]===job.routeId);
 if(battle||!obj(job)||!route||before.treasure.pendingLoot||Date.now()<job.until||!canGain(job.reward)||typeof nlItemApi==='undefined'||typeof nlItemLootForStage!=='function')return false;
 const lootId=nlItemLootForStage(job.lootStage);if(!lootId)return false;
 const grant=nlItemApi.grant(game,[{id:lootId,quantity:1}],job.lootReceipt);
 const capacityErrors=['EQUIPMENT_CAPACITY','STACK_CAPACITY','STACK_KIND_CAPACITY'];
 if(!grant.ok&&!capacityErrors.includes(grant.code))return false;
 if(grant.ok&&!grant.duplicate)Object.assign(game,grant.state);
 const settled=state(),treasure=settled.treasure,completedJob=treasure.job;
 treasure.job=null;
 treasure.discoveries.push({routeId:completedJob.routeId,at:Date.now(),lootId,receipt:completedJob.lootReceipt});
 treasure.discoveries=treasure.discoveries.slice(-200);
 treasure.pendingLoot=grant.ok?null:{id:lootId,receipt:completedJob.lootReceipt};
 gain(completedJob.reward);mark(settled,'treasure');
 return done(settled,'treasure-collect:'+completedJob.lootReceipt,completedJob.reward);
}
function claimTreasureLoot(){
 const s=state(),pending=s.treasure.pendingLoot;
 if(battle||!obj(pending)||typeof nlItemApi==='undefined')return false;
 const grant=nlItemApi.grant(game,[{id:pending.id,quantity:1}],pending.receipt);
 if(!grant.ok)return false;
 if(!grant.duplicate)Object.assign(game,grant.state);
 const settled=state();settled.treasure.pendingLoot=null;
 return done(settled,'treasure-loot-claim:'+pending.receipt);
}
let tabA='office',page=0,hero='';
const tabs=[['office','Quan chức'],['treasure','Thám Bảo'],['merchant','Ủy phái'],['guild','Quân đoàn'],['war','Quốc chiến'],['growth','Dưỡng tướng'],['family','Dinh Phủ'],['trial','Thí luyện'],['events','Hoạt động'],['achieve','Thành tựu'],['naval','Hải chiến'],['facility','Công trình']];
const btn=(action,id,label,disabled=false)=>'<button class="gold-button" data-nla59-action="'+action+'" data-nla59-id="'+esc(id)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const row=(title,desc,actions='')=>'<div class="nla59-row"><div><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></div><div>'+actions+'</div></div>';
const countdown=j=>Date.now()>=j.until?'Có thể nhận':Math.ceil((j.until-Date.now())/60000)+' phút';
const pages=(list,renderRow)=>list.slice(page*4,page*4+4).map(renderRow).join('')+(list.length>4?'<div class="nla59-tabs">'+btn('page','prev','Trước',page===0)+btn('page','next','Sau',page>=Math.ceil(list.length/4)-1)+'</div>':'');
function panel(){
 const s=state(),locked=Boolean(battle);let b='';
 if(!owned(hero))hero=game.roster[0]||'';
 if(tabA==='office'){
  const rank=RANKS[s.rank],next=RANKS[s.rank+1];
  b=row(rank[0],'Uy danh '+fmt(game.prestige)+' · '+(next?'Tiếp: '+next[0]+' / '+next[1]:'Đã tối đa'),btn('rank','','Thăng quan',locked||nation()==='neutral'||!next||game.prestige<next[1]))+
  row('Bổng lộc','Hằng ngày · cơ sở '+fmt(rank[2])+' Bạc · dân tâm ảnh hưởng',btn('salary','','Nhận',locked||!s.rank||s.salaryDay===today()))+
  row('Dân tâm',s.happiness+'/100 · cứu tế 120 Lương',btn('relief','','Cứu tế',locked||s.happiness>=100||s.daily.relief>=3))+
  row('Đầu tư quốc gia','400 Bạc → Uy danh · '+s.daily.invest+'/5',btn('invest','','Đầu tư',locked||nation()==='neutral'||s.daily.invest>=5));
 }else if(tabA==='merchant'){
  b=s.dispatch.job?row('Ủy phái đang thực hiện',countdown(s.dispatch.job),btn('dispatch-collect','','Nhận',locked||Date.now()<s.dispatch.job.until)):MERCHANTS.map(m=>row(m[1],m[2]+' Bạc · '+m[3]+' giờ · thu Bạc/Chiến công mô phỏng',btn('dispatch',m[0],'Ủy phái',locked||!completed(4)))).join('');
 }else if(tabA==='treasure'){
  const t=s.treasure,now=Date.now(),cooling=t.lastTripAt&&now<t.lastTripAt+TREASURE_COOLDOWN;
  if(t.job){const r=TREASURE_ROUTES.find(x=>x[0]===t.job.routeId);b=row(r?.[1]||'Đang Thám Bảo',countdown(t.job)+' · thưởng '+fmt(t.job.reward.silver)+' Bạc + '+fmt(t.job.reward.merit)+' Chiến công + 1 vật phẩm',btn('treasure-collect','','Nhận',locked||now<t.job.until));}
  else b=TREASURE_ROUTES.map(r=>row(r[1],
   'Mở sau ải '+r[2]+' · '+r[3]+' phút · '+fmt(r[4])+' Bạc + '+fmt(r[5])+' Lương → '+fmt(r[6])+' Bạc + '+fmt(r[7])+' Chiến công + trang bị/vật phẩm (SIMULATED)',
   btn('treasure',r[0],t.pendingLoot?'Nhận vật phẩm cũ trước':cooling?'Đang hồi lượt':'Khởi hành',locked||!!t.pendingLoot||!completed(r[2])||s.daily.treasure>=1||Boolean(cooling)))).join('');
  if(t.pendingLoot)b+=row('Vật phẩm Thám Bảo chờ nhận',treasureLootLabel(t.pendingLoot.id)+' · kho đầy ở lần nhận trước',btn('treasure-loot','','Nhận vật phẩm',locked));
  b+='<p class="tiny">Một chuyến mỗi ngày, kèm hồi lượt 22 giờ. Thời gian chạy khi đóng game; vật phẩm dùng kho trang bị hiện có. Công thức thưởng là SIMULATED.</p>';
 }else if(tabA==='guild'){
  b=row('Quân đoàn '+(s.guild.level?({'wei':'Ngụy','shu':'Thục','wu':'Ngô'}[s.guild.nation]||''):'chưa gia nhập'),'Offline · cấp '+s.guild.level+' · cống hiến '+s.guild.contribution,btn('join','','Gia nhập',locked||s.guild.level>0||nation()==='neutral'||!completed(4)))+
  row('Cống hiến','500 Bạc → 100 cống hiến · '+s.daily.donate+'/5',btn('donate','','Đóng góp',locked||!s.guild.level||s.daily.donate>=5||s.guild.level>=10))+
  row('Thu nhập lãnh địa',Object.keys(s.territories).length+' thành đã chiếm',btn('territory','','Thu',locked||s.territoryDay===today()||!Object.keys(s.territories).length));
 }else if(tabA==='war'||tabA==='trial'){
  const war=tabA==='war';
  b='<p class="tiny">'+(war?'Quốc chiến PvE offline · quân địch mô phỏng từ ải đã thắng.':'Thử thách bổ sung trên P2 · không thay Tháp Thí Luyện gốc.')+' Lượt '+s.daily[tabA]+'/3 · tốn 1 Quân lệnh theo lõi.</p>'+
  pages(TARGETS,t=>row(t[1],(s.territories[t[0]]&&war?'Đã chiếm':s.milestones['trial:'+t[0]]&&!war?'Đã thắng':'Ải đối thủ '+t[2]),btn(tabA,t[0],war?'Công thành':'Thử sức',locked||!completed(t[2])||s.daily[tabA]>=3||(war&&(!s.guild.level||t[3]===nation()||!!s.territories[t[0]])))));
  if(war){const forts=Object.keys(s.territories).map(territoryQuote).filter(Boolean);b+=forts.length?'<h4>Lãnh địa đã chiếm</h4>'+forts.map(q=>row(TARGETS.find(t=>t[0]===q.id)[1]+' · Thành phòng '+q.level+'/5','Thu mỗi ngày '+q.income.silver+' Bạc / '+q.income.prestige+' Uy danh', (q.upgrade?btn('fortify',q.id,'Nâng · '+q.upgrade.silver+' Bạc / '+q.upgrade.grain+' Lương',locked):'')+btn('defend',q.id,q.defended?'Đã phòng thủ':'Thủ thành',locked||!q.canDefend))).join(''):'';}
 }else if(tabA==='growth'){
  const h=owned(hero)?game.hero[hero]:null,g=h?growth(hero):null,n=nat(game.nlClassicWorldA4?.rebirth?.[hero]);
  b='<label>Võ tướng <select data-nla59-hero>'+game.roster.filter(owned).map(id=>'<option value="'+esc(id)+'" '+(id===hero?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join('')+'</select></label>';
  if(h)b+=row('Đột phá','Cấp '+h.level+' · mở trần '+(g.advanced?nlClassicGrowthPolicy.cap(hero):60)+' · qua ải 12 · Thành Chính '+nlClassicGrowthPolicy.breakthroughHall(),btn('breakthrough',hero,'Đột phá',locked||g.advanced||h.level<40||!nlV3WebGate(12)||!nlClassicGrowthPolicy.canBreakthrough()))+
  row('Huấn luyện cao cấp','900 Bạc + 60 Chiến công · XP chịu ảnh hưởng Thao Trường/Dinh Phủ',btn('train',hero,'Luyện',locked||!g.advanced||h.level>=nlClassicGrowthPolicy.cap(hero)))+
  row('Chuyển sinh','Lần '+n+'/10 · yêu cầu cấp '+(g.advanced?nlClassicGrowthPolicy.rebirthGate(hero):'60 sau đột phá')+' · Thành Chính '+nlClassicGrowthPolicy.rebirthHall(hero)+' · giữ cấp và EXP · '+fmt(nlHeroV2RebirthQuote(hero).silver)+' Bạc + '+fmt(nlHeroV2RebirthQuote(hero).merit)+' Chiến công · '+nlHeroV2RebirthQuote(hero).dan+' Chuyển Sinh Đan (có '+nlHeroV2RebirthQuote(hero).ownedDan+') · Ải Web '+nlHeroV2RebirthQuote(hero).stage,btn('rebirth',hero,'Chuyển sinh',locked||!g.advanced||n>=10||h.level<nlClassicGrowthPolicy.rebirthGate(hero)||!nlHeroV2RebirthQuote(hero).ready||game.silver<nlHeroV2RebirthQuote(hero).silver||nlAState().merit<nlHeroV2RebirthQuote(hero).merit))+
  row('Giác ngộ',g.awakened?'Đã giác ngộ cũ · bảo lưu +5% công':'Giác ngộ theo phẩm chất tại Võ Tướng','<button class="dark-button" data-tab="heroes">Võ Tướng</button>');
 }else if(tabA==='family'){
  const p=familyProfile(hero),open=familyOpen(hero),heirOpen=open&&completed(16)&&(p.bond?.level||0)>=3&&lv('nl_city_manor')>=2;
  b='<label>Võ tướng <select data-nla59-hero>'+game.roster.map(id=>'<option value="'+esc(id)+'" '+(id===hero?'selected':'')+'>'+esc(HEROES[id]?.name||id)+'</option>').join('')+'</select></label>';
  b+='<p>Tri kỷ: mở sau ải 8, tướng cấp 15, Dinh Phủ cấp 1. Thăm hỏi '+s.daily.bond+'/5 hôm nay.</p>';
  b+=(p.bond?FAMILY_PATHS.filter(x=>x[0]===p.bond.path):FAMILY_PATHS).map(x=>{const level=p.bond?.level||0,cost=bondCost(level+1);return row('Tri kỷ · '+x[1],'Cấp '+level+'/5 · +'+level+'% hai thuộc tính '+x.slice(2).join('/')+' · '+(level>=5?'Tối đa':fmt(cost.silver)+' Bạc + '+fmt(cost.grain)+' Lương'),btn('bond',x[0],level?'Thăm hỏi':'Kết giao',locked||!open||level>=5||s.daily.bond>=5));}).join('');
  b+='<p>Quý tử: mở sau ải 16, Tri kỷ cấp 3, Dinh Phủ cấp 2. Giáo dưỡng '+s.daily.heir+'/3 hôm nay.</p>';
  b+=(p.heir?FAMILY_PATHS.filter(x=>x[0]===p.heir.path):FAMILY_PATHS).map(x=>{const level=p.heir?.level||0,cost=heirCost(level+1);return row('Quý tử · '+x[1],'Cấp '+level+'/10 · +'+(level*.5)+'% '+x.slice(2).join('/')+' · '+(level>=10?'Tối đa':fmt(cost.silver)+' Bạc + '+fmt(cost.merit)+' Chiến công'),btn('heir',x[0],level?'Giáo dưỡng':'Chọn hướng',locked||!heirOpen||level>=10||s.daily.heir>=3));}).join('');
  b+='<p class="tiny">Mô phỏng Dinh Phủ offline, không có hệ thống sinh sản. Chỉ số hỗ trợ trực tiếp võ tướng đã chọn; công thức SIMULATED.</p>';
 }else if(tabA==='events'){
  b=EVENTS.map(e=>row(e[0]==='relief'?'Cứu tế':e[0]==='supply'?'Tiếp tế':'Thương mại',e[2]+' Bạc + '+e[3]+' Lương → '+e[4]+' Chiến công',btn('event',e[0],'Thực hiện',locked||s.daily.event>=3||!completed(2)))).join('')+'<p>Hoạt động '+s.daily.event+'/3 hôm nay.</p>';
 }else if(tabA==='achieve'){
  b=pages(TASKS,q=>row(q[1],Math.min(nat(s.milestones[q[0]]),q[2])+'/'+q[2]+' · '+q[3]+' Bạc + '+q[4]+' Chiến công',btn('achievement',q[0],s.claimed.includes(q[0])?'Đã nhận':'Nhận',locked||s.claimed.includes(q[0])||nat(s.milestones[q[0]])<q[2])));
 }else if(tabA==='naval'){
  b=row('Đóng tàu hậu cần','Tàu '+s.naval.ships+'/'+Math.min(10,lv('nl_city_dock'))+' · cần Hải Cảng, Bến Thuyền',btn('ship','','Đóng tàu',locked||lv('nl_city_naval_port')<1||s.naval.ships>=Math.min(10,lv('nl_city_dock'))))+
  (s.naval.job?row('Vận tải biển',countdown(s.naval.job),btn('sea-collect','','Nhận',locked||Date.now()<s.naval.job.until)):row('Vận tải biển','600 Bạc + 400 Lương · cần Cảng Hàng Hóa',btn('sea','','Xuất hải',locked||!s.naval.ships||Math.max(lv('nl_city_cargo_port'),lv('nl_city_naval_port'))<1||s.daily.ship>=2)));
  if(typeof nlContentCNaval!=='undefined'&&nlContentCNaval){const routes=nlContentCNaval.routes();b+='<h4>Hải chiến PvE · '+routes[0].attempts+'/2 lượt hôm nay</h4>'+routes.map(q=>row(q.name,'Ải '+q.gate+' · Hải Cảng '+q.port+' · '+q.ships+' tàu · Thao Trường Thủy Quân 1 · '+q.reward.silver+' Bạc / '+q.reward.merit+' Chiến công',btn('naval-fight',q.id,q.first?'Khiêu chiến':'Tái chiến',locked||!q.ready))).join('')+'<p class="tiny">Hải chiến offline, thuyền nguồn Mobile, trận pháp và phần thưởng mô phỏng. Dùng đội hình P2 hiện hữu; mỹ thuật tàu chưa sản xuất.</p>';}
 }else{
  b=pages([['nl_city_drillground','Thao Trường','XP huấn luyện'],['nl_city_manor','Dinh Phủ','XP huấn luyện'],['nl_city_state_office','Quốc Chính','Uy danh khi đầu tư'],['nl_city_bank','Tiền Trang','Lợi nhuận ủy phái'],['nl_city_trade_society','Thương Xã','Lợi nhuận ủy phái'],['nl_city_dock','Bến Thuyền','Số tàu vận tải'],['nl_city_cargo_port','Cảng Hàng Hóa','Thu nhập hải vận'],['nl_city_naval_drill','Thao Trường Thủy Quân','Chiến công hải vận'],['nl_city_navy_warehouse','Kho Hải Quân','Sức chứa hải vận'],['nl_city_lighthouse','Hải Đăng','Thời gian vận tải'],['nl_city_workshop','Công Tượng Phường','Giảm Bạc khi cường hóa'],['nl_city_engraving','Khắc Văn','Giảm Bạc khi cường hóa'],['nl_city_warehouse','Kho','+5 ô trang bị mỗi cấp']],x=>row(x[1],'Cấp '+lv(x[0])+' · '+x[2]));
 }
 return '<section class="panel mini-box nla59" data-nla59-panel><h3>Triều Chính · Quân Đoàn · Thiên Hạ</h3><div class="nla59-tabs">'+tabs.map(t=>'<button class="dark-button '+(tabA===t[0]?'picked':'')+'" data-nla59-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+b+'<p class="tiny">Mô phỏng WEB cổ điển · offline · Save v5.</p></section>';
}
const previousCity=renderCity;renderCity=function(){return previousCity()+panel();};
window.__NL_HERO_GROWTH_ROUTE__=id=>{
 if(battle||!owned(id))return false;
 hero=id;tabA='growth';page=0;tab='city';render();
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.__NL_PLAYER_GUIDE_REVEAL__?.('city','[data-nla59-panel]')));
 return true;
};
document.addEventListener('click',e=>{
 const t=e.target.closest?.('[data-nla59-tab]');if(t){tabA=t.dataset.nla59Tab;page=0;render();return;}
 const b=e.target.closest?.('[data-nla59-action]');if(!b||b.disabled)return;
 const k=b.dataset.nla59Action,id=b.dataset.nla59Id;
 if(k==='page'){page=Math.max(0,page+(id==='next'?1:-1));render();return;}
 if(k==='rebirth'){if(window.confirm('Chuyển sinh giữ cấp và EXP, tốn '+fmt(nlHeroV2RebirthQuote(id).silver)+' Bạc và '+fmt(nlHeroV2RebirthQuote(id).merit)+' Chiến công, '+nlHeroV2RebirthQuote(id).dan+' Chuyển Sinh Đan. Xác nhận?')&&!nlClassicA4Rebirth(id))toast('Chưa đủ điều kiện.');return;}
 const actions={rank:rankUp,salary,relief,invest,dispatch,'dispatch-collect':collectDispatch,treasure:startTreasure,'treasure-collect':collectTreasure,'treasure-loot':claimTreasureLoot,join:joinGuild,donate,territory:territoryIncome,fortify,defend,war:id=>challenge('war',id),trial:id=>challenge('trial',id),breakthrough,train:advancedTrain,awaken,event,achievement,ship:buildShip,sea:seaTrade,'sea-collect':collectSea,'naval-fight':id=>typeof nlContentCNaval!=='undefined'&&nlContentCNaval?.start(id)};
 if(typeof actions[k]==='function'&&!actions[k](id))toast('Chưa đủ điều kiện hoặc tài nguyên.');
});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-nla59-hero]')&&owned(e.target.value)){hero=e.target.value;render();}});
const css=document.createElement('style');css.textContent='.nla59-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}.nla59-tabs button,.nla59-row button{font-size:11px;padding:5px 8px}.nla59-row{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #665e43;padding:5px 0}.nla59-row b,.nla59-row small{display:block}.nla59-row small{font-size:10px;color:#c4bda8}.nla59 p{font-size:11px;margin:5px 0}.nla59 select{max-width:100%}@media(max-width:480px){.nla59{padding:6px}.nla59-row{padding:3px 0}.nla59-tabs button{padding:4px 6px}}';document.head.appendChild(css);
if(window.__P2_ENABLE_QA__)window.__NL_ADVANCED_QA__=Object.freeze({state:()=>structuredClone(state()),rankUp,salary,relief,invest,dispatch,collectDispatch,startTreasure,collectTreasure,claimTreasureLoot,treasureRoutes:TREASURE_ROUTES,joinGuild,donate,challenge,territoryIncome,territoryQuote,fortify,defend,breakthrough,advancedTrain,awaken,visitBond,trainHeir,familyProfile,familyBonus,event,achievement,buildShip,seaTrade,collectSea,panel,source:'PROJECT_SIMULATED'});
})();
// === end NL-CLASSIC-A5-A9-V1 ===
