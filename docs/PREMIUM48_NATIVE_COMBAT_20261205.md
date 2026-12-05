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
