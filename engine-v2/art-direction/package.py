"""Create reversible native visual candidates from accepted R2. No gameplay modifications."""
import hashlib,json,shutil,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
SRC=Path(sys.argv[1]);OUT=Path(sys.argv[2]);D=json.loads((HERE/"directions.json").read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
original=(SRC/"index.html").read_bytes();assert sha(original)==D["indexSha256"]
receipt=json.loads((SRC/"media-receipt.json").read_text());assert len(receipt["assets"])==4445
for rel,row in receipt["assets"].items():assert sha((SRC/rel).read_bytes())==row["sha256"],rel
OUT.mkdir(parents=True,exist_ok=True);shutil.copytree(SRC/"nl-assets",OUT/"nl-assets",dirs_exist_ok=True);shutil.copytree(HERE/"art",OUT/"ad-art",dirs_exist_ok=True)
# Existing project-owned UI art, not reference-game pixels.
for name in ("corner-filigree.svg","title-plaque.svg","imperial-icons.svg"):
 p=HERE.parents[1]/"assets/ngoalong/ui/royal-crimson/asset-kit"/name
 assert p.is_file(),str(p);shutil.copy2(p,OUT/"ad-art"/name)
(OUT/"index.html").write_bytes(original)
common=(HERE/"common.css").read_bytes()
rows={}
for d in D["directions"]:
 k=d["id"];css=common+b"\n"+(HERE/(k+".css")).read_bytes()
 # Use native DOM. Stylesheet appended after other style elements at DOMContentLoaded.
 # Persistent HTML attribute for scoped styles, no event interception.
 hook=b'<script id="nl-ad-init">document.documentElement.dataset.nlAd='+json.dumps(k).encode()+b';</script>'
 style=b'<style id="nl-ad-style">'+css+b'</style>'
 assert original.count(b"</head>")==1
 result=original.replace(b"</head>",hook+style+b"</head>",1)
 assert result.replace(hook+style,b"",1)==original
 (OUT/(k+".html")).write_bytes(result);rows[k]={"sha256":sha(result),"presentationBytes":len(hook+style),"nativeSourceSha256":sha(original)}
(OUT/"direction-receipt.json").write_text(json.dumps({"source":D,"candidates":rows,"assetCount":4445,"gameplayChanged":False},ensure_ascii=False,indent=2))
print("ART_DIRECTION_PACK",json.dumps(rows))
