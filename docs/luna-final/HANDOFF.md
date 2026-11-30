# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Current pushed gameplay code SHA is `371441e085b0a5f33d75932905a2660dccfd5cfe`; `feature/ngoalong-v1-complete` is the only target branch. No merge/main push, force push, new art, Save schema change, or second combat engine.
- Latest G01 batch: effect 160 Kiêu Binh 2 applies additive 10% Magic damage per stack in native P2; the three-turn skill duration takes precedence over the conflicting four-turn effect row, and the 10-stack limit is SIMULATED. Effect 86 Tê Liệt uses the source 40% chance and three-turn duration to block a target action. Native P2 checks retain the status on the target action and replay snapshot. Source effect 171 Phấn Chấn still applies only to the source-described other allies with a +5 morale tick after each affected ally's action for three turns; the unit is SIMULATED. Source effect 48 Tử Thần remains linked to its active conditional kill morale/survival Hỗn Loạn branch. Prior G01 work includes Bạch Nhẫn, Tòng Long, Thần Tốc, Ma Long Tịnh Hóa, Vỡ Trận, Di Kế and Hỏa Ngưu/Man Ngưu. G04 has receipt-ledger item bundles, source-described stone choices, Đơn Ly Dị refunds and simulated campaign-material drops.
- The seven `NL_MOBILE_EVENT_COLLECTIONS is not defined` fixture failures were repaired in prior pushed work by providing the real event collection/reward data. Assertions remain enabled. Prior Wiki adapter run passed 30/30; latest Content C smoke passed 278/278 without page errors.
- Latest G01 batches: effect 105 Huyết Cúc keeps the source 80% chance, two-turn duration and undispellable policy; positive healing triggers one native P2 Magic hit recorded in the action/replay. Its detail `24` is interpreted as 24% of healer Magic Attack and marked SIMULATED. Effects 118/119 add source Thị Huyết's 75%/50% low-troop triggers and 30-turn Cuồng Bạo status. The unpublished 119 damage amount is simulated at +10% dealt/received. Below 50%, source relationship `nlew-rel-063` grants 30-turn Liên Chiến; its unpublished effect ID/value are tracked unresolved while runtime simulates +15% outgoing damage with no source ID. Chromium covers 80%/70%/49% targets, status dispel/refresh, actual P2 outgoing/incoming damage and replay event state.

## Earlier implementation history

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Current canonical one-file build is 84,234,326 bytes, SHA-256 `34b893042dd6c08726cd2d87813eb4ec58a3404d7fe50b42efbdd66177478140`. Existing `qa/finalization-evidence/screenshots/results.json`, 30 screen captures, P2 MP4 and receipt bind to older HTML `9fdb918bc47b95bd4a62840ac5d84b35b8c2a455c21551f6235b12a6373f3f31`; they are not evidence for the current build and need refresh before final acceptance. Previous video SHA-256: `1a0cee1b096ccb84d2d34af2b7a5be6787bd87d57f828567982354a1b75ba0ed`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Current Content C Chromium smoke: 278/278, zero page errors. It includes source effects 160, 86, 105, 118 and 119, including Huyết Cúc's real healing reaction and Thị Huyết's low-troop Cuồng Bạo and simulated Liên Chiến statuses, outgoing/incoming multipliers and replay state; Phấn Chấn and Tử Thần coverage remain active. Canonical validator, hero-asset check and four build reproducibility checks passed on this SHA. This batch did not rerun the unrelated item UI, CL-P3 economy, or R04 pilots.
- Earlier-candidate evidence: Mobile item UI Chromium 34/34; Mobile inventory source Node tests 9/9; Classic A2 recruit/Save-v5 gate passed; R04 runtime pilot 20/20 desktop/mobile. These were not rerun on the current HTML.
- FINAL Kit selftests passed on earlier runs. Its static reference audit reports `gameplayReady: 0`; it is not a runtime-completion claim.
- Prior-candidate 30/30 runtime screen captures passed at 1280×720 and 390×844; prior P2 video contains 52 frames from four actual P2 events, including Quan Vũ's skill hit. Both receipts bind to HTML SHA `9fdb918b`, not the current candidate.

Exact-SHA Actions for gameplay code `371441e` are queued/pending: [full regression](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46354424559) and [WLY2 build](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46354424701). Continue while they run.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,258 morale variables simulated, zero unresolved morale variables; 103 source-status IDs, 39 legacy IDs; 294 unresolved secondary-effect records.
- G04 still has 585 fallback rows (363 typed, 222 untyped), 22 source currency IDs unpublished for equipment costs (purchase stays available through a simulated Bạc fallback), 37 non-forward/same-slot gear relations, four generic material drops with simulated item identity/selection/quantity, and unresolved development-material use routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Continue from gameplay code SHA `371441e` on this feature branch; its exact-SHA full regression and WLY2 Actions are queued/pending.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve source behavior and label unknown formulas SIMULATED.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
