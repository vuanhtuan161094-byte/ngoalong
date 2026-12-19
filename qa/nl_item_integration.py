#!/usr/bin/env python3
"""Group08 real Chromium focused gate: item UI, combat bonus, Save v5 and receipts.

Run AFTER tools/build_ngoa_long_items_v1.py. Never substitutes for full
legacy regression, real device QA or publisher-source provenance.
"""
from __future__ import annotations

import json
import mmap
import os
from pathlib import Path
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML_PATH = ROOT / "index.html"
SAVE_KEY = "muu_dinh_tam_quoc_v1"
STUB = """window.__P2_ENABLE_QA__=true;
const __nlStore=__NL_STORE__;
Object.defineProperty(window,'localStorage',{configurable:true,value:{
getItem:k=>Object.prototype.hasOwnProperty.call(__nlStore,k)?__nlStore[k]:null,
setItem:(k,v)=>__nlStore[k]=String(v),
removeItem:k=>delete __nlStore[k],
clear:()=>Object.keys(__nlStore).forEach(k=>delete __nlStore[k])
}});"""
checks: list[tuple[str,bool]] = []
errors: list[str] = []


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()


def check(name: str, result: bool) -> None:
    status = bool(result)
    checks.append((name, status))
    print(("PASS " if status else "FAIL ") + name, flush=True)


def open_page(browser, stored: str | None = None, width: int = 1280):
    page = browser.new_page(viewport={"width": width, "height": 720 if width > 500 else 850})
    page.on("pageerror", lambda error: errors.append(str(error)))
    script = STUB.replace("__NL_STORE__", json.dumps(
        {} if stored is None else {SAVE_KEY: stored}, ensure_ascii=False))
    page.add_init_script(script)
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html",
              wait_until="domcontentloaded", timeout=120000)
    return page


def state(page):
    return page.evaluate("window.__P2_QA__.getGame()")


def visible_window(page, selector):
    elements = page.locator(selector)
    # Preserve the active panel and its shop filter when the target is already visible.
    for element_index in range(elements.count()):
        element = elements.nth(element_index)
        if element.is_visible():
            return element
    chooser = page.locator("#nl-screen-select")
    if chooser.count():
        options = chooser.locator("option")
        for index in range(options.count()):
            chooser.select_option(str(index))
            page.wait_for_timeout(80)
            for element_index in range(elements.count()):
                element = elements.nth(element_index)
                if element.is_visible():
                    return element
    raise AssertionError(f"No visible pane contains {selector}")


def select_native_equipment_card(page, key):
    # D09 shows one native card at a time. Select its visible exact-ID tile,
    # rather than attempting to click the hidden original transaction button.
    armory=page.locator('[data-d09-armory]:visible')
    if armory.count():
        tile=visible_window(page, '[data-d09-select="'+key+'"]')
        tile.click(timeout=5000)


