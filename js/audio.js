// Bunyi: kesan bunyi, suasana dan muzik daripada fail CC0 (assets/audio, senarai dalam js/bunyi.js, js/lagu.js dan
// assets/audio/CREDITS.md). Kalau fail gagal dimuat atau belum siap, bunyi dan muzik prosedur lama (js/muzik.js)
// dimainkan sebagai sandaran. Satu konteks: induk (senyap) -> muzik + kesan bunyi + suasana.
import { Muzik, SUASANA } from './muzik.js';
import { BANK } from './bunyi.js';
import { LAGU_FAIL, STING } from './lagu.js';
import { kualiti } from './kualiti.js';

const SET = 'pusaka-tetapan', DIR = new URL('../assets/audio/', import.meta.url).href;
let ctx = null, master, sfxBus, musicBus, ambBus, music = null, want = null, duckT = 0, duckLevel = 1, ambDuck = 1;
let muted = localStorage.getItem('rpg-mute') === '1';
const vol = { muzik: 0.6, sfx: 0.8, suasana: 0.6 };
try { Object.assign(vol, JSON.parse(localStorage.getItem(SET)) || {}); } catch { /* tetapan rosak: guna asal */ }

// ---- bunyi prosedur lama (sandaran) ----
const SFX = {
  swing: [[420, 160, 0.09, 'triangle', 0.1]], hit: [[220, 90, 0.1, 'square', 0.09]], hurt: [[180, 60, 0.22, 'sawtooth', 0.1]],
  kill: [[300, 60, 0.2, 'square', 0.08]], pickup: [[880, 1320, 0.09, 'square', 0.05]], talk: [[330, 390, 0.05, 'square', 0.04]],
  heal: [[440, 660, 0.12, 'triangle', 0.12], [660, 990, 0.16, 'triangle', 0.12]], quest: [[523, 523, 0.1, 'square', 0.06], [659, 659, 0.1, 'square', 0.06], [784, 784, 0.22, 'square', 0.06]],
  spit: [[700, 240, 0.12, 'triangle', 0.09]], dodge: [[260, 620, 0.12, 'triangle', 0.09]], spin: [[300, 700, 0.14, 'sawtooth', 0.05], [700, 200, 0.16, 'sawtooth', 0.05]], dash: [[900, 180, 0.2, 'sawtooth', 0.06]],
  wave: [[500, 1100, 0.12, 'square', 0.05], [1100, 300, 0.25, 'triangle', 0.1]], no: [[150, 120, 0.09, 'square', 0.05]], charge: [[80, 260, 0.6, 'sawtooth', 0.06]], slam: [[120, 30, 0.35, 'square', 0.16]],
  level: [[392, 392, 0.09, 'square', 0.07], [523, 523, 0.09, 'square', 0.07], [659, 659, 0.09, 'square', 0.07], [1046, 1046, 0.28, 'square', 0.07]],
  titis: [[1400, 380, 0.07, 'sine', 0.12], [140, 60, 0.18, 'sine', 0.14]], // titis hitam jatuh ke peti
  riak: [[620, 210, 0.3, 'sine', 0.06]],
  serong: [[300, 520, 0.08, 'triangle', 0.08], [520, 180, 0.12, 'sawtooth', 0.05]], patuk: [[760, 300, 0.06, 'square', 0.06], [820, 320, 0.06, 'square', 0.05]],
  tepis: [[200, 340, 0.1, 'square', 0.06]], paut: [[180, 420, 0.25, 'triangle', 0.08], [420, 160, 0.3, 'triangle', 0.05]],
  salak: [[520, 300, 0.07, 'square', 0.07], [470, 240, 0.1, 'square', 0.07]], geram: [[72, 54, 0.7, 'sawtooth', 0.08]], desis: [[5200, 3800, 0.45, 'sawtooth', 0.018]], // amaran haiwan liar
  periuk: [[1250, 1180, 0.05, 'triangle', 0.05], [900, 820, 0.08, 'triangle', 0.035]], // penutup periuk diangkat
  gasing: [[340, 520, 0.08, 'sawtooth', 0.025], [520, 470, 0.5, 'triangle', 0.03]], // tali ditarik, gasing berdengung
  ayam: [[560, 700, 0.06, 'square', 0.03], [700, 520, 0.09, 'square', 0.03]],
  // Bab 3: cicit tikus padi, desir guni sebelum sapuan galah, beras digoncang (lingkar sekam 1.6 s), pintu limpah ditutup
  cicit: [[2600, 3400, 0.06, 'square', 0.025], [2900, 3600, 0.07, 'square', 0.022], [2500, 3300, 0.09, 'square', 0.02]],
  desir: [[3400, 2200, 0.5, 'sawtooth', 0.016], [2200, 1600, 0.3, 'sawtooth', 0.01]],
  beras: [[2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012], [2300, 1900, 0.035, 'square', 0.028], [80, 80, 0.13, 'sine', 0.0012]],
  pintu: [[150, 110, 0.18, 'sawtooth', 0.06], [90, 70, 0.22, 'square', 0.08]],
  // Bab 4: siulan bila kait dikunci, percikan galah menepis parang, retak bara sebelum meletup, pam tangan, cincin terbelah
  siul: [[1500, 2400, 0.16, 'sine', 0.07], [2400, 1900, 0.22, 'sine', 0.05]],
  percik: [[3200, 1800, 0.05, 'square', 0.04], [2600, 1400, 0.07, 'triangle', 0.04]],
  retak: [[1800, 1500, 0.03, 'square', 0.03], [60, 60, 0.12, 'sine', 0.001], [2100, 1700, 0.03, 'square', 0.03], [60, 60, 0.2, 'sine', 0.001], [1900, 1600, 0.03, 'square', 0.03]],
  letup: [[160, 40, 0.28, 'sawtooth', 0.14], [900, 300, 0.12, 'square', 0.04]],
  pam: [[90, 140, 0.16, 'square', 0.07], [140, 80, 0.2, 'square', 0.06], [600, 300, 0.25, 'triangle', 0.03]],
  patah: [[2400, 2200, 0.05, 'triangle', 0.08], [1700, 900, 0.18, 'square', 0.05], [3000, 2600, 0.3, 'sine', 0.03]],
};
// bunyi baharu yang tiada versi prosedur sendiri: pinjam yang paling hampir (langkah kaki: senyap)
const GANTI = { hitkuat: 'hit', syiling: 'pickup', bahan: 'pickup', teratai: 'pickup', peti: 'quest', kunci: 'no', pagar: 'talk', klik: 'talk',
  petunjuk: 'quest', ilmu: 'quest', beli: 'quest', makan: 'heal', pengsan: 'hurt', raung: 'geram', buaya: 'geram', tangkis: 'slam', hentak: 'slam', pening: 'slam',
  rebah: 'kill', jerami: 'kill', tikus: 'cicit', sekam: 'geram', denyut: 'slam', selak: 'pintu', padam: 'desis',
  putus: 'patah', palang: 'slam', tuil: 'pintu', surut: 'riak', sambar: 'charge', debur: 'slam', selam: 'riak', sepit: 'desis', loceng: 'quest', lap: 'talk', jeriji: 'pintu', cantum: 'quest' }; // Bab 5

