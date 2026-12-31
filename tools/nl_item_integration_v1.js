// === NL-ITEMS-V1 — canonical Group08 integration candidate ===
// This source is injected into the game's existing closure before BOOT.
// Sources: Group04 inventory engine/UI + catalogue/rules; project formulas SIMULATED.
// Do not mark release READY until Chromium/save/replay/exact-SHA gates pass.
const NL_ITEM_CATALOGUE = window.NLItemBalanceV1.apply(__NL_ITEMS_CATALOGUE__);
// Balance B2 changes only 667 project-origin item rules, not Wiki reference rows.
window.NLItemBalanceV1.economicAudit(NL_ITEM_CATALOGUE);
const NL_MOBILE_INVENTORY=NL_ITEM_CATALOGUE.mobileSource;
const NL_MOBILE_EVENT_COLLECTIONS=__NL_MOBILE_EVENT_COLLECTIONS__;
const NL_MOBILE_EVENT_REWARD_TABLES=__NL_MOBILE_EVENT_REWARD_TABLES__;
if(NL_MOBILE_INVENTORY?.sourceCounts?.equipment!==399||NL_MOBILE_INVENTORY?.sourceCounts?.items!==746||
   NL_MOBILE_INVENTORY.runtimeCounts?.activeSourceEquipment!==114||
   NL_MOBILE_INVENTORY.runtimeCounts?.activeSourceMaterials!==34||
   NL_MOBILE_INVENTORY.runtimeEquipment?.length!==114||NL_MOBILE_INVENTORY.runtimeMaterials?.length!==34)
  throw new Error('NL_MOBILE_INVENTORY_SOURCE_COVERAGE_MISMATCH');
// Keep the immutable normalized source routes separate from the offline merchant adapter.
function nlMobileFallbackEquipment(source){
 const exact=new Set(source.runtimeEquipment.map(x=>String(x.sourceId))),slots={1:'weapon',2:'armor',3:'horse',4:'book',5:'cloak',6:'shield',7:'artifact'};
 const labels={'Vật Công':'atk','Pháp Công':'catk','Mưu Công':'matk','Vật Phòng':'def','Pháp Phòng':'tdef','Mưu Phòng':'mdef','Lính':'hp','Bạo Kích':'crit','Phản Kích':'counter','Né Tránh':'dodge'};
 return source.equipment.filter(row=>!exact.has(String(row.id))).map(row=>{
  const stats=Object.fromEntries([...Object.values(labels),'int'].map(k=>[k,0]));
  for(const a of row.stats||[])if(labels[a.label])stats[labels[a.label]]=Math.max(0,Math.trunc(a.base||0));
  const quality=source.equipTiers[String(row.quality)]||{},sell=Math.max(1,Math.trunc(row.sell||0));
  // Original cost and currency code are preserved even when unresolved. No fake source price.
  const price=Math.max(sell+1,Math.ceil(sell*1.35),500*(1+Number(row.quality||0)));
  return {id:'mobile-vng-equipment-'+row.id,sourceId:String(row.id),name:row.name,category:'equipment',integration:'PLAYABLE',
   sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceGroup:row.qualityName||'',displayedLevel:row.level,requiredLevel:1,
   slot:slots[row.type],rarity:row.qualityName||'Thường',stats,sourceStats:row.stats,sourceQuality:row.quality,
   sourceType:row.type,sourceTypeName:row.typeName,sourceDesc:row.desc||'',sourceIcon:row.icon,
   sourceAcquisition:{cost:row.cost,costType:row.costType,costName:row.costName,usage:row.usage,upgradeFrom:row.upgradeFrom,upgradeTo:row.upgradeTo},
   mobileEnhancement:{classification:'SOURCE_EXACT',maxLevel:425,inc:row.cuongHoa.inc,coef:row.cuongHoa.coef,
    qualityCoef:quality.coef||1,tierName:quality.name||row.qualityName,statScale:.001,formulaId:'VNG_WIKI_BAC_CUONG_HOA_V1'},
   mobileRefinement:{classification:'SOURCE_EXACT_DATA_WITH_RUNTIME_EFFECTS_UNRESOLVED',slot:String(row.type),sourcePools:source.equipRefine[String(row.type)]},
   mobileSale:{classification:'SOURCE_EXACT_VALUE_WITH_SIMULATED_CURRENCY',amount:sell,currency:'silver',currencyClassification:'SIMULATED'},
   acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:Math.max(10,Math.min(440,Number(row.level)||10)),shopCost:{silver:price},shopMaterials:[]},
   enhancementRule:{kind:'MOBILE_WIKI_EXACT',maxLevel:425},
   fieldProvenance:{name:'SOURCE_EXACT',sourceStats:'SOURCE_EXACT',stats:'DERIVED_FROM_SOURCE',enhancementRule:'SOURCE_EXACT',acquisitionRule:'SIMULATED_FALLBACK'},
   provenance:{classification:'SOURCE_EXACT',sourceId:'mobile-wiki-equip-detail'}};
 });
}
const NL_MOBILE_FALLBACK_GEAR=nlMobileFallbackEquipment(NL_MOBILE_INVENTORY);
if(NL_MOBILE_FALLBACK_GEAR.length!==285)throw Error('MOBILE_FALLBACK_GEAR_COUNT_DRIFT');
const NL_MOBILE_GEAR_ALL=[...NL_MOBILE_INVENTORY.runtimeEquipment,...NL_MOBILE_FALLBACK_GEAR];
const nlMobileGearRaw=new Map(NL_MOBILE_INVENTORY.equipment.map(x=>[String(x.id),x]));
for(const row of NL_MOBILE_GEAR_ALL){
 const raw=nlMobileGearRaw.get(String(row.sourceId)),to=nlMobileGearRaw.get(String(raw?.upgradeTo?.id));
 if(raw&&to&&raw.type===to.type&&(to.level>raw.level||to.level===raw.level&&to.quality>raw.quality)){
  row.mobilePromotion={to:'mobile-vng-equipment-'+to.id,sourceName:to.name,kind:raw.upgradeKind||'upgrade',sourceRelation:'SOURCE_EXACT',costClassification:'SIMULATED'};
 }
}
NL_ITEM_CATALOGUE.equipment.push(...NL_MOBILE_GEAR_ALL);
NL_ITEM_CATALOGUE.items.push(...NL_MOBILE_INVENTORY.runtimeMaterials);
function nlMobileSourceBundles(source){
 const awakening=new Set(['Bánh Bao','Thịt','Rượu','Trân Châu','Ngọc Bôi','Kim Lô','Hổ Phách','Lam Bảo Thạch','Lang Nha Ngọc','Băng Tuyết Liên','Linh Chi Rừng','Hà Thủ Ô Trăm Năm','Thanh Liên','Bàn Đào','Nhân Sâm Quả','Quỳnh Tương','Chu Quả','Thiên Mai','Hoàng Trung Lý']);
 const bundles=[];
 // Additional fixed source rewards are connected to existing growth wallets.
 // Source quantities are exact; point and legacy material conversions, and merchant prices, are SIMULATED.
 const direct={
  'res_120':{output:{name:'Linh Lăng-Thanh',qty:1,wallet:'horse-points',factor:350000},price:350000,gate:300},
  'res_121':{output:{name:'Linh Lăng-Tinh',qty:1,wallet:'horse-points',factor:620000},price:620000,gate:350},
  'res_122':{output:{name:'Linh Lăng-Cống',qty:1,wallet:'horse-points',factor:930000},price:930000,gate:400},
  'res_119':{output:{name:'Thanh Trĩ Thảo',qty:1,wallet:'horse-points',factor:175000},price:175000,gate:250},
  'res_114':{output:{name:'Mệnh Hồn Luyện Ngọc',qty:1,wallet:'destiny-jade'},price:2500,gate:400},
  'res_123':{output:{name:'Điểm Khoa Kỹ',qty:1,wallet:'science'},price:500,gate:100},
  'res_95':{output:{name:'Hổ Phù',qty:1,wallet:'tiger-token'},price:500000,gate:210},
  'res_107':{output:{name:'Long Phượng Bội',qty:1,wallet:'beauty-pendant'},price:5000,gate:100},
  '539':{output:{name:'EXP chúa công',qty:100,maxQty:200,wallet:'commander-xp'},price:4000,gate:10},
  '540':{output:{name:'EXP chúa công',qty:500,maxQty:800,wallet:'commander-xp'},price:18000,gate:30},
  '541':{output:{name:'EXP chúa công',qty:1500,maxQty:2000,wallet:'commander-xp'},price:45000,gate:80},
  '607':{output:{name:'EXP chúa công',qty:3200,maxQty:4000,wallet:'commander-xp'},price:90000,gate:150},
  '1067':{output:{name:'Bạc',qty:1000000,wallet:'silver'},price:1100000,gate:100},
  '1063':{output:{name:'Lệnh Phái Vũ Khí ĐB',qty:4,wallet:'weapon-core'},price:2800},
  '1062':{output:{name:'Lệnh Phái Vũ Khí ĐB',qty:2,wallet:'weapon-core'},price:1400},
  '1061':{output:{name:'Lăng La',qty:2,wallet:'stack',itemId:'mobile-vng-item-fam_10'},price:4200},
  '1055':{output:{name:'Cỏ Khô',qty:1,wallet:'horse-points',factor:700000},price:700000,gate:250},
  '1059':{output:{name:'Chiến Tích',qty:50000,wallet:'seal-credit'},price:100000,gate:100},
  '1072':{output:{name:'Phôi Vạn Năng',qty:1,wallet:'blank'},price:1500,gate:100},
  'res_79':{output:{name:'Cỏ Khô',qty:1,wallet:'horse-points',factor:700000},price:700000,gate:250},
  'res_96':{output:{name:'Cỏ Khô Nhỏ',qty:1,wallet:'horse-points',factor:10000},price:10000,gate:250},
  '1109':{output:{name:'Thư Linh-Cao',qty:10,wallet:'book-exp',factor:1000},price:22000},
  '1149':{output:{name:'Lệnh Phái Vũ Khí ĐB',qty:6,wallet:'weapon-core',factor:1},price:4000},
  '1152':{output:{name:'Mệnh Hồn Luyện Ngọc',qty:1,wallet:'destiny-jade',factor:1},price:2500},
  '1227':{output:{name:'Thanh Trĩ Thảo',qty:175000,wallet:'horse-points',factor:1},price:175000,gate:250}
 };
 for(const row of source.items){
  const fixed=direct[String(row.id)]||(String(row.id).startsWith('res_')&&awakening.has(row.name)?{output:{name:row.name,qty:1,wallet:'awakening'},price:8,gate:10}:null);
  if(fixed){
   bundles.push({id:'mobile-vng-item-'+row.id,sourceId:String(row.id),name:row.name,category:'consumable',integration:'PLAYABLE',
    sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:row.typeName,sourceDesc:row.desc,sourceIcon:row.icon,provenance:{classification:'SOURCE_EXACT'},
    acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',shopCost:{silver:fixed.price},minCommander:fixed.gate||0},
    effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:[fixed.output],minCommander:fixed.gate||0,classification:'SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'}});
   continue;
  }
  const match=String(row.desc||'').match(/^Mở(?:.+?)? nhận:\s*(.+)$/u);if(!match)continue;
  let body=match[1].replace(/, có thể dùng để.+$/u,'').replace(/\.$/,'');
  const parts=body.split(/,\s*/),outputs=[];
  for(const part of parts){
   const entry=part.match(/^(.+?)\s+x(\d+)$/u);if(!entry)break;
   const name=entry[1],qty=Number(entry[2]),wallet=awakening.has(name)?'awakening':name==='Điểm Khoa Kỹ'?'science':name==='Huân Đỉnh'?'tripod':null;
   if(!wallet||!Number.isSafeInteger(qty)||qty<=0)break;outputs.push({name,qty,wallet});
  }
  if(outputs.length!==parts.length||!outputs.length)continue;
  const price=outputs.reduce((sum,x)=>sum+x.qty*(x.wallet==='awakening'?8:x.wallet==='science'?500:1000),0);
  bundles.push({id:'mobile-vng-item-'+row.id,sourceId:String(row.id),name:row.name,category:'consumable',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',
   sourceCategory:row.typeName,sourceDesc:row.desc,sourceIcon:row.icon,provenance:{classification:'SOURCE_EXACT'},
   acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',shopCost:{silver:price}},
   effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs,classification:'SOURCE_EXACT_QUANTITIES'}});
 }
 return bundles;
}
const NL_MOBILE_BUNDLES=nlMobileSourceBundles(NL_MOBILE_INVENTORY);
for(const row of NL_MOBILE_BUNDLES){
 const i=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===row.id);
 if(i>=0)NL_ITEM_CATALOGUE.items[i]=row;else NL_ITEM_CATALOGUE.items.push(row);
}
// Promote the six explicit source exchange links; only base ingredients are sold.
function nlMobileExchangeMaterials(source){
 const byId=new Map(source.items.map(x=>[String(x.id),x])),recipes=new Map(),ids=new Set(),outputs=new Set();
 for(const row of source.items)for(const link of row.usage?.exchangeFrom||[]){
  const from=String(link.from),to=String(row.id),need=Number(link.scale);
  if(!from.startsWith('mat_')||!to.startsWith('mat_')||!byId.has(from)||from===to||!Number.isSafeInteger(need)||need<2||recipes.has(from))continue;
  recipes.set(from,{output:'mobile-vng-item-'+to,needPieces:need,silverCost:0,outputQuantity:1,kind:'CRAFT_REAGENT',classification:'SOURCE_RATIO_WITH_SIMULATED_ZERO_FEE'});ids.add(from);ids.add(to);outputs.add(to);
 }
 return [...ids].map(id=>{const row=byId.get(id),base=!outputs.has(id);return {id:'mobile-vng-item-'+id,sourceId:id,name:row.name,category:'material',integration:'PLAYABLE',
  sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:row.typeName,sourceDesc:row.desc||'',sourceIcon:row.icon,provenance:{classification:'SOURCE_EXACT'},
  acquisitionRule:base?{kind:'SHOP',classification:'SIMULATED_FALLBACK',shopCost:{silver:1200},minCommander:100}:{kind:'MATERIAL_EXCHANGE',classification:'SOURCE_EXACT'},
  effectRule:recipes.get(id)||null};});
}
const NL_MOBILE_EXCHANGE=nlMobileExchangeMaterials(NL_MOBILE_INVENTORY);
if(NL_MOBILE_EXCHANGE.length!==9||NL_MOBILE_EXCHANGE.filter(x=>x.effectRule).length!==6)throw Error('MOBILE_MATERIAL_EXCHANGE_DRIFT');
for(const row of NL_MOBILE_EXCHANGE){
 const i=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===row.id);
 if(i>=0)NL_ITEM_CATALOGUE.items[i]=row;else NL_ITEM_CATALOGUE.items.push(row);
}
// Exact Thống Soái book identities; shop price is an explicit offline fallback
// because the public Wiki item rows publish no acquisition route or currency.
function nlMobileEliteMaterials(source){
 const wanted=new Map([['mat_63','Quỷ Cốc Thư'],['mat_73','Sách Dũng Khí'],['mat_74','Sách Ý Chí'],['mat_75','Sách Sức Bền'],['mat_76','Sách Võ Kỹ'],['mat_77','Sách Nhanh Nhẹn']]);
 const byId=new Map(source.items.map(x=>[String(x.id),x]));
 return [...wanted].map(([id,name])=>{
  const raw=byId.get(id);if(!raw||raw.name!==name)throw Error('MOBILE_ELITE_MATERIAL_SOURCE_DRIFT:'+id);
  return {id:'mobile-vng-item-'+id,sourceId:id,name:raw.name,category:'material',integration:'PLAYABLE',
   sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:raw.typeName,sourceDesc:raw.desc||'',sourceIcon:raw.icon,
   provenance:{classification:'SOURCE_EXACT'},sourceAcquisition:{classification:'UNRESOLVED_NO_PUBLIC_WIKI_ROUTE'},
   stackLimit:1000000,fieldProvenance:{stackLimit:'SIMULATED_CAPACITY_ADAPTER'},
   acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:1,shopCost:{silver:12}},effectRule:null};
 });
}
const NL_MOBILE_ELITE_MATERIALS=nlMobileEliteMaterials(NL_MOBILE_INVENTORY);
for(const row of NL_MOBILE_ELITE_MATERIALS){
 const i=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===row.id);
 if(i>=0)NL_ITEM_CATALOGUE.items[i]=row;else NL_ITEM_CATALOGUE.items.push(row);
}
// Ordinary Tri Kỷ gifts: exact XP/score gate; merchant price follows existing gift adapter.
const NL_MOBILE_GIFTS=NL_MOBILE_INVENTORY.items.filter(row=>[0,1].includes(row.gift?.famousType)&&Number.isSafeInteger(row.gift.effect)&&row.gift.effect>0).map(row=>({
 id:'mobile-vng-item-'+row.id,sourceId:String(row.id),name:row.name,category:'material',integration:'PLAYABLE',
 sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:row.typeName,sourceDesc:row.desc||'',sourceIcon:row.icon,
 provenance:{classification:'SOURCE_EXACT'},sourceGift:{effect:row.gift.effect,needScore:row.gift.needScore||0,famousType:row.gift.famousType,classification:row.gift.famousType===1?'SIMULATED_GENERIC_PREFERENCE_GIFT':'SOURCE_EXACT_AMOUNT'},
 acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',shopCost:{silver:row.gift.effect*2}},effectRule:null
}));
if(NL_MOBILE_GIFTS.length!==17)throw Error('MOBILE_GIFT_COUNT_DRIFT');
for(const row of NL_MOBILE_GIFTS){const idx=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===row.id);if(idx>=0)NL_ITEM_CATALOGUE.items[idx]=row;else NL_ITEM_CATALOGUE.items.push(row);}
// Explicit name + level matches only. Source states the reagent identity, not quantity.
function nlMobileCraftLinks(source){
 const gear=new Map(source.equipment.map(x=>[String(x.id),x])),eligible=new Set(),links=[];
 for(const row of source.equipment){const to=gear.get(String(row.upgradeTo?.id));if(to&&row.type===to.type&&(to.level>row.level||to.level===row.level&&to.quality>row.quality))eligible.add(String(to.id));}
 for(const row of source.items){
  const desc=String(row.desc||'');if(!/^Dùng (?:để )?ghép /u.test(desc))continue;
  for(const clause of desc.replace(/^Dùng (?:để )?ghép /u,'').replace(/\.$/,'').split(/\s+và\s+/u)){
   const match=clause.match(/^(.+?)\s+\(Trang bị Lv(\d+)\)$/iu);if(!match)continue;
   const candidates=source.equipment.filter(g=>g.name===match[1]&&g.level===Number(match[2])&&eligible.has(String(g.id)));
   if(candidates.length!==1)continue;
   links.push({sourceId:String(row.id),id:'mobile-vng-item-'+row.id,name:row.name,to:'mobile-vng-equipment-'+candidates[0].id,toName:candidates[0].name,level:candidates[0].level,quantity:1});
  }
 }
 return links;
}
const NL_MOBILE_CRAFT_LINKS=nlMobileCraftLinks(NL_MOBILE_INVENTORY);
const craftByDest=new Map(NL_MOBILE_CRAFT_LINKS.map(x=>[x.to,x]));
const craftMaterials=new Map(NL_MOBILE_CRAFT_LINKS.map(x=>[x.id,x]));
if(NL_MOBILE_CRAFT_LINKS.length!==82||craftByDest.size!==82||craftMaterials.size!==49)throw Error('MOBILE_CRAFT_SOURCE_DRIFT');
let nlCraftNewMaterialCount=0;
for(const [id,link] of craftMaterials){
 const index=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===id),prior=index>=0?NL_ITEM_CATALOGUE.items[index]:null,raw=NL_MOBILE_INVENTORY.items.find(x=>String(x.id)===link.sourceId);
 if(prior?.integration==='PLAYABLE'){prior.sourceCraftTargets=NL_MOBILE_CRAFT_LINKS.filter(x=>x.id===id).map(x=>x.toName);continue;}
 const row={id,sourceId:link.sourceId,name:link.name,category:'material',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:raw.typeName,sourceDesc:raw.desc,sourceIcon:raw.icon,provenance:{classification:'SOURCE_EXACT'},
 sourceCraftTargets:NL_MOBILE_CRAFT_LINKS.filter(x=>x.id===id).map(x=>x.toName),
 acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:Math.max(10,link.level-20),shopCost:{silver:Math.max(600,link.level*12)}},effectRule:null};
 if(index>=0)NL_ITEM_CATALOGUE.items[index]=row;else NL_ITEM_CATALOGUE.items.push(row);nlCraftNewMaterialCount++;
}
for(const gear of NL_MOBILE_GEAR_ALL){const link=craftByDest.get(gear.mobilePromotion?.to);if(link)gear.mobilePromotion.materials=[{id:link.id,name:link.name,quantity:link.quantity,classification:'SOURCE_IDENTITY_SIMULATED_QUANTITY'}];}
// Series-only descriptions: the source names the set and level, not individual gear.
 // Within each unique level band, add the common reagent to every valid promotion.
 // This is a SIMULATED group-to-member mapping; precise single-item links remain intact.
