// Bakar setiap sprite stack kepada 32 sudut siap-garis-luar, supaya setiap frame cuma beberapa drawImage.
export const ANGLES = 32, SQUASH = 0.75;
const TAU = Math.PI * 2, INK = [30, 24, 40], INK2 = [48, 32, 35];
export const LEGACY = 8, OPEN = 1; // OPEN: cahaya pada sudut pembukaan (kamera 45 darjah)
export const lightOf = (a) => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;

// bayang, asas, terang bagi setiap bahan (kunci = warna asas)
const TONA = new Map([
  ['512d25', '91512d', 'cb8450'], ['873b32', 'c75c41', 'f68c61'], ['655e64', 'a3958a', 'dcc8b2'], ['15585f', '20878a', '20878a'],
  ['151c39', '293d74', '4f68a2'], ['831d2b', 'd83336', 'ff6956'], ['a76218', 'ebaf2c', 'ffe481'], ['304a68', '4e748e', '7ba3b4'],
  ['cbb28c', 'fae4b9', 'fff3d6'], ['6a263e', '913751', 'b65468'], ['cc845c', 'f0b280', 'ffcb9a'], ['241d24', '2e282e', '4c444c'],
  ['387430', '70ac34', 'b0d64a'], ['265c32', '428838', '6cae44'], ['a06830', 'e2ac54', 'f8d080'],
  ['854824', 'c47d38', 'f0b65d'], ['231e25', '40343a', '655256'], ['434322', '858331', 'c5bc59'], ['2e4228', '4a6834', '6e8c44'], ['22625f', '3a9692', '6cc4b4'], // guru dan haiwan liar
  ['56647a', '8c9cb0', 'c4d0dc'], ['165456', '288c84', '60beaa'], // kelengkapan: keluli baju besi, kain paya (tools/rupa.py)
  ['a3864a', 'd8bc72', 'f2dc9c'], ['8f7553', 'c9ad7f', 'e8d4a8'], ['5a4636', '8c6e52', 'b89a78'], // Bab 3: kain kuning pudar Salmah, guni, bulu tikus padi (tools/make_bab3.py)
  ['7a3029', 'be502c', 'fc9650'], ['322632', '584046', '926050'], ['232332', '3c3c50', '5e5e78'], ['be502c', 'fc9650', 'ffe481'], // Bab 4: bata balai, kayu hangus, kain hujan Si Bertopeng, bara (tools/make_bab4.py)
  ['18334c', '285b73', '609ca6'], ['4e3a32', '6a5040', '7d6048'], // Bab 5: air gua dan Belut Gergasi, lumpur tebing (tools/make_bab5.py)
].map((t) => { const v = t.map((x) => { const n = parseInt(x, 16); return [n >> 16, (n >> 8) & 255, n & 255]; }); if (t[1] === 'c75c41' || t[1] === '4e748e') v.atap = true; return [parseInt(t[1], 16), v]; })); // atap: satah besar kekal tona asas

export class Stack {
  constructor(img, { w, l, h, tona }, queue = []) {
    if (img.width !== w * h || img.height !== l) throw new Error(`Saiz jalur tak padan: ${img.src}`);
    if (img.data) this.px = img.data; // piksel mentah { width, height, data } (rupa hero digabung dalam js/pakaian.js)
    else {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      this.px = x.getImageData(0, 0, c.width, c.height).data;
    }
    Object.assign(this, { w, l, h, stride: w * h, tona, frames: {}, any: [], asked: new Set(), queue });
    this.R = Math.ceil(Math.hypot(w, l) / 2) + 2;
    this.base = h + Math.ceil(this.R * SQUASH) + 1; // baris titik tanah
  }
  // normal dikira bila sudut pertama dibakar, bukan semasa muat (sprite yang tak pernah kelihatan tak perlu)
  get nx() { return (this._nx ||= this.normals()); }

  solid(x, y, z) { return x >= 0 && y >= 0 && x < this.w && y < this.l && z >= 0 && z < this.h && this.px[(y * this.stride + z * this.w + x) * 4 + 3] > 127; }

