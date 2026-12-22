# GDR06 — tactical calibration and first safe native preview

2026-12-12; parent b08b56cbeb9010cbd17eee3832152fc77473ff41. Owner D01–D06=B in b08b56cb. ONE GAME, P2, Save v5, ECONOMY LOCK, 374 female heroes, no new assets, no merge, no Codex.

## Evidence, exact parent
- CI759 e43c47fa: canonical build, Hero207/Chat01/Chat05 Node, Chat02/03/06 source contracts PASS; focused Data/tactical/Save gate still running at inspection. CI758 window ReferenceError no longer blocks. Do not claim combined PASS.
- Desktop201 e43c47fa job 150498181916 SUCCESS. FULL_OPTIONS_STATUS PASS 52, BT04 inspector PASS, E03 HUD all true, E04 exact reward, E05 noOverlap/sliderHit. 11/15 browser and 10/15 driver screens within 200ms; no universal performance PASS. Downloaded actual gallery artifact 16599381211 ZIP SHA256 4c1fbaf41642e197fc177ece9f7771de33ccdc70295cc28f7ca500df3a54ab46; manifest source matches e43c47fa, canonical HTML 198816265 bytes, SHA256 0d9cd16f12ffa78f2c8068566cfeec88e63e1a3d11a9017419c85ee997327551, Save5, 1280x720. Opened actual E01/E03 JPG: 3x3 preview, existing 3/5 deployment, Phong Thỉ +18% atk/-7% def/+2pp crit legacy; initial combat 3v1 with HP/SK and HUD; this does not establish individual source troop events or all screenshots/video. Desktop201 job finished before new runtime commit, no workflow cancellation.
- Source older official player CI755 artifact 16596348376 ZIP SHA256 edeec4ea48ac34fbf0280bda92def357729d8b3eb526ed60891825204503f589; extracted exact HTML SHA256 2213f8992534e9c9decfe7fc0b29618c4643ee26c9eee7ba8c742321b168783a; Chromium file navigation failed ERR_BLOCKED_BY_ADMINISTRATOR. No native local hit result; do not bypass. No change to live two-hit mechanic.

## Real earned calibration (D01/D02/D03)
R9.1 Lab2 artifact 16482485550 ZIP SHA256 a7413bffca74bae456fc16f98072d134c798d74bcf2b860448b747de7f8a5fcb verified again, exact source 09bcde15, 420 trajectory rows, 4219 battles / 4175 wins. Historical legal policy 10 campaign attempts/day; late Save420 previously failed storage, use live trajectory and before snapshots as historical measurements, not current Save acceptance. No replay or resource changed.
| Day | commander | NPC clears | silver closing | team count |
|---|---:|---:|---:|---:|
| 1 | 30 | 10 | 43588 | 4 |
| 2 | 50 | 20 | 65659 | 5 |
| 3 | 70 | 30 | 85709 | 5 |
| 7 | 151 | 70 | 215654 | 5 |
| 14 | 292 | 140 | 598282 | 5 |
| 15 | 312 | 150 | 676537 | 5 |
| 19 | 392 | 190 | 1024141 | 5 |
| 22 | 440 | 220 | 1342058 | 5 |
| 30 | 440 | 300 | 2310582 | 5 |
| 90 | 440 | 900 | 14063199 | 5 |
| 300 | 440 | 2998 | 188500516 | 5 |
| 420 | 440 | 3986 | 451145909 | 5 |
- Commander thresholds 10/40/140/300/380 first observed day1/2/7/15/19. The first legal seal unlock is not independently pinned to day1. Proposed 4/6/8/9/10 opens very early under fast earned policy; cannot support long endgame on commander alone. Keep existing deployment: day1 four, day2 five. Do not enforce a fresh 2-slot cap without progression retune; no new player disadvantage or Save migration.
- Research comparison Lv1->5 29700 silver/490 merit, ->10 211200/1890. From actual closing silver: Lv5 quote is 68.14% day1, 45.23% day2, 34.65% day3, 13.77% day7; Lv10 97.94% day7, 31.22% day15, 9.14% day30. Day300 merit 3764290, academy8; day420 merit5685886, academy8. Early merit not captured in trajectory rows; affordability and opportunity cost not proven. All ten level10 quote 2112000 silver/18900 merit (91.4% day30 closing silver). Balance stock isn't disposable budget. No live payment or new grant.
- Four original before snapshots days300/360/390/420 contain empty mobileSealLevels/mobileSealActivations; default ready seals level1/rank0; CT 24198130/33213075/36714029/41092886, Hổ Phù 6/7/9/12. These earned snapshots provide exact current default seal layer, NOT mature invested-deck evidence. Existing 66897820 CT +9 HP source max-level cost per seal not altered.
- Design direction B remains approved; use preview, no new gate or fee. If progression target extends beyond day19, a later owner decision may bind slots to existing legal campaign or earned progression milestones rather than commander alone; do not fabricate new gates. Preserve 11 existing families/29 presets, exact mask and source axes for Trường Xà/Loạn Kiếm unresolved.

## Actual safe implementation (D03/D06)
- Native seal panel expandable 4/10-deck comparison, current actual formation and actual stored seal level/rank. Four 4-slot role-specific sets and one balanced 10-slot set. All candidates use the same matching linked seal (one slot) or basic fallback when absent; unlike prior GDR05 cross-formation examples, formation held constant. No duplicate/mismatched/unknown IDs. Six axes fixed % and converted flat, healing, troop capacity and HP bonus compared with current passive layer. Exact stat mapping from sealStatsForRuntime and SEAL_ADAPTER, not a second P2 stat owner. Does not call p2Unit, alter battle, equip, pay, grant, save, RNG or mutate stored data. No actual deck adoption or cap enforcement. Presets are preview examples, not optimized recommendations or exact native win predictions.
- 175 source-slice assertions executed on proposed actual helpers with pinned normalized data and varied levels/ranks across seven known linked formation names; legacy layer parity, legal candidates, rejection and no-write. These are isolated logic checks, not browser tests. Two narrow Node contracts added to existing combat glob; not yet CI accepted. No changed existing assertions or workflow. Player-facing collapsed preview needs exact new Desktop verification.

## Remaining D04/D05/D06 gate
No live activation of 67/182 split damage, 84 Hoa Mắt, 88/150 geometry change, 200 timing, 223 defense axis, 226 crit sequence, 276 mixed phase, 300 guard magnitude, 307 recipient/mode. Existing 88/150/187 primary-only morale and 204 parsed; no duplicate. 200 currently immediately applies burn2 and .10 lifesteal from generic parser, mismatches next-hit timing; source coefficient and rearm/phase policy not validated. Do not silently change under provisional pilot.
- Native multi-hit pilot on existing approved P2/QA owner: same actual earned actor/target and seed, 12 paired seed direct-hit cases with and without source one-hit shield ID37; one full coefficient vs 0.5+0.5 nominal weights; record actual settled damage/hit count/morale/shield and reactive behavior. Then full native action-level counter/status/budget verification for source 67/182. This turn attempted local direct-hit pilot only; Chromium denied; zero measurements. No fake results. One action morale budget needs enforcement and source-specific proc decision before activation.
- Actual scout exact native cast parity and build comparisons still pending. No invented generic power / combos / second combat resolver. Scope next targeted acceptance, not a new broad QA cycle.

No live economy, formation levels/masks, Save schema, stat multipliers, reward, assets, CI configuration or roster edits. Changed runtime is presentation + pure read-only calculations only. New commit does not cancel completed Desktop201, CI759 continues existing concurrency.
