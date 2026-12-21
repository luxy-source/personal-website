/* =====================================================================
   spotify.js — Safe Spotify URL Parser & Multi-Playlist Embed Manager
   ===================================================================== */

(function (window) {
  'use strict';

  const VALID_TYPES = new Set(['playlist', 'album', 'track', 'artist', 'episode', 'show']);

  function toEmbedInfo(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return null;
    try {
      const url = new URL(clean);
      const host = url.hostname.toLowerCase();
      if (host !== 'open.spotify.com' && host !== 'play.spotify.com') return null;

      // Strip optional /intl-id prefix
      const parts = url.pathname
        .split('/')
        .filter(Boolean)
        .filter((seg) => !/^intl-[a-z-]+$/i.test(seg));

      if (parts[0] === 'embed') parts.shift();
      const type = (parts[0] || '').toLowerCase();
      const id = (parts[1] || '').replace(/[^a-zA-Z0-9]/g, '');
      if (!VALID_TYPES.has(type) || !id) return null;

      const themeParam = document.documentElement.dataset.theme === 'frost' ? '1' : '0';
      return {
        type,
        id,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=${themeParam}`,
        height: type === 'track' || type === 'episode' ? 152 : 352
      };
    } catch {
      return null;
    }
  }

  function renderWidget({ tabsEl, wrapEl, cfg, onSelect }) {
    if (!tabsEl || !wrapEl) return;
    const items = (cfg.music && Array.isArray(cfg.music.spotifyItems)) ? cfg.music.spotifyItems : [];
    const activeId = cfg.music.activeSpotifyId || (items[0] && items[0].id);

    tabsEl.innerHTML = '';
    if (items.length === 0) {
      wrapEl.innerHTML = '<div class="empty-state">Belum ada playlist Spotify. Tambahkan tautan <code>open.spotify.com</code> dari tab <strong>Musik &amp; Spotify</strong> di Admin Studio.</div>';
      return;
    }

    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill' + (item.id === activeId ? ' is-active' : '');
      btn.textContent = item.label || 'Playlist';
      btn.addEventListener('click', () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        if (onSelect) onSelect(item.id);
      });
      tabsEl.appendChild(btn);
    });

    const current = items.find((i) => i.id === activeId) || items[0];
    const info = toEmbedInfo(current && current.url);

    if (!info) {
      wrapEl.innerHTML =
        `<div class="empty-state">
          <div style="font-weight:600;color:var(--text-primary);margin-bottom:4px;">${StorageDB.escapeHtml(current ? current.label : 'Spotify')}</div>
          Belum ada tautan Spotify valid. Buka <strong>Admin Studio → Musik &amp; Spotify</strong> lalu tempel link playlist/album/lagu dari <code>open.spotify.com</code>.
        </div>`;
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.className = 'spotify-frame';
    iframe.style.height = `${info.height}px`;
    iframe.src = info.embedUrl;
    iframe.title = current.label || 'Spotify Player';
    iframe.loading = 'lazy';
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    wrapEl.innerHTML = '';
    wrapEl.appendChild(iframe);
  }

  window.SpotifyManager = { toEmbedInfo, renderWidget };
})(window);
