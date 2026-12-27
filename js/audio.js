// Bunyi dijana terus dengan WebAudio, jadi tiada fail bunyi. Satu konteks: induk (senyap) -> muzik + kesan bunyi.
import { Muzik } from './muzik.js';

const SET = 'pusaka-tetapan';
let ctx = null, master, sfxBus, musicBus, music = null, want = null, duckT = 0, duckLevel = 1;
let muted = localStorage.getItem('rpg-mute') === '1';
const vol = { muzik: 0.6, sfx: 0.8 };
try { Object.assign(vol, JSON.parse(localStorage.getItem(SET)) || {}); } catch { /* tetapan rosak: guna asal */ }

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
};

function apply() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(muted ? 0 : 1, t, 0.03);
  sfxBus.gain.setTargetAtTime(vol.sfx, t, 0.03);
  musicBus.gain.setTargetAtTime(vol.muzik * 0.7 * (duckT > t ? duckLevel : 1), t, 0.05);
}

// Audio hanya bermula selepas interaksi pertama pemain
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master);
    music = new Muzik(ctx, musicBus);
    setInterval(() => { music.schedule(); if (duckT && ctx.currentTime > duckT) { duckT = 0; duckLevel = 1; apply(); } }, 50);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
    apply();
    if (want) music.play(want);
  }
  ctx.resume();
}
export const isMuted = () => muted;
export const toggleMute = () => { muted = !muted; localStorage.setItem('rpg-mute', muted ? '1' : '0'); apply(); return muted; };
export const volume = () => ({ ...vol });
export function setVolume(k, v) { vol[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem(SET, JSON.stringify(vol)); } catch { /* storan disekat */ } apply(); }

// tukar lagu (pudar silang). Kalau audio belum dibuka, lagu diingat dan dimainkan selepas interaksi pertama.
export function song(name) { want = name; music?.play(name); }
export const combat = (on) => music?.combat(on);
export const sting = (name) => music?.sting(name);
// rendahkan muzik sekejap (amaran tempur, dialog); tahan saat < 0 = sehingga dipanggil semula dengan aras 1
export function duck(level, secs = -1) { if (!ctx) return; duckLevel = level; duckT = level >= 1 ? 0 : secs < 0 ? Infinity : ctx.currentTime + secs; apply(); }

export function play(name) {
  if (!ctx) return;
  let t = ctx.currentTime;
  if (name === 'tali') return tali(t);
  if (name === 'ketuk') return ketuk(t);
  for (const [a, b, d, type, v] of SFX[name] || []) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(sfxBus); o.start(t); o.stop(t + d); t += d;
  }
}
// tali perigi menegang: geseran rendah yang bergetar
function tali(t) {
  const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), dl = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + 0.9);
  bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 5; lfo.frequency.value = 17; dl.gain.value = 0.05; lfo.connect(dl).connect(g.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
  o.connect(bp).connect(g).connect(sfxBus); [o, lfo].forEach((n) => { n.start(t); n.stop(t + 1.05); });
}
// Adegan titi sahaja (jangan jadikan muzik atau bunyi kedai): dua ketuk kayu kering pada 0 dan 0.24 saat,
// kemudian cincin logam bergeser pada kayu dari 0.52 hingga 1.05 saat.
let noise = null;
function ketuk(t) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = (at, len, type, f, q, peak, f2) => {
    const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noise; bp.type = type; bp.frequency.setValueAtTime(f, at); if (f2) bp.frequency.linearRampToValueAtTime(f2, at + len); bp.Q.value = q;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.01, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    n.connect(bp).connect(g).connect(sfxBus); n.start(at); n.stop(at + len + 0.02);
  };
  for (const at of [t, t + 0.24]) { // ketuk kayu kering: dentam pendek + klik
    src(at, 0.07, 'bandpass', 950, 6, 0.5);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(320, at); o.frequency.exponentialRampToValueAtTime(140, at + 0.06);
    g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); o.connect(g).connect(sfxBus); o.start(at); o.stop(at + 0.08);
  }
  src(t + 0.52, 0.53, 'bandpass', 2600, 9, 0.22, 3400); // geseran logam pada kayu
  const r = ctx.createOscillator(), g = ctx.createGain(); r.type = 'sine'; r.frequency.setValueAtTime(2950, t + 0.52);
  g.gain.setValueAtTime(0.0001, t + 0.52); g.gain.exponentialRampToValueAtTime(0.025, t + 0.56); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  r.connect(g).connect(sfxBus); r.start(t + 0.52); r.stop(t + 1.07);
}
// untuk ujian tempatan
export const state = () => ({ ctx: ctx?.state || null, song: music?.now?.name || null, want, fight: !!music?.fight, muted, ...vol });
