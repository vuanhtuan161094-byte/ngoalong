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



BOOT_STYLE = """<style id="nl-boot-style">
#nl-boot-screen{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 38%,#46263d 0,#21131f 56%,#100b12 100%);color:#f7e5df;font:16px system-ui,sans-serif;text-align:center}
#nl-boot-screen[hidden]{display:none!important}
#nl-boot-screen .nl-boot-inner{width:min(420px,100%);padding:40px 18px;border-top:1px solid #d9aa9e66;border-bottom:1px solid #d9aa9e66}
#nl-boot-screen .nl-boot-mark{font:54px Georgia,serif;color:#d9aa9e;margin:0 auto 16px}
#nl-boot-screen h1{font:clamp(23px,4vw,34px) Georgia,serif;letter-spacing:.06em;margin:0 0 10px;color:#f7e5df}
#nl-boot-screen p{margin:0 0 20px;color:#d9aa9e;font-size:14px}
#nl-boot-screen .nl-boot-track{height:3px;width:180px;max-width:100%;margin:0 auto 18px;background:#84334f55;overflow:hidden;border-radius:3px}
#nl-boot-screen .nl-boot-track:before{content:"";display:block;width:45%;height:100%;background:#d9aa9e;animation:nl-boot-slide 1.5s ease-in-out infinite alternate}
@keyframes nl-boot-slide{from{transform:translateX(-100%)}to{transform:translateX(225%)}}
@media(prefers-reduced-motion:reduce){#nl-boot-screen .nl-boot-track:before{animation:none;width:100%}}
#nl-boot-screen button{font:inherit;color:#f7e5df;background:#84334f;border:1px solid #d9aa9e;border-radius:4px;padding:8px 20px}
#nl-boot-screen button[hidden]{display:none!important}
#nl-boot-screen[data-failed="true"] .nl-boot-track{display:none}
</style>"""
BOOT_MARKUP = """<!-- NL-BOOT-START -->
<div id="nl-boot-screen" role="status" aria-live="polite">
  <div class="nl-boot-inner">
    <div class="nl-boot-mark" aria-hidden="true">謀</div>
    <h1>MƯU ĐỊNH TAM QUỐC</h1>
    <p id="nl-boot-message">Đang khởi tạo game…</p>
    <div class="nl-boot-track" aria-hidden="true"></div>
    <button type="button" id="nl-boot-retry" hidden>Tải lại game</button>
  </div>
</div>
<script>
(()=>{
  const screen=document.getElementById('nl-boot-screen');
  const message=document.getElementById('nl-boot-message');
  const retry=document.getElementById('nl-boot-retry');
  const timing=window.__NL_BOOT_TIMING__={startedMs:performance.now(),readyMs:null,firstContentfulPaintMs:null};
  retry.addEventListener('click',()=>location.reload());
  function readPaint(){
    const entry=performance.getEntriesByName('first-contentful-paint')[0];
    if(entry)timing.firstContentfulPaintMs=entry.startTime;
  }
  if(typeof PerformanceObserver==='function'){
    try{new PerformanceObserver(readPaint).observe({type:'paint',buffered:true});}catch(_){}
  }
  function ready(){
    const view=document.getElementById('view');
    const resources=document.getElementById('resources');
    if(!view?.firstElementChild||!resources?.firstElementChild)return false;
    timing.readyMs=performance.now();
    readPaint();
    screen.hidden=true;
    return true;
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(ready())return;
    // Native boot can finish on a presentation frame; do not invent a percentage.
    const observer=new MutationObserver(()=>{if(ready())observer.disconnect();});
    observer.observe(document.getElementById('app'),{childList:true,subtree:true});
    setTimeout(()=>{
      if(screen.hidden)return;
      observer.disconnect();
      screen.dataset.failed='true';
      message.textContent='Chưa thể khởi tạo game. Hãy tải lại. Dữ liệu lưu không bị xóa.';
      retry.hidden=false;
    },15000);
  },{once:true});
})();
</script>
<!-- NL-BOOT-END -->"""

def apply_startup(html: str) -> str:
    """Show a lightweight offline boot state; defer the existing scripts in order."""
    html = re.sub(r'<style id="nl-boot-style">.*?</style>\s*', "", html, flags=re.S)
    html = re.sub(r'<!-- NL-BOOT-START -->.*?<!-- NL-BOOT-END -->\s*', "", html, flags=re.S)
    old = "<script>\n(()=>{'use strict';"
    new = "<script type=\"module\">\n(()=>{'use strict';"
    if html.count(old) == 1 and new not in html:
        html = html.replace(old, new, 1)
    elif html.count(new) != 1 or old in html:
        raise ValueError("Canonical native startup script anchor drift")
    if html.count("</title>") != 1 or html.count("<body>") != 1:
        raise ValueError("Canonical early boot anchors drift")
    html = html.replace("</title>", "</title>\n" + BOOT_STYLE, 1)
    # Keep one classic script anchor before native modules for legacy storage fixtures.
    html = html.replace("<body>", "<body>\n" + BOOT_MARKUP + "\n", 1)
    return html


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
    script_tag = f'<script id="{SCRIPT_ID}" type="module">'
    presentation_style_tag = f'<style id="{PRESENTATION_STYLE_ID}">'
    presentation_script_tag = f'<script id="{PRESENTATION_SCRIPT_ID}" type="module">'
    if any(html.count(tag) > 1 for tag in (style_tag, script_tag, presentation_style_tag, presentation_script_tag)):
        raise ValueError("Duplicate fixed-window UI bundle in canonical input")
    html = re.sub(rf'<style id="{STYLE_ID}">.*?</style>\s*', "", html, flags=re.S)
    html = re.sub(rf'<script id="{SCRIPT_ID}"(?: type="module")?>.*?</script>\s*', "", html, flags=re.S)
    html = re.sub(rf'<style id="{PRESENTATION_STYLE_ID}">.*?</style>\s*', "", html, flags=re.S)
    html = re.sub(rf'<script id="{PRESENTATION_SCRIPT_ID}"(?: type="module")?>.*?</script>\s*', "", html, flags=re.S)
    html = html.replace("</head>", f"{style_tag}\n{css}</style>\n</head>", 1)
    html = html.replace("</head>", f"{presentation_style_tag}\n{presentation_css}</style>\n</head>", 1)
    html = html.replace("</body>", f"{script_tag}\n{js}</script>\n</body>", 1)
    html = html.replace("</body>", f"{presentation_script_tag}\n{presentation_js}</script>\n</body>", 1)
    if any(html.count(tag) != 1 for tag in (style_tag, script_tag, presentation_style_tag, presentation_script_tag)):
        raise AssertionError("Failed to embed exactly one fixed-window UI bundle")
    return apply_startup(html)