// Main bunyi prosedur pada mana-mana konteks (game, atau halaman semakan tools/dengar.html)
export function prosedur(c, out, name, t = c.currentTime) {
  name = GANTI[name] || name;
  if (name === 'tali') return tali(c, out, t);
  if (name === 'ketuk') return ketuk(c, out, t);
  for (const [a, b, d, type, v] of SFX[name] || []) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d); t += d;
  }
}
// tali perigi menegang: geseran rendah yang bergetar
function tali(c, out, t) {
  const o = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), dl = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + 0.9);
  bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 5; lfo.frequency.value = 17; dl.gain.value = 0.05; lfo.connect(dl).connect(g.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
  o.connect(bp).connect(g).connect(out); [o, lfo].forEach((n) => { n.start(t); n.stop(t + 1.05); });
}
// Adegan titi sahaja (jangan jadikan muzik atau bunyi kedai): dua ketuk kayu kering pada 0 dan 0.24 saat,
// kemudian cincin logam bergeser pada kayu dari 0.52 hingga 1.05 saat.
const noises = new WeakMap();
function ketuk(c, out, t) {
  let noise = noises.get(c);
  if (!noise) { noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noises.set(c, noise); }
  const src = (at, len, type, f, q, peak, f2) => {
    const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    n.buffer = noise; bp.type = type; bp.frequency.setValueAtTime(f, at); if (f2) bp.frequency.linearRampToValueAtTime(f2, at + len); bp.Q.value = q;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.01, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    n.connect(bp).connect(g).connect(out); n.start(at); n.stop(at + len + 0.02);
  };
  for (const at of [t, t + 0.24]) { // ketuk kayu kering: dentam pendek + klik
    src(at, 0.07, 'bandpass', 950, 6, 0.5);
    const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(320, at); o.frequency.exponentialRampToValueAtTime(140, at + 0.06);
    g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); o.connect(g).connect(out); o.start(at); o.stop(at + 0.08);
  }
  src(t + 0.52, 0.53, 'bandpass', 2600, 9, 0.22, 3400); // geseran logam pada kayu
  const r = c.createOscillator(), g = c.createGain(); r.type = 'sine'; r.frequency.setValueAtTime(2950, t + 0.52);
  g.gain.setValueAtTime(0.0001, t + 0.52); g.gain.exponentialRampToValueAtTime(0.025, t + 0.56); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  r.connect(g).connect(out); r.start(t + 0.52); r.stop(t + 1.07);
}

