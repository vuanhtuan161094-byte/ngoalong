# E04 — Sơn Hà Đan Thanh (山河丹青) global art direction lock

> Historical decision, superseded in scope by the owner-approved R2 entry in `docs/PRODUCT_AUTHORITY.md`: ink-wash is restricted to city architecture and immediate city scenery. Do not apply the global conversion described below to other screens, heroes, troops, world map, items or VFX.
Owner decision 2026-12-04 11:59 ICT: selected the colored ink-wash four-building reference and requested the style across the entire game.
Baseline HEAD: 8e3522697c8d21feb9260fe66bb8ec29cb196905.
Scope: E04 visual direction amendment only. ONE GAME, Save v5, Web only, no E05, no gameplay modification, no merge, no Codex Cloud.

## Reference authority
Owner-selected attachment image(4).webp, RGB 1254x1254, SHA-256 4c4d3938f4bb36336b0f9578551c1933517882c9fd35ed8c551f52f195f36e2b. Source image remains in conversation, not uploaded to GitHub by this commit. Four cells: walls, lumberyard, nl_city_workshop, nl_city_depot. Colored ink wash, mineral pigments, soft rice-paper atmosphere, restrained cinnabar and grey tiled roofs, natural wood and stone, painterly outlines, realistic functional differentiation. Reject previous glossy miniature/diorama Royal Crimson and CG architecture candidates as style masters. Do not mistake the style reference for runtime-ready alpha assets.

## Global style
Proposed palette (not a measured extraction): paper #F2E6D4, sand #D4C0A6, ink #555650, stone #918574, timber #987453, cinnabar #A26A54, bamboo #838B70, antique gold #BD9A5E.
Use colored guofeng ink wash and gongbi-influenced detailed linework, natural materials, restrained chroma, soft light and perspective consistency. Avoid glossy toy-like 3D, excessive gold, neon, heavy ornamental frames, artificial photographic shine, identical cherry trees, baked UI labels. Maintain silhouette readability at actual render size. Source paper is a style reference; standalone runtime sprites need clean alpha and no baked paper rectangle.

## Scope across the existing game
Architecture: exact reference style; connected city terrain, consistent camera and footprints. World/campaign/battle backgrounds: ink-wash landscapes with clear navigation and battle readability. Equipment and items: colored ink-wash artifacts, separable icon/frame/VFX layers, exact ID. Military seals: engraved jade/bronze; inheritance distinct from military seals. Destiny: restrained celestial ink motifs. Formation: historical ink diagrams generated from actual native slots, no altered rules. Troop sprites: preserve existing animations and event sync, harmonize silhouette, palette and textures where necessary.
Heroes: preserve all 374 identity IDs, existing female character identities, distinct faces, poses, weapons and source masters; harmonize art direction progressively, no automatic blanket re-render or replacing existing approved portraits. Validate comparison sample first. R4 Native VFX: retain native behavior, timing, cut-in composition and lettering; test ink traces, brush typography and restrained color as visual-only variants before replacing approved art.
UI: retain all 43 E04 semantic layouts, navigation, typography readability, native controls and single-file build; adapt materials/color accents to ink-paper/silk/wood/cinnabar as needed. Royal Crimson visual materials no longer mandatory where they conflict with owner-selected style; preserve functional component architecture and approved assets until a replacement passes visual review. No global runtime rewrite. This document is the new owner decision handoff for Luna, not proof of Luna acknowledgement.

## Production sequence
1. B01-A01: use selected four-building reference to lock style and produce clean-alpha candidates, crop individually; registry original candidate mapping remains valid but previous CG/royal prompt superseded. Check edge/alpha/scale against runtime 1280x720.
2. Architecture and connected city map; verify existing 38 source IDs, aliases and already usable assets, never invent IDs.
3. World/campaign/battle backgrounds and troop visual harmony.
4. Equipment, inheritance, seals, destiny, formations (B02-B04).
5. Sample hero/VFX/UI visual integration, then expand only where required by the new style. Screen-by-screen E04 visual closure, one four-panel actual runtime capture per batch, with exact HEAD and raw screenshots. No concept image as runtime evidence.

Current status STYLE_SELECTED / PRODUCTION_NOT_COMPLETE. This commit documents the new global art direction only; reference binary not uploaded, no cropped assets, no runtime code change or new runtime screenshot. Luna owns integration; art lane produces standalone candidates. Preserve all original sources. Existing architecture registry status is audit-only, not visual pass.
