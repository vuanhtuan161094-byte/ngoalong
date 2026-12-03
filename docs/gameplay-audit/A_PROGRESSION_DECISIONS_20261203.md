# A01–A12 — progression design decisions (pending owner approval)

## A01 — Khởi tạo
Preserve current country/start flow and stable hero IDs. Owner choice: A retain current start; B choose country and one of existing eligible starters, no extra free roster; C unrestricted free selection. Recommend B if native routes support; otherwise A. Do not assume new grant.

## A02 — Thành Chính
A campaign alone; B hall level as development cap plus source prerequisites, campaign for exploration; C independent parallel caps. Recommend B. Reuse unified hall, no duplicate upgrade.

## A03 — Mở khóa
A retain 28 compatibility as sole gate; B source-backed gates where supported plus mapped missing milestones, separate compatibility and actual NPC/map progress; C remove gates. Recommend B. Audit 300/380/400 source vs runtime before mapping; no wholesale imported thresholds.

## A04 — Chiến dịch
A both primary campaigns; B Mobile primary, legacy migrated/compatibility only or explicitly distinct activity; C remove legacy data. Recommend B. Preserve existing clears, receipts and no duplicate rewards.

## A05 — Core loop
A campaign only; B city + hero + troops + campaign + optional side systems; C forced daily activities. Recommend B.

## A06 — Đầu game
A existing guided journey no free extra; B short optional guided objectives using native actions, first-clear rewards only; C gifted premium heroes/resources. Recommend B. No new tutorial reward duplication.

## A07 — Trung kỳ
A time-based; B milestone based (actual maps, city levels, eligible troop/hero development); C unrestricted access. Recommend B; no numerical thresholds until source gate inventory.

## A08 — Hậu kỳ
A finish campaign then stop; B optional existing tower/arena/world and renewable capped development, then G design; C new infinite difficulty now. Recommend B. No new system before G.

## A09 — Hằng ngày
A mandatory login/activities; B optional daily/weekly with current caps and reset semantics; C unlimited repeat. Recommend B.

## A10 — Offline
A preserve current scoped city six-hour cap and legacy rules; B remove cap; C extend cap now. Recommend A. Distinguish escrow vs auto accrual; E reviews tuning.

## A11 — Thất bại
A current recovery only; B guaranteed path via existing renewable production, reserve, eligible low-stage activities, no free infinite grants; C free automatic refill after every loss. Recommend B. Prove recovery from low-resource Save without exploit.

## A12 — Save
LOCKED: one Save v5 and storage key, stable IDs, additive migration, receipt idempotency, no data loss. No owner choice required.

Owner reply choices A01–A11; A12 locked. These are design proposals, not authorization to alter runtime. Exact source costs, thresholds and starter eligibility to be audited before implementation. Prior document proposal numbering differs; these IDs follow latest owner-requested A01–A12 roadmap. No gameplay code in this commit.