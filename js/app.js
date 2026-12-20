/* App Bootstrap — Binds config to DOM, cursor specular/tilt, click ripples, SVG icons, and audio hooks */
(function (global) {
  "use strict";

  const ICONS = {
    play: '<polygon points="6 4 20 12 6 20 6 4"></polygon>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect>',
    sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path>',
    volOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>',
    volOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>',
    discord: '<path d="M8.5 14.5c.8 0 1.4-.7 1.4-1.5s-.6-1.5-1.4-1.5-1.4.7-1.4 1.5.6 1.5 1.4 1.5zm7 0c.8 0 1.4-.7 1.4-1.5s-.6-1.5-1.4-1.5-1.4.7-1.4 1.5.6 1.5 1.4 1.5z"/><path d="M20.3 7.1A16.5 16.5 0 0 0 16.2 5.8l-.2.5a15.2 15.2 0 0 0-8 0l-.2-.5a16.5 16.5 0 0 0-4.1 1.3C1.2 11 .5 14.8.8 18.5a16.7 16.7 0 0 0 5 2.5l.6-1.1a10.9 10.9 0 0 1-1.7-.8l.4-.3a11.7 11.7 0 0 0 13.8 0l.4.3c-.5.3-1.1.6-1.7.8l.6 1.1a16.7 16.7 0 0 0 5-2.5c.4-4.3-.7-8.1-2.9-11.4z" fill="none"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="3"></rect><path d="M3 8l9 6 9-6"></path>',
    spotify: '<circle cx="12" cy="12" r="9"></circle><path d="M8 10.5c2.7-.8 5.8-.6 8.3.8"></path><path d="M8.7 13.7c2.1-.6 4.6-.4 6.5.6"></path><path d="M9.5 16.6c1.5-.4 3.2-.2 4.6.5"></path>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none"></circle>',
    tiktok: '<path d="M14 4v11.5a3.5 3.5 0 1 1-2.7-3.4"></path><path d="M14 4c.6 2.5 2.3 4.2 5 4.6"></path>',
    github: '<path d="M9 19c-4 1.3-4-2.2-5.5-2.5M15 21v-3.5a3 3 0 0 0-.9-2.3c3-.3 6.1-1.5 6.1-6.5a5 5 0 0 0-1.4-3.5 4.6 4.6 0 0 0-.1-3.5s-1.1-.3-3.6 1.3a12.4 12.4 0 0 0-6.2 0C6.4 1.4 5.3 1.7 5.3 1.7a4.6 4.6 0 0 0-.1 3.5A5 5 0 0 0 3.8 8.7c0 5 3.1 6.2 6.1 6.5A3 3 0 0 0 9 17.5V21"></path>',
    globe: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"></path>'
  };

  let config = global.SiteStore.loadConfig();
  let selectedTrackId = (config.music.tracks[0] && config.music.tracks[0].id) || null;
  let avatarObjectUrl = null;
  let firstInteractDone = false;

  function showToast(msg, type) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast" + (type ? ` toast-${type}` : "");
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 240);
    }, 2900);
  }
  global.AppToast = showToast;

  function hexToRgbString(hex) {
    const clean = (hex || "#6ec4d9").replace("#", "");
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    if (Number.isNaN(num)) return "110, 196, 217";
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function getSocialIcon(platform) {
    const p = String(platform || "").toLowerCase();
    if (p.includes("discord")) return ICONS.discord;
    if (p.includes("mail")) return ICONS.email;
    if (p.includes("spotify")) return ICONS.spotify;
    if (p.includes("insta")) return ICONS.instagram;
    if (p.includes("tiktok")) return ICONS.tiktok;
    if (p.includes("git")) return ICONS.github;
    return ICONS.globe;
  }

  function getInitials(name) {
    const parts = String(name || "B").trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
  }

  async function renderAvatar() {
    const img = document.getElementById("about-avatar-img");
    const mono = document.getElementById("about-monogram");
    if (!img || !mono) return;
    if (avatarObjectUrl) {
      URL.revokeObjectURL(avatarObjectUrl);
      avatarObjectUrl = null;
    }
    const blob = await global.SiteStore.getMedia("avatar_image");
    if (blob) {
      avatarObjectUrl = URL.createObjectURL(blob);
      img.src = avatarObjectUrl;
      img.hidden = false;
      mono.hidden = true;
    } else {
      img.hidden = true;
      mono.hidden = false;
      mono.textContent = getInitials(config.profile.fullName || config.profile.brandName);
    }
  }
  global.AppRenderAvatar = renderAvatar;

  function renderSocials() {
    const wrap = document.getElementById("social-list");
    if (!wrap) return;
    wrap.innerHTML = "";
    const active = (config.socials || []).filter((s) => s.enabled !== false);
    if (!active.length) {
      wrap.innerHTML = `<p style="padding:20px;color:var(--ink-muted);">Belum ada kanal sosial aktif. Tambahkan lewat Admin Studio.</p>`;
      return;
    }
    active.forEach((soc) => {
      const row = document.createElement("div");
      row.className = "social-row";
      const safeUrl = (soc.url || "").trim();
      const canOpen = Boolean(safeUrl && !soc.copyOnly);
      row.innerHTML = `
        <div class="social-icon-box" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
            ${getSocialIcon(soc.platform)}
          </svg>
        </div>
        <div class="social-main">
          <div class="social-name"></div>
          <div class="social-handle"></div>
        </div>
        <div class="social-desc"></div>
        <div class="social-actions">
          <button type="button" class="btn btn-glass btn-sm" data-copy>Salin</button>
          ${canOpen ? `<a class="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" data-open>Buka</a>` : ""}
        </div>
      `;
      row.querySelector(".social-name").textContent = soc.platform || "Link";
      row.querySelector(".social-handle").textContent = soc.handle || "";
      row.querySelector(".social-desc").textContent = soc.note || "";

      row.querySelector("[data-copy]").addEventListener("click", async () => {
        const textToCopy = soc.handle || safeUrl;
        try {
          await navigator.clipboard.writeText(textToCopy);
          showToast(`"${textToCopy}" disalin.`, "success");
        } catch (_) {
          showToast(`Handle: ${textToCopy}`);
        }
        global.SoundEngine.play("save");
      });

      const openLink = row.querySelector("[data-open]");
      if (openLink) {
        openLink.href = safeUrl;
        openLink.addEventListener("click", () => global.SoundEngine.play("social"));
      }
      wrap.appendChild(row);
    });
  }

  function renderDossier() {
    const el = document.getElementById("about-dossier");
    if (!el) return;
    const rows = [
      ["Nama", config.profile.fullName],
      ["Lokasi", config.profile.location],
      ["Fokus", config.profile.role],
      ["Musik", `${config.music.topTrack} (${config.music.topArtist})`],
      ["Discord", (config.socials.find((s) => s.platform.toLowerCase().includes("discord")) || {}).handle || "—"]
    ].filter((r) => r[1]);

    el.innerHTML = rows
      .map(
        ([k, v]) => `
        <div class="dossier-row">
          <span class="dossier-key"></span>
          <span class="dossier-val"></span>
        </div>`
      )
      .join("");
    const nodes = el.querySelectorAll(".dossier-row");
    rows.forEach(([k, v], i) => {
      nodes[i].querySelector(".dossier-key").textContent = k;
      nodes[i].querySelector(".dossier-val").textContent = v;
    });
  }

  function renderStory() {
    const wrap = document.getElementById("about-story-body");
    if (!wrap) return;
    wrap.innerHTML = "";
    const paragraphs = String(config.profile.bio || "")
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    paragraphs.forEach((p) => {
      const el = document.createElement("p");
      el.textContent = p;
      wrap.appendChild(el);
    });
  }

  function syncAudioUi(state) {
    const dock = document.getElementById("sound-dock");
    const heroBtnLabel = document.getElementById("hero-audio-label");
    const heroIcon = document.getElementById("hero-audio-icon");
    const dockIcon = document.getElementById("dock-play-icon");
    const deckIcon = document.getElementById("deck-play-icon");
    const vinyl = document.getElementById("home-vinyl");
    const dockTitle = document.getElementById("dock-title");
    const dockSub = document.getElementById("dock-sub");
    const heroPreset = document.getElementById("hero-sound-preset");
    const dockVol = document.getElementById("dock-vol-slider");

    if (dock) {
      dock.hidden = config.backsound.showDock === false || config.backsound.enabled === false;
      dock.classList.toggle("is-playing", state.isPlaying);
    }
    if (vinyl) vinyl.classList.toggle("is-spinning", state.isPlaying);
    const iconSvg = state.isPlaying ? ICONS.pause : ICONS.play;
    if (heroIcon) heroIcon.innerHTML = iconSvg;
    if (dockIcon) dockIcon.innerHTML = iconSvg;
    if (deckIcon) deckIcon.innerHTML = iconSvg;
    if (heroBtnLabel) heroBtnLabel.textContent = state.isPlaying ? "Jeda Backsound" : "Nyalakan Backsound";
    if (dockTitle) dockTitle.textContent = state.label;
    if (dockSub) dockSub.textContent = state.isPlaying ? "Sedang diputar" : "Backsound siap";
    if (heroPreset) heroPreset.textContent = state.label;
    if (dockVol && document.activeElement !== dockVol) dockVol.value = state.volume;
  }

  function applyConfig(nextCfg, restartAudio) {
    config = nextCfg;
    global.SiteStore.saveConfig(config);

    const root = document.documentElement;
    root.dataset.theme = config.appearance.theme || "dusk";
    root.dataset.motion = config.appearance.motion || "expressive";
    const accentVal = config.appearance.accent || "#6ec4d9";
    const accentRgbStr = hexToRgbString(accentVal);
    const [ar, ag, ab] = accentRgbStr.split(",").map(Number);
    const lum = (0.299 * ar + 0.587 * ag + 0.114 * ab) / 255;
    root.style.setProperty("--accent", accentVal);
    root.style.setProperty("--accent-strong", accentVal);
    root.style.setProperty("--accent-rgb", accentRgbStr);
    root.style.setProperty("--accent-ink", lum > 0.56 ? "#091821" : "#f4fbfd");
    root.style.setProperty("--glass-blur", `${config.appearance.blur ?? 22}px`);
    root.style.setProperty("--glass-opacity", String((config.appearance.opacity ?? 8.5) / 100));

    const themeIcon = document.getElementById("theme-icon");
    if (themeIcon) themeIcon.innerHTML = config.appearance.theme === "frost" ? ICONS.moon : ICONS.sun;

    /* Text & identity bindings */
    document.getElementById("brand-name").textContent = config.profile.brandName || "Belief";
    document.getElementById("brand-glyph").textContent = (config.profile.brandName || "B").charAt(0).toUpperCase();
    document.title = `${config.profile.brandName || "Belief"} — Ruang Personal & Musik`;
    document.getElementById("hero-greeting").textContent = config.profile.greeting || "";
    document.getElementById("home-title").textContent = config.profile.heroTitle || "";
    document.getElementById("home-desc").textContent = config.profile.heroDesc || "";
    document.getElementById("about-title").textContent = `Tentang ${config.profile.brandName || "Belief"}`;
    document.getElementById("footer-note").textContent = config.profile.footerNote || "";

    document.getElementById("home-vessel-track").textContent = config.music.topTrack || "OMG";
    document.getElementById("home-vessel-artist").textContent = config.music.topArtist || "NewJeans";
    document.getElementById("home-stat-value").textContent = config.music.minutesListened || "—";
    document.getElementById("home-stat-two").textContent = config.music.topArtist || "—";
    document.getElementById("home-vessel-stats").hidden = config.music.showMetrics === false;

    document.getElementById("metric-minutes").textContent = config.music.minutesListened || "—";
    document.getElementById("metric-top-artist").textContent = config.music.topArtist || "—";
    document.getElementById("metric-top-track").textContent = config.music.topTrack || "—";
    document.getElementById("music-metrics-strip").hidden = config.music.showMetrics === false;

    /* Maintenance mode (hidden while Admin is actively logged in) */
    const maint = document.getElementById("maintenance-screen");
    document.getElementById("maint-message").textContent = config.system.maintenanceMessage || "";
    const showMaint = Boolean(config.system.maintenance) && global.Router.getCurrent() !== "admin";
    maint.classList.toggle("is-visible", showMaint);

    /* SFX */
    global.SoundEngine.configure(config.sfx);
    const sfxBtn = document.getElementById("sfx-toggle");
    const sfxIcon = document.getElementById("sfx-icon");
    const sfxOn = config.sfx.enabled !== false && config.sfx.pack !== "off";
    if (sfxBtn) sfxBtn.setAttribute("aria-pressed", String(sfxOn));
    if (sfxIcon) sfxIcon.innerHTML = sfxOn ? ICONS.volOn : ICONS.volOff;

    /* Sync hero/dock disabled state gracefully */
    const heroAudioBtn = document.getElementById("hero-audio-btn");
    if (heroAudioBtn) heroAudioBtn.hidden = config.backsound.enabled === false;
    /* Modules */
    global.Backsound.configure(config.backsound, restartAudio);
    global.CausticsEngine.updateConfig(config.appearance);
    global.SpotifyDeck.renderEmbed(config.music);
    const handleTrackSelect = (tr) => {
      selectedTrackId = tr.id;
      document.getElementById("home-vessel-track").textContent = tr.title;
      document.getElementById("home-vessel-artist").textContent = tr.artist;
      if (tr.preset) global.Backsound.switchPreset(tr.preset);
      global.SpotifyDeck.renderTrackList(config.music.tracks, selectedTrackId, handleTrackSelect);
      if (!global.Backsound.getState().isPlaying) global.Backsound.play();
      showToast(`Nuansa dialihkan ke "${tr.title}".`);
    };
    global.SpotifyDeck.renderTrackList(config.music.tracks, selectedTrackId, handleTrackSelect);

    renderDossier();
    renderStory();
    renderSocials();
    syncAudioUi(global.Backsound.getState());
  }

  function spawnRipple(x, y) {
    if (config.appearance.motion === "reduced") return;
    const ring = document.createElement("span");
    ring.className = "ripple-ring";
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    ring.addEventListener("animationend", () => ring.remove());
  }

  function setupPointerOptics() {
    /* Specular light tracking across glass surfaces */
    window.addEventListener("pointermove", (e) => {
      const panels = document.querySelectorAll(".glass-panel");
      panels.forEach((p) => {
        const rect = p.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        p.style.setProperty("--mx", `${x.toFixed(1)}%`);
        p.style.setProperty("--my", `${y.toFixed(1)}%`);
      });
    }, { passive: true });

    /* Gentle magnetic optical tilt on signature glass cards */
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        if (config.appearance.motion !== "expressive") return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1050px) rotateX(${(-py * 3.4).toFixed(2)}deg) rotateY(${(px * 3.8).toFixed(2)}deg)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  function bindGlobalEvents() {
    /* Global click ripple + delegated SFX + first-interaction backsound start */
    document.addEventListener("pointerdown", (e) => {
      global.SoundEngine.unlock();
      if (!firstInteractDone) {
        firstInteractDone = true;
        if (config.backsound.enabled && config.backsound.autoplayOnInteract && !global.Backsound.getState().isPlaying) {
          global.Backsound.play();
        }
      }
      const clickable = e.target.closest("button, a, .track-row");
      if (clickable) {
        spawnRipple(e.clientX, e.clientY);
      }
    });

    /* Subtle hover shimmer on social links & nav links */
    document.addEventListener("pointerover", (e) => {
      const target = e.target.closest(".nav-link, .social-row a");
      if (target) global.SoundEngine.play("hover");
    });

    /* Internal route links */
    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-route]");
      if (link) {
        e.preventDefault();
        const route = link.dataset.route;
        const order = ["home", "about", "music", "social"];
        const idx = order.indexOf(route);
        global.SoundEngine.play(link.dataset.sfx || "nav", idx >= 0 ? idx : 0);
        global.Router.navigate(route);
        return;
      }
      const sfxEl = e.target.closest("[data-sfx]");
      if (sfxEl && !sfxEl.dataset.sfxTest) {
        const sfxKind = sfxEl.dataset.sfx;
        if (sfxKind === "play") {
          global.SoundEngine.play("play", global.Backsound.getState().isPlaying ? "pause" : "play");
        } else {
          global.SoundEngine.play(sfxKind);
        }
      }
    });

    /* Top bar actions */
    document.getElementById("theme-toggle").addEventListener("click", () => {
      const nextTheme = config.appearance.theme === "frost" ? "dusk" : "frost";
      config.appearance.theme = nextTheme;
      if (nextTheme === "frost" && config.appearance.accent === "#6ec4d9") {
        config.appearance.accent = "#0f6f87";
      } else if (nextTheme === "dusk" && config.appearance.accent === "#0f6f87") {
        config.appearance.accent = "#6ec4d9";
      }
      applyConfig(config, false);
      showToast(nextTheme === "frost" ? "Tema: Morning Frost" : "Tema: Sea-Glass Dusk");
    });

    document.getElementById("sfx-toggle").addEventListener("click", () => {
      config.sfx.enabled = !config.sfx.enabled;
      if (config.sfx.enabled && config.sfx.pack === "off") config.sfx.pack = "crystal";
      applyConfig(config, false);
      if (config.sfx.enabled) global.SoundEngine.play("toggle");
      showToast(config.sfx.enabled ? "Efek suara klik aktif." : "Efek suara klik dibisukan.");
    });

    const openAdminOrFocus = () => {
      if (global.SiteStore.isSessionValid()) {
        global.AdminPanel.populateForms();
        global.Router.navigate("admin");
      } else {
        global.AdminPanel.openLogin();
      }
    };
    document.getElementById("admin-nav-btn").addEventListener("click", openAdminOrFocus);
    document.getElementById("footer-admin-btn").addEventListener("click", openAdminOrFocus);
    document.getElementById("music-open-admin-btn").addEventListener("click", openAdminOrFocus);
    document.getElementById("maint-admin-btn").addEventListener("click", openAdminOrFocus);

    /* Audio toggles */
    document.getElementById("hero-audio-btn").addEventListener("click", () => global.Backsound.toggle());
    document.getElementById("dock-toggle-btn").addEventListener("click", () => global.Backsound.toggle());
    document.getElementById("deck-play-btn").addEventListener("click", () => global.Backsound.toggle());
    document.getElementById("dock-vol-slider").addEventListener("input", (e) => {
      const val = Number(e.target.value);
      config.backsound.volume = val;
      global.Backsound.setVolume(val);
    });

    /* Quick Spotify loader on Music page */
    document.getElementById("spotify-quick-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("spotify-quick-input");
      const val = (input.value || "").trim();
      const parsed = global.SpotifyDeck.parseSpotifyUrl(val);
      if (!parsed) {
        global.SoundEngine.play("error");
        showToast("Link Spotify belum valid. Contoh: https://open.spotify.com/playlist/...", "error");
        return;
      }
      config.music.spotifyUrl = val;
      applyConfig(config, false);
      input.value = "";
      global.SoundEngine.play("save");
      showToast(`Spotify ${parsed.type} berhasil dimuat.`, "success");
    });

    /* Shortcut Ctrl+Shift+A opens Admin Studio */
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        openAdminOrFocus();
      }
    });
  }

  function bootstrap() {
    global.SiteStore.bumpStat("views");
    global.Backsound.onChange(syncAudioUi);
    global.CausticsEngine.init(config.appearance);
    global.AdminPanel.init(() => config, applyConfig);
    bindGlobalEvents();
    setupPointerOptics();

    global.Router.init((route) => {
      /* Auto-duck backsound gently on Music page if enabled in Admin */
      global.Backsound.setDuck(route === "music" && Boolean(config.backsound.duckOnMusicTab));
      const showMaint = Boolean(config.system.maintenance) && route !== "admin";
      document.getElementById("maintenance-screen").classList.toggle("is-visible", showMaint);
    });

    applyConfig(config, false);
    renderAvatar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