// ---- fail bunyi ----
// Ogg Vorbis bila browser boleh (lebih kecil), MP3 untuk yang lain (Safari lama). Gagal satu format: cuba yang lain.
const fmt = () => (typeof Audio !== 'undefined' && new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? ['ogg', 'mp3'] : ['mp3', 'ogg']);
export const fileOf = (name, i, ext) => `${DIR}${BANK[name].dir || 'sfx'}/${name}_${i + 1}.${ext}`;
const bufs = {}, gagal = new Set(), last = {}, voices = {}, akhir = []; // akhir: 30 bunyi terakhir (untuk ujian)
const catat = (name, dari) => { akhir.push({ name, dari }); if (akhir.length > 30) akhir.shift(); };
let muatan = 0;
async function decode(c, name, i) {
  for (const ext of fmt()) {
    try { const r = await fetch(fileOf(name, i, ext)); if (!r.ok) throw new Error(r.status); return await c.decodeAudioData(await r.arrayBuffer()); } catch { /* cuba format lain */ }
  }
  return null;
}
// Muat semua varian satu bunyi (bunyi yang semua variannya gagal ditanda supaya sandaran prosedur dipakai)
export async function load(c, name) {
  const list = (await Promise.all(Array.from({ length: BANK[name].n }, (_, i) => decode(c, name, i)))).filter(Boolean);
  if (list.length) bufs[name] = list; else gagal.add(name);
  return list;
}
// Kesan bunyi pendek dimuat semua selepas interaksi pertama. Suasana (gelung panjang, paling besar bila dinyahkod)
// dimuat hanya bila kawasannya dimasuki, dan hanya dua yang terakhir disimpan (lihat muatSuasana).
const PENDEK = Object.keys(BANK).filter((n) => !BANK[n].loop);
function muatSemua() { for (const n of PENDEK) load(ctx, n).then(() => { muatan++; }); }
const memuat = new Map(), sguna = [];
function muatSuasana(key) {
  if (!bufs[key] && !memuat.has(key)) memuat.set(key, load(ctx, key).then(() => { memuat.delete(key); if (amb.want === key) suasana(key.slice(4), true); }));
  if (sguna.includes(key)) sguna.splice(sguna.indexOf(key), 1);
  sguna.push(key);
  for (const o of [...sguna]) if (sguna.length > 2 && o !== key && o !== amb.now?.key) { sguna.splice(sguna.indexOf(o), 1); delete bufs[o]; } // lepaskan PCM suasana lama
}

// Pilih varian (tidak sama dengan yang terakhir), dengan sedikit beza nada dan kekuatan supaya bunyi berulang tidak kaku
export function pilih(name, rand = Math.random) {
  const list = bufs[name], def = BANK[name]; if (!list?.length) return null;
  let i = Math.floor(rand() * list.length); if (list.length > 1 && i === last[name]) i = (i + 1) % list.length; last[name] = i;
  const rate = 2 ** (((rand() * 2 - 1) * (def.p ?? 0.5)) / 12), gain = (def.v ?? 1) * 10 ** ((-rand() * (def.vv ?? 3)) / 20);
  return { buf: list[i], rate, gain, i };
}

