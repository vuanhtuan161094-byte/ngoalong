# TOTAL ASSET RECOVERY & BINDING FIX candidate

Baseline: 4ea64567f07452663fb71820268acd21e346bb8e; CI #684 completed success. ONE GAME, Native P2, Save v5 unchanged.

## Source findings and changes
- Source unit-detail: name collisions for 29/142, 31/111, 89/206, 260/405, 315/441. Stable source ID references for 407 nonempty icon records; no name fallback for exact ID UI.
- Source elite-detail: 20 appearances, 60 skill records; 19 normal-attack rows were overwritten by a common name. Key is appearance ID + zero-based skill position. Render source skill art in tabs and detail.
- Keep the existing strict 1564 canonical hash set. Source identity recovery adds 17 specifically enumerated filenames if no existing packed reference. Download/decode only from the authorized original source, hash and report separately; supplemental raw-byte pin requires exact CI evidence. No generated images. Do not claim final release until runtime and supplemental hash review.
- Awakening food: display existing exact resource icons res_26, res_27, res_28; no change to native name-keyed quote, wallet, or transaction.
- Original R12/R13/VFX R01 source trees match baseline pinned hashes. Keep source-only pending owner visual acceptance; do not replace approved runtime assets. BZ2100_2 (5) and BZ4000_2 (7) source frame recovery is deferred until actual runtime dependency is demonstrated.
- Full prior 8332-row ZIP not accessible in this session; exact affected source rows re-derived from repository. All other findings and complete visual acceptance remain open. No claim of QA pass on this candidate.

## Exact-head CI #685 / WLY2 #186 / Desktop #143 failure and correction

All three failed in source asset inventory preflight before HTML generation. Their logs agree on 407 troop references, 60 elite skill references and 17 supplemental filenames, but three filename pairs in the expected supplemental set were reversed by JavaScript integer-key enumeration during the prior independent audit. The raw unit-detail JSON has ID 111 before 31, 142 before 29 and 206 before 89; Python's original name map consequently retained 31, 29 and 89, not their partners. Actual legacy wrong-ID records are 111, 142, 206, 260 and 315. All ten members remain exact-ID-bound; the corrected supplemental allowlist uses 111/142/206 instead of their partners. The strict original 1564-file digest is unchanged, the exact 17-file gate is retained, and browser assertions cover both members of all five pairs and await real image decode. No gameplay, runtime implementation, save, or asset data changed in this correction. No fresh visual evidence exists yet. The 26 skill descriptors previously reported as fallbacks are not new gameplay scope; preserve them pending separate source/visual review. The full 8332-row audit ZIP remains unavailable.
