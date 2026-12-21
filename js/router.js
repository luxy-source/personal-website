/* =====================================================================
   router.js — Scroll-spy + Hash-aware Single Page Router
   Works cleanly with Lenis smooth scroll & Bottom Tab Bar indicator
   ===================================================================== */

(function (window) {
  'use strict';

  const SECTION_IDS = ['home', 'about', 'music', 'social'];
  let manualLockUntil = 0;

  function navigateTo(sectionId, updateHash = true) {
    if (!SECTION_IDS.includes(sectionId)) return;
    manualLockUntil = Date.now() + 850;
    if (window.DockController) DockController.setActiveTab(sectionId);
    const el = document.getElementById(sectionId);
    if (el && window.MotionEngine) {
      MotionEngine.scrollTo(el, sectionId === 'home' ? -90 : -68);
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    if (updateHash && history.replaceState) {
      history.replaceState(null, '', `#${sectionId}`);
    }
  }

  function setupScrollSpy() {
    const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    if (!('IntersectionObserver' in window) || !sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() < manualLockUntil) return;
        let best = null;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
          }
        });
        if (best && best.target && best.target.id) {
          const id = best.target.id;
          if (window.DockController) DockController.setActiveTab(id);
          if (history.replaceState && window.location.hash !== `#${id}`) {
            history.replaceState(null, '', `#${id}`);
          }
        }
      },
      { rootMargin: '-28% 0px -45% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    sections.forEach((s) => io.observe(s));
  }

  function init() {
    document.querySelectorAll('[data-nav-target]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const target = el.dataset.navTarget;
        if (SECTION_IDS.includes(target)) {
          e.preventDefault();
          if (window.SoundEngine) SoundEngine.playClick('nav');
          navigateTo(target, true);
        }
      });
    });

    setupScrollSpy();

    // Respect initial hash on page load
    const initial = (window.location.hash || '').replace('#', '').trim();
    if (SECTION_IDS.includes(initial) && initial !== 'home') {
      setTimeout(() => navigateTo(initial, false), 220);
    }
  }

  window.Router = { init, navigateTo };
})(window);
