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

const CACHE_FILE = path.resolve(process.cwd(), ".cache/lastfm/stats.json");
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
  try {
    const url = `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=1`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const pic = json?.data?.[0]?.picture_medium || json?.data?.[0]?.picture;
      if (pic && typeof pic === "string") return pic;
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
      disk.bundle.tastePool
    ) {
      memoryBundle = disk.bundle;
      return disk.bundle;
    }

    const hasLb = Boolean(listenbrainzUsername);
    const hasLfm = Boolean(username && apiKey);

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
    let statsOverall50 = null;

    // 1. Primary: ListenBrainz
    if (hasLb) {
      [profile, stats7d, stats1m, statsOverall50] = await Promise.all([
        fetchListenBrainzUserInfo(listenbrainzUsername),
        fetchListenBrainzPeriodStats(
          listenbrainzUsername,
          "7day",
          6,
          resolveArtistImageBuildTime,
        ),
        fetchListenBrainzPeriodStats(
          listenbrainzUsername,
          "1month",
          6,
          resolveArtistImageBuildTime,
        ),
        fetchListenBrainzPeriodStats(listenbrainzUsername, "overall", 50),
      ]);
    }

    // 2. Fallback: Last.fm
    if ((!profile || !stats7d || !stats1m) && hasLfm) {
      [profile, stats7d, stats1m, statsOverall50] = await Promise.all([
        fetchLastFmUserInfo(username, apiKey),
        fetchLastFmPeriodStats(
          username,
          apiKey,
          "7day",
          6,
          resolveArtistImageBuildTime,
        ),
        fetchLastFmPeriodStats(
          username,
          apiKey,
          "1month",
          6,
          resolveArtistImageBuildTime,
        ),
        fetchLastFmPeriodStats(username, apiKey, "overall", 50),
      ]);
    }

    if (!profile || !stats7d || !stats1m) {
      // Offline / API failure fallback to stale disk cache if present
      if (disk) {
        console.warn(
          "[lastfm-cache] Network unavailable, using stale disk cache.",
        );
        memoryBundle = disk.bundle;
        return disk.bundle;
      }
      return null;
    }

    const bundle: LastFmStatsBundle = {
      profile,
      generatedAt: new Date().toISOString(),
      periods: {
        "7day": attachReviewLinks(stats7d, reviewMap),
        "1month": attachReviewLinks(stats1m, reviewMap),
      },
      tastePool: statsOverall50
        ? toCompactTastePool(statsOverall50)
        : disk?.bundle.tastePool,
    };

    memoryBundle = bundle;
    writeDiskCache(bundle);
    return bundle;
  })().finally(() => {
    inFlightPromise = null;
  });

  return inFlightPromise;
}
