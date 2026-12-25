#!/usr/bin/env python3
"""Bounded production controller. Local tools only; no implicit push or full CI."""
import argparse, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
import asset_persistence
ROOT=Path(__file__).resolve().parents[3]
os.chdir(ROOT)
HERE=Path(__file__).resolve().parent
ERRORS=HERE/'errors.json'
STATE=HERE/'production-state.json'
def emit(x): print(json.dumps(x,ensure_ascii=False,indent=2))
def run(cmd, capture=False):
    return subprocess.run(cmd,check=True,text=True,capture_output=capture)
def git(*args): return run(['git',*args],True).stdout.strip()
def load(p): return json.loads(Path(p).read_text())
def digest(p):
    h=hashlib.sha256()
    with Path(p).open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
    return h.hexdigest()
def classify(paths):
    domains=set()
    for p in paths:
        if p.startswith(('docs/','qa/finalization-evidence/','.agents/')) or p in ('README.md','AGENTS.md'): continue
        if p.startswith('tools/game-production/') or p==' .github/workflows/game-production-toolchain.yml'.strip(): domains.add('toolkit');continue
        if p.startswith('.github/actions/ngoalong-canonical-assets/'): domains.add('integration');continue
        if p.startswith('tools/luna/final/') or p.startswith('.github/workflows/'): domains.add('control');continue
        if p=='index.html': continue
        if re.search(r'hero|recruit|cl_p4|fixed_window|formation',p,re.I): domains.add('hero')
        if re.search(r'combat|p2_|troop|elite|content_c|skill',p,re.I): domains.add('combat')
        if re.search(r'item|inventory|equipment|consumable',p,re.I): domains.add('item')
        if re.search(r'city|campaign|world|progression|save|quest',p,re.I): domains.add('integration')
        if p.startswith('assets/'): domains.add('asset')
        if 'nl_content_c_runtime' in p or 'build_ngoa_long' in p or 'nl_item_integration' in p: domains.add('integration')
        if not re.search(r'hero|recruit|cl_p4|fixed_window|formation|combat|p2_|troop|elite|content_c|skill|item|inventory|equipment|consumable|city|campaign|world|progression|save|quest',p,re.I) and not p.startswith('assets/'): domains.add('integration')
    if 'index.html' in paths and not domains.intersection({'hero','combat','item','integration','asset'}): domains.add('integration')
    return sorted(domains)
def changed(base,head):
    return git('diff','--name-only',base,head).splitlines()
# Evidence-only paths are intentionally exact; shared gameplay/render code falls
# back to broad. A rollout may include these two routing files, but only with
# a real troop evidence change and the explicit [troop-ci] push marker.
CI_CONTROL_RECEIPT='docs/luna-final/HARNESS_V3_EXECUTION_B03.json'
CI_ROLLOUT_FILES={'.github/workflows/ngoalong-qa.yml','tools/luna/final/production.py'}
CI_TROOP_EVIDENCE={'qa/nl_source_barracks_browser.py'}
CI_TROOP_FILES=CI_TROOP_EVIDENCE|{'qa/nl_original_chibi_browser.py','tools/nl_original_chibi_pack.py'}
CI_TROOP_ASSETS=('assets/ngoalong/troops_targeted_recovery/','assets/ngoalong/troops_factory_r6/','assets/ngoalong/troops_direct_master/','assets/ngoalong/infantry_r11/')
CI_UI_PROBES={
    'startup':{'qa/nl_player_guide_browser.py'},
    'nation':{'qa/nl_nation_browser.py'},
    'city':{'qa/nl_city_direct_browser.py'},
    'hero-v2':{'qa/nl_hero_v2_browser.py','qa/nl_progression_calibration_browser.py'},
    'ui':{'qa/nl_ui_runtime_delivery.py','qa/nl_review_screenshots.py'},
}
def ci_scope(paths,rollout=False):
    p={x for x in paths if not x.startswith(('docs/','qa/finalization-evidence/','.agents/')) and x not in ('README.md','AGENTS.md')}
    if rollout:
        p=p-CI_ROLLOUT_FILES
        # An explicit rollout may narrow only the exact troop evidence probe.
        return 'troop-evidence' if p==CI_TROOP_EVIDENCE else 'broad'
    if not p: return 'control'
    if p<=CI_TROOP_EVIDENCE: return 'troop-evidence'
    if all(x in CI_TROOP_FILES or x.startswith(CI_TROOP_ASSETS) for x in p): return 'troop'
    for profile,files in CI_UI_PROBES.items():
        if p<=files: return profile
    if '.github/workflows/ngoalong-qa.yml' in p: return 'broad'
    d=set(classify(paths))
    return 'hero' if 'hero' in d and d<={'hero','control','toolkit'} else 'control' if d<={'control','toolkit'} else 'broad'
