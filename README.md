````
# bagi-sh.github.io

[![License: GPL v2](https://img.shields.io/badge/License-GPL_v2-blue.svg?style=flat-square)](https://www.gnu.org/licenses/old-licenses/gpl-2.0.en.html)
[![Built with Astro](https://img.shields.io/badge/Built_with-Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hosted on GitHub Pages](https://img.shields.io/badge/Hosted_on-GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white)](https://bagi-sh.github.io)

Source code for my personal website, bilingual portfolio, blog, and centralized documentation reader at [bagi-sh.github.io](https://bagi-sh.github.io).

## Overview

This project serves as a single static hub for my writing, projects, and technical documentation:

- **Bilingual Architecture (`en` / `pt`):** Full localization across biography, project showcases, blog entries, and interface labels.
- **Categorized Blog & Media:** Static Markdown posts organized under `general`, `musics`, and `tech`, supporting photo entries and custom layouts.
- **Incremental GitHub Docs Reader:** Automatically pulls `docs/` Markdown trees from my repositories at build time and renders them into structured Astro reading pages with sidebar navigation and pagination. Fetched trees and files are cached locally so subsequent builds only request files modified since the latest cache snapshot.
- **Last.fm Integration:** Displays listening activity and weekly statistics generated through a local build cache and static JSON endpoints.
- **Hidden Easter Eggs:** A few interactive secrets are wired into the interface for anyone willing to inspect the source or experiment with classic inputs.

## Project Structure

```text
src/
├── components/
│   ├── blog/            # Post views, category sidebars, and Last.fm stats UI
│   └── docs/            # Documentation sidebar and pagination controls
├── config/              # Site metadata and navigation definitions
├── content/
│   ├── bio/             # Bilingual biography Markdown files
│   ├── blog/            # Localized posts (general, musics, tech)
│   └── categories/      # Category descriptions and metadata
├── data/                # Structured project registry
├── i18n/                # UI translation dictionaries
├── layouts/             # Global page wrapper
├── lib/
│   ├── github-docs.ts   # Incremental GitHub docs fetcher and cache handler
│   ├── lastfm/          # Last.fm API client, build cache, and stats processors
│   └── ...              # Markdown helpers, navigation, and hidden modules
├── pages/               # Localized routes (/en, /pt) and static data endpoints
└── styles/              # Global stylesheets
````

## Setup & Local Build

### 1. Clone and Install

```bash
git clone [https://github.com/bagi-sh/bagi-sh.github.io.git](https://github.com/bagi-sh/bagi-sh.github.io.git)
cd bagi-sh.github.io
npm install
```

### 2. Environment Variables

Create a `.env` file in the project root with your Last.fm credentials:

```env
LASTFM_API_KEY=your_lastfm_api_key
LASTFM_USERNAME=your_lastfm_username

# Optional: increases GitHub API rate limits during cold builds
GITHUB_TOKEN=your_github_personal_access_token
```

### 3. Run Locally

```bash
# Start development server
npm run dev

# Build static site and preview production output
npm run build
npm run preview
```

## Usage & Contributions

This repository maintains my personal website and is not open to external pull requests or third-party feature contributions. However, the codebase is completely free to study, fork, and adapt for your own site under the terms of the **GNU General Public License v2.0** (see [LICENSE](LICENSE)).

```

```
