# A02 — exact troop identity recovery (2026-12-14)

Parent 1400d69d32096841475a6adcc421adc47449b612, R4 FINAL LOCK. The owner found the Barracks list and parade reused the same infantry model. Root cause: A02 card/stage/detail canvases supplied only a role (e.g. infantry), never the Mobile troop ID, and A02 used the legacy role atlas directly.

- Card, selected parade and detail now carry the exact Mobile source ID. Restore the existing 18 R11/R15/R16 original chibi sets, including distinct Bộ, Đao Binh, Tử Thần Bộ, Ưng Kiếm and Kim Bộ on the first page. No original asset bytes modified.
- Source portrait uses the existing exact ID/file crosswalk; 407/408 source records declare icons (364 distinct filenames), one missing icon (389 Hoàng Cân Lực Sĩ). Where exact original chibi exists, show it prominently on the card with source portrait inset. Otherwise use the exact source portrait as primary. Never invent an exact portrait or a unique chibi for all 408.
- Selected parade displays the source portrait and four larger native figures; original chibi preferred, otherwise explicitly labelled PREMIUM48 family/tier representative. No art for unsupported naval or excluded source records is fabricated. Detail uses the same identity path.
- Use existing source barracks test at both 1280 and 390 to verify card pixel identities and selected model, native pose controls, read-only preview, and Save v5. Preserve the original battle art tests. No mockup, no new image generation, no gameplay/combat/economy changes. Exact runtime evidence pending Actions.
