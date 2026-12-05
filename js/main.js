/* =========================================
   MAIN.JS — Init, Scroll Behavior, Nav Logic,
   Custom Cursor, Smooth Scroll, Footer Year
   ========================================= */

(function () {
  'use strict';

  /* ---- Utility ---- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ==========================================
     NAVBAR: glass on scroll + active section
     ========================================== */
  function initNavbar() {
    const navbar = $('#navbar');
    if (!navbar) return;

    const syncNavHeight = () => {
      const navHeight = Math.ceil(navbar.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--nav-height', `${navHeight}px`);
    };

    syncNavHeight();

    // Scroll: add scrolled class
    const onScroll = () => {
      if (window.scrollY > 60) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }

      // Keep spacing accurate when nav height changes between states.
      syncNavHeight();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncNavHeight, { passive: true });
    window.addEventListener('orientationchange', syncNavHeight);
    window.addEventListener('load', syncNavHeight);
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(syncNavHeight);
    }
    onScroll();

    // Active section highlighting via IntersectionObserver
    const sections = $$('section[id]');
    const navLinks = $$('.navbar__links a[href^="#"]');

    if (sections.length && navLinks.length) {
      const observerOptions = {
        rootMargin: '-40% 0px -55% 0px',
        threshold: 0,
      };

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle(
                'active',
                link.getAttribute('href') === `#${entry.target.id}`
              );
            });
          }
        });
      }, observerOptions);

      sections.forEach((s) => observer.observe(s));
    }
  }

  /* ==========================================
     MOBILE NAV MENU
     ========================================== */
  function initMobileNav() {
    const hamburger = $('.navbar__hamburger');
    const mobileNav = $('.mobile-nav');
    const mobileOverlay = $('.mobile-nav-overlay');
    if (!hamburger || !mobileNav) return;

    let isOpen = false;

    const openMenu = () => {
      isOpen = true;
      hamburger.classList.add('is-active');
      hamburger.setAttribute('aria-expanded', 'true');
      mobileNav.classList.add('is-open');
      mobileNav.setAttribute('aria-hidden', 'false');
      if (mobileOverlay) mobileOverlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
      isOpen = false;
      hamburger.classList.remove('is-active');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileNav.classList.remove('is-open');
      mobileNav.setAttribute('aria-hidden', 'true');
      if (mobileOverlay) mobileOverlay.classList.remove('is-open');
      document.body.style.overflow = '';
    };

    hamburger.addEventListener('click', () => {
      isOpen ? closeMenu() : openMenu();
    });

    // Close on overlay click
    if (mobileOverlay) {
      mobileOverlay.addEventListener('click', closeMenu);
    }

    // Close on nav link click
    $$('.mobile-nav__link', mobileNav).forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) closeMenu();
    });
  }

  /* ==========================================
     SMOOTH SCROLL with navbar offset
     ========================================== */
  function initSmoothScroll() {
    const navbar = $('#navbar');
    $$('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        const target = $(href);
        if (!target) {
          e.preventDefault(); // prevent scroll-to-top for dead anchors like href="#"
          return;
        }
        e.preventDefault();
        const offset = navbar ? navbar.offsetHeight + 16 : 80;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
  }

  /* ==========================================
     CUSTOM CURSOR
     ========================================== */
  function initCursor() {
    // Only on pointer devices
    if (window.matchMedia('(hover: none)').matches) return;

    const cursor = $('.cursor');
    if (!cursor) return;
    const dot = $('.cursor__dot', cursor);
    const ring = $('.cursor__ring', cursor);

    let mouseX = 0, mouseY = 0;
    let ringX = 0, ringY = 0;
    let rafId = null;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (dot) {
        dot.style.transform = `translate(calc(${mouseX}px - 50%), calc(${mouseY}px - 50%))`;
      }
    });

    function animateRing() {
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;
      if (ring) {
        ring.style.transform = `translate(calc(${ringX}px - 50%), calc(${ringY}px - 50%))`;
      }
      rafId = requestAnimationFrame(animateRing);
    }
    animateRing();

    // Hover effect on interactive elements
    const interactiveEls = $$('a, button, [role="button"], input, textarea, select, label');
    interactiveEls.forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('cursor--hover');
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('cursor--hover');
      });
    });

    // Hide cursor when leaving window
    document.addEventListener('mouseleave', () => {
      cursor.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      cursor.style.opacity = '1';
    });
  }

  /* ==========================================
     FOOTER YEAR
     ========================================== */
  function initFooterYear() {
    const yearEl = $('#footer-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  /* ==========================================
     INIT
     ========================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initMobileNav();
    initSmoothScroll();
    initCursor();
    initFooterYear();
  });
})();
