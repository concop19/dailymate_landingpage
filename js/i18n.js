/**
 * i18n.js — Lightweight Static Bilingual Engine (VI / EN)
 * Supports ?lang=en|vi URL param, localStorage persistence, instant DOM translation,
 * and dynamic JSON data switching without page reload.
 */
(function () {
  const STORAGE_KEY = 'nacm_lang';
  let currentLang = 'vi';
  let enDict = null;
  let dictPromise = null;
  const origText = new WeakMap();
  const origHtml = new WeakMap();
  const origPlaceholder = new WeakMap();
  let origTitle = '';

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase();
      if (urlLang === 'en' || urlLang === 'vi') {
        localStorage.setItem(STORAGE_KEY, urlLang);
        return urlLang;
      }
      const saved = (localStorage.getItem(STORAGE_KEY) || '').toLowerCase();
      if (saved === 'en' || saved === 'vi') return saved;
    } catch (_) {}
    return 'vi';
  }

  async function loadEnDict() {
    if (enDict) return enDict;
    if (!dictPromise) {
      dictPromise = fetch('data/en/ui.json')
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((data) => {
          enDict = data;
          return data;
        })
        .catch((err) => {
          console.warn('[I18n] Failed to load data/en/ui.json:', err);
          return {};
        });
    }
    return dictPromise;
  }

  function lookup(dict, key) {
    if (!dict || !key) return undefined;
    return key.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
  }

  function t(key, fallback) {
    if (currentLang === 'en' && enDict) {
      const val = lookup(enDict, key);
      if (typeof val === 'string') return val;
    }
    return fallback !== undefined ? fallback : key;
  }

  function dataUrl(viPath) {
    if (currentLang === 'en') {
      return viPath.replace(/^data\//, 'data/en/');
    }
    return viPath;
  }

  function snapshotOriginals(root) {
    if (!origTitle) origTitle = document.title;
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      if (!origText.has(el)) origText.set(el, el.textContent);
    });
    root.querySelectorAll('[data-i18n-html]').forEach((el) => {
      if (!origHtml.has(el)) origHtml.set(el, el.innerHTML);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      if (!origPlaceholder.has(el)) origPlaceholder.set(el, el.getAttribute('placeholder') || '');
    });
  }

  function updateToggleButtons() {
    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      const viSpan = btn.querySelector('[data-lang-opt="vi"]');
      const enSpan = btn.querySelector('[data-lang-opt="en"]');
      if (viSpan && enSpan) {
        viSpan.classList.toggle('is-active', currentLang === 'vi');
        enSpan.classList.toggle('is-active', currentLang === 'en');
      } else {
        btn.textContent = currentLang === 'en' ? '🌐 VI' : '🌐 EN';
      }
      btn.setAttribute('aria-label', currentLang === 'en' ? 'Switch to Vietnamese' : 'Switch to English');
    });
  }

  function applyDom(root = document) {
    snapshotOriginals(root);
    document.documentElement.lang = currentLang;

    const pageKey = document.body?.getAttribute('data-page-key');
    if (currentLang === 'en' && pageKey && enDict) {
      const enTitle = lookup(enDict, `titles.${pageKey}`);
      if (enTitle) document.title = enTitle;
    } else if (origTitle) {
      document.title = origTitle;
    }

    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (currentLang === 'en') {
        const val = lookup(enDict, key);
        if (typeof val === 'string') el.textContent = val;
      } else if (origText.has(el)) {
        el.textContent = origText.get(el);
      }
    });

    root.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (currentLang === 'en') {
        const val = lookup(enDict, key);
        if (typeof val === 'string') el.innerHTML = val;
      } else if (origHtml.has(el)) {
        el.innerHTML = origHtml.get(el);
      }
    });

    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (currentLang === 'en') {
        const val = lookup(enDict, key);
        if (typeof val === 'string') el.setAttribute('placeholder', val);
      } else if (origPlaceholder.has(el)) {
        el.setAttribute('placeholder', origPlaceholder.get(el));
      }
    });

    updateToggleButtons();
  }

  async function setLang(lang) {
    const next = lang === 'en' ? 'en' : 'vi';
    currentLang = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
      const url = new URL(window.location.href);
      if (next === 'en') {
        url.searchParams.set('lang', 'en');
      } else {
        url.searchParams.delete('lang');
      }
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}

    if (next === 'en') {
      await loadEnDict();
    }
    applyDom(document);
    window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: next } }));
  }

  function bindToggles() {
    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      if (btn.dataset.i18nBound) return;
      btn.dataset.i18nBound = '1';
      btn.addEventListener('click', () => {
        setLang(currentLang === 'en' ? 'vi' : 'en');
      });
    });
    updateToggleButtons();
  }

  currentLang = detectInitialLang();
  const readyPromise = (async () => {
    if (currentLang === 'en') {
      await loadEnDict();
    }
    if (document.readyState === 'loading') {
      await new Promise((res) => document.addEventListener('DOMContentLoaded', res, { once: true }));
    }
    bindToggles();
    applyDom(document);
    return currentLang;
  })();

  window.I18n = {
    ready: () => readyPromise,
    getLang: () => currentLang,
    setLang,
    t,
    dataUrl,
    applyDom,
  };
})();
