"""Use exact accepted R2 Web package; do not modify native P2 or inject QA in APK."""
import ast,hashlib,json,shutil,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
E=(ROOT/"android-evidence")
WEB=E/"web"
DEST=ROOT/"engine-v2/modern/android/www"
EXPECTED="81dd707ed989ecee43d5d63e0011ffd0ced6fc161943c3df3ae11074803d930a"
def sha(p):
    with p.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def verify(p,receipt):
    assert sha(p/"index.html")==EXPECTED
    assets=receipt["assets"]
    assert len(assets)==4445
    expected=set()
    for rel,r in assets.items():
        f=Path(rel)
        assert not f.is_absolute() and ".." not in f.parts and f.parts[0]=="nl-assets",rel
        target=p/f
        assert target.is_file() and sha(target)==r["sha256"] and target.stat().st_size==r["bytes"],rel
        expected.add(f.as_posix())
    assert {x.relative_to(p).as_posix() for x in (p/"nl-assets").rglob("*") if x.is_file()}==expected
receipt=json.loads((WEB/"media-receipt.json").read_text())
assert receipt["outputSha256"]==EXPECTED and receipt["inputSha256"]=="1121176ab42c3c93b7b212d5a31b5d9775638ee4c5e135d462c36ba83f58839c"
r=json.loads((E/"r2-results.json").read_text());assert r["r1"]["status"]==r["r2"]["status"]=="PASS"
comparison=json.loads((E/"r2-comparison.json").read_text());assert comparison["memoryImproved"] and comparison["candidatePss"]<comparison["baselinePss"]
assert r["r2"]["variantIndexSha256"]==EXPECTED and not r["r2"]["pageErrors"] and not r["r2"]["assetErrors"]
verify(WEB,receipt)
if len(sys.argv)>1 and sys.argv[1]=="verify-apk":
    apk=Path(sys.argv[2])
    with zipfile.ZipFile(apk) as z:
        assert z.testzip() is None
        expected_assets={"assets/public/"+Path(x).as_posix() for x in receipt["assets"]}
        assert {x for x in z.namelist() if x.startswith("assets/public/nl-assets/") and not x.endswith("/")}==expected_assets
        for rel,expected in [("index.html",EXPECTED),*((x,v["sha256"]) for x,v in receipt["assets"].items())]:
            assert hashlib.sha256(z.read("assets/public/"+Path(rel).as_posix())).hexdigest()==expected,rel
    print("APK_PACKAGED_INPUT_PASS",json.dumps({"indexSha256":EXPECTED,"assets":4445,"apkSha256":sha(apk),"apkBytes":apk.stat().st_size}))
else:
    DEST.mkdir(parents=True,exist_ok=True)
    shutil.copy2(WEB/"index.html",DEST/"index.html")
    shutil.copytree(WEB/"nl-assets",DEST/"nl-assets",dirs_exist_ok=True)
    verify(DEST,receipt)
    # Extract existing real native battle fixture only for CDP outside APK.
    fn=next(n for n in ast.parse((ROOT/"qa/nl_player_guide_browser.py").read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="open_combat_5v5")
    fixture=next(n.args[0].value for n in ast.walk(fn) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=="evaluate" and n.args and isinstance(n.args[0],ast.Constant))
    (E/"fixture.js").write_text(fixture)
    print("STREAM_INPUT_PASS",json.dumps({"indexSha256":EXPECTED,"assets":4445,"sourceArtifact":17819198141}))