function nlMobileSeriesCraftLinks(source){
 const by=new Map(source.equipment.map(x=>[String(x.id),x])),eligible=new Set(),out=[];
 for(const g of source.equipment){const to=by.get(String(g.upgradeTo?.id));if(to&&g.type===to.type&&(to.level>g.level||to.level===g.level&&to.quality>g.quality))eligible.add(String(to.id));}
 const groups=source.items.filter(x=>/ghép (?:Trang Bị .+|Thao ThiếtTrang Bị) \(Trang bị Lv\d+\)/iu.test(x.desc||''));
 for(const r of groups){const level=Number(String(r.desc).match(/Lv(\d+)\)/i)?.[1]);const band=source.equipment.filter(g=>g.level===level&&eligible.has(String(g.id)));
  if(!band.length||groups.filter(x=>Number(String(x.desc).match(/Lv(\d+)\)/i)?.[1])===level).length!==1||band.length>7)continue;
  for(const g of band)out.push({id:'mobile-vng-item-'+r.id,sourceId:String(r.id),name:r.name,to:'mobile-vng-equipment-'+g.id,toName:g.name,level,quantity:1,classification:'SIMULATED_SERIES_MEMBERSHIP_AND_QUANTITY'});
 }
 return out;
}
const NL_MOBILE_SERIES_CRAFT=nlMobileSeriesCraftLinks(NL_MOBILE_INVENTORY);
const seriesMaterials=new Map(NL_MOBILE_SERIES_CRAFT.map(x=>[x.id,x])),seriesByDest=new Map(NL_MOBILE_SERIES_CRAFT.map(x=>[x.to,x]));
if(NL_MOBILE_SERIES_CRAFT.length!==89||seriesMaterials.size!==13||seriesByDest.size!==89)throw Error('MOBILE_SERIES_CRAFT_DRIFT');
let nlSeriesNewMaterialCount=0;
for(const [id,link] of seriesMaterials){
 const index=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===id),prior=index>=0?NL_ITEM_CATALOGUE.items[index]:null,raw=NL_MOBILE_INVENTORY.items.find(x=>String(x.id)===link.sourceId);
 const targets=NL_MOBILE_SERIES_CRAFT.filter(x=>x.id===id).map(x=>x.toName);
 if(prior?.integration==='PLAYABLE'){prior.sourceCraftTargets=targets;continue;}
 const row={id,sourceId:link.sourceId,name:link.name,category:'material',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:raw.typeName,sourceDesc:raw.desc,sourceIcon:raw.icon,provenance:{classification:'SOURCE_EXACT'},sourceCraftTargets:targets,
 acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:Math.max(10,link.level-20),shopCost:{silver:Math.max(1000,link.level*18)}},effectRule:null};
 if(index>=0)NL_ITEM_CATALOGUE.items[index]=row;else NL_ITEM_CATALOGUE.items.push(row);nlSeriesNewMaterialCount++;
}
for(const gear of NL_MOBILE_GEAR_ALL){const link=seriesByDest.get(gear.mobilePromotion?.to);if(link){const materials=gear.mobilePromotion.materials||[];if(!materials.some(m=>m.id===link.id))gear.mobilePromotion.materials=[...materials,{id:link.id,name:link.name,quantity:link.quantity,classification:link.classification}];}}
// Reset permits only recorded Mobile quality payments; other hero investments are preserved.
const NL_MOBILE_RESET_ITEMS=NL_MOBILE_INVENTORY.items.filter(row=>['842','1235'].includes(String(row.id))).map(row=>({
 id:'mobile-vng-item-'+row.id,sourceId:String(row.id),name:row.name,category:'material',integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:row.typeName,sourceDesc:row.desc,sourceIcon:row.icon,
 provenance:{classification:'SOURCE_EXACT'},sourceReset:String(row.id)==='1235'?'super':'normal',
 acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:100,shopCost:{silver:String(row.id)==='1235'?100000:30000}},effectRule:null
}));
if(NL_MOBILE_RESET_ITEMS.length!==2)throw Error('MOBILE_RESET_SOURCE_DRIFT');
for(const row of NL_MOBILE_RESET_ITEMS){const index=NL_ITEM_CATALOGUE.items.findIndex(x=>x.id===row.id);if(index>=0)NL_ITEM_CATALOGUE.items[index]=row;else NL_ITEM_CATALOGUE.items.push(row);}
function nlMobileWikiRecord(row){
 return {id:String(row.id),type:row.type,typeName:row.typeName,quality:row.quality,qualityName:row.qualityName,
  series:row.series,level:row.level,cost:row.cost,costType:row.costType,costName:row.costName,sell:row.sell,
  upgradeKind:row.upgradeKind,flag:row.flag,cuongHoa:row.cuongHoa,gift:row.gift,upgradeFrom:row.upgradeFrom,
  upgradeTo:row.upgradeTo,stats:row.stats,refundGold:row.refundGold,refundTiers:row.refundTiers,
  usage:row.usage,desc:row.desc||''};
}
// === WIKI-TYPED-ITEMS ===
function nlTypedWikiFallback(row,source,tier){
 const fold=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
 const name=fold(row.name),desc=fold(row.desc),both=name+' '+desc,group=row.typeName;
 const output=(wallet,qty,extra={})=>({name:row.name,qty,wallet,...extra});
 const resource={
  'bac':'silver','vang':'gold','lua':'grain','quan luong':'grain','chien cong':'merit','quan cong':'merit','hon tuong':'hero-soul','chien tich':'seal-credit','quan lenh':'orders','thuong lenh':'orders','linh':'reserve','ho phu':'tiger-token','diem khoa ky':'science','huan dinh':'tripod','long phuong boi':'beauty-pendant','exp chua cong':'commander-xp','menh hon luyen ngoc':'destiny-jade','da toi luyen':'tempering-stone','phoi van nang':'blank','manh binh thu ngau nhien':'book-fragment','manh phoi van nang ngau nhien':'blank','lenh phai vu khi db':'weapon-core'
 };
 const exactAwakeningNames=new Set(['banh bao','thit','ruou','tran chau','ngoc boi','kim lo','ho phach','lam bao thach','lang nha ngoc','bang tuyet lien','linh chi rung','ha thu o tram nam','thanh lien','ban dao','nhan sam qua','quynh tuong','chu qua','thien mai','hoang trung ly']);

 // Parse complete named loot tables, preserving actual stack identities and all options.
 // Missing quantities and lottery probabilities are explicitly simulated, never source claims.
 const id=String(row.id),keys={'1233':'res_125'};
 if(id==='635'&&name==='heo vang may man'&&/128\s*[-–]\s*188\s*vang/.test(desc)&&/nhieu bac/.test(desc))
  return {route:'lucky-gold-pig',outputs:[
   {name:'Vàng',qty:128,maxQty:188,wallet:'gold'},
   {name:'Bạc',qty:1000,wallet:'silver'}
  ],classification:'SOURCE_EXACT_GOLD_RANGE_SIMULATED_SILVER'};
 if(id==='mat_83'&&/8 gio/.test(desc)&&/tinh nhue/.test(desc))
  return {route:'elite-speedup',outputs:[{name:'Tăng tốc Tinh Nhuệ 8 giờ',qty:1,wallet:'elite-speedup'}],classification:'SIMULATED_TYPED_WIKI_ADAPTER',shopCostSilver:4800};
 const gearBoxes={'411':5,'412':6,'413':7,'309':5,'310':6,'311':7,'436':5,'437':6,'438':7};
 if(Object.hasOwn(gearBoxes,id)&&/xac suat[^.]{0,60}trang bi (do|tim|cam)/.test(desc)){
   const quality=gearBoxes[id];
   return {route:'source-gear-lottery',outputs:[{name:'Trang bị '+({5:'đỏ',6:'tím',7:'cam'})[quality],qty:1,wallet:'equipment-lottery',quality,chance:.25,consolationSilver:100}],classification:'SIMULATED_TYPED_WIKI_ADAPTER',shopCostSilver:Math.max(1200,quality*400)};
 }
 const all=Array.isArray(source?.items)?source.items:[];
 if(id==='res_101'&&group==='Tài Nguyên'&&/Dùng ở Dinh Phủ có thể khiến Đường Ai Nấy Đi hoàn trả 100% quà/u.test(String(row.desc||'')))
  return {route:'divorce-beauty',effect:'SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET'};
 const collection=NL_MOBILE_EVENT_COLLECTIONS.collections.find(c=>c.members.some(x=>String(x.sourceId)===id));
 if(collection){
  return {route:'source-event-collection-'+collection.id,eventCollection:{
   id:collection.id,name:collection.name,sourceActivity:collection.sourceActivity,
   members:collection.members.map(x=>'mobile-vng-item-'+x.sourceId),outputs:collection.outputs.map(x=>({...x})),
   shopCostSilverEach:collection.shopCostSilverEach,sourceItemIdentity:'SOURCE_EXACT',
   acquisitionClassification:NL_MOBILE_EVENT_COLLECTIONS.acquisitionClassification,
   rewardClassification:NL_MOBILE_EVENT_COLLECTIONS.rewardClassification
  }};
 }
 const rewardBox=NL_MOBILE_EVENT_REWARD_TABLES.rewardBoxes.find(x=>String(x.sourceId)===id);
 if(rewardBox){
  const outputs=[{name:rewardBox.avatarName,qty:1,wallet:'avatar',avatarId:'mobile-vng-item-'+rewardBox.avatarId,
   mapping:'SIMULATED_AVATAR_COLLECTION'}];
  outputs.push(...NL_MOBILE_EVENT_REWARD_TABLES.sharedRewards.map(x=>({...x})));
  outputs.push(...(rewardBox.set==='anniversary9'?NL_MOBILE_EVENT_REWARD_TABLES.anniversary9Rewards:NL_MOBILE_EVENT_REWARD_TABLES.zodiacRewards)
   .map(x=>({...x})));
  return {route:'event-reward-table-'+rewardBox.set,outputs,random:true,
   minCommander:NL_MOBILE_EVENT_REWARD_TABLES.minimumCommander,
   shopCostSilver:NL_MOBILE_EVENT_REWARD_TABLES.shopCostSilver,
   drawClassification:NL_MOBILE_EVENT_REWARD_TABLES.drawClassification,
   acquisitionClassification:NL_MOBILE_EVENT_REWARD_TABLES.merchantClassification,
   classification:'SIMULATED_EVENT_REWARD_TABLE'};
 }
 const avatarBox=NL_MOBILE_EVENT_REWARD_TABLES.avatarBoxes.find(x=>String(x.sourceId)===id);
 if(avatarBox)return {route:'event-avatar-unlock',avatarUnlock:{id:'mobile-vng-item-'+avatarBox.avatarId,
  name:avatarBox.name,classification:'SIMULATED_COSMETIC_COLLECTION'},
  outputs:[{name:avatarBox.name,qty:1,wallet:'avatar',avatarId:'mobile-vng-item-'+avatarBox.avatarId,
   mapping:'SIMULATED_AVATAR_COLLECTION'}],random:false,minCommander:0,
  classification:'SIMULATED_AVATAR_UNLOCK'};
 const exchangeSpecs={
  mat_53:{name:'ngoa long chuong',cues:['chien tich','danh pham','sach ky nang','quan cong'],minCommander:10,optionBasis:'SOURCE_EXACT_CATEGORIES',outputs:[
   {name:'Chiến Tích',qty:100,wallet:'seal-credit'},
   {name:'Danh Phẩm',qty:10,wallet:'prestige'},
   {name:'Sách Kỹ Năng',qty:1,wallet:'book-fragment'},
   {name:'Quân Công',qty:100,wallet:'merit'}
  ]},
  mat_62:{name:'bach khu lenh',cues:['dung doi tai nguyen hiem'],minCommander:80,optionBasis:'SIMULATED_ACTIVITY_RESOURCE_POOL',outputs:[
   {name:'Hổ Phù',qty:1,wallet:'tiger-token'},
   {name:'Mệnh Hồn Luyện Ngọc',qty:1,wallet:'destiny-jade'},
   {name:'Tranh Long Ngọc',qty:10,wallet:'mobile-ngoc',itemId:'mobile-vng-resource-res_16'},
   {name:'Chiến Tích',qty:250,wallet:'seal-credit'}
  ]},
  res_126:{name:'long van kim thu',cues:['mo kho bau ngoa long','doi cac loai tai nguyen quy'],minCommander:50,optionBasis:'SIMULATED_ACTIVITY_RESOURCE_POOL',outputs:[
   {name:'Ngọc Chiến Hồn',qty:1,wallet:'stack',itemId:'mobile-vng-item-res_100'},
   {name:'Tranh Long Ngọc',qty:50,wallet:'mobile-ngoc',itemId:'mobile-vng-resource-res_16'},
   {name:'Chiến Tích',qty:1000,wallet:'seal-credit'},
   {name:'Mệnh Hồn Luyện Ngọc',qty:2,wallet:'destiny-jade'}
  ]}
 };
 const exchange=exchangeSpecs[id];
 if(exchange&&name===exchange.name&&exchange.cues.every(cue=>desc.includes(cue)))
  return {route:'source-choice-exchange',minCommander:exchange.minCommander,optionBasis:exchange.optionBasis,
   classification:'SIMULATED_MOBILE_RESOURCE_EXCHANGE',outputs:exchange.outputs.map(x=>({...x}))};
 const levelGift=name.match(/^qua cap (\d+)$/);
 if(levelGift){
  const rank=Number(levelGift[1]),chain=all.filter(x=>/^qua cap \d+$/.test(fold(x.name)));
  const prev=chain.find(x=>fold(x.name)==='qua cap '+(rank-1)),next=chain.find(x=>fold(x.name)==='qua cap '+(rank+1));
  const gate=rank===1?10:Number(fold(prev?.desc).match(/thanh chinh lv(\d+) mo/)?.[1]);
  const prefix=String(row.desc||'').match(/^Gồm:\s*Quà Cấp\s+\d+\s*\([^)]*\)\s*,?\s*/i);
  if(!prefix||!Number.isSafeInteger(gate)||gate<10)return null;
  const rewards=[],substitutions=[];
  if(next)rewards.push({name:next.name,qty:1,wallet:'stack',itemId:'mobile-vng-item-'+next.id});
  else substitutions.push('Không có hồ sơ Quà Cấp '+(rank+1)+'; kết thúc chuỗi ở cấp '+rank);
  const aliases={'tranh long ngoc':'res_16'};
  const awakening=new Set(['banh bao','thit','ruou','tran chau','ngoc boi','kim lo']);
  const gear=new Set(['vuong kiem','no yen khai','bao nguyet','tu dan lenh','bach ly','bat nha khai','giac ky lan','don giap thu']);
  for(const part of String(row.desc).slice(prefix[0].length).replace(/[.]$/,'').split(/,\s*/)){
   const m=part.match(/^(.+?)\s+x(\d+)$/i);if(!m)return null;
   const label=m[1].trim(),key=fold(label),qty=Number(m[2]);
   if(!Number.isSafeInteger(qty)||qty<1)return null;
   if(resource[key]){rewards.push({name:label,qty,wallet:resource[key]});continue;}
   if(awakening.has(key)){rewards.push({name:label,qty,wallet:'awakening'});continue;}
   const targets=all.filter(x=>fold(x.name)===key),target=aliases[key]?all.find(x=>String(x.id)===aliases[key]):targets.length===1?targets[0]:targets.find(x=>String(x.id).startsWith('res_'));
   if(target){rewards.push({name:label,qty,wallet:'stack',itemId:'mobile-vng-item-'+target.id});if(aliases[key])substitutions.push(label+' → '+target.name);continue;}
   if(/^(cong|phong|binh) van lv\d+$/.test(key)){rewards.push({name:label,qty,wallet:'tempering-stone',factor:Number(key.match(/\d+$/)[0])});substitutions.push(label+' → đá tôi luyện (SIMULATED)');continue;}
   if(gear.has(key)){rewards.push({name:label,qty,wallet:'blank'});substitutions.push(label+' → phôi (SIMULATED)');continue;}
   return null;
  }
  return {route:'level-gift-chain',outputs:rewards,minCommander:gate,levelGift:rank,substitutions};
 }
 // Fixed-value and random-one gold festival rewards: explicit source amounts,
 // seeded equal odds only where Wiki does not disclose the distribution.
 const goldIds=new Set(['713','740','769','850','808','1142','1202','811','1141','1103','853','1044','1201','1241','1237','1243','1239']);
 if(goldIds.has(id)){
  const amounts=[...desc.matchAll(/(\d+)\s+vang\b/g)].map(m=>Number(m[1]));
  if(!amounts.length&&['1241','1237','1243','1239'].includes(id))amounts.push(888);
  if(amounts.length&&amounts.every(n=>Number.isSafeInteger(n)&&n>0))return {route:'festival-gold',outputs:amounts.map(qty=>({name:'Vàng',qty,wallet:'gold'})),random:amounts.length>1};
 }
 const direct={'1070':'562','1069':null,'1194':null};
 if(direct[id]){
  const target=all.find(x=>String(x.id)===direct[id]);
  if(target)return {route:'named-loot-all',outputs:[{name:target.name,qty:1,wallet:'stack',itemId:'mobile-vng-item-'+target.id}]};
 }
 if(id==='1060')return {route:'resource-reserve',outputs:[{name:'Lính',qty:600,wallet:'reserve'}]};
 if(['694','1089','res_125','856','560','561','562'].includes(id))return {route:id==='856'?'elite-reset-token':['560','561','562'].includes(id)?'hero-reset-token':'locked-chest-key',material:true,outputs:[]};
 if(id==='1233'){
  const stack=(id,qty)=>({name:id,qty,wallet:'stack',itemId:'mobile-vng-item-'+id});
  return {route:'named-loot-random',random:true,requiredKey:'mobile-vng-item-res_125',outputs:[
   stack('res_126',1),stack('res_16',100),{name:'Đá Tôi Luyện',qty:10,wallet:'tempering-stone'},
   stack('fam_5',3),stack('fam_10',10),stack('fam_6',3),stack('fam_9',3),
   {name:'Lính',qty:1000,wallet:'reserve'},{name:'Chiến Tích',qty:10000,wallet:'seal-credit'},stack('res_36',150)
  ]};
 }
 const rawDesc=String(row.desc||'');
 const repeatableFrame=id==='1092'&&rawDesc.match(/^Mở nhận\s+(Khung Bá Nghiệp Khởi Hành)\s+và\s+300 Tranh Long Ngọc,\s*mở nhiều lần chỉ có thể chọn Tranh Long Ngọc\.?$/iu);
 if(repeatableFrame){
  const frame=repeatableFrame[1].trim(),avatarId='mobile-cosmetic-'+fold(frame).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,110);
  return {route:'cosmetic-frame-repeat-mobile-ngoc',repeatWhenOwned:true,skipOwnedAvatars:true,minCommander:0,
   outputs:[{name:frame,qty:1,wallet:'avatar',avatarId,mapping:'SIMULATED_COSMETIC_FRAME_COLLECTION'},
    {name:'Tranh Long Ngọc',qty:300,wallet:'mobile-ngoc',itemId:'mobile-vng-resource-res_16'}],
   classification:'SIMULATED_COSMETIC_FRAME_REPEAT_CURRENCY'};
 }
 const frameUnlock=group==='Rương'&&rawDesc.match(/^Mở\s+nhận\s*:?\s*(Khung(?:\s+(?:Avatar|Ảnh))?\s+.+?)\.?$/iu);
 if(frameUnlock){
  const frame=frameUnlock[1].trim(),avatarId='mobile-cosmetic-'+fold(frame).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,110);
  return {route:'cosmetic-frame-unlock',minCommander:0,quantityClassification:'SIMULATED_DEFAULT_ONE',
   outputs:[{name:frame,qty:1,wallet:'avatar',avatarId,mapping:'SIMULATED_COSMETIC_FRAME_COLLECTION'}],
   classification:'SIMULATED_COSMETIC_FRAME_UNLOCK'};
 }
 const namedSkinCrate=['753','754','755','756'].includes(id)&&group==='Rương'&&/^Mở\s+chọn\s+nhận\s+1\s+ngoại\s+hình\s+binh\s+chủng\.?$/iu.test(String(row.desc||''));
 const troopSkinUnlock=group==='Rương'&&(rawDesc.match(/^Mở\s+chọn\s+1\s+tướng\s+nhận\s+\[Ngoại hình binh chủng\]\s*(.+?)(?:,|\.)/iu)||
  (namedSkinCrate?['',String(row.name||'').replace(/^Ngoại hình binh chủng\s*/iu,'').trim()]:null));
 if(troopSkinUnlock){
  const skin=troopSkinUnlock[1].trim(),avatarId='mobile-cosmetic-troop-'+fold(skin).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,96);
  return {route:'troop-skin-unlock',uniqueAvatarOutputs:true,minCommander:0,
   outputs:[{name:'Ngoại hình binh chủng '+skin,qty:1,wallet:'avatar',avatarId,mapping:'SIMULATED_TROOP_SKIN_COLLECTION'}],
   classification:'SIMULATED_TROOP_SKIN_COLLECTION'};
 }
 const mineralChoice=rawDesc.match(/^Quà Đá thần bí,\s*dùng được chọn 1 loại đá:\s*(.+?)\.?$/iu);
 if(group==='Rương'&&mineralChoice){
  const choices=mineralChoice[1].split(/,\s*/u).map(label=>label.trim()).filter(Boolean);
  const outputs=choices.map(label=>{
   const matches=all.filter(x=>fold(x.name)===fold(label)&&x.typeName==='Vật Liệu');
   return matches.length===1?{name:matches[0].name,qty:1,wallet:'stack',itemId:'mobile-vng-item-'+matches[0].id}:null;
  });
  if(choices.length===4&&outputs.every(Boolean))return {route:'source-choice-material',sourceChoiceKind:'MATERIAL_SELECTION',
   optionBasis:'SOURCE_EXACT_MATERIAL_NAMES',quantityClassification:'SIMULATED_DEFAULT_ONE',
   classification:'SIMULATED_SOURCE_CHOICE_MATERIAL',outputs};
 }
 // The Wiki identifies three treasure refinement materials, but does not
 // publish the output list or odds for the artifact-forging gift and boxes.
 // Preserve their stated 1/10 quantity and route the undisclosed pool through
 // existing source material stacks, explicitly marked as simulated.
 const artifactMaterialIds=['763','764','765'];
 const artifactMaterials=artifactMaterialIds.map(materialId=>{
  const matches=all.filter(x=>String(x.id)===materialId&&x.typeName==='Vật Liệu'&&fold(x.desc).includes('bao vat'));
  return matches.length===1?matches[0]:null;
 });
 if(artifactMaterials.every(Boolean)){
  const minCommander=Math.max(0,...artifactMaterials.map(x=>Number(x.level)||0));
  const outputsFor=qty=>artifactMaterials.map(target=>({name:target.name,qty,wallet:'stack',itemId:'mobile-vng-item-'+target.id}));
  if(id==='1133'&&group==='Vật Liệu'&&/^Dùng tự chọn nguyên liệu đúc báu vật x1\.?$/iu.test(rawDesc))
   return {route:'artifact-forge-material-selection',sourceChoiceKind:'SIMULATED_ARTIFACT_MATERIAL_SELECTION',
    optionBasis:'SIMULATED_ARTIFACT_MATERIAL_POOL',quantityClassification:'SOURCE_EXACT_ONE',minCommander,
    shopCostSilver:2500,classification:'SIMULATED_ARTIFACT_FORGE_MATERIAL_SELECTION',outputs:outputsFor(1)};
  if(['1132','1134'].includes(id)&&group==='Rương'){
   const randomMaterial=rawDesc.match(/^Mở nhận nguyên liệu đúc báu vật ngẫu nhiên x(\d+)\.?$/iu);
   const qty=Number(randomMaterial?.[1]);
   if(randomMaterial&&qty===(id==='1132'?1:10))return {route:'artifact-forge-random-material',outputs:outputsFor(qty),random:true,
    minCommander,shopCostSilver:1200*qty,quantityClassification:'SOURCE_EXACT',
    classification:'SIMULATED_ARTIFACT_FORGE_RANDOM_MATERIAL'};
  }
 }
 const exactCampaignXp=group==='Rương'&&rawDesc.match(/^Mở nhận ngay\s+([\d.,]+)\s+Kinh Nghiệm Chinh Chiến\.?$/iu);
 if(exactCampaignXp){
  const qty=Number(exactCampaignXp[1].replace(/[.,]/g,''));
  if(Number.isSafeInteger(qty)&&qty>0&&qty<=1000000)return {route:'source-campaign-xp-chest',outputs:[{name:'Kinh Nghiệm Chinh Chiến',qty,wallet:'commander-xp',maxQty:qty}],classification:'SOURCE_EXACT_QUANTITIES'};
 }
 const exactContents=rawDesc.match(/^Chứa\s+(.+?)\.?$/iu);
 if(exactContents){
  const parts=exactContents[1].split(/,\s*/),outputs=[];
  for(const part of parts){
   const match=part.match(/^(.+?)\s*[x×]\s*([\d.,]+)$/iu),name=match?.[1]?.trim(),qty=Number(match?.[2]?.replace(/[.,]/g,''));
   if(!name||!exactAwakeningNames.has(fold(name))||!Number.isSafeInteger(qty)||qty<1||qty>100000000){outputs.length=0;break;}
   outputs.push({name,qty,wallet:'awakening'});
  }
  if(outputs.length===parts.length&&outputs.length>0)return {route:'source-contained-awakening-materials',outputs,classification:'SOURCE_EXACT_QUANTITIES'};
 }
 const horse=desc.match(/tang\s+(\d+)\s*(k)?\s*diem truong thanh/);
 if(group==='Tài Nguyên'&&horse&&/chien ma/.test(desc)){
  const qty=Number(horse[1])*(horse[2]?1000:1),gate=Number(desc.match(/thanh chinh lv(\d+)/)?.[1])||0;
  return {route:'horse-growth-source-quantity',outputs:[output('horse-points',qty)],minCommander:gate};
 }
 const lootStart=rawDesc.match(/(?:^|[,;]\s*|\s)(?:mở|dùng|sử dụng)(?=\s)[\s\S]*?(?:nhận(?:\s+được)?|được\s+nhận|thu\s+được)(?=\s|[:：])\s*[:：]?\s*/iu);
 if(lootStart){
  let text=rawDesc.slice(lootStart.index+lootStart[0].length).trim().replace(/[.。]$/,'');
  text=text.replace(/^(?:(?:ngẫu nhiên|ngay)\s*)?(?:(?:một|1)\s+(?:trong(?:\s+(?:số|các|những))?|loại|món)(?:\s+(?:các\s+)?(?:món|đạo cụ))?(?:\s+sau)?\s*[:：]?\s*)/iu,'');
  const rows=Array.isArray(source?.items)?source.items:[];
  const parts=text.split(/,\s+(?=[^\d])|\s+hoặc\s+/iu).map(x=>x.trim()).filter(Boolean),loot=[],simulatedAdapters=[];
  const random=/ngau nhien|co hoi|mot trong|xac suat|mot mon|hoac/.test(desc);
  const awakeningNames=new Set(['bánh bao','thịt','rượu','trân châu','ngọc bôi','kim lô','hổ phách','lam bảo thạch','lang nha ngọc','băng tuyết liên','linh chi rừng','hà thủ ô trăm năm','thanh liên','bàn đào','nhân sâm quả','quỳnh tương','chu quả','thiên mai','hoàng trung lý'].map(fold));
  for(const part of parts){
   const entry=part.replace(/^\[|\]$/g,'').trim();
   let match=entry.match(/^(.+?)\s*[x×*]\s*(\d+(?:[.,]\d{3})*)\s*(Vạn|Triệu|Nghìn|Ngàn|K)?$/iu),label,qty;
   if(match){label=match[1].trim();const unit=fold(match[3]);qty=Number(match[2].replace(/[.,]/g,''))*({'van':10000,'trieu':1000000,'nghin':1000,'ngan':1000,'k':1000}[unit]||1);}
   else{
    match=entry.match(/^(\d+)\s+(.+?)(?:\s+ngẫu nhiên)?$/iu);
    if(match){qty=Number(match[1]);label=match[2].trim();}
    else{label=entry.replace(/\s+ngẫu nhiên$/iu,'').trim();qty=1;}
   }
   const k=fold(label);
   if(!Number.isSafeInteger(qty)||qty<1||qty>100000000){loot.length=0;break;}
   if(awakeningNames.has(k)){loot.push({name:label,qty,wallet:'awakening'});continue;}
   const cosmeticName=label.replace(/^quà\s+(?=(?:avatar|hình)(?:\s|$))/iu,'').trim();
   if(/^(?:avatar|hình)(?:\s|$)/iu.test(cosmeticName)){
    const cosmeticKey='mobile-cosmetic-'+fold(cosmeticName).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,110);
    loot.push({name:cosmeticName,qty:1,wallet:'avatar',avatarId:cosmeticKey,mapping:'SIMULATED_COSMETIC_COLLECTION'});
    if(id==='588')simulatedAdapters.push({name:cosmeticName,mapping:'SIMULATED_COSMETIC_COLLECTION'});
    continue;
   }
   if(k==='tranh long ngoc'){loot.push({name:label,qty,wallet:'mobile-ngoc',itemId:'mobile-vng-resource-res_16'});continue;}
   if(id==='588'&&k==='dan thu thiet quyen'){
    loot.push({name:label,qty,wallet:'book-exp',mapping:'SIMULATED_BOOK_EXP_WALLET'});
    simulatedAdapters.push({name:label,mapping:'SIMULATED_BOOK_EXP_WALLET'});continue;
   }
   if(id==='585'&&k==='ruong thien am thien cam'){
    const target=rows.find(r=>String(r.id)==='746'&&r.name==='Rương Thiên Âm Cầm');
    if(!target){loot.length=0;break;}
    loot.push({name:label,qty,wallet:'stack',itemId:'mobile-vng-item-'+target.id,mapping:'SIMULATED_SOURCE_NAME_ALIAS'});
    simulatedAdapters.push({name:label,target:target.name,itemId:String(target.id),mapping:'SIMULATED_SOURCE_NAME_ALIAS'});continue;
   }
   const wallet=resource[k];
   if(wallet&&wallet!=='commander-xp'){loot.push({name:label,qty,wallet});continue;}
   if(wallet==='commander-xp'&&qty<=1000000){loot.push({name:label,qty,wallet,maxQty:qty});continue;}
   const matches=rows.filter(r=>fold(r.name)===k&&String(r.id)!==id);
   const canonical=matches.filter(r=>String(r.id).startsWith('res_'));
   const target=matches.length===1?matches[0]:canonical.length===1?canonical[0]:null;
   if(!target){loot.length=0;break;}
   loot.push({name:target.name,qty,wallet:'stack',itemId:'mobile-vng-item-'+target.id});
  }
  if(loot.length===parts.length&&loot.length>0&&loot.length<=64){
   return {route:random?'named-loot-random':'named-loot-all',outputs:loot,random,requiredKey:keys[id]?'mobile-vng-item-'+keys[id]:null,
    ...(simulatedAdapters.length?{classification:'SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER',substitutions:simulatedAdapters,uniqueAvatarOutputs:id==='588'}: {classification:'SOURCE_EXACT_QUANTITIES'})};
  }
 }

 if(group==='Ấn Thạch'){
  const m=name.match(/ngoc (bao|ne|phan)\s*lv\s*(\d+)/);
  if(m)return {route:'gem-'+m[1],outputs:[output('hero-gem',Number(m[2]),{gem:m[1]})]};
 }
 if(group==='Tài Nguyên'&&name==='kim qua mat lenh')
  return {route:'weekly-task-skip',taskOptions:['battle','upgrade','train','recruit','patrol'],classification:'SIMULATED_WEEKLY_TASK_SKIP'};
 if(group==='Tài Nguyên'&&desc.includes('dung co the tang cap chinh chien')){
  // Wiki states this item raises campaign level but omits the XP amount.
  // Grant a stable simulated 100×fallback-tier amount through the existing commander progression wallet.
  const qty=100*tier;
  return {route:'campaign-level-xp',outputs:[output('commander-xp',qty,{maxQty:qty})],classification:'SIMULATED_CAMPAIGN_XP_AMOUNT'};
 }
 if(group==='Bí Tịch'){
  const match=String(row.desc||'').match(/kỹ năng ([^,.]+?)(?:\.|,|$)/iu);
  if(match)return {route:'child-manual',outputs:[output('child-manual',1,{skill:match[1].trim(),faction:row.id==='611'?'wei':row.id==='608'?'shu-wu':null})]};
 }
 if(group==='Tài Nguyên'&&resource[name]){
  const wallet=resource[name],qty=wallet==='silver'?100:wallet==='grain'?100:wallet==='merit'?10:wallet==='reserve'?50:wallet==='commander-xp'?100:wallet==='seal-credit'?100:1;
  return {route:'resource-'+wallet,outputs:[output(wallet,qty,wallet==='commander-xp'?{maxQty:qty}:{})]};
 }
 // Direct exact quantities only when the source names the recipient wallet.
 // For random loot, draw one known option using receipt-seeded RNG; unknown odds are simulated.
 const options=[];
 for(const [key,wallet] of Object.entries(resource)){
  const pattern=new RegExp('(?:^|[^a-z0-9])'+key+'\\s*(?:x|×|\\*)\\s*([\\d.,]+)\\s*(van|trieu|nghin|ngan)?','g');
  for(const m of desc.matchAll(pattern)){
   const base=Number(m[1].replace(/[.,]/g,'')),factor=m[2]==='van'?10000:m[2]==='trieu'?1000000:m[2]?1000:1,qty=base*factor;
   if(!Number.isSafeInteger(qty)||qty<=0||qty>100000000)continue;
   if(wallet==='commander-xp'&&qty>1000000)continue;
   options.push(output(wallet,qty,wallet==='commander-xp'?{maxQty:qty}:{}));
  }
 }
 if(options.length&&options.length===([...(desc.matchAll(/(?:x|×)\s*\d+/g))].length)&&/mo|nhan|ruong|tui/.test(both)&&!keys[id]){
  const random=/ngau nhien|co hoi|mot trong|xac suat|mot mon/.test(desc);
  return {route:random?'known-loot-option':'known-loot-bundle',outputs:options.slice(0,10),random};
 }
 // Materials with no exact recipe retain their source category, but produce a useful,
 // themed progression resource rather than universally recycling into mineral.
 const rules=[
  [/binh thu|thu linh|sach|bi tich|kinh nghiem.*thu/, 'book-exp',80*tier],
  [/chien ma|ngua|co kho|ma truong|linh lang|thanh tri thao/, 'horse-points',500*tier],
  [/menh cach|menh hon|luyen ngoc/, 'destiny-jade',1],
  [/vu khi|chuyen dung|phoi|v.v.k|vo khi/, 'blank',1],
  [/tinh nhue|ho bao|vo ve|cam quan/, 'merit',10*tier],
  [/giac ngo|tuong hon|hon tuong|chieu mo|tuong khi/, 'hero-soul',2*tier],
  [/quan an|an tran|chien tich|an hon|an thach/, 'seal-credit',100*tier],
  [/khoa ky|khoa hoc|nghien cuu/, 'science',tier],
  [/tri ky|danh pham|long phuong boi/, 'beauty-pendant',1],
  [/quan luong|luong thao|luong thuc/, 'grain',160*tier],
  [/chien cong|thuong lenh|quan cong/, 'merit',10*tier],
  [/linh luc|binh luc|quan linh|chieu binh/, 'reserve',30*tier],
  [/exp chua cong|kinh nghiem chua cong/, 'commander-xp',100*tier],
  [/tinh luyen|toi luyen|cuong hoa|trang bi|ghep/, 'tempering-stone',1]
 ];
 for(const [re,wallet,qty] of rules)if(re.test(both))return {route:'themed-'+wallet,outputs:[output(wallet,qty,wallet==='commander-xp'?{maxQty:qty}:{})]};
 if(/thiện\s+cảm/iu.test(String(row.name||'')+' '+String(row.desc||'')))
  return {route:'themed-beauty-pendant',outputs:[output('beauty-pendant',1)]};

 // D01: only previously unclassified source rows. Use the same receipt-backed
 // bundle engine; all unreported quantities/odds below are project simulations.
 const foodIds=new Set(['402','400','397','403','404','360','398','427','429','357','356','359','358','399','431','430','432','426','428','405','407','406']);
 if(foodIds.has(id)&&group==='Rương')
  return {route:'festival-provisions',outputs:[output('grain',150*tier),output('reserve',25*tier)],classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 const seafoodIds=new Set(['313','317','315','316','314']);
 if(seafoodIds.has(id)&&group==='Rương'){
  const pool=['mat_44','mat_45','mat_46','mat_47','mat_48','mat_49'].map(k=>all.find(r=>String(r.id)===k));
  if(pool.every(Boolean))return {route:'pirate-seafood-loot',outputs:pool.map(r=>({name:r.name,qty:tier,wallet:'stack',itemId:'mobile-vng-item-'+r.id})),random:true,classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 }
 if(['354','355'].includes(id)&&group==='Rương'){
  const quality=id==='354'?6:7;
  return {route:'pirate-equipment-loot',outputs:[{name:'Trang bị '+(quality===6?'tím':'cam'),qty:1,wallet:'equipment-lottery',quality,chance:.35,consolationSilver:200*tier}],shopCostSilver:quality*1000,classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 }
 if(id==='563'&&group==='Rương')
  return {route:'battle-spoils',outputs:[output('merit',20*tier),output('reserve',30*tier),output('book-exp',50*tier)],random:true,classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 if(id==='698'&&group==='Túi Phúc')
  return {route:'rare-resource-gift',outputs:[output('destiny-jade',1),output('tiger-token',1),output('seal-credit',250*tier)],random:true,classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 if(id==='1086'&&all.some(r=>String(r.id)==='1082')&&all.some(r=>String(r.id)==='562'))
  return {route:'achievement-named-rewards',outputs:[{name:'Khung Tiềm Long Chiến',qty:1,wallet:'stack',itemId:'mobile-vng-item-1082'},{name:'Hạ Chức Lệnh-Cao',qty:1,wallet:'stack',itemId:'mobile-vng-item-562'}],classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 // Cosmetic collection is persisted now; artwork and equipment/rendering remain ART HOLD.
 const citySkins={'813':'Thành Kỷ Niệm SN 10 Tuổi','1219':'An Định Nhất Phương','1218':'Trấn Thủ Một Vùng','738':'Thành Cửu Ngũ Chí Tôn','890':'Bốn Phương Đến Mừng','1078':'Lâu Đài Kỷ Niệm Sinh Nhật','1114':'Lâu Đài Kỷ Niệm SN 13 Tuổi','1188':'Thành Kỷ Niệm SN 14 Tuổi','1223':'Thành Kỷ Niệm Sinh Nhật','1100':'Long Phượng Trình Tường','1052':'Năm Mão Cát Tường','1091':'Niết Bàn Trùng Sinh','771':'Thành Kim Ngưu Tứ Quý','1200':'Mã Đáo Công Thành','1135':'Linh Xà Hiến Thụy'};
 if(group==='Rương'&&Object.hasOwn(citySkins,id)){
  const label=citySkins[id],repeated=id==='1091';
  return {route:'city-skin-collection',outputs:[{name:label,qty:1,wallet:'avatar',avatarId:'mobile-cosmetic-city-'+id,mapping:'SIMULATED_CITY_SKIN_COLLECTION'},...(repeated?[{name:'Tranh Long Ngọc',qty:100,wallet:'mobile-ngoc',itemId:'mobile-vng-resource-res_16'}]:[])],uniqueAvatarOutputs:repeated,classification:'SIMULATED_TYPED_WIKI_ADAPTER'};
 }

 // D01 remaining item families. Explicit IDs prevent unrelated rows changing.
 // Unreported effects, exchange values and odds are project simulations.
 const bundle=(route,outputs,extra={})=>({route,outputs,classification:'SIMULATED_TYPED_WIKI_ADAPTER',...extra});
 const stack=(sourceId,qty=1)=>({name:all.find(r=>String(r.id)===sourceId)?.name||sourceId,qty,wallet:'stack',itemId:'mobile-vng-item-'+sourceId});
 const unlock=(key,label)=>({name:label,qty:1,wallet:'avatar',avatarId:key,mapping:'SIMULATED_COLLECTION'});
 if(['423','424','425'].includes(id))return bundle('winter-gift',[output('grain',250*tier),output('reserve',50*tier)]);
 if(id==='456')return {route:'mystery-gift',legacyBundle:true};
 if(id==='1247')return bundle('late-level-gift',[{name:'Bạc',qty:2200000,wallet:'silver'},stack('fam_10',70),output('tempering-stone',90)],{minCommander:420,shopCostSilver:2500000});
 if(id==='592')return bundle('elite-vip-reward',[stack('mat_63',6666),output('tempering-stone',69)],{minCommander:100,shopCostSilver:150000});
 const flagFamilies={bh:'Bạch Hổ',ct:'Chu Tước',hv:'Huyền Vũ',tl:'Thanh Long',kl:'Kỳ Lân'};
 const flagRoles={infantry:'Bộ Binh',spear:'Thương Binh',cavalry:'Kỵ Binh',archer:'Cung Binh',strategist:'Văn Quan'};
 const flagSpecs={
  '637':['bh','cloth'],'639':['ct','cloth'],'786':['hv','cloth'],'882':['tl','cloth'],
  '638':['bh','bulk'],'640':['ct','bulk'],'787':['hv','bulk'],'883':['tl','bulk'],
  '1018':['bh','all'],'1019':['ct','all'],'1020':['hv','all'],'1021':['tl','all'],'1184':['kl','all'],
  '666':['bh','one'],'702':['ct','one'],'789':['hv','one'],'887':['tl','one'],
  '1014':['bh','one'],'1015':['ct','one'],'1016':['hv','one'],'1017':['tl','one'],'1183':['kl','one']
 };
 if(Object.hasOwn(flagSpecs,id)){
  const [f,mode]=flagSpecs[id],flags=Object.entries(flagRoles).map(([role,label])=>unlock('mobile-war-flag-'+f+'-'+role,flagFamilies[f]+' '+label+' Chiến Kỳ'));
  if(mode==='all')return bundle('war-flag-set',flags,{uniqueAvatarOutputs:true,shopCostSilver:15000});
  if(mode==='bulk')return bundle('war-flag-bulk',[...flags,stack('res_65',11)],{uniqueAvatarOutputs:true,shopCostSilver:20000});
  if(mode==='cloth')return bundle('war-flag-or-cloth',[...flags,stack('res_65',1)],{random:true,shopCostSilver:1800});
  return bundle('war-flag-random',flags,{random:true,shopCostSilver:3500});
 }
 if(['1240','1236','1242','1238'].includes(id))return bundle('festival-rare-pool',[output('silver',100000),output('seal-credit',20000),output('merit',2500),output('tempering-stone',10)],{random:true,shopCostSilver:120000});
 if(id==='1245')return bundle('kingdom-reward',[stack('res_100'),output('tempering-stone',20)],{random:true,shopCostSilver:5000});
 if(id==='1194')return bundle('tower-artifact-forge',[output('blank',1),output('tempering-stone',10)],{minCommander:100,shopCostSilver:8000});
 if(id==='696')return bundle('troop-skin-collection',[unlock('mobile-cosmetic-troop-dung-ma-thuong','Dung Ma Thương')]);
 if(id==='855')return bundle('city-skin-collection',[unlock('mobile-cosmetic-city-855','Hổ Hổ Sinh Uy')]);
 if(id==='1216')return bundle('hero-skin-collection',[unlock('mobile-cosmetic-hero-1216','Lợi Kiếm Viên Thiệu')]);
 // Named vouchers preserve the missing variant identity; not direct recruitment.
 const heroVouchers={
 '751':['Trương Tinh Thái','Tào Tiết','Bộ Luyện Sư'],
 '812':['Phi Tướng Lữ Bố','Khuynh Thành Điêu Thuyền'],
 '840':['Phi Tướng Lữ Bố'],'1037':['Anh Kiệt Lữ Bố'],
 '1081':['Dũng Tướng Trương Hợp','Long Đảm Triệu Vân','Hùng Hổ Chu Thái'],
 '843':['Xả Thân Điển Vi','Ấu Lân Khương Duy','Bạch Y Lữ Mông'],
 '1189':['Thần Mưu Quách Gia','Kỳ Môn Gia Cát','Vương Tá Chu Du'],
 '841':['Khuynh Thành Điêu Thuyền'],
 '790':['Lương Tướng Trương Hợp','Cô Đảm Triệu Vân','Hổ Thần Chu Thái']
 };
 if(Object.hasOwn(heroVouchers,id)){
  const names=heroVouchers[id],options=names.map(label=>unlock('mobile-hero-voucher-'+fold(label).replace(/[^a-z0-9]+/g,'-'),'Tín vật '+label));
  if(options.length>1)return {route:'source-choice-exchange',sourceChoiceKind:'SIMULATED_HERO_VARIANT_VOUCHER',optionBasis:'SOURCE_IDENTITY_RECRUIT_VOUCHER',classification:'SIMULATED_MOBILE_RESOURCE_EXCHANGE',minCommander:20,outputs:[...options,{name:'Đổi Tướng Hồn',qty:100,wallet:'hero-soul'}]};
  return bundle('hero-variant-voucher',[...options,output('hero-soul',100)],{uniqueAvatarOutputs:true,minCommander:20,shopCostSilver:8000});
 }
 if(id==='823')return bundle('legacy-test-collectible',[unlock('mobile-archive-item-823','Kỷ vật Tào Hồng (Test)')]);
 if(id==='mat_16')return {route:'wood-salvage',legacyRecycle:true};
 const materialFamilies=[
  ['ship-blueprint-exchange',['mat_1','mat_2','mat_3','mat_4','mat_5','mat_6','mat_7','mat_8','mat_9'],'science',5],
  ['marine-provisions',['mat_44','mat_45','mat_46','mat_47','mat_48','mat_49'],'grain',180],
  ['wood-and-textile-exchange',['mat_10','mat_15','mat_17','mat_18','mat_19'],'blank',1],
  ['metal-and-mineral-exchange',['mat_11','mat_12','mat_13','mat_20','mat_21','mat_22','mat_23','mat_24','mat_25','mat_26','mat_27','mat_28','mat_29','mat_30','mat_31','mat_32','mat_33','mat_34','mat_35','mat_36','mat_37','mat_38','mat_42','mat_43','mat_51','mat_52','mat_54','mat_96','mat_98','mat_99'],'tempering-stone',1],
  ['late-dungeon-forge',['mat_101','mat_102','mat_103','mat_104','mat_105','mat_106'],'destiny-jade',1],
  ['legacy-event-material',['mat_60'],'merit',30],
  ['legacy-hero-token-exchange',['mat_61'],'hero-soul',100]
 ];
 for(const [route,ids,wallet,qty] of materialFamilies)if(ids.includes(id))return bundle(route,[output(wallet,qty)]);
 const resourceFamilies=[
  ['seal-resource',['res_29','res_30','res_31','res_18','res_19','res_20','res_21'],'seal-credit',100],
  ['hero-development-resource',['res_54','res_11','res_60','res_63'],'hero-soul',5],
  ['commander-resource',['res_43','res_66'],'commander-xp',100],
  ['activity-credit-exchange',['res_77','res_118','res_51','res_117','res_90','res_49','res_85','res_35','res_74','res_13'],'merit',50],
  ['city-prestige-resource',['res_5','res_4'],'prestige',10],
  ['currency-exchange',['res_58','res_47','res_9'],'silver',150],
  ['training-resource',['res_44','res_45'],'book-exp',50],
  ['supply-resource',['res_78'],'grain',200]
 ];
 if(id==='res_102')return bundle('elite-book-alias',[stack('mat_63')]);
 for(const [route,ids,wallet,qty] of resourceFamilies)if(ids.includes(id))return bundle(route,[output(wallet,qty,wallet==='commander-xp'?{maxQty:qty}:{})]);
 return null;
}
// === END WIKI-TYPED-ITEMS ===

function nlExposeMobileWikiCatalogue(source){
 const bySourceId=new Map(NL_ITEM_CATALOGUE.items.filter(x=>x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&x.sourceId!=null)
  .map(x=>[String(x.sourceId),x]));
 const added=[],genericFallbacks=[];
 const awakening=new Set(['Bánh Bao','Thịt','Rượu','Trân Châu','Ngọc Bôi','Kim Lô','Hổ Phách','Lam Bảo Thạch','Lang Nha Ngọc','Băng Tuyết Liên','Linh Chi Rừng','Hà Thủ Ô Trăm Năm','Thanh Liên','Bàn Đào','Nhân Sâm Quả','Quỳnh Tương','Chu Quả','Thiên Mai','Hoàng Trung Lý']);
 const materialGroups=new Set(['Vật Liệu','Ấn Thạch']);
 function genericFallback(row,record){
  const sourceId=String(row.id),id='mobile-vng-item-'+sourceId;
  let hash=2166136261;for(const ch of sourceId)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
  const tier=1+hash%5,price=400+tier*350;
  const common={id,sourceId,name:row.name,category:materialGroups.has(row.typeName)?'material':'consumable',
   integration:'PLAYABLE',sourceEdition:'CURRENT_VNG_MOBILE_WIKI',sourceCategory:row.typeName,
   sourceDesc:row.desc||'',sourceIcon:row.icon,sourceReference:record,
   provenance:{classification:'SOURCE_EXACT',sourceId:'mobile-wiki-item-identity'},
   sourceFallback:{classification:'SIMULATED_GENERIC_FALLBACK',reason:'Wiki chưa công bố đường mua hoặc công thức sử dụng cho ID này; thêm lối dùng chung mô phỏng cho bản offline. Tên và mô tả vẫn giữ nguyên dữ liệu Wiki.'},
   fieldProvenance:{name:'SOURCE_EXACT',sourceDescription:'SOURCE_EXACT',sourceCategory:'SOURCE_EXACT',effectRule:'SIMULATED_GENERIC_FALLBACK',acquisitionRule:'SIMULATED_GENERIC_FALLBACK'},
   acquisitionRule:{kind:'SHOP',classification:'SIMULATED_FALLBACK',minCommander:0,shopCost:{silver:price}}};
  const typed=nlTypedWikiFallback(row,source,tier);
  if(typed?.route==='source-choice-material'||typed?.route==='artifact-forge-material-selection')return {...common,category:'consumable',sourceTypedRoute:typed.route,
   acquisitionRule:{...common.acquisitionRule,minCommander:typed.minCommander||Math.max(10,Number(row.level)||10),shopCost:typed.shopCostSilver?{silver:typed.shopCostSilver}:common.acquisitionRule.shopCost},
   sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
    reason:typed.route==='artifact-forge-material-selection'?'Wiki xác nhận chọn 1 nguyên liệu đúc báu vật; ba đá tinh luyện bảo vật có trong danh mục Wiki được dùng làm pool mô phỏng, giá mua SIMULATED.':'Wiki nêu chính xác bốn loại đá có thể chọn; lượng nhận một viên và giá mua là SIMULATED.'},
   fieldProvenance:{...common.fieldProvenance,effectRule:typed.route==='artifact-forge-material-selection'?'SOURCE_EXACT_ONE_SIMULATED_ARTIFACT_MATERIAL_POOL':'SOURCE_EXACT_MATERIAL_CHOICES_WITH_SIMULATED_QUANTITY',acquisitionRule:'SIMULATED_MOBILE_MERCHANT'},
   effectRule:{kind:'SOURCE_CHOICE_EXCHANGE',sourceChoiceKind:typed.sourceChoiceKind,optionBasis:typed.optionBasis,
    quantityClassification:typed.quantityClassification,minCommander:typed.minCommander||0,outputs:typed.outputs,classification:typed.classification}};
  if(typed?.eventCollection){
   const event=typed.eventCollection;
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    acquisitionRule:{...common.acquisitionRule,minCommander:10,shopCost:{silver:event.shopCostSilverEach}},
    sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
     reason:'Tên và hoạt động bộ sưu tập khớp dữ liệu Wiki; giá mua và phần thưởng quy đổi được mô phỏng.'},
    fieldProvenance:{...common.fieldProvenance,effectRule:'SIMULATED_EVENT_REWARD',acquisitionRule:'SIMULATED_EVENT_MERCHANT'},
    effectRule:{kind:'SOURCE_EVENT_COLLECTION',collectionId:event.id,collectionName:event.name,sourceActivity:event.sourceActivity,
     members:event.members,outputs:event.outputs,sourceItemIdentity:'SOURCE_EXACT',
     acquisitionClassification:event.acquisitionClassification,rewardClassification:event.rewardClassification,
     classification:'SIMULATED_EVENT_REWARD'}};
  }
  if(typed?.avatarUnlock){
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    acquisitionRule:{kind:'MOBILE_DROP',classification:'SIMULATED_FALLBACK',minCommander:0},
    sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
     reason:'Vật phẩm nhận từ phần thưởng sự kiện; mở khóa Avatar được lưu vào bộ sưu tập Save v5.'},
    fieldProvenance:{...common.fieldProvenance,effectRule:'SIMULATED_AVATAR_COLLECTION',acquisitionRule:'SIMULATED_EVENT_DROP'},
    effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:typed.outputs,randomOne:false,minCommander:0,
     classification:typed.classification}};
  }
  if(typed?.route==='cosmetic-frame-unlock'||typed?.route==='cosmetic-frame-repeat-mobile-ngoc'){
   const repeat=typed.route==='cosmetic-frame-repeat-mobile-ngoc';
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    acquisitionRule:{...common.acquisitionRule,minCommander:typed.minCommander||0,
     ...(typed.shopCostSilver?{shopCost:{silver:typed.shopCostSilver}}:{})},
    sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
     reason:repeat?'Wiki xác nhận Khung Bá Nghiệp Khởi Hành và 300 Tranh Long Ngọc; mở lại chỉ nhận Tranh Long Ngọc. Bộ sưu tập khung là SIMULATED.':'Wiki xác nhận nhận khung ngoại hình; lưu khung vào bộ sưu tập Save v5 là SIMULATED.'},
    fieldProvenance:{...common.fieldProvenance,effectRule:typed.classification,
     acquisitionRule:'SIMULATED_COSMETIC_MERCHANT'},
    effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:typed.outputs,randomOne:false,
     skipOwnedAvatars:!!typed.skipOwnedAvatars,repeatWhenOwned:!!typed.repeatWhenOwned,
     minCommander:typed.minCommander||0,classification:typed.classification}};
  }
  if(typed?.route==='weekly-task-skip'){
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
     reason:'Wiki xác nhận Kim Qua Mật Lệnh hoàn tất nhanh nhiệm vụ Chinh Chiến tuần; danh sách nhiệm vụ và phần thưởng của game offline được mô phỏng.'},
    fieldProvenance:{...common.fieldProvenance,effectRule:'SIMULATED_WEEKLY_TASK_SKIP',acquisitionRule:'SIMULATED_WEEKLY_TASK_MERCHANT'},
    effectRule:{kind:'COMPLETE_WEEKLY_TASK',taskOptions:typed.taskOptions,classification:'SIMULATED_WEEKLY_TASK_SKIP'}};
  }
  if(typed?.route==='divorce-beauty')return {...common,category:'consumable',sourceTypedRoute:typed.route,
   acquisitionRule:{...common.acquisitionRule,minCommander:10},
   sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
    reason:'Wiki xác nhận Đơn Ly Dị tại Dinh Phủ hoàn lại quà; giá mua, hoàn EXP/Long Phượng Bội và đặt lại Tri Kỷ là phần mô phỏng.'},
   fieldProvenance:{...common.fieldProvenance,effectRule:'SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET',acquisitionRule:'SIMULATED_MOBILE_MERCHANT'},
   effectRule:{kind:'DIVORCE_BEAUTY',classification:'SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET'}};
  if(typed?.route==='source-choice-exchange'){
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    acquisitionRule:{...common.acquisitionRule,minCommander:typed.minCommander||0},
    sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
     reason:typed.optionBasis==='SOURCE_EXACT_CATEGORIES'?'Wiki nêu các loại tài nguyên có thể đổi; lượng nhận và giá vào cửa được mô phỏng.':typed.optionBasis==='SIMULATED_ARTIFACT_MATERIAL_POOL'?'Wiki xác nhận chọn 1 nguyên liệu đúc báu vật; pool vật liệu và giá mua được mô phỏng.':'Wiki nêu hoạt động đổi tài nguyên hiếm nhưng không liệt kê đầu ra; pool, lượng nhận và giá vào cửa được mô phỏng.'},
    fieldProvenance:{...common.fieldProvenance,effectRule:typed.classification,acquisitionRule:'SIMULATED_EXCHANGE_ACCESS'},
    effectRule:{kind:'SOURCE_CHOICE_EXCHANGE',sourceChoiceKind:typed.sourceChoiceKind,outputs:typed.outputs,minCommander:typed.minCommander||0,
     optionBasis:typed.optionBasis||'SIMULATED_ACTIVITY_RESOURCE_POOL',quantityClassification:typed.quantityClassification,classification:typed.classification}};
  }
  if(typed?.legacyBundle||typed?.legacyRecycle)common.sourceTypedRoute=typed.route;
  if(typed?.material)return {...common,category:'material',sourceTypedRoute:typed.route,sourceFallback:{...common.sourceFallback,classification:'SIMULATED_TYPED_WIKI_ADAPTER'},effectRule:null};
  if(typed&&!typed.legacyBundle&&!typed.legacyRecycle){
   // Source identity and UI search remain unchanged; use existing bundle transaction.
   const silver=Math.max(0,...typed.outputs.filter(x=>x.wallet==='silver').map(x=>x.maxQty||x.qty));
   const gold=Math.max(0,...typed.outputs.filter(x=>x.wallet==='gold').map(x=>x.maxQty||x.qty));
   const cost=Number.isSafeInteger(typed.shopCostSilver)&&typed.shopCostSilver>0?typed.shopCostSilver:Math.max(price,silver+100,gold*200);
   return {...common,category:'consumable',sourceTypedRoute:typed.route,
    acquisitionRule:{...common.acquisitionRule,minCommander:typed.minCommander||0,shopCost:{silver:cost}},
   sourceFallback:{...common.sourceFallback,route:typed.route,classification:'SIMULATED_TYPED_WIKI_ADAPTER',
    ...(typed.route==='troop-skin-unlock'?{reason:'Wiki nêu ngoại hình binh chủng qua nội dung hoặc tên vật phẩm; nối vật phẩm vào khóa bộ sưu tập Save v5 là SIMULATED, chưa gắn ngoại hình vào mô hình quân chủng.'}:typed.route==='artifact-forge-random-material'?{reason:'Wiki xác nhận hộp nhận ngẫu nhiên x'+typed.outputs[0].qty+' nguyên liệu đúc báu vật; pool 3 Đá Tinh Luyện có tác dụng với bảo vật, tỷ lệ đồng đều và giá mua SIMULATED.'}:typed.route==='lucky-gold-pig'?{reason:'Wiki xác nhận nhận ngẫu nhiên 128–188 Vàng; lượng Bạc và xác suất theo từng mức được mô phỏng.'}:typed.substitutions?.some(x=>x.mapping==='SIMULATED_SOURCE_NAME_ALIAS')?{reason:'Số lượng phần thưởng theo Wiki; tên Rương Thiên Âm Thiền Cầm được ánh xạ tới ID nguồn gần nhất Rương Thiên Âm Cầm 746 (SIMULATED).'}:typed.classification==='SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'?{reason:'Tên và số lượng phần thưởng theo Wiki; ánh xạ Đan Thư Thiết Quyền vào EXP sách và tên khung vào bộ sưu tập là SIMULATED.'}:{})},
   fieldProvenance:{...common.fieldProvenance,...(typed.route==='troop-skin-unlock'?{effectRule:'SIMULATED_TROOP_SKIN_COLLECTION'}:typed.route==='artifact-forge-random-material'?{effectRule:'SOURCE_EXACT_QUANTITY_SIMULATED_ARTIFACT_MATERIAL_POOL'}:typed.route==='lucky-gold-pig'?{effectRule:'SOURCE_EXACT_GOLD_RANGE_WITH_SIMULATED_SILVER'}:typed.classification==='SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'?{effectRule:'SOURCE_EXACT_QUANTITIES_WITH_SIMULATED_WALLET_ADAPTER'}:{})},
    effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs:typed.outputs,randomOne:!!typed.random,skipOwnedAvatars:!!typed.uniqueAvatarOutputs,minCommander:typed.minCommander||0,requiredKey:typed.requiredKey||null,levelGift:typed.levelGift||null,substitutions:typed.substitutions||[],classification:typed.classification||'SIMULATED_TYPED_WIKI_ADAPTER'}};
  }
  if(materialGroups.has(row.typeName))return {...common,effectRule:{kind:'CRAFT_REAGENT',needPieces:3+(tier>=4?1:0),silverCost:150+tier*75,
   output:'mdt-tinh-khoang',outputQuantity:1,classification:'SIMULATED_GENERIC_RECYCLING'}};
  let outputs;
  if(row.typeName==='Tài Nguyên'&&awakening.has(row.name))outputs=[{name:row.name,qty:1,wallet:'awakening'}];
  else {
   outputs=[{name:'Bạc',qty:100+tier*60,wallet:'silver'}];
   if(['Rương','Túi Phúc','Túi Tầm Bảo'].includes(row.typeName))outputs.push({name:'Lương',qty:120+tier*70,wallet:'grain'});
  }
  return {...common,effectRule:{kind:'OPEN_SOURCE_BUNDLE',outputs,minCommander:0,requiredKey:sourceId==='1233'?'mobile-vng-item-res_125':null,classification:'SIMULATED_GENERIC_BUNDLE'}};
 }
 for(const row of source.items){
  const sourceId=String(row.id),existing=bySourceId.get(sourceId),record=nlMobileWikiRecord(row);
  if(existing){existing.sourceReference=record;continue;}
  const fallback=genericFallback(row,record);
  NL_ITEM_CATALOGUE.items.push(fallback);bySourceId.set(sourceId,fallback);added.push(fallback);genericFallbacks.push(fallback);
 }
 // Resolve references after all 746 source rows exist. Preserve canonical IDs of
 // preexisting specialized rows; give bulk stacks the capacity required by source rewards.
 for(const row of genericFallbacks)for(const out of row.effectRule?.outputs||[]){
  if(out.wallet!=='stack')continue;
  const target=bySourceId.get(String(out.itemId).replace(/^mobile-vng-item-/,''));
  if(target){out.itemId=target.id;if(out.qty>999)target.stackLimit=Math.max(target.stackLimit||0,1000000);}
 }
 if(bySourceId.size!==746||source.items.length!==746)throw Error('MOBILE_WIKI_ITEM_RUNTIME_CATALOGUE_DRIFT');
 if(genericFallbacks.length!==585||genericFallbacks.some(x=>x.integration!=='PLAYABLE'||(!['locked-chest-key','elite-reset-token','hero-reset-token'].includes(x.sourceTypedRoute)&&x.effectRule?.classification!=='SIMULATED_GENERIC_FALLBACK'&&x.effectRule?.classification!=='SIMULATED_GENERIC_BUNDLE'&&x.effectRule?.classification!=='SIMULATED_GENERIC_RECYCLING'&&x.effectRule?.classification!=='SIMULATED_TYPED_WIKI_ADAPTER'&&x.effectRule?.classification!=='SIMULATED_EVENT_REWARD'&&x.effectRule?.classification!=='SIMULATED_EVENT_REWARD_TABLE'&&x.effectRule?.classification!=='SIMULATED_AVATAR_UNLOCK'&&x.effectRule?.classification!=='SIMULATED_COSMETIC_FRAME_UNLOCK'&&x.effectRule?.classification!=='SIMULATED_COSMETIC_FRAME_REPEAT_CURRENCY'&&x.effectRule?.classification!=='SIMULATED_TROOP_SKIN_COLLECTION'&&x.effectRule?.classification!=='SIMULATED_MOBILE_RESOURCE_EXCHANGE'&&x.effectRule?.classification!=='SIMULATED_CAMPAIGN_XP_AMOUNT'&&x.effectRule?.classification!=='SIMULATED_WEEKLY_TASK_SKIP'&&x.effectRule?.classification!=='SIMULATED_SOURCE_CHOICE_MATERIAL'&&x.effectRule?.classification!=='SIMULATED_ARTIFACT_FORGE_MATERIAL_SELECTION'&&x.effectRule?.classification!=='SIMULATED_ARTIFACT_FORGE_RANDOM_MATERIAL'&&x.effectRule?.classification!=='SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET'&&x.effectRule?.classification!=='SOURCE_EXACT_QUANTITIES'&&x.effectRule?.classification!=='SOURCE_EXACT_GOLD_RANGE_SIMULATED_SILVER'&&x.effectRule?.classification!=='SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER')))throw Error('MOBILE_WIKI_GENERIC_FALLBACK_DRIFT');
 return {added,genericFallbacks};
}
const NL_MOBILE_WIKI_CATALOGUE=nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);
const NL_MOBILE_WIKI_GENERIC_FALLBACKS=NL_MOBILE_WIKI_CATALOGUE.genericFallbacks;
// Some exact-source gear prices exceed the old 999 stack cap (e.g.
// Tranh ngoc 1800). Apply the existing bulk-capacity adapter only to rows
// with an actual source sink requiring it, not every warehouse item.
for(const gear of NL_ITEM_CATALOGUE.equipment.filter(r=>r.integration==='PLAYABLE')){
 for(const material of gear.acquisitionRule?.shopMaterials||[]){
  if(!Number.isSafeInteger(material.quantity)||material.quantity<=999)continue;
  const row=NL_ITEM_CATALOGUE.items.find(r=>r.id===material.id&&r.integration==='PLAYABLE');
  if(!row)continue;
  row.stackLimit=Math.max(row.stackLimit||0,1000000,material.quantity);
  row.fieldProvenance={...row.fieldProvenance,stackLimit:'SIMULATED_CAPACITY_ADAPTER_SOURCE_SINK'};
 }
}
// Derive all direct and nested awakening acquisition routes from the final
// executable catalogue, not the incomplete source index. Existing stacks
// remain valid. Level gifts keep their preexisting one-time chain.
function nlApplyAwakeningAcquisitionPolicy(){
 const items=NL_ITEM_CATALOGUE.items,ids=new Set(['res_26','res_27','res_28','res_39','res_40','res_41','res_55','res_56','res_57','res_67','res_68','res_69','res_97','res_98','res_99','res_111','res_112','res_113']);
 for(const row of items.filter(r=>['res_98','res_99'].includes(String(r.sourceId))&&r.sourceEdition==='CURRENT_VNG_MOBILE_WIKI')){
  // Source explicitly calls these awakening ingredients, not soul currency.
  row.effectRule={kind:'OPEN_SOURCE_BUNDLE',outputs:[{name:row.name,qty:1,wallet:'awakening'}],minCommander:0,classification:'SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER'};
  row.sourceTypedRoute='awakening-resource-correction';
  row.fieldProvenance={...row.fieldProvenance,effectRule:'SOURCE_EXACT_MATERIAL_SIMULATED_WALLET_ADAPTER'};
 }
 const linked=new Set(items.filter(row=>ids.has(String(row.sourceId))||(row.effectRule?.outputs||[]).some(x=>x.wallet==='awakening')).map(row=>row.id));
 for(let changed=true;changed;){
  changed=false;
  for(const row of items)if(!linked.has(row.id)&&((row.effectRule?.outputs||[]).some(x=>x.itemId&&linked.has(x.itemId))||Object.keys(row.effectRule?.stacks||{}).some(id=>linked.has(id)))){linked.add(row.id);changed=true;}
 }
 const audit=[];
 for(const row of items){
  if(!linked.has(row.id)||row.acquisitionRule?.kind!=='SHOP')continue;
  const r=row.effectRule||{},policy=r.levelGift?'LEVEL_GIFT_CHAIN':r.kind==='OPEN_SOURCE_BUNDLE'&&r.outputs?.length>0&&r.outputs.every(x=>x.wallet==='awakening')?'EARNED_ONLY':'ONE_TIME';
  row.acquisitionRule={...row.acquisitionRule,awakeningPolicy:policy};
  audit.push({id:row.id,sourceId:row.sourceId,policy});
 }
 return audit;
}
const NL_AWAKENING_ACQUISITION_AUDIT=nlApplyAwakeningAcquisitionPolicy();
// DEEP ECONOMY: preserve source quantities and original identities. Apply only
// to simulated purchase routes, never to first-clear awards or owned stock.
function nlApplyEconomyMerchantPolicy(){
 const items=NL_ITEM_CATALOGUE.items.filter(r=>r.integration==='PLAYABLE'),gear=NL_ITEM_CATALOGUE.equipment.filter(r=>r.integration==='PLAYABLE');
 const lookup=new Map(items.map(r=>[r.id,r]));
 // Upper bound on actual Gold -> equipment -> Silver liquidation, derived
 // from the same executable gear catalogue. Promotion fees already cover
 // the difference in sale value; no new exchange currency.
 const goldRate=Math.ceil(Math.max(0,...gear.filter(r=>r.acquisitionRule?.kind==='SHOP'&&r.acquisitionRule?.shopCost?.gold>0&&r.mobileSale?.currency==='silver')
  .map(r=>r.mobileSale.amount/r.acquisitionRule.shopCost.gold)));
 const audit=[];
 const high={orders:1,merit:10000,'seal-credit':10000,'hero-soul':10000,'tempering-stone':100,reserve:600};
 function outputsFor(row,seen=new Set()){
  if(seen.has(row.id))return {cash:0,rare:false,xp:false,random:false,cycle:true};
  const chain=new Set(seen);chain.add(row.id);const rule=row.effectRule||{},random=!!rule.randomOne||rule.kind==='SOURCE_CHOICE_EXCHANGE';
  const parts=[];
  for(const x of rule.outputs||[]){
   const n=(x.maxQty||x.qty||0)*(x.factor||1),nested=x.wallet==='stack'&&lookup.has(x.itemId)?outputsFor(lookup.get(x.itemId),chain):null;
   const sale=x.wallet==='equipment-lottery'?Math.max(x.consolationSilver||0,...gear.filter(g=>Number(g.sourceQuality)===x.quality&&g.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&g.mobileSale?.currency==='silver').map(g=>g.mobileSale.amount)):0;
   const cash=x.wallet==='silver'||x.wallet==='grain'?n:x.wallet==='gold'?n*goldRate:x.wallet==='equipment-lottery'?sale:nested?n*nested.cash:0;
   parts.push({cash,rare:x.wallet==='gold'||(Object.hasOwn(high,x.wallet)&&n>=high[x.wallet])||x.wallet==='equipment-lottery'||!!nested?.rare,xp:x.wallet==='commander-xp'||!!nested?.xp,random:!!nested?.random||x.wallet==='equipment-lottery',cycle:!!nested?.cycle});
  }
  for(const [id,n] of Object.entries(rule.stacks||{})){const nested=lookup.has(id)?outputsFor(lookup.get(id),chain):null;if(nested)parts.push({...nested,cash:n*nested.cash});}
  if(rule.resources)parts.push({cash:(rule.resources.silver||0)+(rule.resources.grain||0)+(rule.resources.gold||0)*goldRate,rare:!!rule.resources.gold,xp:false,random:false,cycle:false});
  return {cash:random?Math.max(0,...parts.map(x=>x.cash)):parts.reduce((s,x)=>s+x.cash,0),rare:parts.some(x=>x.rare),xp:parts.some(x=>x.xp),random:random||parts.some(x=>x.random),cycle:parts.some(x=>x.cycle)};
 }
 for(const row of items){
  const a=row.acquisitionRule,r=row.effectRule||{};
  if(a?.kind!=='SHOP'||a.classification!=='SIMULATED_FALLBACK'||!Number.isSafeInteger(a.shopCost?.silver)||a.shopCost.silver<=0||r.levelGift||r.kind==='SOURCE_EVENT_COLLECTION')continue;
  const floor=/^Rương Tầng (\d+)$/u.exec(row.name),old=a.shopCost.silver;
  if(floor&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'){
   const n=Number(floor[1]);if(!Number.isSafeInteger(n)||n<1||n>500)continue;
   // The local tower has actual floors 1..500. A one-time milestone shop
   // quote keeps the named source reward reachable without an instant shortcut.
   row.acquisitionRule={...a,awakeningPolicy:a.awakeningPolicy==='EARNED_ONLY'?'TOWER_MILESTONE':a.awakeningPolicy,economyPolicy:{kind:'TOWER_MILESTONE',floor:n,classification:'SIMULATED_EARNED_MILESTONE'}};
   audit.push({id:row.id,policy:'TOWER_MILESTONE',floor:n,oldSilver:old,silver:old});continue;
  }
  if(a.awakeningPolicy==='EARNED_ONLY'||a.awakeningPolicy==='ONE_TIME')continue;
  const out=outputsFor(row),policy=out.cycle||out.rare||out.random&&out.cash>=old?'RARE_WEEKLY':out.xp?'XP_DAILY':null;
  // Deterministic cash-equivalent bundles must cost more than their maximum
  // liquidation value. For random event rewards keep the disclosed entry
  // price and limit the whole family, not each ID; occasional rewards are
  // valid but there is no unlimited purchase loop.
  const price=!out.random&&!out.cycle&&out.cash>=old?Math.max(old,Math.ceil(out.cash*1.05)+1):old;
  if(price!==old||policy){
   row.acquisitionRule={...a,shopCost:{...a.shopCost,silver:price},...(policy?{economyPolicy:{kind:policy,classification:'SIMULATED_SHARED_PURCHASE_BUDGET'}}:{})};
   audit.push({id:row.id,policy:policy||'PRICE_FLOOR',oldSilver:old,silver:price,maxLiquidation:out.cash,random:out.random,cycle:out.cycle});
  }
 }
 return {goldRate,rows:audit};
}
const NL_ECONOMY_MERCHANT_AUDIT=nlApplyEconomyMerchantPolicy();
const NL_MOBILE_EVENT_COLLECTION_ROWS=NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>x.effectRule?.kind==='SOURCE_EVENT_COLLECTION');
const NL_MOBILE_EVENT_MEMBER_IDS=NL_MOBILE_EVENT_COLLECTIONS.collections.flatMap(x=>x.members.map(m=>'mobile-vng-item-'+m.sourceId));
if(NL_MOBILE_EVENT_COLLECTION_ROWS.length!==NL_MOBILE_EVENT_MEMBER_IDS.length||
   NL_MOBILE_EVENT_COLLECTION_ROWS.some(x=>!NL_MOBILE_EVENT_MEMBER_IDS.includes(x.id)))throw Error('MOBILE_EVENT_COLLECTION_RUNTIME_DRIFT');
