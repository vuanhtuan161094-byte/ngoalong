"""Original R11/R15/R16 art, exact Mobile source IDs; no gameplay mutations."""
import base64
import hashlib
import json
from pathlib import Path

# Explicit Vietnamese name aliases from the original R11 handoff to the
# Mobile Wiki IDs. Do not infer a different grade/elite from a shared role.
R11={
 "1":("bo","Bộ"),"2":("dao_binh","Đao Binh"),"3":("tu_than_bo","Tử Thần Bộ"),
 "4":("ung_kiem","Ưng Kiếm"),"5":("kim_bo","Kim Bộ"),"14":("trung_bo","Trùng Bộ"),
 "15":("thuan_binh","Thuẫn Binh"),"24":("dang_giap","Đằng Giáp"),
 "25":("thach_giap","Thạch Giáp"),"26":("thuy_bo","Thủy Bộ"),
 "34":("ho_viet_trao","Hổ Việt Trảo"),"64":("ho_luc_si","Hổ Lực Sĩ"),
 "65":("ban_ho_ve","Bàn Hộ Vệ"),"67":("lang_tu_si","Lang Tử Sĩ")
}
POSES={"idle_00","idle_01","attack_anticipation","attack_contact","attack_recovery","hit","skill","death"}
def build_pack(root:Path):
    base=root/"assets/ngoalong"
    load=lambda p:json.loads(p.read_text(encoding="utf-8"))
    source=load(root/"data/ngoalong/modules/troops/mobile_units_v1.json")
    def frame(folder,path,digest):
        raw=(folder/path).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==digest,path
        assert raw[:8]==b"\x89PNG\r\n\x1a\n" and int.from_bytes(raw[16:20],"big")==128 and int.from_bytes(raw[20:24],"big")==128,path
        return base64.b64encode(raw).decode("ascii")
    out={}
    r11=base/"infantry_r11"
    units={u["id"]:u for u in load(r11/"manifest.json")["units"]}
    assert len(units)==14
    for sid,(ident,name) in R11.items():
        row=source["units"][sid];u=units[ident]
        assert row["name"]==name and row["type"]==1 and u["state"]=="VISUAL_CANDIDATE",sid
        out[sid]={"id":ident,"sourceId":sid,"family":"infantry","pack":"R11",
                  "frames":{"idle_00":frame(r11,u["idle"]["path"],u["idle"]["sha256"]),
                            "attack_contact":frame(r11,u["attack"]["path"],u["attack"]["sha256"])}}
    r15=base/"troops_r15_spear";m=load(r15/"manifest.json")
    assert source["baseRuntimeRoleMap"]["spear"]=="10" and source["units"]["10"]["type"]==2
    frames={f["id"]:frame(r15,f["path"],f["sha256"]) for f in m["frames"]}
    assert set(frames)==POSES
    out["10"]={"id":"thuong","sourceId":"10","family":"spear","pack":"R15","frames":frames}
    r16=base/"troops_r16_core";m=load(r16/"manifest.json")
    hashes={f["path"]:f["sha256"] for f in m["files"]}
    for sid,family,ident,typ in [("11","cavalry","ky_binh",3),("12","archer","cung_binh",4),("13","strategist","quan_van",5)]:
        assert source["baseRuntimeRoleMap"][family]==sid and source["units"][sid]["type"]==typ
        u=next(x for x in m["units"] if x["id"]==ident)
        frames={f["action"]:frame(r16,f["file"],hashes[f["file"]]) for f in u["frames"]}
        assert set(frames)==POSES
        out[sid]={"id":ident,"sourceId":sid,"family":family,"pack":"R16","frames":frames}
    # R16 is complete; Quan Van uses its exact independent original frame.
    # All unmapped IDs keep the existing art.
    assert len(out)==18 and sum(len(v["frames"]) for v in out.values())==60
    # DTA02 candidate: original isolated idle only; the renderer falls back to idle
    # during genuine attack events. Keep all historical packs and HOLDs untouched.
    dta=base/"troops_dta02"; m=load(dta/"manifest.json")
    assert m["status"]=="PARTIAL_VISUAL_CANDIDATE_NOT_IN_GAME" and m["cell"]==[128,128]
    assert hashlib.sha256((dta/"dta02_idle.webp").read_bytes()).hexdigest()==m["atlas_sha256"]
    wanted={"16":("Trùng Thương","spear",2),"17":("Trùng Kích","spear",2),"20":("Nỏ Binh","archer",4)}
    assert set(x["id"] for x in m["models"])==set(wanted) and len(m["models"])==3
    assert set(m["hold_ids"])=={"60","61","62","63","66"}
    for u in m["models"]:
        sid=u["id"]; name,family,typ=wanted[sid]; row=source["units"][sid]
        assert sid not in out and row["name"]==name and row["type"]==typ and row["tier"]==u["tier"]==1
        assert u["role"]==family and u["status"]=="VISUAL_CANDIDATE" and u["pose"]=="idle"
        out[sid]={"id":"dta02_"+sid,"sourceId":sid,"family":family,"pack":"DTA02",
                  "frames":{"idle_00":frame(dta,"sprites/"+sid+"_idle.png",u["sprite_sha256"])}}
    assert len(out)==21 and sum(len(v["frames"]) for v in out.values())==63
    # Factory R6 only adds complete, verified art candidates. Existing originals,
    # DTA02 idle fallbacks and elite/source namespaces remain unchanged.
    factory=base/"troops_factory_r6"
    receipt=load(factory/"manifest.json")
    assert receipt["base"]=="f11377faafe9d95ff0eaed11c6d160e9246c4aab"
    eligible={u["id"]:u for u in receipt["eligible"]}
    held=set(map(str,receipt["hold_ids"]))|set(map(str,receipt["idle_only_ids"]))
    excluded={str(u["id"]) for u in receipt["excluded_pairs"]}
    assert len(eligible)==receipt["eligible_pairs"]==163 and not set(eligible)&(held|excluded|set(out))
    roles={"infantry":1,"spear":2,"cavalry":3,"archer":4,"strategist":5}
    seen=set()
    for pack_file in receipt["runtime_files"]:
        path=factory/pack_file["name"]
        raw=path.read_bytes()
        assert len(raw)==pack_file["bytes"] and hashlib.sha256(raw).hexdigest()==pack_file["sha256"],path
        payload=json.loads(raw)
        assert payload["schema"]==1 and payload["cell"]==[128,128] and payload["pivot"]==[64,121] and payload["format"]=="webp"
        for u in payload["units"]:
            sid=u["id"]; row=source["units"][sid]; expected=eligible[sid]
            assert sid not in out and sid not in held and sid not in excluded and u["status"]=="RUNTIME_VISUAL_CANDIDATE",sid
            assert row["name"]==u["name"]==expected["name"] and row["tier"]==u["tier"]==expected["tier"] and row["type"]==roles[u["role"]] and u["role"]==expected["role"],sid
            assert set(u["frames"])==set(u["sha256"])=={"idle_00","attack_contact"},sid
            for pose,encoded in u["frames"].items():
                data=base64.b64decode(encoded,validate=True)
                digest=hashlib.sha256(data).hexdigest()
                assert digest==u["sha256"][pose] and digest not in seen,(sid,pose)
                assert data[:4]==b"RIFF" and data[8:16]==b"WEBPVP8X" and data[20]&16,(sid,pose)
                assert int.from_bytes(data[24:27],"little")==127 and int.from_bytes(data[27:30],"little")==127,(sid,pose)
                seen.add(digest)
            out[sid]={"id":"factory_r6_"+sid,"sourceId":sid,"family":u["role"],"pack":"FACTORY_R6","format":"webp","frames":u["frames"]}
    assert len(out)==184 and len(seen)==326 and sum(len(v["frames"]) for v in out.values())==389
    assert set(eligible)=={sid for sid,u in out.items() if u["pack"]=="FACTORY_R6"}
    # HD derivative is an overlay on the exact R6 IDs, not a new identity or
    # approval of quarantined art. Keep the baseline receipt and old frames.
    hd=load(factory/"hd-manifest.json")
    assert hd["base"]=="593310b470962be9b6d11aff11deaa1b356d9b84" and hd["pairs"]==76
    hd_expected={sid for sid,u in eligible.items() if u["tier"] in (5,6,7)}-{"447","448"}
    hd_seen=set(); hd_hashes=set()
    for entry in hd["files"]:
        raw=(factory/entry["name"]).read_bytes()
        assert len(raw)==entry["bytes"] and hashlib.sha256(raw).hexdigest()==entry["sha256"]
        payload=json.loads(raw)
        assert payload["schema"]==2 and payload["cell"]==[192,192] and payload["pivot"]==[96,181.5] and payload["format"]=="webp"
        for u in payload["units"]:
            sid=u["id"]; prev=out[sid]; ref=eligible[sid]
            assert sid in hd_expected and sid not in hd_seen and prev["pack"]=="FACTORY_R6"
            assert u["name"]==ref["name"] and u["tier"]==ref["tier"] and u["role"]==ref["role"]
            assert set(u["frames"])==set(u["sha256"])==set(u["master_receipt"])==set(prev["frames"])
            for pose,enc in u["frames"].items():
                old=base64.b64decode(prev["frames"][pose],validate=True)
                src=u["master_receipt"][pose]
                assert hashlib.sha256(old).hexdigest()==src["r6_sha256"] and len(src["master_sha256"])==64
                data=base64.b64decode(enc,validate=True); digest=hashlib.sha256(data).hexdigest()
                assert digest==u["sha256"][pose] and digest not in hd_hashes
                assert data[:4]==b"RIFF" and data[8:16]==b"WEBPVP8X" and data[20]&16
                assert int.from_bytes(data[24:27],"little")==191 and int.from_bytes(data[27:30],"little")==191
                hd_hashes.add(digest)
            # R8 scale candidate: measure the verified normalized silhouette,
            # not the larger HD cell. Preserve one factor for both poses and
            # the exact foot pivot. Use conservative battle spacing limits.
            display={}
            if u["tier"]==6:
                boxes=[v["r6_bbox"] for v in u["master_receipt"].values()]
                assert all(0<=x0<x1<=128 and 0<=y0<y1<=128 for x0,y0,x1,y1 in boxes),sid
                idle=u["master_receipt"]["idle_00"]["r6_bbox"]
                height=idle[3]-idle[1]
                width=max(b[2]-b[0] for b in boxes)
                max_height=max(b[3]-b[1] for b in boxes)
                # Reference Tier5 role medians, measured from the same R7 receipts.
                target={"infantry":93,"spear":97,"archer":111,"strategist":104,"cavalry":81}[u["role"]]
                preview=max(1,min(1.35,target/height,118/width,114/max_height))
                battle=max(1,min(1.20,preview,104/width,96/max_height))
                display={"displayScale":{"preview":round(preview,4),"battle":round(battle,4)},
                         "scaleReceipt":{"idleHeight":height,"pairWidth":width,"pairHeight":max_height,"roleTarget":target}}
            out[sid]={**prev,"cell":[192,192],"pivot":[96,181.5],"frames":u["frames"],**display}
            hd_seen.add(sid)
    assert hd_seen==hd_expected and len(hd_seen)==76 and len(hd_hashes)==152
    from nl_new_master_b05_b08 import load as load_native_b05_b08
    from nl_new_master_b02_b04 import load as load_native_b02_b04
    previous = load_native_b05_b08(root, _new_master_candidates(root, _direct_combat_masters(root, out), source), source)
    from nl_new_master_b01_b02 import load as load_native_b01_b02
    previous = load_native_b02_b04(root, previous, source)
    return _native_verified_core_sheets(root, _targeted_recovery(root, load_native_b01_b02(root, previous, source), source))


