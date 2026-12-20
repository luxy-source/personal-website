/* SpotifyDeck — Safe URL/URI parser, live embed renderer, and track queue controller */
(function (global) {
  "use strict";

  function parseSpotifyUrl(input) {
    const raw = String(input || "").trim();
    if (!raw) return null;

    /* Match spotify:playlist:ID or open.spotify.com/(intl-xx/)?(playlist|album|track|artist|show|episode)/ID */
    const uriMatch = raw.match(/^spotify:(playlist|album|track|artist|show|episode):([a-zA-Z0-9]{15,30})$/);
    if (uriMatch) {
      return { type: uriMatch[1], id: uriMatch[2] };
    }
    const urlMatch = raw.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|artist|show|episode)\/([a-zA-Z0-9]{15,30})/i);
    if (urlMatch) {
      return { type: urlMatch[1].toLowerCase(), id: urlMatch[2] };
    }
    return null;
  }

  function buildEmbedUrl(parsed, theme) {
    if (!parsed) return "";
    const t = theme === "1" ? "1" : "0";
    return `https://open.spotify.com/embed/${parsed.type}/${parsed.id}?utm_source=generator&theme=${t}`;
  }

  function renderEmbed(musicCfg) {
    const stage = document.getElementById("spotify-stage");
    const note = document.getElementById("spotify-status-note");
    const ext = document.getElementById("spotify-external-link");
    const titleEl = document.getElementById("spotify-section-title");
    if (!stage) return;

    if (titleEl) titleEl.textContent = musicCfg.sectionTitle || "Playlist Spotify";
    stage.classList.toggle("is-compact", Boolean(musicCfg.compact));

    const parsed = parseSpotifyUrl(musicCfg.spotifyUrl);
    if (!parsed) {
      stage.innerHTML = `
        <div class="spotify-empty" id="spotify-empty">
          <div class="spotify-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M8 10.5c2.7-.8 5.8-.6 8.3.8"></path>
              <path d="M8.7 13.7c2.1-.6 4.6-.4 6.5.6"></path>
              <path d="M9.5 16.6c1.5-.4 3.2-.2 4.6.5"></path>
            </svg>
          </div>
          <h3 style="font-size:1.18rem;">Belum ada playlist Spotify tertaut</h3>
          <p>Salin tautan dari Spotify (Bagikan lalu Salin link playlist), tempel ke kolom di atas atau di menu Admin Studio untuk langsung memutar lagunya di dalam web ini.</p>
        </div>
      `;
      if (note) note.textContent = "Tempel link playlist Spotify kamu di bawah atau simpan permanen lewat Admin.";
      if (ext) ext.hidden = true;
      return;
    }

    const embedSrc = buildEmbedUrl(parsed, musicCfg.spotifyTheme);
    stage.innerHTML = `<iframe src="${embedSrc}" title="Pemutar Spotify" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
    if (note) {
      note.textContent = `Memuat ${parsed.type} Spotify. Pastikan koneksi aktif untuk memutar penuh.`;
    }
    if (ext) {
      ext.href = `https://open.spotify.com/${parsed.type}/${parsed.id}`;
      ext.hidden = false;
    }
  }

  function renderTrackList(tracks, selectedId, onSelect) {
    const listEl = document.getElementById("track-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    (tracks || []).forEach((tr, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-row" + (tr.id === selectedId ? " is-selected" : "");
      btn.innerHTML = `
        <span class="track-num mono">${idx + 1}</span>
        <span class="track-info">
          <span class="track-title"></span>
          <span class="track-artist"></span>
        </span>
        <span class="track-dur mono"></span>
      `;
      btn.querySelector(".track-title").textContent = tr.title || "Untitled";
      btn.querySelector(".track-artist").textContent = tr.artist || tr.mood || "";
      btn.querySelector(".track-dur").textContent = tr.duration || "Loop";
      btn.addEventListener("click", () => {
        if (global.SoundEngine) global.SoundEngine.play("note", idx);
        if (onSelect) onSelect(tr, idx);
      });
      listEl.appendChild(btn);
    });
  }

  global.SpotifyDeck = { parseSpotifyUrl, buildEmbedUrl, renderEmbed, renderTrackList };
})(window);
