---
# ==============================================================================
# COMPLETE BLOG METADATA REFERENCE (src/content/config.ts)
# Note: With `draft: true`, this file only renders in `npm run dev` (excluded from build).
# ==============================================================================

# --- REQUIRED ---
title: "Syntax Guide: All Metadata Fields & Media"
pubDate: 2026-11-28
category: "tech" # Must match the `id` of a file in src/content/categories/en/

# --- SUMMARY & REVISION ---
description: "Reference file demonstrating every frontmatter field plus image and video embedding."
tldr: "One-sentence takeaway shown in post lists and at the top of the article."
updatedDate: 2026-11-28
draft: true # Set to `false` when ready to publish

# --- CLASSIFICATION & SERIES ---
tags: ["reference", "markdown", "astro"]
series: "Blog Guides"
seriesOrder: 1

# --- HIGHLIGHTS & COVER ---
featured: false # If `true`, appears in the Highlights grid on /en/blog/
highlightType: "essay" # Options: "album" | "project" | "essay" | "standard"
coverImage: "/icons/avatar.png" # Cover image displayed above the article body
readingTime: "3 min read" # Optional (auto-calculated if omitted)

# --- PERSONAL CONTEXT (for future rereading) ---
mood: "focused & methodical"
listeningTo: "Aphex Twin - Selected Ambient Works 85-92"
context: "writing on ThinkPad late at night"

# --- REVIEW / MUSIC METADATA (optional) ---
rating: 9.0 # 0 to 10 scale
albumInfo:
  artist: "Aphex Twin"
  album: "Selected Ambient Works 85-92"
  year: 1992
  genre: "Ambient Techno / IDM"

# --- EXTERNAL LINKS ---
externalLinks:
  - label: "Site Repository"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
  - label: "Last.fm"
    url: "https://www.last.fm/user/nerokkj"
---

This file serves as a reference template for authoring new Markdown blog posts.

## 1. Embedding Photos

Place your images inside `public/` (e.g., `public/images/posts/my-photo.png`) and reference them with an absolute path starting with `/`:

![Image alt text](/icons/avatar.png)

If you want a caption underneath the photo, use standard HTML:

<figure>
  <img src="/icons/avatar.png" alt="Example with caption" />
  <figcaption>Optional image caption.</figcaption>
</figure>

## 2. Embedding Videos

For local videos placed in `public/videos/demo.mp4`:

```html
<video controls width="100%">
  <source src="/videos/demo.mp4" type="video/mp4" />
  Your browser does not support HTML5 video.
</video>
```

## 3. Code Blocks with Syntax Highlighting

```c
#include <stdio.h>

int main(void) {
    printf("Hello, bagi-sh!\n");
    return 0;
}
```
