#!/usr/bin/env bash
set -euo pipefail
root="${GAME_TOOLCHAIN_HOME:-$HOME/.cache/game-production-v1}"
py="$root/venv/bin/python"
out="${1:?output directory required}"
mkdir -p "$out"
export TOOL_PROOF="$out" QT_QPA_PLATFORM=offscreen
{
 "$py" --version
 "$py" -c 'import PIL,cv2,numpy,rectpack,playwright; print(PIL.__version__,cv2.__version__,numpy.__version__)'
 ffmpeg -version | sed -n '1p'
 convert -version | sed -n '1p'
 cwebp -version
 pngquant --version
 optipng -version
 vips --version
 inkscape --version
 tiled --version
 blender --version
 npm ls --prefix "$root/web" --depth=0
} > "$out/versions.txt" 2>&1
"$py" - <<'PY'
import os
from pathlib import Path
from PIL import Image,ImageDraw
p=Path(os.environ["TOOL_PROOF"])/"frames"; p.mkdir()
for i in range(4):
    im=Image.new("RGBA",(64,64)); ImageDraw.Draw(im).ellipse((8+i*3,10,42+i*3,44),fill=(50,150,220,255)); im.save(p/f"{i:02d}.png")
PY
for cmd in inventory contact; do
 ext=png; [[ "$cmd" != inventory ]] || ext=json
 "$py" tools/game-production/assets.py "$cmd" "$out/frames" "$out/$cmd.$ext"
done
"$py" tools/game-production/assets.py atlas "$out/frames" "$out/atlas" --size 512
"$py" tools/game-production/assets.py gif "$out/frames" "$out/preview.gif"
"$py" tools/game-production/assets.py crop "$out/frames/00.png" "$out/crop.png"
"$py" tools/game-production/assets.py webp "$out/frames/00.png" "$out/lossless.webp"
"$py" tools/game-production/assets.py split "$out/frames/00.png" "$out/split" --cols 2 --rows 2
ffmpeg -v error -framerate 12 -i "$out/frames/%02d.png" -c:v libx264 -pix_fmt yuv420p "$out/preview.mp4"
cat > "$out/map.tmx" <<'TMX'
<?xml version="1.0" encoding="UTF-8"?>
<map version="1.10" tiledversion="1.10.2" orientation="isometric" renderorder="right-down" width="4" height="4" tilewidth="64" tileheight="32" infinite="0" nextlayerid="2" nextobjectid="2"><objectgroup id="1" name="spawn"><object id="1" x="64" y="32"><point/></object></objectgroup></map>
TMX
tiled --export-map json "$out/map.tmx" "$out/map.json"
"$py" -c 'import json,os; j=json.load(open(os.environ["TOOL_PROOF"]+"/map.json")); assert j["orientation"]=="isometric" and j["layers"][0]["name"]=="spawn"'
blender -b --factory-startup --python-expr 'import bpy; print("BLENDER_PYTHON_OK",bpy.app.version_string)' > "$out/blender.log" 2>&1
grep -q BLENDER_PYTHON_OK "$out/blender.log"
"$py" - <<'PY'
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=["--no-sandbox"])
    page=b.new_page(viewport={"width":1280,"height":720})
    page.set_content("<h1>Toolchain smoke only - not gameplay evidence</h1>")
    page.screenshot(path=os.environ["TOOL_PROOF"]+"/browser-smoke.png")
    b.close()
PY
echo "TOOLCHAIN_SMOKE_PASS (not game QA)" | tee "$out/result.txt"
