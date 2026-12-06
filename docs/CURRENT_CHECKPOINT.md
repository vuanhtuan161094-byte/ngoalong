# Current checkpoint — 2026-12-06

**ONE GAME CONSOLIDATION / PLAYER EXPERIENCE RECOVERY.** Last technically accepted code: `dd77a645f040ebeff3e88d055ad9fe3d6415133b`. Owner playtest reported confusing opening UX, stale UI/VFX and missing original chibi art. Do not call that build the completed product.

## Verified facts
- Focused [#677](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/47669057594) PASS, HTML SHA-256 `62f406f62f99415cd1bd37fb53adcd062dcf298677c1cbfb636c4556c44694ce`.
- WLY2 [#181](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/47669057646) PASS, different HTML SHA-256 `5e2738e699f1f1701b559ec00e5f39a8f4990bbca9b2e9500250fee0b7f217a1`. Optional production assets caused build divergence. Those checks are not one-byte-identical acceptance.
- The old production-state pointer was c146c820 (November). Replace it with the last verified baseline and a pending consolidated acceptance, not a fabricated new build hash.
- Root tracked index.html is 89,819,431 bytes, a generator input, not the rebuilt CI artifact. Only the single verified player artifact is a delivery.
- R11 and style-lock trees copied byte-exactly from Heoofgaia commit 2592eb1226e8604b99e8a24ae817d17ae92b735d: R11 33 files including 28 PNGs, tree e1fdcf9d2e9448cec6b19588bfee65da6951d85d; style tree 9014e0ce4c04ea1447ed9338679f5678d6718173. R15/R16 remain pinned recovery sources. No new art and no changed runtime troop binding in this source-preservation batch.
- The terrain side branch is 28 commits behind / 0 ahead; art-v6 and two Studio branches have unique commits. Do not delete those sources indiscriminately. Heoofgaia also hosts other games. No merge or branch deletion.

## Consolidation change
Use a shared production asset preparation action and one generator sequence. Require both production packs in release builds. Focused QA runs existing gameplay and visual/VFX tests on the same unchanged HTML and is the sole player publisher. Review/legacy jobs retain evidence only. Await exact-HEAD CI; do not mark this source change as PASS before runs and actual artifact are verified.

## Acceptance gaps
1. Complete R15/R16 exact recovery, inventory unique art/staging assets across branches, compare R11/approved current art and bind by stable IDs; retain quarantined assets only as sources.
2. Fresh Save guided opening with actual native controls and completion states; canonical Mobile-first navigation, correct economic labels, no duplicate routes after replacement action is proven.
3. Review all screens at 1280x720 including troop/city/hero/item/formation/campaign/advanced systems, missing enemy portraits, squad readability, event-timed VFX/video and Save reload.
4. Prove one canonical artifact passes combined tests and owner play; full endgame and device acceptance still open.

The sole live delivery pointer is [production-state.json](../tools/luna/final/production-state.json). Earlier detailed checkpoints are retained in [Git history](https://github.com/vuanhtuan161094-byte/ngoalong/tree/dd77a645f040ebeff3e88d055ad9fe3d6415133b/docs/CURRENT_CHECKPOINT.md), not active task instructions.
