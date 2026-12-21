# Belief Personal Web v2 (Liquid Glass)

Update menyeluruh website personal **Belief Christiano Ronaldo Sumakul** dengan perbaikan bug musik file lokal, sistem animasi **GSAP + ScrollTrigger + Lenis**, **Bottom Tab Bar + Floating Pill** gabungan, serta upgrade fitur **Admin Studio**.

## Yang Diperbarui di v2

### 1. Animasi & Smooth Scroll (Ramping Sesuai Tips)
Sesuai tips untuk project kecil agar tidak berat atau bentrok, proyek ini memakai **GSAP + ScrollTrigger + Lenis** (tanpa membebani bundle dengan Motion terpisah):
- **Judul muncul per kata saat discroll** via custom `splitWords` + GSAP `ScrollTrigger` (otomatis aman saat heading diedit di Admin Studio).
- **Animasi masuk card & hover** dengan stagger `ScrollTrigger.batch()` serta efek kilau *liquid specular sheen* mengikuti kursor.
- **Lenis smooth scroll** tersinkron dengan `gsap.ticker` dan `ScrollTrigger.update()`. Otomatis paused saat membuka Admin Studio/modal dan memiliki fallback `IntersectionObserver` bila sedang offline.

### 2. Perbaikan Bug Musik & Upload File Lokal (`js/player.js` + `js/storage.js`)
- Penyimpanan **ArrayBuffer + inferred MIME type** di IndexedDB v2 (menghindari bug corrupt/blank pada Android WebView).
- **AudioURLCache** terpusat agar `blob:` URL tidak pernah ter-revoke prematur atau bocor memori.
- **Duration probe** otomatis & guard `NaN:NaN` / `Infinity`.
- Menunggu `await StorageDB.ready()` sebelum hydrate tracklist sehingga lagu lokal tidak hilang saat refresh.
- Koordinasi otomatis **BacksoundEngine vs PlayerEngine** (tidak lagi bertabrakan/double audio).
- File picker Android mendukung `MP3, M4A, WAV, OGG, FLAC, AAC, OPUS, WebM`.
- Penanganan `AbortError` / `NotAllowedError` / `QuotaExceededError` yang aman + dukungan **MediaSession API** di notifikasi/lockscreen.

### 3. Combined Bottom Tab Bar + Floating Pill (`js/dock.js`)
- Di **desktop/tablet**: tampil berdampingan rapi sebagai dua kapsul *liquid glass* yang menyatu.
- Di **mobile**: **Floating Music Pill** melayang tepat di atas **Bottom Tab Bar** agar mudah dijangkau ibu jari.
- Indikator aktif meluncur halus antar tab, dilengkapi hairline progress lagu, visualizer mini, dan **Expandable Mini Player Sheet** (seek, volume, shuffle/repeat, antrean lagu).

### 4. Upgrade Fitur Admin Studio (`js/admin.js`)
Login default: **`admin`** / **`liquid2026`** (SHA-256 + random salt, dengan fallback pure-JS agar tetap bisa login di `http://` LAN/Termux).
- **Ringkasan**: KPI lokal, **IndexedDB Storage Meter** real-time, shortcut cepat, Activity Log terbaru.
- **Backsound**: 4 preset Web Audio sintetis (`Coastal Glass`, `Late Night Rain`, `Sunlit Lo-Fi`, `Minimalist Horizon`), upload file backsound khusus, URL eksternal, toggle auto-pause.
- **Musik & Spotify**: **Multi-file Drag & Drop upload** + progress, auto-parse `Artis - Judul`, kompresi **cover art**, edit inline, reorder `↑/↓`, pencarian & filter, **Repair Audio Library**, editor sorotan Wrapped (`379.879`, `NewJeans`, `OMG`), dan multi-playlist Spotify embed.
- **Profil & Konten**: Edit teks hero/bio/heading & CRUD Catatan Singkat di Home.
- **Sosial Media**: CRUD, toggle aktif/nonaktif, dan reorder kanal sosial.
- **Appearance & Sistem**: Dusk/Frost, slider blur/alpha/caustics, kontrol Lenis & mode dock, Sound Engine SFX (`Liquid Crystal` / `Ceramic`), ganti login, Maintenance Mode, Diagnostik, Backup/Import JSON (menjaga file audio lokal tetap aman), dan Reset Default.

## Cara Menjalankan
Cukup buka lewat server lokal sederhana (mis. Live Server di VS Code, `python3 -m http.server 8000` di Termux/PC), atau deploy langsung ke Firebase Hosting / Netlify / GitHub Pages.
