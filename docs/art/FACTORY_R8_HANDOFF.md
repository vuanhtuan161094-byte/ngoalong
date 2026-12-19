# FACTORY R8 — FINAL MILITARY ART CLOSURE (handoff 2026-12-16)

## Exact runtime baseline and branch authority

- Repository: `vuanhtuan161094-byte/ngoalong`; existing PR #1; branch `feature/ngoalong-v1-complete`; main must NOT be merged.
- R6 exact commit `593310b470962be9b6d11aff11deaa1b356d9b84`: [CI797 PASS](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49623159959), [Asset250 PASS](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49623159958). Runtime evidence artifact 16921561683.
- R7 exact runtime/code commit `84dc7d9b79fd8eadde1de00725c8d1f4f7bc6e40`. At handoff the jobs of [CI798](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49691629879) and [Asset251](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49691629945) were rechecked: focused gameplay/Save/data and Asset build both SUCCESS. Full integration and final gameplay acceptance jobs were skipped, not PASS. Docs-only handoff commit does not supersede the exact runtime evidence SHA.
- [Asset251 actual runtime evidence](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49691629945/artifacts/16950768319); [CI798 focused evidence](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49691629879/artifacts/16951963272); [CI798 exact player candidate](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49691629879/artifacts/16951324800). Artifacts listed as unexpired at handoff. Download, verify and inspect before visual signoff or delivery. No owner aesthetic PASS claimed.
- Earlier R6 HTML SHA256 independently verified: `5b69574122513e08e2d8195d354b1627593af4716a35e8ff1f4f098ff330e74f`. Do not mistake this for the R7 hash.

## Completed work

- R6: 225 ordinary IDs, 20 elite IDs; 184 ordinary individual exact sprite bindings (18 original full, 3 DTA02 idle only, 163 new R6 pairs); 41 representative fallbacks (36 quarantined pairs + 5 HOLD). Exact identity checks are not equivalent to art approval.
- R7: 76 accepted high-tier pairs / 152 frames regenerated directly from hash-verified RGBA masters in owner R4/R5 archives, 128x128 -> 192x192 alpha WebP. Tier5 35, Tier6 34, Tier7 7. Two R6 IDs 447/448 remain 128x128 because R5 master provenance was not verified. Runtime renderer accepts per-model cell/pivot and crops card previews with real dimensions. Normalized silhouette footprint and native combat geometry preserved. New WebP bytes ~1.65 MB vs ~1.18 MB for same frames, ~40% increase. No gameplay change.
- Source: [R7 candidate](FACTORY_R7_HD_CANDIDATE.md); [R6 manifest](../../assets/ngoalong/troops_factory_r6/manifest.json); [R7 HD manifest](../../assets/ngoalong/troops_factory_r6/hd-manifest.json); tools/nl_original_chibi_pack.py; tools/nl_art_d2.js; qa/nl_original_chibi_browser.py.
- QA now purchases valid high-tier troops through native transaction in seeded test save, opens real formation and native NPC combat, checks exact selected/deployed/drawn ID, debits and Save/event invariants. Look for `qa/original-chibi-runtime/high-tier-native-report.json`, `native-tier5-formation.png`, `native-tier5-combat.png` and equivalents for Tier6/7 inside Asset251. Download actual artifact and show images; do not substitute baseline low-tier screenshots.
- Local Chromium was unavailable (launcher but no binary), so do not claim local browser PASS. Hosted Asset251 build succeeded; inspect specific evidence directly.

## Open blockers, not approved

- 36 excluded R6 candidate pairs. Tier1: 18. Tier3: 71,72,74,75,76,77,81,82,83,85,86,87,89,90,91,92,93,94,95,96,97,98,99. Tier5: 199,203,204,223,224. Tier6: 238,239,280,281,302,303. Tier7: 450. Detailed per-ID reasons in R6 manifest; do not blindly relabel or activate. Source clipping, identity/anatomy/weapon mismatch, alpha approximation are distinct.
- Three missing Attack Contact: 16 (Trùng Thương), 17 (Trùng Kích), 20 (Nỏ Binh). Preserve existing idle identity; do not reuse idle as an accepted attack.
- HOLD: 60,61,62,63,66 untouched.
- Baseline visual review: Tier6 soldiers were noticeably too small compared with Tier5/7. R7 increases resolution, not on-screen size. Outstanding scale normalization should use actual alpha silhouette and paired foot anchor, not merely canvas size; maintain safe combat slot spacing. WebP weight should be optimized without obvious quality loss.
- Native Tier5–7 screenshots and their aesthetics at exact R7 still require direct inspection. Do not claim total military closure or 225/225 until all applicable gates pass.

## Next task: execute Factory R8 directly

1. Read this handoff, AGENTS.md, existing product authority/current checkpoint and manifests. Verify latest PR1 HEAD and exact R7 evidence; no repeated broad research.
2. Download and display real Asset251 Doanh Trại, Bày Trận, Combat screenshots with high-tier native deployment; read report and compare with R6.
3. Recover high-resolution originals first; repair 36 quarantined candidates in large batches, and complete 3 matching attacks. Only create original replacement art if existing master is inadequate. Preserve tier style, identity, species, gender, weapon, mount, alpha, stable ID, paired poses and provenance. Reject ambiguous identity and clipping. No fake pass.
4. Optimize actual sprite silhouette size, clarity and weight; particularly small Tier6. Validate actual runtime and native Save/gameplay invariants. Only fix evidenced blockers.
5. Commit to existing PR1 via GitHub connector, check exact HEAD workflows, display real screenshots with native Tier5–7 deployment. Never merge main or cancel CI.

## LOCK

ONE GAME; P2; Save v5; ECONOMY LOCK; 374 feminized hero identities; all HOLD; no gameplay changes; no mockups; no redundant research; no Codex Cloud; no cancellation of CI; no main merge. All earlier owner locks remain binding.

Status: **R7 technical focused/asset jobs PASS; R7 visual acceptance pending; R8 total closure OPEN.**
