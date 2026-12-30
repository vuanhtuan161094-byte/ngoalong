"""90-day earned-only progression: actual native production, recruitment, training, combat and Save.
Run independently from the UI/short-session gates. No injected inventory or currency.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
import json, shutil, tempfile, os

ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path(os.environ.get('NL_PROGRESSION_HTML',str(ROOT/'index.html'))).resolve()
REPORT=Path(os.environ.get('NL_PROGRESSION_REPORT',str(ROOT/'qa'/'NL_PROGRESSION_90D.json'))).resolve()
assert SOURCE.is_relative_to(ROOT), 'QA source must remain within repository'
ADVANCED=os.environ.get('NL_PROGRESSION_ADVANCED')=='1'
DAYS=180 if ADVANCED else 90
CHECKPOINTS=(30,60,90,120,150,180) if ADVANCED else (30,60,90)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
rows=[];errors=[];reloads=[]
# The canonical HTML deliberately keeps game and catalogue inside its outer
# closure. Mount this existing driver only in a disposable test copy, within
# that same lexical scope. No production API, reward injection or second game.
DRIVER = r"""day=>{
              const q=window.__P2_QA__,a=window.__NL_CLASSIC_A_QA__,h=window.__NL_HERO_SYSTEMS_QA__,r=window.__NL_R03_QA__,c=window.__NL_CONTENT_C_QA__,city=window.__NL_CITY_QA__;
              const advanced=window.__NL_ADVANCED_QA__,world=window.__NL_WORLD_A4_QA__,auditAdvanced=window.__NL_PROGRESSION_ADVANCED__===true;
              const ledger={},blocked={},events={},battles=[],wallet=()=>{
                const z=game.nlContentC||{},v=game.nlClassicA||{};
                const out={};for(const k of ['silver','grain','iron','wood','prestige','gold','chienTich','hoPhu','reserve'])out[k]=Number(game[k])||0;
                for(const k of ['merit','orders'])out[k]=Number(v[k])||0;
                for(const k of ['soul','bookExp','bookFragments','horsePoints','mobileBeautyPendants','mobileCommanderXp','mobileTechPoints','mobileTechTripods'])out[k]=Number(z[k])||0;
                return out;
              };
              const initial=wallet(),affordable=(cost={},floor=0)=>Object.entries(cost).every(([k,v])=>Number.isSafeInteger(v)&&v>=0&&(k==='merit'?(game.nlClassicA?.merit||0):game[k]||0)>=v+(k==='silver'?floor:0));
              const note=(category,reason)=>{const key=category+':'+reason;blocked[key]=(blocked[key]||0)+1;};
              function run(category,fn,success=x=>x===true||!!(x&&x.ok&&!x.duplicate)){
                const before=wallet(),value=fn(),after=wallet(),ok=success(value);
                const row=ledger[category]||(ledger[category]={attempts:0,success:0,income:{},expense:{}});
                row.attempts++;if(ok)row.success++;
                for(const key of Object.keys(before)){const n=after[key]-before[key];if(n){const target=n>0?row.income:row.expense;target[key]=(target[key]||0)+Math.abs(n);}}
                if(!ok)note(category,value?.code||'NOT_SETTLED');
                return value;
              }
              const currentTeam=()=>[...new Set(game.slots.filter(id=>id&&game.hero[id]))];
              const buffer=()=>Math.max(5000,currentTeam().length*1400);
              const build=(id)=>{const b=city.view().buildings.find(x=>x.id===id);if(!b||!b.unlocked||b.level>=b.maxLevel||city.snapshot().construction)return false;
                if(!affordable(b.nextCost,buffer())){note('city-build','INSUFFICIENT_BUDGET');return false;}
                return run('city-build',()=>city.act({kind:'build',id,actionId:'progression:'+day+':build:'+id})).ok;};
              run('production',()=>{window.__NL_VIRTUAL_NOW__+=86400000;r.tick();a.snapshot();city.view();return true;});
              // Distinguish the legacy automatic production and real manual escrow.
              for(const b of city.view().buildings.filter(x=>x.level&&x.stock>0))
                run('city-harvest',()=>city.act({kind:'harvest',id:b.id,actionId:'progression:'+day+':harvest:'+b.id}));
              for(let i=0;i<3&&a.taxRemaining()>0;i++)run('tax',()=>a.tax());
              // Preserve tutorial recruits, but do not depend on an early
              // legendary hero now gated by R10. Choose legal affordable
              // ordinary recruits until the existing five-slot team is filled.
              const tavern=window.__NL_UNIFIED_RECRUIT_QA__;
              const available=tavern.rows().filter(x=>x.enabled&&!x.legendary&&
                !window.__NL_MOBILE_RECRUIT__?.legendaryGate?.(game,x.id)&&
                ['story','tavern','renown'].includes(x.method)&&
                Number.isSafeInteger(x.silver)&&x.silver>=0&&affordable({silver:x.silver},buffer()));
              available.sort((x,y)=>Number(y.id==='zhao')-Number(x.id==='zhao')||x.silver-y.silver||x.id.localeCompare(y.id));
              for(const row of available){
                if(game.slots.filter(Boolean).length>=5||game.roster.length>=5)break;
                const id=row.id;if(game.roster.includes(id))continue;
                const before=game.silver,ok=run('recruit',()=>tavern.recruit(id));
                if(!ok||!game.roster.includes(id)||before-game.silver!==row.silver)throw Error('Recruit debit mismatch: '+id);
                run('formation',()=>{window.__P3_QA__.assign('spear-van');return game.slots.includes(id);});
              }
              if(day===1)run('formation',()=>{window.__P3_QA__.assign('spear-van');return true;});
              // One existing timed city job per day. Front-load hall and real
              // production, then the manor and other development consumers.
              const wanted=auditAdvanced?[
                ['nl_city_residence',3],['nl_city_drillground',3],['nl_city_manor',2],['nl_city_warehouse',3],['nl_city_workshop',2],['nl_city_trade_society',2],['nl_city_naval_port',1],['nl_city_dock',1],['nl_city_naval_drill',1],['nl_city_residence',6],['nl_city_drillground',6],['nl_city_warehouse',4]
              ]:[['nl_city_hall',4],['nl_city_residence',3],['nl_city_mill',3],['nl_city_tax_office',2],['nl_city_drillground',2],['nl_city_manor',1],['nl_city_stable',1],['nl_city_general_altar',1],['nl_city_warehouse',2],['nl_city_hall',6],['nl_city_naval_port',1],['nl_city_naval_drill',1],['nl_city_dock',1],['nl_city_hall',8],['nl_city_residence',6],['nl_city_mill',5],['nl_city_warehouse',4]];
              if(auditAdvanced&&!city.snapshot().construction){
                const target=day<15?3:day<30?4:day<60?6:day<90?8:12;
                const cost=nlCityHook.engine.nativeCost('palace',game.buildings.palace);
                if(game.buildings.palace<target&&cost&&affordable(cost,buffer()))run('native-palace',()=>city.act({kind:'nativeBuild',id:'palace',actionId:'progression:'+day+':palace'}));
              }
              for(const [id,target] of wanted){const b=city.view().buildings.find(x=>x.id===id);if(b&&b.level<target&&build(id))break;}
              if(day%2===1&&(!auditAdvanced||!city.snapshot().construction)){
                const target=day<15?3:day<45?5:8;
                for(const id of auditAdvanced?['market','farm','mine','academy','barracks']:['palace','market','farm','mine','academy','barracks']){
                  const lv=game.buildings[id],cost=buildingCost(id);
                  if(lv<target&&(id==='palace'||lv<game.buildings.palace+2)&&affordable(cost,buffer())){
                    if(auditAdvanced)run('legacy-build',()=>city.act({kind:'nativeBuild',id,actionId:'progression:'+day+':legacy:'+id}));
                    else run('legacy-build',()=>{upgrade(id);return game.buildings[id]>lv;});break;
                  }
                }
              }
              if(day%2===0){
                const keys=Object.keys(TECHNOLOGY).sort((x,y)=>(game.technology[x]||0)-(game.technology[y]||0));
                const id=keys.find(k=>game.technology[k]<Math.min(TECHNOLOGY[k].max,day<30?2:day<60?4:6)&&affordable(r.techCost(k),buffer()));
                if(id){const before=game.technology[id];run('research',()=>{r.research(id);return game.technology[id]>before;});}else note('research','GATE_OR_BUDGET');
              }
              // All five assigned generals compete for the same resources.
              const team=currentTeam(),gearRows=NL_ITEM_CATALOGUE.equipment.filter(x=>x.integration==='PLAYABLE');
              const byId=new Map(gearRows.map(x=>[x.id,x]));
              const heroSlots=['weapon','armor','book','horse','cloak','shield','artifact'];
              const canon=s=>s==='banner'?'artifact':s;
              const equip=(id,uid)=>run('equip',()=>{h.selectHero(id);return nlItemAction('equip',{uid});});
              for(const id of team){
                if(auditAdvanced){
                  if(game.hero[id].level>=40&&!game.nlClassicAdvanced?.growth?.[id]?.advanced&&affordable({silver:3000,merit:300},buffer()))run('breakthrough',()=>advanced.breakthrough(id));
                  const rb=world.rebirthQuote(id);
                  if(rb.ready&&game.hero[id].level>=rb.gate&&affordable({silver:rb.silver,merit:rb.merit},buffer())){
                    const before={level:game.hero[id].level,xp:game.hero[id].xp,dan:rb.ownedDan,rank:(game.nlClassicWorldA4?.rebirth?.[id]||0)};
                    if(run('rebirth',()=>world.rebirth(id))){
                      const after=world.rebirthQuote(id);
                      if(game.hero[id].level!==before.level||game.hero[id].xp!==before.xp||after.ownedDan!==before.dan-rb.dan||after.rank!==before.rank+2)throw Error('Rebirth receipt mismatch '+id);
                    }
                  }
                }
                const quote=h.trainQuote(id),batch=auditAdvanced?5:day<31?5:1;
                const maxCost=Object.fromEntries(Object.entries(quote.cost).map(([k,n])=>[k,n*batch]));
                if(quote.level<quote.cap&&affordable(maxCost,buffer()))run('train',()=>h.trainBatch(id,batch));
                else note('train','CAP_OR_BUDGET');
                if(game.reserve<160&&affordable({silver:600,grain:450},buffer()))run('enlist',()=>{const n=game.reserve;q.enlist();return game.reserve>n;});
                for(let i=0;i<2;i++){const n=game.hero[id].troops;if(game.reserve<=0)break;run('troop-fill',()=>{q.giveTroops(id);return game.hero[id].troops>n;});if(game.hero[id].troops===n)break;}
                // Fill one missing gear slot per hero/day, prioritizing already
                // earned loot; only buy an affordable real catalogued item.
                const occupied=game.gear[id]||{},slot=heroSlots.find(k=>!Object.entries(occupied).some(([s,u])=>canon(s)===k&&u!=null));
                if(slot){
                  const used=new Set(Object.values(game.gear).flatMap(x=>Object.values(x||{})).map(String));
                  let candidate=game.items.find(x=>!used.has(String(x.uid))&&canon(byId.get(x.base)?.slot)===slot&&game.hero[id].level>=(byId.get(x.base)?.requiredLevel||1));
                  if(!candidate){
                    const row=gearRows.filter(x=>canon(x.slot)===slot&&game.hero[id].level>=(x.requiredLevel||1)&&['SHOP','SHOP_OR_AUTHORIZED_REWARD'].includes(x.acquisitionRule?.kind)&&!x.acquisitionRule?.shopMaterials?.length&&Object.keys(x.acquisitionRule?.shopCost||{}).every(k=>['silver','grain','iron','wood','prestige'].includes(k))&&x.acquisitionRule?.shopCost?.silver>0&&(x.acquisitionRule?.minCommander||0)<=(game.nlContentC?.mobileCommanderLevel||0)&&affordable(x.acquisitionRule.shopCost,buffer())).sort((x,y)=>x.acquisitionRule.shopCost.silver-y.acquisitionRule.shopCost.silver)[0];
                    if(row){const seen=new Set(game.items.map(x=>String(x.uid)));if(run('gear-buy',()=>nlItemAction('buy',{id:row.id})))candidate=game.items.find(x=>!seen.has(String(x.uid))&&x.base===row.id);}
                  }
                  if(candidate)equip(id,candidate.uid);else note('gear-buy','NO_AFFORDABLE_SLOT');
                }
                if(day%3===0){
                  const audit=window.__NL_ITEM_QA__.d01AuditHero(id),owned=new Set(Object.values(game.gear[id]||{}).map(String));
                  const choice=audit.candidates.filter(x=>owned.has(x.uid)&&x.quote&&x.level<(day<30?3:day<60?5:8)&&affordable(Object.fromEntries(Object.entries(x.quote).filter(([k])=>k!=='materials')),buffer())&&(x.quote.materials||[]).every(m=>(game.nlItemsV1?.stacks?.[m.id]||0)>=m.quantity)).sort((x,y)=>x.level-y.level)[0];
                  if(choice)run('gear-enhance',()=>nlItemAction('reinforce',{uid:choice.uid,targetLevel:choice.target}));else note('gear-enhance','CAP_OR_BUDGET');
                }
              }
              // 1 legacy campaign attempt plus up to 5 Mobile/renewable
              // attempts/day, preserving the old 28-legacy-then-Mobile reach
              // regression without delaying all Mobile progression for 28 days.
              let valid=true,lastNpc=null;
              function fight(kind,launch,attempt){
                return run('battle:'+kind,()=>{
                  launch();const b=q.debugBattle();if(!b||b.finished||b.replay)return false;
                  b.seed=(8675309+day*7919+attempt*104729)>>>0;
                  const dailyBefore=c.trainingDaily().wins;q.skipBattle();
                  const report=game.battleReports[0];
                  const settled=b.finished&&report?.troopLosses?.every(x=>x.initial-x.casualties===x.remaining)&&(!b.won?Object.keys(report.rewards||{}).length===0:true);
                  valid=valid&&!!settled;
                  const delta=c.trainingDaily().wins-dailyBefore;
                  if(!b.won&&delta!==0)valid=false;
                  if(['tower','arena','season'].includes(kind)&&b.won&&dailyBefore<10&&delta!==1)valid=false;
                  battles.push({kind,id:b.nlContentC?.id||String(b.stage),won:!!b.won,trainingDelta:delta,valid:!!settled,cost:b.cost,reward:report?.rewards||{}});
                  q.closeBattle('city');return true;
                });
              }
              if(game.cleared.length<28)fight('legacy',()=>q.beginBattle(game.cleared.length+1,'campaign'),0);
              else if(auditAdvanced&&team.some(id=>{const rb=world.rebirthQuote(id);return rb.rank<=10&&rb.ownedDan<rb.dan;}))fight('legacy-repeat',()=>q.beginBattle(12,'campaign'),0);
              // The previous fixed five eligible fights made Q5+ unattainable in
              // this policy, regardless of resources. Use native gates and
              // capped attempts; stop at the current earned supply milestone.
              const targetWins=Math.max(3,...team.map(id=>c.mobileHeroSupplyPlan(id)).filter(p=>p&&!p.claimed&&(game.nlContentC?.mobileCommanderLevel||0)>=p.gate).map(p=>p.requiredWins));
              const eligibleAttempts=Math.min(10,Math.max(5,targetWins));
              for(let attempt=1;attempt<=eligibleAttempts;attempt++){
                const next=c.nextNpc();let ok=false;
                if(auditAdvanced&&attempt%3===1&&c.floor()<500){const floor=c.floor();ok=fight('tower',()=>floor<20?q.beginBattle(floor+1,'tower'):c.startTower(),attempt);}
                if(!ok&&next?.n?.id&&next.n.id!==lastNpc){
                  lastNpc=next.n.id;ok=fight('npc',()=>c.startNpc(lastNpc),attempt);
                }
                if(!ok){
                  const floor=c.floor();
                  if(floor<20)ok=fight('tower',()=>q.beginBattle(floor+1,'tower'),attempt);
                  else if(floor<500)ok=fight('tower',()=>c.startTower(),attempt);
                }
                if(!ok&&game.activity?.arenaTries>0)ok=fight('arena',()=>q.beginBattle(Math.max(1,Math.min(28,game.cleared.length||1)),'arena'),attempt);
                if(!ok){
                  const recent=Object.keys(game.nlContentC.cleared||{}).filter(id=>c.canReplayNpc(id)).slice(-1)[0];
                  if(recent)ok=fight('npc-repeat',()=>c.startNpc(recent,true),attempt);
                }
                if(!ok)break;
                if(battles.at(-1)?.won===false){
                  // Casualty recovery, never inject or set troop counts.
                  for(const id of team){if(game.reserve<160&&affordable({silver:600,grain:450},buffer()))run('enlist',()=>{const n=game.reserve;q.enlist();return game.reserve>n;});if(game.reserve>0)run('troop-fill',()=>{const n=game.hero[id].troops;q.giveTroops(id);return game.hero[id].troops>n;});}
                }
              }
              for(let i=0;i<3;i++)if(c.trainingDaily().wins>=[3,6,10][i]&&!c.trainingDaily().claimed[i])run('training-reward',()=>c.trainingClaim(i));
              // Open one legal earned EXP box per day, never purchase/inject it.
              const xpId=['541','540','539'].map(id=>'mobile-vng-item-'+id).find(id=>(game.nlItemsV1?.stacks?.[id]||0)>0);
              if(xpId)run('earned-commander-xp',()=>{const nonce=nlItemHydrate().actionNonce+1;return nlItemApply(nlItemConsumableApi.use(game,xpId,'nli:ui:'+nonce),{actionNonce:nonce});});
              // Native awakening supply targets the lowest eligible rank on
              // the team. Exactly one daily claim, all five compete fairly.
              const ranks=()=>team.map(id=>({id,q:c.mobileHeroQuality(id)?.growth?.q||0,next:c.mobileHeroNext(id)}));
              for(const x of ranks())if(c.mobileHeroCanAwaken(x.id))run('awakening',()=>c.mobileHeroAwaken(x.id));
              const supply=ranks().sort((x,y)=>x.q-y.q||x.id.localeCompare(y.id)).find(x=>x.next?.valid&&c.mobileHeroSupplyPlan(x.id)?.ready);
              if(supply){run('awakening-supply',()=>c.mobileHeroClaimSupply(supply.id));if(c.mobileHeroCanAwaken(supply.id))run('awakening',()=>c.mobileHeroAwaken(supply.id));}
              else note('awakening-supply','WIN_OR_COMMANDER_GATE_OR_CLAIMED');
              // Spend at most one rotating advanced upgrade/day on top of
              // all five heroes' normal upkeep; unavailable source gates are
              // recorded rather than bypassed.
              const id=team[(day-1)%Math.max(1,team.length)],commander=game.nlContentC.mobileCommanderLevel||0,slotDay=day%6;
              if(id&&slotDay===0){
                const sys=h.state().heroes?.[id],lv=(sys?.commanderLevel||0)+1;
                if(lv<=5&&affordable({silver:1400*lv,merit:75*lv},buffer())){
                  if(!(h.materials().commandManual>=lv))run('commander-material',()=>h.materialBuy('commandManual'));
                  run('commander',()=>h.upgrade('commander',id));
                }else note('commander','CAP_OR_BUDGET');
              }
              if(id&&slotDay===1){
                const quote=h.sourceQuote(id,'weapon');
                if(quote&&affordable(quote.currency,buffer())){
                  for(const [m,n] of Object.entries(quote.materials))if((h.materials()[m]||0)<n)run('weapon-material',()=>h.materialBuy(m));
                  run('special-weapon',()=>h.sourceUpgrade(id,'weapon'));
                }else note('special-weapon','NO_SOURCE_OR_BUDGET');
              }
              if(id&&slotDay===2){
                const dev=h.state().heroes?.[id],lv=(dev?.inheritanceLevel||0)+1;
                if(lv<=5&&affordable({silver:1500*lv,merit:50*lv},buffer())){
                  if((h.materials().inheritanceSeal||0)<lv)run('inheritance-material',()=>h.materialBuy('inheritanceSeal'));
                  run('inheritance',()=>h.upgrade('inheritance',id));
                }else note('inheritance','CAP_OR_BUDGET');
              }
              if(id&&slotDay===3){
                const record=c.mobileHeroRecord(id),quality=c.mobileHeroQuality(id)?.growth?.q||0;
                const option=(record?.stages||[]).filter(x=>x.q<=quality&&x.kismets?.length).sort((x,y)=>y.q-x.q)[0]?.kismets?.[0];
                const quote=option?h.sourceQuote(id,'destiny',option.name):null;
                if(quote&&commander>=quote.gate&&affordable(quote.currency,buffer())){
                  for(const [m,n] of Object.entries(quote.materials))if((h.materials()[m]||0)<n)run('destiny-material',()=>h.materialBuy(m));
                  run('destiny',()=>h.sourceUpgrade(id,'destiny',option.name));
                }else note('destiny','COMMANDER_OR_SOURCE_GATE');
              }
              if(id&&slotDay===4){
                const b=(NL_CONTENT_C.mobileBooks?.books||[]).find(x=>c.bookGrade(String(x.key))===0&&commander>=x.unlockLevel);
                const bkey=b&&String(b.key),quote=bkey&&c.bookStepQuote(bkey);
                if(quote){
                  const shortage=Math.max(0,quote.exp-(game.nlContentC.bookExp||0));
                  if(shortage&&affordable({silver:2*shortage},buffer()))run('book-buy',()=>c.trainingBuy('exp',shortage));
                  const frag=Math.max(0,quote.fragment-(game.nlContentC.bookFragments||0));
                  if(frag&&affordable({silver:150*frag},buffer()))run('book-buy',()=>c.trainingBuy('fragment',frag));
                  run('book',()=>c.bookStep(bkey));if(c.bookGrade(bkey)>0)run('book-equip',()=>c.trainingAssign('book',id,bkey));
                }else note('book','COMMANDER_GATE');
                const horses=NL_CONTENT_C.mobileHorses?.horses||[];
                const horse=horses.find(x=>{const k=String(x.key),p=c.horseStepQuote(k);return p?.gate&&!Object.entries(game.nlContentC.horseAssigned||{}).some(([owner,v])=>owner!==id&&String(v)===k);});
                if(horse){const k=String(horse.key),p=c.horseStepQuote(k),shortage=Math.max(0,p.points-(game.nlContentC.horsePoints||0));
                  if(shortage&&affordable({silver:shortage},buffer()))run('horse-buy',()=>c.trainingBuy('horse',shortage));
                  run('horse',()=>c.horseStep(k));if(game.nlContentC.horseAssigned?.[id]!==k)run('horse-equip',()=>c.trainingAssign('horse',id,k));
                }else note('horse','GATE');
              }
              if(id&&slotDay===5){
                const role=c.mobileEliteForceRole(id),entries=NL_CONTENT_C.mobileElite.forces.flatMap(x=>x.appearances||[]);
                const elite=entries.find(x=>NL_CONTENT_C.mobileElite.runtimeAdapter.roleByAppearanceId[String(x.id)]===role&&c.mobileEliteUpgradeQuote(String(x.id))?.gate?.ready);
                if(elite){const k=String(elite.id),p=c.mobileEliteUpgradeQuote(k);
                  if(p?.material){const shortage=Math.max(0,p.material.quantity-c.mobileEliteInventoryCount(p.material.id));
                    const row=NL_ITEM_CATALOGUE.items.find(x=>String(x.sourceId)===String(p.material.id)&&x.acquisitionRule?.shopCost?.silver);
                    const silver=row?.acquisitionRule.shopCost.silver;
                    if(shortage&&silver&&affordable({silver:silver*shortage},buffer()))run('elite-material',()=>c.mobileEliteBuyMaterial(p.material.id,shortage));
                    run('elite',()=>c.mobileEliteUpgrade(k));
                  }
                  if(c.mobileEliteCanAssign(id,k))run('elite-equip',()=>c.mobileEliteAssign(id,k));
                }else note('elite','OPEN_LEVEL_OR_ROLE_GATE');
              }
              // Family path uses earned Silver/Merit, not gold acceleration.
              const beauty='55',parent=team[0],gift=NL_CONTENT_C.mobileBeauties?.gifts?.find(x=>x.id==='fam_7'),bq=c.mobileBeautyQuote(beauty);
              if(parent&&gift&&bq&&game.nlCity.levels.nl_city_manor>=1&&c.mobileBeautyLevel(beauty)<10){
                const exp=Math.max(0,bq.exp-(game.nlContentC.mobileBeautyExp[beauty]||0)),qty=Math.ceil(exp/gift.effect);
                if(qty>0&&qty<=1000&&affordable({silver:2*qty*gift.effect},buffer()))run('beauty-gift',()=>c.mobileBeautyGift(beauty,gift.id,qty));
                const pendants=Math.max(0,bq.material-game.nlContentC.mobileBeautyPendants);
                if(pendants&&pendants<=1000&&affordable({silver:1000*pendants,merit:10*pendants},buffer()))run('beauty-pendant',()=>c.mobileBeautyBuyPendants(pendants));
                run('beauty',()=>c.mobileBeautyUpgrade(beauty));
                if(c.mobileBeautyLevel(beauty)>0&&game.nlContentC.mobileBeautyAssigned?.[parent]!==beauty)run('beauty-equip',()=>c.mobileBeautyAssign(parent,beauty));
              }else if(c.mobileBeautyLevel(beauty)<10)note('beauty','MANOR_OR_BUDGET_GATE');
              const child=c.childState();
              if(parent&&child.stage==='none'&&c.mobileBeautyLevel(beauty)>=10)run('child-start',()=>c.childStart(parent));
              if(child.stage==='expecting'&&Date.now()>=child.readyAt)run('child-birth',()=>c.childBirth('Kỳ Lân'));
              // Up to 12 daily school actions using the native ticket and
              // deterministic card selection, with no guarantee payment.
              for(let i=0;i<12;i++){
                const child=c.childState();if(c.childAllowance()<1)break;
                if(child.stage==='school1'){const card=c.childCards().sort((x,y)=>Number(y.favorite)-Number(x.favorite)||y.chance-x.chance)[0];if(!card||!run('child-school',()=>c.childTrain(card.id,false)))break;}
                else if(child.stage==='school2'){if(!run('child-school',()=>c.childSecond('Vật Lý')))break;}
                else break;
              }
              if(c.childState().stage==='chooseSkill'){const skill=c.childSkills()[0];if(skill)run('child-graduate',()=>c.childGraduate(skill[0]));}
              if(c.childState().stage==='graduated'){
                const next=c.childNextPhase(),childId='mobile-quy-tu',train=game.hero[childId]?h.trainQuote(childId):null;
                if(next&&train&&train.level<next.level&&train.level<train.cap){
                  const cost=Object.fromEntries(Object.entries(train.cost).map(([k,n])=>[k,n*5]));
                  if(affordable(cost,buffer()))run('child-train',()=>h.trainBatch(childId,5));
                }
                if(next?.choices.length&&game.hero[childId]?.level>=next.level&&commander>=next.commander&&affordable({silver:next.silver,merit:next.merit},buffer()))run('child-promote',()=>c.childPromote(next.choices[0].id));
              }
              // Native pending rewards are not consumed or lost at capacity.
              for(const key of Object.keys(game.nlItemsV1?.pendingAwards||{}).slice(0,3))run('pending-loot',()=>nlItemClaimPending(key));
              // Capture end-of-day state after every clock-derived accessor,
              // ensuring net wallet reconciliation and exact receipt evidence.
              a.snapshot();const cv=city.view(),cd=c.state(),hd=h.state(),end=wallet(),totals={};
              for(const row of Object.values(ledger))for(const key of Object.keys(initial))totals[key]=(totals[key]||0)+(row.income[key]||0)-(row.expense[key]||0);
              const residual=Object.fromEntries(Object.keys(initial).map(k=>[k,end[k]-initial[k]-(totals[k]||0)]));
              const g=q.getGame(),supplyRows=team.map(id=>{const p=c.mobileHeroSupplyPlan(id),n=c.mobileHeroNext(id);return {id,rank:c.mobileHeroQuality(id)?.growth?.q||0,next:n?.to||null,gate:n?.gate||null,missing:n?.valid?Object.fromEntries(Object.entries(n.material).map(([name,qty])=>[name,Math.max(0,qty-c.mobileHeroMaterialAvailable(name))])):{},ready:!!p?.ready};});
              return {day,breakthroughs:auditAdvanced?team.filter(id=>g.nlClassicAdvanced?.growth?.[id]?.advanced):[],rebirths:auditAdvanced?Object.fromEntries(team.map(id=>[id,g.nlClassicWorldA4?.rebirth?.[id]||0])):{},dan:auditAdvanced?(g.nlItemsV1?.stacks?.['nl-v3-rebirth-pill']||0):null,stage:g.cleared.length+1,npc:lastNpc,won:battles.some(x=>x.won),valid,train:ledger.train?.success||0,cleared:g.cleared.length,mobile:Object.keys(cd.cleared||{}).length,silver:g.silver,grain:g.grain,reserve:g.reserve,orders:end.orders,levels:team.map(id=>g.hero[id].level),troops:team.map(id=>g.hero[id].troops),version:g.version,initial,closing:end,ledger,residual,blocked,battles,commander:cd.mobileCommanderLevel,tower:c.floor(),team,heroDevelopment:team.map(id=>({id,commander:hd.heroes[id]?.commanderLevel||0,weapon:hd.heroes[id]?.mobileBuild?.weapon||0,inheritance:hd.heroes[id]?.inheritanceLevel||0,destiny:hd.heroes[id]?.mobileBuild?.destiny||null,gear:Object.entries(g.gear[id]||{}).map(([slot,uid])=>({slot,uid,level:g.items.find(x=>String(x.uid)===String(uid))?.lv||0})),power:h.stats(id).power})),city:{legacy:g.buildings,scoped:Object.fromEntries(cv.buildings.map(x=>[x.id,x.level])),production:cv.buildings.filter(x=>x.productionResource).map(x=>({id:x.id,stock:x.stock,capacity:x.capacity,perMinute:x.productionPerMinute})),construction:cv.construction},supply:supplyRows,awakeningMaterials:cd.mobileHeroMaterials,elite:cd.mobileEliteLevels,books:cd.bookGrades,bookLevels:cd.bookLevels,horses:cd.horseTiers,horseStars:cd.horseStars,beauty:c.mobileBeautyLevel(beauty),child:c.childState().stage,trainingWins:c.trainingDaily().wins,events};
            }"""
ANCHOR = "setInterval(tick,1000);setInterval(save,15000);window.addEventListener('beforeunload',save);tick();render();\n})();"
fixture_path = None
CLOCK="""window.__P2_ENABLE_QA__=true;window.__NL_VIRTUAL_NOW__=Number(sessionStorage.getItem('nl-qa-virtual-clock'))||Date.now();const NativeDate=Date;window.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[window.__NL_VIRTUAL_NOW__]))}static now(){return window.__NL_VIRTUAL_NOW__}};"""
try:
    markup=SOURCE.read_text(encoding='utf-8')
    assert markup.count(ANCHOR)==1,'canonical outer runtime injection anchor drift'
    fixture=markup.replace(ANCHOR,'if(window.__P2_ENABLE_QA__)window.__NL_PROGRESSION_DAY__=('+DRIVER+');\n'+ANCHOR,1)
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',suffix='.html',prefix='.nl-economy-90d-',dir=SOURCE.parent,delete=False) as stream:
        stream.write(fixture)
        fixture_path=Path(stream.name)
    del fixture,markup
    with sync_playwright() as p:
        launch={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
        if shutil.which('chromium'): launch['executable_path']=shutil.which('chromium')
        browser=p.chromium.launch(**launch);ctx=browser.new_context(viewport={'width':1280,'height':720})
        ctx.add_init_script(CLOCK+'window.__NL_PROGRESSION_ADVANCED__='+('true' if ADVANCED else 'false')+';');page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/{fixture_path.relative_to(ROOT).as_posix()}',wait_until='domcontentloaded',timeout=120000)
        assert page.evaluate("!!window.__NL_CONTENT_C_QA__ && !!window.__NL_HERO_SYSTEMS_QA__ && typeof window.__NL_PROGRESSION_DAY__==='function'")
        # The same native handlers used by the actual game. No setGame,
        # injected grants, forced victories, shortened build jobs or extra orders.
        # An opening snapshot includes actual initial resources; recruitment is
        # performed inside day 1 so all expenditure is reconciled.
        for day in range(1,DAYS+1):
            row=page.evaluate("day=>window.__NL_PROGRESSION_DAY__(day)",day)
            rows.append(row)
            if day in CHECKPOINTS:
                snapshot="""()=>{const g=window.__P2_QA__.getGame();return {version:g.version,roster:g.roster,slots:g.slots,cleared:g.cleared,mobile:g.nlContentC.cleared,hero:g.hero,reports:g.battleReports.length,items:g.nlItemsV1?.stacks||{},gear:g.gear,ownedEquipment:g.items,mapsCleared:g.nlContentC.mapsCleared,merit:g.nlClassicA.merit,recruitReceipts:g.nlClassicA.recruitReceipts||[],itemReceipts:g.nlItemsV1?.receipts||{},mobileTroops:g.nlContentC.mobileTroopAssigned||{},eliteAssignments:g.nlContentC.mobileEliteAssigned||{},rebirth:g.nlClassicWorldA4?.rebirth||{},growth:g.nlClassicAdvanced?.growth||{},dan:g.nlItemsV1?.stacks?.['nl-v3-rebirth-pill']||0}}"""
                before=page.evaluate(snapshot)
                persisted=page.evaluate("""()=>{sessionStorage.setItem('nl-qa-virtual-clock',String(window.__NL_VIRTUAL_NOW__));return !!window.__P2_QA__.persist()&&!!localStorage.getItem('muu_dinh_tam_quoc_v1')}""")
                page.reload(wait_until='domcontentloaded',timeout=180000)
                after=page.evaluate(snapshot)
                changed=[key for key in before if before[key]!=after.get(key)]
                reloads.append({'day':day,'persisted':persisted,'changed':changed,'passed':persisted and not changed})
                print('Save checkpoint '+json.dumps(reloads[-1]),flush=True)
                assert reloads[-1]['passed'],reloads[-1]
            if day in (1,7,*CHECKPOINTS):
                print('ECONOMY_CHECKPOINT '+json.dumps({k:row[k] for k in ('day','silver','grain','orders','commander','cleared','mobile','tower','levels','team','trainingWins','beauty','child','ledger','residual','blocked','supply','heroDevelopment','breakthroughs','rebirths','dan')},ensure_ascii=False),flush=True)
        assert all(r['version']==5 and r['valid'] and min(r['silver'],r['grain'],r['reserve'],*r['troops'])>=0 for r in rows)
        assert all(all(v==0 for v in r['residual'].values()) for r in rows),[(r['day'],r['residual']) for r in rows if any(r['residual'].values())]
        assert all(len(r['battles'])<=11 for r in rows)
        assert len(rows[-1]['team'])==5 and sum(r['ledger'].get('city-build',{}).get('success',0) for r in rows)>0
        assert sum(r['ledger'].get('gear-enhance',{}).get('success',0) for r in rows)>0
        assert rows[-1]['cleared']==28 and rows[-1]['mobile']>0,rows[-1]
        assert len(reloads)==len(CHECKPOINTS) and all(r['passed'] for r in reloads),reloads
        if ADVANCED:
            final=rows[-1]
            assert all(x<=110 for r in rows for x in r['levels']), 'Hero cap exceeded'
            print('R13_ADVANCED_COVERAGE '+json.dumps({'days':len(rows),'palace':final['city']['legacy'].get('palace'),'levels':final['levels'],'breakthroughs':final['breakthroughs'],'rebirths':final['rebirths'],'dan':final['dan'],'tower':final['tower'],'commander':final['commander'],'mobile':final['mobile'],'silver':final['silver'],'grain':final['grain'],'hero110':sum(x==110 for x in final['levels'])},ensure_ascii=False),flush=True)
            assert final['breakthroughs'] and max(final['levels'])>40 and final['tower']>0, 'Advanced earned route did not reach required coverage'
        assert not errors,errors
        browser.close()
finally:
    REPORT.parent.mkdir(parents=True,exist_ok=True)
    REPORT.write_text(json.dumps({'method':'earned-only native Chromium, 5-10 eligible battles plus at most 1 legacy battle/day; actual five-hero, city and advanced transactions; action-boundary wallet delta ledger (net per action)','rows':rows,'saveCheckpoints':reloads,'pageErrors':errors,'completedDays':len(rows),'advancedRoute':ADVANCED,'sourceHtml':str(SOURCE.relative_to(ROOT)),'checkpoints':[r for r in rows if r['day'] in (1,7,*CHECKPOINTS)]},ensure_ascii=False,indent=2))
    server.shutdown()
    server.server_close()
    if fixture_path is not None: fixture_path.unlink(missing_ok=True)
