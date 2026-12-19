# FINAL kit — entry
Baseline 5e29b30ba462dc78aa8235dd4d26bfeb9349b2df. Branch feature/ngoalong-v1-complete, Draft PR #1. Product authority Mobile VNG, not classic WEB/China or CL legacy. One offline HTML; Save v5. No runtime edits in this kit. Latest owner instruction wins; ART HOLD as latest checkpoint. Use .agents/skills/ngoalong-luna-final/SKILL.md.
## Commands (root, Node18+; Python/Pillow optional visual)
    node tools/luna/final/ngoalong.mjs selftest
    node tools/luna/final/ngoalong.mjs audit
    node tools/luna/final/ngoalong.mjs lookup 42 data/ngoalong/modules/troops/mobile_units_v1.json 12
    node tools/luna/final/ngoalong.mjs lookup wiki-map-1 data/ngoalong/modules/campaign/ 12
    node tools/luna/final/ngoalong.mjs symbols nlTypedWikiFallback
    node tools/luna/final/ngoalong.mjs knowledge "tinh nhue" 12
    node tools/luna/final/ngoalong.mjs assets wiki-mobile-hero-001
    node tools/luna/final/ngoalong.mjs build
    node tools/luna/final/ngoalong.mjs ci
    node tools/luna/final/ngoalong.mjs evidence /tmp/captures
    node tools/luna/final/ngoalong.mjs benchmark A.json B.json
    python tools/luna/final/ngoalong_visual.py selftest
    python tools/luna/final/ngoalong_visual.py compare before.png after.png --output /tmp/review.png
Exact ID lookup is lexical/structural first matches, bounded output and explicit domain/path; scans local JSON up to64MB, not automatic joining or source truth. Numeric IDs can collide across versions/domains. Audit checks selected reference tables, not native runtime. No execution of game code by tools. Node helper selftest and actual selected-table audit executed in JS isolate; full CLI and adapted visual script not run on checkout here. Run local smoke before use. Visual PNG differences and alpha bounds are diagnostics, not approval. See BASELINE_AUDIT.json for measured scope.
## Routing
ARCHITECTURE.md, COMBAT_AND_SOURCE.md, PROGRESSION.md, UI_ART.md, RELEASE.md, RESEARCH.md, JOURNEYS.csv, HANDOFF.md. Read only applicable files. Existing G01–G09 checklist remains binding. Benchmark same task/model/base/effort/env and acceptance, actual usage only; no claims yet.
