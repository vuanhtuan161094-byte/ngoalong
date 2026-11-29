# Ngoalong Luna FINAL handoff

## Active task

Continue total product finalization for Mưu Định Tam Quốc in `/workspace/ngoalong`, branch `feature/ngoalong-v1-complete`. The user's full request is in the conversation. Complete gameplay in large practical batches, preserve ONE GAME, native P2, Save v5 and ART HOLD. Do not merge, force-push, use Codex Cloud, generate art, or claim completion while the known gaps remain.

The required authority docs and `.agents/skills/ngoalong-luna-final/SKILL.md` were read this session. Use the source lookup/audit tools by ID and module; do not load the 84 MB generated HTML or large catalogs into model context. Canonical builder sequence remains in `AGENTS.md`.

## Branch and current workspace

- Local starting commit: `cae492f1df4c528823309d6eea59fe529d96c666`.
- Last fetched `origin/feature/ngoalong-v1-complete`: `ecfac7b8c57689f93d724434868270a40afd7ceb`, an ancestor of the local branch.
- This gameplay/UI/evidence batch is still uncommitted. Check `git status` and fetch the target branch before commit/push. Preserve all prior local commits and changes.
- No merge or main-branch push has occurred.

## Latest completed batch

G01 source-skill/P2 work:

- Source skill parsing preserves independent target clauses: Phá Địch Tiên Phong damages the lowest-HP enemy and its separate dispel selects the least-troop enemy.
- Added source coverage for repeated all-enemy hits, exact ordered multi-hit ratios, random/all-ally healing waves, effects 88/143/192/238/279/117, source morale effects and bracketed morale cost.
- Bracketed 200-morale cost is enforced in native P2. Only units with a published source skill cost above 130 receive a runtime morale cap up to that cost. Skill expenditure bypasses negative-morale protection; other units retain the 130 cap. No Save-v5 schema change or second combat engine.
- Corrected the Content C launch fixture to reset the already-cleared first NPC before opening a real native battle.
- Fixed A2 and R04 browser QA navigation to use visible live window controls.

Canonical one-file build is 84,139,056 bytes, SHA-256 `8b6ebcaae2a579dfa16ba26a4dac148267d456b8609e25568c4a0e5f58a5733c`. `qa/finalization-evidence/screenshots/results.json`, 30 desktop/mobile screen captures, the P2 combat MP4 and its receipt bind to this hash. Video SHA-256: `79bed441d16d364507d640501ca1d486490d25cd6b2b2587730692a32c483b21`.

## Focused evidence on this build

- Data validation and hero manifest check passed.
- All canonical build `--check` gates passed.
- Content C Chromium browser: 224/224, zero page errors.
- Classic A2 Chromium browser passed, including recruit/Save-v5 paths.
- R04 Chromium runtime pilot: 20/20 desktop/mobile, zero browser errors.
- Final Kit audit/build/selftests and visual selftest ran. The static source audit still reports `gameplayReady: 0`; it is not a runtime-completion claim.
- 30/30 runtime screen captures passed at 1280×720 and 390×844 with zero browser errors and live recruit/formations Save-v5 interactions.
- Video contains 52 frames from four actual native P2 events, including Quan Vũ's skill hit; zero browser errors.

Hosted workflows for the new commit have not been observed yet. Earlier exact-SHA CI failed A2 because it did not open the recruitment pane through the visible Heroes UI, and failed R04 because it selected a hidden stage action. Both fixes pass locally. Do not wait for CI before continuing independent implementation and do not rerun the same SHA.

## Open product gaps

- Product is **NOT COMPLETE**. Continue G01–G09 and verify live state changes, Save/load, battle and replay.
- Current NPC skill audit: 25,195 units; 8,087 morale variables simulated, zero unresolved morale variables; 90 source-status IDs, 39 legacy IDs; 1,311 unresolved secondary-effect records.
- G04 still has 585 generic fallback rows (353 typed, 232 untyped), plus unresolved item-acquisition and development-material routes.
- Six exact-ID hero portrait/full-body assets are missing: Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, Bộ Luyện Sư. Preserve ART HOLD.
- Source parity, economy balance and owner/device acceptance remain open. Static source-reference audit reports `gameplayReady: 0`.

## Immediate continuation

1. Review the diff and exact current status; remove only generated `__pycache__` files, and distinguish canonical evidence images from incidental QA captures.
2. Commit the built HTML, generator/runtime fixes, focused QA, evidence and checkpoint updates on this branch; push without force after verifying remote compatibility.
3. Inspect CI for the new exact SHA. Continue gameplay work while it runs; fix real failures, retain assertions and run only affected focused gates per batch.
4. Choose the next high-value unresolved G01–G09 gameplay subsystem from `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md`; update this checkpoint after concrete implementation and evidence.
