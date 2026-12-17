# Harness V3 — decisions and evidence (on demand)
LOCKED: AGENTS.md, PRODUCT_AUTHORITY, existing release gates, B03 only, owner art approval.
PROVEN (existing evidence): CI841 native B03 11 assertions PASS at 90dd3315; overall FAIL; artifact 17141465434 not inspected. Existing scoped Playwright and production.py; no repeat native tests solely to reprove log. CI839/840 blocked hit target. Prior generic native dialog art not accepted; avoid nested dashboard boxes, synthetic evidence, forced RNG, fake parity.
EXPERIMENTAL: metadata-only registry and executable advisory route/context. Baseline old startup texts 7824 UTF-8 bytes; new all-skill startup 7032 bytes; core-only 5459 bytes (static text, not model token measurements; B03 selects all 3). Verify on real checkout, no performance/token claim. No new dependency.
Reviewed official public references 2026-12-18 (pinned repository HEADs; not full dependency/source audit):
- OpenAI Harness Engineering (2026-02-11), cookbook e072c7cf (MIT), workflow recipe 2026-08-03: map, bounded task, repository source of truth; reject auto merge/parallel agents and duplicative scaffold.
- agentskills/agentskills 83021e2b (Apache-2.0): metadata and progressive disclosure; own route, no runtime auto-discovery claim.
- obra/superpowers 522986da, superpowers-skills cdcd624a (MIT): scoped root cause and verification; no plugin install, broad TDD/subagent orchestration.
- openai/skills 49f948fa and openai/plugins 9d78bafb: game-studio directory confirmed, individual licenses/skills not fully reviewed; defer adoption of external code.
- microsoft/playwright 823033d1 (Apache-2.0): reuse browser; no duplicate automation.
- GoogleChrome/lighthouse 41d7044a (Apache-2.0): defer install, measure bottleneck first; astral-sh/ruff 21e69ecb (MIT): defer repo-wide formatting.
No external code copied, scripts executed, or packages installed. Recheck pinned source/dependency/license before adoption. REJECTED: framework cloning, new Studio, full log/HTML load, forced fixture, repeated CI without evidence, art PASS by metrics. DEPRECATED: load every skill for every task; prior V2 detail remains in Git.
