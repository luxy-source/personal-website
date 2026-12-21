/* =====================================================================
   admin.js — 6-Tab Admin Studio v2
   Ringkasan | Backsound | Musik & Spotify | Profil & Konten |
   Sosial Media | Appearance, SFX & Sistem
   Includes multi-file audio upload with progress, cover compression,
   quota check, diagnostics, repair tool, activity log & JSON backup.
   ===================================================================== */

(function (window) {
  'use strict';

  const TABS = [
    {
      id: 'overview',
      label: 'Ringkasan',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>'
    },
    {
      id: 'backsound',
      label: 'Backsound',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/></svg>'
    },
    {
      id: 'music',
      label: 'Musik & Spotify',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
    },
    {
      id: 'profile',
      label: 'Profil & Konten',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>'
    },
    {
      id: 'social',
      label: 'Sosial Media',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>'
    },
    {
      id: 'system',
      label: 'Appearance & Sistem',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
    }
  ];

  let activeTab = 'overview';
  let trackFilter = 'all';
  let trackQuery = '';
  let isOpen = false;
  let getCfg = () => StorageDB.loadConfig();
  let saveCfg = (c) => StorageDB.saveConfig(c);

  const backdrop = document.getElementById('admin-backdrop');
  const loginBox = document.getElementById('admin-login-box');
  const dialog = document.getElementById('admin-dialog');
  const tabsEl = document.getElementById('admin-tabs');
  const panelEl = document.getElementById('admin-panel');

  const esc = StorageDB.escapeHtml;

  function toast(msg, kind = 'good') {
    if (window.showToast) window.showToast(msg, kind);
  }

  function commit(cfg, logMsg) {
    if (logMsg) StorageDB.addLog(logMsg);
    saveCfg(cfg);
  }

  function renderTabs() {
    tabsEl.innerHTML = '';
    TABS.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'admin-tab-btn' + (t.id === activeTab ? ' is-active' : '');
      btn.innerHTML = `${t.icon}<span>${t.label}</span>`;
      btn.addEventListener('click', () => {
        if (window.SoundEngine) SoundEngine.playClick('tap');
        activeTab = t.id;
        renderTabs();
        renderActivePanel();
      });
      tabsEl.appendChild(btn);
    });
  }

  function makeSwitch(checked, onChange) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'switch';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', String(Boolean(checked)));
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-checked') !== 'true';
      btn.setAttribute('aria-checked', String(next));
      if (window.SoundEngine) SoundEngine.playClick('toggle');
      onChange(next);
    });
    return btn;
  }

  function bindUploadDropzone(dropEl, inputEl, onFiles) {
    if (!dropEl || !inputEl) return;
    dropEl.addEventListener('click', () => inputEl.click());
    dropEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    dropEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropEl.classList.add('is-dragover');
    });
    dropEl.addEventListener('dragleave', () => dropEl.classList.remove('is-dragover'));
    dropEl.addEventListener('drop', (e) => {
      e.preventDefault();
      dropEl.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
    });
    inputEl.addEventListener('change', () => {
      if (inputEl.files && inputEl.files.length) onFiles(Array.from(inputEl.files));
      inputEl.value = '';
    });
  }

  /* ==================== TAB 1: RINGKASAN ==================== */
  async function renderOverview() {
    const cfg = getCfg();
    const fileTracks = cfg.music.tracks.filter((t) => t.source === 'file').length;
    const activeSocials = cfg.socials.filter((s) => s.enabled).length;
    const visits = StorageDB.getVisits();
    const stats = await StorageDB.getStorageStats();
    const pct = stats.quota > 0 ? Math.min(100, (stats.totalMediaBytes / stats.quota) * 100) : 0;
    const logs = StorageDB.getLogs();

    panelEl.innerHTML = `
      <div class="admin-kpi-grid">
        <div class="admin-kpi"><strong>${visits}</strong><span>Kunjungan Lokal</span></div>
        <div class="admin-kpi"><strong>${cfg.music.tracks.length}</strong><span>Total Trek (${fileTracks} File)</span></div>
        <div class="admin-kpi"><strong>${activeSocials}</strong><span>Kanal Sosial Aktif</span></div>
        <div class="admin-kpi"><strong>${cfg.appearance.theme === 'dusk' ? 'Dusk' : 'Frost'}</strong><span>Tema Aktif</span></div>
      </div>

      <div class="panel-card">
        <h3>Penyimpanan Media IndexedDB</h3>
        <div style="display:flex;justify-content:space-between;font-size:0.84rem;gap:0.5rem;flex-wrap:wrap;">
          <span>Total file audio: <strong>${StorageDB.formatBytes(stats.totalMediaBytes)}</strong> (${stats.audioCount} lagu)</span>
          <span class="muted mono">${stats.quota > 0 ? `Kuota: ${StorageDB.formatBytes(stats.quota)} (${pct.toFixed(2)}%)` : 'Kuota dikelola browser'}</span>
        </div>
        <div class="storage-bar"><div class="storage-bar-fill" style="width:${Math.max(stats.totalMediaBytes > 0 ? 2 : 0, pct).toFixed(2)}%;"></div></div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-primary" id="ov-go-music">Upload / Kelola Musik</button>
          <button type="button" class="btn btn-sm" id="ov-go-profile">Edit Profil &amp; Notes</button>
          <button type="button" class="btn btn-sm" id="ov-toggle-theme">Ganti ke ${cfg.appearance.theme === 'dusk' ? 'Frost' : 'Dusk'}</button>
          <button type="button" class="btn btn-sm" id="ov-repair">Repair Pustaka Audio</button>
        </div>
      </div>

      <div class="panel-card">
        <h3>Aktivitas Admin Terbaru</h3>
        <div class="log-list">
          ${logs.length ? logs.map((l) => `<div class="log-item"><span>${esc(l.msg)}</span><span class="mono muted">${esc(l.time)}</span></div>`).join('') : '<div class="muted" style="font-size:0.82rem;">Belum ada aktivitas tercatat.</div>'}
        </div>
      </div>
    `;

    panelEl.querySelector('#ov-go-music')?.addEventListener('click', () => { activeTab = 'music'; renderTabs(); renderActivePanel(); });
    panelEl.querySelector('#ov-go-profile')?.addEventListener('click', () => { activeTab = 'profile'; renderTabs(); renderActivePanel(); });
    panelEl.querySelector('#ov-toggle-theme')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.appearance.theme = nextCfg.appearance.theme === 'dusk' ? 'frost' : 'dusk';
      commit(nextCfg, `Tema diganti ke ${nextCfg.appearance.theme}`);
      toast(`Tema diubah ke ${nextCfg.appearance.theme === 'dusk' ? 'Dusk' : 'Frost'}.`);
      renderOverview();
    });
    panelEl.querySelector('#ov-repair')?.addEventListener('click', async () => {
      const nextCfg = getCfg();
      const res = await StorageDB.repairAudioLibrary(nextCfg);
      await PlayerEngine.setTracks(nextCfg.music.tracks);
      toast(`Repair selesai: ${res.orphansRemoved} orphan & ${res.missingRemoved} entri hilang dibersihkan.`);
      renderOverview();
    });
  }

  /* ==================== TAB 2: BACKSOUND ==================== */
  function renderBacksound() {
    const cfg = getCfg();
    const bs = cfg.backsound;
    const bsState = BacksoundEngine.getState();

    panelEl.innerHTML = `
      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <h3>Kontrol Backsound Ambient</h3>
          <button type="button" class="btn btn-sm ${bsState.isPlaying ? 'btn-danger' : 'btn-primary'}" id="bs-preview-btn">${bsState.isPlaying ? 'Hentikan' : 'Uji Putar'}</button>
        </div>
        <div class="field-grid is-2col">
          <div class="field">
            <label for="bs-source">Sumber Backsound</label>
            <select class="select" id="bs-source">
              <option value="preset" ${bs.sourceType === 'preset' ? 'selected' : ''}>Preset Ambient Synth</option>
              <option value="file" ${bs.sourceType === 'file' ? 'selected' : ''}>File Audio Lokal (IndexedDB)</option>
              <option value="url" ${bs.sourceType === 'url' ? 'selected' : ''}>URL Audio Eksternal</option>
            </select>
          </div>
          <div class="field">
            <label for="bs-preset">Preset Ambient</label>
            <select class="select" id="bs-preset">
              ${Object.entries(BacksoundEngine.PRESETS).map(([k, v]) => `<option value="${k}" ${bs.preset === k ? 'selected' : ''}>${v.label} — ${v.desc}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="field">
          <label for="bs-volume">Volume Default (<span id="bs-vol-lbl">${Math.round(bs.volume * 100)}%</span>)</label>
          <input type="range" class="range-slider" id="bs-volume" min="0" max="1" step="0.01" value="${bs.volume}" />
        </div>

        <div class="field">
          <label for="bs-url">URL Audio Backsound (opsional, untuk mode URL)</label>
          <input class="input" id="bs-url" placeholder="https://example.com/ambient.mp3" value="${esc(bs.customUrl)}" />
        </div>

        <div class="toggle-row">
          <div>
            <span>Jeda Backsound Otomatis saat Music Player Memutar</span>
            <small>Mencegah suara ambient bertabrakan dengan file musik yang sedang diputar.</small>
          </div>
          <div id="bs-duck-wrap"></div>
        </div>
      </div>

      <div class="panel-card">
        <h3>Upload File Backsound Khusus</h3>
        <div class="dropzone" id="bs-drop" tabindex="0" role="button">
          <p>${bs.customFileName ? `File aktif: ${esc(bs.customFileName)}` : 'Pilih atau seret file audio (MP3/M4A/WAV/OGG/FLAC)'}</p>
          <small>Maksimal ${StorageDB.formatBytes(StorageDB.MAX_AUDIO_BYTES)} · Disimpan di IndexedDB</small>
        </div>
        <input type="file" id="bs-file-input" hidden accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus,.webm" />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-primary" id="bs-save-btn">Simpan Pengaturan</button>
          ${bs.customFileName ? '<button type="button" class="btn btn-sm btn-danger" id="bs-delete-file">Hapus File Backsound</button>' : ''}
        </div>
      </div>
    `;

    panelEl.querySelector('#bs-duck-wrap').appendChild(
      makeSwitch(bs.pauseOnPlayerPlay, (val) => {
        const nextCfg = getCfg();
        nextCfg.backsound.pauseOnPlayerPlay = val;
        commit(nextCfg, `Auto-pause backsound: ${val ? 'Aktif' : 'Nonaktif'}`);
        BacksoundEngine.configure(nextCfg.backsound);
      })
    );

    panelEl.querySelector('#bs-preview-btn')?.addEventListener('click', async () => {
      await BacksoundEngine.toggle();
      renderBacksound();
    });

    panelEl.querySelector('#bs-volume')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      panelEl.querySelector('#bs-vol-lbl').textContent = `${Math.round(v * 100)}%`;
      BacksoundEngine.setVolume(v);
    });

    panelEl.querySelector('#bs-preset')?.addEventListener('change', (e) => {
      BacksoundEngine.setPreset(e.target.value);
    });

    panelEl.querySelector('#bs-save-btn')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.backsound.sourceType = panelEl.querySelector('#bs-source').value;
      nextCfg.backsound.preset = panelEl.querySelector('#bs-preset').value;
      nextCfg.backsound.volume = Number(panelEl.querySelector('#bs-volume').value);
      nextCfg.backsound.customUrl = panelEl.querySelector('#bs-url').value.trim();
      commit(nextCfg, `Backsound diperbarui (${nextCfg.backsound.sourceType})`);
      BacksoundEngine.configure(nextCfg.backsound);
      toast('Pengaturan backsound disimpan.');
    });

    panelEl.querySelector('#bs-delete-file')?.addEventListener('click', async () => {
      await StorageDB.deleteBacksoundFile();
      BacksoundEngine.releaseCustomUrl();
      const nextCfg = getCfg();
      nextCfg.backsound.customFileName = '';
      if (nextCfg.backsound.sourceType === 'file') nextCfg.backsound.sourceType = 'preset';
      commit(nextCfg, 'File backsound dihapus');
      BacksoundEngine.configure(nextCfg.backsound);
      toast('File backsound dihapus.');
      renderBacksound();
    });

    bindUploadDropzone(panelEl.querySelector('#bs-drop'), panelEl.querySelector('#bs-file-input'), async (files) => {
      const file = files[0];
      if (!StorageDB.isAudioFile(file)) {
        toast('Format file tidak didukung. Gunakan MP3, M4A, WAV, OGG, FLAC, AAC, atau WebM.', 'error');
        return;
      }
      if (file.size > StorageDB.MAX_AUDIO_BYTES) {
        toast(`Ukuran file ${StorageDB.formatBytes(file.size)} melebihi batas 40 MB.`, 'error');
        return;
      }
      try {
        await StorageDB.saveBacksoundFile(file);
        const nextCfg = getCfg();
        nextCfg.backsound.customFileName = file.name;
        nextCfg.backsound.sourceType = 'file';
        commit(nextCfg, `Upload file backsound: ${file.name}`);
        BacksoundEngine.configure(nextCfg.backsound);
        toast(`Backsound "${file.name}" berhasil disimpan!`);
        renderBacksound();
      } catch (err) {
        toast(`Gagal menyimpan backsound: ${err.message || 'Kuota penuh'}`, 'error');
      }
    });
  }

  /* ==================== TAB 3: MUSIK & SPOTIFY ==================== */
  async function handleMultiAudioUpload(files, progressEl) {
    const valid = files.filter((f) => StorageDB.isAudioFile(f));
    if (!valid.length) {
      toast('Tidak ada file audio valid yang dipilih.', 'error');
      return;
    }

    const stats = await StorageDB.getStorageStats();
    let added = 0;
    let skipped = 0;
    const nextCfg = getCfg();

    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      if (progressEl) {
        progressEl.textContent = `Mengunggah ${i + 1}/${valid.length}: ${file.name}...`;
      }
      if (file.size > StorageDB.MAX_AUDIO_BYTES) {
        toast(`"${file.name}" dilewati (${StorageDB.formatBytes(file.size)} > 40 MB).`, 'warn');
        skipped++;
        continue;
      }
      if (stats.quota > 0 && stats.usage + file.size > stats.quota * 0.96) {
        toast(`Kuota penyimpanan hampir penuh. "${file.name}" tidak dapat disimpan.`, 'error');
        skipped++;
        continue;
      }
      const id = StorageDB.uid('trk');
      try {
        const meta = await StorageDB.saveAudioFile(id, file);
        const duration = await PlayerEngine.probeAudioDuration(file);
        const parsed = StorageDB.parseFilenameMeta(file.name);
        nextCfg.music.tracks.unshift({
          id,
          title: parsed.title,
          artist: parsed.artist,
          album: 'File Lokal',
          source: 'file',
          fileName: meta.fileName,
          fileSize: meta.size,
          mime: meta.mime,
          duration,
          hasCover: false,
          addedAt: Date.now()
        });
        stats.usage += file.size;
        added++;
      } catch (err) {
        toast(`Gagal upload "${file.name}": ${err.message || 'IndexedDB error'}`, 'error');
        skipped++;
      }
    }

    if (added > 0) {
      commit(nextCfg, `Upload ${added} file musik baru`);
      await PlayerEngine.setTracks(nextCfg.music.tracks);
      toast(`${added} lagu berhasil ditambahkan${skipped ? ` (${skipped} dilewati)` : ''}!`);
    }
    if (progressEl) progressEl.textContent = '';
    renderMusic();
  }

  function renderMusic() {
    const cfg = getCfg();
    const playerState = PlayerEngine.getState();

    const filtered = cfg.music.tracks.filter((t) => {
      if (trackFilter !== 'all' && t.source !== trackFilter) return false;
      if (trackQuery) {
        const hay = `${t.title} ${t.artist} ${t.album || ''}`.toLowerCase();
        if (!hay.includes(trackQuery.toLowerCase())) return false;
      }
      return true;
    });

    panelEl.innerHTML = `
      <div class="panel-card">
        <h3>Upload Lagu dari File (Multi-File)</h3>
        <div class="dropzone" id="mu-drop" tabindex="0" role="button">
          <p>Ketuk atau seret satu / banyak file audio ke sini</p>
          <small>MP3, M4A, WAV, OGG, FLAC, AAC, OPUS, WebM · Format nama "Artis - Judul.mp3" terdeteksi otomatis</small>
        </div>
        <input type="file" id="mu-file-input" hidden multiple accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus,.webm" />
        <div id="mu-upload-progress" class="mono" style="font-size:0.78rem;color:var(--accent);min-height:1em;"></div>

        <div class="field-grid is-2col">
          <div class="field"><label for="mu-url-title">Tambah Trek dari URL — Judul</label><input class="input" id="mu-url-title" placeholder="Judul lagu" /></div>
          <div class="field"><label for="mu-url-artist">Artis</label><input class="input" id="mu-url-artist" placeholder="Nama artis" /></div>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <input class="input" id="mu-url-src" style="flex:1;min-width:220px;" placeholder="https://example.com/lagu.mp3" />
          <button type="button" class="btn btn-sm btn-primary" id="mu-add-url">Tambah URL</button>
        </div>
      </div>

      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <h3>Kelola Daftar Putar (${cfg.music.tracks.length} Trek)</h3>
          <button type="button" class="btn btn-sm" id="mu-repair-btn">Cek &amp; Repair File</button>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <input class="input" id="mu-search" style="flex:1;min-width:180px;" placeholder="Cari judul atau artis..." value="${esc(trackQuery)}" />
          <select class="select" id="mu-filter" style="width:auto;min-width:130px;">
            <option value="all" ${trackFilter === 'all' ? 'selected' : ''}>Semua</option>
            <option value="file" ${trackFilter === 'file' ? 'selected' : ''}>File Lokal</option>
            <option value="ambient" ${trackFilter === 'ambient' ? 'selected' : ''}>Ambient</option>
            <option value="url" ${trackFilter === 'url' ? 'selected' : ''}>URL</option>
          </select>
        </div>
        <div class="admin-track-list" id="mu-track-list">
          ${filtered.length ? filtered.map((t) => {
            const idx = cfg.music.tracks.findIndex((x) => x.id === t.id);
            const isCur = playerState.track && playerState.track.id === t.id && playerState.isPlaying;
            const badgeCls = t.source === 'file' ? 'is-file' : t.source === 'url' ? 'is-url' : '';
            return `
              <div class="admin-track-item" data-track-id="${esc(t.id)}">
                <div class="admin-track-head">
                  <div style="display:flex;align-items:center;gap:0.5rem;min-width:0;flex:1;">
                    <span class="source-badge ${badgeCls}">${t.source}</span>
                    <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(t.title)}</strong>
                    <span class="muted mono" style="font-size:0.72rem;">${t.source === 'ambient' ? 'LIVE' : (t.duration > 0 ? StorageDB.formatTime(t.duration) : '--:--')}</span>
                    ${t.fileSize ? `<span class="muted mono" style="font-size:0.7rem;">${StorageDB.formatBytes(t.fileSize)}</span>` : ''}
                  </div>
                  <div class="admin-track-actions">
                    <button type="button" class="btn btn-sm js-trk-play">${isCur ? 'Pause' : 'Play'}</button>
                    <button type="button" class="btn btn-sm js-trk-up" ${idx <= 0 ? 'disabled' : ''} title="Naik">↑</button>
                    <button type="button" class="btn btn-sm js-trk-down" ${idx >= cfg.music.tracks.length - 1 ? 'disabled' : ''} title="Turun">↓</button>
                    ${t.source === 'file' ? '<button type="button" class="btn btn-sm js-trk-cover">Cover</button>' : ''}
                    <button type="button" class="btn btn-sm btn-danger js-trk-del">Hapus</button>
                  </div>
                </div>
                <div class="field-grid is-2col">
                  <input class="input js-edit-title" value="${esc(t.title)}" aria-label="Edit judul" placeholder="Judul" />
                  <input class="input js-edit-artist" value="${esc(t.artist)}" aria-label="Edit artis" placeholder="Artis" />
                </div>
              </div>
            `;
          }).join('') : '<div class="empty-state">Tidak ada trek yang cocok.</div>'}
        </div>
        <button type="button" class="btn btn-sm btn-primary" id="mu-save-edits" style="align-self:flex-start;">Simpan Perubahan Judul/Artis</button>
        <input type="file" id="mu-cover-input" hidden accept="image/*" />
      </div>

      <div class="panel-card">
        <h3>Sorotan Dengar (Wrapped)</h3>
        <div class="field-grid is-2col">
          <div class="field"><label for="wrap-min">Menit Dengar</label><input class="input" id="wrap-min" value="${esc(cfg.music.minutesListened)}" /></div>
          <div class="field"><label for="wrap-ar-rank">Label Top Artist</label><input class="input" id="wrap-ar-rank" value="${esc(cfg.music.highlightArtistRank)}" /></div>
          <div class="field"><label for="wrap-ar-name">Nama Top Artist</label><input class="input" id="wrap-ar-name" value="${esc(cfg.music.highlightArtistName)}" /></div>
          <div class="field"><label for="wrap-sg-rank">Label Top Song</label><input class="input" id="wrap-sg-rank" value="${esc(cfg.music.highlightSongRank)}" /></div>
          <div class="field"><label for="wrap-sg-name">Nama Top Song</label><input class="input" id="wrap-sg-name" value="${esc(cfg.music.highlightSongName)}" /></div>
        </div>
        <button type="button" class="btn btn-sm btn-primary" id="wrap-save" style="align-self:flex-start;">Simpan Sorotan</button>
      </div>

      <div class="panel-card">
        <h3>Spotify Embed Manager</h3>
        <div id="sp-items-list" style="display:flex;flex-direction:column;gap:0.5rem;">
          ${(cfg.music.spotifyItems || []).map((item) => `
            <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;" data-sp-id="${esc(item.id)}">
              <input class="input js-sp-label" style="flex:0 1 190px;" value="${esc(item.label)}" placeholder="Nama playlist" />
              <input class="input js-sp-url" style="flex:1;min-width:210px;" value="${esc(item.url)}" placeholder="https://open.spotify.com/playlist/..." />
              <button type="button" class="btn btn-sm js-sp-active">${cfg.music.activeSpotifyId === item.id ? 'Aktif' : 'Pilih'}</button>
              <button type="button" class="btn btn-sm btn-danger js-sp-del">Hapus</button>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="sp-add">+ Tambah Playlist Spotify</button>
          <button type="button" class="btn btn-sm btn-primary" id="sp-save">Simpan Spotify</button>
        </div>
      </div>
    `;

    bindUploadDropzone(
      panelEl.querySelector('#mu-drop'),
      panelEl.querySelector('#mu-file-input'),
      (files) => handleMultiAudioUpload(files, panelEl.querySelector('#mu-upload-progress'))
    );

    panelEl.querySelector('#mu-add-url')?.addEventListener('click', async () => {
      const title = panelEl.querySelector('#mu-url-title').value.trim();
      const artist = panelEl.querySelector('#mu-url-artist').value.trim() || 'Streaming URL';
      const url = panelEl.querySelector('#mu-url-src').value.trim();
      if (!title || !StorageDB.isSafeUrl(url)) {
        toast('Isi judul dan URL https:// audio yang valid.', 'error');
        return;
      }
      const nextCfg = getCfg();
      nextCfg.music.tracks.unshift({
        id: StorageDB.uid('url'),
        title,
        artist,
        album: 'URL Audio',
        source: 'url',
        url,
        duration: 0,
        addedAt: Date.now()
      });
      commit(nextCfg, `Tambah trek URL: ${title}`);
      await PlayerEngine.setTracks(nextCfg.music.tracks);
      toast(`Trek URL "${title}" ditambahkan.`);
      renderMusic();
    });

    panelEl.querySelector('#mu-search')?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart || 0;
      trackQuery = e.target.value;
      renderMusic();
      const inp = panelEl.querySelector('#mu-search');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(pos, pos); } catch { /* ignore */ }
      }
    });
    panelEl.querySelector('#mu-filter')?.addEventListener('change', (e) => {
      trackFilter = e.target.value;
      renderMusic();
    });

    panelEl.querySelector('#mu-repair-btn')?.addEventListener('click', async () => {
      const nextCfg = getCfg();
      const res = await StorageDB.repairAudioLibrary(nextCfg);
      await PlayerEngine.setTracks(nextCfg.music.tracks);
      toast(`Repair: ${res.orphansRemoved} orphan & ${res.missingRemoved} rusak dibersihkan.`);
      renderMusic();
    });

    // Track row actions
    let coverTargetId = null;
    const coverInput = panelEl.querySelector('#mu-cover-input');
    coverInput?.addEventListener('change', async () => {
      const file = coverInput.files && coverInput.files[0];
      if (!file || !coverTargetId) return;
      try {
        const dataUrl = await StorageDB.compressImageToDataUrl(file, 480, 0.82);
        await StorageDB.saveCoverImage(coverTargetId, dataUrl);
        PlayerEngine.setCoverCache(coverTargetId, dataUrl);
        const nextCfg = getCfg();
        const t = nextCfg.music.tracks.find((x) => x.id === coverTargetId);
        if (t) t.hasCover = true;
        commit(nextCfg, `Cover diperbarui untuk ${t ? t.title : coverTargetId}`);
        toast('Cover lagu berhasil diunggah & dikompresi!');
      } catch (err) {
        toast(`Gagal unggah cover: ${err.message}`, 'error');
      }
      coverInput.value = '';
    });

    panelEl.querySelectorAll('.admin-track-item').forEach((row) => {
      const id = row.dataset.trackId;
      row.querySelector('.js-trk-play')?.addEventListener('click', async () => {
        await PlayerEngine.playTrackById(id);
        renderMusic();
      });
      row.querySelector('.js-trk-cover')?.addEventListener('click', () => {
        coverTargetId = id;
        coverInput.click();
      });
      row.querySelector('.js-trk-up')?.addEventListener('click', async () => {
        const nextCfg = getCfg();
        const i = nextCfg.music.tracks.findIndex((x) => x.id === id);
        if (i > 0) {
          const [moved] = nextCfg.music.tracks.splice(i, 1);
          nextCfg.music.tracks.splice(i - 1, 0, moved);
          commit(nextCfg, `Urutan lagu diperbarui`);
          await PlayerEngine.setTracks(nextCfg.music.tracks);
          renderMusic();
        }
      });
      row.querySelector('.js-trk-down')?.addEventListener('click', async () => {
        const nextCfg = getCfg();
        const i = nextCfg.music.tracks.findIndex((x) => x.id === id);
        if (i >= 0 && i < nextCfg.music.tracks.length - 1) {
          const [moved] = nextCfg.music.tracks.splice(i, 1);
          nextCfg.music.tracks.splice(i + 1, 0, moved);
          commit(nextCfg, `Urutan lagu diperbarui`);
          await PlayerEngine.setTracks(nextCfg.music.tracks);
          renderMusic();
        }
      });
      row.querySelector('.js-trk-del')?.addEventListener('click', async () => {
        const nextCfg = getCfg();
        const t = nextCfg.music.tracks.find((x) => x.id === id);
        if (!t) return;
        nextCfg.music.tracks = nextCfg.music.tracks.filter((x) => x.id !== id);
        if (t.source === 'file') {
          PlayerEngine.revokeTrackCache(id);
          await StorageDB.deleteAudioFile(id).catch(() => {});
        }
        commit(nextCfg, `Hapus lagu: ${t.title}`);
        await PlayerEngine.setTracks(nextCfg.music.tracks);
        toast(`"${t.title}" dihapus.`);
        renderMusic();
      });
    });

    panelEl.querySelector('#mu-save-edits')?.addEventListener('click', async () => {
      const nextCfg = getCfg();
      panelEl.querySelectorAll('.admin-track-item').forEach((row) => {
        const id = row.dataset.trackId;
        const t = nextCfg.music.tracks.find((x) => x.id === id);
        if (t) {
          const nt = row.querySelector('.js-edit-title').value.trim();
          const na = row.querySelector('.js-edit-artist').value.trim();
          if (nt) t.title = nt;
          if (na) t.artist = na;
        }
      });
      commit(nextCfg, 'Metadata daftar lagu disimpan');
      await PlayerEngine.setTracks(nextCfg.music.tracks);
      toast('Perubahan judul & artis disimpan.');
    });

    panelEl.querySelector('#wrap-save')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.music.minutesListened = panelEl.querySelector('#wrap-min').value.trim();
      nextCfg.music.highlightArtistRank = panelEl.querySelector('#wrap-ar-rank').value.trim();
      nextCfg.music.highlightArtistName = panelEl.querySelector('#wrap-ar-name').value.trim();
      nextCfg.music.highlightSongRank = panelEl.querySelector('#wrap-sg-rank').value.trim();
      nextCfg.music.highlightSongName = panelEl.querySelector('#wrap-sg-name').value.trim();
      commit(nextCfg, 'Sorotan statistik musik diperbarui');
      toast('Sorotan dengar diperbarui!');
    });

    panelEl.querySelectorAll('[data-sp-id]').forEach((row) => {
      const id = row.dataset.spId;
      row.querySelector('.js-sp-active')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        nextCfg.music.activeSpotifyId = id;
        commit(nextCfg, 'Playlist Spotify aktif diganti');
        renderMusic();
      });
      row.querySelector('.js-sp-del')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        nextCfg.music.spotifyItems = nextCfg.music.spotifyItems.filter((x) => x.id !== id);
        if (nextCfg.music.activeSpotifyId === id) {
          nextCfg.music.activeSpotifyId = nextCfg.music.spotifyItems[0]?.id || '';
        }
        commit(nextCfg, 'Playlist Spotify dihapus');
        renderMusic();
      });
    });

    panelEl.querySelector('#sp-add')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      const id = StorageDB.uid('sp');
      nextCfg.music.spotifyItems.push({ id, label: 'Playlist Baru', url: '' });
      if (!nextCfg.music.activeSpotifyId) nextCfg.music.activeSpotifyId = id;
      commit(nextCfg, 'Tambah slot Spotify baru');
      renderMusic();
    });

    panelEl.querySelector('#sp-save')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      let invalidCount = 0;
      panelEl.querySelectorAll('[data-sp-id]').forEach((row) => {
        const id = row.dataset.spId;
        const item = nextCfg.music.spotifyItems.find((x) => x.id === id);
        if (item) {
          item.label = row.querySelector('.js-sp-label').value.trim() || 'Playlist';
          const u = row.querySelector('.js-sp-url').value.trim();
          if (u && !SpotifyManager.toEmbedInfo(u)) invalidCount++;
          item.url = u;
        }
      });
      commit(nextCfg, 'Daftar Spotify diperbarui');
      toast(invalidCount ? `Disimpan, namun ${invalidCount} URL bukan link open.spotify.com valid.` : 'Playlist Spotify disimpan!', invalidCount ? 'warn' : 'good');
    });
  }

  /* ==================== TAB 4: PROFIL & KONTEN ==================== */
  function renderProfile() {
    const cfg = getCfg();
    const p = cfg.profile;

    panelEl.innerHTML = `
      <div class="panel-card">
        <h3>Identitas &amp; Teks Utama</h3>
        <div class="field-grid is-2col">
          <div class="field"><label>Nama Brand Topbar</label><input class="input" id="pr-brand" value="${esc(p.brand)}" /></div>
          <div class="field"><label>Nama Lengkap</label><input class="input" id="pr-name" value="${esc(p.name)}" /></div>
          <div class="field"><label>Domisili</label><input class="input" id="pr-loc" value="${esc(p.location)}" /></div>
          <div class="field"><label>Status Badge Home</label><input class="input" id="pr-status" value="${esc(p.statusText)}" /></div>
          <div class="field"><label>Peran</label><input class="input" id="pr-role" value="${esc(p.role)}" /></div>
          <div class="field"><label>Fokus</label><input class="input" id="pr-focus" value="${esc(p.focus)}" /></div>
        </div>
        <div class="field"><label>Judul Hero (Muncul Per Kata)</label><input class="input" id="pr-hero-title" value="${esc(p.heroTitle)}" /></div>
        <div class="field"><label>Tagline Hero</label><textarea class="textarea" id="pr-hero-tag">${esc(p.heroTagline)}</textarea></div>
        <div class="field"><label>Judul Section Tentang</label><input class="input" id="pr-about-h" value="${esc(p.aboutHeading)}" /></div>
        <div class="field"><label>Bio Tentang (Pisahkan paragraf dengan Enter)</label><textarea class="textarea" style="min-height:110px;" id="pr-about-bio">${esc(p.aboutBio)}</textarea></div>
        <div class="field-grid is-2col">
          <div class="field"><label>Judul Section Musik</label><input class="input" id="pr-music-h" value="${esc(p.musicHeading)}" /></div>
          <div class="field"><label>Judul Section Sosial</label><input class="input" id="pr-social-h" value="${esc(p.socialHeading)}" /></div>
        </div>
        <div class="field"><label>Teks Footer</label><input class="input" id="pr-footer" value="${esc(p.footerText)}" /></div>
        <button type="button" class="btn btn-sm btn-primary" id="pr-save" style="align-self:flex-start;">Simpan Profil &amp; Konten</button>
      </div>

      <div class="panel-card">
        <h3>Catatan Singkat di Home (${cfg.notes.length})</h3>
        <div id="notes-editor-list" style="display:flex;flex-direction:column;gap:0.65rem;">
          ${cfg.notes.map((n) => `
            <div class="admin-track-item" data-note-id="${esc(n.id)}">
              <div class="field-grid is-2col">
                <input class="input js-n-date" value="${esc(n.date)}" placeholder="Label / Tanggal" />
                <input class="input js-n-title" value="${esc(n.title)}" placeholder="Judul catatan" />
              </div>
              <textarea class="textarea js-n-body" style="min-height:58px;">${esc(n.body)}</textarea>
              <button type="button" class="btn btn-sm btn-danger js-n-del" style="align-self:flex-start;">Hapus</button>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="note-add">+ Tambah Catatan</button>
          <button type="button" class="btn btn-sm btn-primary" id="note-save">Simpan Catatan</button>
        </div>
      </div>
    `;

    panelEl.querySelector('#pr-save')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.profile = {
        ...nextCfg.profile,
        brand: panelEl.querySelector('#pr-brand').value.trim() || 'Belief',
        name: panelEl.querySelector('#pr-name').value.trim(),
        location: panelEl.querySelector('#pr-loc').value.trim(),
        statusText: panelEl.querySelector('#pr-status').value.trim(),
        role: panelEl.querySelector('#pr-role').value.trim(),
        focus: panelEl.querySelector('#pr-focus').value.trim(),
        heroTitle: panelEl.querySelector('#pr-hero-title').value.trim(),
        heroTagline: panelEl.querySelector('#pr-hero-tag').value.trim(),
        aboutHeading: panelEl.querySelector('#pr-about-h').value.trim(),
        aboutBio: panelEl.querySelector('#pr-about-bio').value.trim(),
        musicHeading: panelEl.querySelector('#pr-music-h').value.trim(),
        socialHeading: panelEl.querySelector('#pr-social-h').value.trim(),
        footerText: panelEl.querySelector('#pr-footer').value.trim()
      };
      commit(nextCfg, 'Profil & konten diperbarui');
      toast('Profil dan teks berhasil disimpan!');
    });

    panelEl.querySelector('#note-add')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.notes.push({ id: StorageDB.uid('note'), date: 'Baru', title: 'Catatan Baru', body: 'Tulis cerita singkat di sini.' });
      commit(nextCfg, 'Catatan baru ditambahkan');
      renderProfile();
    });

    panelEl.querySelectorAll('[data-note-id]').forEach((row) => {
      row.querySelector('.js-n-del')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        nextCfg.notes = nextCfg.notes.filter((n) => n.id !== row.dataset.noteId);
        commit(nextCfg, 'Catatan dihapus');
        renderProfile();
      });
    });

    panelEl.querySelector('#note-save')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      panelEl.querySelectorAll('[data-note-id]').forEach((row) => {
        const n = nextCfg.notes.find((x) => x.id === row.dataset.noteId);
        if (n) {
          n.date = row.querySelector('.js-n-date').value.trim();
          n.title = row.querySelector('.js-n-title').value.trim();
          n.body = row.querySelector('.js-n-body').value.trim();
        }
      });
      commit(nextCfg, 'Catatan Home disimpan');
      toast('Catatan Home diperbarui!');
    });
  }

  /* ==================== TAB 5: SOSIAL MEDIA ==================== */
  function renderSocial() {
    const cfg = getCfg();

    panelEl.innerHTML = `
      <div class="panel-card">
        <h3>Kelola Kanal Sosial (${cfg.socials.length})</h3>
        <div style="display:flex;flex-direction:column;gap:0.7rem;" id="soc-editor-list">
          ${cfg.socials.map((s, idx) => `
            <div class="admin-track-item" data-soc-id="${esc(s.id)}">
              <div class="admin-track-head">
                <strong>${esc(s.name)}</strong>
                <div class="admin-track-actions">
                  <button type="button" class="btn btn-sm js-s-toggle">${s.enabled ? 'Aktif' : 'Nonaktif'}</button>
                  <button type="button" class="btn btn-sm js-s-up" ${idx <= 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="btn btn-sm js-s-down" ${idx >= cfg.socials.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="btn btn-sm btn-danger js-s-del">Hapus</button>
                </div>
              </div>
              <div class="field-grid is-2col">
                <input class="input js-s-name" value="${esc(s.name)}" placeholder="Nama kanal" />
                <input class="input js-s-handle" value="${esc(s.handle)}" placeholder="Username / Email" />
              </div>
              <input class="input js-s-url" value="${esc(s.url)}" placeholder="https://... atau mailto:..." />
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="soc-add">+ Tambah Kanal</button>
          <button type="button" class="btn btn-sm btn-primary" id="soc-save">Simpan Semua Kanal</button>
        </div>
      </div>
    `;

    panelEl.querySelectorAll('[data-soc-id]').forEach((row) => {
      const id = row.dataset.socId;
      row.querySelector('.js-s-toggle')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        const s = nextCfg.socials.find((x) => x.id === id);
        if (s) s.enabled = !s.enabled;
        commit(nextCfg, `Status kanal ${s?.name} diubah`);
        renderSocial();
      });
      row.querySelector('.js-s-up')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        const i = nextCfg.socials.findIndex((x) => x.id === id);
        if (i > 0) {
          const [m] = nextCfg.socials.splice(i, 1);
          nextCfg.socials.splice(i - 1, 0, m);
          commit(nextCfg, 'Urutan sosial media diperbarui');
          renderSocial();
        }
      });
      row.querySelector('.js-s-down')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        const i = nextCfg.socials.findIndex((x) => x.id === id);
        if (i >= 0 && i < nextCfg.socials.length - 1) {
          const [m] = nextCfg.socials.splice(i, 1);
          nextCfg.socials.splice(i + 1, 0, m);
          commit(nextCfg, 'Urutan sosial media diperbarui');
          renderSocial();
        }
      });
      row.querySelector('.js-s-del')?.addEventListener('click', () => {
        const nextCfg = getCfg();
        nextCfg.socials = nextCfg.socials.filter((x) => x.id !== id);
        commit(nextCfg, 'Kanal sosial dihapus');
        renderSocial();
      });
    });

    panelEl.querySelector('#soc-add')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      nextCfg.socials.push({ id: StorageDB.uid('soc'), platform: 'link', name: 'Kanal Baru', handle: '@username', url: 'https://', enabled: true });
      commit(nextCfg, 'Kanal sosial baru ditambahkan');
      renderSocial();
    });

    panelEl.querySelector('#soc-save')?.addEventListener('click', () => {
      const nextCfg = getCfg();
      panelEl.querySelectorAll('[data-soc-id]').forEach((row) => {
        const s = nextCfg.socials.find((x) => x.id === row.dataset.socId);
        if (s) {
          s.name = row.querySelector('.js-s-name').value.trim() || 'Kanal';
          s.handle = row.querySelector('.js-s-handle').value.trim();
          s.url = row.querySelector('.js-s-url').value.trim();
        }
      });
      commit(nextCfg, 'Tautan sosial media disimpan');
      toast('Semua kanal sosial berhasil disimpan!');
    });
  }

  /* ==================== TAB 6: APPEARANCE, SFX & SISTEM ==================== */
  async function renderSystem() {
    const cfg = getCfg();
    const ap = cfg.appearance;
    const sys = cfg.system;
    const curUser = await StorageDB.getAdminUsername();
    const mStatus = MotionEngine.getStatus();

    panelEl.innerHTML = `
      <div class="panel-card">
        <h3>Visual Liquid Glass</h3>
        <div class="field-grid is-2col">
          <div class="field">
            <label for="ap-theme">Tema</label>
            <select class="select" id="ap-theme">
              <option value="dusk" ${ap.theme === 'dusk' ? 'selected' : ''}>Dusk (Gelap Laut)</option>
              <option value="frost" ${ap.theme === 'frost' ? 'selected' : ''}>Frost (Terang Glasial)</option>
            </select>
          </div>
          <div class="field">
            <label for="ap-dock-mode">Mode Dock Bawah</label>
            <select class="select" id="ap-dock-mode">
              <option value="combined" ${ap.dockMode === 'combined' ? 'selected' : ''}>Gabungan (Bottom Tab Bar + Floating Pill)</option>
              <option value="pill-only" ${ap.dockMode === 'pill-only' ? 'selected' : ''}>Hanya Floating Pill</option>
              <option value="tabs-only" ${ap.dockMode === 'tabs-only' ? 'selected' : ''}>Hanya Bottom Tab Bar</option>
            </select>
          </div>
        </div>
        <div class="field-grid is-2col">
          <div class="field">
            <label>Blur Kaca (<span id="ap-blur-v">${ap.blur}px</span>)</label>
            <input type="range" class="range-slider" id="ap-blur" min="8" max="40" step="1" value="${ap.blur}" />
          </div>
          <div class="field">
            <label>Transparansi Kaca (<span id="ap-alpha-v">${ap.alpha}</span>)</label>
            <input type="range" class="range-slider" id="ap-alpha" min="0.04" max="0.22" step="0.005" value="${ap.alpha}" />
          </div>
        </div>
        <div class="field">
          <label>Intensitas Caustics Cahaya (<span id="ap-caust-v">${Math.round(ap.caustics * 100)}%</span>)</label>
          <input type="range" class="range-slider" id="ap-caust" min="0" max="1" step="0.05" value="${ap.caustics}" />
        </div>
        <div class="toggle-row">
          <div><span>Dock Mengecil Halus saat Scroll Turun</span><small>Memberi ruang baca lebih lega di layar ponsel.</small></div>
          <div id="sw-dock-compact"></div>
        </div>
      </div>

      <div class="panel-card">
        <h3>Motion, Scroll (GSAP + Lenis) &amp; SFX</h3>
        <div class="toggle-row">
          <div><span>Lenis Smooth Scroll</span><small>Gerak gulir halus tersinkron dengan GSAP ScrollTrigger.</small></div>
          <div id="sw-lenis"></div>
        </div>
        <div class="field-grid is-2col">
          <div class="field">
            <label for="ap-motion">Karakter Animasi</label>
            <select class="select" id="ap-motion">
              <option value="calm" ${ap.motionIntensity === 'calm' ? 'selected' : ''}>Calm (Tenang)</option>
              <option value="balanced" ${ap.motionIntensity === 'balanced' ? 'selected' : ''}>Balanced (Seimbang)</option>
              <option value="snappy" ${ap.motionIntensity === 'snappy' ? 'selected' : ''}>Snappy (Cepat)</option>
            </select>
          </div>
          <div class="field">
            <label for="ap-sfx-pack">Paket Sound Engine Klik</label>
            <select class="select" id="ap-sfx-pack">
              <option value="crystal" ${ap.sfxPack === 'crystal' ? 'selected' : ''}>Liquid Crystal</option>
              <option value="ceramic" ${ap.sfxPack === 'ceramic' ? 'selected' : ''}>Ceramic</option>
            </select>
          </div>
        </div>
        <div class="toggle-row">
          <div><span>Efek Suara Klik</span><small>Umpan balik audio halus saat menekan tombol &amp; tab.</small></div>
          <div id="sw-sfx"></div>
        </div>
        <div class="field">
          <label>Volume SFX (<span id="ap-sfxv-v">${Math.round(ap.sfxVolume * 100)}%</span>)</label>
          <input type="range" class="range-slider" id="ap-sfxv" min="0" max="1" step="0.05" value="${ap.sfxVolume}" />
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-primary" id="ap-save">Simpan Tampilan &amp; Motion</button>
          <button type="button" class="btn btn-sm" id="ap-replay">Replay Animasi Scroll</button>
        </div>
      </div>

      <div class="panel-card">
        <h3>Keamanan Admin (SHA-256 + Salt)</h3>
        <div class="field-grid is-2col">
          <div class="field"><label>Username Baru (sekarang: ${esc(curUser)})</label><input class="input" id="sec-user" value="${esc(curUser)}" /></div>
          <div class="field"><label>Password Baru</label><input class="input" id="sec-pass" type="password" placeholder="Minimal 6 karakter" /></div>
        </div>
        <div class="toggle-row">
          <div><span>Ingat Sesi Admin di Browser Ini</span><small>Matikan jika memakai perangkat bersama.</small></div>
          <div id="sw-persist"></div>
        </div>
        <button type="button" class="btn btn-sm btn-primary" id="sec-save" style="align-self:flex-start;">Perbarui Login</button>
      </div>

      <div class="panel-card">
        <h3>Maintenance, Diagnostik &amp; Backup JSON</h3>
        <div class="toggle-row">
          <div><span>Maintenance Mode</span><small>Admin yang login tetap bisa melihat situs normal.</small></div>
          <div id="sw-maint"></div>
        </div>
        <div class="field">
          <label>Pesan Maintenance</label>
          <input class="input" id="sys-maint-msg" value="${esc(sys.maintenanceMessage)}" />
        </div>
        <div style="font-size:0.78rem;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:0.6rem;">
          <span>IndexedDB: <strong style="color:var(--good);">${'indexedDB' in window ? 'OK' : 'Tidak ada'}</strong></span>
          <span>GSAP: <strong style="color:${mStatus.gsapLoaded ? 'var(--good)' : 'var(--warn)'};">${mStatus.gsapLoaded ? 'Aktif' : 'Fallback IO'}</strong></span>
          <span>ScrollTrigger: <strong style="color:${mStatus.scrollTriggerLoaded ? 'var(--good)' : 'var(--warn)'};">${mStatus.scrollTriggerLoaded ? 'Aktif' : 'Fallback'}</strong></span>
          <span>Lenis: <strong style="color:${mStatus.lenisActive ? 'var(--good)' : 'var(--warn)'};">${mStatus.lenisActive ? 'Aktif' : 'Nonaktif / Offline'}</strong></span>
          <span>WebCrypto: <strong style="color:var(--good);">${window.crypto && crypto.subtle ? 'Native' : 'Fallback JS'}</strong></span>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="sys-export">Export Backup JSON</button>
          <button type="button" class="btn btn-sm" id="sys-import-btn">Import Backup JSON</button>
          <input type="file" id="sys-import-file" hidden accept=".json,application/json" />
          <button type="button" class="btn btn-sm btn-danger" id="sys-reset">Reset Pengaturan Default</button>
        </div>
        <small class="muted">Catatan: Backup JSON hanya menyimpan konfigurasi teks/tema/sosial. File audio tetap aman di IndexedDB.</small>
      </div>
    `;

    panelEl.querySelector('#sw-dock-compact').appendChild(makeSwitch(ap.dockCompactScroll, (v) => {
      const n = getCfg(); n.appearance.dockCompactScroll = v; commit(n, `Compact dock saat scroll: ${v}`);
    }));
    panelEl.querySelector('#sw-lenis').appendChild(makeSwitch(ap.lenisEnabled, (v) => {
      const n = getCfg(); n.appearance.lenisEnabled = v; commit(n, `Lenis smooth scroll: ${v}`);
    }));
    panelEl.querySelector('#sw-sfx').appendChild(makeSwitch(ap.sfxEnabled, (v) => {
      const n = getCfg(); n.appearance.sfxEnabled = v; commit(n, `SFX klik: ${v}`);
    }));
    panelEl.querySelector('#sw-persist').appendChild(makeSwitch(sys.persistAdminSession, (v) => {
      const n = getCfg(); n.system.persistAdminSession = v; commit(n, `Persist session: ${v}`);
    }));
    panelEl.querySelector('#sw-maint').appendChild(makeSwitch(sys.maintenance, (v) => {
      const n = getCfg(); n.system.maintenance = v; n.system.maintenanceMessage = panelEl.querySelector('#sys-maint-msg').value.trim();
      commit(n, `Maintenance mode: ${v ? 'ON' : 'OFF'}`);
      toast(`Maintenance mode ${v ? 'diaktifkan' : 'dimatikan'}.`);
    }));

    panelEl.querySelector('#ap-blur')?.addEventListener('input', (e) => {
      panelEl.querySelector('#ap-blur-v').textContent = `${e.target.value}px`;
      document.documentElement.style.setProperty('--glass-blur', `${e.target.value}px`);
    });
    panelEl.querySelector('#ap-alpha')?.addEventListener('input', (e) => {
      panelEl.querySelector('#ap-alpha-v').textContent = e.target.value;
      document.documentElement.style.setProperty('--glass-alpha', e.target.value);
    });
    panelEl.querySelector('#ap-caust')?.addEventListener('input', (e) => {
      panelEl.querySelector('#ap-caust-v').textContent = `${Math.round(e.target.value * 100)}%`;
      CausticsEngine.configure({ nextIntensity: Number(e.target.value) });
    });
    panelEl.querySelector('#ap-sfxv')?.addEventListener('input', (e) => {
      panelEl.querySelector('#ap-sfxv-v').textContent = `${Math.round(e.target.value * 100)}%`;
    });

    panelEl.querySelector('#ap-save')?.addEventListener('click', () => {
      const n = getCfg();
      n.appearance.theme = panelEl.querySelector('#ap-theme').value;
      n.appearance.dockMode = panelEl.querySelector('#ap-dock-mode').value;
      n.appearance.blur = Number(panelEl.querySelector('#ap-blur').value);
      n.appearance.alpha = Number(panelEl.querySelector('#ap-alpha').value);
      n.appearance.caustics = Number(panelEl.querySelector('#ap-caust').value);
      n.appearance.motionIntensity = panelEl.querySelector('#ap-motion').value;
      n.appearance.sfxPack = panelEl.querySelector('#ap-sfx-pack').value;
      n.appearance.sfxVolume = Number(panelEl.querySelector('#ap-sfxv').value);
      n.system.maintenanceMessage = panelEl.querySelector('#sys-maint-msg').value.trim();
      commit(n, 'Pengaturan Appearance & Motion disimpan');
      toast('Tampilan & animasi diperbarui!');
    });

    panelEl.querySelector('#ap-replay')?.addEventListener('click', () => {
      close();
      setTimeout(() => MotionEngine.replay(), 220);
    });

    panelEl.querySelector('#sec-save')?.addEventListener('click', async () => {
      const u = panelEl.querySelector('#sec-user').value.trim();
      const pw = panelEl.querySelector('#sec-pass').value;
      if (!u || pw.length < 6) {
        toast('Username wajib diisi dan password minimal 6 karakter.', 'error');
        return;
      }
      await StorageDB.updateCredentials(u, pw);
      toast('Username & password admin berhasil diperbarui!');
      panelEl.querySelector('#sec-pass').value = '';
    });

    panelEl.querySelector('#sys-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(getCfg(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `belief-web-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      StorageDB.addLog('Backup JSON diunduh');
      toast('Backup JSON berhasil diunduh.');
    });

    const impInput = panelEl.querySelector('#sys-import-file');
    panelEl.querySelector('#sys-import-btn')?.addEventListener('click', () => impInput.click());
    impInput?.addEventListener('change', async () => {
      const f = impInput.files && impInput.files[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
          throw new Error('Struktur JSON tidak valid');
        }
        // Preserve existing local file tracks if backup doesn't include them
        const currentFiles = getCfg().music.tracks.filter((t) => t.source === 'file');
        const incomingTracks = Array.isArray(parsed.music?.tracks) ? parsed.music.tracks : [];
        const incomingIds = new Set(incomingTracks.map((t) => t.id));
        const mergedTracks = [...currentFiles.filter((t) => !incomingIds.has(t.id)), ...incomingTracks];
        parsed.music = { ...(parsed.music || {}), tracks: mergedTracks };
        commit(parsed, 'Backup JSON diimpor');
        await PlayerEngine.setTracks(parsed.music.tracks);
        toast('Backup JSON berhasil diterapkan (file audio lokal tetap aman).');
        renderSystem();
      } catch (err) {
        toast(`Gagal impor JSON: ${err.message}`, 'error');
      }
      impInput.value = '';
    });

    panelEl.querySelector('#sys-reset')?.addEventListener('click', async () => {
      if (!window.confirm('Reset pengaturan tampilan, teks, dan sosial ke default? File musik di IndexedDB tetap tersimpan.')) return;
      const currentFiles = getCfg().music.tracks.filter((t) => t.source === 'file');
      const def = StorageDB.createDefaultConfig();
      def.music.tracks = [...currentFiles, ...def.music.tracks];
      commit(def, 'Pengaturan direset ke default');
      await PlayerEngine.setTracks(def.music.tracks);
      toast('Pengaturan dikembalikan ke default.');
      renderSystem();
    });
  }

  function renderActivePanel() {
    if (activeTab === 'overview') return renderOverview();
    if (activeTab === 'backsound') return renderBacksound();
    if (activeTab === 'music') return renderMusic();
    if (activeTab === 'profile') return renderProfile();
    if (activeTab === 'social') return renderSocial();
    if (activeTab === 'system') return renderSystem();
  }

  function open(initialTab = 'overview') {
    activeTab = initialTab;
    isOpen = true;
    backdrop.hidden = false;
    if (window.MotionEngine) MotionEngine.lockScroll(true);

    const cfg = getCfg();
    const authed = StorageDB.isAdminSessionActive(cfg.system.persistAdminSession);
    loginBox.hidden = authed;
    dialog.hidden = !authed;
    if (authed) {
      renderTabs();
      renderActivePanel();
    } else {
      document.getElementById('login-error').textContent = '';
      setTimeout(() => document.getElementById('login-user')?.focus(), 80);
    }
  }

  function close() {
    isOpen = false;
    backdrop.hidden = true;
    if (window.MotionEngine) MotionEngine.lockScroll(false);
  }

  function init(hooks) {
    if (hooks && hooks.getConfig) getCfg = hooks.getConfig;
    if (hooks && hooks.saveConfig) saveCfg = hooks.saveConfig;

    loginBox?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = document.getElementById('login-user').value.trim();
      const p = document.getElementById('login-pass').value;
      const ok = await StorageDB.verifyCredentials(u, p);
      if (!ok) {
        document.getElementById('login-error').textContent = 'Username atau password salah.';
        return;
      }
      const cfg = getCfg();
      StorageDB.setAdminSession(true, cfg.system.persistAdminSession);
      StorageDB.addLog(`Admin masuk (${u})`);
      document.getElementById('login-pass').value = '';
      loginBox.hidden = true;
      dialog.hidden = false;
      renderTabs();
      renderActivePanel();
      if (window.appRefreshMaintenance) window.appRefreshMaintenance();
      toast('Selamat datang di Admin Studio.');
    });

    document.getElementById('btn-login-close')?.addEventListener('click', close);
    document.getElementById('btn-admin-close')?.addEventListener('click', close);
    document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
      StorageDB.setAdminSession(false, false);
      StorageDB.addLog('Admin keluar');
      close();
      if (window.appRefreshMaintenance) window.appRefreshMaintenance();
      toast('Berhasil keluar dari Admin Studio.');
    });

    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) close();
    });
  }

  window.AdminStudio = { init, open, close };
})(window);
