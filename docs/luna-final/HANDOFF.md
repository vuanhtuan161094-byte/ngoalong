# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Last pushed base is `54ad4226a04899c7b40af65af44c67b41edcbdf2`; WLY2 run `46331944323` and One Link review `46331959629` passed, while full regression `46331944312` is still in progress. The prior `7ead8fc` full regression failed at the R04 mobile stage-25 button click; R04 passed 20/20 locally on an earlier candidate. No assertion was removed. No merge or main-branch push has occurred.
- The exact-SHA full regression and One Link UI review for `2593367` both passed. The full regression failure at parent `f822148` was a missing production helper in the test fixture; that fixture now includes `mobileApplySourceLureMorale` and asserts both normal-action and counter morale events.
- The current unpushed G01 batch implements source effect 120 Bạch Nhẫn: the status applies to the full allied side; each normal attack or counter adds one stack; every stack raises skill damage by the source-listed 10%, with the unit interpretation and 10-layer cap marked SIMULATED. Native P2 verifies the actual cast, both stack triggers, damage change and event-state snapshot. Effect 70 Tòng Long applies its source-listed 14%/20% base attack increase; the unpublished per-beneficial-effect scaling is simulated as 10% of base per additional status type, capped at +50%. Native P2 verifies the Chúa Lâm application across all five allies and a positive damage increase. The preceding G01 batches include Thần Tốc (ID93), Ma Long Tịnh Hóa (46), Vỡ Trận (117), Di Kế (121), Hổ Tiếu's conditional two-hit path and Hỏa Ngưu/Man Ngưu's three-stack control. Content C now passes 260/260 with 671 unresolved secondary-effect records. Pushed G04 work connects eight `Sách Vạn Năng` drops to the Save-v5 `bookExp` wallet; existing batches also add source-described stone-choice chests, receipt-tracked Đơn Ly Dị refunds and a simulated map-80 generic-material pool. Canonical HTML is 84,199,202 bytes, SHA-256 `d9e8c25a776966cd3e6446c7875cae526f143c96fc1c9a599e99226a9ea360b6`.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Current canonical one-file build is 84,199,202 bytes, SHA-256 `d9e8c25a776966cd3e6446c7875cae526f143c96fc1c9a599e99226a9ea360b6`. Existing `qa/finalization-evidence/screenshots/results.json`, 30 screen captures, P2 MP4 and receipt bind to the previous HTML hash `9fdb918bc47b95bd4a62840ac5d84b35b8c2a455c21551f6235b12a6373f3f31`; refresh them after a larger gameplay batch before final acceptance. Previous video SHA-256: `1a0cee1b096ccb84d2d34af2b7a5be6787bd87d57f828567982354a1b75ba0ed`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 260/260, zero page errors; includes source ID120 Bạch Nhẫn normal/counter stacking and skill damage, ID70 Tòng Long simulated buff scaling, source ID121 54/160/240 adapters and the native two-stack death trigger, source ID127 critical damage, conditional control and replay for Hổ Tiếu/Nguyệt Hồn, Hỏa Ngưu/Man Ngưu and Vỡ Trận/Thiên Hỏa, Ma Long Tịnh Hóa, Thần Tốc's SIMULATED 2x controlled-target bonus, campaign book-wallet settlement and material choices. The Wiki gameplay adapter suite passes 30/30 with the real event-collection dependencies; focused exact-bundle and choice/exchange item groups pass 6/6. CL-P3 economy/navigation passes 32/32; the live Mobile item UI gate passes 34/34; prior focused inventory groups pass 19/19.
- Mobile item UI Chromium: 34/34; Mobile inventory source Node tests: 9/9; earlier focused item Node suites: 34/34.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- Prior-candidate 30/30 runtime screen captures passed at 1280×720 and 390×844; prior P2 video contains 52 frames from four actual P2 events, including Quan Vũ's skill hit. Both receipts bind to HTML SHA `9fdb918b`, not the current candidate.

Exact-SHA Actions for pushed `54ad422`: [WLY2 build](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46331944323) and [One Link UI review](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46331959629) passed; [full regression](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46331944312) is still running. The current unpushed candidate needs exact-SHA Actions after commit and push.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,258 morale variables simulated, zero unresolved morale variables; 95 source-status IDs, 38 legacy IDs; 671 unresolved secondary-effect records.
- G04 still has 585 fallback rows (363 typed, 222 untyped), 22 source currency IDs unpublished for equipment costs (purchase stays available through a simulated Bạc fallback), 37 non-forward/same-slot gear relations, four generic material drops with simulated item identity/selection/quantity, and unresolved development-material use routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Confirm the latest pushed SHA and its Actions runs on this feature branch.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve exact source behavior and label unknown formulas as simulated.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
