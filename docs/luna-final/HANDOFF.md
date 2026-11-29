# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- This checkpoint follows pushed parent `d3f19b341057813e243fecbc9e8d86388668f198` on `feature/ngoalong-v1-complete`; it retains the earlier branch history. The current gameplay batch adds source effect 127 on top of that parent. No merge or main-branch push has occurred.
- The exact-SHA full regression and One Link UI review for `2593367` both passed. The full regression failure at parent `f822148` was a missing production helper in the test fixture; that fixture now includes `mobileApplySourceLureMorale` and asserts both normal-action and counter morale events.
- The current gameplay batch adds source effect 127 Bạo Thương to the sole native P2 hit path. It parses the source 200% critical-damage target and 3-turn duration; converting the existing P2 1.42 multiplier is explicitly SIMULATED. Source effects 85 and 124 remain covered, along with Save v5 and ART HOLD. Rebuild/canonical checks, Wiki adapters 30/30, Content C browser 234/234, and 30/30 screenshot recapture passed locally. The current canonical HTML is 84,154,790 bytes, SHA-256 `2eca91ca52c84351ba3849701685120b97a9b81f0ac514acd8d7c275d7648c6d`.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

G04 extension: item 458 grants its Wiki quantities of Trân Châu ×20, Ngọc Bôi ×10 and Kim Lô ×3. Item 1105 grants exactly 1,000 Chinh Chiến EXP. Both use existing item receipts and Save-v5 wallets; the interface distinguishes source quantities from simulated merchant price. Browser tests use the real runtime transactions.

G01 effects 85/124/127: Sợ Hãi uses the source 4.5% PvP chance and clears on damage; Hỏa Thần grants the source-listed 25 morale on a positive hit against Thiêu Đốt/Thiên Hỏa targets, with the unpublished extra damage multiplier left unresolved; Bạo Thương sets the critical-damage target to the source-published 200% for three turns. P2's 1.42 base critical multiplier is a local simulated baseline and is explicitly carried in the combat receipt.

Canonical one-file build is 84,154,790 bytes, SHA-256 `2eca91ca52c84351ba3849701685120b97a9b81f0ac514acd8d7c275d7648c6d`. `qa/finalization-evidence/screenshots/results.json`, 30 desktop/mobile screen captures, the P2 combat MP4 and its receipt bind to this hash. Video SHA-256: `02dd1aface2b110bab9f24d4f2088ebbd45d83a4116dff41d71808c01e2ff152`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 234/234, zero page errors; includes source ID127's 200%/3-turn descriptor and native P2 critical-hit damage ratio evidence.
- Item integration browser: 31/31; focused item Node suites: 34/34.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- 30/30 current-candidate runtime screen captures passed at 1280×720 and 390×844 with zero browser errors and live recruit/formations Save-v5 interactions.
- Video contains 52 frames from four actual native P2 events, including Quan Vũ's skill hit; zero browser errors.

Exact-SHA full regression, WLY2 production build and One Link UI review for pushed parent `d3f19b341057813e243fecbc9e8d86388668f198` passed ([full regression](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46303684396), [WLY2 source build](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46303684391), [UI review](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46303700573)). The next commit will trigger its own exact-SHA checks.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,087 morale variables simulated, zero unresolved morale variables; 93 source-status IDs, 39 legacy IDs; 1,102 unresolved secondary-effect records.
- G04 still has 585 fallback rows (355 typed, 230 untyped), plus unresolved item-acquisition and development-material routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Confirm the latest pushed SHA and its Actions runs on this feature branch.
2. Continue the highest-value unresolved G01–G09 runtime work from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; preserve exact source behavior and label unknown formulas as simulated.
3. Use focused gates for changed systems, retain assertions, and update the checkpoint after concrete implementation and evidence.
