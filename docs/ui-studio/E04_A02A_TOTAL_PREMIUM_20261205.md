# E04 A02A — Total Premium Upgrade C (2026-12-05)
Native desktop 1280×720 Barracks only. Owner approved layout and asked stronger VFX/source-ranked attributes.
## UI
- Seven compact troop cards per page, filter by type or search, owner hero selection preserved.
- Center nine-soldier animated squad uses production WLY2 atlas in tools/nl_art_d2.js. Mini cards same source; legacy raster fallback. No R06 rejected art.
- Royal Crimson scene, family-specific aura, rune and restrained particles; reduced-motion honored.
- Six real sourced troop coefficients with percentile-based display ranks S/SS/SSS compared only among selectable troops of the SAME tier. Equal-value midranks, <5 peers no badges. No gameplay modifiers or stat edits.
- Clicking roster cards changes display preview only. Modal uses untouched native mobileTroopChoice / mobileTroopChoose transaction. Native mobileTraitPanel controls, native enlist and garrison actions are reused.
## Recruitment logic
Enlist costs 600 silver + 450 grain, gains up to 300 reserve troops within 500 + 400*barracks + reserve tech capacity; giveTroops shifts up to 160 reserve to hero cap. Troops are NOT recruited by type: selectable troop ID attaches to an eligible hero. Mobile switch costs and levels are existing simulated game design, sourced coefficients exact.
## Verification
Code syntax checked before commit. Exact HEAD runtime 1280x720 capture and native interactions are still required. This is not owner visual acceptance; 12-screen work queue stays at A02.
