/* ================= KONFIGURASI: EDIT BAGIAN INI SAJA ================= */
const CONFIG = {
  name: "Nama Kamu",
  username: "@usernamekamu",
  status: "Currently available",
  tagline: "Creator & Music Lover",
  bio: "Menikmati senja, musik, dan membangun hal-hal kecil yang berarti.",
  location: "Manado, Indonesia",
  timezone: "Asia/Makassar",           // zona waktu jam digital
  avatar: "assets/images/profile.jpg", // letakkan foto di folder assets/images
  email: "email@kamu.com",
  whatsapp: "6281234567890",           // format internasional tanpa + atau 0
  autoScene: true,                     // pergantian latar otomatis
  sceneSeconds: 90,                    // durasi 1 siklus (fajar > golden hour > senja > malam)
  socials: [
    { n: "TikTok",    i: "fa-brands fa-tiktok",    u: "https://tiktok.com/@username",        d: "@username" },
    { n: "Instagram", i: "fa-brands fa-instagram", u: "https://instagram.com/username",      d: "Foto & cerita harian" },
    { n: "Facebook",  i: "fa-brands fa-facebook",  u: "https://facebook.com/username",       d: "Nama Facebook" },
    { n: "Spotify",   i: "fa-brands fa-spotify",   u: "https://open.spotify.com/user/xxxx",  d: "Playlist favorit" },
    { n: "YouTube",   i: "fa-brands fa-youtube",   u: "https://youtube.com/@username",       d: "Video & konten" },
    { n: "WhatsApp",  i: "fa-brands fa-whatsapp",  u: "https://wa.me/6281234567890",         d: "Chat langsung" },
    { n: "Telegram",  i: "fa-brands fa-telegram",  u: "https://t.me/username",               d: "@username" },
    { n: "GitHub",    i: "fa-brands fa-github",    u: "https://github.com/username",         d: "Proyek & kode" }
  ],
  about: [
    "Halo! Saya pemilik ruang digital ini. Ganti teks ini dengan cerita singkat tentang dirimu.",
    "Saya suka senja, musik yang menenangkan, dan menciptakan sesuatu dari nol."
  ],
  // id = bagian akhir link playlist: open.spotify.com/playlist/<ID>
  playlists: [
    { n: "Golden Hour Vibes", d: "Lagu hangat untuk sore hari.",    id: "37i9dQZF1DX4WYpdgoIcn6", img: "", c: "linear-gradient(135deg,#ff9a3c,#e8546a)" },
    { n: "Late Night Drive",  d: "Teman perjalanan setelah gelap.", id: "37i9dQZF1DX6J5NfMJS675", img: "", c: "linear-gradient(135deg,#6b3fa0,#1d1740)" },
    { n: "Chill & Focus",     d: "Tenang untuk bekerja.",           id: "37i9dQZF1DWZeKCadgRdKQ", img: "", c: "linear-gradient(135deg,#ffc468,#c2603a)" }
  ],
  songs: ["Judul Lagu 1 - Artis", "Judul Lagu 2 - Artis", "Judul Lagu 3 - Artis", "Judul Lagu 4 - Artis"]
};
/* ===================== AKHIR KONFIGURASI ===================== */

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer:coarse)").matches;

