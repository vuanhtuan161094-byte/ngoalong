'use strict';

const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const consumables=require('../data/ngoalong/modules/inventory/consumables_engine.js');
const ui=require('../data/ngoalong/modules/inventory/consumables_ui.js');

const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_wiki_v1.json'),'utf8'));
const collections=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_collections_v1.json'),'utf8'));
const rewardTables=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/mobile_event_reward_tables_v1.json'),'utf8'));
const groupRules=JSON.parse(fs.readFileSync(path.join(root,'data/ngoalong/modules/inventory/item_groups_v1.json'),'utf8'));
const integration=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8');
const parserStart=integration.indexOf('// === WIKI-TYPED-ITEMS ===');
const parserEnd=integration.indexOf('// === END WIKI-TYPED-ITEMS ===');
const parse=new Function('NL_MOBILE_EVENT_COLLECTIONS','NL_MOBILE_EVENT_REWARD_TABLES',
  `${integration.slice(parserStart,parserEnd)};return nlTypedWikiFallback;`)(collections,rewardTables);
const sourceId='res_105',raw=source.items.find(row=>String(row.id)===sourceId);
assert.ok(raw,'Kim Qua Mật Lệnh source row must exist');
const recordStart=integration.indexOf('function nlMobileWikiRecord(');
const fallbackStart=integration.indexOf('function nlExposeMobileWikiCatalogue(');
const fallbackEnd=integration.indexOf('\nconst NL_MOBILE_WIKI_CATALOGUE=',fallbackStart);
const seedIds=source.items.filter(row=>String(row.id)!==sourceId).slice(0,161).map(row=>String(row.id));
const runtimeCatalogue={items:seedIds.map(id=>({id:'qa-source:'+id,sourceId:id,sourceEdition:'CURRENT_VNG_MOBILE_WIKI',integration:'PLAYABLE'}))};
const runtimeFallbacks=new Function('NL_ITEM_CATALOGUE','NL_MOBILE_INVENTORY','nlTypedWikiFallback',
  `${integration.slice(recordStart,parserStart)}${integration.slice(fallbackStart,fallbackEnd)};return nlExposeMobileWikiCatalogue(NL_MOBILE_INVENTORY);`)
  (runtimeCatalogue,source,parse);
const token=runtimeFallbacks.genericFallbacks.find(row=>String(row.sourceId)===sourceId);
assert.ok(token,'canonical fallback must expose Kim Qua Mật Lệnh as playable');
const pack={items:[token]};
const engine=consumables.createModule(pack,groupRules);
const start=Date.parse('2026-11-30T12:00:00Z'),nextWeek=Date.parse('2026-12-07T12:00:00Z');
const fresh=()=>({version:5,silver:50000,grain:100,iron:0,prestige:0,hero:{},roster:[],items:[],gear:{},
  nlContentC:{mobileCommanderLevel:10},nlItemsV1:{stacks:{},receipts:{},serial:0}});
const ok=result=>{assert.equal(result.ok,true,result.code);return result.state;};

test('Wiki use identity maps to a visibly simulated weekly task skip',()=>{
  assert.equal(raw.name,'Kim Qua Mật Lệnh');
  assert.match(raw.desc,/xong nhanh 1 nhiệm vụ Chinh Chiến tuần/);
  assert.equal(parse(raw,source,3).route,'weekly-task-skip');
  assert.equal(token.effectRule.kind,'COMPLETE_WEEKLY_TASK');
  assert.equal(token.effectRule.classification,'SIMULATED_WEEKLY_TASK_SKIP');
  assert.equal(token.acquisitionRule.classification,'SIMULATED_FALLBACK');
  const shop=ui.view(pack,engine,fresh(),{mode:'shop',search:sourceId});
  assert.ok(shop.includes('Mua · '+token.acquisitionRule.shopCost.silver+' Bạc'));
});

test('weekly gameplay progress, token completion, reward claim and duplicate receipts are Save-v5 safe',()=>{
  let state=fresh();
  for(let i=0;i<2;i++)state=ok(engine.recordWeeklyTask(state,'battle',1,start));
  let tasks=engine.weeklyTasks(state,start);
  assert.equal(tasks.find(x=>x.id==='battle').progress,2);
  assert.equal(tasks.find(x=>x.id==='battle').rewardClassification,'SIMULATED_WEEKLY_TASK_REWARD');
  const bought=ok(engine.buySourceBundle(state,token.id,'qa:weekly-buy',start));
  const bag=ui.view(pack,engine,bought,{mode:'bag',search:sourceId});
  assert.match(bag,/Hoàn tất nhanh 1 nhiệm vụ Chinh Chiến tuần/);
  assert.match(bag,/data-nli-item-action="complete-weekly-task"/);
  const option=token.effectRule.taskOptions.indexOf('battle');
  const skipped=engine.completeWeeklyTask(bought,token.id,option,'qa:weekly-skip',start);
  assert.equal(skipped.ok,true,skipped.code);
  assert.equal(skipped.state.nlItemsV1.stacks[token.id],undefined);
  assert.equal(skipped.state.nlContentC.weeklyCampaign.counts.battle,5);
  assert.equal(skipped.state.nlContentC.weeklyCampaign.skipped[0],'battle');
  assert.equal(skipped.state.version,5);
  const duplicate=engine.completeWeeklyTask(skipped.state,token.id,option,'qa:weekly-skip',start);
  assert.equal(duplicate.ok,true);
  assert.equal(duplicate.duplicate,true);
  const beforeSilver=skipped.state.silver,beforeGrain=skipped.state.grain;
  const claimed=engine.claimWeeklyTask(skipped.state,'battle','qa:weekly-claim',start);
  assert.equal(claimed.ok,true,claimed.code);
  assert.deepEqual(claimed.detail.reward,{silver:1600,grain:450});
  assert.equal(claimed.state.silver,beforeSilver+1600);
  assert.equal(claimed.state.grain,beforeGrain+450);
  assert.equal(claimed.state.nlContentC.weeklyCampaign.claimed.includes('battle'),true);
  assert.equal(claimed.state.version,5);
  const claimDuplicate=engine.claimWeeklyTask(claimed.state,'battle','qa:weekly-claim',start);
  assert.equal(claimDuplicate.ok,true);
  assert.equal(claimDuplicate.duplicate,true);
  const secondBought=ok(engine.buySourceBundle(skipped.state,token.id,'qa:weekly-buy-second'));
  const blocked=engine.completeWeeklyTask(secondBought,token.id,option,'qa:weekly-skip-complete',start);
  assert.equal(blocked.code,'WEEKLY_TASK_ALREADY_COMPLETE');
  assert.equal(blocked.state,secondBought);
  const saved=JSON.parse(JSON.stringify(claimed.state));
  assert.equal(engine.weeklyTasks(saved,start).find(x=>x.id==='battle').claimed,true);
  assert.equal(engine.weeklyTasks(saved,nextWeek).find(x=>x.id==='battle').progress,0);
  assert.equal(engine.weeklyTasks(saved,nextWeek).find(x=>x.id==='battle').claimed,false);
});

