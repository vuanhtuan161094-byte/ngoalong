/* I04 staged transaction module. Not loaded by canonical build until acceptance.
 * Uses the existing inventory engine and nlItemsV1 receipts, never a new inventory.
 * Runtime data is an explicit projection of locked design 23d5cac. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.NLI04=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const safe=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
 const idOk=x=>typeof x==='string'&&x.length>0&&x.length<=160&&!['__proto__','prototype','constructor'].includes(x);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const requireOk=(ok,code)=>{if(!ok){const e=Error(code);e.code=code;throw e;}};
 const fail=(state,code)=>({ok:false,duplicate:false,state,code});
 function periods(now){
  requireOk(safe(now),'INVALID_CLOCK');const t=new Date(now);requireOk(Number.isFinite(t.getTime()),'INVALID_CLOCK');
  const stamp=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const day=stamp(t);t.setHours(0,0,0,0);t.setDate(t.getDate()-((t.getDay()+6)%7));return {day,week:stamp(t)};
 }
 function createModule(pack,rules,locked,inventoryFactory){
  requireOk(locked?.classification==='SIMULATED_DESIGN_CANDIDATE'&&Object.keys(locked.gear).length===299&&Object.keys(locked.items).length===667&&locked.recipes.length===9,'I04_DESIGN_DRIFT');
  requireOk(locked.quota.gearWins===10&&locked.quota.gearWeekly===1&&locked.quota.itemWins===3&&locked.quota.itemDaily===3,'I04_QUOTA_DRIFT');
  const catalog=inventoryFactory.validateCatalogue(pack),native=inventoryFactory.createModule(pack,rules);
  const recipes=new Map(locked.recipes.map(x=>[x.id,x])),salvage=new Map(locked.salvage.map(x=>[x.id,x]));
  requireOk(recipes.size===9&&salvage.size===2,'I04_RECIPE_DRIFT');
  function active(id,category){const row=catalog[id];requireOk(row?.integration==='PLAYABLE'&&(!category||row.category===category),'I04_ITEM_NOT_ACTIVE');return row;}
  function directSilver(row){const e=row.effectRule||{};return e.kind==='GRANT_RESOURCE'&&e.resource==='silver'?e.amount:e.kind==='OPEN_BUNDLE'?(e.resources?.silver||0):0;}
  for(const [id,q] of Object.entries(locked.gear)){const row=active(id,'equipment');requireOk(row.acquisitionRule?.kind==='AUTHORIZED_REWARD_ONLY'&&safe(q.commander,10)&&q.commander<=440&&safe(q.silver,1000),'I04_GEAR_ROUTE_DRIFT');}
  for(const [id,q] of Object.entries(locked.items)){const row=active(id);requireOk(row.category!=='equipment'&&safe(q.tier,1)&&q.commander===10*q.tier&&q.silver===500+250*q.tier&&safe(directSilver(row))&&q.silver>directSilver(row),'I04_ITEM_ROUTE_DRIFT');}
  const recipeEngines=new Map();
  for(const [id,q] of recipes){
   const from=active(q.inputGear,'equipment'),to=active(q.outputGear,'equipment');
   requireOk(from.slot===to.slot&&from.mobileEnhancement&&to.mobileEnhancement&&to.displayedLevel===q.commander&&to.displayedLevel>from.displayedLevel,'I04_RECIPE_SOURCE_DRIFT');
   requireOk(q.materials.length>0&&new Set(q.materials.map(x=>x.id)).size===q.materials.length,'I04_RECIPE_MATERIAL_DRIFT');
   for(const m of q.materials){active(m.id,'material');requireOk(safe(m.quantity,1),'I04_BAD_QUANTITY');}
  }
  for(const [id,q] of salvage){const row=active(id,'material');requireOk(q.silver===950&&row.acquisitionRule?.shopCost?.silver>q.silver,'I04_SALVAGE_DRIFT');}
  function stateCheck(g){requireOk(g?.version===5&&g.nlItemsV1&&safe(g.nlItemsV1.serial)&&Array.isArray(g.items)&&g.gear&&g.nlItemsV1.stacks&&g.nlItemsV1.receipts,'I04_SAVE_REQUIRED');native.validateState(g);}
  function quota(g,now){
   const {day,week}=periods(now),z=g.nlItemsV1?.i04||{};
   // Existing training ledger is authoritative; replay cannot add wins. A
   // backward system clock never resets a later quota into an earlier period.
   requireOk(!(z.day>day||z.week>week),'I04_CLOCK_ROLLBACK');
   const daily=g.nlContentC?.trainingDaily;
   return {day,week,wins:daily?.day===day&&safe(daily.wins)?Math.min(10,daily.wins):0,
    gear:z.week===week?(safe(z.gear)?z.gear:1):0,items:z.day===day?(safe(z.items)?z.items:3):0};
  }
  function existing(g,receipt,payload){
   requireOk(idOk(receipt),'RECEIPT_REQUIRED');const signature=JSON.stringify(payload),prior=g.nlItemsV1.receipts[receipt];
   if(own(g.nlItemsV1.receipts,receipt)){requireOk(prior===signature,'RECEIPT_CONFLICT');return {signature,duplicate:true};}
   requireOk(!native.receiptRetired(g.nlItemsV1,receipt),'RECEIPT_RETIRED');
   requireOk(Object.keys(g.nlItemsV1.receipts).length<rules.limits.receipts,'RECEIPT_CAPACITY');return {signature,duplicate:false};
  }
  function commander(g){return Math.max(10,Math.min(440,safe(g.nlContentC?.mobileCommanderLevel)?g.nlContentC.mobileCommanderLevel:10));}
  function choiceQuote(g,kind,id,now){
   try{stateCheck(g);requireOk(kind==='gear'||kind==='item','I04_CHOICE_KIND');const q=(kind==='gear'?locked.gear:locked.items)[id];requireOk(q&&own(kind==='gear'?locked.gear:locked.items,id),'I04_CHOICE_ID');
    const z=quota(g,now),need=kind==='gear'?10:3,used=kind==='gear'?z.gear:z.items,cap=kind==='gear'?1:3;
    const blocked=commander(g)<q.commander?'COMMANDER_LEVEL_REQUIRED':z.wins<need?'ELIGIBLE_WINS_REQUIRED':used>=cap?'I04_QUOTA_REACHED':!safe(g.silver)||g.silver<q.silver?'INSUFFICIENT_RESOURCES':null;
    return {ok:!blocked,code:blocked,id,kind,...q,wins:z.wins,requiredWins:need,used,cap,period:kind==='gear'?z.week:z.day,classification:locked.classification};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function choice(g,kind,id,receipt,now){
   try{stateCheck(g);const e=existing(g,receipt,['I04_CHOICE',kind,id]);if(e.duplicate)return {ok:true,duplicate:true,state:g};
    const q=choiceQuote(g,kind,id,now);requireOk(q.ok,q.code);const z=quota(g,now),next=copy(g);next.silver-=q.silver;
    requireOk(next.nlItemsV1.serial<Number.MAX_SAFE_INTEGER-1000,'SERIAL_OVERFLOW');
    const result=native.grant(next,[{id,quantity:1}],receipt);requireOk(result.ok&&!result.duplicate,result.code||'I04_GRANT_FAILED');
    const out=result.state,m=out.nlItemsV1;m.receipts[receipt]=e.signature;
    m.i04={day:z.day,week:z.week,gear:z.gear+(kind==='gear'?1:0),items:z.items+(kind==='item'?1:0)};
    return {ok:true,duplicate:false,state:out,detail:{...q,...result.detail}};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function recipeEngine(id){
   if(!recipeEngines.has(id)){
    const q=recipes.get(id);requireOk(q,'I04_RECIPE_ID');
    // A separate alternate route, never overwrite the canonical forward edge.
    const routePack={...pack,equipment:pack.equipment.map(row=>row.id===q.inputGear?{...row,mobilePromotion:{to:q.outputGear,kind:id,materials:copy(q.materials)}}:row)};
    recipeEngines.set(id,inventoryFactory.createModule(routePack,rules));
   }return recipeEngines.get(id);
  }
  function recipeQuote(g,uid,id){
   try{stateCheck(g);const q=recipes.get(id);requireOk(q,'I04_RECIPE_ID');
    const item=g.items.find(x=>String(x.uid)===String(uid));requireOk(item?.base===q.inputGear,'I04_RECIPE_INPUT');
    const quote=recipeEngine(id).mobilePromoteQuote(g,uid);requireOk(quote&&quote.to===q.outputGear,'I04_RECIPE_INPUT');
    const blocked=commander(g)<quote.commander?'COMMANDER_LEVEL_REQUIRED':!safe(g.silver)||g.silver<quote.silver?'INSUFFICIENT_RESOURCES':quote.materials.some(x=>!safe(g.nlItemsV1.stacks[x.id]||0)||(g.nlItemsV1.stacks[x.id]||0)<x.quantity)?'INSUFFICIENT_MATERIAL':null;
    return {...quote,ok:!blocked,code:blocked,recipeId:id,uid,classification:q.classification};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function craft(g,uid,id,receipt){
   try{stateCheck(g);const e=existing(g,receipt,['I04_CRAFT',String(uid),id]);if(e.duplicate)return {ok:true,duplicate:true,state:g};
    const q=recipeQuote(g,uid,id);requireOk(q.ok,q.code);
    const result=recipeEngine(id).mobilePromote(g,uid,receipt);requireOk(result.ok&&!result.duplicate,result.code||'I04_CRAFT_FAILED');
    result.state.nlItemsV1.receipts[receipt]=e.signature;return {...result,detail:{...result.detail,recipeId:id,classification:q.classification}};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function salvageBox(g,id,receipt){
   try{stateCheck(g);const e=existing(g,receipt,['I04_SALVAGE',id]);if(e.duplicate)return {ok:true,duplicate:true,state:g};const q=salvage.get(id);requireOk(q,'I04_SALVAGE_ID');
    const next=copy(g),m=next.nlItemsV1;requireOk(safe(m.stacks[id],1),'OUT_OF_STOCK');requireOk(safe(next.silver)&&safe(next.silver+q.silver),'RESOURCE_OVERFLOW');
    if(--m.stacks[id]===0)delete m.stacks[id];next.silver+=q.silver;m.receipts[receipt]=e.signature;return {ok:true,duplicate:false,state:next,detail:{id,silver:q.silver,classification:'SIMULATED_OPTIONAL_SALVAGE'}};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  // Recover the existing metal-and-mineral fallback for three exchange
  // outputs displaced by the exact exchange chain. The same existing
  // simulated mapping, 1 item -> 1 temperingStone, feeds the weapon wallet.
  // res_62 is the exact source identity; transfer is 1:1, never a new grant.
  const contextualIds=new Set(['mobile-vng-item-mat_26','mobile-vng-item-mat_27','mobile-vng-item-mat_28','mobile-vng-resource-res_62']);
  function contextualQuote(g,id,quantity=1){
   try{stateCheck(g);requireOk(contextualIds.has(id),'I04_CONTEXT_ID');active(id,'material');
    requireOk(safe(quantity,1)&&quantity<=999,'I04_BAD_QUANTITY');
    const balance=g.heroDevelopment?.materials?.temperingStone??0,have=g.nlItemsV1.stacks[id]??0;
    const code=!safe(have)||have<quantity?'OUT_OF_STOCK':!safe(balance)||!safe(balance+quantity)?'RESOURCE_OVERFLOW':null;
    return {ok:!code,code,id,quantity,output:'heroDevelopment.materials.temperingStone',amount:quantity,
      classification:id==='mobile-vng-resource-res_62'?'EXACT_IDENTITY_TRANSFER':'SIMULATED_EXISTING_MINERAL_ADAPTER'};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function transferMaterial(g,id,quantity,receipt){
   try{stateCheck(g);const e=existing(g,receipt,['I04_CONTEXT',id,quantity]);if(e.duplicate)return {ok:true,duplicate:true,state:g};
    const q=contextualQuote(g,id,quantity);requireOk(q.ok,q.code);
    const next=copy(g),m=next.nlItemsV1;next.heroDevelopment=next.heroDevelopment||{};next.heroDevelopment.materials=next.heroDevelopment.materials||{};
    m.stacks[id]-=quantity;if(m.stacks[id]===0)delete m.stacks[id];
    next.heroDevelopment.materials.temperingStone=(next.heroDevelopment.materials.temperingStone??0)+quantity;
    m.receipts[receipt]=e.signature;return {ok:true,duplicate:false,state:next,detail:q};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  // res_3 is the existing exact Chiến Công identity. Move owned units
  // into the established campaign merit wallet; never create a second wallet.
  const meritId='mobile-vng-resource-res_3';
  function meritQuote(g,quantity=1){
   try{stateCheck(g);active(meritId,'material');requireOk(safe(quantity,1)&&quantity<=999,'I04_BAD_QUANTITY');
    const have=g.nlItemsV1.stacks[meritId]??0,balance=g.nlClassicA?.merit??0;
    const code=!safe(have)||have<quantity?'OUT_OF_STOCK':!safe(balance)||!safe(balance+quantity)||balance+quantity>1000000000?'RESOURCE_OVERFLOW':null;
    return {ok:!code,code,id:meritId,quantity,amount:quantity,classification:'EXACT_IDENTITY_TRANSFER'};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  function transferMerit(g,quantity,receipt){
   try{stateCheck(g);const e=existing(g,receipt,['I04_MERIT',meritId,quantity]);if(e.duplicate)return {ok:true,duplicate:true,state:g};
    const q=meritQuote(g,quantity);requireOk(q.ok,q.code);
    const next=copy(g),m=next.nlItemsV1;next.nlClassicA=next.nlClassicA||{};
    m.stacks[meritId]-=quantity;if(m.stacks[meritId]===0)delete m.stacks[meritId];
    next.nlClassicA.merit=(next.nlClassicA.merit??0)+quantity;
    m.receipts[receipt]=e.signature;return {ok:true,duplicate:false,state:next,detail:q};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  // Delegate production and exchange to the native city engine. Its own
  // receiptIndex remains authoritative; this wrapper rejects a conflicting
  // intent before the engine can treat it as a duplicate. Preview is detached.
  function cityAction(g,cityEngine,input){
   try{stateCheck(g);requireOk(cityEngine&&typeof cityEngine.act==='function'&&input&&idOk(input.actionId),'I04_CITY_INTENT');
    const prior=g.nlCity?.receiptIndex?.[input.actionId];
    if(prior){requireOk(prior.kind===input.kind&&prior.id===input.id&&(!input.operationId||prior.operationId===input.operationId||prior.job?.operationId===input.operationId||prior.i04OperationId===input.operationId),'RECEIPT_CONFLICT');return {ok:true,duplicate:true,state:g,detail:copy(prior)};}
    const next=copy(g),detail=cityEngine.act(next,input);requireOk(detail?.ok&&!detail.duplicate,detail?.code||'I04_CITY_FAILED');
    if(input.operationId)next.nlCity.receiptIndex[input.actionId].i04OperationId=input.operationId;
    return {ok:true,duplicate:false,state:next,detail};
   }catch(e){return fail(g,e.code||'INVALID_OPERATION');}
  }
  // Read-only inventory of contextual consumers; unresolved IDs are reported,
  // never given a generic conversion or unauthorized reward.
  function contextualAudit(registered=[]){
   const links=new Map();const add=(id,route)=>{if(!links.has(id))links.set(id,new Set());links.get(id).add(route);};
   for(const row of pack.equipment){
    for(const m of row.mobilePromotion?.materials||[])add(m.id,'native-promotion');
    for(const m of row.acquisitionRule?.shopMaterials||[])add(m.id,'native-equipment-shop:'+row.id);
   }
   // Exact existing consumers confirmed against engine.js and Content C.
   add('mobile-vng-resource-res_3','i04-native-merit-wallet-transfer');
   add('mobile-vng-resource-res_16','native-mobile-reinforce');
   add('mobile-vng-resource-res_62','native-mobile-refine');
   for(const key of ['mat_63','mat_73','mat_74','mat_75','mat_76','mat_77'])add('mobile-vng-item-'+key,key==='mat_63'?'native-elite-unlock-upgrade':'native-elite-skill-upgrade');
   for(const key of ['mat_26','mat_27','mat_28'])add('mobile-vng-item-'+key,'i04-existing-simulated-mineral-adapter');
   add('mobile-vng-resource-res_62','i04-special-weapon-material-transfer');
   for(const q of recipes.values())for(const m of q.materials)add(m.id,q.id);
   for(const row of pack.items){if(row.sourceGift)add(row.id,'native-beauty-gift');if(row.sourceReset)add(row.id,'native-hero-reset');if(row.sourceTypedRoute==='elite-reset-token')add(row.id,'native-elite-reset');if(row.sourceTypedRoute==='hero-reset-token')add(row.id,'native-hero-reset');if(row.sourceCraftTargets?.length)add(row.id,'native-craft-target');}
   add('mobile-vng-item-res_125','native-key-box-1233');for(const id of salvage.keys())add(id,'i04-optional-salvage');
   for(const row of registered){if(idOk(row?.id)&&catalog[row.id]?.integration==='PLAYABLE'&&idOk(row.route))add(row.id,row.route);}
   const rows=pack.items.filter(x=>x.integration==='PLAYABLE'&&x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&!x.effectRule).map(x=>({id:x.id,name:x.name,consumers:[...(links.get(x.id)||[])].sort()}));
   return {total:rows.length,bound:rows.filter(x=>x.consumers.length).length,unresolved:rows.filter(x=>!x.consumers.length),rows};
  }
  return Object.freeze({choiceQuote,choice,recipeQuote,craft,salvageBox,contextualQuote,transferMaterial,meritQuote,transferMerit,cityAction,contextualAudit,quota,periods});
 }
 return {createModule,periods};
});
