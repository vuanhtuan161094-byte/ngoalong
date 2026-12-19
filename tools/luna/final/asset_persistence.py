"""Harness V3 asset persistence: committed bytes before build; evidence before closure.

No network, new renderer, or historical-asset regeneration. Git is the durable
authority; existing missing masters remain debt, not implicit acceptance.
"""
import hashlib
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

LEDGER="docs/art/troop_sprite_recovery_20261214.json"
BATCH_DIR="docs/art/asset-persistence"
HEX=re.compile(r"^[0-9a-f]{64}$")
SHA=re.compile(r"^[0-9a-f]{40}$")
ART_ROOTS=("assets/","source_archive/")
TEXT_SUFFIXES={".md",".txt",".py",".js",".ts",".css",".html",".yaml",".yml",".sh"}
def git(root,*args):
    return subprocess.run(["git","-C",str(root),*args],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE).stdout
def sha(data):
    return hashlib.sha256(data).hexdigest()
def committed(root,rel,ref="HEAD"):
    if not isinstance(rel,str) or not rel or Path(rel).is_absolute() or ".." in Path(rel).parts or "\\" in rel:
        raise ValueError("invalid repository path")
    p=root/rel
    if p.is_symlink() or not p.is_file() or not p.resolve().is_relative_to(root.resolve()):
        raise ValueError("missing or unsafe durable file: "+rel)
    raw=p.read_bytes()
    if not raw or raw.startswith(b"version https://git-lfs.github.com/spec/v1"):
        raise ValueError("empty or LFS pointer, not original bytes: "+rel)
    if git(root,"cat-file","blob",ref+":"+rel)!=raw:
        raise ValueError("local bytes not committed at "+ref+": "+rel)
    return raw
def verify_file(root,entry,prefixes=None):
    path=entry["path"]
    if prefixes and not path.startswith(prefixes):
        raise ValueError("wrong storage scope: "+path)
    raw=committed(root,path)
    if not HEX.fullmatch(str(entry.get("sha256",""))) or sha(raw)!=entry["sha256"]:
        raise ValueError("SHA256 mismatch: "+path)
    return raw

def verify_batch(root,batch,closure=False):
    """Verify actual committed bytes, explicit binding, and durable runtime evidence."""
    errors=[]; covered=set()
    if batch.get("schema")!=1 or not batch.get("batch_id") or batch.get("stage") not in ("admitted","accepted"):
        return {"pass":False,"errors":["invalid asset batch schema/stage"],"covered":[]}
    items=batch.get("assets",[])
    if not isinstance(items,list) or not items:
        return {"pass":False,"errors":["empty asset batch"],"covered":[]}
    ids=set()
    for row in items:
        try:
            ident=row["id"]
            if not isinstance(ident,str) or not ident or ident in ids:
                raise ValueError("missing or duplicate asset ID")
            ids.add(ident)
            m=row["master"]; derivatives=row["derivatives"]; bindings=row["bindings"]
            if m.get("kind")!="original" or not isinstance(m.get("provenance"),str) or not m["provenance"].strip():
                raise ValueError("original master provenance missing")
            if not derivatives or not bindings:
                raise ValueError("missing derivative or runtime binding")
            verify_file(root,m,ART_ROOTS)
            for d in derivatives:
                verify_file(root,d,ART_ROOTS)
                if d["path"]==m["path"]:
                    raise ValueError("master must remain separate from generated derivative")
            for binding in bindings:
                raw=verify_file(root,binding,("tools/","data/","assets/"))
                token=binding.get("token")
                if not isinstance(token,str) or not token or token.encode("utf-8") not in raw:
                    raise ValueError("binding token absent: "+binding["path"])
            covered.update([m["path"]]+[d["path"] for d in derivatives]+[x["path"] for x in bindings])
            if closure or batch["stage"]=="accepted":
                if batch["stage"]!="accepted":
                    raise ValueError("runtime acceptance pending")
                e=row["runtime"]
                shot=verify_file(root,e["screenshot"],("qa/","docs/art/"))
                if not shot.startswith(b"\x89PNG\r\n\x1a\n") or len(shot)<33:
                    raise ValueError("runtime screenshot is not PNG")
                record=json.loads(verify_file(root,e["receipt"],("qa/","docs/art/")))
                commit=record.get("build_commit","")
                if not SHA.fullmatch(commit) or not HEX.fullmatch(str(record.get("canonical_sha256",""))):
                    raise ValueError("runtime build identity missing")
                if record.get("asset_id")!=ident or record.get("master_sha256")!=m["sha256"] or sorted(record.get("derivative_sha256",[]))!=sorted(d["sha256"] for d in derivatives):
                    raise ValueError("runtime receipt asset/hash mismatch")
                if record.get("screenshot_sha256")!=e["screenshot"]["sha256"] or record.get("pass") is not True or not record.get("checks"):
                    raise ValueError("runtime evidence missing or failed")
                # A closure requires actual historical source blobs, not just a SHA label.
                # CI shallow checkout may not have the build commit: fail closed.
                if closure:
                    git(root,"merge-base","--is-ancestor",commit,"HEAD")
                    for f in [m]+derivatives+bindings:
                        if sha(git(root,"cat-file","blob",commit+":"+f["path"]))!=f["sha256"]:
                            raise ValueError("runtime build did not contain current asset/binding: "+f["path"])
        except (KeyError,TypeError,ValueError,OSError,subprocess.CalledProcessError) as exc:
            errors.append(str(row.get("id","?"))+": "+str(exc))
    return {"pass":not errors,"errors":errors,"covered":sorted(covered),
            "scope":"committed bytes/hash and declared binding/evidence; visual truth and owner approval separate"}