# HD combat adapter: exact source sheet crops, no resize of stored pixels.
# Keep legacy frames, model IDs, and registration for all existing consumers.
def _native_verified_core_sheets(root, models):
    from io import BytesIO
    from PIL import Image
    ledger=json.loads((root/"docs/art/troop_sprite_recovery_20261214.json").read_text(encoding="utf-8"))
    rows={u["id"]:u for u in ledger["ordinary"]}
    actions=("idle_00","idle_01","attack_anticipation","attack_contact","attack_recovery","hit","skill","death")
    for sid in ("10","11","12","13"):
        m=models[sid]; row=rows[sid]; asset=row["assetLayers"]["master"]["asset"]
        assert row["assetLayers"]["master"]["status"]=="VERIFIED_SOURCE_BYTES" and row["binding"]=="original-source-id"
        assert m["sourceId"]==sid and m["pack"] in ("R15","R16") and set(m["frames"])==set(actions)
        assert asset["layout"]=="sheet-4x2" and asset["dimensions"]==[1774,887]
        raw=(root/asset["path"]).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==asset["sha256"]
        assert raw[:4]==b"RIFF" and raw[8:16]==b"WEBPVP8L"
        with Image.open(BytesIO(raw)) as im:
            assert im.size==(1774,887) and "A" in im.getbands()
            sheet=im.convert("RGBA")
        frames={}; retained={}
        for i,pose in enumerate(actions):
            c,r=i%4,i//4
            tile=sheet.crop((round(c*sheet.width/4),round(r*sheet.height/2),round((c+1)*sheet.width/4),round((r+1)*sheet.height/2)))
            bb=tile.getchannel("A").point(lambda a:255 if a>=12 else 0).getbbox()
            # A source pose touching the cell boundary has no verified
            # transparent margin. Keep the existing approved combat pose
            # rather than admit a possibly clipped native HD replacement.
            if not bb or not (0<bb[0]<bb[2]<tile.width and 0<bb[1]<bb[3]<tile.height):
                retained[pose]={"reason":"source-cell-edge-or-empty","bbox":list(bb) if bb else None}
                continue
            crop=(max(0,bb[0]-2),max(0,bb[1]-2),min(tile.width,bb[2]+2),min(tile.height,bb[3]+2))
            native=tile.crop(crop)
            # Use actual old silhouette as the registration reference. Uniform
            # fit and bottom anchor keep the established footprint and pivot.
            with Image.open(BytesIO(base64.b64decode(m["frames"][pose]))) as old:
                assert old.size==(128,128)
                oldbb=old.convert("RGBA").getchannel("A").point(lambda a:255 if a>=12 else 0).getbbox()
            bx,by,bX,bY=bb[0]-crop[0],bb[1]-crop[1],bb[2]-crop[0],bb[3]-crop[1]
            scale=min((oldbb[2]-oldbb[0])/(bX-bx),(oldbb[3]-oldbb[1])/(bY-by))
            assert 0<scale<1
            x=(oldbb[0]+oldbb[2])/2-(bx+bX)/2*scale
            y=oldbb[3]-bY*scale
            buf=BytesIO();native.save(buf,format="PNG",compress_level=6)
            data=buf.getvalue()
            with Image.open(BytesIO(data)) as check:
                assert check.convert("RGBA").tobytes()==native.tobytes()
            frames[pose]={"png":base64.b64encode(data).decode("ascii"),
                          "size":list(native.size),"rect":[(x-64)/128,(y-121)/128,native.width*scale/128,native.height*scale/128]}
        assert "idle_00" in frames,(sid,"no verified idle master")
        assert len(frames)+len(retained)==len(actions)
        models[sid]={**m,"verifiedCoreMaster":frames,"verifiedCoreSourceSha256":asset["sha256"],
                     "verifiedCoreRetainedLegacy":retained}
        print("CORE_HD_POSES",sid,"native",sorted(frames),"retained",json.dumps(retained,sort_keys=True),flush=True)
    return models


