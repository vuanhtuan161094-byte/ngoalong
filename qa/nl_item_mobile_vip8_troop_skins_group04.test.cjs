'use strict';

const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const engineModule=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/research/mobile_wiki_2026-11-26/full_public_raw/data/item-detail.json'),'utf8'));
const collections=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'),'utf8'));
const rewardTables=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'),'utf8'));
const groupRules=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const parserStart=integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const parserEnd=integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(parserStart,parserEnd)};return nlTypedWikiFallback`)(collections,rewardTables);
const relevant=new Set(['585','746','fam_10','1014','1015','562','753','754','755','756']);
const seed=source.items.filter(row=>!relevant.has(String(row.id))).slice(0,161).map(row=>({
  id:'qa-source:'+row.id,sourceId:String(row.id),sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'
}));
const runtimeCatalogue={items:seed};
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const runtime=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY)`)
  (runtimeCatalogue,source,parse);
const rows=new Map(runtime.genericFallbacks.filter(row=>relevant.has(String(row.sourceId))).map(row=>[String(row.sourceId),row]));
assert.equal(rows.size,relevant.size);
const pack={items:[...rows.values()]};
const engine=engineModule.createModule(pack,groupRules);
const base=()=>({version:5,silver:100000,grain:0,gold:0,prestige:0,hero:{},roster:[],items:[],gear:{},
  nlContentC:{mobileCommanderLevel:100,mobileHeroMaterials:{}},
  nlItemsV1:{serial:0,actionNonce:0,receipts:{},stacks:{}}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('VIP8 source contents grant all five listed stacks and isolate the one SIMULATED name alias',()=>{
  const raw=source.items.find(row=>String(row.id)==='585');
  const parsed=parse(raw,source,3);
  assert.equal(parsed.route,'named-loot-all');
  assert.equal(parsed.random,false);
  assert.equal(parsed.classification,'SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER');
  assert.deepEqual(parsed.outputs.map(row=>[row.name,row.qty,row.itemId]),[
    ['Lăng La',60,'mobile-vng-item-fam_10'],
    ['Túi Bạch Hổ Chiến Kỳ',1,'mobile-vng-item-1014'],
    ['Túi Chu Tước Chiến Kỳ',1,'mobile-vng-item-1015'],
    ['Hạ Chức Lệnh-Cao',1,'mobile-vng-item-562'],
    ['Rương Thiên Âm Thiền Cầm',1,'mobile-vng-item-746']
  ]);
  assert.equal(parsed.substitutions[0].mapping,'SIMULATED_SOURCE_NAME_ALIAS');
  assert.equal(rows.get('585').effectRule.outputs.find(x=>x.name==='Lăng La').wallet,'stack');
  assert.match(ui.view(pack,engine,base(),{mode:'shop',search:'585'}),/Mua ·/);
});

test('VIP8 box and its troop-skin chest settle through Save-v5 inventory and cosmetic collection receipts',()=>{
  let state=base();
  state=ok(engine.buySourceBundle(state,rows.get('585').id,'qa:vip8:buy'));
  state=ok(engine.use(state,rows.get('585').id,'qa:vip8:open'));
  for(const [id,qty] of [['fam_10',60],['1014',1],['1015',1],['562',1],['746',1]])
    assert.equal(state.nlItemsV1.stacks['mobile-vng-item-'+id],qty,id);
  assert.equal(state.nlItemsV1.stacks[rows.get('585').id],undefined);
  assert.equal(state.version,5);
  assert.match(ui.view(pack,engine,state,{mode:'bag',search:'Lăng La'}),/60/);

  const skin=rows.get('746');
  assert.equal(skin.sourceTypedRoute,'troop-skin-unlock');
  assert.equal(skin.effectRule.classification,'SIMULATED_TROOP_SKIN_COLLECTION');
  state=ok(engine.buySourceBundle(state,skin.id,'qa:vip8:skin-buy'));
  state=ok(engine.use(state,skin.id,'qa:vip8:skin-open','mobile-cao-cao'));
  const cosmetic=skin.effectRule.outputs[0].avatarId;
  assert.equal(state.nlContentC.mobileAvatarUnlocks[cosmetic],true);
  assert.equal(state.nlItemsV1.stacks[skin.id],1,'the VIP8 box also granted a second copy of the skin chest');
  const owned=ui.view(pack,engine,state,{mode:'bag',search:'746'});
  assert.match(owned,/Rương Thiên Âm Cầm/);
  state=ok(engine.use(state,skin.id,'qa:vip8:skin-open-repeat','mobile-cao-cao'));
  assert.equal(state.nlItemsV1.stacks[skin.id],undefined);
  assert.deepEqual(Object.keys(state.nlContentC.mobileAvatarUnlocks).filter(key=>key===cosmetic),[cosmetic]);
  const repeat=engine.use(state,skin.id,'qa:vip8:skin-open','mobile-cao-cao');
  assert.equal(repeat.ok,true);
  assert.equal(repeat.duplicate,true);
  assert.equal(repeat.state.nlContentC.mobileAvatarUnlocks[cosmetic],true);
});

test('troop skin chests retain their Wiki skin names and unlock a unique Save-v5 cosmetic key',()=>{
  const ids=['715','716','717','744','745','746','747','748','753','754','755','756','773','774','889','1047','1048','1079','1080','1128','1129','1136','1203'];
  for(const id of ids){
    const raw=source.items.find(row=>String(row.id)===id);
    const parsed=parse(raw,source,3);
    assert.equal(parsed.route,'troop-skin-unlock',id);
    assert.equal(parsed.uniqueAvatarOutputs,true,id);
    assert.match(parsed.outputs[0].name,/Ngoại hình binh chủng/);
    assert.equal(parsed.outputs[0].mapping,'SIMULATED_TROOP_SKIN_COLLECTION');
    if(['753','754','755','756'].includes(id))assert.match(parsed.outputs[0].avatarId,/^mobile-cosmetic-troop-lien-ket/);
  }
});
