'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../../tools/nl_content_c_runtime.js'),'utf8');
const extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const baiRenStatusValue=src.match(/MOBILE_SOURCE_BAI_REN_STATUS='([^']+)'/)?.[1];
const nghiaTuyetStatusValue=src.match(/MOBILE_SOURCE_NGHIA_TUYET='([^']+)'/)?.[1];
const turnMoraleStatusValue=src.match(/MOBILE_SOURCE_TURN_MORALE='([^']+)'/)?.[1];
assert.ok(baiRenStatusValue,'fixture must receive the runtime Bạch Nhẫn status identity');
assert.ok(nghiaTuyetStatusValue,'fixture must receive the runtime Nghĩa Tuyệt status identity');
assert.ok(turnMoraleStatusValue,'fixture must receive the runtime periodic morale status identity');
const helpers=extract('function mobileBookHas(','function mobileSingleHit(')+extract('function mobileBookCleanse(','function mobileApplyTurnPassives(');
const wikiValueHelper=extract('function wikiValue(','function wikiEliteShield(');
const lureMoraleHelper=extract('function mobileApplySourceLureMorale(','function mobileBookSpring(');
function run(id,grade,roll,turn=2){
 const ally={name:'A',hp:50,maxHp:100,morale:0,slot:0,effects:[],nlMobileTraining:{book:{id,grade,name:'Book',desc:'test'}},nlMobileBookTurns:turn};
 const enemy={hp:100,maxHp:100,morale:100,slot:0,effects:[{kind:'buff',turns:2}]};
 const ctx={battle:{p:[ally],e:[enemy]},nat:x=>Math.max(0,Math.floor(Number(x)||0)),mobileTextKey:x=>x,p2Random:()=>roll,p2Snapshot:()=>({}),
 NL_GAME_DATA:{statusEffects:{effects:{buff:{polarity:'beneficial',dispelPolicy:'removable'}}}},
 applyMobileSourceStatus:(u,a)=>{u.effects.push({kind:a.kind,turns:a.turns,mobileSourceValues:a.values});return true;},actor:ally,ally,enemy,event:{actor:'A',mode:'normal',description:'test'}};
 ctx.MOBILE_SOURCE_NO_HEAL='mobile-source-no-heal';
 for(const k of ['BREAK','BREAK2','SILENCE','ATTR','SPRING','MOON','IMMUNE','VITAL','MORALE_GUARD','SHIELD_STATUS'])ctx['MOBILE_BOOK_'+k]=k;
 vm.createContext(ctx);vm.runInContext(helpers+';mobileBookAction(actor,event);',ctx);return ctx;
}
test('Dao Duc grades and sixth action duration',()=>{assert.equal(run('7',1,.25).enemy.effects.length,1);assert.equal(run('7',1,.24).enemy.effects.at(-1).kind,'BREAK');const c=run('7',5,0,5);assert.equal(c.enemy.effects.at(-1).turns,2);assert.equal(c.ally.effects.at(-1).mobileSourceValues.layers,2);});
test('Thanh Linh removes buffs and locks only highest morale target',()=>{const c=run('10',5,0);assert.equal(c.enemy.effects.length,1);assert.equal(c.enemy.effects[0].kind,'SILENCE');assert.equal(c.enemy.effects[0].turns,1);});
test('attribute book uses bounded temporary flat modifier',()=>{const c=run('11',5,0);assert.equal(c.ally.effects[0].mobileSourceValues.attributeFlat,20);assert.equal(vm.runInContext('mobileBookAttribute(ally)',c),20);});
test('Spring consumes a layer, heals actual HP and respects Break',()=>{const c=run('7',5,0);assert.equal(vm.runInContext('mobileBookSpring(ally)',c),41);assert.equal(c.ally.hp,91);assert.equal(c.ally.effects[0].mobileSourceValues.layers,1);});

