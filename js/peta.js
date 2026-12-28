// Skrin peta (M): lakaran kertas tua bagi kawasan yang ditemui. Setiap peta 48×48 jubin dilukis 1 piksel sejubin,
// diletak ikut susun atur dunia, disambung garis jalan putus-putus antara pintu keluar. Kawasan belum ditemui
// berkabus dengan "?". Tanda: kedudukan pemain (berkelip) dan sasaran misi yang diikut. Tiada nama watak.
import { KAWASAN } from './game.js';
import { layar } from './layar.js';

const KERTAS = '#fae4b9', KERTAS2 = '#ead0a0', LIPAT = '#cbb28c', DAKWAT = '#512d25', HITAM = '#302023';
// warna jubin atas kertas: pudar, dakwat lembut (palet AD01)
const JUBIN = {
  '.': '#b7b86e', ',': '#cb8450', s: '#e8c98c', '#': '#9a8a80', '~': '#7ba3b4', '=': '#91512d',
  g: '#a2a86c', d: '#c09a68', w: '#7b9ca4', p: '#8f7d6e',
  h: '#a9b95c', b: '#dcae6c', q: '#7ba3b4', j: '#e2ac54', x: '#7f8c54', X: '#512d25',
  u: '#d0a066', l: '#e2ac54', k: '#b98a72', W: '#584046', B: '#7a3029', t: '#91512d', c: '#8a6c6c', // Balai Lama (Bab 4)
  e: '#b5764a', m: '#9a8068', r: '#a3958a', R: '#584046', a: '#7ba3b4', o: '#dcc8b2', z: '#91512d', // Jeti Lama, gua dan kolam (Bab 5)
};
const POKOK = /^(tree|palm|bakau|pisang|rumpun)/, RUMAH = /^(house|pondok)/, DINDING = /^(dinding_jelapang|pillar|fence)/;
// susun atur dunia (piksel peta): Jeti Lama di utara, Perut Bukit di timur laut (pintasan dari kolam belut), Bendang di
// barat, Kampung di tengah, Balai Lama di timur, Paya di selatan. Peta adegan (jeti asing) tiada tempat.
export const SUSUN = { bukit: [122, 10], jeti: [64, 30], bendang: [6, 68], kampung: [64, 88], balai: [122, 68], paya: [64, 146] };
const LEBAR = 176, TINGGI = 200, N = 48;
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export class Peta {
  constructor(game, root, canvas, ket) {
    Object.assign(this, { game, root, canvas, ket, on: false, t: 0, cache: {} });
    this.low = Object.assign(document.createElement('canvas'), { width: LEBAR, height: TINGGI });
  }
  open() { this.on = true; this.root.hidden = false; this.game.player.moving = false; this.cache = {}; this.draw(0); }
  close() { this.on = false; this.root.hidden = true; document.activeElement?.blur(); }
  toggle() { if (this.on) this.close(); else this.open(); }

  // peta ditemui = kawasan peringkat peta ada dalam rekod jelajah; dipaparkan berkabus bila bersebelahan peta ditemui
  dikenal(id) { return this.game.jelajah.has(id); }
  nampak(id) {
    if (this.dikenal(id)) return true;
    return Object.keys(SUSUN).some((k) => this.dikenal(k) && (this.game.worlds[k].map.exits || []).some((x) => x.to === id));
  }
  // titik dunia → piksel peta kecil
  pt(peta, x, y) { const [ox, oy] = SUSUN[peta], T = this.game.worlds[peta].map.tile; return [ox + x / T, oy + y / T]; }

  // lakaran satu peta (disimpan): jubin, pokok, rumah, dinding; kabus atas sub-kawasan belum ditemui
  lakar(id) {
    const map = this.game.worlds[id].map, T = map.tile, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      g.fillStyle = JUBIN[map.ground[y]?.[x]] || KERTAS2; g.fillRect(x, y, 1, 1);
      if (hash(x, y) < 0.12) { g.globalAlpha = 0.18; g.fillStyle = HITAM; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; } // tekstur dakwat
    }
    for (const o of map.objects) {
      const x = Math.floor(o.x / T), y = Math.floor(o.y / T);
      if (RUMAH.test(o.type)) { g.fillStyle = '#91512d'; g.fillRect(x - 1, y - 1, 3, 2); g.fillStyle = DAKWAT; g.fillRect(x - 1, y + 1, 3, 1); }
      else if (DINDING.test(o.type)) { g.fillStyle = DAKWAT; g.fillRect(x, y, 1, 1); }
      else if (POKOK.test(o.type)) { g.fillStyle = '#4a6834'; g.fillRect(x, y, 1, 1); }
    }
    for (const [k, z] of Object.entries(KAWASAN)) {
      if (z.peta !== id || !z.zon || this.dikenal(k)) continue;
      const r = typeof z.zon === 'string' ? map.zon?.[z.zon] : z.zon;
      if (r) this.kabus(g, r[0] / T, r[1] / T, (r[2] - r[0]) / T, (r[3] - r[1]) / T);
    }
    return c;
  }
  kabus(g, x, y, w, h) {
    g.fillStyle = LIPAT; g.fillRect(x, y, w, h);
    g.fillStyle = KERTAS2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 4 === 0) g.fillRect(x + i, y + j, 1, 1); // lorek serong
  }

  // jalan antara peta: garis putus-putus dari pintu keluar, keluar dari tepi, membelok sekali ke pintu seberang
  jalan(g) {
    const seen = new Set(), W = this.game.worlds, M = this.game.misi; this.adaKunci = false;
    for (const a of Object.keys(SUSUN)) for (const x of W[a].map.exits || []) {
      const b = x.to, key = [a, b].sort().join('|');
      if (!SUSUN[b] || seen.has(key) || !(this.dikenal(a) || this.dikenal(b)) || !this.nampak(a) || !this.nampak(b)) continue;
      seen.add(key);
      const back = (W[b].map.exits || []).find((r) => r.to === a), p = this.pt(a, x.x, x.y), q = back ? this.pt(b, back.x, back.y) : this.pt(b, x.tx, x.ty);
      const out = (pp, peta) => { const [ox, oy] = SUSUN[peta], dx = pp[0] - ox, dy = pp[1] - oy, e = Math.min(dx, N - dx, dy, N - dy);
        return e === dx ? [-1, 0] : e === N - dx ? [1, 0] : e === dy ? [0, -1] : [0, 1]; };
      const da = out(p, a), db = out(q, b), p2 = [p[0] + da[0] * 4, p[1] + da[1] * 4], q2 = [q[0] + db[0] * 4, q[1] + db[1] * 4];
      const sudut = [p2[0], q2[1]], titik = [p, p2, sudut, q2, q];
      g.fillStyle = DAKWAT; let n = 0;
      for (let i = 1; i < titik.length; i++) {
        const [x0, y0] = titik[i - 1], [x1, y1] = titik[i], len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let s = 0; s <= len; s++, n++) if (n % 3 !== 2) g.fillRect(Math.round(x0 + ((x1 - x0) * s) / (len || 1)) - 0.5, Math.round(y0 + ((y1 - y0) * s) / (len || 1)) - 0.5, 1, 1);
      }
      if (x.needs && !M.reached(x.needs)) { this.adaKunci = true; const [cx, cy] = sudut; g.fillStyle = '#a63c3c'; for (let i = -1; i <= 1; i++) { g.fillRect(cx + i - 0.5, cy + i - 0.5, 1, 1); g.fillRect(cx + i - 0.5, cy - i - 0.5, 1, 1); } } // pangkah: jalan belum dibuka
    }
  }

  // sasaran misi yang diikut (HUD): kedudukan dunia ikut jenis langkah
  sasaran() {
    const G = this.game, st = G.quest; if (!st) return null;
    const peta = G.petaLangkah(st); if (!peta || !SUSUN[peta]) return null;
    const w = G.worlds[peta]; let o = null;
    if (st.type === 'talk') o = w.npcs.find((n) => n.id === st.target);
    else if (st.type === 'kill' || st.type === 'bertahan') o = w.map.boss?.type === st.target ? w.map.boss : w.map.enemies.find((e) => e.type === st.target);
    else if (st.type === 'open') o = w.objects.find((x) => x.id === st.target);
    else o = G.story.titik?.[st.type === 'aktifkan' ? (G.sasaranLagi(st)[0] ?? st.sasaran[0]) : st.target];
    return o ? { peta, x: o.x, y: o.y } : { peta, x: 24 * w.map.tile, y: 24 * w.map.tile };
  }

  draw(dt) {
    if (!this.on) return;
    this.t += dt;
    const G = this.game, g = this.low.getContext('2d');
    // kertas: tona tidak sekata, lipatan tengah, bucu gelap
    g.fillStyle = KERTAS; g.fillRect(0, 0, LEBAR, TINGGI);
    for (let y = 0; y < TINGGI; y += 2) for (let x = 0; x < LEBAR; x += 2) if (hash(x >> 1, y >> 1) < 0.22) { g.fillStyle = KERTAS2; g.fillRect(x, y, 2, 2); }
    g.fillStyle = LIPAT; g.fillRect(LEBAR >> 1, 0, 1, TINGGI); g.fillRect(0, TINGGI >> 1, LEBAR, 1);
    g.fillStyle = DAKWAT; g.fillRect(0, 0, LEBAR, 1); g.fillRect(0, TINGGI - 1, LEBAR, 1); g.fillRect(0, 0, 1, TINGGI); g.fillRect(LEBAR - 1, 0, 1, TINGGI);
    this.jalan(g);
    const ada = Object.keys(SUSUN).filter((id) => G.worlds[id] && this.nampak(id));
    for (const id of ada) {
      const [ox, oy] = SUSUN[id];
      g.fillStyle = LIPAT; g.fillRect(ox + 1, oy + 1, N, N); // bayang
      if (this.dikenal(id)) { const key = [...G.jelajah].join(); if (this.cache[id]?.key !== key) this.cache[id] = { key, c: this.lakar(id) }; g.drawImage(this.cache[id].c, ox, oy); }
      else this.kabus(g, ox, oy, N, N);
      g.strokeStyle = DAKWAT; g.lineWidth = 1; g.strokeRect(ox - 0.5, oy - 0.5, N + 1, N + 1);
    }
    // sasaran misi: berlian emas (pada kabus bila peta belum ditemui)
    const s = this.sasaran();
    if (s && ada.includes(s.peta)) {
      const [x, y] = this.dikenal(s.peta) ? this.pt(s.peta, s.x, s.y) : [SUSUN[s.peta][0] + 24, SUSUN[s.peta][1] + 34], X = Math.round(x), Y = Math.round(y);
      g.fillStyle = HITAM; g.fillRect(X - 1, Y - 3, 3, 7); g.fillRect(X - 3, Y - 1, 7, 3); g.fillRect(X - 2, Y - 2, 5, 5);
      g.fillStyle = '#ffd34d'; g.fillRect(X, Y - 2, 1, 5); g.fillRect(X - 2, Y, 5, 1); g.fillRect(X - 1, Y - 1, 3, 3);
    }
    // pemain: titik merah berkelip
    if (SUSUN[G.mapId] && Math.floor(this.t * 2.5) % 3 !== 2) {
      const [x, y] = this.pt(G.mapId, G.player.x, G.player.y), X = Math.round(x), Y = Math.round(y);
      g.fillStyle = HITAM; g.fillRect(X - 2, Y - 1, 5, 3); g.fillRect(X - 1, Y - 2, 3, 5);
      g.fillStyle = '#d64550'; g.fillRect(X - 1, Y - 1, 3, 3); g.fillStyle = '#ffe0d0'; g.fillRect(X - 1, Y - 1, 1, 1);
    }
    // besarkan ikut gandaan bulat (piksel tajam), kemudian tulis nama kawasan pada resolusi penuh
    // skrin sentuh (landskap rendah): keterangan di sisi, kanvas dibundarkan ke gandaan terdekat dan dimuatkan oleh CSS
    const cv = this.canvas, k = layar.sentuh ? Math.max(1, Math.round(Math.min((layar.lebar - 260) / LEBAR, (layar.tinggi - 24) / TINGGI)))
      : Math.max(1, Math.floor(Math.min((layar.lebar - 36) / LEBAR, (layar.tinggi - 150) / TINGGI)));
    if (cv.width !== LEBAR * k) { cv.width = LEBAR * k; cv.height = TINGGI * k; }
    const o = cv.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(this.low, 0, 0, cv.width, cv.height);
    const tulis = (s2, x, y, px) => { o.font = `700 ${px}px ui-monospace, Consolas, Menlo, monospace`; o.textAlign = 'center'; o.lineJoin = 'round'; const w = o.measureText(s2).width / 2 + 3; x = Math.min(Math.max(x, w), cv.width - w); o.lineWidth = 4; o.strokeStyle = KERTAS; o.strokeText(s2, x, y); o.fillStyle = HITAM; o.fillText(s2, x, y); };
    const px = Math.max(10, 4 * k);
    for (const id of ada) {
      const [ox, oy] = SUSUN[id];
      if (!this.dikenal(id)) { tulis('?', (ox + 24) * k, (oy + 24) * k, px * 2); continue; }
      tulis(KAWASAN[id].nama, (ox + 24) * k, (oy - 1.5) * k, px);
      for (const [kid, z] of Object.entries(KAWASAN)) if (z.peta === id && z.zon) {
        const r = typeof z.zon === 'string' ? G.worlds[id].map.zon?.[z.zon] : z.zon, T = G.worlds[id].map.tile; if (!r) continue;
        tulis(this.dikenal(kid) ? z.nama : '?', (ox + (r[0] + r[2]) / 2 / T) * k, (oy + (r[1] + r[3]) / 2 / T) * k + px / 3, this.dikenal(kid) ? Math.max(9, px - 3) : px);
      }
    }
    const di = KAWASAN[G.kawasan]?.nama || G.map.name;
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    this.ket.innerHTML = `<span class="kau">●</span> Kau: ${esc(di)}` + (G.quest ? ` · <span class="sasar">◆</span> ${esc(G.quest.objective)}` : '') + (this.adaKunci ? ' · <span class="pangkah">×</span> jalan belum dibuka' : '');
  }
}
