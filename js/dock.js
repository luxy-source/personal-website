/* =====================================================================
   dock.js — Combined Bottom Tab Bar + Floating Music Pill + Mini Sheet
   - Sliding liquid active indicator across tabs
   - Real-time synced Mini Player Pill & expandable Sheet
   - Smart compact mode on scroll down via Lenis
   ===================================================================== */

(function (window) {
  'use strict';

  const TAB_ORDER = ['home', 'about', 'music', 'social', 'admin'];
  let activeTab = 'home';
  let sheetOpen = false;
  let compactOnScroll = true;
  let lastScrollY = 0;

  const dockShell = document.getElementById('liquid-dock-shell');
  const indicator = document.getElementById('dock-indicator');
  const floatingPill = document.getElementById('floating-pill');
  const miniSheet = document.getElementById('mini-sheet');
  const pillTrigger = document.getElementById('pill-trigger');

  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

  function setActiveTab(name) {
    const idx = TAB_ORDER.indexOf(name);
    if (idx < 0) return;
    activeTab = name;
    document.querySelectorAll('.dock-tab').forEach((btn) => {
      const match = btn.dataset.dockTab === name;
      btn.classList.toggle('is-active', match);
      if (match) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (indicator) {
      indicator.style.transform = `translateX(${idx * 100}%)`;
    }
  }

  function setSheetOpen(open) {
    sheetOpen = Boolean(open);
    if (miniSheet) miniSheet.hidden = !sheetOpen;
    if (pillTrigger) pillTrigger.setAttribute('aria-expanded', String(sheetOpen));
    if (sheetOpen) renderSheetQueue(PlayerEngine.getState());
  }

  function renderCover(el, coverUrl) {
    if (!el) return;
    if (coverUrl) {
      el.innerHTML = `<img src="${coverUrl}" alt="Cover lagu" />`;
    } else {
      el.innerHTML =
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" style="color:var(--accent);opacity:0.9;"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>';
    }
  }

  function renderSheetQueue(state) {
    const queueEl = document.getElementById('sheet-queue');
    if (!queueEl) return;
    if (!state.tracks.length) {
      queueEl.innerHTML = '<div class="muted" style="font-size:0.8rem;text-align:center;padding:8px;">Daftar putar kosong.</div>';
      return;
    }
    queueEl.innerHTML = '';
    state.tracks.forEach((t, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-queue-item' + (i === state.currentIndex ? ' is-current' : '');
      const durText = t.source === 'ambient' ? 'LIVE' : (t.duration > 0 ? StorageDB.formatTime(t.duration) : '--:--');
      const badgeCls = t.source === 'file' ? 'is-file' : t.source === 'url' ? 'is-url' : '';
      btn.innerHTML = `
        <span class="source-badge ${badgeCls}" style="font-size:0.58rem;padding:1px 5px;">${t.source === 'file' ? 'FILE' : t.source === 'url' ? 'URL' : 'AMB'}</span>
        <span class="sheet-queue-title">${StorageDB.escapeHtml(t.title)}</span>
        <span class="sheet-queue-dur">${durText}</span>
      `;
      btn.addEventListener('click', () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        PlayerEngine.playTrackById(t.id);
      });
      queueEl.appendChild(btn);
    });
  }

  function syncPlayerUI(state) {
    if (!state) return;
    const t = state.track;
    const title = t ? t.title : 'Belum ada lagu';
    const artist = t ? t.artist : 'Unggah di Admin Studio';
    const srcLabel = t ? (t.source === 'file' ? 'FILE' : t.source === 'url' ? 'URL' : 'AMBIENT') : 'IDLE';

    // Floating Pill
    if (floatingPill) floatingPill.classList.toggle('is-playing', state.isPlaying);
    const pillTitle = document.getElementById('pill-title');
    const pillSub = document.getElementById('pill-sub');
    const pillPlay = document.getElementById('btn-pill-play');
    const pillProg = document.getElementById('pill-progress-fill');
    if (pillTitle) pillTitle.textContent = title;
    if (pillSub) pillSub.textContent = `${srcLabel} · ${state.isPlaying ? 'Sedang diputar' : artist}`;
    if (pillPlay) pillPlay.innerHTML = state.isPlaying ? ICON_PAUSE : ICON_PLAY;
    if (pillProg) pillProg.style.width = `${state.isUsingAmbient && state.isPlaying ? 100 : state.progressPct.toFixed(2)}%`;
    renderCover(document.getElementById('pill-cover'), state.coverUrl);

    // Mini Player Sheet
    const sheetTitle = document.getElementById('sheet-title');
    const sheetArtist = document.getElementById('sheet-artist-text');
    const sheetBadge = document.getElementById('sheet-source-badge');
    const sheetPlay = document.getElementById('btn-sheet-play');
    const sheetSeek = document.getElementById('sheet-seek');
    const sheetCur = document.getElementById('sheet-time-cur');
    const sheetDur = document.getElementById('sheet-time-dur');
    const sheetVol = document.getElementById('sheet-volume');
    const sheetShuf = document.getElementById('btn-sheet-shuffle');
    const sheetRep = document.getElementById('btn-sheet-repeat');

    if (sheetTitle) sheetTitle.textContent = title;
    if (sheetArtist) sheetArtist.textContent = artist;
    if (sheetBadge) {
      sheetBadge.textContent = srcLabel;
      sheetBadge.className = 'source-badge' + (t && t.source === 'file' ? ' is-file' : t && t.source === 'url' ? ' is-url' : '');
    }
    if (sheetPlay) sheetPlay.innerHTML = state.isPlaying ? ICON_PAUSE : ICON_PLAY;
    if (sheetSeek) {
      sheetSeek.disabled = state.isUsingAmbient || !state.duration;
      sheetSeek.value = state.isUsingAmbient ? 0 : state.progressPct.toFixed(2);
    }
    if (sheetCur) sheetCur.textContent = state.isUsingAmbient ? 'LIVE' : StorageDB.formatTime(state.currentTime);
    if (sheetDur) sheetDur.textContent = state.isUsingAmbient ? '∞' : (state.duration > 0 ? StorageDB.formatTime(state.duration) : '--:--');
    if (sheetVol && document.activeElement !== sheetVol) sheetVol.value = String(state.volume);
    if (sheetShuf) sheetShuf.classList.toggle('is-toggled', state.shuffle);
    if (sheetRep) {
      sheetRep.classList.toggle('is-toggled', state.repeatMode !== 'off');
      sheetRep.title = `Repeat: ${state.repeatMode}`;
    }
    renderCover(document.getElementById('sheet-art'), state.coverUrl);

    if (sheetOpen) renderSheetQueue(state);
  }

  function applyAppearance(appearance) {
    const mode = appearance.dockMode || 'combined';
    document.body.classList.toggle('dock-hide-pill', mode === 'tabs-only');
    document.body.classList.toggle('dock-hide-tabbar', mode === 'pill-only');
    compactOnScroll = appearance.dockCompactScroll !== false;
    if (!compactOnScroll && dockShell) dockShell.classList.remove('is-compact');
  }

  function init({ onTabClick }) {
    document.querySelectorAll('.dock-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.dockTab;
        if (window.SoundEngine) SoundEngine.playClick('nav');
        if (target !== 'admin') setActiveTab(target);
        if (onTabClick) onTabClick(target);
      });
    });

    if (pillTrigger) {
      pillTrigger.addEventListener('click', () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        setSheetOpen(!sheetOpen);
      });
    }

    document.getElementById('btn-sheet-close')?.addEventListener('click', () => setSheetOpen(false));
    document.getElementById('btn-pill-play')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.SoundEngine) SoundEngine.playClick('tap');
      PlayerEngine.togglePlay();
    });
    document.getElementById('btn-pill-next')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.SoundEngine) SoundEngine.playClick('tap');
      PlayerEngine.next();
    });

    document.getElementById('btn-sheet-play')?.addEventListener('click', () => PlayerEngine.togglePlay());
    document.getElementById('btn-sheet-prev')?.addEventListener('click', () => PlayerEngine.prev());
    document.getElementById('btn-sheet-next')?.addEventListener('click', () => PlayerEngine.next());
    document.getElementById('btn-sheet-shuffle')?.addEventListener('click', () => PlayerEngine.toggleShuffle());
    document.getElementById('btn-sheet-repeat')?.addEventListener('click', () => PlayerEngine.cycleRepeat());
    document.getElementById('sheet-seek')?.addEventListener('input', (e) => PlayerEngine.seekPercent(e.target.value));
    document.getElementById('sheet-volume')?.addEventListener('input', (e) => PlayerEngine.setVolume(e.target.value));
    document.getElementById('btn-sheet-open-music')?.addEventListener('click', () => {
      setSheetOpen(false);
      if (onTabClick) onTabClick('music');
    });

    // Close mini sheet on outside tap or Escape
    document.addEventListener('click', (e) => {
      if (!sheetOpen) return;
      if (!dockShell.contains(e.target)) setSheetOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sheetOpen) setSheetOpen(false);
    });

    // Subtle scroll compact micro-interaction synced with Lenis
    if (window.MotionEngine) {
      MotionEngine.onScroll((ev) => {
        if (!compactOnScroll || !dockShell || sheetOpen) return;
        const y = typeof ev.scroll === 'number' ? ev.scroll : window.scrollY;
        if (y > lastScrollY + 12 && y > 180) {
          dockShell.classList.add('is-compact');
        } else if (y < lastScrollY - 8 || y < 120) {
          dockShell.classList.remove('is-compact');
        }
        lastScrollY = y;
      });
    }

    window.addEventListener('player:state', (e) => syncPlayerUI(e.detail));
    syncPlayerUI(PlayerEngine.getState());
  }

  window.DockController = { init, setActiveTab, setSheetOpen, applyAppearance, syncPlayerUI };
})(window);
