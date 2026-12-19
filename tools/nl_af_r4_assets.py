"""AF-R4 reviewed original archive crops, presentation only.
Do not change P2, targeting, item identity, Save, or source gameplay data.
"""
from __future__ import annotations

from base64 import b64encode
from contextlib import ExitStack
from hashlib import sha256
import json
from pathlib import Path
from re import fullmatch
from zipfile import ZipFile

WAR_KEYS = frozenset("single row column all back double heal morale moraleUp moraleDown moraleGuard moraleLock damage attackUp attackDown shield break control silence fire poison cleanse leech crit counter magic troop info unknown effect".split())
FAMILY_KEYS = frozenset("axe banner chest cloak coin grain horse jade key mace medal ore pouch scroll seal token".split())
ARCHIVES = {
    "S01": "candidates-01.zip", "S02": "candidates-01.zip", "S03": "candidates-01.zip",
    "S04": "candidates-02.zip", "S05": "candidates-02.zip", "S06": "candidates-02.zip",
    "I01": "candidates-03.zip", "T01": "candidates-03.zip", "T02": "candidates-03.zip",
    "S07": "candidates-04.zip", "U01": "candidates-04.zip",
    "S08": "candidates-05.zip", "S09": "candidates-05.zip", "T03": "candidates-05.zip",
    "T04": "candidates-06.zip", "I02": "candidates-06.zip", "U02": "candidates-06.zip",
    "S10": "candidates-07.zip",
}


def load_r4_assets(root: Path, r3_pack: dict, source_names: set[str]) -> dict:
    archive = root / "source_archive/ngoalong/asset_factory_r3"
    plan = json.loads((root / "assets/ngoalong/asset_factory/r4/reviewed-bindings.json").read_text(encoding="utf-8"))
    if plan.get("schemaVersion") != 1 or plan.get("sourcePlayerSha256") != r3_pack.get("sourcePlayerSha256"):
        raise ValueError("AF-R4 source identity mismatch")
    hashes = plan["archiveHashes"]
    allowed = {"registry-and-processor.zip", *ARCHIVES.values()}
    if set(hashes) - allowed or "registry-and-processor.zip" not in hashes:
        raise ValueError("AF-R4 unexpected source archive")
    for filename, digest in hashes.items():
        if not fullmatch(r"[0-9a-f]{64}", digest) or sha256((archive / filename).read_bytes()).hexdigest() != digest:
            raise ValueError("AF-R4 archive hash drift: " + filename)
    with ZipFile(archive / "registry-and-processor.zip") as reg:
        manifest = json.loads(reg.read("candidate-manifest.json"))
        registry = json.loads(reg.read("source-registry.json"))
    if registry.get("sourcePlayerSha256") != plan["sourcePlayerSha256"]:
        raise ValueError("AF-R4 archived source player identity mismatch")
    candidates = {a["id"]: a for a in manifest["assets"]}
    if len(candidates) != len(manifest["assets"]) or len(candidates) != 664:
        raise ValueError("AF-R4 candidate manifest identity drift")
    source_by_name = {}
    for record in registry["heroSkillRecords"]:
        source_by_name.setdefault(record["skillName"], []).append(record)
    original = r3_pack["art"]
    if {x["skillName"]: x["assetId"] for x in registry["mapping"]} != {name: row["id"] for name, row in original.items()}:
        raise ValueError("AF-R4 must preserve original R3 mapping")
    used = {row["id"] for row in original.values()}
    for row in original.values():
        if candidates.get(row["id"], {}).get("sha256") != row["sha256"]:
            raise ValueError("AF-R4 original R3 hash drift")
    reviewed = set(plan["reviewedCropIds"])
    if len(reviewed) != len(plan["reviewedCropIds"]) or not reviewed.issubset(candidates) or reviewed & used:
        raise ValueError("AF-R4 invalid visual review scope")
    skills, war_assets, war_keys, families = {}, {}, {}, {}
    seen_keys = set()
    extra_bytes = 0
    with ExitStack() as stack:
        zips = {}
        for row in plan["bindings"]:
            kind, key, aid = row["kind"], row["key"], row["assetId"]
            if (kind, key) in seen_keys or aid in used or aid not in reviewed or not row.get("motif"):
                raise ValueError("AF-R4 duplicate or unreviewed binding: " + key)
            candidate = candidates[aid]
            name = row["archive"]
            if (candidate["reviewStatus"] != "HOLD_UNMAPPED" or
                candidate["file"] != "icons/" + aid + ".webp" or candidate["size"] != [128, 128] or
                name != ARCHIVES.get(candidate["atlas"]) or name not in hashes or
                row["sha256"] != candidate["sha256"] or row["bytes"] != candidate["bytes"]):
                raise ValueError("AF-R4 candidate provenance mismatch: " + aid)
            if kind == "heroSkill":
                records = source_by_name.get(key, [])
                if (candidate["category"] not in {"hero-skill", "troop-skill"} or key in original or key not in source_names or
                    not records or any(x["status"] != "MISSING_NAMED_ILLUSTRATION" for x in records) or
                    sorted(x["key"] for x in records) != row.get("sourceKeys")):
                    raise ValueError("AF-R4 exact skill source identity mismatch: " + key)
            elif kind == "warIcon":
                if key not in WAR_KEYS or candidate["category"] not in {"ui", "troop-skill"}:
                    raise ValueError("AF-R4 invalid tactical icon key: " + key)
            elif kind == "itemFamily":
                if key not in FAMILY_KEYS or candidate["category"] not in {"item", "ui"}:
                    raise ValueError("AF-R4 invalid fallback family: " + key)
            else:
                raise ValueError("AF-R4 invalid binding kind")
            if name not in zips:
                zips[name] = stack.enter_context(ZipFile(archive / name))
            data = zips[name].read(candidate["file"])
            if (len(data) != row["bytes"] or data[:4] != b"RIFF" or data[8:12] != b"WEBP" or
                sha256(data).hexdigest() != row["sha256"]):
                raise ValueError("AF-R4 WebP bytes/hash mismatch: " + aid)
            uri = "data:image/webp;base64," + b64encode(data).decode("ascii")
            if kind == "heroSkill":
                skills[key] = {"id": aid, "sha256": row["sha256"], "uri": uri}
            elif kind == "warIcon":
                asset = "af_r4_" + aid
                war_assets[asset] = uri
                war_keys[key] = asset
                extra_bytes += len(data)
            else:
                families[key] = uri
                extra_bytes += len(data)
            used.add(aid)
            seen_keys.add((kind, key))
    coverage = plan["coverage"]
    if (len(skills) != coverage["newSkillNames"] or len(war_keys) != coverage["warIconOverrides"] or
        len(families) != coverage["itemFamilyOverrides"] or len(plan["bindings"]) != coverage["newBindings"] or
        len(candidates) - len(used) != coverage["remainingArchiveCrops"]):
        raise ValueError("AF-R4 review ledger coverage mismatch")
    print("AF_R4_ASSET_RECEIPT " + json.dumps({
        "skills": len(skills), "skillTotal": len(original) + len(skills),
        "warIcons": len(war_keys), "itemFamilies": len(families),
        "reviewedUnused": len(reviewed), "held": len(candidates) - len(used),
        "addedWebpBytes": sum(x["bytes"] for x in plan["bindings"])
    }, ensure_ascii=False))
    return {"skills": skills, "warAssets": war_assets, "warKeys": war_keys,
            "families": families, "extraBytes": extra_bytes}
