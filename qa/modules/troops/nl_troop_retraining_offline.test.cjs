const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../../tools/nl_content_c_runtime.js'),'utf8');
const core=source.split('// === B03 OFFLINE TROOP RETRAINING BEGIN ===')[1].split('// === B03 OFFLINE TROOP RETRAINING END ===')[0];
function fixture(){
 const c=vm.createContext({structuredClone,Math:Object.create(Math)});
 vm.runInContext(`let day='2026-12-17',battle=null,fail=false;
 let game={gold:100,nlCity:{levels:{nl_city_hall:1}},buildings:{barracks:4},troopModes:{h:'infantry'},nlContentC:{mobileCommanderLevel:20,mobileTroopSlots:{},mobileTroopAssigned:{},mobileTroopSwitchReceipts:{},mobileEliteAssigned:{},mobileTroopLegacy:{}}};
 const rows=[{id:'a',type:1,tier:0},{id:'b',type:1,tier:1},{id:'c',type:1,tier:1},{id:'d',type:2,tier:0},{id:'e',type:2,tier:1}];
 const MOBILE_TROOP_PLAYABLE=rows,MOBILE_TROOP_SELECTABLE=new Map(rows.map(x=>[x.id,x])),MOBILE_TROOP_ROLES={1:'infantry',2:'spear'};
 const state=()=>game.nlContentC,nat=x=>Number.isSafeInteger(x)&&x>=0?x:0,dayId=()=>day,contentBudgetDay=(a,b)=>a&&a>b?a:b,save=()=>!fail,render=()=>{};
 function mobileTroopSlotInfo(id){if(id!=='h')return null;const slots=game.nlContentC.mobileTroopSlots.h?.slots||{1:'a',2:'d'};return {types:[1,2],slots,activeType:1,classification:'SOURCE_EXACT'};}
 Math.random=()=>0;
 `+core,c);
 return code=>vm.runInContext(code,c);
}
test('approved fees, pending result survives save, keep/accept and replay protection',()=>{const run=fixture();
 for(const fee of [5,10,15,20,20]){assert.equal(run('mobileTroopRollQuote("h",1,1).fee'),fee);assert.equal(run('var q=mobileTroopRollQuote("h",1,1);mobileTroopRollStart("h",1,1,q.serial,q.day,q.fee)'),true);assert.equal(run('mobileTroopRollStart("h",1,1,q.serial,q.day,q.fee)'),false);assert.equal(run('game=JSON.parse(JSON.stringify(game));mobileTroopRollResolve("h",q.serial+1,false)'),true);assert.equal(run('mobileTroopRollResolve("h",q.serial+1,false)'),false);}
 assert.equal(run('game.gold'),30);assert.equal(run('day="2026-12-18";mobileTroopRollQuote("h",1,1).fee'),5);assert.equal(run('var q=mobileTroopRollQuote("h",2,1);mobileTroopRollStart("h",2,1,q.serial,q.day,q.fee);mobileTroopRollResolve("h",q.serial+1,true)'),true);assert.equal(run('state().mobileTroopSlots.h.slots[2]'),'e');assert.equal(run('state().mobileTroopAssigned.h'),undefined);
});
test('reject missing pair, locked tier, insufficient gold and failed persistence without debit',()=>{const run=fixture();assert.equal(run('mobileTroopRollQuote("x",1,1).allowed'),false);assert.equal(run('mobileTroopRollQuote("h",1,7).allowed'),false);assert.equal(run('var q=mobileTroopRollQuote("h",1,1);fail=true;mobileTroopRollStart("h",1,1,q.serial,q.day,q.fee)'),false);assert.equal(run('game.gold'),100);assert.equal(run('!!mobileTroopRollLedger().pending'),false);assert.equal(run('fail=false;game.gold=0;mobileTroopRollQuote("h",1,1).allowed'),false);});
