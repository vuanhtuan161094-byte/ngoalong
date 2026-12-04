#!/usr/bin/env python3
"""Four real E04 city states from one canonical offline build; disposable QA save only."""
from pathlib import Path
import json
import os
import subprocess
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from nl_city_art_browser import open_city_page, errors, read_scene, building_controls_do_not_overlap

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa" / "e04-city-final"
TARGET = "nl_city_ironworks"

def visible(page, selector):
    el = page.locator(selector).first
    if el.is_visible():
        return el
    chooser = page.locator("#nl-screen-select")
    if chooser.count():
        for opt in chooser.locator("option").all():
            value = opt.get_attribute("value")
            if value is None:
                continue
            chooser.select_option(value)
            page.wait_for_timeout(80)
            if el.is_visible():
                return el
    raise AssertionError("No visible runtime control: " + selector)

def state(page, value):
    page.wait_for_function(
        "([id,s])=>window.__NL_E04_CITY_QA__?.state(id)===s && !!document.querySelector('[data-nl-city-id=\"'+id+'\"][data-e04-city-state=\"'+s+'\"]')",
        arg=[TARGET,value], timeout=90000)

def capture(page, name):
    path = OUT / (name + ".png")
    page.screenshot(path=str(path), animations="allow", timeout=10000)
    return path

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--no-sandbox","--disable-dev-shm-usage"])
        page = open_city_page(browser, 1280)
        scene = read_scene(page)
        # Always retain the actual overview for visual diagnosis even if geometry gates fail.
        capture(page, "00-diagnostic-overview")
        assert scene["modular"] and len(scene["modularSprites"]) == 45
        assert building_controls_do_not_overlap(scene), ("City hitbox overlap", list(zip(scene["buildings"],scene["buildingBoxes"])))
        plots = page.locator(".city-visual [data-e04-plot]")
        assert plots.count() == len(scene["buildings"]), "Every native building must have one plot"
        assert page.locator(".e04-iso-ground [data-e04-cell]").count() == 196, "Continuous 14x14 ground grid"
        geometry = page.evaluate("""()=>{
          const board=document.querySelector('.e04-iso-ground'),r=board.getBoundingClientRect();
          const sx=r.width/1280,sy=r.height/720;
          return [...document.querySelectorAll('.city-visual [data-e04-plot]')].map(n=>{
            const id=n.dataset.focusBuilding,foot=n.dataset.e04Footprint.split('x').map(Number);
            const symbol=n.querySelector('.symbol').getBoundingClientRect(),box=n.getBoundingClientRect();
            const expectedX=r.left+Number(n.dataset.e04FootX)*sx,expectedY=r.top+Number(n.dataset.e04FootY)*sy;
            const hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
            return {id,foot,owned:board.querySelectorAll('[data-e04-cell-owner="'+id+'"]').length,
              anchorError:Math.max(Math.abs((symbol.left+symbol.right)/2-expectedX),Math.abs(symbol.bottom-expectedY)),
              clickable:hit?.closest('[data-focus-building]')===n};
          });
        }""")
        for item in geometry:
            assert item["owned"] == item["foot"][0]*item["foot"][1], item
            assert item["anchorError"] <= 3, item
            assert item["clickable"], item
        page.locator(".city-visual").scroll_into_view_if_needed()
        frames = [capture(page, "01-overview")]
        game = page.evaluate("window.__P2_QA__.getGame()")
        game.update({"silver":100000,"grain":50000,"iron":20000})
        page.evaluate("g=>window.__P2_QA__.setGame(g)", game)
        page.locator('.nav[data-tab="city"]').click()
        tile = '[data-nl-city-kind="select"][data-nl-city-id="' + TARGET + '"]'
        visible(page, tile).click()
        state(page,"selected")
        frames.append(capture(page,"02-selected"))
        button = visible(page, '[data-nl-city-kind="build"][data-nl-city-id="' + TARGET + '"]')
        assert button.is_enabled()
        button.click()
        state(page,"building")
        job = page.evaluate("window.__P2_QA__.getGame().nlCity.construction")
        assert job and job["id"] == TARGET
        frames.append(capture(page,"03-construction"))
        state(page,"complete")
        frames.append(capture(page,"04-completion"))
        after = page.evaluate("window.__P2_QA__.getGame()")
        assert after["version"] == 5 and after["nlCity"]["levels"][TARGET] == job["targetLevel"]
        assert not after["nlCity"].get("construction")
        assert not errors, errors
        browser.close()
    sheet = Image.new("RGB",(2560,1440))
    for i, path in enumerate(frames):
        with Image.open(path) as image:
            assert image.size == (1280,720)
            sheet.paste(image.convert("RGB"),((i%2)*1280,(i//2)*720))
    sheet.save(OUT/"E04-city-runtime-4up.jpg",quality=94,subsampling=0)
    (OUT/"manifest.json").write_text(json.dumps({
        "sha":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
        "viewport":[1280,720],"source":"canonical runtime","target":TARGET,
        "frames":[p.name for p in frames],"saveVersion":5,
        "ambientCount":len(scene.get("ambient",[])) if "ambient" in scene else None,
        "job":job,"completionLevel":after["nlCity"]["levels"][TARGET],
        "pageErrors":errors},ensure_ascii=False,indent=2),encoding="utf-8")

if __name__ == "__main__":
    main()
