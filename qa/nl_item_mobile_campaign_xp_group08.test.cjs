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
const targets=new Set(['res_106','res_116']);
const targetRows=source.items.filter(row=>targets.has(String(row.id)));
assert.equal(targetRows.length,targets.size);
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const seedIds=source.items.filter(row=>!targets.has(String(row.id))).slice(0,161).map(row=>String(row.id));
const seededItems=seedIds.map(sourceId=>({id:'qa-source:'+sourceId,sourceId,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}));
const runtimeCatalogue={items:seededItems};
const runtimeFallbacks=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const rows=new Map(runtimeFallbacks.genericFallbacks.filter(row=>targets.has(String(row.sourceId))).map(row=>[String(row.sourceId),row]));
assert.equal(rows.size,targets.size);
const pack={items:[...rows.values()]};
const engine=consumables.createModule(pack,groupRules);
const fresh=()=>({version:5,silver:100000,hero:{},roster:[],items:[],gear:{},
  nlContentC:{mobileCommanderLevel:10,mobileCommanderXp:800,cleared:{}},
  nlItemsV1:{stacks:{},receipts:{},serial:0}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('Wiki campaign XP resources connect to the commander progression wallet with simulated amounts',()=>{
  for(const raw of targetRows){
    assert.match(raw.desc,/Dùng có thể tăng cấp Chinh Chiến/);
    const parsed=parse(raw,source,3);
    assert.equal(parsed.route,'campaign-level-xp');
    assert.equal(parsed.classification,'SIMULATED_CAMPAIGN_XP_AMOUNT');
    const row=rows.get(String(raw.id));
    assert.ok(row);
    assert.equal(row.effectRule.kind,'OPEN_SOURCE_BUNDLE');
    assert.equal(row.effectRule.classification,'SIMULATED_CAMPAIGN_XP_AMOUNT');
    assert.equal(row.effectRule.outputs[0].wallet,'commander-xp');
    assert.ok(row.effectRule.outputs[0].qty>=100&&row.effectRule.outputs[0].qty<=500);
    assert.equal(row.effectRule.outputs[0].qty%100,0);
    assert.equal(row.effectRule.outputs[0].maxQty,row.effectRule.outputs[0].qty);
  }
});

test('buy and use raises campaign level, rolls leftover XP, saves and settles once',()=>{
  let state=fresh();
  for(const row of rows.values()){
    const shop=ui.view(pack,engine,state,{mode:'shop',search:row.sourceId});
    assert.ok(shop.includes('Mua · '+row.acquisitionRule.shopCost.silver+' Bạc'));
    const bought=ok(engine.buySourceBundle(state,row.id,`qa:campaign-xp-buy:${row.id}`));
    assert.equal(bought.nlItemsV1.stacks[row.id],1);
    const bag=ui.view(pack,engine,bought,{mode:'bag',search:row.sourceId});
    assert.match(bag,/Dùng EXP Chinh Chiến/);
    assert.match(bag,/Lượng nhận SIMULATED/);
    const oldLevel=state.nlContentC.mobileCommanderLevel;
    const total=state.nlContentC.mobileCommanderXp+row.effectRule.outputs[0].qty;
    const levels=Math.min(440-oldLevel,Math.floor(total/1000));
    state=ok(engine.use(bought,row.id,`qa:campaign-xp-use:${row.id}`));
    assert.equal(state.nlContentC.mobileCommanderLevel,oldLevel+levels);
    assert.equal(state.nlContentC.mobileCommanderXp,state.nlContentC.mobileCommanderLevel===440?0:total-levels*1000);
    assert.equal(state.nlItemsV1.stacks[row.id],undefined);
    assert.equal(state.version,5);
    const saved=JSON.parse(JSON.stringify(state));
    const duplicate=engine.use(saved,row.id,`qa:campaign-xp-use:${row.id}`);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    state=saved;
  }
  assert.ok(state.nlContentC.mobileCommanderLevel>=10);
});