def candidate_paths(root,base):
    # Include tracked and untracked working changes; an uncommitted master cannot pass.
    raw=git(root,"diff","--name-only","--no-renames","-z",base,"HEAD")+git(root,"diff","--name-only","--no-renames","-z","HEAD")+git(root,"ls-files","--others","--exclude-standard","-z")
    return {p for p in raw.decode("utf-8").split("\0") if p}
def base_ref(root):
    event=os.getenv("GITHUB_EVENT_PATH")
    if event and os.getenv("GITHUB_EVENT_NAME")=="push":
        before=json.loads(Path(event).read_text()).get("before","")
        if SHA.fullmatch(before) and before!="0"*40:
            git(root,"cat-file","-e",before+"^{commit}")
            return before
    return git(root,"rev-parse","HEAD^").decode().strip()
def admission(root,base=None,check_delta=True):
    """Existing production preflight; no new workflow. Missing old masters are debt."""
    errors=[];covered=set();debt=0;verified=0
    try:
        # The already recovered troop masters must never become broken pointers.
        ledger=json.loads(committed(root,LEDGER))
        for row in ledger["ordinary"]:
            master=row["assetLayers"]["master"]
            if master["status"]=="VERIFIED_SOURCE_BYTES":
                verify_file(root,master["asset"],ART_ROOTS);verified+=1
            else: debt+=1
        if check_delta:
            base=base or base_ref(root)
            old=json.loads(git(root,"cat-file","blob",base+":"+LEDGER))
            prior={u["id"]:u["assetLayers"]["master"] for u in old["ordinary"] if u["assetLayers"]["master"]["status"]=="VERIFIED_SOURCE_BYTES"}
            now={u["id"]:u["assetLayers"]["master"] for u in ledger["ordinary"]}
            for ident,m in prior.items():
                cur=now.get(ident,{})
                if cur.get("status")!="VERIFIED_SOURCE_BYTES" or cur.get("asset")!=m.get("asset"):
                    # Metadata-only edits allowed, but never silently drop/replace original path/hash.
                    if cur.get("status")!="VERIFIED_SOURCE_BYTES" or any(cur.get("asset",{}).get(k)!=m["asset"].get(k) for k in ("path","sha256")):
                        raise ValueError("verified master removed/replaced: "+ident)
        for path in sorted((root/BATCH_DIR).glob("*.json")):
            rel=path.relative_to(root).as_posix()
            batch=json.loads(committed(root,rel))
            result=verify_batch(root,batch)
            errors.extend(rel+": "+x for x in result["errors"])
            if result["pass"]: covered.update(result["covered"])
        if check_delta:
            for rel in sorted(candidate_paths(root,base)):
                if rel.startswith(BATCH_DIR+"/") and not (root/rel).is_file():
                    errors.append("durable asset batch manifest removed: "+rel)
                if rel.startswith(ART_ROOTS) and Path(rel).suffix.lower() not in TEXT_SUFFIXES:
                    if rel not in covered:
                        errors.append("unadmitted asset payload: "+rel)
    except (KeyError,TypeError,ValueError,OSError,subprocess.CalledProcessError) as exc:
        errors.append("asset preflight: "+str(exc))
    return {"pass":not errors,"errors":errors,"verified_troop_masters":verified,"historical_master_debt":debt,"covered_paths":len(covered)}

