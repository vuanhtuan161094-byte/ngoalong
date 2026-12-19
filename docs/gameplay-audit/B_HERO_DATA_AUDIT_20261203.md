# B — hero data and execution audit
Baseline e6e68d29b069236c5f5a393d4897bd4efb3a010c. All 373 source-index IDs checked against repository file tree (373/373 detail files present); detailed content inspected for nine IDs, not 373 content-level validations. B_HERO_SOURCE_INDEX.json is a per-source-ID file inventory, not runtime acceptance. Source data already pinned in repository; no fresh Wiki crawl.
## Identity and coverage
- 373 source mini entries: Ngụy42, Thục40, Ngô41, Quần177, Trung lập73. 364 older Wiki index rows, including unresolved same display name Trương Hoành IDs 104/351; older evidence matrices/207 simulated manifest are historical layers, not additive roster totals. Projection uses unique normalized name+faction bridge, explicit leader aliases, six detail-only IDs, rejects alias collision. Product authority records 374 runtime identities; verify generated projection/runtime before claiming exact current roster. Do not merge by name alone. 
- Current raw source covers every listed detail file. Runtime projection retains growth, units, stats, skill, access, bonds, seal, weapon, stage skill/cost/access/weapons/kismets. Source file present is not proof of field completeness.
## Nine inspected source files — acquisition corrections
| Source ID | Hero | Source initial acquisition | Current known concern |
|---|---|---|---|
| 3834 | Lưu Bị | 450000 Uy danh | A01 starter exception if selected; preserve canonical liu |
| 3835 | Tôn Quyền | 500000 Uy danh | starter exception if selected; sunquan |
| 3836 | Tào Tháo | 580000 Uy danh | starter exception if selected; cao |
| 3488 | Mã Hưu | beat Mã Hưu in Mã Đằng-Thiên Thủy | extra projection generic clear gate+silver; replace with actual NPC ID when bound |
| 3531 | Vương Nguyên Cơ | city170, arena exchange | actual acquisition differs from generic campaign gate |
| 3972 | Phục Thọ | city220, arena exchange | actual acquisition differs from generic campaign gate |
| 3973 | Tào Tiết | ghép Tín Vật | source starts rank6; verify item acquisition and receipt |
| 3974 | Trương Tinh Thái | ghép Tín Vật | same |
| 3975 | Bộ Luyện Sư | ghép Tín Vật | same |
The six extras currently authored by projection with gates14/16/18/20/22/24 and Bạc2200/2500/2800/3100/3400/3700, explicitly SIMULATED. Do not blindly replace with unreachable source city170/220 under current hall cap12; normalize in A gate mapping first, preserve existing owners. Exact NPC ID, arena currency/item cost and token recipes require further binding.
## Quality, progression and skill findings
- Nine sampled details all top quality Thần Hoàng, but allowed growth ranks vary: leaders and Mã Hưu [1,2,3,5,6,7,8]; Vương Nguyên Cơ/Phục Thọ [3,5,6,7,8]; last three [6,7,8]. Do not fill missing rank4 or invent lower ranks. Nine sampled growth top rank8 has no matching rank8 viTiers entry; preserve source highest descriptive skill and inspect runtime fallback/provenance rather than inventing a stage.
- Leaders have no units array in sampled records; mobileHeroAllowedTypes returns null when missing/unmapped, which allows every type. B10 requires explicit bounded fallback eligibility rather than treating missing source as unlimited troop access. Do not guess original source restrictions.
- nlhRecruitRows uses ID dedupe and classic -> Hero207 -> mobile plus guide handling; nlhRecruitSubmit dispatches native adapter. Verify all IDs and conflicting routes, not only visible row. D03 18 vouchers ->14 source identities; preserve grant floor and no duplicate roster. 
- mobileHeroNext selects next actual source q; missing cost -> explicit simulated material; commander 10/300/380; source city scale distinct from commander. Hero level caps 40/60/110, 10 rebirths; A02/B04 city linkage remains to implement without degrading existing level. 
- Source weapon/destiny and fallback coexist. Native reset verifies receipt chain, grant floor, material ownership. Verify P2 consumers for every actual skill/rank, troop eligibility and bonds. Do not replace native P2.
## Closure order
P0 canonical ID+route audit, source-aware gate mapping and six extra acquisition corrections; P0 per-hero rank+skill consumer and missing troop restriction policy; P1 legal acquisition for all source materials/tokens, receipt refunds and skill links. Full per-ID parse and runtime exercise still open, execute with local repository in implementation. No code or UI changes.