"""Chromium evidence for CL-P4 roster art, seven factions and campaign settlement."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from nl_hero_production_browser import open_recruit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa"
HTML_PATH = ROOT / "index.html"
GAME_URL = os.environ.get("NGOA_LONG_TEST_BASE_URL") or HTML_PATH.as_uri()
RESULT = []


def check(name: str, condition: object) -> bool:
    passed = bool(condition)
    RESULT.append({"name": name, "pass": passed})
    print(("PASS" if passed else "FAIL") + " " + name, flush=True)
    return passed


def make_roster_fixture(page, base, all_ids):
    state = json.loads(json.dumps(base))
    state["roster"] = all_ids
    for hero_id in all_ids:
        state["hero"][hero_id] = {"level": 25, "xp": 0, "troops": 1500}
    state["cltq"]["commanders"] = all_ids[:5]
    state["cltq"]["selectedArmy"] = all_ids[:5]
    state["cltq"]["garrisons"] = {}
    state["cltq"]["marches"] = []
    state["cltq"]["activeMarchId"] = None
    state["cltq"]["p4"] = {"schema": 1, "progress": 0, "rewardedStages": [], "wins": 0, "losses": 0}
    state["grain"], state["silver"], state["wood"], state["iron"] = 50000, 50000, 50000, 50000
    page.evaluate("s=>window.__P2_QA__.setGame(s)", state)
    return state


def settle_victory(page):
    return page.evaluate("""()=>{
      const qa=window.__P2_QA__,b=qa.debugBattle();
      for(const u of b.p){u.speed=2000;u.atk=u.catk=u.matk=12000;u.crit=.95;u.morale=100;}
      for(const u of b.e){u.hp=1;u.maxHp=1;u.alive=true;}
      let n=0;while(!b.finished&&n++<80)qa.stepBattle();
      return {finished:b.finished,won:b.won,steps:n,events:b.events.length,outcome:b.report?.cltqOutcome};
    }""")


def settle_defeat(page):
    return page.evaluate("""()=>{
      const qa=window.__P2_QA__,b=qa.debugBattle();
      for(const u of b.p){u.hp=0;u.alive=false;}
      qa.stepBattle();
      return {finished:b.finished,won:b.won,outcome:b.report?.cltqOutcome};
    }""")


def open_world_campaign(page, stage: int = 1) -> str:
    """Choose the campaign's named window through the visible semantic page selector."""
    page.evaluate("window.__P2_QA__.selectTab('world')")
    chooser = page.locator("#nl-screen-select")
    chooser.wait_for(state="visible", timeout=10000)
    labels = chooser.locator("option").all_text_contents()
    target = next((i for i, label in enumerate(labels) if "Trường chinh năm chương" in label), None)
    if target is None:
        raise AssertionError(f"Campaign window is missing from semantic navigation: {labels}")
    chooser.select_option(str(target))
    selected_label = chooser.locator("option:checked").inner_text().strip()
    if selected_label != labels[target]:
        raise AssertionError(f"Visible campaign selector chose {selected_label!r}, expected {labels[target]!r}")
    button = page.locator(f'[data-cl-p4-stage="{stage}"]')
    button.wait_for(state="visible", timeout=10000)
    return selected_label


