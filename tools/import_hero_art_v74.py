#!/usr/bin/env python3
"""Import the owner-approved provisional V7.4 pack into canonical V5/V6 art.
No gameplay, Save, or generated HTML edits. Old masters remain untouched.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageOps
from nl_hero_runtime_assets import render, sha256, POLICIES

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets/ngoalong/nl_v1/portraits"
PACK_SHA = "e9941eb8bc6fbefb2c2b963464125bd562d26048801e5cf92d3c767088b4817b"

def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args], text=True).strip()

def image(data):
    with Image.open(io.BytesIO(data)) as im:
        im.verify()
    with Image.open(io.BytesIO(data)) as im:
        return im.convert("RGB")

def png(im):
    out = io.BytesIO()
    im.save(out, "PNG")
    return out.getvalue()

def main():
    p = argparse.ArgumentParser()
    p.add_argument("pack", type=Path, help="NgoaLong_V74_119_Draft_Assets.zip")
    p.add_argument("--apply", action="store_true")
    p.add_argument("--accept-provisional", action="store_true")
    args = p.parse_args()
    if sha256(args.pack.read_bytes()) != PACK_SHA:
        raise ValueError("Unexpected V7.4 archive SHA-256")
    if args.apply and (git("branch", "--show-current") != "feature/ngoalong-v1-complete"
                       or git("status", "--porcelain")):
        raise ValueError("Apply requires clean authorized feature branch")
    paths = {v: ART / ("hero_art_" + v + ".json") for v in ("v5", "v6")}
    originals = {v: path.read_bytes() for v, path in paths.items()}
    manifests = {v: json.loads(b) for v, b in originals.items()}
    allids = [i for m in manifests.values() for i in m["heroes"]]
    if len(allids) != 374 or len(set(allids)) != 374:
        raise ValueError("Expected 374 unique canonical IDs")
    planned = {}
    selected = set()
    seen = set()
    char_hashes = set()
    flag_counts = {}
    with zipfile.ZipFile(args.pack) as z:
        if z.testzip() is not None:
            raise ValueError("Invalid ZIP CRC")
        rows = list(csv.DictReader(io.StringIO(z.read("manifest.csv").decode("utf-8-sig"))))
        if len(rows) != 119:
            raise ValueError("Expected 119 rows")
        for r in rows:
            hid = r["id"]
            if not re.fullmatch(r"[a-z0-9-]+", hid) or hid in seen or hid not in allids:
                raise ValueError("Invalid or repeated ID: " + hid)
            seen.add(hid)
            v = next(v for v,m in manifests.items() if hid in m["heroes"])
            hero = manifests[v]["heroes"][hid]
            if hero["name"] != r["name"]:
                raise ValueError("Name mismatch: " + hid)
            flags = set(filter(None, r["flags"].split(";")))
            for flag in flags:
                flag_counts[flag] = flag_counts.get(flag, 0) + 1
            assets = {}
            for kind in ("character", "portrait"):
                prior = hero[kind]
                if prior["runtimeSha256"] != r["original_" + kind + "_sha256"]:
                    raise ValueError("Baseline hash conflict: " + hid + "/" + kind)
                old_path = ART / prior["runtimeWebp"]
                if old_path.relative_to(ROOT).as_posix() != r[kind + "_destination"]:
                    raise ValueError("Baseline path conflict: " + hid + "/" + kind)
                if sha256(old_path.read_bytes()) != prior["runtimeSha256"]:
                    raise ValueError("Old runtime bytes conflict: " + hid + "/" + kind)
                data = z.read(hid + "/" + kind + ".webp")
                digest = sha256(data)
                if digest != r["new_" + kind + "_sha256"] or image(data).size != POLICIES[v][kind]:
                    raise ValueError("Pack hash or dimensions conflict: " + hid + "/" + kind)
                if kind == "character":
                    if digest in char_hashes:
                        raise ValueError("Identical character bytes: " + hid)
                    char_hashes.add(digest)
                assets[kind] = data
            if not args.accept_provisional and flags.intersection({"IDENTITY_PROVISIONAL", "WRONG_PRINTED_NAME"}):
                continue
            selected.add(hid)
            if not args.apply:
                continue
            kinds = {k: image(b) for k,b in assets.items()}
            if v == "v5" and hero.get("splash"):
                # Preserve splash availability and identity, no generation or body crop.
                canvas = Image.new("RGB", POLICIES[v]["splash"], (31,24,35))
                fit = ImageOps.contain(kinds["character"], canvas.size, Image.Resampling.LANCZOS)
                canvas.paste(fit, ((canvas.width-fit.width)//2, (canvas.height-fit.height)//2))
                kinds["splash"] = canvas
            for k,im in kinds.items():
                prior = hero[k]
                stem = "female-" + hid + "-v74-draft-" + k
                src = ART / (stem + ".png")
                dst = ART / (stem + ".webp")
                if src.exists() or dst.exists() or src in planned or dst in planned:
                    raise ValueError("Refusing overwrite: " + stem)
                source = png(im)
                runtime, size = render(source, v, k)
                planned[src], planned[dst] = source, runtime
                hero[k] = {
                    "sourcePng": src.name, "runtimeWebp": dst.name,
                    "status": "OWNER_ACCEPTED_DRAFT_V74",
                    "sourceSha256": sha256(source), "runtimeSha256": sha256(runtime),
                    "runtimeSize": size, "classification": "V74_DRAFT_LOCAL_DERIVATIVE",
                    "provenance": {
                        "provider": "OpenAI ImageGen; local atlas crop and derivative",
                        "promptVersion": "V7.4", "promptRecordStatus": "PARTIAL_NOT_VERBATIM",
                        "atlas": r["atlas"], "sourceAtlasFilename": r["source"],
                        "sourceAtlasSha256": r["source_sha256"], "sourceCropBox": r["crop_box"],
                        "sourceDraftWebpSha256": sha256(assets.get(k, assets["character"])),
                        "previousRuntimePath": prior["runtimeWebp"],
                        "previousRuntimeSha256": prior["runtimeSha256"],
                        "reviewFlags": sorted(flags),
                        "asset_qc_pass": False, "owner_review": "TEMPORARY_ACCEPTANCE_ONLY",
                        "integrated_in_game": False,
                        "sourcePath": src.relative_to(ROOT).as_posix(),
                        "sourceSizeBytes": len(source), "sourceSha256": sha256(source),
                        "runtimePath": dst.relative_to(ROOT).as_posix(),
                        "runtimeSizeBytes": len(runtime), "runtimeSha256": sha256(runtime),
                        "runtimeDimensions": size,
                        "runtimeDerivative": "Canonical nl_hero_runtime_assets.render; decoded draft WebP master",
                    },
                }
            hero["reviewStatus"] = "V74_OWNER_ACCEPTED_DRAFT_RUNTIME_QA_PENDING"
            hero["currentRevision"] = "v74-draft"
    if len(seen) != 119:
        raise ValueError("Incomplete ID coverage")
    for v,m in manifests.items():
        old = json.loads(originals[v])
        if set(m["heroes"]) != set(old["heroes"]):
            raise ValueError("Roster changed")
        if any(m["heroes"][i] != old["heroes"][i] for i in old["heroes"] if i not in selected):
            raise ValueError("Non-target art changed")
    print(json.dumps({"packIDs": len(seen), "eligible": len(selected),
                      "held": 119-len(selected), "unchanged": 374-len(selected),
                      "flags": flag_counts, "newFiles": len(planned),
                      "mode": "apply" if args.apply else "preflight"}, ensure_ascii=False))
    if not args.apply:
        return
    written = []
    try:
        for path,data in planned.items():
            with path.open("xb") as f:
                written.append(path)
                f.write(data)
        for v,path in paths.items():
            path.write_text(json.dumps(manifests[v], ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
        subprocess.run([sys.executable, str(ROOT/"tools/nl_hero_runtime_assets.py"), "--check"], cwd=ROOT, check=True)
    except BaseException:
        for path in written:
            path.unlink(missing_ok=True)
        for v,path in paths.items():
            path.write_bytes(originals[v])
        raise
    print("Source assets imported; canonical build and actual native browser acceptance still required.")

if __name__ == "__main__":
    main()
