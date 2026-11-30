# Ngoalong Luna FINAL handoff

## Current D2 handoff — 2026-11-30

The D2 hero-screen batch is verified on `feature/ngoalong-v1-complete`. Final QA-only follow-up commit `83fd91f6829aef9e5100f7ba447d2e8a68ff4010` passed [exact-SHA focused Actions run 46403179705](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46403179705). The primary 1280×720 screen now shows a large selected-hero image, compact combat stats/actions, a paged roster with exact-ID portraits, and all 12 development systems. The candidate HTML is 84,259,252 bytes with SHA-256 `8cc9b091933cf14c8393ad777329364af9331e93eba747ac8a6b205dbc26a7f9`; [download the verified HTML artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46403179705/artifacts/15371007523). The historical `game` release job was skipped by branch policy; no full-product regression pass is claimed.

- Hero browser capture: 12/12 system tabs, Save v5, selection `guan` survives reload, no page errors, no broken visible images, no document overflow.
- CL-P4: 27/27 checks pass, including 49 stable roster IDs, 30 exact-ID portraits, free/paid recruitment, campaign battles/rewards and reload.
- Focused gameplay closure on the same HTML SHA: hero gameplay Node tests pass 15/15; `qa/nl_progression.py` passes 24/24 for live equipment/training and Save v5; premium browser capture passes 26 desktop/mobile screens. A visible UI journey trained Lưu Bị Lv1→2 for 700 Bạc, assigned Thuẫn Binh ID 15 for 250 Bạc, confirmed the troop ID in P2, and reloaded the trained/troop state through Save v5 with zero page errors. The valid test fixture unlocked resource/barracks/commander conditions without bypassing UI actions or costs. Evidence: `qa/finalization-evidence/2026-11-30-d2-hero/hero-action-journey/`.
- Same-state before/after screenshots, comparison, contact sheet, 12 raw tab captures and reports: `qa/finalization-evidence/2026-11-30-d2-hero/`.
- ART HOLD remains active. Six exact-ID portrait/full-body assets are still missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái and Bộ Luyện Sư. Owner visual review and broader product/regression gates remain pending; do not mark the full game complete.

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Latest gameplay code SHA is `b238b3d94882a134a1dc4c389276d5f800be4882`, based on pushed `9c19228`; `feature/ngoalong-v1-complete` is the only target branch. No merge/main push, force push, new art, Save schema change, or second combat engine.
- Latest G04 batches fix VIP8 item 585's `thiên cầm` normalization collision by retaining all five Wiki-listed outputs and mapping the name alias to source item 746 as SIMULATED. Twenty-three troop-skin rows, including Liên Kết IDs 753–756, now unlock unique Save-v5 cosmetic collection keys; attachment to troop rendering remains SIMULATED/unimplemented. Canonical HTML is 84,250,715 bytes, SHA-256 `00730ece6aaa427bcba94021ec98507916dc7bc12e505e9ebaaa0bef41ec6f83`; focused Node passes 9/9 and Chromium inventory integration passes 46/46 with zero page errors and no 390px document overflow. Runtime fallback audit: 585 total / 403 typed / 182 untyped. A current-HTML 52-frame P2 video (four real events, zero browser errors) has SHA-256 `d93e319f8dc8dbc4e7bb22eea8d1d53174bac0c5f22ed55e7d3ea61a25761ed0`. Exact-SHA full regression/release is in progress as run `46380394541`. Runtime evidence is in `qa/finalization-evidence/2026-11-30-g04-forge/`.
- Latest G01 batch: effect 160 Kiêu Binh 2 applies additive 10% Magic damage per stack in native P2; the three-turn skill duration takes precedence over the conflicting four-turn effect row, and the 10-stack limit is SIMULATED. Effect 86 Tê Liệt uses the source 40% chance and three-turn duration to block a target action. Native P2 checks retain the status on the target action and replay snapshot. Source effect 171 Phấn Chấn still applies only to the source-described other allies with a +5 morale tick after each affected ally's action for three turns; the unit is SIMULATED. Source effect 48 Tử Thần remains linked to its active conditional kill morale/survival Hỗn Loạn branch. Prior G01 work includes Bạch Nhẫn, Tòng Long, Thần Tốc, Ma Long Tịnh Hóa, Vỡ Trận, Di Kế and Hỏa Ngưu/Man Ngưu. G04 has receipt-ledger item bundles, source-described stone choices, Đơn Ly Dị refunds and simulated campaign-material drops.
- The seven `NL_MOBILE_EVENT_COLLECTIONS is not defined` fixture failures were repaired by providing the real event collection/reward tables. A later Actions run exposed two extracted combat fixtures missing the real `MOBILE_SOURCE_TURN_MORALE` constant; both fixtures now receive that runtime constant without removing assertions. Wiki/hero adapter tests pass 45/45 and the combined combat/item batch passes 73/73.
- Latest G01 batches: effect 105 Huyết Cúc keeps the source 80% chance, two-turn duration and undispellable policy; positive healing triggers one native P2 Magic hit recorded in the action/replay. Its detail `24` is interpreted as 24% of healer Magic Attack and marked SIMULATED. Effects 118/119 add source Thị Huyết's 75%/50% low-troop triggers and 30-turn Cuồng Bạo status. The unpublished 119 damage amount is simulated at +10% dealt/received. Below 50%, source relationship `nlew-rel-063` grants 30-turn Liên Chiến; its unpublished effect ID/value are tracked unresolved while runtime simulates +15% outgoing damage with no source ID. Chromium covers 80%/70%/49% targets, status dispel/refresh, actual P2 outgoing/incoming damage and replay event state.


