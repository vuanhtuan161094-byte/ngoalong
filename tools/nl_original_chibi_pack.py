"""Original R11/R15/R16 art, exact Mobile source IDs; no gameplay mutations."""
import base64
import hashlib
import json
from pathlib import Path

# Explicit Vietnamese name aliases from the original R11 handoff to the
# Mobile Wiki IDs. Do not infer a different grade/elite from a shared role.
R11={
 "1":("bo","Bộ"),"2":("dao_binh","Đao Binh"),"3":("tu_than_bo","Tử Thần Bộ"),
 "4":("ung_kiem","Ưng Kiếm"),"5":("kim_bo","Kim Bộ"),"14":("trung_bo","Trùng Bộ"),
 "15":("thuan_binh","Thuẫn Binh"),"24":("dang_giap","Đằng Giáp"),
 "25":("thach_giap","Thạch Giáp"),"26":("thuy_bo","Thủy Bộ"),
 "34":("ho_viet_trao","Hổ Việt Trảo"),"64":("ho_luc_si","Hổ Lực Sĩ"),
 "65":("ban_ho_ve","Bàn Hộ Vệ"),"67":("lang_tu_si","Lang Tử Sĩ")
}
POSES={"idle_00","idle_01","attack_anticipation","attack_contact","attack_recovery","hit","skill","death"}
def build_pack(root:Path):
    base=root/"assets/ngoalong"
    load=lambda p:json.loads(p.read_text(encoding="utf-8"))
    source=load(root/"data/ngoalong/modules/troops/mobile_units_v1.json")
    def frame(folder,path,digest):
        raw=(folder/path).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==digest,path
        assert raw[:8]==b"\x89PNG\r\n\x1a\n" and int.from_bytes(raw[16:20],"big")==128 and int.from_bytes(raw[20:24],"big")==128,path
        return base64.b64encode(raw).decode("ascii")
    out={}
    r11=base/"infantry_r11"
    units={u["id"]:u for u in load(r11/"manifest.json")["units"]}
    assert len(units)==14
    for sid,(ident,name) in R11.items():
        row=source["units"][sid];u=units[ident]
        assert row["name"]==name and row["type"]==1 and u["state"]=="VISUAL_CANDIDATE",sid
        out[sid]={"id":ident,"sourceId":sid,"family":"infantry","pack":"R11",
                  "frames":{"idle_00":frame(r11,u["idle"]["path"],u["idle"]["sha256"]),
                            "attack_contact":frame(r11,u["attack"]["path"],u["attack"]["sha256"])}}
    r15=base/"troops_r15_spear";m=load(r15/"manifest.json")
    assert source["baseRuntimeRoleMap"]["spear"]=="10" and source["units"]["10"]["type"]==2
    frames={f["id"]:frame(r15,f["path"],f["sha256"]) for f in m["frames"]}
    assert set(frames)==POSES
    out["10"]={"id":"thuong","sourceId":"10","family":"spear","pack":"R15","frames":frames}
    r16=base/"troops_r16_core";m=load(r16/"manifest.json")
    hashes={f["path"]:f["sha256"] for f in m["files"]}
    for sid,family,ident,typ in [("11","cavalry","ky_binh",3),("12","archer","cung_binh",4),("13","strategist","quan_van",5)]:
        assert source["baseRuntimeRoleMap"][family]==sid and source["units"][sid]["type"]==typ
        u=next(x for x in m["units"] if x["id"]==ident)
        frames={f["action"]:frame(r16,f["file"],hashes[f["file"]]) for f in u["frames"]}
        assert set(frames)==POSES
        out[sid]={"id":ident,"sourceId":sid,"family":family,"pack":"R16","frames":frames}
    # R16 is complete; Quan Van uses its exact independent original frame.
    # All unmapped IDs keep the existing art.
    assert len(out)==18 and sum(len(v["frames"]) for v in out.values())==60
    # DTA02 candidate: original isolated idle only; the renderer falls back to idle
    # during genuine attack events. Keep all historical packs and HOLDs untouched.
    dta=base/"troops_dta02"; m=load(dta/"manifest.json")
    assert m["status"]=="PARTIAL_VISUAL_CANDIDATE_NOT_IN_GAME" and m["cell"]==[128,128]
    assert hashlib.sha256((dta/"dta02_idle.webp").read_bytes()).hexdigest()==m["atlas_sha256"]
    wanted={"16":("Trùng Thương","spear",2),"17":("Trùng Kích","spear",2),"20":("Nỏ Binh","archer",4)}
    assert set(x["id"] for x in m["models"])==set(wanted) and len(m["models"])==3
    assert set(m["hold_ids"])=={"60","61","62","63","66"}
    for u in m["models"]:
        sid=u["id"]; name,family,typ=wanted[sid]; row=source["units"][sid]
        assert sid not in out and row["name"]==name and row["type"]==typ and row["tier"]==u["tier"]==1
        assert u["role"]==family and u["status"]=="VISUAL_CANDIDATE" and u["pose"]=="idle"
        out[sid]={"id":"dta02_"+sid,"sourceId":sid,"family":family,"pack":"DTA02",
                  "frames":{"idle_00":frame(dta,"sprites/"+sid+"_idle.png",u["sprite_sha256"])}}
    assert len(out)==21 and sum(len(v["frames"]) for v in out.values())==63
    return out