  // arah permukaan setiap voxel. Sprite lama: dinding mendatar sahaja; gaya tona: 3D penuh.
  // Grid isian berlapik 2 voxel setiap sisi (luar jalur = kosong, sama seperti solid()), supaya gelung jiran tanpa semakan sempadan.
  normals() {
    const { w, l, h, tona, px, stride } = this, n = new Float32Array(w * l * h * 3), D = tona ? 2 : 0;
    const PW = w + 4, PL = l + 4, PH = h + 4, PS = PW * PL, occ = new Uint8Array(PW * PL * PH);
    for (let z = 0; z < h; z++) for (let y = 0; y < l; y++) for (let x = 0; x < w; x++) occ[(z + 2) * PS + (y + 2) * PW + x + 2] = px[(y * stride + z * w + x) * 4 + 3] > 127 ? 1 : 0;
    for (let z = 0, i = 0; z < h; z++) for (let y = 0; y < l; y++) for (let x = 0; x < w; x++, i += 3) {
      const o = (z + 2) * PS + (y + 2) * PW + x + 2;
      if (!occ[o]) continue;
      if (tona && occ[o + 1] && occ[o - 1] && occ[o + PW] && occ[o - PW] && occ[o + PS]) continue;
      let a = 0, b = 0, c = 0;
      for (let dz = -D; dz <= D; dz++) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy || dz) && !occ[o + dz * PS + dy * PW + dx]) { a += dx; b += dy; c += dz; }
      const m = Math.hypot(a, b, c) || 1; n[i] = a / m; n[i + 1] = b / m; n[i + 2] = c / m;
    }
    return n;
  }

  // light: 0..7 = arah cahaya dunia dalam pandangan semasa; 8 = cahaya ikut kamera (peta tanpa siang)
  // Sudut dibakar malas: sprite yang kelihatan dibakar dahulu, baki 31 sudutnya pada cahaya yang sama kemudian (bakeNext).
  // Kalau cahaya tepat belum dibakar, guna bingkai sudut sama dahulu dan bakar yang tepat kemudian. Kalau sudut ini
  // langsung belum ada dan bakar serta-merta bingkai ini sudah melebihi had, sudut terdekat (paling jauh 45 darjah)
  // dipakai untuk satu dua bingkai, supaya pusing kamera atau sprite baharu tidak menyentak.
  // diam: objek yang tidak berpusing sendiri (pokok, rumah, prop). Ia hanya dilihat pada 8 sudut rehat kamera, jadi
  // yang dibakar awal ialah 8 pasangan sudut + cahaya itu sahaja, bukan 32 sudut.
  frame(turn, light = LEGACY, diam = false) {
    const i = ((Math.round((turn / TAU) * ANGLES) % ANGLES) + ANGLES) % ANGLES, key = i * 9 + light;
    if (diam && rest && !this.rests?.has(key)) { (this.rests ||= new Set()).add(key); if (!this.wD) { this.wD = true; warm.push([this, -1]); } }
    const f = this.frames[key];
    if (f) return f;
    this.hint = i; nowLight = light;
    if (!diam && !(this.warmed & (1 << light))) { this.warmed |= 1 << light; warm.push([this, light]); }
    if (this.any[i]) { this.ask(i, light); return this.any[i]; }
    if (spent < (slow ? SYNC_MS / 3 : SYNC_MS)) return this.timed(i, light);
    for (let d = 1; d <= ANGLES / 8; d++) { const a = this.any[(i + d) % ANGLES] || this.any[(i - d + ANGLES) % ANGLES]; if (a) { this.ask(i, light, true); return a; } }
    return this.timed(i, light);
  }
  ask(i, light, now = false) {
    const key = i * 9 + light;
    if (now) { if (!(this.urg ||= new Set()).has(key)) { this.urg.add(key); urgent.push([this, i, light]); } } else if (!this.asked.has(key)) { this.asked.add(key); this.queue.push([this, i, light]); }
  }
  timed(i, light) { const t = performance.now(), f = this.make(i, light); spent += performance.now() - t; return f; }
  make(i, light) { return (this.any[i] = this.frames[i * 9 + light] ||= this.bake((i / ANGLES) * TAU, light)); }

  bake(t, light) {
    const { w, l, h, R, base, px, stride, tona } = this, W = R * 2, H = base + Math.ceil(R * SQUASH) + 2, c = Math.cos(t), s = Math.sin(t);
    const img = new ImageData(W, H), o = img.data, cx = (w - 1) / 2, cy = (l - 1) / 2, near = new Int16Array(W * H).fill(-999);
    // putar cahaya dunia ke pandangan ini
    const q0 = light === LEGACY ? 0 : (light - OPEN) * Math.PI / 4, lc = Math.cos(q0), ls = Math.sin(q0);
    const turnL = ([x, y]) => [x * lc - y * ls, x * ls + y * lc];
    const [wx, wy] = turnL([-1, 0]), [tx, ty] = turnL([-0.6, 0.3]), [sx, sy0] = light === LEGACY ? [0.5, -0.22] : turnL([0.5, 0.3]), sy = light === LEGACY ? sy0 : sy0 * SQUASH;
    const P = Math.ceil(h * 0.6) + 1, SW = W + P * 2, SH = H + P * 2, shadow = new ImageData(SW, SH), sh = shadow.data;
    const top = Math.ceil(R * SQUASH), NX = this.nx, wl = w * l, GW = (top * 2 + 1) * W;
    // Unjuran setiap piksel (gy, X) ke lajur voxel tidak bergantung pada z: dikira sekali, bukan sekali setiap lapisan.
    // C1/N1: titik lebih depan (dy + 0.65), C0/N0: titik tepat; -1 = di luar jalur. Ungkapan sama seperti asal (piksel sama).
    const C1 = new Int32Array(GW), C0 = new Int32Array(GW), N1 = new Int32Array(GW), N0 = new Int32Array(GW);
    for (let gy = -top, k = 0; gy <= top; gy++) {
      const dy = gy / SQUASH;
      for (let X = 0; X < W; X++, k++) {
        const dx = X - R + 0.5;
        let d = dy + 0.65, u = Math.round(dx * c + d * s + cx), v = Math.round(-dx * s + d * c + cy);
        if (u < 0 || v < 0 || u >= w || v >= l) C1[k] = -1; else { C1[k] = v * stride + u; N1[k] = v * w + u; }
        d = dy; u = Math.round(dx * c + d * s + cx); v = Math.round(-dx * s + d * c + cy);
        if (u < 0 || v < 0 || u >= w || v >= l) C0[k] = -1; else { C0[k] = v * stride + u; N0[k] = v * w + u; }
      }
    }
    for (let z = h - 1; z >= 0; z--) {
      const zw = z * w, zn = z * wl, zx = Math.round(z * sx);
      for (let gy = -top, k = 0; gy <= top; gy++) {
        const Y = base + gy - z, sY = P + base + gy + Math.round(z * sy);
        for (let X = 0; X < W; X++, k++) {
          // cuba titik lebih depan dulu: squash 0.75 melangkau satu baris setiap empat, dan mata/tingkap cuma sebaris tebal
          let p = -1, nb = 0;
          const a1 = C1[k];
          if (a1 >= 0) { const i = (a1 + zw) * 4; if (px[i + 3] > 127) { p = i; nb = N1[k]; } }
          if (p < 0) { const a0 = C0[k]; if (a0 >= 0) { const i = (a0 + zw) * 4; if (px[i + 3] > 127) { p = i; nb = N0[k]; } } }
          if (p < 0) continue;
          sh[(sY * SW + P + X + zx) * 4 + 3] = 255;
          const m = Y * W + X, q = m * 4;
          if (o[q + 3]) continue;
          const n = (zn + nb) * 3, A = NX[n], B = NX[n + 1], nx = A * c - B * s, ny = A * s + B * c;
          let r = px[p], g = px[p + 1], b = px[p + 2];
          if (tona) {
            const d = nx * tx + ny * ty + NX[n + 2] * 0.74, T = TONA.get((r << 16) | (g << 8) | b), k2 = d > (T?.atap ? 0.985 : 0.86) ? 2 : d > 0.02 ? 1 : 0;
            if (T) { const c = T[k2]; r = c[0]; g = c[1]; b = c[2]; } else { const f = k2 === 2 ? 1.1 : k2 ? 1 : 0.76; r = Math.min(255, r * f); g = Math.min(255, g * f); b = Math.min(255, b * f); }
            near[m] = gy;
          } else {
            let k2 = 1.06;
            if (z < h - 1 && px[p + w * 4 + 3] > 127) k2 = 0.86 + 0.17 * (nx * wx + ny * wy); // ada voxel di atas: ini dinding
            r *= k2; g *= k2; b *= k2;
          }
          o[q] = r; o[q + 1] = g; o[q + 2] = b; o[q + 3] = 255;
        }
      }
    }
    if (tona === 2) { // buang bintik tunggal supaya corak genting dan batu kekal bersih pada sudut serong
      const c = new Uint32Array(o.buffer), was = c.slice();
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const m = y * W + x, me = was[m];
        if (!me) continue;
        const a = was[m - 1], b = was[m + 1], e = was[m - W], f = was[m + W];
        if (me === a || me === b || me === e || me === f) continue;
        c[m] = (a && (a === b || a === e || a === f)) ? a : (b && (b === e || b === f)) ? b : e && e === f ? e : me;
      }
    }
    if (tona) for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { // garis nipis di lipatan: bahagian belakang yang bertemu bahagian jauh di depan
      const m = y * W + x;
      if (o[m * 4 + 3] && Math.max(near[m - 1], near[m + 1], near[m - W]) - near[m] > 4) for (let k = 0; k < 3; k++) o[m * 4 + k] = o[m * 4 + k] * 0.58 + INK2[k] * 0.12;
    }
    const mask = new Uint8Array(W * H); for (let i = 0; i < mask.length; i++) mask[i] = o[i * 4 + 3] ? 1 : 0;
    const edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = (y * W + x) * 4;
      if (!o[q + 3] && ((x && o[q - 1]) || (x < W - 1 && o[q + 7]) || (y && o[q - W * 4 + 3]) || (y < H - 1 && o[q + W * 4 + 3]))) edge.push(q);
    }
    for (const q of edge) { [o[q], o[q + 1], o[q + 2]] = tona ? INK2 : INK; o[q + 3] = 255; }
    if (tona) for (let gy = -top; gy <= top; gy++) for (let X = 1; X < W - 2; X++) { // bayang sentuhan: tapak bawah dikembangkan sedikit
      const a0 = C0[(gy + top) * W + X]; // titik tepat pada lapisan z = 0
      if (a0 < 0 || px[a0 * 4 + 3] <= 127) continue;
      for (let b = 0; b < 2; b++) for (let a = b ? 0 : -1; a < 3 - (b ? 0 : 1); a++) { const q = ((base + gy + b) * W + X + a) * 4; if (base + gy + b < H && !o[q + 3]) o[q + 3] = 77; }
    }
    // simpan bahagian berisi sahaja: kanvas kecil lebih laju dilukis
    const mk = (d) => {
      const w = d.width, h = d.height, p = d.data; let a = w, b = h, e = -1, f = -1;
      for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (p[i]) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; f = y; }
      const k = document.createElement('canvas'); k.width = Math.max(1, e - a + 1); k.height = Math.max(1, f - b + 1); k.getContext('2d').putImageData(d, -a, -b);
      return [k, a, b];
    };
    const [im, ix, iy] = mk(img), [shd, shx, shy] = mk(shadow);
    const out = { img: im, x: ix - R, y: iy - base, shadow: shd, sx: shx - P - R, sy: shy - P - base, mask, top: base - iy }; // top: tinggi tampak di atas titik tanah
    return out;
  }
}

