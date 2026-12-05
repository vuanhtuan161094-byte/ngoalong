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

## R3 — owner-approved 3×3 presentation candidate (2026-12-05)
- Base HEAD d4a9bf48a778ce9df4395ea4cd54e9113b4d4df5; code baseline d99348bb. Desktop #127 actual baseline capture was reviewed. Source atlas inspected: 48 identities, 96 cells, unchanged. R3 uses three separated ranks of three figures on each side, mirrored coordinates, smaller fitted cels and side footing. Existing idle/action frames, motion, exact identity and event-based effects are unchanged. New matte terrain layer lowers detail and contrast in the active land battle stage, with existing scenic top edge retained; naval and CLTQ keep R2 terrain.
- QA: exact 9 figures, three rows of three, mirrored slots and spacing across all 48 identities; runtime draws must equal nine per premium group. Preserve existing native event, unit, Save v5, phase and fallback checks. No changes to native gameplay, portraits, assets, mapping, C04–C07 or D01.
- CI #658: compact E04 gear shop renders 3 cards per page, legacy QA expected 30. Keep the real compact layout; require exact three unique IDs, total page count, enabled next-page control, disjoint next-page IDs and unchanged total. CI #167: primary warehouse switch and valid empty-state shortcuts share destinations; test the unique visible primary mode controls and confirm pressed state. No forced clicks, removed assertions or workflow changes.
- Source changes only; full canonical build and runtime verification must be performed by exact-HEAD existing CI. Local managed repo checkout and Chromium navigation were unavailable in this chat environment. No claim of new screenshot, CI pass, full release or owner aesthetic approval until verified.

## R3 exact HEAD runtime inspection and residual correction
- Exact d466d7a7be4156c1174c651d00a4bc4fd750003c: Focused #659 success (NL_ITEM_INTEGRATION 55/55), WLY2 #168 failure at warehouse detail image count after successful 810 gear / 1415 warehouse / 121 personal weapon audits. Both Wiki and shop mode controls now pass. Runtime artifact 15941142095 downloaded; four native 1280×720 combat images inspected at 70/290/520/790 ms. 432 premium draws / 48 groups (9 each), 36 attack draws, save/unit/event invariants true. No full historical release job passed.
- Observed 3×3 squads legible and matte ground no longer dominant, but name/HP labels close to the preceding squad (notably Luu Bi below Truong Phi). Adjust visual rank depth 30→28, feet origin +23→+8, shared label baseline -53; preserve nine figures, mirrored x and native slot pitch. Add exact geometry and minimum resting next-slot label clearance contract. This is presentation correction, not a new visual direction; original art still small and owner aesthetic review open.
- Warehouse detail code explicitly copies an image into aria-hidden enlarged art aside and reparents the original executable card. Previous assertion incorrectly expected one matching image globally. Test now requires exactly two, one per role, correct ID/source/src, decodable art, visible enlarged preview, exactly one original card, unchanged serialized Save on open/close, and restoration of the card. No gameplay or production UI mutation.
- Source-only candidate: existing workflows must rebuild and verify exact new HEAD. No R3 residual-fix runtime PASS claimed before evidence. No merge, no Codex Cloud.

- Geometry preflight correction: foot origin +8 gives 110−53−14−(28+8+4)=3 logical pixels of conservative resting clearance. Runtime capture remains required; this is not a pixel-level visual proof.

## Owner-approved side cards and selective troop art study
- Owner requests moving names such as Quan Vu, Luu Bi, Truong Phi out of battlefield to side cards. Desktop land combat reuses the existing native portrait roster as two edge columns (128px each), updates HP and morale from battle.p/e, retains V5/V6 exact identity/fallback, removes premium/source squad and classic extra canvas labels only while side cards are active. Keep legacy/narrow/naval behavior and native controls; no new state or resolver. QA adds full viewport 1280 screenshots and verifies exact IDs, HP/morale and edge placement. Original 48/96 unchanged; art study separate, no unapproved replacements.
- Existing exact-HEAD checks may be superseded by repository concurrency on new push; no manual cancellation. New screenshot and CI acceptance pending.
