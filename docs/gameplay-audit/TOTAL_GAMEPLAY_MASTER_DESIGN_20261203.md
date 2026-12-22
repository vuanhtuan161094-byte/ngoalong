# TOTAL GAMEPLAY MASTER DESIGN — A–G
Owner locks 2026-12-03; exact input ref 7a0246e7d9f7f8acb8b01232e4fde3803d35e2db. Historical locks below retain provenance; historical pending-stage statements are superseded by G approval. ONE GAME, Native P2, Save v5, Web only, ART HOLD, existing branch, no merge/version bump/Codex Cloud. Luna owns UI/UX/art. 
## Precedence and conflicts
G01C/G09B: opt-in seasonal namespace, no destructive reset. G04C/F02/F08: lazy deterministic simulated extension only after canonical completion, original maps and tower500 unchanged. G06C/F11B: offline AI online-style experience, explicitly labelled AI/offline. A03/C08: hall and commander independent; use explicit gate mapping, never direct source city scale on hall. F06: three daily repeat victories per NPC, corrected in F closure audit. F04 screen contract 20 is native baseline, total 500. B/C/D/E retain stable identity, actual ownership and one settlement. No unsupported source parity claims.
## Implementation batches
| Batch | Deliverable | Acceptance |
|---|---|---|
| I01 | Progression and gate ownership, fix unreachable elite gate, preserve true progress vs legacy band | Shared predicate, earned gate evidence, no retroactive save loss |
| I02 | Heroes and military, individual acquisition/eligibility, shared formation | native actual transaction/consumer, no duplicate ownership |
| I03 | P2 status/trigger coverage, settlement, replay | per-hit/compound cases, one receipt and no replay mutation |
| I04 | Economy and item legal source/sink, city transactions | per-ID coverage, overflow, refunds, no duplicated resource |
| I05 | Canonical campaign, world and side activities | graph and earned checkpoints, final map, defeat recovery |
| I06 | Seasons, lazy generated world, AI rivals, renewable endgame, save | stable IDs/seeds, bounded generation and payout, no destructive reset, offline truthfulness |
| I07 | ONE GAME final acceptance | exact-SHA playable offline HTML, legal journey, save/reload, focused runtime checks |
Do large coherent batches, no duplicate QA loops, no UI redesign. Existing functioning mechanisms retained; numeric simulated defaults explicitly documented; no free debug grants. Source inspections and fixtures are not earned acceptance. If CI blocked by Luna presentation, report exact blocker separately.
## A_PROGRESSION
Source: A_PROGRESSION_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03. Source audit baseline 42a60557d7f3f88964f87872d21bdc75fe1b3464. This supersedes pending A decisions in A_PROGRESSION_DECISIONS_20261203.md (not the historical record). ONE GAME, Save v5, Web desktop only, no merge/version bump/Codex Cloud. Luna owns presentation.
| ID | Locked decision |
|---|---|
| A01B | Choose country and one eligible starter hero; preserve existing IDs and validate native starter eligibility; no free extra grant. |
| A02B | Main city limits development, with individual system prerequisites. |
| A03B | Source-backed Mobile conditions plus actual game progress; separate compatibility and actual progress; no direct import of incompatible scales. |
| A04B | Mobile main campaign; legacy preserved for Save compatibility or explicitly distinct activity. |
| A05B | City, heroes, military, campaign and optional side systems form core loop. |
| A06B | Short optional guidance using existing tasks and actions. |
| A07B | Early/mid/late based on city, campaign and military milestones, not elapsed days. |
| A08B | Continue through existing activities and bounded renewable rewards; detailed endgame in G. |
| A09B | Optional daily/weekly activities with reasonable existing limits. |
| A10A | Preserve scoped city six-hour offline cap and legacy rules. |
| A11B | Legal recovery via production, reserves and low-level activities; no unlimited free resources. |
| A12 | Preserve Save v5, stable IDs, receipts, existing progress and migration. |

## B_HERO
Source: B_HERO_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03; baseline e6e68d29b069236c5f5a393d4897bd4efb3a010c. A01–A12 remain locked. ONE GAME, Save v5, Web only, no merge/version increment/Codex Cloud. Luna owns UI/art.
| Decision | Locked rule |
|---|---|
| B01B | One canonical identity; confirmed variants as quality/appearance; keep genuinely distinct source identities. |
| B02B | Retain source/ID-specific recruitment routes. |
| B03B | Duplicate grants only through legitimate item/source quality or benefit; no duplicate hero. |
| B04B | Existing breakthrough/rebirth structure plus city-linked cap; preserve earned levels in saves. |
| B05B | Individual quality, growth and awakening; bounded simulation for missing source facts. |
| B06B | Max 10 rebirths, reset level1, raise level cap; audit benefits and cost. |
| B07B | Identity/rank-specific skills and passives; bounded simulated missing coefficients/timing. |
| B08B | Receipt-backed legal demotion/inheritance/refund; prevent duplicate refunds. |
| B09B | Develop all eligible owned heroes, change formation outside battle. |
| B10B | Individual troop compatibility, specialties, growth and skills. |
No numeric formula changes approved by this document. Preserve stable IDs, source/derived/simulated distinction and legitimate existing investments; no duplicate receipts. No new gacha, universal shard reward, shared hero levels or invented universal quality ladder. Keep A01 approved country + one eligible starter as a deliberate project onboarding exception, not a claim that source renown rules were free. No gameplay implementation yet.

