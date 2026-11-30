# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Last pushed base is `7ead8fc350ee4d1a60c179d92f679846364856dc`; WLY2 run `46326032037` and One Link review run `46326046466` passed, while full regression run `46326032044` failed at the R04 mobile stage-25 button click. The current unpushed candidate passes R04 20/20 locally and Content C 252/252; no assertion was removed. No merge or main-branch push has occurred.
- The exact-SHA full regression and One Link UI review for `2593367` both passed. The full regression failure at parent `f822148` was a missing production helper in the test fixture; that fixture now includes `mobileApplySourceLureMorale` and asserts both normal-action and counter morale events.
- The current unpushed G01 batch applies Thiên Nhẫn Tố Giang's source condition: a struck target receives one-turn Vỡ Trận (ID 117) only if it already carries Thiên Hỏa (ID 68). Native P2 verifies both branches, replay state, and the real damage/healing cap. The focused audit is 252/252 with 703 unresolved secondary-effect records. The preceding gameplay batch adds source effect 121 Di Kế to the sole native P2 path; its per-row 54/160/240 interpretation and 99-layer cap are explicitly SIMULATED. Pushed G04 work connects eight `Sách Vạn Năng` drops to the Save-v5 `bookExp` wallet. The generic-drop batch adds eight source-described stone-choice chests, Dinh Phủ Đơn Ly Dị receipt-tracked gift refunds and four map-80 `Nguyên liệu` routes retaining the 12% source rate with a SIMULATED uniform pool of 32 source-listed materials; unpublished item identity and quantity remain SIMULATED. The preceding G01 batch covers Hổ Tiếu's two source-ordered 2000% column hits, `150+{X}` morale drain and one-turn Hỗn Loạn when the target has effect 33 Nguyệt Hồn; its drain-to-damage formula is SIMULATED. This candidate applies Hỏa Ngưu/Man Ngưu's source-declared three-stack Giẫm Đạp → one-turn Hỗn Loạn, with stack reset SIMULATED. Content C is 252/252; canonical HTML is 84,190,371 bytes, SHA-256 `9fdb918bc47b95bd4a62840ac5d84b35b8c2a455c21551f6235b12a6373f3f31`.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Canonical one-file build is 84,190,371 bytes, SHA-256 `9fdb918bc47b95bd4a62840ac5d84b35b8c2a455c21551f6235b12a6373f3f31`. `qa/finalization-evidence/screenshots/results.json`, 30 desktop/mobile screen captures, the P2 combat MP4 and its receipt bind to this exact HTML hash. Video SHA-256: `1a0cee1b096ccb84d2d34af2b7a5be6787bd87d57f828567982354a1b75ba0ed`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 252/252, zero page errors; includes source ID121 54/160/240 adapters, a native two-stack death trigger, source ID127 critical-damage behavior, Hổ Tiếu's conditional Nguyệt Hồn control and morale/damage paths, Hỏa Ngưu/Man Ngưu three-stack status and replay, campaign book-wallet settlement, all 32 stone-material choice paths, the Dinh Phủ refund flow and simulated generic material-drop settlement. CL-P3 economy/navigation passes 32/32; the live Mobile item UI gate passes 34/34; focused Node groups for stone choices, inventory sources and divorce pass 19/19.
- Mobile item UI Chromium: 34/34; Mobile inventory source Node tests: 9/9; earlier focused item Node suites: 34/34.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- 30/30 current-candidate runtime screen captures passed at 1280×720 and 390×844 with zero browser errors and live recruit/formations Save-v5 interactions.
- Video contains 52 frames from four actual native P2 events, including Quan Vũ's skill hit; zero browser errors.

Exact-SHA Actions for last pushed `7ead8fc`: [WLY2 build passed](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46326032037), [One Link UI review passed](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46326046466), and [full regression failed](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46326032044) at the R04 mobile stage-25 button click. The R04 pilot passes 20/20 locally on the current candidate, so the CI failure is not reproduced; keep the gate intact and inspect the next exact-SHA run. Push this candidate and continue gameplay during CI.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,258 morale variables simulated, zero unresolved morale variables; 94 source-status IDs, 39 legacy IDs; 703 unresolved secondary-effect records.
- G04 still has 585 fallback rows (363 typed, 222 untyped), 22 source currency IDs unpublished for equipment costs (purchase stays available through a simulated Bạc fallback), 37 non-forward/same-slot gear relations, four generic material drops with simulated item identity/selection/quantity, and unresolved development-material use routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Confirm the latest pushed SHA and its Actions runs on this feature branch.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve exact source behavior and label unknown formulas as simulated.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
