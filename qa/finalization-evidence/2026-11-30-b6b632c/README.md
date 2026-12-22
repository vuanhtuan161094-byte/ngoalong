# Runtime evidence — b6b632c

Captured from code commit `b6b632c59df28ae0ad0922a18ae1b89839fa893b` and canonical offline `index.html` (84,241,497 bytes, SHA-256 `3f8f838d39650ed520e261e92f7d580257b9d1d875577184a489849c0a494730`). The canonical HTML is the one-file game in the repository root.

## UI review

`qa/nl_review_screenshots.py` passed **45/45 screens** across 1280×720, 390×844 and 844×390 with no JavaScript errors, document overflow, clipped navigation or clipped resource labels. All 15 mobile landscape screenshots are included here. The focused UI interactions confirmed equipment slots and owned items can each scroll to their final row on landscape, and the full equipment workbench reaches its final item on portrait. The portrait Save v5 flow assigned a hero to formation, reloaded the page and verified the same hero remained in the live P2 board and Save v5.

See [mobile-landscape-results.json](mobile-landscape-results.json) and the 15 `844x390_*.png` images.

## Native P2 battle capture

[p2-combat-1280x720.mp4](p2-combat-1280x720.mp4) contains 52 Chromium frames sampled at 12 fps from four actual native P2 events: one Quan Vũ skill and three normal attacks. The visual clock is controlled for capture; this is not a live-speed screen recording. The report binds the clip to the canonical HTML hash and records zero browser errors. Clip SHA-256: `f0d7c5390e79aceb671d925f39a26fb19d2a5e2b6e58ccdee026da0f02190aa7`.

## Scope

This is runtime evidence for the current UI build. It does not mean G01–G09 or product V1.0 are complete; see `docs/NGOA_LONG_G01_G09_COMPLETION_CHECKLIST.md` for open source-parity, simulation, economy, asset and device gaps. ART HOLD, Save v5, ONE GAME and native P2 remain in effect.
