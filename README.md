# Ngọa Long — Mưu Định Tam Quốc
One offline-first strategy game. Native P2 combat and reward authority; Save v5; Economy and art masters locked. Independent project; not affiliated with VNG.

## Current work
| Branch | Role |
|---|---|
| [engine-v2/open-source-mastery](https://github.com/vuanhtuan161094-byte/ngoalong/tree/engine-v2/open-source-mastery) | Active Web/Android performance development |
| [commercial/total-overhaul-v1](https://github.com/vuanhtuan161094-byte/ngoalong/tree/commercial/total-overhaul-v1) | Preserved commercial baseline |
| feature/ngoalong-v1-complete | Historical V1 reference; retain |
| main | Unchanged; no merge |

## Play / evidence
- [V2 streaming Web candidate — CI 51697884012](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/51697884012/artifacts/17814540123), 5v5 runtime PASS at `49e70d14`. Extract and run `python serve.py` inside the web directory, then visit the local URL. Keep the accompanying assets. This is an internal tested candidate, not a commercial release.
- [Original offline ONE HTML — CI 51694254838](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/51694254838/artifacts/17812331568). Preserve as fallback.
- [V2 performance and cleanup ledger](docs/repository/V2_MAINTENANCE.md) · [Complete cleanup inventory and Drive restore](docs/repository/CLEANUP_20261225.md) · [Final source restore receipt](docs/repository/FINAL_CLEANUP_20261225.md) — measured results, retained evidence and archive rules.
- Android APK and Rust WASM runtime are not yet accepted. No iOS or Windows EXE work in current scope.

Save remains v5, key `muu_dinh_tam_quoc_v1`. Browser origins differ: export Save JSON from Nhật Ký and import on the new origin; retain a backup. The checked-in index.html is generator input, not a current player release.

## Repository map
| Path | Purpose |
|---|---|
| engine-v2/ | Isolated engine candidates, source pins, streaming and texture pipeline |
| tools/ | Canonical generators, production Harness |
| data/ | Authoritative gameplay data and historical source research |
| assets/ | Runtime assets and original masters |
| source_archive/ | Protected source history |
| qa/ | Existing regression and evidence harness |
| docs/ | Product authority, acceptance, references and archive ledger |
| .github/ | Build/release and targeted evidence workflows |

[Engine V2](engine-v2/README.md) · [Memory pipeline](engine-v2/memory/README.md) · [Pinned sources](engine-v2/research/SOURCE_REGISTRY.md) · [Toolchain](engine-v2/modern/SOURCE_TOOLCHAIN.md)

## Build and safeguards
Use Python 3.11, Node.js and the existing [production Harness](tools/luna/final/PRODUCTION.md). Canonical release requires both authorized hash-pinned WLY2 source packs via [canonical asset action](.github/actions/ngoalong-canonical-assets/action.yml).
```bash
python tools/luna/final/production.py build
```
Read [product authority](docs/PRODUCT_AUTHORITY.md) and [AGENTS.md](AGENTS.md). Production release remains gated by exact-SHA native QA and asset rights. Do not delete masters, rewrite history, change P2/Save/Economy or merge main. Historical README is preserved at [the pre-cleanup commit](https://github.com/vuanhtuan161094-byte/ngoalong/blob/49e70d14c7e64d3734e90fdb5da07f398924cb5a/README.md).