# Owner-authorized targeted replacement only; original IDs, layout and events stay unchanged.
def _targeted_recovery(root, models, source):
    from io import BytesIO
    from PIL import Image
    from math import isclose
    folder = root / "assets/ngoalong/troops_targeted_recovery"
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    sha = lambda b: hashlib.sha256(b).hexdigest()
    expected = {"19": ("Trùng Kỵ",1,3), "21": ("Trường Cung",1,4),
                "22": ("Mưu Sĩ",1,5), "447": ("Tử Tiêu Lôi Kỵ",7,3),
                "448": ("Ảm Diệt Thần Kỵ",7,3)}
    poses = {"idle_00", "attack_contact"}
    assert manifest["batch"] == "TARGETED_SIX_20261220"
    assert len(manifest["frames"]) == 10
    assert {(r["id"], r["pose"]) for r in manifest["frames"]} == {(i,p) for i in expected for p in poses}
    sheets = {}
    def checked(name, digest):
        path = folder / name
        assert path.parent == folder
        raw = path.read_bytes()
        assert sha(raw) == digest, name
        return raw
    for sid, (name,tier,typ) in expected.items():
        u = source["units"][sid]
        assert (u["name"],u["tier"],u["type"]) == (name,tier,typ), sid
        m = models[sid]
        assert m["sourceId"] == sid and m["id"] == "factory_r6_"+sid and m["pack"] == "FACTORY_R6"
        assert m.get("cell",[128,128]) == [128,128] and m.get("pivot",[64,121]) == [64,121]
        assert not m.get("directCombatMaster") and set(m["frames"]) == poses
        frames, rects, sizes, hashes = {}, {}, {}, {}
        for r in (r for r in manifest["frames"] if r["id"] == sid):
            pose = r["pose"]
            assert r["path"] == f"{int(sid):03d}_{pose}.png"
            src_name = "tier1_original_atlas.png" if tier == 1 else "tier7_recovered_atlas.png"
            assert r["source"] == src_name
            if src_name not in sheets:
                raw = checked(src_name,r["source_sha256"])
                with Image.open(BytesIO(raw)) as im:
                    assert im.format == "PNG" and im.mode == "RGBA"
                    sheets[src_name] = (im.copy(),r["source_sha256"])
            sheet,digest = sheets[src_name]
            assert digest == r["source_sha256"]
            old = base64.b64decode(m["frames"][pose],validate=True)
            assert sha(old) == r["old_sha256"], (sid,pose,"baseline")
            with Image.open(BytesIO(old)) as im:
                old_bbox = im.convert("RGBA").getchannel("A").getbbox()
                assert im.size == (128,128) and list(old_bbox) == r["old_bbox"]
            raw = checked(r["path"],r["sha256"])
            with Image.open(BytesIO(raw)) as im:
                assert im.format == "PNG" and im.mode == "RGBA" and list(im.size) == r["size"]
                src = sheet.crop(tuple(r["source_crop"]))
                assert src.size == im.size
                assert all((a[3]<=8 and b[3]==0) or a==b for a,b in zip(src.getdata(),im.getdata())), (sid,pose,"source crop")
                bb = im.getchannel("A").getbbox()
                assert bb and im.getchannel("A").getextrema()[0] == 0
                scale=min((old_bbox[2]-old_bbox[0])/(bb[2]-bb[0]),(old_bbox[3]-old_bbox[1])/(bb[3]-bb[1]))
                x=(old_bbox[0]+old_bbox[2])/2-(bb[0]+bb[2])/2*scale
                y=old_bbox[3]-bb[3]*scale
                rect=[(x-64)/128,(y-121)/128,im.width*scale/128,im.height*scale/128]
                assert all(isclose(a,b,abs_tol=1e-8) for a,b in zip(rect,r["rect"]))
            frames[pose]=base64.b64encode(raw).decode("ascii")
            rects[pose]=r["rect"]
            sizes[pose]=r["size"]
            hashes[pose]={"source":digest,"derivative":r["sha256"]}
        models[sid]={**m,"frames":frames,"format":"png","nativeRects":rects,
                     "nativeFrameSizes":sizes,"targetedRecovery":hashes}
    # Preserve original R11 files byte-for-byte. Only substitute exact cleaned attack.
    r=manifest["cleanup"]
    assert r["id"]=="67" and r["path"]=="067_attack_contact_cleaned.png"
    m=models["67"]
    assert m["sourceId"]=="67" and m["id"]=="lang_tu_si" and m["pack"]=="R11"
    old=base64.b64decode(m["frames"]["attack_contact"],validate=True)
    assert sha(old)==r["old_sha256"] and (root/r["source_path"]).read_bytes()==old
    raw=checked(r["path"],r["sha256"])
    with Image.open(BytesIO(old)) as a, Image.open(BytesIO(raw)) as b:
        assert a.mode==b.mode=="RGBA" and a.size==b.size==(128,128)
        changed=0
        for index,(p,q) in enumerate(zip(a.getdata(),b.getdata())):
            if p!=q:
                assert index//128<50 and p[3]>0 and q[3]==0, "cleanup touched body"
                changed+=1
        assert changed==r["cleared_alpha_pixels"]==243
    models["67"]={**m,"frames":{**m["frames"],"attack_contact":base64.b64encode(raw).decode("ascii")}}
    return models


