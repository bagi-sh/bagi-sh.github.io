/**
 * Client-Side Last.fm Stats Controller
 * - Hydrates instantly from /data/lastfm-stats.json
 * - Checks Last.fm user.getinfo playcount to detect staleness
 * - Caches refreshed & on-demand periods (e.g. overall) in localStorage
 */
import {
  fetchLastFmPeriodStats,
  fetchLastFmUserInfo,
  normalizeAlbumKey,
  type LastFmAlbumStat,
  type LastFmStatsBundle,
  type PeriodStats,
  type StatsPeriod,
} from "./core";
import {
  fetchListenBrainzPeriodStats,
  fetchListenBrainzUserInfo,
  LISTENBRAINZ_USERNAME,
} from "./listenbrainz";
import {
  compareTastePools,
  getLastVisitorProvider,
  getLastVisitorUsername,
  pickRandomMatches,
  resolveHostTastePool,
  resolveVisitorTastePool,
  type MusicProvider,
  type TasteComparisonResult,
} from "./taste-compare";

const STORAGE_KEY = "bagi_lastfm_stats_v2";

interface LocalStorageCache {
  totalScrobbles: number;
  updatedAt: string;
  periods: Partial<Record<StatsPeriod, PeriodStats>>;
  reviewMap?: Record<string, { pt?: string; en?: string }>;
}

/**
 * Resolves artist portrait at runtime via CORS-friendly iTunes Search API,
 * falling back to the artist's top album cover from Last.fm.
 */
