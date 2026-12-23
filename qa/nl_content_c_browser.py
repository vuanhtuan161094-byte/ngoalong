#!/usr/bin/env python3
"""Content C live Chromium smoke; actual P2 launch, one action, and native settlement."""
import os
import shutil
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import ROOT, open_page, errors

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def main():
    # Serve the same offline file from loopback so Chromium policy does not
    # decide whether this gameplay smoke can navigate to file://.
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(ROOT)))
    server_thread=Thread(target=server.serve_forever,daemon=True)
    server_thread.start()
    with sync_playwright() as p:
        executable=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH") or shutil.which("chromium")
        browser=p.chromium.launch(headless=True,executable_path=executable,
                                  args=["--no-sandbox","--disable-dev-shm-usage"])
        page=open_page(browser,base_url=f"http://127.0.0.1:{server.server_port}")
        out=page.evaluate("""()=>{
          const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__,itemQa=window.__NL_ITEM_QA__,itemCounts=itemQa?.getItemCounts(),itemFallbackProbe=itemQa?.genericFallbackProbe();
          if(!q||!c)return {loaded:false};
          const exactItemBase=q.getGame(),exactItemFixture=structuredClone(exactItemBase);exactItemFixture.cleared=[];exactItemFixture.silver=1000000;
          exactItemFixture.nlContentC={...(exactItemFixture.nlContentC||{}),mobileCommanderLevel:10,mobileCommanderXp:800,mobileHeroMaterials:{}};
          exactItemFixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{'mobile-vng-item-458':1}};q.setGame(exactItemFixture);
          const exactAwakeningUse=itemQa.useItem('mobile-vng-item-458'),exactAwakeningState=q.getGame(),exactAwakening=exactAwakeningState.nlContentC.mobileHeroMaterials||{};
          const exactXpFixture=structuredClone(exactAwakeningState);exactXpFixture.nlItemsV1.stacks['mobile-vng-item-1105']=1;q.setGame(exactXpFixture);
          const exactXpUse=itemQa.useItem('mobile-vng-item-1105'),exactXpState=structuredClone(q.getGame());q.setGame(exactXpState);
          const exactSourceItemPass=exactAwakeningUse?.ok===true&&exactAwakening['Trân Châu']===20&&exactAwakening['Ngọc Bôi']===10&&exactAwakening['Kim Lô']===3&&
            exactXpUse?.ok===true&&exactXpState.nlContentC.mobileCommanderLevel===20&&exactXpState.nlContentC.mobileCommanderXp===75&&
            exactXpState.version===5&&!exactXpState.nlItemsV1.stacks['mobile-vng-item-458']&&!exactXpState.nlItemsV1.stacks['mobile-vng-item-1105']&&Object.keys(exactXpState.nlItemsV1.receipts).length===2;
          q.setGame(exactItemBase);
          // D03: fixture supplies owned crates only; the live transaction must
          // itself acquire the exact roster ID, quality and receipt.
          const voucherBase=q.getGame(),voucherFixture=structuredClone(voucherBase);
          voucherFixture.silver=12345;
          voucherFixture.nlContentC={...(voucherFixture.nlContentC||{}),mobileCommanderLevel:440,mobileAvatarUnlocks:{},mobileHeroVoucherClaims:{},mobileHeroGrantFloors:{}};
          voucherFixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{'mobile-vng-item-840':1,'mobile-vng-item-1037':1,'mobile-vng-item-1081':1}};
          q.setGame(voucherFixture);
          const boxFirst=itemQa.useItem('mobile-vng-item-840'),boxSecond=itemQa.useItem('mobile-vng-item-1037'),boxChoice=itemQa.chooseSourceItem('mobile-vng-item-1081',1),voucherSave=q.getGame();
          const voucherClaims=Object.values(voucherSave.nlContentC.mobileHeroVoucherClaims||{}),lu=voucherClaims.find(x=>x.sourceId==='4128')?.heroId,zhao=voucherClaims.find(x=>x.sourceId==='4124')?.heroId;
          const liveVoucherUnit=lu?c.p2Unit(lu,'p',0,1):null,liveChoiceUnit=zhao?c.p2Unit(zhao,'p',0,1):null;
          q.setGame(JSON.parse(JSON.stringify(voucherSave)));
          const voucherReload=q.getGame(),voucherRepeat=itemQa.useItem('mobile-vng-item-840');
          const d03VoucherRuntime=boxFirst?.ok&&boxSecond?.ok&&boxChoice?.ok&&lu&&zhao&&lu!==zhao&&voucherClaims.length===3&&
            voucherSave.roster.filter(x=>x===lu).length===1&&voucherSave.roster.filter(x=>x===zhao).length===1&&
            c.mobileHeroQuality(lu)?.growth.q>=7&&c.mobileHeroQuality(zhao)?.growth.q>=7&&
            liveVoucherUnit?.nlMobileHero?.sourceId==='4128'&&liveChoiceUnit?.nlMobileHero?.sourceId==='4124'&&
            voucherSave.silver===12345&&voucherReload.version===5&&voucherReload.roster.includes(lu)&&voucherReload.roster.includes(zhao)&&
            !voucherRepeat?.ok&&Object.keys(voucherReload.nlItemsV1.receipts).length===3;
          const d03VoucherDiagnostics={first:boxFirst?.code||boxFirst?.ok,second:boxSecond?.code||boxSecond?.ok,choice:boxChoice?.code||boxChoice?.ok,claims:voucherClaims,lu,zhao,roster:voucherSave.roster.length,silver:voucherSave.silver,receipts:Object.keys(voucherReload.nlItemsV1.receipts).length,unit:liveVoucherUnit?.nlMobileHero,choiceUnit:liveChoiceUnit?.nlMobileHero};
          const floorFixture=structuredClone(voucherReload),floorClaim=Object.entries(floorFixture.nlContentC.mobileHeroVoucherClaims||{}).find(([key,row])=>row.heroId===lu&&row.rank>=7);
          let d03OwnedVoucherFloor=false;
          if(floorClaim&&lu){
            const [key,claim]=floorClaim;
            delete floorFixture.nlContentC.mobileHeroVoucherClaims[key];
            delete floorFixture.nlContentC.mobileHeroGrantFloors[lu];
            window.__NL_MOBILE_RECRUIT__.settleVouchers(floorFixture);
            d03OwnedVoucherFloor=floorFixture.nlContentC.mobileHeroVoucherClaims[key]?.rank===claim.rank&&floorFixture.nlContentC.mobileHeroGrantFloors[lu]>=claim.rank&&floorFixture.roster.filter(x=>x===lu).length===1;
          }
          q.setGame(voucherBase);
          const heroBase=q.getGame(),extraIds=['3488','3531','3972','3973','3974','3975'].map(id=>'mobile-vng-hero-'+id),heroFixture=structuredClone(heroBase);
          heroFixture.cleared=Array.from({length:28},(_,i)=>i+1);heroFixture.silver=1000000;q.setGame(heroFixture);
          // Generic campaign progress must not bypass the exact NPC or token gates.
          const exactBlocked=!c.recruit(extraIds[0])&&extraIds.slice(3).every(id=>!c.recruit(id));
          const exactFixture=q.getGame();
          exactFixture.nlContentC.cleared={...(exactFixture.nlContentC.cleared||{}),'wiki-m15-ai413':true};
          q.setGame(exactFixture);
          const arenaBlockedBefore=!c.recruit(extraIds[1])&&!c.recruit(extraIds[2]);
          const arenaFixture=q.getGame();
          arenaFixture.nlContentC.mobileCommanderLevel=220;
          arenaFixture.nlCity.levels.nl_city_hall=1;
          arenaFixture.arenaWins=49;arenaFixture.arenaScore=2222;
          q.setGame(arenaFixture);
          const arenaGateBase=structuredClone(q.getGame()),underLevel=structuredClone(arenaGateBase);
          underLevel.nlContentC.mobileCommanderLevel=169;q.setGame(underLevel);
          const commanderBlocked=!c.recruit(extraIds[1])&&!c.recruit(extraIds[2]);
          const underCredits=structuredClone(arenaGateBase);underCredits.arenaWins=19;q.setGame(underCredits);
          const creditBlocked=!c.recruit(extraIds[1])&&!c.recruit(extraIds[2]);
          const rejectedArena=q.getGame();
          const arenaRejectionsClean=commanderBlocked&&creditBlocked&&
            rejectedArena.arenaScore===arenaGateBase.arenaScore&&rejectedArena.silver===arenaGateBase.silver&&
            !rejectedArena.roster.includes(extraIds[1])&&!rejectedArena.roster.includes(extraIds[2])&&
            !rejectedArena.nlClassicA.recruitReceipts.some(x=>x.method==='arena');
          q.setGame(arenaGateBase);
          const beforeArenaCredits=window.__NL_MOBILE_RECRUIT__.resources().arenaCredits;
          const arenaFirst=c.recruit(extraIds[1]),arenaSecondBlocked=!c.recruit(extraIds[2]);
          const arenaNext=q.getGame();arenaNext.arenaWins=50;q.setGame(arenaNext);
          const arenaSecond=c.recruit(extraIds[2]),arenaAfter=q.getGame();
          const arenaExchangeOk=arenaBlockedBefore&&arenaRejectionsClean&&beforeArenaCredits===1225&&arenaFirst&&arenaSecondBlocked&&arenaSecond&&
            arenaAfter.arenaScore===2222&&window.__NL_MOBILE_RECRUIT__.resources().arenaCredits===0&&
            !c.recruit(extraIds[1])&&!c.recruit(extraIds[2])&&arenaAfter.nlClassicA.recruitReceipts.filter(x=>x.method==='arena').length===2;
          const extraBought=[c.recruit(extraIds[0]),arenaFirst,arenaSecond];
          const tokenFixture=q.getGame(),tokenSilver=tokenFixture.silver;
          tokenFixture.nlContentC.mobileAvatarUnlocks={...(tokenFixture.nlContentC.mobileAvatarUnlocks||{}),
            'mobile-hero-voucher-tao-tiet':true,'mobile-hero-voucher-truong-tinh-thai':true,'mobile-hero-voucher-bo-luyen-su':true};
          const tokenGrants=window.__NL_MOBILE_RECRUIT__.settleVouchers(tokenFixture);
          const duplicateGrants=window.__NL_MOBILE_RECRUIT__.settleVouchers(tokenFixture);
          const tokenRoutesOk=tokenGrants.length===3&&duplicateGrants.length===0&&tokenFixture.silver===tokenSilver&&
            extraIds.slice(3).every(id=>tokenFixture.roster.filter(x=>x===id).length===1&&tokenFixture.nlContentC.mobileHeroGrantFloors[id]>=6);
          q.setGame(tokenFixture);
          const extraRows=extraIds.map(id=>({id,record:c.mobileHeroRecord(id),quality:c.mobileHeroQuality(id)}));
          const acquisitionRegistry=window.__NL_MOBILE_RECRUIT__.acquisitionRows();
          const acquisitionRegistryOk=acquisitionRegistry.length===373&&new Set(acquisitionRegistry.map(x=>x.id)).size===373&&
            new Set(acquisitionRegistry.map(x=>String(x.sourceId))).size===373&&
            acquisitionRegistry.every(x=>!x.acquisition||String(x.acquisition.sourceId)===String(x.sourceId))&&
            extraIds.slice(3).every(id=>window.__NL_MOBILE_RECRUIT__.acquisition(id)?.sourceMethod==='voucher')&&
            window.__NL_MOBILE_RECRUIT__.acquisition(extraIds[1])?.sourceHall===170&&window.__NL_MOBILE_RECRUIT__.acquisition(extraIds[2])?.sourceHall===220;
          // Exhaustive stable-ID catalogue coverage, not a claim of exact source parity.
          const routeRegistry=window.__NL_MOBILE_RECRUIT__.routeRegistry();
          const acquisitionBreakdown={total:routeRegistry.length,counts:{},sourceCounts:{},unresolved:[],noRuntimeRoute:[],rows:routeRegistry};
          for(const row of routeRegistry){
            acquisitionBreakdown.counts[row.classification]=(acquisitionBreakdown.counts[row.classification]||0)+1;
            acquisitionBreakdown.sourceCounts[row.sourceMethod]=(acquisitionBreakdown.sourceCounts[row.sourceMethod]||0)+1;
            if(!row.source&&!row.guide)acquisitionBreakdown.unresolved.push({id:row.id,sourceId:row.sourceId,name:row.name,access:row.access,fallback:row.fallback});
            if(row.classification==='NO_RUNTIME_ROUTE')acquisitionBreakdown.noRuntimeRoute.push(row.id);
          }
          const routeRegistryOk=routeRegistry.length===373&&new Set(routeRegistry.map(x=>x.id)).size===373&&
            routeRegistry.every(row=>row.source||row.guide||row.fallback)&&acquisitionBreakdown.noRuntimeRoute.length===0;
          const r7GateBase=structuredClone(q.getGame()),r7GateEvidence=[];
          const r7Routes=routeRegistry.filter(row=>['wiki-map-8','wiki-map-13','wiki-map-15'].includes(row.source?.mapGate?.mapId)&&row.source?.mapGate?.classification==='SIMULATED_RETIRED_MAP_SAME_CHAPTER_COMPLETION');
          for(const mapId of ['wiki-map-8','wiki-map-13','wiki-map-15']){
            const map=c.map(mapId),routes=r7Routes.filter(row=>row.source.mapGate.mapId===mapId);
            const g=structuredClone(r7GateBase);g.silver=100000000;g.buildings.tavern=Math.max(1,g.buildings.tavern||0);g.nlClassicA.talkUsed=0;g.nlContentC.mobileCommanderLevel=440;
            for(const n of map.npcs)delete g.nlContentC.cleared[n.id];
            q.setGame(g);
            const quote=id=>window.__NL_MOBILE_RECRUIT__.sourceQuote(id);
            const blocked=routes.every(row=>quote(row.id)?.ready===false);
            const almost=structuredClone(q.getGame());for(const n of map.npcs.slice(0,-1))almost.nlContentC.cleared[n.id]=true;q.setGame(almost);
            const partialBlocked=routes.every(row=>quote(row.id)?.ready===false);
            const done=structuredClone(q.getGame());done.nlContentC.cleared[map.npcs.at(-1).id]=true;q.setGame(done);
            const ready=routes.every(row=>quote(row.id)?.ready===true);
            r7GateEvidence.push({mapId,count:routes.length,blocked,partialBlocked,ready});
          }
          const r7ChapterRoutesOK=r7Routes.length===22&&r7GateEvidence.every(x=>x.count>0&&x.blocked&&x.partialBlocked&&x.ready);
          q.setGame(r7GateBase);
          const sourceMoraleBranchesOk=[['3973',145],['3975',100]].every(([sourceId,survival])=>{
            const record=c.mobileHeroRecord('mobile-vng-hero-'+sourceId),skill=record?.stages?.find(t=>t.q===6)?.skill;
            const d=skill&&c.describeSkill(skill,'infantry',false,[]);
            const rows=d?.sourceMoraleEffects||[];
            return rows.some(x=>x.scope==='self'&&x.amount===500&&x.condition==='TARGET_KILLED')&&
              rows.some(x=>x.scope==='self'&&x.amount===survival&&x.condition==='TARGET_SURVIVES')&&
              !rows.some(x=>x.amount===500&&(x.scope!=='self'||x.condition!=='TARGET_KILLED'));
          });
          let extraUnits=true;
          for(const id of extraIds){const roster=q.getGame();roster.slots=[id,...roster.slots.slice(1)];q.setGame(roster);
            const unit=c.p2Unit(id,'p',0,1),row=extraRows.find(x=>x.id===id),sourceSkill=c.mobileHeroSkill(id)?.tag||row.record?.skill?.name;
            if(!unit||unit.nlMobileHero?.sourceId!==row.record?.id||!sourceSkill||unit.skill!==sourceSkill)extraUnits=false;
          }
          const extraSave=structuredClone(q.getGame());q.setGame(extraSave);
          const extraSaveOk=extraIds.every(id=>q.getGame().roster.includes(id)&&c.mobileHeroRecord(id)?.id===id.split('-').at(-1))&&q.getGame().version===5;
          q.setGame(heroBase);
          document.querySelector('.nav[data-tab="equipment"]')?.click();
          // Enter the actual deferred warehouse before selecting its read-only Wiki.
          document.querySelector('[data-nlux-item-route="warehouse"]')?.click();
          document.querySelector('[data-nl-consumables-bridge] [data-nli-item-mode="wiki"]')?.click();
          const wikiResults=Number(document.querySelector('[data-nli-items-results]')?.getAttribute('data-nli-items-results'));
          const wikiPageCards=document.querySelectorAll('[data-nl-consumables-bridge] [data-nl-art-item]').length;
          document.querySelector('[data-nli-item-mode="bag"]')?.click();
          const g=q.getGame(),id=g.roster[0];
          g.lastTick=Date.now()+86400000;g.cleared=Array.from({length:28},(_,i)=>i+1);g.silver=1000000;g.grain=1000000;
          g.slots=[id,null,null,null,null,null,null,null,null];
          g.hero[id].troops=3000;g.hero[id].level=60;
          g.nlClassicA.orders=60;g.towerFloor=20;g.activity.towerTries=3;
          q.setGame(g);
          const plans=Array.from({length:480},(_,i)=>c.towerPlan(i+21));
          const styles=new Set(plans.map(p=>p?.aiStyle)),arcs=new Set(plans.map(p=>p?.arcId));
          const counts=plans.map(p=>p?.units.length),keys=plans.map(p=>p?.id);
          const planDiversity=new Set(plans.map(p=>JSON.stringify([p?.aiStyle,p?.boss,p?.units?.map(u=>[u.slot,u.role,u.skill])]))).size;
          const skillAudit=c.skillAudit();
          const sourceStatusSamples={},sourceStatus121Magnitudes={};
          for(let mapId=1;mapId<=400;mapId++){
            const map=c.map('wiki-map-'+mapId);if(!map)continue;
            for(let npcIndex=0;npcIndex<(map.npcs||[]).length;npcIndex++){
              const npc=map.npcs[npcIndex];
              for(const unit of npc.units||[]){
                for(const id of ['2','33','34','50','58','74','184','54','55','51','85','108','29','65','68','123','124','127','121','152','99','122','92']){
                  const effect=(unit.effects||[]).find(row=>String(row.id)===id);if(!effect||!unit.skill?.desc)continue;
                  const descriptor=c.describeSkill(unit.skill,unit.role||'infantry',npc.boss,unit.effects);
                  const app=descriptor?.sourceApplications?.find(row=>row.sourceId===id);
                  if(app){const sample={mapId,npcId:npc.id,npcIndex,slot:unit.slot,skill:unit.skill,effect,app};sourceStatusSamples[id]||=sample;sourceStatusSamples[id+'-'+app.scope]||=sample;if(id==='58'&&app.scope==='lowest-ally')sourceStatusSamples['58-lowest']||=sample;if(id==='108'&&Number.isFinite(app.sourceMagnitude))sourceStatusSamples['108-exact']||=sample;if(id==='121'&&Number.isFinite(app.sourceMagnitude))sourceStatus121Magnitudes[String(app.sourceMagnitude)]=app;}
                }
              }
            }
          }
          const planCoverage=plans.every((p,i)=>p&&p.floor===i+21&&p.provenance==='PROJECT_SIMULATED'&&p.generated===(p.floor>=101)&&p.units.every(u=>u.slot>=0&&u.slot<9&&u.role&&u.skill));
          const planCounts=counts.every((v,i)=>{const n=i+21;return v===(n<=30?3:n<=50?4:n<=100?5:n<=200?4:5);});
          const reward21=c.towerRewards(21),reward30=c.towerRewards(30),reward29=c.towerRewards(29),reward500=c.towerRewards(500),plan420=c.towerPlan(420),plan500=c.towerPlan(500);
          const checks={loaded:true,coverage:c.counts.maps===249&&c.counts.npcs===5063&&c.counts.legacyNpcCount===4903&&c.counts.runtimeHeroes===374&&c.counts.mobileHeroDetails===373&&c.counts.mobileExtraRosterHeroes===6&&c.counts.mobileBuffs===320&&c.mobileBuffCount()===320&&c.tiers()===40,
            mobileExtraHeroRecruitment:exactBlocked&&arenaExchangeOk&&tokenRoutesOk&&extraBought.every(Boolean)&&extraRows.every(x=>x.record&&x.record.leadership>0&&x.quality?.growth)&&extraSaveOk,
            mobileExtraHeroP2Runtime:extraUnits,
            mobileSourceAcquisitionRegistry:acquisitionRegistryOk&&routeRegistryOk,mobileSourceAcquisitionDiagnostics:acquisitionBreakdown,r7ChapterRoutes:r7ChapterRoutesOK,r7ChapterRoutesDiagnostics:r7GateEvidence,mobileSourceHeroConditionalMorale:sourceMoraleBranchesOk,
            mobileItemSourceCatalogue:itemCounts?.mobileSourceCatalogueIds===746&&wikiResults===746,
            mobileItemRuntimeCount:itemCounts?.mobilePlayable===itemCounts?.sourceSpecificActive+itemCounts?.sourceGenericFallbacks&&itemCounts?.mobilePlayable===746&&itemCounts?.sourceSpecificActive===itemCounts?.sourceRouteMaterials+itemCounts?.sourceEliteMaterials+itemCounts?.sourceBundles+itemCounts?.sourceExchangeMaterials+itemCounts?.sourceGifts+itemCounts?.sourceResetItems+itemCounts?.sourceCraftNewMaterials+itemCounts?.sourceSeriesNewMaterials&&itemCounts?.sourceRouteMaterials===34&&itemCounts?.sourceEliteMaterials===6&&itemCounts?.sourceGenericFallbacks===585&&itemCounts?.mobileSourceReferenceOnly===0,
            mobileItemGenericFallback:itemFallbackProbe?.ok&&itemFallbackProbe?.duplicateOpen&&itemFallbackProbe?.processed,
            mobileItemSourceExactBundlesRuntime:exactSourceItemPass,
            d03VoucherRuntime:!!d03VoucherRuntime,d03OwnedVoucherFloor,d03VoucherDiagnostics,
            mobileItemCatalogueUI:wikiResults===746&&wikiPageCards===24,
            towerPlanCoverage:planCoverage&&new Set(keys).size===480&&arcs.size===48&&styles.size===4&&planCounts&&planDiversity>=400,
            towerPlanDiversity:planDiversity>=400,
            towerBossRewards:plans.filter(p=>p.chapterBoss).length===48&&reward30.silver-reward29.silver>420&&reward30.soul>reward21.soul,
            tower420And500Milestones:plan420?.generated&&plan420?.chapterBoss&&plan500?.generated&&plan500?.chapterBoss&&plan500?.floor===500&&reward500.silver>reward21.silver&&c.towerPlan(501)===null,
            mobileNpcSkillAudit:skillAudit.totalUnits===25195&&skillAudit.sourceExactUnits===23944&&
              skillAudit.sourceExactWithNameAndDescription===23944&&skillAudit.sourceExactSkillNames===694&&
              skillAudit.sourceExactDamageAdapted>5000&&skillAudit.sourceExactHealAdapted>1000&&
              skillAudit.sourceExactMoraleAdapted>0&&skillAudit.sourceMoraleVariablesSimulated>0&&skillAudit.sourceMoraleVariablesUnresolved===0&&skillAudit.sourceEffectUnits===18250&&
              skillAudit.sourceEffectRows===36480&&skillAudit.sourceEffectIds===134&&skillAudit.sourceEffectNames===134&&
              skillAudit.sourceStatusAdapted>3000&&skillAudit.sourceStatusAdaptedUnits>3000&&skillAudit.sourceStatusIds>=139&&skillAudit.legacySourceStatusIds+skillAudit.newSourceStatusIds.length===skillAudit.sourceStatusIds&&
              ['92','99','122'].every(id=>skillAudit.newSourceStatusIds.includes(id))&&
              skillAudit.simulatedFallback>0&&skillAudit.sourceEdition==='CURRENT_VNG_MOBILE_WIKI_VIETNAMESE'};
          checks.mobileNpcSkillAuditStats=skillAudit;
          const mixed=c.describeSkill({name:'Loạn Thế Mưu Quyền',desc:'[Kế Sách] Toàn phe địch gây 3 lần sát thương, lần lượt thành 920%/100%/100% Mưu Công, Mưu Phòng của mục tiêu giảm 25%, duy trì 2 lượt. Trị liệu toàn phe ta (Mức trị liệu bằng 20% Mưu Công). Bản thân hồi 50+{X} sĩ khí.'},'strategist',false,[{id:'20',name:'Giáng Sách Tường',detail:'25% · 2 lượt'}]);
          const suffixMorale=c.describeSkill({name:'Thiên Hạ Tam Ba',desc:'[Hỗ Trợ] Tướng khác của phe ta tăng 85+{X} sĩ khí, giảm 20 sĩ khí toàn phe địch.'},'support',false,[]);
          checks.i03MixedDamageHealDescriptor=mixed.pattern==='all'&&mixed.kind==='magic'&&mixed.mult===9.2&&mixed.sourceHitCount===3&&mixed.sourceHitMultipliers.length===3&&Math.abs(mixed.sourceHitMultipliers[1]*9.2-1)<1e-9&&mixed.sourcePostDamageHeal?.count===1&&mixed.sourcePostDamageHeal?.mult===.2;
          const r2AxisProbe={skill:{name:'QA R2 - Tam Hệ',desc:'[C. Pháp] [120 sĩ khí] Toàn phe địch gây 3 lần sát thương, lần lượt bằng 100% Vật Công/150% Pháp Công/200% Mưu Công.'},role:'cavalry',effects:[]};
          const r2Axes=c.describeSkill(r2AxisProbe.skill,r2AxisProbe.role,false,[]);
          const r2Unknown=c.describeSkill({...r2AxisProbe.skill,desc:r2AxisProbe.skill.desc+' [Hiệu ứng chưa hỗ trợ]'},r2AxisProbe.role,false,[]);
          checks.r2MixedDamageAxesDescriptor=r2Axes.sourceMoraleCost===120&&r2Axes.pattern==='all'&&r2Axes.kind==='physical'&&
            r2Axes.sourceHitCoefficientClassification==='SOURCE_EXACT_ORDERED_DAMAGE_AXES_AND_COEFFICIENTS'&&
            JSON.stringify(r2Axes.sourceHitKinds)===JSON.stringify(['physical','tactic','magic'])&&
            JSON.stringify(r2Axes.sourceHitMultipliers)===JSON.stringify([1,1.5,2])&&!c.mobileNpcSkillNeedsReplacement(r2Axes)&&c.mobileNpcSkillNeedsReplacement(r2Unknown);
          checks.i03PostposedMoraleRecipients=suffixMorale.sourceMoraleEffects.some(x=>x.scope==='enemies'&&x.delta===-20)&&suffixMorale.sourceMoraleEffects.some(x=>x.scope==='other-allies'&&x.delta>85)&&!suffixMorale.sourceMoraleEffects.some(x=>x.scope==='other-allies'&&x.delta<0);
          const simulatedNpc={slot:1,name:'QA NPC',skill:{name:'Kỹ năng thử',desc:'[Kế Sách] Gây sát thương và nhận [Hiệu ứng chưa hỗ trợ].'},effects:[]};
          const originalNpc=c.describeSkill(simulatedNpc.skill,'strategist',false,[]);
          const stableNpcA=c.mobileNpcPlayableSkill(simulatedNpc,'strategist',false,10,'qa-npc',false,originalNpc);
          const stableNpcB=c.mobileNpcPlayableSkill(simulatedNpc,'strategist',false,10,'qa-npc',false,originalNpc);
          checks.dNpcPlayableReplacement=c.mobileNpcSkillNeedsReplacement(originalNpc)&&stableNpcA.npcSkillAdapter?.policy==='ROLE_MATCHED_STABLE_HERO_POOL'&&
            stableNpcA.mult>0&&stableNpcA.mult<=2.5&&stableNpcA.tag===stableNpcB.tag&&JSON.stringify(stableNpcA)===JSON.stringify(stableNpcB)&&
            !c.mobileNpcPlayableSkill(simulatedNpc,'strategist',false,10,'qa-npc',true,originalNpc).npcSkillAdapter;
          checks.mobileItemSourceCatalogueStats=itemCounts;
          checks.mobileItemGenericFallbackStats=itemFallbackProbe;
          const mobileRoles={infantry:'1',spear:'10',cavalry:'11',archer:'12',strategist:'13'};
          const troopRuntimeCoverage=c.mobileTroopRuntimeCoverage();
          checks.mobileTroopRuntimeCoverage=troopRuntimeCoverage.sourceProfiles===408&&troopRuntimeCoverage.playerSelectableProfiles===225&&
            troopRuntimeCoverage.campaignFormationUnits===23944&&troopRuntimeCoverage.campaignResolvedSourceIds===346&&
            troopRuntimeCoverage.campaignUnknownSourceIds===0&&troopRuntimeCoverage.campaignMaps===249&&
            troopRuntimeCoverage.campaignNpcs===5063&&troopRuntimeCoverage.sourceTraitsBound===21&&
            troopRuntimeCoverage.sourceCatalogueOnlyProfiles===0&&troopRuntimeCoverage.sourceTrialProfiles===43;
          checks.mobileTroopRuntimeCounts=troopRuntimeCoverage;
          const troopProfileAudit=c.mobileTroopRuntimeProfileAudit();
          checks.mobileTroopProfileRuntimeAll=troopProfileAudit.profiles===408&&troopProfileAudit.applied===408&&
            troopProfileAudit.attackDefenseExact&&troopProfileAudit.criticalExact&&troopProfileAudit.counterChanceExact;
          checks.mobileTroopProfileRuntimeAudit=troopProfileAudit;
          const mobileProbe={troop:'archer',type:'archer',atk:100,catk:100,matk:100,def:100,tdef:100,mdef:100,crit:.2};
          c.applyMobileTroopProfile(mobileProbe,'p');
          checks.mobileTroopSource= c.mobileTroopCount()===408&&Object.entries(mobileRoles).every(([role,id])=>c.mobileTroopSourceId(role)===id&&c.mobileTroopProfile(role)?.id===id);
          checks.mobileTroopCoefficients=mobileProbe.atk===85&&mobileProbe.catk===125&&mobileProbe.matk===85&&mobileProbe.def===15&&mobileProbe.tdef===10&&mobileProbe.mdef===20&&Math.abs(mobileProbe.crit-.11)<1e-9&&mobileProbe.nlMobileTroop?.id==='12';
          const mobileBefore=q.getGame(),mobileCandidate=mobileBefore.roster.find(heroId=>c.p2Unit(heroId,'p',0,1)?.type==='infantry');
          if(mobileCandidate){
            const mobileGame=JSON.parse(JSON.stringify(mobileBefore));mobileGame.troopModes[mobileCandidate]='spear';
            if(mobileGame.nlClassicWebB4?.assigned)delete mobileGame.nlClassicWebB4.assigned[mobileCandidate];
            q.setGame(mobileGame);const liveMobile=c.p2Unit(mobileCandidate,'p',0,1);
            checks.mobileTroopLiveP2=liveMobile?.nlMobileTroop?.id==='10'&&liveMobile.atk>0&&liveMobile.def>0;
          }else checks.mobileTroopLiveP2=false;
          q.setGame(mobileBefore);
          const eliteBefore=q.getGame(),eliteFixture=structuredClone(eliteBefore),eliteOwner=eliteFixture.roster.find(h=>c.mobileHeroTroopAllowed(h,3));
          eliteFixture.troopModes={...(eliteFixture.troopModes||{}),[eliteOwner]:'cavalry'};
          eliteFixture.nlContentC={...(eliteFixture.nlContentC||{}),mobileTroopAssigned:{...(eliteFixture.nlContentC?.mobileTroopAssigned||{}),[eliteOwner]:'11'},mobileEliteUnlocked:{'5':true},mobileEliteLevels:{'5':1},mobileElitePending:{},mobileEliteSkills:{'5':[1,0,1]},mobileEliteAssigned:{[eliteOwner]:'5'}};
          q.setGame(eliteFixture);
          const eliteProbe={id:eliteOwner,team:'p',troop:'cavalry',type:'cavalry',hp:51,maxHp:100,atk:100,catk:100,matk:100,def:100,tdef:100,mdef:100};
          c.applyMobileTroopProfile(eliteProbe,'p');
          const eliteHigh=c.mobileEliteConditionalBonuses(eliteProbe);eliteProbe.hp=50;const eliteLow=c.mobileEliteConditionalBonuses(eliteProbe);
          checks.mobileEliteConditionalCombat=eliteProbe.nlMobileElite?.plans?.some(p=>p.pos===2&&p.conditionalAttack===.2&&p.conditionalDefense===.2)&&eliteHigh.attack===.2&&eliteHigh.defense===0&&eliteLow.attack===0&&eliteLow.defense===.2;
          q.setGame(eliteBefore);
          // Select an eligible archer. The starter roster may have no
          // verified archer pair, so use the controlled owner in that case.
          function archerFixture(){
            const g=structuredClone(eliteBefore);
            const owner=[...g.roster,'huang'].find(h=>c.mobileHeroTroopAllowed(h,4));
            if(!owner)throw Error('Missing compatible archer for elite probes');
            if(!g.roster.includes(owner)){
              g.roster.push(owner);
              g.hero[owner]=structuredClone(g.hero[g.slots.find(Boolean)]);
            }
            g.slots=[owner,...g.slots.filter(h=>h&&h!==owner).slice(0,4),...Array(9).fill(null)].slice(0,9);
            return [g,owner];
          }
          const [noBuffFixture,noBuffOwner]=archerFixture();
          noBuffFixture.slots=[noBuffOwner,...noBuffFixture.slots.slice(1)];noBuffFixture.troopModes={...(noBuffFixture.troopModes||{}),[noBuffOwner]:'archer'};
          if(noBuffFixture.hero[noBuffOwner]){noBuffFixture.hero[noBuffOwner].troops=3000;noBuffFixture.hero[noBuffOwner].level=60;}
          noBuffFixture.nlContentC={...(noBuffFixture.nlContentC||{}),mobileTroopAssigned:{...(noBuffFixture.nlContentC?.mobileTroopAssigned||{}),[noBuffOwner]:'12'},mobileEliteUnlocked:{'8':true},mobileEliteLevels:{'8':1},mobileElitePending:{},mobileEliteSkills:{'8':[1,1,0]},mobileEliteAssigned:{[noBuffOwner]:'8'}};
          q.setGame(noBuffFixture);q.beginBattle(1,'campaign');
          const noBuffBattle=q.debugBattle(),noBuffActor=noBuffBattle?.p.find(u=>u.id===noBuffOwner),noBuffPrimary=noBuffBattle?.e.find(u=>u.hp>0),noBuffTarget=noBuffBattle?.e.find(u=>u.hp>0&&u.slot%3===noBuffPrimary?.slot%3);
          const noBuffEvent=noBuffBattle?.events?.find(e=>e.actor===noBuffActor?.name&&e.mobileSourceEliteBattleStart===true);
          const noBuffStatus=noBuffTarget?.effects?.find(e=>e.kind==='mobile-source-no-buffs'&&e.turns===2);
          checks.mobileEliteHuuNhuocInP2=!!noBuffEvent&&noBuffActor?.nlMobileElite?.plans?.some(p=>p.pos===1&&p.noBuffsLine&&p.battleStart)&&noBuffStatus?.mobileSource?.sourceEffectId==='77'&&noBuffStatus.mobileSource.dispelPolicy==='unremovable'&&noBuffBattle?.opening?.e?.find(u=>u.slot===noBuffTarget?.slot)?.effects?.some(e=>e.kind==='mobile-source-no-buffs');
          q.closeBattle('city');q.setGame(structuredClone(noBuffFixture));
          // I07: the stage-1 template must never own opening effects for a
          // Mobile objective. Check the actual enemy and recorded opening.
          const mobileOpeningNpc=c.nextNpc()?.n,mobileOpeningStarted=!!mobileOpeningNpc&&c.startNpc(mobileOpeningNpc.id);
          const mobileOpeningBattle=q.debugBattle(),mobileOpeningActor=mobileOpeningBattle?.p.find(u=>u.id===noBuffOwner);
          const mobileOpeningEvents=mobileOpeningBattle?.events?.filter(e=>e.actor===mobileOpeningActor?.name&&e.mobileSourceEliteBattleStart===true)||[];
          const affected=mobileOpeningBattle?.e.filter(u=>u.effects?.some(e=>e.kind==='mobile-source-no-buffs'&&e.mobileSource?.sourceEffectId==='77'))||[];
          checks.i07ActualObjectiveOpening=mobileOpeningStarted&&mobileOpeningBattle?.nlContentC?.id===mobileOpeningNpc.id&&
            mobileOpeningEvents.length===1&&affected.length>0&&affected.every(u=>
              mobileOpeningBattle.opening?.e?.find(x=>x.slot===u.slot)?.effects?.some(e=>e.kind==='mobile-source-no-buffs')&&
              mobileOpeningEvents[0].state?.e?.find(x=>x.slot===u.slot)?.effects?.some(e=>e.kind==='mobile-source-no-buffs'));
          q.closeBattle('city');q.setGame(eliteBefore);
          const canDamFixture=structuredClone(eliteBefore),canDamOwner=canDamFixture.roster.find(h=>c.mobileHeroTroopAllowed(h,1))||canDamFixture.roster[0];
          canDamFixture.slots=[canDamOwner,...canDamFixture.slots.filter(h=>h!==canDamOwner)];canDamFixture.troopModes={...(canDamFixture.troopModes||{}),[canDamOwner]:'infantry'};
          canDamFixture.nlContentC={...(canDamFixture.nlContentC||{}),mobileTroopAssigned:{...(canDamFixture.nlContentC?.mobileTroopAssigned||{}),[canDamOwner]:'1'},mobileEliteUnlocked:{'12':true},mobileEliteLevels:{'12':5},mobileElitePending:{},mobileEliteSkills:{'12':[0,0,1]},mobileEliteAssigned:{[canDamOwner]:'12'}};
          q.setGame(canDamFixture);q.beginBattle(1,'campaign');
          const canDamBattle=q.debugBattle(),canDamActor=canDamBattle?.p.find(u=>u.id===canDamOwner),canDamPlan=canDamActor?.nlMobileElite?.plans?.find(p=>p.pos===2);if(canDamActor)canDamActor.morale=0;if(canDamPlan)canDamPlan.highImmunity=1;
          const canDamEventStart=canDamBattle?.events?.length||0;if(canDamActor)q.perform(canDamActor);
          const canDamEvent=canDamBattle?.events?.[canDamEventStart],canDamDefense=canDamActor?.effects?.find(e=>Number(e.mobileSourceValues?.['wiki-def'])===.6),canDamImmune=canDamBattle?.p.flatMap(u=>u.effects||[]).find(e=>e.kind==='mobile-source-debuff-immune'&&e.mobileSource?.sourceName==='Can Đảm Tinh Nhuệ');
          checks.mobileEliteCanDamEffectSpecificDispel=!!canDamEvent&&canDamEvent.mode!=='stunned'&&canDamPlan?.undispellable===false&&canDamPlan?.highImmunityUndispellable===true&&canDamDefense?.mobileSource?.dispelPolicy==='removable'&&canDamImmune?.mobileSource?.dispelPolicy==='undispellable';
          q.closeBattle('city');q.setGame(eliteBefore);
          const turnStartFixture=structuredClone(eliteBefore),turnStartOwner=turnStartFixture.roster.find(h=>c.mobileEliteForceRole(h)==='cavalry')||turnStartFixture.roster[0];
          turnStartFixture.slots=[turnStartOwner,...turnStartFixture.slots.filter(h=>h!==turnStartOwner)];turnStartFixture.troopModes={...(turnStartFixture.troopModes||{}),[turnStartOwner]:'cavalry'};
          turnStartFixture.nlContentC={...(turnStartFixture.nlContentC||{}),mobileTroopAssigned:{...(turnStartFixture.nlContentC?.mobileTroopAssigned||{}),[turnStartOwner]:'11'},mobileEliteUnlocked:{'32':true},mobileEliteLevels:{'32':1},mobileElitePending:{},mobileEliteSkills:{'32':[0,0,1]},mobileEliteAssigned:{[turnStartOwner]:'32'}};
          q.setGame(turnStartFixture);q.beginBattle(1,'campaign');
          const turnStartBattle=q.debugBattle(),turnStartActor=turnStartBattle?.p.find(u=>u.id===turnStartOwner),turnStartKind=turnStartActor&&'mobile-wiki-elite-'+turnStartActor.id+'-2-protect';
          const openingWithoutProtection=!(turnStartBattle?.opening?.p||[]).some(u=>u.effects?.some(e=>e.kind===turnStartKind));
          const turnStartEventStart=turnStartBattle?.events?.length||0;if(turnStartActor)q.perform(turnStartActor);
          const turnStartEvents=turnStartBattle?.events||[],turnStartEvent=turnStartEvents.find(e=>e.mobileSourceEliteOwnerTurnStart===true),turnStartAction=turnStartEvents.find(e=>e.actor===turnStartActor?.name&&e.mode!=='elite-turn-start'&&e.mode!=='elite-battle-start'),turnStartProtection=turnStartBattle?.p.every(u=>u.effects?.some(e=>e.kind===turnStartKind&&Number(e.mobileSourceValues?.wikiTaken)===-.15&&e.turns===2));
          checks.mobileElitePhiHungOwnerTurnStart=turnStartActor?.nlMobileElite?.plans?.some(p=>p.pos===2&&p.ownerTurnStart===true&&p.first===7)&&openingWithoutProtection&&!!turnStartEvent&&turnStartEvent.turn===1&&turnStartEvents.indexOf(turnStartEvent)<turnStartEvents.indexOf(turnStartAction)&&turnStartEvents.indexOf(turnStartEvent)>=turnStartEventStart&&!!turnStartAction&&turnStartProtection;
          q.closeBattle('city');q.setGame(eliteBefore);
          const procFixture=structuredClone(eliteBefore),procOwner=procFixture.roster.find(h=>c.mobileEliteForceRole(h)==='cavalry');
          procFixture.slots=[procOwner,...procFixture.slots.slice(1)];
          procFixture.nlContentC={...(procFixture.nlContentC||{}),mobileTroopAssigned:{...(procFixture.nlContentC?.mobileTroopAssigned||{}),[procOwner]:'11'},mobileEliteUnlocked:{'26':true},mobileEliteLevels:{'26':1},mobileElitePending:{},mobileEliteSkills:{'26':[1,0,0]},mobileEliteAssigned:{[procOwner]:'26'}};
          q.setGame(procFixture);q.beginBattle(1,'campaign');
          const procBattle=q.debugBattle(),procActor=procBattle?.p.find(u=>u.id===procOwner),procTarget=procBattle?.e.find(u=>u.hp>0&&Math.floor(u.slot/3)===Math.floor(procActor?.slot/3));
          const procPlan=procActor?.nlMobileElite?.plans?.find(p=>p.pos===0);if(procPlan)procPlan.extraDebuff=1;
          const procEvent={actor:procActor?.name,mode:'normal',hits:procTarget?[{team:'e',slot:procTarget.slot}]:[],description:'QA'};
          const procApplied=procActor&&procTarget&&c.wikiEliteApply(procActor,procEvent);
          const procStatuses=procTarget?.effects?.filter(e=>['mobile-source-no-buffs','mobile-source-no-heal'].includes(e.kind)&&e.turns===2)||[];
          checks.mobileEliteDualProcInP2=!!procApplied&&procPlan?.extraDebuff===1&&procStatuses.some(e=>e.mobileSource?.sourceEffectId==='77'&&e.mobileSource.dispelPolicy==='unremovable')&&procStatuses.some(e=>e.mobileSource?.sourceEffectId==='17'&&e.mobileSource.dispelPolicy==='unremovable');
          // A skipped owner turn expires a first-turn passive without granting its effect.
          let d03PassiveSkippedTurn=false,d03EliteFollowupNoMorale=false;
          if(procActor&&procTarget){
            procActor.nlMobileHeroBuild={passives:[{name:'QA first-turn passive',desc:'1 lượt đầu trận, mỗi lượt bản thân tăng 20 sĩ khí.'}]};
            procActor.nlMobilePassiveTurns=0;procActor.morale=0;
            const skipped=c.mobileApplyTurnPassives(procActor,{actor:procActor.name,mode:'stunned',description:'QA',hits:[]});
            const afterSkipped=procActor.morale;
            const after=c.mobileApplyTurnPassives(procActor,{actor:procActor.name,mode:'normal',description:'QA',hits:[]});
            d03PassiveSkippedTurn=skipped.length===0&&after.length===0&&afterSkipped===0&&procActor.morale===0&&procActor.nlMobilePassiveTurns===2;
            procActor.nlMobileElite={plans:[{pos:0,phase:'normal',pattern:'single',repeat:2,mult:.1,noMorale:true}]};
            procTarget.hp=procTarget.maxHp=1000000;procTarget.morale=17;
            const followup={actor:procActor.name,mode:'normal',description:'QA',hits:[{team:'e',slot:procTarget.slot}]};
            c.wikiEliteApply(procActor,followup);
            d03EliteFollowupNoMorale=followup.hits.some(h=>h.mobileSourceEliteFollowup===true)&&procTarget.hp>0&&procTarget.morale===17;
          }
          let d03HeroPassivePhases=false;
          if(procActor){
            procActor.nlMobileHeroBuild={passives:[
              {name:'QA opening',desc:'Khai chiến, bản thân tăng 20 sĩ khí.'},
              {name:'QA before',desc:'Trước khi hành động, bản thân tăng 10 sĩ khí.'},
              {name:'QA normal',desc:'Khi đánh thường, bản thân tăng 5 sĩ khí.'}]};
            delete procActor.nlMobileHeroOpeningApplied;procActor.nlMobilePassiveTurns=0;procActor.morale=0;
            const opening=c.mobileHeroPhasePassives(procActor,'opening'),duplicate=c.mobileHeroPhasePassives(procActor,'opening');
            const before=c.mobileHeroPhasePassives(procActor,'before'),after=c.mobileApplyTurnPassives(procActor,{actor:procActor.name,mode:'normal',description:'QA',hits:[]});
            d03HeroPassivePhases=opening.labels.length===1&&duplicate.labels.length===0&&before.labels.length===1&&after.length===1&&procActor.morale===35;
          }
          let d03ReactiveRuntime=false;
          if(procActor&&procTarget){
            procActor.nlMobileHeroBuild={passives:[
              {name:'QA receive',desc:'Khi nhận sát thương, bản thân tăng 10 sĩ khí.'},
              {name:'QA counter',desc:'Khi phản kích, bản thân tăng 5 sĩ khí.'},
              {name:'QA threshold',desc:'Khi binh lực dưới 50%, hồi 10% binh lực.'}]};
            procActor.hp=400;procActor.maxHp=1000;procActor.morale=0;procActor.effects=[];
            const received=c.mobileHeroReactiveDispatch(procActor,'damaged',{target:procTarget}),counter=c.mobileHeroReactiveDispatch(procActor,'counter',{target:procTarget});
            const crossing=c.mobileHeroReactiveDispatch(procActor,'threshold',{before:{hp:800,maxHp:1000,morale:0}}),noCross=c.mobileHeroReactiveDispatch(procActor,'threshold',{before:{hp:400,maxHp:1000,morale:0}});
            d03ReactiveRuntime=received.labels.length===1&&counter.labels.length===1&&crossing.labels.length===1&&noCross.labels.length===0&&procActor.morale===15&&procActor.hp===500;
          }
          checks.d03ReactiveRuntime=d03ReactiveRuntime;
          let r7PassiveWindow=false,r7PassiveStack=false,r7FormationDynamic=false;
          if(procActor&&procActor.hp>0){
            procActor.effects=[];procActor.morale=0;procActor.nlMobilePassiveTurns=0;
            procActor.nlMobileHeroBuild={passives:[{name:'QA limited morale',desc:'Lượt đánh thứ 2-3, mỗi lượt bản thân tăng 20 sĩ khí.'}]};
            const sequence=[];for(let i=0;i<4;i++){c.mobileApplyTurnPassives(procActor,{actor:procActor.name,mode:'normal',description:'QA',hits:[]});sequence.push(procActor.morale);}
            r7PassiveWindow=JSON.stringify(sequence)===JSON.stringify([0,20,40,40]);
            procActor.nlMobileHeroBuild={passives:[{name:'QA stacked magic',desc:'Khi bắt đầu lượt, Mưu Công của bản thân tăng 10%, có thể cộng dồn.'}]};
            c.mobileHeroPhasePassives(procActor,'before');c.mobileHeroPhasePassives(procActor,'before');
            r7PassiveStack=procActor.effects.some(e=>e.mobileSourceValues?.heroPassiveLayers===2&&Math.abs(e.mobileSourceValues?.['wiki-matk']-.2)<1e-9);

          }
          // Use a fresh native battle: preceding reactive fixtures can kill
          // every other friendly unit or leave a duplicate deployment slot.
          q.closeBattle('city');const formationFixture=structuredClone(eliteBefore);
          formationFixture.slots=[...new Set(formationFixture.roster)].slice(0,5).concat(Array(9).fill(null)).slice(0,9);
          q.setGame(formationFixture);q.beginBattle(1,'campaign');
          const formationBattle=q.debugBattle(),formationActor=formationBattle?.p[0],formationAlly=formationBattle?.p.find(u=>u!==formationActor&&u.hp>0);
          let r8FormationEvidence=null;
          if(formationActor&&formationAlly){
            formationActor.nlMobileElite={plans:[{perAllyAttack:.12,perAllyDefense:.06}]};
            const full=c.mobileEliteConditionalBonuses(formationActor),hp=formationAlly.hp;
            formationAlly.hp=0;const reduced=c.mobileEliteConditionalBonuses(formationActor);formationAlly.hp=hp;
            r8FormationEvidence={full,reduced,units:formationBattle.p.length};
            r7FormationDynamic=Math.abs(full.attack-reduced.attack-.12)<1e-9&&Math.abs(full.defense-reduced.defense-.06)<1e-9;
          }
          checks.r7PassiveWindow=r7PassiveWindow;checks.r7PassiveStack=r7PassiveStack;checks.r7FormationDynamic=r7FormationDynamic;
          checks.r8FormationDiagnostics=r8FormationEvidence;
          checks.r7EliteTiming=c.mobileElitePlan('20',2,'Khi bắt đầu lượt, 25% tăng cho bản thân 1 tầng Hộ Thuẫn, duy trì 2 lượt.').ownerTurnStart&&c.mobileElitePlan('22',1,'Khi bản thân bị tấn công sẽ hồi 6 sĩ khí. Hiệu quả không thể giải trừ.').battleStart&&c.mobileElitePlan('26',2,'Khi bản thân bị tấn công, 40% khiến kẻ tấn công chịu 1 tầng Giẫm Đạp, cộng dồn 5 tầng sẽ khiến mục tiêu bị Hỗn Loạn 1 lượt. Hiệu quả không thể giải trừ.').battleStart;
          checks.d03HeroPassivePhases=d03HeroPassivePhases;
          checks.dHeroPhaseExtensions=c.mobileHeroPassivePhase({desc:'Khi bắt đầu lượt, nếu bản thân bị khống chế, hồi 10% binh lực.'})==='before'&&c.mobileHeroPassivePhase({desc:'Từ lượt 3 trở đi, mỗi lượt khiến toàn phe địch chịu 600% Pháp Công, bản thân hồi 100 sĩ khí.'})==='after';
          checks.d03PassiveSkippedTurn=d03PassiveSkippedTurn;
          checks.d03EliteFollowupNoMorale=d03EliteFollowupNoMorale;
          q.closeBattle('city');q.setGame(eliteBefore);
          const soulFixture=structuredClone(eliteBefore),soulOwner=soulFixture.roster.find(h=>c.mobileHeroTroopAllowed(h,1));
          soulFixture.slots=[soulOwner,...soulFixture.slots.slice(1).map(h=>h===soulOwner?null:h)];
          soulFixture.troopModes={...(soulFixture.troopModes||{}),[soulOwner]:'infantry'};
          soulFixture.nlContentC={...(soulFixture.nlContentC||{}),mobileTroopAssigned:{...(soulFixture.nlContentC?.mobileTroopAssigned||{}),[soulOwner]:'1'},mobileEliteUnlocked:{'24':true},mobileEliteLevels:{'24':1},mobileElitePending:{},mobileEliteSkills:{'24':[1,1,0]},mobileEliteAssigned:{[soulOwner]:'24'}};
          q.setGame(soulFixture);q.beginBattle(1,'campaign');
          const soulBattle=q.debugBattle(),soulActor=soulBattle?.p.find(u=>u.id===soulOwner),soulTarget=soulBattle?.e.find(u=>u.hp>0);
          const soulEvent={actor:soulActor?.name,mode:'skill',hits:soulTarget?[{team:'e',slot:soulTarget.slot}]:[],description:'QA'};
          const soulFirst=soulActor&&soulTarget&&c.wikiEliteApply(soulActor,soulEvent),soulOnce=soulTarget?.effects?.find(e=>e.kind==='mobile-source-progressive-vulnerability'),soulOnceStack=soulOnce?.stacks,soulSourceId=soulOnce?.mobileSource?.sourceEffectId,soulMagnitude=soulOnce?.mobileSourceValues?.damageTakenIncreasePerTargetAction;
          const soulSecond=soulActor&&soulTarget&&c.wikiEliteApply(soulActor,{...soulEvent,hits:[{team:'e',slot:soulTarget.slot}]});
          const soulTwice=soulTarget?.effects?.find(e=>e.kind==='mobile-source-progressive-vulnerability');
          checks.mobileEliteSoulStacks=soulFirst&&soulSecond&&soulActor?.nlMobileElite?.plans?.some(p=>p.pos===1&&p.vulnerabilityLayers===1&&p.first===5)&&soulSourceId==='29'&&soulOnceStack===1&&soulMagnitude===.03&&soulTwice?.stacks===2&&soulTwice.mobileSource?.formulaClassification==='SOURCE_QUALITATIVE_WITH_SIMULATED_MAGNITUDE_AND_DURATION';
          q.closeBattle('city');q.setGame(eliteBefore);
          const cleanseFixture=structuredClone(eliteBefore),cleanseOwner=cleanseFixture.roster.find(h=>c.mobileHeroTroopAllowed(h,2));
          cleanseFixture.slots=[cleanseOwner,...cleanseFixture.slots.slice(1)];cleanseFixture.troopModes={...(cleanseFixture.troopModes||{}),[cleanseOwner]:'spear'};
          cleanseFixture.nlContentC={...(cleanseFixture.nlContentC||{}),mobileTroopAssigned:{...(cleanseFixture.nlContentC?.mobileTroopAssigned||{}),[cleanseOwner]:'10'},mobileEliteUnlocked:{'16':true},mobileEliteLevels:{'16':1},mobileElitePending:{},mobileEliteSkills:{'16':[0,0,1]},mobileEliteAssigned:{[cleanseOwner]:'16'}};
          q.setGame(cleanseFixture);q.beginBattle(1,'campaign');
          const cleanseBattle=q.debugBattle(),cleanseActor=cleanseBattle?.p.find(u=>u.id===cleanseOwner);
          cleanseActor?.effects?.push({kind:'mobile-source-control',turns:1,mobileSource:{dispelPolicy:'removable'},mobileSourceValues:{skipActionChance:1}});
          if(cleanseActor)cleanseActor.morale=0;
          const cleanseBeforeEvents=cleanseBattle?.events?.length||0;if(cleanseActor)q.perform(cleanseActor);
          const cleanseEvent=cleanseBattle?.events?.[cleanseBeforeEvents];
          checks.mobileEliteToshiPreAction=!!cleanseActor&&cleanseActor.nlMobileElite?.plans?.some(p=>p.pos===2&&p.cleanseBeforeAction===1&&p.first===15)&&!cleanseActor.effects?.some(e=>e.kind==='mobile-source-control')&&!!cleanseEvent&&cleanseEvent.mode!=='stunned'&&String(cleanseEvent.description||'').includes('trước hành động');
          q.closeBattle('city');q.setGame(eliteBefore);
          const [baiFixture,baiOwner]=archerFixture();
          baiFixture.slots=[baiOwner,...baiFixture.slots.filter(h=>h!==baiOwner)];
          baiFixture.troopModes={...(baiFixture.troopModes||{}),[baiOwner]:'archer'};
          baiFixture.nlContentC={...(baiFixture.nlContentC||{}),mobileTroopAssigned:{...(baiFixture.nlContentC?.mobileTroopAssigned||{}),[baiOwner]:'12'},mobileEliteUnlocked:{'27':true},mobileEliteLevels:{'27':5},mobileElitePending:{},mobileEliteSkills:{'27':[0,1,0]},mobileEliteAssigned:{[baiOwner]:'27'}};
          q.setGame(baiFixture);q.beginBattle(1,'campaign');
          const baiBattle=q.debugBattle(),baiActor=baiBattle?.p.find(u=>u.id===baiOwner),baiEnemySlots=(baiBattle?.e||[]).filter(u=>u.hp>0).map(u=>u.slot);
          for(const unit of baiBattle?.e||[]){unit.maxHp=Math.max(unit.maxHp,100000000);unit.hp=unit.maxHp;}
          if(baiActor)baiActor.morale=0;
          const baiEventStart=baiBattle?.events?.length||0;if(baiActor)q.perform(baiActor);
          const baiEvent=baiBattle?.events?.[baiEventStart],baiPreHits=(baiEvent?.hits||[]).filter(h=>h.mobileSourceElitePreAction),baiAttribute=baiActor?.effects?.find(e=>String(e.kind).startsWith('mobile-wiki-elite-'+baiOwner+'-1-attr-'));
          checks.mobileElitePhaoXaBeforeAction=!!baiActor?.nlMobileElite?.plans?.some(p=>p.pos===1&&p.allHitBeforeAction===.6&&p.attributeBeforeAction===6&&p.attributeStackCap===5)&&baiEnemySlots.length>0&&baiPreHits.length===baiEnemySlots.length&&baiPreHits.every((h,i)=>h.team==='e'&&h.slot===baiEnemySlots[i])&&(baiEvent?.hits||[]).slice(0,baiPreHits.length).every(h=>h.mobileSourceElitePreAction)&&baiEvent?.mobileSourceElitePreAction===true&&String(baiEvent?.description||'').includes('Pháo Xạ trước hành động')&&Number(baiAttribute?.mobileSourceValues?.['wiki-atk'])===.06&&baiAttribute?.mobileSource?.dispelPolicy==='removable';
          q.closeBattle('city');q.setGame(eliteBefore);
          const [baiWipeFixture,baiWipeOwner]=archerFixture();
          baiWipeFixture.slots=[baiWipeOwner,...baiWipeFixture.slots.filter(h=>h!==baiWipeOwner)];baiWipeFixture.troopModes={...(baiWipeFixture.troopModes||{}),[baiWipeOwner]:'archer'};
          baiWipeFixture.nlContentC={...(baiWipeFixture.nlContentC||{}),mobileTroopAssigned:{...(baiWipeFixture.nlContentC?.mobileTroopAssigned||{}),[baiWipeOwner]:'12'},mobileEliteUnlocked:{'27':true},mobileEliteLevels:{'27':5},mobileElitePending:{},mobileEliteSkills:{'27':[0,1,0]},mobileEliteAssigned:{[baiWipeOwner]:'27'}};
          q.setGame(baiWipeFixture);q.beginBattle(1,'campaign');
          const baiWipeBattle=q.debugBattle(),baiWipeActor=baiWipeBattle?.p.find(u=>u.id===baiWipeOwner);for(const unit of baiWipeBattle?.e||[]){unit.maxHp=10;unit.hp=10;}
          if(baiWipeActor)baiWipeActor.morale=0;if(baiWipeActor)q.perform(baiWipeActor);
          const baiWipeEvent=baiWipeBattle?.events?.[0];
          checks.mobileElitePhaoXaWipeReceipt=!!baiWipeBattle?.finished&&!!baiWipeEvent?.mobileSourceElitePreAction&&baiWipeEvent.mode==='elite-preaction'&&(baiWipeEvent.hits||[]).length>0&&baiWipeBattle.report?.events?.[0]?.mobileSourceElitePreAction===true;
          q.closeBattle('city');q.setGame(eliteBefore);
          const eliteFlowId='9',eliteFlowGame=structuredClone(eliteBefore),eliteSpent={},eliteLevelResults=[];
          eliteFlowGame.silver=100000000;eliteFlowGame.nlCity={...(eliteFlowGame.nlCity||{}),levels:{...(eliteFlowGame.nlCity?.levels||{}),nl_city_hall:500}};
          eliteFlowGame.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{'mobile-vng-item-856':1}};
          eliteFlowGame.nlContentC={...(eliteFlowGame.nlContentC||{}),mobileTroopAssigned:{},mobileEliteUnlocked:{},mobileEliteLevels:{},mobileElitePending:{},mobileEliteSkills:{},mobileEliteAssigned:{},mobileEliteRefundedReceipts:{},mobileEliteNationMode:'same'};
          q.setGame(eliteFlowGame);let eliteFlowOK=true;
          for(let targetLevel=1;targetLevel<=5;targetLevel++){
            const quote=c.mobileEliteUpgradeQuote(eliteFlowId);if(!quote||quote.to!==targetLevel){eliteFlowOK=false;break;}
            const silverBefore=q.getGame().silver,stock='mobile-vng-item-'+quote.material.id;
            if(!c.mobileEliteBuyMaterial(quote.material.id,quote.material.quantity)||q.getGame().silver!==silverBefore-quote.material.quantity*12)eliteFlowOK=false;
            eliteSpent[stock]=(eliteSpent[stock]||0)+quote.material.quantity;
            if(!c.mobileEliteUpgrade(eliteFlowId)){eliteFlowOK=false;break;}
            const pendingGame=q.getGame();if(!pendingGame.nlContentC.mobileElitePending[eliteFlowId]){eliteFlowOK=false;break;}
            pendingGame.nlContentC.mobileElitePending[eliteFlowId].readyAt=0;q.setGame(pendingGame);
            eliteLevelResults.push(c.mobileEliteLevel(eliteFlowId));
          }
          const eliteSkillQuote=c.mobileEliteSkillQuote(eliteFlowId,1);
          if(!eliteSkillQuote||eliteSkillQuote.requiredEliteLevel!==5)eliteFlowOK=false;
          else for(const cost of eliteSkillQuote.costs){
            const silverBefore=q.getGame().silver,stock='mobile-vng-item-'+cost.id;
            if(!c.mobileEliteBuyMaterial(cost.id,cost.quantity)||q.getGame().silver!==silverBefore-cost.quantity*12)eliteFlowOK=false;
            eliteSpent[stock]=(eliteSpent[stock]||0)+cost.quantity;
          }
          const eliteSkillPaid=!!eliteSkillQuote&&c.mobileEliteSkillUpgrade(eliteFlowId,1);
          const eliteFlowState=q.getGame(),eliteFlowOwner=eliteFlowState.slots.find(h=>h&&c.mobileHeroTroopAllowed(h,3))||eliteFlowState.roster.find(h=>c.mobileHeroTroopAllowed(h,3));
          if(!eliteFlowOwner)eliteFlowOK=false;
          if(eliteFlowOwner){if(!eliteFlowState.slots.includes(eliteFlowOwner)){const empty=eliteFlowState.slots.findIndex(x=>!x);eliteFlowState.slots[empty>=0?empty:0]=eliteFlowOwner;}eliteFlowState.nlContentC.mobileTroopAssigned[eliteFlowOwner]='11';eliteFlowState.troopModes={...(eliteFlowState.troopModes||{}),[eliteFlowOwner]:'cavalry'};q.setGame(eliteFlowState);}
          // Reopen a Save v5 with a stale reservation from a removed hero.
          const staleOwner='qa-removed-elite-owner',staleEliteSave=q.getGame();
          staleEliteSave.nlContentC.mobileEliteAssigned[staleOwner]=eliteFlowId;
          q.setGame(staleEliteSave);
          const eliteAssigned=!!eliteFlowOwner&&c.mobileEliteAssign(eliteFlowOwner,eliteFlowId);
          const eliteAssignedSave=q.getGame();
          checks.d04EliteStaleReservation=!!eliteAssigned&&eliteAssignedSave.version===5&&eliteAssignedSave.nlContentC.mobileEliteAssigned[eliteFlowOwner]===eliteFlowId&&!eliteAssignedSave.nlContentC.mobileEliteAssigned[staleOwner]&&eliteAssignedSave.nlContentC.mobileTroopLegacy[staleOwner]?.elite===eliteFlowId;
          q.setGame(structuredClone(eliteAssignedSave));q.beginBattle(1,'campaign');
          const eliteFlowBattle=q.debugBattle(),eliteFlowActor=eliteFlowBattle?.p.find(u=>u.id===eliteFlowOwner);
          checks.mobileElitePurchaseUpgradeSkillAndP2=eliteFlowOK&&eliteLevelResults.join(',')==='1,2,3,4,5'&&eliteSkillPaid&&c.mobileEliteSkillLevels(eliteFlowId)[1]===1&&eliteAssigned&&eliteFlowActor?.nlMobileElite?.id===eliteFlowId&&eliteFlowActor.nlMobileElite.plans.some(p=>p.pos===1&&p.damage===.3&&p.first===5);
          const eliteActionStart=eliteFlowBattle?.events?.length||0;if(eliteFlowActor){eliteFlowActor.morale=0;q.perform(eliteFlowActor);}
          const eliteAction=eliteFlowBattle?.events?.[eliteActionStart],eliteExactBuff=eliteFlowActor?.effects?.find(e=>Number(e.mobileSourceValues?.wikiDamage)===.3);
          checks.mobileEliteExactUndispellableP2=!!eliteAction&&eliteAction.mode!=='stunned'&&eliteExactBuff?.mobileSource?.dispelPolicy==='undispellable';
          q.closeBattle('city');
          document.querySelector('.nav[data-tab="barracks"]')?.click();
          document.querySelector('[data-nl-army-commander]')?.click();
          const forceSelect=document.querySelector('[data-nlc-elite-force]'),appearanceSelect=document.querySelector('[data-nlc-elite-appearance]');
          if(forceSelect&&forceSelect.value!=='9'){forceSelect.value='9';forceSelect.dispatchEvent(new Event('change',{bubbles:true}));}
          if(appearanceSelect&&appearanceSelect.value!=='9'){appearanceSelect.value='9';appearanceSelect.dispatchEvent(new Event('change',{bubbles:true}));}
          // The native reset transaction is presented in the Materials tab.
          document.querySelector('[data-nlc-action="mobile-elite-tab"][data-nlc-id="materials"]')?.click();
          const eliteResetButton=document.querySelector('[data-nlc-action="mobile-elite-reset"][data-nlc-id="9"]');window.confirm=()=>true;eliteResetButton?.click();
          const eliteAfterReset=q.getGame(),resetStacks=Object.entries(eliteSpent).every(([id,count])=>eliteAfterReset.nlItemsV1.stacks[id]===count);
          const refundedReceiptKeys=Object.keys(eliteAfterReset.nlContentC.mobileEliteRefundedReceipts||{});
          const resetButtonGone=!document.querySelector('[data-nlc-action="mobile-elite-reset"][data-nlc-id="9"]');
          checks.mobileEliteResetDiagnostics={eliteFlowOK,levels:eliteLevelResults,skillPaid:eliteSkillPaid,owner:eliteFlowOwner,assigned:eliteAssigned,button:!!eliteResetButton,disabled:eliteResetButton?.disabled,token:eliteAfterReset.nlItemsV1.stacks['mobile-vng-item-856'],level:c.mobileEliteLevel(eliteFlowId),resetStacks,refundKeys:refundedReceiptKeys.length,assignedAfter:eliteAfterReset.nlContentC.mobileEliteAssigned?.[eliteFlowOwner],buttonGone:resetButtonGone,activeTab:document.querySelector('.nav.active[data-tab]')?.dataset.tab,force:forceSelect?.value,appearance:appearanceSelect?.value,resetQuoteUi:c.panels().find(x=>x.includes('data-nlc-panel="mobile-elite"'))?.includes('mobile-elite-reset')};
          checks.mobileEliteUIResetRefundSave=!!eliteResetButton&&!eliteResetButton.disabled&&Number(eliteAfterReset.nlItemsV1.stacks['mobile-vng-item-856']||0)===0&&resetStacks&&c.mobileEliteLevel(eliteFlowId)===0&&!eliteAfterReset.nlContentC.mobileEliteAssigned?.[eliteFlowOwner]&&refundedReceiptKeys.length===6&&resetButtonGone;
          const eliteAfterResetSave=structuredClone(q.getGame());q.setGame(eliteAfterResetSave);
          checks.mobileEliteResetReloadAndNoDuplicate=q.getGame().version===5&&c.mobileEliteLevel(eliteFlowId)===0&&Number(q.getGame().nlItemsV1.stacks['mobile-vng-item-856']||0)===0&&Object.entries(eliteSpent).every(([id,count])=>q.getGame().nlItemsV1.stacks[id]===count)&&Object.keys(q.getGame().nlContentC.mobileEliteRefundedReceipts||{}).length===6&&!document.querySelector('[data-nlc-action="mobile-elite-reset"][data-nlc-id="9"]');
          q.setGame(eliteBefore);
          const gemBefore=q.getGame(),gemFamilies=[
            {key:'bao',ids:['stone_1','stone_2','stone_3','stone_4','stone_5','stone_6','stone_7','stone_22','stone_25'],field:'crit',per:.015},
            {key:'ne',ids:['stone_15','stone_16','stone_17','stone_18','stone_19','stone_20','stone_21','stone_24','stone_27'],field:'dodge',per:.012},
            {key:'phan',ids:['stone_8','stone_9','stone_10','stone_11','stone_12','stone_13','stone_14','stone_23','stone_26'],field:'strikeBack',per:.015}
          ];
          const gemFamilyResults=[];
          for(const family of gemFamilies){
            const gemFixture=structuredClone(gemBefore),gemOwner=family.key==='phan'?(gemFixture.roster.find(h=>c.mobileHeroTroopAllowed(h,12))||gemFixture.roster[0]):gemFixture.roster[0];
            gemFixture.slots=[gemOwner,...gemFixture.slots.filter(h=>h!==gemOwner)];
            if(family.key==='phan')gemFixture.troopModes={...(gemFixture.troopModes||{}),[gemOwner]:'archer'};
            gemFixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};
            gemFixture.nlContentC={...(gemFixture.nlContentC||{}),mobileGemSlots:{}};
            if(family.key==='phan')gemFixture.nlContentC.mobileTroopAssigned={...(gemFixture.nlContentC.mobileTroopAssigned||{}),[gemOwner]:'12'};
            q.setGame(gemFixture);
            const baselineUnit=c.p2Unit(gemOwner,'p',0,1),baseline=family.key==='phan'?baselineUnit?.nlMobileTroop?.strikeBack:baselineUnit?.[family.field];
            let ranksOK=true,lastUse=null;
            for(let rank=1;rank<=9;rank++){
              const itemId='mobile-vng-item-'+family.ids[rank-1],stock=structuredClone(q.getGame());stock.nlItemsV1.stacks[itemId]=1;q.setGame(stock);
              lastUse=itemQa.useItem(itemId,gemOwner);
              const saved=structuredClone(q.getGame());q.setGame(saved);
              const slot=c.state()?.mobileGemSlots?.[gemOwner];
              ranksOK=ranksOK&&lastUse?.ok===true&&Number(q.getGame().nlItemsV1.stacks[itemId]||0)===0&&slot?.[family.key]===rank&&q.getGame().version===5;
            }
            const gemSaved=structuredClone(q.getGame());q.setGame(gemSaved);
            q.beginBattle(1,'campaign');const gemBattle=q.debugBattle(),gemActor=gemBattle?.p.find(u=>u.id===gemOwner),gemSlot=c.state()?.mobileGemSlots?.[gemOwner];
            const actual=family.key==='phan'?gemActor?.nlMobileTroop?.strikeBack:gemActor?.[family.field];
            gemFamilyResults.push({key:family.key,ranksOK,slot:gemSlot?.[family.key],saveVersion:q.getGame().version,p2Value:actual,baseline,expected:baseline+family.per*9,
              p2OK:gemActor?.nlWikiGems?.[family.key]===9&&Number.isFinite(baseline)&&Math.abs(actual-(baseline+family.per*9))<1e-9});
            q.closeBattle('city');
          }
          checks.mobileGemAllRanksP2SaveRestore=gemFamilyResults.length===3&&gemFamilyResults.every(x=>x.ranksOK&&x.slot===9&&x.saveVersion===5&&x.p2OK);
          checks.mobileGemFamilyDiagnostics=gemFamilyResults;
          const gemFixture=structuredClone(gemBefore),gemOwner=gemFixture.roster[0],gemItem='mobile-vng-item-stone_1';
          gemFixture.slots=[gemOwner,...gemFixture.slots.filter(h=>h!==gemOwner)];gemFixture.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{[gemItem]:1}};
          gemFixture.nlContentC={...(gemFixture.nlContentC||{}),mobileGemSlots:{}};q.setGame(gemFixture);
          const gemBaselineCrit=c.p2Unit(gemOwner,'p',0,1)?.crit;
          const gemUsed=itemQa.useItem(gemItem,gemOwner),gemSaved=structuredClone(q.getGame());q.setGame(gemSaved);
          q.beginBattle(1,'campaign');const gemBattle=q.debugBattle(),gemActor=gemBattle?.p.find(u=>u.id===gemOwner),gemSlot=c.state().mobileGemSlots?.[gemOwner];
          checks.mobileGemItemToP2=gemUsed?.ok===true&&Number(q.getGame().nlItemsV1.stacks[gemItem]||0)===0&&gemSlot?.bao===1&&q.getGame().version===5&&gemActor?.nlWikiGems?.bao===1&&Math.abs(gemActor.crit-(gemBaselineCrit+.015))<1e-9;
          q.closeBattle('city');const gemReload=q.getGame();q.setGame(structuredClone(gemReload));checks.mobileGemSaveReload=c.state().mobileGemSlots?.[gemOwner]?.bao===1&&q.getGame().version===5;
          q.setGame(gemBefore);
          const troopBefore=q.getGame(),troopFixture=q.getGame();
          troopFixture.buildings.barracks=4;troopFixture.silver=1000000;troopFixture.nlClassicA.merit=10000;
          troopFixture.nlContentC.mobileCommanderLevel=440;q.setGame(troopFixture);
          const selectBefore=q.getGame(),mobileOwner=selectBefore.roster.find(h=>c.mobileHeroTroopAllowed(h,1))||id;
          checks.mobileSelectableCoverage=c.mobileTroopPlayable().length===225&&!c.mobileTroopPlayable().includes('112');
          // B03 only allows free switches to a retained family slot.
          // A directly purchased exact variant must stay unavailable.
          const families=window.__NL_TROOP_ROLL_QA__;
          const switchOwner=selectBefore.roster.find(h=>Object.keys(families.slots(h)?.slots||{}).length===2);
          const pair=families.slots(switchOwner),other=pair?.types.find(t=>t!==pair.activeType);
          const alternate=pair?.slots[other],roles={1:'infantry',2:'spear',3:'cavalry',4:'archer',5:'strategist'};
          checks.mobileChoose=!!alternate&&!c.mobileTroopChoose(mobileOwner,'2')&&c.mobileTroopChoose(switchOwner,alternate)&&
            c.mobileTroopAssigned(switchOwner)?.id===alternate&&!c.mobileTroopChoose(switchOwner,alternate)&&
            q.getGame().silver===selectBefore.silver&&q.getGame().gold===selectBefore.gold;
          const switched=alternate&&c.p2Unit(switchOwner,'p',0,1);
          checks.mobileSelectionP2=!!switched&&switched.nlMobileTroop?.id===alternate&&switched.troop===roles[other];
          q.setGame(structuredClone(q.getGame()));
          checks.mobileTroopSave=!!alternate&&c.mobileTroopAssigned(switchOwner)?.id===alternate&&q.getGame().version===5;
          // Test migration of a previously earned tier-2 infantry variant
          // separately, retaining the historical trait rank and P2 assertions.
          const veteran=structuredClone(selectBefore);
          veteran.nlContentC.mobileTroopAssigned[mobileOwner]='2';
          q.setGame(veteran);
          const veteranUnit=c.p2Unit(mobileOwner,'p',0,1);
          checks.mobileVeteranP2=veteranUnit?.nlMobileTroop?.id==='2'&&veteranUnit.troop==='infantry';
          checks.mobileExcludeNpcShip=!c.mobileTroopChoose(id,'112')&&!c.mobileTroopChoose(id,'103');
          checks.mobileTraitCatalog=c.mobileTraitSupported().length===21;
          const multiDesc=c.describeSkill({name:'Kiểm tra liên kích',desc:'[C.Pháp] Địch trên hàng dọc chịu 2 lần 12800% Pháp Công.'},'spear',false,[]);
          checks.mobileMultiHitDescriptor=multiDesc.sourceHitCount===2&&multiDesc.mult===128&&multiDesc.pattern==='column';
          const randomHealProbe=c.skillProbe('Thầy lang'),randomHealDescriptor=randomHealProbe&&c.describeSkill(randomHealProbe.skill,randomHealProbe.role||'strategist',false,randomHealProbe.effects),
            orderedHealProbe=c.skillProbe('Cam Lộ'),orderedHealDescriptor=orderedHealProbe&&c.describeSkill(orderedHealProbe.skill,orderedHealProbe.role||'strategist',false,orderedHealProbe.effects),
            orderedHitProbe=c.skillProbe('Loạn Vũ'),orderedHitDescriptor=orderedHitProbe&&c.describeSkill(orderedHitProbe.skill,orderedHitProbe.role||'strategist',false,orderedHitProbe.effects);
          const sevenStepProbe=c.skillProbe('Thất Bộ Thành Thi'),sevenStepDescriptor=sevenStepProbe&&c.describeSkill(sevenStepProbe.skill,sevenStepProbe.role||'support',false,sevenStepProbe.effects),
            hoangThienProbe=c.skillProbe('Hoàng Thiên Thịnh Thế'),hoangThienDescriptor=hoangThienProbe&&c.describeSkill(hoangThienProbe.skill,hoangThienProbe.role||'strategist',false,hoangThienProbe.effects),
            phaDichProbe=c.skillProbe('Phá Địch Tiên Phong'),phaDichDescriptor=phaDichProbe&&c.describeSkill(phaDichProbe.skill,phaDichProbe.role||'strategist',false,phaDichProbe.effects),
            nhieuLoanProbe=c.skillProbe('Nhiễu Loạn Quân Tâm'),nhieuLoanDescriptor=nhieuLoanProbe&&c.describeSkill(nhieuLoanProbe.skill,nhieuLoanProbe.role||'support',false,nhieuLoanProbe.effects),
            thinhTheProbe=c.skillProbe('Thịnh Thế Vương Quyền'),thinhTheDescriptor=thinhTheProbe&&c.describeSkill(thinhTheProbe.skill,thinhTheProbe.role||'support',false,thinhTheProbe.effects),
            moonSoulProbe=c.skillProbe('Hổ Tiếu Sơn Lâm'),moonSoulDescriptor=moonSoulProbe&&c.describeSkill(moonSoulProbe.skill,moonSoulProbe.role||'strategist',false,moonSoulProbe.effects),
            breakProbe=c.skillProbe('Thiên Nhẫn Tố Giang'),breakDescriptor=breakProbe&&c.describeSkill(breakProbe.skill,breakProbe.role||'strategist',false,breakProbe.effects),
            tramplingProbe=c.skillProbe('Man Ngưu Khai Sơn'),tramplingDescriptor=tramplingProbe&&c.describeSkill(tramplingProbe.skill,tramplingProbe.role||'strategist',false,tramplingProbe.effects),
            tramplingVariantProbe=c.skillProbe('Hỏa Ngưu'),tramplingVariantDescriptor=tramplingVariantProbe&&c.describeSkill(tramplingVariantProbe.skill,tramplingVariantProbe.role||'strategist',false,tramplingVariantProbe.effects);
          checks.mobileSourceRandomHealDescriptor=randomHealDescriptor?.sourceHealTargetMode==='RANDOM_ALLY'&&randomHealDescriptor.mult===.75&&
            randomHealDescriptor.healCount===1&&randomHealDescriptor.sourceSkillClassification==='SOURCE_HEAL_COEFFICIENT_ADAPTED';
          checks.mobileSourceOrderedHealWavesDescriptor=orderedHealDescriptor?.sourceHealTargetMode==='ALL_ALLIES'&&
            JSON.stringify(orderedHealDescriptor.sourceHealWaves?.map(w=>w.mult))===JSON.stringify([.46,.36])&&
            orderedHealDescriptor.skillFieldProvenance?.target==='SOURCE_EXACT';
          checks.mobileSourceOrderedHitDescriptor=orderedHitDescriptor?.sourceTargetMode==='RANDOM_ENEMY'&&
            orderedHitDescriptor.sourceHitCount===5&&JSON.stringify(orderedHitDescriptor.sourceHitMultipliers)===JSON.stringify([1,3.5/3,4/3,1.5,5/3])&&
            orderedHitDescriptor.skillFieldProvenance?.target==='SOURCE_RANDOM_ENEMY';
          const perHitApps=c.mobileSourceApplications({name:'Liên kích thử nghiệm',desc:'[Kế Sách] Địch trên hàng ngang chịu 2 lần sát thương. Mỗi lần sát thương, 25% khiến mục tiêu bị [Hỗn Loạn], duy trì 1 lượt.'},
            [{id:'2',name:'Hỗn Loạn',desc:'',detail:'1 lượt'}]);
          const perHitEvent={hits:[{team:'e',slot:2,mobileSourceHits:[{team:'e',slot:2,amount:10},{team:'e',slot:2,amount:10},{team:'e',slot:2,amount:0}]},
            {team:'e',slot:5,amount:30,mobileSourceHitCount:3}]};
          checks.mobilePerHitStatusTrigger=perHitApps.some(app=>app.sourceId==='2'&&app.trigger==='EACH_HIT_TO_TARGET'&&
            app.triggerClassification==='SOURCE_EXACT_TEXT'&&app.chance===.25)&&
            c.mobileSourceHitAttempts(perHitEvent,{team:'e',slot:2})===2&&c.mobileSourceHitAttempts(perHitEvent,{team:'e',slot:5})===3;
          const passive=c.mobilePassivePlan({name:'Lưu Thủy Vô Tình',desc:'5 lượt đầu trận, mỗi lượt khiến địch giảm 52 sĩ khí và giải trừ 2 trạng thái có lợi của mục tiêu.'});
          checks.mobileSealPassive=passive?.limit===5&&passive.enemyMorale===52&&passive.dispel===2;
          checks.d03PassiveTriggerClassification=c.mobileHeroPassivePhase({desc:'Khai chiến, bản thân tăng 20 sĩ khí.'})==='opening'&&c.mobileHeroPassivePhase({desc:'Trước khi hành động, hồi 10% binh lực.'})==='before'&&c.mobileHeroPassivePhase({desc:'Khi thi triển kỹ năng, bản thân tăng 20 sĩ khí.'})==='skill'&&c.mobileHeroPassivePhase({desc:'Khi bị tấn công, bản thân tăng 20 sĩ khí.'})==='attacked';
          const threshold=c.mobileHeroThreshold({desc:'Khi sĩ khí đạt 100, bản thân tăng 10 sĩ khí.'});
          checks.d03ReactivePlans=threshold?.field==='morale'&&c.mobileHeroThresholdCrosses(threshold,{hp:100,maxHp:100,morale:90},{hp:100,maxHp:100,morale:100})&&
            !c.mobileHeroThresholdCrosses(threshold,{hp:100,maxHp:100,morale:100},{hp:100,maxHp:100,morale:120})&&
            c.mobileHeroPassivePhase({desc:'Khi đồng đội tử trận, bản thân tăng 10 sĩ khí.'})==='ally-death'&&
            c.mobileHeroPassiveStackCount('cong don toi da 3 tang',2)===3&&c.mobileHeroPassiveStackCount('cong don toi da 3 tang',3)===3;
          const wa=c.mobilePassivePlan({name:'Gian Tuyệt Lv2',desc:'Mỗi lượt tăng cho các tướng khác phe ta 15 sĩ khí, bản thân tăng 5 sĩ khí, giải trừ 3 hiệu quả có lợi của địch trên đường thẳng.'});
          checks.mobileWeaponPassive=wa?.allyMorale===15&&wa.selfMorale===5&&wa.dispel===3&&wa.line;
          const passiveEnemies=[{slot:0,hp:0},{slot:1,hp:100},{slot:3,hp:100}];
          const deadTarget=c.mobilePassiveTargets(passiveEnemies,{hits:[{team:'e',slot:0}]});
          const noHitTarget=c.mobilePassiveTargets(passiveEnemies,{hits:[]});
          const liveTarget=c.mobilePassiveTargets(passiveEnemies,{hits:[{team:'e',slot:3}]});
          const actualTarget=c.mobilePassiveTargets(passiveEnemies,{hits:[{team:'e',slot:1,mobileSourceElitePreAction:true},{team:'e',slot:3}]});
          checks.d03PassiveTargetIdentity=deadTarget.target===null&&deadTarget.lineTargets.length===1&&deadTarget.lineTargets[0].slot===3&&noHitTarget.target?.slot===1&&liveTarget.target?.slot===3&&actualTarget.target?.slot===3;
          const fakeAttacker={hp:100},fakeTarget={hp:40,team:'e',slot:0};
          const repeat=c.mobileRepeatHit((a,t)=>{const hit=Math.min(30,t.hp);t.hp-=hit;return {amount:hit,team:t.team,slot:t.slot};},fakeAttacker,fakeTarget,'physical',1,{},5);
          checks.mobileMultiHitStop=repeat.amount===40&&repeat.mobileSourceHitCount===2&&fakeTarget.hp===0;

          checks.mobileTraitRank=c.mobileTraitChoose(mobileOwner,'2')&&c.mobileTraitChoose(mobileOwner,'2')&&!c.mobileTraitChoose(mobileOwner,'2')&&c.mobileTraitChoice(mobileOwner).rank===2;
          const techState=q.getGame();techState.nlContentC.mobileCommanderLevel=440;techState.nlContentC.mobileTechPoints=100000;techState.nlContentC.mobileTechTripods=10000;q.setGame(techState);
          const technologyQuote=c.mobileTechQuote('10',20),techBefore=c.state();
          checks.mobileTechnology=c.mobileTechCount()===14&&technologyQuote?.point>0&&c.mobileTechUpgrade('10',20)&&c.mobileTechLevel('10')===20&&c.mobileTechValue('10')===15&&c.state().mobileTechPoints===techBefore.mobileTechPoints-technologyQuote.point&&!c.mobileTechUpgrade('10',21);
          checks.mobileHeroSource=Object.values(selectBefore.roster).some(h=>c.mobileHeroRecord(h)?.name&&c.mobileHeroQuality(h)?.growth);
          const v3=q.getGame();v3.silver=100000000;v3.nlClassicA.merit=100000;v3.nlContentC.mobileCommanderLevel=440;
          v3.nlCity.levels.nl_city_manor=1;q.setGame(v3);
          const sourceOwner=v3.roster.find(h=>c.mobileHeroNext(h)?.valid);
          if(sourceOwner){
            const quote=c.mobileHeroNext(sourceOwner),before=c.mobileHeroQuality(sourceOwner).growth.q;
            const fixture=q.getGame();fixture.nlContentC.trainingDaily={day:c.trainingDaily().day,wins:10,claimed:{}};
            fixture.nlContentC.mobileHeroMaterials={};q.setGame(fixture);
            const plan=c.mobileHeroSupplyPlan(sourceOwner),silver=q.getGame().silver;
            const purchaseBlocked=Object.entries(quote.material).every(([name,n])=>!c.mobileHeroBuyMaterial(sourceOwner,name,n));
            const earned=!!plan?.ready&&c.mobileHeroClaimSupply(sourceOwner);
            const receipt='nl-awakening:'+plan.day;
            checks.mobileAwakeningEarned=earned&&Object.entries(plan.preview).every(([name,n])=>c.mobileHeroMaterialAvailable(name)>=n)&&
              q.getGame().silver===silver&&!!q.getGame().nlItemsV1.receipts[receipt]&&!c.mobileHeroClaimSupply(sourceOwner)&&purchaseBlocked;
            const finish=q.getGame();
            // Fixture represents the previously accumulated legal supplies;
            // actual settlement below still consumes the source quote once.
            for(const [name,n] of Object.entries(quote.material)){
              const missing=Math.max(0,n-c.mobileHeroMaterialAvailable(name));
              finish.nlContentC.mobileHeroMaterials[name]=(finish.nlContentC.mobileHeroMaterials[name]||0)+missing;
            }
            q.setGame(finish);
            const priorWallet=Object.fromEntries(Object.keys(quote.material).map(n=>[n,c.mobileHeroMaterialAvailable(n)]));
            checks.mobileAwakeningSource=checks.mobileAwakeningEarned&&c.mobileHeroAwaken(sourceOwner)&&c.mobileHeroQuality(sourceOwner).growth.q===quote.to&&quote.from===before&&
              Object.entries(quote.material).every(([n,v])=>c.mobileHeroMaterialAvailable(n)===priorWallet[n]-v)&&q.getGame().version===5;
          }else checks.mobileAwakeningSource=false;
          checks.mobileBeautySource=c.mobileBeautyCount()===47&&c.mobileBeautyGift('55','fam_9',1)&&c.mobileBeautyUpgrade('55')&&c.mobileBeautyAssign(mobileOwner,'55')&&c.mobileBeautyBonus(mobileOwner)?.raw===3;
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.mobileBeautySave=c.mobileBeautyLevel('55')===1&&c.mobileBeautyBonus(mobileOwner)?.raw===3;
          const divorceToken='mobile-vng-item-res_101',beautyRefund=c.mobileBeautyRefundQuote('55'),preDivorce=q.getGame();
          const beautySilverBefore=preDivorce.silver,beautyPendantsBefore=preDivorce.nlContentC.mobileBeautyPendants;
          preDivorce.nlItemsV1.stacks[divorceToken]=1;q.setGame(preDivorce);
          const quote=beautyRefund&&itemQa.quoteBeautyDivorce(divorceToken,mobileOwner,'55',beautyRefund.expSpent,beautyRefund.pendantsSpent);
          document.querySelector('.nav[data-tab="city"]')?.click();
          // Reveal the actual deferred panel; the fixed window remembers pages.
          const beautyRoute=window.__NL_PLAYER_GUIDE_REVEAL__?.('city','[data-nlc-panel="mobile-beauties"]');
          const beautyOwner=document.querySelector('[data-nlc-panel="mobile-beauties"] [data-nlc-beauty-hero]');
          if(beautyOwner&&beautyOwner.value!==mobileOwner){
            beautyOwner.value=mobileOwner;beautyOwner.dispatchEvent(new Event('change',{bubbles:true}));
          }
          const divorceButton=[...document.querySelectorAll('[data-nlc-panel="mobile-beauties"] [data-nlc-action="beauty-divorce"]')].find(button=>button.dataset.nlcId==='55');
          const divorceButtonReady=!!beautyRoute&&!!divorceButton&&!divorceButton.disabled;
          divorceButton?.click();
          const divorced=q.getGame(),refunded=divorced.nlContentC?.mobileBeautyGiftRefundedReceipts?.['55']||{};
          checks.mobileBeautyDivorceQuote=quote?.ok===true&&quote.silverRefund>0&&quote.pendantRefund===beautyRefund.pendantsSpent;
          checks.mobileBeautyDivorceUI=divorceButtonReady&&!divorced.nlContentC.mobileBeautyAssigned?.[mobileOwner]&&divorced.nlContentC.mobileBeautyLevels?.['55']===undefined&&
            divorced.nlContentC.mobileBeautyExp?.['55']===undefined&&divorced.nlContentC.mobileBeautyPendants===beautyPendantsBefore+beautyRefund.pendantsSpent&&
            divorced.silver===beautySilverBefore+(quote?.silverRefund||0)&&Number(divorced.nlItemsV1.stacks[divorceToken]||0)===0&&
            Object.keys(refunded).length===1&&divorced.version===5&&c.mobileBeautyBonus(mobileOwner)===null&&
            !document.querySelector('[data-nlc-action="beauty-divorce"][data-nlc-id="55"]');
          const trainBefore=q.getGame(),trainFixture=q.getGame();
          trainFixture.nlContentC.mobileCommanderLevel=440;
          trainFixture.nlContentC.bookFragments=100000;trainFixture.nlContentC.bookExp=10000000;trainFixture.nlContentC.horsePoints=1000000000;
          trainFixture.silver=1000000000;q.setGame(trainFixture);
          const trainingOwner=trainFixture.roster[0],bookBefore=c.state();
          checks.mobileTrainingCoverage=c.trainingCounts().join(',')==='11,19,129';
          checks.mobileBookStep=c.bookStepQuote('1').exp===4800&&c.bookStep('1')&&c.bookLevel('1')===1&&c.bookQuote('1').exp===103200;
          checks.mobileHorseStep=c.horseStep('1')&&c.horseStar('1')===1&&c.horseTier('1')===0&&c.horseQuote('1').points===69664;
          const dailyFixture=q.getGame(),daily=c.trainingDaily();
          dailyFixture.nlContentC.trainingDaily={day:daily.day,wins:3,claimed:{}};q.setGame(dailyFixture);
          const dailyBefore=c.state(),stackBefore=q.getGame().nlItemsV1?.stacks?.['mobile-vng-resource-res_16']||0;
          checks.mobileDailyClaim=c.trainingClaim(0)&&c.state().bookFragments===dailyBefore.bookFragments+15&&(q.getGame().nlItemsV1?.stacks?.['mobile-vng-resource-res_16']||0)===stackBefore+100&&!c.trainingClaim(0);
          q.setGame(trainFixture);

          checks.mobileBookSource=Array.from({length:5},()=>c.bookUpgrade('1')).every(Boolean)&&!c.bookUpgrade('1')&&bookBefore.bookFragments-c.state().bookFragments===2350&&bookBefore.bookExp-c.state().bookExp===897360&&c.trainingAssign('book',trainingOwner,'1');
          checks.mobileHorseSource=!c.horseGate('2',0)&&c.horseUpgrade('1')&&c.horseTier('1')===1&&c.horseGate('2',0)&&c.trainingAssign('horse',trainingOwner,'1');
          checks.mobileEtchSource=c.etchBuy('1')&&c.etchChange('1-1-1','upgrade')&&c.etchEquip(trainingOwner,'1-1-2')&&c.trainingModifiers(trainingOwner).flat.atk>0;
          checks.mobileTrainingNative=!!c.p2Unit(trainingOwner,'p',0,1)?.nlMobileTraining?.book;
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.mobileTrainingSave=c.bookGrade('1')===5&&c.horseTier('1')===1&&c.trainingModifiers(trainingOwner).book?.grade===5;
          q.setGame(trainBefore);
          const childFixture=q.getGame();
          childFixture.nlContentC.mobileCommanderLevel=440;childFixture.silver=100000000;childFixture.nlClassicA.merit=100000;
          childFixture.nlContentC.mobileChild={stage:'chooseSkill',name:'Quý Tử QA',base:{lead:87,war:90,intellect:30},mastery:{'Chiến Pháp':48}};
          q.setGame(childFixture);
          const childChoice=c.childSkills()[0];
          checks.childGraduateNative=!!childChoice&&c.childGraduate(childChoice[0])&&q.getGame().roster.includes('mobile-quy-tu')&&!!c.p2Unit('mobile-quy-tu','p',0,1);
          const childTrained=q.getGame();childTrained.hero['mobile-quy-tu'].level=40;q.setGame(childTrained);
          let childPhases=0;
          for(let i=0;i<4;i++){const p=c.childNextPhase();if(!p?.choices?.length||!c.childPromote(p.choices[0].id))break;childPhases++;}
          checks.childSourcePhases=childPhases===4&&c.childState().phase==='giamQuoc'&&c.childNextPhase()===null;
          const childReload=JSON.parse(JSON.stringify(q.getGame()));q.setGame(childReload);
          checks.childSourceSave=c.childSyncRoster()&&q.getGame().roster.filter(h=>h==='mobile-quy-tu').length===1&&c.childState().phase==='giamQuoc';
          q.setGame(troopBefore);
          const m=c.map('wiki-map-1'),n=m.npcs[0],orders=q.getGame().nlClassicA.orders,firstMerit=q.getGame().nlClassicA.merit;
          checks.difficultyRange=c.npcDifficulty(n.id)===1&&m.npcs.every(x=>c.npcDifficulty(x.id)>=1&&c.npcDifficulty(x.id)<=90);
          checks.nativeStart=c.startNpcSourceProbe(n.id);checks.oneOrder=q.getGame().nlClassicA.orders===orders-1;
          let b=q.debugBattle();
          checks.formation=b?.e.length===n.units.length&&b.e.every((e,i)=>e.slot===n.units[i].slot&&e.name===n.units[i].name);
          const firstSourceSkill=n.units[0]?.skill,firstEnemySkill=b?.e?.[0]?.nlCDescriptor;
          checks.mobileNpcSkillDescriptor=!!firstSourceSkill&&b?.e?.[0]?.skill===firstSourceSkill.name&&
            firstEnemySkill?.sourceSkillClassification==='SOURCE_DAMAGE_COEFFICIENT_AND_TARGET_ADAPTED'&&
            firstEnemySkill?.tag===firstSourceSkill.name&&firstEnemySkill?.pattern==='single'&&
            firstEnemySkill?.kind==='tactic'&&firstEnemySkill?.mult===.35&&
            b.e[0].nlMobileSource?.sourceSkillDescription===firstSourceSkill.desc&&
            JSON.stringify(b.e[0].nlMobileSource?.sourceEffects)===JSON.stringify(n.units[0]?.effects)&&
            b.e[0].nlMobileSource?.sourceEffectsClassification==='SOURCE_EXACT';
          checks.mobileNpcSkillDiagnostics={sourceSkill:firstSourceSkill,enemySkill:b?.e?.[0]?.skill,
            descriptor:firstEnemySkill,mobileSource:b?.e?.[0]?.nlMobileSource};
          let paralyzeDescriptor=null,paralyzeApp=null;
          const controlProbe=c.skillProbe('Cường Tập'),controlDescriptor=controlProbe&&c.describeSkill(controlProbe.skill,'infantry',false,controlProbe.effects),
            guardProbe=c.skillProbe('Thủ Hộ'),guardDescriptor=guardProbe&&c.describeSkill(guardProbe.skill,'strategist',false,guardProbe.effects),
            noBuffProbe=c.skillProbe('Bách Lý Truy Hồn'),noBuffDescriptor=noBuffProbe&&c.describeSkill(noBuffProbe.skill,'infantry',false,noBuffProbe.effects),
            defenseProbe=c.skillProbe('Chấn Kích'),defenseDescriptor=defenseProbe&&c.describeSkill(defenseProbe.skill,'strategist',false,defenseProbe.effects),
            deathProbe=c.skillProbe('Tử Thần'),deathDescriptor=deathProbe&&c.describeSkill(deathProbe.skill,'strategist',false,deathProbe.effects),
            moraleTickProbe=c.skillProbe('Ân Huệ Chi Vũ'),moraleTickDescriptor=moraleTickProbe&&c.describeSkill(moraleTickProbe.skill,moraleTickProbe.role||'support',false,moraleTickProbe.effects),
            physicalBuffProbe=c.skillProbe('Lợi Nhẫn'),physicalBuffDescriptor=physicalBuffProbe&&c.describeSkill(physicalBuffProbe.skill,'support',false,physicalBuffProbe.effects),
            magicBuffProbe=c.skillProbe('Phấn Đẩu'),magicBuffDescriptor=magicBuffProbe&&c.describeSkill(magicBuffProbe.skill,'strategist',false,magicBuffProbe.effects),
            tacticBuffProbe=c.skillProbe('Chuyên Chú'),tacticBuffDescriptor=tacticBuffProbe&&c.describeSkill(tacticBuffProbe.skill,'support',false,tacticBuffProbe.effects),
            attackDebuffProbe=c.skillProbe('Chiết Binh'),attackDebuffDescriptor=attackDebuffProbe&&c.describeSkill(attackDebuffProbe.skill,'strategist',false,attackDebuffProbe.effects),
            dragonBuffProbe=c.skillProbe('Chúa Lâm'),dragonBuffDescriptor=dragonBuffProbe&&c.describeSkill(dragonBuffProbe.skill,'support',false,dragonBuffProbe.effects),
            allDefenseProbe=c.skillProbe('Đoạn Lương Phá Trận'),allDefenseDescriptor=allDefenseProbe&&c.describeSkill(allDefenseProbe.skill,'strategist',false,allDefenseProbe.effects),
            purificationProbe=c.skillProbe('Long Uy'),purificationDescriptor=purificationProbe&&c.describeSkill(purificationProbe.skill,'cavalry',false,purificationProbe.effects),
            purificationHighProbe=c.skillProbe('Huyền Tướng'),purificationHighDescriptor=purificationHighProbe&&c.describeSkill(purificationHighProbe.skill,'strategist',false,purificationHighProbe.effects),
            maLongProbe=c.skillProbe('Ma Long'),maLongDescriptor=maLongProbe&&c.describeSkill(maLongProbe.skill,maLongProbe.role||'strategist',false,maLongProbe.effects),
            speedProbe=c.skillProbe('Phong Cung Điện 掣'),speedDescriptor=speedProbe&&c.describeSkill(speedProbe.skill,speedProbe.role||'strategist',false,speedProbe.effects),
            huyetCucProbe=c.skillProbe('歃 Huyết U Nhẫn'),huyetCucDescriptor=huyetCucProbe&&c.describeSkill(huyetCucProbe.skill,huyetCucProbe.role||'strategist',false,huyetCucProbe.effects),
            thiHuyetProbe=c.skillProbe('Cuồng Chiến'),thiHuyetDescriptor=thiHuyetProbe&&c.describeSkill(thiHuyetProbe.skill,thiHuyetProbe.role||'infantry',false,thiHuyetProbe.effects),
            baiRenProbe=c.skillProbe('Long Hồn'),baiRenDescriptor=baiRenProbe&&c.describeSkill(baiRenProbe.skill,baiRenProbe.role||'infantry',false,baiRenProbe.effects),
            magicStackProbe=c.skillProbe('Uy Chấn Tiêu Dao'),magicStackDescriptor=magicStackProbe&&c.describeSkill(magicStackProbe.skill,'strategist',false,magicStackProbe.effects),
            magicDefenseProbe=c.skillProbe('Đãng Bình'),magicDefenseDescriptor=magicDefenseProbe&&c.describeSkill(magicDefenseProbe.skill,'strategist',false,magicDefenseProbe.effects),
            tacticDefenseProbe=c.skillProbe('Long Tức'),tacticDefenseDescriptor=tacticDefenseProbe&&c.describeSkill(tacticDefenseProbe.skill,'strategist',false,tacticDefenseProbe.effects),
            compoundDefenseProbe=c.skillProbe('Hủy Diệt'),compoundDefenseDescriptor=compoundDefenseProbe&&c.describeSkill(compoundDefenseProbe.skill,'strategist',false,compoundDefenseProbe.effects),
            healingReductionProbe=c.skillProbe('Tru Tâm'),healingReductionDescriptor=healingReductionProbe&&c.describeSkill(healingReductionProbe.skill,'strategist',false,healingReductionProbe.effects),
            lifestealProbe=c.skillProbe('Thị Chiến'),lifestealDescriptor=lifestealProbe&&c.describeSkill(lifestealProbe.skill,'infantry',false,lifestealProbe.effects),
            shieldProbe=c.skillProbe('Bích Lũy'),shieldDescriptor=shieldProbe&&c.describeSkill(shieldProbe.skill,'support',false,shieldProbe.effects);
          const appOf=(descriptor,id)=>descriptor?.sourceApplications?.find(app=>app.sourceId===id);
          const huyetCucApp=appOf(huyetCucDescriptor,'105');
          const thiHuyetApp=appOf(thiHuyetDescriptor,'118');
          checks.mobileSourceHuyetCucDescriptor=!!huyetCucProbe&&huyetCucProbe.effects?.some(effect=>String(effect.id)==='105'&&effect.detail==='24 · tỉ lệ 80% · 2 lượt')&&
            huyetCucProbe.skill?.desc?.includes('Có 80% khiến mục tiêu bị [Tỏa Binh], [Huyết Cúc] Không thể giải trừ, duy trì 2 lượt')&&
            huyetCucApp?.scope==='targets'&&huyetCucApp.turns===2&&huyetCucApp.chance===.8&&huyetCucApp.trigger==='ON_POSITIVE_HEAL_RECEIVED'&&
            huyetCucApp.triggerClassification==='SOURCE_EXACT_ON_HEAL_RECEIVED'&&huyetCucApp.dispelPolicy==='undispellable'&&
            huyetCucApp.values?.healerMagicAttackMultiplier===.24&&huyetCucApp.values?.damageHitsPerPositiveHealing===1&&
            huyetCucApp.formulaClassification==='SIMULATED_SOURCE_DETAIL_AS_PERCENT_OF_HEALER_MAGIC_ATTACK'&&
            huyetCucApp.valueEvidence?.sourceUnit==='unpublished'&&huyetCucApp.unresolvedMechanics?.includes('SOURCE_HUYET_CUC_DAMAGE_MAGNITUDE_UNIT_UNPUBLISHED')&&
            huyetCucApp.unresolvedMechanics?.includes('SOURCE_HUYET_CUC_STACKING_RULE_UNPUBLISHED')&&
            huyetCucApp.unresolvedMechanics?.includes('SOURCE_HUYET_CUC_COUNTER_RESPONSE_NOT_PUBLISHED');
          checks.mobileSourceHuyetCucDiagnostics={probe:huyetCucProbe&&{mapId:huyetCucProbe.mapId,npcId:huyetCucProbe.npcId,skill:huyetCucProbe.skill,effects:huyetCucProbe.effects},application:huyetCucApp};
          checks.mobileSourceThiHuyetDescriptor=!!thiHuyetProbe&&thiHuyetProbe.effects?.some(effect=>String(effect.id)==='118'&&effect.detail==='80% · 3 lượt')&&
            thiHuyetProbe.skill?.desc?.includes('bản thân nhận [Thị Huyết], duy trì 3 lượt')&&thiHuyetApp?.scope==='self'&&thiHuyetApp.turns===3&&
            thiHuyetApp.chance===.8&&thiHuyetApp.chanceClassification==='SOURCE_EXACT_EFFECT_ROW_CHANCE'&&thiHuyetApp.dispelPolicy==='undispellable'&&
            thiHuyetApp.values?.troopRatioThresholds?.[0]===.75&&thiHuyetApp.values?.troopRatioThresholds?.[1]===.5&&
            thiHuyetApp.values?.lianChienOutgoingDamageMultiplier===1.15&&thiHuyetApp.valueEvidence?.sourceRelationshipId==='nlew-rel-063'&&
            thiHuyetApp.formulaClassification==='SOURCE_EXACT_TROOP_THRESHOLDS_WITH_SIMULATED_HP_PROXY_AND_GRANTED_BUFF_VALUES'&&
            thiHuyetApp.unresolvedMechanics?.includes('SOURCE_FURY_DAMAGE_PERCENT_UNPUBLISHED')&&
            thiHuyetApp.unresolvedMechanics?.includes('SOURCE_LIAN_ZHAN_EFFECT_ID_UNPUBLISHED')&&
            thiHuyetApp.unresolvedMechanics?.includes('SOURCE_LIAN_ZHAN_DAMAGE_VALUE_UNPUBLISHED');
          checks.mobileSourceThiHuyetDescriptorDiagnostics={probe:thiHuyetProbe&&{mapId:thiHuyetProbe.mapId,npcId:thiHuyetProbe.npcId,skill:thiHuyetProbe.skill,effects:thiHuyetProbe.effects},application:thiHuyetApp};
          const moraleOf=(descriptor,scope,amount,mode)=>descriptor?.sourceMoraleEffects?.find(effect=>effect.scope===scope&&
            (mode?effect.mode===mode:effect.delta===amount)&&(mode||effect.delta===amount));
          checks.mobileSourceSevenStepDescriptor=moraleOf(sevenStepDescriptor,'allies',75)&&moraleOf(sevenStepDescriptor,'self',145)&&
            ['33','49','50','25'].every(id=>appOf(sevenStepDescriptor,id)?.scope==='allies'&&appOf(sevenStepDescriptor,id)?.turns===2)&&
            ['29','77','117'].every(id=>appOf(sevenStepDescriptor,id)?.scope==='enemies'&&appOf(sevenStepDescriptor,id)?.turns===2);
          checks.mobileSourceHoangThienDescriptor=hoangThienDescriptor?.sourceTargetMode==='ALL_ENEMIES'&&
            hoangThienDescriptor?.sourceHitCount===5&&hoangThienDescriptor?.sourceHitMultipliers?.length===5&&
            appOf(hoangThienDescriptor,'88')?.scope==='self'&&appOf(hoangThienDescriptor,'29')?.scope==='enemies'&&
            moraleOf(hoangThienDescriptor,'self',145);
          checks.mobileSourcePhaDichDescriptor=phaDichDescriptor?.sourceTargetMode==='LOWEST_HP_ENEMY'&&
            appOf(phaDichDescriptor,'47')?.scope==='least-troops-enemy'&&appOf(phaDichDescriptor,'47')?.mechanic==='instant-dispel-all'&&
            appOf(phaDichDescriptor,'3')?.scope==='self'&&appOf(phaDichDescriptor,'33')?.scope==='self'&&
            phaDichDescriptor?.skillFieldProvenance?.coefficient?.startsWith('SIMULATED_');
          checks.mobileSourceNhieuLoanDescriptor=appOf(nhieuLoanDescriptor,'47')?.scope==='enemies'&&
            appOf(nhieuLoanDescriptor,'47')?.mechanic==='instant-dispel-all'&&appOf(nhieuLoanDescriptor,'184')?.scope==='enemies'&&
            moraleOf(nhieuLoanDescriptor,'highest-morale-enemy',null,'DRAIN_CURRENT_MORALE')&&moraleOf(nhieuLoanDescriptor,'allies',65);
          const thinhHealWaves=thinhTheDescriptor?.sourceHealWaves||[],thinhAttribute=appOf(thinhTheDescriptor,'238'),thinhDrum=appOf(thinhTheDescriptor,'192');
          checks.mobileSourceThinhTheDescriptor=thinhTheDescriptor?.sourceHealTargetMode==='ALL_ALLIES'&&thinhHealWaves.length===2&&
            thinhHealWaves.every(wave=>wave.targetMode==='ALL_ALLIES'&&wave.mult===.2&&wave.classification.startsWith('SIMULATED_'))&&
            appOf(thinhTheDescriptor,'143')?.scope==='allies'&&appOf(thinhTheDescriptor,'143')?.values.defenseBonusPerBeneficialEffect===.1&&
            thinhAttribute?.scope==='allies'&&thinhAttribute?.values.attributeFlat===77&&thinhAttribute?.values.attributeFlatFixed===70&&
            thinhAttribute?.values.attributeFlatSimulatedVariable===7&&thinhDrum?.scope==='self'&&thinhDrum?.values.moraleOnNormalOrCounter===20&&
            thinhTheDescriptor?.sourceMoraleCost===200&&thinhTheDescriptor?.sourceMoraleCostClassification==='SOURCE_EXACT_BRACKETED_SKILL_COST'&&
            thinhTheDescriptor?.sourceMoraleEffects?.length===0;
          checks.mobileSourceNPCSkillDiagnostics={sevenStep:sevenStepDescriptor,hoangThien:hoangThienDescriptor,phaDich:phaDichDescriptor,
            nhieuLoan:nhieuLoanDescriptor,thinhThe:thinhTheDescriptor,moonSoul:moonSoulDescriptor,trampling:tramplingDescriptor,tramplingVariant:tramplingVariantDescriptor};
          const maLongPurification=appOf(maLongDescriptor,'46');
          checks.mobileSourceMaLongPurificationMagnitude=!!maLongProbe&&maLongProbe.effects?.some(effect=>String(effect.id)==='46'&&effect.detail==='3 · 30 lượt')&&
            maLongPurification?.scope==='self'&&maLongPurification.turns===30&&maLongPurification.sourceMagnitude===3&&
            maLongPurification.values?.damageBonusPerBeneficialBuff===.03&&
            maLongPurification.values?.beneficialBuffCountClassification==='SIMULATED_DISTINCT_ACTIVE_STATUS_TYPES'&&
            maLongPurification.formulaClassification==='SIMULATED_SOURCE_MAGNITUDE_AS_PERCENT_PER_BENEFICIAL_STATUS_TYPE'&&
            maLongPurification.valueEvidence?.sourceUnit==='unpublished'&&
            maLongPurification.unresolvedMechanics?.includes('SOURCE_EFFECT_DETAIL_UNIT_NOT_PUBLISHED')&&
            maLongPurification.unresolvedMechanics?.includes('SOURCE_BENEFICIAL_BUFF_COUNTING_RULE_UNPUBLISHED');
          checks.mobileSourceMaLongPurificationDiagnostics={probe:maLongProbe&&{mapId:maLongProbe.mapId,npcId:maLongProbe.npcId,skill:maLongProbe.skill,effects:maLongProbe.effects},application:maLongPurification};
          const speedApp=appOf(speedDescriptor,'93');
          checks.mobileSourceThanTocMagnitude=!!speedProbe&&speedProbe.effects?.some(effect=>String(effect.id)==='93'&&effect.detail==='2 · 3 lượt')&&
            speedApp?.scope==='self'&&speedApp.turns===3&&speedApp.sourceMagnitude===2&&speedApp.values?.wikiControlledBonus===1&&
            speedApp.formulaClassification==='SIMULATED_SOURCE_DETAIL_AS_CONTROLLED_TARGET_DAMAGE_MULTIPLIER'&&
            speedApp.valueEvidence?.simulatedInterpretation==='2x attack component against controlled targets'&&
            speedApp.unresolvedMechanics?.includes('SOURCE_CONTROLLED_DAMAGE_MULTIPLIER_UNIT_NOT_PUBLISHED');
          checks.mobileSourceThanTocDiagnostics={probe:speedProbe&&{mapId:speedProbe.mapId,npcId:speedProbe.npcId,skill:speedProbe.skill,effects:speedProbe.effects},application:speedApp};
          const paralyzeSourceSkill={name:'Tế Nhật Thiên Kỵ',desc:'[C.Pháp] tấn công 500 sĩ khí, khiến địch trên hàng dọc chịu 2 lần 10600% Pháp Công. Có 40% khiến mục tiêu bị [Tê Liệt], duy trì 3 lượt. Bản thân nhận [Thần Tốc] và [Thủ Hộ], duy trì 3 lượt. Trị liệu cho đồng đội lính ít nhất 3 lần (Mức trị liệu bằng 20% Pháp Công). Bản thân hồi 145 sĩ khí.',buffs:['86']},
            paralyzeEffects=[{id:'86',name:c.mobileBuffSourceInfo('86')?.catalog?.name,detail:'40% · 3 lượt'}];
          paralyzeDescriptor=c.describeSkill(paralyzeSourceSkill,'strategist',false,paralyzeEffects);paralyzeApp=appOf(paralyzeDescriptor,'86');
          checks.mobileSourceParalyzeDescriptor=!!paralyzeDescriptor&&paralyzeDescriptor.tag==='Tế Nhật Thiên Kỵ'&&
            paralyzeDescriptor.sourceDescription?.includes('40% khiến mục tiêu bị [Tê Liệt], duy trì 3 lượt')&&paralyzeDescriptor.sourceApplications?.some(app=>app.sourceId==='86')&&
            paralyzeApp?.scope==='targets'&&paralyzeApp.turns===3&&paralyzeApp.chance===.4&&
            paralyzeApp.kind==='mobile-source-stun'&&paralyzeApp.mechanic==='one-action-control'&&
            paralyzeApp.values?.skipActionChance===1&&paralyzeApp.chanceClassification==='SOURCE_EXACT_EFFECT_ROW_STUN_CHANCE'&&
            paralyzeApp.formulaClassification==='SOURCE_EXACT_STUN_CHANCE_AND_DURATION'&&paralyzeApp.unresolvedMechanics?.length===0;
          checks.mobileSourceParalyzeDescriptorDiagnostics={skill:paralyzeSourceSkill,application:paralyzeApp};
          const baiRenApp=appOf(baiRenDescriptor,'120');
          checks.mobileSourceBaiRenDescriptor=!!baiRenProbe&&baiRenProbe.skill?.desc?.includes('toàn phe ta nhận [ Bạch Nhẫn]')&&
            baiRenProbe.effects?.some(effect=>String(effect.id)==='120'&&effect.detail==='10% · 5 lượt')&&
            baiRenApp?.scope==='allies'&&baiRenApp.turns===5&&baiRenApp.sourceMagnitude===10&&
            baiRenApp.values?.skillDamageBonusPerStack===.1&&baiRenApp.stackLimit===10&&
            baiRenApp.stackingClassification==='SOURCE_EXACT_ONE_LAYER_PER_NORMAL_ATTACK_OR_COUNTER_WITH_SIMULATED_CAP_10'&&
            baiRenApp.valueEvidence?.sourceUnit==='unpublished'&&baiRenApp.unresolvedMechanics?.includes('SOURCE_BAI_REN_STACK_CAP_NOT_PUBLISHED');
          checks.mobileSourceBaiRenDescriptorDiagnostics={probe:baiRenProbe&&{mapId:baiRenProbe.mapId,npcId:baiRenProbe.npcId,skill:baiRenProbe.skill,effects:baiRenProbe.effects},application:baiRenApp};
          const magicStackApp=appOf(magicStackDescriptor,'160');
          checks.mobileSourceKieuBinhDescriptor=!!magicStackProbe&&magicStackProbe.effects?.some(effect=>String(effect.id)==='160'&&effect.name==='Võ Dũng'&&effect.detail==='10% · 4 lượt')&&
            magicStackProbe.skill?.desc?.includes('[Kiêu Binh 2]')&&magicStackApp?.scope==='self'&&magicStackApp.turns===3&&
            magicStackApp.sourceEffectRowDuration===4&&magicStackApp.sourceSkillDuration===3&&magicStackApp.durationConflict===true&&
            magicStackApp.values?.tacticDamageMultiplierPerStack===.1&&magicStackApp.values?.stackLimit===10&&magicStackApp.stack===true&&
            magicStackApp.chance===1&&magicStackApp.chanceClassification==='SOURCE_EXACT_UNCONDITIONAL_SELF_APPLICATION'&&
            magicStackApp.dispelPolicy==='undispellable'&&magicStackApp.stackingClassification==='SOURCE_EXACT_STACKABLE_WITH_SIMULATED_ADD_ONE_LAYER_PER_APPLICATION_AND_CAP_10'&&
            magicStackApp.unresolvedMechanics?.includes('SOURCE_EFFECT_ROW_DURATION_CONFLICTS_WITH_SKILL_DURATION')&&
            magicStackApp.unresolvedMechanics?.includes('SOURCE_STACK_INCREMENT_AND_STACK_CAP_UNPUBLISHED');
          checks.mobileSourceKieuBinhDiagnostics={probe:magicStackProbe&&{mapId:magicStackProbe.mapId,npcId:magicStackProbe.npcId,skill:magicStackProbe.skill,effects:magicStackProbe.effects},application:magicStackApp};
          const dragonAttackApp=appOf(dragonBuffDescriptor,'70');
          checks.mobileSourceDragonAttackScalingDescriptor=!!dragonBuffProbe&&dragonAttackApp?.scope==='allies'&&dragonAttackApp.turns>=1&&
            dragonAttackApp.values?.outgoingDamageMultiplier>1&&
            Math.abs(dragonAttackApp.values?.damageBonusPerAdditionalBeneficialType-dragonAttackApp.sourceMagnitude/1000)<1e-9&&
            dragonAttackApp.values?.additionalBuffBonusCap===.5&&
            dragonAttackApp.formulaClassification==='SIMULATED_SOURCE_BASE_ATTACK_BONUS_PLUS_10_PERCENT_OF_BASE_PER_ADDITIONAL_BUFF'&&
            dragonAttackApp.unresolvedMechanics?.includes('SOURCE_BUFF_COUNT_SCALING_UNQUANTIFIED');
          checks.mobileSourceDragonAttackScalingDescriptorDiagnostics={probe:dragonBuffProbe&&{mapId:dragonBuffProbe.mapId,npcId:dragonBuffProbe.npcId,skill:dragonBuffProbe.skill,effects:dragonBuffProbe.effects},application:dragonAttackApp};
          const moonSoulApp=appOf(moonSoulDescriptor,'2');
          checks.mobileSourceMoonSoulConditionalDescriptor=!!moonSoulProbe&&moonSoulApp?.requiresSourceEffectId==='33'&&
            moonSoulApp.conditionSourceName==='Nguyệt Hồn'&&moonSoulApp.turns===1&&moonSoulApp.chance===1&&
            moonSoulApp.formulaClassification==='SOURCE_EXACT_CONDITIONAL_CONTROL_AND_DURATION'&&
            moonSoulDescriptor?.sourceHitCount===2&&JSON.stringify(moonSoulDescriptor?.sourceHitMultipliers)===JSON.stringify([1,1])&&
            moonSoulDescriptor?.sourceHitCoefficientClassification==='SOURCE_EXACT_TWO_COLUMN_CLAUSE_COEFFICIENTS'&&
            moonSoulDescriptor?.sourceMoraleDamageScaling?.classification==='SIMULATED_LINEAR_50_PERCENT_FROM_MORALE_DRAIN_AND_POST_DRAIN_MORALE'&&
            moonSoulDescriptor?.sourceMoraleEffects?.some(effect=>effect.scope==='targets'&&effect.delta===-165&&effect.amount===150&&
              effect.simulatedVariableAmount===15&&effect.variableClassification==='SIMULATED_10_PERCENT_OF_FIXED_AMOUNT_CAPPED_AT_20')&&
            moonSoulDescriptor?.skillFieldProvenance?.secondaryEffects==='SIMULATED_SOURCE_MORALE_DAMAGE_SCALING';
          const breakApp=appOf(breakDescriptor,'117');
          checks.mobileSourceVoTranConditionalDescriptor=!!breakProbe&&breakApp?.scope==='targets'&&breakApp?.turns===1&&
            breakApp?.requiresSourceEffectId==='68'&&breakApp?.conditionSourceName==='Thiên Hỏa'&&
            breakApp?.conditionClassification==='SOURCE_EXACT_TARGET_HAS_STATUS'&&
            breakApp?.chanceClassification==='SOURCE_EXACT_UNCONDITIONAL_WHEN_CONDITION_MET'&&
            breakApp?.triggerClassification==='SOURCE_EXACT_ONCE_PER_TARGET_AFTER_SKILL_HIT'&&
            breakApp?.formulaClassification==='SOURCE_EXACT_HEAVENLY_FIRE_CONDITION_AND_VO_TRAN_DURATION'&&
            JSON.stringify(breakApp?.unresolvedMechanics)===JSON.stringify([]);
          const trampleApp=appOf(tramplingDescriptor,'75'),trampleVariantApp=appOf(tramplingVariantDescriptor,'75');
          checks.mobileSourceTrampleStackDescriptor=!!tramplingProbe&&!!tramplingVariantProbe&&
            [trampleApp,trampleVariantApp].every(app=>app?.stack===true&&app.stackThreshold===3&&
              app.stackTrigger?.sourceId==='2'&&app.stackTrigger?.turns===1&&
              app.dispelPolicy==='undispellable'&&
              app.stackTriggerClassification==='SOURCE_EXACT_STACK_THRESHOLD_AND_CONTROL'&&
              app.stackResetClassification==='SIMULATED_RESET_AFTER_TRIGGER'&&
              app.formulaClassification==='SOURCE_EXACT_STACK_THRESHOLD_AND_CONTROL_WITH_SIMULATED_RESET');
          checks.mobileSourceControlDescriptor=controlDescriptor?.sourceApplications?.some(app=>app.sourceId==='2'&&app.kind==='mobile-source-control'&&app.scope==='targets'&&app.chance===.75&&app.turns===1);
          checks.mobileSourceGuardDescriptor=guardDescriptor?.sourceApplications?.some(app=>app.sourceId==='4'&&app.kind==='mobile-source-incoming'&&app.scope==='allies'&&app.values.incomingDamageMultiplier===.65&&app.turns===2);
          checks.mobileSourceNoBuffDescriptor=noBuffDescriptor?.sourceApplications?.some(app=>app.sourceId==='77'&&app.kind==='mobile-source-no-buffs'&&app.scope==='targets'&&app.turns===5&&app.condition==='TARGET_SURVIVES')&&
            noBuffDescriptor?.sourceTargetMode==='LEAST_TROOPS'&&noBuffDescriptor?.sourceConditionalMorale?.onKill===500&&noBuffDescriptor?.sourceConditionalMorale?.onSurvival===145;
          checks.mobileSourceBuffAdapters=!!noBuffDescriptor?.sourceApplications?.some(app=>app.sourceId==='5'&&app.scope==='self'&&app.turns===3&&app.values.criticalChanceAdd===.6)&&
            !!noBuffDescriptor?.sourceApplications?.some(app=>app.sourceId==='49'&&app.scope==='self'&&app.turns===3&&app.values.outgoingDamageMultiplier===1.15&&app.stackingClassification==='SIMULATED_ADDITIVE_PER_STACK');
          checks.mobileSourceDefenseDescriptor=appOf(defenseDescriptor,'18')?.scope==='enemies'&&appOf(defenseDescriptor,'18')?.turns===3&&
            appOf(defenseDescriptor,'18')?.values.incomingPhysicalDefenseMultiplier===.5;
          checks.mobileSourceMagicDefenseDescriptor=appOf(magicDefenseDescriptor,'19')?.scope==='targets'&&appOf(magicDefenseDescriptor,'19')?.turns===2&&
            appOf(magicDefenseDescriptor,'19')?.values.incomingTacticDefenseMultiplier===.75;
          checks.mobileSourceTacticDefenseDescriptor=appOf(tacticDefenseDescriptor,'20')?.scope==='targets'&&appOf(tacticDefenseDescriptor,'20')?.turns===2&&
            appOf(tacticDefenseDescriptor,'20')?.values.incomingMagicDefenseMultiplier===.6;
          checks.mobileSourceCompoundDefenseDescriptor=appOf(compoundDefenseDescriptor,'20')?.values.incomingMagicDefenseMultiplier===.7&&
            appOf(compoundDefenseDescriptor,'20')?.values.incomingPhysicalDefenseMultiplier===.7;
          checks.mobileSourceDefenseStatusCoverage=skillAudit.sourceStatusIds>=139&&skillAudit.legacySourceStatusIds+skillAudit.newSourceStatusIds.length===skillAudit.sourceStatusIds;
          checks.mobileSourceHealingReductionDescriptor=appOf(healingReductionDescriptor,'30')?.scope==='targets'&&appOf(healingReductionDescriptor,'30')?.turns===2&&
            appOf(healingReductionDescriptor,'30')?.values.incomingHealingMultiplier===.5;
          checks.mobileSourceLifestealDescriptor=appOf(lifestealDescriptor,'31')?.scope==='self'&&appOf(lifestealDescriptor,'31')?.turns===3&&
            appOf(lifestealDescriptor,'31')?.values.lifestealDamageMultiplier===.2&&appOf(lifestealDescriptor,'31')?.formulaClassification==='DERIVED_FROM_SOURCE_DAMAGE_RATIO';
          checks.mobileSourceShieldDescriptor=appOf(shieldDescriptor,'37')?.scope==='allies'&&appOf(shieldDescriptor,'37')?.turns===2&&
            appOf(shieldDescriptor,'37')?.chance===.85&&appOf(shieldDescriptor,'37')?.values.damageBlockCharges===1;
          checks.mobileSourceConditionalControlDescriptor=deathDescriptor?.sourceConditionalMorale?.onKill===500&&deathDescriptor?.sourceConditionalMorale?.onSurvival===0&&
            deathDescriptor?.sourceConditionalMorale?.onAction===50&&deathDescriptor?.sourceConditionalMorale?.onSurvivalStatus?.sourceId==='2'&&
            deathDescriptor?.sourceConditionalMorale?.onSurvivalStatus?.turns===1&&deathDescriptor?.sourceConditionalMorale?.sourceEffectId==='48'&&
            !String(deathDescriptor?.skillFieldProvenance?.secondaryEffects||'').startsWith('UNRESOLVED');
          checks.mobileSourceMoraleTickDescriptor=appOf(moraleTickDescriptor,'171')?.scope==='other-allies'&&
            appOf(moraleTickDescriptor,'171')?.turns===3&&appOf(moraleTickDescriptor,'171')?.values.moralePerTurn===5&&
            appOf(moraleTickDescriptor,'171')?.formulaClassification==='SOURCE_MORALE_MAGNITUDE_WITH_SIMULATED_POINT_UNIT_PER_OWNER_TURN';
          checks.mobileSourceAttackVectorDescriptors=appOf(physicalBuffDescriptor,'9')?.scope==='allies'&&appOf(physicalBuffDescriptor,'9')?.turns===2&&appOf(physicalBuffDescriptor,'9')?.values.physicalDamageMultiplier===1.25&&
            appOf(magicBuffDescriptor,'10')?.scope==='self'&&appOf(magicBuffDescriptor,'10')?.values.tacticDamageMultiplier===1.25&&
            appOf(tacticBuffDescriptor,'11')?.scope==='allies'&&appOf(tacticBuffDescriptor,'11')?.values.magicDamageMultiplier===1.25&&
            appOf(attackDebuffDescriptor,'13')?.scope==='targets'&&appOf(attackDebuffDescriptor,'13')?.chance===.75&&appOf(attackDebuffDescriptor,'13')?.values.physicalDamageMultiplier===.75;
          checks.mobileSourceDragonBuffDescriptor=appOf(dragonBuffDescriptor,'70')?.scope==='allies'&&appOf(dragonBuffDescriptor,'70')?.turns===2&&
            appOf(dragonBuffDescriptor,'70')?.values.outgoingDamageMultiplier===1.2&&appOf(dragonBuffDescriptor,'70')?.unresolvedMechanics?.includes('SOURCE_BUFF_COUNT_SCALING_UNQUANTIFIED');
          checks.mobileSourceAllDefenseDescriptor=appOf(allDefenseDescriptor,'21')?.scope==='enemies'&&appOf(allDefenseDescriptor,'21')?.turns===3&&
            appOf(allDefenseDescriptor,'21')?.values.incomingDefenseMultiplier===.25;
          const guard50=sourceStatusSamples['50'],lastStand58=sourceStatusSamples['58'],lastStandTarget58=sourceStatusSamples['58-lowest'];
          const guardUnit={hp:1000,maxHp:1000,effects:[],team:'p',slot:0},lastStandUnit={hp:500,maxHp:1000,effects:[],team:'p',slot:0};
          const guardApplied=!!guard50?.app&&c.applyMobileSourceStatus(guardUnit,guard50.app)&&c.applyMobileSourceStatus(guardUnit,guard50.app);
          const lastStandApplied=!!lastStand58?.app&&c.applyMobileSourceStatus(lastStandUnit,lastStand58.app);
          checks.mobileSourceDefenseUpExactAndStacked=guard50?.app?.turns===Number(guard50.effect.detail.match(/(\\d+)\\s*lượt/i)?.[1])&&
            guard50?.app?.values.incomingDefensePerStack===Number(guard50.effect.detail.match(/(\\d+(?:[.,]\\d+)?)%/)?.[1]?.replace(',','.'))/100&&
            guard50?.app?.stackingClassification==='SOURCE_EXACT_ADD_STACK'&&guardApplied&&guardUnit.effects[0]?.stacks===2&&
            Math.abs(c.p2StatusFactor(guardUnit,'incomingDefenseMultiplier')-(1+guard50.app.values.incomingDefensePerStack*2))<1e-9;
          checks.mobileSourceLastStandMagnitudeAndScaling=lastStand58?.app?.values.defenseBonusAtZeroTroops===Number(lastStand58.effect.detail.match(/(\\d+(?:[.,]\\d+)?)%/)?.[1]?.replace(',','.'))/100&&
            lastStand58?.app?.formulaClassification==='SOURCE_MAGNITUDE_WITH_SIMULATED_LINEAR_INTERPOLATION'&&lastStandApplied&&
            Math.abs(c.p2StatusFactor(lastStandUnit,'incomingDefenseMultiplier')-(1+lastStand58.app.values.defenseBonusAtZeroTroops*.5))<1e-9;
          checks.mobileSourceLastStandLowestAllyTargetDescriptor=lastStandTarget58?.app?.scope==='lowest-ally'&&lastStandTarget58?.app?.turns===3;
          const moonSoul33=sourceStatusSamples['33'],healingVitality74=sourceStatusSamples['74'];
          const silence184=sourceStatusSamples['184'],silenceTurns=Number(silence184?.skill?.desc.match(/\\[Vô Ngôn\\][\\s\\S]{0,45}?duy trì\\s+(\\d+)\\s*lượt/i)?.[1]);
          const bounty54=sourceStatusSamples['54'],insight55=sourceStatusSamples['55'];
          const confusion51=sourceStatusSamples['51'];
          const shield108=sourceStatusSamples['108'],shieldExact108=sourceStatusSamples['108-exact'];
          const progressive29=sourceStatusSamples['29'];
          const fortune65=sourceStatusSamples['65'];
          const heavenlyFire68=sourceStatusSamples['68'];
          const octagram123=sourceStatusSamples['123'];
          const revival152=sourceStatusSamples['152'];
          const bountyRawMagnitude=Number(bounty54?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)\\s*[·x*]\\s*\\d+\\s*lượt/i)?.[1]?.replace(',','.'));
          const insightRawMagnitude=Number(insight55?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)\\s*[·x*]\\s*\\d+\\s*lượt/i)?.[1]?.replace(',','.'));
          checks.mobileSourceBountySelectors=sourceStatusSamples['54-least-enemy']?.app?.scope==='least-enemy'&&
            sourceStatusSamples['54-random-enemies']?.app?.targetCount===2&&
            sourceStatusSamples['54-highest-troops-and-random']?.app?.additionalRandomTargets===1&&
            sourceStatusSamples['54-enemies']?.app?.scope==='enemies';
          checks.mobileSourceBountyMagnitudeIsNotMisread=Number.isFinite(bountyRawMagnitude)?
            bounty54?.app?.sourceMagnitude===bountyRawMagnitude&&bounty54?.app?.turns===Number(bounty54.effect.detail.match(/(\\d+)\\s*lượt/i)?.[1]):
            bounty54?.app?.sourceMagnitude===undefined&&bounty54?.app?.turns===Number(bounty54?.effect?.detail?.match(/(\\d+)\\s*lượt/i)?.[1]);
          checks.mobileSourceInsightMagnitude=Number.isFinite(insightRawMagnitude)&&insight55?.app?.scope==='self'&&
            insight55?.app?.values.damageToBountyMultiplier===insightRawMagnitude&&insight55?.app?.formulaClassification==='SIMULATED_DIRECT_DAMAGE_MULTIPLIER_FROM_SOURCE_MAGNITUDE'&&
            insight55?.app?.turns===Number(insight55.effect.detail.match(/(\\d+)\\s*lượt/i)?.[1]);
          checks.mobileSourceConfusionDescriptor=confusion51?.app?.scope==='enemies'&&confusion51?.app?.chance===Number(confusion51.effect.detail.match(/(\\d+(?:[.,]\\d+)?)%/)?.[1]?.replace(',','.'))/100&&
            confusion51?.app?.turns===Number(confusion51.effect.detail.match(/(\\d+)\\s*lượt/i)?.[1])&&confusion51?.app?.kind==='mobile-source-confusion';
          checks.mobileSourceShieldDescriptor=!!shield108&&['self','allies'].includes(shield108.app.scope)&&shield108.app.turns>0&&
            shield108.app.kind==='mobile-source-max-hp-shield'&&shield108.app.values.maxHpShieldRatio>0;
          checks.mobileSourceShieldExactRatio=!!shieldExact108&&shieldExact108.app.values.maxHpShieldRatio===shieldExact108.app.sourceMagnitude/100&&
            shieldExact108.app.formulaClassification==='SOURCE_MAX_HP_SHIELD_RATIO';
          const progressiveMagnitude=Number(progressive29?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)%/)?.[1]?.replace(',','.'))/100;
          const progressiveTurns=Number(progressive29?.effect?.detail?.match(/(\\d+)\\s*lượt/i)?.[1]);
          checks.mobileSourceProgressiveVulnerabilityDescriptor=!!progressive29&&progressive29.app.scope==='targets'&&progressiveMagnitude>0&&
            progressive29.app.values.damageTakenIncreasePerTargetAction===progressiveMagnitude&&progressive29.app.turns===progressiveTurns&&
            progressive29.app.simulatedStackLimit===5&&progressive29.app.formulaClassification==='SIMULATED_PROGRESSIVE_VULNERABILITY_FROM_SOURCE_MAGNITUDE';
          const fortuneDetail=fortune65?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)\\s*[·x*]\\s*(\\d+)\\s*lượt/i);
          const fortuneMaximum=Number(fortuneDetail?.[1]?.replace(',','.')),fortuneTurns=Number(fortuneDetail?.[2]);
          checks.mobileSourceFortuneDescriptor=!!fortune65&&fortune65.app.scope==='self'&&fortune65.app.values.maxDamageMultiplier===fortuneMaximum&&
            fortune65.app.sourceMagnitude===fortuneMaximum&&fortune65.app.turns===fortuneTurns&&
            fortune65.app.formulaClassification==='SOURCE_MAX_MULTIPLIER_WITH_SIMULATED_UNIFORM_INTEGER_PICK';
          const fireDuration=Number(heavenlyFire68?.effect?.detail?.match(/(\\d+)\\s*lượt/i)?.[1]||heavenlyFire68?.skill?.desc?.match(/Thiên Hỏa[^.]{0,45}?duy trì\\s+(\\d+)\\s*lượt/i)?.[1]);
          checks.mobileSourceHeavenlyFireDescriptor=!!heavenlyFire68&&heavenlyFire68.app.scope==='targets'&&heavenlyFire68.app.turns===fireDuration&&
            heavenlyFire68.app.values.currentTroopLossRatio>0&&heavenlyFire68.app.values.spreadChance===.25&&
            heavenlyFire68.app.dispelPolicy==='unremovable'&&heavenlyFire68.app.formulaClassification.startsWith('SIMULATED_');
          const octagramDuration=Number(octagram123?.effect?.detail?.match(/(\\d+)\\s*lượt/i)?.[1]);
          const octagramMagnitude=Number(octagram123?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)\\s*[·x*]/)?.[1]?.replace(',','.'));
          checks.mobileSourceOctagramDescriptor=!!octagram123&&octagram123.app.scope==='lowest-ally'&&octagram123.app.turns===octagramDuration&&
            octagram123.app.values.damageBlockCharges===1&&octagram123.app.sourceMagnitude===octagramMagnitude&&
            octagram123.app.formulaClassification==='SOURCE_EXACT_ONE_HIT_REDIRECT_WITH_SIMULATED_UNIFORM_RANDOM_TARGET';
          const revivalDuration=Number(revival152?.effect?.detail?.match(/(\\d+)\\s*lượt/i)?.[1]);
          const revivalMagnitude=Number(revival152?.effect?.detail?.match(/^(\\d+(?:[.,]\\d+)?)\\s*[·x*]/)?.[1]?.replace(',','.'));
          checks.mobileSourceRevivalDescriptor=!!revival152&&['self','allies','targets','lowest-ally'].includes(revival152.app.scope)&&
            revival152.app.turns===revivalDuration&&revival152.app.values.healPerConsumedStack>0&&
            revival152.app.values.stackCount>0&&revival152.app.sourceMagnitude===revivalMagnitude&&
            revival152.app.dispelPolicy==='unknown'&&revival152.app.formulaClassification==='SIMULATED_SOURCE_MAGNITUDE_AS_FLAT_TROOP_HEAL_PER_CONSUMED_STACK';
          checks.mobileSourceSilenceDescriptor=silence184?.app?.scope==='targets'&&silenceTurns>0&&silence184?.app?.turns===silenceTurns&&
            silence184?.app?.kind==='mobile-source-skill-silence';
          const moraleProtected={morale:80,effects:[],team:'p',slot:0};
          const moraleProtectedApplied=!!moonSoul33?.app&&c.applyMobileSourceStatus(moraleProtected,moonSoul33.app);
          if(moraleProtectedApplied)c.p2Morale(moraleProtected,-25);
          checks.mobileSourceMoonSoulBlocksMoraleLoss=moonSoul33?.app?.scope==='self'&&moonSoul33?.app?.values.moraleLossMultiplier===0&&
            moraleProtectedApplied&&moraleProtected.morale===80;
          const healer=c.p2Unit(id,'p',0,1),plainRecipient=c.p2Unit(id,'p',1,1),buffedRecipient=plainRecipient&&structuredClone(plainRecipient);
          if(plainRecipient&&buffedRecipient){plainRecipient.hp=Math.floor(plainRecipient.maxHp*.5);buffedRecipient.hp=plainRecipient.hp;}
          const healingBuffApplied=!!buffedRecipient&&!!healingVitality74?.app&&c.applyMobileSourceStatus(buffedRecipient,healingVitality74.app);
          const plainSourceHeal=healer&&plainRecipient?c.p2Heal(healer,plainRecipient,.5):null;
          const buffedSourceHeal=healer&&buffedRecipient?c.p2Heal(healer,buffedRecipient,.5):null;
          checks.mobileSourceHealingReceivedBuff=healingVitality74?.app?.scope==='allies'&&healingVitality74?.app?.values.incomingHealingMultiplier>1&&
            healingVitality74?.app?.formulaClassification==='SOURCE_PERCENT_WITH_DERIVED_HEAL_RECEIVED_ADAPTER'&&healingBuffApplied&&
            plainSourceHeal?.amount>0&&buffedSourceHeal?.amount===Math.round(plainSourceHeal.amount*healingVitality74.app.values.incomingHealingMultiplier);
          checks.mobileSourceDefenseDiagnostics={guard50:guard50&&{mapId:guard50.mapId,detail:guard50.effect.detail,app:guard50.app},lastStand58:lastStand58&&{mapId:lastStand58.mapId,detail:lastStand58.effect.detail,app:lastStand58.app},lowestAlly:lastStandTarget58&&{mapId:lastStandTarget58.mapId,detail:lastStandTarget58.effect.detail,app:lastStandTarget58.app}};
          checks.mobileSourcePurificationDescriptor=appOf(purificationDescriptor,'46')?.scope==='self'&&appOf(purificationDescriptor,'46')?.turns===2&&
            appOf(purificationDescriptor,'46')?.values.damageBonusPerBeneficialBuff===.2&&
            appOf(purificationHighDescriptor,'46')?.scope==='self'&&appOf(purificationHighDescriptor,'46')?.turns===2&&
            appOf(purificationHighDescriptor,'46')?.values.damageBonusPerBeneficialBuff===1;
          checks.mobileSourcePurificationCoverage=skillAudit.sourceStatusIds>=139&&skillAudit.legacySourceStatusIds+skillAudit.newSourceStatusIds.length===skillAudit.sourceStatusIds;
          checks.mobileSourceNoBuffDiagnostics=noBuffDescriptor?.sourceApplications||[];
          if(!b)return checks;
          const enemy=b.e[0],beforeNpcSkillEvents=b.events.length;enemy.morale=100;q.perform(enemy);
          const npcSkillEvent=b.events.at(-1);
          const damageOne=enemy.effects.find(effect=>effect.kind==='mobile-damage-one');
          const beforeDamageOneHit=enemy.hp,damageOneHit=c.p2Hit(b.p[0],enemy,'physical',1);
          checks.mobileSourceEffectInNativeCombat=firstEnemySkill?.sourceApplications?.some(app=>app.sourceId==='3'&&app.kind==='mobile-damage-one'&&app.scope==='self'&&app.turns===1)&&
            damageOne?.turns===1&&damageOneHit?.amount===1&&enemy.hp===beforeDamageOneHit-1;
          checks.mobileSourceEffectDiagnostics={scope:firstEnemySkill?.sourceApplications?.find(app=>app.sourceId==='3')?.scope,effect:damageOne,hit:damageOneHit};
          checks.nativeAction=b.events.length===beforeNpcSkillEvents+1;
          checks.mobileNpcSkillInNativeCombat=npcSkillEvent?.skill===firstSourceSkill.name&&
            npcSkillEvent?.kind==='tactic'&&npcSkillEvent?.hits?.length===1&&npcSkillEvent.hits[0].amount>0&&
            npcSkillEvent?.actorTeam==='e'&&npcSkillEvent?.actor===enemy.name;
          checks.mobileNpcSkillEvent=npcSkillEvent?{skill:npcSkillEvent.skill,kind:npcSkillEvent.kind,
            mode:npcSkillEvent.mode,hits:npcSkillEvent.hits}:null;
          // Deterministic forced victory exercises the real native finish owner, not balance.
          for(const u of b.e)u.hp=0;
          if(!b.finished)q.finishBattle();
          const s=q.getGame(),report=b.report;
          checks.settlement=b.won&&c.state().cleared[n.id]===true&&s.cleared.length===28&&report?.nlContentC?.id===n.id&&report?.nlContentC?.mobileSource?.record?.ident===n.source?.ident&&report?.rewards?.iron===undefined;
          const mobileDrop=report?.nlContentC?.mobileDropRolls?.rows?.find(x=>x.sourceId==='34');
          checks.mobileCampaignDrop=mobileDrop?.status==='SOURCE_DROP_ROLLED'&&mobileDrop?.rate===100&&
            mobileDrop?.runtimeId==='mobile-vng-equipment-34'&&s.items.some(x=>x.base==='mobile-vng-equipment-34')&&
            report?.nlContentC?.mobileDropRolls?.sourceEdition==='CURRENT_VNG_MOBILE_WIKI_VIETNAMESE';
          const genericBattle=q.debugBattle();if(genericBattle)genericBattle.seed=1972;
          const genericMaterialRoll=c.mobileCampaignDrops({map:{sourceId:'80'},n:{source:{ident:'1678',drops:[{id:0,name:'Nguyên liệu',category:'',rate:12}]}}});
          const genericMaterial=genericMaterialRoll?.rows?.[0],materialSettle=genericMaterialRoll&&window.__NL_ITEM_QA__?.settleMobileDrops(genericMaterialRoll,'qa:generic-material-drop');
          const materialState=q.getGame();
          checks.mobileGenericMaterialDiagnostics={row:genericMaterial,settlement:genericMaterialRoll?.settlement||null,
            settleResult:materialSettle,stack:genericMaterial?.runtimeId?materialState.nlItemsV1?.stacks?.[genericMaterial.runtimeId]||0:null,
            saveVersion:materialState.version};
          checks.mobileGenericMaterialDrop=genericMaterial?.status==='SIMULATED_MATERIAL_POOL_DROP'&&genericMaterial?.hit===true&&
            genericMaterial?.rate===12&&genericMaterial?.sourceIdentityStatus==='SOURCE_GENERIC_ITEM_ID_UNPUBLISHED'&&
            genericMaterial?.selectionClassification==='SIMULATED_UNIFORM_FROM_32_SOURCE_EXACT_STONE_CRATE_OPTIONS'&&
            /^mobile-vng-item-\\d+$/.test(genericMaterial?.runtimeId||'')&&materialSettle===true&&
            materialState.nlItemsV1?.stacks?.[genericMaterial.runtimeId]===1&&materialState.version===5&&genericMaterialRoll.settlement?.granted===1;
          const mobileGear=s.items.find(x=>x.base==='mobile-vng-equipment-34');
          const unarmed=c.p2Unit(id,'p',0,1),equipResult=mobileGear&&window.__NL_ITEM_QA__?.equipOwned(id,mobileGear.uid),armed=c.p2Unit(id,'p',0,1);
          checks.mobileGearLiveCombat=!!equipResult?.ok&&equipResult.detail?.slot==='armor'&&armed.def>unarmed.def&&armed.hp>unarmed.hp&&
            q.getGame().gear[id]?.armor===mobileGear.uid&&q.getGame().version===5;
          checks.sealCurrencySettlement=report?.rewards?.chienTich===650+c.npcDifficulty(n.id)*240+(n.boss?500:0)&&c.state().chienTich===report.rewards.chienTich&&c.state().hoPhu===0;
          checks.firstMerit=s.nlClassicA.merit-firstMerit>=c.npcMerit(n.id)&&report?.nlContentC?.meritAward===s.nlClassicA.merit-firstMerit;
          const balance=s.silver,meritBalance=s.nlClassicA.merit;q.finishBattle();checks.noDuplicate=q.getGame().silver===balance&&q.getGame().nlClassicA.merit===meritBalance;
          // Exercise the source-priced shop through the visible production screen.
          const shopState=q.getGame();shopState.silver=1000000;shopState.gold=1000;q.setGame(shopState);
          document.querySelector('.nav[data-tab="equipment"]')?.click();
          document.querySelector('[data-nl-item-bridge] [data-nli-shop="1"]')?.click();
          const shopSearch=document.querySelector('[data-nl-item-bridge] [data-nli-search]');
          if(shopSearch){shopSearch.value='Thiết Kiếm';shopSearch.dispatchEvent(new InputEvent('input',{bubbles:true}));}
          // D09 renders an icon tile before the selected native transactional card.
          document.querySelector('[data-nl-item-bridge] [data-d09-select="id:mobile-vng-equipment-1"]')?.click();
          const shopItem=document.querySelector('[data-nl-item-bridge] article.nli-gear[data-nl-art-item="mobile-vng-equipment-1"]');
          const shopBalance=q.getGame().silver,shopCount=q.getGame().items.length;
          const shopPrice=shopItem?.innerText.includes('400 bạc');
          shopItem?.querySelector('[data-nli-action="buy"]')?.click();
          const afterShop=q.getGame();
          checks.mobileShopPurchase=!!shopPrice&&afterShop.silver===shopBalance-400&&
            afterShop.items.length===shopCount+1&&afterShop.items.some(x=>x.base==='mobile-vng-equipment-1')&&afterShop.version===5;
          document.querySelector('[data-nl-item-bridge] [data-nli-shop="0"]')?.click();
          const purchased=afterShop.items.find(x=>x.base==='mobile-vng-equipment-1'&&!shopState.items.some(y=>String(y.uid)===String(x.uid)));
          if(purchased)document.querySelector('[data-nl-item-bridge] [data-d09-select="uid:'+CSS.escape(String(purchased.uid))+'"]')?.click();
          const ownedShopItem=purchased&&document.querySelector('[data-nl-item-bridge] article.nli-gear [data-nli-action="sell"][data-uid="'+CSS.escape(String(purchased.uid))+'"]')?.closest('article.nli-gear');
          const sellPrice=ownedShopItem?.innerText.includes('13 Bạc');
          ownedShopItem?.querySelector('[data-nli-action="sell"]')?.click();
          const afterSale=q.getGame();
          checks.mobileGearSale=!!sellPrice&&afterSale.silver===shopBalance-400+13&&
            afterSale.items.length===shopCount&&!afterSale.items.some(x=>x.base==='mobile-vng-equipment-1')&&afterSale.version===5;
          const beforeMoraleProbe=q.getGame(),moraleProbe=c.skillProbe('Cổ Vũ'),moraleDesc=moraleProbe&&c.describeSkill(moraleProbe.skill,'strategist',false);
          checks.mobileMoraleDescriptor=!!moraleProbe&&moraleDesc?.sourceSkillClassification==='SOURCE_MORALE_ONLY_ADAPTED'&&
            moraleDesc?.pattern==='morale'&&moraleDesc?.bonusMorale===45&&moraleDesc?.sourceMoraleScope==='OTHER_ALLIES';
          q.closeBattle('city');
          if(moraleProbe){
            const probeMap=c.map(moraleProbe.mapId),probeState=JSON.parse(JSON.stringify(beforeMoraleProbe));
            probeState.nlContentC.mobileCommanderLevel=440;
            for(const previous of probeMap.npcs.slice(0,moraleProbe.npcIndex))probeState.nlContentC.cleared[previous.id]=true;
            delete probeState.nlContentC.cleared[moraleProbe.npcId];q.setGame(probeState);
            const launched=c.startNpcSourceProbe(moraleProbe.npcId),mb=q.debugBattle();
            const moraleUnit=mb?.e?.find(u=>u.nlMobileSource?.sourceSkillName==='Cổ Vũ'&&u.slot===moraleProbe.slot);
            const allies=(mb?.e||[]).filter(u=>u!==moraleUnit);for(const unit of mb?.e||[])unit.morale=0;if(moraleUnit)moraleUnit.morale=100;
            const beforeMoraleEvents=mb?.events?.length||0;if(moraleUnit)q.perform(moraleUnit);
            const moraleEvent=mb?.events?.at(-1);
            checks.mobileMoraleInNativeCombat=!!launched&&!!moraleUnit&&allies.length>0&&moraleEvent?.mode==='drum'&&
              moraleEvent?.skill==='Cổ Vũ'&&moraleEvent?.hits?.length===0&&mb.events.length===beforeMoraleEvents+1&&
              allies.every(unit=>unit.morale===45)&&moraleUnit.morale===0&&moraleEvent.description.includes('45 sĩ khí');
            q.closeBattle('city');q.setGame(beforeMoraleProbe);
          }else checks.mobileMoraleInNativeCombat=false;
          const variableMoraleProbe=c.skillProbe('Thiên Chinh'),variableMoraleDescriptor=variableMoraleProbe&&
            c.describeSkill(variableMoraleProbe.skill,variableMoraleProbe.role||'strategist',false),variableMoraleEffect=variableMoraleDescriptor?.sourceMoraleEffects?.find(effect=>effect.variable);
          checks.mobileMoraleVariableDescriptor=variableMoraleEffect?.amount===85&&variableMoraleEffect?.simulatedVariableAmount===9&&
            variableMoraleEffect?.delta===94&&variableMoraleEffect?.variableClassification==='SIMULATED_10_PERCENT_OF_FIXED_AMOUNT_CAPPED_AT_20'&&
            variableMoraleDescriptor?.skillFieldProvenance?.secondaryEffects==='SIMULATED_SOURCE_MORALE_VARIABLE';
          if(variableMoraleProbe){
            const variableMap=c.map(variableMoraleProbe.mapId),variableState=JSON.parse(JSON.stringify(beforeMoraleProbe));
            variableState.nlContentC.mobileCommanderLevel=440;
            for(const previous of variableMap.npcs.slice(0,variableMoraleProbe.npcIndex))variableState.nlContentC.cleared[previous.id]=true;
            delete variableState.nlContentC.cleared[variableMoraleProbe.npcId];q.setGame(variableState);
            const variableLaunched=c.startNpcSourceProbe(variableMoraleProbe.npcId),variableBattle=q.debugBattle(),variableCaster=variableBattle?.e?.find(unit=>unit.slot===variableMoraleProbe.slot&&unit.nlMobileSource?.sourceSkillName==='Thiên Chinh'),
              variableRecipient=variableBattle?.e?.find(unit=>unit!==variableCaster&&unit.hp>0),variableEnemy=variableBattle?.p?.find(unit=>unit.hp>0);
            for(const unit of variableBattle?.e||[])unit.morale=0;for(const unit of variableBattle?.p||[])unit.morale=100;
            if(variableCaster)variableCaster.morale=100;
            const variableEventCount=variableBattle?.events?.length||0;if(variableCaster)q.perform(variableCaster);
            const variableEvent=variableBattle?.events?.at(-1),variableAllyChange=variableEvent?.mobileSourceMoraleChanges?.find(change=>change.targetId===variableRecipient?.id),
              variableEnemyChange=variableEvent?.mobileSourceMoraleChanges?.find(change=>change.targetId===variableEnemy?.id);
            checks.mobileMoraleVariableNative=!!variableLaunched&&!!variableCaster&&!!variableRecipient&&!!variableEnemy&&
              variableBattle.events.length===variableEventCount+1&&variableEvent?.actor===variableCaster.name&&
              variableAllyChange?.sourceAmount===85&&variableAllyChange?.simulatedVariableAmount===9&&
              variableAllyChange?.requestedDelta===94&&variableAllyChange?.appliedDelta===94&&
              variableAllyChange?.classification==='SOURCE_FIXED_PLUS_SIMULATED_MORALE_VARIABLE'&&
              variableEnemyChange?.requestedDelta===-20&&variableEnemyChange?.appliedDelta===-20&&
              variableRecipient.morale===94&&variableEnemy.morale===80&&
              variableEvent?.description.includes('SIMULATED {X}')&&variableEvent.description.includes('+9');
            checks.mobileMoraleVariableDiagnostics={skill:variableCaster?.skill,effect:variableMoraleEffect,
              ally:variableAllyChange,enemy:variableEnemyChange,allyMorale:variableRecipient?.morale,enemyMorale:variableEnemy?.morale};
            q.closeBattle('city');q.setGame(beforeMoraleProbe);
          }else checks.mobileMoraleVariableNative=false;
          // Source Hỗn Loạn and Thủ Hộ are applied by the real native P2 event/status/hit path.
          q.closeBattle('city');
          const beforeStatusProbe=q.getGame();
          function launchStatusProbe(probe,fullFormation=false){
            if(!probe)return null;const mapKey=String(probe.mapId),map=c.map(mapKey.startsWith('wiki-map-')?mapKey:'wiki-map-'+mapKey),g=JSON.parse(JSON.stringify(beforeStatusProbe));
            if(fullFormation)g.slots=g.roster.slice(0,5).concat(Array(9).fill(null)).slice(0,9);
            g.nlContentC.mobileCommanderLevel=440;g.nlClassicA.orders=60;g.hero[id].troops=3000;
            for(const prev of map.npcs.slice(0,probe.npcIndex))g.nlContentC.cleared[prev.id]=true;
            delete g.nlContentC.cleared[probe.npcId];q.setGame(g);
            return c.startNpcSourceProbe(probe.npcId)?q.debugBattle():null;
          }
          const magicStackBattle=launchStatusProbe(magicStackProbe,true),magicStackCaster=magicStackBattle?.e?.find(unit=>unit.slot===magicStackProbe?.slot&&unit.nlMobileSource?.sourceSkillName==='Uy Chấn Tiêu Dao');
          if(magicStackBattle&&magicStackCaster){
            for(const unit of [...magicStackBattle.p,...magicStackBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            magicStackCaster.morale=Math.max(500,Number(magicStackCaster.nlSourceMoraleCap)||130);q.perform(magicStackCaster);
            const magicStackCast=magicStackBattle.events.at(-1),firstMagicStack=magicStackCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='160'),
              firstMagicStackCount=firstMagicStack?.stacks,
              secondApplied=!!magicStackApp&&c.applyMobileSourceStatus(magicStackCaster,magicStackApp),
              statusAfterSecond=magicStackCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='160'),secondStackCount=statusAfterSecond?.stacks;
            magicStackCaster.morale=0;q.perform(magicStackCaster);
            const stackReplay=magicStackBattle.events.at(-1)?.state?.e?.find(unit=>unit.slot===magicStackCaster.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='160'),
              twoStackMagicActor=structuredClone(magicStackCaster);
            let capApplications=true;for(let i=0;i<8;i++)capApplications=c.applyMobileSourceStatus(magicStackCaster,magicStackApp)&&capApplications;
            const capStatus=magicStackCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='160'),capReached=capStatus?.stacks,
              capRefresh=c.applyMobileSourceStatus(magicStackCaster,magicStackApp),capAfterRefresh=magicStackCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='160')?.stacks,
              boostedMagicActor=structuredClone(twoStackMagicActor),plainMagicActor=structuredClone(twoStackMagicActor),expectedMagicActor=structuredClone(twoStackMagicActor),
              magicTarget=magicStackBattle.p.find(unit=>unit.hp>0),boostedMagicTarget=structuredClone(magicTarget),plainMagicTarget=structuredClone(magicTarget),expectedMagicTarget=structuredClone(magicTarget);
            plainMagicActor.effects=plainMagicActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='160');
            expectedMagicActor.effects=expectedMagicActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='160');
            for(const unit of [boostedMagicTarget,plainMagicTarget,expectedMagicTarget]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;unit.def=unit.tdef=unit.mdef=0;unit.effects=[];}
            for(const unit of [boostedMagicActor,plainMagicActor,expectedMagicActor]){unit.atk=unit.catk=unit.matk=1000000;unit.crit=0;}
            const priorMagicStackSeed=magicStackBattle.seed;magicStackBattle.seed=97531864;
            const boostedMagicHit=c.p2Hit(boostedMagicActor,boostedMagicTarget,'tactic',1);magicStackBattle.seed=97531864;
            const plainMagicHit=c.p2Hit(plainMagicActor,plainMagicTarget,'tactic',1);magicStackBattle.seed=97531864;
            const expectedMagicHit=c.p2Hit(expectedMagicActor,expectedMagicTarget,'tactic',1.2),physicalActor=structuredClone(boostedMagicActor),plainPhysicalActor=structuredClone(plainMagicActor),
              physicalTarget=structuredClone(magicTarget),plainPhysicalTarget=structuredClone(magicTarget);
            for(const unit of [physicalTarget,plainPhysicalTarget]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;unit.def=unit.tdef=unit.mdef=0;unit.effects=[];}
            magicStackBattle.seed=97531864;const boostedPhysicalHit=c.p2Hit(physicalActor,physicalTarget,'physical',1);magicStackBattle.seed=97531864;
            const plainPhysicalHit=c.p2Hit(plainPhysicalActor,plainPhysicalTarget,'physical',1);magicStackBattle.seed=priorMagicStackSeed;
            checks.mobileSourceKieuBinhNativeP2=magicStackCast?.skill==='Uy Chấn Tiêu Dao'&&firstMagicStack?.turns===3&&firstMagicStackCount===1&&
              secondApplied&&secondStackCount===2&&statusAfterSecond?.mobileSourceValues?.tacticDamageMultiplierPerStack===.1&&
              stackReplay?.stacks===2&&stackReplay?.mobileSource?.sourceEffectId==='160'&&
              capApplications&&capReached===10&&capRefresh&&capAfterRefresh===10&&
              boostedMagicHit?.amount>plainMagicHit?.amount&&boostedMagicHit?.amount===expectedMagicHit?.amount&&
              boostedPhysicalHit?.amount===plainPhysicalHit?.amount;
            checks.mobileSourceKieuBinhNativeDiagnostics={event:magicStackCast?.skill,status:statusAfterSecond,replay:stackReplay,
              cap:{applicationsSucceeded:capApplications,stacksAt10:capReached,refreshSucceeded:capRefresh,stacksAfterRefresh:capAfterRefresh},
              hits:{magicBoosted:boostedMagicHit,magicPlain:plainMagicHit,magicExpectedTwoStacks:expectedMagicHit,physicalBoosted:boostedPhysicalHit,physicalPlain:plainPhysicalHit}};
          }else{checks.mobileSourceKieuBinhNativeP2=false;checks.mobileSourceKieuBinhNativeDiagnostics={battle:!!magicStackBattle,caster:!!magicStackCaster,probe:magicStackProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const poisonTransmissionProbe=sourceStatusSamples['34'],poisonTransmissionBattle=launchStatusProbe(poisonTransmissionProbe,true),
            poisonTransmissionCaster=poisonTransmissionBattle?.e?.find(unit=>unit.slot===poisonTransmissionProbe?.slot);
          checks.mobileSourcePoisonTransmissionDescriptor=poisonTransmissionProbe?.app?.scope==='targets'&&
            poisonTransmissionProbe.app.turns===2&&poisonTransmissionProbe.app.chance===.8&&
            poisonTransmissionProbe.app.values.poisonDamageRatio===.035&&
            poisonTransmissionProbe.app.formulaClassification.includes('SIMULATED')&&
            poisonTransmissionProbe.app.unresolvedMechanics.includes('SOURCE_POISON_MAGNITUDE_SEMANTICS_UNPUBLISHED')&&
            poisonTransmissionProbe.app.unresolvedMechanics.includes('SOURCE_POISON_TRANSFER_TEAM_REFERENCE_UNPUBLISHED')&&
            poisonTransmissionProbe.app.unresolvedMechanics.includes('SOURCE_TRANSFERRED_POISON_DURATION_UNPUBLISHED');
          if(poisonTransmissionBattle&&poisonTransmissionCaster){
            for(const unit of [...poisonTransmissionBattle.p,...poisonTransmissionBattle.e]){
              unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;
            }
            const poisonApplication=poisonTransmissionCaster.nlCDescriptor.sourceApplications.find(app=>app.sourceId==='34');
            if(poisonApplication)poisonApplication.chance=1;
            poisonTransmissionCaster.morale=100;q.perform(poisonTransmissionCaster);
            const poisonSourceEvent=poisonTransmissionBattle.events.at(-1),poisonCarrier=poisonTransmissionBattle.p.find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='34')),
              poisonDidNotSpreadOnApplyingHit=poisonTransmissionBattle.p.every(unit=>!unit.effects.some(effect=>effect.mobileSource?.transmittedBySourceEffectId==='34'));
            let poisonIncomingEvent=null,poisonTransmissions=[];
            if(poisonCarrier){
              const poisonHit=c.p2Hit(poisonTransmissionCaster,poisonCarrier,'physical',.01);
              poisonIncomingEvent={actor:poisonTransmissionCaster.name,mode:'normal',hits:poisonHit?[poisonHit]:[],description:'QA native P2 hit'};
              poisonTransmissionBattle.events.push(poisonIncomingEvent);
              poisonTransmissions=c.mobileApplyPoisonTransmission(poisonTransmissionCaster,poisonIncomingEvent);
            }
            const poisonSpreadTargets=poisonTransmissionBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.transmittedBySourceEffectId==='34')),
              poisonLivingTargets=poisonTransmissionBattle.p.filter(unit=>unit.hp>0);
            checks.mobileSourcePoisonTransmissionInP2=poisonSourceEvent?.actor===poisonTransmissionCaster.name&&poisonCarrier?.effects.some(effect=>effect.mobileSource?.sourceEffectId==='34'&&effect.turns===2)&&
              poisonDidNotSpreadOnApplyingHit&&poisonIncomingEvent?.hits?.[0]?.amount>0&&poisonTransmissions.length===1&&
              poisonSpreadTargets.length===poisonLivingTargets.length&&poisonSpreadTargets.every(unit=>{
                const effect=unit.effects.find(row=>row.mobileSource?.transmittedBySourceEffectId==='34');
                return effect?.mobileSource?.sourceEffectId==='1'&&effect.turns===2&&effect.mobileSourceValues?.currentTroopLossRatio===.035&&
                  effect.mobileSource?.unresolvedMechanics?.includes('SOURCE_POISON_MAGNITUDE_SEMANTICS_UNPUBLISHED')&&
                  effect.mobileSource?.unresolvedMechanics?.includes('SOURCE_POISON_TRANSFER_TEAM_REFERENCE_UNPUBLISHED')&&
                  effect.mobileSource?.unresolvedMechanics?.includes('SOURCE_TRANSFERRED_POISON_DURATION_UNPUBLISHED');
              });
            checks.mobileSourcePoisonTransmissionDiagnostics={probe:{mapId:poisonTransmissionProbe.mapId,npcId:poisonTransmissionProbe.npcId,skill:poisonTransmissionProbe.skill,app:poisonTransmissionProbe.app},
              sourceEvent:poisonSourceEvent&&{skill:poisonSourceEvent.skill,mode:poisonSourceEvent.mode},carrier:poisonCarrier?.slot,poisonDidNotSpreadOnApplyingHit,
              incoming:poisonIncomingEvent&&{amount:poisonIncomingEvent.hits?.[0]?.amount,transmissions:poisonIncomingEvent.mobileSourcePoisonTransmissions},
              spread:poisonSpreadTargets.map(unit=>({slot:unit.slot,effect:unit.effects.find(row=>row.mobileSource?.transmittedBySourceEffectId==='34')}))};
          }else {checks.mobileSourcePoisonTransmissionInP2=false;checks.mobileSourcePoisonTransmissionDiagnostics={battle:!!poisonTransmissionBattle,caster:!!poisonTransmissionCaster,probe:poisonTransmissionProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const fearProbe=sourceStatusSamples['85'],fearBattle=launchStatusProbe(fearProbe,true),fearCaster=fearBattle?.e?.find(unit=>unit.slot===fearProbe?.slot);
          checks.mobileSourceFearDescriptor=fearProbe?.app?.scope==='enemies'&&fearProbe.app.turns===2&&fearProbe.app.chance===.18&&
            fearProbe.app.chanceClassification==='SOURCE_EXACT_EFFECT_CHANCE'&&fearProbe.app.clearOnDamage===true&&
            fearProbe.app.pvpChance===.045&&fearProbe.app.pvpChanceClassification==='SOURCE_EXACT_PVP_CHANCE_OVERRIDE'&&
            fearProbe.app.formulaClassification==='SOURCE_EXACT_RANDOM_ALLY_CONTROL_WITH_CLEAR_ON_DAMAGE';
          if(fearBattle&&fearCaster){
            for(const unit of [...fearBattle.p,...fearBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const fearApplication=fearCaster.nlCDescriptor.sourceApplications.find(app=>app.sourceId==='85');if(fearApplication)fearApplication.chance=1;
            fearCaster.morale=100;q.perform(fearCaster);
            const fearCastEvent=fearBattle.events.at(-1),fearCarrier=fearBattle.p.find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='85')),
              fearStatus=fearCarrier?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='85');
            if(fearCarrier)fearCarrier.morale=100;
            if(fearCarrier)q.perform(fearCarrier);
            const fearTurnEvent=fearBattle.events.at(-1),fearAllyHit=(fearTurnEvent?.hits||[]).find(hit=>hit.team==='p'&&hit.slot!==fearCarrier?.slot&&hit.amount>0),
              fearSurvivedSelfAction=!!fearCarrier?.effects.some(effect=>effect.mobileSource?.sourceEffectId==='85');
            const fearDamageHit=fearCarrier?c.p2Hit(fearCaster,fearCarrier,'physical',.01):null,
              fearCleared=!fearCarrier?.effects.some(effect=>effect.mobileSource?.sourceEffectId==='85');
            const fearSibling=fearBattle.p.find(unit=>unit!==fearCarrier&&unit.hp>0),siblingApplied=fearSibling&&c.applyMobileSourceStatus(fearSibling,{sourceId:'51',sourceName:'Mê Hoặc',
              sourceDescription:'Tấn công ngẫu nhiên vào chính đồng đội của mình.',detail:'',kind:'mobile-source-confusion',turns:2,values:{},formulaClassification:'SOURCE_EXACT_RANDOM_ALLY_ATTACK'}),
              siblingHit=fearSibling?c.p2Hit(fearCaster,fearSibling,'physical',.01):null,
              fear51SurvivesDamage=!!siblingApplied&&!!siblingHit?.amount&&fearSibling.effects.some(effect=>effect.mobileSource?.sourceEffectId==='51');
            checks.mobileSourceFearClearsOnDamageInP2=fearCastEvent?.actor===fearCaster.name&&fearCarrier&&fearStatus?.turns===2&&
              fearStatus.mobileSource?.clearOnDamage===true&&fearTurnEvent?.actor===fearCarrier.name&&fearTurnEvent.mode==='normal'&&
              !!fearAllyHit&&fearSurvivedSelfAction&&fearDamageHit?.amount>0&&fearDamageHit.mobileSourceFearCleared==='85'&&fearCleared&&fear51SurvivesDamage;
            checks.mobileSourceFearDiagnostics={sample:{mapId:fearProbe.mapId,npcId:fearProbe.npcId,skill:fearProbe.skill,app:fearProbe.app},
              cast:{skill:fearCastEvent?.skill,mode:fearCastEvent?.mode,carrier:fearCarrier?.name,status:fearStatus},
              ownAction:{mode:fearTurnEvent?.mode,skill:fearTurnEvent?.skill,hit:fearAllyHit,stillFeared:fearSurvivedSelfAction},
              damage:{amount:fearDamageHit?.amount,cleared:fearDamageHit?.mobileSourceFearCleared,stillPresent:fearCarrier?.effects.some(effect=>effect.mobileSource?.sourceEffectId==='85')},
              id51:{applied:!!siblingApplied,hit:siblingHit?.amount,stillPresent:fear51SurvivesDamage}};
          }else {checks.mobileSourceFearClearsOnDamageInP2=false;checks.mobileSourceFearDiagnostics={battle:!!fearBattle,caster:!!fearCaster,probe:fearProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const fireGodProbe=sourceStatusSamples['124'],fireGodBattle=launchStatusProbe(fireGodProbe,true),fireGodCaster=fireGodBattle?.e?.find(unit=>unit.slot===fireGodProbe?.slot);
          checks.mobileSourceFireGodDescriptor=fireGodProbe?.app?.scope==='self'&&fireGodProbe.app.turns===4&&
            fireGodProbe.app.values?.moraleOnBurningHit===25&&fireGodProbe.app.formulaClassification==='SOURCE_EXACT_EFFECT_DETAIL_WITH_BURNING_HIT_MORALE_TRIGGER'&&
            fireGodProbe.app.values?.damageToBurningMultiplier===1.2&&fireGodProbe.app.valueEvidence?.damageMultiplierClassification==='SIMULATED_20_PERCENT_EXTRA_DIRECT_DAMAGE';
          if(fireGodBattle&&fireGodCaster){
            for(const unit of [...fireGodBattle.p,...fireGodBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            fireGodCaster.morale=100;q.perform(fireGodCaster);
            const fireGodCast=fireGodBattle.events.at(-1),fireGodStatus=fireGodCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='124');
            for(const target of fireGodBattle.p.filter(unit=>unit.hp>0))c.applyMobileSourceStatus(target,{sourceId:'22',sourceName:'Thiêu Đốt',kind:'mobile-source-burn',turns:2,
              values:{currentTroopLossRatio:.05},formulaClassification:'QA_NATIVE_P2_FIRE_GOD_FIXTURE'});
            fireGodCaster.morale=0;q.perform(fireGodCaster);
            const fireGodHitEvent=fireGodBattle.events.at(-1),fireGodHit=(fireGodHitEvent?.hits||[]).find(hit=>hit.mobileSourceFireGodMorale),fireGodReceipt=fireGodHitEvent?.mobileSourceFireGodTriggers?.[0];
            checks.mobileSourceFireGodInNativeCombat=fireGodCast?.actor===fireGodCaster.name&&fireGodStatus?.turns===4&&fireGodHitEvent?.actor===fireGodCaster.name&&
              fireGodHit?.amount>0&&fireGodReceipt?.sourceAmount===25&&fireGodReceipt?.appliedDelta===25&&fireGodReceipt?.targetEffectIds?.includes('22')&&
              fireGodHit.mobileSourceFireGodDamage?.multiplier===1.2&&fireGodHit.mobileSourceFireGodDamage?.classification==='SIMULATED_20_PERCENT_EXTRA_DIRECT_DAMAGE'&&fireGodHitEvent.description.includes('SIMULATED');
            checks.mobileSourceFireGodDiagnostics={probe:{mapId:fireGodProbe.mapId,npcId:fireGodProbe.npcId,skill:fireGodProbe.skill,app:fireGodProbe.app},
              cast:{skill:fireGodCast?.skill,status:fireGodStatus},trigger:{skill:fireGodHitEvent?.skill,hit:fireGodHit,receipt:fireGodReceipt,description:fireGodHitEvent?.description}};
          }else {checks.mobileSourceFireGodInNativeCombat=false;checks.mobileSourceFireGodDiagnostics={battle:!!fireGodBattle,caster:!!fireGodCaster,probe:fireGodProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const critDamageProbe=sourceStatusSamples['127'],critDamageBattle=launchStatusProbe(critDamageProbe,true),critDamageCaster=critDamageBattle?.e?.find(unit=>unit.slot===critDamageProbe?.slot);
          checks.mobileSourceCritDamageDescriptor=critDamageProbe?.app?.scope==='self'&&critDamageProbe.app.turns===3&&
            critDamageProbe.app.values?.criticalDamageTargetMultiplier===2&&critDamageProbe.app.values?.sourceEffectDetailBonus===.5&&
            critDamageProbe.app.formulaClassification==='SOURCE_EXACT_CRITICAL_DAMAGE_TARGET_DERIVED_FROM_SIMULATED_P2_BASE';
          if(critDamageBattle&&critDamageCaster){
            for(const unit of [...critDamageBattle.p,...critDamageBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            critDamageCaster.morale=100;q.perform(critDamageCaster);
            const critCast=critDamageBattle.events.at(-1),critStatus=critDamageCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='127'),
              plainCritActor=structuredClone(critDamageCaster),buffedCritActor=structuredClone(critDamageCaster),critTarget=critDamageBattle.p.find(unit=>unit.hp>0);
            plainCritActor.effects=plainCritActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='127');plainCritActor.crit=buffedCritActor.crit=1;
            plainCritActor.atk=buffedCritActor.atk=1000000;
            const plainCritTarget=structuredClone(critTarget),buffedCritTarget=structuredClone(critTarget);plainCritTarget.hp=plainCritTarget.maxHp=100000000;buffedCritTarget.hp=buffedCritTarget.maxHp=100000000;
            const priorCritSeed=critDamageBattle.seed;critDamageBattle.seed=123456;
            const plainCritHit=c.p2Hit(plainCritActor,plainCritTarget,'physical',.01);critDamageBattle.seed=123456;
            const buffedCritHit=c.p2Hit(buffedCritActor,buffedCritTarget,'physical',.01);critDamageBattle.seed=priorCritSeed;
            const critRatio=plainCritHit?.amount?buffedCritHit?.amount/plainCritHit.amount:0;
            checks.mobileSourceCritDamageInNativeCombat=critCast?.actor===critDamageCaster.name&&critStatus?.turns===3&&
              plainCritHit?.crit===true&&buffedCritHit?.crit===true&&Math.abs(critRatio-2/1.42)<.03&&
              buffedCritHit.mobileSourceCriticalDamage?.sourceTargetMultiplier===2&&buffedCritHit.mobileSourceCriticalDamage?.simulatedP2BaseMultiplier===1.42&&
              buffedCritHit.mobileSourceCriticalDamage?.unresolvedMechanics?.includes('P2_BASE_CRITICAL_DAMAGE_MULTIPLIER_SIMULATED_AS_142_PERCENT');
            checks.mobileSourceCritDamageDiagnostics={probe:{mapId:critDamageProbe.mapId,npcId:critDamageProbe.npcId,skill:critDamageProbe.skill,app:critDamageProbe.app},
              cast:{skill:critCast?.skill,status:critStatus},hits:{plain:plainCritHit,buffed:buffedCritHit,ratio:critRatio,expected:2/1.42}};
          }else {checks.mobileSourceCritDamageInNativeCombat=false;checks.mobileSourceCritDamageDiagnostics={battle:!!critDamageBattle,caster:!!critDamageCaster,probe:critDamageProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const diKeProbe=sourceStatusSamples['121'],diKeBattle=launchStatusProbe(diKeProbe,true),diKeCaster=diKeBattle?.e?.find(unit=>unit.slot===diKeProbe?.slot);
          checks.mobileSourceDiKeDescriptor=diKeProbe?.app?.scope==='self'&&diKeProbe.app.turns===30&&diKeProbe.app.stack===true&&
            diKeProbe.app.stackLimit===99&&diKeProbe.app.values?.tacticMultiplierPerStack===.54&&diKeProbe.app.dispelPolicy==='undispellable'&&
            diKeProbe.app.triggerClassification==='SOURCE_EXACT_ONE_STACK_PER_SKILL_CAST'&&
            diKeProbe.app.formulaClassification==='SIMULATED_SOURCE_DETAIL_AS_TACTIC_ATTACK_PERCENT_PER_STACK'&&
            diKeProbe.app.unresolvedMechanics?.includes('SOURCE_DI_KE_DETAIL_UNIT_NOT_PUBLISHED');
          checks.mobileSourceDiKeMagnitudeVariants=[54,160,240].every(value=>sourceStatus121Magnitudes[String(value)]?.values?.tacticMultiplierPerStack===value/100&&
            sourceStatus121Magnitudes[String(value)]?.unresolvedMechanics?.includes('SOURCE_DI_KE_DETAIL_UNIT_NOT_PUBLISHED'));
          if(diKeBattle&&diKeCaster){
            for(const unit of [...diKeBattle.p,...diKeBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            diKeCaster.morale=100;q.perform(diKeCaster);const firstDiKeCast=diKeBattle.events.at(-1);
            diKeCaster.morale=100;q.perform(diKeCaster);const secondDiKeCast=diKeBattle.events.at(-1),diKeStatus=diKeCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='121');
            for(const unit of diKeBattle.e)if(unit!==diKeCaster){unit.hp=0;unit.alive=false;}
            diKeCaster.hp=1;diKeCaster.alive=true;
            for(const unit of diKeBattle.p)unit.effects=[];
            const diKeFinisher=diKeBattle.p.find(unit=>unit.hp>0);diKeFinisher.morale=0;diKeFinisher.atk=diKeFinisher.catk=diKeFinisher.matk=1000000000;
            diKeFinisher.crit=0;diKeCaster.dodge=0;q.perform(diKeFinisher);
            const diKeDeathEvent=diKeBattle.events.at(-1),diKeProc=diKeDeathEvent?.mobileSourceDeathProcs?.[0],diKeDeathHits=(diKeDeathEvent?.hits||[]).filter(hit=>hit.mobileSourceDeathStack),diKeLivingTargets=diKeBattle.p.filter(unit=>unit.hp>0);
            checks.mobileSourceDiKeNativeP2=firstDiKeCast?.skill==='Thần Mưu Kế'&&secondDiKeCast?.skill==='Thần Mưu Kế'&&diKeStatus?.stacks===2&&
              diKeDeathEvent?.actor===diKeFinisher.name&&diKeProc?.sourceEffectId==='121'&&diKeProc.stacks===2&&diKeProc.damage>0&&
              diKeDeathHits.length===diKeLivingTargets.length&&diKeDeathHits.every(hit=>hit.amount>0&&hit.kind==='tactic'&&hit.mobileSourceNoCounter&&hit.mobileSourceStackCount===2)&&
              diKeStatus.mobileSourceValues?.deathTriggered===true&&diKeDeathEvent.description.includes('SIMULATED')&&
              diKeProc.unresolvedMechanics.includes('SOURCE_DI_KE_DETAIL_UNIT_NOT_PUBLISHED');
            const chainHolder=diKeBattle.p.find(unit=>unit!==diKeFinisher&&unit.hp>0),chainWitness={...structuredClone(diKeCaster),
              id:'qa-di-ke-chain-witness',name:'QA Di Kế chain witness',slot:Math.max(...diKeBattle.e.map(unit=>unit.slot))+1,hp:1,maxHp:1000000000000,effects:[]};
            if(chainWitness)diKeBattle.e.push(chainWitness);
            let diKeCascade=[];if(chainHolder&&chainWitness){chainHolder.hp=1;chainHolder.alive=true;chainWitness.hp=1;chainWitness.alive=true;
              c.applyMobileSourceStatus(chainHolder,diKeProbe.app);c.applyMobileSourceStatus(chainHolder,diKeProbe.app);c.applyMobileSourceStatus(chainWitness,diKeProbe.app);
              chainHolder.hp=0;chainHolder.alive=false;
              const fakeCascadeHit=(attacker,target,kind,mult)=>{const amount=Math.max(1,Math.round(mult*100));target.hp=Math.max(0,target.hp-amount);if(target.hp===0)target.alive=false;return {team:target.team,slot:target.slot,amount,number:'-'+amount,kind};};
              const chainEvent={hits:[{team:chainHolder.team,slot:chainHolder.slot,amount:1,kind:'physical'}],description:'QA Di Kế cascade',state:null};
              const priorDiKeMode=diKeBattle.mode;diKeBattle.mode='cltq';diKeCascade=c.mobileAppendSourceDeathHits(chainEvent,fakeCascadeHit);diKeBattle.mode=priorDiKeMode;
              checks.mobileSourceDiKeCascadeOnce=diKeCascade.length===2&&new Set(diKeCascade.map(row=>row.team+':'+row.slot)).size===2&&
                chainHolder.effects.find(effect=>effect.mobileSource?.sourceEffectId==='121')?.mobileSourceValues?.deathTriggered===true&&
                chainWitness.effects.find(effect=>effect.mobileSource?.sourceEffectId==='121')?.mobileSourceValues?.deathTriggered===true&&
                chainEvent.hits.filter(hit=>hit.mobileSourceDeathStack).length===diKeCascade.reduce((sum,row)=>sum+row.targetSlots.length,0)&&
                c.mobileAppendSourceDeathHits(chainEvent,fakeCascadeHit).length===0&&chainEvent.mobileSourceDeathProcs.length===2;
            }else checks.mobileSourceDiKeCascadeOnce=false;
            checks.mobileSourceDiKeDiagnostics={probe:{mapId:diKeProbe.mapId,npcId:diKeProbe.npcId,skill:diKeProbe.skill,effect:diKeProbe.effect,app:diKeProbe.app},
              casts:[firstDiKeCast?.skill,secondDiKeCast?.skill],magnitudes:Object.keys(sourceStatus121Magnitudes),status:diKeStatus,death:{actor:diKeDeathEvent?.actor,proc:diKeProc,hits:diKeDeathHits,description:diKeDeathEvent?.description},cascade:diKeCascade};
          }else {checks.mobileSourceDiKeNativeP2=false;checks.mobileSourceDiKeDiagnostics={battle:!!diKeBattle,caster:!!diKeCaster,probe:diKeProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const nghiaTuyetProbe=sourceStatusSamples['99'],nghiaTuyetBattle=launchStatusProbe(nghiaTuyetProbe,true),nghiaTuyetCaster=nghiaTuyetBattle?.e?.find(unit=>unit.slot===nghiaTuyetProbe?.slot),nghiaTuyetApp=nghiaTuyetProbe?.app;
          checks.mobileSourceNghiaTuyetDescriptor=nghiaTuyetApp?.scope==='self'&&nghiaTuyetApp.turns===31&&nghiaTuyetApp.pvpTurns===3&&
            nghiaTuyetApp.values?.physicalAttackBonusPerCounter===.015&&nghiaTuyetApp.values?.counterAttackMultiplier===.6&&nghiaTuyetApp.values?.moraleOnDamage===15&&
            nghiaTuyetApp.dispelPolicy==='unremovable'&&nghiaTuyetApp.formulaClassification==='SOURCE_DAMAGE_TRIGGER_WITH_SIMULATED_MORALE_COUNTER_AND_ATTACK_SCALING'&&
            nghiaTuyetApp.unresolvedMechanics?.includes('SOURCE_NGHIA_TUYET_MORALE_AMOUNT_UNPUBLISHED');
          if(nghiaTuyetBattle&&nghiaTuyetCaster&&nghiaTuyetApp){
            for(const unit of [...nghiaTuyetBattle.p,...nghiaTuyetBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            nghiaTuyetCaster.morale=500;q.perform(nghiaTuyetCaster);
            const nghiaCast=nghiaTuyetBattle.events.at(-1),nghiaStatus=nghiaTuyetCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='99'),nghiaInitialStacks=Number(nghiaStatus?.stacks)||0,
              nghiaDispelProbe={...structuredClone(nghiaTuyetCaster),effects:[structuredClone(nghiaStatus)]},nghiaDispelRemoved=c.mobileBookDispel(nghiaDispelProbe,1),nghiaNoDispel=nghiaDispelRemoved===0&&nghiaDispelProbe.effects.length===1;
            const nghiaPvpCarrier={...structuredClone(nghiaTuyetCaster),id:'qa-nghia-tuyet-pvp',effects:[]},priorNghiaMode=nghiaTuyetBattle.mode;
            nghiaTuyetBattle.mode='cltq';const nghiaPvpApplied=c.applyMobileSourceStatus(nghiaPvpCarrier,nghiaTuyetApp);nghiaTuyetBattle.mode=priorNghiaMode;
            const nghiaPvpStatus=nghiaPvpCarrier.effects.find(effect=>effect.mobileSource?.sourceEffectId==='99');
            for(const unit of nghiaTuyetBattle.e)if(unit!==nghiaTuyetCaster){unit.hp=0;unit.alive=false;}
            const nghiaAttacker=nghiaTuyetBattle.p.find(unit=>unit.hp>0);if(nghiaAttacker)nghiaAttacker.morale=0;nghiaTuyetCaster.morale=0;
            const nghiaBeforeMorale=nghiaTuyetCaster.morale,nghiaDirectHitCount=nghiaTuyetBattle.events.length;
            if(nghiaAttacker)q.perform(nghiaAttacker);
            const nghiaHitEvent=nghiaTuyetBattle.events.at(-1),nghiaTriggers=nghiaHitEvent?.mobileSourceNghiaTuyetTriggers||[],nghiaCounterHits=(nghiaHitEvent?.hits||[]).filter(hit=>hit.mobileSourceNghiaTuyet),
              nghiaDirectHits=(nghiaHitEvent?.hits||[]).filter(hit=>hit.team==='e'&&hit.slot===nghiaTuyetCaster.slot&&!hit.mobileCounter),
              nghiaReplayStatus=nghiaHitEvent?.state?.e?.find(unit=>unit.slot===nghiaTuyetCaster.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='99');
            const nghiaBoostActor=structuredClone(nghiaTuyetCaster),plainNghiaActor=structuredClone(nghiaTuyetCaster),nghiaTarget=nghiaTuyetBattle.p.find(unit=>unit.hp>0),boostTarget=structuredClone(nghiaTarget),plainTarget=structuredClone(nghiaTarget);
            plainNghiaActor.effects=plainNghiaActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='99');
            for(const unit of [boostTarget,plainTarget]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;unit.effects=[];unit.crit=0;}
            nghiaBoostActor.crit=plainNghiaActor.crit=0;const priorNghiaSeed=nghiaTuyetBattle.seed;nghiaTuyetBattle.seed=24681357;
            const nghiaBoostHit=c.p2Hit(nghiaBoostActor,boostTarget,'physical',1);nghiaTuyetBattle.seed=24681357;const nghiaPlainHit=c.p2Hit(plainNghiaActor,plainTarget,'physical',1);nghiaTuyetBattle.seed=priorNghiaSeed;
            checks.mobileSourceNghiaTuyetNativeP2=nghiaCast?.actor===nghiaTuyetCaster.name&&nghiaStatus?.turns===31&&nghiaInitialStacks===0&&
              nghiaPvpApplied&&nghiaPvpStatus?.turns===3&&nghiaDirectHits.length>0&&nghiaTriggers.length===nghiaDirectHits.length&&nghiaCounterHits.length===nghiaDirectHits.length&&
              nghiaNoDispel&&nghiaTriggers.every(row=>row.sourceEffectId==='99'&&row.trigger==='ON_EACH_DIRECT_HIT'&&row.moraleApplied===15&&row.stacks>0)&&
              nghiaTriggers.reduce((sum,row)=>sum+row.moraleApplied,0)===15*nghiaDirectHits.length&&nghiaStatus.stacks===nghiaInitialStacks+nghiaDirectHits.length&&
              nghiaHitEvent.description.includes('Nghĩa Tuyệt (SIMULATED')&&nghiaReplayStatus?.stacks===nghiaStatus.stacks&&
              nghiaBoostHit?.mobileSourceNghiaTuyetAttack?.multiplier===1+nghiaStatus.stacks*.015&&nghiaBoostHit?.amount>nghiaPlainHit?.amount&&
              nghiaHitEvent?.actor===nghiaAttacker?.name&&nghiaTuyetBattle.events.length===nghiaDirectHitCount+1;
            checks.mobileSourceNghiaTuyetDiagnostics={descriptor:checks.mobileSourceNghiaTuyetDescriptor,cast:{actor:nghiaCast?.actor,skill:nghiaCast?.skill,turns:nghiaStatus?.turns,
                initialStacks:nghiaInitialStacks,noDispelRemoved:nghiaDispelRemoved,noDispelRemaining:nghiaDispelProbe.effects.length},
              pvp:{applied:nghiaPvpApplied,turns:nghiaPvpStatus?.turns},hit:{actor:nghiaHitEvent?.actor,directHits:nghiaDirectHits.length,counters:nghiaCounterHits.length,
                triggers:nghiaTriggers.length,moraleRequested:nghiaTriggers.reduce((sum,row)=>sum+row.moraleRequested,0),moraleApplied:nghiaTriggers.reduce((sum,row)=>sum+row.moraleApplied,0),
                initialStacks:nghiaInitialStacks,finalStacks:nghiaStatus?.stacks,replayStacks:nghiaReplayStatus?.stacks,boostedAmount:nghiaBoostHit?.amount,plainAmount:nghiaPlainHit?.amount,
                boostedMultiplier:nghiaBoostHit?.mobileSourceNghiaTuyetAttack?.multiplier,description:nghiaHitEvent?.description}};
          }else {checks.mobileSourceNghiaTuyetNativeP2=false;checks.mobileSourceNghiaTuyetDiagnostics={battle:!!nghiaTuyetBattle,caster:!!nghiaTuyetCaster,probe:nghiaTuyetProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const maAmProbe=sourceStatusSamples['122'],maAmBattle=launchStatusProbe(maAmProbe,true),maAmCaster=maAmBattle?.e?.find(unit=>unit.slot===maAmProbe?.slot),maAmApp=maAmProbe?.app;
          checks.mobileSourceMaAmDescriptor=maAmApp?.scope==='enemies'&&maAmApp.turns===3&&maAmApp.sourceMagnitude===3&&maAmApp.stack===true&&
            maAmApp.stackLimit===30&&maAmApp.values?.maximumTroopReductionPerStack===.03&&maAmApp.values?.simulatedMaximumTroopReductionCap===.9&&
            maAmApp.dispelPolicy==='unremovable'&&maAmApp.formulaClassification==='SIMULATED_SOURCE_DETAIL_AS_MAX_TROOP_REDUCTION_PERCENT_PER_LAYER'&&
            maAmApp.unresolvedMechanics?.includes('SOURCE_MAX_TROOP_REDUCTION_DETAIL_UNIT_UNPUBLISHED');
          if(maAmBattle&&maAmCaster&&maAmApp){
            for(const unit of [...maAmBattle.p,...maAmBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const maAmBaseCaps=new Map(maAmBattle.p.map(unit=>[unit.slot,unit.maxHp]));
            maAmCaster.morale=100;q.perform(maAmCaster);
            const maAmFirstEvent=maAmBattle.events.at(-1),maAmFirstTargets=maAmBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='122')),
              maAmFirstRows=maAmFirstEvent?.mobileSourceMaxTroopReductions||[],maAmFirstTarget=maAmFirstTargets[0],maAmFirstStatus=maAmFirstTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='122'),
              maAmFirstExpected=maAmFirstTarget?Math.floor(maAmBaseCaps.get(maAmFirstTarget.slot)*.97):0,
              maAmReplayFirst=maAmFirstEvent?.state?.p?.find(unit=>unit.slot===maAmFirstTarget?.slot),maAmFirstMax=maAmFirstTarget?.maxHp,maAmFirstHp=maAmFirstTarget?.hp,
              maAmFirstStacks=maAmFirstStatus?.stacks,maAmFirstTurns=maAmFirstStatus?.turns;
            const maAmDispelProbe=maAmFirstTarget&&maAmFirstStatus?{...structuredClone(maAmFirstTarget),effects:[structuredClone(maAmFirstStatus)]}:null,
              maAmDispelRemoved=maAmDispelProbe?c.mobileBookDispel(maAmDispelProbe,1):-1;
            if(maAmFirstTarget&&maAmFirstStatus){maAmFirstTarget.hp=maAmFirstTarget.maxHp;maAmCaster.morale=100;q.perform(maAmCaster);}
            const maAmSecondEvent=maAmBattle.events.at(-1),maAmSecondStatus=maAmFirstTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='122'),
              maAmSecondExpected=maAmFirstTarget?Math.floor(maAmBaseCaps.get(maAmFirstTarget.slot)*.94):0,
              maAmSecondReplay=maAmSecondEvent?.state?.p?.find(unit=>unit.slot===maAmFirstTarget?.slot),maAmSecondMax=maAmFirstTarget?.maxHp;
            if(maAmFirstTarget&&maAmSecondStatus)maAmFirstStatus.turns=0;
            const maAmExpired=maAmFirstTarget&&maAmFirstStatus?c.mobileRefreshSourceMaxTroops(maAmFirstTarget):null;
            checks.mobileSourceMaAmNativeP2=maAmFirstEvent?.skill===maAmProbe.skill.name&&maAmFirstTargets.length===maAmBattle.p.length&&
              maAmFirstTurns===3&&maAmFirstStacks===1&&maAmFirstMax===maAmFirstExpected&&maAmFirstHp===maAmFirstExpected&&
              maAmFirstRows.length===maAmBattle.p.length&&maAmFirstRows.every(row=>row.maximumLoss===30000000000&&row.stacks===1)&&
              maAmReplayFirst?.maxHp===maAmFirstExpected&&maAmDispelRemoved===0&&maAmDispelProbe?.effects.length===1&&
              maAmSecondEvent?.skill===maAmProbe.skill.name&&maAmSecondStatus?.stacks===2&&maAmSecondMax===maAmSecondExpected&&maAmSecondReplay?.maxHp===maAmSecondExpected&&
              maAmExpired?.maxHp===maAmBaseCaps.get(maAmFirstTarget.slot)&&maAmFirstTarget?.maxHp===maAmBaseCaps.get(maAmFirstTarget.slot)&&maAmFirstTarget?.hp<=maAmFirstTarget?.maxHp;
            checks.mobileSourceMaAmDiagnostics={probe:maAmProbe,first:{skill:maAmFirstEvent?.skill,targets:maAmFirstTargets.length,expectedTargets:maAmBattle.p.length,
                rows:maAmFirstRows,status:{turns:maAmFirstTurns,stacks:maAmFirstStacks},maxHp:maAmFirstMax,hp:maAmFirstHp,expectedMaxHp:maAmFirstExpected,replay:maAmReplayFirst?.maxHp},
              second:{skill:maAmSecondEvent?.skill,stacks:maAmSecondStatus?.stacks,maxHp:maAmSecondMax,expectedMaxHp:maAmSecondExpected,replay:maAmSecondReplay?.maxHp},
              dispel:{removed:maAmDispelRemoved,remaining:maAmDispelProbe?.effects.length},expiry:maAmExpired};
          }else {checks.mobileSourceMaAmNativeP2=false;checks.mobileSourceMaAmDiagnostics={battle:!!maAmBattle,caster:!!maAmCaster,probe:maAmProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const tanVoProbe=sourceStatusSamples['92'],tanVoBattle=launchStatusProbe(tanVoProbe,true),tanVoCaster=tanVoBattle?.e?.find(unit=>unit.slot===tanVoProbe?.slot),tanVoApp=tanVoProbe?.app;
          checks.mobileSourceTanVoDescriptor=tanVoApp?.scope==='targets'&&tanVoApp.turns===1&&tanVoApp.chance===.15&&
            tanVoApp.chanceClassification==='SOURCE_EXACT_EFFECT_APPLICATION_CHANCE'&&tanVoApp.values?.controlChanceBonusAtZeroTroops===.2&&
            tanVoApp.formulaClassification==='SOURCE_LOW_TROOP_CONFUSION_VULNERABILITY_WITH_SIMULATED_LINEAR_CHANCE_RAMP'&&
            tanVoApp.unresolvedMechanics?.includes('SOURCE_TAN_VO_CONTROL_CHANCE_BONUS_BY_TROOPS_UNPUBLISHED');
          if(tanVoBattle&&tanVoCaster&&tanVoApp){
            for(const unit of [...tanVoBattle.p,...tanVoBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const application=tanVoCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='92');if(application)application.chance=1;
            tanVoCaster.morale=100;q.perform(tanVoCaster);
            const tanVoEvent=tanVoBattle.events.at(-1),tanVoTargets=tanVoBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='92')),
              tanVoTarget=tanVoTargets[0],tanVoStatus=tanVoTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='92'),
              tanVoReplay=tanVoEvent?.state?.p?.find(unit=>unit.slot===tanVoTarget?.slot),tanVoDispelProbe=tanVoTarget&&tanVoStatus?{...structuredClone(tanVoTarget),effects:[structuredClone(tanVoStatus)]}:null,
              tanVoDispel=tanVoDispelProbe?c.mobileBookCleanse(tanVoDispelProbe,1):-1;
            const controlApp={sourceId:'2',sourceName:'Hỗn Loạn',kind:'mobile-source-control',mechanic:'one-action-control',scope:'targets',turns:1,chance:.25,values:{skipActionChance:1}},
              controlDescriptor={sourceApplications:[controlApp],sourceNoHealing:false};
            if(tanVoTarget){tanVoTarget.hp=tanVoTarget.maxHp;const fullEvent={actor:tanVoCaster.name,mode:'skill',hits:[{team:'p',slot:tanVoTarget.slot,amount:1}],description:'QA Hỗn Loạn'},
                fullApplied=c.applyMobileSourceApplications(tanVoCaster,fullEvent,controlDescriptor),fullCheck=fullEvent.mobileSourceEffectChecks?.[0];
              tanVoTarget.hp=tanVoTarget.maxHp*.25;const lowEvent={actor:tanVoCaster.name,mode:'skill',hits:[{team:'p',slot:tanVoTarget.slot,amount:1}],description:'QA Hỗn Loạn'},
                lowApplied=c.applyMobileSourceApplications(tanVoCaster,lowEvent,controlDescriptor),lowCheck=lowEvent.mobileSourceEffectChecks?.[0];
              checks.mobileSourceTanVoControlChance=!!fullCheck&&!!lowCheck&&fullCheck?.baseChance===.25&&fullCheck?.chance===.25&&
                fullCheck?.controlChanceBonus===0&&fullCheck?.currentTroopRatio===1&&lowCheck?.baseChance===.25&&
                Math.abs(lowCheck?.chance-.4)<1e-9&&Math.abs(lowCheck?.controlChanceBonus-.15)<1e-9&&lowCheck?.currentTroopRatio===.25&&
                lowCheck?.classification==='SIMULATED_TAN_VO_CONTROL_CHANCE_FROM_CURRENT_HP_PROXY';
            }else checks.mobileSourceTanVoControlChance=false;
            checks.mobileSourceTanVoNativeP2=tanVoEvent?.skill===tanVoProbe.skill.name&&tanVoTargets.length===tanVoBattle.p.length&&
              tanVoStatus?.turns===1&&tanVoStatus?.mobileSource?.dispelPolicy==='removable'&&tanVoReplay?.effects?.some(effect=>effect.mobileSource?.sourceEffectId==='92')&&
              tanVoDispel===1&&tanVoDispelProbe?.effects.length===0&&tanVoEvent.description.includes('Tan Vỡ');
            checks.mobileSourceTanVoDiagnostics={probe:tanVoProbe,cast:{skill:tanVoEvent?.skill,targets:tanVoTargets.length,expectedTargets:tanVoBattle.p.length,
                status:tanVoStatus,replay:tanVoReplay?.effects?.filter(effect=>effect.mobileSource?.sourceEffectId==='92'),description:tanVoEvent?.description},
              dispel:{removed:tanVoDispel,remaining:tanVoDispelProbe?.effects.length}};
          }else {checks.mobileSourceTanVoNativeP2=false;checks.mobileSourceTanVoControlChance=false;checks.mobileSourceTanVoDiagnostics={battle:!!tanVoBattle,caster:!!tanVoCaster,probe:tanVoProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const fearPvpBattle=launchStatusProbe(fearProbe,true),fearPvpCaster=fearPvpBattle?.e?.find(unit=>unit.slot===fearProbe?.slot);
          if(fearPvpBattle&&fearPvpCaster){
            // Isolate the PvP chance override. A lethal hit on this NPC fixture
            // would enter the siege settlement path without a march or target.
            for(const u of [...fearPvpBattle.p,...fearPvpBattle.e])u.hp=u.maxHp=1e12;
            const previousMode=fearPvpBattle.mode;
            try{fearPvpBattle.mode='cltq';fearPvpCaster.morale=100;q.perform(fearPvpCaster);}
            finally{fearPvpBattle.mode=previousMode;}
            const fearPvpEvent=fearPvpBattle.events.at(-1),fearPvpChecks=(fearPvpEvent?.mobileSourceEffectChecks||[]).filter(row=>row.sourceEffectId==='85');
            checks.mobileSourceFearPvpChance=fearPvpEvent?.actor===fearPvpCaster.name&&fearPvpChecks.length>0&&
              fearPvpChecks.every(row=>row.mode==='cltq'&&row.chance===.045&&row.pvpChanceClassification==='SOURCE_EXACT_PVP_CHANCE_OVERRIDE');
            checks.mobileSourceFearPvpDiagnostics={skill:fearPvpCaster.skill,event:{actor:fearPvpEvent?.actor,mode:fearPvpEvent?.mode},checks:fearPvpChecks};
          }else {checks.mobileSourceFearPvpChance=false;checks.mobileSourceFearPvpDiagnostics={battle:!!fearPvpBattle,caster:!!fearPvpCaster,probe:fearProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          function launchNativeSkillFixture(probe){
            if(!probe)return null;const g=JSON.parse(JSON.stringify(beforeStatusProbe)),first=c.map('wiki-map-1')?.npcs?.[0],fixtureHero=g.roster?.[0];
            if(!fixtureHero||!g.hero?.[fixtureHero])return null;
            g.cleared=[1];g.slots=[fixtureHero,...Array(8).fill(null)];g.hero[fixtureHero]={...g.hero[fixtureHero],troops:3000};
            g.nlContentC={...(g.nlContentC||{}),mobileCommanderLevel:440};g.nlClassicA={...(g.nlClassicA||{}),orders:60};q.setGame(g);
            if(first){const fixtureState=q.getGame();fixtureState.nlContentC.cleared={...(fixtureState.nlContentC.cleared||{})};delete fixtureState.nlContentC.cleared[first.id];q.setGame(fixtureState);}
            if(!first||!c.startNpc(first.id))return null;const b=q.debugBattle(),actor=b?.e?.[0];
            if(!actor)return null;actor.nlCDescriptor=c.describeSkill(probe.skill,probe.role||'strategist',false,probe.effects);
            actor.nlMobileSource={sourceSkillName:probe.skill.name};actor.skill=probe.skill.name;return b;
          }
          // Real source descriptions, actual Native P2 cast, per-phase receipts.
          const r5SourceCases=[
            ['【 [NPC] Kỳ 】 Giang Đông Chỉ Đề','BUFF_AND_MARK_THEN_TWO_SCALED_HITS'],
            ['Bạch Hồng Quán Nhật','DAMAGE_THEN_LOWEST_ALLY_HEAL'],
            ['【 [NPC] Kỳ 】 Cứ Công Ngạo Thượng','DEFENSE_DOWN_THEN_ORDERED_DAMAGE_THEN_TEAM_HEAL'],
            ['Phi Kinh Trảm Cúc','DAMAGE_THEN_TWO_ALLY_SELECTORS'],
            ['Phiến Nhập','DAMAGE_THEN_SELF_HEAL']
          ],r5Results=[];
          for(const [name,phase] of r5SourceCases){
            const probe=c.skillProbe(name),live=launchNativeSkillFixture(probe),caster=live?.e?.[0],d=caster?.nlCDescriptor;
            let low=null,high=null;
            if(caster){
              live.seed=123456789;
              for(const [i,u] of live.e.entries()){u.maxHp=1000000000;u.hp=100000000+i*100000;u.alive=true;u.morale=i*5;}
              for(const u of live.p){u.maxHp=1000000000;u.hp=u.maxHp;u.alive=true;u.morale=80;}
              caster.matk=200;caster.catk=400;caster.atk=200;caster.crit=0;
              caster.nlSourceMoraleCap=Math.max(130,d?.sourceMoraleCost||100);caster.morale=d?.sourceMoraleCost||100;
              low=live.e.slice().sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0]?.slot;
              high=live.e.slice().sort((a,b)=>b.morale-a.morale||a.slot-b.slot)[0]?.slot;
              q.perform(caster);
            }
            const event=live?.events?.at(-1),hits=event?.hits||[],opponent=hits.filter(h=>h.team==='p'&&!h.heal&&!h.mobileSourceReflected),pre=event?.mobileSourcePreDamageApplications||[],heal=event?.mobileSourcePostDamageHeal;
            let specific=false;
            if(phase==='BUFF_AND_MARK_THEN_TWO_SCALED_HITS')specific=pre.some(x=>x.sourceId==='94'&&x.team==='e')&&pre.some(x=>x.sourceId==='105'&&x.team==='p')&&opponent.some(h=>h.mobileSourceHits?.length===2);
            if(phase==='DAMAGE_THEN_LOWEST_ALLY_HEAL')specific=heal?.kind==='tactic'&&heal?.receipts?.length>=2&&heal.receipts.length<=3&&caster.effects.some(e=>String(e.mobileSource?.sourceEffectId)==='4');
            if(phase==='DEFENSE_DOWN_THEN_ORDERED_DAMAGE_THEN_TEAM_HEAL')specific=pre.filter(x=>x.sourceId==='20'&&x.team==='p').length===live?.p?.length&&opponent.some(h=>h.mobileSourceHits?.length===3)&&heal?.receipts?.length===live?.e?.length;
            if(phase==='DAMAGE_THEN_TWO_ALLY_SELECTORS')specific=[...new Set([low,high])].every(slot=>live?.e?.find(u=>u.slot===slot)?.effects?.some(e=>String(e.mobileSource?.sourceEffectId)==='36'));
            if(phase==='DAMAGE_THEN_SELF_HEAL')specific=heal?.targetMode==='SELF'&&heal?.receipts?.length===1&&heal.receipts[0].targetId===caster.id;
            r5Results.push({name,phase,actual:d?.sourceOrderedPhaseAdapter,mode:event?.mode,pre,heal,hits:opponent,ok:!!caster&&d?.sourceOrderedPhaseAdapter===phase&&event?.mode==='skill'&&opponent.length>0&&specific});
            if(q.debugBattle())q.closeBattle('city');q.setGame(beforeStatusProbe);
          }
          checks.r5SourcePhasesNative=r5Results.length===5&&r5Results.every(r=>r.ok);
          checks.r5SourcePhasesDiagnostics=r5Results;
          const r4HealProbes=['Thần Tứ','Thần Ân'].map(name=>c.skillProbe(name));
          const r4HealEvidence=[];
          for(const [idx,probe] of r4HealProbes.entries()){
            const d=probe&&c.describeSkill(probe.skill,'strategist',false,probe.effects);
            const app=d?.sourceApplications?.find(x=>x.sourceId==='74');
            const expected=idx===0?1.10:1.02;
            const live=launchNativeSkillFixture(probe),caster=live?.e?.[0];
            if(caster){for(const u of live.e){u.maxHp=1000000000;u.hp=100000000;u.alive=true;}caster.matk=10000;caster.crit=0;caster.morale=100;q.perform(caster);}
            const event=live?.events?.at(-1),heals=(event?.hits||[]).filter(h=>h.heal&&h.team==='e');
            const statuses=(live?.e||[]).map(u=>u.effects?.find(e=>String(e.mobileSource?.sourceEffectId)==='74'));
            r4HealEvidence.push({name:probe?.skill?.name,app,heals:heals.length,recipients:live?.e?.length,ok:!!caster&&event?.mode==='skill'&&
              d?.sourceHealWaves?.length===3&&app?.scope==='allies'&&app?.turns===3&&Math.abs(app?.values?.incomingHealingMultiplier-expected)<1e-9&&
              app?.formulaClassification==='SIMULATED_SOURCE_74_DETAIL_AS_HEAL_RECEIVED_PERCENT'&&heals.length===3*live.e.length&&
              statuses.every(e=>e&&Math.abs(e.mobileSourceValues?.incomingHealingMultiplier-expected)<1e-9)});
            if(q.debugBattle())q.closeBattle('city');q.setGame(beforeStatusProbe);
          }
          checks.r4Source74Native=r4HealEvidence.length===2&&r4HealEvidence.every(x=>x.ok);
          const r4AttackProbe=c.skillProbe('Công Chính'),r4AttackDescriptor=r4AttackProbe&&c.describeSkill(r4AttackProbe.skill,'strategist',false,r4AttackProbe.effects);
          const r4AttackApp=r4AttackDescriptor?.sourceApplications?.find(x=>x.sourceId==='12');
          checks.r4Source12Descriptor=r4AttackApp?.scope==='allies'&&r4AttackApp?.turns===2&&r4AttackApp?.values?.outgoingDamageMultiplier===1.5;
          checks.r4Source74Diagnostics=r4HealEvidence;
          checks.r4Source12Diagnostics=r4AttackApp;
          const randomHealBattle=launchNativeSkillFixture(randomHealProbe),randomHealCaster=randomHealBattle?.e?.[0];
          if(randomHealBattle&&randomHealCaster){for(const unit of randomHealBattle.e){unit.maxHp=1000000000;unit.hp=500000000;unit.alive=true;unit.mdef=0;c.applyMobileSourceStatus(unit,huyetCucApp);}
            randomHealCaster.matk=1000000000;randomHealCaster.crit=0;randomHealCaster.morale=100;q.perform(randomHealCaster);}
          const randomHealEvent=randomHealBattle?.events?.at(-1),randomHealHits=(randomHealEvent?.hits||[]).filter(hit=>hit.heal&&hit.team===randomHealCaster?.team);
          checks.mobileSourceRandomHealNative=!!randomHealBattle&&!!randomHealCaster&&randomHealEvent?.actor===randomHealCaster.name&&
            randomHealHits.length===1&&randomHealBattle.e.some(unit=>unit.slot===randomHealHits[0]?.slot)&&randomHealHits[0]?.amount>0;
          const huyetCucHealHits=(randomHealEvent?.hits||[]).filter(hit=>hit.mobileSourceHuyetCuc===true),huyetCucHealTarget=randomHealBattle?.e?.find(unit=>unit.slot===huyetCucHealHits[0]?.slot),
            huyetCucHealSnapshot=randomHealEvent?.state?.e?.find(unit=>unit.slot===huyetCucHealHits[0]?.slot);
          checks.mobileSourceHuyetCucNativeHeal=!!randomHealBattle&&!!randomHealCaster&&randomHealHits.length===1&&huyetCucHealHits.length===1&&
            huyetCucHealHits[0]?.team===randomHealCaster.team&&huyetCucHealHits[0]?.kind==='magic'&&huyetCucHealHits[0]?.amount>0&&
            huyetCucHealHits[0]?.mobileSourceEffectId==='105'&&huyetCucHealHits[0]?.mobileSourceHuyetCucMultiplier===.24&&
            huyetCucHealHits[0]?.mobileSourceNoCounter===true&&huyetCucHealHits[0]?.mobileSourceFormulaClassification==='SIMULATED_SOURCE_DETAIL_AS_PERCENT_OF_HEALER_MAGIC_ATTACK'&&
            huyetCucHealTarget?.effects?.some(effect=>effect.mobileSource?.sourceEffectId==='105'&&effect.turns===2)&&
            huyetCucHealSnapshot?.effects?.some(effect=>effect.mobileSource?.sourceEffectId==='105'&&effect.turns===2)&&
            randomHealEvent?.mobileSourceHuyetCucReactions?.length===1&&randomHealEvent?.description?.includes('SIMULATED: chi tiết 24');
          checks.mobileSourceHuyetCucNativeHealDiagnostics={skill:randomHealEvent?.skill,heals:randomHealHits,reactions:huyetCucHealHits,
            summary:randomHealEvent?.mobileSourceHuyetCucReactions,target:huyetCucHealTarget&&{name:huyetCucHealTarget.name,hp:huyetCucHealTarget.hp,
              status:huyetCucHealTarget.effects.find(effect=>effect.mobileSource?.sourceEffectId==='105')},snapshot:huyetCucHealSnapshot};
          checks.mobileSourceRandomHealDiagnostics={probe:randomHealProbe?.skill,descriptor:randomHealDescriptor,battle:!!randomHealBattle,caster:randomHealCaster?.name,
            event:randomHealEvent&&{mode:randomHealEvent.mode,skill:randomHealEvent.skill,description:randomHealEvent.description,hits:randomHealEvent.hits}};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const orderedHealBattle=launchNativeSkillFixture(orderedHealProbe),orderedHealCaster=orderedHealBattle?.e?.[0];
          const orderedHealSlots=(orderedHealBattle?.e||[]).filter(unit=>unit.hp>0).map(unit=>unit.slot);
          if(orderedHealBattle&&orderedHealCaster){for(const unit of orderedHealBattle.e){unit.maxHp=1000000;unit.hp=500000;}orderedHealCaster.morale=100;q.perform(orderedHealCaster);}
          const orderedHealEvent=orderedHealBattle?.events?.at(-1),orderedHealHits=(orderedHealEvent?.hits||[]).filter(hit=>hit.heal&&hit.team===orderedHealCaster?.team),orderedHealCounts=Object.fromEntries(orderedHealSlots.map(slot=>[slot,orderedHealHits.filter(hit=>hit.slot===slot).length]));
          checks.mobileSourceOrderedHealWavesNative=!!orderedHealBattle&&!!orderedHealCaster&&orderedHealEvent?.actor===orderedHealCaster.name&&
            orderedHealSlots.length>0&&orderedHealHits.length===orderedHealSlots.length*2&&Object.values(orderedHealCounts).every(count=>count===2)&&orderedHealHits.every(hit=>hit.amount>0);
          checks.mobileSourceOrderedHealWavesDiagnostics={probe:orderedHealProbe?.skill,descriptor:orderedHealDescriptor,battle:!!orderedHealBattle,caster:orderedHealCaster?.name,
            slots:orderedHealSlots,event:orderedHealEvent&&{mode:orderedHealEvent.mode,skill:orderedHealEvent.skill,description:orderedHealEvent.description,hits:orderedHealEvent.hits}};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const r2Battle=launchNativeSkillFixture(r2AxisProbe),r2Caster=r2Battle?.e?.[0];
          if(r2Battle&&r2Caster){for(const u of r2Battle.p){u.maxHp=1000000000;u.hp=u.maxHp;u.alive=true;}r2Caster.nlSourceMoraleCap=130;r2Caster.morale=125;r2Battle.seed=123456789;q.perform(r2Caster);}
          const r2Event=r2Battle?.events?.at(-1),r2Parts=r2Event?.hits?.find(hit=>hit.team==='p'&&!hit.heal)?.mobileSourceHits||[];
          checks.r2MixedDamageAxesNative=r2Event?.mode==='skill'&&r2Event?.mobileSourceMoraleCost===120&&r2Parts.length===3&&
            JSON.stringify(r2Parts.map(h=>h.mobileSourceHitAxis))===JSON.stringify(['physical','tactic','magic'])&&
            r2Parts.every(h=>h.amount>0&&h.nlProjectMoraleDamage?.bonusPercent===25&&h.nlProjectMoraleDamage?.multiplier===1.25);
          checks.r2MixedDamageAxesDiagnostics={descriptor:r2Axes,event:r2Event&&{mode:r2Event.mode,moraleCost:r2Event.mobileSourceMoraleCost,hits:r2Parts}};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const orderedHitBattle=launchNativeSkillFixture(orderedHitProbe),orderedHitCaster=orderedHitBattle?.e?.[0];
          if(orderedHitBattle&&orderedHitCaster){for(const unit of orderedHitBattle.p){unit.maxHp=1000000000;unit.hp=unit.maxHp;unit.alive=true;}orderedHitCaster.morale=100;orderedHitBattle.seed=123456789;q.perform(orderedHitCaster);}
          const orderedHitEvent=orderedHitBattle?.events?.at(-1),orderedHit=orderedHitEvent?.hits?.find(hit=>hit.team==='p'&&!hit.heal),orderedHitParts=orderedHit?.mobileSourceHits||[];
          // The ordered coefficients are source-exact; final damage also
          // depends on P2 per-strike modifiers and seeded rolls.
          const orderedScale=orderedHit?.nlR5ScaleCandidate,orderedBase=orderedHitParts[0]?.mobileSourceHitCoefficient?.input;
          const orderedRatios=(orderedHitDescriptor?.sourceHitMultipliers||[]).map(ratio=>
            orderedScale?window.__NL_R5_SCALE_QA__.coefficient(orderedScale.sourceMultiplier*ratio,orderedScale.profile)/orderedScale.projectMultiplier:ratio);
          const orderedExactInputs=orderedRatios.length===5&&Number.isFinite(orderedBase)&&orderedBase>0&&
            orderedHitParts.every((hit,index)=>hit.mobileSourceHitCoefficient?.index===index&&
              Math.abs(hit.mobileSourceHitCoefficient.relative-orderedRatios[index])<1e-9&&
              Math.abs(hit.mobileSourceHitCoefficient.input/orderedBase-orderedRatios[index])<1e-9);
          checks.mobileSourceOrderedHitNative=!!orderedHitBattle&&!!orderedHitCaster&&orderedHitEvent?.actor===orderedHitCaster.name&&
            orderedHit?.mobileSourceHitCount===5&&orderedHitParts.length===5&&new Set(orderedHitParts.map(hit=>hit.team+':'+hit.slot)).size===1&&
            orderedHitParts.every(hit=>hit.team==='p'&&hit.amount>0)&&orderedExactInputs&&
            orderedHit.amount===orderedHitParts.reduce((sum,hit)=>sum+hit.amount,0);
          checks.mobileSourceOrderedHitDiagnostics={probe:orderedHitProbe?.skill,descriptor:orderedHitDescriptor,battle:!!orderedHitBattle,caster:orderedHitCaster?.name,
            event:orderedHitEvent&&{mode:orderedHitEvent.mode,skill:orderedHitEvent.skill,description:orderedHitEvent.description,hits:orderedHitEvent.hits}};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const moonSoulBattle=launchNativeSkillFixture(moonSoulProbe),moonSoulCaster=moonSoulBattle?.e?.[0],moonSoulTarget=moonSoulBattle?.p?.find(unit=>unit.hp>0);
          let moonSoulMarkerApplied=false;
          let moonSoulTargetMoraleBefore=null;
          if(moonSoulBattle&&moonSoulCaster&&moonSoulTarget){
            for(const unit of moonSoulBattle.p){unit.maxHp=1000000000;unit.hp=unit.maxHp;unit.alive=true;}
            moonSoulMarkerApplied=c.applyMobileSourceStatus(moonSoulTarget,{sourceId:'33',sourceName:'Nguyệt Hồn',kind:'mobile-source-morale-immunity',turns:3,
              values:{moraleLossMultiplier:0},formulaClassification:'SOURCE_EXACT_CONDITION_FIXTURE'});
            moonSoulTargetMoraleBefore=moonSoulTarget.morale;
            moonSoulCaster.morale=100;q.perform(moonSoulCaster);
          }
          const moonSoulEvent=moonSoulBattle?.events?.at(-1),moonSoulConditional=moonSoulEvent?.mobileSourceConditionalChecks||[],moonSoulStatus=moonSoulTarget?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='2'),
            moonSoulMoraleChange=moonSoulEvent?.mobileSourceMoraleChanges?.find(row=>row.targetId===moonSoulTarget?.id),
            moonSoulNativeHit=moonSoulEvent?.hits?.find(hit=>hit.team==='p'&&hit.slot===moonSoulTarget?.slot),moonSoulNativeParts=moonSoulNativeHit?.mobileSourceHits||[];
          checks.mobileSourceMoonSoulConditionalInNativeP2=!!moonSoulBattle&&!!moonSoulCaster&&!!moonSoulTarget&&moonSoulMarkerApplied&&
            moonSoulEvent?.actor===moonSoulCaster.name&&moonSoulNativeHit?.mobileSourceHitCount===2&&moonSoulNativeParts.length===2&&
            moonSoulNativeParts.every(hit=>hit.mobileSourceMoraleDamageScaling?.classification==='SIMULATED_LINEAR_50_PERCENT_FROM_MORALE_DRAIN_AND_POST_DRAIN_MORALE')&&
            moonSoulConditional.some(row=>row.targetId===moonSoulTarget.id&&row.requiredSourceEffectId==='33'&&row.conditionMet)&&
            moonSoulStatus?.turns===1&&moonSoulStatus.mobileSource?.formulaClassification==='SOURCE_EXACT_CONDITIONAL_CONTROL_AND_DURATION'&&
            moonSoulMoraleChange?.requestedDelta===-165&&moonSoulMoraleChange.appliedDelta===0&&moonSoulTargetMoraleBefore>0&&
            moonSoulMoraleChange.simulatedVariableAmount===15;
          checks.mobileSourceMoonSoulConditionalDiagnostics={probe:moonSoulProbe?.skill,descriptor:moonSoulDescriptor,markerApplied:moonSoulMarkerApplied,
            event:moonSoulEvent&&{actor:moonSoulEvent.actor,hits:moonSoulEvent.hits,checks:moonSoulConditional,moraleChanges:moonSoulEvent.mobileSourceMoraleChanges,
              moraleDamageScaling:moonSoulNativeParts.map(hit=>hit.mobileSourceMoraleDamageScaling)},
            targetMoraleBefore:moonSoulTargetMoraleBefore,status:moonSoulStatus};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const moonSoulNoMarkerBattle=launchNativeSkillFixture(moonSoulProbe),moonSoulNoMarkerCaster=moonSoulNoMarkerBattle?.e?.[0],moonSoulNoMarkerTarget=moonSoulNoMarkerBattle?.p?.find(unit=>unit.hp>0);
          let moonSoulNoMarkerMoraleBefore=null;
          if(moonSoulNoMarkerBattle&&moonSoulNoMarkerCaster&&moonSoulNoMarkerTarget){
            for(const unit of moonSoulNoMarkerBattle.p){unit.maxHp=1000000000;unit.hp=unit.maxHp;unit.alive=true;}
            moonSoulNoMarkerMoraleBefore=moonSoulNoMarkerTarget.morale;
            moonSoulNoMarkerCaster.morale=100;q.perform(moonSoulNoMarkerCaster);
          }
          const moonSoulNoMarkerEvent=moonSoulNoMarkerBattle?.events?.at(-1),moonSoulNoMarkerChecks=moonSoulNoMarkerEvent?.mobileSourceConditionalChecks||[],
            moonSoulNoMarkerMorale=moonSoulNoMarkerEvent?.mobileSourceMoraleChanges?.find(row=>row.targetId===moonSoulNoMarkerTarget?.id);
          checks.mobileSourceMoonSoulConditionRequired=!!moonSoulNoMarkerBattle&&!!moonSoulNoMarkerCaster&&!!moonSoulNoMarkerTarget&&
            moonSoulNoMarkerEvent?.actor===moonSoulNoMarkerCaster.name&&moonSoulNoMarkerEvent?.hits?.some(hit=>hit.team==='p'&&hit.slot===moonSoulNoMarkerTarget.slot)&&
            moonSoulNoMarkerChecks.some(row=>row.targetId===moonSoulNoMarkerTarget.id&&!row.conditionMet)&&
            !moonSoulNoMarkerTarget.effects.some(effect=>effect.mobileSource?.sourceEffectId==='2')&&
            moonSoulNoMarkerMorale?.requestedDelta===-165&&
            moonSoulNoMarkerMorale.appliedDelta<0&&moonSoulNoMarkerTarget.morale===0&&
            moonSoulNoMarkerMorale.simulatedVariableAmount===15;
          checks.mobileSourceMoonSoulConditionRequiredDiagnostics={event:moonSoulNoMarkerEvent&&{actor:moonSoulNoMarkerEvent.actor,hits:moonSoulNoMarkerEvent.hits,checks:moonSoulNoMarkerChecks},
            moraleBefore:moonSoulNoMarkerMoraleBefore,moraleChange:moonSoulNoMarkerMorale,targetEffects:moonSoulNoMarkerTarget?.effects};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const breakBattle=launchStatusProbe(breakProbe,true),breakCaster=breakBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Thiên Nhẫn Tố Giang'),
            breakTargets=breakBattle?.p?.filter(unit=>unit.hp>0)||[],heavenlyMarker=heavenlyFire68?.app;
          let breakMarkersApplied=false;
          if(breakBattle&&breakCaster&&breakApp&&heavenlyMarker&&breakTargets.length){
            for(const unit of [...breakBattle.p,...breakBattle.e])unit.effects=(unit.effects||[]).filter(effect=>!['68','117'].includes(String(effect.mobileSource?.sourceEffectId||'')));
            for(const unit of breakTargets){unit.hp=unit.maxHp=1000000000000;unit.alive=true;}
            breakMarkersApplied=breakTargets.every(unit=>c.applyMobileSourceStatus(unit,heavenlyMarker));
            breakCaster.morale=Math.max(100,Number(breakCaster.nlSourceMoraleCap)||100);q.perform(breakCaster);
          }
          const breakEvent=breakBattle?.events?.at(-1),breakConditionChecks=(breakEvent?.mobileSourceConditionalChecks||[]).filter(row=>row.sourceEffectId==='117'),
            breakHitSlots=[...new Set((breakEvent?.hits||[]).filter(hit=>hit.team==='p').map(hit=>hit.slot))],
            brokenTargets=breakHitSlots.map(slot=>breakBattle?.p?.find(unit=>unit.slot===slot)).filter(Boolean),
            brokenTarget=brokenTargets.find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='117')),
            breakReplayTarget=breakEvent?.state?.p?.find(unit=>unit.slot===brokenTarget?.slot),
            breakReplayStatus=breakReplayTarget?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='117');
          let cappedDamage=null,cappedDamageDelta=null,cappedHeal=null,cappedHealDelta=null;
          if(brokenTarget&&breakCaster){
            const damageTarget={team:'e',slot:8,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',def:1,tdef:1,mdef:1,effects:[]};
            brokenTarget.atk=brokenTarget.catk=brokenTarget.matk=1000000000;brokenTarget.crit=0;
            const beforeDamage=damageTarget.hp,damageHit=c.p2Hit(brokenTarget,damageTarget,'physical',1);
            cappedDamage=damageHit?.amount;cappedDamageDelta=beforeDamage-damageTarget.hp;
            brokenTarget.hp=brokenTarget.maxHp-100;const beforeHeal=brokenTarget.hp,healHit=c.p2Heal(breakCaster,brokenTarget,1);
            cappedHeal=healHit?.amount;cappedHealDelta=brokenTarget.hp-beforeHeal;
          }
          checks.mobileSourceVoTranConditionalInNativeP2=!!breakBattle&&!!breakCaster&&breakMarkersApplied&&breakConditionChecks.length>0&&
            breakConditionChecks.every(row=>row.requiredSourceEffectId==='68'&&row.conditionMet)&&
            brokenTargets.length>0&&brokenTargets.every(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='117'&&effect.turns===1))&&
            breakReplayStatus?.turns===1&&breakReplayStatus?.mobileSource?.sourceEffectId==='117';
          checks.mobileSourceVoTranCapsNativeDamageAndHealing=cappedDamage===1&&cappedDamageDelta===1&&cappedHeal===1&&cappedHealDelta===1;
          checks.mobileSourceVoTranConditionalDiagnostics={skill:breakProbe?.skill,descriptor:breakDescriptor,markersApplied:breakMarkersApplied,
            event:breakEvent&&{actor:breakEvent.actor,skill:breakEvent.skill,hits:breakEvent.hits,checks:breakConditionChecks},
            affected:brokenTargets.map(unit=>({slot:unit.slot,effects:unit.effects.filter(effect=>['68','117'].includes(effect.mobileSource?.sourceEffectId))})),
            replayStatus:breakReplayStatus&&{turns:breakReplayStatus.turns,sourceEffectId:breakReplayStatus.mobileSource?.sourceEffectId},
            caps:{damage:cappedDamage,damageDelta:cappedDamageDelta,healing:cappedHeal,healingDelta:cappedHealDelta}};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const breakNoMarkerBattle=launchStatusProbe(breakProbe,true),breakNoMarkerCaster=breakNoMarkerBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Thiên Nhẫn Tố Giang');
          if(breakNoMarkerBattle&&breakNoMarkerCaster){
            for(const unit of [...breakNoMarkerBattle.p,...breakNoMarkerBattle.e]){
              unit.effects=(unit.effects||[]).filter(effect=>!['68','117'].includes(String(effect.mobileSource?.sourceEffectId||'')));
              if(unit.team==='p'){unit.hp=unit.maxHp=1000000000000;unit.alive=true;}
            }
            breakNoMarkerCaster.morale=Math.max(100,Number(breakNoMarkerCaster.nlSourceMoraleCap)||100);q.perform(breakNoMarkerCaster);
          }
          const breakNoMarkerEvent=breakNoMarkerBattle?.events?.at(-1),
            breakNoMarkerChecks=(breakNoMarkerEvent?.mobileSourceConditionalChecks||[]).filter(row=>row.sourceEffectId==='117');
          checks.mobileSourceVoTranRequiresHeavenlyFire=!!breakNoMarkerBattle&&!!breakNoMarkerCaster&&breakNoMarkerChecks.length>0&&
            breakNoMarkerChecks.every(row=>row.requiredSourceEffectId==='68'&&!row.conditionMet)&&
            !(breakNoMarkerBattle.p||[]).some(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='117'));
          checks.mobileSourceVoTranNoMarkerDiagnostics={skill:breakProbe?.skill,event:breakNoMarkerEvent&&{skill:breakNoMarkerEvent.skill,hits:breakNoMarkerEvent.hits,checks:breakNoMarkerChecks},
            targetEffects:breakNoMarkerBattle?.p?.map(unit=>({slot:unit.slot,effects:unit.effects.filter(effect=>['68','117'].includes(effect.mobileSource?.sourceEffectId))}))};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const trampleBattle=launchNativeSkillFixture(tramplingProbe),trampleCaster=trampleBattle?.e?.[0],trampleTarget=trampleBattle?.p?.find(unit=>unit.hp>0),
            trampleStatus=trampleApp,preloadTrampleOne=trampleBattle&&trampleTarget&&trampleStatus&&c.applyMobileSourceStatus(trampleTarget,trampleStatus),
            preloadTrampleTwo=trampleBattle&&trampleTarget&&trampleStatus&&c.applyMobileSourceStatus(trampleTarget,trampleStatus);
          const trampleDispelCount=trampleTarget?c.mobileBookCleanse(trampleTarget,10):null,
            tramplePreloadedStatus=trampleTarget?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='75'),
            tramplePreloadedStackCount=tramplePreloadedStatus?.stacks;
          if(trampleBattle&&trampleTarget){for(const unit of trampleBattle.p){unit.maxHp=1000000000;unit.hp=unit.maxHp;unit.alive=true;}}
          if(trampleBattle&&trampleCaster){trampleCaster.morale=100;q.perform(trampleCaster);}
          const trampleEvent=trampleBattle?.events?.at(-1),trampleStatusAfter=trampleTarget?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='2'),
            trampleReplayTarget=trampleEvent?.state?.p?.find(unit=>unit.slot===trampleTarget?.slot),trampleReplayConfusion=trampleReplayTarget?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='2');
          checks.mobileSourceTrampleConditionalInNativeP2=!!trampleBattle&&!!trampleCaster&&!!trampleTarget&&preloadTrampleOne&&preloadTrampleTwo&&
            trampleDispelCount===0&&tramplePreloadedStackCount===2&&tramplePreloadedStatus.mobileSource?.dispelPolicy==='undispellable'&&
            trampleEvent?.actor===trampleCaster.name&&trampleEvent?.skill==='Man Ngưu Khai Sơn'&&
            trampleEvent?.hits?.some(hit=>hit.team==='p'&&hit.slot===trampleTarget.slot)&&trampleStatusAfter?.turns===1&&
            trampleStatusAfter.mobileSource?.triggeredBySourceEffectId==='75'&&trampleStatusAfter.mobileSource?.sourceStackThreshold===3&&
            trampleStatusAfter.mobileSource?.stackOutcomeSourceEffectId==='2'&&trampleStatusAfter.mobileSource?.stackResetClassification==='SIMULATED_RESET_AFTER_TRIGGER'&&
            !trampleTarget.effects.some(effect=>['75','76'].includes(effect.mobileSource?.sourceEffectId))&&
            trampleReplayConfusion?.turns===1&&trampleReplayConfusion.mobileSource?.triggeredBySourceEffectId==='75';
          checks.mobileSourceTrampleConditionalDiagnostics={skill:tramplingProbe?.skill,descriptor:tramplingDescriptor,preloaded:[preloadTrampleOne,preloadTrampleTwo],dispelCount:trampleDispelCount,
            preloadedStatus:tramplePreloadedStatus&&{stacksBeforeAction:tramplePreloadedStackCount,stacksAfterAction:tramplePreloadedStatus.stacks,sourceId:tramplePreloadedStatus.mobileSource?.sourceEffectId,dispelPolicy:tramplePreloadedStatus.mobileSource?.dispelPolicy},
            assertions:{battle:!!trampleBattle,caster:!!trampleCaster,target:!!trampleTarget,preload:!!preloadTrampleOne&&!!preloadTrampleTwo,
              blockedDispel:trampleDispelCount===0&&tramplePreloadedStatus?.mobileSource?.dispelPolicy==='undispellable',
              thirdStack:tramplePreloadedStackCount===2,actor:trampleEvent?.actor===trampleCaster?.name,skill:trampleEvent?.skill==='Man Ngưu Khai Sơn',
              targetHit:!!trampleEvent?.hits?.some(hit=>hit.team==='p'&&hit.slot===trampleTarget?.slot),outcome:trampleStatusAfter?.turns===1,
              outcomeSource:trampleStatusAfter?.mobileSource?.triggeredBySourceEffectId==='75'&&trampleStatusAfter?.mobileSource?.sourceStackThreshold===3&&trampleStatusAfter?.mobileSource?.stackOutcomeSourceEffectId==='2',
              reset:trampleStatusAfter?.mobileSource?.stackResetClassification==='SIMULATED_RESET_AFTER_TRIGGER',
              cleared:!trampleTarget?.effects?.some(effect=>['75','76'].includes(effect.mobileSource?.sourceEffectId)),
              replay:trampleReplayConfusion?.turns===1&&trampleReplayConfusion?.mobileSource?.triggeredBySourceEffectId==='75'},
            event:trampleEvent&&{actor:trampleEvent.actor,skill:trampleEvent.skill,hits:trampleEvent.hits},targetEffects:trampleTarget?.effects,replayTarget:trampleReplayTarget};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const thinhBattle=launchNativeSkillFixture(thinhTheProbe),thinhCaster=thinhBattle?.e?.[0];
          let thinhCostGuardApplied=false;
          if(thinhBattle&&thinhCaster){for(const unit of thinhBattle.e){unit.maxHp=1000000;unit.hp=500000;}thinhCaster.troop='infantry';thinhCaster.type='infantry';thinhCaster.nlSourceMoraleCap=200;thinhCostGuardApplied=!!moonSoul33?.app&&c.applyMobileSourceStatus(thinhCaster,moonSoul33.app);thinhCaster.morale=150;q.perform(thinhCaster);}
          const thinhBelowCostEvent=thinhBattle?.events?.at(-1),thinhBelowCostMorale=thinhCaster?.morale,
            thinhBelowCostStatus=thinhCaster?.effects?.some(effect=>effect.kind==='mobile-source-defense-per-buff');
          if(thinhBattle&&thinhCaster){thinhCaster.morale=200;const eventCount=thinhBattle.events.length;q.perform(thinhCaster);thinhBattle._thinhSkillEventCount=eventCount;}
          const thinhSkillEvent=thinhBattle?.events?.at(-1);
          checks.mobileSourceThinhTheMoraleCostNative=!!thinhBattle&&!!thinhCaster&&thinhCostGuardApplied&&thinhBelowCostEvent?.mode==='normal'&&
            thinhBelowCostMorale>150&&!thinhBelowCostStatus&&thinhSkillEvent?.skill==='Thịnh Thế Vương Quyền'&&
            thinhSkillEvent?.mobileSourceMoraleCost===200&&thinhSkillEvent?.hits?.filter(hit=>hit.heal&&hit.team===thinhCaster.team).length===thinhBattle.e.length*2&&
            thinhCaster.morale===13&&thinhCaster.effects?.some(effect=>effect.kind==='mobile-source-defense-per-buff');
          checks.mobileSourceThinhTheMoraleCostDiagnostics={sourceCost:thinhTheDescriptor?.sourceMoraleCost,cap:thinhCaster?.nlSourceMoraleCap,
            belowCost:{mode:thinhBelowCostEvent?.mode,morale:thinhBelowCostMorale,hasDefenseStatus:thinhBelowCostStatus},
            skillEvent:thinhSkillEvent&&{mode:thinhSkillEvent.mode,skill:thinhSkillEvent.skill,cost:thinhSkillEvent.mobileSourceMoraleCost,
              healing:thinhSkillEvent.hits?.filter(hit=>hit.heal).length,morale:thinhCaster?.morale},effects:thinhCaster?.effects};
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const lastStandBattle=launchStatusProbe(lastStandTarget58,true),lastStandCaster=lastStandBattle?.e?.find(unit=>unit.slot===lastStandTarget58?.slot),
            lastStandAllies=lastStandBattle?.e?.filter(unit=>unit.hp>0)||[],lastStandExpected=lastStandAllies.find(unit=>unit!==lastStandCaster);
          let lastStandEvent=null,lastStandAffected=[];
          if(lastStandBattle&&lastStandCaster&&lastStandExpected&&lastStandTarget58?.app){
            lastStandAllies.forEach((unit,index)=>{unit.maxHp=9000000000000+index*1000000000;unit.hp=unit.maxHp;});
            lastStandExpected.maxHp=1000000000000;lastStandExpected.hp=1000000000;
            lastStandCaster.morale=100;const lastStandEventCount=lastStandBattle.events.length;q.perform(lastStandCaster);
            lastStandEvent=lastStandBattle.events.at(-1);
            lastStandAffected=lastStandAllies.filter(unit=>(unit.effects||[]).some(effect=>String(effect.mobileSource?.sourceEffectId)==='58'));
          }
          checks.mobileSourceLastStandNativeDiagnostics={npcId:lastStandTarget58?.npcId,skill:lastStandCaster?.skill,
            event:lastStandEvent&&{skill:lastStandEvent.skill,mode:lastStandEvent.mode,actor:lastStandEvent.actor},
            expected:lastStandExpected?.name,affected:lastStandAffected.map(unit=>unit.name)};
          checks.mobileSourceLastStandLowestAllyTarget=checks.mobileSourceLastStandLowestAllyTargetDescriptor&&
            !!lastStandBattle&&!!lastStandCaster&&!!lastStandExpected&&lastStandBattle.events.length>0&&
            lastStandEvent?.actor===lastStandCaster.name&&lastStandAffected.length===1&&lastStandAffected[0]===lastStandExpected&&
            lastStandAffected[0].effects.some(effect=>String(effect.mobileSource?.sourceEffectId)==='58'&&effect.turns===lastStandTarget58.app.turns);
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const leastBounty=sourceStatusSamples['54-least-enemy'],randomBounty=sourceStatusSamples['54-random-enemies'],highestBounty=sourceStatusSamples['54-highest-troops-and-random'];
          const bountyBattle=launchStatusProbe(leastBounty,true),bountyCaster=bountyBattle?.e?.find(unit=>unit.slot===leastBounty?.slot);
          if(bountyBattle&&bountyCaster){
            bountyBattle.p.forEach((unit,index)=>{unit.hp=unit.maxHp=1000000000000+index*1000000000;unit.alive=true;});
            const expectedLeast=[...bountyBattle.p].filter(unit=>unit.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0];
            const selectedLeast=c.mobileSourceApplicationTargets(bountyCaster,{actorTeam:'e',hits:[]},leastBounty.app,bountyCaster.nlCDescriptor);
            const selectedRandom=c.mobileSourceApplicationTargets(bountyCaster,{actorTeam:'e',hits:[]},randomBounty?.app||{},bountyCaster.nlCDescriptor);
            const highest=bountyBattle.p.filter(unit=>unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot)[0];
            const selectedHighest=c.mobileSourceApplicationTargets(bountyCaster,{actorTeam:'e',hits:[]},highestBounty?.app||{},bountyCaster.nlCDescriptor);
            checks.mobileSourceBountyTargetSelectors=selectedLeast.length===1&&selectedLeast[0]===expectedLeast&&
              selectedRandom.length===2&&new Set(selectedRandom).size===2&&selectedHighest.length===2&&selectedHighest.includes(highest);
            bountyCaster.morale=100;q.perform(bountyCaster);
            const event=bountyBattle.events.at(-1),actualMarks=bountyBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='54'));
            checks.mobileSourceBountyInNativeCombat=event?.mode==='skill'&&event.skill===leastBounty.skill.name&&actualMarks.length===1&&
              actualMarks[0]?.effects.some(effect=>effect.mobileSource?.sourceEffectId==='54'&&effect.turns===leastBounty.app.turns);
            const markApplied=actualMarks[0]?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='54');
            if(markApplied?.mobileSource?.dispelPolicy==='undispellable'){
              checks.mobileSourceBountyCannotBeDispelled=c.mobileBookDispel(actualMarks[0],1)===0&&actualMarks[0].effects.includes(markApplied);
            }else checks.mobileSourceBountyCannotBeDispelled=true;
            checks.mobileSourceBountyDiagnostics={sample:leastBounty,selectedLeast:selectedLeast.map(x=>x.slot),expectedLeast:expectedLeast?.slot,actualMarks:actualMarks.map(x=>({slot:x.slot,effects:x.effects.filter(effect=>effect.mobileSource?.sourceEffectId==='54')})),event};
          }else {checks.mobileSourceBountyTargetSelectors=false;checks.mobileSourceBountyInNativeCombat=false;checks.mobileSourceBountyCannotBeDispelled=false;}
          q.closeBattle('city');
          const insightBattle=launchStatusProbe(insight55),insightCaster=insightBattle?.e?.find(unit=>unit.slot===insight55?.slot);
          if(insightBattle&&insightCaster){
            insightBattle.p.forEach(unit=>{unit.hp=unit.maxHp=1000000000000;unit.alive=true;});
            const insightCost=insightCaster.nlCDescriptor?.sourceMoraleCost||100;
            insightCaster.morale=insightCost;q.perform(insightCaster);
            const insightStatus=insightCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='55');
            const markedTarget=structuredClone(insightBattle.p.find(unit=>unit.hp>0));
            const plainTarget=structuredClone(markedTarget);
            if(markedTarget&&plainTarget&&insightStatus){
              markedTarget.hp=markedTarget.maxHp=plainTarget.hp=plainTarget.maxHp=1000000000000;
              markedTarget.effects=[];plainTarget.effects=[];
              const bountyApp=leastBounty?.app;
              const markApplied=!!bountyApp&&c.applyMobileSourceStatus(markedTarget,bountyApp);
              const attack={id:insightCaster.id,team:'e',slot:4,troop:'infantry',type:'infantry',hp:1000000000000,maxHp:1000000000000,
                atk:1000000,catk:1000000,matk:1000000,def:500,tdef:500,mdef:500,morale:50,crit:0,nlMobileActionPattern:'single',nlMobileSourceSkillAction:false,
                effects:[structuredClone(insightStatus)]};
              const cleanTarget=target=>{for(const field of ['nlMobileTrait','nlMobileTech','nlMobileHero','nlMobileHeroBuild','nlMobileRefine','nlMobileTraining','nlMobilePierceActive','nlClassicWebAbility','nlClassicWebPattern'])delete target[field];target.id='qa-target';target.troop='infantry';target.type='infantry';target.atk=100;target.catk=100;target.matk=100;target.alive=true;target.def=target.tdef=target.mdef=1;};
              for(const target of [markedTarget,plainTarget])cleanTarget(target);
              const seed=insightBattle.seed;insightBattle.seed=123456;const plainHit=c.p2Hit(structuredClone(attack),plainTarget,'physical',1);
              insightBattle.seed=123456;const markedHit=c.p2Hit(structuredClone(attack),markedTarget,'physical',1);insightBattle.seed=seed;
              const expectedMultiplier=insightStatus?.mobileSourceValues?.damageToBountyMultiplier;
              checks.mobileSourceInsightInNativeCombat=!!insightStatus&&insightStatus.turns===insight55.app.turns&&markApplied&&
                expectedMultiplier===insightRawMagnitude&&Number(markedHit?.amount)>Number(plainHit?.amount)&&
                Math.abs(Number(markedHit?.amount)/Math.max(1,Number(plainHit?.amount))-expectedMultiplier)<.01&&
                insightStatus.mobileSource?.formulaClassification==='SIMULATED_DIRECT_DAMAGE_MULTIPLIER_FROM_SOURCE_MAGNITUDE';
              const undispellableApp={...insight55.app,dispelPolicy:'undispellable'},protectedInsight={hp:1,maxHp:1,effects:[],team:'p',slot:0};
              const appliedProtectedInsight=c.applyMobileSourceStatus(protectedInsight,undispellableApp);
              checks.mobileSourceInsightDynamicDispelPolicy=appliedProtectedInsight&&c.mobileBookDispel(protectedInsight,1)===0&&protectedInsight.effects.length===1;
              checks.mobileSourceInsightDiagnostics={sample:insight55,insightStatus,plainHit,markedHit,expectedMultiplier};
            }else {checks.mobileSourceInsightInNativeCombat=false;checks.mobileSourceInsightDynamicDispelPolicy=false;}
          }else {checks.mobileSourceInsightInNativeCombat=false;checks.mobileSourceInsightDynamicDispelPolicy=false;}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const confusionBattle=launchStatusProbe(confusion51,true),confusionCaster=confusionBattle?.e?.find(unit=>unit.slot===confusion51?.slot);
          if(confusionBattle&&confusionCaster){
            confusionBattle.p.forEach(unit=>{unit.hp=unit.maxHp=1000000000000;unit.alive=true;});
            const application=confusionCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='51');if(application)application.chance=1;
            confusionCaster.morale=100;q.perform(confusionCaster);
            const confusionEvent=confusionBattle.events.at(-1),confusedTargets=confusionBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='51'));
            const confusedTarget=confusedTargets[0];if(confusedTarget){confusedTarget.morale=100;const beforeMorale=confusedTarget.morale;q.perform(confusedTarget);const redirectEvent=confusionBattle.events.at(-1),allyHit=redirectEvent?.hits?.find(hit=>hit.team==='p');
              checks.mobileSourceConfusionInNativeCombat=confusionEvent?.mode==='skill'&&confusedTargets.length===confusionBattle.p.length&&
                confusedTarget.effects.some(effect=>effect.mobileSource?.sourceEffectId==='51'&&effect.turns===confusion51.app.turns)&&
                redirectEvent?.mode==='normal'&&redirectEvent.mobileSourceConfusionRedirected===true&&allyHit?.slot!==confusedTarget.slot&&
                confusedTarget.morale>=beforeMorale&&!confusedTarget.nlMobileConfusionRedirect;
              checks.mobileSourceConfusionDiagnostics={sample:confusion51,confusionEvent,confusedSlots:confusedTargets.map(unit=>unit.slot),redirectEvent,confusedTarget:{slot:confusedTarget.slot,morale:confusedTarget.morale}};
            }else {checks.mobileSourceConfusionInNativeCombat=false;checks.mobileSourceConfusionDiagnostics={confusionEvent,players:confusionBattle.p.map(unit=>({slot:unit.slot,effects:unit.effects}))};}
          }else {checks.mobileSourceConfusionInNativeCombat=false;checks.mobileSourceConfusionDiagnostics={battle:!!confusionBattle,caster:!!confusionCaster,sample:confusion51};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const hpShieldBattle=launchStatusProbe(shield108,true),hpShieldCaster=hpShieldBattle?.e?.find(unit=>unit.slot===shield108?.slot);
          if(hpShieldBattle&&hpShieldCaster){
            const application=hpShieldCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='108');if(application)application.chance=1;
            hpShieldCaster.morale=100;q.perform(hpShieldCaster);
            const hpShieldFriendly=hpShieldBattle[hpShieldCaster.team].filter(unit=>unit.hp>0),hpShieldedUnits=hpShieldFriendly.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='108'));
            const expectedShieldTargets=shield108.app.scope==='self'?1:hpShieldFriendly.length;
            checks.mobileSourceShieldInNativeCombat=hpShieldBattle.events.at(-1)?.skill===shield108.skill.name&&hpShieldedUnits.length===expectedShieldTargets&&
              hpShieldedUnits.every(unit=>{const status=unit.effects.find(effect=>effect.mobileSource?.sourceEffectId==='108');return status.turns===shield108.app.turns&&
                status.mobileSourceValues.shieldMaximum===Math.round(unit.maxHp*shield108.app.values.maxHpShieldRatio)&&status.mobileSourceValues.shieldRemaining===status.mobileSourceValues.shieldMaximum;});
            const probeTarget={team:'p',slot:0,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',def:1,tdef:1,mdef:1,effects:[]};
            const shieldApplied=c.applyMobileSourceStatus(probeTarget,shield108.app),poolBefore=probeTarget.effects[0]?.mobileSourceValues?.shieldRemaining;
            const attacker={team:'e',slot:4,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',atk:1000000,catk:1000000,matk:1000000,crit:0,def:1,tdef:1,mdef:1,effects:[]};
            const hpBefore=probeTarget.hp,shieldHit=shieldApplied?c.p2Hit(attacker,probeTarget,'physical',1):null;
            checks.mobileSourceShieldDamageAbsorption=shieldHit?.mobileSourceShieldAbsorbed>0&&probeTarget.hp===hpBefore&&
              probeTarget.effects[0]?.mobileSourceValues?.shieldRemaining<poolBefore&&shieldHit.amount===0;
            checks.mobileSourceShieldDiagnostics={sample:shield108,exactSample:shieldExact108,shielded:hpShieldedUnits.map(unit=>({slot:unit.slot,hp:unit.hp,effects:unit.effects.filter(effect=>effect.mobileSource?.sourceEffectId==='108')})),shieldHit,poolBefore,poolAfter:probeTarget.effects[0]?.mobileSourceValues?.shieldRemaining};
          }else {checks.mobileSourceShieldInNativeCombat=false;checks.mobileSourceShieldDamageAbsorption=false;checks.mobileSourceShieldDiagnostics={battle:!!hpShieldBattle,caster:!!hpShieldCaster,sample:shield108};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const progressiveBattle=launchStatusProbe(progressive29,true),progressiveCaster=progressiveBattle?.e?.find(unit=>unit.slot===progressive29?.slot);
          if(progressiveBattle&&progressiveCaster){
            progressiveBattle.p.forEach(unit=>{unit.hp=unit.maxHp=1000000000000;unit.alive=true;});
            const application=progressiveCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='29');if(application)application.chance=1;
            progressiveCaster.morale=100;q.perform(progressiveCaster);
            const event=progressiveBattle.events.at(-1),markedTargets=progressiveBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='29'));
            const markedTarget=markedTargets[0],markedStatus=markedTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='29');
            if(markedTarget&&markedStatus){
              markedTarget.morale=40;q.perform(markedTarget);const afterOwnTurn=markedTarget.effects.find(effect=>effect.mobileSource?.sourceEffectId==='29');
              const probeTarget={team:'p',slot:0,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',def:1,tdef:1,mdef:1,effects:[]};
              const applied=c.applyMobileSourceStatus(probeTarget,progressive29.app),probeStatus=probeTarget.effects[0];probeStatus.stacks=2;
              const plainTarget=structuredClone(probeTarget);plainTarget.effects=[];
              const attacker={team:'e',slot:4,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',atk:1000000,catk:1000000,matk:1000000,crit:0,def:1,tdef:1,mdef:1,effects:[]};
              const seed=progressiveBattle.seed;progressiveBattle.seed=67890;const plainHit=c.p2Hit(structuredClone(attacker),plainTarget,'physical',1);
              progressiveBattle.seed=67890;const markedHit=applied?c.p2Hit(structuredClone(attacker),probeTarget,'physical',1):null;progressiveBattle.seed=seed;
              const expectedFactor=1+progressiveMagnitude*2;
              checks.mobileSourceProgressiveVulnerabilityInNativeCombat=event?.skill===progressive29.skill.name&&event?.mode==='skill'&&markedStatus.turns===progressiveTurns&&
                afterOwnTurn?.stacks===2&&markedTargets.length>0&&markedHit?.amount>plainHit?.amount&&
                Math.abs(Number(markedHit.amount)/Math.max(1,Number(plainHit.amount))-expectedFactor)<.01;
              checks.mobileSourceProgressiveVulnerabilityDiagnostics={sample:progressive29,sourceEvent:event,markedSlots:markedTargets.map(unit=>unit.slot),initialStacks:markedStatus.stacks,afterOwnTurn:afterOwnTurn?.stacks,plainHit,markedHit,expectedFactor};
            }else {checks.mobileSourceProgressiveVulnerabilityInNativeCombat=false;checks.mobileSourceProgressiveVulnerabilityDiagnostics={sample:progressive29,event,markedTargets:progressiveBattle.p.map(unit=>({slot:unit.slot,effects:unit.effects}))};}
          }else {checks.mobileSourceProgressiveVulnerabilityInNativeCombat=false;checks.mobileSourceProgressiveVulnerabilityDiagnostics={battle:!!progressiveBattle,caster:!!progressiveCaster,sample:progressive29};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const fortuneBattle65=launchStatusProbe(fortune65,true),fortuneCaster65=fortuneBattle65?.e?.find(unit=>unit.slot===fortune65?.slot);
          if(fortuneBattle65&&fortuneCaster65){
            const application=fortuneCaster65.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='65');if(application)application.chance=1;
            // Diêm La Thích explicitly costs 200 morale. Keep the source cost.
            for(const unit of [...fortuneBattle65.p,...fortuneBattle65.e]){unit.hp=unit.maxHp=1000000000000;unit.alive=true;}
            fortuneCaster65.morale=fortuneCaster65.nlCDescriptor?.sourceMoraleCost||100;q.perform(fortuneCaster65);
            const sourceEvent=fortuneBattle65.events.at(-1),fortuneStatus=fortuneCaster65.effects.find(effect=>effect.mobileSource?.sourceEffectId==='65');
            const maximum=fortuneStatus?.mobileSourceValues?.maxDamageMultiplier;
            fortuneCaster65.morale=40;q.perform(fortuneCaster65);const actionEvent=fortuneBattle65.events.at(-1),draw=actionEvent?.mobileSourceFateDamageMultiplier;
            const plainTarget={team:'p',slot:0,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',def:1,tdef:1,mdef:1,effects:[]},fateTarget=structuredClone(plainTarget);
            const plainAttacker={team:'e',slot:4,hp:1000000000000,maxHp:1000000000000,alive:true,morale:40,type:'infantry',troop:'infantry',atk:1000000,catk:1000000,matk:1000000,crit:0,def:1,tdef:1,mdef:1,effects:[]},fateAttacker={...plainAttacker,nlMobileFateDamageMultiplier:draw||1};
            const seed=fortuneBattle65.seed;fortuneBattle65.seed=112233;const plainHit=c.p2Hit(plainAttacker,plainTarget,'physical',1);
            fortuneBattle65.seed=112233;const fateHit=c.p2Hit(fateAttacker,fateTarget,'physical',1);fortuneBattle65.seed=seed;
            checks.mobileSourceFortuneInNativeCombat=sourceEvent?.skill===fortune65.skill.name&&fortuneStatus?.turns===fortuneTurns&&
              fortuneStatus?.mobileSourceValues?.maxDamageMultiplier===fortuneMaximum&&actionEvent?.mode==='normal'&&
              Number.isInteger(draw)&&draw>=1&&draw<=fortuneMaximum&&!fortuneCaster65.nlMobileFateDamageMultiplier&&
              Math.abs(Number(fateHit?.amount)/Math.max(1,Number(plainHit?.amount))-draw)<.02;
            checks.mobileSourceFortuneDiagnostics={sample:fortune65,sourceEvent,actionEvent:{mode:actionEvent?.mode,draw:actionEvent?.mobileSourceFateDamageMultiplier,hit:actionEvent?.hits?.[0]},fortuneStatus,maximum,plainHit,fateHit};
          }else {checks.mobileSourceFortuneInNativeCombat=false;checks.mobileSourceFortuneDiagnostics={battle:!!fortuneBattle65,caster:!!fortuneCaster65,sample:fortune65};}
          q.closeBattle('city');
          const heavenlyFireBattle=launchStatusProbe(heavenlyFire68,true),heavenlyFireCaster=heavenlyFireBattle?.e?.find(unit=>unit.slot===heavenlyFire68?.slot);
          if(heavenlyFireBattle&&heavenlyFireCaster){
            for(const unit of heavenlyFireBattle.p){unit.hp=unit.maxHp=1000000000000;unit.alive=true;}
            for(const unit of heavenlyFireBattle.e)if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;
            const fireApplication=heavenlyFireCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='68');
            if(fireApplication)fireApplication.chance=1;
            heavenlyFireCaster.morale=100;q.perform(heavenlyFireCaster);
            const fireSourceEvent=heavenlyFireBattle.events.at(-1),fireTargets=heavenlyFireBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='68'));
            const fireTarget=fireTargets[0],fireStatus=fireTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='68');
            const fireAppliedTurns=fireStatus?.turns;
            const cleanseRemoved=fireTarget?c.mobileBookCleanse(fireTarget,99):null;
            if(fireStatus)fireStatus.mobileSourceValues.spreadChance=1;
            const fireHpBefore=fireTarget?.hp;
            if(fireTarget){fireTarget.morale=40;q.perform(fireTarget);}
            const fireActionEvent=heavenlyFireBattle.events.at(-1),periodicHit=fireActionEvent?.hits?.find(hit=>hit.mobilePeriodic&&hit.team===fireTarget?.team&&hit.slot===fireTarget?.slot);
            const fireSide=fireTarget?.team==='p'?heavenlyFireBattle.p:heavenlyFireBattle.e;
            const spreadTarget=fireSide?.find(unit=>unit!==fireTarget&&unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='68'));
            checks.mobileSourceHeavenlyFireInNativeCombat=fireSourceEvent?.skill===heavenlyFire68?.skill?.name&&fireSourceEvent?.mode==='skill'&&
              fireTargets.length>0&&fireAppliedTurns===heavenlyFire68?.app?.turns&&periodicHit?.amount>0&&fireTarget.hp<fireHpBefore&&
              periodicHit.amount===Math.floor(fireHpBefore*heavenlyFire68.app.values.currentTroopLossRatio);
            checks.mobileSourceHeavenlyFireUnremovable=!!fireTarget&&cleanseRemoved===0&&fireTarget.effects.includes(fireStatus)&&
              fireStatus?.mobileSource?.dispelPolicy==='unremovable';
            checks.mobileSourceHeavenlyFireSpreads=!!fireTarget&&!!spreadTarget&&fireActionEvent?.description?.includes('Thiên Hỏa lây sang')&&
              spreadTarget.effects.find(effect=>effect.mobileSource?.sourceEffectId==='68')?.mobileSource?.dispelPolicy==='unremovable';
            checks.mobileSourceHeavenlyFireDiagnostics={sample:{mapId:heavenlyFire68.mapId,npcId:heavenlyFire68.npcId,skill:heavenlyFire68.skill,app:heavenlyFire68.app},
              fireSourceEvent,fireTargets:fireTargets.map(unit=>unit.slot),cleanseRemoved,fireActionEvent:{mode:fireActionEvent?.mode,periodicHit,description:fireActionEvent?.description},
              fireHpBefore,fireHpAfter:fireTarget?.hp,spreadSlots:fireSide?.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='68')).map(unit=>unit.slot)};
          }else {checks.mobileSourceHeavenlyFireInNativeCombat=false;checks.mobileSourceHeavenlyFireUnremovable=false;checks.mobileSourceHeavenlyFireSpreads=false;
            checks.mobileSourceHeavenlyFireDiagnostics={battle:!!heavenlyFireBattle,caster:!!heavenlyFireCaster,sample:heavenlyFire68};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const octagramBattle=launchStatusProbe(octagram123,true),octagramCaster=octagramBattle?.e?.find(unit=>unit.slot===octagram123?.slot);
          if(octagramBattle&&octagramCaster){
            for(const unit of [...octagramBattle.p,...octagramBattle.e]){unit.hp=unit.maxHp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const octagramApplication=octagramCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='123');
            if(octagramApplication)octagramApplication.chance=1;
            const expectedOctagramAllies=c.mobileSourceApplicationTargets(octagramCaster,{actorTeam:'e',hits:[]},octagram123.app,octagramCaster.nlCDescriptor);
            octagramCaster.morale=100;q.perform(octagramCaster);
            const octagramSourceEvent=octagramBattle.events.at(-1),protectedAlly=octagramBattle.e.find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='123'));
            const protectedStatus=protectedAlly?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='123'),protectedAppliedTurns=protectedStatus?.turns;
            const playerAttacker=octagramBattle.p[0],enemyHpBefore=octagramBattle.e.map(unit=>unit.hp),playerHpBefore=octagramBattle.p.map(unit=>unit.hp);
            for(const unit of octagramBattle.e)if(unit!==protectedAlly)unit.hp=0;
            playerAttacker.morale=40;playerAttacker.atk=playerAttacker.catk=playerAttacker.matk=1000000000;
            q.perform(playerAttacker);
            const octagramHitEvent=octagramBattle.events.at(-1),blockedHit=octagramHitEvent?.hits?.find(hit=>hit.team==='e'&&hit.slot===protectedAlly?.slot&&hit.mobileSourceShieldBlocked),redirectedHit=octagramHitEvent?.hits?.find(hit=>hit.mobileSourceRedirect&&hit.mobileSourceEffectId==='123');
            const redirectVictim=redirectedHit&&octagramBattle.p.find(unit=>unit.slot===redirectedHit.slot);
            checks.mobileSourceOctagramNativeRedirect=octagramSourceEvent?.skill===octagram123.skill.name&&octagramSourceEvent?.mode==='skill'&&
              protectedAlly&&expectedOctagramAllies.length===1&&expectedOctagramAllies[0]===protectedAlly&&protectedAppliedTurns===octagram123.app.turns&&protectedAlly.hp===1000000000000&&
              blockedHit?.amount===0&&!!redirectedHit&&redirectedHit.amount>0&&redirectedHit.amount===redirectedHit.mobileSourceRedirectAmount&&
              redirectVictim?.hp===playerHpBefore[redirectVictim.slot]-redirectedHit.amount&&
              !protectedAlly.effects.some(effect=>effect.mobileSource?.sourceEffectId==='123')&&octagramHitEvent.description.includes('Bát Quái chuyển');
            checks.mobileSourceOctagramTargetPolicy=octagram123.app.scope==='lowest-ally'&&expectedOctagramAllies.length===1&&
              expectedOctagramAllies[0]===protectedAlly&&enemyHpBefore.length===octagramBattle.e.length;
            checks.mobileSourceOctagramDiagnostics={sample:{mapId:octagram123.mapId,npcId:octagram123.npcId,skill:octagram123.skill,app:octagram123.app},
              octagramSourceEvent,protected:{slot:protectedAlly?.slot,turns:protectedAppliedTurns,hp:protectedAlly?.hp},
              octagramHitEvent:{actor:octagramHitEvent?.actor,mode:octagramHitEvent?.mode,description:octagramHitEvent?.description,hits:octagramHitEvent?.hits},
              redirectVictim:{slot:redirectVictim?.slot,hp:redirectVictim?.hp},playerHpBefore};
          }else {checks.mobileSourceOctagramNativeRedirect=false;checks.mobileSourceOctagramTargetPolicy=false;
            checks.mobileSourceOctagramDiagnostics={battle:!!octagramBattle,caster:!!octagramCaster,sample:octagram123};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const revivalBattle=launchStatusProbe(revival152,true),revivalCaster=revivalBattle?.e?.find(unit=>unit.slot===revival152?.slot);
          if(revivalBattle&&revivalCaster){
            for(const unit of [...revivalBattle.p,...revivalBattle.e]){unit.hp=unit.maxHp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const revivalApplication=revivalCaster.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='152');
            if(revivalApplication)revivalApplication.chance=1;
            revivalCaster.morale=100;q.perform(revivalCaster);
            const revivalSourceEvent=revivalBattle.events.at(-1),revivalTarget=[...revivalBattle.p,...revivalBattle.e].find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='152'));
            const revivalStatus=revivalTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='152'),revivalInitialStacks=revivalStatus?.stacks;
            const revivalProbe={team:'p',slot:8,hp:500,maxHp:1000,alive:true,effects:[]};
            const revivalStackFirst=c.applyMobileSourceStatus(revivalProbe,revival152.app),revivalStackSecond=c.applyMobileSourceStatus(revivalProbe,revival152.app);
            const revivalExpectedStacks=revival152.app.values.stackCount*2;
            let revivalHpBefore=0,revivalDamageHit=null,revivalHealHit=null,revivalActionEvent=null;
            if(revivalTarget){
              const revivalTeam=revivalTarget.team==='p'?revivalBattle.p:revivalBattle.e,attackerTeam=revivalTarget.team==='p'?revivalBattle.e:revivalBattle.p;
              for(const unit of revivalTeam)if(unit!==revivalTarget)unit.hp=0;
              revivalTarget.hp=revivalTarget.maxHp/2;revivalTarget.def=revivalTarget.tdef=revivalTarget.mdef=0;
              const revivalAttacker=attackerTeam.find(unit=>unit.hp>0);
              if(revivalAttacker){revivalAttacker.morale=40;revivalAttacker.atk=revivalAttacker.catk=revivalAttacker.matk=1000000000;
                revivalHpBefore=revivalTarget.hp;q.perform(revivalAttacker);revivalActionEvent=revivalBattle.events.at(-1);
                revivalDamageHit=revivalActionEvent?.hits?.find(hit=>hit.team===revivalTarget.team&&hit.slot===revivalTarget.slot&&hit.amount>0&&!hit.heal);
                revivalHealHit=revivalActionEvent?.hits?.find(hit=>hit.team===revivalTarget.team&&hit.slot===revivalTarget.slot&&hit.mobileSourceRevival&&hit.heal);}
            }
            const revivalRemaining=revivalTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='152')?.stacks||0;
            checks.mobileSourceRevivalNativeCombat=revivalSourceEvent?.skill===revival152.skill.name&&revivalSourceEvent?.mode==='skill'&&
              revivalTarget&&revivalInitialStacks===revival152.app.values.stackCount&&revivalDamageHit?.amount>0&&revivalHealHit?.amount===revival152.app.values.healPerConsumedStack&&
              revivalTarget.hp===revivalHpBefore-revivalDamageHit.amount+revivalHealHit.amount&&revivalRemaining===Math.max(0,revivalInitialStacks-1)&&
              revivalActionEvent?.description?.includes('Hồi Xuân hồi quân');
            checks.mobileSourceRevivalStacking=revivalStackFirst&&revivalStackSecond&&revivalProbe.effects[0]?.stacks===revivalExpectedStacks&&
              revivalProbe.effects[0]?.mobileSource?.dispelPolicy==='unknown'&&revival152.app.stackingClassification==='SIMULATED_ADDITIVE_STACKS_CAP_99';
            checks.mobileSourceRevivalDiagnostics={sample:{mapId:revival152.mapId,npcId:revival152.npcId,skill:revival152.skill,app:revival152.app},
              revivalSourceEvent,revivalInitialStacks,revivalDamageHit,revivalHealHit,revivalHpBefore,revivalHpAfter:revivalTarget?.hp,revivalRemaining,
              revivalActionEvent:{actor:revivalActionEvent?.actor,mode:revivalActionEvent?.mode,description:revivalActionEvent?.description}};
          }else {checks.mobileSourceRevivalNativeCombat=false;checks.mobileSourceRevivalStacking=false;
            checks.mobileSourceRevivalDiagnostics={battle:!!revivalBattle,caster:!!revivalCaster,sample:revival152};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const silenceBattle=launchStatusProbe(silence184),silenceCaster=silenceBattle?.e?.find(unit=>unit.slot===silence184?.slot);
          if(silenceBattle&&silenceCaster){
            for(const unit of silenceBattle.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}
            silenceCaster.morale=100;q.perform(silenceCaster);
            const sourceEvent=silenceBattle.events.at(-1),silencedTarget=silenceBattle.p.find(unit=>unit.hp>0&&unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='184'));
            if(silencedTarget){silencedTarget.morale=100;q.perform(silencedTarget);const targetEvent=silenceBattle.events.at(-1);
              checks.mobileSourceSilenceInNativeCombat=sourceEvent?.skill===silence184.skill.name&&sourceEvent?.mode==='skill'&&
                targetEvent?.actor===silencedTarget.name&&targetEvent?.mode==='normal'&&
                silencedTarget.effects.some(effect=>effect.mobileSource?.sourceEffectId==='184'&&effect.turns===silence184.app.turns);
              checks.mobileSourceSilenceDiagnostics={sample:{mapId:silence184.mapId,npcId:silence184.npcId,npcIndex:silence184.npcIndex,slot:silence184.slot,skill:silence184.skill,app:silence184.app},sourceEvent,target:{name:silencedTarget.name,morale:silencedTarget.morale,effects:silencedTarget.effects}};
            }else {checks.mobileSourceSilenceInNativeCombat=false;checks.mobileSourceSilenceDiagnostics={sourceEvent,sample:{npcId:silence184.npcId,slot:silence184.slot,skill:silence184.skill,app:silence184.app},players:silenceBattle.p.map(unit=>({name:unit.name,hp:unit.hp,effects:unit.effects}))};}
          }else {checks.mobileSourceSilenceInNativeCombat=false;checks.mobileSourceSilenceDiagnostics={battle:!!silenceBattle,caster:!!silenceCaster,sample:silence184};}
          q.closeBattle('city');
          function compareSourceDefense(battleState,attacker,target,sourceId,kind,attackField,guardField){
            const plain=structuredClone(target),reduced=structuredClone(target),sourceActor=structuredClone(attacker);
            plain.effects=plain.effects.filter(effect=>effect.mobileSource?.sourceEffectId!==sourceId);
            sourceActor[attackField]=1000000;sourceActor.crit=0;
            for(const unit of [plain,reduced]){unit[guardField]=1000000;unit.hp=unit.maxHp=100000000;unit.alive=true;}
            const seed=battleState.seed;battleState.seed=123456;const plainHit=c.p2Hit(sourceActor,plain,kind,1);
            battleState.seed=123456;const reducedHit=c.p2Hit(sourceActor,reduced,kind,1);battleState.seed=seed;
            return {plain:plainHit?.amount||0,reduced:reducedHit?.amount||0};
          }
          const cb=launchStatusProbe(controlProbe),ca=cb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Cường Tập');
          if(cb&&ca){const app=ca.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='2');app.chance=1;ca.morale=100;q.perform(ca);
            const event=cb.events.at(-1),hit=event?.hits?.find(row=>row.team==='p'),target=hit&&cb.p.find(unit=>unit.slot===hit.slot),control=target?.effects.find(effect=>effect.kind==='mobile-source-control');
            checks.mobileSourceControlInNativeCombat=event?.skill==='Cường Tập'&&!!control&&control.turns===1&&control.mobileSource?.sourceEffectId==='2'&&c.p2StatusValue(control,'skipActionChance')===1;
            if(target){target.morale=0;q.perform(target);checks.mobileSourceControlExpires=cb.events.at(-1)?.mode==='stunned'&&!target.effects.some(effect=>effect.kind==='mobile-source-control');}
            else checks.mobileSourceControlExpires=false;
          }else {checks.mobileSourceControlInNativeCombat=false;checks.mobileSourceControlExpires=false;}
          q.closeBattle('city');
          q.setGame(beforeStatusProbe);
          const paralyzeBattle=launchStatusProbe(controlProbe,true),paralyzeCaster=paralyzeBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Cường Tập');
          if(paralyzeBattle&&paralyzeCaster){
            for(const unit of [...paralyzeBattle.p,...paralyzeBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            const nativeStunDescriptor={...structuredClone(paralyzeCaster.nlCDescriptor),sourceApplications:[{...structuredClone(paralyzeApp),chance:1}]};
            paralyzeCaster.nlCDescriptor=nativeStunDescriptor;
            paralyzeCaster.morale=Math.max(500,Number(paralyzeCaster.nlSourceMoraleCap)||130);q.perform(paralyzeCaster);
            const stunCast=paralyzeBattle.events.at(-1),stunnedTarget=paralyzeBattle.p.find(unit=>unit.hp>0&&unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='86')),
              appliedStatus=stunnedTarget?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='86'),castSnapshotStatus=stunCast?.state?.p?.find(unit=>unit.slot===stunnedTarget?.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='86');
            let skippedAction=null,skipSnapshotStatus=null;
            if(stunnedTarget){stunnedTarget.morale=0;q.perform(stunnedTarget);skippedAction=paralyzeBattle.events.at(-1);
              skipSnapshotStatus=skippedAction?.state?.p?.find(unit=>unit.slot===stunnedTarget.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='86');}
            checks.mobileSourceParalyzeNativeP2=stunCast?.skill==='Cường Tập'&&stunCast?.mode==='skill'&&
              (stunCast.hits||[]).some(hit=>hit.team==='p'&&hit.slot===stunnedTarget?.slot)&&appliedStatus?.kind==='mobile-source-stun'&&
              appliedStatus?.turns===3&&castSnapshotStatus?.turns===3&&skippedAction?.actor===stunnedTarget?.name&&skippedAction?.mode==='stunned'&&
              !(skippedAction?.hits||[]).some(hit=>hit.amount>0)&&stunnedTarget.effects.some(effect=>effect.mobileSource?.sourceEffectId==='86'&&effect.turns===3)&&
              skipSnapshotStatus?.turns===3;
            checks.mobileSourceParalyzeNativeDiagnostics={sample:{npcId:controlProbe.npcId,skill:paralyzeSourceSkill.name,app:paralyzeApp},
              stunCast:{skill:stunCast?.skill,mode:stunCast?.mode,hits:stunCast?.hits?.map(hit=>({team:hit.team,slot:hit.slot,amount:hit.amount}))},
              target:stunnedTarget&&{name:stunnedTarget.name,slot:stunnedTarget.slot,status:appliedStatus},castSnapshotStatus,
              skippedAction:skippedAction&&{actor:skippedAction.actor,mode:skippedAction.mode,hits:skippedAction.hits},skipSnapshotStatus};
          }else {checks.mobileSourceParalyzeNativeP2=false;checks.mobileSourceParalyzeNativeDiagnostics={battle:!!paralyzeBattle,caster:!!paralyzeCaster,skill:paralyzeSourceSkill.name};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const huyetCucBattle=launchStatusProbe(huyetCucProbe,true),huyetCucCaster=huyetCucBattle?.e?.find(unit=>unit.slot===huyetCucProbe?.slot&&unit.nlMobileSource?.sourceSkillName===huyetCucProbe?.skill?.name);
          if(huyetCucBattle&&huyetCucCaster){
            for(const unit of [...huyetCucBattle.p,...huyetCucBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            huyetCucCaster.nlCDescriptor={...structuredClone(huyetCucCaster.nlCDescriptor),sourceApplications:[{...structuredClone(huyetCucApp),chance:1}]};
            huyetCucCaster.morale=Math.max(500,Number(huyetCucCaster.nlSourceMoraleCap)||130);q.perform(huyetCucCaster);
            const cast=huyetCucBattle.events.at(-1),target=huyetCucBattle.p.find(unit=>unit.hp>0&&unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='105')),
              status=target?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='105'),snapshotStatus=cast?.state?.p?.find(unit=>unit.slot===target?.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='105'),
              cleanse=target?c.mobileBookCleanse(target,10):null;
            checks.mobileSourceHuyetCucNativeApplication=cast?.skill===huyetCucProbe?.skill?.name&&!!target&&status?.turns===2&&
              status.mobileSource?.dispelPolicy==='undispellable'&&snapshotStatus?.turns===2&&snapshotStatus.mobileSource?.sourceEffectId==='105'&&
              cleanse===0&&target.effects.some(effect=>effect.mobileSource?.sourceEffectId==='105'&&effect.turns===2);
            checks.mobileSourceHuyetCucNativeDiagnostics={event:cast&&{skill:cast.skill,description:cast.description,hits:cast.hits},
              target:target&&{name:target.name,slot:target.slot,status},snapshotStatus,cleanse};
          }else {checks.mobileSourceHuyetCucNativeApplication=false;checks.mobileSourceHuyetCucNativeDiagnostics={battle:!!huyetCucBattle,caster:!!huyetCucCaster,probe:huyetCucProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const thiHuyetBattle=launchStatusProbe(thiHuyetProbe,true),thiHuyetCaster=thiHuyetBattle?.e?.find(unit=>unit.slot===thiHuyetProbe?.slot&&unit.nlMobileSource?.sourceSkillName===thiHuyetProbe?.skill?.name);
          if(thiHuyetBattle&&thiHuyetCaster){
            for(const unit of [...thiHuyetBattle.p,...thiHuyetBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            thiHuyetCaster.nlCDescriptor={...structuredClone(thiHuyetCaster.nlCDescriptor),sourceApplications:[{...structuredClone(thiHuyetApp),chance:1}]};
            thiHuyetCaster.morale=Math.max(500,Number(thiHuyetCaster.nlSourceMoraleCap)||130);q.perform(thiHuyetCaster);
            const cast=thiHuyetBattle.events.at(-1),status=thiHuyetCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='118'),
              castSnapshot=cast?.state?.e?.find(unit=>unit.slot===thiHuyetCaster.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='118'),
              dispel=c.mobileBookDispel(thiHuyetCaster,10);
            for(const unit of thiHuyetBattle.p){unit.hp=Math.floor(unit.maxHp*.8);unit.alive=true;}
            thiHuyetCaster.morale=0;q.perform(thiHuyetCaster);
            const aboveEvent=thiHuyetBattle.events.at(-1),aboveFury=thiHuyetCaster.effects.some(effect=>effect.mobileSource?.sourceEffectId==='119');
            for(const unit of thiHuyetBattle.p){unit.hp=Math.floor(unit.maxHp*.7);unit.alive=true;}
            thiHuyetCaster.morale=0;q.perform(thiHuyetCaster);
            const belowEvent=thiHuyetBattle.events.at(-1),belowFury=thiHuyetCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='119'),
              belowSnapshot=belowEvent?.state?.e?.find(unit=>unit.slot===thiHuyetCaster.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='119'),
              below75Lien=thiHuyetCaster.effects.some(effect=>effect.kind==='mobile-source-lien-chien');
            for(const unit of thiHuyetBattle.p){unit.hp=Math.floor(unit.maxHp*.49);unit.alive=true;}
            thiHuyetCaster.morale=0;q.perform(thiHuyetCaster);
            const lowerEvent=thiHuyetBattle.events.at(-1),lowerTrigger=lowerEvent?.mobileSourceThiHuyetTriggers?.find(row=>row.linkedCombatThreshold),
              lowerLienStatus=thiHuyetCaster.effects.find(effect=>effect.kind==='mobile-source-lien-chien'),
              lowerLienSnapshot=lowerEvent?.state?.e?.find(unit=>unit.slot===thiHuyetCaster.slot)?.effects?.find(effect=>effect.kind==='mobile-source-lien-chien');
            const furyActor=structuredClone(thiHuyetCaster),plainActor=structuredClone(thiHuyetCaster),plainTarget=structuredClone(thiHuyetBattle.p[0]),
              plainOutTarget=structuredClone(thiHuyetBattle.p[0]),incomingPlainTarget=structuredClone(thiHuyetBattle.p[0]),furyTarget=structuredClone(thiHuyetBattle.p[0]),
              lianActor=structuredClone(thiHuyetCaster),noLianActor=structuredClone(thiHuyetCaster),lianTarget=structuredClone(thiHuyetBattle.p[0]),noLianTarget=structuredClone(thiHuyetBattle.p[0]);
            if(belowFury)furyTarget.effects.push(structuredClone(belowFury));
            for(const actor of [plainActor,lianActor,noLianActor])actor.effects=actor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='119');
            for(const actor of [furyActor,plainActor])actor.effects=actor.effects.filter(effect=>effect.mobileSource?.sourceRelationshipId!=='nlew-rel-063');
            noLianActor.effects=noLianActor.effects.filter(effect=>effect.mobileSource?.sourceRelationshipId!=='nlew-rel-063');
            for(const unit of [plainTarget,plainOutTarget,incomingPlainTarget])unit.effects=unit.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='119');
            for(const unit of [furyActor,plainActor,lianActor,noLianActor]){unit.hp=unit.maxHp=1000000000000;unit.atk=unit.catk=unit.matk=1000000;unit.crit=0;}
            for(const unit of [plainTarget,plainOutTarget,incomingPlainTarget,furyTarget,lianTarget,noLianTarget]){unit.hp=unit.maxHp=1000000000000;unit.def=unit.tdef=unit.mdef=0;unit.alive=true;}
            const priorFurySeed=thiHuyetBattle.seed;thiHuyetBattle.seed=1357911;const furyOut=c.p2Hit(structuredClone(furyActor),plainTarget,'physical',1);
            thiHuyetBattle.seed=1357911;const plainOut=c.p2Hit(structuredClone(plainActor),plainOutTarget,'physical',1);
            thiHuyetBattle.seed=1357911;const incomingFury=c.p2Hit(structuredClone(plainActor),furyTarget,'physical',1);
            thiHuyetBattle.seed=1357911;const incomingPlain=c.p2Hit(structuredClone(plainActor),incomingPlainTarget,'physical',1);
            thiHuyetBattle.seed=1357911;const lianOut=c.p2Hit(structuredClone(lianActor),lianTarget,'physical',1);
            thiHuyetBattle.seed=1357911;const noLianOut=c.p2Hit(structuredClone(noLianActor),noLianTarget,'physical',1);thiHuyetBattle.seed=priorFurySeed;
            const furyActorStatus=thiHuyetCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='119');
            checks.mobileSourceThiHuyetNativeP2=cast?.skill===thiHuyetProbe?.skill?.name&&status?.turns===3&&status.mobileSource?.dispelPolicy==='undispellable'&&
              castSnapshot?.turns===3&&dispel===0&&thiHuyetCaster.effects.some(effect=>effect.mobileSource?.sourceEffectId==='118'&&effect.turns===3)&&
              !aboveFury&&!(aboveEvent?.mobileSourceThiHuyetTriggers||[]).length&&belowFury?.turns===30&&belowFury.mobileSource?.sourceEffectId==='119'&&
              !below75Lien&&
              belowFury.mobileSourceValues?.outgoingDamageMultiplier===1.1&&belowFury.mobileSourceValues?.incomingDamageMultiplier===1.1&&
              belowEvent?.mobileSourceThiHuyetTriggers?.some(row=>row.sourceEffectId==='118'&&row.resultSourceEffectId==='119'&&row.targetTroopRatioBefore===.7)&&
              belowSnapshot?.turns===30&&lowerTrigger?.targetTroopRatioBefore===.49&&lowerTrigger?.lianChienApplied===true&&
              lowerTrigger?.lianChienSourceRelationshipId==='nlew-rel-063'&&lowerTrigger?.lianChienOutgoingDamageMultiplier===1.15&&
              lowerLienStatus?.turns===30&&lowerLienStatus.mobileSource?.sourceEffectId===null&&lowerLienStatus.mobileSource?.sourceRelationshipId==='nlew-rel-063'&&
              lowerLienStatus.mobileSourceValues?.outgoingDamageMultiplier===1.15&&lowerLienSnapshot?.mobileSourceValues?.outgoingDamageMultiplier===1.15&&
              lowerTrigger?.unresolvedMechanics?.includes('SOURCE_LIAN_ZHAN_EFFECT_ID_UNPUBLISHED')&&lowerTrigger?.unresolvedMechanics?.includes('SOURCE_LIAN_ZHAN_DAMAGE_VALUE_UNPUBLISHED')&&
              thiHuyetCaster.effects.filter(effect=>effect.mobileSource?.sourceEffectId==='119').length===1&&
              thiHuyetCaster.effects.filter(effect=>effect.mobileSource?.sourceRelationshipId==='nlew-rel-063').length===1&&
              lowerEvent?.description?.includes('SIMULATED')&&lowerEvent?.description?.includes('+15%')&&
              furyOut?.amount>plainOut?.amount&&incomingFury?.amount>incomingPlain?.amount&&
              lianOut?.amount>noLianOut?.amount&&Math.abs(furyOut.amount-Math.floor(plainOut.amount*1.1))<=1&&
              Math.abs(lianOut.amount-Math.floor(noLianOut.amount*1.15))<=1&&Math.abs(incomingFury.amount-Math.floor(incomingPlain.amount*1.1))<=1&&
              furyActorStatus?.mobileSourceValues?.outgoingDamageMultiplier===1.1;
            checks.mobileSourceThiHuyetNativeDiagnostics={cast:{skill:cast?.skill,status,snapshot:castSnapshot,dispel},
              aboveThreshold:{triggerCount:aboveEvent?.mobileSourceThiHuyetTriggers?.length||0,unexpectedFury:aboveFury},
              below75:{event:belowEvent&&{description:belowEvent.description,triggers:belowEvent.mobileSourceThiHuyetTriggers},status:belowFury,snapshot:belowSnapshot},
              below50:{trigger:lowerTrigger,status:lowerLienStatus,snapshot:lowerLienSnapshot,description:lowerEvent?.description},
              damage:{furyOut:furyOut?.amount,plainOut:plainOut?.amount,incomingFury:incomingFury?.amount,incomingPlain:incomingPlain?.amount,
                lianOut:lianOut?.amount,noLianOut:noLianOut?.amount,actorFuryCount:furyActor.effects.filter(effect=>effect.kind==='mobile-source-fury').length,
                targetFuryCount:furyTarget.effects.filter(effect=>effect.kind==='mobile-source-fury').length}};
          }else {checks.mobileSourceThiHuyetNativeP2=false;checks.mobileSourceThiHuyetNativeDiagnostics={battle:!!thiHuyetBattle,caster:!!thiHuyetCaster,probe:thiHuyetProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const gb=launchStatusProbe(guardProbe),ga=gb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Thủ Hộ');
          if(gb&&ga){const app=ga.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='4');app.chance=1;ga.morale=100;q.perform(ga);
            const guarded=gb.e.filter(unit=>unit.effects.some(effect=>effect.kind==='mobile-source-incoming')),
              defender=guarded[0],status=defender?.effects.find(effect=>effect.kind==='mobile-source-incoming'),attacker=gb.p[0];
            const oldRandom=window.p2Random,plain=defender&&structuredClone(defender),shielded=defender&&structuredClone(defender);window.p2Random=()=>.5;
            if(plain&&shielded){attacker.atk=1000000;plain.effects=plain.effects.filter(effect=>effect.kind!=='mobile-source-incoming');plain.hp=plain.maxHp;shielded.hp=shielded.maxHp;
              const plainHit=c.p2Hit(attacker,plain,'physical',1),guardedHit=c.p2Hit(attacker,shielded,'physical',1);
              checks.mobileSourceGuardInNativeCombat=guarded.length===gb.e.filter(unit=>unit.hp>0).length&&c.p2StatusFactor(defender,'incomingDamageMultiplier')===.65&&status?.mobileSource?.sourceEffectId==='4'&&guardedHit.amount<plainHit.amount;
            }else checks.mobileSourceGuardInNativeCombat=false;
            window.p2Random=oldRandom;
          }else checks.mobileSourceGuardInNativeCombat=false;
          q.closeBattle('city');
          const fb=launchStatusProbe(noBuffProbe),fa=fb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Bách Lý Truy Hồn');
          if(fb&&fa){const app=fa.nlCDescriptor.sourceApplications.find(row=>row.sourceId==='77');app.chance=1;fa.morale=100;
            for(const unit of fb.p){unit.hp=unit.maxHp=100000000;unit.alive=true;c.p2Status(unit,'mobile-source-incoming',2);}
            const priorHit=fb.events.length;q.perform(fa);const ev=fb.events.at(-1),hit=ev?.hits?.find(row=>row.team==='p'),target=hit&&fb.p.find(unit=>unit.slot===hit.slot);
            const status=target?.effects.find(effect=>effect.kind==='mobile-source-no-buffs');
            checks.mobileSourceNoBuffInNativeCombat=ev?.actor===fa.name&&fb.events.length===priorHit+1&&!!status&&status.turns===5&&
              status.mobileSource?.sourceEffectId==='77'&&target.effects.some(effect=>effect.kind==='mobile-source-incoming')&&
              !c.p2Status(target,'mobile-source-attack-up',2)&&fa.morale===130&&ev.hits.some(row=>row.slot===target.slot&&row.team==='p')&&
              fa.effects.some(effect=>effect.mobileSource?.sourceEffectId==='5'&&effect.turns===3)&&
              fa.effects.some(effect=>effect.mobileSource?.sourceEffectId==='49'&&effect.turns===3&&c.p2StatusValue(effect,'outgoingDamageMultiplier')===1.15);
            const plainTarget=structuredClone(target),plainActor=structuredClone(fa);
            plainActor.effects=plainActor.effects.filter(effect=>!['5','49'].includes(effect.mobileSource?.sourceEffectId));
            plainActor.crit=0;
            const sourceBuffHits=Array.from({length:16},()=>c.p2Hit(fa,structuredClone(target),'physical',1)),plainHit=c.p2Hit(plainActor,plainTarget,'physical',1);
            checks.mobileSourceCriticalInNativeCombat=sourceBuffHits.some(hit=>hit.crit)&&!plainHit.crit;
            checks.mobileSourceAttackIncreaseInNativeCombat=Math.abs(c.p2StatusFactor(fa,'outgoingDamageMultiplier')-1.15)<1e-9;
            checks.mobileSourceCriticalCombatDiagnostics={sourceCrits:sourceBuffHits.filter(hit=>hit.crit).length,sourceAmount:sourceBuffHits[0]?.amount,plain:{crit:plainHit.crit,amount:plainHit.amount},
              sourceCrit:fa.crit,critBonus:fa.effects.find(effect=>effect.mobileSource?.sourceEffectId==='5')?.mobileSourceValues?.criticalChanceAdd,
              sourceAttack:c.p2StatusFactor(fa,'outgoingDamageMultiplier')};
            const attackStack=fa.effects.find(effect=>effect.mobileSource?.sourceEffectId==='49');
            checks.mobileSourceStackingAdapter=!!attackStack&&c.p2Status(fa,attackStack.kind,3)&&attackStack.stacks===2&&
              Math.abs(c.p2StatusValue(attackStack,'outgoingDamageMultiplier')-1.3)<1e-9;
            checks.mobileSourceNoBuffCombatDiagnostics={npcId:noBuffProbe.npcId,skill:fa.nlMobileSource?.sourceSkillName,morale:fa.morale,
              apps:fa.nlCDescriptor.sourceApplications,event:{actor:ev.actor,kind:ev.kind,mode:ev.mode,hits:ev.hits},
              target:target?{hp:target.hp,effects:target.effects}:null};
          }else checks.mobileSourceNoBuffInNativeCombat=false;
          q.closeBattle('city');
          const db=launchStatusProbe(defenseProbe),da=db?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Chấn Kích');
          if(db&&da){for(const unit of db.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}da.morale=100;q.perform(da);
            const defenseEvent=db.events.at(-1),affected=db.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='18')),
              physicalTarget=affected[0],physicalCompare=physicalTarget&&compareSourceDefense(db,da,physicalTarget,'18','physical','atk','def'),
              magicCompare=physicalTarget&&compareSourceDefense(db,da,physicalTarget,'18','magic','matk','mdef');
            checks.mobileSourceDefenseInNativeCombat=defenseEvent?.skill==='Chấn Kích'&&affected.length===db.p.filter(unit=>unit.hp>0).length&&
              affected.every(unit=>unit.effects.find(effect=>effect.mobileSource?.sourceEffectId==='18')?.turns===3&&
                unit.effects.find(effect=>effect.mobileSource?.sourceEffectId==='18')?.mobileSourceValues?.incomingPhysicalDefenseMultiplier===.5)&&
              physicalCompare?.reduced>physicalCompare?.plain&&magicCompare?.reduced===magicCompare?.plain;
          }else checks.mobileSourceDefenseInNativeCombat=false;
          q.closeBattle('city');
          const mb=launchStatusProbe(magicDefenseProbe),ma=mb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Đãng Bình');
          if(mb&&ma){for(const unit of mb.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}ma.morale=100;q.perform(ma);
            const event=mb.events.at(-1),hit=event?.hits?.find(row=>row.team==='p'),target=hit&&mb.p.find(unit=>unit.slot===hit.slot),status=target?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='19'),
              magicCompare=target&&compareSourceDefense(mb,ma,target,'19','tactic','catk','tdef'),physicalCompare=target&&compareSourceDefense(mb,ma,target,'19','physical','atk','def');
            checks.mobileSourceMagicDefenseInNativeCombat=event?.skill==='Đãng Bình'&&!!status&&status.turns===2&&status.mobileSourceValues?.incomingTacticDefenseMultiplier===.75&&
              magicCompare?.reduced>magicCompare?.plain&&physicalCompare?.reduced===physicalCompare?.plain;
          }else checks.mobileSourceMagicDefenseInNativeCombat=false;
          q.closeBattle('city');
          const tacticBattle=launchStatusProbe(tacticDefenseProbe),ta=tacticBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Long Tức');
          if(tacticBattle&&ta){for(const unit of tacticBattle.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}ta.morale=100;q.perform(ta);
            const event=tacticBattle.events.at(-1),hit=event?.hits?.find(row=>row.team==='p'),target=hit&&tacticBattle.p.find(unit=>unit.slot===hit.slot),status=target?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='20'),
              tacticCompare=target&&compareSourceDefense(tacticBattle,ta,target,'20','magic','matk','mdef'),magicCompare=target&&compareSourceDefense(tacticBattle,ta,target,'20','tactic','catk','tdef');
            checks.mobileSourceTacticDefenseInNativeCombat=event?.skill==='Long Tức'&&event?.kind==='magic'&&!!status&&status.turns===2&&
              status.mobileSourceValues?.incomingMagicDefenseMultiplier===.6&&tacticCompare?.reduced>tacticCompare?.plain&&magicCompare?.reduced===magicCompare?.plain;
          }else checks.mobileSourceTacticDefenseInNativeCombat=false;
          q.closeBattle('city');
          const healBattle=launchStatusProbe(healingReductionProbe),healActor=healBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Tru Tâm');
          if(healBattle&&healActor){for(const unit of healBattle.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}healActor.matk=1000000;healActor.morale=100;q.perform(healActor);
            const event=healBattle.events.at(-1),hit=event?.hits?.find(row=>row.team==='p'),target=hit&&healBattle.p.find(unit=>unit.slot===hit.slot),status=target?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='30');
            if(target){const plain=structuredClone(target);plain.effects=plain.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='30');
              plain.hp=0;target.hp=0;const fullHeal=c.p2Heal(healActor,plain,1),reducedHeal=c.p2Heal(healActor,target,1);
              checks.mobileSourceHealingReductionInNativeCombat=event?.skill==='Tru Tâm'&&!!status&&status.turns===2&&status.mobileSourceValues?.incomingHealingMultiplier===.5&&
                fullHeal.amount>0&&reducedHeal.amount===Math.round(fullHeal.amount*.5);
            }else checks.mobileSourceHealingReductionInNativeCombat=false;
          }else checks.mobileSourceHealingReductionInNativeCombat=false;
          q.closeBattle('city');
          const lifeBattle=launchStatusProbe(lifestealProbe),lifeActor=lifeBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Thị Chiến');
          if(lifeBattle&&lifeActor){for(const unit of lifeBattle.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}lifeActor.morale=100;q.perform(lifeActor);
            const status=lifeActor.effects.find(effect=>effect.mobileSource?.sourceEffectId==='31');lifeActor.hp=lifeActor.maxHp-500000;
            const hit=c.p2Hit(lifeActor,lifeBattle.p[0],'physical',1),healed=lifeActor.hp-(lifeActor.maxHp-500000),expected=Math.min(500000,Math.floor(hit.amount*.2));
            checks.mobileSourceLifestealInNativeCombat=!!status&&status.turns===3&&status.mobileSourceValues?.lifestealDamageMultiplier===.2&&
              hit.amount>0&&healed===expected&&hit.mobileSourceHealing===expected;
          }else checks.mobileSourceLifestealInNativeCombat=false;
          q.closeBattle('city');
          const shieldBattle=launchStatusProbe(shieldProbe),shieldActor=shieldBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Bích Lũy');
          if(shieldBattle&&shieldActor){for(const unit of shieldBattle.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}
            const shieldApp=shieldActor.nlCDescriptor.sourceApplications.find(app=>app.sourceId==='37');if(shieldApp)shieldApp.chance=1;
            shieldActor.morale=100;q.perform(shieldActor);const shielded=shieldBattle.e.find(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='37')),
              status=shielded?.effects.find(effect=>effect.mobileSource?.sourceEffectId==='37'),attacker=shieldBattle.p[0],
              allLivingShieldedBeforeHit=shieldBattle.e.filter(unit=>unit.hp>0).every(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='37'));attacker.atk=1000000;
            if(shielded&&status){const before=shielded.hp,blocked=c.p2Hit(attacker,shielded,'physical',1),afterBlock=shielded.hp,nextHit=c.p2Hit(attacker,shielded,'physical',1);
              checks.mobileSourceOneHitShieldInNativeCombat=allLivingShieldedBeforeHit&&
                status.turns===2&&blocked.mobileSourceShieldBlocked===true&&blocked.amount===0&&afterBlock===before&&
                !shielded.effects.some(effect=>effect.mobileSource?.sourceEffectId==='37')&&nextHit.amount>0&&shielded.hp<before;
            }else checks.mobileSourceOneHitShieldInNativeCombat=false;
          }else checks.mobileSourceOneHitShieldInNativeCombat=false;
          q.closeBattle('city');
          const pb=launchStatusProbe(purificationProbe),pa=pb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Long Uy');
          if(pb&&pa){
            for(const unit of pb.p){unit.hp=unit.maxHp=100000000;unit.alive=true;unit.effects=[];c.p2Status(unit,'mobile-source-incoming',8);c.p2Status(unit,'mobile-source-attack-up',8);}
            const oldRandom=window.p2Random;pa.morale=100;q.perform(pa);
            const firstEvent=pb.events.at(-1),purification=pa.effects.find(effect=>effect.mobileSource?.sourceEffectId==='46');
            pa.morale=100;q.perform(pa);const secondEvent=pb.events.at(-1);
            const plainActor=structuredClone(pa),buffedActor=structuredClone(pa),plainTarget=structuredClone(pb.p[0]);
            plainActor.effects=plainActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='46');plainActor.crit=buffedActor.crit=0;
            plainActor.matk=buffedActor.matk=1000000;
            plainActor.nlMobileSourceSkillAction=buffedActor.nlMobileSourceSkillAction=true;
            plainTarget.effects=[];c.p2Status(plainTarget,'mobile-source-incoming',8);c.p2Status(plainTarget,'mobile-source-attack-up',8);
            plainTarget.hp=plainTarget.maxHp=100000000;plainTarget.alive=true;plainTarget.mdef=0;
            const seed=pb.seed;pb.seed=123456;const plainHit=c.p2Hit(plainActor,plainTarget,'magic',1);
            const purifiedTarget=structuredClone(plainTarget);purifiedTarget.hp=purifiedTarget.maxHp=100000000;pb.seed=123456;
            const purifiedHit=c.p2Hit(buffedActor,purifiedTarget,'magic',1);pb.seed=seed;
            const plainDamage=plainHit?.amount||0,purifiedDamage=purifiedHit?.amount||0;
            checks.mobileSourcePurificationInNativeCombat=firstEvent?.skill==='Long Uy'&&secondEvent?.skill==='Long Uy'&&!!purification&&
              purification.turns>0&&purification.mobileSourceValues?.damageBonusPerBeneficialBuff===.2&&
              plainDamage>0&&purifiedDamage>plainDamage&&Math.abs(purifiedDamage/plainDamage-1.4)<.08;
            checks.mobileSourcePurificationDiagnostics={npcId:purificationProbe?.npcId,turns:purification?.turns,detail:purification?.mobileSource?.sourceDetail,
              firstHits:firstEvent?.hits,secondHits:secondEvent?.hits,plainMean:plainDamage,purifiedMean:purifiedDamage,
              buffCount:2,expectedMultiplier:1.4,observedMultiplier:plainDamage?purifiedDamage/plainDamage:null};
            window.p2Random=oldRandom;
          }else{checks.mobileSourcePurificationInNativeCombat=false;checks.mobileSourcePurificationDiagnostics={probe:purificationProbe,launched:!!pb,actor:!!pa};}
          q.closeBattle('city');
          const xb=launchStatusProbe(deathProbe),xa=xb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Tử Thần');
          if(xb&&xa){xa.morale=100;for(const unit of xb.p){unit.hp=unit.maxHp=100000000;unit.alive=true;}q.perform(xa);
            const deathEvent=xb.events.at(-1),deathHit=deathEvent?.hits?.find(row=>row.team==='p'),survivor=deathHit&&xb.p.find(unit=>unit.slot===deathHit.slot),control=survivor?.effects.find(effect=>effect.kind==='mobile-source-control');
            checks.mobileSourceConditionalControlInNativeCombat=deathEvent?.skill==='Tử Thần'&&survivor?.hp>0&&!!control&&control.turns===1&&
              control.mobileSource?.sourceEffectId==='2'&&xa.morale===63;
            checks.mobileSourceConditionalControlDiagnostics={skill:deathEvent?.skill,morale:xa.morale,branch:xa.nlCDescriptor?.sourceConditionalMorale,
              hit:deathHit,target:survivor?{hp:survivor.hp,effects:survivor.effects}:null};
          }else {checks.mobileSourceConditionalControlInNativeCombat=false;checks.mobileSourceConditionalControlDiagnostics={probe:deathProbe,descriptor:deathDescriptor};}
          q.closeBattle('city');
          const kb=launchStatusProbe(deathProbe),ka=kb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Tử Thần');
          if(kb&&ka){ka.morale=100;for(const unit of kb.p){unit.hp=1;unit.alive=true;}q.perform(ka);
            const killEvent=kb.events.at(-1),killHit=killEvent?.hits?.find(row=>row.team==='p'),victim=killHit&&kb.p.find(unit=>unit.slot===killHit.slot);
            checks.mobileSourceConditionalKillInNativeCombat=killEvent?.skill==='Tử Thần'&&victim?.hp===0&&
              !victim.effects.some(effect=>effect.kind==='mobile-source-control')&&ka.morale===130;
          }else checks.mobileSourceConditionalKillInNativeCombat=false;
          q.closeBattle('city');
          const moraleBattle=launchStatusProbe(moraleTickProbe,true),moraleCaster=moraleBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Ân Huệ Chi Vũ');
          if(moraleBattle&&moraleCaster){moraleCaster.morale=100;q.perform(moraleCaster);
            const sourceEvent=moraleBattle.events.at(-1),recipient=moraleBattle.e.find(unit=>unit!==moraleCaster&&unit.hp>0&&
              unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='171'));
            if(recipient){recipient.morale=50;q.perform(recipient);const tickEvent=moraleBattle.events.at(-1),status=recipient.effects.find(effect=>effect.mobileSource?.sourceEffectId==='171');
              checks.mobileSourceMoraleTickNative=sourceEvent?.skill==='Ân Huệ Chi Vũ'&&status?.mobileSourceValues?.moralePerTurn===5&&
                tickEvent?.actor===recipient.name&&tickEvent.description.includes('Phấn Chấn +5 sĩ khí')&&recipient.morale>=55&&
                tickEvent.state?.e?.find(unit=>unit.slot===recipient.slot)?.morale===recipient.morale;
              checks.mobileSourceMoraleTickDiagnostics={skill:sourceEvent?.skill,recipient:recipient.name,morale:recipient.morale,
                sourceDetail:status?.mobileSource?.sourceDetail,classification:status?.mobileSource?.formulaClassification,tickDescription:tickEvent?.description};
            }else{checks.mobileSourceMoraleTickNative=false;checks.mobileSourceMoraleTickDiagnostics={skill:sourceEvent?.skill,enemyUnits:moraleBattle.e.map(unit=>({name:unit.name,effects:unit.effects}))};}
          }else{checks.mobileSourceMoraleTickNative=false;checks.mobileSourceMoraleTickDiagnostics={probe:moraleTickProbe,launched:!!moraleBattle};}
          q.closeBattle('city');
          const vb=launchStatusProbe(physicalBuffProbe),va=vb?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Lợi Nhẫn');
          if(vb&&va){va.morale=100;q.perform(va);const vectorEvent=vb.events.at(-1),vectorStatuses=vb.e.flatMap(unit=>unit.effects.filter(effect=>effect.mobileSource?.sourceEffectId==='9'));
            const vectorStatus=va.effects.find(effect=>effect.mobileSource?.sourceEffectId==='9'),baseActor=structuredClone(va);
            va.atk=baseActor.atk=1000000;va.crit=baseActor.crit=0;baseActor.effects=baseActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='9');
            const testTarget=structuredClone(vb.p[0]);testTarget.hp=testTarget.maxHp=1000000000;testTarget.def=testTarget.tdef=testTarget.mdef=0;
            const buffedHit=c.p2Hit(va,structuredClone(testTarget),'physical',1),plainHit=c.p2Hit(baseActor,structuredClone(testTarget),'physical',1);
            checks.mobileSourceAttackVectorInNativeCombat=vectorEvent?.skill==='Lợi Nhẫn'&&vectorStatuses.length===vb.e.filter(unit=>unit.hp>0).length&&
              vectorStatus?.turns===2&&vectorStatus.mobileSourceValues?.physicalDamageMultiplier===1.25&&buffedHit.amount>plainHit.amount;
          }else checks.mobileSourceAttackVectorInNativeCombat=false;
          q.closeBattle('city');
          const dragonBattle=launchStatusProbe(dragonBuffProbe),dragonActor=dragonBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Chúa Lâm');
          if(dragonBattle&&dragonActor){dragonActor.morale=100;q.perform(dragonActor);const dragonEvent=dragonBattle.events.at(-1),dragonStatuses=dragonBattle.e.flatMap(unit=>unit.effects.filter(effect=>effect.mobileSource?.sourceEffectId==='70')),
              dragonStatus=dragonActor.effects.find(effect=>effect.mobileSource?.sourceEffectId==='70');
            checks.mobileSourceDragonBuffInNativeCombat=dragonEvent?.skill==='Chúa Lâm'&&dragonStatuses.length===dragonBattle.e.filter(unit=>unit.hp>0).length&&
              dragonStatus?.turns===2&&dragonStatus.mobileSourceValues?.outgoingDamageMultiplier===1.2&&c.p2StatusFactor(dragonActor,'outgoingDamageMultiplier')===1.2;
          }else checks.mobileSourceDragonBuffInNativeCombat=false;
          q.closeBattle('city');
          const allDefenseBattle=launchStatusProbe(allDefenseProbe),allDefenseActor=allDefenseBattle?.e?.find(unit=>unit.nlMobileSource?.sourceSkillName==='Đoạn Lương Phá Trận');
          if(allDefenseBattle&&allDefenseActor){allDefenseActor.morale=100;q.perform(allDefenseActor);const defenseEvent=allDefenseBattle.events.at(-1),reduced=allDefenseBattle.p.filter(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='21'));
            checks.mobileSourceAllDefenseInNativeCombat=defenseEvent?.skill==='Đoạn Lương Phá Trận'&&reduced.length===allDefenseBattle.p.filter(unit=>unit.hp>0).length&&
              reduced.every(unit=>unit.effects.find(effect=>effect.mobileSource?.sourceEffectId==='21')?.turns===3&&c.p2StatusFactor(unit,'incomingDefenseMultiplier')===.25);
          }else checks.mobileSourceAllDefenseInNativeCombat=false;
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const maLongBattle=launchStatusProbe(maLongProbe,true),maLongCaster=maLongBattle?.e?.find(unit=>unit.slot===maLongProbe?.slot&&unit.nlMobileSource?.sourceSkillName==='Ma Long');
          if(maLongBattle&&maLongCaster){
            for(const unit of [...maLongBattle.p,...maLongBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            maLongCaster.morale=100;q.perform(maLongCaster);
            const maLongEvent=maLongBattle.events.at(-1),maLongStatus=maLongCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='46'),
              target=maLongBattle.p.find(unit=>unit.hp>0),plainTarget=structuredClone(target),buffedTarget=structuredClone(target),
              expectedTarget=structuredClone(target),
              buffKinds=['mobile-source-physical-attack-up','mobile-source-magic-attack-up'];
            for(const current of [plainTarget,buffedTarget,expectedTarget]){current.maxHp=current.hp=1000000000000;current.alive=true;current.effects=[];}
            buffedTarget.effects=buffKinds.map(kind=>({kind,turns:1,stacks:1}));
            maLongCaster.nlMobileSourceSkillAction=true;maLongCaster.crit=0;
            const priorMaLongSeed=maLongBattle.seed;maLongBattle.seed=24681357;
            const plainMaLongHit=c.p2Hit(maLongCaster,plainTarget,'magic',1),plainMaLongSeedAfter=maLongBattle.seed;maLongBattle.seed=24681357;
            const buffedMaLongHit=c.p2Hit(maLongCaster,buffedTarget,'magic',1),buffedMaLongSeedAfter=maLongBattle.seed;maLongBattle.seed=24681357;
            const expectedMaLongHit=c.p2Hit(maLongCaster,expectedTarget,'magic',1.06),expectedMaLongSeedAfter=maLongBattle.seed;maLongBattle.seed=priorMaLongSeed;
            const maLongBuffRatio=plainMaLongHit?.amount?buffedMaLongHit?.amount/plainMaLongHit.amount:0;
            checks.mobileSourceMaLongPurificationNativeP2=maLongEvent?.skill==='Ma Long'&&maLongStatus?.turns===30&&
              maLongStatus.mobileSourceValues?.damageBonusPerBeneficialBuff===.03&&
              plainMaLongHit?.amount>0&&buffedMaLongHit?.amount>plainMaLongHit.amount&&
              buffedMaLongHit?.amount===expectedMaLongHit?.amount&&buffedMaLongSeedAfter===expectedMaLongSeedAfter;
            checks.mobileSourceMaLongPurificationNativeDiagnostics={event:{skill:maLongEvent?.skill,actor:maLongEvent?.actor},status:maLongStatus,
              targetBeneficialKinds:buffKinds,
              hits:{plain:plainMaLongHit,buffed:buffedMaLongHit,direct106Percent:expectedMaLongHit,ratio:maLongBuffRatio,expected:1.06,
                plainSeedAfter:plainMaLongSeedAfter,buffedSeedAfter:buffedMaLongSeedAfter,expectedSeedAfter:expectedMaLongSeedAfter}};
          }else {checks.mobileSourceMaLongPurificationNativeP2=false;checks.mobileSourceMaLongPurificationNativeDiagnostics={battle:!!maLongBattle,caster:!!maLongCaster,probe:maLongProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const speedBattle=launchStatusProbe(speedProbe,true),speedCaster=speedBattle?.e?.find(unit=>unit.slot===speedProbe?.slot&&unit.nlMobileSource?.sourceSkillName==='Phong Cung Điện 掣');
          if(speedBattle&&speedCaster){
            for(const unit of [...speedBattle.p,...speedBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            speedCaster.morale=Math.max(500,Number(speedCaster.nlSourceMoraleCap)||130);q.perform(speedCaster);
            const speedEvent=speedBattle.events.at(-1),speedStatus=speedCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='93'),
              target=speedBattle.p.find(unit=>unit.hp>0),boostedActor=structuredClone(speedCaster),baseActor=structuredClone(speedCaster),
              controlledTarget=structuredClone(target),baseControlledTarget=structuredClone(target),freeTarget=structuredClone(target);
            baseActor.effects=baseActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='93');
            for(const current of [controlledTarget,baseControlledTarget,freeTarget]){current.maxHp=current.hp=1000000000000;current.alive=true;current.effects=[];}
            const controlledApplied=c.p2Status(controlledTarget,'mobile-source-control',1)&&c.p2Status(baseControlledTarget,'mobile-source-control',1);
            const priorSpeedSeed=speedBattle.seed;speedBattle.seed=13579246;
            const controlledSpeedHit=c.p2Hit(boostedActor,controlledTarget,'magic',1);speedBattle.seed=13579246;
            const baseControlledSpeedHit=c.p2Hit(baseActor,baseControlledTarget,'magic',1);speedBattle.seed=13579246;
            const freeSpeedHit=c.p2Hit(boostedActor,freeTarget,'magic',1);speedBattle.seed=priorSpeedSeed;
            checks.mobileSourceThanTocNativeP2=speedEvent?.skill==='Phong Cung Điện 掣'&&speedStatus?.turns===3&&
              speedStatus.mobileSourceValues?.wikiControlledBonus===1&&controlledApplied&&
              controlledSpeedHit?.amount>baseControlledSpeedHit?.amount&&controlledSpeedHit?.amount>freeSpeedHit?.amount;
            checks.mobileSourceThanTocNativeDiagnostics={event:{skill:speedEvent?.skill,actor:speedEvent?.actor},status:speedStatus,controlledApplied,
              hits:{withBonus:controlledSpeedHit,withoutBonus:baseControlledSpeedHit,uncontrolledTarget:freeSpeedHit}};
          }else {checks.mobileSourceThanTocNativeP2=false;checks.mobileSourceThanTocNativeDiagnostics={battle:!!speedBattle,caster:!!speedCaster,probe:speedProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const baiRenBattle=launchStatusProbe(baiRenProbe,true),baiRenCaster=baiRenBattle?.e?.find(unit=>unit.slot===baiRenProbe?.slot&&unit.nlMobileSource?.sourceSkillName==='Long Hồn');
          if(baiRenBattle&&baiRenCaster){
            for(const unit of [...baiRenBattle.p,...baiRenBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            baiRenCaster.morale=Math.max(500,Number(baiRenCaster.nlSourceMoraleCap)||130);q.perform(baiRenCaster);
            const baiRenCast=baiRenBattle.events.at(-1),baiRenHolders=baiRenBattle.e.filter(unit=>unit.hp>0),baiRenInitial=baiRenHolders.map(unit=>unit.effects.find(effect=>effect.mobileSource?.sourceEffectId==='120')),
              baiRenCastApplied=baiRenInitial.length>0&&baiRenInitial.every(effect=>effect?.turns>0&&effect.stacks===0&&effect.mobileSourceValues?.skillDamageBonusPerStack===.1);
            baiRenCaster.morale=0;q.perform(baiRenCaster);
            const baiRenNormal=baiRenBattle.events.at(-1),baiRenNormalTriggers=baiRenNormal?.mobileSourceBaiRenTriggers||[],baiRenAfterNormal=baiRenCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='120')?.stacks;
            for(const unit of baiRenBattle.e)if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=1;
            const baiRenCounterActor=baiRenBattle.p.find(unit=>unit.hp>0);if(baiRenCounterActor){baiRenCounterActor.morale=0;q.perform(baiRenCounterActor);}
            const baiRenCounterEvent=baiRenBattle.events.at(-1),baiRenCounterTriggers=(baiRenCounterEvent?.mobileSourceBaiRenTriggers||[]).filter(row=>row.trigger==='counter'),
              baiRenAfterCounter=baiRenCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='120')?.stacks;
            const baiRenStacksBeforeSkill=baiRenCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='120')?.stacks;
            baiRenCaster.morale=Math.max(500,Number(baiRenCaster.nlSourceMoraleCap)||130);q.perform(baiRenCaster);
            const baiRenSkillEvent=baiRenBattle.events.at(-1),baiRenSkillHit=(baiRenSkillEvent?.hits||[]).find(hit=>hit.team==='p'&&!hit.heal&&hit.mobileSourceBaiRenDamage),
              baiRenDamage=baiRenSkillHit?.mobileSourceBaiRenDamage,targetForCompare=baiRenBattle.p.find(unit=>unit.hp>0),
              boostedBaiRenActor=structuredClone(baiRenCaster),plainBaiRenActor=structuredClone(baiRenCaster),boostedBaiRenTarget=structuredClone(targetForCompare),plainBaiRenTarget=structuredClone(targetForCompare),
              expectedBaiRenActor=structuredClone(baiRenCaster),expectedBaiRenTarget=structuredClone(targetForCompare),baiRenExpectedMultiplier=1+Math.max(0,baiRenStacksBeforeSkill||0)*.1;
            plainBaiRenActor.effects=plainBaiRenActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='120');
            expectedBaiRenActor.effects=expectedBaiRenActor.effects.filter(effect=>effect.mobileSource?.sourceEffectId!=='120');
            for(const unit of [boostedBaiRenTarget,plainBaiRenTarget,expectedBaiRenTarget]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;unit.effects=[];}
            for(const unit of [boostedBaiRenActor,plainBaiRenActor,expectedBaiRenActor]){unit.nlMobileSourceSkillAction=true;unit.crit=0;}
            const priorBaiRenSeed=baiRenBattle.seed;baiRenBattle.seed=97531864;const boostedBaiRenHit=c.p2Hit(boostedBaiRenActor,boostedBaiRenTarget,'physical',1);
            baiRenBattle.seed=97531864;const plainBaiRenHit=c.p2Hit(plainBaiRenActor,plainBaiRenTarget,'physical',1);
            baiRenBattle.seed=97531864;const expectedBaiRenHit=c.p2Hit(expectedBaiRenActor,expectedBaiRenTarget,'physical',baiRenExpectedMultiplier);baiRenBattle.seed=priorBaiRenSeed;
            const baiRenReplayStatus=baiRenNormal?.state?.e?.find(unit=>unit.slot===baiRenCaster.slot)?.effects?.find(effect=>effect.mobileSource?.sourceEffectId==='120');
            checks.mobileSourceBaiRenNormalCounterAndSkillDamage=!!baiRenCastApplied&&baiRenCast?.actor===baiRenCaster.name&&
              baiRenNormal?.mode==='normal'&&baiRenNormalTriggers.some(row=>row.trigger==='normal'&&row.sourceEffectId==='120')&&baiRenAfterNormal===1&&
              baiRenCounterEvent?.hits?.some(hit=>hit.mobileCounter)&&baiRenCounterTriggers.length>0&&baiRenAfterCounter>baiRenAfterNormal&&
              baiRenDamage?.sourceEffectId==='120'&&baiRenDamage?.stacks===baiRenStacksBeforeSkill&&baiRenDamage?.multiplier===baiRenExpectedMultiplier&&
              boostedBaiRenHit?.amount>plainBaiRenHit?.amount&&boostedBaiRenHit?.amount===expectedBaiRenHit?.amount&&
              baiRenReplayStatus?.stacks===baiRenAfterNormal&&baiRenReplayStatus?.mobileSource?.sourceEffectId==='120';
            checks.mobileSourceBaiRenNativeDiagnostics={descriptor:baiRenApp,cast:{skill:baiRenCast?.skill,mode:baiRenCast?.mode,allies:baiRenInitial.map(effect=>effect&&{turns:effect.turns,stacks:effect.stacks})},
              normal:{mode:baiRenNormal?.mode,triggers:baiRenNormalTriggers,stacks:baiRenAfterNormal,replay:baiRenReplayStatus},
              counter:{hits:baiRenCounterEvent?.hits?.filter(hit=>hit.mobileCounter),triggers:baiRenCounterTriggers,stacks:baiRenAfterCounter},
              skill:{skill:baiRenSkillEvent?.skill,sourceDamage:baiRenDamage,stacksBeforeCast:baiRenStacksBeforeSkill,expectedMultiplier:baiRenExpectedMultiplier,
                directHits:{boosted:boostedBaiRenHit,plain:plainBaiRenHit,expected:expectedBaiRenHit}}};
          }else {checks.mobileSourceBaiRenNormalCounterAndSkillDamage=false;checks.mobileSourceBaiRenNativeDiagnostics={battle:!!baiRenBattle,caster:!!baiRenCaster,probe:baiRenProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          const dragonAttackBattle=launchStatusProbe(dragonBuffProbe,true),dragonAttackCaster=dragonAttackBattle?.e?.find(unit=>unit.slot===dragonBuffProbe?.slot&&unit.nlMobileSource?.sourceSkillName==='Chúa Lâm');
          if(dragonAttackBattle&&dragonAttackCaster){
            for(const unit of [...dragonAttackBattle.p,...dragonAttackBattle.e]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;if(unit.nlMobileTroop)unit.nlMobileTroop.strikeBack=0;}
            dragonAttackCaster.morale=Math.max(500,Number(dragonAttackCaster.nlSourceMoraleCap)||130);q.perform(dragonAttackCaster);
            const dragonEvent=dragonAttackBattle.events.at(-1),dragonStatus=dragonAttackCaster.effects.find(effect=>effect.mobileSource?.sourceEffectId==='70'),
              dragonRecipients=dragonAttackBattle.e.filter(unit=>unit.hp>0),dragonAlliesApplied=dragonRecipients.length>0&&dragonRecipients.every(unit=>unit.effects.some(effect=>effect.mobileSource?.sourceEffectId==='70')),
              extraActor=structuredClone(dragonAttackCaster),baseActor=structuredClone(dragonAttackCaster),
              extraTarget=structuredClone(dragonAttackBattle.p[0]),baseTarget=structuredClone(dragonAttackBattle.p[0]);
            for(const unit of [extraTarget,baseTarget]){unit.maxHp=unit.hp=1000000000000;unit.alive=true;unit.effects=[];}
            const sourceDragonStatus=structuredClone(dragonStatus);extraActor.effects=[structuredClone(sourceDragonStatus),{kind:'mobile-source-morale-immunity',turns:1,stacks:1}];
            baseActor.effects=[sourceDragonStatus];
            for(const unit of [extraActor,baseActor])unit.crit=0;
            const baseFactor=Number(dragonStatus?.mobileSourceValues?.outgoingDamageMultiplier)||1,
              extraFactor=baseFactor+(Number(dragonStatus?.mobileSourceValues?.damageBonusPerAdditionalBeneficialType)||0),
              priorDragonSeed=dragonAttackBattle.seed;
            dragonAttackBattle.seed=86420975;const scaledDragonHit=c.p2Hit(extraActor,extraTarget,'physical',1),scaledDragonSeed=dragonAttackBattle.seed;
            dragonAttackBattle.seed=86420975;const baseDragonHit=c.p2Hit(baseActor,baseTarget,'physical',1),baseDragonSeed=dragonAttackBattle.seed;dragonAttackBattle.seed=priorDragonSeed;
            checks.mobileSourceDragonAttackScalingNativeP2=dragonEvent?.skill==='Chúa Lâm'&&dragonStatus?.turns>=1&&dragonAlliesApplied&&
              dragonStatus.mobileSourceValues?.outgoingDamageMultiplier===baseFactor&&baseFactor>1&&extraFactor>baseFactor&&
              scaledDragonHit?.amount>baseDragonHit?.amount&&
              scaledDragonHit?.mobileSourceDragonAttack?.beneficialTypes===2&&scaledDragonHit.mobileSourceDragonAttack?.multiplier===extraFactor&&
              baseDragonHit?.mobileSourceDragonAttack?.beneficialTypes===1&&baseDragonHit.mobileSourceDragonAttack?.multiplier===baseFactor&&
              scaledDragonSeed===baseDragonSeed;
            checks.mobileSourceDragonAttackScalingDiagnostics={skill:dragonEvent?.skill,scope:dragonAttackApp?.scope,recipients:dragonRecipients.length,
              status:dragonStatus,hits:{scaled:scaledDragonHit,base:baseDragonHit},extraFactor,baseFactor};
          }else {checks.mobileSourceDragonAttackScalingNativeP2=false;checks.mobileSourceDragonAttackScalingDiagnostics={battle:!!dragonAttackBattle,caster:!!dragonAttackCaster,probe:dragonBuffProbe};}
          q.closeBattle('city');q.setGame(beforeStatusProbe);
          document.querySelector('.nav[data-tab="city"]')?.click();
          checks.tower=c.startTower()&&q.debugBattle()?.nlContentC?.floor===21&&q.getGame().activity.towerTries===2;
          const tb=q.debugBattle(),towerBefore=q.getGame(),expected=c.towerRewards(21),soulBefore=c.state().soul,towerMeritBefore=q.getGame().nlClassicA.merit;
          checks.towerPlanInNativeBattle=tb?.e.length===3&&tb?.nlContentC?.arcId===plans[0].arcId&&tb?.nlContentC?.aiStyle===plans[0].aiStyle;
          if(tb){const styles=[];for(const style of ['pressure','counter','finish','protect']){tb.nlContentC.aiStyle=style;c.towerTarget(tb.e[0],'front');styles.push(tb.aiDecisionLog?.at(-1)?.style);}tb.nlContentC.aiStyle=plans[0].aiStyle;checks.towerAIUsesArcDoctrine=new Set(styles).size===4&&tb.stage===1;}
          if(tb){for(const u of tb.e)u.hp=0;if(!tb.finished)q.finishBattle();}
          const towerAfter=q.getGame(),towerReport=towerAfter.battleReports[0];
          checks.towerNativeSettlement=!!tb?.won&&c.floor()===21&&c.state().extraFloor===1&&c.state().soul===soulBefore+expected.soul&&
            towerAfter.silver-towerBefore.silver===expected.silver&&towerAfter.grain-towerBefore.grain===expected.grain&&
            towerReport?.nlContentC?.floor===21&&towerReport?.nlContentC?.rank==='Thường';
          checks.towerMerit=towerAfter.nlClassicA.merit-towerMeritBefore===57&&towerReport?.nlContentC?.meritAward===57;
          const settled=[towerAfter.silver,towerAfter.grain,towerAfter.prestige,c.floor(),c.state().soul,towerAfter.battleReports.length];
          q.finishBattle();const towerRepeated=q.getGame();
          checks.towerNoDuplicate=JSON.stringify(settled)===JSON.stringify([towerRepeated.silver,towerRepeated.grain,towerRepeated.prestige,c.floor(),c.state().soul,towerRepeated.battleReports.length]);
          q.closeBattle('city');
          const at419=q.getGame();at419.nlContentC.extraFloor=399;at419.activity.towerTries=3;q.setGame(at419);
          checks.tower420Entry=c.startTower()&&q.debugBattle()?.nlContentC?.floor===420&&q.debugBattle()?.nlContentC?.generated===true;
          q.closeBattle('city');
          const at499=q.getGame();at499.nlContentC.extraFloor=479;at499.activity.towerTries=3;q.setGame(at499);
          const before500=q.getGame(),expected500=c.towerRewards(500),soul500=c.state().soul,merit500=q.getGame().nlClassicA.merit;
          const started500=c.startTower(),lastTower=q.debugBattle();
          checks.tower500Entry=started500&&lastTower?.nlContentC?.floor===500&&lastTower?.nlContentC?.generated===true&&lastTower?.e.length===5;
          const afterStart500=q.getGame();
          if(lastTower){for(const u of lastTower.e)u.hp=0;if(!lastTower.finished)q.finishBattle();}
          const after500=q.getGame(),report500=lastTower?.report;
          const settled500=[after500.silver,after500.grain,after500.prestige,c.floor(),c.state().soul,after500.nlClassicA.merit,after500.battleReports.length];
          const raw500=localStorage.getItem('muu_dinh_tam_quoc_v1');q.finishBattle();const duplicate500=q.getGame();
          checks.tower500NativeSettlement=!!lastTower?.won&&c.floor()===500&&c.state().extraFloor===480&&
            afterStart500.grain-before500.grain===-lastTower.cost&&after500.grain-before500.grain===expected500.grain-lastTower.cost&&
            after500.silver-afterStart500.silver===expected500.silver&&
            after500.grain-afterStart500.grain===expected500.grain&&after500.prestige-afterStart500.prestige===expected500.prestige&&
            c.state().soul===soul500+expected500.soul&&after500.nlClassicA.merit-merit500===1015&&
            report500?.nlContentC?.floor===500&&report500?.rewards?.silver===expected500.silver&&report500?.rewards?.grain===expected500.grain;
          checks.tower500NoDuplicate=JSON.stringify(settled500)===JSON.stringify([duplicate500.silver,duplicate500.grain,duplicate500.prestige,c.floor(),c.state().soul,duplicate500.nlClassicA.merit,duplicate500.battleReports.length]);
          q.setGame(JSON.parse(raw500));
          checks.tower500SaveReloadAndStop=q.getGame().version===5&&c.floor()===500&&q.getGame().battleReports.some(r=>r.nlContentC?.floor===500)&&!c.startTower()&&c.towerPlan(501)===null;
          q.closeBattle('city');
          checks.seals=c.seals()===25&&c.sealReady('1001')&&c.sealLevel('1002')===1&&!('unlockSeal'in c)&&!('equipSeal'in c);
          checks.panels=c.panels().every(x=>x.includes('data-nlc-panel'))&&c.panels().some(x=>x.includes('mobile-troops'));
          const exactMapBonus=c.mapBonus('wiki-map-1');
          checks.mobileCampaignAchievement=exactMapBonus?.sourceExact===true&&exactMapBonus.silver===140&&exactMapBonus.gold===10&&Number.isSafeInteger(q.getGame().gold);
          const campaignGateBefore=q.getGame(),campaignTarget=c.map('wiki-map-3')?.npcs?.[0];
          const belowGate=JSON.parse(JSON.stringify(campaignGateBefore));belowGate.nlContentC.mobileCommanderLevel=29;q.setGame(belowGate);
          const campaignLocked=!!campaignTarget&&!c.readyNpc(campaignTarget.id);
          const atGate=q.getGame();atGate.nlContentC.mobileCommanderLevel=30;q.setGame(atGate);
          checks.mobileSourceUnlock=campaignLocked&&!!campaignTarget&&c.readyNpc(campaignTarget.id)&&c.state().mobileCommanderLevel===30;
          q.setGame(campaignGateBefore);
          checks.saveV5=q.getGame().version===5&&c.floor()===500&&c.state().soul>=soulBefore+expected.soul;
          // Test repeat victory through the same native settlement path; not a balance claim.
          const repeatGame=q.getGame();repeatGame.silver=1000000;repeatGame.grain=1000000;
          repeatGame.hero[id].troops=3000;repeatGame.nlClassicA.orders=60;q.setGame(repeatGame);
          const beforeRepeat=q.getGame(),repeatSoul=c.state().soul,repeatReward=c.npcReward(n.id),repeatMeritBefore=q.getGame().nlClassicA.merit;
          checks.repeatLaunch=c.canReplayNpc(n.id)&&c.startNpc(n.id,true)&&q.debugBattle()?.nlContentC?.repeat===true;
          const rb=q.debugBattle();if(rb){for(const u of rb.e)u.hp=0;if(!rb.finished)q.finishBattle();}
          const afterRepeat=q.getGame();
          checks.repeatSettlement=!!rb?.won&&c.npcRepeatCount(n.id)===1&&c.state().soul===repeatSoul&&rb.report?.rewards?.silver===repeatReward.silver;
          checks.repeatMerit=afterRepeat.nlClassicA.merit-repeatMeritBefore===c.npcMerit(n.id)&&rb.report?.nlContentC?.meritAward===c.npcMerit(n.id);
          q.finishBattle();checks.repeatOnce=q.getGame().silver===afterRepeat.silver&&c.npcRepeatCount(n.id)===1&&q.getGame().nlClassicA.merit===afterRepeat.nlClassicA.merit;
          q.closeBattle('city');
          const cap=q.getGame();cap.nlContentC.npcRepeat[n.id]=3;q.setGame(cap);
          checks.repeatCap=!c.canReplayNpc(n.id)&&!c.startNpc(n.id,true);
          const last=m.npcs.at(-1),mapGame=q.getGame();
          if(m.npcs.length>1){
            for(const x of m.npcs.slice(0,-1))mapGame.nlContentC.cleared[x.id]=true;
            delete mapGame.nlContentC.cleared[last.id];delete mapGame.nlContentC.mapsCleared[m.id];
            mapGame.hero[id].troops=3000;mapGame.nlClassicA.orders=60;q.setGame(mapGame);
            const mapSoul=c.state().soul,bonus=c.mapBonus(m.id);
            checks.mapLaunch=c.startNpc(last.id);const mb=q.debugBattle();
            if(mb){for(const u of mb.e)u.hp=0;if(!mb.finished)q.finishBattle();}
            checks.mapCompletion=!!mb?.won&&c.state().mapsCleared[m.id]===true&&c.state().soul===mapSoul+bonus.soul+(last.boss?15:5);
            const mapAfter=q.getGame();q.finishBattle();checks.mapOnce=q.getGame().silver===mapAfter.silver&&c.state().soul===mapSoul+bonus.soul+(last.boss?15:5);
            q.closeBattle('city');
          }
          const untouched=q.getGame(),legacy=JSON.parse(JSON.stringify(untouched));
          legacy.nlContentC={version:1,seals:{sword:true,precision:true,flame:true},sealLevels:{sword:5,precision:3,flame:4},sealActivations:{sword:7,precision:4,flame:5},equippedSeals:['sword','precision','flame']};
          q.setGame(legacy);const migrated=c.state();
          checks.sealMigration=c.sealLevel('1001')===5&&c.sealActivation('1001')===7&&c.sealLevel('1002')===3&&c.sealActivation('1002')===4&&migrated.mobileSealMigration?.version===2&&migrated.mobileSealMigration.aliases.length===3&&migrated.mobileSealMigration.legacyEquippedSnapshot.length===3;
          const sourceChecks=(()=>{const xs=c.sealCatalog(),raw=window.__NL_CONTENT_C_QA__.state(),cost=c.sealQuote(1,250),late=c.sealQuote(209,250),xung=c.sealStatsForRuntime('1002',1,0);return xs.length===25&&xs.every(x=>x.attributes.filter(a=>a.kind==='levelSeries').every(a=>a.series.length===250))&&cost.chienTich===66897820&&cost.hoPhu===9&&late.hoPhu===9&&xung[0].value===6&&xung[1].sourceValue===175&&xs[1].attributes[1].series[249]===56487&&c.sealActivationValue('1002',25)===2071;})();
          checks.sealSourceExact=sourceChecks;
          const sealGame=q.getGame();sealGame.nlContentC={version:1};sealGame.nlContentC.chienTich=100000000;sealGame.nlContentC.hoPhu=10;q.setGame(sealGame);
          const quote2=c.sealQuote(1,2);checks.sealUpgrade=c.upgradeSeal('1002',2)&&c.sealLevel('1002')===2&&q.getGame().nlContentC.chienTich===100000000-quote2.chienTich&&q.getGame().nlContentC.hoPhu===10;
          checks.sealLocked=!c.upgradeSeal('not-a-seal',2)&&!c.upgradeSeal('1002',251);
          const maxQuote=c.sealQuote(2,250),maxGame=q.getGame();maxGame.nlContentC.chienTich=maxQuote.chienTich;maxGame.nlContentC.hoPhu=maxQuote.hoPhu;q.setGame(maxGame);
          checks.sealMax=c.upgradeSeal('1002',250)&&c.sealLevel('1002')===250&&q.getGame().nlContentC.chienTich===0&&q.getGame().nlContentC.hoPhu===0&&c.sealQuote(1,250).chienTich===66897820;
          const activeGame=q.getGame();activeGame.formation='spear';q.setGame(activeGame);const strong=c.p2Unit(id,'p',0,1).catk;
          const weaker=q.getGame();weaker.nlContentC.mobileSealLevels['1002']=1;weaker.nlContentC.mobileSealActivations['1002']=0;q.setGame(weaker);
          const weak=c.p2Unit(id,'p',0,1).catk;checks.sealCombat=strong>weak+40&&c.sealActive('1018');
          const otherFormation=q.getGame();otherFormation.formation='shield';q.setGame(otherFormation);checks.sealFormationLinked=!c.sealActive('1018')&&c.sealActive('1002');
          const poor=q.getGame();poor.nlContentC.chienTich=10;poor.nlContentC.hoPhu=0;q.setGame(poor);const poorBefore=c.state();
          checks.sealAtomicFailure=!c.upgradeSeal('1002',250)&&c.sealLevel('1002')===1&&c.state().chienTich===poorBefore.chienTich&&c.state().hoPhu===poorBefore.hoPhu;
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.sealSave=c.sealLevel('1002')===1&&c.state().mobileSealSchema===2&&q.getGame().version===5;
          const adv=window.__NL_ADVANCED_QA__,hs=window.__NL_HERO_SYSTEMS_QA__,fg=q.getGame();
          fg.silver=100000;fg.grain=100000;fg.nlClassicA.merit=10000;
          fg.nlCity.levels.nl_city_manor=2;fg.hero[id].level=60;
          q.setGame(fg);
          const initialAtk=hs.unit(id).atk;
          checks.familyLocked=!adv.trainHeir(id,'martial')&&!adv.visitBond('unknown','martial');
          checks.bond=adv.visitBond(id,'martial')&&adv.visitBond(id,'martial')&&adv.visitBond(id,'martial')&&adv.familyProfile(id).bond.level===3&&!adv.visitBond(id,'strategy');
          checks.heir=adv.trainHeir(id,'martial')&&adv.familyProfile(id).heir.level===1&&Math.abs(adv.familyBonus(id).atk-.035)<1e-9;
          checks.familyCombat=hs.unit(id).atk>initialAtk;
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.familySave=adv.familyProfile(id).bond.level===3&&adv.familyProfile(id).heir.level===1&&q.getGame().version===5;
          const end=q.getGame();end.silver=500000;end.grain=500000;end.nlClassicA.merit=100000;
          end.hero[id].level=60;end.heroDevelopment.heroes[id].awakening={orange:true,gold:false};
          for(const k of Object.keys(end.heroDevelopment.materials))end.heroDevelopment.materials[k]=100;
          q.setGame(end);
          checks.ancientLocked=!hs.ancientUpgrade(id)&&!hs.illusionChoose(id,'assault');
          const eg=q.getGame();eg.heroDevelopment.heroes[id].awakening.gold=true;q.setGame(eg);
          const oldUnit=hs.unit(id),oldSilver=q.getGame().silver;
          // Ancient levels and forms are retained only for old saves.
          // A newly awakened hero must never be charged for these routes.
          checks.legacyPurchaseBlocked=!hs.ancientUpgrade(id)&&!hs.illusionChoose(id,'assault')&&
            q.getGame().silver===oldSilver&&hs.state().heroes[id].ancientLevel===0;
          const inherited=structuredClone(eg);
          Object.assign(inherited.heroDevelopment.heroes[id],{ancientLevel:1,illusionUnlocked:['assault','guardian'],illusionMode:null});
          q.setGame(inherited);
          checks.ancient=!hs.ancientUpgrade(id)&&hs.state().heroes[id].ancientLevel===1&&q.getGame().silver===oldSilver&&hs.unit(id).atk>oldUnit.atk;
          const ancient=hs.unit(id),beforeMode=q.getGame().silver;
          checks.illusion=hs.illusionChoose(id,'assault')&&hs.unit(id).atk>ancient.atk&&hs.unit(id).def<ancient.def&&q.getGame().silver===beforeMode;
          checks.illusionSwitch=hs.illusionChoose(id,'guardian')&&hs.unit(id).def>ancient.def&&hs.illusionChoose(id,'none');
          const beforeFree=q.getGame().silver;
          checks.illusionReuse=hs.illusionChoose(id,'assault')&&q.getGame().silver===beforeFree&&!hs.illusionChoose(id,'assault');
          const oldManual=hs.materials().commandManual;
          checks.renewableMaterials=Array.from({length:5},()=>hs.materialBuy('commandManual')).every(Boolean)&&hs.materials().commandManual===oldManual+5&&!hs.materialBuy('commandManual')&&!hs.materialBuy('unknown');
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.endgameSave=hs.state().heroes[id].ancientLevel===1&&hs.state().heroes[id].illusionMode==='assault'&&hs.state().materialShop.counts.commandManual===5;
          const sk=q.getGame();sk.hero[id].level=60;sk.silver=100000;sk.nlClassicA.merit=10000;sk.heroDevelopment.heroes[id].skillLevel=1;q.setGame(sk);
          const base={tag:'QA',mult:1,drainMorale:20,applyChance:.3},beforeSkill=q.getGame();
          checks.skillUpgrade=c.mobileHeroSkill(id)?!hs.skillUpgrade(id)&&q.getGame().silver===beforeSkill.silver:hs.skillUpgrade(id)&&hs.state().heroes[id].skillLevel===2&&q.getGame().silver===beforeSkill.silver-500&&q.getGame().nlClassicA.merit===beforeSkill.nlClassicA.merit-20;
          // Exact Mobile skills reject paid simulated ranks; independently exercise the legacy scaling function.
          const exactSkill=c.mobileHeroSkill(id),afterSkill=q.getGame(),paidRank=hs.state().heroes[id].skillLevel;
          const paidDescriptor=hs.skillDescriptor(id,base);
          const scaleFixture=structuredClone(afterSkill);scaleFixture.heroDevelopment.heroes[id].skillLevel=2;q.setGame(scaleFixture);
          // The exact skill of the hero also pins its rank, even when the
          // descriptor lacks a marker. Exercise both paths separately.
          checks.skillIdentityPin=!exactSkill||hs.skillDescriptor(id,base).mult===1;
          const legacyId=window.__NL_UNIFIED_RECRUIT_QA__.rows().map(h=>h.id).find(key=>!c.mobileHeroSkill(key));
          if(!legacyId)throw Error('Legacy scaling needs a non-Mobile identity');
          scaleFixture.heroDevelopment.heroes[legacyId]={skillLevel:2};q.setGame(scaleFixture);
          const scaled=hs.skillDescriptor(legacyId,base),unscaled=hs.skillDescriptor(legacyId,{...base,nlMobileHeroSkill:true});
          checks.skillScaling=paidRank===(exactSkill?1:2)&&paidDescriptor.mult===(exactSkill?1:1.035)&&scaled.mult===1.035&&scaled.drainMorale===21&&unscaled.mult===1&&unscaled.drainMorale===20&&base.mult===1;
          q.setGame(afterSkill);
          const train=q.getGame();train.hero[id].level=1;train.hero[id].xp=0;train.silver=100000;q.setGame(train);
          const cost=hs.trainQuote(id),trainingBefore=q.getGame().silver;
          checks.batchTrain=hs.trainBatch(id,5)&&q.getGame().silver===trainingBefore-cost.cost.silver*5&&q.getGame().hero[id].level>1&&!hs.trainBatch(id,99);
          checks.normalizedCurve=c.npcBaseStage(1)===1&&c.npcBaseStage(90)===28&&Array.from({length:89},(_,i)=>c.npcBaseStage(i+2)>=c.npcBaseStage(i+1)).every(Boolean);
          const activation=q.getGame();activation.nlContentC.chienTich=100000;activation.nlContentC.mobileSealLevels['1002']=1;activation.nlContentC.mobileSealActivations['1002']=0;q.setGame(activation);
          checks.sealActivation=Array.from({length:25},()=>c.activateSeal('1002')).every(Boolean)&&c.sealActivation('1002')===25&&c.sealActivationValue('1002',25)===2071&&c.state().chienTich===6250&&!c.activateSeal('1002');
          q.setGame(JSON.parse(JSON.stringify(q.getGame())));
          checks.activationSave=c.sealActivation('1002')===25&&q.getGame().version===5;
          if(q.debugBattle())q.closeBattle('city');
          const startMap=c.map('wiki-map-1'),startNpc=startMap?.npcs?.[0],dropFixture=q.getGame();
          dropFixture.nlContentC={...(dropFixture.nlContentC||{}),cleared:{},bookExp:7,mobileCommanderLevel:100};
          dropFixture.nlClassicA.orders=60;
          const dropHero=dropFixture.roster?.find(hero=>dropFixture.hero?.[hero]);if(dropHero)dropFixture.hero[dropHero].troops=3000;
          dropFixture.nlItemsV1={stacks:{},receipts:{},serial:0,actionNonce:0,rewardBaseline:[],pendingAwards:{}};q.setGame(dropFixture);
          const dropBattleStarted=!!startNpc&&c.startNpc(startNpc.id),bookDrop=dropBattleStarted?
            c.mobileCampaignDrops({map:{sourceId:'298'},n:{source:{ident:'5525',drops:[{id:0,name:'Sách Vạn Năng',category:'Quân Đoàn',rate:100}]}}}):null;
          const bookDropRow=bookDrop?.rows?.[0],bookDropSettled=itemQa.settleMobileDrops(bookDrop,'qa:campaign-book-drop');
          const bookDropSaved=structuredClone(q.getGame());q.setGame(JSON.parse(JSON.stringify(bookDropSaved)));
          const bookDropDuplicate=itemQa.settleMobileDrops(bookDrop,'qa:campaign-book-drop');
          checks.mobileCampaignBookDropSave=dropBattleStarted&&bookDropRow?.hit===true&&bookDropRow.wallet==='book-exp'&&bookDropRow.runtimeId===null&&
            bookDropRow.quantityClassification==='SIMULATED_DEFAULT_ONE'&&bookDropSettled===true&&bookDropSaved.nlContentC.bookExp===8&&
            bookDropSaved.version===5&&bookDropSaved.nlItemsV1.receipts['nli:mobile-drop:qa:campaign-book-drop:wallet']!==undefined&&
            bookDropDuplicate===true&&bookDrop.settlement?.duplicate===true&&q.getGame().nlContentC.bookExp===8;
          if(q.debugBattle())q.closeBattle('city');
          const stoneChoice=itemQa.sourceChoiceMaterialsProbe?.();
          checks.mobileSourceStoneChoices=stoneChoice?.ok===true&&stoneChoice.crates===8&&stoneChoice.options===32&&stoneChoice.settled===32&&stoneChoice.saveVersion===5;
          checks.mobileSourceStoneChoicesDiagnostics=stoneChoice;
          // I05: use actual canonical projection, not raw-manifest counts or fabricated NPC identities.
          const gateAudit=c.campaignGateAudit(),crosswalk=c.campaignIdCrosswalk(),npcIds=c.campaignNpcIds();
          checks.i05CanonicalCrosswalk=crosswalk.legacyNpcCount===4903&&crosswalk.projectedNpcCount===5063&&
            crosswalk.maps.length===249&&crosswalk.maps.reduce((n,m)=>n+m.added.length,0)===160&&
            npcIds.length===5063&&new Set(npcIds).size===5063;
          checks.gateDiagnostics={...gateAudit,blocked:gateAudit.blocked.slice(0,4)};
          checks.i05CanonicalGateGraph=gateAudit.maps===249&&gateAudit.reachable===249&&gateAudit.npcCount===5063&&gateAudit.blocked.length===0;
          // I05 final-map checkpoint: seed only prior legal clears in an isolated
          // QA fixture, then exercise native failure/retry and settlement. This
          // deliberately does not assert an earned end-to-end combat playthrough.
          const checkpointBase=structuredClone(q.getGame()),lastId=npcIds.at(-1);
          const lastMapId=crosswalk.maps.find(x=>c.map(x.id).npcs.some(n=>n.id===lastId))?.id;
          const lastMap=c.map(lastMapId),lastNpc=lastMap?.npcs.at(-1);
          if(!lastNpc||lastNpc.id!==lastId)throw Error('I05 final map order drift');
          const checkpoint=structuredClone(checkpointBase),progress=window.__NL_MOBILE_CAMPAIGN_PROGRESS__;
          checkpoint.nlContentC.cleared=Object.fromEntries(npcIds.slice(0,-1).map(id=>[id,true]));
          checkpoint.nlContentC.mapsCleared=Object.fromEntries(crosswalk.maps.filter(x=>x.id!==lastMapId).map(x=>[x.id,true]));
          checkpoint.nlContentC.mobileCommanderLevel=440;
          checkpoint.silver=1000000;checkpoint.grain=1000000;checkpoint.reserve=1000;
          checkpoint.nlClassicA.orders=60;
          const cpHero=checkpoint.roster[0];
          checkpoint.slots=[cpHero,null,null,null,null,null,null,null,null];
          checkpoint.hero[cpHero].troops=300;
          q.closeBattle('city');q.setGame(checkpoint);
          const cpBefore=q.getGame(),cpProgress=progress(cpBefore);
          checks.i05LastMapReachable=cpProgress.npcCleared===5062&&cpProgress.mapsCompleted===248&&!cpProgress.campaignComplete&&
            c.nextNpc()?.n?.id===lastId&&c.readyNpc(lastId)&&!c.canReplayNpc(lastId);
          const lossLaunched=c.startNpc(lastId),lossBattle=q.debugBattle();
          if(lossBattle){for(const u of lossBattle.p)u.hp=0;if(!lossBattle.finished)q.finishBattle();}
          const lost=q.getGame();
          checks.i05DefeatNoLoot=lossLaunched&&lossBattle?.finished&&!lossBattle.won&&
            !lost.nlContentC.cleared[lastId]&&!lost.nlContentC.mapsCleared[lastMapId]&&
            lost.silver===cpBefore.silver&&lost.grain===cpBefore.grain-lossBattle.cost&&
            lost.nlClassicA.orders===cpBefore.nlClassicA.orders-1&&
            lost.nlClassicA.merit===cpBefore.nlClassicA.merit&&
            Object.keys(lossBattle.report?.rewards||{}).length===0;
          q.closeBattle('city');
          const reserveBefore=q.getGame();
          for(let i=0;i<3&&q.getGame().hero[cpHero].troops<30;i++)q.giveTroops(cpHero);
          const recovered=q.getGame();
          checks.i05DefeatRecovery=!!c.readyNpc(lastId)&&recovered.hero[cpHero].troops>=30&&
            (reserveBefore.hero[cpHero].troops>=30||recovered.reserve<reserveBefore.reserve)&&
            recovered.nlClassicA.orders===lost.nlClassicA.orders;
          const victoryLaunched=c.startNpc(lastId),winBattle=q.debugBattle();
          if(winBattle){for(const u of winBattle.e)u.hp=0;if(!winBattle.finished)q.finishBattle();}
          const cpWon=q.getGame(),cpDone=progress(cpWon);
          checks.i05FinalMapSettlement=victoryLaunched&&winBattle?.won&&cpWon.nlContentC.mapsCleared[lastMapId]===true&&
            cpDone.campaignComplete&&cpDone.npcCleared===5063&&cpDone.mapsCompleted===249&&
            cpDone.mapsRewarded===249&&!c.nextNpc()&&!c.readyNpc(lastId)&&c.canReplayNpc(lastId)&&
            JSON.stringify(cpWon.cleared)===JSON.stringify(cpBefore.cleared);
          const settledSnapshot=g=>JSON.stringify([g.silver,g.grain,g.gold,g.prestige,g.nlClassicA.merit,g.nlContentC.cleared,g.nlContentC.mapsCleared,g.nlItemsV1,g.battleReports.length]);
          q.finishBattle();checks.i05FinalMapOnce=settledSnapshot(q.getGame())===settledSnapshot(cpWon);
          q.closeBattle('city');q.setGame(JSON.parse(JSON.stringify(cpWon)));
          checks.i05FinalMapSave=q.getGame().version===5&&progress(q.getGame()).campaignComplete&&
            !c.nextNpc()&&!c.readyNpc(lastId)&&c.canReplayNpc(lastId);
          q.setGame(checkpointBase);
          // Late-game QA fixture: legal IDs only. No claim of earned campaign completion.
          const seasonBase=structuredClone(q.getGame()),seasonFixture=structuredClone(seasonBase);
          seasonFixture.nlContentC.cleared=Object.fromEntries(npcIds.map(id=>[id,true]));
          delete seasonFixture.nlContentC.season;
          seasonFixture.silver=1000000;seasonFixture.grain=1000000;seasonFixture.nlClassicA.orders=60;
          for(const id of seasonFixture.slots.filter(Boolean))if(seasonFixture.hero[id])seasonFixture.hero[id].troops=3000;
          q.setGame(seasonFixture);
          const opened=c.startSeason(),late=structuredClone(q.getGame());late.nlContentC.season.wins=4;late.nlContentC.season.totalWins=4;
          q.setGame(late);
          const sq=c.seasonQuote(),pre=structuredClone(q.getGame()),launch=!!sq.plan&&c.startSeasonEncounter(sq.plan.id),sb=q.debugBattle();
          const gearBound=!!sb&&sb.e.length===5&&sb.e.every(u=>u.nlSeasonGear?.length===2&&u.hp>0);
          const ordersDebited=q.getGame().nlClassicA.orders===pre.nlClassicA.orders-1;
          if(sb){for(const u of sb.e)u.hp=0;if(!sb.finished)q.finishBattle();}
          const won=structuredClone(q.getGame()),seasonReport=q.debugBattle()?.report;
          if(q.debugBattle())q.finishBattle();
          const duplicateSafe=q.getGame().silver===won.silver&&c.seasonQuote().state.wins===5;
          if(q.debugBattle())q.closeBattle('city');q.setGame(JSON.parse(JSON.stringify(won)));
          const reload=c.seasonQuote();
          checks.i06NativeSeason=opened&&launch&&gearBound&&ordersDebited&&won.version===5&&
            won.nlContentC.season.wins===5&&won.nlContentC.season.totalWins===5&&
            won.nlContentC.season.rivalWins?.[sq.plan.rivalProfile.id]===1&&duplicateSafe&&
            seasonReport?.nlContentC?.id===sq.plan.id&&reload.state.wins===5&&reload.state.attempts===1&&
            npcIds.every(id=>won.nlContentC.cleared[id]===true);
          // Exercise a real loss and retry, with the existing daily budget and
          // native battle report. Prior victories are an isolated QA checkpoint.
          const beforeLoss=structuredClone(q.getGame());
          const lossPlan=c.seasonQuote().plan,lossStart=c.startSeasonEncounter(lossPlan.id),seasonLoss=q.debugBattle();
          const lossAttempt=seasonLoss?.nlContentC?.attempt;
          if(seasonLoss){for(const u of seasonLoss.p)u.hp=0;if(!seasonLoss.finished)q.finishBattle();}
          const afterLoss=structuredClone(q.getGame());
          checks.i06DefeatNoReward=lossStart&&seasonLoss?.finished&&!seasonLoss.won&&
            afterLoss.nlContentC.season.wins===beforeLoss.nlContentC.season.wins&&
            afterLoss.nlContentC.season.attempts===2&&afterLoss.silver===beforeLoss.silver&&
            afterLoss.grain===beforeLoss.grain-seasonLoss.cost&&
            afterLoss.nlClassicA.orders===beforeLoss.nlClassicA.orders-1&&Object.keys(seasonLoss.report?.rewards||{}).length===0;
          q.closeBattle('city');
          const recoveryFixture=structuredClone(q.getGame());
          recoveryFixture.reserve=Math.max(1000,recoveryFixture.reserve);
          q.setGame(recoveryFixture);
          const active=recoveryFixture.slots.find(Boolean);
          for(let i=0;i<3&&q.getGame().hero[active].troops<30;i++)q.giveTroops(active);
          const retryPlan=c.seasonQuote().plan,retryStart=c.startSeasonEncounter(retryPlan.id),retryBattle=q.debugBattle();
          if(retryBattle){for(const u of retryBattle.e)u.hp=0;if(!retryBattle.finished)q.finishBattle();}
          const retryWon=structuredClone(q.getGame());
          checks.i06RetryReceipt=retryStart&&retryPlan.id===lossPlan.id&&retryBattle?.won&&
            retryBattle.nlContentC.attempt!==lossAttempt&&retryWon.nlContentC.season.wins===6&&
            retryWon.nlContentC.season.attempts===3&&retryWon.nlContentC.season.pending===null;
          q.closeBattle('city');
          checks.i06DailyCap=!c.seasonQuote().ready&&!c.startSeasonEncounter(c.seasonQuote().plan.id);
          const rollover=structuredClone(q.getGame());rollover.nlContentC.season.wins=10;rollover.nlContentC.season.totalWins=10;
          q.setGame(rollover);
          const oldSeason=structuredClone(q.getGame()),newSeason=c.startSeason(),afterSeason=structuredClone(q.getGame());
          const permanent=g=>JSON.stringify([g.version,g.roster,g.hero,g.slots,g.items,g.gear,g.buildings,g.technology,g.cleared,g.nlContentC.cleared,g.nlContentC.mapsCleared,g.nlItemsV1,g.silver,g.grain,g.gold,g.prestige,g.nlClassicA.merit,g.nlClassicA.orders,g.towerFloor,g.battleReports]);
          checks.i06NewSeasonPreservesAssets=newSeason&&afterSeason.nlContentC.season.number===2&&
            afterSeason.nlContentC.season.wins===0&&afterSeason.nlContentC.season.totalWins===10&&
            afterSeason.nlContentC.season.bestWins>=10&&afterSeason.nlContentC.season.attempts===3&&
            permanent(oldSeason)===permanent(afterSeason)&&!c.seasonQuote().ready;
          // Compare permanent state against actual persisted R10 summaries.
          const persistedSeason=q.persist()&&JSON.parse(localStorage.getItem('muu_dinh_tam_quoc_v1'));
          const archivedSeason={...afterSeason,battleReports:persistedSeason.battleReports};
          checks.seasonReports=persistedSeason.battleReports.length===Math.min(10,afterSeason.battleReports.length)&&
            persistedSeason.battleReports.every((r,i)=>r.won===afterSeason.battleReports[i].won&&r.created===afterSeason.battleReports[i].created&&r.stage===afterSeason.battleReports[i].stage);
          q.setGame(JSON.parse(JSON.stringify(afterSeason)));
          checks.i06NewSeasonSave=q.getGame().version===5&&c.seasonQuote().state.number===2&&
            c.seasonQuote().state.attempts===3&&permanent(q.getGame())===permanent(archivedSeason);
          q.setGame(seasonBase);
          // G03: finite campaign science is insufficient for all 14 research
          // tracks. Existing repeatable source bundles, not invented grants,
          // must deliver both exact wallet outputs and fund a legal upgrade.
          const supplyBase=structuredClone(q.getGame()),supplyFixture=structuredClone(supplyBase);
          supplyFixture.silver=1000000;
          supplyFixture.nlContentC.mobileCommanderLevel=440;
          supplyFixture.nlContentC.mobileTechPoints=0;
          supplyFixture.nlContentC.mobileTechTripods=0;
          supplyFixture.nlContentC.mobileTechLevels={};
          q.setGame(supplyFixture);
          let funded=structuredClone(q.getGame()),supplyOK=true;
          const sourceIds=['mobile-vng-item-1231','mobile-vng-item-1232'];
          for(let i=0;i<4;i++)for(let j=0;j<sourceIds.length;j++){
            const id=sourceIds[j],before=funded,receipt='qa:i06:science:'+i+':'+j;
            const {buy,use,duplicate}=itemQa.renewableResearchProbe(before,id,receipt);
            if(!buy.ok||!use.ok||!duplicate.ok||!duplicate.duplicate){supplyOK=false;continue;}
            const key=j?'mobileTechTripods':'mobileTechPoints',qty=j?5:20,cost=j?5000:10000;
            supplyOK=supplyOK&&before.silver-buy.state.silver===cost&&
              use.state.nlContentC[key]===before.nlContentC[key]+qty&&
              (use.state.nlItemsV1.stacks[id]||0)===(before.nlItemsV1.stacks[id]||0)&&
              duplicate.state.nlContentC[key]===use.state.nlContentC[key];
            funded=use.state;
          }
          q.setGame(funded);
          const technologyCost=c.mobileTechQuote('10',3);
          const supplyBefore=structuredClone(q.getGame()),upgraded=c.mobileTechUpgrade('10',3),supplyAfter=structuredClone(q.getGame());
          checks.i06RenewableScience=supplyOK&&supplyBefore.nlContentC.mobileTechPoints===80&&
            supplyBefore.nlContentC.mobileTechTripods===20&&upgraded&&c.mobileTechLevel('10')===3&&
            supplyAfter.nlContentC.mobileTechPoints===80-technologyCost.point&&
            supplyAfter.nlContentC.mobileTechTripods===20-technologyCost.tripod;
          const cappedTraining=structuredClone(supplyAfter);
          cappedTraining.nlContentC.bookFragments=Number.MAX_SAFE_INTEGER;
          cappedTraining.nlContentC.trainingDaily={day:c.trainingDaily().day,wins:10,claimed:{}};
          q.setGame(cappedTraining);
          const cappedBefore=structuredClone(q.getGame());
          const rejectedBuy=!c.trainingBuy('fragment',1),rejectedClaim=!c.trainingClaim(0),cappedAfter=q.getGame();
          checks.i06TrainingOverflow=rejectedBuy&&rejectedClaim&&cappedAfter.silver===cappedBefore.silver&&
            cappedAfter.nlContentC.bookFragments===Number.MAX_SAFE_INTEGER&&
            JSON.stringify(cappedAfter.nlItemsV1)===JSON.stringify(cappedBefore.nlItemsV1)&&
            !cappedAfter.nlContentC.trainingDaily.claimed[0];
          q.setGame(supplyBase);
          return checks;
        }""")
        check_keys=[key for key in out if not key.endswith("Diagnostics")]
        failed=[key for key in check_keys if not out[key]]
        summary={"result":"PASS" if not failed and not errors else "FAIL",
                 "passed":len(check_keys)-len(failed),"total":len(check_keys),"failed":failed,
                 "pageErrors":errors}
        summary["acquisitionAudit"]=out.get("mobileSourceAcquisitionDiagnostics")
        if any(key.startswith("mobileElite") for key in failed):
            summary["eliteDiagnostics"]=out.get("mobileEliteResetDiagnostics")
        audit=out.get("mobileNpcSkillAuditStats") or {}
        summary["skillAudit"]={key:audit.get(key) for key in (
            "totalUnits","sourceStatusIds","legacySourceStatusIds",
            "unresolvedSecondaryEffects","partialSecondaryEffects","retainedSecondaryText","postDamageHealUnits","orderedHitUnits","mixedAxisHitUnits","sourceMoraleVariablesSimulated","sourceMoraleVariablesUnresolved") if key in audit}
        summary["secondaryGroups"]=audit.get("secondaryGroups", [])
        summary["r7ChapterRoutesDiagnostics"]=out.get("r7ChapterRoutesDiagnostics")
        summary["r8FormationDiagnostics"]=out.get("r8FormationDiagnostics")
        if "mobileSourceFortuneInNativeCombat" in failed:
            summary["mobileSourceFortuneDiagnostics"]=out.get("mobileSourceFortuneDiagnostics")
        summary["orderedSourcePhaseUnits"]=audit.get("orderedSourcePhaseUnits")
        summary["gateDiagnostics"]=out.get("gateDiagnostics")
        summary["orderedSourcePhaseGroups"]=audit.get("orderedSourcePhaseGroups")
        summary["retainedTextReview"]=audit.get("retainedTextReview")
        summary["r5SourcePhasesDiagnostics"]=out.get("r5SourcePhasesDiagnostics")
        if "d03VoucherRuntime" in failed:
            summary["d03VoucherDiagnostics"]=out.get("d03VoucherDiagnostics")
        if "mobileNpcSkillAudit" in failed:
            summary["mobileNpcSkillAuditStats"]=audit
        if "mobileSourceLastStandLowestAllyTarget" in failed:
            summary["mobileSourceDefenseDiagnostics"]=out.get("mobileSourceDefenseDiagnostics")
            summary["mobileSourceLastStandNativeDiagnostics"]=out.get("mobileSourceLastStandNativeDiagnostics")
        if "mobileSourceStoneChoices" in failed:
            summary["mobileSourceStoneChoicesDiagnostics"]=out.get("mobileSourceStoneChoicesDiagnostics")
        if "mobileGenericMaterialDrop" in failed:
            summary["mobileGenericMaterialDiagnostics"]=out.get("mobileGenericMaterialDiagnostics")
        if "mobileSourceEffectInNativeCombat" in failed:
            summary["mobileSourceEffectDiagnostics"]=out.get("mobileSourceEffectDiagnostics")
        if any(key in failed for key in ("mobileSourcePhaDichDescriptor", "mobileSourceThinhTheDescriptor")):
            summary["mobileSourceNPCSkillDiagnostics"]=out.get("mobileSourceNPCSkillDiagnostics")
        if "mobileSourceMoonSoulConditionalDescriptor" in failed:
            summary["mobileSourceMoonSoulConditionalDiagnostics"]=out.get("mobileSourceNPCSkillDiagnostics", {}).get("moonSoul")
        if "mobileSourceMoonSoulConditionalInNativeP2" in failed:
            summary["mobileSourceMoonSoulNativeDiagnostics"]=out.get("mobileSourceMoonSoulConditionalDiagnostics")
        if "mobileSourceMoonSoulConditionRequired" in failed:
            summary["mobileSourceMoonSoulNoMarkerDiagnostics"]=out.get("mobileSourceMoonSoulConditionRequiredDiagnostics")
        if "mobileSourceTrampleStackDescriptor" in failed:
            summary["mobileSourceTrampleDescriptors"]=out.get("mobileSourceNPCSkillDiagnostics", {}).get("trampling")
        if "mobileSourceTrampleConditionalInNativeP2" in failed:
            summary["mobileSourceTrampleNativeDiagnostics"]=out.get("mobileSourceTrampleConditionalDiagnostics")
        if "mobileSourceThinhTheMoraleCostNative" in failed:
            summary["mobileSourceThinhTheMoraleCostDiagnostics"]=out.get("mobileSourceThinhTheMoraleCostDiagnostics")
        if "mobileSourceNghiaTuyetNativeP2" in failed:
            summary["mobileSourceNghiaTuyetDiagnostics"]=out.get("mobileSourceNghiaTuyetDiagnostics")
        if any(key in failed for key in ("mobileSourceMaAmNativeP2","mobileSourceTanVoDescriptor","mobileSourceTanVoNativeP2","mobileSourceTanVoControlChance")):
            summary["mobileSourceMaAmDiagnostics"]=out.get("mobileSourceMaAmDiagnostics")
            summary["mobileSourceTanVoDiagnostics"]=out.get("mobileSourceTanVoDiagnostics")
        for key in ("mobileSourceRandomHealNative", "mobileSourceOrderedHealWavesNative", "mobileSourceOrderedHitNative"):
            if key in failed:
                summary[key + "Diagnostics"] = out.get(key.replace("Native", "Diagnostics"))
        if any(key in failed for key in ("mobileMoraleVariableDescriptor","mobileMoraleVariableNative")):
            summary["mobileMoraleVariableDiagnostics"]=out.get("mobileMoraleVariableDiagnostics")
        if any(key in failed for key in ("mobileSourceFearDescriptor","mobileSourceFearClearsOnDamageInP2")):
            summary["mobileSourceFearDiagnostics"]=out.get("mobileSourceFearDiagnostics")
        if "mobileSourceFearPvpChance" in failed:
            summary["mobileSourceFearPvpDiagnostics"]=out.get("mobileSourceFearPvpDiagnostics")
        if any(key in failed for key in ("mobileSourceFireGodDescriptor","mobileSourceFireGodInNativeCombat")):
            summary["mobileSourceFireGodDiagnostics"]=out.get("mobileSourceFireGodDiagnostics")
        if any(key in failed for key in ("mobileSourceCritDamageDescriptor","mobileSourceCritDamageInNativeCombat")):
            summary["mobileSourceCritDamageDiagnostics"]=out.get("mobileSourceCritDamageDiagnostics")
        if any(key in failed for key in ("mobileSourceDiKeDescriptor","mobileSourceDiKeMagnitudeVariants","mobileSourceDiKeNativeP2","mobileSourceDiKeCascadeOnce")):
            summary["mobileSourceDiKeDiagnostics"]=out.get("mobileSourceDiKeDiagnostics")
        if any(key in failed for key in ("mobileSourceMaLongPurificationMagnitude","mobileSourceMaLongPurificationNativeP2")):
            summary["mobileSourceMaLongPurificationDiagnostics"]=out.get("mobileSourceMaLongPurificationNativeDiagnostics")
        if any(key in failed for key in ("mobileSourceThanTocMagnitude","mobileSourceThanTocNativeP2")):
            summary["mobileSourceThanTocDiagnostics"]=out.get("mobileSourceThanTocNativeDiagnostics")
        if any(key in failed for key in ("mobileSourceParalyzeDescriptor","mobileSourceParalyzeNativeP2")):
            summary["mobileSourceParalyzeDiagnostics"]={"descriptor":out.get("mobileSourceParalyzeDescriptorDiagnostics"),
                "native":out.get("mobileSourceParalyzeNativeDiagnostics")}
        if any(key in failed for key in ("mobileSourceHuyetCucDescriptor","mobileSourceHuyetCucNativeApplication","mobileSourceHuyetCucNativeHeal")):
            summary["mobileSourceHuyetCucDiagnostics"]={"descriptor":out.get("mobileSourceHuyetCucDiagnostics"),
                "application":out.get("mobileSourceHuyetCucNativeDiagnostics"),"heal":out.get("mobileSourceHuyetCucNativeHealDiagnostics")}
        if any(key in failed for key in ("mobileSourceThiHuyetDescriptor","mobileSourceThiHuyetNativeP2")):
            summary["mobileSourceThiHuyetDiagnostics"]={"descriptor":out.get("mobileSourceThiHuyetDescriptorDiagnostics"),
                "native":out.get("mobileSourceThiHuyetNativeDiagnostics")}
        if "mobileSourceBaiRenNormalCounterAndSkillDamage" in failed:
            summary["mobileSourceBaiRenDiagnostics"]=out.get("mobileSourceBaiRenNativeDiagnostics")
        if any(key in failed for key in ("mobileSourceDragonAttackScalingDescriptor","mobileSourceDragonAttackScalingNativeP2")):
            summary["mobileSourceDragonAttackDiagnostics"]=out.get("mobileSourceDragonAttackScalingDiagnostics")
        if any(key in failed for key in ("mobileSourceKieuBinhDescriptor","mobileSourceKieuBinhNativeP2")):
            summary["mobileSourceKieuBinhDiagnostics"]={
                "descriptor":out.get("mobileSourceKieuBinhDiagnostics"),
                "native":out.get("mobileSourceKieuBinhNativeDiagnostics")}
        print("NL_CONTENT_C_BROWSER "+json.dumps(summary,ensure_ascii=False),flush=True)
        browser.close()
    server.shutdown();server.server_close();server_thread.join(timeout=1)
    assert out and not failed and not errors, summary
if __name__=="__main__":
    main()
