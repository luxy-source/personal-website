/* SoundEngine — Varied Web Audio micro-foley for tactile Liquid Glass interactions */
(function (global) {
  "use strict";

  const PENTATONIC = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66]; // D5, E5, G5, A5, B5, D6

  let ctx = null;
  let noiseBuffer = null;
  let noteIndex = 0;
  let pack = "crystal";
  let volume = 0.65;
  let enabled = true;
  let lastHoverAt = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      noiseBuffer = createNoiseBuffer(ctx);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 0.25;
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    return buffer;
  }

  function configure(cfg) {
    if (!cfg) return;
    pack = cfg.pack || "crystal";
    enabled = cfg.enabled !== false && pack !== "off";
    volume = Math.max(0, Math.min(1, Number(cfg.volume ?? 65) / 100));
  }

  function jitter(base, ratio) {
    return base * (1 + (Math.random() * 2 - 1) * (ratio || 0.035));
  }

  function playTone(opts) {
    const ac = ensureContext();
    if (!ac || !enabled || volume <= 0.001) return;
    const now = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.endFreq), now + opts.dur);
    }
    const peak = Math.max(0.0001, (opts.gain || 0.14) * volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + (opts.attack || 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + opts.dur + 0.02);
  }

  function playClickNoise(freq, q, dur, amp) {
    const ac = ensureContext();
    if (!ac || !noiseBuffer || !enabled || volume <= 0.001) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(jitter(freq, 0.08), now);
    filter.Q.setValueAtTime(q, now);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, amp * volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  function play(kind, param) {
    if (!enabled || pack === "off" || volume <= 0.001) return;
    if (global.SiteStore && kind !== "hover") {
      global.SiteStore.bumpStat("sfxClicks");
    }

    if (kind === "hover") {
      const nowMs = performance.now();
      if (nowMs - lastHoverAt < 95) return;
      lastHoverAt = nowMs;
      if (pack === "crystal") {
        playTone({ freq: jitter(1480, 0.07), endFreq: 1720, dur: 0.045, gain: 0.018, type: "sine" });
      } else if (pack === "ceramic") {
        playClickNoise(2900, 5.5, 0.028, 0.025);
      }
      return;
    }

    /* Sound pack modifier: shifts pitch & timbre organically */
    const pitchMul = pack === "ceramic" ? 0.78 : pack === "analog" ? 0.6 : 1;
    const wave = pack === "analog" ? "triangle" : "sine";

    switch (kind) {
      case "nav": {
        /* Ascending liquid droplet glide by tab index */
        const idx = typeof param === "number" ? param : 0;
        const base = (360 + idx * 62) * pitchMul;
        if (pack === "crystal") {
          playTone({ freq: jitter(base, 0.02), endFreq: base * 1.48, dur: 0.13, gain: 0.11, type: "sine" });
          playTone({ freq: base * 2.2, endFreq: base * 1.9, dur: 0.09, delay: 0.015, gain: 0.032, type: "sine" });
        } else if (pack === "ceramic") {
          playClickNoise(1200 + idx * 240, 4.2, 0.06, 0.16);
          playTone({ freq: base * 1.2, endFreq: base * 0.9, dur: 0.075, gain: 0.07, type: "triangle" });
        } else {
          playTone({ freq: base * 0.9, endFreq: base * 0.68, dur: 0.08, gain: 0.09, type: "triangle" });
          playClickNoise(820 + idx * 90, 2.2, 0.04, 0.11);
        }
        break;
      }

      case "primary": {
        /* Rich tactile glass-marimba tap */
        const f = jitter(520 * pitchMul, 0.04);
        playTone({ freq: f, endFreq: f * 0.56, dur: 0.11, gain: 0.13, type: wave });
        playTone({ freq: f * 2.02, endFreq: f * 1.96, dur: 0.17, gain: 0.048, type: "sine" });
        playClickNoise(2200 * pitchMul, 3.0, 0.035, 0.09);
        break;
      }

      case "glass": {
        /* Crisp refractive light tap */
        const f = jitter(880 * pitchMul, 0.05);
        playTone({ freq: f, endFreq: f * 1.12, dur: 0.095, gain: 0.075, type: wave });
        playClickNoise(3200 * pitchMul, 4.8, 0.03, 0.07);
        break;
      }

      case "toggle": {
        /* Ceramic snap click */
        playClickNoise(pack === "analog" ? 1100 : 2500, 3.8, 0.045, 0.14);
        playTone({ freq: jitter(420 * pitchMul, 0.05), endFreq: 260 * pitchMul, dur: 0.065, gain: 0.07, type: "triangle" });
        break;
      }

      case "play": {
        /* Warm dual-tone engage swell */
        const isPause = param === "pause";
        const a = (isPause ? 523.25 : 392.0) * pitchMul;
        const b = (isPause ? 329.63 : 587.33) * pitchMul;
        playTone({ freq: a, endFreq: a * (isPause ? 0.96 : 1.02), dur: 0.16, gain: 0.09, type: wave });
        playTone({ freq: b, delay: 0.055, dur: 0.22, gain: 0.085, type: "sine" });
        break;
      }

      case "note": {
        /* Pentatonic glass harp cycling through chord notes */
        const idx = typeof param === "number" ? param % PENTATONIC.length : noteIndex++ % PENTATONIC.length;
        const f = PENTATONIC[idx] * pitchMul;
        playTone({ freq: f, dur: 0.42, gain: 0.1, type: "sine" });
        playTone({ freq: f * 2, dur: 0.22, gain: 0.028, type: "triangle" });
        break;
      }

      case "social": {
        /* Airy major-ninth whisper chime */
        const notes = [659.25, 830.61, 987.77].map((n) => n * pitchMul);
        notes.forEach((n, i) => {
          playTone({ freq: n, delay: i * 0.036, dur: 0.28, gain: 0.05, type: "sine" });
        });
        break;
      }

      case "save": {
        /* Double confirmation glass tick */
        playTone({ freq: 587.33 * pitchMul, dur: 0.11, gain: 0.085, type: "sine" });
        playTone({ freq: 880 * pitchMul, delay: 0.075, dur: 0.24, gain: 0.095, type: "sine" });
        break;
      }

      case "login": {
        /* Luminous F#maj7 crystalline chord unlock */
        [369.99, 466.16, 554.37, 698.46].forEach((n, i) => {
          playTone({ freq: n * pitchMul, delay: i * 0.048, dur: 0.48, gain: 0.06, type: "sine" });
        });
        break;
      }

      case "error": {
        /* Soft muted wooden double-knock (never harsh buzzer) */
        playTone({ freq: 185, endFreq: 132, dur: 0.09, gain: 0.14, type: "triangle" });
        playTone({ freq: 152, endFreq: 112, delay: 0.095, dur: 0.11, gain: 0.13, type: "triangle" });
        break;
      }

      default:
        playTone({ freq: jitter(640 * pitchMul, 0.05), endFreq: 480 * pitchMul, dur: 0.07, gain: 0.06, type: wave });
    }
  }

  function unlock() {
    ensureContext();
  }

  global.SoundEngine = { configure, play, unlock };
})(window);
