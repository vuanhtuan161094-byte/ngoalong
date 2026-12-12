'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../../tools/nl_content_c_runtime.js'),'utf8');
const opening=src.slice(src.indexOf('function nlContentCApplyOpening(){'),src.indexOf("beginBattle=function(stage,mode='campaign'){",src.indexOf('function nlContentCApplyOpening(){')));
const budget=src.slice(src.indexOf('function contentBudgetDay('),src.indexOf('function seasonSnapshot('));
const code=budget+opening+src.slice(src.indexOf('const NAVAL_ROUTES='),src.indexOf('function startNpc('));
function fixture(){
 const game={cleared:[1,8,16,24],slots:['liu'],hero:{liu:{troops:100}},nlCity:{levels:{nl_city_naval_port:3,nl_city_naval_drill:1}},nlClassicAdvanced:{naval:{ships:3}}},state={},a={orders:3},ctx={game,battle:null,nlContentCNaval:null,state:()=>state,nlAState:()=>a,dayId:()=>1,nat:n=>Number.isSafeInteger(n)&&n>=0?n:0,obj:x=>x&&typeof x==='object'&&!Array.isArray(x),clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),structuredClone,trainingVictory:()=>{},awardMerit:(o,m)=>{o.meritAward=m;},MOBILE_TROOPS:{units:{}},MOBILE_TROOP_ATTACK:{},MOBILE_TROOP_DEFENSE:{},save:()=>{},renderBattleShell:()=>{},p2Snapshot:()=>({}),mobileHeroOpeningPassives:()=>{ctx.battle.heroOpeningCalls=(ctx.battle.heroOpeningCalls||0)+1;},wikiEliteBattleStart:()=>{ctx.battle.eliteOpeningCalls=(ctx.battle.eliteOpeningCalls||0)+1;},openObjective:(o)=>{ctx.battle={p:[],nlContentC:o};return true;}};
 vm.createContext(ctx);vm.runInContext(code,ctx);return ctx;
}
test('naval routes gated, native launch, first and repeat reward, once-only receipt',()=>{
 const c=fixture(),run=x=>vm.runInContext(x,c);
 assert.equal(run("navalQuote('lake').ready"),false);
 assert.equal(run("startNaval('river')"),true);assert.equal(run('navalState().attempts'),1);
 assert.equal(run('battle.heroOpeningCalls'),1);assert.equal(run('battle.eliteOpeningCalls'),1);
 assert.equal(run('nlContentCApplyOpening()'),false);assert.equal(run('battle.heroOpeningCalls'),1);assert.equal(run('battle.eliteOpeningCalls'),1);
 const reward=run('settleNaval(battle.nlContentC)');assert.equal(reward.silver,1200);assert.equal(run('Object.keys(settleNaval(battle.nlContentC)).length'),0);
 const first=JSON.parse(JSON.stringify(c.battle.nlContentC));
 c.battle=null;assert.equal(run("navalQuote('lake').ready"),true);
 assert.equal(run("navalQuote('river').reward.silver"),540);
 assert.equal(run("startNaval('lake')"),true);c.first=first;
 assert.equal(run('Object.keys(settleNaval(first)).length'),0);
 assert.equal(run('Object.keys(settleNaval({...battle.nlContentC,routeId:"river"})).length'),0);
 assert.equal(run('settleNaval(battle.nlContentC).silver'),2600);
 assert.equal(run('navalState().settledThrough'),2);
 c.battle=null;assert.equal(run("navalQuote('river').ready"),false);
});

test('legacy receipts compact without reopening old naval launches or rolled-back daily quota',()=>{
 const c=fixture(),run=x=>vm.runInContext(x,c);
 c.dayId=()=>10;
 c.state().navalCombat={serial:120,day:11,attempts:2,cleared:{river:true},settled:Object.fromEntries(Array.from({length:120},(_,i)=>['naval-'+(i+1),true]))};
 assert.equal(run('navalState().settledThrough'),120);
 assert.equal(run('Object.keys(navalState().settled).length'),64);
 assert.equal(run("navalQuote('river').ready"),false);
 assert.equal(run('Object.keys(settleNaval({id:"naval-1",routeId:"river",reward:{silver:1200}})).length'),0);
 c.dayId=()=>12;
 assert.equal(run("startNaval('river')"),true);
 assert.equal(run('battle.nlContentC.id'),'naval-121');
 assert.equal(run('settleNaval(battle.nlContentC).silver'),540);
 assert.equal(run('navalState().settledThrough'),121);
 assert.equal(run('Object.keys(navalState().settled).length'),64);
});
