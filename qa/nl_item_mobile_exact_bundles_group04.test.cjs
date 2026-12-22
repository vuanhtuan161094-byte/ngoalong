'use strict';

const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const consumables=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/research/mobile_wiki_2026-11-26/full_public_raw/data/item-detail.json'),'utf8'));
const collections=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'),'utf8'));
const rewardTables=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'),'utf8'));
const groupRules=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const itemParser=integration.slice(integration.indexOf('// === WIKI-TYPED-ITEMS ==='),integration.indexOf('// === END WIKI-TYPED-ITEMS ==='));
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${itemParser};return nlTypedWikiFallback`)(collections,rewardTables);
const targets=new Set(['458','1105']);
const targetRows=source.items.filter(row=>targets.has(String(row.id)));
assert.equal(targetRows.length,targets.size);
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const parserStart=integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const seedIds=source.items.filter(row=>!targets.has(String(row.id))).slice(0,161).map(row=>String(row.id));
const runtimeCatalogue={items:seedIds.map(sourceId=>({id:'qa-source:'+sourceId,sourceId,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}))};
const runtimeFallbacks=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY)`)
  (runtimeCatalogue,source,parse);
const rows=new Map(runtimeFallbacks.genericFallbacks.filter(row=>targets.has(String(row.sourceId))).map(row=>[String(row.sourceId),row]));
assert.equal(rows.size,targets.size);
const pack={items:[...rows.values()]};
const engine=consumables.createModule(pack,groupRules);
const fresh=()=>({version:5,silver:100000,grain:0,gold:0,prestige:0,hero:{},roster:[],items:[],gear:{},
  nlContentC:{mobileCommanderLevel:10,mobileCommanderXp:800,mobileHeroMaterials:{},cleared:{}},
  nlItemsV1:{serial:0,actionNonce:0,receipts:{},stacks:{}}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('Wiki containers compile only fully identified source rows with exact amounts',()=>{
 const resources=source.items.find(row=>String(row.id)==='458');
 assert.equal(parse(resources,source,3).route,'source-contained-awakening-materials');
 assert.deepEqual(parse(resources,source,3).outputs.map(x=>[x.name,x.qty,x.wallet]),[
  ['Trân Châu',20,'awakening'],['Ngọc Bôi',10,'awakening'],['Kim Lô',3,'awakening']
 ]);
 const xp=source.items.find(row=>String(row.id)==='1105');
 assert.equal(parse(xp,source,3).route,'source-campaign-xp-chest');
 assert.deepEqual(parse(xp,source,3).outputs,[{name:'Kinh Nghiệm Chinh Chiến',qty:1000,wallet:'commander-xp',maxQty:1000}]);
 assert.equal(rows.get('458').effectRule.classification,'SOURCE_EXACT_QUANTITIES');
 assert.equal(rows.get('1105').effectRule.classification,'SOURCE_EXACT_QUANTITIES');
 assert.equal(rows.get('458').acquisitionRule.classification,'SIMULATED_FALLBACK');
 assert.equal(rows.get('1105').acquisitionRule.classification,'SIMULATED_FALLBACK');
});

test('source-exact bundles buy and settle into awakening and commander progression Save-v5 wallets',()=>{
 let state=fresh();
 const resources=rows.get('458'),xp=rows.get('1105');
 for(const row of [resources,xp]){
  const shop=ui.view(pack,engine,state,{mode:'shop',search:row.sourceId});
  assert.ok(shop.includes('Mua · '+row.acquisitionRule.shopCost.silver+' Bạc'));
  state=ok(engine.buySourceBundle(state,row.id,'qa:exact-source-buy:'+row.sourceId));
  assert.equal(state.nlItemsV1.stacks[row.id],1);
  const bag=ui.view(pack,engine,state,{mode:'bag',search:row.sourceId});
  assert.ok(bag.includes('data-nli-item-action="use"'));
  assert.match(bag,/Số lượng theo Wiki/);
  if(row.sourceId==='1105')assert.match(bag,/EXP Chinh Chiến \+1000 · Số lượng theo Wiki/);
  state=ok(engine.use(state,row.id,'qa:exact-source-use:'+row.sourceId));
  if(row.sourceId==='458')assert.deepEqual(state.nlContentC.mobileHeroMaterials,{'Trân Châu':20,'Ngọc Bôi':10,'Kim Lô':3});
  else{
   // The starting 800 XP also rolls over. Levels 10..19 cost 150..195.
   const spent=Array.from({length:10},(_,i)=>150+5*i).reduce((a,b)=>a+b,0);
   assert.equal(state.nlContentC.mobileCommanderLevel,20);
   assert.equal(state.nlContentC.mobileCommanderXp,800+1000-spent);
  }
  assert.equal(state.nlItemsV1.stacks[row.id],undefined);
  assert.equal(state.version,5);
  const saved=JSON.parse(JSON.stringify(state));
  assert.deepEqual(saved.nlContentC,state.nlContentC);
  const duplicate=engine.use(saved,row.id,'qa:exact-source-use:'+row.sourceId);
  assert.equal(duplicate.ok,true);
  assert.equal(duplicate.duplicate,true);
  if(row.sourceId==='458')assert.deepEqual(duplicate.state.nlContentC.mobileHeroMaterials,state.nlContentC.mobileHeroMaterials);
  else assert.equal(duplicate.state.nlContentC.mobileCommanderLevel,state.nlContentC.mobileCommanderLevel);
 }
});
