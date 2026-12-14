/**
 * Static JSON Endpoint: /data/lastfm-stats.json
 * Generated at build time using the shared Last.fm cache & blog review cross-links.
 */
import type { APIRoute } from 'astro';
import { getBuildTimeStatsBundle } from '../../lib/scrobbles/build-cache';
import { siteConfig } from '../../config/site';

export const GET: APIRoute = async () => {
  if (!siteConfig.features.scrobblesEnabled) {
    return new Response(
      JSON.stringify({
        frozen: true,
        profile: { username: '', totalScrobbles: 0, profileUrl: '' },
        generatedAt: new Date().toISOString(),
        periods: {
          '7day': { period: '7day', albums: [], artists: [], tracks: [] },
          '1month': { period: '1month', albums: [], artists: [], tracks: [] },
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const apiKey = import.meta.env.PUBLIC_LASTFM_API_KEY || '';
  const username = import.meta.env.PUBLIC_LASTFM_USERNAME || siteConfig.music.lastfmUsername;
  const lbUsername = import.meta.env.PUBLIC_LISTENBRAINZ_USERNAME || siteConfig.music.listenbrainzUsername;

  const bundle = await getBuildTimeStatsBundle(username, apiKey, lbUsername);

  if (!bundle) {
    return new Response(
      JSON.stringify({
        error: 'Last.fm credentials missing or offline without cache',
        profile: { username, totalScrobbles: 0, profileUrl: '' },
        generatedAt: new Date().toISOString(),
        periods: {
          '7day': { period: '7day', albums: [], artists: [], tracks: [] },
          '1month': { period: '1month', albums: [], artists: [], tracks: [] },
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  return new Response(JSON.stringify(bundle), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
