import { SQUASH, lightOf, kamera } from './stacks.js';
import { layar } from './layar.js'; // saiz ruang permainan (landskap walaupun telefon dipegang tegak)
import { kualiti } from './kualiti.js';

import { ikon } from './sisipan.js'; // ikon tanda misi sampingan (Bab 1-2)

const PAL = {
  '.': ['#6fae5a', '#79b861', '#66a354'], ',': ['#cfa76c', '#d8b279', '#c49b61'], s: ['#e0cb8e', '#e8d59b', '#d6bf80'],
  '#': ['#8d909c', '#989ba6', '#7f828f'], '~': ['#3f86b8', '#4791c2', '#3a7dae'], '=': ['#9a6840', '#a87448', '#85573a'],
  g: ['#5c8f5e', '#68a068', '#4f7f56'], d: ['#94795a', '#a08464', '#836a50'], w: ['#357381', '#3d7f8b', '#2f6875'], p: ['#857a72', '#93887d', '#766b66'],
};
// siang di Kampung: [asas, terang, bayang]
const SIANG = { ...PAL, '.': ['#85ad48', '#96b94e', '#749c41'], ',': ['#e6ad68', '#f3bd79', '#d49b58'], s: ['#efd08c', '#f8de9f', '#ddbb78'],
  '#': ['#a3958a', '#b5a698', '#877c78'], '~': ['#20878a', '#2a9594', '#1b757a'], '=': ['#91512d', '#a9643a', '#70402a'],
  // Bab 3 (Bendang Tiga Parit, Jelapang): sawah, batas, parit, lantai kayu, sempadan pejal dan dinding
  h: ['#70ac34', '#b0d64a', '#387430'], b: ['#e6ad68', '#f3bd79', '#d49b58'], q: ['#20878a', '#2a9594', '#1b757a'], j: ['#91512d', '#cb8450', '#512d25'],
  x: ['#387430', '#428838', '#265c32'], X: ['#512d25', '#91512d', '#302023'],
  // Bab 4 (Balai Lama): papan serambi gelap dan laluan terang, lantai dan dinding bata bilik acuan, tangga, pentas hangus
  u: ['#512d25', '#6a3a2a', '#3c2420'], l: ['#91512d', '#a9643a', '#70402a'], k: ['#7a3029', '#8f3a2d', '#5e2622'], B: ['#be502c', '#fc9650', '#7a3029'],
  t: ['#91512d', '#cb8450', '#512d25'], c: ['#584046', '#926050', '#322632'], W: ['#512d25', '#91512d', '#302023'],
  // Bab 5 (Jeti Lama): papan jeti lembap, lumpur tebing, lantai dan dinding gua berlumut, air cetek kolam, pelantar kering, tangga batu
  e: ['#7a4630', '#91512d', '#512d25'], m: ['#6a5040', '#7d6048', '#4e3a32'], r: ['#655e64', '#7a7078', '#4c444c'], R: ['#3a343c', '#4c444c', '#262028'],
  a: ['#285b73', '#609ca6', '#18334c'], o: ['#a3958a', '#dcc8b2', '#655e64'], z: ['#a3958a', '#dcc8b2', '#655e64'],
  // Bab 6 (dasar perigi): papak batu disusun dalam gelang sepusat di sekeliling batu mata air
  O: ['#8c8078', '#a3958a', '#4c444c'] };
const LURUS = '=#bqjxXulkBtcWeRozO'; // tepi buatan manusia: tidak digoyang (batas, parit, lantai jelapang, bangunan balai)
const GERAK = { api: ['api', 'api1', 'api2'], well: ['well', 'well1', 'well2'], pisang: ['pisang', 'pisang1', 'pisang2'], pisangb: ['pisangb', 'pisangb1', 'pisangb2'], roda: ['roda2', 'roda1', 'roda'], padi: ['padi', 'padi1'] }; // roda: berpusing terbalik
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const ATAP = { gerai_kuih: 'gerai_kuih_atap', gerai_nasi: 'gerai_nasi_atap' }; // gerai: meja dan kanopi berasingan
const turnOf = (f) => Math.atan2(-f[0], f[1]); // sprite menghadap +y

export class Renderer {
  constructor(canvas, stacks, map) {
    Object.assign(this, { canvas, stacks, map, grounds: new Map(), cam: { x: 0, y: 0, a: 0 }, shake: 0, parts: [], texts: [], rings: [] });
    this.out = canvas.getContext('2d');
    this.low = document.createElement('canvas'); this.g = this.low.getContext('2d');
    this.shade = document.createElement('canvas'); this.sg = this.shade.getContext('2d');
    this.setMap(map);
    this.resize();
  }

  setMap(map) {
    this.map = map; this.parts = []; this.texts = []; this.rings = [];
    if (!this.grounds.has(map)) this.grounds.set(map, map.siang ? this.paintDay() : this.paintGround());
    this.ground = this.grounds.get(map);
    // jubin air untuk kilauan, dikira sekali setiap peta (bukan imbas seluruh peta setiap bingkai); urutan sama seperti imbasan lama
    const G = map.ground; this.air = [];
    for (let y = 0; y < G.length; y++) for (let x = 0; x < G.length; x++) if (G[y][x] === '~' || G[y][x] === 'w' || G[y][x] === 'q' || G[y][x] === 'a') this.air.push(x, y, hash(x, y), hash(y, x));
  }

  resize() {
    // piksel peranti penuh: saiz CSS kanvas = saiz sandaran / DPR, supaya tiada lajur diregang pada DPR 1.25/1.5
    // Kualiti Rendah: piksel peranti dihadkan (js/kualiti.js), pelayar membesarkan kanvas dengan image-rendering: pixelated.
    // Skala seni dikira dari DPR penuh dahulu, kemudian Rendah pilih skala integer yang lebih kecil: kanvas seni (pandangan
    // dunia) kekal sama saiz seperti Tinggi, hanya kanvas keluaran yang mengecil.
    const full = window.devicePixelRatio || 1, k = Math.max(1, Math.round(Math.sqrt(Math.floor(layar.lebar * full) * Math.floor(layar.tinggi * full)) / 270));
    const cap = kualiti.dpr(), kr = cap >= full ? k : Math.min(k, Math.max(1, Math.floor((k * cap) / full + 1e-9))); // Tinggi: sentiasa skala penuh, tanpa bergantung pada pembundaran k*cap/full
    const dpr = (this.dpr = kr === k ? full : (full * kr) / k), W = Math.floor(layar.lebar * dpr), H = Math.floor(layar.tinggi * dpr);
    this.canvas.width = W; this.canvas.height = H; this.canvas.style.width = `${W / dpr}px`; this.canvas.style.height = `${H / dpr}px`;
    this.scale = kr;
    for (const c of [this.low, this.shade]) { c.width = Math.ceil(W / this.scale) + 2; c.height = Math.ceil(H / this.scale) + 2; }
  }