const NL_ITEM_RULES = __NL_ITEMS_RULES__;
// UI-only access to upgrade costs; authoritative mechanics remain in engine.js.
NL_ITEM_CATALOGUE.rules=NL_ITEM_RULES;
const NL_ITEM_GROUP_RULES = __NL_ITEM_GROUP_RULES__;
NL_ITEM_CATALOGUE.items.push({id:'nl-v3-rebirth-pill',name:'Chuyển Sinh Đan',category:'material',integration:'PLAYABLE',provenance:{classification:'SIMULATED'},sourceCategory:'Vật Liệu',sourceDesc:'Tiêu hao khi chuyển sinh võ tướng. Thưởng mốc chiến dịch Web và tái chiến Boss; không bán.',acquisitionRule:{kind:'CAMPAIGN_REWARD',classification:'SIMULATED'},effectRule:{kind:'HERO_REBIRTH_REAGENT'}});
const nlItemApi = window.NLItemInventory.createModule(NL_ITEM_CATALOGUE, NL_ITEM_RULES);
const nlItemConsumableApi=window.NLItemConsumables.createModule(NL_ITEM_CATALOGUE,NL_ITEM_GROUP_RULES,nlItemApi);
const nlItemWarehouseView={mode:'bag',category:'all',search:'',page:0,compactLayout:true,selectedId:null,sort:'native'};
function nlD02WarehouseOptions(){return {...nlItemWarehouseView,premiumLayout:window.matchMedia('(min-width:1000px)').matches,heroId:nlItemHeroId()};}
const nlItemModels = NL_ITEM_CATALOGUE.equipment.filter(x => x.integration === 'PLAYABLE');
if (nlItemModels.length !== 810 ||
    NL_ITEM_CATALOGUE.equipment.filter(x=>x.integration==='PLAYABLE'&&x.provenance?.classification==='SIMULATED').length!==411||
    NL_ITEM_CATALOGUE.equipment.filter(x => x.integration === 'REFERENCE_ONLY').length !== 392) {
  throw new Error('NL_ITEMS_411_PROJECT_PLUS_399_MOBILE_OR_392_REFERENCE_COVERAGE_MISMATCH');
}
for (const item of nlItemModels) {
  // Old 19 IDs and stats stay byte-for-byte equivalent to their R03 pack.
  if (EQUIPMENT[item.id] && NL_GAME_DATA.equipment.projectItems.some(p=>p.id===item.id)) continue;
  EQUIPMENT[item.id] = {
    name:item.name,slot:item.slot,rarity:item.rarity,
    ...item.stats,
    icon:'', cost:item.acquisitionRule?.shopCost || {silver:0,iron:0,prestige:0},
    sourceId:item.sourceId||null,provenance:item.provenance
  };
}
function nlItemHydrate(){
  if (!game || !Array.isArray(game.items) || !game.gear || typeof game.gear!=='object')
    throw new Error('NL_ITEMS_INCOMPATIBLE_SAVE');
  if (!game.nlItemsV1) {
    // Legacy saves had no item receipt ledger. Never retro-award cleared stages.
    game.nlItemsV1 = {
      stacks:{},receipts:{},serial:0,actionNonce:0,
      rewardBaseline:Array.isArray(game.cleared)?game.cleared.slice():[],
      pendingAwards:{}
    };
  }
  const state = game.nlItemsV1;
  if (!state.stacks || typeof state.stacks!=='object' ||
      !state.receipts || typeof state.receipts!=='object' ||
      !Number.isSafeInteger(state.serial) || state.serial<0) {
    throw new Error('NL_ITEMS_CORRUPT_LEDGER');
  }
  if (!Number.isSafeInteger(state.actionNonce) || state.actionNonce<0) state.actionNonce=0;
  if(Number.isSafeInteger(state.retiredUiThrough)&&state.retiredUiThrough>state.actionNonce)state.actionNonce=state.retiredUiThrough;
  if (!Array.isArray(state.rewardBaseline)) state.rewardBaseline=Array.isArray(game.cleared)?game.cleared.slice():[];
  if (!state.pendingAwards || typeof state.pendingAwards!=='object') state.pendingAwards={};
  nlItemApi.compactReceipts(game);
  // Repair colliding old UID serials lazily; do NOT modify existing UIDs.
  const used = new Set(game.items.map(x=>String(x.uid)));
  while (used.has('nli-'+(state.serial+1))) state.serial++;
  return state;
}
const nlItemPriorFresh=fresh;
fresh=function(){
  const state=nlItemPriorFresh();
  state.nlItemsV1={stacks:{},receipts:{},serial:0,actionNonce:0,rewardBaseline:[],pendingAwards:{}};
  return state;
};
const nlItemPriorHydrate=hydrateExtension;
hydrateExtension=function(){
  nlItemPriorHydrate();
  nlItemHydrate();
};
nlItemHydrate();

