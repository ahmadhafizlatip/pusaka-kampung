// Pembukaan 20 saat (main baharu sahaja). Dilukis prosedur pada kanvas piksel rendah, sama saiz piksel dengan dunia.
// Tiada nama dalang: hanya topeng ombak terpantul pada air.
import { lightOf } from './stacks.js';

const INK = '#302023';
export const BABAK = [ // [mula, teks, suara atuk?]
  [0.6, 'Cu, kalau Tok panggil kau balik, jangan tunggu esok.', true],
  [5.2, 'Lima ratus tahun sekali, bayang ni jatuh ke dalam perigi.', true],
  [11.2, 'Masa tu, kau kena tengok betul-betul siapa yang berdiri di sebelah kau.', true],
  [16.4, 'Atuk dah tak ada. Pagi tadi, surat Tok sampai.', false],
];
export const PANJANG = 20;
const CUE = [[1.3, 'tali'], [3.1, 'tali'], [9.6, 'titis'], [14.8, 'riak']];
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => v * v * (3 - 2 * v);
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export class Intro {
  constructor(stacks, sfx) { Object.assign(this, { stacks, sfx, t: 0, done: false, cue: 0, line: -1 }); }
  skip() { this.done = true; }
  update(dt) {
    this.t += dt;
    while (this.cue < CUE.length && this.t >= CUE[this.cue][0]) this.sfx(CUE[this.cue++][1]);
    this.line = BABAK.findLastIndex(([s]) => this.t >= s);
    if (this.t >= PANJANG) this.done = true;
  }
  get text() { return this.line < 0 ? null : BABAK[this.line]; }
  // legap kanvas pembukaan; babak akhir pudar ke Simpang Perigi yang sebenar
  get cover() { return this.t < 16 ? 1 : 1 - ease(clamp((this.t - 16) / 1.2)); }

  draw(g, W, H) {
    const t = this.t;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d0a12'; g.fillRect(0, 0, W, H);
    const cx = Math.round(W / 2), cy = Math.round(H / 2);
    if (t < 5) this.surat(g, cx, cy, t);
    else if (t < 8.6) this.bayang(g, W, H, cx, cy, t - 5);
    else if (t < 11) this.peti(g, W, H, cx, cy, t - 8.6);
    else this.air(g, W, H, cx, cy, t - 11);
    // pudar hitam antara babak
    const edges = [0, 5, 8.6, 11, 16], near = Math.min(...edges.map((e) => Math.abs(t - e)));
    const a = t < 0.8 ? 1 - t / 0.8 : near < 0.25 && t < 16 ? 1 - near / 0.25 : 0;
    if (a > 0) { g.fillStyle = `rgba(13,10,18,${a})`; g.fillRect(0, 0, W, H); }
  }

  // Babak 1: gelap, tali perigi menegang, tangan tua melipat surat
  surat(g, cx, cy, t) {
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    // cahaya pelita samar dari kanan atas
    const glow = g.createRadialGradient(cx + 40, cy - 20, 4, cx + 40, cy - 20, 90); glow.addColorStop(0, 'rgba(235,175,44,0.16)'); glow.addColorStop(1, 'rgba(235,175,44,0)');
    g.fillStyle = glow; g.fillRect(0, 0, cx * 2, cy * 2);
    // palang dan takal perigi
    const bx = cx - 52, top = cy - 52;
    px(bx - 30, top, 60, 5, INK); px(bx - 29, top + 1, 58, 3, '#70402a'); px(bx - 29, top + 1, 58, 1, '#91512d');
    px(bx - 6, top + 4, 12, 12, INK); px(bx - 5, top + 5, 10, 10, '#5a3424'); px(bx - 2, top + 8, 4, 4, '#91512d');
    // tali: berayun, kemudian tegang dengan sentakan
    const pull = [1.3, 3.1].reduce((s, k) => (t > k ? s + 1 : s), 0), jolt = [1.3, 3.1].some((k) => t > k && t < k + 0.25);
    const sway = pull ? Math.sin(t * 9) * Math.exp(-(t - (pull === 1 ? 1.3 : 3.1)) * 4) * 2 : Math.sin(t * 2) * 3;
    for (let y = top + 15; y < cy + 40; y++) { const k = (y - top - 15) / 70, x = bx + 3 + sway * Math.sin(k * Math.PI) + (jolt ? 0 : 0); px(x, y, 2, 1, (y >> 1) % 2 ? '#a88a5c' : '#8a6e46'); }
    // mulut perigi dalam gelap: bibir batu dan lubang hitam
    g.fillStyle = INK; g.beginPath(); g.ellipse(bx + 3, cy + 44, 30, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#5a4e56'; g.beginPath(); g.ellipse(bx + 3, cy + 44, 29, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#6e6068'; g.fillRect(bx - 22, cy + 37, 40, 2);
    g.fillStyle = '#0d0a12'; g.beginPath(); g.ellipse(bx + 3, cy + 44, 22, 6, 0, 0, 7); g.fill();
    for (let y = top + 15; y < cy + 46; y++) if (y > cy + 38) px(bx + 3, y, 2, 1, '#6a5638'); // tali masuk ke dalam gelap
    // surat dilipat: separuh atas jatuh ke bawah
    const sx = cx + 14, sy = cy - 14, w = 46, h = 34, f = ease(clamp((t - 1.6) / 2.4)), fold = Math.round((h / 2) * (1 - f * 2));
    px(sx - 1, sy + h / 2 - 1, w + 2, h / 2 + 2, INK); px(sx, sy + h / 2, w, h / 2, '#d9c69c');
    for (let i = 0; i < 4; i++) px(sx + 5, sy + h / 2 + 4 + i * 4, w - 12 - (i % 2) * 8, 1, '#8a7656');
    if (fold > 0) { px(sx - 1, sy + h / 2 - fold - 1, w + 2, fold + 2, INK); px(sx, sy + h / 2 - fold, w, fold, '#e8d8b0'); for (let i = 0; i < 3; i++) if (h / 2 - 4 - i * 4 < fold) px(sx + 5, sy + h / 2 - fold + 3 + i * 4, w - 14, 1, '#9a8666'); }
    else if (fold < 0) { px(sx - 1, sy + h / 2 - 1, w + 2, -fold + 2, INK); px(sx, sy + h / 2, w, -fold, '#bfa97e'); }
    // tangan tua memegang tepi lipatan
    const hy = sy + h / 2 - fold - 6, hx = sx + w - 14;
    px(hx - 1, hy - 1, 22, 11, INK); px(hx, hy, 20, 9, '#a8744e'); px(hx, hy, 20, 2, '#c08a5e'); px(hx + 2, hy + 7, 16, 2, '#7e5238');
    for (let i = 0; i < 4; i++) { px(hx + i * 5, hy + 8, 5, 6, INK); px(hx + 1 + i * 5, hy + 8, 3, 5, i % 2 ? '#9a6844' : '#a8744e'); px(hx + 1 + i * 5, hy + 12, 3, 1, '#c8a080'); } // jari tua berkedut
    px(hx - 5, hy + 2, 6, 4, INK); px(hx - 4, hy + 3, 5, 2, '#b07c54'); // ibu jari
    px(hx + 19, hy + 1, 8, 7, '#e8e2d4'); px(hx + 19, hy + 1, 8, 1, '#ffffff'); // lengan baju putih
  }

  // Babak 2a: bayang batu penanda melintasi bibir perigi pada tengah hari
  bayang(g, W, H, cx, cy, t) {
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const h = hash(x >> 2, y >> 2); g.fillStyle = h < 0.12 ? '#d49b58' : h > 0.9 ? '#f3bd79' : '#e6ad68'; g.fillRect(x, y, 2, 2); }
    const R = 34, r = 22;
    for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) {
      const d = Math.hypot(x, y); if (d > R) continue;
      let c;
      if (d < r) c = d > r - 3 ? '#1b757a' : hash(x, y + Math.floor(t * 3)) < 0.06 ? '#7bd9cb' : '#20878a';
      else if (d > R - 2 || d < r + 2) c = '#877c78';
      else { const s = Math.floor((Math.atan2(y, x) / Math.PI + 1) * 9); c = ((Math.atan2(y, x) / Math.PI + 1) * 9 - s) * d * 0.35 < 1.2 ? '#655e64' : ['#a3958a', '#b5a698', '#978a80'][s % 3]; }
      g.fillStyle = c; g.fillRect(cx + x, cy + y, 2, 2);
    }
    // batu penanda di kiri, bayangnya memanjang ke perigi
    const mx = cx - 120, my = cy - 6, reach = ease(clamp((t - 0.3) / 2.9));
    const tipX = mx + 12 + (cx + 6 - mx - 12) * reach;
    g.fillStyle = 'rgba(40,24,40,0.55)'; g.beginPath(); g.moveTo(mx + 6, my - 4); g.lineTo(tipX, cy - 3); g.lineTo(tipX, cy + 5); g.lineTo(mx + 6, my + 10); g.fill();
    g.fillStyle = INK; g.fillRect(mx - 1, my - 21, 14, 32); g.fillStyle = '#a3958a'; g.fillRect(mx, my - 20, 12, 30); g.fillStyle = '#b5a698'; g.fillRect(mx, my - 20, 4, 30); g.fillStyle = '#877c78'; g.fillRect(mx + 9, my - 20, 3, 30);
    if (reach > 0.97) { g.fillStyle = 'rgba(13,10,18,0.25)'; g.fillRect(0, 0, W, H); } // bayang jatuh ke dalam: dunia meredup
  }

  // Babak 2b: titis hitam jatuh atas penutup peti di runtuhan
  peti(g, W, H, cx, cy, t) {
    // lantai runtuhan: batu besar retak, lumut di celah, gelap di tepi
    for (let row = 0, y = -6; y < H; row++, y += 18) for (let x = row % 2 ? -13 : -2; x < W; x += 22) {
      const k = hash(x + 50, row); g.fillStyle = '#4e464e'; g.fillRect(x, y, 22, 18); g.fillStyle = k < 0.33 ? '#877c78' : k < 0.66 ? '#978a80' : '#7a7070'; g.fillRect(x + 1, y + 1, 20, 16);
      g.fillStyle = '#a3958a'; g.fillRect(x + 1, y + 1, 20, 1);
      if (k > 0.72) { g.fillStyle = '#5c5458'; for (let i = 0; i < 7; i++) g.fillRect(x + 4 + i * 2, y + 5 + Math.round(hash(i, row + x) * 2) + (i >> 1), 2, 1); } // retak serong
      if (k < 0.22) { g.fillStyle = '#4f7f56'; g.fillRect(x + 2, y + 16, 5, 2); g.fillStyle = '#68a068'; g.fillRect(x + 3, y + 16, 2, 1); }
    }
    const vig = g.createRadialGradient(cx, cy, 30, cx, cy, Math.max(W, H) * 0.55); vig.addColorStop(0, 'rgba(13,10,18,0.1)'); vig.addColorStop(0.55, 'rgba(13,10,18,0.55)'); vig.addColorStop(1, 'rgba(13,10,18,0.92)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
    const f = this.stacks.chest.frame(Math.PI / 4, lightOf(Math.PI / 4)), k = 2, iw = f.img.width * k, ih = f.img.height * k;
    const x0 = cx - Math.round(iw / 2), y0 = cy - Math.round(ih / 2) + 10;
    g.drawImage(f.img, x0, y0, iw, ih);
    const lid = y0 + Math.round(ih * 0.3), land = 1.0;
    if (t < land) { const y = -6 + (lid + 6) * ease(clamp((t - 0.35) / (land - 0.35))); g.fillStyle = INK; g.fillRect(cx - 1, Math.round(y) - 3, 3, 5); g.fillStyle = '#0d0a12'; g.fillRect(cx, Math.round(y) - 2, 1, 3); }
    else {
      // getah hitam merebak tak sekata di atas penutup, berkilat sedikit
      const s = ease(clamp((t - land) / 0.9));
      for (const [dx, dy, r] of [[0, 0, 4], [-4, 1, 2.5], [4, 1, 3], [1, 3, 2], [-2, -2, 2]]) { g.fillStyle = '#0d0a12'; g.beginPath(); g.ellipse(cx + dx * s, lid + 2 + dy * s * 0.6, 1 + r * s, (1 + r * s) * 0.6, 0, 0, 7); g.fill(); }
      g.fillStyle = '#4a4048'; g.fillRect(cx - 2, lid, 2, 1);
      if (t < land + 0.35) for (let i = 0; i < 5; i++) { const a = i * 1.3, d = (t - land) * 40; g.fillStyle = INK; g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(lid + Math.sin(a) * d * 0.4 - 2), 2, 2); }
    }
  }

  // Babak 3: topeng ombak terpantul sekejap pada air, kemudian riak memecahkannya
  air(g, W, H, cx, cy, t) {
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const w = Math.sin(x * 0.07 + y * 0.3 + t * 1.6) + Math.sin(x * 0.023 - t * 0.7);
      g.fillStyle = w > 1.4 ? '#2a6e74' : w < -1.2 ? '#0c2a33' : '#14424b'; g.fillRect(x, y, 2, 2);
    }
    const show = clamp((t - 0.8) / 1.6) * (1 - clamp((t - 4.0) / 0.9)), ring = t - 3.8;
    if (show > 0) {
      const m = this.mask || (this.mask = topeng());
      for (let y = 0; y < m.height; y++) {
        const wob = Math.round(Math.sin(y * 0.35 + t * 3) * 1.2 + (ring > 0 ? Math.sin(y * 0.8 + t * 14) * ring * 6 : 0));
        g.globalAlpha = show * 0.75; g.drawImage(m, 0, y, m.width, 1, cx - m.width / 2 + wob, cy - m.height / 2 + y - 4, m.width, 1);
      }
      g.globalAlpha = 1; g.fillStyle = `rgba(20,66,75,${0.35})`; g.fillRect(cx - 30, cy - 34, 60, 64); // air mewarnai pantulan
    }
    if (ring > 0) for (const k of [0, 0.25]) { const r = (ring - k) * 34; if (r > 0) { g.strokeStyle = `rgba(123,217,203,${Math.max(0, 0.7 - (ring - k) * 0.5)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, r, r * 0.45, 0, 0, 7); g.stroke(); } }
  }
}

// Topeng kayu berukir ombak: dilukis sekali ke kanvas kecil
function topeng() {
  const c = document.createElement('canvas'); c.width = 30; c.height = 38;
  const g = c.getContext('2d'), px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let y = 0; y < 38; y++) for (let x = 0; x < 30; x++) {
    const d = ((x - 14.5) / 14) ** 2 + ((y - 18.5) / 18.5) ** 2; if (d > 1) continue;
    px(x, y, 1, 1, d > 0.82 ? INK : x < 11 && y < 20 ? '#a9643a' : x > 19 ? '#70402a' : '#91512d');
  }
  // ukiran ombak bergulung di dahi dan pipi
  const wave = (x0, y0, flip) => { for (let i = 0; i < 9; i++) { const x = x0 + i, y = y0 + Math.round(Math.sin(i * 0.8) * 1.5); px(flip ? 29 - x : x, y, 1, 1, INK); px(flip ? 29 - x : x, y - 1, 1, 1, '#c27a48'); } };
  wave(6, 7, false); wave(6, 7, true); wave(4, 26, false); wave(4, 26, true); px(13, 5, 4, 1, INK);
  px(7, 15, 6, 2, INK); px(17, 15, 6, 2, INK); px(8, 15, 4, 1, '#0d0a12'); px(18, 15, 4, 1, '#0d0a12'); // mata sepet
  px(14, 18, 2, 5, '#70402a'); px(11, 30, 8, 1, INK); px(12, 31, 6, 1, '#4a2a1c'); // hidung, mulut
  return c;
}
