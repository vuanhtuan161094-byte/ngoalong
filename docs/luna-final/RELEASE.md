# Exact-SHA build/QA and actual current blockers
## Fresh verification — 2026-11-30


- Gameplay code batch `fd2282bf89af507a563a23b246ade5908243ad08` is pushed to `feature/ngoalong-v1-complete`; predecessor `ce98f3c` exact-SHA regression and One Link workflows passed. No merge or force push.
- Canonical offline `index.html`: 84,248,613 bytes; SHA-256 `a5959ab8d1da4cbe57e2d7c5d242a5af0269ce6a9ed4949d4c502dc68550e547`.
- Canonical data validator, hero asset check, mode/R03/R04/item builders and reproducibility checks passed. Focused forging and cosmetic-frame Node suites passed 6/6; `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium python qa/nl_item_integration.py` passed 42/42. Current-HTML browser coverage includes item purchases/openings, Save-v5 material/cosmetic updates, duplicate-safe frame unlocks and repeatable ID 1092 rewards, zero page errors and no 390px document overflow.
- Items 1133/1132/1134 use material IDs 763/764/765 and Wiki quantities 1/10; pool, odds, access gate and prices are SIMULATED. Eleven frame items use the existing cosmetic collection via a SIMULATED mapping. ID 1092's repeat 300 Tranh Long Ngọc reward is Wiki-listed; collection mapping is SIMULATED. Screenshots and hashes are indexed in `qa/finalization-evidence/2026-11-30-g04-forge/README.md`.
- Exact-SHA Actions for predecessor `ce98f3c` passed: regression [46368959768](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46368959768), One Link [46368988011](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46368988011). Actions for `fd2282b` await push. The existing 52-frame P2 clip binds to the earlier b6b HTML and not this build.
- Product remains **NOT COMPLETE**. G01–G09 parity, economy balance, six exact-ID art gaps, real-device acceptance and full historical game regression remain open. Direct `file://` browser acceptance is blocked by the managed browser policy; local runtime used the repository's localhost QA harness.

## Previous exact-SHA item evidence — ce98f3c

Code `ce98f3c` passed exact-SHA regression and One Link Actions. Its HTML was 84,245,247 bytes (SHA-256 `0178c8342d966a4e79592fc4c438ce2680bee3b220c304c62447ec6a6f77fd60`); focused forge Node tests passed 4/4 and browser integration passed 40/40. This evidence predates code `fd2282b`.

## Previous exact-SHA UI evidence — b6b632c

The 45-screen Chromium review at 1280×720, 390×844 and 844×390 passed without JS errors, document overflow, clipped navigation or clipped resource labels. Equipment slots and owned inventory each scroll to their last entry; portrait formation assignment/save/reload passed. The prior 52-frame P2 capture is bound to b6b632c's HTML SHA `3f8f838d39650ed520e261e92f7d580257b9d1d875577184a489849c0a494730`. Its screenshots and P2 clip are archived under `qa/finalization-evidence/2026-11-30-b6b632c/`.

## Previous exact-SHA result — 04b0322

The earlier gameplay commit passed quick Actions and One Link review; its full historical `game` job was skipped. See [run 46360025479](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360025479) and [One Link run 46360050644](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46360050644). Those artifacts are not the current b6b632c build.

Baseline 5e29b30b. Historical Web Review 46242543150 failed job 141282389738 at Focused static and module contracts: 31 passed, 7 failed in qa/nl_wiki_gameplay_adapters.test.cjs. All seven threw ReferenceError NL_MOBILE_EVENT_COLLECTIONS is not defined at nlTypedWikiFallback because that fixture extracted WIKI-TYPED-ITEMS without declaring bridge dependencies. The current fixture passes the real event collection and reward tables as explicit parameters; the latest exact-SHA run's static/module contract step passed, and the focused suite passes 30/30. Do not replace those dependencies with empty arrays or remove assertions. The current item UI fixture also now uses current W04 item-detail record 500 rather than archived aliases; its original three assertions pass 5/5. No production formula was changed for either fixture repair.
Full regression run 46242529519 success but game and focused gameplay jobs skipped because docs-only. Do not call full gameplay green. Independent 90d gate succeeded job141282389499. Web artifact 15303090318 named nl-one-game-dev-unverified (ZIP 110,173,847 bytes, not canonical HTML size); review screenshot artifact15303230391, earned90d artifact15302553199. No Pages deployment, feature branch cannot deploy by design. Report unverified artifact label.
## Build
Follow exact AGENTS order, source-first edits, do not hand-edit generator-owned HTML. Check offline index bytes+hash, generated placeholders resolved, reproducibility, JS syntax, no required external CDN/network, actual Chromium startup. File-origin storage behavior differs from HTTP; current environment uses ephemeral localhost for QA, explicitly distinguish direct file acceptance. No new build system or bundler. Avoid duplicate base64 payload only after dependency and offline verification; measure canonical HTML separately from review zip and network transfer. No arbitrary deletion of sources.
## QA cadence
Use current focused Node tests for changed domain, Playwright actual semantic screen and meaningful controls, failed quote/no debit, save reload/receipt, replay. Use browser context trace only on failure or important scenario; no huge trace repetition. Run required cumulative gate once on authorized milestone with [full-ci] as existing policy; verify exact SHA and actual job status. Capture 30 screens through current workflow when applicable, inspect not just count, real battle video via existing tooling if available. CI success != device or owner acceptance. Keep ART HOLD, no new images.
## Release
One reproducible offline index.html; actual artifact from feature branch, no enabling Pages or changing settings. Exact SHA, checks, runtime screenshots/video, known source/simulation/art/device gaps, no merge/force. Preserve user save key/schema v5 and migration. Do not publish unapproved external/private assets. Full V1 completion only after PRODUCT_AUTHORITY and V1 master checklist; no invented readiness.
