"""Reconstruct two native presentation screens, retaining immutable R2 assets.
AD2 variants are preserved as historical sources, not re-rendered.
"""
import base64,hashlib,io,json,re,shutil,sys,os
from PIL import Image,ImageOps
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/"professional"))
from ownership import rewrite_css,selftest
selftest()
SRC=Path(sys.argv[1]);OUT=Path(sys.argv[2]);D=json.loads((HERE/"directions.json").read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
original=(SRC/"index.html").read_bytes();assert sha(original)==D["indexSha256"]
receipt=json.loads((SRC/"media-receipt.json").read_text());assert len(receipt["assets"])==4445
for rel,row in receipt["assets"].items():assert sha((SRC/rel).read_bytes())==row["sha256"],rel
OUT.mkdir(parents=True,exist_ok=True)
shutil.copytree(SRC/"nl-assets",OUT/"nl-assets",dirs_exist_ok=True)
shutil.copytree(HERE/"professional/art",OUT/"ad-art",dirs_exist_ok=True)
# R9: explicitly reconcile the narrowly reviewed canonical gameplay delta against
# the immutable R2 source. Fail closed on any unexpected source or artifact drift.
retained_source_sha=sha(original)
gameplay_edits=[]
for change in json.loads("[{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"function mobileHeroRecruitQuote(h){\\n const acquisition=mobileHeroAcquisition(h),npcGate=mobileHeroNpcRecruitGate(h),arenaGate=mobileHeroArenaGate(h),progress=mobileHeroSourceProgressionGate(h);\\n const migratedTavern=!!(npcGate||progress?.mapGate)&&/SIMULATED_RETIRED_MAP_/.test(npcGate?.classification||progress?.classification||'')&&/chiêu mộ trong Tửu Quán/i.test(acquisition?.access||'');\\n const method=arenaGate?'arena':acquisition?.method==='voucher'?'voucher':migratedTavern?'tavern':npcGate?'story':progress?.method||(h.towerGate?'tower':'story');\\n return {id:h.id,name:h.name,faction:h.faction||'',method,stage:npcGate?.npcId||(progress?progress.stage||0:h.gate),\\n  silver:['voucher','arena'].includes(method)?0:progress?.silver??h.silver,soul:method==='tower'?(progress?.soul??h.soulCost):0,tower:method==='tower'?(progress?.tower??h.towerGate):0,\\n  prestige:progress?.prestige||0,realm:progress?.realm||null,mapGate:progress?.mapGate||null,sourceProgression:progress,npcGate,arenaGate,acquisition,ready:heroReady(h)&&(!migratedTavern||((game.buildings.tavern||0)>=1&&nlAState().talkUsed<NL_A_TALK_DAILY)),source:arenaGate?.classification||npcGate?.classification||progress?.classification||h.provenance};\\n}\\n\",\"new\":\"function mobileHeroRecruitQuote(h){\\n const acquisition=mobileHeroAcquisition(h),npcGate=mobileHeroNpcRecruitGate(h),arenaGate=mobileHeroArenaGate(h),progress=mobileHeroSourceProgressionGate(h);\\n const requiresTavern=!!(npcGate||progress?.mapGate)&&/chiêu mộ trong Tửu Quán/i.test(acquisition?.access||'');\\n const method=arenaGate?'arena':acquisition?.method==='voucher'?'voucher':requiresTavern?'tavern':npcGate?'story':progress?.method||(h.towerGate?'tower':'story');\\n const legendary=mobileLegendaryGate(game,h.id),voucherReady=!!(legendary?.voucherKey&&game.nlContentC?.mobileAvatarUnlocks?.[legendary.voucherKey]===true&&!game.nlContentC?.mobileHeroVoucherClaims?.[legendary.voucherKey]);\\n return {id:h.id,name:h.name,faction:h.faction||'',method,stage:npcGate?.npcId||(progress?progress.stage||0:h.gate),\\n  silver:['voucher','arena'].includes(method)?0:Math.max(progress?.silver??h.silver,legendary?.silver||0),soul:method==='tower'?(progress?.soul??h.soulCost):0,tower:method==='tower'?(progress?.tower??h.towerGate):0,\\n  prestige:progress?.prestige||0,realm:progress?.realm||null,mapGate:progress?.mapGate||null,sourceProgression:progress,npcGate,arenaGate,acquisition,legendary,voucherReady,ready:(!legendary||legendary.ready)&&(method==='voucher'?voucherReady:heroReady(h)&&(!requiresTavern||((game.buildings.tavern||0)>=1&&nlAState().talkUsed<NL_A_TALK_DAILY))),source:arenaGate?.classification||npcGate?.classification||progress?.classification||h.provenance};\\n}\\n\"},{\"path\":\"tools/nl_hero_systems_v1.js\",\"old\":\"function nlhRecruitGate(h){\\n if(h.mapGate)return 'Hoàn thành '+h.mapGate.mapName+' · thay thế NPC nguồn '+h.mapGate.sourceNpcName;\\n if(h.arenaGate)return 'Đấu Trường · Chỉ huy '+h.arenaGate.commanderRequired+' · Thành Chính '+h.arenaGate.hallRequired;\\n if(h.method==='voucher')return 'Ghép Tín Vật · nhận qua túi đồ';\\n if(h.npcGate)return 'Thắng '+h.npcGate.npcName+' · '+h.npcGate.mapName;\\n return h.method==='renown'?(h.stage?'Mốc '+h.stage+' · ':'')+'Uy danh '+h.prestige:h.method==='tower'?'Tháp '+h.tower+' · '+h.soul+' Tướng Hồn':h.method==='tavern'?'Mốc '+h.stage+' · Tửu Quán · lượt hội đàm':h.stage?'Mốc chiến dịch '+h.stage:'Tân thủ';\\n}\\n\",\"new\":\"function nlhRecruitGate(h){return nlhRecruitGateBase(h)+(h.legendary?' · '+h.legendary.title:'');}\\nfunction nlhRecruitGateBase(h){\\n if(h.mapGate)return 'Hoàn thành '+h.mapGate.mapName+' · thay thế NPC nguồn '+h.mapGate.sourceNpcName+(h.method==='tavern'?' · Tửu Quán · lượt hội đàm':'');\\n if(h.arenaGate)return 'Đấu Trường · Chỉ huy '+h.arenaGate.commanderRequired+' · Thành Chính '+h.arenaGate.hallRequired;\\n if(h.method==='voucher')return 'Ghép Tín Vật · nhận qua túi đồ';\\n if(h.npcGate)return 'Thắng '+h.npcGate.npcName+' · '+h.npcGate.mapName+(h.method==='tavern'?' · Tửu Quán · lượt hội đàm':'');\\n return h.method==='renown'?(h.stage?'Mốc '+h.stage+' · ':'')+'Uy danh '+h.prestige:h.method==='tower'?'Tháp '+h.tower+' · '+h.soul+' Tướng Hồn':h.method==='tavern'?'Mốc '+h.stage+' · Tửu Quán · lượt hội đàm':h.stage?'Mốc chiến dịch '+h.stage:'Tân thủ';\\n}\\n\"},{\"path\":\"tools/nl_hero_systems_v1.js\",\"old\":\"const current=h=>h.mapGate?(h.ready?'Đã hoàn thành phó bản':'Chưa hoàn thành phó bản'):h.arenaGate?'Chỉ huy '+h.arenaGate.commander+' · Điểm đổi '+nlhFmt(h.arenaGate.credits):h.method==='voucher'?'Dùng Tín Vật trong túi đồ':h.npcGate?(h.npcGate.ready?'Đã thắng NPC':'Chưa thắng NPC'):h.method==='renown'&&h.realm&&String(game.nation).toUpperCase()!==h.realm?'Cần quốc gia '+(h.realm==='THUC'?'Thục':'Ngô'):h.method==='tower'?'Tầng '+nlhFmt(resources.floor)+' · Hồn tướng '+nlhFmt(resources.soul):h.method==='renown'?'Uy danh '+nlhFmt(game.prestige):h.method==='tavern'?'Hội đàm còn '+Math.max(0,NL_A_TALK_DAILY-nlAState().talkUsed)+'/'+NL_A_TALK_DAILY:'Mốc chiến dịch '+nlhStage();\\n\",\"new\":\"const tavernProgress=h=>h.method==='tavern'?' · '+((game.buildings.tavern||0)<1?'Cần Tửu Quán Lv 1':'Hội đàm còn '+Math.max(0,NL_A_TALK_DAILY-nlAState().talkUsed)+'/'+NL_A_TALK_DAILY):'';\\n const currentBase=h=>h.mapGate?((h.sourceProgression?.ready?'Đã hoàn thành phó bản':'Chưa hoàn thành phó bản')+tavernProgress(h)):h.arenaGate?'Chỉ huy '+h.arenaGate.commander+' · Điểm đổi '+nlhFmt(h.arenaGate.credits):h.method==='voucher'?'Dùng Tín Vật trong túi đồ':h.npcGate?((h.npcGate.ready?'Đã thắng NPC':'Chưa thắng NPC')+tavernProgress(h)):h.method==='renown'&&h.realm&&String(game.nation).toUpperCase()!==h.realm?'Cần quốc gia '+(h.realm==='THUC'?'Thục':'Ngô'):h.method==='tower'?'Tầng '+nlhFmt(resources.floor)+' · Hồn tướng '+nlhFmt(resources.soul):h.method==='renown'?'Uy danh '+nlhFmt(game.prestige):h.method==='tavern'?'Hội đàm còn '+Math.max(0,NL_A_TALK_DAILY-nlAState().talkUsed)+'/'+NL_A_TALK_DAILY:'Mốc chiến dịch '+nlhStage();\\n const current=h=>currentBase(h)+(h.legendary?' · '+h.legendary.steps.map(x=>(x.done?'✓ ':'○ ')+x.label).join(' · '):'');\\n\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"function mobileSettleRecruitVouchers(target,aliases,details,profiles,grant){\\n const c=target?.nlContentC,unlocks=c?.mobileAvatarUnlocks;\\n if(!unlocks||!Array.isArray(target.roster)||!target.hero)return [];\\n const claims=c.mobileHeroVoucherClaims||(c.mobileHeroVoucherClaims={});\\n const ranks=c.mobileHeroRanks||(c.mobileHeroRanks={}),floors=c.mobileHeroGrantFloors||(c.mobileHeroGrantFloors={});\\n const results=[];\\n for(const [key,v] of Object.entries(D03_VOUCHERS)){\\n  if(unlocks[key]!==true||claims[key])continue;\\n  const ids=Object.keys(aliases||{}).filter(id=>String(aliases[id])===v.sourceId&&profiles[id]);\\n  if(ids.length!==1)continue;\\n  const id=ids[0],record=details?.[v.sourceId],profile=profiles[id];\\n  const available=(record?.growth||[]).map(g=>g.q).filter(Number.isInteger).sort((a,b)=>a-b);\\n  if(!available.length)continue;\\n  const rank=available.filter(q=>q<=v.q).at(-1)||available[0],owned=target.roster.includes(id)&&!!target.hero[id];\\n  const roleBySource={'步兵':'infantry','枪兵':'spear','槍兵':'spear','骑兵':'cavalry','騎兵':'cavalry','弓兵':'archer','文官':'strategist','官文':'strategist'};\\n  const legal=(record.units||[]).map(x=>roleBySource[x]).filter(Boolean);\\n  const role=legal.length&&!legal.includes(profile.type)?legal[0]:profile.type;\\n  if(!owned&&!grant(target,{id,type:role,method:'source-box',silver:0,source:v.classification}))continue;\\n  const flags=target.heroDevelopment?.heroes?.[id]?.awakening,advanced=target.nlClassicAdvanced?.growth?.[id]?.awakened;\\n  const migrated=flags?.gold?8:flags?.orange?7:advanced?6:Number.isInteger(profile.mobileStartingQuality)?profile.mobileStartingQuality:available[0];\\n  const prior=available.filter(q=>q<=(Number.isInteger(ranks[id])?ranks[id]:owned?migrated:available[0])).at(-1)||available[0];\\n  ranks[id]=Math.max(prior,rank);\\n  // Voucher quality is a permanent floor, even when the hero is already above it.\\n  floors[id]=Math.max(Number(floors[id])||available[0],rank);\\n  claims[key]={heroId:id,sourceId:v.sourceId,rank,classification:v.classification};\\n  results.push({heroId:id,name:v.name,rank:ranks[id],recruited:!owned});\\n }\\n return results;\\n}\\n\",\"new\":\"// R10: owner-requested local legendary recruitment; no new currency or combat formula.\\nconst NL_R10_LEGENDARY=Object.freeze({\\\"wiki-mobile-hero-007\\\":{\\\"title\\\":\\\"Khai triều Ngụy quốc\\\",\\\"commander\\\":240,\\\"tower\\\":120,\\\"maps\\\":[\\\"wiki-map-152\\\"],\\\"silver\\\":180000},\\\"wiki-mobile-hero-087\\\":{\\\"title\\\":\\\"Hưng nghiệp Đông Ngô\\\",\\\"commander\\\":250,\\\"tower\\\":125,\\\"maps\\\":[\\\"wiki-map-95\\\",\\\"wiki-map-163\\\"],\\\"silver\\\":180000},\\\"wiki-mobile-hero-133\\\":{\\\"title\\\":\\\"Thủy Kính luận đạo\\\",\\\"commander\\\":280,\\\"tower\\\":150,\\\"maps\\\":[\\\"wiki-map-184\\\"],\\\"silver\\\":250000},\\\"wiki-mobile-hero-137\\\":{\\\"title\\\":\\\"Âm dương trấn ma\\\",\\\"commander\\\":300,\\\"tower\\\":200,\\\"maps\\\":[\\\"wiki-map-91\\\",\\\"wiki-map-156\\\"],\\\"silver\\\":400000},\\\"wiki-mobile-hero-148\\\":{\\\"title\\\":\\\"Khúc cầm hồi hương\\\",\\\"commander\\\":250,\\\"tower\\\":120,\\\"maps\\\":[\\\"wiki-map-162\\\"],\\\"silver\\\":120000},\\\"mobile-vng-hero-3973\\\":{\\\"title\\\":\\\"Bách lý truy hồn\\\",\\\"commander\\\":280,\\\"tower\\\":175,\\\"maps\\\":[\\\"wiki-map-159\\\",\\\"wiki-map-168\\\"],\\\"silver\\\":0,\\\"voucherKey\\\":\\\"mobile-hero-voucher-tao-tiet\\\"},\\\"mobile-vng-hero-3974\\\":{\\\"title\\\":\\\"Thương long xuất hải\\\",\\\"commander\\\":290,\\\"tower\\\":180,\\\"maps\\\":[\\\"wiki-map-164\\\",\\\"wiki-map-174\\\"],\\\"silver\\\":0,\\\"voucherKey\\\":\\\"mobile-hero-voucher-truong-tinh-thai\\\"},\\\"mobile-vng-hero-3975\\\":{\\\"title\\\":\\\"Thiên lôi phá trận\\\",\\\"commander\\\":320,\\\"tower\\\":220,\\\"maps\\\":[\\\"wiki-map-207\\\",\\\"wiki-map-208\\\"],\\\"silver\\\":0,\\\"voucherKey\\\":\\\"mobile-hero-voucher-bo-luyen-su\\\"}});\\nfunction mobileLegendaryGate(target,id){\\n const rule=NL_R10_LEGENDARY[id];if(!rule||!Object.hasOwn(NL_R10_LEGENDARY,id))return null;\\n const c=target?.nlContentC||{},commander=nat(c.mobileCommanderLevel),tower=Math.max(0,Math.min(NL_CONTENT_C_TOWER.nativeFloors,nat(target?.towerFloor)))+nat(c.extraFloor);\\n const steps=[{label:'Chỉ huy '+rule.commander,done:commander>=rule.commander},\\n  ...rule.maps.map(mid=>{const map=MAP.get(mid);return {label:'Thắng toàn bộ '+(map?.name||mid),done:!!map&&map.npcs.length>0&&map.npcs.every(n=>c.cleared?.[n.id]===true)};}),\\n  {label:'Tháp tầng '+rule.tower,done:tower>=rule.tower}];\\n return {...rule,steps,ready:steps.every(x=>x.done),classification:'PROJECT_SIMULATED_OWNER_REQUESTED_LEGENDARY_QUEST'};\\n}\\nfunction mobileSettleRecruitVouchers(target,aliases,details,profiles,grant,onlyId=null){\\n const c=target?.nlContentC,unlocks=c?.mobileAvatarUnlocks;\\n if(!unlocks||!Array.isArray(target.roster)||!target.hero)return [];\\n const claims=c.mobileHeroVoucherClaims||(c.mobileHeroVoucherClaims={});\\n const ranks=c.mobileHeroRanks||(c.mobileHeroRanks={}),floors=c.mobileHeroGrantFloors||(c.mobileHeroGrantFloors={});\\n const results=[];\\n for(const [key,v] of Object.entries(D03_VOUCHERS)){\\n  if(unlocks[key]!==true||claims[key])continue;\\n  const ids=Object.keys(aliases||{}).filter(id=>String(aliases[id])===v.sourceId&&profiles[id]);\\n  if(ids.length!==1)continue;\\n  const id=ids[0],record=details?.[v.sourceId],profile=profiles[id];\\n  if(onlyId!==null&&id!==onlyId)continue;\\n  const legendary=mobileLegendaryGate(target,id);\\n  if(!target.roster.includes(id)&&legendary&&!legendary.ready)continue;\\n  const available=(record?.growth||[]).map(g=>g.q).filter(Number.isInteger).sort((a,b)=>a-b);\\n  if(!available.length)continue;\\n  const rank=available.filter(q=>q<=v.q).at(-1)||available[0],owned=target.roster.includes(id)&&!!target.hero[id];\\n  const roleBySource={'步兵':'infantry','枪兵':'spear','槍兵':'spear','骑兵':'cavalry','騎兵':'cavalry','弓兵':'archer','文官':'strategist','官文':'strategist'};\\n  const legal=(record.units||[]).map(x=>roleBySource[x]).filter(Boolean);\\n  const role=legal.length&&!legal.includes(profile.type)?legal[0]:profile.type;\\n  if(!owned&&!grant(target,{id,type:role,method:'source-box',silver:0,source:v.classification}))continue;\\n  const flags=target.heroDevelopment?.heroes?.[id]?.awakening,advanced=target.nlClassicAdvanced?.growth?.[id]?.awakened;\\n  const migrated=flags?.gold?8:flags?.orange?7:advanced?6:Number.isInteger(profile.mobileStartingQuality)?profile.mobileStartingQuality:available[0];\\n  const prior=available.filter(q=>q<=(Number.isInteger(ranks[id])?ranks[id]:owned?migrated:available[0])).at(-1)||available[0];\\n  ranks[id]=Math.max(prior,rank);\\n  // Voucher quality is a permanent floor, even when the hero is already above it.\\n  floors[id]=Math.max(Number(floors[id])||available[0],rank);\\n  claims[key]={heroId:id,sourceId:v.sourceId,rank,classification:v.classification};\\n  results.push({heroId:id,name:v.name,rank:ranks[id],recruited:!owned});\\n }\\n return results;\\n}\\n\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"function mobileCanonicalSourceRecruit(id){\\n const q=mobileCanonicalSourceQuote(id),h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);\\n if(!q?.ready||!h||battle||owned(id)||typeof nlRecruitCommit!=='function')return false;\\n const profile=mobileSourceRecruitProfile(h,q);\\n return nlRecruitCommit({...q,canonicalSource:true,type:profile.type,ready:()=>!!mobileCanonicalSourceQuote(id)?.ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});\\n}\\nfunction recruit(id){\\n const h=HERO.get(id),s=state();\\n if(battle||!h||owned(id))return false;\\n const q=mobileHeroRecruitQuote(h);if(!q.ready)return false;\\n if(typeof nlRecruitCommit==='function'){\\n   const hasSource=!!(q.npcGate||q.arenaGate||q.sourceProgression),profile=hasSource?mobileSourceRecruitProfile(h,q):{type:h.type};\\n   return nlRecruitCommit({...q,canonicalSource:!!mobileCanonicalSourceQuote(id),type:profile.type,ready:()=>mobileHeroRecruitQuote(h).ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});\\n }\\n if(q.method==='arena')return false;\\n if(!payment({silver:q.silver}))return false;\\n if(q.soul)s.soul-=q.soul;\\n game.roster.push(id);game.hero[id]={level:1,xp:0,troops:160};game.troopModes[id]=h.type;\\n s.recruits[id]=true;countTask('recruit');save();render();return true;\\n}\\n\",\"new\":\"function mobileCanonicalSourceRecruit(id){\\n const q=mobileCanonicalSourceQuote(id),h=HERO.get(id)||HEROES[id]||(typeof NL_HERO207_BY_ID!=='undefined'?NL_HERO207_BY_ID.get(id):null);\\n if(!q?.ready||!h||battle||owned(id)||typeof nlRecruitCommit!=='function')return false;\\n if(q.method==='voucher'){\\n  const next=structuredClone(game),result=mobileSettleRecruitVouchers(next,MOBILE_HERO_SOURCE.runtimeAliases,MOBILE_HERO_SOURCE.details,HEROES,nlRecruitGrant,id);\\n  if(!result.some(x=>x.heroId===id&&x.recruited))return false;\\n  Object.assign(game,next);countTask('recruit');log('Chiêu mộ '+h.name+' · Tín Vật đã đủ thử thách.');save();render();return true;\\n }\\n const profile=mobileSourceRecruitProfile(h,q);\\n return nlRecruitCommit({...q,canonicalSource:true,type:profile.type,ready:()=>!!mobileCanonicalSourceQuote(id)?.ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});\\n}\\nfunction recruit(id){\\n const h=HERO.get(id),s=state();\\n if(battle||!h||owned(id))return false;\\n const q=mobileHeroRecruitQuote(h);if(!q.ready)return false;\\n if(q.method==='voucher')return mobileCanonicalSourceRecruit(id);\\n if(typeof nlRecruitCommit==='function'){\\n   const hasSource=!!(q.npcGate||q.arenaGate||q.sourceProgression),profile=hasSource?mobileSourceRecruitProfile(h,q):{type:h.type};\\n   return nlRecruitCommit({...q,canonicalSource:!!mobileCanonicalSourceQuote(id),type:profile.type,ready:()=>mobileHeroRecruitQuote(h).ready&&!owned(id),after:()=>mobileSourceRecruitFinalize(q,profile)});\\n }\\n if(q.method==='arena')return false;\\n if(!payment({silver:q.silver}))return false;\\n if(q.soul)s.soul-=q.soul;\\n game.roster.push(id);game.hero[id]={level:1,xp:0,troops:160};game.troopModes[id]=h.type;\\n s.recruits[id]=true;countTask('recruit');save();render();return true;\\n}\\n\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"window.__NL_MOBILE_RECRUIT__=Object.freeze({guideQuote,guideRecruit,sourceQuote:mobileCanonicalSourceQuote,sourceRecruit:mobileCanonicalSourceRecruit,routeRegistry:mobileRecruitRouteRegistry,acquisition:id=>mobileHeroAcquisition({id}),resources:()=>({floor:floor(),soul:state().soul,arenaCredits:mobileArenaCredits()}),acquisitionRows:()=>Object.entries(MOBILE_HERO_SOURCE.runtimeAliases).map(([id,sourceId])=>({id,sourceId,acquisition:mobileHeroAcquisition({id})})),rows:()=>[...HERO.values()].map(mobileHeroRecruitQuote),recruit,settleVouchers:target=>mobileSettleRecruitVouchers(target,MOBILE_HERO_SOURCE.runtimeAliases,MOBILE_HERO_SOURCE.details,HEROES,nlRecruitGrant)});\",\"new\":\"window.__NL_MOBILE_RECRUIT__=Object.freeze({guideQuote,guideRecruit,sourceQuote:mobileCanonicalSourceQuote,sourceRecruit:mobileCanonicalSourceRecruit,legendaryGate:(target,id)=>mobileLegendaryGate(target,id),routeRegistry:mobileRecruitRouteRegistry,acquisition:id=>mobileHeroAcquisition({id}),resources:()=>({floor:floor(),soul:state().soul,arenaCredits:mobileArenaCredits()}),acquisitionRows:()=>Object.entries(MOBILE_HERO_SOURCE.runtimeAliases).map(([id,sourceId])=>({id,sourceId,acquisition:mobileHeroAcquisition({id})})),rows:()=>[...HERO.values()].map(mobileHeroRecruitQuote),recruit,settleVouchers:target=>mobileSettleRecruitVouchers(target,MOBILE_HERO_SOURCE.runtimeAliases,MOBILE_HERO_SOURCE.details,HEROES,nlRecruitGrant)});\"},{\"path\":\"tools/nl_classic_phase_a.js\",\"old\":\"function nlRecruitGrant(target,q){\\n if(!target||!q||typeof q.id!=='string'||!q.id||['__proto__','constructor','prototype'].includes(q.id)||!Array.isArray(target.roster)||!target.hero||typeof target.hero!=='object'||Array.isArray(target.hero)||target.roster.includes(q.id)||Object.hasOwn(target.hero,q.id))return false;\\n if(!Number.isSafeInteger(q.silver??0)||(q.silver??0)<0||!Number.isSafeInteger(q.soul??0)||(q.soul??0)<0)return false;\\n const a=target.nlClassicA||(target.nlClassicA={});\\n if(!Array.isArray(a.recruitReceipts))a.recruitReceipts=[];\\n if(a.recruitReceipts.some(x=>x.id===q.id))return false;\\n target.roster.push(q.id);target.hero[q.id]={level:1,xp:0,troops:160};\\n if(!target.troopModes||typeof target.troopModes!=='object')target.troopModes={};\\n if(q.type)target.troopModes[q.id]=q.type;\\n a.recruitReceipts.push({id:q.id,method:q.method,stage:q.stage||null,cost:q.silver||0,soul:q.soul||0,at:Date.now(),source:q.source||'SIMULATED'});\\n // Recruitment is finite (one receipt per canonical hero); do not discard\\n // earned ownership evidence at 240 when the catalogue is larger.\\n return true;\\n}\\n\",\"new\":\"function nlRecruitGrant(target,q){\\n if(!target||!q||typeof q.id!=='string'||!q.id||['__proto__','constructor','prototype'].includes(q.id)||!Array.isArray(target.roster)||!target.hero||typeof target.hero!=='object'||Array.isArray(target.hero)||target.roster.includes(q.id)||Object.hasOwn(target.hero,q.id))return false;\\n if(!Number.isSafeInteger(q.silver??0)||(q.silver??0)<0||!Number.isSafeInteger(q.soul??0)||(q.soul??0)<0)return false;\\n const legendary=typeof window!=='undefined'?window.__NL_MOBILE_RECRUIT__?.legendaryGate?.(target,q.id):null;\\n if(legendary&&(!legendary.ready||(legendary.voucherKey?(q.method!=='source-box'||target.nlContentC?.mobileAvatarUnlocks?.[legendary.voucherKey]!==true||!!target.nlContentC?.mobileHeroVoucherClaims?.[legendary.voucherKey]):(q.silver||0)<legendary.silver)))return false;\\n const a=target.nlClassicA||(target.nlClassicA={});\\n if(!Array.isArray(a.recruitReceipts))a.recruitReceipts=[];\\n if(a.recruitReceipts.some(x=>x.id===q.id))return false;\\n target.roster.push(q.id);target.hero[q.id]={level:1,xp:0,troops:160};\\n if(!target.troopModes||typeof target.troopModes!=='object')target.troopModes={};\\n if(q.type)target.troopModes[q.id]=q.type;\\n a.recruitReceipts.push({id:q.id,method:q.method,stage:q.stage||null,cost:q.silver||0,soul:q.soul||0,at:Date.now(),source:q.source||'SIMULATED'});\\n // Recruitment is finite (one receipt per canonical hero); do not discard\\n // earned ownership evidence at 240 when the catalogue is larger.\\n return true;\\n}\\n\"},{\"path\":\"tools/nl_hero_systems_v1.js\",\"old\":\"const status=h=>h.owned?'Đã sở hữu':h.method==='voucher'?'Cần Tín Vật':game.silver<h.silver?'Thiếu Bạc':!h.ready?'Chưa đủ điều kiện':h.enabled?'Có thể chiêu mộ':'Tạm khóa';\\n\",\"new\":\"const status=h=>h.owned?'Đã sở hữu':h.method==='voucher'&&!h.voucherReady?'Cần Tín Vật':game.silver<h.silver?'Thiếu Bạc':!h.ready?'Chưa đủ điều kiện':h.enabled?'Có thể chiêu mộ':'Tạm khóa';\\n\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"    function dailyWindow(s,key,now) {\\n      const previous=s.dailyUsage[key],current=Math.floor(now/86400000);\\n      const day=Number.isSafeInteger(previous?.day)?Math.max(current,previous.day):current;\\n      return {day,used:previous&&previous.day===day?previous.used:0};\\n    }\\n\",\"new\":\"    // Shared tax allowance uses the same local calendar as classic dayId().\\n    // Legacy UTC rows are reconstructed from original city receipts; retain\\n    // any unverifiable remainder conservatively if its UTC day overlaps today.\\n    const TAX_KEY='nl_city_tax_office|tax';\\n    const DAY_MS=86400000;\\n    function taxLocalDay(now){\\n      const d=new Date(now);\\n      return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY_MS);\\n    }\\n    function taxWindow(s,now){\\n      const current=taxLocalDay(now),previous=s?.dailyUsage?.[TAX_KEY];\\n      if(previous?.calendar==='local-tax-v1'&&Number.isSafeInteger(previous.day)){\\n        const day=Math.max(current,previous.day);\\n        return {day,used:day===previous.day&&finiteInt(previous.used)?previous.used:0,calendar:'local-tax-v1'};\\n      }\\n      const receipts=Object.values(s?.receiptIndex||{}).filter(r=>r?.ok&&r.kind==='operate'&&r.id==='nl_city_tax_office'&&r.operationId==='tax'&&finiteInt(r.at));\\n      let day=current;\\n      for(const r of receipts)day=Math.max(day,taxLocalDay(r.at));\\n      if(Number.isSafeInteger(previous?.day)&&previous.day>Math.floor(now/DAY_MS))day=Math.max(day,taxLocalDay(previous.day*DAY_MS));\\n      const known=receipts.filter(r=>taxLocalDay(r.at)===day).length;\\n      const oldKnown=receipts.filter(r=>Math.floor(r.at/DAY_MS)===previous?.day).length;\\n      const d=new Date(day*DAY_MS),localStart=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()).getTime();\\n      const missing=Number.isSafeInteger(previous?.day)&&finiteInt(previous.used)&&previous.day>=Math.floor(localStart/DAY_MS)?Math.max(0,previous.used-oldKnown):0;\\n      return {day,used:known+missing,calendar:'local-tax-v1'};\\n    }\\n    function dailyWindow(s,key,now) {\\n      if(key===TAX_KEY)return taxWindow(s,now);\\n      const previous=s.dailyUsage[key],current=Math.floor(now/86400000);\\n      const day=Number.isSafeInteger(previous?.day)?Math.max(current,previous.day):current;\\n      return {day,used:previous&&previous.day===day?previous.used:0};\\n    }\\n    function dailyResetAt(key,day){\\n      if(key!==TAX_KEY)return (day+1)*DAY_MS;\\n      const d=new Date(day*DAY_MS);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1).getTime();\\n    }\\n\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"      if(used.used>=limit)return error('DAILY_LIMIT',{used:used.used,limit,resetAt:(used.day+1)*86400000});\\n\",\"new\":\"      if(used.used>=limit)return error('DAILY_LIMIT',{used:used.used,limit,resetAt:dailyResetAt(key,used.day)});\\n\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"      s.dailyUsage[key]={day:used.day,used:used.used+1};\\n\",\"new\":\"      s.dailyUsage[key]={...used,used:used.used+1};\\n\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"    return {ensure,advance,act,view,bonuses,nextCost,nativeCost};\",\"new\":\"    return {ensure,advance,act,view,bonuses,nextCost,nativeCost,taxUsage:(game,now)=>taxWindow(game?.nlCity,now)};\"},{\"path\":\"tools/nl_classic_phase_a.js\",\"old\":\"function nlACityTaxUsed(){\\n const row=game.nlCity?.dailyUsage?.['nl_city_tax_office|tax'];\\n return Number.isSafeInteger(row?.day)&&row.day>=Math.floor(Date.now()/86400000)&&Number.isSafeInteger(row.used)&&row.used>=0?row.used:0;\\n}\\n\",\"new\":\"function nlACityTaxUsed(){\\n return typeof nlCityHook!=='undefined'&&typeof nlCityHook.engine.taxUsage==='function'?nlCityHook.engine.taxUsage(game,Date.now()).used:0;\\n}\\n\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"if(window.__P2_ENABLE_QA__&&window.__NL_CONTENT_C_QA__)window.__NL_CONTENT_C_QA__=Object.freeze({...window.__NL_CONTENT_C_QA__,perform:(...args)=>p2Perform(...args)});\",\"new\":\"if(window.__P2_ENABLE_QA__&&window.__NL_CONTENT_C_QA__)window.__NL_CONTENT_C_QA__=Object.freeze({...window.__NL_CONTENT_C_QA__,nativeSkill:actor=>p2Skill(actor),perform:(...args)=>p2Perform(...args)});\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"const r=Object.assign({ok:true,kind,id:input.id,actionId:input.actionId,\",\"new\":\"const r=Object.assign({ok:true,kind,intentKind:input.kind,id:input.id,actionId:input.actionId,\"},{\"path\":\"tools/nl_city_engine.js\",\"old\":\"      if(Object.prototype.hasOwnProperty.call(s.receiptIndex,input.actionId))\\n        return Object.assign({duplicate:true},clone(s.receiptIndex[input.actionId]));\",\"new\":\"      if(Object.prototype.hasOwnProperty.call(s.receiptIndex,input.actionId)){\\n        const prior=s.receiptIndex[input.actionId];\\n        // Existing Save v5 nativeBuild receipts used kind=build. Infer their\\n        // original intent without rewriting or discarding any paid receipt.\\n        const priorKind=prior.intentKind||(prior.kind==='build'&&!refs.has(prior.id)?'nativeBuild':prior.kind);\\n        const sameOperation=input.kind==='operate'?prior.operationId===input.operationId:\\n          input.kind==='collect'?(!input.operationId||prior.operationId===input.operationId):true;\\n        if(priorKind!==input.kind||prior.id!==input.id||!sameOperation)\\n          return error('RECEIPT_CONFLICT');\\n        return Object.assign({duplicate:true},clone(prior));\\n      }\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"function mobileHeroSkill(id){\",\"new\":\"// R13 combat: narrowly adapt source-identified legendary skills, without\\n// changing legacy role fallbacks or the approved R5.1 damage scaling.\\nfunction mobileLegendarySkillAdapter(d,skill,quality){\\n const f=mobileTextKey(skill.desc),sid=String(quality.sourceId),q=quality.growth.q;\\n const app=(sourceId,scope,turns,values,extra={})=>({sourceId,sourceName:MOBILE_BUFFS.records[sourceId]?.name,sourceDescription:MOBILE_BUFFS.records[sourceId]?.ing||'',scope,turns,values,chance:1,trigger:'ONCE_PER_TARGET',formulaClassification:'SOURCE_EXACT_TEXT_WITH_NATIVE_STATUS_ADAPTER',...extra});\\n if(sid==='3775'){\\n   const heal=f.match(/(?:nhan tri lieu bang|muc tri lieu bang)\\\\s*(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%\\\\s*muu cong/);\\n   const attack=f.match(/(?:tat ca (?:tan|tan) cong cua don vi linh nhieu nhat phe ta tang|dong doi linh nhieu nhat tang)\\\\s*(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%/);\\n   const protect=f.match(/linh it nhat(?: phe ta)? nhan \\\\[(ho thuan|bat quai)\\\\]/);\\n   if(!heal||!protect||!/toan phe ta/.test(f))return false;\\n   d.pattern='heal';d.kind='magic';d.mult=Number(heal[1].replace(',','.'))/100;d.healCount=5;d.sourceHealTargetMode='ALL_ALLIES';\\n   delete d.sourceNoHealing;delete d.sourceHealWaves;\\n   d.sourceSkillClassification='SOURCE_HEAL_COEFFICIENT_ADAPTED';\\n   d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:'SOURCE_EXACT',target:'SOURCE_EXACT_ALL_ALLIES',secondaryEffects:'SOURCE_EXACT_SELECTOR_AND_DURATION_WITH_NATIVE_ADAPTER'};\\n   const atk=attack||f.match(/linh nhieu nhat[^,.]{0,45}(?:tang)\\\\s*(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%/);\\n   const attackDuration=f.match(/khong the giai tru,?\\\\s*duy tri\\\\s*(\\\\d+)\\\\s*luot/);\\n   const shield=protect[1]==='ho thuan'?'37':'123',shieldDuration=f.match(/\\\\[(?:ho thuan|bat quai)\\\\],?\\\\s*duy tri\\\\s*(\\\\d+)\\\\s*luot/);\\n   const retained=(d.sourceApplications||[]).filter(x=>!['80','12','37','123'].includes(String(x.sourceId))&&x.kind!==MOBILE_ATTACK_UP_STATUS);\\n   if(atk&&attackDuration)retained.push(app('80','highest-ally',Number(attackDuration[1]),{outgoingDamageMultiplier:1+Number(atk[1].replace(',','.'))/100},{kind:MOBILE_ATTACK_UP_STATUS,mechanic:'attack-increase',dispelPolicy:'undispellable'}));\\n   if(shieldDuration)retained.push(app(shield,'lowest-ally',Number(shieldDuration[1]),{damageBlockCharges:1},{kind:shield==='37'?MOBILE_ONE_HIT_SHIELD_STATUS:MOBILE_SOURCE_OCTAGRAM,mechanic:shield==='37'?'one-hit-shield':'one-hit-random-redirect',dispelPolicy:shield==='37'?'removable':'unknown'}));\\n   d.sourceApplications=retained;\\n   const waves=f.match(/tri lieu them\\\\s*(\\\\d+)\\\\s*lan cho hang truoc phe ta/);\\n   if(waves)d.sourcePostDamageHeal={count:Number(waves[1]),mult:d.mult,kind:'magic',targetMode:'FRONT_ALLIES',classification:'SOURCE_EXTRA_FRONT_HEAL_COUNT_WITH_PRIMARY_HEAL_COEFFICIENT'};\\n   d.sourceR13Adapter='SIMA_HUI_SOURCE_HEAL_AND_PROTECTION';return true;\\n }\\n if(sid==='3973'&&/linh it nhat/.test(f)&&/neu (?:diet duoc|danh bai) muc tieu/.test(f)){\\n   const raw=f.match(/chiu\\\\s*(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%\\\\s*sat thuong vat ly/);\\n   const kill=f.match(/neu (?:diet duoc|danh bai) muc tieu[^.;]{0,100}?hoi\\\\s*(\\\\d+)\\\\s*si khi/);\\n   const survival=f.match(/neu khong[\\\\s\\\\S]{0,180}?ban than hoi\\\\s*(\\\\d+)\\\\s*si khi/);\\n   const weak=f.match(/hu nhuoc[^.]{0,90}?duy tri\\\\s*(\\\\d+)\\\\s*luot/)||f.match(/hu nhuoc trong\\\\s*(\\\\d+)\\\\s*luot/);\\n   if(!kill||!survival||!weak)return false;\\n   d.pattern='single';d.kind='physical';d.mult=raw?Number(raw[1].replace(',','.'))/100:2;\\n   d.sourceTargetMode='LEAST_TROOPS';d.sourceLowTroopScaling='SIMULATED_LINEAR_50_PERCENT_AT_ZERO_CURRENT_HP';\\n   d.sourceSkillClassification=raw?'SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED':'SOURCE_TARGET_WITH_RETAINED_NATIVE_COEFFICIENT';\\n   d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:raw?'SOURCE_EXACT':'RETAINED_NATIVE_2_UNPUBLISHED_SOURCE',target:'SOURCE_EXACT_LEAST_TROOPS',secondaryEffects:'SOURCE_CONDITIONAL_MORALE_AND_WEAKNESS_ADAPTED'};\\n   delete d.sourceNoHealing;delete d.sourceConditionalMorale;\\n   d.sourceMoraleEffects=[{scope:'self',delta:Number(kill[1]),amount:Number(kill[1]),condition:'TARGET_KILLED',classification:'SOURCE_EXACT'},{scope:'self',delta:Number(survival[1]),amount:Number(survival[1]),condition:'TARGET_SURVIVES',classification:'SOURCE_EXACT'}];\\n   d.sourceApplications=(d.sourceApplications||[]).filter(x=>!['48','77'].includes(String(x.sourceId)));\\n   d.sourceApplications.push(app('77','primary-survivors',Number(weak[1]),{},{sourceName:'Hư Nhược',kind:MOBILE_NO_BUFFS_STATUS,mechanic:'reject-new-beneficial-effects',dispelPolicy:/khong the giai tru/.test(f)?'undispellable':'removable',condition:'TARGET_SURVIVES',formulaClassification:'SOURCE_WEAKNESS_TEXT_WITH_EXISTING_NO_BUFFS_ADAPTER'}));\\n   // Owner-approved independent game design: explicit missing magnitudes use\\n   // modest project defaults rather than dropping the named mechanics.\\n   const selfTurns=3;\\n   const buffScope=q===6?'self-on-primary-survival':'self';\\n   if(!d.sourceApplications.some(x=>String(x.sourceId)==='5'))d.sourceApplications.push(app('5',buffScope,selfTurns,{criticalChanceAdd:.15},{kind:MOBILE_CRIT_UP_STATUS,mechanic:'critical-increase',formulaClassification:'PROJECT_DEFAULT_15_PERCENT_CRITICAL_CHANCE'}));\\n   if(!d.sourceApplications.some(x=>String(x.sourceId)==='49'))d.sourceApplications.push(app('49',buffScope,selfTurns,{outgoingDamageMultiplier:1.10},{kind:MOBILE_ATTACK_STACK_STATUS,mechanic:'stackable-attack-increase',formulaClassification:'PROJECT_DEFAULT_10_PERCENT_ATTACK_PER_STACK'}));\\n   d.sourceR13Unresolved=[];\\n   d.sourceR13Adapter='CAO_JIE_LOWEST_TROOP_CONDITIONAL';return true;\\n }\\n return false;\\n}\\nfunction mobileHeroSkill(id){\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"if(d.sourceSkillClassification?.startsWith('SIMULATED_FALLBACK')&&!d.sourceMoraleOnly){\",\"new\":\"mobileLegendarySkillAdapter(d,skill,quality);\\n for(const e of effects){\\n   if(!Object.hasOwn(projectDefaultEffectMagnitude,e.id)||(d.sourceApplications||[]).some(x=>String(x.sourceId)===e.id))continue;\\n   const name=mobileTextKey(e.name),at=fold.indexOf('['+name+']');\\n   if(at<0)continue; // explicit named application only, never infer an unmentioned effect\\n   const prefix=fold.slice(Math.max(0,at-100),at),tail=fold.slice(at,at+100);\\n   if(!/(?:nhan|duoc|bi|tang|giam|hieu qua)\\\\s*(?:\\\\[[^\\\\]]+\\\\]\\\\s*,?\\\\s*)*$/.test(prefix))continue;\\n   const duration=Number(tail.match(/duy tri\\\\s*(\\\\d+)\\\\s*luot/)?.[1])||2;\\n   const n=projectDefaultEffectMagnitude[e.id];\\n   const recovered=mobileSourceApplications(skill,[{...e,detail:n+'% · '+duration+' lượt'}]);\\n   for(const app of recovered)if(!(d.sourceApplications||[]).some(x=>String(x.sourceId)===String(app.sourceId))){\\n     (d.sourceApplications||(d.sourceApplications=[])).push({...app,formulaClassification:'PROJECT_DEFAULT_UNPUBLISHED_EFFECT_MAGNITUDE',valueEvidence:{classification:'PROJECT_DESIGN_DEFAULT',percent:n,turns:duration}});\\n   }\\n }\\n if(d.sourceSkillClassification?.startsWith('SIMULATED_FALLBACK')&&!d.sourceMoraleOnly){\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"if(app.scope==='self')return [actor];\\n if(app.scope==='lowest-troops-and-highest-morale-allies')\",\"new\":\"if(app.scope==='self')return [actor];\\n if(app.scope==='primary-survivors')return mobileSourcePrimaryHitUnits(actor,event).filter(u=>u.hp>0);\\n if(app.scope==='self-on-primary-survival'){const hit=mobileSourcePrimaryHitUnits(actor,event);return hit.length&&hit.every(u=>u.hp>0)?[actor]:[];}\\n if(app.scope==='lowest-troops-and-highest-morale-allies')\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"const living=same.filter(u=>u.hp>0),targets=plan.targetMode==='SELF'?[actor]:plan.targetMode==='LOWEST_TROOPS_ALLY'?living.sort((a,b)=>a.hp-b.hp||a.slot-b.slot).slice(0,1):living;\",\"new\":\"const living=same.filter(u=>u.hp>0),front=living.length?Math.min(...living.map(p2FrontDistance)):0,targets=plan.targetMode==='SELF'?[actor]:plan.targetMode==='LOWEST_TROOPS_ALLY'?living.sort((a,b)=>a.hp-b.hp||a.slot-b.slot).slice(0,1):plan.targetMode==='FRONT_ALLIES'?living.filter(u=>p2FrontDistance(u)===front):living;\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"event.description+=' · Trị liệu sau sát thương: '+receipts.reduce\",\"new\":\"event.description+=' · '+(plan.targetMode==='FRONT_ALLIES'?'Trị liệu thêm hàng trước':'Trị liệu sau sát thương')+': '+receipts.reduce\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"counts:NL_CONTENT_C.counts,enlistQuote:nlA02EnlistQuote\",\"new\":\"r13SkillCensus:()=>{\\n const s=state(),ranks=s.mobileHeroRanks,floors=s.mobileHeroGrantFloors,rows=[];\\n try{\\n  s.mobileHeroRanks={...ranks};s.mobileHeroGrantFloors={};\\n  for(const id of Object.keys(HEROES)){\\n   const rec=mobileHeroRecord(id),levels=(rec?.growth||[]).filter(r=>Number.isInteger(r.q)&&[r.lead,r.war,r.int].every(Number.isFinite));\\n   if(!levels.length){rows.push({id,q:null,classification:'NO_SOURCE_GROWTH'});continue;}\\n   for(const rank of levels){\\n    s.mobileHeroRanks[id]=rank.q;const quality=mobileHeroQuality(id),d=mobileHeroSkill(id);\\n    rows.push({id,sourceId:rec.id,q:rank.q,actual:quality?.growth?.q,sourceName:quality?.stage?.skill?.name||null,skill:d?.tag||null,kind:d?.kind||null,pattern:d?.pattern||null,mult:d?.mult??null,classification:d?.sourceSkillClassification||'NATIVE_COMPATIBILITY',adapter:d?.sourceR13Adapter||null,unresolved:d?.sourceR13Unresolved||[],applications:d?.sourceApplications?.map(x=>({id:x.sourceId,scope:x.scope,turns:x.turns}))||[],morale:d?.sourceMoraleEffects||[]});\\n   }\\n  }\\n }finally{s.mobileHeroRanks=ranks;s.mobileHeroGrantFloors=floors;}\\n return rows;\\n},r14EliteCensus:()=>[...MOBILE_ELITE_APPEARANCES].flatMap(([id,entry])=>entry.appearance.skills.map((skill,pos)=>({id,name:entry.appearance.name,pos,skill:skill.name,ranks:skill.levels.map((text,i)=>({rank:i+1,text,plan:mobileElitePlan(id,pos,text)}))}))),r14TraitCensus:()=>[...MOBILE_TRAITS].map(([id,t])=>({id,name:t.name,types:t.types,levels:t.levels})),counts:NL_CONTENT_C.counts,enlistQuote:nlA02EnlistQuote\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"case '20:2':p.shieldChance=ps.length?q:1;p.selfDefense=ps[1]||(/kien thu/.test(f)?.04:0);break;\",\"new\":\"case '20:2':{\\n    // The shield probability is before the shield clause, never the\\n    // separate stacking Kiên Thủ defense percentage.\\n    const shieldChance=f.match(/(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%\\\\s*tang cho ban than\\\\s+1\\\\s+tang ho thuan/);\\n    const defense=f.match(/phong thu tang\\\\s*(\\\\d+(?:[.,]\\\\d+)?)\\\\s*%/);\\n    const defenseDuration=f.match(/kien thu[^.]{0,140}duy tri\\\\s*(\\\\d+)\\\\s*luot/);\\n    p.shieldChance=shieldChance?Number(shieldChance[1].replace(',','.'))/100:1;\\n    p.defenseStack=defense?Number(defense[1].replace(',','.'))/100:0;\\n    p.defenseStackTurns=defenseDuration?Number(defenseDuration[1]):3;\\n    p.ownerTurnStart=true;break;}\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"if(p.selfDefense)timed(actor,key+'-def',p,stats(p.defenseFields,p.selfDefense,true));\",\"new\":\"if(p.selfDefense)timed(actor,key+'-def',p,stats(p.defenseFields,p.selfDefense,true));\\n   if(p.defenseStack)wikiTimed(actor,key+'-def-stack-'+turn,p.defenseStackTurns,stats(null,p.defenseStack,true),'beneficial',p.undispellable);\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"case '8:1':p.noBuffsLine=true;p.pattern='column';p.first=1;break;\",\"new\":\"case '8:1':p.noBuffsLine=true;p.pattern='column';p.first=1;{\\n    const explicit=f.match(/hu nhuoc\\\\s+(\\\\d+)\\\\s+luot/);if(explicit)p.turns=Number(explicit[1]);\\n  }break;\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"const effects=(skill.buffs||[]).map(id=>({id:String(id),name:MOBILE_BUFFS.records[String(id)]?.name})).filter(x=>x.name);\",\"new\":\"const effects=(skill.buffs||[]).map(id=>({id:String(id),name:MOBILE_BUFFS.records[String(id)]?.name})).filter(x=>x.name);\\n // Missing magnitudes are explicit project design, not new source facts.\\n // Only recover named, recognised effects not already handled by the source adapter.\\n const projectDefaultEffectMagnitude=Object.freeze({'5':15,'49':10,'9':15,'10':15,'11':15,'12':15,'13':15,'14':15,'15':15,'18':15,'19':15,'20':15,'21':15,'30':25,'31':10});\\n\"},{\"path\":\"tools/nl_content_c_runtime.js\",\"old\":\"if(quality.growth.q<6||quality.growth.q<=initialQuality)return null;\",\"new\":\"if(quality.growth.q<6||quality.growth.q<=initialQuality){\\n     const base=awakeningDescriptor(id)?.descriptor||P2_SKILLS[id];\\n     if(base&&Number.isFinite(base.mult)&&typeof base.pattern==='string'&&typeof base.kind==='string'){\\n       d.pattern=base.pattern;d.kind=base.kind;d.mult=base.mult;\\n       for(const key of ['healCount','bonusMorale','applyAlly','applyEnemy','applyAllyDuration','applyEnemyDuration'])if(base[key]!==undefined&&d[key]===undefined)d[key]=base[key];\\n       d.sourceSkillClassification='PROJECT_NATIVE_BASELINE_WITH_SOURCE_IDENTITY';\\n       d.skillFieldProvenance={...d.skillFieldProvenance,coefficient:'PROJECT_RETAINED_NATIVE_BASELINE',target:'PROJECT_RETAINED_NATIVE_BASELINE'};\\n       d.nlMobileHeroSkill=true;d.sourceHeroId=quality.sourceId;d.sourceQuality=quality.growth.q;return d;\\n     }\\n   }\"},{\"path\":\"tools/nl_item_integration_v1.js\",\"old\":\"const group=(name,rows)=>{if(!rows.length)return;const box=document.createElement('div');box.className='d09-forge-lines';const h=document.createElement('b');h.textContent=name;box.append(h);for(const [label,val,delta] of rows){const line=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=val;if(delta)v.className='d09-positive';line.append(l,v);box.append(line);}section.append(box);};\",\"new\":\"const group=(name,rows)=>{if(!rows.length)return;const box=document.createElement('div');box.className='d09-forge-lines';const h=document.createElement('b');h.textContent=name;box.append(h);for(const [label,val,delta] of rows){const line=document.createElement('div'),l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=val;if(delta===true)v.className='d09-positive';else if(delta==='enough'||delta==='short'){v.dataset.nlAffordability=delta;v.setAttribute('aria-label',val+(delta==='enough'?' · Đủ':' · Thiếu'));}line.append(l,v);box.append(line);}section.append(box);};\"},{\"path\":\"tools/nl_item_integration_v1.js\",\"old\":\"group('Chi phí native · Cần / Đang có',Object.entries(quote||{}).filter(([k,v])=>names[k]&&Number.isFinite(v)).map(([k,v])=>[names[k],api.nativeNumber(v)+' / '+api.nativeNumber(game[k]||0)]).concat((quote?.materials||[]).map(m=>[m.name,api.nativeNumber(m.quantity)+' / '+api.nativeNumber(game.nlItemsV1?.stacks?.[m.id]||0)])));\",\"new\":\"group('Chi phí nâng cấp · Cần / Đang có',Object.entries(quote||{}).filter(([k,v])=>names[k]&&Number.isFinite(v)).map(([k,v])=>[names[k],api.nativeNumber(v)+' / '+api.nativeNumber(game[k]||0),Number(game[k]||0)>=v?'enough':'short']).concat((quote?.materials||[]).map(m=>[m.name,api.nativeNumber(m.quantity)+' / '+api.nativeNumber(game.nlItemsV1?.stacks?.[m.id]||0),Number(game.nlItemsV1?.stacks?.[m.id]||0)>=m.quantity?'enough':'short'])));\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"const wly2=raster.wly2||{},sourceTroops=wly2.soldiers||{},sourceEffects=wly2.effects||{};\",\"new\":\"const wly2=raster.wly2||{},sourceTroops=wly2.soldiers||{},sourceEffects=wly2.effects||{};\\nconst nativeSourceVfx=/*NL_WLY2_VFX_MAPPING*/null;\\nconst nativeVfxFullscreen=new WeakMap();\\nfunction nativeVfxPlan(ev){return nativeSourceVfx?.crosswalk?.[vfxKey(ev?.skill)]||null;}\\nfunction nativeVfxPhase(ev,phase,kind,opts,timing){\\n if(opts.cue)return null;const plan=nativeVfxPlan(ev);if(!plan||plan.review==='HOLD_VISUAL_MISMATCH')return null;\\n const role=['heal','support'].includes(kind)?kind:'damage';\\n if(plan.role&&plan.role!==role)return null;\\n // Decode the selected native source clips during charge, before they are visible.\\n // Keep every other atlas lazy and retain existing fallback on absent/late images.\\n if(phase===0){for(const clip of [plan.cast,...plan.impacts])if(clip&&sourceEffects[clip.tx]){atlasImage(clip.tx,sourceEffects[clip.tx]);nativeHdImage(clip.tx);}return null;}\\n if(phase===1&&plan.cast&&sourceEffects[plan.cast.tx])return {...plan.cast,skillId:plan.id,clipT:timing.t};\\n if(phase>=2){\\n  const impacts=plan.impacts.filter(x=>sourceEffects[x.tx]);\\n  if(impacts.length){const t=timing.t*impacts.length,i=Math.min(impacts.length-1,Math.floor(t)),clip=impacts[i];return {...clip,skillId:plan.id,clipT:clamp(t-i,0,1)};}\\n }\\n return null;\\n}\\n\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"const id=cue||semanticProfiles[profile][Math.min(phase,2)],a=sourceEffects[id];\\n const timing=simpleTiming(elapsed,phase),signature=heroSpriteSignature(ev?.attacker?.id);\",\"new\":\"const timing=simpleTiming(elapsed,phase),signature=heroSpriteSignature(ev?.attacker?.id);\\n const recovered=nativeVfxPhase(ev,phase,kind,opts,timing);\\n const id=recovered?.tx||cue||semanticProfiles[profile][Math.min(phase,2)],a=sourceEffects[id];\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"const w=size*timing.scale;\\n  source=atlasCel(ctx,id,a,index,0,0,w,w);ctx.restore();drawn=source;\",\"new\":\"let w=size*timing.scale;\\n  if(recovered){\\n    // Packed atlas uses normalized 128px cels. Translate original offsets\\n    // to native squad scale; compress the original 12fps order into the\\n    // existing P2 presentation window, not the combat clock.\\n    w*=clamp(Number(recovered.scale)||1,.65,1.65);\\n    const flip=ev?.attacker?.team==='e';\\n    ctx.translate(clamp(Number(flip?recovered.X2:recovered.X1)||0,-120,120)*.35,-clamp(Number(flip?recovered.Y2:recovered.Y1)||0,-160,160)*.35);\\n    if(recovered.isAdd===1)ctx.globalCompositeOperation='lighter';\\n    index=Math.min(a.frames-1,Math.max(0,Math.floor((recovered.clipT??timing.t)*(a.frames-1))));\\n    if(recovered.full&&opts.native){\\n      if(nativeVfxFullscreen.get(ev)===elapsed){ctx.restore();return {drawn:true,source:false,mark:false,id,profile,index,size};}\\n      nativeVfxFullscreen.set(ev,elapsed);\\n      ctx.restore();ctx.save();ctx.globalAlpha*=timing.alpha;\\n      w=Math.min(ctx.canvas.width*.65,ctx.canvas.height*.86)*timing.scale;\\n      source=atlasCel(ctx,id,a,index,ctx.canvas.width*.5,ctx.canvas.height*.5+w*.5,w,w);\\n    }else source=atlasCel(ctx,id,a,index,0,0,w,w);\\n  }else source=atlasCel(ctx,id,a,index,0,0,w,w);\\n  ctx.restore();drawn=source;\\n  if(source&&recovered&&opts.native&&window.__P2_ENABLE_QA__){metrics.nativeSourceDraws=(metrics.nativeSourceDraws||0)+1;metrics.lastNativeSource={skill:ev.skill,skillId:recovered.skillId,tx:id,classification:recovered.classification||'SOURCE_ID_LINK',phase,index};}\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"if(phase===1&&opts.mark!==false&&style&&!['heal','support'].includes(kind)){\",\"new\":\"if(phase===1&&!recovered&&opts.mark!==false&&style&&!['heal','support'].includes(kind)){\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"castSheetReady:()=>{const s=skillStyle(battle?.current);\",\"new\":\"nativeHdReady:ids=>ids.every(id=>ready(nativeHdImage(id))),\\n nativeHdReceipt:()=>({assets:Object.keys(nativeSourceVfx?.hd||{}),draws:metrics.hdDraws||0,byId:{...metrics.hdById},last:metrics.lastHd||null}),\\n nativeSourceVfx:()=>({counts:nativeSourceVfx?.counts||null,available:Object.values(nativeSourceVfx?.crosswalk||{}).flatMap(r=>[r.cast,...r.impacts]).filter(x=>x&&sourceEffects[x.tx]).length,draws:metrics.nativeSourceDraws||0,last:metrics.lastNativeSource||null,reviewed:Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review!=='HOLD_VISUAL_MISMATCH').length,held:Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review==='HOLD_VISUAL_MISMATCH').length}),\\n castSheetReady:()=>{const s=skillStyle(battle?.current);\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"const liveFxIds=new Set([...mappedFxIds,...extraFxIds,...Object.values(semanticProfiles).flat()]);\",\"new\":\"const liveFxIds=new Set([...mappedFxIds,...extraFxIds,...Object.values(semanticProfiles).flat(),...Object.values(nativeSourceVfx?.crosswalk||{}).filter(x=>x.review!=='HOLD_VISUAL_MISMATCH').flatMap(r=>[r.cast,...r.impacts].filter(Boolean).map(x=>x.tx))]);\"},{\"path\":\"tools/nl_art_d2.js\",\"old\":\"function atlasCel(ctx,id,a,i,x,y,w,h){if(!a||!Number.isInteger(i)||i<0||i>=a.frames)return false;const im=atlasImage(id,a);if(!ready(im))return false;ctx.drawImage(im,(i%a.cols)*a.cell,Math.floor(i/a.cols)*a.cell,a.cell,a.cell,x-w/2,y-h,w,h);return true;}\",\"new\":\"const nativeHdImages=new Map();\\nfunction nativeHdImage(id){\\n const hd=nativeSourceVfx?.hd?.[id];if(!hd)return null;\\n if(!nativeHdImages.has(id))nativeHdImages.set(id,deferredImage('data:image/png;base64,'+hd.png));\\n return requestImage(nativeHdImages.get(id));\\n}\\nfunction atlasCel(ctx,id,a,i,x,y,w,h){\\n if(!a||!Number.isInteger(i)||i<0||i>=a.frames)return false;\\n const hd=nativeSourceVfx?.hd?.[id],f=hd?.frames?.[i];\\n if(f&&hd.frames.length===a.frames){\\n   const im=nativeHdImage(id);\\n   if(ready(im)){\\n     const [sx,sy,sw,sh]=f.rect,[dx,dy,dw,dh]=f.dst;\\n     const left=x-w/2+dx*w,top=y-h+dy*h,width=dw*w,height=dh*h;\\n     if(f.rotated){ctx.save();ctx.translate(left,top+height);ctx.rotate(-Math.PI/2);ctx.drawImage(im,sx,sy,sw,sh,0,0,height,width);ctx.restore();}\\n     else ctx.drawImage(im,sx,sy,sw,sh,left,top,width,height);\\n     if(window.__P2_ENABLE_QA__){metrics.hdDraws=(metrics.hdDraws||0)+1;(metrics.hdById??={})[id]=(metrics.hdById[id]||0)+1;metrics.lastHd={id,index:i,source:f.source,rect:f.rect};}\\n     return true;\\n   }\\n }\\n const im=atlasImage(id,a);if(!ready(im))return false;\\n ctx.drawImage(im,(i%a.cols)*a.cell,Math.floor(i/a.cols)*a.cell,a.cell,a.cell,x-w/2,y-h,w,h);return true;\\n}\"},{\"path\":\"tools/nl_r51_native.js\",\"old\":\"const sc=Math.min(W*.324/im.naturalWidth,(bh-18)/im.naturalHeight),pw=im.naturalWidth*sc,ph=im.naturalHeight*sc;ctx.drawImage(feather(im),W*.172+shift-pw/2,cy-ph/2,pw,ph);\",\"new\":\"const sc=Math.min(W*.324/im.naturalWidth,(bh-18)/im.naturalHeight),pw=im.naturalWidth*sc,ph=im.naturalHeight*sc;\\n const sourceIdle=window.__NL_SPINE_HERO__,sourceName=f.cur.attacker.name;\\n if(!sourceIdle?.paint(ctx,sourceName,W*.172+shift-W*.162,top+6,W*.324,bh-12,Math.max(0,t-f.lead),'cutin'))ctx.drawImage(feather(im),W*.172+shift-pw/2,cy-ph/2,pw,ph);\"},{\"path\":\"tools/nl_r51_native.js\",\"old\":\"for(const u of [...battle.p,...battle.e])image(artFor(u));\",\"new\":\"for(const u of [...battle.p,...battle.e]){image(artFor(u));window.__NL_SPINE_HERO__?.warm(u.name);}\"}]"):
    old=change["old"].encode("utf-8")
    new=change["new"].encode("utf-8")
    canonical=(HERE.parents[1]/change["path"]).read_bytes()
    assert canonical.count(new)==1, "R9 canonical source mismatch: "+change["path"]
    assert original.count(old)==1, "R9 retained source mismatch: "+change["path"]
    original=original.replace(old,new,1)
    gameplay_edits.append({"path":change["path"],"oldSha256":sha(old),"newSha256":sha(new)})
print("R16_GAMEPLAY_SOURCE_PARITY",json.dumps({"retainedSha256":retained_source_sha,"patchedSha256":sha(original),"edits":gameplay_edits}),flush=True)
# R18 VFX: attach only the derived read-only runtime crosswalk; keep full source metadata in Git.
vfx_source=json.loads((HERE.parents[1]/"data/ngoalong/references/wly2_native_vfx_source_v1.json").read_text())
vfx_marker=b"/*NL_WLY2_VFX_MAPPING*/null"
assert original.count(vfx_marker)==1
# Keep the exact source texture and PLIST metadata offline in the same
# renderer. The previous 128px derivative remains the lazy-decode fallback.
sys.path.insert(0,str(HERE.parents[1]/"tools"))
from build_wly2_source_pack import native_hd_effects
hd_cache=Path(os.environ.get("NL_WLY2_HD_SOURCE","retained-wly2"))
hd=native_hd_effects(hd_cache,vfx_source)
hd_receipt={"assets":{k:{x:y for x,y in v.items() if x not in ("png","frames")}|{"frames":len(v["frames"])} for k,v in hd.items()},"bytes":sum(v["bytes"] for v in hd.values()),"frames":sum(len(v["frames"]) for v in hd.values()),"sourceArtifact":15195420383}
(OUT/"R20-native-hd-receipt.json").write_text(json.dumps(hd_receipt,indent=2))
print("R20_HD_PACK "+json.dumps(hd_receipt),flush=True)
original=original.replace(vfx_marker,json.dumps({"crosswalk":vfx_source["crosswalk"],"counts":vfx_source["counts"],"hd":hd},ensure_ascii=False,separators=(",",":")).encode(),1)
print("R19_NATIVE_VFX_SOURCE",json.dumps(vfx_source["counts"]),flush=True)
(OUT/"index.html").write_bytes(original)

# Source-driven registry: the retained build is the actual executable authority.
# Preserve raw source identity and record uncertain/computed bindings as OPEN.
ROOT=HERE.parents[1]
registry=json.loads((HERE/"professional/presentation-registry.json").read_text())
assert len(registry["screens"])==43 and len(registry["ps"])==20
source=original.decode("utf-8")
quality_palette={"mobile":{},"legacy":{}}
for system,level,color in re.findall(r'\[data-e04-quality-system="(mobile|legacy)"\]\[data-e04-quality="(\d+)"\]\{--e04-quality-color:(#[0-9a-fA-F]{6})\}',source):
    quality_palette[system][level]=color
assert set(quality_palette["mobile"])=={str(n) for n in range(1,20)}
assert set(quality_palette["legacy"])=={str(n) for n in range(1,6)}
def source_json(name,wrapper=False):
    marker=re.search(r'\bconst\s+'+name+r'\s*=\s*',source)
    if not marker:return None
    start=source.index("{",marker.end()) if wrapper else marker.end()
    try:return json.JSONDecoder().raw_decode(source,start)[0]
    except (ValueError,TypeError):return None
catalogue=source_json("NL_ITEM_CATALOGUE",True)
assert isinstance(catalogue,dict)
mobile=catalogue["mobileSource"]
quality_table={"mobile":{},"legacy":{}}
for n in range(1,20):
    key=str(n);row=mobile["equipTiers"][key]
    family=4 if n>=16 else 3 if n>=11 else 2 if n>=7 else 1 if n>=3 else 0
    quality_table["mobile"][key]={"name":row["name"],"sourceColor":row["color"],"presentationColor":quality_palette["mobile"][key],"frameFamily":family}
for n,name in enumerate(("Thường","Hiếm","Sử thi","Truyền kỳ","Thần thoại"),1):
    quality_table["legacy"][str(n)]={"name":name,"presentationColor":quality_palette["legacy"][str(n)],"frameFamily":n-1}
def literal_census(text):
    attrs=sorted(set(re.findall(r'data-([\w-]*(?:action|route|tab|screen|component)[\w-]*)',text)))
    return {key:sorted(set(re.findall(r'data-'+re.escape(key)+r'\s*=\s*["\x27]([a-zA-Z0-9_-]{1,60})["\x27]',text))) for key in attrs}
def event_census(text):
    return sorted(set(re.findall(r'CustomEvent\s*\(\s*["\x27]([^"\x27]+)["\x27]',text)))
constants={}
for name in ("NL_GAME_DATA","NL_CITY_CATALOG","NL_ITEM_RULES","NL_PROJECT_TROOPS_V2","NL_TROOP_EVOLUTIONS_V2","NL_CONTENT_C","NL_HS","NL_MOBILE_EVENT_COLLECTIONS","NL_MOBILE_EVENT_REWARD_TABLES"):
    value=source_json(name)
    constants[name]={k:len(v) for k,v in value.items() if isinstance(v,(dict,list))} if isinstance(value,dict) else {"status":"OPEN_NON_JSON_OR_MISSING"}
files={}
for path in sorted({ROOT/x for d in registry["domains"].values() for x in d["sources"]}|{ROOT/m["path"] for m in registry["masters"]}|set((ROOT/"data/ngoalong/modules").rglob("*.js"))|set((ROOT/"tools").glob("nl_*.js"))|set((ROOT/"tools").glob("nl_*.css"))):
    rel=path.relative_to(ROOT).as_posix()
    if not path.is_file():files[rel]={"status":"OPEN_MISSING_SOURCE"};continue
    # Large historical index is not the executed build; hash it, do not parse it again.
    raw=path.read_bytes();entry={"bytes":len(raw),"sha256":sha(raw)}
    if path.suffix==".js":
        txt=raw.decode("utf-8",errors="replace")
        entry["literalAttributes"]=literal_census(txt);entry["literalEvents"]=event_census(txt)
    files[rel]=entry
asset_manifests={}
for path in sorted(set((ROOT/"assets").rglob("*manifest.json"))|set((ROOT/"assets").rglob("*registry.json"))):
    raw=path.read_bytes()
    asset_manifests[path.relative_to(ROOT).as_posix()]={"bytes":len(raw),"sha256":sha(raw)}
source_census={"status":"SOURCE_CENSUS_OPEN_DYNAMIC_REACHABILITY_AND_BEAUTY","sourceSha256":sha(original),"sourceArtifact":17819198141,"retainedSourceSha256":retained_source_sha,"gameplayEdits":gameplay_edits,"sourceScripts":[{"attributes":m.group(1),"bytes":len(m.group(2).encode()),"sha256":sha(m.group(2).encode())} for m in re.finditer(r'<script\b([^>]*)>(.*?)</script\s*>',source,re.S|re.I)],"sourceLiteralAttributes":literal_census(source),"sourceLiteralEvents":event_census(source),"catalogueCounts":{"legacyEquipmentRows":len(catalogue["equipment"]),"legacyItemRows":len(catalogue["items"]),"mobileRuntimeEquipmentSourceRows":len(mobile["runtimeEquipment"]),"mobileAllEquipmentSourceRows":len(mobile["equipment"]),"mobileRuntimeCounts":mobile["runtimeCounts"],"embeddedAssets":len(receipt["assets"])},"constants":constants,"qualityTable":quality_table,"sourceFiles":files,"assetManifests":asset_manifests,"screenContractCount":len(registry["screens"]),"variantRows":len(registry["extensions"]),"limitations":registry["gaps"]}
(OUT/"presentation-source-census.json").write_text(json.dumps(source_census,ensure_ascii=False,indent=2))
print("PRESENTATION_SOURCE_CENSUS",json.dumps({"files":len(files),"assetManifests":len(asset_manifests),"mobileQuality":len(quality_table["mobile"]),"legacyQuality":len(quality_table["legacy"]),"contracts":len(registry["screens"]),"variantRows":len(registry["extensions"])}),flush=True)
# RC identities are discovered from the exact executable, not guessed from the
# screen count. Unknown identities remain explicitly unclassified.
rc_ids=sorted(set(re.findall(r'dataset\.rcComponent\s*=\s*["\x27]([a-z0-9-]+)["\x27]',source)+re.findall(r'data-rc-component\s*=\s*["\x27]([a-z0-9-]+)["\x27]',source)))
component_owners={row["id"]:row["owner"] for row in registry["componentOwnership"]}
source_census["componentClassification"]={key:component_owners.get(key,"OPEN_UNKNOWN_COMPONENT") for key in rc_ids}
source_census["actionClassification"]={key:{"owner":registry["actionAttributeOwners"].get(key,"OPEN_UNKNOWN_ACTION_OWNER"),"literalValues":values,"status":"OPEN_DYNAMIC_VALUES_OR_REACHABILITY" if not values else "SOURCE_LITERAL_REACHABILITY_OPEN"} for key,values in source_census["sourceLiteralAttributes"].items() if "action" in key}
(OUT/"presentation-source-census.json").write_text(json.dumps(source_census,ensure_ascii=False,indent=2))
print("PRESENTATION_COMPONENT_CLASSIFICATION",json.dumps({"identities":len(rc_ids),"classified":sum(k in component_owners for k in rc_ids),"unknown":[k for k in rc_ids if k not in component_owners],"actionAttributes":len(source_census["actionClassification"])}),flush=True)

head,sep,body=original.partition(b"</head>");assert sep
edits=[];metrics=[]
def edit_style(m):
    old=m.group(0);opening=m.group(1);text=m.group(2)
    if b'nl-boot-style' in opening:return old
    css,counts=rewrite_css(text.decode("utf-8"))
    new=opening+css.encode()+b"</style>"
    if old!=new:edits.append((old,new));metrics.append({"style":opening.decode(),"originalSha":sha(old),"newSha":sha(new),**counts})
    return new
# Only static HEAD styles, not style-shaped strings in JS.
head=re.sub(rb'(<style\b[^>]*>)(.*?)</style>',edit_style,head,flags=re.S)
# Use the existing Studio token definition, not a second palette.
studio=HERE.parents[1]/"tools/ui-studio/hybrid-native"
token_source=(studio/"ui-system.css").read_text()
match=re.search(r'#professional-lab\s*\{([^}]+)\}',token_source)
assert match and "--ui-number:" in match.group(1)
font_rows=json.loads((studio/"font-audition/receipt.json").read_text())["fonts"]
font_css=[]
selected_fonts=[]
for family in ("NotoDisplay","Cormorant"):
    row=next((r for r in font_rows if r["family"]==family and r["status"]=="COVERAGE_PASS"),None)
    if row is None:
        if family=="NotoDisplay":raise ValueError("Missing verified display font")
        continue
    data=(studio/"font-audition"/(family+".woff2")).read_bytes()
    assert sha(data)==row["woff2Sha256"]
    notice=(studio/"font-audition"/(family+"-OFL.txt")).read_bytes()
    assert sha(notice)==row["licenseSha256"] and b"*/" not in notice
    font_css.append("/* "+notice.decode("utf-8")+" */")
    font_css.append('@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base64.b64encode(data).decode()+') format("woff2");font-weight:600;font-display:swap}')
    selected_fonts.append(row)
# Restore exact premium frame masters and the original R4 canvas algorithm
# from the retained nested Studio source, never its mock DATA/Save or controls.
r4=(studio/"r4-source.html").read_text()
a=r4.index("const AS=")+len("const AS=")
b=r4.index("const DATA",a)
raw=r4[a:b].strip()
assert raw.endswith(";")
frames=json.loads(json.loads('"'+raw[:-1]+'"'))["premiumFrames"]
assert len(frames)==5 and all(f.startswith("data:image/webp;base64,") for f in frames)
r4_frame_hashes=[sha(base64.b64decode(f.split(",",1)[1],validate=True)) for f in frames]
a=r4.index("function pathPoint(u)")
b=r4.index("let lastDraw",a)
r4_fx=json.loads('"'+r4[a:b].replace("\r","\\r").replace("\n","\\n")+'"')
assert "function fx(el,t,idx)" in r4_fx and "active.dragon" in r4_fx
# Five immutable Studio masters -> 24 real native quality derivatives.
# Preserve geometry, luminance detail, and every alpha pixel; no artwork tint,
# no modified master, and no CSS blend dependent on the parent stacking context.
masters=[Image.open(io.BytesIO(base64.b64decode(f.split(",",1)[1]))).convert("RGBA") for f in frames]
variant_tokens=[];variant_receipts=[];variant_cache={}
for system,rows in quality_table.items():
    for key,entry in rows.items():
        family=entry["frameFamily"];master=masters[family];col=tuple(bytes.fromhex(entry["presentationColor"][1:]))
        shade=ImageOps.colorize(ImageOps.grayscale(master),black=tuple(round(c*.13) for c in col),mid=col,white=tuple(round(c*.18+255*.82) for c in col),blackpoint=0,midpoint=165,whitepoint=255)
        alpha=master.getchannel("A");shade.putalpha(alpha)
        buf=io.BytesIO();shade.save(buf,format="WEBP",lossless=True,method=3,exact=True)
        data=buf.getvalue();check=Image.open(io.BytesIO(data)).convert("RGBA")
        assert check.size==master.size and check.getchannel("A").tobytes()==alpha.tobytes(),(system,key)
        token="--nl-r4-frame-"+system+"-"+key
        entry["frameToken"]=token
        identity=(family,entry["presentationColor"])
        digest=sha(data)
        if identity in variant_cache:
            canonical,expected=variant_cache[identity]
            assert digest==expected,(system,key,"same master and palette must be identical")
            variant_tokens.append(token+":var("+canonical+");")
        else:
            variant_cache[identity]=(token,digest)
            variant_tokens.append(token+":url('data:image/webp;base64,"+base64.b64encode(data).decode()+"');")
        variant_receipts.append({"system":system,"quality":key,"name":entry["name"],"color":entry["presentationColor"],"family":family,"masterSha256":r4_frame_hashes[family],"derivativeSha256":sha(data),"alphaSha256":sha(alpha.tobytes()),"dimensions":list(check.size),"bytes":len(data)})
assert len(variant_receipts)==24
assert len({r["derivativeSha256"] for r in variant_receipts})==len(variant_cache)==23
# Native mobile/legacy Common share the exact original master and palette.
# Two identity bindings intentionally refer to one physical image.
(OUT/"r4-quality-variants.json").write_text(json.dumps({"status":"SOURCE_DERIVATIVES_ALPHA_VERIFIED_VISUAL_OPEN","variants":variant_receipts},ensure_ascii=False,indent=2))
r4_tokens=":root{"+"".join(variant_tokens)+"}\n"
print("R4_QUALITY_VARIANTS",json.dumps({"variants":len(variant_receipts),"uniqueFrames":len(variant_cache),"bytes":sum(next(r["bytes"] for r in variant_receipts if r["derivativeSha256"]==digest) for _,digest in variant_cache.values()),"alphaParity":True}),flush=True)
css=("\n".join(font_css)+":root{"+match.group(1)+"}\n"+r4_tokens).encode()+(HERE/"professional/system.css").read_bytes()
print("R4_RESTORATION_SOURCE",json.dumps({"frameSha256":r4_frame_hashes,"canvasSourceSha256":sha(r4_fx.encode()),"fontCandidates":[f["family"] for f in selected_fonts]}),flush=True)
style=b'<style id="nl-professional-style">'+css+b'</style>'
# R1 diagnosis: the main module also injects an extensive native stylesheet.
# Compile that exact JSON string, not the enclosing gameplay module. The
# dynamic city-art template has two geometry declarations for this root.
# Keep every unowned rule and prove the original complete HTML by inversion.
def compile_literal(blob, style_id):
    marker=("style.id='"+style_id+"';style.textContent=").encode()
    assert blob.count(marker)==1,style_id
    at=blob.index(marker)+len(marker)
    assert blob[at:at+1]==b'"',style_id
    value,length=json.JSONDecoder().raw_decode(blob[at:].decode("utf-8"))
    old=blob[at:at+len(blob[at:].decode("utf-8")[:length].encode("utf-8"))]
    rebuilt,counts=rewrite_css(value)
    new=json.dumps(rebuilt,ensure_ascii=True).encode("ascii")
    edits.append((old,new))
    metrics.append({"style":style_id,"origin":"native dynamic literal","originalSha":sha(old),"newSha":sha(new),**counts})
    return blob[:at]+new+blob[at+len(old):]
result=head+style+sep+body
result=compile_literal(result,"nlh-system-style")
result=compile_literal(result,"nl-player-guide-style")
for old,new in (
    (b'#app #view .nl-city-map-root{grid-template-columns:minmax(0,1fr)!important}',
     b'#app #view .nl-city-map-root:not(:where([data-nl-v3-own~="geometry"])){grid-template-columns:minmax(0,1fr)!important}'),
    (b'#app #view>.grid-2:has(.city-visual){grid-template-columns:minmax(0,1fr)!important;align-items:start}',
     b'#app #view>.grid-2:has(.city-visual):not(:where([data-nl-v3-own~="geometry"])){grid-template-columns:minmax(0,1fr)!important;align-items:start}'),
):
    assert result.count(old)==1,old
    result=result.replace(old,new,1);edits.append((old,new))
metrics.append({"style":"native city-art template","geometry":2,"origin":"exact scoped selectors"})
# Hook into native composition, not a new UI observer. Patch only the
# existing presentation module and no gameplay script.
start=result.index(b'<script id="nl-royal-presentation-v3-script"')
end=result.index(b'</script>',start)
module=result[start:end]
anchor=b' function measuredGuide(){'
assert module.count(anchor)==1
mount_source=(HERE/"professional/mount.js").read_bytes()
assert mount_source.count(b"/*__R4_EXACT_CANVAS__*/")==1
mount_source=mount_source.replace(b"/*__R4_EXACT_CANVAS__*/",r4_fx.encode(),1)
assert mount_source.count(b"/*__R4_QUALITY_TABLE__*/")==1
mount_source=mount_source.replace(b"/*__R4_QUALITY_TABLE__*/",json.dumps(quality_table,ensure_ascii=False,separators=(",",":")).encode(),1)
assert mount_source.count(b"/*__GOLDEN_COMPONENT_OWNERS__*/")==1
mount_source=mount_source.replace(b"/*__GOLDEN_COMPONENT_OWNERS__*/",json.dumps(component_owners,separators=(",",":")).encode(),1)
new_module=module.replace(anchor,mount_source+b'\n'+anchor,1)
anchor2=b'battleLayout();measuredGuide();cleanPlayerCopy();'
assert new_module.count(anchor2)==1
new_module=new_module.replace(anchor2,anchor2+b'nlPremiumSkin.mount();',1)
# Also paint real battle shell when its existing render callback runs.
# mount is already initialized by the time scheduled callbacks execute.
battle_anchor=b"root.querySelectorAll('.nl-battle-hero-tile').forEach(b=>b.dataset.rcComponent='battle-commander');"
assert new_module.count(battle_anchor)==1
new_module=new_module.replace(battle_anchor,battle_anchor+b"nlPremiumSkin.paintBattle(root);",1)
result=result[:start]+new_module+result[end:]
# R7: repair the native hero overview's display-only enhancement offset.
# Inventory labels use lv-1. Exact guarded replacement, reversible with the
# existing edits ledger; no item state, costs, bonus or transaction changes.
old=b"level=item?Math.max(1,Number(item.lv)||1):0;return {slot,label,item,base,art,name,level};"
new=b"level=item?Math.max(0,(Number(item.lv)||1)-1):0;return {slot,label,item,base,art,name,level};"
assert result.count(old)==1,"native hero enhancement label anchor"
result=result.replace(old,new,1);edits.append((old,new))
# SYS10 native restoration: extend the existing D08 item and contextual
# formation tooltip providers. Exact, reversible presentation-only patches.
native_tooltip_patches = [
  [
    "let d08Tip=null,d08Anchor=null;\nconst d08Selector='#view .d09-tile,#view .nli-list>.nli-gear,#view .nli-items-list>.nli-items-card,#view .nlh-gear-art-slot[data-d01-uid]:not([data-d01-uid=\"\"]),#view .nli-slot[data-d01-uid]:not([data-d01-uid=\"\"])';",
    "let d08Tip=null,d08Anchor=null,d08Title=null,d08Point=null,d08Blocked=false,d08BlockedPoint=null;\nconst d08Selector='#view .d09-tile,#view .nli-list>.nli-gear,#view .nli-items-list>.nli-items-card,#view .nlh-gear-art-slot[data-d01-uid]:not([data-d01-uid=\"\"]),#view .nli-slot[data-d01-uid]:not([data-d01-uid=\"\"]),#view [data-nl-imperial-layout=\"1\"] .nlh-hero-gear-slot[data-gear-slot]';"
  ],
  [
    " if(d08Anchor?.getAttribute('aria-describedby')==='d08-item-tooltip')d08Anchor.removeAttribute('aria-describedby');\n d08Tip?.remove();d08Tip=null;d08Anchor=null;",
    " if(d08Anchor){\n  const ids=(d08Anchor.getAttribute('aria-describedby')||'').split(/\\s+/).filter(x=>x&&x!=='d08-item-tooltip');\n  if(ids.length)d08Anchor.setAttribute('aria-describedby',ids.join(' '));else d08Anchor.removeAttribute('aria-describedby');\n  if(d08Title!==null&&!d08Anchor.hasAttribute('title'))d08Anchor.setAttribute('title',d08Title);\n }\n d08Tip?.remove();d08Tip=null;d08Anchor=null;d08Title=null;"
  ],
  [
    " const uid=card.dataset.uid||card.dataset.d01Uid;\n const item=uid&&game.items?.find(x=>String(x.uid)===String(uid));",
    " const owner=card.closest('.nlh-root[data-hero-id]')?.dataset.heroId||nlItemHeroId();\n const equipped=game.gear?.[owner]||{},slot=card.dataset.gearSlot;\n const uid=card.dataset.uid||card.dataset.d01Uid||(slot==='banner'?(equipped.artifact??equipped.banner):equipped[slot]);\n const item=uid!=null&&game.items?.find(x=>String(x.uid)===String(uid));"
  ],
  [
    "const heroId=nlItemHeroId(),stats=api.d09ItemStats(nlItemApi,game,heroId,row,item);",
    "const heroId=owner,stats=api.d09ItemStats(nlItemApi,game,heroId,row,item);"
  ],
  [
    "add(card.matches('.d09-tile')?'Bấm icon để chọn · So sánh và rèn luyện ngay tại kho':card.matches('.nlh-gear-art-slot,.nli-slot')?'Bấm ô để lọc trang bị cùng loại':'Chi tiết và thao tác trong cửa sổ vật phẩm','d08-tip-source');\n document.body.append(tooltip);d08Tip=tooltip;d08Anchor=card;card.setAttribute('aria-describedby',tooltip.id);d08Position();",
    "add(card.matches('.d09-tile')?'Bấm icon để chọn · So sánh và rèn luyện ngay tại kho':card.matches('.nlh-hero-gear-slot')?'Bấm để mở trang bị của võ tướng':card.matches('.nlh-gear-art-slot,.nli-slot')?'Bấm ô để lọc trang bị cùng loại':'Chi tiết và thao tác trong cửa sổ vật phẩm','d08-tip-source');\n document.body.append(tooltip);d08Tip=tooltip;d08Anchor=card;d08Title=card.getAttribute('title');card.removeAttribute('title');\n const ids=new Set((card.getAttribute('aria-describedby')||'').split(/\\s+/).filter(Boolean));ids.add(tooltip.id);card.setAttribute('aria-describedby',[...ids].join(' '));d08Position();"
  ],
  [
    "document.addEventListener('pointerover',e=>{const card=e.target.closest?.(d08Selector);if(card)d08Show(card);},true);\ndocument.addEventListener('pointerout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);\ndocument.addEventListener('focusin',e=>{const card=e.target.closest?.(d08Selector);if(card)d08Show(card);else d08Close();},true);\ndocument.addEventListener('focusout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);\ndocument.addEventListener('click',d08Close,true);\ndocument.addEventListener('keydown',e=>{if(e.key==='Escape')d08Close();},true);\nwindow.addEventListener('resize',d08Close);document.addEventListener('scroll',d08Close,true);\n\n",
    "// Same physical-pointer re-arm policy as the proven NLUI SYS10 controller.\nfunction d08Block(){d08Blocked=true;d08BlockedPoint=d08Point&&{...d08Point};d08Close();}\nfunction d08Hover(e){\n if(e.pointerType&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;\n d08Point={x:e.clientX,y:e.clientY};\n if(d08Blocked){\n  if(!d08BlockedPoint){d08BlockedPoint={...d08Point};return;}\n  if(e.type!=='pointermove'||Math.abs(d08Point.x-d08BlockedPoint.x)+Math.abs(d08Point.y-d08BlockedPoint.y)<2)return;\n  d08Blocked=false;\n }\n const card=e.target.closest?.(d08Selector);if(card)d08Show(card);else if(d08Anchor)d08Close();\n}\ndocument.addEventListener('pointerover',d08Hover,true);\ndocument.addEventListener('pointermove',d08Hover,true);\ndocument.addEventListener('pointerout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);\ndocument.addEventListener('focusin',e=>{const card=e.target.closest?.(d08Selector);if(card&&(!d08Blocked||card.matches(':focus-visible')))d08Show(card);else d08Close();},true);\ndocument.addEventListener('focusout',e=>{if(d08Anchor&&d08Anchor.contains(e.target)&&!d08Anchor.contains(e.relatedTarget))d08Close();},true);\ndocument.addEventListener('pointerdown',e=>{d08Point={x:e.clientX,y:e.clientY};d08Block();},true);\ndocument.addEventListener('click',d08Block,true);\ndocument.addEventListener('keydown',e=>{if(e.key==='Escape')d08Block();else if(e.key==='Tab')d08Blocked=false;},true);\nwindow.addEventListener('resize',d08Block);document.addEventListener('scroll',d08Block,true);\ndocument.addEventListener('nl:screen-page-changed',d08Block);\n\n"
  ],
  [
    " let target=null,tip=null,timer=0,oldTitle=null,mutedUntil=0;\n function anchor(el){if(!desktop.matches)return null;const a=el?.closest?.(selector);return a&&(a.closest(rootSelector)||a.closest(dialogSelector))?a:null;}",
    " let target=null,tip=null,timer=0,oldTitle=null,mutedUntil=0,tipPoint=null,tipBlocked=false,tipBlockedPoint=null;\n const nativeSelector='[data-nl-imperial-layout=\"1\"] .nlh-hero-stat,[data-nl-imperial-layout=\"1\"] .rc-b05-entry,#app[data-nl-v3-role=\"shell\"]>.topbar .res,#view [data-nl-v3-role=\"city\"] .city-visual [data-e04-hotspot]';\n function anchor(el){if(!desktop.matches)return null;const n=el?.closest?.(nativeSelector);if(n&&!n.closest('.nl-pane-hidden')&&!document.querySelector('dialog[open]')&&n.getClientRects().length)return n;const a=el?.closest?.(selector);return a&&(a.closest(rootSelector)||a.closest(dialogSelector))?a:null;}"
  ],
  [
    " function payload(a,title){\n  if(a.matches('[data-war-icon-label]'))",
    " function payload(a,title){\n  if(a.matches('.nlh-hero-stat')){\n   return {heading:txt(a,'small'),meta:a.closest('.nlh-root')?.dataset.heroName||'',rows:[['Giá trị hiện tại',txt(a,'b')]]};\n  }\n  if(a.matches('.rc-b05-entry')){\n   const id=a.closest('.nlh-root')?.dataset.heroId;if(!id||!game.hero?.[id])return null;\n   const s=nlhUXSkillReadout(id),description=s.sourceDescription||'';\n   return {heading:s.name,meta:s.quality||'Chiến pháp hiện tại',rows:s.mechanics?[['Hiệu lực',s.mechanics]]:[],note:description&&description.length<=320?description+' · Mở Chi tiết để xem toàn bộ.':(s.note||'')+' Mở Chi tiết để xem mô tả nguồn và hiệu ứng.'};\n  }\n  if(a.matches('.topbar .res')){\n   const heading=txt(a,':scope>span')||a.getAttribute('aria-label')||title||'Tài nguyên',value=txt(a,'b');\n   return {heading,rows:value?[['Hiện có',value]]:[],note:title&&title!==heading?title:''};\n  }\n  if(a.matches('[data-e04-hotspot]')){\n   return {heading:txt(a,'b')||a.getAttribute('aria-label')||title||'Công trình',meta:txt(a,'small'),note:'Bấm để mở quản lý công trình native.'};\n  }\n  if(a.matches('[data-war-icon-label]'))"
  ],
  [
    " document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')enter(anchor(e.target),180);});\n document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});\n document.addEventListener('focusin',e=>enter(anchor(e.target),100));\n document.addEventListener('focusout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});\n window.addEventListener('pointerdown',()=>{if(target){mutedUntil=performance.now()+350;hide();}},true);\n window.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);\n window.addEventListener('resize',hide);\n document.addEventListener('scroll',()=>{if(target)hide();},true);\n document.addEventListener('nl:screen-page-changed',()=>{if(target)hide();});",
    " function blockTip(){tipBlocked=true;tipBlockedPoint=tipPoint&&{...tipPoint};hide();}\n function hoverTip(e){\n  if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;\n  tipPoint={x:e.clientX,y:e.clientY};\n  if(tipBlocked){if(!tipBlockedPoint){tipBlockedPoint={...tipPoint};return;}if(e.type!=='pointermove'||Math.abs(tipPoint.x-tipBlockedPoint.x)+Math.abs(tipPoint.y-tipBlockedPoint.y)<2)return;tipBlocked=false;}\n  const a=anchor(e.target);if(a)enter(a,180);else if(target)hide();\n }\n document.addEventListener('pointerover',hoverTip);\n document.addEventListener('pointermove',hoverTip);\n document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});\n document.addEventListener('focusin',e=>{const a=anchor(e.target);if(a&&(!tipBlocked||a.matches(':focus-visible')||e.target.matches(':focus-visible')))enter(a,100);else if(target)hide();});\n document.addEventListener('focusout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide();});\n window.addEventListener('pointerdown',e=>{tipPoint={x:e.clientX,y:e.clientY};if(target)mutedUntil=performance.now()+350;blockTip();},true);\n window.addEventListener('keydown',e=>{if(e.key==='Escape')blockTip();else if(e.key==='Tab')tipBlocked=false;},true);\n window.addEventListener('resize',blockTip);\n document.addEventListener('scroll',()=>{if(target)blockTip();},true);\n document.addEventListener('nl:screen-page-changed',blockTip);"
  ],
  [
    "const hit=anchor(e.target),a=hit?.closest('[data-slot],[data-choose-hero],[data-bux-arrange]')||hit;if(target)hide();if(!a)return;mutedUntil=performance.now()+350;",
    "const hit=anchor(e.target),a=hit?.closest('[data-slot],[data-choose-hero],[data-bux-arrange]')||hit;blockTip();if(!a||!(a.closest(rootSelector)||a.closest(dialogSelector)))return;mutedUntil=performance.now()+350;"
  ]
]
for before,after in native_tooltip_patches:
    old=before.encode("utf-8");new=after.encode("utf-8")
    assert result.count(old)==1,"native tooltip source anchor "+before[:120]
    result=result.replace(old,new,1);edits.append((old,new))
# Native SYS09/11/12/13: existing modal focus, D09 selection feedback,
# and native audio owner only. Reversible, no new controller or transactions.
for before,after in [
  [
    "    ev.preventDefault();ev.stopPropagation();nlItemSelected.d09Key=tile.dataset.d09Select;\n    nlItemSelected.previewUid=tile.dataset.uid||null;d08Close();nlItemRefreshEquipmentPanel();return;",
    "    ev.preventDefault();ev.stopPropagation();const previous=nlItemSelected.d09Key;\n    nlItemSelected.d09Key=tile.dataset.d09Select;\n    nlItemSelected.previewUid=tile.dataset.uid||null;d08Close();nlItemRefreshEquipmentPanel();\n    // Presentation feedback follows the actual selection owner, not a fake grant.\n    const selected=[...document.querySelectorAll('#view .d09-tile[data-d09-selected=\"1\"]')].find(n=>n.dataset.d09Select===nlItemSelected.d09Key&&n.getClientRects().length);\n    if(selected&&previous!==nlItemSelected.d09Key){\n      selected.dataset.nlSelectionFeedback='committed-selection';\n      document.dispatchEvent(new CustomEvent('nl:ui-item-selection',{detail:{key:nlItemSelected.d09Key}}));\n      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)selected.animate([{boxShadow:'inset 0 0 0 2px #ffe3a8,0 0 14px #d9ae6c99'},{boxShadow:'inset 0 0 0 1px #d1a66c,0 0 0 #d9ae6c00'}],{duration:320,easing:'ease-out'});\n    }\n    return;"
  ],
  [
    "let sourceMusic=null,sourceMusicId='',sourcePlays=0;",
    "let sourceMusic=null,sourceMusicId='',sourcePlays=0,uiSelectionCues=0;"
  ],
  [
    "document.addEventListener('click',ev=>{\n const audioAction=ev.target.closest?.('[data-nlaudio-action]');",
    "// D09 emits only after its real selection is resolved.\ndocument.addEventListener('nl:ui-item-selection',()=>{if(play('click'))uiSelectionCues++;});\ndocument.addEventListener('nl:ui-forge-settled',ev=>{if(['reinforce','refine','mobile-promote','mobile-refine'].includes(ev.detail?.action))play('upgrade');});\ndocument.addEventListener('click',ev=>{\n const audioAction=ev.target.closest?.('[data-nlaudio-action]');"
  ],
  [
    " if(!target)return;\n const tag=String([target.dataset?.action,target.dataset?.nliAction,target.dataset?.nlaAction,target.textContent].join(' ')).toLowerCase();",
    " if(!target||target.disabled||target.getAttribute('aria-disabled')==='true'||target.matches('.d09-tile[data-d09-select]'))return;\n const tag=String([target.dataset?.action,target.dataset?.nliAction,target.dataset?.nlaAction,target.textContent].join(' ')).toLowerCase();"
  ],
  [
    "sourcePlays:()=>sourcePlays});",
    "sourcePlays:()=>sourcePlays,uiSelectionCues:()=>uiSelectionCues});"
  ],
  [
    " d.addEventListener('close',()=>{d.remove();document.querySelector('[data-nlh-action=\"skillDetail\"]')?.focus({preventScroll:true});},{once:true});\n document.getElementById('app').append(d);d.showModal();",
    " const opener=document.activeElement;\n d.addEventListener('close',()=>{d.remove();if(opener?.isConnected)opener.focus({preventScroll:true});else [...document.querySelectorAll('[data-nlh-action=\"skillDetail\"]')].find(e=>e.getClientRects().length)?.focus({preventScroll:true});},{once:true});\n document.getElementById('app').append(d);d.showModal();\n d.querySelector('.rc-b05-close')?.focus({preventScroll:true});"
  ],
  [
    "  const gearSlots=slots.map(({slot,label,item,base,art,name,level})=>'<button type=\"button\" class=\"nlh-hero-gear-slot\" data-gear-slot=\"'+hsEsc(slot)+'\" data-nlh-action=\"system\" data-nlh-target=\"equipment\" aria-label=\"'+hsEsc(label+': '+name)+'\" title=\"'+hsEsc(label+': '+name+(item?' · Cường hóa '+level+' · '+(base.rarity||''):'') )+'\">'+(art?.src?'<img src=\"'+art.src+'\" alt=\"'+hsEsc(name)+'\" data-art-item-id=\"'+hsEsc(item.base)+'\" data-art-binding=\"'+hsEsc(art.binding)+'\">':'<span class=\"nlh-hero-gear-mark\" aria-hidden=\"true\">'+nlhGlyph('equipment')+'</span>')+'<small>'+hsEsc(label)+'</small><b>'+hsEsc(name)+'</b><em>'+hsEsc(item?('+'+level+' · '+(base.rarity||'Trang bị')):'Chưa mặc')+'</em></button>').join('');",
    "  const gearSlots=slots.map(({slot,label,item,base,art,name,level})=>'<button type=\"button\" class=\"nlh-hero-gear-slot\" data-gear-slot=\"'+hsEsc(slot)+'\" data-nlh-action=\"system\" data-nlh-target=\"equipment\" aria-label=\"'+hsEsc(label+': '+name+(item?' · Cường hóa +'+level+' · '+(base.rarity||''):'') )+'\" title=\"'+hsEsc(label+': '+name+(item?' · Cường hóa '+level+' · '+(base.rarity||''):'') )+'\"'+(item?window.__NL_D08_GEAR_ATTRS__?.(item)||'':'')+'>'+(art?.src?'<img src=\"'+art.src+'\" alt=\"'+hsEsc(name)+'\" data-art-item-id=\"'+hsEsc(item.base)+'\" data-art-binding=\"'+hsEsc(art.binding)+'\">':'<span class=\"nlh-hero-gear-mark\" aria-hidden=\"true\">'+nlhGlyph('equipment')+'</span>')+'<small>'+hsEsc(label)+'</small><b>'+hsEsc(name)+'</b><em>'+hsEsc(item?('+'+level):'Chưa mặc')+(item?'<span class=\"nl-imperial-rarity-text\">'+hsEsc(' · '+(base.rarity||'Trang bị'))+'</span>':'')+'</em></button>').join('');"
  ]
]:
    old=before.encode("utf-8");new=after.encode("utf-8")
    assert result.count(old)==1,"native presentation source anchor "+before[:120]
    result=result.replace(old,new,1);edits.append((old,new))

# Carry the exact settled native action through the existing visual receipt.
before=b"e04ItemMotion={key:'uid:'+uid,title,detail,level:after.lv,route,inline:!openedDetail,until:performance.now()+3000};"
after=b"e04ItemMotion={key:'uid:'+uid,title,detail,action,level:after.lv,route,inline:!openedDetail,until:performance.now()+3000};"
assert result.count(before)==1
result=result.replace(before,after,1);edits.append((before,after))
# Hook the same appearance component into the existing native window and
# read-only tooltip lifecycle. No extra action handlers or transactions.
for before,after in [
    (" dialog.showModal();\n}\ndocument.addEventListener('click',ev=>{\n const button=ev.target.closest?.('[data-e04-item-open]')",
     " dialog.showModal();\n window.__NL_R4_ATTACH__?.(dialog);\n}\ndocument.addEventListener('click',ev=>{\n const button=ev.target.closest?.('[data-e04-item-open]')"),
    ("  dialog.dataset.e04ItemSettled='1';",
     "  dialog.dataset.e04ItemSettled='1';dialog.dataset.nlR4Receipt=String(e04ItemMotion.until);dialog.dataset.nlR4Action=e04ItemMotion.action||'';"),
    (" tooltip.style.setProperty('--d08-accent',color);tooltip.dataset.d09Tier=card.dataset.d09Tier||'0';",
     " tooltip.style.setProperty('--d08-accent',color);tooltip.dataset.d09Tier=card.dataset.d09Tier||'0';\n if(isGear){const attrs=window.NLItemEquipmentUI.effectAttrs(row,item,NL_ITEM_CATALOGUE.rules?.reinforcement?.maxLevel);for(const m of attrs.matchAll(/data-([a-z0-9-]+)=\"([^\"]*)\"/g))tooltip.setAttribute('data-'+m[1],m[2]);}"),
    ("ids.add(tooltip.id);card.setAttribute('aria-describedby',[...ids].join(' '));d08Position();",
     "ids.add(tooltip.id);card.setAttribute('aria-describedby',[...ids].join(' '));d08Position();window.__NL_R4_ATTACH__?.(tooltip);"),
    ("const special=refinements.length?'<section><h4>Phụ ma đã có</h4>'+refinements.map(x=>'<div><span>'+escape(x.name)+'</span><b>'+escape(x.value)+'</b></div>').join('')+'</section>':'';",
     "const special=refinements.length?'<details class=\"d09-advanced-detail\"><summary>Phụ ma · '+refinements.length+'</summary>'+refinements.map(x=>'<div><span>'+escape(x.name)+'</span><b>'+escape(x.value)+'</b></div>').join('')+'</details>':'';")
]:
    old=before.encode();new=after.encode()
    assert result.count(old)==1,"native presentation binding anchor "+before[:100]
    result=result.replace(old,new,1);edits.append((old,new))


# Native forge receipt: a render can create the replacement dialog before
# e04EquipmentSettled has populated motion. Reuse its existing presentation
# path for both opening and already-open dialogs. No additional transaction.
for before,after in [
    ("e04ItemMotion={key:'uid:'+uid,title,detail,action,level:after.lv,route,inline:!openedDetail,until:performance.now()+3000};",
     "e04ItemMotion={key:'uid:'+uid,title,detail,action,level:after.lv,route,inline:!openedDetail,receiptId:String(performance.now()),until:performance.now()+(openedDetail?15000:3000),presented:false};"),
    (" if(dialog?.open)return;\n const key=e04ItemWindow.key;",
     " if(dialog?.open){e04PresentNativeReceipt(dialog,e04ItemWindow.key);return;}\n const key=e04ItemWindow.key;"),
    (" if(e04ItemMotion?.key===key&&performance.now()<e04ItemMotion.until){\n  dialog.dataset.e04ItemSettled='1';dialog.dataset.nlR4Receipt=String(e04ItemMotion.until);dialog.dataset.nlR4Action=e04ItemMotion.action||'';\n  if(key!=='comparison'){const sparks=document.createElement('div');sparks.className='e04-forge-sparks';sparks.setAttribute('aria-hidden','true');const n=12+3*Number(dialog.dataset.e04EnhanceBand||0);for(let i=0;i<n;i++){const p=document.createElement('i');p.style.setProperty('--a',i*360/n+'deg');p.style.setProperty('--d',i%3*65+'ms');sparks.append(p);}visual.append(sparks);}\n  const banner=document.createElement('div');banner.className='e04-item-settled';banner.setAttribute('role','status');banner.textContent=e04ItemMotion.title+' · '+e04ItemMotion.detail;head.after(banner);\n }",
     " e04PresentNativeReceipt(dialog,key);"),
    ("function e04ItemSync(){",
     """function e04PresentNativeReceipt(dialog,key){
 const m=e04ItemMotion,now=performance.now();
 if(!m||m.inline||m.key!==key||now>=m.until)return;
 if(dialog.dataset.nlR4Receipt===m.receiptId)return;
 // Only decorate a real refreshed card with the committed resulting level.
 const card=dialog.querySelector('.nli-gear[data-uid]');
 if(!card||'uid:'+card.dataset.uid!==key||Number(card.dataset.e04Level)!==Number(m.level))return;
 const head=dialog.querySelector('.e04-item-dialog-head'),visual=dialog.querySelector('.e04-item-visual');
 if(!head||!visual)return;
 dialog.dataset.e04ItemSettled='1';dialog.dataset.nlR4Receipt=m.receiptId;dialog.dataset.nlR4Action=m.action||'';
 dialog.querySelector('.e04-item-settled')?.remove();visual.querySelector('.e04-forge-sparks')?.remove();
 const firstPresentation=!m.presented;
 if(firstPresentation){
   m.presented=true;m.until=now+3000;
   const sparks=document.createElement('div');sparks.className='e04-forge-sparks';sparks.setAttribute('aria-hidden','true');
   const n=12+3*Number(dialog.dataset.e04EnhanceBand||0);for(let i=0;i<n;i++){const p=document.createElement('i');p.style.setProperty('--a',i*360/n+'deg');p.style.setProperty('--d',i%3*65+'ms');sparks.append(p);}visual.append(sparks);
 }
 const banner=document.createElement('div');banner.className='e04-item-settled';banner.setAttribute('role','status');banner.textContent=m.title+' · '+m.detail;head.after(banner);
 if(dialog.open)window.__NL_R4_ATTACH__?.(dialog);
 // Publish after the native banner is present, outside the synchronous
 // transaction/render stack. Recheck visibility and receipt identity.
 if(firstPresentation)requestAnimationFrame(()=>setTimeout(()=>{
  if(dialog.isConnected&&dialog.open&&dialog.dataset.nlR4Receipt===m.receiptId)
   document.dispatchEvent(new CustomEvent('nl:ui-forge-settled',{detail:{key,action:m.action,receiptId:m.receiptId}}));
 },0));
}
function e04ItemSync(){""")
]:
    old=before.encode();new=after.encode()
    assert result.count(old)==1,"native forge receipt owner anchor "+before[:100]
    result=result.replace(old,new,1);edits.append((old,new))

# Exact inverse proves scoped CSS and native presentation-only changes.
# Original gameplay logic and asset bytes intact.
restored=result.replace(new_module,module,1).replace(style,b'',1)
for old,new in reversed(edits):
    assert restored.count(new)==1
    restored=restored.replace(new,old,1)
assert restored==original
spine_dir=Path(os.environ.get("NL_SPINE_OUTPUT","ad-spine"))
spine_pack=spine_dir/"hero-pack.json"
if spine_pack.is_file():
    spine_data=spine_pack.read_bytes()
    spine_script=(HERE/"professional/spine-hero.js").read_bytes()
    assert spine_script.count(b"/*NL_SPINE_HERO_PACK*/null")==1
    spine_script=spine_script.replace(b"/*NL_SPINE_HERO_PACK*/null",spine_data,1)
    spine_css=(HERE/"professional/spine-hero.css").read_bytes()
    spine_license=(spine_dir/"SPINE-RUNTIME-LICENSE.txt").read_bytes()
    assert b"</script" not in spine_script.lower()
    header=b'<style>'+spine_css+b'</style><script type="text/plain" id="nl-spine-runtime-license">'+spine_license+b'</script><script>'+spine_script+b'</script>\n'
    module_pos=result.index(b'<script type="module">')
    result=result[:module_pos]+header+result[module_pos:]
    print("SPINE_PRESENTATION_PACK",len(spine_data),flush=True)
(OUT/"professional.html").write_bytes(result)
(OUT/"direction-receipt.json").write_text(json.dumps({"sourceArtifact":17819198141,"priorAD2Artifact":17833014431,"nativeSourceSha256":retained_source_sha,"patchedGameplaySourceSha256":sha(original),"gameplayEdits":gameplay_edits,"candidateSha256":sha(result),"presentationBytesDelta":len(result)-len(original),"legacyPropertyExclusions":metrics,"assetCount":4445,"semanticTokenSourceSha256":sha(token_source.encode()),"fontAudition":selected_fonts,"exactInverse":True,"gameplayChanged":True,"visualStatus":"OPEN"},ensure_ascii=False,indent=2))
print("PROFESSIONAL_OWNERSHIP_PACK",len(result)-len(original),metrics)

# ONE HTML delivery transform, separate from the proven presentation inverse.
def export_one_html(candidate, rows):
    mime={"webp":"image/webp","png":"image/png","svg":"image/svg+xml","jpeg":"image/jpeg",
          "mp3":"audio/mpeg","ogg":"audio/ogg","wav":"audio/wav"}
    keys=list(rows);indices={k.encode():i for i,k in enumerate(keys)}
    seen=set();counts={}
    pattern=re.compile(rb'(["\x27])(\./nl-assets/[0-9a-f]{64}\.[a-z0-9]+)\1')
    def media_ref(m):
        key=m[2];assert key in indices,key
        seen.add(key);counts[key]=counts.get(key,0)+1
        return b"window.__NL_OFFLINE_URL__("+str(indices[key]).encode()+b")"
    marker=b'<script type="module">'
    start=candidate.index(marker);end=candidate.index(b"</script>",start)
    assert not pattern.search(candidate[:start]) and not pattern.search(candidate[end:])
    script=pattern.sub(media_ref,candidate[start:end])
    assert seen==set(indices) and sum(counts.values())==4811,(len(seen),sum(counts.values()))
    # Preserve the existing media normalization boundary.
    old=b"function nlV2MediaURI(src){"
    new=b"function nlV2MediaURI(src){const i=src.indexOf('blob:');if(i>0&&window.__NL_R2_LOCAL_IMAGE__(src.slice(i)))return src.slice(i);"
    assert script.count(old)==1
    script=script.replace(old,new,1)
    transformed=candidate[:start]+script+candidate[end:]
    art_hashes={}
    def art_ref(m):
        name=m[1].decode();raw=(OUT/"ad-art"/name).read_bytes()
        art_hashes[name]=sha(raw)
        return b"data:image/svg+xml;base64,"+base64.b64encode(raw)
    transformed=re.sub(rb"\./ad-art/([A-Za-z0-9_-]+\.svg)",art_ref,transformed)
    assert not re.search(rb"\./nl-assets/[0-9a-f]{64}\.",transformed)
    assert b"./ad-art/" not in transformed
    pos=transformed.index(marker)
    # Decode bounded media banks, then discard base64 nodes. Stable Blob URLs
    # retain existing deferred image/cache ownership, not claimed RAM parity.
    loader=b"""<script>(()=>{const urls=[],types=new Map();window.__NL_OFFLINE_ADD__=(node,rows)=>{const text=node.textContent;for(const [id,start,end,mime] of rows){const s=text.slice(start,end),raw=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));const u=URL.createObjectURL(new Blob([raw],{type:mime}));urls[id]=u;types.set(u,mime);}node.remove();};window.__NL_OFFLINE_URL__=id=>{const u=urls[id];if(!u)throw Error('Missing embedded asset '+id);return u;};window.__NL_R2_LOCAL_IMAGE__=(s,p='data:image/')=>{const t=types.get(s);return !!t&&t.startsWith('image/')&&(p==='data:image/'||p.startsWith('data:'+t+';'));};window.__NL_OFFLINE_COUNT__=()=>urls.length;})();</script>"""
    dest=OUT/"NGOALONG-ONE.html"
    digest=hashlib.sha256()
    with dest.open("wb") as fp:
        def write(data):
            fp.write(data);digest.update(data)
        write(transformed[:pos]);write(loader)
        group=[];meta=[];length=0
        def flush():
            if not meta:return
            write(b'<script type="application/octet-stream" data-nl-offline-bank>')
            for data in group:write(data)
            write(b'</script><script>window.__NL_OFFLINE_ADD__(document.currentScript.previousElementSibling,')
            write(json.dumps(meta,separators=(",",":")).encode())
            write(b');</script>\n')
        for i,key in enumerate(keys):
            row=rows[key];raw=(OUT/key).read_bytes()
            assert len(raw)==row["bytes"] and sha(raw)==row["sha256"],key
            encoded=base64.b64encode(raw)
            if length+len(encoded)>1024*1024 and meta:
                flush();group=[];meta=[];length=0
            meta.append([i,length,length+len(encoded),mime[row["format"]]])
            group.append(encoded);length+=len(encoded)
        flush();write(transformed[pos:])
    result={"classification":"LOSSLESS_ONE_HTML_CANDIDATE","sourceSha256":sha(candidate),
            "oneHtmlSha256":digest.hexdigest(),"bytes":dest.stat().st_size,
            "embeddedAssets":len(keys),"mediaReferences":sum(counts.values()),
            "sourceAssetBytes":sum(row["bytes"] for row in rows.values()),
            "artSha256":art_hashes,"runtimeStatus":"OPEN_UNTIL_OFFLINE_CAPTURE"}
    (OUT/"one-html-receipt.json").write_text(json.dumps(result,indent=2))
    print("ONE_HTML_PACK",json.dumps(result),flush=True)

export_one_html(result,receipt["assets"])

