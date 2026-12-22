# Player journey — Screen 04 hero audit resume

- 2026-12-17. Owner scope: continue 615-case audit as a player journey; no reopening Progression V3, redundant QA, main merge or Codex Cloud.
- Parent HEAD `60f28c24b14f05e629704960630e4d67aad16ef1`; runtime source `78c317325659695fb9b21f50da1dfcc60b3a6f2f`, canonical CI824 run 49854248265. Parent is documentation-only lock. Canonical input artifact 17024434441 extracted and HTML SHA256 independently matched receipt `dfe414213d4445a098c833fc51960f1c93b72dc2821a06cc9de39a09c6834e86`. Focused evidence artifact 17025778873 downloaded and seven hero workspace screenshots reviewed. Job logs confirm 16 passing assertions, zero page errors, 374 unique recruit IDs (371 source adapters), six groups, unchanged Thuc starters and Zhao tutorial route. These are historical runtime results, not a new full acceptance.
- Screen 01 (CI812 owner waiver), 02 (CI814), 03 V2 (CI817) remain locked per existing documents. Progression V3 and Liu awakening scoped lock retained. Do not rerun them.
- CI824 probe opens training, development, troops, equipment, inheritance and recruit and captures screenshots; it does not execute the non-progression transactions in those panels. Do not mark all six workspaces as functionally accepted.

## Visual observations (not confirmed defects)
- H04-01: troops preview screenshot shows landscape without a visible unit; check after asset readiness before deciding if defect.
- H04-02: nation confirmation toast remains in several consecutive workspace captures; check natural dismissal rather than declaring persistent UI bug from rapid capture.
- H04-03: recruit page shows three entries per page and 125 pages for 374 heroes. Review search/filter usability during actual recruitment, not automatic redesign.

## Next unaccepted native player actions
1. Recruit Zhao via free tutorial and verify roster/receipt; search/filter and inspect locked paid recruit path without forcing progression.
2. Train a starter via visible control, verify cost, actual XP/level and updated attributes.
3. Troop preview, eligible/ineligible troop switching and commander controls; verify visible state and subsequent native consumer where accessible.
4. Equip/unequip or enhance an available item; inspect special weapon gate, inheritance and destiny in actual UI, avoid seeded claims as earned progression. Verify reload only for new transactions.

## Blockers and evidence boundary
- Original 615-case workbook could not be recovered in this session from Project/Library search. No invented case mapping or completion percentage. The four player-screen lock documents and canonical evidence determine resume position.
- Local Chromium blocked both file and loopback HTTP navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no new native transactions executed. No new CI run triggered, no gameplay code changed. Use the existing canonical targeted CI for the next narrow player actions if local runtime is unavailable; exclude locked progression transactions. Screen 04 remains OPEN.
