// === NL-CLASSIC-A-V1: classic WEB resource labels, tax & named recruiting ===
// All fees / gates / cooldowns are PROJECT SIMULATED, not VNG coefficients.
// Save key, schema 5, legacy wood/iron/gems, 14 original heroes, Hero207 and receipts remain intact.
// U1.2: read-only compatibility milestones, never synthesize battle wins.
// Mobile supplies its validated NPC count after its registry initializes.
// One unique first-clear = one simulated legacy milestone, capped at 28;
// existing legacy progress is preserved, never added to Mobile progress.
function nlUnifiedProgression(g=game){
 const legacy=[...new Set((Array.isArray(g.cleared)?g.cleared:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=28))];
 const mobile=typeof window!=='undefined'&&typeof window.__NL_MOBILE_CLEAR_COUNT__==='function'?window.__NL_MOBILE_CLEAR_COUNT__(g):0;
 return {legacyClears:legacy.length,mobileClears:mobile,milestone:Math.min(28,Math.max(legacy.length,mobile)),legacyStages:legacy,classification:'PROJECT_SIMULATED_COMPATIBILITY'};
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
window.__NL_PLAYER_GUIDE_STATE__=()=>{
 const p=nlUnifiedProgression(game),levels={...game.buildings},trained=(game.heroDevelopment?.receipts||[]).some(r=>r.system==='training-batch');
 const done={nation:!!game.nationLocked||p.milestone>0,palace:levels.palace>=2,market:levels.market>=2,farm:levels.farm>=2,mine:levels.mine>=2,recruit:game.roster.includes('zhao'),formation:game.slots.includes('zhao')||game.slots.filter(Boolean).length>=5,campaign:p.milestone>0,training:trained};
 const missions=NL_PLAYER_GUIDE_LESSONS.map(([id,title,desc,cta],i)=>({id,title,desc,cta,done:!!done[id],surpassed:!done[id]&&(p.legacyClears>0||p.mobileClears>=2||p.mobileClears>0&&i<7)}));
 const buildings=typeof NL_CITY_CATALOG!=='undefined'?NL_CITY_CATALOG.buildings.map(b=>{
  const gate=b.unlock||{},hall=Math.max(Number(levels.palace)||0,Number(game.nlCity?.levels?.nl_city_hall)||0);
  return {id:b.id,name:b.name,level:Number(game.nlCity?.levels?.[b.id])||0,hallLevel:gate.hallLevel||1,
   ready:(!gate.hallLevel||hall>=gate.hallLevel)&&(!gate.legacyBuilding||(levels[gate.legacyBuilding]||0)>=gate.minLevel),
   compat:typeof NL_A2_COMPAT_BUILDINGS!=='undefined'&&NL_A2_COMPAT_BUILDINGS.includes(b.id)};
 }):[];
 return {legacyClears:p.legacyClears,mobileClears:p.mobileClears,roster:[...game.roster],slots:[...game.slots],selectedHero,battle:!!battle,trained,levels,missions,buildings,activeMission:missions.find(m=>!m.done&&!m.surpassed)?.id||''};
};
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
 if(['city','nation','campaign','barracks','quests','equipment','tech'].includes(step)){tab=step;render();if(step==='campaign')toast('Khiêu chiến NPC đang mở trong Chinh Phạt.');return true;}
 return false;
};
// One permanent reviewable roadmap inside existing daily missions.
const nlGuideQuestRender=renderQuests;
renderQuests=function(){
 const p=window.__NL_PLAYER_GUIDE_STATE__(),done=p.missions.filter(m=>m.done||m.surpassed).length;
 const next=p.missions.find(m=>m.id===p.activeMission);
 const rows=p.missions.map((m,i)=>'<div class="nl-guide-mission" data-nl-guide-mission="'+m.id+'" data-status="'+(m.done?'done':m.surpassed?'surpassed':m.id===p.activeMission?'active':'pending')+'"><b>'+(i+1)+'. '+esc(m.title)+'</b><small> · '+(m.done?'Hoàn thành':m.surpassed?'Đã vượt giai đoạn':m.id===p.activeMission?'Đang thực hiện':'Tiếp theo')+'</small><p>'+esc(m.desc)+'</p></div>').join('');
 const groups=[...new Set(p.buildings.filter(b=>!b.compat).map(b=>b.hallLevel))].sort((a,b)=>a-b);
 const unlocks=groups.map(l=>'<p><b>Thành Chính '+l+':</b> '+p.buildings.filter(b=>!b.compat&&b.hallLevel===l).map(b=>esc(b.name)+(b.level?' (cấp '+b.level+')':b.ready?' (có thể xây)':' (chưa mở)')).join(' · ')+'</p>').join('');
 return nlGuideQuestRender.apply(this,arguments)+'<section class="panel mini-box nl-guide-roadmap" data-nl-guide-roadmap="1"><h3>Lộ trình tân thủ</h3><div class="nl-guide-roadmap-head"><b>'+done+'/'+p.missions.length+' mục tiêu đã qua · '+(next?esc(next.title):'Tiếp tục phát triển')+'</b><button type="button" class="gold-button" data-nl-guide-open="'+(p.activeMission||'campaign')+'">Đi tới</button></div><div class="nl-guide-mission-list">'+rows+'</div><details><summary>Đường phát triển sau trận đầu</summary><p>Doanh Trại: nhận Nghĩa Binh hoặc tuyển và cấp quân. <button class="dark-button" data-nl-guide-open="barracks">Đi tới</button></p><p>Trang bị: chọn tướng, mặc đồ trong kho rồi cường hóa khi đủ tài nguyên. <button class="dark-button" data-nl-guide-open="equipment">Đi tới</button></p><p>Khoa kỹ: nghiên cứu theo cấp Quân Sư Phủ. <button class="dark-button" data-nl-guide-open="tech">Đi tới</button></p><p>Nhiệm vụ ngày: xây thành, luyện tướng, chiêu binh, chiến thắng và nghiên cứu để nhận các phần thưởng hiện có.</p><p>Thắng NPC kế tiếp để mở tiến trình mới. <button class="dark-button" data-nl-guide-open="campaign">Chinh phạt</button></p></details><details><summary>Công trình mở theo cấp Thành Chính</summary><p>Hiện cấp '+(p.levels.palace||1)+'. Mở khóa không đồng nghĩa đã xây; cần đủ điều kiện và tài nguyên.</p>'+unlocks+'<p>Công trình mở rộng/tương thích nằm trong quản lý thành trì.</p><button class="dark-button" data-nl-guide-open="city">Mở thành trì</button></details></section>';
};
if(window.__P2_ENABLE_QA__)window.__NL_PROGRESS_QA__=Object.freeze({snapshot:()=>nlUnifiedProgression(),gate:n=>nlProgressionGate(n)});
// Shared recruit transaction. Adapters retain their verified route-specific rules;
// all use the same single debit, roster grant, task, receipt and Save.
// === SHARED-RECRUIT-GRANT ===
function nlRecruitGrant(target,q){
 if(!target||!q||typeof q.id!=='string'||!q.id||['__proto__','constructor','prototype'].includes(q.id)||!Array.isArray(target.roster)||!target.hero||typeof target.hero!=='object'||Array.isArray(target.hero)||target.roster.includes(q.id)||Object.hasOwn(target.hero,q.id))return false;
 if(!Number.isSafeInteger(q.silver??0)||(q.silver??0)<0||!Number.isSafeInteger(q.soul??0)||(q.soul??0)<0)return false;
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
// Added to the already migrated v5 game; no delete/rename of old state.
nlAState();save();
const nlAOldResourceView=renderResources;
renderResources=function(){
  const a=nlAState();
  const rows=[['🪙','Bạc',game.silver],['🌾','Lương',game.grain],
    ['🏅','Uy danh',game.prestige],['⚔️','Chiến công',a.merit],['📜','Quân lệnh',a.orders]];
  const el=$('resources');if(!el)return nlAOldResourceView();
  el.innerHTML=rows.map(x=>'<div class="res" title="Tài nguyên chính Ngọa Long web; các hệ số trong Mưu Định Tam Quốc do dự án thiết kế"><span>'+x[0]+' '+x[1]+'</span><b>'+fmt(x[2])+'</b></div>').join('');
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
function nlATaxRemaining(){return Math.max(0,NL_A_TAX_DAILY-nlAState().taxUsed-nlACityTaxUsed());}
function nlATax(){
  if(battle)return false;
  const a=nlAState();
  if(nlATaxRemaining()===0){toast('Hôm nay đã đủ 12 lượt trưng thu.');return false;}
  const silver=100+(game.buildings.palace||1)*125+(game.buildings.market||1)*35;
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
  const silver=100+(game.buildings.palace||1)*125+(game.buildings.market||1)*35;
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
  const out=nlAPriorFinish();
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
