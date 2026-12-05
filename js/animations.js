/* =========================================
   ANIMATIONS.JS — IntersectionObserver for
   scroll reveals, parallax, skill bars,
   counter animations
   ========================================= */

(function () {
  'use strict';

  /* ---- Utility ---- */
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const prefersReduced = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================
     SCROLL REVEAL
     ========================================== */
  function initScrollReveal() {
    const revealEls = $$('.reveal');
    if (!revealEls.length) return;

    if (prefersReduced()) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -60px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* ==========================================
     SKILL BAR ANIMATION
     ========================================== */
  function initSkillBars() {
    const bars = $$('.skill-bar__fill[data-width]');
    if (!bars.length) return;

    if (prefersReduced()) {
      bars.forEach((bar) => {
        bar.style.width = bar.dataset.width + '%';
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const bar = entry.target;
            // Short delay ensures transition fires after display
            requestAnimationFrame(() => {
              bar.style.width = bar.dataset.width + '%';
            });
            observer.unobserve(bar);
          }
        });
      },
      { threshold: 0.4 }
    );

    bars.forEach((bar) => {
      bar.style.width = '0%';
      observer.observe(bar);
    });
  }

  /* ==========================================
     COUNTER ANIMATION (count-up)
     ========================================== */
  function animateCounter(el, target, duration = 1800) {
    if (prefersReduced()) {
      el.textContent = target + (el.dataset.suffix || '');
      return;
    }

    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const startVal = 0;

    function step(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(startVal + (target - startVal) * eased);
      el.textContent = value + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function initCounters() {
    const counters = $$('[data-counter]');
    if (!counters.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const target = parseInt(el.dataset.counter, 10);
            animateCounter(el, target);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((el) => observer.observe(el));
  }

  /* ==========================================
     PARALLAX (hero background)
     ========================================== */
  function initParallax() {
    if (prefersReduced()) return;

    const heroSection = document.querySelector('#hero');
    if (!heroSection) return;

    const parallaxTargets = heroSection.querySelectorAll('[data-parallax]');
    if (!parallaxTargets.length) return;

    let ticking = false;

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          parallaxTargets.forEach((el) => {
            const speed = parseFloat(el.dataset.parallax) || 0.3;
            el.style.transform = `translateY(${scrollY * speed}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ==========================================
     STAGGER — adds reveal delay to grid children
     ========================================== */
  function initStaggeredReveal() {
    const grids = $$('[data-stagger]');
    grids.forEach((grid) => {
      const children = [...grid.children];
      children.forEach((child, i) => {
        child.classList.add('reveal');
        child.style.transitionDelay = `${i * 0.08}s`;
      });
    });
  }

  /* ==========================================
     TESTIMONIALS AUTO-SCROLL
     ========================================== */
  function initTestimonialCarousel() {
    const track = document.querySelector('.testimonials__track');
    if (!track || prefersReduced()) return;

    let isPaused = false;
    let direction = 1;
    let scrollAmount = 0;

    track.addEventListener('mouseenter', () => { isPaused = true; });
    track.addEventListener('mouseleave', () => { isPaused = false; });
    track.addEventListener('touchstart', () => { isPaused = true; }, { passive: true });

    function step() {
      if (!isPaused) {
        track.scrollLeft += direction * 0.5;
        // Reverse direction at ends
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 1) {
          direction = -1;
        } else if (track.scrollLeft <= 0) {
          direction = 1;
        }
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ==========================================
     INIT
     ========================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initStaggeredReveal(); // must run before scroll reveal
    initScrollReveal();
    initSkillBars();
    initCounters();
    initParallax();
    initTestimonialCarousel();
  });
})();
