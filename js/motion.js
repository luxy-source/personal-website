/* =====================================================================
   motion.js — GSAP + ScrollTrigger + Lenis Smooth Scroll
   Mengikuti tips efisiensi: pilih SATU engine animasi (GSAP + ScrollTrigger)
   dipasangkan dengan Lenis (tanpa menambah bundle Motion terpisah).
   - Judul muncul per kata saat discroll (custom safe SplitWords)
   - Animasi masuk card (ScrollTrigger stagger) & hover specular tilt
   - Graceful IntersectionObserver fallback jika offline / CDN diblokir
   ===================================================================== */

(function (window) {
  'use strict';

  let lenis = null;
  let lenisTicker = null;
  let currentCfg = { lenisEnabled: true, motionIntensity: 'balanced' };
  let scrollCallbacks = [];
  let gsapReady = false;
  let ioObserver = null;

  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function intensityPreset(name) {
    if (name === 'calm') {
      return { dur: 0.95, stagger: 0.055, cardDur: 0.78, lenisDur: 1.35 };
    }
    if (name === 'snappy') {
      return { dur: 0.5, stagger: 0.028, cardDur: 0.45, lenisDur: 0.8 };
    }
    return { dur: 0.72, stagger: 0.04, cardDur: 0.62, lenisDur: 1.08 };
  }

  /* Safe DOM word splitter (never double-wraps when Admin edits headings) */
  function splitWords(el) {
    if (!el) return [];
    const raw = (el.dataset.rawText || el.textContent || '').trim();
    el.dataset.rawText = raw;
    el.setAttribute('aria-label', raw);
    el.innerHTML = '';

    const words = raw.split(/\s+/).filter(Boolean);
    const inners = [];
    words.forEach((word, i) => {
      const mask = document.createElement('span');
      mask.className = 'word-mask';
      mask.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('span');
      inner.className = 'word-inner';
      inner.textContent = word;
      mask.appendChild(inner);
      el.appendChild(mask);
      inners.push(inner);

      if (i < words.length - 1) {
        const space = document.createElement('span');
        space.className = 'js-word-space';
        space.setAttribute('aria-hidden', 'true');
        space.textContent = ' ';
        el.appendChild(space);
      }
    });
    return inners;
  }

  function initLenis() {
    destroyLenis();
    if (prefersReduced() || !currentCfg.lenisEnabled) return;
    if (typeof window.Lenis !== 'function') return;

    const p = intensityPreset(currentCfg.motionIntensity);
    lenis = new window.Lenis({
      duration: p.lenisDur,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4
    });
    if (document.body.classList.contains('modal-open')) lenis.stop();

    lenis.on('scroll', (ev) => {
      if (gsapReady && window.ScrollTrigger) {
        window.ScrollTrigger.update();
      }
      scrollCallbacks.forEach((fn) => {
        try { fn(ev); } catch { /* ignore */ }
      });
    });

    if (gsapReady && window.gsap) {
      lenisTicker = (time) => {
        if (lenis) lenis.raf(time * 1000);
      };
      window.gsap.ticker.add(lenisTicker);
      window.gsap.ticker.lagSmoothing(0);
    } else {
      let alive = true;
      const raf = (t) => {
        if (!lenis || !alive) return;
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
      lenisTicker = () => { alive = false; };
    }
  }

  function destroyLenis() {
    if (lenisTicker && gsapReady && window.gsap) {
      try { window.gsap.ticker.remove(lenisTicker); } catch { /* ignore */ }
    } else if (typeof lenisTicker === 'function') {
      lenisTicker();
    }
    lenisTicker = null;
    if (lenis) {
      try { lenis.destroy(); } catch { /* ignore */ }
      lenis = null;
    }
  }

  function setupHoverSheen() {
    if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target.closest('.glass-card.is-interactive');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      },
      { passive: true }
    );
  }

  function setupFallbackReveals() {
    const targets = document.querySelectorAll('[data-reveal-card], [data-split-words]');
    if (!('IntersectionObserver' in window) || prefersReduced()) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (ioObserver) ioObserver.disconnect();
    ioObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            ioObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => {
      el.classList.add('io-reveal');
      ioObserver.observe(el);
    });
  }

  function runGsapReveals() {
    if (!gsapReady || !window.gsap || !window.ScrollTrigger || prefersReduced()) {
      setupFallbackReveals();
      return;
    }

    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    const p = intensityPreset(currentCfg.motionIntensity);

    // Clear previous ScrollTriggers created by us to prevent duplicate binds
    ST.getAll().forEach((tr) => tr.kill());

    // 1. Word-by-word heading reveals
    document.querySelectorAll('[data-split-words]').forEach((el) => {
      const words = splitWords(el);
      if (!words.length) return;
      const isHero = el.id === 'hero-title';

      if (isHero) {
        gsap.fromTo(
          words,
          { yPercent: 112, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: p.dur,
            stagger: p.stagger,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            delay: 0.08
          }
        );
      } else {
        gsap.fromTo(
          words,
          { yPercent: 108, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: p.dur,
            stagger: p.stagger,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 89%',
              once: true
            }
          }
        );
      }
    });

    // 2. Staggered Card Entrances
    const cards = Array.from(document.querySelectorAll('[data-reveal-card]'));
    gsap.set(cards, { opacity: 0, y: 26, scale: 0.985 });
    ST.batch(cards, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: p.cardDur,
          stagger: 0.075,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        });
      }
    });

    // Failsafe so no card can ever stay stuck invisible
    setTimeout(() => {
      document.querySelectorAll('[data-reveal-card]').forEach((c) => {
        const rect = c.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15 && getComputedStyle(c).opacity === '0') {
          gsap.to(c, { opacity: 1, y: 0, scale: 1, duration: 0.4, clearProps: 'transform,opacity' });
        }
      });
      document.querySelectorAll('.word-inner').forEach((w) => {
        const rect = w.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15 && getComputedStyle(w).opacity === '0') {
          gsap.to(w, { opacity: 1, yPercent: 0, duration: 0.35, clearProps: 'transform,opacity' });
        }
      });
    }, 1100);

    ST.refresh();
  }

  function animateDynamicCards(selector) {
    if (!gsapReady || !window.gsap || prefersReduced()) return;
    const els = document.querySelectorAll(selector);
    if (!els.length) return;
    window.gsap.fromTo(
      els,
      { opacity: 0, y: 18, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.48, stagger: 0.055, ease: 'power2.out', clearProps: 'transform,opacity' }
    );
  }

  function updateHeadingText(el, newText) {
    if (!el) return;
    el.dataset.rawText = String(newText || '');
    if (!gsapReady || prefersReduced()) {
      el.textContent = el.dataset.rawText;
      return;
    }
    const words = splitWords(el);
    window.gsap.fromTo(
      words,
      { yPercent: 90, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.55, stagger: 0.03, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function scrollTo(target, offset = -24) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { offset });
    } else {
      const y = el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: prefersReduced() ? 'auto' : 'smooth' });
    }
  }

  function lockScroll(locked) {
    if (lenis) {
      if (locked) lenis.stop();
      else lenis.start();
    }
    document.body.classList.toggle('modal-open', Boolean(locked));
  }

  function onScroll(cb) {
    if (typeof cb === 'function') scrollCallbacks.push(cb);
    // Also attach native scroll listener as backup when Lenis is disabled
    window.addEventListener(
      'scroll',
      () => {
        if (!lenis) cb({ scroll: window.scrollY, direction: 0 });
      },
      { passive: true }
    );
  }

  function init(appearanceCfg) {
    if (appearanceCfg) {
      currentCfg = {
        lenisEnabled: appearanceCfg.lenisEnabled !== false,
        motionIntensity: appearanceCfg.motionIntensity || 'balanced'
      };
    }

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      gsapReady = true;
    }

    initLenis();
    setupHoverSheen();
    runGsapReveals();
  }

  function reconfigure(appearanceCfg) {
    const prevLenis = currentCfg.lenisEnabled;
    const prevInt = currentCfg.motionIntensity;
    currentCfg = {
      lenisEnabled: appearanceCfg.lenisEnabled !== false,
      motionIntensity: appearanceCfg.motionIntensity || 'balanced'
    };
    if (prevLenis !== currentCfg.lenisEnabled || prevInt !== currentCfg.motionIntensity) {
      initLenis();
      if (gsapReady && window.ScrollTrigger) window.ScrollTrigger.refresh();
    }
  }

  function getStatus() {
    return {
      gsapLoaded: Boolean(window.gsap),
      scrollTriggerLoaded: Boolean(window.ScrollTrigger),
      lenisLoaded: Boolean(window.Lenis),
      lenisActive: Boolean(lenis)
    };
  }

  window.MotionEngine = {
    init,
    reconfigure,
    replay: runGsapReveals,
    animateDynamicCards,
    updateHeadingText,
    scrollTo,
    lockScroll,
    onScroll,
    getStatus
  };
})(window);