  paintGround() {
    const { ground, tile: T } = this.map, n = ground.length, c = document.createElement('canvas');
    c.width = c.height = n * T;
    const g = c.getContext('2d');
    const smooth = (x, y, k) => { const X = Math.floor(x / k), Y = Math.floor(y / k), e = (t) => t * t * (3 - 2 * t), u = e(x / k - X), v = e(y / k - Y); return (hash(X, Y) * (1 - u) + hash(X + 1, Y) * u) * (1 - v) + (hash(X, Y + 1) * (1 - u) + hash(X + 1, Y + 1) * u) * v; };
    // sempadan tile digoyang sedikit supaya tak nampak petak; jambatan dan batu kekal lurus
    const at = (x, y) => ground[Math.min(n - 1, Math.max(0, y))][Math.min(n - 1, Math.max(0, x))];
    for (let y = 0; y < n * T; y += 2) for (let x = 0; x < n * T; x += 2) {
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      let k = at(tx, ty);
      if (k !== '=' && k !== '#') {
        const wob = at(Math.floor((x + Math.sin(y * 0.19) * 3 + (hash(x, y) - 0.5) * 3) / T), Math.floor((y + Math.sin(x * 0.17) * 3 + (hash(y, x) - 0.5) * 3) / T));
        if (wob !== '=' && wob !== '#') k = wob;
      }
      const p = PAL[k], patch = hash(x >> 3, y >> 3), h = hash(x + 9, y + 5);
      let col = h < 0.05 ? p[1] : h > 0.95 ? p[2] : patch > 0.82 && (k === '.' || k === 'g') ? p[1] : p[0];
      if (k === 'g' || k === 'd' || k === 'w') { // AD01: tiga tona berkelompok, saiz kelompok sama seperti tanah siang; tiada bintik terang di air
        const X = x >> 1, Y = y >> 1, a = smooth(X + 40, Y, 13) * 0.75 + smooth(X, Y + 70, 4) * 0.25;
        col = a > (k === 'w' ? 0.68 : 0.62) ? p[1] : a < 0.36 ? p[2] : p[0];
      }
      if (k === 'p') { const a = smooth((x >> 1) + 11, (y >> 1) + 23, 22); col = a > 0.66 ? p[1] : a < 0.32 ? p[2] : p[0]; } // AD01: tanah sarang tiga satah besar yang tenang, tiada bintik
      if (k === '#' && (x % T === 0 || y % T === 0)) col = p[2];
      if (k === '=') col = x % 8 === 0 || at(tx, Math.floor((y - 2) / T)) !== '=' || at(tx, Math.floor((y + 2) / T)) !== '=' || at(Math.floor((x - 2) / T), ty) !== '=' || at(Math.floor((x + 2) / T), ty) !== '=' ? '#6a4630' : (x >> 3) % 2 ? p[0] : p[1]; // papan + rasuk tepi gelap
      g.fillStyle = col; g.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 2600; i++) { // rumput dan bunga kecil
      const x = Math.floor(hash(i, 1) * n * T), y = Math.floor(hash(i, 2) * n * T);
      const k = at(Math.floor(x / T), Math.floor(y / T));
      if (k !== '.' && k !== 'g') continue;
      if (i % 9 === 0) { g.fillStyle = ['#f6e27a', '#f4f0ea', '#f08ca0'][i % 3 === 0 ? (i / 9) % 3 : 0]; g.fillRect(x, y, 2, 2); }
      else { g.fillStyle = k === 'g' ? '#47754f' : '#5a9649'; g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y + 1, 1, 2); }
    }
    return c;
  }

  // tanah siang: kelompok warna besar, tepi jalan lembut, rumput jarang
  paintDay() {
    const { ground, tile: T } = this.map, n = ground.length, S = n * T, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d'), at = (x, y) => ground[Math.min(n - 1, Math.max(0, y))][Math.min(n - 1, Math.max(0, x))];
    const smooth = (x, y, k) => { const X = Math.floor(x / k), Y = Math.floor(y / k), e = (t) => t * t * (3 - 2 * t), u = e(x / k - X), v = e(y / k - Y); return (hash(X, Y) * (1 - u) + hash(X + 1, Y) * u) * (1 - v) + (hash(X, Y + 1) * (1 - u) + hash(X + 1, Y + 1) * u) * v; };
    const kind = new Array(S * S / 4), H = S / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      let k = at(Math.floor(x * 2 / T), Math.floor(y * 2 / T));
      if (!LURUS.includes(k)) { const w = at(Math.floor((x * 2 + (smooth(x, y, 7) - 0.5) * 15) / T), Math.floor((y * 2 + (smooth(y + 99, x, 7) - 0.5) * 15) / T)); if (!LURUS.includes(w)) k = w; }
      kind[y * H + x] = k;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const k = kind[y * H + x], p = SIANG[k], X = x * 2, Y = y * 2, a = smooth(x + 40, y, 13) * 0.75 + smooth(x, y + 70, 4) * 0.25;
      const beside = (r, q) => kind[y * H + Math.min(H - 1, x + r)] === q || kind[y * H + Math.max(0, x - r)] === q || kind[Math.min(H - 1, y + r) * H + x] === q || kind[Math.max(0, y - r) * H + x] === q;
      let col = a > 0.62 ? p[1] : a < 0.36 ? p[2] : p[0];
      if (k === '#') { const q = hash(((X / T | 0) + (Y / T & 1)) >> 1, (Y / T | 0) + 50); col = X % T === 0 || Y % T === 0 ? '#655e64' : q < 0.6 ? p[0] : q < 0.86 ? p[1] : p[2]; } // papak berkumpul dua jubin, tona tenang
      if (k === '=') col = X % 8 === 0 || kind[Math.max(0, y - 1) * H + x] !== '=' || kind[Math.min(H - 1, y + 1) * H + x] !== '=' ? '#512d25' : (X >> 3) % 2 ? p[0] : p[1]; // papan melintang + rasuk tepi gelap
      if (k === 's') { const q = smooth(x + 7, y + 3, 3); col = q > 0.64 ? p[1] : q < 0.34 ? p[2] : p[0]; } // pasir berkelompok kecil di tebing
      if (k === ',' && beside(1, '.')) col = '#bc844c';
      else if (k === ',' && beside(2, '.') && hash(x, y) < 0.5) col = '#d49b58';
      if (k === '.' && beside(1, ',')) col = hash(x, y) < 0.4 ? '#658c3c' : p[2];
      if (k === 's' && beside(1, '~')) col = '#c9a868';
      if (k === 'h') { // sawah: baris rumpun, alur air gelap antara baris, sesekali tangkai emas
        const row = (Y >> 1) % 4, q = hash(x >> 1, y >> 2);
        col = row === 3 ? p[2] : q > 0.7 ? p[1] : p[0];
        if (row !== 3 && hash(x, y + 7) < 0.035) col = '#ebaf2c';
      }
      if ((k === 'b' || k === ',') && beside(1, 'h')) col = '#bc844c'; // tepi batas dan jalan di sebelah sawah
      if (k === 'q') col = beside(1, 'b') || beside(1, ',') || beside(1, 'h') || beside(1, 'x') ? '#15585f' : a > 0.6 ? p[1] : p[0]; // parit: tebing gelap
      if (k === 'j') { // lantai papan melintang; jalur cahaya gading masuk antara papan dinding
        const plank = Y >> 3, seg = (X + plank * 13) >> 5, d = (X + Y * 0.6) % 44;
        col = Y % 8 === 0 || (X + plank * 13) % 32 === 0 ? p[2] : hash(seg, plank) > 0.7 ? '#a35e34' : p[0];
        if (d < 6 && Y % 8) col = d < 2 ? '#fae4b9' : p[1];
      }
      if (k === 'x') { const q = smooth(x + 3, y + 17, 5); col = q > 0.66 ? p[1] : q < 0.3 ? p[2] : p[0]; }
      if (k === 'X' || k === 'W') col = X % 6 === 0 ? p[2] : (Y >> 2) % 2 ? p[0] : p[1];
      if (k === 'u' || k === 'l' || k === 'c') { // papan melintang 8 px, sambungan berselang; habuk gergaji gading di serambi, jelaga di pentas
        const plank = Y >> 3, seg = (X + plank * 21) >> 5;
        col = Y % 8 === 0 || (X + plank * 21) % 32 === 0 ? p[2] : hash(seg, plank + 9) > 0.72 ? p[1] : p[0];
        if (k === 'u' && hash(x, y + 3) < 0.03) col = hash(y, x) < 0.5 ? '#fae4b9' : '#cbb28c';
        if (k === 'c' && smooth(x + 11, y + 5, 5) > 0.7) col = hash(x, y) < 0.6 ? '#322632' : '#1e1828';
      }
      if (k === 'k' || k === 'B') { // bata 8x4 bersilang, sambungan gelap; dinding lebih terang di tepi atas
        const row = Y >> 2, off = (row & 1) * 4;
        col = Y % 4 === 0 || (X + off) % 8 === 0 ? (k === 'B' ? '#7a3029' : '#4a1f1c') : hash((X + off) >> 3, row) > 0.7 ? p[1] : p[0];
        if (k === 'k' && hash(x + 5, y) < 0.04) col = '#322632'; // jelaga
      }
      if (k === 't') col = Y % 4 === 0 ? p[2] : Y % 4 === 1 ? p[1] : p[0]; // anak tangga
      if (k === 'e') { // papan jeti lembap: papan 8 px, sambungan gelap, kesan basah gelap berkelompok
        const plank = Y >> 3, seg = (X + plank * 17) >> 5;
        col = Y % 8 === 0 || (X + plank * 17) % 32 === 0 ? p[2] : hash(seg, plank + 3) > 0.75 ? p[1] : p[0];
        if (Y % 8 && smooth(x + 21, y + 4, 4) > 0.72) col = '#5e3628';
      }
      if (k === 'm') { const q = smooth(x + 5, y + 9, 4); col = q > 0.7 ? p[1] : q < 0.3 ? p[2] : p[0]; if (smooth(x + 50, y, 6) > 0.8) col = '#3e4c52'; } // lumpur, lopak air hujan
      if (k === 'r') { const q = smooth(x + 2, y + 8, 3); col = q > 0.68 ? p[1] : q < 0.32 ? p[2] : p[0]; if (smooth(x + 13, y + 40, 5) > 0.74) col = hash(x, y) < 0.5 ? '#387430' : '#2d5a2c'; } // batu basah, lumut
      if (k === 'R') { const q = smooth(x + 9, y + 1, 3); col = q > 0.62 ? p[1] : q < 0.3 ? p[2] : p[0]; if (beside(1, 'r') || beside(1, 'a')) col = '#1e1828'; } // dinding gua: tepi gelap
      if (k === 'a') { const q = smooth(x + 30, y + 3, 5); col = beside(1, 'o') || beside(1, 'R') || beside(1, 'z') ? p[2] : q > 0.72 ? p[1] : q < 0.28 ? p[2] : p[0]; } // air cetek: tebing gelap
      if (k === 'o') { const q = hash(((X / T | 0) + (Y / T & 1)) >> 1, (Y / T | 0) + 70); col = X % T === 0 || Y % T === 0 ? p[2] : q < 0.6 ? p[0] : q < 0.85 ? p[1] : '#8a8078'; } // pelantar papak batu kering
      if (k === 'z') col = Y % 4 === 0 ? p[2] : Y % 4 === 1 ? p[1] : p[0];
      if (k === 'O') { // gelang 20 px, papak sama panjang (kira-kira 26 px) dalam setiap gelang, sambungan gelap
        const [cx, cy] = this.map.arena?.pusat || [S / 2, S / 2], dx = X - cx, dy = Y - cy, r = Math.hypot(dx, dy), ring = Math.floor(r / 20), n = Math.max(1, Math.round((2 * Math.PI * r) / 26));
        const u = ((Math.atan2(dy, dx) / (2 * Math.PI) + 1 + ring * 0.37) % 1) * n, seg = Math.floor(u), arc = ((u - seg) * 2 * Math.PI * r) / n;
        col = r % 20 < 2 || arc < 2 ? p[2] : hash(seg, ring + 40) > 0.78 ? p[1] : hash(seg + 7, ring) < 0.12 ? '#7a7078' : p[0];
      }
      if (k === '~' && beside(1, 's')) col = smooth(x, y + 31, 2) > 0.42 ? '#7bd9cb' : p[1]; // buih cetek terputus-putus
      else if (k === '~' && beside(2, 's') && hash(x, y) < 0.5) col = p[1];
      g.fillStyle = col; g.fillRect(X, Y, 2, 2);
    }
    for (let i = 0; i < 1500; i++) { // rumput, bunga dan batu kecil
      const x = Math.floor(hash(i, 1) * H), y = Math.floor(hash(i, 2) * H), k = kind[y * H + x], X = x * 2, Y = y * 2;
      if (k === '.') { if (i % 14 === 0) { g.fillStyle = i % 4 ? '#fff3d6' : '#ffe481'; g.fillRect(X, Y, 2, 2); } else { g.fillStyle = i % 3 ? '#658c3c' : '#b8ce59'; g.fillRect(X, Y, 2, 3); g.fillRect(X + 3, Y + 1, 2, 2); } }
      else if (k === ',' && i % 3 === 0) { g.fillStyle = '#ffd28b'; g.fillRect(X, Y, 4, 2); g.fillStyle = '#bc844c'; g.fillRect(X + 1, Y + 2, 3, 1); }
    }
    for (const o of this.map.objects) if (o.type === 'well') { this.paintWellCourt(g, o, T); this.paintWellFlowers(g, o, T, kind, H); }
    return c;
  }

  // lantai batu keliling perigi: dibakar sekali ke tanah, jadi ikut berpusing dan bayang tetap melintasinya
  paintWellCourt(g, well, T) {
    // blok 2 px seperti tanah lain, supaya sambungan tak pecah bila tanah diputar
    const tones = ['#e8c693', '#eecf9d', '#e2bd89'], joint = '#bf8d5d', R = Math.round(T * 1.55), mid = R * 0.62, inner = 12;
    const ox = well.x & ~1, oy = well.y & ~1;
    for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) {
      const cx = ox + x + 1 - well.x, cy = oy + y + 1 - well.y, r = Math.hypot(cx, cy);
      if (r > R) continue;
      let col;
      if (r < inner) col = '#d49b58'; // tanah padat di bawah perigi, bukan cakera gelap
      else {
        const outer = r >= mid, s = (Math.atan2(cy, cx) / Math.PI + 1) * (outer ? 8 : 6) + (outer ? 0.5 : 0), stone = Math.floor(s), arc = (s - stone) * (Math.PI * r / (outer ? 8 : 6));
        if (R - r < 2) col = '#c99462'; // bibir luar sederhana: cukup memisah, tak bergerigi pada sudut serong
        else if (arc < 1.6 || Math.abs(r - mid) < 1) col = joint;
        else if (R - r < 4 && cy < -4) col = '#f6dcae'; // tepi diterangi cahaya dunia
        else col = tones[Math.floor(hash(stone, outer ? 31 : 17) * tones.length)];
      }
      g.fillStyle = col; g.fillRect(ox + x, oy + y, 2, 2);
    }
  }

  // rumpun bunga kecil di bahu jalan dekat perigi sahaja; jalan masuk, kaki pelita dan NPC dibiarkan lapang
  paintWellFlowers(g, well, T, kind, H) {
    const at = (x, y) => (x < 0 || y < 0 || x >= H || y >= H ? null : kind[y * H + x]);
    const clear = [...this.map.objects.filter((o) => o.type === 'pelita').map((o) => [o.x, o.y, 12]), ...(this.map.npcs || []).map((n) => [n.x, n.y, 14]), [this.map.spawn.x, this.map.spawn.y, 14]];
    const a0 = T * 3.6, R = T * 6, dirt = []; // jalan masuk: lengkok tanah yang memotong bulatan sekitar perigi
    for (let i = 0; i < 96; i++) { const t = (i / 96) * Math.PI * 2; dirt.push(at(Math.floor((well.x + Math.cos(t) * a0) / 2), Math.floor((well.y + Math.sin(t) * a0) / 2)) === ','); }
    for (let i = 0; i < 96; i++) if (dirt[i] && !dirt[(i + 95) % 96]) {
      let j = i; while (dirt[(j + 1) % 96] && j - i < 96) j++;
      const t = ((i + j) / 2 / 96) * Math.PI * 2; clear.push([well.x + Math.cos(t) * a0, well.y + Math.sin(t) * a0, T * 1.6]);
    }
    const x0 = Math.max(4, Math.floor((well.x - R) / 2)), x1 = Math.min(H - 5, Math.ceil((well.x + R) / 2)), y0 = Math.max(4, Math.floor((well.y - R) / 2)), y1 = Math.min(H - 5, Math.ceil((well.y + R) / 2));
    for (let y = y0 - (y0 % 4); y <= y1; y += 4) for (let x = x0 - (x0 % 4); x <= x1; x += 4) {
      const X = x * 2, Y = y * 2;
      if (Math.hypot(X - well.x, Y - well.y) > R || at(x, y) !== '.' || hash(x, y + 5) > 0.34) continue;
      if (![1, 2, 3, 4].some((d) => at(x + d, y) === ',' || at(x - d, y) === ',' || at(x, y + d) === ',' || at(x, y - d) === ',')) continue;
      if (clear.some(([cx, cy, r]) => Math.hypot(X - cx, Y - cy) < r)) continue;
      const n = hash(x, y) < 0.5 ? 2 : 3, yellow = hash(y, x) < 0.45;
      for (const [dx, dy] of [[-1, 0], [1, -1], [0, 1]].slice(0, n)) {
        const u = x + dx * 2, v = y + dy * 2;
        if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]].some(([a, b]) => at(u + a, v + b) !== '.')) continue; // tak melimpah ke jalan
        const bx = u * 2, by = v * 2;
        g.fillStyle = '#4c7434'; g.fillRect(bx - 2, by + 2, 6, 2); // daun gelap di kaki, bunga tak terapung
        g.fillStyle = '#b8ce59'; g.fillRect(bx - 2, by, 2, 2);
        g.fillStyle = yellow ? '#ffe481' : '#fff3d6'; g.fillRect(bx, by - 2, 4, 4);
        g.fillStyle = yellow ? '#ebaf2c' : '#ffe481'; g.fillRect(bx + 2, by, 2, 2);
      }
    }
  }

  // Kedudukan kamera di skrin dibundar ke piksel seni penuh. Kalau tidak, setiap objek dibundar sendiri ikut pecahan
  // kamera yang berubah setiap bingkai, jadi pokok dan tanah bergegar 1 piksel relatif antara satu sama lain semasa berjalan.
  // kursor (piksel CSS) -> titik dunia di tanah; songsang project() + anjakan lukisan terakhir. `z`: tinggi titik yang
  // diklik (badan watak kira-kira 10 piksel seni di atas tanah), supaya klik pada musuh menghala ke kakinya.
  unproject(cx, cy, z = 10) {
    const dpr = this.dpr, k = this.scale, [dx, dy] = this.last || [0, 0], { cam } = this, c = Math.cos(cam.a), s = Math.sin(cam.a);
    const sx = Math.round(cam.x * c - cam.y * s), sy = Math.round((cam.x * s + cam.y * c) * SQUASH);
    const u = (cx * dpr - dx) / k - (this.low.width >> 1) + sx, v = ((cy * dpr - dy) / k + z - Math.round(this.low.height * 0.56) + sy) / SQUASH;
    return { x: u * c + v * s, y: -u * s + v * c };
  }

  project(x, y) {
    const { cam } = this, c = Math.cos(cam.a), s = Math.sin(cam.a);
    const sx = Math.round(cam.x * c - cam.y * s), sy = Math.round((cam.x * s + cam.y * c) * SQUASH);
    return [(this.low.width >> 1) + x * c - y * s - sx, Math.round(this.low.height * 0.56) + (x * s + y * c) * SQUASH - sy];
  }

  burst(x, y, col, n = 10, z = 6) {
    n = kualiti.zarah(n); // Rendah: separuh zarah
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 20 + Math.random() * 50; this.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 30 + Math.random() * 50, t: 0.5 + Math.random() * 0.3, col, s: Math.random() < 0.4 ? 3 : 2 }); }
  }
  ring(x, y, r, col, time = 0.35) { this.rings.push({ x, y, r, col, time, t: 0 }); }
  text(x, y, str, col = '#fff', z = 26) { this.texts.push({ x, y, z, str, col, t: 0.9 }); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 14);
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 190 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } p.t -= dt; }
    this.parts = this.parts.filter((p) => p.t > 0);
    for (const t of this.texts) { t.t -= dt; t.z += dt * 16; }
    this.texts = this.texts.filter((t) => t.t > 0);
    for (const q of this.rings) q.t += dt / q.time;
    this.rings = this.rings.filter((q) => q.t < 1);
  }

  sprites(game) {
    const list = [], a = this.cam.a, light = lightOf(a), p = game.player, step = Math.floor(p.walk) % 4;
    kamera(a);
    const push = (name, o, turn, z = 0, extra) => {
      const [x, y] = this.project(o.x, o.y), st = this.stacks[name], m = st.R + st.h;
      if (x < -m || y < -m || x > this.low.width + m || y > this.low.height + m + st.h) return;
      list.push({ st, x, y, z, f: st.frame(turn + a, light, extra?.still), o, ...extra });
    };
    const K = game.kampung;
    for (const o of game.objects) {
      if (!game.active(o) || o.hide || o.type === 'gasing') continue; // gasing dilukis bersama gerak Amat
      if (ATAP[o.type]) { push(K.objPose(o, game.time), o, o.turn); push(ATAP[o.type], o, o.turn, 0, { still: true }); continue; } // kanopi sahaja dipudarkan
      push(game.rupa(o) || this.pose(o, game.time), o, o.turn, 0, { still: true, noShadow: o.type === 'genangan' });
    }
    if (K) { const diam = new Set(this.talk ? [this.talk.id] : []); for (const h of K.hiasan(game.time, diam)) push(h.name, h.o, h.turn, h.z, { noShadow: h.z > 0 }); }
    for (const h of game.herbs) push('teratai', h, 0, Math.round(Math.sin(game.time * 2 + h.x)), { mark: true, markZ: 24 });
    for (const n of game.npcs) if (!n.hide) push(K && n.pose ? K.pose(n, game.time, this.talk === n) : game.npcSprite(n), n, this.npcTurn(n, a), 0, { npc: true, mark: game.markOf('npc', n.id) });
    this.marks = []; // prop misi Bab 1-2 dan salinan adegan (tiada perlanggaran); tanpa sprite = tanda sahaja
    for (const e of [...game.props(), ...(this.scene?.props() || [])]) if (e.name) push(e.name, e, e.turn || 0, e.z || 0, { still: true, mark: !this.scene && e.mark, markZ: 18 }); else if (e.mark && !this.scene) this.marks.push(e);
    for (const e of game.enemies) if (!e.dead && !e.hide && !(game.bal.enemies[e.type].belut && !this.belutNampak(e))) push(game.bal.enemies[e.type].waris ? this.warisPose(e, game) : (game.bal.enemies[e.type].sprite || e.type) + (game.bal.enemies[e.type].still ? '' : game.bal.enemies[e.type].belut ? this.belutPose(e) : game.bal.enemies[e.type].sekam ? this.sekamPose(e) : game.bal.enemies[e.type].kait ? this.kaitPose(e) : game.bal.enemies[e.type].serang ? this.liarPose(e) : game.bal.enemies[e.type].charge ? (e.charge || e.rest > 0 ? '_open' : Math.floor(e.walk) % 2 ? '_walk' : '') : e.aim ? '_squash' : e.slam && !e.slam.from ? '_squash' : e.z > 0 ? '' : e.hop < 0.18 || e.hop > 0.9 ? '_squash' : ''), e, turnOf(e.face), e.z, { white: e.hurt > 0.06, bar: e.hp < e.maxHp && !game.bal.enemies[e.type].boss ? e.hp / e.maxHp : 0 });
    // bayang dodge/tikaman
    if (p.dash) for (const k of [3, 2, 1]) push('hero_walk0', { x: p.x - p.dash.dir[0] * k * 9, y: p.y - p.dash.dir[1] * k * 9 }, turnOf(p.face), 0, { alpha: 0.5 - k * 0.12, noShadow: true });
    for (const c of game.pickups) push(c.type, c, game.time * 3, 2 + Math.abs(Math.sin(game.time * 4 + c.x)) * 3 + Math.max(0, 0.35 - c.t) * 30);
    const spin = p.spinT > 0 ? (p.spinT / 0.34) * Math.PI * 4 : 0;
    const pose = p.pose || p.attackT > 0 || spin || p.dash?.hit ? 'hero_attack' : p.moving ? ['hero_walk0', 'hero_idle', 'hero_walk1', 'hero_idle'][step] : game.time % 2 > 1.1 ? 'hero_nafas' : 'hero_idle';
    if (!p.sembunyi) push(pose, p, turnOf(p.face) - spin, p.moving && step % 2 ? 1 : 0, { hero: true, hide: p.inv > 0 && Math.floor(game.time * 14) % 2 === 0 }); // selepas kredit: tiada hero
    return list.sort((q, r) => q.y - r.y);
  }

  // gerak kecil: air perigi (1.6 saat) dan hujung daun pisang (3 hingga 5 saat, fasa berbeza)
  pose(o, t) {
    const g = GERAK[o.type];
    if (!g) return o.type;
    if (o.type === 'well') return g[Math.floor((t / 1.6) * 3) % 3];
    if (o.type === 'roda') return g[Math.floor(t * 5) % 3];
    if (o.type === 'api') return g[Math.floor(t * 7 + hash(o.x, o.y) * 3) % 3]; // api tikar: tiga bingkai
    if (o.type === 'padi') return g[Math.sin((t / (2.2 + hash(o.x, o.y))) * Math.PI * 2 + hash(o.y, o.x) * 6.3) > 0.25 ? 1 : 0]; // geseran padi
    const s = Math.sin((t / (3 + hash(o.x, o.y) * 2)) * Math.PI * 2 + hash(o.y, o.x) * 6.3);
    return g[s > 0.45 ? 1 : s < -0.45 ? 2 : 0];
  }

  // Semasa dialog, NPC menoleh paling jauh 45 darjah dari kamera supaya wajahnya kekal nampak. Rupa sahaja; n.face tak berubah.
  npcTurn(n, a) {
    const t = turnOf(n.face);
    if (this.talk !== n) return t;
    const v = Math.atan2(Math.sin(t + a), Math.cos(t + a));
    return Math.max(-Math.PI / 4, Math.min(Math.PI / 4, v)) - a;
  }

  // pudarkan objek di depan hanya bila sebahagian besar hero terlindung
  uncover(list, dt) {
    const i = list.findIndex((o) => o.hero);
    if (i < 0) return;
    const h = list[i], pts = [], hx = Math.round(h.x), hy = Math.round(h.y), front = list.slice(i + 1).filter((o) => o.still);
    for (let z = 3; z <= h.f.top - 3; z += 4) for (const x of [-4, 0, 4]) pts.push([hx + x, hy - z]);
    const hits = front.map((o) => pts.map(([x, y]) => { const X = x - Math.round(o.x) + o.st.R, Y = y - Math.round(o.y) + o.st.base, W = o.st.R * 2; return X >= 0 && X < W && Y >= 0 && o.f.mask[Y * W + X] === 1; }));
    const full = pts.filter((_, k) => hits.some((q) => q[k])).length >= pts.length * 0.55, fade = (this.fade ||= new Map());
    // kelapa bermahkota jarang dan tiang jelapang yang nipis: pudar juga bila menutup sebahagian hero
    const cover = (k) => k >= 0 && (full ? hits[k].some(Boolean) : (front[k].o.type === 'palm' || front[k].o.type === 'tiang_jelapang') && hits[k].filter(Boolean).length >= 2);
    front.forEach((o, k) => { if (cover(k) && !fade.has(o.o)) fade.set(o.o, 1); });
    for (const [o, v] of fade) { const k = front.findIndex((q) => q.o === o), on = cover(k), n = on ? Math.max(0.4, v - dt * 4) : v + dt * 4; if (n >= 1) fade.delete(o); else fade.set(o, n); }
    for (const o of list) if (o.still && fade.has(o.o)) o.alpha = fade.get(o.o);
  }

  draw(game) {
    const { g, sg, low, shade, cam } = this, W = low.width, H = low.height;
    g.imageSmoothingEnabled = false;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = this.map.mood?.edge || (this.map.siang ? '#416534' : '#2f5e4b'); g.fillRect(0, 0, W, H);
    const c = Math.cos(cam.a), s = Math.sin(cam.a), [ox, oy] = this.project(0, 0);
    g.setTransform(c, s * SQUASH, -s, c * SQUASH, ox, oy); g.drawImage(this.ground, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    // kilauan air
    // project() dibuka (ungkapan sama, jadi piksel sama): tiada tatasusunan baharu setiap jubin air
    const T = this.map.tile, A = this.air, hw = W >> 1, hh = Math.round(H * 0.56), sx = Math.round(cam.x * c - cam.y * s), sy = Math.round((cam.x * s + cam.y * c) * SQUASH);
    g.fillStyle = this.map.siang ? '#7bd9cb' : '#5f9aa6'; // senja: kilauan malap supaya tak disangka barang
    for (let k = 0; k < A.length; k += 4) {
      const x = A[k], y = A[k + 1], ph = (game.time * 0.35 + A[k + 2]) % 1;
      if (ph > 0.55) continue;
      const u = (x + 0.3 + A[k + 3] * 0.4) * T, v = (y + ph) * T, X = hw + u * c - v * s - sx, Y = hh + (u * s + v * c) * SQUASH - sy;
      if (X > 0 && Y > 0 && X < W && Y < H) g.fillRect(Math.round(X), Math.round(Y), 2 + Math.round(Math.sin(ph * 5.7) * 4), 1);
    }
    if (game.mapId === 'bendang') this.bendang(game);
    if (game.mapId === 'balai') this.balai(game);
    if (game.mapId === 'jeti') this.jeti(game);
    if (game.mapId === 'bukit') this.bukit(game);
    const list = this.sprites(game);
    sg.clearRect(0, 0, W, H);
    for (const o of list) if (!o.noShadow) sg.drawImage(o.f.shadow, Math.round(o.x) + o.f.sx, Math.round(o.y) + o.f.sy);
    g.globalAlpha = 0.27; g.drawImage(shade, 0, 0); g.globalAlpha = 1;
    if (this.map.siang) { this.uncover(list, Math.min(0.1, Math.max(0, game.time - (this.seen ?? game.time)))); this.seen = game.time; }
    for (const e of game.enemies) { if (e.fasa === 'lingkar' && !e.dead) this.lingkar(e, game); if (e.slam && !e.dead) this.telegraph(e.slam, game); if (e.charge && !e.dead) this.lane(e, game); if (game.bal.enemies[e.type].belut && !e.dead) this.belutMark(e, game); else if (game.bal.enemies[e.type].waris) { if (!e.dead && !e.hide) this.warisMark(e, game); } else if (e.act && !e.dead) (game.bal.enemies[e.type].kait ? this.kaitMark(e, game) : this.liarMark(e, game)); }
    for (const q of this.rings) this.circle(q.x, q.y, q.r * (0.35 + 0.65 * q.t), q.col, q.t < 0.5 ? 3 : 2);
    this.slash(game);
    for (const w of game.waves) this.wave(w);
    g.fillStyle = '#1e182866'; for (const s of game.shots) { const [x, y] = this.project(s.x, s.y); g.fillRect(Math.round(x) - 2, Math.round(y), 5, 2); }
    for (const o of list) this.blit(o, game);
    for (const e of game.enemies) if (e.act && !e.dead && game.bal.enemies[e.type].kait) this.kaitTali(e, game);
    for (const e of game.enemies) if (!e.dead && !e.hide && game.bal.enemies[e.type].waris) this.warisAtas(e, game);
    if (game.mapId === 'balai') this.asap(game);
    this.lamps = this.map.siang ? list.filter((o) => o.o.type === 'pelita').map((o) => { const t = o.o.turn + cam.a; return { o, x: Math.round(o.x - Math.cos(t) * 7), y: Math.round(o.y - Math.sin(t) * 7 * SQUASH) - 14, dim: 0 }; }) : [];
    for (const o of list) if (o.mark) this.markAt(o, game);
    for (const e of this.marks) { const [x, y] = this.project(e.x, e.y); this.markAt({ x, y, mark: e.mark, markZ: 34 }, game); }
    const hero = list.find((o) => o.hero); // nampak samar bila terlindung
    if (hero && !hero.hide && !this.talk) { g.globalAlpha = 0.3; this.blit(hero, game); g.globalAlpha = 1; }
    for (const s of game.shots) for (const [k, col, z] of [[7, '#1e1828', 10], [5, '#9be04a', 9], [2, '#eaffb0', 9]]) { const [x, y] = this.project(s.x, s.y); g.fillStyle = col; g.fillRect(Math.round(x) - (k >> 1), Math.round(y) - z - (k >> 1), k, k); }
    for (const e of game.enemies) if (e.lemah > 0 && !e.dead) for (let i = 0; i < 4; i++) { const [x, y] = this.project(e.x + e.face[0] * 8, e.y + e.face[1] * 8), a = game.time * 4 + i * 1.6; g.fillStyle = i % 2 ? '#ffe481' : '#ebaf2c'; g.fillRect(Math.round(x + Math.cos(a) * 7), Math.round(y - 12 + Math.sin(a) * 2), 2, 2); } // ikatan terjulur: kilau emas pada tali
    for (const e of game.enemies) if (e.rest > 0 && !e.dead) for (let i = 0; i < 3; i++) { const [x, y] = this.project(e.x + e.face[0] * 14, e.y + e.face[1] * 14), a = game.time * 6 + i * 2.1; g.fillStyle = '#ffd34d'; g.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(y - 20 + Math.sin(a) * 3), 3, 3); }
    if (this.map.mood) { this.mood(game); for (const e of game.enemies) if (e.act && !e.dead) this.liarMark(e, game, true); } // bingkai amaran kekal terang bawah senja
    if (this.map.siang) for (const o of list) if (o.o.type === 'pelita') this.halo(o, this.lamps.find((l) => l.o === o).dim);
    for (const p of this.parts) { const [x, y] = this.project(p.x, p.y); g.fillStyle = p.col; g.fillRect(Math.round(x), Math.round(y - p.z), p.s, p.s); }

    // Dunia dilukis dengan kamera piksel seni penuh (objek tak bergegar sesama sendiri); baki pecahan kamera dianjak
    // di sini dalam piksel peranti, jadi skrol licin dan tidak melompat satu piksel seni penuh (5-7 px pada DPR 1.25/1.5).
    const o = this.out, k = this.scale, j = this.shake, px = cam.x * c - cam.y * s, py = (cam.x * s + cam.y * c) * SQUASH;
    const dx = Math.round((this.canvas.width - W * k) / 2 - (px - Math.round(px)) * k + (Math.random() - 0.5) * j * k);
    const dy = Math.round((this.canvas.height - H * k) / 2 - (py - Math.round(py)) * k + (Math.random() - 0.5) * j * k);
    this.last = [dx, dy];
    o.imageSmoothingEnabled = false; o.drawImage(low, dx, dy, W * k, H * k);
    o.textAlign = 'center'; o.font = `800 ${7 * k}px ui-monospace, Consolas, monospace`; o.lineWidth = k * 1.6; o.strokeStyle = '#1e1828'; o.lineJoin = 'round';
    for (const t of this.texts) { const [x, y] = this.project(t.x, t.y); o.globalAlpha = Math.min(1, t.t * 3); o.fillStyle = t.col; o.strokeText(t.str, x * k + dx, (y - t.z) * k + dy); o.fillText(t.str, x * k + dx, (y - t.z) * k + dy); }
    o.globalAlpha = 1;
  }

  blit(o, game) {
    if (o.hide) return;
    const { g } = this, x = Math.round(o.x) + o.f.x, y = Math.round(o.y - o.z) + o.f.y;
    if (o.alpha) g.globalAlpha = o.alpha;
    g.drawImage(o.white ? this.putih(o.f) : o.f.img, x, y); // kilat kena pukul: salinan cerah disimpan pada bingkai (penapis kanvas setiap bingkai mahal)
    if (o.alpha) g.globalAlpha = 1;
    const X = Math.round(o.x);
    if (o.bar) { const Y = Math.round(o.y) - o.st.h - 9; g.fillStyle = '#1e1828'; g.fillRect(X - 9, Y, 18, 4); g.fillStyle = '#e8505b'; g.fillRect(X - 8, Y + 1, Math.ceil(16 * o.bar), 2); }
  }

  putih(f) {
    if (!f.putih) { const c = (f.putih = document.createElement('canvas')), x = c.getContext('2d'); c.width = f.img.width; c.height = f.img.height; x.filter = 'brightness(2.4)'; x.drawImage(f.img, 0, 0); }
    return f.putih;
  }

  // 'tawaran' simpul gading, 'semat' penunjuk misi sampingan, selain itu tanda seru emas misi utama
  markAt(o, game) {
    if (o.mark === 'tawaran' || o.mark === 'semat') return ikon(this.g, o.mark, Math.round(o.x), Math.round(o.y) - (o.markZ || o.f.top + 12) + Math.round(Math.sin(game.time * 2) * 0.6));
    if (o.npc && this.map.siang) this.quest(o, game); else this.mark(o, game);
  }

  // tanda misi dan barang: dilukis selepas semua objek supaya tak tertutup
  mark(o, game) {
    const { g } = this, X = Math.round(o.x);
    const Y = Math.round(o.y) - (o.markZ || o.f.top + 14) + Math.round(Math.sin(game.time * 2) * 0.6); g.fillStyle = '#302023'; g.fillRect(X - 3, Y - 1, 6, 13); g.fillStyle = '#ebaf2c'; g.fillRect(X - 2, Y, 4, 7); g.fillRect(X - 2, Y + 8, 4, 3); g.fillStyle = '#ffe481'; g.fillRect(X - 2, Y, 2, 6); g.fillRect(X - 2, Y + 8, 2, 2);
  }

  // Tanda misi di atas kepala NPC. Kekal 3 piksel seni (12 px pada 720p) dari tepi dan luar panel HUD;
  // kalau bertembung dengan pelita, ia beranjak sedikit dengan penunjuk kecil ke arah kepala.
  quest(o, game) {
    const { g, low } = this, W = low.width, H = low.height, hx = Math.round(o.x), head = Math.round(o.y) - o.f.top, k = this.scale;
    const ox = Math.round((this.canvas.width - W * k) / 2), oy = Math.round((this.canvas.height - H * k) / 2), dpr = this.dpr;
    const hud = (this.hud || []).filter((r) => r.width).map((r) => [(r.left * dpr - ox) / k - 2, (r.top * dpr - oy) / k - 2, (r.right * dpr - ox) / k + 2, (r.bottom * dpr - oy) / k + 2]);
    const lamps = this.lamps.map((l) => [l.x - 4, l.y - 6, l.x + 4, l.y + 6]), hit = (x, y, b) => x + 5 > b[0] && x - 5 < b[2] && y + 15 > b[1] && y - 1 < b[3];
    const edge = 4 + Math.max(0, -Math.floor(ox / k)), low0 = 4 + Math.max(0, Math.ceil(-oy / k)), top = Math.max(low0, head - 17), shown = hx > 0 && hx < W && Math.round(o.y) > 0 && head < H;
    let bx = 0, by = head - 17, cost = 1e9;
    if (shown) for (const dy of [0, 5, 10]) for (const d of [0, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18]) {
      const x = Math.min(W - edge - 5, Math.max(edge + 5, hx + d)), y = top + dy, over = y + 15 > head && Math.abs(x - hx) < 13;
      const v = Math.abs(x - hx) + dy * 1.5 + (over ? 60 : 0) + (hud.some((b) => hit(x, y, b)) ? 300 : 0) + (lamps.some((b) => hit(x, y, b)) ? 80 : 0);
      if (v < cost) { cost = v; bx = x - hx; by = y; }
    }
    // beranjak lembut, tanpa melompat antara dua tempat
    const s = (this.shift ||= { x: bx, y: by - head, t: game.time }), e = 1 - Math.exp(-12 * Math.min(0.1, Math.max(0, game.time - s.t)));
    if (this.shiftOf !== o.o || game.time - s.t > 0.5 || game.time < s.t) { s.x = bx; s.y = by - head; } this.shiftOf = o.o;
    s.x += (bx - s.x) * e; s.y += (by - head - s.y) * e; s.t = game.time;
    const X = hx + Math.round(s.x), Y = shown ? Math.max(low0, head + Math.round(s.y)) : by;
    for (const l of this.lamps) l.dim = Math.max(0, Math.min(1, 1.6 - Math.hypot(l.x - X, l.y - Y - 7) / 16));
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
    const dx = hx - X, side = Math.abs(dx) > 3; // penunjuk ke arah kepala
    const tip = side ? [[Math.sign(dx) * 5 - (dx < 0 ? 1 : 0), 6], [Math.sign(dx) * 6 - (dx < 0 ? 1 : 0), 7]] : [];
    for (const [x, y] of tip) px(x - 1, y - 1, 3, 4, '#302023');
    px(-4, -1, 8, 15, '#302023'); px(-5, 0, 10, 13, '#302023');
    for (const [x, y] of tip) px(x, y, 1, 2, '#ebaf2c');
    px(-3, 0, 6, 8, '#ebaf2c'); px(-2, 8, 4, 1, '#a76218'); px(-2, 10, 4, 3, '#ebaf2c'); px(-3, 0, 2, 7, '#ffe481'); px(-2, 10, 2, 2, '#ffe481');
  }

  // cahaya pelita waktu siang: lembut dan tak berkelip
  halo(o, dim) {
    if (dim > 0.95) return;
    if (!this.haloImg) { const c = this.haloImg = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); for (const [r, a] of [[14, 0.1], [9, 0.14], [5, 0.2]]) { x.fillStyle = `rgba(255,228,129,${a})`; x.beginPath(); x.arc(16, 16, r, 0, 7); x.fill(); } }
    const a = o.o.turn + this.cam.a; // lengan pelita menghala ke -x
    this.g.globalAlpha = 1 - dim; this.g.drawImage(this.haloImg, Math.round(o.x - Math.cos(a) * 5) - 16, Math.round(o.y - Math.sin(a) * 5 * SQUASH) - 30); this.g.globalAlpha = 1;
  }

  // senja: gelapkan skrin, tinggalkan kolam cahaya di lampu dan hero, kemudian kelip-kelip
  mood(game) {
    // kanvas sendiri (bukan kanvas bayang yang baru dilukis bingkai ini): elak salinan tekstur sebelum ditulis semula
    if (!this.senja) { this.senja = document.createElement('canvas'); this.senjaG = this.senja.getContext('2d'); }
    if (this.senja.width !== this.shade.width || this.senja.height !== this.shade.height) { this.senja.width = this.shade.width; this.senja.height = this.shade.height; }
    const { g } = this, sg = this.senjaG, shade = this.senja, m = this.map.mood, W = shade.width, H = shade.height, glow = (x, y, r, a) => {
      if (x < -r || y < -r || x > W + r || y > H + r) return;
      const q = sg.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, m.light); q.addColorStop(1, m.light + '00');
      sg.globalAlpha = a; sg.fillStyle = q; sg.fillRect(x - r, y - r, r * 2, r * 2);
    };
    sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1; sg.fillStyle = m.tint; sg.fillRect(0, 0, W, H);
    sg.globalCompositeOperation = 'lighter';
    for (const o of game.objects) if (o.type === 'lamp' || o.type.startsWith('house')) { const [x, y] = this.project(o.x, o.y); glow(x, y - 14, o.type === 'lamp' ? 46 + Math.sin(game.time * 5 + o.x) * 2 : 60, 0.75); }
    const [hx, hy] = this.project(game.player.x, game.player.y); glow(hx, hy - 10, 50, 0.4);
    sg.globalAlpha = 1; sg.globalCompositeOperation = 'source-over';
    g.globalCompositeOperation = 'multiply'; g.drawImage(shade, 0, 0); g.globalCompositeOperation = 'source-over';
    const size = this.map.ground.length * this.map.tile;
    for (let i = 0, n = kualiti.zarah(m.fireflies); i < n; i++) {
      const t = game.time * 0.25 + i * 7.3, on = Math.sin(game.time * 1.6 + i * 2.4);
      if (on < -0.2) continue;
      const [x, y] = this.project(hash(i, 3) * size + Math.sin(t) * 26, hash(i, 4) * size + Math.cos(t * 1.3) * 22), X = Math.round(x), Y = Math.round(y) - 14 - Math.round(Math.sin(t * 2) * 6);
      g.fillStyle = '#d8ff7030'; g.fillRect(X - 2, Y - 2, 6, 6); g.fillStyle = on > 0.4 ? '#f4ffb8' : '#b8e060'; g.fillRect(X, Y, 2, 2);
    }
  }

  lane(e, game) {
    const { g } = this, c = game.bal.enemies[e.type].charge, s = e.charge, L = Math.max(0, c.length - s.gone) + 18, w = c.width, u = Math.min(1, s.t / s.wind), [dx, dy] = s.dir;
    const quad = (len) => { g.beginPath(); for (const [a, b] of [[0, -w], [len, -w], [len, w], [0, w]]) g.lineTo(...this.project(e.x + dx * a - dy * b, e.y + dy * a + dx * b)); g.closePath(); };
    g.fillStyle = '#e8303c'; g.globalAlpha = 0.24; quad(L); g.fill(); g.globalAlpha = 0.42; quad(L * u); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#ff5a5f';
    for (let a = 0; a < L; a += 3) for (const b of [-w, w]) { const [X, Y] = this.project(e.x + dx * a - dy * b, e.y + dy * a + dx * b); g.fillRect(Math.round(X), Math.round(Y), 2, 2); }
  }

  // Penjaga Sekam: sapuan (amaran/serang/rehat), lingkar sekam, ikatan terjulur, jalan
  sekamPose(e) {
    const f = e.act?.fase;
    return f === 'amaran' ? '_warn' : f === 'serang' ? '_attack' : f === 'pulih' ? '_squash' : e.fasa === 'lingkar' ? '_lingkar' : e.fasa === 'ikatan' ? '_ikatan' : e.moving ? (Math.floor(e.walk) % 2 ? '_walk1' : '_walk0') : '';
  }

  // Lingkar sekam 1.6 s: pelantar dilorek merah, bayang perlindungan di belakang setiap tiang dilorek gelap bergaris,
  // cincin sekam emas mengembang dari pusat. Garis pusat -> pemain yang melalui tiang (jejari 12) = selamat.
  lingkar(e, game) {
    const { g } = this, Z = game.map.zon.jelapang, S = game.bal.enemies[e.type].sekam, u = Math.min(1, e.t / S.lingkar);
    const quad = (pts) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(...this.project(x, y)); g.closePath(); };
    const rect = [[Z[0], Z[1]], [Z[2], Z[1]], [Z[2], Z[3]], [Z[0], Z[3]]];
    g.save(); quad(rect); g.clip();
    g.fillStyle = '#e8303c'; g.globalAlpha = 0.16 + 0.26 * u + 0.06 * Math.sin(e.t * 18); quad(rect); g.fill(); // denyut akan datang: seluruh pelantar merah, berdenyut makin pekat
    for (const o of game.objects) if (o.type === 'tiang_jelapang') {
      const dx = o.x - e.x, dy = o.y - e.y, D = Math.hypot(dx, dy), r = S.tiang;
      if (D <= r) continue;
      const th = Math.atan2(dy, dx), h = Math.asin(r / D), tl = Math.sqrt(D * D - r * r), L = 700;
      const at = (k, a) => [e.x + Math.cos(th + a) * k, e.y + Math.sin(th + a) * k];
      const poly = [at(tl, -h), at(L, -h), at(L, h), at(tl, h)];
      g.globalAlpha = 0.5; g.fillStyle = '#1e1828'; quad(poly); g.fill();
      g.globalAlpha = 0.85; g.fillStyle = '#fae4b9'; // lorek: garis serong pada kawasan selamat
      for (let k = tl + 4; k < L; k += 7) for (let a = -h; a <= h + 0.001; a += h / 3) { const [X, Y] = this.project(...at(k, a)); if (((X + Y) | 0) % 3 === 0) g.fillRect(Math.round(X), Math.round(Y), 1, 1); }
    }
    g.globalAlpha = 1;
    const R = 14 + u * 260; // cincin sekam: butir emas, bunyi beras digoncang
    for (let i = 0, n = Math.ceil(R * 1.4); i < n; i++) {
      const a = (i / n) * Math.PI * 2 + e.t, jit = hash(i, 9) * 4, [X, Y] = this.project(e.x + Math.cos(a) * (R - jit), e.y + Math.sin(a) * (R - jit));
      g.fillStyle = i % 3 ? '#ebaf2c' : '#ffe481'; g.fillRect(Math.round(X), Math.round(Y), 2, 2);
    }
    g.restore();
  }

  // Bendang: buih mengalir ke hilir dalam tiga parit; sekam emas hanyut ke hulu dalam parit tengah selepas dua alur
  // ditutup (sehingga ikatan putus); air menerjah dari pintu limpah yang masih terbuka; geseran padi emas bila berjalan
  bendang(game) {
    const { g } = this, t = game.time, T = this.map.tile, m = game.misi, dot = (x, y, col, w = 2) => { const [X, Y] = this.project(x, y); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), w, 1); };
    for (const [cx, y0] of [[11, 22], [23, 25], [35, 22]]) for (let i = 0; i < 9; i++) {
      const L = (37 - y0) * T, y = y0 * T + ((t * 16 + i * 41 + cx * 7) % L);
      if (this.map.ground[Math.floor(y / T)][cx] === 'q') dot(cx * T + 8 + Math.sin(i * 2.3 + t) * 3, y, i % 2 ? '#fff3d6' : '#7bd9cb');
    }
    if (m.done('dua_alur') && !m.done('sekam_jatuh')) for (let i = 0; i < 7; i++) { // sekam melawan buih
      const L = 11 * T, y = 36 * T + 12 - ((t * 11 + i * 27) % L);
      dot(23 * T + 8 + Math.sin(i * 1.7 + t * 2) * 2.5, y, i % 2 ? '#ffe481' : '#ebaf2c');
    }
    for (const o of game.objects) if (o.type === 'pintu_limpah' && !game.alurTutup(o.alur)) for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1, k = (t * 30 + i * 9) % 30;
      dot(o.x + s * (8 + k), o.y - 6 + (i % 3) * 4 + k * 0.2, i % 3 ? '#7bd9cb' : '#fff3d6', 3);
    }
    const p = game.player;
    if (p.moving && this.map.ground[Math.floor(p.y / T)]?.[Math.floor(p.x / T)] === 'h' && Math.random() < 0.18) this.burst(p.x, p.y, Math.random() < 0.6 ? '#ffe481' : '#b0d64a', 1, 5);
  }

  // ---- Balai Lama (Bab 4) ----
  // Si Bertopeng: galah diangkat semasa bidik, dihayun semasa kait, jalan dua bingkai
  kaitPose(e) {
    const f = e.fasa;
    return f === 'bidik' ? '_warn' : f === 'kunci' || f === 'sangkut' ? '_attack' : e.moving ? (Math.floor(e.walk) % 2 ? '_walk1' : '_walk0') : '';
  }
  // Lorong kait 16 lebar: semasa bidik titik gading putus-putus mengikut pemain; bila dikunci, jalur merah pejal
  // dengan rel cerah, isi maju bersama mata kait (0.6 s). Selepas kait tiba, jalur pudar.
  kaitMark(e, game) {
    const { g } = this, K = game.bal.enemies[e.type].kait, a = e.act, [dx, dy] = a.dir, o = a.from, L = a.panjang, w = K.lebar / 2;
    const at = (u, v) => this.project(o.x + dx * u - dy * v, o.y + dy * u + dx * v);
    const quad = (len) => { g.beginPath(); for (const [u, v] of [[0, -w], [len, -w], [len, w], [0, w]]) g.lineTo(...at(u, v)); g.closePath(); };
    const dot = (u, v, col, k = 2) => { const [X, Y] = at(u, v); g.fillStyle = '#302023'; g.fillRect(Math.round(X), Math.round(Y) + 1, k, k); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), k, k); };
    if (a.fase === 'bidik') { // tali dibidik: garis tengah putus-putus, berkelip makin laju
      const blink = Math.floor(game.time * (6 + a.t * 10)) % 2;
      for (let u = 8; u < L; u += 6) dot(u, 0, blink ? '#fff3d6' : '#cbb28c');
      return;
    }
    if (a.fase === 'kunci') {
      const u = Math.min(1, (a.t - K.bidik) / K.tiba);
      g.fillStyle = '#e8303c'; g.globalAlpha = 0.28; quad(L); g.fill(); g.globalAlpha = 0.45; quad(L * u); g.fill(); g.globalAlpha = 1;
      for (let s = 0; s <= L; s += 2.5) { dot(s, -w, '#fff3d6'); dot(s, w, '#fff3d6'); }
      for (let v = -w; v <= w; v += 2.5) dot(L, v, '#ffe481');
      return;
    }
    if (a.fase === 'tarik') { g.fillStyle = '#e8303c'; g.globalAlpha = Math.max(0, 0.3 - (a.t - K.bidik - K.tiba) * 1); quad(L); g.fill(); g.globalAlpha = 1; }
  }
  // tali dan mata kait di udara (atas sprite): dari hujung galah ke mata kait yang sedang terbang, atau ke palang
  kaitTali(e, game) {
    const { g } = this, K = game.bal.enemies[e.type].kait, a = e.act;
    let tip = null;
    if (a.fase === 'kunci') { const u = Math.min(1, (a.t - K.bidik) / K.tiba); tip = { x: a.from.x + a.dir[0] * a.panjang * u, y: a.from.y + a.dir[1] * a.panjang * u }; }
    else if (a.fase === 'sangkut') tip = a.sangkut;
    else if (a.fase === 'tarik') { const u = Math.max(0, 1 - (a.t - K.bidik - K.tiba) / 0.3); tip = { x: a.from.x + a.dir[0] * a.panjang * u, y: a.from.y + a.dir[1] * a.panjang * u }; }
    if (!tip) return;
    const [x0, y0] = this.project(e.x + e.face[0] * 8, e.y + e.face[1] * 8), [x1, y1] = this.project(tip.x, tip.y), n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5));
    for (let i = 0; i <= n; i++) { const u = i / n, X = x0 + (x1 - x0) * u, Y = y0 + (y1 - y0) * u - 16 * (1 - u) - 6 * u + Math.sin(u * Math.PI) * 3; g.fillStyle = i % 4 ? '#302023' : '#584046'; g.fillRect(Math.round(X), Math.round(Y), 1, 1); }
    g.fillStyle = '#302023'; g.fillRect(Math.round(x1) - 2, Math.round(y1) - 8, 5, 4); g.fillStyle = '#dcc8b2'; g.fillRect(Math.round(x1) - 1, Math.round(y1) - 8, 3, 2); g.fillStyle = '#a3958a'; g.fillRect(Math.round(x1) + 1, Math.round(y1) - 7, 1, 2); // mata kait besi
  }
  // bilik acuan: bara terbang dari tikar yang terbakar (sehingga pam ditarik), titis air selepas pam
  balai(game) {
    const { g } = this, t = game.time, padam = game.misi.done('pam_air');
    for (const o of game.objects) if (o.type === 'api' && game.active(o)) for (let i = 0; i < 4; i++) {
      const k = (t * 0.9 + i * 0.27 + hash(o.x, i)) % 1, [X, Y] = this.project(o.x + Math.sin(i * 2.1 + t * 3) * 6, o.y);
      g.fillStyle = k < 0.5 ? '#ffe481' : '#fc9650'; g.fillRect(Math.round(X), Math.round(Y - 6 - k * 26), 1, 1);
    }
    if (padam) for (const o of game.objects) if (o.type === 'tikar_balai') { const k = (t * 0.5 + hash(o.x, o.y)) % 1; if (k < 0.3) { const [X, Y] = this.project(o.x + (hash(o.y, o.x) - 0.5) * 12, o.y); g.fillStyle = '#7bd9cb'; g.fillRect(Math.round(X), Math.round(Y - 1), 2, 1); } }
  }
  // asap kelabu naik dari api (atas sprite); menipis selepas pam ditarik, hilang sepenuhnya selepas acuan diperiksa
  asap(game) {
    const { g } = this, t = game.time, m = game.misi, n = !m.done('pam_air') ? 7 : !m.done('acuan_lihat') ? 2 : 0;
    if (!n) return;
    for (const o of game.objects) if (o.type === 'tikar_balai') for (let i = 0; i < n; i++) {
      const k = (t * 0.22 + i / n + hash(o.x, o.y)) % 1, [X, Y] = this.project(o.x + Math.sin(k * 5 + i) * 8, o.y), s = 3 + Math.round(k * 5);
      g.globalAlpha = (1 - k) * 0.35; g.fillStyle = i % 2 ? '#655e64' : '#4c444c'; g.fillRect(Math.round(X - s / 2), Math.round(Y - 14 - k * 44), s, s);
    }
    g.globalAlpha = 1;
  }

  // ---- Jeti Lama (Bab 5) ----
  // air pasang menutup tangga gua sehingga palang selaras; dua jejak di lumpur bawah loceng; aliran air dari jeriji
  // ke dulang pondok selepas belut tumpas (dengan kilau serpihan cincin yang hanyut sekali), sehingga cincin dicantum
  jeti(game) {
    const { g } = this, t = game.time, T = this.map.tile, m = game.misi, W = (v) => v * T + 8;
    const px = (x, y, w, h, col) => { const [X, Y] = this.project(x, y); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), w, h); };
    if (!m.done('aras_palang')) { // air pasang: satah air gelap atas tangga, riak bergerak
      const quad = (x0, y0, x1, y1) => { g.beginPath(); for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) g.lineTo(...this.project(x, y)); g.closePath(); };
      g.fillStyle = '#285b73'; g.globalAlpha = 0.92; quad(23 * T, 16 * T, 26 * T, 22 * T + 4); g.fill(); g.globalAlpha = 1;
      for (let i = 0; i < 14; i++) { const k = (t * 0.4 + hash(i, 3)) % 1; px(23 * T + hash(i, 7) * 46, 16 * T + 4 + ((i * 7 + k * 20) % 90), 3, 1, k < 0.5 ? '#609ca6' : '#18334c'); }
    }
    // jejak: kasut basah (tumit bulat) menuju gua, selipar bertakuk menindih lalu membelok ke loceng
    for (let i = 0; i < 5; i++) { const x = W(29) - 6 + (i % 2) * 5, y = W(39) + 4 - i * 9; px(x, y, 2, 3, '#2e2420'); px(x, y - 2, 2, 1, '#2e2420'); }
    for (let i = 0; i < 5; i++) { const x = W(29) - 4 + (i % 2) * 5 + Math.max(0, i - 2) * 7, y = W(39) + 2 - i * 7; px(x, y, 3, 2, '#3e2c26'); px(x + 1, y + 2, 1, 1, '#7d6048'); } // takuk pada tapak selipar
    if (m.done('belut_jatuh') && !m.done('cincin_padan')) {
      const L = [[W(24), 4 * T + 6], [W(24), W(26)], [W(24), W(36)], [W(14), W(36)], [W(14), 35 * T]], seg = L.slice(1).map((q, i) => Math.hypot(q[0] - L[i][0], q[1] - L[i][1])), tot = seg.reduce((a, b) => a + b);
      const at = (u) => { let d = u * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const f = d / seg[i]; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; } d -= seg[i]; } return L.at(-1); };
      for (let i = 0; i < 26; i++) { const [x, y] = at(((t * 0.06 + i / 26) % 1)), w = Math.sin(i * 1.7 + t * 3) * 4; px(x + w, y, 3, 1, i % 3 ? '#7bd9cb' : '#fff3d6'); } // aliran menunjuk ke pondok
      const u = game.hanyutT == null ? 1 : Math.min(1, (t - game.hanyutT) / 7);
      if (u < 1) { const [x, y] = at(u); px(x - 1, y - 2, 3, 3, '#302023'); px(x - 1, y - 3, 3, 2, Math.floor(t * 8) % 2 ? '#ffe481' : '#ebaf2c'); }
    }
  }
  // ---- Perut Bukit dan dasar perigi (Bab 6) ----
  // Titisan air di kepala setiap cabang penahan; kon cahaya gading bertangga dari mulut perigi atas batu mata air; bayang
  // bibir perigi tetap sehingga menang (kemudian beralih); air naik setapak demi setapak semasa tuil ditahan (adegan).
  bukit(game) {
    const { g } = this, t = game.time, T = this.map.tile, m = game.misi, W = (v) => v * T + 8;
    const px = (x, y, w, h, col) => { const [X, Y] = this.project(x, y); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), w, h); };
    const disk = (cx, cy, r, col, a) => { const [X, Y] = this.project(cx, cy); g.globalAlpha = a; g.fillStyle = col; for (let y = -Math.floor(r * SQUASH); y <= r * SQUASH; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (y / SQUASH) ** 2))); g.fillRect(Math.round(X) - w, Math.round(Y) + y, w * 2, 1); } g.globalAlpha = 1; };
    for (const x of [9, 24, 39]) { // titis air: jatuh dari siling, gelang kecil di lantai
      const k = (t * 0.7 + hash(x, 5)) % 1, X = W(x) + 10, Y = W(28) + 2;
      if (k < 0.6) { const [a, b] = this.project(X, Y); g.fillStyle = '#9fd4ea'; g.fillRect(Math.round(a), Math.round(b - 30 + k * 50), 1, 2); }
      else this.circle(X, Y, 2 + (k - 0.6) * 12, '#609ca6', 1);
    }
    const [cx, cy] = this.map.arena.pusat, menang = m.done('perigi_pulang');
    // bayang bibir perigi: lengkung gelap di utara arena; selepas menang beralih ke timur
    const sx = menang ? 70 : 0, sy = menang ? 30 : 0;
    g.globalAlpha = 0.22; g.fillStyle = '#18141f';
    g.beginPath(); for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; g.lineTo(...this.project(cx + sx + Math.cos(a) * 190, cy + sy - 40 + Math.sin(a) * 95)); }
    for (let i = 24; i >= 0; i--) { const a = Math.PI + (i / 24) * Math.PI; g.lineTo(...this.project(cx + sx + Math.cos(a) * 190, cy + sy - 70 + Math.sin(a) * 70)); }
    g.closePath(); g.fill(); g.globalAlpha = 1;
    for (const [r, a] of [[78, 0.07], [58, 0.08], [38, 0.1], [20, 0.12]]) disk(cx + sx * 0.3, cy + sy * 0.3, r, '#fff3d6', a); // kon cahaya gading bertangga
    const naik = this.scene?.air || (menang ? 4 : 0); // air naik setapak demi setapak (empat tangga)
    if (naik) { for (let i = 1; i <= naik; i++) disk(cx, cy, 22 + i * 26, '#285b73', 0.16); for (let i = 0; i < 18; i++) { const a = hash(i, 9) * 6.3, r = 20 + ((t * 18 + i * 9) % (naik * 26)); px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 1, i % 3 ? '#7bd9cb' : '#fff3d6'); } }
  }
  // Waris Tambang: topeng sehingga pengakuan (sprite Si Bertopeng), kemudian wajah terbuka; pose ikut fasa
  warisPose(e, game) {
    if (!game.misi.dedah) return 'bertopeng' + (e.moving ? (Math.floor(e.walk) % 2 ? '_walk1' : '_walk0') : '');
    const f = e.fasa;
    return 'waris_tambang' + (f === 'bidik' ? '_bidik' : f === 'kait' || f === 'terkam' || f === 'sangkut' ? '_terkam' : f === 'angkat' ? '_angkat' : f === 'cap' ? '_cap' : f === 'garis' ? '_bidik' : e.moving ? (Math.floor(e.walk) % 2 ? '_walk1' : '_walk0') : '');
  }
  // tanda di tanah: lorong kait (bidik putus-putus, kunci merah), bulatan hentak 46 (cincin dalam mengecil ke dentum),
  // garis terkam putus-putus lanjut hingga tiang pertama (merah bila dikunci), lorong pudar selepas terkam
  warisMark(e, game) {
    const { g } = this, Wb = game.bal.enemies[e.type].waris, a = e.act;
    if (!a) return;
    const dot = (x, y, col, k = 2) => { const [X, Y] = this.project(x, y); g.fillStyle = '#302023'; g.fillRect(Math.round(X), Math.round(Y) + 1, k, k); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), k, k); };
    const lane = (L, w, al) => { const [dx, dy] = a.dir, o = a.from; g.beginPath(); for (const [u, v] of [[0, -w], [L, -w], [L, w], [0, w]]) g.lineTo(...this.project(o.x + dx * u - dy * v, o.y + dy * u + dx * v)); g.closePath(); g.fillStyle = '#e8303c'; g.globalAlpha = al; g.fill(); g.globalAlpha = 1; };
    const along = (u, v = 0) => [a.from.x + a.dir[0] * u - a.dir[1] * v, a.from.y + a.dir[1] * u + a.dir[0] * v];
    if (a.jauh === undefined && a.fase === 'bidik') { const blink = Math.floor(game.time * (6 + a.t * 10)) % 2; for (let u = 10; u < a.panjang; u += 6) dot(...along(u), blink ? '#fff3d6' : '#cbb28c'); return; }
    if (a.jauh === undefined && (a.fase === 'kunci' || a.fase === 'tarik')) { lane(a.panjang, Wb.lebar / 2, a.fase === 'kunci' ? 0.3 : 0.12); for (let u = 0; u <= a.panjang; u += 3) { dot(...along(u, -Wb.lebar / 2), '#fff3d6', 1); dot(...along(u, Wb.lebar / 2), '#fff3d6', 1); } return; }
    if (a.fase === 'angkat' || a.fase === 'dentum') {
      const u = a.fase === 'angkat' ? Math.min(1, a.t / Wb.angkat) : 1, [X, Y] = this.project(a.x, a.y), R = a.r;
      for (const [r, al] of [[R, a.fase === 'dentum' ? Math.max(0, 0.4 - a.t) : 0.2], [R * (1 - u) + 4 * u, 0.36]]) { if (al <= 0) continue; g.globalAlpha = al; g.fillStyle = '#e8303c'; for (let y = -Math.floor(r * SQUASH); y <= r * SQUASH; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (y / SQUASH) ** 2))); g.fillRect(Math.round(X) - w, Math.round(Y) + y, w * 2, 1); } }
      g.globalAlpha = 1; this.circle(a.x, a.y, R, '#fff3d6', 2); return;
    }
    // babak 2: garis terkam
    const L = a.jauh + (a.tiang ? Wb.tiang : 0), w = Wb.lorong / 2;
    if (a.fase === 'garis') { const blink = Math.floor(game.time * 8) % 2; for (let u = 10; u < L; u += 7) dot(...along(u), blink ? '#fff3d6' : '#cbb28c'); if (a.tiang) dot(...along(L), '#ffe481', 3); return; }
    if (a.fase === 'kunci') { lane(L, w, 0.32); for (let u = 0; u <= L; u += 3) { dot(...along(u, -w), '#fff3d6', 1); dot(...along(u, w), '#fff3d6', 1); } for (let v = -w; v <= w; v += 2.5) dot(...along(L, v), a.tiang ? '#ffe481' : '#fff3d6'); return; }
    if (a.fase === 'terkam' || a.fase === 'henti') lane(L, w, Math.max(0, 0.28 - e.t * 0.5));
  }
  // atas sprite: tali kait semasa tarikan; cap emas dalam bingkai bergerigi yang membesar pada sisi yang menghadap pemain
  warisAtas(e, game) {
    const { g } = this, t = game.time;
    if (e.act?.tarikT && e.t < e.act.tarikT && e.act.tarik) { const p = game.player, [x0, y0] = this.project(e.x, e.y), [x1, y1] = this.project(p.x, p.y), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5); for (let i = 0; i <= n; i++) { const u = i / n; g.fillStyle = i % 4 ? '#302023' : '#584046'; g.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u - 16 * (1 - u) - 6 * u), 1, 1); } }
    if (e.fasa !== 'cap' || !e.cap) return;
    const W = game.bal.enemies[e.type].waris, u = Math.min(1, e.t / 0.5), left = 1 - e.t / W.cap, [X0, Y0] = this.project(e.x + e.face[0] * 9, e.y + e.face[1] * 9), X = Math.round(X0), Y = Math.round(Y0) - 24;
    const r = Math.round(3 + u * 4), n = 3 - e.cap.n;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, k = i % 2 ? r + 3 : r + 5; g.fillStyle = '#302023'; g.fillRect(X + Math.round(Math.cos(a) * k) - 1, Y + Math.round(Math.sin(a) * k) - 1, 3, 3); } // bingkai bergerigi
    for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillStyle = y < -r / 3 ? '#ffe481' : y > r / 3 ? '#a76218' : '#ebaf2c'; g.fillRect(X - w, Y + y, w * 2 + 1, 1); }
    for (let i = 0; i < 3; i++) if (i >= n) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; g.fillStyle = '#73ffe4'; for (let k = 0; k < r; k++) g.fillRect(X + Math.round(Math.cos(a) * k), Y + Math.round(Math.sin(a) * k), 1, 1); } // retakan kekal
    g.fillStyle = '#302023'; g.fillRect(X - 9, Y + r + 6, 19, 3); g.fillStyle = left > 0.3 ? '#ffe481' : '#e8303c'; g.fillRect(X - 8, Y + r + 7, Math.round(17 * Math.max(0, left)), 1); // baki masa cap
    if (Math.floor(t * 6) % 2 && u === 1) { g.fillStyle = '#fff3d6'; g.fillRect(X - 2, Y - r + 1, 2, 1); }
  }

  // Belut Gergasi: hanya kepala (sambar, terdampar) dan badan (timbul) dilukis; ketika menyelam cuma riak
  belutNampak(e) { return e.fasa === 'sambar' || e.fasa === 'terdampar' || e.fasa === 'timbul'; }
  belutPose(e) { return e.fasa === 'timbul' ? '' : '_kepala'; }
  // riak menyelam (gelang kecil), dua jalur riak bergerak ke garis sasaran semasa riak, lorong merah bila dikunci
  belutMark(e, game) {
    const { g } = this, B = game.bal.enemies[e.type].belut, a = e.act, t = game.time;
    if (!e.fasa || e.fasa === 'selam') { for (let i = 0; i < 2; i++) this.circle(e.x, e.y, 4 + ((t * 1.3 + i / 2) % 1) * 9, i ? '#609ca6' : '#9fd4ea', 1); return; }
    if (e.fasa === 'terdampar') { const k = Math.min(1, e.t / 0.6); if (k < 1) this.circle(e.x, e.y, 6 + k * 18, '#fff3d6', 2); return; }
    if (!a) return;
    const [dx, dy] = a.dir, o = a.from, w = B.lebar / 2;
    let jauh = 0; while (jauh < B.sambar && game.jubin(o.x + dx * (jauh + 9), o.y + dy * (jauh + 9)) === 'a') jauh += 3;
    const L = jauh + 18; // lorong berhenti di tepi pelantar atau dinding, sama seperti terjahan sebenar
    const at = (u, v) => this.project(o.x + dx * u - dy * v, o.y + dy * u + dx * v);
    const quad = (len) => { g.beginPath(); for (const [u, v] of [[0, -w], [len, -w], [len, w], [0, w]]) g.lineTo(...at(u, v)); g.closePath(); };
    const dot = (u, v, col, k = 2) => { const [X, Y] = at(u, v); g.fillStyle = '#18334c'; g.fillRect(Math.round(X), Math.round(Y) + 1, k, k); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), k, k); };
    if (a.fase === 'riak') {
      const u = Math.min(1, a.t / B.riak);
      if (a.kunci) { g.fillStyle = '#e8303c'; g.globalAlpha = 0.22; quad(L); g.fill(); g.globalAlpha = 0.36; quad(L * u); g.fill(); g.globalAlpha = 1; for (let s = 0; s <= L; s += 6) for (const v of [-w, w]) dot(s, v, '#fff3d6', 1); }
      for (const v of [-w + 3, w - 3]) for (let s = 4; s < L * u; s += 3) dot(s, v + Math.sin(s * 0.35 - t * 12) * 2, s % 6 < 3 ? '#9fd4ea' : '#609ca6'); // dua jalur riak
      return;
    }
    g.fillStyle = '#e8303c'; g.globalAlpha = Math.max(0, 0.3 - e.t * 0.6); quad(L); g.fill(); g.globalAlpha = 1; // sambar: lorong pudar, buih di belakang kepala
    for (let s = 0; s < a.gone; s += 5) dot(s + hash(s, 1) * 3, (hash(s, 2) - 0.5) * w, '#fff3d6', 1);
  }

  // pose haiwan liar: amaran, serang, pulih (squash), lari dua bingkai, diam
  liarPose(e) {
    const f = e.act?.fase;
    return f === 'amaran' ? '_warn' : f === 'serang' ? '_attack' : f === 'pulih' ? '_squash' : e.moving ? (Math.floor(e.walk) % 2 ? '_walk1' : '_walk0') : '';
  }

  // Amaran haiwan liar: bentuk berbeza bagi setiap haiwan, isi merah lut sinar dan bingkai cerah bergaris gelap,
  // supaya masih terbaca tanpa bunyi atau warna. Arah dikunci bila amaran bermula.
  liarMark(e, game, atas = false) {
    const { g } = this, b = game.bal.enemies[e.type], s = b.serang, a = e.act, [dx, dy] = a.dir, o = a.from || e;
    const at = (u, v) => this.project(o.x + dx * u - dy * v, o.y + dy * u + dx * v), u = a.fase === 'amaran' ? Math.min(1, a.t / s.wind) : 1;
    const poly = (pts) => { if (atas) return void g.beginPath(); g.beginPath(); for (const [p, q] of pts) g.lineTo(...at(p, q)); g.closePath(); };
    const dots = (pts, col, k = 2) => { for (const [p, q] of pts) { const [X, Y] = at(p, q); g.fillStyle = '#302023'; g.fillRect(Math.round(X), Math.round(Y) + 1, k, k); g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), k, k); } };
    const line = (p0, q0, p1, q1, step = 2.2) => { const n = Math.max(1, Math.ceil(Math.hypot(p1 - p0, q1 - q0) / step)), out = []; for (let i = 0; i <= n; i++) out.push([p0 + ((p1 - p0) * i) / n, q0 + ((q1 - q0) * i) / n]); return out; };
    const fade = (a.fase === 'amaran' ? 1 : a.fase === 'serang' ? 0.8 : Math.max(0, 1 - a.t / 0.25)) * (atas ? 0.7 : 1);
    if (fade <= 0) return;
    g.globalAlpha = fade;
    if (s.jenis === 'terjah') { // garis berkembar 36×10: dua rel selari, isi maju ke hujung
      const L = s.length + b.radius, w = s.width / 2;
      g.fillStyle = '#e8303c'; g.globalAlpha = 0.18 * fade; poly([[0, -w], [L, -w], [L, w], [0, w]]); g.fill();
      g.globalAlpha = 0.34 * fade; poly([[0, -w], [L * u, -w], [L * u, w], [0, w]]); g.fill(); g.globalAlpha = fade;
      dots([...line(0, -w, L, -w), ...line(0, w, L, w)], '#fff3d6');
      dots([...line(L, -w, L, w, 2.5)], '#ffe481');
    } else if (s.jenis === 'patuk') { // anak panah tunggal sejauh 30
      const L = s.length + b.radius, w = s.width / 2, h = L - 7;
      g.fillStyle = '#e8303c'; g.globalAlpha = 0.18 * fade; poly([[0, -w * 0.6], [h, -w * 0.6], [h, -w - 1], [L, 0], [h, w + 1], [h, w * 0.6], [0, w * 0.6]]); g.fill();
      g.globalAlpha = 0.34 * fade; poly([[0, -w * 0.6], [h * u, -w * 0.6], [h * u, w * 0.6], [0, w * 0.6]]); g.fill(); g.globalAlpha = fade;
      dots([...line(0, -w * 0.6, h, -w * 0.6), ...line(0, w * 0.6, h, w * 0.6), ...line(h, -w - 1, L, 0), ...line(h, w + 1, L, 0), ...line(h, -w - 1, h, -w * 0.6, 1.5), ...line(h, w + 1, h, w * 0.6, 1.5)], '#fff3d6');
    } else if (s.jenis === 'letup') { // bara ukir: bulatan penuh jejari 26, cincin dalam mengecil ke bara bila letupan tiba
      const R = s.radius, ring = (r) => { const out = []; for (let i = 0; i < 28; i++) out.push([Math.cos((i / 28) * Math.PI * 2) * r, Math.sin((i / 28) * Math.PI * 2) * r]); return out; };
      g.fillStyle = '#e8303c'; g.globalAlpha = 0.2 * fade; poly(ring(R)); g.fill();
      const r = R * (1 - u) + 3 * u; g.globalAlpha = 0.34 * fade; poly(ring(R)); g.fill(); g.globalAlpha = fade;
      dots(ring(R), '#fff3d6');
      if (a.fase === 'amaran') dots(ring(r).filter((_, i) => i % 2 === 0), '#ffe481');
    } else { // kipas 110° jejari 30; lengkok dalam menyempit ke tapak beruang bila hentaman tiba
      const R = s.radius, half = (s.arc * Math.PI) / 360, arc = (r) => { const out = []; for (let i = 0; i <= 18; i++) { const t = -half + (2 * half * i) / 18; out.push([Math.cos(t) * r, Math.sin(t) * r]); } return out; };
      g.fillStyle = '#e8303c'; g.globalAlpha = 0.2 * fade; poly([[0, 0], ...arc(R)]); g.fill();
      const r = R * (1 - u) + 4 * u; g.globalAlpha = 0.34 * fade; poly([...arc(R), ...arc(r).reverse()]); g.fill(); g.globalAlpha = fade;
      dots([...arc(R), ...line(0, 0, Math.cos(half) * R, Math.sin(half) * R), ...line(0, 0, Math.cos(half) * R, -Math.sin(half) * R)], '#fff3d6');
      if (a.fase === 'amaran') dots(arc(r).filter((_, i) => i % 2 === 0), '#ffe481');
    }
    g.globalAlpha = 1;
  }

  circle(x, y, r, col, size = 2) {
    const { g } = this, n = Math.ceil(r * 2.6); g.fillStyle = col;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, [X, Y] = this.project(x + Math.cos(a) * r, y + Math.sin(a) * r); g.fillRect(Math.round(X), Math.round(Y), size, size); }
  }

  telegraph(s, game) {
    const { g } = this, c = game.bal.enemies.boss.slam, u = Math.min(1, s.t / (c.charge + c.leap)), [X, Y] = this.project(s.x, s.y);
    for (const [r, a] of [[s.radius, 0.22], [s.radius * u, 0.4]]) { // penuh bila raja mendarat
      g.globalAlpha = a; g.fillStyle = '#e8303c';
      for (let y = -Math.floor(r * SQUASH); y <= r * SQUASH; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (y / SQUASH) ** 2))); g.fillRect(Math.round(X) - w, Math.round(Y) + y, w * 2, 1); }
    }
    g.globalAlpha = 1; this.circle(s.x, s.y, s.radius, '#ff5a5f', 2);
  }

  wave(w) {
    const { g } = this, mid = Math.atan2(w.dir[1], w.dir[0]);
    for (const [r, col] of [[w.radius - 4, '#f08c3c'], [w.radius - 2, '#ffd34d'], [w.radius, '#fff6cf']]) for (let i = -9; i <= 9; i++) {
      const a = mid + i * 0.14, k = 1 - Math.abs(i) / 26, [X, Y] = this.project(w.x + Math.cos(a) * r * k, w.y + Math.sin(a) * r * k);
      g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y) - 8, 2, 2);
    }
  }

  slash(game) {
    const p = game.player;
    if (p.attackT <= 0) return;
    const { g } = this, b = game.bal.player, prog = 1 - p.attackT / b.attackTime, mid = Math.atan2(p.face[1], p.face[0]);
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      if (u > prog * 1.5 || u < prog * 1.5 - 0.8) continue;
      for (const r of [b.reach - 5, b.reach - 2, b.reach + 1]) {
        const ang = mid - b.arc + u * b.arc * 2, [x, y] = this.project(p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r);
        g.fillStyle = r > b.reach ? '#ffffff' : '#cfe6f2'; g.fillRect(Math.round(x), Math.round(y) - 9, 2, 2);
      }
    }
  }
}
