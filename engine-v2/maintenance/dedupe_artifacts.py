"""Exact historical duplicate artifact cleanup; no source, run or branch deletion."""
import datetime,json,os,re,subprocess,sys,urllib.request,urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REPO="vuanhtuan161094-byte/ngoalong"
assert os.environ["GITHUB_REPOSITORY"].lower()==REPO.lower()
assert os.environ["GITHUB_REF"]=="refs/heads/engine-v2/open-source-mastery"
assert subprocess.check_output(["git","rev-parse","HEAD^"],cwd=ROOT,text=True).strip()=="41b6006aba638a8aa88e767c0ba1ff633075aa7d","one-shot parent guard"
TOKEN=os.environ["GH_TOKEN"]
HEADERS={"Authorization":"Bearer "+TOKEN,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"NgoaLong-exact-duplicate-cleanup"}
def request(path,method="GET"):
    req=urllib.request.Request("https://api.github.com/repos/"+REPO+path,headers=HEADERS,method=method)
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            raw=r.read()
            return r.status,json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        return e.code,None
def git(*args,check=True):
    return subprocess.run(["git",*args],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=check)
data=json.loads((ROOT/"docs/repository/audit/duplicate-artifact-pairs-20261225.json").read_text())
pairs=data["pairs"]
assert len(pairs)==14
assert sum(p["candidate"]["bytes"] for p in pairs)==603381449
assert len({p["candidate"]["id"] for p in pairs})==14
# Verify exact active branches before reading their current trees.
branches=["commercial/total-overhaul-v1","engine-v2/open-source-mastery","feature/ngoalong-art-v6","feature/ngoalong-combat-r2-terrain","feature/ngoalong-v1-complete","main","studio/r4-native-all-heroes","studio/r4-native-portrait-comparison"]
code,live=request("/branches?per_page=100")
assert code==200 and {b["name"] for b in live}==set(branches),"branch set changed"
tips={b["name"]:b["commit"]["sha"] for b in live}
assert tips["engine-v2/open-source-mastery"]==git("rev-parse","HEAD").stdout.strip(),"HEAD changed"
for b in branches:
    if b=="engine-v2/open-source-mastery":continue
    git("fetch","--no-tags","--depth=1","origin","refs/heads/"+b)
    assert git("rev-parse","FETCH_HEAD").stdout.strip()==tips[b],"branch changed during scan: "+b
# Scan only tracked text; every reference to a candidate ID/name blocks that pair.
# Audit ledger and this maintenance code are not consumers. The generic name pattern
# in a workflow with a download step is held conservatively.
def grep(tip,patterns,paths):
    cmd=["grep","-I","-l","-F"]
    for p in patterns:cmd.extend(["-e",p])
    result=git(*cmd,tip,"--",*paths,check=False)
    if result.returncode not in (0,1):raise RuntimeError("git grep error "+result.stderr[:300])
    return [x.split(":",1)[-1] for x in result.stdout.splitlines()]
scope=["."," :(exclude)docs/repository/audit/**".strip(),":(exclude)docs/repository/FINAL_CLEANUP_20261225.md",":(exclude)engine-v2/maintenance/dedupe_artifacts.py"]
generic=[]
for b,tip in tips.items():
    for f in grep(tip,["d-final-playable-candidate-"],[".github/workflows"]):
        s=git("show",tip+":"+f).stdout
        # Inspect actual download-artifact blocks only; upload definitions are not consumers.
        lines=s.splitlines()
        for i,line in enumerate(lines):
            if "download-artifact@" in line:
                segment="\n".join(lines[i:i+12])
                if "d-final-playable-candidate" in segment:generic.append({"branch":b,"path":f})
results=[]
for p in pairs:
    c,k=p["candidate"],p["keep"];digest=p["digest"]
    assert c["name"]=="d-final-playable-candidate-"+c["head"]
    assert k["name"]=="d-final-one-game-"+k["head"]
    assert c["run"]==k["run"] and c["head"]==k["head"] and c["bytes"]==k["bytes"] and c["expires"]==k["expires"]
    assert re.fullmatch(r"sha256:[a-f0-9]{64}",digest)
    hits=[]
    for b,tip in tips.items():
        for f in grep(tip,[str(c["id"]),c["name"]],scope):
            hits.append({"branch":b,"path":f})
    result={"candidate":c,"keep":k,"digest":digest,"references":hits,"genericWorkflowConsumers":generic,"status":"HOLD","deletedBytes":0}
    if hits or generic:result["reason"]="tracked consumer found"
    else:
        cs,cm=request("/actions/artifacts/"+str(c["id"]))
        ks,km=request("/actions/artifacts/"+str(k["id"]))
        def exact(meta,row):
            return bool(meta and meta.get("id")==row["id"] and meta.get("name")==row["name"] and meta.get("digest")==digest and meta.get("size_in_bytes")==row["bytes"] and meta.get("expires_at")==row["expires"] and meta.get("expired") is False and meta.get("workflow_run",{}).get("id")==row["run"] and meta.get("workflow_run",{}).get("head_sha")==row["head"])
        if cs!=200 or ks!=200 or not exact(cm,c) or not exact(km,k):
            result["reason"]="metadata changed, missing or expired; retain"
        elif datetime.datetime.fromisoformat(k["expires"].replace("Z","+00:00"))<=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=1):
            result["reason"]="retained copy expires too soon"
        else:
            # Confirm the preserved sibling can still be downloaded: check the provider response
            # without following a redirect or printing any signed URL.
            class NoRedirect(urllib.request.HTTPRedirectHandler):
                def redirect_request(self,*args,**kwargs):return None
            dl=urllib.request.build_opener(NoRedirect())
            try:
                with dl.open(urllib.request.Request("https://api.github.com/repos/"+REPO+"/actions/artifacts/"+str(k["id"])+"/zip",headers=HEADERS),timeout=30) as resp:
                    downloadable=resp.status==200
            except urllib.error.HTTPError as e:
                downloadable=e.code in (302,303,307,308) and bool(e.headers.get("Location"))
            if not downloadable:result["reason"]="retained sibling download unavailable"
            else:
                ds,_=request("/actions/artifacts/"+str(c["id"]),"DELETE")
                after,_=request("/actions/artifacts/"+str(c["id"]))
                kept,km2=request("/actions/artifacts/"+str(k["id"]))
                result.update(deleteHttp=ds,candidateAfterHttp=after,keepAfterHttp=kept)
                if ds==204 and after==404 and kept==200 and exact(km2,k):
                    result.update(status="DELETED_DUPLICATE",deletedBytes=c["bytes"],reason="exact preserved sibling, no branch-tip reference")
                else:result["reason"]="delete/readback not verified; inspect manually"
    results.append(result)
    print(json.dumps(result,ensure_ascii=False),flush=True)
    Path(sys.argv[1]).write_text(json.dumps({"classification":"EXACT_DUPLICATE_ONLY","branchTips":tips,"results":results,"deletedBytes":sum(x["deletedBytes"] for x in results)},indent=2),encoding="utf-8")
print("CLEANUP_RESULT",json.dumps({"pairs":len(results),"deleted":sum(x["status"]=="DELETED_DUPLICATE" for x in results),"deletedBytes":sum(x["deletedBytes"] for x in results)}),flush=True)