// ---- muat jalur: atlas (tools/atlas.py) dahulu, PNG sendiri sebagai sandaran ----
// Atlas = beberapa lembaran besar, jadi ~260 permintaan kecil menjadi 3. Gambar yang tiada dalam atlas (contoh sprite
// baharu sebelum atlas dibina semula) dimuat sebagai PNG sendiri. Hasil: piksel mentah { width, height, data }.
let atlas = null;
const decode = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
const read = (im, x = 0, y = 0, w = im.width, h = im.height) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, -x, -y);
  return { width: w, height: h, data: g.getImageData(0, 0, w, h).data };
};
function loadAtlas() {
  return (atlas ||= (async () => {
    try {
      const r = await fetch(new URL('../assets/atlas.json', import.meta.url)); if (!r.ok) throw new Error(r.status);
      const meta = await r.json(), sheets = await Promise.all(meta.lembar.map((f) => decode(new URL(`../assets/${f}`, import.meta.url))));
      const out = new Map();
      sheets.forEach((im, k) => { // satu getImageData setiap lembaran, kemudian salin baris setiap gambar
        const all = read(im).data, W = im.width;
        for (const [n, [sh, x, y, w, h]] of Object.entries(meta.gambar)) if (sh === k) {
          const d = new Uint8ClampedArray(w * h * 4);
          for (let r = 0; r < h; r++) d.set(all.subarray(((y + r) * W + x) * 4, ((y + r) * W + x + w) * 4), r * w * 4);
          out.set(n, { width: w, height: h, data: d });
        }
      });
      return out;
    } catch { return new Map(); } // tiada atlas: setiap gambar dimuat sendiri
  })());
}
// path relatif kepada assets/, contoh 'sprites/house_red.png'
export async function pixels(path) {
  const hit = (await loadAtlas()).get(path);
  return hit || read(await decode(new URL(`../assets/${path}`, import.meta.url)));
}

