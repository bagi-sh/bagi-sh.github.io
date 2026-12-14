---
title: "Repository Architecture & Modular Docs Engine"
pubDate: 2026-12-14
category: colophon
description: "Technical notes on the reorganized src/ layout, github-docs package decomposition, and static build pipeline."
draft: true
---

> **Author Draft:** Technical reference for review and rewriting in your own voice.

## Core Layout

All application code lives under `src/`:
- `src/config/`: Site identity, feature toggles (`site.ts`), and navigation (`navigation.ts`).
- `src/lib/`: Pure TypeScript domain modules:
  - `src/lib/github-docs/` — Decomposed into `types.ts`, `tree.ts`, `fetcher.ts`, and `index.ts` (re-exporting `getProjectDocs` and types).
  - `src/lib/scrobbles/` — ListenBrainz-first scrobbling pipeline with optional Last.fm fallback.
  - `src/lib/nostr/` — Shoutwall Nostr client and signature renderer.
  - `src/lib/blog.ts`, `src/lib/cli-engine.ts`, `src/lib/route-guard.ts`.
- `src/styles/`: Centralized domain stylesheets (`style-vars.css`, `global.css`, `home.css`, `shoutwall.css`, `scrobbles.css`, `docs.css`, `blog.css`, `projects.css`, `404.css`, `eastereggs.css`).
