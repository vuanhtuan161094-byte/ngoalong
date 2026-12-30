// === NL-HERO-SYSTEMS-V1 ===
// Additive hero development for the Mobile-first offline runtime. Keep Save v5 additive.
let nlCampaignTrainBatch;
(()=>{'use strict';
const NL_HS=__NL_HERO_SYSTEM_CONFIG__, NL_HS_ART_PACK=__NL_HERO_ART__;
// AF-R3: original raster illustrations, presentation only. No combat or Save mutations.
const AF_SKILL_ART=window.__NL_AF_SKILL_ART__||{}, afArtBound=new Set();
function nlhAfGlyph(asset,uri,extra=''){
 if(typeof uri!=='string'||!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(uri)||!/^[a-zA-Z0-9:_-]+$/.test(asset))return '';
 if(!afArtBound.has(asset)){
  let style=document.getElementById('nl-af-skill-raster');
  if(!style){style=document.createElement('style');style.id='nl-af-skill-raster';document.head.append(style);}
  style.sheet.insertRule('.af-skill-art[data-war-art="'+asset+'"]{background-image:url("'+uri+'")}',style.sheet.cssRules.length);
  afArtBound.add(asset);
 }
 return '<span class="war-tactical-glyph war-raster-glyph af-skill-art" data-war-art="'+asset+'" '+extra+' aria-hidden="true"></span>';
}
function nlhAfSkillArt(name){
 if(typeof name!=='string'||!Object.hasOwn(AF_SKILL_ART,name))return '';
 const row=AF_SKILL_ART[name];
 return nlhAfGlyph('af-skill-'+row.id,row.uri,'data-af-skill-name="'+hsEsc(name)+'" data-af-skill-art="'+hsEsc(row.id)+'"');
}
function nlhAfEliteNormalArt(u){
 const id=String(u?.nlMobileElite?.id||'');if(!/^\d+$/.test(id))return '';
 const pack=window.__NL_PREMIUM_ICONS__||{},ref=pack.eliteSkillIconRefs?.[id+':0'];if(!ref)return '';
 const pair=pack.sourceIconFileRefs?.[ref],uri=pack.sourceIconExtra?.[ref]||(Array.isArray(pair)&&pair[0]==='skill'?pack.skill?.[pair[1]]:'');
 return nlhAfGlyph('af-elite-'+id+'-0',uri,'data-af-elite-normal="'+id+'"');
}
const NL_HS_ART=NL_HS_ART_PACK.pool?Object.fromEntries(Object.entries(NL_HS_ART_PACK.refs).map(([id,m])=>[id,Object.fromEntries(Object.entries(m).map(([kind,i])=>[kind,NL_HS_ART_PACK.pool[i]]))])):NL_HS_ART_PACK;
if(NL_HS.schemaVersion!==1||NL_HS.systems?.length!==12||Object.keys(NL_HS.materialCatalog||{}).length!==10)
  throw new Error('NL-HERO-SYSTEMS: source database drift');
if(!document.getElementById('nlh-system-style')){
  const style=document.createElement('style');style.id='nlh-system-style';style.textContent=__NL_HERO_SYSTEM_STYLE__;document.head.appendChild(style);
}
const SYS=Object.fromEntries(NL_HS.systems.map(x=>[x.id,x]));
// Original offline endgame progression; formulas and unlocks are SIMULATED.
const ANCIENT_MAX=5,SKILL_MAX=10;
const ILLUSIONS={
 assault:{name:'Phá Quân',attackPct:.09,tacticAttackPct:.06,defensePct:-.04,hpPct:-.03,magicAttackPct:0,speedFlat:0},
 guardian:{name:'Hộ Thành',attackPct:-.04,tacticAttackPct:0,defensePct:.10,hpPct:.08,magicAttackPct:0,speedFlat:0},
 strategist:{name:'Thiên Cơ',attackPct:-.04,tacticAttackPct:0,defensePct:-.02,hpPct:0,magicAttackPct:.16,speedFlat:4}
};
const MATERIAL_SHOP={
 commandManual:[6,400,15],weaponCore:[8,550,20],inheritanceSeal:[12,650,25],orangeEssence:[16,1800,70],
 quynhTuong:[22,2200,90],xichQua:[22,2200,90],hoangTrungLy:[22,2200,90],
 temperingStone:[24,500,25],destinyJade:[24,900,40],blank:[24,800,30]
};
const PICKABLE=['hero','training','troops','commander','specialWeapon','inheritance','destiny','equipment','formation','rewards','recruit','awakening'];
function nlhsState(){
  if(!game.heroDevelopment||typeof game.heroDevelopment!=='object'||Array.isArray(game.heroDevelopment))
    game.heroDevelopment={schemaVersion:1,selectedHero:game.roster?.[0]||'liu',selectedSystem:'hero',heroes:{},materials:{},receipts:[],source:'PROJECT_SIMULATED_HERO_SYSTEMS_V1'};
  const s=game.heroDevelopment;s.schemaVersion=1;
  if(!s.heroes||typeof s.heroes!=='object'||Array.isArray(s.heroes))s.heroes={};
  if(!s.materials||typeof s.materials!=='object'||Array.isArray(s.materials))s.materials={};
  if(!Array.isArray(s.receipts))s.receipts=[];
  if(!s.refundLedger||typeof s.refundLedger!=='object'||Array.isArray(s.refundLedger))s.refundLedger={};
  for(const id of game.roster||[])if(!Array.isArray(s.refundLedger[id]))s.refundLedger[id]=s.receipts.filter(r=>r?.heroId===id&&r.currency&&r.materials).map(r=>({...r}));
  if(!s.firstClearClaims||typeof s.firstClearClaims!=='object'||Array.isArray(s.firstClearClaims))s.firstClearClaims={};
  for(const r of s.receipts)if(r?.system==='rewards'&&Number.isInteger(r.stage))s.firstClearClaims[r.stage]=true;
  const materialDay=typeof nlABudgetDay==='function'?nlABudgetDay(s.materialShop?.day,dayId()):dayId();
  if(!s.materialShop||typeof s.materialShop!=='object'||Array.isArray(s.materialShop)||s.materialShop.day!==materialDay)s.materialShop={day:materialDay,counts:{}};
  if(!s.materialShop.counts||typeof s.materialShop.counts!=='object'||Array.isArray(s.materialShop.counts))s.materialShop.counts={};
  if(!s.artModes||typeof s.artModes!=='object'||Array.isArray(s.artModes))s.artModes={};
  for(const id of Object.keys(NL_HS.materialCatalog))if(!Number.isSafeInteger(s.materials[id])||s.materials[id]<0)s.materials[id]=0;
  for(const id of game.roster||[])nlhsHero(id);
  if(!game.roster?.includes(s.selectedHero))s.selectedHero=game.roster?.[0]||'liu';
  if(!PICKABLE.includes(s.selectedSystem))s.selectedSystem='hero';
  return s;
}
function nlhsHero(id){
  const s=game.heroDevelopment;
  if(!s.heroes[id]||typeof s.heroes[id]!=='object')s.heroes[id]={commanderLevel:0,weaponLevel:0,inheritanceLevel:0,destinyId:null,destinyLevel:0,awakening:{orange:false,gold:false}};
  const h=s.heroes[id];for(const k of ['commanderLevel','weaponLevel','inheritanceLevel','destinyLevel'])if(!Number.isSafeInteger(h[k])||h[k]<0)h[k]=0;
  if(!h.awakening||typeof h.awakening!=='object')h.awakening={orange:false,gold:false};
  h.skillLevel=Number.isSafeInteger(h.skillLevel)?Math.min(SKILL_MAX,Math.max(1,h.skillLevel)):1;
  h.awakening.orange=!!h.awakening.orange;h.awakening.gold=!!h.awakening.gold;
  h.ancientLevel=Number.isSafeInteger(h.ancientLevel)?Math.max(0,Math.min(ANCIENT_MAX,h.ancientLevel)):0;
  if(!Array.isArray(h.illusionUnlocked))h.illusionUnlocked=[];
  h.illusionUnlocked=h.ancientLevel?[...new Set(h.illusionUnlocked.filter(k=>Object.hasOwn(ILLUSIONS,k)))]:[];
  if(!h.illusionUnlocked.includes(h.illusionMode))h.illusionMode=null;
  if(!['war','guard','tactic',null].includes(h.destinyId))h.destinyId=null;
  return h;
}
nlhsState();save();
function hsEsc(x){return typeof esc==='function'?esc(String(x??'')):String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function nlhHero(id){return HEROES[id]||NL_HERO207_BY_ID?.get(id)||{name:id,role:'Võ tướng',type:'unknown',faction:'Unknown',skill:'Chưa có mô tả kỹ năng'};}
// E04: canonical ID-bound heroine masters take precedence over review-only concept crops.

/* CL-P4 display-only identities: legacy strategy IDs -> the SAME named female
 * hero in the V5/V6 Mobile art registry. Stable gameplay IDs, stats, troops,
 * skill descriptions and source provenance are deliberately untouched.
 * Historical name variants: Trương Cáp=Trương Hợp; Văn Xú=Văn Sửu;
 * Giả Hủ=Giả Hử. Three fictional CL-P4 heroes have no matching V5/V6
 * source hero and correctly keep their existing labelled no-art fallback. */
const NLH_CL_P4_HEROINE_ART_IDS=Object.freeze({
 // Ten pre-existing historical CL-P4 IDs also differ from the V5/V6 Wiki IDs.
 hua:'wiki-mobile-hero-126',xu:'wiki-mobile-hero-013',
 sima:'wiki-mobile-hero-157',lu_su:'wiki-mobile-hero-083',
 gan:'wiki-mobile-hero-079',diao:'wiki-mobile-hero-124',
 zhang_liao:'wiki-mobile-hero-010',lu_meng:'wiki-mobile-hero-098',
 pang:'wiki-mobile-hero-041',zhen:'wiki-mobile-hero-002',
 huang_gai:'wiki-mobile-hero-097',cheng_pu:'wiki-mobile-hero-107',
 han_dang:'wiki-mobile-hero-096',taishi_ci:'wiki-mobile-hero-084',
 zhou_tai:'wiki-mobile-hero-080',ling_tong:'wiki-mobile-hero-112',
 xu_shu:'wiki-mobile-hero-051',fa_zheng:'wiki-mobile-hero-057',
 huang_quan:'wiki-mobile-hero-314',wei_yan:'wiki-mobile-hero-047',
 jiang_wei:'wiki-mobile-hero-053',zhong_hui:'wiki-mobile-hero-121',
 deng_ai:'wiki-mobile-hero-123',guo_jia:'wiki-mobile-hero-016',
 zhang_he:'wiki-mobile-hero-009',yu_jin:'wiki-mobile-hero-039',
 wen_chou:'wiki-mobile-hero-158',yan_liang:'wiki-mobile-hero-147',
 yuan_shao:'wiki-mobile-hero-136',zhang_jiao:'wiki-mobile-hero-132',
 huang_yueying:'wiki-mobile-hero-043',jia_xu:'wiki-mobile-hero-004'
});
function nlhArt(id){
 const own=NL_HS_ART[id];
 if(own)return own;
 const sameHero=NLH_CL_P4_HEROINE_ART_IDS[id];
 return sameHero?NL_HS_ART[sameHero]||{}:{};
}
if(window.__P2_ENABLE_QA__)window.__NL_P4_ART_SOURCE_IDS__=NLH_CL_P4_HEROINE_ART_IDS;
// Exact ID only. Never use another general's portrait as an identity fallback.
window.__NL_HERO_PORTRAIT__=id=>{const a=nlhArt(id);return a.portrait||a.character||null;};
window.__NL_HERO_SHOWCASE_ART__=id=>({splash:nlhArt(id).splash||null,character:nlhArt(id).character||null,portrait:nlhArt(id).portrait||null});
if(window.__P2_ENABLE_QA__)window.__NL_HERO_ART_TEST__=()=>Object.fromEntries(['cao','liu','guan','zhang','zhao','huang'].map(id=>[id,{...NL_HS_ART[id]}]));
function bindNativeHeroPortraits(){
 const root=document.getElementById('view');if(!root)return;
 function mount(el,id){if(!el||(window.innerWidth>=1000&&el.closest('.nl-pane-hidden')))return;const src=id?window.__NL_HERO_PORTRAIT__(id):null;let im=el.querySelector(':scope > .nl-native-hero-portrait');if(!src){im?.remove();el.classList.remove('nl-native-hero-bound');return;}el.classList.add('nl-native-hero-bound');if(!im){im=document.createElement('img');im.className='nl-native-hero-portrait';im.alt='';im.decoding='async';el.prepend(im);}if(im.dataset.heroId!==id){im.src=src;im.dataset.heroId=id;}}
 root.querySelectorAll('[data-nla-hero],[data-nla2-hero]').forEach(el=>mount(el,el.dataset.nlaHero||el.dataset.nla2Hero));
 root.querySelectorAll('.nlc-row').forEach(el=>{const b=el.querySelector('[data-nlc-action="recruit"]');if(b)mount(el,b.dataset.nlcId);});
 root.querySelectorAll('[data-nl207-select],[data-nli-hero]').forEach(sel=>mount(sel.parentElement,sel.value));
 // Desktop deployment owns its paged portrait binding. Do not expand all
 // deferred offscreen cards again from the shared portrait observer.
 root.querySelectorAll('.roster-list [data-choose-hero]:not([data-nlh-deploy-deferred])').forEach(el=>mount(el,el.dataset.chooseHero));
 root.querySelectorAll('.formation-board').forEach(board=>{
 if(window.innerWidth>=1000&&board.closest('.nl-pane-hidden'))return;
 const scene=window.__NL_PREMIUM_SCENES__?.battle||window.__NL_ART_D4_UI__?.region;
 if(typeof scene==='string'&&scene.startsWith('data:image/')){board.style.setProperty('--nl-formation-terrain','url("'+scene+'")');}
 board.querySelectorAll('[data-slot]').forEach(el=>{const index=Number(el.dataset.slot);if(Number.isInteger(index)&&index>=0&&index<9)mount(el,game.slots[index]||null);});
 });
}
let heroPortraitPending=false;function scheduleNativeHeroPortraits(){if(heroPortraitPending)return;heroPortraitPending=true;const run=()=>{heroPortraitPending=false;bindNativeHeroPortraits();};if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('portraits',50,run);else requestAnimationFrame(run);}
const heroPortraitView=document.getElementById('view');if(heroPortraitView&&typeof MutationObserver==='function'&&typeof requestAnimationFrame==='function'){new MutationObserver(scheduleNativeHeroPortraits).observe(heroPortraitView,{childList:true});document.addEventListener('change',ev=>{if(ev.target.closest?.('#view'))scheduleNativeHeroPortraits();},true);document.addEventListener('nl:screen-page-changed',scheduleNativeHeroPortraits);scheduleNativeHeroPortraits();}
function nlhSetArtMode(heroId,mode){const art=nlhArt(heroId);if(!['portrait','splash','character'].includes(mode)||!art[mode])return false;const state=nlhsState();state.artModes[heroId]=mode;save();render();return true;}
function nlhStage(){return typeof nlUnifiedProgression==='function'?nlUnifiedProgression().milestone:Array.isArray(game.cleared)?game.cleared.length:0;}
function nlhIsOpen(id){return nlhStage()>=(SYS[id]?.unlock?.campaignClears||0);}
function nlhOwned(id){return game.roster?.includes(id)&&!!game.hero?.[id];}
function nlhHeroStats(id){
 const h=nlhHero(id),d=game.hero?.[id]||{level:1,xp:0,troops:0};
 const u=nlhOwned(id)?p2Unit(id,'p',Math.max(0,(game.slots||[]).indexOf(id)),Math.max(1,Math.min(28,nlhStage()+1))):null;
 const value=k=>Number.isFinite(u?.[k])?Math.max(0,u[k]):0;
 const combat={atk:value('atk'),catk:value('catk'),matk:value('matk'),def:value('def'),tdef:value('tdef'),mdef:value('mdef'),maxHp:value('maxHp'),speed:value('speed')};
 const power=u?Math.round((combat.atk+combat.catk+combat.matk)*.8+(combat.def+combat.tdef+combat.mdef)*.65+combat.maxHp*.4+combat.speed*4):0;
 return {level:d.level||1,xp:d.xp||0,troops:d.troops||0,atk:u?.nlMobileHero?.war??h.atk??0,lead:u?.nlMobileHero?.leadership??h.lead??0,def:h.def||0,int:u?.nlMobileHero?.intellect??h.int??0,speed:h.agi||h.speed||0,power,combat};
}
function nlhCurrentTroop(id){
 if(typeof window.__NL_ARMY_PROFILE__==='function')return window.__NL_ARMY_PROFILE__(id);
 const mobileId=game.nlContentC?.mobileTroopAssigned?.[id],mobile=typeof NL_CONTENT_C!=='undefined'&&NL_CONTENT_C.mobileTroops?.units?.[mobileId];
 if(mobile)return {name:mobile.name,tier:mobile.tier,description:mobile.desc||mobile.typeName,kind:'Binh chủng Mobile'};
 try{const classic=typeof nlwB4Active==='function'?nlwB4Active(id):null;if(classic)return {name:classic.name,tier:classic.tier,description:classic.ability||classic.role,kind:'Legacy WEB troop profile'};}catch(_e){}
  try{const branch=typeof nlr03BranchFor==='function'?nlr03BranchFor(id):null;if(branch)return {name:branch.name,tier:branch.tier||1,description:branch.description||branch.id,kind:'Tiến hóa dự án'};}catch(_e){}
  const h=nlhHero(id),mode=game.troopModes?.[id];return {name:mode?({drum:'Cổ Vũ Sĩ',dancer:'Vũ Nữ'}[mode]||mode):(h.troopName||h.type||'Bộ binh'),tier:1,description:h.role||'Binh chủng cơ sở',kind:'Project troop profile'};
}
function nlhLevel(id,heroId){const s=nlhsState(),h=nlhsHero(heroId),d=game.hero?.[heroId]||{},gear=game.gear?.[heroId]||{};
 if(id==='hero'||id==='training')return d.level||1;if(id==='troops')return nlhCurrentTroop(heroId).tier||1;
 if(id==='commander')return h.commanderLevel;if(id==='specialWeapon')return h.weaponLevel;if(id==='inheritance')return h.inheritanceLevel;if(id==='destiny')return h.destinyLevel;
 if(id==='equipment')return Object.values(gear).filter(Boolean).length;
 if(id==='formation')return Math.max(1,Math.min(12,game.buildings?.academy||1));if(id==='rewards')return nlhStage();if(id==='recruit')return game.roster?.length||0;if(id==='awakening')return Number(h.awakening.orange)+Number(h.awakening.gold);return 0;
}
function nlhFmt(n){return typeof fmt==='function'?fmt(n):Number(n||0).toLocaleString('vi-VN');}
function nlhMaterials(rows){return '<div class="nlh-materials">'+Object.entries(rows||{}).map(([id,n])=>'<span class="nlh-material">'+hsEsc(NL_HS.materialCatalog[id]?.name||id)+'<b>×'+nlhFmt(n)+'</b></span>').join('')+'</div>';}
function nlhNeedText(id){const need=SYS[id]?.unlock?.campaignClears||0;return nlhStage()>=need?'Đã mở · ải '+nlhFmt(need):'Mở sau '+nlhFmt(need)+' ải';}
function nlhGateText(id){const def=SYS[id],need=def?.unlock?.campaignClears||0;return nlhStage()>=need?'Đã mở ở mốc chiến dịch '+need:'Còn '+Math.max(0,need-nlhStage())+' ải để mở';}
function nlhCurrency(level,id){
 if(id==='commander')return {silver:1000*level,merit:60*level};
 if(id==='specialWeapon')return {silver:1300*level,merit:45*level};
 if(id==='inheritance')return {silver:1500*level,merit:50*level};
 if(id==='destiny')return {silver:3000*level,merit:50*level};
 if(id==='awakening-orange')return {silver:6000,merit:250};
 if(id==='awakening-gold')return {silver:12000,merit:500};
 return {};
}
function nlhMaterialCost(level,id){
 if(id==='commander')return {commandManual:level};if(id==='specialWeapon')return {weaponCore:level};
 if(id==='inheritance')return {inheritanceSeal:level};if(id==='destiny')return {temperingStone:2*level,destinyJade:level,blank:1};
 if(id==='awakening-orange')return {orangeEssence:1};
 if(id==='awakening-gold')return {quynhTuong:1,xichQua:1,hoangTrungLy:1};return {};
}
function nlhCostText(currency,materials){const names={silver:'Bạc',iron:'Sắt',gems:'Ngọc',merit:'Chiến công'};const a=Object.entries(currency||{}).map(([k,v])=>nlhFmt(v)+' '+(names[k]||k));const b=Object.entries(materials||{}).map(([k,v])=>nlhFmt(v)+' '+(NL_HS.materialCatalog[k]?.name||k));return [...a,...b].join(' · ')||'Miễn phí';}
function nlhCanPay(currency,materials){const a=nlhsState();for(const [k,v] of Object.entries(currency||{})){const current=k==='merit'?(game.nlClassicA?.merit||0):Number(game[k]||0);if(!Number.isSafeInteger(current)||!Number.isSafeInteger(v)||v<0||current<v)return false;}for(const [k,v] of Object.entries(materials||{}))if(!Object.hasOwn(NL_HS.materialCatalog,k)||!Number.isSafeInteger(v)||v<0||(a.materials[k]||0)<v)return false;return true;}
function nlhPay(currency,materials){if(!nlhCanPay(currency,materials))return false;for(const [k,v] of Object.entries(currency||{})){if(k==='merit'){game.nlClassicA.merit-=v;game.nlClassicA.meritSpent=(game.nlClassicA.meritSpent||0)+v;}else game[k]-=v;}for(const [k,v] of Object.entries(materials||{}))nlhsState().materials[k]-=v;return true;}
function nlhQuotePanel(id,heroId,level,max,extra=''){
 const next=level+1,open=nlhIsOpen(id)&&nlhOwned(heroId)&&!battle&&next<=max,cost=nlhCurrency(next,id),mats=nlhMaterialCost(next,id),afford=nlhCanPay(cost,mats);
 return '<div class="nlh-feature-panel"><div class="nlh-feature-title"><span class="nlh-emblem">'+nlhGlyph(id)+'</span><div><b>'+hsEsc(SYS[id].label)+' · Cấp '+level+'/'+max+'</b><div class="nlh-copy">'+hsEsc(extra||'Tăng trưởng dự án · SIMULATED')+'</div></div></div><div class="nlh-action-row"><span class="nlh-quote">'+hsEsc(level>=max?'Đã đạt cấp tối đa':!nlhIsOpen(id)?nlhGateText(id):nlhCostText(cost,mats))+'</span><button class="nlh-button" data-nlh-action="upgrade" data-nlh-system="'+id+'" '+(!open||!afford?'disabled':'')+'>'+(level>=max?'Tối đa':!nlhIsOpen(id)?'Chưa mở':!afford?'Thiếu nguyên liệu':'Nâng cấp lên '+next)+'</button></div>'+nlhMaterials(mats)+'</div>';
}
function nlhGlyph(id){
 const icons=window.__NL_C6__?.icons||{}, rc=window.__RC_UI_ASSETS__||{};
 const src=icons['HERO_'+id]||({hero:rc.icon_heroes,equipment:rc.icon_equipment,formation:icons.HUD_formation})[id];
 if(typeof src==='string'&&src.startsWith('data:image/'))return '<img class="nlh-glyph" aria-hidden="true" alt="" width="22" height="22" style="vertical-align:middle;object-fit:contain;pointer-events:none" src="'+src+'">';
 const paths={hero:'<path d="M12 3l7 4v5c0 5-3 8-7 10-4-2-7-5-7-10V7z"/><path d="M9 12l2 2 4-5"/>',training:'<path d="M4 19h16M7 16l2-5 3 2 4-7 2 2"/>',troops:'<path d="M12 3v18M5 7h14M6 7l-2 8h8L10 7M14 7l-2 8h8l-2-8"/>',commander:'<path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z"/>',specialWeapon:'<path d="M4 20L16 8m-3-3 4-4 4 4-4 4M3 17l4 4"/>',inheritance:'<path d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7zM8 12h8M12 8v8"/>',destiny:'<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',equipment:'<path d="M8 4h8l2 4-2 12H8L6 8zM8 8h8M9 13h6"/>',formation:'<path d="M4 4h5v5H4zM15 4h5v5h-5zM9.5 15h5v5h-5zM6.5 9v3h11V9M12 12v3"/>',rewards:'<path d="M6 4h12v14H6zM9 8h6M9 11h6M9 14h3M4 21h16"/>',recruit:'<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0M19 6v6m-3-3h6"/>',awakening:'<path d="M12 2v5m0 10v5m10-10h-5M7 12H2m17.1-7.1-3.5 3.5m-7.2 7.2-3.5 3.5m14.2 0-3.5-3.5M7.6 7.6 4.1 4.1"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true"><g>'+ (paths[id]||paths.hero)+'</g></svg>';}
function nlhSelectHero(id){if(!nlhOwned(id))return;const s=nlhsState();s.selectedHero=id;save();render();}
function nlhSelectSystem(id){if(!PICKABLE.includes(id))return;rcTavernMenu=false;nlhTavernPopup=false;nlhRecruitSuccessId='';const s=nlhsState();s.selectedSystem=id;save();render();}
function nlhUpgrade(id,heroId,sub=''){
 if(battle||!nlhOwned(heroId)||(id==='specialWeapon'&&nlhSourceWeapon(heroId))||(id==='destiny'&&nlhSourceOptions(heroId).length)||(id==='awakening'&&typeof nlMobileHeroApi!=='undefined'&&nlMobileHeroApi?.quality(heroId)))return false;const state=nlhsState(),h=nlhsHero(heroId),next=0;let current=0,max=0,key=id;
 if(id==='commander'){current=h.commanderLevel;max=SYS[id].maxLevel;}
 else if(id==='specialWeapon'){current=h.weaponLevel;max=SYS[id].maxLevel;}
 else if(id==='inheritance'){current=h.inheritanceLevel;max=nlhSourceSeal(heroId)?.skillDescs.length||SYS[id].maxLevel;}
 else if(id==='destiny'){current=h.destinyLevel;max=SYS[id].maxLevel;if(!h.destinyId){toast('Hãy chọn một Mệnh Cách trước.');return false;}}
 else if(id==='awakening'&&sub==='orange'){current=Number(h.awakening.orange);max=1;key='awakening-orange';if(nlhStage()<16||(game.hero[heroId]?.level||1)<20){toast('Mở lộ trình SIMULATED sau ải 16 và tướng cấp 20.');return false;}}
 else if(id==='awakening'&&sub==='gold'){current=Number(h.awakening.gold);max=1;key='awakening-gold';if(!h.awakening.orange||nlhStage()<22||(game.hero[heroId]?.level||1)<30){toast('Cần Giác Ngộ Cam, vượt ải 22 và tướng cấp 30.');return false;}}
 else return false;
 if(current>=max||!nlhIsOpen(id))return false;
 const level=current+1,cost=nlhCurrency(level,key),materials=nlhMaterialCost(level,key);
 if(!nlhPay(cost,materials)){toast('Chưa đủ Bạc, Chiến công hoặc nguyên liệu.');return false;}
 if(id==='commander')h.commanderLevel=level;else if(id==='specialWeapon')h.weaponLevel=level;else if(id==='inheritance')h.inheritanceLevel=level;
 else if(id==='destiny')h.destinyLevel=level;else if(sub==='orange')h.awakening.orange=true;else h.awakening.gold=true;
 nlhRecordDevelopmentReceipt(state,{id:'hero-system:'+key+':'+heroId+':'+level+':'+Date.now(),system:key,heroId,level,currency:cost,materials,at:Date.now(),classification:'SIMULATED'});
 log('Phát triển '+nlhHero(heroId).name+' · '+SYS[id].label+' cấp '+level+' (SIMULATED).');save();render();toast(nlhHero(heroId).name+' · '+SYS[id].label+' cấp '+level);return true;
}
function nlhPickDestiny(id,heroId){if(nlhSourceOptions(heroId).length||battle||!['war','guard','tactic'].includes(id)||!nlhIsOpen('destiny')||!nlhOwned(heroId))return false;const h=nlhsHero(heroId);h.destinyId=id;save();render();return true;}
function nlhHeroCap(id){return typeof nlClassicGrowthPolicy!=='undefined'?nlClassicGrowthPolicy.cap(id):40;}
function nlhTrainQuote(id){
 const h=game.hero[id],advanced=!!game.nlClassicAdvanced?.growth?.[id]?.advanced;
 const bonus=typeof nlClassicGrowthPolicy!=='undefined'?nlClassicGrowthPolicy.trainingBonus():0;
 const xp=Math.floor((advanced?900:95+(game.buildings?.academy||1)*12)*(1+bonus));
 return {cap:nlhHeroCap(id),xp,cost:advanced?{silver:900,merit:60}:{silver:700},level:h?.level||1};
}
// === HERO UX R1 TRAINING PROJECTION ===
function nlhUXTrainProjection(q,h,wallet,requested){
 let level=Math.max(1,Math.trunc(Number(h?.level)||1)),xp=Math.max(0,Math.trunc(Number(h?.xp)||0)),count=0;
 const cap=Math.max(level,Math.trunc(Number(q.cap)||level)),spent={};
 for(const key of Object.keys(q.cost||{}))spent[key]=0;
 while(count<requested&&level<cap&&Object.entries(q.cost||{}).every(([k,v])=>Number(wallet[k]||0)-spent[k]>=v)){
  count++;for(const [key,v] of Object.entries(q.cost||{}))spent[key]+=v;
  xp+=Math.max(0,Math.trunc(Number(q.xp)||0));
  while(level<cap&&xp>=level*90){xp-=level*90;level++;}
 }
 return {count,level,xp,spent,gained:count*q.xp};
}
// === END HERO UX R1 TRAINING PROJECTION ===
function nlhTrainBatch(id,requested=1){
 if(battle||!nlhOwned(id)||![1,5,10].includes(requested))return false;
 const h=game.hero[id],q=nlhTrainQuote(id);if(h.level>=q.cap)return false;
 let n=0;
 while(n<requested&&h.level<q.cap&&nlhCanPay(q.cost,{})){
   if(!nlhPay(q.cost,{}))break;
   addExp(id,q.xp);countTask('train');n++;
 }
 if(!n)return false;
 const total=Object.fromEntries(Object.entries(q.cost).map(([k,v])=>[k,v*n]));
 return nlhEndgameReceipt('training-batch',id,n,total,{});
}
nlCampaignTrainBatch=nlhTrainBatch;
function nlhSkillQuote(level){return {silver:250*level,merit:10*level};}
function nlhSkillUpgrade(id){
 if(battle||!nlhOwned(id)||(typeof nlMobileHeroApi!=='undefined'&&nlMobileHeroApi?.skill(id)))return false;
 const h=nlhsHero(id),next=h.skillLevel+1,cost=nlhSkillQuote(next);
 if(next>SKILL_MAX||nlhStage()<3||(game.hero[id]?.level||0)<next*4||!nlhPay(cost,{}))return false;
 h.skillLevel=next;return nlhEndgameReceipt('skill',id,next,cost,{});
}
function nlhSkillDescriptor(id,source){
 if(!source||typeof source!=='object')return source;
 const rank=nlhsHero(id).skillLevel-1,skill={...source};
 if(rank<=0||skill.nlMobileHeroSkill||(typeof nlMobileHeroApi!=='undefined'&&nlMobileHeroApi?.skill(id)))return skill;
 if(Number.isFinite(skill.mult))skill.mult=Math.round(skill.mult*(1+rank*.035)*10000)/10000;
 if(Number.isFinite(skill.drainMorale))skill.drainMorale=Math.min(50,skill.drainMorale+rank);
 if(Number.isFinite(skill.bonusMorale))skill.bonusMorale=Math.min(35,skill.bonusMorale+Math.floor(rank/2));
 if(Number.isFinite(skill.applyChance))skill.applyChance=Math.min(.95,skill.applyChance+rank*.015);
 return skill;
}
const nlhPriorSkill=p2Skill;
p2Skill=function(actor){
 const skill=nlhPriorSkill.apply(this,arguments);
 if(actor?.team!=='p'||battle?.replay||battle?.mode==='cltq'||!nlhOwned(actor.id))return skill;
 return nlhSkillDescriptor(actor.id,skill);
};
function nlhEndgameReady(id){return nlhOwned(id)&&nlhsHero(id).ancientLevel>0;}
function nlhAncientQuote(level){return {currency:{silver:5000*level,merit:150*level},materials:{quynhTuong:level,xichQua:level,hoangTrungLy:level}};}
function nlhIllusionQuote(){return {currency:{silver:8000,merit:250},materials:{destinyJade:2,blank:2}};}
function nlhRecordDevelopmentReceipt(s,r){
 if(!s.refundLedger||typeof s.refundLedger!=='object')s.refundLedger={};
 if(!Array.isArray(s.refundLedger[r.heroId]))s.refundLedger[r.heroId]=[];
 if(game.roster?.includes(r.heroId)&&r.currency&&r.materials){
  const ledger=s.refundLedger[r.heroId];if(ledger.some(x=>x.id===r.id))r={...r,id:r.id+':'+ledger.length};
  ledger.push({...r,currency:{...r.currency},materials:{...r.materials}});
 }
 s.receipts.push(r);s.receipts=s.receipts.slice(-500);
}
function nlhEndgameReceipt(system,id,level,cost,materials){
 const s=nlhsState();nlhRecordDevelopmentReceipt(s,{id:'hero-endgame:'+system+':'+id+':'+level+':'+Date.now(),system,heroId:id,level,currency:cost,materials,at:Date.now(),classification:'SIMULATED'});save();render();return true;
}
function nlhAncientUpgrade(id){return false;} // Compatibility only.
function nlhIllusionChoose(id,mode){
 if(battle||!nlhOwned(id))return false;
 const h=nlhsHero(id);
 if(mode==='none'){if(!h.illusionMode)return false;h.illusionMode=null;save();render();return true;}
 if(!nlhEndgameReady(id)||!h.ancientLevel||!Object.hasOwn(ILLUSIONS,mode)||h.illusionMode===mode)return false;
 if(h.illusionUnlocked.includes(mode)){h.illusionMode=mode;save();render();return true;}
 return false; // Preserve earned forms; no new parallel purchase.
}
function nlhMaterialBuy(id){
 if(battle||!Object.hasOwn(MATERIAL_SHOP,id))return false;
 const s=nlhsState(),[gate,silver,merit]=MATERIAL_SHOP[id],count=Number(s.materialShop.counts[id])||0;
 if(nlhStage()<gate||count>=5||!nlhPay({silver,merit},{}))return false;
 s.materialShop.counts[id]=count+1;s.materials[id]++;
 return nlhEndgameReceipt('material:'+id,'shop',count+1,{silver,merit},{});
}
// Exact Mobile attribute series; acquisition fees use the existing offline material economy.
function nlhSourceRecord(id){return typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.record(id):null;}
function nlhSourceOptions(id){
 const q=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.quality(id):null;
 const stages=nlhSourceRecord(id)?.stages||[];
 return q?(stages.filter(x=>x.q<=q.growth.q&&x.kismets?.length).sort((a,b)=>b.q-a.q)[0]?.kismets||[]):[];
}
function nlhSourceSeal(id){
 const q=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.quality(id):null;
 const stage=(nlhSourceRecord(id)?.stages||[]).filter(x=>x.q<=(q?.growth.q||0)&&x.seals?.some(y=>!y.isChild&&y.skillDescs?.length)).sort((a,b)=>b.q-a.q)[0];
 return stage?.seals?.find(x=>!x.isChild&&x.skillDescs?.length)||null;
}
function nlhSourceWeapon(id){const w=nlhSourceRecord(id)?.weapon;return w?.name&&Array.isArray(w.stats)&&w.stats.length?w:null;}
function nlhSourceProgress(id){const h=nlhsHero(id);if(!h.mobileBuild||typeof h.mobileBuild!=='object')h.mobileBuild={weapon:Math.min(10,h.weaponLevel||0),destiny:null,ranks:{},migration:'legacy-weapon-rank-preserved'};const m=h.mobileBuild;if(!m.ranks||typeof m.ranks!=='object')m.ranks={};m.weapon=Number.isSafeInteger(m.weapon)?Math.max(0,Math.min(10,m.weapon)):0;return m;}
function nlhSourceRank(id,name){const v=nlhSourceProgress(id).ranks[name];return Number.isSafeInteger(v)?Math.max(0,Math.min(10,v)):0;}
function nlhSourceQuote(id,system,name){
 if(system==='weapon'){
  const w=nlhSourceWeapon(id),level=nlhSourceProgress(id).weapon+1;
  if(!w||level>10)return null;
  return {level,gate:0,currency:{silver:1300*level,merit:45*level},materials:{weaponCore:level}};
 }
 const option=nlhSourceOptions(id).find(x=>x.name===name),level=nlhSourceRank(id,name)+1;
 if(!option||level>10||!option.effects?.every(e=>Array.isArray(e.series)&&e.series.length>=level))return null;
 return {level,gate:400,currency:{silver:3000*level,merit:50*level},materials:{temperingStone:2*level,destinyJade:level,blank:1}};
}
function nlhSourceUpgrade(id,system,name){
 if(battle||!nlhOwned(id))return false;
 const q=nlhSourceQuote(id,system,name);if(!q||!nlhIsOpen(system==='weapon'?'specialWeapon':'destiny')||(q.gate&&(game.nlContentC?.mobileCommanderLevel||10)<q.gate)||!nlhPay(q.currency,q.materials))return false;
 const m=nlhSourceProgress(id);if(system==='weapon')m.weapon=q.level;else {m.ranks[name]=q.level;m.destiny=name;}
 return nlhEndgameReceipt('mobile-'+system,id,q.level,q.currency,q.materials);
}
function nlhSourceEquip(id,name){
 const m=nlhSourceProgress(id);
 if(battle||!nlhOwned(id)||!nlhSourceOptions(id).some(x=>x.name===name)||!nlhSourceRank(id,name)||m.destiny===name)return false;
 m.destiny=name;save();render();return true;
}
function nlhSourceModifiers(id){
 const m=nlhSourceProgress(id),w=nlhSourceWeapon(id),option=nlhSourceOptions(id).find(x=>x.name===m.destiny),rank=option?nlhSourceRank(id,option.name):0;
 const out={flat:{},pct:{},lead:0,war:0,intellect:0,dodge:0,critDamage:0,finalDamage:0,skillAccuracy:0,finalResist:0,hpFlat:0,hpPct:0,factionAttack:{},patterns:{},troopAttack:{},troopDefense:{},unresolved:[],passives:[]};
 const stat={'Vật Công':'atk','Pháp Công':'catk','C.C':'catk','Mưu Công':'matk','Vật Phòng':'def','Pháp Phòng':'tdef','Mưu Phòng':'mdef'};
 function apply(label,raw,pct){
  const v=typeof raw==='number'?raw:Number(String(raw).replace('%','').replaceAll(' ','').replace(',','.'));if(!Number.isFinite(v))return;
  const percent=pct??String(raw).includes('%'),n=percent?v/100:v;
  const keys=stat[label]?[stat[label]]:label==='Tất cả phòng'?['def','tdef','mdef']:label==='Tất cả công'?['atk','catk','matk']:[];
  if(keys.length){for(const k of keys){const dst=percent?out.pct:out.flat;dst[k]=(dst[k]||0)+(percent?n:n*.001);}return;}
  if(['C.Huy','Chỉ Huy'].includes(label)&&!percent)out.lead+=n;
  else if(['Võ','Võ Lực'].includes(label)&&!percent)out.war+=n;
  else if(label==='Trí'&&!percent)out.intellect+=n;
  else if(['Phần trăm Né','Né Tránh Cuối'].includes(label)&&percent)out.dodge+=n;
  else if(label==='Sát thương bạo kích'&&percent)out.critDamage+=n;
  else if(label==='Tăng ST Cuối'&&percent)out.finalDamage+=n;
  else if(['Chuẩn kỹ năng','Chuẩn Kỹ Năng','Chuẩn xác kỹ năng'].includes(label)&&percent)out.skillAccuracy+=n;
  else if(['Giảm ST Cuối','Giảm Sát Thương Cuối'].includes(label)&&percent)out.finalResist+=n;
  else if(['Sát thương hàng ngang','Sát thương hàng dọc'].includes(label)&&percent){const pattern=label.includes('ngang')?'row':'column';out.patterns[pattern]=(out.patterns[pattern]||0)+n;}
  else if(label==='Sát thương hàng dọc/hàng ngang'&&percent){for(const pattern of ['row','column'])out.patterns[pattern]=(out.patterns[pattern]||0)+n;}
  else if(label==='Binh lực tối đa'){if(percent)out.hpPct+=n;else out.hpFlat+=n*.001;}
  else if(/^Diệt (Ngụy|Thục|Ngô|Quần)$/.test(label)&&percent){const faction={'Ngụy':'wei','Thục':'shu','Ngô':'wu','Quần':'qun'}[label.slice(5)];out.factionAttack[faction]=(out.factionAttack[faction]||0)+n;}
  else if(label==='Sát thương mục tiêu đơn'&&percent)out.patterns.single=(out.patterns.single||0)+n;
  else if(label==='Sát thương toàn phe địch'&&percent)out.patterns.all=(out.patterns.all||0)+n;
  else {const match=label.match(/^(Tấn Công|Phòng Thủ) (Bộ Binh|Thương Binh|Kỵ Binh|Cung Binh|Quan Văn)$/);
   if(match&&percent){const role={'Bộ Binh':'infantry','Thương Binh':'spear','Kỵ Binh':'cavalry','Cung Binh':'archer','Quan Văn':'strategist'}[match[2]],d=match[1]==='Tấn Công'?out.troopAttack:out.troopDefense;d[role]=(d[role]||0)+n;}
   else out.unresolved.push({label,raw});
  }
 }
 if(w&&m.weapon)for(const x of w.stats){const i=x.ranks?.indexOf(m.weapon)??-1;if(i>=0)apply(x.name,x.series[i],x.pct);}
 if(rank)for(const x of option.effects)apply(x.label,x.series[rank-1]);
 const seal=nlhSourceSeal(id),sealRank=nlhsHero(id).inheritanceLevel;
 if(seal&&sealRank>0)out.passives.push({kind:'seal',name:seal.name,desc:seal.skillDescs[Math.min(sealRank,seal.skillDescs.length)-1]});
 if(w&&m.weapon)for(const slot of w.slots||[]){
   // Fractional source thresholds have no published star-equivalence. Use the next integer
   // as the offline unlock; thresholds above ten remain unresolved, never silently unlocked.
   const active=(slot.tiers||[]).filter(t=>Number.isFinite(t.rank)&&Math.ceil(t.rank)<=m.weapon).sort((a,b)=>b.rank-a.rank)[0];
   if(active)out.passives.push({kind:'weapon',name:active.name,desc:active.desc});
 }
 return out;
}
// C05 premium projection: native weapon source, progression and P2 authority unchanged.
function nlhC05SourceWeapon(id){
 const w=nlhSourceWeapon(id);if(!w)return null;
 const r=nlhSourceRecord(id),lv=nlhSourceProgress(id).weapon,q=nlhSourceQuote(id,'weapon',w.name);
 const open=nlhIsOpen('specialWeapon'),payable=!!q&&nlhCanPay(q.currency,q.materials);
 const can=!!q&&open&&payable&&!battle,core=nlhsState().materials.weaponCore||0;
 const card=w.stats.map((x,i)=>{
  const ci=lv?x.ranks.indexOf(lv):-1,ni=q?x.ranks.indexOf(q.level):-1;
  const a=lv?(ci<0?'unknown':x.series[ci]):0,b=ni<0?'unknown':x.series[ni];
  return '<div class="rc-c05-stat" data-c05-stat="'+i+'" data-c05-current="'+hsEsc(a)+'" data-c05-next="'+hsEsc(b)+'"><small>'+hsEsc(x.name)+'</small><b>'+hsEsc(a==='unknown'?'—':a)+'</b>'+(b==='unknown'||String(a)===String(b)?'':'<em>→ '+hsEsc(b)+'</em>')+'</div>';
 }).join('');
 const steps=Array.from({length:10},(_,i)=>{const n=i+1,state=n<=lv?'done':n===lv+1?'next':'locked';
  return '<span class="rc-c05-step '+state+'" data-c05-rank="'+n+'" data-c05-state="'+state+'">'+n+'</span>';
 }).join('');
 const tiers=(w.slots||[]).flatMap(s=>(s.tiers||[]).map(t=>({rank:Math.ceil(Number(t.rank)),source:t.rank,name:t.name||s.name,desc:t.desc||''}))).filter(t=>Number.isFinite(t.rank)).sort((a,b)=>a.rank-b.rank);
 const next=tiers.find(t=>t.rank>lv),on=tiers.filter(t=>t.rank<=lv).length;
 const effects=tiers.map(t=>'<div class="rc-c05-tier '+(lv>=t.rank?'active':'locked')+'"><small>'+hsEsc(t.source)+'★</small><div><b>'+hsEsc(t.name)+'</b><small>'+hsEsc(t.desc)+'</small></div></div>').join('');
 const action=q?'<button type="button" class="nlh-button rc-c05-upgrade" data-nlh-action="sourceUpgrade" data-nlh-kind="weapon" data-nlh-name="'+hsEsc(w.name)+'" '+(!can?'disabled':'')+'>Nâng cấp</button>':'<b class="rc-c05-max">Đã đạt cấp 10/10</b>';
 const reason=!open?'Mở sau ải 8':battle?'Đang giao chiến':!q?'Đã tối đa':!payable?'Chưa đủ tài nguyên':'Đủ điều kiện nâng';
 return '<section class="rc-c05-shell" data-c05-hero="'+hsEsc(id)+'" data-c05-source-id="'+hsEsc(r?.id||'')+'" data-c05-name="'+hsEsc(w.name)+'" data-c05-level="'+lv+'" data-c05-silver="'+(q?.currency.silver||0)+'" data-c05-merit="'+(q?.currency.merit||0)+'" data-c05-core="'+(q?.materials.weaponCore||0)+'" data-c05-open="'+(open?'1':'0')+'" data-c05-payable="'+(payable?'1':'0')+'">'+
  '<header class="rc-c05-header"><div><small>VŨ KHÍ BẢN MỆNH · NGUỒN MOBILE</small><h3>'+hsEsc(w.name)+'</h3><p>'+hsEsc(nlhHero(id).name)+' · chỉ số theo cấp nguồn</p></div><strong>'+lv+'<small>/10</small></strong></header>'+
  '<div class="rc-c05-ranks" aria-label="Mười cấp đặc vũ">'+steps+'</div>'+
  '<div class="rc-c05-content"><section class="rc-c05-stats"><header><b>Thuộc tính hiện tại</b><small>'+(q?'Cấp tiếp '+q.level:'Tối đa')+'</small></header><div class="rc-c05-statgrid">'+card+'</div></section>'+
  '<section class="rc-c05-passives"><header><b>Hiệu ứng theo bậc</b><small>'+on+'/'+tiers.length+' mở</small></header>'+
  (next?'<div class="rc-c05-highlight"><small>MỐC TIẾP · '+hsEsc(next.source)+'★</small><b>'+hsEsc(next.name)+'</b><p>'+hsEsc(next.desc)+'</p></div>':'<div class="rc-c05-highlight"><b>'+(tiers.length?'Đã mở hết mốc nguồn':'Không có mốc hiệu ứng nguồn')+'</b></div>')+
  (tiers.length?'<details class="rc-c05-tierlist"><summary>Toàn bộ '+tiers.length+' mốc bậc</summary><div>'+effects+'</div></details>':'')+'<details class="rc-c05-materials"><summary>Nguyên liệu trong kho</summary>'+nlhMaterialsBar()+'</details></section></div>'+
  '<footer class="rc-c05-footer"><div class="rc-c05-fee"><small>PHÍ NÂNG CẤP</small><b>'+(q?hsEsc(nlhCostText(q.currency,q.materials)):'Đã tối đa')+'</b><span>Tinh Thiết: '+nlhFmt(core)+'/'+nlhFmt(q?.materials.weaponCore||0)+'</span></div><div class="rc-c05-controls">'+action+'<small>'+hsEsc(reason)+'</small></div></footer>'+
  '</section>';
}
function nlhC05Audit(id){
 const record=nlhSourceRecord(id),w=nlhSourceWeapon(id),quote=w?nlhSourceQuote(id,'weapon',w.name):null;
 return {id,sourceId:record?.id||null,weapon:w?structuredClone(w):null,
  level:w?nlhSourceProgress(id).weapon:nlhsHero(id).weaponLevel,
  quote:quote?structuredClone(quote):null,opened:nlhIsOpen('specialWeapon'),
  affordable:!!quote&&nlhCanPay(quote.currency,quote.materials),p2:structuredClone(nlhSourceModifiers(id)),save:game.version};
}
function nlhC05Coverage(){
 // Content C authority is the 373 pinned Mobile aliases plus legacy base
 // general Xun. HEROES also retains 35 old compatibility-only IDs: those
 // remain playable/Save-safe but are outside the 374 Content C source audit.
 const mobileIds=Object.keys(NL_CONTENT_C.mobileHeroSource?.runtimeAliases||{});
 const baseIds=['xun'].filter(id=>Object.hasOwn(HEROES,id)&&!mobileIds.includes(id));
 const ids=[...new Set([...mobileIds,...baseIds])],sourced=ids.map(id=>({id,w:nlhSourceWeapon(id)})).filter(x=>!!x.w);
 const broken=sourced.filter(({w})=>w.stats.some(x=>!Array.isArray(x.ranks)||!Array.isArray(x.series)||x.ranks.length!==x.series.length||!x.ranks.length));
 return {total:ids.length,unique:new Set(ids).size,mobileAliases:mobileIds.length,baseOnly:baseIds.length,historicalExcluded:Object.keys(HEROES||{}).filter(id=>!ids.includes(id)).length,sourced:sourced.length,fallback:ids.length-sourced.length,broken:broken.map(x=>x.id)};
}
// C06 is a read-only source/fallback seal projection. The existing upgrade
// receipt, Save v5 and conditional P2 passive adapter remain the sole owners.
function nlhC06Panel(id){
 const seal=nlhSourceSeal(id),sourced=!!seal,rank=nlhsHero(id).inheritanceLevel,
       cap=sourced?seal.skillDescs.length:SYS.inheritance.maxLevel,
       next=rank+1,quote=next<=cap?nlhCurrency(next,'inheritance'):null,
       mats=quote?nlhMaterialCost(next,'inheritance'):null,
       open=nlhIsOpen('inheritance'),owned=nlhOwned(id),affordable=!!quote&&nlhCanPay(quote,mats),
       eligible=!!quote&&open&&owned&&!battle&&affordable,stage=nlhStage(),
       gate=SYS.inheritance.unlock.campaignClears,name=sourced?seal.name:'Dấu Ấn Truyền Thừa';
 const desc=n=>sourced?(seal.skillDescs[n-1]||'Chưa có mô tả nguồn'):
       'Mô phỏng, cấp '+n+': HP tối đa +'+(n*3.5).toLocaleString('vi-VN')+'% và Phòng thủ +'+(n*1.5).toLocaleString('vi-VN')+'% cộng dồn.';
 const p2=nlhSourceModifiers(id).passives.find(p=>p.kind==='seal'&&p.name===name);
 const steps=Array.from({length:cap},(_,i)=>{const n=i+1,state=n<=rank?'done':n===next?'next':'locked';
  return '<span class="rc-c06-step '+state+'" data-c06-step="'+n+'" data-c06-state="'+state+'">Lv '+n+'</span>';}).join('');
 const list=Array.from({length:cap},(_,i)=>'<div class="rc-c06-tier" data-c06-tier="'+(i+1)+'"><b>Lv '+(i+1)+'</b><span>'+hsEsc(desc(i+1))+'</span></div>').join('');
 const current=rank?desc(Math.min(rank,cap)):'Ấn chưa được kích hoạt; chưa có hiệu ứng Ấn Kế Thừa.';
 const nextDesc=quote?desc(next):'Đã đạt cấp tối đa hiện hành.';
 const p2Text=sourced?(p2?'Mô tả cấp đã được chuyển đến bộ nội tại P2.':'Chưa kích hoạt nội tại nguồn.'):'Cơ chế mô phỏng đang tăng HP +3,5% và Phòng thủ +1,5% cho mỗi cấp đã nâng.';
 const note=sourced?'SOURCE: tên và mô tả từng cấp. SIMULATED: phí, mốc ải. P2 chỉ xử lý mẫu mô tả có adapter; không tự thêm công thức mới.':'SIMULATED: lộ trình, cấp, chỉ số, phí và mốc ải. Không nhận đây là quy tắc gốc Mobile.';
 const reason=!open?'Mở sau ải '+gate:battle?'Không nâng trong trận':!quote?'Cấp tối đa':!affordable?'Thiếu tài nguyên':'Đủ điều kiện';
 const button=quote?'<button type="button" class="nlh-button rc-c06-upgrade" data-nlh-action="upgrade" data-nlh-system="inheritance" '+(!eligible?'disabled':'')+'>Nâng cấp</button>':'<b>Đã tối đa</b>';
 return '<section class="rc-c06-shell" data-c06-hero="'+hsEsc(id)+'" data-c06-source-id="'+hsEsc(nlhSourceRecord(id)?.id||'')+'" data-c06-name="'+hsEsc(name)+'" data-c06-mode="'+(sourced?'source':'simulated')+'" data-c06-rank="'+rank+'" data-c06-cap="'+cap+'" data-c06-stage="'+stage+'" data-c06-need="'+gate+'" data-c06-open="'+(open?'1':'0')+'" data-c06-pay="'+(affordable?'1':'0')+'" data-c06-silver="'+(quote?.silver||0)+'" data-c06-merit="'+(quote?.merit||0)+'" data-c06-seal="'+(mats?.inheritanceSeal||0)+'">'+
 '<header class="rc-c06-head"><div><small>'+(sourced?'ẤN KẾ THỪA':'ẤN KẾ THỪA')+'</small><h3>'+hsEsc(name)+'</h3><p>'+hsEsc(nlhHero(id).name)+' · '+(sourced?'Hiệu lực theo cấp':'Hiệu lực ấn')+'</p></div><strong>'+rank+'<small>/'+cap+'</small></strong></header>'+
 '<div class="rc-c06-track" aria-label="Lộ trình Ấn Kế Thừa">'+steps+'</div>'+
 '<div class="rc-c06-columns"><section class="rc-c06-skills"><header><b>Nội tại đang dùng</b><small>'+(rank?'Lv '+rank:'Chưa kích hoạt')+'</small></header>'+
 '<article class="rc-c06-current"><small>HIỆU ỨNG HIỆN TẠI</small><p>'+hsEsc(current)+'</p></article>'+
 '<article class="rc-c06-next"><small>'+(quote?'CẤP KẾ · LV '+next:'TRẠNG THÁI')+'</small><p>'+hsEsc(nextDesc)+'</p></article></section>'+
 '<aside class="rc-c06-side"><header><b>Điều kiện</b><small>'+(sourced?'NỘI TẠI':'MÔ PHỎNG')+'</small></header>'+
 '<div class="rc-c06-gate" data-c06-gate="'+(stage>=gate?'open':'locked')+'"><b>Mốc chiến dịch '+gate+'</b><span>Đang ở ải '+stage+' · '+(open?'Đã mở':'Chưa mở')+'</span></div>'+
 '<div class="rc-c06-p2"><small>NỘI TẠI P2</small><b>'+(sourced?(p2?'Có mô tả nội tại':'Chưa kích hoạt'):(rank?'Cộng chỉ số':'Chưa nâng'))+'</b><p>'+hsEsc(p2Text)+'</p></div>'+
 '<details class="rc-c06-levels"><summary>Xem đủ '+cap+' mô tả cấp</summary><div>'+list+'</div></details>'+
 '<details class="rc-c06-materials"><summary>Nguyên liệu đang có</summary>'+nlhMaterialsBar()+'</details></aside></div>'+
 '<footer class="rc-c06-foot"><div class="rc-c06-price"><small>CHI PHÍ NÂNG CẤP</small><b>'+(quote?hsEsc(nlhCostText(quote,mats)):'Đã đạt giới hạn')+'</b><span>Ấn Kế Thừa: '+nlhFmt(nlhsState().materials.inheritanceSeal||0)+' / '+nlhFmt(mats?.inheritanceSeal||0)+'</span></div><div class="rc-c06-action">'+button+'<small>'+hsEsc(reason)+'</small></div></footer>'+
 '<details class="rc-d-source"><summary>Nguồn &amp; quy tắc</summary><p>'+hsEsc(note)+'</p></details></section>';
}
function nlhC06Audit(id){
 const seal=nlhSourceSeal(id),rank=nlhsHero(id).inheritanceLevel,
       cap=seal?.skillDescs.length||SYS.inheritance.maxLevel,next=rank+1,
       price=next<=cap?nlhCurrency(next,'inheritance'):null,
       mats=price?nlhMaterialCost(next,'inheritance'):null;
 return {id,sourceId:nlhSourceRecord(id)?.id||null,seal:seal?structuredClone(seal):null,
   rank,cap,quote:price?structuredClone(price):null,materials:mats?structuredClone(mats):null,
   stage:nlhStage(),need:SYS.inheritance.unlock.campaignClears,
   opened:nlhIsOpen('inheritance'),owned:nlhOwned(id),battle:!!battle,
   affordable:!!price&&nlhCanPay(price,mats),p2Passives:structuredClone(nlhSourceModifiers(id).passives.filter(p=>p.kind==='seal')),save:game.version};
}
function nlhC06Coverage(){
 const mobile=Object.keys(NL_CONTENT_C.mobileHeroSource?.runtimeAliases||{});
 const extra=['xun'].filter(id=>Object.hasOwn(HEROES,id)&&!mobile.includes(id));
 const ids=[...new Set([...mobile,...extra])];
 const all=ids.map(id=>({id,seal:nlhSourceSeal(id)}));
 const sourced=all.filter(x=>!!x.seal);
 const invalid=sourced.filter(x=>!Array.isArray(x.seal.skillDescs)||!x.seal.skillDescs.length||x.seal.skillDescs.some(s=>typeof s!=='string'||!s.trim()));
 return {total:ids.length,unique:new Set(ids).size,mobileAliases:mobile.length,source:sourced.length,fallback:ids.length-sourced.length,invalid:invalid.map(x=>x.id)};
}
// C07-R1: Preview focus is transient UI state, never persisted to Save v5.
const nlhC07Preview=new Map();
function nlhC07Option(id,opts){const p=nlhC07Preview.get(id),active=nlhSourceProgress(id).destiny;return opts.find(o=>o.name===p)||opts.find(o=>o.name===active)||opts[0]||null;}
function nlhC07Panel(id){
 const opts=nlhSourceOptions(id);if(!opts.length)return nlhC07Fallback(id);
 const o=nlhC07Option(id,opts),m=nlhSourceProgress(id),rank=nlhSourceRank(id,o.name),q=nlhSourceQuote(id,'destiny',o.name);
 const camp=nlhStage(),need=SYS.destiny.unlock.campaignClears,opened=nlhIsOpen('destiny'),commander=game.nlContentC?.mobileCommanderLevel||10;
 const city=q?.gate||400,owned=nlhOwned(id),payable=!!q&&nlhCanPay(q.currency,q.materials),equipped=m.destiny===o.name&&rank>0;
 const can=!!q&&opened&&owned&&!battle&&commander>=q.gate&&payable;
 const choices=opts.map((x,i)=>{const n=nlhSourceRank(id,x.name),on=m.destiny===x.name&&n>0;return '<button type="button" class="rc-c07-choice '+(o.name===x.name?'preview':'')+' '+(on?'equipped':'')+'" data-nlh-action="c07Focus" data-nlh-name="'+hsEsc(x.name)+'" data-c07-choice="'+i+'"><small>'+(on?'ĐANG TRANG BỊ':'MỆNH CÁCH '+(i+1))+'</small><b>'+hsEsc(x.name)+'</b><em>Lv '+n+'/10</em></button>';}).join('');
 const steps=Array.from({length:10},(_,i)=>{const n=i+1,s=n<=rank?'done':n===rank+1?'next':'locked';return '<span class="rc-c07-step '+s+'" data-c07-step="'+n+'" data-c07-state="'+s+'">'+n+'</span>';}).join('');
 const rows=o.effects.map((x,i)=>{const a=rank?(x.series[rank-1]??null):0,b=q?(x.series[q.level-1]??null):null;return '<div class="rc-c07-stat '+(String(b||'').startsWith('-')?'negative':'')+'" data-c07-stat="'+i+'" data-c07-current="'+hsEsc(a===null?'unknown':a)+'" data-c07-next="'+hsEsc(b===null?'unknown':b)+'"><span>'+hsEsc(x.label)+'</span><b>'+hsEsc(a===null?'—':a)+'</b>'+(b===null||String(a)===String(b)?'':'<em>→ '+hsEsc(b)+'</em>')+'</div>';}).join('');
 const upgrade=q?'<button type="button" class="nlh-button rc-c07-upgrade" data-nlh-action="sourceUpgrade" data-nlh-kind="destiny" data-nlh-name="'+hsEsc(o.name)+'" '+(!can?'disabled':'')+'>Nâng cấp</button>':'<b class="rc-c07-equipped">Đã đạt 10/10</b>';
 const equip=rank&&!equipped?'<button type="button" class="nlh-button secondary rc-c07-equip" data-nlh-action="sourceEquip" data-nlh-name="'+hsEsc(o.name)+'" '+(battle||!owned?'disabled':'')+'>Trang bị</button>':'<span class="rc-c07-equipped">'+(equipped?'Đang trang bị':'Chưa sở hữu')+'</span>';
 const reason=!opened?'Cần vượt '+need+' ải':commander<city?'Chỉ huy đại diện chưa đạt '+city:battle?'Đang chiến đấu':!q?'Đã tối đa':!payable?'Thiếu tài nguyên':'Có thể nâng cấp';
 const mat=nlhsState().materials,price=q?nlhCostText(q.currency,q.materials):'Đã tối đa';
 return '<section class="rc-c07-shell" data-c07-mode="source" data-c07-hero="'+hsEsc(id)+'" data-c07-source="'+hsEsc(nlhSourceRecord(id)?.id||'')+'" data-c07-name="'+hsEsc(o.name)+'" data-c07-level="'+rank+'" data-c07-equipped="'+hsEsc(m.destiny||'')+'" data-c07-open="'+(opened?'1':'0')+'" data-c07-stage="'+camp+'" data-c07-commander="'+commander+'" data-c07-gate="'+city+'" data-c07-pay="'+(payable?'1':'0')+'" data-c07-silver="'+(q?.currency.silver||0)+'" data-c07-merit="'+(q?.currency.merit||0)+'" data-c07-stone="'+(q?.materials.temperingStone||0)+'" data-c07-jade="'+(q?.materials.destinyJade||0)+'" data-c07-blank="'+(q?.materials.blank||0)+'">'+
 '<header class="rc-c07-head"><div><small>MỆNH CÁCH · CHỈ SỐ MOBILE NGUỒN</small><h3>'+hsEsc(o.name)+'</h3><p>'+hsEsc(nlhHero(id).name)+' · '+opts.length+' lựa chọn theo ID tướng</p></div><strong>'+rank+'<small>/10</small></strong></header>'+
 '<div class="rc-c07-choices">'+choices+'</div><div class="rc-c07-track" aria-label="Mười bậc Mệnh Cách">'+steps+'</div>'+
 '<div class="rc-c07-main"><section class="rc-c07-stats"><header><b>Thuộc tính Mệnh Cách</b><small>Hiện tại / cấp tiếp</small></header><div class="rc-c07-statlist">'+rows+'</div></section>'+
 '<aside class="rc-c07-side"><header><b>Điều kiện</b><small>'+(equipped?'ĐANG TRANG BỊ':'XEM TRƯỚC')+'</small></header>'+
 '<div class="rc-c07-gates"><div class="'+(opened?'met':'')+'"><b>Chiến dịch '+need+'</b><small>Đã vượt '+camp+' ải</small></div><div class="'+(commander>=city?'met':'')+'"><b>Chỉ huy đại diện '+city+'</b><small>Hiện tại '+commander+'</small></div></div>'+
 '<div class="rc-c07-p2"><small>Hiệu lực chiến đấu</small><b>'+(equipped?'Đang áp dụng chỉ số nguồn':'Chưa áp dụng lựa chọn này')+'</b><p>'+(equipped?'Chỉ số của cấp '+rank+' đi qua adapter nlhSourceModifiers; các nhãn chưa nhận dạng không tạo thêm sát thương.':'Chỉ xem trước không đổi Save hoặc sức mạnh. Nâng cấp sẽ tự trang bị Mệnh Cách này.')+'</p></div>'+
 '<details class="rc-c07-resources"><summary>Nguyên liệu đang có</summary>'+nlhMaterialsBar()+'</details></aside></div>'+
 '<footer class="rc-c07-foot"><div class="rc-c07-price"><small>PHÍ NÂNG CẤP</small><b>'+hsEsc(price)+'</b><span>Đá Tôi Luyện '+nlhFmt(mat.temperingStone||0)+'/'+nlhFmt(q?.materials.temperingStone||0)+' · Ngọc '+nlhFmt(mat.destinyJade||0)+'/'+nlhFmt(q?.materials.destinyJade||0)+'</span></div><div class="rc-c07-actions">'+upgrade+equip+'<small>'+hsEsc(reason)+'</small></div></footer>'+
 '<details class="rc-d-source"><summary>Nguồn &amp; quy tắc</summary><p>SOURCE: tên, loại và chuỗi chỉ số 10 cấp. SIMULATED: phí/ải 24. Cổng cấp 400 dùng Chỉ huy đại diện offline; chỉ Mệnh Cách trang bị tác động P2.</p></details></section>';
}
function nlhC07Fallback(id){
 const d=nlhsHero(id),choices=(SYS.destiny.options||[]).map(x=>'<button class="rc-c07-choice '+(d.destinyId===x.id?'equipped':'')+'" data-nlh-action="destiny" data-nlh-destiny="'+x.id+'" '+(!nlhIsOpen('destiny')||battle?'disabled':'')+'><small>'+(d.destinyId===x.id?'ĐANG CHỌN':'CHỌN HƯỚNG')+'</small><b>'+hsEsc(x.name)+'</b><em>'+hsEsc(x.effect)+'</em></button>').join('');
 const level=d.destinyLevel,cap=SYS.destiny.maxLevel,next=level+1,quote=d.destinyId&&next<=cap?nlhCostText(nlhCurrency(next,'destiny'),nlhMaterialCost(next,'destiny')):'Chọn hướng để tiếp tục';
 const steps=Array.from({length:cap},(_,i)=>'<span class="rc-c07-step '+(i+1<=level?'done':i+1===next?'next':'locked')+'">'+(i+1)+'</span>').join('');
 const eligible=!!d.destinyId&&nlhIsOpen('destiny')&&!battle&&next<=cap&&nlhCanPay(nlhCurrency(next,'destiny'),nlhMaterialCost(next,'destiny'));
 const action=d.destinyId&&next<=cap?'<button class="nlh-button rc-c07-upgrade" data-nlh-action="upgrade" data-nlh-system="destiny" '+(!eligible?'disabled':'')+'>Nâng cấp Lv '+next+'</button>':'<span class="rc-c07-equipped">'+(d.destinyId?'Đã tối đa':'Chưa chọn hướng')+'</span>';
 return '<section class="rc-c07-shell rc-c07-fallback" data-c07-mode="simulated" data-c07-hero="'+hsEsc(id)+'"><header class="rc-c07-head"><div><small>MỆNH CÁCH</small><h3>Ba hướng Thiên Mệnh</h3><p>'+hsEsc(nlhHero(id).name)+'</p></div><strong>'+level+'<small>/'+cap+'</small></strong></header><div class="rc-c07-choices">'+choices+'</div><div class="rc-c07-track">'+steps+'</div><div class="rc-c07-fallback-copy"><b>Lộ trình mô phỏng của dự án</b><p>Chọn một trong ba hướng Chiến · Thủ · Mưu. Chỉ hướng đang trang bị có hiệu lực, không cộng dồn ba hướng.</p><p>Điều kiện sau ải 24, mọi cấp, giá và công thức +Công/+HP/+Thủ là mô phỏng; không phải dữ liệu gốc Mobile.</p></div><footer class="rc-c07-foot"><div class="rc-c07-price"><small>PHÍ NÂNG CẤP</small><b>'+hsEsc(quote)+'</b></div><div class="rc-c07-actions">'+action+'</div></footer><details class="rc-c07-resources"><summary>Nguyên liệu đang có</summary>'+nlhMaterialsBar()+'</details><small class="rc-c07-note">Không gán ảnh hoặc chỉ số Mệnh Cách Mobile khi nguồn không có hồ sơ.</small></section>';
}
function nlhC07Audit(id){
 const opts=nlhSourceOptions(id),s=opts.length?(opts.find(x=>x.name===nlhC07Preview.get(id))||opts.find(x=>x.name===nlhSourceProgress(id).destiny)||opts[0]):null;
 const m=nlhSourceProgress(id),rank=s?nlhSourceRank(id,s.name):0,quote=s?nlhSourceQuote(id,'destiny',s.name):null;
 return {id,sourceId:nlhSourceRecord(id)?.id||null,options:structuredClone(opts),selected:s?.name||null,
  rank,equipped:m.destiny||null,quote:quote?structuredClone(quote):null,stage:nlhStage(),campaignGate:SYS.destiny.unlock.campaignClears,
  commander:game.nlContentC?.mobileCommanderLevel||10,gate:quote?.gate||400,open:nlhIsOpen('destiny'),
  owned:nlhOwned(id),battle:!!battle,payable:!!quote&&nlhCanPay(quote.currency,quote.materials),save:game.version};
}
function nlhC07Coverage(){
 const mobile=Object.keys(NL_CONTENT_C.mobileHeroSource?.runtimeAliases||{}),extra=['xun'].filter(id=>Object.hasOwn(HEROES,id)&&!mobile.includes(id)),ids=[...new Set([...mobile,...extra])];
 const all=ids.map(id=>({id,options:nlhSourceOptions(id)})),source=all.filter(x=>x.options.length);
 const invalid=source.filter(x=>x.options.some(o=>!o.name||!Array.isArray(o.effects)||!o.effects.length||o.effects.some(e=>typeof e.label!=='string'||!Array.isArray(e.series)||e.series.length<10)));
 return {total:ids.length,unique:new Set(ids).size,source:source.length,fallback:ids.length-source.length,optionProfiles:source.reduce((n,x)=>n+x.options.length,0),invalid:invalid.map(x=>x.id)};
}
function nlhSourcePanel(id,system){
 if(system==='destiny')return nlhC07Panel(id);
 if(system==='weapon')return nlhC05SourceWeapon(id);
 const weapon=system==='weapon',w=weapon?nlhSourceWeapon(id):null,opts=weapon?(w?[w]:[]):nlhSourceOptions(id);
 if(!opts.length)return null;
 const m=nlhSourceProgress(id),title=weapon?'Vũ khí đặc biệt':'Mệnh Cách';
 return '<div class="nlh-section-head"><span>'+title+' · '+hsEsc(nlhHero(id).name)+'</span></div>'+opts.map(o=>{
  const lv=weapon?m.weapon:nlhSourceRank(id,o.name),q=nlhSourceQuote(id,system,o.name),active=weapon||m.destiny===o.name;
  const stats=weapon?o.stats.map(x=>({label:x.name,value:lv?x.series[x.ranks.indexOf(lv)]:0,next:q?x.series[x.ranks.indexOf(q.level)]:null})):o.effects.map(x=>({label:x.label,value:lv?x.series[lv-1]:0,next:q?x.series[q.level-1]:null}));
  return '<div class="nlh-feature-panel"><b>'+hsEsc(o.name)+' · '+lv+'/10'+(active?' · Đang dùng':'')+'</b><div class="nlh-stat-compare">'+stats.map(x=>'<div><span>'+hsEsc(x.label)+'</span><b>'+hsEsc(x.value)+'</b><strong>'+(x.next!=null?'→ '+hsEsc(x.next):'—')+'</strong></div>').join('')+'</div>'+
  (weapon&&o.slots?.length?'<details class="nlh-material-drawer"><summary>Hiệu ứng theo bậc</summary>'+(o.slots||[]).map(x=>'<p><b>'+hsEsc(x.name)+'</b> · '+(x.tiers||[]).map(t=>hsEsc(t.desc)).join(' / ')+'</p>').join('')+'</details>':'')+
  (q?'<button class="nlh-button" data-nlh-action="sourceUpgrade" data-nlh-kind="'+system+'" data-nlh-name="'+hsEsc(o.name)+'" '+(battle||!nlhIsOpen(weapon?'specialWeapon':'destiny')||q.gate>(game.nlContentC?.mobileCommanderLevel||10)||!nlhCanPay(q.currency,q.materials)?'disabled':'')+'>Nâng cấp · '+hsEsc(nlhCostText(q.currency,q.materials))+'</button>':'')+
  (!weapon&&lv&&!active?'<button class="nlh-button" data-nlh-action="sourceEquip" data-nlh-name="'+hsEsc(o.name)+'">Trang bị</button>':'')+'</div>';
 }).join('')+'<p class="nlh-source-note">Bảng chỉ số theo cấp lấy nguyên nguồn. Chi phí và mở khóa đặc vũ mô phỏng; hiệu ứng mô tả riêng chưa nối đầy đủ. Mệnh Cách mở ở cấp Chỉ huy đại diện 400.</p>';
}
function nlhCombatGrowth(id){
 const h=nlhsHero(id),bonus={attackPct:0,tacticAttackPct:0,magicAttackPct:0,defensePct:0,hpPct:0,speedFlat:0};
 const sourceRank=typeof nlMobileHeroApi!=='undefined'&&nlMobileHeroApi?.quality(id),orange=sourceRank?0:Number(h.awakening.orange),gold=sourceRank?0:Number(h.awakening.gold);
 const weaponLevel=nlhSourceWeapon(id)?0:h.weaponLevel;
 bonus.attackPct+=h.commanderLevel*.012+weaponLevel*.025+orange*.06+gold*.08;
 bonus.tacticAttackPct+=weaponLevel*.025;bonus.magicAttackPct+=weaponLevel*.025+gold*.08;
 const inheritanceLevel=nlhSourceSeal(id)?0:h.inheritanceLevel;
 bonus.defensePct+=h.commanderLevel*.012+inheritanceLevel*.015+gold*.08;
 bonus.hpPct+=inheritanceLevel*.035+orange*.05;
 bonus.speedFlat+=h.commanderLevel;
 if(h.destinyId&&!nlhSourceProgress(id).destiny){
   if(h.destinyId==='war')bonus.attackPct+=h.destinyLevel*.028;
   else if(h.destinyId==='guard'){bonus.hpPct+=h.destinyLevel*.04;bonus.defensePct+=h.destinyLevel*.015;}
   else if(h.destinyId==='tactic'){bonus.magicAttackPct+=h.destinyLevel*.03;bonus.speedFlat+=h.destinyLevel*2;}
 }
 bonus.attackPct+=h.ancientLevel*.02;bonus.defensePct+=h.ancientLevel*.02;bonus.hpPct+=h.ancientLevel*.025;
 const illusion=ILLUSIONS[h.illusionMode];if(illusion)for(const k of Object.keys(bonus))bonus[k]+=illusion[k]||0;
 return bonus;
}
if(typeof nlMobileHeroBuildModifiers!=='undefined'||typeof nlMobileHeroApi!=='undefined')nlMobileHeroBuildModifiers=nlhSourceModifiers;
const nlhPriorUnit=p2Unit;p2Unit=function(id,team,slot,stage){
 const unit=nlhPriorUnit.apply(this,arguments);if(team!=='p'||!unit||!nlhOwned(id)||battle?.mode==='cltq')return unit;
 const source=nlhSourceModifiers(id);
 for(const k of ['atk','catk','matk','def','tdef','mdef'])if(Number.isFinite(unit[k]))unit[k]=Math.max(1,(unit[k]+(source.flat[k]||0))*(1+(source.pct[k]||0)));
 if(source.hpFlat||source.hpPct){const hpBefore=unit.maxHp,ratio=unit.hp/Math.max(1,hpBefore);unit.maxHp=Math.max(1,Math.round((hpBefore+source.hpFlat)*(1+source.hpPct)));unit.hp=Math.max(0,Math.min(unit.maxHp,Math.round(unit.maxHp*ratio)));}
 unit.dodge=Math.max(0,Math.min(.95,(unit.dodge||0)+source.dodge));unit.nlMobileHeroBuild=source;
 const b=nlhCombatGrowth(id),factor=(key,amount)=>{if(Number.isFinite(unit[key])&&amount)unit[key]=Math.max(1,Math.round(unit[key]*(1+amount)));};
 factor('atk',b.attackPct);factor('catk',b.attackPct+b.tacticAttackPct);factor('matk',b.attackPct+b.magicAttackPct);
 factor('def',b.defensePct);factor('tdef',b.defensePct);factor('mdef',b.defensePct);factor('maxHp',b.hpPct);factor('hp',b.hpPct);
 if(Number.isFinite(unit.speed))unit.speed+=b.speedFlat;
 unit.nlhDevelopment={...b,commanderLevel:nlhsHero(id).commanderLevel,weaponLevel:nlhsHero(id).weaponLevel,inheritanceLevel:nlhsHero(id).inheritanceLevel,destinyId:nlhsHero(id).destinyId,destinyLevel:nlhsHero(id).destinyLevel,awakening:structuredClone(nlhsHero(id).awakening),ancientLevel:nlhsHero(id).ancientLevel,illusionMode:nlhsHero(id).illusionMode};
 return unit;
};
function nlhGrantStageMaterials(stage,mobile=false){
 if(!battle||battle.replay||!battle.won||battle.mode!=='campaign')return false;
 if(mobile){if(battle.nlContentC?.kind!=='npc'||battle.nlContentC.repeat||nlhStage()<stage)return false;}
 else if(!game.cleared?.includes(stage))return false;
 const key='hero-system:first-clear:'+stage,state=nlhsState();if(state.firstClearClaims[stage]||state.receipts.some(x=>x.id===key))return false;
 state.firstClearClaims[stage]=true;
 const reward=NL_HS.firstClearMaterialRewards[String(stage)]||{};for(const [id,n] of Object.entries(reward))state.materials[id]=(state.materials[id]||0)+n;
 state.receipts.push({id:key,system:'rewards',stage,materials:reward,at:Date.now(),classification:'SIMULATED'});state.receipts=state.receipts.slice(-500);save();
 if(Object.keys(reward).length){const result=document.querySelector('#battle-result .reward');if(result)result.insertAdjacentHTML('beforeend','<span>Vật liệu tướng · '+hsEsc(Object.entries(reward).map(([id,n])=>(NL_HS.materialCatalog[id]?.name||id)+' ×'+n).join(' · '))+' (SIMULATED)</span>');}
 return true;
}
// The E04 settlement modal is a temporary portal, not a second battle owner.
// Restore the native result node when leaving/restarting a battle.
let e04ResultPortal=null;
// Preserve native settlement immediately. Only the live presentation is held
// until the actual final action and its death poses have been painted.
let nlhFinale=null,nlhNaturalBattleFrame=false;
const nlhPriorBattleFrame=drawBattle;
drawBattle=function(now){
 const prior=nlhNaturalBattleFrame;nlhNaturalBattleFrame=true;
 try{return nlhPriorBattleFrame.apply(this,arguments);}finally{nlhNaturalBattleFrame=prior;}
};
window.__NL_BATTLE_FINAL_PRESENTING__=()=>!!nlhFinale&&nlhFinale.owner===battle;
window.__NL_DEFER_RESULT_AUDIO__=(owner,callback)=>{
 if(nlhFinale?.owner!==owner)return false;
 nlhFinale.audio.push(callback);return true;
};
function nlhClearFinale(f){
 if(!f)return;
 cancelAnimationFrame(f.raf||0);f.banner?.remove();
 for(const n of f.hiddenNodes)n.removeAttribute('data-nlh-finale-hidden');
 if(nlhFinale===f)nlhFinale=null;
}
function nlhHoldResult(f){
 const n=document.querySelector('#battle-mount #battle-result');
 if(n&&!n.hasAttribute('data-nlh-finale-hidden')){
  n.dataset.nlhFinaleHidden='true';f.hiddenNodes.add(n);
 }
}
function nlhRunFinale(f){
 if(nlhFinale!==f||battle!==f.owner||battle.replay){nlhClearFinale(f);return;}
 const end=now=>{
  if(nlhFinale!==f||battle!==f.owner||battle.replay){nlhClearFinale(f);return;}
  nlhHoldResult(f);
  // Draw only; never perform an action, settle a second time or change HP.
  drawScene(now);
  const duration=f.action?Math.max(1000,window.__NL_R51_FINAL_DURATION__?.()||0):0;
  f.duration=Math.max(f.duration,duration);
  const elapsed=now-f.start;
  if(elapsed>=f.duration+550&&!f.banner){
   const host=document.querySelector('#battle-mount .battle-canvas-wrap');
   if(host){const banner=document.createElement('div');banner.className='nlh-battle-finale';
    banner.dataset.result=f.owner.won?'win':'lose';banner.setAttribute('role','status');
    const label=document.createElement('strong');label.textContent=f.owner.won?'CHIẾN THẮNG':'THẤT BẠI';
    banner.append(label);host.append(banner);f.banner=banner;f.bannerAt=now;}
   for(const callback of f.audio.splice(0))callback();
  }
  if(elapsed>=f.duration+1350&&(!f.bannerAt||now-f.bannerAt>=650)){
   for(const callback of f.audio.splice(0))callback();
   nlhClearFinale(f);nlhSyncBattleResult();return;
  }
  f.raf=requestAnimationFrame(end);
 };
 f.raf=requestAnimationFrame(end);
}
function nlhReleaseBattleResult(){
 const portal=e04ResultPortal;if(!portal)return;
 e04ResultPortal=null;
 const {node,anchor,mount,wasInert}=portal;
 if(mount&&!wasInert)mount.removeAttribute('inert');
 node.removeAttribute('data-e04-settled');node.style.removeProperty('display');node.querySelector('.bux-result-summary')?.remove();
 if(anchor?.isConnected){anchor.replaceWith(node);}
 else if(node.parentElement===document.body)node.remove();
}
// E04 result: split only the original native reward summary, never recompute
// or pay it. Extra native material/merit/loot lines remain untouched.
function nlhDressSettledRewards(node){
 if(!window.matchMedia('(min-width:1000px)').matches)return;
 const box=node.querySelector('.result-box>.reward'),summary=box?.querySelector(':scope>span');
 if(!summary||summary.dataset.e04RewardSource!=null)return;
 const source=summary.textContent||'',parts=source.split(' · ');
 if(!source.trim())return;
 summary.dataset.e04RewardSource=source;
 summary.classList.add('e04-reward-summary');
 summary.replaceChildren();
 for(const part of parts){
  const tile=document.createElement('span');tile.className='e04-reward-tile';tile.dataset.e04RewardText=part;
  const match=part.match(/^(.*?)(\s+)([+−-]?[\d.,]+)$/u);
  if(match){const label=document.createElement('small');label.textContent=match[1];const value=document.createElement('b');value.textContent=match[3];tile.append(label,document.createTextNode(match[2]),value);}
  else tile.textContent=part;
  summary.append(tile);
 }
}
function nlhSyncBattleResult(){
 if(nlhFinale){
  if(nlhFinale.owner!==battle||battle?.replay)nlhClearFinale(nlhFinale);
  else{nlhHoldResult(nlhFinale);return;}
 }
 if(e04ResultPortal&&(!battle||battle.replay||!battle.finished||e04ResultPortal.battle!==battle))nlhReleaseBattleResult();
 if(!battle||battle.replay||!battle.finished||e04ResultPortal)return;
 const mount=document.getElementById('battle-mount');
 const node=mount?.querySelector('#battle-result')||document.getElementById('battle-result');
 if(!node?.querySelector('.result-box'))return;
 const anchor=document.createComment('e04-native-battle-result');
 node.before(anchor);
 e04ResultPortal={node,anchor,battle,mount,wasInert:!!mount?.hasAttribute('inert')};
 document.body.append(node);
 node.style.removeProperty('display');node.dataset.e04Settled='true';
 nlhDressSettledRewards(node);
 const box=node.querySelector('.result-box');
 if(box&&!box.querySelector('.bux-result-summary')){
  const summary=document.createElement('section');summary.className='bux-result-summary';
  const units=document.createElement('span');units.textContent='Quân ta '+(battle.p||[]).filter(u=>u.hp>0).length+'/'+(battle.p||[]).length+' tướng còn chiến đấu · Quân địch '+(battle.e||[]).filter(u=>u.hp>0).length+'/'+(battle.e||[]).length;
  summary.append(units);
  if(battle.mode!=='cltq'){const detail=document.createElement('button');detail.type='button';detail.className='bt-ce-result-button';detail.textContent='Phân tích trận đánh';detail.addEventListener('click',btHistoryDialog);summary.append(detail);}
  box.prepend(summary);
 }
 // A settled native result owns interaction; no live battlefield click may intercept it.
 if(mount&&!mount.contains(node))mount.setAttribute('inert','');
}
const hsPriorFinish=finishBattle;finishBattle=function(){
 const b=battle,stage=b?.stage,live=!!b&&!b.finished&&!b.replay&&b.mode==='campaign';
 const first=live&&!b.nlContentC&&!b.nlAdvancedObjective&&!game.cleared?.includes(stage);
 const mobile=live&&b.nlContentC?.kind==='npc'&&!b.nlContentC.repeat;
 const before=mobile?nlhStage():0;
 // Explicit skip and direct QA settlement retain the original immediate path.
 const hold=!!b&&!b.finished&&!b.replay&&b.mode!=='cltq'&&nlhNaturalBattleFrame;
 let finale=null;
 if(hold){
  const cur=b.current,now=performance.now(),fresh=!!cur&&Number.isFinite(cur.time)&&now-cur.time<1000;
  finale={owner:b,start:fresh?cur.time:now,action:fresh,duration:fresh?1000:0,audio:[],hiddenNodes:new Set(),raf:0,banner:null};
  nlhFinale=finale;nlhHoldResult(finale);
 }
 let result;
 try{result=hsPriorFinish.apply(this,arguments);}
 catch(error){if(finale)nlhClearFinale(finale);throw error;}
 if(finale){if(battle===b&&b.finished)nlhRunFinale(finale);else nlhClearFinale(finale);}
 nlhSyncBattleResult();
 if(battle===b&&b?.finished&&b.won){
  if(first)nlhGrantStageMaterials(stage);
  // Do not backfill rewards during migration/load or pay both paths.
  if(mobile&&nlhStage()>before)for(let n=before+1;n<=nlhStage();n++)nlhGrantStageMaterials(n,true);
 }
 return result;
};
document.addEventListener('click',event=>{
 if(!event.target.closest?.('[data-replay-last]'))return;
 // Replay is a separate, read-only pass through the native battle report.
 // Keep the previous settled reward panel from covering the replay canvas.
 setTimeout(nlhSyncBattleResult,0);
},true);
function nlhHeaderTitle(system){return SYS[system]?.label||'Võ Tướng';}
function nlhMaterialsBar(){
 const s=nlhsState(),source=game.nlContentC?.mobileHeroMaterials||{};
 const rows=Object.entries(NL_HS.materialCatalog).map(([id,m])=>'<span class="nlh-material" data-material-wallet="development">'+hsEsc(m.name)+'<b>×'+nlhFmt(s.materials[id]||0)+'</b></span>');
 for(const [name,qty] of Object.entries(source))if(Number.isSafeInteger(qty)&&qty>0)rows.push('<span class="nlh-material" data-material-wallet="awakening">'+hsEsc(name)+'<b>×'+nlhFmt(qty)+'</b></span>');
 return '<div class="nlh-materials" data-hero-v2-materials="unified-view">'+rows.join('')+'</div>';
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('[data-nlh-roster-query]')){e.preventDefault();e.target.closest('.nlh-roster')?.querySelector('[data-nlh-action="rosterFilter"]')?.click();}});
function nlhProfile(heroId,system='hero',stats=null){
 const h=nlhHero(heroId),d=stats||nlhHeroStats(heroId),art=nlhArt(heroId),dev=nlhsHero(heroId);
 // B03-R4: prefer the original wide splash (or face portrait) in the main
 // hero viewer only. Honor every explicitly saved V5 art mode, and keep
 // Training / Awakening native defaults and Save v5 completely unchanged.
 const selectedArt=game.heroDevelopment?.artModes?.[heroId];
 const focusDefault=system==='hero'&&document.getElementById('app')?.dataset.e04Ui==='royal-crimson';
 const mode=art[selectedArt]?selectedArt:focusDefault
  ?(art.character?'character':art.portrait?'portrait':'splash')
  :(art.character?'character':art.portrait?'portrait':'splash');
 const artSrc=art[mode]||art.character||art.portrait||art.splash;
 const img=artSrc?'<img class="nlh-character nlh-character-'+mode+'" src="'+artSrc+'" alt="'+(mode==='portrait'?'Chân dung':mode==='splash'?'Splash art':'Tranh toàn thân')+' '+hsEsc(h.name)+'">':'<div class="nlh-character-fallback">'+hsEsc(String(h.name||'?').slice(0,1))+'</div>';
 const modeNames={portrait:'Chân dung',splash:'Tranh nền',character:'Toàn thân'};
 const artTabs=['portrait','splash','character'].filter(key=>art[key]).map(key=>'<button class="nlh-art-tab '+(mode===key?'selected':'')+'" data-nlh-action="artMode" data-nlh-mode="'+key+'" aria-label="Xem '+modeNames[key]+' '+hsEsc(h.name)+'">'+modeNames[key]+'</button>').join('');
 const bg=art.splash?'style="--nlh-splash:url(\''+art.splash+'\')"':'';
 const quality=(typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.quality(heroId)?.growth?.qn:null)||(dev.ancientLevel?'Thượng Cổ '+dev.ancientLevel:dev.awakening.gold?'Vàng':dev.awakening.orange?'Cam':h.rarity||h.grade||'Tướng');
 return '<div class="nlh-profile e04-hero-profile" data-hero-id="'+hsEsc(heroId)+'" '+bg+'><div class="nlh-hero-art">'+img+'<div class="nlh-art-tabs" role="group" aria-label="Chọn tranh nhân vật">'+artTabs+'</div><span class="nlh-grade-badge">'+hsEsc(quality)+'</span><div class="nlh-art-identity"><span class="nlh-kicker">'+hsEsc(h.faction||game.nation||'Tam Quốc')+' · '+hsEsc(h.role||h.type||'Võ tướng')+'</span><h2>'+hsEsc(h.name)+'</h2><span class="nlh-rank-ribbon">Cấp '+d.level+' · Lực chiến '+nlhFmt(d.power)+'</span></div></div></div>';
}

// Exact catalogue identity first; same-family art is explicitly labelled.
function nlhFastGear(name,category){
 const pack=window.__NL_PREMIUM_ICONS__||{},all=[];
 for(const kind of ['heroGear','equipment'])for(const [key,m] of Object.entries(pack.gearMeta?.[kind]||{})){
  const src=pack[kind]?.[key];if(src)all.push({...m,src});
 }
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
 const exact=all.filter(x=>norm(x.name)===norm(name));
 if(exact.length===1)return {...exact[0],binding:'exact'};
 if(category==='equipment')return null;
 const n=norm(name),families=[
  [/kiem|nhan/,'Ỷ Thiên Kiếm'],[/thuong|mau|kich|qua$/,'Long Đảm Thương'],
  [/dao/,'Yển Đao'],[/cung|no$/,'Lạc Nhật Cung'],[/phien|quat/,'Quạt Lông'],
  [/chuy|bong|con$/,'Lưu Tinh Chùy'],[/phu|viet$/,'Quỷ Vương Phủ'],
  [/gian|thu|sach|kinh|quyen|dien|luc$/,'Binh Võ Kinh'],[/an$|ti$|lenh/,'Trấn Thiên Ấn']
 ];
 const family=families.find(([re])=>re.test(n));
 const representative=family&&all.find(x=>x.name===family[1]);
 return representative?{...representative,binding:'family'}:null;
}
function nlhFastArt(system,id,name){
 const pack=window.__NL_PREMIUM_ICONS__||{},scenes=window.__NL_PREMIUM_SCENES__||{};
 const img=(src,alt,binding,grade='')=>src?'<img class="nlh-stage-relic nlh-fast-relic" data-art-binding="'+hsEsc(binding)+'" src="'+src+'" alt="'+hsEsc(alt)+'">'+(binding==='family'?'<small class="nlh-art-caption">Ảnh đại diện cùng loại</small>':binding==='generated'?'<small class="nlh-art-caption">Ảnh minh họa dự án</small>':grade?'<small class="nlh-art-caption">'+hsEsc(grade)+'</small>':''):'';
 const missing='<div class="nlh-art-unavailable"><span class="e04-relic-placeholder" aria-hidden="true">'+nlhGlyph(system)+'</span><small>Chưa có ảnh riêng</small></div>';
 if(system==='specialWeapon'){
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
  const longDan=id==='zhao'&&norm(name)==='long dam thuong'?window.__RC_UI_ASSETS__?.weapon_long_dan:null;
  const record=nlhSourceRecord(id),w=nlhSourceWeapon(id),meta=pack.personalWeaponMeta?.[record?.id];
  const native=meta&&meta.name===w?.name&&meta.icon===w?.image?pack.personalWeapon?.[record.id]:null;
  const representative=nlhFastGear(name,'weapon');
  const art=longDan?{src:longDan,name,binding:'generated'}:native?{src:native,name,binding:'exact'}:representative?{...representative,binding:'family'}:(window.__NL_ITEM_ART__?.weapon(name)?{src:window.__NL_ITEM_ART__.weapon(name),name,binding:'family'}:null);
  return {background:scenes.battle,picture:art?img(art.src,art.name,art.binding):missing};
 }
 if(system==='inheritance')return {background:scenes.towerBackground||scenes.battle,picture:img(pack.seal?.[name],name,'exact')||img(window.__NL_ITEM_ART__?.seal(),name,'family')||missing};
 if(system==='destiny'){
  const opts=nlhSourceOptions(id),active=nlhSourceProgress(id).destiny,preview=nlhC07Preview.get(id);
  const legacy=[{name:'Chiến',category:'attack'},{name:'Thủ',category:'defense'},{name:'Mưu',category:'tactic'}];
  const nodes=(opts.length?opts:legacy).map((o,index)=>{
   const cat=o.category||'tactic',key=cat==='attack'?'Hổ Khiếu Sư Hống':cat==='defense'?'Công Thủ Kiêm Bị':'Di Tinh Hoán Nhật';
   const src=pack.seal?.[key]||window.__NL_ITEM_ART__?.seal(),binding=pack.seal?.[key]?'category':'family';
   return '<button type="button" data-nlh-action="c07Focus" data-nlh-name="'+hsEsc(o.name)+'" class="nlh-destiny-node '+(active===o.name?'active':'')+' '+(preview===o.name?'preview':'')+'" data-destiny-category="'+hsEsc(cat)+'"><span class="nlh-destiny-index">'+String(index+1).padStart(2,'0')+'</span>'+(src?'<img data-art-binding="'+binding+'" src="'+src+'" alt="">':'<span class="e04-destiny-placeholder" aria-hidden="true">✧</span>')+'<small class="rc-c07-artlabel">'+(src?(binding==='category'?'Biểu trưng theo loại':'Ảnh đại diện cùng loại'):'Chưa có ảnh')+'</small><b>'+hsEsc(o.name)+'</b><small>'+nlhSourceRank(id,o.name)+'/10</small></button>';
  }).join('');
  return {background:scenes.towerBackground||scenes.battle,picture:'<div class="nlh-destiny-orbit">'+nodes+'</div>'};
 }
 if(system==='equipment'){
  const gear=game.gear?.[id]||{},slots=Object.entries(SLOT_NAME||{}).map(([slot,label])=>({slot,key:slot==='banner'?'artifact':slot,label:slot==='banner'?'Bảo vật':label}));
  return {background:scenes.towerBackground||scenes.city,picture:'<div class="nlh-equipment-dressing"><div class="nlh-dressing-hero">'+((nlhArt(id).character||nlhArt(id).portrait)?'<img src="'+(nlhArt(id).character||nlhArt(id).portrait)+'" alt="'+hsEsc(nlhHero(id).name)+'">':'')+'</div><div class="nlh-gear-art-grid">'+slots.map(({slot,key,label})=>{
   const uid=gear[key]??(key==='artifact'?gear.banner:null);
   const item=game.items?.find(x=>uid!=null&&String(x.uid)===String(uid)),base=item&&EQUIPMENT[item.base],art=base&&window.__NL_ITEM_ART__?.equipmentBinding(base,item.base);
   return '<div class="nlh-gear-art-slot" data-d01-slot="'+hsEsc(key)+'" data-d01-native-slot="'+hsEsc(slot)+'" data-d01-uid="'+hsEsc(item?.uid||'')+'" data-d01-model-id="'+hsEsc(item?.base||'')+'" data-d01-art-provenance="'+hsEsc(art?.binding||'missing')+'"'+(window.__NL_D08_GEAR_ATTRS__?.(item)||'')+' tabindex="0" role="button" aria-label="'+hsEsc(label)+'">'+(art?.src?'<img src="'+art.src+'" alt="'+hsEsc(base.name)+'" data-art-item-id="'+hsEsc(item.base)+'" data-art-binding="'+hsEsc(art.binding)+'" title="'+hsEsc(['generated-category','representative'].includes(art.binding)?'Ảnh đại diện cùng nhóm':base.name)+'">':'<span class="e04-slot-symbol" aria-hidden="true">'+nlhGlyph('equipment')+'</span>')+'<b>'+hsEsc(label)+'</b><small>'+hsEsc(base?.name||'Trống')+'</small></div>';
  }).join('')+'</div></div>'};
 }
 return null;
}
function nlhPremiumStage(system,id,stats=null){
 if(system==='hero'||system==='training'||system==='awakening')return nlhProfile(id,system,stats);
 const h=nlhHero(id),a=nlhArt(id),troop=nlhCurrentTroop(id);
 const previewTroop=system==='troops'&&typeof window.__NL_HERO_TROOP_PREVIEW__==='function'?window.__NL_HERO_TROOP_PREVIEW__(id):null;
 const names={troops:previewTroop?.name||troop.name,commander:'Chỉ huy cá nhân',specialWeapon:nlhSourceWeapon(id)?.name||'Bảo binh bản mệnh',inheritance:nlhSourceSeal(id)?.name||'Dấu ấn truyền thừa',destiny:nlhSourceProgress(id).destiny||'Thiên mệnh',equipment:'Bộ trang bị',formation:'Trận đồ',rewards:'Chiến công',recruit:'Tửu quán'};
 const subtitles={troops:'Đội hình và chủng quân',commander:'Chỉ huy',specialWeapon:'Vũ khí đặc biệt',inheritance:'Ấn Kế Thừa',destiny:'Mệnh Cách',equipment:'Trang bị võ tướng',formation:'Bày trận',rewards:'Thưởng phát triển',recruit:'Chiêu mộ võ tướng'};
 const name=names[system]||SYS[system]?.label||h.name;
 const level=system==='specialWeapon'&&nlhSourceWeapon(id)?nlhSourceProgress(id).weapon:system==='destiny'&&nlhSourceProgress(id).destiny?nlhSourceRank(id,nlhSourceProgress(id).destiny):nlhLevel(system,id);
 const fast=nlhFastArt(system,id,name);
 // C03 is a troop-only parade. Never use the hero splash behind the squad.
 const stageBackground=system==='troops'?(window.__NL_PREMIUM_SCENES__?.battle||''):system==='recruit'?(window.__NL_PREMIUM_SCENES__?.city||a.splash||''):(fast?.background||(!fast&&a.splash)||'');
 const background=stageBackground?' style="--nlh-stage-bg:url(\''+stageBackground+'\')"':'';
 const isArmy=system==='troops'||system==='commander';
 const unit=isArmy?p2Unit(id,'p',0,Math.max(1,Math.min(28,nlhStage()+1))):null;
 const image=a.character||a.portrait||a.splash;
 const icons=window.__NL_PREMIUM_ICONS__||{},sealIcon=system==='inheritance'?icons.seal?.[name]:null;
 const formation=system==='formation'?'<div class="nlh-preview-formation">'+game.slots.map((heroId,i)=>{const p=heroId&&window.__NL_HERO_PORTRAIT__(heroId);return '<div class="nlh-preview-slot '+(heroId?'filled':'')+'">'+(p?'<img src="'+p+'" alt="'+hsEsc(nlhHero(heroId).name)+'">':heroId?hsEsc(nlhHero(heroId).name):'')+'</div>';}).join('')+'</div>':'';
 const picture=system==='recruit'?'':fast?.picture||formation||(sealIcon?'<img class="nlh-stage-relic" src="'+sealIcon+'" alt="'+hsEsc(name)+'">':isArmy?'<canvas class="nlh-stage-troop" width="480" height="370" data-premium-troop="'+hsEsc(previewTroop?.role||unit?.troop||h.type||'infantry')+'" data-c03-preview-id="'+hsEsc(previewTroop?.id||'')+'" data-premium-branch="'+hsEsc(unit?.branch||'')+'" role="img" aria-label="Đội quân của '+hsEsc(h.name)+'"></canvas>':image?'<img class="nlh-stage-character" src="'+image+'" alt="'+hsEsc(h.name)+'">':'');
 const detail=system==='formation'?game.slots.filter(Boolean).length+'/5 võ tướng':system==='troops'?'Bậc '+(previewTroop?.tier??troop.tier):system==='recruit'?game.roster.length+' võ tướng':system==='equipment'?Object.values(game.gear?.[id]||{}).filter(Boolean).length+'/7 vị trí':'Cấp '+level;
 return '<div class="nlh-showcase e04-stage-'+hsEsc(system)+'" data-premium-stage="'+system+'"'+background+'><div class="nlh-stage-glow"></div>'+picture+(system==='troops'?'<p class="rc-b03-preview-unavailable" role="status">Chưa có ảnh đội hình cho hồ sơ này.<br>Chọn một binh chủng có ảnh để xem trước.</p>':'')+'<div class="nlh-stage-heading"><small>'+hsEsc(subtitles[system]||SYS[system]?.label||'Phát triển')+'</small><h2>'+hsEsc(name)+'</h2><span>'+hsEsc(system==='recruit'?'Chiêu hiền nạp sĩ':h.name)+' · '+hsEsc(detail)+(system==='troops'&&previewTroop&&!previewTroop.active?' · Xem trước':'')+'</span></div><span class="nlh-stage-mark">'+nlhGlyph(system)+'</span></div>';
}
// === HERO UX R1 ===
const NLH_UX_GROUPS=Object.freeze([
 {id:'recruit',label:'Chiêu mộ',systems:['recruit']},
 {id:'training',label:'Huấn luyện',systems:['training','hero','rewards']},
 {id:'development',label:'Giác ngộ',systems:['awakening']},
 {id:'troops',label:'Quân sự',systems:['troops','commander']},
 {id:'equipment',label:'Trang bị',systems:['equipment','specialWeapon']},
 {id:'inheritance',label:'Truyền thừa',systems:['inheritance','destiny']}
]);
function nlhUXGroup(system){return NLH_UX_GROUPS.find(g=>g.systems.includes(system))||NLH_UX_GROUPS[0];}
function nlhUXLeafLabel(id){return ({hero:'Tổng quan',training:'Lên cấp',rewards:'Thưởng tướng',equipment:'Trang bị đang mặc',specialWeapon:'Vũ khí đặc biệt',troops:'Chọn binh chủng',commander:'Thống Soái',awakening:'Giác ngộ',inheritance:'Ấn Kế Thừa',destiny:'Mệnh Cách'})[id]||SYS[id]?.label||id;}
function nlhUXStatus(id,heroId){
 if(id==='awakening'&&typeof nlMobileHeroApi!=='undefined'&&nlMobileHeroApi?.quality(heroId)){
  const q=nlMobileHeroApi.next(heroId);if(!q)return 'Tối đa';const have=Number(game.nlContentC?.mobileCommanderLevel)||0;return have<q.gate?'Chỉ huy '+have+'/'+q.gate:'Xem nguyên liệu';
 }
 if(['specialWeapon','inheritance','destiny'].includes(id)){
  if(!nlhIsOpen(id))return 'Mở sau '+(SYS[id]?.unlock?.campaignClears||0)+' ải';
  if(id==='destiny'&&nlhSourceOptions(heroId).length&&(Number(game.nlContentC?.mobileCommanderLevel)||0)<400)return 'Chỉ huy 400';
  return 'Đã mở';
 }
 return id==='troops'||id==='commander'?'Xem điều kiện':'';
}
function nlhSystemMenu(system,heroId){
 if(system==='recruit')return '<aside class="nlh-toolbar nlh-ux-tavern"><button class="nlh-system-button" data-nlh-action="system" data-nlh-target="hero">'+nlhGlyph('hero')+' Võ Tướng</button></aside>';
 const current=nlhUXGroup(system);
 return '<aside class="nlh-toolbar nlh-ux-groups" data-hero-ux-group="'+current.id+'" aria-label="Sáu nhóm quản lý võ tướng">'+NLH_UX_GROUPS.map(g=>'<button type="button" class="nlh-system-button nlh-ux-group '+(g.id===current.id?'selected':'')+'" data-nlh-action="system" data-nlh-target="'+g.systems[0]+'" data-hero-ux-group-button="'+g.id+'" aria-pressed="'+(g.id===current.id)+'"><span class="nlh-system-no">'+nlhGlyph(g.systems[0])+'</span><span>'+hsEsc(g.label)+'</span></button>').join('')+nlhUXSubnav(system,heroId)+'</aside>';
}
function nlhUXSubnav(system,id){
 if(system==='recruit'||system==='formation')return '';
 const g=nlhUXGroup(system);
 return '<nav class="nlh-ux-subnav" aria-label="'+hsEsc(g.label)+'">'+
 g.systems.map(k=>'<button type="button" class="nlh-system-button nlh-ux-leaf '+(system===k?'selected':'')+'" data-nlh-action="system" data-nlh-target="'+k+'" title="'+hsEsc(nlhUXLeafLabel(k)+(nlhUXStatus(k,id)?' · '+nlhUXStatus(k,id):''))+'" aria-pressed="'+(system===k)+'"><span>'+hsEsc(nlhUXLeafLabel(k))+'</span><small>'+hsEsc(nlhUXStatus(k,id))+'</small></button>').join('')+
 (g.id==='training'?'<button type="button" class="nlh-ux-route" data-nlh-action="growthRoute" title="Dưỡng tướng / Chuyển sinh">Dưỡng tướng</button>':'')+'</nav>';
}
// === END HERO UX R1 NAVIGATION ===
const NLH_ROSTER_PAGE_SIZE=8;
let nlhRosterPage=0,nlhRosterQuery='',nlhRosterAnchor='';
function nlhOverviewDesktop(){return nlhsState().selectedSystem==='hero'&&matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches;}
function nlhRosterList(){const all=(game.roster||[]).filter(id=>!!game.hero?.[id]),norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');const q=nlhOverviewDesktop()?norm(nlhRosterQuery.trim()):'';return q?all.filter(id=>norm(nlhHero(id).name).includes(q)||norm(id).includes(q)):all;}
function nlhRosterPortrait(id){
 const src=window.__NL_HERO_PORTRAIT__(id);
 if(src)return '<img data-nlh-roster-portrait="'+hsEsc(id)+'" src="'+src+'" alt="">';
 // Do not silently expose legacy portrait atlases when heroine art is absent.
 return '<span class="nlh-portrait-fallback">'+hsEsc(String(nlhHero(id).name||'?').slice(0,1))+'</span>';
}
function nlhRoster(heroId){
 const list=nlhRosterList(),pages=Math.max(1,Math.ceil(list.length/NLH_ROSTER_PAGE_SIZE));
 if(nlhRosterAnchor!==heroId){nlhRosterAnchor=heroId;const idx=list.indexOf(heroId);if(idx>=0)nlhRosterPage=Math.floor(idx/NLH_ROSTER_PAGE_SIZE);}
 nlhRosterPage=Math.max(0,Math.min(pages-1,nlhRosterPage));
 const start=nlhRosterPage*NLH_ROSTER_PAGE_SIZE,visible=list.slice(start,start+NLH_ROSTER_PAGE_SIZE);
 const range=list.length?`${start+1}–${Math.min(start+NLH_ROSTER_PAGE_SIZE,list.length)}`:'0';
 return '<aside class="nlh-roster"><div class="nlh-roster-head"><strong>VÕ TƯỚNG</strong><small data-nl-roster-total="'+(game.roster||[]).filter(id=>!!game.hero?.[id]).length+'">'+(game.roster||[]).filter(id=>!!game.hero?.[id]).length+' tướng</small><button type="button" class="nlh-ux-tavern-link" data-nlh-action="system" data-nlh-target="recruit">Tửu Quán</button></div>'+(nlhOverviewDesktop()?'<div class="nlh-roster-search"><input data-nlh-roster-query aria-label="Tìm võ tướng" placeholder="Tên tướng" value="'+hsEsc(nlhRosterQuery)+'"><button type="button" data-nlh-action="rosterFilter" aria-label="Tìm">Tìm</button></div>':'')+'<div class="nlh-roster-pages" role="group" aria-label="Phân trang võ tướng"><button type="button" class="nlh-roster-page" data-nlh-action="rosterPage" data-nlh-page="prev" aria-label="Trang tướng trước" '+(nlhRosterPage===0?'disabled':'')+'>‹</button><span aria-live="polite">'+hsEsc(range)+' / '+list.length+' · '+(nlhRosterPage+1)+'/'+pages+'</span><button type="button" class="nlh-roster-page" data-nlh-action="rosterPage" data-nlh-page="next" aria-label="Trang tướng tiếp" '+(nlhRosterPage>=pages-1?'disabled':'')+'>›</button></div><div class="nlh-roster-grid">'+visible.map(id=>{const h=nlhHero(id);return '<button class="nlh-portrait-card '+(heroId===id?'selected':'')+'" data-nlh-action="hero" data-nlh-hero="'+hsEsc(id)+'" aria-pressed="'+String(heroId===id)+'" aria-label="Chọn '+hsEsc(h.name)+'" title="'+hsEsc(h.name+(h.faction?' · '+h.faction:'')+(game.slots?.includes(id)?' · Xuất trận':''))+'">'+nlhRosterPortrait(id)+'<b>'+hsEsc(h.name)+'</b>'+(game.slots?.includes(id)?'<span class="nlh-ux-deployed">Xuất trận</span>':'')+'</button>';}).join('')+(list.length?'':'<p class="nlh-roster-empty">Không tìm thấy tướng.</p>')+'</div></aside>';
}
function nlhProgress(level,max,label,percent){return '<div class="nlh-growth"><div class="nlh-growth-head"><span>'+hsEsc(label)+'</span><b>'+hsEsc(String(level))+' / '+hsEsc(String(max))+'</b></div><div class="nlh-bar"><i style="width:'+Math.max(0,Math.min(100,percent))+'%"></i></div></div>';}
function nlhEndgamePanel(id){
 const h=nlhsHero(id);if(!h.ancientLevel&&!h.illusionUnlocked.length)return '';
 const controls=h.illusionUnlocked.map(key=>'<button class="nlh-button secondary" data-nlh-action="illusion" data-nlh-mode="'+hsEsc(key)+'" '+(battle||h.illusionMode===key?'disabled':'')+'>'+hsEsc(ILLUSIONS[key].name)+(h.illusionMode===key?' · Đang dùng':'')+'</button>').join('');
 return '<div class="nlh-feature-panel" data-hero-v2-compat="endgame"><b>Thượng Cổ cũ · '+h.ancientLevel+'/'+ANCIENT_MAX+'</b><p>Bảo lưu +'+(2*h.ancientLevel)+'% Công/Thủ, +'+(2.5*h.ancientLevel)+'% Binh. Không nâng mới; giữ các chiến thể đã mở.</p>'+controls+(h.illusionMode?'<button class="nlh-button secondary" data-nlh-action="illusion" data-nlh-mode="none" '+(battle?'disabled':'')+'>Về dạng gốc</button>':'')+'</div>';
}
function nlhMaterialShopPanel(){
 const s=nlhsState();return '<h3 class="nlh-section-title">Đổi vật liệu · tối đa 5 món mỗi loại/ngày</h3>'+Object.entries(MATERIAL_SHOP).map(([id,[gate,silver,merit]])=>{const n=s.materialShop.counts[id]||0;return '<div class="nlh-action-row"><span class="nlh-quote">'+hsEsc(NL_HS.materialCatalog[id].name)+' · '+n+'/5 · '+silver+' Bạc + '+merit+' Chiến công</span><button class="nlh-button" data-nlh-action="materialBuy" data-nlh-material="'+id+'" '+(battle||nlhStage()<gate||n>=5||!nlhCanPay({silver,merit},{})?'disabled':'')+'>'+(nlhStage()<gate?'Ải '+gate:'Đổi')+'</button></div>';}).join('')+'<p class="nlh-source-note">Nguồn vật liệu tái tạo bằng Bạc/Chiến công; giá và giới hạn SIMULATED.</p>';
}
function nlhDevelopmentRefundPanel(id){
 if(typeof nlItemConsumableApi==='undefined'||!nlItemConsumableApi.heroDevelopmentRefundQuote)return '';
 const options=[['560','Hạ Chức Lệnh-Sơ'],['561','Hạ Chức Lệnh-Trung'],['562','Hạ Chức Lệnh-Cao']];
 const rows=options.map(([token,name])=>{
  const q=nlItemConsumableApi.heroDevelopmentRefundQuote(game,id,token);
  if(!q)return '';
  const owned=Number(game.nlItemsV1?.stacks?.['mobile-vng-item-'+token])||0;
  return '<div class="nlh-feature-panel"><b>'+hsEsc(name)+' · '+q.rate+'%</b><p>'+hsEsc(nlhCostText(q.currency,q.materials))+'</p><p>'+q.plan.length+' nhóm có chứng từ đầy đủ'+(q.blocked.length?' · '+q.blocked.length+' nhóm giữ nguyên do thiếu chứng từ':'')+'</p><button class="nlh-button" data-nlh-action="developmentReset" data-nlh-mode="'+token+'" '+(battle||!owned?'disabled':'')+'>Hạ chức · Có '+owned+' lệnh</button></div>';
 }).join('');
 return '<h3 class="nlh-section-title">Hạ chức phát triển</h3><p>Hoàn trả 60/80/100% chi phí thực trả của các nhóm nâng cấp có đủ chứng từ. Giữ nguyên cấp tướng, trang bị, giác ngộ nguồn và các nhóm thiếu chứng từ; đây là mô phỏng phạm vi hạ chức.</p>'+ (rows||'<p>Chưa có nhóm đầu tư đủ chứng từ.</p>');
}
function nlhMobileResetPanel(id){
 if(typeof nlMobileHeroApi==='undefined'||!nlMobileHeroApi?.resetQuote)return '';
 const rows=['normal','super'].map(kind=>{const q=nlMobileHeroApi.resetQuote(id,kind);return q?'<div class="nlh-feature-panel"><b>'+hsEsc(kind==='super'?'Truyền Thừa Lệnh-Siêu':'Truyền Thừa Lệnh')+'</b><p>Hạ phẩm chất '+q.from+' → '+q.to+' · Hoàn trả '+Object.entries(q.refund).map(([k,v])=>hsEsc(k)+' ×'+nlhFmt(v)).join(' · ')+'</p><button class="nlh-button" data-nlh-action="mobileReset" data-nlh-mode="'+kind+'" '+(battle||!q.owned?'disabled':'')+'>Hạ phẩm chất · Có '+q.owned+' lệnh</button></div>':'';}).join('');
 return nlhDevelopmentRefundPanel(id)+'<h3 class="nlh-section-title">Hạ chức / Truyền thừa</h3><p>Chỉ hoàn trả giác ngộ có chứng từ đầy đủ; không hạ cấp, không đổi trang bị, Mệnh Cách, Quý Tử hoặc các đầu tư khác. Chưa phải toàn bộ cơ chế Mobile.</p>'+(rows||'<p>Chưa đủ chuỗi chứng từ từ phẩm chất gốc hoặc chưa đạt điều kiện.</p>');
}
// Source food art is reused for display only. The native material wallet and quote
// remain keyed by their original names; no warehouse transaction is introduced.
function nlhAwakeningMaterialIcon(name){
 const id=({'Bánh Bao':'res_26','Bánh bao':'res_26','Thịt':'res_27','Rượu':'res_28','Trân Châu':'res_39','Ngọc':'res_40','Kim Lô':'res_41','Hổ Phách':'res_55','Lam Bảo Thạch':'res_56','Lang Nha Ngọc':'res_57','Tuyết Liên':'res_67','Linh Chi':'res_68','Hà Thủ Ô':'res_69','Thanh Liên':'res_97','Bàn Đào':'res_98','Nhân Sâm Quả':'res_99','Quỳnh Tương':'res_111','Chu Quả':'res_112'})[name];
 const expected=({'Ngọc':'Ngọc Bôi','Tuyết Liên':'Băng Tuyết Liên','Linh Chi':'Linh Chi Rừng','Hà Thủ Ô':'Hà Thủ Ô Trăm Năm','Bàn Đào':'Đào','Nhân Sâm Quả':'Quả Nhân Sâm'})[name]||name;
 const pack=window.__NL_PREMIUM_ICONS__||{},meta=id&&pack.itemMeta?.[id],src=id&&pack.item?.[id];
 return src&&meta&&meta.name.toLocaleLowerCase('vi')===expected.toLocaleLowerCase('vi')?
  '<img class="nl-source-material-icon" data-source-item-id="'+id+'" src="'+src+'" alt="">':'';
}
// V3 visual-only refinement: source quote and native transaction remain authoritative.
function nlhAwakeningTone(rank){return ['#b4c6bc','#78d7a7','#67b9f4','#c99bf5','#f7aa69','#ffe098','#f29bab'][Math.max(0,Math.min(6,rank))];}
function nlhMobileAwakeningPanel(id){
 if(typeof nlMobileHeroApi==='undefined'||!nlMobileHeroApi?.quality(id))return null;
 const exact=nlMobileHeroApi.quality(id),q=nlMobileHeroApi.next(id),commander=Math.max(0,Number(game.nlContentC?.mobileCommanderLevel)||0);
 const key=NL_CONTENT_C.mobileHeroSource?.runtimeAliases?.[id],record=key?NL_CONTENT_C.mobileHeroSource.details[key]:null;
 const ranks=(record?.growth||[]).filter(r=>Number.isInteger(r.q)).sort((a,b)=>a.q-b.q);
 const ci=Math.max(0,ranks.findIndex(r=>r.q===exact.growth.q)),next=ranks.find(r=>r.q===q?.to);
 const supply=q?.valid?nlMobileHeroApi.supplyPlan(id):null,ready=!!(q?.valid&&nlMobileHeroApi.canAwaken(id));
 const track=ranks.map((r,i)=>'<span class="nlh-aw-tier '+(i===ci?'current':i<ci?'done':'locked')+'" style="--tier:'+nlhAwakeningTone(i)+'" title="'+hsEsc(r.qn||r.q)+'" aria-label="'+hsEsc(r.qn||r.q)+'"><i aria-hidden="true"></i></span>').join('');
 const stats=[['Chỉ huy','lead'],['Võ lực','war'],['Trí lực','int']].map(([label,k])=>{const v=exact.growth[k],n=next?.[k],delta=Number.isFinite(n)&&Number.isFinite(v)?n-v:null;return '<div class="nlh-aw-stat" title="'+label+' cơ sở"><small>'+label+'</small><b>'+hsEsc(v??'—')+'</b>'+(delta===null||delta===0?'':'<span class="nlh-aw-delta '+(delta<0?'down':'')+'">'+(delta>0?'+':'')+delta+'</span>')+'</div>';}).join('');
 const materials=q?.valid?Object.entries(q.material).map(([name,amount])=>{const have=nlMobileHeroApi.materialAvailable(name),gain=supply?.preview?.[name]||0,ok=have>=amount;return '<div class="nlh-aw-material '+(ok?'enough':'missing')+'" title="'+hsEsc(name+' · thiếu '+nlhFmt(Math.max(0,amount-have))+(gain?' · tiếp tế +'+nlhFmt(gain):''))+'">'+(nlhAwakeningMaterialIcon(name)||'<span class="nlh-aw-fallback" aria-hidden="true">✦</span>')+'<small>'+hsEsc(name)+'</small><b>'+nlhFmt(have)+' / '+nlhFmt(amount)+'</b><i aria-hidden="true" style="--fill:'+Math.min(100,100*have/Math.max(1,amount))+'%"></i></div>';}).join(''):'';
 const gate=q?.valid?'<span class="nlh-aw-gate '+(commander>=q.gate?'enough':'missing')+'" data-rc-c02-current="'+commander+'" data-rc-c02-required="'+q.gate+'">Chỉ huy '+commander+'/'+q.gate+'</span>':'';
 const supplyRow=supply?'<div class="nlh-aw-supply"><span>Tiếp tế <b>'+nlhFmt(supply.wins)+'/'+nlhFmt(supply.requiredWins)+'</b></span><button class="nlh-button secondary" data-nlh-action="mobileSupply" '+(!supply.ready?'disabled':'')+'>'+(supply.claimed?'Đã nhận':'Nhận')+'</button><button class="nlh-button secondary" data-tab="campaign">Xuất chiến</button></div>':'';
 const stage=(record?.stages||[]).filter(t=>t.q<=exact.growth.q).sort((a,b)=>a.q-b.q).at(-1);
 return '<section class="nlh-aw-card" style="--aw-from:'+nlhAwakeningTone(ci)+';--aw-to:'+nlhAwakeningTone(ci+1)+'"><div class="nlh-aw-track">'+track+'</div><div class="nlh-aw-transition"><div title="Phẩm chất hiện tại"><strong>'+hsEsc(exact.growth.qn)+'</strong></div><span aria-hidden="true">›</span><div title="'+(q?'Phẩm chất tiếp theo':'Tối đa')+'"><strong>'+hsEsc(q?.name||exact.growth.qn)+'</strong></div></div><div class="nlh-aw-stats">'+stats+'</div>'+(q?'<div class="nlh-aw-heading"><b>Nguyên liệu</b>'+gate+'</div><div class="nlh-aw-materials">'+materials+'</div>'+supplyRow+'<button class="nlh-button rc-c02-awaken nlh-aw-cta" data-nlh-action="mobileAwaken" '+(!ready?'disabled':'')+' title="'+hsEsc(q.valid?(ready?'Nâng phẩm chất':commander<q.gate?'Chưa đủ cấp Chỉ huy':'Chưa đủ nguyên liệu'):'Chưa có chi phí hợp lệ')+'">'+(ready?'Giác ngộ':!q.valid?'Chưa mở':commander<q.gate?'Thiếu cấp Chỉ huy':'Thiếu nguyên liệu')+'</button>':'<b>Đã đạt phẩm chất tối đa</b>')+'<details class="nlh-aw-details"><summary>Chiến pháp &amp; tăng trưởng</summary><p>'+hsEsc(stage?.skill?.name||'Chiến pháp')+' · '+hsEsc(stage?.skill?.desc||'')+'</p><p>Tăng trưởng CH / VL / TL: '+hsEsc([exact.growth.gl,exact.growth.gw,exact.growth.gi].join(' / '))+(next?' → '+hsEsc([next.gl,next.gw,next.gi].join(' / ')):'')+'</p><p>'+hsEsc(q?.stage?.access||'')+'</p><small>'+ (q?.classification==='SIMULATED_MISSING_AWAKENING_COST'?'Chi phí nguồn thiếu; có Ấn Giác Ngộ mô phỏng.':'Số lượng nguyên liệu theo bảng nguồn.')+' Tiếp tế và ngưỡng mở là cân bằng offline.</small></details></section><details class="nlh-aw-details"><summary>Hạ chức &amp; phát triển cao cấp</summary>'+nlhMobileResetPanel(id)+nlhEndgamePanel(id)+'</details>';
}
function nlhAwakeningFx(id){
 const root=document.querySelector('.nlh-root[data-premium-system="awakening"]');if(!root||root.dataset.heroId!==id)return;
 const target=root.querySelector('.nlh-hero-art');if(!target)return;
 const r=target.getBoundingClientRect();if(r.width<1||r.height<1)return;
 document.querySelector('.nlh-aw-fx')?.remove();
 const quality=nlMobileHeroApi.quality(id),alias=NL_CONTENT_C.mobileHeroSource?.runtimeAliases?.[id],ranks=(NL_CONTENT_C.mobileHeroSource?.details?.[alias]?.growth||[]).filter(x=>Number.isInteger(x.q)).sort((a,b)=>a.q-b.q),rank=Math.max(0,ranks.findIndex(x=>x.q===quality?.growth?.q)),tone=nlhAwakeningTone(rank);
 const fx=document.createElement('div'),canvas=document.createElement('canvas'),label=document.createElement('span');
 fx.className='nlh-aw-fx nlh-aw-atlas';fx.setAttribute('aria-hidden','true');fx.dataset.phase='loading';
 Object.assign(fx.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',animation:'none',zIndex:'10000'});
 fx.style.setProperty('--aw-fx-tone',tone);
 const dpr=Math.min(1.5,window.devicePixelRatio||1),w=r.width,h=r.height;
 canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
 label.textContent=quality?.growth?.qn||'';label.style.opacity='0';label.style.animation='none';
 fx.append(canvas,label);document.body.append(fx);
 const ctx=canvas.getContext('2d'),ids=['txf_6_3','TX_sf_0146','TX_hit_0107','TX_juqi_BUFF'],clips=ids.map(k=>window.__NL_AWAKENING_ATLAS__?.get(k));
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 const hue=[0,-25,25,76,180,205,160][rank]||0,base=Math.min(w,h);
 const ready=a=>a?.image?.complete&&a.image.naturalWidth>0;
 const loaded=a=>ready(a)?Promise.resolve():a?.image?new Promise(resolve=>{a.image.addEventListener('load',resolve,{once:true});a.image.addEventListener('error',resolve,{once:true});if(a.image.complete)resolve();}):Promise.resolve();
 const paint=(a,t,x,y,size,alpha,filter='none',stretch=1)=>{
  if(!ready(a)||alpha<=0)return false;
  const frame=Math.min(a.frames-1,Math.floor(clamp(t)*a.frames)),sx=frame%a.cols*a.cell,sy=Math.floor(frame/a.cols)*a.cell;
  ctx.save();ctx.globalAlpha=clamp(alpha);ctx.globalCompositeOperation='screen';ctx.filter=filter;
  ctx.drawImage(a.image,sx,sy,a.cell,a.cell,x-size/2,y-size*stretch/2,size,size*stretch);ctx.restore();return true;
 };
 let timer=setTimeout(()=>fx.remove(),5000);
 Promise.race([Promise.all(clips.map(loaded)),new Promise(resolve=>setTimeout(resolve,800))]).then(()=>{
  if(!fx.isConnected)return;
  clearTimeout(timer);const begin=performance.now(),duration=reduced?1000:2550;
  fx.dataset.atlasIds=ids.filter((k,i)=>ready(clips[i])).join(',');
  const frame=now=>{
   if(!fx.isConnected)return;
   const elapsed=now-begin,t=reduced?1100:elapsed;
   if(elapsed>=duration){fx.remove();return;}
   const phase=t<600?'gather':t<1350?'ascend':t<2050?'burst':'settle';
   fx.dataset.phase=phase;fx.dataset.elapsed=String(Math.round(t));
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   let draws=0;
   const draw=(...args)=>{if(paint(...args))draws++;};
   const fade=smooth(t/200)*(1-smooth((t-1950)/500));
   draw(clips[0],(t%850)/850,w*.5,h*.76,base*1.17,.85*fade,'none');
   draw(clips[1],(t-280)/1350,w*.5,h*.49,base*1.24,smooth((t-280)/240)*(1-smooth((t-1450)/350))*.9,'none',1.13);
   const swirl=smooth((t-850)/200)*(1-smooth((t-1900)/400));
   draw(clips[2],(t-820)/1280,w*.5,h*.52,base*1.12,swirl,'hue-rotate('+hue+'deg) saturate(1.08)');
   draw(clips[3],(t-1050)/650,w*.5,h*.44,base*.9,smooth((t-1050)/80)*(1-smooth((t-1550)/250))*.92);
   label.style.opacity=String(smooth((t-1350)/220)*(1-smooth((t-2230)/300)));
   fx.dataset.draws=String(draws);
   requestAnimationFrame(frame);
  };requestAnimationFrame(frame);
 });
}
if(!document.getElementById('nlh-aw-v3-style')){
 const style=document.createElement('style');style.id='nlh-aw-v3-style';style.textContent=`
[data-nlh-system-body="awakening"] .nlh-aw-card{display:grid;gap:9px;padding:12px;border:1px solid #91664e;border-radius:10px;background:radial-gradient(ellipse at 80% 0%,#4b3045 0%,transparent 65%),linear-gradient(145deg,#291c29,#1c161e);color:#f7e5df}
.nlh-aw-track{display:flex;gap:4px;flex-wrap:wrap}.nlh-aw-tier{font-size:11px;padding:4px 7px;border:1px solid #674b5a;border-radius:4px;color:#ad98a6;background:#2b222b}.nlh-aw-tier.done,.nlh-aw-tier.current{color:var(--tier);border-color:var(--tier)}.nlh-aw-tier.current{background:#3c3536;box-shadow:0 0 8px #d9aa9e35;font-weight:700}
.nlh-aw-transition{display:grid;grid-template-columns:1fr 28px 1fr;align-items:center;text-align:center;padding:6px 10px;background:#160f1877;border:1px solid #765469;border-radius:8px}.nlh-aw-transition div{display:grid;gap:2px}.nlh-aw-transition small,.nlh-aw-stat small{font-size:11px;color:#c4aab7}.nlh-aw-transition strong{font-size:21px;color:var(--aw-from)}.nlh-aw-transition div:last-child strong{color:var(--aw-to)}.nlh-aw-transition>span{font-size:30px;color:#e7c3a7}
.nlh-aw-stats,.nlh-aw-materials{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.nlh-aw-stat{display:flex;gap:6px;align-items:baseline;padding:7px 8px;border-radius:5px;background:#201921;border:1px solid #634659}.nlh-aw-stat small{margin-right:auto}.nlh-aw-stat b{font-size:15px}.nlh-aw-delta{color:#7fdda7;font-weight:bold;font-size:13px}.nlh-aw-delta.down{color:#ff9a97}
.nlh-aw-heading,.nlh-aw-supply{display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:12px}.nlh-aw-heading>b{color:#f2d3ba}.nlh-aw-gate{border-radius:12px;padding:3px 8px;background:#19151a}.nlh-aw-gate.enough{color:#9ce9ba}.nlh-aw-gate.missing{color:#ffb0a2}.nlh-aw-material{min-width:0;display:grid;justify-items:center;gap:2px;background:#211922;border:1px solid #735568;border-radius:6px;padding:6px}.nlh-aw-material img,.nlh-aw-fallback{width:32px;height:32px;object-fit:contain}.nlh-aw-fallback{display:grid;place-items:center;color:#e3c296;font-size:24px}.nlh-aw-material small{font-size:11px;text-align:center;color:#e9d4cb;overflow-wrap:anywhere}.nlh-aw-material b{font-size:12px;color:#a3e5b9}.nlh-aw-material.missing b{color:#ffb4a5}.nlh-aw-material i{display:block;width:100%;height:3px;background:linear-gradient(90deg,#79be91 var(--fill),#4f3543 var(--fill));border-radius:2px}.nlh-aw-supply{background:#211922;padding:4px 6px;border-radius:6px}.nlh-aw-supply span{margin-right:auto;color:#d9aa9e}.nlh-aw-supply button{min-height:28px;padding:4px 10px}.nlh-aw-cta{width:100%;min-height:39px!important;font-size:15px!important;font-weight:700;background:linear-gradient(120deg,#84334f,#9c5863)!important;border-color:#e1b994!important;color:#fff3e1!important}.nlh-aw-cta:disabled{opacity:.68;background:#483140!important;color:#d7bdba!important}.nlh-aw-details{font-size:12px;padding:5px 8px;border:1px solid #644859;border-radius:5px;color:#d9c0c4}.nlh-aw-details summary{cursor:pointer;color:#edceb8}.nlh-aw-details p{margin:5px 0}
.nlh-aw-fx{position:fixed;z-index:1200;pointer-events:none;overflow:hidden;display:grid;place-items:center;animation:nlhAwFade 1.15s ease-out forwards}.nlh-aw-ring{position:absolute;left:50%;top:50%;width:55%;aspect-ratio:1;border:2px solid #e5f9bf;border-radius:50%;box-shadow:0 0 20px #b9e8a3, inset 0 0 15px #f9dda2;animation:nlhAwRing .9s ease-out forwards}.nlh-aw-ring.second{animation-delay:100ms;border-color:#ffdc9e}.nlh-aw-spark{position:absolute;left:50%;top:50%;width:5px;height:28px;background:linear-gradient(transparent,#fff5bb);transform:rotate(var(--a));animation:nlhAwSpark .8s var(--delay) ease-out both}.nlh-aw-fx>span{position:absolute;bottom:16%;font-weight:700;letter-spacing:2px;color:#fff4d6;text-shadow:0 2px 9px #2b1721,0 0 12px #f1c98c;background:#21131fdd;padding:8px 16px;border:1px solid #e9c89f;border-radius:5px}.nlh-aw-fx{background:radial-gradient(ellipse,#c1e99d22,transparent 65%)}@keyframes nlhAwRing{from{transform:translate(-50%,-50%) scale(.15);opacity:0}20%{opacity:1}to{transform:translate(-50%,-50%) scale(1.65);opacity:0}}@keyframes nlhAwSpark{from{transform:rotate(var(--a)) translateY(-20px);opacity:0}25%{opacity:1}to{transform:rotate(var(--a)) translateY(-170px);opacity:0}}@keyframes nlhAwFade{0%,70%{opacity:1}100%{opacity:0}}@media(prefers-reduced-motion:reduce){.nlh-aw-ring,.nlh-aw-spark{display:none}.nlh-aw-fx{animation:none}}

/* R2: compact rank-led composition, no change to source cost or action. */
[data-nlh-system-body="awakening"] .nlh-aw-card{gap:8px;padding:12px;background:radial-gradient(ellipse at 85% 0%,color-mix(in srgb,var(--aw-to) 12%,transparent),transparent 62%),linear-gradient(160deg,#211723,#17121a);border-color:#765365;box-shadow:inset 0 1px #d9aa9e22}
.nlh-aw-track{display:flex;align-items:center;gap:5px;flex-wrap:nowrap;padding:4px 2px}.nlh-aw-tier{flex:1;position:relative;min-width:0;height:7px;padding:0;border:0;border-radius:2px;background:#55434f;opacity:.45}.nlh-aw-tier.done,.nlh-aw-tier.current{background:var(--tier);opacity:1}.nlh-aw-tier.current{height:9px;box-shadow:0 0 11px var(--tier)}.nlh-aw-tier.locked{background:color-mix(in srgb,var(--tier) 35%,#241c26)}
.nlh-aw-transition{min-height:58px;padding:5px 7px;border:0;border-radius:5px;background:linear-gradient(90deg,color-mix(in srgb,var(--aw-from) 9%,#18131b),color-mix(in srgb,var(--aw-to) 15%,#18131b))}.nlh-aw-transition strong{font-family:inherit;font-size:clamp(15px,1.55vw,23px);line-height:1.15;text-shadow:0 0 15px currentColor}.nlh-aw-transition>span{font-size:24px;color:#d9aa9e}
.nlh-aw-stats{gap:5px}.nlh-aw-stat{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 4px;padding:6px;border:0;border-bottom:1px solid #614353;background:#241b25}.nlh-aw-stat small{grid-column:1/-1;font-size:10px}.nlh-aw-stat b{font-size:17px}.nlh-aw-delta{font-size:12px;color:#8cddb0}.nlh-aw-delta.down{color:#ffa899}
.nlh-aw-material{padding:5px 3px;gap:2px;background:linear-gradient(150deg,#30232e,#1c161e);border-color:#59404f}.nlh-aw-material.enough{border-color:#587764}.nlh-aw-material img,.nlh-aw-fallback{width:42px;height:42px;filter:drop-shadow(0 3px 4px #0008)}.nlh-aw-material small{font-size:10px;line-height:1.1;min-height:1.1em}.nlh-aw-material b{font-size:11px}.nlh-aw-heading{font-size:11px}.nlh-aw-gate{font-variant-numeric:tabular-nums}.nlh-aw-cta:not(:disabled){background:linear-gradient(120deg,#633145,color-mix(in srgb,var(--aw-to) 45%,#512739))!important;border-color:var(--aw-to)!important;box-shadow:0 0 14px color-mix(in srgb,var(--aw-to) 24%,transparent)}.nlh-aw-details{border:0;border-bottom:1px solid #503b49;padding:5px 2px}.nlh-aw-details summary{font-size:11px;color:#cdb3b7}
.nlh-aw-fx{isolation:isolate;animation:nlhAwFade 1.6s ease-out forwards;background:none}.nlh-aw-fx>i{pointer-events:none}.nlh-aw-aura{position:absolute;inset:6% 12%;background:radial-gradient(ellipse,color-mix(in srgb,var(--aw-fx-tone) 34%,transparent),transparent 67%);animation:nlhAwAura 1.45s ease-out both;mix-blend-mode:screen}.nlh-aw-beam{position:absolute;left:50%;bottom:12%;width:40%;height:88%;transform:translateX(-50%);background:linear-gradient(0deg,var(--aw-fx-tone),transparent 80%);clip-path:polygon(0 100%,38% 0,62% 0,100% 100%);mix-blend-mode:screen;animation:nlhAwBeam 1.25s ease-out both}.nlh-aw-flash{position:absolute;left:50%;top:47%;width:64%;aspect-ratio:1;background:radial-gradient(circle,#fff8 0%,color-mix(in srgb,var(--aw-fx-tone) 42%,transparent) 22%,transparent 65%);mix-blend-mode:screen;animation:nlhAwFlash .7s .2s ease-out both}.nlh-aw-ring{top:80%;width:66%;border:1px solid var(--aw-fx-tone);box-shadow:0 0 12px var(--aw-fx-tone),inset 0 0 9px var(--aw-fx-tone);animation:nlhAwFoot 1.25s ease-out both}.nlh-aw-ring.second{border-color:#fff4d6;animation-delay:.16s}.nlh-aw-spark{top:58%;width:3px;height:18px;border-radius:80%;background:linear-gradient(transparent,var(--aw-fx-tone),#fff);box-shadow:0 0 7px var(--aw-fx-tone);animation:nlhAwRise 1s var(--delay) ease-out both}.nlh-aw-fx>span{bottom:9%;padding:0 12px;border:0;border-radius:0;background:none;font-size:22px;letter-spacing:1px;color:#fff4df;text-shadow:0 0 6px var(--aw-fx-tone),0 2px 5px #100d13,0 0 20px var(--aw-fx-tone);animation:nlhAwLabel 1.4s ease-out both}
@keyframes nlhAwAura{0%{opacity:0;transform:scale(.6)}25%{opacity:1}100%{opacity:0;transform:scale(1.2)}}@keyframes nlhAwBeam{0%{opacity:0;transform:translateX(-50%) scaleX(.16)}22%{opacity:.65}100%{opacity:0;transform:translateX(-50%) scaleX(1.25)}}@keyframes nlhAwFlash{0%{opacity:0;transform:translate(-50%,-50%) scale(.1)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}@keyframes nlhAwFoot{0%{opacity:0;transform:translate(-50%,-50%) scale(.2,.05)}25%{opacity:.9}100%{opacity:0;transform:translate(-50%,-50%) scale(1.35,.34)}}@keyframes nlhAwRise{0%{opacity:0;transform:rotate(var(--a)) translateY(-20px) scale(.4)}25%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(calc(-1 * var(--distance))) scale(.1)}}@keyframes nlhAwLabel{0%,15%{opacity:0;transform:translateY(9px)}35%,75%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-7px)}}@media(prefers-reduced-motion:reduce){.nlh-aw-fx>i{display:none}.nlh-aw-fx>span{animation:none}}

.nlh-aw-atlas>span{bottom:8%;font-size:26px;line-height:1.2;color:#fff4df;text-shadow:0 2px 5px #100d13,0 0 12px var(--aw-fx-tone);background:none;border:0;animation:none}
 /* CI822 runtime: keep rank track clear of the overlay hero picker; override shared small resource icons. */
[data-nlh-system-body="awakening"] .nlh-aw-card .nlh-aw-track{margin-inline-end:132px}
[data-nlh-system-body="awakening"] .nlh-aw-card .nlh-aw-material img.nl-source-material-icon{width:42px!important;height:42px!important;max-width:42px!important;max-height:42px!important;object-fit:contain!important;display:block}
[data-nlh-system-body="awakening"] .nlh-aw-card .nlh-aw-cta:disabled{background:#392c37!important;color:#c8afb7!important;border-color:#745462!important;opacity:1}
`;document.head.append(style);
}
function nlhMobileSourcePanel(id){
 const key=typeof NL_CONTENT_C!=='undefined'?NL_CONTENT_C.mobileHeroSource?.runtimeAliases?.[id]:null;
 const record=key?NL_CONTENT_C.mobileHeroSource.details[key]:null;
 if(!record)return '';
 const ranks=(record.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite)).sort((a,b)=>a.q-b.q);
 if(!ranks.length)return '';
 const current=nlMobileHeroApi?.quality(id)?.growth||ranks[0],next=ranks.find(r=>r.q>current.q);
 const stage=(record.stages||[]).filter(t=>t.q<=current.q).sort((a,b)=>a.q-b.q).at(-1),nextStage=(record.stages||[]).find(t=>t.q===next?.q);
 const steps=ranks.map(r=>'<span class="nlh-ux-quality '+(r.q===current.q?'current':r.q<current.q?'done':'locked')+'">'+hsEsc(r.qn||r.q)+'</span>').join('');
 const comparison=next?'<div class="nlh-ux-awaken-grid">'+[['Chỉ huy','lead'],['Võ lực','war'],['Trí lực','int'],['Tăng trưởng CH','gl'],['Tăng trưởng VL','gw'],['Tăng trưởng TL','gi']].map(([label,key])=>'<div><small>'+label+'</small><b>'+hsEsc(current[key]??'—')+' → '+hsEsc(next[key]??'—')+'</b></div>').join('')+'</div><small>Thuộc tính cơ sở và tăng trưởng nguồn, không phải sát thương cuối cùng.</small>':'';
 return '<div class="nlh-feature-panel rc-c02-current"><div class="nlh-ux-quality-track">'+steps+'</div><b>Phẩm chất · '+hsEsc(current.qn||current.q)+'</b>'+comparison+'<p class="nlh-copy rc-c02-stats">Chỉ Huy '+current.lead+' · Võ '+current.war+' · Trí '+current.int+' · tăng trưởng nguồn '+current.gl+'/'+current.gw+'/'+current.gi+'</p>'+
 (stage?.skill?'<p class="nlh-copy rc-c02-skill">Chiến pháp nguồn: '+hsEsc(stage.skill.name)+' · '+hsEsc(stage.skill.desc||'')+'</p>':'')+
 (next?'<p class="nlh-copy rc-c02-source-cost">Bậc tiếp: '+hsEsc(next.qn||next.q)+' · '+(nextStage?.cost||[]).map(x=>hsEsc(x.name)+' × '+nlhFmt(x.qty)).join(' · ')+'</p>':'')+
 '<p class="nlh-source-note">Thuộc tính và chi phí giác ngộ có bảng nguồn đã nối runtime. Chiến pháp phức hợp, tăng trưởng theo cấp và nguồn chiêu mộ còn cần đối soát.</p></div>';
}
function nlhUXSkillReadout(id){
 const resolved=window.__NL_HERO_SKILL_READOUT__?.(id),base=resolved?.descriptor||P2_SKILLS[id]||null,d=nlhOwned(id)?nlhSkillDescriptor(id,base):base;
 const pattern=({single:'Một mục tiêu',double:'Hai đòn',row:'Hàng ngang',column:'Hàng dọc',all:'Toàn phe',back:'Hậu quân',heal:'Hồi phục',morale:'Hỗ trợ sĩ khí'})[d?.pattern],axis=({physical:'Vật công',tactic:'Chiến công',magic:'Mưu công'})[d?.kind];
 const mechanics=[pattern,axis,Number.isFinite(d?.mult)&&d.mult>0?Math.round(d.mult*10000)/100+'% hệ số':null,Number.isFinite(d?.sourceMoraleCost)?'Tiêu hao '+d.sourceMoraleCost+' sĩ khí':null].filter(Boolean).join(' · ');
 return {name:d?.tag||d?.name||nlhHero(id).skill||'Chưa rõ',mechanics,axis,sourceDescription:d?.sourceDescription||'',provenance:resolved?.provenance||'base',quality:resolved?.quality||null,
 note:resolved?.roleOverride?'Binh chủng hỗ trợ có thể đổi chiến pháp.':'Theo phẩm chất / kỹ năng nền; nhánh và hiệu ứng trong trận có thể thay đổi.'};
}
function nlhUXSkillMarkup(id){
 const s=nlhUXSkillReadout(id);
 return '<div class="nlh-ux-skill-preview"><small>'+(s.quality?hsEsc(s.quality)+' · ':'')+(s.provenance==='quality'?'Chiến pháp theo phẩm chất':'Chiến pháp nền / dự kiến')+'</small><b class="af-skill-heading">'+(matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches?nlhAfSkillArt(s.name):'')+'<span class="af-skill-label">'+hsEsc(s.name)+'</span></b>'+(s.mechanics?'<p>'+hsEsc(s.mechanics)+'</p>':'')+'<small>'+hsEsc(s.note)+'</small>'+(s.sourceDescription?'<details><summary>Mô tả nguồn</summary><p>'+hsEsc(s.sourceDescription)+'</p></details>':'')+'</div>';
}
function nlhSkillPanel(id){
 const exact=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.skill(id):null;
 if(exact){const sourceDescription=exact.sourceDescription||'',simulatedMoraleVariable=/(?:phục hồi|hồi|tăng|giảm|mất)\s+\d+\s*\+\s*\{[^}]+\}\s*sĩ khí/i.test(sourceDescription);
  return '<div class="nlh-feature-panel"><b>Chiến pháp · '+hsEsc(exact.tag)+'</b>'+nlhUXSkillMarkup(id)+'<p>Phát triển qua Giác Ngộ.</p>'+
   (simulatedMoraleVariable?'<p class="nlh-source-note">{X} chưa có công thức nguồn; phần biến được dùng theo SIMULATED: 10% trị số cố định, tối thiểu 1, tối đa 20.</p>':'')+'</div>';}
 const h=nlhsHero(id),level=h.skillLevel,next=level+1,cost=nlhSkillQuote(next),base=P2_SKILLS[id],skill=nlhSkillDescriptor(id,base);
 const can=nlhStage()>=3&&(game.hero[id]?.level||0)>=next*4&&next<=SKILL_MAX&&!battle&&nlhCanPay(cost,{});
 return '<div class="nlh-feature-panel"><b>Chiến pháp · Cấp '+level+'/'+SKILL_MAX+'</b><p class="nlh-copy">'+hsEsc(nlhUXSkillReadout(id).name)+' · '+(Number.isFinite(skill?.mult)?'Hệ số '+Math.round(skill.mult*100)+'% · ':'')+'Mỗi cấp +3,5% hệ số gốc, cải thiện hiệu ứng có sẵn. SIMULATED.</p><button class="nlh-button" data-nlh-action="skillUpgrade" '+(can?'':'disabled')+'>'+(next>SKILL_MAX?'Tối đa':'Nâng cấp · '+hsEsc(nlhCostText(cost,{}))+' · cần tướng cấp '+next*4)+'</button></div>';
}
// B05: read the same resolved skill and invoke only the existing native upgrade.
function nlhB05Open(id){
 if(!nlhOwned(id)||id!==nlhsState().selectedHero||document.getElementById('rc-b05-dialog'))return;
 const h=nlhHero(id),s=nlhUXSkillReadout(id),art=nlhArt(id),src=art.character||art.splash||art.portrait||'';
 const exact=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.skill(id):null;
 const level=nlhsHero(id).skillLevel,next=level+1,cost=nlhSkillQuote(next);
 const can=!exact&&nlhStage()>=3&&(game.hero[id]?.level||0)>=next*4&&next<=SKILL_MAX&&!battle&&nlhCanPay(cost,{});
 const costText=nlhCostText(cost,{}),note=exact?'Phát triển qua Giác ngộ.':next>SKILL_MAX?'Đã đạt tối đa.':'Cần tướng cấp '+next*4+' · mốc chiến dịch 3';
 const d=document.createElement('dialog');d.id='rc-b05-dialog';d.className='rc-b05-dialog';d.setAttribute('aria-label','Chiến pháp '+h.name);d.dataset.heroId=id;
 const corners=['tl','tr','bl','br'].map(c=>'<i data-corner="'+c+'"></i>').join('');
 d.innerHTML='<div class="rc-b05-frame" aria-hidden="true">'+corners+'</div><button type="button" class="rc-b05-close" aria-label="Đóng chiến pháp">×</button>'+
 '<div class="rc-b05-art">'+(src?'<img src="'+hsEsc(src)+'" alt="'+hsEsc(h.name)+'">':'')+'<div class="rc-b05-identity"><b>'+hsEsc(h.name)+'</b><span>'+hsEsc(h.faction||'')+' · Cấp '+nlhFmt(game.hero[id]?.level||1)+'</span></div></div>'+
 '<div class="rc-b05-content"><header><span>Chiến pháp</span><h2>'+hsEsc(s.name)+'</h2></header>'+
 '<div class="rc-b05-main"><div class="rc-b05-skill-head">'+nlhAfSkillArt(s.name)+'<div><b>'+hsEsc(s.quality||(!exact?'Cấp '+level+'/'+SKILL_MAX:'Theo phẩm chất'))+'</b>'+(s.mechanics?'<p data-b05-mechanics>'+hsEsc(s.mechanics)+'</p>':'')+'</div></div>'+
 (s.sourceDescription?'<p class="rc-b05-description">'+hsEsc(s.sourceDescription)+'</p>':'<p class="rc-b05-description">'+hsEsc(h.skillDesc||s.mechanics||'Chưa có mô tả nguồn.')+'</p>')+
 '<details><summary>Chi tiết hiệu lực</summary><p>'+hsEsc(s.note)+'</p><p>'+hsEsc(exact?'Chiến pháp theo phẩm chất hiện tại.':'Hệ số và hiệu ứng nâng cấp thuộc mô phỏng hiện hữu.')+'</p></details>'+
 '<section class="rc-b05-development"><h3>Phát triển</h3><p>'+hsEsc(note)+'</p>'+(!exact&&next<=SKILL_MAX?'<div class="rc-b05-cost"><span>Chi phí</span><b>'+hsEsc(costText)+'</b></div>':'')+'</section></div>'+
 '<footer><button type="button" data-b05-action="close">Quay lại</button>'+ (exact?'<button type="button" data-b05-action="awaken">Giác ngộ</button>':'<button type="button" data-b05-action="upgrade" title="'+hsEsc(costText)+'" '+(can?'':'disabled')+'>Nâng cấp</button>')+'</footer></div>';
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const action=b.dataset.b05Action;if(b.classList.contains('rc-b05-close')||action==='close')d.close();else if(action==='awaken'){d.close();nlhSelectSystem('awakening');}else if(action==='upgrade'){d.close();nlhSkillUpgrade(id);}});
 d.addEventListener('close',()=>{d.remove();document.querySelector('[data-nlh-action="skillDetail"]')?.focus({preventScroll:true});},{once:true});
 document.getElementById('app').append(d);d.showModal();
}
// U1.3 one stable-ID candidate registry and one visible route.
let nlhRecruitQuery='',nlhRecruitMethod='all',nlhRecruitAvailability='all',nlhRecruitPage=0;
// Presentation-only filters; native readiness and transaction adapters remain authoritative.
const NLH_RECRUIT_AVAILABILITY=Object.freeze({all:'Mọi trạng thái',ready:'Có thể chiêu mộ',unowned:'Chưa sở hữu',owned:'Đã sở hữu'});
function nlhRecruitSearchKey(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('vi').replace(/đ/g,'d').trim().replace(/\s+/g,' ');}
function nlhRecruitMatchesAvailability(h){return nlhRecruitAvailability==='all'||(nlhRecruitAvailability==='ready'&&h.enabled)||(nlhRecruitAvailability==='unowned'&&!h.owned)||(nlhRecruitAvailability==='owned'&&h.owned);}
function nlhRecruitRows(){
 const m=new Map();
 // Keep existing named onboarding routes first, then existing Hero207 route,
 // then source expansion. An identity is presented exactly once.
 for(const q of (typeof NL_A_RECRUIT!=='undefined'?NL_A_RECRUIT:[])){
  const h=HEROES[q.id]||{};
  m.set(q.id,{id:q.id,name:h.name||q.id,faction:h.faction||'',method:q.method,stage:q.stage||0,prestige:q.prestige||0,silver:nlARecruitCost(q),ready:nlARouteReady(q),adapter:'classic'});
 }
 for(const h of (typeof NL_HERO207_ROWS!=='undefined'?NL_HERO207_ROWS:[])){
  if(m.has(h.id))continue;
  const q=nlHero207Unlock(h.id),route=typeof nlA2Route==='function'?nlA2Route(h.id):null;
  m.set(h.id,{id:h.id,name:h.name,faction:h.faction||'',method:route?.method||'story',stage:q.stage,prestige:route?.prestige||0,silver:q.silverCost,ready:nlHero207CanRecruit(h.id),adapter:'hero207'});
 }
 for(const h of (window.__NL_MOBILE_RECRUIT__?.rows()||[]))if(!m.has(h.id))m.set(h.id,{...h,adapter:'mobile'});
 const canonicalIds=new Set(window.__NL_HERO_V2_ROUTE__?.ids()||m.keys());
 return [...m.values()].filter(h=>canonicalIds.has(h.id)).map(h=>{
  const source=window.__NL_MOBILE_RECRUIT__?.guideQuote(h.id);
  // Keep existing earned progression and tutorial route. Expose the verified alternative
  // without replacing a working transaction or creating another hero ID.
  const canonicalSource=window.__NL_MOBILE_RECRUIT__?.sourceQuote?.(h.id);
  const tutorial=window.__NL_HERO_V2_ROUTE__?.tutorial(h.id);
  const useSource=!!canonicalSource&&!tutorial;
  const useGuide=!useSource&&!tutorial&&!!source&&h.adapter==='mobile';
  const row=useSource?{...h,...canonicalSource,adapter:'source',source:null,legacy:h}:useGuide?{...h,...source,adapter:'guide',source,legacy:h}:{...h,source};
  const owned=game.roster.includes(h.id);
  return {...row,canonicalSource,originalAdapter:h.adapter,legacyRoute:!useSource&&!useGuide&&(h.adapter==='classic'||h.adapter==='hero207'),acquisition:row.acquisition||window.__NL_MOBILE_RECRUIT__?.acquisition?.(h.id)||null,owned,enabled:!battle&&!owned&&row.ready&&game.silver>=row.silver};
 });
}
function nlhRecruitGate(h){return nlhRecruitGateBase(h)+(h.legendary?' · '+h.legendary.title:'');}
function nlhRecruitGateBase(h){
 if(h.mapGate)return 'Hoàn thành '+h.mapGate.mapName+' · thay thế NPC nguồn '+h.mapGate.sourceNpcName+(h.method==='tavern'?' · Tửu Quán · lượt hội đàm':'');
 if(h.arenaGate)return 'Đấu Trường · Chỉ huy '+h.arenaGate.commanderRequired+' · Thành Chính '+h.arenaGate.hallRequired;
 if(h.method==='voucher')return 'Ghép Tín Vật · nhận qua túi đồ';
 if(h.npcGate)return 'Thắng '+h.npcGate.npcName+' · '+h.npcGate.mapName+(h.method==='tavern'?' · Tửu Quán · lượt hội đàm':'');
 return h.method==='renown'?(h.stage?'Mốc '+h.stage+' · ':'')+'Uy danh '+h.prestige:h.method==='tower'?'Tháp '+h.tower+' · '+h.soul+' Tướng Hồn':h.method==='tavern'?'Mốc '+h.stage+' · Tửu Quán · lượt hội đàm':h.stage?'Mốc chiến dịch '+h.stage:'Tân thủ';
}
// Presentation-only candidate focus. Never write candidate preview to Save.
let nlhRecruitFocus='',nlhRecruitSuccessId='';
let nlhTavernPopup=false,rcTavernMenu=false;

// E04 B04-R1 — unowned hero preview; presentation only, sourced from existing
// immutable candidate quote, exact ID-bound art, and current runtime state.
function nlhB04UnownedPopup(h,hero,labels,status,current,cost){
 const art=nlhArt(h.id),src=art.character||art.portrait||art.splash||'';
 const role=hero.role||hero.type||'Võ tướng';
 const gate=nlhRecruitGate(h),now=current(h),price=cost(h);
 const sourceLabel=labels[h.method]||h.method||'Tiến trình';
 const sourceComment=h.source
  ?'Cẩm nang 30/09/2026: '+nlhRecruitGate(h.source)+' · '+cost(h.source)
  :h.acquisition
   ?'Dữ liệu nguồn: '+String(h.acquisition.access||'Chưa có mô tả')+
     (h.arenaGate||String(h.sourceProgression?.classification||'').startsWith('SIMULATED_')?' · Giá trị mô phỏng trong game':'')
   :'Điều kiện hiện tại theo tiến trình game; không có hệ thống mảnh tướng độc lập.';
 const stats=[['lead','Thống lĩnh'],['atk','Võ lực'],['int','Trí lực'],['def','Phòng thủ'],['agi','Nhanh nhẹn']]
  .filter(([key])=>Number.isFinite(hero[key]))
  .map(([key,label])=>'<span class="rc-b04-stat"><small>'+label+'</small><b>'+nlhFmt(hero[key])+'</b></span>').join('');
 const picture=src
  ?'<img class="rc-b04-primary-art" data-rc-b04-art="1" src="'+hsEsc(src)+'" alt="Tranh '+hsEsc(hero.name)+'">'
  :'<div class="rc-b04-art-missing">Chưa có minh họa đúng ID</div>';
 const roleLabel=({support:'Hỗ trợ',infantry:'Bộ binh',cavalry:'Kỵ binh',archer:'Cung binh',mage:'Mưu sĩ',tank:'Phòng thủ',warrior:'Võ tướng'})[role]||role;
 const corners=['tl','tr','bl','br'].map(c=>'<i data-corner="'+c+'"></i>').join('');
 const state=h.enabled?'Có thể chiêu mộ':status(h);
 return '<div class="rc-modal-shade rc-b04-shade"><section role="dialog" aria-modal="true" aria-label="Chi tiết '+hsEsc(hero.name)+'" class="rc-modal rc-b04-unowned" data-rc-b04-id="'+hsEsc(h.id)+'" data-rc-b04-owned="false">'+
  '<div class="rc-b04-frame" aria-hidden="true">'+corners+'</div>'+
  '<button type="button" class="rc-close rc-b04-x" data-rc-tavern-close="1" aria-label="Đóng hồ sơ">×</button>'+
  '<div class="rc-b04-art-stage">'+picture+'<div class="rc-b04-art-tag">'+hsEsc(h.faction||hero.faction||'Danh tướng')+'</div></div>'+
  '<div class="rc-b04-info">'+
   '<header class="rc-b04-header"><h2>'+hsEsc(hero.name)+'</h2><div class="rc-b04-role">'+hsEsc(roleLabel)+'</div></header>'+
   '<div class="rc-b04-scroll">'+
    '<div class="rc-b04-status" data-rc-b04-status="'+(h.enabled?'ready':'locked')+'"><strong>'+hsEsc(h.enabled?'Có thể chiêu mộ':'Chưa sở hữu')+'</strong>'+(h.enabled?'':'<span>'+hsEsc(state)+'</span>')+'</div>'+
    '<section class="rc-b04-section rc-b04-source"><h3>Nguồn chiêu mộ</h3>'+
     '<div class="rc-b04-source-card"><span class="rc-b04-route">'+hsEsc(sourceLabel)+'</span><strong data-rc-b04-gate="1">'+hsEsc(gate)+'</strong><span class="rc-b04-progress">'+hsEsc(now)+'</span></div>'+
     '<div class="rc-b04-price"><span>Chi phí</span><b data-rc-b04-price="1">'+hsEsc(price)+'</b></div></section>'+
    '<div class="rc-b04-disclosures">'+
     '<details name="b04-detail" class="rc-b04-section rc-b04-skill"><summary>Xem chiến pháp</summary><div class="rc-b04-disclosure-body">'+nlhUXSkillMarkup(h.id)+'</div></details>'+
     '<details name="b04-detail" class="rc-b04-section"><summary>Chỉ số</summary><div class="rc-b04-disclosure-body"><div class="rc-b04-stats">'+stats+'</div></div></details>'+
    '</div>'+
   '</div>'+
   '<footer class="rc-b04-actions"><button type="button" class="nlh-button rc-detail-button" data-rc-tavern-close="1">Quay lại</button>'+
    '<button type="button" class="nlh-button rc-primary" title="'+hsEsc(state+' · '+price)+'" data-nl-unified-recruit-id="'+hsEsc(h.id)+'" '+(h.enabled?'':'disabled')+'>Chiêu mộ</button></footer>'+
  '</div></section></div>';
}
function nlhRecruitPanel(){
 const all=nlhRecruitRows(),q=nlhRecruitSearchKey(nlhRecruitQuery);
 const rows=all.filter(h=>(nlhRecruitMethod==='all'||(nlhRecruitMethod==='source'?h.canonicalSource:nlhRecruitMethod==='legacy'?h.legacyRoute:nlhRecruitMethod==='guide'?h.adapter==='guide':h.method===nlhRecruitMethod))&&nlhRecruitMatchesAvailability(h)&&nlhRecruitSearchKey([h.id,h.name,h.faction].join(' ')).includes(q));
 // Exact stable-ID query has precedence over substring matches within the existing filter.
 if(q)rows.sort((a,b)=>Number(nlhRecruitSearchKey(b.id)===q)-Number(nlhRecruitSearchKey(a.id)===q));
 // Keep exact searches, method lists and paging stable. On the landing
 // list surface eligible candidates first, retaining the tutorial order.
 else if(nlhRecruitMethod==='all'&&nlhRecruitAvailability==='all'){
  const priority=h=>h.enabled?0:h.owned?2:1;
  rows.sort((a,b)=>priority(a)-priority(b));
 }
 const size=3,count=Math.max(1,Math.ceil(rows.length/size));nlhRecruitPage=Math.max(0,Math.min(count-1,nlhRecruitPage));
 const visible=rows.slice(nlhRecruitPage*size,nlhRecruitPage*size+size);
 const focus=visible.find(h=>h.id===nlhRecruitFocus)||visible.find(h=>q&&nlhRecruitSearchKey(h.id)===q)||visible.find(h=>h.enabled)||visible.find(h=>!h.owned)||visible[0];
 nlhRecruitFocus=focus?.id||'';
 const labels={all:'Tất cả',story:'Phó bản',renown:'Uy danh',tavern:'Hội đàm',tower:'Tháp Thí Luyện',voucher:'Tín Vật',arena:'Đấu Trường',guide:'Cẩm nang (chưa có đường nguồn)',source:'Điều kiện nguồn',legacy:'Đường tương thích'};
 const status=h=>h.owned?'Đã sở hữu':h.method==='voucher'&&!h.voucherReady?'Cần Tín Vật':game.silver<h.silver?'Thiếu Bạc':!h.ready?'Chưa đủ điều kiện':h.enabled?'Có thể chiêu mộ':'Tạm khóa';
 const art=h=>{const a=nlhArt(h.id);return a.portrait||a.character||a.splash||''};
 const portrait=h=>{const src=art(h);if(src)return '<img src="'+src+'" alt="'+hsEsc(h.name)+'">';return '<span class="rc-no-portrait">Chân dung đang bổ sung</span>';};
 const scene=window.__RC_UI_ASSETS__?.tavern_interior||window.__NL_PREMIUM_SCENES__?.city||'';
 const hostessArt=nlhArt('sun');
 const host=window.__RC_UI_ASSETS__?.tavern_hostess||hostessArt.character||hostessArt.splash||hostessArt.portrait||'';
 const resources=window.__NL_MOBILE_RECRUIT__?.resources?.()||{floor:0,soul:0};
 const tavernProgress=h=>h.method==='tavern'?' · '+((game.buildings.tavern||0)<1?'Cần Tửu Quán Lv 1':'Hội đàm còn '+Math.max(0,NL_A_TALK_DAILY-nlAState().talkUsed)+'/'+NL_A_TALK_DAILY):'';
 const currentBase=h=>h.mapGate?((h.sourceProgression?.ready?'Đã hoàn thành phó bản':'Chưa hoàn thành phó bản')+tavernProgress(h)):h.arenaGate?'Chỉ huy '+h.arenaGate.commander+' · Điểm đổi '+nlhFmt(h.arenaGate.credits):h.method==='voucher'?'Dùng Tín Vật trong túi đồ':h.npcGate?((h.npcGate.ready?'Đã thắng NPC':'Chưa thắng NPC')+tavernProgress(h)):h.method==='renown'&&h.realm&&String(game.nation).toUpperCase()!==h.realm?'Cần quốc gia '+(h.realm==='THUC'?'Thục':'Ngô'):h.method==='tower'?'Tầng '+nlhFmt(resources.floor)+' · Hồn tướng '+nlhFmt(resources.soul):h.method==='renown'?'Uy danh '+nlhFmt(game.prestige):h.method==='tavern'?'Hội đàm còn '+Math.max(0,NL_A_TALK_DAILY-nlAState().talkUsed)+'/'+NL_A_TALK_DAILY:'Mốc chiến dịch '+nlhStage();
 const current=h=>currentBase(h)+(h.legendary?' · '+h.legendary.steps.map(x=>(x.done?'✓ ':'○ ')+x.label).join(' · '):'');
 const cost=h=>h.arenaGate?nlhFmt(h.arenaGate.cost)+' điểm đổi Đấu Trường':h.method==='voucher'?'Tín Vật tương ứng':[h.silver?nlhFmt(h.silver)+' Bạc':null,h.soul?nlhFmt(h.soul)+' Hồn tướng':null].filter(Boolean).join(' + ')||'Miễn phí';
 const cards=visible.map(h=>{return '<button type="button" class="rc-hero-card '+(h.id===nlhRecruitFocus?'selected':'')+'" data-nl-recruit-focus="'+hsEsc(h.id)+'" data-nl-recruit-candidate="'+hsEsc(h.id)+'" title="'+hsEsc(h.name+' · '+nlhRecruitGate(h)+' · '+status(h))+'" aria-pressed="'+(h.id===nlhRecruitFocus)+'">'+'<span class="rc-card-art"><span class="rc-portrait-window">'+portrait(h)+'<span class="rc-card-faction">'+hsEsc(h.faction||'Danh tướng')+'</span></span></span><span class="rc-card-label" data-rc-hero-state="'+(h.owned?'owned':h.enabled?'ready':'locked')+'"><b>'+hsEsc(h.name)+'</b><small>'+hsEsc(status(h))+'</small></span><span class="rc-card-requirement"><b>'+hsEsc(labels[h.method]||'Chiêu mộ')+'</b><small class="rc-card-cost">'+hsEsc(cost(h))+'</small></span><span class="rc-frame-crown" aria-hidden="true"></span></button>';}).join('');
 const hero=focus?nlhHero(focus.id):null;
 const detail=focus?'<div class="rc-contract"><div class="rc-contract-summary"><b>'+hsEsc(focus.name)+'</b><span>'+hsEsc(nlhRecruitGate(focus))+'</span><span title="'+hsEsc(current(focus))+'">'+hsEsc(cost(focus))+'</span></div><button class="nlh-button rc-detail-button" data-rc-tavern-detail="1">Chi tiết</button><button class="nlh-button rc-primary" data-nl-unified-recruit-id="'+hsEsc(focus.id)+'" title="'+hsEsc(status(focus)+' · '+cost(focus))+'" '+(focus.enabled?'':'disabled')+'>Chiêu mộ</button></div>':'<p class="rc-empty">Không tìm thấy võ tướng.</p>';
 const legacyPopup=focus&&nlhTavernPopup?'<div class="rc-modal-shade"><section role="dialog" aria-modal="true" aria-label="Chi tiết võ tướng" class="rc-modal"><button class="rc-close" data-rc-tavern-close="1" aria-label="Đóng">×</button><header><small>HỒ SƠ DANH TƯỚNG</small><h2>'+hsEsc(focus.name)+'</h2></header><div class="rc-modal-body">'+'<div class="rc-modal-portrait">'+portrait(focus)+'</div><div><p>'+hsEsc(focus.faction||'Danh tướng')+' · '+hsEsc(hero.role||hero.type||'Võ tướng')+'</p><div class="rc-modal-stats">'+[['lead','Thống lĩnh'],['atk','Võ lực'],['int','Trí lực'],['def','Phòng thủ'],['agi','Nhanh nhẹn']].filter(([k])=>Number.isFinite(hero[k])).map(([k,label])=>'<span><small>'+label+'</small><b>'+nlhFmt(hero[k])+'</b></span>').join('')+'</div><p class="rc-skill-copy"><b>'+hsEsc(hero.skill||'')+'</b> '+hsEsc(hero.skillDesc||'')+'</p><dl><dt>Nguồn chiêu mộ</dt><dd>'+hsEsc(labels[focus.method]||focus.method)+'</dd><dt>Điều kiện</dt><dd>'+hsEsc(nlhRecruitGate(focus))+'</dd><dt>Hiện tại</dt><dd>'+hsEsc(current(focus))+'</dd><dt>Chi phí</dt><dd>'+hsEsc(cost(focus))+'</dd></dl>'+(focus.source?'<p class="rc-source">Cẩm nang 30/09/2026: '+hsEsc(nlhRecruitGate(focus.source))+' · '+hsEsc(cost(focus.source))+'</p>':focus.acquisition?'<p class="rc-source">Nguồn cấp đầu: '+hsEsc(focus.acquisition.access)+' · '+hsEsc(focus.arenaGate?'Đường nhận nguồn · quy đổi cấp và giá mô phỏng':String(focus.sourceProgression?.classification||'').startsWith('SIMULATED_')?'Điều kiện offline mô phỏng':focus.npcGate||focus.sourceProgression||focus.method==='voucher'?'Đã nối điều kiện nguồn':'Đường nhận hiện tại mô phỏng')+'</p>':'<p class="rc-source">Điều kiện dự án mô phỏng.</p>')+'</div></div></section></div>':'';
 const popup=focus&&nlhTavernPopup&&!focus.owned?nlhB04UnownedPopup(focus,hero,labels,status,current,cost):legacyPopup;
 const successHero=nlhRecruitSuccessId&&game.roster.includes(nlhRecruitSuccessId)?nlhHero(nlhRecruitSuccessId):null;
 const successArt=successHero?nlhArt(nlhRecruitSuccessId):null;
 const success=successHero?'<div class="rc-modal-shade rc-recruit-success-shade"><section role="dialog" aria-modal="true" aria-label="Chiêu mộ thành công" class="rc-modal rc-recruit-success rc-b06" data-rc-b06-id="'+hsEsc(nlhRecruitSuccessId)+'">'+
  '<div class="rc-b06-frame" aria-hidden="true">'+['tl','tr','bl','br'].map(k=>'<i data-corner="'+k+'"></i>').join('')+'</div>'+
  '<header><h2>Chiêu mộ thành công</h2></header>'+
  '<div class="rc-success-body"><div class="rc-b06-art">'+((successArt?.character||successArt?.portrait||successArt?.splash)?'<img src="'+hsEsc(successArt.character||successArt.portrait||successArt.splash)+'" alt="'+hsEsc(successHero.name)+'">':'<div class="rc-no-portrait">Chưa có minh họa đúng ID</div>')+'</div>'+
  '<div class="rc-b06-info"><h3>'+hsEsc(successHero.name)+'</h3><span class="rc-success-faction">'+hsEsc([successHero.faction,successHero.role||successHero.type].filter(Boolean).join(' · '))+'</span>'+
  '<div class="rc-b06-stats"><span>Cấp <b>'+nlhFmt(game.hero[nlhRecruitSuccessId]?.level||1)+'</b></span><span>Lực chiến <b>'+nlhFmt(nlhHeroStats(nlhRecruitSuccessId).power)+'</b></span></div>'+
  '<p class="rc-b06-confirm">Đã gia nhập đội ngũ · '+nlhFmt(game.roster.length)+' võ tướng</p>'+
  '<details><summary>Xem chiến pháp</summary><div class="rc-b06-skill">'+nlhUXSkillMarkup(nlhRecruitSuccessId)+'</div></details></div></div>'+
  '<footer><button class="nlh-button rc-detail-button" data-rc-recruit-success-close="1">Tiếp tục chiêu mộ</button><button class="nlh-button rc-primary" data-rc-recruit-success-profile="1">Xem hồ sơ</button></footer></section></div>':'';

 return '<section class="rc-tavern" data-nl-unified-recruit="1"'+(scene?' style="--rc-scene:url(\''+scene+'\')"':'')+'><div class="rc-tavern-host"><header><small>CHIÊU HIỀN NẠP SĨ</small><h2>Tửu Quán</h2></header>'+(host?'<img class="rc-host-art" src="'+host+'" alt="Tranh minh họa tửu quán">':'')+'<div class="rc-host-caption">'+(all.some(h=>h.enabled)?nlhFmt(all.filter(h=>h.enabled).length)+' võ tướng có thể chiêu mộ ngay':'Chọn võ tướng để xem điều kiện chiêu mộ.')+'</div></div><div class="rc-tavern-main"><header class="rc-tavern-top"><button type="button" class="nlh-system-button rc-return-hero" data-nlh-action="system" data-nlh-target="hero">‹ Võ Tướng</button><button class="rc-detail-button nlh-button" data-rc-tavern-menu="1" aria-expanded="'+rcTavernMenu+'">Phát triển tướng</button><div><small>Bạc hiện có</small><b>'+nlhFmt(game.silver)+'</b></div><div><small>Võ tướng sở hữu</small><b>'+game.roster.length+'</b></div></header><div class="rc-tavern-filters"><select aria-label="Cách chiêu mộ" data-nl-recruit-method>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(nlhRecruitMethod===k?'selected':'')+'>'+v+'</option>').join('')+'</select><select aria-label="Trạng thái chiêu mộ" data-nl-recruit-availability>'+Object.entries(NLH_RECRUIT_AVAILABILITY).map(([k,v])=>'<option value="'+k+'" '+(nlhRecruitAvailability===k?'selected':'')+'>'+v+'</option>').join('')+'</select><input aria-label="Tìm võ tướng" data-nl-recruit-query placeholder="Tên, phe hoặc ID" value="'+hsEsc(nlhRecruitQuery)+'"><button class="nlh-button rc-detail-button" data-nl-recruit-search="1">Tìm</button></div><div class="rc-tavern-cards">'+cards+'</div><div class="rc-pagination"><button class="nlh-button rc-detail-button" aria-label="Trang danh tướng trước" data-nl-recruit-page="-1" '+(nlhRecruitPage===0?'disabled':'')+'>‹</button><span>'+(nlhRecruitPage+1)+' / '+count+' · '+rows.length+' danh tướng</span><button class="nlh-button rc-detail-button" aria-label="Trang danh tướng tiếp" data-nl-recruit-page="1" '+(nlhRecruitPage>=count-1?'disabled':'')+'>›</button></div>'+detail+'</div>'+popup+success+'</section>';

}
function nlhRecruitSubmit(id){
 const h=nlhRecruitRows().find(x=>x.id===id);
 if(!h?.enabled)return false;
 if(h.adapter==='source')return window.__NL_MOBILE_RECRUIT__?.sourceRecruit(id)||false;
 if(h.adapter==='guide')return window.__NL_MOBILE_RECRUIT__?.guideRecruit(id)||false;
 if(h.adapter==='classic')return nlARecruitHero(id);
 if(h.adapter==='hero207')return nlHero207Recruit(id);
 return window.__NL_MOBILE_RECRUIT__?.recruit(id)||false;
}
document.addEventListener('change',e=>{
 const method=e.target.matches?.('[data-nl-recruit-method]'),availability=e.target.matches?.('[data-nl-recruit-availability]');
 if(method||availability){
  if(method)nlhRecruitMethod=e.target.value;
  if(availability&&Object.hasOwn(NLH_RECRUIT_AVAILABILITY,e.target.value))nlhRecruitAvailability=e.target.value;
  nlhRecruitQuery=e.target.closest('[data-nl-unified-recruit]')?.querySelector('[data-nl-recruit-query]')?.value??nlhRecruitQuery;
  nlhRecruitPage=0;nlhTavernPopup=false;render();
 }
});
// Never replace the ancestor DOM in a search input's blur/change handler:
// native render may already be removing that focused input.
function nlhApplyRecruitSearch(el){
 if(!el)return;
 const q=nlhRecruitSearchKey(el.value),exact=q&&nlhRecruitRows().some(h=>nlhRecruitSearchKey(h.id)===q);
 // Exact ID lookup searches every identity; name/faction searches retain filters.
 if(exact){nlhRecruitMethod='all';nlhRecruitAvailability='all';}
 nlhRecruitQuery=el.value;nlhRecruitPage=0;nlhRecruitFocus='';nlhTavernPopup=false;render();
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches?.('[data-nl-recruit-query]')){
  e.preventDefault();nlhApplyRecruitSearch(e.target);
 }
});
document.addEventListener('click',e=>{
 const focus=e.target.closest?.('[data-nl-recruit-focus]');
 if(focus){nlhRecruitFocus=focus.dataset.nlRecruitFocus;nlhTavernPopup=true;render();return;}
 if(e.target.closest?.('[data-rc-tavern-menu]')){rcTavernMenu=!rcTavernMenu;render();return;}
 if(e.target.closest?.('[data-rc-tavern-detail]')){nlhTavernPopup=true;render();return;}
 if(e.target.closest?.('[data-rc-tavern-close]')){const id=nlhRecruitFocus;nlhTavernPopup=false;render();[...document.querySelectorAll('[data-nl-recruit-focus]')].find(b=>b.dataset.nlRecruitFocus===id)?.focus({preventScroll:true});return;}
 if(e.target.closest?.('[data-rc-recruit-success-close]')){nlhRecruitSuccessId='';render();return;}
 if(e.target.closest?.('[data-rc-recruit-success-profile]')){const id=nlhRecruitSuccessId;nlhRecruitSuccessId='';if(id){const state=nlhsState();state.selectedHero=id;state.selectedSystem='hero';save();render();}return;}
 const b=e.target.closest?.('[data-nl-unified-recruit-id],[data-nl-recruit-page],[data-nl-recruit-search]');
 if(!b||b.disabled)return;
 if(b.hasAttribute('data-nl-recruit-search'))nlhApplyRecruitSearch(b.closest('[data-nl-unified-recruit]')?.querySelector('[data-nl-recruit-query]'));
 else if(b.hasAttribute('data-nl-recruit-page')){nlhRecruitPage+=Number(b.dataset.nlRecruitPage);nlhTavernPopup=false;render();}
 else {
   const id=b.dataset.nlUnifiedRecruitId;nlhTavernPopup=false;
   if(nlhRecruitSubmit(id)&&game.roster.includes(id)){
     // Show the confirmation only after the native Save v5 grant settles.
     nlhRecruitSuccessId=id;
     const s=nlhsState();s.selectedHero=id;s.selectedSystem='recruit';save();render();
   }
 }
});
// Open the existing native UI for the next guide action; no recruit/train transaction here.
window.__NL_GUIDE_HERO_FEATURES__=()=>{
 const ds=game.heroDevelopment?.heroes||{},rows=Object.values(ds),received=game.heroDevelopment?.receipts||[];
 return ['commander','specialWeapon','inheritance','destiny','awakening'].map(id=>{
  const def=SYS[id],gate=def?.unlock?.campaignClears||0;
  const done=rows.some(h=>id==='commander'?h.commanderLevel>0:id==='specialWeapon'?h.weaponLevel>0||h.mobileBuild?.weapon>0:id==='inheritance'?h.inheritanceLevel>0:id==='destiny'?h.destinyLevel>0||Object.values(h.mobileBuild?.ranks||{}).some(x=>x>0):h.awakening?.orange||h.awakening?.gold)||received.some(r=>String(r.system||'').startsWith(id));
  return {id,name:def?.label||id,done,blocked:nlhStage()<gate?'Mốc mở hiện tại '+gate+' chiến thắng':'',desc:'Điều kiện cấp tướng, nguyên liệu và nguồn riêng vẫn kiểm tra tại hệ thống gốc.'};
 });
};
window.__NL_GUIDE_TRAINING_READY__=()=>{
 const ids=(game.slots||[]).filter(id=>id&&game.hero[id]),id=ids.includes('zhao')?'zhao':ids[0];
 if(!id)return false;
 const q=nlhTrainQuote(id);
 return game.hero[id].level<q.cap&&Object.entries(q.cost).every(([key,v])=>(Number(key==='merit'?game.nlClassicA?.merit:game[key])||0)>=v);
};
window.__NL_PLAYER_GUIDE_HERO__=(kind,requestedHero)=>{
 if(battle)return false;
 if(kind==='recruit'){
  const row=nlhRecruitRows().find(r=>r.id==='zhao'&&r.enabled);if(!row)return false;
  nlhRecruitQuery='zhao';nlhRecruitPage=0;nlhRecruitMethod='all';nlhRecruitAvailability='all';nlhRecruitFocus='zhao';
  rcTavernMenu=false;nlhTavernPopup=true;nlhRecruitSuccessId='';
  tab='heroes';nlhsState().selectedSystem='recruit';save();render();return true;
 }
 if(kind==='tavern'){tab='heroes';nlhRecruitQuery='';nlhRecruitMethod='all';nlhRecruitAvailability='all';nlhRecruitPage=0;nlhSelectSystem('recruit');return true;}
 if(['training','troops','commander','specialWeapon','inheritance','destiny','awakening','equipment','hero'].includes(kind)){
  const id=nlhOwned(requestedHero)?requestedHero:game.slots.find(h=>h&&game.hero[h]&&h==='zhao')||game.slots.find(h=>h&&game.hero[h])||game.roster.find(nlhOwned);if(!id)return false;
  tab='heroes';nlhsState().selectedHero=id;nlhSelectSystem(kind);return true;
 }
 return false;
};
if(window.__P2_ENABLE_QA__)window.__NL_UNIFIED_RECRUIT_QA__=Object.freeze({rows:nlhRecruitRows,recruit:nlhRecruitSubmit});

function nlhSystemBody(system,id,stats=null){
 const h=nlhHero(id),raw=game.hero?.[id]||{},d=stats||(system==='hero'?nlhHeroStats(id):{level:raw.level||1,xp:raw.xp||0,troops:raw.troops||0}),state=nlhsState(),dev=nlhsHero(id),skill=SYS[system];
 if(system==='hero'){
  const troop=nlhCurrentTroop(id),levelCap=nlhHeroCap(id),train=nlhTrainQuote(id);
  const mobile=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.skill(id):null;
  const quality=typeof nlMobileHeroApi!=='undefined'?nlMobileHeroApi?.quality(id)?.growth?.qn:null;
  const skill=nlhUXSkillReadout(id),skillName=skill.name;
  const gear=game.gear?.[id]||{};
  const slots=Object.entries(SLOT_NAME||{}).map(([slot,label])=>{const uid=slot==='banner'?(gear.artifact??gear.banner):gear[slot],item=(game.items||[]).find(x=>uid!=null&&String(x.uid)===String(uid)),base=item&&EQUIPMENT[item.base],art=base&&window.__NL_ITEM_ART__?.equipmentBinding(base,item.base),name=base?.name||'Trống',level=item?Math.max(1,Number(item.lv)||1):0;return {slot,label,item,base,art,name,level};});
  const gearCount=slots.filter(x=>x.item&&x.base).length;
  const gearSlots=slots.map(({slot,label,item,base,art,name,level})=>'<button type="button" class="nlh-hero-gear-slot" data-gear-slot="'+hsEsc(slot)+'" data-nlh-action="system" data-nlh-target="equipment" aria-label="'+hsEsc(label+': '+name)+'" title="'+hsEsc(label+': '+name+(item?' · Cường hóa '+level+' · '+(base.rarity||''):'') )+'">'+(art?.src?'<img src="'+art.src+'" alt="'+hsEsc(name)+'" data-art-item-id="'+hsEsc(item.base)+'" data-art-binding="'+hsEsc(art.binding)+'">':'<span class="nlh-hero-gear-mark" aria-hidden="true">'+nlhGlyph('equipment')+'</span>')+'<small>'+hsEsc(label)+'</small><b>'+hsEsc(name)+'</b><em>'+hsEsc(item?('+'+level+' · '+(base.rarity||'Trang bị')):'Chưa mặc')+'</em></button>').join('');
  const gearPreview='<section class="nlh-hero-gear-preview"><header><b>TRANG BỊ ĐANG MẶC</b><span>'+nlhFmt(gearCount)+' / '+nlhFmt(slots.length)+' ô</span><button type="button" data-nlh-action="system" data-nlh-target="equipment">Thay đồ</button></header><div class="nlh-hero-gear-grid">'+gearSlots+'</div></section>';
  const marks={lead:'lead',war:'strength',int:'intel',atk:'physical',catk:'tactic',matk:'magic',def:'physicalDef',tdef:'tacticDef',mdef:'magicDef'};
  const stat=(label,value,key)=>'<div class="nlh-hero-stat" data-hero-stat="'+key+'" title="'+hsEsc(label+' · '+value)+'"><small><img alt="" width="16" height="16" style="vertical-align:middle;margin-right:3px" src="'+window.__NL_C6__.icons['TIP_'+marks[key]]+'">'+label+'</small><b>'+hsEsc(String(value))+'</b></div>';
  const trainCost=nlhCostText(train.cost,{}),need=Math.max(1,d.level*90),xp=Math.max(0,d.xp||0);
  return '<div class="nlh-hero-overview" data-nlh-hero-summary="'+hsEsc(id)+'"><div class="nlh-section-head"><span>'+hsEsc(h.name)+'</span><span class="nlh-status">'+hsEsc(quality||h.rarity||h.grade||'Võ tướng')+'</span></div>'+
   '<div class="nlh-hero-power"><div><small>LỰC CHIẾN</small><strong>'+nlhFmt(d.power)+'</strong></div><span>Cấp '+d.level+'/'+levelCap+' · '+hsEsc(nlhDeployTroopName(id))+'</span></div>'+
   '<div class="nlh-overview-meta"><span>Quân <b>'+nlhFmt(d.troops)+'</b></span><span>Binh lực <b>'+nlhFmt(d.combat.maxHp)+'</b></span><span>Tốc <b>'+nlhFmt(d.combat.speed)+'</b></span><span>KN <b>'+nlhFmt(xp)+'/'+nlhFmt(need)+'</b></span></div>'+
   '<div class="nlh-hero-stat-grid">'+stat('Chỉ Huy',nlhFmt(d.lead),'lead')+stat('Võ Lực',nlhFmt(d.atk),'war')+stat('Trí Lực',nlhFmt(d.int),'int')+stat('Vật Công',nlhFmt(d.combat.atk),'atk')+stat('Pháp Công',nlhFmt(d.combat.catk),'catk')+stat('Mưu Công',nlhFmt(d.combat.matk),'matk')+stat('Vật Phòng',nlhFmt(d.combat.def),'def')+stat('Pháp Phòng',nlhFmt(d.combat.tdef),'tdef')+stat('Mưu Phòng',nlhFmt(d.combat.mdef),'mdef')+'</div>'+
   '<section class="nlh-overview-skill" aria-label="Chiến pháp '+hsEsc(skillName)+'"><div class="rc-b05-entry"><div><b>'+hsEsc(skillName)+'</b>'+(skill.mechanics?'<div class="rc-skill-effect">'+hsEsc(skill.mechanics)+'</div>':'')+'</div><button type="button" class="nlh-button" data-nlh-action="skillDetail" title="Xem hiệu lực và điều kiện phát triển">Chi tiết</button></div><div class="rc-training-quote">'+(d.level>=levelCap?'Đã đạt giới hạn cấp':(nlhCanPay(train.cost,{})?'Huấn luyện một lần':'Chưa đủ để huấn luyện')+' · '+hsEsc(trainCost))+'</div></section>'+gearPreview+
   '<div class="nlh-hero-actions"><button class="nlh-button" data-nlh-action="trainBatch" data-nlh-count="1" title="'+hsEsc('Chi phí: '+trainCost)+'" aria-label="'+hsEsc('Huấn luyện · '+trainCost)+'" '+(d.level>=levelCap||battle||!nlhCanPay(train.cost,{})?'disabled':'')+'>Huấn luyện</button><button class="nlh-button secondary" data-nlh-action="system" data-nlh-target="troops">Binh chủng</button><button class="nlh-button secondary" data-nlh-action="system" data-nlh-target="awakening">Giác ngộ</button><button class="nlh-button secondary" data-tab="formation">Bày trận</button></div></div>';
 }
 if(system==='training'){
 const q=nlhTrainQuote(id),need=Math.max(1,d.level*90),xp=d.xp||0;
 const wallet={silver:game.silver,merit:game.nlClassicA?.merit||0};
 const controls=[1,5,10].map(n=>{const p=nlhUXTrainProjection(q,raw,wallet,n),price=p.count?nlhCostText(p.spent,{}):'Không đủ điều kiện',maxPrice=nlhCostText(Object.fromEntries(Object.entries(q.cost).map(([k,v])=>[k,v*n])),{});return '<div class="rc-c01-choice"><button class="nlh-button nlh-training-option" data-nlh-action="trainBatch" data-nlh-count="'+n+'" data-vt-train-count="'+p.count+'" data-vt-train-level="'+p.level+'" title="'+hsEsc('Tối đa '+maxPrice+' · '+p.count+' lượt · '+p.gained+' EXP')+'" '+(d.level>=q.cap||battle||!nlhCanPay(q.cost,{})?'disabled':'')+'><b>Luyện ×'+n+'</b></button><span class="rc-c01-price">'+hsEsc(price)+'</span><small class="rc-c01-result">'+(p.count?hsEsc((p.count<n?p.count+'/'+n+' lượt · ':'')+'Cấp '+p.level+' · +'+nlhFmt(p.gained)+' EXP'):'—')+'</small></div>';}).join('');
 return '<div class="nlh-section-head"><span>Huấn luyện · '+hsEsc(h.name)+'</span><span class="nlh-status">Cấp '+d.level+'/'+q.cap+'</span></div>'+nlhProgress(xp,need,d.level>=q.cap?'Đã đạt giới hạn':'Kinh nghiệm tới cấp '+(d.level+1),d.level>=q.cap?100:xp/need*100)+'<div class="nlh-facts"><div class="nlh-fact"><small>EXP mỗi lượt</small><b>+'+nlhFmt(q.xp)+'</b></div><div class="nlh-fact"><small>Bạc hiện có</small><b>'+nlhFmt(game.silver)+'</b></div></div><div class="nlh-training-options">'+controls+'</div><div class="nlh-action-row"><button class="nlh-button secondary" data-nlh-action="growthRoute">Dưỡng tướng</button></div><details class="rc-c-info"><summary>Quy tắc huấn luyện</summary><p>Tự dừng khi đạt giới hạn cấp hoặc thiếu tài nguyên. Phí dự kiến theo số lượt thực hiện được; phí tối đa trong tooltip. Đột phá / chuyển sinh tại Thành trì · thông số mô phỏng.</p></details>';
 }
 if(system==='troops'&&typeof window.__NL_HERO_TROOP_VIEW__==='function')return window.__NL_HERO_TROOP_VIEW__(id);
 if(system==='troops'){const troop=nlhCurrentTroop(id);return '<div class="nlh-section-head"><span>Binh Chủng · '+hsEsc(h.name)+'</span><span class="nlh-status">Bậc '+troop.tier+'</span></div><h3 class="nlh-section-title">'+hsEsc(troop.name)+'</h3><p class="nlh-copy">'+hsEsc(troop.description||'')+' · '+hsEsc(troop.kind)+'. Một võ tướng vẫn là một đơn vị logic; lính đi theo chỉ là sprite trình diễn.</p><div class="nlh-facts"><div class="nlh-fact"><small>CẤP DOANH TRẠI</small><b>'+nlhFmt(game.buildings?.barracks||1)+'</b></div><div class="nlh-fact"><small>QUÂN SỐ TƯỚNG</small><b>'+nlhFmt(d.troops)+'</b></div></div><p class="nlh-copy">Kho tham chiếu: 55 quân chủng Ngọa Long WEB; 25 ID và 18 nhánh tiến hóa của dự án. Hệ số chiến đấu chưa xác minh đều gắn SIMULATED.</p><button class="nlh-button" data-tab="barracks">Mở Doanh Trại · chọn quân chủng</button>';}
 if(system==='commander'){const legacy='<div class="nlh-section-head"><span>Chỉ huy cá nhân · '+hsEsc(h.name)+'</span><span class="nlh-status">'+hsEsc(nlhGateText(system))+'</span></div>'+nlhQuotePanel(system,id,dev.commanderLevel,skill.maxLevel,'Mỗi cấp: +1,2% Công/Thủ và +1 Tốc.')+'<p class="nlh-source-note">Cần vượt 6 ải, Binh Thư Thống Soái và tài nguyên. Thiết kế mô phỏng.</p>';return typeof window.__NL_PREMIUM_ELITE_VIEW__==='function'?window.__NL_PREMIUM_ELITE_VIEW__(legacy,id):legacy;}
 if(system==='specialWeapon'&&nlhSourceWeapon(id))return nlhSourcePanel(id,'weapon');
 if(system==='specialWeapon')return '<div class="nlh-section-head"><span>Vũ Khí Đặc Biệt · '+hsEsc(h.name)+'</span><span class="nlh-status">'+hsEsc(nlhGateText(system))+'</span></div><h3 class="nlh-section-title">'+hsEsc(({guan:'Thanh Long Yển Nguyệt Đao',zhao:'Long Đảm Lượng Ngân Thương',zhang:'Trượng Bát Xà Mâu',cao:'Ỷ Thiên Kiếm',liu:'Song Cổ Kiếm',lu:'Phương Thiên Họa Kích','wiki-mobile-hero-083':'Bạch Vũ Phiến'})[id]||'Bảo Binh Bản Mệnh')+'</h3><p class="nlh-copy">Vũ khí riêng gắn theo ID tướng, tăng Vật Công, Pháp Công (Chiến pháp) và Mưu Công (Kế sách) đồng thời. SIMULATED; không chiếm ô trang bị thường.</p>'+nlhQuotePanel(system,id,dev.weaponLevel,skill.maxLevel,'Mỗi cấp: +2,5% Công và hiệu lực Chiến/Mưu Công.')+'<p class="nlh-source-note">Mở sau ải 8; Tinh Thiết Đặc Vũ và phí nâng cấp đều là dữ liệu dự án.</p>';
 if(system==='inheritance')return nlhC06Panel(id);
 if(system==='destiny')return nlhC07Panel(id);
 if(system==='equipment'){
  const skill=nlhUXSkillReadout(id),hint='<details class="nlh-ux-gear-guide"><summary>Chỉ số liên quan tới chiến pháp</summary><p>'+hsEsc(skill.name)+' · '+hsEsc(skill.axis||'Xem hiệu ứng thực tế')+'. So sánh công/thủ, dẫn binh trước khi trang bị; không tự chọn đồ.</p></details>';
  return typeof window.__NL_HERO_EQUIPMENT_VIEW__==='function'?hint+window.__NL_HERO_EQUIPMENT_VIEW__(id):'<div class="nlh-section-head"><span>Trang Bị · '+hsEsc(h.name)+'</span><span class="nlh-status">'+Object.values(game.gear?.[id]||{}).filter(Boolean).length+'/7 ô</span></div><p class="nlh-copy">Kho trang bị đang tải.</p>';
 }
 if(system==='formation'){
  const f=FORMATIONS?.[game.formation]||{};return '<div class="nlh-section-head"><span>Trận Pháp · '+hsEsc(h.name)+'</span><span class="nlh-status">'+game.slots.filter(Boolean).length+'/5 tướng</span></div><h3 class="nlh-section-title">'+hsEsc(f.name||game.formation)+'</h3><p class="nlh-copy">'+hsEsc(f.desc||'')+' · chỉ số hiện tại: Công '+Math.round((f.atk||0)*100)+'% · Thủ '+Math.round((f.def||0)*100)+'% · Mưu '+Math.round((f.int||0)*100)+'%.</p><div class="nlh-facts"><div class="nlh-fact"><small>TRẬN PHÁP NỀN ĐANG CHẠY</small><b>10 ID tương thích</b></div><div class="nlh-fact"><small>PRESET CHIẾN THUẬT DỰ ÁN</small><b>24 phương án</b></div></div><button class="nlh-button" data-tab="formation">Mở bàn Bày Trận</button><p class="nlh-source-note">Đây là hệ thống nền được giữ tương thích Save; chưa khẳng định cùng cơ chế Mobile. Giao diện không nhân đôi hiệu ứng.</p>';
 }
 if(system==='rewards'){
  const cleared=Math.min(28,Math.max(0,nlhStage())),done=cleared>=28,next=cleared+1,recent=done?{}:NL_HS.firstClearMaterialRewards[String(next)]||{};
  const milestones=Array.from({length:28},(_,i)=>i+1).map(n=>'<div class="rc-c05-milestone" data-c05-milestone="'+n+'" data-c05-passed="'+(n<=cleared?'1':'0')+'"><b>Ải '+n+'</b><span>'+(n<=cleared?'Đã qua mốc':'Chưa qua mốc')+'</span>'+nlhMaterials(NL_HS.firstClearMaterialRewards[String(n)]||{})+'</div>').join('');
  return '<div class="nlh-section-head"><span>Thưởng phát triển</span><span class="nlh-status">'+cleared+'/28</span></div>'+nlhProgress(cleared,28,'Mốc chiến dịch',cleared/28*100)+'<section class="rc-c05-next"><h3 class="nlh-section-title">'+(done?'Đã hoàn thành 28 mốc':'Mốc tiếp theo · Ải '+next)+'</h3>'+nlhMaterials(recent)+'<button class="nlh-button" data-tab="quests">Xem nhiệm vụ</button></section><details class="rc-c-info"><summary>28 mốc chiến dịch</summary><div class="rc-c05-milestones">'+milestones+'</div><p>Vật liệu thưởng lần đầu theo mốc; số lượng là mô phỏng.</p></details><details class="rc-c-info"><summary>Đổi vật liệu</summary>'+nlhMaterialShopPanel()+'</details>';
 }
 if(system==='recruit'){
  return nlhRecruitPanel();
 }
 if(system==='awakening'){
  const mobile=nlhMobileAwakeningPanel(id);if(mobile)return mobile;
  const orange=dev.awakening.orange,gold=dev.awakening.gold,lv=game.hero?.[id]?.level||1,opened=nlhIsOpen('awakening');return '<div class="nlh-section-head"><span>Giác Ngộ · '+hsEsc(h.name)+'</span><span class="nlh-status">'+Number(orange+gold)+'/2</span></div><h3 class="nlh-section-title">Giác Ngộ và tiến hóa cao cấp</h3><p class="nlh-copy">Wiki Mobile xác nhận mở hệ Cam ở cấp Thành Chính 300, Vàng ở 380; vật liệu Vàng có ba tên bên dưới. Điều kiện từng tướng và số lượng không được nguồn xác nhận.</p><div class="nlh-feature-panel"><b class="nlh-feature-title">Giác Ngộ Cam · '+(orange?'Đã đạt':'Cấp '+lv+' · cần 20')+'</b><p class="nlh-copy">Dự án: mở sau ải 16 · +6% Công, +5% Binh · cần Tinh Phách Giác Ngộ ×1, 6.000 Bạc, 250 Chiến công.</p><button class="nlh-button" data-nlh-action="awakening" data-nlh-stage="orange" '+(!opened||orange||nlhStage()<16||lv<20||!nlhCanPay(nlhCurrency(1,'awakening-orange'),nlhMaterialCost(1,'awakening-orange'))||battle?'disabled':'')+'>'+(orange?'Đã Giác Ngộ Cam':!opened?'Mở sau ải 16':'Kích hoạt Cam')+'</button></div><div class="nlh-feature-panel"><b class="nlh-feature-title">Giác Ngộ Vàng · '+(gold?'Đã đạt':'Cấp '+lv+' · cần 30')+'</b><p class="nlh-copy">Dự án: cần Cam, vượt ải 22 · +8% Công/Thủ/Mưu · chi phí SIMULATED.</p><button class="nlh-button" data-nlh-action="awakening" data-nlh-stage="gold" '+(!orange||gold||nlhStage()<22||lv<30||!nlhCanPay(nlhCurrency(1,'awakening-gold'),nlhMaterialCost(1,'awakening-gold'))||battle?'disabled':'')+'>'+(gold?'Đã Giác Ngộ Vàng':!orange?'Cần Cam trước':'Kích hoạt Vàng')+'</button></div><p class="nlh-source-note">Ngưỡng Mobile chính thức khác với mốc chiến dịch mô phỏng. Tên vật liệu Vàng: Quỳnh Tương, Xích Quả, Hoàng Trung Lý; số lượng áp dụng là dự án thiết kế.</p>'+nlhEndgamePanel(id);
 }
 return '<div class="nlh-section-head"><span>'+hsEsc(skill?.label||system)+'</span></div>';
}
function renderNlhHeroScreen(){
 const s=nlhsState(),heroId=nlhOwned(s.selectedHero)?s.selectedHero:(game.roster.find(nlhOwned)||'liu'),system=PICKABLE.includes(s.selectedSystem)?s.selectedSystem:'hero';
 const stats=['hero','training','awakening'].includes(system)?nlhHeroStats(heroId):null;
 return '<div class="nlh-root e04-hero-screen" data-nlh-screen="1" data-premium-system="'+system+'" data-hero-id="'+hsEsc(heroId)+'" data-hero-name="'+hsEsc(nlhHero(heroId).name)+'" data-rc-tavern-menu-open="'+(system==='recruit'&&rcTavernMenu?'yes':'no')+'">'+nlhRoster(heroId)+'<main class="nlh-main">'+(['commander','recruit'].includes(system)?'':nlhPremiumStage(system,heroId,stats))+'<div class="nlh-detail"><section class="nlh-main-body" data-nlh-system-body="'+system+'">'+nlhSystemBody(system,heroId,stats)+(['specialWeapon','inheritance','destiny','awakening','rewards'].includes(system)&&system!=='inheritance'&&system!=='destiny'&&!(system==='specialWeapon'&&nlhSourceWeapon(heroId))?'<details class="nlh-material-drawer"><summary>Nguyên liệu đang có</summary>'+nlhMaterialsBar()+'</details>':'')+'</section><div class="nlh-detail-pager" aria-label="Trang chi tiết"><button data-nlh-page="prev" aria-label="Trang trước">‹</button><span></span><button data-nlh-page="next" aria-label="Trang sau">›</button></div></div></main>'+nlhSystemMenu(system,heroId)+'</div>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-nlh-action]');if(!b||b.disabled)return;const action=b.dataset.nlhAction;
 if(action==='hero')nlhSelectHero(b.dataset.nlhHero);
 else if(action==='rosterFilter'){const input=b.closest('.nlh-roster')?.querySelector('[data-nlh-roster-query]');nlhRosterQuery=String(input?.value||'').trim();nlhRosterPage=0;render();}
 else if(action==='rosterPage'){const pages=Math.max(1,Math.ceil(nlhRosterList().length/NLH_ROSTER_PAGE_SIZE));nlhRosterPage=Math.max(0,Math.min(pages-1,nlhRosterPage+(b.dataset.nlhPage==='next'?1:-1)));render();}
 else if(action==='system')nlhSelectSystem(b.dataset.nlhTarget);
 else if(action==='growthRoute')window.__NL_HERO_GROWTH_ROUTE__?.(nlhsState().selectedHero);
 else if(action==='upgrade')nlhUpgrade(b.dataset.nlhSystem,nlhsState().selectedHero);
 else if(action==='destiny')nlhPickDestiny(b.dataset.nlhDestiny,nlhsState().selectedHero);
 else if(action==='awakening')nlhUpgrade('awakening',nlhsState().selectedHero,b.dataset.nlhStage);
 else if(action==='trainBatch')nlhTrainBatch(nlhsState().selectedHero,Number(b.dataset.nlhCount));
 else if(action==='skillDetail')nlhB05Open(nlhsState().selectedHero);
 else if(action==='skillUpgrade')nlhSkillUpgrade(nlhsState().selectedHero);
 else if(action==='ancient')nlhAncientUpgrade(nlhsState().selectedHero);
 else if(action==='illusion')nlhIllusionChoose(nlhsState().selectedHero,b.dataset.nlhMode);
 else if(action==='sourceUpgrade')nlhSourceUpgrade(nlhsState().selectedHero,b.dataset.nlhKind,b.dataset.nlhName);
 else if(action==='sourceEquip')nlhSourceEquip(nlhsState().selectedHero,b.dataset.nlhName);
 else if(action==='c07Focus'){const id=nlhsState().selectedHero;if(nlhSourceOptions(id).some(x=>x.name===b.dataset.nlhName)){nlhC07Preview.set(id,b.dataset.nlhName);render();}}
 else if(action==='materialBuy')nlhMaterialBuy(b.dataset.nlhMaterial);
 else if(action==='mobileSupply')nlMobileHeroApi.claimSupply(nlhsState().selectedHero);
 else if(action==='mobileAwaken'){const id=nlhsState().selectedHero;if(nlMobileHeroApi.awaken(id))requestAnimationFrame(()=>nlhAwakeningFx(id));}
 else if(action==='developmentReset'){const id=nlhsState().selectedHero,token=b.dataset.nlhMode,q=nlItemConsumableApi.heroDevelopmentRefundQuote(game,id,token);if(!battle&&q&&window.confirm('Hạ chức '+q.plan.length+' nhóm có đủ chứng từ và hoàn trả '+q.rate+'%?')){const nonce=nlItemHydrate().actionNonce+1;nlItemApply(nlItemConsumableApi.resetHeroDevelopment(game,id,token,'nli:ui:'+nonce),{actionNonce:nonce});}}
 else if(action==='mobileReset'){const id=nlhsState().selectedHero,kind=b.dataset.nlhMode,q=nlMobileHeroApi.resetQuote(id,kind);if(q&&window.confirm('Hạ phẩm chất '+q.from+' về '+q.to+' và dùng một lệnh?'))nlMobileHeroApi.reset(id,kind);}
 else if(action==='artMode')nlhSetArtMode(nlhsState().selectedHero,b.dataset.nlhMode);
});

/* One battlefield, full viewport; reuse native buttons and replay state. */
let detailKey='',detailScroll=0,detailPending=false;
function bindPremiumDetail(){
 detailPending=false;
 const body=document.querySelector('.nlh-main-body'),pager=document.querySelector('.nlh-detail-pager');if(!body||!pager)return;
 const key=(game.heroDevelopment?.selectedHero||'')+':'+body.dataset.nlhSystemBody;
 if(key!==detailKey){detailKey=key;detailScroll=0;}
 body.scrollTop=detailScroll;
 const refresh=()=>{const height=Math.max(1,body.clientHeight),total=Math.max(1,Math.ceil(body.scrollHeight/height)),atEnd=body.scrollTop+height>=body.scrollHeight-3,page=atEnd?total:Math.min(total,1+Math.floor((body.scrollTop+2)/height));pager.hidden=total<=1;pager.querySelector('span').textContent='Trang '+page+'/'+total;pager.querySelector('[data-nlh-page="prev"]').disabled=body.scrollTop<=2;pager.querySelector('[data-nlh-page="next"]').disabled=atEnd;};
 if(!body.dataset.premiumPagerBound){body.dataset.premiumPagerBound='1';body.addEventListener('scroll',()=>{detailScroll=body.scrollTop;refresh()},{passive:true});}
 refresh();
}
function schedulePremiumDetail(){if(detailPending||typeof requestAnimationFrame!=='function')return;detailPending=true;if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('hero-detail',60,bindPremiumDetail);else requestAnimationFrame(bindPremiumDetail);}
const premiumView=document.getElementById('view');if(premiumView&&typeof MutationObserver==='function'){new MutationObserver(schedulePremiumDetail).observe(premiumView,{childList:true});if(typeof window.addEventListener==='function')window.addEventListener('resize',schedulePremiumDetail);schedulePremiumDetail();}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-nlh-page]');if(!b||b.disabled)return;const body=b.closest('.nlh-detail')?.querySelector('.nlh-main-body');if(body){body.scrollTop+=(b.dataset.nlhPage==='next'?1:-1)*Math.max(1,body.clientHeight-24);detailScroll=body.scrollTop;schedulePremiumDetail();}});
let e04BattleDetails=false;
function bindE04BattleDetails(root){
 const head=root.querySelector('.battle-head');if(!head)return;
 root.classList.toggle('e04-battle-details-open',e04BattleDetails);
 let button=head.querySelector('.e04-battle-details-toggle');if(!button){button=document.createElement('button');button.type='button';button.className='e04-battle-details-toggle';head.append(button);button.addEventListener('click',()=>{e04BattleDetails=!e04BattleDetails;bindE04BattleDetails(root);});}
 button.textContent=e04BattleDetails?'Ẩn quân tình':'Quân tình';button.setAttribute('aria-expanded',String(e04BattleDetails));
}
function nlhBattlePortraitId(u,enemy){
 const exact=String(u?.id||'');
 if(window.__NL_HERO_PORTRAIT__(exact))return exact;
 const source=u?.nlMobileSource;
 // NL_CONTENT_C is the canonical top-level projection. MOBILE_HERO_SOURCE
 // is private to the Content C closure and is not visible in this module.
 const heroSource=typeof NL_CONTENT_C!=='undefined'?NL_CONTENT_C.mobileHeroSource:null;
 // Generated NPC combat IDs are slot IDs, not hero identities. Only exact
 // source-backed NPC names with an unambiguous source ID may resolve art.
 if(!enemy||source?.adapter!=='SOURCE_EXACT_WITH_P2_ADAPTER'||!/^wiki-m\d+-ai\d+$/.test(String(source.npcId||''))||!heroSource)return exact;
 const normalize=v=>String(v||'').normalize('NFC').trim();
 const name=normalize(u.name);
 if(!name)return exact;
 const matches=Object.entries(heroSource.index||{}).filter(([,row])=>normalize(row.name)===name);
 if(matches.length!==1)return exact;
 const aliases=Object.entries(heroSource.runtimeAliases||{}).filter(([,id])=>String(id)===matches[0][0]);
 return aliases.length===1&&window.__NL_HERO_PORTRAIT__(aliases[0][0])?aliases[0][0]:exact;
}
// One read-only identity resolver for HUD and cinematic art; never change the
// actual event attacker, target, slot, combat ID or Save.
window.__NL_BATTLE_HERO_ART_ID__=u=>nlhBattlePortraitId(u,u?.team==='e');

/* BT tactical layer: read-only presentation; no extra p2Skill/p2Target calls,
   RNG, Save transaction or action clock. Cast descriptors observed in P2. */
const btSkills=new WeakMap(),btPreviews=new WeakMap(),btStates=new WeakMap();
const btKey=u=>u?u.team+':'+u.slot:'';
const btPattern=p=>({single:'Đơn mục tiêu',double:'Hai đòn',row:'Theo hàng ngang',column:'Theo hàng dọc',all:'Toàn phe',back:'Hậu quân',heal:'Hồi phục đồng minh',morale:'Hỗ trợ sĩ khí'})[p]||'Chưa xác minh';
const btLane=k=>({physical:'Vật lý',tactic:'Chiến pháp',magic:'Mưu thuật'})[k]||'';
function btDesc(d,origin){return d?{name:String(d.tag||d.name||'Chưa rõ'),pattern:d.pattern,kind:d.kind,description:String(d.sourceDescription||d.description||''),cost:Number.isFinite(Number(d.sourceMoraleCost))?Math.max(100,Math.min(200,Number(d.sourceMoraleCost))):null,target:d.sourceTargetMode||d.sourceHealTargetMode||'',origin,
 warImpact:{target:d.sourceTargetMode||'',healTarget:d.sourceHealTargetMode||'',moraleScope:d.sourceMoraleScope||'',mult:Number.isFinite(d.mult)?d.mult:null,hits:d.sourceHitCount||null,apply:d.apply||'',applyChance:d.applyChance,drainMorale:d.drainMorale,bonusMorale:d.bonusMorale,enemyMorale:d.sourceEnemyMorale,noHealing:!!d.sourceNoHealing,classification:d.sourceSkillClassification||'',applications:(d.sourceApplications||[]).map(a=>({name:a.sourceName,kind:a.kind,mechanic:a.mechanic,scope:a.scope,turns:a.turns,chance:a.chance}))}}:null;}
window.__NL_BT_CAPTURE_SKILL__=(actor,d)=>{if(actor&&d)btSkills.set(actor,btDesc(d,'Đã thi triển'));};
window.__NL_BT_CAPTURE_PREVIEW__=(actor,d)=>{if(actor&&d)btPreviews.set(actor,btDesc(d,'Chiến pháp trang bị'));};
function btSkill(u,preview=true){
 if(btSkills.has(u))return btSkills.get(u);
 if(battle?.replay){
  const events=battle.report?.events||[],end=Math.min(events.length,Math.max(0,Number(battle.replayIndex)||0));
  for(let i=end-1;i>=0;i--){const e=events[i];if(e.actorTeam===u.team&&e.actorSlot===u.slot&&e.skill)return {name:String(e.skill),origin:'Chiến pháp đã dùng'};}
  return null;
 }
 if(u.team==='e')return btDesc(u.nlCDescriptor,'Chiến pháp địch');
 let d=null;const special=u.r03Branch||(['drum','dancer'].includes(u.troop)&&game.troopModes?.[u.id]===u.troop);
 if(!special&&btPreviews.has(u))return btPreviews.get(u);
 if(!special)d=btDesc(P2_SKILLS[u.id],'Chiến pháp trang bị');
 if(special&&!d&&['drum','dancer'].includes(u.troop))d={name:u.troop==='drum'?'Cổ vũ':'Vũ nữ / hỗ trợ',origin:'Binh chủng hỗ trợ'};
 if(!d)d={name:String(u.skill||nlhHero(u.id).skill||'Chưa rõ'),origin:'Chưa thi triển'};
 if(preview)btPreviews.set(u,d);return d;
}
function btNormal(u){
 if(u.nlMobileElite?.plans?.some(p=>p.pos===0))return 'Tinh nhuệ · kỹ năng thường riêng';
 if(u.troop==='drum')return 'Cổ vũ / hỗ trợ sĩ khí';
 if(u.troop==='dancer')return 'Vũ nữ / hỗ trợ';
 const p=u.nlMobileTroop?.plan;
 if(p){const a=[btPattern(p.pattern)];if(p.selfMorale)a.push('Bản thân +'+p.selfMorale+' SK');if(p.teamMorale)a.push('Đồng đội +'+p.teamMorale+' SK');if(p.drain)a.push('Giảm '+p.drain+' SK');if(p.noMorale)a.push('Không tăng SK địch');if(p.oneMorale)a.push('Chỉ tăng SK một mục tiêu');return a.join(' · ');}
 return u.nlClassicWebPattern?btPattern(u.nlClassicWebPattern)+'':'Đòn đánh cơ bản';
}
function btTroop(u){
 // Prefer the recorded combat unit, not a current hero loadout or its art ID.
 const sourceId=u.nlMobileSource?.troopId;
 const source=sourceId!=null&&typeof NL_CONTENT_C!=='undefined'?NL_CONTENT_C.mobileTroops?.units?.[String(sourceId)]:null;
 const raw=u.nlMobileElite?.name||u.nlMobileTroop?.name||u.nlClassicWebName||source?.name||
  u.r03BranchName||u.branchName||(u.team==='p'&&!battle?.replay?nlhDeployTroopName(u.id):'')||u.troop;
 return nlhWarTroopAliases[raw]||nlhDeployTroopLabels[raw]||raw||'Chưa rõ';
}
window.__NL_BT_TROOP_NAME__=btTroop;
function btArtLabel(a){return !a?'':a.binding==='original-source-id'?'Chibi gốc · '+a.pack:a.binding==='elite-source-id'?'Chibi tinh nhuệ · '+a.modelId:'Chibi đại diện · '+a.modelId;}
function btUnit(key){const [team,slot]=String(key||'').split(':');return ['p','e'].includes(team)?battle?.[team]?.find(u=>String(u.slot)===slot):null;}
function btText(u,preview=true){const d=btSkill(u,preview);return (d?.name||'Chưa xác minh')+' · '+[btLane(d?.kind),btPattern(d?.pattern),d?.cost!=null?d.cost+' SK':'',d?.target||''].filter(Boolean).join(' · ');}
function btScope(d){
 const mask=({single:[4],double:[4],row:[3,4,5],column:[1,4,7],all:[0,1,2,3,4,5,6,7,8]})[d?.pattern];
 if(!mask)return '';
 return '<div class="bt-scope-preview"><div class="bt-hit-grid" aria-label="Phạm vi chiến pháp">'+Array.from({length:9},(_,i)=>'<i data-bt-hit="'+(mask.includes(i)?'damage':'none')+'">'+(i+1)+'</i>').join('')+'</div><small>Phạm vi minh họa</small></div>';
}
function btSkillFacts(d){
 if(!d)return 'Chưa thi triển chiến pháp.';
 const w=d.warImpact||{},v=[];
 if(w.mult!=null)v.push('Hệ số '+Math.round(w.mult*10000)/100+'%');
 if(w.hits!=null)v.push(w.hits+' đòn');
 if(Number.isFinite(w.drainMorale))v.push('Giảm sĩ khí '+w.drainMorale);
 if(Number.isFinite(w.bonusMorale))v.push('Tăng sĩ khí '+w.bonusMorale);
 for(const a of w.applications||[]){const name=a.name||a.kind;if(name)v.push(name+(Number.isFinite(a.turns)?' · '+a.turns+' lượt':''));}
 return v.join(' · ');
}
function btHudChip(role,label){return '<span class="bt-hud-chip" data-tone="'+role+'">'+hsEsc(label)+'</span>';}
function btEventRows(s){
 if(!s?.rows?.length)return '<p>Không có tác động ghi nhận.</p>';
 return s.rows.map(r=>{
  const values=[r.damage?'−'+nlhFmt(r.damage)+' sát thương':'',r.heal?'+'+nlhFmt(r.heal)+' hồi phục':'',r.delta?(r.delta>0?'+':'')+r.delta+' sĩ khí':'',r.hpDelta?(r.hpDelta>0?'+':'')+nlhFmt(r.hpDelta)+' HP':'',...(r.ended||[]).map(n=>'Hết '+n),r.block?'Chặn đòn':'',r.counter?'Phản kích':'',r.defeated?'Bại trận':'',...(r.effects||[]).map(e=>e.name+(e.turns!=null?' · '+e.turns+' lượt':'')+(e.stacks!=null?' · '+e.stacks+' tầng':''))].filter(Boolean);
  const role=r.damage?'damage':r.heal?'heal':r.delta>0?'morale-gain':r.delta<0?'morale-loss':'support';
  const chips=[r.damage?btHudChip('damage','−'+nlhFmt(r.damage)+' sát thương'):'',r.heal?btHudChip('heal','+'+nlhFmt(r.heal)+' hồi phục'):'',r.delta?btHudChip(r.delta>0?'morale-gain':'morale-loss',(r.delta>0?'+':'')+r.delta+' sĩ khí'):'',r.hpDelta?btHudChip('neutral',(r.hpDelta>0?'+':'')+nlhFmt(r.hpDelta)+' HP ròng'):'',...values.slice([r.damage,r.heal,r.delta,r.hpDelta].filter(Boolean).length).map(v=>btHudChip('support',v))].filter(Boolean).join('');
  return '<div class="bt-ce-target" data-bt-target="'+hsEsc(r.team+':'+r.slot)+'" data-bt-role="'+role+'" data-bt-team="'+(r.team==='p'?'p':'e')+'"><b>'+hsEsc(r.name)+' <small>'+(r.team==='p'?'Ta':'Địch')+' · Ô '+(r.slot+1)+'</small></b><div class="bt-hud-effects">'+(chips||btHudChip('support','Hiệu ứng'))+'</div></div>';
 }).join('');
}
function btHistoryDialog(){
 const rows=window.__NL_BATTLE_INTELLIGENCE__?.history()||[];
 const totals=new Map();
 for(const e of rows){if(!e.actorId||!['p','e'].includes(e.team))continue;const k=e.team+':'+e.slot,t=totals.get(k)||{name:e.actor,team:e.team,damage:0,heal:0,actions:0};t.damage+=e.damage;t.heal+=e.healing;t.actions++;totals.set(k,t);}
 const dlg=document.createElement('dialog');dlg.className='bt-ce-history';dlg.setAttribute('aria-label','Chiến báo chi tiết');
 dlg.innerHTML='<header><b>Chiến báo · '+rows.length+' hành động</b><button type="button" data-bt-ce-close>Đóng</button></header><p class="bt-ce-note">Tổng sát thương và hồi phục trong trận, gồm cả phản kích.</p><div class="bt-ce-totals">'+[...totals.values()].map(t=>'<div data-bt-team="'+t.team+'"><b>'+hsEsc(t.name)+' · '+(t.team==='p'?'Ta':'Địch')+'</b><div class="bt-hud-effects">'+btHudChip('damage',nlhFmt(t.damage)+' ST')+btHudChip('heal',nlhFmt(t.heal)+' hồi')+btHudChip('neutral',t.actions+' lượt')+'</div></div>').join('')+'</div><div class="bt-ce-timeline">'+rows.slice().reverse().map(e=>'<details data-bt-event="'+e.index+'"><summary>'+btSkillArt(e.skill)+hsEsc('#'+e.index+' · '+e.actor+' · '+(e.skill||'Hành động '+(e.mode==='drum'?'cổ vũ':e.mode==='stunned'?'bị khống chế':e.mode==='dot'?'hiệu ứng duy trì':'thường'))+' · '+e.rows.length+' đạo quân thay đổi')+'</summary>'+btPreviewButton(e.skill,e.index)+btEventRows(e)+'</details>').join('')+'</div>';
 dlg.querySelector('[data-bt-ce-close]').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{const b=e.target.closest?.('[data-bt-preview-event]');if(!b)return;const event=rows.find(r=>r.index===Number(b.dataset.btPreviewEvent));if(event)btOpenSkillPreview(null,event.skill,event);});dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
}
// CE skill illustration: exact named source art first, then the same
// registered atlas cell that the native skill renderer uses. No guessed icon.
const btSkillArtBanks=new Set();
const btSkillArtNames=new Map(Object.keys(AF_SKILL_ART).map(n=>[n.normalize('NFC').toLowerCase(),n]));
function btSkillArt(name){
 const key=String(name||'').split(' · ')[0].trim().normalize('NFC').toLowerCase();
 if(!key)return '';
 const exact=btSkillArtNames.get(key);
 if(exact){const glyph=nlhAfSkillArt(exact);if(glyph)return '<span class="bt-ce-skill-art" data-bt-art-source="exact-icon" title="Hình chiến pháp">'+glyph+'</span>';}
 const pack=window.__NL_C6__,recipe=pack?.skills?.[key];
 if(!Array.isArray(recipe)||!Number.isInteger(recipe[0]))return '';
 const bank='V'+Math.floor(recipe[0]/121),index=recipe[0]%121,a=pack.fx?.[bank];
 if(!a||index<0||index>=a.frames||typeof a.webp!=='string'||!/^V[0-4]$/.test(bank))return '';
 if(!btSkillArtBanks.has(bank)){
  let style=document.getElementById('bt-ce-atlas-art');
  if(!style){style=document.createElement('style');style.id='bt-ce-atlas-art';document.head.append(style);}
  style.sheet.insertRule('.bt-ce-skill-art[data-bt-bank="'+bank+'"]{background-image:url("data:image/webp;base64,'+a.webp+'")}',style.sheet.cssRules.length);
  btSkillArtBanks.add(bank);
 }
 const cols=a.cols,rows=Math.ceil(a.frames/cols),x=index%cols,y=Math.floor(index/cols);
 return '<span class="bt-ce-skill-art bt-ce-atlas-cell" data-bt-art-source="native-vfx-cell" data-bt-bank="'+bank+'" data-bt-index="'+index+'" title="Hình chiến pháp" role="img" aria-label="'+hsEsc(name)+'" style="background-size:'+cols*100+'% '+rows*100+'%;background-position:'+(cols>1?x/(cols-1)*100:0)+'% '+(rows>1?y/(rows-1)*100:0)+'%"></span>';
}
function btPreviewKey(name){return String(name||'').split(' · ')[0].trim().normalize('NFC').toLowerCase();}
function btPreviewButton(name,eventIndex=null){
 const art=btSkillArt(name);if(!name)return '';
 return '<button type="button" class="bt-ce-preview-button" data-bt-preview="'+hsEsc(name)+'"'+(eventIndex==null?'':' data-bt-preview-event="'+Number(eventIndex)+'"')+' aria-label="Xem hoạt ảnh '+hsEsc(name)+'">'+(art||'<span class="bt-ce-family-preview-label">Xem chiêu</span>')+'</button>';
}
function btPreviewActual(event){
 if(!event)return '<p>Chưa thi triển trong trận này.</p>';
 const rows=new Map(event.rows.map(r=>[r.team+':'+r.slot,r]));
 const grid=['p','e'].map(team=>'<section><b>'+(team==='p'?'Quân ta':'Quân địch')+'</b><div class="bt-hit-grid">'+Array.from({length:9},(_,n)=>{
  const slot=team==='e'?Math.floor(n/3)*3+2-n%3:n,r=rows.get(team+':'+slot),role=r?(r.damage?'damage':r.heal?'heal':r.delta<0?'morale-loss':r.delta>0?'morale-gain':'support'):'none';
  return '<i data-bt-preview-slot="'+team+':'+slot+'" data-bt-hit="'+role+'" data-bt-actor="'+String(team===event.team&&slot===event.slot)+'" title="'+hsEsc(r?.name||'Ô '+(slot+1))+'">'+(slot+1)+'</i>';
 }).join('')+'</div></section>').join('');
 return '<p class="bt-ce-preview-event">#'+event.index+' · '+hsEsc(event.actor)+' · '+hsEsc(event.skill||'')+'</p><div class="bt-ce-preview-grids">'+grid+'</div><div class="bt-ce-preview-legend"><span data-role="damage">Sát thương</span><span data-role="heal">Hồi phục</span><span data-role="morale-gain">+ Sĩ khí</span><span data-role="morale-loss">− Sĩ khí</span><span data-role="support">Hiệu ứng khác</span></div><small>Viền vàng: người thi triển.</small><div class="bt-ce-preview-rows" tabindex="0" aria-label="Chi tiết từng đạo quân">'+btEventRows(event)+'</div>';
}
function btOpenSkillPreview(unit,name,explicitEvent=null){
 const owner=battle,history=window.__NL_BATTLE_INTELLIGENCE__?.history()||[];
 const event=explicitEvent||history.slice().reverse().find(e=>e.team===unit?.team&&e.slot===unit?.slot&&btPreviewKey(e.skill)===btPreviewKey(name))||null;
 const live=unit||btUnit(event?event.team+':'+event.slot:'');
 const current=live?btSkill(live):null,d=current&&btPreviewKey(current.name)===btPreviewKey(name)?current:null;
 const player=window.__NL_ART_D2_PRESENTATION__?.makeSkillPreview(name,live,d,event);
 const dlg=document.createElement('dialog');dlg.className='bt-ce-preview';dlg.setAttribute('aria-label','Minh họa chiến pháp');
 dlg.innerHTML='<header><div><small>'+hsEsc(event?.actor||live?.name||'Chiến pháp')+'</small><b>'+hsEsc(name)+'</b></div><button type="button" data-bt-preview-close>Đóng</button></header><div class="bt-ce-preview-layout"><section class="bt-ce-preview-visual">'+btSkillArt(name)+'<canvas width="560" height="380" aria-label="Minh họa chiến pháp"></canvas><div class="bt-ce-preview-controls"><button type="button" data-bt-preview-play>Phát lại</button><span data-bt-preview-phase>Đang tải</span></div><small>'+(player?.source==='registered-skill'?(event?'Minh họa lần thi triển':player.mode==='descriptor-example'?'Mục tiêu mẫu · minh họa phạm vi':'Minh họa động tác') :player?'Minh họa chiến pháp':'Chưa có hoạt ảnh')+'</small></section><section class="bt-ce-preview-info"><h3>Hiệu lực chiến pháp</h3>'+(d?'<p>'+hsEsc(btSkillFacts(d)||btLane(d.kind))+'</p>'+(d.description?'<p>'+hsEsc(d.description)+'</p>':'')+(btScope(d)||'<p>Chưa rõ phạm vi.</p>'):'<p>Xem tác động trong trận bên dưới.</p>')+'<h3>Tác động thực tế</h3>'+btPreviewActual(event)+'</section></div>';
 dlg.dataset.btPreviewSource=player?.source||'none';dlg.dataset.btDemoMode=player?.mode||'none';dlg.dataset.btDemoActor=player?.actorKey||'';dlg.dataset.btDemoExample=player?.exampleKey||'';if(event)dlg.dataset.btPreviewIndex=String(event.index);
 const canvas=dlg.querySelector('canvas'),ctx=canvas.getContext('2d'),phase=dlg.querySelector('[data-bt-preview-phase]'),play=dlg.querySelector('[data-bt-preview-play]');
 // Backing store follows the displayed CSS box and device pixel ratio.
 // Logical preview geometry remains 560x380 inside the existing painter.
 function syncPreviewResolution(){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  if(rect.width<=0)return;
  const w=Math.min(1680,Math.max(560,Math.round(rect.width*dpr))),h=Math.round(w*380/560);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 }
 const previewResize=typeof ResizeObserver==='function'?new ResizeObserver(syncPreviewResolution):null;
 previewResize?.observe(canvas);
 dlg.addEventListener('close',()=>previewResize?.disconnect(),{once:true});
 requestAnimationFrame(syncPreviewResolution);

 let raf=0,start=null,loadedAt=performance.now(),lastPhase=-1;
 const labels=player?.mode==='unresolved-preview'?['Tụ lực','Thi triển','Hiệu ứng','Dư âm']:['Tụ lực','Thi triển',player?.mode==='descriptor-example'?'Va chạm':'Tác động','Dư âm'];
 function tick(now){
  if(!dlg.open||battle!==owner){if(dlg.open)dlg.close();return;}
  if(!player){phase.textContent='Chưa có hoạt ảnh';play.disabled=true;return;}
  if(!player.ready()){if(now-loadedAt>10000){phase.textContent='Chưa tải được hoạt ảnh';return;}raf=requestAnimationFrame(tick);return;}
  if(start===null)start=now;
  const t=(now-start)%1400,result=player.paint(ctx,Math.min(t,999),canvas.width,canvas.height);
  if(result.drawn)dlg.dataset.btPreviewDrawn='1';
  const keys=result.drawnKeys?.join(',')||'',targets=result.targetKeys?.join(',')||'';
  if(dlg.dataset.btDemoUnits!==keys)dlg.dataset.btDemoUnits=keys;
  if(dlg.dataset.btDemoTargets!==targets)dlg.dataset.btDemoTargets=targets;
  if(lastPhase!==result.phase){lastPhase=result.phase;phase.textContent=labels[result.phase];dlg.dataset.btPreviewPhase=String(result.phase);}
  raf=requestAnimationFrame(tick);
 }
 play.onclick=()=>{cancelAnimationFrame(raf);start=null;loadedAt=performance.now();raf=requestAnimationFrame(tick);};
 dlg.querySelector('[data-bt-preview-close]').onclick=()=>dlg.close();
 dlg.addEventListener('close',()=>{cancelAnimationFrame(raf);dlg.remove();},{once:true});
 document.body.append(dlg);dlg.showModal();raf=requestAnimationFrame(tick);
}
function btCard(u){
 const d=btSkill(u),hp=Math.max(0,Number(u.hp)||0),max=Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),m=Math.max(0,Number(u.morale)||0);
 const status=(u.effects||[]).filter(e=>Number(e.turns)>0).map(e=>String(e.mobileSource?.sourceName||e.name||NL_GAME_DATA.statusEffects?.effects?.[e.kind]?.name||e.kind)+' · '+e.turns+' lượt'+(Number(e.stacks)>1?' · '+e.stacks+' tầng':'')).join(' | ')||'Không có';
 const tier=u.nlMobileTroop?.tier??u.nlClassicWebTier;
 return '<div class="bt-unit-title"><b>'+hsEsc(u.name||u.id)+'</b><span>'+(u.team==='p'?'Quân ta':'Quân địch')+' · Ô '+(Number(u.slot)+1)+'</span></div><div class="bt-unit-troop" data-bt-troop-name="'+hsEsc(btTroop(u))+'"><small>Binh chủng</small><strong>'+hsEsc(btTroop(u))+'</strong>'+(Number.isFinite(Number(tier))&&Number(tier)>0?'<span>Bậc '+Number(tier)+'</span>':'')+'</div><div class="bt-unit-facts"><span data-stat="hp">HP <b>'+nlhFmt(hp)+'/'+nlhFmt(max)+'</b></span><span data-stat="morale">Sĩ khí <b>'+nlhFmt(m)+'</b></span><span data-stat="troops">Quân <b>'+nlhFmt(Math.max(0,Number(u.troops)||0))+'</b></span></div><div><b>Đánh thường:</b> '+hsEsc(btNormal(u))+'</div><div class="bt-ce-skill">'+btPreviewButton(d?.name)+'<span><b>Chiến pháp:</b> '+hsEsc(btText(u))+'</span></div><div class="bt-ce-facts">'+hsEsc(btSkillFacts(d))+'</div>'+(d?.description?'<div class="bt-ce-description">'+hsEsc(d.description)+'</div>':'')+'<div><b>Trạng thái:</b> '+hsEsc(status)+'</div>'+btScope(d);
}
function btMap(a){
 if(!a?.targets?.length)return '';
 const hits=new Map(a.targets.map(t=>[t.team+':'+t.slot,t.role]));
 return '<div class="bt-hit-maps" aria-label="Mục tiêu thực tế">'+['p','e'].map(team=>'<div class="bt-hit-grid" title="'+(team==='p'?'Quân ta':'Quân địch')+'">'+Array.from({length:9},(_,n)=>{const slot=team==='e'?Math.floor(n/3)*3+2-n%3:n,key=team+':'+slot;return '<i data-bt-hit="'+hsEsc(hits.get(key)||'none')+'" data-bt-actor="'+String(a.actorKey===key)+'">'+(slot+1)+'</i>';}).join('')+'</div>').join('')+'</div>';
}
function btSync(root){
 const s=btStates.get(root);if(!s||!nlhSideBattleCards(root))return;
 const key=s.pinned||s.hover||'',u=btUnit(key),a=window.__NL_BT_ACTION__?.()||null;
 if(s.panel.hidden!==!u)s.panel.hidden=!u;
 if(s.panel.dataset.btPinned!==String(!!s.pinned))s.panel.dataset.btPinned=String(!!s.pinned);
 if(u){
  const card=btCard(u);
  if(card!==s.card){s.body.innerHTML=card;s.card=card;}
  if(s.panel.dataset.btKey!==key)s.panel.dataset.btKey=key;
 }else if(s.panel.dataset.btKey)delete s.panel.dataset.btKey;

 const hits=new Map(a?.targets.map(t=>[t.team+':'+t.slot,t.role]));
 const roles={damage:'Trúng đòn',heal:'Hồi phục',support:'Hỗ trợ'};
 const names=Array.from(hits,([id,role])=>roles[role]+': '+(btUnit(id)?.name||'Ô '+(Number(id.split(':')[1])+1)));
 const native=window.__NL_BATTLE_INTELLIGENCE__?.current();
 const matching=native&&a&&native.team+':'+native.slot===a.actorKey?native:null;
 const actual=matching?[matching.damage?nlhFmt(matching.damage)+' ST':'',matching.healing?nlhFmt(matching.healing)+' hồi':'',matching.rows.length?matching.rows.length+' đạo quân thay đổi':''].filter(Boolean).join(' · '):'';
 const line=a?[a.actor,a.name,actual||names.join(' · ')].filter(Boolean).join(' · '):'Chọn đạo quân hoặc chân dung để xem chi tiết';
 const resultChips=matching?[matching.damage?btHudChip('damage',nlhFmt(matching.damage)+' ST'):'',matching.healing?btHudChip('heal','+'+nlhFmt(matching.healing)+' HP'):'',matching.rows.length?btHudChip('neutral',matching.rows.length+' đạo quân'):''].join(''):'';
 const receipt='<div class="nlux-action-copy"><small>'+(a?'DIỄN BIẾN':'QUÂN TÌNH')+'</small><b title="'+hsEsc(line)+'">'+btSkillArt(a?.name)+hsEsc(a?[a.actor,a.name].filter(Boolean).join(' · '):line)+'</b><div class="bt-hud-effects">'+(resultChips|| (a&&names.length?btHudChip('neutral',names.join(' · ')):''))+'</div></div>'+btMap(a)+'<button type="button" class="bt-ce-history-button" data-bt-ce-history title="Xem từng mục tiêu và tác động thực tế">Chiến báo</button>';
 if(s.receipt!==receipt){s.action.innerHTML=receipt;s.receipt=receipt;}
 for(const tile of root.querySelectorAll('.nl-battle-hero-tile[data-bt-key]')){
  const id=tile.dataset.btKey,selected=!!u&&id===key,acting=String(id===a?.actorKey);
  if(tile.getAttribute('aria-pressed')!==String(selected)){
   tile.classList.toggle('bt-focused',selected);
   tile.setAttribute('aria-pressed',String(selected));
  }
  if(tile.dataset.nluxActing!==acting)tile.dataset.nluxActing=acting;
  const hit=hits.get(id)||'';
  if(tile.dataset.btHit!==hit)tile.dataset.btHit=hit;
 }

}
window.__NL_BT_FOCUS__=()=>{const root=document.querySelector('#battle-mount .battle-window'),s=root&&btStates.get(root);return s?.pinned||s?.hover||'';};
function btBind(root){
 if(!nlhSideBattleCards(root))return;
 const wrap=root.querySelector('.battle-canvas-wrap'),canvas=wrap?.querySelector('canvas');if(!canvas)return;
 let s=btStates.get(root);
 if(!s||s.canvas!==canvas){
  // A remounted canvas must not leave handlers pinned to the previous frame.
  if(s){s.listeners.abort();s.panel.remove();s.action.remove();}
  const listeners=new AbortController();
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{signal:listeners.signal});
  const panel=document.createElement('aside');panel.className='bt-unit-inspector';panel.hidden=true;panel.setAttribute('aria-label','Chi tiết đạo quân');
  const close=document.createElement('button');close.type='button';close.className='bt-close';close.textContent='×';close.setAttribute('aria-label','Đóng chi tiết đạo quân');
  const body=document.createElement('div');body.className='bt-unit-body';panel.append(close,body);
  const action=document.createElement('div');action.className='bt-action-receipt';wrap.append(panel);root.append(action);
  s={listeners,canvas,panel,body,action,hover:'',pinned:''};btStates.set(root,s);
  listen(close,'click',()=>{s.pinned=s.hover='';canvas.style.cursor='';btSync(root);});
  listen(panel,'click',e=>{const b=e.target.closest?.('[data-bt-preview]');if(!b)return;const u=btUnit(s.pinned||s.hover);if(u)btOpenSkillPreview(u,b.dataset.btPreview);});
  listen(action,'click',e=>{if(e.target.closest?.('[data-bt-ce-history]'))btHistoryDialog();});
  const pick=e=>{const r=canvas.getBoundingClientRect(),w=1056,h=480,scale=Math.min(r.width/w,r.height/h);if(!scale)return '';return window.__NL_BT_PICK__?.((e.clientX-r.left-(r.width-w*scale)/2)/scale,(e.clientY-r.top-(r.height-h*scale)/2)/scale)||'';};
  // Entering a different squad directly after closing an inspector must
  // refresh selection even if the previous pointer was on an overlay.
  const hoverCanvas=e=>{const key=pick(e);if(s.hover!==key||s.panel.hidden&&key){s.hover=key;canvas.style.cursor=key?'pointer':'';btSync(root);}};
  listen(canvas,'pointerenter',hoverCanvas);
  listen(canvas,'pointermove',hoverCanvas);
  listen(canvas,'pointerleave',()=>{s.hover='';btSync(root);});
  listen(canvas,'click',e=>{const k=pick(e);s.pinned=s.pinned===k?'':k;s.hover='';btSync(root);});
  listen(root,'pointerover',e=>{const x=e.target.closest?.('.nl-battle-hero-tile[data-bt-key]');if(x){s.hover=x.dataset.btKey;btSync(root);}});
  listen(root,'pointerout',e=>{const x=e.target.closest?.('.nl-battle-hero-tile[data-bt-key]');if(x&&!x.contains(e.relatedTarget)){s.hover='';btSync(root);}});
  listen(root,'click',e=>{const x=e.target.closest?.('.nl-battle-hero-tile[data-bt-key]');if(x){s.pinned=s.pinned===x.dataset.btKey?'':x.dataset.btKey;s.hover='';btSync(root);}});
  listen(root,'keydown',e=>{const x=e.target.closest?.('.nl-battle-hero-tile[data-bt-key]');if(x&&['Enter',' '].includes(e.key)){e.preventDefault();x.click();}else if(e.key==='Escape'){s.pinned=s.hover='';btSync(root);}});
 }
 btSync(root);
}

function nlhSideBattleCards(root){
 return !!root&&!!battle&&battle.mode!=='cltq'&&battle.nlContentC?.kind!=='naval'&&window.matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches;
}
function nlhSyncBattleCardStats(root){
 const enabled=nlhSideBattleCards(root);root.classList.toggle('nl-side-battle-cards',enabled);
 const strip=root.querySelector('.nl-battle-hero-strip');if(!strip)return;
 const sides=[battle.p||[],battle.e||[]];
 Array.from(strip.children).forEach((side,i)=>{
  Array.from(side.children).forEach((tile,j)=>{
   const u=sides[i]?.[j];if(!u)return;
   const current=Math.max(0,Number(u.hp)||0),maximum=Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1));
   const morale=Math.max(0,Number(u.morale)||0),hp=Math.max(0,Math.min(1,current/maximum));
   const bars=tile.querySelector('.nl-battle-card-stats');if(!bars)return;
   const signature=JSON.stringify([current,maximum,morale,u.troops,enabled]);
   if(bars.dataset.stats===signature)return;bars.dataset.stats=signature;
   bars.querySelector('.nl-battle-card-hp').style.width=(hp*100)+'%';
   bars.querySelector('.nl-battle-card-morale').style.width=Math.min(100,morale)+'%';
   const hpValue=bars.querySelector('.nl-battle-card-value'),hpFull='HP '+nlhFmt(current)+' / '+nlhFmt(maximum);
   hpValue.textContent=enabled?'HP '+nlhFmt(current):hpFull;
   hpValue.title=hpFull;hpValue.setAttribute('aria-label',hpFull);
   const moraleValue=bars.querySelector('.nl-battle-card-morale-value');if(moraleValue){moraleValue.textContent=nlhFmt(morale)+' SK';moraleValue.title='Sĩ khí '+nlhFmt(morale);}
   bars.querySelector('.nl-battle-card-track').setAttribute('aria-label',hpFull);
   bars.querySelector('.nl-battle-card-track.morale').setAttribute('aria-label','Sĩ khí '+nlhFmt(morale));
   const info=bars.querySelector('.bux-battle-troops');if(info)info.textContent='Sĩ khí '+nlhFmt(morale)+' · Quân '+nlhFmt(Math.max(0,Number(u.troops)||0));
   tile.dataset.hp=String(current);tile.dataset.maxHp=String(maximum);tile.dataset.morale=String(morale);
   tile.classList.toggle('nl-battle-card-fallen',current<=0);
   const art=window.__NL_TROOP_ART_IDENTITY__?.(u);
   if(art){tile.dataset.troopArtBinding=art.binding;tile.dataset.troopArtModel=art.modelId;tile.dataset.troopArtSourceId=art.sourceId;}
   tile.title=String(u.name||u.id||'')+' · '+btTroop(u)+' · '+btText(u)+' · HP '+current+'/'+maximum+' · Sĩ khí '+morale+' · Quân '+Math.max(0,Number(u.troops)||0);
  });
 });
}
function bindBattleHeroPortraits(root){
 const header=root.querySelector('.battle-head');if(!header)return;
 let strip=header.querySelector('.nl-battle-hero-strip');if(!strip){strip=document.createElement('div');strip.className='nl-battle-hero-strip';header.append(strip);}
 const rows=[battle.p||[],battle.e||[]];
 const signature=JSON.stringify(rows.map(group=>group.map(u=>[u.id,u.name,u.slot])));
 if(strip.dataset.signature===signature){nlhSyncBattleCardStats(root);return;}strip.dataset.signature=signature;
 strip.replaceChildren();
 rows.forEach((group,index)=>{const side=document.createElement('div');side.className='nl-battle-hero-side '+(index?'enemy':'ally');
 group.slice(0,5).forEach(u=>{const tile=document.createElement('div');tile.className='nl-battle-hero-tile';tile.dataset.heroId=String(u.id||'');tile.dataset.btKey=btKey(u);tile.dataset.nluxBattleSlot=String(Number(u.slot)+1);tile.setAttribute('role','button');tile.tabIndex=0;tile.title=String(u.name||u.id||'');
 const portraitId=nlhBattlePortraitId(u,index===1),src=window.__NL_HERO_PORTRAIT__(portraitId);
 tile.dataset.portraitHeroId=src?portraitId:'';
 if(src){const img=document.createElement('img');img.src=src;img.alt='';img.decoding='async';tile.append(img);}
 else{const fallback=document.createElement('div');fallback.className='nl-battle-hero-fallback';fallback.setAttribute('aria-label','Chân dung chưa có asset theo ID');fallback.innerHTML=nlhGlyph('hero');tile.append(fallback);}
 const label=document.createElement('small');label.textContent=String(u.name||u.id||'');
 const details=document.createElement('div');details.className='nl-battle-card-details';details.append(label);
 const stats=document.createElement('div');stats.className='nl-battle-card-stats';
 stats.innerHTML='<div class="nl-battle-card-track" aria-label="Sinh lực"><i class="nl-battle-card-hp"></i></div><div class="nl-battle-card-track morale" aria-label="Sĩ khí"><i class="nl-battle-card-morale"></i></div><div class="nl-battle-card-numbers"><span class="nl-battle-card-value"></span><span class="nl-battle-card-morale-value"></span></div><span class="bux-battle-troops"></span>';
 details.append(stats);tile.append(details);side.append(tile);});strip.append(side);
 });
 nlhSyncBattleCardStats(root);
}
// CI #694: P2 applies each frame and refreshes the native roster synchronously.
 // Mirror its committed HP/morale into the existing desktop cards in that same
 // presentation pass. The 250 ms poll remains a fallback, not the event owner.
 if(typeof renderBattleMobileRoster==='function'){
  const nlhPriorBattleMobileRoster=renderBattleMobileRoster;
  renderBattleMobileRoster=function(){
   const out=nlhPriorBattleMobileRoster.apply(this,arguments);
   const root=document.querySelector('#battle-mount .battle-window');
   if(root&&battle&&battle.mode!=='cltq'&&root.querySelector('.nl-battle-hero-strip'))nlhSyncBattleCardStats(root);
   return out;
  };
 }
function nlhBattleArmySummary(side){const live=side.filter(u=>u.hp>0),soldiers=live.reduce((n,u)=>n+Math.max(0,Number(u.troops)||0),0);return nlhFmt(live.length)+'/'+nlhFmt(side.length)+' tướng · '+nlhFmt(soldiers)+' quân';}
function nlhSyncBattleVersus(header,left,right){
 if(!header||!battle||battle.mode==='cltq')return;
 let banner=header.querySelector('.nl-premium-versus');if(!banner){banner=document.createElement('div');banner.className='nl-premium-versus';header.prepend(banner);}
 const round=Math.max(1,Math.floor(Number(battle.round)||1));
 const total=units=>{const hp=units.reduce((n,u)=>n+Math.max(0,Number(u.hp)||0),0),max=units.reduce((n,u)=>n+Math.max(1,Number(u.maxHp||u.maxHP||u.hpMax||u.max||u.hp||1)),0);return {hp,max,ratio:max?Math.max(0,Math.min(100,100*hp/max)):0};};
 const allies=total(battle.p||[]),enemies=total(battle.e||[]),signature=JSON.stringify([left,right,round,nlhBattleArmySummary(battle.p||[]),nlhBattleArmySummary(battle.e||[]),allies,enemies]);
 if(banner.dataset.nativeSummary===signature)return;banner.dataset.nativeSummary=signature;
 const side=(name,units,v)=>'<span class="nlux-versus-side"><strong>'+hsEsc(name)+'</strong><small>'+nlhBattleArmySummary(units)+'</small><div class="nlux-team-hp" role="meter" aria-label="Sinh lực đội" aria-valuemin="0" aria-valuemax="'+Math.max(1,v.max)+'" aria-valuenow="'+v.hp+'"><i style="width:'+v.ratio+'%"></i></div></span>';
 banner.innerHTML=side(left,battle.p||[],allies)+'<b class="nlux-round"><small>HIỆP</small><em>'+round+'</em></b>'+side(right,battle.e||[],enemies);
}
if(typeof renderBattleShell==='function'){
const premiumPriorBattleShell=renderBattleShell;
renderBattleShell=function(){
 nlhReleaseBattleResult();
 const out=premiumPriorBattleShell.apply(this,arguments);
 const root=document.querySelector('#battle-mount .battle-window');
 if(!root||!battle||battle.mode==='cltq')return out;
 root.classList.add('nl-premium-battle');
 const left=NATIONS[game.nation]?.name||'Đồng minh',right=battle.mode==='arena'?'Đối thủ':'Quân địch';
 const header=root.querySelector('.battle-head');
 nlhSyncBattleVersus(header,left,right);
 bindBattleHeroPortraits(root);
 bindE04BattleDetails(root);
 btBind(root);
 // E03/E05 desktop: move, not clone, the original controls out of the
 // header's lower stacking context into the visible command footer.
 if(window.matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)').matches){
  const tools=root.querySelector('.battle-tools'),footer=root.querySelector('.battle-footer');
  if(tools&&footer){root.dataset.e03CommandBar='1';root.dataset.e05Replay=battle.replay?'1':'0';if(nlhSideBattleCards(root))root.dataset.nluxRebuild='combat-r2';footer.append(tools);}
 }
 nlhSyncBattleResult();
 return out;
};
}
setInterval(()=>{const root=document.querySelector('#battle-mount .battle-window');if(!root||!battle||battle.mode==='cltq')return;nlhSyncBattleVersus(root.querySelector('.battle-head'),NATIONS[game.nation]?.name||'Đồng minh',battle.mode==='arena'?'Đối thủ':'Quân địch');bindBattleHeroPortraits(root);btBind(root);},250);
const NLH_NAV_ICON_PATH={
 city:'<path d="M3 10h18v10H3zM2 10l10-7 10 7M7 13v3m5-3v3m5-3v3M8 20v-4h8v4"/>',
 formation:'<path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z"/>',
 campaign:'<path d="M4 21V4m1 1h13l-3 4 3 4H5"/>',
 heroes:'<path d="M12 3l2.4 4.8 5.3.8-3.9 3.8.9 5.3-4.7-2.5-4.7 2.5.9-5.3-3.9-3.8 5.3-.8zM4 21c1.8-2.7 4.3-4 8-4s6.2 1.3 8 4"/>',
 barracks:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 7v10M8 10h8"/>',
 tech:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.1h-2.6v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1A1.7 1.7 0 0 0 8 15a1.7 1.7 0 0 0-1.5-1H6.4v-2.6h.1A1.7 1.7 0 0 0 8 10a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V5h2.6v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1A1.7 1.7 0 0 0 19.4 10a1.7 1.7 0 0 0 1.5 1h.1v2.6h-.1a1.7 1.7 0 0 0-1.5 1.4z"/>',
 equipment:'<path d="M5 20 17 8m-3-3 4-4 4 4-4 4M3 17l4 4M6 4l4 4m-3-6 5 5"/>',
 tower:'<path d="M4 20h16M6 16h12M8 12h8M10 8h4M12 3v5M7 16l5-4 5 4M9 20v-4m6 4v-4"/>',
 arena:'<path d="M12 3l2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.7 5.2-.8zM3 20c2-2 4-3 6-3m12 3c-2-2-4-3-6-3"/>',
 world:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M5 7h14m-14 10h14"/>',
 quests:'<path d="M6 3h12v18l-6-3-6 3zM9 8h6m-6 4h6"/>',
 nation:'<path d="M4 21V4m1 1h13l-3 4 3 4H5m2 8h10"/>',
 replays:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 8 6 4-6 4zM7 4v16m10-16v16"/>',
 journal:'<path d="M4 5a3 3 0 0 1 3-2h13v17H7a3 3 0 0 0-3 2zM4 5v15m4-13h8m-8 4h8"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19 13.5a1.6 1.6 0 0 0 .8 1.4l.2.1-1.8 3.1-.2-.1a1.6 1.6 0 0 0-1.6.1 1.6 1.6 0 0 0-.8 1.4v.2h-3.6v-.2a1.6 1.6 0 0 0-.8-1.4 1.6 1.6 0 0 0-1.6-.1l-.2.1-1.8-3.1.2-.1a1.6 1.6 0 0 0 .8-1.4 1.6 1.6 0 0 0-.8-1.4l-.2-.1 1.8-3.1.2.1a1.6 1.6 0 0 0 1.6-.1 1.6 1.6 0 0 0 .8-1.4v-.2h3.6v.2a1.6 1.6 0 0 0 .8 1.4 1.6 1.6 0 0 0 1.6.1l.2-.1 1.8 3.1-.2.1a1.6 1.6 0 0 0-.8 1.4z"/>',
 default:'<path d="M4 5h16v14H4zM8 9h8m-8 4h8m-8 3h5"/>'
};
if(typeof renderSidebar==='function'){
 const nlhRenderSidebar=renderSidebar;
 renderSidebar=function(){nlhRenderSidebar.apply(this,arguments);document.querySelectorAll('#sidebar .nav[data-tab] .ico').forEach(icon=>{const tab=icon.parentElement?.dataset.tab||'default',path=NLH_NAV_ICON_PATH[tab]||NLH_NAV_ICON_PATH.default;icon.innerHTML='<svg class="nl-nav-icon" viewBox="0 0 24 24" aria-hidden="true"><g>'+path+'</g></svg>';icon.setAttribute('aria-hidden','true');});};
 if(document.querySelector('#sidebar'))renderSidebar();
}

// R1: only the visible semantic page has heavy portrait/army detail.
const nlhDeployTroopLabels={infantry:'Bộ binh',spear:'Thương binh',cavalry:'Kỵ binh',archer:'Cung binh',strategist:'Mưu sĩ',support:'Hỗ trợ',drum:'Cổ Vũ Sĩ',dancer:'Vũ Nữ'};
// Preview only. Formation and losses stay with the active Save/P2 resolver.
function nlhFormationAdvice(slots,heroes,roster){
 const deployed=slots.filter(id=>id&&heroes[id]);
 if(!deployed.length)return ['Chưa có quân','Chọn tướng dự bị rồi chọn ô xuất trận.'];
 const thin=deployed.find(id=>heroes[id].troops<30);
 if(thin)return ['Thiếu quân',nlhHero(thin).name+' có dưới 30 quân. Bổ sung quân trước khi xuất trận.'];
 if(deployed.length<5 && roster.some(id=>heroes[id]?.troops>=30&&!deployed.includes(id)))
  return ['Còn chỗ xuất trận','Có tướng dự bị đủ quân. Chọn tướng rồi chọn ô trống.'];
 const rows=[0,0,0],cols=[0,0,0];
 slots.forEach((id,i)=>{if(id&&heroes[id]){rows[Math.floor(i/3)]++;cols[i%3]++;}});
 if(cols.includes(3))return ['Ba tướng cùng cột','Đòn đánh dọc có thể trúng cả ba. Thử chuyển một tướng sang cột khác.'];
 if(rows.includes(3))return ['Ba tướng cùng hàng','Đòn đánh ngang có thể trúng cả ba. Thử chuyển một tướng sang hàng khác.'];
 return ['Xem tầm đánh','Chọn tướng để xem phạm vi đánh thường và chiến pháp.'];
}
function nlhDeployTroopName(id){const raw=nlhCurrentTroop(id).name;return nlhDeployTroopLabels[raw]||raw;}
 // Presentation aliases only. Preserve the native profile name for specific troop branches.
 const nlhWarTroopAliases=Object.freeze({'Bộ':'Bộ binh','Kỵ':'Kỵ binh','Cung':'Cung binh','Thương':'Thương binh','Mưu':'Mưu sĩ','Trống':'Cổ Vũ Sĩ','Vũ':'Vũ Nữ'});
 function nlhWarTroopName(id,u){
  const raw=u?.nlMobileElite?.name||u?.nlMobileTroop?.name||nlhDeployTroopName(id);
  return nlhWarTroopAliases[raw]||nlhDeployTroopLabels[raw]||raw||nlhDeployTroopLabels[u?.troop]||'Chưa rõ';
 }
window.__NL_BATTLE_DEPLOYMENT_BRIEF__=()=>{
 const slots=game.slots.map((id,slot)=>id&&game.hero[id]?{id,slot,name:nlhHero(id).name,troop:nlhDeployTroopName(id),troops:Number(game.hero[id].troops)||0,ready:game.hero[id].troops>=30}:null);
 return {formation:FORMATIONS[game.formation]?.name||'',plan:P3_PRESETS.find(p=>p.id===game.p3PresetId)?.title||'',slots};
};

// FORMATION-01 — desktop presentation only. Filters and dialog previews are
// session state; all formation/slot transactions still use BUX native owners.
let nlhWarFilters={query:'',state:'all',troop:''};
const nlhWarNorm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
function nlhWarMatchCards(cards){
 const {query,state,troop}=nlhWarFilters,q=nlhWarNorm(query);
 if(!q&&state==='all'&&!troop)return cards;
 const deployed=new Set(game.slots.filter(Boolean));
 return cards.filter(b=>{
  const id=b.dataset.chooseHero,d=game.hero[id]||{},active=deployed.has(id),ready=Number(d.troops)>=30;
  return (!q||nlhWarNorm(nlhHero(id).name).includes(q)||nlhWarNorm(id).includes(q))
   &&(state==='all'||(state==='active'&&active)||(state==='reserve'&&!active)||(state==='ready'&&ready)||(state==='short'&&!ready))
   &&(!troop||nlhDeployTroopName(id)===troop);
 });
}
window.__NL_WAR_MATCH_ROSTER__=nlhWarMatchCards;
// QA oracle is the native roster and actual troop resolver, independent of filter state.
if(window.__P2_ENABLE_QA__)window.__NL_WAR_ROSTER_QA__=()=>game.roster.map(id=>({id,name:nlhHero(id).name,troop:nlhDeployTroopName(id),troops:Number(game.hero[id]?.troops)||0}));
window.__NL_WAR_FILTER_ACTIVE__=()=>!!(nlhWarFilters.query||nlhWarFilters.troop||nlhWarFilters.state!=='all');
function nlhWarSyncFilter(form){
 if(!form)return;
 form.querySelector('[data-nlux-roster-query]').value=nlhWarFilters.query;
 form.querySelector('[data-war-roster-state]').value=nlhWarFilters.state;
 const s=form.querySelector('[data-war-roster-troop]');
 if(nlhWarFilters.troop&&![...s.options].some(o=>o.value===nlhWarFilters.troop))s.add(new Option(nlhWarFilters.troop,nlhWarFilters.troop));
 s.value=nlhWarFilters.troop;
}
window.__NL_WAR_CLEAR_FILTERS__=root=>{
 nlhWarFilters={query:'',state:'all',troop:''};nlhWarSyncFilter(root?.querySelector('[data-war-filter]'));
};
function nlhWarApplyFilter(form){
 nlhWarFilters={query:form.querySelector('[data-nlux-roster-query]').value.trim(),state:form.querySelector('[data-war-roster-state]').value,troop:form.querySelector('[data-war-roster-troop]').value};
 window.__NL_WAR_REPAGE__?.();
}
function nlhWarFillTroops(select){
 if(!select||select.dataset.warFilled==='1')return;
 const current=select.value,items=[...new Set(game.roster.map(nlhDeployTroopName).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
 select.replaceChildren(new Option('Mọi binh chủng',''),...items.map(name=>new Option(name,name)));
 if(current&&items.includes(current))select.value=current;
 select.dataset.warFilled='1';
}
document.addEventListener('focusin',e=>{const s=e.target.closest?.('[data-war-roster-troop]');if(s)nlhWarFillTroops(s);});
document.addEventListener('pointerdown',e=>{const s=e.target.closest?.('[data-war-roster-troop]');if(s)nlhWarFillTroops(s);},true);
document.addEventListener('change',e=>{const s=e.target.closest?.('[data-war-roster-state],[data-war-roster-troop]');if(s)nlhWarApplyFilter(s.closest('[data-war-filter]'));});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-war-clear-filter]');if(!b)return;window.__NL_WAR_CLEAR_FILTERS__(b.closest('[data-war-room]'));window.__NL_WAR_REPAGE__?.();});
function nlhWarMask(plan){
 const cells=Array.isArray(plan?.slots)?plan.slots:[];
 return '<span class="war-mask" aria-label="Mẫu trận vị">'+Array.from({length:9},(_,i)=>'<i data-war-mask-slot="'+i+'" data-war-mask-on="'+String(cells.includes(i))+'">'+(i+1)+'</i>').join('')+'</span>';
}
function nlhWarScope(d){
 const mask=({single:[4],row:[3,4,5],column:[1,4,7],all:[0,1,2,3,4,5,6,7,8]})[d?.pattern];
 if(!mask)return '<small class="war-scope-note">Phạm vi có điều kiện hoặc chưa xác minh.</small>';
 return '<div class="war-scope" data-war-scope="'+hsEsc(d.pattern)+'"><span class="war-mask" aria-label="Phạm vi minh họa">'+Array.from({length:9},(_,i)=>'<i data-war-mask-slot="'+i+'" data-war-mask-on="'+String(mask.includes(i))+'"></i>').join('')+'</span><small><b>'+hsEsc(btPattern(d.pattern))+'</b>Phạm vi mẫu, không phải mục tiêu thật.</small></div>';
}

// FORMATION-01.4 — read-only tactical intelligence.
// All shapes come from native descriptors/plans; sample anchors are not predictions.
// Never invoke p2Skill/p2Target/p2Perform, RNG, or any Save action in this viewer.
const warImpactLabels={single:'Đơn mục tiêu',double:'Hai đòn · có điều kiện',row:'Hàng ngang',column:'Hàng dọc',all:'Toàn phe',back:'Tuyến hậu quân',heal:'Hồi phục',morale:'Hỗ trợ sĩ khí',unknown:'Chưa xác minh'};
const warImpactTargets={RANDOM_ENEMY:'Địch ngẫu nhiên',LOWEST_HP_ENEMY:'Địch có HP thấp nhất',LEAST_TROOPS:'Địch có HP thấp nhất (adapter ít quân)',REAR_DEPTH_LINE:'Tuyến sâu nhất theo P2',ALL_ENEMIES:'Toàn phe địch',ALL_UNITS_EXCEPT_SELF:'Mọi đơn vị trừ bản thân',SELF:'Bản thân',RANDOM_ALLY:'Đồng minh ngẫu nhiên',ALL_ALLIES:'Toàn phe ta',OTHER_ALLIES:'Đồng minh khác bản thân'};
const warImpactScopes={targets:'Mục tiêu trúng đòn',enemies:'Toàn phe địch',allies:'Toàn phe ta',self:'Bản thân','other-allies':'Đồng minh khác bản thân','lowest-ally':'Đồng minh thấp nhất','highest-ally':'Đồng minh cao nhất','least-enemy':'Địch thấp nhất','highest-enemy':'Địch cao nhất','least-troops-enemy':'Địch ít quân'};
const warImpactPct=n=>Number((n*100).toFixed(2)).toLocaleString('vi-VN')+'%';

// FORMATION-01.8 — owner rejected the hand-drawn SVG set.
// Reuse the original painted Royal Crimson WebP art and the original R4
// battle paintings already embedded in the same offline HTML. These are
// category motifs, not claims that an item is equipped or a new effect exists.
const warIconArt=Object.freeze({
 single:'gear_weapon_spear',row:'gear_weapon_glaive',column:'gear_weapon_spear',all:'gear_book_tactics_scroll',back:'gear_weapon_bow',double:'icon_campaign',
 heal:'gear_artifact_pearl_necklace',morale:'gear_support_war_drum',moraleUp:'gear_support_war_drum',moraleDown:'gear_support_war_drum',moraleGuard:'gear_shield_dragon',moraleLock:'gear_artifact_command_seal',
 damage:'gear_weapon_sword',attackUp:'gear_weapon_glaive',attackDown:'gear_weapon_glaive',shield:'gear_shield_dragon',break:'gear_weapon_spear',
 control:'gear_artifact_command_seal',silence:'gear_book_tactics_scroll',fire:'r4_fire',poison:'gear_artifact_jade_ring',cleanse:'gear_book_feather_fan',leech:'gear_artifact_phoenix_hairpin',
 crit:'icon_campaign',counter:'gear_armor_bracers',magic:'r4_bagua',troop:'icon_barracks',info:'gear_book_tactics_scroll',unknown:'icon_jade',effect:'icon_jade',
 ...(window.__NL_AF_WAR_ICONS__||{})
});
const warRasterBound=new Set();
function nlhWarRasterUri(asset){return window.__RC_UI_ASSETS__?.[asset]||window.__NL_WAR_R51_ART__?.[asset]||'';}
function nlhWarRasterValid(src){return typeof src==='string'&&/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src);}
function nlhWarBindRaster(asset){
 if(warRasterBound.has(asset))return asset;
 const src=nlhWarRasterUri(asset);
 if(!nlhWarRasterValid(src))return asset==='icon_jade'?'':nlhWarBindRaster('icon_jade');
 let style=document.getElementById('nl-war-raster-art');
 if(!style){style=document.createElement('style');style.id='nl-war-raster-art';document.head.append(style);}
 // One style rule per unique original asset; never serialize a data URI
 // into all the troop slots or into the per-render hero roster markup.
 style.sheet.insertRule('.war-raster-glyph[data-war-art="'+asset+'"]{background-image:url("'+src+'")}',style.sheet.cssRules.length);
 warRasterBound.add(asset);return asset;
}
const warIconTones={single:'gold',row:'gold',column:'gold',all:'gold',back:'gold',double:'gold',heal:'jade',morale:'amber',moraleUp:'jade',moraleDown:'red',moraleGuard:'jade',moraleLock:'violet',damage:'gold',attackUp:'gold',attackDown:'red',shield:'jade',break:'red',control:'violet',silence:'violet',fire:'ember',poison:'venom',cleanse:'jade',leech:'red',crit:'gold',counter:'gold',magic:'violet',troop:'gold',info:'neutral',unknown:'neutral',effect:'neutral'};
const warIconMechanics=Object.freeze({
 'periodic-poison':'poison','poison-transmission':'poison','periodic-burn':'fire','spreading-burn':'fire','fire-god':'fire',
 'instant-cleanse':'cleanse','instant-dispel':'cleanse','one-action-control':'control','sleep-wakes-on-damage':'control','random-ally-attack':'control','low-troop-confusion-vulnerability':'control','skill-silence':'silence',
 'periodic-morale-loss':'moraleDown','half-morale-gain':'moraleDown','no-morale-gain':'moraleLock','negative-morale-immunity':'moraleGuard','morale-on-damage':'moraleUp','morale-on-normal-or-counter':'moraleUp',
 'periodic-healing':'heal','healing-received-increase':'heal','consume-stack-and-heal-on-damage':'heal','healing-reduction':'break','no-healing-received':'break','lifesteal':'leech',
 'damage-to-one':'shield','damage-reduction':'shield','one-hit-shield':'shield','max-hp-shield':'shield','reject-all-new-status':'shield','reject-new-harmful-status':'shield','debuff-resistance':'shield','all-defense-increase-stackable':'shield','low-troop-defense':'shield','defense-per-beneficial-effect':'shield',
 'physical-attack-increase':'attackUp','tactic-attack-increase':'attackUp','magic-attack-increase':'attackUp','attack-increase':'attackUp','stackable-attack-increase':'attackUp','tactic-attack-increase-stackable':'attackUp','dragon-attack-increase':'attackUp',
 'physical-attack-reduction':'attackDown','tactic-attack-reduction':'attackDown','magic-attack-reduction':'attackDown','attack-reduction':'attackDown',
 'defense-reduction':'break','tactic-defense-reduction':'break','magic-defense-reduction':'break','all-defense-reduction':'break','progressive-vulnerability':'break',
 'critical-increase':'crit','critical-damage-target':'crit','counter-increase':'counter','damage-triggered-counter':'counter'
});
const warLegacyIcons={burn:'fire',poison:'poison',daze:'control',stun:'control',silence:'silence',guard:'shield',heal:'heal'};
function nlhWarIconKey(key){return Object.hasOwn(warIconArt,key)?key:'effect';}
function nlhWarIcon(key){
 key=nlhWarIconKey(key);
 const asset=nlhWarBindRaster(warIconArt[key]);
 return '<span class="war-tactical-glyph war-raster-glyph" data-war-art="'+asset+'" aria-hidden="true"></span>';
}
function nlhWarIconAttrs(t,focus=false){
 const full=t.detail||t.label,key=nlhWarIconKey(t.icon);
 return ' data-war-tactical-icon="'+key+'" data-war-icon-label="'+hsEsc(t.label)+'" data-war-icon-note="'+hsEsc(full)+'" data-tone="'+warIconTones[key]+'"'+(focus?' tabindex="0"':'')+' role="img" aria-label="'+hsEsc(full)+'" title="'+hsEsc(full)+'"';
}
function nlhWarToken(icon,label,value,detail){return {icon:nlhWarIconKey(icon),label:String(label),value:String(value||''),detail:String(detail||label)};}
function nlhWarChip(t,compact=false){
 const key=nlhWarIconKey(t.icon);
 return '<span class="war-tactical-chip'+(compact?' war-tactical-compact':'')+'"'+nlhWarIconAttrs(t,true)+'>'+nlhWarIcon(key)+'</span>';
}
function nlhWarChipStrip(tokens,compact=false){
 const list=Array.isArray(tokens)?tokens:[],shown=compact?list.slice(0,4):list;
 return '<div class="war-tactical-strip'+(compact?' war-tactical-compact-strip':'')+'">'+shown.map(t=>nlhWarChip(t,compact)).join('')+(shown.length<list.length?nlhWarChip(nlhWarToken('info','Hiệu ứng bổ sung','+'+(list.length-shown.length),list.slice(shown.length).map(t=>t.detail).join(' · ')),true):'')+'</div>';
}
function nlhWarNormalPattern(u){
 const elite=u?.nlMobileElite?.plans?.find(p=>p.pos===0),p=elite||u?.nlMobileTroop?.plan;
 return !u||['drum','dancer'].includes(u.troop)?'unknown':Object.hasOwn(warImpactLabels,p?.pattern)?p.pattern:'single';
}
function nlhWarPatternToken(m){
 const key=Object.hasOwn(warImpactLabels,m?.pattern)?m.pattern:'unknown';
 return nlhWarToken(key,nlhWarImpactShort(m),'',nlhWarImpactShort(m)+' · Phạm vi minh họa, mục tiêu thật do P2 quyết định.');
}
function nlhWarSlotMarks(skill,u){
 const sk=Object.hasOwn(warImpactLabels,skill?.pattern)?skill.pattern:'unknown',np=nlhWarNormalPattern(u);
 const raw=skill?.warImpact||{},effects=[...(raw.applications||[]).map(a=>warIconMechanics[a.mechanic]),warLegacyIcons[raw.apply]].filter(Boolean);
 // Prefer a verified native effect over a generic sword; otherwise show pattern/type.
 const effect=effects.find(k=>['fire','poison','heal','shield','control','silence','cleanse','leech','break','moraleDown','moraleUp','moraleLock','moraleGuard'].includes(k));
 const kind=sk==='heal'?'heal':sk==='morale'?'morale':effect||(skill?.kind==='magic'?'magic':(['row','column','all','back','double'].includes(sk)?sk:sk==='unknown'?'unknown':'damage'));
 const normalKind=({infantry:'damage',spear:'single',cavalry:'row',archer:'back',strategist:'magic',support:'cleanse',drum:'morale',dancer:'morale'})[u?.troop]||'troop';
 const skillNote=(skill?.name||'Chưa xác minh')+' · '+warImpactLabels[sk]+(skill?.cost!=null?' · '+skill.cost+' SK':'')+' · P2 quyết định mục tiêu thật.';
 const normalNote=(u?nlhWarTroopName(u.id,u):'Chưa xác minh')+' · '+warImpactLabels[np]+' · '+(u?btNormal(u):'Chưa xác minh');
 const st=nlhWarToken(kind,'Chiến pháp','',skillNote),nt=nlhWarToken(normalKind,'Đánh thường','',normalNote);
 // The marks are children of the native slot button. They can be hovered,
 // but have no independent focus or mutation handler; clicks bubble.
 return '<span class="war-slot-marks"><i data-war-slot-kind="skill" data-pattern="'+sk+'"'+nlhWarIconAttrs(st)+'>'+(nlhAfSkillArt(skill?.name)||nlhWarIcon(st.icon))+'</i><i data-war-slot-kind="normal" data-pattern="'+np+'"'+nlhWarIconAttrs(nt)+'>'+(nlhAfEliteNormalArt(u)||nlhWarIcon(nt.icon))+'</i></span>';
}

function nlhWarSkillDescriptor(u){
 if(!u)return null;
 if(btPreviews.has(u)||u.r03Branch||(['drum','dancer'].includes(u.troop)&&game.troopModes?.[u.id]===u.troop))return btSkill(u,false);
 // Use the existing read-only quality/awakening API, not a simulated cast.
 const readout=window.__NL_HERO_SKILL_READOUT__?.(u.id);
 if(readout?.descriptor){
  const d={...readout.descriptor};
  if(readout.provenance==='awakening'&&['row','column','back'].includes(u.nlClassicWebPattern)&&d.pattern==='single'){
   d.pattern=u.nlClassicWebPattern;
   if(Number.isFinite(d.mult))d.mult*=.75;
  }
  return btDesc(d,readout.provenance==='quality'?'Theo phẩm chất':readout.provenance==='awakening'?'Chiến pháp thức tỉnh':'Chiến pháp trang bị');
 }
 return btSkill(u,false);
}
function nlhWarImpactModels(u,skill,slot){
 const tokens=[],raw=skill?.warImpact||{},pattern=warImpactLabels[skill?.pattern]?skill.pattern:'unknown';
 const add=(list,icon,label,value,detail)=>list.push(nlhWarToken(icon,label,value,detail));
 const field=(list,icon,label,v,unit='')=>{if(Number.isFinite(v)&&v!==0)add(list,icon,label,nlhFmt(v)+unit,label+' '+nlhFmt(v)+unit);};
 const turn=n=>Number.isFinite(n)&&n>0?n+'L':'';
 if(Number.isFinite(raw.mult)&&raw.mult>0){const v='×'+Number(raw.mult.toFixed(4)).toLocaleString('vi-VN');add(tokens,'damage','Hệ số',v,'Hệ số: '+v+' (chưa gồm phòng thủ / buff / sĩ khí)');}
 if(raw.hits>1)add(tokens,'double','Nhiều đòn','×'+raw.hits,raw.hits+' đòn theo hiệu lực chiến pháp.');
 field(tokens,'moraleDown','Giảm sĩ khí địch',raw.drainMorale,' SK');field(tokens,'moraleUp','Hỗ trợ sĩ khí',raw.bonusMorale,' SK');field(tokens,'moraleDown','Giảm sĩ khí địch',raw.enemyMorale,' SK');
 if(raw.apply){const name=NL_GAME_DATA.statusEffects?.effects?.[raw.apply]?.name||raw.apply,v=Number.isFinite(raw.applyChance)?warImpactPct(raw.applyChance):'';add(tokens,warLegacyIcons[raw.apply]||'effect',name,v,'Hiệu ứng: '+name+(v?' · '+v:''));}
 for(const a of raw.applications||[]){
  const name=a.name||a.kind;if(!name)continue;
  const value=[turn(a.turns),Number.isFinite(a.chance)?warImpactPct(a.chance):''].filter(Boolean).join(' · ');
  add(tokens,warIconMechanics[a.mechanic]||'effect',name,value,name+' · '+(warImpactScopes[a.scope]||a.scope||'phạm vi có điều kiện')+(Number.isFinite(a.turns)&&a.turns>0?' · '+a.turns+' lượt':'')+(Number.isFinite(a.chance)?' · '+warImpactPct(a.chance):''));
 }
 const unique=list=>[...new Map(list.map(t=>[t.detail,t])).values()];
 let side=['heal','morale'].includes(pattern)?'ally':pattern==='unknown'?'unknown':'enemy';
 if(raw.target==='ALL_UNITS_EXCEPT_SELF')side='both';
 const mode=raw.healTarget||raw.target||raw.moraleScope||'',skillTokens=unique(tokens);
 const skillModel={title:'Chiến pháp',name:skill?.name||'Chưa xác minh',pattern,side,mode,slot,kind:btLane(skill?.kind),cost:skill?.cost??null,origin:skill?.origin||'Chưa thi triển',classification:raw.classification||'',effects:skillTokens.map(t=>t.detail),icons:skillTokens,noHealing:!!raw.noHealing};
 const elite=u?.nlMobileElite?.plans?.find(p=>p.pos===0),ordinary=u?.nlMobileTroop?.plan,p=elite||ordinary;
 const normalTokens=[],support=['drum','dancer'].includes(u?.troop),np=nlhWarNormalPattern(u),ns=support?'ally':np==='unknown'?'unknown':'enemy',nm=np==='back'?'REAR_DEPTH_LINE':'';
 const n=(icon,label,value,detail)=>add(normalTokens,icon,label,value,detail);
 if(p){
  field(normalTokens,'moraleUp','Bản thân hồi',p.selfMorale,' SK');field(normalTokens,'moraleUp','Đồng đội hồi',p.teamMorale,' SK');
  field(normalTokens,'moraleUp','Đồng minh khác hồi',p.otherMorale,' SK');
  if(p.drain)n('moraleDown','Giảm sĩ khí','−'+p.drain+' SK',(p.allMorale?'Toàn phe địch':'Mục tiêu trúng đòn')+' −'+p.drain+' SK');
  if(p.enemyMorale)n('moraleDown','Giảm sĩ khí','−'+p.enemyMorale+' SK','Mục tiêu −'+p.enemyMorale+' SK');
  if(p.noMorale)n('moraleLock','Chặn sĩ khí','','Không tăng sĩ khí địch');
  if(p.oneMorale)n('morale','Sĩ khí 1 mục tiêu','','Chỉ tăng sĩ khí một mục tiêu');
  if(p.control)n('control','Hỗn loạn',warImpactPct(p.control),'Hỗn loạn · '+warImpactPct(p.control)+' · 1 lượt theo adapter');
  if(p.moraleLock)n('moraleLock','Mất sĩ khí',warImpactPct(p.moraleLock),'Mất sĩ khí · '+warImpactPct(p.moraleLock)+' · 1 lượt theo adapter');
  if(p.burn)n('fire','Thiêu đốt',turn(p.burn),'Thiêu đốt · '+p.burn+' lượt');
  if(p.poison)n('poison','Trúng độc',turn(p.poison),'Trúng độc · '+p.poison+' lượt');
  if(p.defDown)n('break','Giảm phòng thủ',turn(p.defTurns||2),'Giảm phòng thủ '+p.defDown+' · '+(p.defTurns||2)+' lượt');
  if(p.enemyDefense)n('break','Giảm phòng thủ',warImpactPct(p.enemyDefense),'Giảm phòng thủ mục tiêu '+warImpactPct(p.enemyDefense));
  if(p.enemyAttack)n('attackDown','Giảm tấn công',warImpactPct(p.enemyAttack),'Giảm tấn công mục tiêu '+warImpactPct(p.enemyAttack));
  if(p.extraMagic)n('magic','Thêm mưu thuật','×'+Number(p.extraMagic.toFixed(3)),'Thêm mưu thuật ×'+Number(p.extraMagic.toFixed(3)));
  if(p.repeat>1)n('double','Nhiều đòn','×'+p.repeat,p.repeat+' đòn theo kế hoạch tinh nhuệ');
  if(p.randomHits)n('double','Đòn ngẫu nhiên','+'+p.randomHits,'Thêm '+p.randomHits+' đòn ngẫu nhiên');
  if(p.moraleGuard)n('moraleGuard','Bảo vệ sĩ khí',turn(p.moraleGuard),'Bảo vệ sĩ khí · '+p.moraleGuard+' lượt');
  if(p.healChance)n('heal','Có thể hồi phục',warImpactPct(p.healChance),'Có thể hồi phục · '+warImpactPct(p.healChance));
  if(p.cleanse)n('cleanse','Giải bất lợi','','Giải hiệu ứng bất lợi bản thân');
  if(p.lifeSteal)n('leech','Hút HP',warImpactPct(p.lifeSteal),'Hút HP · '+warImpactPct(p.lifeSteal));
  if(p.teamShield)n('shield','Hộ thuẫn','','Hộ thuẫn đồng đội');
 }
 if(u&&!support&&np==='single')normalTokens.unshift(nlhWarToken('single','Đòn chính','','Đòn chính: một mục tiêu. Đòn phụ tùy điều kiện.'));
 if(support)normalTokens.unshift(nlhWarToken('morale','Hỗ trợ','',u.troop==='drum'?'Cổ vũ / hỗ trợ sĩ khí':'Vũ nữ / hỗ trợ'));
 const nt=unique(normalTokens);
 const normal={title:'Binh chủng · đánh thường',name:u?btTroop(u):'Chưa xác minh',pattern:np,side:ns,mode:nm,slot,kind:p?.kind?btLane(p.kind):'',origin:elite?'Kế hoạch đánh thường Tinh Nhuệ':ordinary?'Đòn đánh thường':support?'Hỗ trợ':'Đòn đánh cơ bản',classification:p?.classification||'',effects:nt.map(t=>t.detail),icons:nt};
 return [skillModel,normal];
}
function nlhWarImpactCells(m,anchor,side){
 const ids=[0,1,2,3,4,5,6,7,8],valid=Number.isInteger(anchor)&&anchor>=0&&anchor<9;
 if(m.side==='unknown'||(m.side!=='both'&&m.side!==side))return [];
 if(m.mode==='ALL_UNITS_EXCEPT_SELF')return side==='enemy'?ids:ids.filter(i=>i!==m.slot);
 if(side==='ally'){
  if(m.mode==='SELF')return m.slot>=0?[m.slot]:[];
  if(m.mode==='ALL_ALLIES')return ids;
  if(m.mode==='OTHER_ALLIES')return ids.filter(i=>i!==m.slot);
  // Random/conditional ally selection is not a certain hit. Mark one sample only.
  if(m.mode==='RANDOM_ALLY'&&valid)return [anchor];
  return [];
 }
 if(!valid)return [];
 if(m.pattern==='single')return [anchor];
 if(m.pattern==='row')return ids.filter(i=>Math.floor(i/3)===Math.floor(anchor/3));
 // Base P2 skill "back" selects one rear target; the troop adapter
 // "back" follows the target's depth line. A column descriptor stays a column.
 if(m.pattern==='back'&&m.title==='Chiến pháp')return [anchor];
 if(m.pattern==='column'||m.pattern==='back')return ids.filter(i=>i%3===anchor%3);
 if(m.pattern==='all')return ids;
 // Double and conditional patterns do not prove a spatial target count.
 return [];
}
function nlhWarImpactDefault(m){return m.pattern==='back'||m.mode==='REAR_DEPTH_LINE'?3:4;}
function nlhWarImpactGrid(m,anchor,side,interactive=false){
 const ids=side==='enemy'?[2,1,0,5,4,3,8,7,6]:[0,1,2,3,4,5,6,7,8],hit=new Set(nlhWarImpactCells(m,anchor,side));
 const tag=interactive?'button':'i',canPick=interactive&&((side==='enemy'&&['single','row','column','back'].includes(m.pattern)&&m.mode!=='ALL_UNITS_EXCEPT_SELF')||(side==='ally'&&m.mode==='RANDOM_ALLY'));
 const head=side==='enemy'?'ĐỊCH · Tiền → Hậu':'TA · Hậu → Tiền';
 return '<div class="war-impact-board" data-war-impact-side="'+side+'"><small>'+head+'</small><div class="war-impact-grid" role="group" aria-label="'+(side==='enemy'?'Trận đồ địch':'Trận đồ ta')+'">'+ids.map((i,index)=>{
  const h=hit.has(i),primary=canPick&&i===anchor,attrs=' data-war-impact-slot="'+i+'" data-war-impact-hit="'+(h?side==='enemy'?'damage':'support':'none')+'" data-war-impact-primary="'+String(primary)+'" style="--war-impact-delay:'+((index%3+Math.floor(index/3))*32)+'ms"';
  return '<'+tag+(interactive?' type="button" aria-label="Ô '+(i+1)+(h?' · phạm vi mẫu':'')+'"'+(canPick?' aria-pressed="'+String(primary)+'"':' disabled'):'')+attrs+'><span>'+(i+1)+'</span></'+tag+'>';
 }).join('')+'</div></div>';
}
function nlhWarImpactShort(m){
 const pattern=warImpactLabels[m.pattern]||warImpactLabels.unknown;
 if(m.mode==='ALL_UNITS_EXCEPT_SELF')return 'Hai phe · trừ bản thân';
 if(m.pattern==='back'&&m.title==='Chiến pháp')return 'Hậu quân · một mục tiêu';
 if(m.side==='ally')return warImpactTargets[m.mode]|| (m.pattern==='unknown'?'Hỗ trợ · tùy điều kiện':pattern);
 return pattern;
}
function nlhWarImpactInline(models){
 const wrap=document.createElement('section');wrap.className='war-impact-inline war-intel-unified';
 wrap.innerHTML='<header><b>CHIẾN THUẬT</b><button type="button" data-war-impact-open data-war-icon-label="Bản đồ tác động" data-war-icon-note="Mở đầy đủ phạm vi, hiệu ứng, số lượt, tỷ lệ và nguồn của hai cơ chế." data-war-tactical-icon="all" aria-label="Xem bản đồ tác động chi tiết">'+nlhWarIcon('all')+' Chi tiết ›</button></header><div class="war-impact-compare">'+models.map((m,i)=>{
  const pattern=nlhWarImpactShort(m),side=m.side==='ally'?'ally':'enemy';
  const range=nlhWarToken(nlhWarPatternToken(m).icon,'Phạm vi · '+pattern,'',pattern+' · '+(warImpactTargets[m.mode]||'Mục tiêu thật do P2 quyết định')+' · Ô sáng là minh họa.');
  const tokens=(m.icons||[]).filter(t=>t.icon!=='single');
  if(m.cost!=null)tokens.unshift(nlhWarToken('morale','Sĩ khí thi triển',m.cost+' SK','Sĩ khí thi triển: '+m.cost+' SK'));
  return '<div class="war-impact-mini '+(i===0?'nlux-intel-skill':'war-intel-troop')+'" data-war-intel-mechanic="'+(i===0?'skill':'normal')+'"><div class="war-intel-mechanic-map"'+nlhWarIconAttrs(range,true)+'>'+nlhWarImpactGrid(m,nlhWarImpactDefault(m),side)+'</div><div class="war-intel-mechanic-copy"><small class="war-mechanic-kicker">'+(i===0?'CHIẾN PHÁP':'ĐÁNH THƯỜNG')+'</small><b class="war-mechanic-name">'+hsEsc(m.name)+'</b>'+nlhWarChipStrip(tokens,true)+'</div><span class="war-mechanic-pattern" hidden>'+hsEsc(pattern)+'</span><span class="war-mechanic-source" hidden>'+hsEsc(m.origin||'')+'</span></div>';
 }).join('')+'</div><small class="war-impact-note">Ô sáng = phạm vi mẫu.</small>';
 wrap.querySelector('[data-war-impact-open]').dataset.warImpactModels=JSON.stringify(models);
 return wrap;
}
function nlhWarImpactOpen(models,name){
 if(battle||document.querySelector('.war-impact-dialog')||!Array.isArray(models)||models.length!==2)return;
 const dlg=document.createElement('dialog');dlg.className='war-impact-dialog';dlg.setAttribute('aria-label','Bản đồ tác động chiến thuật');
 dlg.innerHTML='<header><div><small>QUÂN CƠ PHỦ · P2</small><h2>'+hsEsc(name)+' · Bản đồ tác động</h2></div><button type="button" data-war-impact-close>Đóng ×</button></header><div class="war-impact-layout"></div><footer><span><i data-hit="damage"></i> Phạm vi địch mẫu</span><span><i data-hit="support"></i> Phạm vi đồng minh mẫu</span><small>Chọn ô minh họa · P2 quyết định mục tiêu thật, số đòn, hiệu ứng và sát thương.</small></footer>';
 const layout=dlg.querySelector('.war-impact-layout'),anchors=models.map(nlhWarImpactDefault);
 function paint(i,animate=false){
  const m=models[i],a=anchors[i];let card=layout.querySelector('[data-war-impact-card="'+i+'"]');
  if(!card){card=document.createElement('section');card.dataset.warImpactCard=String(i);card.className='war-impact-card';layout.append(card);}
  const boards=m.side==='both'?['enemy','ally']:[m.side==='ally'?'ally':'enemy'];
  const target=warImpactTargets[m.mode]|| (m.pattern==='unknown'||m.pattern==='double'||m.side==='ally'?'Theo điều kiện P2 · chưa xác minh ô cụ thể':'Xung quanh mục tiêu chính do P2 chọn');
  const expanded=!!card.querySelector('.war-impact-detail[open]');
  const notes=m.effects?.length?nlhWarChipStrip(m.icons||[])+'<details class="war-impact-detail"'+(expanded?' open':'')+'><summary>Hiệu lực</summary><ul>'+m.effects.map(s=>'<li>'+hsEsc(s)+'</li>').join('')+'</ul></details>':'<p>Chưa xác minh hiệu ứng phụ.</p>';
  card.innerHTML='<div class="war-impact-title"><small>'+hsEsc(m.title)+'</small><h3 class="af-skill-heading af-skill-heading-detail">'+(i===0?nlhAfSkillArt(m.name):'')+'<span class="af-skill-label">'+hsEsc(m.name)+'</span></h3><strong class="war-pattern-title">'+nlhWarIcon(nlhWarPatternToken(m).icon)+hsEsc(nlhWarImpactShort(m))+'</strong><span>'+hsEsc([m.kind,m.cost!=null?m.cost+' SK':'',m.noHealing?'Không trực tiếp hồi HP':''].filter(Boolean).join(' · '))+'</span></div><div class="war-impact-boards">'+boards.map(side=>nlhWarImpactGrid(m,a,side,true)).join('')+'</div><p class="war-impact-target">'+hsEsc(target)+'</p><section class="war-impact-effects"><b>Hiệu ứng</b>'+notes+'</section>';
  if(animate){card.classList.add('war-impact-animate');setTimeout(()=>card.classList.remove('war-impact-animate'),450);}
 }
 models.forEach((_,i)=>paint(i,true));
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.matches('[data-war-impact-close]')){dlg.close();return;}
  if(!b.matches('[data-war-impact-slot]')||b.disabled)return;
  const i=Number(b.closest('[data-war-impact-card]')?.dataset.warImpactCard),a=Number(b.dataset.warImpactSlot);
  if(!models[i]||!Number.isInteger(a)||a<0||a>8)return;
  anchors[i]=a;paint(i,true);
  const next=layout.querySelector('[data-war-impact-card="'+i+'"] [data-war-impact-slot="'+a+'"]:not([disabled])');next?.focus({preventScroll:true});
 });
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-war-impact-open]');
 if(!b||!b.closest('[data-war-room="1"]'))return;
 try{const models=JSON.parse(b.dataset.warImpactModels||'[]');const id=b.closest('[data-war-room="1"]').dataset.warSelected;nlhWarImpactOpen(models,nlhHero(id).name);}catch(_){/* Invalid display data cannot affect native state. */}
});
if(window.__P2_ENABLE_QA__)window.__NL_WAR_IMPACT_QA__=Object.freeze({cells:nlhWarImpactCells,defaultAnchor:nlhWarImpactDefault,iconKeys:()=>Object.keys(warIconArt),effectIcon:mechanic=>warIconMechanics[mechanic]||'effect',rasterInventory:()=>Object.entries(warIconArt).map(([icon,asset])=>({icon,asset,valid:nlhWarRasterValid(nlhWarRasterUri(asset))}))});

function nlhWarOpenPlans(){
 if(battle||document.querySelector('.war-plan-dialog'))return;
 const valid=P3_PRESETS.filter(p=>FORMATIONS[p.formation]&&Array.isArray(p.slots)&&p.slots.every(i=>Number.isInteger(i)&&i>=0&&i<9)&&new Set(p.slots).size===p.slots.length);
 if(!valid.length)return;
 let choice=valid.find(p=>p.id===game.p3PresetId)||valid[0];
 const dlg=document.createElement('dialog');dlg.className='war-plan-dialog';dlg.setAttribute('aria-label','Trận pháp và mẫu triển khai');
 dlg.innerHTML='<header><div><small>QUÂN CƠ PHỦ</small><h2>Chọn trận hình</h2></div><button type="button" data-war-close>Đóng ×</button></header><div class="war-plan-layout"><section class="war-plan-list" aria-label="Danh mục trận hình"></section><aside class="war-plan-preview" aria-live="polite"></aside></div><footer><span>Chọn mẫu không di chuyển tướng. Xếp theo mẫu là thao tác riêng.</span><button type="button" data-war-apply-plan>Chọn phương án</button></footer>';
 const list=dlg.querySelector('.war-plan-list'),preview=dlg.querySelector('.war-plan-preview');
 for(const [family,f] of Object.entries(FORMATIONS)){
  const plans=valid.filter(p=>p.formation===family);if(!plans.length)continue;
  const group=document.createElement('section');group.className='war-plan-group';const h=document.createElement('h3');h.textContent=f.name;group.append(h);
  const grid=document.createElement('div');grid.className='war-plan-cards';
  for(const p of plans){const b=document.createElement('button');b.type='button';b.dataset.warPlanId=p.id;b.innerHTML=nlhWarMask(p)+'<b>'+hsEsc(p.title.startsWith(f.name+' · ')?p.title.slice(f.name.length+3):p.title)+'</b>';grid.append(b);}
  group.append(grid);list.append(group);
 }
 function paint(){
  const f=FORMATIONS[choice.formation]||{};
  for(const b of list.querySelectorAll('[data-war-plan-id]'))b.setAttribute('aria-pressed',String(b.dataset.warPlanId===choice.id));
  preview.dataset.warPreviewId=choice.id;
  preview.innerHTML='<small>PHƯƠNG ÁN XEM TRƯỚC</small><h3>'+hsEsc(choice.title)+'</h3>'+nlhWarMask(choice)+'<p>'+hsEsc(f.desc||'')+'</p><div class="war-plan-mods">'+[['atk','Công'],['def','Thủ'],['int','Mưu'],['crit','Bạo kích']].filter(([k])=>typeof f[k]==='number'&&Number.isFinite(f[k])).map(([k,label])=>'<span>'+label+' <b>'+(f[k]>0?'+':'')+Number((100*f[k]).toFixed(2)).toLocaleString('vi-VN')+'%</b></span>').join('')+'</div><small>Hệ số P2 hiện hành · chưa có cấp trận riêng. Vị trí mẫu không phải vị trí bắt buộc.</small>';
 }
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-war-close')){dlg.close();return;}
  if(b.hasAttribute('data-war-apply-plan')){const id=choice.id;dlg.close();nlhBuxSetPlan(id,false);return;}
  const next=valid.find(p=>p.id===b.dataset.warPlanId);if(next){choice=next;paint();}
 });
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 document.body.append(dlg);paint();dlg.showModal();
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-war-plans]');if(b&&!b.disabled)nlhWarOpenPlans();});


// FORMATION-01.3 — contextual RPG tooltip and native action feedback.
// One lazily created tooltip; no simulation, idle loop, new asset or render.
(()=>{
 const rootSelector='#view .nl-command-deployment[data-war-room="1"]:not(.nl-pane-hidden)',dialogSelector='.war-plan-dialog[open],.war-impact-dialog[open]';
 const desktop=matchMedia('(min-width:1000px) and (min-aspect-ratio:4/3)');
 const selector='[data-war-icon-label],[data-slot],[data-choose-hero],[data-war-plans],[data-bux-arrange],[data-bux-remove],[data-bux-clear-selection],[data-bt-deploy-inspect],[data-nl-deploy-route],[data-nl-deploy-army],[data-war-roster-step],[data-war-clear-filter],[data-nlux-roster-query],[data-war-roster-state],[data-war-roster-troop],[data-nl-command-formation],[data-bux-plan],.e01-modifier,.nlux-deploy-summary>span,.nlux-intel-skill,.war-intel-troop,.e01-provenance,[data-war-plan-id],[data-war-apply-plan]';
 const txt=(el,sel)=>el.querySelector(sel)?.textContent.trim()||'';
 let target=null,tip=null,timer=0,oldTitle=null,mutedUntil=0;
 function anchor(el){if(!desktop.matches)return null;const a=el?.closest?.(selector);return a&&(a.closest(rootSelector)||a.closest(dialogSelector))?a:null;}
 const help=[
  ['[data-war-plans]','Đổi mẫu trận','Xem 29 mẫu thuộc 11 họ trận pháp. Xem trước không thay đổi đội hình.'],
  ['[data-war-apply-plan]','Chọn phương án','Áp dụng mẫu đã chọn; không tự xếp lại tướng.'],
  ['[data-bux-arrange]','Xếp theo mẫu','Sắp xếp lại các tướng đang xuất trận vào vị trí mẫu. Không bổ sung tướng dự bị.'],
  ['[data-bux-remove]','Rút tướng','Rút tướng đã chọn khỏi trận vị, không giải tán võ tướng.'],
  ['[data-bux-clear-selection]','Bỏ chọn','Đóng lựa chọn; không thay đổi đội hình.'],
  ['[data-bt-deploy-inspect]','Chi tiết tướng','Mở hồ sơ chiến đấu của tướng đang chọn.'],
  ['[data-nl-deploy-route]','Tiếp tục chinh phạt','Mở chuẩn bị chiến dịch với đội hình hiện tại. Chưa bắt đầu trận đánh.'],
  ['[data-nl-deploy-army]','Đổi binh chủng','Mở chức năng binh chủng native; không đổi quân tại đây.'],
  ['[data-war-roster-step]','Đổi trang võ tướng','Chuyển trang trong danh sách đã lọc.'],
  ['[data-war-clear-filter]','Xóa bộ lọc','Khôi phục toàn bộ võ tướng sở hữu; không thay đổi trận vị.'],
  ['[data-nlux-roster-query]','Tìm võ tướng','Tìm theo tên hoặc ID; hỗ trợ tên không dấu.'],
  ['[data-war-roster-state]','Trạng thái võ tướng','Lọc xuất trận, dự bị, đủ quân hoặc thiếu quân.'],
  ['[data-war-roster-troop]','Binh chủng','Lọc theo tên binh chủng thực tế của tướng.'],
  ['[data-nl-command-formation]','Trận pháp','Chọn họ trận pháp; không tự di chuyển tướng.'],
  ['[data-bux-plan]','Chiến thuật','Chọn phương án của trận pháp hiện hành. Xếp theo mẫu là thao tác riêng.']
 ];
 function payload(a,title){
  if(a.matches('[data-war-icon-label]'))return {heading:a.dataset.warIconLabel,note:a.dataset.warIconNote,icon:a.dataset.warTacticalIcon,tone:a.dataset.tone==='red'?'warn':'gold'};
  if(a.matches('[data-slot]')){
   const i=Number(a.dataset.slot),name=txt(a,'.nl-deploy-name>b'),lane=['Hậu quân','Trung quân','Tiền quân'][i%3];
   const marks=a.querySelector('.war-slot-marks'),sk=marks?.querySelector('[data-war-slot-kind="skill"]')?.dataset.pattern,np=marks?.querySelector('[data-war-slot-kind="normal"]')?.dataset.pattern;
   const canvas=a.querySelector('canvas[data-war-troop-showcase="1"]'),binding=canvas?.dataset.troopArtBinding,artText=binding==='original-source-id'?'Chibi gốc theo ID':binding==='elite-source-id'?'Chibi tinh nhuệ đúng ID':binding==='premium-source-family-tier'?'Chibi đại diện theo loại/bậc':'';
   return {heading:name||'Trận vị '+(i+1),meta:'Ô '+(i+1)+' · '+lane,rows:name?[['Binh chủng',txt(a,'.nl-deploy-name>small'),'troop'],...(artText?[['Mỹ thuật',artText]]:[]),['Quân số',txt(a,'.war-unit-count'),'troop'],['Chiến pháp',txt(a,'.bt-deploy-skill'),'damage'],['Phạm vi skill',warImpactLabels[sk]||'Chưa xác minh',sk||'unknown'],['Đánh thường',warImpactLabels[np]||'Chưa xác minh',np||'unknown']]:[],note:name?(marks?'Chọn tướng để xem hiệu ứng chi tiết.':(title||'').replace(name+' · ','')):(a.dataset.nluxSuggested==='true'?'Vị trí trong mẫu trận pháp hiện tại. ':'')+'Chọn võ tướng trước, sau đó chọn ô để bố trí.',tone:a.dataset.buxReady==='0'?'warn':name?'ready':'gold',portrait:!!name};
  }
  if(a.matches('[data-choose-hero]')){
   const id=a.dataset.chooseHero,d=game.hero[id],name=txt(a,'.nl-deploy-card-copy>b')||nlhHero(id).name,slot=game.slots.indexOf(id);
   return {heading:name,meta:slot>=0?'Đang xuất trận · ô '+(slot+1):'Tướng dự bị',rows:[['Cấp',nlhFmt(d?.level||1)],['Binh chủng',nlhWarTroopName(id)],['Quân số',nlhFmt(d?.troops||0)]],note:'Chọn tướng để xem chiến pháp và bố trí trận vị.',tone:Number(d?.troops)>=30?'ready':'warn',portrait:true};
  }
  if(a.matches('[data-war-plan-id]')){
   const p=P3_PRESETS.find(p=>p.id===a.dataset.warPlanId),f=p&&FORMATIONS[p.formation];if(!p||!f)return null;
   const rows=[['Vị trí mẫu',p.slots.map(i=>i+1).join(' · ')]];
   for(const [k,label] of [['atk','Công'],['def','Thủ'],['int','Mưu'],['crit','Bạo kích']])if(Number.isFinite(f[k]))rows.push([label,(f[k]>0?'+':'')+Number((100*f[k]).toFixed(2)).toLocaleString('vi-VN')+'%']);
   return {heading:p.title,meta:'Xem trước trận hình · P2',rows,note:(f.desc||'')+' Chọn mẫu không tự di chuyển tướng.'};
  }
  if(a.matches('.e01-modifier')){const v=Number(a.dataset.value);return {heading:txt(a,'span')+' '+txt(a,'b'),meta:'Hiệu quả trận pháp · P2',note:'Hệ số trận pháp hiện hành, không phải cấp trận hoặc chỉ số trang bị riêng.',tone:v<0?'warn':v>0?'ready':'gold'};}
  if(a.matches('.nlux-deploy-summary>span')){
   const label=txt(a,'small'),detail={'SẴN SÀNG':'Số tướng xuất trận có ít nhất 30 quân theo điều kiện sẵn sàng hiện hành.','BINH LỰC':'Tổng quân số của các tướng đang xuất trận.','DỰ BỊ':'Quân dự bị hiện có; không tính vào binh lực xuất trận.'};
   return {heading:label+' · '+txt(a,'b'),note:detail[label]||''};
  }
  if(a.matches('[data-war-intel-mechanic]')){
   return {heading:txt(a,'.war-mechanic-name'),meta:a.dataset.warIntelMechanic==='skill'?'Chiến pháp':'Binh chủng · đánh thường',rows:[['Phạm vi',txt(a,'.war-mechanic-pattern')],['Nguồn',txt(a,'.war-mechanic-source')]],note:'Mở Chi tiết để xem đầy đủ hiệu ứng, phạm vi mẫu và điều kiện P2.'};
  }
  if(a.matches('.nlux-intel-skill'))return {heading:txt(a,'b'),meta:'Chiến pháp của tướng đang chọn',rows:[['Phạm vi',txt(a,':scope>span')],['Nguồn',a.querySelector('.war-skill-origin')?.getAttribute('title')||''],['Sĩ khí',txt(a,'.war-skill-origin'),'morale']],note:'Sơ đồ chỉ minh họa phạm vi. P2 xác định mục tiêu và hiệu quả thực tế.'};
  if(a.matches('.war-intel-troop'))return {heading:'Đánh thường',note:txt(a,'span')};
  if(a.matches('.e01-provenance'))return {heading:'Hiệu quả trận pháp',note:'Đổi trận pháp để so sánh chỉ số. Xếp theo mẫu để thay vị trí các tướng.'};
  const row=help.find(([s])=>a.matches(s));return row?{heading:row[1],note:row[2]+(a.disabled?' Thao tác hiện không khả dụng.':''),tone:a.disabled?'warn':'gold'}:null;
 }
 function hide(){
  clearTimeout(timer);timer=0;
  if(target){
   if(oldTitle!==null&&!target.hasAttribute('title'))target.setAttribute('title',oldTitle);
   const desc=(target.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!=='nl-war-ui-tooltip');
   if(desc.length)target.setAttribute('aria-describedby',desc.join(' '));else target.removeAttribute('aria-describedby');
  }
  target=null;oldTitle=null;if(tip)tip.remove();
 }
 function show(a){
  if(a!==target||!a.isConnected||!anchor(a)||!a.getClientRects().length){hide();return;}
  const d=payload(a,oldTitle);if(!d){hide();return;}
  if(!tip){tip=document.createElement('div');tip.id='nl-war-ui-tooltip';tip.className='war-ui-tooltip';tip.setAttribute('role','tooltip');}
  const head=document.createElement('header'),name=document.createElement('b');name.textContent=d.heading;
  const img=d.portrait&&a.querySelector('.nl-native-hero-portrait');
  if(img?.getAttribute('src')){const portrait=document.createElement('img');portrait.src=img.getAttribute('src');portrait.alt='';head.append(portrait);}
  if(d.icon){head.classList.add('war-tooltip-glyph-head');const af=a.querySelector(':scope>.af-skill-art');if(af)head.append(af.cloneNode(true));else head.insertAdjacentHTML('beforeend',nlhWarIcon(d.icon));}
  head.append(name);if(d.meta){const m=document.createElement('small');m.textContent=d.meta;head.append(m);}
  tip.replaceChildren(head);tip.dataset.tone=d.tone||'gold';
  if(d.rows?.some(row=>row[1])){
   const dl=document.createElement('dl');
   for(const [label,value,icon] of d.rows){if(!value)continue;const dt=document.createElement('dt'),dd=document.createElement('dd');if(icon){dt.classList.add('war-tooltip-glyph-label');dt.insertAdjacentHTML('beforeend',nlhWarIcon(icon));}dt.append(document.createTextNode(label));dd.textContent=value;dl.append(dt,dd);}
   tip.append(dl);
  }
  if(d.note){const p=document.createElement('p');p.textContent=d.note;tip.append(p);}
  const dlg=a.closest(dialogSelector),bounds=dlg?dlg.getBoundingClientRect():{left:0,top:0,right:innerWidth,bottom:innerHeight};
  const left=Math.max(8,bounds.left+8),right=Math.min(innerWidth-8,bounds.right-8),top=Math.max(8,bounds.top+8),bottom=Math.min(innerHeight-8,bounds.bottom-8);
  tip.style.maxWidth=Math.max(120,Math.min(310,right-left))+'px';tip.style.maxHeight=Math.max(40,bottom-top)+'px';
  tip.style.left=left+'px';tip.style.top=top+'px';tip.style.visibility='hidden';(dlg||document.body).append(tip);
  const r=a.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,gap=10;let x,y;
  if(r.right+gap+w<=right){x=r.right+gap;y=r.top+(r.height-h)/2;}
  else if(r.left-gap-w>=left){x=r.left-gap-w;y=r.top+(r.height-h)/2;}
  else{x=r.left+(r.width-w)/2;y=r.top-gap-h>=top?r.top-gap-h:r.bottom+gap;}
  tip.style.left=Math.max(left,Math.min(x,right-w))+'px';tip.style.top=Math.max(top,Math.min(y,bottom-h))+'px';tip.style.visibility='visible';
  const desc=new Set((a.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));desc.add(tip.id);a.setAttribute('aria-describedby',[...desc].join(' '));
 }
 function enter(a,delay){if(!a||target===a||performance.now()<mutedUntil)return;hide();target=a;oldTitle=a.getAttribute('title');if(oldTitle!==null)a.removeAttribute('title');timer=setTimeout(()=>show(a),delay);}
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')enter(anchor(e.target),180);});
 document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});
 document.addEventListener('focusin',e=>enter(anchor(e.target),100));
 document.addEventListener('focusout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});
 window.addEventListener('pointerdown',()=>{if(target){mutedUntil=performance.now()+350;hide();}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);
 window.addEventListener('resize',hide);
 document.addEventListener('scroll',()=>{if(target)hide();},true);
 document.addEventListener('nl:screen-page-changed',()=>{if(target)hide();});
 // Observe only actual native changes after the established event owner.
 function pulse(el){if(!el)return;el.classList.add('war-ui-pulse');setTimeout(()=>el.classList.remove('war-ui-pulse'),700);}
 window.addEventListener('click',e=>{
  const hit=anchor(e.target),a=hit?.closest('[data-slot],[data-choose-hero],[data-bux-arrange]')||hit;if(target)hide();if(!a)return;mutedUntil=performance.now()+350;
  if(a.matches('[data-war-plan-id]')){requestAnimationFrame(()=>{if(a.isConnected&&a.getAttribute('aria-pressed')==='true')pulse(a);});return;}
  if(!a.matches('[data-slot],[data-choose-hero],[data-bux-arrange]')||a.disabled)return;
  const before=game.slots.slice(),previous=selectedHero;
  requestAnimationFrame(()=>{
   const root=document.querySelector(rootSelector);if(!root)return;
   game.slots.forEach((id,i)=>{if(id!==before[i])pulse(root.querySelector('[data-slot="'+i+'"]'));});
   if(selectedHero&&selectedHero!==previous){
    const i=game.slots.indexOf(selectedHero);if(i>=0)pulse(root.querySelector('[data-slot="'+i+'"]'));
    pulse([...root.querySelectorAll('[data-choose-hero]')].find(b=>b.dataset.chooseHero===selectedHero));
   }
  });
 },true);
})();

function nlhDeployPortrait(button,id,lazy=false,late=false){
 const src=window.__NL_HERO_PORTRAIT__(id);
 if(!src){const mark=document.createElement('span');mark.className='e04-deploy-no-art';mark.textContent='Chưa có ảnh riêng';button.append(mark);return;}
 const img=document.createElement('img');img.className='nl-native-hero-portrait';if(late)img.dataset.warPortraitPending='1';else img.src=src;img.alt='';img.dataset.heroId=id;img.decoding='async';if(lazy)img.loading='lazy';button.classList.add('nl-native-hero-bound');button.append(img);
}
function nlhDeployCardDetail(button,desktop){
 const id=button.dataset.chooseHero,h=nlhHero(id),d=game.hero[id]||{};
 button.replaceChildren();nlhDeployPortrait(button,id,true);
 const text=document.createElement('span');text.className='nl-deploy-card-copy';
 const war=button.dataset.warCard==='1',troop=war?nlhWarTroopName(id):desktop?nlhDeployTroopName(id):nlhCurrentTroop(id).name;
 text.innerHTML='<b>'+hsEsc(h.name)+'</b><small>Cấp '+nlhFmt(d.level||1)+(war?'':' · '+hsEsc(troop))+'</small><small>'+nlhFmt(d.troops||0)+' quân</small>';button.append(text);
 if(war)button.title=h.name+' · '+troop+' · '+nlhFmt(d.troops||0)+' quân';
 const badge=document.createElement('span');badge.className='nl-deploy-card-state';badge.textContent=game.slots.includes(id)?'Xuất trận':'Dự bị';button.append(badge);
 if(desktop)button.dataset.e01Deployed=game.slots.includes(id)?'1':'0';
 button.dataset.nlhDeployReady='1';
 if(desktop){
  button.classList.toggle('selected',id===selectedHero);
  button.setAttribute('aria-pressed',String(id===selectedHero));
  button.dataset.nluxReady=String((Number(d.troops)||0)>=30);
 }
}
function nlhDeployPageDetails(event){
 if(event.detail?.tab!=='formation')return;
 const root=document.querySelector('#view .nl-command-deployment:not(.nl-pane-hidden)');
 if(!root)return;
 // Bind exact existing art on the mounted board, not in the detached HTML.
 // The page-change event is synchronous in the native window activation.
 if(root.dataset.warRoom==='1'){
  const field=root.querySelector('.nl-deploy-board'),scene=window.__NL_PREMIUM_SCENES__?.battle;
  if(field&&typeof scene==='string'&&scene.startsWith('data:image/')&&!field.style.getPropertyValue('--e01-scene'))field.style.setProperty('--e01-scene','url("'+scene+'")');
  for(const img of root.querySelectorAll('img[data-war-portrait-pending]')){
   const src=window.__NL_HERO_PORTRAIT__(img.dataset.heroId);if(src)img.src=src;
   delete img.dataset.warPortraitPending;
  }
 }
 // The existing fixed-window paginator owns the native button nodes and has
 // already applied its visibility classes. No new selector or gameplay action.
 // Only the old rich page and the new visible page need detail work.
 for(const button of root.querySelectorAll('[data-nlh-deploy-deferred].nl-pane-hidden[data-nlh-deploy-ready]')){
   button.replaceChildren();button.classList.remove('nl-native-hero-bound');delete button.dataset.nlhDeployReady;
 }
 for(const button of root.querySelectorAll('[data-nlh-deploy-deferred]:not(.nl-pane-hidden):not([data-nlh-deploy-ready])'))nlhDeployCardDetail(button,true);
}
document.addEventListener('nl:screen-page-changed',nlhDeployPageDetails);
// Rebuild native deployment presentation, preserving the original data-slot and
// data-choose-hero controls, their classes, and the native placement handlers.
// BUX01: explicit formation editing. Existing Save v5 fields remain authoritative.
function nlhBuxSetPlan(planId,arrange=false){
 if(battle)return false;
 const plan=P3_PRESETS.find(p=>p.id===planId);
 if(!plan||!FORMATIONS[plan.formation])return false;
 const active=game.slots.filter(Boolean);
 if(active.length>5||new Set(active).size!==active.length||active.some(id=>!game.roster.includes(id)||!game.hero[id]))return false;
 if(arrange){
  const positions=plan.slots;
  if(!Array.isArray(positions)||positions.length<active.length||new Set(positions).size!==positions.length||positions.some(i=>!Number.isInteger(i)||i<0||i>8))return false;
  // Preserve the exact active roster, including an intentionally empty lineup.
  const next=Array(9).fill(null);
  active.forEach((id,i)=>{next[positions[i]]=id;});
  game.slots.splice(0,9,...next);
 }
 game.formation=plan.formation;game.p3PresetId=plan.id;selectedHero=null;
 save();render();return true;
}
function nlhBuxSetFamily(family){
 const current=P3_PRESETS.find(p=>p.id===game.p3PresetId),plans=P3_PRESETS.filter(p=>p.formation===family);
 const choice=plans.find(p=>p.style===current?.style)||plans[0];
 return choice?nlhBuxSetPlan(choice.id,false):false;
}
function nlhBuxCommitSlots(next){
 const active=next.filter(Boolean);
 if(battle||next.length!==9||active.length>5||new Set(active).size!==active.length||active.some(id=>!game.roster.includes(id)||!game.hero[id]))return false;
 game.slots.splice(0,9,...next);selectedHero=null;save();render();return true;
}
// The main command workspace owns player-facing slot editing; legacy QA
// and historical migration APIs remain intact. Never fill from the bench.
document.addEventListener('click',e=>{
 const target=e.target.closest?.('button');if(!target||target.disabled||battle)return;
 const shell=target.closest('#view .nl-command-deployment');
 const consume=()=>{e.preventDefault();e.stopImmediatePropagation();};
 if(shell){
  if(target.matches('[data-choose-hero]')){
   const id=target.dataset.chooseHero;if(!game.roster.includes(id)||!game.hero[id])return;
   consume();selectedHero=selectedHero===id?null:id;render();return;
  }
  if(target.matches('[data-bux-remove]')){
   consume();const from=game.slots.indexOf(selectedHero);if(from>=0){const next=[...game.slots];next[from]=null;nlhBuxCommitSlots(next);}return;
  }
  if(target.matches('[data-bux-clear-selection]')){consume();selectedHero=null;render();return;}
  if(target.matches('[data-bux-arrange]')){consume();if(nlhBuxSetPlan(game.p3PresetId,true))toast('Đã xếp lại các tướng đang xuất trận');return;}
  if(target.matches('[data-slot]')){
   const i=Number(target.dataset.slot);if(!Number.isInteger(i)||i<0||i>8)return;
   consume();const here=game.slots[i]||null;
   if(!selectedHero){if(here){selectedHero=here;render();}return;}
   if(here===selectedHero){selectedHero=null;render();return;}
   if(!game.roster.includes(selectedHero)||!game.hero[selectedHero]){selectedHero=null;render();return;}
   const from=game.slots.indexOf(selectedHero),next=[...game.slots];
   if(from<0&&!here&&next.filter(Boolean).length>=5){toast('Đã đủ 5 tướng. Chọn ô có tướng để thay thế hoặc rút tướng trước.');return;}
   if(from>=0)next[from]=here; // occupied target swaps; empty target moves.
   next[i]=selectedHero;nlhBuxCommitSlots(next);return;
  }
 }
 // Explicit legacy/recommended plan buttons can rearrange the active team,
 // but cannot recruit or insert reserve heroes. Family changes never move slots.
 if(target.closest('#view')&&['formation','campaign'].includes(tab)){
  const plan=target.dataset.p3Preset;
  const family=target.dataset.nlwFormation||target.dataset.formation;
  if(plan&&P3_PRESETS.some(p=>p.id===plan)){consume();nlhBuxSetPlan(plan,true);}
  else if(family&&FORMATIONS[family]){consume();nlhBuxSetFamily(family);}
 }
},true);
const nlhPreviousFormation=typeof renderFormation==='function'?renderFormation:null;
if(nlhPreviousFormation)renderFormation=function(){
 const html=nlhPreviousFormation.apply(this,arguments);
 const e01Desktop=window.matchMedia('(min-width:1000px)').matches;
 const warDesktop=e01Desktop&&window.matchMedia('(min-aspect-ratio:4/3)').matches;
 const warWindow=warDesktop&&typeof window.__NL_WAR_REPAGE__==='function';
 const parseStart=performance.now(),t=document.createElement('template');
 // The native generator places the deployment root immediately before its
 // legacy formation selector. Preserve all unrelated HTML byte-for-byte;
 // if the exact boundary ever changes, use the previous full-template path.
 let start=0,end=html.length,isolated=false;
 if(warWindow){
  const a=html.indexOf('<div class="formation-wrap">'),b=a<0?-1:html.indexOf('<div class="panel mini-box" style="margin-top:16px"><h3>Trận pháp đang sử dụng</h3>',a);
  if(a>=0&&b>a){
   t.innerHTML=html.slice(a,b);
   if(t.content.children.length===1&&t.content.firstElementChild?.matches('.formation-wrap')){start=a;end=b;isolated=true;}
  }
 }
 if(!isolated)t.innerHTML=html;
 const parseMs=performance.now()-parseStart;
 const old=t.content.querySelector('.formation-wrap'),board=old?.querySelector('.formation-board'),roster=old?.querySelector('.roster-list');
 if(!old||!board||!roster)return html;
 const slots=[...board.querySelectorAll('[data-slot]')],buttons=[...roster.querySelectorAll('[data-choose-hero]')];
 if(slots.length!==9||!buttons.length)return html;
 const shell=document.createElement('section');shell.className='formation-wrap nl-command-deployment';
 shell.innerHTML='<section class="nl-deployment-field"><header class="nl-deploy-head"><div><small>QUÂN CƠ PHỦ</small><h2>Bày Binh Bố Trận</h2></div><label>Trận pháp<select data-nl-command-formation aria-label="Chọn trận pháp"></select></label><strong class="nl-deploy-count">'+game.slots.filter(Boolean).length+'/5 xuất trận</strong></header><div class="formation-board nl-deploy-board" aria-label="Trận đồ 3 nhân 3"><div class="nl-deploy-lanes"><span>Hậu quân</span><span>Trung quân</span><span>Tiền quân →</span></div><div class="nl-deploy-grid"></div></div><footer class="nl-deploy-foot"><span class="bux-selection-copy"></span><button type="button" data-bux-remove="1" class="nl-deploy-launch">Rút tướng</button><button type="button" data-bux-clear-selection="1" class="nl-deploy-launch">Bỏ chọn</button><button class="nl-deploy-launch" data-nl-deploy-army="1">Binh chủng</button><button class="nl-deploy-launch" data-nl-deploy-route="campaign">Chinh phạt ›</button></footer></section><aside class="nl-deploy-command"><header><small>ĐẠO QUÂN</small><h3>Võ tướng</h3><span>'+buttons.length+' tướng sở hữu</span></header><div class="roster-list nl-deploy-roster"></div></aside>';
 if(warDesktop)shell.dataset.warRoom='1';
 const choice=shell.querySelector('[data-nl-command-formation]');
 const forms=Object.entries(FORMATIONS);
 for(const [id,f] of forms){const o=document.createElement('option');o.value=id;o.textContent=f.name;if(id===game.formation)o.setAttribute('selected','');choice.append(o);}
 choice.disabled=!!battle||!forms.length;
 const currentPlan=P3_PRESETS.find(p=>p.id===game.p3PresetId);
 const planLabel=document.createElement('label');planLabel.className='bux-plan-label';planLabel.textContent='Chiến thuật';
 const planSelect=document.createElement('select');planSelect.dataset.buxPlan='1';planSelect.setAttribute('aria-label','Chọn chiến thuật');
 const plans=P3_PRESETS.filter(p=>p.formation===game.formation);
 for(const p of plans){const o=document.createElement('option');o.value=p.id;const name=FORMATIONS[p.formation]?.name||'';o.textContent=p.title.startsWith(name+' · ')?p.title.slice(name.length+3):p.title;o.title=p.title;if(p.id===currentPlan?.id)o.setAttribute('selected','');planSelect.append(o);}
 planSelect.disabled=!!battle||!plans.length;planLabel.append(planSelect);
 const arrange=document.createElement('button');arrange.type='button';arrange.dataset.buxArrange='1';arrange.className='nl-deploy-launch';arrange.textContent='Xếp theo mẫu';arrange.disabled=!!battle||!currentPlan||currentPlan.formation!==game.formation;
 const selection=shell.querySelector('.bux-selection-copy');
 selection.textContent=selectedHero&&game.roster.includes(selectedHero)?'Đã chọn '+nlhHero(selectedHero).name+' · chạm ô để đổi hoặc chuyển':'Chọn tướng hoặc ô có tướng để bố trí';
 shell.querySelector('[data-bux-remove]').disabled=!!battle||!selectedHero||!game.slots.includes(selectedHero);
 shell.querySelector('[data-bux-clear-selection]').disabled=!!battle||!selectedHero;
 const inspect=document.createElement('button');inspect.type='button';inspect.className='nl-deploy-launch';inspect.dataset.btDeployInspect='1';inspect.textContent='Chi tiết tướng';inspect.disabled=!selectedHero||!game.roster.includes(selectedHero);shell.querySelector('.nl-deploy-foot').append(inspect);
 const field=shell.querySelector('.nl-deploy-board'),grid=shell.querySelector('.nl-deploy-grid'),pick=shell.querySelector('.nl-deploy-roster');
 // E01 only: compose the existing deployment controls in a three-column
 // desktop workbench. Formation IDs and the native slot order are unchanged.
 const deployTroopName=nlhDeployTroopName;
 let rebuildIntel=null,selectedUnit=null;
 if(e01Desktop){
  shell.dataset.e01Premium='1';shell.dataset.nluxRebuild='formation-r2';
  const f=FORMATIONS[game.formation]||{},side=document.createElement('aside');
  side.className='e01-formation-info';
  side.innerHTML='<header><small>QUÂN CƠ PHỦ</small><h3>Trận hình</h3></header><div class="e01-formation-choice"></div><h3 class="e01-section-title">Hiệu quả trận pháp</h3><p class="e01-formation-desc">'+hsEsc(f.desc||'Trận hình hiện tại')+'</p><div class="e01-modifiers"></div><small class="e01-provenance">Hiệu lực trận hình</small><div class="e01-mini-wrap"><h3 class="e01-section-title">Sơ đồ triển khai</h3><div class="e01-mini-lanes"><span>Hậu</span><span>Trung</span><span>Tiền</span></div><div class="e01-mini-grid" aria-label="Chín vị trí trận hình"></div><p>Tiền quân ở bên phải</p></div>';
  const label=choice.closest('label');side.querySelector('.e01-formation-choice').append(label,planLabel,arrange);
  side.querySelector('.e01-mini-wrap>p').textContent='Ô sáng: quân thật · viền: mẫu gợi ý';
  side.querySelector('.e01-provenance').textContent='P2 hiện hành · chưa có cấp trận riêng';
  const active=game.slots.filter(id=>id&&game.hero[id]),ready=active.filter(id=>Number(game.hero[id].troops)>=30);
  const troopTotal=active.reduce((n,id)=>n+Math.max(0,Number(game.hero[id].troops)||0),0);
  const rosterPanel=shell.querySelector('.nl-deploy-command');
  const rosterHead=rosterPanel.querySelector('header');
  rosterHead.innerHTML='<small>DANH SÁCH QUÂN ĐOÀN</small><h3>Chọn võ tướng</h3><span>'+buttons.length+' sở hữu</span>';
  const find=document.createElement('form');find.className='nlux-roster-search';find.dataset.nluxRosterSearch='1';
  find.innerHTML='<label><span class="nlux-visually-hidden">Tìm võ tướng theo tên</span><input data-nlux-roster-query placeholder="Tìm tên tướng" autocomplete="off"></label><button type="submit">Tìm</button><small data-nlux-roster-status aria-live="polite">Chọn tướng → chọn trận vị</small>';
  rosterHead.after(find);
  if(warDesktop){
   rosterHead.innerHTML='<h3>Võ tướng</h3><span data-war-roster-total>'+buttons.length+' sở hữu</span>';
   find.dataset.warFilter='1';
   find.innerHTML='<label><span class="nlux-visually-hidden">Tìm tên hoặc ID võ tướng</span><input data-nlux-roster-query placeholder="Tìm tướng" autocomplete="off"></label><select data-war-roster-state aria-label="Trạng thái võ tướng"><option value="all">Tất cả tướng</option><option value="active">Đang xuất trận</option><option value="reserve">Dự bị</option><option value="ready">Đủ quân</option><option value="short">Thiếu quân</option></select><select data-war-roster-troop aria-label="Binh chủng"><option value="">Mọi binh chủng</option></select><button type="submit">Tìm</button><button type="button" data-war-clear-filter>×</button><small data-nlux-roster-status aria-live="polite"></small><div class="war-roster-pager"><button type="button" data-war-roster-step="-1" aria-label="Trang tướng trước">‹</button><output data-war-roster-page>1/1</output><button type="button" data-war-roster-step="1" aria-label="Trang tướng sau">›</button></div>';
   nlhWarSyncFilter(find);
  }
  const head=shell.querySelector('.nl-deploy-head');
  head.querySelector('div').innerHTML='<small>ĐIỀU BINH KHIỂN TƯỚNG</small><h2>Trận đồ xuất chiến</h2>';
  const summary=document.createElement('div');summary.className='nlux-deploy-summary';
  summary.innerHTML='<span><small>SẴN SÀNG</small><b>'+ready.length+'/'+active.length+'</b></span><span><small>BINH LỰC</small><b>'+nlhFmt(troopTotal)+'</b></span><span><small>DỰ BỊ</small><b>'+nlhFmt(game.reserve||0)+'</b></span>';
  head.append(summary);
  const intel=document.createElement('section');intel.className='nlux-selected-intel';intel.dataset.nluxSelectedIntel='1';
  const intelTitle=document.createElement('h4');intelTitle.textContent='Hồ sơ trận vị';const intelBody=document.createElement('div');intelBody.className='nlux-intel-body';intel.append(intelTitle,intelBody);
  const edit=document.createElement('div');edit.className='nlux-position-actions';
  edit.append(inspect,shell.querySelector('[data-bux-remove]'),shell.querySelector('[data-bux-clear-selection]'));intel.append(edit);
  side.querySelector('header').after(side.querySelector('.e01-mini-wrap'));
  side.append(intel);rebuildIntel=intelBody;
  if(warDesktop){
   const sh=side.querySelector('header');sh.querySelector('small').textContent='TRẬN PHÁP';sh.querySelector('h3').textContent=f.name||'Trận pháp';
   const open=document.createElement('button');open.type='button';open.dataset.warPlans='1';open.textContent='Đổi mẫu ›';open.disabled=!!battle;sh.append(open);
   const compact=document.createElement('div');compact.className='war-plan-strip';compact.append(side.querySelector('.e01-mini-wrap'),side.querySelector('.e01-formation-choice'));sh.after(compact);
   compact.querySelector('.e01-mini-wrap h3').textContent='Vị trí mẫu';
   compact.querySelector('.e01-mini-wrap>p').textContent='Viền: mẫu · nền: quân';
   const sectionTitle=side.querySelector(':scope>h3.e01-section-title');sectionTitle.textContent='Lợi thế và đánh đổi';
   const detail=side.querySelector('.e01-formation-desc');detail.title=detail.textContent;
   // Keep the selected hero's controls in view. Native formation nodes remain
   // available behind a real disclosure, expanded on the unselected board.
   const formationDetails=document.createElement('details');formationDetails.className='war-plan-details';
   formationDetails.open=!(selectedHero&&game.roster.includes(selectedHero)&&game.hero[selectedHero]);
   const disclosure=document.createElement('summary');disclosure.innerHTML='<span>'+nlhWarIcon('all')+' Trận hình &amp; hệ số</span>';
   const content=document.createElement('div');content.className='war-plan-detail-body';
   content.append(compact,sectionTitle,detail,side.querySelector('.e01-modifiers'),side.querySelector('.e01-provenance'));
   formationDetails.append(disclosure,content);sh.after(formationDetails);
  }
  const footer=shell.querySelector('.nl-deploy-foot');footer.querySelector('[data-nl-deploy-route]').textContent='Tiếp tục chinh phạt ›';
  footer.querySelector('[data-nl-deploy-army]').textContent=warDesktop?'Đổi binh chủng ›':'Binh chủng của tướng';
  const legend=document.createElement('div');legend.className='nlux-board-legend';legend.innerHTML=warDesktop?'<span><i></i> Xuất trận</span><span><i></i> Mẫu</span><span><i></i> Trống</span><span class="war-legend-skill">'+nlhWarIcon('damage')+' Chiến pháp</span><span class="war-legend-normal">'+nlhWarIcon('troop')+' Đánh thường</span>':'<span><i></i> Đang xuất trận</span><span><i></i> Vị trí mẫu</span><span><i></i> Ô trống</span>';
  field.append(legend);
  for(const [key,name] of [['atk','Công'],['def','Thủ'],['int','Mưu'],['crit','Bạo kích']]){
   const value=f[key];if(typeof value!=='number'||!Number.isFinite(value))continue;
   const row=document.createElement('div');row.className='e01-modifier';row.dataset.e01Mod=key;row.dataset.value=String(value);
   const title=document.createElement('span');title.textContent=name;
   const number=document.createElement('b');number.textContent=(value>0?'+':'')+Number((value*100).toFixed(2)).toLocaleString('vi-VN')+'%';number.dataset.sign=value>0?'positive':value<0?'negative':'neutral';row.append(title,number);side.querySelector('.e01-modifiers').append(row);
  }
  for(let i=0;i<9;i++){const cell=document.createElement('span');cell.dataset.e01MiniSlot=String(i);cell.dataset.occupied=game.slots[i]?'1':'0';cell.dataset.buxSuggested=currentPlan?.slots.includes(i)?'1':'0';cell.textContent=String(i+1);side.querySelector('.e01-mini-grid').append(cell);}
  // New board-first workbench: roster | real 3x3 | tactical inspector.
  // Keep the native root and actual placement buttons for windowing and Save.
  shell.prepend(rosterPanel);shell.append(side);
  const scene=window.__NL_PREMIUM_SCENES__?.battle;
  if(!warWindow&&typeof scene==='string'&&scene.startsWith('data:image/'))field.style.setProperty('--e01-scene','url("'+scene+'")');
 }
 if(!e01Desktop){shell.querySelector('.nl-deploy-head').append(planLabel,arrange);}
 const deployPortrait=nlhDeployPortrait,previewStage=Math.max(1,Math.min(28,nlhStage()+1));
 for(const button of slots){
  const i=Number(button.dataset.slot),id=game.slots[i];button.classList.add('nl-deploy-position');button.classList.toggle('bux-selected',!!id&&id===selectedHero);button.setAttribute('aria-pressed',String(!!id&&id===selectedHero));button.setAttribute('aria-label','Ô '+(i+1)+(id?' · '+nlhHero(id).name:' · trống'));button.replaceChildren();
  if(e01Desktop){button.dataset.nluxLane=['rear','middle','front'][i%3];button.dataset.nluxSuggested=String(!!currentPlan?.slots?.includes(i));button.classList.toggle('occupied',!!id);}
  const n=document.createElement('span');n.className='nl-deploy-index';n.textContent=String(i+1);button.append(n);
  if(id&&HEROES[id]){
   const h=nlhHero(id),unit=p2Unit(id,'p',i,previewStage),canvas=document.createElement('canvas');
   canvas.className='nl-deploy-army';canvas.width=480;canvas.height=370;canvas.dataset.premiumTroop=unit?.troop||h.type||'infantry';canvas.dataset.premiumBranch=unit?.branch||'';canvas.setAttribute('aria-hidden','true');
   if(warDesktop){canvas.width=240;canvas.height=200;canvas.dataset.warTroopShowcase='1';}
   if(e01Desktop&&unit){
    // Only the immutable appearance inputs used by the battle resolver.
    const appearance={team:'p',troop:unit.troop,type:unit.type,branch:unit.branch,r03Branch:unit.r03Branch,nlClassicWebUnit:unit.nlClassicWebUnit,nlClassicWebTier:unit.nlClassicWebTier,nlMobileTroop:unit.nlMobileTroop?{id:unit.nlMobileTroop.id,typeName:unit.nlMobileTroop.typeName}:undefined,nlMobileSource:unit.nlMobileSource?{troopId:unit.nlMobileSource.troopId}:undefined,nlMobileElite:unit.nlMobileElite?{id:unit.nlMobileElite.id}:undefined};
    canvas.dataset.e01Appearance=JSON.stringify(appearance);canvas.dataset.e01Hero=id;
   }
   button.append(canvas);
   deployPortrait(button,id,false,warWindow);
   const name=document.createElement('span');name.className='nl-deploy-name';const troops=Number(game.hero[id]?.troops)||0,troop=warDesktop?nlhWarTroopName(id,unit):e01Desktop?deployTroopName(id):nlhCurrentTroop(id).name;
   name.innerHTML=warDesktop?'<b>'+hsEsc(h.name)+'</b><span class="war-unit-count">'+nlhFmt(troops)+' quân'+(troops<30?' · thiếu':'')+'</span><small>'+hsEsc(troop)+'</small>':'<b>'+hsEsc(h.name)+'</b><small>'+hsEsc(troop)+' · '+nlhFmt(troops)+(troops<30?' · thiếu quân':'')+'</small>';button.dataset.buxReady=troops>=30?'1':'0';button.append(name);
   if(unit){if(id===selectedHero)selectedUnit=unit;const read=btSkill(unit,false),detail=btNormal(unit)+' | '+btText(unit,false);button.title=h.name+' · '+detail;const hint=document.createElement('span');hint.className='bt-deploy-skill';hint.textContent=read?.name||'Chưa xác minh';hint.title=detail;button.append(hint);if(warDesktop)button.insertAdjacentHTML('beforeend',nlhWarSlotMarks(read,unit));}
  }else{const mark=document.createElement('span');mark.className='nl-deploy-empty';mark.textContent='＋';button.append(mark);if(e01Desktop){const caption=document.createElement('small');caption.className='nlux-empty-caption';caption.textContent=currentPlan?.slots?.includes(i)?'Vị trí mẫu':'Trận vị trống';button.append(caption);}}
  grid.append(button);
 }
 if(rebuildIntel){
  const id=selectedHero&&game.roster.includes(selectedHero)&&game.hero[selectedHero]?selectedHero:null;
  if(id){
   const slot=game.slots.indexOf(id),d=game.hero[id],unit=selectedUnit||p2Unit(id,'p',Math.max(0,slot),previewStage),skill=unit?(warDesktop?nlhWarSkillDescriptor(unit):btSkill(unit,false)):null;
   rebuildIntel.innerHTML='<div class="nlux-intel-name"><b>'+hsEsc(nlhHero(id).name)+'</b><span>'+(slot>=0?'Ô '+(slot+1)+' · '+['Hậu','Trung','Tiền'][slot%3]+' quân':'Dự bị')+'</span></div><div class="nlux-intel-facts"><span>QUÂN <b>'+nlhFmt(d.troops||0)+'</b></span><span>CẤP <b>'+nlhFmt(d.level||1)+'</b></span></div><p>'+hsEsc(deployTroopName(id))+' · '+(Number(d.troops)>=30?'Sẵn sàng':'Thiếu quân')+'</p><div class="nlux-intel-skill"><small>CHIẾN PHÁP</small><b>'+hsEsc(skill?.name||'Chưa thi triển')+'</b><span>'+hsEsc(skill?(warDesktop?warImpactLabels[skill.pattern]||'Chưa xác minh':btPattern(skill.pattern)):'Chưa xác minh')+'</span></div>';
   if(warDesktop){
    const models=nlhWarImpactModels(unit,skill,slot);
    rebuildIntel.querySelector(':scope>.nlux-intel-skill')?.remove();
    rebuildIntel.querySelector(':scope>p')?.remove();
    const facts=rebuildIntel.querySelector('.nlux-intel-facts');
    facts.classList.add('war-facts-compact');
    facts.innerHTML='<span title="Quân số">'+nlhWarIcon('troop')+'<b>'+nlhFmt(d.troops||0)+'</b></span><span title="Cấp tướng"><small>CẤP</small><b>'+nlhFmt(d.level||1)+'</b></span><span class="war-ready-fact" data-ready="'+(Number(d.troops)>=30?'1':'0')+'">'+nlhWarIcon(Number(d.troops)>=30?'shield':'unknown')+'<small>'+(Number(d.troops)>=30?'ĐỦ QUÂN':'THIẾU QUÂN')+'</small></span>';
    facts.after(nlhWarImpactInline(models));
    {const name=rebuildIntel.querySelector('.nlux-intel-name'),portrait=window.__NL_HERO_PORTRAIT__(id);if(portrait){const im=document.createElement('img');im.className='war-intel-portrait';im.src=portrait;im.alt='';name.prepend(im);}}
    shell.dataset.warSelected=id;
   }
  }else{
   const [heading,advice]=nlhFormationAdvice(game.slots,game.hero,game.roster);
   rebuildIntel.innerHTML=warDesktop?'<div class="nlux-intel-empty war-intel-empty-compact" role="status">'+nlhWarIcon('troop')+'<b>'+hsEsc(heading)+'</b><span>'+hsEsc(advice)+'</span></div>':'<div class="nlux-intel-empty"><b>Chưa chọn tướng</b><span>Chọn một võ tướng hoặc trận vị có quân. Di chuyển, đổi chỗ và rút tướng đều dùng đội hình hiện tại.</span></div>';
  }
 }
 const pageSize=innerHeight<700?4:6,defer=e01Desktop&&(buttons.length>pageSize||warDesktop);
 // Keep the first page in the live markup and the other exact native controls
 // in inert template content until the existing window registry takes them.
 const stash=warWindow&&defer&&buttons.length>pageSize?document.createElement('template'):null;
 if(stash)stash.dataset.warRosterStash='1';
 for(const [index,button] of buttons.entries()){
  const id=button.dataset.chooseHero;button.classList.add('nl-deploy-card');button.replaceChildren();
  if(warDesktop)button.dataset.warCard='1';
  if(defer){
   button.dataset.nlhDeployDeferred='1';
   button.setAttribute('aria-label','Chọn '+nlhHero(id).name);
   button.dataset.e01Deployed=game.slots.includes(id)?'1':'0';
  }
  // Desktop fixed-window activation hydrates the visible six buttons after
  // mounting. Avoid constructing and serializing the same base64 portraits
  // in a detached template before that real page activation.
  if(!defer||(!window.__NL_DEFER_PANEL__&&index<pageSize))nlhDeployCardDetail(button,e01Desktop);
  if(stash&&index>=pageSize)stash.content.append(button);else pick.append(button);
 }
 if(stash)pick.append(stash);
 if(warDesktop){
  // Secondary facts remain available to keyboard and mouse; no new controls.
  for(const el of shell.querySelectorAll('.e01-modifier,.nlux-deploy-summary>span,.nlux-intel-skill,.war-intel-troop,.e01-provenance'))el.tabIndex=0;
  const provenance=shell.querySelector('.e01-provenance');if(provenance)provenance.textContent='Áp dụng cho toàn đội';
 }
 old.replaceWith(shell);
 const serializeStart=performance.now(),composed=t.innerHTML;
 if(window.__P2_ENABLE_QA__&&warDesktop)window.__NL_WAR_RENDER_METRICS__={isolated,sourceChars:html.length,parsedChars:end-start,parseMs:Math.round(parseMs*10)/10,serializeMs:Math.round((performance.now()-serializeStart)*10)/10,registry:buttons.length,inertCards:stash?buttons.length-pageSize:0,lateArt:warWindow};
 return html.slice(0,start)+composed+html.slice(end);
};
if(nlhPreviousFormation)window.__NL_DEPLOY_COMPOSER_READY__=true;
// Search only reveals an existing roster page, never recruits or deploys.
document.addEventListener('submit',e=>{
 const form=e.target.closest?.('[data-nlux-roster-search]');if(!form)return;e.preventDefault();
 if(form.hasAttribute('data-war-filter')){nlhWarApplyFilter(form);return;}
 const root=form.closest('.nl-command-deployment'),input=form.querySelector('[data-nlux-roster-query]'),status=form.querySelector('[data-nlux-roster-status]');
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
 const q=norm(input.value);if(!q){status.textContent='Nhập tên hoặc ID võ tướng';return;}
 const matches=game.roster.filter(id=>norm(nlhHero(id).name).includes(q)||norm(id).includes(q));
 if(!matches.length){status.textContent='Không tìm thấy tướng sở hữu';return;}
 const i=root.dataset.nluxSearchKey===q?(Number(root.dataset.nluxSearchIndex||0)+1)%matches.length:0;
 root.dataset.nluxSearchKey=q;root.dataset.nluxSearchIndex=String(i);
 const id=matches[i],selector='[data-choose-hero='+JSON.stringify(id)+']';
 if(window.__NL_PLAYER_GUIDE_REVEAL__?.('formation',selector)){status.textContent=nlhHero(id).name+' · '+(i+1)+'/'+matches.length;requestAnimationFrame(()=>root.querySelector(selector)?.focus({preventScroll:true}));}
 else status.textContent='Không mở được trang tướng';
});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bt-deploy-inspect]');if(!b||b.disabled||battle||!selectedHero||!game.roster.includes(selectedHero))return;const u=p2Unit(selectedHero,'p',Math.max(0,game.slots.indexOf(selectedHero)),Math.max(1,Math.min(28,nlhStage()+1)));if(!u)return;const dlg=document.createElement('dialog');dlg.className='bt-deploy-dialog';dlg.innerHTML=btCard(u)+'<button type="button">Đóng</button>';dlg.querySelector('button').onclick=()=>dlg.close();dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();});
document.addEventListener('change',e=>{
 const sel=e.target.closest?.('[data-nl-command-formation],[data-bux-plan]');if(!sel||!sel.value||battle)return;
 if(sel.matches('[data-bux-plan]'))nlhBuxSetPlan(sel.value,false);
 else nlhBuxSetFamily(sel.value);
});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-nl-deploy-route]');if(!b)return;document.querySelector('.nav[data-tab="campaign"]')?.click();});

document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-nl-deploy-army]');if(!b||battle)return;
 const s=nlhsState();if(selectedHero&&game.roster.includes(selectedHero)&&game.hero[selectedHero])s.selectedHero=selectedHero;s.selectedSystem='troops';save();
 document.querySelector('.nav[data-tab="heroes"]')?.click();
});
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-nl-army-commander]');if(!b||battle)return;
 nlhsState().selectedSystem='commander';save();
 document.querySelector('.nav[data-tab="heroes"]')?.click();
});

// Royal Crimson shared desktop chrome. Original native buttons remain in place.
const rcAssets=window.__RC_UI_ASSETS__||{};
const rcApp=document.getElementById('app');
if(rcApp){
 rcApp.dataset.rcUi='royal-crimson';rcApp.dataset.e04Ui='royal-crimson';
 if(rcAssets.imperial_dragon_frame_candidate)rcApp.style.setProperty('--rc-dragon-frame','url("'+rcAssets.imperial_dragon_frame_candidate+'")');
}
// The approved shell uses one eight-item action dock. Secondary destinations
// remain native nav buttons in the global route menu rather than a duplicate rail.
const rcPrimary=['city','heroes','formation','campaign','equipment','quests','nation','settings'];
const rcNavIcons={city:'city',tavern:'tavern',campaign:'campaign',heroes:'heroes',equipment:'equipment',barracks:'barracks',formation:'commander',world:'world',arena:'arena',quests:'quests',settings:'settings',tower:'tower',journal:'journal',tech:'tech',nation:'nation'};
function rcNavIcon(button,key){
 const src=rcAssets['icon_'+rcNavIcons[key]];
 const ico=button.querySelector('.ico');
 if(key==='tavern'&&ico){ico.innerHTML='<svg class="rc-tavern-gold-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 9h18l2 5-2 4 3 18-5 4H17l-5-4 3-18-2-4z" fill="#6d3049" stroke="#e7c77e" stroke-width="2.2"/><path d="M14 18h21M15 33h19M18 7h12M21 23h7" fill="none" stroke="#f2d69a" stroke-width="2" stroke-linecap="round"/><path d="M19 28c3-4 7-4 10 0" fill="none" stroke="#d9aa9e" stroke-width="1.5"/><circle cx="24" cy="12" r="2" fill="#fff0c8"/></svg>';return;}
 if(src&&ico){const img=document.createElement('img');img.src=src;img.alt='';img.className='rc-gold-icon';ico.replaceChildren(img);}
}
let rcMenuOpen=false;
let rcNavBuilds=0,rcNavUpdates=0;
const rcNativeClasses=new WeakMap();
function rcSetMenu(open){
 rcMenuOpen=!!open;
 const app=document.getElementById('app'),menu=document.getElementById('rc-global-menu'),trigger=document.getElementById('rc-open-menu');
 if(menu)menu.setAttribute('aria-hidden',String(!rcMenuOpen));
 if(trigger){trigger.setAttribute('aria-expanded',String(rcMenuOpen));trigger.classList.toggle('active',rcMenuOpen);}
 if(app){if(rcMenuOpen)app.dataset.e04Screen='G07';else delete app.dataset.e04Screen;}
}
function rcComposeNavigation(side){
 const shell=side?.closest('.shell');if(!side||!shell)return;
 let dock=shell.querySelector('#rc-bottom-dock');
 if(!dock){dock=document.createElement('nav');dock.id='rc-bottom-dock';dock.className='rc-bottom-dock';dock.setAttribute('aria-label','Điều hướng chính');shell.append(dock);}
 let menu=shell.querySelector('#rc-global-menu');
 if(!menu){menu=document.createElement('section');menu.id='rc-global-menu';menu.className='rc-global-menu';menu.setAttribute('aria-label','Danh mục chức năng');menu.setAttribute('aria-hidden','true');menu.innerHTML='<header><div><small>NGỌA LONG · DANH MỤC</small><h2>Các chức năng</h2></div><button type="button" data-rc-menu-close aria-label="Đóng danh mục">×</button></header><div class="rc-global-menu-grid"></div>';shell.append(menu);}
 const grid=menu.querySelector('.rc-global-menu-grid');
 const native=[...side.querySelectorAll('.nav[data-tab]')],direct=side.querySelector('.rc-direct-tavern');
 const mounted=[...dock.querySelectorAll('.nav[data-tab]'),...grid.querySelectorAll('.nav[data-tab]')];
 const byId=new Map(mounted.map(b=>[b.dataset.tab,b]));
 const expectedDock=native.filter(b=>rcPrimary.includes(b.dataset.tab)).map(b=>b.dataset.tab);
 const expectedMenu=native.filter(b=>!rcPrimary.includes(b.dataset.tab)).map(b=>b.dataset.tab);
 const matches=(parent,ids)=>JSON.stringify([...parent.querySelectorAll('.nav[data-tab]')].map(b=>b.dataset.tab))===JSON.stringify(ids);
 // Reuse the actual mounted native buttons when the native route registry is
 // unchanged. Native renderer still supplies authoritative active/disabled/
 // accessibility state; no game or routing logic is duplicated.
 if(native.length&&native.length===mounted.length&&matches(dock,expectedDock)&&matches(grid,expectedMenu)&&grid.querySelector('.rc-menu-tavern')&&native.every(b=>byId.has(b.dataset.tab)&&rcNativeClasses.has(byId.get(b.dataset.tab)))){
  for(const fresh of native){
   const button=byId.get(fresh.dataset.tab),previous=rcNativeClasses.get(button),next=new Set(fresh.classList);
   for(const cls of previous)if(!next.has(cls))button.classList.remove(cls);
   for(const cls of next)if(!previous.has(cls))button.classList.add(cls);
   rcNativeClasses.set(button,next);
   for(const name of ['aria-current','aria-selected','aria-disabled','title','disabled','tabindex']){
    const value=fresh.getAttribute(name);if(value===null)button.removeAttribute(name);else if(button.getAttribute(name)!==value)button.setAttribute(name,value);
   }
   fresh.remove();
  }
  direct?.remove();rcNavUpdates++;return;
 }
 // Structural route changes (e.g. settings module registration) rebuild once.
 // The menu opener, native event delegation and presentation remain intact.
 const opener=dock.querySelector('#rc-open-menu');
 dock.replaceChildren();if(opener)dock.append(opener);grid.replaceChildren();rcNavBuilds++;
 // Moving native buttons keeps the delegated gameplay routes.

 for(const button of native){
  const key=button.dataset.tab;rcNativeClasses.set(button,new Set(button.classList));button.classList.remove('rc-rail-nav','rc-dock-nav','rc-menu-nav');
  button.style.removeProperty('grid-row');button.style.removeProperty('grid-column');button.style.removeProperty('--rc-nav-row');button.style.removeProperty('--rc-nav-col');
  rcNavIcon(button,key);
  if(rcPrimary.includes(key)){button.classList.add('rc-dock-nav');dock.append(button);}
  else{button.classList.add('rc-menu-nav');grid.append(button);}
 }
 if(direct){direct.remove();}
 const tavern=document.createElement('button');tavern.type='button';tavern.className='nav rc-menu-nav rc-menu-tavern';tavern.innerHTML='<span class="ico" aria-hidden="true">酒</span><span>Tửu Quán</span>';
 rcNavIcon(tavern,'tavern');tavern.addEventListener('click',()=>{if(!battle){tab='heroes';nlhSelectSystem('recruit');rcSetMenu(false);}});grid.insertBefore(tavern,grid.querySelector('.rc-menu-nav[data-tab="barracks"]')||null);
 side.hidden=true;side.setAttribute('aria-hidden','true');
}
function rcEnsureMenuButton(){
 const top=document.querySelector('#app>.topbar'),save=document.getElementById('save');
 if(!top||!save||document.getElementById('rc-open-menu'))return;
 const button=document.createElement('button');button.type='button';button.id='rc-open-menu';button.className='rc-open-menu';button.textContent='Danh mục';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.addEventListener('click',()=>rcSetMenu(!rcMenuOpen));save.before(button);
}
const rcOldSidebar=renderSidebar;
renderSidebar=function(){
 rcOldSidebar.apply(this,arguments);
 const side=document.getElementById('sidebar');if(!side)return;
 const inTavern=tab==='heroes'&&nlhsState().selectedSystem==='recruit';side.dataset.rcActive=inTavern?'tavern':String(tab);
 if(inTavern){const hb=side.querySelector('[data-tab="heroes"]');if(hb){hb.classList.add('rc-subroute-active');hb.removeAttribute('aria-current');}}
 rcComposeNavigation(side);rcEnsureMenuButton();
};
if(window.__P2_ENABLE_QA__)window.__NL_R5_SHELL_QA__=Object.freeze({metrics:()=>({builds:rcNavBuilds,updates:rcNavUpdates})});
const rcOldResources=renderResources;
renderResources=function(){
 rcOldResources.apply(this,arguments);
 const brand=document.querySelector('#app>.topbar .logo'),emblem=brand?.querySelector('.emblem');
 const selected=game.heroDevelopment?.selectedHero||game.slots?.find(Boolean)||game.roster?.find(id=>game.hero?.[id]);
 const portrait=selected&&window.__NL_HERO_PORTRAIT__?.(selected);
 if(brand){const title=brand.querySelector('strong'),caption=brand.querySelector('small');if(title&&title.textContent!=='Chúa Công')title.textContent='Chúa Công';if(caption&&caption.textContent!=='MƯU ĐỊNH TAM QUỐC')caption.textContent='MƯU ĐỊNH TAM QUỐC';}
 if(emblem&&portrait){emblem.classList.add('rc-player-portrait');let img=emblem.querySelector('img');if(!img){img=document.createElement('img');img.alt='Chân dung tướng đang chọn';emblem.replaceChildren(img);}if(img.getAttribute('src')!==portrait)img.src=portrait;}
 const keys={'Bạc':'silver','Đồng':'silver','Lương':'grain','Sắt':'iron','Vàng':'gold','Ngọc':'jade','Gỗ':'wood'};
 for(const node of document.querySelectorAll('#resources .res')){
  const label=node.querySelector('span');if(!label)continue;
  const key=Object.keys(keys).find(k=>label.textContent.includes(k)),src=key&&rcAssets['icon_'+keys[key]];
  if(src){node.classList.add('rc-resource-raster');
   // Royal V3 may promote the raster to its shared SVG. Preserve either
   // correct existing icon so a wallet tick never tears down its artwork.
   const raster=label.querySelector('img.rc-resource-icon');
   if(label.textContent===key&&(raster?.getAttribute('src')===src||label.querySelector('svg.rc-v3-resource-icon')))continue;
   const img=document.createElement('img');img.className='rc-resource-icon';img.src=src;img.alt='';label.textContent=key;label.prepend(img);
  }
 }
};
document.addEventListener('click',e=>{
 const nav=e.target.closest?.('.nav[data-tab]');if(!nav)return;
 nlhRecruitSuccessId='';nlhTavernPopup=false;rcTavernMenu=false;
 if(nav.dataset.tab==='heroes'&&nlhsState().selectedSystem==='recruit')nlhsState().selectedSystem='hero';
},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!document.querySelector('[data-nl-unified-recruit]'))return;
 if(nlhRecruitSuccessId||nlhTavernPopup||rcTavernMenu){nlhRecruitSuccessId='';nlhTavernPopup=false;rcTavernMenu=false;render();}
});
renderSidebar();renderResources();
document.addEventListener('click',e=>{
 if(e.target.closest?.('[data-rc-menu-close]')){rcSetMenu(false);return;}
 if(e.target.closest?.('#rc-bottom-dock .nav[data-tab],#rc-global-menu .nav[data-tab]'))rcSetMenu(false);
 if(e.target.closest?.('.rc-global-menu-grid .nav:not([data-tab])'))rcSetMenu(false);
});
document.addEventListener('click',e=>{if(e.target.closest?.('#rc-global-menu .nav[data-tab]'))rcSetMenu(false);},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&rcMenuOpen)rcSetMenu(false);});

const nlhPriorHeroes=renderHeroes;renderHeroes=function(){return renderNlhHeroScreen();};
const nlhPriorRender=render;render=function(){nlhSyncBattleResult();const out=nlhPriorRender.apply(this,arguments);nlhSyncBattleResult();return out;};
const nlhBattleMount=document.getElementById('battle-mount');if(nlhBattleMount&&typeof MutationObserver==='function')new MutationObserver(nlhSyncBattleResult).observe(nlhBattleMount,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
if(window.__P2_ENABLE_QA__)window.__NL_HERO_SYSTEMS_QA__=Object.freeze({config:NL_HS,skillReadout:nlhUXSkillReadout,v2Groups:()=>NLH_UX_GROUPS.map(g=>({id:g.id,systems:[...g.systems]})),v2RecruitRows:()=>nlhRecruitRows().map(h=>({id:h.id,adapter:h.adapter,method:h.method,ready:h.ready,enabled:h.enabled,legacyRoute:h.legacyRoute})),state:()=>structuredClone(nlhsState()),selectHero:nlhSelectHero,selectSystem:nlhSelectSystem,setArtMode:nlhSetArtMode,upgrade:nlhUpgrade,pickDestiny:nlhPickDestiny,stats:nlhHeroStats,combatGrowth:nlhCombatGrowth,sourceModifiers:nlhSourceModifiers,c05Audit:nlhC05Audit,c05Coverage:nlhC05Coverage,c06Audit:nlhC06Audit,c06Coverage:nlhC06Coverage,c07Audit:nlhC07Audit,c07Coverage:nlhC07Coverage,sourceUpgrade:nlhSourceUpgrade,sourceEquip:nlhSourceEquip,sourceQuote:nlhSourceQuote,trainBatch:nlhTrainBatch,trainQuote:nlhTrainQuote,skillUpgrade:nlhSkillUpgrade,skillDescriptor:nlhSkillDescriptor,ancientUpgrade:nlhAncientUpgrade,illusionChoose:nlhIllusionChoose,materialBuy:nlhMaterialBuy,unit:(id,slot=0,stage=1)=>p2Unit(id,'p',slot,stage),art:id=>({portrait:!!nlhArt(id).portrait,splash:!!nlhArt(id).splash,character:!!nlhArt(id).character}),artCoverage:()=>{const ids=Object.keys(HEROES).sort();return {total:ids.length,missingPortrait:ids.filter(id=>!NL_HS_ART[id]?.portrait).map(id=>({id,name:HEROES[id].name})),missingCharacter:ids.filter(id=>!NL_HS_ART[id]?.character).map(id=>({id,name:HEROES[id].name}))};},render:renderNlhHeroScreen,materials:()=>structuredClone(nlhsState().materials)});
})();
// === END NL-HERO-SYSTEMS-V1 ===

/* E ART DIRECTION — read-only scene selection. Existing asset pack; no external requests. */
(function(){
 const app=document.getElementById('app');if(!app)return;
 // Static source art has a stable lifetime. Do not rescan the document or
 // reserialize all embedded image URLs on every UI mutation.
 let last='',cityFallback='',scenePending=false;
 const applied=new Map();
 function cssAsset(name,value){
   const src=typeof value==='string'&&value.startsWith('data:image/')?value:'';
   if(applied.has(name)&&applied.get(name)===src)return;
   applied.set(name,src);
   if(src)app.style.setProperty(name,'url("'+src+'")');else if(name==='--rc-scene-url')app.style.removeProperty(name);else app.style.setProperty(name,'none');
 }
 function apply(){
   scenePending=false;
   const screen=app.dataset.nlScreen||'city',hero=app.querySelector('#view .nlh-root')?.dataset.premiumSystem||'';
   const pack=window.__NL_PREMIUM_SCENES__||{},assets=window.__RC_UI_ASSETS__||{};
   if(!pack.city&&!assets.scene_city&&!cityFallback&&screen==='city'){
    const cityVisual=app.querySelector('.nl-city-map-root .city-visual');
    const bg=cityVisual?getComputedStyle(cityVisual).backgroundImage:'';
    cityFallback=bg.match(/url\(["']?(data:image\/[^"')]+)["']?\)/)?.[1]||'';
   }
   const cityScene=pack.city||assets.scene_city||cityFallback||'';
   const key=screen+'|'+hero+'|'+(cityScene?'city-art':'');
   if(app.dataset.nlArtDirection!=='royal-crimson')app.dataset.nlArtDirection='royal-crimson';
   if(document.body.dataset.nlArtDirection!=='royal-crimson')document.body.dataset.nlArtDirection='royal-crimson';
   for(const [name,value] of [['city',cityScene],['campaign',assets.scene_campaign||pack.campaign],['barracks',assets.scene_barracks||pack.barracks],['tower',pack.towerBackground||assets.scene_barracks],['arena',pack.arenaBackground||assets.scene_barracks],['world',pack.world||assets.scene_campaign]])cssAsset('--rc-scene-'+name,value);
   for(const [name,value] of [['arena',assets.icon_arena],['tower',assets.icon_tower]])cssAsset('--rc-icon-'+name,value);
   if(key===last)return;last=key;
   const sceneByScreen={city:cityScene,formation:pack.barracks||pack.battle,campaign:pack.campaign,barracks:pack.barracks,tech:pack.barracks,equipment:pack.barracks,tower:pack.towerBackground,arena:pack.arenaBackground,world:pack.world||pack.campaign,quests:pack.campaign,nation:pack.world||pack.campaign,replays:pack.barracks,journal:pack.campaign};
   const order=screen==='heroes'&&['troops','commander','formation'].includes(hero)?['barracks','battle','city']:screen==='heroes'&&['specialWeapon','inheritance','destiny','equipment'].includes(hero)?['towerBackground','barracks','city']:[];
   const src=order.length?order.map(k=>pack[k]).find(v=>typeof v==='string'&&v.startsWith('data:image/')):sceneByScreen[screen];
   cssAsset('--rc-scene-url',src);
 }
 function schedule(){
  if(scenePending)return;scenePending=true;
  if(window.__NL_UI_FRAME__)window.__NL_UI_FRAME__.enqueue('scene-assets',35,apply);else requestAnimationFrame(apply);
 }
 const sceneView=document.getElementById('view');
 if(sceneView)new MutationObserver(schedule).observe(sceneView,{childList:true});
 new MutationObserver(schedule).observe(app,{attributes:true,attributeFilter:['data-nl-screen']});
 document.addEventListener('nl:screen-page-changed',schedule);
 document.addEventListener('nl:native-view-rendered',schedule);
 apply();
})();
