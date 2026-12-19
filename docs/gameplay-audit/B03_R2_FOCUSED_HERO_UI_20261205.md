# E04 B03-R2 — Focused heroine presentation (2026-12-05)

User direction: hide the permanent side hero list; separate combat attributes into a window shown only on click. The default hero screen now gives the V5/V6 heroine the entire main presentation area.

The Royal Crimson compositor reuses the native roster and native stat DOM in an on-demand 4×2 portrait chooser and a battle attribute dialog. Those native panels are never reimplemented, duplicated, nor allowed to mutate Save. The 12 system buttons, source portraits, troop stats, 49-hero roster and combat remain unchanged. When selecting another system (Training, Equipment, etc.), its existing workbench remains visible, while the roster is available via the same button.

Interaction: choose **Đổi võ tướng** to open the roster, choose **Thuộc tính chiến đấu** to view stats, close via X/backdrop/Escape. Paged roster remains open between page clicks and closes when a hero is selected. This is transient UI state only.

QA: CL-P4 retains the original 49-card, 46-portrait, 32-alias and combat/campaign assertions while adding hidden-by-default, open/close stat-dialog and picker-paging checks with screenshots. Hero-production journey selects via the visible on-demand picker. No gameplay or Save changes; no merge.