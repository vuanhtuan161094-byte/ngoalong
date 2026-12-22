#!/usr/bin/env python3
"""Offline visual inventory of every existing packed effect, no generated artwork."""
import base64,io,json,os,hashlib
from collections import Counter
from pathlib import Path
from PIL import Image,ImageDraw
OUT=Path('qa/vfx-native-r2')
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 pack=json.loads(Path(os.environ['NL_WLY2_PACK']).read_text())
 rows=[];effects=pack['effects']
 assert len(effects)==265,len(effects)
 entries=sorted(effects.items())
 for start in range(0,len(entries),30):
  chunk=entries[start:start+30];sheet=Image.new('RGB',(1200,180*6),'#181b22');draw=ImageDraw.Draw(sheet)
  for j,(key,a) in enumerate(chunk):
   raw=base64.b64decode(a['webp']);im=Image.open(io.BytesIO(raw)).convert('RGBA')
   assert a['frames']>0 and im.width==a['cols']*a['cell'] and im.height>=((a['frames']+a['cols']-1)//a['cols'])*a['cell'],key
   cells=[]
   for k in range(a['frames']):
    c=a['cell'];x=(k%a['cols'])*c;y=(k//a['cols'])*c;cel=im.crop((x,y,x+c,y+c))
    box=cel.getchannel('A').getbbox();cells.append((k,cel,0 if not box else (box[2]-box[0])*(box[3]-box[1])))
   valid=[z for z in cells if z[2]>0]
   samples=[valid[0],max(valid,key=lambda z:z[2]),valid[-1]] if valid else []
   ox=(j%5)*240;oy=(j//5)*180;draw.rectangle((ox+3,oy+3,ox+236,oy+176),outline='#505867')
   draw.text((ox+8,oy+8),key,fill='white');draw.text((ox+8,oy+26),f"{a['frames']} frames / {len(valid)} visible",fill='#b5c5d6')
   for i,(_,cel,_) in enumerate(samples):
    cel.thumbnail((74,118));sheet.paste(cel,(ox+5+i*78+(74-cel.width)//2,oy+48+(118-cel.height)//2),cel)
   category='cast' if key.startswith('TX_sf_') else 'impact' if key.startswith(('TX_hit_','TX_hit1_','TX_hit2_')) else 'status' if key.endswith('_BUFF') else 'numbered' if key.startswith('txf_') else 'skill' if key.startswith('TX_skill_') else 'other'
   rows.append(dict(id=key,category=category,frames=a['frames'],visibleFrames=len(valid),sampleIndices=[z[0] for z in samples],sha256=hashlib.sha256(raw).hexdigest(),review='VISUAL_REVIEW_PENDING',sheet=start//30+1))
  sheet.save(OUT/f"source-effects-{start//30+1:02}.jpg",quality=92)
 (OUT/'inventory.json').write_text(json.dumps(dict(total=len(rows),categories=dict(Counter(x['category'] for x in rows)),effects=rows,gaps=pack.get('gaps',[])),indent=2))
 print('Existing source effects inventoried:',len(rows))
if __name__=='__main__':main()
