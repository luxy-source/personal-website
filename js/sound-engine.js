/* =====================================================================
   sound-engine.js — Lightweight Web Audio UI Click SFX
   Packs: Liquid Crystal & Ceramic
   ===================================================================== */

(function (window) {
  'use strict';

  let ctx = null;
  let enabled = true;
  let pack = 'crystal';
  let volume = 0.35;

  function ensureContext() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function configure({ sfxEnabled, sfxPack, sfxVolume }) {
    if (typeof sfxEnabled === 'boolean') enabled = sfxEnabled;
    if (sfxPack === 'crystal' || sfxPack === 'ceramic') pack = sfxPack;
    if (typeof sfxVolume === 'number') volume = Math.max(0, Math.min(1, sfxVolume));
  }

  function playClick(kind = 'tap') {
    const c = ensureContext();
    if (!c || volume <= 0.005) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const gain = c.createGain();
    const filter = c.createBiquadFilter();

    if (pack === 'crystal') {
      const fBase = kind === 'nav' ? 780 : kind === 'toggle' ? 980 : 620;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fBase, now);
      osc.frequency.exponentialRampToValueAtTime(fBase * 1.38, now + 0.045);
      filter.type = 'highpass';
      filter.frequency.value = 380;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11 * volume, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else {
      // Ceramic soft knock
      const fBase = kind === 'nav' ? 420 : kind === 'toggle' ? 520 : 340;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(fBase, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.055);
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }
  }

  window.SoundEngine = { configure, playClick };
})(window);