V2_ART_PREFIX='engine-v2/art-direction/'
V2_ART_WORKFLOW='.github/workflows/ngoalong-art-direction.yml'
V2_BRANCH='engine-v2/open-source-mastery'
V2_STUDIO_PREFIX='tools/ui-studio/hybrid-native/'
V2_STUDIO_WORKFLOW='.github/workflows/hybrid-native-studio.yml'
def v2_scope(paths):
    # Existing V3 controller routes V2 without invoking V1 generators.
    active=[x for x in paths if not x.startswith(('docs/','.agents/','tools/luna/final/')) and x not in ('AGENTS.md','README.md')]
    if not active:return 'control'
    shared={'tools/ui-studio/hybrid-native/ui-system.css','tools/ui-studio/hybrid-native/ui-system.js','.github/workflows/hybrid-native-studio.yml'}
    if all(x.startswith(V2_ART_PREFIX) or x==V2_ART_WORKFLOW or x in shared for x in active) and any(x.startswith(V2_ART_PREFIX) or x==V2_ART_WORKFLOW or x.endswith(('ui-system.css','ui-system.js')) for x in active):return 'v2-art'
    if all(x.startswith(V2_STUDIO_PREFIX) or x==V2_STUDIO_WORKFLOW for x in active):return 'v2-studio'
    return 'v2-explicit'
def current_branch():
    return os.getenv('GITHUB_REF_NAME') or git('rev-parse','--abbrev-ref','HEAD')
def plan(paths):
    if current_branch()==V2_BRANCH:
        scope=v2_scope(paths)
        return {'paths':paths,'domains':[scope],'runtime':scope in ('v2-art','v2-studio'),'ci_scope':scope,
                'full':'explicit milestone only','retained_input':'R2 artifact 17819198141',
                'workflow':V2_ART_WORKFLOW if scope=='v2-art' else V2_STUDIO_WORKFLOW if scope=='v2-studio' else None}
    d=classify(paths)
    return {'paths':paths,'domains':d,'runtime':bool(set(d)&{'hero','combat','item','integration','asset'}),'regressions':[e['id'] for e in load(ERRORS) if e['domain'] in d],'full':'explicit milestone only','ci_scope':ci_scope(paths),'rollout_ci_scope':ci_scope(paths,rollout=True)}
def build(check=False):
    result=asset_persistence.admission(ROOT);emit(result)
    if not result['pass']: raise SystemExit(1)
    scripts=['validate_ngoalong_data.py','nl_hero_runtime_assets.py','build_ngoa_long_mode.py','build_ngoa_long_r03.py','build_ngoa_long_r04.py','build_ngoa_long_items_v1.py']
    for s in scripts:
        if check and s.startswith('build_'): continue
        run([sys.executable,'tools/'+s]+(['--check'] if s=='nl_hero_runtime_assets.py' else []))
    for s in scripts[2:]: run([sys.executable,'tools/'+s,'--check'])
    emit({'head':git('rev-parse','HEAD'),'html_bytes':Path('index.html').stat().st_size,'sha256':digest('index.html')})
def node_tests(patterns):
    files=sorted({str(f) for p in patterns for f in ROOT.glob(p)})
    if not files: raise RuntimeError('No tests matched '+str(patterns))
    run(['node','--test',*files])
