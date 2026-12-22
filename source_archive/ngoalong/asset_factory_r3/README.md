# AF-R3 candidate archive (2026-12-14)

Parent: 4c66afae844466b2650f59983a0164153d98d326. Original generated R1/R2 artwork, not source-game extraction. 18 sheets, 664 square 128px WebP crops, 4,782,350 bytes from 63,171,850 source bytes. Original sheet names, hashes, crop boxes and image fingerprints are retained in the candidate manifest; exact generation prompts are not available. Source sheets themselves are retained in the conversation, not duplicated in these ZIPs. Unpack the seven candidate ZIPs into the same directory and the registry archive separately; do not publish the candidate archive as the player.

| Archive | Tile count | SHA-256 |
|---|---:|---|
| candidates-01.zip | 108 | 7f70ca37605fefb182954d0f090ac8c764b87d48d626e90bdf8b367a8cfda12d |
| candidates-02.zip | 88 | f175b0dabb1921c629ccddd5b1b689a82515b5afc35bf32f3c0a99bbfbf8259e |
| candidates-03.zip | 108 | 21b22256e17505b7a37c09854ab5b1b1d074f2825a865bd607b50e30d1bbc185 |
| candidates-04.zip | 100 | 7f43b70e30be8367062565322738ab463ccd12f7a0f854305a71cec1a2c446c5 |
| candidates-05.zip | 108 | 53e5a4a6e69031a14d91258a3541d7ad0b50dcaad9e8c5b54a07567cee5ad31b |
| candidates-06.zip | 136 | 8cd58d78b7676216b9090fc791c7aea482c8ae755ee1cb1089228cf9d6216c20 |
| candidates-07.zip | 16 | 1db4d8495e472f7d14e0467549723148c6d3b5a701d3f7517a3a61ddcce82614 |
| registry-and-processor.zip | registry + processor | 0f0939c52b0a1594b83c64497d8444573fe8ca3343b2d9dadf70eadccde0713c |

The registry contains 1,164 source quality records, 538 distinct hero skill names, 408 troop profiles, 60 elite skill records and 1,345 existing item-art records. Of the hero skill names, 6 have existing named/file raster, 79 have a reviewed exact-name illustrative candidate (456 source records), and 453 have no mapped distinct illustration. Source record counts are not claims of native P2 coverage. 33 hash-near pairs reviewed: 30 redundant motifs held, 3 visually distinct pairs retained; no pixel-identical duplicates. Semantic similarity review is not exhaustive.

Only the 79 named illustrations are included in the canonical builder via assets/ngoalong/asset_factory/r3/skill-art-runtime.json (SHA-256 3d6ced72540508cb90ffa602faf635260450393012a78ec97ae5d5406c248420). They are illustrative, not new mechanics. Exact existing elite normal icon references can be rendered in deployment; unmatched keys retain the previous presentation. All remaining candidate art stays out of the player until ID/meaning review. Existing item, UI, portrait and model assets are preserved. No P2, stats, Save, economy, targeting or roster changes. No new image generation. Runtime acceptance is pending exact-SHA CI and actual screenshots/GIF; this is not a completed whole-game art release.
