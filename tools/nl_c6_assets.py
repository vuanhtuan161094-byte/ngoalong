"""Compile approved cell routes into the single offline game's presentation pack."""
import base64, io, json, hashlib
from PIL import Image

def compile_atlases(root):
    def read(path):
        return json.loads((root/path).read_text(encoding="utf-8"))
    a,b,c,e,f,g=[read('data/ngoalong/total_c%d_bindings.json'%i) for i in (1,2,3,7,8,10)]
    sheets={**a['sheets'],**b['sheets'],**c['sheets'],**e['sheets'],**f['sheets'],**g['sheets']}
    hashes={d['path']:d['sha256'] for i in (1,2,3,7,8,10) for m in read('docs/art/asset-persistence/NL_TOTAL_C%d.json'%i)['assets'] for d in m['derivatives']}
    cache={}
    def raw(k):
        path=sheets[k]['path']
        data=(root/path).read_bytes()
        if hashlib.sha256(data).hexdigest()!=hashes[path]:
            raise ValueError(path)
        return data
    def encode(data):
        return base64.b64encode(data).decode('ascii')
    def cell(k,i,png=False):
        s=sheets[k]
        if k not in cache:
            cache[k]=Image.open(io.BytesIO(raw(k))).convert('RGBA')
        im=cache[k]
        w=s['cell']; h=s.get('height',w)
        assert im.size==(w*s['columns'],h*s['rows']) and 0<=i<s['columns']*s['rows']
        x=i%s['columns']*w;y=i//s['columns']*h
        tile=im.crop((x,y,x+w,y+h))
        box=tile.getchannel('A').point(lambda p:255 if p>24 else 0).getbbox()
        assert box and min(box[0],box[1],w-box[2],h-box[3])>=2,(k,i)
        buf=io.BytesIO()
        if png:
            tile.save(buf,'PNG')
            return encode(buf.getvalue()),box
        tile.save(buf,'WEBP',lossless=True)
        return 'data:image/webp;base64,'+encode(buf.getvalue())
    icons={}; gear={}; items={}; models={}; fx={}; impact={}
    for k in ['GEAR','OTHER','FIX','AT','SP03','SP05','SP06','PAIR']:
        for row in sheets[k]['cells']:
            if row.get('status')=='HOLD_EDGE':continue
            sid=str(row['id']);i=row['index']
            if k=='SP05' and sid!='203':continue
            if row['pose']=='icon':
                dest=gear if k=='GEAR' or sid in ('b_spear','mobile-vng-equipment-184') else items
                assert sid not in dest
                dest[sid]=cell(k,i)
                continue
            m=models.setdefault(sid,{'frames':{},'rects':{}})
            pose=row['pose']
            assert pose not in m['frames']
            data,(l,t,r,bottom)=cell(k,i,True)
            scale=.91/max(r-l,bottom-t)
            m['frames'][pose]=data
            m['rects'][pose]=[-(l+r)*.5*scale,-bottom*scale,320*scale,320*scale]
    for key,value in a['aliases'].items():
        if key!='b_sword':
            dest=gear if value in gear else items
            dest[key]=dest[value]
    assert len(gear)==22 and len(items)==15 and len(models)==9
    for k in ('HERO','HUD','TIP','STATE','CONTROL','PLATE','BARS'):
        for row in sheets[k]['cells']:
            key=row['key']
            if k=='CONTROL' and key not in ('close','help'):continue
            if k=='PLATE' and key not in ('tooltip','title','red','hover','pressed','disabled'):continue
            if k=='BARS' and key not in ('xp','hp','morale'):continue
            icons[k+'_'+key]=cell(k,row['index'])
    for k in ('A05','A08','A09','A10'):
        for sid in sheets[k]['ordinaryIds']:
            assert sid not in impact
            impact[sid]=k
    for k in ('A05','A08','A09','A10','AURA','FX0','FX1','FX2','FX3','SIG','V0','V1','V2','V3','V4'):
        s=sheets[k]
        fx[k]=dict(webp=encode(raw(k)),cols=s['columns'],cell=s['cell'],frames=s['rows']*s['columns'])
    signatures={row['key'].lower():row['index'] for row in sheets['SIG']['cells']}
    assert len(signatures)==16 and set(signatures.values())==set(range(16))
    for index in signatures.values():
        cell('SIG',index)
    registry=read(g['registry'])
    skills=registry['skills']
    audit=read(registry['source'])['routes']
    if len(skills)!=583 or len(audit)!=registry['rows'] or set(skills)!={r[4].split(' · ')[0].strip().lower() for r in audit}:
        raise ValueError('C9 skill coverage drift')
    if sorted(v[0] for v in skills.values())!=list(range(583)) or len({tuple(v[1:]) for v in skills.values()})!=583:
        raise ValueError('C9 duplicate recipe or tile')
    for k in ('V0','V1','V2','V3','V4'):
        a=fx[k]
        with Image.open(io.BytesIO(raw(k))) as im:
            if im.size!=(a['cols']*160,sheets[k]['rows']*160):
                raise ValueError(k)
    return dict(skills=skills,signatures=signatures,icons=icons,gear=gear,items=items,models=models,fx=fx,impact=impact)
