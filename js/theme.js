/* =========================================
   THEME.JS — Dark / Light Mode Toggle
   Persists preference to localStorage
   ========================================= */

(function () {
  'use strict';

  const STORAGE_KEY = 'portfolio-theme';
  const DARK = 'dark';
  const LIGHT = 'light';

  /* ---- Get stored or system preference ---- */
  function getPreferred() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === DARK || stored === LIGHT) return stored;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? LIGHT : DARK;
  }

  /* ---- Apply theme to <html> ---- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);

    // Update ARIA on toggle button
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', theme === DARK ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-pressed', theme === DARK ? 'false' : 'true');
    }

    // Update meta theme-color
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === DARK ? '#0d1117' : '#dce4f5');
    }
  }

  /* ---- Toggle ---- */
  function toggle() {
    const current = document.documentElement.getAttribute('data-theme') || DARK;
    applyTheme(current === DARK ? LIGHT : DARK);
  }

  /* ---- Init ---- */
  function init() {
    // Apply immediately (before paint) to avoid flash
    applyTheme(getPreferred());

    // Bind toggle button
    document.addEventListener('DOMContentLoaded', () => {
      const btn = document.querySelector('.theme-toggle');
      if (btn) {
        btn.addEventListener('click', toggle);
      }
    });

    // Listen for system preference changes
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
      // Only auto-switch if user hasn't set a manual preference
      if (!localStorage.getItem(STORAGE_KEY)) {
        applyTheme(e.matches ? LIGHT : DARK);
      }
    });
  }

  init();
})();
