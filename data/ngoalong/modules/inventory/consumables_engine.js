/* Muu Dinh Tam Quoc - Group04 item actions, no DOM/save/global dependency.
 * Source names/groups are Wiki references. Effects/recipes are original game rules.
 * Uses the same nlItemsV1 receipt ledger as Group04's equipment engine.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NLItemConsumables=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const RESOURCE=new Set(['silver','gold','iron','grain','prestige']);
  const WEEKLY_TASKS=Object.freeze([
    {id:'battle',name:'Thắng 5 trận',target:5,reward:{silver:1600,grain:450}},
    {id:'upgrade',name:'Nâng 2 công trình',target:2,reward:{silver:1200,prestige:35}},
    {id:'train',name:'Huấn luyện 6 lần',target:6,reward:{grain:900,iron:250}},
    {id:'recruit',name:'Chiêu mộ 1 tướng',target:1,reward:{silver:900,prestige:25}},
    {id:'patrol',name:'Tuần tra 4 lần',target:4,reward:{grain:800,iron:180}}
  ]);
  const WEEKLY_TASK_BY_ID=new Map(WEEKLY_TASKS.map(row=>[row.id,row]));
  function weeklyPeriod(at=Date.now()){
    const d=new Date(at);if(!Number.isFinite(d.getTime()))return null;
    d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const safe=n=>Number.isSafeInteger(n)&&n>=0;
  const goodId=id=>typeof id==='string'&&id.length>0&&id.length<=160&&!['__proto__','prototype','constructor'].includes(id);
  const copy=o=>JSON.parse(JSON.stringify(o));
  const error=code=>{const e=new Error(code);e.code=code;throw e};
  const requireOk=(ok,code)=>{if(!ok)error(code)};
  function validatePack(pack,config){
    requireOk(pack&&Array.isArray(pack.items),'BAD_CATALOGUE');
    requireOk(config&&safe(config.limits?.stacksKinds)&&
      safe(config.limits?.quantityEach)&&safe(config.limits?.receipts),'BAD_CONFIG');
    const lookup=Object.create(null);
    for(const row of pack.items){
      requireOk(row&&goodId(row.id)&&!own(lookup,row.id),'INVALID_OR_DUPLICATE_ITEM_ID');
      requireOk(row.integration==='PLAYABLE'||row.integration==='REFERENCE_ONLY','BAD_INTEGRATION');
      const mobileSourceMaterial=row.provenance?.classification==='SOURCE_EXACT'&&
        row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&
        ['MOBILE_DROP','SOURCE_CURRENCY'].includes(row.acquisitionRule?.kind)&&
        row.category==='material'&&row.effectRule==null;
      const mobileExchange=row.provenance?.classification==='SOURCE_EXACT'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&row.category==='material'&&(row.acquisitionRule?.kind==='MATERIAL_EXCHANGE'||row.acquisitionRule?.kind==='SHOP'&&row.acquisitionRule?.classification==='SIMULATED_FALLBACK')&&(row.effectRule==null||row.effectRule.kind==='CRAFT_REAGENT');
      const mobileSourceBundle=row.provenance?.classification==='SOURCE_EXACT'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&row.category==='consumable'&&['OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE','SOURCE_EVENT_COLLECTION','COMPLETE_WEEKLY_TASK','DIVORCE_BEAUTY'].includes(row.effectRule?.kind)&&row.acquisitionRule?.classification==='SIMULATED_FALLBACK';
      requireOk(['VERIFIED','SIMULATED','SOURCE_EXACT'].includes(row.provenance?.classification),'BAD_PROVENANCE');
      if(row.integration==='REFERENCE_ONLY'){
        requireOk(row.effectRule==null,'REFERENCE_EFFECT_FORBIDDEN');
      }else{
        requireOk(row.provenance.classification==='SIMULATED'||mobileSourceMaterial||mobileSourceBundle||mobileExchange,'ACTIVE_NOT_PROJECT_ORIGINAL');
        requireOk(row.category==='consumable'||row.category==='material','BAD_PLAYABLE_KIND');
        if(row.category==='consumable')requireOk(row.effectRule&&
          ['GRANT_RESOURCE','OPEN_BUNDLE','OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE','SOURCE_EVENT_COLLECTION','COMPLETE_WEEKLY_TASK','TRAIN_HERO_XP','DIVORCE_BEAUTY'].includes(row.effectRule.kind),'BAD_CONSUMABLE_RULE');
        else if(!mobileSourceMaterial&&!mobileExchange)requireOk(row.effectRule?.kind==='CRAFT_REAGENT'||
          row.effectRule?.kind==='REFINEMENT_REAGENT'||(row.id==='nl-v3-rebirth-pill'&&row.effectRule?.kind==='HERO_REBIRTH_REAGENT'),'BAD_MATERIAL_RULE');
      }
      lookup[row.id]=row;
    }
    for(const row of pack.items){
      const rule=row.effectRule;
      if(row.integration==='PLAYABLE'&&rule?.kind==='COMPLETE_WEEKLY_TASK'){
        requireOk(row.category==='consumable'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&
          row.provenance?.classification==='SOURCE_EXACT'&&rule.classification==='SIMULATED_WEEKLY_TASK_SKIP'&&
          Array.isArray(rule.taskOptions)&&rule.taskOptions.length>0,'INVALID_WEEKLY_TASK_TOKEN');
        requireOk(new Set(rule.taskOptions).size===rule.taskOptions.length&&
          rule.taskOptions.every(id=>WEEKLY_TASK_BY_ID.has(id)),'INVALID_WEEKLY_TASK_OPTIONS');
      }
      if(row.integration==='PLAYABLE'&&rule?.kind==='DIVORCE_BEAUTY'){
        requireOk(row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&row.sourceId==='res_101'&&
          row.category==='consumable'&&row.provenance?.classification==='SOURCE_EXACT'&&
          row.sourceDesc?.includes('hoàn trả 100% quà')&&
          rule.classification==='SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET',
          'INVALID_DIVORCE_BEAUTY_TOKEN');
      }
      if(row.integration==='PLAYABLE'&&['OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE'].includes(rule?.kind)){
        requireOk(Array.isArray(rule.outputs)&&rule.outputs.length>0&&rule.outputs.length<=64,'INVALID_SOURCE_BUNDLE');
        if(rule.kind==='SOURCE_CHOICE_EXCHANGE')requireOk(rule.outputs.length>=2&&String(rule.classification||'').startsWith('SIMULATED_'),'INVALID_SOURCE_EXCHANGE');
        if(rule.skipOwnedAvatars)requireOk(rule.kind==='OPEN_SOURCE_BUNDLE'&&rule.outputs.some(x=>x.wallet==='avatar'),'INVALID_SOURCE_AVATAR_REPEAT_POLICY');
        for(const output of rule.outputs){
          requireOk(output&&goodId(output.name)&&safe(output.qty)&&output.qty>0&&
            ['awakening','science','tripod','book-exp','horse-points','weapon-core','destiny-jade','stack','seal-credit','blank','commander-xp','silver','grain','gold','prestige','merit','hero-soul','orders','reserve','book-fragment','tempering-stone','hero-gem','child-manual','tiger-token','beauty-pendant','mobile-ngoc','avatar','elite-speedup','equipment-lottery'].includes(output.wallet),
            'INVALID_SOURCE_BUNDLE_OUTPUT');
          if(output.maxQty!==undefined)requireOk(safe(output.maxQty)&&output.maxQty>=output.qty&&output.maxQty<=100000000&&
            ['commander-xp','silver','gold'].includes(output.wallet),'INVALID_SOURCE_BUNDLE_RANGE');
          if(output.wallet==='stack')requireOk(goodId(output.itemId)&&own(lookup,output.itemId)&&lookup[output.itemId].integration==='PLAYABLE','INVALID_SOURCE_BUNDLE_STACK');
          if(output.wallet==='mobile-ngoc')requireOk(output.itemId==='mobile-vng-resource-res_16','INVALID_MOBILE_NGOC_TARGET');
          if(output.wallet==='equipment-lottery')requireOk(output.qty===1&&[5,6,7].includes(output.quality)&&Number.isFinite(output.chance)&&output.chance>0&&output.chance<=1&&safe(output.consolationSilver)&&Array.isArray(pack.equipment)&&pack.equipment.some(x=>x.integration==='PLAYABLE'&&x.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&Number(x.sourceQuality)===output.quality),'INVALID_EQUIPMENT_LOTTERY');
          if(output.wallet==='avatar')requireOk(output.qty===1&&goodId(output.avatarId),'INVALID_AVATAR_REWARD');
        }
      }
      if(row.integration!=='PLAYABLE'||rule?.kind!=='SOURCE_EVENT_COLLECTION')continue;
      requireOk(row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&row.provenance?.classification==='SOURCE_EXACT'&&
        rule.rewardClassification==='SIMULATED_EVENT_REWARD'&&rule.acquisitionClassification==='SIMULATED_EVENT_MERCHANT'&&
        goodId(rule.collectionId)&&goodId(rule.collectionName)&&Array.isArray(rule.members)&&rule.members.length>=2&&
        rule.members.includes(row.id)&&Array.isArray(rule.outputs)&&rule.outputs.length>0,'INVALID_SOURCE_EVENT_COLLECTION');
      for(const memberId of rule.members){
        const member=lookup[memberId],other=member?.effectRule;
        requireOk(member?.integration==='PLAYABLE'&&member.category==='consumable'&&member.sourceEdition===row.sourceEdition&&
          other?.kind==='SOURCE_EVENT_COLLECTION'&&other.collectionId===rule.collectionId&&
          JSON.stringify(other.members)===JSON.stringify(rule.members)&&JSON.stringify(other.outputs)===JSON.stringify(rule.outputs),
          'INCONSISTENT_SOURCE_EVENT_COLLECTION');
      }
      for(const output of rule.outputs)requireOk(safe(output.qty)&&output.qty>0&&goodId(output.name)&&
        ['silver','grain','gold'].includes(output.wallet),'INVALID_SOURCE_EVENT_REWARD');
    }
    return lookup;
  }
  function createModule(pack,config,inventoryApi=null){
    const items=validatePack(pack,config),limit=config.limits;
    const equipmentPool=quality=>(pack.equipment||[]).filter(row=>row.category==='equipment'&&row.integration==='PLAYABLE'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&Number(row.sourceQuality)===quality).sort((a,b)=>a.id.localeCompare(b.id));
    function get(id){
      requireOk(goodId(id)&&own(items,id),'UNKNOWN_ITEM');
      const row=items[id];
      requireOk(row.integration==='PLAYABLE','REFERENCE_ONLY');
      return row;
    }
    function advanceCommanderXp(c,earned){
      requireOk(c&&safe(earned),'INVALID_COMMANDER_XP');
      let level=Math.min(440,Math.max(10,safe(c.mobileCommanderLevel)?c.mobileCommanderLevel:10));
      let xp=safe(c.mobileCommanderXp)?c.mobileCommanderXp:0;
      requireOk(safe(xp+earned),'SOURCE_BUNDLE_OVERFLOW');xp+=earned;
      while(level<440&&xp>=100+5*level){xp-=100+5*level;level++;}
      c.mobileCommanderLevel=level;c.mobileCommanderXp=level===440?0:xp;
      return {level:c.mobileCommanderLevel,xp:c.mobileCommanderXp};
    }
    function execute(state,action,id,args,receipt,body){
      try{
        requireOk(state&&typeof state==='object'&&goodId(receipt),'RECEIPT_REQUIRED');
        const next=copy(state),m=next.nlItemsV1;
        requireOk(m&&typeof m.stacks==='object'&&!Array.isArray(m.stacks)&&
          typeof m.receipts==='object'&&!Array.isArray(m.receipts)&&
          safe(m.serial),'CORRUPT_ITEM_LEDGER');
        const fingerprint=JSON.stringify([action,id,args]);
        if(own(m.receipts,receipt)){
          requireOk(m.receipts[receipt]===fingerprint,'RECEIPT_CONFLICT');
          return {ok:true,duplicate:true,state,code:'ALREADY_SETTLED'};
        }
        const match=/^nli:ui:([1-9][0-9]*)(?::gear)?$/.exec(receipt),nonce=match?Number(match[1]):0;
        requireOk(!(safe(nonce)&&nonce>0&&safe(m.retiredUiThrough)&&nonce<=m.retiredUiThrough)&&!(m.archivedReceipts&&own(m.archivedReceipts,receipt)),'RECEIPT_RETIRED');
        requireOk(Object.keys(m.receipts).length<limit.receipts,'RECEIPT_LIMIT');
        const detail=body(next,m);
        m.receipts[receipt]=fingerprint;
        return {ok:true,duplicate:false,state:next,detail};
      }catch(e){
        return {ok:false,duplicate:false,state,code:e.code||'INVALID_OPERATION'};
      }
    }
    function debitStack(m,id,qty){
      requireOk(goodId(id)&&safe(qty)&&qty>=1,'INVALID_STACK_COST');
      const prior=m.stacks[id];
      requireOk(safe(prior)&&prior>=qty,'NOT_ENOUGH_ITEMS');
      if(prior===qty)delete m.stacks[id];else m.stacks[id]=prior-qty;
    }
    function addStack(m,id,qty){
      requireOk(safe(qty)&&qty>0,'INVALID_GRANT_QUANTITY');
      const row=get(id),stackLimit=safe(row.stackLimit)&&row.stackLimit>=limit.quantityEach?row.stackLimit:limit.quantityEach;
      const current=m.stacks[id]||0;
      requireOk(safe(current),'CORRUPT_STACK');
      requireOk(current+qty<=stackLimit,'STACK_CAPACITY');
      const keys=new Set(Object.keys(m.stacks).filter(k=>m.stacks[k]>0));
      keys.add(id);
      requireOk(keys.size<=limit.stacksKinds,'STACK_KIND_CAPACITY');
      m.stacks[id]=current+qty;
    }
    function addResource(next,name,qty){
      requireOk(RESOURCE.has(name)&&safe(qty),'INVALID_RESOURCE_REWARD');
      const old=next[name]||0;
      requireOk(safe(old)&&Number.isSafeInteger(old+qty),'RESOURCE_OVERFLOW');
      next[name]=old+qty;
    }
    function effectiveWeek(state,at=Date.now()){
      const current=weeklyPeriod(at),prior=state?.nlContentC?.weeklyCampaign?.weekKey;
      return current&&typeof prior==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(prior)&&prior>current?prior:current;
    }
    function ensureWeeklyCampaign(state,at){
      requireOk(state&&typeof state==='object','BAD_WEEKLY_STATE');
      if(!state.nlContentC||typeof state.nlContentC!=='object')state.nlContentC={};
      const key=effectiveWeek(state,at);requireOk(key,'BAD_WEEKLY_PERIOD');
      let week=state.nlContentC.weeklyCampaign;
      if(!week||week.weekKey!==key||typeof week!=='object'||Array.isArray(week))
        state.nlContentC.weeklyCampaign=week={weekKey:key,counts:{},claimed:[],skipped:[]};
      if(!week.counts||typeof week.counts!=='object'||Array.isArray(week.counts))week.counts={};
      if(!Array.isArray(week.claimed))week.claimed=[];
      if(!Array.isArray(week.skipped))week.skipped=[];
      return week;
    }
    function weeklyTasks(state,at=Date.now()){
      const key=effectiveWeek(state,at),stored=state?.nlContentC?.weeklyCampaign;
      const week=stored?.weekKey===key?stored:{counts:{},claimed:[],skipped:[]};
      return WEEKLY_TASKS.map(task=>({id:task.id,name:task.name,weekKey:key,target:task.target,
        progress:Math.min(task.target,safe(week.counts?.[task.id])?week.counts[task.id]:0),
        claimed:week.claimed?.includes(task.id)||false,skipped:week.skipped?.includes(task.id)||false,
        reward:{...task.reward},rewardClassification:'SIMULATED_WEEKLY_TASK_REWARD',
        complete:Math.min(task.target,safe(week.counts?.[task.id])?week.counts[task.id]:0)>=task.target}));
    }
    function recordWeeklyTask(state,id,quantity=1,at=Date.now()){
      try{
        requireOk(goodId(id)&&safe(quantity)&&quantity>0,'BAD_WEEKLY_PROGRESS');
        const task=WEEKLY_TASK_BY_ID.get(id);if(!task)return {ok:true,duplicate:true,state};
        const next=state,week=ensureWeeklyCampaign(next,at),prior=week.counts[id]||0;
        requireOk(safe(prior),'BAD_WEEKLY_PROGRESS');
        week.counts[id]=Math.min(task.target,prior+quantity);
        return {ok:true,duplicate:false,state:next,detail:{taskId:id,progress:week.counts[id],target:task.target}};
      }catch(e){return {ok:false,state,code:e.code||'BAD_WEEKLY_PROGRESS'};}
    }
    function claimWeeklyTask(state,id,receipt,at=Date.now()){
      const key=effectiveWeek(state,at);
      return execute(state,'CLAIM_WEEKLY_TASK',id,[key],receipt,(next)=>{
        const task=WEEKLY_TASK_BY_ID.get(id),week=ensureWeeklyCampaign(next,at);
        requireOk(task,'UNKNOWN_WEEKLY_TASK');
        requireOk(!week.claimed.includes(id),'WEEKLY_TASK_ALREADY_CLAIMED');
        requireOk((week.counts[id]||0)>=task.target,'WEEKLY_TASK_INCOMPLETE');
        for(const [resource,amount] of Object.entries(task.reward))addResource(next,resource,amount);
        week.claimed.push(id);
        return {taskId:id,reward:{...task.reward},classification:'SIMULATED_WEEKLY_TASK_REWARD'};
      });
    }
    function completeWeeklyTask(state,id,option,receipt,at=Date.now()){
      const key=effectiveWeek(state,at);
      return execute(state,'COMPLETE_WEEKLY_TASK',id,[option,key],receipt,(next,m)=>{
        const row=get(id),rule=row.effectRule;
        requireOk(row.category==='consumable'&&rule?.kind==='COMPLETE_WEEKLY_TASK'&&
          Number.isSafeInteger(option)&&option>=0&&option<rule.taskOptions.length,'INVALID_WEEKLY_TASK_OPTION');
        const taskId=rule.taskOptions[option],task=WEEKLY_TASK_BY_ID.get(taskId),week=ensureWeeklyCampaign(next,at);
        requireOk(task,'UNKNOWN_WEEKLY_TASK');
        requireOk(!week.claimed.includes(taskId),'WEEKLY_TASK_ALREADY_CLAIMED');
        requireOk((week.counts[taskId]||0)<task.target,'WEEKLY_TASK_ALREADY_COMPLETE');
        debitStack(m,id,1);week.counts[taskId]=task.target;
        if(!week.skipped.includes(taskId))week.skipped.push(taskId);
        return {taskId,taskName:task.name,progress:task.target,target:task.target,
          classification:'SIMULATED_WEEKLY_TASK_SKIP'};
      });
    }
    // Purchases and opening use the same receipt-protected inventory ledger.
    function merchantPeriod(state,kind,at=Date.now()){
      const d=new Date(at);if(!Number.isFinite(d.getTime()))return null;
      const current=kind==='RARE_WEEKLY'?weeklyPeriod(at):d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const old=state.nlContentC?.merchantEconomyBudget?.[kind]?.period;
      return typeof old==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(old)&&old>current?old:current;
    }
    function shopAvailability(state,id,at=Date.now()){
      const row=items[id],policy=row?.acquisitionRule?.economyPolicy;
      if(!policy)return {ok:true};
      if(policy.kind==='TOWER_MILESTONE'){
        const base=Math.min(20,Math.max(0,safe(state.towerFloor)?state.towerFloor:0)),extra=Math.min(480,Math.max(0,safe(state.nlContentC?.extraFloor)?state.nlContentC.extraFloor:0)),floor=base+extra;
        if(state.nlContentC?.merchantTowerClaims?.[id])return {ok:false,code:'TOWER_MILESTONE_ALREADY_BOUGHT',label:'Đã nhận mốc tháp'};
        if(floor<policy.floor)return {ok:false,code:'TOWER_MILESTONE_REQUIRED',label:'Vượt tầng '+policy.floor+' ('+floor+'/'+policy.floor+')'};
        return {ok:true,label:'Một lần / mốc tháp'};
      }
      const kind=policy.kind;if(!['RARE_WEEKLY','XP_DAILY'].includes(kind))return {ok:false,code:'INVALID_MERCHANT_POLICY'};
      const period=merchantPeriod(state,kind,at),prior=state.nlContentC?.merchantEconomyBudget?.[kind];
      if(!period)return {ok:false,code:'INVALID_MERCHANT_PERIOD'};
      if(prior?.period===period&&prior.used>=1)return {ok:false,code:'MERCHANT_BUDGET_USED',label:kind==='RARE_WEEKLY'?'Hết lượt vật tư hiếm tuần':'Hết lượt EXP hôm nay'};
      return {ok:true,period,label:kind==='RARE_WEEKLY'?'1 vật tư hiếm / tuần':'1 rương EXP / ngày'};
    }
    function economyShopGuard(next,row,quantity=1){
      const policy=row.acquisitionRule?.economyPolicy;if(!policy)return;
      requireOk(quantity===1,'MERCHANT_BUDGET_QUANTITY');const q=shopAvailability(next,row.id);
      requireOk(q.ok,q.code);const c=next.nlContentC||(next.nlContentC={});
      if(policy.kind==='TOWER_MILESTONE'){c.merchantTowerClaims=c.merchantTowerClaims||{};c.merchantTowerClaims[row.id]=true;return;}
      c.merchantEconomyBudget=c.merchantEconomyBudget||{};c.merchantEconomyBudget[policy.kind]={period:q.period,used:1};
    }
    function awakeningShopGuard(next,row){
      const policy=row.acquisitionRule?.awakeningPolicy;
      requireOk(policy!=='EARNED_ONLY','AWAKENING_EARNED_ONLY');
      if(policy==='ONE_TIME'){
        const c=next.nlContentC||(next.nlContentC={});
        c.mobileAwakeningShopClaims=c.mobileAwakeningShopClaims||{};
        requireOk(!c.mobileAwakeningShopClaims[row.id],'AWAKENING_MIXED_BOX_ALREADY_BOUGHT');
        c.mobileAwakeningShopClaims[row.id]=true;
      }
    }
    function buySourceBundle(state,id,receipt){
      return execute(state,'BUY_SOURCE_BUNDLE',id,null,receipt,(next,m)=>{
        const row=get(id),q=row.acquisitionRule;
        const rule=row.effectRule;
        requireOk(['OPEN_SOURCE_BUNDLE','SOURCE_CHOICE_EXCHANGE','SOURCE_EVENT_COLLECTION','COMPLETE_WEEKLY_TASK','DIVORCE_BEAUTY'].includes(rule?.kind)&&q?.kind==='SHOP'&&q.classification==='SIMULATED_FALLBACK'&&safe(q.shopCost?.silver)&&q.shopCost.silver>0,'NOT_SOURCE_BUNDLE_SHOP');
        requireOk((next.nlContentC?.mobileCommanderLevel||0)>=(q.minCommander||0),'COMMANDER_LEVEL_REQUIRED');
        awakeningShopGuard(next,row);economyShopGuard(next,row);
        if(rule.kind==='SOURCE_EVENT_COLLECTION'){
          requireOk(!next.nlContentC?.sourceEventCollections?.[rule.collectionId],'COLLECTION_ALREADY_CLAIMED');
          requireOk(!(m.stacks[id]>0),'COLLECTION_TOKEN_ALREADY_OWNED');
        }
        if(rule.levelGift){requireOk(rule.levelGift===1&&!next.nlContentC?.levelGiftClaims?.['1']&&!(m.stacks[id]>0),'LEVEL_GIFT_CHAIN_ONLY');}
        requireOk(safe(next.silver)&&next.silver>=q.shopCost.silver,'INSUFFICIENT_RESOURCES');
        next.silver-=q.shopCost.silver;addStack(m,id,1);return {id,quantity:1,silver:q.shopCost.silver};
      });
    }
    function buySourceMaterial(state,id,receipt){
      return execute(state,'BUY_SOURCE_MATERIAL',id,null,receipt,(next,m)=>{
        const row=get(id),q=row.acquisitionRule;
        requireOk(row.category==='material'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&q?.kind==='SHOP'&&q.classification==='SIMULATED_FALLBACK'&&safe(q.shopCost?.silver)&&q.shopCost.silver>0,'NOT_SOURCE_MATERIAL_SHOP');
        requireOk((next.nlContentC?.mobileCommanderLevel||0)>=(q.minCommander||0),'COMMANDER_LEVEL_REQUIRED');
        awakeningShopGuard(next,row);economyShopGuard(next,row);
        requireOk(safe(next.silver)&&next.silver>=q.shopCost.silver,'INSUFFICIENT_RESOURCES');
        next.silver-=q.shopCost.silver;addStack(m,id,1);return {id,quantity:1,silver:q.shopCost.silver};
      });
    }
    function buySourceMaterials(state,id,quantity,receipt){
      return execute(state,'BUY_SOURCE_MATERIALS',id,[quantity],receipt,(next,m)=>{
        const row=get(id),q=row.acquisitionRule;
        requireOk(row.category==='material'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&q?.kind==='SHOP'&&q.classification==='SIMULATED_FALLBACK'&&safe(q.shopCost?.silver)&&q.shopCost.silver>0&&safe(quantity)&&quantity>0&&quantity<=10000,'NOT_SOURCE_MATERIAL_SHOP');
        requireOk((next.nlContentC?.mobileCommanderLevel||0)>=(q.minCommander||0),'COMMANDER_LEVEL_REQUIRED');
        requireOk(q.awakeningPolicy!=='ONE_TIME'||quantity===1,'AWAKENING_ONE_TIME_QUANTITY');awakeningShopGuard(next,row);economyShopGuard(next,row,quantity);
        const cost=q.shopCost.silver*quantity;
        requireOk(safe(cost)&&safe(next.silver)&&next.silver>=cost,'INSUFFICIENT_RESOURCES');
        next.silver-=cost;addStack(m,id,quantity);return {id,quantity,silver:cost,classification:'SIMULATED_FALLBACK'};
      });
    }
    function consumeSourceMaterials(state,costs,receipt,scope){
      const rows=Array.isArray(costs)?costs:[];
      const normalized=rows.map(x=>({id:x?.id,quantity:x?.quantity})).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
      return execute(state,'CONSUME_SOURCE_MATERIALS',scope,normalized,receipt,(next,m)=>{
        requireOk(goodId(scope)&&normalized.length>0&&normalized.length<=12,'BAD_SOURCE_MATERIAL_COSTS');
        const seen=new Set();
        for(const x of normalized){
          const row=get(x.id);
          requireOk(!seen.has(x.id)&&row.category==='material'&&row.sourceEdition==='CURRENT_VNG_MOBILE_WIKI'&&row.provenance?.classification==='SOURCE_EXACT'&&safe(x.quantity)&&x.quantity>0,'BAD_SOURCE_MATERIAL_COSTS');
          seen.add(x.id);
        }
        for(const x of normalized)debitStack(m,x.id,x.quantity);
        return {scope,costs:normalized,classification:'SOURCE_EXACT_QUANTITIES'};
      });
    }
    function giveBeautyGift(state,id,receipt,beautyId,qty,score){
      return execute(state,'GIFT_BEAUTY',id,[beautyId,qty,score],receipt,(next,m)=>{
        const row=get(id),gift=row.sourceGift;
        requireOk(gift&&safe(gift.effect)&&gift.effect>0&&safe(gift.needScore)&&goodId(beautyId)&&safe(qty)&&qty>0&&qty<=1000&&safe(score),'BAD_BEAUTY_GIFT');
        requireOk(score>=gift.needScore,'BEAUTY_SCORE_REQUIRED');
        requireOk(next.nlCity?.levels?.nl_city_manor>=1,'MANOR_REQUIRED');
        const wallet=next.nlContentC?.mobileBeautyExp;
        requireOk(wallet&&typeof wallet==='object'&&!Array.isArray(wallet),'BEAUTY_STATE_REQUIRED');
        const have=own(wallet,beautyId)?wallet[beautyId]:0,added=gift.effect*qty;
        requireOk(safe(have)&&safe(added)&&safe(have+added),'BEAUTY_EXP_OVERFLOW');
        debitStack(m,id,qty);wallet[beautyId]=have+added;return {beautyId,qty,added};
      });
    }
    function giveBeautyGiftForSilver(state,id,receipt,beautyId,qty,score,silverPerExp){
      return execute(state,'GIFT_BEAUTY_SIMULATED_SILVER',id,[beautyId,qty,score,silverPerExp],receipt,(next)=>{
        const row=get(id),gift=row.sourceGift;
        requireOk(gift&&safe(gift.effect)&&gift.effect>0&&safe(gift.needScore)&&goodId(beautyId)&&
          safe(qty)&&qty>0&&qty<=1000&&safe(score)&&safe(silverPerExp)&&silverPerExp>0,'BAD_BEAUTY_GIFT');
        requireOk(score>=gift.needScore,'BEAUTY_SCORE_REQUIRED');
        requireOk(next.nlCity?.levels?.nl_city_manor>=1,'MANOR_REQUIRED');
        const wallet=next.nlContentC?.mobileBeautyExp;
        requireOk(wallet&&typeof wallet==='object'&&!Array.isArray(wallet),'BEAUTY_STATE_REQUIRED');
        const have=own(wallet,beautyId)?wallet[beautyId]:0,added=gift.effect*qty,cost=added*silverPerExp;
        requireOk(safe(have)&&safe(added)&&safe(have+added)&&safe(cost)&&safe(next.silver)&&next.silver>=cost,'INSUFFICIENT_RESOURCES');
        next.silver-=cost;wallet[beautyId]=have+added;return {beautyId,qty,added,silver:cost,classification:'SIMULATED_SILVER_GIFT'};
      });
    }
    function quoteBeautyDivorce(state,id,heroId,beautyId,levelExpSpent,pendantRefund){
      try{
        const row=get(id),c=state?.nlContentC,m=state?.nlItemsV1;
        requireOk(row.sourceId==='res_101'&&row.effectRule?.kind==='DIVORCE_BEAUTY'&&
          row.effectRule.classification==='SOURCE_EXACT_GIFT_REFUND_WITH_SIMULATED_RESET','INVALID_DIVORCE_BEAUTY_TOKEN');
        requireOk(goodId(heroId)&&state.roster?.includes(heroId)&&state.hero?.[heroId]&&goodId(beautyId)&&
          c?.mobileBeautyAssigned?.[heroId]===beautyId,'BEAUTY_NOT_ASSIGNED');
        requireOk(state.nlCity?.levels?.nl_city_manor>=1,'MANOR_REQUIRED');
        requireOk(safe(levelExpSpent)&&safe(pendantRefund),'BEAUTY_REFUND_QUOTE_INVALID');
        requireOk(c.mobileBeautyLevels&&c.mobileBeautyExp&&m?.receipts&&m.stacks,'BEAUTY_STATE_REQUIRED');
        const refunded=c.mobileBeautyGiftRefundedReceipts?.[beautyId]||{},receiptIds=[],items=Object.create(null);
        let recordedExp=0,silverRefund=0;
        for(const [receipt,fingerprint] of [...Object.entries(m.archivedReceipts||{}),...Object.entries(m.receipts)]){
          if(refunded[receipt])continue;
          let entry;try{entry=JSON.parse(fingerprint)}catch{continue}
          if(!Array.isArray(entry)||entry.length!==3||!Array.isArray(entry[2]))continue;
          const [action,giftId,args]=entry;if(!['GIFT_BEAUTY','GIFT_BEAUTY_SIMULATED_SILVER'].includes(action)||args[0]!==beautyId)continue;
          const gift=get(giftId),qty=args[1];
          requireOk(gift.sourceGift&&safe(gift.sourceGift.effect)&&gift.sourceGift.effect>0&&safe(qty)&&qty>0&&qty<=1000,'BEAUTY_GIFT_RECEIPT_INVALID');
          const exp=gift.sourceGift.effect*qty;requireOk(safe(exp)&&safe(recordedExp+exp),'BEAUTY_GIFT_RECEIPT_INVALID');recordedExp+=exp;
          if(action==='GIFT_BEAUTY'){
            requireOk(gift.category==='material'&&safe((items[giftId]||0)+qty),'BEAUTY_GIFT_RECEIPT_INVALID');items[giftId]=(items[giftId]||0)+qty;
          }else{
            const silverPerExp=args[3];requireOk(safe(silverPerExp)&&silverPerExp>0,'BEAUTY_GIFT_RECEIPT_INVALID');
            const cost=exp*silverPerExp;requireOk(safe(cost)&&safe(silverRefund+cost),'BEAUTY_GIFT_RECEIPT_INVALID');silverRefund+=cost;
          }
          receiptIds.push(receipt);
        }
        const untrackedExp=(c.mobileBeautyExp[beautyId]||0)+levelExpSpent-recordedExp;
        requireOk(safe(c.mobileBeautyExp[beautyId]||0)&&Number.isSafeInteger(untrackedExp)&&untrackedExp>=0,'BEAUTY_HISTORY_UNVERIFIABLE');
        let legacyExp=0;
        if(untrackedExp){
          const defaultGift=get('mobile-vng-item-fam_9');
          requireOk(defaultGift.sourceGift&&safe(defaultGift.sourceGift.effect)&&defaultGift.sourceGift.effect>0&&
            untrackedExp%defaultGift.sourceGift.effect===0,'BEAUTY_HISTORY_UNVERIFIABLE');
          legacyExp=untrackedExp;
          const legacySilver=legacyExp*2;
          requireOk(safe(legacySilver)&&safe(silverRefund+legacySilver),'BEAUTY_REFUND_OVERFLOW');
          silverRefund+=legacySilver;
        }
        return {ok:true,heroId,beautyId,items:Object.entries(items).map(([itemId,quantity])=>({itemId,quantity})),silverRefund,
          pendantRefund,levelExpSpent,legacyExp,receiptIds,classification:'SOURCE_EXACT_GIFT_RECEIPTS_WITH_SIMULATED_RESET',
          legacySilverClassification:legacyExp?'SIMULATED_LEGACY_SILVER_GIFT_REFUND':null};
      }catch(error){return {ok:false,code:error.code||'BEAUTY_DIVORCE_UNAVAILABLE'};}
    }
    function divorceBeauty(state,id,receipt,heroId,beautyId,levelExpSpent,pendantRefund){
      return execute(state,'DIVORCE_BEAUTY',id,[heroId,beautyId,levelExpSpent,pendantRefund],receipt,(next,m)=>{
        const quote=quoteBeautyDivorce(next,id,heroId,beautyId,levelExpSpent,pendantRefund);
        requireOk(quote.ok,quote.code||'BEAUTY_DIVORCE_UNAVAILABLE');
        const c=next.nlContentC;
        debitStack(m,id,1);
        for(const item of quote.items)addStack(m,item.itemId,item.quantity);
        if(quote.silverRefund)addResource(next,'silver',quote.silverRefund);
        requireOk(safe(c.mobileBeautyPendants||0)&&safe((c.mobileBeautyPendants||0)+quote.pendantRefund),'BEAUTY_REFUND_OVERFLOW');
        c.mobileBeautyPendants=(c.mobileBeautyPendants||0)+quote.pendantRefund;
        c.mobileBeautyGiftRefundedReceipts=c.mobileBeautyGiftRefundedReceipts||{};
        const prior=c.mobileBeautyGiftRefundedReceipts[beautyId]||{};
        for(const giftReceipt of quote.receiptIds)prior[giftReceipt]=true;
        c.mobileBeautyGiftRefundedReceipts[beautyId]=prior;
        delete c.mobileBeautyAssigned[heroId];delete c.mobileBeautyLevels[beautyId];delete c.mobileBeautyExp[beautyId];
        return {...quote,detailClassification:'SIMULATED_DINH_PHU_RELATIONSHIP_RESET'};
      });
    }
    function resetMobileQuality(state,id,receipt,heroId,sourceId,from,to){
      return execute(state,'RESET_MOBILE_QUALITY',id,[heroId,sourceId,from,to],receipt,(next,m)=>{
        const row=get(id),c=next.nlContentC;
        requireOk(['normal','super'].includes(row.sourceReset)&&goodId(heroId)&&heroId!=='mobile-quy-tu'&&next.roster?.includes(heroId)&&next.hero?.[heroId]&&goodId(sourceId)&&safe(from)&&safe(to)&&from>to,'BAD_RESET_TARGET');
        requireOk(c?.mobileHeroRanks?.[heroId]===from&&c.mobileHeroRankReceipts&&c.mobileHeroMaterials,'RESET_RANK_MISMATCH');
        // Only refund actual debits in an unbroken chain; never fabricate historical expenditure.
        let rank=from;const refund=Object.create(null),keys=[];
        while(rank>to){
          const key=heroId+':'+rank,r=c.mobileHeroRankReceipts[key];
          requireOk(r&&String(r.sourceId)===sourceId&&r.to===rank&&safe(r.from)&&r.from<rank&&r.from>=to&&['SOURCE_EXACT_QUANTITIES','SIMULATED_MISSING_AWAKENING_COST'].includes(r.classification)&&r.materials&&typeof r.materials==='object','RESET_RECEIPT_CHAIN_INCOMPLETE');
          for(const [name,qty] of Object.entries(r.materials)){requireOk(goodId(name)&&safe(qty)&&qty>0&&safe((refund[name]||0)+qty),'BAD_RESET_REFUND');refund[name]=(refund[name]||0)+qty;}
          keys.push(key);rank=r.from;
        }
        requireOk(rank===to&&keys.length>0,'RESET_RECEIPT_CHAIN_INCOMPLETE');
        debitStack(m,id,1);
        for(const [name,qty] of Object.entries(refund)){const prev=c.mobileHeroMaterials[name]||0;requireOk(safe(prev)&&safe(prev+qty),'SOURCE_BUNDLE_OVERFLOW');c.mobileHeroMaterials[name]=prev+qty;}
        for(const key of keys)delete c.mobileHeroRankReceipts[key];
        c.mobileHeroRanks[heroId]=to;
        return {heroId,from,to,refund,classification:'PARTIAL_SOURCE_RESET_RECORDED_AWAKENING_ONLY'};
      });
    }
    function grantSourceBundle(next,m,rule,receipt,heroId){
      requireOk(Array.isArray(rule.outputs)&&rule.outputs.length>0&&rule.outputs.length<=64,'INVALID_SOURCE_BUNDLE');
      if(!next.nlContentC||typeof next.nlContentC!=='object')next.nlContentC={};
      const c=next.nlContentC;
      requireOk((c.mobileCommanderLevel||0)>=(rule.minCommander||0),'COMMANDER_LEVEL_REQUIRED');
      if(rule.levelGift){requireOk(safe(rule.levelGift)&&rule.levelGift>=1&&rule.levelGift<=39,'INVALID_LEVEL_GIFT');c.levelGiftClaims=c.levelGiftClaims||{};requireOk(!c.levelGiftClaims[rule.levelGift]&&(rule.levelGift===1||c.levelGiftClaims[rule.levelGift-1]),'LEVEL_GIFT_ALREADY_CLAIMED_OR_OUT_OF_ORDER');c.levelGiftClaims[rule.levelGift]=true;}
      if(!c.mobileHeroMaterials||typeof c.mobileHeroMaterials!=='object')c.mobileHeroMaterials={};
      if(rule.requiredKey){requireOk(goodId(rule.requiredKey)&&get(rule.requiredKey).category==='material','INVALID_BUNDLE_KEY');debitStack(m,rule.requiredKey,1);}
      let outputs=rule.outputs;
      let seed=2166136261;for(const ch of receipt)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
      const amountFor=x=>x.maxQty?x.qty+seed%(x.maxQty-x.qty+1):x.qty;
      if(rule.randomOne){
        outputs=outputs.filter(x=>x.wallet!=='avatar'||!c.mobileAvatarUnlocks?.[x.avatarId]);
        requireOk(outputs.length>0,'NO_UNOWNED_EVENT_REWARD');
        outputs=[outputs[seed%outputs.length]];
      }
      for(const x of outputs){
        requireOk(safe(x.qty)&&x.qty>0&&goodId(x.name)&&['awakening','science','tripod','book-exp','horse-points','weapon-core','destiny-jade','stack','seal-credit','blank','commander-xp','silver','grain','gold','prestige','merit','hero-soul','orders','reserve','book-fragment','tempering-stone','hero-gem','child-manual','tiger-token','beauty-pendant','mobile-ngoc','avatar','elite-speedup','equipment-lottery'].includes(x.wallet),'INVALID_SOURCE_BUNDLE_OUTPUT');
        if(x.wallet==='equipment-lottery'){
          requireOk(x.qty===1&&[5,6,7].includes(x.quality)&&Number.isFinite(x.chance)&&x.chance>0&&x.chance<=1&&safe(x.consolationSilver),'INVALID_EQUIPMENT_LOTTERY');
          const pool=equipmentPool(x.quality);
          requireOk(pool.length>0,'EMPTY_EQUIPMENT_LOTTERY');
          if(seed/4294967296>=x.chance){addResource(next,'silver',x.consolationSilver);continue;}
          requireOk(inventoryApi&&typeof inventoryApi.grant==='function','EQUIPMENT_ENGINE_REQUIRED');
          // Use the canonical equipment transaction; the enclosing copy means
          // failure returns the original state, including the unopened chest.
          const nested=receipt+':gear';
          requireOk(goodId(nested)&&!own(m.receipts,nested)&&Object.keys(m.receipts).length+2<=limit.receipts,'RECEIPT_LIMIT');
          const selection=pool[(Math.imul(seed,2654435761)>>>0)%pool.length];
          const result=inventoryApi.grant(next,[{id:selection.id,quantity:1}],nested);
          requireOk(result.ok&&!result.duplicate,result.code||'EQUIPMENT_GRANT_FAILED');
          next.items=result.state.items;
          m.serial=result.state.nlItemsV1.serial;
          m.receipts=result.state.nlItemsV1.receipts;
          continue;
        }
        if(x.wallet==='elite-speedup'){
          requireOk(x.qty===1,'INVALID_ELITE_SPEEDUP');
          const now=Date.now(),pending=Object.entries(c.mobileElitePending||{}).filter(([id,p])=>/^\d+$/.test(id)&&c.mobileEliteUnlocked?.[id]===true&&Number.isSafeInteger(p?.from)&&Number.isSafeInteger(p?.to)&&p.to===p.from+1&&p.from>=0&&p.to<=20&&Number.isFinite(p.readyAt)&&p.readyAt>now).sort((a,b)=>a[1].readyAt-b[1].readyAt||a[0].localeCompare(b[0]));
          requireOk(pending.length>0,'NO_ACTIVE_ELITE_UPGRADE');
          const [,upgrade]=pending[0];upgrade.readyAt=Math.max(now,upgrade.readyAt-8*60*60*1000);
          continue;
        }
        if(x.wallet==='avatar'){
          requireOk(goodId(x.avatarId)&&x.qty===1,'INVALID_AVATAR_REWARD');
          if(!c.mobileAvatarUnlocks||typeof c.mobileAvatarUnlocks!=='object'||Array.isArray(c.mobileAvatarUnlocks))c.mobileAvatarUnlocks={};
          if(c.mobileAvatarUnlocks[x.avatarId]){requireOk(rule.skipOwnedAvatars,'AVATAR_ALREADY_OWNED');continue;}
          c.mobileAvatarUnlocks[x.avatarId]=true;continue;
        }
        if(x.wallet==='mobile-ngoc'){
          requireOk(x.itemId==='mobile-vng-resource-res_16','INVALID_MOBILE_NGOC_TARGET');
          // The same per-ID bulk capacity and atomic checks as every
          // other stack grant; do not reintroduce the old blanket 999 cap.
          addStack(m,x.itemId,x.qty);continue;
        }
        if(['silver','grain','gold','prestige'].includes(x.wallet)){addResource(next,x.wallet,amountFor(x));continue;}
        if(x.wallet==='hero-gem'){
          requireOk(goodId(heroId)&&next.hero?.[heroId]&&['bao','ne','phan'].includes(x.gem)&&x.qty<=9,'HERO_GEM_REQUIRED');
          c.mobileGemSlots=c.mobileGemSlots||{};const slots=c.mobileGemSlots[heroId]||(c.mobileGemSlots[heroId]={});
          requireOk((slots[x.gem]||0)<x.qty,'GEM_NOT_UPGRADE');slots[x.gem]=x.qty;continue;
        }
        if(x.wallet==='child-manual'){
          const child=c.mobileChild;requireOk(child&&['school2','chooseSkill','graduated'].includes(child.stage)&&!child.manualName&&goodId(x.skill),'CHILD_MANUAL_NOT_READY');
          const nation=next.nlClassicWorldA4?.nation||next.nation||null;
          if(x.faction&&nation&&['wei','shu','wu'].includes(nation))requireOk(x.faction==='wei'?nation==='wei':nation!=='wei','CHILD_MANUAL_FACTION');
          child.manualName=x.skill;continue;
        }
        if(['merit','orders','reserve','hero-soul','book-fragment'].includes(x.wallet)){
          const owner=['merit','orders'].includes(x.wallet)?(next.nlClassicA||(next.nlClassicA={})):x.wallet==='reserve'?next:c;
          const key=({'hero-soul':'soul','book-fragment':'bookFragments'})[x.wallet]||x.wallet;
          const prior=owner[key]||0,cap=x.wallet==='orders'?60:1000000000;requireOk(safe(prior)&&safe(prior+x.qty)&&prior<cap,'SOURCE_BUNDLE_OVERFLOW');owner[key]=Math.min(cap,prior+x.qty);continue;
        }
        if(x.wallet==='commander-xp'){
          requireOk(safe(x.maxQty)&&x.maxQty>=x.qty&&x.maxQty<=1000000,'INVALID_EXP_RANGE');
          requireOk((c.mobileCommanderLevel||10)<440,'COMMANDER_LEVEL_CAP');
          advanceCommanderXp(c,amountFor(x));continue;
        }
        if(x.wallet==='stack'){requireOk(goodId(x.itemId),'INVALID_SOURCE_BUNDLE_OUTPUT');addStack(m,x.itemId,x.qty);continue;}
        const map={'tiger-token':'hoPhu','beauty-pendant':'mobileBeautyPendants','seal-credit':'chienTich','blank':'blank','science':'mobileTechPoints','tripod':'mobileTechTripods','book-exp':'bookExp','horse-points':'horsePoints','weapon-core':'weaponCore','destiny-jade':'destinyJade','tempering-stone':'temperingStone'};
        let owner=x.wallet==='awakening'?c.mobileHeroMaterials:c;
        if(['weapon-core','destiny-jade','blank','tempering-stone'].includes(x.wallet)){
          if(!next.heroDevelopment||typeof next.heroDevelopment!=='object')next.heroDevelopment={};
          if(!next.heroDevelopment.materials||typeof next.heroDevelopment.materials!=='object')next.heroDevelopment.materials={};
          owner=next.heroDevelopment.materials;
        }
        const key=x.wallet==='awakening'?x.name:map[x.wallet],factor=x.factor??1,qty=x.qty*factor;
        requireOk(safe(factor)&&factor>0&&safe(qty),'INVALID_SOURCE_BUNDLE_OUTPUT');
        const previous=own(owner,key)?owner[key]:0;requireOk(safe(previous)&&safe(previous+qty),'SOURCE_BUNDLE_OVERFLOW');owner[key]=previous+qty;
      }
    }
    // The campaign Wiki has eight ID-0 “Sách Vạn Năng” drop rows. They bind
    // by exact captured name/category to this existing Save-v5 progression
    // wallet; source quantity is absent, so callers must label the one-per-roll
    // quantity as simulated. Keep the award in the shared receipt ledger.
    // Native daily victory ledger is the authority, and the source boxes are
    // settled directly into the existing wallet in a single item receipt.
    // No warehouse slot, silver debit, new resolver or duplicate award.
    function grantAwakeningSupply(state,plan,receipt){
      const heroId=plan?.heroId;
      return execute(state,'GRANT_AWAKENING_SUPPLY',heroId,plan,receipt,(next,m)=>{
        const c=next.nlContentC,d=c?.trainingDaily;
        requireOk(goodId(heroId)&&Array.isArray(next.roster)&&next.roster.includes(heroId)&&next.hero?.[heroId],'HERO_REQUIRED');
        requireOk(d&&typeof d.day==='string'&&d.day===plan.day&&receipt==='nl-awakening:'+d.day&&!d.awakeningSupply,'AWAKENING_DAILY_ALREADY_CLAIMED');
        const policies={2:{gate:10,wins:3,boxes:['703']},3:{gate:30,wins:3,boxes:['703','704']},4:{gate:60,wins:3,boxes:[]},5:{gate:80,wins:6,boxes:['705']},6:{gate:130,wins:6,boxes:['706']},7:{gate:300,wins:10,boxes:['858']},8:{gate:380,wins:10,boxes:['1147']}};
        const policy=policies[plan.stage]||{gate:Math.min(440,Math.max(10,plan.stage*45)),wins:plan.stage>=7?10:plan.stage>=5?6:3,boxes:[]};
        requireOk(safe(plan.stage)&&plan.stage>0&&safe(plan.gate)&&plan.gate===policy.gate&&plan.requiredWins===policy.wins&&safe(d.wins)&&d.wins>=policy.wins&&c.mobileCommanderLevel>=policy.gate,'AWAKENING_SUPPLY_LOCKED');
        requireOk(Array.isArray(plan.boxes)&&plan.boxes.length<=2&&Array.isArray(plan.direct)&&plan.direct.length<=19,'INVALID_AWAKENING_SUPPLY');
        const outputs=[],allowed=new Set(['Bánh Bao','Thịt','Rượu','Trân Châu','Ngọc','Ngọc Bôi','Kim Lô','Hổ Phách','Lam Bảo Thạch','Lang Nha Ngọc','Tuyết Liên','Băng Tuyết Liên','Linh Chi','Linh Chi Rừng','Hà Thủ Ô','Hà Thủ Ô Trăm Năm','Thanh Liên','Bàn Đào','Đào','Nhân Sâm Quả','Quả Nhân Sâm','Quỳnh Tương','Chu Quả','Thiên Mai','Hoàng Trung Lý']);
        const seen=new Set();
        for(const b of plan.boxes){
          requireOk(goodId(b.id)&&!seen.has(b.id)&&policy.boxes.some(id=>b.id==='mobile-vng-item-'+id)&&safe(b.quantity)&&b.quantity>0&&b.quantity<=(b.id.endsWith('-1147')?1:20),'INVALID_AWAKENING_BOX');
          seen.add(b.id);const row=get(b.id),rule=row.effectRule;
          requireOk(rule?.kind==='OPEN_SOURCE_BUNDLE'&&rule.outputs?.length>0&&!rule.randomOne&&!rule.requiredKey&&rule.outputs.every(x=>x.wallet==='awakening'&&allowed.has(x.name)&&safe(x.qty)&&x.qty>0),'INVALID_AWAKENING_BOX');
          for(const x of rule.outputs)outputs.push({name:x.name,qty:x.qty*b.quantity,wallet:'awakening'});
        }
        seen.clear();
        for(const x of plan.direct){
          requireOk(goodId(x.name)&&!seen.has(x.name)&&(allowed.has(x.name)||x.name==='Ấn Giác Ngộ mô phỏng · bậc '+plan.stage)&&safe(x.qty)&&x.qty>0&&x.qty<=5000,'INVALID_AWAKENING_SUPPLEMENT');
          seen.add(x.name);outputs.push({name:x.name,qty:x.qty,wallet:'awakening'});
        }
        requireOk(outputs.length>0&&outputs.length<=64,'EMPTY_AWAKENING_SUPPLY');
        grantSourceBundle(next,m,{outputs,minCommander:policy.gate,randomOne:false,requiredKey:null,levelGift:null},receipt,heroId);
        d.awakeningSupply={heroId,stage:plan.stage,receipt,boxes:copy(plan.boxes),classification:'SIMULATED_EARNED_DAILY_SUPPLY'};
        return {heroId,stage:plan.stage,boxes:copy(plan.boxes),outputs,classification:'SIMULATED_EARNED_DAILY_SUPPLY'};
      });
    }
    function grantCampaignDropWallets(state,outputs,receipt){
      const normalized=Array.isArray(outputs)?outputs.map(x=>({...x})):outputs;
      return execute(state,'GRANT_CAMPAIGN_DROP_WALLETS','mobile-campaign',normalized,receipt,(next,m)=>{
        requireOk(Array.isArray(normalized)&&normalized.length>0&&normalized.length<=64,'INVALID_CAMPAIGN_DROP_WALLETS');
        requireOk(normalized.every(x=>x&&x.wallet==='book-exp'&&x.name==='Sách Vạn Năng'&&
          safe(x.qty)&&x.qty>0&&
          x.classification==='DERIVED_FROM_EXACT_SOURCE_NAME_TO_SAVE_V5_WALLET'&&
          x.quantityClassification==='SIMULATED_DEFAULT_ONE_PER_SUCCESSFUL_DROP'),
          'INVALID_CAMPAIGN_DROP_WALLET_BINDING');
        grantSourceBundle(next,m,{outputs:normalized,minCommander:0,randomOne:false,requiredKey:null,
          levelGift:null},receipt,null);
        return {wallets:normalized.map(x=>({...x})),classification:'DERIVED_FROM_EXACT_CAMPAIGN_DROP_NAME'};
      });
    }
    function claimSourceCollection(next,m,row,receipt,heroId){
      const rule=row.effectRule;
      const c=next.nlContentC||(next.nlContentC={});
      c.sourceEventCollections=c.sourceEventCollections||{};
      requireOk(!c.sourceEventCollections[rule.collectionId],'COLLECTION_ALREADY_CLAIMED');
      for(const memberId of rule.members)requireOk(safe(m.stacks[memberId])&&m.stacks[memberId]>=1,'COLLECTION_INCOMPLETE');
      for(const memberId of rule.members)debitStack(m,memberId,1);
      grantSourceBundle(next,m,{...rule,minCommander:0,randomOne:false,requiredKey:null,levelGift:null},receipt,heroId);
      c.sourceEventCollections[rule.collectionId]={claimed:true,classification:'SIMULATED_EVENT_REWARD'};
      return {used:row.id,action:rule.kind,collectionId:rule.collectionId,collectionName:rule.collectionName,
        memberCount:rule.members.length,classification:rule.rewardClassification};
    }
    function use(state,id,receipt,heroId=null){
      return execute(state,'USE_ITEM',id,heroId,receipt,(next,m)=>{
        const row=get(id),rule=row.effectRule;
        requireOk(row.category==='consumable','MATERIAL_MUST_BE_PROCESSED');
        requireOk(rule&&rule.kind,'NO_ACTION_RULE');
        if(rule.kind==='COMPLETE_WEEKLY_TASK')error('WEEKLY_TASK_SELECTION_REQUIRED');
        if(rule.kind==='TRAIN_HERO_XP'){
          requireOk(goodId(heroId)&&next.hero?.[heroId],'HERO_REQUIRED');
          const hero=next.hero[heroId];
          requireOk(safe(hero.level)&&hero.level>=1&&hero.level<40&&safe(hero.xp||0),
            'HERO_LEVEL_INVALID');
        }
        if(rule.kind==='OPEN_BUNDLE'){
          requireOk(rule.resources&&typeof rule.resources==='object'&&
            rule.stacks&&typeof rule.stacks==='object','INVALID_BUNDLE');
          for(const [res,qty] of Object.entries(rule.resources))
            requireOk(RESOURCE.has(res)&&safe(qty),'INVALID_BUNDLE_RESOURCE');
          for(const [item,qty] of Object.entries(rule.stacks)){
            requireOk(goodId(item)&&safe(qty)&&qty>0&&item!==id,'INVALID_BUNDLE_ITEM');
            get(item);
          }
        }
        if(rule.kind==='SOURCE_EVENT_COLLECTION')return claimSourceCollection(next,m,row,receipt,heroId);
        debitStack(m,id,1);
        if(rule.kind==='GRANT_RESOURCE')addResource(next,rule.resource,rule.amount);
        else if(rule.kind==='OPEN_SOURCE_BUNDLE')grantSourceBundle(next,m,rule,receipt,heroId);
        else if(rule.kind==='OPEN_BUNDLE'){
          for(const [res,qty] of Object.entries(rule.resources))addResource(next,res,qty);
          for(const [item,qty] of Object.entries(rule.stacks))addStack(m,item,qty);
        }else if(rule.kind==='TRAIN_HERO_XP'){
          const hero=next.hero[heroId];
          requireOk(safe(rule.amount)&&rule.amount>=1,'BAD_HERO_XP');
          requireOk(safe((hero.xp||0)+rule.amount),'HERO_XP_OVERFLOW');
          hero.xp=(hero.xp||0)+rule.amount;
          while(hero.level<40&&hero.xp>=hero.level*90){
            hero.xp-=hero.level*90;
            hero.level++;
          }
        }else error('UNSUPPORTED_ACTION');
        return {used:id,action:rule.kind,heroId};
      });
    }
    function exchangeSourceChoice(state,id,option,receipt){
      return execute(state,'EXCHANGE_SOURCE_OPTION',id,[option],receipt,(next,m)=>{
        const row=get(id),rule=row.effectRule;
        requireOk(row.category==='consumable'&&rule?.kind==='SOURCE_CHOICE_EXCHANGE'&&
          Array.isArray(rule.outputs)&&Number.isSafeInteger(option)&&option>=0&&option<rule.outputs.length,
          'INVALID_SOURCE_EXCHANGE_OPTION');
        const output=rule.outputs[option];
        debitStack(m,id,1);
        grantSourceBundle(next,m,{...rule,outputs:[output],randomOne:false,requiredKey:null,levelGift:null},receipt,null);
        return {exchanged:id,option,output:{...output},classification:rule.classification||'SIMULATED_SOURCE_EXCHANGE'};
      });
    }
    function process(state,id,receipt){
      return execute(state,'PROCESS_MATERIAL',id,null,receipt,(next,m)=>{
        const row=get(id),rule=row.effectRule;
        requireOk(row.category==='material'&&rule?.kind==='CRAFT_REAGENT',
          'NOT_PROCESSABLE');
        requireOk(goodId(rule.output)&&rule.output!==id&&
          safe(rule.needPieces)&&rule.needPieces>0&&
          safe(rule.silverCost)&&safe(rule.outputQuantity)&&rule.outputQuantity>0,
          'INVALID_RECIPE');
        const output=get(rule.output);
        requireOk(output.category==='material','BAD_RECIPE_OUTPUT');
        requireOk(safe(next.silver||0)&&next.silver>=rule.silverCost,'INSUFFICIENT_RESOURCES');
        debitStack(m,id,rule.needPieces);
        next.silver-=rule.silverCost;
        addStack(m,rule.output,rule.outputQuantity);
        return {processed:id,inputCount:rule.needPieces,output:rule.output,
          outputCount:rule.outputQuantity,silver:rule.silverCost};
      });
    }

    // Refund only actual receipt-backed payments. Old receipts stay immutable;
    // refunded receipt IDs cannot be counted in a subsequent unlock/reset cycle.
    function quoteEliteReset(state,appearanceId){
      const id=String(appearanceId),c=state?.nlContentC,m=state?.nlItemsV1;
      if(!/^\d+$/.test(id)||!c?.mobileEliteUnlocked?.[id]||!m?.receipts)return null;
      const level=c.mobileElitePending?.[id]?.to??c.mobileEliteLevels?.[id]??0;
      if(!safe(level)||level<1||level>20)return null;
      const ranks=c.mobileEliteSkills?.[id]||[1,0,0];
      if(!Array.isArray(ranks)||ranks.length!==3||ranks.some((r,i)=>!safe(r)||r<(i===0?1:0)||r>20))return null;
      const expected=new Set(['unlock:'+id+':1']);
      for(let i=2;i<=level;i++)expected.add('upgrade:'+id+':'+i);
      for(let pos=0;pos<3;pos++)for(let rank=pos===0?2:1;rank<=ranks[pos];rank++)expected.add('skill:'+id+':'+pos+':'+rank);
      const receipts=[],refund=Object.create(null),seen=new Set();
      for(const [key,fingerprint] of [...Object.entries(m.archivedReceipts||{}),...Object.entries(m.receipts)]){
        if(c.mobileEliteRefundedReceipts?.[key]||typeof fingerprint!=='string')continue;
        let rec;try{rec=JSON.parse(fingerprint);}catch(_){continue;}
        if(!Array.isArray(rec)||rec[0]!=='CONSUME_SOURCE_MATERIALS'||typeof rec[1]!=='string'||!rec[1].startsWith('mobile-elite:'))continue;
        const scope=rec[1].slice('mobile-elite:'.length);
        if(!expected.has(scope))continue;
        if(seen.has(scope)||!Array.isArray(rec[2])||!rec[2].length)return null;
        seen.add(scope);receipts.push(key);
        for(const x of rec[2]){
          if(!x||!/^mobile-vng-item-mat_(63|73|74|75|76|77)$/.test(x.id)||!safe(x.quantity)||x.quantity<1||!safe((refund[x.id]||0)+x.quantity))return null;
          refund[x.id]=(refund[x.id]||0)+x.quantity;
        }
      }
      if(seen.size!==expected.size)return null;
      return {id,level,refund,receipts,classification:'ACTUAL_PAID_MATERIALS'};
    }
    function resetElite(state,appearanceId,receipt){
      const id=String(appearanceId),token='mobile-vng-item-856';
      return execute(state,'RESET_ELITE',id,null,receipt,(next,m)=>{
        requireOk(get(token).sourceTypedRoute==='elite-reset-token','BAD_ELITE_RESET_TOKEN');
        const q=quoteEliteReset(next,id);
        requireOk(q,'ELITE_RESET_RECEIPT_CHAIN_INCOMPLETE');
        debitStack(m,token,1);
        for(const [material,qty] of Object.entries(q.refund))addStack(m,material,qty);
        const c=next.nlContentC;
        c.mobileEliteRefundedReceipts=c.mobileEliteRefundedReceipts||{};
        for(const key of q.receipts)c.mobileEliteRefundedReceipts[key]=true;
        for(const field of ['mobileEliteUnlocked','mobileEliteLevels','mobileEliteSkills','mobileElitePending'])if(c[field])delete c[field][id];
        for(const [hero,assigned] of Object.entries(c.mobileEliteAssigned||{}))if(String(assigned)===id)delete c.mobileEliteAssigned[hero];
        return {id,refund:q.refund,classification:'SOURCE_REFUND_RECORDED_PAYMENTS_SIMULATED_PER_APPEARANCE_RESET'};
      });
    }


    // The base hero level includes earned battle XP and old saves cannot distinguish it
    // from purchased training. Leave it intact. Refund only complete paid rank lanes.
    const DEMOTION_RATES={'560':60,'561':80,'562':100};
    const HERO_ILLUSION_MODES=new Set(['assault','guardian','strategist']);
    function heroDevelopmentRefundQuote(state,heroId,tokenId){
      const id=String(heroId),rate=DEMOTION_RATES[String(tokenId)],d=state?.heroDevelopment,h=d?.heroes?.[id];
      if(!rate||!goodId(id)||id==='mobile-quy-tu'||!state?.roster?.includes(id)||!h)return null;
      const ledger=Array.isArray(d.refundLedger?.[id])?d.refundLedger[id]:(d.receipts||[]).filter(r=>r?.heroId===id);
      const plan=[],used=new Set(),currency=Object.create(null),materials=Object.create(null),blocked=[];
      function lane(system,levels,field,base=0,option=null){
        if(!Array.isArray(levels)||!levels.length)return;
        const records=ledger.filter(r=>r?.system===system&&(option===null||r.option===option));
        // Compare the full level multiset, not just number of entries.
        if(records.length!==levels.length||records.map(r=>r.level).sort((a,b)=>a-b).join(',')!==levels.slice().sort((a,b)=>a-b).join(',')||
          records.some(r=>!goodId(r.id)||!r.currency||!r.materials||used.has(r.id))){
          blocked.push(option===null?system:system+':'+option);return;
        }
        const local={currency:Object.create(null),materials:Object.create(null)};
        for(const r of records)for(const k of ['currency','materials'])for(const [name,amount] of Object.entries(r[k])){
          if(!goodId(name)||!safe(amount)||k==='currency'&&!['silver','gold','iron','gems','merit'].includes(name)||
             k==='materials'&&!own(d.materials||{},name)||!safe((local[k][name]||0)+amount)){
            blocked.push(system);return;
          }
          local[k][name]=(local[k][name]||0)+amount;
        }
        for(const r of records)used.add(r.id);
        for(const k of ['currency','materials'])for(const [name,amount] of Object.entries(local[k])){
          const wallet=k==='currency'?currency:materials;wallet[name]=(wallet[name]||0)+amount;
        }
        plan.push({system,field,base,option});
      }
      const range=(from,to)=>safe(to)&&to>=from&&to<=100?Array.from({length:to-from+1},(_,i)=>from+i):[];
      lane('commander',range(1,h.commanderLevel),'commanderLevel');
      lane('inheritance',range(1,h.inheritanceLevel),'inheritanceLevel');
      lane('skill',range(2,h.skillLevel),'skillLevel',1);
      // A migrated legacy weapon baseline is retained; only newly paid Mobile ranks are refunded.
      lane('mobile-weapon',range((h.weaponLevel||0)+1,h.mobileBuild?.weapon),'mobileWeapon',h.weaponLevel||0);
      if(!h.mobileBuild?.weapon)lane('specialWeapon',range(1,h.weaponLevel),'weaponLevel');
      lane('destiny',range(1,h.destinyLevel),'destinyLevel');
      const ranks=h.mobileBuild?.ranks||{};
      const rankEntries=Object.entries(ranks).filter(([,rank])=>safe(rank)&&rank>0);
      // Legacy receipts omit the chosen option. If every option's rank multiset
      // is represented, reset all options together (no invented historical payment).
      const allRanks=rankEntries.flatMap(([,rank])=>range(1,rank));
      lane('mobile-destiny',allRanks,'mobileDestinyAll');
      // Refund each purchased illusion independently. An unlock with missing proof
      // stays in place and blocks only the ancient ranks it depends on.
      const illusionModes=Array.isArray(h.illusionUnlocked)?[...new Set(h.illusionUnlocked)]:[];
      let blockedIllusion=false;
      for(const mode of illusionModes){
        if(!HERO_ILLUSION_MODES.has(mode)){blocked.push('illusion:unknown');blockedIllusion=true;continue;}
        const before=blocked.length;
        lane('illusion:'+mode,[1],'illusion:'+mode);
        if(blocked.length>before)blockedIllusion=true;
      }
      if(blockedIllusion&&h.ancientLevel>0)blocked.push('ancientLevel');
      else lane('ancient',range(1,h.ancientLevel),'ancientLevel');
      if(!plan.length)return null;
      for(const wallet of [currency,materials])for(const name of Object.keys(wallet)){
        if(!safe(wallet[name]))return null;
        wallet[name]=Math.floor(wallet[name]*rate/100);
      }
      return {heroId:id,tokenId:String(tokenId),rate,currency,materials,plan,blocked,receiptIds:[...used],classification:'SIMULATED_SCOPED_ACTUAL_PAYMENT_REFUND'};
    }
    function resetHeroDevelopment(state,heroId,tokenId,receipt){
      const id=String(heroId),token='mobile-vng-item-'+String(tokenId);
      return execute(state,'RESET_HERO_DEVELOPMENT',id,String(tokenId),receipt,(next,m)=>{
        requireOk(get(token).sourceTypedRoute==='hero-reset-token','BAD_HERO_RESET_TOKEN');
        const q=heroDevelopmentRefundQuote(next,id,tokenId);
        requireOk(q,'NO_COMPLETE_HERO_DEVELOPMENT_RECEIPTS');
        const d=next.heroDevelopment,h=d.heroes[id],refundIds=new Set(q.receiptIds);
        debitStack(m,token,1);
        for(const [name,qty] of Object.entries(q.currency)){
          const wallet=name==='merit'?next.nlClassicA:next;
          requireOk(wallet&&safe(wallet[name]||0)&&safe((wallet[name]||0)+qty),'REFUND_OVERFLOW');
          wallet[name]=(wallet[name]||0)+qty;
        }
        for(const [name,qty] of Object.entries(q.materials)){
          requireOk(safe(d.materials[name]||0)&&safe((d.materials[name]||0)+qty),'REFUND_OVERFLOW');
          d.materials[name]=(d.materials[name]||0)+qty;
        }
        for(const p of q.plan){
          if(p.field==='mobileWeapon')h.mobileBuild.weapon=p.base;
          else if(p.field==='mobileDestinyAll'){h.mobileBuild.ranks={};h.mobileBuild.destiny=null;}
          else if(p.field.startsWith('illusion:')){
            const mode=p.field.slice('illusion:'.length);
            h.illusionUnlocked=(h.illusionUnlocked||[]).filter(x=>x!==mode);
            if(h.illusionMode===mode)h.illusionMode=null;
          }
          else {h[p.field]=p.base;if(p.field==='destinyLevel')h.destinyId=null;}
        }
        d.receipts=(d.receipts||[]).filter(r=>!refundIds.has(r.id));
        d.refundLedger=d.refundLedger||{};d.refundLedger[id]=(d.refundLedger[id]||[]).filter(r=>!refundIds.has(r.id));
        return {heroId:id,rate:q.rate,currency:q.currency,materials:q.materials,plan:q.plan,blocked:q.blocked,classification:q.classification};
      });
    }

    function inspect(id){
      const row=items[id];
      if(!row)return {found:false};
      return {found:true,playable:row.integration==='PLAYABLE',
        category:row.category,sourceGroup:row.sourceGroup||null,
        effect:row.integration==='PLAYABLE'?copy(row.effectRule):null,
        provenance:row.provenance.classification};
    }
    return {advanceCommanderXp,use,exchangeSourceChoice,completeWeeklyTask,claimWeeklyTask,recordWeeklyTask,weeklyTasks,shopAvailability,process,buySourceBundle,buySourceMaterial,buySourceMaterials,consumeSourceMaterials,giveBeautyGift,giveBeautyGiftForSilver,quoteBeautyDivorce,divorceBeauty,grantAwakeningSupply,grantCampaignDropWallets,resetMobileQuality,quoteEliteReset,resetElite,heroDevelopmentRefundQuote,resetHeroDevelopment,inspect,validate:()=>validatePack(pack,config)};
  }
  return {createModule,validatePack};
});
