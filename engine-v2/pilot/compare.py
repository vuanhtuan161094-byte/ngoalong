import json,sys
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
p=Path(sys.argv[1]); t=json.loads((p/"trace.json").read_text())
ref=Image.open(p/"canvas-layer.png").convert("RGB")
results={}
for name in ["pixi","macroquad"]:
    f=p/f"{name}-layer.png"
    if not f.exists():results[name]={"status":"MISSING"};continue
    im=Image.open(f).convert("RGB")
    if im.size!=ref.size:results[name]={"status":"SIZE_MISMATCH","actual":im.size,"expected":ref.size};continue
    diff=ImageChops.difference(ref,im);diff.save(p/f"{name}-diff.png")
    results[name]={"status":"MEASURED_NOT_ACCEPTED","meanAbsoluteRgb":ImageStat.Stat(diff).mean,"rmsRgb":ImageStat.Stat(diff).rms}
report={"classification":t["classification"],"sourceDraws":sum(f["stats"]["drawImage"] for f in t["frames"]),"replayedDraws":sum(len(f["commands"]) for f in t["frames"]),"skipped":[f["skipped"] for f in t["frames"]],"visual":results,"engineWinner":None}
(p/"comparison.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
