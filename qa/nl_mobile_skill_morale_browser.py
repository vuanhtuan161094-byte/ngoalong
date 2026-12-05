#!/usr/bin/env python3
"""Focused native P2 smoke for source-literal Mobile skill side effects."""
from __future__ import annotations

import json
import shutil
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    errors: list[str] = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                executable_path=shutil.which("chromium"),
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page.add_init_script("window.__P2_ENABLE_QA__=true;")
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(
                f"http://127.0.0.1:{server.server_port}/index.html",
                wait_until="domcontentloaded",
                timeout=180_000,
            )
            page.wait_for_function(
                "window.__P2_QA__?.perform && window.__NL_CONTENT_C_QA__?.describeSkill",
                timeout=120_000,
            )
            result = page.evaluate(
                """() => {
                  const q=window.__P2_QA__,c=window.__NL_CONTENT_C_QA__;
                  q.closeBattle('city');const probe=c.skillProbe('Thần Dụ');
                  if(!probe)return {error:'missing pinned Wiki skill probe'};
                  const g=q.getGame(),cleared={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==probe.npcId)cleared[npc.id]=true;}
                  g.nlContentC={...(g.nlContentC||{}),mobileCommanderLevel:1000,cleared};
                  g.cleared=[...new Set([...(g.cleared||[]),1])];g.nlClassicA={...(g.nlClassicA||{}),orders:10};
                  const owner=g.roster[0];if(owner&&g.hero[owner]){g.slots=[owner,...Array(8).fill(null)];g.hero[owner].troops=Math.max(30,g.hero[owner].troops||0);}
                  q.setGame(g);
                  if(!c.startNpc(probe.npcId))return {error:'source NPC failed its prerequisites',npcId:probe.npcId,ready:c.readyNpc(probe.npcId),orders:q.getGame().nlClassicA?.orders,cleared:q.getGame().cleared};
                  const b=q.debugBattle();if(!b)return {error:'native P2 did not start'};
                  b.next=Date.now()+999999;
                  const actor=b.e.find(unit=>unit.hp>0&&(unit.skill==='Thần Dụ'||unit.nlCDescriptor?.tag==='Thần Dụ'));
                  if(!actor)return {error:'source skill unit missing from native P2',npcId:probe.npcId};
                  for(const unit of b.e)if(unit.hp>0)unit.morale=10;
                  for(const unit of b.p)if(unit.hp>0)unit.morale=70;
                  actor.morale=100;
                  const allies=b.e.filter(unit=>unit.hp>0),enemies=b.p.filter(unit=>unit.hp>0);
                  const beforeMorale=actor.morale,eventStart=b.events.length;
                  c.perform(actor);
                  const event=b.events.at(-1);
                  const audit=c.skillAudit();
                  const out={saveVersion:q.getGame().version,eventMode:event?.mode,
                    actorId:actor.id,actorMorale:actor.morale,allyStates:allies.map(unit=>({id:unit.id,morale:unit.morale})),allyMorales:allies.map(unit=>unit.morale),
                    enemyMorales:enemies.map(unit=>unit.morale),changes:event?.mobileSourceMoraleChanges||[],
                    descriptor:actor.nlCDescriptor.sourceMoraleEffects,npcId:probe.npcId,descriptorName:actor.nlCDescriptor?.tag,
                    actorTeam:actor.team,actorName:actor.name,eventActor:event?.actor,eventTeam:event?.actorTeam,eventStart,eventCount:b.events.length,
                    battleKind:b.nlContentC?.kind,descriptorMode:actor.nlCDescriptor?.pattern,moraleOnly:actor.nlCDescriptor?.sourceMoraleOnly,
                    moraleAuditUnits:audit.sourceMoraleEffectUnits,moraleAuditRows:audit.sourceMoraleEffectRows,
                    moraleVariablesUnresolved:audit.sourceMoraleVariablesUnresolved,unresolvedSecondaryEffects:audit.unresolvedSecondaryEffects,
                    eventSnapshotMorales:{allies:event?.state?.e?.map(unit=>({id:unit.id,morale:unit.morale})),enemies:event?.state?.p?.map(unit=>({id:unit.id,morale:unit.morale}))},
                    performApi:String(c.perform)};
                  q.closeBattle('city');
                  const buffProbe=c.skillProbe('Kiêu Hùng');
                  if(!buffProbe){out.buffCheck={error:'missing pinned Wiki attack-buff skill'};return out;}
                  const g2=q.getGame(),cleared2={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==buffProbe.npcId)cleared2[npc.id]=true;}
                  g2.nlContentC={...(g2.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared2};
                  g2.cleared=[...new Set([...(g2.cleared||[]),1])];g2.nlClassicA={...(g2.nlClassicA||{}),orders:10};
                  q.setGame(g2);
                  if(!c.startNpc(buffProbe.npcId)){out.buffCheck={error:'attack-buff source NPC failed prerequisites',npcId:buffProbe.npcId};return out;}
                  const b2=q.debugBattle();if(!b2){out.buffCheck={error:'native P2 attack-buff battle did not start'};return out;}
                  b2.next=Date.now()+999999;
                  const actor2=b2.e.find(unit=>unit.hp>0&&(unit.skill==='Kiêu Hùng'||unit.nlCDescriptor?.tag==='Kiêu Hùng'));
                  if(!actor2){out.buffCheck={error:'source attack-buff unit missing',npcId:buffProbe.npcId};q.closeBattle('city');return out;}
                  actor2.morale=100;const allies2=b2.e.filter(unit=>unit.hp>0);
                  c.perform(actor2);const event2=b2.events.at(-1);
                  out.buffCheck={npcId:buffProbe.npcId,eventMode:event2?.mode,eventCount:b2.events.length,
                    sourceApplications:actor2.nlCDescriptor?.sourceApplications,
                    allies:allies2.map(unit=>({id:unit.id,name:unit.name,effects:unit.effects.filter(effect=>effect.mobileSource?.sourceName==='Toàn bộ tấn công').map(effect=>({kind:effect.kind,turns:effect.turns,values:effect.mobileSourceValues,source:effect.mobileSource}))})),
                    replayEffects:event2?.state?.e?.map(unit=>({id:unit.id,effects:unit.effects.filter(effect=>effect.mobileSource?.sourceName==='Toàn bộ tấn công').map(effect=>({turns:effect.turns,values:effect.mobileSourceValues}))}))};
                  q.closeBattle('city');
                  const crossProbe=c.skillProbe('Vô Song');
                  if(!crossProbe){out.crossBattle={error:'missing all-field target skill'};return out;}
                  const g3=q.getGame(),cleared3={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==crossProbe.npcId)cleared3[npc.id]=true;}
                  g3.nlContentC={...(g3.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared3};
                  g3.cleared=[...new Set([...(g3.cleared||[]),1])];g3.nlClassicA={...(g3.nlClassicA||{}),orders:10};q.setGame(g3);
                  if(!c.startNpc(crossProbe.npcId)){out.crossBattle={error:'all-field source NPC failed prerequisites',npcId:crossProbe.npcId};return out;}
                  const b3=q.debugBattle();if(!b3){out.crossBattle={error:'all-field native P2 battle did not start'};return out;}
                  b3.next=Date.now()+999999;
                  const actor3=b3.e.find(unit=>unit.hp>0&&(unit.skill==='Vô Song'||unit.nlCDescriptor?.tag==='Vô Song'));
                  if(!actor3){out.crossBattle={error:'all-field skill unit missing',npcId:crossProbe.npcId};q.closeBattle('city');return out;}
                  actor3.morale=130;const team3=b3.e.filter(unit=>unit.hp>0),actorHp3=actor3.hp,targets3=team3.filter(unit=>unit!==actor3).map(unit=>({id:unit.id,hp:unit.hp}));
                  c.perform(actor3);const event3=b3.events.at(-1);
                  out.crossBattle={npcId:crossProbe.npcId,targetMode:actor3.nlCDescriptor?.sourceTargetMode,actorId:actor3.id,actorHpBefore:actorHp3,actorHpAfter:actor3.hp,
                    targetsBefore:targets3,allyHits:(event3?.hits||[]).filter(hit=>hit.team===actor3.team&&hit.slot!==actor3.slot),
                    snapshot:event3?.state?.e?.map(unit=>({id:unit.id,hp:unit.hp}))};
                  q.closeBattle('city');
                  const healProbe=c.skillProbe('Tử Sanh');
                  if(!healProbe){out.selfHeal={error:'missing source self-heal skill'};return out;}
                  const g4=q.getGame(),cleared4={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==healProbe.npcId)cleared4[npc.id]=true;}
                  g4.nlContentC={...(g4.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared4};
                  g4.cleared=[...new Set([...(g4.cleared||[]),1])];g4.nlClassicA={...(g4.nlClassicA||{}),orders:10};q.setGame(g4);
                  if(!c.startNpc(healProbe.npcId)){out.selfHeal={error:'self-heal NPC failed prerequisites',npcId:healProbe.npcId};return out;}
                  const b4=q.debugBattle();if(!b4){out.selfHeal={error:'self-heal native P2 battle did not start'};return out;}
                  b4.next=Date.now()+999999;
                  const actor4=b4.e.find(unit=>unit.hp>0&&(unit.skill==='Tử Sanh'||unit.nlCDescriptor?.tag==='Tử Sanh'));
                  if(!actor4){out.selfHeal={error:'self-heal skill unit missing',npcId:healProbe.npcId};q.closeBattle('city');return out;}
                  actor4.morale=130;actor4.hp=Math.max(1,actor4.maxHp-Math.min(1000,Math.floor(actor4.maxHp/2)));
                  const healBefore=actor4.hp,healSlot=actor4.slot,healTeam=actor4.team;c.perform(actor4);const event4=b4.events.at(-1);
                  out.selfHeal={npcId:healProbe.npcId,mode:actor4.nlCDescriptor?.pattern,targetMode:actor4.nlCDescriptor?.sourceHealTargetMode,
                    coefficient:actor4.nlCDescriptor?.mult,hpBefore:healBefore,hpAfter:actor4.hp,healHits:(event4?.hits||[]).filter(hit=>hit.heal&&hit.slot===healSlot&&hit.team===healTeam),
                    snapshot:event4?.state?.e?.find(unit=>unit.id===actor4.id)?.hp};
                  q.closeBattle('city');
                  const targetProbe=c.skillProbe('Tập Kích');
                  if(!targetProbe){out.lowTroop={error:'missing least-troop source skill'};return out;}
                  const g5=q.getGame(),cleared5={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==targetProbe.npcId)cleared5[npc.id]=true;}
                  g5.nlContentC={...(g5.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared5};
                  g5.cleared=[...new Set([...(g5.cleared||[]),1])];g5.nlClassicA={...(g5.nlClassicA||{}),orders:10};
                  const lineup=(g5.roster||[]).filter(id=>g5.hero?.[id]).slice(0,3);
                  for(const id of lineup)g5.hero[id].troops=Math.max(30,g5.hero[id].troops||0);
                  g5.slots=[...lineup,...Array(9-lineup.length).fill(null)];q.setGame(g5);
                  if(!c.startNpc(targetProbe.npcId)){out.lowTroop={error:'least-troop source NPC failed prerequisites',npcId:targetProbe.npcId};return out;}
                  const b5=q.debugBattle();if(!b5){out.lowTroop={error:'least-troop native P2 battle did not start'};return out;}
                  b5.next=Date.now()+999999;
                  const actor5=b5.e.find(unit=>unit.hp>0&&(unit.skill==='Tập Kích'||unit.nlCDescriptor?.tag==='Tập Kích'));
                  if(!actor5){out.lowTroop={error:'least-troop source unit missing',npcId:targetProbe.npcId};q.closeBattle('city');return out;}
                  actor5.morale=100;const candidates5=b5.p.filter(unit=>unit.hp>0);
                  candidates5.forEach((unit,index)=>{unit.troops=999;unit.hp=Math.max(1,Math.floor(unit.maxHp*[.25,.5,.75][index]));});
                  const expected5=[...candidates5].sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0],beforeExpectedHp=expected5.hp,
                    expectedMultiplier=1+.5*(1-beforeExpectedHp/Math.max(1,expected5.maxHp));
                  c.perform(actor5);const event5=b5.events.at(-1),targetHit=(event5?.hits||[]).find(hit=>hit.team==='p');
                  out.lowTroop={npcId:targetProbe.npcId,targetMode:actor5.nlCDescriptor?.sourceTargetMode,
                    scaling:actor5.nlCDescriptor?.sourceLowTroopScaling,expectedTarget:{id:expected5.id,slot:expected5.slot},expectedHpBefore:beforeExpectedHp,
                    expectedMultiplier,targetHit,targets:candidates5.map(unit=>({id:unit.id,slot:unit.slot,hp:unit.hp,maxHp:unit.maxHp,troops:unit.troops}))};
                  const statusNames=['Kịch Độc','Phản Kích','Khôi Hồi','Đồng Tường'],statusApplications={};
                  for(const name of statusNames){const statusProbe=c.skillProbe(name);if(!statusProbe){out.statusApplications={error:'missing source status skill '+name};return out;}
                    statusApplications[name]=c.mobileSourceApplications(statusProbe.skill,statusProbe.effects).map(app=>({sourceId:app.sourceId,sourceName:app.sourceName,kind:app.kind,scope:app.scope,turns:app.turns,chance:app.chance,values:app.values,formulaClassification:app.formulaClassification,valueEvidence:app.valueEvidence,unresolvedMechanics:app.unresolvedMechanics||[]}));}
                  out.statusApplications=statusApplications;
                  const extendedNames=['Bạo Nộ Chiến Hống','Khu Đuổi','Uy Dương','Phản Kế','Bát Trận Đồ','Kiêu Tướng','Kính Độ Chúng Sinh','Thái Bình Yếu Thuật'],extendedApplications={};
                  for(const name of extendedNames){const probe=c.skillProbe(name);if(!probe){out.extendedApplications={error:'missing source scope skill '+name};return out;}
                    extendedApplications[name]=c.mobileSourceApplications(probe.skill,probe.effects).map(app=>({sourceId:app.sourceId,sourceName:app.sourceName,scope:app.scope,mechanic:app.mechanic,turns:app.turns,chance:app.chance,values:app.values,pvpMax:app.pvpMax,pvpDisabled:!!app.pvpDisabled,pvpLimitClassification:app.pvpLimitClassification,targetMetricClassification:app.targetMetricClassification,formulaClassification:app.formulaClassification}));}
                  out.extendedApplications=extendedApplications;
                  const poisonProbe=c.skillProbe('Kịch Độc');
                  q.closeBattle('city');
                  const g6=q.getGame(),cleared6={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==poisonProbe.npcId)cleared6[npc.id]=true;}
                  g6.nlContentC={...(g6.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared6};
                  g6.cleared=[...new Set([...(g6.cleared||[]),1])];g6.nlClassicA={...(g6.nlClassicA||{}),orders:10};
                  const lineup6=(g6.roster||[]).filter(id=>g6.hero?.[id]).slice(0,3);
                  for(const id of lineup6)g6.hero[id].troops=Math.max(30,g6.hero[id].troops||0);
                  g6.slots=[...lineup6,...Array(9-lineup6.length).fill(null)];q.setGame(g6);
                  if(!c.startNpc(poisonProbe.npcId)){const check=q.getGame();out.poisonBattle={error:'poison source NPC failed prerequisites',npcId:poisonProbe.npcId,mapId:poisonProbe.mapId,ready:c.readyNpc(poisonProbe.npcId),orders:check.nlClassicA?.orders,clearedOne:check.cleared?.includes(1),playerLineup:(check.slots||[]).filter(Boolean).map(id=>({id,troops:check.hero?.[id]?.troops})),battleActive:!!q.debugBattle()};return out;}
                  const b6=q.debugBattle();if(!b6){out.poisonBattle={error:'poison native P2 battle did not start'};return out;}
                  b6.next=Date.now()+999999;
                  const actor6=b6.e.find(unit=>unit.hp>0&&(unit.skill==='Kịch Độc'||unit.nlCDescriptor?.tag==='Kịch Độc'));
                  if(!actor6){out.poisonBattle={error:'poison source unit missing',npcId:poisonProbe.npcId};q.closeBattle('city');return out;}
                  actor6.morale=100;c.perform(actor6);const poisonEvent=b6.events.at(-1),poisonHit=(poisonEvent?.hits||[]).find(hit=>hit.team==='p'),poisonTarget=poisonHit&&b6.p.find(unit=>unit.slot===poisonHit.slot),poisonStatus=poisonTarget?.effects.find(effect=>effect.kind==='mobile-source-poison');
                  const replayPoison=poisonEvent?.state?.p?.find(unit=>unit.id===poisonTarget?.id)?.effects?.find(effect=>effect.kind==='mobile-source-poison');
                  const hpBeforeTick=poisonTarget?.hp;if(poisonTarget)poisonTarget.morale=0;if(poisonTarget)c.perform(poisonTarget);
                  const tickEvent=b6.events.at(-1),tickHit=(tickEvent?.hits||[]).find(hit=>hit.team==='p'&&hit.slot===poisonTarget?.slot&&hit.mobilePeriodic);
                  out.poisonBattle={npcId:poisonProbe.npcId,sourceApplication:actor6.nlCDescriptor?.sourceApplications?.find(app=>app.sourceId==='1'),targetId:poisonTarget?.id,
                    targetHpAfterSkill:poisonTarget?.hp,poisonStatus:poisonStatus&&{turns:poisonStatus.turns,values:poisonStatus.mobileSourceValues,source:poisonStatus.mobileSource},
                    replayStatus:replayPoison&&{turns:replayPoison.turns,values:replayPoison.mobileSourceValues,source:replayPoison.mobileSource},hpBeforeTick,tickHit,tickEventSnapshotHp:tickEvent?.state?.p?.find(unit=>unit.id===poisonTarget?.id)?.hp};
                  const counterProbe=c.skillProbe('Phản Kích'),counterApp=c.mobileSourceApplications(counterProbe.skill,counterProbe.effects).find(app=>app.sourceId==='6');
                  actor6.nlMobileTroop={...(actor6.nlMobileTroop||{}),strikeBack:.75};const counterApplied=c.applyMobileSourceStatus(actor6,counterApp);
                  for(const unit of b6.e)if(unit!==actor6)unit.hp=0;
                  actor6.morale=0;poisonTarget.morale=0;const hpBeforeCounter=poisonTarget.hp;c.perform(poisonTarget);const counterEvent=b6.events.at(-1);
                  out.counterBattle={statusApplied:counterApplied,source:actor6.effects.find(effect=>effect.kind==='mobile-source-counter-up')?.mobileSource,
                    values:actor6.effects.find(effect=>effect.kind==='mobile-source-counter-up')?.mobileSourceValues,hpBefore:hpBeforeCounter,hpAfter:poisonTarget.hp,
                    counterHits:(counterEvent?.hits||[]).filter(hit=>hit.mobileCounter),replayCounterHits:(counterEvent?.state?.p||[]).map(unit=>({id:unit.id,hp:unit.hp}))};
                  const regenProbe=c.skillProbe('Khôi Hồi'),regenApp=c.mobileSourceApplications(regenProbe.skill,regenProbe.effects).find(app=>app.sourceId==='25');
                  actor6.hp=Math.max(1,actor6.maxHp-Math.max(20,Math.floor(actor6.maxHp/2)));const hpBeforeRegen=actor6.hp,regenApplied=c.applyMobileSourceStatus(actor6,regenApp);
                  actor6.morale=0;c.perform(actor6);const regenEvent=b6.events.at(-1),regenHit=(regenEvent?.hits||[]).find(hit=>hit.team==='e'&&hit.slot===actor6.slot&&hit.heal&&hit.mobilePeriodic);
                  out.regenBattle={statusApplied:regenApplied,hpBefore:hpBeforeRegen,hpAfter:actor6.hp,tickHit:regenHit,
                    replayHp:regenEvent?.state?.e?.find(unit=>unit.id===actor6.id)?.hp,source:actor6.effects.find(effect=>effect.kind==='mobile-source-regen')?.mobileSource};
                  const shieldProbe=c.skillProbe('Đồng Tường'),shieldApp=c.mobileSourceApplications(shieldProbe.skill,shieldProbe.effects).find(app=>app.sourceId==='3');
                  poisonTarget.hp=poisonTarget.maxHp;const shieldApplied=c.applyMobileSourceStatus(poisonTarget,shieldApp),hpBeforeShieldHit=poisonTarget.hp,
                    shieldHit=c.p2Hit(actor6,poisonTarget,'physical',1);
                  out.shieldBattle={statusApplied:shieldApplied,hpBefore:hpBeforeShieldHit,hpAfter:poisonTarget.hp,hit:shieldHit,
                    source:poisonTarget.effects.find(effect=>effect.kind==='mobile-damage-one')?.mobileSource};
                  q.closeBattle('city');
                  const dispelProbe=c.skillProbe('Khu Đuổi'),g7=q.getGame(),cleared7={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==dispelProbe.npcId)cleared7[npc.id]=true;}
                  g7.nlContentC={...(g7.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared7};
                  g7.cleared=[...new Set([...(g7.cleared||[]),1])];g7.nlClassicA={...(g7.nlClassicA||{}),orders:10};
                  const lineup7=(g7.roster||[]).filter(id=>g7.hero?.[id]).slice(0,3);
                  for(const id of lineup7)g7.hero[id].troops=Math.max(30,g7.hero[id].troops||0);
                  g7.slots=[...lineup7,...Array(9-lineup7.length).fill(null)];q.setGame(g7);
                  if(!c.startNpc(dispelProbe.npcId)){out.dispelBattle={error:'dispel source NPC failed prerequisites',npcId:dispelProbe.npcId};return out;}
                  const b7=q.debugBattle();if(!b7){out.dispelBattle={error:'dispel native P2 battle did not start'};return out;}
                  b7.next=Date.now()+999999;
                  const actor7=b7.e.find(unit=>unit.hp>0&&(unit.skill==='Khu Đuổi'||unit.nlCDescriptor?.tag==='Khu Đuổi'));
                  if(!actor7){out.dispelBattle={error:'dispel source unit missing',npcId:dispelProbe.npcId};q.closeBattle('city');return out;}
                  const dispelApp=actor7.nlCDescriptor?.sourceApplications?.find(app=>app.sourceId==='47');
                  for(const unit of b7.p.filter(unit=>unit.hp>0))c.applyMobileSourceStatus(unit,{sourceId:'smoke-beneficial',sourceName:'Smoke beneficial',kind:'mobile-source-attack-up',turns:2,values:{outgoingDamageMultiplier:1.2},formulaClassification:'SMOKE_SETUP'});
                  const buffsBefore=b7.p.filter(unit=>unit.effects.some(effect=>effect.kind==='mobile-source-attack-up')).length;
                  actor7.morale=100;c.perform(actor7);const dispelEvent=b7.events.at(-1);
                  out.dispelBattle={npcId:dispelProbe.npcId,application:dispelApp&&{scope:dispelApp.scope,mechanic:dispelApp.mechanic,formulaClassification:dispelApp.formulaClassification},
                    buffsBefore,buffsAfter:b7.p.filter(unit=>unit.effects.some(effect=>effect.kind==='mobile-source-attack-up')).length,
                    replayBuffsAfter:(dispelEvent?.state?.p||[]).filter(unit=>unit.effects?.some(effect=>effect.kind==='mobile-source-attack-up')).length,
                    sourceHits:dispelEvent?.hits,description:dispelEvent?.description};
                  const pvpKinds=['mobile-source-attack-up','mobile-source-physical-attack-up','mobile-source-magic-attack-up'];
                  for(const unit of b7.p.filter(unit=>unit.hp>0))for(const [index,kind] of pvpKinds.entries())c.applyMobileSourceStatus(unit,{sourceId:'smoke-pvp-'+index,sourceName:'Smoke PvP buff '+index,kind,turns:2,values:{},formulaClassification:'SMOKE_SETUP'});
                  const pvpBuffCount=unit=>unit.effects.filter(effect=>pvpKinds.includes(effect.kind)).length,pvpBefore=b7.p.filter(unit=>unit.hp>0).map(unit=>({id:unit.id,count:pvpBuffCount(unit)}));
                  b7.mode='cltq';actor7.morale=100;c.perform(actor7);const pvpDispelEvent=b7.events.at(-1);
                  out.pvpDispelBattle={classification:'LOCAL_CLTQ_P2_MODE_SMOKE',application:dispelApp&&{scope:dispelApp.scope,mechanic:dispelApp.mechanic,pvpMax:dispelApp.pvpMax,pvpLimitClassification:dispelApp.pvpLimitClassification},
                    before:pvpBefore,after:b7.p.filter(unit=>unit.hp>0).map(unit=>({id:unit.id,count:pvpBuffCount(unit)})),
                    replay:(pvpDispelEvent?.state?.p||[]).map(unit=>({id:unit.id,count:(unit.effects||[]).filter(effect=>pvpKinds.includes(effect.kind)).length}))};
                  const highestProbe=c.skillProbe('Thái Bình Yếu Thuật'),highestApp=c.mobileSourceApplications(highestProbe.skill,highestProbe.effects).find(app=>app.sourceId==='2'),
                    lowProbe=c.skillProbe('Kiêu Tướng'),lowApp=c.mobileSourceApplications(lowProbe.skill,lowProbe.effects).find(app=>app.sourceId==='37'),
                    selfTopProbe=c.skillProbe('Bát Trận Đồ'),selfTopApp=c.mobileSourceApplications(selfTopProbe.skill,selfTopProbe.effects).find(app=>app.sourceId==='33'),
                    topBuffProbe=c.skillProbe('Kính Độ Chúng Sinh'),topBuffApp=c.mobileSourceApplications(topBuffProbe.skill,topBuffProbe.effects).find(app=>app.sourceId==='12');
                  if(!highestApp||!lowApp||!selfTopApp||!topBuffApp){out.sourceTargetApplications={highestEnemy:{skill:highestProbe.skill.desc,effects:highestProbe.effects},lowestAlly:{skill:lowProbe.skill.desc,effects:lowProbe.effects},selfAndHighestAlly:{skill:selfTopProbe.skill.desc,effects:selfTopProbe.effects},highestAlly:{skill:topBuffProbe.skill.desc,effects:topBuffProbe.effects}};q.closeBattle('city');return out;}
                  const highestEnemyTargets=c.mobileSourceApplicationTargets(actor7,{actorTeam:'e',hits:[]},highestApp,actor7.nlCDescriptor),lowestAllyTargets=c.mobileSourceApplicationTargets(actor7,{actorTeam:'e',hits:[]},lowApp,actor7.nlCDescriptor),
                    selfTopTargets=c.mobileSourceApplicationTargets(actor7,{actorTeam:'e',hits:[]},selfTopApp,actor7.nlCDescriptor),highestAllyTargets=c.mobileSourceApplicationTargets(actor7,{actorTeam:'e',hits:[]},topBuffApp,actor7.nlCDescriptor);
                  out.sourceTargets={highestEnemy:{actual:highestEnemyTargets.map(unit=>unit.id),expected:[...b7.p].filter(unit=>unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot).slice(0,1).map(unit=>unit.id)},
                    lowestAlly:{actual:lowestAllyTargets.map(unit=>unit.id),expected:[...b7.e].filter(unit=>unit.hp>0).sort((a,b)=>a.hp-b.hp||a.slot-b.slot).slice(0,1).map(unit=>unit.id)},
                    selfAndHighestAlly:{actual:selfTopTargets.map(unit=>unit.id),expected:[actor7.id,...[...b7.e].filter(unit=>unit!==actor7&&unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot).slice(0,1).map(unit=>unit.id)]},
                    highestAlly:{actual:highestAllyTargets.map(unit=>unit.id),expected:[...b7.e].filter(unit=>unit.hp>0).sort((a,b)=>b.hp-a.hp||a.slot-b.slot).slice(0,1).map(unit=>unit.id)}};
                  q.closeBattle('city');
                  const chaosProbe=c.skillProbe('Thái Bình Yếu Thuật'),g8=q.getGame(),cleared8={};
                  for(let i=1;i<=400;i++){const map=c.map('wiki-map-'+i);if(!map)continue;
                    for(const npc of map.npcs||[])if(npc.id!==chaosProbe.npcId)cleared8[npc.id]=true;}
                  g8.nlContentC={...(g8.nlContentC||{}),mobileCommanderLevel:1000,cleared:cleared8};
                  g8.cleared=[...new Set([...(g8.cleared||[]),1])];g8.nlClassicA={...(g8.nlClassicA||{}),orders:10};
                  const lineup8=(g8.roster||[]).filter(id=>g8.hero?.[id]).slice(0,3);
                  for(const id of lineup8)g8.hero[id].troops=Math.max(30,g8.hero[id].troops||0);
                  g8.slots=[...lineup8,...Array(9-lineup8.length).fill(null)];q.setGame(g8);
                  if(!c.startNpc(chaosProbe.npcId)){out.chaosBattle={error:'chaos source NPC failed prerequisites',npcId:chaosProbe.npcId};return out;}
                  const b8=q.debugBattle();if(!b8){out.chaosBattle={error:'chaos native P2 battle did not start'};return out;}
                  b8.next=Date.now()+999999;
                  const actor8=b8.e.find(unit=>unit.hp>0&&(unit.skill==='Thái Bình Yếu Thuật'||unit.nlCDescriptor?.tag==='Thái Bình Yếu Thuật'));
                  if(!actor8){out.chaosBattle={error:'chaos source unit missing',npcId:chaosProbe.npcId};q.closeBattle('city');return out;}
                  const chaosApp=actor8.nlCDescriptor?.sourceApplications?.find(app=>app.sourceId==='2');actor8.morale=100;c.perform(actor8);
                  const chaosEvent=b8.events.at(-1),chaosExpected=c.mobileSourceApplicationTargets(actor8,{actorTeam:'e',hits:[]},chaosApp,actor8.nlCDescriptor),
                    chaosActual=b8.p.filter(unit=>unit.effects.some(effect=>effect.kind==='mobile-source-control')),
                    replayChaos=chaosEvent?.state?.p?.filter(unit=>unit.effects?.some(effect=>effect.kind==='mobile-source-control'))||[];
                  out.chaosBattle={npcId:chaosProbe.npcId,sourceApplication:chaosApp&&{scope:chaosApp.scope,turns:chaosApp.turns,kind:chaosApp.kind,targetMetricClassification:chaosApp.targetMetricClassification},
                    expectedTarget:chaosExpected[0]?.id,actualTargets:chaosActual.map(unit=>({id:unit.id,turns:unit.effects.find(effect=>effect.kind==='mobile-source-control')?.turns})),
                    replayTargets:replayChaos.map(unit=>({id:unit.id,turns:unit.effects.find(effect=>effect.kind==='mobile-source-control')?.turns})),eventMode:chaosEvent?.mode};
                  q.closeBattle('city');return out;
                }"""
            )
            browser.close()
    finally:
        server.shutdown()

    assert not errors, f"browser page errors: {errors}"
    assert result.get("saveVersion") == 5, result
    assert result.get("moraleAuditUnits", 0) > 0, result
    replay_allies = result.get("eventSnapshotMorales", {}).get("allies") or []
    replay_enemies = result.get("eventSnapshotMorales", {}).get("enemies") or []
    assert replay_allies and next((row["morale"] for row in replay_allies if row["id"] == result["actorId"]), None) == 100, result
    assert replay_enemies and all(row["morale"] == 45 for row in replay_enemies), result
    assert result.get("actorMorale") == 100, result
    ally_states = result.get("allyStates") or []
    assert ally_states and next((row["morale"] for row in ally_states if row["id"] == result["actorId"]), None) == 100, result
    assert all(row["morale"] == 110 for row in ally_states if row["id"] != result["actorId"]), result
    assert result.get("enemyMorales") and all(value == 45 for value in result["enemyMorales"]), result
    assert {row.get("scope") for row in result.get("changes", [])} == {"allies", "enemies"}, result
    assert len(result["changes"]) == len(result["allyMorales"]) + len(result["enemyMorales"]), result
    buff = result.get("buffCheck") or {}
    assert not buff.get("error"), result
    source_stats = [row for row in (buff.get("sourceApplications") or []) if row.get("sourceId", "").startswith("skill-stat:")]
    assert source_stats and source_stats[0].get("values", {}).get("outgoingDamageMultiplier") == 1.2, result
    buff_allies = buff.get("allies") or []
    assert len(buff_allies) >= 2 and all(any(effect.get("values", {}).get("outgoingDamageMultiplier") == 1.2 and effect.get("turns") == 2 for effect in ally.get("effects", [])) for ally in buff_allies), result
    replay_buff_allies = buff.get("replayEffects") or []
    assert all(any(effect.get("values", {}).get("outgoingDamageMultiplier") == 1.2 and effect.get("turns") == 2 for effect in ally.get("effects", [])) for ally in replay_buff_allies if any(effect.get("values", {}).get("outgoingDamageMultiplier") == 1.2 for effect in ally.get("effects", []))), result
    cross = result.get("crossBattle") or {}
    assert not cross.get("error") and cross.get("targetMode") == "ALL_UNITS_EXCEPT_SELF", result
    cross_targets = cross.get("targetsBefore") or []
    cross_hits = cross.get("allyHits") or []
    assert len(cross_targets) >= 1 and len(cross_hits) == len(cross_targets), result
    assert all(hit.get("mobileSourceCrossTeam") and hit.get("amount", 0) > 0 for hit in cross_hits), result
    assert all(hit.get("nlProjectMoraleDamage", {}).get("moraleAtCast") == 130 and hit["nlProjectMoraleDamage"]["bonusPercent"] == 30 and hit["nlProjectMoraleDamage"]["multiplier"] == 1.3 for hit in cross_hits), result
    assert all((row.get("hp", 0) < next(target["hp"] for target in cross_targets if target["id"] == row["id"]))
               for row in (cross.get("snapshot") or []) if row["id"] in {target["id"] for target in cross_targets}), result
    self_heal = result.get("selfHeal") or {}
    assert not self_heal.get("error") and self_heal.get("mode") == "heal" and self_heal.get("targetMode") == "SELF", result
    assert self_heal.get("coefficient") == 2.94 and self_heal.get("hpAfter", 0) > self_heal.get("hpBefore", 0), result
    assert any(hit.get("amount", 0) > 0 for hit in self_heal.get("healHits", [])), result
    assert all("nlProjectMoraleDamage" not in hit for hit in self_heal.get("healHits", [])), result
    low_troop = result.get("lowTroop") or {}
    assert not low_troop.get("error") and low_troop.get("targetMode") == "LEAST_TROOPS", result
    assert low_troop.get("scaling") == "SIMULATED_LINEAR_50_PERCENT_AT_ZERO_CURRENT_HP", result
    assert low_troop.get("targetHit", {}).get("slot") == low_troop.get("expectedTarget", {}).get("slot"), result
    assert low_troop.get("targetHit", {}).get("nlProjectMoraleDamage", {}).get("multiplier") == 1, result
    assert low_troop.get("targetHit", {}).get("mobileSourceLowTroopScaling") == low_troop.get("scaling"), result
    assert abs(low_troop.get("targetHit", {}).get("mobileSourceLowTroopMultiplier", 0)-low_troop.get("expectedMultiplier", 0)) < 1e-6, result
    status_apps = result.get("statusApplications") or {}
    poison_app = next((app for app in status_apps.get("Kịch Độc", []) if app.get("sourceId") == "1"), None)
    counter_app = next((app for app in status_apps.get("Phản Kích", []) if app.get("sourceId") == "6"), None)
    regen_app = next((app for app in status_apps.get("Khôi Hồi", []) if app.get("sourceId") == "25"), None)
    shield_app = next((app for app in status_apps.get("Đồng Tường", []) if app.get("sourceId") == "3"), None)
    assert poison_app and poison_app.get("scope") == "targets" and poison_app.get("values", {}).get("currentTroopLossRatio") == 0.05, result
    assert str(poison_app.get("formulaClassification", "")).startswith("SIMULATED_DEFAULT_"), result
    assert counter_app and counter_app.get("values", {}).get("counterChanceAdd") == 0.25, result
    assert counter_app.get("unresolvedMechanics") == ["SOURCE_COUNTER_CHANCE_MAGNITUDE_SEMANTICS_NOT_PUBLISHED"], result
    assert regen_app and regen_app.get("scope") == "allies" and regen_app.get("values", {}).get("maxTroopHealRatio") == 0.05, result
    assert shield_app and shield_app.get("scope") == "allies" and shield_app.get("turns") == 2 and abs(shield_app.get("chance", 0)-0.35) < 1e-6, result
    poison_battle = result.get("poisonBattle") or {}
    assert poison_battle.get("poisonStatus", {}).get("values", {}).get("currentTroopLossRatio") == 0.05, result
    assert poison_battle.get("replayStatus", {}).get("source", {}).get("formulaClassification", "").startswith("SIMULATED_DEFAULT_"), result
    assert poison_battle.get("tickHit", {}).get("mobilePeriodic") and poison_battle.get("tickHit", {}).get("amount", 0) > 0, result
    assert poison_battle.get("tickEventSnapshotHp", 0) < poison_battle.get("hpBeforeTick", 0), result
    counter_battle = result.get("counterBattle") or {}
    assert counter_battle.get("statusApplied") and counter_battle.get("values", {}).get("counterChanceAdd") == 0.25, result
    assert counter_battle.get("counterHits") and counter_battle["counterHits"][0].get("mobileCounter"), result
    regen_battle = result.get("regenBattle") or {}
    assert regen_battle.get("statusApplied") and regen_battle.get("tickHit", {}).get("mobilePeriodic"), result
    assert regen_battle.get("tickHit", {}).get("amount", 0) > 0 and regen_battle.get("replayHp", 0) > regen_battle.get("hpBefore", 0), result
    shield_battle = result.get("shieldBattle") or {}
    assert shield_battle.get("statusApplied") and shield_battle.get("source", {}).get("formulaClassification") == "SOURCE_DAMAGE_CAPPED_TO_ONE", result
    assert shield_battle.get("hit", {}).get("amount") == 1 and shield_battle.get("hpAfter") == shield_battle.get("hpBefore") - 1, result
    applications = result.get("extendedApplications") or {}
    assert not applications.get("error"), result
    def find_app(skill_name: str, source_id: str) -> dict:
        return next((row for row in applications.get(skill_name, []) if row.get("sourceId") == source_id), {})
    rage = find_app("Bạo Nộ Chiến Hống", "47")
    assert rage.get("scope") == "targets" and rage.get("mechanic") == "instant-dispel-limited", result
    assert rage.get("values", {}).get("count") == 1 and abs(rage.get("chance", 0) - 0.8) < 1e-6, result
    assert rage.get("pvpDisabled") is True, result
    assert find_app("Khu Đuổi", "47").get("scope") == "enemies", result
    assert find_app("Khu Đuổi", "47").get("mechanic") == "instant-dispel-all", result
    assert find_app("Khu Đuổi", "47").get("pvpMax") == 2, result
    uy_duong = find_app("Uy Dương", "43")
    phan_ke = find_app("Phản Kế", "43")
    assert uy_duong.get("scope") == "allies" and abs(uy_duong.get("chance", 0) - 0.25) < 1e-6, result
    assert uy_duong.get("pvpMax") == 2, result
    assert phan_ke.get("scope") == "allies" and phan_ke.get("chance") == 1, result
    assert phan_ke.get("pvpMax") == 2, result
    assert find_app("Bát Trận Đồ", "33").get("scope") == "self-and-highest-ally", result
    assert find_app("Kiêu Tướng", "37").get("scope") == "lowest-ally", result
    assert find_app("Kính Độ Chúng Sinh", "12").get("scope") == "highest-ally", result
    assert find_app("Kính Độ Chúng Sinh", "37").get("scope") == "lowest-ally", result
    assert find_app("Thái Bình Yếu Thuật", "2").get("scope") == "highest-enemy", result
    for skill_name, source_id in [("Bát Trận Đồ", "33"), ("Kiêu Tướng", "37"), ("Kính Độ Chúng Sinh", "12"), ("Thái Bình Yếu Thuật", "2")]:
        assert find_app(skill_name, source_id).get("targetMetricClassification") == "SIMULATED_CURRENT_HP_PROXY_FOR_SOURCE_TROOP_RANKING", result
    dispel_battle = result.get("dispelBattle") or {}
    assert dispel_battle.get("application", {}).get("scope") == "enemies", result
    assert dispel_battle.get("application", {}).get("mechanic") == "instant-dispel-all", result
    assert dispel_battle.get("buffsBefore", 0) > 0 and dispel_battle.get("buffsAfter") == 0, result
    assert dispel_battle.get("replayBuffsAfter") == 0, result
    pvp_dispel = result.get("pvpDispelBattle") or {}
    assert pvp_dispel.get("classification") == "LOCAL_CLTQ_P2_MODE_SMOKE", result
    assert pvp_dispel.get("application", {}).get("pvpMax") == 2, result
    assert pvp_dispel.get("before") and all(row.get("count") == 3 for row in pvp_dispel["before"]), result
    assert pvp_dispel.get("after") and all(row.get("count") == 1 for row in pvp_dispel["after"]), result
    assert pvp_dispel.get("replay") and all(row.get("count") == 1 for row in pvp_dispel["replay"] if row.get("id") in {x["id"] for x in pvp_dispel["after"]}), result
    targets = result.get("sourceTargets") or {}
    assert targets, result
    assert targets and all(row.get("actual") == row.get("expected") and row.get("actual") for row in targets.values()), result
    chaos = result.get("chaosBattle") or {}
    assert chaos.get("sourceApplication", {}).get("scope") == "highest-enemy", result
    assert chaos.get("sourceApplication", {}).get("targetMetricClassification") == "SIMULATED_CURRENT_HP_PROXY_FOR_SOURCE_TROOP_RANKING", result
    assert chaos.get("actualTargets") == [{"id": chaos.get("expectedTarget"), "turns": 1}], result
    assert chaos.get("replayTargets") == chaos.get("actualTargets"), result
    print("PASS P2 morale/stat, cross-team damage, self-heal, source target scopes, PvE/PvP dispel caps, chaos control, periodic status, replay and Save v5")
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
