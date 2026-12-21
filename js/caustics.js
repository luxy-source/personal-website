/* =====================================================================
   caustics.js — DPR-aware Liquid Caustics Light Refraction Canvas
   Reacts to Dusk/Frost theme & honors prefers-reduced-motion
   ===================================================================== */

(function (window) {
  'use strict';

  const canvas = document.getElementById('caustics-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });

  let width = 0;
  let height = 0;
  let rafId = null;
  let theme = 'dusk';
  let intensity = 0.65;
  let t = 0;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const orbs = [
    { x: 0.18, y: 0.24, r: 0.34, vx: 0.00024, vy: 0.00018, phase: 0.0 },
    { x: 0.78, y: 0.28, r: 0.38, vx: -0.00021, vy: 0.00022, phase: 1.7 },
    { x: 0.45, y: 0.76, r: 0.42, vx: 0.00016, vy: -0.00019, phase: 3.1 },
    { x: 0.85, y: 0.80, r: 0.28, vx: -0.00025, vy: -0.00014, phase: 4.5 }
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) drawFrame(0);
  }

  function paletteFor(th) {
    if (th === 'frost') {
      return [
        'rgba(104, 178, 202, 0.34)',
        'rgba(164, 212, 228, 0.36)',
        'rgba(78, 152, 178, 0.24)',
        'rgba(255, 255, 255, 0.50)'
      ];
    }
    return [
      'rgba(48, 162, 192, 0.28)',
      'rgba(24, 108, 140, 0.34)',
      'rgba(127, 216, 232, 0.17)',
      'rgba(18, 76, 102, 0.28)'
    ];
  }

  function drawFrame(time) {
    ctx.clearRect(0, 0, width, height);
    if (intensity <= 0.01) return;

    const colors = paletteFor(theme);
    ctx.globalCompositeOperation = theme === 'frost' ? 'source-over' : 'screen';

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const cx = (o.x + Math.sin(time * o.vx * 18 + o.phase) * 0.14) * width;
      const cy = (o.y + Math.cos(time * o.vy * 18 + o.phase * 0.8) * 0.12) * height;
      const rad = o.r * Math.min(width, height) * (1 + Math.sin(time * 0.00055 + o.phase) * 0.08);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, colors[i % colors.length]);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft liquid caustic ribbon
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = theme === 'frost' ? 'rgba(255,255,255,0.28)' : 'rgba(127,216,232,0.08)';
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      const baseY = height * (0.28 + j * 0.42);
      for (let x = -20; x <= width + 20; x += 28) {
        const y =
          baseY +
          Math.sin(x * 0.0042 + time * 0.0007 + j * 2.1) * 34 +
          Math.cos(x * 0.0081 - time * 0.0005) * 16;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function tick() {
    t += 16;
    drawFrame(t);
    rafId = window.requestAnimationFrame(tick);
  }

  function configure({ nextTheme, nextIntensity }) {
    if (nextTheme === 'dusk' || nextTheme === 'frost') theme = nextTheme;
    if (typeof nextIntensity === 'number') {
      intensity = Math.max(0, Math.min(1, nextIntensity));
      document.documentElement.style.setProperty('--caustics-alpha', String(intensity));
    }
    if (reduced) drawFrame(0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  if (!reduced) {
    rafId = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });
  }

  window.CausticsEngine = { configure };
})(window);
