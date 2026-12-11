# bagi-sh.github.io

[![License: GPL v2](https://img.shields.io/badge/License-GPL_v2-blue.svg?style=flat-square)](https://www.gnu.org/licenses/old-licenses/gpl-2.0.en.html)
[![Built with Astro](https://img.shields.io/badge/Built_with-Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hosted on GitHub Pages](https://img.shields.io/badge/Hosted_on-GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white)](https://bagi-sh.github.io)

Source code and content for my personal website, bilingual blog, and project documentation hub, live at [bagi-sh.github.io](https://bagi-sh.github.io).

Built with **Astro** and **TypeScript**, the site follows a pragmatic TUI-inspired layout (`#05060a` base, `#4d9eff` accent, monospace typography) designed to stay fast, readable, and completely static—while still pulling in live or build-cached data from external APIs and decentralized protocols without a traditional backend server.

---

## Architecture & Key Features

### Bilingual Content Engine (`pt` / `en`)

- **Strict Locale Routing:** All pages live under `/pt/` and `/en/` with automated path mirroring in the header language switcher (`src/lib/navigation.ts`).
- **Typed Content Collections:** Blog posts, categories, bio entries, and standalone pages (`/now`, `/uses`, `/colophon`) are validated at build time via Zod schemas in `src/content/config.ts`, supporting IndieWeb post kinds (`article`, `note`, `reply`, `bookmark`, `like`), album review metadata, and contextual fields (`mood`, `listeningTo`, `context`).
- **Build-Time Memoization & Markdown Pipeline:** `src/lib/blog.ts` caches collection queries across static build passes and computes reading times automatically. `src/lib/markdown.ts` pairs `marked` with **Shiki** (`github-dark`) and transforms GitHub-style callout alerts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`).

### Dynamic Project Documentation (`docs/`)

- **Remote GitHub Fetcher:** `src/lib/github-docs.ts` pulls `README.md` and `docs/` trees directly from configured project repositories (such as [`bagi-sh/syncdap`](https://github.com/bagi-sh/syncdap)) via the GitHub Trees API and `raw.githubusercontent.com`, falling back to local sibling paths during offline development.
- **Book-Style Navigation & Caching:** Parses decimal numeric prefixes (`01`, `01.2`, `10`) for natural ordering, generates nested sidebar trees (`DocsSidebar.astro`) and sequential prev/next pagination (`DocsPagination.astro`), rewrites relative Markdown links/images to upstream raw URLs, and caches rendered output in `.cache/github-docs/` keyed by commit SHA.

### ListenBrainz & Last.fm Scrobbling Stats

- **Dual-Provider Music Pipeline:** Uses **ListenBrainz** (`src/lib/lastfm/listenbrainz.ts`) as the primary scrobble source with **Last.fm** as fallback. At build time, `src/lib/lastfm/build-cache.ts` generates a static snapshot (`/data/lastfm-stats.json` and `.cache/lastfm/stats.json`), resolves release/artist artwork via Cover Art Archive and Deezer, and cross-links top albums to any matching reviews on the blog.
- **Client Hydration & Taste Compatibility:** The stats view hydrates instantly from the static JSON snapshot, refreshes against live APIs when new listens are detected, and includes a rank-weighted taste comparison engine (`src/lib/lastfm/taste-compare.ts`) supporting both ListenBrainz and Last.fm usernames.

### Serverless Nostr Guestbook & Shoutbox

- **Zero-Account Visitor Messages:** Visitors can leave messages in the homepage shoutbox or full shoutwall without logins or a central database. The client (`src/lib/nostr/`) generates ephemeral Nostr keypairs on the fly via `nostr-tools` and publishes signed notes to configured relays.
- **Hybrid Sync, Moderation & CLI Replies:** `scripts/sync-guestbook.ts` snapshots relay events into `src/data/guestbook.json` at build time while the client fetches newer notes at runtime. Submissions pass through client-side normalization and content filtering (`src/lib/nostr/moderation.ts`) plus a curated event blocklist (`src/data/blocked-events.json`), and I can sign threaded NIP-10 replies locally via `scripts/reply-guestbook.ts`.

### IndieWeb & Syndication

- **Identity & Discovery:** Implements Microformats2 (`h-card`, `h-entry`), `rel="me"` verification links, Webmention discovery (`src/config/indieweb.ts`), an 88x31 pixel-art button bar, webring navigation, and a curated `/blogroll` with dynamic `/blogroll.opml` export.
- **Feeds:** Generates unified bilingual syndication feeds at `/rss.xml` (RSS 2.0) and `/feed.json` (JSON Feed 1.1).

### Home Dashboard & Interactive Easter Eggs

- **Live & Build-Time Widgets:** The homepage (`src/components/HomeViewPage.astro`) combines a live `America/Bahia` (GMT-3) clock and weather/forecast panel (`ClimateWidget.astro`), a Git commit changelog (`ChangelogWidget.astro`), a rotating image frame fed by `public/memes/` (`RandomImage.astro`), and a canvas-based `cmatrix` background (`src/lib/cmatrix.ts`).
- **404 Shell & Chaos Mode:** The 404 page (`src/pages/404.astro`) embeds an interactive Unix shell simulator (`src/lib/cli-engine.ts`) with a virtual filesystem, `neofetch`, Konami-code `sudo` elevation, and tab-scoped DOM "chaos" mutations (`src/lib/chaos.ts`).

---

## Project Structure

```text
├── public/                 # Static assets: fonts, icons, 88x31 badges, memes (CC BY-NC-SA 4.0)
├── scripts/                # CLI maintenance scripts (Nostr guestbook sync & NIP-10 replies)
├── src/
│   ├── components/         # Astro UI modules (home/, blog/, docs/, indieweb/, guestbook/)
│   ├── config/             # Site identity, navigation routes, and IndieWeb metadata
│   ├── content/            # Bilingual Markdown collections & Zod schemas (CC BY-NC-SA 4.0)
│   ├── data/               # Project definitions, guestbook snapshot, and moderation lists
│   ├── i18n/               # PT/EN UI string dictionaries and locale helpers
│   ├── layouts/            # Global HTML shell, metadata tags, and ASCII header comments
│   ├── lib/                # Core engines (blog, github-docs, lastfm/listenbrainz, nostr, cli)
│   ├── pages/              # File-based PT/EN routes, RSS/JSON/OPML endpoints, and 404 shell
│   └── styles/             # Modular TUI stylesheets and CSS custom properties
├── astro.config.mjs        # Astro configuration, i18n routing, Shiki & Git commit injection
├── LICENSE-CODE            # GNU General Public License v2.0 (source code)
└── LICENSE-CONTENT         # Creative Commons BY-NC-SA 4.0 (writing & original media)
```

---

## Local Development & Environment

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional):**
   Create a `.env` file in the project root to override build-time defaults or avoid unauthenticated API rate limits:

   ```env
   PUBLIC_LISTENBRAINZ_USERNAME=bagi-sh
   PUBLIC_LASTFM_API_KEY=your_lastfm_api_key
   PUBLIC_LASTFM_USERNAME=nerokkj
   GITHUB_TOKEN=your_github_pat
   ```

3. **Run the dev server or build:**
   ```bash
   npm run dev      # Starts local dev server at http://localhost:4321
   npm run build    # Runs static type/content checks and outputs to dist/
   npm run preview  # Previews the production build locally
   ```

---

## Licensing

This repository separates **software** from **editorial content and personal media** under two distinct licenses:

- **Source Code (`LICENSE-CODE`):** All Astro components, TypeScript modules, CLI scripts, build utilities, and CSS stylesheets (`src/components/`, `src/layouts/`, `src/lib/`, `src/pages/`, `src/styles/`, `scripts/`, and configuration files) are licensed under the **GNU General Public License v2.0 (GPLv2)**. See [`LICENSE-CODE`](./LICENSE-CODE) for full terms.

- **Content & Media (`LICENSE-CONTENT`):** All blog posts, essays, project descriptions, bio texts, and original images/graphics in `src/content/` and `public/` are licensed under the **Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0)**. Third-party 88x31 buttons, fonts, or external assets retain their respective original licenses. See [`LICENSE-CONTENT`](./LICENSE-CONTENT) for full terms.
