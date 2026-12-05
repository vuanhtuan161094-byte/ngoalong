# PREMIUM48 native combat candidate — 2026-12-05

Parent: 9c81316e389f84c4153ec3b1ba19cc389250e395. Asset source: approved 48-model/96-PNG PREMIUM48 pack. All 96 source PNG SHA-256 digests preserved in manifest; compact single 3840×720 WebP runtime atlas (240×120 cells, 639494 bytes). Build validates hash, 96 unique frame indexes, 28 tier models and all 20 exact Mobile Elite appearance IDs/roles/names. Existing 28 WLY2 atlases remain fallback; no new Save keys, no gameplay/skill/formation/stat/event changes.

## Mapping and scope
- Native `nlMobileElite.id` wins over ordinary troop art (except naval or excluded tier-zero special units).
- Classic Web 95 IDs use their exact source tier and ability; Mobile 408 source IDs are mapped or explicitly excluded. Mobile raw tier 0 base / 1 / 2 / 3 correspond to visual I / II / III / IV; higher tiers reuse IV. Selected project specialization uses tier II as a display-only policy, not a new gameplay rank.
- Explicit support/drum ID mapping separates visual roles from their native combat roles.
- Unclassified special Mobile tier-zero NPCs, naval, CLTQ, and unavailable atlas retain legacy path; no new art for ships. Existing hero/barracks previews intentionally not replaced this batch.
- Actual event phase selects only idle/action; movement, recoil, flash, fall and fade by code. Faction colors preserved, team foot marks and HP bars identify side. Native VFX functions retained.
- Prior art limitations remain (Bach Ma bow, similar Dan Duong designs, concept extraction quality). No claim of all models having unique per-tier gameplay effects.

## Acceptance
Local: 114 adapter assertions, 96/96 nonempty WebP cells and hash. CI candidate: actual native P2 combat with all 48 exact model probes, two distinct frames, native VFX, desktop 1280/mobile 390, save v5 and immutable unit/event state. WLY2 smoke checks original source fallback draw separately plus active premium path. No full runtime PASS until CI completes. No main merge.


## R1 actual combat visual review — exact b4492b6a
- Desktop #116 PASS; E03 native 1280×720 and replay manifest verified (Save v5, no duplicate rewards).
- WLY2 #155 native source smoke, PREMIUM48 at 1280 and 390, VFX inventory and four-phase VFX PASS. Artifact 15929414924 has actual PNGs and report. On both viewports: 48 exact model probes, 328 premium draws, 16 attack-frame draws; save/unit/event invariants true.
- WLY2 final FAIL: equipment QA selector strict-mode violation (two Wiki-mode elements). CI #645 final FAIL: mobile shop pagination test. Both are outside this presentation-only change.
- Actual combat PNG shows dense three-rank infantry overlapping torsos/feet and faint side footing. R1 presentation-only candidate changes infantry/spear/archer to 6 sprites in two staggered ranks (28px separation), mounted and support families to 4 in two ranks (30px separation), and strengthens side marks. The native formation slots, unit HP/troop count, event phases, existing VFX, 96 sprites and Save remain unchanged. Layout QA added for all 48 appearances and both sides; post-fix exact-commit screenshot and CI required. Mobile canvas framing outside this troop-layout change.
