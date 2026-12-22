# NL-R9.1 exact result closure — 2026-12-11
Owner D25–D28=B, baseline 09bcde15ec956dee2572ad7269e9dab031082133. Evidence and design only, no production mutation or gameplay coefficient approval. ONE GAME, P2, Save v5, ECONOMY LOCK, no merge main.
## Evidence
Lab #1 run 48698210277, sensitivity job 149690793234 SUCCESS (42a06dfe821dc33d66d1f7b1bd8295ceb9b74e76), first save job failed missing directory; corrected Lab #2 run 48698296223 job 149691086554 FAILURE as expected on actual reload drift day420, not harness directory failure. Both use exact canonical HTML SHA256 ec0a4b0fbc4c108944c1a8d99385f330a36cfcf4f383b7dee5116a9193306303. Downloaded both ZIPs and independently parsed every 930 trials.jsonl record, replenishment.json, all 420 trajectory rows, save diagnostics and full before/stored/reload snapshots. Artifact 16480994103 SHA256 e773640b897fa1c9cfd598e0b09cb36e1d40e05f2c3ee2583cf7e50ccd7d9185; artifact 16482485550 SHA256 a7413bffca74bae456fc16f98072d134c798d74bcf2b860448b747de7f8a5fcb. 930/930 native reports valid, 930/930 wins, 66 exact parity controls, no recorded sensitivity page errors. Seed-fork results are conditioned on existing earned saves and same-roster tactical presets, not independent player population. No claim production release passed.
## F01 — actual root cause Save420 P0 CONFIRMED
Storage.setItem for muu_dinh_tam_quoc_v1 throws QuotaExceededError. Day420 session: 369 failed writes / 2090 attempts, final q.persist() false; actual attempted packed payload 5837674 JS chars, last persisted 3055356 chars, live serialized snapshot 7705952 JS chars, battleReports 7050081 JS chars (~91.49%). Day300/360/390 diagnostics recorded 11/154/180 failed writes in their respective reload sessions even though checkpoint projections eventually matched. Not a migration hypothesis: saved-before differs from stored projection; stored-to-reload projected diff empty. Day420 troops zhang177->17, huang184->24, guan177->17, liu235->128, zhao173->13, 946->199 (-747); liu XP 2239547->2239522 (-25); silver 451145909->451147709 (+1800), grain 20784564->20785914 (+1350), reserve100->0 from full snapshots. Thus stale persistence can revert expenditures as well as earned progress; do not describe all fields as lost rewards. Five live battleReports, largest 132 events ~4.7 million Python JSON characters, events alone ~4.63 million, repeated snapshots include hero build/training/refinement/development metadata. Source fixture snapshot archive preserved. 
Lossless feasibility test on actual before snapshots (compact UTF-8 JSON, zlib level6, Base64, exact decompressed bytes equality): day300 3138662->438276 bytes; day360 3296525->450464; day390 3872092->628268; day420 8209082->1040440 (~12.67% of original UTF8 bytes). Not native persistence or runtime-tested. Recommend R10 SAVE STORAGE ROOT FIX FIRST: versioned lossless storage codec with backward read of existing packed/unpacked saves, preserve schema v5, key and all 5 existing replay reports, checksum/decode verification, atomic replacement without destructive delete-first, no silent persist failure, exact import/export, offline synchronous writer or ordered/awaited asynchronous architecture proven safe for beforeunload; avoid new dependencies/CDN without license review. Test exact downloaded day420 snapshot, prior old saves, all replay frames, failure/old-save retention, oversized case and restart. Use stored and before fixture, do not rerun 420-day progression simply to reproduce. If codec still exceeds quota, review durable archive storage with explicit offline compatibility, not silent truncation. No runtime changes authorized/implemented in closure.
## F02 — attrition
Actual day-band casualties / fill (all battle modes) 1–100 50333/59822; 101–200 45928/45876; 201–275 66780/61402; 276–300 39686/37500; 301–350 77383/76412; 351–400 95445/93388; 401–420 41659/42500. Closing low army reflects cumulative attrition and timing, not merely net daily flow. Last 20 days ~2083 casualties/day. Gate320 actual pre-battle snapshot 3617 troops, reserve0, silver188185953. Same next 4 legal NPC and seeds: no between-fight refill 4/4 wins, 704 actual casualties, end2913 troops; paid refill 4/4 wins, 604 casualties, 8400 enlisted, 8027 filled, reserve373, end11040, silver cost16800/grain12600; same four orders spent; native troop cap2240 per hero. End troops difference8127, paid fill cost0.00893% opening silver. No injected army or currency. Demonstrates baseline policy caused substantial avoidable attrition; not full late campaign balance proof. Keep late NPC, reward rates, army costs/gates unchanged. For next late reach trial restore actual day420 earned pre-reload snapshot only after validated save fix; use native paid refill before encounters; measure gate390/430 and legal sustained costs. Do not reset or simulate fake clears.
## F03/F04 — 930 trial results
Rows pooled across 3 presets; columns key,HP factor,n,wins,mean native rounds,mean P surviving HP %,mean casualties:
NPC30 1 6 6 2.000 98.7 52.167
NPC30 2.17 72 72 3.250 92.5 86.972
NPC30 4.71 24 24 5.167 82.5 144.083
NPC120 1 6 6 1.167 99.9 45.5
NPC120 2.92 72 72 2.139 98.9 52.375
NPC120 8.53 24 24 2.125 98.7 53.125
NPC160 1 6 6 2.000 100 45
NPC160 2.49 72 72 1.681 99.9 45
NPC160 6.18 24 24 2.708 99.4 49.25
NPC250 1 6 6 2.000 98.4 56
NPC250 1.86 72 72 2.000 94.3 84.569
NPC250 3.46 24 24 2.792 50.7 389.083
Tower100 1 6 6 4.500 54.8 340.167
Tower100 .90 24 24 4.292 54.9 338.708
Tower100 1.12 72 72 4.583 54.5 342.042
Tower100 1.35 24 24 5.167 54.3 343.625
Tower200 1 6 6 3.167 65.8 256.333
Tower200 1.23 24 24 3.750 63.0 272.875
Tower200 1.53 72 72 4.014 61.5 281.653
Tower200 1.84 24 24 4.333 61.3 283
Tower350 1 6 6 2.000 77.5 187.167
Tower350 2.00 24 24 2.000 77.7 185.75
Tower350 2.50 72 72 2.000 78.1 183.389
Tower350 3.00 24 24 2.458 77.4 187.75
Tower500 1 6 6 2.000 78.9 155.333
Tower500 2.40 24 24 2.000 77.0 166.375
Tower500 3.00 72 72 2.000 76.6 168.569
Tower500 3.60 24 24 2.000 76.8 167.375
NPC320 1 6 6 2.000 69.1 187.167
Tower20 1 6 6 11.000 14.9 443.667
Tower21 1 6 6 4.000 55.1 336.167
Additional 66 factor1 controls are only subset of R9 original 72/anchor; compare on matching seeds, not falsely independent or equal n.
At tower500 spear-van same seed8675309: x1 opening E HP41063; Zhao's Ngan Long That Thiem kills 2 targets with summed settled hit13032, Guan's Thanh Long Yen Nguyet kills 2 with14971; x3 E HP123189, same skills kill 3/2 targets, summed settled hit60046/49757. At x3.6 E HP147827, still two rounds. Recorded normal hit Zhao598 and Guan3866 identical x1/x3/x3.6. This is direct evidence strong skill burst and clipped hit amounts, NOT proof skills are proportional to target HP or a specific multiplier is wrong. In HP perturbation trace initial hero-passive-opening event remains original HP while b.opening and actual units scaled; net enemy HP gain/loss aggregates include artificial discontinuity (x3 example netHpGain81528). Do not use these totals or counterfactual replays as production replay fidelity; fix QA trace boundary before damage-budget fitting. Wins/actual final state/rounds/player HP/native casualty results remain observed, parity factor1 verified. Source mobileSingleHit has multiple stacking factors and morale/crit settlement (tools/nl_content_c_runtime.js 4285–4478); requires targeted raw-before-cap, per-multiplier trace, not guess or blanket player nerf.
## Coefficient decision table for owner, no runtime edits
D29 B — Save fix first, lossless codec candidate, preserve replay and migration; owner approval pending.
D30 B — retain evidence-supported preliminary HP candidates: NPC30 x2.17 (x4.71 stress still 24/24), NPC250 x1.86 (x3.46 excessive attrition risk relative to central), tower100 x1.35 (24 seeds pooled meets 5-round duration target but 100% wins), tower200 x1.53 as central measured 72 seeds (x1.84 still only 4.33 rounds, insufficient 5-round target). These are starting values for subsequent coupled tuning, not final balanced values. NPC120/160 HP-only rejected as difficulty cure, provisional hold current 1.0; tower350/500 HP-only rejected, x2.5/x3.0 not approved; keep current runtime 1.0 until combined tuning; NPC320/390/430 HOLD x1.0 pending full earned late reference. All attack/defense remain 1.00 in this phase; no measured sensitivity exists to lock changes.
D31 B — use actual paid between-fight refill in next legal late-route calibration, no economy edit. Reach 390/430 only through actual legal actions, not fake gate unlock.
D32 B — isolate endgame source skill multiplier stack/overkill, morale, target count, enemy pressure and defense sensitivity on existing anchor saves. Do not buff HP universally. Limit tests to failed anchors and raw P2 traces. Correct initial event trace boundary in QA. R8 D09 old progression cap bias remains; no final calibrated table claim without revised legal reference.
Status: complete measured R9.1 sensitivity and root diagnosis, not product acceptance or final coefficient lock. Propose A R10 Save-only root repair, then resume targeted combat calibration; B skill audit now with Save blocker outstanding; C implement HP alone rejected. No code, data, Save, economy or CI changes in this documentation commit.
