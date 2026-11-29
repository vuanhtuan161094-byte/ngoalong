# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `96b51ac59f81eef923ce9199d9c6ff3c7dcd3082` (pushed). Release state: **NOT COMPLETE**; no merge performed.

## Completed batches

- G05: WLY2 city map stays contained; building anchors align (`c11a552`).
- G04: seven Mobile reward boxes and seven Avatar crates settle through the inventory receipt ledger and Save v5 (`4043e04`). Named loot maps complete descriptions to real wallets, item IDs and cosmetic unlocks (`36e2d48`).
- B04: P2 compact roster heading follows the Save-v5 selected nation; combat authority and unit rendering remain native P2 (`3ffaaf1`).
- G04: Ngọa Long Chương exposes its four Wiki-listed exchange categories. Bách Khu Lệnh and Long Văn Kim Thù expose clearly marked simulated resource pools. All three use the existing item UI, receipt ledger and Save-v5 wallets (`d0c11e7`, `9ae8046`).
- G04: all 27 Wiki gem identities map to nine ranks across Bạo, Né and Phản slots. Gems can be bought through the simulated merchant, then attached or upgraded on the selected hero; the UI blocks same/lower-rank purchases and clearly labels the simulated route (`96b51ac`).
- Offline `index.html`: 84,080,463 bytes; SHA-256 `ddfef9229dde0b6e892a59f3c2f029eecb9d3d95a6f6dbf04628cab59b154785`.

## Verification

- Choice exchange, named loot, event rewards and gem progression tests: 16/16 passed. The gem cases buy and apply all 27 Wiki identities across three hero slots, verify selected-hero UI state, Save-v5 persistence and duplicate receipts.
- Item builder reproducibility, mode builder check, data validator, JavaScript syntax checks and `git diff --check` passed.
- Chromium was not rerun for these batches: this workspace has no Playwright Chromium executable and the Cloud Desktop control tool is unavailable. The previous inventory browser run was 27/27 before the named-loot and exchange changes.
- `qa/nl_item_consumables_ui_group08.test.cjs` still has three stale fixture assertions expecting archived `VNG_WIKI_MOBILE_CURRENT` records in the current-edition-only Wiki view; no test was weakened. The new exchange and gem UI paths have focused coverage.

## Remaining work

- G01–G09 parity, live UI/reload coverage, economy balance and owner/device acceptance remain open. G04 still has 585 typed or generic simulated fallback rows, plus unresolved acquisition and development-material routes. Gem drop reverse references do not match NPCs in the captured 249 campaign maps, so the current merchant prices/access remain simulated. See [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Six runtime heroes still lack exact-ID portrait and full-body art; do not substitute unrelated art. Preserve ART HOLD.
- Continue implementation on this branch. Do not merge or mark the product complete.
