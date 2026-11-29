# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `9ae804696362aed57d5d5682e8caf548593bf264` (pushed). Release state: **NOT COMPLETE**; no merge performed.

## Completed batches

- G05: WLY2 city map stays contained; building anchors align (`c11a552`).
- G04: seven Mobile reward boxes and seven Avatar crates settle through the inventory receipt ledger and Save v5 (`4043e04`). Named loot maps complete descriptions to real wallets, item IDs and cosmetic unlocks (`36e2d48`).
- B04: P2 compact roster heading follows the Save-v5 selected nation; combat authority and unit rendering remain native P2 (`3ffaaf1`).
- G04: Ngọa Long Chương exposes its four Wiki-listed exchange categories. Bách Khu Lệnh and Long Văn Kim Thù expose clearly marked simulated resource pools. All three use the existing item UI, receipt ledger and Save-v5 wallets (`d0c11e7`, `9ae8046`).
- Offline `index.html`: 84,079,583 bytes; SHA-256 `08bad1b1d26815bc30fb06cb4d1749e63767fd242faf185ae3c5b770a5483712`.

## Verification

- Choice exchange, named loot and event reward tests: 13/13 passed. Coverage includes all three generated exchange items, source-vs-simulated option labeling, Save-v5 wallet settlement, duplicate receipt, invalid choice and UI action.
- Item builder reproducibility, mode builder check, data validator, JavaScript syntax checks and `git diff --check` passed.
- Chromium was not rerun for these batches: this workspace has no Playwright Chromium executable and the Cloud Desktop control tool is unavailable. The previous inventory browser run was 27/27 before the named-loot and exchange changes.
- `qa/nl_item_consumables_ui_group08.test.cjs` still has three stale fixture assertions expecting archived `VNG_WIKI_MOBILE_CURRENT` records in the current-edition-only Wiki view; no test was weakened. The new exchange UI is covered by its focused test.

## Remaining work

- G01–G09 parity, live UI/reload coverage, economy balance and owner/device acceptance remain open. G04 still has 585 typed or generic simulated fallback rows, plus unresolved acquisition and development-material routes. See [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Six runtime heroes still lack exact-ID portrait and full-body art; do not substitute unrelated art. Preserve ART HOLD.
- Continue implementation on this branch. Do not merge or mark the product complete.
