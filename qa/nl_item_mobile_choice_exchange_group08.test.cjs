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
const sourceIds=['mat_53','mat_62','res_126'];
const rawById=new Map(source.items.filter(row=>sourceIds.includes(String(row.id))).map(row=>[String(row.id),row]));
for(const id of sourceIds)assert.ok(rawById.has(id),`source exchange item ${id} must exist`);
const routeById=new Map(sourceIds.map(id=>[id,parse(rawById.get(id),source,3)]));
for(const route of routeById.values())assert.equal(route?.route,'source-choice-exchange');
const id='mobile-vng-item-mat_53';
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
assert.ok(recordStart>=0&&parserStart>recordStart&&fallbackStart>parserEnd&&fallbackEnd>fallbackStart,
  'canonical Mobile catalogue adapter markers must exist');
const choiceIdSet=new Set(sourceIds);
const seedIds=source.items.filter(row=>!choiceIdSet.has(String(row.id))).slice(0,161).map(row=>String(row.id));
const seededItems=seedIds.map(sourceId=>({id:'qa-source:'+sourceId,sourceId,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}));
const runtimeCatalogue={items:seededItems};
const runtimeFallbacks=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const generatedBySourceId=new Map(runtimeFallbacks.genericFallbacks.filter(row=>choiceIdSet.has(String(row.sourceId))).map(row=>[String(row.sourceId),row]));
assert.equal(generatedBySourceId.size,sourceIds.length,'canonical fallback builder must create every source exchange item');
for(const generated of generatedBySourceId.values()){
  assert.equal(generated.sourceTypedRoute,'source-choice-exchange');
  assert.equal(generated.category,'consumable');
  assert.equal(generated.effectRule.kind,'SOURCE_CHOICE_EXCHANGE');
}
const generated=generatedBySourceId.get('mat_53');
const item=generated;
const shopPrice=item.acquisitionRule.shopCost.silver;
const stackTarget={id:'mobile-vng-item-res_100',sourceId:'res_100',name:'Ngọc Chiến Hồn',category:'material',
  integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',provenance:{classification:'SOURCE_EXACT'},
  acquisitionRule:{kind:'MOBILE_DROP',classification:'SOURCE_EXACT'},effectRule:null};
const pack={items:[...generatedBySourceId.values(),stackTarget]};
const engine=engineModule.createModule(pack,groupRules);
const baseState=(stack=1,itemId=id,level=100)=>({version:5,silver:5000,prestige:0,nlClassicA:{merit:0},
  nlContentC:{mobileCommanderLevel:level,mobileHeroMaterials:{}},
  nlItemsV1:{stacks:stack?{[itemId]:stack}:{},receipts:{},serial:0}});

test('Mobile Wiki names the four Ngọa Long Chương exchanges; only the quantities are simulated',()=>{
  assert.deepEqual(routeById.get('mat_53').outputs.map(({name,wallet})=>({name,wallet})),[
    {name:'Chiến Tích',wallet:'seal-credit'},
    {name:'Danh Phẩm',wallet:'prestige'},
    {name:'Sách Kỹ Năng',wallet:'book-fragment'},
    {name:'Quân Công',wallet:'merit'}
  ]);
  assert.equal(routeById.get('mat_53').classification,'SIMULATED_MOBILE_RESOURCE_EXCHANGE');
  assert.equal(routeById.get('mat_53').optionBasis,'SOURCE_EXACT_CATEGORIES');
  assert.equal(routeById.get('mat_62').optionBasis,'SIMULATED_ACTIVITY_RESOURCE_POOL');
  assert.equal(routeById.get('res_126').optionBasis,'SIMULATED_ACTIVITY_RESOURCE_POOL');
});

