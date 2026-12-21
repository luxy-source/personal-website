/* =====================================================================
   storage.js — Config (localStorage), Media Binary Store (IndexedDB v2),
   Safe SHA-256 Auth (Web Crypto + pure-JS fallback for HTTP/file://),
   Storage Quota Checks, Repair Diagnostics, and HTML/URL Sanitizers.
   ===================================================================== */

(function (window) {
  'use strict';

  const CONFIG_KEY = 'belief_web_config_v2';
  const AUTH_KEY = 'belief_web_auth_v2';
  const SESSION_KEY = 'belief_web_admin_session_v2';
  const VISITS_KEY = 'belief_web_visits_v2';
  const LOG_KEY = 'belief_web_logs_v2';

  const DB_NAME = 'belief_liquid_media_v2';
  const DB_VERSION = 2;
  const STORE_AUDIO = 'audio_blobs';
  const STORE_COVERS = 'cover_blobs';
  const STORE_BACKSOUND = 'backsound_blob';

  const MAX_AUDIO_BYTES = 40 * 1024 * 1024; // 40 MB per file

  const MIME_BY_EXT = {
    mp3: 'audio/mpeg',
    mpeg: 'audio/mpeg',
    wav: 'audio/wav',
    wave: 'audio/wav',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg; codecs=opus',
    m4a: 'audio/mp4',
    mp4: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    webm: 'audio/webm'
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('mailto:')) return true;
    try {
      const parsed = new URL(trimmed, window.location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function uid(prefix = 'id') {
    if (window.crypto && crypto.randomUUID) {
      return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function inferAudioMime(fileName, providedType) {
    const type = (providedType || '').trim().toLowerCase();
    if (type.startsWith('audio/') && type !== 'audio/x-m4a') return type;
    if (type === 'audio/x-m4a') return 'audio/mp4';
    const ext = (String(fileName || '').split('.').pop() || '').toLowerCase();
    return MIME_BY_EXT[ext] || 'audio/mpeg';
  }

  function isAudioFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('audio/')) return true;
    const ext = (String(file.name || '').split('.').pop() || '').toLowerCase();
    return Object.prototype.hasOwnProperty.call(MIME_BY_EXT, ext);
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function parseFilenameMeta(filename) {
    const base = String(filename || 'Track Baru')
      .replace(/\.[^.]+$/, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const parts = base.split(/\s+[-–—]\s+/);
    if (parts.length >= 2) {
      return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
    }
    return { artist: 'File Lokal', title: base || 'Track Baru' };
  }

  /* Pure-JS SHA-256 fallback so login works even on plain HTTP LAN / file:// (Termux!) */
  function sha256Fallback(ascii) {
    const rrot = (n, x) => (x >>> n) | (x << (32 - n));
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
    let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;

    const bytes = [];
    for (let i = 0; i < ascii.length; i++) bytes.push(ascii.charCodeAt(i) & 0xff);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    for (let s = 24; s >= 0; s -= 8) bytes.push((hi >>> s) & 0xff);
    for (let s = 24; s >= 0; s -= 8) bytes.push((lo >>> s) & 0xff);

    const W = new Array(64);
    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        const j = offset + i * 4;
        W[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rrot(7, W[i - 15]) ^ rrot(18, W[i - 15]) ^ (W[i - 15] >>> 3);
        const s1 = rrot(17, W[i - 2]) ^ rrot(19, W[i - 2]) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
      for (let i = 0; i < 64; i++) {
        const S1 = rrot(6, e) ^ rrot(11, e) ^ rrot(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rrot(2, a) ^ rrot(13, a) ^ rrot(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H0 = (H0 + a) >>> 0; H1 = (H1 + b) >>> 0; H2 = (H2 + c) >>> 0; H3 = (H3 + d) >>> 0;
      H4 = (H4 + e) >>> 0; H5 = (H5 + f) >>> 0; H6 = (H6 + g) >>> 0; H7 = (H7 + h) >>> 0;
    }
    return [H0, H1, H2, H3, H4, H5, H6, H7]
      .map((x) => (x >>> 0).toString(16).padStart(8, '0'))
      .join('');
  }

  async function sha256Hex(text) {
    try {
      if (window.crypto && crypto.subtle && window.TextEncoder) {
        const bytes = new TextEncoder().encode(text);
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
    } catch {
      /* fallback below */
    }
    return sha256Fallback(unescape(encodeURIComponent(text)));
  }

  function randomSalt() {
    if (window.crypto && crypto.getRandomValues) {
      const arr = new Uint8Array(12);
      crypto.getRandomValues(arr);
      return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  /* Default Config seeded with Belief's documented details */
  function createDefaultConfig() {
    return {
      profile: {
        brand: 'Belief',
        name: 'Belief Christiano Ronaldo Sumakul',
        location: 'Manado, Sulawesi Utara',
        role: 'Mahasiswa & Penikmat Antarmuka Web',
        focus: 'Liquid Glass UI · Web Audio',
        statusText: 'Online · Ngulik Web',
        heroTitle: 'Ruang kecil buat musik, cerita, dan tautan.',
        heroTagline:
          'Halo, saya Belief Christiano Ronaldo Sumakul. Selamat datang di ruang liquid glass tempat saya menyimpan playlist favorit, trek audio lokal, catatan singkat, dan tautan sosial.',
        aboutHeading: 'Mengulik antarmuka ringan, jujur, dan tenang.',
        aboutBio:
          'Saya mahasiswa asal Manado yang gemar mengulik tampilan web yang ringan dan jujur. Buat saya, website personal nggak harus penuh gimmick berat—cukup permukaan kaca yang enak dipandang, gerak yang halus, dan musik yang menemani tanpa ribet.\n\nRuang ini menjadi wadah berbagi playlist Spotify pilihan, koleksi trek audio dari file lokal yang tersimpan langsung di browser, catatan singkat, serta tautan sosial aktif.',
        musicHeading: 'Putar file lokal, preset ambient, dan Spotify.',
        socialHeading: 'Tautan aktif untuk ngobrol atau kolaborasi.',
        footerText: '© 2026 Belief Christiano Ronaldo Sumakul · Liquid Glass Personal Web v2'
      },
      notes: [
        {
          id: 'note_1',
          date: 'Update v2',
          title: 'Smooth Scroll & Split Reveal',
          body: 'Judul sekarang muncul per kata lewat GSAP ScrollTrigger yang tersinkron rapi dengan Lenis.'
        },
        {
          id: 'note_2',
          date: 'Audio Fix',
          title: 'Upload Musik Lebih Stabil',
          body: 'File MP3, M4A, WAV, OGG, dan FLAC disimpan sebagai ArrayBuffer dengan deteksi MIME & durasi otomatis.'
        },
        {
          id: 'note_3',
          date: 'UI Dock',
          title: 'Tab Bar + Floating Pill',
          body: 'Navigasi bawah menyatu dengan pemutar mini yang bisa diekspansi langsung tanpa pindah halaman.'
        }
      ],
      appearance: {
        theme: 'dusk',
        blur: 22,
        alpha: 0.085,
        caustics: 0.65,
        lenisEnabled: true,
        motionIntensity: 'balanced', // calm | balanced | snappy
        dockMode: 'combined', // combined | pill-only | tabs-only
        dockCompactScroll: true,
        sfxEnabled: true,
        sfxPack: 'crystal', // crystal | ceramic
        sfxVolume: 0.35
      },
      backsound: {
        preset: 'coastal',
        volume: 0.45,
        sourceType: 'preset', // preset | file | url
        customUrl: '',
        customFileName: '',
        autoplayOnInteract: false,
        pauseOnPlayerPlay: true
      },
      music: {
        minutesListened: '379.879',
        highlightArtistRank: 'Top Artist #3',
        highlightArtistName: 'NewJeans',
        highlightSongRank: 'Top Song #4',
        highlightSongName: 'OMG',
        extraHighlights: [],
        tracks: [
          {
            id: 'amb_coastal',
            title: 'Coastal Glass',
            artist: 'Ambient Synth · Belief Studio',
            album: 'Preset Ambient',
            source: 'ambient',
            presetKey: 'coastal',
            duration: 0,
            addedAt: 1700000000001
          },
          {
            id: 'amb_rain',
            title: 'Late Night Rain',
            artist: 'Ambient Synth · Belief Studio',
            album: 'Preset Ambient',
            source: 'ambient',
            presetKey: 'rain',
            duration: 0,
            addedAt: 1700000000002
          },
          {
            id: 'amb_lofi',
            title: 'Sunlit Lo-Fi',
            artist: 'Ambient Synth · Belief Studio',
            album: 'Preset Ambient',
            source: 'ambient',
            presetKey: 'lofi',
            duration: 0,
            addedAt: 1700000000003
          },
          {
            id: 'amb_horizon',
            title: 'Minimalist Horizon',
            artist: 'Ambient Synth · Belief Studio',
            album: 'Preset Ambient',
            source: 'ambient',
            presetKey: 'horizon',
            duration: 0,
            addedAt: 1700000000004
          }
        ],
        spotifyItems: [
          {
            id: 'sp_default_omg',
            label: 'NewJeans — OMG (Isi Link)',
            url: ''
          }
        ],
        activeSpotifyId: 'sp_default_omg'
      },
      socials: [
        {
          id: 'soc_discord',
          platform: 'discord',
          name: 'Discord',
          handle: 'billzs0503',
          url: '',
          enabled: true
        },
        {
          id: 'soc_email',
          platform: 'email',
          name: 'Email',
          handle: 'beliefsumakul@gmail.com',
          url: 'mailto:beliefsumakul@gmail.com',
          enabled: true
        },
        {
          id: 'soc_spotify',
          platform: 'spotify',
          name: 'Spotify',
          handle: 'Atur link profil di Admin',
          url: 'https://open.spotify.com/',
          enabled: true
        },
        {
          id: 'soc_instagram',
          platform: 'instagram',
          name: 'Instagram',
          handle: 'Atur username di Admin',
          url: 'https://instagram.com/',
          enabled: true
        },
        {
          id: 'soc_tiktok',
          platform: 'tiktok',
          name: 'TikTok',
          handle: 'Atur username di Admin',
          url: 'https://tiktok.com/',
          enabled: true
        },
        {
          id: 'soc_github',
          platform: 'github',
          name: 'GitHub',
          handle: 'Atur username di Admin',
          url: 'https://github.com/',
          enabled: true
        }
      ],
      system: {
        maintenance: false,
        maintenanceMessage:
          'Situs sedang dirapikan sebentar. Kembali sebentar lagi untuk update musik dan tampilan baru.',
        persistAdminSession: false
      }
    };
  }

  function deepMerge(target, source) {
    if (!source || typeof source !== 'object') return target;
    const out = Array.isArray(target) ? [...target] : { ...target };
    for (const key of Object.keys(source)) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        out[key] = deepMerge(target && target[key] ? target[key] : {}, source[key]);
      } else {
        out[key] = source[key];
      }
    }
    return out;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return createDefaultConfig();
      const parsed = JSON.parse(raw);
      return deepMerge(createDefaultConfig(), parsed);
    } catch {
      return createDefaultConfig();
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      window.dispatchEvent(new CustomEvent('app:config-updated', { detail: cfg }));
      return true;
    } catch (err) {
      console.error('Gagal menyimpan konfigurasi:', err);
      return false;
    }
  }

  function getLogs() {
    try {
      return JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function addLog(message) {
    const logs = getLogs();
    logs.unshift({ time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), date: new Date().toLocaleDateString('id-ID'), msg: String(message) });
    localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(0, 30)));
  }

  function bumpVisits() {
    const n = parseInt(localStorage.getItem(VISITS_KEY) || '0', 10) + 1;
    localStorage.setItem(VISITS_KEY, String(n));
    return n;
  }

  function getVisits() {
    return parseInt(localStorage.getItem(VISITS_KEY) || '1', 10);
  }

  /* Auth Management (Default: admin / liquid2026) */
  async function ensureDefaultAuth() {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username && parsed.salt && parsed.hash) return parsed;
      } catch {
        /* reset below */
      }
    }
    const salt = randomSalt();
    const hash = await sha256Hex(`${salt}:liquid2026`);
    const record = { username: 'admin', salt, hash, updatedAt: Date.now() };
    localStorage.setItem(AUTH_KEY, JSON.stringify(record));
    return record;
  }

  async function verifyCredentials(username, password) {
    const rec = await ensureDefaultAuth();
    const cleanUser = String(username || '').trim();
    const attempt = await sha256Hex(`${rec.salt}:${String(password || '')}`);
    return cleanUser === rec.username && attempt === rec.hash;
  }

  async function updateCredentials(newUsername, newPassword) {
    const salt = randomSalt();
    const hash = await sha256Hex(`${salt}:${String(newPassword || '')}`);
    const record = {
      username: String(newUsername || 'admin').trim() || 'admin',
      salt,
      hash,
      updatedAt: Date.now()
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(record));
    addLog(`Kredensial admin diperbarui (${record.username})`);
    return record.username;
  }

  async function getAdminUsername() {
    const rec = await ensureDefaultAuth();
    return rec.username;
  }

  function isAdminSessionActive(persistSetting) {
    if (sessionStorage.getItem(SESSION_KEY) === '1') return true;
    if (persistSetting && localStorage.getItem(SESSION_KEY) === '1') return true;
    return false;
  }

  function setAdminSession(active, persistSetting) {
    if (active) {
      sessionStorage.setItem(SESSION_KEY, '1');
      if (persistSetting) localStorage.setItem(SESSION_KEY, '1');
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    }
  }

  /* IndexedDB v2 Media Engine (stores ArrayBuffer + MIME for rock-solid Android support) */
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('Browser tidak mendukung IndexedDB.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_COVERS)) {
          db.createObjectStore(STORE_COVERS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_BACKSOUND)) {
          db.createObjectStore(STORE_BACKSOUND, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Gagal membuka IndexedDB.'));
      };
    });
    return dbPromise;
  }

  async function putRecord(storeName, record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan ke IndexedDB.'));
      tx.onabort = () => reject(tx.error || new Error('Transaksi IndexedDB dibatalkan (kuota penuh?).'));
    });
  }

  async function getRecord(storeName, id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteRecord(storeName, id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listKeys(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAllMeta(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        resolve(items.map((x) => ({
          id: x.id,
          size: x.byteLength || (x.buffer ? x.buffer.byteLength : 0),
          mime: x.mime || '',
          fileName: x.fileName || ''
        })));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function saveAudioFile(id, file) {
    const mime = inferAudioMime(file.name, file.type);
    const buffer = await file.arrayBuffer();
    await putRecord(STORE_AUDIO, {
      id,
      fileName: file.name,
      mime,
      byteLength: buffer.byteLength,
      buffer,
      savedAt: Date.now()
    });
    return { mime, size: buffer.byteLength, fileName: file.name };
  }

  async function getAudioBlob(id) {
    const rec = await getRecord(STORE_AUDIO, id);
    if (!rec || !rec.buffer) return null;
    const mime = inferAudioMime(rec.fileName, rec.mime);
    return new Blob([rec.buffer], { type: mime });
  }

  async function deleteAudioFile(id) {
    await deleteRecord(STORE_AUDIO, id);
    await deleteRecord(STORE_COVERS, id).catch(() => {});
  }

  async function saveCoverImage(id, dataUrl) {
    await putRecord(STORE_COVERS, { id, dataUrl, savedAt: Date.now() });
  }

  async function getCoverImage(id) {
    const rec = await getRecord(STORE_COVERS, id);
    return rec ? rec.dataUrl : null;
  }

  async function saveBacksoundFile(file) {
    const mime = inferAudioMime(file.name, file.type);
    const buffer = await file.arrayBuffer();
    await putRecord(STORE_BACKSOUND, {
      id: 'main_backsound',
      fileName: file.name,
      mime,
      byteLength: buffer.byteLength,
      buffer,
      savedAt: Date.now()
    });
    return { mime, size: buffer.byteLength, fileName: file.name };
  }

  async function getBacksoundBlob() {
    const rec = await getRecord(STORE_BACKSOUND, 'main_backsound');
    if (!rec || !rec.buffer) return null;
    return {
      blob: new Blob([rec.buffer], { type: inferAudioMime(rec.fileName, rec.mime) }),
      fileName: rec.fileName || 'backsound',
      size: rec.byteLength || rec.buffer.byteLength
    };
  }

  async function deleteBacksoundFile() {
    await deleteRecord(STORE_BACKSOUND, 'main_backsound');
  }

  /* Image compressor for album cover art (keeps IndexedDB super light) */
  function compressImageToDataUrl(file, maxSide = 480, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca gambar cover.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File gambar tidak valid.'));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = '';
          try {
            dataUrl = canvas.toDataURL('image/webp', quality);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
          } catch {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function getStorageStats() {
    let quota = 0;
    let usage = 0;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quota = est.quota || 0;
        usage = est.usage || 0;
      } catch {
        /* ignore */
      }
    }
    let audioMeta = [];
    let bsInfo = null;
    try {
      audioMeta = await getAllMeta(STORE_AUDIO);
      bsInfo = await getRecord(STORE_BACKSOUND, 'main_backsound');
    } catch {
      /* ignore */
    }
    const audioBytes = audioMeta.reduce((sum, x) => sum + (x.size || 0), 0);
    const backsoundBytes = bsInfo && bsInfo.byteLength ? bsInfo.byteLength : 0;
    return {
      quota,
      usage,
      audioCount: audioMeta.length,
      audioBytes,
      backsoundBytes,
      totalMediaBytes: audioBytes + backsoundBytes
    };
  }

  /* Repair tool: remove orphan IndexedDB blobs and flag broken track entries */
  async function repairAudioLibrary(cfg) {
    const validIds = new Set(
      (cfg.music.tracks || []).filter((t) => t.source === 'file').map((t) => t.id)
    );
    const audioKeys = await listKeys(STORE_AUDIO);
    const coverKeys = await listKeys(STORE_COVERS);
    let orphansRemoved = 0;
    let missingRemoved = 0;

    for (const k of audioKeys) {
      if (!validIds.has(k)) {
        await deleteRecord(STORE_AUDIO, k);
        orphansRemoved++;
      }
    }
    for (const k of coverKeys) {
      if (!validIds.has(k)) {
        await deleteRecord(STORE_COVERS, k);
      }
    }

    const existingAudioSet = new Set(await listKeys(STORE_AUDIO));
    const filteredTracks = (cfg.music.tracks || []).filter((t) => {
      if (t.source === 'file' && !existingAudioSet.has(t.id)) {
        missingRemoved++;
        return false;
      }
      return true;
    });
    if (missingRemoved > 0) {
      cfg.music.tracks = filteredTracks;
      saveConfig(cfg);
    }
    addLog(`Repair selesai: ${orphansRemoved} cache orphan & ${missingRemoved} entri rusak dibersihkan`);
    return { orphansRemoved, missingRemoved };
  }

  window.StorageDB = {
    MAX_AUDIO_BYTES,
    escapeHtml,
    isSafeUrl,
    uid,
    inferAudioMime,
    isAudioFile,
    formatBytes,
    formatTime,
    parseFilenameMeta,
    createDefaultConfig,
    loadConfig,
    saveConfig,
    getLogs,
    addLog,
    bumpVisits,
    getVisits,
    ensureDefaultAuth,
    verifyCredentials,
    updateCredentials,
    getAdminUsername,
    isAdminSessionActive,
    setAdminSession,
    ready: openDB,
    saveAudioFile,
    getAudioBlob,
    deleteAudioFile,
    saveCoverImage,
    getCoverImage,
    saveBacksoundFile,
    getBacksoundBlob,
    deleteBacksoundFile,
    compressImageToDataUrl,
    getStorageStats,
    repairAudioLibrary,
    listAudioKeys: () => listKeys(STORE_AUDIO)
  };
})(window);
