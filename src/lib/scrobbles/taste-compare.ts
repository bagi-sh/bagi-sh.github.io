/**
 * Last.fm Taste Comparison Engine
 * - Uses build-time host Top 50 overall TastePool (with localStorage fallback if missing)
 * - Fetches & caches visitor Top 50 overall TastePool in localStorage (6h TTL)
 * - Computes rank-weighted compatibility % and shuffles match highlights on every click
 */
import {
  fetchLastFmPeriodStats,
  fetchLastFmUserStatus,
  normalizeAlbumKey,
  toCompactTastePool,
  type TastePool,
} from './core';
import {
  fetchListenBrainzPeriodStats,
  fetchListenBrainzUserStatus,
} from './listenbrainz';

export type MusicProvider = 'listenbrainz' | 'lastfm';

const VISITOR_CACHE_PREFIX = 'bagi_taste_';
const HOST_FALLBACK_CACHE_KEY = 'bagi_taste_host_v2';
const LAST_VISITOR_KEY = 'bagi_lastfm_last_visitor';
const LAST_PROVIDER_KEY = 'bagi_taste_last_provider';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedTasteEntry {
  username: string;
  fetchedAt: number;
  pool: TastePool;
}

export interface TasteMatchCandidate {
  kind: 'love' | 'like' | 'album' | 'track' | 'discovery';
  text: string;
}

export interface TasteComparisonResult {
  visitorUsername: string;
  percentage: number;
  fromCache: boolean;
  candidates: TasteMatchCandidate[];
}

export type VisitorFetchStatus = 'ok' | 'not_found' | 'private' | 'error';

export function getLastVisitorUsername(): string {
  try {
    return localStorage.getItem(LAST_VISITOR_KEY) || '';
  } catch {
    return '';
  }
}

function saveLastVisitorUsername(username: string): void {
  try {
    localStorage.setItem(LAST_VISITOR_KEY, username);
  } catch {
    // Ignore storage errors
  }
}

export function getLastVisitorProvider(): MusicProvider {
  try {
    return localStorage.getItem(LAST_PROVIDER_KEY) === 'lastfm' ? 'lastfm' : 'listenbrainz';
  } catch {
    return 'listenbrainz';
  }
}

function saveLastVisitorProvider(provider: MusicProvider): void {
  try {
    localStorage.setItem(LAST_PROVIDER_KEY, provider);
  } catch {
    // Ignore storage errors
  }
}

