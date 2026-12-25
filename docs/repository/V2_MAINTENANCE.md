# V2 maintenance and cleanup — 2026-12-25
Audit exact pre-cleanup HEAD 49e70d14c7e64d3734e90fdb5da07f398924cb5a. Git tree complete: 5,517 paths, 5,198 distinct blobs, 2,570,715,756 logical bytes; 2,533,205,616 distinct current blob bytes. GitHub repository size metadata 2,208,062 KB (not equivalent to working tree or Actions storage). 69 identical blob groups, 37,510,140 logical duplicate bytes; Git already shares identical blob objects. Do not delete mappings merely because bytes match.
| Area | Files | Logical bytes | Rule |
|---|---:|---:|---|
| assets | 2834 | 1495664513 | preserve masters and runtime consumers |
| data | 1395 | 542067656 | preserve authoritative data and provenance |
| source_archive | 333 | 283092852 | archive only after dependency/restore check |
| docs | 433 | 99348230 | index, avoid duplicating runtime binaries |
| index.html | 1 | 89819431 | generator input, not latest delivery |
| qa | 341 | 54516188 | retain native coverage |
| tools | 121 | 5988584 | single production harness |
Other paths retained. 24 workflows: no gate deletion. Existing V2 pilot is manual; keep exact B and closure paths. Do not fire CI for navigation-only edits.

## Branch inventory (relative to audited V2)
- commercial/total-overhaul-v1: f1090f805b98607ab831dc48d1c8f600d76114c7, immutable baseline.
- feature/ngoalong-v1-complete: 3ee37b15c7804f9a326d6354f9202c7e36bb6e2d, 0 unique commits, protected by owner instruction to preserve baseline.
- feature/ngoalong-combat-r2-terrain: 1500ce3ac91dad6cc7f98fb341a863c662b400fc, 0 unique commits; archive candidate only after terrain LOCK dependency verification.
- feature/ngoalong-art-v6: 9eacc36a10ec4982bd24d4b376cccd1e7c26fd9d, 6 unique commits; HOLD.
- studio/r4-native-all-heroes: 62d80184e5bdd9ec52c24519e1d780d181e18a2e, 2 unique commits; HOLD.
- studio/r4-native-portrait-comparison: e9ef19e59558faa9fe27090d894aaf5f0500ef1e, 1 unique commit; HOLD.
- main: 58a11806dd5eb0267244407b7808fe7848406808, untouched.
No branch deletion or force push.

## Artifact retention
GitHub reported 2,727 artifact records; first 100 totaled 9,124,583,795 bytes. This is a sample, not all storage. Explicitly retain current inputs and evidence:
| Run | Artifact | Purpose |
|---|---|---|
| 51557597595 | 17756582085 | canonical V2 input |
| 51562634751 | 17757954060 | commercial canonical input |
| 51567890210 | 17759439012 | source-derived atlas and trace |
| 51694254838 | 17812331568 | accepted Web fallback |
| 51694254838 | 17813005070 | Android input currently referenced by workflow |
| 51694254838 | 17812861535 | retained WASM binary/evidence |
| 51696090294 | 17813376318 | failed WASM closure evidence |
| 51697884012 | 17814540123 | B streaming candidate |
| 51697884012 | 17813433389 | KTX2 derivatives/evidence |
Not an exhaustive historical retention list. Prior owner-accepted art, Save and gameplay evidence remains HOLD. Do not delete by age or name alone. Build reproducibility requires durable original bytes, manifests and SHA256; expiring CI artifacts are not master backups. Before moving any master/archive to Drive, verify source/target hashes and restore paths. Git object history is not reduced by deleting a path at HEAD. No history rewrite. Connector currently offers no branch or Actions artifact deletion operation; no physical deletion claimed.

## B result (CI51697884012, exact 49e70d14)
Same-run paired 12-second full native stage28 5v5 fixture, both active start/end, Save5. PSS 1093003264 -> 884073472 bytes; FPS 55.58565 -> 56.75236; P95 33.3 -> 16.8ms; native boot ready 3948.1 -> 2546.3ms; CPU one-core 89.23 -> 85.91%. DOM count and observed event count differ (11 vs 12); diagnostic not deterministic gameplay parity. HTML 331820249 -> 135461347 bytes plus 147261744 assets. PNG vs KTX2 source-derived layer: 4306735 -> 2283489 file bytes; RGBA 16777216 -> BC7 resource 4194304 bytes; 27.818 -> 26.765 FPS; mean absolute RGB differences <1, maxima up to 52; not full visual acceptance. Both unload PASS. SwiftShader, physical VRAM unknown. Keep KTX2 opt-in; do not apply across all masters.
Web ZIP SHA256 02c5e5c6d1e8f8d93f986cd951ff72a311e4ca71b2f44b8045b7a3e5de125857.
Next: reuse B candidate; target Android APK build/runtime failure and WASM loader/runtime failure from CI51696090294, no re-run of B absent changed input. Then memory lifecycle and physical device measurements. Do not claim Android release or full Rust migration.
