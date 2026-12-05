'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const consumables = require('../data/ngoalong/modules/inventory/consumables_engine.js');

const root = path.resolve(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'data/ngoalong/modules/inventory/mobile_wiki_v1.json'), 'utf8'));
const collections = JSON.parse(fs.readFileSync(path.join(root, 'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'), 'utf8'));
const rewardTables = JSON.parse(fs.readFileSync(path.join(root, 'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'), 'utf8'));
const integration = fs.readFileSync(path.join(root, 'tools/nl_item_integration_v1.js'), 'utf8');
const start = integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const end = integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
assert.ok(start >= 0 && end > start, 'source loot adapter markers must exist');
const adapt = new Function('NL_MOBILE_EVENT_COLLECTIONS', 'NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(start, end)}; return nlTypedWikiFallback;`)(collections, rewardTables);
const groupRules = JSON.parse(fs.readFileSync(path.join(root, 'data/ngoalong/modules/inventory/item_groups_v1.json'), 'utf8'));
const item = id => {
  const row = source.items.find(value => String(value.id) === String(id));
  assert.ok(row, `Mobile Wiki item ${id} must exist`);
  return row;
};
function settleSourceBox(id) {
  const result = adapt(item(id), source, 3);
  assert.ok(result?.outputs?.length, `Mobile Wiki item ${id} must have a complete output map`);
  const boxId = `mobile-vng-item-${id}`;
  const targetIds = [...new Set(result.outputs.filter(x => x.wallet === 'stack').map(x => x.itemId))];
  const bundle = {
    id: boxId, sourceId: String(id), name: item(id).name, category: 'consumable', integration: 'PLAYABLE',
    sourceEdition: 'CURRENT_VNG_MOBILE_WIKI', provenance: { classification: 'SOURCE_EXACT' },
    acquisitionRule: { kind: 'SHOP', classification: 'SIMULATED_FALLBACK', minCommander: 0, shopCost: { silver: 100 } },
    effectRule: { kind: 'OPEN_SOURCE_BUNDLE', outputs: result.outputs, randomOne: !!result.random,
      minCommander: 0, requiredKey: result.requiredKey || null, classification: 'SIMULATED_TYPED_WIKI_ADAPTER' }
  };
  const pack = { items: [bundle, ...targetIds.map(targetId => ({
    id: targetId, sourceId: targetId.replace('mobile-vng-item-', ''), name: targetId,
    category: 'material', integration: 'PLAYABLE', sourceEdition: 'CURRENT_VNG_MOBILE_WIKI',
    provenance: { classification: 'SOURCE_EXACT' }, acquisitionRule: { kind: 'MOBILE_DROP' }, effectRule: null
  }))] };
  const api = consumables.createModule(pack, groupRules);
  const state = { version: 5, silver: 0, nlContentC: { mobileCommanderLevel: 10, mobileHeroMaterials: {} },
    nlItemsV1: { stacks: { [boxId]: 1 }, receipts: {}, serial: 0 } };
  const opened = api.use(state, boxId, `qa:source-box:${id}`);
  assert.equal(opened.ok, true, opened.code);
  assert.equal(opened.state.version, 5);
  assert.equal(opened.state.nlItemsV1.stacks[boxId], undefined);
  return { result, state: opened.state };
}

test('no-colon Wiki reward descriptions preserve exact named source stacks', () => {
  const { result, state } = settleSourceBox('1069');
  assert.equal(result.route, 'named-loot-all');
  assert.deepEqual(result.outputs, [{
    name: 'Ngọc Chiến Hồn', qty: 1, wallet: 'stack', itemId: 'mobile-vng-item-res_100'
  }]);
  assert.equal(state.nlItemsV1.stacks['mobile-vng-item-res_100'], 1);
});

test('named awakening rewards use the existing progression wallet at Wiki quantities', () => {
  const { result, state } = settleSourceBox('1064');
  assert.equal(result.route, 'named-loot-all');
  assert.deepEqual(result.outputs.map(({ name, qty, wallet }) => ({ name, qty, wallet })), [
    { name: 'Thanh Liên', qty: 84, wallet: 'awakening' },
    { name: 'Bàn Đào', qty: 21, wallet: 'awakening' },
    { name: 'Nhân Sâm Quả', qty: 9, wallet: 'awakening' }
  ]);
  assert.deepEqual(state.nlContentC.mobileHeroMaterials, { 'Thanh Liên': 84, 'Bàn Đào': 21, 'Nhân Sâm Quả': 9 });
});

test('Mobile VIP reward boxes use the real Tranh Long Ngọc enhancement stack and wallet rewards', () => {
  const { result, state } = settleSourceBox('578');
  assert.equal(result.route, 'named-loot-all');
  assert.deepEqual(result.outputs.map(({ qty, wallet, itemId }) => ({ qty, wallet, itemId })), [
    { qty: 20, wallet: 'orders', itemId: undefined },
    { qty: 200000, wallet: 'silver', itemId: undefined },
    { qty: 500000, wallet: 'merit', itemId: undefined },
    { qty: 200, wallet: 'mobile-ngoc', itemId: 'mobile-vng-resource-res_16' },
    { qty: 1, wallet: 'stack', itemId: 'mobile-vng-item-res_79' }
  ]);
  assert.equal(state.nlItemsV1.stacks['mobile-vng-resource-res_16'], 200);
  assert.equal(state.nlItemsV1.stacks['mobile-vng-item-res_79'], 1);
  assert.equal(state.nlClassicA.orders, 20);
  assert.equal(state.nlClassicA.merit, 500000);
  assert.equal(state.silver, 200000);
});

test('fixed book reward bundles grant the five real elite material IDs', () => {
  const { result, state } = settleSourceBox('776');
  assert.equal(result.route, 'named-loot-all');
  assert.deepEqual(result.outputs.map(({ itemId, qty }) => ({ itemId, qty })), [
    { itemId: 'mobile-vng-item-mat_73', qty: 1 },
    { itemId: 'mobile-vng-item-mat_74', qty: 1 },
    { itemId: 'mobile-vng-item-mat_75', qty: 1 },
    { itemId: 'mobile-vng-item-mat_76', qty: 1 },
    { itemId: 'mobile-vng-item-mat_77', qty: 1 }
  ]);
  for (const output of result.outputs) assert.equal(state.nlItemsV1.stacks[output.itemId], 1);
});

test('source Avatar grants unlock once in the existing Save-v5 cosmetic collection', () => {
  const { result, state } = settleSourceBox('1084');
  assert.deepEqual(result.outputs, [{
    name: 'Avatar Tiềm Long Chiến', qty: 1, wallet: 'avatar',
    avatarId: 'mobile-cosmetic-avatar-tiem-long-chien', mapping: 'SIMULATED_COSMETIC_COLLECTION'
  }]);
  assert.equal(state.nlContentC.mobileAvatarUnlocks['mobile-cosmetic-avatar-tiem-long-chien'], true);
});

test('war flag boxes now preserve distinct simulated collection identities and cloth option', () => {
  const set=adapt(item('1018'),source,3),single=adapt(item('637'),source,3);
  assert.equal(set.route,'war-flag-set');
  assert.equal(new Set(set.outputs.map(x=>x.avatarId)).size,5);
  assert.equal(single.random,true);
  assert.equal(single.outputs.filter(x=>x.wallet==='avatar').length,5);
  assert.ok(single.outputs.some(x=>x.itemId==='mobile-vng-item-res_65'));
});


test('D01 bulk adapters: previously generic festival, pirate, achievement and city rewards settle once', () => {
  const ids=['402','400','397','403','404','360','398','427','429','357','356','359','358','399','313','431','317','315','430','432','426','405','428','407','563','355','354','1086','406','316','314','698','813','1219','1218','738','890','1078','1114','1188','1223','1100','1052','1091','771','1200','1135'];
  const inventory=require('../data/ngoalong/modules/inventory/engine.js');
  const invRules=require('../data/ngoalong/modules/inventory/rules.json');
  const gear=new Function('source',integration.slice(integration.indexOf('function nlMobileFallbackEquipment('),integration.indexOf('const NL_MOBILE_FALLBACK_GEAR='))+'return nlMobileFallbackEquipment(source);')({...source,runtimeEquipment:[]});
  for(const id of ids){
    const result=adapt(item(id),source,3);
    assert.ok(result?.route&&result.outputs.length,id);
    const boxId='mobile-vng-item-'+id;
    const box={id:boxId,sourceId:id,name:item(id).name,category:'consumable',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',provenance:{classification:'SOURCE_EXACT'},acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',shopCost:{silver:100}},effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:result.outputs,randomOne:!!result.random,skipOwnedAvatars:!!result.uniqueAvatarOutputs,classification:'SIMULATED_TYPED_WIKI_ADAPTER'}};
    const targets=[...new Set(result.outputs.filter(x=>x.wallet==='stack').map(x=>x.itemId))].map(id=>({id,name:id,category:'material',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',provenance:{classification:'SOURCE_EXACT'},acquisitionRule:{kind:'MOBILE_DROP'},effectRule:null}));
    const pack={equipment:gear,items:[box,...targets]};
    const api=consumables.createModule(pack,groupRules,inventory.createModule(pack,invRules));
    const state={version:5,hero:{liu:{level:60}},roster:['liu'],items:[],gear:{liu:{}},silver:100000,iron:10000,grain:10000,reserve:0,prestige:0,nlContentC:{mobileCommanderLevel:440,mobileHeroMaterials:{}},nlItemsV1:{stacks:{[boxId]:id==='1091'?2:1},receipts:{},serial:0}};
    const receipt='qa:d01:'+id,opened=api.use(state,boxId,receipt,'liu');
    assert.equal(opened.ok,true,id+': '+opened.code);
    assert.equal(opened.state.version,5,id);
    assert.equal(api.use(opened.state,boxId,receipt,'liu').duplicate,true,id);
    if(result.route==='festival-provisions'){assert.equal(opened.state.grain,10450,id);assert.equal(opened.state.reserve,75,id);}
    if(result.route==='pirate-seafood-loot')assert.equal(targets.reduce((sum,x)=>sum+(opened.state.nlItemsV1.stacks[x.id]||0),0),3,id);
    if(result.route==='achievement-named-rewards')assert.ok(targets.every(x=>opened.state.nlItemsV1.stacks[x.id]===1),id);
    if(result.route==='city-skin-collection')assert.equal(opened.state.nlContentC.mobileAvatarUnlocks['mobile-cosmetic-city-'+id],true,id);
    if(id==='1091'){const two=api.use(opened.state,boxId,receipt+':repeat','liu');assert.equal(two.ok,true,two.code);assert.equal(two.state.nlItemsV1.stacks['mobile-vng-resource-res_16'],200);}
  }
});

test('D01 remaining 135 IDs resolve to a family, not an accidental untyped fallback',()=>{
 const ids=["424","1247","456","425","592","423","637","639","786","882","1018","1019","1020","1184","1021","1240","1236","1245","638","666","702","789","887","640","787","1194","883","1014","1015","1016","1183","1017","1242","1238","696","855","751","812","840","1037","1081","843","1216","1189","841","790","823","mat_25","mat_54","mat_99","mat_47","mat_44","mat_16","mat_106","mat_29","mat_49","mat_52","mat_42","mat_35","mat_103","mat_60","mat_12","mat_5","mat_6","mat_23","mat_17","mat_37","mat_20","mat_43","mat_33","mat_31","mat_101","mat_2","mat_4","mat_24","mat_34","mat_51","mat_105","mat_1","mat_3","mat_8","mat_46","mat_21","mat_22","mat_19","mat_32","mat_96","mat_10","mat_45","mat_7","mat_9","mat_13","mat_61","mat_98","mat_11","mat_102","mat_38","mat_30","mat_48","mat_18","mat_36","mat_15","mat_104","res_31","res_63","res_43","res_54","res_29","res_77","res_60","res_118","res_51","res_117","res_66","res_20","res_21","res_19","res_18","res_11","res_58","res_5","res_85","res_49","res_30","res_90","res_102","res_35","res_74","res_13","res_47","res_45","res_9","res_4","res_78","res_44"];
 assert.equal(new Set(ids).size,135);
 for(const id of ids){
  const r=adapt(item(id),source,3);
  assert.ok(r?.route,id);
  assert.ok(r.outputs?.length||r.legacyBundle||r.legacyRecycle,id);
 }
 const hero=adapt(item('812'),source,3);
 assert.equal(hero.sourceChoiceKind,'SIMULATED_HERO_VARIANT_VOUCHER');
 assert.equal(hero.outputs.filter(x=>x.wallet==='avatar').length,2);
});

test('D03 named voucher grants use the canonical roster and quality, once per voucher',()=>{
 const classic=fs.readFileSync(path.join(root,'tools/nl_classic_phase_a.js'),'utf8'),runtime=fs.readFileSync(path.join(root,'tools/nl_content_c_runtime.js'),'utf8');
 const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
 const grant=new Function(between(classic,'function nlRecruitGrant(','// === END SHARED-RECRUIT-GRANT ===')+'\nreturn nlRecruitGrant')();
 const api=new Function(between(runtime,'// === D03-VOUCHER-RECRUIT ===','// === END D03-VOUCHER-RECRUIT ===')+'\nreturn {settle:mobileSettleRecruitVouchers,vouchers:D03_VOUCHERS}')();
 const aliases={},details={},profiles={};for(const v of Object.values(api.vouchers)){const id='hero-'+v.sourceId;aliases[id]=v.sourceId;details[v.sourceId]={growth:[1,2,3,5,6,7,8].map(q=>({q}))};profiles[id]={type:'infantry'};}
 const state={version:5,roster:[],hero:{},silver:2000,nlClassicA:{merit:50,orders:20},nlContentC:{mobileAvatarUnlocks:Object.fromEntries(Object.keys(api.vouchers).map(k=>[k,true]))}};
 const result=api.settle(state,aliases,details,profiles,grant);
 assert.equal(result.length,18);assert.equal(state.roster.length,14);assert.equal(state.silver,2000);assert.equal(state.version,5);
 assert.equal(state.nlContentC.mobileHeroRanks['hero-4128'],7);
 assert.equal(state.nlContentC.mobileHeroGrantFloors['hero-4128'],7);
 assert.equal(state.nlClassicA.recruitReceipts.length,14);assert.deepEqual(api.settle(state,aliases,details,profiles,grant),[]);
 const saved=JSON.parse(JSON.stringify(state));assert.deepEqual(api.settle(saved,aliases,details,profiles,grant),[]);assert.equal(saved.roster.length,14);
});
