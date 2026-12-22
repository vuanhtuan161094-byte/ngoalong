# E04 city asset intake — R2
City art only. First batch exact cell IDs: walls, lumberyard, nl_city_workshop, nl_city_depot. Use the corrected registry prompt and the original selected reference. Do not use the 256px proxy as a master. Render, inspect and separate each cell individually with alpha, leaving a transparent safety margin. Preserve unmodified atlas and individual PNGs with source/prompt provenance. File names must be exact IDs. 

```sh
python tools/prepare_e04_city_assets.py --masters /path/to/individual-pngs --out /path/to/new-candidates
```

Use `--batch all` for 38 exact IDs. The tool rejects empty/opaque-edge/undersized inputs and never overwrites outputs. It writes lossless WebP candidates on 384px transparent canvases with bottom anchors, SHA256 and source dimensions. Automated alpha checks cannot establish correct aesthetic, ID identity, or clean matte; manually inspect before any runtime binding. Keep original masters. Luna integrates only approved candidates into the existing canonical generator. Review four real runtime frames at 1280×720, not concept images. No gameplay, Save, new screen, VFX or E05 changes.

This is tooling and a corrected art production contract, not rendered asset delivery.
