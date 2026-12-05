// Run independently with node --test qa/nl_i04_staged.test.cjs.
// Build the same catalogue projection as canonical runtime, without booting the game.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=path.join(root,'data/ngoalong/modules/inventory');
const read=n=>fs.readFileSync(path.join(dir,n),'utf8'),json=n=>JSON.parse(read(n));
const native=require(path.join(dir,'engine.js')),i04=require(path.join(dir,'i04_engine.js')),locked=json('i04_runtime_rules.json'),rules=json('rules.json');
const bridge=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8').split('const NL_ITEM_RULES = __NL_ITEMS_RULES__;')[0];
const pack=new Function('base','raw','events','tables','balance',`const window={NLItemBalanceV1:balance};const __NL_ITEMS_CATALOGUE__={...base,mobileSource:raw},__NL_MOBILE_EVENT_COLLECTIONS__=events,__NL_MOBILE_EVENT_REWARD_TABLES__=tables;\n`+bridge+'\nreturn NL_ITEM_CATALOGUE;')(json('catalogue.json'),json('mobile_wiki_v1.json'),json('mobile_event_collections_v1.json'),json('mobile_event_reward_tables_v1.json'),require(path.join(dir,'balance_v1.js')));
const api=i04.createModule(pack,rules,locked,native),now=new Date(2026,11,3,12).getTime(),day=api.periods(now).day;
const fresh=()=>({version:5,silver:10000000,grain:1000000,items:[],gear:{},hero:{},nlItemsV1:{serial:0,stacks:{},receipts:{}},nlContentC:{mobileCommanderLevel:440,trainingDaily:{day,wins:10}}});
// Run the entire staged suite through the existing city CI glob as well.
require('./nl_i04_staged.test.cjs');

const city=require('../tools/nl_city_engine.js').createEngine(JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/city/catalog_v1.json'),'utf8')),JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/alpha_content.json'),'utf8')).research);
test('I04 canonical city market transfers actual silver and grain, never merit, and is receipt-safe',()=>{
 const f=fresh();Object.assign(f,{iron:100000,prestige:100,techSpent:0,buildings:{market:1,academy:1,barracks:1,farm:1,walls:1,lumberyard:1},technology:{},nlClassicA:{merit:777}});
 city.ensure(f,now);f.nlCity.levels.market=1;
 const before=JSON.stringify(f),buy={kind:'operate',id:'market',operationId:'buy_grain',actionId:'i04:market:buy',now};
 const out=api.cityAction(f,city,buy);assert.equal(out.ok,true,out.code);
 assert.equal(JSON.stringify(f),before);
 assert.equal(out.state.silver,f.silver-330);assert.equal(out.state.grain,f.grain+250);assert.equal(out.state.nlClassicA.merit,777);
 const saved=JSON.parse(JSON.stringify(out.state));
 assert.equal(api.cityAction(saved,city,buy).duplicate,true);
 assert.equal(api.cityAction(saved,city,{...buy,operationId:'sell_grain'}).code,'RECEIPT_CONFLICT');
 const sell={...buy,operationId:'sell_grain',actionId:'i04:market:sell',now:now+60000};
 const res=api.cityAction(saved,city,sell);assert.equal(res.ok,true,res.code);
 assert.equal(res.state.silver,f.silver-100);assert.equal(res.state.grain,f.grain);assert.equal(res.state.nlClassicA.merit,777);
 const poor=JSON.parse(JSON.stringify(res.state));poor.silver=0;
 const snap=JSON.stringify(poor),failed=api.cityAction(poor,city,{...buy,actionId:'i04:market:poor',now:now+120000});
 assert.equal(failed.ok,false);assert.equal(JSON.stringify(poor),snap);
});
test('I04 Chiến Công source item credits existing merit owner exactly once, not prestige or seal currency',()=>{
 const id='mobile-vng-resource-res_3',row=pack.items.find(x=>x.id===id);assert.ok(row,'Chiến Công source ID');
 const merit={qty:1};
 const f=fresh();Object.assign(f,{gold:0,prestige:100,iron:0,roster:[],nlClassicA:{merit:77},chienTich:42});
 f.nlItemsV1.stacks[id]=1;
 const before=JSON.stringify(f),out=api.transferMerit(f,1,'i04:merit:1');assert.equal(out.ok,true,out.code);
 assert.equal(JSON.stringify(f),before);assert.equal(out.state.nlClassicA.merit,77+merit.qty);
 assert.equal(out.state.prestige,100);assert.equal(out.state.chienTich,42);assert.equal(out.state.nlItemsV1.stacks[id],undefined);
 const saved=JSON.parse(JSON.stringify(out.state));const dup=api.transferMerit(saved,1,'i04:merit:1');
 assert.equal(dup.ok,true,dup.code);assert.equal(dup.duplicate,true);assert.equal(dup.state.nlClassicA.merit,77+merit.qty);
 assert.equal(api.transferMerit(saved,2,'i04:merit:1').code,'RECEIPT_CONFLICT');
 assert.equal(api.transferMerit(saved,1,'i04:merit:2').code,'OUT_OF_STOCK');
 f.nlClassicA.merit=1000000000;const snap=JSON.stringify(f);assert.equal(api.transferMerit(f,1,'i04:merit:overflow').code,'RESOURCE_OVERFLOW');assert.equal(JSON.stringify(f),snap);
});
