# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest product commit: `ddfcd96d48c23307278c7f1618cd303b6f3984f3`.

## Completed

- Corrected the P2 test fixture to use Chu Du's source q3 `Hỏa Thần` and fixed the city building anchors and mobile hitbox overlap.
- Added reproducible WebP runtime derivatives from preserved PNG masters. All 773 embedded hero assets are hash-checked; the standalone offline `index.html` is 84,053,850 bytes.
- Focused checks passed: data validation, canonical build checks, P2 advanced combat/replay 12/12, and city desktop/mobile 9/9.
- G04: connected nine Mobile Wiki event tokens across the 8th-anniversary and Cửu Ngũ Chí Tôn collections. The real inventory UI supports merchant purchase, set progress, one-time claiming, and simulated rewards through the Save-v5 receipt ledger.

## Current batch

G04 event collections are committed as `ddfcd96d48c23307278c7f1618cd303b6f3984f3` and locally verified: focused engine/UI tests 2/2, real Chromium item integration 24/24, canonical data/build checks passed. Remote is still at parent `6bd3774e10a9b13bb2d76efb031b51cba3cb859d`; push is next. No new CI run has been awaited.

## Remaining work

- Continue G01–G09 gameplay and UI closure, then run the final release gate against the final pushed SHA.
- Current runtime roster has 374 identities; 368 have portrait and full-body art. Missing IDs: `mobile-vng-hero-3488` (Mã Hưu), `mobile-vng-hero-3531` (Vương Nguyên Cơ), `mobile-vng-hero-3972` (Phục Thọ), `mobile-vng-hero-3973` (Tào Tiết), `mobile-vng-hero-3974` (Trương Tinh Thái), and `mobile-vng-hero-3975` (Bộ Luyện Sư).
- Product owner visual and device acceptance remain pending.

## Blockers

None for this batch. Remaining gameplay and acceptance gates are open work, not completed work.