def focused(domains, browser=False, paths=()):
    d=set(domains)
    if 'control' in d: selftest()
    if 'toolkit' in d: print('Toolkit verification uses its independent on-demand workflow.')
    if 'hero' in d:
        run(['node','qa/nl_heroes207_runtime_v1.test.cjs'])
        node_tests(['qa/modules/heroes/*.test.cjs','qa/nl_hero_catalogue.test.cjs','qa/nl_hero_development.test.cjs'])
    if 'combat' in d: node_tests(['qa/modules/combat/*.test.cjs','qa/modules/troops/*.test.cjs','qa/nl_tactical_intel_view.test.cjs','qa/nl_native_pve_a1.test.cjs','qa/nl_wiki_gameplay_adapters.test.cjs'])
    if 'item' in d: node_tests(['qa/nl_item*.test.cjs','qa/nl_wiki_gameplay_adapters.test.cjs'])
    if 'integration' in d: node_tests(['qa/modules/city/*.test.cjs','qa/modules/campaign/*.test.cjs','qa/nl_city_*.test.cjs','qa/nl_campaign_*.test.cjs'])
    if 'asset' in d: run([sys.executable,'tools/nl_hero_runtime_assets.py','--check'])
    if browser:
        if 'hero' in d:
            # Existing B03 cross-workspace browser gate was omitted by hero-only
            # routing. Capture it on relevant diffs, on the same canonical HTML.
            if set(paths)&{'qa/nl_a02a_recruit_browser.py','qa/nl_hero_production_browser.py'}:
                run([sys.executable,'qa/nl_a02a_recruit_browser.py'])
            run([sys.executable,'qa/nl_hero_production_browser.py'])
            # Reuse the installed asset toolkit on actual runtime evidence, not synthetic art.
            from tempfile import TemporaryDirectory
            with TemporaryDirectory() as tmp:
                for name,ext in [('inventory','json'),('contact','png')]:
                    output=Path(tmp)/(name+'.'+ext)
                    run([sys.executable,'tools/game-production/assets.py',name,'qa/hero-production',str(output)])
                    (Path('qa/hero-production')/('runtime-'+output.name)).write_bytes(output.read_bytes())
            run([sys.executable,'qa/cl_p4.py'])
        if 'combat' in d: run([sys.executable,'qa/nl_content_c_browser.py'])
        if 'item' in d: run([sys.executable,'qa/nl_item_integration.py'])
        if 'integration' in d:
            for p in ['qa/nl_save_transfer.py','qa/nl_city_integration.py','qa/nl_native_pve_a1_browser.py']: run([sys.executable,p])
        if 'asset' in d: run([sys.executable,'qa/nl_hero_production_browser.py'])
def doctor(logs):
    result=[]
    for p in logs:
        s=Path(p).read_text(errors='replace')
        hits=[e['id'] for e in load(ERRORS) if e['signature'] in s]
        lines=[x[-350:] for x in s.splitlines() if re.search(r'not ok |ReferenceError|TimeoutError|AssertionError|##\[error\]',x)]
        result.append({'log':p,'known_errors':hits,'error_lines':lines[-25:]})
    return result
def state():
    stored=load(STATE)
    active=stored['v2'] if current_branch()==V2_BRANCH and 'v2' in stored else stored
    return {**active,'head':git('rev-parse','HEAD'),'dirty':bool(git('status','--porcelain')),
            'checkout_html_sha256':digest('index.html') if Path('index.html').is_file() else None,'errors':load(ERRORS)}
def run_v2_art(source,out,evidence):
    if current_branch()!=V2_BRANCH:raise SystemExit('V2 art scope requires the V2 branch')
    run([sys.executable,'engine-v2/art-direction/package.py',source,out])
    run([sys.executable,'engine-v2/art-direction/capture.py',out,evidence])
def run_v2_studio():
    if current_branch()!=V2_BRANCH:raise SystemExit('V2 Studio scope requires the V2 branch')
    target='capture-journey.py' if os.getenv('NL_STUDIO_JOURNEY')=='1' else 'capture-professional.py'
    run([sys.executable,'tools/ui-studio/hybrid-native/'+target])
