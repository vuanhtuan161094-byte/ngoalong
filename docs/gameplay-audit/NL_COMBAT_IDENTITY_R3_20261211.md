# NL-COMBAT R3 — premium battlefield, hero identity and enemy counterplay
Baseline 03de8a821af282203e612039161e981dbc92d7c8. Owner C: combine A/B and enemy/Boss depth. Preserve P2, Save v5, economy lock, native rewards, 3x3 logical formation, no main merge.
 
## R3 runtime implementation
- Desktop full-strength visual squad uses four larger figures instead of nine tiny stamps; 58px infantry/foot, 52px mounted, 54px ELT26 (from 42/37/40). Distinct spacing by actual equipped family, mirrored sides, same native slot pitch. Mobile keeps existing nine-figure geometry. Fewer figures as actual HP falls, one survives visually at low positive HP. These are representative figures, not literal soldier counts.
- Different infantry/spear/cavalry stride, lunge and recovery; actual targets and native cast timing remain authoritative. Projectile trails only on ranged/magic actions; no invented extra impacts. Native damage number gets contrast stroke. Legacy source sprite fallback uses the same desktop geometry.
- Combat identity derives role(s) from actual observed event effects and hit geometry. Crowd control, morale drain, allied morale support, healing, guard, armor break and multi-target attack are separate; no new damage, ability, status or morale gain. AI explanation remains present. Eight native Boss doctrines have tactical hints based on existing policy, not guaranteed winning advice.
- Existing CI747/WLY2 223 must finish, not be cancelled. Disable cancel-in-progress for these two same-branch queues. No new QA workflow.
- Existing sample receipt records per-action roles and captures one short actual-time WebM of stage 5. Playwright video has no audio. Retain 48-model exact alpha-mask overlap checks for both sides and both poses; do not accept a larger layout merely because its dimensions changed.

## Hero role design: extend after native receipts, not before
| Role | Actual trigger/decision | Team contribution | Counterplay / failure |
|---|---|---|---|
| Vanguard | native guard, physical front hit, shield/ward | occupies front, absorbs legal attacks | armor break, appropriate damage lane, rear bypass |
| Assault | native damage single/row/column/double | short burst / finishing | shield, positioning, morale denial |
| Archer | existing rear targeting and troop rules | threatens fragile backline | protect legal target depth, counter troop, control |
| Strategist | native magic, fire/poison/control receipts | different defense lane and status pressure | cleanse, ward, interrupt via existing controls |
| Morale support | actual allied positive delta from drum/skill | enables subsequent real cast | hostile morale drain, silence, focus fire |
| Medic | actual positive healing or cleanse | sustain injured troops | burst, anti-heal only where implemented |
| Controller | actual negative status/hostile morale loss | denies opponent action or timing | resistance, cleanse, alternate attack plan |
A hero can fill several roles depending on skill, troop and observed outcome. Do not assign all 374 based on name alone. Do not treat reaching 100 morale as guaranteed cast (source cost and silence vary).

## NPC and Boss depth plan
Existing native adapter A1 has eight named Boss identities on 2,5,8,12,16,20,24,28; legacy R03 late stages and mobile route have independent existing target policies. No generic second resolver.
| Stage | Native identity | Desired tactical problem | Observable acceptance evidence |
|---|---|---|---|
| 2 | shield-wall | choose damage lane and concentrate front; defense should matter | actual Thiết Bích/guard, legal target and alternative counter formation |
| 5 | morale-lock | fight for morale; protect supporting tướng | actual drain and allied gains, cast timing, retained A/B shield/spear fixture |
| 8 | protected-rear | reach vulnerable rear while enemy protects it | actual legal target depth, Tập Kích Hậu Quân if cast, no illegal target |
| 12 | last-stand-rally | sustain/finish wounded enemy before rally | phase transition and real heal/rally receipts |
| 16 | dual-flank | protect both wings and match counters | left/right legal choices, target pressure differences |
| 20 | armored-core | break guard while resisting cavalry | native guard and attack lane, cavalry response |
| 24 | elite-five | identify priority targets and adapt deployment | actual five roles and skill use, same-power alternative build |
| 28 | final-war-drum | disrupt morale chain while maintaining own chain | actual morale control, preserved late-R03 policy |
Mobile NPC families: pressure (damage + finishing), counter (troop matchup), protect (rear support), finish (weakest legal target). Existing data and receipts must determine each. Design candidate: make the current selected profile explainable, compare existing and counter deployments at equal hero levels, gear, troops, formation bonuses and seed. Use survival, legal target, cast count, missed actions, blocked/cleansed events, morale delta and win/loss; only change an AI weight or descriptor when a reproducible defect is demonstrated. Existing 930-battle calibration/economy remains authoritative. No fixed win-rate target without owner approval.

## Proposed next design gates (not live changes)
D01: role-based skill-specific choreography, no new invented abilities; approve only after clip.
D02: two equal-power counter-deployments per representative Boss; compare native actions, not only win.
D03: source-mobile NPC profile review by family, then bounded native target-policy candidate only if actual defect. Preserve legal depth and R03 late stages. No changes to damage multiplier, morale coefficients, troop loss, resources, loot, progression or Save.

R3 is candidate code plus design, not accepted visuals, and not completed gameplay AI rebalance.