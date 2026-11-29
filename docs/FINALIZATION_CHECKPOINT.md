# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `36e2d480ea2ce911349a788399766f725b4be877` (pushed). Release state: **NOT COMPLETE**; no merge performed.

## Completed batches

- G05: city map stays contained at desktop and mobile sizes; WLY2 building anchors align (`c11a552`).
- G04: seven Mobile event reward boxes and seven Avatar crates settle through the inventory receipt ledger and Save v5 (`4043e04`).
- G04: source loot parser now recognizes named `Mở/Dùng nhận` tables with or without a colon. It connects verified wallet amounts, actual source item stacks, Tranh Long Ngọc enhancement currency, awakening materials, elite books and cosmetic unlocks. Incomplete reward lists keep their existing fallback (`36e2d48`).
- The generated offline `index.html` is 84,074,079 bytes, SHA-256 `3b0d827ce7078dd0f3456d0b115da7e545fe98010c210990b907b48f383db5e2`.

## Evidence

- `qa/nl_item_mobile_source_loot_group08.test.cjs`: 6/6 Node engine/parser cases passed; event reward table tests: 3/3.
- After the loot change, `tools/build_ngoa_long_items_v1.py` and `--check` passed with the same artifact hash. Data validation, hero asset verification and the mode/R03/R04 builders and reproducibility checks passed in the preceding canonical build.
- The prior candidate passed the inventory Chromium gate 27/27. It was not rerun here: this workspace has no Playwright Chromium executable, and the Cloud Desktop control tool is not exposed in this session. Hosted CI was not awaited.

## Remaining work

- G01–G09 gameplay/source parity, UI/reload coverage, balance and device acceptance remain open. G04 still has 585 typed or generic simulated fallback rows; gem acquisition and development-material coverage are incomplete. See [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Runtime roster: 374 identities; 368 have portrait and full-body art. Missing: `mobile-vng-hero-3488` (Mã Hưu), `mobile-vng-hero-3531` (Vương Nguyên Cơ), `mobile-vng-hero-3972` (Phục Thọ), `mobile-vng-hero-3973` (Tào Tiết), `mobile-vng-hero-3974` (Trương Tinh Thái), and `mobile-vng-hero-3975` (Bộ Luyện Sư).
- Product-owner visual and device acceptance remain pending. Preserve ART HOLD; do not merge or mark the product complete.
