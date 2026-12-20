/* SiteStore — Persistent config (localStorage), binary media (IndexedDB), and SHA-256 helper */
(function (global) {
  "use strict";

  const CONFIG_KEY = "belief_liquid_web_config_v1";
  const STATS_KEY = "belief_liquid_web_stats_v1";
  const SESSION_KEY = "belief_liquid_web_admin_session";
  const DB_NAME = "BeliefLiquidWebMedia";
  const DB_STORE = "blobs";

  /* Compact pure-JS SHA-256 so admin hashing works reliably on file:// and http:// */
  function sha256(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = (sha256.h = sha256.h || []);
    let k = (sha256.k = sha256.k || []);
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return "";
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? 0 : "") + b.toString(16);
      }
    }
    return result;
  }

  function hashPassword(password, salt) {
    return sha256(String(salt || "liquid-glass-v1") + "::" + String(password));
  }

  const DEFAULT_SALT = "lg_manado_2026";
  const DEFAULT_CONFIG = {
    profile: {
      brandName: "Belief",
      fullName: "Belief Christiano Ronaldo Sumakul",
      greeting: "Halo, saya Belief dari Manado",
      heroTitle: "Ruang kecil buat musik, cerita, dan tautan.",
      heroDesc:
        "Tempat santai buat nyimpan playlist Spotify yang lagi sering diputar, sedikit catatan tentang diri sendiri, dan semua kanal sosial di satu alamat.",
      location: "Manado, Sulawesi Utara",
      role: "Mahasiswa & penikmat antarmuka web",
      bio: [
        "Saya Belief, lagi kuliah sambil senang ngulik tampilan web yang terasa ringan, jujur, dan enak dilihat. Buat saya, web personal nggak perlu ramai elemen aneh—cukup terasa seperti meja kerja yang rapi.",
        "Musik hampir selalu nemenin waktu ngerjain tugas atau santai malam. Dari sini saya bikin ruang kecil ini supaya playlist Spotify favorit, sedikit cerita, dan akun sosial bisa diakses dari satu tempat dengan audio latar yang tenang.",
        "Kalau mau kenalan, tukar rekomendasi lagu, atau ngobrol soal proyek web, langsung mampir ke halaman Media Sosial ya."
      ].join("\n\n"),
      footerNote: "Dibuat oleh Belief Christiano Ronaldo Sumakul"
    },
    backsound: {
      enabled: true,
      source: "preset", // preset | url | upload
      preset: "coastal", // coastal | rain | lofi | horizon
      url: "",
      urlLabel: "Audio Kustom",
      uploadName: "",
      volume: 42,
      fadeSeconds: 1.4,
      autoplayOnInteract: true,
      duckOnMusicTab: false,
      showDock: true
    },
    music: {
      spotifyUrl: "",
      sectionTitle: "Playlist Spotify",
      spotifyTheme: "0",
      compact: false,
      showMetrics: true,
      minutesListened: "379.879",
      topArtist: "NewJeans",
      topTrack: "OMG",
      tracks: [
        { id: "t1", title: "OMG", artist: "NewJeans", mood: "Coastal Glass", preset: "coastal", duration: "03:32", url: "" },
        { id: "t2", title: "Late Study Wash", artist: "Ambient Preset", mood: "Late Night Rain", preset: "rain", duration: "Loop", url: "" },
        { id: "t3", title: "Sore Santai", artist: "Ambient Preset", mood: "Sunlit Lo-Fi", preset: "lofi", duration: "Loop", url: "" },
        { id: "t4", title: "Tenang Malam", artist: "Ambient Preset", mood: "Horizon", preset: "horizon", duration: "Loop", url: "" }
      ]
    },
    socials: [
      { id: "s1", platform: "Discord", handle: "billzs0503", note: "Tempat paling cepat buat ngobrol santai atau mabar.", url: "", copyOnly: true, enabled: true },
      { id: "s2", platform: "Email", handle: "beliefsumakul@gmail.com", note: "Untuk keperluan kuliah, proyek, atau pesan panjang.", url: "mailto:beliefsumakul@gmail.com", copyOnly: false, enabled: true },
      { id: "s3", platform: "Spotify", handle: "Profil & Playlist", note: "Atur link playlist Spotify dari Admin Studio supaya langsung terhubung.", url: "https://open.spotify.com/", copyOnly: false, enabled: true },
      { id: "s4", platform: "Instagram", handle: "Atur handle IG", note: "Ganti tautan Instagram pribadimu lewat tab Sosial Media di Admin.", url: "https://instagram.com/", copyOnly: false, enabled: true },
      { id: "s5", platform: "TikTok", handle: "Atur handle TikTok", note: "Tambahkan akun TikTok kalau mau tampil di daftar ini.", url: "https://tiktok.com/", copyOnly: false, enabled: false },
      { id: "s6", platform: "GitHub", handle: "Atur handle GitHub", note: "Tampilkan repositori atau eksperimen web yang kamu buat.", url: "https://github.com/", copyOnly: false, enabled: false }
    ],
    appearance: {
      theme: "dusk", // dusk | frost
      accent: "#6ec4d9",
      blur: 22,
      opacity: 8.5,
      motion: "expressive" // expressive | subtle | reduced
    },
    sfx: {
      pack: "crystal", // crystal | ceramic | analog | off
      volume: 65,
      enabled: true
    },
    system: {
      maintenance: false,
      maintenanceMessage: "Halaman ini sedang diperbarui sebentar. Balik lagi nanti ya."
    },
    security: {
      username: "admin",
      salt: DEFAULT_SALT,
      passwordHash: hashPassword("liquid2026", DEFAULT_SALT)
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeDeep(base, override) {
    const out = deepClone(base);
    if (!override || typeof override !== "object") return out;
    Object.keys(override).forEach((k) => {
      if (
        override[k] &&
        typeof override[k] === "object" &&
        !Array.isArray(override[k]) &&
        out[k] &&
        typeof out[k] === "object" &&
        !Array.isArray(out[k])
      ) {
        out[k] = mergeDeep(out[k], override[k]);
      } else if (override[k] !== undefined) {
        out[k] = override[k];
      }
    });
    return out;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return deepClone(DEFAULT_CONFIG);
      return mergeDeep(DEFAULT_CONFIG, JSON.parse(raw));
    } catch (_) {
      return deepClone(DEFAULT_CONFIG);
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      return true;
    } catch (_) {
      return false;
    }
  }

  function resetConfig() {
    const fresh = deepClone(DEFAULT_CONFIG);
    saveConfig(fresh);
    return fresh;
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (!raw) return { views: 0, sfxClicks: 0, audioPlays: 0 };
      return Object.assign({ views: 0, sfxClicks: 0, audioPlays: 0 }, JSON.parse(raw));
    } catch (_) {
      return { views: 0, sfxClicks: 0, audioPlays: 0 };
    }
  }

  function bumpStat(key) {
    const stats = loadStats();
    stats[key] = (stats[key] || 0) + 1;
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
    return stats;
  }

  /* IndexedDB wrapper for large uploaded audio & profile images */
  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in global)) {
        reject(new Error("IndexedDB tidak tersedia"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function saveMedia(key, blobOrData) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(blobOrData, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getMedia(key) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function deleteMedia(key) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      return false;
    }
  }

  function isSessionValid() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      return Boolean(data && data.auth === true && Date.now() < data.exp);
    } catch (_) {
      return false;
    }
  }

  function setSession(active) {
    try {
      if (active) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ auth: true, exp: Date.now() + 1000 * 60 * 60 * 6 }));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch (_) {}
  }

  global.SiteStore = {
    DEFAULT_CONFIG,
    loadConfig,
    saveConfig,
    resetConfig,
    deepClone,
    loadStats,
    bumpStat,
    hashPassword,
    saveMedia,
    getMedia,
    deleteMedia,
    isSessionValid,
    setSession
  };
})(window);
