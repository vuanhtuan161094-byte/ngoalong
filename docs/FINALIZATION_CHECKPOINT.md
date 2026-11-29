# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `4043e047f868f5aec82a7e3f95ec5ce1401cb7eb` (pushed). Release state: **NOT COMPLETE**; G01–G09 remain partial. No merge performed.

## Latest batch: G04 event rewards

- Connected seven Mobile Wiki event reward boxes and seven Avatar crates to the inventory transaction engine and Save-v5 state. Each reward box selects one of nine mapped rewards; duplicate Avatar outcomes are excluded once unlocked.
- The Wiki does not establish probability weights, merchant pricing, or a purchase gate. Equal-weight draws, 10,000 Bạc price, and commander-level 10 gate are labeled SIMULATED. Source item identity, names, descriptions, and listed reward quantities are builder-validated.
- Avatar unlocks persist in `nlContentC.mobileAvatarUnlocks`; inventory displays collection progress. A repeated direct Avatar crate claim is rejected without consuming its stack.
- The generated offline `index.html` is 84,072,405 bytes, SHA-256 `7d6d45288a7fbccbb6a0e91bc9db0e6525ad53e41c66f59490ae5640ff4dc8f9`.

## Evidence

- `qa/nl_item_mobile_event_reward_tables_group08.test.cjs`: 3/3 focused tests passed.
- `qa/nl_item_integration.py`: Chromium inventory gate 27/27 passed, including event-box purchase/open, one reward delta, Save-v5 state, and mobile overflow.
- Data validation, hero runtime asset check, canonical mode/R03/R04/item builds and reproducibility checks passed; `git diff --check` passed.
- The commit was pushed by fast-forward to `origin/feature/ngoalong-v1-complete`. No full regression or hosted CI wait was run for this batch.

## Remaining work

- G01–G09 gameplay, source parity, UI/reload coverage, balance, and device acceptance remain open. G04 still has 585 playable item rows using typed or generic simulated fallbacks; gem acquisition and development-material coverage are incomplete. The detailed scope is in [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Current runtime roster has 374 identities; 368 have portrait and full-body art. Missing IDs: `mobile-vng-hero-3488` (Mã Hưu), `mobile-vng-hero-3531` (Vương Nguyên Cơ), `mobile-vng-hero-3972` (Phục Thọ), `mobile-vng-hero-3973` (Tào Tiết), `mobile-vng-hero-3974` (Trương Tinh Thái), and `mobile-vng-hero-3975` (Bộ Luyện Sư).
- Product-owner visual and device acceptance remain pending. Preserve ART HOLD and do not merge or mark the product complete.
