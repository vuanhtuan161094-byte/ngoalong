# F02 R12 — Cinematic Chapter II source candidate

Baseline: 40edd509336fd44e473b9159880d7206f91f10a5. Owner-approved mockup is a layout/art reference, not a baked UI. This change is Chapter II only, on the existing feature branch.

- Native alpha catalogue is the authority for eight chapters, 28 stages; Chapter II is stages 3–5, Hồ Chẩn, Hoa Hùng, Lý Giác. The presentation falls back to the existing layout if the catalogue or native DOM is inconsistent.
- Separate existing campaign scene, F03 art_gate architecture sprite (representative), original catalogue portraits (exact ID/unique name binding only), and native PREMIUM48/original-source troop previews are reused. No new character art or fictitious stage nodes, rewards, stars or chests.
- Navigation delegates to existing native stage buttons; unavailable chapters remain disabled. All original stage buttons and native launch/reward DOM nodes remain in the existing runtime. 3×3 grid has only the occupied native scouting cells, not nine invented generals.
- Primary map and battle-preview panel target no scrolling. Long native V2/preparation detail is available in contextual tabs; secondary detail may scroll. No change to P2, economy, reward settlement, Save v5, CI config or main.
- Runtime acceptance remains pending. Verify actual 1280×720 screenshot for all three selected/locked state cases, scene readability, exact portrait bindings, 3×3 scouting, native reward quantities and launch. Verify that the contextual tactical/preparation views retain their native actions. No chapter expansion or production release until owner reviews exact-head evidence.

Implementation environment: GitHub source edit; production WLY2 pack and browser build must be verified by the existing CI. No local browser acceptance claimed.