function apply() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(muted ? 0 : 1, t, 0.03);
  sfxBus.gain.setTargetAtTime(vol.sfx, t, 0.03);
  ambBus.gain.setTargetAtTime(vol.suasana * 0.8 * ambDuck, t, 0.4);
  musicBus.gain.setTargetAtTime(vol.muzik * 0.7 * (duckT > t ? duckLevel : 1), t, 0.05);
}

// Audio hanya bermula selepas interaksi pertama pemain
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master);
    ambBus = ctx.createGain(); ambBus.connect(master);
    music = new Muzik(ctx, musicBus, { suasana: false }); // suasana paya kini fail rakaman pada bus suasana
    setInterval(() => { music.schedule(); if (duckT && ctx.currentTime > duckT) { duckT = 0; duckLevel = 1; apply(); } }, 50);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
    apply();
    muatSemua(); muatLagu();
    if (want) mainLagu(want);
    if (amb.want) suasana(amb.want.slice(4), true);
  }
  ctx.resume();
}
export const isMuted = () => muted;
export const toggleMute = () => { muted = !muted; localStorage.setItem('rpg-mute', muted ? '1' : '0'); apply(); return muted; };
export const volume = () => ({ ...vol });
export function setVolume(k, v) { vol[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem(SET, JSON.stringify(vol)); } catch { /* storan disekat */ } apply(); }

