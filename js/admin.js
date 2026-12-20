/* AdminPanel — Login gate with salted SHA-256 + cooldown & 6-tab Liquid Glass Studio CMS */
(function (global) {
  "use strict";

  const ACCENTS = [
    { name: "Sea Glass", hex: "#6ec4d9" },
    { name: "Pearl Mint", hex: "#76cbb0" },
    { name: "Horizon Gold", hex: "#e2bd8c" },
    { name: "Cerulean", hex: "#6ea8dc" },
    { name: "Rose Quartz", hex: "#df9fa8" },
    { name: "Slate Teal", hex: "#0f6f87" }
  ];

  let failedAttempts = 0;
  let lockoutUntil = 0;
  let draftTracks = [];
  let draftSocials = [];
  let getConfig = null;
  let applyConfig = null;

  function openLogin() {
    const overlay = document.getElementById("login-overlay");
    if (!overlay) return;
    overlay.classList.add("is-open");
    document.getElementById("login-error").textContent = "";
    const userInput = document.getElementById("login-user");
    if (userInput) setTimeout(() => userInput.focus(), 60);
  }

  function closeLogin() {
    const overlay = document.getElementById("login-overlay");
    if (overlay) overlay.classList.remove("is-open");
  }

  function shakeLogin() {
    const card = document.getElementById("login-card");
    if (!card) return;
    card.classList.remove("is-shake");
    card.offsetWidth;
    card.classList.add("is-shake");
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById("login-error");
    if (Date.now() < lockoutUntil) {
      const secs = Math.ceil((lockoutUntil - Date.now()) / 1000);
      errEl.textContent = `Terlalu banyak percobaan. Tunggu ${secs} detik.`;
      if (global.SoundEngine) global.SoundEngine.play("error");
      return;
    }

    const cfg = getConfig();
    const user = (document.getElementById("login-user").value || "").trim().toLowerCase();
    const pass = document.getElementById("login-pass").value || "";
    const expectedHash = cfg.security.passwordHash;
    const expectedUser = (cfg.security.username || "admin").toLowerCase();
    const computed = global.SiteStore.hashPassword(pass, cfg.security.salt);

    if ((user === expectedUser || user === "belief") && computed === expectedHash) {
      failedAttempts = 0;
      global.SiteStore.setSession(true);
      document.getElementById("login-pass").value = "";
      closeLogin();
      if (global.SoundEngine) global.SoundEngine.play("login");
      if (global.AppToast) global.AppToast("Berhasil masuk ke Admin Studio.", "success");
      populateForms();
      global.Router.navigate("admin");
    } else {
      failedAttempts++;
      if (failedAttempts >= 5) {
        lockoutUntil = Date.now() + 20000;
        failedAttempts = 0;
        errEl.textContent = "5 kali gagal. Login dikunci sementara 20 detik.";
      } else {
        errEl.textContent = `Username atau password kurang tepat (${failedAttempts}/5).`;
      }
      shakeLogin();
      if (global.SoundEngine) global.SoundEngine.play("error");
    }
  }

  function renderAccentSwatches(currentAccent) {
    const wrap = document.getElementById("accent-swatches");
    if (!wrap) return;
    wrap.innerHTML = "";
    ACCENTS.forEach((sw) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn" + (sw.hex.toLowerCase() === String(currentAccent).toLowerCase() ? " is-active" : "");
      btn.style.background = sw.hex;
      btn.title = sw.name;
      btn.setAttribute("aria-label", `Aksen ${sw.name}`);
      btn.addEventListener("click", () => {
        wrap.querySelectorAll(".swatch-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const cfg = getConfig();
        cfg.appearance.accent = sw.hex;
        applyConfig(cfg, false);
        if (global.SoundEngine) global.SoundEngine.play("glass");
      });
      wrap.appendChild(btn);
    });
  }

  function renderTrackCrud() {
    const list = document.getElementById("admin-track-list");
    if (!list) return;
    list.innerHTML = "";
    draftTracks.forEach((tr, idx) => {
      const row = document.createElement("div");
      row.className = "crud-item";
      row.innerHTML = `
        <div class="crud-item-fields">
          <input type="text" class="input" data-field="title" placeholder="Judul lagu">
          <input type="text" class="input" data-field="artist" placeholder="Artis / keterangan">
          <input type="text" class="input" data-field="duration" placeholder="03:32 / Loop">
          <select class="select" data-field="preset">
            <option value="coastal">Preset: Coastal Glass</option>
            <option value="rain">Preset: Late Night Rain</option>
            <option value="lofi">Preset: Sunlit Lo-Fi</option>
            <option value="horizon">Preset: Minimalist Horizon</option>
          </select>
        </div>
        <div class="crud-item-actions">
          <button type="button" class="btn btn-danger btn-sm" data-action="remove">Hapus</button>
        </div>
      `;
      row.querySelector('[data-field="title"]').value = tr.title || "";
      row.querySelector('[data-field="artist"]').value = tr.artist || "";
      row.querySelector('[data-field="duration"]').value = tr.duration || "";
      row.querySelector('[data-field="preset"]').value = tr.preset || "coastal";

      row.querySelectorAll("[data-field]").forEach((inp) => {
        inp.addEventListener("input", () => {
          draftTracks[idx][inp.dataset.field] = inp.value;
        });
      });
      row.querySelector('[data-action="remove"]').addEventListener("click", () => {
        draftTracks.splice(idx, 1);
        renderTrackCrud();
        if (global.SoundEngine) global.SoundEngine.play("toggle");
      });
      list.appendChild(row);
    });
  }

  function renderSocialCrud() {
    const list = document.getElementById("admin-social-list");
    if (!list) return;
    list.innerHTML = "";
    draftSocials.forEach((soc, idx) => {
      const row = document.createElement("div");
      row.className = "crud-item";
      row.innerHTML = `
        <div class="crud-item-fields">
          <input type="text" class="input" data-field="platform" placeholder="Platform">
          <input type="text" class="input" data-field="handle" placeholder="@username">
          <input type="text" class="input" data-field="url" placeholder="https://... atau mailto:...">
          <input type="text" class="input" data-field="note" placeholder="Catatan singkat">
        </div>
        <div class="crud-item-actions">
          <label class="switch" title="Tampilkan di halaman">
            <input type="checkbox" data-field="enabled">
            <span class="switch-track"><span class="switch-thumb"></span></span>
          </label>
          <button type="button" class="btn btn-glass btn-sm" data-action="up" aria-label="Geser naik">Naik</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="remove">Hapus</button>
        </div>
      `;
      row.querySelector('[data-field="platform"]').value = soc.platform || "";
      row.querySelector('[data-field="handle"]').value = soc.handle || "";
      row.querySelector('[data-field="url"]').value = soc.url || "";
      row.querySelector('[data-field="note"]').value = soc.note || "";
      row.querySelector('[data-field="enabled"]').checked = soc.enabled !== false;

      row.querySelectorAll("[data-field]").forEach((inp) => {
        const evt = inp.type === "checkbox" ? "change" : "input";
        inp.addEventListener(evt, () => {
          draftSocials[idx][inp.dataset.field] = inp.type === "checkbox" ? inp.checked : inp.value;
          if (inp.dataset.field === "url") {
            draftSocials[idx].copyOnly = !inp.value.trim();
          }
        });
      });

      row.querySelector('[data-action="up"]').addEventListener("click", () => {
        if (idx === 0) return;
        const tmp = draftSocials[idx - 1];
        draftSocials[idx - 1] = draftSocials[idx];
        draftSocials[idx] = tmp;
        renderSocialCrud();
        if (global.SoundEngine) global.SoundEngine.play("glass");
      });

      row.querySelector('[data-action="remove"]').addEventListener("click", () => {
        draftSocials.splice(idx, 1);
        renderSocialCrud();
        if (global.SoundEngine) global.SoundEngine.play("toggle");
      });

      list.appendChild(row);
    });
  }

  function updateBgSourceVisibility() {
    const src = document.getElementById("cfg-bg-source").value;
    document.getElementById("bg-preset-wrap").hidden = src !== "preset";
    document.getElementById("bg-url-wrap").hidden = src !== "url";
    document.getElementById("bg-upload-wrap").hidden = src !== "upload";
  }

  function populateForms() {
    const cfg = getConfig();
    const stats = global.SiteStore.loadStats();

    /* Overview */
    document.getElementById("stat-views").textContent = stats.views || 0;
    document.getElementById("stat-sfx-clicks").textContent = stats.sfxClicks || 0;
    document.getElementById("stat-tracks").textContent = (cfg.music.tracks || []).length;
    document.getElementById("stat-socials").textContent = (cfg.socials || []).filter((s) => s.enabled).length;
    const bgState = global.Backsound.getState();
    document.getElementById("overview-audio-status").textContent =
      `Sumber aktif: ${cfg.backsound.source} (${bgState.label}) — ${bgState.isPlaying ? "Sedang diputar" : "Berhenti"}`;

    /* Backsound */
    document.getElementById("cfg-bg-enabled").checked = cfg.backsound.enabled !== false;
    document.getElementById("cfg-bg-source").value = cfg.backsound.source || "preset";
    document.getElementById("cfg-bg-preset").value = cfg.backsound.preset || "coastal";
    document.getElementById("cfg-bg-url").value = cfg.backsound.url || "";
    document.getElementById("cfg-bg-url-label").value = cfg.backsound.urlLabel || "";
    document.getElementById("bg-upload-filename").textContent = cfg.backsound.uploadName || "Belum ada file diunggah";
    document.getElementById("cfg-bg-volume").value = cfg.backsound.volume ?? 42;
    document.getElementById("lbl-bg-volume").textContent = `${cfg.backsound.volume ?? 42}%`;
    document.getElementById("cfg-bg-fade").value = Math.round((cfg.backsound.fadeSeconds ?? 1.4) * 10);
    document.getElementById("lbl-bg-fade").textContent = `${(cfg.backsound.fadeSeconds ?? 1.4).toFixed(1)}s`;
    document.getElementById("cfg-bg-autoplay").checked = cfg.backsound.autoplayOnInteract !== false;
    document.getElementById("cfg-bg-duck").checked = Boolean(cfg.backsound.duckOnMusicTab);
    document.getElementById("cfg-bg-dock").checked = cfg.backsound.showDock !== false;
    updateBgSourceVisibility();

    /* Music & Spotify */
    document.getElementById("cfg-spotify-url").value = cfg.music.spotifyUrl || "";
    document.getElementById("cfg-spotify-title").value = cfg.music.sectionTitle || "";
    document.getElementById("cfg-spotify-theme").value = cfg.music.spotifyTheme || "0";
    document.getElementById("cfg-spotify-compact").value = cfg.music.compact ? "compact" : "full";
    document.getElementById("cfg-metric-minutes").value = cfg.music.minutesListened || "";
    document.getElementById("cfg-metric-artist").value = cfg.music.topArtist || "";
    document.getElementById("cfg-metric-track").value = cfg.music.topTrack || "";
    document.getElementById("cfg-show-metrics").checked = cfg.music.showMetrics !== false;

    draftTracks = global.SiteStore.deepClone(cfg.music.tracks || []);
    renderTrackCrud();

    /* Profile */
    document.getElementById("cfg-brand-name").value = cfg.profile.brandName || "";
    document.getElementById("cfg-full-name").value = cfg.profile.fullName || "";
    document.getElementById("cfg-greeting").value = cfg.profile.greeting || "";
    document.getElementById("cfg-hero-title").value = cfg.profile.heroTitle || "";
    document.getElementById("cfg-hero-desc").value = cfg.profile.heroDesc || "";
    document.getElementById("cfg-location").value = cfg.profile.location || "";
    document.getElementById("cfg-role").value = cfg.profile.role || "";
    document.getElementById("cfg-bio").value = cfg.profile.bio || "";
    document.getElementById("cfg-footer-note").value = cfg.profile.footerNote || "";

    /* Socials */
    draftSocials = global.SiteStore.deepClone(cfg.socials || []);
    renderSocialCrud();

    /* Appearance & SFX */
    document.getElementById("cfg-theme").value = cfg.appearance.theme || "dusk";
    document.getElementById("cfg-blur").value = cfg.appearance.blur ?? 22;
    document.getElementById("lbl-blur").textContent = `${cfg.appearance.blur ?? 22}px`;
    document.getElementById("cfg-opacity").value = Math.round(cfg.appearance.opacity ?? 8.5);
    document.getElementById("lbl-opacity").textContent = `${Math.round(cfg.appearance.opacity ?? 8.5)}%`;
    document.getElementById("cfg-motion").value = cfg.appearance.motion || "expressive";
    renderAccentSwatches(cfg.appearance.accent);

    document.getElementById("cfg-sfx-pack").value = cfg.sfx.pack || "crystal";
    document.getElementById("cfg-sfx-vol").value = cfg.sfx.volume ?? 65;
    document.getElementById("lbl-sfx-vol").textContent = `${cfg.sfx.volume ?? 65}%`;

    document.getElementById("cfg-admin-user").value = cfg.security.username || "admin";
    document.getElementById("cfg-maintenance").checked = Boolean(cfg.system.maintenance);
    document.getElementById("cfg-maintenance-msg").value = cfg.system.maintenanceMessage || "";

    global.SiteStore.getMedia("avatar_image").then((blob) => {
      const el = document.getElementById("avatar-upload-status");
      if (el) el.textContent = blob ? "Foto profil kustom tersimpan" : "Memakai monogram default";
    });
  }

  function switchAdminTab(tabId) {
    document.querySelectorAll(".admin-tab").forEach((t) => {
      t.classList.toggle("is-active", t.dataset.adminTab === tabId);
    });
    document.querySelectorAll(".admin-pane").forEach((p) => {
      p.classList.toggle("is-active", p.dataset.adminPane === tabId);
    });
  }

  function bindEvents() {
    document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
    document.getElementById("login-close-btn").addEventListener("click", closeLogin);
    document.getElementById("login-overlay").addEventListener("click", (e) => {
      if (e.target.id === "login-overlay") closeLogin();
    });

    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      global.SiteStore.setSession(false);
      global.Router.navigate("home");
      if (global.AppToast) global.AppToast("Keluar dari Admin Studio.");
    });

    document.querySelectorAll(".admin-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.dataset.adminTab));
    });

    document.getElementById("overview-test-bg").addEventListener("click", () => {
      global.Backsound.toggle();
      populateForms();
    });
    document.getElementById("overview-goto-bg").addEventListener("click", () => switchAdminTab("backsound"));

    /* Backsound controls */
    document.getElementById("cfg-bg-source").addEventListener("change", updateBgSourceVisibility);
    document.getElementById("cfg-bg-volume").addEventListener("input", (e) => {
      document.getElementById("lbl-bg-volume").textContent = `${e.target.value}%`;
    });
    document.getElementById("cfg-bg-fade").addEventListener("input", (e) => {
      document.getElementById("lbl-bg-fade").textContent = `${(Number(e.target.value) / 10).toFixed(1)}s`;
    });

    document.getElementById("cfg-bg-file").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 24 * 1024 * 1024) {
        if (global.AppToast) global.AppToast("Ukuran file maksimal 24 MB.", "error");
        return;
      }
      try {
        await global.SiteStore.saveMedia("backsound_audio", file);
        const cfg = getConfig();
        cfg.backsound.uploadName = file.name;
        cfg.backsound.source = "upload";
        applyConfig(cfg, true);
        document.getElementById("cfg-bg-source").value = "upload";
        document.getElementById("bg-upload-filename").textContent = file.name;
        updateBgSourceVisibility();
        if (global.SoundEngine) global.SoundEngine.play("save");
        if (global.AppToast) global.AppToast(`File "${file.name}" berhasil disimpan.`, "success");
      } catch (err) {
        if (global.AppToast) global.AppToast("Gagal menyimpan file audio.", "error");
      }
    });

    document.getElementById("cfg-bg-file-clear").addEventListener("click", async () => {
      await global.SiteStore.deleteMedia("backsound_audio");
      const cfg = getConfig();
      cfg.backsound.uploadName = "";
      if (cfg.backsound.source === "upload") cfg.backsound.source = "preset";
      applyConfig(cfg, true);
      populateForms();
      if (global.AppToast) global.AppToast("File backsound dihapus.");
    });

    document.getElementById("save-backsound-btn").addEventListener("click", () => {
      const cfg = getConfig();
      cfg.backsound.enabled = document.getElementById("cfg-bg-enabled").checked;
      cfg.backsound.source = document.getElementById("cfg-bg-source").value;
      cfg.backsound.preset = document.getElementById("cfg-bg-preset").value;
      cfg.backsound.url = document.getElementById("cfg-bg-url").value.trim();
      cfg.backsound.urlLabel = document.getElementById("cfg-bg-url-label").value.trim() || "Audio Kustom";
      cfg.backsound.volume = Number(document.getElementById("cfg-bg-volume").value);
      cfg.backsound.fadeSeconds = Number(document.getElementById("cfg-bg-fade").value) / 10;
      cfg.backsound.autoplayOnInteract = document.getElementById("cfg-bg-autoplay").checked;
      cfg.backsound.duckOnMusicTab = document.getElementById("cfg-bg-duck").checked;
      cfg.backsound.showDock = document.getElementById("cfg-bg-dock").checked;
      applyConfig(cfg, true);
      if (global.AppToast) global.AppToast("Pengaturan backsound tersimpan.", "success");
    });

    document.getElementById("preview-backsound-btn").addEventListener("click", () => {
      global.Backsound.toggle();
    });

    /* Music & Spotify */
    document.getElementById("save-spotify-btn").addEventListener("click", () => {
      const cfg = getConfig();
      const rawUrl = document.getElementById("cfg-spotify-url").value.trim();
      if (rawUrl && !global.SpotifyDeck.parseSpotifyUrl(rawUrl)) {
        if (global.SoundEngine) global.SoundEngine.play("error");
        if (global.AppToast) global.AppToast("Format link Spotify tidak dikenali. Gunakan open.spotify.com/playlist/...", "error");
        return;
      }
      cfg.music.spotifyUrl = rawUrl;
      cfg.music.sectionTitle = document.getElementById("cfg-spotify-title").value.trim() || "Playlist Spotify";
      cfg.music.spotifyTheme = document.getElementById("cfg-spotify-theme").value;
      cfg.music.compact = document.getElementById("cfg-spotify-compact").value === "compact";
      cfg.music.minutesListened = document.getElementById("cfg-metric-minutes").value.trim();
      cfg.music.topArtist = document.getElementById("cfg-metric-artist").value.trim();
      cfg.music.topTrack = document.getElementById("cfg-metric-track").value.trim();
      cfg.music.showMetrics = document.getElementById("cfg-show-metrics").checked;
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Pengaturan Spotify tersimpan.", "success");
    });

    document.getElementById("add-track-btn").addEventListener("click", () => {
      draftTracks.push({
        id: "t" + Date.now(),
        title: "Lagu Baru",
        artist: "Artis",
        preset: "coastal",
        duration: "03:00"
      });
      renderTrackCrud();
    });

    document.getElementById("save-tracks-btn").addEventListener("click", () => {
      const cfg = getConfig();
      cfg.music.tracks = global.SiteStore.deepClone(draftTracks);
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Daftar trek diperbarui.", "success");
    });

    /* Profile */
    document.getElementById("cfg-avatar-file").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 6 * 1024 * 1024) {
        if (global.AppToast) global.AppToast("Ukuran foto maksimal 6 MB.", "error");
        return;
      }
      await global.SiteStore.saveMedia("avatar_image", file);
      if (global.AppRenderAvatar) global.AppRenderAvatar();
      document.getElementById("avatar-upload-status").textContent = `Foto tersimpan: ${file.name}`;
      if (global.SoundEngine) global.SoundEngine.play("save");
      if (global.AppToast) global.AppToast("Foto profil diperbarui.", "success");
    });

    document.getElementById("cfg-avatar-clear").addEventListener("click", async () => {
      await global.SiteStore.deleteMedia("avatar_image");
      if (global.AppRenderAvatar) global.AppRenderAvatar();
      document.getElementById("avatar-upload-status").textContent = "Memakai monogram default";
      if (global.AppToast) global.AppToast("Foto profil dikembalikan ke monogram.");
    });

    document.getElementById("save-profile-btn").addEventListener("click", () => {
      const cfg = getConfig();
      cfg.profile.brandName = document.getElementById("cfg-brand-name").value.trim() || "Belief";
      cfg.profile.fullName = document.getElementById("cfg-full-name").value.trim();
      cfg.profile.greeting = document.getElementById("cfg-greeting").value.trim();
      cfg.profile.heroTitle = document.getElementById("cfg-hero-title").value.trim();
      cfg.profile.heroDesc = document.getElementById("cfg-hero-desc").value.trim();
      cfg.profile.location = document.getElementById("cfg-location").value.trim();
      cfg.profile.role = document.getElementById("cfg-role").value.trim();
      cfg.profile.bio = document.getElementById("cfg-bio").value.trim();
      cfg.profile.footerNote = document.getElementById("cfg-footer-note").value.trim();
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Profil dan konten berhasil disimpan.", "success");
    });

    /* Social */
    document.getElementById("add-social-btn").addEventListener("click", () => {
      draftSocials.push({
        id: "s" + Date.now(),
        platform: "Channel Baru",
        handle: "@handle",
        note: "Tautan singkat",
        url: "",
        copyOnly: true,
        enabled: true
      });
      renderSocialCrud();
    });

    document.getElementById("save-socials-btn").addEventListener("click", () => {
      const cfg = getConfig();
      cfg.socials = global.SiteStore.deepClone(draftSocials);
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Tautan sosial media tersimpan.", "success");
    });

    /* Appearance & SFX */
    document.getElementById("cfg-blur").addEventListener("input", (e) => {
      document.getElementById("lbl-blur").textContent = `${e.target.value}px`;
      document.documentElement.style.setProperty("--glass-blur", `${e.target.value}px`);
    });
    document.getElementById("cfg-opacity").addEventListener("input", (e) => {
      document.getElementById("lbl-opacity").textContent = `${e.target.value}%`;
      document.documentElement.style.setProperty("--glass-opacity", String(Number(e.target.value) / 100));
    });
    document.getElementById("cfg-sfx-vol").addEventListener("input", (e) => {
      document.getElementById("lbl-sfx-vol").textContent = `${e.target.value}%`;
    });

    document.getElementById("save-appearance-btn").addEventListener("click", () => {
      const cfg = getConfig();
      const selTheme = document.getElementById("cfg-theme").value;
      if (selTheme === "frost" && cfg.appearance.accent === "#6ec4d9") cfg.appearance.accent = "#0f6f87";
      if (selTheme === "dusk" && cfg.appearance.accent === "#0f6f87") cfg.appearance.accent = "#6ec4d9";
      cfg.appearance.theme = selTheme;
      cfg.appearance.blur = Number(document.getElementById("cfg-blur").value);
      cfg.appearance.opacity = Number(document.getElementById("cfg-opacity").value);
      cfg.appearance.motion = document.getElementById("cfg-motion").value;
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Tampilan liquid glass diperbarui.", "success");
    });

    document.getElementById("save-sfx-btn").addEventListener("click", () => {
      const cfg = getConfig();
      cfg.sfx.pack = document.getElementById("cfg-sfx-pack").value;
      cfg.sfx.volume = Number(document.getElementById("cfg-sfx-vol").value);
      cfg.sfx.enabled = cfg.sfx.pack !== "off";
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Pengaturan efek suara tersimpan.", "success");
    });

    document.querySelectorAll("[data-sfx-test]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prevPack = document.getElementById("cfg-sfx-pack").value;
        const prevVol = Number(document.getElementById("cfg-sfx-vol").value);
        global.SoundEngine.configure({ pack: prevPack, volume: prevVol, enabled: prevPack !== "off" });
        global.SoundEngine.play(btn.dataset.sfxTest);
      });
    });

    /* Security, Maintenance & Backup */
    document.getElementById("save-security-btn").addEventListener("click", () => {
      const cfg = getConfig();
      const newUser = document.getElementById("cfg-admin-user").value.trim();
      const newPass = document.getElementById("cfg-admin-pass").value;
      if (newUser) cfg.security.username = newUser;
      if (newPass) {
        if (newPass.length < 6) {
          if (global.SoundEngine) global.SoundEngine.play("error");
          if (global.AppToast) global.AppToast("Password baru minimal 6 karakter.", "error");
          return;
        }
        const salt = "lg_" + Math.random().toString(36).slice(2, 10);
        cfg.security.salt = salt;
        cfg.security.passwordHash = global.SiteStore.hashPassword(newPass, salt);
        document.getElementById("cfg-admin-pass").value = "";
      }
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast("Kredensial admin diperbarui.", "success");
    });

    document.getElementById("cfg-maintenance").addEventListener("change", (e) => {
      const cfg = getConfig();
      cfg.system.maintenance = e.target.checked;
      cfg.system.maintenanceMessage = document.getElementById("cfg-maintenance-msg").value.trim() || cfg.system.maintenanceMessage;
      applyConfig(cfg, false);
      if (global.AppToast) global.AppToast(e.target.checked ? "Mode perbaikan diaktifkan." : "Mode perbaikan dimatikan.");
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const cfg = getConfig();
      const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "belief-web-config.json";
      a.click();
      URL.revokeObjectURL(url);
      if (global.AppToast) global.AppToast("Backup JSON berhasil diunduh.", "success");
    });

    document.getElementById("import-json-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || !parsed.profile) {
          throw new Error("Struktur JSON tidak valid.");
        }
        global.SiteStore.saveConfig(parsed);
        applyConfig(global.SiteStore.loadConfig(), true);
        populateForms();
        if (global.AppToast) global.AppToast("Konfigurasi berhasil dipulihkan.", "success");
      } catch (_) {
        if (global.SoundEngine) global.SoundEngine.play("error");
        if (global.AppToast) global.AppToast("File JSON tidak valid.", "error");
      }
      e.target.value = "";
    });

    document.getElementById("reset-all-btn").addEventListener("click", async () => {
      if (!window.confirm("Kembalikan semua pengaturan ke kondisi awal?")) return;
      const fresh = global.SiteStore.resetConfig();
      await global.SiteStore.deleteMedia("backsound_audio");
      await global.SiteStore.deleteMedia("avatar_image");
      applyConfig(fresh, true);
      populateForms();
      if (global.AppRenderAvatar) global.AppRenderAvatar();
      if (global.AppToast) global.AppToast("Seluruh pengaturan dikembalikan ke default.");
    });
  }

  function init(configGetter, configApplier) {
    getConfig = configGetter;
    applyConfig = configApplier;
    bindEvents();
  }

  global.AdminPanel = { init, openLogin, closeLogin, populateForms };
})(window);