function readCachedPool(storageKey: string): CachedTasteEntry | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTasteEntry;
    if (!parsed?.pool || Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedPool(storageKey: string, username: string, pool: TastePool): void {
  try {
    const payload: CachedTasteEntry = {
      username,
      fetchedAt: Date.now(),
      pool,
    };
    localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Storage full or unavailable
  }
}

export async function resolveHostTastePool(
  buildPool: TastePool | undefined,
  lbUsername: string,
  lastfmUsername: string,
  apiKey: string
): Promise<TastePool | null> {
  if (buildPool && buildPool.artists.length > 0) {
    return buildPool;
  }

  const cached = readCachedPool(HOST_FALLBACK_CACHE_KEY);
  if (cached) return cached.pool;

  let stats = null;
  if (lbUsername) {
    stats = await fetchListenBrainzPeriodStats(lbUsername, 'overall', 50);
  }
  if (!stats && lastfmUsername && apiKey) {
    stats = await fetchLastFmPeriodStats(lastfmUsername, apiKey, 'overall', 50);
  }
  if (!stats) return null;

  const pool = toCompactTastePool(stats);
  writeCachedPool(HOST_FALLBACK_CACHE_KEY, lbUsername || lastfmUsername, pool);
  return pool;
}

export async function resolveVisitorTastePool(
  rawUsername: string,
  provider: MusicProvider,
  apiKey: string
): Promise<{ status: VisitorFetchStatus; username: string; pool: TastePool | null; fromCache: boolean }> {
  const cleanUser = rawUsername.trim();
  if (!cleanUser) {
    return { status: 'not_found', username: '', pool: null, fromCache: false };
  }

  saveLastVisitorUsername(cleanUser);
  saveLastVisitorProvider(provider);
  const cacheKey = `${VISITOR_CACHE_PREFIX}${provider}_${cleanUser.toLowerCase()}_v1`;
  const cached = readCachedPool(cacheKey);
  if (cached) {
    return { status: 'ok', username: cached.username, pool: cached.pool, fromCache: true };
  }

  if (provider === 'listenbrainz') {
    const lbStatus = await fetchListenBrainzUserStatus(cleanUser);
    if (lbStatus !== 'ok') {
      return { status: lbStatus, username: cleanUser, pool: null, fromCache: false };
    }

    const stats = await fetchListenBrainzPeriodStats(cleanUser, 'overall', 50);
    if (!stats) {
      return { status: 'error', username: cleanUser, pool: null, fromCache: false };
    }

    const pool = toCompactTastePool(stats);
    writeCachedPool(cacheKey, cleanUser, pool);
    return { status: 'ok', username: cleanUser, pool, fromCache: false };
  }

  const userStatus = await fetchLastFmUserStatus(cleanUser, apiKey);
  if (userStatus !== 'ok') {
    return { status: userStatus, username: cleanUser, pool: null, fromCache: false };
  }

  const stats = await fetchLastFmPeriodStats(cleanUser, apiKey, 'overall', 50);
  if (!stats) {
    return { status: 'private', username: cleanUser, pool: null, fromCache: false };
  }

  const pool = toCompactTastePool(stats);
  writeCachedPool(cacheKey, cleanUser, pool);
  return { status: 'ok', username: cleanUser, pool, fromCache: false };
}

function rankWeight(rank: number): number {
  return 1 / Math.log2(Math.max(1, rank) + 1);
}

function computeWeightedOverlap<T>(
  hostItems: T[],
  visitorItems: T[],
  getKey: (item: T) => string,
  getRank: (item: T) => number
): { score: number; matches: Array<{ host: T; visitor: T }> } {
  const visitorMap = new Map<string, T>();
  let visitorTotalWeight = 0;

  for (const item of visitorItems) {
    const key = getKey(item);
    visitorMap.set(key, item);
    visitorTotalWeight += rankWeight(getRank(item));
  }

  let hostTotalWeight = 0;
  let sharedWeight = 0;
  const matches: Array<{ host: T; visitor: T }> = [];

  for (const item of hostItems) {
    const wHost = rankWeight(getRank(item));
    hostTotalWeight += wHost;

    const match = visitorMap.get(getKey(item));
    if (match) {
      const wVisitor = rankWeight(getRank(match));
      sharedWeight += (wHost + wVisitor) / 2;
      matches.push({ host: item, visitor: match });
    }
  }

  const denom = Math.min(hostTotalWeight, visitorTotalWeight);
  if (denom <= 0) return { score: 0, matches: [] };
  return { score: Math.min(1, sharedWeight / denom), matches };
}

export function compareTastePools(
  hostPool: TastePool,
  visitorPool: TastePool,
  visitorUsername: string,
  fromCache: boolean,
  lang: 'pt' | 'en'
): TasteComparisonResult {
  const artistRes = computeWeightedOverlap(
    hostPool.artists,
    visitorPool.artists,
    (a) => a.name.trim().toLowerCase(),
    (a) => a.rank
  );
  const albumRes = computeWeightedOverlap(
    hostPool.albums,
    visitorPool.albums,
    (a) => normalizeAlbumKey(a.artist, a.name),
    (a) => a.rank
  );
  const trackRes = computeWeightedOverlap(
    hostPool.tracks,
    visitorPool.tracks,
    (t) => normalizeAlbumKey(t.artist, t.name),
    (t) => t.rank
  );

  // Weighted blend: 60% artists, 25% albums, 15% tracks
  const rawScore = artistRes.score * 0.6 + albumRes.score * 0.25 + trackRes.score * 0.15;
  // Gentle power curve so shared Top 50 overlaps feel intuitive (e.g. 20% overlap -> ~45%, 50% -> ~75%)
  const curved = rawScore > 0 ? Math.pow(rawScore, 0.62) : 0;
  const percentage = rawScore > 0 ? Math.max(1, Math.min(99, Math.round(curved * 100))) : 0;

  const candidates: TasteMatchCandidate[] = [];

  for (const { host, visitor } of artistRes.matches) {
    const bothTop15 = host.rank <= 15 && visitor.rank <= 15;
    if (bothTop15) {
      candidates.push({
        kind: 'love',
        text:
          lang === 'pt'
            ? `Vocês dois amam ${host.name}`
            : `You both love ${host.name}`,
      });
    } else {
      candidates.push({
        kind: 'like',
        text:
          lang === 'pt'
            ? `Vocês dois curtem ${host.name}`
            : `You both listen to ${host.name}`,
      });
    }
  }

  for (const { host } of albumRes.matches) {
    candidates.push({
      kind: 'album',
      text:
        lang === 'pt'
          ? `Vocês dois ouvem o álbum "${host.name}" de ${host.artist}`
          : `You both spin "${host.name}" by ${host.artist}`,
    });
  }

  for (const { host } of trackRes.matches) {
    candidates.push({
      kind: 'track',
      text:
        lang === 'pt'
          ? `A faixa "${host.name}" (${host.artist}) toca pros dois`
          : `You both have "${host.name}" (${host.artist}) on rotation`,
    });
  }

  if (candidates.length === 0) {
    for (const artist of hostPool.artists.slice(0, 8)) {
      candidates.push({
        kind: 'discovery',
        text:
          lang === 'pt'
            ? `Nenhuma coincidência direta ainda — recomendo ouvir ${artist.name}`
            : `No direct overlap yet — check out ${artist.name}`,
      });
    }
  }

  return {
    visitorUsername,
    percentage,
    fromCache,
    candidates,
  };
}

function shuffleCopy<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickRandomMatches(
  candidates: TasteMatchCandidate[],
  previousTexts: string[] = [],
  count = 5
): TasteMatchCandidate[] {
  if (candidates.length <= count) {
    return shuffleCopy(candidates);
  }

  const prevSet = new Set(previousTexts);
  const freshPool = candidates.filter((c) => !prevSet.has(c.text));

  if (freshPool.length >= count) {
    return shuffleCopy(freshPool).slice(0, count);
  }

  const picked = shuffleCopy(freshPool);
  const remainder = shuffleCopy(candidates.filter((c) => prevSet.has(c.text)));
  return [...picked, ...remainder].slice(0, count);
}
