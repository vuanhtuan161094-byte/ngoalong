# E04 G — Total runtime review (2026-12-06 UTC+7)

Owner authorized runtime review, immediate lock of accepted screens, no code changes, no new mockups, no F reopening.

Evidence: Desktop #133 (47556170754), JPG gallery artifact 15947763966, exact source SHA `8fbcf9ea39ab76b4066079e6638d274dd6fe710f`; Chromium canonical offline HTML, 1280x720, Save v5. All seven G screenshots extracted, individually visually reviewed, and SHA-256 matched corresponding manifest screen entries. CI #670 and Desktop #133 passed. Current HEAD at review `200cfbc82920cadc9a2748f19699697ef89da716`; Desktop #134 and CI #672 in progress at first check. This review is of exact #133 evidence, not a new test of later HEAD. Later changes include shared builder/classic web files; recheck G with fresh runtime in final acceptance.

| ID | Decision | Bounded observations / corrections |
|---|---|---|
| G01 Khoa ky | MINOR FIX | Remove project-internal fee wording and Save v5 reference from player-facing guidance; soften right edge of existing strategist portrait. Retain layout and costs. |
| G02 Quoc gia | ACCEPTED / LOCKED | Three faction cards readable; no blocking visual issue. |
| G03 Nhiem vu | MINOR FIX | Header selected mission name visibly truncated; use player-facing official iron label rather than legacy technical qualifier, preserving ID and reward amount. |
| G04 Chien bao | ACCEPTED / LOCKED | Report and replay entry clear; no Replay redesign or E reopening. |
| G05 Nhat ky | MINOR FIX | Replace old Heoofgaia website reference with neutral JSON backup/import guidance; separate adjacent buttons slightly. Preserve reset warning and Save logic. |
| G06 Cai dat | MINOR FIX | Make actual on/off state clear; clarify zero offline audio files vs synthesized sound without changing audio behavior. |
| G07 Menu tong | ACCEPTED / LOCKED | Eight function tiles and close button clear. |

3/7 locked; 4/7 pending minor UI/copy changes only. No redesign, no new assets, no gameplay changes. F remains locked. ONE GAME, Save v5, Web only, no main merge, no Codex Cloud. Next: owner approval for bounded G01/G03/G05/G06 polish and final runtime check. Locked screens only regression-check, do not polish.
