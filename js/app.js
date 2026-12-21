/* =====================================================================
   app.js — Main Bootstrap & Live UI Hydration
   Awaits IndexedDB ready BEFORE hydrating music player so uploaded files
   never disappear on page reload.
   ===================================================================== */

(function () {
  'use strict';

  const esc = StorageDB.escapeHtml;
  let cfg = StorageDB.loadConfig();
  let libraryFilter = 'all';

  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

  const SOCIAL_ICONS = {
    discord: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    spotify: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.59 14.42a.62.62 0 0 1-.86.2c-2.36-1.44-5.32-1.77-8.82-.97a.62.62 0 1 1-.28-1.22c3.82-.87 7.1-.5 9.76 1.13.29.18.38.57.2.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.7-1.66-6.82-2.14-10.01-1.17a.78.78 0 1 1-.46-1.49c3.64-1.11 8.17-.57 11.28 1.34.37.22.49.7.26 1.06zm.11-2.83C14.68 8.95 9.33 8.77 6.23 9.71a.94.94 0 0 1-.54-1.79c3.56-1.08 9.48-.87 13.22 1.35a.94.94 0 1 1-.99 1.6z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.76a8.18 8.18 0 0 0 4.76 1.52V6.84a4.83 4.83 0 0 1-1-.15z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.42.36.79 1.06.79 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };

  window.showToast = function (message, kind = 'good') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast is-${kind}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 260);
    }, 3400);
  };

  function applyThemeAndVisuals() {
    const ap = cfg.appearance;
    const root = document.documentElement;
    root.dataset.theme = ap.theme === 'frost' ? 'frost' : 'dusk';
    root.style.setProperty('--glass-blur', `${ap.blur}px`);
    root.style.setProperty('--glass-alpha', String(ap.alpha));

    const metaColor = document.getElementById('meta-theme-color');
    if (metaColor) metaColor.setAttribute('content', ap.theme === 'frost' ? '#e4eef2' : '#0c1922');

    if (window.CausticsEngine) CausticsEngine.configure({ nextTheme: ap.theme, nextIntensity: ap.caustics });
    if (window.SoundEngine) SoundEngine.configure(ap);
    if (window.DockController) DockController.applyAppearance(ap);
    if (window.MotionEngine) MotionEngine.reconfigure(ap);

    const statTheme = document.getElementById('stat-theme');
    if (statTheme) statTheme.textContent = ap.theme === 'frost' ? 'Frost' : 'Dusk';

    const sfxBtn = document.getElementById('btn-sfx-toggle');
    if (sfxBtn) {
      sfxBtn.style.opacity = ap.sfxEnabled ? '1' : '0.45';
      sfxBtn.setAttribute('aria-pressed', String(ap.sfxEnabled));
    }
  }

  function renderProfileAndNotes() {
    const p = cfg.profile;
    document.getElementById('brand-name').textContent = p.brand || 'Belief';
    document.getElementById('hero-status-text').textContent = p.statusText || '';
    document.getElementById('hero-location').textContent = p.location || '';
    document.getElementById('hero-tagline').textContent = p.heroTagline || '';
    document.getElementById('about-meta-name').textContent = p.name || '';
    document.getElementById('about-meta-location').textContent = p.location || '';
    document.getElementById('about-meta-role').textContent = p.role || '';
    document.getElementById('about-meta-focus').textContent = p.focus || '';
    document.getElementById('footer-text').textContent = p.footerText || '';

    const updateH = (id, text) => {
      const el = document.getElementById(id);
      if (!el) return;
      const curRaw = el.dataset.rawText || el.textContent.trim();
      if (curRaw !== text) {
        if (window.MotionEngine) MotionEngine.updateHeadingText(el, text);
        else el.textContent = text;
      }
    };
    updateH('hero-title', p.heroTitle);
    updateH('about-heading', p.aboutHeading);
    updateH('music-heading', p.musicHeading);
    updateH('social-heading', p.socialHeading);

    const bioWrap = document.getElementById('about-bio-body');
    if (bioWrap) {
      const paras = String(p.aboutBio || '').split(/\n{2,}/).filter(Boolean);
      bioWrap.innerHTML = paras.map((t) => `<p>${esc(t).replace(/\n/g, '<br/>')}</p>`).join('');
    }

    const notesGrid = document.getElementById('home-notes-grid');
    if (notesGrid) {
      notesGrid.innerHTML = (cfg.notes || []).map((n) => `
        <article class="glass-card is-interactive note-card" data-reveal-card>
          <span class="note-date">${esc(n.date)}</span>
          <h3 class="note-title">${esc(n.title)}</h3>
          <p class="note-body">${esc(n.body)}</p>
        </article>
      `).join('');
    }
  }

  function renderBacksoundPresets(state) {
    const row = document.getElementById('hero-preset-row');
    if (!row) return;
    const bs = state || BacksoundEngine.getState();
    row.innerHTML = '';
    Object.entries(BacksoundEngine.PRESETS).forEach(([key, info]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill' + (bs.preset === key ? ' is-active' : '');
      btn.textContent = info.label;
      btn.addEventListener('click', () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        cfg.backsound.preset = key;
        cfg.backsound.sourceType = 'preset';
        StorageDB.saveConfig(cfg);
        BacksoundEngine.configure(cfg.backsound);
        BacksoundEngine.setPreset(key);
        if (!BacksoundEngine.getState().isPlaying) BacksoundEngine.start({ forcePreset: key, onlySynth: true });
      });
      row.appendChild(btn);
    });

    const card = document.getElementById('sound-card');
    const stText = document.getElementById('sound-card-status');
    const toggleBtn = document.getElementById('btn-backsound-toggle');
    if (card) card.classList.toggle('is-active', bs.isPlaying);
    if (stText) {
      stText.textContent = bs.isPlaying
        ? `${bs.sourceType === 'file' ? 'File Khusus' : bs.presetLabel} · Aktif`
        : `${bs.sourceType === 'file' ? 'File Khusus' : bs.presetLabel} · Siap`;
    }
    if (toggleBtn) {
      toggleBtn.textContent = bs.isPlaying ? 'Jeda' : 'Mulai';
      toggleBtn.setAttribute('aria-pressed', String(bs.isPlaying));
    }
  }

  function renderMusicSection(playerState) {
    const st = playerState || PlayerEngine.getState();
    const cur = st.track;

    document.getElementById('stat-minutes').textContent = cfg.music.minutesListened || '0';
    document.getElementById('stat-tracks').textContent = String((cfg.music.tracks || []).length);
    document.getElementById('highlight-minutes').textContent = cfg.music.minutesListened || '0';
    document.getElementById('highlight-artist-rank').textContent = cfg.music.highlightArtistRank || '';
    document.getElementById('highlight-artist-name').textContent = cfg.music.highlightArtistName || '';
    document.getElementById('highlight-song-rank').textContent = cfg.music.highlightSongRank || '';
    document.getElementById('highlight-song-name').textContent = cfg.music.highlightSongName || '';

    // Main Deck
    const srcLabel = cur ? (cur.source === 'file' ? 'File Lokal' : cur.source === 'url' ? 'URL' : 'Ambient') : 'Kosong';
    const badge = document.getElementById('deck-source-badge');
    if (badge) {
      badge.textContent = srcLabel;
      badge.className = 'source-badge' + (cur && cur.source === 'file' ? ' is-file' : cur && cur.source === 'url' ? ' is-url' : '');
    }
    document.getElementById('deck-title').textContent = cur ? cur.title : 'Belum ada trek';
    document.getElementById('deck-artist').textContent = cur ? cur.artist : 'Tambahkan file lagu di Admin Studio';
    document.getElementById('deck-status-label').textContent = st.isPlaying ? 'Sedang diputar' : 'Siap diputar';
    document.getElementById('btn-deck-play').innerHTML = st.isPlaying ? ICON_PAUSE : ICON_PLAY;

    const artEl = document.getElementById('deck-art');
    if (artEl) {
      artEl.innerHTML = st.coverUrl
        ? `<img src="${st.coverUrl}" alt="Cover ${esc(cur ? cur.title : 'lagu')}" />`
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>';
    }

    const seek = document.getElementById('deck-seek');
    if (seek) {
      seek.disabled = st.isUsingAmbient || !st.duration;
      seek.value = st.isUsingAmbient ? 0 : st.progressPct.toFixed(2);
    }
    document.getElementById('deck-time-cur').textContent = st.isUsingAmbient ? 'LIVE' : StorageDB.formatTime(st.currentTime);
    document.getElementById('deck-time-dur').textContent = st.isUsingAmbient ? '∞' : (st.duration > 0 ? StorageDB.formatTime(st.duration) : '--:--');

    const vol = document.getElementById('deck-volume');
    if (vol && document.activeElement !== vol) vol.value = String(st.volume);

    document.getElementById('btn-deck-shuffle')?.classList.toggle('is-toggled', st.shuffle);
    const repBtn = document.getElementById('btn-deck-repeat');
    if (repBtn) {
      repBtn.classList.toggle('is-toggled', st.repeatMode !== 'off');
      repBtn.title = `Repeat: ${st.repeatMode}`;
    }

    // Tracklist
    const listEl = document.getElementById('track-list');
    if (listEl) {
      const items = (cfg.music.tracks || []).filter((t) => libraryFilter === 'all' || t.source === libraryFilter);
      if (!items.length) {
        listEl.innerHTML = `<div class="empty-state">Belum ada lagu di kategori <strong>${esc(libraryFilter)}</strong>. Klik <strong>Tambah File</strong> untuk mengunggah MP3/M4A/WAV/OGG/FLAC.</div>`;
      } else {
        listEl.innerHTML = '';
        items.forEach((t, idx) => {
          const isCur = cur && cur.id === t.id;
          const cover = PlayerEngine.getCoverUrl(t.id);
          const badgeCls = t.source === 'file' ? 'is-file' : t.source === 'url' ? 'is-url' : '';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'track-row' + (isCur ? ' is-current' : '');
          btn.innerHTML = `
            <span class="track-thumb">${cover ? `<img src="${cover}" alt="" />` : String(idx + 1).padStart(2, '0')}</span>
            <span class="track-text">
              <span class="track-title" style="display:block;">${esc(t.title)}</span>
              <span class="track-sub">
                <span class="source-badge ${badgeCls}" style="font-size:0.56rem;padding:1px 5px;">${t.source === 'file' ? 'FILE' : t.source === 'url' ? 'URL' : 'AMB'}</span>
                <span>${esc(t.artist)}</span>
              </span>
            </span>
            <span class="track-dur">${t.source === 'ambient' ? 'LIVE' : (t.duration > 0 ? StorageDB.formatTime(t.duration) : '--:--')}</span>
          `;
          btn.addEventListener('click', () => {
            if (window.SoundEngine) SoundEngine.playClick('tap');
            PlayerEngine.playTrackById(t.id);
          });
          listEl.appendChild(btn);
        });
      }
    }
  }

  function renderSpotify() {
    if (!window.SpotifyManager) return;
    SpotifyManager.renderWidget({
      tabsEl: document.getElementById('spotify-tabs'),
      wrapEl: document.getElementById('spotify-frame-wrap'),
      cfg,
      onSelect: (id) => {
        cfg.music.activeSpotifyId = id;
        StorageDB.saveConfig(cfg);
      }
    });
  }

  function renderSocials() {
    const grid = document.getElementById('social-grid');
    if (!grid) return;
    const active = (cfg.socials || []).filter((s) => s.enabled);
    document.getElementById('stat-socials').textContent = String(active.length);

    if (!active.length) {
      grid.innerHTML = '<div class="empty-state">Belum ada tautan sosial aktif.</div>';
      return;
    }

    grid.innerHTML = '';
    active.forEach((s) => {
      const card = document.createElement('article');
      card.className = 'glass-card is-interactive social-card';
      card.setAttribute('data-reveal-card', '');
      const icon = SOCIAL_ICONS[s.platform] || SOCIAL_ICONS.link;
      const safeHref = StorageDB.isSafeUrl(s.url) ? s.url : '';

      card.innerHTML = `
        <div class="social-top">
          <span class="social-icon">${icon}</span>
          <span class="source-badge">${esc(s.platform || 'link')}</span>
        </div>
        <div>
          <div class="social-name">${esc(s.name)}</div>
          <div class="social-handle">${esc(s.handle || '')}</div>
        </div>
        <div class="social-actions">
          ${safeHref ? `<a class="btn btn-sm btn-primary" href="${esc(safeHref)}" ${safeHref.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'}>Buka</a>` : ''}
          ${s.handle ? `<button type="button" class="btn btn-sm js-copy-handle">Salin</button>` : ''}
        </div>
      `;
      card.querySelector('.js-copy-handle')?.addEventListener('click', async () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        try {
          await navigator.clipboard.writeText(s.handle);
          showToast(`"${s.handle}" disalin!`);
        } catch {
          showToast(`Salin manual: ${s.handle}`, 'warn');
        }
      });
      grid.appendChild(card);
    });
  }

  function refreshMaintenance() {
    const overlay = document.getElementById('maintenance-overlay');
    const msg = document.getElementById('maintenance-message');
    if (!overlay) return;
    const isAdmin = StorageDB.isAdminSessionActive(cfg.system.persistAdminSession);
    const shouldShow = Boolean(cfg.system.maintenance) && !isAdmin;
    overlay.hidden = !shouldShow;
    if (msg) msg.textContent = cfg.system.maintenanceMessage || 'Situs sedang dirapikan sebentar.';
  }
  window.appRefreshMaintenance = refreshMaintenance;

  function bindGlobalEvents() {
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      cfg.appearance.theme = cfg.appearance.theme === 'dusk' ? 'frost' : 'dusk';
      SoundEngine.playClick('toggle');
      StorageDB.saveConfig(cfg);
      renderSpotify(); // reload embed theme color
    });

    document.getElementById('btn-sfx-toggle')?.addEventListener('click', () => {
      cfg.appearance.sfxEnabled = !cfg.appearance.sfxEnabled;
      StorageDB.saveConfig(cfg);
      if (cfg.appearance.sfxEnabled) SoundEngine.playClick('toggle');
      showToast(`Efek suara klik ${cfg.appearance.sfxEnabled ? 'aktif' : 'dimatikan'}.`);
    });

    document.getElementById('btn-open-admin')?.addEventListener('click', () => {
      SoundEngine.playClick('nav');
      AdminStudio.open('overview');
    });
    document.getElementById('btn-about-open-admin')?.addEventListener('click', () => AdminStudio.open('profile'));
    document.getElementById('btn-quick-upload-link')?.addEventListener('click', () => AdminStudio.open('music'));
    document.getElementById('btn-maintenance-admin')?.addEventListener('click', () => AdminStudio.open('system'));

    document.getElementById('btn-backsound-toggle')?.addEventListener('click', async () => {
      SoundEngine.playClick('tap');
      await BacksoundEngine.toggle();
    });

    // Main Music Deck controls
    document.getElementById('btn-deck-play')?.addEventListener('click', () => PlayerEngine.togglePlay());
    document.getElementById('btn-deck-prev')?.addEventListener('click', () => PlayerEngine.prev());
    document.getElementById('btn-deck-next')?.addEventListener('click', () => PlayerEngine.next());
    document.getElementById('btn-deck-shuffle')?.addEventListener('click', () => PlayerEngine.toggleShuffle());
    document.getElementById('btn-deck-repeat')?.addEventListener('click', () => PlayerEngine.cycleRepeat());
    document.getElementById('deck-seek')?.addEventListener('input', (e) => PlayerEngine.seekPercent(e.target.value));
    document.getElementById('deck-volume')?.addEventListener('input', (e) => PlayerEngine.setVolume(e.target.value));

    document.querySelectorAll('#music-filter-pills .preset-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundEngine.playClick('tap');
        libraryFilter = btn.dataset.filter;
        document.querySelectorAll('#music-filter-pills .preset-pill').forEach((b) =>
          b.classList.toggle('is-active', b === btn)
        );
        renderMusicSection(PlayerEngine.getState());
      });
    });

    // Live updates from engines
    window.addEventListener('app:config-updated', (e) => {
      cfg = e.detail;
      applyThemeAndVisuals();
      renderProfileAndNotes();
      renderBacksoundPresets();
      renderMusicSection(PlayerEngine.getState());
      renderSpotify();
      renderSocials();
      refreshMaintenance();
    });
    window.addEventListener('backsound:state', (e) => renderBacksoundPresets(e.detail));
    window.addEventListener('player:state', (e) => renderMusicSection(e.detail));
    window.addEventListener('player:duration-discovered', (e) => {
      const { id, duration } = e.detail || {};
      const t = cfg.music.tracks.find((x) => x.id === id);
      if (t && Number.isFinite(duration) && duration > 0) {
        t.duration = duration;
        StorageDB.saveConfig(cfg);
      }
    });
  }

  async function bootstrap() {
    StorageDB.bumpVisits();
    await StorageDB.ensureDefaultAuth();
    // Crucial fix: wait for IndexedDB BEFORE hydrating player so local audio files never vanish!
    try {
      await StorageDB.ready();
    } catch (err) {
      showToast('IndexedDB tidak tersedia di mode browser ini. File lokal tidak bisa disimpan permanen.', 'warn');
    }

    applyThemeAndVisuals();
    BacksoundEngine.configure(cfg.backsound);
    await PlayerEngine.setTracks(cfg.music.tracks);

    renderProfileAndNotes();
    renderBacksoundPresets();
    renderMusicSection(PlayerEngine.getState());
    renderSpotify();
    renderSocials();
    refreshMaintenance();

    DockController.init({
      onTabClick: (tab) => {
        if (tab === 'admin') {
          AdminStudio.open('overview');
        } else {
          Router.navigateTo(tab, true);
        }
      }
    });

    AdminStudio.init({
      getConfig: () => StorageDB.loadConfig(),
      saveConfig: (nextCfg) => StorageDB.saveConfig(nextCfg)
    });

    bindGlobalEvents();
    Router.init();
    MotionEngine.init(cfg.appearance);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