test('inventory UI sends the chosen weekly task index through the engine receipt path',()=>{
  let state=fresh();
  state=ok(engine.buySourceBundle(state,token.id,'qa:weekly-ui-buy',start));
  const events={},host={innerHTML:'',addEventListener:(type,fn)=>events[type]=fn,
    removeEventListener:type=>delete events[type],contains:()=>true};
  let current=state,receipt=0;
  ui.mount(host,{pack,engine,getState:()=>current,setState:next=>current=next,receiptId:()=>`qa:weekly-ui:${++receipt}`});
  const option=token.effectRule.taskOptions.indexOf('patrol');
  const control={hasAttribute:key=>['data-nli-item-action','data-nli-item-id','data-nli-item-index'].includes(key),
    getAttribute:key=>({'data-nli-item-action':'complete-weekly-task','data-nli-item-id':token.id,'data-nli-item-index':String(option)})[key]};
  events.click({target:{closest:()=>control}});
  assert.equal(current.nlItemsV1.stacks[token.id],undefined);
  assert.equal(current.nlContentC.weeklyCampaign.counts.patrol,4);
  assert.equal(current.version,5);
});

test('Content C routes real task counters into the same weekly Save-v5 state and displays claims',()=>{
  const content=fs.readFileSync(path.join(root,'tools/nl_content_c_runtime.js'),'utf8');
  const hookStart=content.indexOf('// Keep offline Chinh Chiến weeklies in the same Save-v5 content state');
  const hookEnd=content.indexOf('const floor=',hookStart);
  const panelStart=content.indexOf('function weeklyCampaignPanel(){');
  const panelEnd=content.indexOf('\nfunction campaignPanel',panelStart);
  assert.ok(hookStart>=0&&hookEnd>hookStart&&panelStart>=0&&panelEnd>panelStart);
  const current=fresh(),daily=[];
  const prior=(key,n=1)=>daily.push([key,n]);
  const wrapped=new Function('countTask','nlItemConsumableApi','game',
    `${content.slice(hookStart,hookEnd)};return countTask;`)(prior,engine,current);
  const renderPanel=new Function('nlItemConsumableApi','game','battle','btn','row','fmt','esc',
    `${content.slice(panelStart,panelEnd)};return weeklyCampaignPanel;`)
    (engine,current,null,(a,id,label,disabled)=>'<button data-nlc-action="'+a+'" data-nlc-id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>',
      (name,body,action)=>'<article>'+name+'|'+body+action+'</article>',String,String);
  wrapped('battle',3);
  assert.deepEqual(daily,[['battle',3]]);
  assert.equal(current.nlContentC.weeklyCampaign.counts.battle,3);
  assert.match(renderPanel(),/Chinh Chiến tuần · SIMULATED/);
  assert.match(renderPanel(),/3\/5/);
  wrapped('battle',2);
  assert.match(renderPanel(),/data-nlc-action="claim-weekly-task"/);
  assert.match(renderPanel(),/data-nlc-action="claim-weekly-task" data-nlc-id="battle" >Nhận thưởng/);
});

test('successful city construction records a weekly upgrade once and saves it',()=>{
  const content=fs.readFileSync(path.join(root,'tools/nl_content_c_runtime.js'),'utf8');
  const hookStart=content.indexOf('function nlContentCRecordCityResult(result){');
  const hookEnd=content.indexOf('\n}',hookStart)+2;
  assert.ok(hookStart>=0&&hookEnd>hookStart);
  const counts=[],saved=[];
  const handle=new Function('countTask','save',`${content.slice(hookStart,hookEnd)};return nlContentCRecordCityResult;`)
    ((key,n=1)=>counts.push([key,n]),()=>saved.push(true));
  assert.equal(handle({ok:true,duplicate:false,kind:'build'}),true);
  assert.deepEqual(counts,[['upgrade',1]]);assert.equal(saved.length,1);
  assert.equal(handle({ok:true,duplicate:true,kind:'build'}),false);
  assert.equal(handle({ok:true,duplicate:false,kind:'operate'}),false);
  assert.deepEqual(counts,[['upgrade',1]]);assert.equal(saved.length,1);
  const builder=fs.readFileSync(path.join(root,'tools/build_ngoa_long_mode.py'),'utf8');
  assert.match(builder,/onResult:result=>\{if\(typeof nlContentCRecordCityResult==='function'\)nlContentCRecordCityResult\(result\)/);
});