## C_MILITARY
Source: C_MILITARY_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03. Baseline 4e28c27499e4b7dd13b54f3bd9ac53b190cc9c62. A/B remain locked. ONE GAME, Save v5, Web only, no merge/version increment/Codex Cloud. Luna owns presentation.
| Decision | Rule |
|---|---|
| C01B | Mobile primary; legacy retained for Save compatibility and distinct valid content. |
| C02B | Individual compatible troop lines, one active troop per hero. |
| C03B | Keep tiers 0–7; combine barracks, hall, commander and individual prerequisites. |
| C04B | Keep change cost and existing shared reserve/troop strength authority. |
| C05B | Six attack/defense coefficients, crit/counter and source special rules; no duplicate effects. |
| C06B | 21 source traits, ranks1–3, one compatible equipped trait per hero. |
| C07B | Independent elite system, 16 forces/20 appearances, cap20, one eligible hero per appearance. |
| C08B | Keep hall scale, combine commander/campaign progression with hall to translate Mobile gates. |
| C09B | Preserve upgrade duration, materials, nation multiplier and independent appearance progression. |
| C10B | 3x3, max five generals; distinct formation effect counted once. |
| C11B | Existing separate naval activity and ships. |
| C12B | Casualties, reserves, reinforcement and legal defeat recovery. |
Do not introduce universal troop access, duplicate army economy or retroactive Save loss. Exact normalized thresholds are still to be calculated against earned progression. No implementation in this commit.

## D_COMBAT
Source: D_COMBAT_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03. Baseline d5ce1662fa4332b764be25f1f2e90c25183364c8. A–C remain locked. ONE GAME, Save v5, Web only, no merge/version change/Codex Cloud. Luna owns UI/art/renderer.
| Decision | Locked rule |
|---|---|
| D01B | One native P2; additional modules only adapters/extensions. |
| D02B | Existing turn, round, speed and action-order rules. |
| D03B | Automatic combat; player preparation via heroes, troops, deployment and formation. |
| D04B | Source morale costs/caps/recovery, bounded simulation where missing. |
| D05B | Front protection, row/column/all targeting and source exceptions. |
| D06B | Three current attack/defense lanes, source coefficients and legal modifiers counted once. |
| D07B | Source probabilities and conditions, event record, no infinite counters. |
| D08B | Per-ID conditions, duration, stacking cap, immunity, dispel. |
| D09B | Ordered per-hit/turn/condition/event triggers, no duplicate or infinite proc. |
| D10B | Troop strength limits, legal heal/shield/revival only where supported. |
| D11B | Known NPC source skills retained; missing data bounded role/difficulty fallback without hidden cheating. |
| D12B | Single settlement; recorded event playback, no replay damage or rewards. |
No replacement resolver, no manual skill casting, no new formula or numeric tuning authorized here. Existing NPC exact-parity waiver remains.

## E_ECONOMY_ITEM
Source: E_ECONOMY_ITEM_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03. Baseline 1a92786a77fb427ab0d14907ce2b2b908adef0a5.
A–D remain locked. ONE GAME; Native P2; Save v5; Web only; ART HOLD; no merge/version change/Codex Cloud. Luna owns UI/art/renderer.

| ID | Locked rule |
|---|---|
| E01B | One canonical balance per resource; preserve distinct source/local currencies and explicit legal adapters. |
| E02B | Preserve scoped manual escrow and legacy automatic collection; no duplicated output; six-hour offline cap. |
| E03B | Preserve hall prerequisites, build time, cost and unique building functions. |
| E04B | Preserve native market/shop/merchant exchange, quotes and caps; no arbitrage loop. |
| E05B | Acquisition per stable ID via lawful drop/shop/recipe/quest/box; bounded simulated legal routes where source missing. |
| E06B | Stable IDs; aliases only with evidence; distinguish gear instances from stackable items. |
| E07B | Preserve effective inventory limits and migrated holdings; atomic capacity checks and no overflow loss. |
| E08B | Seven gear slots and separate special weapon/inheritance/destiny; equip/unequip/compare; single owner per instance. |
| E09B | Item-specific enhancement/refinement/promotion; source values preferred; explicit bounded normalization for missing/inconsistent data. |
| E10B | Preserve per-ID recipes/tokens/boxes/use/sinks; bounded fallback only where missing. |
| E11B | Preserve first-clear/repeat/drop/source limits; source odds; recorded RNG; replay never grants rewards. |
| E12B | Receipt-backed legal refunds/sale/recycle; respect invested value under existing rules; no profit exploit. |
| E13B | Preserve seals, horses, books, engraving, gems, beauty/child and other advanced systems with actual consumers and gates. |
| E14B | Minimal targeted fixes for softlocks, duplicated outputs and unreachable progression; demonstrate earned routes; no deep rebalance. |



