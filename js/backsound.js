/* =====================================================================
   backsound.js — Real-time Web Audio Ambient Synth + Custom Audio File
   Presets: Coastal Glass, Late Night Rain, Sunlit Lo-Fi, Minimalist Horizon
   Coordinates cleanly with PlayerEngine so audio never overlaps messily.
   ===================================================================== */

(function (window) {
  'use strict';

  const PRESETS = {
    coastal: { label: 'Coastal Glass', desc: 'Ombak tipis & pad kaca lembut' },
    rain: { label: 'Late Night Rain', desc: 'Hujan malam halus di balik jendela' },
    lofi: { label: 'Sunlit Lo-Fi', desc: 'Akord hangat lo-fi yang tenang' },
    horizon: { label: 'Minimalist Horizon', desc: 'Drone udara minimalis & lapang' }
  };

  let ctx = null;
  let masterGain = null;
  let activeNodes = [];
  let chordTimer = null;
  let customAudioEl = null;
  let customObjectUrl = null;

  let isPlaying = false;
  let pausedByPlayer = false;
  let currentPreset = 'coastal';
  let volume = 0.45;
  let sourceType = 'preset'; // preset | file | url
  let customUrl = '';
  let pauseOnPlayerPlay = true;

  function ensureCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function clearSynth() {
    if (chordTimer) {
      clearInterval(chordTimer);
      chordTimer = null;
    }
    activeNodes.forEach((n) => {
      try {
        if (typeof n.stop === 'function') n.stop();
        if (typeof n.disconnect === 'function') n.disconnect();
      } catch {
        /* ignore */
      }
    });
    activeNodes = [];
  }

  function stopCustomAudio() {
    if (customAudioEl) {
      customAudioEl.pause();
    }
  }

  function releaseCustomUrl() {
    if (customObjectUrl) {
      try { URL.revokeObjectURL(customObjectUrl); } catch { /* ignore */ }
      customObjectUrl = null;
    }
  }

  function makeNoiseBuffer(c, kind = 'pink', seconds = 3) {
    const len = c.sampleRate * seconds;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'brown') {
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 2.4;
      } else {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.06) * 0.45;
      }
    }
    return buf;
  }

  function playChordPad(c, freqs, gainLevel = 0.06, duration = 6.5) {
    const now = c.currentTime;
    const chordGain = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 820;

    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(gainLevel, now + 1.8);
    chordGain.gain.setValueAtTime(gainLevel, now + duration - 2.0);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    lp.connect(chordGain);
    chordGain.connect(masterGain);
    activeNodes.push(lp, chordGain);

    freqs.forEach((f, idx) => {
      const osc = c.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4.5;
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + duration + 0.08);
      activeNodes.push(osc);
    });
  }

  function startPresetSynth(presetKey) {
    const c = ensureCtx();
    if (!c) return false;
    clearSynth();

    if (presetKey === 'coastal') {
      const src = c.createBufferSource();
      src.buffer = makeNoiseBuffer(c, 'pink', 4);
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const nGain = c.createGain();
      nGain.gain.value = 0.22;
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(masterGain);
      src.start();
      lfo.start();
      activeNodes.push(src, filter, lfo, lfoGain, nGain);

      const chords = [
        [220, 261.63, 329.63, 392],
        [196, 246.94, 293.66, 392],
        [174.61, 220, 261.63, 329.63],
        [164.81, 246.94, 293.66, 392]
      ];
      let step = 0;
      playChordPad(c, chords[0], 0.045, 7);
      chordTimer = setInterval(() => {
        if (!isPlaying) return;
        step = (step + 1) % chords.length;
        playChordPad(c, chords[step], 0.045, 7);
      }, 6200);
    } else if (presetKey === 'rain') {
      const src = c.createBufferSource();
      src.buffer = makeNoiseBuffer(c, 'pink', 3);
      src.loop = true;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 520;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const g = c.createGain();
      g.gain.value = 0.3;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start();
      activeNodes.push(src, hp, lp, g);

      const base = c.createBufferSource();
      base.buffer = makeNoiseBuffer(c, 'brown', 3);
      base.loop = true;
      const bg = c.createGain();
      bg.gain.value = 0.14;
      base.connect(bg);
      bg.connect(masterGain);
      base.start();
      activeNodes.push(base, bg);
    } else if (presetKey === 'lofi') {
      const vinyl = c.createBufferSource();
      vinyl.buffer = makeNoiseBuffer(c, 'pink', 3);
      vinyl.loop = true;
      const vg = c.createGain();
      vg.gain.value = 0.05;
      const vlp = c.createBiquadFilter();
      vlp.type = 'highpass';
      vlp.frequency.value = 1400;
      vinyl.connect(vlp);
      vlp.connect(vg);
      vg.connect(masterGain);
      vinyl.start();
      activeNodes.push(vinyl, vlp, vg);

      const prog = [
        [196, 246.94, 293.66, 369.99], // Gmaj7
        [164.81, 196, 246.94, 293.66], // Em7
        [146.83, 220, 261.63, 329.63], // Dm9-ish
        [130.81, 196, 246.94, 329.63]  // Cmaj7
      ];
      let step = 0;
      playChordPad(c, prog[0], 0.07, 4.6);
      chordTimer = setInterval(() => {
        if (!isPlaying) return;
        step = (step + 1) % prog.length;
        playChordPad(c, prog[step], 0.07, 4.6);
      }, 4200);
    } else {
      // Minimalist Horizon
      const freqs = [110, 164.81, 220, 329.63];
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 540;
      const g = c.createGain();
      g.gain.value = 0.065;
      lp.connect(g);
      g.connect(masterGain);
      activeNodes.push(lp, g);
      freqs.forEach((f, i) => {
        const osc = c.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (i - 1.5) * 3;
        osc.connect(lp);
        osc.start();
        activeNodes.push(osc);
      });
    }
    return true;
  }

  async function ensureCustomAudioSource() {
    if (!customAudioEl) {
      customAudioEl = new Audio();
      customAudioEl.loop = true;
      customAudioEl.preload = 'auto';
    }
    customAudioEl.volume = volume;

    if (sourceType === 'file') {
      const rec = await StorageDB.getBacksoundBlob();
      if (!rec || !rec.blob) return false;
      releaseCustomUrl();
      customObjectUrl = URL.createObjectURL(rec.blob);
      customAudioEl.src = customObjectUrl;
      return true;
    }
    if (sourceType === 'url' && StorageDB.isSafeUrl(customUrl)) {
      customAudioEl.src = customUrl.trim();
      return true;
    }
    return false;
  }

  function emitState() {
    window.dispatchEvent(
      new CustomEvent('backsound:state', {
        detail: getState()
      })
    );
  }

  function getState() {
    const info = PRESETS[currentPreset] || PRESETS.coastal;
    return {
      isPlaying,
      preset: currentPreset,
      presetLabel: info.label,
      volume,
      sourceType,
      pausedByPlayer
    };
  }

  async function start(options = {}) {
    const mode = options.forcePreset || null;
    const usePreset = mode || (sourceType === 'preset' ? currentPreset : null);
    pausedByPlayer = false;

    if (options.onlySynth && mode) {
      currentPreset = mode;
      stopCustomAudio();
      isPlaying = true;
      startPresetSynth(mode);
      emitState();
      return true;
    }

    if (sourceType !== 'preset' && !mode) {
      clearSynth();
      const ok = await ensureCustomAudioSource();
      if (ok) {
        try {
          isPlaying = true;
          await customAudioEl.play();
          emitState();
          return true;
        } catch (err) {
          if (err && err.name !== 'AbortError') {
            isPlaying = false;
            emitState();
            return false;
          }
        }
      }
      // Graceful fallback to preset if custom file missing
      sourceType = 'preset';
    }

    stopCustomAudio();
    isPlaying = true;
    startPresetSynth(usePreset || currentPreset);
    emitState();
    return true;
  }

  function stop(fromCoordinator = false) {
    isPlaying = false;
    pausedByPlayer = Boolean(fromCoordinator);
    clearSynth();
    stopCustomAudio();
    emitState();
  }

  async function toggle() {
    if (isPlaying) {
      stop(false);
      return false;
    }
    return start();
  }

  function setPreset(key) {
    if (!PRESETS[key]) return;
    currentPreset = key;
    if (isPlaying && sourceType === 'preset') {
      startPresetSynth(key);
    }
    emitState();
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val)));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    }
    if (customAudioEl) customAudioEl.volume = volume;
    emitState();
  }

  function configure(cfgBs) {
    if (!cfgBs) return;
    if (cfgBs.preset && PRESETS[cfgBs.preset]) currentPreset = cfgBs.preset;
    if (typeof cfgBs.volume === 'number') setVolume(cfgBs.volume);
    if (cfgBs.sourceType) sourceType = cfgBs.sourceType;
    if (typeof cfgBs.customUrl === 'string') customUrl = cfgBs.customUrl;
    if (typeof cfgBs.pauseOnPlayerPlay === 'boolean') pauseOnPlayerPlay = cfgBs.pauseOnPlayerPlay;
    emitState();
  }

  function onPlayerStarted() {
    if (pauseOnPlayerPlay && isPlaying) {
      stop(true);
    }
  }

  window.addEventListener('beforeunload', () => {
    clearSynth();
    releaseCustomUrl();
  });

  window.BacksoundEngine = {
    PRESETS,
    configure,
    start,
    stop,
    toggle,
    setPreset,
    setVolume,
    getState,
    onPlayerStarted,
    releaseCustomUrl
  };
})(window);
