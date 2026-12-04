# Hybrid Native Visual Studio — R2 city-only scope

Binding art direction: docs/PRODUCT_AUTHORITY.md, owner decision 2026-12-04 R2. Ink-wash only for the city, its architecture and immediate scenery. All other UI, 374 heroine identities, existing troop sprites, world and battlefield artwork, item art and R4 Native VFX retain their native appearance. No gameplay, Save, E05 or merge changes.

Studio: tools/ui-studio/hybrid-native/index.html. The reference proxy is a low-resolution style reference, not a production sprite or city painting. Existing trial compositions are Studio evidence, not canonical runtime captures. The exact-head R2 Studio workflow 47283154251 passed at 2dd0700f78c36e5713304952c6e678bf9cdbe0a3; its artifact hybrid-native-studio-r2 is separate from runtime acceptance. CI alone does not constitute owner visual approval.

City production: follow the existing 38-ID architecture registry. Prepare individually separated transparent PNG masters and use tools/prepare_e04_city_assets.py for candidate WebP derivatives and checksum manifest. Preserve the original masters. Do not introduce new gameplay IDs or activate assets in the canonical build before review and Luna integration. No claim of newly rendered architecture in this handoff.
