/**
 * Build-Time Last.fm Cache & Enrichment Engine (Node.js only)
 * Shared by /data/lastfm-stats.json.ts and WeeklyStats.astro.
 */
import fs from "node:fs";
import path from "node:path";
import {
  fetchLastFmPeriodStats,
  fetchLastFmUserInfo,
  normalizeAlbumKey,
  toCompactTastePool,
  type LastFmStatsBundle,
  type PeriodStats,
} from "./core";
import {
  fetchListenBrainzPeriodStats,
  fetchListenBrainzUserInfo,
  LISTENBRAINZ_USERNAME,
} from "./listenbrainz";
import { getBlogPosts } from "../blog";

import { siteConfig } from "../../config/site";

const CACHE_FILE = path.resolve(process.cwd(), ".cache/scrobbles/stats.json");
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 min build cache (or offline fallback)

let memoryBundle: LastFmStatsBundle | null = null;
let inFlightPromise: Promise<LastFmStatsBundle | null> | null = null;

/**
 * Resolves real artist portrait using Deezer Public Search API at build time.
 */
async function resolveArtistImageBuildTime(
  artistName: string,
  fallbackAlbumImg: string,
): Promise<string> {
  const norm = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w\s]/g, "").trim();

  try {
    const url = `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=1`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const first = json?.data?.[0];
      const pic = first?.picture_medium || first?.picture;
      if (first?.name && pic && typeof pic === "string" && norm(first.name) === norm(artistName)) {
        return pic;
      }
    }
  } catch {
    // Fallback below
  }
  return fallbackAlbumImg;
}

/**
 * Builds a lookup map of reviewed albums from src/content/blog/ (both pt and en).
 */
async function buildAlbumReviewMap(): Promise<
  Map<string, { pt?: string; en?: string }>
> {
  const reviewMap = new Map<string, { pt?: string; en?: string }>();
  const [ptPosts, enPosts] = await Promise.all([
    getBlogPosts("pt", { category: "musics" }),
    getBlogPosts("en", { category: "musics" }),
  ]);

  for (const post of ptPosts) {
    const info = post.entry.data.albumInfo;
    if (info) {
      const key = normalizeAlbumKey(info.artist, info.album);
      const existing = reviewMap.get(key) || {};
      existing.pt = post.url;
      reviewMap.set(key, existing);
    }
  }

  for (const post of enPosts) {
    const info = post.entry.data.albumInfo;
    if (info) {
      const key = normalizeAlbumKey(info.artist, info.album);
      const existing = reviewMap.get(key) || {};
      existing.en = post.url;
      reviewMap.set(key, existing);
    }
  }

  return reviewMap;
}

function attachReviewLinks(
  periodStats: PeriodStats,
  reviewMap: Map<string, { pt?: string; en?: string }>,
): PeriodStats {
  return {
    ...periodStats,
    albums: periodStats.albums.map((alb) => {
      const key = normalizeAlbumKey(alb.artist, alb.name);
      const reviews = reviewMap.get(key);
      return reviews ? { ...alb, reviewUrls: reviews } : alb;
    }),
  };
}

function readDiskCache(): { bundle: LastFmStatsBundle; ageMs: number } | null {
  try {
    if (!fs.existsSync(CACHE_FILE)) return null;
    const raw = fs.readFileSync(CACHE_FILE, "utf-8");
    const bundle = JSON.parse(raw) as LastFmStatsBundle;
    const ageMs = Date.now() - new Date(bundle.generatedAt).getTime();
    return { bundle, ageMs };
  } catch {
    return null;
  }
}

function writeDiskCache(bundle: LastFmStatsBundle): void {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(bundle, null, 2), "utf-8");
  } catch (err) {
    console.warn("[lastfm-cache] Failed to write disk cache:", err);
  }
}

/**
 * Returns the unified Last.fm stats bundle (7day + 1month + profile).
 * Deduplicates concurrent build calls and persists to .cache/lastfm/stats.json.
 */