// baris gilir bakar: urgent (sudut terdekat sedang dipakai ganti), queue (cahaya tepat bagi bingkai yang kelihatan,
// juga rupa hero dari js/pakaian.js), warm (baki sudut sprite yang pernah kelihatan, pada cahaya semasa sahaja)
const urgent = [], warm = [], SYNC_MS = 6; // SYNC_MS: had bakar serta-merta setiap bingkai
let spent = 0, nowLight = OPEN, rest = true, slow = false, lastCall = 0, nFrame = 0;
export const giliran = { urgent, warm, get spent() { return spent; }, set spent(v) { spent = v; } }; // untuk ujian (tools/test_prestasi.js)
// kamera sedang berpusing (Q/R, skrin tajuk): baki sudut tidak dibakar, hanya yang sedang kelihatan
export function kamera(a) { const q = Math.PI / 4; rest = Math.abs(a - Math.round(a / q) * q) < 1e-3; }
function warmOne() {
  if (!rest) return false;
  while (warm.length) {
    const [st, light] = warm[0];
    if (light < 0) { // objek diam: setiap sudut rehat yang pernah dilihat, diputar ke 7 sudut rehat kamera yang lain dengan cahayanya
      if (!st.gone) for (const key of st.rests) for (let k = 1; k < 8; k++) {
        const L0 = key % 9, i = ((key - L0) / 9 + k * 4) % ANGLES, L = L0 === LEGACY ? LEGACY : (L0 + k) % 8;
        if (!st.frames[i * 9 + L]) { st.make(i, L); return true; }
      }
      warm.shift(); st.wD = false; continue;
    }
    if (light !== nowLight || st.gone) { warm.shift(); st.warmed &= ~(1 << light); continue; } // cahaya sudah bertukar: diminta semula bila perlu
    for (let d = 0; d < ANGLES; d++) { // sudut paling dekat dengan yang terakhir diminta dahulu
      const i = (((st.hint ?? 0) + (d & 1 ? (d + 1) >> 1 : -(d >> 1))) % ANGLES + ANGLES) % ANGLES;
      if (!st.frames[i * 9 + light]) { st.make(i, light); return true; }
    }
    warm.shift();
  }
  return false;
}

