#!/usr/bin/env python3
"""Build a desktop-only runtime screenshot bundle with exact source/build hashes."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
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
E04_SOURCE_BY_ID = {
    "A01": "01-thanh-tri.png",
    "A02": "06-doanh-trai.png",
    "A03": "A03-thanh-chinh.png",
    "A04": "A04-nong-trai.png",
    "A05": "A05-cho.png",
    "A06": "A06-mo.png",
    "A07": "A07-hoc-vien.png",
    "A08": "02-tuu-quan.png",
    "B01": "02-tuu-quan.png",
    "B02": "03-vo-tuong.png",
    "B03": "03-vo-tuong.png",
    "B04": "B04-tuong-chua-so-huu.png",
    "B05": "B05-chien-phap.png",
    "B06": "B06-ket-qua-chieu-mo.png",
    "C01": "04-huan-luyen.png",
    "C02": "05-giac-ngo.png",
    "C03": "07-binh-chung.png",
    "C04": "08-thong-soai.png",
    "C05": "26-thuong-phat-trien.png",
    "D01": "09-trang-bi.png",
    "D02": "28-kho-vat-pham.png",
    "D03": "13-trang-bi-tuong-sau-trang-bi.png",
    "D04": "D04-cuong-hoa.png",
    "D05": "10-vu-khi-dac-biet.png",
    "D06": "11-an-ke-thua.png",
    "D07": "12-menh-cach.png",
    "E01": "16-bay-tran.png",
    "E02": "25-tran-phap-tuong.png",
    "E03": "30-chien-dau-dang-dien-ra.png",
    "E04": "31-ket-qua-chien-dau.png",
    "E05": "32-replay-chien-dau.png",
    "F01": "17-chinh-phat.png",
    "F02": "F02-chon-ai.png",
    "F03": "19-ban-do-the-gioi.png",
    "F04": "14-thap-thi-luyen.png",
    "F05": "15-dau-truong.png",
    "G01": "18-khoa-ky.png",
    "G02": "21-quoc-gia.png",
    "G03": "20-nhiem-vu.png",
    "G04": "33-chien-bao-sau-tran.png",
    "G05": "23-nhat-ky.png",
    "G06": "24-cai-dat.png",
    "G07": "G07-menu-tong.png",
}
E04_MANUAL_REVIEW = {
    "A01": "Inspected at 1280×720: city panorama, top resources, command rail, mission controls, and full scene bounds are visible.",
    "B03": "Inspected at 1280×720: exact owned portrait, profile data, skills, and native hero actions remain in the redesigned shell.",
    "D03": "Inspected at 1280×720: exact hero portrait, all seven gear positions, inventory cards, comparison, and equip controls are visible.",
    "E03": "Inspected at 1280×720 during an active Native P2 battle; battlefield, troops, status bars, and combat log are visible.",
    "G04": "Inspected at 1280×720 with a real Save v5 battle report; replay list, cinematic preview, and native replay action are present.",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def create_e04_runtime_images(png: Path) -> None:
    """Give each locked E04 screen ID a named image from its real runtime state."""
    if len(E04_SOURCE_BY_ID) != 43:
        raise RuntimeError(f"E04 map must cover 43 IDs, got {len(E04_SOURCE_BY_ID)}")
    for screen_id, source_name in E04_SOURCE_BY_ID.items():
        source = png / source_name
        if not source.is_file():
            raise RuntimeError(f"E04 {screen_id} screenshot source was not captured: {source_name}")
        with Image.open(source) as image:
            if image.size != (1280, 720):
                raise RuntimeError(f"E04 {screen_id} source has unexpected size: {image.size}")
        destination = png / f"{screen_id}-runtime.png"
        if source.resolve() != destination.resolve():
            destination.write_bytes(source.read_bytes())


def create_e04_comparisons(repo: Path, output: Path, jpg: Path) -> list[dict]:
    index_path = repo / "docs/ui-studio/e04-design-lock/screen-index.json"
    index = json.loads(index_path.read_text(encoding="utf-8"))
    titles = {row["id"]: row["title"] for row in index["screens"]}
    comparisons = output / "comparisons"
    comparisons.mkdir(parents=True, exist_ok=True)
    records = []
    for screen_id, source_name in E04_SOURCE_BY_ID.items():
        runtime = jpg / f"{screen_id}-runtime.jpg"
        if not runtime.is_file():
            raise RuntimeError(f"E04 runtime JPEG missing: {runtime.name}")
        reference = repo / "docs/ui-studio/e04-design-lock/mockups" / f"{screen_id}.png"
        comparison_name = None
        if reference.is_file():
            with Image.open(reference) as ref_image, Image.open(runtime) as runtime_image:
                if ref_image.size != (1280, 720) or runtime_image.size != (1280, 720):
                    raise RuntimeError(f"E04 comparison dimensions are invalid for {screen_id}")
                pair = Image.new("RGB", (1280, 1440), "#21131f")
                pair.paste(ref_image.convert("RGB"), (0, 0))
                pair.paste(runtime_image.convert("RGB"), (0, 720))
                comparison = comparisons / f"{screen_id}-mockup-vs-runtime.jpg"
                pair.save(comparison, "JPEG", quality=84, optimize=True, progressive=True, subsampling=0)
                comparison_name = str(comparison.relative_to(output))
        records.append({
            "id": screen_id,
            "title": titles.get(screen_id, screen_id),
            "runtimeImage": str(runtime.relative_to(output)),
            "runtimeSource": source_name,
            "referenceImage": f"docs/ui-studio/e04-design-lock/mockups/{screen_id}.png" if reference.is_file() else None,
            "comparisonImage": comparison_name,
            "sharedOwnerNote": "A08 and B01 intentionally use the same native tavern owner." if screen_id in {"A08", "B01"} else None,
            "status": "VISUALLY REVIEWED" if screen_id in E04_MANUAL_REVIEW else "NOT VISUALLY VERIFIED",
            "reviewNote": E04_MANUAL_REVIEW.get(screen_id, "Runtime capture only; manual evaluation for this screen is pending."),
        })
    return records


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
                video_dir = output.parent / "video"
                viewport = {"width": 1280, "height": 720}
                flow_context = browser.new_context(viewport=viewport, device_scale_factor=1,
                    record_video_dir=str(video_dir), record_video_size=viewport)
                page = flow_context.new_page()
                page.add_init_script("window.__P2_ENABLE_QA__=true;")
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.goto(url, wait_until="domcontentloaded", timeout=180000)
                page.wait_for_timeout(450)

                def navigate(tab: str) -> None:
                    dock = page.locator(f'#rc-bottom-dock .nav[data-tab="{tab}"]')
                    if dock.count() and dock.is_visible():
                        dock.click(timeout=5000)
                    else:
                        menu = page.locator('#rc-global-menu')
                        if menu.get_attribute('aria-hidden') != 'false':
                            page.locator('#rc-open-menu').click(timeout=5000)
                        page.locator(f'#rc-global-menu .nav[data-tab="{tab}"]').click(timeout=5000)
                    page.wait_for_timeout(220)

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

                # E01: actual deployment route, exact native slots and portraits.
                # Rendering and sprite probes are read-only; no fake full roster.
                navigate("formation")
                deployment=page.locator('.nl-command-deployment[data-e01-premium]')
                deployment.wait_for(state='visible',timeout=15000)
                page.wait_for_function("""()=>{const root=document.querySelector('[data-e01-premium]');
                  return !!root&&window.__NL_ART_D2_QA__?.premium48Ready()&&[...root.querySelectorAll('canvas[data-e01-appearance]')].every(c=>{
                    const expected=__NL_ART_D2_QA__.premium48Resolve(JSON.parse(c.dataset.e01Appearance));
                    return !expected||(c.dataset.e01Model===expected&&Number(c.dataset.e01Painted)===(c.dataset.warTroopShowcase==='1'?1:9)&&(c.dataset.warTroopShowcase!=='1'||(c.dataset.warShowcaseReady==='1'&&!!c.dataset.warShowcaseSource&&['original-chibi','premium48'].includes(c.dataset.e01ArtSource))));
                  });}""",timeout=30000)
                e01=deployment.evaluate("""root=>{
                  const g=__P2_QA__.getGame(),board=root.querySelector('.nl-deploy-grid'),r=board.getBoundingClientRect();
                  const slots=[...board.querySelectorAll('[data-slot]')],roster=[...root.querySelectorAll('[data-choose-hero]')];
                  const validPortrait=(node,id)=>{const expected=window.__NL_HERO_PORTRAIT__(id),img=node.querySelector('img[data-hero-id]');
                    return expected?!!img&&img.dataset.heroId===id&&img.getAttribute('src')===expected:!img;};
                  const mods=[...root.querySelectorAll('[data-e01-mod]')];
                  return {save:g.version,count:g.slots.filter(Boolean).length,slots:slots.map(s=>{
                    const i=Number(s.dataset.slot),id=g.slots[i],b=s.getBoundingClientRect(),c=s.querySelector('canvas[data-e01-appearance]');
                    const expected=c?__NL_ART_D2_QA__.premium48Resolve(JSON.parse(c.dataset.e01Appearance)):null;
                    return {i,id:id||null,fit:b.width>0&&b.height>0&&b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1,
                      portrait:!id||validPortrait(s,id),preview:!id||!!c&&c.dataset.e01Hero===id&&(!expected||(c.dataset.e01Model===expected&&Number(c.dataset.e01Painted)===(c.dataset.warTroopShowcase==='1'?1:9)&&(c.dataset.warTroopShowcase!=='1'||(c.dataset.warShowcaseReady==='1'&&!!c.dataset.warShowcaseSource&&['original-chibi','premium48'].includes(c.dataset.e01ArtSource)))))};
                  }),roster:roster.length,rosterExact:roster.every(s=>g.roster.includes(s.dataset.chooseHero)&&validPortrait(s,s.dataset.chooseHero)&&s.dataset.e01Deployed===(g.slots.includes(s.dataset.chooseHero)?'1':'0')),
                  mini:[...root.querySelectorAll('[data-e01-mini-slot]')].every(s=>s.dataset.occupied===(g.slots[Number(s.dataset.e01MiniSlot)]?'1':'0')),
                  mods:mods.map(s=>({key:s.dataset.e01Mod,value:Number(s.dataset.value)})),miniCount:root.querySelectorAll('[data-e01-mini-slot]').length,
                  grid:[getComputedStyle(board).gridTemplateColumns.split(' ').length,getComputedStyle(board).gridTemplateRows.split(' ').length],
                  nativeChoice:root.querySelectorAll('[data-nl-command-formation]').length};
                }""")
                print("E01_R1_NATIVE_FORMATION "+json.dumps(e01,ensure_ascii=False),flush=True)
                if not (e01["save"]==5 and e01["count"]<=5 and e01["grid"]==[3,3]
                        and sorted(s["i"] for s in e01["slots"])==list(range(9))
                        and all(s["fit"] and s["portrait"] and s["preview"] for s in e01["slots"])
                        and e01["roster"]>0 and e01["rosterExact"] and e01["miniCount"]==9
                        and e01["mini"] and e01["nativeChoice"]==1 and all(isinstance(m["value"],(int,float)) for m in e01["mods"])):
                    raise RuntimeError("E01 native slots/portrait/preview/layout: "+str(e01))
                rebuild_layout=deployment.evaluate("""root=>{const r=root.getBoundingClientRect(),a=root.querySelector('.nl-deploy-command').getBoundingClientRect(),b=root.querySelector('.nl-deployment-field').getBoundingClientRect(),c=root.querySelector('.e01-formation-info').getBoundingClientRect();return root.dataset.warRoom==='1'&&a.top>=b.bottom-1&&Math.abs(a.left-b.left)<=2&&Math.abs(a.right-b.right)<=2&&b.right<=c.left+1&&a.left>=r.left-1&&a.bottom<=r.bottom+1&&c.right<=r.right+1&&c.bottom<=r.bottom+1&&!!root.querySelector('[data-nlux-roster-search]')&&!!root.querySelector('[data-nlux-selected-intel]');}""")
                if not rebuild_layout:
                    raise RuntimeError("NUX01 native command workspace geometry")
                mini_fit=deployment.locator('.e01-formation-info').evaluate("""root=>{const r=root.getBoundingClientRect();return [...root.querySelectorAll('[data-e01-mini-slot]')].every(x=>{const b=x.getBoundingClientRect();return b.width>0&&b.height>0&&b.top>=r.top&&b.bottom<=r.bottom+1;});}""")
                if not mini_fit:
                    raise RuntimeError('BUX01 formation preview is clipped inside left panel')
                shot("E01-R1-native-formation","[data-e01-premium]")
                # Formation visual chooser: verify selection alone does not move units.
                war_before=page.evaluate("()=>__P2_QA__.getGame()")
                deployment.locator('[data-war-plans]').click()
                dialog=page.locator('.war-plan-dialog[open]')
                dialog.wait_for(state='visible')
                plan_cards=dialog.locator('[data-war-plan-id]')
                assert plan_cards.count()==29, 'Exact GDR10 preset catalogue'
                alternate=plan_cards.first
                plan_id=alternate.get_attribute('data-war-plan-id')
                alternate.click()
                assert dialog.locator('.war-plan-preview').get_attribute('data-war-preview-id')==plan_id
                assert page.evaluate("()=>__P2_QA__.getGame().slots")==war_before['slots']
                assert page.evaluate("()=>__P2_QA__.getGame().formation")==war_before['formation']
                dialog.locator('[data-war-apply-plan]').click()
                assert page.evaluate("()=>__P2_QA__.getGame().p3PresetId")==plan_id
                assert page.evaluate("()=>__P2_QA__.getGame().slots")==war_before['slots']
                page.evaluate("g=>__P2_QA__.setGame(g)",war_before)
                deployment.wait_for(state='visible')
                # BUX01: native click path, not direct QA formation mutation.
                before_bux=page.evaluate("() => __P2_QA__.getGame()")
                before_slots=before_bux["slots"]
                occupied=[i for i,id in enumerate(before_slots) if id]
                empty=[i for i,id in enumerate(before_slots) if not id]
                if len(occupied)>=2 and empty:
                    a,b=occupied[:2]
                    deployment.locator(f'[data-slot="{a}"]').click()
                    deployment.locator(f'[data-slot="{b}"]').click()
                    swapped=page.evaluate("() => __P2_QA__.getGame().slots")
                    expected=list(before_slots);expected[a],expected[b]=expected[b],expected[a]
                    if swapped!=expected:
                        raise RuntimeError("BUX01 native swap lost or changed deployed hero")
                    deployment.locator(f'[data-slot="{a}"]').click()
                    deployment.locator('[data-bux-remove]').click()
                    removed=page.evaluate("() => __P2_QA__.getGame().slots")
                    if removed[a] or sum(bool(x) for x in removed)!=len(occupied)-1:
                        raise RuntimeError("BUX01 native remove failed")
                    family=deployment.locator('[data-nl-command-formation]')
                    choices=family.locator('option').evaluate_all("(els)=>els.map(e=>e.value)")
                    different=next(x for x in choices if x!=before_bux["formation"])
                    family.select_option(different)
                    changed=page.evaluate("() => __P2_QA__.getGame()")
                    if changed["formation"]!=different or changed["slots"]!=removed:
                        raise RuntimeError("BUX01 family selection silently rearranged heroes")
                    deployment.locator('[data-bux-arrange]').click()
                    arranged=page.evaluate("() => __P2_QA__.getGame()")
                    if sorted(x for x in arranged["slots"] if x)!=sorted(x for x in removed if x):
                        raise RuntimeError("BUX01 preset added reserve or lost deployed hero")
                    print("BUX01_NATIVE_SWAP_REMOVE_FAMILY_PRESET PASS",flush=True)
                    page.evaluate("g=>__P2_QA__.setGame(g)",before_bux)
                    deployment.wait_for(state="visible",timeout=15000)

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
                navigate("tech")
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
                # Let the transaction toast leave the shared screen before
                # capturing the unrelated Tavern state.
                page.wait_for_timeout(2600)

                page.locator('#rc-open-menu').click()
                page.locator('.rc-menu-tavern').click()
                page.wait_for_timeout(300)
                shot("02-tuu-quan", ".rc-tavern")
                locked = page.locator('.rc-hero-card:has([data-rc-hero-state="locked"])').first
                if not locked.count():
                    raise RuntimeError("Tavern roster did not expose a genuinely locked native recruit")
                locked.click()
                page.wait_for_timeout(140)
                if not page.locator(".rc-modal:visible").count():
                    page.locator('[data-rc-tavern-detail="1"]').click()
                    page.wait_for_timeout(140)
                b04 = page.locator('.rc-modal.rc-b04-unowned')
                b04.wait_for(state="visible",timeout=10000)
                b04_geometry = b04.evaluate("""dialog => {
                    const id=dialog.dataset.rcB04Id;
                    const asset=window.__NL_HERO_SHOWCASE_ART__?.(id)||{};
                    const expected=asset.character||asset.portrait||asset.splash||'';
                    const image=dialog.querySelector('img[data-rc-b04-art]');
                    const gate=dialog.querySelector('[data-rc-b04-gate]');
                    const price=dialog.querySelector('[data-rc-b04-price]');
                    const action=dialog.querySelector('button[data-nl-unified-recruit-id]');
                    const rect=dialog.getBoundingClientRect();
                    const state=window.__P2_QA__?.getGame?.();
                    return {id,notOwned:!state?.roster?.includes(id),saveVersion:state?.version,
                        sourceMatches:!!image&&image.src===expected,
                        loaded:!!image&&image.complete&&image.naturalWidth>0&&image.naturalHeight>0,
                        artFit:image?getComputedStyle(image).objectFit:null,
                        gate:gate?.textContent?.trim(),price:price?.textContent?.trim(),
                        correctAction:action?.dataset.nlUnifiedRecruitId===id,
                        blocked:!!action?.disabled,
                        withinViewport:rect.left>=0&&rect.top>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,
                        width:rect.width,height:rect.height};
                }""")
                print("B04_R1_UNOWNED_GEOMETRY "+json.dumps(b04_geometry,ensure_ascii=False),flush=True)
                if not (b04_geometry["id"] and b04_geometry["notOwned"]
                        and b04_geometry["saveVersion"]==5
                        and b04_geometry["sourceMatches"] and b04_geometry["loaded"]
                        and b04_geometry["artFit"]=="contain"
                        and b04_geometry["gate"] and b04_geometry["price"]
                        and b04_geometry["correctAction"] and b04_geometry["blocked"]
                        and b04_geometry["withinViewport"] and b04_geometry["width"]>=780
                        and b04_geometry["height"]>=360):
                    raise RuntimeError("B04 unowned portrait/real recruit source regression: "+str(b04_geometry))
                shot("B04-tuong-chua-so-huu", ".rc-b04-unowned")
                page.locator('.rc-b04-unowned [data-rc-tavern-close="1"]').first.click()
                if b04.is_visible():
                    raise RuntimeError("B04 close did not return to the original native tavern")
                page.locator('.rc-hero-card:has([data-rc-hero-state="ready"])').first.click()
                page.wait_for_timeout(140)
                ready_popup=page.locator(".rc-modal:visible")
                if ready_popup.count():
                    # B04's native X has the current accessible name Đóng hồ sơ.
                    # Keep the exact stable native action; do not choose a generic close.
                    ready_popup.locator('.rc-b04-x[data-rc-tavern-close="1"]').click()
                    if ready_popup.is_visible():
                        raise RuntimeError("B04 native X button failed to dismiss preview")
                    page.wait_for_timeout(100)
                recruit = page.locator('button[data-nl-unified-recruit-id]:not([disabled])').first
                if not recruit.count():
                    raise RuntimeError("B06 free source recruit is not available in the native smoke state")
                recruited_id = recruit.get_attribute("data-nl-unified-recruit-id")
                roster_before = page.evaluate("() => window.__P2_QA__?.getGame?.()?.roster?.length")
                recruit.click()
                page.wait_for_selector(".rc-recruit-success", timeout=5000)
                recruitment = page.evaluate("""id => {
                    const g=window.__P2_QA__?.getGame?.();
                    return {saveVersion:g?.version,before:Number(g?.roster?.length||0)-1,
                            after:g?.roster?.length||0,owned:!!g?.roster?.includes(id)};
                }""", recruited_id)
                if (recruitment.get("saveVersion") != 5 or recruitment.get("before") != roster_before
                        or recruitment.get("after") != (roster_before or 0)+1 or not recruitment.get("owned")):
                    raise RuntimeError(f"B06 success panel did not follow the native Save v5 recruit: {recruitment}")
                shot("B06-ket-qua-chieu-mo", ".rc-recruit-success")
                screens[-1]["nativeRecruit"] = recruitment

                navigate("heroes")
                focus_screen = page.locator('.nlh-root[data-rc-hero-focus="overview"]')
                focus_screen.wait_for(state="visible",timeout=10000)
                page.wait_for_function("""() => {
                    const root=document.querySelector('.nlh-root[data-rc-hero-focus="overview"]');
                    return root?.querySelector('.nlh-hero-art img.nlh-character')?.naturalWidth>0
                        && [...root.querySelectorAll('.nlh-portrait-card img')].every(i=>i.complete&&i.naturalWidth>0);
                }""",timeout=15000)
                # The owned roster is an on-demand native picker since B03 R2.
                toggle = focus_screen.locator("details.nlux-b03-picker > summary")
                toggle.click()
                focus_screen.locator(".nlh-portrait-card.selected").wait_for(state="visible")
                portrait_metrics=focus_screen.evaluate("""root => {
                    const g=window.__P2_QA__.getGame(),id=root.dataset.heroId;
                    const img=root.querySelector('.nlh-hero-art img.nlh-character');
                    const art=root.querySelector('.nlh-hero-art').getBoundingClientRect();
                    const rect=img.getBoundingClientRect(),available=window.__NL_HERO_SHOWCASE_ART__(id)||{};
                    const body=root.querySelector('.nlh-main-body').getBoundingClientRect();
                    const actions=[...root.querySelectorAll('.nlh-hero-actions button')];
                    const selected=root.querySelector('.nlh-portrait-card.selected');
                    const roster=[...root.querySelectorAll('.nlh-portrait-card')].map(card=>{
                        const r=card.getBoundingClientRect(),im=card.querySelector('img'),cid=card.dataset.nlhHero;
                        return {id:cid,owned:g.roster.includes(cid),height:r.height,width:r.width,
                          exact:!!im&&im.complete&&im.naturalWidth>0&&im.src===window.__NL_HERO_PORTRAIT__(cid)};
                    });
                    return {id,save:g.version,selected:selected?.dataset.nlhHero,roster,
                        sourceMatches:[available.character,available.portrait,available.splash].includes(img.src),
                        objectFit:getComputedStyle(img).objectFit,
                        contained:rect.left>=art.left-1&&rect.top>=art.top-1&&rect.right<=art.right+1&&rect.bottom<=art.bottom+1,
                        stats:root.querySelectorAll('[data-hero-stat]').length,
                        gear:root.querySelectorAll('[data-gear-slot]').length,
                        skill:!!root.querySelector('.nlh-overview-skill [data-nlh-action=skillDetail]'),
                        actionFits:actions.length===4&&actions.every(b=>{const r=b.getBoundingClientRect();return r.bottom<=body.bottom+1&&r.top>=body.top-1;})};
                }""")
                print("B03_NATIVE_OVERVIEW "+json.dumps(portrait_metrics,ensure_ascii=False),flush=True)
                if not (portrait_metrics["save"]==5 and portrait_metrics["selected"]==portrait_metrics["id"]
                        and portrait_metrics["roster"] and all(r["owned"] and r["exact"] and r["height"]>=44 and r["width"]>=44 for r in portrait_metrics["roster"])
                        and portrait_metrics["sourceMatches"] and portrait_metrics["objectFit"]=="contain"
                        and portrait_metrics["contained"] and portrait_metrics["stats"]==9 and portrait_metrics["gear"]==7
                        and portrait_metrics["skill"] and portrait_metrics["actionFits"]):
                    raise RuntimeError("B03 permanent overview geometry/identity regression: "+str(portrait_metrics))
                toggle.click()
                focus_screen.locator(".nlh-portrait-card.selected").wait_for(state="hidden")
                shot("B03-chan-dung-toan-man", ".nlh-root")
                shot("B03-cua-so-thuoc-tinh", '[data-nlh-system-body="hero"]')
                before_skill = page.evaluate("()=>__P2_QA__.getGame().hero")
                skill_button = focus_screen.locator('[data-nlh-action="skillDetail"]')
                skill_button.wait_for(state="visible",timeout=5000)
                skill_button.click()
                skill_dialog=page.locator("dialog#rc-b05-dialog[open]")
                skill_dialog.wait_for(state="visible",timeout=5000)
                page.wait_for_function("document.querySelector('#rc-b05-dialog .rc-b05-art img')?.naturalWidth>0")
                b05_geometry=skill_dialog.evaluate("""dialog => {
                    const root=document.querySelector('#view .nlh-root');
                    const id=root?.dataset.heroId||'';
                    const skill=root?.querySelector('.nlh-overview-skill');
                    const readout=__NL_HERO_SYSTEMS_QA__.skillReadout(id);
                    const nativeName=skill.querySelector('.rc-b05-entry b').textContent.trim();
                    const nativeDesc=readout.sourceDescription;
                    const art=window.__NL_HERO_SHOWCASE_ART__?.(id)||{};
                    const expected=art.character||art.portrait||art.splash||'';
                    const image=dialog.querySelector('.rc-b05-art img');
                    const name=dialog.querySelector('.rc-b05-content h2')?.textContent?.trim()||'';
                    const desc=dialog.querySelector('.rc-b05-description')?.textContent?.trim()||'';
                    const notes=[...dialog.querySelectorAll('.rc-b05-main details p')].map(p=>p.textContent.trim());
                    const scene=dialog.querySelector('.rc-b05-art')?.getBoundingClientRect();
                    const imgRect=image?.getBoundingClientRect();
                    const rect=dialog.getBoundingClientRect();
                    const g=window.__P2_QA__?.getGame?.();
                    return {id,dialogId:dialog.dataset.heroId,saveVersion:g?.version,
                        nativeName,nativeDesc,name,desc,notesMatch:notes.length===2 && notes[0]===readout.note && !!notes[1] && !!desc && name===readout.name,
                        artMatches:!!expected&&!!image&&image.src===expected,
                        artLoaded:!!image&&image.complete&&image.naturalWidth>0&&image.naturalHeight>0,
                        objectFit:image?getComputedStyle(image).objectFit:null,
                        artContained:!!imgRect&&!!scene&&imgRect.left>=scene.left-1&&imgRect.top>=scene.top-1
                            &&imgRect.right<=scene.right+1&&imgRect.bottom<=scene.bottom+1,
                        withinViewport:rect.left>=0&&rect.top>=0
                            &&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,
                        controls:!!dialog.querySelector('.rc-b05-close') && dialog.querySelectorAll('footer button').length===2
                            && !!dialog.querySelector('[data-b05-action="close"]') && !!dialog.querySelector('[data-b05-action="upgrade"],[data-b05-action="awaken"]')
                            &&dialog.querySelectorAll('[data-nlh-action],[data-nl-unified-recruit-id]').length===0,
                        width:rect.width,height:rect.height};
                }""")
                print("B05_R1_NATIVE_SKILL_GEOMETRY "+json.dumps(b05_geometry,ensure_ascii=False),flush=True)
                if not (b05_geometry["id"] and b05_geometry["dialogId"]==b05_geometry["id"]
                        and b05_geometry["saveVersion"]==5
                        and b05_geometry["nativeName"] and b05_geometry["name"]==b05_geometry["nativeName"]
                        and (not b05_geometry["nativeDesc"] or b05_geometry["desc"]==b05_geometry["nativeDesc"])
                        and b05_geometry["notesMatch"] and b05_geometry["artMatches"]
                        and b05_geometry["artLoaded"] and b05_geometry["objectFit"]=="contain"
                        and b05_geometry["artContained"] and b05_geometry["withinViewport"]
                        and b05_geometry["controls"]
                        and b05_geometry["width"]>=840 and b05_geometry["height"]>=400):
                    raise RuntimeError("B05 skill source/ID-art/read-only regression: "+str(b05_geometry))
                shot("B05-chien-phap", "dialog#rc-b05-dialog[open]")
                skill_dialog.get_by_role("button",name="Đóng chiến pháp").click()
                if page.evaluate("()=>__P2_QA__.getGame().hero") != before_skill:
                    raise RuntimeError("B05 preview mutated heroes")
                if skill_dialog.is_visible():
                    raise RuntimeError("B05 skill modal did not close")
                if not focus_screen.locator('[data-nlh-system-body="hero"]').is_visible():
                    raise RuntimeError("B03 native overview must remain visible after closing optional skill details")
                def open_hero_system(system):
                    from nl_hero_ui_routes import open_hero_group
                    if system == "formation":
                        # Compatibility view retained; normal deployment uses the dock.
                        page.evaluate("()=>__NL_HERO_SYSTEMS_QA__.selectSystem('formation')")
                        page.wait_for_selector('.nlh-root[data-premium-system="formation"]:visible')
                        return
                    open_hero_group(page,system)
                systems = ["hero","training","troops","commander","specialWeapon","inheritance","destiny","equipment","formation","rewards","awakening"]
                for system in systems:
                    open_hero_system(system)
                    page.wait_for_timeout(180)
                    if system == "training":
                        # C01: visual controls read the existing quote only. This test
                        # must not execute trainBatch or mutate the player's Save.
                        metrics = page.locator('.nlh-root[data-premium-system="training"]').evaluate("""root => {
                            const game=window.__P2_QA__?.getGame?.();
                            const well=root.querySelector('.rc-v3-hero-infowell');
                            const buttons=[...root.querySelectorAll('.nlh-training-option')];
                            const coords=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height};};
                            const base=well?coords(well):null;
                            const levelPill=root.querySelector('.nlh-section-head .nlh-status');
                            const rosterSwitch=root.querySelector('[data-rc-hero-open="roster"]');
                            const pillRect=levelPill?.getBoundingClientRect(),switchRect=rosterSwitch?.getBoundingClientRect();
                            const headerClear=!!pillRect&&!!switchRect&&pillRect.width>0
                              &&pillRect.right+8<=switchRect.left;
                            const quote=window.__NL_HERO_SYSTEMS_QA__.trainQuote(root.dataset.heroId);
                            const hero=game.hero[root.dataset.heroId];
                            const budget={silver:game.silver,merit:game.nlClassicA?.merit||0};
                            const numbers=value=>[...value.matchAll(/\d[\d.,]*/g)]
                              .map(m=>Number(m[0].replace(/[.,]/g,'')));
                            const records=buttons.map(b=>{
                                const card=b.closest('.rc-c01-choice');
                                const price=card.querySelector('.rc-c01-price'),result=card.querySelector('.rc-c01-result');
                                const r=coords(card),batch=Number(b.dataset.nlhCount);
                                let level=hero.level,xp=hero.xp||0,count=0;
                                while(count<batch&&level<quote.cap&&Object.entries(quote.cost).every(([k,v])=>budget[k]>=v*(count+1))){
                                    count++;xp+=quote.xp;
                                    while(level<quote.cap&&xp>=level*90){xp-=level*90;level++;}
                                }
                                const exp=numbers(result.innerText),cost=numbers(price.innerText);
                                const amounts=Object.values(quote.cost);
                                const matches=count>0
                                  ? cost.length===amounts.length&&amounts.every((v,i)=>cost[i]===v*count)
                                    &&exp.at(-1)===count*quote.xp&&exp.at(-2)===level&&result.innerText.includes('EXP')&&!b.disabled
                                  : b.disabled&&price.innerText.includes('Không đủ điều kiện')&&result.innerText==='—';
                                return {batch,action:b.dataset.nlhAction,count,level,exp,cost,matches,
                                    font:Math.min(...[price,result].map(x=>parseFloat(getComputedStyle(x).fontSize))),
                                    height:r.height,
                                    readable:[price,result].every(x=>x.innerText.trim()&&x.offsetHeight&&x.scrollWidth<=x.clientWidth+1),
                                    within:!!base&&r.left>=base.left-1&&r.right<=base.right+1
                                      &&r.top>=base.top-1&&r.bottom<=base.bottom+1};
                            });
                            const quoteMatches=records.length===3&&records.every((b,i)=>
                                b.batch===[1,5,10][i]&&b.action==='trainBatch'&&b.matches);
                            return {saveVersion:game?.version,heroId:root.dataset.heroId,
                                quoteMatches,headerClear,records,allReadable:records.every(x=>x.readable&&x.font>=11),
                                allVisible:records.every(x=>x.height>=90&&x.within),
                                note:root.querySelector('.rc-c-info')?.textContent||'',
                                cap:levelPill?.textContent?.includes('/'+quote.cap)};
                        }""")
                        print("C01_R1_NATIVE_TRAINING_VISUAL "+json.dumps(metrics,ensure_ascii=False),flush=True)
                        if not (metrics["saveVersion"] == 5 and metrics["heroId"]
                                and metrics["quoteMatches"] and metrics["headerClear"] and metrics["allReadable"]
                                and metrics["allVisible"] and "tối đa" in metrics["note"].lower()
                                and "giới hạn cấp" in metrics["note"].lower() and metrics["cap"]):
                            raise RuntimeError("C01 native quote/visual/batch acceptance failed: "+str(metrics))
                    if system == "awakening":
                        verify_commercial_awakening(page)
                    if system == "troops":
                        # C03: verify source exact six attributes, single transaction
                        # and real sprite-atlas presentation without choosing or buying.
                        metrics = page.locator('.nlh-root[data-premium-system="troops"]').evaluate("""async root => {
                            const api=window.__NL_CONTENT_C_QA__,g=window.__P2_QA__?.getGame?.(),id=root.dataset.heroId;
                            const picker=root.querySelector('.rc-c03-panel'),sel=picker?.querySelector('select[data-hero-troop-preview]');
                            const selected=sel?.value,source=api?.mobileTroopRecord?.(selected);
                            const quote=api?.mobileTroopChoice?.(id,selected),preview=window.__NL_HERO_TROOP_PREVIEW__?.(id);
                            const name=root.querySelector('.rc-c03-summary b')?.textContent?.trim();
                            const icon=root.querySelector('.rc-c03-summary img'),pack=window.__NL_PREMIUM_ICONS__||{};
                            if(icon)await icon.decode().catch(()=>{});
                            const ref=pack.sourceIconFileRefs?.[source?.icon];
                            const exactIcon=(ref&&pack[ref[0]]?.[ref[1]])||pack.sourceIconExtra?.[source?.icon];
                            const original=window.__NL_TROOP_ORIGINAL_IMAGE__?.(selected);
                            const display=window.__NL_TROOP_DISPLAY_IMAGE__?.(selected);
                            if(display){
                                const provenance=display.masterSha256
                                    ?icon?.dataset.displayMasterSha256===display.masterSha256
                                    :!!display.sourceDerivativeSha256&&icon?.dataset.displayDerivativeSha256===display.sourceDerivativeSha256;
                                if(!icon||display.sourceId!==selected||icon.dataset.displayTroopId!==selected||
                                    icon.dataset.troopArtBinding!==display.binding||icon.dataset.troopArtPack!==display.pack||
                                    icon.dataset.troopArtModel!==display.modelId||icon.dataset.displaySha256!==display.sha256||
                                    !provenance||icon.getAttribute('src')!==display.src||!icon.complete||
                                    icon.naturalWidth!==display.dimensions[0]||icon.naturalHeight!==display.dimensions[1])
                                    throw Error('C03 exact display master/derivative mismatch: '+selected);
                            }else if(original){
                                if(!icon||original.sourceId!==selected||icon.dataset.originalTroopId!==selected||
                                   icon.dataset.troopArtBinding!=='original-source-id'||icon.dataset.troopArtPack!==original.pack||
                                   icon.getAttribute('src')!==original.src||!icon.complete||icon.naturalWidth===0)
                                    throw Error('C03 exact original image mismatch: '+selected);
                            }else if(source?.icon&&(!icon||icon.dataset.sourceIconId!==selected||
                               icon.dataset.sourceIconFile!==source.icon||icon.getAttribute('src')!==exactIcon||
                               !icon.complete||icon.naturalWidth===0))throw Error('C03 exact source icon mismatch: '+selected);
                            const tier=root.querySelector('.rc-c03-tier')?.textContent?.trim()||'';
                            const order=['strengthAtk','leaderAtk','intellectAtk','strengthDef','leaderDef','intellectDef'];
                            const cards=[...(picker?.querySelectorAll('.rc-c03-stat')||[])];
                            const stats=cards.map((card,i)=>({key:card.dataset.c03Stat,
                                value:Number(card.querySelector('b')?.textContent||'NaN'),
                                source:source?.stats?.[order[i]],font:parseFloat(getComputedStyle(card.querySelector('b')).fontSize),
                                rect:card.getBoundingClientRect().height,
                                peak:card.dataset.c03Peak}));
                            // The locked two-line design moved the paid quote/gates into
                            // the Trùng tu dialog. The inspector itself is a free switch or preview.
                            const roll=window.__NL_TROOP_ROLL_QA__,slots=roll?.slots(id);
                            const retained=[...(picker?.querySelectorAll('.rc-b03-retained-slot')||[])];
                            const retainedExact=slots?retained.length===2&&slots.types.every(t=>
                                retained.some(b=>b.dataset.heroTroopId===slots.slots[t]&&
                                b.dataset.heroTroopConfirm===id&&b.disabled===!api.mobileTroopCanSelect(id,slots.slots[t])&&
                                (b.getAttribute('aria-pressed')==='true')===(slots.activeType===t))):retained.length===0;
                            const cta=picker?.querySelector('.rc-c03-switch[data-hero-troop-confirm]'),
                                canv=root.querySelector('.e04-stage-troops canvas.nlh-stage-troop');
                            if(original&&(!canv||canv.dataset.troopArtSourceId!==selected||
                               canv.dataset.troopArtBinding!=='original-source-id'||canv.dataset.c03Painted!=='9'))
                                throw Error('C03 exact original parade mismatch: '+selected);
                            const troopStage=root.querySelector('.e04-stage-troops'),troopScene=window.__NL_PREMIUM_SCENES__?.battle;
                            if(troopScene&&!troopStage?.style.getPropertyValue('--nlh-stage-bg').includes(troopScene))throw Error('C03 troop-only stage background mismatch');
                            let alpha=0;
                            if(canv){try{const data=canv.getContext('2d').getImageData(0,0,canv.width,canv.height).data;
                                for(let p=3;p<data.length;p+=4)if(data[p]>0)alpha++;}catch(_e){}}
                            const status=root.querySelector('.rc-c03-head .rc-c03-count'),change=root.querySelector('[data-rc-hero-open="roster"]');
                            const a=status?.getBoundingClientRect(),b=change?.getBoundingClientRect();
                            const pay=picker?.querySelector('.rc-c03-cost');
                            const expectedReasons=quote?.reasons?.filter(x=>x!=='Đang dùng').join(' · ')||'';
                            const actualReasons=picker?.querySelector('.rc-c03-lock')?.textContent?.trim()||'';
                            return {id,version:g?.version,selected,name,sourceName:source?.name,tier,
                                sourceTier:source?.tier,optionCount:sel?.options?.length||0,
                                exactStats:stats.length===6&&stats.every((card,i)=>card.key===order[i]&&
                                  Number.isFinite(card.source)&&card.value===card.source&&card.font>=15&&card.rect>=36),
                                stats,retainedExact,retainedCount:retained.length,hasSlots:!!slots,
                                hasRollButton:!!picker?.querySelector('[data-nl-roll-open]'),
                                quoteExact:quote?.quote?.operation==='switch'
                                    ?quote.quote.gold===0&&pay?.querySelector('strong')?.textContent.trim()==='Miễn phí'
                                    :quote?.quote?.operation==='retrain'&&quote.quote.currency==='gold'&&quote.quote.gold===null&&
                                      pay?.querySelector('strong')?.textContent.trim()===(slots?'5–20 Vàng/lượt':'Chưa đủ dữ liệu hai dòng'),
                                sourceReasons:expectedReasons,actualReasons,
                                correctAction:!!cta&&cta.dataset.heroTroopId===selected
                                    &&cta.dataset.heroTroopConfirm===id&&
                                    cta.disabled===!api.mobileTroopCanSelect(id,selected),
                                onlyAction:(picker?.querySelectorAll('.rc-c03-switch[data-hero-troop-confirm]').length||0)===1&&
                                  (picker?.querySelectorAll('[data-hero-troop-confirm]').length||0)===retained.length+1,
                                artSourceId:canv?.dataset.c03PreviewId,
                                artRole:canv?.dataset.premiumTroop,
                                previewId:preview?.id,previewRole:preview?.role,paintedPixels:alpha,
                                titleClear:!!a&&!!b&&a.right+8<=b.left,
                                originalArt:!!root.querySelector('.e04-stage-troops')};
                        }""")
                        print("C03_R1_NATIVE_TROOP_VISUAL "+json.dumps(metrics,ensure_ascii=False),flush=True)
                        if not (metrics["id"] and metrics["version"] == 5 and metrics["selected"]
                                and metrics["selected"] == metrics["artSourceId"] == metrics["previewId"]
                                and metrics["name"] == metrics["sourceName"]
                                and str(metrics["sourceTier"]) in metrics["tier"]
                                and metrics["optionCount"] > 0
                                and metrics["exactStats"] and metrics["retainedExact"] and metrics["quoteExact"]
                                and metrics["hasRollButton"] == metrics["hasSlots"]
                                and metrics["sourceReasons"] == metrics["actualReasons"]
                                and metrics["correctAction"] and metrics["onlyAction"]
                                and metrics["artRole"] == metrics["previewRole"]
                                and metrics["paintedPixels"] > 4500
                                and metrics["titleClear"] and metrics["originalArt"]):
                            raise RuntimeError("C03 source/stat/sprite/gate/transaction acceptance failed: "+str(metrics))
                        # Check the actual paid quote in its current native dialog, not
                        # obsolete direct-purchase attributes; opening/closing must not debit.
                        if metrics["hasSlots"]:
                            snapshot = """()=>{const g=__P2_QA__.getGame();return JSON.stringify({
                                gold:g.gold,assigned:g.nlContentC.mobileTroopAssigned,
                                slots:g.nlContentC.mobileTroopSlots,roll:g.nlContentC.mobileTroopRoll});}"""
                            before_roll = page.evaluate(snapshot)
                            page.locator('.rc-c03-panel [data-nl-roll-open]').click()
                            dialog = page.locator('#nl-troop-roll-dialog[open]')
                            dialog.wait_for(state='visible',timeout=15000)
                            for tier in ('1','7'):
                                dialog.locator('[data-nl-roll-tier]').select_option(tier)
                                quote = dialog.evaluate("""d=>{
                                    const type=Number(d.querySelector('[data-nl-roll-type]').value),
                                        tier=Number(d.querySelector('[data-nl-roll-tier]').value),
                                        id=document.querySelector('.nlh-root[data-premium-system="troops"]').dataset.heroId,
                                        q=__NL_TROOP_ROLL_QA__.quote(id,type,tier),
                                        start=d.querySelector('[data-nl-roll-start]'),
                                        fee=d.querySelector('.rc-b03-roll-fee b')?.textContent.trim();
                                    return {ok:!!q&&!!start&&fee===q.fee+' Vàng'&&
                                        start.textContent.trim()==='Trùng tu · '+q.fee+' Vàng'&&
                                        start.disabled===!q.allowed&&q.reasons.every(reason=>d.textContent.includes(reason))&&
                                        d.textContent.includes(q.pool.length+' biến thể khác'),tier,fee,gate:q?.gate};
                                }""")
                                assert quote["ok"],quote
                            dialog.locator('[data-nl-roll-close]').click()
                            dialog.wait_for(state='hidden',timeout=15000)
                            assert page.evaluate(snapshot)==before_roll,"C03 quote preview changed Save"
                    if system == "commander":
                        # C04: native source quantities, exact elite chibi and layout; read-only.
                        page.wait_for_function("""()=>{const w=document.querySelector('.nlh-root[data-premium-system="commander"] .elite-workspace'),c=w?.querySelector('canvas.rc-c04-squad');return c?.dataset.c04Painted==='9'&&c.dataset.troopArtBinding==='elite-source-id'&&c.dataset.troopArtSourceId===w.dataset.c04AppearanceId;}""",timeout=15000)
                        metrics = page.locator('.nlh-root[data-premium-system="commander"]').evaluate("""root => {
                            const api=window.__NL_CONTENT_C_QA__,game=window.__P2_QA__?.getGame?.(),w=root.querySelector('.elite-workspace');
                            const id=w?.dataset.c04AppearanceId,hero=w?.dataset.c04HeroId,source=api?.mobileEliteRecord?.(id);
                            const level=api?.mobileEliteLevel?.(id),quote=api?.mobileEliteUpgradeQuote?.(id);
                            const gate=source&&api?.mobileEliteGate?.(source.appearance.openLevel),state=api?.state?.()||{};
                            const keys=['leaderAtk','leaderDef','strengthAtk','strengthDef','intellectAtk','intellectDef'];
                            const rows=source?.levelStats||[],current=level?rows[level-1]:null,next=level<20?rows[level]:null;
                            const cards=[...(w?.querySelectorAll('.rc-c04-stat')||[])];
                            const exact=cards.length===6&&cards.every((c,i)=>c.dataset.c04Stat===keys[i]
                              &&c.dataset.c04Current===(current?String(current[keys[i]]):'')
                              &&c.dataset.c04Next===(next?String(next[keys[i]]):'')
                              &&parseFloat(getComputedStyle(c.querySelector('small')).fontSize)>=11);
                            const chips=[...(w?.querySelectorAll('.rc-c04-gate')||[])];
                            const gateExact=chips.length===2&&chips.every((c,i)=>{
                              const have=i?Number(state.mobileCommanderLevel||0):Number(game?.nlCity?.levels?.nl_city_hall||0);
                              const need=i?gate?.commanderRequired:gate?.hallRequired;
                              return c.dataset.c04Gate===(i?'commander':'hall')
                                &&Number(c.dataset.c04Have)===have
                                &&c.dataset.c04Need===(need===null?'unknown':String(need))
                                &&c.dataset.c04Ready===(need!==null&&have>=need?'1':'0');
                            });
                            const cost=w?.querySelector('.rc-c04-conditions');
                            const costExact=cost?.dataset.c04QuoteKind===(quote?.kind||'MAX')
                              &&Number(cost.dataset.c04QuoteQty)===Number(quote?.material?.quantity||0)
                              &&Number(cost.dataset.c04QuoteTime)===Number(quote?.timeMinutes||0);
                            const action=w?.querySelector('[data-nlc-action="mobile-elite-upgrade"]');
                            const actionExact=quote&&quote.kind!=='PENDING'
                              ?!!action&&action.dataset.nlcId===id&&action.disabled===!(gate?.ready&&api.mobileEliteInventoryCount('mat_63')>=quote.material.quantity)
                              :!action;
                            const assign=w?.querySelector('[data-nlc-action="mobile-elite-assign"],[data-nlc-action="mobile-elite-unassign"]'),
                              selected=api?.mobileEliteAssigned?.(hero);
                            const assignExact=!!assign&&(selected?.id===id
                              ?assign.dataset.nlcAction==='mobile-elite-unassign'
                              :assign.dataset.nlcAction==='mobile-elite-assign'&&assign.disabled===!api.mobileEliteCanAssign(hero,id));
                            const canvas=w?.querySelector('canvas.rc-c04-squad');
                            let painted=0;
                            if(canvas){const bytes=canvas.getContext('2d')?.getImageData(0,0,canvas.width,canvas.height).data||[];
                              for(let i=3;i<bytes.length;i+=4)if(bytes[i]>0)painted++;}
                            const well=root.querySelector('.rc-v3-hero-infowell')?.getBoundingClientRect(),scene=w?.getBoundingClientRect();
                            return {saveVersion:game?.version,hero,appearance:id,sourceName:source?.appearance.name,
                              shownName:w?.querySelector('.nl-e-elite-heading h3')?.textContent?.trim(),
                              forces:api?.mobileEliteForceCount?.(),appearances:api?.mobileEliteAppearanceCount?.(),
                              rows:rows.length,skills:source?.appearance.skills?.length,
                              forceCards:w?.querySelectorAll('.elite-force-card').length,exactStats:exact,gateExact,costExact,
                              actionExact,assignExact,role:canvas?.dataset.premiumTroop,sourceRole:source?.role,
                              canvasId:canvas?.dataset.c04AppearanceId,painted,artBinding:canvas?.dataset.troopArtBinding,artId:canvas?.dataset.troopArtSourceId,artModel:canvas?.dataset.troopArtModel,expectedArt:window.__NL_ART_D2_QA__?.premium48Resolve({troop:source?.role,nlMobileElite:{id}}),
                              sceneFits:!!well&&!!scene&&scene.left>=well.left-2&&scene.right<=well.right+2
                                &&scene.top>=well.top-2&&scene.bottom<=well.bottom+2,
                              personalSeparate:!!w?.querySelector('[data-nlc-id="command"]'),
                              nativeActions:w?.querySelectorAll('[data-nlc-action="mobile-elite-upgrade"]').length,
                              liveLayout:(()=>{
                                const body=w?.querySelector('.elite-tab-body[data-elite-tab="overview"]');
                                if(!body)return {body:false,conditions:false,upgrade:false,assignment:false,button:false,fullyVisible:false};
                                const clip=body.getBoundingClientRect(),inside=el=>{
                                  if(!el)return false;const r=el.getBoundingClientRect();
                                  return r.height>=18&&r.width>=20&&r.top>=clip.top-2&&r.bottom<=clip.bottom+2
                                    &&r.left>=clip.left-2&&r.right<=clip.right+2;
                                };
                                const conditions=inside(body.querySelector('.rc-c04-conditions')),
                                  upgrade=inside(body.querySelector('.elite-upgrade')),
                                  assignment=inside(body.querySelector('.elite-assignment')),
                                  buttons=[...body.querySelectorAll('.elite-upgrade [data-nlc-action],.elite-assignment [data-nlc-action]')];
                                return {body:true,conditions,upgrade,assignment,button:buttons.length>0&&buttons.every(inside),
                                  fullyVisible:conditions&&upgrade&&assignment&&buttons.length>0&&buttons.every(inside),
                                  bodyHeight:Math.round(clip.height),scrollHeight:body.scrollHeight,bodyClient:body.clientHeight};
                              })()};
                        }""")
                        print("C04_R1_NATIVE_ELITE_VISUAL "+json.dumps(metrics,ensure_ascii=False),flush=True)
                        if not (metrics["saveVersion"] == 5 and metrics["forces"] == 16
                                and metrics["appearances"] == 20 and metrics["rows"] == 20
                                and metrics["skills"] == 3 and metrics["forceCards"] == 4
                                and metrics["appearance"] and metrics["sourceName"] == metrics["shownName"]
                                and metrics["exactStats"] and metrics["gateExact"] and metrics["costExact"]
                                and metrics["actionExact"] and metrics["assignExact"]
                                and metrics["role"] == metrics["sourceRole"]
                                and metrics["canvasId"] == metrics["appearance"] and metrics["painted"] > 4500
                                and metrics["artBinding"] == "elite-source-id" and metrics["artId"] == metrics["appearance"]
                                and metrics["artModel"] and metrics["artModel"] == metrics["expectedArt"]
                                and metrics["sceneFits"] and metrics["nativeActions"] <= 1
                                and metrics["personalSeparate"] and metrics["liveLayout"]["fullyVisible"]):
                            raise RuntimeError("C04 source/stat/gate/sprite/layout acceptance failed: "+str(metrics))
                        # Audit every source-keyed icon and verify real rendered skill controls.
                        source_icons = page.evaluate("""async () => {
                            const pack=window.__NL_PREMIUM_ICONS__||{},api=window.__NL_CONTENT_C_QA__;
                            const payload=f=>{const r=pack.sourceIconFileRefs?.[f];return (r&&pack[r[0]]?.[r[1]])||pack.sourceIconExtra?.[f];};
                            const troops=Object.entries(pack.troopIconRefs||{}),skills=Object.entries(pack.eliteSkillIconRefs||{});
                            const expected={'29':'08107d21-bbcd-4ca2-a34a-2c96dc7fd6e9.e7851.png','31':'79732a0e-f67e-43ad-9ab6-c331aaea3efb.3856c.png','89':'b3f949f1-561d-4728-9e3e-79284bd63a68.97473.png','260':'96ac9a0d-97d3-4e99-ad92-621baa287b1e.ca0fa.png','315':'96ac9a0d-97d3-4e99-ad92-621baa287b1e.ca0fa.png','142':'73a1110a-d6c8-41fa-b5d5-8422ed2a0737.e11be.png','111':'c89de49c-8ea6-4645-b305-f43369cc5c66.a0ef8.png','206':'34239df5-00ef-48ad-8c25-16d213105586.cca3f.png','405':'2af49e04-9259-4f26-9de2-8251d0782f84.543a8.png','441':'53860957-7fba-405e-a15c-c244439f761e.143c7.png'};
                            const wrong=Object.entries(expected).filter(([id,f])=>pack.troopIconRefs?.[id]!==f);
                            const badTroop=troops.filter(([id,f])=>!payload(f)||(api.mobileTroopRecord(id)&&api.mobileTroopRecord(id).icon!==f));
                            const badSkill=skills.filter(([id,f])=>{const [a,pos]=id.split(':');return api.mobileEliteRecord(a)?.appearance?.skills?.[Number(pos)]?.icon!==f||!payload(f);});
                            const extra=Object.values(pack.sourceIconExtra||{});
                            const decoded=await Promise.all(extra.map(async src=>{try{const i=new Image();i.src=src;await i.decode();return i.naturalWidth>0;}catch(_){return false;}}));
                            return {troops:troops.length,skills:skills.length,extra:extra.length,decoded:decoded.every(Boolean),
                              wrong:wrong.map(x=>x[0]),badTroop:badTroop.map(x=>x[0]),badSkill:badSkill.map(x=>x[0])};
                        }""")
                        if not (source_icons["troops"] == 407 and source_icons["skills"] == 60
                                and source_icons["extra"] == 17 and source_icons["decoded"]
                                and not source_icons["wrong"] and not source_icons["badTroop"] and not source_icons["badSkill"]):
                            raise RuntimeError("Exact source icon coverage failed: "+str(source_icons))
                        workspace = page.locator('.elite-workspace')
                        workspace.locator('[data-nlc-action="mobile-elite-tab"][data-nlc-id="skills"]').click()
                        workspace.locator('.elite-skill-tabs img.nl-source-skill-icon').last.wait_for()
                        rendered_icons = workspace.evaluate("""async w => {
                            const pack=window.__NL_PREMIUM_ICONS__||{};
                            const images=[...w.querySelectorAll('.elite-skill-tabs img.nl-source-skill-icon,.elite-skill-detail img.nl-source-skill-icon')];
                            await Promise.all(images.map(i=>i.decode().catch(()=>{})));
                            return images.length===4&&images.every(i=>{
                              const key=i.dataset.sourceIconId,f=i.dataset.sourceIconFile,r=pack.sourceIconFileRefs?.[f];
                              const src=(r&&pack[r[0]]?.[r[1]])||pack.sourceIconExtra?.[f];
                              return key.startsWith(w.dataset.c04AppearanceId+':')&&pack.eliteSkillIconRefs?.[key]===f&&i.getAttribute('src')===src&&i.complete&&i.naturalWidth>0;
                            });
                        }""")
                        if not rendered_icons:
                            raise RuntimeError("C04 source skill icon DOM mismatch")
                        workspace.locator('[data-nlc-action="mobile-elite-tab"][data-nlc-id="overview"]').click()
                        print("SOURCE_ID_ICON_RECOVERY "+json.dumps(source_icons),flush=True)
                    if system == "specialWeapon":
                        m = page.locator('.nlh-root[data-premium-system="specialWeapon"]').evaluate("""root => {
                          const api=window.__NL_HERO_SYSTEMS_QA__,g=window.__P2_QA__?.getGame?.(),id=root.dataset.heroId,
                            a=api?.c05Audit?.(id),coverage=api?.c05Coverage?.(),w=a?.weapon,
                            host=root.querySelector('.rc-c05-shell'),
                            cards=[...(host?.querySelectorAll('.rc-c05-stat')||[])],
                            steps=[...(host?.querySelectorAll('.rc-c05-step')||[])];
                          const stats=cards.length===(w?.stats?.length||0)&&cards.every((x,i)=>{
                            const y=w.stats[i],ci=a.level?y.ranks.indexOf(a.level):-1,ni=a.quote?y.ranks.indexOf(a.quote.level):-1;
                            const cur=a.level?(ci<0?'unknown':String(y.series[ci])):'0',
                              nxt=ni<0?'unknown':String(y.series[ni]);
                            return Number(x.dataset.c05Stat)===i&&x.dataset.c05Current===cur&&x.dataset.c05Next===nxt
                              &&parseFloat(getComputedStyle(x.querySelector('b')).fontSize)>=16;
                          });
                          const rank=steps.length===10&&steps.every((x,i)=>Number(x.dataset.c05Rank)===i+1
                            &&x.dataset.c05State===(i+1<=a.level?'done':i+1===a.level+1?'next':'locked'));
                          const cost=!!host&&host.dataset.c05Name===w.name&&String(host.dataset.c05SourceId)===String(a.sourceId)
                            &&Number(host.dataset.c05Level)===a.level
                            &&Number(host.dataset.c05Silver)===(a.quote?.currency.silver||0)
                            &&Number(host.dataset.c05Merit)===(a.quote?.currency.merit||0)
                            &&Number(host.dataset.c05Core)===(a.quote?.materials.weaponCore||0)
                            &&host.dataset.c05Open===(a.opened?'1':'0')
                            &&host.dataset.c05Payable===(a.affordable?'1':'0');
                          const buttons=[...(host?.querySelectorAll('[data-nlh-action="sourceUpgrade"]')||[])],
                            btn=buttons[0],body=root.querySelector('.nlh-main-body')?.getBoundingClientRect(),
                            panel=host?.getBoundingClientRect(),rect=btn?.getBoundingClientRect();
                          const action=a.quote?buttons.length===1&&btn.dataset.nlhName===w.name&&btn.dataset.nlhKind==='weapon'
                            &&btn.disabled===!(a.opened&&a.affordable):buttons.length===0;
                          const fits=!!body&&!!panel&&panel.left>=body.left-2&&panel.right<=body.right+2
                            &&panel.top>=body.top-2&&panel.bottom<=body.bottom+2
                            &&(!rect||rect.top>=body.top&&rect.bottom<=body.bottom);
                          const art=root.querySelector('.e04-stage-specialWeapon .nlh-stage-relic'),
                            label=root.querySelector('.e04-stage-specialWeapon .nlh-art-caption'),
                            binding=art?.dataset.artBinding||'';
                          const rankBadge=host?.querySelector('.rc-c05-header>strong')?.getBoundingClientRect(),
                            rosterButton=root.querySelector('[data-rc-hero-open="roster"]')?.getBoundingClientRect(),
                            headerClear=!!rankBadge&&!!rosterButton&&rankBadge.right+8<=rosterButton.left,
                            resourceDrawer=host?.querySelector('.rc-c05-materials'),
                            originalDrawer=root.querySelector('.nlh-main-body>.nlh-material-drawer'),
                            pageControl=root.querySelector('.nlh-detail-pager'),
                            materialAccessible=!!resourceDrawer?.querySelector('summary')&&!originalDrawer,
                            pagerHidden=!pageControl||getComputedStyle(pageControl).display==='none';
                          return {hero:id,save:g?.version,coverage,sourceId:a?.sourceId,name:w?.name,
                            statCount:w?.stats.length||0,stats,rank,cost,action,fits,headerClear,materialAccessible,pagerHidden,
                            binding,artReady:!!art&&art.complete&&art.naturalWidth>0,
                            enlarged:!!art&&art.getBoundingClientRect().height>=art.closest('.nlh-showcase').getBoundingClientRect().height*.70,
                            honestArt:binding==='exact'||(['family','generated'].includes(binding)&&!!label),
                            height:Math.round(panel?.height||0)};
                        }""")
                        print("C05_R1_SOURCE_WEAPON_RUNTIME "+json.dumps(m,ensure_ascii=False),flush=True)
                        cov=m.get("coverage") or {}
                        if not (m["save"]==5 and m["hero"] and m["sourceId"] and m["name"]
                                and cov.get("total")==374 and cov.get("unique")==374
                                and cov.get("sourced",0)>0 and not cov.get("broken")
                                and cov.get("sourced",0)+cov.get("fallback",0)==374
                                and m["statCount"]>0 and m["stats"] and m["rank"] and m["cost"]
                                and m["action"] and m["fits"] and m["headerClear"]
                                and m["materialAccessible"] and m["pagerHidden"]
                                and m["artReady"] and m["honestArt"] and m["enlarged"]):
                            raise RuntimeError("C05 source, 10 ranks, art and native action: "+str(m))
                    if system == "inheritance":
                        m=page.locator('.nlh-root[data-premium-system="inheritance"]').evaluate("""root=>{
                          const api=window.__NL_HERO_SYSTEMS_QA__,g=window.__P2_QA__?.getGame?.(),id=root.dataset.heroId,
                          a=api?.c06Audit?.(id),cov=api?.c06Coverage?.(),panel=root.querySelector('.rc-c06-shell'),
                          steps=[...(panel?.querySelectorAll('.rc-c06-step')||[])],tiers=[...(panel?.querySelectorAll('.rc-c06-tier')||[])],
                          src=!!a?.seal,sourceText=src?tiers.every((x,i)=>x.querySelector('span')?.textContent===a.seal.skillDescs[i]):true;
                          const levels=steps.length===a?.cap&&steps.every((x,i)=>Number(x.dataset.c06Step)===i+1
                            &&x.dataset.c06State===(i+1<=a.rank?'done':i+1===a.rank+1?'next':'locked'))
                            &&tiers.length===a.cap&&sourceText;
                          const gate=!!panel&&Number(panel.dataset.c06Stage)===a.stage
                            &&Number(panel.dataset.c06Need)===a.need&&panel.dataset.c06Open===(a.opened?'1':'0')
                            &&panel.querySelector('[data-c06-gate]')?.dataset.c06Gate===(a.stage>=a.need?'open':'locked');
                          const price=!!panel&&Number(panel.dataset.c06Silver)===(a.quote?.silver||0)
                            &&Number(panel.dataset.c06Merit)===(a.quote?.merit||0)
                            &&Number(panel.dataset.c06Seal)===(a.materials?.inheritanceSeal||0)
                            &&panel.dataset.c06Pay===(a.affordable?'1':'0');
                          const action=[...(panel?.querySelectorAll('[data-nlh-action="upgrade"]')||[])],btn=action[0],
                            validAction=a.quote?action.length===1&&btn.dataset.nlhSystem==='inheritance'
                              &&btn.disabled===!(a.opened&&a.owned&&!a.battle&&a.affordable):action.length===0;
                          const passive=!src||(!a.rank?a.p2Passives.length===0:
                            a.p2Passives.length===1&&a.p2Passives[0].name===a.seal.name
                              &&a.p2Passives[0].desc===a.seal.skillDescs[Math.min(a.rank,a.cap)-1]);
                          const body=root.querySelector('.nlh-main-body')?.getBoundingClientRect(),bounds=panel?.getBoundingClientRect(),
                            button=btn?.getBoundingClientRect(),switcher=root.querySelector('[data-rc-hero-open="roster"]')?.getBoundingClientRect(),
                            rankBadge=panel?.querySelector('.rc-c06-head>strong')?.getBoundingClientRect(),
                            fits=!!body&&!!bounds&&bounds.top>=body.top-2&&bounds.bottom<=body.bottom+2
                              &&bounds.left>=body.left-2&&bounds.right<=body.right+2
                              &&(!button||button.top>=body.top&&button.bottom<=body.bottom),
                            clear=!!switcher&&!!rankBadge&&rankBadge.right+8<=switcher.left;
                          const art=root.querySelector('.e04-stage-inheritance .nlh-stage-relic'),
                            label=root.querySelector('.e04-stage-inheritance .nlh-art-caption'),binding=art?.dataset.artBinding||'',
                            artwork=!!art&&art.complete&&art.naturalWidth>0&&(binding==='exact'||binding==='family'&&!!label);
                          const drawer=panel?.querySelector('details.rc-c06-materials summary'),
                            extra=root.querySelector('.nlh-main-body>.nlh-material-drawer'),
                            pager=root.querySelector('.nlh-detail-pager'),
                            resource=!!drawer&&!extra&&(!pager||getComputedStyle(pager).display==='none');
                          return {hero:id,save:g?.version,coverage:cov,sourceId:a?.sourceId,seal:a?.seal?.name||'',src,
                            levels,gate,price,validAction,passive,fits,clear,artwork,binding,resource,rank:a?.rank,cap:a?.cap,
                            framed:!!art&&parseFloat(getComputedStyle(art).borderTopWidth)>=2&&art.getBoundingClientRect().width<=202};
                        }""")
                        print("C06_R1_SOURCE_INHERITANCE "+json.dumps(m,ensure_ascii=False),flush=True)
                        cov=m.get("coverage") or {}
                        if not (m["save"]==5 and m["hero"] and m["sourceId"]
                                and cov.get("total")==374 and cov.get("unique")==374
                                and cov.get("source",0)>0 and not cov.get("invalid")
                                and cov.get("source",0)+cov.get("fallback",0)==374
                                and m["src"] and m["seal"] and m["cap"]>=1
                                and m["levels"] and m["gate"] and m["price"] and m["validAction"]
                                and m["passive"] and m["fits"] and m["clear"]
                                and m["artwork"] and m["resource"] and m["framed"]):
                            raise RuntimeError("C06 native source seal, P2 and layout acceptance: "+str(m))
                    if system == "destiny":
                        m=page.locator('.nlh-root[data-premium-system="destiny"]').evaluate("""root=>{
                          const api=window.__NL_HERO_SYSTEMS_QA__,g=window.__P2_QA__?.getGame?.(),id=root.dataset.heroId,
                          a=api?.c07Audit?.(id),cov=api?.c07Coverage?.(),panel=root.querySelector('.rc-c07-shell'),
                          option=a?.options.find(x=>x.name===a.selected),rows=[...(panel?.querySelectorAll('.rc-c07-stat')||[])],
                          steps=[...(panel?.querySelectorAll('.rc-c07-step')||[])],choices=[...(panel?.querySelectorAll('.rc-c07-choice')||[])];
                          const exact=!!option&&rows.length===option.effects.length&&rows.every((x,i)=>{
                            const row=option.effects[i],cur=a.rank?String(row.series[a.rank-1]):'0',nxt=a.quote?String(row.series[a.quote.level-1]):'unknown';
                            return Number(x.dataset.c07Stat)===i&&x.dataset.c07Current===cur&&x.dataset.c07Next===nxt
                              &&x.querySelector('span')?.textContent===row.label;
                          });
                          const levels=steps.length===10&&steps.every((x,i)=>Number(x.dataset.c07Step)===i+1
                            &&x.dataset.c07State===(i+1<=a.rank?'done':i+1===a.rank+1?'next':'locked'));
                          const selected=choices.length===a.options.length&&choices.filter(x=>x.classList.contains('preview')).length===1
                            &&choices.every((x,i)=>x.dataset.nlhName===a.options[i].name)
                            &&panel.dataset.c07Name===a.selected;
                          const cost=!!panel&&Number(panel.dataset.c07Level)===a.rank
                            &&Number(panel.dataset.c07Stage)===a.stage&&Number(panel.dataset.c07Commander)===a.commander
                            &&Number(panel.dataset.c07Gate)===a.gate
                            &&panel.dataset.c07Open===(a.open?'1':'0')&&panel.dataset.c07Pay===(a.payable?'1':'0')
                            &&Number(panel.dataset.c07Silver)===(a.quote?.currency.silver||0)
                            &&Number(panel.dataset.c07Merit)===(a.quote?.currency.merit||0)
                            &&Number(panel.dataset.c07Stone)===(a.quote?.materials.temperingStone||0)
                            &&Number(panel.dataset.c07Jade)===(a.quote?.materials.destinyJade||0)
                            &&Number(panel.dataset.c07Blank)===(a.quote?.materials.blank||0);
                          const up=panel?.querySelector('[data-nlh-action="sourceUpgrade"]'),
                            equip=panel?.querySelector('[data-nlh-action="sourceEquip"]'),
                            on=a.equipped===a.selected&&a.rank>0,
                            can=!!a.quote&&a.open&&a.owned&&!a.battle&&a.commander>=a.gate&&a.payable;
                          const actions=(a.quote?!!up&&up.dataset.nlhKind==='destiny'&&up.dataset.nlhName===a.selected&&up.disabled===!can:!up)
                            &&(a.rank>0&&!on?!!equip&&equip.dataset.nlhName===a.selected&&equip.disabled===!(!a.battle&&a.owned):!equip);
                          const body=root.querySelector('.nlh-main-body')?.getBoundingClientRect(),rect=panel?.getBoundingClientRect(),
                            rank=panel?.querySelector('.rc-c07-head>strong')?.getBoundingClientRect(),
                            switcher=root.querySelector('[data-rc-hero-open="roster"]')?.getBoundingClientRect(),
                            btn=up?.getBoundingClientRect(),
                            fits=!!body&&!!rect&&rect.top>=body.top-2&&rect.bottom<=body.bottom+2
                              &&rect.left>=body.left-2&&rect.right<=body.right+2&&(!btn||btn.bottom<=body.bottom),
                            clear=!!rank&&!!switcher&&rank.right+8<=switcher.left;
                          const stage=[...root.querySelectorAll('.e04-stage-destiny .nlh-destiny-node')],
                            images=stage.map(n=>n.querySelector('img')),
                            art=stage.length===a.options.length&&images.every(im=>!!im&&im.complete&&im.naturalWidth>0)
                              &&images.every(im=>['family','category'].includes(im.dataset.artBinding))
                              &&stage.every(n=>/đại diện|theo loại/.test(n.textContent.toLowerCase()));
                          const drawer=panel?.querySelector('.rc-c07-resources summary'),old=root.querySelector('.nlh-main-body>.nlh-material-drawer'),
                            pager=root.querySelector('.nlh-detail-pager'),
                            resource=!!drawer&&!old&&(!pager||getComputedStyle(pager).display==='none');
                          return {hero:id,save:g?.version,coverage:cov,sourceId:a?.sourceId,count:a?.options.length,
                            selected:a?.selected,exact,levels,cost,actions,selectedState:selected,fits,clear,art,resource,
                            bindings:images.map(i=>i?.dataset.artBinding||''),
                            distinctLabels:stage.every((n,i)=>n.querySelector('.nlh-destiny-index')?.textContent===String(i+1).padStart(2,'0')&&!!n.dataset.destinyCategory),
                            iconSize:images.every(i=>i&&i.getBoundingClientRect().width>=63)};
                        }""")
                        print("C07_R1_SOURCE_DESTINY_RUNTIME "+json.dumps(m,ensure_ascii=False),flush=True)
                        cov=m.get("coverage") or {}
                        if not (m["save"]==5 and m["sourceId"] and m["count"]>=2
                                and cov.get("total")==374 and cov.get("unique")==374
                                and cov.get("source",0)>0 and not cov.get("invalid")
                                and cov.get("source",0)+cov.get("fallback",0)==374
                                and m["exact"] and m["levels"] and m["cost"] and m["actions"]
                                and m["selectedState"] and m["fits"] and m["clear"]
                                and m["art"] and m["resource"] and m["distinctLabels"] and m["iconSize"]):
                            raise RuntimeError("C07 source/rank/cost/P2/art/Save/layout: "+str(m))
                        before=page.evaluate("JSON.stringify(window.__P2_QA__.getGame().heroDevelopment)")
                        page.locator('.rc-c07-choice').nth(1).click()
                        selected=page.locator('.rc-c07-shell').get_attribute('data-c07-name')
                        after=page.evaluate("JSON.stringify(window.__P2_QA__.getGame().heroDevelopment)")
                        if selected==m["selected"] or before!=after:
                            raise RuntimeError("C07 preview changed Save or failed to change focus")
                        page.locator('.rc-c07-choice').first.click()
                    shot(HERO_NAMES.get(system, f"hero-{system}"), ".nlh-root")
                    if system == "troops":
                        # C03: switching a source unit in the existing dropdown is a
                        # temporary visual preview. Assert canvas follows it, while
                        # the native assigned troop and Save v5 remain unchanged.
                        preview_before = page.locator('.nlh-root[data-premium-system="troops"]').evaluate("""root => {
                            const api=window.__NL_CONTENT_C_QA__,id=root.dataset.heroId;
                            const select=root.querySelector('select[data-hero-troop-preview]');
                            const original=api.mobileTroopRecord(select.value);
                            const options=[...select.options].filter(o=>o.value!==select.value&&api.mobileTroopRecord(o.value));
                            const alt=options.find(o=>api.mobileTroopRecord(o.value).type!==original?.type)||options[0];
                            return {id,selected:select.value,sourceType:original?.type,
                                alt:alt?.value||'',altType:alt?api.mobileTroopRecord(alt.value)?.type:null,
                                assigned:JSON.stringify(api.state().mobileTroopAssigned||{})};
                        }""")
                        if not preview_before["alt"]:
                            raise RuntimeError("C03 preview smoke: compatible alternative source ID not available")
                        page.locator('.nlh-ux-troop-names summary').click()
                        page.locator('.nl-hero-troop-picker select[data-hero-troop-preview]').select_option(preview_before["alt"])
                        page.wait_for_timeout(250)
                        preview_after = page.locator('.nlh-root[data-premium-system="troops"]').evaluate("""root => {
                            const api=window.__NL_CONTENT_C_QA__,id=root.dataset.heroId;
                            const select=root.querySelector('select[data-hero-troop-preview]');
                            const source=api.mobileTroopRecord(select.value);
                            const stage=root.querySelector('.e04-stage-troops');
                            const canvas=stage?.querySelector('canvas.nlh-stage-troop');
                            const detail=window.__NL_HERO_TROOP_PREVIEW__?.(id);
                            const button=root.querySelector('.rc-c03-switch[data-hero-troop-confirm]');
                            return {id,selected:select.value,sourceName:source?.name,
                                sourceType:source?.type,assigned:JSON.stringify(api.state().mobileTroopAssigned||{}),
                                stageId:canvas?.dataset.c03PreviewId,stageRole:canvas?.dataset.premiumTroop,
                                stageTitle:stage?.querySelector('h2')?.textContent?.trim(),
                                stageCaption:stage?.querySelector('.nlh-stage-heading span')?.textContent?.trim(),
                                previewId:detail?.id,previewRole:detail?.role,buttonId:button?.dataset.heroTroopId,
                                buttonDisabled:button?.disabled,allowed:api.mobileTroopCanSelect(id,select.value)};
                        }""")
                        preview_pass = (
                            preview_after["id"] == preview_before["id"]
                            and preview_after["selected"] == preview_before["alt"]
                            and preview_after["selected"] == preview_after["stageId"] == preview_after["previewId"] == preview_after["buttonId"]
                            and preview_after["stageTitle"] == preview_after["sourceName"]
                            and preview_after["stageRole"] == preview_after["previewRole"]
                            and preview_after["assigned"] == preview_before["assigned"]
                            and preview_after["buttonDisabled"] == (not preview_after["allowed"])
                            and "Xem trước" in preview_after["stageCaption"]
                            and (preview_before["sourceType"] == preview_before["altType"]
                                or preview_after["sourceType"] != preview_before["sourceType"])
                        )
                        print("C03_R1_NATIVE_PREVIEW_SMOKE "+json.dumps({
                            "pass": preview_pass, "before": preview_before, "after": preview_after},ensure_ascii=False),flush=True)
                        if not preview_pass:
                            raise RuntimeError("C03 preview role/identity/Save invariance regression")
                        page.locator('.nlh-ux-troop-names summary').click()
                        page.locator('.nl-hero-troop-picker select[data-hero-troop-preview]').select_option(preview_before["selected"])
                        page.wait_for_timeout(130)


                # D03 uses the native Save v5 equipment transaction inside the
                # hero screen. Comparison is a disposable preview and must not
                # mutate or save game state.
                navigate("heroes")
                page.locator('.nlh-system-button[data-nlh-target="equipment"]').click()
                page.wait_for_timeout(220)
                if not page.locator('[data-nl-hero-equipment] [data-nli-hero-loadout]').count():
                    raise RuntimeError("D03 hero equipment workbench is missing")
                d01 = page.locator('[data-nl-hero-equipment]').evaluate("""host => {
                  const game=window.__P2_QA__?.getGame?.(),h=host.dataset.nlHeroEquipment,
                    audit=window.__NL_ITEM_QA__?.d01AuditHero?.(h),
                    panel=host.querySelector('[data-nli-hero-loadout]'),
                    slots=[...(panel?.querySelectorAll('.nli-slots .nli-slot')||[])],
                    scene=[...document.querySelectorAll('.nlh-root[data-premium-system="equipment"] .nlh-gear-art-slot')],
                    cards=[...(panel?.querySelectorAll('.nli-loadout-card')||[])],
                    keys=window.NLItemEquipmentUI?.SLOTS?.slice(1).map(x=>x[0])||[];
                  // Inventory UI and character-stage stage use different, native
                  // presentation orders. Join by the canonical slot key, never
                  // by DOM index; still demand all seven unique IDs and UIDs.
                  const slotKeys=slots.map(x=>x.dataset.d01Slot),sceneKeys=scene.map(x=>x.dataset.d01Slot),
                    slotMap=new Map(slots.map(x=>[x.dataset.d01Slot,x])),
                    sceneMap=new Map(scene.map(x=>[x.dataset.d01Slot,x]));
                  const identity=slots.length===7&&scene.length===7&&keys.length===7
                    &&new Set(keys).size===7&&new Set(slotKeys).size===7&&new Set(sceneKeys).size===7
                    &&keys.every((key,i)=>{
                      const a=audit.slots[i],list=slotMap.get(key),visual=sceneMap.get(key);
                      return !!list&&!!visual&&a.slot===key&&list.dataset.slot===key
                        &&list.dataset.d01Uid===a.uid&&visual.dataset.d01Uid===a.uid
                        &&list.dataset.d01ModelId===a.modelId&&visual.dataset.d01ModelId===a.modelId;
                    });
                  const art=cards.every(c=>[...c.querySelectorAll('img.nli-item-atlas-icon')].every(im=>
                      im.complete&&im.naturalWidth>0&&im.dataset.artItemId===c.dataset.d01ModelId))
                    &&scene.every(x=>{
                      const im=x.querySelector('img[data-art-item-id]'),slot=audit.slots.find(s=>s.slot===x.dataset.d01Slot);
                      return !slot?.modelId||!!im&&im.complete&&im.naturalWidth>0
                        &&im.dataset.artItemId===slot.modelId&&im.dataset.artBinding===x.dataset.d01ArtProvenance;
                    });
                  const native=cards.length>0&&cards.every(c=>{
                    const row=audit.candidates.find(x=>x.uid===c.dataset.uid),up=c.querySelector('[data-nli-action="reinforce"]');
                    if(!row||!up)return false;
                    const cash=row.quote?.silver||0,iron=row.quote?.iron||0;
                    const balances=Object.entries(row.quote||{}).filter(([key])=>!['materials','sourceExact','sourceBaseExact','discount','discountClassification'].includes(key))
                      .every(([key,n])=>Number.isSafeInteger(game[key])&&game[key]>=n);
                    const mats=(row.quote?.materials||[]).every(m=>(game.nlItemsV1?.stacks?.[m.id]||0)>=m.quantity);
                    const payable=!!row.quote&&balances&&mats;
                    const tag=c.querySelector('.d01-reinforce-quote'),info=c.querySelector(':scope>small'),
                      tagBox=tag?.getBoundingClientRect(),infoBox=info?.getBoundingClientRect();
                    return c.dataset.d01ModelId===row.modelId&&Number(c.dataset.d01ReinforceLevel)===row.level
                      &&Number(c.dataset.d01ReinforceTarget)===row.target&&Number(c.dataset.d01ReinforceCap)===row.maxLevel
                      &&Number(c.dataset.d01ReinforceSilver)===cash&&Number(c.dataset.d01ReinforceIron)===iron
                      &&c.dataset.d01ReinforceAvailable===(payable?'1':'0')
                      &&up.disabled===!payable&&up.dataset.uid===row.uid
                      &&[...c.querySelectorAll('.d01-native-actions button')].length===3
                      &&!!c.querySelector('[data-nli-preview]')
                      &&!!tagBox&&!!infoBox&&(c.dataset.d09Selected!=='1'||(tagBox.height>=13&&tagBox.top>=infoBox.bottom-1))
                      &&(row.quote?tag.textContent.startsWith('Phí nâng:'):tag.textContent.includes('tối đa'));
                  });
                  const workbench=panel?.getBoundingClientRect(),list=panel?.querySelector('.nli-list')?.getBoundingClientRect();
                  const buttons=cards.flatMap(c=>[...c.querySelectorAll('button')]),visibleCards=cards.filter(c=>c.getClientRects().length),cardFit=visibleCards.length===1&&visibleCards.every(c=>{
                    const b=c.getBoundingClientRect();
                    return b.width>100&&b.height>100
                      &&[...c.querySelectorAll('button')].every(x=>{
                        const r=x.getBoundingClientRect();return r.height>=23&&r.top>=b.top-2&&r.bottom<=b.bottom+2;});
                  });
                  const searchRect=panel?.querySelector('input[data-nli-search]')?.getBoundingClientRect();
                  const searchWidth=Math.round(searchRect?.width||0);
                  // D01 uses an eight-cell shelf and one selected native card,
                  // not eight hidden transaction cards. Match the R2 D09 contract.
                  const tiles=[...panel.querySelectorAll('.d09-tile')],cells=[...panel.querySelectorAll('.d09-icon-grid>*')];
                  const resultCount=Number(panel.querySelector('[data-nli-result-count]')?.dataset.nliResultCount||0);
                  const pageIndex=Number(panel.querySelector('.nli-pages [data-nli-page]')?.dataset.nliPage||-1)+1;
                  const expectedTiles=Math.max(0,Math.min(8,resultCount-pageIndex*8));
                  const chosen=tiles.filter(t=>t.dataset.d09Selected==='1');
                  const inspectorExact=cells.length===8&&tiles.length===expectedTiles&&expectedTiles>0
                    &&cards.length===1&&cards[0].dataset.d09Selected==='1'&&chosen.length===1
                    &&chosen[0].dataset.d09Select==='uid:'+cards[0].dataset.uid
                    &&tiles.every(t=>audit.candidates.some(row=>String(row.uid)===t.dataset.uid));
                  const fit=!!workbench&&!!list&&list.top>=workbench.top-2&&list.bottom<=workbench.bottom+2
                    &&cardFit&&buttons.length>=cards.length*4&&searchWidth>=190&&inspectorExact;
                  const counts=window.__NL_ITEM_QA__?.getCounts?.();
                  return {hero:h,save:game?.version,models:audit?.modelCount,project:audit?.projectCount,
                    mobile:counts?.mobilePlayable,slots:slots.length,sceneSlots:scene.length,
                    occupied:audit?.slots.filter(s=>!!s.uid).length,identity,art,native,fit,
                    cards:cards.length,tileCount:tiles.length,expectedTiles,inspectorExact,searchWidth,slotKeys,sceneKeys,sourceBindings:scene.map(s=>s.dataset.d01ArtProvenance)};
                }""")
                print("D01_R1_NATIVE_EQUIPMENT "+json.dumps(d01,ensure_ascii=False),flush=True)
                if not (d01["save"]==5 and d01["models"]==810 and d01["project"]==411
                        and d01["mobile"]==399 and d01["slots"]==7 and d01["sceneSlots"]==7
                        and d01["identity"] and d01["art"] and d01["native"] and d01["fit"]):
                    raise RuntimeError("D01 native seven slots, quality, art, quote, Save or layout: "+str(d01))
                loadout_button=page.locator('[data-nl-hero-equipment] .e04-r5-loadout-open')
                loadout_button.click()
                loadout_dialog=page.locator("dialog.e04-r5-read[open]")
                assert loadout_dialog.locator(".e04-r5-slots .nli-slot").count()==7
                shot("D03-bo-trang-bi-dang-dung","dialog.e04-r5-read[open]")
                loadout_dialog.get_by_role("button",name="Đóng ✕").click()
                preview = page.locator('[data-nl-hero-equipment] [data-nli-preview]').first
                if not preview.count():
                    raise RuntimeError("D03 has no compatible owned equipment to compare")
                # Verify the full read-only state around the actual preview
                # handler in ONE browser task. Passive city ticks can legitimately
                # change resources during a Playwright click + 100ms wait; those
                # unrelated ticks must not be mistaken for a preview debit.
                # This retains the complete game-state equality assertion.
                preview_result = page.evaluate("""() => {
                  const button=document.querySelector('[data-nl-hero-equipment] [data-nli-preview]');
                  if(!button||button.disabled)throw Error('D03 preview control is missing');
                  const snapshot=()=>{
                    const copy=JSON.parse(JSON.stringify(window.__P2_QA__?.getGame?.()||{}));
                    if(copy.nlCity)delete copy.nlCity.lastAt;
                    return JSON.stringify(copy);
                  };
                  const before=snapshot();
                  button.click();
                  const after=snapshot();
                  return {same:before===after,
                    comparison:!!document.querySelector('[data-nl-hero-equipment] .nli-comparison .nli-compare-grid')};
                }""")
                page.wait_for_timeout(100)
                comparison = page.locator('[data-nl-hero-equipment] .nli-comparison .nli-compare-grid')
                if not preview_result["same"] or not preview_result["comparison"] or not comparison.count():
                    raise RuntimeError("D03 preview mutated Save or omitted stat deltas: "+str(preview_result))
                clipped_action = page.locator('[data-nli-hero-loadout] .nli-loadout-card').evaluate_all(
                    """cards => cards.filter(card=>card.getClientRects().length).some(card => {
                        const bounds = card.getBoundingClientRect();
                        return [...card.querySelectorAll('button')].some(button => {
                            const rect = button.getBoundingClientRect();
                            return rect.height === 0 || rect.bottom > bounds.bottom + 1;
                        });
                    })"""
                )
                if clipped_action:
                    raise RuntimeError("D03 comparison clipped an equipment card action")
                # Compare in the same native modal used by player interactions;
                # the inline preview no longer occupies half of the workbench.
                page.locator('[data-nl-hero-equipment] .nli-comparison .e04-item-open').click()
                comparison_dialog=page.locator('dialog.e04-item-dialog[open]')
                comparison_dialog.wait_for(state="visible")
                if not comparison_dialog.locator('.nli-compare-grid').count():
                    raise RuntimeError("D01 native comparison details disappeared")
                shot("13-trang-bi-tuong-so-sanh", "dialog.e04-item-dialog[open]")
                comparison_dialog.locator('.e04-item-close').click()
                equip = page.locator('[data-nl-hero-equipment] [data-nli-action="equip"]:not([disabled]):visible').first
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
                upgrade = page.locator('[data-nl-hero-equipment] .nli-loadout-card [data-nli-action="reinforce"]:not([disabled]):visible').first
                if not upgrade.count():
                    raise RuntimeError("D01 has no affordable native reinforcement action")
                upgrade_uid=upgrade.get_attribute("data-uid")
                before_upgrade=page.evaluate("""uid=>{
                  const g=window.__P2_QA__?.getGame?.(),i=g?.items?.find(x=>String(x.uid)===uid);
                  return {uid,level:i?.lv,nonce:g?.nlItemsV1?.actionNonce,save:g?.version};
                }""",upgrade_uid)
                upgrade.click()
                page.wait_for_timeout(180)
                after_upgrade=page.evaluate("""uid=>{
                  const g=window.__P2_QA__?.getGame?.(),i=g?.items?.find(x=>String(x.uid)===uid);
                  return {uid,level:i?.lv,nonce:g?.nlItemsV1?.actionNonce,save:g?.version};
                }""",upgrade_uid)
                print("D01_R1_REINFORCEMENT "+json.dumps({"before":before_upgrade,"after":after_upgrade},ensure_ascii=False),flush=True)
                if not (after_upgrade["save"]==5 and after_upgrade["uid"]==before_upgrade["uid"]
                        and after_upgrade["level"]>before_upgrade["level"]
                        and after_upgrade["nonce"]==before_upgrade["nonce"]+1):
                    raise RuntimeError("D01 native reinforcement did not settle a unique Save v5 receipt")
                shot("13-trang-bi-tuong-sau-cuong-hoa", ".nlh-root")

                navigate("equipment")
                chooser = page.locator("#nl-screen-select")
                inventory_option = chooser.locator("option").evaluate_all(
                    "els => els.find(el => /kho vật phẩm/i.test(el.textContent || ''))?.value || null"
                )
                if inventory_option is not None:
                    chooser.select_option(inventory_option)
                    page.wait_for_timeout(200)
                    # Acquire an actual item through native shop, then show owned stock.
                    panel = page.locator('[data-nl-consumables-bridge] .nli-items-panel')
                    panel.locator('.nli-items-switch [data-nli-item-mode="shop"]').click()
                    page.wait_for_timeout(180)
                    purchase = panel.locator('[data-nli-item-action="buy-source-material"]:not([disabled]):visible,[data-nli-item-action="buy-source-bundle"]:not([disabled]):visible').first
                    # Browse real pages if initial products are gated; do not inject inventory.
                    for _ in range(40):
                        if purchase.count(): break
                        next_page = panel.locator('.nli-items-pagination button').last
                        if not next_page.count() or not next_page.is_enabled(): break
                        next_page.click()
                        page.wait_for_timeout(100)
                    if not purchase.count():
                        raise RuntimeError("D02 no affordable material or bundle found through native shop pages")
                    purchased_id = purchase.get_attribute("data-nli-item-id")
                    owned_before = page.evaluate("(id)=>window.__P2_QA__.getGame().nlItemsV1.stacks[id]||0",purchased_id)
                    purchase.click()
                    page.wait_for_timeout(220)
                    owned_after = page.evaluate("(id)=>window.__P2_QA__.getGame().nlItemsV1.stacks[id]||0",purchased_id)
                    assert owned_after > owned_before, "D02 native purchase must increase owned stack"
                    # Full render can restore a different outer subwindow.
                    chooser.select_option(inventory_option)
                    panel.locator('.nli-items-switch [data-nli-item-mode="bag"]').click()
                    page.wait_for_timeout(200)
                    owned_card = panel.locator('.nli-items-card[data-nl-art-item="'+purchased_id+'"]')
                    assert owned_card.count() == 1 and owned_card.is_visible(), "Purchased item must appear in owned warehouse"
                    shot("28-kho-vat-pham", '[data-nl-consumables-bridge] .nli-items-card')
                    screens[-1]["nativeWarehousePurchase"] = {"id":purchased_id,"before":owned_before,"after":owned_after}
                    owned_card.locator('.e04-item-open').click()
                    page.wait_for_selector("dialog.e04-item-dialog[open]")
                    shot("D02-chi-tiet-vat-pham","dialog.e04-item-dialog[open]")
                    page.locator("dialog.e04-item-dialog .e04-item-close").click()

                # D04 uses the native reinforcement action and ledger. The
                # mutation is isolated to this disposable browser context.
                navigate("equipment")
                chooser.select_option("0")
                page.wait_for_timeout(160)
                reinforce = page.locator('#view [data-nli-action="reinforce"]:not([disabled]):visible').first
                if not reinforce.count():
                    raise RuntimeError("D04 native reinforcement action is missing or gated in the smoke state")
                reinforcement_before = page.evaluate("""() => {
                    const g=window.__P2_QA__?.getGame?.()||{};
                    return {saveVersion:g.version,silver:g.silver,grain:g.grain};
                }""")
                uid = reinforce.get_attribute("data-uid")
                item_before = page.evaluate("(uid)=>window.__P2_QA__.getGame().items.find(x=>String(x.uid)===uid)", uid)
                # Explicitly open the native detail to retain the forge presentation.
                page.locator('.nli-gear[data-uid="'+uid+'"] [data-e04-item-open]:visible').first.click()
                page.wait_for_selector('dialog.e04-item-dialog[open]')
                page.locator('dialog.e04-item-dialog[open] [data-nli-action="reinforce"][data-uid="'+uid+'"]:not([disabled])').first.click()
                page.wait_for_selector('dialog.e04-item-dialog[open][data-e04-item-settled="1"]', timeout=10000)
                page.wait_for_timeout(450)
                reinforcement_after = page.evaluate("""() => {
                    const g=window.__P2_QA__?.getGame?.()||{};
                    return {saveVersion:g.version,silver:g.silver,grain:g.grain};
                }""")
                if (reinforcement_after.get("saveVersion") != 5
                        or reinforcement_after.get("silver", 0) >= reinforcement_before.get("silver", 0)
                        or reinforcement_after.get("grain", 0) >= reinforcement_before.get("grain", 0)):
                    raise RuntimeError(f"D04 did not settle its native Save v5 cost: before={reinforcement_before}, after={reinforcement_after}")
                forge = page.locator("dialog.e04-item-dialog[open][data-e04-item-settled]")
                item_after = page.evaluate("(uid)=>window.__P2_QA__.getGame().items.find(x=>String(x.uid)===uid)", uid)
                assert item_after["lv"] > item_before["lv"], "Actual equipment level must increase"
                assert int(forge.get_attribute("data-e04-level")) == item_after["lv"], "VFX metadata must match settled item"
                assert int(forge.get_attribute("data-e04-cap")) >= item_after["lv"]
                assert forge.locator(".e04-forge-sparks i").count() >= 6
                shot("D04-cuong-hoa", "dialog.e04-item-dialog[open][data-e04-item-settled]")
                page.wait_for_timeout(1800)
                page.locator("dialog.e04-item-dialog .e04-item-close").click()
                screens[-1]["nativeReinforcement"] = {"before": reinforcement_before, "after": reinforcement_after}


                # D08: additional populated visual captures, strictly disposable.
                # Preserve the earned flow and its original settlement checks.
                d08_original = page.evaluate("()=>structuredClone(window.__P2_QA__.getGame())")
                d08_fixture = page.evaluate("()=>window.__NL_ITEM_QA__.d08VisualFixture()")
                try:
                    assert d08_fixture["gear"]==28 and d08_fixture["bag"]==48 and d08_fixture["occupied"]==7
                    page.evaluate("g=>window.__P2_QA__.setGame(g)",d08_fixture["game"])
                    d08_progress=page.evaluate("id=>window.__NL_ITEM_QA__.d08ProgressFixture(id)",d08_fixture["heroId"])
                    page.evaluate("g=>window.__P2_QA__.setGame(g)",d08_progress["game"])
                    navigate("equipment")
                    chooser.select_option("0")
                    panel=page.locator('#view .nli-panel:visible').first
                    page.wait_for_selector('#view .nli-panel[data-d09-armory] .d09-tile')
                    panel.locator('[data-nli-tab="all"]').click()
                    panel=page.locator('#view .nli-panel[data-d09-armory]:visible').first
                    assert panel.locator('.d09-tile').count()==24
                    shot("D09-D01-armory-populated",'#view [data-d09-armory]')
                    high=panel.locator('.d09-tile[data-uid="'+d08_fixture["highUid"]+'"]')
                    high.wait_for(state="visible")
                    high.hover()
                    page.wait_for_selector('#d08-item-tooltip')
                    shot("D09-D01-native-tooltip","#d08-item-tooltip")
                    high.click()
                    selected=page.locator('#view .nli-gear[data-d09-selected="1"]:visible')
                    assert selected.get_attribute("data-uid")==d08_fixture["highUid"]
                    selected.locator('.e04-item-open').click()
                    detail=page.locator('dialog.e04-item-dialog[open][data-d09-forge]')
                    detail.wait_for(state="visible")
                    shot("D09-D04-forge-before",'dialog.e04-item-dialog[open][data-d09-forge]')
                    before=page.evaluate("uid=>{const g=__P2_QA__.getGame();return {level:g.items.find(x=>String(x.uid)===uid).lv,silver:g.silver,ngoc:g.nlItemsV1.stacks['mobile-vng-resource-res_16']||0}}",d08_fixture["highUid"])
                    detail.locator('[data-nli-action="reinforce"]:not([disabled])').click()
                    page.wait_for_selector('dialog.e04-item-dialog[open][data-e04-item-settled="1"]')
                    after=page.evaluate("uid=>{const g=__P2_QA__.getGame();return {level:g.items.find(x=>String(x.uid)===uid).lv,silver:g.silver,ngoc:g.nlItemsV1.stacks['mobile-vng-resource-res_16']||0}}",d08_fixture["highUid"])
                    assert after["level"]>before["level"] and after["silver"]<before["silver"] and after["ngoc"]<before["ngoc"]
                    # Capture actual event-timed frames, never a mockup or synthetic GIF.
                    frames=[]
                    for _ in range(10):
                        frames.append(Image.open(io.BytesIO(page.screenshot(full_page=False))).convert("RGB"))
                        page.wait_for_timeout(90)
                    gif=output.parent/"video"/"D09-forge-high-tier.gif"
                    frames[0].save(gif,save_all=True,append_images=frames[1:],duration=135,loop=0,optimize=True)
                    shot("D09-D04-forge-settled",'dialog.e04-item-dialog[open]')
                    screens[-1]["d09Forge"]={"before":before,"after":after,"gif":"video/"+gif.name}
                    page.locator('dialog.e04-item-dialog[open] .e04-item-close').click()
                    panel=page.locator('#view .nli-panel[data-d09-armory]:visible').first
                    panel.locator('[data-nli-search]').fill(d08_fixture["compareName"])
                    candidate=page.locator('#view .d09-tile[data-uid="'+d08_fixture["compareUid"]+'"]')
                    candidate.click()
                    comp=page.locator('#view .d09-inspector .nli-comparison')
                    comp.wait_for(state="visible")
                    shot("D09-D01-inline-comparison",'#view .d09-inspector .nli-comparison')
                    comp.locator('[data-e04-item-open="comparison"]').click()
                    comp=page.locator('dialog.e04-item-dialog[open] .nli-comparison')
                    comp.wait_for(state="visible")
                    assert comp.locator('.nli-compare-art img').count()==2
                    shot("D09-D03-populated-comparison",'dialog.e04-item-dialog[open]')
                    page.locator('dialog.e04-item-dialog[open] .e04-item-close').click()
                    page.locator('#view .nli-panel:visible [data-nli-search]').fill("")
                    # Existing warehouse 6x4 grid, seeded with real IDs via native grant.
                    warehouse_option=chooser.locator('option').evaluate_all("els=>els.find(el=>/kho vật phẩm/i.test(el.textContent||''))?.value??null")
                    assert warehouse_option is not None
                    chooser.select_option(warehouse_option)
                    bag=page.locator('#view [data-d02-layout]:visible')
                    bag.wait_for(state="visible")
                    bag.locator('.nli-items-switch [data-nli-item-mode="bag"]').click()
                    page.wait_for_selector('#view [data-d02-layout] .nli-items-card')
                    assert bag.locator('.nli-items-list>.nli-items-card').count()==24
                    shot("D08-D02-populated-warehouse",'#view [data-d02-layout]')
                    bag.locator('.nli-items-card .d02-select').first.hover()
                    page.wait_for_selector('#d08-item-tooltip')
                    shot("D08-D02-warehouse-tooltip","#d08-item-tooltip")
                    navigate("heroes")
                    for system,label in [("equipment","D03"),("specialWeapon","D05"),("inheritance","D06"),("destiny","D07")]:
                        open_hero_system(system)
                        page.wait_for_selector('.nlh-root[data-premium-system="'+system+'"]',state="visible")
                        if system=="equipment":
                            occupied=page.locator('.nlh-gear-art-slot[data-d01-uid]:not([data-d01-uid=""])')
                            assert occupied.count()==7
                            shot("D09-D03-hero-armory",'.nlh-root[data-premium-system="equipment"]')
                            page.locator('.nlh-gear-art-slot[data-d01-slot="weapon"]').click()
                            page.wait_for_selector('.nlh-gear-art-slot[data-d01-slot="weapon"][data-d09-slot-active="1"]')
                            assert page.locator('.d09-tile:visible').evaluate_all("els=>els.length>0&&els.every(x=>x.dataset.nlArtKind==='weapon')")
                            shot("D09-D03-quick-slot-filter",'.nlh-root[data-premium-system="equipment"]')
                            page.locator('[data-nli-hero-loadout] [data-nli-tab="all"]').click()
                        if system=="inheritance":
                            assert int(page.locator('.rc-c06-shell').get_attribute("data-c06-rank"))==d08_progress["sealRank"]>0
                        if system=="destiny":
                            # The older read-only smoke leaves a temporary preview; select
                            # the actually equipped source option before capturing.
                            choice=page.locator('.rc-c07-choice.equipped')
                            choice.wait_for(state="visible")
                            choice.click()
                            assert int(page.locator('.rc-c07-shell').get_attribute("data-c07-level"))==d08_progress["destinyRank"]>0
                        shot("D08-"+label+"-populated",'.nlh-root[data-premium-system="'+system+'"]')
                    screens[-1]["d08Fixture"]={**{k:v for k,v in d08_fixture.items() if k!="game"},**{k:v for k,v in d08_progress.items() if k!="game"}}
                    print("D08_VISUAL_FIXTURE",json.dumps(screens[-1]["d08Fixture"],ensure_ascii=False),flush=True)
                finally:
                    page.evaluate("g=>window.__P2_QA__.setGame(g)",d08_original)
                    assert page.evaluate("()=>window.__P2_QA__.getGame().version")==d08_original["version"]
                    assert page.evaluate("()=>window.__P2_QA__.getGame().cleared")==d08_original["cleared"]

                # Native city resource ticks rerender the entire view every 10s.
                # Capture this read-only sequence within one controlled clock
                # window, without bypassing any click, native route, or image.
                # Runtime timers are unchanged; the suspected race remains
                # subject to exact-head confirmation.
                page.wait_for_function("()=>Date.now()-Number(__P2_QA__.getGame().lastTick||Date.now())<5000",timeout=15000)
                page.evaluate("""()=>{const now=Date.now();window.__CITY_CAPTURE_NOW__=Date.now;Date.now=()=>now;}""")
                try:
                    navigate("city")
                    buildings = page.locator(".city-visual .building[data-focus-building]")
                    if not buildings.count():
                        raise RuntimeError("City scene has no native building hotspots")
                    for focus, name in [
                        ("palace", "A03-thanh-chinh"),
                        ("farm", "A04-nong-trai"),
                        ("market", "A05-cho"),
                        ("mine", "A06-mo"),
                        ("academy", "A07-hoc-vien"),
                    ]:
                        hotspot = page.locator(f'.city-visual .building[data-focus-building="{focus}"]')
                        if not hotspot.count():
                            raise RuntimeError(f"City hotspot disappeared: {focus}")
                        hotspot.click()
                        detail=page.locator("#detail-building")
                        detail.wait_for(state="visible",timeout=5000)
                        action=detail.locator(f'[data-upgrade="{focus}"]')
                        if action.count()!=1:
                            raise RuntimeError(f"City popup is not bound to native building {focus}")
                        shot(name, "#detail-building")
                        # The native building detail is a separate paginated screen.
                        # Return through the real visible control before clicking the next map hotspot.
                        if focus != "academy":
                            back = detail.locator('[data-rc-world-open-map]')
                            back.wait_for(state="visible", timeout=5000)
                            back.click()
                            page.locator('.city-visual .building[data-focus-building="palace"]').wait_for(state="visible", timeout=5000)
                    shot("29-popup-cong-trinh", "#detail-building")

                finally:
                    page.evaluate("()=>{Date.now=window.__CITY_CAPTURE_NOW__;delete window.__CITY_CAPTURE_NOW__;}")

                # F03: verify exact embedded asset identities, route geometry, real click selection,
                # and the three native command panes, without issuing a march or changing gameplay.
                navigate("world")
                page.wait_for_function("""()=>{const m=document.querySelector('.cl-map[data-f03-exact-assets="1"]');
                  return !!m&&[...m.querySelectorAll('img.f03-native-sprite')].every(i=>i.complete&&i.naturalWidth>0);}""", timeout=15000)
                f03_expected={"capital":"nl_city_hall","outpost":"barracks","farm":"farm","river":"nl_city_naval_port",
                    "mine":"mine","village":"nl_city_residence","pass":"art_gate","fort":"walls",
                    "city":"nl_city_state_office","capital2":"nl_city_manor"}
                f03 = page.evaluate("""()=>{const m=document.querySelector('.cl-map'),src=window.__NL_F03_ARCHITECTURE__;
                    return {nodes:[...m.querySelectorAll('[data-cl-node]')].map(n=>({id:n.dataset.clNode,asset:n.dataset.f03Asset,
                      left:n.style.left,top:n.style.top,exact:n.querySelector('img')?.getAttribute('src')===src[n.dataset.f03Asset]})),
                      roads:[...m.querySelectorAll('svg .cl-road')].map(n=>[n.tagName,n.getAttribute('x1'),n.getAttribute('y1'),n.getAttribute('x2'),n.getAttribute('y2'),n.getAttribute('d'),n.getAttribute('points')]),
                      panes:[...document.querySelectorAll('[data-rc-world-pane]')].map(n=>n.dataset.rcWorldPane)};}""")
                assert len(f03["nodes"]) == 10 and len(f03["roads"]) == 18, f"F03 native graph changed: {f03}"
                assert {n["id"]:n["asset"] for n in f03["nodes"]} == f03_expected and all(n["exact"] for n in f03["nodes"]), "F03 exact architecture binding failed"
                assert set(f03["panes"]) == {"march","commanders","field"}, "F03 native command deck missing"
                original = page.locator('.cl-map [data-cl-node].selected').get_attribute('data-cl-node')
                for node_id in f03_expected:
                    node=page.locator(f'.cl-map [data-cl-node="{node_id}"]')
                    node.click(timeout=5000)
                    page.locator(f'.cl-map [data-cl-node="{node_id}"].selected').wait_for(state="visible",timeout=5000)
                page.locator(f'.cl-map [data-cl-node="{original}"]').click(timeout=5000)
                after_graph=page.evaluate("""()=>{const m=document.querySelector('.cl-map');
                    return {nodes:[...m.querySelectorAll('[data-cl-node]')].map(n=>[n.dataset.clNode,n.style.left,n.style.top]),
                    roads:[...m.querySelectorAll('svg .cl-road')].map(n=>[n.tagName,n.getAttribute('x1'),n.getAttribute('y1'),n.getAttribute('x2'),n.getAttribute('y2'),n.getAttribute('d'),n.getAttribute('points')])};}""")
                assert after_graph["nodes"] == [[n["id"],n["left"],n["top"]] for n in f03["nodes"]] and after_graph["roads"] == f03["roads"], "F03 native graph changed during selection"
                print("F03_EXACT_ASSET_NATIVE",json.dumps({"nodes":10,"routes":18,"exact":True,"nativeClicks":10,"panes":f03["panes"]},ensure_ascii=False),flush=True)
                shot("F03-exact-native", ".cl-map[data-f03-exact-assets='1']")
                screens[-1]["f03Native"]={"nodes":10,"routes":18,"assetMap":f03_expected,"nativeClicks":10}

                navigate("city")
                page.locator("#rc-open-menu").click()
                page.wait_for_timeout(120)
                shot("G07-menu-tong", '#rc-global-menu[aria-hidden="false"]')
                page.locator("#rc-global-menu [data-rc-menu-close]").click()
                navigate("campaign")
                stage = page.locator('#view .stage[data-stage="1"]')
                if not stage.count():
                    raise RuntimeError("F02 native stage selector is missing")
                if stage.is_visible():
                    stage.click()
                    page.wait_for_timeout(160)
                shot("F02-chon-ai", '#view .stage[data-stage="1"]')

                # R17: reuse the existing disposable visual fixture to cover all
                # eight native chapters; preserve the three R16 Chapter II shots/GIF.
                # Do not weaken the original stage-1 capture, or claim earned progression.
                fixture_original = page.evaluate("() => window.__P2_QA__.getGame()")
                f02_motion_frames = []

                def f02_motion_sample(count):
                    for _ in range(count):
                        with Image.open(io.BytesIO(page.screenshot(full_page=False))) as frame:
                            f02_motion_frames.append(frame.convert("RGB"))
                        page.wait_for_timeout(100)

                def f02_select_stage(stage_number):
                    # Native setGame replaces #view synchronously; the Royal
                    # composer and fixed-window layout finish in a later frame.
                    # A raw uncomposed stage may look visible briefly, causing
                    # is_visible() to skip the necessary chapter tab. Wait for
                    # the actual chapter-aware DOM, then decide by chapter ID.
                    chapter_id = page.evaluate("""n => window.__NL_RAID_CHAPTERS__().find(c=>c.stages.includes(n)).id""", stage_number)
                    selector = f'#view .stage[data-stage="{stage_number}"]'
                    ready = """expected => {
                        const root=document.querySelector('#view [data-rc-raid-route="1"][data-rc-cinematic]');
                        if(!root||!root.getClientRects().length)return false;
                        const tabs=[...root.querySelectorAll('button[data-rc-chapter-tab]')];
                        const active=tabs.filter(t=>t.getAttribute('aria-current')==='page');
                        const chapter=root.querySelector('[data-nl-chapter]')?.dataset.nlChapter;
                        const chosen=root.querySelector('.stage[data-stage].chosen');
                        const launch=root.querySelector('button[data-battle]');
                        const groups=window.__NL_RAID_CHAPTERS__();
                        const group=groups.find(c=>c.id===chapter);
                        if(tabs.length!==8||active.length!==1||active[0].dataset.rcChapterTab!==chapter||
                           root.dataset.rcCinematic!==chapter?.replace(/^nl-/,'')||
                           !group||!chosen||!launch||chosen.dataset.stage!==launch.dataset.battle||
                           !group.stages.includes(Number(chosen.dataset.stage)))return false;
                        const nodes=[...root.querySelectorAll('.stage[data-stage]')];
                        return nodes.length===28&&nodes.every(n=>n.dataset.rcCinematicOutside===
                          (group.stages.includes(Number(n.dataset.stage))?'0':'1'))&&(!expected||chapter===expected);
                    }"""
                    page.wait_for_function(ready, arg=None, timeout=15000)
                    root = page.locator('#view [data-rc-raid-route="1"][data-rc-cinematic]')
                    active = root.locator('button[data-rc-chapter-tab][aria-current="page"]')
                    if active.get_attribute('data-rc-chapter-tab') != chapter_id:
                        chapter_tab = root.locator(f'button[data-rc-chapter-tab="{chapter_id}"]')
                        assert chapter_tab.is_enabled(), f"Unlocked chapter {chapter_id} is not reachable"
                        chapter_tab.click(timeout=10000)
                        page.wait_for_function(ready, arg=chapter_id, timeout=15000)
                    target = page.locator(selector)
                    target.wait_for(state="visible", timeout=10000)
                    assert target.count() == 1 and target.is_enabled(), f"Stage {stage_number} native button missing or locked"
                    target.click(timeout=10000)
                    page.wait_for_function(ready, arg=chapter_id, timeout=15000)
                    page.wait_for_function("""n => !!document.querySelector(
                        '#view button[data-battle="'+n+'"]') &&
                        !!document.querySelector('#view [data-stage="'+n+'"].chosen[data-rc-cinematic-outside="0"]')
                    """, arg=stage_number, timeout=10000)
                    return selector

                try:
                    for stage_number, label in [(3, "ho-chan"), (4, "hoa-hung"), (5, "ly-giac")]:
                        page.evaluate("""n => {
                            const g=window.__P2_QA__.getGame();
                            g.cleared=Array.from({length:n-1},(_,i)=>i+1);
                            window.__P2_QA__.setGame(g);
                        }""", stage_number)
                        # Capture the native progression presentation before selecting
                        # the next stage. The visual fixture does not represent earned wins.
                        if stage_number > 3:
                            f02_motion_sample(2)
                        selector = f02_select_stage(stage_number)
                        f02_motion_sample(4)
                        page.wait_for_timeout(350)
                        shot(f"F02-II-{stage_number:02d}-{label}-runtime", selector)
                        evidence = page.evaluate("""() => {
                            const root=document.querySelector('#view [data-rc-raid-route="1"]');
                            const box=n=>{if(!n)return null;const r=n.getBoundingClientRect();
                              return {x:r.x,y:r.y,w:r.width,h:r.height,
                                      scroll:n.scrollHeight,client:n.clientHeight};};
                            const body=root?.querySelector('.rc-raid-dossier-body');
                            return {
                              cinematic:root?.dataset.rcCinematic||null,
                              modularPack:root?.dataset.rcF02Pack||null,
                              assetImages:[...(root?.querySelectorAll('img[data-f02-asset]')||[])].map(i=>({id:i.dataset.f02Asset,ready:i.complete&&i.naturalWidth>0})),
                              selected:root?.querySelector('[data-stage].chosen')?.dataset.stage,
                              chapter:root?.querySelector('[data-nl-chapter]')?.dataset.nlChapter,
                              stages:[...(root?.querySelectorAll('[data-stage]')||[])].filter(n=>n.getClientRects().length).map(n=>({id:n.dataset.stage,disabled:n.disabled,name:n.querySelector('strong')?.textContent})),
                              chapters:[...(root?.querySelectorAll('[data-rc-chapter-tab]')||[])].map(n=>({id:n.dataset.rcChapterTab,disabled:n.disabled})),
                              portraits:[...(root?.querySelectorAll('[data-raid-hero-id]')||[])].map(n=>({id:n.dataset.raidHeroId,binding:n.dataset.raidArtBinding,ready:!!n.querySelector('img')?.naturalWidth})),
                              cells:[...(root?.querySelectorAll('[data-nl-intel-slot]')||[])].map(n=>({slot:n.dataset.nlIntelSlot,empty:n.classList.contains('empty'),sprite:n.querySelector('canvas')?.dataset.raidFrameReady||null})),
                              reward:root?.querySelector('.rc-raid-rewards')?.innerText,
                              scene:box(root?.querySelector('.campaign-scene')),
                              body:box(body),grid:box(root?.querySelector('.nl-intel-grid')),
                              launch:box(root?.querySelector('button[data-battle]')),
                              saveVersion:window.__P2_QA__.getGame().version
                            };
                        }""")
                        evidence["visualFixture"] = "QA-only sequential clears; not earned gameplay"
                        screens[-1]["f02ChapterII"] = evidence
                        print("F02_CHAPTER_II", json.dumps(evidence, ensure_ascii=False), flush=True)
                    # One real runtime capture per remaining chapter, at its
                    # final native stage. Each includes all 2-4 local nodes.
                    for stage_number, label in [(2,"I"),(8,"III"),(12,"IV"),(16,"V"),(20,"VI"),(24,"VII"),(28,"VIII")]:
                        page.evaluate("""n => {
                            const g=window.__P2_QA__.getGame();
                            g.cleared=Array.from({length:n-1},(_,i)=>i+1);
                            window.__P2_QA__.setGame(g);
                        }""", stage_number)
                        selector = f02_select_stage(stage_number)
                        page.wait_for_timeout(400)
                        shot(f"F02-R17-{label}-boss-{stage_number:02d}-runtime", selector)
                        evidence = page.evaluate("""() => {
                            const root=document.querySelector('#view [data-rc-raid-route="1"]');
                            const group=window.__NL_RAID_CHAPTERS__().find(c=>c.id===root?.querySelector('[data-nl-chapter]')?.dataset.nlChapter);
                            const stages=[...root.querySelectorAll('.stage[data-stage]')].filter(n=>n.getClientRects().length);
                            const body=root.querySelector('.rc-raid-dossier-body');
                            return {chapter:group?.id,expected:group?.stages,selected:Number(root.querySelector('.stage.chosen')?.dataset.stage),
                              visible:stages.map(n=>Number(n.dataset.stage)),nativeTotal:root.querySelectorAll('.stage[data-stage]').length,
                              tabs:root.querySelectorAll('[data-rc-chapter-tab]').length,pack:root.dataset.rcF02Pack,
                              environment:root.dataset.rcF02Environment,
                              nodes:stages.map(n=>({id:Number(n.dataset.stage),name:n.querySelector('strong')?.textContent,boss:n.dataset.rcRaidBoss==='1',
                                heroId:n.querySelector('[data-raid-hero-id]')?.dataset.raidHeroId||null,portraitReady:!!n.querySelector('.rc-raid-portrait>img')?.naturalWidth,
                                binding:n.dataset.rcF02Identity||null})),
                              body:{height:body.clientHeight,scroll:body.scrollHeight},
                              grid:root.querySelectorAll('[data-nl-intel-slot]').length,
                              launch:Number(root.querySelector('button[data-battle]')?.dataset.battle),
                              reward:root.querySelector('.rc-raid-rewards')?.innerText,
                              saveVersion:window.__P2_QA__.getGame().version};
                        }""")
                        assert evidence["nativeTotal"] == 28 and evidence["tabs"] == 8, "R17 native campaign inventory drift"
                        assert evidence["visible"] == evidence["expected"] and evidence["selected"] == evidence["launch"] == stage_number, "R17 native chapter selection drift"
                        assert evidence["grid"] == 9 and evidence["saveVersion"] == fixture_original["version"], "R17 native formation or Save drift"
                        evidence["visualFixture"] = "QA-only sequential clears; not earned gameplay"
                        screens[-1]["f02R17"] = evidence
                        print("F02_R17_CHAPTER", json.dumps(evidence, ensure_ascii=False), flush=True)
                finally:
                    # The cinematic view hides stages outside its selected chapter.
                    # Restore the disposable fixture, then close this context as before.
                    # Do not click an invisible stage-1 button; the next battle starts
                    # in a fresh independent browser context.
                    page.evaluate("g => window.__P2_QA__.setGame(g)", fixture_original)
                    restored = page.evaluate("() => {const g=window.__P2_QA__.getGame();return {version:g.version,cleared:g.cleared};}")
                    assert restored["version"] == fixture_original["version"] and restored["cleared"] == fixture_original["cleared"], "F02 visual fixture restoration drift"
                if f02_motion_frames:
                    f02_gif = video_dir / "F02-chapter-II-runtime-vfx.gif"
                    f02_motion_frames[0].save(f02_gif, save_all=True, append_images=f02_motion_frames[1:], duration=200, loop=0, optimize=True)
                    next(item for item in screens if item["name"] == "F02-II-05-ly-giac-runtime")["f02Motion"] = {"file":str(f02_gif.relative_to(output.parent)), "sha256":sha256(f02_gif), "samples":len(f02_motion_frames), "method":"actual Chromium frame samples from the disposable visual fixture; playback not realtime"}


                # Record the battle separately, not the preceding navigation montage.
                flow_video = page.video
                flow_context.close()
                if flow_video is None:
                    raise RuntimeError("Gameplay navigation video was not recorded")
                Path(flow_video.path()).replace(video_dir / "gameplay-navigation-1280x720.webm")
                video_context = browser.new_context(viewport=viewport, device_scale_factor=1,
                    record_video_dir=str(video_dir), record_video_size=viewport)
                page = video_context.new_page()
                page.add_init_script("window.__P2_ENABLE_QA__=true;")
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.goto(url, wait_until="domcontentloaded", timeout=180000)
                page.wait_for_timeout(450)
                navigate("campaign")
                launch = page.locator('#view button[data-nlc-action="npc"]:not([disabled])').first
                if not launch.count():
                    raise RuntimeError("Campaign has no native unlocked NPC battle entry")
                stage_id = launch.get_attribute("data-nlc-id")
                expected_launch=page.evaluate("() => __P2_QA__.getGame().slots.map((id,slot)=>id&&__P2_QA__.getGame().hero[id]?.troops>=30?[id,slot]:null).filter(Boolean)")
                launch.click()
                page.wait_for_selector(".nl-premium-battle .battle-canvas-wrap canvas", timeout=10000)
                page.wait_for_timeout(180)
                battle = page.evaluate("""id => {
                  const g=window.__P2_QA__?.getGame?.();
                  const b=window.__P2_QA__?.debugBattle?.();
                  return {ready:!!b,stageId:id,mode:b?.mode,players:b?.p?.length||0,
                          enemies:b?.e?.length||0,saveVersion:g?.version,lineup:(b?.p||[]).map(u=>[u.id,u.slot])};
                }""", stage_id)
                if not battle.get("ready") or battle.get("saveVersion") != 5 or not battle.get("enemies"):
                    raise RuntimeError(f"Native P2 battle did not start from the campaign UI: {battle}")
                if sorted(battle["lineup"])!=sorted(expected_launch):
                    raise RuntimeError(f"BUX03 native launch differs from eligible deployment: {battle['lineup']} vs {expected_launch}")
                shot("30-chien-dau-dang-dien-ra", ".nl-premium-battle .battle-canvas-wrap canvas")
                screens[-1]["battle"] = battle
                live_index = len(screens) - 1
                # BT04: native visible portrait click must select the exact P2 team+slot.
                bt_tile=page.locator('.nl-battle-hero-side.ally .nl-battle-hero-tile[data-bt-key]').first
                bt_key=bt_tile.get_attribute('data-bt-key')
                bt_tile.click(timeout=3000)
                bt_panel=page.locator('.bt-unit-inspector')
                bt_panel.wait_for(state='visible',timeout=3000)
                bt_copy=bt_panel.inner_text()
                if bt_panel.get_attribute('data-bt-key')!=bt_key or not all(x in bt_copy for x in ('HP','Sĩ khí','Đánh thường','Chiến pháp')):
                    raise RuntimeError('BT inspector did not bind actual unit: '+bt_copy)
                bt_scope_fits=bt_panel.evaluate("""root=>{const el=root.querySelector('.bt-scope-preview');if(!el)return true;const a=root.getBoundingClientRect(),b=el.getBoundingClientRect();return b.top>=a.top&&b.bottom<=a.bottom+1&&b.left>=a.left&&b.right<=a.right+1;}""")
                if not bt_scope_fits:
                    raise RuntimeError('BT04 scope preview clipped in actual inspector')
                shot("BT04-unit-inspector",".bt-unit-inspector")
                page.get_by_role('button',name='Đóng chi tiết đạo quân',exact=True).click()
                bt_panel.wait_for(state='hidden',timeout=3000)
                print('BT04 native hero inspection PASS',flush=True)
                intelligence = page.get_by_role("button", name="Quân tình", exact=True)
                roster = page.locator("#battle-mobile-roster")
                if roster.is_visible():
                    raise RuntimeError("Battle intelligence covered the default battlefield")
                hud=page.locator('.nl-premium-battle[data-e03-command-bar]').evaluate("""root=>{
                  const box=e=>e.getBoundingClientRect(),overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
                  const toggle=root.querySelector('.e04-battle-details-toggle'),side=root.querySelector('.nl-battle-hero-side.enemy');
                  const footer=root.querySelector('.battle-footer'),tools=footer.querySelector('.battle-tools'),round=footer.querySelector('#battle-round');
                  const field=root.querySelector('.battle-canvas-wrap'),receipt=root.querySelector(':scope>.bt-action-receipt');
                  const meters=[...root.querySelectorAll('.nlux-team-hp')],header=root.querySelector('.battle-head'),barFits=meters.length===2&&meters.every(m=>{const r=box(m),h=box(header);return r.width>60&&r.height>=5&&r.top>=h.top&&r.bottom<=h.bottom+1;});
                  return {rebuild:root.dataset.nluxRebuild==='combat-r2'&&!!receipt&&!!field&&!overlap(box(receipt),box(field))&&!overlap(box(receipt),box(footer)),barFits,toggleClear:!overlap(box(toggle),box(side)),controls:!!tools&&tools.querySelectorAll('[data-speed]').length===3,
                    statusClear:!!tools&&!overlap(box(round),box(tools)),hit:[...tools.querySelectorAll('button:not(:disabled)')].every(b=>{const r=box(b),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return b.contains(hit);})};
                }""")
                print("E03_HUD "+json.dumps(hud),flush=True)
                if not all(hud.values()):
                    raise RuntimeError("E03 native HUD overlap/hit regression: "+str(hud))
                intelligence.click()
                roster.wait_for(state="visible")
                page.get_by_role("button", name="Ẩn quân tình", exact=True).click()
                roster.wait_for(state="hidden")
                page.locator('[data-speed="3"]').click()
                page.wait_for_selector('#battle-result[data-e04-settled="true"] .result-box', timeout=30000)
                rewards=page.locator('#battle-result[data-e04-settled="true"]').evaluate("""root=>{
                  const summary=root.querySelector('.e04-reward-summary'),tiles=[...(summary?.querySelectorAll('.e04-reward-tile')||[])];
                  const b=window.__P2_QA__.debugBattle();
                  return {won:!!b.won,exact:!summary||tiles.map(t=>t.dataset.e04RewardText).join(' · ')===summary.dataset.e04RewardSource,
                    displayed:tiles.every(t=>t.textContent===t.dataset.e04RewardText),
                    count:tiles.length,nativeButtons:root.querySelectorAll('[data-end-battle],[data-replay-last]').length};
                }""")
                print("E04_REWARD "+json.dumps(rewards),flush=True)
                if not (rewards["exact"] and rewards["displayed"] and rewards["nativeButtons"]==3 and (not rewards["won"] or rewards["count"]>0)):
                    raise RuntimeError("E04 native reward display regression: "+str(rewards))
                shot("31-ket-qua-chien-dau", '#battle-result[data-e04-settled="true"] .result-box')
                before_replay = page.evaluate("""() => {
                  const g=window.__P2_QA__?.getGame?.()||{};
                  return {silver:g.silver,grain:g.grain,merit:g.merit,
                          reportCount:(g.battleReports||[]).length};
                }""")
                page.locator('#battle-result[data-e04-settled="true"] [data-replay-last]').click()
                page.wait_for_function("() => window.__P2_QA__?.debugBattle?.()?.replay===true", timeout=5000)
                page.wait_for_timeout(350)
                replay_layout=page.locator('.nl-premium-battle[data-e05-replay="1"]').evaluate("""root=>{
                  const footer=root.querySelector('.battle-footer'),tools=footer.querySelector('.battle-tools'),seek=footer.querySelector('.replay-seek'),status=footer.querySelector('#battle-round');
                  const box=e=>e.getBoundingClientRect(),overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
                  const slider=seek.querySelector('#replay-slider'),r=box(slider),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                  return {controls:tools.querySelectorAll('[data-replay-toggle],[data-replay-step],[data-replay-reset],[data-end-battle]').length===4,
                    noOverlap:!overlap(box(tools),box(seek))&&!overlap(box(tools),box(status)),
                    sliderHit:slider===hit&&r.width>60};
                }""")
                print("E05_REPLAY_LAYOUT "+json.dumps(replay_layout),flush=True)
                if not all(replay_layout.values()):
                    raise RuntimeError("E05 replay controls overlap/hit regression: "+str(replay_layout))
                shot("32-replay-chien-dau", ".nl-premium-battle")
                after_replay = page.evaluate("""() => {
                  const g=window.__P2_QA__?.getGame?.()||{};
                  return {silver:g.silver,grain:g.grain,merit:g.merit,
                          reportCount:(g.battleReports||[]).length};
                }""")
                if before_replay != after_replay:
                    raise RuntimeError(f"Replay changed native reward/progress state: before={before_replay}, after={after_replay}")
                screens[-1]["replayState"] = {"before": before_replay, "after": after_replay,
                                              "nativeReplay": True, "noDuplicateReward": True}
                page.reload(wait_until="domcontentloaded")
                page.wait_for_timeout(450)
                navigate("replays")
                report_count = page.evaluate("() => window.__P2_QA__?.getGame?.()?.battleReports?.length||0")
                if report_count < 1:
                    raise RuntimeError("G04 did not reload the actual native battle report into Save v5")
                shot("33-chien-bao-sau-tran", "#view")
                screens[-1]["nativeReports"] = report_count
                page.wait_for_timeout(12000)
                video = page.video
                video_context.close()
                if video is None:
                    raise RuntimeError("Battle video was not recorded")
                video_path = Path(video.path())
                target = output.parent / "video" / "battle-runtime-1280x720.webm"
                video_path.replace(target)
                screens[live_index]["video"] = str(target.relative_to(output.parent))
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    if errors:
        raise RuntimeError("JavaScript runtime errors: " + " | ".join(errors))
    return screens


def verify_commercial_awakening(page):
    # Commercial rank-led card: preserve exact quote, native CTA,
    # original material icon and visible layout checks on the new DOM.
    metrics = page.locator('.nlh-root[data-premium-system="awakening"]').evaluate("""async root => {
        const id=root.dataset.heroId,api=window.__NL_CONTENT_C_QA__,game=window.__P2_QA__.getGame();
        const current=api.mobileHeroQuality(id),next=api.mobileHeroNext(id);
        const card=root.querySelector('.nlh-aw-card'),grade=card?.querySelector('.nlh-aw-tier.current');
        const names=[...card?.querySelectorAll('.nlh-aw-transition strong')||[]].map(n=>n.textContent.trim());
        const items=[...card?.querySelectorAll('.nlh-aw-material')||[]],expected=next?.valid?Object.entries(next.material||{}):[];
        const fmt=n=>Number(n).toLocaleString('vi-VN');
        const num=s=>Number(String(s||'').replace(/[^0-9]/g,''));
        await Promise.all(items.flatMap(row=>[...row.querySelectorAll('img.nl-source-material-icon')]).map(i=>i.decode().catch(()=>{})));
        const rows=items.map((row,i)=>{
            const pair=expected[i],have=pair?Number(api.mobileHeroMaterialAvailable(pair[0])):null;
            const amounts=(row.querySelector('b')?.textContent||'').split('/').map(num);
            const sourceId=({'Bánh Bao':'res_26','Bánh bao':'res_26','Thịt':'res_27','Rượu':'res_28'})[pair?.[0]];
            const icon=row.querySelector('img.nl-source-material-icon');
            const rect=row.getBoundingClientRect();
            return {name:pair?.[0],have,required:pair?.[1],height:rect.height,width:rect.width,
                sourceLabel:!!pair&&row.querySelector('small')?.textContent.trim()===pair[0],
                quantityExact:!!pair&&amounts.length===2&&amounts[0]===have&&amounts[1]===Number(pair[1]),
                readinessExact:!!pair&&row.classList.contains(have>=pair[1]?'enough':'missing'),
                artExact:!sourceId||!!icon&&icon.dataset.sourceItemId===sourceId&&
                  icon.getAttribute('src')===window.__NL_PREMIUM_ICONS__?.item?.[sourceId]&&icon.complete&&icon.naturalWidth>0,
                noPurchase:!row.querySelector('button,input,select')};
        });
        const action=card?.querySelector('[data-nlh-action="mobileAwaken"]'),gate=card?.querySelector('.nlh-aw-gate');
        const commander=Number(api.state().mobileCommanderLevel),track=card?.querySelector('.nlh-aw-track');
        const rect=action?.getBoundingClientRect(),well=root.querySelector('.rc-v3-hero-infowell')?.getBoundingClientRect();
        const rankRect=track?.getBoundingClientRect(),switchRect=root.querySelector('[data-rc-hero-open="roster"]')?.getBoundingClientRect();
        const img=root.querySelector('.nlh-profile img.nlh-character');
        const nonoverlap=(a,b)=>!!a&&!!b&&(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1);
        return {heroId:id,saveVersion:game.version,native:!!current&&!!card,gradeSource:current?.growth?.qn||'',
            gradeShown:grade?.getAttribute('aria-label')||'',currentName:names[0]||'',nextName:names[1]||'',nextSource:next?.name||'',
            materialCount:items.length,sourceCount:expected.length,rows,
            artLoaded:!!img&&img.complete&&img.naturalWidth>0,
            gateBadgeExact:!next?.valid||!!gate&&Number(gate.dataset.rcC02Current)===commander&&Number(gate.dataset.rcC02Required)===Number(next.gate),
            gateExact:!next?.valid||!!action&&action.disabled===!api.mobileHeroCanAwaken(id),
            onlyNativeAwaken:(card?.querySelectorAll('[data-nlh-action="mobileAwaken"]').length||0)===(next?1:0),
            actionFits:!action||!!rect&&!!well&&rect.width>0&&rect.left>=well.left-1&&rect.right<=well.right+1,
            headerClear:!!rankRect&&rankRect.width>0&&nonoverlap(rankRect,switchRect)};
    }""")
    print("C02_COMMERCIAL_NATIVE_AWAKENING_VISUAL "+json.dumps(metrics,ensure_ascii=False),flush=True)
    if not (metrics["heroId"] and metrics["saveVersion"] == 5
            and metrics["native"] and metrics["artLoaded"]
            and metrics["gradeShown"] == metrics["gradeSource"] == metrics["currentName"]
            and (not metrics["nextSource"] or metrics["nextSource"] == metrics["nextName"])
            and metrics["materialCount"] == metrics["sourceCount"]
            and all(x["sourceLabel"] and x["quantityExact"] and x["readinessExact"] and x["artExact"] and x["noPurchase"] and x["height"] >= 32 and x["width"]>0 for x in metrics["rows"])
            and metrics["gateBadgeExact"] and metrics["gateExact"]
            and metrics["onlyNativeAwaken"] and metrics["actionFits"] and metrics["headerClear"]):
        raise RuntimeError("C02 commercial source quality/material/action/layout regression: "+str(metrics))
    return metrics


def capture_management_art(html: Path, baseline: Path, output: Path, executable: str | None):
    """One read-only desktop walk per exact build; report only changed views.
    Preserve original pixel evidence, with no synthetic assets or gameplay QA.
    """
    from datetime import datetime, timezone
    from nl_native_pve_a1_browser import open_page, errors
    from nl_hero_ui_routes import open_hero_group, open_tavern
    assert html.name == baseline.name == "index.html"
    receipt = baseline.parent / "qa" / "commit-sha.txt"
    assert receipt.read_text().strip() == "74d358b4e6291347b50821d40a66a96ee44aaf15"
    assert (baseline.parent/"qa"/"index-sha256.txt").read_text().split()[0] == sha256(baseline)
    # Serve both immutable builds locally without serializing the large HTML
    # over the browser protocol. Contexts and storage are independent.
    root = html.parent
    assert baseline.is_relative_to(root)
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)
        def log_message(self, *args): pass
    server = ThreadingHTTPServer(("127.0.0.1",0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    now = datetime(2026,12,24,2,0,tzinfo=timezone.utc)
    captures={}
    import os
    fix_only=os.environ.get("NL_UI_ART_FINAL_FIX")=="1"
    targets={"06-doanh-trai","12-menh-cach","14-thap-thi-luyen","15-dau-truong","18-khoa-ky","21-quoc-gia","22-chien-bao","24-cai-dat","25-tran-phap-tuong"} if fix_only else None
    if fix_only:
        prior=json.loads((output/"prior-manifest.json").read_text(encoding="utf-8"))
        assert prior["sourceCommit"]=="b2116244ac75c92d1170aed6c04082bddb919a1e"
        assert prior["baselineCommit"]==receipt.read_text().strip()
        captures["before"]={name:prior["screens"]["before"][name] for name in targets}
        for name,row in captures["before"].items():
            assert sha256(output/"before"/(name+".png"))==row["sha256"]
            row["reusedBaseline"]=True
    technical=r"\b(?:Wiki|SIMULATED|PROJECT_SIMULATED|descriptor|adapter|Native P2|runtime)\b|AI offline"
    errors.clear()
    try:
        with sync_playwright() as pw:
            options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage"]}
            if executable: options["executable_path"]=executable
            browser=pw.chromium.launch(**options)
            try:
                for label,build in ([("after",html)] if fix_only else [("after",html),("before",baseline)]):
                    rel=build.parent.relative_to(root).as_posix()
                    page=open_page(browser,base_url=origin+("/"+rel if rel!="." else ""),fixed_time=now)
                    page.wait_for_function("()=>!!window.__P2_QA__?.getGame && !!document.querySelector('#app.nl-rc-v3')",timeout=180000)
                    rows={}
                    def settle():
                        page.wait_for_function("()=>!window.__NL_UI_PERF_QA__?.metrics()?.pending",timeout=15000)
                        page.evaluate("()=>document.fonts.ready")
                        page.wait_for_timeout(300)
                    def navigate(tab):
                        dock=page.locator(f'#rc-bottom-dock .nav[data-tab="{tab}"]')
                        if dock.count() and dock.is_visible(): dock.click(timeout=10000)
                        else:
                            menu=page.locator('#rc-global-menu')
                            if menu.get_attribute('aria-hidden')!='false': page.locator('#rc-open-menu:visible').click(timeout=10000)
                            menu.locator(f'.nav[data-tab="{tab}"]').click(timeout=10000)
                        settle()
                    def shot(name):
                        settle()
                        dest=output/label/(name+".png")
                        dest.parent.mkdir(parents=True,exist_ok=True)
                        # Reuse the 23 exact baseline screenshots retained
                        # by the failed run, never recapture if already present.
                        reused=label=="before" and dest.is_file()
                        if not reused:
                            page.screenshot(path=str(dest),animations="disabled")
                        else:
                            with Image.open(dest) as im: assert im.size==(1280,720)
                        rows[name]=page.evaluate("""pattern=>{
                          const v=document.querySelector('#view'),box=v.getBoundingClientRect();
                          const re=new RegExp(pattern,'i');
                          return {screen:document.querySelector('#app').dataset.nlScreen,
                            system:v.querySelector('.nlh-root:not(.nl-pane-hidden)')?.dataset.premiumSystem||null,
                            font:document.fonts.check('600 12px "Be Vietnam Pro"'),
                            visibleTechnical:v.innerText.split('\\n').filter(t=>re.test(t)).slice(0,30),
                            bounds:[box.x,box.y,box.width,box.height],
                            save:__P2_QA__.getGame().version};
                        }""",technical)
                        rows[name]["sha256"]=sha256(dest)
                        rows[name]["reusedBaseline"]=reused
                        (output/(label+"-partial.json")).write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
                    # All primary screens, including locked city and nation as
                    # context checks. Hero systems reuse the native group router.
                    for tab in MAIN_NAMES:
                        if targets is None or MAIN_NAMES[tab] in targets:
                            navigate(tab);shot(MAIN_NAMES[tab])
                    navigate("heroes")
                    for system,name in HERO_NAMES.items():
                        if targets is not None and name not in targets: continue
                        navigate("heroes")
                        if system=="formation":
                            # Retained native compatibility route, already used
                            # by capture_extras; no obsolete button or mutation.
                            page.evaluate("()=>__NL_HERO_SYSTEMS_QA__.selectSystem('formation')")
                            page.wait_for_selector('.nlh-root[data-premium-system="formation"]:visible')
                        else:
                            open_hero_group(page,system)
                        shot(name)
                    if targets is None:
                        navigate("heroes")
                        open_tavern(page);shot("02-tuu-quan")
                    captures[label]=rows
                    page.context.close()
            finally:
                browser.close()
    finally:
        server.shutdown();server.server_close()
    from PIL import ImageChops
    changed=[]
    for name,b in captures["before"].items():
        a=captures["after"][name]
        assert a["save"]==b["save"]==5,(name,a,b)
        with Image.open(output/"before"/(name+".png")) as old,Image.open(output/"after"/(name+".png")) as new:
            assert old.size==new.size==(1280,720)
            diff=ImageChops.difference(old.convert("RGB"),new.convert("RGB"))
            box=diff.getbbox()
            if box:
                changed.append(name)
                board=Image.new("RGB",(1280,1496),"#17232a")
                draw=ImageDraw.Draw(board);font=ImageFont.truetype("DejaVuSans.ttf",18)
                draw.text((12,4),"BEFORE / 74d358b / "+name,font=font,fill="#ead4ab")
                board.paste(old.convert("RGB"),(0,28))
                draw.text((12,752),"AFTER / "+name,font=font,fill="#ead4ab")
                board.paste(new.convert("RGB"),(0,776))
                folder=output/"comparison";folder.mkdir(exist_ok=True)
                board.save(folder/(name+".png"))
    report={"baselineCommit":receipt.read_text().strip(),
      "beforeHtmlSha256":sha256(baseline),"afterHtmlSha256":sha256(html),
      "sourceCommit":subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip(),
      "viewport":[1280,720],"captured":len(captures["before"]),
      "pixelChanged":changed,"screens":captures,"pageErrors":errors,
      "scope":"targeted visual corrections only; prior 26-screen receipt retained" if fix_only else "native primary routes, hero systems, tavern; no transactions; visual review pending"}
    (output/"manifest.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print("MANAGEMENT_ART "+json.dumps({k:v for k,v in report.items() if k!="screens"},ensure_ascii=False),flush=True)
    assert not errors,errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--html", type=Path, default=Path("index.html"))
    parser.add_argument("--out", type=Path, default=Path("qa/e-ui-runtime"))
    parser.add_argument("--executable", default=None)
    parser.add_argument("--c02-only", action="store_true")
    parser.add_argument("--management-baseline", type=Path, default=None)
    args = parser.parse_args()
    html = args.html.resolve()
    if not html.is_file():
        raise SystemExit(f"Canonical game HTML not found: {html}")
    args.out.mkdir(parents=True, exist_ok=True)
    if args.management_baseline:
        capture_management_art(html,args.management_baseline.resolve(),args.out,args.executable)
        return 0
    if args.c02_only:
        from nl_native_pve_a1_browser import open_page, errors
        from nl_hero_ui_routes import open_hero_group
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"],executable_path=args.executable)
            page=open_page(browser)
            page.locator('.nav[data-tab="heroes"]:visible').first.click()
            open_hero_group(page,"awakening")
            page.wait_for_selector('.nlh-aw-card:visible')
            page.locator('.nlh-profile img.nlh-character').evaluate("(img)=>img.decode().catch(()=>{})")
            metrics=verify_commercial_awakening(page)
            page.screenshot(path=str(args.out/"C02-awakening.png"))
            assert not errors,errors
            (args.out/"C02-receipt.json").write_text(json.dumps({"status":"PASS","htmlSha256":sha256(html),"metrics":metrics},ensure_ascii=False,indent=2))
            browser.close()
        return 0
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
    create_e04_runtime_images(png)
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
        "e04ScreenCount": 43,
        "saveVersion": 5,
        "screens": [],
        "nativeRuntimeEvidence": extra,
        "fullOptions": results.get("fullOptions"),
        "battleVideo": {"file": "video/battle-runtime-1280x720.webm",
                        "sha256": sha256(args.out / "video" / "battle-runtime-1280x720.webm")},
        "navigationVideo": {"file": "video/gameplay-navigation-1280x720.webm",
                            "sha256": sha256(args.out / "video" / "gameplay-navigation-1280x720.webm")},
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
    manifest["e04Screens"] = create_e04_comparisons(Path(__file__).resolve().parents[1], args.out, jpg)
    # Fresh capture is technical evidence, never inherited manual approval.
    for row in manifest["e04Screens"]:
        row["status"] = "NOT VISUALLY VERIFIED"
        row["reviewNote"] = "Exact-commit runtime capture; manual approval pending."
    fourup = args.out / "fourup"
    fourup.mkdir(exist_ok=True)
    ids = list(E04_SOURCE_BY_ID)
    manifest["fourUp"] = []
    for start in range(0, len(ids), 4):
        group = ids[start:start+4]
        # Fourth cell in last batch deliberately repeats A01 as locked city context.
        display = group + (["A01"] if len(group) == 3 else [])
        sheet = Image.new("RGB", (2560, 1504), "#21131f")
        draw = ImageDraw.Draw(sheet)
        font = ImageFont.truetype("DejaVuSans.ttf", 19)
        for i, sid in enumerate(display):
            x, y = (i % 2) * 1280, (i // 2) * 752
            title = sid + (" (repeated context)" if i >= len(group) else "") + " | " + results["sourceCommit"][:12]
            draw.text((x + 12, y + 4), title, font=font, fill="#f7e5df")
            with Image.open(jpg / f"{sid}-runtime.jpg") as im:
                sheet.paste(im.convert("RGB"), (x, y + 32))
        dest = fourup / f"E04-{start//4+1:02d}-{group[0]}-{group[-1]}.jpg"
        sheet.save(dest, "JPEG", quality=92, subsampling=0)
        manifest["fourUp"].append({"file": str(dest.relative_to(args.out)), "ids": group, "displayIds": display, "sha256": sha256(dest)})
    assert len(manifest["fourUp"]) == 11 and sum(len(row["ids"]) for row in manifest["fourUp"]) == 43
    results["e04Screens"] = manifest["e04Screens"]
    (args.out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    results_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": "PASS", "sourceCommit": manifest["sourceCommit"],
                      "htmlSha256": manifest["canonicalHtmlSha256"],
                      "mainScreens": manifest["mainScreenCount"],
                      "subscreens": manifest["subscreenCount"],
                      "e04Screens": manifest["e04ScreenCount"],
                      "jpgScreens": len(manifest["screens"])}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
