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
TARGET = "nl_city_hall"

def visible(page, selector):
    el = page.locator(selector).first
    if el.is_visible():
        return el
    if "[data-nl-city-kind=" in selector:
        manage = page.locator('[data-city-ux-route="buildings"]:visible').first
        if manage.count():
            manage.click()
            el.wait_for(state="visible", timeout=8000)
            return el
    if ".city-visual" in selector:
        back = page.locator('[data-city-ux-back]:visible').first
        if not back.count():
            back = page.locator('#detail-building [data-rc-world-open-map]:visible').first
        if back.count():
            back.click()
            el.wait_for(state="visible",timeout=8000)
            return el
    raise AssertionError("No visible runtime control through native city routes: " + selector)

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
        assert scene["ready"] and (scene["width"],scene["height"]) == (1672,941)
        hotspots=page.locator(".city-visual [data-e04-hotspot]")
        assert hotspots.count() == len(scene["buildings"]) == 11, "Eleven painted building zones"
        assert page.evaluate("""()=>[...document.querySelectorAll('.city-visual [data-e04-hotspot]')].every(n=>{
          const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
          return hit?.closest('[data-focus-building]')===n && (!n.querySelector('.symbol')||getComputedStyle(n.querySelector('.symbol')).display==='none') && !!n.querySelector('.e04-glow i');
        })"""), "All native hotspots individually clickable; no overlaid building sprites"
        assert not page.locator(".e04-iso-ground").count(), "No procedural terrain overlay"
        page.locator(".city-visual").scroll_into_view_if_needed()
        guide = page.locator('#nl-player-guide.nlux-guide-compact footer button').first
        guide.wait_for(state="visible",timeout=8000)
        assert guide.evaluate("""el=>{const r=el.getBoundingClientRect(),v=document.getElementById('view').getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>0&&r.height>=28&&r.top>=v.top&&r.bottom<=v.bottom+1&&el.contains(hit)}"""), "Native guide CTA fits and receives input"
        frames = [capture(page, "01-overview")]
        game = page.evaluate("window.__P2_QA__.getGame()")
        game.update({"silver":100000,"grain":50000,"iron":20000})
        page.evaluate("g=>window.__P2_QA__.setGame(g)", game)
        page.locator('.nav[data-tab="city"]').click()
        tile = '[data-nl-city-kind="select"][data-nl-city-id="' + TARGET + '"]'
        page.locator('[data-focus-building="palace"]').click()
        page.wait_for_function("window.__NL_E04_CITY_QA__.state('palace')==='selected'")
        page.wait_for_function("()=>{const n=document.querySelector('[data-focus-building=palace] .e04-glow');return n && Number(getComputedStyle(n).opacity)>.9}")
        frames.append(capture(page,"02-selected"))
        visible(page, tile).click()
        state(page,"selected")
        button = visible(page, '[data-nl-city-kind="build"][data-nl-city-id="' + TARGET + '"]')
        assert button.is_enabled()
        button.click()
        state(page,"building")
        job = page.evaluate("window.__P2_QA__.getGame().nlCity.construction")
        assert job and job["id"] == TARGET
        frames.append(capture(page,"03-construction"))
        visible(page, ".city-visual [data-focus-building=palace]")
        page.wait_for_function("()=>document.querySelector('[data-focus-building=palace][data-e04-city-state=building] .e04-glow')",timeout=15000)
        capture(page,"03b-map-construction")
        page.wait_for_function("()=>window.__NL_E04_CITY_QA__.state('palace')==='complete' && !!document.querySelector('[data-focus-building=palace][data-e04-city-state=complete] .e04-glow')",timeout=90000)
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
