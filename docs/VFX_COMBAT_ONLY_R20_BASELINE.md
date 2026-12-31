# Combat VFX only — R20 production reset

R20 baseline 32a5ccf0fe2e517277df2f068c1bf6daf036300b; parent R21 6a6f8a364764872def602e2cab692c8dbd18fc62 is preserved in history without force push. R21 additions deliberately excluded by using the R20 tree. No Spine, hero, UI, troop, gameplay or save changes from R20.

{
  "reviewedPacked": 265,
  "coreAtlases": 84,
  "cast": 22,
  "impact": 43,
  "skill": 8,
  "status": 11,
  "adaptations": 20,
  "registeredAdaptations": 20,
  "profiles": 14,
  "hd": 42,
  "selectedIds": 62,
  "existingCatalogueNames": 583
}

Source-based visual review, not exact modern skill mapping. Directional projectile uses actual P2 targets; explicit status/heal rows remain authoritative; fullscreen only for confirmed damage recipients with the configured threshold. Original PNG/PLIST HD preserves source bytes and rectangle metadata; bounded decoded texture LRU. Existing 128px fallback. Source audio not changed. Retained R20 capture plus focused native action samples, no new harness. License/rights for commercial release remain a separate requirement. New runtime video and offline acceptance pending CI.
