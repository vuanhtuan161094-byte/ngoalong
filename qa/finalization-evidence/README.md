# Runtime evidence

Captured from the canonical one-file build (`index.html` SHA-256 `c9e31cc0515fd4d5fa8fc305aafb7cbf832ac75b56f25a171fabc1a3e1ae5b09`). The 30 desktop/mobile screen captures and P2 video were generated from this exact HTML. These files document actual Chromium runtime behavior; they do not establish full product completion or device acceptance.

## Runtime screens

The browser capture passed 30/30 screens at desktop `1280×720` and mobile `390×844`, including fixed-page overflow, navigation and visible subwindows. Full machine-readable results are in [screenshots/results.json](screenshots/results.json). The focused gameplay gates separately cover formation selection, Save-v5 reload and replay.

### Desktop 1280×720

- [Arena](screenshots/1280x720_arena.png) · [Barracks](screenshots/1280x720_barracks.png) · [Campaign](screenshots/1280x720_campaign.png) · [City](screenshots/1280x720_city.png) · [Equipment](screenshots/1280x720_equipment.png)
- [Formation](screenshots/1280x720_formation.png) · [Heroes](screenshots/1280x720_heroes.png) · [Journal](screenshots/1280x720_journal.png) · [Nation](screenshots/1280x720_nation.png) · [Quests](screenshots/1280x720_quests.png)
- [Replays](screenshots/1280x720_replays.png) · [Settings](screenshots/1280x720_settings.png) · [Technology](screenshots/1280x720_tech.png) · [Tower](screenshots/1280x720_tower.png) · [World](screenshots/1280x720_world.png)

### Mobile 390×844

- [Arena](screenshots/390x844_arena.png) · [Barracks](screenshots/390x844_barracks.png) · [Campaign](screenshots/390x844_campaign.png) · [City](screenshots/390x844_city.png) · [Equipment](screenshots/390x844_equipment.png)
- [Formation](screenshots/390x844_formation.png) · [Heroes](screenshots/390x844_heroes.png) · [Journal](screenshots/390x844_journal.png) · [Nation](screenshots/390x844_nation.png) · [Quests](screenshots/390x844_quests.png)
- [Replays](screenshots/390x844_replays.png) · [Settings](screenshots/390x844_settings.png) · [Technology](screenshots/390x844_tech.png) · [Tower](screenshots/390x844_tower.png) · [World](screenshots/390x844_world.png)

## P2 combat video

[Download the 1280×720 MP4](p41-combat-1280x720.mp4). It contains 52 Chromium frames sampled at 12 fps from four actual P2 engine events, including Quan Vũ’s skill hit. The [event receipt and SHA-256](p41-video-report.json) identify the actors, targets, hit values and empty browser-error list; this capture SHA-256 is `daaf95894052e62305f15993da9449f0b3aa6e554dde394a5b832f27894f036c`. This is a controlled visual-clock capture, not a live-speed screen recording.