def main() -> None:
    with HTML_PATH.open("rb") as html_file:
        with mmap.mmap(html_file.fileno(), 0, access=mmap.ACCESS_READ) as content:
            if content.find(b"NL-ITEMS-INJECTED-BY-BUILDER") < 0:
                raise RuntimeError("NL item integration block missing from built canonical HTML")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            headless=True,
            executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH") or shutil.which("chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = open_page(browser)
        counts = page.evaluate("window.__NL_ITEM_QA__.getCounts()")
        check("810 playable gear, with 399 Mobile and 392 reference gear",
              counts.get("playable") == 810 and counts.get("projectPlayable") == 411 and
              counts.get("mobilePlayable") == 399 and counts.get("sourceRouteGear") == 114 and
              counts.get("fallbackRouteGear") == 285 and counts.get("references") == 392)
        item_counts = page.evaluate("window.__NL_ITEM_QA__.getItemCounts()")
        event_probe = page.evaluate("window.__NL_ITEM_QA__.eventCollectionProbe()")
        print("NL_ITEM_EVENT_COLLECTION_PROBE " + json.dumps(event_probe, ensure_ascii=False), flush=True)
        check("Mobile event collection has nine runtime tokens and receipt-protected simulated rewards",
              item_counts.get("eventCollectionTokens") == 9 and event_probe.get("ok") is True and
              event_probe.get("tokenCount") == 5 and event_probe.get("classification") == "SIMULATED_EVENT_REWARD" and
              event_probe.get("silverReward") == 2000 and event_probe.get("grainReward") == 500)
        print("NL_ITEM_WIKI_FALLBACK_COUNTS " + json.dumps({key:item_counts.get(key) for key in (
            "sourceGenericFallbacks","sourceTypedFallbacks","sourceUntypedFallbacks",
            "sourceChoiceMaterialCrates","sourceChoiceMaterialOptions")},ensure_ascii=False),flush=True)
        check("eight Mobile Wiki stone chests expose all 32 named material choices",
              item_counts.get("sourceChoiceMaterialCrates") == 8 and item_counts.get("sourceChoiceMaterialOptions") == 32)
        pig_probe = page.evaluate("window.__NL_ITEM_QA__.sourceBundleProbe('635')")
        print("NL_ITEM_LUCKY_GOLD_PIG_PROBE " + json.dumps(pig_probe, ensure_ascii=False), flush=True)
        check("source 635 grants its Wiki gold range, simulated silver and receipt-protected Save-v5 reward",
              pig_probe.get("ok") is True and pig_probe.get("route") == "lucky-gold-pig" and
              pig_probe.get("classification") == "SOURCE_EXACT_GOLD_RANGE_SIMULATED_SILVER" and
              128 <= pig_probe.get("goldReward", 0) <= 188 and pig_probe.get("silverReward") == 1000 and
              pig_probe.get("duplicate") is True and pig_probe.get("saveVersion") == 5)
        vip11_probe = page.evaluate("window.__NL_ITEM_QA__.sourceBundleProbe('588')")
        print("NL_ITEM_VIP11_BUNDLE_PROBE " + json.dumps(vip11_probe, ensure_ascii=False), flush=True)
        vip_outputs = vip11_probe.get("outputs", [])
        check("source 588 settles exact VIP11 material quantities, simulated book/avatar mappings and replay-safe Save-v5 rewards",
              vip11_probe.get("ok") is True and vip11_probe.get("route") == "named-loot-all" and
              vip11_probe.get("classification") == "SOURCE_EXACT_QUANTITIES_SIMULATED_WALLET_ADAPTER" and
              {row.get("name"): row.get("actual") for row in vip_outputs} == {
                  "Hình VIP11": 1, "Băng Tuyết Liên": 2000, "Linh Chi Rừng": 1000,
                  "Hà Thủ Ô Trăm Năm": 300, "Đan Thư Thiết Quyển": 500, "Lăng La": 188} and
              vip11_probe.get("duplicate") is True and vip11_probe.get("saveVersion") == 5)
        original = state(page)
        check("Save schema v5 preserved and new item ledger exists",
              original["version"] == 5 and
              isinstance(original.get("nlItemsV1", {}).get("receipts"), dict))
        page.locator('.nav[data-tab="equipment"]').click()
        visible_window(page, '[data-nl-item-bridge]')
        check("group 04 seven-slot equipment interface mounted",
              page.locator('[data-nl-item-bridge]').count() == 1 and
              page.locator('.nli-slot').count() == 7)
        check("legacy shop remains available for previous 19 project gear",
              page.locator('[data-buy]').count() == 19)
        visible_window(page, '[data-nli-shop="1"]').click()
        # Search by real source name before requiring the exact ID; never assume
        # a particular entry occupies page one of the paginated 810-item shop.
        visible_window(page, '[data-nli-search="1"]').fill("Thiết Kiếm")
        select_native_equipment_card(page, 'id:mdt-equip02-1')
        purchase = visible_window(page, '[data-nli-action="buy"][data-item="mdt-equip02-1"]')
        check("new project equipment is purchasable from real game screen",
              purchase.count() == 1 and purchase.is_enabled())
        purchase.click()
        bought = state(page)
        selected = next((x for x in bought["items"] if x["base"] == "mdt-equip02-1"), None)
        check("purchase debits Bạc/Lương exactly once and retains historical Sắt",
              selected is not None and original["silver"] - bought["silver"] == 920+154*4 and
              original["grain"] - bought["grain"] == (154+1)//2 and
              original["iron"] == bought["iron"])
        visible_window(page, '[data-nli-shop="0"]').click()
        if selected:
            # Fail fast with a state/UI snapshot rather than waiting 30 seconds
            # for a locator that is absent after rerender.
            snap = page.evaluate("""uid=>({
                hero:window.__P2_QA__.getGame().roster[0],
                items:window.__P2_QA__.getGame().items.filter(x=>x.uid===uid),
                equipButtons:[...document.querySelectorAll('[data-nli-action="equip"]')]
                  .map(x=>({uid:x.getAttribute('data-uid'),disabled:x.disabled})),
                bridgeCount:document.querySelectorAll('[data-nl-item-bridge]').length,
                shopButton0:document.querySelector('[data-nli-shop="0"]')?.outerHTML,
                itemCards:[...document.querySelectorAll('.nli-gear')].slice(0,5)
                  .map(x=>x.outerHTML.slice(0,500))
              })""", selected["uid"])
            print("NL_ITEM_UI_AFTER_SHOP_SWITCH " + json.dumps(snap,ensure_ascii=False), flush=True)
            select_native_equipment_card(page, 'uid:'+str(selected["uid"]))
            target = visible_window(page, '[data-nli-action="equip"][data-uid="' + selected["uid"] + '"]')
            check("newly bought item visible in real bag UI after shop switch",
                  target.count() == 1)
            if target.count() == 1:
                target.click(timeout=1500)
        equipped = state(page)
        hero = equipped["roster"][0]
        actual_bonus = page.evaluate("h=>window.__NL_ITEM_QA__.bonus(h)", hero)
        legacy_qa_bonus = page.evaluate("h=>window.__NL_R03_QA__.equipmentStats(h)", hero)
        check("battle equipment bonuses resolve through new single authoritative resolver",
              selected is not None and
              equipped["gear"][hero]["weapon"] == selected["uid"] and
              actual_bonus["weaponAtk"] == 8 and actual_bonus == legacy_qa_bonus)
        if selected:
            select_native_equipment_card(page, 'uid:'+str(selected["uid"]))
            visible_window(page, '[data-nli-action="reinforce"][data-uid="' + selected["uid"] + '"]').click()
        enhanced = state(page)
        bonus_after = page.evaluate("h=>window.__NL_ITEM_QA__.bonus(h)", hero)
        check("enhance spends game resources and raises actual battle stats",
              selected is not None and
              next(x for x in enhanced["items"] if x["uid"] == selected["uid"])["lv"] == 2
              and bonus_after["weaponAtk"] > actual_bonus["weaponAtk"]
              and enhanced["silver"] == equipped["silver"] - 770
              and enhanced["grain"] == equipped["grain"] - 53
              and enhanced["iron"] == equipped["iron"])

        # QA-only semantic test: run the same settlement adapter twice, then reload
        # without granting extra items. This is NOT evidence of full 28-stage combat QA.
        award1 = page.evaluate("window.__NL_ITEM_QA__.settleStage(4)")
        post_award = state(page)
        award2 = page.evaluate("window.__NL_ITEM_QA__.settleStage(4)")
        repeated = state(page)
        check("one campaign reward receipt; duplicate settlement has no loot",
              award1 and not award2 and post_award["items"] == repeated["items"] and
              post_award["nlItemsV1"]["receipts"].get("nli:stage:4") is not None)
        # Persist to real fixture backing localStorage before reloading.
        saved = page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
        page2 = open_page(browser, saved)
        restored = state(page2)
        check("Save/reload preserves item UID, bonus, receipts and v5 key",
              restored["version"] == 5 and
              restored["items"] == repeated["items"] and
              restored["gear"][hero] == repeated["gear"][hero] and
              restored["nlItemsV1"]["receipts"] == repeated["nlItemsV1"]["receipts"])
        no_regrant = page2.evaluate("window.__NL_ITEM_QA__.settleStage(4)")
        check("replay/repeated settlement after reload remains exactly-once",
              not no_regrant and len(state(page2)["items"]) == len(restored["items"]))

        # A pre-Group04 Save v5 with already-cleared stages must NOT retro-grant loot.
        old = dict(restored)
        old.pop("nlItemsV1", None)
        old["cleared"] = [1, 2, 3, 4]
        old_page = open_page(browser, json.dumps(old, ensure_ascii=False))
        legacy = state(old_page)
        check("v5 migration preserves cleared stages and snapshots historic baseline",
              legacy["version"] == 5 and legacy["cleared"] == [1, 2, 3, 4]
              and set(legacy["nlItemsV1"]["rewardBaseline"]) == {1, 2, 3, 4})
        before = len(legacy["items"])
        check("old completed stages do not pay retroactive duplicate equipment",
              not old_page.evaluate("window.__NL_ITEM_QA__.settleStage(4)") and
              len(state(old_page)["items"]) == before)

        mobile = open_page(browser, saved, width=390)
        mobile.locator('.nav[data-tab="equipment"]').click()
        visible_window(mobile, '[data-nli-shop="1"]').click()
        # E04 compact equipment has an intentional three-card page, not the
        # legacy 30-card list. Keep the pagination gate exact and verify
        # actual stable item IDs, total pages and no duplicate next-page rows.
        shop_panel=mobile.locator('.nli-panel:visible')
        assert shop_panel.count()==1
        buy=shop_panel.locator('[data-nli-action="buy"]')
        first_ids=buy.evaluate_all("els=>els.map(e=>e.dataset.item)")
        total=int(shop_panel.locator('[data-nli-result-count]').get_attribute('data-nli-result-count'))
        pages=(total+2)//3
        next_page=shop_panel.locator('[data-nli-page="1"]')
        check("mobile shop paginates expanded gear without rendering a huge list",
              total>30 and len(first_ids)==3 and len(set(first_ids))==3 and
              all(first_ids) and next_page.count()==1 and next_page.is_visible() and
              next_page.is_enabled() and f'Trang 1/{pages}' in shop_panel.locator('.nli-pages').inner_text())
        next_page.click()
        second_ids=buy.evaluate_all("els=>els.map(e=>e.dataset.item)")
        check("mobile equipment next page navigates within current panel",
              f'Trang 2/{pages}' in shop_panel.locator('.nli-pages').inner_text() and
              len(second_ids)==3 and len(set(second_ids))==3 and all(second_ids) and
              not set(first_ids).intersection(second_ids) and
              int(shop_panel.locator('[data-nli-result-count]').get_attribute('data-nli-result-count'))==total)
        visible_window(mobile, '[data-nli-search]').fill('Thanh Cương Kiếm')
        check("mobile equipment search filters the current shop",
              mobile.locator('.nli-gear').count() >= 1 and
              all('Thanh Cương Kiếm' in text for text in
                  mobile.locator('.nli-gear header strong').all_inner_texts()))
        visible_window(mobile, '[data-nli-shop="0"]').click()
        visible_window(mobile, '[data-nli-search]').fill('')
        visible_window(mobile, '[data-nli-item-mode="wiki"]').click()
        visible_window(mobile, '[data-nli-item-search]').fill('khong-co-san-pham-nay')
        check("mobile warehouse Wiki browser search remains read-only",
              mobile.locator('[data-nli-items-results="0"]').count() == 1 and
              mobile.locator('[data-nli-item-action]').count() == 0)
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();
          // getGame() deliberately returns a defensive clone. Commit this QA
          // seed through the supported setter so the event merchant receives
          // the same known starting wallet/level on every CI workflow.
          game.silver=Math.max(game.silver||0,10000);
          game.nlContentC=game.nlContentC||{};game.nlContentC.mobileCommanderLevel=10;
          q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        event_price_labels = []
        for source_id in ("687", "688", "689", "690", "691"):
            visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill(source_id)
            token_purchase = visible_window(
                mobile, '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
                '[data-nli-item-id="mobile-vng-item-' + source_id + '"]')
            if token_purchase.count() == 1 and token_purchase.is_enabled():
                event_price_labels.append(token_purchase.inner_text())
                token_purchase.click()
        event_bought = state(mobile)
        event_ids = [f"mobile-vng-item-{source_id}" for source_id in ("687", "688", "689", "690", "691")]
        check("mobile event merchant sells all five named anniversary tokens once",
              event_price_labels == ["Mua · 250 Bạc"] * 5 and
              all(event_bought["nlItemsV1"]["stacks"].get(item_id) == 1 for item_id in event_ids))
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("687")
        event_claim = visible_window(
            mobile, '[data-nl-consumables-bridge] [data-nli-item-action="use"][data-nli-item-id="mobile-vng-item-687"]')
        check("owned anniversary token exposes the Ghép bộ action in the real inventory UI",
              event_claim.count() == 1 and "Ghép bộ" in event_claim.inner_text())
        if event_claim.count() == 1:
            event_claim.click()
        event_claimed = state(mobile)
        check("real inventory claim consumes the collection and grants its simulated reward once",
              event_claimed["version"] == 5 and event_claimed["silver"] >= event_bought["silver"] + 2000 and
              event_claimed["grain"] >= event_bought["grain"] + 500 and
              all(item_id not in event_claimed["nlItemsV1"]["stacks"] for item_id in event_ids) and
              event_claimed["nlContentC"]["sourceEventCollections"]["mobile-anniversary-8"]["claimed"] is True)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("743")
        reward_purchase = visible_window(
            mobile, '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-743"]')
        reward_price = reward_purchase.inner_text() if reward_purchase.count() == 1 else ""
        reward_purchase_enabled = reward_purchase.count() == 1 and reward_purchase.is_enabled()
        silver_before_reward_box = state(mobile)["silver"]
        if reward_purchase_enabled:
            reward_purchase.click()
        reward_box_bought = state(mobile)
        reward_box_purchase_state = {
            "price": reward_price,
            "enabledBeforePurchase": reward_purchase_enabled,
            "commanderLevel": reward_box_bought.get("nlContentC", {}).get("mobileCommanderLevel"),
            "silverBefore": silver_before_reward_box,
            "silverAfter": reward_box_bought["silver"],
            "owned": reward_box_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-743", 0),
        }
        print("NL_ITEM_EVENT_BOX_PURCHASE " + json.dumps(reward_box_purchase_state, ensure_ascii=False), flush=True)
        check("event reward box is purchasable at its disclosed simulated price",
              reward_purchase_enabled and reward_price == "Mua · 10000 Bạc" and
              reward_box_bought["silver"] <= silver_before_reward_box - 10000 and
              reward_box_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-743") == 1)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("743")
        reward_open = visible_window(
            mobile, '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-743"]')
        check("event box lists receipt-seeded simulated outcomes in inventory",
              reward_open.count() == 1 and
              "SIMULATED" in reward_open.evaluate("el => el.closest('[data-nl-art-item]').innerText"))
        reward_before = state(mobile)
        if reward_open.count() == 1:
            reward_open.click()
        reward_after = state(mobile)
        before_content = reward_before.get("nlContentC", {})
        after_content = reward_after.get("nlContentC", {})
        before_stacks = reward_before.get("nlItemsV1", {}).get("stacks", {})
        after_stacks = reward_after.get("nlItemsV1", {}).get("stacks", {})
        reward_deltas = [
            ("gold", reward_before.get("gold", 0), reward_after.get("gold", 0)),
            ("bookExp", before_content.get("bookExp", 0), after_content.get("bookExp", 0)),
            ("bookFragments", before_content.get("bookFragments", 0), after_content.get("bookFragments", 0)),
            ("chienTich", before_content.get("chienTich", 0), after_content.get("chienTich", 0)),
            ("soul", before_content.get("soul", 0), after_content.get("soul", 0)),
            ("merit", reward_before.get("nlClassicA", {}).get("merit", 0), reward_after.get("nlClassicA", {}).get("merit", 0)),
            ("orders", reward_before.get("nlClassicA", {}).get("orders", 0), reward_after.get("nlClassicA", {}).get("orders", 0)),
            ("mat_63", before_stacks.get("mobile-vng-item-mat_63", 0), after_stacks.get("mobile-vng-item-mat_63", 0)),
            ("res_16", before_stacks.get("mobile-vng-resource-res_16", 0), after_stacks.get("mobile-vng-resource-res_16", 0)),
            ("avatar", len(before_content.get("mobileAvatarUnlocks", {})), len(after_content.get("mobileAvatarUnlocks", {})))
        ]
        changed_rewards = [name for name, before, after in reward_deltas if before != after]
        check("event box consumes once and applies exactly one existing gameplay reward",
              reward_after["version"] == 5 and "mobile-vng-item-743" not in after_stacks and len(changed_rewards) == 1)
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();
          game.cleared=[];game.silver=100000;
          game.nlContentC={...(game.nlContentC||{}),mobileCommanderLevel:10,mobileCommanderXp:800,mobileHeroMaterials:{},merchantEconomyBudget:{}};
          game.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("458")
        # Earned-only route: verify the removed shop button and the canonical
        # engine rejection, then open an already-owned source reward fixture.
        exact_material_buy = mobile.locator('[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"][data-nli-item-id="mobile-vng-item-458"]:visible')
        merchant_probe=mobile.evaluate("window.__NL_ITEM_QA__.economyMerchantProbe()")
        print("NL_ECONOMY_MERCHANT_PROBE "+json.dumps(merchant_probe,ensure_ascii=False),flush=True)
        check("actual catalogue rejects instant awakening purchase, enforces tower and shared merchant quotas, and prices deterministic gold safely",
              exact_material_buy.count()==0 and merchant_probe.get("earnedOnly") and merchant_probe.get("towerBlocked")
              and merchant_probe.get("towerOnce") and merchant_probe.get("rareShared") and merchant_probe.get("xpShared")
              and merchant_probe.get("coinNoProfit") and merchant_probe.get("save")==5)
        mobile.evaluate("""()=>{
          const q=window.__P2_QA__,g=q.getGame();
          g.nlItemsV1.stacks['mobile-vng-item-458']=1;
          q.setGame(g);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("458")
        exact_material_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-458"]')
        exact_material_use = visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-action="use"][data-nli-item-id="mobile-vng-item-458"]')
        exact_material_label = exact_material_card.inner_text() if exact_material_card.count() == 1 else ""
        if exact_material_use.count() == 1:
            exact_material_use.click()
        exact_material_after = state(mobile)
        check("source-exact awakening bundle grants Wiki quantities through the live inventory UI",
              "Trân Châu ×20" in exact_material_label and "Ngọc Bôi ×10" in exact_material_label and
              "Kim Lô ×3" in exact_material_label and "Số lượng theo Wiki" in exact_material_label and
              exact_material_after["nlContentC"]["mobileHeroMaterials"] == {"Trân Châu": 20, "Ngọc Bôi": 10, "Kim Lô": 3} and
              exact_material_after["version"] == 5 and "mobile-vng-item-458" not in exact_material_after["nlItemsV1"]["stacks"])
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1105")
        exact_xp_buy = visible_window(
            mobile, '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-1105"]')
        if exact_xp_buy.count() == 1 and exact_xp_buy.is_enabled():
            exact_xp_buy.click()
        exact_xp_bought = state(mobile)
        check("source-exact campaign experience bundle is purchasable in the live item shop",
              exact_xp_buy.count() == 1 and exact_xp_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-1105") == 1)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1105")
        exact_xp_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-1105"]')
        exact_xp_use = visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-action="use"][data-nli-item-id="mobile-vng-item-1105"]')
        exact_xp_label = exact_xp_card.inner_text() if exact_xp_card.count() == 1 else ""
        if exact_xp_use.count() == 1:
            exact_xp_use.click()
        exact_xp_after = state(mobile)
        check("source-exact campaign experience raises the live commander progression state",
              "EXP Chinh Chiến +1000" in exact_xp_label and "Số lượng theo Wiki" in exact_xp_label and
              exact_xp_after["nlContentC"]["mobileCommanderLevel"] == 11 and
              exact_xp_after["nlContentC"]["mobileCommanderXp"] == 800 and
              exact_xp_after["version"] == 5 and "mobile-vng-item-1105" not in exact_xp_after["nlItemsV1"]["stacks"])
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();game.silver=1000000;
          game.nlContentC={...(game.nlContentC||{}),mobileCommanderLevel:20};
          game.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{},rewardBaseline:[],pendingAwards:{}};q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("707")
        stone_box_buy = visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"][data-nli-item-id="mobile-vng-item-707"]')
        if stone_box_buy.count() == 1 and stone_box_buy.is_enabled():
            stone_box_buy.click()
        stone_box_bought = state(mobile)
        check("Wiki-listed stone selection crate is purchasable in the live item shop",
              stone_box_buy.count() == 1 and stone_box_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-707") == 1)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("707")
        stone_box_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-707"]')
        stone_box_label = stone_box_card.inner_text() if stone_box_card.count() == 1 else ""
        stone_choice = visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-action="exchange-source-choice"][data-nli-item-id="mobile-vng-item-707"][data-nli-item-index="0"]')
        stone_choice_label = stone_choice.inner_text() if stone_choice.count() == 1 else ""
        if stone_choice.count() == 1:
            stone_choice.click()
        stone_box_after = state(mobile)
        check("stone crate choice grants the exact Wiki material through live UI and Save v5",
              "Diệt Độ Thạch ×1" in stone_box_label and "giá mua SIMULATED" in stone_box_label and
              stone_choice_label.startswith("Chọn nhận: Diệt Độ Thạch") and
              "mobile-vng-item-707" not in stone_box_after["nlItemsV1"]["stacks"] and
              stone_box_after["nlItemsV1"]["stacks"].get("mobile-vng-item-573") == 1 and stone_box_after["version"] == 5)
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();game.silver=50000;
          game.nlContentC={...(game.nlContentC||{}),mobileCommanderLevel:110};
          game.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1133")
        artifact_choice_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-1133"]')
        if artifact_choice_buy.count() == 1 and artifact_choice_buy.is_enabled():
            artifact_choice_buy.click()
        artifact_choice_bought = state(mobile)
        check("Wiki artifact-forging gift is purchasable at its simulated level and silver gate",
              artifact_choice_buy.count() == 1 and artifact_choice_buy.inner_text() == "Mua · 2500 Bạc" and
              artifact_choice_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-1133") == 1)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1133")
        artifact_choice_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-1133"]')
        artifact_choice_text = artifact_choice_card.inner_text() if artifact_choice_card.count() == 1 else ""
        artifact_choice = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="exchange-source-choice"]'
            '[data-nli-item-id="mobile-vng-item-1133"][data-nli-item-index="1"]')
        artifact_choice_ready = artifact_choice.count() == 1
        if artifact_choice_ready:
            artifact_choice.click()
        artifact_choice_after = state(mobile)
        check("artifact material selection spends the token and grants the selected source material in Save v5",
              "Wiki xác nhận chọn 1 nguyên liệu đúc báu vật" in artifact_choice_text and
              "SIMULATED" in artifact_choice_text and artifact_choice_ready and
              "mobile-vng-item-1133" not in artifact_choice_after["nlItemsV1"]["stacks"] and
              artifact_choice_after["nlItemsV1"]["stacks"].get("mobile-vng-item-764") == 1 and
              artifact_choice_after["version"] == 5)
        for source_id, expected_qty, expected_price in (("1132", 1, 1200), ("1134", 10, 12000)):
            visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
            visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill(source_id)
            random_buy = visible_window(mobile,
                '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
                '[data-nli-item-id="mobile-vng-item-' + source_id + '"]')
            if random_buy.count() == 1 and random_buy.is_enabled():
                random_buy.click()
            random_bought = state(mobile)
            purchase_ok = random_buy.count() == 1 and random_buy.inner_text() == f"Mua · {expected_price} Bạc" and \
                random_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-" + source_id) == 1
            visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
            visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill(source_id)
            random_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-' + source_id + '"]')
            random_text = random_card.inner_text() if random_card.count() == 1 else ""
            random_open = visible_window(mobile,
                '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
                '[data-nli-item-id="mobile-vng-item-' + source_id + '"]')
            random_open_ready = random_open.count() == 1
            before_open = state(mobile)
            if random_open_ready:
                random_open.click()
            after_open = state(mobile)
            material_ids = ("763", "764", "765")
            material_deltas = [after_open["nlItemsV1"]["stacks"].get("mobile-vng-item-" + material_id, 0) -
                before_open["nlItemsV1"]["stacks"].get("mobile-vng-item-" + material_id, 0) for material_id in material_ids]
            check("artifact random box " + source_id + " applies its Wiki quantity through the live Save-v5 inventory UI",
                  purchase_ok and f"Wiki xác nhận nhận ngẫu nhiên ×{expected_qty}" in random_text and
                  "SIMULATED" in random_text and random_open_ready and
                  "mobile-vng-item-" + source_id not in after_open["nlItemsV1"]["stacks"] and
                  sum(material_deltas) == expected_qty and sum(value > 0 for value in material_deltas) == 1 and
                  after_open["version"] == 5)
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();game.silver=100000;
          game.nlContentC={...(game.nlContentC||{}),mobileCommanderLevel:50};
          game.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1023")
        frame_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-1023"]')
        frame_buy_ready = frame_buy.count() == 1 and frame_buy.is_enabled()
        if frame_buy_ready:
            frame_buy.click()
        frame_bought = state(mobile)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1023")
        frame_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-1023"]')
        frame_text = frame_card.inner_text() if frame_card.count() == 1 else ""
        frame_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-1023"]')
        if frame_open.count() == 1:
            frame_open.click()
        frame_after = state(mobile)
        check("direct Wiki frame item unlocks into the visible Save-v5 cosmetic collection",
              frame_buy_ready and frame_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-1023") == 1 and
              "Mở khóa Khung Avatar Chào Đón Năm Mới" in frame_text and "SIMULATED" in frame_text and
              frame_after["nlContentC"]["mobileAvatarUnlocks"].get("mobile-cosmetic-khung-avatar-chao-don-nam-moi") is True and
              "mobile-vng-item-1023" not in frame_after["nlItemsV1"]["stacks"] and frame_after["version"] == 5)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1092")
        repeat_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-1092"]')
        repeat_buy_ready = repeat_buy.count() == 1 and repeat_buy.is_enabled()
        if repeat_buy_ready:
            repeat_buy.click()
        repeat_bought = state(mobile)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1092")
        repeat_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-1092"]')
        repeat_text = repeat_card.inner_text() if repeat_card.count() == 1 else ""
        repeat_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-1092"]')
        if repeat_open.count() == 1:
            repeat_open.click()
        repeat_after = state(mobile)
        first_repeat_ok = repeat_buy_ready and repeat_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-1092") == 1 and \
            repeat_after["nlContentC"]["mobileAvatarUnlocks"].get("mobile-cosmetic-khung-ba-nghiep-khoi-hanh") is True and \
            repeat_after["nlItemsV1"]["stacks"].get("mobile-vng-resource-res_16") == 300 and \
            "mobile-vng-item-1092" not in repeat_after["nlItemsV1"]["stacks"] and repeat_after["version"] == 5
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1092")
        repeat_again_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-1092"]')
        can_repeat = repeat_again_buy.count() == 1 and repeat_again_buy.is_enabled()
        if can_repeat:
            repeat_again_buy.click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("1092")
        repeat_again_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-1092"]')
        if repeat_again_open.count() == 1:
            repeat_again_open.click()
        repeated_after = state(mobile)
        check("Wiki repeat-open rule grants another 300 Tranh Long Ngọc without duplicating the frame",
              first_repeat_ok and can_repeat and repeat_again_open.count() == 0 and
              repeated_after["nlContentC"]["mobileAvatarUnlocks"].get("mobile-cosmetic-khung-ba-nghiep-khoi-hanh") is True and
              repeated_after["nlItemsV1"]["stacks"].get("mobile-vng-resource-res_16") == 600 and
              "mobile-vng-item-1092" not in repeated_after["nlItemsV1"]["stacks"] and repeated_after["version"] == 5 and
              "mở lại chỉ nhận Tranh Long Ngọc" in repeat_text)
        mobile.evaluate("""() => {
          const q=window.__P2_QA__,game=q.getGame();game.silver=100000;
          game.nlContentC={...(game.nlContentC||{}),mobileCommanderLevel:50,mobileAvatarUnlocks:{}};
          game.nlItemsV1={serial:0,actionNonce:0,receipts:{},stacks:{}};q.setGame(game);
        }""")
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("585")
        vip8_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-585"]')
        vip8_buy_ready = vip8_buy.count() == 1 and vip8_buy.is_enabled()
        if vip8_buy_ready:
            vip8_buy.click()
        vip8_bought = state(mobile)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("585")
        vip8_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-585"]')
        vip8_text = vip8_card.inner_text() if vip8_card.count() == 1 else ""
        mobile.screenshot(path=str(ROOT / "qa/finalization-evidence/2026-11-30-g04-forge/vip8-box-card-390x850.png"))
        vip8_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-585"]')
        vip8_open_ready = vip8_open.count() == 1
        if vip8_open_ready:
            vip8_open.click()
        vip8_after = state(mobile)
        check("VIP8 box settles all five Wiki-listed item stacks through live Save v5",
              vip8_buy_ready and vip8_bought["nlItemsV1"]["stacks"].get("mobile-vng-item-585") == 1 and
              "Lăng La ×60" in vip8_text and "Thiên Âm Thiền Cầm" in vip8_text and vip8_open_ready and
              "mobile-vng-item-585" not in vip8_after["nlItemsV1"]["stacks"] and
              all(vip8_after["nlItemsV1"]["stacks"].get("mobile-vng-item-"+item_id) == qty
                  for item_id,qty in (("fam_10",60),("1014",1),("1015",1),("562",1),("746",1))) and
              vip8_after["version"] == 5)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("746")
        troop_skin_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-746"]')
        troop_skin_buy_ready = troop_skin_buy.count() == 1 and troop_skin_buy.is_enabled()
        if troop_skin_buy_ready:
            troop_skin_buy.click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("746")
        troop_skin_card = visible_window(mobile, '[data-nl-consumables-bridge] [data-nl-art-item="mobile-vng-item-746"]')
        troop_skin_text = troop_skin_card.inner_text() if troop_skin_card.count() == 1 else ""
        troop_skin_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-746"]')
        if troop_skin_open.count() == 1:
            troop_skin_open.click()
        troop_skin_after = state(mobile)
        mobile.screenshot(path=str(ROOT / "qa/finalization-evidence/2026-11-30-g04-forge/troop-skin-unlocked-390x850.png"))
        skin_key = "mobile-cosmetic-troop-thien-am-cam"
        check("Wiki troop-skin chest unlocks its named cosmetic in the Save-v5 collection",
              troop_skin_buy_ready and "Ngoại hình binh chủng Thiên Âm Cầm" in troop_skin_text and
              "SIMULATED" in troop_skin_text and
              troop_skin_after["nlContentC"]["mobileAvatarUnlocks"].get(skin_key) is True and
              troop_skin_after["nlItemsV1"]["stacks"].get("mobile-vng-item-746") == 1 and
              troop_skin_after["version"] == 5)
        repeat_skin_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-746"]')
        if repeat_skin_open.count() == 1:
            repeat_skin_open.click()
        repeat_skin_after = state(mobile)
        check("reopening an owned troop-skin box consumes the duplicate without duplicating the Save-v5 unlock",
              repeat_skin_open.count() == 0 and
              "mobile-vng-item-746" not in repeat_skin_after["nlItemsV1"]["stacks"] and
              repeat_skin_after["nlContentC"]["mobileAvatarUnlocks"].get(skin_key) is True and
              repeat_skin_after["version"] == 5)
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="shop"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("753")
        linked_skin_buy = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="buy-source-bundle"]'
            '[data-nli-item-id="mobile-vng-item-753"]')
        linked_skin_buy_ready = linked_skin_buy.count() == 1 and linked_skin_buy.is_enabled()
        if linked_skin_buy_ready:
            linked_skin_buy.click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-mode="bag"]').click()
        visible_window(mobile, '[data-nl-consumables-bridge] [data-nli-item-search]').fill("753")
        linked_skin_card = visible_window(mobile, '[data-nl-art-item="mobile-vng-item-753"]')
        linked_skin_text = linked_skin_card.inner_text() if linked_skin_card.count() == 1 else ""
        linked_skin_open = visible_window(mobile,
            '[data-nl-consumables-bridge] [data-nli-item-action="use"]'
            '[data-nli-item-id="mobile-vng-item-753"]')
        linked_skin_open_ready = linked_skin_open.count() == 1
        if linked_skin_open_ready:
            linked_skin_open.click()
        linked_skin_after = state(mobile)
        linked_skin_key = "mobile-cosmetic-troop-lien-ket-ky-co-thu"
        check("source-named Liên Kết skin token unlocks its simulated cosmetic in Save v5",
              linked_skin_buy_ready and "Liên Kết-Kỳ Cổ Thủ" in linked_skin_text and
              linked_skin_open_ready and
              linked_skin_after["nlContentC"]["mobileAvatarUnlocks"].get(linked_skin_key) is True and
              "mobile-vng-item-753" not in linked_skin_after["nlItemsV1"]["stacks"] and
              linked_skin_after["version"] == 5)
        overflow = mobile.evaluate("""() => ({
            viewport: innerWidth,
            document: document.documentElement.scrollWidth,
            body: document.body.scrollWidth,
            culprits: [...document.querySelectorAll('body *')].map(e => ({
                tag: e.tagName, className: typeof e.className==='string'?e.className:'',
                scrollWidth:e.scrollWidth, clientWidth:e.clientWidth,
                right:Math.round(e.getBoundingClientRect().right),
                left:Math.round(e.getBoundingClientRect().left)
            })).filter(e => e.right > innerWidth + 1 || e.left < -1)
               .sort((a,b)=>b.right-a.right).slice(0,15)
        })""")
        print("NL_ITEM_MOBILE_OVERFLOW " + json.dumps(overflow,ensure_ascii=False),flush=True)
        print("NL_ITEM_PAGE_ERRORS " + json.dumps(errors,ensure_ascii=False),flush=True)
        print("NL_ITEM_MOBILE_PANEL " + json.dumps({
            "slots": mobile.locator(".nli-slot").count(),
            "bridge": mobile.locator("[data-nl-item-bridge]").count(),
            "documentWidth": overflow["document"],
            "viewport": overflow["viewport"]
        }),flush=True)
        check("mobile 390px seven-slot panel has no sideways document overflow",
              mobile.locator('.nli-slot').count() == 7 and
              mobile.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        # I04 canonical runtime: fixtures are isolated QA saves, not game grants.
        i04_page = open_page(browser)
        i04_page.evaluate("""() => {
          const q=window.__P2_QA__, g=q.getGame(), a=window.__NL_I04_QA__;
          if(!a) throw Error('I04 missing from canonical HTML');
          g.silver=1000000;g.nlContentC=g.nlContentC||{};
          g.nlContentC.mobileCommanderLevel=440;
          g.nlContentC.trainingDaily={day:a.periods(Date.now()).day,wins:10,claimed:{}};
          g.nlItemsV1.stacks['mobile-vng-resource-res_3']=2;
          g.nlItemsV1.stacks['mobile-vng-item-mat_26']=1;
          g.nlItemsV1.stacks['mobile-vng-item-694']=1;
          g.nlItemsV1.stacks['mobile-vng-item-361']=1;
          g.items.push({uid:'qa-i04-gear',base:'mobile-vng-equipment-335',lv:5});
          q.setGame(g);
        }""")
        i04_page.locator('.nav[data-tab="equipment"]').click()
        check("I04 merchant and crafting each appear once in the canonical game",
              i04_page.locator('[data-i04-merchant]').count()==1 and
              i04_page.locator('[data-i04-crafting]').count()==1)
        def i04_click(selector, kind, ident):
            control=visible_window(i04_page,selector)
            assert control.is_enabled(), selector
            return control.evaluate("""(el,args)=>{
              const q=window.__P2_QA__,a=window.__NL_I04_QA__,before=q.getGame();
              const quote=args.kind==='craft'?a.recipeQuote(before,'qa-i04-gear',args.id):
                args.kind==='gear'||args.kind==='item'?a.choiceQuote(before,args.kind,args.id,Date.now()):null;
              el.click();
              return {before,after:q.getGame(),quote};
            }""",{"kind":kind,"id":ident})
        gear_id="mdt-equip02-23"
        merchant=i04_click('[data-i04-action="choice"][data-i04-id="'+gear_id+'"]',"gear",gear_id)
        before,after,quote=merchant["before"],merchant["after"],merchant["quote"]
        check("I04 earned gear UI consumes quoted silver and sets weekly quota",
              quote["ok"] and before["silver"]-after["silver"]==quote["silver"] and
              sum(x["base"]==gear_id for x in after["items"])==sum(x["base"]==gear_id for x in before["items"])+1 and
              after["nlItemsV1"]["i04"]["gear"]==1)
        check("I04 weekly quota blocks another purchase in the actual UI",
              not visible_window(i04_page,'[data-i04-action="choice"][data-i04-id="'+gear_id+'"]').is_enabled())
        visible_window(i04_page,'[data-i04-action="kind"][data-i04-id="item"]').click()
        item_id="mdt-wiki-item-index-0030f5e319d85acd"
        merchant=i04_click('[data-i04-action="choice"][data-i04-id="'+item_id+'"]',"item",item_id)
        before,after,quote=merchant["before"],merchant["after"],merchant["quote"]
        check("I04 earned item UI consumes quoted silver and sets daily quota",
              quote["ok"] and before["silver"]-after["silver"]==quote["silver"] and
              after["nlItemsV1"]["stacks"][item_id]==before["nlItemsV1"]["stacks"].get(item_id,0)+1 and
              after["nlItemsV1"]["i04"]["items"]==1)
        craft=i04_click('[data-i04-action="craft"][data-i04-id="i04-ung-long-366"][data-i04-uid="qa-i04-gear"]',"craft","i04-ung-long-366")
        before,after,quote=craft["before"],craft["after"],craft["quote"]
        upgraded=next(x for x in after["items"] if x["uid"]=="qa-i04-gear")
        check("I04 crafting UI retains UID and level and consumes the exact recipe cost",
              quote["ok"] and upgraded["base"]=="mobile-vng-equipment-366" and upgraded["lv"]==5 and
              before["silver"]-after["silver"]==quote["silver"] and "mobile-vng-item-361" not in after["nlItemsV1"]["stacks"])
        merit=i04_click('[data-i04-action="merit"]',"merit","mobile-vng-resource-res_3")
        before,after=merit["before"],merit["after"]
        check("I04 Chiến Công UI consumes one owned unit and credits canonical merit",
              after["nlClassicA"]["merit"]==before["nlClassicA"]["merit"]+1 and
              after["nlItemsV1"]["stacks"]["mobile-vng-resource-res_3"]==1 and after["silver"]==before["silver"])
        salvage=i04_click('[data-i04-action="salvage"][data-i04-id="mobile-vng-item-694"]',"salvage","mobile-vng-item-694")
        check("I04 optional salvage UI settles 950 silver exactly once",
              salvage["after"]["silver"]-salvage["before"]["silver"]==950 and
              "mobile-vng-item-694" not in salvage["after"]["nlItemsV1"]["stacks"])
        material=i04_click('[data-i04-action="material"][data-i04-id="mobile-vng-item-mat_26"]',"material","mobile-vng-item-mat_26")
        before,after=material["before"],material["after"]
        check("I04 contextual material UI consumes owned stack into existing weapon wallet",
              after["heroDevelopment"]["materials"]["temperingStone"]==before.get("heroDevelopment",{}).get("materials",{}).get("temperingStone",0)+1 and
              "mobile-vng-item-mat_26" not in after["nlItemsV1"]["stacks"])
        saved=i04_page.evaluate("localStorage.getItem('muu_dinh_tam_quoc_v1')")
        assert saved, "I04 did not save"
        reopened=open_page(browser,saved)
        restored=state(reopened)
        check("I04 receipts, quotas, ownership and merit survive Save v5 reload",
              restored["version"]==5 and restored["nlItemsV1"]["i04"]==after["nlItemsV1"]["i04"] and
              restored["nlItemsV1"]["receipts"]==after["nlItemsV1"]["receipts"] and
              restored["nlItemsV1"]["stacks"]==after["nlItemsV1"]["stacks"] and
              restored["nlClassicA"]["merit"]==after["nlClassicA"]["merit"] and
              any(x["uid"]=="qa-i04-gear" and x["base"]=="mobile-vng-equipment-366" for x in restored["items"]))
        reopened.close()
        i04_page.close()
        check("no uncaught page errors", not errors)
        browser.close()
    passed = sum(int(ok) for _, ok in checks)
    print(f"NL_ITEM_INTEGRATION {passed}/{len(checks)}", flush=True)
    if passed != len(checks):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
