# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `47002000c4b6676ff89257f61e4d12bec93c27a5`. Release state: **NOT COMPLETE**; no merge performed.

## Completed batches

- G05: WLY2 city map stays contained; building anchors align (`c11a552`).
- G04: seven Mobile reward boxes and seven Avatar crates settle through the inventory receipt ledger and Save v5 (`4043e04`). Named loot maps complete descriptions to real wallets, item IDs and cosmetic unlocks (`36e2d48`).
- B04: P2 compact roster heading follows the Save-v5 selected nation; combat authority and unit rendering remain native P2 (`3ffaaf1`).
- G04: Ngọa Long Chương exposes its four Wiki-listed exchange categories. Bách Khu Lệnh and Long Văn Kim Thù expose clearly marked simulated resource pools. All three use the existing item UI, receipt ledger and Save-v5 wallets (`d0c11e7`, `9ae8046`).
- G04: all 27 Wiki gem identities map to nine ranks across Bạo, Né and Phản slots. Gems can be bought through the simulated merchant, then attached or upgraded on the selected hero; the UI blocks same/lower-rank purchases and clearly labels the simulated route (`96b51ac`).
- G04: Kinh Nghiệm Chinh Chiến and Quân Hưởng now raise commander level through the existing EXP wallet. The Wiki confirms the effect but not the quantity; grants use a stable simulated amount (`fef16e1`).
- G08: Chinh Chiến tuần tracks five simulated activities from successful battles, classic and project-city building upgrades, training, recruitment and patrols in Save v5. Players can claim the marked simulated weekly resource rewards or use Wiki item Kim Qua Mật Lệnh to finish one eligible task; both settlement paths share the inventory receipt ledger. Duplicate city-build receipts do not advance progress; weekly state saves immediately. Week reset follows the device's local Monday (`ccf7976`, `4700200`).
- G07: Content C has a sequential offline route for all 249 maps / 5,063 NPCs through `startNpc` and native P2 settlement. Source-backed unit data is retained; unknown combat adapters and reward amounts are SIMULATED. First-clear map settlement remains Save-v5 and once-only.
- Offline `index.html`: 84,090,824 bytes; SHA-256 `395ccb6c28014da1489fc090093c59dc9ccbbc582f579876e8bebaaf1ef84b4d`.

## Verification

- Focused item, weekly, classic-world and city integration suites passed 65/65 Node tests. Gem tests buy and apply all 27 Wiki identities across three hero slots. EXP tests cover both Wiki items, simulated amounts, commander level/leftover EXP, UI action, Save-v5 persistence and duplicate receipts. Weekly tests cover progress, token skip, simulated reward claim, duplicate receipts, local-week rollover, UI routing, patrol counter wiring and successful/duplicate city construction. Campaign source contracts passed 33/33; Content C projection verified 249 maps / 5,063 NPCs.
- Item builder reproducibility, mode builder check, data validator, JavaScript syntax checks and `git diff --check` passed.
- Content C Chromium smoke passed through an ephemeral local HTTP server because this environment blocks Playwright navigation to `file://`. Checks included runtime coverage, P2 NPC start/settlement, last-map clear and once-only reward, weekly-untouched Save v5, plus Save-v5 persistence and tower 420/500. This is a focused smoke, not owner/device acceptance.
- `qa/nl_item_consumables_ui_group08.test.cjs` still has three stale fixture assertions expecting archived `VNG_WIKI_MOBILE_CURRENT` records in the current-edition-only Wiki view; no test was weakened. The new exchange and gem UI paths have focused coverage.

## Remaining work

- G01–G09 parity, economy balance and owner/device acceptance remain open. G01 still has 10,196 NPC secondary effects without a complete adapter. G04 still has 585 simulated fallback rows (353 typed / 232 untyped), plus unresolved acquisition and development-material routes; gem merchant access remains simulated because captured reverse-drop references do not resolve to campaign NPCs. G07 NPC battle selection is playable across all map records, but unresolved source-effect/reward fields and simulated adapters still block source parity. See [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Six runtime heroes still lack exact-ID portrait and full-body art; do not substitute unrelated art. Preserve ART HOLD.
- Continue implementation on this branch. Do not merge or mark the product complete.
