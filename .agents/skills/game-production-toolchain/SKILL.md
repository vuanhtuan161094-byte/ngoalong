---
name: game-production-toolchain
description: Use existing game asset, atlas, image, animation, browser and build tools for scoped production and visual diagnosis; use for asset recovery, UI, VFX and runtime captures.
metadata:
  version: "2.0"
---
# Game production toolchain V2
- Read AGENTS/NEXT_TASK, then relevant commands in tools/game-production/README.md. Reuse Pillow/OpenCV/rectpack, FFmpeg, ImageMagick, Playwright and production.py; install only needed existing profile. No engine migration, new Studio, automatic Cloud or unreviewed third-party scripts.
- Inventory only relevant asset paths/IDs; preserve source hashes, alpha, dimensions, license/provenance. Process binary locally/runner, not as base64 text. Extract only selected ZIP members; verify commit-sha and index-sha receipts before labeling evidence. For 9-slice preserve corners and compatible edges, do not cut protected art arbitrarily.
- Visual work: approved reference -> source asset -> inspect -> integrate authoritative generator/CSS/JS -> canonical build -> real runtime screenshot/video -> targeted correction. Use same viewport, hero/state and asset readiness; note fixture vs player state. No ImageGen when owner art hold applies. No tool-smoke-as-product-PASS.
- Browser: reuse existing real Playwright controls, capture screenshot and only relevant DOM rects/console errors; don't export full DOM or entire logs. CLI approach is a pattern, not a mandatory new dependency. If local navigation blocked, use existing canonical CI, not security bypass. Do not pretend a generated HTML overlay is a tested build.
- Debug: reproduce specific fault, read scoped source and failing assertion, distinguish source bug vs stale test vs unrelated gate; patch only demonstrated cause. Preserve all gates and native state; no broad QA fan-out.
- Frame-by-frame sprites, no rig unless approved; preserve feet/pivots and timing. Tiled layers/spawn/collision only when relevant, Blender for environment renders when authorized. No fabricated missing frames.
- Report exact source SHA, real commands, asset IDs, actual evidence, pending checks. Keep handoff compact. References: [Playwright CLI](https://github.com/microsoft/playwright-cli), [Superpowers](https://github.com/obra/superpowers), [OpenAI harness engineering](https://openai.com/index/harness-engineering/).
