# Shared game production toolkit v1
Install on Ubuntu runner or supported Linux workspace; no desktop installation for owner. Existing engine and version stay unchanged. Runner installation is ephemeral.
```bash
bash tools/game-production/install.sh core  # Python/Pillow/OpenCV/rectpack, Playwright Chromium, FFmpeg, image tools
bash tools/game-production/install.sh art   # adds Tiled, Blender, Inkscape, Xvfb
bash tools/game-production/install.sh all   # adds isolated Phaser/PixiJS research packages
PY="${GAME_TOOLCHAIN_HOME:-$HOME/.cache/game-production-v1}/venv/bin/python"
"$PY" tools/game-production/assets.py inventory assets /tmp/inventory.json
"$PY" tools/game-production/assets.py contact assets /tmp/contact.png
"$PY" tools/game-production/assets.py crop input.png /tmp/cropped.png
"$PY" tools/game-production/assets.py split sheet.png /tmp/frames --cols 4 --rows 6
"$PY" tools/game-production/assets.py atlas /tmp/frames /tmp/atlas --size 2048 --padding 2
"$PY" tools/game-production/assets.py gif /tmp/frames /tmp/preview.gif --fps 12
"$PY" tools/game-production/assets.py webp input.png /tmp/lossless.webp
QT_QPA_PLATFORM=offscreen tiled --export-map json map.tmx /tmp/map.json
blender -b scene.blend -P render_sprites.py
```
Additional installed utilities: ImageMagick, libvips, cwebp, pngquant, optipng, jq, ripgrep, Inkscape. Use existing Godot pin and project Web build; no engine replacement. Python atlas packing substitutes for paid TexturePacker. LibreSprite (https://github.com/LibreSprite/LibreSprite) is optional future evaluation, not installed. ImageGen is external to CI. No unreviewed external scripts or unlicensed distribution.
Use layers for ground, detail, objects, collision, spawn, occlusion when relevant. Atlas retains original size and rect, no rotation; crop saves offset. Never guess pivot or timing. Tool smoke uses synthetic images, verifies installation only, and is not gameplay evidence. Apt versions are recorded, not pinned; Python and research npm packages pinned. Dedicated workflow runs only when its own toolkit changes or manual dispatch is available; never install full suite per normal commit.
