/**
 * Chaos & Sudo Session State Manager
 * Uses sessionStorage so effects persist across F5 / page navigation
 * and automatically reset when the tab or browser window is closed.
 */

export type ChaosFlag = 'fonts' | 'images' | 'layout' | 'api';

const SUDO_KEY = 'bagi_sudo';
const CHAOS_KEY = 'bagi_chaos';

export function hasSudo(): boolean {
  try {
    return sessionStorage.getItem(SUDO_KEY) === '1';
  } catch {
    return false;
  }
}

export function grantSudo(): void {
  try {
    sessionStorage.setItem(SUDO_KEY, '1');
    window.dispatchEvent(new CustomEvent('bagi:sudo-granted'));
  } catch {
    // Ignore storage errors
  }
}

export function getChaosFlags(): ChaosFlag[] {
  try {
    const raw = sessionStorage.getItem(CHAOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addChaosFlags(flags: ChaosFlag[]): void {
  try {
    const current = new Set(getChaosFlags());
    for (const f of flags) current.add(f);
    sessionStorage.setItem(CHAOS_KEY, JSON.stringify([...current]));
  } catch {
    // Ignore storage errors
  }
}

export function clearChaos(): void {
  try {
    sessionStorage.removeItem(CHAOS_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Applies active chaos CSS classes and lightweight DOM corruptions.
 */
export function applyChaosToDocument(): void {
  if (typeof document === 'undefined') return;
  const flags = getChaosFlags();
  const root = document.documentElement;

  root.classList.toggle('chaos-no-fonts', flags.includes('fonts'));
  root.classList.toggle('chaos-no-images', flags.includes('images'));
  root.classList.toggle('chaos-skew-layout', flags.includes('layout'));
  root.classList.toggle('chaos-broken-api', flags.includes('api'));

  if (flags.includes('images')) {
    document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
      if (!img.dataset.corrupted) {
        img.dataset.corrupted = '1';
        img.src = '/dev/null/corrupted_inode.png';
        img.alt = `[ERR_IMG_0x404: ${img.alt || 'missing'}]`;
      }
    });
  }

  if (flags.includes('api')) {
    const trackEl = document.getElementById('lastfm-track');
    if (trackEl) trackEl.textContent = '[ERR_503: UPSTREAM_DEAD]';

    const scrobblesEl = document.getElementById('lfm-total-scrobbles');
    if (scrobblesEl) scrobblesEl.textContent = 'NaN';

    const artistsEl = document.getElementById('lfm-total-artists');
    if (artistsEl) artistsEl.textContent = '0xDEAD';

    document.querySelectorAll<HTMLElement>('.stats-grid .item-subtext').forEach((el) => {
      el.textContent = 'undefined scrobbles';
    });
  }
}
