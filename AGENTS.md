# Repository guidance — Mưu Định Tam Quốc

## Active-session routing — 2026-12-17 (owner context optimization)

**Read this section and `docs/luna-final/NEXT_TASK.md` first.** This is the only mutable active-task handoff. It supersedes earlier active-task labels and blanket onboarding/read-all instructions below, not product, safety, source, build, Save or release invariants.

- Start with live feature-branch HEAD + NEXT_TASK. A historical handoff SHA is not necessarily the current HEAD. Check exact SHA of relevant CI, only the active screen/source and its evidence. Do not load full PR diffs, whole generated index.html, all assets, all historical checkpoints or entire logs/artifact ZIPs into model context. Use metadata, targeted line slices, failed-step excerpts, one relevant screenshot per evidence state. Process binary files outside text context.
- Read PRODUCT_AUTHORITY, production-state (release pointer), old checkpoints, design/source matrices and historical skill sections on demand only when the active change requires them; no blanket reread. Never treat a historical release pointer as the current task. Preserve full underlying records and never weaken QA.
- Budget guideline: <= 2,500 UTF-8 bytes for NEXT_TASK; overwrite it, do not append history. Initial retrieval <= 12 KB textual excerpts, then expand only for concrete need. One active screen/task, one relevant source patch, one scoped evidence set per iteration. Keep known locks unless concrete regression or explicit owner decision.
- At each durable handoff (including blocked CI), replace NEXT_TASK with task, last verified runtime SHA/run, pending evidence, next concrete action, locks and unresolved blocker. Record large evidence in its existing source/CI location by link only. No duplicated reports or fresh management system. Documentation-only handoff must not request full CI. Check live HEAD before writes; no force-push or merge.
- Current scope is B03 commercial visual reconstruction, not a new game, studio or progression pass. A green CI is not owner art approval. Do not proceed to B04 until B03 is accepted.


## Active project and scope
- **2026-12-06 owner mandate:** ONE GAME consolidation and player-experience recovery supersedes older E04-only and historical active tasks. Read `docs/PRODUCT_AUTHORITY.md`, `docs/CURRENT_CHECKPOINT.md` and `tools/luna/final/production-state.json` before any work. Only the combined gameplay + presentation candidate from `ngoalong-qa.yml` is a player delivery. Other artifacts/branches are evidence or sources. Preserve unique original assets, Save v5 and history; do not restore a separate legacy player mode.

- This repository is `vuanhtuan161094-byte/ngoalong`. [`docs/PRODUCT_AUTHORITY.md`](docs/PRODUCT_AUTHORITY.md) is the single current product authority; it supersedes older WEB-first or other-branch instructions.
- The primary product benchmark is Ngọa Long Mobile VNG. Current Mobile/H5 play and official Wiki are primary references for UX and system discovery; classic WEB and Chinese builds are supplemental, version-scoped references. Keep Mưu Định Tam Quốc an original offline-first game; do not redirect it to Chiến Loạn, an idle game, or a live multiplayer product.
- Use the task's requested branch and baseline. For the current V1 continuation, work on `feature/ngoalong-v1-complete` from `main` baseline `58a11806dd5eb0267244407b7808fe7848406808`. The current delivery is Draft PR #1; commits and pushes to this branch are authorized, merge is not.
- Work only in this repository. Do not modify Heoofgaia, Đắc Kỷ Mobile, Heroes of Gaia, Tông Môn Bá Đạo, or another checkout. Never merge to `main`, force-push, delete source data, or rewrite shared history. The owner explicitly authorized task-branch commits, pushes and a draft PR for this task.
- Keep old Chiến Loạn state and its tests where needed for Save compatibility and regression; they are not active product direction.

## Authority, sources and attribution

- Read [PRODUCT_AUTHORITY.md](docs/PRODUCT_AUTHORITY.md), [README.md](README.md), [Mobile feature inventory](docs/NL_MOBILE_FEATURE_INVENTORY.md), current checkpoint, the relevant source matrix, module handoff and code before changing a system. `NGOA_LONG_REBUILD_SPEC_V1.md` is retained history, not an active directive.
- Mobile is the product and UX reference. Classic WEB and Chinese sources are supplementary. Do not merge version-specific rules or claim parity unless evidence identifies the same version and mechanic.
- Keep `VERIFIED`, `DERIVED`, `SIMULATED` and `UNKNOWN` distinct. Cite data provenance; preserve null/UNKNOWN when a source does not establish a value. Project-authored formulas and balance values are `SIMULATED` or `DERIVED`, never official VNG values.
- Use original code, art, sound and interface design. Do not copy proprietary game assets, text or internal formulas. Record source, license, prompt, dimensions and hash for generated or external art. Distinguish a portrait or static callout from a complete animation set.

## Build and source of truth

- The deliverable is one reproducible offline `index.html`, assembled from structured data and repository generators. Make source changes in data/tools/assets/tests that produce it; do not hand-edit generated HTML when a generator owns that section.
- Validate and build in canonical order:

  ```bash
  python tools/validate_ngoalong_data.py
  python tools/nl_hero_runtime_assets.py --check
  python tools/build_ngoa_long_mode.py
  python tools/build_ngoa_long_r03.py
  python tools/build_ngoa_long_r04.py
  python tools/build_ngoa_long_items_v1.py
  python tools/build_ngoa_long_items_v1.py --check
  python tools/build_ngoa_long_mode.py --check
  python tools/build_ngoa_long_r03.py --check
  python tools/build_ngoa_long_r04.py --check
  ```

