"""Studio-only pinned fonts, no replacement of production fonts.
Download only in CI, verify Git blob hash, coverage, and produce WOFF2 candidates.
Do not upload font binaries in evidence. Original licensing retained in workdir.
"""
import hashlib,json,unicodedata,urllib.request
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"font-audition";OUT.mkdir(exist_ok=True)
EVIDENCE=ROOT.parents[2]/"professional-evidence";EVIDENCE.mkdir(exist_ok=True)
PIN="ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9"
SOURCES=[
("Cormorant","cormorantgaramond","CormorantGaramond%5Bwght%5D.ttf","d992a83ce525c330fad3a19087746bcb2dc038ee","507d70f4565352dbfcf2dfc9b42eb092b57c0be8",{"wght":600}),
("NotoDisplay","notoserifdisplay","NotoSerifDisplay%5Bwdth%2Cwght%5D.ttf","aaf1b30b37be2a157879524a5b352a24a21ca0df","94d1bf7b52481343e2983fb7751e8b7abe1ea07b",{"wght":600,"wdth":100}),
("Bricolage","bricolagegrotesque","BricolageGrotesque%5Bopsz%2Cwdth%2Cwght%5D.ttf","9a4ca271ff84357bb8f8830ce71b85ea3571f731","a397658a5c4ab27c349964553b7caca61a4346f6",{"wght":600,"wdth":100,"opsz":16})]
def fetch(folder,name,blob):
    url=f"https://raw.githubusercontent.com/google/fonts/{PIN}/ofl/{folder}/{name}"
    with urllib.request.urlopen(url,timeout=40) as r: data=r.read()
    assert hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()==blob, name
    return data,url
# Vietnamese precomposed vowels, bases, decomposed marks, and digits.
required=set(ord(c) for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ĐđĂăÂâÊêÔôƠơƯư")
for c in "aăâeêioôơuưy":
    for x in ("","\u0300","\u0301","\u0303","\u0309","\u0323"):
        for s in (c,c.upper()):
            required.update(map(ord,unicodedata.normalize("NFC",s+x)))
required.update(map(ord,"\u0300\u0301\u0302\u0303\u0306\u0309\u031b\u0323"))
# Keep punctuation, Latin and combining marks; no CJK payload.
keep=set(range(0x20,0x250))|set(range(0x300,0x370))|set(range(0x1e00,0x1f00))|set(range(0x2000,0x2070))|{0x20ab,0x2212,0x2192,0x2713}
rows=[]
for family,folder,name,blob,license_blob,axes in SOURCES:
    data,url=fetch(folder,name,blob);license_text,_=fetch(folder,"OFL.txt",license_blob)
    assert b"SIL OPEN FONT LICENSE" in license_text.upper()
    src=OUT/(family+".ttf");src.write_bytes(data)
    (OUT/(family+"-OFL.txt")).write_bytes(license_text)
    font=TTFont(src)
    # Record actual full source coverage. Missing mandatory characters are a
    # candidate rejection, not an excuse for silent fallback.
    missing=sorted(required-set(font.getBestCmap()))
    if missing:
        rows.append({"family":family,"status":"REJECTED_MISSING_GLYPHS","missing":[hex(c) for c in missing],"source":url});continue
    font=instantiateVariableFont(font,axes,inplace=False)
    options=subset.Options();options.flavor="woff2";options.layout_features=["*"];options.name_IDs=["*"]
    sub=subset.Subsetter(options=options);sub.populate(unicodes=keep|required);sub.subset(font)
    # Avoid confusion with upstream font names for modified/subset instances.
    # Internal family name independent of CSS alias.
    for record in font["name"].names:
        if record.nameID in (1,4,6,16,21):
            record.string=("NL-Audition-"+family).encode(record.getEncoding(),errors="replace")
        elif record.nameID in (2,17,22):
            record.string="Regular".encode(record.getEncoding(),errors="replace")
    dest=OUT/(family+".woff2");font.flavor="woff2";font.save(dest)
    assert required<=set(TTFont(dest).getBestCmap())
    rows.append({"family":family,"status":"COVERAGE_PASS","source":url,"upstreamCommit":PIN,"gitBlob":blob,"sourceBytes":len(data),"sourceSha256":hashlib.sha256(data).hexdigest(),"licenseSha256":hashlib.sha256(license_text).hexdigest(),"woff2Bytes":dest.stat().st_size,"woff2Sha256":hashlib.sha256(dest.read_bytes()).hexdigest(),"axes":axes,"requiredCodepoints":len(required)})
receipt={"status":"STUDIO_AUDITION_ONLY","fonts":rows}
(OUT/"receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
(EVIDENCE/"font-audition-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt))
