#!/usr/bin/env python3
"""Verify the original city scene is embedded offline and retains live buildings."""
from __future__ import annotations

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

from nl_native_pve_a1_browser import STUB

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa"
errors: list[str] = []


def open_city_page(browser, width: int):
    page = browser.new_page(viewport={"width": width, "height": 720 if width > 600 else 844})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(STUB.replace("__NL_STORE__", "{}").removeprefix("<script>").removesuffix("</script>"))
    base_url = os.environ.get("NL_BROWSER_HTTP_BASE")
    target = f"{base_url.rstrip('/')}/index.html" if base_url else (ROOT / "index.html").as_uri()
    page.goto(target, wait_until="domcontentloaded", timeout=180000)
    return page


def read_scene(page):
    return page.evaluate("""async()=>{
      const q=window.__NL_CITY_ART_QA__,view=document.querySelector('.city-visual');
      const css=q?.background()||'',match=css.match(/url\\([\"']?(data:image\\/webp;base64,[^\"')]+)[\"']?\\)/);
      const iso=view.querySelector('.e04-iso-ground');
      if(!match&&!iso)return {ready:false,cssReady:q?.cssReady()||false};
      const image=new Image();if(match&&!iso){image.src=match[1];await image.decode();}
      const iw=iso?1280:image.naturalWidth,ih=iso?720:image.naturalHeight;
      const box=view.getBoundingClientRect(),scale=Math.min(box.width/iw,box.height/ih),paintWidth=iw*scale,paintHeight=ih*scale;
      const paintedBox={left:box.left+(box.width-paintWidth)/2,top:box.top+(box.height-paintHeight)/2,
        right:box.left+(box.width+paintWidth)/2,bottom:box.top+(box.height+paintHeight)/2};
      return {ready:true,cssReady:q.cssReady(),source:iso?'E04-ISO-NATIVE-TERRAIN':q.source,width:iw,height:ih,nativeTerrain:!!iso,terrainCells:iso?.querySelectorAll('[data-e04-cell]').length||0,backgroundRemoved:css==='none',sourceBuildings:q.sourceBuildings?.()||[],
        modular:window.__NL_E04_CITY_QA__?.isActive()||false,modularSprites:window.__NL_E04_CITY_QA__?.spriteIds()||[],
        label:view.querySelector('.p4-tag')?.textContent,
        buildings:[...view.querySelectorAll('[data-focus-building]')].map(button=>button.dataset.focusBuilding),
        buildingBoxes:[...view.querySelectorAll('[data-focus-building]')].map(button=>button.getBoundingClientRect().toJSON()),
        buildingCenters:[...view.querySelectorAll('[data-focus-building]')].map(button=>{const r=button.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}),
        paintedBox,
        backgroundSize:getComputedStyle(view).backgroundSize,
        box:box.toJSON(),pageWidth:document.documentElement.clientWidth,
        pageScrollWidth:document.documentElement.scrollWidth};
    }""")


def check(name: str, passed: bool) -> None:
    print(("PASS " if passed else "FAIL ") + name, flush=True)
    assert passed, name


def background_fully_contained(value: str) -> bool:
    """Check each computed background layer (Chromium may serialize a list)."""
    layers = [layer.strip() for layer in value.split(",")]
    return bool(layers) and all(layer == "contain" for layer in layers)


def buildings_follow_painted_map(scene: dict) -> bool:
    box = scene["paintedBox"]
    return all(box["left"] - 1 <= point["x"] <= box["right"] + 1 and
               box["top"] - 1 <= point["y"] <= box["bottom"] + 1
               for point in scene["buildingCenters"])


def building_controls_do_not_overlap(scene: dict) -> bool:
    boxes = scene["buildingBoxes"]
    for i, first in enumerate(boxes):
        for second in boxes[i + 1:]:
            separated = (first["right"] <= second["left"] + 1 or
                         second["right"] <= first["left"] + 1 or
                         first["bottom"] <= second["top"] + 1 or
                         second["bottom"] <= first["top"] + 1)
            if not separated:
                return False
    return True


