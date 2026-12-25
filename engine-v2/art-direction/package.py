"""Reconstruct two native presentation screens, retaining immutable R2 assets.
AD2 variants are preserved as historical sources, not re-rendered.
"""
import hashlib,json,re,shutil,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/"professional"))
from ownership import rewrite_css,selftest
selftest()
SRC=Path(sys.argv[1]);OUT=Path(sys.argv[2]);D=json.loads((HERE/"directions.json").read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
original=(SRC/"index.html").read_bytes();assert sha(original)==D["indexSha256"]
receipt=json.loads((SRC/"media-receipt.json").read_text());assert len(receipt["assets"])==4445
for rel,row in receipt["assets"].items():assert sha((SRC/rel).read_bytes())==row["sha256"],rel
OUT.mkdir(parents=True,exist_ok=True)
shutil.copytree(SRC/"nl-assets",OUT/"nl-assets",dirs_exist_ok=True)
shutil.copytree(HERE/"professional/art",OUT/"ad-art",dirs_exist_ok=True)
(OUT/"index.html").write_bytes(original)
head,sep,body=original.partition(b"</head>");assert sep
edits=[];metrics=[]
def edit_style(m):
    old=m.group(0);opening=m.group(1);text=m.group(2)
    if b'nl-boot-style' in opening:return old
    css,counts=rewrite_css(text.decode("utf-8"))
    new=opening+css.encode()+b"</style>"
    if old!=new:edits.append((old,new));metrics.append({"style":opening.decode(),"originalSha":sha(old),"newSha":sha(new),**counts})
    return new
# Only static HEAD styles, not style-shaped strings in JS.
head=re.sub(rb'(<style\b[^>]*>)(.*?)</style>',edit_style,head,flags=re.S)
css=(HERE/"professional/system.css").read_bytes()
style=b'<style id="nl-professional-style">'+css+b'</style>'
result=head+style+sep+body
# Hook into native composition, not a new UI observer. Patch only the
# existing presentation module and no gameplay script.
start=result.index(b'<script id="nl-royal-presentation-v3-script"')
end=result.index(b'</script>',start)
module=result[start:end]
anchor=b' function measuredGuide(){'
assert module.count(anchor)==1
new_module=module.replace(anchor,(HERE/"professional/mount.js").read_bytes()+b'\n'+anchor,1)
anchor2=b'battleLayout();measuredGuide();cleanPlayerCopy();'
assert new_module.count(anchor2)==1
new_module=new_module.replace(anchor2,anchor2+b'nlPremiumSkin.mount();',1)
result=result[:start]+new_module+result[end:]
# Exact inverse proves only scoped CSS compilation and presentation module
# hook were modified. Original gameplay scripts and 4445 asset bytes intact.
restored=result.replace(new_module,module,1).replace(style,b'',1)
for old,new in reversed(edits):
    assert restored.count(new)==1
    restored=restored.replace(new,old,1)
assert restored==original
(OUT/"professional.html").write_bytes(result)
(OUT/"direction-receipt.json").write_text(json.dumps({"sourceArtifact":17819198141,"priorAD2Artifact":17833014431,"nativeSourceSha256":sha(original),"candidateSha256":sha(result),"presentationBytesDelta":len(result)-len(original),"legacyPropertyExclusions":metrics,"assetCount":4445,"exactInverse":True,"gameplayChanged":False,"visualStatus":"OPEN"},ensure_ascii=False,indent=2))
print("PROFESSIONAL_OWNERSHIP_PACK",len(result)-len(original),metrics)
