"""Reconstruct two native presentation screens, retaining immutable R2 assets.
AD2 variants are preserved as historical sources, not re-rendered.
"""
import base64,hashlib,json,re,shutil,sys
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
# Use the existing Studio token definition, not a second palette.
studio=HERE.parents[1]/"tools/ui-studio/hybrid-native"
token_source=(studio/"ui-system.css").read_text()
match=re.search(r'#professional-lab\s*\{([^}]+)\}',token_source)
assert match and "--ui-number:" in match.group(1)
font_rows=json.loads((studio/"font-audition/receipt.json").read_text())["fonts"]
font_css=[]
selected_fonts=[]
for family in ("NotoDisplay","Bricolage"):
    row=next(r for r in font_rows if r["family"]==family and r["status"]=="COVERAGE_PASS")
    data=(studio/"font-audition"/(family+".woff2")).read_bytes()
    assert sha(data)==row["woff2Sha256"]
    font_css.append('@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base64.b64encode(data).decode()+') format("woff2");font-weight:600;font-display:swap}')
    selected_fonts.append(row)
css=("\n".join(font_css)+":root{"+match.group(1)+"}\n").encode()+(HERE/"professional/system.css").read_bytes()
style=b'<style id="nl-professional-style">'+css+b'</style>'
# R1 diagnosis: the main module also injects an extensive native stylesheet.
# Compile that exact JSON string, not the enclosing gameplay module. The
# dynamic city-art template has two geometry declarations for this root.
# Keep every unowned rule and prove the original complete HTML by inversion.
def compile_literal(blob, style_id):
    marker=("style.id='"+style_id+"';style.textContent=").encode()
    assert blob.count(marker)==1,style_id
    at=blob.index(marker)+len(marker)
    assert blob[at:at+1]==b'"',style_id
    value,length=json.JSONDecoder().raw_decode(blob[at:].decode("utf-8"))
    old=blob[at:at+len(blob[at:].decode("utf-8")[:length].encode("utf-8"))]
    rebuilt,counts=rewrite_css(value)
    new=json.dumps(rebuilt,ensure_ascii=True).encode("ascii")
    edits.append((old,new))
    metrics.append({"style":style_id,"origin":"native dynamic literal","originalSha":sha(old),"newSha":sha(new),**counts})
    return blob[:at]+new+blob[at+len(old):]
result=head+style+sep+body
result=compile_literal(result,"nlh-system-style")
result=compile_literal(result,"nl-player-guide-style")
for old,new in (
    (b'#app #view .nl-city-map-root{grid-template-columns:minmax(0,1fr)!important}',
     b'#app #view .nl-city-map-root:not(:where([data-nl-v3-own~="geometry"])){grid-template-columns:minmax(0,1fr)!important}'),
    (b'#app #view>.grid-2:has(.city-visual){grid-template-columns:minmax(0,1fr)!important;align-items:start}',
     b'#app #view>.grid-2:has(.city-visual):not(:where([data-nl-v3-own~="geometry"])){grid-template-columns:minmax(0,1fr)!important;align-items:start}'),
):
    assert result.count(old)==1,old
    result=result.replace(old,new,1);edits.append((old,new))
metrics.append({"style":"native city-art template","geometry":2,"origin":"exact scoped selectors"})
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
# Also paint real battle shell when its existing render callback runs.
# mount is already initialized by the time scheduled callbacks execute.
battle_anchor=b"root.querySelectorAll('.nl-battle-hero-tile').forEach(b=>b.dataset.rcComponent='battle-commander');"
assert new_module.count(battle_anchor)==1
new_module=new_module.replace(battle_anchor,battle_anchor+b"nlPremiumSkin.paintBattle(root);",1)
result=result[:start]+new_module+result[end:]
# R7: repair the native hero overview's display-only enhancement offset.
# Inventory labels use lv-1. Exact guarded replacement, reversible with the
# existing edits ledger; no item state, costs, bonus or transaction changes.
old=b"level=item?Math.max(1,Number(item.lv)||1):0;return {slot,label,item,base,art,name,level};"
new=b"level=item?Math.max(0,(Number(item.lv)||1)-1):0;return {slot,label,item,base,art,name,level};"
assert result.count(old)==1,"native hero enhancement label anchor"
result=result.replace(old,new,1);edits.append((old,new))
# Exact inverse proves only scoped CSS, presentation hooks and the one display
# expression were modified. Original gameplay logic and asset bytes intact.
restored=result.replace(new_module,module,1).replace(style,b'',1)
for old,new in reversed(edits):
    assert restored.count(new)==1
    restored=restored.replace(new,old,1)
assert restored==original
(OUT/"professional.html").write_bytes(result)
(OUT/"direction-receipt.json").write_text(json.dumps({"sourceArtifact":17819198141,"priorAD2Artifact":17833014431,"nativeSourceSha256":sha(original),"candidateSha256":sha(result),"presentationBytesDelta":len(result)-len(original),"legacyPropertyExclusions":metrics,"assetCount":4445,"semanticTokenSourceSha256":sha(token_source.encode()),"fontAudition":selected_fonts,"exactInverse":True,"gameplayChanged":False,"visualStatus":"OPEN"},ensure_ascii=False,indent=2))
print("PROFESSIONAL_OWNERSHIP_PACK",len(result)-len(original),metrics)
