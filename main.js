'use strict';

const prefersReducedMotion = () =>
  Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function triggerPulse(el) {
  if (!el || prefersReducedMotion()) return;
  el.classList.remove('is-pulsing');
  // Force reflow so rapid clicks restart the CSS keyframe cleanly.
  void el.offsetWidth;
  el.classList.add('is-pulsing');
  setTimeout(() => el.classList.remove('is-pulsing'), 380);
}

const ThemeController = (() => {
  const STORAGE_KEY = 'portfolio-theme-v6';

  function init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    const theme = saved || 'dark';
    applyTheme(theme);

    const btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', toggle);
  }

  function toggle() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem(STORAGE_KEY, next);
    triggerPulse(document.getElementById('theme-toggle'));
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const label = document.getElementById('theme-label');
    if (label) label.textContent = theme === 'dark' ? 'LIGHT' : 'DARK';
  }

  return { init };
})();

const NavigationController = (() => {
  function init() {
    const menuBtn = document.getElementById('nav-menu-toggle');
    const overlay = document.getElementById('mobile-nav-overlay');

    const closeMenu = () => {
      if (!menuBtn || !overlay) return;
      menuBtn.classList.remove('active');
      overlay.classList.remove('active');
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };

    if (menuBtn && overlay) {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.addEventListener('click', () => {
        const isOpen = !overlay.classList.contains('active');
        menuBtn.classList.toggle('active', isOpen);
        overlay.classList.toggle('active', isOpen);
        menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });

      overlay.querySelectorAll('.mobile-nav-link').forEach((link) => {
        link.addEventListener('click', closeMenu);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && overlay.classList.contains('active')) closeMenu();
      });
    }

    // Normalize root path so the Overview nav link stays highlighted on "/".
    const rawPath = window.location.pathname.split('/').pop() || 'index.html';
    const currentPath = rawPath === '' || rawPath === '/' ? 'index.html' : rawPath;

    document.querySelectorAll('.nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === currentPath) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  return { init };
})();

const ScrollProgressController = (() => {
  let fillEl = null;
  let ticking = false;

  function update() {
    ticking = false;
    if (!fillEl) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    fillEl.style.transform = `scaleX(${ratio})`;
  }

  function init() {
    fillEl = document.querySelector('.scroll-progress-fill');
    if (!fillEl) return;

    window.addEventListener(
      'scroll',
      () => {
        // Coalesce high-frequency scroll events to one transform update per frame.
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  return { init };
})();

const KineticTerrainEngine = (() => {
  let canvas;
  let ctx;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let isRunning = false;
  let rafId = null;

  let rows = 16;
  let cols = 34;
  let time = 0;
  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerEnergy = 0;
  let themePrimary = '224, 109, 68';
  let themeSecondary = '218, 224, 236';

  function syncThemeColors() {
    // Pull RGB triplets from CSS vars so the canvas follows theme switches automatically.
    const styles = getComputedStyle(document.documentElement);
    themePrimary = styles.getPropertyValue('--canvas-primary').trim() || '224, 109, 68';
    themeSecondary = styles.getPropertyValue('--canvas-secondary').trim() || '218, 224, 236';
  }

  function setProgress(p) {
    scrollProgress = Math.max(0, Math.min(1, p));
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function resize() {
    if (!canvas || !canvas.parentElement) return;
    // Cap DPR at 2 to keep canvas fill rate reasonable on 3x mobile screens.
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMobile = width <= 640;
    rows = isMobile ? 11 : 16;
    cols = isMobile ? 24 : 34;
  }

  function renderFrame() {
    if (!isRunning) return;

    ctx.clearRect(0, 0, width, height);
    time += 0.015;
    // Decay pointer energy each frame so ripples settle smoothly.
    pointerEnergy *= 0.96;

    const cx = width * 0.5;
    const cy = height * 0.54;
    const focal = Math.min(width, height) * 0.72;

    // Twist the flat terrain into a vortex mid-scroll, then settle it back for the hero.
    const vortexIn = smoothstep(0.18, 0.45, scrollProgress);
    const vortexOut = 1 - smoothstep(0.68, 0.94, scrollProgress);
    const vortexWeight = vortexIn * vortexOut;
    const settleWeight = smoothstep(0.72, 1.0, scrollProgress);

    for (let r = 0; r < rows; r++) {
      const vNorm = rows > 1 ? r / (rows - 1) : 0.5;
      const v = vNorm * 2 - 1;
      const isHighlight = r === Math.floor(rows * 0.45) || r === Math.floor(rows * 0.7);

      const pts = new Array(cols);

      for (let c = 0; c < cols; c++) {
        const uNorm = cols > 1 ? c / (cols - 1) : 0.5;
        const u = uNorm * 2 - 1;

        const dx = u - pointerX;
        const dy = v - pointerY;
        const distSq = dx * dx + dy * dy;
        const ripple = pointerEnergy * Math.exp(-distSq * 4.5) * Math.sin(Math.sqrt(distSq) * 9 - time * 3.5) * 0.24;

        const waveY =
          0.22 * Math.sin(u * 2.9 + time) * Math.cos(v * 2.1 - time * 0.65) +
          0.1 * Math.sin(u * 5.2 - time * 1.15 + v * 1.8) +
          ripple;

        const terrainX = u * (1.55 + settleWeight * 0.45);
        const terrainY = 0.22 + v * 0.16 + waveY * (1 - settleWeight * 0.45);
        const terrainZ = 1.75 + v * 0.85 + settleWeight * 0.35;

        const twist = u * 2.4 + v * 1.6 + time * 0.55 + scrollProgress * 4.2;
        const radius = 0.36 + 0.52 * vNorm + 0.16 * Math.sin(u * 2.7 - time * 0.8);
        const curlX = Math.sin(twist) * radius * 1.38;
        const curlY = u * 0.52 + 0.34 * Math.cos(twist * 1.4 + v * 2.2);
        const curlZ = 1.72 + Math.cos(twist) * radius * 0.62;

        const x3d = terrainX + (curlX - terrainX) * vortexWeight;
        const y3d = terrainY + (curlY - terrainY) * vortexWeight;
        const z3d = Math.max(0.55, terrainZ + (curlZ - terrainZ) * vortexWeight);

        pts[c] = {
          x: cx + (x3d / z3d) * focal,
          y: cy + (y3d / z3d) * focal
        };
      }

      const depthAlpha = (0.14 + (1 - vNorm) * 0.26) * (1 - settleWeight * 0.42);
      ctx.strokeStyle = isHighlight
        ? `rgba(${themePrimary}, ${Math.min(0.65, depthAlpha * 1.75)})`
        : `rgba(${themeSecondary}, ${depthAlpha})`;
      ctx.lineWidth = isHighlight ? 1.5 : 1.05;

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let c = 1; c < cols - 1; c++) {
        const midX = (pts[c].x + pts[c + 1].x) * 0.5;
        const midY = (pts[c].y + pts[c + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[c].x, pts[c].y, midX, midY);
      }
      ctx.lineTo(pts[cols - 1].x, pts[cols - 1].y);
      ctx.stroke();
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function start() {
    if (isRunning) return;
    isRunning = true;
    rafId = requestAnimationFrame(renderFrame);
  }

  function stop() {
    isRunning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function init() {
    canvas = document.getElementById('horizon-canvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');
    syncThemeColors();
    resize();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener(
      'mousemove',
      (e) => {
        pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        pointerY = (e.clientY / window.innerHeight) * 2 - 1;
        pointerEnergy = 1;
      },
      { passive: true }
    );

    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 0) {
          pointerX = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
          pointerY = (e.touches[0].clientY / window.innerHeight) * 2 - 1;
          pointerEnergy = 1;
        }
      },
      { passive: true }
    );

    const observer = new MutationObserver(syncThemeColors);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // Pause the rAF loop when the hero canvas is scrolled out of view.
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) start();
            else stop();
          });
        },
        { threshold: 0.02 }
      );
      io.observe(canvas);
    } else {
      start();
    }
  }

  return { init, setProgress };
})();