## Previous G04 batch (04b0322)

- Bounded `maxQty` rolls now settle to silver/gold wallets from the existing action receipt; Save v5 and P2 remain unchanged. Source item 635 uses a Wiki-exact 128–188 gold interval, with silver quantity and odds explicitly SIMULATED.
- ID 588 Rương VIP11 now grants the six source-listed outputs through the existing Save-v5 receipt path: awakening materials ×2000/1000/300 and Lăng La ×188, plus source-named Hình VIP11 and Đan Thư Thiết Quyển ×500. Avatar collection and book-EXP wallet adapters are labeled SIMULATED; duplicate receipts do not grant again.
- Canonical build: 84,239,849 bytes, SHA-256 `989e897c210034edfa2755bb77e2e001a247832d73637831b98cca38cbb74a9e`. Canonical validators/build checks passed; focused Node combat/item tests 73/73, hero/Wiki adapters 45/45, and browser item integration 36/36.
- Runtime G04 audit: 585 fallback entries, 365 typed and 220 untyped. The exact-SHA quick Actions job passed; the full `game` job was skipped because this incremental commit was not tagged `[full-ci]`. One Link review passed and uploaded the playable HTML and 30-screen evidence. Current runtime evidence is under `qa/finalization-evidence/2026-11-30-04b0322/`.
- Actions: [quick regression](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360025479), [One Link review and screenshots](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360050644), [playable HTML artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360050644/artifacts/15350347339), [30-screen evidence artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360050644/artifacts/15350297400).

## Latest pushed UI batch (b6b632c)

- The 844×390 review exposed clipped equipment slots, item cards and resource labels. `tools/nl_fixed_window_v2.css` now gives equipment slots and the owned-item column independent scroll regions on desktop; portrait scrolls the full equipment workspace. A compact 651–900px landscape header keeps all eight resource labels readable.
- `qa/nl_review_screenshots.py --landscape` passed 45/45 screens across 1280×720, 390×844 and 844×390. There were no JS errors, document overflow, clipped navigation or clipped resource labels. Dedicated checks scroll to the last gear slot and owned item; the portrait Save-v5 formation assignment/reload flow also passes.
- Canonical HTML is 84,241,497 bytes, SHA-256 `3f8f838d39650ed520e261e92f7d580257b9d1d875577184a489849c0a494730`. The latest 52-frame P2 clip has four actual events, no browser errors, and SHA-256 `f0d7c5390e79aceb671d925f39a26fb19d2a5e2b6e58ccdee026da0f02190aa7`.
- Evidence is in `qa/finalization-evidence/2026-11-30-b6b632c/`. It includes all 15 landscape screenshots, interaction metrics and the bound P2 clip. Previous 04b0322 evidence remains archived in its own folder.
- Current exact-SHA Actions: [focused regression 46364789491](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46364789491) was in progress; [One Link 46364811371](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46364811371) was queued at handoff update time. Do not describe these as complete until their final status is read.

## Previous pushed gameplay batch (ce98f3c)

