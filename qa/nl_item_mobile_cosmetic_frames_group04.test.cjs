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
const frameIds=['1074','1023','1099','1024','1073','1113','1187','1222','1138','1082','1198'];
const repeatId='1092';
const excluded=new Set([...frameIds,repeatId]);
const runtimeCatalogue={items:source.items.filter(row=>!excluded.has(String(row.id))&&String(row.id)!=='res_16')
  .slice(0,161).map(row=>({id:'qa-source:'+row.id,sourceId:String(row.id),
    sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}))};
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const runtime=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const frameSet=new Set([...frameIds,repeatId]);
const frameRows=runtime.genericFallbacks.filter(row=>frameSet.has(String(row.sourceId)));
const bySourceId=new Map(frameRows.map(row=>[String(row.sourceId),row]));
assert.equal(bySourceId.size,frameSet.size,'all selected frame boxes must enter the runtime catalogue');
const ngoc={id:'mobile-vng-resource-res_16',sourceId:'res_16',name:'Tranh Long Ngọc',category:'material',
  integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',provenance:{classification:'SOURCE_EXACT'},
  acquisitionRule:{kind:'MOBILE_DROP',classification:'SOURCE_EXACT'},effectRule:null};
const pack={items:[...frameRows,ngoc]};
const engine=engineModule.createModule(pack,groupRules);
const baseState=()=>({version:5,silver:100000,nlContentC:{mobileCommanderLevel:50},
  nlItemsV1:{stacks:{},receipts:{},serial:0}});

test('direct Wiki frame boxes unlock unique cosmetics in the existing Save-v5 collection',()=>{
  for(const sourceId of frameIds){
    const id='mobile-vng-item-'+sourceId,row=bySourceId.get(sourceId);
    const typed=parse(item(sourceId),source,3);
    assert.equal(typed.route,'cosmetic-frame-unlock');
    assert.equal(row.effectRule.classification,'SIMULATED_COSMETIC_FRAME_UNLOCK');
    assert.equal(row.effectRule.outputs[0].wallet,'avatar');
    const bought=engine.buySourceBundle(baseState(),id,`qa:frame-buy:${sourceId}`);
    assert.equal(bought.ok,true,bought.code);
    const opened=engine.use(bought.state,id,`qa:frame-open:${sourceId}`);
    assert.equal(opened.ok,true,opened.code);
    const avatarId=row.effectRule.outputs[0].avatarId;
    assert.equal(opened.state.nlContentC.mobileAvatarUnlocks[avatarId],true);
    assert.equal(opened.state.nlItemsV1.stacks[id],undefined);
    const duplicate=engine.use(opened.state,id,`qa:frame-open:${sourceId}`);
    assert.equal(duplicate.ok,true);
    assert.equal(duplicate.duplicate,true);
    const shop=ui.view(pack,engine,opened.state,{mode:'shop',search:sourceId});
    assert.match(shop,/Đã sở hữu phần thưởng/);
  }
});

test('Khung Bá Nghiệp grants 300 Wiki-named currency and repeats as currency after its frame unlock',()=>{
  const id='mobile-vng-item-'+repeatId,row=bySourceId.get(repeatId);
  const typed=parse(item(repeatId),source,3);
  assert.equal(typed.route,'cosmetic-frame-repeat-mobile-ngoc');
  assert.equal(typed.outputs[1].qty,300);
  assert.equal(typed.outputs[1].itemId,'mobile-vng-resource-res_16');
  assert.equal(row.effectRule.repeatWhenOwned,true);
  const firstBuy=engine.buySourceBundle(baseState(),id,'qa:frame-repeat:buy-1');
  assert.equal(firstBuy.ok,true,firstBuy.code);
  const firstOpen=engine.use(firstBuy.state,id,'qa:frame-repeat:open-1');
  assert.equal(firstOpen.ok,true,firstOpen.code);
  const avatarId=row.effectRule.outputs[0].avatarId;
  assert.equal(firstOpen.state.nlContentC.mobileAvatarUnlocks[avatarId],true);
  assert.equal(firstOpen.state.nlItemsV1.stacks['mobile-vng-resource-res_16'],300);
  const repeatShop=ui.view(pack,engine,firstOpen.state,{mode:'shop',search:repeatId});
  const repeatButton=repeatShop.match(new RegExp('<button[^>]*data-nli-item-id="'+id+'"[^>]*>[^<]*</button>'));
  assert.ok(repeatButton,'repeatable reward remains purchasable after owning its frame');
  assert.doesNotMatch(repeatButton[0],/\bdisabled\b/);
  const secondBuy=engine.buySourceBundle(firstOpen.state,id,'qa:frame-repeat:buy-2');
  assert.equal(secondBuy.ok,true,secondBuy.code);
  const secondOpen=engine.use(secondBuy.state,id,'qa:frame-repeat:open-2');
  assert.equal(secondOpen.ok,true,secondOpen.code);
  assert.equal(secondOpen.state.nlContentC.mobileAvatarUnlocks[avatarId],true);
  assert.equal(secondOpen.state.nlItemsV1.stacks['mobile-vng-resource-res_16'],600);
  const duplicate=engine.use(secondOpen.state,id,'qa:frame-repeat:open-2');
  assert.equal(duplicate.ok,true);
  assert.equal(duplicate.duplicate,true);
  const bag=ui.view(pack,engine,{...secondBuy.state,nlItemsV1:{...secondBuy.state.nlItemsV1,
    stacks:{[id]:1}},nlContentC:secondBuy.state.nlContentC});
  assert.match(bag,/mở lại chỉ nhận Tranh Long Ngọc/);
  assert.match(bag,/Bộ sưu tập ngoại hình/);
});
