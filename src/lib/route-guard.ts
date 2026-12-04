/**
 * Client-side 404 Route Guard
 * Intercepts internal link clicks and language switches to prevent accidental 404 navigation,
 * displaying a TUI modal when a translation or route is unavailable.
 */

type GuardLang = 'pt' | 'en';

interface GuardModalOptions {
  title: string;
  message: string;
  closeLabel: string;
  fallbackHref?: string;
  fallbackLabel?: string;
}

const GUARD_TIMEOUT_MS = 1500;
const MODAL_ID = 'route-guard-modal';

function getPageLang(): GuardLang {
  return document.documentElement.lang === 'en' ? 'en' : 'pt';
}

function getOrCreateModal(): HTMLElement {
  let modal = document.getElementById(MODAL_ID);
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = MODAL_ID;
  modal.className = 'route-guard-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
    <div class="route-guard-box">
      <div class="route-guard-header">
        <span class="route-guard-title" id="route-guard-title"></span>
      </div>
      <p class="route-guard-message" id="route-guard-message"></p>
      <div class="route-guard-actions">
        <button type="button" class="route-guard-btn is-primary" id="route-guard-close"></button>
        <a href="#" class="route-guard-btn" id="route-guard-fallback" data-no-guard="true" hidden></a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = modal.querySelector('#route-guard-close');
  closeBtn?.addEventListener('click', hideModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) hideModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('active')) {
      hideModal();
    }
  });

  return modal;
}

function showModal(options: GuardModalOptions): void {
  const modal = getOrCreateModal();
  const titleEl = modal.querySelector('#route-guard-title');
  const msgEl = modal.querySelector('#route-guard-message');
  const closeBtn = modal.querySelector<HTMLButtonElement>('#route-guard-close');
  const fallbackLink = modal.querySelector<HTMLAnchorElement>('#route-guard-fallback');

  if (titleEl) titleEl.textContent = options.title;
  if (msgEl) msgEl.textContent = options.message;
  if (closeBtn) closeBtn.textContent = options.closeLabel;

  if (fallbackLink) {
    if (options.fallbackHref && options.fallbackLabel) {
      fallbackLink.href = options.fallbackHref;
      fallbackLink.textContent = options.fallbackLabel;
      fallbackLink.hidden = false;
    } else {
      fallbackLink.hidden = true;
    }
  }

  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  closeBtn?.focus();
}

function hideModal(): void {
  const modal = document.getElementById(MODAL_ID);
  if (!modal) return;
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
}

function buildLangUnavailableOptions(
  targetLang: GuardLang,
  fallbackHref?: string
): GuardModalOptions {
  if (targetLang === 'pt') {
    return {
      title: ':: [404_GUARD] TRADUÇÃO INDISPONÍVEL',
      message: 'Esta página não está disponível em português.',
      closeLabel: '[Permanecer aqui]',
      fallbackHref,
      fallbackLabel: fallbackHref ? '[Ir para índice em PT]' : undefined,
    };
  }

  return {
    title: ':: [404_GUARD] TRANSLATION UNAVAILABLE',
    message: 'This page is not available in English.',
    closeLabel: '[Stay here]',
    fallbackHref,
    fallbackLabel: fallbackHref ? '[Go to EN index]' : undefined,
  };
}

function buildRouteNotFoundOptions(href: string, pageLang: GuardLang): GuardModalOptions {
  if (pageLang === 'pt') {
    return {
      title: ':: [404_GUARD] ROTA INDISPONÍVEL',
      message: `A rota "${href}" não foi encontrada (404 evitado).`,
      closeLabel: '[Fechar]',
    };
  }

  return {
    title: ':: [404_GUARD] ROUTE UNAVAILABLE',
    message: `The route "${href}" was not found (404 prevented).`,
    closeLabel: '[Close]',
  };
}

async function checkRouteExists(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GUARD_TIMEOUT_MS);

  try {
    let res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      credentials: 'same-origin',
    });

    if (res.status === 405) {
      res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        credentials: 'same-origin',
      });
    }

    return res.ok;
  } catch {
    // On timeout or network failure, allow normal navigation rather than blocking
    return true;
  } finally {
    clearTimeout(timer);
  }
}

function shouldInterceptClick(anchor: HTMLAnchorElement, event: MouseEvent): boolean {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.hasAttribute('download') || anchor.dataset.noGuard === 'true') return false;
  if (anchor.target && anchor.target !== '_self') return false;

  const rawHref = anchor.getAttribute('href');
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
    return false;
  }

  try {
    const resolved = new URL(anchor.href, window.location.origin);
    if (resolved.origin !== window.location.origin) return false;
    // Same-page hash navigation
    if (resolved.pathname === window.location.pathname && resolved.hash) return false;
  } catch {
    return false;
  }

  return true;
}

export function initRouteGuard(): void {
  if ((window as any).__bagiRouteGuardInit) return;
  (window as any).__bagiRouteGuardInit = true;

  document.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest('a') as HTMLAnchorElement | null;
    if (!anchor || !shouldInterceptClick(anchor, event)) return;

    event.preventDefault();

    const isLangSwitch = anchor.classList.contains('lang-switch');
    const pageLang = getPageLang();

    if (isLangSwitch && anchor.dataset.langUnavailable === 'true') {
      const targetLang: GuardLang = pageLang === 'pt' ? 'en' : 'pt';
      const fallbackHref = anchor.getAttribute('href') || undefined;
      showModal(buildLangUnavailableOptions(targetLang, fallbackHref));
      return;
    }

    const exists = await checkRouteExists(anchor.href);
    if (exists) {
      window.location.href = anchor.href;
      return;
    }

    if (isLangSwitch) {
      const targetLang: GuardLang = pageLang === 'pt' ? 'en' : 'pt';
      showModal(buildLangUnavailableOptions(targetLang));
    } else {
      const resolvedPath = new URL(anchor.href, window.location.origin).pathname;
      showModal(buildRouteNotFoundOptions(resolvedPath, pageLang));
    }
  });
}
