# D2 — Hero screen production evidence

This evidence belongs to the D2 hero-screen batch on `feature/ngoalong-v1-complete`. It does not represent whole-product completion or owner visual approval.

## Before and after

- Baseline: commit `6980ac1`, HTML SHA-256 `00730ece6aaa427bcba94021ec98507916dc7bc12e505e9ebaaa0bef41ec6f83`; screenshot downloaded from [the failed baseline Actions artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46392647259/artifacts/15364902189).
- Candidate: canonical offline HTML, 84,259,252 bytes, SHA-256 `8cc9b091933cf14c8393ad777329364af9331e93eba747ac8a6b205dbc26a7f9`.
- Both captures are 1280×720 with Quan Vũ selected, the same Save v5 state, and the same browser layout. `hero-before-after-review.png` places both captures side by side and includes the pixel difference image. The measured changed-luma fraction is 0.3401; this is a comparison signal, not a visual-quality score.

The rebuilt screen gives the selected hero a larger central portrait, keeps the roster and exact-ID artwork in a paged left column, summarizes combat attributes and actions, and keeps the 12 development systems in visible contextual navigation. The old screen had a smaller portrait beside long, dense attribute text. The updated view has no document overflow at the target viewport.

## Runtime verification

- `qa/nl_hero_production_browser.py`: captured all 12 hero systems at 1280×720; all screenshots bind to the candidate HTML SHA above. All captured images loaded, none were visibly broken, the document did not overflow, Chromium reported zero page errors, selected hero `guan` survived reload, and Save v5 remained active.
- `qa/cl_p4.py`: **27/27** checks passed. This includes 49 playable roster IDs, 30 exact-ID illustrated portraits, full readable names, visible pagination, free Zhao Yun and paid Huang Zhong recruitment, campaign access through its named semantic window, battle settlement, exact-once rewards, Save reload, boss retry, and 390×844 mobile bounds. The helper checks the actual selected option text in the visible campaign selector before using the stage control; stage visibility remains asserted.
- Focused action closure on the same canonical HTML SHA: `qa/nl_hero_gameplay.test.cjs` passed **15/15**. A separate visible-UI Playwright journey trained Lưu Bị from Lv1 to Lv2 for exactly 700 Bạc, then selected Thuẫn Binh through the visible selector and confirmation button for the displayed 250 Bạc. The assigned troop ID `15` reached the actual P2 unit, and Save v5 reload restored the selected hero, level and troop with zero page errors. The browser used a test-only legal wallet/barracks/commander fixture; no click handler, eligibility check or debit was bypassed. Runtime captures and exact state/cost report are in `hero-action-journey/`.
- `qa/nl_progression.py`: **24/24** focused Chromium checks passed, including buying/equipping/reinforcing a weapon through visible controls, checking the resulting hero combat stats, training through the Hero Systems UI, and Save v5 reload/migration. No page errors. Its JSON report is archived in `hero-action-journey/nl-r03-progression-report.json`.
- `qa/nl_premium_browser.py` passed **26** desktop/mobile system and battle captures using system Chromium against the local HTTP preview. The shell had no Playwright-managed browser installed and denied `file://`; this invocation supplied `/usr/bin/chromium` and the local preview without changing repository code.
- Focused hero Node checks passed on the gameplay batch: `qa/nl_heroes207_runtime_v1.test.cjs` (1,888 assertions) and the focused hero module/catalogue/development suites (12 test files, no failures). Later source changes were limited to the presentation grid and CL-P4 helper/report fix; the affected browser gates were run again against the resulting HTML.
- Production Controller selftest and focused hero plan/run passed for source commit `47b4c03`. The canonical `production.py build` then completed successfully after the final CSS/helper changes and emitted the HTML SHA above.
- Existing `tools/game-production/assets.py inventory/contact` generated a 12-screen contact sheet from the 12 raw runtime captures in `hero-systems/`.

## Remaining limits

- Exact-ID portrait and full-body art remains absent for Mã Hưu, Vương Nguyên Cơ, Phục Thọ, Tào Tiết, Trương Tinh Thái, and Bộ Luyện Sư. No unrelated art was substituted. `ART HOLD` remains active.
- A few development detail panes use their existing internal scrolling/pagination. This evidence verifies the primary hero screen has no page-level overflow and captures every tab; it does not claim every advanced pane is fully reviewed for aesthetics or owner-approved.
- Final QA-only follow-up commit: `83fd91f6829aef9e5100f7ba447d2e8a68ff4010`. [Exact-SHA focused Actions run 46403179705](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46403179705) passed; its targeted hero production step, CL-P4 browser gate, and both uploads passed. The historical `game` job was skipped by branch policy and is not reported as a pass.
- The [playable candidate artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46403179705/artifacts/15371007523) (`muu-dinh-tam-quoc-premerge-playable-candidate`) contains the one-file HTML, 84,259,252 bytes with SHA-256 `8cc9b091933cf14c8393ad777329364af9331e93eba747ac8a6b205dbc26a7f9`; it was downloaded and hashed against the local build. The [focused evidence artifact](https://github.com/vuanhtuan161094-byte/ngoalong/actions/runs/46403179705/artifacts/15370782752) contains exact-run QA reports and captures. Broader G01–G09 and full-product regression remain outside this D2 screen batch.
- Elapsed time was not reliably measured. Two bounded refinement rounds were made after the first screen pass: the desktop action grid was adjusted, and the CL-P4 roster assertion helper was corrected after it returned IDs instead of name records.

## Files

- `before-hero-1280x720.png`, `after-hero-1280x720.png`, `hero-before-after-review.png`: same-state desktop comparison.
- `hero-systems-contact-12.png`, `hero-systems/`, `hero-systems-inventory.json`, `hero-screens-report.json`: 12 actual runtime screens and toolkit inventory.
- `cl-p4-report.json`, `cl-p4-campaign-1280x720.png`, `cl-p4-campaign-mobile-390x844.png`: gameplay test results and desktop/mobile evidence.
- `hero-action-journey/`: actual training and troop-selection screenshots, Save v5/P2/cost assertions, and the 24-check equipment/training integration report, bound to the canonical HTML SHA above.
