#!/usr/bin/env bash
set -euo pipefail
profile="${1:-all}"
root="${GAME_TOOLCHAIN_HOME:-$HOME/.cache/game-production-v1}"
case "$profile" in core|art|all) ;; *) exit 2;; esac
sudo apt-get update -qq
sudo apt-get install -y -qq python3-venv ffmpeg imagemagick webp pngquant optipng libvips-tools jq ripgrep
python3 -m venv "$root/venv"
"$root/venv/bin/python" -m pip install --disable-pip-version-check -r "$(dirname "$0")/requirements.txt"
"$root/venv/bin/python" -m playwright install --with-deps chromium
if [[ "$profile" != core ]]; then sudo apt-get install -y -qq tiled blender inkscape xvfb xauth; fi
if [[ "$profile" == all ]]; then
  mkdir -p "$root/web"
  npm install --prefix "$root/web" --no-save --package-lock=false phaser@3.90.0 pixi.js@8.8.1
fi
echo "GAME_TOOLCHAIN_HOME=$root"
