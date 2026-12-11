#!/usr/bin/env python3
"""R1: native P2 visual/identity receipt tests on one real built HTML."""
from pathlib import Path
from datetime import datetime, timezone
import base64, hashlib, json, subprocess
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page, errors

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"qa"/"nl-combat-identity-r1"
OUT.mkdir(parents=True,exist_ok=True)

def main():
    receipt={"head":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "htmlSha256":hashlib.sha256((ROOT/"index.html").read_bytes()).hexdigest(),"samples":[]}
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
            page=open_page(browser,width=1280,fixed_time=datetime(2026,12,11,0,0,tzinfo=timezone.utc))
            page.wait_for_function("window.__NL_COMBAT_IDENTITY_QA__ && window.__NL_ART_D2_QA__?.sourceReady()",timeout=120000)
            # QA-only earned-state-independent fixture. All combat and
            # settlement use the real native P2 path, never a fabricated event.
            page.evaluate("()=>{window.__NL_CIR1_INITIAL__=__P2_QA__.getGame();}")
            for stage,label in [(1,"drum-support"),(2,"shield-wall"),(5,"morale-lock"),(8,"protected-rear")]:
                result=page.evaluate("""({stage})=>{
                  const q=__P2_QA__,g=structuredClone(window.__NL_CIR1_INITIAL__);
                  q.closeBattle('city');g.cleared=Array.from({length:stage-1},(_,i)=>i+1);
                  g.grain=1000000;g.silver=1000000;g.iron=1000000;
                  g.slots=['liu',null,'guan','zhuge',null,'zhang',null,'huang',null].map(id=>id&&g.roster.includes(id)?id:null);
                  g.troopModes={...g.troopModes,liu:'drum'};
                  for(const id of g.slots.filter(Boolean))if(g.hero[id]){
                    g.hero[id].troops=450+stage*55;g.hero[id].level=8+stage;
                  }
                  q.setGame(g);q.beginBattle(stage,'campaign');
                  const b=q.debugBattle();if(!b)throw Error('Native battle did not open '+stage);
                  b.next=Date.now()+999999;b.seed=246813579+stage;
                  const rows=[],captures=[],captured=new Set(),openingRoster=b.p.map(u=>u.id);
                  for(let i=0;i<180&&!b.finished;i++){
                    const n=b.events.length;q.stepBattle();b.next=Date.now()+999999;
                    if(b.events.length===n||!b.current)continue;
                    const event=b.events.at(-1),s=__NL_COMBAT_IDENTITY_QA__.state();if(!s)continue;
                    const native=event.nativeV2||null;
                    rows.push({actor:s.actor,skill:s.skill,mode:s.mode,profile:s.profile,phase:s.phase,damage:s.damage,healing:s.healing,
                       changes:s.rows.filter(r=>r.tags.length),identity:s.identity,native});
                    const type=event.actorTeam==='e'&&event.skill&&native?.skillId?'boss-signature':
                      event.actorTeam==='p'&&event.skill&&event.mode==='skill'?'hero-signature':
                      s.rows.some(r=>r.allyGain||r.hostileDrain)&&event.mode==='drum'?'morale':
                      event.actorTeam==='e'&&native?'enemy-action':null;
                    if(type&&!captured.has(type)&&!b.finished){
                      captured.add(type);
                      const before=JSON.stringify({game:q.getGame(),events:b.events,p:b.p,e:b.e});
                      // Record real native phases of the first signature cast
                      // and one contact frame for support/ordinary AI action.
                      const first=__NL_COMBAT_IDENTITY_QA__.captureAt(type.includes('signature')?80:560);
                      const frames=[first];
                      if(type.includes('signature')){
                        const offsets=first.phase==='native'?[290,520,790]:[270,590,1050];
                        for(const t of offsets)frames.push(__NL_COMBAT_IDENTITY_QA__.captureAt(t));
                      }
                      const after=JSON.stringify({game:q.getGame(),events:b.events,p:b.p,e:b.e});
                      for(const frame of frames)captures.push({...frame,type,unchanged:before===after});
                    }
                  }
                  if(!captures.length&&b.current){
                    const before=JSON.stringify({game:q.getGame(),events:b.events,p:b.p,e:b.e});
                    const frame=__NL_COMBAT_IDENTITY_QA__.captureAt(560);
                    captures.push({...frame,unchanged:before===JSON.stringify({game:q.getGame(),events:b.events,p:b.p,e:b.e})});
                  }
                  const finalBefore=b.events.length;
                  q.skipBattle();
                  const settled=q.getGame(),report=settled.battleReports[0];
                  q.finishBattle();const again=q.getGame();
                  return {stage,boss:b.nlA1?.identity||null,openingRoster,rows,captures,finished:b.finished,won:b.won,
                    events:b.events.length,version:settled.version,once:JSON.stringify(settled)===JSON.stringify(again),
                    native:stage===1||rows.some(r=>r.native?.boss===true),reportMatches:report?.won===b.won,
                    finalBefore};
                }""",{"stage":stage})
                for i,frame in enumerate(result.pop("captures")):
                    png=frame.pop("png")
                    assert frame["unchanged"] and frame["summary"],(stage,frame)
                    path=OUT/f"{stage:02d}-{label}-{i}.png"
                    path.write_bytes(base64.b64decode(png.split(",",1)[1]))
                    result.setdefault("captures",[]).append({**frame,"file":path.name})
                assert result["finished"] and result["version"]==5 and result["once"] and result["reportMatches"],result
                assert result["native"] and result["rows"] and result.get("captures"),result
                receipt["samples"].append(result)
                print("COMBAT R1",stage,label,json.dumps({k:v for k,v in result.items() if k!="rows"},ensure_ascii=False),flush=True)
            # Verify the underlying cue reducer on exact prior and next state
            # by comparing observed native event rows, not a secondary resolver.
            checks=page.evaluate("""()=>{
              const q=__P2_QA__,b=q.debugBattle(),api=__NL_COMBAT_IDENTITY_QA__,art=__NL_ART_D2_QA__;
              const event=b.events.at(-1),previous=b.events.at(-2)?.state||b.opening;
              const s=api.summarize(event,previous),hits=event.hits||[];
              const dmg=hits.filter(h=>!h.heal&&h.kind!=='heal'&&['p','e'].includes(h.team)).reduce((n,h)=>n+Math.max(0,Number(h.amount)||0),0);
              const u={...b.p[0],hp:10,maxHp:1000,team:'p'},low=art.identityCount(u,performance.now()+10000,9);
              const high=art.identityCount({...u,hp:1000},performance.now()+10000,9);
              return {nativeDamage:s.damage===dmg,visualStrength:low<high&&high===9,save:q.getGame().version===5};
            }""")
            receipt["checks"]=checks
            assert all(checks.values()),checks
            assert any(r['identity']['role']=='rally' for sample in receipt['samples'] for r in sample['rows']), 'No actual native rally action'
            assert any(r['identity']['role']=='drain' for sample in receipt['samples'] for r in sample['rows']), 'No actual native morale drain'
            assert all(r['identity']['targetCount']>=0 for sample in receipt['samples'] for r in sample['rows'])
            # Short live recording: actual P2 scheduler, no forced event offsets.
            # Playwright's video is visual-only; do not claim recorded audio.
            clip=open_page(browser,width=1280,record_video_dir=OUT/"video")
            clip.wait_for_function("window.__NL_ART_D2_QA__?.sourceReady()",timeout=120000)
            clip.evaluate("""()=>{const q=__P2_QA__,g=q.getGame();
                g.cleared=[1,2,3,4];g.grain=1000000;g.silver=1000000;
                g.slots=['liu',null,'guan',null,null,'zhang',null,null,null].map(id=>id&&g.roster.includes(id)?id:null);
                g.troopModes={...g.troopModes,liu:'drum'};
                for(const id of g.slots.filter(Boolean)){g.hero[id].level=13;g.hero[id].troops=725;}
                q.setGame(g);q.beginBattle(5,'campaign');
                if(!q.debugBattle())throw Error('Live capture battle unavailable');
            }""")
            clip.wait_for_function("__P2_QA__.debugBattle()?.events?.length>=3",timeout=45000)
            clip.wait_for_timeout(8000)
            receipt["liveVideoEvents"]=clip.evaluate("__P2_QA__.debugBattle()?.events?.length||0")
            clip.close()
            assert not errors,errors
            browser.close()
            receipt["completed"]=True
    finally:
        (OUT/"receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding="utf-8")

if __name__=="__main__":main()
