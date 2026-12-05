# Warehouse item art R1 — source reuse and full runtime audit (2026-12-05)

Scope: 669 project playable + 746 current Mobile Wiki identities = 1,415 rendered warehouse IDs. The 674 historical reference-only catalogue records are not separate visible warehouse cards. All changes are presentation and QA only, no catalogue, balance, source mechanics, Core, Save v5 or main merge.

Source evidence: captured item-detail.json and normalized Mobile source have matching name/category/quality/level/icon metadata for all 746 IDs. 737 declare valid source icons (482 distinct item image basenames), nine declare none. Acquire through the existing approved offline source pack, deduplicating downloads. No new generated art.

Project crosswalk: NFC, case-insensitive, whitespace-normalized name + category, disambiguate by displayed level when multiple candidates exist; when remaining candidates share the exact same icon basename use source-shared provenance rather than claim exact identity. Do not remove Vietnamese diacritics (Tiếu Thạch and Tiêu Thạch are distinct). 663 project IDs have source-crosswalk candidates; one shares a source image; five require representative art.

Expected source-enabled bindings: 737 source-id + 663 source-crosswalk + 1 source-shared + 14 representative. These counts are source-data expectations, not yet proof of successful download or runtime decode. Missing downloads keep explicit representative fallback and fail the full-source acceptance count; ordinary offline builds without the optional pack remain functional.

Nine source rows without a published image: 1087 Quà Giác Ngộ; 1133 Quà Rèn Đúc Tự Chọn; mat_107 Binh Thư Yếu Lược fragment; res_77 Cống hiến; res_32 Danh Phẩm; res_106 Kinh Nghiệm Chinh Chiến; res_103 Mảnh Binh Thư Ngẫu Nhiên; res_90 Quốc lực; res_78 Vật Tư. Five project rows: Phiếu tiếp tế sắt, Tinh khoáng rèn luyện, Quà Giác Ngộ, and the two ambiguous Nghiên Ma Sa IDs (mat_21 vs mat_22). Existing family illustrations supply representatives; unique bespoke artwork is not required for functional coverage.

Warehouse card art and the existing detail dialog preserve source/representative metadata. WLY2 existing equipment browser QA now also audits the actual full warehouse catalogue, checks decode and read-only Save invariance, and captures wiki, shop, owned bag and detail screens using an isolated fixture. Existing equipment checks are unchanged. Runtime acceptance pending exact commit CI evidence.
