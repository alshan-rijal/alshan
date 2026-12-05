
(function () {
  'use strict';

  const PARTICLE_COUNT_BASE = 44;
  const CONNECTION_DIST = 140;       
  const PARTICLE_SPEED = 0.4;
  const MOUSE_RADIUS = 180;
  const MOUSE_FORCE = 0.03;
  const MAX_FPS = 45;


  function getAccentColors() {
    const s = getComputedStyle(document.documentElement);
    return {
      a1: s.getPropertyValue('--accent-1').trim() || '#4f8ef7',
      a2: s.getPropertyValue('--accent-2').trim() || '#9b59f5',
      a3: s.getPropertyValue('--accent-3').trim() || '#00d4ff',
    };
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return { r, g, b };
  }


  class Particle {
    constructor(canvas) {
      this.canvas = canvas;
      this.reset(true);
    }

    reset(init = false) {
      const c = this.canvas;
      this.x = Math.random() * c.width;
      this.y = init ? Math.random() * c.height : (Math.random() > 0.5 ? -10 : c.height + 10);
      this.vx = (Math.random() - 0.5) * PARTICLE_SPEED;
      this.vy = (Math.random() - 0.5) * PARTICLE_SPEED;
      this.baseRadius = Math.random() * 1.5 + 0.8;
      this.radius = this.baseRadius;
      this.opacity = Math.random() * 0.5 + 0.2;
      // Pick a random accent color index
      this.colorIndex = Math.floor(Math.random() * 3);
    }

    update(mouse) {
      const c = this.canvas;

      // Mouse repulsion
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MOUSE_RADIUS && dist > 0) {
          const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
          this.vx += (dx / dist) * force * MOUSE_FORCE * 6;
          this.vy += (dy / dist) * force * MOUSE_FORCE * 6;
        }
      }

      // Dampen velocity
      this.vx *= 0.99;
      this.vy *= 0.99;

      // Clamp speed
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      if (speed > PARTICLE_SPEED * 4) {
        this.vx = (this.vx / speed) * PARTICLE_SPEED * 4;
        this.vy = (this.vy / speed) * PARTICLE_SPEED * 4;
      }

      this.x += this.vx;
      this.y += this.vy;

      // Wrap around edges
      if (this.x < -20) this.x = c.width + 20;
      if (this.x > c.width + 20) this.x = -20;
      if (this.y < -20) this.y = c.height + 20;
      if (this.y > c.height + 20) this.y = -20;
    }

    draw(ctx, colors) {
      const colorKeys = ['a1', 'a2', 'a3'];
      const colorHex = colors[colorKeys[this.colorIndex]];
      const rgb = hexToRgb(colorHex);

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${this.opacity})`;
      ctx.fill();
    }
  }

  /* ---- Main init ---- */
  function initParticles() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId = null;
    let lastFrameTime = 0;
    let isHeroVisible = true;
    const canDrawConnections = window.innerWidth >= 992;
    const mouse = { x: null, y: null };

    function getCount() {
      const memory = Number(navigator.deviceMemory || 4);
      const cores = Number(navigator.hardwareConcurrency || 4);
      const capabilityFactor = memory <= 4 || cores <= 4 ? 0.6 : 1;
      return Math.floor(((PARTICLE_COUNT_BASE * canvas.width) / 1440) * capabilityFactor);
    }

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      // Re-init particles on resize
      const count = Math.max(30, Math.min(getCount(), 150));
      particles = Array.from({ length: count }, () => new Particle(canvas));
    }

    function drawConnections(colors) {
      const maxDistSq = CONNECTION_DIST * CONNECTION_DIST;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distSq = dx * dx + dy * dy;

          if (distSq < maxDistSq) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / CONNECTION_DIST) * 0.25;
            // Gradient line
            const grad = ctx.createLinearGradient(
              particles[i].x, particles[i].y,
              particles[j].x, particles[j].y
            );
            const rgb1 = hexToRgb(colors.a1);
            const rgb2 = hexToRgb(colors.a2);
            grad.addColorStop(0, `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha})`);
            grad.addColorStop(1, `rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${alpha})`);

            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
    }

    function animate(now = 0) {
      if (document.hidden || !isHeroVisible) {
        animId = requestAnimationFrame(animate);
        return;
      }

      const frameInterval = 1000 / MAX_FPS;
      if (now - lastFrameTime < frameInterval) {
        animId = requestAnimationFrame(animate);
        return;
      }
      lastFrameTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const colors = getAccentColors();

      particles.forEach((p) => {
        p.update(mouse);
        p.draw(ctx, colors);
      });

      if (canDrawConnections) {
        drawConnections(colors);
      }
      animId = requestAnimationFrame(animate);
    }

    // Events
    window.addEventListener('resize', () => {
      cancelAnimationFrame(animId);
      resize();
      animate();
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.target === canvas) {
              isHeroVisible = entry.isIntersecting;
            }
          });
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });

    canvas.addEventListener('mouseleave', () => {
      mouse.x = null;
      mouse.y = null;
    });

    canvas.addEventListener('touchmove', (e) => {
      if (!e.touches.length) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.touches[0].clientX - rect.left;
      mouse.y = e.touches[0].clientY - rect.top;
    }, { passive: true });

    canvas.addEventListener('touchend', () => {
      mouse.x = null;
      mouse.y = null;
    });

    // Start
    resize();
    animate();
  }

  document.addEventListener('DOMContentLoaded', initParticles);
})();