const nlItemPriorStats=equipmentStats;
equipmentStats=function(heroId){
  // Single authority: never stack R03 equipmentStats and Group04 bonuses.
  return nlItemApi.bonuses(game,heroId);
};
if(window.__NL_R03_QA__) window.__NL_R03_QA__.equipmentStats=equipmentStats;

const nlItemSelected={heroId:null,tab:'all',search:'',shop:false,page:0,reinforceTargets:{},previewUid:null,compactLayout:true,d08Grid:false,d09:true,d09Key:null,d09RosterPage:null};
window.__NL_D09_HERO_NAME__=id=>HEROES[id]?.name||id;
let d09EquipMotion=null;
window.__NL_D08_GEAR_ATTRS__=item=>{const row=item&&NL_ITEM_CATALOGUE.equipment.find(x=>x.id===item.base);return row?window.NLItemEquipmentUI.effectAttrs(row,item,NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel):'';};
function nlItemHeroEquipmentView(heroId){
  if(!game.hero?.[heroId])return '<div class="e04-loadout-empty">Chọn một võ tướng để xem trang bị.</div>';
  if(nlItemSelected.heroId!==heroId){nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;nlItemSelected.d09RosterPage=null;}
  nlItemSelected.heroId=heroId;
  const viewState={...nlItemSelected,shop:false,heroLoadout:true,heroName:HEROES[heroId]?.name||heroId};
  return '<div class="e04-hero-loadout" data-nl-hero-equipment="'+esc(heroId)+'">'+
    window.NLItemEquipmentUI.makeView(NL_ITEM_CATALOGUE,nlItemApi,game,heroId,viewState)+'</div>';
}
window.__NL_HERO_EQUIPMENT_VIEW__=nlItemHeroEquipmentView;
function nlItemHeroId(){
  const roster=(game.roster||[]).filter(id=>game.hero?.[id]);
  const selected=game.heroDevelopment?.selectedHero,previous=nlItemSelected.heroId;
  if(roster.includes(selected))nlItemSelected.heroId=selected;
  else if(!roster.includes(nlItemSelected.heroId))nlItemSelected.heroId=roster[0]||null;
  if(previous!==nlItemSelected.heroId)nlItemSelected.d09RosterPage=null;
  return nlItemSelected.heroId;
}
const nlItemPriorRenderEquipment=renderEquipment;
function nlItemLegacyEquipment(){
  // Legacy pane stays present (19 existing IDs, QA/data-buy selectors intact).
  // The legacy renderer is the 19-item shop; 392 new gear are exposed by the
  // paginated Group04 panel, not duplicated in the old mobile grid.
  const originalIds=new Set(NL_GAME_DATA.equipment.projectItems.map(x=>x.id));
  // The legacy renderer also resolves every owned gear instance to its
  // EQUIPMENT definition (including .icon). Never hide an owned new-model
  // definition while it renders, or Save/reload/mobile will throw.
  const ownedIds=new Set((game.items||[]).map(item=>item.base));
  const hidden=Object.entries(EQUIPMENT).filter(([id])=>
    !originalIds.has(id) && !ownedIds.has(id));
  for(const [id] of hidden)delete EQUIPMENT[id];
  let previous;
  try{previous=nlItemPriorRenderEquipment();}
  finally{for(const [id,row] of hidden)EQUIPMENT[id]=row;}
  return previous;
}
function nlItemWarehouseMarkup(){
 return '<div data-nl-consumables-bridge="1"><button type="button" class="gold-button nlux-item-route nlux-return-armory" data-nlux-item-route="armory">‹ Trang bị</button>'+
 window.NLItemConsumablesUI.view(NL_ITEM_CATALOGUE,nlItemConsumableApi,game,nlD02WarehouseOptions())+'</div>';
}
renderEquipment=function(){
  const heroId=nlItemHeroId();
  if(!heroId)return nlItemLegacyEquipment();
  const previous=window.__NL_RENDER_LEGACY_EQUIPMENT__?.(nlItemLegacyEquipment,game.roster?.length??0)??nlItemLegacyEquipment();
  const selector='<label class="nli-owner-switch">Chọn võ tướng <select data-nli-hero>'+
    (game.roster||[]).filter(id=>game.hero?.[id]).map(id=>
      '<option value="'+esc(id)+'" '+(id===heroId?'selected':'')+'>'+
        esc(HEROES[id]?.name||id)+'</option>').join('')+'</select></label>';
  const pending=Object.entries(nlItemHydrate().pendingAwards).map(([stage,drop])=>{
    const names=[...(drop.entries||[]).map(x=>NL_ITEM_CATALOGUE.equipment.find(e=>e.id===x.id)?.name||NL_ITEM_CATALOGUE.items.find(i=>i.id===x.id)?.name||x.id),
      ...(drop.walletOutputs||[]).map(x=>x.name)];
    return '<div class="nli-pending">'+(drop.source==='mobile-campaign'?'Chiến dịch Wiki':'Ải '+esc(stage))+' · Chờ nhận '+
    esc(names.join(', ')||EQUIPMENT[drop.id]?.name||drop.id||'Vật phẩm')+
    ' <button data-nli-pending="'+esc(stage)+'">Nhận thưởng</button></div>';
  }).join('');
  return previous+'<div data-nl-item-bridge="1" data-nlux-rebuild="equipment-r2">'+selector+'<button type="button" class="gold-button nlux-item-route" data-nlux-item-route="warehouse">Kho vật phẩm ›</button>'+pending+
    window.NLItemEquipmentUI.makeView(NL_ITEM_CATALOGUE,nlItemApi,game,heroId,nlItemSelected)+
    '</div>'+(window.__NL_DEFER_PANEL__?.('item-warehouse','data-nl-consumables-bridge="1"','Kho vật phẩm',nlItemWarehouseMarkup,game.roster?.length??0)??nlItemWarehouseMarkup());
};
function nlItemApply(result,meta){
  if (!result.ok) {
    if(typeof toast==='function') toast('Trang bị: '+(result.code||'Không thể thực hiện'));
    return false;
  }
  if (result.duplicate) return false;
  const voucherResults=typeof window!=='undefined'?window.__NL_MOBILE_RECRUIT__?.settleVouchers?.(result.state)||[]:[];
  Object.assign(game,result.state); // preserve authoritative game object identity
  for(const v of voucherResults){if(v.recruited&&typeof countTask==='function')countTask('recruit');if(typeof log==='function')log('Rương tướng: '+v.name+' · phẩm chất '+v.rank);}
  if (meta?.actionNonce!=null) game.nlItemsV1.actionNonce=meta.actionNonce;
  nlItemHydrate();
  if (typeof save==='function') save();
  if (typeof render==='function' && !meta?.noRender) render();
  return true;
}
function nlItemAction(action,arg){
  const before=arg.uid?game.items?.find(x=>String(x.uid)===String(arg.uid)):null;
  const prior=before?{lv:before.lv,refineLv:before.refineLv,base:before.base}:null;
  const nonce=nlItemHydrate().actionNonce+1;
  const receipt='nli:ui:'+nonce;
  const heroId=nlItemHeroId();
  const result=action==='buy'?nlItemApi.buy(game,arg.id,receipt):
    action==='sell'?nlItemApi.sell(game,arg.uid,receipt):
    action==='equip'?nlItemApi.equip(game,heroId,arg.uid,receipt):
    action==='unequip'?nlItemApi.unequip(game,heroId,arg.slot,receipt):
    action==='reinforce'?nlItemApi.reinforce(game,arg.uid,receipt,arg.targetLevel):
    action==='refine'?nlItemApi.refine(game,arg.uid,receipt):
    action==='mobile-promote'&&!battle?nlItemApi.mobilePromote(game,arg.uid,receipt):
    action==='mobile-refine'&&!battle?nlItemApi.mobileRefine(game,arg.uid,arg.pool,receipt):
    {ok:false,code:'UNSUPPORTED_ACTION'};
  // Keep an explicitly opened detail, never force one from an inline action.
  const openedDetail=e04ItemWindow?.key==='uid:'+String(arg.uid)&&document.querySelector('dialog.e04-item-dialog[open]')?{...e04ItemWindow}:null;
  const applied=nlItemApply(result,{actionNonce:nonce});
  if(applied&&action==='equip'){d09EquipMotion={heroId,uid:String(arg.uid),until:performance.now()+1000};e04ItemSchedule();}
  if(applied&&prior&&['reinforce','refine','mobile-promote','mobile-refine'].includes(action)){
    const after=game.items?.find(x=>String(x.uid)===String(arg.uid));
    if(after)e04EquipmentSettled(action,String(arg.uid),prior,after,openedDetail);
  }
  return applied;
}
function nlItemLootForStage(stage){
  return window.NLItemBalanceV1.select(NL_ITEM_CATALOGUE,stage).entries[0]?.id||null;
}
function nlItemGiveCampaignReward(stage){
  const m=nlItemHydrate();
  if(!Number.isSafeInteger(stage)||stage<1||stage>STAGES.length ||
     m.rewardBaseline.includes(stage)||m.receipts['nli:stage:'+stage])return false;
  const award=window.NLItemBalanceV1.select(NL_ITEM_CATALOGUE,stage);
  const receipt='nli:stage:'+stage;
  const entries=award.entries;
  const result=nlItemApi.grant(game,entries,receipt);
  if(!result.ok){
    if(['EQUIPMENT_CAPACITY','STACK_CAPACITY','STACK_KIND_CAPACITY'].includes(result.code)){
      m.pendingAwards[stage]={id:entries[0].id,entries,receipt};
      if(typeof save==='function')save();
    }
    return false;
  }
  Object.assign(game,result.state);
  delete game.nlItemsV1.pendingAwards[stage];
  if(typeof save==='function')save();
  return true;
}
function nlItemClaimPending(stage){
  const m=nlItemHydrate();
  const record=m.pendingAwards[stage];
  if(!record)return false;
  const result=Array.isArray(record.walletOutputs)?
    nlItemMobileDropGrant(game,record.entries||[],record.walletOutputs,record.receipt):
    nlItemApi.grant(game,record.entries||[{id:record.id,quantity:1}],record.receipt);
  if(!result.ok)return false;
  Object.assign(game,result.state);
  delete game.nlItemsV1.pendingAwards[stage];
  if(typeof save==='function')save();
  if(typeof render==='function')render();
  return true;
}
function nlItemMobileDropGrant(start,entries,walletOutputs,receipt){
  let next=start,itemResult=null,walletResult=null;
  if(entries.length){
    itemResult=nlItemApi.grant(next,entries,receipt+':items');
    if(!itemResult.ok)return {...itemResult,state:start,itemResult,walletResult};
    next=itemResult.state;
  }
  if(walletOutputs.length){
    walletResult=nlItemConsumableApi.grantCampaignDropWallets(next,walletOutputs,receipt+':wallet');
    if(!walletResult.ok)return {...walletResult,state:start,itemResult,walletResult};
    next=walletResult.state;
  }
  return {ok:true,state:next,itemResult,walletResult,
    duplicate:(!itemResult||itemResult.duplicate)&&(!walletResult||walletResult.duplicate)};
}
function nlItemSettleMobileDrops(record,receiptOverride=null){
  if(!record||!Array.isArray(record.rows))return false;
  const entries=record.rows.filter(x=>x.hit&&x.runtimeId&&x.bindingKind!=='wallet').map(x=>({id:x.runtimeId,quantity:x.quantity||1}));
  const walletTotals=new Map();
  for(const row of record.rows.filter(x=>x.hit&&x.bindingKind==='wallet'&&x.wallet)){
    const key=row.wallet+'|'+row.name,prior=walletTotals.get(key)||{name:row.name,wallet:row.wallet,qty:0,
      classification:row.bindingClassification,quantityClassification:'SIMULATED_DEFAULT_ONE_PER_SUCCESSFUL_DROP'};
    prior.qty+=row.quantity||1;walletTotals.set(key,prior);
  }
  const walletOutputs=[...walletTotals.values()];
  if(!entries.length&&!walletOutputs.length){record.settlement={granted:0,unresolved:record.rows.filter(x=>x.status==='UNRESOLVED_SOURCE_ITEM_BINDING').length};return true;}
  const reportId=String(receiptOverride||record.reportId||battle?.report?.id||('seed-'+(battle?.seed||0)+'-'+Date.now()));
  const receipt='nli:mobile-drop:'+reportId;
  nlItemHydrate();
  const result=nlItemMobileDropGrant(game,entries,walletOutputs,receipt);
  if(result.ok){
    Object.assign(game,result.state);
    const nonce=nlItemHydrate().actionNonce+1;game.nlItemsV1.actionNonce=nonce;
    const itemDuplicate=!!result.itemResult?.duplicate,walletDuplicate=!!result.walletResult?.duplicate;
    record.settlement={granted:(itemDuplicate?0:entries.reduce((n,x)=>n+x.quantity,0))+
        (walletDuplicate?0:walletOutputs.reduce((n,x)=>n+x.qty,0)),duplicate:!!result.duplicate,
      receipt,subReceipts:[entries.length?receipt+':items':null,walletOutputs.length?receipt+':wallet':null].filter(Boolean),
      quantities:result.itemResult?.detail?.quantities||{},wallets:walletDuplicate?[]:walletOutputs.map(x=>({...x})),
      unresolved:record.rows.filter(x=>x.status==='UNRESOLVED_SOURCE_ITEM_BINDING').length};
    if(typeof save==='function')save();
    return true;
  }
  const m=nlItemHydrate(),pendingKey='mobile:'+reportId;
  if(['EQUIPMENT_CAPACITY','STACK_CAPACITY','STACK_KIND_CAPACITY'].includes(result.code)){
    m.pendingAwards[pendingKey]={source:'mobile-campaign',id:entries[0]?.id||null,entries,walletOutputs,receipt};
    record.settlement={granted:0,pending:true,code:result.code,receipt,
      unresolved:record.rows.filter(x=>x.status==='UNRESOLVED_SOURCE_ITEM_BINDING').length};
    if(typeof save==='function')save();
  }else record.settlement={granted:0,error:result.code,receipt};
  return false;
}
function nlItemQaEquipOwned(heroId,uid){
  const nonce=nlItemHydrate().actionNonce+1,receipt='nli:qa:equip:'+nonce+':'+String(uid);
  const result=nlItemApi.equip(game,heroId,uid,receipt);
  if(result.ok&&!result.duplicate){Object.assign(game,result.state);game.nlItemsV1.actionNonce=nonce;if(typeof save==='function')save();}
  return {ok:result.ok,duplicate:!!result.duplicate,code:result.code||null,detail:result.detail||null};
}
// Hook the actual settled battle report; never mint gear from replay, animation
// frames, losses, or stage previews. Receipt ID has only one interpretation.
const nlItemPriorStoreReport=p2StoreReport;
p2StoreReport=function(rewards,loot){
  nlItemPriorStoreReport(rewards,loot);
  if(battle?.nlContentC&&battle.report)nlItemSettleMobileDrops(battle.nlContentC.mobileDropRolls);
  if (!battle || battle.mode!=='campaign' || battle.won!==true ||
      battle.replay || !battle.report) return;
  nlItemGiveCampaignReward(Number(battle.stage));
};
// The canonical render() may skip the already-open equipment panel.
 // Refresh only its owned DOM after item-local navigation; do not rely on
 // unrelated game-wide rendering to repaint this fragment.