# Direct master source intake. Original PNG bytes stay archived, no raster derivative.
def _direct_combat_masters(root, models):
    import zipfile
    folder = root / "assets/ngoalong/troops_direct_master"
    receipt = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    assert receipt["pairs"] == 157 and receipt["poses"] == 314
    ids, count, seen = set(), 0, set()
    archive_names = {a["name"] for a in receipt["archives"]}
    assert len(archive_names) == 32 and archive_names == {row["archive"] for row in receipt["frames"]}
    for archive in receipt["archives"]:
        name = archive["name"]
        path = folder / name
        assert path.parent == folder and path.suffix == ".zip"
        raw_archive = path.read_bytes()
        assert len(raw_archive) == archive["size"]
        assert hashlib.sha256(raw_archive).hexdigest() == archive["sha256"], name
        rows = [row for row in receipt["frames"] if row["archive"] == name]
        with zipfile.ZipFile(path) as z:
            assert len(rows) == archive["count"] == len(z.namelist())
            assert set(z.namelist()) == {row["masterPath"] for row in rows}
            for row in rows:
                sid, pose = row["id"], row["pose"]
                assert (sid, pose) not in seen and sid not in receipt["holdIds"] and sid in models
                assert pose in {"idle_00", "attack_contact"}
                assert row["masterPath"] == f"masters/{sid}/{pose}.png"
                m = models[sid]
                assert m["pack"] == "FACTORY_R6" and m["id"] == row["modelId"] and m["sourceId"] == sid
                assert m.get("cell", [128, 128]) == row["originalCell"]
                assert m.get("pivot", [64, 121]) == row["previousPivot"]
                assert hashlib.sha256(base64.b64decode(m["frames"][pose])).hexdigest() == row["previousFrameSha256"]
                raw = z.read(row["masterPath"])
                assert hashlib.sha256(raw).hexdigest() == row["sha256"]
                assert raw[:8] == b"\x89PNG\r\n\x1a\n" and raw[12:16] == b"IHDR" and raw[24:26] == bytes([8, 6])
                assert [int.from_bytes(raw[16:20],"big"), int.from_bytes(raw[20:24],"big")] == row["sourceSize"]
                pair = m.setdefault("directCombatMaster", {})
                assert pose not in pair
                pair[pose] = {"png":base64.b64encode(raw).decode("ascii"),"rect":row["rect"],"size":row["sourceSize"]}
                seen.add((sid, pose))
                ids.add(sid)
                count += 1
    assert len(ids) == 157 and count == 314
    assert all(set(models[sid]["directCombatMaster"]) == {"idle_00","attack_contact"} for sid in ids)
    return models



