# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Current worktree follows pushed parent `d17efb90524dd094a1758923a8b650d875fa1956` on `feature/ngoalong-v1-complete`; no merge or main-branch push has occurred. Parent WLY2 build run `46309516229` and UI review run `46309534022` passed; full regression run `46309516307` was in progress at checkpoint.
- The exact-SHA full regression and One Link UI review for `2593367` both passed. The full regression failure at parent `f822148` was a missing production helper in the test fixture; that fixture now includes `mobileApplySourceLureMorale` and asserts both normal-action and counter morale events.
- The preceding gameplay batch adds source effect 121 Di Kế to the sole native P2 path; its per-row 54/160/240 interpretation and 99-layer cap are explicitly SIMULATED. This uncommitted G04 batch additionally connects eight exact-name/category `Sách Vạn Năng` campaign drops to the existing Save-v5 `bookExp` wallet through the shared inventory receipts. Quantity one is SIMULATED; four generic `Nguyên liệu` drops remain unresolved and ungranted. The current canonical HTML is 84,163,915 bytes, SHA-256 `2b603dc7ca73cbcb465a30b7d49cdf3c20636667293e91fe72d39bc344866384`.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Canonical one-file build is 84,163,915 bytes, SHA-256 `2b603dc7ca73cbcb465a30b7d49cdf3c20636667293e91fe72d39bc344866384`. `qa/finalization-evidence/screenshots/results.json`, 30 desktop/mobile screen captures, the P2 combat MP4 and its receipt bind to this hash. Video SHA-256: `1e4fb0bbbf7d720efa937bbad6e1bc16f134b9360bf94726aa93415b088b1856`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 239/239, zero page errors; includes source ID121 54/160/240 adapters, a native two-stack death trigger, source ID127 critical-damage behavior and campaign book-wallet settlement. The new Mobile inventory source Node tests pass 9/9.
- Item integration browser: 31/31; focused item Node suites: 34/34.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- 30/30 current-candidate runtime screen captures passed at 1280×720 and 390×844 with zero browser errors and live recruit/formations Save-v5 interactions.
- Video contains 52 frames from four actual native P2 events, including Quan Vũ's skill hit; zero browser errors.

Parent d17efb9 exact-SHA WLY2 build ([run 46309516229](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46309516229)) and One Link UI review ([run 46309534022](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46309534022)) passed; full regression ([run 46309516307](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46309516307)) was still running at checkpoint. This G04 candidate follows d17efb9 and needs exact-SHA CI.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,087 morale variables simulated, zero unresolved morale variables; 94 source-status IDs, 39 legacy IDs; 1,062 unresolved secondary-effect records.
- G04 still has 585 fallback rows (355 typed, 230 untyped), 22 unresolved equipment shop costs, 37 non-forward/same-slot gear relations, four generic `Nguyên liệu` drops, and unresolved item-acquisition/development-material routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Confirm the latest pushed SHA and its Actions runs on this feature branch.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve exact source behavior and label unknown formulas as simulated.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
