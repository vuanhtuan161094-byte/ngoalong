"""Derive exact name/icon bindings from the captured VNG Mobile Wiki.
Download during authorized asset build only. Report all missing assets; runtime offline."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import base64, hashlib, io, json, os, re, time, urllib.error, urllib.request
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/"data/ngoalong/research/mobile_wiki_2026-11-26/full_public_raw/data"
CDN="https://cdn-mainsite-aka.vnggames.com/products/mwly/landing/2026-ngoa-long-wiki-clone/icons/"
# Exact complete source set from WLY2 #181 (dd77a645), 1564 original icons.
# SHA-256 of the sorted compact JSON {filename: raw SHA-256}.
CANONICAL_ICON_COUNT=1564
CANONICAL_ICON_DIGEST="5ea390793eb99b09394e4a6dd66b16979984d3fd745ee103aa02adaedb863b88"
def pack_mobile_icons(cache):
    cache.mkdir(parents=True,exist_ok=True)
    def load(name):return json.loads((RAW/name).read_text(encoding="utf-8"))
    records={}
    troop_ids={}
    skill_ids={}
    def add(kind,row):
        name=row.get("name");icon=row.get("icon")
        if not isinstance(name,str) or not isinstance(icon,str) or not re.fullmatch(r"[A-Za-z0-9_.-]+",icon) or not icon.lower().endswith((".png",".jpg",".jpeg",".webp")):return
        records.setdefault(kind,{})[name]=icon
    for row in load("seal-detail.json").values():
        if isinstance(row,dict):add("seal",row)
    def valid_icon(icon):
        return isinstance(icon,str) and bool(re.fullmatch(r"[A-Za-z0-9_.-]+",icon)) and icon.lower().endswith((".png",".jpg",".jpeg",".webp"))
    for ident,row in load("unit-detail.json")["units"].items():
        if isinstance(row,dict):
            add("troop",row)
            if valid_icon(row.get("icon")):troop_ids[str(ident)]=row["icon"]
    for force in load("elite-detail.json")["forces"]:
        add("elite",force)
        for appearance in force.get("appearances",[]):
            add("elite",appearance)
            for pos,skill in enumerate(appearance.get("skills",[])):
                add("skill",skill)
                if valid_icon(skill.get("icon")):skill_ids[f'{appearance["id"]}:{pos}']=skill["icon"]
    gear_meta={}
    for filename,kind in (("equip-detail.json","equipment"),("tuongkhi-detail.json","heroGear")):
        for row in load(filename)["items"]:
            if not isinstance(row,dict):continue
            key=str(row.get("id",""))
            if not key:continue
            add(kind,dict(row,name=key))
            if key in records.get(kind,{}):
                gear_meta.setdefault(kind,{})[key]={k:row.get(k) for k in ("name","typeName","quality","qualityName","icon")}
    # Warehouse art: retain source ID, category, quality, level and exact image basename.
    # Deduplication below downloads each original icon only once.
    item_meta={}
    for row in load("item-detail.json")["items"]:
        key=str(row.get("id",""))
        if not key:continue
        add("item",dict(row,name=key))
        if key in records.get("item",{}):
            item_meta[key]={k:row.get(k) for k in ("name","typeName","quality","level","icon")}
    # Captured original Wiki client calls anh(w.image), i.e. icons/<image>.
    # The 90 duel gear records are not personal weapons.
    personal_meta={}
    for ident,mini in load("hero-mini.json").items():
        path=RAW/"hero"/(ident+".json")
        if not path.is_file():continue
        hero=json.loads(path.read_text(encoding="utf-8"))
        if str(hero.get("id"))!=ident or hero.get("name")!=mini.get("n"):continue
        weapon=hero.get("weapon") or {}
        if not weapon.get("name") or not weapon.get("stats"):continue
        add("personalWeapon",{"name":ident,"icon":weapon.get("image")})
        if ident in records.get("personalWeapon",{}):
            personal_meta[ident]={"name":weapon["name"],"icon":weapon["image"],"heroName":hero["name"]}
    # Preserve the previous exact canonical 1564-image set and its digest.
    # Identity keys use source filename references, not a last-write-wins name.
    legacy_names={icon for rows in records.values() for icon in rows.values()}
    source_ids=set(troop_ids.values())|set(skill_ids.values())
    extra_names=source_ids-legacy_names
    # The legacy pack used Python's raw JSON insertion order, not JS's numeric-key order.
    # Exact #685/#186/#143 logs confirm the three inverse collision members below.
    expected_extra={
        "73a1110a-d6c8-41fa-b5d5-8422ed2a0737.e11be.png",
        "0cbe9804-fc3d-45d3-8d3a-74fc6128d0cf.d3d72.png",
        "1fb610e8-088b-4349-b6eb-eee387a939b7.15fb0.png",
        "24976385-4697-4fd8-82b6-e4d5e11925a8.37105.png",
        "30e09efc-a4e0-465c-bb06-31273f704132.2b29c.png",
        "c89de49c-8ea6-4645-b305-f43369cc5c66.a0ef8.png",
        "8e4570fa-16d8-494e-8e87-e7a736d03ab8.72971.png",
        "a0084ddc-9669-418f-a976-1c29b7b1056d.99889.png",
        "ab5d5392-b58f-46b9-a5c4-c3a8e153f6b6.9ba6d.png",
        "b0edafcc-7639-49d6-a308-3dca9ce3f598.feb8c.png",
        "34239df5-00ef-48ad-8c25-16d213105586.cca3f.png",
        "c1ed522f-a6a5-458e-9d05-a08222aa64d6.5da34.png",
        "c51a5563-9074-4179-a1d0-dfb76145dd4e.6f694.png",
        "c6600df9-e326-4dc7-8153-5ece4d4c062b.a5c93.png",
        "c6e4a592-5561-43d4-bcc4-d18929789aa7.f40ce.png",
        "c8c6b2f4-4ccc-41e5-87fa-6c2859bfa6c7.a1525.png",
        "f9e3c7c0-3377-4487-8d96-918c4365a6bb.e0232.png",
    }
    if os.environ.get("NL_CANONICAL_RELEASE")=="1":
        if len(troop_ids)!=407 or len(skill_ids)!=60 or extra_names!=expected_extra:
            raise RuntimeError("Source ID icon inventory drift: "+json.dumps({"troops":len(troop_ids),"skills":len(skill_ids),"extra":sorted(extra_names)},ensure_ascii=False))
    names=sorted(legacy_names|source_ids)
    def pull(icon):
        path=cache/icon
        try:
            if path.exists():raw=path.read_bytes()
            else:
                req=urllib.request.Request(CDN+icon,headers={"User-Agent":"Mozilla/5.0"})
                for attempt in range(4):
                    try:
                        with urllib.request.urlopen(req,timeout=20) as r:raw=r.read(2_000_001)
                        break
                    except (OSError, urllib.error.URLError):
                        if attempt==3:raise
                        time.sleep(2**attempt)
                if len(raw)>2_000_000:raise ValueError("Icon too large")
            with Image.open(io.BytesIO(raw)) as src:
                if src.width*src.height>4_000_000:raise ValueError("Image dimensions too large")
                im=src.convert("RGBA");im.thumbnail((192,192),Image.Resampling.LANCZOS)
                buf=io.BytesIO();im.save(buf,format="WEBP",quality=88,method=4)
            if not path.exists():path.write_bytes(raw)
            return icon,{"uri":"data:image/webp;base64,"+base64.b64encode(buf.getvalue()).decode("ascii"),"sha256":hashlib.sha256(raw).hexdigest()},None
        except Exception as e:return icon,None,str(e)[:160]
    got={};failures={}
    with ThreadPoolExecutor(max_workers=16) as pool:
        for icon,data,error in pool.map(pull,names):
            if data:got[icon]=data
            else:failures[icon]=error
    result={kind:{name:got[icon]["uri"] for name,icon in rows.items() if icon in got} for kind,rows in records.items()}
    # Reuse existing packed payloads; only supplemental source files add bytes.
    # A source filename is allowed to be intentionally shared by multiple IDs.
    file_refs={}
    for kind,rows in records.items():
        for key,filename in rows.items():
            if filename in source_ids and filename in got:
                file_refs.setdefault(filename,[kind,key])
    extra_payload={k:got[k]["uri"] for k in sorted(extra_names) if k in got}
    missing_id_icons=sorted(source_ids-set(file_refs)-set(extra_payload))
    if os.environ.get("NL_CANONICAL_RELEASE")=="1" and missing_id_icons:
        raise RuntimeError("Missing exact-ID icons: "+str(missing_id_icons))
    report={"source":CDN,"requested":len(legacy_names),"downloaded":len(legacy_names&set(got)),"bindings":{k:len(v) for k,v in result.items()},"missing":failures,"hashes":{k:v["sha256"] for k,v in got.items() if k in legacy_names},
            "sourceIdBindings":{"troop":len(troop_ids),"eliteSkill":len(skill_ids)},"supplementalRequested":len(extra_names),"supplementalDownloaded":len(extra_payload),"supplementalHashes":{k:got[k]["sha256"] for k in sorted(extra_names) if k in got}}
    report["supplementalHashSetSha256"]=hashlib.sha256(json.dumps(report["supplementalHashes"],sort_keys=True,separators=(",",":")).encode("utf-8")).hexdigest()
    report["hashSetSha256"]=hashlib.sha256(json.dumps(report["hashes"],sort_keys=True,separators=(",",":")).encode("utf-8")).hexdigest()
    (cache/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    if os.environ.get("NL_CANONICAL_RELEASE")=="1" and (
        failures or len(legacy_names)!=CANONICAL_ICON_COUNT or len(legacy_names&set(got))!=CANONICAL_ICON_COUNT
        or report["hashSetSha256"]!=CANONICAL_ICON_DIGEST
    ):
        raise RuntimeError("Canonical icon inventory changed or incomplete: "+json.dumps({
            "requested":len(names),"downloaded":len(got),"missing":failures,"hashSetSha256":report["hashSetSha256"]
        },ensure_ascii=False))
    print("NL premium source icons:",json.dumps({k:v for k,v in report.items() if k not in ("hashes","missing")},ensure_ascii=False))
    result["troopIconRefs"]=troop_ids
    result["eliteSkillIconRefs"]=skill_ids
    result["sourceIconFileRefs"]=file_refs
    result["sourceIconExtra"]=extra_payload
    result["gearMeta"]=gear_meta
    result["personalWeaponMeta"]=personal_meta
    result["itemMeta"]=item_meta
    return result
