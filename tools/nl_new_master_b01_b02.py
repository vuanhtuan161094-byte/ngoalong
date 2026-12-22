"""Native B01/B02 exact-ID candidates; no gameplay or geometry mutation."""
import base64
import hashlib
import json
import zipfile
from io import BytesIO
from PIL import Image, ImageChops

EXPECTED = {
    "71": [
        "Thánh Thương",
        3,
        2,
        "spear",
        "SPR04"
    ],
    "72": [
        "Lục Mâu",
        3,
        2,
        "spear",
        "SPR04"
    ],
    "74": [
        "Cang Chùy",
        3,
        2,
        "spear",
        "SPR04"
    ],
    "75": [
        "Đường Võ",
        3,
        2,
        "spear",
        "SPR04"
    ],
    "83": [
        "Di Tộc",
        3,
        3,
        "cavalry",
        "CAV04"
    ]
}
PACK = "MASTER_B01_B02"
POSES = ("idle_00", "attack_contact")

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def load(root, models, source):
    folder = root / "assets/ngoalong/troops_new_master_b01_b02"
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["batch"] == "B03_B01_B02_RECOVERED_CANDIDATES"
    assert len(manifest["frames"]) == 2 * len(EXPECTED)
    assert {r["id"] for r in manifest["frames"]} == set(EXPECTED)
    assert not set(EXPECTED) & set(models)
    files = {}
    for entry in manifest["files"]:
        name = entry["path"]
        assert entry["storage"] in ("new","existing_b02_b04")
        source_folder = folder if entry["storage"] == "new" else root / "assets/ngoalong/troops_new_master_b02_b04"
        assert entry["storage"] == "new" or name.startswith("B02_original.png.")
        path = source_folder / name
        assert path.parent == source_folder and name not in files
        raw = path.read_bytes()
        assert len(raw) == entry["bytes"] and sha(raw) == entry["sha256"], name
        files[name] = raw
    used = set()
    def joined(row):
        names = row["parts"]
        assert names == sorted(names) and not set(names) & used
        raw = b"".join(files[name] for name in names)
        assert sha(raw) == row["sha256"]
        used.update(names)
        return raw
    atlases = {}
    owners = {}
    for row in manifest["originals"]:
        with Image.open(BytesIO(joined(row))) as im:
            assert im.mode == row["mode"] and row["mode"] == ("RGB" if row["batch"] == "B01" else "RGBA") and list(im.size) == row["size"]
            atlases[row["batch"]] = im.copy()
        for ident in row["ids"]:
            sid = str(ident)
            assert sid not in owners
            owners[sid] = row["batch"]
    assert set(owners) == set(EXPECTED)
    archive = joined(manifest["pose_archive"])
    assert used == set(files)
    premium = root / "assets/ngoalong/premium48"
    pm = json.loads((premium / "manifest.json").read_text(encoding="utf-8"))
    raw = (premium / "premium48.webp").read_bytes()
    assert sha(raw) == pm["atlasSha256"]
    atlas = Image.open(BytesIO(raw)).convert("RGBA")
    cw, ch = pm["cell"]
    ax, ay = pm["anchor"]
    seen = set()
    with zipfile.ZipFile(BytesIO(archive)) as z:
        assert set(z.namelist()) == {f"masters/{sid}/{pose}.png" for sid in EXPECTED for pose in POSES}
        for sid, (name, tier, typ, family, fallback) in EXPECTED.items():
            unit = source["units"][sid]
            assert (unit["name"], unit["tier"], unit["type"]) == (name, tier, typ), sid
            rows = [r for r in manifest["frames"] if r["id"] == sid]
            assert len(rows) == 2 and {r["pose"] for r in rows} == set(POSES)
            frames, sizes, bounds, old_boxes = {}, {}, {}, {}
            for pose, old in zip(POSES, pm["models"][fallback]["frames"]):
                i = old["index"]
                x, y = i % pm["cols"] * cw, i // pm["cols"] * ch
                bb = atlas.crop((x, y, x+cw, y+ch)).getchannel("A").point(lambda a: 255 if a > 30 else 0).getbbox()
                assert bb
                old_boxes[pose] = bb
            for row in rows:
                pose = row["pose"]
                assert row["batch"] == owners[sid] and row["member"] == f"masters/{sid}/{pose}.png"
                raw = z.read(row["member"])
                assert sha(raw) == row["sha256"] and row["sha256"] not in seen
                seen.add(row["sha256"])
                with Image.open(BytesIO(raw)) as im:
                    assert im.mode == "RGBA" and list(im.size) == row["size"]
                    alpha = im.getchannel("A")
                    bb = alpha.point(lambda a: 255 if a >= 128 else 0).getbbox()
                    assert bb and list(bb) == row["core_bbox"] and alpha.getextrema()[0] == 0
                    # Every retained nontransparent pixel must equal the archived
                    # original after the declared integer crop/optional mirror.
                    src = atlases[row["batch"]].crop(tuple(row["source_crop"]))
                    if row["mirror"]:
                        src = src.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    src = src.crop(tuple(row["native_crop_after_orientation"]))
                    assert src.size == im.size
                    if row["batch"] == "B01":
                        # Original RGB checkerboard cannot supply native transparency.
                        # Preserve opaque source RGB exactly; recovered edge alpha remains a derivative.
                        assert row["alpha_method"] == "recovered_from_RGB_checkerboard_opaque_RGB_exact" and src.mode == "RGB"
                        mask = alpha.point(lambda a: 255 if a == 255 else 0)
                        assert mask.getbbox()
                        for a,b in zip(src.split(),im.convert("RGB").split()):
                            assert ImageChops.multiply(ImageChops.difference(a,b),mask).getbbox() is None, (sid,pose,"opaque source RGB mismatch")
                    else:
                        assert row["alpha_method"] == "native_RGBA_exact" and src.mode == "RGBA"
                        mask = alpha.point(lambda a: 255 if a else 0)
                        for a,b in zip(src.split(),im.split()):
                            assert ImageChops.multiply(ImageChops.difference(a,b),mask).getbbox() is None, (sid,pose,"native pixel mismatch")
                frames[pose] = base64.b64encode(raw).decode("ascii")
                sizes[pose] = row["size"]
                bounds[pose] = bb
            # Preserve the existing pair envelope, bottom and horizontal center;
            # same native scaling factor for both poses, no squad/pivot changes.
            max_w = max(b[2]-b[0] for b in old_boxes.values())/ch
            max_h = max(b[3]-b[1] for b in old_boxes.values())/ch
            scale = min(max_w/max(b[2]-b[0] for b in bounds.values()),
                        max_h/max(b[3]-b[1] for b in bounds.values()))
            rects = {}
            for pose, bb in bounds.items():
                old = old_boxes[pose]
                w, h = sizes[pose]
                center = ((old[0]+old[2])/2-ax)/ch
                bottom = (old[3]-ay)/ch
                rects[pose] = [center-(bb[0]+bb[2])/2*scale,bottom-bb[3]*scale,w*scale,h*scale]
                assert (bb[2]-bb[0])*scale <= max_w+1e-9 and (bb[3]-bb[1])*scale <= max_h+1e-9
            models[sid] = {"id":"master_b01_b02_"+sid,"sourceId":sid,"family":family,
                           "pack":PACK,"format":"png","frames":frames,
                           "nativeFrameSizes":sizes,"nativeRects":rects}
    assert len(seen) == 2 * len(EXPECTED)
    return models