def selftest():
    assert v2_scope(['tools/ui-studio/hybrid-native/professional.js','.github/workflows/hybrid-native-studio.yml'])=='v2-studio'
    assert v2_scope(['engine-v2/art-direction/common.css','tools/luna/final/production.py'])=='v2-art'
    assert v2_scope(['engine-v2/art-direction/common.css','tools/nl_art_d2.js'])=='v2-explicit'
    assert classify(['docs/a.md','qa/finalization-evidence/a.png'])==[]
    assert classify(['tools/game-production/assets.py'])==['toolkit']
    assert classify(['tools/nl_content_c_runtime.js','index.html'])==['combat','integration']
    assert 'hero' in classify(['qa/cl_p4.py'])
    assert classify(['index.html'])==['integration']
    assert classify(['tools/unknown.py'])==['integration']
    assert ci_scope(['qa/nl_source_barracks_browser.py'])=='troop-evidence'
    assert ci_scope(['assets/ngoalong/troops_targeted_recovery/019_idle_00.png'])=='troop'
    assert ci_scope(['tools/nl_original_chibi_pack.py'])=='troop'
    assert ci_scope(['qa/nl_source_barracks_browser.py','tools/nl_art_d2.js'])=='broad'
    assert ci_scope(['qa/nl_ui_runtime_delivery.py'])=='ui'
    assert ci_scope(['qa/nl_city_direct_browser.py'])=='city'
    assert ci_scope(['qa/nl_nation_browser.py'])=='nation'
    assert ci_scope(['qa/nl_hero_v2_browser.py'])=='hero-v2'
    assert ci_scope([CI_CONTROL_RECEIPT])=='control'
    assert ci_scope(['.github/workflows/ngoalong-qa.yml','qa/nl_source_barracks_browser.py'])=='broad'
    assert ci_scope(['.github/workflows/ngoalong-qa.yml','tools/luna/final/production.py','qa/nl_source_barracks_browser.py'],rollout=True)=='troop-evidence'
    assert ci_scope(['.github/workflows/ngoalong-qa.yml','qa/nl_source_barracks_browser.py','tools/nl_art_d2.js'],rollout=True)=='broad'
    assert len({x['id'] for x in load(ERRORS)})==len(load(ERRORS))
    for e in load(ERRORS): assert Path(e['test']).is_file(),e
    assert route('B03 runtime roll')['selected']==['ngoalong-luna-final','game-ui-studio','game-production-toolchain']
    assert route('Save v5 transaction')['selected']==['ngoalong-luna-final']
    assert route('mỹ thuật mockup')['selected']==['ngoalong-luna-final','game-ui-studio']
    assert route('unknown topic')['needs_discovery']
    receipt=load(ROOT/'docs/luna-final/HARNESS_V3_EXECUTION_B03.json')
    execution=execution_gate(receipt)
    assert execution['pass'],execution['errors']
    assert not execution_gate({**receipt,'loaded':[]})['pass']
    assert not execution_gate({**receipt,'outcome':'planned','requested':'execute'})['pass']
    assert not execution_gate({**receipt,'outcome':'blocked','blocker':{'kind':'github','detail':'unsupported claim'}})['pass']
    assert not execution_gate({**receipt,'options':[]})['pass']
    assert not execution_gate({**receipt,'repeated':[{'task':'repeat CI848'}]})['pass']
    assert not execution_gate({**receipt,'visual':'accepted'})['pass']
    asset_persistence.selftest()
    if os.getenv('GITHUB_ACTIONS')=='true':
        result=asset_persistence.admission(ROOT);emit(result)
        if not result['pass']: raise SystemExit(1)
    print('EXECUTION_GATE_SELFTEST_PASS')
    print('PRODUCTION_CONTROL_SELFTEST_PASS')
def route(task):
    """Metadata-only advisory route; never executes game or external skills."""
    registry=load(ROOT/'.agents/skills/registry.json')
    if registry.get('version')!=3: raise ValueError('unsupported skill registry')
    import unicodedata
    def norm(s):
        return ''.join(c for c in unicodedata.normalize('NFD',s.casefold().replace('đ','d')) if not unicodedata.combining(c))
    query=norm(task)
    entries=registry['skills']
    names=[e['name'] for e in entries]
    if len(names)!=len(set(names)) or not names or names[0]!='ngoalong-luna-final':
        raise ValueError('invalid registry')
    if set(names)!={'ngoalong-luna-final','game-ui-studio','game-production-toolchain'}:
        raise ValueError('unreviewed skill in registry')
    matches={e['name']:[t for t in e['triggers'] if re.search(r'(?<!\w)'+re.escape(norm(t))+r'(?!\w)',query)] for e in entries}
    selected=[names[0]]+[n for n in names[1:] if matches[n]]
    return {'selected':selected,'matched':{n:matches[n] for n in selected},
            'needs_discovery':not any(matches.values()),'advisory':True,
            'load':['AGENTS.md','docs/luna-final/NEXT_TASK.md']+['.agents/skills/'+n+'/SKILL.md' for n in selected]}

