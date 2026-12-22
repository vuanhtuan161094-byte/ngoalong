# A — unlock registry audit (source inspection, not exhaustive runtime verification)
Baseline 42a60557d7f3f88964f87872d21bdc75fe1b3464. Values are current code/data, NOT newly approved balance. Scope: major gate families, all 31 scoped city catalogue rows, all 12 hero-system catalogue entries; individual hero/item/gear/troop/quest predicates and native base start/arena/research rules need full enumeration in implementation.
## Current progression axes
- tools/nl_classic_phase_a.js: compatibility milestone min(28,max(unique legacy clears,Mobile clear count)); keep legacy gate migration only; don't cap true campaign progress.
- tools/nl_content_c_runtime.js: mobileCommanderLevel=min(440,max(10,stored level,10+2*unique Mobile clears)); not city hall. Mobile campaign readyNpc checks sourceUnlockLevel against commander level and prior NPC in same map. At earned minimum, commander 300/380/400/440 need 145/185/195/215 unique clears respectively (assuming no larger saved level). These are derived arithmetic, not newly chosen milestones.
- city catalog_v1.json hall cap 12. Original Mobile Wiki research city 300/380/400 is a distinct source scale. Do NOT equate to existing hall or commander without explicit conversion and gate ownership.
- CRITICAL: mobile_elite_v1.json has 20 appearances with openLevel values 0,1,180,185; mobileEliteUpgrade reads game.nlCity.levels.nl_city_hall. 180/185 unreachable with scoped hall cap 12 under normal progression unless another lawful route is proven. Candidate repair: normalized gate mapping combining actual city and commander/campaign progression; preserve source value for display/provenance, no numerical mapping assumed yet. Test both gates, old Save ownership, all appearance IDs.
## Hero-system current compatibility gates
| Clear band | Systems | Additional predicate |
|---|---|---|
| 0 | hero, training, equipment, formation, rewards, recruit | owned or native source eligibility, cost, cap, item/slot |
| 3 | troops | actual troop lineage, role, eligibility/payment |
| 6 | personal commander | simulated max 5; distinct from elite |
| 8 | specialWeapon | source rank/commander gate/cost, fallback max 6; source weapon up to 10 |
| 12 | inheritance | exact seal rank if source, fallback max 5 |
| 16 | awakening | fallback orange hero Lv20 and 16 clears, gold Lv30 and 22 clears |
| 24 | destiny | source rank and commander predicate, fallback max5 and one equipped |
Source awakening predicate mobileHeroCanAwaken checks ownership, valid next rank, commander gate 10 for q<7, 300 for q=7, 380 for q>=8 and material wallet. Outer panel compatibility gates and action predicates must be reconciled; source and fallback both exist. Source Wiki city thresholds 300/380/400 are research facts, not direct current hall rules. Source destiny choice data varies by hero. Train batch 1/5/10; cap from nlClassicGrowthPolicy: 40 normal, advanced 60+5*rebirth count up to 110, 10 rebirths. Breakthrough after 12 clears and level40; rebirth resets level1/XP0, 2000 silver+500 merit, native gate. These are project rules.
## Scoped city catalogue gates
| Requirement | Buildings (IDs suffix after nl_city_) | Cap |
|---|---|---|
| none | ironworks,mill | 5 |
| legacy barracks Lv1 | depot | 5 |
| legacy academy Lv1 | workshop | 5 |
| hall1 | hall,residence,treasury,tax_office | hall12; others6 |
| hall2 | granary,shop,drillground,bank,warehouse | 6 |
| hall3 | trade_society,hunting,mint,military_office,general_altar | 6 |
| hall4 | state_office,manor,trial_tower,engraving,stable | 6 |
| hall5 | soul_hall | 6 |
| hall6 | naval_port,naval_drill,cargo_port,dock | 6 |
| hall7 | navy_hall,navy_warehouse,lighthouse | 6 |
All 31 entries; 7 separate legacy facility records, their native upgrade predicates still to enumerate. Do not conflate building access and activity access (tower building vs challenge). Keep six-hour scoped escrow/manual harvest and separate legacy tick.
## Other code-confirmed gates
- World exterior lease/patrol/trade: completed(2), respective limits/cost; lease 1 order, 3h; city move requires destination gate and faction compatibility and fee.
- Advanced event completed(2); dispatch/guild/trial completed(4), guild non-neutral, trial 3/day; family owned, completed(8), manor>=1, hero>=15; heir completed(16), bond>=3, manor>=2, daily<3, rank<=10 and fixed path.
- Troop trial: eligible trial ID, not already won, clear1, >=1 order; not unrestricted recruitment.
- Khoa kỹ: academy level vs next tech level using R03 academyLevelsPerTechLevel; exact tech-specific cap and Bạc/Chiến công cost.
- Tower catalogue trial_tower_v1.json native20, max500; 21–100 project simulation, 101–500 generated simulation. Correct prior E04 UI statement '20 floors'; preserve actual expanded content, no new floor data. Do not claim 500 floors verified reachable.
- Recruitment nlhRecruitRows dedupes presentation by ID, prioritizes classic onboarding, Hero207, Mobile, guide paths; nlhRecruitSubmit dispatches adapter. Native eligibility/cost/receipt audit per ID remains open. Keep existing routes; do not infer UI dedupe = transaction closure.
- Native base arena, weekly, starter choices, individual troop/gear/item and advanced gates need source enumeration and earned-play verification; registry is not comprehensive across every record.
## Priority fixes
P0 reachable elite gate; P0 one source for preview/execution and no duplicate ownership; P0 split true campaign progress vs legacy milestone; P1 explicit hall cap/development mapping; P1 native activity gates and recovery proof. No numeric changes authorized here.
## Luna handoff correction
F04 tower reference 20 means native baseline only; actual project catalogue extends to 500. Use runtime data, don't truncate UI to 20. G02 nation neutral state remains. Presentation owner should read this audit before implementation.