// Rupa Pewaris ikut kelengkapan. Badan + bahagian voxel setiap slot (tools/rupa.py) ditindan menjadi satu jalur
// bagi setiap pose SEBELUM Stack mengira normal, tiga tona dan garis luar, jadi rupa gabungan sama gaya AD01 dengan
// sprite lain. Hasil disimpan dalam cache LRU kecil; sudut dibakar secara malas (frame() + baris gilir bakeNext).
import { Stack, ANGLES } from './stacks.js';

export const SLOTS = ['kepala', 'baju', 'pinggang', 'senjata', 'azimat', 'capal'];
export const RUPA = ['kepala', 'baju', 'pinggang', 'senjata']; // slot yang mengubah bentuk watak
export const ASAS = { baju: 'baju_melayu', senjata: 'parang_lama' }; // rupa bila slot kosong
const MAX = 3; // dipakai + calon + satu sebelumnya

const img = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
// piksel jalur sebagai Uint32 (satu voxel = satu nombor): gabungan tanpa kanvas, tiada salinan balik dari GPU
const pixels = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint32Array(g.getImageData(0, 0, im.width, im.height).data.buffer); };

export async function loadRupa(stacks) {
  const meta = await (await fetch('assets/rupa/rupa.json')).json(), queue = stacks.hero_idle.queue;
  const names = ['badan', ...Object.keys(meta.bahagian)], parts = {};
  await Promise.all(names.map(async (n) => { parts[n] = pixels(await img(`assets/rupa/${n}.png`)); }));
  // ikon beg barang baharu: dibakar sudut 0 sahaja apabila diminta
  await Promise.all(Object.entries(meta.ikon).map(async ([id, m]) => { stacks[id] = new Stack(await img(`assets/rupa/ikon_${id}.png`), m, queue); }));
  // sprite tambahan (guru baharu, sasaran latihan): dibakar apabila mula kelihatan
  await Promise.all(Object.entries(meta.sprite).map(async ([id, m]) => { stacks[id] = new Stack(await img(`assets/rupa/${id}.png`), m, queue); }));
  return new Pakaian(meta, parts, stacks, queue);
}

export class Pakaian {
  constructor(meta, parts, stacks, queue) {
    Object.assign(this, { meta, parts, stacks, queue, cache: new Map(), worn: null, built: 0 });
    this.old = Object.fromEntries(meta.pose.map((p) => [`hero_${p}`, stacks[`hero_${p}`]])); // hero_* asal (rujukan ujian)
  }

  // rupa yang dilukis bagi satu set kelengkapan
  look(equip) { return Object.fromEntries(RUPA.map((s) => [s, equip[s] && this.meta.bahagian[equip[s]] === s ? equip[s] : ASAS[s] || null])); }
  key(equip) { const l = this.look(equip); return RUPA.map((s) => l[s] || '-').join('|'); }

  // Stack setiap pose bagi satu set kelengkapan; dibina sekali, kemudian dari cache
  set(equip) {
    const k = this.key(equip);
    let s = this.cache.get(k);
    if (s) { this.cache.delete(k); this.cache.set(k, s); return s; }
    const t = performance.now(), l = this.look(equip), { w, l: L, h, tona } = this.meta, W = w * h;
    s = {};
    const layers = this.meta.lapis.slice(1).filter((slot) => l[slot]).map((slot) => this.parts[l[slot]]), n = W * L;
    this.meta.pose.forEach((p, r) => {
      const o = r * n, out = this.parts.badan.slice(o, o + n); // jalur pose ini, badan dahulu
      for (const q of layers) for (let i = 0; i < n; i++) { const v = q[o + i]; if (v >>> 24) out[i] = v; } // voxel bahagian menimpa (legap penuh)
      s[`hero_${p}`] = new Stack({ width: W, height: L, data: new Uint8ClampedArray(out.buffer) }, { w, l: L, h, tona }, this.queue);
    });
    this.cache.set(k, s); this.built++; this.lastMs = performance.now() - t;
    this.trim();
    return s;
  }

  trim(keep = []) {
    const hold = new Set([this.worn, ...keep].filter(Boolean));
    for (const k of [...this.cache.keys()]) if (this.cache.size > MAX && !hold.has(k)) this.drop(k);
  }
  drop(k) { // buang juga sudut yang masih beratur supaya memori benar-benar dilepaskan
    const gone = new Set(Object.values(this.cache.get(k)));
    this.cache.delete(k);
    for (let i = this.queue.length; i--;) if (gone.has(this.queue[i][0])) this.queue.splice(i, 1);
  }

  // pakai: render, topeng lindungan dan bayang tikaman semua merujuk stacks.hero_* yang sama
  wear(equip, light) {
    const s = this.set(equip), k = this.key(equip);
    if (k === this.worn && this.stacks.hero_idle === s.hero_idle) return false;
    this.worn = k; Object.assign(this.stacks, s);
    if (light != null) this.warm(s, light);
    return true;
  }

  // baki sudut bagi cahaya semasa dibakar sedikit demi sedikit (bakeNext)
  warm(s, light) {
    for (const st of Object.values(s)) for (let i = 0; i < ANGLES; i++) {
      const key = i * 9 + light;
      if (!st.frames[key] && !st.asked.has(key)) { st.asked.add(key); this.queue.push([st, i, light]); }
    }
  }

  // buang calon pratonton (keluar beg atau tukar peta)
  forget() { for (const k of [...this.cache.keys()]) if (k !== this.worn) this.drop(k); }
}
