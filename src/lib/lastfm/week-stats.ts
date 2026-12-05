/**
 * Weekly Stats Adapter
 * Reuses the unified build-time Last.fm cache (getBuildTimeStatsBundle)
 * instead of making duplicate API calls.
 */
import { getBuildTimeStatsBundle } from "./build-cache";
import { LISTENBRAINZ_USERNAME } from "./listenbrainz";

export interface ItemStat {
  name: string;
  subtext: string;
  playcount: string;
  url: string;
}

export interface WeeklyStats {
  albums: ItemStat[];
  artists: ItemStat[];
  tracks: ItemStat[];
}

export async function getWeeklyStats(
  username: string,
  apiKey: string,
  listenbrainzUsername = LISTENBRAINZ_USERNAME,
): Promise<WeeklyStats | null> {
  const bundle = await getBuildTimeStatsBundle(
    username,
    apiKey,
    listenbrainzUsername,
  );
  if (!bundle) return null;

  const week = bundle.periods["7day"];

  return {
    albums: week.albums.slice(0, 3).map((a) => ({
      name: a.name,
      subtext: a.artist,
      playcount: String(a.playcount),
      url: a.url,
    })),
    artists: week.artists.slice(0, 3).map((a) => ({
      name: a.name,
      subtext: `${a.playcount} scrobbles`,
      playcount: String(a.playcount),
      url: a.url,
    })),
    tracks: week.tracks.slice(0, 3).map((t) => ({
      name: t.name,
      subtext: t.artist,
      playcount: String(t.playcount),
      url: t.url,
    })),
  };
}
