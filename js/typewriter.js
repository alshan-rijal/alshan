/* =========================================
   TYPEWRITER.JS — Cycling typewriter effect
   for the hero headline
   ========================================= */

(function () {
  'use strict';

  const CONFIG = {
    words: ['Python Developer', 'C++ Engineer', 'ML Enthusiast', 'Problem Solver'],
    typeSpeed: 75,       // ms per character when typing
    deleteSpeed: 40,     // ms per character when deleting
    pauseAfterType: 2000, // ms pause after typing a word
    pauseAfterDelete: 400, // ms pause after deleting
  };

  function initTypewriter() {
    const el = document.querySelector('.hero__typewriter');
    if (!el) return;

    // Respect reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = CONFIG.words[0];
      return;
    }

    let wordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let timeoutId = null;

    function tick() {
      const currentWord = CONFIG.words[wordIndex];

      if (!isDeleting) {
        // Type next character
        el.textContent = currentWord.slice(0, charIndex + 1);
        charIndex++;

        if (charIndex === currentWord.length) {
          // Done typing — pause then delete
          isDeleting = true;
          timeoutId = setTimeout(tick, CONFIG.pauseAfterType);
          return;
        }
      } else {
        // Delete last character
        el.textContent = currentWord.slice(0, charIndex - 1);
        charIndex--;

        if (charIndex === 0) {
          // Done deleting — move to next word
          isDeleting = false;
          wordIndex = (wordIndex + 1) % CONFIG.words.length;
          timeoutId = setTimeout(tick, CONFIG.pauseAfterDelete);
          return;
        }
      }

      const delay = isDeleting ? CONFIG.deleteSpeed : CONFIG.typeSpeed;
      // Add slight jitter for natural feel
      const jitter = Math.floor(Math.random() * 20) - 10;
      timeoutId = setTimeout(tick, delay + jitter);
    }

    // Start after short initial delay
    timeoutId = setTimeout(tick, 600);

    // Cleanup if page unloads
    window.addEventListener('beforeunload', () => clearTimeout(timeoutId));
  }

  document.addEventListener('DOMContentLoaded', initTypewriter);
})();
