# E — economy/item design closure audit
Baseline 2208e459772c3dfbb87fa0f24cca0c043559926a. Design lock approved; implementation and exhaustive merged-ID inventory remain open. No gameplay edits.
Evidence: E_ECONOMY_ITEM_DESIGN_DECISIONS_20261203.md (historical counts); A_UNLOCK_REGISTRY_AUDIT_20261203.md (31 scoped buildings); TOTAL_GAMEPLAY_AUDIT_20261203.md; direct source inspection tools/nl_classic_phase_a.js 105–173 and tools/nl_content_c_runtime.js 370–410, 830–865, 3034–3105, 3300–3330.
## Confirmed source observations
- Classic resource bar reads game.silver/grain/prestige and nested merit/orders. payment wrapper checks merit before delegating and subtracts only after success. Legacy iron/wood remain compatibility resources. Full payment graph not inspected.
- Tax entry points share allowance via nlATaxRemaining, combining native and scoped counters; native tax path has daily receipt guard and simulated rewards. Verify reverse entry point and date boundary.
- Hero awakening materials use a named wallet and simulated silver quote limited by current next-rank shortage. Awakening stores rank/material receipts; reset quote verifies contiguous receipts and grant floor. Do not unify this wallet with stacks without explicit crosswalk.
- Elite buys/consumes use nlItemConsumableApi and mobile-vng-item-ID stacks; upgrade checks scoped hall level, records timed operation. Hall cap12 vs source openLevel180/185 remains unreachable candidate (A audit); resolve shared gate in implementation, no arbitrary conversion.
- NPC drops join source map/NPC/item/category/name key. Missing binding yields UNRESOLVED_SOURCE_ITEM_BINDING, not a grant. Bound rates clamp 0–100, p2Random; generic pool requires exactly 32 IDs; default quantity 1 explicitly simulated. Map achievement recognition matches named currencies; soul default is simulated. Repeat is 3 successful clears per NPC, no daily reset in observed path. First clear adds several advanced currencies; all consumers require audit.
- Native finishBattle is documented sole owner by adapter; source does not establish end-to-end atomic grant/replay.
## Resolution policy for historical data exceptions
| Exception | Count | Design disposition |
|---|---:|---|
| Shop costType0 unresolved | 22 | Preserve original row, verify wallet/amount via source and current binding; never interpret unknown as free. If unavailable, separate bounded simulated price or legal alternative route, provenance explicit. |
| Reverse drop rate drift | 5 | Compare same source edition and stable identity; prefer pinned exact rate if confirmed; no averaging. |
| Reverse drop NPC absent | 29 | Crosswalk raw vs projection identities; if unresolved, retain reference row and use legal fallback only if item otherwise unreachable. |
| Reverse drop NPC found/item unmatched | 33 | Resolve composite ID; do not match names alone or invent source drop. |
| Generic material pools | 4 forward rows | Preserve explicitly simulated 32-ID pool only where generic source identity unknown; verify all IDs and consumers. |
| Refinement weights | 2 pools (1.10 / 1.08 sums) | Preserve raw values. If mutually exclusive weights confirmed, derived probability w/sum(w); if independent rolls confirmed, use source independent probability semantics. Until confirmed, do not label either as exact source odds. |
| 585 typed fallback routes | historical | Verify ID existence, acquisition gate, positive cost where relevant, actual use/sink and reachable earned path; typed fallback is not acceptance. |
## Implementation register
E-P0 canonical resource/transaction owner and receipts incl. overflow, retry, migration; E-P0 producer escrow vs legacy tick/offline cap; E-P0 earned acquisition for progression-critical materials incl. elite gate; E-P1 all 31+7 city actions/prerequisites/costs/consumer; E-P1 merged gear/item identities, 7 slots, legal source/sink and advanced systems; E-P1 shop/drop/refinement exceptions above. Keep source exact vs derived vs project simulated vs unknown separate. No free unknown items, no numerical rebalance. The above resolves policy only, not individual records; no claim 22 costs or 2 pools corrected, no per-ID exhaustive validation or browser acceptance. Continue F.
