// Zero-dependency ES module for launching Universal Website Review in session-only demo mode.
// Pins stay private to the current browser tab (sessionStorage) with zero server writes.

const SCRIPT_ATTR = 'data-uwc-demo-loader';
let pendingLoad = null;

function preserveScroll(fn) {
  const sx = window.scrollX;
  const sy = window.scrollY;
  fn();
  if (window.scrollX !== sx || window.scrollY !== sy) {
    window.scrollTo({ left: sx, top: sy, behavior: 'auto' });
  }
}

function markReviewUrl() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('review') === '1') return;
    url.searchParams.set('review', '1');
    const next = `${url.pathname}${url.search}${url.hash}`;
    preserveScroll(() => {
      window.history.replaceState(window.history.state, '', next);
    });
  } catch {
    // Ignore restricted history APIs (e.g. sandboxed iframes).
  }
}

function activateOverlay({ commentMode, drawerOpen, updateUrl }) {
  const api = window.UniversalWebCritique;
  if (!api || typeof api.activate !== 'function') return false;
  if (updateUrl) markReviewUrl();
  preserveScroll(() => {
    api.activate({ commentMode, drawerOpen });
  });
  return true;
}

function loadOverlayScript(overlayUrl) {
  if (pendingLoad) return pendingLoad;

  pendingLoad = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[${SCRIPT_ATTR}="true"]`);
    if (existing) {
      if (window.UniversalWebCritique) {
        resolve(window.UniversalWebCritique);
        return;
      }
      existing.addEventListener('load', () => resolve(window.UniversalWebCritique), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${overlayUrl}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = overlayUrl;
    script.defer = true;
    script.setAttribute(SCRIPT_ATTR, 'true');
    script.addEventListener('load', () => resolve(window.UniversalWebCritique), { once: true });
    script.addEventListener('error', () => {
      pendingLoad = null;
      script.remove();
      reject(new Error(`Failed to load ${overlayUrl}`));
    }, { once: true });
    (document.head || document.documentElement).appendChild(script);
  });

  return pendingLoad;
}

export async function launchReviewDemo({
  overlayUrl = '/review-overlay.js',
  storageKey = 'uwc-demo-v1',
  title = 'Universal Website Review (Session Demo)',
  commentMode = true,
  drawerOpen = false,
  updateUrl = true
} = {}) {
  const sx = window.scrollX;
  const sy = window.scrollY;

  // Never overwrite or double-load an already-mounted overlay (e.g. localhost review proxy or prior click).
  if (window.UniversalWebCritique) {
    activateOverlay({ commentMode, drawerOpen, updateUrl });
    return window.UniversalWebCritique;
  }

  window.UWC_CONFIG = {
    endpoint: '',
    storage: 'session',
    storageKey,
    title,
    autoMount: true,
    visibleByDefault: true
  };

  if (updateUrl) markReviewUrl();

  await loadOverlayScript(overlayUrl);

  preserveScroll(() => {
    if (window.UniversalWebCritique && typeof window.UniversalWebCritique.activate === 'function') {
      window.UniversalWebCritique.activate({ commentMode, drawerOpen });
    }
  });

  if (window.scrollX !== sx || window.scrollY !== sy) {
    window.scrollTo({ left: sx, top: sy, behavior: 'auto' });
  }

  return window.UniversalWebCritique;
}

export function bindTryItNowButtons(selector = '[data-try-review]', opts = {}) {
  const buttons = Array.from(document.querySelectorAll(selector));
  const cleanups = buttons.map((btn) => {
    const onClick = (event) => {
      event.preventDefault();
      launchReviewDemo(opts).catch((err) => {
        console.error('[uwc-demo]', err);
      });
    };
    btn.addEventListener('click', onClick);
    return () => btn.removeEventListener('click', onClick);
  });

  return () => {
    cleanups.forEach((cleanup) => cleanup());
  };
}
