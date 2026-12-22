# R8 UI visual defect closure — six existing screens
Owner selected C on 2026-12-16. Baseline 0884e02c6b4c3e6b0f59116ae57c0558e678edd5, CI806 passed; evidence artifact 16964523474. Visual audit identified A02 2x2 parade/small card, C03 soldiers over hero splash, C04 small 2x2 elite parade, D05 undersized relic, D06 blurry enlarged source icon, D07 identical category icons. No changes outside six presentation systems. 
- A02: nine figures, larger parade canvas, wider squad share and miniature card area; exact and representative bindings unchanged.
- C03: troop-only existing battle landscape (no portrait fallback), nine spread-out figures, remove excessive CSS transform.
- C04: nine exact-ID elite figures, widen squad viewport at expense of portrait/control width; retain native controls and geometry checks.
- D05: larger existing weapon framing without changing source ID.
- D06: restrained framed original icon, no invented replacement or claim of recovered resolution.
- D07: enlarge existing category art, center odd last card, add ordinal/category distinction; category icons remain category representatives, not individual illustrations.
Existing QA now requires nine A02/C03/C04 figures and validates source, framing, size, and ordinal labels. No new asset, no gameplay, economy, Save, P2, battle layout, or CI config changes. Before/after exact runtime inspection still required.