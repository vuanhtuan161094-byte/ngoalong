# E04 — TOTAL DESIGN LOCK (Royal Crimson)
Baseline: e1a5ad315147bee7778351891686848f083299e4. Status: **visual direction and implementation contracts locked; visual references are not gameplay approval.**

43 design IDs A01–G07 are views/states, not 43 distinct routes. Runtime CI covers 30 numbered screenshots plus one duplicate hero view. Latest baseline UI render succeeded; WLY2 production source asset build and full regression failed. Do not claim E04 PASS.

## Authority order
1. Current source, canonical IDs, Save v5 and native transactions.
2. SCREEN_CONTRACTS.md and design-system requirements.
3. Reference artwork (composition only). AI text/numbers must never be copied into runtime data.

## Delivery
The original design archive was delivered separately. The owner-provided mockup images have now been extracted and verified into `mockups/`; G03–G07 are padded without distortion and G07 remains a concept-only view. D03/E01/E03 use R3/R2 visual references with the mandatory functional overrides in the contracts.

ONE GAME · Save v5 · Web only · no merge · no release increment · no Codex Cloud. No further mockup renders required. Production assets are separate from mockup pixels.

## Owner-provided mockup images

Forty-two verified source screenshots are stored in `mockups/` as individual 1280×720 PNGs. `reference-manifest.json` records each source archive, SHA-256 and integrity status. G01's archive PNG is truncated at 512 KiB. The owner later supplied a viewable G01 screenshot inline, which informed the Khoa Kỹ implementation; the corrupt archive bytes remain unpublished. The separate runtime RAR is comparison material from an earlier build; it is not evidence for the current revision.
