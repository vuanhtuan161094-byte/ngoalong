#!/usr/bin/env python3
"""Create compact offline WebP derivatives while keeping source masters intact."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART_DIR = ROOT / "assets/ngoalong/nl_v1/portraits"
POLICIES = {
    "v5": {
        "character": (512, 768),
        "portrait": (320, 320),
        "splash": (1024, 576),
    },
    "v6": {
        "character": (384, 576),
        "portrait": (256, 256),
    },
}
QUALITY = 78
METHOD = 6


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def render(source: bytes, edition: str, kind: str) -> tuple[bytes, list[int]]:
    with Image.open(io.BytesIO(source)) as original:
        image = original.copy()
    image.thumbnail(POLICIES[edition][kind], Image.Resampling.LANCZOS)
    output = io.BytesIO()
    image.save(output, "WEBP", quality=QUALITY, method=METHOD)
    return output.getvalue(), [image.width, image.height]


def save_runtime_webp(source_path: Path, output_path: Path, edition: str, kind: str) -> list[int]:
    runtime_bytes, dimensions = render(source_path.read_bytes(), edition, kind)
    output_path.write_bytes(runtime_bytes)
    return dimensions


def update_manifest(path: Path, edition: str, check: bool) -> tuple[int, int]:
    manifest = json.loads(path.read_text(encoding="utf-8"))
    changed = 0
    total = 0
    for hero_id, hero in manifest.get("heroes", {}).items():
        for kind in POLICIES[edition]:
            asset = hero.get(kind)
            if not asset:
                continue
            total += 1
            source_path = ART_DIR / asset["sourcePng"]
            runtime_path = ART_DIR / asset["runtimeWebp"]
            if check:
                if not runtime_path.is_file():
                    raise ValueError(f"Runtime derivative is stale: {hero_id}/{kind}")
                runtime_bytes = runtime_path.read_bytes()
                runtime_hash = sha256(runtime_bytes)
                with Image.open(io.BytesIO(runtime_bytes)) as runtime_image:
                    runtime_image.verify()
                with Image.open(io.BytesIO(runtime_bytes)) as runtime_image:
                    dimensions = [runtime_image.width, runtime_image.height]
                if (runtime_bytes[:4] != b"RIFF" or runtime_bytes[8:12] != b"WEBP" or
                    asset.get("runtimeSha256") != runtime_hash or asset.get("runtimeSize") != dimensions):
                    raise ValueError(f"Runtime manifest is stale: {hero_id}/{kind}")
                continue

            source_bytes = source_path.read_bytes()
            source_hash = sha256(source_bytes)
            if asset.get("sourceSha256") and asset["sourceSha256"] != source_hash:
                raise ValueError(f"Source PNG hash mismatch: {hero_id}/{kind}")
            runtime_bytes, dimensions = render(source_bytes, edition, kind)
            runtime_hash = sha256(runtime_bytes)

            if not runtime_path.exists() or runtime_path.read_bytes() != runtime_bytes:
                runtime_path.write_bytes(runtime_bytes)
                changed += 1
            runtime_rel = runtime_path.relative_to(ROOT).as_posix()
            asset["sourceSha256"] = source_hash
            asset["runtimeSha256"] = runtime_hash
            asset["runtimeSize"] = dimensions
            provenance = asset.setdefault("provenance", {})
            provenance["sourceSha256"] = source_hash
            provenance["sourceSizeBytes"] = len(source_bytes)
            provenance["runtimePath"] = runtime_rel
            provenance["runtimeSizeBytes"] = len(runtime_bytes)
            provenance["runtimeSha256"] = runtime_hash
            provenance["runtimeDimensions"] = dimensions
            provenance["runtimeDerivative"] = (
                f"Pillow WebP quality={QUALITY} method={METHOD}; Lanczos bounded to "
                f"{POLICIES[edition][kind][0]}x{POLICIES[edition][kind][1]}"
            )

    if not check:
        manifest["runtimePolicy"] = {
            "format": "WebP",
            "quality": QUALITY,
            "method": METHOD,
            "resampling": "Lanczos",
            "bounds": {kind: list(bounds) for kind, bounds in POLICIES[edition].items()},
            "sourceMastersPreserved": True,
        }
        path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    else:
        expected_policy = {
            "format": "WebP",
            "quality": QUALITY,
            "method": METHOD,
            "resampling": "Lanczos",
            "bounds": {kind: list(bounds) for kind, bounds in POLICIES[edition].items()},
            "sourceMastersPreserved": True,
        }
        if manifest.get("runtimePolicy") != expected_policy:
            raise ValueError(f"{path.name} runtime policy is stale")
    return changed, total


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify current runtime derivatives and manifests")
    args = parser.parse_args()
    for edition, filename in (("v5", "hero_art_v5.json"), ("v6", "hero_art_v6.json")):
        changed, total = update_manifest(ART_DIR / filename, edition, args.check)
        print(f"{filename}: {total} runtime assets, {changed} files {'checked' if args.check else 'updated'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