test('purchasing and choosing each option consume one token and credit its existing Save-v5 wallet',()=>{
  const wallets=[
    state=>state.nlContentC.chienTich,
    state=>state.prestige,
    state=>state.nlContentC.bookFragments,
    state=>state.nlClassicA.merit
  ];
  for(let option=0;option<routeById.get('mat_53').outputs.length;option++){
    const bought=engine.buySourceBundle(baseState(0),id,`qa:choice-buy:${option}`);
    assert.equal(bought.ok,true,bought.code);
    assert.equal(bought.state.silver,5000-shopPrice);
    const exchanged=engine.exchangeSourceChoice(bought.state,id,option,`qa:choice-exchange:${option}`);
    assert.equal(exchanged.ok,true,exchanged.code);
    assert.equal(exchanged.state.version,5);
    assert.equal(exchanged.state.nlItemsV1.stacks[id],undefined);
    assert.equal(wallets[option](exchanged.state),routeById.get('mat_53').outputs[option].qty);
    const duplicate=engine.exchangeSourceChoice(exchanged.state,id,option,`qa:choice-exchange:${option}`);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    assert.equal(duplicate.state,exchanged.state);
  }
  for(const sourceId of ['mat_62','res_126']){
    const tokenId='mobile-vng-item-'+sourceId;
    const bought=engine.buySourceBundle(baseState(0,tokenId),tokenId,`qa:activity-choice-buy:${sourceId}`);
    assert.equal(bought.ok,true,bought.code);
    const exchanged=engine.exchangeSourceChoice(bought.state,tokenId,0,`qa:activity-choice:${sourceId}`);
    assert.equal(exchanged.ok,true,exchanged.code);
    assert.equal(exchanged.state.nlItemsV1.stacks[tokenId],undefined);
    if(sourceId==='mat_62')assert.equal(exchanged.state.nlContentC.hoPhu,1);
    else assert.equal(exchanged.state.nlItemsV1.stacks['mobile-vng-item-res_100'],1);
  }
});

test('invalid choice and insufficient token leave state untouched',()=>{
  const before=baseState(1);
  const invalid=engine.exchangeSourceChoice(before,id,99,'qa:choice-invalid');
  assert.equal(invalid.ok,false);
  assert.equal(invalid.code,'INVALID_SOURCE_EXCHANGE_OPTION');
  assert.equal(invalid.state,before);
  const empty=baseState(0);
  const missing=engine.exchangeSourceChoice(empty,id,0,'qa:choice-empty');
  assert.equal(missing.ok,false);
  assert.equal(missing.code,'NOT_ENOUGH_ITEMS');
  assert.equal(missing.state,empty);
});

test('warehouse UI exposes the named options and routes a selected button through the ledger',()=>{
  const state=baseState(1);
  const html=ui.view(pack,engine,state);
  for(const output of routeById.get('mat_53').outputs)assert.ok(html.includes(`Đổi: ${output.name}`));
  const simulatedState=baseState(1,'mobile-vng-item-mat_62');
  const simulatedHtml=ui.view(pack,engine,simulatedState);
  assert.match(simulatedHtml,/Danh sách đầu ra và lượng nhận của hoạt động này đều SIMULATED/);
  const bag=ui.view(pack,engine,baseState(0),{mode:'shop'});
  assert.ok(bag.includes(`Mua · ${shopPrice} Bạc`));
  const events={};
  const host={innerHTML:'',addEventListener:(type,fn)=>events[type]=fn,removeEventListener:type=>delete events[type],contains:()=>true};
  let current=state,receipt=0;
  ui.mount(host,{pack,engine,getState:()=>current,setState:next=>current=next,receiptId:()=>`qa:choice-ui:${++receipt}`});
  const control={hasAttribute:key=>key==='data-nli-item-action'||key==='data-nli-item-id'||key==='data-nli-item-index',
    getAttribute:key=>({'data-nli-item-action':'exchange-source-choice','data-nli-item-id':id,'data-nli-item-index':'2'})[key]};
  events.click({target:{closest:()=>control}});
  assert.equal(current.nlItemsV1.stacks[id],undefined);
  assert.equal(current.nlContentC.bookFragments,1);
  assert.equal(current.version,5);
});
