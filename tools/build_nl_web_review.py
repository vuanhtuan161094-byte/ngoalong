#!/usr/bin/env python3
"""Add review-only D4 art to the canonical fixed-window Ngọa Long HTML.

The production fixed-window UI is embedded by the canonical game builder.
This tool adds original artwork used for browser review screenshots and keeps
those review decorations out of the primary playable artifact.
"""
from __future__ import annotations
import argparse
import base64
import json
import hashlib
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
STYLE_TAG = '<style id="nl-review-art-d-style">'
SCRIPT_TAG = '<script id="nl-review-art-d-script" type="module">'
FIXED_STYLE_TAG = '<style id="nl-fixed-window-v2-style">'
FIXED_SCRIPT_TAG = '<script id="nl-fixed-window-v2-script" type="module">'


def build(html: Path) -> str:
    html = html.resolve()
    if not html.exists():
        raise FileNotFoundError(html)
    raw = html.read_text(encoding='utf-8')
    if raw.count('</head>') != 1 or raw.count('</body>') != 1:
        raise ValueError('Expected a normal single-document HTML entrypoint')
    if not all(x in raw for x in ('id="app"', 'id="view"', FIXED_STYLE_TAG, FIXED_SCRIPT_TAG)):
        raise ValueError('Expected canonical fixed-window UI; review source change')
    if raw.count(FIXED_STYLE_TAG) != 1 or raw.count(FIXED_SCRIPT_TAG) != 1:
        raise ValueError('Canonical fixed-window UI must appear exactly once')
    css = (HERE / 'nl_art_d.css').read_text(encoding='utf-8')
    # Original painted scene assets; shared once per offline document.
    def scene_uri(path):
        raw = path.read_bytes()
        if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
            raise ValueError('D4 scene is not original packed WebP')
        return 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii')
    root = HERE.parent
    d4 = {'region':scene_uri(root/'assets/p5/cl-p5-region-map.webp'),
          'city':scene_uri(root/'assets/p4/city.webp')}
    portrait_specs = [
        ('lu-xun', 'wiki-mobile-hero-083', 'Chân dung Lục Tốn · Ảnh nguyên bản tạo riêng cho dự án'),
        ('zhao-yun', 'zhao', 'Chân dung Triệu Vân · Ảnh nguyên bản tạo riêng cho dự án'),
    ]
    d4['heroPortraits'] = {}
    d4['heroPortraitTitles'] = {}
    for slug, expected_id, title in portrait_specs:
        portrait_path = root/f'assets/ngoalong/nl_v1/portraits/{slug}.png'
        portrait_manifest_path = root/f'assets/ngoalong/nl_v1/portraits/{slug}.manifest.json'
        portrait = portrait_path.read_bytes()
        portrait_manifest = json.loads(portrait_manifest_path.read_text(encoding='utf-8'))
        dimensions = [int.from_bytes(portrait[16:20], 'big'), int.from_bytes(portrait[20:24], 'big')]
        if (portrait[:8] != b'\x89PNG\r\n\x1a\n' or portrait[12:16] != b'IHDR'
                or hashlib.sha256(portrait).hexdigest() != portrait_manifest['image']['sha256']
                or dimensions != [portrait_manifest['image']['width'], portrait_manifest['image']['height']]
                or portrait_manifest['status'] != 'RECREATED'
                or portrait_manifest['assetId'] != expected_id):
            raise ValueError(f'{portrait_manifest.get("displayName", slug)} portrait failed manifest/PNG integrity')
        d4['heroPortraits'][expected_id] = 'data:image/png;base64,' + base64.b64encode(portrait).decode('ascii')
        d4['heroPortraitTitles'][expected_id] = title
    js = 'window.__NL_ART_D4_UI__=' + json.dumps(d4,separators=(',',':')) + ';\n' + (HERE / 'nl_art_d.js').read_text(encoding='utf-8')
    if 'NL-ART-D-V1' not in js or 'NL ART D V1' not in css:
        raise ValueError('Review art source markers missing')
    # Idempotent; do not silently combine obsolete window markup with V2.
    if 'NL-WINDOW-UI-20261121:' in raw:
        raise ValueError('Obsolete V1 overlay detected; rebuild canonical HTML first')
    if raw.count(STYLE_TAG) > 1 or raw.count(SCRIPT_TAG) > 1:
        raise ValueError('Duplicate review art bundle')
    raw = re.sub(r'<style id="nl-review-art-d-style">.*?</style>\s*', '', raw, flags=re.S)
    raw = re.sub(r'<script id="nl-review-art-d-script"(?: type="module")?>.*?</script>\s*', '', raw, flags=re.S)
    raw = raw.replace('</head>', f'{STYLE_TAG}\n{css}</style>\n</head>', 1)
    raw = raw.replace('</body>', f'{SCRIPT_TAG}\n{js}</script>\n</body>', 1)
    if raw.count(STYLE_TAG) != 1 or raw.count(SCRIPT_TAG) != 1:
        raise AssertionError('Failed to insert exactly one review art bundle')
    html.write_text(raw,encoding='utf-8')
    return hashlib.sha256(html.read_bytes()).hexdigest()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument('--html',type=Path,default=Path('index.html'))
    args = p.parse_args()
    sha = build(args.html)
    print('NL D4 art review generated:', args.html, sha)


if __name__ == '__main__':
    main()
