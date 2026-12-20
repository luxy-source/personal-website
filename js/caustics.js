/* CausticsEngine — Living fluid liquid-glass refraction canvas + acoustic waveform ribbons */
(function (global) {
  "use strict";

  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let theme = "dusk";
  let motion = "expressive";
  let t = 0;
  let pointer = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35 };

  const ORBS = [
    { x: 0.18, y: 0.22, r: 0.44, vx: 0.00018, vy: 0.00013, ph: 0.0, role: "primary" },
    { x: 0.82, y: 0.26, r: 0.40, vx: -0.00014, vy: 0.00019, ph: 1.9, role: "secondary" },
    { x: 0.52, y: 0.84, r: 0.48, vx: 0.00012, vy: -0.00016, ph: 3.4, role: "warm" },
    { x: 0.72, y: 0.68, r: 0.30, vx: -0.00022, vy: -0.00011, ph: 4.8, role: "primary" }
  ];

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function hexToRgb(hex) {
    const clean = (hex || "#6ec4d9").replace("#", "");
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    if (Number.isNaN(num)) return [110, 196, 217];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function drawOrb(x, y, rad, rgb, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`);
    g.addColorStop(0.55, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.32})`);
    g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  function render() {
    if (!ctx) return;
    const isReduced = motion === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = isReduced ? 0 : motion === "subtle" ? 0.45 : 1;
    t += 0.008 * speed;

    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;

    const energy = global.Backsound ? global.Backsound.getEnergy() : 0;
    const accentHex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const accentRgb = hexToRgb(accentHex);

    ctx.clearRect(0, 0, width, height);

    const isFrost = theme === "frost";
    const baseAlpha = isFrost ? 0.32 : 0.24;
    const warmRgb = isFrost ? [226, 178, 128] : [220, 182, 134];
    const deepRgb = isFrost ? [146, 206, 222] : [28, 92, 118];

    ORBS.forEach((orb, idx) => {
      const ox = (orb.x + Math.sin(t + orb.ph) * 0.075 + (pointer.x - 0.5) * (0.045 + idx * 0.012)) * width;
      const oy = (orb.y + Math.cos(t * 0.85 + orb.ph) * 0.065 + (pointer.y - 0.5) * (0.04 + idx * 0.01)) * height;
      const rad = Math.max(width, height) * orb.r * (1 + energy * 0.14);
      const col = orb.role === "warm" ? warmRgb : orb.role === "secondary" ? deepRgb : accentRgb;
      const al = (orb.role === "warm" ? baseAlpha * 0.55 : baseAlpha) + energy * 0.06;
      drawOrb(ox, oy, rad, col, al);
    });

    /* Subtle drifting caustic refraction ribbons (unique glass-in-water look) */
    ctx.save();
    ctx.globalCompositeOperation = isFrost ? "multiply" : "screen";
    ctx.lineWidth = 1.2;
    const ribbons = 3;
    for (let r = 0; r < ribbons; r++) {
      ctx.beginPath();
      const baseY = height * (0.24 + r * 0.26);
      for (let x = -40; x <= width + 40; x += 48) {
        const nx = x / width;
        const wave =
          Math.sin(nx * 4.2 + t * 0.9 + r * 1.7) * (24 + energy * 30) +
          Math.cos(nx * 2.4 - t * 0.6 + pointer.x * 2) * 18;
        const y = baseY + wave + (pointer.y - 0.5) * (22 + r * 10);
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const strokeAlpha = isFrost ? 0.055 : 0.075;
      ctx.strokeStyle = `rgba(${accentRgb[0]},${accentRgb[1]},${accentRgb[2]},${strokeAlpha + energy * 0.05})`;
      ctx.stroke();
    }
    ctx.restore();

    /* Draw acoustic wave ribbons if visible */
    drawWaveCanvas("home-wave-canvas", accentRgb, energy);
    drawWaveCanvas("music-wave-canvas", accentRgb, energy);

    if (!isReduced) {
      rafId = requestAnimationFrame(render);
    }
  }

  function drawWaveCanvas(id, rgb, energy) {
    const el = document.getElementById(id);
    if (!el || el.offsetParent === null) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (el.width !== w * 2 || el.height !== h * 2) {
      el.width = w * 2;
      el.height = h * 2;
    }
    const c = el.getContext("2d");
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, w, h);

    const freqData = global.Backsound ? global.Backsound.getWaveData() : null;
    const midY = h / 2;

    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const px = (i / segs) * w;
        const norm = i / segs;
        const env = Math.sin(norm * Math.PI);
        let amp = (5 + energy * 18) * env;
        if (freqData) {
          const idx = Math.floor(norm * 24);
          amp = (3 + (freqData[idx] / 255) * (h * 0.44)) * (0.45 + env * 0.55);
        }
        const phase = t * (layer === 0 ? 3.2 : -2.3) + norm * (layer === 0 ? 9.2 : 6.4);
        const py = midY + Math.sin(phase) * amp;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.lineWidth = layer === 0 ? 1.9 : 1.1;
      c.strokeStyle = layer === 0
        ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.9)`
        : `rgba(255,255,255,0.38)`;
      c.stroke();
    }
  }

  function init(cfg) {
    canvas = document.getElementById("caustics-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    updateConfig(cfg);
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      pointer.tx = e.clientX / Math.max(1, window.innerWidth);
      pointer.ty = e.clientY / Math.max(1, window.innerHeight);
    }, { passive: true });
    render();
  }

  function updateConfig(cfg) {
    if (!cfg) return;
    theme = cfg.theme || "dusk";
    motion = cfg.motion || "expressive";
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (ctx) render();
  }

  global.CausticsEngine = { init, updateConfig };
})(window);
