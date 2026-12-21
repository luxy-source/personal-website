/* =====================================================================
   player.js — Unified Music Engine (Fixes ALL local-file audio bugs!)
   - Centralized AudioURLCache (prevents premature revoke & memory leaks)
   - Reads ArrayBuffer blobs from IndexedDB with inferred MIME types
   - Probes real audio duration + safe NaN/Infinity formatting guards
   - Safe async play() handling (ignores rapid-switch AbortError)
   - Coordinates with BacksoundEngine (zero messy double audio)
   - Full MediaSession API metadata & lock-screen controls (Android!)
   - Shuffle, Repeat (off | all | one), Queue management
   ===================================================================== */

(function (window) {
  'use strict';

  const audio = new Audio();
  audio.preload = 'metadata';
  // Do not set crossOrigin='anonymous' so non-CORS external audio URLs still play cleanly

  const urlCache = new Map(); // trackId -> objectURL
  const coverCache = new Map(); // trackId -> dataURL

  let tracks = [];
  let currentIndex = 0;
  let isPlaying = false;
  let isUsingAmbient = false;
  let shuffle = false;
  let repeatMode = 'all'; // off | all | one
  let volume = 0.72;
  let playAttemptToken = 0;

  audio.volume = volume;

  function emit() {
    window.dispatchEvent(new CustomEvent('player:state', { detail: getState() }));
  }

  function getCurrentTrack() {
    if (!tracks.length) return null;
    if (currentIndex < 0 || currentIndex >= tracks.length) currentIndex = 0;
    return tracks[currentIndex];
  }

  function getState() {
    const cur = getCurrentTrack();
    const rawDur = isUsingAmbient ? 0 : (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (cur && Number.isFinite(cur.duration) ? cur.duration : 0));
    const curTime = isUsingAmbient ? 0 : (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    return {
      tracks,
      currentIndex,
      track: cur,
      coverUrl: cur ? (coverCache.get(cur.id) || '') : '',
      isPlaying,
      isUsingAmbient,
      shuffle,
      repeatMode,
      volume,
      currentTime: curTime,
      duration: rawDur,
      progressPct: rawDur > 0 ? Math.max(0, Math.min(100, (curTime / rawDur) * 100)) : 0
    };
  }

  async function resolveTrackUrl(track) {
    if (!track) return null;
    if (track.source === 'url') {
      return StorageDB.isSafeUrl(track.url) ? track.url.trim() : null;
    }
    if (track.source === 'file') {
      if (urlCache.has(track.id)) {
        return urlCache.get(track.id);
      }
      const blob = await StorageDB.getAudioBlob(track.id);
      if (!blob) return null;
      const objUrl = URL.createObjectURL(blob);
      urlCache.set(track.id, objUrl);
      return objUrl;
    }
    return null;
  }

  function revokeTrackCache(trackId) {
    if (urlCache.has(trackId)) {
      try { URL.revokeObjectURL(urlCache.get(trackId)); } catch { /* ignore */ }
      urlCache.delete(trackId);
    }
    coverCache.delete(trackId);
  }

  async function preloadCovers() {
    for (const t of tracks) {
      if (t.hasCover && !coverCache.has(t.id)) {
        const dataUrl = await StorageDB.getCoverImage(t.id).catch(() => null);
        if (dataUrl) coverCache.set(t.id, dataUrl);
      }
    }
    emit();
  }

  /* Reliable duration probe used right after uploading local files */
  function probeAudioDuration(file) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (probeUrl) {
          try { URL.revokeObjectURL(probeUrl); } catch { /* ignore */ }
        }
        resolve(Number.isFinite(val) && val > 0 ? val : 0);
      };
      const timer = setTimeout(() => done(0), 3500);
      let probeUrl = '';
      try {
        const blob = new Blob([file], { type: StorageDB.inferAudioMime(file.name, file.type) });
        probeUrl = URL.createObjectURL(blob);
        const el = new Audio();
        el.preload = 'metadata';
        el.onloadedmetadata = () => {
          if (el.duration === Infinity) {
            el.currentTime = 1e7;
            el.ontimeupdate = () => {
              el.ontimeupdate = null;
              done(el.duration);
            };
          } else {
            done(el.duration);
          }
        };
        el.onerror = () => done(0);
        el.src = probeUrl;
      } catch {
        done(0);
      }
    });
  }

  function updateMediaSession(track) {
    if (!('mediaSession' in navigator) || !track) return;
    try {
      const artUrl = coverCache.get(track.id);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title || 'Unknown Title',
        artist: track.artist || 'Belief Studio',
        album: track.album || 'Liquid Glass Player',
        artwork: artUrl ? [{ src: artUrl, sizes: '256x256', type: 'image/webp' }] : []
      });
      navigator.mediaSession.setActionHandler('play', () => play());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => prev());
      navigator.mediaSession.setActionHandler('nexttrack', () => next());
    } catch {
      /* ignore unsupported actions */
    }
  }

  async function setTracks(nextTracks) {
    const prevTrack = getCurrentTrack();
    const prevId = prevTrack ? prevTrack.id : null;
    tracks = Array.isArray(nextTracks) ? [...nextTracks] : [];

    // Cleanup object URLs for deleted tracks
    const aliveIds = new Set(tracks.map((t) => t.id));
    for (const cachedId of Array.from(urlCache.keys())) {
      if (!aliveIds.has(cachedId)) revokeTrackCache(cachedId);
    }

    if (prevId) {
      const idx = tracks.findIndex((t) => t.id === prevId);
      if (idx >= 0) {
        currentIndex = idx;
      } else {
        currentIndex = 0;
        if (isPlaying) stop();
      }
    } else if (tracks.length) {
      // Default to first uploaded file if present so user sees their own songs first!
      const fileIdx = tracks.findIndex((t) => t.source === 'file');
      currentIndex = fileIdx >= 0 ? fileIdx : 0;
    }

    await preloadCovers();
    emit();
  }

  async function loadAndPlay(index, autoPlay = true) {
    if (!tracks.length) return false;
    const token = ++playAttemptToken;
    currentIndex = ((index % tracks.length) + tracks.length) % tracks.length;
    const track = tracks[currentIndex];
    if (!track) return false;

    if (track.source === 'ambient') {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      isUsingAmbient = true;
      if (autoPlay && window.BacksoundEngine) {
        await BacksoundEngine.start({ forcePreset: track.presetKey || 'coastal', onlySynth: true });
        if (token !== playAttemptToken) return false;
        isPlaying = true;
        updateMediaSession(track);
      } else {
        isPlaying = false;
      }
      emit();
      return true;
    }

    // Switching to File / URL track
    isUsingAmbient = false;
    if (window.BacksoundEngine) BacksoundEngine.onPlayerStarted();

    const url = await resolveTrackUrl(track);
    if (token !== playAttemptToken) return false;
    if (!url) {
      isPlaying = false;
      if (window.showToast) showToast(`File audio "${track.title}" tidak ditemukan. Coba repair di Admin Studio.`, 'error');
      emit();
      return false;
    }

    if (audio.src !== url) {
      audio.src = url;
      audio.load();
    }
    audio.volume = volume;

    if (!autoPlay) {
      isPlaying = false;
      emit();
      return true;
    }

    try {
      await audio.play();
      if (token !== playAttemptToken) return false;
      isPlaying = true;
      updateMediaSession(track);
      emit();
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      isPlaying = false;
      if (err && err.name === 'NotAllowedError') {
        if (window.showToast) showToast('Ketuk tombol Play sekali lagi untuk mengizinkan audio di browser.', 'warn');
      } else {
        if (window.showToast) showToast(`Gagal memutar "${track.title}" (format tidak didukung browser).`, 'error');
      }
      emit();
      return false;
    }
  }

  async function play() {
    const cur = getCurrentTrack();
    if (!cur) return false;
    if (cur.source === 'ambient') {
      return loadAndPlay(currentIndex, true);
    }
    if (!audio.src || isUsingAmbient) {
      return loadAndPlay(currentIndex, true);
    }
    if (window.BacksoundEngine) BacksoundEngine.onPlayerStarted();
    try {
      await audio.play();
      isPlaying = true;
      updateMediaSession(cur);
      emit();
      return true;
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        return loadAndPlay(currentIndex, true);
      }
      return false;
    }
  }

  function pause() {
    playAttemptToken++;
    if (isUsingAmbient && window.BacksoundEngine) {
      BacksoundEngine.stop(false);
    } else {
      audio.pause();
    }
    isPlaying = false;
    emit();
  }

  function stop() {
    playAttemptToken++;
    if (isUsingAmbient && window.BacksoundEngine) BacksoundEngine.stop(false);
    audio.pause();
    try { audio.currentTime = 0; } catch { /* ignore */ }
    isPlaying = false;
    emit();
  }

  async function togglePlay() {
    if (isPlaying) {
      pause();
      return false;
    }
    return play();
  }

  async function playTrackById(id) {
    const idx = tracks.findIndex((t) => t.id === id);
    if (idx < 0) return false;
    if (idx === currentIndex && isPlaying) {
      pause();
      return false;
    }
    return loadAndPlay(idx, true);
  }

  function nextIndex() {
    if (tracks.length <= 1) return 0;
    if (shuffle) {
      let candidate = currentIndex;
      while (candidate === currentIndex) {
        candidate = Math.floor(Math.random() * tracks.length);
      }
      return candidate;
    }
    if (currentIndex + 1 < tracks.length) return currentIndex + 1;
    return repeatMode === 'all' ? 0 : -1;
  }

  async function next() {
    if (!tracks.length) return;
    const nxt = nextIndex();
    if (nxt < 0) {
      stop();
      return;
    }
    await loadAndPlay(nxt, true);
  }

  async function prev() {
    if (!tracks.length) return;
    if (!isUsingAmbient && audio.currentTime > 3.5) {
      audio.currentTime = 0;
      emit();
      return;
    }
    const target = (currentIndex - 1 + tracks.length) % tracks.length;
    await loadAndPlay(target, true);
  }

  function seekPercent(pct) {
    if (isUsingAmbient) return;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    if (dur > 0 && audio.readyState >= 1) {
      audio.currentTime = (Math.max(0, Math.min(100, Number(pct))) / 100) * dur;
      emit();
    }
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val)));
    audio.volume = volume;
    emit();
  }

  function toggleShuffle() {
    shuffle = !shuffle;
    emit();
    return shuffle;
  }

  function cycleRepeat() {
    const order = ['off', 'all', 'one'];
    repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
    emit();
    return repeatMode;
  }

  function setCoverCache(trackId, dataUrl) {
    if (dataUrl) coverCache.set(trackId, dataUrl);
    else coverCache.delete(trackId);
    emit();
  }

  function getCoverUrl(trackId) {
    return coverCache.get(trackId) || '';
  }

  /* Audio DOM events */
  audio.addEventListener('timeupdate', () => emit());
  audio.addEventListener('durationchange', () => {
    const cur = getCurrentTrack();
    if (cur && cur.source === 'file' && Number.isFinite(audio.duration) && audio.duration > 0 && Math.abs((cur.duration || 0) - audio.duration) > 1.5) {
      cur.duration = audio.duration;
      window.dispatchEvent(new CustomEvent('player:duration-discovered', { detail: { id: cur.id, duration: audio.duration } }));
    }
    emit();
  });
  audio.addEventListener('ended', async () => {
    if (repeatMode === 'one') {
      audio.currentTime = 0;
      await play();
      return;
    }
    await next();
  });
  audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;
    isPlaying = false;
    emit();
  });

  /* Sync back if user stops Backsound directly while an ambient track was active */
  window.addEventListener('backsound:state', (e) => {
    if (isUsingAmbient && isPlaying && e.detail && !e.detail.isPlaying) {
      isPlaying = false;
      emit();
    }
  });

  window.addEventListener('beforeunload', () => {
    for (const u of urlCache.values()) {
      try { URL.revokeObjectURL(u); } catch { /* ignore */ }
    }
    urlCache.clear();
  });

  window.PlayerEngine = {
    setTracks,
    loadAndPlay,
    play,
    pause,
    stop,
    togglePlay,
    playTrackById,
    next,
    prev,
    seekPercent,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    probeAudioDuration,
    revokeTrackCache,
    setCoverCache,
    getCoverUrl,
    getState
  };
})(window);
