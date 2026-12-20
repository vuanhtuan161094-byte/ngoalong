/* Offline equipment art: exact Mobile ID or strictly crosswalked project ID; explicit family fallback. */
(()=>{
 const a=window.__RC_UI_ASSETS__||{},pack=__NL_ITEM_ART_PACK__;
 const c6=pack.c6;
 window.__NL_C6__=c6;
 const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 const vector=k=>pack.icons[k]||null;
 const old=k=>a['gear_'+k]||null;
 const equipmentRecords=new Map(),sourceRows=pack.mobileEquipment||[];
 const identity=(n,s,g,l)=>JSON.stringify([fold(n).trim(),s,fold(g).trim(),l]);
 const byIdentity=new Map();
 for(const source of sourceRows){
   const key=identity(source.name,source.slot,source.group,source.level);
   if(!byIdentity.has(key))byIdentity.set(key,[]);
   byIdentity.get(key).push(source);
   equipmentRecords.set('mobile-vng-equipment-'+source.sourceId,{...source,id:'mobile-vng-equipment-'+source.sourceId,source,kind:'source-id'});
 }
 for(const row of pack.equipmentRows||[]){
   // Seven exact-name/slot/level-150 Diệt Thế identities map to Ám Kim.
   const alias=fold(row.group).trim()==='diet the'&&row.level===150&&fold(row.name).startsWith('diet the ')?'Ám Kim':row.group;
   const candidates=row.group==='existing-game'?[]:(byIdentity.get(identity(row.name,row.slot,alias,row.level))||[]);
   const source=candidates.length===1?candidates[0]:null;
   equipmentRecords.set(row.id,{...row,source,kind:'source-crosswalk'});
 }
 function equipmentSource(row,id=row?.id){
   const rec=equipmentRecords.get(String(id)),source=rec?.source;
   if(!source?.icon||rec.name!==row?.name||rec.slot!==row?.slot)return null;
   const icons=window.__NL_PREMIUM_ICONS__||{},meta=icons.gearMeta?.equipment?.[source.sourceId],src=icons.equipment?.[source.sourceId];
   if(!src||!meta||fold(meta.name)!==fold(source.name)||Number(meta.quality)!==Number(source.quality)||
       (meta.icon&&meta.icon!==source.icon))return null;
   return {src,binding:rec.kind,sourceId:source.sourceId,name:rec.name};
 }
 // The approved 23 remaining IDs reuse existing representative artwork.
 // First element: optional same-slot source image; second: offline fallback.
 const representative=Object.freeze({
  "b_sword":["1","rc:gear_weapon_sword"],
  "b_spear":["6","rc:gear_weapon_spear"],
  "g_sword":["12","rc:gear_weapon_sword"],
  "g_halberd":["19","rc:gear_weapon_glaive"],
  "b_armor":["35","rc:gear_armor_breastplate"],
  "g_armor":["39","rc:gear_armor_breastplate"],
  "r_armor":["61","rc:gear_armor_breastplate"],
  "b_book":["124","rc:gear_book_tactics_scroll"],
  "g_book":["130","rc:gear_book_tactics_scroll"],
  "r_book":["139","rc:gear_book_tactics_scroll"],
  "b_horse":["67","family:horse"],
  "g_horse":["68","family:horse"],
  "r_horse":["85","family:horse"],
  "b_cloak":["95","family:cloak"],
  "g_cloak":["117","family:cloak"],
  "b_shield":["152","rc:gear_shield_dragon"],
  "g_shield":["171","rc:gear_shield_dragon"],
  "b_banner":[null,"rc:gear_artifact_command_seal"],
  "g_banner":[null,"rc:gear_artifact_command_seal"],
  "mdt-wiki-index-eq-0197":[null,"rc:gear_artifact_command_seal"],
  "mdt-wiki-index-eq-0380":[null,"rc:gear_book_tactics_scroll"],
  "mobile-vng-equipment-204":[null,"rc:gear_artifact_command_seal"],
  "mobile-vng-equipment-184":[null,"family:jade"]
 });
 if(equipmentRecords.size){
   const remaining=[...equipmentRecords.values()].filter(rec=>!rec.source?.icon).map(rec=>rec.id);
   if(remaining.length!==Object.keys(representative).length||remaining.some(id=>!Object.hasOwn(representative,id)))
     throw Error('Equipment representative ID drift');
 }
 function representativeBinding(row,id=row?.id){
   const rec=equipmentRecords.get(String(id)),choice=representative[String(id)];
   if(!rec||!choice||rec.source?.icon||rec.name!==row?.name||rec.slot!==row?.slot)return null;
   if(c6.gear[id])return {src:c6.gear[id],binding:'representative',name:rec.name,representativeSourceId:null,representativeKey:'c6:'+id,representativeMode:'project-raster'};
   const [sourceId,key]=choice,[kind,asset]=key.split(':');
   const icons=window.__NL_PREMIUM_ICONS__||{},source=sourceRows.find(x=>x.sourceId===sourceId);
   const meta=icons.gearMeta?.equipment?.[sourceId],src=icons.equipment?.[sourceId];
   const sourceMatches=source&&source.slot===rec.slot&&source.icon&&meta&&src&&
     fold(meta.name)===fold(source.name)&&Number(meta.quality)===Number(source.quality)&&(!meta.icon||meta.icon===source.icon);
   const local=kind==='rc'?a[asset]:vector(asset);
   if(!local)throw Error('Missing representative fallback: '+rec.id);
   return {src:sourceMatches?src:local,binding:'representative',name:rec.name,
     representativeSourceId:sourceMatches?sourceId:null,representativeKey:key,representativeMode:sourceMatches?'source-family':'local-family'};
 }
 function equipmentBinding(row,id=row?.id){
   return equipmentSource(row,id)||representativeBinding(row,id)||{src:equipment(row),binding:'generated-category',name:row?.name||''};
 }
 function equipment(row){
  const n=fold(row?.name),s=row?.slot;
  if(s==='horse')return vector('horse');
  if(s==='cloak')return vector('cloak');
  if(s==='banner')return vector('banner');
  if(s==='weapon')return weapon(row.name);
  if(s==='armor')return old(/\b(mu|non|khoi)\b/.test(n)?'armor_helmet':/\b(ung|giay|hai)\b/.test(n)?'armor_boots':/bao tay|thu giap/.test(n)?'armor_bracers':'armor_breastplate')||vector('medal');
  if(s==='shield')return old('shield_dragon')||vector('seal');
  if(s==='book')return old(/quat|phien/.test(n)?'book_feather_fan':'book_tactics_scroll')||vector('scroll');
  if(s==='artifact')return /an|phu|lenh/.test(n)?vector('seal'):/ngoc|chau|thach/.test(n)?vector('jade'):old('artifact_jade_ring')||vector('token');
  return vector('token');
 }
 function weapon(name){
  const n=fold(name);
  if(/\b(chuy|bong|con)\b/.test(n))return vector('mace');
  if(/\b(phu|viet)\b/.test(n))return vector('axe');
  if(/\b(thuong|mao|mau)\b/.test(n))return old('weapon_spear')||vector('token');
  if(/\b(cung|no)\b/.test(n))return old('weapon_bow')||vector('token');
  if(/\b(dao|kich)\b/.test(n))return old('weapon_glaive')||vector('axe');
  if(/\b(quat|phien)\b/.test(n))return old('book_feather_fan')||vector('scroll');
  if(/\b(sach|kinh|thu|quyen)\b/.test(n))return vector('scroll');
  if(/\b(an|phu|lenh)\b/.test(n))return vector('seal');
  return old('weapon_sword')||vector('token');
 }
 // Warehouse uses a separate source namespace; never treat a project ID as a Mobile ID.
 const itemNorm=s=>String(s??'').normalize('NFC').toLocaleLowerCase('vi-VN').trim().replace(/\s+/g,' ');
 const itemIdentity=(n,c)=>JSON.stringify([itemNorm(n),itemNorm(c)]);
 const itemSourceRows=pack.mobileItems||[],itemBySource=new Map(itemSourceRows.map(x=>[x.sourceId,x]));
 const itemByIdentity=new Map(),projectItemRows=new Map((pack.itemRows||[]).map(x=>[x.id,x]));
 for(const source of itemSourceRows){
   const key=itemIdentity(source.name,source.sourceCategory);
   if(!itemByIdentity.has(key))itemByIdentity.set(key,[]);
   itemByIdentity.get(key).push(source);
 }
 function projectItemCandidate(rec){
   // Project-authored rebirth reagent has no asserted Mobile source identity.
   if(rec.id==='nl-v3-rebirth-pill')return {source:null,kind:null,reason:'PROJECT_ORIGINAL'};
   const matches=itemByIdentity.get(itemIdentity(rec.name,rec.sourceCategory))||[];
   const byLevel=matches.filter(x=>x.level===rec.level);
   const source=matches.length===1?matches[0]:byLevel.length===1?byLevel[0]:null;
   if(source)return {source,kind:'source-crosswalk',reason:source.icon?'SOURCE_DECLARED':'SOURCE_ICON_EMPTY'};
   if(matches.length>1&&matches[0].icon&&matches.every(x=>x.icon===matches[0].icon))
     return {source:matches[0],kind:'source-shared',reason:'SHARED_SOURCE_IMAGE'};
   return {source:null,kind:null,reason:matches.length?'AMBIGUOUS_SOURCE_IDENTITY':'PROJECT_ORIGINAL'};
 }
 const projectItemCandidates=new Map([...projectItemRows].map(([id,row])=>[id,projectItemCandidate(row)]));
 // Explicit representative choices for the nine unpublished Mobile icons and
 // five project IDs with no unique usable original image.
 const missingItemFamilies=Object.freeze({
   '1087':'chest','1133':'chest','mat_107':'scroll','res_77':'token',
   'res_32':'medal','res_106':'scroll','res_103':'scroll','res_90':'token','res_78':'pouch',
   'mdt-tem-tiep-te':'token','mdt-tinh-khoang':'ore',
   'mdt-wiki-item-index-55f1eb938f263f33':'chest',
   'mdt-wiki-item-index-126bc831ad1e1f81':'ore',
   'mdt-wiki-item-index-126bc831ad1e1f81-2':'ore'
 });
 function itemFamily(row){
  const n=fold(row?.name),c=fold(row?.sourceCategory),kind=row?.effectRule?.kind||row?.kind;
  if(c==='chia khoa'||/\bchia khoa\b/.test(n))return 'key';
  // Source category takes precedence over generic OPEN_BUNDLE effects.
  if(c==='tui phuc'||c==='tui tam bao'||/\btui\b/.test(n))return 'pouch';
  if(c==='ruong'||/\bruong\b/.test(n))return 'chest';
  if(c==='an thach'||/ngoc|bao thach/.test(n))return 'jade';
  if(c==='danh pham'||/huy chuong/.test(n))return 'medal';
  if(c==='bi tich'||/binh thu|bi tich|sach/.test(n))return 'scroll';
  if(/luong|gao|thoc/.test(n))return 'grain';
  if(c==='tai nguyen'&&/bac|vang|tien/.test(n))return 'coin';
  if(c==='vat lieu'||row?.category==='material'||kind==='REFINEMENT_REAGENT')return 'ore';
  if(/lenh|phieu|an /.test(n))return 'token';
  if(c==='tai nguyen')return 'coin';
  if(kind==='OPEN_BUNDLE'||kind==='OPEN_SOURCE_BUNDLE')return 'chest';
  return 'token';
 }
 function itemBinding(row){
  const id=String(row?.id??''),mobile=row?.sourceEdition==='CURRENT_VNG_MOBILE_WIKI';
  const rec=mobile?itemBySource.get(String(row.sourceId)):projectItemRows.get(id);
  const identityOK=!!rec&&itemIdentity(rec.name,rec.sourceCategory)===itemIdentity(row?.name,row?.sourceCategory);
  const candidate=identityOK?(mobile?{source:rec,kind:'source-id',reason:rec.icon?'SOURCE_DECLARED':'SOURCE_ICON_EMPTY'}:projectItemCandidates.get(id)):null;
  const source=candidate?.source,icons=window.__NL_PREMIUM_ICONS__||{};
  const meta=source&&icons.itemMeta?.[source.sourceId],src=source&&icons.item?.[source.sourceId];
  const verified=!!source?.icon&&!!src&&!!meta&&
    itemIdentity(meta.name,meta.typeName)===itemIdentity(source.name,source.sourceCategory)&&
    (meta.quality??null)===(source.quality??null)&&(meta.level??null)===(source.level??null)&&meta.icon===source.icon&&
    (!mobile||row.sourceIcon==null||row.sourceIcon===source.icon);
  if(verified)return {src,binding:candidate.kind,sourceId:source.sourceId,sourceCandidateId:source.sourceId,sourceIcon:source.icon,reason:candidate.reason};
  const artworkId=mobile?String(row.sourceId):id;
  if(identityOK&&c6.items[artworkId])return {src:c6.items[artworkId],binding:'representative',representativeKey:'c6:'+artworkId,sourceCandidateId:null,sourceIcon:null,reason:candidate?.reason||'PROJECT_ORIGINAL'};
  const representativeKey=missingItemFamilies[mobile?String(row.sourceId):id]||itemFamily(row);
  return {src:vector(representativeKey),binding:'representative',representativeKey,
    sourceCandidateId:source?.sourceId||null,sourceIcon:source?.icon||null,
    reason:!identityOK?'IDENTITY_NOT_VERIFIED':source?.icon?'SOURCE_ASSET_UNAVAILABLE':candidate?.reason||'PROJECT_ORIGINAL'};
 }
 function item(row){return itemBinding(row).src;}
 window.__NL_ITEM_ART__=Object.freeze({equipment,equipmentSource,equipmentBinding,item,itemBinding,weapon,seal:()=>vector('seal'),registry:pack.registry});
 if(window.__P2_ENABLE_QA__){
  const rr=pack.registry;
  const counts={equipment:rr.equipment.filter(x=>equipment(x)).length,items:rr.items.filter(x=>item(x)).length,seals:rr.seals.filter(()=>vector('seal')).length};
  if(counts.equipment!==rr.equipment.length||counts.items!==rr.items.length||counts.seals!==rr.seals.length)throw Error('Item art missing');
  const audit=()=>[...equipmentRecords.values()].map(rec=>{const binding=equipmentBinding(rec);return {id:rec.id,name:rec.name,slot:rec.slot,group:rec.group,level:rec.level??null,sourceId:rec.source?.sourceId||null,expectedSource:!!rec.source?.icon,binding:binding.binding,hasArt:!!binding.src,representativeSourceId:binding.representativeSourceId||null,representativeKey:binding.representativeKey||null,representativeMode:binding.representativeMode||null,reason:rec.source?.icon?(binding.binding==='generated-category'?'SOURCE_ASSET_UNAVAILABLE':'SOURCE_BOUND'):rec.source?'SOURCE_ICON_EMPTY':rec.group==='existing-game'?'PROJECT_ORIGINAL':'IDENTITY_OR_SLOT_CONFLICT'}});
  window.__NL_ITEM_ART_QA__=Object.freeze({counts,icons:Object.keys(pack.icons),classification:'ID_BOUND_WITH_FAMILY_FALLBACK',audit,familyArt:()=>Object.fromEntries(Object.entries(pack.icons))});
 }
})();
