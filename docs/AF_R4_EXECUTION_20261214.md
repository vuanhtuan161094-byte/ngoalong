# AF-R4 — reviewed archive integration, 2026-12-14

Base 80f3f21cd3bfc1f939695855dd271c3be0a46c2a; PR #1, feature/ngoalong-v1-complete. CI792, Desktop232 and Asset245 all PASS at that exact base. R3 canonical player artifact: https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/49247739057/artifacts/16734816722. This is the last accepted CI player before R4, not new R4 acceptance.

## Review and implementation

- Existing original archive: 18 sheets, 664 WebP crops, 128 × 128. Opened 284 unused crops in S01/S03/T03/T04/U01/U02/I01/I02, visually reviewed content, checked exact source names, archive identity and individual WebP SHA-256; selected 108 unique crops. The reviewed set includes two held redundant item motifs; none of the 30 redundant motifs are promoted.
- AF08/09: 75 additional exact-name illustrative bindings from source registry (120 source quality records). Retain all 79 prior named illustrations, total 154. Troop-skill atlas motifs may illustrate named hero strategies; the art does not establish native mechanic coverage. Existing exact source troop and elite icons remain untouched (407 source troop icon references and 60 elite skill references); no guesses about missing distinct normal attacks.
- AF10: 19 semantic tactical icon keys get dedicated original painted motifs. Existing 30 mechanic keys, scope/target diagrams, tooltips and actual action ownership are unchanged; unmatched keys keep original art.
- AF11: 14/16 generic item fallback families use original WebP. Keep key and mace as existing fallbacks because neither reviewed atlas supplies a reliable exact motif. Existing exact item/equipment bindings remain the first priority. No new item IDs or stats.
- AF12: retain 30 redundant motifs in HOLD; 301 unused crops not visually opened in this batch. 477 archive crops remain outside the player; no blanket conversion or inference. Artwork motifs are not P2 effect or scope claims, nor an owner approval.
- AF13: builder extracts only hash-pinned selected WebP bytes directly from existing ZIPs; no duplicated image files, no new image generation. Total additional WebP bytes 757534; existing combined payload cap retained. Existing FULL OPTIONS runtime test verifies exact R3+R4 registry metadata, image decode, actual visible sample art bindings, tactical keys and family WebP decode. R4 runtime acceptance pending exact-head CI.

Preserve ONE GAME, Save v5, P2, ECONOMY LOCK, 374 roster identities, prior portraits/models, exact item/troop mappings, and main. No new game, no force-push, no source archive changes, no gameplay mutations.
