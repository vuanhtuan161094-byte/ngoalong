# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest product commit: `c11a5520b5c2046232e0b24bcad9d6bc72e0c8ee`.

## Completed

- Corrected the P2 test fixture to use Chu Du's source q3 `Hỏa Thần` and fixed the city building anchors and mobile hitbox overlap.
- Added reproducible WebP runtime derivatives from preserved PNG masters. All 773 embedded hero assets are hash-checked; the standalone offline `index.html` is 84,053,850 bytes.
- Focused checks passed: data validation, canonical build checks, P2 advanced combat/replay 12/12, and city desktop/mobile 9/9.
- G04: connected nine Mobile Wiki event tokens across the 8th-anniversary and Cửu Ngũ Chí Tôn collections. The real inventory UI supports merchant purchase, set progress, one-time claiming, and simulated rewards through the Save-v5 receipt ledger.
- G05 city rendering: raised the WLY2 city-map sizing rule above the shared hero stylesheet so the 2000×1328 map remains contained and its building anchors stay aligned.

## Current batch

G04 event collections are pushed through `b5816a822c316a6fd26e247c0ce36b94462e1922`. G05 city sizing fix is pushed in `a77fc64bdeff65ad8feb932367fb6185356fc05a`; canonical data/build checks and city browser gate 9/9 passed. A downloaded WLY2 build reproduced `cover, cover`; the higher-specificity selector changed it to `contain, contain` with building anchors aligned, and the source-city browser gate passed 13/13 on the patched WLY2 fixture. The earlier UI review failure came from sweeping windows after hero controls mutated the pane list. The sweep now runs before those interactions, preserving every assertion; against the downloaded prior WLY2 build it captured 30/30 screens and passed both mobile flows. Exact-SHA Actions for `a77fc64bdeff65ad8feb932367fb6185356fc05a` are in progress and have not been awaited.

## Remaining work

- Continue G01–G09 gameplay and UI closure, then run the final release gate against the final pushed SHA.
- Current runtime roster has 374 identities; 368 have portrait and full-body art. Missing IDs: `mobile-vng-hero-3488` (Mã Hưu), `mobile-vng-hero-3531` (Vương Nguyên Cơ), `mobile-vng-hero-3972` (Phục Thọ), `mobile-vng-hero-3973` (Tào Tiết), `mobile-vng-hero-3974` (Trương Tinh Thái), and `mobile-vng-hero-3975` (Bộ Luyện Sư).
- Product owner visual and device acceptance remain pending.

## Blockers

None for this batch. Remaining gameplay and acceptance gates are open work, not completed work.
