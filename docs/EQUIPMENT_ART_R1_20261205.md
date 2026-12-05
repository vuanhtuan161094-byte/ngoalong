# Equipment art R1 — exact image catalogue and ID binding (2026-12-05)

Reviewed the actual WLY2 #148 offline HTML (SHA c68850642fe9d896c925bd0f71ad6e7131a02efa). Runtime holds 810 equipment IDs (411 project + 399 Mobile, not 810 independent designs). The old UI preferred generic gear art even when source pixels were available; hero summary name matching could omit art for occupied slots.

390 project rows have usable source icons by normalized name + slot + source quality + displayed level (including seven Diệt Thế/Ám Kim identities at level 150). 397 of 399 Mobile IDs have exact source icons. 23 IDs remain explicit family art: 19 project-original rows, project Ngọc Tỉ and Mobile Ngọc Tỉ (204), Mobile Phỉ Thúy (184), and project Báo Văn (mdt-wiki-index-eq-0380), whose preserved book slot conflicts with Mobile cloak ID 100. No slot, quality, price, stats, ownership, or Save schema change.

The 90 tuongkhi source icons are duel gear, NOT the personal weapon count. Captured hero details contain 121 personal weapon image identities. The captured client uses icons/<weapon.image>; acquire through the existing source pack and resolve by hero source ID + weapon name + exact image basename. Keep approved generated Long Đảm Thương. Unpublished personal weapon art remains explicit family art. 

Presentation-only changes: common source binding for inventory and shop cards, hero equipment, comparison images and settled forge metadata. Existing QA assertions retained. WLY2 acceptance matrix checks all 810 IDs, source availability and decoding, the 121 personal weapon downloads and actual equipment screen captures. Runtime transaction/visual acceptance still pending. Catalogue is a pre-integration reference; missing bespoke art remains open. No merge.