function nlItemRefreshEquipmentPanel(){
  const bridge=document.querySelector('[data-nl-item-bridge]');
  const current=bridge?.querySelector('.nli-panel');
  const heroId=nlItemHeroId();
  if(current&&heroId){
    const template=document.createElement('template');
    template.innerHTML=window.NLItemEquipmentUI.makeView(
      NL_ITEM_CATALOGUE,nlItemApi,game,heroId,nlItemSelected);
    const updated=template.content.querySelector('.nli-panel');
    if(updated)current.replaceWith(updated);
  }
  nlItemRefreshHeroEquipmentPanel();
}
function nlItemRefreshHeroEquipmentPanel(){
  const host=document.querySelector('[data-nl-hero-equipment]');
  if(!host)return;
  const heroId=nlItemHeroId();
  if(!heroId)return;
  const body=host.closest('.nlh-main-body'),scrollTop=body?.scrollTop||0;
  const template=document.createElement('template');
  template.innerHTML=nlItemHeroEquipmentView(heroId);
  const updated=template.content.firstElementChild;
  if(updated)host.replaceWith(updated);
  if(body)body.scrollTop=scrollTop;
}
document.addEventListener('click',function(ev){
  const tile=ev.target.closest?.('[data-d09-select]');
  const slot=ev.target.closest?.('.nlh-gear-art-slot[data-d01-slot]');
  const pick=ev.target.closest?.('[data-d09-hero]:not([data-nlh-action])');
  const rosterPage=ev.target.closest?.('[data-d09-roster-page]');
  if(rosterPage&&!rosterPage.disabled&&rosterPage.closest('[data-d09-armory]')){
    ev.preventDefault();ev.stopPropagation();
    nlItemSelected.d09RosterPage=Math.max(0,Number(rosterPage.dataset.d09RosterPage)||0);
    nlItemRefreshEquipmentPanel();return;
  }
  if(tile&&tile.closest('[data-d09-armory]')){
    ev.preventDefault();ev.stopPropagation();nlItemSelected.d09Key=tile.dataset.d09Select;
    nlItemSelected.previewUid=tile.dataset.uid||null;d08Close();nlItemRefreshEquipmentPanel();return;
  }
  if(slot&&innerWidth>=1000&&slot.closest('.nlh-root[data-premium-system="equipment"]')){
    ev.preventDefault();ev.stopPropagation();nlItemSelected.tab=slot.dataset.d01Slot;nlItemSelected.page=0;nlItemSelected.search='';
    nlItemSelected.d09Key=slot.dataset.d01Uid?'uid:'+slot.dataset.d01Uid:null;nlItemSelected.previewUid=null;
    d08Close();nlItemRefreshEquipmentPanel();return;
  }
  if(pick){const select=pick.closest('[data-nl-item-bridge]')?.querySelector('[data-nli-hero]');if(select){ev.preventDefault();ev.stopPropagation();select.value=pick.dataset.d09Hero;select.dispatchEvent(new Event('change',{bubbles:true}));return;}}
},true);
document.addEventListener('keydown',ev=>{const slot=ev.target.closest?.('.nlh-gear-art-slot[data-d01-slot]');if(slot&&['Enter',' '].includes(ev.key)&&innerWidth>=1000){ev.preventDefault();slot.click();}},true);
document.addEventListener('click',function(ev){
  const control=ev.target.closest?.('[data-nli-action],[data-nli-tab],[data-nli-shop],[data-nli-page],[data-nli-pending],[data-nli-preview],[data-nli-d08-grid]');
  if(!control || !control.closest('.nli-panel'))return;
  ev.preventDefault();ev.stopPropagation();
  if(control.hasAttribute('data-nli-d08-grid')){
    nlItemSelected.d08Grid=!nlItemSelected.d08Grid;nlItemSelected.page=0;nlItemRefreshEquipmentPanel();return;
  }
  if(control.hasAttribute('data-nli-preview')){
    nlItemSelected.previewUid=control.getAttribute('data-nli-preview');nlItemSelected.d09Key='uid:'+nlItemSelected.previewUid;
    nlItemRefreshEquipmentPanel();return;
  }
  if(control.hasAttribute('data-nli-pending')) {
    nlItemClaimPending(control.getAttribute('data-nli-pending'));return;
  }
  if(control.hasAttribute('data-nli-tab')){
    nlItemSelected.tab=control.getAttribute('data-nli-tab');nlItemSelected.page=0;nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;nlItemRefreshEquipmentPanel();return;
  }
  if(control.hasAttribute('data-nli-shop')){
    nlItemSelected.shop=control.getAttribute('data-nli-shop')==='1';nlItemSelected.page=0;nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;nlItemRefreshEquipmentPanel();return;
  }
  if(control.hasAttribute('data-nli-page')){
    nlItemSelected.page=Math.max(0,Number(control.getAttribute('data-nli-page'))||0);nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;
    nlItemRefreshEquipmentPanel();return;
  }
  const action=control.getAttribute('data-nli-action');
  nlItemAction(action,{
    id:control.getAttribute('data-item'),
    uid:control.getAttribute('data-uid'),
    slot:control.getAttribute('data-slot'),
    pool:control.getAttribute('data-pool'),
    targetLevel:control.getAttribute('data-target-level')?Number(control.getAttribute('data-target-level')):undefined
  });
},true);
document.addEventListener('change',function(ev){
  if(ev.target.matches?.('[data-nli-reinforce-target]')){
    const uid=ev.target.getAttribute('data-nli-reinforce-target');
    nlItemSelected.reinforceTargets[uid]=Math.max(1,Math.floor(Number(ev.target.value)||1));
    nlItemRefreshEquipmentPanel();return;
  }
  if(!ev.target.matches?.('[data-nli-hero]'))return;
  const id=ev.target.value;
  if(!game.roster.includes(id)||!game.hero[id])return;
  nlItemSelected.heroId=id;nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;nlItemSelected.d09RosterPage=null;
  if(game.heroDevelopment)game.heroDevelopment.selectedHero=id;
  save();render();
},true);
document.addEventListener('input',function(ev){
  if(!ev.target.matches?.('[data-nli-search]') ||
    !ev.target.closest('[data-nl-item-bridge],[data-nl-hero-equipment]'))return;
  nlItemSelected.search=ev.target.value;
  nlItemSelected.page=0;nlItemSelected.d09Key=null;nlItemSelected.previewUid=null;
  // Search updates only the equipment panel, avoiding loss of game scene state.
  const position=ev.target.selectionStart;
  const inHeroLoadout=!!ev.target.closest('[data-nl-hero-equipment]');
  nlItemRefreshEquipmentPanel();
  const el=document.querySelector(inHeroLoadout?'[data-nl-hero-equipment] [data-nli-search]':'[data-nl-item-bridge] [data-nli-search]');
  if(el){el.focus();el.setSelectionRange(position,position);}
},true);
// Group04 consumable UI uses the SAME Save v5 receipt ledger as equipment.
function nlItemRefreshWarehousePanel(){
  const bridge=document.querySelector('[data-nl-consumables-bridge]');
  const current=bridge?.querySelector('.nli-items-panel');
  if(!current)return;
  const template=document.createElement('template');
  template.innerHTML=window.NLItemConsumablesUI.view(
    NL_ITEM_CATALOGUE,nlItemConsumableApi,game,nlD02WarehouseOptions());
  const updated=template.content.querySelector('.nli-items-panel');
  if(updated)current.replaceWith(updated);
}
document.addEventListener('click',function(ev){
  const control=ev.target.closest?.('[data-nli-item-action],[data-nli-item-mode],[data-nli-item-category],[data-nli-item-page],[data-d02-select]');
  if(!control||!control.closest('[data-nl-consumables-bridge]'))return;
  ev.preventDefault();ev.stopPropagation();
  if(control.hasAttribute('data-d02-select')){
    nlItemWarehouseView.selectedId=control.getAttribute('data-d02-select');
    nlItemRefreshWarehousePanel();
    document.querySelector('[data-d02-select][aria-pressed="true"]')?.focus({preventScroll:true});return;
  }
  if(control.hasAttribute('data-nli-item-mode')){
    nlItemWarehouseView.mode=control.getAttribute('data-nli-item-mode');
    nlItemWarehouseView.page=0;nlItemRefreshWarehousePanel();return;
  }
  if(control.hasAttribute('data-nli-item-category')){
    nlItemWarehouseView.category=control.getAttribute('data-nli-item-category');
    nlItemWarehouseView.page=0;render();return;
  }
  if(control.hasAttribute('data-nli-item-page')){
    nlItemWarehouseView.page=Math.max(0,Number(control.getAttribute('data-nli-item-page'))||0);
    nlItemRefreshWarehousePanel();return;
  }
  const action=control.getAttribute('data-nli-item-action');
  const id=control.getAttribute('data-nli-item-id');
  const nonce=nlItemHydrate().actionNonce+1,receipt='nli:ui:'+nonce;
  if(battle)return;
  const choice=Number(control.getAttribute('data-nli-item-index'));
  const result=action==='buy-source-material'?nlItemConsumableApi.buySourceMaterial(game,id,receipt):action==='buy-source-bundle'?nlItemConsumableApi.buySourceBundle(game,id,receipt):action==='exchange-source-choice'?nlItemConsumableApi.exchangeSourceChoice(game,id,choice,receipt):action==='complete-weekly-task'?nlItemConsumableApi.completeWeeklyTask(game,id,choice,receipt):action==='use'?nlItemConsumableApi.use(game,id,receipt,nlItemHeroId()):
    action==='process'?nlItemConsumableApi.process(game,id,receipt):
    {ok:false,code:'UNKNOWN_ITEM_ACTION'};
  nlItemApply(result,{actionNonce:nonce});
},true);
document.addEventListener('change',function(ev){
  if(!ev.target.matches?.('[data-d02-sort]')||!ev.target.closest('[data-nl-consumables-bridge]'))return;
  nlItemWarehouseView.sort=ev.target.value;nlItemWarehouseView.page=0;nlItemRefreshWarehousePanel();
  document.querySelector('[data-d02-sort]')?.focus({preventScroll:true});
},true);
document.addEventListener('input',function(ev){
  if(!ev.target.matches?.('[data-nli-item-search]')||
     !ev.target.closest('[data-nl-consumables-bridge]'))return;
  nlItemWarehouseView.search=ev.target.value;
  nlItemWarehouseView.page=0;
  const cursor=ev.target.selectionStart;
  nlItemRefreshWarehousePanel();
  const field=document.querySelector('[data-nl-consumables-bridge] [data-nli-item-search]');
  if(field){field.focus();field.setSelectionRange(cursor,cursor)}
},true);
if(window.__P2_ENABLE_QA__){
  window.__NL_ITEM_QA__={


    // Owner FULL OPTIONS gate: disposable visual-only Save v5, never a player
    // progression receipt or a new runtime/save authority. The caller uses a
    // fresh isolated Chromium context and installs this clone via QA setGame.
    fullOptionsFixture:()=>{
      const hs=window.__NL_HERO_SYSTEMS_QA__,c=window.__NL_CONTENT_C_QA__;
      if(!hs||!c)throw Error('FULL_OPTIONS_NATIVE_APIS_MISSING');
      const systems=Object.fromEntries(hs.config.systems.map(x=>[x.id,x]));
      const source=NL_CONTENT_C.mobileHeroSource;
      // Hero207 registers its native profile and P2 skill lazily on owned
      // Save hydration. The fresh page contains only 167 of the 374 canonical
      // IDs. Register the exact missing canonical IDs in this QA-only context
      // through the SAME native registration function, never invent profiles.
      const ids=[...new Set([...Object.keys(source.runtimeAliases||{}),'xun'])];
      if(ids.length!==374)throw Error('FULL_OPTIONS_CANONICAL_HERO_COUNT '+ids.length);
      const initiallyRegistered=ids.filter(id=>Object.hasOwn(HEROES,id)).length;
      const registered=[];
      for(const id of ids)if(!Object.hasOwn(HEROES,id)&&typeof nlHero207Register==='function'&&NL_HERO207_BY_ID.has(id)){
        if(nlHero207Register(id))registered.push(id);
      }
      const missing=ids.filter(id=>!Object.hasOwn(HEROES,id));
      if(missing.length)throw Error('FULL_OPTIONS_MISSING_NATIVE_PROFILES '+JSON.stringify({initiallyRegistered,registered:registered.length,missing}));
      const team=['zhao','liu','guan','zhang','cao'].filter(id=>ids.includes(id));
      for(const id of ids){if(team.length===5)break;if(!team.includes(id))team.push(id);}
      let g=structuredClone(game);
      g.roster=[...team,...ids.filter(id=>!team.includes(id))];
      g.hero={};g.gear={};g.items=[];g.slots=Array.from({length:9},(_,i)=>team[i]||null);
      g.troopModes={};g.p3TroopTier={};
      g.nlClassicAdvanced=g.nlClassicAdvanced||{};g.nlClassicAdvanced.growth={};
      g.nlClassicWorldA4=g.nlClassicWorldA4||{};g.nlClassicWorldA4.rebirth={};
      g.heroDevelopment=g.heroDevelopment||{};g.heroDevelopment.heroes={};
      g.heroDevelopment.selectedHero=team[0];g.heroDevelopment.selectedSystem='hero';
      g.heroDevelopment.materials=Object.fromEntries(Object.keys(hs.config.materialCatalog).map(id=>[id,999]));
      g.heroDevelopment.artModes={};
      g.nlContentC=g.nlContentC||{};const s=g.nlContentC;
      s.mobileHeroRanks={};s.mobileTroopAssigned={};s.mobileTroopTraits={};s.mobileEliteAssigned={};
      g.nlr03={schema:1,evolutions:{}};
      const rebirth=nlClassicGrowthPolicy.limit,heroCap=60+5*rebirth;
      const rankCaps={},sealCaps={},destinyCaps={};
      for(const id of g.roster){
        g.hero[id]={level:heroCap,xp:0,troops:900};
        g.gear[id]={};g.p3TroopTier[id]=systems.troops.maxLevel;
        g.troopModes[id]=HEROES[id].type;
        g.nlClassicAdvanced.growth[id]={advanced:true,awakened:true};
        g.nlClassicWorldA4.rebirth[id]=rebirth;
        const record=source.details?.[source.runtimeAliases?.[id]];
        const ranks=(record?.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite)).sort((a,b)=>a.q-b.q);
        const rank=ranks.at(-1)?.q;
        if(rank!=null){s.mobileHeroRanks[id]=rank;rankCaps[id]=rank;}
        const stages=(record?.stages||[]).filter(x=>x.q<=(rank||0)).sort((a,b)=>b.q-a.q);
        const seal=stages.find(x=>x.seals?.some(y=>!y.isChild&&y.skillDescs?.length))?.seals.find(y=>!y.isChild&&y.skillDescs?.length);
        const options=stages.find(x=>x.kismets?.length)?.kismets||[];
        const optionRanks=Object.fromEntries(options.map(x=>[x.name,Math.min(10,...(x.effects||[]).map(e=>e.series?.length||0))]));
        sealCaps[id]=seal?.skillDescs.length||systems.inheritance.maxLevel;
        destinyCaps[id]=options.length?optionRanks:systems.destiny.maxLevel;
        g.heroDevelopment.heroes[id]={
          commanderLevel:systems.commander.maxLevel,weaponLevel:systems.specialWeapon.maxLevel,
          inheritanceLevel:sealCaps[id],destinyId:'war',destinyLevel:systems.destiny.maxLevel,
          awakening:{orange:true,gold:true},skillLevel:10,ancientLevel:5,
          illusionUnlocked:['assault','guardian','strategist'],illusionMode:'assault',
          mobileBuild:{weapon:record?.weapon?.stats?.length?10:systems.specialWeapon.maxLevel,
            destiny:options[0]?.name||null,ranks:optionRanks,migration:'qa-full-options-only'}
        };
      }
      g.cleared=Array.from({length:28},(_,i)=>i+1);
      s.cleared=Object.fromEntries(c.campaignNpcIds().map(id=>[id,true]));
      s.mapsCleared=Object.fromEntries((NL_CONTENT_C.maps||[]).map(m=>[m.id,true]));
      s.mobileCommanderLevel=440;s.mobileCommanderXp=0;
      s.mobileTechLevels=Object.fromEntries((NL_CONTENT_C.mobileAdvancedTech?.tech||[]).map(t=>[String(t.key),t.effect.length]));
      s.mobileTechPoints=100000;s.mobileTechTripods=100000;
      s.bookGrades=Object.fromEntries((NL_CONTENT_C.mobileBooks?.books||[]).map(b=>[String(b.key),b.grades.length]));
      s.bookLevels=Object.fromEntries(Object.keys(s.bookGrades).map(id=>[id,0]));
      s.horseTiers=Object.fromEntries((NL_CONTENT_C.mobileHorses?.horses||[]).map(h=>[String(h.key),h.tiers.length-1]));
      s.horseStars=Object.fromEntries((NL_CONTENT_C.mobileHorses?.horses||[]).map(h=>[String(h.key),h.tiers.at(-1)?.top?0:(h.tiers.at(-1)?.star||0)]));
      s.bookFragments=100000;s.bookExp=100000;s.horsePoints=100000;
      s.mobileBeautyLevels=Object.fromEntries(Object.entries(NL_CONTENT_C.mobileBeauties?.beauties||{}).map(([id,b])=>[id,Math.max(0,b.growth.length-1)]));
      s.mobileBeautyPendants=100000;
      s.mobileEliteUnlocked={};s.mobileEliteLevels={};s.mobileEliteSkills={};s.mobileElitePending={};
      for(const f of NL_CONTENT_C.mobileElite?.forces||[])for(const a of f.appearances||[]){
        const id=String(a.id);s.mobileEliteUnlocked[id]=true;s.mobileEliteLevels[id]=20;
        s.mobileEliteSkills[id]=a.skills.map(skill=>skill.levels.length);
      }
      g.towerFloor=NL_CONTENT_C_TOWER.nativeFloors;s.extraFloor=NL_CONTENT_C_TOWER.maxFloor-NL_CONTENT_C_TOWER.nativeFloors;
      g.nlCity=g.nlCity||{};g.nlCity.levels=Object.fromEntries(NL_CITY_CATALOG.buildings.map(b=>[b.id,b.levelCap]));
      // Legacy buildings without a separately declared cap are shown at the
      // scoped hall level; do not invent a new legacy cap or change its rules.
      const hall=g.nlCity.levels.nl_city_hall;
      for(const id of Object.keys(g.buildings||{}))g.buildings[id]=Math.min(hall,Number.isInteger(BUILDINGS[id]?.max)?BUILDINGS[id].max:hall);
      g.buildings.palace=hall;
      g.technology=Object.fromEntries(Object.entries(TECHNOLOGY).map(([id,t])=>[id,t.max]));
      for(const k of ['silver','grain','iron','wood','prestige','gold','reserve','gems'])if(Object.hasOwn(g,k))g[k]=1000000000;
      if(g.nlClassicA)g.nlClassicA.merit=100000000;
      // Fill the existing native inventory capacity, never extend it. Leave
      // a whole spare shelf to exercise paging, tooltip, comparison and forge.
      g.nlItemsV1={...g.nlItemsV1,stacks:{},receipts:{},serial:0,actionNonce:0,pendingAwards:{},rewardBaseline:g.cleared.slice()};
      const limits=NL_ITEM_CATALOGUE.rules.limits,capacity=limits.equipmentInstances+5*Math.min(20,g.nlCity.levels.nl_city_warehouse||0);
      const slots=window.NLItemEquipmentUI.SLOTS.slice(1).map(x=>x[0]);
      const rows=NL_ITEM_CATALOGUE.equipment.filter(x=>x.integration==='PLAYABLE'&&(x.requiredLevel||1)<=heroCap&&window.__NL_ITEM_ART__?.equipmentBinding(x,x.id)?.src);
      const sorted=rows.slice().sort((a,b)=>(Number(b.sourceQuality)||Number(b.rarity)||0)-(Number(a.sourceQuality)||Number(a.rarity)||0)||(Number(b.displayedLevel)||0)-(Number(a.displayedLevel)||0)||a.id.localeCompare(b.id));
      const modelsBySlot=new Map(slots.map(slot=>[slot,sorted.filter(x=>x.slot===slot)]));
      if([...modelsBySlot.values()].some(rows=>!rows.length))throw Error('FULL_OPTIONS_MISSING_SLOT_MODEL');
      const equippedCount=Math.min(g.roster.length,Math.floor((capacity-24)/slots.length));
      const equippedHeroes=g.roster.slice(0,equippedCount);
      // A five-general high-end team, with varied high-quality gear for
      // the other fully equipped heroes. Interleave slots in the bag for
      // representative UI evidence instead of 24 copies of one spear.
      const plans=equippedHeroes.map((id,index)=>({id,models:slots.map(slot=>{
        const list=modelsBySlot.get(slot);
        return list[index<team.length?0:1+(index-team.length)%Math.max(1,Math.min(5,list.length-1))]||list[0];
      })}));
      const usedModels=new Set(plans.flatMap(p=>p.models.map(x=>x.id)));
      const spareCount=capacity-equippedCount*slots.length;
      const sparePool=sorted.filter(x=>!usedModels.has(x.id));
      const spares=[];
      for(let i=0;i<spareCount;i++){
        const slot=slots[i%slots.length],model=sparePool.find(x=>x.slot===slot&&!spares.includes(x));
        if(!model)throw Error('FULL_OPTIONS_SPARE_MODEL '+slot);spares.push(model);
      }
      const grant=(entries,key)=>{
        for(let i=0;i<entries.length;i+=100){
          const r=nlItemApi.grant(g,entries.slice(i,i+100),'qa:full-options:'+key+':'+i);
          if(!r.ok)throw Error('FULL_OPTIONS_GRANT '+key+' '+r.code);g=r.state;
        }
      };
      grant([...plans.flatMap(p=>p.models.map(x=>({id:x.id,quantity:1}))),...spares.map(x=>({id:x.id,quantity:1}))],'equipment');
      const byModel=new Map(rows.map(x=>[x.id,x])),queues=new Map([...usedModels].map(id=>[id,[]]));
      for(const item of g.items){
        const model=byModel.get(item.base);item.lv=model.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules.reinforcement.maxLevel;
        if(!model.mobileEnhancement)item.refineLv=NL_ITEM_CATALOGUE.rules.refinement.maxLevel;
        else if(model.mobileRefinement?.sourcePools){
          item.mobileRefines={};
          for(const pool of ['so','cao','dacKy']){
            const q=nlItemApi.mobileRefineQuote(g,item.uid,pool);
            if(!q||item.lv<q.gate)continue;
            const values=model.mobileRefinement.sourcePools[pool].slice().sort((a,b)=>b.value-a.value);
            item.mobileRefines[pool]=Array.from({length:q.count},()=>structuredClone(values[0]));
          }
        }
        queues.get(item.base)?.push(item.uid);
      }
      const interleaved=[];
      for(const {id,models} of plans)for(const model of models){
        const uid=queues.get(model.id).shift(),r=nlItemApi.equip(g,id,uid,'qa:full-options:equip:'+id+':'+model.slot);
        if(!r.ok)throw Error('FULL_OPTIONS_EQUIP '+id+' '+model.slot+' '+r.code);g=r.state;interleaved.push(String(uid));
      }
      const positions=new Map(interleaved.map((uid,index)=>[uid,index]));
      g.items.sort((a,b)=>(positions.get(String(a.uid))??capacity)-(positions.get(String(b.uid))??capacity));
      // Fill distinct playable material kinds up to the native capacity, with
      // legal grant quantities. Ensure forge materials are included first.
      const bagRows=NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='PLAYABLE'&&x.category!=='equipment');
      const priority=['mobile-vng-resource-res_16','mobile-vng-resource-res_62',NL_ITEM_CATALOGUE.rules.refinement.materialId];
      const unique=[...new Map([...priority.map(id=>bagRows.find(x=>x.id===id)).filter(Boolean),...bagRows].map(x=>[x.id,x])).values()].slice(0,limits.stackKinds);
      grant(unique.map(x=>({id:x.id,quantity:Math.min(999,x.stackLimit||limits.stackQuantity)})),'bag');
      nlItemApi.validateState(g);
      return {game:g,contract:{profile:'FULL_OPTIONS_V1',classification:'QA_ONLY_NOT_EARNED',canonicalHeroes:ids.length,initiallyRegistered,registeredHero207:registered.length,heroCap,rebirth,team,slotsPerHero:slots.length,equippedHeroes,gearCapacity:capacity,spareCount,stackKinds:unique.length,rankCaps,sealCaps,destinyCaps,scopedBuildingCaps:g.nlCity.levels}};
    },
    fullOptionsTroops:()=>{
      // Resolve eligibility after the main fixture has been installed. Use
      // the same runtime source filters; never mix WEB/R03 and Mobile lineages.
      const c=window.__NL_CONTENT_C_QA__,g=structuredClone(game),s=g.nlContentC;
      const rows=c.mobileTroopPlayable().map(id=>c.mobileTroopRecord(id)).filter(Boolean).sort((a,b)=>b.tier-a.tier||String(a.id).localeCompare(String(b.id)));
      const cache=new Map(),roles={1:'infantry',2:'spear',3:'cavalry',4:'archer',5:'strategist'};
      const elites=(NL_CONTENT_C.mobileElite?.forces||[]).flatMap(f=>f.appearances||[]);
      const reserved=new Set(),selected={};
      for(const id of g.roster){
        const types=[1,2,3,4,5].filter(t=>c.mobileHeroTroopAllowed(id,t)),key=types.join(',');
        if(!cache.has(key))cache.set(key,rows.find(t=>types.includes(t.type))||null);
        const t=cache.get(key);
        if(t){s.mobileTroopAssigned[id]=String(t.id);g.troopModes[id]=roles[t.type];selected[id]=t.tier;
          const trait=(NL_CONTENT_C.mobileTroops.specials||[]).findIndex(x=>x.types?.includes(t.type));
          if(trait>=0&&t.tier>0)s.mobileTroopTraits[id]={id:String(trait),rank:Math.min(3,t.tier)};
          const a=elites.find(a=>!reserved.has(String(a.id))&&NL_CONTENT_C.mobileElite.runtimeAdapter.roleByAppearanceId[String(a.id)]===roles[t.type]);
          if(a){s.mobileEliteAssigned[id]=String(a.id);reserved.add(String(a.id));}
        }else{
          const branch=window.__NL_R03_QA__?.branchOptions(id)?.at(-1);
          if(branch)g.nlr03.evolutions[id]=branch.id;
        }
      }
      return {game:g,selected,eliteAssignments:reserved.size};
    },
    fullOptionsArmyCaps:()=>{
      // Resolve the actual native troop cap only AFTER the full state and its
      // compatible lineages are installed. Never use an over-cap reserve.
      const g=structuredClone(game);
      for(const id of g.roster)g.hero[id].troops=heroCap(id);
      g.reserve=window.__NL_CONTENT_C_QA__.enlistQuote().cap;
      return g;
    },
    fullOptionsAudit:(contract)=>{
      const c=window.__NL_CONTENT_C_QA__,slots=window.NLItemEquipmentUI.SLOTS.slice(1).map(x=>x[0]);
      nlItemApi.validateState(game);
      const models=new Map(NL_ITEM_CATALOGUE.equipment.map(x=>[x.id,x]));
      const gearMax=game.items.filter(i=>i.lv===(models.get(i.base)?.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules.reinforcement.maxLevel)).length;
      const maxHeroes=game.roster.filter(id=>game.hero[id]?.level===nlClassicGrowthPolicy.cap(id)&&game.hero[id]?.level===contract.heroCap&&game.nlClassicWorldA4.rebirth[id]===contract.rebirth).length;
      const maxRanks=Object.entries(contract.rankCaps).filter(([id,rank])=>c.mobileHeroQuality(id)?.growth.q===rank).length;
      const maxSeals=Object.entries(contract.sealCaps).filter(([id,rank])=>game.heroDevelopment.heroes[id]?.inheritanceLevel===rank).length;
      const complete=game.roster.filter(id=>slots.every(slot=>game.gear[id]?.[slot]!=null));
      const maxCity=Object.entries(contract.scopedBuildingCaps).filter(([id,lv])=>game.nlCity.levels[id]===lv).length;
      const maxResearch=Object.entries(TECHNOLOGY).filter(([id,t])=>game.technology[id]===t.max).length;
      const summary={profile:contract.profile,classification:contract.classification,save:game.version,heroes:game.roster.length,maxHeroes,maxRanks,sourceRanks:Object.keys(contract.rankCaps).length,maxSeals,team:game.slots.filter(Boolean),completeGearHeroes:complete.length,teamFull:contract.team.every(id=>complete.includes(id)),gear:game.items.length,gearMax,gearCapacity:contract.gearCapacity,bagKinds:Object.keys(game.nlItemsV1.stacks).length,cityMax:maxCity,cityTotal:Object.keys(contract.scopedBuildingCaps).length,researchMax:maxResearch,researchTotal:Object.keys(TECHNOLOGY).length,commander:game.nlContentC.mobileCommanderLevel,classicClears:game.cleared.length,mobileClears:Object.keys(game.nlContentC.cleared).length,troopAssignments:Object.keys(game.nlContentC.mobileTroopAssigned).length,eliteAssignments:Object.keys(game.nlContentC.mobileEliteAssigned).length,horseTop:Object.values(game.nlContentC.horseTiers).length};
      summary.initiallyRegistered=contract.initiallyRegistered;
      summary.registeredHero207=contract.registeredHero207;
      summary.fullArmyHeroes=game.roster.filter(id=>game.hero[id].troops===heroCap(id)).length;
      summary.reserve=game.reserve;
      summary.reserveCap=c.enlistQuote().cap;
      summary.valid=summary.fullArmyHeroes===summary.heroes&&summary.reserve===summary.reserveCap&&summary.save===5&&summary.heroes===contract.canonicalHeroes&&maxHeroes===summary.heroes&&maxRanks===summary.sourceRanks&&maxSeals===summary.heroes&&summary.team.length===5&&summary.teamFull&&summary.completeGearHeroes===contract.equippedHeroes.length&&summary.gear===summary.gearCapacity&&gearMax===summary.gear&&summary.bagKinds===contract.stackKinds&&maxCity===summary.cityTotal&&maxResearch===summary.researchTotal&&summary.commander===440&&summary.classicClears===28;
      return summary;
    },
    fullOptionsForgeFixture:()=>{
      const g=structuredClone(game),equipped=new Set(Object.values(g.gear).flatMap(x=>Object.values(x||{})).map(String));
      for(const item of g.items){
        const row=NL_ITEM_CATALOGUE.equipment.find(x=>x.id===item.base);
        if(!row?.mobileEnhancement||equipped.has(String(item.uid)))continue;
        const cap=row.mobileEnhancement.maxLevel;
        const q=nlItemApi.reinforcementCost(cap-1,g,row.id,cap);
        if(!q||(q.materials||[]).some(m=>(g.nlItemsV1.stacks[m.id]||0)<m.quantity))continue;
        if(Object.entries(q).some(([k,v])=>Number.isFinite(v)&&Object.hasOwn(g,k)&&g[k]<v))continue;
        item.lv=cap-1;return {game:g,uid:String(item.uid),name:row.name,cap};
      }
      throw Error('FULL_OPTIONS_NO_LEGAL_MAX_MINUS_ONE_FORGE');
    },

    // D08 isolated visual fixture: use the real grant/equip engine on a clone.
    // It cannot mutate the live Save until the existing QA-only setGame call.
    d08VisualFixture:()=>{
      let g=structuredClone(game);const heroId=g.roster.includes('zhao')?'zhao':g.roster[0];
      if(!heroId||!g.hero[heroId])throw Error('D08 hero fixture missing');
      g.hero[heroId].level=Math.max(g.hero[heroId].level||1,Math.min(40,typeof nlhHeroCap==='function'?nlhHeroCap(heroId):40));
      g.silver=Math.max(g.silver||0,100000000);g.grain=Math.max(g.grain||0,100000000);g.iron=Math.max(g.iron||0,1000000);
      g.cleared=Array.from({length:28},(_,i)=>i+1);
      g.nlContentC=g.nlContentC||{};g.nlContentC.mobileCommanderLevel=440;
      if(g.nlClassicA)g.nlClassicA.merit=Math.max(g.nlClassicA.merit||0,1000000);
      const slots=window.NLItemEquipmentUI.SLOTS.slice(1).map(x=>x[0]);
      const chosen=[];
      for(const slot of slots){
        const rows=NL_ITEM_CATALOGUE.equipment.filter(x=>x.integration==='PLAYABLE'&&x.slot===slot&&(x.requiredLevel||1)<=g.hero[heroId].level&&window.__NL_ITEM_ART__?.equipmentBinding(x,x.id)?.src).sort((a,b)=>(Number(b.sourceQuality)||0)-(Number(a.sourceQuality)||0));
        const indices=[0,Math.floor(rows.length/3),Math.floor(rows.length*2/3),rows.length-1];
        const picks=[...new Set(indices.map(i=>rows[i]).filter(Boolean))];
        if(picks.length<4)throw Error('D08 insufficient source models: '+slot);
        chosen.push(...picks);
      }
      // Round-robin actual source categories, preferring distinct artwork.
      // Desktop174 showed 46 reward-box records in the initial fixture.
      const pool=[...new Map(NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='PLAYABLE'&&x.category!=='equipment'&&!g.nlItemsV1?.stacks?.[x.id]).map(x=>[x.id,x])).values()];
      const groups=new Map();
      for(const row of pool){const k=row.sourceCategory||row.category||'other';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);}
      const bag=[],seen=new Set(),usedArt=new Set();
      for(const distinct of [true,false]){
        const queues=[...groups.values()].map(rows=>rows.slice());
        let moved=true;
        while(bag.length<48&&moved){
          moved=false;
          for(const q of queues){
            while(q.length){
              const row=q.shift();if(seen.has(row.id))continue;
              const art=window.__NL_ITEM_ART__?.itemBinding(row)?.src;
              if(distinct&&(!art||usedArt.has(art)))continue;
              bag.push(row);seen.add(row.id);if(art)usedArt.add(art);moved=true;break;
            }
            if(bag.length===48)break;
          }
        }
      }
      if(bag.length!==48)throw Error('D08 bag fixture insufficient');
      const ngocId='mobile-vng-resource-res_16';
      const ngoc=NL_ITEM_CATALOGUE.items.find(x=>x.id===ngocId&&x.integration==='PLAYABLE');
      if(!ngoc)throw Error('D09 forge material missing');
      const alreadyNgoc=g.nlItemsV1?.stacks?.[ngocId]||0;
      if(!alreadyNgoc&&!bag.some(x=>x.id===ngocId))bag[bag.length-1]=ngoc;
      const cap=ngoc.stackLimit||NL_ITEM_CATALOGUE.rules?.limits?.stackQuantity||999;
      const quantity=Math.min(999,Math.max(0,cap-alreadyNgoc),800);
      const entries=[...chosen.map(x=>({id:x.id,quantity:1})),...bag.map(x=>({id:x.id,quantity:x.id===ngocId?Math.max(1,quantity):1}))];
      if(quantity&&!entries.some(x=>x.id===ngocId))entries.push({id:ngocId,quantity});
      const grant=nlItemApi.grant(g,entries,'qa:d08:visual:grant');
      if(!grant.ok)throw Error('D08 grant: '+grant.code);g=grant.state;
      const ids=grant.detail.created;const levels=[];
      ids.forEach((uid,i)=>{const item=g.items.find(x=>x.uid===uid),row=chosen[i],cap=row.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel||1;
        item.lv=Math.max(1,Math.min(cap,1+Math.floor((cap-1)*[.8,.5,.22,0][i%4])));levels.push(item.lv);});
      g.gear[heroId]={};
      for(let i=0;i<slots.length;i++){const result=nlItemApi.equip(g,heroId,ids[i*4],'qa:d08:visual:equip:'+i);if(!result.ok)throw Error('D08 equip '+slots[i]+': '+result.code);g=result.state;}
      if(g.heroDevelopment){
        g.heroDevelopment.selectedHero=heroId;g.heroDevelopment.selectedSystem='equipment';
        const dev=g.heroDevelopment.heroes[heroId];
        if(dev){
          const opts=typeof nlhSourceOptions==='function'?nlhSourceOptions(heroId):[];
          const seal=typeof nlhSourceSeal==='function'?nlhSourceSeal(heroId):null;
          dev.mobileBuild={...(dev.mobileBuild||{}),weapon:8,destiny:opts[0]?.name||null,ranks:Object.fromEntries(opts.map((x,i)=>[x.name,i===0?7:4])),migration:'qa-d08-visual-only'};
          if(seal)dev.inheritanceLevel=Math.min(3,seal.skillDescs.length);
        }
        for(const id of Object.keys(g.heroDevelopment.materials||{}))g.heroDevelopment.materials[id]=Math.max(g.heroDevelopment.materials[id]||0,100);
      }
      return {game:g,heroId,gear:ids.length,bag:bag.length,occupied:Object.keys(g.gear[heroId]).length,levels,compareUid:String(ids[1]),compareName:chosen[1].name,highUid:String(ids[0]),highName:chosen[0].name,bagGroups:[...new Set(bag.map(x=>x.sourceCategory||x.category))],distinctBagArt:new Set(bag.map(x=>window.__NL_ITEM_ART__?.itemBinding(x)?.src).filter(Boolean)).size};
    },
    // QA only: resolve the source options after the first fixture has become
    // the active state. Desktop174 revealed that pre-install resolution used
    // the earlier hero quality and left the displayed seal/destiny at rank 0.
    d08ProgressFixture:(heroId)=>{
      const g=structuredClone(game),dev=g.heroDevelopment?.heroes?.[heroId];
      if(!dev)throw Error('D08 development state missing');
      // Use the existing hero-system QA projection across its private IIFE.
      const hs=window.__NL_HERO_SYSTEMS_QA__;
      if(!hs?.c07Audit||!hs?.c06Audit)throw Error('D08 hero audit unavailable');
      const opts=hs.c07Audit(heroId).options,seal=hs.c06Audit(heroId).seal;
      if(!opts.length||!seal?.skillDescs?.length)throw Error('D08 source progress options unavailable');
      dev.mobileBuild={...(dev.mobileBuild||{}),weapon:8,destiny:opts[0].name,ranks:Object.fromEntries(opts.map((x,i)=>[x.name,i===0?7:4])),migration:'qa-d08-visual-only'};
      dev.inheritanceLevel=Math.min(3,seal.skillDescs.length);
      return {game:g,seal:seal.name,sealRank:dev.inheritanceLevel,destiny:opts[0].name,destinyRank:7};
    },
    // D01-R1 read-only projection from the one source-backed inventory authority.
    d01AuditHero:(heroId)=>{
      const slots=window.NLItemEquipmentUI.SLOTS.slice(1).map(([slot,label])=>{
        const uid=game.gear?.[heroId]?.[slot]??(slot==='artifact'?game.gear?.[heroId]?.banner:null);
        const owned=game.items?.find(x=>uid!=null&&String(x.uid)===String(uid));
        const model=owned&&NL_ITEM_CATALOGUE.equipment.find(x=>x.id===owned.base);
        return {slot,label,uid:uid==null?'':String(uid),modelId:model?.id||'',quality:model?.sourceQuality||null,sourceId:model?.sourceId||null,
          artBinding:model?window.__NL_ITEM_ART__?.equipmentBinding(model,model.id)?.binding||'missing':'empty'};
      });
      const candidates=(game.items||[]).filter(x=>NL_ITEM_CATALOGUE.equipment.some(y=>y.id===x.base&&y.integration==='PLAYABLE')).map(x=>{
        const model=NL_ITEM_CATALOGUE.equipment.find(y=>y.id===x.base),level=x.lv||1,
          maxLevel=model.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel||1,
          target=Math.min(maxLevel,level+1),quote=level<maxLevel?
            nlItemApi.reinforcementCost(level,game,model.mobileEnhancement?model.id:undefined,model.mobileEnhancement?target:undefined):null;
        return {uid:String(x.uid),modelId:model.id,level,target,maxLevel,quote:quote?structuredClone(quote):null,
          sourceId:model.sourceId||null,quality:typeof model.sourceQuality==='number'?model.sourceQuality:null};
      });
      return {hero:heroId,save:game.version,modelCount:nlItemModels.length,
        projectCount:nlItemModels.filter(x=>x.provenance?.classification==='SIMULATED').length,
        slots,ownedCount:candidates.length,candidates,bonuses:structuredClone(nlItemApi.bonuses(game,heroId)),
        actionNonce:game.nlItemsV1?.actionNonce||0};
    },

    getCounts:()=>({playable:nlItemModels.length,projectPlayable:411,mobilePlayable:NL_MOBILE_INVENTORY.runtimeEquipment.length+NL_MOBILE_FALLBACK_GEAR.length,sourceRouteGear:NL_MOBILE_INVENTORY.runtimeEquipment.length,fallbackRouteGear:NL_MOBILE_FALLBACK_GEAR.length,
      references:NL_ITEM_CATALOGUE.equipment.filter(x=>x.integration==='REFERENCE_ONLY').length}),
    getItemCounts:()=>({
      playable:NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='PLAYABLE').length,
      projectPlayable:669,mobilePlayable:NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='PLAYABLE'&&x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI').length,sourceBundles:NL_MOBILE_BUNDLES.length,sourceExchangeMaterials:NL_MOBILE_EXCHANGE.length,sourceExchangeRecipes:NL_MOBILE_EXCHANGE.filter(x=>x.effectRule).length,sourceGifts:NL_MOBILE_GIFTS.length,sourceResetItems:NL_MOBILE_RESET_ITEMS.length,sourceCraftLinks:NL_MOBILE_CRAFT_LINKS.length,sourceCraftMaterials:craftMaterials.size,sourceCraftNewMaterials:nlCraftNewMaterialCount,sourceSeriesCraftLinks:NL_MOBILE_SERIES_CRAFT.length,sourceSeriesCraftMaterials:seriesMaterials.size,sourceSeriesNewMaterials:nlSeriesNewMaterialCount,
      sourceRouteMaterials:NL_MOBILE_INVENTORY.runtimeMaterials.length,sourceEliteMaterials:NL_MOBILE_ELITE_MATERIALS.length,
      mobileSourceCatalogueIds:new Set(NL_ITEM_CATALOGUE.items.filter(x=>x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&x.sourceId!=null).map(x=>String(x.sourceId))).size,
      sourceGenericFallbacks:NL_MOBILE_WIKI_GENERIC_FALLBACKS.length,
      sourceTypedFallbacks:NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>x.sourceTypedRoute).length,
      sourceUntypedFallbacks:NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>!x.sourceTypedRoute).length,
      sourceChoiceMaterialCrates:NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>x.sourceTypedRoute==='source-choice-material').length,
      sourceChoiceMaterialOptions:NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>x.sourceTypedRoute==='source-choice-material').reduce((n,x)=>n+(x.effectRule?.outputs?.length||0),0),
      sourceSpecificActive:NL_ITEM_CATALOGUE.items.filter(x=>x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&x.integration==='PLAYABLE'&&!x.sourceFallback).length,
      mobileSourceReferenceOnly:NL_ITEM_CATALOGUE.items.filter(x=>x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&x.integration==='REFERENCE_ONLY').length,
      eventCollectionTokens:NL_MOBILE_EVENT_COLLECTION_ROWS.length,
      references:NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='REFERENCE_ONLY').length
    }),
    // QA-only read access to all actual playable warehouse identities.
    warehouseArtRows:()=>NL_ITEM_CATALOGUE.items.filter(x=>x.integration==='PLAYABLE'||x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI').map(x=>({
      id:x.id,name:x.name,category:x.category,sourceCategory:x.sourceCategory,sourceEdition:x.sourceEdition,
      sourceId:x.sourceId,sourceIcon:x.sourceIcon,displayedLevel:x.displayedLevel,kind:x.effectRule?.kind,
      integration:x.integration
    })),
    getSourceFallbackAudit:()=>NL_MOBILE_WIKI_GENERIC_FALLBACKS.map(x=>({sourceId:String(x.sourceId),name:x.name,category:x.sourceCategory||'',description:x.sourceDesc||'',route:x.sourceTypedRoute||null,kind:x.effectRule?.kind||null})),
    quoteBeautyDivorce:(id,heroId,beautyId,levelExpSpent,pendantRefund)=>nlItemConsumableApi.quoteBeautyDivorce(game,id,heroId,beautyId,levelExpSpent,pendantRefund),
    eventCollectionProbe:()=>{
      const collection=NL_MOBILE_EVENT_COLLECTIONS.collections[0];
      if(!collection)return {ok:false,code:'EVENT_COLLECTION_FIXTURE_MISSING'};
      const ids=collection.members.map(x=>'mobile-vng-item-'+x.sourceId);
      nlItemHydrate();
      const fixture=structuredClone(game);fixture.silver=Math.max(fixture.silver||0,10000);
      if(!fixture.nlContentC)fixture.nlContentC={};fixture.nlContentC.mobileCommanderLevel=10;
      let current=fixture;
      const firstBuy=nlItemConsumableApi.buySourceBundle(current,ids[0],'qa:event:first-buy');
      if(firstBuy.ok)current=firstBuy.state;
      const incomplete=firstBuy.ok?nlItemConsumableApi.use(current,ids[0],'qa:event:incomplete'):firstBuy;
      let buysOk=firstBuy.ok;
      for(let i=1;i<ids.length;i++){
        const buy=nlItemConsumableApi.buySourceBundle(current,ids[i],'qa:event:buy:'+i);
        buysOk=buysOk&&buy.ok;if(buy.ok)current=buy.state;
      }
      const originalSilver=current.silver,originalGrain=current.grain||0;
      const claim=buysOk?nlItemConsumableApi.use(current,ids[0],'qa:event:claim',nlItemHeroId()):firstBuy;
      const duplicate=claim.ok?nlItemConsumableApi.use(claim.state,ids[0],'qa:event:claim',nlItemHeroId()):claim;
      const secondClaim=claim.ok?nlItemConsumableApi.use(claim.state,ids[1],'qa:event:claim:again',nlItemHeroId()):claim;
      return {ok:buysOk&&incomplete.code==='COLLECTION_INCOMPLETE'&&!incomplete.ok&&claim.ok&&
        claim.detail?.classification==='SIMULATED_EVENT_REWARD'&&duplicate.ok&&duplicate.duplicate&&
        !secondClaim.ok&&secondClaim.code==='COLLECTION_ALREADY_CLAIMED'&&claim.state.version===5&&
        claim.state.silver===originalSilver+2000&&claim.state.grain===originalGrain+500&&
        ids.every(id=>claim.state.nlItemsV1.stacks[id]===undefined),
        collectionId:collection.id,tokenCount:ids.length,classification:claim.detail?.classification||null,
        duplicate:!!duplicate.duplicate,incompleteCode:incomplete.code||null,
        repeatCode:secondClaim.code||null,saveVersion:claim.state.version,
        silverReward:claim.state.silver-originalSilver,grainReward:claim.state.grain-originalGrain};
    },
    awakeningAcquisitionAudit:()=>structuredClone(NL_AWAKENING_ACQUISITION_AUDIT),
    economyMerchantAudit:()=>structuredClone(NL_ECONOMY_MERCHANT_AUDIT),
    // Exercise the actual merged catalogue and transaction engine; the
    // fixtures do not modify the player's current Save.
    economyMerchantProbe:()=>{
      nlItemHydrate();const fresh=()=>{const g=structuredClone(game);g.version=5;g.silver=100000000;g.gold=0;g.towerFloor=20;g.nlContentC={...(g.nlContentC||{}),extraFloor:0,mobileCommanderLevel:440,mobileAwakeningShopClaims:{},merchantEconomyBudget:{},merchantTowerClaims:{}};g.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};return g;};
      const buy=(g,id,n)=>nlItemConsumableApi.buySourceBundle(g,'mobile-vng-item-'+id,'qa:economy:'+n);
      const g=fresh(),blocked=buy(g,'642','tower-early'),unlocked=fresh();unlocked.nlContentC.extraFloor=100;
      const milestone=buy(unlocked,'642','tower-first'),second=milestone.ok?buy(milestone.state,'642','tower-second'):milestone;
      const rare=buy(fresh(),'743','rare-first'),other=rare.ok?buy(rare.state,'849','rare-second'):rare;
      const xp=buy(fresh(),'1105','xp-first'),xpOther=xp.ok?buy(xp.state,'539','xp-second'):xp;
      const earned=buy(fresh(),'458','earned-only'),coin=NL_ITEM_CATALOGUE.items.find(r=>r.id==='mobile-vng-item-1241');
      const coinBuy=buy(fresh(),'1241','coin-first'),coinUse=coinBuy.ok?nlItemConsumableApi.use(coinBuy.state,coin.id,'qa:economy:coin-open'):coinBuy;
      const goldGain=coinUse.ok?coinUse.state.gold:0;
      return {towerBlocked:!blocked.ok&&blocked.code==='TOWER_MILESTONE_REQUIRED',towerOnce:milestone.ok&&!second.ok&&second.code==='TOWER_MILESTONE_ALREADY_BOUGHT',rareShared:rare.ok&&!other.ok&&other.code==='MERCHANT_BUDGET_USED',xpShared:xp.ok&&!xpOther.ok&&xpOther.code==='MERCHANT_BUDGET_USED',earnedOnly:!earned.ok&&earned.code==='AWAKENING_EARNED_ONLY',coinNoProfit:coinUse.ok&&coin.acquisitionRule.shopCost.silver>goldGain*NL_ECONOMY_MERCHANT_AUDIT.goldRate,save:coinUse.state?.version,counts:NL_ECONOMY_MERCHANT_AUDIT.rows.length};
    },
    genericFallbackProbe:()=>{
      const bundle=NL_MOBILE_WIKI_GENERIC_FALLBACKS.find(x=>x.effectRule?.classification==='SIMULATED_GENERIC_BUNDLE'&&x.acquisitionRule?.awakeningPolicy!=='EARNED_ONLY');
      const material=NL_MOBILE_WIKI_GENERIC_FALLBACKS.find(x=>x.effectRule?.classification==='SIMULATED_GENERIC_RECYCLING');
      if(!bundle||!material)return {ok:false,code:'FALLBACK_FIXTURE_MISSING'};
      nlItemHydrate();
      const fixture=structuredClone(game);fixture.silver=Math.max(fixture.silver||0,10000000);
      if(!fixture.nlContentC)fixture.nlContentC={};fixture.nlContentC.mobileCommanderLevel=440;
      const buyBundle=nlItemConsumableApi.buySourceBundle(fixture,bundle.id,'qa:generic-bundle-buy');
      const openBundle=buyBundle.ok?nlItemConsumableApi.use(buyBundle.state,bundle.id,'qa:generic-bundle-open',nlItemHeroId()):buyBundle;
      const duplicateOpen=openBundle.ok?nlItemConsumableApi.use(openBundle.state,bundle.id,'qa:generic-bundle-open',nlItemHeroId()):openBundle;
      const quantity=material.effectRule.needPieces;
      const buyMaterial=nlItemConsumableApi.buySourceMaterials(fixture,material.id,quantity,'qa:generic-material-buy');
      const processMaterial=buyMaterial.ok?nlItemConsumableApi.process(buyMaterial.state,material.id,'qa:generic-material-process'):buyMaterial;
      return {ok:buyBundle.ok&&openBundle.ok&&duplicateOpen.ok&&duplicateOpen.duplicate&&buyMaterial.ok&&processMaterial.ok,
        genericBundle:bundle.sourceId,genericMaterial:material.sourceId,openClassification:bundle.effectRule.classification,
        recipeClassification:material.effectRule.classification,duplicateOpen:!!duplicateOpen.duplicate,
        processed:processMaterial.detail?.outputCount===1,saveVersion:fixture.version,
        buyBundleCode:buyBundle.code||null,openBundleCode:openBundle.code||null,duplicateCode:duplicateOpen.code||null,
        buyMaterialCode:buyMaterial.code||null,processMaterialCode:processMaterial.code||null};
    },
    // QA-only transaction probe through the existing consumable engine; no grant shortcut.
    renewableResearchProbe:(fixture,id,receipt)=>{
      if(!['mobile-vng-item-1231','mobile-vng-item-1232'].includes(id))return null;
      const buy=nlItemConsumableApi.buySourceBundle(fixture,id,receipt+':buy');
      const use=buy.ok?nlItemConsumableApi.use(buy.state,id,receipt+':open'):buy;
      const duplicate=use.ok?nlItemConsumableApi.use(use.state,id,receipt+':open'):use;
      return {buy,use,duplicate};
    },
    sourceBundleProbe:sourceId=>{
      const row=NL_MOBILE_WIKI_GENERIC_FALLBACKS.find(x=>String(x.sourceId)===String(sourceId));
      if(!row||row.effectRule?.kind!=='OPEN_SOURCE_BUNDLE')return {ok:false,code:'SOURCE_BUNDLE_NOT_FOUND'};
      nlItemHydrate();
      const fixture=structuredClone(game);fixture.version=5;fixture.silver=Math.max(fixture.silver||0,row.acquisitionRule.shopCost.silver+1000);
      fixture.gold=0;if(!fixture.nlContentC)fixture.nlContentC={};fixture.nlContentC.mobileCommanderLevel=440;
      fixture.nlContentC.merchantEconomyBudget={};fixture.nlContentC.merchantTowerClaims={};fixture.nlContentC.mobileAwakeningShopClaims={};
      if(row.acquisitionRule.economyPolicy?.kind==='TOWER_MILESTONE'){fixture.towerFloor=20;fixture.nlContentC.extraFloor=Math.max(0,row.acquisitionRule.economyPolicy.floor-20);}
      fixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};
      const purchase=nlItemConsumableApi.buySourceBundle(fixture,row.id,'qa:source-bundle:'+sourceId+':buy');
      const earnedOnly=row.acquisitionRule.awakeningPolicy==='EARNED_ONLY';
      const buy=earnedOnly?nlItemApi.grant(fixture,[{id:row.id,quantity:1}],'qa:source-bundle:'+sourceId+':earned'):purchase;
      const open=buy.ok?nlItemConsumableApi.use(buy.state,row.id,'qa:source-bundle:'+sourceId+':open',nlItemHeroId()):buy;
      const duplicate=open.ok?nlItemConsumableApi.use(open.state,row.id,'qa:source-bundle:'+sourceId+':open',nlItemHeroId()):open;
      const gold=open.ok?open.state.gold||0:0,silverReward=buy.ok&&open.ok?open.state.silver-buy.state.silver:null;
      const goldOutput=row.effectRule.outputs.find(x=>x.wallet==='gold');
      const outputChecks=buy.ok&&open.ok?row.effectRule.outputs.map(x=>{
        const before=buy.state,after=open.state;let actual=null;
        if(x.wallet==='awakening')actual=(after.nlContentC?.mobileHeroMaterials?.[x.name]||0)-(before.nlContentC?.mobileHeroMaterials?.[x.name]||0);
        else if(x.wallet==='book-exp')actual=(after.nlContentC?.bookExp||0)-(before.nlContentC?.bookExp||0);
        else if(x.wallet==='avatar')actual=after.nlContentC?.mobileAvatarUnlocks?.[x.avatarId]&&!before.nlContentC?.mobileAvatarUnlocks?.[x.avatarId]?1:0;
        else if(x.wallet==='stack')actual=(after.nlItemsV1?.stacks?.[x.itemId]||0)-(before.nlItemsV1?.stacks?.[x.itemId]||0);
        else if(['silver','gold'].includes(x.wallet))actual=(after[x.wallet]||0)-(before[x.wallet]||0);
        return {wallet:x.wallet,name:x.name,expected:x.qty,maxExpected:x.maxQty||x.qty,actual};
      }):[];
      const outputsSettled=outputChecks.length===row.effectRule.outputs.length&&outputChecks.every(x=>x.actual!==null&&
        (x.wallet==='gold'&&x.maxExpected>x.expected?x.actual>=x.expected&&x.actual<=x.maxExpected:x.actual===x.expected));
      return {ok:buy.ok&&(!earnedOnly||!purchase.ok)&&open.ok&&duplicate.ok&&duplicate.duplicate&&open.state.version===5&&
          (!goldOutput||gold>=goldOutput.qty&&gold<=goldOutput.maxQty)&&outputsSettled&&open.state.nlItemsV1.stacks[row.id]===undefined,
        sourceId:String(row.sourceId),route:row.sourceTypedRoute,classification:row.effectRule.classification,
        goldReward:gold,silverReward,outputs:outputChecks,duplicate:!!duplicate.duplicate,saveVersion:open.state?.version||null,
        buyCode:buy.code||null,openCode:open.code||null};
    },
    sourceChoiceMaterialsProbe:()=>{
      const rows=NL_MOBILE_WIKI_GENERIC_FALLBACKS.filter(x=>x.sourceTypedRoute==='source-choice-material'),fixture=structuredClone(game);
      fixture.silver=Math.max(fixture.silver||0,1000000);if(!fixture.nlContentC)fixture.nlContentC={};fixture.nlContentC.mobileCommanderLevel=440;
      fixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};
      let passed=rows.length===8&&rows.every(x=>x.effectRule?.outputs?.length===4&&x.effectRule.outputs.every(o=>o.wallet==='stack'&&o.qty===1));
      let receipts=0;
      for(const row of rows)for(let i=0;i<(row.effectRule?.outputs?.length||0);i++){
        const buy=nlItemConsumableApi.buySourceBundle(fixture,row.id,'qa:stone-box:buy:'+row.sourceId+':'+i);
        const open=buy.ok?nlItemConsumableApi.exchangeSourceChoice(buy.state,row.id,i,'qa:stone-box:open:'+row.sourceId+':'+i):buy;
        const duplicate=open.ok?nlItemConsumableApi.exchangeSourceChoice(open.state,row.id,i,'qa:stone-box:open:'+row.sourceId+':'+i):open;
        const output=row.effectRule.outputs[i];
        passed=passed&&buy.ok&&open.ok&&open.state.version===5&&open.state.nlItemsV1.stacks[output.itemId]===1&&
          !open.state.nlItemsV1.stacks[row.id]&&duplicate.ok&&duplicate.duplicate&&duplicate.state.nlItemsV1.stacks[output.itemId]===1;
        if(open.ok)receipts++;
      }
      return {ok:passed,crates:rows.length,options:rows.reduce((n,x)=>n+(x.effectRule?.outputs?.length||0),0),settled:receipts,saveVersion:fixture.version};
    },
    chooseSourceItem:(id,choice)=>{
      const nonce=nlItemHydrate().actionNonce+1;
      const result=nlItemConsumableApi.exchangeSourceChoice(game,id,choice,'nli:ui:'+nonce);
      nlItemApply(result,{actionNonce:nonce,noRender:true});return result;
    },
    useItem:(id,heroId)=>{
      const nonce=nlItemHydrate().actionNonce+1;
      const result=nlItemConsumableApi.use(game,id,'nli:ui:'+nonce,heroId||nlItemHeroId());
      nlItemApply(result,{actionNonce:nonce,noRender:true});
      return result;
    },
    bonus:heroId=>nlItemApi.bonuses(game,heroId),
    sets:heroId=>nlItemApi.sets(game,heroId),
    selectLoot:nlItemLootForStage,
    settleStage:nlItemGiveCampaignReward,
    claim:nlItemClaimPending,
    state:()=>structuredClone(game.nlItemsV1),
    equipOwned:nlItemQaEquipOwned,
    mobileSource:()=>({equipment:NL_MOBILE_INVENTORY.sourceCounts.equipment,items:NL_MOBILE_INVENTORY.sourceCounts.items,
      drops:NL_MOBILE_INVENTORY.sourceCounts.campaignDropRows,activeEquipment:NL_MOBILE_INVENTORY.runtimeEquipment.length+NL_MOBILE_FALLBACK_GEAR.length,sourceRouteEquipment:NL_MOBILE_INVENTORY.runtimeEquipment.length,fallbackRouteEquipment:NL_MOBILE_FALLBACK_GEAR.length,
      activeMaterials:NL_MOBILE_INVENTORY.runtimeMaterials.length,sourceShopCosts:NL_MOBILE_INVENTORY.equipmentPurchaseCostCounts.sourceExactShopRows,
      unresolvedCostTypes:NL_MOBILE_INVENTORY.equipmentPurchaseCostCounts.unresolvedCostRows,
      reverseDropAudit:NL_MOBILE_INVENTORY.equipmentUsageDropCounts}),
    settleMobileDrops:nlItemSettleMobileDrops
  };
}

