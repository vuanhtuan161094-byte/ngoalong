# CL-P4 female V5/V6 visual identity closure — 2026-12-05

- Goal: keep Ngọa Long heroine assets V5/V6 (including explicitly selected art revisions) on the legacy CL-P4 roster; no gameplay or stable ID changes.
- Old renderer: `nlhArt(id)` only read canonical 374-ID art pack, while CL-P4 adds separate historical IDs. 32 historical CL-P4 IDs had no alias even though an exact source heroine exists, leaving letter-only fallback. Three original fictional generals (heiyu, lingyun, yunxi) have no unique approved V5/V6 record, so they **must not** borrow another character's art.
- Fixed via `NLH_CL_P4_HEROINE_ART_IDS`: 10 existing historical ID aliases + 22 CL-P4-added historical ID aliases; preserves original role, skill, army, faction, Save v5 and every payment. Source heroine images remain the approved compiled registry; no male atlas returned to runtime. Named spelling variants: Trương Cáp→Trương Hợp, Văn Xú→Văn Sửu, Giả Hủ→Giả Hử.
- Correct full-name display: only the 1280px Royal Crimson hero roster label CSS is revised; no extra roster slots or gameplay.
- Original CL-P4 assertions for all 49 IDs and 30 original illustrated portraits remain; add stronger **46/49 historic source-identity portrait** acceptance. Screenshot evidence: `qa/hero-production/cl-p4-roster-desktop.png` and per-page failure captures from `qa/cl_p4.py`; no test bypass.
- Pre-fix Chromium diagnosed exactly two clipped names (Tôn Thượng Hương, Hoàng Nguyệt Anh), and 35 portrait fallbacks (32 historical plus three fictional), at source HEAD 681095d.
- Exact-HEAD CI statuses must be checked separately; this document never claims that a pending workflow passed.