const IntroPrologueEngine = (() => {
  function buildWavePolygon(waveT) {
    if (waveT <= 0) return 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)';
    if (waveT >= 1) return 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

    const baseY = 106 - waveT * 116;
    const amp = Math.sin(waveT * Math.PI) * 9.5;
    const points = [];
    const steps = 10;

    for (let i = 0; i <= steps; i++) {
      const xPct = (i / steps) * 100;
      const yPct = Math.max(
        0,
        Math.min(100, baseY + Math.sin((i / steps) * Math.PI * 2.4 + waveT * 5.2) * amp)
      );
      points.push(`${xPct.toFixed(1)}% ${yPct.toFixed(1)}%`);
    }
    points.push('100% 100%', '0% 100%');
    return `polygon(${points.join(', ')})`;
  }

  function dismissImmediately(introStage, heroIris) {
    if (introStage) {
      introStage.classList.add('is-dismissed');
      introStage.style.display = 'none';
    }
    if (heroIris) {
      heroIris.style.opacity = '1';
      heroIris.style.transform = 'none';
      heroIris.style.clipPath = 'none';
    }
    KineticTerrainEngine.setProgress(1);
  }

  function init() {
    const shell = document.getElementById('horizon-shell');
    const introStage = document.getElementById('intro-stage');
    const heroIris = document.getElementById('hero-iris-layer');
    if (!shell || !introStage || !heroIris) return;

    if (prefersReducedMotion() || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      // Never trap users behind the intro overlay if motion is off or a CDN script fails.
      dismissImmediately(introStage, heroIris);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    // Avoid pin jumps when mobile browser toolbars show/hide on scroll.
    ScrollTrigger.config({ ignoreMobileResize: true });
    KineticTerrainEngine.setProgress(0);

    gsap
      .timeline({ defaults: { ease: 'power4.out' } })
      .from('.intro-top-meta', { y: -12, opacity: 0, duration: 0.55 }, 0.1)
      .from('.intro-gate-word', { yPercent: 115, duration: 0.85, stagger: 0.12 }, 0.15)
      .from('.intro-subtitle-center', { y: 16, opacity: 0, duration: 0.6 }, 0.42)
      .from('.intro-bottom-dock', { y: 16, opacity: 0, duration: 0.5 }, 0.55);

    gsap.set(heroIris, {
      opacity: 0,
      scale: 0.96,
      pointerEvents: 'none',
      clipPath: buildWavePolygon(0)
    });

    const wordTop = document.querySelector('.intro-gate-word-top');
    const wordBottom = document.querySelector('.intro-gate-word-bottom');
    const introSub = document.querySelector('.intro-subtitle-center');
    const introMeta = document.querySelector('.intro-top-meta');
    const introDock = document.querySelector('.intro-bottom-dock');
    const beatA = document.getElementById('intro-beat-a');
    const beatB = document.getElementById('intro-beat-b');
    const chapterItems = document.querySelectorAll('.intro-chapter-item');
    const heroItems = heroIris.querySelectorAll(
      '.hero-eyebrow, .hero-title, .hero-role, .hero-sub, .hero-actions, .hero-portrait-card'
    );

    if (beatA) gsap.set(beatA, { y: 34, opacity: 0, filter: 'blur(6px)' });
    if (beatB) gsap.set(beatB, { y: 34, opacity: 0, filter: 'blur(6px)' });
    if (heroItems.length > 0) gsap.set(heroItems, { y: 22, opacity: 0.25 });

    const scrollTl = gsap.timeline({
      scrollTrigger: {
        trigger: shell,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * (window.innerWidth <= 768 ? 1.8 : 2.45))}`,
        pin: true,
        scrub: 0.7,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          KineticTerrainEngine.setProgress(p);

          const activeChap = p < 0.34 ? '1' : p < 0.72 ? '2' : '3';
          chapterItems.forEach((item) => {
            item.classList.toggle('is-active', item.getAttribute('data-chapter') === activeChap);
          });

          const waveT = Math.max(0, Math.min(1, (p - 0.7) / 0.26));
          heroIris.style.opacity = waveT > 0 ? String(Math.min(1, waveT * 2.5)) : '0';
          heroIris.style.clipPath = p >= 0.97 ? 'none' : buildWavePolygon(waveT);
          heroIris.style.pointerEvents = p >= 0.85 ? 'auto' : 'none';

          if (p >= 0.92) {
            introStage.classList.add('is-dismissed');
            introStage.style.visibility = 'hidden';
          } else {
            introStage.classList.remove('is-dismissed');
            introStage.style.visibility = 'visible';
          }
        }
      }
    });

    if (wordTop) {
      scrollTl.to(wordTop, { xPercent: -18, y: -42, opacity: 0, filter: 'blur(4px)', ease: 'power2.inOut', duration: 0.26 }, 0);
    }
    if (wordBottom) {
      scrollTl.to(wordBottom, { xPercent: 18, y: 42, opacity: 0, filter: 'blur(4px)', ease: 'power2.inOut', duration: 0.26 }, 0);
    }
    if (introSub) {
      scrollTl.to(introSub, { y: 16, opacity: 0, duration: 0.18 }, 0);
    }

    if (beatA) {
      scrollTl
        .to(beatA, { y: 0, opacity: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.12 }, 0.24)
        .to(beatA, { y: -32, opacity: 0, filter: 'blur(6px)', ease: 'power2.in', duration: 0.1 }, 0.44);
    }

    if (beatB) {
      scrollTl
        .to(beatB, { y: 0, opacity: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.12 }, 0.48)
        .to(beatB, { y: -32, opacity: 0, filter: 'blur(6px)', ease: 'power2.in', duration: 0.1 }, 0.66);
    }

    if (introMeta || introDock) {
      scrollTl.to([introMeta, introDock].filter(Boolean), { opacity: 0, duration: 0.12 }, 0.68);
    }

    scrollTl.to(heroIris, { scale: 1, ease: 'power2.out', duration: 0.28 }, 0.72);

    if (heroItems.length > 0) {
      scrollTl.to(
        heroItems,
        {
          y: 0,
          opacity: 1,
          stagger: 0.02,
          ease: 'power3.out',
          duration: 0.16
        },
        0.74
      );
    }

    const skipBtn = document.getElementById('skip-intro-btn');
    if (skipBtn && scrollTl.scrollTrigger) {
      skipBtn.addEventListener('click', () => {
        triggerPulse(skipBtn);
        window.scrollTo({ top: scrollTl.scrollTrigger.end, behavior: 'smooth' });
      });
    }
  }

  return { init };
})();

const SectionRevealEngine = (() => {
  function isAboveTheFold(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const vpHeight = window.innerHeight || document.documentElement.clientHeight;
    return rect.top < vpHeight * 0.95;
  }

  function exposeAll() {
    document.querySelectorAll('.scatter-item, .scatter-text').forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.clipPath = 'none';
    });
    const rail = document.querySelector('.timeline-rail-fill');
    if (rail) rail.style.transform = 'scaleY(1)';
  }

  function init() {
    if (prefersReducedMotion() || typeof gsap === 'undefined') {
      exposeAll();
      return;
    }

    const hasScrollTrigger = typeof ScrollTrigger !== 'undefined';
    if (hasScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }

    document.querySelectorAll('.scatter-section').forEach((section) => {
      const items = Array.from(section.querySelectorAll('.scatter-item'));
      if (items.length === 0) return;

      const aboveFold = isAboveTheFold(section);
      const toVars = {
        y: 0,
        opacity: 1,
        clipPath: 'inset(0% 0% 0% 0% round 8px)',
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        // Clear inline styles after reveal so CSS hover transforms still work.
        clearProps: 'transform,opacity,clipPath'
      };

      if (!aboveFold && hasScrollTrigger) {
        toVars.scrollTrigger = { trigger: section, start: 'top 86%', once: true };
      }

      gsap.fromTo(
        items,
        { y: 24, opacity: 0, clipPath: 'inset(0% 0% 10% 0% round 8px)' },
        toVars
      );
    });

    const textBlocks = Array.from(document.querySelectorAll('.scatter-text')).filter(
      (block) => !block.classList.contains('scatter-item')
    );

    textBlocks.forEach((block) => {
      const aboveFold = isAboveTheFold(block);
      const toVars = { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' };
      if (!aboveFold && hasScrollTrigger) {
        toVars.scrollTrigger = { trigger: block, start: 'top 90%', once: true };
      }
      gsap.fromTo(block, { y: 18, opacity: 0 }, toVars);
    });

    if (hasScrollTrigger) {
      document.querySelectorAll('.divider-full').forEach((divider) => {
        gsap.fromTo(
          divider,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.68,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: { trigger: divider, start: 'top 94%', once: true }
          }
        );
      });

      const timelineWrap = document.querySelector('.timeline-wrap');
      const timelineFill = document.querySelector('.timeline-rail-fill');
      if (timelineWrap && timelineFill) {
        gsap.fromTo(
          timelineFill,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timelineWrap,
              start: 'top 72%',
              end: 'bottom 68%',
              scrub: 0.4
            }
          }
        );
      }

      document.querySelectorAll('.arch-table tbody tr, .howto-steps li, .methodology-card, .dossier-row').forEach((row, idx) => {
        gsap.fromTo(
          row,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            delay: (idx % 4) * 0.05,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: row, start: 'top 92%', once: true }
          }
        );
      });

      document.querySelectorAll('.svg-draw-path').forEach((path) => {
        if (typeof path.getTotalLength !== 'function') return;
        const len = Math.ceil(path.getTotalLength());
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.05,
          ease: 'power2.out',
          scrollTrigger: { trigger: path, start: 'top 88%', once: true }
        });
      });

      // Recalculate trigger offsets after webfonts swap in and shift line heights.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh());
      }
      window.addEventListener('load', () => ScrollTrigger.refresh());
    }
  }

  return { init };
})();

const WorkFilterController = (() => {
  function init() {
    const buttons = document.querySelectorAll('.filter-btn');
    const sections = document.querySelectorAll('.project-section');
    if (buttons.length === 0 || sections.length === 0) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';
        buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
        triggerPulse(btn);

        const visible = [];
        sections.forEach((sec) => {
          const cats = (sec.getAttribute('data-category') || '').split(' ');
          const match = filter === 'all' || cats.includes(filter);
          sec.classList.toggle('is-hidden', !match);
          if (match) visible.push(sec);
        });

        if (!prefersReducedMotion() && typeof gsap !== 'undefined' && visible.length > 0) {
          gsap.fromTo(
            visible,
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.36, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
        }

        if (typeof ScrollTrigger !== 'undefined') {
          ScrollTrigger.refresh();
        }
      });
    });
  }

  return { init };
})();

const PageLoadChoreography = (() => {
  function init() {
    if (prefersReducedMotion()) return;
    const page = document.body.dataset.page;
    if (page === 'index' || page === 'legal') return;

    if (typeof gsap !== 'undefined') {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.subpage-kicker', { y: 10, opacity: 0, duration: 0.4 }, 0.05)
        .from('.page-header-title', { yPercent: 110, duration: 0.68, ease: 'power4.out' }, 0.1)
        .from('.page-header-sub, .subpage-metrics, .filter-bar', {
          y: 16,
          opacity: 0,
          duration: 0.5,
          stagger: 0.08,
          clearProps: 'transform,opacity'
        }, 0.22);
    }
  }

  return { init };
})();

const MicroInteractions = (() => {
  function initFaqAccordion() {
    document.querySelectorAll('.faq-item').forEach((details) => {
      const summary = details.querySelector('.faq-question');
      const answer = details.querySelector('.faq-answer');
      if (!summary || !answer) return;

      summary.addEventListener('click', (e) => {
        if (prefersReducedMotion()) return;
        e.preventDefault();

        if (details.open) {
          const anim = answer.animate(
            [
              { opacity: 1, transform: 'translateY(0)' },
              { opacity: 0, transform: 'translateY(-4px)' }
            ],
            { duration: 170, easing: 'ease-out' }
          );
          anim.onfinish = () => {
            details.open = false;
          };
        } else {
          details.open = true;
          answer.animate(
            [
              { opacity: 0, transform: 'translateY(-6px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
        }
      });
    });
  }

  function initCopyEmail() {
    const copyBtns = document.querySelectorAll('#copy-email-btn, [data-copy-email]');
    if (copyBtns.length === 0) return;

    copyBtns.forEach((copyBtn) => {
      const labelEl = copyBtn.querySelector('.copy-email-label');
      const defaultLabel = labelEl ? labelEl.textContent : 'Copy Email';
      const email = copyBtn.getAttribute('data-email') || 'amanpreetsingh21605@gmail.com';
      let resetTimer = null;

      copyBtn.addEventListener('click', async () => {
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(email);
            copied = true;
          }
        } catch (_) {
          copied = false;
        }

        if (!copied) {
          // Fallback for restricted webviews or non-HTTPS origins where Clipboard API throws.
          try {
            const tmp = document.createElement('textarea');
            tmp.value = email;
            tmp.setAttribute('readonly', '');
            tmp.style.position = 'fixed';
            tmp.style.opacity = '0';
            document.body.appendChild(tmp);
            tmp.select();
            copied = document.execCommand('copy');
            document.body.removeChild(tmp);
          } catch (_) {
            copied = false;
          }
        }

        if (copied) {
          triggerPulse(copyBtn);
          if (labelEl) {
            labelEl.textContent = 'Email Copied';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
              labelEl.textContent = defaultLabel;
            }, 2200);
          }
        } else {
          window.location.href = `mailto:${email}`;
        }
      });
    });
  }

  function initLiveClocks() {
    const istEl = document.getElementById('clock-ist');
    const utcEl = document.getElementById('clock-utc');
    if (!istEl && !utcEl) return;

    const update = () => {
      const now = new Date();
      if (istEl) {
        istEl.textContent = now.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      }
      if (utcEl) {
        utcEl.textContent = now.toLocaleTimeString('en-GB', {
          timeZone: 'UTC',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      }
    };

    update();
    // 30s tick is enough since we only render hours and minutes.
    setInterval(update, 30000);
  }

  function initInteractivePulses() {
    document.querySelectorAll('.btn-primary, .btn-secondary, .featured-link, .nav-cta').forEach((el) => {
      el.addEventListener('click', () => triggerPulse(el));
    });
  }

  function init() {
    initFaqAccordion();
    initCopyEmail();
    initLiveClocks();
    initInteractivePulses();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => {
  ThemeController.init();
  NavigationController.init();
  ScrollProgressController.init();
  PageLoadChoreography.init();
  WorkFilterController.init();
  MicroInteractions.init();

  if (document.body.dataset.page === 'index') {
    KineticTerrainEngine.init();
    IntroPrologueEngine.init();
  }

  if (document.body.dataset.page !== 'legal') {
    SectionRevealEngine.init();
  }
});