export async function getBuildTimeStatsBundle(
  username: string,
  apiKey: string,
  listenbrainzUsername = LISTENBRAINZ_USERNAME,
): Promise<LastFmStatsBundle | null> {
  if (memoryBundle) return memoryBundle;
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    const disk = readDiskCache();
    const forceRefresh =
      process.env?.FORCE_REFRESH_DOCS === "1" ||
      process.env?.FORCE_REFRESH_DOCS === "true";

    if (
      disk &&
      !forceRefresh &&
      disk.ageMs < CACHE_TTL_MS &&
      disk.bundle.tastePools
    ) {
      memoryBundle = disk.bundle;
      return disk.bundle;
    }

    const hasLb = siteConfig.features.listenbrainzEnabled && Boolean(listenbrainzUsername);
    const hasLfm = siteConfig.features.lastfmFallbackEnabled && Boolean(username && apiKey);
    const targetLastYear = new Date().getFullYear() - 1;
    const cachedLastYear =
      !forceRefresh && disk?.bundle.lastYearCachedFor === targetLastYear
        ? disk.bundle.periods.last_year
        : null;

    if (!hasLb && !hasLfm) {
      if (disk) {
        memoryBundle = disk.bundle;
        return disk.bundle;
      }
      return null;
    }

    const reviewMap = await buildAlbumReviewMap();

    let profile = null;
    let stats7d = null;
    let stats1m = null;
    let statsThisYear = null;
    let statsLastYear = cachedLastYear;
    let statsOverall50 = null;

    // 1. Primary: ListenBrainz
    if (hasLb) {
      const [lbProfile, lb7d, lb1m, lbThisYear, lbOverall, lbLastYear] =
        await Promise.all([
          fetchListenBrainzUserInfo(listenbrainzUsername),
          fetchListenBrainzPeriodStats(listenbrainzUsername, "7day", 50, resolveArtistImageBuildTime),
          fetchListenBrainzPeriodStats(listenbrainzUsername, "1month", 50, resolveArtistImageBuildTime),
          fetchListenBrainzPeriodStats(listenbrainzUsername, "this_year", 50, resolveArtistImageBuildTime),
          fetchListenBrainzPeriodStats(listenbrainzUsername, "overall", 50, resolveArtistImageBuildTime),
          statsLastYear
            ? Promise.resolve(statsLastYear)
            : fetchListenBrainzPeriodStats(listenbrainzUsername, "last_year", 50, resolveArtistImageBuildTime),
        ]);
      profile = lbProfile;
      stats7d = lb7d;
      stats1m = lb1m;
      statsThisYear = lbThisYear;
      statsOverall50 = lbOverall;
      if (!statsLastYear) statsLastYear = lbLastYear;
    }

    // 2. Fallback: Last.fm (only when explicitly enabled in siteConfig)
    if ((!profile || !stats7d || !stats1m) && hasLfm) {
      const [lfmProfile, lfm7d, lfm1m, lfmThisYear, lfmOverall, lfmLastYear] =
        await Promise.all([
          fetchLastFmUserInfo(username, apiKey),
          fetchLastFmPeriodStats(username, apiKey, "7day", 50, resolveArtistImageBuildTime),
          fetchLastFmPeriodStats(username, apiKey, "1month", 50, resolveArtistImageBuildTime),
          fetchLastFmPeriodStats(username, apiKey, "this_year", 50, resolveArtistImageBuildTime),
          fetchLastFmPeriodStats(username, apiKey, "overall", 50, resolveArtistImageBuildTime),
          statsLastYear
            ? Promise.resolve(statsLastYear)
            : fetchLastFmPeriodStats(username, apiKey, "last_year", 50, resolveArtistImageBuildTime),
        ]);
      profile = lfmProfile;
      stats7d = lfm7d;
      stats1m = lfm1m;
      statsThisYear = lfmThisYear;
      statsOverall50 = lfmOverall;
      if (!statsLastYear) statsLastYear = lfmLastYear;
    }

    if (!profile || !stats7d || !stats1m) {
      if (disk) {
        console.warn("[scrobbles-cache] Network unavailable, using stale disk cache.");
        memoryBundle = disk.bundle;
        return disk.bundle;
      }
      return null;
    }

    const emptyPeriod = (period: "7day" | "1month" | "this_year" | "last_year" | "overall"): PeriodStats => ({
      period,
      albums: [],
      artists: [],
      tracks: [],
    });

    const p7d = attachReviewLinks(stats7d, reviewMap);
    const p1m = attachReviewLinks(stats1m, reviewMap);
    const pThisYear = attachReviewLinks(statsThisYear || emptyPeriod("this_year"), reviewMap);
    const pLastYear = attachReviewLinks(statsLastYear || emptyPeriod("last_year"), reviewMap);
    const pOverall = attachReviewLinks(statsOverall50 || emptyPeriod("overall"), reviewMap);

    const bundle: LastFmStatsBundle = {
      profile,
      generatedAt: new Date().toISOString(),
      lastYearCachedFor: statsLastYear ? targetLastYear : disk?.bundle.lastYearCachedFor,
      periods: {
        "7day": p7d,
        "1month": p1m,
        this_year: pThisYear,
        last_year: pLastYear,
        overall: pOverall,
      },
      tastePools: {
        "7day": toCompactTastePool(p7d),
        "1month": toCompactTastePool(p1m),
        this_year: toCompactTastePool(pThisYear),
        last_year: toCompactTastePool(pLastYear),
        overall: toCompactTastePool(pOverall),
      },
    };

    memoryBundle = bundle;
    writeDiskCache(bundle);
    return bundle;
  })().finally(() => {
    inFlightPromise = null;
  });

  return inFlightPromise;
}
