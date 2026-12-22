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
const groups=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const start=integration.indexOf('// === WIKI-TYPED-ITEMS ==='),end=integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
assert.ok(start>=0&&end>start);
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(start,end)};return nlTypedWikiFallback;`)(collections,tables);
const tokenSource=source.items.find(x=>String(x.id)==='res_101');
const giftSource=source.items.find(x=>String(x.id)==='fam_9');
assert.ok(tokenSource&&giftSource?.gift);
const tokenRoute=parse(tokenSource,source,2);
assert.equal(tokenRoute?.route,'divorce-beauty');

const token={id:'mobile-vng-item-res_101',sourceId:'res_101',name:tokenSource.name,category:'consumable',integration:'PLAYABLE',
  sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:tokenSource.typeName,sourceDesc:tokenSource.desc,
  provenance:{classification:'SOURCE_EXACT'},sourceFallback:{classification:'SIMULATED_TYPED_WIKI_ADAPTER'},
  acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:10,shopCost:{silver:900}},
  effectRule:{kind:'DIVORCE_BEAUTY',classification:'SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET'}};
const giftId='mobile-vng-item-fam_9';
const gift={id:giftId,sourceId:'fam_9',name:giftSource.name,category:'material',integration:'PLAYABLE',
  sourceEdition:'CURRENT_VNG_MOBILE_WIKI',provenance:{classification:'SOURCE_EXACT'},
  acquisitionRule:{kind:'MOBILE_DROP',classification:'SOURCE_EXACT'},sourceGift:{effect:giftSource.gift.effect,
    needScore:giftSource.gift.needScore||0,famousType:giftSource.gift.famousType,classification:'SOURCE_EXACT_AMOUNT'}};
const engine=engineModule.createModule({items:[token,gift]},groups);
const hero='qa-beauty-owner',beauty='55';
function state(){return {version:5,silver:50000,roster:[hero],hero:{[hero]:{level:30}},nlCity:{levels:{nl_city_manor:1}},
  nlContentC:{mobileCommanderLevel:100,mobileBeautyAssigned:{[hero]:beauty},mobileBeautyLevels:{[beauty]:0},
    mobileBeautyExp:{[beauty]:0},mobileBeautyPendants:7},
  nlItemsV1:{serial:0,actionNonce:0,receipts:{},stacks:{[token.id]:1,[gift.id]:3}}};}

test('Wiki source identity and explicit 100% gift-refund clause bind the Dinh Phủ action',()=>{
  assert.equal(tokenRoute.effect,'SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET');
  assert.equal(tokenSource.name,'Đơn Ly Dị');
  assert.match(tokenSource.desc,/Dùng ở Dinh Phủ.*hoàn trả 100% quà/u);
});

test('item gifts, silver gifts, level materials and the divorce token settle atomically through Save v5',()=>{
  let current=state();
  const score=gift.sourceGift.needScore;
  const itemGift=engine.giveBeautyGift(current,gift.id,'qa:beauty:item-gift',beauty,2,score);
  assert.equal(itemGift.ok,true,itemGift.code);current=itemGift.state;
  const silverGift=engine.giveBeautyGiftForSilver(current,gift.id,'qa:beauty:silver-gift',beauty,1,score+gift.sourceGift.effect,2);
  assert.equal(silverGift.ok,true,silverGift.code);current=silverGift.state;
  const investedExp=gift.sourceGift.effect*3;
  current.nlContentC.mobileBeautyLevels[beauty]=1;
  current.nlContentC.mobileBeautyExp[beauty]=investedExp-gift.sourceGift.effect;
  const quote=engine.quoteBeautyDivorce(current,token.id,hero,beauty,gift.sourceGift.effect,5);
  assert.equal(quote.ok,true,quote.code);
  assert.deepEqual(quote.items,[{itemId:gift.id,quantity:2}]);
  assert.equal(quote.silverRefund,gift.sourceGift.effect*2);
  const divorce=engine.divorceBeauty(current,token.id,'qa:beauty:divorce',hero,beauty,gift.sourceGift.effect,5);
  assert.equal(divorce.ok,true,divorce.code);
  assert.equal(divorce.state.version,5);
  assert.equal(divorce.state.nlItemsV1.stacks[token.id],undefined);
  assert.equal(divorce.state.nlItemsV1.stacks[gift.id],3);
  assert.equal(divorce.state.silver,50000);
  assert.equal(divorce.state.nlContentC.mobileBeautyPendants,12);
  assert.equal(divorce.state.nlContentC.mobileBeautyAssigned[hero],undefined);
  assert.equal(divorce.state.nlContentC.mobileBeautyLevels[beauty],undefined);
  assert.equal(divorce.state.nlContentC.mobileBeautyExp[beauty],undefined);
  assert.equal(Object.keys(divorce.state.nlContentC.mobileBeautyGiftRefundedReceipts[beauty]).length,2);
  const duplicate=engine.divorceBeauty(divorce.state,token.id,'qa:beauty:divorce',hero,beauty,gift.sourceGift.effect,5);
  assert.equal(duplicate.ok,true);assert.equal(duplicate.duplicate,true);assert.equal(duplicate.state,divorce.state);
});

test('legacy unreceipted silver gifts get the same simulated refund; unverifiable amounts block safely',()=>{
  const old=state(),legacyExp=gift.sourceGift.effect*2;
  old.nlContentC.mobileBeautyExp[beauty]=legacyExp;
  const quote=engine.quoteBeautyDivorce(old,token.id,hero,beauty,0,0);
  assert.equal(quote.ok,true,quote.code);
  assert.equal(quote.silverRefund,legacyExp*2);
  assert.equal(quote.legacyExp,legacyExp);
  assert.equal(quote.legacySilverClassification,'SIMULATED_LEGACY_SILVER_GIFT_REFUND');
  old.nlContentC.mobileBeautyExp[beauty]=legacyExp+1;
  assert.equal(engine.quoteBeautyDivorce(old,token.id,hero,beauty,0,0).code,'BEAUTY_HISTORY_UNVERIFIABLE');
});

test('refunded gift receipts cannot refund again after a new relationship and new gift',()=>{
  let current=state();
  const first=engine.giveBeautyGift(current,gift.id,'qa:beauty:first-gift',beauty,1,gift.sourceGift.needScore);
  current=first.state;current.nlContentC.mobileBeautyExp[beauty]=0;current.nlContentC.mobileBeautyLevels[beauty]=1;
  const firstDivorce=engine.divorceBeauty(current,token.id,'qa:beauty:first-divorce',hero,beauty,gift.sourceGift.effect,0);
  assert.equal(firstDivorce.ok,true,firstDivorce.code);
  current=firstDivorce.state;current.nlItemsV1.stacks[token.id]=1;current.nlContentC.mobileBeautyAssigned[hero]=beauty;
  const secondGift=engine.giveBeautyGift(current,gift.id,'qa:beauty:second-gift',beauty,1,gift.sourceGift.needScore);
  current=secondGift.state;
  const secondDivorce=engine.divorceBeauty(current,token.id,'qa:beauty:second-divorce',hero,beauty,gift.sourceGift.effect,0);
  assert.equal(secondDivorce.ok,true,secondDivorce.code);
  assert.equal(secondDivorce.state.nlItemsV1.stacks[gift.id],3);
  assert.equal(Object.keys(secondDivorce.state.nlContentC.mobileBeautyGiftRefundedReceipts[beauty]).length,2);
});

test('missing assignment or divorce token cannot mutate inventory or Save v5',()=>{
  const before=state(),notAssigned=structuredClone(before);delete notAssigned.nlContentC.mobileBeautyAssigned[hero];
  assert.equal(engine.quoteBeautyDivorce(notAssigned,token.id,hero,beauty,0,0).code,'BEAUTY_NOT_ASSIGNED');
  const noToken=structuredClone(before);delete noToken.nlItemsV1.stacks[token.id];
  const result=engine.divorceBeauty(noToken,token.id,'qa:beauty:no-token',hero,beauty,0,0);
  assert.equal(result.ok,false);assert.equal(result.code,'NOT_ENOUGH_ITEMS');assert.equal(result.state,noToken);
  assert.equal(noToken.version,5);assert.equal(noToken.nlContentC.mobileBeautyAssigned[hero],beauty);
});

test('inventory view directs the source item to Dinh Phủ and exposes only its simulated merchant price',()=>{
  const pack={items:[token,gift]},bag=ui.view(pack,engine,state());
  assert.match(bag,/Dùng tại Dinh Phủ/);
  assert.doesNotMatch(bag,/data-nli-item-action="use" data-nli-item-id="mobile-vng-item-res_101"/);
  const shop=ui.view(pack,engine,state(),{mode:'shop'});
  assert.match(shop,/data-nli-item-action="buy-source-bundle" data-nli-item-id="mobile-vng-item-res_101"/);
  assert.match(shop,/Mua · 900 Bạc/);
});
