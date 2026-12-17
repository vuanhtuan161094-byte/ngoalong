---
name: game-ui-studio
description: Implement and critique commercial desktop game UI from approved mockups, original assets, native DOM and same-state runtime evidence; use for screens, layout, icons, tooltips and visual polish.
metadata:
  version: "2.0"
---
# Commercial Game UI V2
1. Read NEXT_TASK, screen contract and locked mockup only. Compare exact 1280x720 runtime, note fixture/hero differences; do not copy mockup stats, character identity or controls that do not exist. If mockup approved, skip new concepts.
2. Decompose reference into environment, frame/ornaments, character stage, header, primary info, native controls, icon material, navigation and motion. Establish visual hierarchy and bounding regions. Identify missing assets vs wrong CSS placement. Locate real reusable original art by ID/path; do not substitute a full mockup screenshot as UI.
3. Preserve design tokens and approved art. Use existing raster borders/corners or 9-slice if compatible, ornamental plaque, authentic icons, readable typography, restrained animation. Avoid dashboard card grids, repeated flat rectangles, generic SVG replacement, excessive text and invented labels. Use one dominant focal point and visual groups rather than many containers.
4. Map every native button/tooltip/state before moving nodes. Reparent live controls without cloning transactions; keep focus/keyboard/disabled/selected states, actual identity and labels. Use content-driven layout within desktop safe areas; primary actions visible without scrolling, secondary detail may scroll locally. Check long text and full equipment/skill state. Avoid global CSS overrides, cascading !important escalation and arbitrary pixel shrink. Edit owning scoped rule.
5. Compare before/after at equal viewport and equivalent state using actual browser screenshots; inspect clipping, overlap, hit targets, action reachability, asset resolution, contrast and hierarchy. Use selected DOM bounds or visual diff only to diagnose, not as a beauty score. Report specific missing artwork separately. No fake controls or changes to gameplay.
6. Use existing focused runtime route and canonical CI; do not rerun locked progression or expand QA. Acceptance requires actual exact-SHA screenshot, visible functioning controls, no demonstrated regression and owner art acceptance. If browser blocked, keep OPEN and link evidence.
References on demand: [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design), [CSS border-image](https://developer.mozilla.org/en-US/docs/Web/CSS/border-image), [Playwright CLI](https://github.com/microsoft/playwright-cli), [Pixelmatch](https://github.com/mapbox/pixelmatch). Existing tokens and screen contracts under tools/ui-studio and docs/ui-studio.
