# NL-COMBAT R5 exact acceptance / R5.1 decision gate — 2026-12-11
Owner A. Baseline 77c9f7c0447e44ad66cc9acef45c67ec078af78f; production SHA256 d835c6770009fa9760c6aaf561d3203fd9db7f0a105ea4b58e5be6b6cb056ec0.
ONE GAME, P2, Save v5, ECONOMY LOCK, no merge main. R5.1 is a targeted calibration only, not a new general QA campaign.

## Exact evidence
Tactical Lab #2 48730955734 SUCCESS; artifact 16494013904 ZIP SHA256 fd55ce81f6a906b5863111bd0df61da7c11ead00726562ef99c391b26e1d04bb. Instrumented SHA256 c6a99bc981a108c6aaa954e0d9d378053a30ea15de51e92c23ff082f0ce57806. All 27 matched encounters, 4 earned profiles and 3 boundary probes read. 793 trial events, 5 wins/27; no JS errors, all integerHp/reportOK/finished/Save5. Direct probes hp .37760000000002947/1/12 -> zero, alive false. This closes observed fractional-HP root F01 on measured fixtures, not all possible interactions.
Desktop193 48730955688 PASS; WLY2 225 48730955706 PASS; Acceptance7 48730955662 PASS; Toolchain4 PASS. Acceptance7 artifact 16493969457 ZIP SHA256 0cb933c0f7e92557a69ca855a3f70af755aab631913ff43346320d3a6a559173. Actual native battle captures and WebM 39.4s reviewed; 3-owned-hero results stage1 win/11, stage2 win/16, stage5 LOSS/68, stage8 win/42. No false claim stage5 won. Render receipts conserved Save/events. Existing 3x3 positions; smaller cut-in and clear damage/morale. Units remain too small relative to field and VFX/choreography are not yet commercial quality. No further art mutation before combat blocker closure.
CI750 48730955666 job149800223641 FAIL; 31/34 nl_r02 checks passed; only three stage5 legacy puzzle/recommendation assertions failed. All 24 presets lost under original 2.25 QA multiplier, whereas its R4 winners depended on ghost HP. No change to assertions merely for green, no reintroducing fractional damage bug. Production stage5 enemyPower2.0; old QA oracle2.25; stage5 native 3-hero Lv13/725 fixture also lost. Actual playable difficulty needs calibration; do not describe old recommendation as currently verified.

## R5 27-trial results
stage, variant, wins/3, rounds average, casualty average, surviving HP percentage average:
2 baseline 3/3 2 80.667 90.444
5 baseline 0/3 3 420 0
5 family-only 0/3 3 420 0
5 position-only 0/3 3 420 0
5 drum-only 0/3 3 420 0
8 baseline 0/3 7.333 420 0
8 family-only 0/3 5.667 420 0
8 position-only 2/3 8 399 5.563
8 drum-only 0/3 6 420 0
Stage8 position-only wins seeds8675309 and8884767; losses baseline in all 3. Native slot geometry is a real lever; do not rewrite formation/AI. Stage5 opening five player units 616HP each, four enemies1305/1332/1359/1463 at x2.25. At seed8675309 Quỷ Mưu first-round hits all five for 300/219/211/198/217, later attacks kill team by round3; pressure from morale chain is real. Do not nerf actual source effects before trying the scoped existing enemyPower coefficient.

## Earned Save420 decision
All four forks next NPC wiki-m266-ai4844, same paid refill +4000 to4946, same start and end, exactly identical event arrays and final state; 2 rounds/10 turns, 290 casualties, HP64.3059%. Total raw/current673392, conservative46200, expressive48471, raw-order673392. All settled29668. Zhao two hits alone: raw630256/current vs6132/conservative vs8171/expressive; actual5461 each. Raw-order post-morale685392.16 vs30507.41 but unchanged actual.
D38 preferred EXPRESSIVE candidate g=.30, pivot2.5, because it better preserves differentiation (140->3.71,295->3.93) vs conservative (2.90,2.98). Both reduce masked raw damage >92% on this fixture. No meaningful win/attrition/tempo differentiation here; insufficient for global production lock. Retain current live source coefficients pending two earned anchors; no arbitrary global nerf. Guan actual physical atk7595 vs enemy def176 also contributes to burst; raw scale alone may not solve late progression.
D39 HOLD live ordering, no demonstrated outcome difference at this anchor. D37 root fix VERIFIED on sample. D40 candidate visual acceptance PARTIAL.

## R5.1 decision protocol
Reuse existing tactical workflow (no new independent CI, no Save420 rerun, no unrelated source edits). Exact same R5 HTML required. Stage5 compare same five Lv5/220 heroes with same occupied slots, same-style spear-van vs shield-van, six predeclared encounter power levels1.0/1.2/1.4/1.6/1.8/2.0, three fixed seeds each. If at least 2/3 wins for one family vs <=1/3 for other, select highest such power as candidate and confirm three independent held-out seeds. If no split, report it rather than forcing old winner. This is decision evidence; no automatic production mutation. After result, update actual stage5 data and recommendation only if justified and reproduce the exact measured fixture in CI gate; preserve truthful failed oracle until then.
Retrieve exact R9 earned NPC250 (wiki-m163-ai2569) and tower500 (artifact IDs 16478189338/16478848283, original R9 SHA 7a7e44ea44e357b8c74113e0c17d3cf7cc085ec2). Hash-pin fixture bytes and cross-check original summary; same real owned team, gear, native gates, no replenishment/grants/fake clearance. Three fixed seeds each for current, conservative, expressive. Record exact native outcomes, per-hit trace, troop losses, morale and integer state. Closed gate is a recorded blocker, not bypassed. Preserve earned core, remove only old report snapshots in disposable analysis copy. No D38/D39 live activation until meaningful evidence. No broad rerun of R9/R10/R5.
Status: observed HP root fixed; R5 tactical lab passed; CI750 blocked by invalid legacy stage5 expectations and uncalibrated actual difficulty; official numerical scale not yet proven. Scope limited to identified blocker, not a release claim.
