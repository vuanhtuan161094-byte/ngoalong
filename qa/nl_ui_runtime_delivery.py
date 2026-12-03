#!/usr/bin/env python3
"""Build a desktop-only runtime screenshot bundle with exact source/build hashes."""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


MAIN_NAMES = {
    "city": "01-thanh-tri",
    "formation": "16-bay-tran",
    "campaign": "17-chinh-phat",
    "heroes": "03-vo-tuong",
    "barracks": "06-doanh-trai",
    "tech": "18-khoa-ky",
    "equipment": "09-trang-bi",
    "tower": "14-thap-thi-luyen",
    "arena": "15-dau-truong",
    "world": "19-ban-do-the-gioi",
    "quests": "20-nhiem-vu",
    "nation": "21-quoc-gia",
    "replays": "22-chien-bao",
    "journal": "23-nhat-ky",
    "settings": "24-cai-dat",
}
HERO_NAMES = {
    "training": "04-huan-luyen",
    "awakening": "05-giac-ngo",
    "troops": "07-binh-chung",
    "commander": "08-thong-soai",
    "specialWeapon": "10-vu-khi-dac-biet",
    "inheritance": "11-an-ke-thua",
    "destiny": "12-menh-cach",
    "equipment": "13-trang-bi-tuong",
    "formation": "25-tran-phap-tuong",
    "rewards": "26-thuong-phat-trien",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def capture_extras(html: Path, output: Path, executable: str | None) -> list[dict]:
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(html.parent), **kwargs)

        def log_message(self, *_args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/{html.name}"
    screens: list[dict] = []
    errors: list[str] = []
    try:
        with sync_playwright() as pw:
            options = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
            if executable:
                options["executable_path"] = executable
            browser = pw.chromium.launch(**options)
            try:
                page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
                page.add_init_script("window.__P2_ENABLE_QA__=true;")
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.goto(url, wait_until="domcontentloaded", timeout=180000)
                page.wait_for_timeout(450)

                def shot(name: str, condition: str | None = None) -> None:
                    if condition and not page.locator(condition).count():
                        raise RuntimeError(f"Runtime screen missing {condition}: {name}")
                    page.wait_for_timeout(170)
                    dest = output / f"{name}.png"
                    page.screenshot(path=str(dest), full_page=False)
                    screens.append({
                        "name": name,
                        "title": page.locator("#nl-screen-caption").inner_text() if page.locator("#nl-screen-caption").count() else "",
                        "png": dest.name,
                    })

                # G01: category controls are display filters; selection is a
                # read-only preview. The research button still uses the native
                # Save v5 action and payment path.
                tech_snapshot = """() => {
                  const game=window.__P2_QA__?.getGame?.()||{};
                  const copy=JSON.parse(JSON.stringify(game));
                  // The background city clock updates this timestamp during
                  // otherwise read-only UI checks; receipts and all gameplay
                  // state remain part of the comparison.
                  if(copy.nlCity) delete copy.nlCity.lastAt;
                  return JSON.stringify(copy);
                }"""
                page.locator('.nav[data-tab="tech"]').click()
                page.wait_for_timeout(220)
                tech = page.locator("[data-rc-tech-root]")
                if not tech.count() or tech.locator('[data-rc-tech-node]:visible').count() != 3:
                    raise RuntimeError("G01 technology atlas did not expose the native military tracks")
                tech_before = page.evaluate(tech_snapshot)
                tech.locator('[data-rc-tech-group-select="civil"]').click()
                if tech.locator('[data-rc-tech-node]:visible').count() != 2 or tech.locator('[data-rc-tech-group-title]').inner_text() != "Nội Chính":
                    raise RuntimeError("G01 category filter did not show its two independent economy tracks")
                tech.locator('[data-rc-tech-node="commerce"]').click()
                if tech.locator('.rc-tech-inspector h2').inner_text() != "Thương Đạo":
                    raise RuntimeError("G01 technology selection did not update its detail panel")
                tech_after = page.evaluate(tech_snapshot)
                if tech_before != tech_after:
                    raise RuntimeError("G01 browsing categories or selecting a technology changed Save state")
                shot("18-khoa-ky-filter-and-detail", "[data-rc-tech-root]")
                tech.locator('[data-rc-tech-group-select="military"]').click()
                tech.locator('[data-rc-tech-node="arms"]').click()
                research = tech.locator('[data-research="arms"]')
                if not research.count() or research.is_disabled():
                    raise RuntimeError("G01 first-level arms research should be available in the smoke fixture")
                research.click()
                page.wait_for_timeout(180)
                researched = page.evaluate("""() => { const g=window.__P2_QA__?.getGame?.(); return {level:g?.technology?.arms,saveVersion:g?.version}; }""")
                if researched.get("level") != 1 or researched.get("saveVersion") != 5:
                    raise RuntimeError(f"G01 native research did not update Save v5: {researched}")
                shot("18-khoa-ky-sau-nghien-cuu", "[data-rc-tech-root]")

                tavern = page.locator(".rc-direct-tavern")
                if tavern.count():
                    tavern.click()
                else:
                    page.locator('.nav[data-tab="heroes"]').click()
                    page.wait_for_timeout(250)
                    page.locator('.nlh-system-button[data-nlh-target="recruit"]').click()
                page.wait_for_timeout(300)
                shot("02-tuu-quan", ".rc-tavern")
                focus = page.locator("[data-nl-recruit-focus]")
                if not focus.count():
                    raise RuntimeError("Tavern roster did not expose a native recruit detail action")
                focus.first.click()
                page.wait_for_timeout(240)
                shot("27-popup-tuong", ".rc-modal")

                page.locator('.nav[data-tab="heroes"]').click()
                page.wait_for_timeout(260)
                systems = page.locator(".nlh-system-button").evaluate_all(
                    "els => els.map(el => el.dataset.nlhTarget).filter(Boolean)"
                )
                for system in systems:
                    if system == "recruit":
                        continue  # Tavern is already captured through its native direct route.
                    button = page.locator(f'.nlh-system-button[data-nlh-target="{system}"]')
                    if not button.count():
                        raise RuntimeError(f"Hero development route disappeared: {system}")
                    button.click()
                    page.wait_for_timeout(180)
                    shot(HERO_NAMES.get(system, f"hero-{system}"), ".nlh-root")

                # D03 uses the native Save v5 equipment transaction inside the
                # hero screen. Comparison is a disposable preview and must not
                # mutate or save game state.
                page.locator('.nav[data-tab="heroes"]').click()
                page.wait_for_timeout(220)
                page.locator('.nlh-system-button[data-nlh-target="equipment"]').click()
                page.wait_for_timeout(220)
                if not page.locator('[data-nl-hero-equipment] [data-nli-hero-loadout]').count():
                    raise RuntimeError("D03 hero equipment workbench is missing")
                before_preview = page.evaluate("JSON.stringify(window.__P2_QA__?.getGame?.()||{})")
                preview = page.locator('[data-nl-hero-equipment] [data-nli-preview]').first
                if not preview.count():
                    raise RuntimeError("D03 has no compatible owned equipment to compare")
                preview.click()
                page.wait_for_timeout(100)
                after_preview = page.evaluate("JSON.stringify(window.__P2_QA__?.getGame?.()||{})")
                comparison = page.locator('[data-nl-hero-equipment] .nli-comparison .nli-compare-grid')
                if before_preview != after_preview or not comparison.count():
                    raise RuntimeError("D03 comparison either changed Save state or omitted stat deltas")
                shot("13-trang-bi-tuong-so-sanh", ".nli-comparison")
                equip = page.locator('[data-nl-hero-equipment] [data-nli-action="equip"]:not([disabled])').first
                if not equip.count():
                    raise RuntimeError("D03 has no eligible owned item for native equip smoke")
                uid = equip.get_attribute("data-uid")
                equip.click()
                page.wait_for_timeout(200)
                settled = page.evaluate("""uid => {
                    const game=window.__P2_QA__?.getGame?.();
                    const assigned=Object.values(game?.gear||{}).some(slots=>Object.values(slots||{}).some(value=>String(value)===uid));
                    return {assigned,saveVersion:game?.version};
                }""", uid)
                if not settled.get("assigned") or settled.get("saveVersion") != 5:
                    raise RuntimeError(f"D03 native equip did not settle under Save v5: {settled}")
                shot("13-trang-bi-tuong-sau-trang-bi", "[data-nl-hero-equipment] [data-nli-action=unequip]")
                screens[-1]["nativeEquip"] = settled

                page.locator('.nav[data-tab="equipment"]').click()
                page.wait_for_timeout(250)
                chooser = page.locator("#nl-screen-select")
                inventory_option = chooser.locator("option").evaluate_all(
                    "els => els.find(el => /kho vật phẩm/i.test(el.textContent || ''))?.value || null"
                )
                if inventory_option is not None:
                    chooser.select_option(inventory_option)
                    page.wait_for_timeout(200)
                    shot("28-kho-vat-pham")

                page.locator('.nav[data-tab="city"]').click()
                page.wait_for_timeout(260)
                buildings = page.locator(".city-visual .building[data-focus-building]")
                if not buildings.count():
                    raise RuntimeError("City scene has no native building hotspots")
                buildings.first.click()
                page.wait_for_timeout(220)
                shot("29-popup-cong-trinh", "#detail-building")

                # Record the battle separately, not the preceding navigation montage.
                page.close()
                video_context = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1,
                    record_video_dir=str(output.parent / "video"), record_video_size={"width": 1280, "height": 720})
                page = video_context.new_page()
                page.add_init_script("window.__P2_ENABLE_QA__=true;")
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.goto(url, wait_until="domcontentloaded", timeout=180000)
                page.wait_for_timeout(450)
                battle = page.evaluate("""() => {
                  const q=window.__P2_QA__;
                  if(!q)return {ready:false};
                  const game=q.getGame(),hero=game.roster[0];
                  game.grain=Math.max(game.grain,1000);
                  game.slots=[hero,null,null,null,null,null,null,null,null];
                  q.setGame(game);
                  q.beginBattle(1,'campaign');
                  const state=q.debugBattle();
                  return {ready:true,opened:!!state,players:state?.p?.length||0,enemies:state?.e?.length||0,saveVersion:q.getGame().version};
                }""")
                if not battle.get("opened") or battle.get("saveVersion") != 5 or not battle.get("enemies"):
                    raise RuntimeError(f"Native P2 battle did not start with Save v5: {battle}")
                page.wait_for_timeout(750)
                shot("30-chien-dau-dang-dien-ra", ".nl-premium-battle .battle-canvas-wrap canvas")
                screens[-1]["battle"] = battle
                page.wait_for_timeout(12000)
                video = page.video
                video_context.close()
                if video is None:
                    raise RuntimeError("Battle video was not recorded")
                video_path = Path(video.path())
                target = output.parent / "video" / "battle-runtime-1280x720.webm"
                video_path.replace(target)
                screens[-1]["video"] = str(target.relative_to(output.parent))
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    if errors:
        raise RuntimeError("JavaScript runtime errors: " + " | ".join(errors))
    return screens


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--html", type=Path, default=Path("index.html"))
    parser.add_argument("--out", type=Path, default=Path("qa/e-ui-runtime"))
    parser.add_argument("--executable", default=None)
    args = parser.parse_args()
    html = args.html.resolve()
    if not html.is_file():
        raise SystemExit(f"Canonical game HTML not found: {html}")
    args.out.mkdir(parents=True, exist_ok=True)
    png = args.out / "png"
    jpg = args.out / "jpg"
    png.mkdir(exist_ok=True)
    jpg.mkdir(exist_ok=True)

    run = [sys.executable, str(Path(__file__).with_name("nl_review_screenshots.py")),
           "--html", str(html), "--out", str(png)]
    if args.executable:
        run.extend(["--executable", args.executable])
    subprocess.run(run, check=True)
    results_path = png / "results.json"
    results = json.loads(results_path.read_text(encoding="utf-8"))
    if results.get("status") != "PASS" or len(results.get("screens", [])) != 15:
        raise RuntimeError("Desktop main-screen runtime review failed")
    for row in results["screens"]:
        row["image"] = MAIN_NAMES.get(row["screen"], row["screen"]) + ".png"
        old = png / f"1280x720_{row['screen']}.png"
        new = png / row["image"]
        if old.exists() and old != new:
            old.rename(new)
    extra = capture_extras(html, png, args.executable)
    results["runtimeSubscreens"] = extra
    results["sourceCommit"] = subprocess.run(["git", "rev-parse", "HEAD"], check=True, capture_output=True, text=True).stdout.strip()
    results["canonicalHtmlSha256"] = sha256(html)
    results["viewport"] = {"width": 1280, "height": 720}
    results_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    manifest = {
        "sourceCommit": results["sourceCommit"],
        "canonicalHtml": html.name,
        "canonicalHtmlBytes": html.stat().st_size,
        "canonicalHtmlSha256": results["canonicalHtmlSha256"],
        "viewport": {"width": 1280, "height": 720},
        "rendering": "Chromium runtime, offline canonical single-file game",
        "mainScreenCount": len(results["screens"]),
        "subscreenCount": len(extra),
        "saveVersion": 5,
        "screens": [],
        "battleVideo": {"file": "video/battle-runtime-1280x720.webm",
                        "sha256": sha256(args.out / "video" / "battle-runtime-1280x720.webm")},
    }
    for source in sorted(png.glob("*.png")):
        with Image.open(source) as image:
            if image.size != (1280, 720):
                raise RuntimeError(f"Unexpected screenshot dimensions {source.name}: {image.size}")
            rgb = image.convert("RGB")
            dest = jpg / f"{source.stem}.jpg"
            rgb.save(dest, "JPEG", quality=88, optimize=True, progressive=True, subsampling=0)
            manifest["screens"].append({
                "file": dest.name,
                "sourcePng": source.name,
                "width": 1280,
                "height": 720,
                "jpgBytes": dest.stat().st_size,
                "jpgSha256": sha256(dest),
                "pngSha256": sha256(source),
            })
    (args.out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": "PASS", "sourceCommit": manifest["sourceCommit"],
                      "htmlSha256": manifest["canonicalHtmlSha256"],
                      "mainScreens": manifest["mainScreenCount"],
                      "subscreens": manifest["subscreenCount"],
                      "jpgScreens": len(manifest["screens"])}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
