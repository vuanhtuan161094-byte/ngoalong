# G04 source item and cosmetic runtime evidence

Gameplay commit: `b238b3d94882a134a1dc4c389276d5f800be4882` on `feature/ngoalong-v1-complete`, based on pushed `9c19228`.

Canonical offline `index.html`: 84,250,715 bytes; SHA-256 `00730ece6aaa427bcba94021ec98507916dc7bc12e505e9ebaaa0bef41ec6f83`.

## Implemented routes

- Items 1133/1132/1134 keep using the existing Save-v5 item transaction. Item 1133 chooses one material; 1132 and 1134 grant one selected material type at Wiki-listed quantities 1 and 10. Pool association, equal odds, access level and prices are SIMULATED.
- Direct frame items 1074/1023/1099/1024/1073/1113/1187/1222/1138/1082/1198 unlock in the current Save-v5 cosmetic collection with duplicate-safe receipts. Repeatable item 1092 grants the Wiki-listed 300 Tranh Long Ngọc on every opening; the frame appears once. Mapping source frames to collection keys is SIMULATED.
- VIP8 box ID 585 grants all five Wiki-listed stacks: Lăng La ×60, Bạch Hổ Chiến Kỳ ×1, Chu Tước Chiến Kỳ ×1, Hạ Chức Lệnh-Cao ×1 and the named Thiên Âm item ×1. The Wiki alias `Rương Thiên Âm Thiền Cầm` maps to closest source ID 746 `Rương Thiên Âm Cầm`; this name mapping is SIMULATED. It no longer falls through the ambiguous `thiên cầm` beauty-wallet rule.
- Twenty-three Wiki troop-skin rows retain their source names and unlock a unique Save-v5 collection key: 19 named troop-skin chests plus four Liên Kết tokens (IDs 753–756). The token-name connection and collection are `SIMULATED_TROOP_SKIN_COLLECTION`; the game does not yet attach these unlocks to troop rendering or the selected hero.
- No Save version or combat engine changed. Runtime item audit: 585 fallback rows total, 403 typed and 182 untyped.

## Verification

- Canonical item builder and reproducibility checks passed for this HTML; Save remains v5.
- Focused Node suites for artifact forging, frames, VIP8 and troop skins: 9/9 passed.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium python qa/nl_item_integration.py`: 46/46 passed on this HTML. Live inventory purchases/opening, five VIP8 outputs, 23 skin unlock mappings, duplicate handling, Save-v5 persistence, zero page errors and no 390px document overflow were checked. This focused gate is not full product regression.
- Exact-SHA full regression/release for this gameplay commit is [run 46380394541](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46380394541), currently in progress. Preceding full regression/release runs for `03c0c8c` and `9c19228` are documented in the finalization checkpoint.

## Runtime screenshots

Captured from the current canonical HTML using Chromium. Portrait captures show complete item cards; 844×390 captures show the corresponding landscape viewport.

| File | Contents | SHA-256 |
| --- | --- | --- |
| `vip8-box-card-390x850.png` | VIP8 box and Wiki-listed contents | `5e7e2b5637c3aeeec3eea62e321e27d0d803898c710b8a764975eff7de7c65d7` |
| `troop-skin-unlocked-390x850.png` | Unlocked troop skin and simulated collection label | `cfa99249bcfc55aa8802ce9c9adbb3bf2f21988eacb6d025ac4af84685dbba3d` |
| `vip8-box-card-844x390.png` | VIP8 card in landscape view | `ca4c98858c3b253615317dcca4649529d120d982c384ab67be1b590b3956c4f7` |
| `troop-skin-unlocked-844x390.png` | Troop-skin card in landscape view | `ac4d35f8b3d70e6077e2088bdddc58956d81a8ae7476aa48ffedc6dcc0a40b92` |

Earlier artifact-forging and cosmetic-frame captures remain in this folder and document the preceding routes. Product G01–G09 remains **NOT COMPLETE**.

## P2 runtime video

[`p2-combat-1280x720.mp4`](p2-combat-1280x720.mp4) is a 52-frame Chromium viewport capture from the current canonical HTML. It records four actual native P2 events: Quan Vũ skill hit, then three normal attacks. A controlled visual clock samples each real engine event; it is not a live-speed screen recording. Browser errors: zero. Video SHA-256: `d93e319f8dc8dbc4e7bb22eea8d1d53174bac0c5f22ed55e7d3ea61a25761ed0`. The accompanying [event and build report](p2-video-report.json) binds it to HTML SHA-256 `00730ece6aaa427bcba94021ec98507916dc7bc12e505e9ebaaa0bef41ec6f83`.