## F_WORLD_PVE
Source: F_WORLD_PVE_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03. Baseline b448a77e41cbacf910da4b33981c9ab223c76d9f.
A–E remain locked. ONE GAME; Native P2; Save v5; Web only; ART HOLD; no merge/version change/Codex Cloud. Luna owns presentation/art.

| ID | Locked rule |
|---|---|
| F01B | Mobile campaign canonical; preserve legacy for lawful compatibility/onboarding; no duplicate progress or rewards. |
| F02B | Preserve source map/NPC IDs, order and source data; crosswalk raw and projection; retain incomplete/contradictory provenance. |
| F03B | Preserve commander-level and predecessor NPC gates; reconcile A canonical progression; prevent softlocks. |
| F04B | Reconnaissance of formation, troops, skills, rewards and gates; deployment then automatic Native P2. |
| F05B | Preserve source formation, troop, role and known skills; stable bounded fallback where missing, no hidden stat cheating. Existing NPC parity waiver applies. |
| F06B | Distinguish defeat retry, rewarding repeat battle and immutable replay; preserve current repeat cap, lawful costs and defeat recovery. |
| F07B | First-clear and map-completion rewards once; repeat and loot under E; no replay reward. |
| F08B | Retain 20 native tower floors and simulated extension through floor 500; sequential progression and existing gates/limits. |
| F09B | Retain naval routes, ports, ships, level/trial gates and military trials; Native P2 and one settlement. |
| F10B | Retain world cities, factions, relocation, lease, patrol and trade under existing gates, costs and effects. |
| F11B | Retain offline AI arena, dispatch, simulated guild and advanced challenges; do not misrepresent as real multiplayer. |
| F12B | Demonstrate earned early/middle/late progression and final-map reachability; unique settlement, defeat recovery and correct Save reload. |



## G_ENDGAME_INTEGRATION
Source: G_ENDGAME_INTEGRATION_DESIGN_LOCK_20261203.md

Owner approved 2026-12-03; baseline 860abf46b0191742459ceae953bcc05641ca02e8. Owner selected C for G01/G04/G06 and B for others.
| ID | Locked owner intent / interpretation |
|---|---|
| G01C | New season/world reset. Implement optional new season in a separate generated-world progress namespace, not automatic or destructive reset of original world. |
| G02B | Existing optional daily/weekly activities, caps, unified progress and receipts. |
| G03B | Audit supply and sinks, existing renewables, bounded lawful fallback only for proven deficits. |
| G04C | Algorithmically unbounded world expansion, separate from 249 canonical maps and existing 500-floor tower. Generate on demand, not infinitely stored; stable deterministic seeds/IDs, bounded per encounter and reward/cost budget. |
| G05B | Optional advanced optimization/collection, existing prerequisites, no new hero development rank. |
| G06C | Online-style opponent experience using local AI profiles and ranking/presentation; visibly identify opponents as AI/offline, never claim real live users or network matchmaking. |
| G07B | Canonical state, one action owner, identical quote/execution gates and costs, unique receipt. |
| G08B | Legal recovery via production, reserve, lower-level repeat, orders and existing routes. |
| G09B | Save v5 key/schema, ownership, progress, receipts, replay and import/export retained; no silent reset. |
| G10B | Target proven softlocks, exploits, missing acquisition/consumers and impossible costs; no deep rebalance. |
| G11B | Full static ID/gate audit, targeted native checks and earned early/middle/late/final checkpoints; Save/replay/recovery; exact-SHA evidence. |
| G12B | ONE GAME, single offline HTML, same branch, no merge/version bump, ART HOLD, coordinate Luna presentation. |
## Conflict reconciliation (implementation interpretation, not source facts)
G01C and G09B: choose new season (not deletion), only explicit user action after final canonical map; preserve original clear/ownership/investment/receipts. Generated season carries independent progress only. G04C and F02/F08: do not alter source map IDs or tower cap; procedural extension is project simulated and lazy, only reachable after canonical completion. No new currencies or unbounded stat/loot scaling. G06C and F11B: online-style visual conventions, clearly labelled local AI; no fabricated real players, server or online status. Luna owns rendering. No additional owner decisions needed; numerical design defaults and any bounded reward policy must be documented and tested before activating season. Native P2 only, same Save v5, no Codex Cloud.

