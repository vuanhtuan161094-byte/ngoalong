// Run independently with node --test qa/nl_i04_staged.test.cjs.
// Build the same catalogue projection as canonical runtime, without booting the game.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=path.join(root,'data/ngoalong/modules/inventory');
const read=n=>fs.readFileSync(path.join(dir,n),'utf8'),json=n=>JSON.parse(read(n));
const native=require(path.join(dir,'engine.js')),i04=require(path.join(dir,'i04_engine.js')),locked=json('i04_runtime_rules.json'),rules=json('rules.json');
const bridge=fs.readFileSync(path.join(root,'tools/nl_item_integration_v1.js'),'utf8').split('const NL_ITEM_RULES = __NL_ITEMS_RULES__;')[0];
const pack=new Function('base','raw','events','tables','balance',`const window={NLItemBalanceV1:balance};const __NL_ITEMS_CATALOGUE__={...base,mobileSource:raw},__NL_MOBILE_EVENT_COLLECTIONS__=events,__NL_MOBILE_EVENT_REWARD_TABLES__=tables;\n`+bridge+'\nreturn NL_ITEM_CATALOGUE;')(json('catalogue.json'),json('mobile_wiki_v1.json'),json('mobile_event_collections_v1.json'),json('mobile_event_reward_tables_v1.json'),require(path.join(dir,'balance_v1.js')));
const api=i04.createModule(pack,rules,locked,native),now=new Date(2026,11,3,12).getTime(),day=api.periods(now).day;
const fresh=()=>({version:5,silver:10000000,grain:1000000,items:[],gear:{},hero:{},nlItemsV1:{serial:0,stacks:{},receipts:{}},nlContentC:{mobileCommanderLevel:440,trainingDaily:{day,wins:10}}});
test('all 966 actual catalogue IDs execute earned choice and duplicate is no-op',()=>{for(const [kind,list] of [['gear',locked.gear],['item',locked.items]])for(const [id,q] of Object.entries(list)){const f=fresh(),before=JSON.stringify(f),out=api.choice(f,kind,id,'t',now);assert.ok(out.ok,id+':'+out.code);assert.equal(JSON.stringify(f),before);assert.equal(out.state.silver,f.silver-q.silver);assert.equal(kind==='gear'?out.state.items[0].base===id:out.state.nlItemsV1.stacks[id]===1,true);assert.ok(api.choice(out.state,kind,id,'t',now).duplicate);}});
test('nine exact recipes retain UID and level, consume exact materials and settle once',()=>{for(const q of locked.recipes){const f=fresh();f.items.push({uid:'original',base:q.inputGear,lv:5,history:['old']});for(const m of q.materials)f.nlItemsV1.stacks[m.id]=m.quantity;const price=api.recipeQuote(f,'original',q.id);const out=api.craft(f,'original',q.id,'t');assert.ok(out.ok,q.id+':'+out.code);assert.deepEqual(out.state.items[0],{uid:'original',base:q.outputGear,lv:5,history:['old']});assert.equal(out.state.silver,f.silver-price.silver);assert.ok(q.materials.every(m=>!out.state.nlItemsV1.stacks[m.id]));assert.ok(api.craft(out.state,'original',q.id,'t').duplicate);}});
test('quota, eligibility, insufficient funds, capacity, receipt conflict and clock rollback',()=>{const g=Object.keys(locked.gear),i=Object.keys(locked.items);let f=fresh();f.nlContentC.trainingDaily.wins=2;assert.equal(api.choice(f,'item',i[0],'a',now).code,'ELIGIBLE_WINS_REQUIRED');f=fresh();f.silver=0;assert.equal(api.choice(f,'item',i[0],'a',now).code,'INSUFFICIENT_RESOURCES');f=fresh();const first=api.choice(f,'gear',g[0],'a',now);assert.ok(first.ok);assert.equal(api.choice(first.state,'gear',g[1],'b',now).code,'I04_QUOTA_REACHED');assert.equal(api.choice(first.state,'gear',g[1],'a',now).code,'RECEIPT_CONFLICT');assert.equal(api.choice(first.state,'item',i[0],'b',now-86400000).code,'I04_CLOCK_ROLLBACK');f=fresh();for(let n=0;n<3;n++){const out=api.choice(f,'item',i[n],'i'+n,now);assert.ok(out.ok);f=out.state;}assert.equal(api.choice(f,'item',i[3],'i3',now).code,'I04_QUOTA_REACHED');f=fresh();f.nlItemsV1.stacks[i[0]]=rules.limits.stackQuantity;const before=JSON.stringify(f);assert.equal(api.choice(f,'item',i[0],'full',now).code,'STACK_CAPACITY');assert.equal(JSON.stringify(f),before);});
test('two optional salvage routes have no invented box contents and no double settlement',()=>{for(const q of locked.salvage){const f=fresh();f.nlItemsV1.stacks[q.id]=1;const out=api.salvageBox(f,q.id,'a');assert.ok(out.ok);assert.equal(out.state.silver,f.silver+950);assert.equal(out.state.nlItemsV1.stacks[q.id],undefined);assert.ok(api.salvageBox(out.state,q.id,'a').duplicate);}});
test('context audit never converts unresolved materials to arbitrary output',()=>{const audit=api.contextualAudit();assert.ok(audit.total>0);assert.equal(audit.bound+audit.unresolved.length,audit.total);assert.ok(audit.rows.find(x=>x.id==='mobile-vng-item-361').consumers.some(x=>x.startsWith('i04-ung-long')));});

