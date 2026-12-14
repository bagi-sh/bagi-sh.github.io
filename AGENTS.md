# AGENTS.md — Guidelines for AI Coding Assistants

> **Scope:** Operational rules, architectural boundaries, and workflow standards for AI agents working in `bagi-sh.github.io`.

---

## 1. Source of Truth & Mandatory Design Compliance

1. **Visual & UI Rules ([DESIGN.md](DESIGN.md)):**
   - Read and obey `DESIGN.md` before modifying any layout, component, or stylesheet.
   - **Strict 90-degree geometry:** `border-radius: 0 !important;` on all elements.
   - **Monospace only:** Never introduce serif or proportional sans-serif fonts.
   - **No ALL CAPS headings:** Keep `h1`–`h6` in Sentence case or lowercase (`text-transform: uppercase` is banned on headings).
   - **No gradients, blurs, or diffuse shadows.**
   - **Centralized Styles (`src/styles/`):** All design tokens (colors, spacing, typography, z-index) live in `src/styles/style-vars.css`. Domain CSS lives in `src/styles/` (`global.css`, `blog.css`, `docs.css`, `projects.css`, `lastfm.css`, `eastereggs.css`). Do not hardcode color literals or duplicate `<style>` blocks across `.astro` files.

2. **Centralized Config & Routing:**
   - Site identity, feature flags, and public music usernames live in `src/config/site.ts`.
   - Navigation items and route builders live in `src/config/navigation.ts` and `src/lib/navigation.ts`.
   - UI microcopy/translations (`pt` and `en`) live in `src/i18n/ui.ts`. Never hardcode internal paths or duplicated UI labels in page templates.

---

## 2. Content, Privacy & Creative Boundaries

- **DO NOT write, edit, or invent blog posts or personal bio content:**
  - Never create, rewrite, or modify files under `src/content/blog/` or `src/content/bio/` unless explicitly instructed by the user (and even then, never fabricate personal opinions, stories, or experiences).
- **DO NOT invent or expose personal information:**
  - Never add, guess, or hardcode personal details (emails, social handles, locations, keys, or secrets) outside the explicit values in `src/config/site.ts` or `.env`.
- **DO NOT invent new easter eggs:**
  - Preserve existing easter eggs (`KonamiEasteregg.astro`, `404.astro` + `cli-engine.ts`, `chaos.ts`), and never inject new ones unless explicitly requested (`DESIGN.md` §9).

---

## 3. Codebase Conventions & Reuse

- **Reuse existing modules first:**
  - Blog queries & reading time: `src/lib/blog.ts`
  - External GitHub docs & caching: `src/lib/github-docs.ts`
  - Route helpers: `src/lib/navigation.ts`
  - Client-side 404 prevention: `src/lib/route-guard.ts`
  - Music stats (`ListenBrainz` primary + `Last.fm` fallback): `src/lib/lastfm/` (`core.ts`, `listenbrainz.ts`, `build-cache.ts`, `week-stats.ts`, `now-playing.ts`, `client.ts`, `taste-compare.ts`).
- **Docs routes:** Use `/en/docs/` (and `/pt/docs/` redirect for untranslated books). Never re-introduce `/doc/` routes.
- **Feature Flags:** Music/scrobbling widgets and pages are gated by `siteConfig.features.lastfmEnabled` in `src/config/site.ts`.

---

## 4. When & How to Use Skills

When a task matches a specialized skill, **read its `SKILL.md` before acting**:

- **UI / Visual Design (`frontend-design`, `industrial-brutalist-ui`):** Use when designing new views or components. On any conflict with `DESIGN.md` (e.g., uppercase headings, shadows, or radius), **`DESIGN.md` always wins**.
- **Code Audits & QA (`code-audit-qa`):** Use when hunting bugs, checking doc-to-code alignment, or auditing performance/caching.
- **Refactoring & Structure (`source-code-organization`):** Use when reorganizing directories, deduplicating shared logic, or cleaning module boundaries.
- **CLI & Terminal UX (`cli-ux-messaging`):** Use when extending the `404.astro` terminal simulator (`src/lib/cli-engine.ts`) or error/status microcopy.
- **Documentation (`project-code-docs`, `technical-deep-docs`):** Use when writing or auditing technical documentation and READMEs.

---

## 5. Verification & Git Hygiene

- **Always verify builds before finishing:**
  ```bash
  ASTRO_TELEMETRY_DISABLED=1 npx astro check && ASTRO_TELEMETRY_DISABLED=1 npx astro build
  ```
- **Respect local caches & untracked notes:**
  - Never commit `.env`, `.cache/`, `dist/`, `node_modules/`, or personal draft/planning files unless explicitly asked.
- **Commits & Push:**
  - Use concise English Conventional Commits (`type(scope): description`), keeping unrelated changes in separate atomic commits.
  - **Never run `git push`** unless explicitly instructed by the user.
