'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../tools',name),'utf8');
const content=read('nl_content_c_runtime.js'),classic=read('nl_classic_phase_a.js'),city=read('nl_city_engine.js');
const segment=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j);};
test('monotonic daily keys preserve consumed quotas and permit genuinely new dates',()=>{
 const code=segment(content,'function contentBudgetDay(','function seasonSnapshot(')+segment(classic,'function nlABudgetDay(','function nlAState(')+segment(city,'function dailyWindow(','function operate(');
 const ctx=vm.createContext({});vm.runInContext(code,ctx);
 for(const name of ['contentBudgetDay','nlABudgetDay']){
  const f=ctx[name];assert.equal(f('2026-12-04','2026-12-03'),'2026-12-04');assert.equal(f('2026-12-04','2026-12-05'),'2026-12-05');assert.equal(f(12,11),12);assert.equal(f(undefined,'2026-12-04'),'2026-12-04');
 }
 assert.equal(ctx.dailyWindow({dailyUsage:{x:{day:12,used:3}}},'x',11*86400000).used,3);
 assert.equal(ctx.dailyWindow({dailyUsage:{x:{day:12,used:3}}},'x',13*86400000).used,0);
});
test('special wallet costs reject malformed values before any debit and safe credit cannot reset a balance',()=>{
 const code=segment(content,'const oldMobileSealCredit=credit;','const oldMobileSealResources=');
 const wallets={chienTich:100,hoPhu:10},game={gold:20,silver:100};
 const ctx=vm.createContext({game,state:()=>wallets,nat:x=>Number.isSafeInteger(x)&&x>=0?x:0,credit:()=>{},payment:cost=>{if(game.silver<(cost.silver||0))return false;game.silver-=cost.silver||0;return true;}});
 vm.runInContext(code,ctx);
 for(const key of ['chienTich','hoPhu','gold'])for(const value of [-1,.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'1']){
  assert.equal(ctx.payment({silver:1,[key]:value}),false);assert.equal(game.silver,100);assert.equal(game.gold,20);assert.equal(wallets.chienTich,100);assert.equal(wallets.hoPhu,10);
 }
 assert.equal(ctx.payment({silver:10,chienTich:5,hoPhu:1,gold:2}),true);
 assert.equal(game.silver,90);assert.equal(game.gold,18);assert.equal(wallets.chienTich,95);assert.equal(wallets.hoPhu,9);
 wallets.chienTich=Number.MAX_SAFE_INTEGER-2;ctx.credit('chienTich',5);assert.equal(wallets.chienTich,Number.MAX_SAFE_INTEGER);
 ctx.credit('chienTich',5);assert.equal(wallets.chienTich,Number.MAX_SAFE_INTEGER);
});