test('context transfers consume owned exact ID, preserve existing balances and reject replay or overflow',()=>{for(const id of ['mobile-vng-item-mat_26','mobile-vng-item-mat_27','mobile-vng-item-mat_28','mobile-vng-resource-res_62']){const f=fresh();f.nlItemsV1.stacks[id]=2;f.heroDevelopment={materials:{temperingStone:7}};const out=api.transferMaterial(f,id,1,'ctx');assert.ok(out.ok);assert.equal(out.state.nlItemsV1.stacks[id],1);assert.equal(out.state.heroDevelopment.materials.temperingStone,8);assert.equal(f.heroDevelopment.materials.temperingStone,7);assert.ok(api.transferMaterial(out.state,id,1,'ctx').duplicate);assert.equal(api.transferMaterial(out.state,id,2,'ctx').code,'RECEIPT_CONFLICT');f.heroDevelopment.materials.temperingStone=Number.MAX_SAFE_INTEGER;assert.equal(api.transferMaterial(f,id,1,'overflow').code,'RESOURCE_OVERFLOW');assert.equal(f.nlItemsV1.stacks[id],2);}});
test('native city delegation uses the existing receipt owner and does not mutate failed or duplicate inputs',()=>{const f=fresh(),nativeCity={act(g,input){g.nlCity={receiptIndex:{}};if(input.kind!=='harvest')return {ok:false,code:'INVALID_INTENT'};g.silver+=10;const receipt={ok:true,kind:input.kind,id:input.id,actionId:input.actionId};g.nlCity.receiptIndex[input.actionId]=receipt;return receipt;}};const input={kind:'harvest',id:'nl_city_residence',actionId:'city:1',now};const result=api.cityAction(f,nativeCity,input);assert.ok(result.ok);assert.equal(result.state.silver,f.silver+10);assert.ok(api.cityAction(result.state,nativeCity,input).duplicate);assert.equal(api.cityAction(result.state,nativeCity,{...input,id:'nl_city_mill'}).code,'RECEIPT_CONFLICT');assert.equal(api.cityAction(f,nativeCity,{...input,kind:'unknown'}).code,'INVALID_INTENT');assert.equal(f.nlCity,undefined);});

test('Save v5 receipt retirement migrates 10000 historical transactions and protects all three transaction owners',()=>{
 const f=fresh(),m=f.nlItemsV1;
 const gear=Object.keys(locked.gear)[0],item=Object.keys(locked.items)[0];
 const inventory=native.createModule(pack,rules);
 const consumables=require(path.join(dir,'consumables_engine.js')).createModule(pack,json('item_groups_v1.json'),inventory);
 const gift=JSON.stringify(['GIFT_BEAUTY','mobile-vng-item-fam_9',['beauty-a',2,100]]);
 const elite=JSON.stringify(['CONSUME_SOURCE_MATERIALS','mobile-elite:unlock:8:1',[{id:'mobile-vng-item-mat_63',quantity:3}]]);
 m.actionNonce=9996;
 m.receipts['nli:stage:1']='legacy-stage';
 m.receipts['nli:mobile-drop:legacy:items']='legacy-drop';
 m.receipts['nli:mobile-drop:pending:items']='pending-receipt';
 m.receipts['nl-training:2026-12-01:0']='daily-receipt';
 for(let i=1;i<=9996;i++)m.receipts['nli:ui:'+i]=JSON.stringify(['BUY_EQUIPMENT','b_sword']);
 m.receipts['nli:ui:1']=gift;m.receipts['nli:ui:2']=elite;
 m.pendingAwards={'mobile:pending':{receipt:'nli:mobile-drop:pending'}};
 f.nlContentC.mobileEliteUnlocked={'8':true};f.nlContentC.mobileEliteLevels={'8':1};f.nlContentC.mobileEliteSkills={'8':[1,0,0]};
 const beforeRefund=consumables.quoteEliteReset(f,'8');
 assert.ok(beforeRefund);assert.equal(beforeRefund.refund['mobile-vng-item-mat_63'],3);
 assert.equal(Object.keys(m.receipts).length,10000);
 assert.equal(native.compactReceipts(f),true);
 assert.ok(Object.keys(m.receipts).length<=260);
 assert.equal(m.retiredUiThrough,9740);
 assert.equal(m.archivedReceipts['nli:ui:1'],gift);assert.equal(m.archivedReceipts['nli:ui:2'],elite);
 assert.equal(m.receipts['nli:stage:1'],'legacy-stage');
 assert.equal(m.receipts['nli:mobile-drop:pending:items'],'pending-receipt');
 const restored=JSON.parse(JSON.stringify(f));
 assert.deepEqual(consumables.quoteEliteReset(restored,'8'),beforeRefund);
 const snapshot=JSON.stringify(restored);
 for(const id of ['nli:ui:3','nli:ui:3:gear','nli:mobile-drop:legacy:items']){
  assert.equal(inventory.grant(restored,[{id:gear,quantity:1}],id).code,'RECEIPT_RETIRED');
  assert.equal(consumables.use(restored,item,id).code,'RECEIPT_RETIRED');
  assert.equal(api.choice(restored,'gear',gear,id,now).code,'RECEIPT_RETIRED');
 }
 assert.equal(JSON.stringify(restored),snapshot);
 const out=api.choice(restored,'gear',gear,'nli:ui:9997',now);assert.ok(out.ok,out.code);
 assert.equal(out.state.items[0].base,gear);assert.equal(api.choice(out.state,'gear',gear,'nli:ui:9997',now).duplicate,true);
 assert.ok(inventory.grant(out.state,[{id:item,quantity:1}],'nli:ui:9998').ok);
});
