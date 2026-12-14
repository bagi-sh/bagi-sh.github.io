---
title: "Scrobbles Pipeline: ListenBrainz, 5-Period Cache & Toggles"
pubDate: 2026-12-14
category: colophon
description: "Notes on the ListenBrainz-primary scrobbles architecture, top-50 multi-period caching, and client polling controls."
draft: true
---

> **Author Draft:** Technical reference for review and rewriting in your own voice.

## Provider & Polling Controls (`src/config/site.ts`)

`siteConfig.features` exposes four independent toggles:
- `scrobblesEnabled`: Master switch for scrobbling widgets and pages.
- `listenbrainzEnabled`: Primary data source (`src/lib/scrobbles/listenbrainz.ts`).
- `lastfmFallbackEnabled`: Optional legacy Last.fm fallback (disabled by default).
- `clientPollingEnabled`: Controls whether the browser makes live API requests (disabled by default so static builds serve cached data without client-side network calls).

## 5-Period Top-50 Build Cache

`src/lib/scrobbles/build-cache.ts` persists `.cache/scrobbles/stats.json` with top-50 artists, albums, and tracks across five periods: `7day`, `1month`, `this_year`, `last_year`, and `overall`.
- `last_year` is keyed by calendar year (`lastYearCachedFor`) so it is only re-fetched when the year rolls over.
- `tastePools` stores compact top-50 pools for all five periods so `taste-compare.ts` can filter comparisons by time period.
