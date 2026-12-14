/**
 * ListenBrainz API v1 Adapter
 * Maps ListenBrainz public endpoints into the canonical types in ./core.ts
 * so all existing widgets, caches, and comparison logic work seamlessly.
 */
import type {
  LastFmAlbumStat,
  LastFmArtistStat,
  LastFmTrackStat,
  LastFmUserProfile,
  PeriodStats,
  StatsPeriod,
} from "./core";

declare const __GIT_COMMIT__: string | undefined;

const LISTENBRAINZ_API_BASE = "https://api.listenbrainz.org/1";
export const LISTENBRAINZ_USERNAME = "bagi-sh";
const METABRAINZ_CONTACT = "bagi.aq@proton.me";
const METABRAINZ_APP_NAME = "bagi-sh.github.io";

export function getMetaBrainzUserAgent(mode: "Buildtime" | "Runtime"): string {
  const commit = typeof __GIT_COMMIT__ !== "undefined" ? __GIT_COMMIT__ : "dev";
  return `${METABRAINZ_APP_NAME}/${mode}-${commit} ( ${METABRAINZ_CONTACT} )`;
}

function getLbFetchInit(): RequestInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  // Browsers forbid setting User-Agent in fetch; only attach in Node.js (build-time)
  if (typeof window === "undefined") {
    headers["User-Agent"] = getMetaBrainzUserAgent("Buildtime");
  }
  return { headers };
}

function mapPeriodToLbRange(
  period: StatsPeriod,
): "week" | "month" | "this_year" | "all_time" {
  if (period === "7day") return "week";
  if (period === "1month") return "month";
  if (period === "this_year") return "this_year";
  return "all_time";
}

function buildCoverArtUrl(mbid?: string): string {
  if (!mbid) return "";
  return `https://coverartarchive.org/release/${encodeURIComponent(mbid)}/front-250`;
}

export interface ListenBrainzNowPlaying {
  isPlaying: boolean;
  trackName: string;
  artistName: string;
  text: string;
}

/**
 * Validates whether a ListenBrainz username exists.
 */
export async function fetchListenBrainzUserStatus(
  username: string,
): Promise<"ok" | "not_found" | "error"> {
  if (!username) return "not_found";

  try {
    const res = await fetch(
      `${LISTENBRAINZ_API_BASE}/user/${encodeURIComponent(username)}/listen-count`,
      getLbFetchInit(),
    );
    if (res.status === 404) return "not_found";
    if (!res.ok) return "error";
    const data = await res.json().catch(() => null);
    return typeof data?.payload?.count === "number" ? "ok" : "error";
  } catch {
    return "error";
  }
}

/**
 * Fetches total listen count and artist count for a ListenBrainz profile.
 */
