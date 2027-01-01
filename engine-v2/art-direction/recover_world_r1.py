"""Recover only the approved world presentation delta from accepted R3.

The historical R2 build artifact is absent. This is a narrow fail-closed
release recovery, not a new engine or an alternate gameplay build.
"""
import difflib
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

BASE = "7b0ddf031bc79d85882b7158f03650517c0e534b"
WORLD = "34d34108e2cd06d959e01825e096155bbdf2d59b"
SRC = Path("retained-r3")
EVIDENCE = Path("retained-r3-evidence")
OUT = Path("ad-web")
def sha(data): return hashlib.sha256(data).hexdigest()
def read_json(path): return json.loads(path.read_text(encoding="utf-8-sig"))
def git(*args): return subprocess.check_output(["git", *args])
def source(commit,path): return git("show",f"{commit}:{path}")
paths = ["engine-v2/art-direction/professional/system.css",
         "engine-v2/art-direction/professional/mount.js"]
expected_changes = set(paths+["engine-v2/art-direction/capture.py"])
assert set(git("diff","--name-only",BASE,WORLD).decode().splitlines()) == expected_changes
HEAD = git("rev-parse","HEAD").decode().strip()
allowed = expected_changes | {"engine-v2/art-direction/recover_world_r1.py",".github/workflows/ngoalong-art-direction.yml"}
assert set(git("diff","--name-only",BASE,HEAD).decode().splitlines()) <= allowed
assert Path(paths[1]).read_bytes() == source(WORLD,paths[1])
for p in expected_changes:
    assert Path(p).read_bytes() == source(HEAD,p),p
original = (SRC/"index.html").read_bytes()
delivery = read_json(SRC/"runtime/delivery.json")
direction = read_json(SRC/"runtime/direction-receipt.json")
windows = read_json(Path("retained-r3-windows/windows-launcher-receipt.json"))
assert windows["status"] == "PASS"
assert sha(original) == delivery["htmlSha256"] == direction["candidateSha256"] == windows["htmlSha256"]
assert sha((SRC/"CHƠI GAME.exe").read_bytes()) == delivery["launcherSha256"] == windows["launcherSha256"]
assert delivery["origin"] == windows["origin"] == "http://127.0.0.1:18765"
# All assets are content-addressed. Retain every byte from accepted R3.
assets = sorted((SRC/"nl-assets").glob("*"))
assert len(assets) == delivery["assetFiles"] == 4445
for p in assets:
    assert p.is_file() and sha(p.read_bytes()) == p.stem,p
OUT.mkdir(exist_ok=True)
for name in ("nl-assets","ad-art"):
    shutil.copytree(SRC/name,OUT/name,dirs_exist_ok=True)
# No gameplay scripts are recompiled. Apply the exact reviewed source diff
# to its injected professional style/module. Unchanged code is byte-identical.
candidate = original
edits = []
for path in paths:
    old = source(BASE,path).splitlines(keepends=True)
    new = source(HEAD,path).splitlines(keepends=True)
    for group in difflib.SequenceMatcher(None,old,new,autojunk=False).get_grouped_opcodes(4):
        before = b"".join(old[group[0][1]:group[-1][2]])
        after = b"".join(new[group[0][3]:group[-1][4]])
        assert before and after and before!=after
        assert candidate.count(before)==1, (path,before[:160],candidate.count(before))
        candidate=candidate.replace(before,after,1)
        edits.append((path,before,after))
inverse=candidate
for path,before,after in reversed(edits):
    assert inverse.count(after)==1,path
    inverse=inverse.replace(after,before,1)
assert inverse==original
(OUT/"professional.html").write_bytes(candidate)
assert candidate!=original
# Preserve prior source census as historical baseline, not a regenerated scan.
census=list(EVIDENCE.rglob("presentation-source-census.json"))
assert len(census)==1,census
shutil.copy2(census[0],OUT/"presentation-source-census.json")
direction.update({"candidateSha256":sha(candidate),"visualStatus":"OPEN",
    "recovery":{"mode":"EXACT_R3_PRESENTATION_DELTA","baseCommit":BASE,
    "worldCommit":WORLD,"releaseCommit":HEAD,"baseRun":52960994951,"basePlayerArtifact":18328755694,
    "baseHtmlSha256":sha(original),"retainedLauncherSha256":delivery["launcherSha256"],
    "assetCount":len(assets),"exactInverseToAcceptedR3":True,
    "gameplayDelta":False,"sourceCensus":"R3 historical baseline",
    "edits":[{"path":path,"beforeSha256":sha(before),"afterSha256":sha(after)} for path,before,after in edits]}})
(OUT/"direction-receipt.json").write_text(json.dumps(direction,ensure_ascii=False,indent=2))
print("WORLD_R1_EXACT_RECOVERY",json.dumps(direction["recovery"]),flush=True)
