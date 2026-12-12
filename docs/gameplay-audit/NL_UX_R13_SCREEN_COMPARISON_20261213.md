# UX R1.3 — screen-by-screen comparison and targeted repair candidate

Parent cc229e9380f4e98f11340e7041bbcf04ace72f77; owner asks compare and fix each screen. ONE GAME, P2, Save5, ECONOMY LOCK, 374 female heroes, no new assets, no merge. Exact CI767 and Desktop207 logs read. Downloaded and visually compared GDR10 WLY2 #229 artifact 16603968203 SHA256 03c8dcb4a2844a3935ec5d942e3b616c2fe156ddf0c8601dc3a70fd888da42f6 and R1.2 Desktop207 artifact 16628775563 SHA256 cf2d3dbbadd87e21aa3b8453425ac5b8311ee8599b16b9a02d57d541bd210258. Actual FULL OPTIONS fixtures, not earned saves. Desktop207 FULL OPTIONS 52/52 and 15 main screens PASS, City 22/22 PASS in CI767. CI767 stopped on obsolete Hero207 recruit selector; Desktop207 failed B03 actionFits:false.

| Screen | Comparison / action |
|---|---|
| City | Map and direct resource routes improved, historical narrow gate 22/22; keep. |
| Heroes | Five groups cleaner but actions clipped and roster header wraps; bounded skill region, sticky original actions and clearer roster header. |
| Training | Move contextual child buttons from body to existing dock, restore space. |
| Troops | Separate tier selection and native six-axis inspector, preserve controls and transaction. |
| Commander | Restore body height; keep shared roster. |
| Weapon/inheritance/destiny | Move contextual navigation outside full-height native shells. |
| Awakening/rewards | Restore body space, retain quality comparison and payments. |
| Hero equipment | Read-only skill guide shares bounded native workbench. |
| Tavern | Artwork/layout unchanged, migrate actual menu route. |
| Barracks | No visible regression; 179.6ms browser / 250.1ms driver. |
| Tech | No visible regression; 56.1ms browser. |
| Equipment | Same native armory; 113.5ms browser. |
| Formation | Same 3x3; 276.1ms browser, performance follow-up. |
| Campaign | Same chapter preview/launch; 246.2ms browser, performance follow-up. |
| Tower | Same first 20-floor view; no inference about all endgame routes. |
| Arena | Same NPC challenge; retain. |
| World | Same map/command deck; 263ms browser, performance follow-up. |
| Quests | Same three-column objective layout; retain. |
| Nation | Same three faction choices; retain. |
| Replays | Same empty state, FULL OPTIONS also captured populated reports/replay; retain. |
| Journal | Same Save transfer controls; retain. |
| Settings | Same audio settings; retain. |
| Combat | Same live frame and result; no new observed layout regression, no motion/VFX acceptance claim. |

QA migration: Hero207/premerge use real Tavern menu, production hero journey uses groups and shared roster; historical formation summary explicitly compatibility-only and actual deployment remains tested. No forced clicks, skipped gate or new workflow. This is a source candidate, not an exact-head runtime or performance acceptance. Remaining design improvements not automatically approved.