/* ---------- Render konten ---------- */
$("#name").textContent = CONFIG.name; $("#user").textContent = CONFIG.username;
$("#status").textContent = CONFIG.status; $("#bio").textContent = CONFIG.bio;
$("#loc").textContent = CONFIG.location + " | " + CONFIG.tagline;
const av = $("#avatar"), ini = $("#ini");
ini.textContent = CONFIG.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
av.src = CONFIG.avatar; av.onerror = () => { av.style.display = "none"; ini.style.display = "flex"; };
const arrow = '<em class="fa-solid fa-arrow-right"></em>';
$("#links").innerHTML = CONFIG.socials.map(s => `<a class="rl rv" href="${s.u}" target="_blank" rel="noopener"><i class="${s.i}"></i><span><b>${s.n}</b><small>${s.d}</small></span>${arrow}</a>`).join("");
$("#space").innerHTML = CONFIG.socials.map(s => `<a href="${s.u}" target="_blank" rel="noopener"><i class="${s.i}"></i>${s.n}</a>`).join("");
$("#aboutTxt").innerHTML = CONFIG.about.map(t => `<p>${t}</p>`).join("");
$("#songs").innerHTML = CONFIG.songs.map(t => `<li>${t}</li>`).join("");
$("#pls").innerHTML = CONFIG.playlists.map((p, k) => `<div class="pl rv"><div class="cov" style="background-image:${p.img ? `url('${p.img}')` : p.c}">${p.img ? "" : '<i class="fa-solid fa-headphones"></i>'}</div><div><b>${p.n}</b><p>${p.d}</p><div class="row"><button class="mini" data-pl="${k}">Putar di sini</button><a class="mini" href="https://open.spotify.com/playlist/${p.id}" target="_blank" rel="noopener">Open on Spotify</a></div></div></div>`).join("");
const setEmbed = k => $("#embed").src = `https://open.spotify.com/embed/playlist/${CONFIG.playlists[k].id}?utm_source=generator&theme=0`;
$("#pls").addEventListener("click", e => { const b = e.target.closest("[data-pl]"); if (b) { setEmbed(+b.dataset.pl); toast("Playlist dimuat"); } });
setEmbed(0);
$("#waBtn").href = `https://wa.me/${CONFIG.whatsapp}`; $("#mailBtn").href = `mailto:${CONFIG.email}`; $("#mailTxt").textContent = CONFIG.email;

/* ---------- Toast, salin, bagikan, jam ---------- */
let tt; function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2200); }
$("#copyBtn").onclick = async () => {
  try { await navigator.clipboard.writeText(location.origin + location.pathname); } catch (e) {
    const i = document.createElement("input"); i.value = location.href; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove();
  } toast("Link berhasil disalin!");
};
$("#shareBtn").onclick = async () => { if (navigator.share) { try { await navigator.share({ title: CONFIG.name, text: CONFIG.bio, url: location.href }); } catch (e) {} } else $("#copyBtn").click(); };
const fmt = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: CONFIG.timezone });
const clk = () => $("#clock").textContent = fmt.format(new Date()).replace(/\./g, ":"); clk(); setInterval(clk, 1000);

/* ---------- Dock + pergantian halaman ---------- */
const ind = $(".ind");
const moveInd = () => { const b = $(".dock .on"); ind.style.width = b.offsetWidth + "px"; ind.style.transform = `translateX(${b.offsetLeft}px)`; };
let curV = "home", busy = false;
function show(id, push = true) {
  if (id === curV || busy || !$("#" + id)) return; busy = true;
  const a = $("#" + curV), b = $("#" + id);
  $$(".dock button").forEach(x => x.classList.toggle("on", x.dataset.view === id)); moveInd();
  a.classList.add("out");
  setTimeout(() => {
    a.classList.remove("active", "out"); b.classList.add("active"); curV = id; scrollTo(0, 0);
    $$(".rv", b).forEach((el, k) => { el.classList.remove("in"); el.style.setProperty("--d", Math.min(k, 8) * .07 + "s"); io.observe(el); });
    if (push) history.replaceState(null, "", "#" + id); busy = false;
  }, reduce ? 0 : 320);
}
$$(".dock button").forEach(b => b.onclick = () => show(b.dataset.view));
addEventListener("hashchange", () => show(location.hash.slice(1), false));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1, rootMargin: "0px 0px -30px 0px" });
$$("#home .rv").forEach((el, k) => { el.style.setProperty("--d", Math.min(k, 10) * .08 + "s"); io.observe(el); });
let tk = false; addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { $("#toTop").classList.toggle("show", scrollY > 420); tk = false; }); } }, { passive: true });
$("#toTop").onclick = () => scrollTo({ top: 0, behavior: "smooth" });

