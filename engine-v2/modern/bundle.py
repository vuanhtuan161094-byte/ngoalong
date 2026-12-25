"""Reversible packaging experiment, only large attribute-free classic scripts."""
import hashlib,json,re,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
pattern=re.compile(rb'(<script(?:\s+type=["\']text/javascript["\'])?\s*>)(.*?)(</script\s*>)',re.I|re.S)
def package(src,dest):
    raw=src.read_bytes();dest.mkdir(parents=True,exist_ok=True); (dest/"chunks").mkdir(exist_ok=True)
    rows=[]; originals=[]
    def replace(m):
        body=m[2]
        if len(body)<1024*1024 or any(x in body for x in (b"currentScript",b"document.write",b"document.writeln",b"import.meta",b"sourceURL=",b"sourceMappingURL=")):
            return m[0]
        h=sha(body); path=f"chunks/{h}.js"; (dest/path).write_bytes(body)
        tag=f'<script src="{path}"></script>'.encode()
        # Replace only this exact script, preserve body and original tag bytes.
        originals.append((tag,m[1],m[3],path))
        rows.append({"path":path,"bytes":len(body),"sha256":h})
        return tag
    # Regex only matches attribute-free or explicit classic script opening; to
    # avoid matching a script-shaped literal inside another script, scan every
    # HTML script raw-text region first, then apply the strict opening rule.
    all_scripts=re.compile(rb'<script(?=[\s>])[^>]*>.*?</script\s*>',re.I|re.S)
    def scan(m):
        match=pattern.fullmatch(m[0])
        return replace(match) if match else m[0]
    packed=all_scripts.sub(scan,raw)
    # Verify exact reversible byte stream without repeated giant string copies.
    it=iter(originals)
    def restore(m):
        tag,opening,closing,path=next(it)
        assert m[0]==tag
        return opening+(dest/path).read_bytes()+closing
    restored=re.sub(rb'<script src="chunks/[0-9a-f]{64}\.js"></script>',restore,packed)
    assert restored==raw
    assert next(it,None) is None
    (dest/"index.html").write_bytes(packed)
    receipt={"classification":"LOSSLESS_SCRIPT_DELIVERY_EXPERIMENT","inputSha256":sha(raw),"inputBytes":len(raw),"indexSha256":sha(packed),"indexBytes":len(packed),"uniqueChunkBytes":sum(p.stat().st_size for p in (dest/"chunks").glob("*.js")),"scripts":rows,"reversible":True}
    (dest/"bundle-receipt.json").write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt))
if __name__=="__main__":package(Path(sys.argv[1]),Path(sys.argv[2]))