async function resolveArtistImageRuntime(
  artistName: string,
  fallbackAlbumImg: string,
): Promise<string> {
  if (fallbackAlbumImg) return fallbackAlbumImg;

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(artistName)}&entity=album&limit=1`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const art = json?.results?.[0]?.artworkUrl100;
      if (art && typeof art === "string") {
        return art.replace("100x100bb", "300x300bb");
      }
    }
  } catch {
    // Ignore and use fallback
  }
  return "";
}

function readLocalCache(): LocalStorageCache | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LocalStorageCache) : null;
  } catch {
    return null;
  }
}

function writeLocalCache(cache: LocalStorageCache): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or unavailable
  }
}

function buildReviewLookupFromBundle(
  bundle: LastFmStatsBundle,
): Map<string, { pt?: string; en?: string }> {
  const map = new Map<string, { pt?: string; en?: string }>();
  for (const periodKey of ["7day", "1month"] as const) {
    const p = bundle.periods[periodKey];
    if (!p) continue;
    for (const alb of p.albums) {
      if (alb.reviewUrls) {
        map.set(normalizeAlbumKey(alb.artist, alb.name), alb.reviewUrls);
      }
    }
  }
  return map;
}

function attachReviewUrls(
  albums: LastFmAlbumStat[],
  reviewMap: Map<string, { pt?: string; en?: string }>,
): LastFmAlbumStat[] {
  return albums.map((alb) => {
    const found = reviewMap.get(normalizeAlbumKey(alb.artist, alb.name));
    return found ? { ...alb, reviewUrls: found } : alb;
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function initLastFmStatsPage(): void {
  const root = document.getElementById("lastfm-stats-root");
  if (!root) return;

  const apiKey = root.dataset.apiKey || "";
  const username = root.dataset.username || "";
  const lbUsername = root.dataset.lbUsername || LISTENBRAINZ_USERNAME;
  const lang = (root.dataset.lang === "en" ? "en" : "pt") as "pt" | "en";
  const reviewLabel = root.dataset.reviewLabel || "review";
  const scrobblesLabel = root.dataset.scrobblesLabel || "scrobbles";
  const syncLabelLive = root.dataset.syncLive || "synced";
  const syncLabelCached = root.dataset.syncCached || "cached";
  const syncLabelFetching = root.dataset.syncFetching || "fetching...";

  const scrobblesEl = document.getElementById("lfm-total-scrobbles");
  const artistsCountEl = document.getElementById("lfm-total-artists");
  const syncStatusEl = document.getElementById("lfm-sync-status");

  const albumsGridEl = document.getElementById("lfm-albums-grid");
  const albumsListEl = document.getElementById("lfm-albums-list");
  const artistsGridEl = document.getElementById("lfm-artists-grid");
  const artistsListEl = document.getElementById("lfm-artists-list");
  const tracksListEl = document.getElementById("lfm-tracks-list");
  const filterBtns =
    root.querySelectorAll<HTMLButtonElement>(".period-filter-btn");

  let activePeriod: StatsPeriod = "7day";
  let staticBundle: LastFmStatsBundle | null = null;
  let reviewMap = new Map<string, { pt?: string; en?: string }>();
  let localCache = readLocalCache();
  let remoteTotalScrobbles: number | null = null;

  function setSyncStatus(text: string, isLive = false) {
    if (!syncStatusEl) return;
    syncStatusEl.textContent = text;
    syncStatusEl.classList.toggle("is-live", isLive);
  }

  function renderPeriod(periodData: PeriodStats) {
    // 1. Albums Grid (3x2) + Ordered List
    if (albumsGridEl && albumsListEl) {
      albumsGridEl.innerHTML = periodData.albums
        .slice(0, 6)
        .map((alb) => {
          const imgHtml = alb.imageUrl
            ? `<img src="${escapeHtml(alb.imageUrl)}" alt="${escapeHtml(alb.name)}" loading="lazy" />`
            : `<div class="cover-fallback">${alb.rank}</div>`;
          return `
            <a href="${escapeHtml(alb.url)}" target="_blank" rel="noopener noreferrer" class="lfm-cover-tile" title="${escapeHtml(alb.name)} — ${escapeHtml(alb.artist)}">
              ${imgHtml}
              <span class="tile-rank">0${alb.rank}</span>
            </a>
          `;
        })
        .join("");

      albumsListEl.innerHTML = periodData.albums
        .slice(0, 6)
        .map((alb) => {
          const reviewUrl =
            alb.reviewUrls?.[lang] || alb.reviewUrls?.pt || alb.reviewUrls?.en;
          const reviewLink = reviewUrl
            ? ` <a href="${escapeHtml(reviewUrl)}" class="review-badge">[${escapeHtml(reviewLabel)} ->]</a>`
            : "";
          return `
            <li class="lfm-rank-item">
              <span class="rank-num">0${alb.rank}.</span>
              <div class="rank-text">
                <a href="${escapeHtml(alb.url)}" target="_blank" rel="noopener noreferrer" class="rank-title">${escapeHtml(alb.name)}</a>
                <span class="rank-sub">${escapeHtml(alb.artist)} · ${alb.playcount} ${escapeHtml(scrobblesLabel)}${reviewLink}</span>
              </div>
            </li>
          `;
        })
        .join("");
    }

    // 2. Artists Grid (3x2) + Ordered List
    if (artistsGridEl && artistsListEl) {
      artistsGridEl.innerHTML = periodData.artists
        .slice(0, 6)
        .map((art) => {
          const imgHtml = art.imageUrl
            ? `<img src="${escapeHtml(art.imageUrl)}" alt="${escapeHtml(art.name)}" loading="lazy" />`
            : `<div class="cover-fallback">${escapeHtml(art.name.slice(0, 2))}</div>`;
          return `
            <a href="${escapeHtml(art.url)}" target="_blank" rel="noopener noreferrer" class="lfm-cover-tile" title="${escapeHtml(art.name)}">
              ${imgHtml}
              <span class="tile-rank">0${art.rank}</span>
            </a>
          `;
        })
        .join("");

      artistsListEl.innerHTML = periodData.artists
        .slice(0, 6)
        .map(
          (art) => `
          <li class="lfm-rank-item">
            <span class="rank-num">0${art.rank}.</span>
            <div class="rank-text">
              <a href="${escapeHtml(art.url)}" target="_blank" rel="noopener noreferrer" class="rank-title">${escapeHtml(art.name)}</a>
              <span class="rank-sub">${art.playcount} ${escapeHtml(scrobblesLabel)}</span>
            </div>
          </li>
        `,
        )
        .join("");
    }

    // 3. Tracks List: {pos} {title} - {artist} | {scrobbles}
    if (tracksListEl) {
      tracksListEl.innerHTML = periodData.tracks
        .slice(0, 6)
        .map(
          (trk) => `
          <li class="lfm-track-row">
            <span class="rank-num">0${trk.rank}.</span>
            <a href="${escapeHtml(trk.url)}" target="_blank" rel="noopener noreferrer" class="track-link">${escapeHtml(trk.name)}</a>
            <span class="track-sep">-</span>
            <span class="track-artist">${escapeHtml(trk.artist)}</span>
            <span class="track-sep">|</span>
            <span class="track-plays">${trk.playcount} ${escapeHtml(scrobblesLabel)}</span>
          </li>
        `,
        )
        .join("");
    }
  }

  async function selectPeriod(period: StatsPeriod, forceRemote = false) {
    activePeriod = period;
    filterBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.period === period);
    });

    // Check if localStorage has fresher or on-demand data
    const cachedPeriod = localCache?.periods?.[period];
    const staticPeriod =
      period !== "overall" ? staticBundle?.periods?.[period] : undefined;

    const isLocalFresh =
      cachedPeriod &&
      (remoteTotalScrobbles === null ||
        (localCache?.totalScrobbles ?? 0) >= remoteTotalScrobbles);

    if (!forceRemote && isLocalFresh && cachedPeriod) {
      renderPeriod({
        ...cachedPeriod,
        albums: attachReviewUrls(cachedPeriod.albums, reviewMap),
      });
      setSyncStatus(syncLabelCached, false);
      return;
    }

    if (
      !forceRemote &&
      staticPeriod &&
      (remoteTotalScrobbles === null ||
        (staticBundle?.profile.totalScrobbles ?? 0) >= remoteTotalScrobbles)
    ) {
      renderPeriod(staticPeriod);
      setSyncStatus(syncLabelCached, false);
      return;
    }

    // Fetch live (ListenBrainz primary, Last.fm fallback)
    if (!lbUsername && (!apiKey || !username)) return;
    setSyncStatus(syncLabelFetching, false);

    let liveData = lbUsername
      ? await fetchListenBrainzPeriodStats(
          lbUsername,
          period,
          6,
          resolveArtistImageRuntime,
        )
      : null;

    if (!liveData && apiKey && username) {
      liveData = await fetchLastFmPeriodStats(
        username,
        apiKey,
        period,
        6,
        resolveArtistImageRuntime,
      );
    }

    if (liveData) {
      const enriched: PeriodStats = {
        ...liveData,
        albums: attachReviewUrls(liveData.albums, reviewMap),
      };

      const nextScrobbles =
        remoteTotalScrobbles ?? staticBundle?.profile.totalScrobbles ?? 0;
      localCache = {
        totalScrobbles: nextScrobbles,
        updatedAt: new Date().toISOString(),
        periods: {
          ...(localCache?.periods || {}),
          [period]: enriched,
        },
      };
      writeLocalCache(localCache);

      if (activePeriod === period) {
        renderPeriod(enriched);
        setSyncStatus(syncLabelLive, true);
      }
    }
  }

  async function bootstrap() {
    // 1. Load static JSON snapshot first for instant paint
    try {
      const res = await fetch("/data/lastfm-stats.json");
      if (res.ok) {
        staticBundle = (await res.json()) as LastFmStatsBundle;
        reviewMap = buildReviewLookupFromBundle(staticBundle);

        if (scrobblesEl && staticBundle.profile.totalScrobbles) {
          scrobblesEl.textContent =
            staticBundle.profile.totalScrobbles.toLocaleString();
        }
        if (artistsCountEl && staticBundle.profile.artistCount) {
          artistsCountEl.textContent =
            staticBundle.profile.artistCount.toLocaleString();
        }
      }
    } catch {
      // Static JSON unavailable; rely on localStorage or live fetch
    }

    // Render initial 7day immediately
    await selectPeriod("7day");

    // 2. Check remote listen count (ListenBrainz primary, Last.fm fallback)
    if (lbUsername || (apiKey && username)) {
      let remoteProfile = lbUsername
        ? await fetchListenBrainzUserInfo(lbUsername)
        : null;
      if (!remoteProfile && apiKey && username) {
        remoteProfile = await fetchLastFmUserInfo(username, apiKey);
      }
      if (remoteProfile) {
        remoteTotalScrobbles = remoteProfile.totalScrobbles;
        if (scrobblesEl) {
          scrobblesEl.textContent =
            remoteProfile.totalScrobbles.toLocaleString();
        }
        if (artistsCountEl && remoteProfile.artistCount) {
          artistsCountEl.textContent =
            remoteProfile.artistCount.toLocaleString();
        }

        const knownScrobbles =
          localCache?.periods?.[activePeriod] &&
          localCache.totalScrobbles >= remoteProfile.totalScrobbles
            ? localCache.totalScrobbles
            : (staticBundle?.profile.totalScrobbles ?? 0);

        if (remoteProfile.totalScrobbles > knownScrobbles) {
          await selectPeriod(activePeriod, true);
        } else {
          setSyncStatus(syncLabelLive, true);
        }
      }
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const period = btn.dataset.period as StatsPeriod;
      if (period && period !== activePeriod) {
        selectPeriod(period);
      }
    });
  });

  // --- Interactive Taste Comparison Modal ---
  const compareTrigger = document.getElementById("lfm-compare-trigger");
  const compareModal = document.getElementById("lfm-compare-modal");
  const compareCloseX = document.getElementById("lfm-compare-close-x");
  const compareCloseBtn = document.getElementById("lfm-compare-close-btn");
  const compareForm = document.getElementById(
    "lfm-compare-form",
  ) as HTMLFormElement | null;
  const visitorInput = document.getElementById(
    "lfm-visitor-input",
  ) as HTMLInputElement | null;
  const compareStatus = document.getElementById("lfm-compare-status");
  const compareResultEl = document.getElementById("lfm-compare-result");
  const scoreHeadlineEl = document.getElementById("lfm-score-headline");
  const asciiBarEl = document.getElementById("lfm-ascii-bar");
  const matchListEl = document.getElementById("lfm-match-list");
  const rerollBtn = document.getElementById("lfm-compare-reroll");
  const providerBtns =
    document.querySelectorAll<HTMLButtonElement>(".lfm-provider-btn");
  const disclaimerEl = document.getElementById("lfm-lastfm-disclaimer");

  let selectedProvider: MusicProvider = getLastVisitorProvider();
  let lastComparison: TasteComparisonResult | null = null;
  let lastShownTexts: string[] = [];

  function syncProviderUI(provider: MusicProvider): void {
    selectedProvider = provider;
    providerBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.provider === provider);
    });
    if (disclaimerEl) {
      disclaimerEl.hidden = provider !== "lastfm";
    }
    if (visitorInput) {
      const ph =
        provider === "listenbrainz"
          ? compareModal?.dataset.placeholderLb || "seu_usuario_listenbrainz"
          : compareModal?.dataset.placeholderLfm || "seu_usuario_lastfm";
      visitorInput.placeholder = ph;
    }
  }

  syncProviderUI(selectedProvider);

  providerBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const provider =
        (btn.dataset.provider as MusicProvider) || "listenbrainz";
      syncProviderUI(provider);
      setCompareStatus("");
    });
  });

  function renderAsciiBar(pct: number): string {
    const total = 20;
    const filled = Math.round((pct / 100) * total);
    return `[${"█".repeat(filled)}${"░".repeat(total - filled)}] ${pct}%`;
  }

  function renderMatchItems(): void {
    if (!lastComparison || !matchListEl) return;
    const picked = pickRandomMatches(
      lastComparison.candidates,
      lastShownTexts,
      5,
    );
    lastShownTexts = picked.map((m) => m.text);

    matchListEl.innerHTML = picked
      .map(
        (m) => `
      <li class="lfm-match-item">
        <span class="lfm-match-prefix">&gt;</span>${escapeHtml(m.text)}
      </li>
    `,
      )
      .join("");
  }

  function setCompareStatus(msg: string, isError = false): void {
    if (!compareStatus) return;
    compareStatus.textContent = msg;
    compareStatus.classList.toggle("is-error", isError);
    compareStatus.hidden = !msg;
  }

  function openCompareModal(): void {
    if (!compareModal) return;
    if (visitorInput && !visitorInput.value) {
      visitorInput.value = getLastVisitorUsername();
    }
    compareModal.classList.add("active");
    compareModal.setAttribute("aria-hidden", "false");
    visitorInput?.focus();

    // If user already compared in this session, re-roll matches automatically on reopen
    if (lastComparison && compareResultEl && !compareResultEl.hidden) {
      renderMatchItems();
    }
  }

  function closeCompareModal(): void {
    if (!compareModal) return;
    compareModal.classList.remove("active");
    compareModal.setAttribute("aria-hidden", "true");
  }

  async function runComparison(visitorName: string): Promise<void> {
    if (!compareModal || !compareResultEl) return;

    const loadingText = compareModal.dataset.loading || "fetching...";
    const headlinePrefix = compareModal.dataset.headline || "match:";
    const errNotFound = compareModal.dataset.errNotFound || "User not found.";
    const errPrivate = compareModal.dataset.errPrivate || "Private profile.";
    const errGeneric = compareModal.dataset.errGeneric || "Comparison failed.";

    compareResultEl.hidden = true;
    setCompareStatus(loadingText, false);

    const [hostPool, visitorRes] = await Promise.all([
      resolveHostTastePool(
        staticBundle?.tastePool,
        lbUsername,
        username,
        apiKey,
      ),
      resolveVisitorTastePool(visitorName, selectedProvider, apiKey),
    ]);

    if (!hostPool) {
      setCompareStatus(errGeneric, true);
      return;
    }

    if (visitorRes.status === "not_found") {
      setCompareStatus(errNotFound, true);
      return;
    }

    if (visitorRes.status === "private" || !visitorRes.pool) {
      setCompareStatus(
        visitorRes.status === "error" ? errGeneric : errPrivate,
        true,
      );
      return;
    }

    setCompareStatus("");
    lastComparison = compareTastePools(
      hostPool,
      visitorRes.pool,
      visitorRes.username,
      visitorRes.fromCache,
      lang,
    );
    lastShownTexts = [];

    if (scoreHeadlineEl) {
      scoreHeadlineEl.textContent = `${headlinePrefix} ${lastComparison.percentage}% (${lastComparison.visitorUsername})`;
    }
    if (asciiBarEl) {
      asciiBarEl.textContent = renderAsciiBar(lastComparison.percentage);
    }

    renderMatchItems();
    compareResultEl.hidden = false;
  }

  compareTrigger?.addEventListener("click", openCompareModal);
  compareCloseX?.addEventListener("click", closeCompareModal);
  compareCloseBtn?.addEventListener("click", closeCompareModal);

  compareModal?.addEventListener("click", (e) => {
    if (e.target === compareModal) closeCompareModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && compareModal?.classList.contains("active")) {
      closeCompareModal();
    }
  });

  compareForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nick = visitorInput?.value.trim() || "";
    if (nick) {
      runComparison(nick);
    }
  });

  rerollBtn?.addEventListener("click", () => {
    renderMatchItems();
  });

  bootstrap();
}
