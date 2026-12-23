# Commercial M6 · technical acceptance pending

Branch commercial/total-overhaul-v1. Owner approved exact chapter XP deficit correction on 2026-12-23. No public deployment or main merge. Save v5, 225 troop masters, P2 single settlement, all currency/fee/roll locks preserved.

CI 51221659371 (f922012): 325/326 native content checks, no page errors, sole i05 static gate failure. CI 51226746978 (db5689a): focused PASS, campaign visibility and C03 36px stat rows verified. Actual stage 28 native 5v5, 10.005s, 53.30 RAF FPS / p95 33.3 ms / 7 long tasks, 10/10 alive, 9 events on AMD EPYC 9V74 hosted runner. 60 FPS not proven. Evidence artifact 17618639625.

8ae1d28: chapter bridge grants only exact XP deficit after all currently unlocked source maps have canonical clears and native map receipts; no repeat award; one-time old-save migration. Direct extracted function checks confirmed +1009 EXP at L14/86 -> L20/0, no grant on partial/missing receipt/above gate/cap/second call. 5b0d0d0: migration and actual five-NPC earned journey assertions. 7250527: remove per-coordinate registry/array allocations, no raster degradation. All need exact-HEAD runtime verification.

Run one final existing full-ci + d-final batch. Verify all gates, canonical receipt, 249 maps/5063 NPC graph, actual earned chapter transition, migration, 5v5 performance, all 43 visual contracts, 221 missing original archive provenance/rights. Internal candidate artifact only if all CI gates pass; never label technical CI as rights clearance. No public publish. Owner review/rights signoff and stable 60 target still unresolved until evidence. If gate fails, keep HOLD and report exact cause.
