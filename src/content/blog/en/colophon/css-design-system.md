---
title: "Centralized CSS & Pragmatic TUI Design System"
pubDate: 2026-12-14
category: colophon
description: "How DESIGN.md tokens in style-vars.css drive domain stylesheets without inline <style> bloat."
draft: true
---

> **Author Draft:** Technical reference for review and rewriting in your own voice.

## Token-First Styling

All design tokens (colors, spacing, typography, z-index) are defined in `src/styles/style-vars.css` and consumed by domain stylesheets in `src/styles/`:
- `home.css` — Home view and widget layouts (`RandomImage`, `SeeAlso`, `ChangelogWidget`, `ClimateWidget`, `ShoutboxWidget`, `ElsewhereWidget`).
- `shoutwall.css` — Shoutwall page layout and Nostr feed styling.
- `404.css` — Terminal 404 simulator styling.
- `scrobbles.css` — Music stats and taste-compare views.

Inline `<style>` blocks in `.astro` components are reserved strictly for tiny single-file structural overrides (`<= 30` lines).