export async function loadStacks(onProgress, lazy = () => false) { // lazy: dikekalkan untuk keserasian (semua sudut kini dibakar malas)
  // sprites.json (make_sprites.py) + bab12.json (make_bab12.py: prop misi Bab 1-2) + bab3.json (make_bab3.py: Bendang dan Jelapang) + bab4.json (make_bab4.py: Balai Lama) + bab5.json (make_bab5.py: Jeti Lama) + bab6.json (make_bab6.py: Perut Bukit dan dasar perigi)
  const meta = Object.assign({}, ...await Promise.all(['sprites', 'bab12', 'bab3', 'bab4', 'bab5', 'bab6'].map(async (n) => (await fetch(`assets/sprites/${n}.json`)).json()))), out = {}, names = Object.keys(meta), queue = [];
  let done = 0;
  await Promise.all(names.map(async (n) => { out[n] = new Stack(await pixels(`sprites/${n}.png`), meta[n], queue); onProgress(++done / names.length); }));
  void lazy; onProgress(1);
  // setiap bingkai: sudut terdekat yang sedang dipakai ganti, cahaya tepat bagi yang kelihatan, kemudian baki sudut sedikit demi sedikit.
  // Peranti perlahan (bingkai > 30 ms): satu kerja sahaja, dan baki sudut hanya setiap bingkai ketiga, supaya FPS tidak jatuh lagi.
  const bakeNext = (ms = 3) => {
    const now = performance.now(); slow = now - lastCall > 30; lastCall = now; nFrame++;
    for (let n = 0; performance.now() - now < ms && !(slow && n > 0); n++) {
      const job = urgent.shift() || queue.shift();
      if (job) { const [st, i, light] = job; st.urg?.delete(i * 9 + light); if (!st.gone) st.make(i, light); } else if ((slow && nFrame % 3) || !warmOne()) break;
    }
    spent = 0;
  };
  return { stacks: out, bakeNext };
}
