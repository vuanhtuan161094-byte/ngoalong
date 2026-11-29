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

test('reward tables with missing source identities remain unmapped', () => {
  assert.equal(adapt(item('1018'), source, 3), null);
  assert.equal(adapt(item('637'), source, 3), null);
});
