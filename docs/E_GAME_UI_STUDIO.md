# E — GAME UI STUDIO & DESIGN SYSTEM REBUILD
2026-12-02. Desktop Web only, 1280×720 logical canvas, scalable as a landscape composition. ONE GAME, Save v5, native P2, no merge, no version bump, no Codex Cloud. Preserve gameplay and existing stable IDs/transactions. No second runtime.

## E01 — Art direction
Imperial cinematic strategy RPG: dark lacquer, antique bronze/gold, warm lanterns, restrained decorative frames, faction accents. Intentional art focal point, not administrative dashboards. Vietnamese typography and diacritics readable. Respect approved V5/V6 character direction, including feminized character art: do not silently replace the catalogue. New original UI/environment concept art permitted; character replacement stays on hold unless owner explicitly approves. 

## E02 — Design system
Draft tokens in tools/ui-studio/tokens.json. Existing runtime component library, one resource HUD, global navigation, scene stage, contextual transaction panel, portrait tiles, tabs, search/filter, pagination, detail overlay. Explicit hover/focus/selected/disabled/locked/owned/insufficient states. Primary actions visible, secondary details accessible. No global scrollbar; use semantic pagination or contextual windows, not lost information. Use separate art layers and real DOM text/controls. No baked screenshot as UI. Record source/provenance, size, hash, stable asset IDs.

## E03 — Mockup-first
Each screen: research equivalent gameplay flow, inspect baseline screenshot, create a complete desktop mockup, state variants, layout/selector map and asset list. DRAFT -> OWNER_APPROVED -> IMPLEMENTED -> RUNTIME_REVIEWED -> ACCEPTED. Owner approves mockup before runtime implementation. Never claim draft or CI success as visual approval. Store approved image and provenance, compare same game state before/after.

## E04 — Native mapping
Map every UI component to native reads/actions, preserve eligibility, costs, receipts and Save. No fabricated gameplay, duplicate transaction or new Save field for preview. Canonical generated index.html only. Existing game-production toolchain and focused CI, no new engine.

## E05 — Queue
Tửu Quán pilot first; Trang bị/Kho đồ; Thống Soái; Doanh trại; Chinh phạt; Bày trận/Chiến đấu; Thành trì; Võ tướng and remaining development subtabs; remaining actual 15-tab navigation screens. Enumerate all unique reachable screens from runtime. Do not start another screen before pilot acceptance.

## E06 — Acceptance
Compare actual 1280×720 capture to approved mockup, check art identity and crop, typography, hierarchy, alignment, no clipped controls or document overflow, all information reachable, selected/locked states, actual native transactions and Save reload. Technical and visual gates separate. No mobile-specific UI work or required mobile visual capture; retain historical compatibility checks as opt-in where applicable. No broad CI on design-only changes. No release claim without exact-SHA evidence and owner acceptance.

## Owner approval 2026-12-02
Royal Crimson final specification approved; tokens in tools/ui-studio/tokens.json supersede draft Imperial Gold. Pilot source integration partial. Native guide routes are additional and explicitly labeled; existing onboarding stays intact. No new raster host or tavern art embedded yet. No visual acceptance from this source commit.