- Mobile Wiki items 1133, 1132 and 1134 use the current inventory engine. The select item consumes one stack and grants one of source materials 763/764/765; the random bag/box consumes itself and grants exactly 1/10 of one material. The type pool, uniform odds, level 110 gate and silver prices (2500/1200/12000) are SIMULATED. Existing Save-v5 stack IDs, action receipts and UI are used.
- Canonical HTML: 84,245,247 bytes, SHA-256 `0178c8342d966a4e79592fc4c438ce2680bee3b220c304c62447ec6a6f77fd60`. The full canonical data/mode/R03/R04/item build/check sequence passed; the focused Node suite is 4/4 and the real Chromium item integration is 40/40 with no page errors or 390px horizontal overflow. Runtime images are in `qa/finalization-evidence/2026-11-30-g04-forge/`.
- Exact-SHA workflows [46368959768](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46368959768) and [46368988011](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46368988011) completed successfully for `ce98f3c`. The prior P2 capture remains actual gameplay but binds to the preceding b6b HTML.

## Latest G04 gameplay batch (fd2282b)

- Direct Mobile frame items 1074/1023/1099/1024/1073/1113/1187/1222/1138/1082/1198 unlock through the existing Save-v5 cosmetic collection and duplicate-safe receipt path. Frame mapping is SIMULATED because the Wiki does not identify these source reward boxes with project collection keys.
- Item 1092 grants its Wiki-listed 300 Tranh Long Ngọc with its frame on first opening and repeats the 300 currency reward after the frame is owned; the frame collection adapter is SIMULATED.
- Current canonical HTML is 84,248,613 bytes, SHA-256 `a5959ab8d1da4cbe57e2d7c5d242a5af0269ce6a9ed4949d4c502dc68550e547`. Build/reproducibility chain passed; focused Node tests 6/6 and real Chromium integration 42/42. Browser run had zero page errors and no 390px horizontal overflow. Runtime screenshots and hashes are indexed in `qa/finalization-evidence/2026-11-30-g04-forge/README.md`. Exact-SHA Actions for `fd2282b` are pending its push. The prior P2 clip is not bound to this HTML.

## Earlier implementation history

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Earlier b6b632c canonical one-file build was 84,241,497 bytes, SHA-256 `3f8f838d39650ed520e261e92f7d580257b9d1d875577184a489849c0a494730`. The current fd2282b canonical build and G04 runtime evidence are recorded above; the 45-screen review belongs to b6b632c and is retained under `qa/finalization-evidence/2026-11-30-b6b632c/`. Verify exact-SHA workflow status before release claims.

## Focused evidence on the current build

- Historical ce98f3c evidence: the canonical data, mode, R03, R04 and item build/check sequence passed; `qa/nl_item_integration.py` passed 40/40 on HTML SHA `0178c834`. The current fd2282b G04 batch is documented above with 42/42 Chromium checks and HTML SHA `a5959ab8`. The previous b6b G09 UI build passed the 45-screen review at 1280×720, 390×844 and 844×390.
- The current runtime test scrolls the equipment slot column and owned inventory to their last entries at landscape; portrait reaches the last equipment item. The Save-v5 formation assignment/reload flow passed at 390×844.
- P2 video `f0d7c5390e79aceb671d925f39a26fb19d2a5e2b6e58ccdee026da0f02190aa7` binds to the earlier b6b HTML; it is a 52-frame controlled-visual-clock capture of actual engine events, not live-speed recording.
- Exact-SHA regression and One Link Actions for ce98f3c completed successfully (runs 46368959768 and 46368988011). Exact-SHA Actions for fd2282b are pending push at this checkpoint. The earlier 04b0322 full historical `game` job was skipped. Product completion remains open.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,258 morale variables simulated, zero unresolved morale variables; 103 source-status IDs, 39 legacy IDs; 671 unresolved secondary-effect records.
- G04 still has 585 fallback rows (378 typed, 207 untyped), 22 source currency IDs unpublished for equipment costs (purchase stays available through a simulated Bạc fallback), 37 non-forward/same-slot gear relations, four generic material drops with simulated item identity/selection/quantity, and unresolved development-material use routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Continue from gameplay code SHA `fd2282b` on this feature branch; the current G04 item routes, focused tests and build evidence are above. Verify Actions against the pushed SHA and continue open G01–G09 gameplay; source parity and device acceptance remain open.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve source behavior and label unknown formulas SIMULATED.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
