---
title: "resume of how this sites works"
description: "A brief analysis of the website features and structure"
pubDate: 2026-12-12
category: "colophon"
tags: ["typescript", "astro", "overall", "tecnical stuff"]
context: "reorganizating some parts and posts from the blog"
externalLinks:
  - label: "Repository"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

hey curious stranger, hope you're doing well. this post is a migration of my old colophon. It's going to be a quick summary of each feature since I plan on writing a dedicated post for each major one soon. I'll try to keep things more approachable than overly technical here, so if you want more details or have any questions, feel free to check out the repository with the original source code, or shoot me a message on Discord or something.

## 1. Frameworks

at first, I just wanted to build a portfolio site with an ultra-simple blog—posts sorted chronologically in a single feed, no categories, no shoutwall, none of the stuff it has today. My core idea for that was using the Astro framework with build scripts so I could write posts in markdown and pull documentation, READMEs, and other files straight from my github repositories.

that's still how it works today. most of my site content is written in markdown and compiled into HTML at build time, so all I have to do is build the page layouts and components in Astro files and let it populate the content from my markdown files.

Come on, be honest markdown is perfection, right? How could you not love it?

Anyway, Astro uses Vite under the hood by default, along with Shiki for syntax highlighting themes like this:

### `scripts/sync-guestbook.ts`

```typescript
function readJson<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}
```

The project's dependencies are pretty minimal overall:

### `package.json`

```json
{
  "name": "bagi-sh",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    // script defs
  },
  "dependencies": {
    "@types/marked": "^5.0.2",
    "astro": "^4.16.18",
    "marked": "^18.3.0",
    "nostr-tools": "^2.26.1"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.4",
    "@types/node": "^26.6.10",
    "@types/ws": "^8.18.2",
    "tsx": "^4.23.15",
    "typescript": "^5.7.2",
    "ws": "^8.23.2"
  }
}
```

## 2. Main Features and Pages

well, as for how the site is organized, the biggest headache of all is making it bilingual. The way I handle this is by using i18n for all UI/UX copy, layouts, and so on, alongside a few configuration files. that way, I define the page layouts inside `src/components` that defines widgets, footer, header, all separately and `src/layouts`, which blends some things, so inside `src/pages` I simply import and render each component with `import <componentName> from '../../components/<componentName>';` on a custom layout, or inside the global layout defined on layouts page. The config in `src/config/navigation.ts` basically centralizes all routes and URLs, while `src/lib/navigation.ts` and `src/lib/route-guard.ts` prevent switching languages on pages that don't have a translation yet and handle other navigation and metadata logic.

### Documentation and Portfolio

so, about this part, it's not in its final form yet. There's still a lot to do, but it's already pretty cool. What it does is fetch project data and documentation from my github repositories; by pulling the markdown files, it sorts them into the right order and structure, and Astro handles injecting everything into the HTML layout at build time.

since I run builds pretty frequently to test the code i write, i also needed a way to cut down on requests to github's servers. Because of that, it also includes caching and can pull documentation directly from my local repository on disk when I'm developing offline.

as a first test, i used `syncdap` simply because i had generated a `docs/` folder for it using AI (sorry, nobody actually likes writing documentation) containing all the specs and explanations ordered into chapters via file and folder names. `src/lib/github-docs` has dedicated functions to fetch these files and build a cleanly ordered list, plus sanitize the names (`1-getting-started.md` becomes `1. Getting Started`). Once it pulls all the pages and chapters and organizes everything, it renders them in `src/pages/{lang}/docs/[...slug].astro`, which already has the layout ready for any markdown file. The same goes for the README file, just even simpler since it's a single file rather than an ordered doc tree.

i think the docs turned out pretty neat, though for the projects tab, having just the README feels a bit _meh_... i want to come up with something special for each project later on, but for now I'm focusing on other parts of the site.

## Music Stats and Guestbook

right now, the music stats features are disabled, though I have a bunch of them sitting on ice, just waiting for ListenBrainz to finish crunching my stats in their database.

i want to write separate posts just for these two features, so I don't even know why I made a section for them here lol. oh well, consider this a reminder to myself that I need to write about them.

not sure what else to write about...

like i mentioned earlier, `rss.xml` and `feed.json` are already live on the site. did you know they're also dynamically generated at build time?

i think that's about it, see you around...