- Preserve repository source packs and historical QA evidence. Do not weaken assertions or remove a regression gate to make CI green.
- Read and preserve generated Save data through existing migration code. Keep storage key `muu_dinh_tam_quoc_v1`, Save schema v5, legacy migrations, receipt idempotence and replay immutability unless an explicitly designed migration is required. Cross-origin browser storage is isolated; use validated JSON export/import for Save transfer.

## Product and runtime invariants

- Combat has one authoritative resolution and reward path. It supports a 3×3 field and at most five generals per side. UI, animation, replay and preview must not invent actions, damage, receipts or rewards.
- Wiki records do not become playable merely because they exist in a catalog. Keep reference content separate from the small native runtime slice until mechanics and provenance are validated.
- A successful test run certifies only its stated scope. A simulation is not a human playtest; Chromium is not Windows/Android device acceptance; automated art checks are not owner art approval.
- Do not label V1.0 complete until every Definition of Done gate in [V1_MASTER_CHECKLIST.md](docs/V1_MASTER_CHECKLIST.md) is satisfied and evidence is linked in [V1_RELEASE_HANDOFF.md](docs/V1_RELEASE_HANDOFF.md).

## QA and release workflow

- Keep the focused job and all historic regression gates in `.github/workflows/ngoalong-qa.yml`. Code/data/art/QA changes should run the focused quick suite. Add `[full-ci]` to an authorized task-branch commit when a full integration milestone is ready; verify Actions against that exact SHA.
- The canonical item builder embeds the production fixed-window UI V2, so the primary offline `index.html` fits a single viewport and pages through semantic screens. `.github/workflows/nl-web-review-pages.yml` adds review art and captures 30 desktop/mobile UI screens (15 screens at each viewport). A feature-branch run builds evidence only. Its deployment job is restricted to the default branch; do not enable Pages or publish a site from this task branch.
- Before handoff, report exact commit SHA, focused and full workflow outcomes, playable artifact link/hash when available, screenshots, failures corrected and remaining gates. Never infer release readiness from a green subset.
- User-authorized work permits commits, push to the requested feature branch and a **draft** pull request. Do not merge it. If current exact-SHA checks are still running, say so in the handoff and update the record after completion.

## Historical asset and compatibility gates

- Keep P4.1/P5/P6 and CL/P2 regression coverage intact. Their old gameplay systems are compatibility history, not a reason to redirect the active Ngọa Long product.
- P4.1 art remains event-driven visual feedback; frames cannot create combat actions, hits or rewards. Do not describe a two-pose callout as a complete animation set.
- P5's regional WebP is one scenic background, not a layered playable map. Preserve its original source, derivative, provenance and exact-byte rebuild check.
- P6 and older CL economy/combat values remain project-simulated legacy state in Save v5. Preserve them for migrations and historical regression; don't call them real online players or classic Ngọa Long rules.

## Cloud workspace

- The managed cloud environment is authorized for this task. Use the existing `/workspace/ngoalong` checkout. Verify which Python/Playwright/Chromium tools are installed in the selected environment; it may provide system Chromium rather than a Playwright-downloaded browser. The game itself needs no credentials, backend, or CDN. Do not create another checkout or change environment secrets/network permissions unless the task requires it.
- Repository onboarding config is a reviewable draft; saving it does not publish the environment. Never put credentials in scripts or configuration.

## Shared game production toolchain — owner update 2026-11-30
Read [.agents/skills/game-production-toolchain/SKILL.md](.agents/skills/game-production-toolchain/SKILL.md) and [tool commands](tools/game-production/README.md) before relevant art, UI, map, sprite, VFX or Web tasks. Use actual tools and integrate results into the existing game. Install only relevant profiles. Keep existing engine, scope, branch, save and release authority. No full CI per ordinary commit. Tool smoke is not game QA. This kit does not authorize engine migration or additional agents.

## Production control (Web-first, 2026-11-30)
Before editing: `python tools/luna/final/production.py state` and `plan --base HEAD^`. After editing, use explicit base/head and run the matching focused checks; inspect every known regression in the error ledger. Build with `production.py build`; no full CI on individual effects, evidence-only or tooling-only commits. Full regression remains at integration milestones; Web Review is manual or PR ready/open milestone, not every synchronization. Only Web 1280×720 is product priority; retain historical tests for compatibility without new mobile work. Use actual `qa/nl_hero_production_browser.py` evidence for hero work. No aesthetic PASS from screenshot count. No skipped job may be called PASS. See `tools/luna/final/PRODUCTION.md`. Do not bypass old assertions or invent acceptance.

## ONE GAME consolidation — 2026-12-01
The active task is `docs/ONE_GAME_CONSOLIDATION.md` and `docs/luna-final/NEXT_TASK.md`. Do not append more independent legacy panels. One primary player-facing route and one mutation owner per function; preserve unique activities, source records, historical tests and Save compatibility. Only the canonical artifact in production-state is the current player candidate; WLY2/review/old artifacts are evidence. ART HOLD and Web only override earlier art-resume/mobile-work instructions. Runtime consolidation is not complete until the actual end-to-end journey and legacy Save migration pass.

## 2026-12-02 — Owner decision: E UI Studio
Desktop Web 1280×720 only. Mobile VNG remains a reference, not target platform. No mobile layout or visual acceptance work. Binding workflow: docs/E_GAME_UI_STUDIO.md. Mockup approval before implementation. Original UI/environment concepts permitted; approved character art remains unchanged unless explicitly authorized. ONE GAME, Save v5, no merge, no version bump, no Codex Cloud. Preserve gameplay.
