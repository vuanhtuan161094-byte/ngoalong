'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const source=require('../data/ngoalong/modules/inventory/mobile_wiki_v1.json');
const tables=require('../data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json');
const rules=require('../data/ngoalong/modules/inventory/item_groups_v1.json');
const {createModule}=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const bySourceId=new Map(source.items.map(row=>[String(row.id),row]));
const shared=tables.sharedRewards;
const makeOutputs=box=>[
 {name:box.avatarName,qty:1,wallet:'avatar',avatarId:'mobile-vng-item-'+box.avatarId},
 ...shared,
 ...(box.set==='anniversary9'?tables.anniversary9Rewards:tables.zodiacRewards)
];
const rewardRows=tables.rewardBoxes.map(box=>{
 const raw=bySourceId.get(box.sourceId);
 return {id:'mobile-vng-item-'+box.sourceId,sourceId:box.sourceId,name:box.name,category:'consumable',
  integration:'PLAYABLE',sourceEdition:tables.sourceEdition,sourceCategory:raw.typeName,sourceDesc:raw.desc,
  provenance:{classification:'SOURCE_EXACT'},acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',
   minCommander:tables.minimumCommander,shopCost:{silver:tables.shopCostSilver}},
  effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:makeOutputs(box),randomOne:true,minCommander:tables.minimumCommander,
   classification:'SIMULATED_EVENT_REWARD_TABLE'}};
});
const avatarRows=tables.avatarBoxes.map(box=>{
 const raw=bySourceId.get(box.sourceId);
 return {id:'mobile-vng-item-'+box.sourceId,sourceId:box.sourceId,name:box.name,category:'consumable',
  integration:'PLAYABLE',sourceEdition:tables.sourceEdition,sourceCategory:raw.typeName,sourceDesc:raw.desc,
  provenance:{classification:'SOURCE_EXACT'},acquisitionRule:{kind:'MOBILE_DROP',classification:'SIMULATED_FALLBACK',
   minCommander:0},
  effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:[{name:box.name,qty:1,wallet:'avatar',avatarId:'mobile-vng-item-'+box.avatarId}],
   randomOne:false,minCommander:0,classification:'SIMULATED_AVATAR_UNLOCK'}};
});
const eliteMaterial={id:'mobile-vng-item-mat_63',sourceId:'mat_63',name:'Quỷ Cốc Thư',category:'material',
 integration:'PLAYABLE',sourceEdition:tables.sourceEdition,sourceCategory:'Vật Liệu',
 provenance:{classification:'SOURCE_EXACT'},acquisitionRule:{kind:'MOBILE_DROP'},effectRule:null};
const pack={items:[...rewardRows,...avatarRows,eliteMaterial]};
const engine=createModule(pack,rules);
const baseState=()=>({version:5,silver:500000,nlContentC:{mobileCommanderLevel:10},
 nlItemsV1:{stacks:{},receipts:{},serial:0}});
const done=result=>{assert.equal(result.ok,true,result.code);return result};
function drawIndex(receipt,length){
 let hash=2166136261;
 for(const ch of receipt)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 return hash%length;
}
function receiptForIndex(length,wanted){
 for(let n=0;n<10000;n++){
  const receipt='event-reward:'+n;
  if(drawIndex(receipt,length)===wanted)return receipt;
 }
 throw new Error('No deterministic fixture receipt found');
}

test('Mobile Wiki event reward boxes expose one receipt-seeded reward per open',()=>{
 for(const box of tables.rewardBoxes){
  const id='mobile-vng-item-'+box.sourceId,row=rewardRows.find(x=>x.id===id),outputs=row.effectRule.outputs;
  assert.equal(outputs.length,9,box.sourceId);
  for(let wanted=0;wanted<outputs.length;wanted++){
   const receipt=receiptForIndex(outputs.length,wanted),reward=outputs[wanted];
   let state=baseState();state.nlItemsV1.stacks[id]=1;
   const result=done(engine.use(state,id,receipt));
   assert.equal(result.state.version,5);
   assert.equal(result.state.nlItemsV1.stacks[id],undefined);
   if(reward.wallet==='avatar')assert.equal(result.state.nlContentC.mobileAvatarUnlocks[reward.avatarId],true);
   else if(reward.wallet==='mobile-ngoc')assert.equal(result.state.nlItemsV1.stacks[reward.itemId],reward.qty);
   else if(reward.wallet==='stack')assert.equal(result.state.nlItemsV1.stacks[reward.itemId],reward.qty);
   else if(reward.wallet==='gold')assert.equal(result.state.gold,reward.qty);
   else if(reward.wallet==='seal-credit')assert.equal(result.state.nlContentC.chienTich,reward.qty);
   else if(reward.wallet==='hero-soul')assert.equal(result.state.nlContentC.soul,reward.qty);
   else if(reward.wallet==='book-exp')assert.equal(result.state.nlContentC.bookExp,reward.qty);
   else if(reward.wallet==='book-fragment')assert.equal(result.state.nlContentC.bookFragments,reward.qty);
   else if(reward.wallet==='merit')assert.equal(result.state.nlClassicA.merit,reward.qty);
   else if(reward.wallet==='orders')assert.equal(result.state.nlClassicA.orders,reward.qty);
   else assert.fail('Unmapped reward wallet '+reward.wallet);
   const repeat=engine.use(result.state,id,receipt);
   assert.equal(repeat.ok,true);assert.equal(repeat.duplicate,true);assert.strictEqual(repeat.state,result.state);
  }
 }
});

