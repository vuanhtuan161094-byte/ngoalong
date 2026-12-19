# E04 screen contracts

| ID | Screen | Baseline numbered runtime reference | Mandatory correction / action contract |
|---|---|---|---|
| A01 | Thành trì | 01 | City catalogue + legacy; retain all routes, architecture hit targets and native gates. Do not hardcode seven buildings. |
| A02 | Doanh trại | 06,29 | Native reserve/evolution and troop controls; central window; no duplicate army state. |
| A03 | Thành chính | 01,29 | Unify hall level with native palace; actual upgrade quote, prerequisites and construction state. |
| A04 | Nông trại | 01,29 | Legacy auto tick; separate mill escrow/manual harvest. Never duplicate income. |
| A05 | Chợ | 01,29 | Legacy market plus actual buy_grain/sell_grain actions; use engine quote/cooldown; no auction. |
| A06 | Mỏ | 01,29 | Legacy mine, ironworks and exterior silver lease are different owners; do not conflate. |
| A07 | Học viện | 18,29 | Native academy gate and research route; no second research economy. |
| A08 | Tửu quán | 02 | One recruitment owner shared with B01; no duplicate catalog. |
| B01 | Chiêu mộ | 02 | 374 IDs; name/faction/source filter, page, actual gate/cost/owned state; no gacha. |
| B02 | Danh mục | 03,27 | True roster count and pagination; real faction/quality; no unsupported SSR/SR. |
| B03 | Hồ sơ sở hữu | 03 | ID-specific art/stats/skills; seven gear slots; routes C/D; no invented talents. |
| B04 | Chưa sở hữu | 27,02 | nlhRecruitGate; actual source/requirements/cost; no fabricated shard system. |
| B05 | Chiến pháp | 03,27 | Exact source descriptions/effects; no upgrade or change unless native supports. |
| B06 | Kết quả chiêu mộ | 02 | Display only successful native transaction; no duplicate grant or automatic shards. |
| C01 | Huấn luyện | 04 | nlhTrainQuote/Batch; actual cap and batch sizes; no invented EXP books. |
| C02 | Giác ngộ | 05 | Native awakening states, material gate, source effect; no fabricated purple ranks. |
| C03 | Binh chủng | 07,06 | Eligible troops/tier/six native attributes, exact quote and change action. |
| C04 | Thống soái | 08 | Actual personal commander and elite functions; no fake army-wide modifiers. |
| C05 | Thưởng phát triển | 26 | 28 campaign milestones and existing material shop; no extra achievements. |
| D01 | Trang bị | 09 | Native catalogue filters, paging and existing item actions; no unverified dismantle. |
| D02 | Kho đồ | 28 | Actual stack quantities/capacity/use; no fake 500 cap. |
| D03 | Trang bị tướng | 13,09 | R3 art only; mandatory seven slots, compatible owned inventory, current vs replacement comparison, native equip/unequip in same window. |
| D04 | Cường hóa | 09,13 | Actual item-specific cap/cost/effect; source max 425 where rule applies; no invented failure chance. |
| D05 | Vũ khí đặc biệt | 10 | Per-ID source weapon or fallback; separate from normal slots. |
| D06 | Ấn kế thừa | 11 | Per-ID source seal and effect level; no faction-wide seal substitution. |
| D07 | Mệnh cách | 12 | Source options take precedence; fallback three choices, only one equipped; actual gate. |
| E01 | Bày trận | 16 | R2 art; exactly nine positions, at most five generals; rear left, front right; reserve roster; native placement. |
| E02 | Trận pháp | 25,16 | 10 base IDs and 24 presets are not 34 independent formations; use actual selector and effects. |
| E03 | Chiến đấu | 30 | R2 art; full battlefield, discrete slot-bound detachments, readable troop counts and event-driven damage; preserve native turn/target/speed; no RTS/manual skills. |
| E04 | Kết quả trận | 30 | Use settled reward and actual outcome; no invented rating or duplicate reward. |
| E05 | Replay | 22,30 | Native recorded replay only; no reward on playback; no fake seek if unsupported. |
| F01 | Chinh phạt | 17 | Route chapter/stage from source and Save; no fabricated chapter rewards. |
| F02 | Chọn ải | 17 | Exact stage ID, enemy, gate, loot; native launch, no fictitious stars/attempts. |
| F03 | Thế giới | 19 | Actual CITY topology, move/lease/harvest, fees; no invented territorial multiplayer. |
| F04 | Tháp | 14 | Actual 20 floors and native daily limit, milestone rewards; not 50 floors. |
| F05 | Đấu trường | 15 | Offline NPC opponents, actual score and limits; no online matchmaking/shop assumptions. |
| G01 | Khoa kỹ | 18 | TECHNOLOGY/R03 and academy gate; silver and merit costs; no fake tech dependencies. |
| G02 | Quốc gia | 21 | Actual faction/start flow; preserve neutral state where supported, no invented alliance; confirm destructive restart. |
| G03 | Nhiệm vụ | 20 | Native tasks, progress, claim and routing; no fake objectives. |
| G04 | Chiến báo | 22 | Recorded list, empty state, native replay access. |
| G05 | Nhật ký | 23 | Native log, export/import/reset Save v5; destructive confirmation. |
| G06 | Thiết lập | 24 | Actual sound settings and preview only; no invented account/graphics. |
| G07 | Menu tổng | 01 | Concept only: central compact menu of existing destinations; preserve dock; no unsupported mail/events/friends. |
