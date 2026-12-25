"""Exact V2-B delivery transformation, verified byte-preserving media paths."""
import base64, collections, hashlib, json, re, shutil, sys
from pathlib import Path
EXPECTED='1121176ab42c3c93b7b212d5a31b5d9775638ee4c5e135d462c36ba83f58839c'
NODE=re.compile(rb'<script id="nl-media-(\d+)" type="application/octet-stream">(.*?)</script>',re.S)
REF=re.compile(rb'document\.getElementById\("nl-media-(\d+)"\)\.textContent(?:\.slice\((\d+),(\d+)\))?')
URI=re.compile(rb'data:image/(webp|png);base64,([A-Za-z0-9+/=]+)')
SHA=lambda b:hashlib.sha256(b).hexdigest()
def image(raw):
 if raw[:4]==b'RIFF' and raw[8:12]==b'WEBP' and int.from_bytes(raw[4:8],'little')+8==len(raw):return 'webp'
 if raw.startswith(b'\x89PNG\r\n\x1a\n') and raw[-8:-4]==b'IEND':return 'png'
 return None
def package(src,dest):
 b=(src/'index.html').read_bytes();assert SHA(b)==EXPECTED
 dest.mkdir(parents=True,exist_ok=True);shutil.copytree(src/'nl-assets',dest/'nl-assets',dirs_exist_ok=True)
 baseline=json.loads((src/'media-receipt.json').read_text());assets=baseline['assets'].copy();assert len(assets)==1237
 for rel,r in assets.items():assert SHA((dest/rel).read_bytes())==r['sha256']
 counts=collections.Counter();new_paths=set()
 def external(raw,fmt):
  assert image(raw)==fmt
  h=SHA(raw);rel=f'./nl-assets/{h}.{fmt}';p=dest/rel
  if not p.exists():p.write_bytes(raw)
  assert SHA(p.read_bytes())==h
  assets[rel]={'sha256':h,'bytes':len(raw),'format':fmt};new_paths.add(rel)
  return rel.encode()
 nodes={int(m[1]):m for m in NODE.finditer(b)};refs=list(REF.finditer(b));assert len(nodes)==159 and len(refs)==3207 and b.count(b'nl-media-')==len(nodes)+len(refs)
 edits=[(m.start(),m.end(),b'') for m in nodes.values()]
 for m in refs:
  n=nodes[int(m[1])][2];a,z=(int(m[2]),int(m[3])) if m[2] else (0,len(n));assert 0<=a<z<=len(n)
  val=n[a:z];u=URI.fullmatch(val);raw=base64.b64decode(u[2] if u else val,validate=True);fmt=image(raw);assert fmt in ('png','webp')
  assert u or 96193365<=m.start()<=96197800
  if u:assert u[1].decode()==fmt
  edits.append((m.start(),m.end(),b'"'+external(raw,fmt)+b'"'));counts['mediaRefs']+=1
 out=[];cursor=0
 for a,z,v in sorted(edits):assert a>=cursor;out.extend([b[cursor:a],v]);cursor=z
 out.append(b[cursor:]);b=b''.join(out);assert b'nl-media-' not in b
 def direct(m):
  try:raw=base64.b64decode(m[2],validate=True)
  except ValueError:return m[0]
  if image(raw)!=m[1].decode():return m[0]
  counts['inlineUris']+=1;return external(raw,m[1].decode())
 b=URI.sub(direct,b)
 arr=re.compile(rb'\[\s*("data:image/webp;base64,[A-Za-z0-9+/=]*"\s*,?\s*(?:"[A-Za-z0-9+/=]+"\s*,?\s*)*)\]\.join\(""\)')
 def joined(m):
  val=b''.join(re.findall(rb'"([^"\n]*)"',m[1]));u=URI.fullmatch(val);assert u
  raw=base64.b64decode(u[2],validate=True);assert image(raw)=='webp';counts['joinedUris']+=1;return b'"'+external(raw,'webp')+b'"'
 b=arr.sub(joined,b)
 block=re.compile(rb'\x60(data:image/webp;base64,[A-Za-z0-9+/=\s]+)\x60\.replace\(/\\s\+/g,\'\'\)')
 def whitespace(m):
  u=URI.fullmatch(re.sub(rb'\s+',b'',m[1]));assert u
  raw=base64.b64decode(u[2],validate=True);assert image(raw)=='webp';counts['formattedUris']+=1;return b'"'+external(raw,'webp')+b'"'
 b=block.sub(whitespace,b)
 marker=b'<script type="module">'
 assert b.count(marker)>=1
 helper=b'''<script>window.__NL_R2_LOCAL_IMAGE__=(s,p='data:image/')=>{if(typeof s!=='string')return false;try{const u=new URL(s,document.baseURI),base=new URL('./nl-assets/',document.baseURI);if(u.origin!==base.origin||!u.href.startsWith(base.href))return false;const tail=u.href.slice(base.href.length),m=/^[0-9a-f]{64}\\.(webp|png|svg|jpeg)$/.exec(tail);return !!m&&(p==='data:image/'||p.startsWith('data:image/'+m[1]+';'));}catch(_){return false;}};window.__NL_R2_IS_IMAGE__=(s,p)=>typeof s==='string'&&(s.startsWith(p)||window.__NL_R2_LOCAL_IMAGE__(s,p));window.__NL_R2_RAW_IMAGE__=(s)=>window.__NL_R2_LOCAL_IMAGE__(s)?s:'data:image/webp;base64,'+s;</script>'''
 b=b.replace(marker,helper+marker,1)
 guard=re.compile(rb"\b([A-Za-z_$][\w$]*)\.startsWith\(('data:image/(?:webp;base64,)?')\)")
 b,n=guard.subn(rb'window.__NL_R2_IS_IMAGE__(\1,\2)',b);assert n==16,n
 old=rb'/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test('
 for name in [b'uri',b'src']:
  q=old+name+b')';assert b.count(q)==1;b=b.replace(q,b'('+q+b'||window.__NL_R2_LOCAL_IMAGE__('+name+b'))')
 q=b'''background-image:url("data:image/webp;base64,'+a.webp+'")''';assert b.count(q)==1
 b=b.replace(q,b'''background-image:url("'+window.__NL_R2_RAW_IMAGE__(a.webp)+'")''')
 q=rb'''bg.match(/url\(["']?(data:image\/[^"')]+)["']?\)/)?.[1]||'';''';assert b.count(q)==1
 b=b.replace(q,rb'''bg.match(/url\(["']?([^"')]+)["']?\)/)?.[1]||'';if(cityFallback&&!window.__NL_R2_IS_IMAGE__(cityFallback,'data:image/'))cityFallback='';''')
 patch=(Path(__file__).with_name('lifecycle.js')).read_bytes();anchor=b'if(window.__P2_ENABLE_QA__)window.__NL_ART_D2_QA__=Object.freeze({';assert b.count(anchor)==1
 b=b.replace(anchor,patch+b'\n'+anchor)
 def once(old,new):
  nonlocal b
  assert b.count(old)==1,old;b=b.replace(old,new)
 once(b'const pendingImageSources=new WeakMap();',b'const pendingImageSources=new WeakMap();\nconst r2DirectUse=new Map(),r2OriginalUse=new Map(),r2AtlasUse=new Map();\nlet r2Evictions=0,r2LastBattle=performance.now();\nfunction r2Touch(map,key){map.set(key,performance.now());}')
 once(b'let images=directCombatMasterCache.get(sid);',b'r2Touch(r2DirectUse,sid);let images=directCombatMasterCache.get(sid);')
 once(b'function originalImageSet(model){\n  const sid=String(model.sourceId);',b'function originalImageSet(model){\n  const sid=String(model.sourceId);r2Touch(r2OriginalUse,sid);')
 once(b'if(validatedOriginalModels.has(m))return true;',b'if(originalImages.has(String(m.sourceId))&&validatedOriginalModels.has(m)){r2Touch(r2OriginalUse,String(m.sourceId));return true;}')
 once(b'function atlasImage(id,atlas){\n if(!atlas)return null;',b'function atlasImage(id,atlas){\n if(!atlas)return null;r2Touch(r2AtlasUse,id);')
 (dest/'index.html').write_bytes(b)
 shutil.copy2(src/'serve.py',dest/'serve.py')
 receipt={'classification':'R2_LOSSLESS_MEDIA_AND_COLD_CACHE_CANDIDATE','inputSha256':EXPECTED,'outputSha256':SHA(b),'inputBytes':baseline['indexBytes'],'indexBytes':len(b),'assets':assets,'uniqueAssets':len(assets),'externalBytes':sum(r['bytes'] for r in assets.values()),'newReferencedAssets':len(new_paths),'counts':dict(counts),'activeBattleEviction':False}
 (dest/'media-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps({k:v for k,v in receipt.items() if k!='assets'}))
if __name__=='__main__':package(Path(sys.argv[1]),Path(sys.argv[2]))
