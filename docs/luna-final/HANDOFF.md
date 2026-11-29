# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Branch `feature/ngoalong-v1-complete` currently points to pushed fixture follow-up `25933676e4b454ded896a6d904fb9173f5790d36`; it retains the earlier branch history. No merge or main-branch push has occurred.
- The exact-SHA full regression and One Link UI review for `2593367` both passed. The full regression failure at parent `f822148` was a missing production helper in the test fixture; that fixture now includes `mobileApplySourceLureMorale` and asserts both normal-action and counter morale events.
- The current gameplay worktree adds two source-exact item bundle effects, a deterministic seed for the ordered multi-hit smoke, and current HTML/evidence receipts. Rebuild/canonical checks, 34 item Node tests, item browser integration 31/31, and Content C browser 225/225 passed locally. The current candidate HTML is 84,140,625 bytes, SHA-256 `c9e6fca24e8c8f9c59aa8af503f37eb2ec3c5d68efa850986e9299c7b0e581e2`.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

Canonical one-file build is 84,140,625 bytes, SHA-256 `c9e6fca24e8c8f9c59aa8af503f37eb2ec3c5d68efa850986e9299c7b0e581e2`. `qa/finalization-evidence/screenshots/results.json`, 30 desktop/mobile screen captures, the P2 combat MP4 and its receipt bind to this hash. Video SHA-256: `93d8c8cd38de7104492b4995385b5c45c8f76436360774489b7286eedf51d56f`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 225/225, zero page errors.
- Item integration browser: 31/31; focused item Node suites: 34/34.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- 30/30 current-candidate runtime screen captures passed at 1280×720 and 390×844 with zero browser errors and live recruit/formations Save-v5 interactions.
- Video contains 52 frames from four actual native P2 events, including Quan Vũ's skill hit; zero browser errors.

Exact-SHA CI for `25933676e4b454ded896a6d904fb9173f5790d36`: full regression and One Link UI review pass, WLY2 source asset build pass. The G04 extension candidate listed above has not yet been pushed or CI-checked.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,087 morale variables simulated, zero unresolved morale variables; 90 source-status IDs, 39 legacy IDs; 1,311 unresolved secondary-effect records.
- G04 still has 585 fallback rows (355 typed, 230 untyped), plus unresolved item-acquisition and development-material routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Confirm the latest pushed SHA and its Actions runs on this feature branch.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve exact source behavior and label unknown formulas as simulated.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