def selftest():
    """Real disposable Git fixture; not production art or runtime evidence."""
    with tempfile.TemporaryDirectory() as td:
        root=Path(td)
        git(root,"init","-q")
        git(root,"config","user.email","fixture@example.invalid")
        git(root,"config","user.name","Asset Gate Test")
        def put(path,data):
            p=root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
            return {"path":path,"sha256":sha(data)}
        def commit():
            git(root,"add",".");git(root,"commit","-qm","fixture")
        m=put("assets/master.png",b"test original bytes")
        d=put("assets/display.png",b"test derivative bytes")
        b=put("tools/binding.js",b"const exact_asset_id='unit-1';")
        ledger={"ordinary":[{"id":"1","assetLayers":{"master":{"status":"VERIFIED_SOURCE_BYTES","asset":m}}},{"id":"2","assetLayers":{"master":{"status":"UNLOCATED"}}}]}
        put(LEDGER,json.dumps(ledger).encode())
        commit()
        baseline=git(root,"rev-parse","HEAD").decode().strip()
        row={"id":"unit-1","master":{**m,"kind":"original","provenance":"fixture owner source"},"derivatives":[d],"bindings":[{**b,"token":"unit-1"}]}
        batch={"schema":1,"batch_id":"fixture","stage":"admitted","assets":[row]}
        assert verify_batch(root,batch)["pass"]
        assert not verify_batch(root,batch,closure=True)["pass"]
        assert not verify_batch(root,{**batch,"assets":[{**row,"master":{**row["master"],"sha256":"0"*64}}]})["pass"]
        assert not verify_batch(root,{**batch,"assets":[{**row,"bindings":[]} ]})["pass"]
        assert not verify_batch(root,{**batch,"assets":[{**row,"bindings":[{**b,"token":"absent"}]}]})["pass"]
        (root/m["path"]).unlink()
        assert not verify_batch(root,batch)["pass"]
        put(m["path"],b"test original bytes")
        put("assets/new.png",b"unregistered asset")
        assert not admission(root,base=baseline)["pass"]
        (root/"assets/new.png").unlink()
        put(BATCH_DIR+"/fixture.json",json.dumps(batch).encode());commit()
        assert admission(root,base=baseline)["pass"]
        assert not verify_batch(root,{**batch,"stage":"accepted"},closure=True)["pass"]
        shot=put("qa/fixture.png",b"\x89PNG\r\n\x1a\n"+b"\0"*32)
        record={"build_commit":baseline,"canonical_sha256":"a"*64,"asset_id":"unit-1","master_sha256":m["sha256"],"derivative_sha256":[d["sha256"]],"screenshot_sha256":shot["sha256"],"pass":True,"checks":["fixture only"]}
        receipt=put("qa/fixture.json",json.dumps(record).encode())
        accepted={**batch,"stage":"accepted","assets":[{**row,"runtime":{"screenshot":shot,"receipt":receipt}}]}
        put(BATCH_DIR+"/fixture.json",json.dumps(accepted).encode());commit()
        assert verify_batch(root,accepted,closure=True)["pass"]
        (root/shot["path"]).unlink()
        assert not verify_batch(root,accepted,closure=True)["pass"]
    print("ASSET_PERSISTENCE_GATE_SELFTEST_PASS (real Git fixture; missing master, hash, binding, admission, runtime negatives)")