def main() -> None:
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=(os.environ.get("CHROMIUM_BIN") or
                             ("/usr/bin/chromium" if Path("/usr/bin/chromium").exists() else None)),
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        desktop = open_city_page(browser, 1280)
        scene = read_scene(desktop)
        expected_source = "MatrixHan/WLY2" if os.environ.get("NL_WLY2_ENV_PACK") else "image_gen.imagegen"
        dims=(1280,720) if scene["modular"] else ((2000,1328) if expected_source=="MatrixHan/WLY2" else (1400,788))
        check("E04 modular city active with 45 independently embedded sprites", scene["modular"] and len(scene["modularSprites"])==45)
        check("native offline terrain replaces old painted background",
              scene["ready"] and scene["cssReady"] and scene["nativeTerrain"] and scene["terrainCells"]==196 and scene["backgroundRemoved"] and scene["source"]=="E04-ISO-NATIVE-TERRAIN" and
              (scene["width"],scene["height"])==dims)
        if expected_source=="MatrixHan/WLY2":
            check("seven source building art bindings",len(scene["sourceBuildings"])==7)
        check("city scene retains all seven interactive buildings and updated art credit",
              {"palace","farm","market","mine","barracks","academy","tavern"}.issubset(set(scene["buildings"])) and
              scene["label"] == "THÀNH TRÌ · CẢNH THÀNH V1")
        check("desktop building controls align with the visible painting",buildings_follow_painted_map(scene))
        check("desktop building controls stay individually clickable",building_controls_do_not_overlap(scene))
        if expected_source=="MatrixHan/WLY2" or scene["modular"]:
            check("desktop source city map fully visible",background_fully_contained(scene["backgroundSize"]))
        desktop.locator(".city-visual").scroll_into_view_if_needed()
        desktop.screenshot(path=str(OUT / "nl-city-art-desktop.png"), full_page=False)
        desktop.locator('[data-focus-building="palace"]').click()
        desktop.wait_for_function("window.__NL_E04_CITY_QA__?.state(\"palace\") === \"selected\"")
        check("native palace click activates E04 selection VFX", desktop.evaluate("window.__NL_E04_CITY_QA__.state(\"palace\") === \"selected\""))
        check("capital building opens its real management detail",desktop.locator("#detail-building").is_visible() and
              "Thành Chính" in desktop.locator("#detail-building").inner_text())

        mobile = open_city_page(browser, 390)
        small = read_scene(mobile)
        check("390px mobile keeps the painted city and every building inside the viewport",
              small["ready"] and {"palace","farm","market","mine","barracks","academy","tavern"}.issubset(set(small["buildings"])) and
              small["box"]["left"] >= 0 and
              small["box"]["right"] <= small["pageWidth"] + 1 and small["pageScrollWidth"] <= small["pageWidth"] + 1)
        check("390px mobile building controls align with the visible painting",buildings_follow_painted_map(small))
        check("390px mobile building controls stay individually clickable",building_controls_do_not_overlap(small))
        if expected_source=="MatrixHan/WLY2":
            check("mobile source city map fully visible",background_fully_contained(small["backgroundSize"]))
            check("mobile building buttons stay inside scene",all(b["left"]>=small["box"]["left"]-1 and b["right"]<=small["box"]["right"]+1 and b["top"]>=small["box"]["top"]-1 and b["bottom"]<=small["box"]["bottom"]+1 for b in small["buildingBoxes"]))
        mobile.locator(".city-visual").scroll_into_view_if_needed()
        mobile.screenshot(path=str(OUT / "nl-city-art-mobile.png"), full_page=False)
        check("no browser runtime errors", not errors)
        browser.close()


if __name__ == "__main__":
    main()
