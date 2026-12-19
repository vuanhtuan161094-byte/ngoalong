# D — TOTAL COMBAT SYSTEM DESIGN (pending owner approval)
Baseline 4e28c27499e4b7dd13b54f3bd9ac53b190cc9c62. A–C locked. No code changes. Existing native P2 remains authoritative; standalone resolver_v2/tactical_ai_v2/pve_director_v2 historical isolated tests are not full runtime proof. Generator wires native target/skill/hit/action, then Content C wraps p2Status/p2Morale/p2Skill/p2Hit/p2Perform/p2Target. Existing source morale adapter uses native base cap130, source cap clamped up to200, source cost clamp100–200; exact mechanics audit needed, do not extend to all high source costs by assumption. p2Perform temporarily gates skills by morale, preserves normal action for silence, restores state, applies native trait/elite/book/passive actions, counter/reflection/death/periodic/reactive phases. Risks: effect order, duplicate event mutation, nested triggers and wrapper precedence, not confirmed bugs.
320 source effect IDs indexed in reference-only research; D02 historical batch added 102 adapters, cannot subtract to infer unresolved runtime count; 13 project effects, six legacy+seven additive bridge. Keep source effect IDs distinct, not blanket activation. Existing NPC exact parity waiver stands. Need generated live descriptor audit, owner/rank-specific skills and tests after D lock; no new combat engine.
## D01 — Quyền sở hữu chiến đấu
A replace native with standalone resolver; B one native P2, use other modules only as adapters or research; C multiple engines. Recommendation B.

## D02 — Lượt và thứ tự
A realtime; B existing turn/round, speed and native tie rules, deterministic replay; C alternating whole sides. Recommendation B.

## D03 — Điều khiển
A manual skill buttons; B automatic per-unit actions and morale skills, player prepares lineup and build; C hybrid manual interrupts. Recommendation B.

## D04 — Sĩ khí
A fixed 100 for all; B source-specific costs/caps via native morale path, bounded fallback; silence blocks skill not normal action, no double charge; C remove morale. Recommendation B.

## D05 — Mục tiêu và vị trí
A any living enemy; B native front/depth protection, row/column/all and explicit source exceptions; C random all targets. Recommendation B.

## D06 — Sát thương và phòng thủ
A replace with new formula; B native physical/tactic/magic lanes, source coefficients and legal modifiers counted once; no hidden new global counter; C single damage stat. Recommendation B.

## D07 — Chí mạng, né, phản kích
A guaranteed; B source/native probability, explicit RNG and event record, bounded fallback; no recursive unlimited counter; C remove. Recommendation B.

## D08 — Buff/debuff
A one common duration; B per-ID/per-instance polarity, stack, cap, expiry, dispel/immunity and source conditions; C blanket refresh/stack all. Recommendation B.

## D09 — Kích hoạt phức tạp
A generic once per turn; B native phase/hit-specific triggers, ordered bounded reactive queue, no double proc; C ignore secondary conditions. Recommendation B.

## D10 — Chữa trị, khiên, hồi sinh
A unlimited; B source/native eligibility and caps, HP/troop bounds, explicit event order, revival only if supported; C remove all sustain. Recommendation B.

## D11 — AI/NPC/Boss
A exact all NPC Wiki skills required; B preserve known source descriptors and existing legal role-matched bounded fallback for missing NPC skills per owner waiver; AI no illegal targets/hidden power; C random generic skills. Recommendation B.

## D12 — Kết quả và replay
A separate replay simulation and payouts; B one native settlement and receipt, immutable event playback, preserve losses/XP/rewards once; C replay omitted. Recommendation B.

After D approval: build actual phase/event ordering table from live source, per-ID source/adapter/missing matrix, bounded trigger contract, source morale cost/cap exceptions, settlement and replay evidence. Then E economy/items. Numeric tuning remains bounded and explicit; no deep economic rewrite.