def context_budget(task=None):
    metadata='.agents/skills/registry.json'
    selected=route(task) if task is not None else None
    paths=selected['load'] if selected else ['AGENTS.md','docs/luna-final/NEXT_TASK.md']+[
        '.agents/skills/'+name+'/SKILL.md' for name in
        ('ngoalong-luna-final','game-ui-studio','game-production-toolchain')]
    sizes={p:Path(p).stat().st_size for p in paths+[metadata]}
    total=sum(sizes.values())
    ok=total<=8000 and sizes[paths[1]]<=2500
    emit({'startup_bytes':total,'startup_limit':8000,'handoff_bytes':sizes[paths[1]],
          'handoff_limit':2500,'files':sizes,'route':selected,'pass':ok})
    if not ok: raise SystemExit(1)
def execution_gate(receipt):
    """Structural handoff check; does not authenticate self-reported evidence."""
    errors=[]
    def require(condition,message):
        if not condition: errors.append(message)
    task=receipt.get('task')
    require(isinstance(task,str) and bool(task.strip()),'task missing')
    expected=route(task)['load']+['.agents/skills/registry.json'] if isinstance(task,str) and task.strip() else []
    loaded=receipt.get('loaded',[])
    require(isinstance(loaded,list) and all(p in loaded for p in expected),'required skill/checkpoint not loaded')
    require(bool(re.fullmatch(r'[0-9a-f]{40}',str(receipt.get('head','')))),'baseline HEAD missing')
    require(receipt.get('mode') in ('checkout','connector'),'execution mode missing')
    requested=receipt.get('requested')
    outcome=receipt.get('outcome')
    require(requested in ('execute','review','plan'),'request kind missing')
    require(outcome in ('changed','verified','blocked','planned'),'outcome missing')
    require(outcome!='planned' or requested=='plan','plan substituted for requested action')
    access=receipt.get('access',{})
    require(access.get('read') in ('ok','error','unavailable'),'actual access probe missing')
    require(access.get('write') in ('allowed','denied','unknown'),'write permission missing')
    require(bool(access.get('probe')),'access probe evidence missing')
    blocker=receipt.get('blocker',{})
    if outcome=='blocked':
        require(bool(blocker.get('detail')),'blocker evidence missing')
        if blocker.get('kind')=='github':
            require(access.get('read')!='ok' or access.get('write')!='allowed' or bool(access.get('failure')),'unsupported GitHub blocker')
    if outcome=='changed':
        require(bool(receipt.get('changes')) and bool(re.fullmatch(r'[0-9a-f]{40}',str(receipt.get('commit','')))),'change receipt missing')
    evidence=receipt.get('evidence',[])
    require(isinstance(evidence,list) and (outcome not in ('changed','verified') or bool(evidence)),'evidence missing')
    require(isinstance(receipt.get('reused'),list),'reused evidence not recorded')
    repeated=receipt.get('repeated',[])
    require(isinstance(repeated,list) and all(isinstance(x,dict) and x.get('reason') for x in repeated),'repeat work without reason')
    visual=receipt.get('visual','not_applicable')
    require(visual in ('open','accepted','not_applicable'),'visual status invalid')
    if visual=='accepted':
        require(bool(receipt.get('owner_approval')) and bool(receipt.get('visual_evidence')),'beauty acceptance unsupported')
    # Art production handoff must pass persisted batch evidence, not a text claim.
    art_task=bool(isinstance(task,str) and re.search(r'asset|render|mỹ thuật|art production|display art|master|atlas|sprite',task,re.I))
    art_change=any(isinstance(x,str) and x.startswith(('assets/','source_archive/')) for x in receipt.get('changes',[]) if isinstance(receipt.get('changes'),list))
    if (art_task or art_change or receipt.get('asset_batch')) and outcome in ('changed','verified') and requested!='plan':
        batch_path=receipt.get('asset_batch')
        require(isinstance(batch_path,str) and batch_path.startswith(asset_persistence.BATCH_DIR+'/'),'durable asset batch manifest required')
        if isinstance(batch_path,str) and batch_path.startswith(asset_persistence.BATCH_DIR+'/'):
            try:
                batch=json.loads(asset_persistence.committed(ROOT,batch_path))
                closure=outcome=='verified' or visual=='accepted' or receipt.get('asset_complete') is True
                gate=asset_persistence.verify_batch(ROOT,batch,closure=closure)
                require(gate['pass'],'asset persistence: '+'; '.join(gate['errors']))
                if batch.get('stage')!='accepted': require(visual=='open' and not closure,'asset runtime acceptance pending')
            except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as exc:
                require(False,'asset persistence: '+str(exc))
    options=receipt.get('options',[])
    require(isinstance(options,list) and len(options)>=2 and all(isinstance(o,dict) and o.get('id') and o.get('action') for o in options),'next options missing')
    if isinstance(options,list) and all(isinstance(o,dict) for o in options):
        require(len({o.get('id') for o in options})==len(options) and sum(o.get('recommended') is True for o in options)==1,'options need distinct IDs and one recommendation')
    return {'pass':not errors,'errors':errors,'scope':'structural only; evidence/permissions/beauty need independent verification'}

