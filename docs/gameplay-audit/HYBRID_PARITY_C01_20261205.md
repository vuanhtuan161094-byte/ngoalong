# HYBRID-PARITY C01 — Paid enlist preserved, free militia added (2026-12-05)

## Grounded comparison
Historical Ngọa Long Mobile (2017) documents two separate ways to add soldiers: Chiêu Binh (paid in Lúa), and Nghĩa Binh (free, rate-limited). Sources:
- https://2game.vn/ngoa-long-mobile-kien-truc-post129919.html
- https://2game.vn/ngoa-long-mobile-huong-dan-thao-tac-tan-thu-post129926.html

**UNKNOWN**: exact current VNG 2026 quotas, quantities, formula, and cooldown. Never claim 2 × 80 is official. Do not borrow the similarly named but separate Tân Ngọa Long's quotas as VNG Mobile facts.

## Deliberate hybrid decision
- **PRESERVE**: paid native enlist() (600 Bạc + 450 Lương, up to 300 troops per click), no cooldown, original reserve cap, garrison, troop selection, P2, hero/gear/season/city progress. Keep the existing near-full fixed-price confirmation (player explicitly chose this UI rule).
- **ADD / SIMULATED**: Nghĩa Binh is an optional free recovery route, 2 claims per *local calendar day*, each granting up to 80 reserve soldiers, capped by actual warehouse space. No premium currency, no extra combat power and no guaranteed fee refund.
- Use a monotonic local day to prevent a backwards clock from reopening the daily quota; Save v5 additive state `nlContentC.nlMilitiaA02={day,claimed,classification}`.
- No extra reward receipts, orders, free recruit hero, or task settlement are fabricated. Repeat claims are stopped by saved quota. Not a network-authenticated anti-cheat mechanism.
- Expose this in the A02A panel and campaign recovery pane. Keep original one-game runtime and no merge.
- **QA**: real Chromium at 1280x720 tests paid enlist as before; free claims with zero Bạc/Lương; two-claim limit, Save reload, full and partial warehouse, rollback guard and geometry of the existing panel.

## Deferred, not changed
Other parity gaps (source city/commander scale, hero recruitment, compound skills, legacy item sourcing, VNG unknown formulas) remain research/targeted QA tasks. No mass rebalance or unverified VNG mimicry.
