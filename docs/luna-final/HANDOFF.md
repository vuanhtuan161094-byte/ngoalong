# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Current pushed gameplay code SHA is `b6b632c59df28ae0ad0922a18ae1b89839fa893b`; `feature/ngoalong-v1-complete` is the only target branch. No merge/main push, force push, new art, Save schema change, or second combat engine.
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

## Earlier implementation history

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Current canonical one-file build is 84,241,497 bytes, SHA-256 `3f8f838d39650ed520e261e92f7d580257b9d1d875577184a489849c0a494730`. Latest G04 reward behavior is in prior code SHA 04b0322; current G09 UI source is b6b632c. The current 45-screen review passes and is retained under `qa/finalization-evidence/2026-11-30-b6b632c/`. The exact-SHA One Link and focused Actions runs are linked above and their completion status must be verified before any release claim.

## Focused evidence on the current build

- The canonical item builder and `--check` passed after the CSS/UI change. `qa/nl_review_screenshots.py --landscape` passed 45/45 screens at 1280×720, 390×844 and 844×390, including no page errors, page overflow, clipped nav, or clipped resource labels.
- The current runtime test scrolls the equipment slot column and owned inventory to their last entries at landscape; portrait reaches the last equipment item. The Save-v5 formation assignment/reload flow passed at 390×844.
- P2 video `f0d7c5390e79aceb671d925f39a26fb19d2a5e2b6e58ccdee026da0f02190aa7` binds to the current HTML; it is a 52-frame controlled-visual-clock capture of actual engine events, not live-speed recording.
- Exact-SHA Actions for code b6b632c were in progress/queued at last check. The earlier 04b0322 quick and One Link workflows passed, but the full historical `game` job was skipped. This UI fix does not close G01–G09.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,258 morale variables simulated, zero unresolved morale variables; 103 source-status IDs, 39 legacy IDs; 671 unresolved secondary-effect records.
- G04 still has 585 fallback rows (365 typed, 220 untyped), 22 source currency IDs unpublished for equipment costs (purchase stays available through a simulated Bạc fallback), 37 non-forward/same-slot gear relations, four generic material drops with simulated item identity/selection/quantity, and unresolved development-material use routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Continue from gameplay code SHA `b6b632c` on this feature branch; the current focused UI gate passed; exact-SHA Actions are linked above, and full historical regression remains pending for a larger gameplay milestone.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve source behavior and label unknown formulas SIMULATED.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