export async function fetchListenBrainzUserInfo(
  username: string,
): Promise<LastFmUserProfile | null> {
  if (!username) return null;

  try {
    const encoded = encodeURIComponent(username);
    const [countRes, artistsRes] = await Promise.all([
      fetch(
        `${LISTENBRAINZ_API_BASE}/user/${encoded}/listen-count`,
        getLbFetchInit(),
      ),
      fetch(
        `${LISTENBRAINZ_API_BASE}/stats/user/${encoded}/artists?range=all_time&count=1`,
        getLbFetchInit(),
      ),
    ]);

    if (!countRes.ok) return null;
    const countJson = await countRes.json();
    const totalScrobbles = Number(countJson?.payload?.count ?? 0);

    let artistCount: number | undefined;
    if (artistsRes.ok) {
      const artistsJson = await artistsRes.json().catch(() => null);
      const total = artistsJson?.payload?.total_artist_count;
      if (typeof total === "number") {
        artistCount = total;
      }
    }

    return {
      username,
      totalScrobbles,
      artistCount,
      profileUrl: `https://listenbrainz.org/user/${encoded}`,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches current playing-now track, falling back to the most recent listen.
 */
export async function fetchListenBrainzNowPlaying(
  username: string,
): Promise<ListenBrainzNowPlaying | null> {
  if (!username) return null;

  const encoded = encodeURIComponent(username);

  try {
    const playingRes = await fetch(
      `${LISTENBRAINZ_API_BASE}/user/${encoded}/playing-now`,
      getLbFetchInit(),
    );
    if (playingRes.ok) {
      const playingJson = await playingRes.json();
      const first = playingJson?.payload?.listens?.[0];
      const meta = first?.track_metadata;
      if (meta?.track_name && meta?.artist_name) {
        return {
          isPlaying: true,
          trackName: meta.track_name,
          artistName: meta.artist_name,
          text: `${meta.track_name} - ${meta.artist_name}`,
        };
      }
    }

    const recentRes = await fetch(
      `${LISTENBRAINZ_API_BASE}/user/${encoded}/listens?count=1`,
      getLbFetchInit(),
    );
    if (!recentRes.ok) return null;

    const recentJson = await recentRes.json();
    const last = recentJson?.payload?.listens?.[0];
    const meta = last?.track_metadata;
    if (!meta?.track_name || !meta?.artist_name) return null;

    return {
      isPlaying: false,
      trackName: meta.track_name,
      artistName: meta.artist_name,
      text: `${meta.track_name} - ${meta.artist_name}`,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches Top Releases (albums), Artists, and Recordings (tracks) from ListenBrainz.
 */
export async function fetchListenBrainzPeriodStats(
  username: string,
  period: StatsPeriod,
  limit = 6,
  resolveArtistImg?: (
    artistName: string,
    fallbackAlbumImg: string,
  ) => Promise<string>,
): Promise<PeriodStats | null> {
  if (!username) return null;

  const encoded = encodeURIComponent(username);
  const range = mapPeriodToLbRange(period);
  const qs = `range=${range}&count=${limit}`;

  try {
    const [releasesRes, artistsRes, recordingsRes] = await Promise.all([
      fetch(
        `${LISTENBRAINZ_API_BASE}/stats/user/${encoded}/releases?${qs}`,
        getLbFetchInit(),
      ),
      fetch(
        `${LISTENBRAINZ_API_BASE}/stats/user/${encoded}/artists?${qs}`,
        getLbFetchInit(),
      ),
      fetch(
        `${LISTENBRAINZ_API_BASE}/stats/user/${encoded}/recordings?${qs}`,
        getLbFetchInit(),
      ),
    ]);

    if (!releasesRes.ok || !artistsRes.ok || !recordingsRes.ok) return null;

    const [releasesData, artistsData, recordingsData] = await Promise.all([
      releasesRes.json(),
      artistsRes.json(),
      recordingsRes.json(),
    ]);

    const rawReleases = releasesData?.payload?.releases || [];
    const rawArtists = artistsData?.payload?.artists || [];
    const rawRecordings = recordingsData?.payload?.recordings || [];

    const albums: LastFmAlbumStat[] = rawReleases.map((r: any, idx: number) => {
      const mbid = r.release_mbid || "";
      return {
        rank: idx + 1,
        name: r.release_name || "",
        artist: r.artist_name || "",
        playcount: Number(r.listen_count || 0),
        url: mbid
          ? `https://musicbrainz.org/release/${mbid}`
          : `https://listenbrainz.org/user/${encoded}`,
        imageUrl: buildCoverArtUrl(mbid),
      };
    });

    const artists: LastFmArtistStat[] = await Promise.all(
      rawArtists.map(async (a: any, idx: number) => {
        const name = a.artist_name || "";
        const mbid = a.artist_mbid || "";
        const matchingAlbum = albums.find(
          (alb) =>
            alb.artist.toLowerCase() === name.toLowerCase() && alb.imageUrl,
        );
        const fallbackImg = matchingAlbum?.imageUrl || "";
        const imageUrl = resolveArtistImg
          ? await resolveArtistImg(name, fallbackImg)
          : fallbackImg;

        return {
          rank: idx + 1,
          name,
          playcount: Number(a.listen_count || 0),
          url: mbid
            ? `https://musicbrainz.org/artist/${mbid}`
            : `https://listenbrainz.org/user/${encoded}`,
          imageUrl,
        };
      }),
    );

    const tracks: LastFmTrackStat[] = rawRecordings.map(
      (t: any, idx: number) => {
        const mbid = t.recording_mbid || "";
        return {
          rank: idx + 1,
          name: t.track_name || "",
          artist: t.artist_name || "",
          playcount: Number(t.listen_count || 0),
          url: mbid
            ? `https://musicbrainz.org/recording/${mbid}`
            : `https://listenbrainz.org/user/${encoded}`,
        };
      },
    );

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
