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
  `${integration.slice(parserStart,parserEnd)};return nlTypedWikiFallback;`)(collections,rewardTables);
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
assert.ok(recordStart>=0&&parserStart>recordStart&&fallbackStart>parserEnd&&fallbackEnd>fallbackStart,
  'canonical Mobile Wiki adapter markers must exist');

const gemRows=source.items.filter(row=>row.typeName==='Ấn Thạch');
const gemIds=new Set(gemRows.map(row=>String(row.id)));
const seedIds=source.items.filter(row=>!gemIds.has(String(row.id))).slice(0,161).map(row=>String(row.id));
const seededItems=seedIds.map(sourceId=>({id:'qa-source:'+sourceId,sourceId,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}));
const runtimeCatalogue={items:seededItems};
const runtimeFallbacks=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const gems=new Map(runtimeFallbacks.genericFallbacks.filter(row=>gemIds.has(String(row.sourceId))).map(row=>[String(row.sourceId),row]));
assert.equal(gems.size,27,'all Mobile Wiki gem source rows must have typed gameplay adapters');
const pack={items:[...gems.values()]};
const engine=consumables.createModule(pack,groupRules);
const owners={bao:'hero-bao',ne:'hero-ne',phan:'hero-phan'};
const fresh=()=>({version:5,silver:100000,hero:Object.fromEntries(Object.values(owners).map(id=>[id,{level:1}])),
  roster:Object.values(owners),items:[],gear:{},nlContentC:{mobileCommanderLevel:450,mobileHeroMaterials:{},mobileGemSlots:{}},
  nlItemsV1:{stacks:{},receipts:{},serial:0}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('all 27 exact Wiki gem identities map to the nine levels of three named hero slots',()=>{
  const groups=new Map();
  for(const raw of gemRows){
    const row=gems.get(String(raw.id));
    assert.ok(row,`gem ${raw.id} must be generated from the Mobile Wiki source row`);
    assert.equal(row.sourceTypedRoute,'gem-'+row.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/ngoc (bao|ne|phan)/)?.[1]);
    assert.equal(row.effectRule.kind,'OPEN_SOURCE_BUNDLE');
    assert.equal(row.effectRule.outputs[0].wallet,'hero-gem');
    assert.equal(row.acquisitionRule.classification,'SIMULATED_FALLBACK');
    const output=row.effectRule.outputs[0],levels=groups.get(output.gem)||[];
    levels.push(output.qty);groups.set(output.gem,levels);
  }
  assert.deepEqual([...groups.keys()].sort(),['bao','ne','phan']);
  for(const levels of groups.values())assert.deepEqual(levels.sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9]);
});

test('simulated shop acquisition installs all gem levels on the selected hero and persists in Save v5',()=>{
  let state=fresh();
  const rows=[...gems.values()].sort((a,b)=>a.effectRule.outputs[0].gem.localeCompare(b.effectRule.outputs[0].gem)||a.effectRule.outputs[0].qty-b.effectRule.outputs[0].qty);
  for(const row of rows){
    const output=row.effectRule.outputs[0],heroId=owners[output.gem];
    const shop=ui.view(pack,engine,state,{mode:'shop',search:row.sourceId});
    assert.ok(shop.includes(`Mua · ${row.acquisitionRule.shopCost.silver} Bạc`),`${row.name} must be purchasable`);
    const bought=ok(engine.buySourceBundle(state,row.id,`qa:gem-buy:${row.id}`));
    assert.equal(bought.nlItemsV1.stacks[row.id],1);
    const bag=ui.view(pack,engine,bought,{mode:'bag',search:row.sourceId,heroId});
    assert.match(bag,/Gắn \/ nâng ngọc/);
    assert.match(bag,/SIMULATED/);
    state=ok(engine.use(bought,row.id,`qa:gem-use:${row.id}`,heroId));
    assert.equal(state.nlItemsV1.stacks[row.id],undefined);
    assert.equal(state.nlContentC.mobileGemSlots[heroId][output.gem],output.qty);
    assert.equal(state.version,5);
    const saved=JSON.parse(JSON.stringify(state));
    const duplicate=engine.use(saved,row.id,`qa:gem-use:${row.id}`,heroId);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    state=saved;
  }
  for(const [gem,heroId] of Object.entries(owners))assert.equal(state.nlContentC.mobileGemSlots[heroId][gem],9);
});

test('gem UI shows the selected hero slot and blocks a duplicate or lower-level overwrite',()=>{
  const row=gems.get('stone_1');
  const state=fresh();
  state.nlItemsV1.stacks[row.id]=1;
  state.nlContentC.mobileGemSlots[owners.bao]={bao:1};
  const html=ui.view(pack,engine,state,{search:'stone_1',heroId:owners.bao});
  assert.match(html,/Đã đạt cấp ngọc/);
  assert.match(html,/Ô ngọc Bạo của tướng đang chọn đã đạt cấp 1/);
  assert.match(html,/disabled/);
  const shop=ui.view(pack,engine,state,{mode:'shop',search:'stone_1',heroId:owners.bao});
  assert.match(shop,/disabled>Đã đạt cấp ngọc/);
});
