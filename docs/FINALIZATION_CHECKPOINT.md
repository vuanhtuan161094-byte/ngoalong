# Finalization checkpoint

Date: 2026-11-29. Branch: `feature/ngoalong-v1-complete`. Latest gameplay commit: `7991e56c9b035015a388ce622ef72d074728a407`. Release state: **NOT COMPLETE**; no merge performed.

## Completed batches

- G05: WLY2 city map stays contained; building anchors align (`c11a552`).
- G04: seven Mobile reward boxes and seven Avatar crates settle through the inventory receipt ledger and Save v5 (`4043e04`). Named loot maps complete descriptions to real wallets, item IDs and cosmetic unlocks (`36e2d48`).
- B04: P2 compact roster heading follows the Save-v5 selected nation; combat authority and unit rendering remain native P2 (`3ffaaf1`).
- G04: Ngọa Long Chương exposes its four Wiki-listed exchange categories. Bách Khu Lệnh and Long Văn Kim Thù expose clearly marked simulated resource pools. All three use the existing item UI, receipt ledger and Save-v5 wallets (`d0c11e7`, `9ae8046`).
- G04: all 27 Wiki gem identities map to nine ranks across Bạo, Né and Phản slots. Gems can be bought through the simulated merchant, then attached or upgraded on the selected hero; the UI blocks same/lower-rank purchases and clearly labels the simulated route (`96b51ac`).
- G04: Kinh Nghiệm Chinh Chiến and Quân Hưởng now raise commander level through the existing EXP wallet. The Wiki confirms the effect but not the quantity; grants use a stable simulated amount (`fef16e1`).
- G08: Chinh Chiến tuần tracks five simulated activities from successful battles, classic and project-city building upgrades, training, recruitment and patrols in Save v5. Players can claim the marked simulated weekly resource rewards or use Wiki item Kim Qua Mật Lệnh to finish one eligible task; both settlement paths share the inventory receipt ledger. Duplicate city-build receipts do not advance progress; weekly state saves immediately. Week reset follows the device's local Monday (`ccf7976`, `4700200`).
- G07: Content C has a sequential offline route for all 249 maps / 5,063 NPCs through `startNpc` and native P2 settlement. Source-backed unit data is retained; unknown combat adapters and reward amounts are SIMULATED. First-clear map settlement remains Save-v5 and once-only.
- G01: source skill parser now accepts catalog-name aliases, team-wide Thiết Bích at the captured 35% chance, source-described damage-to-one, and playable poison, counter and regeneration statuses. Missing formulas are labeled SIMULATED with source values and unresolved semantics retained. Focused native P2 smoke covers Thần Dụ morale, Kiêu Hùng team attack, Vô Song cross-team damage, Tử Sanh self-heal, Tập Kích current-lowest-HP targeting, Kịch Độc application/tick/replay, counter resolution, Hồi Phục tick and Thiết Bích damage cap (`7991e56`).
- Offline `index.html`: 84,107,577 bytes; SHA-256 `ada6800a3b8db7f187ddb8a694de44f2ef689ae5b4a3ea32ff518ca09f3affe8`.

## Verification

- Focused item, weekly, classic-world and city integration suites passed 65/65 Node tests. Gem tests buy and apply all 27 Wiki identities across three hero slots. EXP tests cover both Wiki items, simulated amounts, commander level/leftover EXP, UI action, Save-v5 persistence and duplicate receipts. Weekly tests cover progress, token skip, simulated reward claim, duplicate receipts, local-week rollover, UI routing, patrol counter wiring and successful/duplicate city construction. Campaign source contracts passed 33/33; Content C projection verified 249 maps / 5,063 NPCs.
- Item builder reproducibility, mode builder check, data validator, JavaScript syntax checks and `git diff --check` passed.
- Focused hero and Wiki gameplay adapters pass 45/45 Node tests. The expanded local Chromium P2 status smoke passes with Save v5 and replay snapshots; all four canonical build reproducibility checks, FINAL Kit CLI selftest and visual-tool selftest pass.
- Content C Chromium smoke passed through an ephemeral local HTTP server because this environment blocks Playwright navigation to `file://`. Checks included runtime coverage, P2 NPC start/settlement, last-map clear and once-only reward, Save-v5 persistence, and tower 420/500. This is a focused smoke, not owner/device acceptance.
- Canonical UI runtime capture passed 30/30 screenshots at 1280×720 and 390×844, with fixed-page overflow and mobile formation/Save-v5 reload checks. Four actual P2 engine events were recorded into a 52-frame 12-fps MP4 with no browser errors. Evidence and receipts are committed under [qa/finalization-evidence](../qa/finalization-evidence/); video SHA-256 is `32c81492e178d7ce5522847d7803a4836e8ac9cba9889c4007b9f2864d808e8e`.
- `qa/nl_item_consumables_ui_group08.test.cjs` still has three stale fixture assertions expecting archived `VNG_WIKI_MOBILE_CURRENT` records in the current-edition-only Wiki view; no test was weakened. The new exchange and gem UI paths have focused coverage.

## Remaining work

- G01–G09 parity, economy balance and owner/device acceptance remain open. Current runtime audit reports 6,855 source secondary effects without a complete adapter. G04 still has 585 simulated fallback rows (353 typed / 232 untyped), plus unresolved acquisition and development-material routes; gem merchant access remains simulated because captured reverse-drop references do not resolve to campaign NPCs. G07 NPC battle selection is playable across all map records, but unresolved source-effect/reward fields and simulated adapters still block source parity. See [NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md](NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md).
- Six runtime heroes still lack exact-ID portrait and full-body art; do not substitute unrelated art. Preserve ART HOLD.
- Continue implementation on this branch. Do not merge or mark the product complete.