// ---- muzik: fail gelung berlapis (a jelajah, b tempur) daripada tools/muzik.py; sandaran lagu prosedur js/muzik.js ----
// Fail dimuat turun dan dinyahkod ikut keperluan (lagu semasa + 2 terakhir sahaja disimpan, 1 pada kualiti Rendah).
const LDIR = `${DIR}muzik/`, mentah = new Map(), nyah = new Map(), lguna = [], lgagal = new Set(), stingBuf = {};
const lg = { now: null, tunggu: null, level: 0, sejak: 0 }; // now: { nama, g, lapis: [gain], src: [], sumber }
const sebenar = (n) => { for (let i = 0; i < 5 && LAGU_FAIL[n]?.kelak; i++) n = LAGU_FAIL[n].ganti; return n; }; // slot Bab 4-6
function ambil(rel) {
  if (!mentah.has(rel)) mentah.set(rel, (async () => {
    for (const ext of fmt()) { try { const r = await fetch(`${LDIR}${rel}.${ext}`); if (r.ok) return await r.arrayBuffer(); } catch { /* format lain */ } }
    return null;
  })());
  return mentah.get(rel);
}
const kod = async (rel) => { const a = await ambil(rel); try { return a ? await ctx.decodeAudioData(a.slice(0)) : null; } catch { return null; } };
function nyahkod(n) {
  if (!nyah.has(n)) nyah.set(n, Promise.all(LAGU_FAIL[n].lapis.map((l) => kod(`${n}_${l}`))).then((b) => {
    if (b.some((x) => !x)) { lgagal.add(n); nyah.delete(n); return null; }
    return b;
  }));
  lguna.splice(lguna.indexOf(n) >>> 0, lguna.includes(n) ? 1 : 0); lguna.push(n);
  while (lguna.length > (kualiti.rendah ? 2 : 3)) { const o = lguna.shift(); if (o !== lg.now?.nama) nyah.delete(o); }
  return nyah.get(n);
}
function muatLagu() { // lagu kawasan dimuat turun bila diminta (mainLagu); detik pendek dan pembukaan sahaja disediakan awal
  nyahkod('pembukaan'); // pembukaan mesti bermula tepat pada masanya
  for (const n of Object.keys(STING)) kod(`sting_${n}`).then((b) => { if (b) stingBuf[n] = b; });
}
const aras = (lv) => [lv >= 2 ? 0.75 : 1, lv >= 2 ? 1 : lv === 1 ? 0.85 : 0.0001]; // [jelajah, tempur]
function henti(o, fade) {
  const t = ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + fade);
  o.src.forEach((s) => s.stop(t + fade + 0.05));
}
function mulaFail(n, bufs, fade) {
  if (lg.now?.nama === n && lg.now.sumber === 'fail') return;
  const t = ctx.currentTime + 0.03, d = LAGU_FAIL[n];
  if (lg.now?.sumber === 'fail') henti(lg.now, fade); else music.play(null, fade); // pudar keluar lagu prosedur
  const g = ctx.createGain(); g.connect(musicBus);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (lg.now ? fade : 0.05)); // lagu pertama (pembukaan) terus pada masanya
  const lv = aras(lg.level), lapis = [], src = [];
  bufs.forEach((b, i) => {
    const s = ctx.createBufferSource(), lgn = ctx.createGain(); s.buffer = b; s.loop = d.gelung; if (d.gelung) { s.loopStart = 0; s.loopEnd = Math.min(d.saat, b.duration); }
    lgn.gain.value = lv[i]; s.connect(lgn).connect(g); s.start(t); lapis.push(lgn); src.push(s);
  });
  lg.now = { nama: n, g, lapis, src, sumber: 'fail' };
}
function mainProsedur(n) {
  if (lg.now?.sumber === 'fail') henti(lg.now, 1.4);
  lg.now = { nama: n, sumber: 'prosedur' }; music.play(LAGU_FAIL[n]?.sandaran || n);
}
function mainLagu(name) {
  const n = sebenar(name), d = LAGU_FAIL[n];
  if (lg.now?.nama === n) { lg.tunggu = null; return; }
  const tk = (lg.tunggu = {});
  if (!d || lgagal.has(n)) return mainProsedur(n);
  const fade = d.gelung ? 2.2 : 0.05;
  nyahkod(n).then((b) => { if (lg.tunggu !== tk) return; lg.tunggu = null; if (b) mulaFail(n, b, fade); else mainProsedur(n); });
  setTimeout(() => { if (lg.tunggu === tk && !lg.now) mainProsedur(n); }, 2500); // muat terlalu lama: prosedur dahulu, fail menyusul
}
// tukar lagu (pudar silang). Kalau audio belum dibuka, lagu diingat dan dimainkan selepas interaksi pertama.
export function song(name) { if (want === name) return; want = name; if (ctx) mainLagu(name); }
// tempur: 0 jelajah, 1 musuh biasa memburu, 2 bos. Naik serta-merta; turun selepas 3.5 s tenang (tidak berkelip). segera: terus.
export function combat(level, segera = false) {
  if (!ctx) return;
  level = +level; const t = ctx.currentTime;
  if (level >= lg.level) lg.sejak = t;
  if (level === lg.level || (level < lg.level && !segera && t - lg.sejak < 3.5)) return;
  lg.level = level; music.combat(level > 0);
  const o = lg.now; if (o?.sumber !== 'fail') return;
  aras(level).forEach((v, i) => { const p = o.lapis[i]?.gain; if (!p) return; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + (v > p.value ? 0.6 : 2.5)); });
}
// detik pendek (menang, misi, petunjuk, pengsan) di atas lagu yang direndahkan seketika
export function sting(name) {
  if (!ctx) return;
  const b = stingBuf[name], o = lg.now;
  if (!b) return music.sting(name);
  const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = b; s.connect(musicBus); s.start(t);
  if (o?.sumber === 'fail') { const p = o.g.gain, end = t + Math.max(1, b.duration - 1.2); p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0.3, t + 0.25); p.setValueAtTime(0.3, end); p.linearRampToValueAtTime(1, end + 1.5); }
}
// untuk ujian tempatan: fail lagu gagal dimuat -> prosedur
export const lupakanLagu = (n) => { lgagal.add(n); nyah.delete(n); };
export const muatSemulaLagu = (n) => { lgagal.delete(n); return nyahkod(n); };
// rendahkan muzik sekejap (amaran tempur, dialog); tahan saat < 0 = sehingga dipanggil semula dengan aras 1
export function duck(level, secs = -1) { if (!ctx) return; duckLevel = level; duckT = level >= 1 ? 0 : secs < 0 ? Infinity : ctx.currentTime + secs; apply(); }
// suasana lebih perlahan semasa adegan berskrip
export function duckSuasana(level) { if (ambDuck !== level) { ambDuck = level; apply(); } }

