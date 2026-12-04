#!/usr/bin/env python3
"""Prepare E04 city candidate derivatives from individually separated original PNG masters.
Never edits gameplay, canonical build, registry approval, or original assets.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "assets/ngoalong/ui/royal-crimson/architecture-production-registry.json"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def prepare(path):
    raw = path.read_bytes()
    with Image.open(io.BytesIO(raw)) as original:
        if original.format != "PNG" or original.mode != "RGBA":
            raise ValueError(f"{path.name}: original must be an RGBA PNG")
        if min(original.size) < 256:
            raise ValueError(f"{path.name}: master smaller than 256 px")
        im = original.copy()
    alpha = im.getchannel("A")
    box = alpha.getbbox()
    if not box:
        raise ValueError(f"{path.name}: empty alpha")
    if any((box[0] < 2, box[1] < 2, box[2] > im.width-2, box[3] > im.height-2)):
        raise ValueError(f"{path.name}: nontransparent edge, inspect crop")
    if min(box[2]-box[0], box[3]-box[1]) < 128:
        raise ValueError(f"{path.name}: insufficient subject resolution")
    cropped = im.crop(box)
    cropped.thumbnail((368, 368), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (384, 384))
    out.alpha_composite(cropped, ((384-cropped.width)//2, 376-cropped.height))
    buf = io.BytesIO()
    out.save(buf, format="WEBP", lossless=True, method=6)
    derivative = buf.getvalue()
    return derivative, {
        "sourceMaster": path.name, "sourceSha256": digest(raw),
        "sourceDimensions": list(im.size), "alphaBounds": list(box),
        "runtimeDerivative": path.stem + ".webp",
        "derivativeSha256": digest(derivative), "derivativeDimensions": [384,384],
        "status": "CANDIDATE_REVIEW_REQUIRED", "visualAcceptance": False
    }

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--masters", required=True, type=Path,
                    help="Directory of individual exact-ID RGBA PNGs, not an atlas")
    ap.add_argument("--out", required=True, type=Path,
                    help="New candidate output directory; must not exist")
    ap.add_argument("--batch", choices=("B01-A01", "all"), default="B01-A01")
    args = ap.parse_args()
    if not args.masters.is_dir():
        raise ValueError("Master directory missing")
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    ids = {e["id"] for e in registry["entries"]}
    if len(ids) != 38 or len(registry["entries"]) != 38:
        raise ValueError("Registry must contain 38 unique exact IDs")
    allowed = set(registry["batch"]["cells"]) if args.batch == "B01-A01" else ids
    if not allowed <= ids:
        raise ValueError("Unknown batch ID")
    sources = sorted(args.masters.glob("*.png"))
    if not sources or {p.stem for p in sources} != allowed:
        raise ValueError("Input must match all exact IDs in selected batch; no aliases")
    if args.out.exists():
        raise ValueError("Output already exists; original files must not be overwritten")
    prepared = [(p.stem, *prepare(p)) for p in sources]
    args.out.mkdir(parents=True, exist_ok=False)
    manifest = {"schema": 1, "scope": "E04_CITY_ONLY_R2",
                "batch": args.batch, "status": "CANDIDATE_REVIEW_REQUIRED",
                "entries": []}
    for id_, data, meta in prepared:
        (args.out / meta["runtimeDerivative"]).write_bytes(data)
        manifest["entries"].append({"id": id_, **meta})
    (args.out / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(f"Prepared {len(prepared)} candidate derivatives; no runtime activation")

if __name__ == "__main__":
    main()
