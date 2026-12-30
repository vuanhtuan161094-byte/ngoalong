// === NL-CLASSIC-A-V1: classic WEB resource labels, tax & named recruiting ===
// All fees / gates / cooldowns are PROJECT SIMULATED, not VNG coefficients.
// Save key, schema 5, legacy wood/iron/gems, 14 original heroes, Hero207 and receipts remain intact.
// U1.2: read-only compatibility milestones, never synthesize battle wins.
// Mobile supplies its validated NPC count after its registry initializes.
// One unique first-clear = one simulated legacy milestone, capped at 28;
// existing legacy progress is preserved, never added to Mobile progress.
// R4: temporary read projection for a single synchronous UI call. No state survives it.
var nlR4ReadProjection;
function nlR4WithProgressProjection(g,read){
 if(nlR4ReadProjection?.game===g)return read();
 const previous=nlR4ReadProjection;
 nlR4ReadProjection={game:g,values:new Map()};
 try{return read();}finally{nlR4ReadProjection=previous;}
}
function nlR4MemoRead(g,key,read){
 const scope=nlR4ReadProjection;
 if(!scope||scope.game!==g)return read();
 if(!scope.values.has(key))scope.values.set(key,read());
 return scope.values.get(key);
}
// V3: separate verified Web stages from Mobile onboarding and old Save permissions.
const NL_V3_REBIRTH_ITEM='nl-v3-rebirth-pill';
const NL_V3_REBIRTH_STAGES=Object.freeze([12,14,16,18,20,22,24,26,28,28]);
const NL_V3_REBIRTH_BOSSES=Object.freeze([12,16,20,24,28]);
function nlV3State(g=game){
 const mobile=typeof window.__NL_MOBILE_CLEAR_COUNT__==='function'?window.__NL_MOBILE_CLEAR_COUNT__(g):0;
 if(!g.nlProgressionV3||typeof g.nlProgressionV3!=='object'){
  g.nlProgressionV3={version:1,legacyMobileFloor:Math.min(28,mobile),legacyCommanderFloor:Math.min(440,10+2*mobile),danMilestones:{},danDaily:{day:null,count:0}};
 }
 const s=g.nlProgressionV3;
 s.legacyMobileFloor=Math.max(0,Math.min(28,Number.isSafeInteger(s.legacyMobileFloor)?s.legacyMobileFloor:0));
 if(!s.danMilestones||typeof s.danMilestones!=='object')s.danMilestones={};
 if(!s.danDaily||typeof s.danDaily!=='object')s.danDaily={day:null,count:0};
 return s;
}
function nlUnifiedProgression(g=game){
 const legacy=[...new Set((Array.isArray(g.cleared)?g.cleared:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=28))];
 const mobile=typeof window.__NL_MOBILE_CLEAR_COUNT__==='function'?window.__NL_MOBILE_CLEAR_COUNT__(g):0;
 const maps=typeof window.__NL_MOBILE_CAMPAIGN_PROGRESS__==='function'?window.__NL_MOBILE_CAMPAIGN_PROGRESS__(g).mapsCompleted:0;
 const baseline=typeof window.__NL_MOBILE_CLEAR_COUNT__==='function'?nlV3State(g).legacyMobileFloor:Math.min(28,Number(g.nlProgressionV3?.legacyMobileFloor)||0);
 return {legacyClears:legacy.length,mobileClears:mobile,mobileMaps:maps,milestone:Math.min(28,Math.max(legacy.length,baseline,Math.min(3,maps))),legacyStages:legacy,classification:'V3_WEB_AND_MOBILE_ONBOARDING_WITH_GRANDFATHERED_FLOOR'};
}
function nlV3WebGate(stage,g=game){return Array.isArray(g.cleared)&&g.cleared.includes(stage);}
function nlV3DanBalance(g=game){const n=g.nlItemsV1?.stacks?.[NL_V3_REBIRTH_ITEM];return Number.isSafeInteger(n)&&n>=0?n:0;}
function nlV3RebirthStage(rank){return NL_V3_REBIRTH_STAGES[Math.max(0,Math.min(9,rank-1))];}
function nlV3CommanderEarn(amount){
 if(!Number.isSafeInteger(amount)||amount<1||typeof nlItemConsumableApi==='undefined')return;
 const s=game.nlContentC||(game.nlContentC={});nlItemConsumableApi.advanceCommanderXp(s,amount);
}
function nlV3DailyCounter(key){
 const s=nlV3State(),today=dayId(),prior=s[key];
 const day=prior?.day!=null&&prior.day>today?prior.day:today;
 if(!prior||prior.day!==day)s[key]={day,count:0};
 const d=s[key];d.count=Number.isSafeInteger(d.count)&&d.count>=0?d.count:0;return d;
}
function nlV3RepeatXp(scale,boss){
 const d=nlV3DailyCounter('repeatXp');if(d.count>=10)return 0;
 const amount=Math.floor((30+2*scale)*(boss?3:1)*.1);d.count++;nlV3CommanderEarn(amount);return amount;
}
function nlV3GrantDan(qty,receipt){
 if(typeof nlItemApi==='undefined'||typeof nlItemHydrate!=='function')return false;
 nlItemHydrate();const result=nlItemApi.grant(game,[{id:NL_V3_REBIRTH_ITEM,quantity:qty}],receipt);
 if(!result.ok||result.duplicate)return false;
 Object.assign(game,result.state);return true;
}
function nlV3WebVictory(stage,first){
 const scale=Math.max(1,Math.min(90,Math.round(1+(stage-1)*89/27))),boss=[2,5,8,12,16,20,24,28].includes(stage);
 if(first)nlV3CommanderEarn((30+2*scale)*(boss?3:1));else nlV3RepeatXp(scale,boss);
 if(NL_V3_REBIRTH_STAGES.includes(stage)&&!nlV3State().danMilestones[stage]){
  if(nlV3GrantDan(5,'nli:v3-dan:milestone:'+stage))nlV3State().danMilestones[stage]=true;
 }else if(!first&&NL_V3_REBIRTH_BOSSES.includes(stage)){
  const d=nlV3DailyCounter('danDaily');
  if(d.count<5&&nlV3GrantDan(1,'nli:v3-dan:repeat:'+d.day+':'+(d.count+1)))nlV3DailyCounter('danDaily').count++;
 }
 save();renderResources();
}
function nlProgressionGate(n,g=game){
 if(!Number.isInteger(n)||n<0)return false;
 const p=nlUnifiedProgression(g);
 return n===0||p.legacyStages.includes(n)||p.milestone>=n;
}
// Both native floors 1-20 and the Content C extension use this single gate.
// A Mobile-first Save must not be forced into the legacy 28-stage route.
towerAvailable=function(){return nlProgressionGate(3);};
// Observed native tutorial goals. No new reward or gameplay gate.
const NL_PLAYER_GUIDE_LESSONS=Object.freeze([
 ['nation','Chọn quốc gia','Chọn Ngụy, Thục hoặc Ngô. Mỗi nước có ba tướng khởi đầu. Xác nhận trước khi xây thành và xuất chinh.','Chọn quốc gia'],
 ['palace','Thành Chính cấp 2','Nâng Thành Chính lên cấp 2 để mở điều kiện xây Kho Lương, Cửa Hiệu, Kho và Thao Trường. Xem chi phí trước khi nâng.','Đến Thành Chính'],
 ['market','Chợ cấp 2','Chợ tăng thu nhập Bạc tự động mỗi 10 giây. Nâng lên cấp 2.','Đến Chợ'],
 ['farm','Nông Trại cấp 2','Nông Trại tạo Lương để xây dựng, tuyển binh và xuất chinh. Nâng lên cấp 2.','Đến Nông Trại'],
 ['mine','Mỏ Bạc cấp 2','Mỏ Bạc tạo Bạc tự động. Nâng lên cấp 2 và xem sản lượng thật.','Đến Mỏ Bạc'],
 ['recruit','Nhận võ tướng đầu tiên','Triệu Vân được chiêu mộ miễn phí. Mở Tửu Quán và xác nhận chiêu mộ.','Mở Tửu Quán'],
 ['formation','Bày binh bố trận','Đặt Triệu Vân vào ô trống của trận đồ 3×3. Tối đa 5 tướng. Nếu thiếu quân, nhận Nghĩa Binh hoặc tuyển và cấp quân ở Doanh Trại.','Bày trận'],
 ['campaign','Xuất chinh lần đầu','Kiểm tra quân số rồi khiêu chiến NPC đang mở trong Chinh Phạt. Xem kết quả và chiến lợi phẩm.','Đi chinh phạt'],
 ['training','Phát triển đội hình','Bổ sung quân tổn thất tại Doanh Trại, sau đó huấn luyện võ tướng một lần.','Huấn luyện']
]);
// Guide projection only. The city engine, item API, native research, battle
// and hero receipts remain the sole owners of all gameplay changes.
const NL_GUIDE_RESOURCE_NAMES=Object.freeze({silver:'Bạc',grain:'Lương',prestige:'Uy danh',merit:'Chiến công',iron:'Sắt',wood:'Gỗ',gems:'Ngọc'});
function nlGuideCost(cost){return Object.entries(cost||{}).map(([k,v])=>Number(v).toLocaleString('vi-VN')+' '+(NL_GUIDE_RESOURCE_NAMES[k]||k)).join(' · ');}
function nlGuideAffordable(g,cost){return !!cost&&Object.entries(cost).every(([k,v])=>Number.isFinite(v)&&v>=0&&(Number(k==='merit'?g.nlClassicA?.merit:g[k])||0)>=v);}
function nlGuideJourney(g,p,ctx){
 const levels=g.buildings||{},roster=(g.roster||[]).filter(id=>g.hero?.[id]),slots=(g.slots||[]).filter(id=>roster.includes(id)),receipts=g.heroDevelopment?.receipts||[];
 const trained=receipts.some(r=>r.system==='training-batch')||Object.values(g.heroDevelopment?.refundLedger||{}).some(a=>Array.isArray(a)&&a.some(r=>r.system==='training-batch'));
 const developed=Object.values(g.hero||{}).some(h=>h.level>=2);
 const seen=(re)=>(g.logs||[]).some(l=>re.test(String(l?.msg||'')));
 const pastItem=(kind)=>Object.values(g.nlItemsV1?.receipts||{}).some(v=>typeof v==='string'&&v.startsWith('["'+kind+'",'));
 const equipment=Object.values(g.gear||{}).some(x=>Object.values(x||{}).some(Boolean));
 const strengthened=(g.items||[]).some(x=>x.lv>=2)||pastItem('REINFORCE');
 const research=Object.values(g.technology||{}).some(v=>v>0);
 // Onboarding recognizes an earned NPC victory, without changing progression gates.
 const firstWin=p.milestone>0||p.mobileClears>0||p.legacyClears>0,experienced=p.legacyClears>0||p.mobileClears>=2;
 const town=g.nlCity||{},job=town.construction||null,hall=Math.max(Number(levels.palace)||0,Number(town.levels?.nl_city_hall)||0);
 const missions=[],buildings=[];
 const add=(id,title,desc,route,done=false,blocked='',extra={})=>{
  const m={id,title,desc,route,cta:'Đi tới',done:!!done,surpassed:false,blocked:String(blocked||''),group:'main',...extra};
  if(m.done||m.surpassed)m.blocked='';
  missions.push(m);return m;
 };
 const introDone={nation:!!g.nationLocked||firstWin,palace:hall>=2,market:levels.market>=2,farm:levels.farm>=2,mine:levels.mine>=2,recruit:roster.includes('zhao'),formation:slots.includes('zhao')||slots.length>=5,campaign:firstWin,training:trained||experienced&&developed};
 NL_PLAYER_GUIDE_LESSONS.forEach(([id,title,desc,cta],i)=>{
  const isBuild=['palace','market','farm','mine'].includes(id),cost=isBuild?ctx.legacyCost(id):null;
  let blocked=isBuild&&!introDone[id]&&!nlGuideAffordable(g,cost)?'Thiếu tài nguyên · '+nlGuideCost(cost):'';
  if(isBuild&&id==='palace'&&job?.id==='nl_city_hall')blocked='Thành Chính đang xây';
  if(id==='training'&&!firstWin)blocked='Sau trận đầu';
  if(id==='training'&&firstWin&&ctx.trainingReady===false)blocked='Thiếu tài nguyên hoặc đã đạt giới hạn cấp';
  add(id,title,desc,isBuild?'legacy:'+id:id,introDone[id],blocked,{cta,group:'intro',surpassed:!introDone[id]&&(experienced||firstWin&&i<7),cost,targetLevel:isBuild?2:null});
 });
 // Native army logistics. A full reserve or already full active army does
 // not require wasteful enlistment. Old experienced saves need not repeat
 // introductory logistics just to make the tutorial counter turn green.
 const army=ctx.army||{},enlist=army.enlist||{},militia=army.militia||{};
 const enlisted=(g.activity?.counts?.enlist||0)>0||(g.nlContentC?.nlMilitiaA02?.claimed||0)>0||seen(/^(Chiêu mộ \d+ quân dự bị|Nghĩa Binh miễn phí)/);
 const missing=slots.filter(id=>ctx.heroCap(id)>g.hero[id].troops).sort((a,b)=>(ctx.heroCap(b)-g.hero[b].troops)-(ctx.heroCap(a)-g.hero[a].troops));
 const fullReserve=Number.isFinite(enlist.cap)&&enlist.reserve>=enlist.cap;
 const supplyDone=enlisted||fullReserve;
 add('supply','Bổ sung quân dự bị','Doanh Trại: nhận Nghĩa Binh miễn phí nếu còn lượt, hoặc mở Chiêu binh để xem số quân và phí trước khi xác nhận.','barracks',supplyDone,!firstWin?'Sau trận đầu':(!enlist.allowed&&!militia.allowed&&!supplyDone?'Kho quân đầy, hết lượt hoặc thiếu Bạc/Lương':''),{cta:'Đến Doanh Trại',group:'main',surpassed:!supplyDone&&experienced});
 add('garrison','Cấp quân cho võ tướng','Chọn một tướng đang thiếu quân, bấm Cấp quân. Không tự tiêu Bạc; chuyển quân từ kho dự bị sang tướng.','barracks',seen(/^Cấp \d+ quân cho /)||!missing.length,!firstWin?'Sau trận đầu':g.reserve<=0?'Cần bổ sung quân dự bị':'',{cta:'Cấp quân',heroId:missing[0]||null,group:'main',surpassed:experienced});
 add('equip','Mặc trang bị đầu tiên','Chọn tướng, xem trang bị đang sở hữu rồi bấm Trang bị. Đồ mở theo cấp tướng và ô trang bị thực tế.','equipment',equipment||pastItem('EQUIP'),!firstWin?'Sau trận đầu':ctx.equipReady===false?'Cần trang bị phù hợp với cấp tướng và ô trang bị':!(g.items||[]).length?'Cần nhận hoặc mua trang bị':'',{cta:'Mở Trang Bị'});
 add('reinforce','Cường hóa trang bị','Chọn món đồ đang sở hữu, xem phí và cường hóa một lần. Dùng nút xác nhận thật, không tự trừ tài nguyên.','equipment',strengthened,!firstWin?'Sau trận đầu':!(g.items||[]).length?'Chưa có trang bị':ctx.reinforceReady===false?'Chưa đủ tài nguyên hoặc đã đạt cấp tối đa':'',{cta:'Cường hóa'});
 const techRows=ctx.techs||[];
 const availableTech=techRows.find(t=>!t.done&&!t.blocked);
 add('research','Nghiên cứu khoa kỹ','Quân Sư Phủ: chọn một khoa kỹ đủ điều kiện, xem chi phí và nghiên cứu để tăng sức mạnh hoặc sản lượng.','tech',research,!firstWin?'Sau trận đầu':availableTech?'':'Nâng Quân Sư Phủ hoặc tích lũy tài nguyên',{cta:'Nghiên cứu',selector:availableTech?'[data-research="'+availableTech.id+'"]':'[data-research]'});
 const assigned=Object.values(g.nlContentC?.mobileTroopAssigned||{}).some(Boolean);
 add('troops','Chọn binh chủng cho tướng','Mở Binh Chủng, xem sáu chỉ số và điều kiện Thành Chính, Doanh Trại, cấp Chỉ huy. Chỉ xác nhận dòng quân hợp lệ.','hero:troops',assigned,!firstWin?'Sau trận đầu':ctx.troop?.ready===false?'Cần mở điều kiện binh chủng tại Doanh Trại / cấp Chỉ huy':'' ,{cta:'Chọn binh chủng',heroId:ctx.troop?.heroId||null,troopId:ctx.troop?.troopId||null});
 const canClaim=(ctx.tasks||[]).some(t=>!g.activity?.claimed?.includes(t.id)&&(g.activity?.counts?.[t.id]||0)>=t.target);
 add('daily','Nhận thưởng nhiệm vụ','Nhiệm Vụ: nhận thưởng của nhiệm vụ ngày đã đủ tiến độ; các mục tiêu hướng dẫn không phát sinh thưởng riêng.','quests-native',(g.activity?.claimed||[]).length>0,!canClaim?'Chưa có nhiệm vụ ngày đủ điều kiện':'',{cta:'Nhận thưởng',selector:'[data-claim]:not([disabled])'});
 // Native city catalogue: one goal per actual building ID, including
 // compatibility facilities as optional routes, not mandatory blockers.
 const ordered=[...(ctx.catalog?.buildings||[])].sort((a,b)=>(a.unlock?.hallLevel||1)-(b.unlock?.hallLevel||1));
 const effects={taxCollectionBonus:'Tăng hiệu quả thu thuế',grainStorageFlat:'Tăng sức chứa Lương',silverStorageFlat:'Tăng sức chứa Bạc',equipmentOfferTier:'Mở bậc hàng trang bị',inventorySlotFlat:'Tăng ô kho đồ',heroTrainingXpMultiplierBonus:'Tăng kinh nghiệm huấn luyện',heroInheritanceFlat:'Hỗ trợ kế thừa',equipmentUpgradeDiscount:'Giảm phí nâng cấp trang bị',troopTierAccessFlat:'Hỗ trợ mở bậc quân',cavalryHpMultiplierBonus:'Tăng HP Kỵ binh',trialTowerAccessFlat:'Hỗ trợ Tháp Thí Luyện',reserveCapacityFlat:'Tăng kho quân dự bị',ironEscrowFlat:'Tăng sức chứa nguyên liệu',tradeRevenueMultiplierBonus:'Tăng thu nhập giao thương',huntRewardBonus:'Tăng thưởng săn bắn',navalShipCapacityFlat:'Tăng sức chứa thuyền',navalTradeTimeReduction:'Giảm thời gian mậu dịch biển',silverProductionMultiplierBonus:'Tăng sản lượng Bạc',navalTrainingXpMultiplierBonus:'Tăng hiệu quả luyện thủy quân',navalTradeCapacityFlat:'Hỗ trợ giao thương biển',navalDurabilityMultiplierBonus:'Tăng độ bền thủy quân',navalStorageFlat:'Tăng kho hải quân',heroSkillPowerMultiplierBonus:'Hỗ trợ sức mạnh chiến pháp',cityTaxCapacityFlat:'Tăng hạn mức thu thuế'};
 const resource=b=>NL_GUIDE_RESOURCE_NAMES[b.production?.resource]||b.production?.resource;
 for(const b of ordered){
  const level=b.id==='nl_city_hall'?hall:Number(town.levels?.[b.id])||0,gate=b.unlock||{},compat=ctx.compat.includes(b.id);
  const locks=[];if(gate.hallLevel&&hall<gate.hallLevel)locks.push('Thành Chính cấp '+gate.hallLevel);
  if(gate.legacyBuilding&&(levels[gate.legacyBuilding]||0)<gate.minLevel)locks.push((ctx.legacyNames[gate.legacyBuilding]||gate.legacyBuilding)+' cấp '+gate.minLevel);
  const cost=level<b.levelCap?ctx.cityCost(b,level+1):null;
  const purpose=[b.production?'Sản xuất '+resource(b):'',...(b.effects||[]).map(e=>effects[e.target]||'Hỗ trợ '+String(e.consumer||b.category)),...(b.actions||[]).map(a=>a.label)].filter(Boolean).join(' · ')||'Quản lý công trình';
  const pending=job?.id===b.id;
  const reason=pending?'Đang xây cấp '+job.targetLevel:locks.length?'Cần '+locks.join(' và '):job?'Đang có công trình khác xây':level>=b.levelCap?'':!nlGuideAffordable(g,cost)?'Thiếu tài nguyên · '+nlGuideCost(cost):'';
  const row={id:b.id,name:b.name,level,hallLevel:gate.hallLevel||1,maxLevel:b.levelCap,compat,ready:!locks.length,reason,cost,purpose,pending,gate:locks.join(' và ')};
  buildings.push(row);
  if(b.id==='nl_city_hall')continue; // alias of the same native palace; never charge twice.
  add('build:'+b.id,'Xây '+b.name,purpose+'. '+(level?'Đã có cấp '+level:reason||'Mở cửa sổ công trình để xem phí và thời gian.'),'build:'+b.id,level>=1,reason,{cta:'Đến công trình',group:compat?'optional-city':'city',buildingId:b.id,hallLevel:row.hallLevel,cost});
 }
 for(const target of [...new Set(ordered.filter(b=>!ctx.compat.includes(b.id)).map(b=>b.unlock?.hallLevel||1))].filter(n=>n>2).sort((a,b)=>a-b)){
  const cost=ctx.legacyCost('palace');
  add('hall:'+target,'Thành Chính cấp '+target,'Mở nhóm công trình theo điều kiện cấp '+target+'. Mỗi lần dùng đúng nút nâng cấp Thành Chính.','legacy:palace',hall>=target,job?.id==='nl_city_hall'?'Thành Chính đang xây':hall<target-1?'Nâng lần lượt đến cấp '+(target-1):!nlGuideAffordable(g,cost)?'Thiếu tài nguyên · '+nlGuideCost(cost):'',{cta:'Nâng Thành Chính',group:'city',hallLevel:target,cost});
 }
 for(const id of ['barracks','academy','tavern']){
  const current=Number(levels[id])||0,cost=ctx.legacyCost(id);
  // Tavern has a real recruitment route; no pretend upgrade control.
  if(id==='tavern')continue;
  add('legacy:'+id,(ctx.legacyNames[id]||id)+' cấp 2',id==='barracks'?'Tăng sức chứa và khả năng dẫn quân. Mở cửa sổ nâng Doanh Trại hiện có.':'Mở thêm giới hạn nghiên cứu. Xem giá nâng Quân Sư Phủ.','legacy:'+id,current>=2,!nlGuideAffordable(g,cost)?'Thiếu tài nguyên · '+nlGuideCost(cost):'',{cta:'Đi tới công trình',group:'city',hallLevel:1,cost});
 }
 // All eight actual research rows; no parallel research currency or quote.
 for(const t of techRows)add('research:'+t.id,'Nghiên cứu '+t.name,t.desc||'Xem chỉ số và chi phí tại Quân Sư Phủ.','tech',t.done,t.blocked,{group:'optional-tech',selector:'[data-research="'+t.id+'"]',cta:'Đến khoa kỹ',cost:t.cost});
 // Hero features retain native per-hero conditions. Offer contextual lessons
 // at actual system gates, never claim that a generic stage gate suffices.
 for(const f of ctx.heroFeatures||[])add('hero:'+f.id,f.name,'Kiểm tra điều kiện của tướng đang sở hữu và nguyên liệu thật trong cửa sổ '+f.name+'. '+f.desc,'hero:'+f.id,f.done,f.blocked,{group:'optional-hero',cta:'Mở '+f.name});
 const campaign=ctx.campaign||{},target=campaign.next;
 const complete=!!campaign.complete;
 for(const n of [3,5,10,20,28])add('milestone:'+n,'Thắng '+n+' NPC','Mốc hướng dẫn (không phải điều kiện mở khóa mới). Tiếp tục NPC đủ điều kiện trong Chinh Phạt.','campaign',p.mobileClears>=n,complete?'Đã hoàn tất chiến dịch':target?'':'Kiểm tra cấp Chỉ huy và cửa ải',{group:'milestone',cta:'Đi chinh phạt'});
 add('campaign-next',complete?'Chiến dịch hoàn thành':target?'Chinh phạt '+target.name:'Tiếp tục chinh phạt',complete?'Đã hoàn thành toàn bộ bản đồ và NPC trong chiến dịch.':target?target.mapName+' · NPC '+(p.mobileClears+1)+'/'+(campaign.total||'?')+'. Kiểm tra đội hình, quân số và Quân lệnh trước khi xuất chiến.':'Kiểm tra cấp Chỉ huy, điều kiện mở bản đồ và tiến độ NPC. Không tự mở phó bản.','campaign',complete,target||complete?'':'Chưa có NPC đủ điều kiện',{group:'continuous',cta:'Đến NPC tiếp'});
 // Priority is guidance only, not a new unlock. Preserve the opening sequence.
 // Once the first battle is over, do practical preparation, then attainable
 // city construction. During timed building or lack of resources, advance the
 // campaign. Never force compatibility activities or costly side systems.
 const pending=m=>!m.done&&!m.surpassed&&!m.blocked;
 let next=missions.find(m=>m.group==='intro'&&pending(m));
 if(!next&&firstWin)next=missions.find(m=>m.group==='main'&&pending(m));
 if(!next&&firstWin){
  const candidates=missions.filter(m=>m.group==='city'&&pending(m));
  next=candidates.find(m=>m.id.startsWith('build:'))||candidates.find(m=>m.id.startsWith('legacy:'))||candidates.find(m=>m.id.startsWith('hall:'));
 }
 if(!next&&firstWin&&complete)next=missions.find(m=>['optional-city','optional-tech'].includes(m.group)&&pending(m));
 if(!next)next=missions.find(m=>m.id==='campaign-next'&&pending(m));
 if(!next&&!complete){
  add('recover','Chuẩn bị tài nguyên và quân lực','Kiểm tra Chợ, Nông Trại, Mỏ Bạc, thu thuế và nhiệm vụ đã đạt. Bổ sung quân, rồi xem lại điều kiện chinh phạt.','city',false,'',{group:'continuous',cta:'Về thành trì'});
  next=missions.at(-1);
 }
 return {missions,buildings,activeMission:next?.id||'',trained,complete,hall};
}
window.__NL_PLAYER_GUIDE_STATE__=()=>nlR4WithProgressProjection(game,()=>{
 const p=nlUnifiedProgression(game);
 const ownedGear=new Set(Object.values(game.gear||{}).flatMap(o=>Object.values(o||{})).filter(x=>x!=null).map(String));
 const gearHeroId=game.roster.includes(game.heroDevelopment?.selectedHero)?game.heroDevelopment.selectedHero:game.roster[0];
 const gearModels=typeof NL_ITEM_CATALOGUE!=='undefined'?NL_ITEM_CATALOGUE.equipment:null;
 const ctx={catalog:typeof NL_CITY_CATALOG!=='undefined'?NL_CITY_CATALOG:null,
  compat:typeof NL_A2_COMPAT_BUILDINGS!=='undefined'?NL_A2_COMPAT_BUILDINGS:[],
  legacyNames:Object.fromEntries(Object.entries(BUILDINGS).map(([id,b])=>[id,b.name])),
  legacyCost:id=>buildingCost(id),cityCost:(b,n)=>typeof nlCityHook!=='undefined'?nlCityHook.engine.nextCost(b,n):null,
  heroCap:id=>heroCap(id),army:window.__NL_GUIDE_ARMY_STATUS__?.()||{},tasks:TASKS,
  equipReady:gearModels&&!Object.values(game.gear||{}).some(x=>Object.values(x||{}).some(Boolean))?game.items.some(item=>{const model=gearModels.find(x=>x.id===item.base&&x.integration==='PLAYABLE');return !!model&&!ownedGear.has(String(item.uid))&&(game.hero[gearHeroId]?.level||0)>=(model.requiredLevel||1);}):undefined,
  trainingReady:window.__NL_GUIDE_TRAINING_READY__?.(),
  troop:p.milestone>0?window.__NL_GUIDE_TROOP_STATUS__?.():null,
  reinforceReady:typeof nlItemApi==='undefined'||(game.items||[]).some(x=>x.lv>=2)?undefined:(game.items||[]).some(item=>{try{const cost=nlItemApi.reinforcementCost(item.lv,game,item.base),currency=Object.fromEntries(Object.entries(cost).filter(([k])=>Object.hasOwn(NL_GUIDE_RESOURCE_NAMES,k)));return nlGuideAffordable(game,currency)&&(cost.materials||[]).every(m=>(game.nlItemsV1?.stacks?.[m.id]||0)>=m.quantity);}catch(_e){return false;}}),
  techs:Object.entries(TECHNOLOGY).map(([id,t])=>{
   const lv=Number(game.technology?.[id])||0,cost=lv<t.max?techCost(id):null;
   const blocked=lv>=t.max?'Đã tối đa':(game.buildings?.academy||0)<Math.ceil((lv+1)/NLR03_RESEARCH.progression.academyLevelsPerTechLevel)?'Cần nâng Quân Sư Phủ':!nlGuideAffordable(game,cost)?'Thiếu tài nguyên · '+nlGuideCost(cost):'';
   return {id,name:t.name,desc:t.desc,done:lv>=1,blocked,cost};
  }),heroFeatures:window.__NL_GUIDE_HERO_FEATURES__?.()||[],campaign:window.__NL_GUIDE_CAMPAIGN_TARGET__?.()||{}};
 const journey=nlGuideJourney(game,p,ctx);
 return {...journey,legacyClears:p.legacyClears,mobileClears:p.mobileClears,roster:[...game.roster],slots:[...game.slots],selectedHero,battle:!!battle,levels:{...game.buildings},army:ctx.army};
});
// Test only the read-only planner with native-shaped states; the browser QA
// separately exercises real controls, exact payments and Save reload.
if(window.__P2_ENABLE_QA__){
 window.__NL_GUIDE_PLAN_QA__=nlGuideJourney;
 window.__NL_GUIDE_NATIVE_QUOTE_QA__=Object.freeze({
  building:id=>BUILDINGS[id]?structuredClone(buildingCost(id)):null,
  research:id=>TECHNOLOGY[id]?structuredClone(techCost(id)):null,
  garrison:id=>game.hero[id]?Math.max(0,Math.min(160,game.reserve,heroCap(id)-game.hero[id].troops)):0,
  reinforcement:(uid,target)=>{const item=game.items.find(x=>String(x.uid)===String(uid));return item?structuredClone(nlItemApi.reinforcementCost(item.lv,game,item.base,target||item.lv+1)):null;},
  task:id=>structuredClone(TASKS.find(t=>t.id===id)||null)
 });
}
// Confirm the default faction by the same existing lock as another choice.
const nlGuideNationRender=renderNation,nlGuideNationChange=changeNation;
renderNation=function(){
 const html=nlGuideNationRender.apply(this,arguments);
 return game.nationLocked||game.cleared.length||battle?html:html.replace('data-nation="'+game.nation+'" disabled>Đã chọn','data-nation="'+game.nation+'">Chọn thế lực');
};
changeNation=function(id){
 if(id!==game.nation)return nlGuideNationChange.apply(this,arguments);
 if(!NATIONS[id]||game.nationLocked||game.cleared.length||battle)return;
 game.nationLocked=true;log('Tuyên thệ quốc gia '+NATIONS[id].name+'.');save();toast('Đã chọn phe '+NATIONS[id].name);render();
};
window.__NL_PLAYER_GUIDE_ROUTE__=step=>{
 if(battle)return false;
 if(step==='formation'){
  if(game.roster.includes('zhao'))selectedHero='zhao';tab='formation';render();toast('Đặt Triệu Vân vào một ô trống.');return true;
 }
 if(['city','nation','campaign','barracks','quests','equipment','tech','tower','arena','world','heroes','journal'].includes(step)){tab=step;render();if(step==='campaign')toast('Khiêu chiến NPC đang mở trong Chinh Phạt.');return true;}
 return false;
};
// Select the existing city's panel, never the paid Build action.
window.__NL_PLAYER_GUIDE_CITY__=id=>{
 if(battle||!NL_CITY_CATALOG.buildings.some(b=>b.id===id))return false;
 if(typeof NL_A2_COMPAT_BUILDINGS!=='undefined'&&NL_A2_COMPAT_BUILDINGS.includes(id))nlA2AdvancedCity=true;
 const result=nlCityHook.panel.select(id);if(!result?.ok)return false;
 tab='city';render();return true;
};
// One existing Nhiem Vu page. All goals and the full building catalogue
// are available; collapsible chapters avoid hundreds of visible cards.
const nlGuideQuestRender=renderQuests;
renderQuests=function(){
 const p=window.__NL_PLAYER_GUIDE_STATE__(),next=p.missions.find(m=>m.id===p.activeMission);
 const status=m=>m.done?'done':m.surpassed?'surpassed':m.id===p.activeMission?'active':m.blocked?'blocked':'pending';
 const row=m=>'<div class="nl-guide-mission" data-nl-guide-mission="'+esc(m.id)+'" data-group="'+esc(m.group)+'" data-status="'+status(m)+'"><b>'+esc(m.title)+'</b><small>'+({done:'Hoàn thành',surpassed:'Đã vượt giai đoạn',active:'Đang thực hiện',blocked:'Chưa thực hiện được',pending:m.group==='optional-hero'?'Xem điều kiện':'Có thể thực hiện'}[status(m)])+'</small><p>'+esc(m.desc)+'</p>'+(m.blocked?'<p class="nl-guide-reason">'+esc(m.blocked)+'</p>':'')+(m.cost&&!m.done&&!m.surpassed?'<small>'+esc(nlGuideCost(m.cost))+'</small>':'')+(!m.done&&!m.surpassed?'<button type="button" class="dark-button" data-nl-guide-open="'+esc(m.id)+'">'+esc(m.cta)+'</button>':'')+'</div>';
 const chapter=(title,groups,open=false)=>{
  const rows=p.missions.filter(m=>groups.includes(m.group)),done=rows.filter(m=>m.done||m.surpassed).length;
  return rows.length?'<details '+(open?'open':'')+'><summary>'+esc(title)+' · '+done+'/'+rows.length+'</summary><div class="nl-guide-mission-list">'+rows.map(row).join('')+'</div></details>':'';
 };
 const catalog=p.buildings.map(b=>'<div class="nl-guide-building"><b>'+esc(b.name)+'</b><small>Cấp '+b.level+'/'+b.maxLevel+' · '+esc(b.pending?'Đang xây':b.ready?'Đã mở':'Chưa mở')+(b.compat?' · Mở rộng':'')+'</small><p>'+esc(b.purpose)+'</p>'+(b.reason?'<p>'+esc(b.reason)+'</p>':'')+'<button class="dark-button" data-nl-guide-open="'+esc(b.id==='nl_city_hall'?'legacy:palace':'build:'+b.id)+'">Xem công trình</button></div>').join('');
 const legacy=(typeof NL_CITY_CATALOG!=='undefined'?NL_CITY_CATALOG.legacy:[]).map(b=>'<div class="nl-guide-building"><b>'+esc(b.label)+'</b><small>Cấp '+(p.levels[b.id]||0)+' · Có sẵn</small><p>'+esc(BUILDINGS[b.id]?.desc||b.function||'')+'</p><button class="dark-button" data-nl-guide-open="'+esc(b.id==='barracks'?'barracks':b.id==='tavern'?'hero:recruit':b.id==='academy'?'tech':'legacy:'+b.id)+'">Đi tới</button></div>').join('')+'<div class="nl-guide-building"><b>Tửu Quán</b><small>Cấp '+(p.levels.tavern||1)+'</small><p>Chiêu mộ danh tướng theo điều kiện của từng đường tuyển.</p><button class="dark-button" data-nl-guide-open="hero:recruit">Mở Tửu Quán</button></div>';
 return nlGuideQuestRender.apply(this,arguments)+'<section class="panel mini-box nl-guide-roadmap" data-nl-guide-roadmap="1"><h3>Lộ trình tân thủ & phát triển</h3><div class="nl-guide-roadmap-head"><div><b>'+(next?'Tiếp theo: '+esc(next.title):'Đã hoàn thành mục tiêu chính hiện có')+'</b><p>Đề xuất theo Save hiện tại; không khóa chức năng và không tự nhận thưởng.</p></div>'+(next?'<button class="gold-button" data-nl-guide-open="'+esc(next.id)+'">Đi tới</button>':'')+'<button class="dark-button" data-nl-guide-open="campaign">Chinh phạt</button></div>'+chapter('I · Lập quốc và trận đầu',['intro'],!p.mobileClears)+chapter('II · Quân nhu, trang bị, khoa kỹ',['main'],!!p.mobileClears&&!!next&&next.group==='main')+chapter('III · Kiến thiết và mở công trình',['city'],next?.group==='city')+chapter('IV · Chinh phạt chính tuyến',['milestone','continuous'],next?.group==='continuous')+chapter('V · Phát triển tướng và khoa kỹ',['optional-hero','optional-tech'])+chapter('VI · Công trình mở rộng',['optional-city'])+'<details><summary>Tất cả công trình và chức năng · '+(p.buildings.length+7)+' bản ghi danh mục + Tửu Quán (Thành Chính dùng chung)</summary><div class="nl-guide-mission-list">'+legacy+catalog+'</div></details></section>';
};
if(window.__P2_ENABLE_QA__)window.__NL_PROGRESS_QA__=Object.freeze({snapshot:()=>nlUnifiedProgression(),gate:n=>nlProgressionGate(n)});
// Shared recruit transaction. Adapters retain their verified route-specific rules;
// all use the same single debit, roster grant, task, receipt and Save.
// === SHARED-RECRUIT-GRANT ===
function nlRecruitGrant(target,q){
 if(!target||!q||typeof q.id!=='string'||!q.id||['__proto__','constructor','prototype'].includes(q.id)||!Array.isArray(target.roster)||!target.hero||typeof target.hero!=='object'||Array.isArray(target.hero)||target.roster.includes(q.id)||Object.hasOwn(target.hero,q.id))return false;
 if(!Number.isSafeInteger(q.silver??0)||(q.silver??0)<0||!Number.isSafeInteger(q.soul??0)||(q.soul??0)<0)return false;
 const legendary=typeof window!=='undefined'?window.__NL_MOBILE_RECRUIT__?.legendaryGate?.(target,q.id):null;
 if(legendary&&(!legendary.ready||(legendary.voucherKey?(q.method!=='source-box'||target.nlContentC?.mobileAvatarUnlocks?.[legendary.voucherKey]!==true||!!target.nlContentC?.mobileHeroVoucherClaims?.[legendary.voucherKey]):(q.silver||0)<legendary.silver)))return false;
 const a=target.nlClassicA||(target.nlClassicA={});
 if(!Array.isArray(a.recruitReceipts))a.recruitReceipts=[];
 if(a.recruitReceipts.some(x=>x.id===q.id))return false;
 target.roster.push(q.id);target.hero[q.id]={level:1,xp:0,troops:160};
 if(!target.troopModes||typeof target.troopModes!=='object')target.troopModes={};
 if(q.type)target.troopModes[q.id]=q.type;
 a.recruitReceipts.push({id:q.id,method:q.method,stage:q.stage||null,cost:q.silver||0,soul:q.soul||0,at:Date.now(),source:q.source||'SIMULATED'});
 // Recruitment is finite (one receipt per canonical hero); do not discard
 // earned ownership evidence at 240 when the catalogue is larger.
 return true;
}
// === END SHARED-RECRUIT-GRANT ===
// Hero207 registers its combat descriptor after the canonical grant. Its
// pinned catalogue is valid before that registration; unknown IDs are not.
function nlRecruitKnownId(id){
 return typeof id==='string'&&id.length>0&&!['__proto__','constructor','prototype'].includes(id)&&
  (Object.hasOwn(HEROES,id)||(typeof NL_HERO207_BY_ID!=='undefined'&&NL_HERO207_BY_ID.has(id)));
}
function nlRecruitCommit(q){
 if(q&&window.__NL_HERO_V2_ROUTE__&&!window.__NL_HERO_V2_ROUTE__.allows(q))return false;
 if(battle||!q||!nlRecruitKnownId(q.id)||!Number.isSafeInteger(q.silver)||q.silver<0||!Number.isSafeInteger(q.soul??0)||(q.soul??0)<0||typeof q.ready!=='function'||!Array.isArray(game.roster)||!game.hero||typeof game.hero!=='object'||Array.isArray(game.hero)||game.roster.includes(q.id)||Object.hasOwn(game.hero,q.id)||!q.ready())return false;
 const a=nlAState();
 if(a.recruitReceipts.some(x=>x.id===q.id)||!payment({silver:q.silver}))return false;
 const id=q.id;
 if(!nlRecruitGrant(game,q)){game.silver+=q.silver;return false;}
 if(q.after)q.after();
 countTask('recruit');log('Chiêu mộ '+(HEROES[id]?.name||q.name||id)+' · '+fmt(q.silver)+' Bạc.');
 save();render();return true;
}
const NL_A_RECRUIT = Object.freeze([
  {id:'zhao',method:'story',stage:0,silver:500,caption:'Chiêu mộ tân thủ / gặp gỡ tại thành'},
  {id:'huang',method:'story',stage:2,silver:650,caption:'Mở sau Trường Xã'},
  {id:'zhang',method:'story',stage:3,silver:850,caption:'Mở sau tiền doanh Hổ Lao'},
  {id:'ma',method:'story',stage:4,silver:1000,caption:'Mở sau Hổ Lao Quan'},
  {id:'guan',method:'story',stage:5,silver:1200,caption:'Mở sau Lạc Dương'},
  {id:'dian',method:'story',stage:6,silver:1100,caption:'Mở sau Bộc Dương'},
  {id:'zhou',method:'story',stage:8,silver:1650,caption:'Mở sau Quan Độ'},
  {id:'cao',method:'story',stage:12,silver:2500,caption:'Mở sau Xích Bích'},
  {id:'liu',method:'renown',prestige:80,silver:750,caption:'Ngưỡng Uy danh'},
  {id:'sunquan',method:'renown',prestige:160,silver:1050,caption:'Ngưỡng Uy danh'},
  {id:'zhuge',method:'renown',prestige:320,silver:2000,caption:'Ngưỡng Uy danh'},
  {id:'sun',method:'tavern',stage:3,silver:650,caption:'Hội đàm khi đã thắng ải 3'},
  {id:'xun',method:'tavern',stage:5,silver:1200,caption:'Hội đàm khi đã thắng ải 5'},
  {id:'lu',method:'tavern',stage:10,silver:2600,caption:'Hội đàm khi đã thắng ải 10'}
]);
const NL_A_RECRUIT_BY_ID = new Map(NL_A_RECRUIT.map(row=>[row.id,row]));
const NL_A_TAX_DAILY = 12, NL_A_TALK_DAILY=3, NL_A_ORDERS_CAP=60;
const NL_A_ORDER_MS=30*60*1000;
let nlARecruitFilter='story';
function nlABudgetDay(previous,current){
 const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
 return ((iso(previous)&&iso(current))||(Number.isSafeInteger(previous)&&Number.isSafeInteger(current)))&&previous>current?previous:current;
}
function nlAState(){
  const now=Date.now(),today=dayId();
  if(!game.nlClassicA || typeof game.nlClassicA!=='object' || Array.isArray(game.nlClassicA)) {
    game.nlClassicA={version:1,merit:180,meritSpent:0,orders:NL_A_ORDERS_CAP,lastOrderAt:now,
      taxDay:today,taxUsed:0,talkDay:today,talkUsed:0,recruitReceipts:[],taxReceipts:[],
      meritReceipts:[],orderReceipts:[],source:'PROJECT_SIMULATED_CLASSIC_A'};
  }
  const a=game.nlClassicA;
  a.version=1;
  for(const k of ['merit','meritSpent','orders','taxUsed','talkUsed']) {
    if(!Number.isFinite(a[k]) || a[k]<0)a[k]=0;
    a[k]=Math.floor(a[k]);
  }
  if(!Array.isArray(a.recruitReceipts))a.recruitReceipts=[];
  if(!Array.isArray(a.taxReceipts))a.taxReceipts=[];
  if(!Array.isArray(a.meritReceipts))a.meritReceipts=[];
  if(!Array.isArray(a.orderReceipts))a.orderReceipts=[];
  const taxDay=nlABudgetDay(a.taxDay,today);if(a.taxDay!==taxDay){a.taxDay=taxDay;a.taxUsed=0;}
  // Imported Save v5 can have a stale tax counter but still retain paid receipts.
  // Recover the consumed daily quota; never pay a receipt a second time.
  const taxPrefix='tax:'+a.taxDay+':';
  const consumed=a.taxReceipts.reduce((max,receipt)=>{
    if(typeof receipt!=='string'||!receipt.startsWith(taxPrefix))return max;
    const suffix=receipt.slice(taxPrefix.length);
    if(!/^\d+$/.test(suffix))return max;
    const n=Number(suffix);
    return Number.isSafeInteger(n)&&n>=1&&n<=NL_A_TAX_DAILY?Math.max(max,n):max;
  },0);
  a.taxUsed=Math.min(NL_A_TAX_DAILY,Math.max(a.taxUsed,consumed));
  const talkDay=nlABudgetDay(a.talkDay,today);if(a.talkDay!==talkDay){a.talkDay=talkDay;a.talkUsed=0;}
  if(!Number.isFinite(a.lastOrderAt)||a.lastOrderAt<0)a.lastOrderAt=now;
  const generated=Math.floor((now-a.lastOrderAt)/NL_A_ORDER_MS);
  if(generated>0){a.orders=Math.min(NL_A_ORDERS_CAP,a.orders+generated);a.lastOrderAt+=generated*NL_A_ORDER_MS;}
  a.orders=Math.min(NL_A_ORDERS_CAP,a.orders);
  return a;
}
// Daily legacy tasks, arena and tower must not reopen after a clock rollback.
// Existing daily counters, receipts, and future-dated imported saves are retained.
const nlAOriginalResetDaily=resetDaily;
resetDaily=function(){if(game.activity&&nlABudgetDay(game.activity.day,dayId())!==dayId())return;return nlAOriginalResetDaily.apply(this,arguments);};
// Added to the already migrated v5 game; no delete/rename of old state.
nlAState();save();
const nlAOldResourceView=renderResources;
renderResources=function(){
  const a=nlAState();
  const rows=[['silver','🪙','Bạc',game.silver],['grain','🌾','Lương',game.grain],
    ['prestige','🏅','Uy danh',game.prestige],['merit','⚔️','Chiến công',a.merit],['orders','📜','Quân lệnh',a.orders]];
  const el=$('resources');if(!el)return nlAOldResourceView();
  // Keep the existing eight-wallet presentation mounted. Only rebuild on
  // initialization or structural loss; the Mobile adapter owns its three rows.
  const mounted=Array.from(el.querySelectorAll(':scope > [data-nla-wallet]'));
  if(mounted.length!==rows.length||rows.some((x,i)=>mounted[i].dataset.nlaWallet!==x[0]||!mounted[i].querySelector('b'))){
    el.innerHTML=rows.map(x=>'<div class="res" data-nla-wallet="'+x[0]+'" title="Tài nguyên chính Ngọa Long web; các hệ số trong Mưu Định Tam Quốc do dự án thiết kế"><span>'+x[1]+' '+x[2]+'</span><b>'+fmt(x[3])+'</b></div>').join('');
    return;
  }
  rows.forEach((x,i)=>{const b=mounted[i].querySelector('b'),value=fmt(x[3]);if(b.textContent!==value)b.textContent=value;});
};
// The legacy conversion state is retained; it remains usable by old inventory,
// city and offline imports but no longer masquerades as classic WEB currency.
const nlAOldEarnedText=earnedText;
earnedText=function(r){return Object.entries(r).map(([k,v])=>{
  const names={silver:'🪙 Bạc',grain:'🌾 Lương',prestige:'🏅 Uy danh',iron:'⛓ Sắt (nguyên liệu cũ)',
    wood:'🌲 Gỗ (tương thích cũ)',gems:'💠 Ngọc',merit:'⚔️ Chiến công',orders:'📜 Quân lệnh'};
  return (names[k]||k)+' '+fmt(v);
}).join(' · ');};
// Generic atomic payment bridge for classic Chiến công (nested in Save v5).
const nlAPriorPayment=payment;
payment=function(cost){
  if(!cost || !Object.prototype.hasOwnProperty.call(cost,'merit'))return nlAPriorPayment(cost);
  const a=nlAState(),merit=cost.merit;
  if(!Number.isSafeInteger(merit)||merit<0||a.merit<merit)return false;
  const other={...cost};delete other.merit;
  if(!nlAPriorPayment(other))return false;
  a.merit-=merit;return true;
};
// R03 owns research. The late-binding module in R03 replaces its research
// functions after all R03 definitions; never run two research resolvers.
// U1.6: both tax entry points share the same total daily allowance.
function nlACityTaxUsed(){
 const row=game.nlCity?.dailyUsage?.['nl_city_tax_office|tax'];
 return Number.isSafeInteger(row?.day)&&row.day>=Math.floor(Date.now()/86400000)&&Number.isSafeInteger(row.used)&&row.used>=0?row.used:0;
}
function nlCityTaxSilver(){
 const base=100+(game.buildings.palace||1)*125+(game.buildings.market||1)*35;
 return Math.round(base*(1+Math.min(.18,(game.nlCity?.levels?.nl_city_residence||0)*.03)));
}
function nlATaxRemaining(){return Math.max(0,NL_A_TAX_DAILY-nlAState().taxUsed-nlACityTaxUsed());}
window.__NL_CITY_TAX_QUOTE__=()=>({remaining:nlATaxRemaining(),limit:NL_A_TAX_DAILY,silver:nlCityTaxSilver(),inBattle:!!battle});
function nlATax(){
  if(battle)return false;
  const a=nlAState();
  if(nlATaxRemaining()===0){toast('Hôm nay đã đủ 12 lượt trưng thu.');return false;}
  const silver=nlCityTaxSilver();
  const prestige=2+Math.floor((game.buildings.palace||1)/4);
  const receipt='tax:'+a.taxDay+':'+(a.taxUsed+1);
  if(a.taxReceipts.includes(receipt)||!Number.isSafeInteger(game.silver+silver)||!Number.isSafeInteger(game.prestige+prestige))return false;
  game.silver+=silver;game.prestige+=prestige;
  a.taxUsed++;a.taxReceipts.push(receipt);a.taxReceipts=a.taxReceipts.slice(-90);
  log('Thành Chính · thu thuế +'+fmt(silver)+' Bạc, +'+prestige+' Uy danh (PROJECT SIMULATED).');
  save();render();toast('Thu thuế +'+fmt(silver)+' bạc · +'+prestige+' uy danh');
  return true;
}
function nlARouteReady(row){
  if(game.roster.includes(row.id)||!HEROES[row.id]||!game.hero)return false;
  if(row.method==='story')return nlProgressionGate(row.stage);
  if(row.method==='renown')return game.prestige>=row.prestige;
  if(row.method==='tavern')return nlProgressionGate(row.stage)&&(game.buildings.tavern||0)>=1 && nlAState().talkUsed<NL_A_TALK_DAILY;
  return false;
}
function nlARecruitCost(row){
  // Honor the one-time old onboarding voucher, but never draw a random general.
  return row.id==='zhao' && game.freeRecruit ? 0 : row.silver;
}
function nlARecruitHero(id){
  if(battle)return false;
  const row=NL_A_RECRUIT_BY_ID.get(id),a=nlAState();
  if(!row||!nlARouteReady(row)){toast('Chưa mở khóa chiêu mộ võ tướng này.');return false;}
  const price=nlARecruitCost(row);
  if(game.silver<price){toast('Chưa đủ bạc chiêu mộ: '+fmt(price));return false;}
  if(a.recruitReceipts.some(x=>x.id===id) || game.roster.includes(id))return false;
  return nlRecruitCommit({id,method:row.method,stage:row.stage,silver:price,
    ready:()=>nlARouteReady(row)&&game.silver>=price,after:()=>{
      if(game.cltq&&Array.isArray(game.cltq.commanders)){
        const slot=game.cltq.commanders.findIndex(hero=>!hero);
        if(slot>=0){game.cltq.commanders[slot]=id;if(!Array.isArray(game.cltq.selectedArmy))game.cltq.selectedArmy=[];if(!game.cltq.selectedArmy.includes(id))game.cltq.selectedArmy.push(id);}
      }
      if(row.method==='tavern')a.talkUsed++;
      if(id==='zhao'&&game.freeRecruit)game.freeRecruit=false;
    }});
}
// Retire the 1.800-silver random gacha from all legacy entrypoints.
// A one-time free tutorial recruit is still supported on fresh saves.
recruit=function(){
  if(game.freeRecruit && nlARouteReady(NL_A_RECRUIT_BY_ID.get('zhao'))){nlARecruitHero('zhao');return;}
  tab='heroes';nlARecruitFilter='story';render();
  toast('Hãy chọn võ tướng theo phó bản, Uy danh hoặc Hội đàm.');
};
function nlARecruitPanel(){
  const a=nlAState();
  const methods=[['story','🗺️ Phó bản'],['renown','🏅 Uy danh'],['tavern','🍵 Hội đàm']];
  const selected=NL_A_RECRUIT.filter(x=>x.method===nlARecruitFilter);
  const rows=selected.map(row=>{
    const h=HEROES[row.id],owned=game.roster.includes(row.id),available=nlARouteReady(row),cost=nlARecruitCost(row);
    const gate=row.method==='story'?(row.stage?'Vượt ải '+row.stage:'Tân thủ'):
      row.method==='renown'?'Uy danh ≥ '+fmt(row.prestige):'Vượt ải '+row.stage+' · Tửu Quán cấp 1';
    return '<div class="nl-a-hero-row" data-nla-hero="'+esc(row.id)+'"><div class="nl-a-hero-details"><b>'+esc(h.icon+' '+h.name)+'</b><small>'+esc(h.role||'Võ tướng')+' · '+gate+'</small><small>'+esc(row.caption)+' · dự án mô phỏng</small></div><button class="gold-button" data-nla-recruit="'+esc(row.id)+'" '+(owned||!available?'disabled':'')+'>'+(owned?'Đã sở hữu':available?'Chiêu mộ · '+fmt(cost)+' bạc':'Chưa mở')+'</button></div>';
  }).join('');
  return '<section class="panel mini-box nl-a-recruit" data-nla-recruit-panel="1"><h3>🍵 Chiêu Mộ Võ Tướng · Ngọa Long Web</h3>'+
    '<p class="tiny">Không quay tướng ngẫu nhiên. Tướng được mở theo điều kiện cụ thể. 14 tướng cơ sở giữ nguyên; 207 tướng mở rộng theo ải ở bảng phía sau. Ngưỡng và phí ở đây là <b>SIMULATED</b>.</p>'+
    '<div class="nl-a-switch">'+methods.map(m=>'<button class="dark-button '+(nlARecruitFilter===m[0]?'picked':'')+'" data-nla-filter="'+m[0]+'">'+m[1]+'</button>').join('')+'</div>'+
    (nlARecruitFilter==='tavern'?'<p class="tiny">Hội đàm còn '+(NL_A_TALK_DAILY-a.talkUsed)+'/'+NL_A_TALK_DAILY+' lần hôm nay; mở tướng sau khi vượt ải.</p>':'')+
    '<div class="nl-a-hero-list">'+rows+'</div></section>';
}
const nlAPriorHeroes=renderHeroes;
renderHeroes=function(){
  const raw=nlAPriorHeroes();
  const roster=raw.indexOf('<div class="hero-grid">');
  if(roster<0)throw Error('NL-CLASSIC-A: cannot locate authoritative hero roster');
  // Preserve the real roster cards, training and the existing Hero207 registry.
  return head('Danh tướng phò tá','Võ Tướng · Tửu Quán','Chiêu tướng theo phó bản, Uy danh và Hội đàm, không bốc ngẫu nhiên.',
    '<span class="pill">'+game.roster.length+' võ tướng đã sở hữu</span>')+
    nlARecruitPanel()+raw.slice(roster);
};
function nlATaxPanel(){
  const a=nlAState(),remaining=nlATaxRemaining();
  const silver=nlCityTaxSilver();
  return '<section class="panel mini-box nl-a-taxes" data-nla-tax-panel="1"><h3>🏯 Thành Chính · Trưng Thu</h3>'+
    '<p class="tiny">Thu bạc và một ít Uy danh. Giới hạn chung <b>12 lượt/ngày</b> (Thành Chính và Tài Vụ); số bạc mỗi lượt dựa vào cấp Thành Chính/Chợ. Tỷ lệ là thiết kế SIMULATED.</p>'+
    '<div class="line"><span>Hôm nay còn '+remaining+'/12 lượt · mỗi lượt +'+fmt(silver)+' Bạc</span>'+
    '<button class="gold-button" data-nla-tax="1" '+(remaining?'':'disabled')+'>Thu thuế</button></div></section>';
}
const nlAPriorCity=renderCity;
renderCity=function(){return nlAPriorCity()+nlATaxPanel();};
const nlAPriorBattle=beginBattle;
beginBattle=function(stage,mode='campaign'){
  const a=nlAState(),active=Boolean(battle);
  if(!active && ['campaign','tower','arena'].includes(mode) && a.orders<1){toast('Đã hết Quân lệnh. Tự hồi 1 lệnh/30 phút.');return;}
  const out=nlAPriorBattle(stage,mode);
  if(!active && battle && !battle.replay && battle.mode===mode && ['campaign','tower','arena'].includes(mode)){
    a.orders--;a.orderReceipts.push({mode,stage,at:Date.now()});a.orderReceipts=a.orderReceipts.slice(-120);
    save();renderResources();
  }
  return out;
};
const nlAPriorFinish=finishBattle;
finishBattle=function(){
  if(!battle||battle.finished||battle.replay)return nlAPriorFinish();
  const stage=battle.stage,mode=battle.mode,first=(mode==='campaign'&&!battle.nlContentC&&!battle.nlAdvancedObjective&&!game.cleared.includes(stage));
  const nativeWeb=mode==='campaign'&&!battle.nlContentC&&!battle.nlAdvancedObjective;
  const out=nlAPriorFinish();
  if(battle?.finished&&battle.won&&nativeWeb)nlV3WebVictory(stage,first);
  if(battle?.finished && battle.won && first && mode==='campaign'){
    const a=nlAState(),receipt='first-clear:'+stage;
    if(!a.meritReceipts.includes(receipt)){
      const merit=35+stage*9;a.merit+=merit;a.meritReceipts.push(receipt);
      a.meritReceipts=a.meritReceipts.slice(-120);
      log('Lập chiến công lần đầu ải '+stage+': +'+fmt(merit)+' (SIMULATED).');
      const box=document.querySelector('#battle-result .reward');
      if(box)box.insertAdjacentHTML('beforeend','<span>⚔️ +'+fmt(merit)+' Chiến công</span>');
      save();renderResources();
    }
  }
  return out;
};
document.addEventListener('click',event=>{
  const btn=event.target.closest('[data-nla-tax],[data-nla-filter],[data-nla-recruit]');
  if(!btn||btn.disabled)return;
  if(btn.hasAttribute('data-nla-tax'))nlATax();
  else if(btn.hasAttribute('data-nla-filter')){nlARecruitFilter=btn.dataset.nlaFilter;render();}
  else if(btn.hasAttribute('data-nla-recruit'))nlARecruitHero(btn.dataset.nlaRecruit);
});
if(window.__P2_ENABLE_QA__)window.__NL_CLASSIC_A_QA__=Object.freeze({
  version:1,source:'SIMULATED',snapshot:()=>structuredClone(nlAState()),
  rows:()=>NL_A_RECRUIT.map(x=>({...x})),canRecruit:id=>nlARouteReady(NL_A_RECRUIT_BY_ID.get(id)||{}),
  tax:nlATax,taxRemaining:nlATaxRemaining,recruit:nlARecruitHero,
  resourceLabels:()=>Array.from(document.querySelectorAll('#resources .res span')).map(x=>x.textContent)
});
// === end NL-CLASSIC-A-V1 ===