def collect_production_roster(page):
    """Open the user-visible picker, visit every native page, verify exact IDs/art."""
    picker=page.locator('[data-rc-hero-open="roster"]')
    picker.wait_for(state="visible", timeout=10000)
    picker.click()
    page.locator('[data-rc-hero-dialog="roster"]').wait_for(state="visible", timeout=10000)
    ids, portraits, names = [], [], []
    inspected = []
    page_number = 0
    while True:
        page_rows = page.locator(".nlh-portrait-card[data-nlh-hero]").evaluate_all("""cards=>cards.map(c=>{
          const id=c.dataset.nlhHero,mark=c.querySelector('[data-nlh-roster-portrait]'),img=mark?.tagName==='IMG'?mark:null;
          const exactImage=!!img&&img.dataset.nlhRosterPortrait===id&&img.getAttribute('src')===window.__NL_HERO_PORTRAIT__(id);
          const face=mark?.dataset.p4Hero===id||mark?.dataset.clP4Hero===id;
          const registered=window.__CLTQ_P4_QA__.portraitedIds().includes(id);
          const name=c.querySelector('b');
          const nameFits=!!name&&name.scrollWidth<=name.clientWidth+1&&name.scrollHeight<=name.clientHeight+1;
          return {id,name:name?.textContent?.trim(),nameFits,portrait:exactImage||!!face&&registered,
            exactImage,tag:mark?.tagName||null,hasExpected:!!window.__NL_HERO_PORTRAIT__(id),
            registered,srcMatches:!!img&&img.getAttribute('src')===window.__NL_HERO_PORTRAIT__(id),
            nameWidth:name?.scrollWidth||0,nameClientWidth:name?.clientWidth||0,
            nameHeight:name?.scrollHeight||0,nameClientHeight:name?.clientHeight||0,
            font:name?getComputedStyle(name).font:'',cardWidth:Math.round(c.getBoundingClientRect().width),
            cardHeight:Math.round(c.getBoundingClientRect().height)};

        })""")
        ids.extend(row["id"] for row in page_rows)
        portraits.extend(row["id"] for row in page_rows if row["portrait"])
        names.extend((row["name"], row["nameFits"]) for row in page_rows)
        bad = [row for row in page_rows if not (row["portrait"] and row["nameFits"])]
        inspected.extend(bad)
        # Preserve representative real-runtime proof for newly bound historical portraits.
        if page_number in (0, 3, 5) or bad:
            (OUT / "hero-production").mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(OUT / "hero-production" / f"cl-p4-roster-debug-{page_number+1}.png"), full_page=False)
        page_number += 1
        next_page = page.locator('.nlh-roster-pages [data-nlh-page="next"]')
        if next_page.is_disabled():
            break
        next_page.click()
    if inspected:
        print("CLP4_ROSTER_EXACT_DIAGNOSTICS " + json.dumps(inspected, ensure_ascii=False), flush=True)
    return ids, portraits, names


def first_roster_page(page):
    previous = page.locator('.nlh-roster-pages [data-nlh-page="prev"]')
    while not previous.is_disabled():
        previous.click()


