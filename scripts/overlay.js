(() => {
  'use strict';

  const GLOBAL_KEY = 'UniversalWebCritique';
  const CATEGORIES = ['UI / Layout', 'Bug', 'Copy', 'Feature', 'A11y'];
  const SEVERITIES = ['low', 'medium', 'high', 'critical'];
  const STATUSES = ['open', 'addressed', 'resolved'];
  const REACT_INTERNALS = /^(Fragment|Suspense|StrictMode|Provider|Consumer|ContextProvider|ContextConsumer)$/;
  const TRANSIENT_CLASS_RE = /^(active|selected|hover|focus|open|closed|loading|disabled|uwc-.*|is-.*|has-.*)$/i;
  const CURRENT_SCRIPT = document.currentScript;
  const DEFAULT_CSS = "/* Universal Web Critique — Zero-dependency overlay styles (.uwc-* scoped) */\n\n:root {\n  --uwc-bg: #ffffff;\n  --uwc-bg-soft: #f4f6f9;\n  --uwc-bg-muted: #e9edf3;\n  --uwc-border: #d5dce6;\n  --uwc-border-strong: #9aa7b8;\n  --uwc-ink: #111827;\n  --uwc-ink-soft: #4b5563;\n  --uwc-accent: #1d4ed8;\n  --uwc-accent-hover: #1e40af;\n  --uwc-accent-soft: #eff6ff;\n  --uwc-open: #0284c7;\n  --uwc-active: #ea580c;\n  --uwc-resolved: #059669;\n  --uwc-warn: #b45309;\n  --uwc-danger: #b91c1c;\n  --uwc-danger-soft: #fef2f2;\n  --uwc-font: system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  --uwc-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;\n  --uwc-shadow: 0 10px 30px rgba(17, 24, 39, 0.18), 0 2px 6px rgba(17, 24, 39, 0.08);\n}\n\nbody.uwc-comment-mode,\nbody.uwc-comment-mode *:not([data-uwc-ui=\"true\"]):not([data-uwc-ui=\"true\"] *) {\n  cursor: crosshair !important;\n}\n\n.uwc-ui,\n.uwc-ui *,\n.uwc-ui *::before,\n.uwc-ui *::after {\n  box-sizing: border-box;\n  font-family: var(--uwc-font);\n  letter-spacing: normal;\n  text-transform: none;\n}\n\n.uwc-ui :focus-visible {\n  outline: 2px solid var(--uwc-accent);\n  outline-offset: 2px;\n}\n\n.uwc-sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n}\n\n/* Mode banner */\n.uwc-banner {\n  position: fixed;\n  top: 12px;\n  left: 50%;\n  transform: translateX(-50%);\n  z-index: 2147483600;\n  display: inline-flex;\n  align-items: center;\n  gap: 10px;\n  max-width: calc(100vw - 24px);\n  padding: 7px 12px;\n  border-radius: 999px;\n  background: var(--uwc-ink);\n  color: #ffffff;\n  font-size: 12px;\n  font-weight: 600;\n  line-height: 1.3;\n  box-shadow: var(--uwc-shadow);\n}\n\n.uwc-banner.uwc-shift-left {\n  left: calc(50% - 196px);\n}\n\n.uwc-banner-btn {\n  border: 0;\n  border-radius: 999px;\n  padding: 4px 10px;\n  background: var(--uwc-accent);\n  color: #ffffff;\n  font-size: 11.5px;\n  font-weight: 700;\n  cursor: pointer;\n}\n\n.uwc-banner-btn:hover {\n  background: var(--uwc-accent-hover);\n}\n\n/* Hover highlight */\n.uwc-hover-box {\n  position: fixed;\n  z-index: 2147483588;\n  pointer-events: none;\n  border: 2px solid var(--uwc-open);\n  background: rgba(2, 132, 199, 0.12);\n  border-radius: 4px;\n}\n\n.uwc-hover-label {\n  position: absolute;\n  left: -2px;\n  bottom: calc(100% + 4px);\n  max-width: min(360px, 90vw);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  padding: 2px 7px;\n  border-radius: 4px;\n  background: var(--uwc-ink);\n  color: #ffffff;\n  font-family: var(--uwc-mono);\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.uwc-hover-label.uwc-label-inside {\n  bottom: auto;\n  top: 4px;\n  left: 4px;\n}\n\n/* Floating dock */\n.uwc-dock {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n  z-index: 2147483595;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 5px;\n  border-radius: 12px;\n  background: rgba(255, 255, 255, 0.96);\n  border: 1px solid var(--uwc-border-strong);\n  box-shadow: var(--uwc-shadow);\n}\n\n.uwc-dock.uwc-pos-left {\n  right: auto;\n  left: 16px;\n}\n\n/* Buttons & inputs */\n.uwc-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  min-height: 32px;\n  padding: 5px 11px;\n  border-radius: 8px;\n  border: 1px solid var(--uwc-border-strong);\n  background: var(--uwc-bg);\n  color: var(--uwc-ink);\n  font-size: 12.5px;\n  font-weight: 600;\n  line-height: 1.2;\n  white-space: nowrap;\n  cursor: pointer;\n}\n\n.uwc-btn:hover:not(:disabled) {\n  background: var(--uwc-bg-soft);\n}\n\n.uwc-btn:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n}\n\n.uwc-btn-primary {\n  background: var(--uwc-accent);\n  border-color: var(--uwc-accent);\n  color: #ffffff;\n}\n\n.uwc-btn-primary:hover:not(:disabled) {\n  background: var(--uwc-accent-hover);\n  border-color: var(--uwc-accent-hover);\n}\n\n.uwc-btn-sm {\n  min-height: 27px;\n  padding: 4px 8px;\n  font-size: 11.5px;\n  border-radius: 6px;\n}\n\n.uwc-btn-danger:hover:not(:disabled) {\n  border-color: var(--uwc-danger);\n  background: var(--uwc-danger-soft);\n  color: var(--uwc-danger);\n}\n\n.uwc-icon-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  padding: 0;\n  border-radius: 6px;\n  border: 1px solid var(--uwc-border);\n  background: var(--uwc-bg-soft);\n  color: var(--uwc-ink);\n  font-size: 15px;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.uwc-icon-btn:hover {\n  background: var(--uwc-bg-muted);\n}\n\n.uwc-textarea,\n.uwc-select,\n.uwc-input {\n  width: 100%;\n  margin: 0;\n  padding: 7px 9px;\n  border-radius: 7px;\n  border: 1px solid var(--uwc-border-strong);\n  background: var(--uwc-bg);\n  color: var(--uwc-ink);\n  font-size: 13px;\n  line-height: 1.4;\n}\n\n.uwc-textarea {\n  resize: vertical;\n  min-height: 70px;\n}\n\n.uwc-select {\n  width: auto;\n  padding: 3px 6px;\n  font-size: 11.5px;\n  font-weight: 600;\n}\n\n/* Pins */\n.uwc-pin {\n  position: fixed;\n  z-index: 2147483585;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border-radius: 999px;\n  border: 2px solid #ffffff;\n  background: var(--uwc-open);\n  color: #ffffff;\n  font-size: 11px;\n  font-weight: 800;\n  line-height: 1;\n  box-shadow: 0 3px 10px rgba(17, 24, 39, 0.32);\n  cursor: pointer;\n}\n\n.uwc-pin.uwc-sev-high {\n  background: var(--uwc-warn);\n}\n\n.uwc-pin.uwc-sev-critical {\n  background: var(--uwc-danger);\n}\n\n.uwc-pin.uwc-addressed {\n  background: #7c3aed;\n}\n\n.uwc-pin.uwc-resolved {\n  background: var(--uwc-resolved);\n  opacity: 0.78;\n}\n\n.uwc-pin.uwc-active {\n  background: var(--uwc-active);\n  transform: scale(1.16);\n}\n\n/* Pin creation popover */\n.uwc-popover {\n  position: fixed;\n  z-index: 2147483610;\n  display: grid;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 12px;\n  border: 1px solid var(--uwc-border-strong);\n  background: var(--uwc-bg);\n  color: var(--uwc-ink);\n  box-shadow: var(--uwc-shadow);\n}\n\n.uwc-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.uwc-row-wrap {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.uwc-target-chip {\n  max-width: 268px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  padding: 2px 7px;\n  border-radius: 5px;\n  border: 1px solid #bfdbfe;\n  background: var(--uwc-accent-soft);\n  color: var(--uwc-accent-hover);\n  font-family: var(--uwc-mono);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.uwc-meta-line {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--uwc-ink-soft);\n  font-size: 11px;\n  line-height: 1.3;\n}\n\n.uwc-meta-mono {\n  font-family: var(--uwc-mono);\n  font-size: 10.5px;\n}\n\n.uwc-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 3px 9px;\n  border-radius: 999px;\n  border: 1px solid var(--uwc-border-strong);\n  background: var(--uwc-bg);\n  color: var(--uwc-ink-soft);\n  font-size: 11px;\n  font-weight: 700;\n  line-height: 1.25;\n  cursor: pointer;\n}\n\n.uwc-chip:hover {\n  background: var(--uwc-bg-soft);\n  color: var(--uwc-ink);\n}\n\n.uwc-chip.uwc-selected {\n  background: var(--uwc-accent);\n  border-color: var(--uwc-accent);\n  color: #ffffff;\n}\n\n.uwc-error {\n  padding: 5px 8px;\n  border-radius: 6px;\n  background: var(--uwc-danger-soft);\n  color: var(--uwc-danger);\n  font-size: 11.5px;\n  font-weight: 600;\n}\n\n/* Review drawer */\n.uwc-drawer {\n  position: fixed;\n  top: 0;\n  right: 0;\n  bottom: 0;\n  z-index: 2147483590;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  width: min(392px, 100vw);\n  padding: 14px 14px 72px;\n  border-left: 1px solid var(--uwc-border-strong);\n  background: var(--uwc-bg);\n  color: var(--uwc-ink);\n  box-shadow: -8px 0 28px rgba(17, 24, 39, 0.16);\n}\n\n.uwc-drawer-kicker {\n  color: var(--uwc-accent);\n  font-size: 10.5px;\n  font-weight: 800;\n  letter-spacing: 0.05em;\n  text-transform: uppercase;\n}\n\n.uwc-drawer-title {\n  margin: 2px 0 0;\n  font-size: 16px;\n  font-weight: 700;\n  line-height: 1.25;\n  color: var(--uwc-ink);\n}\n\n.uwc-status-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 7px;\n  border-radius: 999px;\n  border: 1px solid var(--uwc-border);\n  background: var(--uwc-bg-soft);\n  color: var(--uwc-ink-soft);\n  font-size: 10.5px;\n  font-weight: 700;\n}\n\n.uwc-status-pill.uwc-synced {\n  background: #ecfdf5;\n  border-color: #a7f3d0;\n  color: #065f46;\n}\n\n.uwc-status-pill.uwc-fallback {\n  background: #fffbeb;\n  border-color: #fde68a;\n  color: #92400e;\n}\n\n.uwc-status-pill.uwc-session {\n  background: #eff6ff;\n  border-color: #bfdbfe;\n  color: #1e40af;\n}\n\n.uwc-list {\n  flex: 1;\n  overflow-y: auto;\n  display: grid;\n  align-content: start;\n  gap: 8px;\n  padding-right: 2px;\n}\n\n.uwc-empty {\n  padding: 24px 10px;\n  text-align: center;\n  color: var(--uwc-ink-soft);\n  font-size: 12.5px;\n  line-height: 1.45;\n}\n\n.uwc-item {\n  display: grid;\n  gap: 6px;\n  padding: 10px;\n  border-radius: 10px;\n  border: 1px solid var(--uwc-border);\n  background: var(--uwc-bg);\n}\n\n.uwc-item.uwc-active {\n  border-color: var(--uwc-open);\n  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.16);\n}\n\n.uwc-item.uwc-addressed {\n  border-color: #c4b5fd;\n  background: #faf5ff;\n}\n\n.uwc-item.uwc-resolved {\n  background: var(--uwc-bg-soft);\n  opacity: 0.78;\n}\n\n.uwc-num {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 20px;\n  height: 20px;\n  border-radius: 999px;\n  background: var(--uwc-ink);\n  color: #ffffff;\n  font-size: 10.5px;\n  font-weight: 800;\n}\n\n.uwc-badge {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 6px;\n  border-radius: 5px;\n  background: var(--uwc-bg-muted);\n  color: var(--uwc-ink);\n  font-size: 10px;\n  font-weight: 700;\n}\n\n.uwc-badge-addressed {\n  background: #ede9fe;\n  color: #5b21b6;\n}\n\n.uwc-badge-high {\n  background: #fef3c7;\n  color: #92400e;\n}\n\n.uwc-badge-critical {\n  background: #fee2e2;\n  color: #991b1b;\n}\n\n.uwc-note {\n  margin: 0;\n  color: var(--uwc-ink);\n  font-size: 13px;\n  line-height: 1.42;\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n.uwc-res-note {\n  padding: 5px 8px;\n  border-radius: 6px;\n  border-left: 3px solid var(--uwc-resolved);\n  background: #ecfdf5;\n  color: #065f46;\n  font-size: 11.5px;\n  line-height: 1.35;\n}\n\n@keyframes uwcFlash {\n  0%, 100% {\n    outline: 3px solid transparent;\n  }\n  25%, 75% {\n    outline: 4px solid var(--uwc-active);\n    outline-offset: 2px;\n  }\n}\n\n.uwc-flash-target {\n  animation: uwcFlash 1.8s ease;\n}\n\n@media (max-width: 720px) {\n  .uwc-dock {\n    right: 10px;\n    bottom: 10px;\n  }\n  .uwc-dock.uwc-pos-left {\n    left: 10px;\n  }\n  .uwc-banner {\n    top: 8px;\n    left: 10px;\n    right: 10px;\n    max-width: none;\n    transform: none;\n    justify-content: space-between;\n    border-radius: 10px;\n    font-size: 11px;\n    padding: 6px 10px;\n  }\n  .uwc-banner.uwc-shift-left {\n    display: none;\n  }\n}\n\n\n.uwc-item-clickable {\n  cursor: pointer;\n  transition: border-color 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;\n}\n.uwc-item-clickable:hover {\n  border-color: var(--uwc-open);\n  background: #f8fbff;\n}\n.uwc-jump-hint {\n  font-size: 10px;\n  font-weight: 700;\n  color: var(--uwc-accent);\n  white-space: nowrap;\n}\n.uwc-spotlight {\n  position: fixed;\n  z-index: 2147483596;\n  pointer-events: none;\n  border: 3px solid var(--uwc-active);\n  border-radius: 6px;\n  background: rgba(234, 88, 12, 0.12);\n  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.85), 0 0 24px rgba(234, 88, 12, 0.45);\n  transition: opacity 0.2s ease;\n}\n.uwc-spotlight-tag {\n  position: absolute;\n  top: -24px;\n  left: -2px;\n  padding: 2px 7px;\n  border-radius: 4px;\n  background: var(--uwc-active);\n  color: #ffffff;\n  font-family: var(--uwc-mono);\n  font-size: 11px;\n  font-weight: 800;\n  line-height: 1.3;\n  white-space: nowrap;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);\n}\n.uwc-spotlight-tag.uwc-inside {\n  top: 4px;\n  left: 4px;\n}\n.uwc-toast {\n  position: fixed;\n  left: 50%;\n  bottom: 20px;\n  transform: translateX(-50%);\n  z-index: 2147483620;\n  padding: 8px 14px;\n  border-radius: 8px;\n  background: var(--uwc-ink);\n  color: #ffffff;\n  font-size: 12px;\n  font-weight: 600;\n  box-shadow: var(--uwc-shadow);\n  pointer-events: none;\n}\n@keyframes uwcPulse {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.015); }\n}\n.uwc-spotlight.uwc-pulse {\n  animation: uwcPulse 0.75s ease-in-out 3;\n}\n\n.uwc-section-hdr {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 5px 8px;\n  margin-top: 4px;\n  border-radius: 6px;\n  background: var(--uwc-bg-soft);\n  border: 1px solid var(--uwc-border);\n  font-size: 11px;\n  font-weight: 800;\n  color: var(--uwc-ink);\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n}\n.uwc-section-hdr.is-open {\n  background: #eff6ff;\n  border-color: #bfdbfe;\n  color: #1e40af;\n}\n.uwc-section-hdr.is-addressed {\n  background: #f5f3ff;\n  border-color: #ddd6fe;\n  color: #5b21b6;\n}\n.uwc-section-hdr.is-resolved {\n  background: #ecfdf5;\n  border-color: #a7f3d0;\n  color: #065f46;\n}\n.uwc-section-toggle {\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font-size: 10.5px;\n  font-weight: 700;\n  cursor: pointer;\n  padding: 0 2px;\n}\n@media (prefers-reduced-motion: reduce) {\n  .uwc-flash-target {\n    animation: none;\n    outline: 3px solid var(--uwc-active);\n    outline-offset: 2px;\n  }\n  .uwc-pin.uwc-active {\n    transform: none;\n  }\n}\n";

  function safeCssEscape(value) {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
      return CSS.escape(value);
    }
    return String(value).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  function escapeAttr(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function isUniqueSelector(selector) {
    try {
      return document.querySelectorAll(selector).length === 1;
    } catch {
      return false;
    }
  }

  function buildCssSelector(el) {
    if (!(el instanceof Element)) return '';

    if (el.id) {
      const idSel = `#${safeCssEscape(el.id)}`;
      if (isUniqueSelector(idSel)) return idSel;
    }

    const testId = el.getAttribute('data-testid');
    if (testId) {
      const testSel = `[data-testid="${escapeAttr(testId)}"]`;
      if (isUniqueSelector(testSel)) return testSel;
    }

    const tag = el.tagName.toLowerCase();
    const aria = el.getAttribute('aria-label');
    if (aria && aria.length <= 64) {
      const ariaSel = `${tag}[aria-label="${escapeAttr(aria)}"]`;
      if (isUniqueSelector(ariaSel)) return ariaSel;
    }

    const nameAttr = el.getAttribute('name');
    if (nameAttr && nameAttr.length <= 64) {
      const nameSel = `${tag}[name="${escapeAttr(nameAttr)}"]`;
      if (isUniqueSelector(nameSel)) return nameSel;
    }

    const parts = [];
    let node = el;
    while (node && node !== document.body && node !== document.documentElement && parts.length < 6) {
      const nodeTag = node.tagName.toLowerCase();
      if (node.id) {
        const idSel = `#${safeCssEscape(node.id)}`;
        if (isUniqueSelector(idSel)) {
          parts.unshift(idSel);
          break;
        }
      }
      let part = nodeTag;
      const stableClasses = Array.from(node.classList)
        .filter((c) => c && !TRANSIENT_CLASS_RE.test(c))
        .slice(0, 2);
      if (stableClasses.length > 0) {
        part += stableClasses.map((c) => `.${safeCssEscape(c)}`).join('');
      }
      const parent = node.parentElement;
      if (parent) {
        const sameTag = Array.from(parent.children).filter((s) => s.tagName === node.tagName);
        if (sameTag.length > 1) {
          part += `:nth-of-type(${sameTag.indexOf(node) + 1})`;
        }
      }
      parts.unshift(part);
      const candidate = parts.join(' > ');
      if (isUniqueSelector(candidate)) return candidate;
      node = parent;
    }
    return parts.join(' > ');
  }

  function getElementText(el) {
    const raw =
      el.getAttribute('aria-label') ||
      el.getAttribute('placeholder') ||
      el.getAttribute('title') ||
      el.textContent ||
      '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, 180);
  }

  function getNearestLandmark(el) {
    const lm = el.closest('main, nav, aside, header, footer, [role="dialog"], section, article');
    if (!lm) return '';
    const heading = lm.querySelector('h1, h2, h3');
    const label = lm.getAttribute('aria-label') || (heading && heading.textContent) || lm.tagName.toLowerCase();
    return label.replace(/\s+/g, ' ').trim().slice(0, 64);
  }

  function formatDebugSource(src) {
    if (!src || !src.fileName) return '';
    const normalized = String(src.fileName).replace(/\\/g, '/');
    const segments = normalized.split('/').filter(Boolean);
    const shortPath = segments.length > 3 ? segments.slice(-3).join('/') : normalized;
    const line = Number.isFinite(Number(src.lineNumber)) ? `:${src.lineNumber}` : '';
    return `${shortPath}${line}`.slice(0, 200);
  }

  function extractReactTypeName(type) {
    if (typeof type === 'function') return type.displayName || type.name || '';
    if (typeof type === 'object' && type) {
      return (
        type.displayName ||
        (type.render && (type.render.displayName || type.render.name)) ||
        (type.type && (type.type.displayName || type.type.name)) ||
        ''
      );
    }
    return '';
  }

  function detectComponentMeta(el) {
    try {
      if (!(el instanceof Element)) return {};
      // 1. React dev fiber inspection
      const candidates = [el, el.parentElement, el.parentElement && el.parentElement.parentElement];
      for (const node of candidates) {
        if (!node) continue;
        const keys = Object.keys(node);
        const fiberKey = keys.find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
        if (!fiberKey) continue;
        let fiber = node[fiberKey];
        const chain = [];
        let source = '';
        let hops = 0;
        while (fiber && hops < 20) {
          const name = String(extractReactTypeName(fiber.type) || '').trim();
          if (name && !REACT_INTERNALS.test(name) && chain[chain.length - 1] !== name) {
            chain.push(name.slice(0, 64));
          }
          if (!source && fiber._debugSource) {
            source = formatDebugSource(fiber._debugSource);
          }
          fiber = fiber.return;
          hops += 1;
        }
        if (chain.length > 0 || source) {
          const out = {};
          if (chain.length > 0) out.componentChain = chain.slice(0, 5).reverse();
          if (source) out.source = source;
          return out;
        }
      }

      // 2. Vue 3 instance inspection
      let vue3 = el.__vueParentComponent;
      if (vue3) {
        const chain = [];
        let source = '';
        let hops = 0;
        while (vue3 && hops < 10) {
          const t = vue3.type;
          const name = String((t && (t.__name || t.name)) || '').trim();
          if (name && chain[chain.length - 1] !== name) chain.push(name.slice(0, 64));
          if (!source && t && t.__file) source = formatDebugSource({ fileName: t.__file });
          vue3 = vue3.parent;
          hops += 1;
        }
        if (chain.length > 0 || source) {
          const out = {};
          if (chain.length > 0) out.componentChain = chain.slice(0, 5).reverse();
          if (source) out.source = source;
          return out;
        }
      }

      // 3. Vue 2 instance inspection
      let vue2 = el.__vue__;
      if (vue2) {
        const chain = [];
        let source = '';
        let hops = 0;
        while (vue2 && hops < 10) {
          const opts = vue2.$options;
          const name = String((opts && (opts.name || opts._componentTag)) || '').trim();
          if (name && chain[chain.length - 1] !== name) chain.push(name.slice(0, 64));
          if (!source && opts && opts.__file) source = formatDebugSource({ fileName: opts.__file });
          vue2 = vue2.$parent;
          hops += 1;
        }
        if (chain.length > 0 || source) {
          const out = {};
          if (chain.length > 0) out.componentChain = chain.slice(0, 5).reverse();
          if (source) out.source = source;
          return out;
        }
      }
      return {};
    } catch {
      return {};
    }
  }

  function getCurrentRoute() {
    const params = new URLSearchParams(window.location.search);
    params.delete('uwc');
    params.delete('review');
    const qs = params.toString();
    return `${window.location.pathname || '/'}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
  }

  function routesMatch(storedRoute, currentRoute) {
    if (!storedRoute) return false;
    if (storedRoute === currentRoute) return true;
    // Allow bare hash routes (e.g. "#/pricing") to match "/index.html#/pricing"
    if (storedRoute.startsWith('#') && window.location.hash === storedRoute) return true;
    return false;
  }

  function isOverlayNode(target) {
    return target instanceof Element && Boolean(target.closest('[data-uwc-ui="true"]'));
  }

  function formatMarkdown(comments, title) {
    const heading = title || 'Web Critique Comments';
    const openCount = comments.filter((c) => c.status === 'open').length;
    const addressedCount = comments.filter((c) => c.status === 'addressed').length;
    const resolvedCount = comments.filter((c) => c.status === 'resolved').length;
    const lines = [
      `# ${heading}`,
      '',
      `Open: ${openCount} · Addressed: ${addressedCount} · Resolved: ${resolvedCount} · Total: ${comments.length}`,
      '',
      '> 3-state loop: `[ ]` open · `[~]` addressed (awaiting reviewer check) · `[x]` resolved.',
      ''
    ];
    if (comments.length === 0) {
      lines.push('_No review comments yet._');
      return `${lines.join('\n')}\n`;
    }
    const groups = new Map();
    comments.forEach((c, idx) => {
      const key = c.route || '/';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ c, index: idx + 1 });
    });
    for (const [route, items] of groups.entries()) {
      lines.push(`## ${route} (${items.length})`, '');
      for (const { c, index } of items) {
        const box = c.status === 'resolved' ? 'x' : c.status === 'addressed' ? '~' : ' ';
        const sev = c.severity && c.severity !== 'medium' ? ` (${c.severity})` : '';
        const preview = c.elementText ? ` — "${String(c.elementText).replace(/\s+/g, ' ').slice(0, 90)}"` : '';
        lines.push(`- [${box}] **#${index} [${c.category}]${sev}** \`<${c.tagName}>\`${preview}`);
        lines.push(`  - **Note:** ${String(c.note || '').replace(/\r?\n/g, ' ')}`);
        lines.push(`  - **Selector:** \`${c.selector || ''}\``);
        if (Array.isArray(c.componentChain) && c.componentChain.length > 0) {
          lines.push(`  - **Component:** \`${c.componentChain.join(' > ')}\``);
        }
        if (c.source) lines.push(`  - **Source:** \`${c.source}\``);
        if (c.author && c.author !== 'human') lines.push(`  - **Author:** ${c.author}`);
        if (c.screenshot) lines.push(`  - **Screenshot:** \`${c.screenshot}\``);
        if (c.resolutionNote) lines.push(`  - **Resolution:** ${String(c.resolutionNote).replace(/\r?\n/g, ' ')}`);
        if (c.viewport && c.viewport.width) {
          lines.push(`  - **Viewport:** \`${c.viewport.width}x${c.viewport.height}\` · **ID:** \`${c.id}\``);
        }
        lines.push('');
      }
    }
    return `${lines.join('\n')}\n`;
  }

  function makeEl(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'className') node.className = v;
        else if (k === 'textContent') node.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else node.setAttribute(k, v === true ? '' : String(v));
      }
    }
    if (children) {
      for (const child of children) {
        if (child === null || child === undefined || child === false) continue;
        node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
      }
    }
    return node;
  }

  function ensureStyles() {
    if (document.getElementById('uwc-styles')) return;
    const css = (typeof window.__UWC_CSS__ === 'string' && window.__UWC_CSS__.length > 0)
      ? window.__UWC_CSS__
      : DEFAULT_CSS;
    const style = document.createElement('style');
    style.id = 'uwc-styles';
    style.setAttribute('data-uwc-ui', 'true');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function readScriptConfig(scriptEl) {
    const ds = (scriptEl && scriptEl.dataset) || {};
    const cfg = {};
    if (ds.endpoint) cfg.endpoint = ds.endpoint;
    if (ds.storageKey) cfg.storageKey = ds.storageKey;
    const storageAttr = scriptEl && typeof scriptEl.getAttribute === 'function'
      ? scriptEl.getAttribute('data-storage')
      : ds.storage;
    if (storageAttr) cfg.storage = storageAttr;
    if (ds.position) cfg.position = ds.position;
    if (ds.author) cfg.author = ds.author;
    if (ds.title) cfg.title = ds.title;
    if (ds.autoMount === 'false') cfg.autoMount = false;
    if (ds.defaultOpen === 'true') cfg.defaultOpen = true;
    if (ds.visibleByDefault === 'true') cfg.visibleByDefault = true;
    return cfg;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  let activeInstance = null;

  function createInstance(userOptions) {
    const options = Object.assign(
      {
        endpoint: '',
        storage: 'local',
        storageKey: `uwc-comments:${window.location.origin}`,
        position: 'bottom-right',
        author: 'human',
        title: 'Web Critique',
        defaultOpen: false,
        visibleByDefault: false
      },
      userOptions || {}
    );
    const endpoint = String(options.endpoint || '').replace(/\/+$/, '');
    const storageKind = options.storage === 'session' ? 'session' : 'local';
    const webStorage = storageKind === 'session' ? window.sessionStorage : window.localStorage;
    const storageLabel = storageKind === 'session' ? 'sessionStorage' : 'localStorage';

    let hasReviewQueryParam = false;
    try {
      const params = new URLSearchParams(window.location.search);
      hasReviewQueryParam = params.get('uwc') === '1' || params.get('review') === '1';
    } catch {
      // Ignore malformed URLs
    }

    const state = {
      comments: [],
      activated: Boolean(options.visibleByDefault || options.defaultOpen || hasReviewQueryParam),
      commentMode: hasReviewQueryParam,
      drawerOpen: Boolean(options.defaultOpen),
      showPins: true,
      filter: 'all',
      hover: null,
      pending: null,
      draftNote: '',
      draftCategory: CATEGORIES[0],
      draftSeverity: 'medium',
      saving: false,
      errorMsg: '',
      activeId: null,
      editingId: null,
      editNote: '',
      editCategory: CATEGORIES[0],
      editSeverity: 'medium',
      storageMode: endpoint ? 'api' : storageKind,
      copied: false,
      addressedCollapsed: false,
      resolvedCollapsed: false
    };

    const root = makeEl('div', { className: 'uwc-ui', 'data-uwc-ui': 'true' });
    const pinsLayer = makeEl('div', { 'data-uwc-ui': 'true' });
    const hoverLayer = makeEl('div', { 'data-uwc-ui': 'true' });
    const spotlightLayer = makeEl('div', { 'data-uwc-ui': 'true' });
    const chromeLayer = makeEl('div', { 'data-uwc-ui': 'true' });
    const toastLayer = makeEl('div', { 'data-uwc-ui': 'true' });
    root.appendChild(pinsLayer);
    root.appendChild(spotlightLayer);
    root.appendChild(hoverLayer);
    root.appendChild(chromeLayer);
    root.appendChild(toastLayer);
    document.body.appendChild(root);

    const inertGuard = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          if (root.inert) root.inert = false;
        })
      : null;
    inertGuard?.observe(root, { attributes: true, attributeFilter: ['inert'] });

    let rafId = null;
    let flashTimer = null;
    let spotlightRaf = null;
    let spotlightTimer = null;
    let toastTimer = null;
    let resetDrawerScroll = false;
    let loadPromise = null;
    const origPushState = window.history.pushState;
    const origReplaceState = window.history.replaceState;

    function readLocal() {
      try {
        const raw = webStorage.getItem(options.storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function writeLocal(list) {
      try {
        webStorage.setItem(options.storageKey, JSON.stringify(list));
      } catch {
        state.errorMsg = `${storageLabel} quota exceeded or blocked.`;
      }
    }

    async function apiRequest(pathSuffix, init) {
      const res = await fetch(`${endpoint}${pathSuffix}`, Object.assign({
        headers: { 'Content-Type': 'application/json' }
      }, init));
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) {
        throw new Error((data && data.error) || `Request failed (${res.status})`);
      }
      return data;
    }

    async function loadComments() {
      if (!endpoint) {
        state.storageMode = storageKind;
        state.comments = readLocal();
        render();
        return state.comments;
      }
      try {
        const data = await apiRequest('', { method: 'GET' });
        state.storageMode = 'api';
        state.comments = Array.isArray(data && data.comments) ? data.comments : [];
        state.errorMsg = '';
      } catch {
        state.storageMode = 'fallback';
        state.comments = readLocal();
      }
      render();
      return state.comments;
    }

    function ensureLoaded() {
      if (!loadPromise) {
        loadPromise = loadComments();
      }
      return loadPromise;
    }

    function activate(opts) {
      if (!state.activated) {
        state.activated = true;
      }
      if (opts && typeof opts === 'object') {
        if (typeof opts.commentMode === 'boolean') {
          state.commentMode = opts.commentMode;
          if (!state.commentMode) {
            state.hover = null;
            state.pending = null;
          }
        }
        if (typeof opts.drawerOpen === 'boolean') {
          state.drawerOpen = opts.drawerOpen;
        }
      }
      ensureLoaded();
      render();
    }

    function deactivate() {
      state.activated = false;
      state.commentMode = false;
      state.drawerOpen = false;
      state.hover = null;
      state.pending = null;
      state.editingId = null;
      render();
    }

    function buildCommentPayload(input) {
      const el = input.element instanceof Element ? input.element : null;
      const r = el ? el.getBoundingClientRect() : (input.rect || { left: 0, top: 0, x: 0, y: 0, width: 0, height: 0 });
      const rect = {
        x: Math.round(Number(r.left !== undefined ? r.left : r.x) || 0),
        y: Math.round(Number(r.top !== undefined ? r.top : r.y) || 0),
        width: Math.max(0, Math.round(Number(r.width) || 0)),
        height: Math.max(0, Math.round(Number(r.height) || 0))
      };
      const tagName = (el ? el.tagName : String(input.tagName || 'div')).toLowerCase().slice(0, 40);
      const elementText = input.elementText !== undefined ? String(input.elementText) : (el ? getElementText(el) : '');
      const detected = el ? detectComponentMeta(el) : {};
      const componentChain = Array.isArray(input.componentChain) ? input.componentChain : detected.componentChain;
      const source = input.source !== undefined ? String(input.source) : detected.source;
      const payload = {
        route: input.route || getCurrentRoute(),
        pageUrl: input.pageUrl || window.location.href,
        selector: input.selector !== undefined ? String(input.selector) : (el ? buildCssSelector(el) : ''),
        tagName,
        elementText: elementText.replace(/\s+/g, ' ').trim().slice(0, 240),
        ariaLabel: input.ariaLabel !== undefined ? input.ariaLabel : (el ? (el.getAttribute('aria-label') || '') : ''),
        placeholder: input.placeholder !== undefined ? input.placeholder : (el ? (el.getAttribute('placeholder') || '') : ''),
        className: input.className !== undefined ? input.className : (el && typeof el.className === 'string' ? el.className.slice(0, 240) : ''),
        landmark: input.landmark !== undefined ? input.landmark : (el ? getNearestLandmark(el) : ''),
        rect,
        viewport: input.viewport || { width: window.innerWidth, height: window.innerHeight },
        category: CATEGORIES.includes(input.category) ? input.category : CATEGORIES[0],
        severity: SEVERITIES.includes(input.severity) ? input.severity : 'medium',
        author: String(input.author || options.author || 'human').slice(0, 64),
        note: String(input.note || '').trim().slice(0, 4000)
      };
      if (Array.isArray(componentChain) && componentChain.length > 0) {
        payload.componentChain = componentChain.map((s) => String(s).trim().slice(0, 64)).filter(Boolean).slice(0, 8);
      }
      if (source) payload.source = String(source).slice(0, 300);
      if (input.screenshot) payload.screenshot = String(input.screenshot).slice(0, 500);
      return payload;
    }

    async function addComment(input) {
      if (!state.activated) {
        state.activated = true;
      }
      await ensureLoaded();
      const payload = buildCommentPayload(input);
      if (!payload.note) throw new Error('Comment note cannot be empty.');
      if (state.storageMode === 'api') {
        const data = await apiRequest('', { method: 'POST', body: JSON.stringify(payload) });
        state.comments = Array.isArray(data.comments) ? data.comments : [...state.comments, data.comment];
        state.activeId = data.comment.id;
        render();
        return data.comment;
      }
      const comment = Object.assign({}, payload, {
        id: `wc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        status: 'open',
        createdAt: new Date().toISOString()
      });
      // Omit empty optional strings to keep JSON tidy
      for (const k of ['ariaLabel', 'placeholder', 'className', 'landmark', 'elementText']) {
        if (!comment[k]) delete comment[k];
      }
      state.comments = [...state.comments, comment];
      writeLocal(state.comments);
      state.activeId = comment.id;
      render();
      return comment;
    }

    async function updateComment(id, patch) {
      if (state.storageMode === 'api') {
        const data = await apiRequest(`/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch)
        });
        state.comments = Array.isArray(data.comments) ? data.comments : state.comments;
        render();
        return data.comment;
      }
      let updated = null;
      state.comments = state.comments.map((c) => {
        if (c.id !== id) return c;
        const next = Object.assign({}, c);
        if (typeof patch.note === 'string' && patch.note.trim()) next.note = patch.note.trim().slice(0, 4000);
        if (CATEGORIES.includes(patch.category)) next.category = patch.category;
        if (SEVERITIES.includes(patch.severity)) next.severity = patch.severity;
        if (STATUSES.includes(patch.status)) next.status = patch.status;
        if (typeof patch.resolutionNote === 'string') {
          if (patch.resolutionNote.trim()) next.resolutionNote = patch.resolutionNote.trim().slice(0, 1000);
          else delete next.resolutionNote;
        }
        next.updatedAt = new Date().toISOString();
        updated = next;
        return next;
      });
      if (!updated) throw new Error('Comment not found.');
      writeLocal(state.comments);
      render();
      return updated;
    }

    async function deleteComment(id) {
      if (state.storageMode === 'api') {
        const data = await apiRequest(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
        state.comments = Array.isArray(data.comments) ? data.comments : state.comments.filter((c) => c.id !== id);
      } else {
        state.comments = state.comments.filter((c) => c.id !== id);
        writeLocal(state.comments);
      }
      if (state.activeId === id) state.activeId = null;
      render();
    }

    async function clearAddressedComments() {
      const count = state.comments.filter((c) => c.status === 'addressed').length;
      if (count === 0) return;
      if (!window.confirm(`Remove ${count} addressed review comment${count === 1 ? '' : 's'}?`)) return;
      if (state.storageMode === 'api') {
        const data = await apiRequest('?addressedOnly=1', { method: 'DELETE' });
        state.comments = Array.isArray(data.comments) ? data.comments : state.comments.filter((c) => c.status !== 'addressed');
      } else {
        state.comments = state.comments.filter((c) => c.status !== 'addressed');
        writeLocal(state.comments);
      }
      if (!state.comments.some((c) => c.id === state.activeId)) state.activeId = null;
      render();
    }

    async function clearAllComments() {
      if (state.comments.length === 0) return;
      if (!window.confirm(`Delete all ${state.comments.length} review comments?`)) return;
      if (state.storageMode === 'api') {
        const data = await apiRequest('', { method: 'DELETE' });
        state.comments = Array.isArray(data.comments) ? data.comments : [];
      } else {
        state.comments = [];
        writeLocal([]);
      }
      state.activeId = null;
      render();
    }

    function flashElement(el) {
      if (!(el instanceof HTMLElement)) return;
      el.classList.remove('uwc-flash-target');
      // Force reflow so re-clicking Locate replays the flash
      void el.offsetWidth;
      el.classList.add('uwc-flash-target');
      if (flashTimer) window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => {
        el.classList.remove('uwc-flash-target');
      }, 1850);
    }

    function findTargetElement(comment) {
      if (!comment || !comment.selector) return null;
      try {
        return document.querySelector(comment.selector);
      } catch {
        return null;
      }
    }

    function showToast(msg) {
      toastLayer.textContent = '';
      const t = makeEl('div', { className: 'uwc-toast', role: 'status', 'data-uwc-ui': 'true', textContent: msg });
      toastLayer.appendChild(t);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { toastLayer.textContent = ''; }, 2600);
    }

    function showSpotlight(el, indexLabel) {
      if (spotlightRaf) window.cancelAnimationFrame(spotlightRaf);
      if (spotlightTimer) window.clearTimeout(spotlightTimer);
      spotlightLayer.textContent = '';
      if (!(el instanceof Element)) return;

      const box = makeEl('div', { className: 'uwc-spotlight uwc-pulse', 'data-uwc-ui': 'true' });
      const tag = makeEl('span', { className: 'uwc-spotlight-tag', textContent: indexLabel });
      box.appendChild(tag);
      spotlightLayer.appendChild(box);

      const started = performance.now();
      const sync = () => {
        if (!document.body.contains(el)) {
          spotlightLayer.textContent = '';
          return;
        }
        const r = el.getBoundingClientRect();
        const pad = 4;
        const left = Math.max(2, r.left - pad);
        const top = Math.max(2, r.top - pad);
        const w = Math.max(24, Math.min(window.innerWidth - left - 2, r.width + pad * 2));
        const h = Math.max(24, Math.min(window.innerHeight - top - 2, r.height + pad * 2));
        box.style.left = left + 'px';
        box.style.top = top + 'px';
        box.style.width = w + 'px';
        box.style.height = h + 'px';
        tag.classList.toggle('uwc-inside', top < 28);
        if (performance.now() - started < 2400) {
          spotlightRaf = window.requestAnimationFrame(sync);
        }
      };
      sync();
      spotlightTimer = window.setTimeout(() => {
        if (spotlightRaf) window.cancelAnimationFrame(spotlightRaf);
        spotlightLayer.textContent = '';
      }, 2400);
    }

    function performLocate(comment, indexNum) {
      const el = findTargetElement(comment);
      if (el) {
        const r = el.getBoundingClientRect();
        const targetY = Math.max(0, r.top + window.scrollY - Math.round(window.innerHeight * 0.34));
        window.scrollTo({ top: targetY, behavior: 'smooth' });
        flashElement(el);
        showSpotlight(el, '#' + indexNum + ' · ' + (comment.category || 'Pin'));
        [150, 450, 800].forEach((ms) => window.setTimeout(renderPins, ms));
      } else {
        const fallbackY = Math.max(0, (comment.rect?.y || 0) - Math.round(window.innerHeight * 0.3));
        window.scrollTo({ top: fallbackY, behavior: 'smooth' });
        showToast('Element moved or removed — scrolled to saved spot');
      }
    }

    function locateComment(comment) {
      state.activeId = comment.id;
      const idx = state.comments.findIndex((x) => x.id === comment.id);
      const indexNum = idx >= 0 ? idx + 1 : '?';
      const hashIdx = comment.route ? comment.route.indexOf('#') : -1;
      const targetHash = hashIdx >= 0 ? comment.route.slice(hashIdx) : '';
      if (targetHash && window.location.hash !== targetHash) {
        window.location.hash = targetHash;
        window.setTimeout(() => {
          performLocate(comment, indexNum);
          renderPins();
        }, 160);
      } else {
        performLocate(comment, indexNum);
      }
      render();
    }

    function renderPins() {
      pinsLayer.textContent = '';
      if (!state.activated) return;
      if (!state.showPins && !state.commentMode) return;
      const route = getCurrentRoute();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      state.comments.forEach((c, idx) => {
        if (c.status === 'resolved' && !state.commentMode && state.filter !== 'all' && state.filter !== 'resolved') return;
        if (!routesMatch(c.route, route)) return;
        const el = findTargetElement(c);
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.bottom < -16 || r.top > vh + 16 || r.right < -16 || r.left > vw + 16) return;
        const left = Math.max(4, Math.min(vw - 28, r.right - 10));
        const top = Math.max(4, Math.min(vh - 28, r.top - 10));
        const classes = ['uwc-pin'];
        if (c.status === 'resolved') classes.push('uwc-resolved');
        else if (c.status === 'addressed') classes.push('uwc-addressed');
        else if (c.severity === 'high') classes.push('uwc-sev-high');
        else if (c.severity === 'critical') classes.push('uwc-sev-critical');
        if (state.activeId === c.id) classes.push('uwc-active');
        const pin = makeEl('button', {
          type: 'button',
          className: classes.join(' '),
          'data-uwc-ui': 'true',
          'aria-label': `Comment ${idx + 1}: ${c.category} — ${c.note}`,
          title: `#${idx + 1} [${c.category}/${c.severity}]: ${c.note}`,
          style: { left: `${left}px`, top: `${top}px` },
          textContent: String(idx + 1),
          onClick: () => {
            state.drawerOpen = true;
            locateComment(c);
          }
        });
        pinsLayer.appendChild(pin);
      });
    }

    function renderPopover() {
      if (!state.pending) return null;
      const p = state.pending;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(350, vw - 24);
      const estHeight = 278;
      const left = Math.max(12, Math.min(vw - width - 12, p.rect.x));
      const below = p.rect.y + p.rect.height + estHeight + 12 < vh;
      const top = below
        ? Math.max(12, p.rect.y + p.rect.height + 10)
        : Math.max(12, Math.min(vh - estHeight - 12, p.rect.y - estHeight - 8));

      const textarea = makeEl('textarea', {
        className: 'uwc-textarea',
        rows: 3,
        placeholder: 'What should change here? (Enter to save, Shift+Enter for newline)',
        'aria-label': 'Review comment note',
        onInput: (e) => {
          state.draftNote = e.target.value;
          saveBtn.disabled = !state.draftNote.trim() || state.saving;
        },
        onKeyDown: (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submitPending();
          }
        }
      });
      textarea.value = state.draftNote;

      const saveBtn = makeEl('button', {
        type: 'button',
        className: 'uwc-btn uwc-btn-primary uwc-btn-sm',
        disabled: !state.draftNote.trim() || state.saving,
        textContent: state.saving ? 'Saving…' : 'Save Pin',
        onClick: submitPending
      });

      const sevSelect = makeEl('select', {
        className: 'uwc-select',
        'aria-label': 'Severity',
        onChange: (e) => {
          state.draftSeverity = e.target.value;
        }
      }, SEVERITIES.map((s) => {
        const opt = makeEl('option', { value: s, textContent: s });
        if (s === state.draftSeverity) opt.selected = true;
        return opt;
      }));

      const chipText = p.elementText
        ? `<${p.tagName}> "${p.elementText.slice(0, 26)}${p.elementText.length > 26 ? '…' : ''}"`
        : `<${p.tagName}>`;

      const pop = makeEl('div', {
        className: 'uwc-popover',
        role: 'dialog',
        'aria-label': 'Add review comment',
        'data-uwc-ui': 'true',
        style: { left: `${left}px`, top: `${top}px`, width: `${width}px` }
      }, [
        makeEl('div', { className: 'uwc-row' }, [
          makeEl('span', { className: 'uwc-target-chip', title: p.selector, textContent: chipText }),
          makeEl('button', {
            type: 'button',
            className: 'uwc-icon-btn',
            'aria-label': 'Cancel comment',
            textContent: '×',
            onClick: closePending
          })
        ]),
        makeEl('div', {
          className: 'uwc-meta-line uwc-meta-mono',
          textContent: `${getCurrentRoute()}${p.landmark ? ` · ${p.landmark}` : ''}`
        }),
        Array.isArray(p.componentChain) && p.componentChain.length > 0
          ? makeEl('div', {
              className: 'uwc-meta-line uwc-meta-mono',
              title: p.source || p.componentChain.join(' > '),
              textContent: `${p.componentChain.join(' > ')}${p.source ? ` (${p.source})` : ''}`
            })
          : null,
        makeEl('div', { className: 'uwc-row-wrap' }, CATEGORIES.map((cat) => makeEl('button', {
          type: 'button',
          className: `uwc-chip${state.draftCategory === cat ? ' uwc-selected' : ''}`,
          'aria-pressed': String(state.draftCategory === cat),
          textContent: cat,
          onClick: () => {
            state.draftCategory = cat;
            render();
          }
        }))),
        textarea,
        state.errorMsg ? makeEl('div', { className: 'uwc-error', textContent: state.errorMsg }) : null,
        makeEl('div', { className: 'uwc-row' }, [
          makeEl('label', { className: 'uwc-row-wrap', style: { fontSize: '11.5px', color: 'var(--uwc-ink-soft)' } }, [
            'Severity ',
            sevSelect
          ]),
          makeEl('div', { className: 'uwc-row-wrap' }, [
            makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Cancel', onClick: closePending }),
            saveBtn
          ])
        ])
      ]);

      window.setTimeout(() => {
        if (document.body.contains(textarea)) textarea.focus({ preventScroll: true });
      }, 20);
      return pop;
    }

    function closePending() {
      state.pending = null;
      state.draftNote = '';
      state.errorMsg = '';
      render();
    }

    async function submitPending() {
      if (!state.pending || !state.draftNote.trim() || state.saving) return;
      state.saving = true;
      state.errorMsg = '';
      try {
        await addComment(Object.assign({}, state.pending, {
          category: state.draftCategory,
          severity: state.draftSeverity,
          note: state.draftNote.trim()
        }));
        state.pending = null;
        state.draftNote = '';
        state.draftSeverity = 'medium';
        state.showPins = true;
      } catch (err) {
        state.errorMsg = err instanceof Error ? err.message : 'Could not save comment.';
      } finally {
        state.saving = false;
        render();
      }
    }

    function renderDrawer() {
      const openCount = state.comments.filter((c) => c.status === 'open').length;
      const addressedCount = state.comments.filter((c) => c.status === 'addressed').length;
      const route = getCurrentRoute();
      const filtered = state.comments
        .map((c, idx) => ({ c, index: idx + 1 }))
        .filter(({ c }) => (state.filter === 'all' ? true : c.status === state.filter));

      const modeLabel = state.storageMode === 'api'
        ? { text: 'Repo synced', cls: 'uwc-status-pill uwc-synced' }
        : state.storageMode === 'session'
          ? { text: 'Session Demo · Private to your tab', cls: 'uwc-status-pill uwc-session' }
          : state.storageMode === 'fallback'
            ? { text: 'Local fallback', cls: 'uwc-status-pill uwc-fallback' }
            : { text: 'LocalStorage', cls: 'uwc-status-pill' };

      const listEl = makeEl('div', { className: 'uwc-list' });
      function buildCard({ c, index }) {
          const isEditing = state.editingId === c.id;
          const onThisRoute = routesMatch(c.route, route);
          const elExists = onThisRoute && Boolean(findTargetElement(c));
          const cardClasses = ['uwc-item'];
          if (c.status === 'resolved') cardClasses.push('uwc-resolved');
          else if (c.status === 'addressed') cardClasses.push('uwc-addressed');
          if (state.activeId === c.id) cardClasses.push('uwc-active');

          const badges = [
            makeEl('span', { className: 'uwc-num', textContent: String(index) }),
            makeEl('span', { className: 'uwc-badge', textContent: c.category })
          ];
          if (c.status === 'addressed') {
            badges.push(makeEl('span', { className: 'uwc-badge uwc-badge-addressed', textContent: 'addressed' }));
          }
          if (c.severity && c.severity !== 'medium') {
            badges.push(makeEl('span', {
              className: `uwc-badge${c.severity === 'high' ? ' uwc-badge-high' : c.severity === 'critical' ? ' uwc-badge-critical' : ''}`,
              textContent: c.severity
            }));
          }
          if (c.author && c.author !== 'human') {
            badges.push(makeEl('span', { className: 'uwc-badge', textContent: c.author }));
          }

          const cardChildren = [
            makeEl('div', { className: 'uwc-row' }, [
              makeEl('div', { className: 'uwc-row-wrap' }, badges),
              makeEl('span', {
                className: 'uwc-row-wrap',
                style: { gap: '6px' }
              }, [
                makeEl('span', { className: 'uwc-jump-hint', textContent: 'Jump ↗' }),
                makeEl('span', { className: 'uwc-meta-line', textContent: `${c.viewport ? `${c.viewport.width}px` : ''}` })
              ])
            ]),
            makeEl('div', {
              className: 'uwc-meta-line uwc-meta-mono',
              title: `${c.route} | ${c.selector}`,
              textContent: `${c.route} · <${c.tagName}>${!onThisRoute ? ' (other route)' : !elExists ? ' (not found)' : ''}`
            }),
            Array.isArray(c.componentChain) && c.componentChain.length > 0
              ? makeEl('div', {
                  className: 'uwc-meta-line uwc-meta-mono',
                  title: c.source || c.componentChain.join(' > '),
                  textContent: `${c.componentChain.join(' > ')}${c.source ? ` (${c.source})` : ''}`
                })
              : null
          ];

          if (isEditing) {
            const editArea = makeEl('textarea', {
              className: 'uwc-textarea',
              rows: 3,
              'aria-label': 'Edit comment note',
              onInput: (e) => { state.editNote = e.target.value; }
            });
            editArea.value = state.editNote;
            const editCat = makeEl('select', {
              className: 'uwc-select',
              'aria-label': 'Edit category',
              onChange: (e) => { state.editCategory = e.target.value; }
            }, CATEGORIES.map((cat) => {
              const o = makeEl('option', { value: cat, textContent: cat });
              if (cat === state.editCategory) o.selected = true;
              return o;
            }));
            const editSev = makeEl('select', {
              className: 'uwc-select',
              'aria-label': 'Edit severity',
              onChange: (e) => { state.editSeverity = e.target.value; }
            }, SEVERITIES.map((sev) => {
              const o = makeEl('option', { value: sev, textContent: sev });
              if (sev === state.editSeverity) o.selected = true;
              return o;
            }));
            cardChildren.push(editArea);
            cardChildren.push(makeEl('div', { className: 'uwc-row' }, [
              makeEl('div', { className: 'uwc-row-wrap' }, [editCat, editSev]),
              makeEl('div', { className: 'uwc-row-wrap' }, [
                makeEl('button', {
                  type: 'button',
                  className: 'uwc-btn uwc-btn-sm',
                  textContent: 'Cancel',
                  onClick: () => { state.editingId = null; render(); }
                }),
                makeEl('button', {
                  type: 'button',
                  className: 'uwc-btn uwc-btn-primary uwc-btn-sm',
                  textContent: 'Save',
                  onClick: async () => {
                    if (!state.editNote.trim()) return;
                    try {
                      await updateComment(c.id, {
                        note: state.editNote.trim(),
                        category: state.editCategory,
                        severity: state.editSeverity
                      });
                      state.editingId = null;
                    } catch (err) {
                      state.errorMsg = err instanceof Error ? err.message : 'Update failed.';
                      render();
                    }
                  }
                })
              ])
            ]));
          } else {
            cardChildren.push(makeEl('p', { className: 'uwc-note', textContent: c.note }));
            if (c.elementText) {
              cardChildren.push(makeEl('div', {
                className: 'uwc-meta-line',
                textContent: `Target: "${c.elementText.slice(0, 72)}${c.elementText.length > 72 ? '…' : ''}"`
              }));
            }
            if (c.screenshot) {
              cardChildren.push(makeEl('div', { className: 'uwc-meta-line uwc-meta-mono', textContent: `Shot: ${c.screenshot}` }));
            }
            if (c.resolutionNote) {
              cardChildren.push(makeEl('div', { className: 'uwc-res-note', textContent: `Resolved: ${c.resolutionNote}` }));
            }
          }

          const statusBtns = [];
          const handleStatus = (nextStatus) => updateComment(c.id, { status: nextStatus }).catch((err) => {
            state.errorMsg = err instanceof Error ? err.message : 'Update failed.';
            render();
          });
          if (c.status === 'open') {
            statusBtns.push(makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Mark Addressed', onClick: () => handleStatus('addressed') }));
            statusBtns.push(makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Resolve', onClick: () => handleStatus('resolved') }));
          } else if (c.status === 'addressed') {
            statusBtns.push(makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Verify & Resolve', onClick: () => handleStatus('resolved') }));
            statusBtns.push(makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Reopen', onClick: () => handleStatus('open') }));
          } else {
            statusBtns.push(makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Reopen', onClick: () => handleStatus('open') }));
          }

          cardChildren.push(makeEl('div', { className: 'uwc-row-wrap' }, [
            makeEl('button', { type: 'button', className: 'uwc-btn uwc-btn-sm', textContent: 'Locate', onClick: () => locateComment(c) }),
            makeEl('button', {
              type: 'button',
              className: 'uwc-btn uwc-btn-sm',
              textContent: 'Edit',
              onClick: () => {
                state.editingId = c.id;
                state.editNote = c.note;
                state.editCategory = c.category;
                state.editSeverity = c.severity || 'medium';
                render();
              }
            }),
            ...statusBtns,
            makeEl('button', {
              type: 'button',
              className: 'uwc-btn uwc-btn-sm uwc-btn-danger',
              textContent: 'Delete',
              onClick: () => deleteComment(c.id).catch((err) => {
                state.errorMsg = err instanceof Error ? err.message : 'Delete failed.';
                render();
              })
            })
          ]));

          if (!isEditing) cardClasses.push('uwc-item-clickable');
          return makeEl('article', {
            className: cardClasses.join(' '),
            title: isEditing ? '' : 'Click to jump to this exact spot on the page',
            onClick: isEditing ? undefined : (e) => {
              if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select, label')) return;
              locateComment(c);
            }
          }, cardChildren);
      }

      if (filtered.length === 0) {
        listEl.appendChild(makeEl('div', {
          className: 'uwc-empty',
          textContent: `No ${state.filter === 'all' ? '' : `${state.filter} `}comments yet. Toggle Comment Mode (or press Alt+C) and click any element.`
        }));
      } else if (state.filter === 'all') {
        const groups = [
          { key: 'open', label: 'New / Open', cls: 'is-open', items: filtered.filter((x) => x.c.status === 'open'), collapsed: false },
          { key: 'addressed', label: 'Addressed', cls: 'is-addressed', items: filtered.filter((x) => x.c.status === 'addressed'), collapsed: state.addressedCollapsed, toggle: () => { state.addressedCollapsed = !state.addressedCollapsed; render(); } },
          { key: 'resolved', label: 'Resolved', cls: 'is-resolved', items: filtered.filter((x) => x.c.status === 'resolved'), collapsed: state.resolvedCollapsed, toggle: () => { state.resolvedCollapsed = !state.resolvedCollapsed; render(); } }
        ];
        for (const g of groups) {
          if (g.items.length === 0) continue;
          const hdrChildren = [makeEl('span', { textContent: `${g.label} (${g.items.length})` })];
          if (g.toggle) {
            hdrChildren.push(makeEl('button', {
              type: 'button',
              className: 'uwc-section-toggle',
              textContent: g.collapsed ? 'Show' : 'Hide',
              onClick: g.toggle
            }));
          }
          listEl.appendChild(makeEl('div', { className: `uwc-section-hdr ${g.cls}` }, hdrChildren));
          if (!g.collapsed) {
            for (const entry of g.items) listEl.appendChild(buildCard(entry));
          }
        }
      } else {
        for (const entry of filtered) listEl.appendChild(buildCard(entry));
      }

      return makeEl('aside', {
        className: 'uwc-drawer',
        role: 'complementary',
        'aria-label': 'Review comments drawer',
        'data-uwc-ui': 'true'
      }, [
        makeEl('div', { className: 'uwc-row' }, [
          makeEl('div', null, [
            makeEl('div', { className: 'uwc-drawer-kicker', textContent: options.title }),
            makeEl('h2', { className: 'uwc-drawer-title', textContent: `${openCount} open · ${addressedCount} addressed · ${state.comments.length} total` })
          ]),
          makeEl('div', { className: 'uwc-row-wrap' }, [
            makeEl('span', { className: modeLabel.cls, textContent: modeLabel.text }),
            makeEl('button', {
              type: 'button',
              className: 'uwc-icon-btn',
              'aria-label': 'Close review drawer',
              textContent: '×',
              onClick: () => { state.drawerOpen = false; render(); }
            })
          ])
        ]),
        state.errorMsg ? makeEl('div', { className: 'uwc-error', textContent: state.errorMsg }) : null,
        makeEl('div', { className: 'uwc-row' }, [
          makeEl('div', { className: 'uwc-row-wrap' }, ['all', 'open', 'addressed', 'resolved'].map((f) => {
            const count = f === 'all' ? state.comments.length : state.comments.filter((x) => x.status === f).length;
            return makeEl('button', {
              type: 'button',
              className: `uwc-chip${state.filter === f ? ' uwc-selected' : ''}`,
              'aria-pressed': String(state.filter === f),
              textContent: `${f[0].toUpperCase() + f.slice(1)} (${count})`,
              onClick: () => { state.filter = f; resetDrawerScroll = true; render({ resetScroll: true }); }
            });
          })),
          makeEl('button', {
            type: 'button',
            className: 'uwc-chip',
            'aria-pressed': String(state.showPins),
            textContent: state.showPins ? 'Pins On' : 'Pins Off',
            onClick: () => { state.showPins = !state.showPins; renderPins(); render(); }
          })
        ]),
        makeEl('div', { className: 'uwc-row-wrap' }, [
          makeEl('button', {
            type: 'button',
            className: 'uwc-btn uwc-btn-sm',
            textContent: state.copied ? 'Copied!' : 'Copy MD',
            onClick: async () => {
              const md = formatMarkdown(state.comments, options.title);
              try {
                await navigator.clipboard.writeText(md);
                state.copied = true;
                render();
                window.setTimeout(() => { state.copied = false; render(); }, 1600);
              } catch {
                downloadFile('review-comments.md', md, 'text/markdown;charset=utf-8');
              }
            }
          }),
          makeEl('button', {
            type: 'button',
            className: 'uwc-btn uwc-btn-sm',
            textContent: 'Export MD',
            onClick: () => downloadFile('review-comments.md', formatMarkdown(state.comments, options.title), 'text/markdown;charset=utf-8')
          }),
          makeEl('button', {
            type: 'button',
            className: 'uwc-btn uwc-btn-sm',
            textContent: 'Export JSON',
            onClick: () => downloadFile('review-comments.json', `${JSON.stringify(state.comments, null, 2)}\n`, 'application/json;charset=utf-8')
          }),
          makeEl('button', {
            type: 'button',
            className: 'uwc-btn uwc-btn-sm',
            disabled: addressedCount === 0,
            textContent: 'Clear Addressed',
            onClick: clearAddressedComments
          }),
          makeEl('button', {
            type: 'button',
            className: 'uwc-btn uwc-btn-sm uwc-btn-danger',
            disabled: state.comments.length === 0,
            textContent: 'Clear All',
            onClick: clearAllComments
          })
        ]),
        listEl
      ]);
    }

    function renderHover() {
      hoverLayer.textContent = '';
      if (!state.commentMode || state.pending || !state.hover) return;
      const h = state.hover;
      const labelInside = h.y < 28;
      hoverLayer.appendChild(makeEl('div', {
        className: 'uwc-hover-box',
        'data-uwc-ui': 'true',
        style: { left: `${h.x}px`, top: `${h.y}px`, width: `${h.width}px`, height: `${h.height}px` }
      }, [
        makeEl('span', {
          className: `uwc-hover-label${labelInside ? ' uwc-label-inside' : ''}`,
          textContent: h.label
        })
      ]));
    }

    function render(opts) {
      const resetScroll = Boolean((opts && opts.resetScroll) || resetDrawerScroll);
      if (!state.activated) {
        document.body.classList.remove('uwc-comment-mode');
        pinsLayer.textContent = '';
        spotlightLayer.textContent = '';
        hoverLayer.textContent = '';
        chromeLayer.textContent = '';
        toastLayer.textContent = '';
        resetDrawerScroll = false;
        return;
      }
      const prevList = chromeLayer.querySelector('.uwc-list');
      const prevScroll = prevList ? prevList.scrollTop : 0;
      document.body.classList.toggle('uwc-comment-mode', state.commentMode);
      chromeLayer.textContent = '';

      if (state.commentMode) {
        chromeLayer.appendChild(makeEl('div', {
          className: `uwc-banner${state.drawerOpen ? ' uwc-shift-left' : ''}`,
          'data-uwc-ui': 'true'
        }, [
          'Click to pin · Shift+Click interacts · Alt+C / Esc exits',
          makeEl('button', {
            type: 'button',
            className: 'uwc-banner-btn',
            textContent: 'Done',
            onClick: () => { state.commentMode = false; state.hover = null; state.pending = null; render(); }
          })
        ]));
      }

      renderHover();

      const pop = renderPopover();
      if (pop) chromeLayer.appendChild(pop);

      if (state.drawerOpen) {
        const drawerEl = renderDrawer();
        chromeLayer.appendChild(drawerEl);
        const listEl = drawerEl.querySelector('.uwc-list');
        if (listEl) {
          const restoreScroll = () => {
            const nextScroll = resetScroll
              ? 0
              : Math.min(prevScroll, Math.max(0, listEl.scrollHeight - listEl.clientHeight));
            listEl.scrollTop = nextScroll;
          };
          restoreScroll();
          requestAnimationFrame(() => {
            if (!resetScroll && document.body.contains(listEl)) {
              listEl.scrollTop = Math.min(prevScroll, Math.max(0, listEl.scrollHeight - listEl.clientHeight));
            }
          });
        }
        resetDrawerScroll = false;
      }

      const unresolvedCount = state.comments.filter((c) => c.status !== 'resolved').length;
      const dockButtons = [
        makeEl('button', {
          type: 'button',
          className: `uwc-btn${state.commentMode ? ' uwc-btn-primary' : ''}`,
          'aria-pressed': String(state.commentMode),
          textContent: state.commentMode ? 'Commenting…' : 'Comment',
          onClick: () => {
            state.commentMode = !state.commentMode;
            if (!state.commentMode) { state.hover = null; state.pending = null; }
            render();
          }
        }),
        makeEl('button', {
          type: 'button',
          className: `uwc-btn${state.drawerOpen ? ' uwc-btn-primary' : ''}`,
          'aria-expanded': String(state.drawerOpen),
          textContent: `Comments (${unresolvedCount})`,
          onClick: () => { state.drawerOpen = !state.drawerOpen; render(); }
        })
      ];
      if (!options.visibleByDefault) {
        dockButtons.push(makeEl('button', {
          type: 'button',
          className: 'uwc-icon-btn',
          'aria-label': 'Hide review overlay (Alt+C to reopen)',
          title: 'Hide overlay (Alt+C to reopen)',
          textContent: '×',
          onClick: deactivate
        }));
      }
      chromeLayer.appendChild(makeEl('div', {
        className: `uwc-dock${options.position === 'bottom-left' ? ' uwc-pos-left' : ''}`,
        'data-uwc-ui': 'true'
      }, dockButtons));

      renderPins();
    }

    function schedulePins() {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        renderPins();
      });
    }

    function onMouseMove(e) {
      if (!state.commentMode || state.pending) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || isOverlayNode(target) || target === document.body || target === document.documentElement) {
        if (state.hover) { state.hover = null; renderHover(); }
        return;
      }
      const r = target.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const tag = target.tagName.toLowerCase();
      const text = getElementText(target);
      const dims = `${Math.round(r.width)}x${Math.round(r.height)}`;
      state.hover = {
        x: r.left,
        y: r.top,
        width: r.width,
        height: r.height,
        label: text ? `<${tag}> "${text.slice(0, 36)}${text.length > 36 ? '…' : ''}" · ${dims}` : `<${tag}> · ${dims}`
      };
      renderHover();
    }

    function onClick(e) {
      if (!state.commentMode || state.pending || e.shiftKey || isOverlayNode(e.target)) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || isOverlayNode(target) || target === document.body || target === document.documentElement) return;
      e.preventDefault();
      e.stopPropagation();
      const r = target.getBoundingClientRect();
      const compMeta = detectComponentMeta(target);
      state.pending = {
        element: target,
        selector: buildCssSelector(target),
        tagName: target.tagName.toLowerCase(),
        elementText: getElementText(target),
        landmark: getNearestLandmark(target),
        componentChain: compMeta.componentChain,
        source: compMeta.source,
        rect: { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }
      };
      state.hover = null;
      state.draftNote = '';
      state.errorMsg = '';
      render();
    }

    function onKeyDown(e) {
      if (e.altKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        if (!state.activated) {
          state.activated = true;
          state.commentMode = true;
          ensureLoaded();
          render();
          return;
        }
        state.commentMode = !state.commentMode;
        if (!state.commentMode) { state.hover = null; state.pending = null; }
        render();
      } else if (e.key === 'Escape' && state.activated) {
        if (state.pending) closePending();
        else if (state.editingId) { state.editingId = null; render(); }
        else if (state.commentMode) { state.commentMode = false; state.hover = null; render(); }
        else if (state.drawerOpen) { state.drawerOpen = false; render(); }
      }
    }

    function onRouteChange() {
      schedulePins();
      if (state.drawerOpen) render();
    }

    window.history.pushState = function patchedPush() {
      const res = origPushState.apply(this, arguments);
      onRouteChange();
      return res;
    };
    window.history.replaceState = function patchedReplace() {
      const res = origReplaceState.apply(this, arguments);
      onRouteChange();
      return res;
    };

    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', schedulePins, true);
    window.addEventListener('resize', schedulePins);
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);

    render();
    if (state.activated) {
      ensureLoaded();
    }

    return {
      activate,
      deactivate,
      getComments: () => state.comments.slice(),
      addComment,
      updateComment,
      deleteComment,
      refresh: () => {
        loadPromise = loadComments();
        return loadPromise;
      },
      exportMarkdown: () => formatMarkdown(state.comments, options.title),
      exportJson: () => `${JSON.stringify(state.comments, null, 2)}\n`,
      setCommentMode: (on) => {
        const next = Boolean(on);
        if (next && !state.activated) {
          state.activated = true;
          ensureLoaded();
        }
        state.commentMode = next;
        if (!state.commentMode) { state.hover = null; state.pending = null; }
        render();
      },
      setDrawerOpen: (on) => {
        const next = Boolean(on);
        if (next && !state.activated) {
          state.activated = true;
          ensureLoaded();
        }
        state.drawerOpen = next;
        render();
      },
      unmount: () => {
        document.body.classList.remove('uwc-comment-mode');
        document.removeEventListener('mousemove', onMouseMove, true);
        document.removeEventListener('click', onClick, true);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('scroll', schedulePins, true);
        window.removeEventListener('resize', schedulePins);
        window.removeEventListener('hashchange', onRouteChange);
        window.removeEventListener('popstate', onRouteChange);
        window.history.pushState = origPushState;
        window.history.replaceState = origReplaceState;
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        if (flashTimer !== null) window.clearTimeout(flashTimer);
        inertGuard?.disconnect();
      if (spotlightRaf) window.cancelAnimationFrame(spotlightRaf);
      if (spotlightTimer) window.clearTimeout(spotlightTimer);
      if (toastTimer) window.clearTimeout(toastTimer);
      root.remove();
        activeInstance = null;
      }
    };
  }

  function mount(options) {
    ensureStyles(CURRENT_SCRIPT);
    if (activeInstance) activeInstance.unmount();
    activeInstance = createInstance(options);
    return activeInstance;
  }

  const api = {
    mount,
    unmount: () => activeInstance && activeInstance.unmount(),
    activate: (opts) => {
      if (!activeInstance) mount(window.UWC_CONFIG || readScriptConfig(CURRENT_SCRIPT));
      activeInstance.activate(opts);
    },
    deactivate: () => activeInstance && activeInstance.deactivate(),
    getComments: () => (activeInstance ? activeInstance.getComments() : []),
    addComment: (input) => {
      if (!activeInstance) mount(window.UWC_CONFIG || readScriptConfig(CURRENT_SCRIPT));
      return activeInstance.addComment(input);
    },
    updateComment: (id, patch) => {
      if (!activeInstance) throw new Error('Overlay is not mounted.');
      return activeInstance.updateComment(id, patch);
    },
    deleteComment: (id) => {
      if (!activeInstance) throw new Error('Overlay is not mounted.');
      return activeInstance.deleteComment(id);
    },
    refresh: () => (activeInstance ? activeInstance.refresh() : Promise.resolve([])),
    exportMarkdown: () => (activeInstance ? activeInstance.exportMarkdown() : formatMarkdown([], 'Web Critique Comments')),
    exportJson: () => (activeInstance ? activeInstance.exportJson() : '[]\n'),
    setCommentMode: (on) => {
      if (on && !activeInstance) mount(window.UWC_CONFIG || readScriptConfig(CURRENT_SCRIPT));
      if (activeInstance) activeInstance.setCommentMode(on);
    },
    setDrawerOpen: (on) => {
      if (on && !activeInstance) mount(window.UWC_CONFIG || readScriptConfig(CURRENT_SCRIPT));
      if (activeInstance) activeInstance.setDrawerOpen(on);
    },
    buildCssSelector,
    detectComponentMeta,
    formatMarkdown
  };

  window[GLOBAL_KEY] = api;

  const initialConfig = Object.assign({}, readScriptConfig(CURRENT_SCRIPT), window.UWC_CONFIG || {});
  if (initialConfig.autoMount !== false) {
    const start = () => mount(initialConfig);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
      start();
    }
  }
})();
