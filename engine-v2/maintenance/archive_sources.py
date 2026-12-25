"""Read-only archive for historical source. Never deletes tracked source or rewrites history."""
import hashlib,json,re,subprocess,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True,exist_ok=True)
PREFIX="source_archive/ngoalong/"
def git(*args):return subprocess.check_output(["git",*args],cwd=ROOT)
def sha(data):return hashlib.sha256(data).hexdigest()
def file_sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(8*1024*1024),b""):h.update(b)
    return h.hexdigest()
commit=git("rev-parse","HEAD").decode().strip()
entries=[]
for entry in git("ls-tree","-r","-z","HEAD").split(b"\0"):
    if not entry:continue
    fields,path=entry.split(b"\t",1);mode,kind,blob=fields.decode().split()
    if kind=="blob":entries.append((path.decode(),mode,blob))
selected=[x for x in entries if x[0].startswith(PREFIX)]
assert selected,"No source archive"
archive=OUT/"NGOALONG-historical-source.zip"
rows=[]
with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=1,allowZip64=True) as z:
    for path,mode,blob in selected:
        p=ROOT/path
        assert mode in ("100644","100755") and p.is_file() and not p.is_symlink(),path
        data=p.read_bytes()
        assert hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()==blob,path
        z.writestr(path,data)
        rows.append({"path":path,"gitBlob":blob,"bytes":len(data),"sha256":sha(data),"mode":mode})
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert set(z.namelist())=={r["path"] for r in rows}
    for r in rows:
        assert sha(z.read(r["path"]))==r["sha256"],r["path"]
# Literal scan of the tracked checkout. This does NOT prove absence of dynamic consumers.
refs=[]
for path,mode,blob in entries:
    if path.startswith(PREFIX) or path.startswith("docs/repository/audit/") or path.endswith("archive_sources.py"):continue
    if Path(path).suffix.lower() not in (".py",".js",".mjs",".ts",".html",".json",".md",".yml",".yaml",".sh",".css",".txt"):continue
    p=ROOT/path
    if not p.is_file():continue
    b=p.read_bytes()
    matches=len(re.findall(rb"source_archive(?:[/\\]|['\"])",b))
    if matches:refs.append({"path":path,"literalMatches":matches})
parts=[];h=hashlib.sha256()
full_sha=file_sha(archive);size=archive.stat().st_size
with archive.open("rb") as f:
    i=0
    while True:
        data=f.read(80*1024*1024)
        if not data:break
        i+=1;p=OUT/f"{archive.name}.part{i:02d}";p.write_bytes(data)
        assert file_sha(p)==sha(data)
        h.update(data);parts.append({"name":p.name,"bytes":len(data),"sha256":sha(data)})
assert h.hexdigest()==full_sha
manifest={"classification":"HISTORICAL_SOURCE_COPY_ONLY_NOT_DELETION_CLEARANCE","sourceCommit":commit,"archive":archive.name,"bytes":size,"sha256":full_sha,"entries":rows,"parts":parts,"localZipRestore":"PASS","literalConsumerScan":refs,"dynamicConsumerClearance":False,"driveRestore":"PENDING"}
(OUT/"source-archive-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
archive.unlink() # generated intermediate ONLY; verified parts remain
print(json.dumps({"commit":commit,"entries":len(rows),"archiveBytes":size,"sha256":full_sha,"parts":parts,"literalReferenceFiles":len(refs),"localRestore":"PASS","driveRestore":"PENDING"}))
