#!/usr/bin/env python3
"""Normalize the current public Mobile Wiki equipment/item detail tables.

Raw Wiki captures are immutable. The source model retains exact values and
versioned gameplay adapters are recorded separately in the field crosswalk.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/ngoalong/research/mobile_wiki_2026-11-26/full_public_raw"
OUT = ROOT / "data/ngoalong/modules/inventory/mobile_wiki_v1.json"
CROSSWALK = ROOT / "data/ngoalong/modules/inventory/mobile_wiki_crosswalk_v1.json"
CDN = "https://cdn-mainsite-aka.vnggames.com/products/mwly/landing/2026-ngoa-long-wiki-clone/data/"
PAGE = "https://ngoalong.vnggames.com/ngoa-long-wiki/vat-pham/trang-bi"
ITEM_PAGE = "https://ngoalong.vnggames.com/ngoa-long-wiki/vat-pham"
SLOTS = {1: "weapon", 2: "armor", 3: "horse", 4: "book", 5: "cloak", 6: "shield", 7: "artifact"}
LABELS = {
    "Vật Công": "atk", "Pháp Công": "catk", "Mưu Công": "matk",
    "Vật Phòng": "def", "Pháp Phòng": "tdef", "Mưu Phòng": "mdef",
    "Lính": "hp", "Bạo Kích": "crit", "Phản Kích": "counter", "Né Tránh": "dodge",
}
SOURCE_RESOURCES = {
    "chiến công": ("res_3", "Chiến Công"),
    "tranh ngọc": ("res_16", "Tranh Ngọc"),
    "đá tôi luyện": ("res_62", "Đá Tôi Luyện"),
}
# The campaign capture uses source ID 0 for this progression item. Its drop
# rate/name are captured, but Wiki publishes neither a standalone item ID nor
# a per-drop quantity. Bind only this exact name/category to the existing
# Save-v5 wallet, and keep quantity=1 explicitly SIMULATED at runtime.
SOURCE_DROP_WALLETS = {
    ("sách vạn năng", "quân đoàn"): ("book-exp", "Sách Vạn Năng"),
}
SOURCE_GENERIC_MATERIAL_DROP_NPCS = frozenset({"1678", "1679", "1680", "1681"})
SOURCE_SHOP_TYPES = {
    1: {"resourceId": "res_1", "name": "Bạc", "currency": "silver"},
    2: {"resourceId": "res_2", "name": "Vàng", "currency": "gold"},
    15: {"resourceId": "res_15", "name": "Tử Long Ngọc", "material": True},
    16: {"resourceId": "res_16", "name": "Tranh ngọc", "material": True},
}


def read(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def norm_name(value: str) -> str:
    return re.sub(r"\s+", " ", str(value or "").strip()).casefold()


def normalize(root: Path = ROOT) -> tuple[dict, dict]:
    raw = root / RAW.relative_to(ROOT)
    manifest = read(raw / "capture_manifest.json")
    file_rows = {x["file"]: x for x in manifest["files"]}
    file_rows.update({x["file"]: {**file_rows.get(x["file"], {}), **x}
                      for x in manifest.get("dataRecords", [])})

    def pinned(rel: str, url: str):
        path = raw / rel
        row = file_rows.get(rel)
        if not path.is_file() or not row or row.get("url") != url or sha(path) != row.get("sha256"):
            raise ValueError("MOBILE_INVENTORY_SOURCE_HASH_OR_URL_DRIFT:" + rel)
        return read(path), row

    equipment_doc, eq_pin = pinned("data/equip-detail.json", CDN + "equip-detail.json")
    items_doc, item_pin = pinned("data/item-detail.json", CDN + "item-detail.json")
    item_index, index_pin = pinned("data/item-catalog.json", CDN + "item-catalog.json")
    campaign_dir = raw / "data/campaign"

    source_equipment = equipment_doc.get("items")
    source_items = items_doc.get("items")
    if not isinstance(source_equipment, list) or len(source_equipment) != 399:
        raise ValueError("MOBILE_EQUIPMENT_DETAIL_COUNT_DRIFT")
    if not isinstance(source_items, list) or len(source_items) != 746:
        raise ValueError("MOBILE_ITEM_DETAIL_COUNT_DRIFT")
    tiers = equipment_doc.get("equipTiers") or {}
    refinements = equipment_doc.get("equipRefine") or {}
    if set(tiers) != {str(i) for i in range(1, 20)} or set(refinements) != {str(i) for i in range(1, 8)}:
        raise ValueError("MOBILE_EQUIPMENT_TIER_OR_SLOT_DRIFT")

    equipment_by_id = {str(x["id"]): x for x in source_equipment}
    items_by_id = {str(x["id"]): x for x in source_items}
    if len(equipment_by_id) != len(source_equipment) or len(items_by_id) != len(source_items):
        raise ValueError("MOBILE_ITEM_DETAIL_DUPLICATE_ID")

    # Eight source-listed stone crates provide a bounded pool of named materials.
    # Four later campaign rows publish only the generic label “Nguyên liệu”.
    # Reuse those exact identities as an explicitly simulated random pool, never
    # as a claimed source item-ID mapping.
    material_pool_ids = []
    source_crates = 0
    for crate in source_items:
        if crate.get("typeName") != "Rương":
            continue
        match = re.match(r"^Quà Đá thần bí,\s*dùng được chọn 1 loại đá:\s*(.+?)\.?$",
                         str(crate.get("desc") or ""), re.I)
        if not match:
            continue
        labels = [label.strip() for label in match.group(1).split(",")]
        targets = []
        for label in labels:
            candidates = [row for row in source_items
                          if row.get("typeName") == "Vật Liệu" and
                          norm_name(row.get("name")) == norm_name(label)]
            targets.append(candidates[0] if len(candidates) == 1 else None)
        if len(labels) == 4 and all(targets):
            source_crates += 1
            material_pool_ids.extend(str(row["id"]) for row in targets)
    material_pool_ids = list(dict.fromkeys(material_pool_ids))
    if source_crates != 8 or len(material_pool_ids) != 32:
        raise ValueError("SIMULATED_CAMPAIGN_MATERIAL_POOL_SOURCE_DRIFT")

    drop_rows = []
    matched_gear: set[str] = set()
    matched_items: set[str] = set()
    matched_resources: set[str] = set()
    matched_wallets: set[str] = set()
    unresolved = []
    simulated_material_drops = []
    campaign_hashes = []
    campaign_npcs_by_ident: dict[str, list[dict]] = {}
    campaign_paths = sorted((campaign_dir).glob("[0-9]*.json"))
    campaign_paths = [p for p in campaign_paths if not p.stem.endswith("-cb")]
    if len(campaign_paths) != 249:
        raise ValueError("MOBILE_CAMPAIGN_DROP_SOURCE_MAP_COUNT_DRIFT")
    for path in campaign_paths:
        rel = path.relative_to(raw).as_posix()
        capture = file_rows.get(rel)
        if not capture or sha(path) != capture.get("sha256"):
            raise ValueError("MOBILE_CAMPAIGN_DROP_SOURCE_HASH_DRIFT:" + rel)
        campaign_hashes.append(capture["sha256"])
        doc = read(path)
        for npc in (doc.get("vn") or {}).get("npcs") or []:
            campaign_npcs_by_ident.setdefault(str(npc.get("ident")), []).append({
                "mapId": str(doc.get("key")), "npcId": str(npc.get("ident")),
                "npcName": npc.get("name"), "drops": npc.get("drops") or [],
            })
            for drop in npc.get("drops") or []:
                ident = str(drop.get("id", "0"))
                name = str(drop.get("name") or "")
                category = str(drop.get("category") or "")
                bound = None
                if ident != "0":
                    eq = equipment_by_id.get(ident)
                    item = items_by_id.get(ident)
                    candidates = []
                    if eq and eq.get("name") == name and eq.get("typeName") == category:
                        candidates.append(("equipment", eq))
                    if item and item.get("name") == name and item.get("typeName") == category:
                        candidates.append(("item", item))
                    if len(candidates) == 1:
                        kind, _record = candidates[0]
                        target = f"mobile-vng-{kind}-{ident}"
                        bound = {"kind": kind, "runtimeId": target, "classification": "SOURCE_EXACT"}
                        (matched_gear if kind == "equipment" else matched_items).add(ident)
                    else:
                        unresolved.append({"mapId": str(doc.get("key")), "npcId": npc.get("ident"),
                                           "sourceId": ident, "name": name, "category": category,
                                           "reason": "NO_UNIQUE_ID_NAME_AND_CATEGORY_MATCH"})
                else:
                    resource = SOURCE_RESOURCES.get(norm_name(name))
                    if resource:
                        resource_id, canonical = resource
                        # Verify the resource identity/name from the exact Wiki item index.
                        row = item_index.get(resource_id)
                        if row and norm_name(row.get("name")) == norm_name(canonical):
                            runtime_id = f"mobile-vng-resource-{resource_id}"
                            bound = {"kind": "resource", "runtimeId": runtime_id,
                                     "sourceResourceId": resource_id, "classification": "SOURCE_EXACT"}
                            matched_resources.add(resource_id)
                    wallet = SOURCE_DROP_WALLETS.get((norm_name(name), norm_name(category)))
                    if not bound and wallet:
                        wallet_id, canonical = wallet
                        if norm_name(name) == norm_name(canonical):
                            bound = {"kind": "wallet", "wallet": wallet_id,
                                     "sourceName": canonical,
                                     "classification": "DERIVED_FROM_EXACT_SOURCE_NAME_TO_SAVE_V5_WALLET",
                                     "quantityClassification": "SIMULATED_DEFAULT_ONE"}
                            matched_wallets.add(wallet_id)
                    npc_ident = str(npc.get("ident"))
                    if (not bound and str(doc.get("key")) == "80" and
                            npc_ident in SOURCE_GENERIC_MATERIAL_DROP_NPCS and
                            ident == "0" and name == "Nguyên liệu" and not category and
                            float(drop.get("rate") or 0) == 12):
                        bound = {"kind": "material-pool", "poolId": "mobile-stone-crate-materials-v1",
                                 "materialIds": material_pool_ids,
                                 "classification": "SIMULATED_GENERIC_CAMPAIGN_MATERIAL_POOL",
                                 "selectionClassification": "SIMULATED_UNIFORM_FROM_32_SOURCE_EXACT_STONE_CRATE_OPTIONS",
                                 "quantityClassification": "SIMULATED_DEFAULT_ONE"}
                        simulated_material_drops.append({"mapId": str(doc.get("key")), "npcId": npc_ident,
                            "sourceId": ident, "name": name, "category": category, "rate": drop.get("rate"),
                            "reason": "SOURCE_IDENTITY_UNPUBLISHED_SIMULATED_POOL_AND_QUANTITY"})
                    if not bound:
                        unresolved.append({"mapId": str(doc.get("key")), "npcId": npc.get("ident"),
                                           "sourceId": ident, "name": name, "category": category,
                                           "reason": "NO_PUBLIC_ITEM_ID_OR_UNIQUE_RESOURCE_INDEX_MATCH"})
                drop_rows.append({
                    "mapId": str(doc.get("key")), "npcId": str(npc.get("ident")),
                    "npcName": npc.get("name"), "sourceId": ident, "name": name,
                    "rate": drop.get("rate"), "category": category, "stats": drop.get("stats") or [],
                    "binding": bound,
                })

    # The equipment detail shard has a reverse list of map/NPC drop references.
    # Compare it with NPC-owned drop rows, but keep the NPC row authoritative
    # at runtime when these two public source views disagree.
    equipment_usage_drop_crosswalk = []
    usage_drop_counts = {"total": 0, "matchedNpcAndDrop": 0, "matchedNpcDropAndRate": 0,
                         "rateDrift": 0, "npcNotCaptured": 0, "npcFoundDropNotMatched": 0}
    for equipment in source_equipment:
        for reference in (equipment.get("usage") or {}).get("drops") or []:
            usage_drop_counts["total"] += 1
            ident = str(equipment["id"])
            candidates = campaign_npcs_by_ident.get(str(reference.get("objId")), [])
            matches = []
            for candidate in candidates:
                for drop in candidate["drops"]:
                    if (str(drop.get("id")) == ident and drop.get("name") == equipment.get("name") and
                            drop.get("category") == equipment.get("typeName")):
                        matches.append((candidate, drop))
            expected_rate = float(reference.get("rate") or 0)
            if not candidates:
                status = "REVERSE_DROP_NPC_NOT_IN_CAPTURE"
                runtime_status = "UNRESOLVED_NO_RUNTIME_DROP_BINDING"
                usage_drop_counts["npcNotCaptured"] += 1
            elif not matches:
                status = "NPC_FOUND_BUT_NO_MATCHING_CAMPAIGN_DROP"
                runtime_status = "UNRESOLVED_NO_RUNTIME_DROP_BINDING"
                usage_drop_counts["npcFoundDropNotMatched"] += 1
            else:
                usage_drop_counts["matchedNpcAndDrop"] += 1
                exact_rates = [candidate for candidate, drop in matches
                               if abs(float(drop.get("rate") or 0) / 100 - expected_rate) < 1e-9]
                if exact_rates:
                    status = "MATCHED_SOURCE_NPC_DROP_AND_RATE"
                    runtime_status = "APPLIED_FROM_NPC_OWNED_SOURCE_DROP_ROW"
                    usage_drop_counts["matchedNpcDropAndRate"] += 1
                else:
                    status = "REVERSE_DROP_RATE_CONFLICT"
                    runtime_status = "CONFLICT_PRESERVED_NPC_OWNED_RATE"
                    usage_drop_counts["rateDrift"] += 1
            equipment_usage_drop_crosswalk.append({
                "equipmentId": ident, "equipmentName": equipment.get("name"),
                "declaredMapId": str(reference.get("mapId")),
                "npcId": str(reference.get("objId")), "reverseDropRate": expected_rate,
                "matchedCampaignNpcs": [{"mapId": candidate["mapId"], "npcId": candidate["npcId"],
                                         "npcName": candidate["npcName"]} for candidate, _drop in matches],
                "campaignDropRates": [drop.get("rate") for _candidate, drop in matches],
                "status": status, "runtimeStatus": runtime_status,
            })
    if usage_drop_counts != {"total": 680, "matchedNpcAndDrop": 618, "matchedNpcDropAndRate": 613,
                             "rateDrift": 5, "npcNotCaptured": 29, "npcFoundDropNotMatched": 33}:
        raise ValueError("MOBILE_EQUIPMENT_REVERSE_DROP_AUDIT_DRIFT:" + json.dumps(usage_drop_counts, sort_keys=True))

    equipment_shop_costs = {}
    equipment_cost_crosswalk = []
    cost_type_counts = {}
    unresolved_equipment_costs = []
    for row in source_equipment:
        cost = row.get("cost") or 0
        if cost <= 0:
            continue
        cost_type = int(row.get("costType") or 0)
        cost_type_counts[str(cost_type)] = cost_type_counts.get(str(cost_type), 0) + 1
        currency = SOURCE_SHOP_TYPES.get(cost_type)
        binding = None
        status = "UNRESOLVED_COST_TYPE"
        if currency:
            catalog_row = item_index.get(currency["resourceId"])
            if not catalog_row or norm_name(catalog_row.get("name")) != norm_name(currency["name"]):
                raise ValueError("MOBILE_SHOP_CURRENCY_INDEX_DRIFT:" + currency["resourceId"])
            if cost_type in (1, 2) and norm_name(row.get("costName")) != norm_name(currency["name"]):
                raise ValueError("MOBILE_SHOP_CURRENCY_LABEL_DRIFT:" + str(row.get("id")))
            if currency.get("material"):
                binding = {"shopCost": {}, "shopMaterials": [{
                    "id": f"mobile-vng-resource-{currency['resourceId']}",
                    "sourceResourceId": currency["resourceId"], "name": catalog_row["name"],
                    "quantity": int(cost),
                }]}
            else:
                binding = {"shopCost": {currency["currency"]: int(cost)}, "shopMaterials": []}
            equipment_shop_costs[str(row["id"])] = binding
            status = "SOURCE_EXACT_SHOP_COST"
        else:
            unresolved_equipment_costs.append({"equipmentId": str(row["id"]), "name": row.get("name"),
                                               "cost": cost, "costType": cost_type,
                                               "costName": row.get("costName"),
                                               "reason": "COST_TYPE_HAS_NO_PUBLIC_RESOURCE_BINDING"})
        equipment_cost_crosswalk.append({"equipmentId": str(row["id"]), "name": row.get("name"),
                                         "cost": cost, "costType": cost_type,
                                         "costName": row.get("costName"), "binding": binding,
                                         "status": status})
    if cost_type_counts != {"15": 10, "1": 50, "16": 16, "0": 22, "2": 20}:
        raise ValueError("MOBILE_EQUIPMENT_COST_TYPE_DRIFT:" + json.dumps(cost_type_counts, sort_keys=True))
    if len(equipment_shop_costs) != 96 or len(unresolved_equipment_costs) != 22:
        raise ValueError("MOBILE_EQUIPMENT_SHOP_BINDING_DRIFT")

    runtime_equipment = []
    active_gear = matched_gear | set(equipment_shop_costs)
    for ident in sorted(active_gear, key=lambda x: int(x)):
        row = equipment_by_id[ident]
        slot = SLOTS.get(row.get("type"))
        if not slot:
            raise ValueError("MOBILE_DROPPED_EQUIPMENT_UNKNOWN_SLOT:" + ident)
        raw_stats = row.get("stats") or []
        # A stable field order keeps the generated module byte-for-byte
        # reproducible across Python processes with randomized hash seeds.
        stats = {target: 0 for target in sorted(set(LABELS.values()) | {"int"})}
        for attr in raw_stats:
            target = LABELS.get(attr.get("label"))
            if target:
                stats[target] = int(attr.get("base") or 0)
        runtime_equipment.append({
            "id": f"mobile-vng-equipment-{ident}", "sourceId": ident,
            "name": row["name"], "category": "equipment", "integration": "PLAYABLE",
            "sourceEdition": "CURRENT_VNG_MOBILE_WIKI", "sourceGroup": row.get("qualityName") or "",
            "displayedLevel": row.get("level"), "requiredLevel": 1, "slot": slot,
            "rarity": row.get("qualityName") or "Thường", "stats": stats,
            "sourceStats": raw_stats, "sourceQuality": row.get("quality"),
            "sourceType": row.get("type"), "sourceTypeName": row.get("typeName"),
            "sourceDesc": row.get("desc") or "", "sourceIcon": row.get("icon"),
            "mobileEnhancement": {
                "classification": "SOURCE_EXACT", "maxLevel": 425,
                "inc": (row.get("cuongHoa") or {}).get("inc"),
                "coef": (row.get("cuongHoa") or {}).get("coef"),
                "qualityCoef": (tiers.get(str(row.get("quality"))) or {}).get("coef", 1),
                "tierName": (tiers.get(str(row.get("quality"))) or {}).get("name", row.get("qualityName")),
                "statScale": 0.001,
                "formulaId": "VNG_WIKI_BAC_CUONG_HOA_V1",
                "sourcePage": PAGE, "sourceDataUrl": CDN + "equip-detail.json",
            },
            "mobileRefinement": {
                "classification": "SOURCE_EXACT_DATA_WITH_RUNTIME_EFFECTS_UNRESOLVED",
                "slot": str(row.get("type")), "sourcePools": refinements.get(str(row.get("type"))),
            },
            "mobileSale": {"classification": "SOURCE_EXACT_VALUE_WITH_SIMULATED_CURRENCY",
                           "amount": int(row.get("sell") or 0), "currency": "silver",
                           "currencyClassification": "SIMULATED",
                           "currencyReason": "Wiki sell value has no currency field; runtime maps it to Bạc."},
            "acquisitionRule": ({"kind": "SHOP", "classification": "SOURCE_EXACT",
                                 "shopCost": equipment_shop_costs[ident]["shopCost"],
                                 "shopMaterials": equipment_shop_costs[ident]["shopMaterials"],
                                 "campaignDropAlso": ident in matched_gear,
                                 "sourceDataUrl": CDN + "equip-detail.json"}
                                if ident in equipment_shop_costs else
                                {"kind": "MOBILE_DROP", "classification": "SOURCE_EXACT"}),
            "enhancementRule": {"kind": "MOBILE_WIKI_EXACT", "maxLevel": 425},
            "fieldProvenance": {
                "name": "SOURCE_EXACT", "sourceStats": "SOURCE_EXACT",
                "stats": "DERIVED_FROM_SOURCE", "requiredHeroLevel": "SIMULATED",
                "enhancementRule": "SOURCE_EXACT",
                "acquisitionRule": "SOURCE_EXACT", "refinementEffects": "UNRESOLVED",
            },
            "provenance": {"classification": "SOURCE_EXACT", "sourceId": "mobile-wiki-equip-detail",
                            "checkedAt": manifest.get("retrievedAtUtc")},
        })

    runtime_materials = []
    for ident in sorted(matched_items, key=lambda x: int(x)):
        row = items_by_id[ident]
        runtime_materials.append({
            "id": f"mobile-vng-item-{ident}", "sourceId": ident,
            "name": row["name"], "category": "material", "integration": "PLAYABLE",
            "sourceEdition": "CURRENT_VNG_MOBILE_WIKI", "sourceCategory": row.get("typeName"),
            "sourceIcon": row.get("icon"), "sourceDesc": row.get("desc") or "",
            "sourceQuality": row.get("quality"), "sourceLevel": row.get("level"),
            "effectRule": None,
            "acquisitionRule": {"kind": "MOBILE_DROP", "classification": "SOURCE_EXACT"},
            "fieldProvenance": {"name": "SOURCE_EXACT", "acquisitionRule": "SOURCE_EXACT",
                                "activeUseEffect": "UNRESOLVED"},
            "provenance": {"classification": "SOURCE_EXACT", "sourceId": "mobile-wiki-item-detail",
                            "checkedAt": manifest.get("retrievedAtUtc")},
        })

    for resource_id in sorted(matched_resources):
        row = item_index[resource_id]
        runtime_materials.append({
            "id": f"mobile-vng-resource-{resource_id}", "sourceId": resource_id,
            "name": row["name"], "category": "material", "integration": "PLAYABLE",
            "sourceEdition": "CURRENT_VNG_MOBILE_WIKI", "sourceCategory": "Tài Nguyên",
            "sourceIcon": row.get("icon"), "sourceDesc": "",
            "acquisitionRule": {"kind": "MOBILE_DROP", "classification": "SOURCE_EXACT"},
            "effectRule": None,
            "fieldProvenance": {"name": "SOURCE_EXACT", "dropRate": "SOURCE_EXACT",
                                "quantityPerDrop": "SIMULATED_DEFAULT_ONE", "activeUseEffect": "UNRESOLVED"},
            "provenance": {"classification": "SOURCE_EXACT", "sourceId": "mobile-wiki-item-catalog",
                            "checkedAt": manifest.get("retrievedAtUtc")},
        })

    # Tử Long Ngọc is an exact Wiki shop currency, but the inspected public
    # sources do not state how the player earns it. Keep it spendable and
    # visibly unresolved; a later source-backed activity may supply it.
    if any(int(row.get("costType") or 0) == 15 and (row.get("cost") or 0) > 0 for row in source_equipment):
        resource_id = "res_15"
        row = item_index.get(resource_id)
        if not row or norm_name(row.get("name")) != norm_name("Tử Long Ngọc"):
            raise ValueError("MOBILE_TU_LONG_NGOC_INDEX_DRIFT")
        runtime_materials.append({
            "id": f"mobile-vng-resource-{resource_id}", "sourceId": resource_id,
            "name": row["name"], "category": "material", "integration": "PLAYABLE",
            "sourceEdition": "CURRENT_VNG_MOBILE_WIKI", "sourceCategory": "Tài Nguyên",
            "sourceIcon": row.get("icon"), "sourceDesc": "",
            "acquisitionRule": {"kind": "SOURCE_CURRENCY", "classification": "SOURCE_EXACT",
                                "routeStatus": "UNRESOLVED_PUBLIC_ACQUISITION"},
            "effectRule": None,
            "fieldProvenance": {"name": "SOURCE_EXACT", "shopCurrencyIdentity": "SOURCE_EXACT",
                                "earningRoute": "UNRESOLVED"},
            "provenance": {"classification": "SOURCE_EXACT", "sourceId": "mobile-wiki-item-catalog",
                            "checkedAt": manifest.get("retrievedAtUtc")},
        })

    if len(matched_gear) != 36 or len(matched_items) != 30 or matched_resources != {"res_3", "res_16", "res_62"}:
        raise ValueError(f"MOBILE_CAMPAIGN_DROP_BINDING_DRIFT: gear={len(matched_gear)} items={len(matched_items)} resources={matched_resources}")
    if len(runtime_equipment) != 114 or len(runtime_materials) != 34:
        raise ValueError(f"MOBILE_ACTIVE_INVENTORY_ROUTE_DRIFT: equipment={len(runtime_equipment)} materials={len(runtime_materials)}")
    wallet_drop_rows = [row for row in drop_rows if (row.get("binding") or {}).get("kind") == "wallet"]
    simulated_pool_rows = [row for row in drop_rows if (row.get("binding") or {}).get("kind") == "material-pool"]
    if (len(drop_rows) != 893 or len(unresolved) != 0 or len(simulated_material_drops) != 4 or
            len(simulated_pool_rows) != 4 or len(wallet_drop_rows) != 8 or
            matched_wallets != {"book-exp"}):
        raise ValueError(f"MOBILE_CAMPAIGN_DROP_ROW_DRIFT: rows={len(drop_rows)} unresolved={len(unresolved)} simulated={len(simulated_material_drops)}")
    # Source rates are preserved verbatim. Two refinement tables exceed 100%;
    # the static page does not establish whether they are weights or independent chances.
    refine_sums = {}
    for slot, definition in refinements.items():
        refine_sums[slot] = {pool: round(sum(float(x.get("rate") or 0) for x in rows), 8)
                             for pool, rows in definition.items() if isinstance(rows, list)}

    source_info = {
        "sourceEdition": "CURRENT_VNG_MOBILE_WIKI_VIETNAMESE",
        "retrievedAtUtc": manifest.get("retrievedAtUtc"),
        "equipmentPage": PAGE, "itemsPage": ITEM_PAGE,
        "equipmentDataUrl": CDN + "equip-detail.json", "itemDataUrl": CDN + "item-detail.json",
        "itemIndexDataUrl": CDN + "item-catalog.json",
        "rawSha256": {"equipDetail": eq_pin["sha256"], "itemDetail": item_pin["sha256"],
                      "itemCatalog": index_pin["sha256"], "campaignSourceFileDigests": len(campaign_hashes)},
    }
    module = {
        "schemaVersion": 1, "source": source_info,
        "sourceCounts": {"equipment": len(source_equipment), "items": len(source_items),
                         "qualityTiers": len(tiers), "refinementSlots": len(refinements),
                         "campaignDropRows": len(drop_rows),
                         "equipmentReverseDropRows": usage_drop_counts["total"],
                         "equipmentPurchaseCostRows": len(equipment_cost_crosswalk),
                         "equipmentSellValueRows": sum("sell" in row for row in source_equipment)},
        "equipTiers": tiers, "equipRefine": refinements,
        "equipment": source_equipment, "items": source_items,
        "sourceItemIndex": item_index,
        "campaignDropBindings": drop_rows,
        "simulatedCampaignDrops": simulated_material_drops,
        "equipmentUsageDropCrosswalk": equipment_usage_drop_crosswalk,
        "equipmentUsageDropCounts": usage_drop_counts,
        "equipmentPurchaseCosts": equipment_cost_crosswalk,
        "equipmentPurchaseCostCounts": {"total": len(equipment_cost_crosswalk),
                                        "sourceExactShopRows": len(equipment_shop_costs),
                                        "unresolvedCostRows": len(unresolved_equipment_costs),
                                        "byCostType": cost_type_counts},
        "unresolvedEquipmentPurchaseCosts": unresolved_equipment_costs,
        "equipmentSellAudit": {"sourceRows": sum("sell" in row for row in source_equipment),
                               "positiveValues": sum(int(row.get("sell") or 0) > 0 for row in source_equipment),
                               "runtimeSellValues": sum(bool(row.get("mobileSale")) for row in runtime_equipment),
                               "runtimeCurrency": "silver", "currencyClassification": "SIMULATED"},
        "runtimeEquipment": runtime_equipment, "runtimeMaterials": runtime_materials,
        "runtimeCounts": {"activeSourceEquipment": len(runtime_equipment),
                          "activeSourceMaterials": len(runtime_materials),
                          "campaignDropEquipment": len(matched_gear),
                          "sourceExactShopEquipment": len(equipment_shop_costs),
                          "dropBoundMaterials": len(matched_items),
                          "dropBoundResourceCurrencies": len(matched_resources),
                          "campaignDropWalletRows": len(wallet_drop_rows),
                          "campaignDropSimulatedMaterialPoolRows": len(simulated_material_drops),
                          "currencyWithUnresolvedEarningRoute": 1},
        "refinementRateSums": refine_sums,
        "unresolvedCampaignDrops": unresolved,
        "runtimeAdapters": {
            "equipmentSlotMap": {str(k): v for k, v in SLOTS.items()},
            "equipmentStatMap": LABELS,
            "equipmentStatScale": 0.001,
            "equipmentStatScaleReason": "Adapter for the native P2 scale: round each positive converted equipment stat to a whole point, with a minimum of one point; source raw values remain separately available.",
            "reinforcementFormula": "For each destination level e: G=1/600; floor(inc*coef*e*(0.22+e*e*G)*qualityCoef*G + 5*e + 3*inc); double Bạc when e>=200. Sum e=current+1..target. Tranh Ngọc: 0 through e=200; 40*ceil((e-200)/10) through 260; e above 260.",
            "reinforcementDiscount": "Wiki client text: account level >=200 reduces Bạc by 5%; >=300 reduces Bạc by 10%. Save v5 uses simulated mobileCommanderLevel as the account-level adapter; per-destination-level floor and that adapter are not source verified. Building/technology discounts have no published coefficients and are not applied.",
            "runtimeDropRoll": "SOURCE_EXACT per-NPC item and rate; DERIVED_FROM_SOURCE independent P2 seeded roll using rate/100. Quantity is omitted by the source and defaults to one (SIMULATED).",
            "campaignDropWallets": {"book-exp": "Exact campaign drop name 'Sách Vạn Năng' and category 'Quân Đoàn' map to the existing Save-v5 bookExp progression wallet. Source item ID and quantity are not published; the wallet mapping is DERIVED_FROM_SOURCE and quantity one is SIMULATED."},
            "campaignDropMaterialPool": "Four map 80 generic 'Nguyên liệu' rows preserve their published 12% rate but have no source item ID. Successful rolls select uniformly from the 32 named material identities in eight source-listed stone chests; pool selection and quantity one are SIMULATED.",
            "equipmentSale": "Sell amount is SOURCE_EXACT. Source field omits the currency; runtime pays Bạc as SIMULATED currency mapping.",
            "refinementActivation": "UNRESOLVED: raw exact property pools are retained. Mobile Wiki client says rates are chances per roll, but slot 6 'so' sums to 1.10 and slot 7 'cao' sums to 1.08; runtime activation/cost and combat semantics require a source-consistent rule.",
        "unresolvedCampaignDrops": "No campaign drop row is left unbound. Four map 80 generic 'Nguyên liệu' rows retain their published 12% rate and use the explicitly simulated 32-material pool described in campaignDropMaterialPool; their source item identity remains unpublished. Eight id-0 'Sách Vạn Năng' rows bind by exact source name/category to the existing Save-v5 bookExp wallet; the source omits quantity, so one per successful roll is SIMULATED.",
        },
    }
    fields = []
    for pointer, runtime, classification in [
        ("/equip-detail/items/id", "stable Mobile equipment ID", "SOURCE_EXACT"),
        ("/equip-detail/items/name,type,quality,level", "item identity/tier/display level", "SOURCE_EXACT"),
        ("/equip-detail/items/stats/base,growth,pct", "equipment stat at strengthening level; native P2 scale adapter", "DERIVED_FROM_SOURCE"),
        ("/equip-detail/items/cuongHoa", "source reinforcement coefficient input", "SOURCE_EXACT"),
        ("/equip-detail/equipTiers/*/coef", "quality reinforcement coefficient", "SOURCE_EXACT"),
        ("/client/ngoa-long-wiki-0.js::bacCuongHoa", "Bạc cost for each destination strengthening level", "SOURCE_EXACT"),
        ("/client/ngoa-long-wiki-0.js::ngocCuongHoa", "Tranh Ngọc cost for each destination level", "SOURCE_EXACT"),
        ("/client/ngoa-long-wiki-0.js::discount text", "account level discount; commander-level adapter in Save v5", "DERIVED_FROM_SOURCE"),
        ("/equip-detail/items/level", "displayed source equipment level; no hero equip requirement published", "SOURCE_EXACT"),
        ("/runtime/requiredHeroLevel", "not published in inspected Mobile data; permit from level 1", "SIMULATED"),
        ("/equip-detail/items/*/usage/drops", "reverse NPC/map drop reference; compared with NPC-owned source drop", "SOURCE_EXACT"),
        ("/equip-detail/items/cost,costType,costName", "source shop cost using verified resource IDs or unresolved ledger", "SOURCE_EXACT"),
        ("/equip-detail/items/sell", "source sell amount; currency is not exposed and is mapped to Bạc", "DERIVED_FROM_SOURCE"),
        ("/equip-detail/equipRefine", "all exact slot/pool property values and rates", "SOURCE_EXACT"),
        ("/campaign/{map}/vn/npcs/*/drops", "NPC drop ID/name/category/rate", "SOURCE_EXACT"),
        ("/campaign/{map}/vn/npcs/*/drops/quantity", "quantity per drop", "SIMULATED_DEFAULT_ONE"),
        ("/campaign/{map=80,npc=1678..1681}/drops/itemId", "uniform one-item selection from 32 source-listed stone-crate materials; source identity unpublished", "SIMULATED"),
    ]:
        if pointer == "/equip-detail/equipRefine":
            runtime_status = "RAW_SOURCE_RETAINED_RUNTIME_UNRESOLVED"
        elif pointer == "/equip-detail/items/*/usage/drops":
            runtime_status = "REVERSE_SOURCE_CROSSWALK_ONLY_NPC_OWNED_DROP_IS_RUNTIME_AUTHORITY"
        elif pointer == "/equip-detail/items/cost,costType,costName":
            runtime_status = "96_EXACT_RESOURCE_BINDINGS_APPLIED;_22_COST_TYPE_ZERO_ROWS_UNRESOLVED"
        elif pointer == "/equip-detail/items/sell":
            runtime_status = "EXACT_AMOUNT_APPLIED;_CURRENCY_BAC_IS_SIMULATED_MAPPING"
        else:
            runtime_status = "APPLIED"
        fields.append({"sourcePointer": pointer, "sourcePage": PAGE, "sourceClassification": classification,
                       "runtimeField": runtime, "runtimeClassification": classification,
                       "runtimeStatus": runtime_status})
    crosswalk = {
        "schemaVersion": 1, "source": source_info,
        "coverage": module["sourceCounts"],
        "runtimeBinding": {"campaignDropsBoundToEquipment": len(matched_gear),
                           "campaignDropsBoundToItemMaterials": len(matched_items),
                           "campaignDropsBoundToResourceMaterials": len(matched_resources),
                           "campaignDropsBoundToProgressionWallet": len(wallet_drop_rows),
                           "campaignDropRowsSimulatedMaterialPool": len(simulated_material_drops),
                           "campaignDropRowsUnresolved": len(unresolved),
                           "equipmentReverseDropRows": usage_drop_counts,
                           "equipmentShopCostRows": {"total": len(equipment_cost_crosswalk),
                                                     "sourceExact": len(equipment_shop_costs),
                                                     "unresolved": len(unresolved_equipment_costs),
                                                     "runtimeSourceEquipment": len(runtime_equipment),
                                                     "runtimeSourceMaterials": len(runtime_materials)},
                           "equipmentSellAudit": module["equipmentSellAudit"]},
        "refinementRateSums": refine_sums, "fields": fields,
        "runtimeAdapters": module["runtimeAdapters"],
        "unresolvedCampaignDrops": unresolved,
        "simulatedCampaignDrops": simulated_material_drops,
        "unresolvedEquipmentPurchaseCosts": unresolved_equipment_costs,
    }
    return module, crosswalk


def write(check: bool = False) -> None:
    module, crosswalk = normalize()
    for path, data in ((OUT, module), (CROSSWALK, crosswalk)):
        expected = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not path.is_file() or path.read_text(encoding="utf-8") != expected:
                raise ValueError("STALE_GENERATED_MOBILE_INVENTORY:" + path.name)
        else:
            path.write_text(expected, encoding="utf-8")
    counts = module["equipmentUsageDropCounts"]
    costs = module["equipmentPurchaseCostCounts"]
    print("Mobile inventory source PASS: 399 equipment, 746 items, 680 reverse drop refs " +
          f"({counts['matchedNpcDropAndRate']} exact, {counts['rateDrift']} rate conflicts, " +
          f"{counts['npcNotCaptured'] + counts['npcFoundDropNotMatched']} unresolved), " +
          f"{costs['sourceExactShopRows']} source-exact shop costs, {costs['unresolvedCostRows']} unresolved costs, " +
          f"{module['runtimeCounts']['activeSourceEquipment']} active source gear, " +
          f"{module['runtimeCounts']['activeSourceMaterials']} source materials, " +
          f"{module['equipmentSellAudit']['runtimeSellValues']} source sell values, "
          f"{module['runtimeCounts']['campaignDropWalletRows']} progression-wallet drops, "
          f"{module['runtimeCounts']['campaignDropSimulatedMaterialPoolRows']} simulated material-pool drops, "
          f"{len(module['unresolvedCampaignDrops'])} unbound drops.")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    try:
        write(args.check)
    except Exception as exc:
        print(str(exc))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
