# E04 TOTAL PREMIUM VISUAL CLOSURE — art-only handoff / ID audit

Audit source: 1e23455c3fb9166104574a660517cf78f8fca97c. Date 2026-12-04. Scope: existing E04 only; ONE GAME, Save v5, Web desktop only; no E05, gameplay edits, merge, Codex Cloud or replacement of approved art. This is an audit and production queue, NOT visual acceptance or new runtime art. Luna owns UI integration; art lane owns standalone masters and derivatives. Use the existing canonical build and no invented gameplay IDs.

## Verified baseline (metadata, not pixel acceptance)
- E04 manifest: 43 screens; 91 screenshots, source 5e740ed830392b116896df497be7d96ce82ee938; not exact current HEAD evidence.
- V5 45, V6 329, unique manifest IDs 374; each manifest entry checked for character and portrait metadata: 374. Six historical gap IDs now present in V6. Do not regenerate approved portraits; verify actual binding, file hashes and appearance separately. R4 Native VFX remains unchanged pending exact runtime verification.
- Royal Crimson equipment atlas: 16 framed category derivatives, NOT individual equipment coverage. Keep original masters. Long Dan spear separate existing master/derivative; reuse if approved. Existing assets include nation backdrops, barracks/campaign scenes, tavern hostess/interior (candidate extracted layers requiring review), SVG ornament kit and fonts.
- City presentation code tools/nl_city_art_v1.js has env.buildings lookup and resource-icon fallback. Do not claim every building is missing: resolve existing art, provenance, visible aliases and runtime binding first.

## B01 — Building catalogue audit (38 source IDs)
Status for every row: CHECK_EXISTING (not missing confirmed). These are catalogue IDs, not proof of all being visible map anchors. Do not alias palace/tavern or walls incorrectly; inspect runtime map and city details with Luna. Prioritize dedicated building silhouettes over resource icons. 

| ID | Name | Queue |
|---|---|---|
| market | Chợ | CHECK_EXISTING |
| farm | Nông Trại | CHECK_EXISTING |
| mine | Mỏ | CHECK_EXISTING |
| academy | Quân Sư Phủ | B01-A01 candidate; check existing first |
| barracks | Doanh Trại | B01-A01 candidate; check existing first |
| walls | Tường Thành | CHECK_EXISTING |
| lumberyard | Lâm Trại | CHECK_EXISTING |
| nl_city_ironworks | Lò Luyện Thiết | CHECK_EXISTING |
| nl_city_mill | Cối Xay Lương | CHECK_EXISTING |
| nl_city_depot | Quân Nhu Doanh | CHECK_EXISTING |
| nl_city_workshop | Xưởng — Công Tượng Phường | B01-A01 candidate; check existing first |
| nl_city_hall | Thành Chính | B01-A01 candidate; check existing first |
| nl_city_residence | Dân Cư | CHECK_EXISTING |
| nl_city_treasury | Ngân Khố | CHECK_EXISTING |
| nl_city_tax_office | Tài Vụ | CHECK_EXISTING |
| nl_city_granary | Kho Lương | CHECK_EXISTING |
| nl_city_shop | Cửa Hiệu | CHECK_EXISTING |
| nl_city_drillground | Thao Trường | CHECK_EXISTING |
| nl_city_bank | Tiền Trang | CHECK_EXISTING |
| nl_city_trade_society | Thương Xã | CHECK_EXISTING |
| nl_city_hunting | Rừng Săn Bắn | CHECK_EXISTING |
| nl_city_mint | Xưởng Đúc Tiền | CHECK_EXISTING |
| nl_city_military_office | Quân Sự Phủ | CHECK_EXISTING |
| nl_city_general_altar | Tướng Đài | CHECK_EXISTING |
| nl_city_state_office | Quốc Chính | CHECK_EXISTING |
| nl_city_manor | Dinh Phủ | CHECK_EXISTING |
| nl_city_trial_tower | Tháp Thí Luyện | CHECK_EXISTING |
| nl_city_engraving | Khắc Văn | CHECK_EXISTING |
| nl_city_stable | Mã Trường | CHECK_EXISTING |
| nl_city_soul_hall | Võ Hồn | CHECK_EXISTING |
| nl_city_warehouse | Kho | CHECK_EXISTING |
| nl_city_naval_port | Hải Cảng | CHECK_EXISTING |
| nl_city_naval_drill | Thao Trường Thủy Quân | CHECK_EXISTING |
| nl_city_cargo_port | Cảng Hàng Hóa | CHECK_EXISTING |
| nl_city_dock | Bến Thuyền | CHECK_EXISTING |
| nl_city_navy_hall | Thủy Sư Đường | CHECK_EXISTING |
| nl_city_navy_warehouse | Kho Hải Quân | CHECK_EXISTING |
| nl_city_lighthouse | Hải Đăng | CHECK_EXISTING |

### B01-A01 controlled render prompt (only for confirmed gaps)
Original premium hand-painted 2.5D isometric architecture asset atlas for Muu Dinh Tam Quoc, Royal Crimson Three Kingdoms fantasy strategy game, square canvas, strict 2x2 evenly sized cells, each independent fully visible silhouette with 12% empty safe padding on all sides, no touching cells. Camera consistent elevated three-quarter view, orthographic, roof geometry and footprint readable, same lighting upper left. Top left: nl_city_hall, imperial main hall, grand tiered crimson lacquer roof and gold ridge ornaments, raised stone terrace. Top right: barracks, military barracks with armored gate, training yard, racks and banners, disciplined compact silhouette. Bottom left: academy, strategist academy with scholarly pavilion, scroll motifs and bronze instruments. Bottom right: nl_city_workshop, artisan workshop with forge chimney, roofed working area, tool racks. Materials aged dark crimson lacquer, warm antique gold, carved timber, grey stone, muted jade details. Hand-painted cinematic game asset quality, believable architectural proportions, clean edges, no full background, plain neutral background suitable for alpha extraction, no labels, no text, no UI, no frame, no figures, no borders, no cropped roof or foundation. Match scale and camera across all four assets; each building occupies its own cell only.

