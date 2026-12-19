# Mưu Định Tam Quốc — ONE GAME

An independent, offline-first strategy game inspired by Ngọa Long Mobile. This is one game, one native P2 combat/reward authority, one Save v5 schema and one production HTML. Classic WEB/Chinese reference records are version-scoped; original adaptations are SIMULATED or DERIVED. Not affiliated with VNG.

**Active delivery branch:** `feature/ngoalong-v1-complete` (Draft PR #1; no main merge). **Status:** technical Beta passed at `dd77a645`, but player-experience recovery and the consolidated production build are pending. V1.0 is not complete.

## Play / current delivery

The single live delivery pointer is [production-state.json](tools/luna/final/production-state.json). Its last verified technical Beta is [the exact-SHA CI #677 artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/47669057594/artifacts/15996397713); this is a baseline for recovery, not the improved UX build. Do not play the checked-in `index.html` directly as the latest release: it is generator input. Do not substitute old Heoofgaia, WLY2, desktop review, Studio or historical workflow artifacts for the player release.

Download the one accepted artifact, extract its `index.html` and open it in current Chrome or Edge. No game server or CDN is required. Browser storage is origin-specific. To transfer progress, export the existing Save JSON from Nhật Ký and import it into the new game; keep a backup. The canonical key remains `muu_dinh_tam_quoc_v1`.

## Canonical build and release

Use Python 3.11 and Node.js. Production prepares **both** authorized hash-pinned WLY2 source packs using [the shared asset action](.github/actions/ngoalong-canonical-assets/action.yml), then runs:

```bash
python tools/luna/final/production.py build
```

The generator refuses missing production inputs when `NL_CANONICAL_RELEASE=1`. A local build without both packs is development-only. [Gameplay QA](.github/workflows/ngoalong-qa.yml) is the only player artifact publisher: after its native gameplay and presentation gates on the same HTML, it emits `muu-dinh-tam-quoc-player-<exact-sha>` with the HTML and SHA-256. Desktop/WLY2/Web Review jobs use the same build inputs for evidence, not separate releases. Do not publish a fallback edition or use an old PASS as acceptance of a new SHA.

## Active work and boundaries

- [Product authority](docs/PRODUCT_AUTHORITY.md): product/runtime/Save rules.
- [Current checkpoint](docs/CURRENT_CHECKPOINT.md): live blockers, exact evidence and consolidation decisions.
- [Next task](docs/luna-final/NEXT_TASK.md): current execution order only.
- [Mobile feature inventory](docs/NL_MOBILE_FEATURE_INVENTORY.md) and [master checklist](docs/V1_MASTER_CHECKLIST.md): coverage and outstanding acceptance; historical counts are not live status.
- [Original R11 chibi style lock](assets/ngoalong/chibi_style_r11/STYLE_LOCK.md): restored exact source files, not automatic runtime integration.

Legacy modules, migration paths, original art, raw reference data and historical regression remain protected as compatibility/source history. They must not appear as competing player editions. Historical checkpoint documents are available in [the prior Git tree](https://github.com/vuanhtuan161094-byte/ngoalong/tree/dd77a645f040ebeff3e88d055ad9fe3d6415133b).
