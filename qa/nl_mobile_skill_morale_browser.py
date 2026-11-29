#!/usr/bin/env python3
"""Focused native P2 smoke for source-literal Mobile morale clauses."""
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
    print("PASS native P2 applies source morale and stat effects, preserves replay snapshots and Save v5")
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
