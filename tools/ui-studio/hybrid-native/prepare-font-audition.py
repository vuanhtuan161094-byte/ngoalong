"""Studio-only pinned fonts, no replacement of production fonts.
Download only in CI, verify Git blob hash, coverage, and produce WOFF2 candidates.
Do not upload font binaries in evidence. Original licensing retained in workdir.
"""
import base64,hashlib,json,mmap,re,sys,time,unicodedata,urllib.request,urllib.error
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
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url,timeout=40) as r: data=r.read()
            break
        except (urllib.error.URLError,TimeoutError):
            if attempt==3:raise
            time.sleep(2**attempt)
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
# Use exact previously verified production WOFF2 bytes whenever available.
# A cache hit alone is not proof; validate pinned hashes, license and cmap.
PRODUCTION={
"NotoDisplay":{"family":"NotoDisplay","status":"COVERAGE_PASS","source":"https://raw.githubusercontent.com/google/fonts/"+PIN+"/ofl/notoserifdisplay/NotoSerifDisplay%5Bwdth%2Cwght%5D.ttf","upstreamCommit":PIN,"gitBlob":"aaf1b30b37be2a157879524a5b352a24a21ca0df","sourceBytes":1835176,"sourceSha256":"4b661adcf6a5d38bf5befdc4d976e8a7238a4aeb57e62c1c1a67775380a09df9","licenseSha256":"5e0da210fb04058a8c0087985d2d456b931c2579811a49655721d3cf0c36b6d6","woff2Bytes":46812,"woff2Sha256":"dec5aeb73f354891afebbb31554af655bcb766a171a5817b346e4035daf3ed5e","axes":{"wght":600,"wdth":100},"requiredCodepoints":204},
"Cormorant":{"family":"Cormorant","status":"COVERAGE_PASS","source":"https://raw.githubusercontent.com/google/fonts/"+PIN+"/ofl/cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf","upstreamCommit":PIN,"gitBlob":"d992a83ce525c330fad3a19087746bcb2dc038ee","sourceBytes":1195560,"sourceSha256":"b20b7d9626dd956b2c5e558692ad328b1f19e3275e2782db4fa07670d83f35e0","licenseSha256":"60700d351cac4650c51f3f9db318d2a420f8b45052dba2715eb5fec41f0f6956","woff2Bytes":73400,"woff2Sha256":"0eeda526ff8c7173d09e462823798322362cf38c30f896a0221487bee0bbfbda","axes":{"wght":600},"requiredCodepoints":204}}
production="--production" in sys.argv
retained=Path("retained-font-source/ad-web/NGOALONG-ONE.html")
def sha(b):return hashlib.sha256(b).hexdigest()
def production_cached():
    if not production:return False
    for family,row in PRODUCTION.items():
        dest=OUT/(family+".woff2")
        if not dest.is_file() or sha(dest.read_bytes())!=row["woff2Sha256"]:return False
    return True
def production_restore():
    if not production or not retained.is_file():return False
    h=hashlib.sha256()
    with retained.open("rb") as f:
        for block in iter(lambda:f.read(4*1024*1024),b""):h.update(block)
    assert h.hexdigest()=="07702e4701e8f2f16e02d24b07c4b06ca6c23e6c91fd776cc0da1b522ad57c2e"
    with retained.open("rb") as f,mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as raw:
        for family,row in PRODUCTION.items():
            matches=list(re.finditer(rb'@font-face\{font-family:'+family.encode()+rb';src:url\(data:font/woff2;base64,([A-Za-z0-9+/=]+)\)',raw))
            assert len(matches)==1,family
            data=base64.b64decode(matches[0].group(1),validate=True)
            assert len(data)==row["woff2Bytes"] and sha(data)==row["woff2Sha256"],family
            (OUT/(family+".woff2")).write_bytes(data)
    return True
rows=[]
reuse=production_cached() or production_restore()
if reuse:
    for family,row in PRODUCTION.items():
        license_text=(ROOT/"font-licenses"/(family+"-OFL.txt")).read_bytes()
        assert sha(license_text)==row["licenseSha256"],family
        assert required<=set(TTFont(OUT/(family+".woff2")).getBestCmap()),family
        (OUT/(family+"-OFL.txt")).write_bytes(license_text)
        rows.append({**row,"recovery":"VERIFIED_PRODUCTION_CACHE_OR_ONE_HTML","productionSourceSha256":"07702e4701e8f2f16e02d24b07c4b06ca6c23e6c91fd776cc0da1b522ad57c2e"})
for family,folder,name,blob,license_blob,axes in ([] if reuse else [s for s in SOURCES if not production or s[0] in PRODUCTION]):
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