def main():
    p=argparse.ArgumentParser(); sub=p.add_subparsers(dest='cmd',required=True)
    sub.add_parser('state');sub.add_parser('selftest')
    sub.add_parser('v2-studio')
    q=sub.add_parser('v2-art');q.add_argument('source');q.add_argument('out');q.add_argument('evidence')
    q=sub.add_parser('execution');q.add_argument('receipt')
    q=sub.add_parser('asset-persistence');q.add_argument('--base');q.add_argument('--batch');q.add_argument('--accept',action='store_true')
    q=sub.add_parser('context');q.add_argument('--task')
    q=sub.add_parser('route');q.add_argument('--task',required=True)
    for name in ['plan','run']:
        q=sub.add_parser(name);q.add_argument('--base',default='HEAD^');q.add_argument('--head',default='HEAD')
        if name=='run': q.add_argument('--browser',action='store_true')
    q=sub.add_parser('build');q.add_argument('--check',action='store_true')
    q=sub.add_parser('doctor');q.add_argument('logs',nargs='+')
    q=sub.add_parser('audit');q.add_argument('domain',choices=['source','assets','runtime','visual','benchmark']);q.add_argument('args',nargs='*')
    a=p.parse_args()
    if a.cmd=='context': context_budget(a.task)
    elif a.cmd=='route': emit(route(a.task))
    elif a.cmd=='selftest': selftest()
    elif a.cmd=='v2-art': run_v2_art(a.source,a.out,a.evidence)
    elif a.cmd=='v2-studio': run_v2_studio()
    elif a.cmd=='execution':
        result=execution_gate(load(a.receipt));emit(result)
        if not result['pass']: raise SystemExit(1)
    elif a.cmd=='asset-persistence':
        if a.accept and not a.batch: p.error('--accept requires --batch')
        result=asset_persistence.verify_batch(ROOT,json.loads(asset_persistence.committed(ROOT,a.batch)),closure=a.accept) if a.batch else asset_persistence.admission(ROOT,base=a.base)
        emit(result)
        if not result['pass']: raise SystemExit(1)
    elif a.cmd=='state':emit(state())
    elif a.cmd=='build':build(a.check)
    elif a.cmd=='doctor':emit(doctor(a.logs))
    elif a.cmd in ['plan','run']:
        info=plan(changed(a.base,a.head));emit(info)
        if a.cmd=='run':
            if current_branch()==V2_BRANCH:raise SystemExit('Use the V2 scoped command from plan; never run V1 generators implicitly')
            start=time.monotonic()
            if info['runtime']:
                build()
                # Preserve exact candidate receipt even when the browser fails.
                (ROOT/'qa/commit-sha.txt').write_text(git('rev-parse','HEAD')+'\n',encoding='utf-8')
                (ROOT/'qa/index-sha256.txt').write_text(digest(ROOT/'index.html')+'  index.html\n',encoding='utf-8')
            focused(info['domains'],a.browser,info['paths'])
            emit({'elapsed_seconds':round(time.monotonic()-start,2),'domains':info['domains'],'result':'focused checks passed; not release'})
    elif a.cmd=='audit':
        if a.domain=='source':run(['node','tools/luna/final/ngoalong.mjs','audit'])
        elif a.domain=='assets':run(['node','tools/luna/final/ngoalong.mjs','assets',*a.args])
        elif a.domain=='runtime':run([sys.executable,'qa/nl_hero_production_browser.py',*a.args])
        elif a.domain=='visual':run([sys.executable,'tools/luna/final/ngoalong_visual.py',*a.args])
        elif a.domain=='benchmark':run(['node','tools/luna/final/ngoalong.mjs','benchmark',*a.args])
if __name__=='__main__':main()