// E04 R3: presentation-only, actual native controls are moved into a top-layer dialog.
// No copies of executable controls, no new item/transaction/Save state.
let e04ItemWindow=null,e04ItemMotion=null,e04ItemQueued=false;
const e04ItemPanelSelector='#view .nli-panel,#view .nli-items-panel';
function e04ItemKey(card){return card.dataset.uid?'uid:'+card.dataset.uid:'id:'+card.dataset.nlArtItem;}
function e04ItemVisible(panel){return !!panel.getClientRects().length&&!panel.closest('.nl-pane-hidden')&&getComputedStyle(panel).visibility!=='hidden';}
function e04ItemOwner(panel){return panel.closest('[data-nl-hero-equipment]')?'hero:'+panel.closest('[data-nl-hero-equipment]').dataset.nlHeroEquipment:panel.matches('.nli-items-panel')?'warehouse':'equipment';}
function e04ItemSchedule(){if(!e04ItemQueued){e04ItemQueued=true;if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('items',70,e04ItemSync);else requestAnimationFrame(e04ItemSync);}}
function e04EquipmentSettled(action,uid,before,after,openedDetail=null){
  const title={reinforce:'Cường hóa hoàn tất',refine:'Tinh luyện hoàn tất','mobile-promote':'Nâng phẩm hoàn tất','mobile-refine':'Phụ ma hoàn tất'}[action];
 const detail=action==='reinforce'?'Lv '+(before.lv||1)+' → Lv '+(after.lv||1):action==='refine'?'Tinh luyện '+(before.refineLv||0)+' → '+(after.refineLv||0):'Đã cập nhật trang bị';
 const route=document.getElementById('app')?.dataset.nlScreen;
 e04ItemWindow=openedDetail;
 e04ItemMotion={key:'uid:'+uid,title,detail,level:after.lv,route,inline:!openedDetail,until:performance.now()+3000};
 if(!openedDetail&&typeof toast==='function')toast(title+' · '+detail);
 e04ItemSchedule();setTimeout(e04ItemSchedule,3100);
}
function d09ForgeQuote(card){
 const item=game.items.find(x=>String(x.uid)===card.dataset.uid),row=item&&NL_ITEM_CATALOGUE.equipment.find(x=>x.id===item.base);
 if(!item||!row)return null;
 const level=item.lv||1,cap=row.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel||1;
 const control=card.querySelector('[data-nli-action="reinforce"]'),target=Math.min(cap,Math.max(level+1,Number(control?.dataset.targetLevel)||level+1));
 const section=document.createElement('section');section.className='d09-forge-quote';
 const title=document.createElement('h3');title.textContent=level<cap?'Lv '+level+' → '+target:'Đã đạt Lv '+cap;section.append(title);
 if(level>=cap)return section;
 const api=window.NLItemEquipmentUI,heroId=nlItemHeroId();
 const a=api.d09ItemStats(nlItemApi,game,heroId,row,item),b=api.d09ItemStats(nlItemApi,game,heroId,row,{...item,lv:target});
 const group=(name,rows)=>{if(!rows.length)return;const box=document.createElement('div');box.className='d09-forge-lines';const h=document.createElement('b');h.textContent=name;box.append(h);for(const [label,val,delta] of rows){const line=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=val;if(delta===true)v.className='d09-positive';else if(delta==='enough'||delta==='short'){v.dataset.nlAffordability=delta;v.setAttribute('aria-label',val+(delta==='enough'?' · Đủ':' · Thiếu'));}line.append(l,v);box.append(line);}section.append(box);};
 group('Thuộc tính P2 sau nâng',b.rows.filter(s=>s.current!==(a.current[s.key]||0)).map(s=>[s.label,api.nativeNumber(a.current[s.key]||0)+' → '+api.nativeNumber(s.current)+' ('+(s.current>(a.current[s.key]||0)?'+':'')+api.nativeNumber(s.current-(a.current[s.key]||0))+')',true]));
 const quote=nlItemApi.reinforcementCost(level,game,row.mobileEnhancement?row.id:undefined,row.mobileEnhancement?target:undefined);
 const names={silver:'Bạc',gold:'Vàng',grain:'Lương',iron:'Sắt',prestige:'Uy danh'};
 group('Chi phí nâng cấp · Cần / Đang có',Object.entries(quote||{}).filter(([k,v])=>names[k]&&Number.isFinite(v)).map(([k,v])=>[names[k],api.nativeNumber(v)+' / '+api.nativeNumber(game[k]||0),Number(game[k]||0)>=v?'enough':'short']).concat((quote?.materials||[]).map(m=>[m.name,api.nativeNumber(m.quantity)+' / '+api.nativeNumber(game.nlItemsV1?.stacks?.[m.id]||0),Number(game.nlItemsV1?.stacks?.[m.id]||0)>=m.quantity?'enough':'short'])));
 return section;
}
function e04ItemSync(){
 e04ItemQueued=false;
 if(d08Anchor&&!d08Anchor.isConnected)d08Close();
 const app=document.getElementById('app');if(!app)return;
 const panels=Array.from(document.querySelectorAll(e04ItemPanelSelector));
 const heroRoot=app.querySelector('.nlh-root[data-premium-system="equipment"]');
 if(heroRoot&&innerWidth>=1000){
   for(const slot of heroRoot.querySelectorAll('.nlh-gear-art-slot')){
     const active=slot.dataset.d01Slot===nlItemSelected.tab?'1':'0';
     if(slot.dataset.d09SlotActive!==active)slot.dataset.d09SlotActive=active;
     if(d09EquipMotion?.heroId===heroRoot.dataset.heroId&&d09EquipMotion.uid===slot.dataset.d01Uid&&performance.now()<d09EquipMotion.until&&slot.dataset.d09EquipFlash!==String(d09EquipMotion.until)){
       slot.dataset.d09EquipFlash=String(d09EquipMotion.until);
       if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof slot.animate==='function')slot.animate([{filter:'brightness(1)'},{filter:'brightness(1.8)',offset:.3},{filter:'brightness(1)'}],{duration:750,easing:'ease-out'});
     }
   }
 }
 for(const panel of panels){
  if(!e04ItemVisible(panel))continue;
  panel.dataset.e04ItemLayout='1';
  if(panel.matches('.nli-panel'))e04R5Loadout(panel);
  for(const card of panel.querySelectorAll('.nli-list>.nli-gear,.nli-items-list>.nli-items-card')){
   // Inline settlement uses the real item and does not obstruct navigation.
   const motion=e04ItemMotion,match=motion?.inline&&performance.now()<motion.until&&motion.route===app.dataset.nlScreen&&motion.key===e04ItemKey(card);
   let status=card.querySelector(':scope>[data-e04-inline-settled]');
   if(match){
    if(card.dataset.d08Settled!==String(motion.until)){card.dataset.d08Settled=String(motion.until);if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof card.animate==='function')card.animate([{filter:'brightness(1)'},{filter:'brightness(1.5)',offset:.3},{filter:'brightness(1)'}],{duration:680,easing:'ease-out'});}
    if(!status){status=document.createElement('div');status.dataset.e04InlineSettled='1';status.setAttribute('role','status');status.style.cssText='grid-column:1/-1;color:#f1d18a;font-size:11px;font-weight:700;padding:3px 0;';card.append(status);}
    const message=motion.title+' · '+motion.detail;if(status.textContent!==message)status.textContent=message;
    if(status.dataset.e04ResultLevel!==String(motion.level))status.dataset.e04ResultLevel=String(motion.level);
   }else if(status)status.remove();
   if(card.querySelector(':scope>.e04-item-open'))continue;
   const button=document.createElement('button');button.type='button';button.className='e04-item-open';button.dataset.e04ItemOpen=e04ItemKey(card);button.textContent=panel.dataset.d09Armory&&card.dataset.uid?'Rèn luyện · Chi tiết':'Chi tiết';
   card.append(button);
  }
  const comp=panel.querySelector('.nli-comparison');
  if(comp&&!comp.querySelector(':scope>.e04-item-open')){
   const button=document.createElement('button');button.type='button';button.className='e04-item-open';button.dataset.e04ItemOpen='comparison';button.textContent='Mở bảng so sánh';comp.append(button);
  }
 }
 e04R5InfoButtons(app);
 if(!e04ItemWindow)return;
 if(e04ItemWindow.route!==app.dataset.nlScreen){e04ItemWindow=null;e04ItemMotion=null;return;}
 const panel=panels.find(p=>e04ItemVisible(p)&&(e04ItemWindow.owner?e04ItemOwner(p)===e04ItemWindow.owner:Array.from(p.querySelectorAll('.nli-gear[data-uid]')).some(c=>e04ItemKey(c)===e04ItemWindow.key)));
 if(!panel){e04ItemWindow=null;return;}
 let dialog=panel.querySelector(':scope>.e04-item-dialog');
 if(dialog?.open)return;
 const key=e04ItemWindow.key;
 const card=key==='comparison'?panel.querySelector('.nli-comparison'):Array.from(panel.querySelectorAll('.nli-list>.nli-gear,.nli-items-list>.nli-items-card')).find(c=>e04ItemKey(c)===key);
 if(!card){e04ItemWindow=null;e04ItemMotion=null;return;}
 const marker=document.createComment('e04 original item position');card.before(marker);
 const d09Forge=panel.dataset.d09Armory==='1'&&key.startsWith('uid:')&&card.matches('.nli-gear');
 dialog=document.createElement('dialog');dialog.className='e04-item-dialog';if(d09Forge)dialog.dataset.d09Forge='1';
 for(const key of ['e04Quality','e04QualitySystem','e04EnhanceBand','e04Level','e04Cap','e04Owned'])if(card.dataset[key]!=null)dialog.dataset[key]=card.dataset[key];
 dialog.setAttribute('aria-label',key==='comparison'?'So sánh trang bị':'Chi tiết trang bị và vật phẩm');
 const head=document.createElement('header');head.className='e04-item-dialog-head';
 const title=document.createElement('h2');title.textContent=key==='comparison'?'So sánh trang bị':card.querySelector('header strong,:scope>b')?.textContent||'Chi tiết';
 const close=document.createElement('button');close.type='button';close.className='e04-item-close';close.textContent='Đóng ✕';head.append(title,close);
 const body=document.createElement('div');body.className='e04-item-dialog-body';
 const visual=document.createElement('aside');visual.className='e04-item-visual';visual.setAttribute('aria-hidden','true');
 if(key!=='comparison'){
  const image=card.querySelector('img.nli-item-atlas-icon,img.nli-icon');
  if(image){const art=document.createElement('img');art.src=image.src;art.alt=image.alt;for(const key of ['artBinding','artItemId','artSourceId','artRepresentativeSourceId'])if(image.dataset[key]!=null)art.dataset[key]=image.dataset[key];visual.append(art);}
  else{const glyph=document.createElement('span');glyph.textContent='✧';glyph.className='e04-item-glyph';visual.append(glyph);}
  const caption=document.createElement('small');caption.textContent=['generated-category','representative'].includes(image?.dataset.artBinding)?'Ảnh đại diện cùng nhóm':image?.dataset.artBinding==='source-shared'?'Ảnh nguồn dùng chung':image?.dataset.artBinding==='source-crosswalk'?'Ảnh nguồn đối chiếu':'Chi tiết vật phẩm';visual.append(caption);
  if(card.dataset.e04Owned==='1'){
   const progress=document.createElement('div');progress.className='e04-enhance-progress';
   const level=document.createElement('b');level.textContent='Cường hóa Lv '+card.dataset.e04Level+' / '+card.dataset.e04Cap;
   const meter=document.createElement('progress');meter.max=Math.max(1,Number(card.dataset.e04Cap)-1);meter.value=Math.max(0,Number(card.dataset.e04Level)-1);meter.setAttribute('aria-label','Tiến độ cường hóa');progress.append(level,meter);visual.append(progress);
  }
  if(d09Forge){const orbit=document.createElement('div');orbit.className='d09-forge-orbit';visual.prepend(orbit);}
  body.append(visual);
 }
 const forgeProjection=d09Forge?d09ForgeQuote(card):null;if(forgeProjection)card.insertBefore(forgeProjection,card.querySelector('.nli-buttons'));
 body.append(card);dialog.append(head,body);
 if(e04ItemMotion?.key===key&&performance.now()<e04ItemMotion.until){
  dialog.dataset.e04ItemSettled='1';
  if(key!=='comparison'){const sparks=document.createElement('div');sparks.className='e04-forge-sparks';sparks.setAttribute('aria-hidden','true');const n=12+3*Number(dialog.dataset.e04EnhanceBand||0);for(let i=0;i<n;i++){const p=document.createElement('i');p.style.setProperty('--a',i*360/n+'deg');p.style.setProperty('--d',i%3*65+'ms');sparks.append(p);}visual.append(sparks);}
  const banner=document.createElement('div');banner.className='e04-item-settled';banner.setAttribute('role','status');banner.textContent=e04ItemMotion.title+' · '+e04ItemMotion.detail;head.after(banner);
 }
 panel.append(dialog);
 // Restore the executable card synchronously before the next observer pass.
 // HTMLDialogElement.close dispatches 'close' asynchronously; a pending UI
 // composition pass could otherwise see a closed dialog with stale intent.
 const intent=e04ItemWindow,owner=e04ItemOwner(panel);
 let restored=false;
 function restore(){
  if(restored)return;restored=true;
  if(e04ItemWindow===intent){e04ItemWindow=null;e04ItemMotion=null;}
  forgeProjection?.remove();if(marker.isConnected)marker.replaceWith(card);
  if(dialog.open)dialog.close();
  dialog.remove();
  // A native render may have rebuilt the warehouse while the dialog was
  // visible. Restore through its existing renderer, never duplicate controls.
  if(!card.isConnected&&app.dataset.nlScreen===intent.route&&owner==='warehouse'){
   const live=Array.from(document.querySelectorAll(e04ItemPanelSelector)).find(p=>e04ItemVisible(p)&&e04ItemOwner(p)===owner);
   if(live&&!Array.from(live.querySelectorAll('.nli-items-list>.nli-items-card')).some(c=>e04ItemKey(c)===key))nlItemRefreshWarehousePanel();
  }
  const original=card.isConnected?card:Array.from(document.querySelectorAll(e04ItemPanelSelector)).filter(p=>e04ItemVisible(p)&&e04ItemOwner(p)===owner).flatMap(p=>Array.from(p.querySelectorAll('.nli-list>.nli-gear,.nli-items-list>.nli-items-card'))).find(c=>e04ItemKey(c)===key);
  original?.querySelector(':scope>.e04-item-open')?.focus({preventScroll:true});
  e04ItemSchedule();
 }
 close.addEventListener('click',restore);
 dialog.addEventListener('click',ev=>{if(ev.target===dialog)restore();});
 dialog.addEventListener('cancel',ev=>{ev.preventDefault();restore();});
 dialog.addEventListener('close',restore,{once:true});
 dialog.showModal();
}
document.addEventListener('click',ev=>{
 const button=ev.target.closest?.('[data-e04-item-open]');if(!button)return;
 const panel=button.closest('.nli-panel,.nli-items-panel');if(!panel)return;
 ev.preventDefault();ev.stopPropagation();
 e04ItemWindow={owner:e04ItemOwner(panel),key:button.dataset.e04ItemOpen,route:document.getElementById('app')?.dataset.nlScreen};
 e04ItemMotion=null;e04ItemSchedule();
},true);