test('counter uses source chance, one response per defender, no recursive turns or replay',()=>{
 const source=wikiValueHelper+lureMoraleHelper+extract('function mobileCounterChance(','p2Perform=function(actor){');
 const a={name:'A',team:'p',slot:0,hp:100},b={name:'B',team:'e',slot:0,hp:100,morale:50,nlMobileTroop:{strikeBack:.25},effects:[{turns:2,stacks:1,mobileSource:{wikiStack:true},mobileSourceValues:{wikiCounterAny:.25}},{kind:'mobile-source-lure-morale',turns:2,mobileSourceValues:{moraleOnNormalOrCounter:15}},{kind:baiRenStatusValue,turns:5,stacks:0,mobileSource:{sourceEffectId:'120'},mobileSourceValues:{skillDamageBonusPerStack:.1,stackLimit:10}}]};
 const event={actor:'A',mode:'normal',description:'normal',hits:[{team:'e',slot:0,amount:20},{team:'e',slot:0,amount:10}]};
 const ctx={actor:a,event,battle:{p:[a],e:[b]},nat:x=>Math.max(0,Math.floor(Number(x)||0)),clamp:(value,min,max)=>Math.min(max,Math.max(min,value)),p2Random:()=>.49,p2Snapshot:()=>({}),p2Morale:(u,delta)=>u.morale=Math.min(200,u.morale+delta),document:{getElementById:()=>null},mobileBookHas:()=>false,MOBILE_CONTROL_STATUS:'control',MOBILE_SLEEP_STATUS:'sleep',MOBILE_SOURCE_BAI_REN_STATUS:baiRenStatusValue,MOBILE_SOURCE_NGHIA_TUYET:nghiaTuyetStatusValue,
 mobileSingleHit:(attacker,target,kind,mult)=>{assert.equal(mult,.6);target.hp-=20;return {team:target.team,slot:target.slot,amount:20};}};
 vm.createContext(ctx);vm.runInContext(source+';mobileResolveCounters(actor,event);',ctx);
 assert.equal(a.hp,80);assert.equal(event.hits.length,3);assert.equal(event.hits[2].mobileCounter,true);
 assert.equal(b.morale,65);assert.equal(event.mobileSourceLureMorale[0].trigger,'counter');
 assert.equal(b.effects.find(effect=>effect.kind===baiRenStatusValue).stacks,1);
 ctx.battle.replay=true;vm.runInContext('mobileResolveCounters(actor,event);',ctx);assert.equal(a.hp,80);assert.equal(b.morale,65);
});

