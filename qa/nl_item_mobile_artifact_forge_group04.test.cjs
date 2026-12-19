'use strict';

const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const engineModule=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_wiki_v1.json'),'utf8'));
const collections=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'),'utf8'));
const tables=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const parserStart=integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const parserEnd=integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
assert.ok(parserStart>=0&&parserEnd>parserStart,'Mobile source item adapter markers must exist');
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(parserStart,parserEnd)};return nlTypedWikiFallback;`)(collections,tables);
const groupRules=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const item=id=>{
  const row=source.items.find(value=>String(value.id)===String(id));
  assert.ok(row,`Mobile Wiki item ${id} must exist`);
  return row;
};
const sourceIds=['1133','1132','1134'];
const targets=['763','764','765'];
const specs=new Map(sourceIds.map(id=>[id,parse(item(id),source,3)]));
const excluded=new Set([...sourceIds,...targets]);
const seedItems=source.items.filter(row=>!excluded.has(String(row.id))).slice(0,161).map(row=>({
  id:'qa-source:'+row.id,sourceId:String(row.id),sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'
}));
const runtimeCatalogue={items:seedItems};
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
assert.ok(recordStart>=0&&parserStart>recordStart&&fallbackStart>parserEnd&&fallbackEnd>fallbackStart,
  'canonical Mobile catalogue adapter markers must exist');
const runtime=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const relevant=new Set([...sourceIds,...targets]);
const generated=runtime.genericFallbacks.filter(row=>relevant.has(String(row.sourceId)));
const generatedById=new Map(generated.map(row=>[String(row.sourceId),row]));
assert.equal(generatedById.size,relevant.size,'catalogue adapter must generate each source and material row');
const pack={items:generated};
const engine=engineModule.createModule(pack,groupRules);
const baseState=(level=110)=>({version:5,silver:50000,
  nlContentC:{mobileCommanderLevel:level,mobileHeroMaterials:{}},
  nlItemsV1:{stacks:{},receipts:{},serial:0}});

test('Wiki-backed forging quantity is retained and all simulated outputs are real source material IDs',()=>{
  const selected=specs.get('1133');
  assert.equal(selected.route,'artifact-forge-material-selection');
  assert.equal(selected.quantityClassification,'SOURCE_EXACT_ONE');
  assert.equal(selected.optionBasis,'SIMULATED_ARTIFACT_MATERIAL_POOL');
  assert.equal(selected.classification,'SIMULATED_ARTIFACT_FORGE_MATERIAL_SELECTION');
  assert.deepEqual(selected.outputs.map(x=>x.itemId),targets.map(id=>'mobile-vng-item-'+id));
  assert.ok(selected.outputs.every(x=>x.qty===1&&x.wallet==='stack'));
  for(const id of ['1132','1134']){
    const route=specs.get(id);
    const qty=id==='1132'?1:10;
    assert.equal(route.route,'artifact-forge-random-material');
    assert.equal(route.random,true);
    assert.equal(route.classification,'SIMULATED_ARTIFACT_FORGE_RANDOM_MATERIAL');
    assert.ok(route.outputs.every(x=>x.qty===qty&&x.wallet==='stack'));
  }
  assert.ok(targets.every(id=>/bảo vật/i.test(item(id).desc)),'each simulated pool target must be identified by the Wiki as a treasure refinement material');
});

test('selection gift purchase and each choice settle through the existing Save-v5 stack ledger',()=>{
  const id='mobile-vng-item-1133',row=generatedById.get('1133');
  assert.equal(row.effectRule.kind,'SOURCE_CHOICE_EXCHANGE');
  assert.equal(row.effectRule.minCommander,110);
  const locked=engine.buySourceBundle(baseState(109),id,'qa:forge:locked');
  assert.equal(locked.ok,false);
  assert.equal(locked.code,'COMMANDER_LEVEL_REQUIRED');
  for(let option=0;option<targets.length;option++){
    const bought=engine.buySourceBundle(baseState(),id,`qa:forge:buy:${option}`);
    assert.equal(bought.ok,true,bought.code);
    assert.equal(bought.state.silver,50000-row.acquisitionRule.shopCost.silver);
    const settled=engine.exchangeSourceChoice(bought.state,id,option,`qa:forge:choose:${option}`);
    assert.equal(settled.ok,true,settled.code);
    assert.equal(settled.state.version,5);
    assert.equal(settled.state.nlItemsV1.stacks[id],undefined);
    assert.equal(settled.state.nlItemsV1.stacks[`mobile-vng-item-${targets[option]}`],1);
    const duplicate=engine.exchangeSourceChoice(settled.state,id,option,`qa:forge:choose:${option}`);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    assert.equal(duplicate.state,settled.state);
  }
});

test('random boxes grant one simulated material type at the Wiki quantity and consume their own stack',()=>{
  for(const sourceId of ['1132','1134']){
    const id='mobile-vng-item-'+sourceId,qty=sourceId==='1132'?1:10;
    const bought=engine.buySourceBundle(baseState(),id,`qa:forge-random-buy:${sourceId}`);
    assert.equal(bought.ok,true,bought.code);
    const opened=engine.use(bought.state,id,`qa:forge-random-open:${sourceId}`);
    assert.equal(opened.ok,true,opened.code);
    assert.equal(opened.state.version,5);
    assert.equal(opened.state.nlItemsV1.stacks[id],undefined);
    const granted=targets.map(targetId=>opened.state.nlItemsV1.stacks[`mobile-vng-item-${targetId}`]||0);
    assert.equal(granted.reduce((sum,value)=>sum+value,0),qty);
    assert.equal(granted.filter(Boolean).length,1,'one material type is selected per random box');
    const duplicate=engine.use(opened.state,id,`qa:forge-random-open:${sourceId}`);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    assert.equal(duplicate.state,opened.state);
  }
});

test('warehouse explains the simulated pool and routes a chosen item through the UI receipt handler',()=>{
  const id='mobile-vng-item-1133';
  const state={...baseState(),nlItemsV1:{stacks:{[id]:1},receipts:{},serial:0}};
  const html=ui.view(pack,engine,state);
  for(const targetId of targets){
    assert.ok(html.includes('Chọn nhận: '+item(targetId).name+' ×1'));
  }
  assert.match(html,/pool ba Đá Tinh Luyện bảo vật và giá mua SIMULATED/);
  const lowState={...state,nlContentC:{...state.nlContentC,mobileCommanderLevel:109}};
  assert.match(ui.view(pack,engine,lowState),/data-nli-item-action="exchange-source-choice"[^>]*disabled/,
    'the level 110 gate must be visible before an item is selected');
  const shop=ui.view(pack,engine,baseState(),{mode:'shop'});
  assert.match(shop,/Mua · 2500 Bạc/);
  assert.match(shop,/Mua · 12000 Bạc/);
  const events={},host={innerHTML:'',addEventListener:(type,fn)=>events[type]=fn,
    removeEventListener:type=>delete events[type],contains:()=>true};
  let current=state,serial=0;
  ui.mount(host,{pack,engine,getState:()=>current,setState:next=>current=next,
    receiptId:()=>`qa:forge-ui:${++serial}`});
  const control={hasAttribute:key=>key==='data-nli-item-action'||key==='data-nli-item-id'||key==='data-nli-item-index',
    getAttribute:key=>({'data-nli-item-action':'exchange-source-choice','data-nli-item-id':id,'data-nli-item-index':'1'})[key]};
  events.click({target:{closest:()=>control}});
  assert.equal(current.nlItemsV1.stacks[id],undefined);
  assert.equal(current.nlItemsV1.stacks['mobile-vng-item-764'],1);
  assert.equal(current.version,5);
});
