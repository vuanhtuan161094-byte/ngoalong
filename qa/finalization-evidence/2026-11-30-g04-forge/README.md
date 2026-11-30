# G04 forging and cosmetic-frame runtime evidence

Gameplay code commit: `fd2282bf89af507a563a23b246ade5908243ad08` on `feature/ngoalong-v1-complete`, atop pushed predecessor `ce98f3c`.

Canonical offline `index.html`: 84,248,613 bytes; SHA-256 `a5959ab8d1da4cbe57e2d7c5d242a5af0269ce6a9ed4949d4c502dc68550e547`.

## Implemented routes

- Items 1133/1132/1134 use the existing Save-v5 item transaction. Item 1133 chooses one material; 1132 and 1134 grant one selected material type at Wiki-listed quantities 1 and 10. Material IDs 763/764/765 exist in the project catalog. Pool association, equal odds, access level and prices are SIMULATED.
- Direct frame items 1074/1023/1099/1024/1073/1113/1187/1222/1138/1082/1198 unlock through the current Save-v5 cosmetic collection and duplicate-safe receipts. Source item identity/text is retained; mapping to a project collection key is SIMULATED.
- Repeatable item 1092 grants the Wiki-listed 300 Tranh Long Ngọc and its frame on first opening. Later openings grant the same 300 currency without duplicate frame entries. The frame mapping is SIMULATED.
- No Save version or combat engine changed.

## Verification

- Canonical data validator, hero manifest check, mode/R03/R04/item builder sequence and reproducibility checks passed.
- Focused Node suites `qa/nl_item_mobile_artifact_forge_group04.test.cjs` and `qa/nl_item_mobile_cosmetic_frames_group04.test.cjs`: 6/6 passed.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium python qa/nl_item_integration.py`: 42/42 passed on this HTML; purchase/use, choice/open, Save-v5 material/cosmetic state, duplicate frame protection and repeated currency rewards passed with zero page errors and no 390px document overflow.

## Runtime screenshots

Actual Chromium captures from the generated HTML at 844×390.

| File | Contents | SHA-256 |
| --- | --- | --- |
| `artifact-choice-screen-844x390.png` | material selection screen | `bc9784563a2a6a3fab5191b91788e48ca748e7d887d978dc34c97c41f8bdb20e` |
| `artifact-choice-card-844x390.png` | selection card and actions | `72e67013a1c58e72c8468d99c7c80ac2e6d737293816dc55e2f7876569d89c66` |
| `cosmetic-collection-screen-844x390.png` | unlocked cosmetic in collection | `0e03edfade69c30e029a1d8cfbd44d4cd549709e9742502eaf044cfd5608175c` |
| `cosmetic-frame-screen-844x390.png` | direct frame item detail | `56adb3f9d691f91d8e1504c60b53d8e27cb6f6c85cbda676bf4271ee3e40af16` |
| `repeatable-frame-card-844x390.png` | repeatable item and reward card | `ce273624d4554fb08cbe9863665965b6a5a251c4ae2339515a9ca9aac8541631` |
| `repeatable-frame-screen-844x390.png` | repeated item outcome and state | `c053e754e56aca933ba912006f88d08537acf128b9efaddec6048dfc10beaa47` |

The available P2 clip binds to earlier b6b HTML, not this build. Product G01–G09 remains **NOT COMPLETE**.
