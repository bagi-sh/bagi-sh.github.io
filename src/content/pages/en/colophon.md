---
title: "colophon"
description: "Technical architecture of this site."
---

## How `bagi-sh.github.io` works under the hood

The project started out as a static Astro blog, but I ended up turning it into a hybrid architecture: most of the heavy lifting happens at **build time** (resolving local content, pulling docs from external repositories, and generating telemetry snapshots), while the browser takes over with **selective hydration**, local caching, and a few runtime engines that give the site a Unix-like feel.

---

### 1. Build, Git Metadata & Markdown Pipeline

The entire compilation foundation was designed to be fast and strongly typed:

**Git Injection & i18n:** At build time, Vite injects the current commit hash (`__GIT_COMMIT__`) by running `git rev-parse --short HEAD` via `execSync`. Routing is bilingual (`pt` and `en`) right out of the box with an explicit locale prefix (`prefixDefaultLocale: true`).

**Content Collections & Memoization:** I use Zod to validate the schemas for `blog`, `categories`, and `bio` — already including native IndieWeb fields like `kind`, `inReplyTo`, `bookmarkOf`, `likeOf`, and `syndication`. To avoid bottlenecking the build, `fetchBlogCollection()`, `fetchCategoriesCollection()`, and `fetchBioCollection()` memoize promises in memory (`blogCache`, `categoriesCache`, `bioCache`), filter out drafts when `import.meta.env.DEV` is false, sort by `pubDate`, and calculate reading time based on 200 words per minute.

**Custom Markdown:** Inside `markdown.ts`, I instantiate a Shiki singleton (`getShiki()` using the `github-dark` theme) for syntax highlighting and extend `marked` (GFM) to convert GitHub alerts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) into `<div class="callout callout-*">`, generate anchor IDs on headings, and wrap tables in `<div class="table-container">` so they don't break mobile layouts.

---

### 2. Remote Docs Ingestion & SHA/mtime Caching

Instead of copy-pasting documentation from my other projects into the blog, I built a system that pulls everything straight from the source:

**Three-Layer Cache:** `getProjectDocs()` combines an in-memory `Map` (`docsCache`), concurrent promise deduplication (`inFlightDocs`), and disk persistence at `.cache/github-docs/<slug>.json` (with schema versioning via `CACHE_SCHEMA_VERSION = 2`).

**Smart Invalidation:** Before fetching anything, it checks `sourceSignature`. If a local clone of the project exists (like `../Syncdap`), it uses `local:<maxMtime>` based on file modification timestamps; otherwise, it hits the GitHub commits API to grab the branch's `sha:<commit>` (supporting `GITHUB_TOKEN`, manual bypass via `FORCE_REFRESH_DOCS=1`, and an offline fallback to expired cache if I don't have an internet connection).

**Tree Assembly & Pagination:** When there's no local directory, it hits the trees API (`git/trees/${branch}?recursive=1`) and downloads `.md`, `.mdx`, and `README.md` files via `raw.githubusercontent.com`. Then, helpers like `parseNumericPrefix()` and `compareNames()` strip and sort numeric prefixes (e.g., `01-getting-started` becomes `getting-started`), build the `DocsTreeNode[]` tree, and run a **DFS (Depth-First Search)** traversal to generate linear pagination (`prev`/`next`), rewriting relative links to `/en/docs/...` routes and relative images to `raw.githubusercontent.com` before compiling with `renderMarkdown()`.

---

### 3. Music Telemetry & Taste Comparator

Since I listen to music all day long, I put together a whole pipeline that blends static build-time data with real-time client updates:

**ListenBrainz as Primary Source (with Fallback):** `listenbrainz.ts` queries the ListenBrainz v1 API (`/listen-count`, `/playing-now`, `/listens?count=1`, and `/stats/user/{user}/releases|artists|recordings` mapped to `week`, `month`, and `all_time`), sending a custom `User-Agent` stamped with the build hash in Node.js and pulling cover art from the **Cover Art Archive** (`front-250`). If ListenBrainz is down, `core.ts` and `now-playing.ts` automatically fall back to **Last.fm** (already filtering out that generic grey star hash `2a96cbd8b46e442fc41c2b86b821562f`).

**Enrichment & Build Cache:** Since artist photos aren't always available, `build-cache.ts` resolves portraits through the **Deezer** public API at build time (and on the client side, `client.ts` uses the **iTunes Search API**, upscaling thumbnails from `100x100bb` to `300x300bb`). Everything is deduplicated via `inFlightPromise` and saved to `.cache/lastfm/stats.json` with a 30-minute TTL, cross-referencing listened albums with reviews published on the blog via `normalizeAlbumKey(artist, album)` and generating the static `/data/lastfm-stats.json` endpoint.

**Hydration & Taste Compare:** In the browser, `client.ts` renders the static snapshot instantly, checks the remote `totalScrobbles` to see if it's stale, and stores on-demand periods (like `overall`) in `localStorage` (`bagi_lastfm_stats_v2`). `Header.astro` fetches `getNowPlaying()` live, and `taste-compare.ts` computes a rank-weighted music compatibility score comparing my `tastePool` (Top 50) against the visitor's (cached in `localStorage` with a 6-hour TTL).

---

### 4. Syndication & IndieWeb

To keep the site well-integrated with the open web without relying on external algorithms:

**Static Feeds:** The build generates three static endpoints unifying both `pt` and `en` posts: `/rss.xml` (**RSS 2.0**), `/feed.json` (**JSON Feed v1.1**), and `/blogroll.opml` (**OPML 2.0**).

**Semantic Markup:** The entire HTML structure is annotated with **Microformats2** (`h-card`, `h-feed`, `h-entry`, `u-syndication`, `u-like-of`) alongside `rel="me"` links for identity verification.

---

### 5. Browser Runtime: Route Guard, Virtual Shell & Chaos Engine

On the client layer, I wanted to bring in some terminal aesthetics and interactivity:

**404 Route Guard:** `route-guard.ts` intercepts clicks on internal links and fires a quick `HEAD` request (falling back to `GET` on a `405` status) governed by a `1500ms` `AbortController`. If the page or translated route doesn't exist, it blocks navigation and pops up the `:: [404_GUARD]` TUI modal.

And also there's a bunch of easter eggs on site, try to find, you will have fun