export function play(name) {
  if (!ctx || !name) return;
  const t = ctx.currentTime, def = BANK[name];
  if (def && bufs[name]) {
    if (t - (def.at || -1) < (def.gap ?? 0.035)) return; // bunyi sama berganda dalam satu bingkai (contoh Libasan Pusing kena 4 musuh)
    if ((voices[name] || 0) >= (def.max || 4)) return;
    def.at = t;
    const p = pilih(name), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = p.buf; s.playbackRate.value = p.rate; g.gain.value = p.gain;
    s.connect(g).connect(sfxBus); s.start(t); catat(name, 'fail');
    voices[name] = (voices[name] || 0) + 1; s.onended = () => { voices[name]--; };
    return;
  }
  if (name.startsWith('langkah_')) return catat(name, 'senyap'); // langkah kaki tiada sandaran prosedur
  prosedur(ctx, sfxBus, name, t); catat(name, 'prosedur');
}
// langkah kaki ikut jubin tanah di bawah hero
const TANAH = { '.': 'rumput', g: 'rumput', x: 'rumput', ',': 'tanah', s: 'tanah', b: 'tanah', '#': 'batu', '=': 'kayu', j: 'kayu', X: 'kayu', d: 'lumpur', p: 'lumpur', h: 'lumpur', u: 'kayu', l: 'kayu', c: 'kayu', t: 'kayu', k: 'batu', e: 'kayu', m: 'lumpur', r: 'batu', z: 'batu', o: 'batu', O: 'batu', a: 'air' }; // u/l papan serambi, c pentas, t tangga, k lantai bata (Bab 4) // h sawah, b batas, j/X lantai jelapang
export const langkah = (jubin) => play(`langkah_${TANAH[jubin] || 'tanah'}`);

// ---- suasana berulang setiap kawasan (pudar silang 2.5 s). Fail gagal: paya/sarang guna suasana prosedur lama ----
const amb = { want: null, now: null };
export function suasana(name, force = false) {
  const key = name ? `amb_${name}` : null;
  if (!force && amb.want === key) return;
  amb.want = key;
  if (!ctx) return;
  if (amb.now?.key === key) return;
  const t = ctx.currentTime;
  if (key && !gagal.has(key)) muatSuasana(key); // dimuat bila kawasan dimasuki; yang lama dilepaskan
  if (key && !bufs[key] && !gagal.has(key)) return; // masih dimuat: mula bila siap
  if (amb.now) { const o = amb.now; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + 2.5); o.stop(t + 2.6); }
  amb.now = null;
  if (!key) return;
  const g = ctx.createGain(); g.connect(ambBus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(BANK[key].v ?? 1, t + 2.5);
  if (bufs[key]) {
    const s = ctx.createBufferSource(); s.buffer = bufs[key][0]; s.loop = true; s.connect(g);
    s.start(t, Math.random() * s.buffer.duration * 0.9); // mula di titik rawak: masuk semula ke kawasan tidak dengar permulaan yang sama
    amb.now = { key, g, stop: (at) => s.stop(at) };
  } else if (SUASANA[BANK[key].sandaran]) {
    amb.now = { key, g, stop: SUASANA[BANK[key].sandaran](ctx, g, t) };
  } else g.disconnect();
}

// untuk ujian tempatan: lupakan() meniru fail gagal dimuat, muatSemula() memuatnya kembali
export const lupakan = (name) => { delete bufs[name]; gagal.add(name); };
export const muatSemula = (name) => { gagal.delete(name); return load(ctx, name); };
export const state = () => ({ ctx: ctx?.state || null, song: lg.now?.nama || null, sumberLagu: lg.now?.sumber || null, tempur: lg.level, want, fight: lg.level > 0, muted, ...vol,
  stingSiap: Object.keys(stingBuf).length,
  suasana: amb.now?.key?.slice(4) || null, dimuat: Object.keys(bufs).length, gagal: [...gagal], siap: muatan === PENDEK.length, suasanaDimuat: Object.keys(bufs).filter((n) => BANK[n].loop), suasanaMenunggu: !!ctx && amb.want !== (amb.now?.key || null) && !!amb.want && !gagal.has(amb.want), akhir: [...akhir] });