/* ---------- Kursor halus, efek magnet berpegas ---------- */
let mx = 0, my = 0, cxp = 0, cyp = 0, mag = null; const cur = $("#cur"), mags = new Map();
document.addEventListener("pointermove", e => {
  mx = e.clientX; my = e.clientY;
  if (e.pointerType === "mouse") {
    cur.classList.add("on"); cur.classList.toggle("big", !!e.target.closest("a,button"));
    const m = e.target.closest(".mag"); if (m !== mag) { if (mag) mags.set(mag, [0, 0, mags.get(mag)?.[2] || 0, mags.get(mag)?.[3] || 0]); mag = m; }
    if (m) { const r = m.getBoundingClientRect(), o = mags.get(m) || [0, 0, 0, 0]; mags.set(m, [(e.clientX - r.left - r.width / 2) * .22, (e.clientY - r.top - r.height / 2) * .3, o[2], o[3]]); }
  }
}, { passive: true });
if (!touch) document.body.classList.add("hascur");
function ui() {
  cxp += (mx - cxp) * .22; cyp += (my - cyp) * .22; cur.style.transform = `translate3d(${cxp}px,${cyp}px,0)`;
  mags.forEach((v, el) => { v[2] += (v[0] - v[2]) * .18; v[3] += (v[1] - v[3]) * .18; el.style.translate = `${v[2].toFixed(2)}px ${v[3].toFixed(2)}px`; if (!v[0] && !v[1] && Math.abs(v[2]) < .05 && Math.abs(v[3]) < .05) { el.style.translate = ""; mags.delete(el); } });
}

