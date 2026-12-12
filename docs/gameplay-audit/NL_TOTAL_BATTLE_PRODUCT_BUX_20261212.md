# TOTAL BATTLE PRODUCT — BUX01–BUX07 implementation candidate

Baseline b777a68ec4783e539db4af5cb5677dd2fe02049e; Draft PR1. ONE GAME / P2 / Save v5 / ECONOMY LOCK; no image generation, no new art assets, no main merge.

- BUX01: explicit native UI slot swap/move/replacement/removal; family and plan changes preserve the actual membership, and explicit layout applies only to the deployed set. Existing legacy QA API is retained for compatibility. No new Save fields or economy logic.
- BUX02: formation family and tactical plan selectors, explicit arrange/remove, real occupancy versus plan mask, selected hero and low troop warning. Existing Royal Crimson art, canonical compositor and native IDs retained.
- BUX03: read-only allied 3×3 preview in Mobile NPC scouting, with readiness from actual assigned soldiers; focused desktop assertion compares eligible native slot IDs against P2 launch.
- BUX04: native live HP/current maximum, morale and troop counts, no synthetic combat values.
- BUX05: enlarge the existing desktop PREMIUM48 and original source sprites, retain original models and event phases. Exact size oracle updated for the intentional change. Actual visual readability and overlap must be reviewed; complete VFX redesign not claimed.
- BUX06: settled outcome and remaining commander summary from native battle; keep rewards/replay ownership and prior exact reward/replay assertions. Casualty and damage-number redesign remain open.
- BUX07: existing desktop runtime capture records exact-build screenshots and video; existing combined player release authority stays unchanged. Add only focused assertions to existing desktop test. No local Chromium checkout in connector environment; exact hosted result and owner visual review pending.
