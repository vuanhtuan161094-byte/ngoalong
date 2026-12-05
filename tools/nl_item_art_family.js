/* Original offline item icon library; family illustrations, not exact source art. */
(()=>{
 const a=window.__RC_UI_ASSETS__||{},pack=__NL_ITEM_ART_PACK__;
 const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 const vector=k=>pack.icons[k]||null;
 const old=k=>a['gear_'+k]||null;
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
 function item(row){
  const n=fold(row?.name),c=fold(row?.sourceCategory),kind=row?.effectRule?.kind||row?.kind;
  if(/chia khoa/.test(n+' '+c))return vector('key');
  if(/ruong/.test(c+' '+n)||kind==='OPEN_BUNDLE')return vector('chest');
  if(/tui/.test(c+' '+n))return vector('pouch');
  if(/an thach|ngoc|bao thach/.test(c+' '+n))return vector('jade');
  if(/danh pham|huy chuong/.test(c+' '+n))return vector('medal');
  if(/bi tich|binh thu|sach/.test(c+' '+n))return vector('scroll');
  if(/luong|gao|thoc/.test(n))return vector('grain');
  if(/bac|vang|tien/.test(n)&&/tai nguyen/.test(c))return vector('coin');
  if(/vat lieu/.test(c)||row?.category==='material'||kind==='REFINEMENT_REAGENT')return vector('ore');
  if(/lenh|phieu|an /.test(n))return vector('token');
  if(/tai nguyen/.test(c))return vector('coin');
  return vector('token');
 }
 window.__NL_ITEM_ART__=Object.freeze({equipment,item,weapon,seal:()=>vector('seal'),registry:pack.registry});
 if(window.__P2_ENABLE_QA__){
  const rr=pack.registry;
  const counts={equipment:rr.equipment.filter(x=>equipment(x)).length,items:rr.items.filter(x=>item(x)).length,seals:rr.seals.filter(()=>vector('seal')).length};
  if(counts.equipment!==rr.equipment.length||counts.items!==rr.items.length||counts.seals!==rr.seals.length)throw Error('Item art missing');
  window.__NL_ITEM_ART_QA__=Object.freeze({counts,icons:Object.keys(pack.icons),classification:'FAMILY_ILLUSTRATION'});
 }
})();