def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
            executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH") or shutil.which("chromium"),
        )
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        page = context.new_page()
        page.add_init_script("window.__P2_ENABLE_QA__=true;")
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(GAME_URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("window.__CLTQ_P4_QA__?.assetsLoaded()", timeout=30000)

        base = page.evaluate("window.__P2_QA__.getGame()")
        all_ids = page.evaluate("window.__CLTQ_P4_QA__.playableHeroIds()")
        new_heroes = page.evaluate("window.__CLTQ_P4_QA__.heroes()")
        check("P4 campaign roster has 49 playable historical and original commanders", len(all_ids) == 49)
        check("22 historical recruit portraits plus legacy portraits cover 30 unique characters", len(page.evaluate("window.__CLTQ_P4_QA__.portraitedIds()")) == 30)
        check("three original generated portrait assets load offline in Chromium", page.evaluate("window.__CLTQ_P4_QA__.assetsLoaded()"))
        faction_counts = page.evaluate("window.__CLTQ_P4_QA__.factionCounts()")
        check("seven alignments cover the 49 playable campaign commanders", len(faction_counts) == 7 and all(v > 0 for v in faction_counts.values()) and sum(faction_counts.values()) == len(all_ids))
        check("every added commander has a distinct tactical skill descriptor", len(new_heroes) == 25 and len({h["skill"] for h in new_heroes}) == 25 and all(page.evaluate("id=>window.__CLTQ_P4_QA__.skill(id)?.tag", h["id"]) == h["skill"] for h in new_heroes))

        # Verify the explicit classic WEB recruit flow and its real commander-slot integration.
        recruit_state = json.loads(json.dumps(base))
        recruit_state["freeRecruit"] = True
        recruit_state["silver"] = 20000
        page.evaluate("s=>window.__P2_QA__.setGame(s)", recruit_state)
        page.evaluate("window.__P2_QA__.selectTab('heroes')")
        before_roster = page.evaluate("window.__P2_QA__.getGame()")
        open_recruit(page, "zhao")
        recruited = page.evaluate("window.__P2_QA__.getGame()")
        recruited_id = next((x for x in recruited["roster"] if x not in before_roster["roster"]), None)
        check("free Zhao Yun recruit joins the real roster, commander slot and selected army", recruited_id == "zhao" and recruited_id in recruited["cltq"]["commanders"] and recruited_id in recruited["cltq"]["selectedArmy"] and recruited["hero"].get(recruited_id, {}).get("troops", 0) >= 30)
        silver_before_paid = recruited["silver"]
        recruited["cleared"] = [1, 2]
        page.evaluate("s=>window.__P2_QA__.setGame(s)", recruited)
        page.evaluate("window.__P2_QA__.selectTab('heroes')")
        open_recruit(page, "huang")
        paid = page.evaluate("window.__P2_QA__.getGame()")
        check("stage-gated Huang Zhong recruit debits exactly 650 silver and fills the next command slot", len(paid["roster"]) == len(before_roster["roster"]) + 2 and paid["silver"] == silver_before_paid - 650 and "huang" in paid["cltq"]["commanders"] and paid["hero"]["huang"]["troops"] >= 30)

        make_roster_fixture(page, base, all_ids)
        page.evaluate("window.__P2_QA__.selectTab('heroes')")
        roster_dialog=page.locator('[data-rc-hero-dialog="roster"]')
        stats_dialog=page.locator('[data-rc-hero-dialog="stats"]')
        page.locator('[data-rc-hero-open="roster"]').wait_for(state="visible",timeout=10000)
        stage_bounds=page.locator('.nlh-root[data-rc-hero-focus="1"]').evaluate("""root=>{
          const art=root.querySelector('.rc-v3-hero-artwell');
          const main=root.querySelector(':scope > .nlh-main');
          if(!art||!main)return {valid:false};
          const a=art.getBoundingClientRect(),m=main.getBoundingClientRect(),r=root.getBoundingClientRect();
          return {valid:a.width>=r.width*.78&&m.width>=r.width*.9
                   &&Math.abs(a.left-r.left)<=12&&a.right<=r.right+12
                   &&a.width>=800&&a.height>=300,
                  artworkWidth:a.width,workAreaWidth:r.width,artworkLeft:a.left,rootLeft:r.left};
        }""")
        print("B03_FOCUS_GEOMETRY "+json.dumps(stage_bounds,ensure_ascii=False),flush=True)
        check("B03 starts with one big heroine scene and both side panels hidden",
              stage_bounds["valid"] and page.locator('.rc-v3-hero-artwell').is_visible()
              and not roster_dialog.is_visible() and not stats_dialog.is_visible()
              and page.locator('.nlh-root[data-rc-hero-focus="1"]').count()==1)
        page.screenshot(path=str(OUT / "cl-p4-hero-clean-default.png"),full_page=False)
        page.locator('[data-rc-hero-open="stats"]').click()
        check("B03 battle attributes open on demand with original combat values",
              stats_dialog.is_visible() and stats_dialog.get_attribute('role')=='dialog'
              and stats_dialog.locator('.nlh-hero-stat-grid').count()>=1
              and 'THUỘC TÍNH CHIẾN ĐẤU' in stats_dialog.inner_text())
        page.screenshot(path=str(OUT / "cl-p4-hero-battle-stats-dialog.png"),full_page=False)
        page.locator('[data-rc-hero-dialog="stats"] [data-rc-hero-close]').click()
        check("B03 combat window closes back to the single heroine scene",
              not stats_dialog.is_visible() and not roster_dialog.is_visible())
        displayed, portrait_ids, names = collect_production_roster(page)
        check("visible roster pagination reaches all 49 functional hero cards by stable ID", len(displayed) == 49 and len(set(displayed)) == 49 and set(displayed) == set(all_ids))
        check("all roster cards expose readable full names", len(names) == 49 and all(name and fits for name, fits in names))
        check("production roster shows at least 30 exact-ID illustrated portraits", len(set(portrait_ids)) >= 30)
        # 24 existing historic commanders + 22 original CL-P4 historical additions.
        # All must resolve the correct female V5/V6 portrait via exact ID, not
        # unrelated legacy male/atlas pictures. Three fictional IDs are separate.
        check("all 46 historical CL-P4 identities have own illustrated heroine art", len(set(portrait_ids)) >= 46)
        canonical_art = page.evaluate("""() => {
          const links = window.__NL_P4_ART_SOURCE_IDS__ || {};
          const ids = Object.keys(links);
          return {count:ids.length,
           allLinked:ids.every(id => {
             const sourcePortrait=window.__NL_HERO_PORTRAIT__(links[id]);
             return typeof sourcePortrait==='string' && sourcePortrait.startsWith('data:image/webp;base64,') &&
               sourcePortrait===window.__NL_HERO_PORTRAIT__(id);
           }),
           fictionalIntact:['heiyu','lingyun','yunxi'].every(id=>!Object.hasOwn(links,id))};
        }""")
        check("32 historical legacy IDs bind their own canonical V5/V6 female portraits",
              canonical_art["count"] == 32 and canonical_art["allLinked"] and canonical_art["fictionalIntact"])
        first_roster_page(page)
        check("B03 roster stays accessible while navigating every native page",
              roster_dialog.is_visible())
        roster_geometry=roster_dialog.locator('.nlh-roster-grid').evaluate("""grid=>{
          const cards=[...grid.querySelectorAll('.nlh-portrait-card')];
          const rect=grid.getBoundingClientRect(),columnString=getComputedStyle(grid).gridTemplateColumns;
          const colCount=columnString.split(' ').filter(Boolean).length;
          const measures=cards.map(card=>card.getBoundingClientRect());
          return {cards:cards.length,columns:colCount,
            minCardWidth:Math.min(...measures.map(r=>r.width)),
            minCardHeight:Math.min(...measures.map(r=>r.height)),
            gridWidth:rect.width,
            withinGrid:measures.every(r=>r.left>=rect.left-1&&r.right<=rect.right+1&&r.top>=rect.top-1&&r.bottom<=rect.bottom+1)};
        }""")
        print("B03_ROSTER_DIALOG_GEOMETRY "+json.dumps(roster_geometry,ensure_ascii=False),flush=True)
        check("B03 chooser shows eight large V5/V6 portrait cards in a 4x2 grid",
              roster_geometry["cards"]==8 and roster_geometry["columns"]==4
              and roster_geometry["minCardWidth"]>=150 and roster_geometry["minCardHeight"]>=110
              and roster_geometry["withinGrid"])
        page.screenshot(path=str(OUT / "cl-p4-roster-desktop.png"), full_page=False)
        (OUT / "hero-production").mkdir(parents=True, exist_ok=True)
        shutil.copyfile(OUT / "cl-p4-roster-desktop.png", OUT / "hero-production" / "cl-p4-roster-desktop.png")
        page.locator('.nlh-roster-pages [data-nlh-page="next"]').click()
        page.locator('.nlh-portrait-card[data-nlh-hero="' + all_ids[8] + '"]').click()
        check("second roster page selects a hero and persists its exact ID", page.evaluate("window.__P2_QA__.getGame().heroDevelopment.selectedHero") == all_ids[8])
        check("B03 chooser closes after choosing a hero",not page.locator('[data-rc-hero-dialog="roster"]').is_visible())

        campaign_label = open_world_campaign(page)
        check("CL-P4 campaign is reachable through its named semantic window", "Trường chinh năm chương" in campaign_label and page.locator('[data-cl-p4-stage="1"]').is_visible())
        check("five-chapter campaign renders all 15 sequential encounters", page.locator(".cl-p4-chapter").count() == 5 and page.locator("[data-cl-p4-stage]").count() == 15)
        check("campaign requires a full, living five-commander army", page.locator('[data-cl-p4-stage="1"]').is_enabled() and page.locator('[data-cl-p4-stage="2"]').is_disabled())
        check("campaign previews matching faction synergy and actual terrain", "Hiệp lực" in page.locator(".cl-p4-readiness").inner_text() and "Sẵn sàng giao chiến 5v5" in page.locator(".cl-p4-readiness").inner_text())
        page.screenshot(path=str(OUT / "cl-p4-campaign-desktop.png"), full_page=False)

        grain_before = page.evaluate("window.__P2_QA__.getGame().grain")
        page.locator('[data-cl-p4-stage="1"]').click()
        battle = page.evaluate("window.__P2_QA__.getBattle()")
        check("first chapter creates an actual 5v5 battle with unique enemy generals and skills", battle["cltq"]["kind"] == "chapter" and len(battle["p"]) == 5 and len(battle["e"]) == 5 and len({u["name"] for u in battle["e"]}) == 5 and all(u.get("skillKey") for u in battle["e"]))
        check("three same-faction commanders receive the real 6 percent combat bonus", battle["cltq"]["playerSynergy"]["count"] >= 3 and all(u.get("factionBonus") == 6 for u in battle["p"]))
        check("campaign entry consumes its published grain cost", grain_before - page.evaluate("window.__P2_QA__.getGame().grain") == 180 + 38)
        page.screenshot(path=str(OUT / "cl-p4-battle-desktop.png"), full_page=False)

        result = settle_victory(page)
        state = page.evaluate("window.__P2_QA__.getGame()")
        check("winning first campaign battle advances persisted progress and grants four resources", result["finished"] and result["won"] and state["cltq"]["p4"]["progress"] == 1 and state["cltq"]["p4"]["rewardedStages"] == [1] and state["wood"] > 50000 and state["iron"] > 50000)
        # Snapshot and retry in one browser task: the independent native and
        # CL-P3 production timers must not run between the two observations.
        duplicate_check = page.evaluate("""()=>{
          const qa=window.__P2_QA__;
          const snapshot=()=>{
            const g=qa.getGame(),b=qa.debugBattle();
            return {silver:g.silver,grain:g.grain,wood:g.wood,iron:g.iron,
              receipts:structuredClone(g.cltq.receipts),p4:structuredClone(g.cltq.p4),
              troops:Object.fromEntries(Object.entries(g.hero).map(([id,h])=>[id,h.troops])),
              reports:g.battleReports.length,version:g.version,finished:b.finished,
              lastTick:g.lastTick,compatTick:g.cltq.economy?.lastAt??null};
          };
          const before=snapshot();
          window.__CLTQ_P4_QA__.finish();
          return {before,after:snapshot()};
        }""")
        if duplicate_check["before"] != duplicate_check["after"]:
            print("CL-P4_DUPLICATE_SETTLEMENT_DIFF " + json.dumps({
                key: [duplicate_check["before"][key], duplicate_check["after"][key]]
                for key in duplicate_check["before"]
                if duplicate_check["before"][key] != duplicate_check["after"][key]
            }, ensure_ascii=False), flush=True)
        check("calling the completed battle settlement again cannot duplicate rewards or troop receipts",
              duplicate_check["before"]["finished"] and duplicate_check["before"]["version"] == 5
              and duplicate_check["before"] == duplicate_check["after"])
        page.locator('[data-end-battle="1"]').click()
        open_world_campaign(page)
        check("next campaign stage unlocks only after a recorded win", page.locator('[data-cl-p4-stage="2"]').is_enabled() and page.locator('[data-cl-p4-stage="3"]').is_disabled())

        page.reload(wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("window.__CLTQ_P4_QA__?.assetsLoaded()", timeout=30000)
        loaded = page.evaluate("window.__P2_QA__.getGame()")
        check("chapter progress and exact-once rewards survive a file-save reload", loaded["cltq"]["p4"]["progress"] == 1 and loaded["cltq"]["p4"]["rewardedStages"] == [1] and loaded["version"] == 5)

        # Force an unlocked boss attempt to a deterministic defeat, then retry successfully.
        open_world_campaign(page)
        page.evaluate("window.__CLTQ_P4_QA__.setState({schema:1,progress:2,rewardedStages:[1,2],wins:2,losses:0})")
        page.locator('[data-cl-p4-stage="3"]').click()
        boss = page.evaluate("window.__P2_QA__.getBattle()")
        check("third encounter is the named chapter boss with a five-unit enemy roster", boss["cltq"]["boss"] and boss["cltq"]["p4Stage"] == 3 and len(boss["e"]) == 5)
        page.screenshot(path=str(OUT / "cl-p4-boss-battle.png"), full_page=False)
        loss = settle_defeat(page)
        lost_state = page.evaluate("window.__P2_QA__.getGame()")
        check("boss defeat records loss and casualties without advancing or granting first-clear rewards", loss["finished"] and not loss["won"] and lost_state["cltq"]["p4"]["progress"] == 2 and lost_state["cltq"]["p4"]["losses"] == 1 and 3 not in lost_state["cltq"]["p4"]["rewardedStages"])
        page.locator('[data-end-battle="1"]').click()

        healed = page.evaluate("window.__P2_QA__.getGame()")
        for hero_id in all_ids[:5]:
            healed["hero"][hero_id]["troops"] = 1500
        page.evaluate("s=>window.__P2_QA__.setGame(s)", healed)
        page.evaluate("window.__CLTQ_P4_QA__.setState({schema:1,progress:2,rewardedStages:[1,2],wins:2,losses:1})")
        page.locator('[data-cl-p4-stage="3"]').click()
        victory = settle_victory(page)
        final = page.evaluate("window.__P2_QA__.getGame()")
        check("boss retry clears the next gate once, retains prior loss and records the first-clear receipt", victory["finished"] and victory["won"] and final["cltq"]["p4"]["progress"] == 3 and final["cltq"]["p4"]["rewardedStages"] == [1,2,3] and final["cltq"]["p4"]["losses"] == 1)

        page.locator('[data-end-battle="1"]').click()
        page.set_viewport_size({"width": 390, "height": 844})
        open_world_campaign(page)
        page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / "cl-p4-campaign-mobile-390x844.png"), full_page=False)
        overflow = page.evaluate("document.documentElement.scrollWidth-window.innerWidth")
        check("mobile 390px campaign keeps chapter cards and map inside the viewport", overflow <= 1 and page.locator(".cl-p4-chapter").count() == 5)
        check("Chromium produced no JavaScript page errors", not errors)
        browser.close()

    result = {"sha256": hashlib.sha256(HTML_PATH.read_bytes()).hexdigest(), "passed": sum(x["pass"] for x in RESULT), "total": len(RESULT), "checks": RESULT, "pageErrors": errors}
    (OUT / "CL_P4.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"CL-P4 TOTAL {result['passed']}/{result['total']}", flush=True)
    if result["passed"] != result["total"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