# Owner-approved A01/A02: new artwork, not recovered historical masters.
# Original atlas fragments are byte-joined and verified; pose PNGs stay native.
# Never mix these six exact IDs with the 157 historical direct-master IDs.
def _new_master_candidates(root, models, source):
    from io import BytesIO
    from PIL import Image
    import zipfile
    folder = root / "assets/ngoalong/troops_new_master_a01_a02"
    receipt = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    assert receipt["batch"] == "NGOA_LONG_A01_A02_MASTER_V1"
    expected = {"18":("Kích Kỵ",1,3,"cavalry","CAV02"), "60":("Hoàng Bộ",3,1,"infantry","INF04"),
                "61":("Giáp Bộ",3,1,"infantry","INF04"), "62":("Lôi Kiếm Sĩ",3,1,"infantry","INF04"),
                "63":("Phán Quan",3,1,"infantry","INF04"), "66":("Văn Khúc",3,1,"infantry","INF04")}
    archives = {r["path"]:r for r in receipt["archives"]}
    assert len(archives)==12 and len(receipt["frames"])==12 and len(receipt["atlases"])==2
    raw_files = {}
    for name, row in archives.items():
        path = folder / name
        assert path.parent==folder
        raw = path.read_bytes()
        assert len(raw)==row["size"] and hashlib.sha256(raw).hexdigest()==row["sha256"]
        raw_files[name]=raw
    for a in receipt["atlases"]:
        names=sorted(n for n in raw_files if n.startswith(a["id"]+"_original.png.part"))
        assert names and a["mode"]=="RGBA"
        raw=b"".join(raw_files[n] for n in names)
        assert hashlib.sha256(raw).hexdigest()==a["sha256"]
        with Image.open(BytesIO(raw)) as im:
            assert im.mode=="RGBA" and list(im.size)==a["size"]
    # Baseline geometry is measured from the exact fallback atlas, not guessed.
    premium=root/"assets/ngoalong/premium48"
    pm=json.loads((premium/"manifest.json").read_text(encoding="utf-8"))
    raw=(premium/"premium48.webp").read_bytes()
    assert hashlib.sha256(raw).hexdigest()==pm["atlasSha256"]
    atlas=Image.open(BytesIO(raw)).convert("RGBA")
    cw,ch=pm["cell"]; ax,ay=pm["anchor"]
    for sid,(name,tier,typ,family,fallback) in expected.items():
        assert sid not in models
        unit=source["units"][sid]
        assert (unit["name"],unit["tier"],unit["type"])==(name,tier,typ)
        rows=[r for r in receipt["frames"] if r["id"]==sid]
        assert len(rows)==2 and {r["pose"] for r in rows}=={"idle","attack_contact"}
        frames={}; sizes={}; bounds={}; old_boxes={}
        for pose, old in zip(("idle_00","attack_contact"),pm["models"][fallback]["frames"]):
            i=old["index"]; x=(i%pm["cols"])*cw; y=(i//pm["cols"])*ch
            alpha=atlas.crop((x,y,x+cw,y+ch)).getchannel("A")
            bb=alpha.point(lambda a:255 if a>30 else 0).getbbox()
            assert bb
            old_boxes[pose]=bb
        archive_name=f"troop_{int(sid):03d}.zip"
        with zipfile.ZipFile(BytesIO(raw_files[archive_name])) as z:
            assert set(z.namelist())=={f"masters/{sid}/idle_00.png",f"masters/{sid}/attack_contact.png"}
            for r in rows:
                pose="idle_00" if r["pose"]=="idle" else r["pose"]
                assert (r["name"],r["tier"],r["type"])==(name,tier,typ)
                assert r["archive"]==archive_name and r["member"]==f"masters/{sid}/{pose}.png"
                raw=z.read(r["member"])
                assert hashlib.sha256(raw).hexdigest()==r["sha256"]
                with Image.open(BytesIO(raw)) as im:
                    assert im.mode=="RGBA" and list(im.size)==r["size"]
                    x,y,w,h=r["core_bbox"]; cx,cy,_,_=r["crop"]
                    bb=(x-cx,y-cy,x-cx+w,y-cy+h)
                    assert 0<=bb[0]<bb[2]<=im.width and 0<=bb[1]<bb[3]<=im.height
                    assert im.getchannel("A").getextrema()[0]==0
                frames[pose]=base64.b64encode(raw).decode("ascii")
                sizes[pose]=r["size"]; bounds[pose]=bb
        # One scale for both poses; preserve the old pair's maximum silhouette
        # envelope and bottom alignment. New longer weapons cannot grow squads.
        max_w=max(bb[2]-bb[0] for bb in old_boxes.values())/ch
        max_h=max(bb[3]-bb[1] for bb in old_boxes.values())/ch
        scale=min(max_w/max(bb[2]-bb[0] for bb in bounds.values()),
                  max_h/max(bb[3]-bb[1] for bb in bounds.values()))
        rects={}
        for pose,bb in bounds.items():
            old=old_boxes[pose]; w,h=sizes[pose]
            center=((old[0]+old[2])/2-ax)/ch
            bottom=(old[3]-ay)/ch
            rects[pose]=[center-(bb[0]+bb[2])/2*scale,bottom-bb[3]*scale,w*scale,h*scale]
        models[sid]={"id":"master_a01_a02_"+sid,"sourceId":sid,"family":family,
                     "pack":"MASTER_A01_A02","format":"png","frames":frames,
                     "nativeFrameSizes":sizes,"nativeRects":rects}
    return models


def build_display_pack(root:Path, original_chibi):
    """Display-only crops: original masters first, verified existing HD derivatives second."""
    from io import BytesIO
    from PIL import Image
    ledger=json.loads((root/"docs/art/troop_sprite_recovery_20261214.json").read_text(encoding="utf-8"))
    rows={u["id"]:u for u in ledger["ordinary"]}
    out={}
    # Admission is registry-driven, not a hard-coded list of troop IDs.
    # Receipt-only/unlocated masters remain on their current presentation fallback.
    expected={sid for sid,row in rows.items() if row["assetLayers"]["master"]["status"]=="VERIFIED_SOURCE_BYTES"}
    assert {"10","11","12","13"}<=expected
    for sid in sorted(expected,key=int):
        row=rows[sid]
        master=row["assetLayers"]["master"]
        asset=master["asset"]
        assert row["binding"]=="original-source-id",("unapproved exact identity",sid)
        path=(root/asset["path"]).resolve()
        assert path.is_relative_to((root/"assets/ngoalong").resolve()),sid
        raw=path.read_bytes()
        digest=hashlib.sha256(raw).hexdigest()
        assert digest==asset["sha256"],sid
        if master["format"]=="WebP lossless":
            assert raw[:4]==b"RIFF" and raw[8:16]==b"WEBPVP8L",sid
            fmt="WEBP"
        elif master["format"]=="PNG RGBA":
            assert raw.startswith(b"\x89PNG\r\n\x1a\n"),sid
            fmt="PNG"
        else:
            raise ValueError(("unsupported verified master format",sid))
        with Image.open(BytesIO(raw)) as im:
            assert list(im.size)==asset["dimensions"] and im.format==fmt and "A" in im.getbands(),sid
            sheet=im.convert("RGBA")
            layout=asset.get("layout")
            if layout=="sheet-4x2":
                assert asset["idleCell"]==[0,0] and list(im.size)==[1774,887],sid
                # Same coordinates as the existing R15/R16 compiler.
                tile=sheet.crop((0,0,round(sheet.width/4),round(sheet.height/2)))
            elif layout=="isolated-idle":
                # Only an independently verified original Idle with exact identity
                # may be admitted. No preview, thumbnail or derivative promotion.
                assert asset["sourceId"]==sid and asset["pose"]=="idle_00",sid
                tile=sheet
            else:
                raise ValueError(("unsupported verified master layout",sid,layout))
            bb=tile.getchannel("A").point(lambda a:255 if a>=12 else 0).getbbox()
            assert bb and 0<bb[0]<bb[2]<tile.width and 0<bb[1]<bb[3]<tile.height,(sid,bb)
            crop=(max(0,bb[0]-2),max(0,bb[1]-2),min(tile.width,bb[2]+2),min(tile.height,bb[3]+2))
            display=tile.crop(crop)
            assert max(display.size)>128 and display.getchannel("A").getextrema()[0]==0
            buf=BytesIO()
            display.save(buf,format="PNG",optimize=True,compress_level=9)
            data=buf.getvalue()
            with Image.open(BytesIO(data)) as check:
                assert check.convert("RGBA").tobytes()==display.tobytes(),sid
            out[sid]={"sourceId":sid,"modelId":row["modelId"],"pack":row["pack"],
                      "binding":"master-display-id","pose":"idle_00","format":"png",
                      "masterSha256":digest,"sha256":hashlib.sha256(data).hexdigest(),
                      "crop":list(crop),"dimensions":list(display.size),
                      "frames":{"idle_00":base64.b64encode(data).decode("ascii")}}
    assert set(out)==expected
    # Existing R7 HD frame bytes were validated by build_pack, not original masters.
    hd_ids={sid for sid,row in rows.items()
            if row["pack"]=="FACTORY_R6" and row["assetLayers"]["combat"].get("active",{}).get("cell")==[192,192]}
    assert len(hd_ids)==76
    assert hd_ids=={sid for sid,m in original_chibi.items() if m.get("pack")=="FACTORY_R6" and m.get("cell")==[192,192]}
    for sid in sorted(hd_ids-expected,key=int):
        row=rows[sid]; m=original_chibi[sid]
        assert row["binding"]=="original-source-id" and m["sourceId"]==sid and m["id"]==row["modelId"],sid
        assert m["format"]=="webp" and m["cell"]==[192,192],sid
        source=base64.b64decode(m["frames"]["idle_00"],validate=True)
        source_hash=hashlib.sha256(source).hexdigest()
        with Image.open(BytesIO(source)) as im:
            assert im.format=="WEBP" and im.size==(192,192) and "A" in im.getbands(),sid
            tile=im.convert("RGBA")
        bb=tile.getchannel("A").getbbox()
        assert bb,sid
        crop=(max(0,bb[0]-2),max(0,bb[1]-2),min(tile.width,bb[2]+2),min(tile.height,bb[3]+2))
        display=tile.crop(crop)
        assert display.width<=192 and display.height<=192,sid
        buf=BytesIO()
        display.save(buf,format="PNG",optimize=True,compress_level=9)
        data=buf.getvalue()
        with Image.open(BytesIO(data)) as check:
            assert check.convert("RGBA").tobytes()==display.tobytes(),sid
        out[sid]={"sourceId":sid,"modelId":row["modelId"],"pack":row["pack"],
                  "binding":"hd-derivative-display-id","pose":"idle_00","format":"png",
                  "sourceDerivativeSha256":source_hash,"sourceCell":[192,192],
                  "sha256":hashlib.sha256(data).hexdigest(),"crop":list(crop),
                  "dimensions":list(display.size),"frames":{"idle_00":base64.b64encode(data).decode("ascii")}}
    assert set(out)==expected|hd_ids
    assert sum(v["binding"]=="hd-derivative-display-id" for v in out.values())==len(hd_ids-expected)
    # The six owner-approved new native masters use the same Idle bytes in
    # the hero, barracks, roll and formation display resolvers.
    for sid,m in original_chibi.items():
        if m["pack"] not in ("MASTER_A01_A02","MASTER_B05_B08","MASTER_B02_B04","MASTER_B01_B02"): continue
        assert sid not in out and m["sourceId"]==sid
        raw=base64.b64decode(m["frames"]["idle_00"],validate=True)
        digest=hashlib.sha256(raw).hexdigest(); w,h=m["nativeFrameSizes"]["idle_00"]
        out[sid]={"sourceId":sid,"modelId":m["id"],"pack":m["pack"],
                  "binding":"master-display-id","pose":"idle_00","format":"png",
                  "masterSha256":digest,"sha256":digest,"crop":[0,0,w,h],"dimensions":[w,h],
                  "frames":{"idle_00":m["frames"]["idle_00"]}}
    # Exact-ID native HD presentation for the five targeted poses. Ledger legacy
    # master counts remain historical; actual source atlas and derivative are pinned.
    for sid,m in original_chibi.items():
        if not m.get("targetedRecovery"): continue
        assert sid not in out and m["sourceId"]==sid
        w,h=m["nativeFrameSizes"]["idle_00"]
        row=m["targetedRecovery"]["idle_00"]
        out[sid]={"sourceId":sid,"modelId":m["id"],"pack":m["pack"],
                  "binding":"master-display-id","pose":"idle_00","format":"png",
                  "masterSha256":row["source"],"sha256":row["derivative"],
                  "crop":[0,0,w,h],"dimensions":[w,h],"frames":{"idle_00":m["frames"]["idle_00"]}}
    return out
