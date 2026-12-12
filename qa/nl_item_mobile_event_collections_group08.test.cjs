'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('../data/ngoalong/modules/inventory/mobile_event_collections_v1.json');
const fullPack=require('../data/ngoalong/modules/inventory/catalogue.json');
const rules=require('../data/ngoalong/modules/inventory/item_groups_v1.json');
const {createModule}=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const collectionRows=source.collections.flatMap(collection=>collection.members.map(member=>({
 id:'mobile-vng-item-'+member.sourceId,sourceId:member.sourceId,name:member.name,
 category:'consumable',integration:'PLAYABLE',sourceEdition:source.sourceEdition,
 sourceCategory:'Đạo Cụ',sourceDesc:collection.sourceActivity,
 provenance:{classification:'SOURCE_EXACT',sourceId:'mobile-wiki-item-identity'},
 acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:10,
   shopCost:{silver:collection.shopCostSilverEach}},
 effectRule:{kind:'SOURCE_EVENT_COLLECTION',collectionId:collection.id,collectionName:collection.name,
   sourceActivity:collection.sourceActivity,members:collection.members.map(x=>'mobile-vng-item-'+x.sourceId),
   outputs:collection.outputs,sourceItemIdentity:'SOURCE_EXACT',
   acquisitionClassification:source.acquisitionClassification,
   rewardClassification:source.rewardClassification,classification:source.rewardClassification}
})));
const pack={...fullPack,items:[...fullPack.items,...collectionRows]};
const engine=createModule(pack,rules);
const baseState=()=>({version:5,hero:{liu:{level:1,xp:0}},items:[],gear:{liu:{}},
 silver:25000,iron:200,grain:100,prestige:100,nlContentC:{mobileCommanderLevel:10},
 nlItemsV1:{stacks:{},receipts:{},serial:0}});
const done=result=>{assert.equal(result.ok,true,result.code);return result.state};
const collectionItems=collection=>collection.members.map(x=>'mobile-vng-item-'+x.sourceId);

test('Mobile Wiki event collection requires every token and claims once on Save v5',()=>{
 const collection=source.collections[0],ids=collectionItems(collection);
 let state=baseState();
 state=done(engine.buySourceBundle(state,ids[0],'event:buy:0'));
 const incomplete=engine.use(state,ids[0],'event:incomplete');
 assert.equal(incomplete.ok,false);
 assert.equal(incomplete.code,'COLLECTION_INCOMPLETE');
 assert.deepEqual(incomplete.state,state);
 for(let i=1;i<ids.length;i++)state=done(engine.buySourceBundle(state,ids[i],'event:buy:'+i));
 assert.equal(state.silver,25000-ids.length*collection.shopCostSilverEach);
 const originalSilver=state.silver,originalGrain=state.grain;
 const claim=engine.use(state,ids[0],'event:claim');
 assert.equal(claim.ok,true,claim.code);
 assert.equal(claim.detail.classification,'SIMULATED_EVENT_REWARD');
 assert.equal(claim.state.version,5);
 assert.equal(claim.state.silver,originalSilver+2000);
 assert.equal(claim.state.grain,originalGrain+500);
 assert.ok(ids.every(id=>claim.state.nlItemsV1.stacks[id]===undefined));
 assert.deepEqual(claim.state.nlContentC.sourceEventCollections[collection.id],
   {claimed:true,classification:'SIMULATED_EVENT_REWARD'});
 const duplicate=engine.use(claim.state,ids[0],'event:claim');
 assert.equal(duplicate.ok,true);assert.equal(duplicate.duplicate,true);
 assert.strictEqual(duplicate.state,claim.state);
 const secondClaim=engine.use(claim.state,ids[1],'event:claim:again');
 assert.equal(secondClaim.ok,false);assert.equal(secondClaim.code,'COLLECTION_ALREADY_CLAIMED');
 const repurchase=engine.buySourceBundle(claim.state,ids[0],'event:repurchase');
 assert.equal(repurchase.ok,false);assert.equal(repurchase.code,'COLLECTION_ALREADY_CLAIMED');
});

test('event collection shop and owned-token card show simulated terms and set progress',()=>{
 const collection=source.collections[0],ids=collectionItems(collection),state=baseState();
 const shop=ui.view(pack,engine,state,{mode:'shop',category:'Đạo Cụ',search:collection.members[0].sourceId});
 assert.match(shop,/Mua · 250 Bạc/);
 assert.match(shop,/SIMULATED/);
 let partial=done(engine.buySourceBundle(state,ids[0],'ui:event:buy'));
 const bag=ui.view(pack,engine,partial,{mode:'bag',category:'Đạo Cụ',search:collection.members[0].sourceId});
 assert.match(bag,/Ghép bộ/);
 assert.match(bag,/1\/5 loại vật phẩm/);
 assert.match(bag,/Mừng Sinh Nhật Ngọa Long/);
});
