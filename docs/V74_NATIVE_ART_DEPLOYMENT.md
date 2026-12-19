# V7.4 native hero art import — deployment pending

The owner accepted provisional V7.4 images for review without another art generation cycle. This commit supplies a guarded importer only. It does not contain the binary pack and does not change the live art, gameplay, Save v5, or R5.1 cinematic.

Input: NgoaLong_V74_119_Draft_Assets.zip (SHA-256 e9941eb8bc6fbefb2c2b963464125bd562d26048801e5cf92d3c767088b4817b). Local ZIP inspection: CRC clean, 119 unique IDs, 238 character/portrait hashes match manifest. Flags retained: 119 portrait review, 64 provisional identity, 16 wrong printed name (overlap), 20 body crop/low resolution, 11 padded non-2:3. No aesthetic acceptance claim.

On the authorized clean feature branch, with the ZIP outside the checkout and Pillow installed:
```sh
python tools/import_hero_art_v74.py /path/to/NgoaLong_V74_119_Draft_Assets.zip --accept-provisional
python tools/import_hero_art_v74.py /path/to/NgoaLong_V74_119_Draft_Assets.zip --accept-provisional --apply
```
Without --accept-provisional the importer holds suspect identities. It checks old runtime file hashes, exact IDs, new byte hashes, sizes and duplicates before writing. Existing assets and 255 non-target records remain intact when all 119 are selected. Five affected V5 splash assets are derived from the same new character image. Follow AGENTS.md production state/plan, canonical build, exact-head browser QA and CI; no merge. Review four actual native screenshots including tavern, hero detail, battle activation and return to battlefield. Do not infer native R5.1 from the standalone Studio, which remains separate. The repository's common hero art accessor is available; native R5.1 implementation and evidence remain pending.
