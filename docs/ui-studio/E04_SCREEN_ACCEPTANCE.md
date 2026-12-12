# E04 individual runtime screen acceptance

Baseline: 541954b058c8feda40efafde60ed2f87aafc1e51 (runtime screenshot and battle video artifact 15668013804); follow-up head bd8d3521163312713fbdd9c2c80d7c52a2677a06. This is not a visual PASS.

- 01 City: full building names, actual clickable painted-map anchors, compact status overlay; still needs purpose-built architecture art rather than resource icons.
- 02 Tavern / 03 Hero / 27 Hero detail: canonical per-ID heroine images only; check face and full-body visual agreement. Never use a different hero or legacy atlas to fill a gap.
- 04–08 development, 10–13 relics/equipment, 25–26 formation/rewards: check native actions, meaningful art, clear readable hierarchy, independent presentation.
- 09 Equipment / 28 Inventory: item icon per exact ID where available; missing art clearly labelled.
- 16 Deployment: actual 3×3 slots, maximum five, native placement controls; full portraits in roster, scene terrain visible. No stat/rule changes.
- 17–24 / 14–15: preserve all native routes and controls; individually inspect and redesign only after screenshots, not global restyling.
- 29 Building details: verify native upgrade control, costs, requirements.
- 30 Combat: verify troop visibility, battle log readability, controls and replay. Previous video exists; fresh video still required for each candidate.
- Missing art IDs: mobile-vng-hero-3488, 3531, 3972, 3973, 3974, 3975. No exact assets located in current tree. Do not claim 374/374 until original masters and runtime derivatives are present, bound, and visually inspected.

Acceptance is screenshot-specific at 1280×720, on the exact commit. No new game, Save v5, no merge, no release version change. Keep E04 open.
