# Runtime evidence

These are historical captures from the prior canonical one-file build (`index.html`: 84,190,371 bytes, SHA-256 `9fdb918bc47b95bd4a62840ac5d84b35b8c2a455c21551f6235b12a6373f3f31`). The current HTML is 84,199,202 bytes, SHA-256 `d9e8c25a776966cd3e6446c7875cae526f143c96fc1c9a599e99226a9ea360b6`; these receipts do not cover Ma Long, Thần Tốc, Bạch Nhẫn or Tòng Long changes. Refresh screenshots and video after a larger gameplay batch before using them for final acceptance. The captures document actual Chromium behavior for their bound build and do not establish full product completion or device acceptance.

## Runtime screens

The browser capture passed 30/30 screens at desktop `1280×720` and mobile `390×844`, including fixed-page overflow, navigation and visible subwindows. It also passed live recruitment and formation pick/save/reload interactions. Full machine-readable results and the historical canonical HTML SHA are in [screenshots/results.json](screenshots/results.json). On the current rebuilt HTML, Content C passes 260/260 with no page errors, including Ma Long Tịnh Hóa, Thần Tốc's controlled-target multiplier, Bạch Nhẫn normal/counter stacks and Tòng Long's marked buff scaling. The new HTML does not yet have refreshed screen/video receipts.

### Desktop 1280×720

- [Arena](screenshots/1280x720_arena.png) · [Barracks](screenshots/1280x720_barracks.png) · [Campaign](screenshots/1280x720_campaign.png) · [City](screenshots/1280x720_city.png) · [Equipment](screenshots/1280x720_equipment.png)
- [Formation](screenshots/1280x720_formation.png) · [Heroes](screenshots/1280x720_heroes.png) · [Journal](screenshots/1280x720_journal.png) · [Nation](screenshots/1280x720_nation.png) · [Quests](screenshots/1280x720_quests.png)
- [Replays](screenshots/1280x720_replays.png) · [Settings](screenshots/1280x720_settings.png) · [Technology](screenshots/1280x720_tech.png) · [Tower](screenshots/1280x720_tower.png) · [World](screenshots/1280x720_world.png)

### Mobile 390×844

- [Arena](screenshots/390x844_arena.png) · [Barracks](screenshots/390x844_barracks.png) · [Campaign](screenshots/390x844_campaign.png) · [City](screenshots/390x844_city.png) · [Equipment](screenshots/390x844_equipment.png)
- [Formation](screenshots/390x844_formation.png) · [Heroes](screenshots/390x844_heroes.png) · [Journal](screenshots/390x844_journal.png) · [Nation](screenshots/390x844_nation.png) · [Quests](screenshots/390x844_quests.png)
- [Replays](screenshots/390x844_replays.png) · [Settings](screenshots/390x844_settings.png) · [Technology](screenshots/390x844_tech.png) · [Tower](screenshots/390x844_tower.png) · [World](screenshots/390x844_world.png)

## P2 combat video

[Download the 1280×720 MP4](p41-combat-1280x720.mp4). It contains 52 Chromium frames sampled at 12 fps from four actual P2 engine events, including Quan Vũ’s skill hit. The [event receipt and SHA-256](p41-video-report.json) identify the exact HTML, actors, targets, hit values and empty browser-error list; video SHA-256 is `1a0cee1b096ccb84d2d34af2b7a5be6787bd87d57f828567982354a1b75ba0ed`. This is a controlled visual-clock capture, not a live-speed screen recording.

R04's actual stage 25/26 fight scenes are also available: [desktop battle](../nl-r04-pilot-desktop.png), [scout contact pose](../nl-r04-pilot-attack-contact-desktop.png), [mobile contact pose](../nl-r04-pilot-attack-contact-mobile-390.png), and [tactician callout](../nl-r04-pilot-ember-desktop.png).