test('Nghia Tuyet responds to each direct hit once in PvE and PvP, adds simulated layers, and does not recurse in replay',()=>{
 const source=wikiValueHelper+lureMoraleHelper+extract('function mobileCounterChance(','p2Perform=function(actor){');
 const a={name:'A',team:'p',slot:0,hp:100,morale:0,effects:[]},b={name:'B',team:'e',slot:0,hp:100,morale:50,effects:[
  {kind:nghiaTuyetStatusValue,turns:31,stacks:0,mobileSource:{sourceEffectId:'99',unresolvedMechanics:['SIMULATED']},mobileSourceValues:{physicalAttackBonusPerCounter:.015,moraleOnDamage:15,counterAttackMultiplier:.6,stackLimit:10}}]};
 const event={actor:'A',mode:'skill',description:'skill',hits:[{team:'e',slot:0,amount:20},{team:'e',slot:0,amount:10}]};
 const ctx={actor:a,event,battle:{p:[a],e:[b],mode:'npc',replay:false},nat:x=>Math.max(0,Math.floor(Number(x)||0)),clamp:(value,min,max)=>Math.min(max,Math.max(min,value)),p2Random:()=>.99,p2Snapshot:()=>({}),
  p2Morale:(u,delta)=>u.morale=Math.min(200,u.morale+delta),document:{getElementById:()=>null},mobileBookHas:()=>false,MOBILE_CONTROL_STATUS:'control',MOBILE_SLEEP_STATUS:'sleep',
  MOBILE_SOURCE_BAI_REN_STATUS:baiRenStatusValue,MOBILE_SOURCE_NGHIA_TUYET:nghiaTuyetStatusValue,
  mobileSingleHit:(attacker,target,kind,mult)=>{assert.equal(attacker,b);assert.equal(target,a);assert.equal(kind,'physical');assert.equal(mult,.6);target.hp-=10;return {team:target.team,slot:target.slot,amount:10,kind};}};
 vm.createContext(ctx);const count=vm.runInContext(source+';mobileResolveCounters(actor,event).length',ctx);
 assert.equal(count,2);assert.equal(a.hp,80);assert.equal(b.morale,80);assert.equal(b.effects[0].stacks,2);
 assert.equal(event.hits.filter(hit=>hit.mobileSourceNghiaTuyet).length,2);assert.equal(event.mobileSourceNghiaTuyetTriggers.length,2);
 assert.equal(event.mobileSourceNghiaTuyetTriggers.map(row=>row.stacks).join(','),'1,2');assert.match(event.description,/Nghĩa Tuyệt \(SIMULATED/);
 ctx.battle.replay=true;vm.runInContext('mobileResolveCounters(actor,event)',ctx);
 assert.equal(a.hp,80);assert.equal(b.morale,80);assert.equal(b.effects[0].stacks,2);
 ctx.battle.replay=false;ctx.battle.mode='cltq';b.effects[0].turns=3;
 ctx.event={actor:'A',mode:'skill',description:'PVP skill',hits:[{team:'e',slot:0,amount:10}]};
 const pvpCount=vm.runInContext('mobileResolveCounters(actor,event).length',ctx);
 assert.equal(pvpCount,1);assert.equal(a.hp,70);assert.equal(b.morale,95);assert.equal(b.effects[0].stacks,3);
 assert.equal(ctx.event.hits.filter(hit=>hit.mobileSourceNghiaTuyet).length,1);
});

test('Ma Am lowers active max troops per stack and restores capacity on expiry without healing',()=>{
 const source=extract('function mobileRefreshSourceMaxTroops(','const nlContentCMobileBaseSnapshot=');
 const ctx={MOBILE_SOURCE_MAX_TROOPS_REDUCTION:'mobile-source-max-troops-reduction',nat:x=>Math.max(0,Math.floor(Number(x)||0)),
  clamp:(value,min,max)=>Math.min(max,Math.max(min,value))};vm.createContext(ctx);
 const unit={hp:1000,maxHp:1000,effects:[{kind:'mobile-source-max-troops-reduction',turns:3,stacks:2,
  mobileSource:{sourceEffectId:'122',formulaClassification:'SIMULATED_SOURCE_DETAIL_AS_MAX_TROOP_REDUCTION_PERCENT_PER_LAYER'},
  mobileSourceValues:{maxTroopBaselineHp:1000,maximumTroopReductionPerStack:.03,simulatedMaximumTroopReductionCap:.9}}]};
 const first=vm.runInContext(source+';mobileRefreshSourceMaxTroops(unit)',vm.createContext({...ctx,unit}));
 assert.equal(first.maxHp,940);assert.equal(first.currentLoss,60);assert.equal(unit.maxHp,940);assert.equal(unit.hp,940);
 unit.effects[0].turns=0;
 const expired=vm.runInContext(source+';mobileRefreshSourceMaxTroops(unit)',vm.createContext({...ctx,unit}));
 assert.equal(expired.maxHp,1000);assert.equal(unit.maxHp,1000);assert.equal(unit.hp,940);
 assert.equal(Object.hasOwn(unit,'nlMobileSourceMaxTroopBaseHp'),false);
});

test('Lôi Cổ resolves its morale event after a normal action',()=>{
 const a={name:'A',team:'p',slot:0,hp:100,morale:30,effects:[{kind:'mobile-source-lure-morale',turns:2,mobileSourceValues:{moraleOnNormalOrCounter:15}}]};
 const b={name:'B',team:'p',slot:1,hp:100,morale:40,effects:[]},dead={name:'Dead',team:'p',slot:2,hp:0,morale:20,effects:[]};
 const event={actor:'A',mode:'normal',description:'normal',hits:[]};
 const ctx={a,b,dead,event,battle:{p:[a,b,dead],e:[],replay:false},p2Morale:(u,delta)=>{u.morale=Math.min(200,u.morale+delta);},p2Snapshot:()=>({p:[a.morale,b.morale,dead.morale]}),document:{getElementById:()=>null}};
 vm.createContext(ctx);vm.runInContext(lureMoraleHelper+';mobileApplySourceLureMorale(a,event,"normal");',ctx);
 assert.deepEqual([a.morale,b.morale,dead.morale],[45,55,20]);
 assert.equal(event.mobileSourceLureMorale.length,2);assert.equal(event.mobileSourceLureMorale[0].classification,'SIMULATED_SOURCE_MORALE_MAGNITUDE');
 assert.match(event.description,/Lôi Cổ đánh thường/);
 ctx.battle.replay=true;vm.runInContext('mobileApplySourceLureMorale(a,event,"normal")',ctx);
 assert.deepEqual([a.morale,b.morale,dead.morale],[45,55,20]);
});

test('R5 periodic effects use owner action, no recursion, no newly applied tick',()=>{
 const code=extract('function mobileTickPeriodic(','function mobileResolveCounters(');
 const a={name:'A',team:'p',slot:0,hp:100,maxHp:100,morale:50,effects:[]};
 const dot={kind:'desert',turns:2,mobileSourceValues:{currentTroopLossRatio:.1}};
 const morale={kind:'morale',turns:2,mobileSourceValues:{periodicMoraleLoss:15}};
 const turnMorale={kind:turnMoraleStatusValue,turns:2,mobileSourceValues:{moralePerTurn:7}};
 const regen={kind:'regen',turns:2,mobileSourceValues:{maxTroopHealRatio:.05}};
 a.effects=[dot,morale,turnMorale,regen];const event={actor:'A',mode:'stunned',hits:[],description:'test'};
 const ctx={actor:a,event,prior:[dot,morale,turnMorale],battle:{},MOBILE_SOURCE_DESERTION:'desert',MOBILE_SOURCE_MORALE_DOT:'morale',MOBILE_SOURCE_TURN_MORALE:turnMoraleStatusValue,MOBILE_SOURCE_REGEN:'regen',MOBILE_SOURCE_BURN:'mobile-source-burn',MOBILE_SOURCE_HEAVENLY_FIRE:'mobile-source-heavenly-fire',MOBILE_SOURCE_POISON:'mobile-source-poison',clamp:(v,min,max)=>Math.min(max,Math.max(min,v)),wikiValue:(u,k)=>(u?.effects||[]).filter(e=>e.turns>0).reduce((n,e)=>n+(Number(e.mobileSourceValues?.[k])||0),0),
 p2Morale:(u,d)=>u.morale+=d,p2Snapshot:()=>({}),p2StatusFactor:()=>1,mobileBookRestore:(u,r)=>{const old=u.hp;u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*r));return u.hp-old;}};
 vm.createContext(ctx);vm.runInContext(code+';mobileTickPeriodic(actor,event,prior);',ctx);
 assert.equal(a.hp,90);assert.equal(a.morale,42);assert.equal(event.hits.length,1);
 ctx.prior=[regen];vm.runInContext('mobileTickPeriodic(actor,event,prior)',ctx);assert.equal(a.hp,95);
 ctx.battle.replay=true;vm.runInContext('mobileTickPeriodic(actor,event,prior)',ctx);assert.equal(a.hp,95);
 ctx.battle.replay=false;
 const burn={kind:ctx.MOBILE_SOURCE_BURN,turns:2,mobileSourceValues:{currentTroopLossRatio:.1}};
 const vulnerable={kind:'vulnerable',turns:2,mobileSourceValues:{d02BurnTickTaken:.5}};
 a.hp=100;a.effects=[burn,vulnerable];ctx.prior=[burn];
 vm.runInContext('mobileTickPeriodic(actor,event,prior)',ctx);assert.equal(a.hp,85);
 const poison={kind:ctx.MOBILE_SOURCE_POISON,turns:2,mobileSourceValues:{currentTroopLossRatio:.1}};
 const immune={kind:'resist',turns:2,mobileSourceValues:{d02PoisonTickResist:1}};
 a.hp=100;a.effects=[poison,immune];ctx.prior=[poison];
 vm.runInContext('mobileTickPeriodic(actor,event,prior)',ctx);assert.equal(a.hp,100);
 a.hp=1;a.effects=[burn];ctx.prior=[burn];
 vm.runInContext('mobileTickPeriodic(actor,event,prior)',ctx);assert.equal(a.hp,0);
});
