"""Restore checksum-pinned Studio-only assets from repository binary chunks."""
from pathlib import Path
import hashlib,io,json,zipfile
ROOT=Path(__file__).resolve().parent
parts=sorted((ROOT/"component-source").glob("part*.bin"))
assert len(parts)==10
data=b"".join(p.read_bytes() for p in parts)
assert len(data)==3646288
assert hashlib.sha256(data).hexdigest()=="7d187bb004d0dd37d9597ed4497b40c1e54964dc773ed25c9df03d50b07b3d8d"
with zipfile.ZipFile(io.BytesIO(data)) as z:
    assert z.testzip() is None
    manifest=json.loads(z.read("component-kit/manifest.json"))
    expected={"component-kit/manifest.json"}
    for r in manifest["assets"]:
        if "runtime" not in r:continue
        path="component-kit/"+r["runtime"]
        assert hashlib.sha256(z.read(path)).hexdigest()==r["runtimeSha256"],path
        expected.add(path)
    for r in manifest["implementation"]:
        path="component-kit/"+r["file"]
        assert hashlib.sha256(z.read(path)).hexdigest()==r["sha256"],path
        expected.add(path)
    assert set(z.namelist())==expected
    for path in expected:
        assert Path(path).parent==Path("component-kit")
        dst=ROOT/path;dst.parent.mkdir(exist_ok=True);dst.write_bytes(z.read(path))
print("COMPONENT_KIT_VERIFIED",len(expected)-3,"runtime assets",len(data),"bytes")
