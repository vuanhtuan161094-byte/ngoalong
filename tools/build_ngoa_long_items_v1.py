#!/usr/bin/env python3
"""Deterministic Group08 equipment integration into canonical offline HTML.

Consumes Group04 catalogue, rules, pure engine and UI. Does not copy source
pixels, VNG formulas or network resources. In-place build after R02/R03/R04.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
DATA = ROOT / "data/ngoalong/modules/inventory"
TOOLS = ROOT / "tools"
BEGIN = "// === NL-ITEMS-INJECTED-BY-BUILDER ==="
END = "// === END-NL-ITEMS-INJECTED-BY-BUILDER ==="
BOOT = "setInterval(tick,1000);setInterval(save,15000);window.addEventListener('beforeunload',save);tick();render();"


def payload(private_wly2=None, *, media=None) -> str:
    catalogue = json.loads((DATA / "catalogue.json").read_text(encoding="utf-8"))
    rules = json.loads((DATA / "rules.json").read_text(encoding="utf-8"))
    from nl_classic_phase_a3_items import project_a3
    catalogue, rules = project_a3(catalogue, rules)
    mobile_source_path=DATA / "mobile_wiki_v1.json"
    mobile_source=json.loads(mobile_source_path.read_text(encoding="utf-8"))
    from nl_mobile_inventory_v1 import normalize as normalize_mobile_inventory
    expected_mobile_source,_=normalize_mobile_inventory(ROOT)
    if mobile_source!=expected_mobile_source:
        raise ValueError("Stale Mobile Wiki equipment/item source model")
    event_collections=json.loads((DATA / "mobile_event_collections_v1.json").read_text(encoding="utf-8"))
    if (event_collections.get("schemaVersion")!=1 or
        event_collections.get("sourceEdition")!="CURRENT_VNG_MOBILE_WIKI" or
        event_collections.get("acquisitionClassification")!="SIMULATED_EVENT_MERCHANT" or
        event_collections.get("rewardClassification")!="SIMULATED_EVENT_REWARD"):
        raise ValueError("Invalid Mobile event collection data")
    source_items={str(row["id"]):row for row in mobile_source["items"]}
    collection_ids=set()
    listed_event_ids=[]
    for collection in event_collections.get("collections",[]):
        cid=str(collection.get("id") or "")
        if not cid or cid in collection_ids or len(collection.get("members",[]))<2:
            raise ValueError("Duplicate or incomplete Mobile event collection")
        collection_ids.add(cid)
        if not isinstance(collection.get("shopCostSilverEach"),int) or collection["shopCostSilverEach"]<=0:
            raise ValueError(f"Invalid simulated event-token price: {cid}")
        for member in collection["members"]:
            source_id=str(member.get("sourceId") or "")
            raw=source_items.get(source_id)
            if (not raw or raw.get("typeName")!="Đạo Cụ" or raw.get("name")!=member.get("name") or
                collection.get("sourceText","").casefold() not in str(raw.get("desc") or "").casefold()):
                raise ValueError(f"Event collection identity differs from Mobile Wiki: {cid}/{source_id}")
            listed_event_ids.append(source_id)
        if not collection.get("outputs") or not all(
            out.get("wallet") in {"silver","grain","gold"} and
            isinstance(out.get("qty"),int) and out["qty"]>0
            for out in collection["outputs"]
        ):
            raise ValueError(f"Invalid simulated event collection reward: {cid}")
    if len(listed_event_ids)!=len(set(listed_event_ids)) or sorted(listed_event_ids)!=sorted(map(str,event_collections.get("sourceItemIds",[]))):
        raise ValueError("Mobile event collection item IDs are missing or duplicated")
    event_reward_tables=json.loads((DATA / "mobile_event_reward_tables_v1.json").read_text(encoding="utf-8"))
    def fold_source(value: str) -> str:
        import unicodedata
        text=unicodedata.normalize("NFD", str(value or "")).casefold()
        return "".join(ch for ch in text if unicodedata.category(ch)!="Mn").replace("đ","d")
    if (event_reward_tables.get("schemaVersion")!=1 or
        event_reward_tables.get("sourceEdition")!="CURRENT_VNG_MOBILE_WIKI" or
        event_reward_tables.get("drawClassification")!="SIMULATED_EQUAL_WEIGHT" or
        event_reward_tables.get("merchantClassification")!="SIMULATED_EVENT_MERCHANT" or
        not isinstance(event_reward_tables.get("shopCostSilver"),int) or event_reward_tables["shopCostSilver"]<=0 or
        not isinstance(event_reward_tables.get("minimumCommander"),int) or event_reward_tables["minimumCommander"]<0):
        raise ValueError("Invalid Mobile event reward table metadata")
    event_reward_ids=[]
    shared_rewards=event_reward_tables.get("sharedRewards",[])
    zodiac_rewards=event_reward_tables.get("zodiacRewards",[])
    anniversary_rewards=event_reward_tables.get("anniversary9Rewards",[])
    allowed_reward_wallets={"book-exp","gold","book-fragment","seal-credit","merit","hero-soul","stack","mobile-ngoc","orders","avatar"}
    def validate_reward(output: dict, desc: str, *, target_avatar: bool=False) -> None:
        if (not isinstance(output,dict) or output.get("wallet") not in allowed_reward_wallets or
            not isinstance(output.get("qty"),int) or output["qty"]<=0 or
            not output.get("name") or fold_source(output["name"]) not in fold_source(desc)):
            raise ValueError(f"Invalid or unbound event reward: {output}")
        if output.get("sourceQty") is not None and output["sourceQty"]!=output["qty"]:
            raise ValueError(f"Event reward quantity differs from Wiki: {output}")
        if output["wallet"]=="stack":
            target=source_items.get(str(output.get("itemId","" )).removeprefix("mobile-vng-item-"))
            if not target or target.get("typeName")!="Vật Liệu":
                raise ValueError(f"Event reward material target is missing: {output}")
        if output["wallet"]=="mobile-ngoc" and output.get("itemId")!="mobile-vng-resource-res_16":
            raise ValueError(f"Unexpected equipment currency target: {output}")
        if target_avatar and output["wallet"]!="avatar":
            raise ValueError(f"Event portrait outcome is not an avatar unlock: {output}")
    for box in event_reward_tables.get("rewardBoxes",[]):
        source_id=str(box.get("sourceId") or "")
        raw=source_items.get(source_id)
        avatar=source_items.get(str(box.get("avatarId") or ""))
        if (not raw or raw.get("name")!=box.get("name") or raw.get("typeName")!="Túi Phúc" or
            fold_source(box.get("sourceCue")) not in fold_source(raw.get("desc")) or
            not avatar or avatar.get("name")!=box.get("avatarName") or avatar.get("typeName")!="Rương"):
            raise ValueError(f"Event loot box identity differs from Mobile Wiki: {source_id}")
        rewards=[{"name":box["avatarName"],"qty":1,"sourceQty":None,"wallet":"avatar",
                  "avatarId":"mobile-vng-item-"+str(box["avatarId"]),"mapping":"SIMULATED_AVATAR_COLLECTION"}]
        rewards += shared_rewards
        rewards += anniversary_rewards if box.get("set")=="anniversary9" else zodiac_rewards
        for output in rewards: validate_reward(output,raw.get("desc") or "",target_avatar=output["wallet"]=="avatar")
        if box.get("set") not in {"anniversary9","zodiac"}:
            raise ValueError(f"Unknown event reward table family: {source_id}")
        event_reward_ids.append(source_id)
    for box in event_reward_tables.get("avatarBoxes",[]):
        source_id=str(box.get("sourceId") or "")
        raw=source_items.get(source_id)
        if (not raw or raw.get("name")!=box.get("name") or raw.get("typeName")!="Rương" or
            fold_source(box.get("sourceCue")) not in fold_source(raw.get("desc")) or
            str(box.get("avatarId"))!=source_id):
            raise ValueError(f"Avatar box identity differs from Mobile Wiki: {source_id}")
        event_reward_ids.append(source_id)
    if (not event_reward_tables.get("rewardBoxes") or not event_reward_tables.get("avatarBoxes") or
        len(event_reward_ids)!=len(set(event_reward_ids))):
        raise ValueError("Mobile event reward identities are missing or duplicated")
    catalogue["mobileSource"]=mobile_source
    playable = [e for e in catalogue["equipment"] if e["integration"] == "PLAYABLE"]
    reference = [e for e in catalogue["equipment"] if e["integration"] == "REFERENCE_ONLY"]
    if len(playable) != 411 or len(reference) != 392 or len(catalogue["items"]) != 1343:
        raise ValueError("Group04 inventory content count drift")
    source_ids = {x["id"] for x in reference}
    if len(source_ids) != 392:
        raise ValueError("Group04 source IDs not unique")
    if len({x["id"] for x in playable}) != 411:
        raise ValueError("Group04 gameplay IDs not unique")
    item_playables = [x for x in catalogue["items"] if x["integration"] == "PLAYABLE"]
    item_refs = [x for x in catalogue["items"] if x["integration"] == "REFERENCE_ONLY"]
    if len(item_playables) != 669 or len(item_refs) != 674:
        raise ValueError("Item model 669/674 coverage mismatch")
    refids = {x["id"] for x in item_refs}
    if len(refids) != 674:
        raise ValueError("Duplicate source item IDs")
    for x in item_playables:
        if x["provenance"]["classification"] != "SIMULATED":
            raise ValueError("Non-project active item effect")
        if x.get("sourceId") and x["sourceId"] not in refids:
            raise ValueError("Unresolved item sourceId: " + x["id"])
    for model in playable:
        if model["provenance"]["classification"] != "SIMULATED":
            raise ValueError(f"Non-original active model: {model['id']}")
        if model.get("sourceId") and model["sourceId"] not in source_ids:
            raise ValueError(f"Unresolved reference: {model['id']}")

    def js_json(value: object) -> str:
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
        return media.encode(text) if media is not None else text

    engine = (DATA / "engine.js").read_text(encoding="utf-8")
    ui = (DATA / "ui.js").read_text(encoding="utf-8")
    balance_engine = (DATA / "balance_v1.js").read_text(encoding="utf-8")
    item_engine = (DATA / "consumables_engine.js").read_text(encoding="utf-8")
    item_ui = (DATA / "consumables_ui.js").read_text(encoding="utf-8")
    item_group_rules = json.loads((DATA / "item_groups_v1.json").read_text(encoding="utf-8"))
    if item_group_rules.get("declaredTotal") != 674:
        raise ValueError("Source item group coverage mismatch")
    bridge = (TOOLS / "nl_item_integration_v1.js").read_text(encoding="utf-8")
    # Install A2 after all inventory, Hero207, R03, city and research owners.
    classic_a2 = (TOOLS / "nl_classic_phase_a2.js").read_text(encoding="utf-8")
    classic_a3 = (TOOLS / "nl_classic_phase_a3.js").read_text(encoding="utf-8")
    classic_b1 = (TOOLS / "nl_classic_phase_b1.js").read_text(encoding="utf-8")
    classic_b3 = (TOOLS / "nl_classic_phase_b3.js").read_text(encoding="utf-8")
    # Classic B4 source-authored 55/10 WEB content and ORIGINAL generated backdrop.
    # All new effects are bounded modifications of the native P2 authoritative action.
    from base64 import b64encode
    web_b4 = json.loads((ROOT / "data/ngoalong/modules/troops/classic_web55_v1.json").read_text(encoding="utf-8"))
    b4 = (TOOLS / "nl_classic_web_b4.js").read_text(encoding="utf-8")
    b4_css = (TOOLS / "nl_classic_web_b4.css").read_text(encoding="utf-8")
    # Production delivery must never silently build a reduced-asset variant.
    # Local development without both pinned inputs remains non-distributable.
    if os.environ.get("NL_CANONICAL_RELEASE") == "1":
        if private_wly2 is not None or not all(
            os.environ.get(key) and Path(os.environ[key]).is_file()
            for key in ("NL_WLY2_PACK", "NL_WLY2_ENV_PACK")
        ):
            raise ValueError("Canonical player build requires both pinned production asset packs")
    environment_pack = os.environ.get("NL_WLY2_ENV_PACK")
    environment = json.loads(Path(environment_pack).read_text(encoding="utf-8")) if environment_pack else {}
    if environment:
        assert environment["schema"] == 1 and environment["verifiedFiles"] == 1353 and len(environment["buildings"]) == 7
    b4_art = (ROOT / "assets/ngoalong/original/battle_courtyard_b4.webp").read_bytes()
    from hashlib import sha256 as ancient_pve_sha256
    ancient_pve = (ROOT / "assets/ngoalong/original/pve_ancient_battlefield_r1.webp").read_bytes()
    if (len(ancient_pve)!=173652 or ancient_pve_sha256(ancient_pve).hexdigest()!="66b6ebbde4c9b7965c79e435421fb597a760423c0a146cdad2d63e872caf0953"
        or ancient_pve[:4]!=b"RIFF" or ancient_pve[8:12]!=b"WEBP"):
        raise ValueError("Invalid approved ancient PvE R1 asset")
    if b4.count("__NL_B4_ANCIENT_PVE_BASE64__")!=1:
        raise ValueError("Ancient PvE R1 source marker drift")
    b4 = b4.replace("__NL_B4_ANCIENT_PVE_BASE64__", b64encode(ancient_pve).decode("ascii"))
    # Exact PNG master, text transport for GitHub connector; retain original
    # pixels and keep the canonical game fully offline.
    from base64 import b64decode
    from hashlib import sha256
    golden_r2 = (ROOT / "assets/ngoalong/original/golden_battlefield_r2.png.b64").read_text(encoding="ascii").strip()
    assert sha256(b64decode(golden_r2, validate=True)).hexdigest() == "0b921c07dfe62abb7e2ea2dcc0d17c3808e965d8678beabb83b4da28513333c2"
    assert b4.count("__NL_B4_GOLDEN_R2_BASE64__") == 1
    b4 = b4.replace("__NL_B4_GOLDEN_R2_BASE64__", golden_r2)

    if len(web_b4["troops"])!=55 or len(web_b4["formations"])!=10:
        raise ValueError("B4 historic content drift")
    if b4.count("// === NL-CLASSIC-WEB-B4-V1:")!=1 or b4.count("__NL_B4_DATA__")!=1 or b4.count("__NL_B4_IMAGE_BASE64__")!=1 or b4.count("__NL_B4_CSS__")!=1:
        raise ValueError("B4 source markers drift")
    if not b4_art.startswith(b"RIFF") or b"WEBP" not in b4_art[:16] or len(b4_art)>160000:
        raise ValueError("B4 original artwork missing or oversized")
    if "</script" in (b4+b4_css).lower() or "</style" in b4_css.lower():
        raise ValueError("Unsafe B4 embedded source")
    b4 = b4.replace("__NL_B4_DATA__", js_json(web_b4)).replace(
         "__NL_B4_IMAGE_BASE64__", environment["battle"].split(",",1)[1] if environment else b64encode(b4_art).decode("ascii")).replace(
         "__NL_B4_CSS__", js_json(b4_css)).replace("__NL_WLY2_BATTLE_ALTERNATES__", js_json(environment.get("battleAlternates",[])))
    if classic_b3.count("// === NL-CLASSIC-B3-V1:") != 1 or "</script" in classic_b3.lower():
        raise ValueError("Invalid B3 gameplay integration")
    project_troops = json.loads((ROOT / "data/ngoalong/modules/troops/project_playable_v1.json").read_text(encoding="utf-8"))
    if len(project_troops["units"]) != 25:
        raise ValueError("B3 25 troop identity count changed")
    classic_b3 = classic_b3.replace("__NL_B3_UNITS__", js_json(project_troops["units"]))
    if classic_b1.count("// === NL-CLASSIC-B1-V1:") != 1 or "</script" in classic_b1.lower():
        raise ValueError("Invalid Phase B1 tactical advisor module")
    if classic_a3.count("// === NL-CLASSIC-A3-V1:") != 1 or "</script" in classic_a3.lower():
        raise ValueError("Invalid Phase A3 module")
    if classic_a2.count("// === NL-CLASSIC-A2-V1:") != 1 or "</script" in classic_a2.lower():
        raise ValueError("Invalid A2 module")
    if (bridge.count("__NL_ITEMS_CATALOGUE__") != 1 or bridge.count("__NL_ITEMS_RULES__") != 1 or
        bridge.count("__NL_ITEM_GROUP_RULES__") != 1 or bridge.count("__NL_MOBILE_EVENT_COLLECTIONS__") != 1 or
        bridge.count("__NL_MOBILE_EVENT_REWARD_TABLES__") != 1):
        raise ValueError("Bridge JSON placeholders out of sync")
    bridge = bridge.replace("__NL_ITEMS_CATALOGUE__", js_json(catalogue)).replace(
        "__NL_ITEMS_RULES__", js_json(rules)).replace(
        "__NL_ITEM_GROUP_RULES__", js_json(item_group_rules)).replace(
        "__NL_MOBILE_EVENT_COLLECTIONS__", js_json(event_collections)).replace(
        "__NL_MOBILE_EVENT_REWARD_TABLES__", js_json(event_reward_tables))
    if "</script" in (engine + ui + balance_engine + item_engine + item_ui + bridge).lower():
        raise ValueError("Unexpected script terminator in injected inline source")
    world_a4 = (TOOLS / "nl_classic_world_a4.js").read_text(encoding="utf-8")
    if world_a4.count("// === NL-CLASSIC-WORLD-A4-V1:") != 1 or "</script" in world_a4.lower():
        raise ValueError("Invalid A4 world module")
    advanced = (TOOLS / "nl_classic_advanced_a5_a9.js").read_text(encoding="utf-8")
    if advanced.count("// === NL-CLASSIC-A5-A9-V1:") != 1 or "</script" in advanced.lower():
        raise ValueError("Invalid A5–A9 module")
    from nl_content_c_projection import build as build_c
    content_c = build_c(ROOT)
    tier4 = json.loads((ROOT / "data/ngoalong/modules/troops/classic_web_tier4_v1.json").read_text(encoding="utf-8"))["troops"]
    tower = json.loads((ROOT / "data/ngoalong/modules/campaign/trial_tower_v1.json").read_text(encoding="utf-8"))
    c_runtime = (TOOLS / "nl_content_c_runtime.js").read_text(encoding="utf-8")
    if (len(tier4)!=40 or len({t["id"] for t in tier4})!=40 or
        c_runtime.count("__NL_CONTENT_C_DATA__")!=1 or c_runtime.count("__NL_CONTENT_C_TIER4__")!=1 or
        c_runtime.count("__NL_TOWER_DATA__")!=1 or "</script" in c_runtime.lower()):
        raise ValueError("Invalid Content C bundle")
    tower_roles={"infantry","spear","cavalry","archer","strategist","support","drum","dancer"}
    tower_styles={"pressure","counter","finish","protect"}
    arcs=tower.get("arcs",[]);layouts=tower.get("layouts",[]);expansion=tower.get("generatedExpansion",{})
    if (tower.get("schemaVersion")!=1 or tower.get("provenance")!="PROJECT_SIMULATED" or
        tower.get("nativeFloors")!=20 or tower.get("maxFloor")!=500 or
        tower.get("eliteEvery")!=5 or tower.get("chapterBossEvery")!=10 or
        expansion.get("firstFloor")!=101 or expansion.get("lastFloor")!=500 or
        expansion.get("provenance")!="PROJECT_SIMULATED" or expansion.get("arcLength")!=10 or
        expansion.get("templateCount")!=8 or expansion.get("layoutCount")!=10 or
        len(arcs)!=8 or len(layouts)!=10 or
        [a.get("firstFloor") for a in arcs]!=list(range(21,101,10)) or
        len({a.get("id") for a in arcs})!=8):
        raise ValueError("Trial Tower schema or floor coverage drift")
    for arc in arcs:
        if (len(arc.get("roster",[]))!=5 or arc.get("aiStyle") not in tower_styles or
            not all(unit.get("role") in tower_roles and unit.get("name") and unit.get("skill") for unit in arc["roster"])):
            raise ValueError(f"Invalid Trial Tower arc: {arc.get('id')}")
    for layout in layouts:
        if (sorted(layout.get("order",[]))!=list(range(5)) or len(layout.get("slots",[]))!=5 or
            len(set(layout["slots"]))!=5 or any(not isinstance(slot,int) or slot<0 or slot>8 for slot in layout["slots"])):
            raise ValueError("Invalid Trial Tower formation layout")
    bands=tower.get("enemyCountBands",[])
    if (not bands or bands[0].get("first")!=21 or bands[-1].get("last")!=500 or
        any(b.get("count") not in (3,4,5) or b.get("first")>b.get("last") for b in bands) or
        any(a["last"]+1!=b["first"] for a,b in zip(bands,bands[1:]))):
        raise ValueError("Invalid Trial Tower enemy-count coverage")
    c_runtime = (c_runtime.replace("__NL_CONTENT_C_DATA__",js_json(content_c))
                 .replace("__NL_CONTENT_C_TIER4__",js_json(tier4))
                 .replace("__NL_TOWER_DATA__",js_json(tower)))
    # D2: original R06 frame sheets, embedded in the existing native renderer.
    art_dir = ROOT / "assets/ngoalong/troops_r06"
    art_manifest = json.loads((art_dir / "manifest.json").read_text(encoding="utf-8"))
    assert len(art_manifest["units"]) == 18 and art_manifest["celCount"] == 360
    art_sheets = {u["id"]: b64encode((art_dir / u["file"]).read_bytes()).decode("ascii") for u in art_manifest["units"]}
    assert len(art_sheets) == 18
    art_fx = b64encode((art_dir / "vfx_troops.svg").read_bytes()).decode("ascii")
    art_d2 = (TOOLS / "nl_premium48_render.js").read_text(encoding="utf-8") + "\n" + (TOOLS / "nl_art_d2.js").read_text(encoding="utf-8")
    assert art_d2.count("__NL_D2_SHEETS__") == 1 and art_d2.count("__NL_D2_FX__") == 1 and "</script" not in art_d2.lower()
    # D4: reuse original transparent, directional raster atlases. No new dependencies.
    raster_dir = ROOT / "assets/p41"
    scout_dir = ROOT / "assets/p5/cl-p5-infantry-scout-v1"
    p41_manifest = json.loads((raster_dir / "troops_manifest.json").read_text(encoding="utf-8"))
    p5_manifest = json.loads((scout_dir / "cl-p5-infantry-scout-manifest.json").read_text(encoding="utf-8"))
    assert p41_manifest["frameCount"] == 288 and len(p5_manifest["atlas"]["rowOrder"]) == 20
    def raster_pack(path, expected):
        raw = path.read_bytes()
        assert raw[:4] == b"RIFF" and raw[8:12] == b"WEBP" and hashlib.sha256(raw).hexdigest() == expected
        return b64encode(raw).decode("ascii")
    raster_d4 = {"p41":raster_pack(raster_dir / "troops_p41.webp", p41_manifest["atlasSha256"]),
                 "p5":raster_pack(scout_dir / "cl-p5-infantry-scout-atlas.webp", p5_manifest["atlas"]["sha256"]),
                 "p41Units":p41_manifest["units"],"p5Rows":p5_manifest["atlas"]["rowOrder"]}
    if private_wly2 is not None:
        raster_d4["privateWly2"] = private_wly2
    source_pack = os.environ.get("NL_WLY2_PACK")
    if source_pack:
        wly2 = json.loads(Path(source_pack).read_text(encoding="utf-8"))
        assert wly2["schema"] == 1 and wly2["rawFiles"] == 614 and len(wly2["soldiers"]) == 28
        raster_d4["wly2"] = {k:wly2[k] for k in ("soldiers","effects")}
    from nl_premium48_pack import build_pack
    raster_d4["premium48"] = build_pack(ROOT)
    from nl_original_chibi_pack import build_pack as original_chibi_pack, build_display_pack
    raster_d4["originalChibi"] = original_chibi_pack(ROOT)
    raster_d4["troopDisplay"] = build_display_pack(ROOT,raster_d4["originalChibi"])
    print("B03_DISPLAY_MASTER_RECEIPT",json.dumps({sid:{k:v for k,v in u.items() if k!="frames"} for sid,u in raster_d4["troopDisplay"].items() if u["binding"]=="master-display-id"},ensure_ascii=False))
    print("B03_DISPLAY_HD_RECEIPT",json.dumps({sid:{k:v for k,v in u.items() if k!="frames"} for sid,u in raster_d4["troopDisplay"].items() if u["binding"]=="hd-derivative-display-id"},ensure_ascii=False))
    assert art_d2.count("__NL_D4_RASTER__") == 1
    art_d2 = art_d2.replace("__NL_D2_SHEETS__", js_json(art_sheets)).replace("__NL_D2_FX__", js_json(art_fx)).replace("__NL_D4_RASTER__", js_json(raster_d4))
    city_dir = ROOT / "assets/ngoalong/original"
    city_manifest = json.loads((city_dir / "capital_courtyard_v1.manifest.json").read_text(encoding="utf-8"))
    city_source = city_dir / "capital_courtyard_v1_source.png"
    city_runtime = city_dir / "capital_courtyard_v1.webp"
    city_source_bytes = city_source.read_bytes()
    city_runtime_bytes = city_runtime.read_bytes()
    source_meta = city_manifest["files"]["sourcePng"]
    runtime_meta = city_manifest["files"]["runtimeWebp"]
    if (source_meta["bytes"] != len(city_source_bytes) or
        source_meta["sha256"] != hashlib.sha256(city_source_bytes).hexdigest() or
        not city_source_bytes.startswith(b"\x89PNG\r\n\x1a\n") or
        runtime_meta["bytes"] != len(city_runtime_bytes) or
        runtime_meta["sha256"] != hashlib.sha256(city_runtime_bytes).hexdigest() or
        city_runtime_bytes[:4] != b"RIFF" or city_runtime_bytes[8:12] != b"WEBP"):
        raise ValueError("Capital courtyard art differs from its provenance manifest")
    city_art = (TOOLS / "nl_city_art_v1.js").read_text(encoding="utf-8")
    if (city_art.count("// === NL-CITY-ART-V1:") != 1 or
        city_art.count("// === end NL-CITY-ART-V1 ===") != 1 or
        city_art.count("__NL_CITY_ART_DATA_URL__") != 1 or "</script" in city_art.lower()):
        raise ValueError("Invalid city art runtime module")
    city_url = "data:image/webp;base64," + b64encode(city_runtime_bytes).decode("ascii")
    city_art = city_art.replace("__NL_CITY_ART_DATA_URL__", js_json(city_url)).replace("__NL_WLY2_ENV_DATA__", js_json({k:v for k,v in environment.items() if k not in ("audio","audioSource","battleAlternates")}))
    audio = (TOOLS / "nl_audio_v1.js").read_text(encoding="utf-8")
    if audio.count("// === NL-AUDIO-V1:") != 1 or audio.count("// === end NL-AUDIO-V1 ===") != 1 or "</script" in audio.lower():
        raise ValueError("Invalid original audio module")
    audio = audio.replace("__NL_SOURCE_AUDIO__", js_json(environment.get("audio",{})))
    # V4 heroine art is bound to stable gameplay IDs. Masters remain as source
    # PNGs; only optimized local WebP data URLs enter the offline game bundle.
    hero_data = json.loads((ROOT / "data/ngoalong/modules/heroes/hero_systems_v1.json").read_text(encoding="utf-8"))
    art_dir = ROOT / "assets/ngoalong/nl_v1/portraits"
    art_manifest = json.loads((art_dir / "hero_art_v5.json").read_text(encoding="utf-8"))
    art_v6_path = art_dir / "hero_art_v6.json"
    art_v6 = json.loads(art_v6_path.read_text(encoding="utf-8")) if art_v6_path.exists() else {"schemaVersion": 1, "offlineEmbedded": True, "heroes": {}}
    if hero_data.get("schemaVersion") != 1 or len(hero_data.get("systems", [])) != 12:
        raise ValueError("Hero development database must contain all twelve systems")
    if art_manifest.get("schemaVersion") != 1 or not art_manifest.get("offlineEmbedded"):
        raise ValueError("Hero art catalogue must be versioned and offline embedded")
    if art_v6.get("schemaVersion") != 1 or not art_v6.get("offlineEmbedded"):
        raise ValueError("V6 hero art catalogue must be versioned and offline embedded")
    art_heroes = dict(art_manifest.get("heroes", {}))
    for hero_id, record in art_v6.get("heroes", {}).items():
        if hero_id in art_heroes:
            raise ValueError(f"V6 art must not overwrite existing V5 hero art: {hero_id}")
        art_heroes[hero_id] = record
    hero_art = {}
    art_kinds = ("portrait", "splash", "character")
    for hero_id, character in art_heroes.items():
        compiled = {}
        for kind in art_kinds:
            asset = character.get(kind)
            if not asset:
                continue
            source = art_dir / asset["sourcePng"]
            runtime = art_dir / asset["runtimeWebp"]
            # Canonical heroine naming provenance; still requires visual review.
            if "female-" not in runtime.name:
                raise ValueError(f"Non-heroine runtime asset in canonical manifest: {hero_id}/{kind}: {runtime.name}")
            source_bytes, runtime_bytes = source.read_bytes(), runtime.read_bytes()
            if not source_bytes.startswith(b"\x89PNG\r\n\x1a\n") or runtime_bytes[:4] != b"RIFF" or runtime_bytes[8:12] != b"WEBP":
                raise ValueError(f"Invalid hero artwork file: {hero_id}/{kind}")
            expected_source = asset.get("sourceSha256")
            expected_runtime = asset.get("runtimeSha256")
            if expected_source and hashlib.sha256(source_bytes).hexdigest() != expected_source:
                raise ValueError(f"Hero master changed without manifest update: {hero_id}/{kind}")
            if expected_runtime and hashlib.sha256(runtime_bytes).hexdigest() != expected_runtime:
                raise ValueError(f"Hero runtime image changed without manifest update: {hero_id}/{kind}")
            compiled[kind] = "data:image/webp;base64," + b64encode(runtime_bytes).decode("ascii")
        if compiled:
            hero_art[hero_id] = compiled
    for alias, target in art_manifest.get("aliases", {}).items():
        if target in hero_art:
            hero_art[alias] = hero_art[target]
    # Deduplicate aliases and identical WebP bytes without changing any hero IDs.
    art_pool = []
    art_index = {}
    art_refs = {}
    for hid, record in hero_art.items():
        refs = {}
        for kind, uri in record.items():
            if uri not in art_index:
                art_index[uri] = len(art_pool)
                art_pool.append(uri)
            refs[kind] = art_index[uri]
        art_refs[hid] = refs
    hero_art_packed = {"pool": art_pool, "refs": art_refs}
    print(f"NL premium hero art: {len(hero_art)} IDs, {len(art_pool)} unique assets")
    # Same identity sources used by Content C (14 base + 207 + additions).
    alpha = json.loads((ROOT / "data/ngoalong/alpha_content.json").read_text(encoding="utf-8"))
    runtime_roster = {h["id"]: h.get("name", h["id"])
                      for h in [*alpha["heroes"]["projectRoster"], *alpha["heroes"]["hero207Roster"], *content_c["heroes"]]}
    missing_portrait = [{"id": hid, "name": name} for hid, name in sorted(runtime_roster.items()) if not hero_art.get(hid, {}).get("portrait")]
    missing_character = [{"id": hid, "name": name} for hid, name in sorted(runtime_roster.items()) if not hero_art.get(hid, {}).get("character")]
    unused_art_ids = sorted(set(hero_art) - set(runtime_roster))
    print("NL HERO ART COVERAGE:", json.dumps({"runtimeIds":len(runtime_roster), "portraitCovered":len(runtime_roster)-len(missing_portrait),
          "characterCovered":len(runtime_roster)-len(missing_character), "missingPortrait":missing_portrait,
          "missingCharacter":missing_character,"unusedArtIds":unused_art_ids}, ensure_ascii=False))
    # AF-R3: only reviewed, exact-name source illustrations enter the offline build.
    from base64 import b64decode
    from re import fullmatch
    af_pack = json.loads((ROOT / "assets/ngoalong/asset_factory/r3/skill-art-runtime.json").read_text(encoding="utf-8"))
    af_skill_art = af_pack["art"]
    af_source_names = {
        st["skill"]["name"] for h in content_c["mobileHeroSource"]["details"].values()
        for st in h.get("stages", []) if isinstance(st.get("skill"), dict) and st["skill"].get("name")
    }
    if af_pack.get("schemaVersion") != 1 or not af_skill_art or not set(af_skill_art).issubset(af_source_names):
        raise ValueError("AF-R3 skill source registry mismatch")
    # AF-R4 overlay: preserve R3 entries and source archive; embed reviewed crops only.
    from nl_af_r4_assets import load_r4_assets
    af_r4 = load_r4_assets(ROOT, af_pack, af_source_names)
    af_skill_art = {**af_skill_art, **af_r4["skills"]}
    af_ids = set()
    af_total_bytes = af_r4["extraBytes"]
    for name, row in af_skill_art.items():
        uri = row["uri"]
        if not fullmatch(r"[A-Z0-9-]+", row["id"]) or row["id"] in af_ids or not uri.startswith("data:image/webp;base64,"):
            raise ValueError("AF-R3 invalid asset identity: " + name)
        pixels = b64decode(uri.split(",", 1)[1], validate=True)
        if pixels[:4] != b"RIFF" or pixels[8:12] != b"WEBP" or hashlib.sha256(pixels).hexdigest() != row["sha256"]:
            raise ValueError("AF-R3 asset bytes/hash mismatch: " + name)
        af_ids.add(row["id"])
        af_total_bytes += len(pixels)
    if af_total_bytes > 2_000_000:
        raise ValueError("AF-R3 offline payload budget exceeded")
    hero_systems = (TOOLS / "nl_hero_systems_v1.js").read_text(encoding="utf-8")
    hero_style = (TOOLS / "nl_hero_systems_v1.css").read_text(encoding="utf-8") + "\n" + (TOOLS / "nl_imperial_design.css").read_text(encoding="utf-8")
    rc_root = ROOT / "assets/ngoalong/ui/royal-crimson"
    rc_fonts = [("Viaoda Libre", "ViaodaLibre-Regular.ttf", "400"), ("Playfair Display", "PlayfairDisplay[wght].ttf", "400 900"), ("Be Vietnam Pro", "BeVietnamPro-Regular.ttf", "400"), ("Be Vietnam Pro", "BeVietnamPro-SemiBold.ttf", "600")]
    for family, filename, weight in rc_fonts:
        font = rc_root / "fonts" / filename
        if font.is_file():
            hero_style += "\n@font-face{font-family:\"" + family + "\";src:url(data:font/ttf;base64," + b64encode(font.read_bytes()).decode("ascii") + ") format(\"truetype\");font-style:normal;font-weight:" + weight + ";font-display:swap;}"
    rc_pack = rc_root / "runtime.json"
    rc_assets = json.loads(rc_pack.read_text(encoding="utf-8")) if rc_pack.is_file() else {}
    if set(rc_assets) & set(af_r4["warAssets"]):
        raise ValueError("AF-R4 tactical art key collision")
    rc_assets.update(af_r4["warAssets"])
    item_art_dir = rc_root / "item-art"
    item_art_registry = json.loads((item_art_dir / "registry.json").read_text(encoding="utf-8"))
    for group, rows in (("equipment", playable), ("items", item_playables)):
        if {row["id"] for row in item_art_registry[group]} != {row["id"] for row in rows}:
            raise ValueError("Item artwork registry ID drift: " + group)
    item_art_icons = {p.stem: "data:image/svg+xml;base64," + b64encode(p.read_bytes()).decode("ascii") for p in sorted(item_art_dir.glob("*.svg"))}
    if len(item_art_icons) != 16:
        raise ValueError("Item artwork family count drift")
    # Only representative fallback families change; exact source-ID priority is untouched.
    if set(af_r4["families"]) - set(item_art_icons):
        raise ValueError("AF-R4 unknown item fallback family")
    item_art_icons.update(af_r4["families"])
    item_art = (TOOLS / "nl_item_art_family.js").read_text(encoding="utf-8")
    if item_art.count("__NL_ITEM_ART_PACK__") != 1 or "</script" in item_art.lower():
        raise ValueError("Invalid original item artwork adapter")
    # Art-only identity bridge; the 411 project + 399 Mobile IDs stay separate.
    art_slots = {1:"weapon",2:"armor",3:"horse",4:"book",5:"cloak",6:"shield",7:"artifact"}
    art_source_rows = [
        {"sourceId":str(row["id"]), "name":row["name"], "slot":art_slots[row["type"]],
         "group":row["qualityName"], "quality":row["quality"], "level":row["level"], "icon":row.get("icon") or ""}
        for row in mobile_source["equipment"]
    ]
    art_rows = [{"id":row["id"],"name":row["name"],"slot":row["slot"],
                 "group":row["sourceGroup"],"level":row.get("displayedLevel")}
                for row in playable]
    # Presentation-only warehouse identity records; no effect, price or Save changes.
    item_source_rows = [{"sourceId":str(row["id"]), "name":row["name"],
                         "sourceCategory":row["typeName"], "quality":row.get("quality"),
                         "level":row.get("level"), "icon":row.get("icon") or ""}
                        for row in mobile_source["items"]]
    item_art_rows = [{"id":row["id"],"name":row["name"],"category":row["category"],
                      "sourceCategory":row.get("sourceCategory",""),
                      "level":row.get("displayedLevel"),"kind":(row.get("effectRule") or {}).get("kind")}
                     for row in item_playables]
    # Runtime-owned project item (nl_item_integration_v1.js); art identity only.
    # Keep the runtime acquisition/effect/Save authority unchanged.
    if any(row["id"] == "nl-v3-rebirth-pill" for row in item_art_rows):
        raise ValueError("Duplicate runtime rebirth pill art identity")
    item_art_rows.append({"id":"nl-v3-rebirth-pill","name":"Chuyển Sinh Đan","category":"material",
                          "sourceCategory":"Vật Liệu","level":None,"kind":"HERO_REBIRTH_REAGENT"})
    if len(item_source_rows)!=746 or len({row["sourceId"] for row in item_source_rows})!=746:
        raise ValueError("Warehouse source artwork identity drift")
    from nl_c6_assets import compile_atlases
    c6 = compile_atlases(ROOT)
    item_art_icons.update({k:c6["icons"]["HUD_"+k] for k in ("key","mace")})
    art_pack = {"c6":c6,"icons":item_art_icons,"registry":item_art_registry,
                "equipmentRows":art_rows,"mobileEquipment":art_source_rows,
                "itemRows":item_art_rows,"mobileItems":item_source_rows}
    item_art = item_art.replace("__NL_ITEM_ART_PACK__", js_json(art_pack))
    # F02 R13 original environment, kept separate from the live map controls.
    f02_environment = (ROOT / "assets/ngoalong/ui/royal-crimson/f02/chapter-02-hulao-luoyang.webp").read_bytes()
    if (f02_environment[:4] != b"RIFF" or f02_environment[8:12] != b"WEBP" or
        hashlib.sha256(f02_environment).hexdigest() != "cbec71f5a9d2828ac44e281e9974d87703602031fb8bf8bd268dfc062488f715"):
        raise ValueError("F02 Chapter II environment asset identity mismatch")
    f02_art = {"chapter-02": "data:image/webp;base64," + b64encode(f02_environment).decode("ascii")}
    # R14: standalone asset inventory. Existing portrait provider remains authoritative.
    f02_root = ROOT / "assets/ngoalong/ui/royal-crimson/f02"
    f02_manifest = json.loads((f02_root / "modular-manifest.json").read_text(encoding="utf-8"))
    f02_rows = f02_manifest["assets"]
    f02_ui = {}
    if len(f02_rows) != 15 or len({row["id"] for row in f02_rows}) != 15:
        raise ValueError("F02 R14 modular inventory drift")
    for row in f02_rows:
        if row["kind"] != "ui":
            continue
        data = (f02_root / row["path"]).read_bytes()
        blob_id = hashlib.sha1(("blob " + str(len(data)) + "\0").encode("ascii") + data).hexdigest()
        if blob_id != row["gitSha"]:
            raise ValueError("F02 modular asset identity mismatch: " + row["id"])
        if row["format"] == "webp":
            if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or hashlib.sha256(data).hexdigest() != row["sha256"]:
                raise ValueError("F02 raster asset drift: " + row["id"])
            mime = "image/webp"
        elif row["format"] == "svg":
            if not data.startswith(b"<svg ") or b"<script" in data.lower():
                raise ValueError("Invalid F02 vector asset: " + row["id"])
            mime = "image/svg+xml"
        else:
            raise ValueError("Unknown F02 asset format")
        f02_ui[row["id"]] = "data:" + mime + ";base64," + b64encode(data).decode("ascii")
    f02_pack = {"revision":f02_manifest["revision"],"ui":f02_ui,"portraits":[row for row in f02_rows if row["kind"]=="portrait"]}
    if len(f02_ui) != 11 or len(f02_pack["portraits"]) != 3:
        raise ValueError("F02 modular pack missing layer")
    # R18: separate owner-approved NPC art; the R14 kit and Chapter II stay immutable.
    r18_root = f02_root / "r18"
    r18_manifest = json.loads((r18_root / "manifest.json").read_text(encoding="utf-8"))
    r18_pack = {"portraits": {}, "fullbody": {}, "environments": {}}
    r18_npcs = {"nl-npc-16", "nl-npc-25", "nl-npc-26", "nl-npc-27", "nl-npc-28"}
    r18_cards = r18_npcs - {"nl-npc-28"}
    r18_chapters = {
        "nl-chapter-01": "chapter-01-yellow-turban-changshe.webp",
        "nl-chapter-03": "chapter-03-puyang-guandu.webp",
        "nl-chapter-04": "chapter-04-xinye-chibi.webp",
        "nl-chapter-05": "chapter-05-jiangling-hanzhong.webp",
        "nl-chapter-06": "chapter-06-jingzhou-qishan.webp",
        "nl-chapter-07": "chapter-07-wuzhang-unification.webp",
        "nl-chapter-08": "chapter-08-military-trials.webp",
    }
    if r18_manifest.get("revision") != "R18":
        raise ValueError("F02 R18 invalid revision")
    for row in r18_manifest["assets"]:
        asset_id, kind = row["id"], row["kind"]
        if kind == "portrait" and asset_id in r18_npcs:
            target, filename = r18_pack["portraits"], asset_id + "-female-portrait.webp"
        elif kind == "fullbody" and asset_id in r18_cards:
            target, filename = r18_pack["fullbody"], asset_id + "-fullbody.webp"
        elif kind == "environment" and asset_id in r18_chapters:
            target, filename = r18_pack["environments"], r18_chapters[asset_id]
        else:
            raise ValueError("F02 R18 unknown asset identity: " + asset_id)
        if row["path"] != filename or asset_id in target:
            raise ValueError("F02 R18 invalid or duplicate path: " + asset_id)
        data = (r18_root / filename).read_bytes()
        if (data[:4] != b"RIFF" or data[8:12] != b"WEBP" or len(data) != row["bytes"]
                or hashlib.sha256(data).hexdigest() != row["sha256"]):
            raise ValueError("F02 R18 raster identity mismatch: " + asset_id)
        target[asset_id] = {"name": row.get("name", ""), "asset": filename[:-5],
                            "src": "data:image/webp;base64," + b64encode(data).decode("ascii")}
    if (set(r18_pack["portraits"]) != r18_npcs or set(r18_pack["fullbody"]) != r18_cards
            or set(r18_pack["environments"]) != set(r18_chapters)):
        raise ValueError("F02 R18 incomplete approved assets")
    # Owner: full-body cards are source-only. Validate and retain their files, never embed them.
    del r18_pack["fullbody"]
    rc_runtime = "window.__NL_AF_SKILL_ART__=" + js_json(af_skill_art) + ";\n" + "window.__NL_AF_WAR_ICONS__=" + js_json(af_r4["warKeys"]) + ";\n" + "window.__RC_UI_ASSETS__=" + js_json(rc_assets) + ";\n" + "window.__NL_F02_CHAPTER_ART__=" + js_json(f02_art) + ";\n" + "window.__NL_F02_MODULAR__=" + js_json(f02_pack) + ";\n" + "window.__NL_F02_R18__=" + js_json(r18_pack) + ";\n" + item_art
    placeholders = ("__NL_HERO_SYSTEM_CONFIG__", "__NL_HERO_ART__", "__NL_HERO_SYSTEM_STYLE__")
    if any(hero_systems.count(marker) != 1 for marker in placeholders) or "</script" in hero_systems.lower() or "</style" in hero_style.lower():
        raise ValueError("Invalid hero systems source or art/style placeholder")
    hero_systems = (hero_systems.replace(placeholders[0], js_json(hero_data))
                    .replace(placeholders[1], js_json(hero_art_packed))
                    .replace(placeholders[2], js_json(hero_style)))
    # I04 activation: one canonical inventory, one Save v5, no external assets.
    i04_engine = (DATA / "i04_engine.js").read_text(encoding="utf-8")
    i04_bridge = (TOOLS / "nl_i04_runtime_bridge.js").read_text(encoding="utf-8")
    i04_rules = json.loads((DATA / "i04_runtime_rules.json").read_text(encoding="utf-8"))
    if (i04_bridge.count("__NL_I04_RUNTIME_RULES__") != 1 or
        "</script" in i04_engine.lower() or "</script" in i04_bridge.lower() or
        len(i04_rules["gear"]) != 299 or len(i04_rules["items"]) != 667 or len(i04_rules["recipes"]) != 9):
        raise ValueError("I04 runtime payload drift")
    i04_bridge = i04_bridge.replace("__NL_I04_RUNTIME_RULES__", js_json(i04_rules))
    e04_city_pack_path = ROOT / "assets/ngoalong/ui/royal-crimson/city-modular-runtime.json"
    e04_city_pack = json.loads(e04_city_pack_path.read_text(encoding="utf-8"))
    if (e04_city_pack.get("schema") != 1 or len(e04_city_pack.get("sprites", {})) != 45 or
        not e04_city_pack.get("background", "").startswith("data:image/webp;base64,") or
        not all(isinstance(v, str) and v.startswith("data:image/webp;base64,") for v in e04_city_pack["sprites"].values())):
        raise ValueError("E04 modular city pack missing or invalid")
    e04_registry = json.loads((ROOT / "assets/ngoalong/ui/royal-crimson/architecture-production-registry.json").read_text(encoding="utf-8"))
    e04_expected = {e["id"] for e in e04_registry["entries"]} | {"tavern", "art_bridge", "art_gate", "art_pavilion", "art_wall_corner", "art_wall_straight", "art_watchtower"}
    if len(e04_expected) != 45 or set(e04_city_pack["sprites"]) != e04_expected:
        raise ValueError("E04 city exact-ID coverage drift")
    # Use the existing fully painted capital, not the empty modular construction ground.
    approved_city = (ROOT / "assets/ngoalong/original/capital_complete_approved.webp").read_bytes()
    if approved_city[:4] != b"RIFF" or approved_city[8:12] != b"WEBP":
        raise ValueError("Approved E04 city WebP invalid")
    e04_city_pack["background"] = "data:image/webp;base64," + b64encode(approved_city).decode("ascii")
    e04_city = (TOOLS / "nl_e04_city_modular.js").read_text(encoding="utf-8")
    if e04_city.count("__NL_E04_CITY_PACK__") != 1 or "</script" in e04_city.lower():
        raise ValueError("Invalid modular city runtime")
    e04_city = e04_city.replace("__NL_E04_CITY_PACK__", js_json(e04_city_pack))
    # Native R5.1 uses the original R4 artwork already preserved in the repository.
    import re
    r51_source = (TOOLS / "ui-studio/hybrid-native/r4-source.html").read_text(encoding="utf-8")
    r51_keys = {"r4_fire", "r4_dragon", "r4_bagua", "flame", "slash", "comet", "lotus", "glint"}
    r51_art = {k: v for k, v in re.findall(r'"((?:r4_)?[a-z_]+)"\s*:\s*"(data:image/(?:webp|png);base64,[A-Za-z0-9+/=]+)"', r51_source) if k in r51_keys}
    r51_native = (TOOLS / "nl_r51_native.js").read_text(encoding="utf-8")
    if set(r51_art) != r51_keys or r51_native.count("__NL_R51_ART__") != 1 or "</script" in r51_native.lower():
        raise ValueError("Invalid original R4 art / native R5.1 presentation source")
    r51_native = r51_native.replace("__NL_R51_ART__", js_json(r51_art))
    combat_identity = (TOOLS / "nl_combat_identity_r1.js").read_text(encoding="utf-8")
    if combat_identity.count("// === NL COMBAT IDENTITY R1 ===") != 1 or "</script" in combat_identity.lower():
        raise ValueError("Invalid combat identity runtime")
    return "\n".join([BEGIN, rc_runtime, engine.rstrip(), ui.rstrip(), balance_engine.rstrip(), item_engine.rstrip(), item_ui.rstrip(), bridge.rstrip(), classic_a2.rstrip(), classic_a3.rstrip(), classic_b1.rstrip(), classic_b3.rstrip(), b4.rstrip(), world_a4.rstrip(), advanced.rstrip(), c_runtime.rstrip(), art_d2.rstrip(), city_art.rstrip(), audio.rstrip(), hero_systems.rstrip(), i04_engine.rstrip(), i04_bridge.rstrip(), e04_city.rstrip(), r51_native.rstrip(), combat_identity.rstrip(), END])


def render(html: str, insertion: str) -> str:
    from nl_content_c_native import apply_c_native
    from nl_fixed_window_v2 import apply_fixed_window
    from nl_offline_media import strip_bank
    html = apply_c_native(strip_bank(html))
    # CIR3: strengthen authoritative native damage numbers without duplicating
    # a hit, modifying its amount or adding a second floating-number owner.
    number_old = "ctx.fillText(h.number,to.x,to.y-67-p*32);ctx.restore();"
    number_new = "ctx.lineJoin='round';ctx.strokeStyle='#19100f';ctx.lineWidth=3.5;ctx.strokeText(h.number,to.x,to.y-67-p*32);ctx.fillText(h.number,to.x,to.y-67-p*32);ctx.restore();"
    if html.count(number_new) != 1:
        if html.count(number_old) != 1:
            raise ValueError("CIR3 native damage number anchor drift")
        html = html.replace(number_old, number_new, 1)
    if html.count(BOOT) != 1:
        raise ValueError(f"Canonical bootstrap marker mismatch: {html.count(BOOT)}")
    if html.count(BEGIN) != html.count(END) or html.count(BEGIN) > 1:
        raise ValueError("Unbalanced item block")
    if BEGIN not in html:
        html = html.replace(BOOT, insertion + "\n" + BOOT, 1)
    else:
        start = html.index(BEGIN)
        stop = html.index(END, start) + len(END)
        html = html[:start] + insertion + html[stop:]
    # Keep the existing embedded presentation script synchronized with its source.
    # Do not touch the surrounding UI assets, CSS or bootstrap.
    begin = "/* === NL-ROYAL-PRESENTATION-V3 ==="
    end = "/* === END NL-ROYAL-PRESENTATION-V3 === */"
    if begin in html or end in html:
        if html.count(begin) != 1 or html.count(end) != 1:
            raise ValueError("Unbalanced Royal Presentation V3 script")
        presentation = (TOOLS / "nl_royal_presentation_v3.js").read_text(encoding="utf-8").rstrip()
        if not presentation.startswith(begin) or not presentation.endswith(end) or "</script" in presentation.lower():
            raise ValueError("Invalid Royal Presentation V3 source")
        start = html.index(begin)
        stop = html.index(end, start) + len(end)
        html = html[:start] + presentation + html[stop:]
    return apply_fixed_window(html)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    before = INDEX.read_text(encoding="utf-8")
    from nl_offline_media import MediaBank
    media = MediaBank()
    after = media.install(render(before, payload(media=media)))
    changed = before != after
    if changed and args.check:
        raise SystemExit("NL Items canonical HTML is missing or differs from source")
    if changed:
        INDEX.write_text(after, encoding="utf-8", newline="")
    mobile_source=json.loads((DATA / "mobile_wiki_v1.json").read_text(encoding="utf-8"))
    catalogue=json.loads((DATA / "catalogue.json").read_text(encoding="utf-8"))
    mobile_counts=mobile_source["sourceCounts"]
    group_item_rows=catalogue["items"]
    print(
        f"NL_ITEMS: Mobile Wiki gear {mobile_counts['equipment']}, playable gear 411; "
        f"Mobile Wiki items {mobile_counts['items']}, Group04 playable items "
        f"{sum(x['integration']=='PLAYABLE' for x in group_item_rows)}, "
        f"Group04 reference items {sum(x['integration']=='REFERENCE_ONLY' for x in group_item_rows)}, "
        f"sha256={hashlib.sha256(after.encode('utf-8')).hexdigest()} "
        f"changed={changed} check={args.check}"
    )


if __name__ == "__main__":
    main()
