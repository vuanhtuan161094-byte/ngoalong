# F02 R18 final campaign art — production candidate

Baseline: a7069042e2605d18fc708a27ed04da9c7771f419; research fff3525d47da666a4be70034104afb8369400598.
Desktop172 and WLY2 203 succeeded. CI720 failed the existing nl_r02 campaign reconnaissance assertion (same symptom as CI719). Desktop172 gallery artifact 16262023336 SHA256 1009013cf57cc532bd0fe183a674ce6a3d239cf7e47647178109d2976c66e7f0 was read: 28/28 nodes have ready portraits across eight chapters, including five native-npc-art bindings. Source-only acceptance, new exact-HEAD runtime evidence still pending.

- Six new independent WebP backgrounds for chapters III–VIII are cropped without upscaling from a generated 1536x1024 contact sheet (generation 12393bf4-52a8-496c-8291-8e1c6530ddc3). Each is 766x338 or 766x339; near the actual desktop map width, not the originally proposed independent 1536x1024 master. The original atlas and six PNG crops are archived in the owner's NgoaLong-R18-Art library folder; archive SHA256 b2bc6a28a1e2533ee53832b73d3bbf3b48dd102694ce3668647276e92e6c4765. Runtime files and crop provenance are recorded in r18/manifest.json. No mockup or baked UI.
- Require all seven additional environment IDs in the existing builder. Preserve chapter II and its original hash; retain all 23 catalogue portraits and 5 approved NPC portraits.
- Owner removed full-body viewing from campaign: the four files and manifest hashes are preserved as source-only; no full-body button, dialog, styles or embedded runtime image strings.
- The existing reconnaissance regression is updated to check the actual visible 3x3 preview and read Wiki provenance from the existing read-only Trinh sat dich dialog. This is a candidate correction based on the current CSS and runtime evidence, not a claimed PASS. No combat rule, source data or assertion removed.
- ONE GAME, P2, Save v5, economics, branch locks preserved. No new QA workflow. Never cancel CI or merge main.
