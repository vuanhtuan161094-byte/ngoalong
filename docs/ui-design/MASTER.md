# Ngọa Long UI/UX design authority — working component standard

Owner decision 2026-12-13: address UI/UX as a production bottleneck, work on one screen at a time. Thành Trì (NUX05) is visually accepted and frozen at 8b5a368f (combined regression still pending at acceptance). On 2026-12-14 the owner explicitly approved FORMATION-01 C (Adaptive Imperial War Room) and FA01–FA09. The active screen is Bày Trận only; no other screen redesign is authorized.

## Research and adoption
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT): design-system Master + Overrides, clear task hierarchy, compact labels, progressive disclosure, native focus/disabled feedback and visual validation. Adapt principles only, do not run an unreviewed installer or use generic SaaS layouts.
- https://github.com/argyleink/open-props (MIT): semantic CSS custom properties and consistent spacing/type. Implement original project tokens locally, no imported stylesheet.
- https://github.com/RonenNess/RPGUI (zlib): game-specific control vocabulary and state feedback. No old-school sprite/skin import.
- https://github.com/Arcanum2D/arcanum-ui (MIT; fonts OFL): CSS-first native elements and re-themeable tokens. Small/new reference, not a mature dependency; no assets or library vendored.
- https://github.com/microsoft/playwright (Apache-2.0): existing real Chromium capture and hit testing; use only existing scoped workflows.
These are references for original code and style, not dependencies or a claim of executing their CLIs. No external asset or font copied, no CDN, no new npm dependencies. Current original game and all owner locks remain sole authority.

## Rules
One screen / one approved design; actual native runtime before and after, no wireframe as final evidence. Prioritize game artwork and primary task, not dashboard density. Semantic roles: surface/deep/panel, readable text/muted text, antique-gold focus/line, cinnabar primary, green readiness. Use spacing steps 4/8/12 px and legible 12–14px body at 1280x720; small supporting labels may use 11px. Use semantic HTML and existing native actions. Focus, hover, pressed and disabled states must be distinct. Do not conceal primary action or pagination behind an unintended scroll. Long descriptions can use a real disclosure. Preserve narrow compatibility. Never change transactions, timers, economy or Save through UX presentation. Do not redesign a new screen until the owner approves the actual current screen.