/* D08: one read-only, viewport-clamped tooltip, shared by existing native cards.
 * No Save writes, catalogue mutation, or duplicated transaction controls. */
let d08Tip=null,d08Anchor=null;
const d08Selector='#view .d09-tile,#view .nli-list>.nli-gear,#view .nli-items-list>.nli-items-card,#view .nlh-gear-art-slot[data-d01-uid]:not([data-d01-uid=""]),#view .nli-slot[data-d01-uid]:not([data-d01-uid=""])';
function d08Close(){
 if(d08Anchor?.getAttribute('aria-describedby')==='d08-item-tooltip')d08Anchor.removeAttribute('aria-describedby');
 d08Tip?.remove();d08Tip=null;d08Anchor=null;
}
function d08Position(){
 if(!d08Anchor?.isConnected||!d08Tip||!d08Anchor.getClientRects().length){d08Close();return;}
 const r=d08Anchor.getBoundingClientRect(),w=d08Tip.offsetWidth,h=d08Tip.offsetHeight;
 const x=r.right+w+12<=innerWidth?r.right+8:Math.max(8,r.left-w-8);
 d08Tip.style.left=Math.max(8,Math.min(x,innerWidth-w-8))+'px';
 d08Tip.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px';
}
function d08Show(card){
 if(!card?.isConnected||card===d08Anchor||innerWidth<1000||document.querySelector('dialog[open]'))return;
 d08Close();
 const uid=card.dataset.uid||card.dataset.d01Uid;
 const item=uid&&game.items?.find(x=>String(x.uid)===String(uid));
 const id=item?.base||card.dataset.nlArtItem||card.dataset.d01ModelId;
 const row=id&&NL_ITEM_CATALOGUE.equipment.find(x=>x.id===id&&x.integration==='PLAYABLE');
 const isGear=!!row;
 const name=row?.name||card.querySelector('header strong,:scope>b')?.textContent?.trim();
 if(!name)return;
 const img=card.querySelector('img[data-art-item-id],img.nli-item-atlas-icon,img.nli-icon');
 const detail=card.querySelector('.d02-item-detail')||card;
 const tooltip=document.createElement('aside');tooltip.id='d08-item-tooltip';tooltip.className='d08-tooltip d09-tooltip';tooltip.setAttribute('role','tooltip');
 const color=getComputedStyle(card).getPropertyValue('--e04-quality-color').trim()||getComputedStyle(card).getPropertyValue('--d02-frame').trim()||'#d8b676';
 tooltip.style.setProperty('--d08-accent',color);tooltip.dataset.d09Tier=card.dataset.d09Tier||'0';
 const head=document.createElement('header'),names=document.createElement('div'),title=document.createElement('b'),quality=document.createElement('small');
 title.textContent=name;quality.textContent=isGear?[row.rarity,Number.isInteger(row.sourceQuality)?'Phẩm nguồn '+row.sourceQuality:null].filter(Boolean).join(' · '):(card.dataset.d02Quality||card.dataset.nlArtRarity||'Vật phẩm');
 if(img?.src){const preview=document.createElement('img');preview.src=img.src;preview.alt='';head.append(preview);}
 names.append(title,quality);head.append(names);tooltip.append(head);
 const add=(text,cls='')=>{if(!text?.trim())return;const p=document.createElement('p');p.className=cls;p.textContent=text.trim();tooltip.append(p);};
 if(isGear){
  const cap=row.mobileEnhancement?.maxLevel||NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel||1,api=window.NLItemEquipmentUI;
  const slot=api.SLOTS.find(s=>s[0]===row.slot)?.[1]||row.slot;
  add(slot+' · '+(row.mobileEnhancement?'Cấp Wiki '+(row.displayedLevel||0):'Yêu cầu Lv '+(row.requiredLevel||1)));
  const section=(title,rows)=>{if(!rows.length)return;const block=document.createElement('section');block.className='d09-tip-group';const h=document.createElement('b');h.textContent=title;block.append(h);for(const [label,value,style] of rows){const line=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=value;if(style)v.className=style;line.append(l,v);block.append(line);}tooltip.append(block);};
  const heroId=nlItemHeroId(),stats=api.d09ItemStats(nlItemApi,game,heroId,row,item);
  section('Thuộc tính cơ bản · P2',stats.rows.filter(s=>s.base).map(s=>[s.label,api.nativeNumber(s.base)]));
  if(item){
    add('Cường hóa +'+Math.max(0,(item.lv||1)-1)+' · Lv '+(item.lv||1)+'/'+cap+' · Tinh luyện '+(item.refineLv||0),'d08-tip-enhance');
    section('Cường hóa & tinh luyện',stats.rows.filter(s=>s.delta).map(s=>[s.label,(s.delta>0?'+':'')+api.nativeNumber(s.delta),s.delta>0?'d09-positive':'d09-negative']));
    const rolls=Object.values(item.mobileRefines||{}).flat().filter(x=>x?.name);
    section('Phụ ma đã có',rolls.map(x=>[x.name,String(x.value)]));
    const already=Object.values(game.gear?.[heroId]||{}).some(x=>String(x)===String(uid));
    const other=Object.entries(game.gear||{}).find(([id,slots])=>id!==heroId&&Object.values(slots||{}).some(v=>String(v)===String(uid)));
    if(already)add('Đang mặc trên '+(HEROES[heroId]?.name||heroId),'d08-tip-enhance');
    else if(other)add('Đang mặc trên '+(HEROES[other[0]]?.name||other[0]),'d08-tip-enhance');
    else {
      const preview=nlItemApi.equip(game,heroId,String(uid),'preview:d09:'+heroId+':'+String(uid));
      if(preview.ok){const before=nlItemApi.bonuses(game,heroId),after=nlItemApi.bonuses(preview.state,heroId);
        section('So với trang bị đang mặc',Object.entries(api.statNames).filter(([k])=>!['weaponAtk','horseAtk'].includes(k)&&(before[k]||0)!==(after[k]||0)).map(([k,label])=>{const d=(after[k]||0)-(before[k]||0);return[label,(d>0?'+':'')+api.nativeNumber(d),d>0?'d09-positive':'d09-negative'];}));}
    }
  }
  if(row.effectRule?.setId)add('Bộ: '+(row.sourceGroup||row.effectRule.setId),'d08-tip-enhance');
 }else{
  add(detail.querySelector(':scope>small')?.textContent||'');
  add(detail.querySelector(':scope>p')?.textContent||'','d08-tip-description');
 }
 const binding=img?.dataset.artBinding;
 if(binding)add(({representative:'Ảnh đại diện cùng nhóm','generated-category':'Ảnh đại diện cùng nhóm','source-id':'Ảnh nguồn theo ID','source-crosswalk':'Ảnh nguồn đối chiếu','source-shared':'Ảnh nguồn dùng chung'})[binding]||'Ảnh minh họa dự án','d08-tip-source');
 add(card.matches('.d09-tile')?'Bấm icon để chọn · So sánh và rèn luyện ngay tại kho':card.matches('.nlh-gear-art-slot,.nli-slot')?'Bấm ô để lọc trang bị cùng loại':'Chi tiết và thao tác trong cửa sổ vật phẩm','d08-tip-source');
 document.body.append(tooltip);d08Tip=tooltip;d08Anchor=card;card.setAttribute('aria-describedby',tooltip.id);d08Position();
}
document.addEventListener('pointerover',e=>{const card=e.target.closest?.(d08Selector);if(card)d08Show(card);},true);
document.addEventListener('pointerout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);
document.addEventListener('focusin',e=>{const card=e.target.closest?.(d08Selector);if(card)d08Show(card);else d08Close();},true);
document.addEventListener('focusout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);
document.addEventListener('click',d08Close,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')d08Close();},true);
window.addEventListener('resize',d08Close);document.addEventListener('scroll',d08Close,true);

// R5: independent read-only presentation windows; executable controls remain native.
let e04R5ReadDialog=null;
// E04 B05-R1: the source hero skill descriptor remains the only authority.
// This window is presentation-only and never clones an executable control.
function e04B05Build(source,body,dialog){
 const root=source.closest('.nlh-root'),id=root?.dataset.heroId||'';
 const panel=source.querySelector('.nlh-feature-panel');
 if(!root||!id||!panel)return false;
 const skillName=panel.querySelector(':scope>b')?.textContent?.trim()||'Chiến pháp';
 const heroName=root.querySelector('.nlh-art-identity h2')?.textContent?.trim()||id;
 const identity=root.querySelector('.nlh-kicker')?.textContent?.trim()||'';
 const description=panel.querySelector('.nlh-copy')?.textContent?.trim()||'';
 const remaining=[...panel.querySelectorAll('p')].filter(p=>!p.matches('.nlh-copy')).map(p=>p.textContent.trim()).filter(Boolean);
 const art=window.__NL_HERO_SHOWCASE_ART__?.(id)||{};
 const artSource=art.character||art.portrait||art.splash||'';
 dialog.classList.add('e04-b05-skill');
 dialog.dataset.e04B05HeroId=id;
 body.classList.add('e04-b05-layout');
 const scene=document.createElement('aside');scene.className='e04-b05-scene';
 scene.setAttribute('aria-label','Tranh võ tướng');
 const corona=document.createElement('div');corona.className='e04-b05-corona';corona.setAttribute('aria-hidden','true');
 scene.append(corona);
 if(artSource){
  const back=document.createElement('img');back.className='e04-b05-softback';back.src=artSource;back.alt='';back.setAttribute('aria-hidden','true');
  const image=document.createElement('img');image.className='e04-b05-art';image.src=artSource;
  image.alt='Tranh gốc '+heroName;image.dataset.e04B05Art='1';image.dataset.e04B05HeroId=id;
  scene.append(back,image);
 }else{
  const missing=document.createElement('span');missing.className='e04-b05-no-art';
  missing.textContent='Chưa có ảnh đúng ID';scene.append(missing);
 }
 const namePlate=document.createElement('div');namePlate.className='e04-b05-nameplate';
 const name=document.createElement('strong');name.textContent=heroName;namePlate.append(name);
 if(identity){const faction=document.createElement('small');faction.textContent=identity;namePlate.append(faction);}
 scene.append(namePlate);
 const details=document.createElement('section');details.className='e04-b05-dossier';
 const eyebrow=document.createElement('span');eyebrow.className='e04-b05-eyebrow';eyebrow.textContent='CHIẾN PHÁP CỦA VÕ TƯỚNG';
 const title=document.createElement('h3');title.className='e04-b05-title';title.textContent=skillName;title.dataset.e04B05SkillName='1';
 const line=document.createElement('div');line.className='e04-b05-rule';line.setAttribute('aria-hidden','true');
 const sourceLabel=document.createElement('h4');sourceLabel.textContent='Mô tả chiến pháp đang áp dụng';
 details.append(eyebrow,title,line,sourceLabel);
 const text=document.createElement('p');text.className='e04-b05-description';text.dataset.e04B05Description='1';
 // Keep the native descriptor byte-for-byte in textContent; emphasis is purely visual.
 const sourceText=description||'Chưa có mô tả chi tiết trong dữ liệu đang áp dụng.';
 const emphasis=/\[[^\]\r\n]{1,24}\]|\d+(?:[.,]\d+)?(?:\s*%)?/g;
 let from=0;
 for(const match of sourceText.matchAll(emphasis)){
  if(match.index>from)text.append(document.createTextNode(sourceText.slice(from,match.index)));
  const token=document.createElement('strong');token.className=match[0][0]==='['?'e04-b05-source-tag':'e04-b05-metric';
  token.textContent=match[0];text.append(token);from=match.index+match[0].length;
 }
 if(from<sourceText.length)text.append(document.createTextNode(sourceText.slice(from)));
 if(!text.hasChildNodes())text.textContent=sourceText;
 details.append(text);
 if(remaining.length){
  const notes=document.createElement('section');notes.className='e04-b05-notes';
  const subtitle=document.createElement('h4');subtitle.textContent='Tiến trình và ghi chú';notes.append(subtitle);
  for(const note of remaining){const p=document.createElement('p');p.textContent=note;notes.append(p);}
  details.append(notes);
 }
 const foot=document.createElement('small');foot.className='e04-b05-footnote';
 foot.textContent='Thông tin theo dữ liệu chiến pháp hiện tại · Chỉ xem, không thay đổi tướng hay giao dịch.';
 details.append(foot);
 body.append(scene,details);
 return true;
}
function e04R5Show(title,source,loadout=false){
 if(!source?.isConnected)return;
 if(e04R5ReadDialog?.open)e04R5ReadDialog.close();
 const dialog=document.createElement('dialog');dialog.className='e04-r5-read';dialog.setAttribute('aria-label',title);
 const heading=document.createElement('header'),h=document.createElement('h2'),close=document.createElement('button');
 h.textContent=title;close.type='button';close.textContent='Đóng ✕';heading.append(h,close);
 const body=document.createElement('div');body.className='e04-r5-read-body';
 if(title==='Chiến pháp'&&!loadout&&e04B05Build(source,body,dialog)){
  // B05 uses the exact native descriptor; no duplicate gameplay/action controls.
 }else if(loadout){
  const slots=source.querySelector('.nli-slots');
  if(slots){const grid=document.createElement('div');grid.className='e04-r5-slots';
   for(const slot of slots.children){const card=slot.cloneNode(true);card.removeAttribute('id');grid.append(card);}body.append(grid);}
  for(const el of source.querySelectorAll('.nli-total,.nli-sets')){const p=document.createElement('p');p.textContent=el.textContent;body.append(p);}
 }else{
  const copy=source.cloneNode(true);
  for(const el of copy.querySelectorAll('button,input,select,textarea,summary,script,style,.e04-r5-info,.nlh-detail-pager')){
   if(el.matches('button')&&el.querySelector('b,small')){const p=document.createElement('p');p.textContent=el.textContent;el.replaceWith(p);}else el.remove();
  }
  for(const el of copy.querySelectorAll('[id],[style],[hidden],[aria-hidden],details')){
   el.removeAttribute('id');el.removeAttribute('style');el.removeAttribute('hidden');el.removeAttribute('aria-hidden');if(el.matches('details'))el.open=true;
  }
  copy.removeAttribute('id');copy.removeAttribute('style');
  // Preserve all readable rows, including bold labels and values in grids,
  // without mounting duplicated controls, source IDs or action attributes.
  const blocks=new Set(['H2','H3','H4','P','LI','TD','TH','DT','DD']);
  function addText(value,heading=false){const valueText=value.trim();if(!valueText)return;const p=document.createElement(heading?'h3':'p');p.textContent=valueText;body.append(p);}
  function walk(node){
   if(node.nodeType===3){addText(node.textContent);return;}
   if(node.nodeType!==1)return;
   if(blocks.has(node.tagName)){addText(node.textContent,/^H[234]$/.test(node.tagName));return;}
   const nested=Array.from(node.children).some(c=>blocks.has(c.tagName)||c.querySelector('p,li,td,th,h2,h3,h4,dt,dd'));
   if(!nested){addText(node.textContent);return;}
   for(const child of node.childNodes)walk(child);
  }
  walk(copy);
 }
 dialog.append(heading,body);
 document.body.append(dialog);e04R5ReadDialog=dialog;
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.remove();if(e04R5ReadDialog===dialog)e04R5ReadDialog=null;},{once:true});
 dialog.showModal();close.focus();
}
function e04R5Loadout(panel){
 if(innerWidth<1000)return;
 if(!panel.querySelector('.nli-slots'))return;
 panel.dataset.e04R5List='1';
 if(panel.querySelector(':scope>.e04-r5-loadout-open'))return;
 const button=document.createElement('button');button.type='button';button.className='e04-r5-loadout-open';button.textContent='Bộ trang bị đang dùng · 7 vị trí';
 button.addEventListener('click',()=>e04R5Show('Bộ trang bị đang dùng',panel,true));
 const heading=panel.querySelector(':scope>.nli-heading');if(heading)heading.after(button);else panel.prepend(button);
}
function e04R5InfoButtons(app){
 if(innerWidth<1000)return;
 const targets=[];
 const root=app.querySelector('#view .nlh-root');
 if(root&&root.dataset.premiumSystem==='hero'){
  const details=Array.from(root.querySelectorAll('details.nlh-hero-skill-details'));
  const skill=root.querySelector('.nlh-overview-skill')||details.find(d=>/Chi tiết chiến pháp/i.test(d.querySelector('summary')?.textContent||''));
  if(skill&&!skill.querySelector('[data-nlh-action=skillDetail]'))targets.push([skill,'Chiến pháp']);
 }
 if(root&&['inheritance','destiny'].includes(root.dataset.premiumSystem)){
  const source=root.querySelector('.nlh-main-body');if(source)targets.push([source,root.dataset.premiumSystem==='inheritance'?'Ấn Kế Thừa':'Mệnh Cách']);
 }
 const enemy=app.querySelector('#view .chapter-panel .nl-enemy-intel');
 if(enemy&&enemy.getClientRects().length)targets.push([enemy,'Trinh sát địch']);
 for(const [source,title] of targets){
  if(source.previousElementSibling?.matches('.e04-r5-info')||source.querySelector(':scope>.e04-r5-info'))continue;
  const btn=document.createElement('button');btn.type='button';btn.className='e04-r5-info';btn.textContent='Mở thông tin: '+title;
  btn.addEventListener('click',()=>e04R5Show(title,source));
  if(source===enemy){source.classList.add('e04-r6-enemy');source.append(btn);}
  else if(source.matches('.nlh-overview-skill'))source.append(btn);
  else source.before(btn);
 }
}

// Observe only actual inventory/detail view mutations; dock/HUD class
// changes and battle animation no longer request an inventory scan.
const e04ItemObserver=new MutationObserver(records=>{
 const relevant='.nli-panel,.nli-items-panel,.nlh-root,.chapter-panel';
 if(records.some(r=>r.target.id==='view'||r.target.closest?.(relevant)||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(relevant)||n.querySelector?.(relevant)))))e04ItemSchedule();
});
e04ItemObserver.observe(document.getElementById('view'),{subtree:true,childList:true});
document.addEventListener('nl:screen-page-changed',e04ItemSchedule);
e04ItemSchedule();

// === end NL-ITEMS-V1 ===