/* ================= SCENE GOLDEN HOUR ================= */
const sk = $("#sky"), ld = $("#land"), sx_ = sk.getContext("2d"), cx = ld.getContext("2d"), sunEl = $("#sun"), root = document.documentElement.style;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t), mixA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgb = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;
const PH = [
  { n: "Fajar",       s: ["#2a1d4e", "#9a5a86", "#ffb894"], sun: .78, c: "#ffd9b0", a: .7, k: .25 },
  { n: "Golden Hour", s: ["#3a2a66", "#f08a45", "#ffd079"], sun: .58, c: "#ffd27a", a: 1,  k: 0 },
  { n: "Senja",       s: ["#1d1740", "#c14b58", "#ff8f4e"], sun: .78, c: "#ff9a55", a: .9, k: .3 },
  { n: "Malam",       s: ["#070616", "#1f1440", "#5c3057"], sun: 1.15, c: "#ff7a4a", a: .1, k: 1 }
].map(p => ({ ...p, s: p.s.map(hex), c: hex(p.c) }));
let W, H, S, P = .3, target = null, auto = CONFIG.autoScene, T = 0, px = 0, tx = 0, last = 0, n = 0;
function size() {
  const nw = innerWidth, nh = innerHeight; if (W === nw && (touch ? nh <= H : nh === H)) return;
  W = nw; H = touch ? Math.max(nh, H || 0) : nh; S = touch ? 1 : Math.min(devicePixelRatio || 1, 1.25);
  [sk, ld].forEach(c => { c.width = W * S; c.height = H * S; c.style.width = W + "px"; c.style.height = H + "px"; });
  sx_.setTransform(S, 0, 0, S, 0, 0); cx.setTransform(S, 0, 0, S, 0, 0);
  root.setProperty("--d", Math.min(W, H) * .17 + "px"); n = 0; moveInd();
}
size(); addEventListener("resize", size);
addEventListener("pointermove", e => { tx = e.clientX / W - .5; }, { passive: true });
const rnd = k => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const stars = Array.from({ length: 80 }, (_, i) => ({ x: rnd(i + 1), y: rnd(i + 99) * .6, r: rnd(i + 7) * 1.2 + .3, p: rnd(i + 3) * 6 }));
const flies = Array.from({ length: 22 }, (_, i) => ({ x: rnd(i + 20), y: .55 + rnd(i + 50) * .4, p: rnd(i) * 6, s: .3 + rnd(i + 9) }));
let leaves = [];
function spawn(x, y, k = 1) { for (let i = 0; i < k && leaves.length < 45; i++) leaves.push({ x: x + (Math.random() - .5) * 30, y, vy: 16 + Math.random() * 20, ph: Math.random() * 6, r: Math.random() * 6, s: 3 + Math.random() * 3, w: 10 + Math.random() * 40, o: Math.random() }); }
addEventListener("pointerdown", e => { if (!e.target.closest("a,button,.glass,iframe")) spawn(e.clientX, e.clientY, 12); });
$("#autoBtn").onclick = e => { auto = !auto; e.currentTarget.setAttribute("aria-pressed", auto); toast(auto ? "Latar otomatis aktif" : "Latar otomatis dimatikan"); };
$("#sceneBtn").onclick = () => { target = (Math.floor(P * 4 + 1e-6) + 1) / 4; };
function sky(c) {
  const k = PH.length, f = (c % 1 + 1) % 1 * k, i = Math.floor(f), t = sm(f - i), A = PH[i], B = PH[(i + 1) % k];
  return { s: A.s.map((v, j) => mixA(v, B.s[j], t)), sun: lerp(A.sun, B.sun, t), c: mixA(A.c, B.c, t), a: lerp(A.a, B.a, t), k: lerp(A.k, B.k, t), n: (t > .5 ? B : A).n };
}
function hills(base, amp, col, seed, par) {
  cx.beginPath(); cx.moveTo(0, H);
  for (let x = 0; x <= W + 24; x += 24) cx.lineTo(x, H * base - Math.sin(x * .004 + seed) * amp - Math.sin(x * .011 + seed * 2) * amp * .35 + px * par);
  cx.lineTo(W, H); cx.fillStyle = col; cx.fill();
}
function branch(x, y, l, a, d, id, k, lp) {
  const sw = Math.sin(T * .9 + id * .9) * .012 * (8 - d) * (1 + .5 * Math.sin(T * .3));
  const x2 = x + Math.sin(a + sw) * l, y2 = y - Math.cos(a + sw) * l;
  cx.lineWidth = Math.max(.8, d * 1.7 * k); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x2, y2); cx.stroke();
  if (d <= 1) { const p = id % 2 ? lp[1] : lp[0]; for (let j = 0; j < 3; j++) { const o = rnd(id * 3 + j); p.moveTo(x2 + 9 * k, y2); p.arc(x2 + (o - .5) * 26 * k, y2 + (rnd(id + j) - .6) * 22 * k, (7 + o * 7) * k, 0, 6.3); } return; }
  const sp = .3 + rnd(id) * .25, nl = l * (.72 + rnd(id + 4) * .08);
  branch(x2, y2, nl, a + sw * .5 - sp, d - 1, id * 2 + 1, k, lp);
  branch(x2, y2, nl, a + sw * .5 + sp * .9, d - 1, id * 2 + 2, k, lp);
}
function frame(now) {
  requestAnimationFrame(frame); ui();
  if (document.hidden || now - last < 32) return;
  const dt = Math.min((now - last) / 1000, .1); last = now; n++; if (!reduce) T += dt;
  px += (tx * 30 - px) * .08;
  if (target !== null) { P += Math.min(.008, target - P); if (target - P < 1e-4) { P = target; target = null; } }
  else if (auto && !reduce) P += dt / CONFIG.sceneSeconds;
  const c = sky(P), wide = W >= 900;
  const sx = W * (wide ? .52 : .5) + W * .17 * Math.sin(P * 6.283) - px * .6, sy = H * c.sun;
  sunEl.style.transform = `translate3d(${sx}px,${sy}px,0)`;
  if (n % 6 === 1) { // langit & warna cahaya: cukup ~5 kali per detik
    root.setProperty("--sc", c.c.map(v => v | 0).join(" ")); root.setProperty("--sa", c.a.toFixed(2));
    if ($("#phase").textContent !== c.n) $("#phase").textContent = c.n;
    const g = sx_.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgb(c.s[0])); g.addColorStop(.55, rgb(c.s[1])); g.addColorStop(1, rgb(c.s[2]));
    sx_.fillStyle = g; sx_.fillRect(0, 0, W, H);
    if (c.k > .3) { sx_.fillStyle = "#fff"; stars.forEach(s => { sx_.globalAlpha = (c.k - .3) * (.4 + .6 * Math.sin(T * 1.5 + s.p) ** 2); sx_.beginPath(); sx_.arc(s.x * W, s.y * H, s.r, 0, 6.3); sx_.fill(); }); sx_.globalAlpha = 1; }
  }
  cx.clearRect(0, 0, W, H);
  const hc = k => rgb(mixA(mixA(hex("#2a1538"), c.s[2], k), [8, 4, 20], c.k * .6));
  hills(.74, 34, hc(.45), 1, -.3); hills(.8, 40, hc(.25), 3, -.6);
  const k = Math.min(1, H / 760) * (W < 600 ? .85 : 1), tx0 = W * (wide ? .8 : .8) + px * .5, ty0 = H * .9, lp = [new Path2D(), new Path2D()];
  cx.strokeStyle = rgb(mixA(hex("#1a0d24"), [6, 3, 14], c.k)); cx.lineCap = "round"; branch(tx0, ty0, 112 * k, 0, 7, 1, k, lp);
  const lg = mixA(mixA(hex("#d98a2b"), c.c, .35 * c.a), [10, 6, 24], c.k * .75), lg2 = mixA(mixA(hex("#f0b04c"), c.c, .5 * c.a), [14, 8, 30], c.k * .75);
  cx.fillStyle = rgb(lg, .92); cx.fill(lp[0]); cx.fillStyle = rgb(lg2, .85); cx.fill(lp[1]);
  hills(.88, 26, hc(.05), 5, -1);
  if (c.k > .4) flies.forEach(f => { const x = f.x * W + Math.sin(T * f.s + f.p) * 30, y = f.y * H + Math.cos(T * f.s * .8 + f.p) * 20; cx.fillStyle = `rgba(255,225,130,${(c.k - .4) * (.4 + .6 * Math.sin(T * 2 + f.p) ** 2)})`; cx.beginPath(); cx.arc(x, y, 2.2, 0, 6.3); cx.fill(); });
  if (!reduce && Math.random() < dt * 1.2) spawn(tx0 + (Math.random() - .5) * 190 * k, ty0 - (130 + Math.random() * 120) * k);
  leaves = leaves.filter(l => l.y < H + 20);
  leaves.forEach(l => { l.y += l.vy * dt; l.x += Math.sin(T * 1.4 + l.ph) * l.w * dt - 8 * dt; l.r += dt * 2; cx.save(); cx.translate(l.x, l.y); cx.rotate(l.r); cx.fillStyle = rgb(l.o > .5 ? lg2 : lg, .9); cx.beginPath(); cx.ellipse(0, 0, l.s, l.s * .5, 0, 0, 6.3); cx.fill(); cx.restore(); });
}
requestAnimationFrame(frame);

/* ---------- Loader & halaman awal ---------- */
addEventListener("load", () => { moveInd(); setTimeout(() => $("#loader").classList.add("done"), 800); });
if (document.fonts) document.fonts.ready.then(moveInd);
if (location.hash.length > 1 && $(location.hash)) { const h = location.hash.slice(1); history.replaceState(null, "", "#home"); show(h, false); }
