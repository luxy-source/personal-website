/* BacksoundEngine — 4 generative offline ambient presets + MP3 URL + IndexedDB file upload */
(function (global) {
  "use strict";

  const PRESET_NAMES = {
    coastal: "Coastal Glass",
    rain: "Late Night Rain",
    lofi: "Sunlit Lo-Fi",
    horizon: "Minimalist Horizon"
  };

  let ctx = null;
  let masterGain = null;
  let analyser = null;
  let htmlAudio = null;
  let currentObjectUrl = null;
  let chordTimer = null;
  let activeNodes = [];
  let isPlaying = false;
  let isDucked = false;
  let config = {
    enabled: true,
    source: "preset",
    preset: "coastal",
    url: "",
    urlLabel: "Audio Kustom",
    uploadName: "",
    volume: 42,
    fadeSeconds: 1.4
  };
  let listeners = [];

  function onChange(fn) {
    listeners.push(fn);
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(getState()); } catch (_) {}
    });
  }

  function getLabel() {
    if (config.source === "upload" && config.uploadName) return config.uploadName.replace(/\.[^.]+$/, "");
    if (config.source === "url" && config.url) return config.urlLabel || "Audio Tautan";
    return PRESET_NAMES[config.preset] || "Coastal Glass";
  }

  function getState() {
    return { isPlaying, label: getLabel(), source: config.source, preset: config.preset, volume: config.volume, enabled: config.enabled };
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.85;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseLoop(ac, color) {
    const bufferSize = ac.sampleRate * 3;
    const buffer = ac.createBuffer(2, bufferSize, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (color === "brown") {
          last = (last + 0.02 * white) / 1.02;
          out[i] = last * 2.8;
        } else {
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          out[i] = (b0 + b1 + b2 + white * 0.015) * 0.65;
        }
      }
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  function stopPresetNodes() {
    if (chordTimer) {
      clearInterval(chordTimer);
      chordTimer = null;
    }
    activeNodes.forEach((n) => {
      try {
        if (n.stop) n.stop();
        if (n.disconnect) n.disconnect();
      } catch (_) {}
    });
    activeNodes = [];
  }

  function triggerPadChord(ac, notes, dur, gainAmt, wave, cutoff) {
    const now = ac.currentTime;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff || 900, now);
    filter.Q.setValueAtTime(0.8, now);
    filter.connect(masterGain);

    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = wave || "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i % 2 === 0 ? -1 : 1) * 3.5, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainAmt / notes.length, now + dur * 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  function startPreset(presetName) {
    const ac = ensureContext();
    if (!ac) return;
    stopPresetNodes();

    const chords = {
      coastal: [
        [146.83, 220.0, 277.18, 329.63, 369.99], // Dmaj9
        [123.47, 185.0, 246.94, 293.66, 369.99], // Bm7
        [196.0, 246.94, 293.66, 369.99],         // Gmaj7
        [164.81, 220.0, 277.18, 329.63]          // A/E
      ],
      rain: [
        [130.81, 196.0, 246.94, 293.66],
        [110.0, 164.81, 196.0, 246.94],
        [146.83, 220.0, 261.63, 329.63],
        [130.81, 196.0, 233.08, 293.66]
      ],
      lofi: [
        [174.61, 220.0, 261.63, 329.63],
        [164.81, 196.0, 246.94, 293.66],
        [146.83, 174.61, 220.0, 261.63],
        [130.81, 196.0, 246.94, 329.63]
      ],
      horizon: [
        [110.0, 164.81, 220.0, 329.63],
        [98.0, 146.83, 196.0, 293.66],
        [123.47, 185.0, 246.94, 369.99]
      ]
    };

    const set = chords[presetName] || chords.coastal;
    let step = 0;

    /* Ambient texture bed */
    if (presetName === "coastal" || presetName === "rain") {
      const noise = createNoiseLoop(ac, presetName === "coastal" ? "brown" : "pink");
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = presetName === "coastal" ? 420 : 1450;
      const g = ac.createGain();
      g.gain.value = presetName === "coastal" ? 0.14 : 0.1;

      if (presetName === "coastal") {
        const lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        lfo.frequency.value = 0.11;
        lfoGain.gain.value = 0.08;
        lfo.connect(lfoGain);
        lfoGain.connect(g.gain);
        lfo.start();
        activeNodes.push(lfo, lfoGain);
      }

      noise.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      noise.start();
      activeNodes.push(noise, filter, g);
    }

    if (presetName === "lofi") {
      const hiss = createNoiseLoop(ac, "pink");
      const hp = ac.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 1800;
      const hg = ac.createGain();
      hg.gain.value = 0.018;
      hiss.connect(hp);
      hp.connect(hg);
      hg.connect(masterGain);
      hiss.start();
      activeNodes.push(hiss, hp, hg);
    }

    const cycleMs = presetName === "horizon" ? 6800 : presetName === "lofi" ? 3600 : 5200;
    const wave = presetName === "lofi" ? "triangle" : "sine";
    const cutoff = presetName === "lofi" ? 720 : presetName === "horizon" ? 560 : 980;
    const gainAmt = presetName === "horizon" ? 0.16 : 0.19;

    const playStep = () => {
      if (!isPlaying || config.source !== "preset") return;
      triggerPadChord(ac, set[step % set.length], cycleMs / 1000 + 1.4, gainAmt, wave, cutoff);
      /* Occasional glass droplet sparkle in coastal/horizon */
      if ((presetName === "coastal" || presetName === "horizon") && Math.random() > 0.3) {
        const chord = set[step % set.length];
        const sparkle = chord[chord.length - 1] * 2;
        setTimeout(() => {
          if (isPlaying) triggerPadChord(ac, [sparkle], 2.2, 0.036, "sine", 2400);
        }, 1200 + Math.random() * 1400);
      }
      step++;
    };

    playStep();
    chordTimer = setInterval(playStep, cycleMs);
  }

  function stopHtmlAudio() {
    if (htmlAudio) {
      htmlAudio.pause();
      htmlAudio.src = "";
      htmlAudio = null;
    }
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  async function startExternalAudio() {
    stopPresetNodes();
    stopHtmlAudio();
    let srcUrl = "";
    if (config.source === "upload" && global.SiteStore) {
      const blob = await global.SiteStore.getMedia("backsound_audio");
      if (!blob) {
        throw new Error("File audio belum diunggah, beralih ke preset Coastal Glass.");
      }
      currentObjectUrl = URL.createObjectURL(blob);
      srcUrl = currentObjectUrl;
    } else if (config.source === "url" && config.url) {
      srcUrl = config.url;
    } else {
      throw new Error("Sumber audio eksternal kosong.");
    }
    htmlAudio = new Audio();
    htmlAudio.crossOrigin = "anonymous";
    htmlAudio.loop = true;
    htmlAudio.src = srcUrl;
    htmlAudio.volume = targetVolume();
    await htmlAudio.play();
  }

  function targetVolume() {
    const base = Math.max(0, Math.min(1, Number(config.volume ?? 42) / 100));
    return isDucked ? base * 0.25 : base;
  }

  function applyGain(instant) {
    const vol = targetVolume();
    if (masterGain && ctx) {
      const now = ctx.currentTime;
      const fade = instant ? 0.05 : Math.max(0.15, Number(config.fadeSeconds || 1.4));
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(isPlaying ? Math.max(0.0001, vol * 0.65) : 0.0001, now + fade);
    }
    if (htmlAudio) {
      htmlAudio.volume = isPlaying ? vol : 0;
    }
  }

  async function play() {
    if (!config.enabled) return false;
    isPlaying = true;
    if (config.source === "preset") {
      stopHtmlAudio();
      startPreset(config.preset);
      applyGain(false);
    } else {
      try {
        await startExternalAudio();
      } catch (err) {
        /* Fallback cleanly to preset if external URL/blob fails */
        config.source = "preset";
        startPreset(config.preset || "coastal");
        applyGain(false);
        if (global.AppToast) global.AppToast(err.message, "error");
      }
    }
    if (global.SiteStore) global.SiteStore.bumpStat("audioPlays");
    notify();
    return true;
  }

  function pause() {
    isPlaying = false;
    if (masterGain && ctx) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(() => {
        if (!isPlaying) stopPresetNodes();
      }, 390);
    } else {
      stopPresetNodes();
    }
    if (htmlAudio) {
      htmlAudio.pause();
    }
    notify();
  }

  function toggle() {
    if (isPlaying) {
      pause();
      return false;
    }
    play();
    return true;
  }

  function setVolume(pct) {
    config.volume = Math.max(0, Math.min(100, Number(pct)));
    applyGain(true);
    notify();
  }

  function setDuck(duck) {
    isDucked = Boolean(duck);
    applyGain(true);
  }

  function configure(nextCfg, restartIfPlaying) {
    const prevSource = config.source;
    const prevPreset = config.preset;
    const prevUrl = config.url;
    config = Object.assign({}, config, nextCfg || {});
    if (!config.enabled && isPlaying) {
      pause();
    } else if (
      isPlaying &&
      restartIfPlaying &&
      (prevSource !== config.source || prevPreset !== config.preset || prevUrl !== config.url)
    ) {
      play();
    } else {
      applyGain(true);
    }
    notify();
  }

  function switchPreset(presetName) {
    config.source = "preset";
    config.preset = presetName;
    if (isPlaying) {
      stopHtmlAudio();
      startPreset(presetName);
      applyGain(false);
    }
    notify();
  }

  function getEnergy() {
    if (!analyser || !isPlaying) return 0;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < 20; i++) sum += data[i];
    return sum / (20 * 255);
  }

  function getWaveData() {
    if (!analyser || !isPlaying) return null;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    return data;
  }

  global.Backsound = {
    PRESET_NAMES,
    configure,
    play,
    pause,
    toggle,
    setVolume,
    setDuck,
    switchPreset,
    getState,
    getEnergy,
    getWaveData,
    onChange
  };
})(window);
