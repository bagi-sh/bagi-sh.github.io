---
title: "the scrobble related features description"
pubDate: 2026-12-14
category: colophon
description: "explaining how the music stats related features works"
tags: ["scrobbles", "listenbrainz", "features"]
featured: false
mood: "anxious"
context: "refactoring some website parts"
kind: "article"
externalLinks:
  - label: "repository GitHub"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

so, as you maybe saw on the first post from this category, i said that i was planning to making a post about the "lastfm" features (is not lastfm anymore but you get what im saying).

well, here it is. listenbrainz do not calculate my stats at all yet, but at least it already has weekly and monthly stats. the features still unavaible anyways cause... idk

## 1. Toggles on settings (`src/config/site.ts`)

so, when lastfm closed it's API on early december, i was not prepared at all... it get me on surprise completely, sou back on then i maded a toggle on config to turn off all the features, since they dont work, so i can found a solution. the config now is in this way

```ts
features: {
  scrobblesEnabled: true,
  listenbrainzEnabled: true,
  lastfmFallbackEnabled: false,
  clientPollingEnabled: false,
}
```

at first, i only disabled it, so after, i created a new listenbrainz account and started to fix it. since i was not planning to rewrite everything, i tried to create an adapter, that could works with the legacy code, adapting it to the listenbrainz API responses, like, the code fetch from listenbrainz, adapt the json that came by answer to a format similar to the lastfm format, so my old code can work with it, yk? and then it uses lastfm as a fallback, but it dont work also, cause my API is from a free account.

Recently though, i added more fields on the toggle, so ended up like this one right up there. it can enable scrobbles (which activate all scrobble related pages, widgets and features) and can disable client polling, lastfm and listenbrainz separately.

this changes on config files came with a kinda big refactor, shortly, now i do not need all this workaround anymore, and the listenbrainz became the main line for all data, with the lastfm fallback toggled off, maybe one day i want to pay it, who knows?

## 2. the build time cache (`src/lib/scrobbles/build-cache.ts`)

since i want to minimize calls and scripts on run time, to keep the site static and non-js friendly, i build all the stats on a cache, with a top 50 for every period that can be filtered (weekly, monthly, this year, last year and all time)

btw, last year is only updated on january yk?

but maybe you are asking yourself, why top 50 since you just show a top6 on each filter?

well, i also maded the `src/lib/scrobbles/taste-compare.ts`, which can fetch a top 50 from a period of a public listenbrainz user and compare with mine. it is very simple though, it just show some matches between us, maybe i can find my twin?

## 3. Images fallback

even with now im loving musicbrainz, they also have some problems, it is very limited on some non-famous artists data. the cover and images database (which i know forgot the name) usually dont have images for some of the artist that i like.

cause of that, i maded also a function that searchs on deezer to pics, and if it dont find anyone, i also have another fallback to an album cover from the artist, which is more easy to find on the musicbrainz database