Review a single atlas before further renders. If an ID already has approved dedicated art, substitute only another confirmed missing building and explicitly revise cell mapping. Retain original master, crop each cell separately, preserve full building and alpha, record actual dimensions, hashes, exact prompt, original provenance and stable ID. No baked label or frame. Review one 4-panel runtime screenshot after Luna integrates; a source atlas is not runtime acceptance.

## B02 — Equipment separation
Existing 16 category art files under assets/ngoalong/ui/royal-crimson/equipment-atlas/icons/:
- armor-boots.webp
- armor-bracers.webp
- armor-breastplate.webp
- armor-helmet.webp
- artifact-command-seal.webp
- artifact-jade-ring.webp
- artifact-pearl-necklace.webp
- artifact-phoenix-hairpin.webp
- book-feather-fan.webp
- book-tactics-scroll.webp
- shield-dragon.webp
- support-war-drum.webp
- weapon-bow.webp
- weapon-glaive.webp
- weapon-spear.webp
- weapon-sword.webp

Keep originals; audit real item IDs against authoritative inventory runtime (not the older reference index). Separate standalone transparent object, quality frame, background and VFX; do not pretend framed category art is per-item identity. Never assign a different named signature item as exact-ID art. Missing exact art may be honestly labelled category fallback. Derive actual rarity/upgrade presentation from native values without changing rules. No invented gear slot or rarity. Crop individually; do not remove item edges. 

## B03 — Hero development
System IDs from hero_systems_v1.json:
- specialWeapon: Vũ Khí Đặc Biệt
- inheritance: Ấn Kế Thừa
- destiny: Mệnh Cách
- formation: Trận Pháp
Material IDs: inheritanceSeal, destinyJade (plus other native materials only if used by the screen). The inheritance seal is NOT the military seal catalogue. Render original standalone seal/jade/ornament only after mapping current native UI states. No embedded text or fake level/stat.

## B04 — Military seals and formations
Military seal IDs from mobile_seal_v2.json (audit existing first):
- 1001: Phá Giáp Ấn
- 1002: Xung Trận Ấn
- 1003: Thiên Cơ Ấn
- 1004: Hồi Xuân Ấn
- 1005: Bích Lũy Ấn
- 1006: Bối Thủy Ấn
- 1007: Tuyệt Kế Ấn
- 1008: Kiên Nghị Ấn
- 1009: Tinh Binh Ấn
- 1010: Văn Thao Võ Lược
- 1011: Song Toàn
- 1012: Dũng Mãnh
- 1013: Cố Nhược Kim
- 1014: Không Sơ Hở
- 1015: Kiên Cố
- 1016: Thiết Bích Liên Doanh — Ngư Lân Trận
- 1017: Tinh Mang Ngự Tinh — Chùy Hành Trận
- 1018: Phong Đích Quán Nhật — Phong Thỉ Trận
- 1019: Bàn Thạch Kinh Tương — Cơ Hành Trận
- 1020: Kim Tỏa Trường Xà — Trường Xà Trận
- 1021: Hạc Dực Thiên La — Hạc Dực Trận
- 1022: Nhạn Hành Kinh Hồng — Nhạn Hành Trận
- 1023: Hổ Thao Xu Cơ — Hổ Thao Trận
- 1024: Hãm Trận Huyền Qua — Huyền Tương Trận
- 1025: Bách Chiến Câu Việt — Câu Hành Trận
Formation adapter V2 families spear/shield/arc/fish/goose/turtle × plans van/dieu/thu/kich (24 preset keys). These are not interchangeable with the ten named linked formations in the seal catalogue; resolve the active UI and source before binding. Use native 3×3 slot metadata, no art-invented positions or bonuses.

## B05 — Remaining E04 screen-by-screen visual closure
Reuse 43-screen manifest and 91 captures; inspect current runtime rather than re-rendering full mockups. Check fonts/contrast, cropping, alignment, stable labels, art identity, spacing, modal bounds, loading/empty/locked states. Preserve native controls and existing visuals that pass. R4 embedded cut-in typography, larger hero art and hold duration per approved style; never invent actions/damage. 

## Handoff contract for Luna
- Art lane supplies exact source ID, original asset, derivative, alpha, file hash, source/provenance, status; Luna binds only verified IDs using existing presentation adapters and canonical builder. No simultaneous edit of shared runtime files by art lane.
- One batch review = one composite with four ACTUAL runtime captures (not a generated concept); include source SHA, screen ID and any fallback, verify 1280×720 and no clipping. Keep raw screenshots separate. A green technical CI is not visual approval. No HTML delivery requested in this review lane.
- Status vocabulary CHECK_EXISTING / NEED_ART / SOURCE_READY / RUNTIME_BOUND / VISUAL_PASS. Do not advance status without evidence. Current status AUDIT_PARTIAL: no new art, no fresh visual screenshots, no full ID-to-runtime inventory join, no direct acknowledgement from Luna. Next step: verify B01-A01 existing building candidates, then produce missing art only.
