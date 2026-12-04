"""R4 read-only portrait / skill preview pack; no game build or Save writes."""
import argparse, base64, hashlib, json, subprocess, sys, unicodedata
from pathlib import Path
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def fold(s): return ''.join(c for c in unicodedata.normalize('NFD',str(s).lower()) if unicodedata.category(c)!='Mn').replace('đ','d')
def preview(desc):
    # Presentation classification only: never used to resolve real combat targets.
    t=fold(desc)
    kind='magic' if any(k in t for k in ('muu cong','ke sach','muu thuat')) else 'physical' if 'vat cong' in t else 'tactic'
    pattern='heal' if any(k in t for k in ('tri lieu','hoi phuc binh luc','hoi mau')) else 'all' if any(k in t for k in ('toan phe dich','toan the dich','toan bo dich')) else 'column' if 'hang doc' in t else 'row' if 'hang ngang' in t else 'back' if 'hau tuyen' in t else 'single'
    status='burn' if 'thieu dot' in t else 'daze' if 'choang' in t else ''
    return dict(pattern=pattern,kind=kind,status=status)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);ap.add_argument('--out',type=Path,default=Path('r4-all-heroes.json'));args=ap.parse_args();root=args.root.resolve()
    art=root/'assets/ngoalong/nl_v1/portraits'; heroes={}
    for m in ['hero_art_v5.json','hero_art_v6.json']:
        heroes.update(read(art/m)['heroes'])
    assert len(heroes)==374, ('Roster drift',len(heroes))
    alpha=read(root/'data/ngoalong/alpha_content.json'); base={**alpha['skills']['heroById'],**alpha['skills']['hero207ById']}
    # The same projection used by the canonical native game. Never join heroes by fuzzy name.
    sys.path.insert(0,str(root/'tools'))
    from nl_content_c_projection import build
    projection=build(root); mobile=projection['mobileHeroSource']
    aliases=mobile['runtimeAliases']; details=mobile['details']
    out={}; stage_count=0; missing=[]; files=0
    for hid,h in heroes.items():
        row={'name':h['name'],'skills':[]}
        for k in ('character','portrait'):
            a=h[k]; path=art/a['runtimeWebp']; raw=path.read_bytes(); sha=hashlib.sha256(raw).hexdigest()
            assert sha==a['runtimeSha256'],(hid,k,'sha mismatch')
            assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP',(hid,k,'not webp')
            row[k]={'file':path.relative_to(root).as_posix(),'sha256':sha,'uri':'data:image/webp;base64,'+base64.b64encode(raw).decode('ascii')}; files+=1
        d=base.get(hid)
        if d and d.get('tag'):
            row['skills'].append(dict(key='base',name=d['tag'],kind=d['kind'],pattern=d['pattern'],mult=d.get('mult'),status=d.get('apply',''),note='Descriptor cơ sở alpha_content; không phải kết quả P2 cuối'))
        source=details.get(aliases.get(hid,''),{})
        for st in source.get('stages',[]):
            sk=st.get('skill') or {}
            if not sk.get('name') or not sk.get('desc'):continue
            row['skills'].append(dict(key='q'+str(st['q']),name=sk['name'],stage=st.get('qName') or str(st['q']),**preview(sk['desc']),visualOnly=True,note='Tên/cấp chiến pháp từ projection; hình và mục tiêu preview phân nhóm, không quyết định gameplay'))
            stage_count+=1
        if not row['skills']:missing.append(hid)
        out[hid]=row
    sha=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
    pack=dict(schema='NL_R4_NATIVE_PORTRAIT_PACK_2',source=sha,heroes=out,report=dict(heroCount=len(out),assets=files,sourceStages=stage_count,artOnly=missing))
    args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(pack,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(json.dumps(pack['report'],ensure_ascii=False))
if __name__=='__main__':main()
