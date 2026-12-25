"""Scoped lossless externalization of canonical D2 images and sourceAudio.
Only exact audited reference shapes. Repack retained media slices, no gameplay edits.
"""
import base64, hashlib, json, re, sys
from pathlib import Path
from collections import defaultdict, Counter

def sha(b):return hashlib.sha256(b).hexdigest()
NODE=re.compile(rb'<script id="nl-media-(\d+)" type="application/octet-stream">(.*?)</script>',re.S)
REF=re.compile(rb'document\.getElementById\("nl-media-(\d+)"\)\.textContent(?:\.slice\((\d+),(\d+)\))?')
def classify(raw):
    if raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':return 'webp'
    if raw.startswith(b'\x89PNG\r\n\x1a\n'):return 'png'
    if raw.lstrip().startswith((b'<svg',b'<?xml')):return 'svg'
    if raw.startswith(b'RIFF') and raw[8:12]==b'WAVE':return 'wav'
    if raw.startswith(b'OggS'):return 'ogg'
    if raw.startswith(b'ID3') or raw.startswith(b'\xff\xfb'):return 'mp3'
    return None

def package(src,dest):
    b=src.read_bytes(); dest.mkdir(parents=True,exist_ok=True); (dest/'nl-assets').mkdir(exist_ok=True)
    nodes={int(m[1]):m for m in NODE.finditer(b)}; refs=list(REF.finditer(b))
    assert b.count(b'nl-media-')==len(nodes)+len(refs),'unhandled media reference'
    d2s=b.index(b'const pendingImageSources=');d2e=b.index(b'// === END NL-ART-D2-V1 ===',d2s)
    auds=b.index(b'const sourceAudio=');aude=b.index(b', activeAudio=new Set()',auds)
    replacements=[]; retained=defaultdict(list); changed=set(); rows={}; types=Counter(); nref=0
    for m in refs:
        i=int(m[1]); node=nodes[i]; start=int(m[2]) if m[2] else 0; end=int(m[3]) if m[3] else len(node[2]); assert 0<=start<end<=len(node[2]);
        s=node[2][start:end]; d2=d2s<=m.start()<d2e; audio=auds<=m.start()<aude
        if (d2 or audio):
            try: raw=base64.b64decode(s.split(b',',1)[1] if audio and s.startswith(b'data:audio/') else s,validate=True)
            except (ValueError,IndexError):raw=b''
            ext=classify(raw)
            if ext in (('png','webp','svg') if d2 else ('wav','ogg','mp3')):
                digest=sha(raw); path=f'./nl-assets/{digest}.{ext}'; p=dest/path
                if not p.exists():p.write_bytes(raw)
                assert sha(p.read_bytes())==digest
                rows[path]={'sha256':digest,'bytes':len(raw),'format':ext}; types[ext]+=1;nref+=1;changed.add(i)
                # D2 raw image consumers still prepend their data URI prefix; the exact
                # resolver below strips it only for our content-addressed relative path.
                replacements.append((m.start(),m.end(),json.dumps(path).encode()));continue
        retained[i].append((m,start,end))
    for i in changed:
        node=nodes[i]; parts=[];ranges={};offset=0
        for m,start,end in retained[i]:
            key=(start,end)
            if key not in ranges:
                parts.append(node[2][start:end]);ranges[key]=(offset,offset+end-start);offset+=end-start
            a,z=ranges[key];new=f'document.getElementById("nl-media-{i}").textContent.slice({a},{z})'.encode()
            replacements.append((m.start(),m.end(),new))
        tag=b'' if not parts else f'<script id="nl-media-{i}" type="application/octet-stream">'.encode()+b''.join(parts)+b'</script>'
        replacements.append((node.start(),node.end(),tag))
    edits=[(b'function deferredImage(src){\n const im=new Image();',b'function nlV2MediaURI(src){return src.replace(/^data:image\\/[^;]+;base64,(\\.\\/nl-assets\\/[0-9a-f]{64}\\.(?:png|webp|svg))$/,"$1");}\nfunction deferredImage(src){\n src=nlV2MediaURI(src);\n const im=new Image();'),(b"src:'data:image/png;base64,'+m.frames.idle_00,",b"src:nlV2MediaURI('data:image/png;base64,'+m.frames.idle_00),"),(b"src:'data:image/'+(m.format==='webp'?'webp':'png')+';base64,'+m.frames.idle_00,",b"src:nlV2MediaURI('data:image/'+(m.format==='webp'?'webp':'png')+';base64,'+m.frames.idle_00),")]
    for old,new in edits:
        assert b.count(old)==1,old;i=b.index(old);replacements.append((i,i+len(old),new))
    # Retain source byte identity: the only changes are non-overlapping recorded spans.
    out=[]; cursor=0
    for a,z,new in sorted(replacements):
        assert a>=cursor,(a,cursor);out.extend([b[cursor:a],new]);cursor=z
    out.append(b[cursor:]);packed=b''.join(out);(dest/'index.html').write_bytes(packed)
    assert nref and len(packed)<len(b)
    receipt={'classification':'SCOPED_LOSSLESS_MEDIA_EXTERNALIZATION_NOT_FULL_ENGINE','inputSha256':sha(b),'outputSha256':sha(packed),'inputBytes':len(b),'indexBytes':len(packed),'externalReferences':nref,'uniqueAssets':len(rows),'externalBytes':sum(r['bytes'] for r in rows.values()),'types':dict(types),'mediaNodesTouched':len(changed),'assets':rows}
    (dest/'media-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps({k:v for k,v in receipt.items() if k!='assets'}))
if __name__=='__main__':package(Path(sys.argv[1]),Path(sys.argv[2]))