test('owned event Avatar is removed from future random draws; duplicate Avatar chest is preserved',()=>{
 const box=tables.rewardBoxes[0],id='mobile-vng-item-'+box.sourceId;
 let state=baseState();state.nlItemsV1.stacks[id]=1;
 state.nlContentC.mobileAvatarUnlocks={['mobile-vng-item-'+box.avatarId]:true};
 const available=rewardRows.find(x=>x.id===id).effectRule.outputs.filter(x=>x.wallet!=='avatar');
 const index=2,receipt=receiptForIndex(available.length,index),selected=available[index];
 const opened=done(engine.use(state,id,receipt));
 assert.equal(opened.state.nlItemsV1.stacks[id],undefined);
 assert.equal(opened.state.nlContentC.mobileAvatarUnlocks['mobile-vng-item-'+box.avatarId],true);
 if(selected.wallet==='gold')assert.equal(opened.state.gold,selected.qty);
 else if(selected.wallet==='mobile-ngoc'||selected.wallet==='stack')assert.equal(opened.state.nlItemsV1.stacks[selected.itemId],selected.qty);
 else if(selected.wallet==='seal-credit')assert.equal(opened.state.nlContentC.chienTich,selected.qty);
 else if(selected.wallet==='hero-soul')assert.equal(opened.state.nlContentC.soul,selected.qty);
 else if(selected.wallet==='book-exp')assert.equal(opened.state.nlContentC.bookExp,selected.qty);
 else if(selected.wallet==='book-fragment')assert.equal(opened.state.nlContentC.bookFragments,selected.qty);
 else if(selected.wallet==='merit')assert.equal(opened.state.nlClassicA.merit,selected.qty);
 else if(selected.wallet==='orders')assert.equal(opened.state.nlClassicA.orders,selected.qty);
 else assert.fail('Unmapped reward wallet '+selected.wallet);
 for(const avatarBox of tables.avatarBoxes){
  const avatarId='mobile-vng-item-'+avatarBox.sourceId;
  let avatarState=baseState();avatarState.nlItemsV1.stacks[avatarId]=2;
  const avatar=done(engine.use(avatarState,avatarId,'avatar:unlock:'+avatarBox.sourceId));
  assert.equal(avatar.state.nlContentC.mobileAvatarUnlocks['mobile-vng-item-'+avatarBox.avatarId],true);
  assert.equal(avatar.state.nlItemsV1.stacks[avatarId],1);
  const duplicate=engine.use(avatar.state,avatarId,'avatar:duplicate:'+avatarBox.sourceId);
  assert.equal(duplicate.ok,false);assert.equal(duplicate.code,'AVATAR_ALREADY_OWNED');
  assert.strictEqual(duplicate.state,avatar.state);
 }
});

test('event shop and inventory display simulated odds, costs and Avatar collection progress',()=>{
 const box=tables.rewardBoxes[0],id='mobile-vng-item-'+box.sourceId,state=baseState();
 const shop=ui.view(pack,engine,state,{mode:'shop',search:box.sourceId});
 assert.match(shop,/Mua · 10000 Bạc/);
 assert.match(shop,/tỉ lệ đồng đều SIMULATED/);
 const avatarBox=tables.avatarBoxes.find(x=>x.sourceId==='1137'),avatarItem='mobile-vng-item-'+avatarBox.sourceId;
 state.nlItemsV1.stacks[avatarItem]=1;
 state.nlContentC.mobileAvatarUnlocks={'mobile-vng-item-742':true};
 const bag=ui.view(pack,engine,state,{mode:'bag',search:avatarBox.sourceId});
 assert.match(bag,/Bộ sưu tập Avatar sự kiện: 1\/7/);
 assert.match(bag,/Mở khóa Avatar/);
 assert.match(bag,/disabled/);
});
