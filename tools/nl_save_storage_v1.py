"""Embed the R10 storage-only codec in the canonical base runtime.

Exact idempotent transforms; never modify gameplay, resolver or reward code.
"""
from pathlib import Path

BEGIN="// === NL-R10 SAVE STORAGE V1 ==="
END="// === END NL-R10 SAVE STORAGE V1 ==="
TOOLS=Path(__file__).resolve().parent

def change(source,old,new,label):
    if source.count(old)==1:
        return source.replace(old,new,1)
    if source.count(old)==0 and source.count(new)==1:
        return source
    raise ValueError(f"R10 storage transform {label}: old={source.count(old)}, new={source.count(new)}")

def apply_save_storage(source):
    codec=(TOOLS/"nl_save_storage_v1.js").read_text(encoding="utf-8").strip()
    if not codec.startswith(BEGIN) or not codec.endswith(END) or "</script" in codec.lower():
        raise ValueError("Invalid R10 storage source")
    if BEGIN in source or END in source:
        if source.count(BEGIN)!=1 or source.count(END)!=1:
            raise ValueError("Unbalanced R10 storage markers")
        a=source.index(BEGIN);b=source.index(END)+len(END)
        source=source[:a]+codec+source[b:]
    else:
        anchor="function nlDecodeSavedReports(record){"
        if source.count(anchor)!=1:raise ValueError("R10 decode anchor drift")
        source=source.replace(anchor,codec+"\n"+anchor,1)
    source=source.replace("value=nlParseSave(raw);","value=JSON.parse(raw);",1)
    # Also accept an HTML already assembled by the previous R10 builder.
    source=source.replace("try{return nlDecodeSavedReports(value);}catch(e){\n  // Keep the original raw archive", "try{return nlLeanSaveRecord(nlDecodeSavedReports(value));}catch(e){\n  // Keep the original raw archive",1)
    source=source.replace("nlSaveBlockedRaw:JSON.stringify(game,null,2);let blob", "nlSaveBlockedRaw:JSON.stringify(nlLeanSaveRecord(game),null,2);let blob",1)
    source=change(source,
        "function nlDecodeSavedReports(record){\n if(!record||record.battleReportsEncoding!=='keys-v1')return record;",
        """function nlDecodeSavedReports(record){
 if(record?.battleReportsEncoding==='nl-lz1')return nlSaveDecodeCompact(record);
 if(record?.battleReportsEncoding&&record.battleReportsEncoding!=='keys-v1')throw Error('Unknown replay archive encoding.');
 if(!record||record.battleReportsEncoding!=='keys-v1')return record;""","read old/new archive")
    source=change(source,
        "const reports=Array.isArray(record.battleReports)?record.battleReports:[];\n const keySet=new Set(),collect=value=>{",
        "const reports=Array.isArray(record.battleReports)?record.battleReports:[];\n const compact=nlSaveCompactReports(record,reports);if(compact)return compact;\n const keySet=new Set(),collect=value=>{","write archive")
    source=change(source,
        """function load(){
 let value;try{value=JSON.parse(localStorage.getItem(STORAGE));}catch(e){return fresh();}
 if(!(value&&(value.version===1||value.version===2||value.version===3||value.version===4||value.version===5)&&value.buildings&&value.hero&&Array.isArray(value.slots)&&Array.isArray(value.roster)&&value.slots.length===9))return fresh();
 try{return nlDecodeSavedReports(value);}catch(e){
  // Preserve campaign progress if a compact replay archive is damaged.
  value.battleReports=[];delete value.battleReportsEncoding;delete value.battleReportKeyTable;return value;
 }
}""",
        """function load(){
 let raw=null,value;
 try{raw=localStorage.getItem(STORAGE);if(raw===null)return fresh();value=JSON.parse(raw);}
 catch(e){nlSaveBlock(raw);return fresh();}
 if(!(value&&(value.version===1||value.version===2||value.version===3||value.version===4||value.version===5)&&value.buildings&&value.hero&&Array.isArray(value.slots)&&Array.isArray(value.roster)&&value.slots.length===9)){nlSaveBlock(raw);return fresh();}
 try{return nlLeanSaveRecord(nlDecodeSavedReports(value));}catch(e){
  // Keep the original raw archive byte-for-byte, block ALL automatic writes.
  // In-memory core recovery permits exporting the protected original file.
  nlSaveBlock(raw);value.battleReports=[];delete value.battleReportsEncoding;delete value.battleReportKeyTable;return value;
 }
}""","protect damaged raw")
    source=change(source,
        "function save(){try{localStorage.setItem(STORAGE,JSON.stringify(nlEncodeSavedReports(game)));return true;}catch(e){return false;}}",
        "function save(){return nlSavePersist(game);}","atomic persist")
    source=change(source,
        "function exportSave(){save();let blob=new Blob([JSON.stringify(game,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');",
        "function exportSave(){if(!nlSaveReadBlocked)save();const text=nlSaveReadBlocked&&nlSaveBlockedRaw!==null?nlSaveBlockedRaw:JSON.stringify(nlLeanSaveRecord(game),null,2);let blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');","portable export / raw recovery")
    source=change(source,
        "function resetSave(){if(!confirm('Xóa toàn bộ tiến độ và chơi lại từ đầu?'))return;",
        "function resetSave(){if(nlSaveReadBlocked)return toast('Hãy xuất Save gốc hoặc nhập Save hợp lệ trước.');if(!confirm('Xóa toàn bộ tiến độ và chơi lại từ đầu?'))return;","block destructive reset while protected")
    source=change(source,
        "const previous={game,tab,selectedStage,selectedHero,gearHero};",
        "const previous={game,tab,selectedStage,selectedHero,gearHero,readBlocked:nlSaveReadBlocked,blockedRaw:nlSaveBlockedRaw};","import state")
    source=change(source,
        "savedRaw=localStorage.getItem(STORAGE);hasSnapshot=true;\n   game=imported;",
        "savedRaw=localStorage.getItem(STORAGE);hasSnapshot=true;nlSaveImportPending=true;\n   game=imported;","stage import hydration")
    source=change(source,
        "if(!save())throw Error('Trình duyệt không ghi được Save sau khi nhập.');\n   render();",
        "nlSaveImportPending=false;nlSaveReadBlocked=false;\n   if(!save())throw Error('Trình duyệt không ghi được Save sau khi nhập.');\n   render();nlSaveBlockedRaw=null;","single commit")
    source=change(source,
        """game=previous.game;tab=previous.tab;selectedStage=previous.selectedStage;
   selectedHero=previous.selectedHero;gearHero=previous.gearHero;
   if(hasSnapshot){
    try{if(savedRaw===null)localStorage.removeItem(STORAGE);else localStorage.setItem(STORAGE,savedRaw);}
    catch{rollbackFailed=true;}
   }
   try{render();}catch{}""",
        """game=previous.game;tab=previous.tab;selectedStage=previous.selectedStage;
   selectedHero=previous.selectedHero;gearHero=previous.gearHero;
   nlSaveImportPending=false;nlSaveReadBlocked=previous.readBlocked;nlSaveBlockedRaw=previous.blockedRaw;
   if(hasSnapshot){
    try{if(localStorage.getItem(STORAGE)!==savedRaw){if(savedRaw===null)localStorage.removeItem(STORAGE);else localStorage.setItem(STORAGE,savedRaw);}}
    catch{rollbackFailed=true;}
   }
   if(nlSaveReadBlocked)nlSaveWarning('Save đang được bảo vệ do lỗi đọc. Xuất bản lưu gốc hoặc nhập bản lưu hợp lệ.');
   // Rendering may invoke legacy save hooks; stage rollback rendering as well.
   nlSaveImportPending=true;try{render();}catch{}finally{nlSaveImportPending=false;}""","rollback without overwriting original")
    source=change(source,"data=nlDecodeSavedReports(data);","data=nlLeanSaveRecord(nlDecodeSavedReports(data));","lean legacy import")
    source=change(source,"game=nlDecodeSavedReports(g);hydrateExtension();","game=nlLeanSaveRecord(nlDecodeSavedReports(g));hydrateExtension();","lean QA fixture import")
    source=change(source,"game.battleReports=game.battleReports.slice(0,5);game.version=4;save();","game.battleReports=game.battleReports.slice(0,10);game.version=4;save();","ten retained summaries")
    source=change(source,"game.battleReports.unshift(report);game.battleReports=game.battleReports.slice(0,5);battle.report=report;","game.battleReports=nlLeanReportList(game.battleReports);game.battleReports.unshift(report);game.battleReports=game.battleReports.slice(0,10);battle.report=report;","one transient full report")
    source=change(source,"decodeSavedReports:value=>nlDecodeSavedReports(value)};}", "decodeSavedReports:value=>nlDecodeSavedReports(value),encodeLegacyReportArchive:value=>JSON.stringify({...value,battleReportsEncoding:'nl-lz1',battleReports:NL_SAVE_CODEC.encode(JSON.stringify(value.battleReports))})};}", "QA legacy codec fixture bridge")
    start="function renderReplays(){"
    end="function p2LoadReplayFrame(idx){"
    if source.count(start)!=1 or source.count(end)!=1:
        raise ValueError("R10.1 report renderer anchor drift")
    a=source.index(start);b=source.index(end,a)
    source=source[:a]+"function renderReplays(){return nlLeanRenderReports();}\n"+source[b:]
    source=change(source,"value=JSON.parse(raw);","value=nlParseSave(raw);","guard local save")
    source=change(source,"validateSaveImport(JSON.parse(reader.result))","validateSaveImport(nlParseSave(reader.result))","guard portable save")
    source=change(source,"if(data.slots.some(id=>","if(data.slots.filter(id=>id!==null).length>5||data.slots.some(id=>","import army capacity")
    return source
