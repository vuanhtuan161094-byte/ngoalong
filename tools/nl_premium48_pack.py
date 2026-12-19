"""Build a hash-pinned PREMIUM48 presentation pack; no gameplay mutation."""
import base64
import hashlib
import json
from pathlib import Path

def build_pack(root: Path):
    folder = root / "assets/ngoalong/premium48"
    m = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    raw = (folder / "premium48.webp").read_bytes()
    assert raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"
    assert len(raw) == m["atlasBytes"] and hashlib.sha256(raw).hexdigest() == m["atlasSha256"]
    assert m["schema"] == 1 and m["modelCount"] == 48 and m["frameCount"] == 96
    assert m["cell"] == [240, 120] and m["anchor"] == [120, 109.5] and (m["cols"], m["rows"]) == (16, 6)
    models = m["models"]
    assert len(models) == 48
    assert sorted(f["index"] for v in models.values() for f in v["frames"]) == list(range(96))
    assert all(len(v["frames"]) == 2 and k == v["id"] for k, v in models.items())
    assert len({f["sourceSha256"] for v in models.values() for f in v["frames"]}) == 96
    prefixes = {"infantry":"INF","spear":"SPR","cavalry":"CAV","archer":"ARC","strategist":"STR","support":"SUP","drum":"DRM"}
    assert all(models[p+f"{t:02d}"]["visualTier"]==t and models[p+f"{t:02d}"]["family"]==f
               for f,p in prefixes.items() for t in range(1,5))
    troops = root / "data/ngoalong/modules/troops"
    load = lambda name: json.loads((troops/name).read_text(encoding="utf-8"))
    elite_data = load("mobile_elite_v1.json")
    elite = {str(v["sourceAppearanceId"]):k for k,v in models.items() if "sourceAppearanceId" in v}
    registry = {str(a["id"]):a for f in elite_data["forces"] for a in f["appearances"]}
    assert len(elite) == len(registry) == 20 and set(elite) == set(registry)
    assert all(models[elite[id]]["family"] == elite_data["runtimeAdapter"]["roleByAppearanceId"][id] and
               models[elite[id]]["name"] == registry[id]["name"] for id in elite)
    source = load("mobile_units_v1.json")
    bases = set(source["baseRuntimeRoleMap"].values())
    roles = {1:"infantry",2:"spear",3:"cavalry",4:"archer",5:"strategist"}
    # Exact IDs identify explicit support/drum lineages; this is art only.
    support = {"57","97","170","227","296","306","325","361","397","408","413","415","431"}
    drum = {"58","98","171","228","294","307","311","352","368","404","416","439"}
    mobile = {}
    for sid,row in source["units"].items():
        if row["type"] not in roles or (row["tier"] == 0 and sid not in bases):
            mobile[sid] = {"excluded":True,"reason":"naval-or-unclassified-tier-zero-special"}
            continue
        family = "support" if sid in support else "drum" if sid in drum else roles[row["type"]]
        # Mobile source description: raw 0 = base, raw 1 = named level 2,
        # raw 2 = named level 3, raw 3 = named level 4. Above uses IV.
        mobile[sid] = {"family":family,"visualTier":min(4,max(1,row["tier"]+1))}
    web = {}
    for row in load("classic_web55_v1.json")["troops"]+load("classic_web_tier4_v1.json")["troops"]:
        family = {"drum":"drum","dancer":"support"}.get(row.get("ability"),row["family"])
        web[row["id"]] = {"family":family,"visualTier":min(4,max(1,row["tier"]))}
    assert len(web) == 95 and len(mobile) == len(source["units"]) == 408
    # Remove per-frame provenance only from the embedded runtime; full manifest stays in repo.
    display = {k:{**{a:b for a,b in v.items() if a!="frames"},
                    "frames":[{"index":f["index"]} for f in v["frames"]]} for k,v in models.items()}
    return {"schema":1,"cell":m["cell"],"anchor":m["anchor"],"cols":m["cols"],"rows":m["rows"],
            "models":display,"elite":elite,"mobile":mobile,"web":web,
            "webp":base64.b64encode(raw).decode("ascii")}
