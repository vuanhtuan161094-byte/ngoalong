"""Rebuild candidate from 12 approved PNGs and exact-HEAD CI offline HTML. No game state mutation."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import cv2,numpy as np, hashlib,json,base64,re,zipfile,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/mnt/data')
out=Path(__file__).parent
spec=[
('a_high_detail_2d_chibi_sprite_sheet_on_a_transpare.png','INF01 INF02 INF03 INF04'),
('a_clean_game_sprite_sheet_illustration_on_transpar.png','SPR01 SPR02 SPR03 SPR04'),
('a_high_detail_fantasy_chibi_game_sprite_sheet_on_a.png','CAV01 CAV02 CAV03 CAV04'),
('a_clean_transparent_background_sprite_sheet_no_ba.png','ARC01 ARC02 ARC03 ARC04'),
('a_clean_high_detail_chibi_style_2d_game_sprite_sh.png','STR01 STR02 STR03 STR04'),
('chibi_three_kingdoms_support_sprite_sheet.png','SUP01 SUP02 SUP03 SUP04'),
('a_crisp_high_detail_chibi_game_sprite_sheet_on_a.png','DRM01 DRM02 DRM03 DRM04'),
('a_clean_high_detail_fantasy_chibi_sprite_sheet_on.png','ELT09 ELT29 ELT12 ELT23'),
('a_high_resolution_transparent_background_illustrat.png','ELT01 ELT03 ELT21 ELT28'),
('a_high_detail_2d_chibi_game_sprite_sheet_on_a_tran.png','ELT05 ELT08 ELT22 ELT30'),
('a_crisp_highly_detailed_chibi_chibi_anime_game_sp.png','ELT24 ELT16 ELT31 ELT32'),
('a_high_quality_detailed_chibi_sd_game_sprite_sh.png','ELT20 ELT27 ELT26 ELT25')]
sha=lambda b: hashlib.sha256(b).hexdigest()
with zipfile.ZipFile(root/'github-actions-artifact-15945114762.zip') as z: html=z.read('index.html').decode('utf-8')
match=list(re.finditer(r'"premium48"\s*:\s*',html)); assert len(match)==1
start=match[0].end(); pack,end=json.JSONDecoder().raw_decode(html[start:]); oldwebp=base64.b64decode(pack['webp']); base_html_hash=sha(html.encode())
assert pack['cell']==[240,120] and pack['anchor']==[120,109.5] and pack['cols']==16 and pack['rows']==6
models=pack['models']; assert list(models)==[k for _,ids in spec for k in ids.split()]
assets=out/'assets/ngoalong/premium48'; assets.mkdir(parents=True,exist_ok=True)
sprites=out/'sprites'; sprites.mkdir(exist_ok=True)
atlas=Image.new('RGBA',(3840,720)); manifest={k:pack[k] for k in ('schema','cell','anchor','cols','rows')}; audit=[]; modelmeta={}; all_frames=[]
for batch,(name,keys) in enumerate(spec,1):
 path=root/name; data=np.array(Image.open(path).convert('RGBA')); alpha=data[:,:,3]; h,w=alpha.shape; ids=keys.split(); src_hash=sha(path.read_bytes())
 # Eight seed islands, high threshold only if the image's lower row overlaps.
 for threshold in [100,180,210,230,245]:
  n,lab,st,ct=cv2.connectedComponentsWithStats((alpha>threshold).astype('uint8'),8)
  large=[i for i in range(1,n) if st[i,4]>12000]
  if len(large)==8:break
 assert len(large)==8,(batch,len(large))
 top=sorted(sorted(large,key=lambda i:ct[i,1])[:4],key=lambda i:ct[i,0]); bottom=sorted(sorted(large,key=lambda i:ct[i,1])[4:],key=lambda i:ct[i,0]); ordered=top+bottom
 seed=np.zeros(alpha.shape,np.uint8)
 for i,k in enumerate(ordered,1):seed[lab==k]=i
 # Assign each visible pixel to nearest dominant island. Drop detached low-alpha specks.
 dist,labels=cv2.distanceTransformWithLabels((seed==0).astype('uint8'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_CCOMP)
 lut=np.zeros(labels.max()+1,dtype=np.uint8)
 for i in range(1,9):lut[labels[seed==i]]=i
 ownership=lut[labels]; cleaned=(alpha>=22)&(dist<=18); crops=[]; info=[]
 for i in range(1,9):
  keep=cleaned&(ownership==i); ys,xs=np.where(keep); box=(int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)); x0,y0,x1,y1=box
  arr=data[y0:y1,x0:x1].copy(); arr[~keep[y0:y1,x0:x1]]=0
  # A very low opacity fringe is decontaminated without recoloring opaque pixels.
  arr[arr[:,:,3]<22]=0
  im=Image.fromarray(arr,'RGBA'); a=arr[:,:,3]; by,bx=np.where(a[max(0,a.shape[0]-max(12,int(a.shape[0]*.12))):,:]>150)
  pivot=float((np.percentile(bx,5)+np.percentile(bx,95))/2) if bx.size else im.width/2
  crops.append((im,pivot)); info.append({'sourceBox':list(box),'sourceEdge':bool(x0==0 or y0==0 or x1==w or y1==h),'opaquePixels':int((a>100).sum()),'seedThreshold':threshold})
 for j,ident in enumerate(ids):
  pair=[crops[j],crops[4+j]]; # fixed scale across both frames; target 100px height, 224px width, centered foot anchor
  scale=min(100/max(im.height for im,p in pair),min(112/max(1,p,im.width-p) for im,p in pair))
  v=dict(models[ident]); v['quality']='dark_chibi_candidate'; v['frames']=[]
  if ident in ('ELT16','ELT27','ELT26'):v['note']='New two-frame dark chibi artwork; visual acceptance pending.'
  for action,ix in enumerate([j,4+j]):
   im,pivot=crops[ix]; fpath=sprites/f'{ident}_{["idle","attack"][action]}.png'; im.save(fpath)
   dest=Image.new('RGBA',(240,120)); resized=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.Resampling.LANCZOS); x=round(120-pivot*scale); y=109-resized.height; dest.alpha_composite(resized,(x,y)); bbox=dest.getbbox(); assert bbox and bbox[0]>=1 and bbox[1]>=1 and bbox[2]<=239 and bbox[3]<=110,(ident,bbox)
   index=models[ident]['frames'][action]['index']; atlas.alpha_composite(dest,((index%16)*240,(index//16)*120)); frame={'index':index,'sourceSha256':sha(fpath.read_bytes())}; v['frames'].append(frame)
   audit.append({'batch':batch,'id':ident,'action':['idle','attack'][action],'index':index,'sheet':name,'sheetSha256':src_hash,'frameSha256':frame['sourceSha256'],'scale':scale,'cellBox':list(bbox),**info[ix]}); all_frames.append((ident,action,dest,index))
  modelmeta[ident]=v
 print('batch',batch,'seed',threshold,'eight sprites',flush=True)
assert len(audit)==96 and len({x['frameSha256'] for x in audit})==96 and sorted(x['index'] for x in audit)==list(range(96))
webp=assets/'premium48.webp';atlas.save(webp,'WEBP',quality=94,method=6,exact=True); raw=webp.read_bytes(); assert Image.open(webp).size==(3840,720)
manifest.update(modelCount=48,frameCount=96,atlasSha256=sha(raw),atlasBytes=len(raw),models=modelmeta,source='Dark Mischievous Chibi batches 01–12, connected-alpha extraction; original source sheet hashes in audit.json',sourceLimitations=['Local candidate; exact runtime and owner acceptance pending.','Batch 05 and 12 require separation at higher alpha threshold; potential source overlap/edge loss requires visual review.','ImageGen source edge clipping cannot be restored by cropping.'])
(assets/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');(out/'audit.json').write_text(json.dumps({'baseline':'ffafdd5fd50c5bc95e2197be1e65d7ffaa60eab3','baseHtmlSha256':base_html_hash,'oldAtlasSha256':sha(oldwebp),'atlasSha256':sha(raw),'atlasBytes':len(raw),'frames':audit},ensure_ascii=False,indent=2),encoding='utf-8')
# Exact artifact adapter: replace one embedded presentation pack only. No generated gameplay sources changed.
pack['webp']=base64.b64encode(raw).decode(); pack['models']={k:{**{a:b for a,b in v.items() if a!='frames'},'frames':[{'index':f['index']} for f in v['frames']]} for k,v in modelmeta.items()}
newhtml=html[:start]+json.dumps(pack,ensure_ascii=False,separators=(',',':'))+html[start+end:]; (out/'index.html').write_text(newhtml,encoding='utf-8'); print('atlas bytes',len(raw),'html bytes',len(newhtml.encode()),flush=True)
# Source-quality proof: all 48 pairs, scaled to the exact atlas cell format.
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14); board=Image.new('RGB',(1440,12*155),(31,36,39)); d=ImageDraw.Draw(board)
for ident,action,im,index in all_frames:
 row=index//8; col=index%8; x=col*180; y=row*155; d.rectangle((x+1,y+1,x+178,y+152),fill=(48,54,56),outline=(77,83,83)); im=im.resize((180,90),Image.Resampling.LANCZOS); board.paste(im,(x,y+22),im);d.text((x+8,y+7),f'{ident} {"Idle" if action==0 else "Attack"}',font=font,fill=(230,224,208))
board.save(out/'contact-sheet.jpg',quality=94)
# Scale test: original exact R3 rendered logical cel size, same 3x3 offsets. Not a runtime screenshot.
preview=Image.new('RGB',(1280,720),(58,61,51));draw=ImageDraw.Draw(preview); big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); draw.text((30,18),'3×3 at R3 logical scale — static atlas inspection',font=big,fill='white')
for k,ident in enumerate(['INF01','INF04','SPR04','ARC04','CAV04','ELT26','STR04','SUP04','DRM04','ELT27','ELT16','ELT31']):
 xx=110+(k%4)*300; yy=145+(k//4)*200; index=models[ident]['frames'][0]['index']; im=atlas.crop(((index%16)*240,(index//16)*120,(index%16+1)*240,(index//16+1)*120)); mounted=models[ident].get('mountedVisual') or models[ident]['family']=='cavalry'; sz=27 if mounted else 32; im=im.resize((2*sz,sz),Image.Resampling.LANCZOS)
 for dy in [-28,0,28]:
  for dx in [-38,0,38]: preview.paste(im,(xx+dx-sz,yy+dy-round(sz*109.5/120)),im)
 draw.text((xx-60,yy+43),ident,font=font,fill='white')
preview.save(out/'scale-test.jpg',quality=94)
print('source-edge flags',sum(x['sourceEdge'] for x in audit),'sha',sha(raw))
