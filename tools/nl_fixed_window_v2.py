#!/usr/bin/env python3
"""Embed the production fixed-window UI in the canonical offline game HTML."""
from __future__ import annotations

import re
import base64
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
CSS = HERE / "nl_fixed_window_v2.css"
JS = HERE / "nl_fixed_window_v2.js"
STYLE_ID = "nl-fixed-window-v2-style"
SCRIPT_ID = "nl-fixed-window-v2-script"
ROOT = HERE.parent
PRESENTATION_CSS = HERE / "nl_royal_presentation_v3.css"
PRESENTATION_JS = HERE / "nl_royal_presentation_v3.js"
KIT_DIR = ROOT / "assets/ngoalong/ui/royal-crimson/asset-kit"
KIT_MANIFEST = KIT_DIR / "manifest.json"
PRESENTATION_STYLE_ID = "nl-royal-presentation-v3-style"
PRESENTATION_SCRIPT_ID = "nl-royal-presentation-v3-script"


def presentation_bundle() -> tuple[str, str]:
    manifest = json.loads(KIT_MANIFEST.read_text(encoding="utf-8"))
    if manifest.get("schemaVersion") != 1 or manifest.get("offlineEmbedded") is not True:
        raise ValueError("Royal Crimson UI Asset Kit manifest is invalid")
    assets = {}
    for asset in manifest.get("assets", []):
        path = KIT_DIR / asset["file"]
        raw = path.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        if asset.get("sha256") != digest:
            raise ValueError(f"UI asset hash mismatch: {asset['id']}")
        if path.suffix != ".svg" or not raw.lstrip().startswith(b"<svg"):
            raise ValueError(f"UI asset is not an original SVG: {asset['id']}")
        assets[asset["id"]] = raw.decode("utf-8")
    required = {"imperial-icons", "title-plaque", "corner-filigree"}
    if set(assets) != required:
        raise ValueError(f"UI Asset Kit coverage mismatch: {sorted(set(assets) ^ required)}")
    def data_url(key: str) -> str:
        return "data:image/svg+xml;base64," + base64.b64encode(assets[key].encode("utf-8")).decode("ascii")
    kit = {
        "spriteMarkup": assets["imperial-icons"],
        "titlePlaque": data_url("title-plaque"),
        "cornerFiligree": data_url("corner-filigree"),
    }
    css = PRESENTATION_CSS.read_text(encoding="utf-8")
    # D09 original vector kit is an offline, reusable production asset set.
    d09_dir = ROOT / "assets/ngoalong/ui/royal-crimson/d09"
    d09_manifest = json.loads((d09_dir / "manifest.json").read_text(encoding="utf-8"))
    expected_d09 = {"filigree-frame.svg", "imperial-plaque.svg", "forge-orbit.svg", "forge-sanctum.svg"}
    if d09_manifest.get("schemaVersion") != 1 or {a["file"] for a in d09_manifest["assets"]} != expected_d09:
        raise ValueError("D09 asset kit coverage mismatch")
    d09_vars = []
    for asset in d09_manifest["assets"]:
        raw = (d09_dir / asset["file"]).read_bytes()
        git_sha = hashlib.sha1(b"blob " + str(len(raw)).encode("ascii") + b"\x00" + raw).hexdigest()
        if git_sha != asset["gitBlobSha"] or not raw.lstrip().startswith(b"<svg"):
            raise ValueError("D09 vector asset hash mismatch: " + asset["file"])
        key = asset["file"][:-4]
        d09_vars.append("--d09-" + key + ":url('data:image/svg+xml;base64," + base64.b64encode(raw).decode("ascii") + "')")
    css += "\n:root{" + ";".join(d09_vars) + "}\n" + (HERE / "nl_d09_armory.css").read_text(encoding="utf-8")
    js = PRESENTATION_JS.read_text(encoding="utf-8")
    if "NL ROYAL PRESENTATION V3" not in css or "NL-ROYAL-PRESENTATION-V3" not in js:
        raise ValueError("Royal Crimson presentation source marker missing")
    if "</style" in css.lower() or "</script" in js.lower():
        raise ValueError("Unsafe Royal Crimson inline presentation source")
    return css, "window.__NL_RC_UI_KIT__=" + json.dumps(kit, ensure_ascii=False, separators=(",", ":")) + ";\n" + js


def apply_fixed_window(html: str) -> str:
    """Return canonical HTML with exactly one deterministic UI V2 bundle."""
    if html.count("</head>") != 1 or html.count("</body>") != 1:
        raise ValueError("Expected one canonical HTML head and body")
    if not all(anchor in html for anchor in ('id="app"', 'id="view"')):
        raise ValueError("Canonical game is missing app/view anchors")
    if "NL-WINDOW-UI-20261121:" in html:
        raise ValueError("Obsolete UI V1 overlay detected; rebuild canonical HTML first")
    if "nl-review-art-d-style" in html or "nl-review-art-d-script" in html:
        raise ValueError("Review-only art was found in the canonical build input")

    css = CSS.read_text(encoding="utf-8")
    js = JS.read_text(encoding="utf-8")
    if "NL FIXED WINDOW V2" not in css or "NL-WINDOW-UI-V2" not in js:
        raise ValueError("Fixed-window UI source marker missing")
    if "</style" in css.lower() or "</script" in js.lower():
        raise ValueError("Unsafe fixed-window inline source")

    presentation_css, presentation_js = presentation_bundle()
    style_tag = f'<style id="{STYLE_ID}">'
    script_tag = f'<script id="{SCRIPT_ID}">'
    presentation_style_tag = f'<style id="{PRESENTATION_STYLE_ID}">'
    presentation_script_tag = f'<script id="{PRESENTATION_SCRIPT_ID}">'
    if any(html.count(tag) > 1 for tag in (style_tag, script_tag, presentation_style_tag, presentation_script_tag)):
        raise ValueError("Duplicate fixed-window UI bundle in canonical input")
    html = re.sub(rf'<style id="{STYLE_ID}">.*?</style>\s*', "", html, flags=re.S)
    html = re.sub(rf'<script id="{SCRIPT_ID}">.*?</script>\s*', "", html, flags=re.S)
    html = re.sub(rf'<style id="{PRESENTATION_STYLE_ID}">.*?</style>\s*', "", html, flags=re.S)
    html = re.sub(rf'<script id="{PRESENTATION_SCRIPT_ID}">.*?</script>\s*', "", html, flags=re.S)
    html = html.replace("</head>", f"{style_tag}\n{css}</style>\n</head>", 1)
    html = html.replace("</head>", f"{presentation_style_tag}\n{presentation_css}</style>\n</head>", 1)
    html = html.replace("</body>", f"{script_tag}\n{js}</script>\n</body>", 1)
    html = html.replace("</body>", f"{presentation_script_tag}\n{presentation_js}</script>\n</body>", 1)
    if any(html.count(tag) != 1 for tag in (style_tag, script_tag, presentation_style_tag, presentation_script_tag)):
        raise AssertionError("Failed to embed exactly one fixed-window UI bundle")
    return html
