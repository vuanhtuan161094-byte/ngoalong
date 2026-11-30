'use strict';

const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const consumables=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_wiki_v1.json'),'utf8'));
const collections=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'),'utf8'));
const rewardTables=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'),'utf8'));
const groupRules=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const parserStart=integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const parserEnd=integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(parserStart,parserEnd)};return nlTypedWikiFallback`)(collections,rewardTables);
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const seedIds=source.items.filter(item=>String(item.id)!=='635').slice(0,161).map(item=>String(item.id));
const catalogue={items:seedIds.map(sourceId=>({id:'qa-source:'+sourceId,sourceId,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}))};
const exposed=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY)`)
  (catalogue,source,parse);
const row=exposed.genericFallbacks.find(item=>String(item.sourceId)==='635');
assert.ok(row,'Mobile Wiki item 635 must enter the runtime catalogue');
const pack={items:[row]};
const engine=consumables.createModule(pack,groupRules);
const fresh=()=>({version:5,silver:50000,gold:0,grain:0,prestige:0,hero:{},roster:[],items:[],gear:{},
  nlContentC:{mobileCommanderLevel:10,mobileCommanderXp:0,mobileHeroMaterials:{},cleared:{}},
  nlItemsV1:{serial:0,actionNonce:0,receipts:{},stacks:{}}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('ID 635 keeps the Wiki gold interval and labels unspecified rewards as simulated',()=>{
 assert.equal(row.sourceTypedRoute,'lucky-gold-pig');
 assert.equal(row.effectRule.classification,'SOURCE_EXACT_GOLD_RANGE_SIMULATED_SILVER');
 assert.deepEqual(row.effectRule.outputs,[
  {name:'Vàng',qty:128,maxQty:188,wallet:'gold'},
  {name:'Bạc',qty:1000,wallet:'silver'}
 ]);
 assert.equal(row.acquisitionRule.shopCost.silver,37600);
 const bag=ui.view(pack,engine,{...fresh(),nlItemsV1:{serial:1,actionNonce:0,receipts:{},stacks:{[row.id]:1}}},{mode:'bag',search:'635'});
 assert.match(bag,/Vàng ×128–188/);
 assert.match(bag,/Dải Vàng theo Wiki · lượng Bạc và xác suất SIMULATED/);
});

test('ID 635 buys, opens, persists its bounded gold roll and replays idempotently in Save v5',()=>{
 let state=ok(engine.buySourceBundle(fresh(),row.id,'qa:lucky-gold-pig:buy'));
 assert.equal(state.silver,12400);
 state=ok(engine.use(state,row.id,'qa:lucky-gold-pig:open'));
 assert.ok(state.gold>=128&&state.gold<=188,`gold ${state.gold} is outside the Wiki range`);
 assert.equal(state.silver,13400);
 assert.equal(state.nlItemsV1.stacks[row.id],undefined);
 assert.equal(state.version,5);
 const saved=JSON.parse(JSON.stringify(state));
 const duplicate=engine.use(saved,row.id,'qa:lucky-gold-pig:open');
 assert.equal(duplicate.ok,true);
 assert.equal(duplicate.duplicate,true);
 assert.equal(duplicate.state.gold,state.gold);
 assert.equal(duplicate.state.silver,state.silver);
});
