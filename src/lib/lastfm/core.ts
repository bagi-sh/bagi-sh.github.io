/**
 * Last.fm Core Types & Browser-Safe API Fetchers
 * Shared between build-time generator, WeeklyStats widget, and client runtime.
 */

export type StatsPeriod = '7day' | '1month' | 'overall';

export interface LastFmAlbumStat {
  rank: number;
  name: string;
  artist: string;
  playcount: number;
  url: string;
  imageUrl: string;
  reviewUrls?: {
    pt?: string;
    en?: string;
  };
}

export interface LastFmArtistStat {
  rank: number;
  name: string;
  playcount: number;
  url: string;
  imageUrl: string;
}

export interface LastFmTrackStat {
  rank: number;
  name: string;
  artist: string;
  playcount: number;
  url: string;
}

export interface PeriodStats {
  period: StatsPeriod;
  albums: LastFmAlbumStat[];
  artists: LastFmArtistStat[];
  tracks: LastFmTrackStat[];
}

export interface LastFmUserProfile {
  username: string;
  totalScrobbles: number;
  artistCount?: number;
  trackCount?: number;
  albumCount?: number;
  profileUrl: string;
}

export interface LastFmStatsBundle {
  profile: LastFmUserProfile;
  generatedAt: string;
  periods: {
    '7day': PeriodStats;
    '1month': PeriodStats;
    overall?: PeriodStats;
  };
}

const LASTFM_API_BASE = 'https://ws.audioscrobbler.com/2.0/';

/**
 * Normalizes artist + album into a lowercase lookup key for cross-linking blog reviews.
 */
export function normalizeAlbumKey(artist: string, album: string): string {
  return `${artist.trim().toLowerCase()}::${album.trim().toLowerCase()}`;
}

/**
 * Extracts the largest available image URL from Last.fm's image array,
 * filtering out known generic star placeholder hashes.
 */
export function extractLastFmImage(images: Array<{ '#text': string; size: string }> = []): string {
  const placeholderHash = '2a96cbd8b46e442fc41c2b86b821562f';
  const preferredOrder = ['extralarge', 'large', 'medium', 'small'];

  for (const size of preferredOrder) {
    const found = images.find((img) => img.size === size && img['#text']);
    if (found && !found['#text'].includes(placeholderHash)) {
      return found['#text'];
    }
  }
  return '';
}

/**
 * Fetches basic user profile info (total scrobbles, etc.) from Last.fm.
 */
export async function fetchLastFmUserInfo(
  username: string,
  apiKey: string
): Promise<LastFmUserProfile | null> {
  if (!username || !apiKey) return null;

  try {
    const url = `${LASTFM_API_BASE}?method=user.getinfo&user=${encodeURIComponent(username)}&api_key=${encodeURIComponent(apiKey)}&format=json`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const user = data?.user;
    if (!user) return null;

    return {
      username: user.name || username,
      totalScrobbles: Number(user.playcount || 0),
      artistCount: user.artist_count ? Number(user.artist_count) : undefined,
      trackCount: user.track_count ? Number(user.track_count) : undefined,
      albumCount: user.album_count ? Number(user.album_count) : undefined,
      profileUrl: user.url || `https://www.last.fm/user/${username}`,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches Top 6 Albums, Artists, and Tracks for a given Last.fm period.
 */
export async function fetchLastFmPeriodStats(
  username: string,
  apiKey: string,
  period: StatsPeriod,
  limit = 6,
  resolveArtistImg?: (artistName: string, fallbackAlbumImg: string) => Promise<string>
): Promise<PeriodStats | null> {
  if (!username || !apiKey) return null;

  const qs = `user=${encodeURIComponent(username)}&api_key=${encodeURIComponent(apiKey)}&period=${period}&limit=${limit}&format=json`;

  try {
    const [albumsRes, artistsRes, tracksRes] = await Promise.all([
      fetch(`${LASTFM_API_BASE}?method=user.gettopalbums&${qs}`),
      fetch(`${LASTFM_API_BASE}?method=user.gettopartists&${qs}`),
      fetch(`${LASTFM_API_BASE}?method=user.gettoptracks&${qs}`),
    ]);

    if (!albumsRes.ok || !artistsRes.ok || !tracksRes.ok) return null;

    const [albumsData, artistsData, tracksData] = await Promise.all([
      albumsRes.json(),
      artistsRes.json(),
      tracksRes.json(),
    ]);

    const rawAlbums = albumsData?.topalbums?.album || [];
    const rawArtists = artistsData?.topartists?.artist || [];
    const rawTracks = tracksData?.toptracks?.track || [];

    const albums: LastFmAlbumStat[] = rawAlbums.map((a: any, idx: number) => ({
      rank: idx + 1,
      name: a.name || '',
      artist: a.artist?.name || '',
      playcount: Number(a.playcount || 0),
      url: a.url || '',
      imageUrl: extractLastFmImage(a.image),
    }));

    const artists: LastFmArtistStat[] = await Promise.all(
      rawArtists.map(async (a: any, idx: number) => {
        const name = a.name || '';
        const matchingAlbum = albums.find(
          (alb) => alb.artist.toLowerCase() === name.toLowerCase() && alb.imageUrl
        );
        const fallbackImg = matchingAlbum?.imageUrl || '';
        const imageUrl = resolveArtistImg
          ? await resolveArtistImg(name, fallbackImg)
          : fallbackImg;

        return {
          rank: idx + 1,
          name,
          playcount: Number(a.playcount || 0),
          url: a.url || '',
          imageUrl,
        };
      })
    );

    const tracks: LastFmTrackStat[] = rawTracks.map((t: any, idx: number) => ({
      rank: idx + 1,
      name: t.name || '',
      artist: t.artist?.name || '',
      playcount: Number(t.playcount || 0),
      url: t.url || '',
    }));

    return {
      period,
      albums,
      artists,
      tracks,
    };
  } catch {
    return null;
  }
}
