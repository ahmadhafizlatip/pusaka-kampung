// Muzik asli disintesis terus dengan WebAudio: gambus (petikan Karplus-Strong), bonang dan bilah gamelan,
// rebana, gong, serunai dan bunyi suasana. Tiada fail bunyi, tiada library, tiada sampel orang lain.
// Semua lagu dalam D Hijaz (D Eb F# G A Bb C), warna biasa muzik gambus Melayu.
const HIJAZ = [0, 1, 4, 5, 7, 8, 10], D4 = 293.66;
const hz = (deg, oct) => D4 * 2 ** (oct + HIJAZ[deg - 1] / 12);

// Corak: satu token bagi setiap `r` langkah 1/16. Nota: 1-7 (darjah skala), awalan ' naik oktaf, , turun oktaf.
// '-' sambung nota sebelumnya, '.' senyap. Dram: D dum, t tak, p pak. Suasana: x.
const tokens = (s) => s.replace(/\|/g, ' ').trim().split(/\s+/);

export const LAGU = {
  // Tema utama (tajuk + pembukaan): frasa gambus yang tergantung, tidak pulang ke D.
  tema: { bpm: 66, parts: [
    { i: 'gambus', oct: 0, v: 0.55, r: 2, p: '1 - 2 3 4 - 3 2 | 1 - - - . . ,7 1 | 2 - 3 4 5 - 6 5 | 4 3 2 - - - . . | 5 - 6 5 4 - 3 4 | 3 2 1 - - - ,7 ,6 | ,5 - ,6 ,7 1 - 2 1 | ,7 - - - - - . .' },
    { i: 'dengung', oct: -2, v: 0.09, r: 16, p: '1 - - - ,6 - ,5 -' },
    { i: 'bonang', oct: 0, v: 0.22, r: 4, p: '. . 5 . | . . \'1 . | . . 5 . | . . 3 . | . . 6 . | . . 5 . | . . 4 . | . . 2 .' },
    { i: 'rebana', v: 0.5, r: 4, p: 'D . . . . . . . | D . . . . . . t' },
  ] },
  // Kampung: gambus renggang, rebana ringan, takal perigi dan unggas.
  kampung: { bpm: 92, parts: [
    { i: 'gambus', oct: 0, v: 0.5, r: 2, p: '1 . 3 . 4 . 5 - | . . 4 3 2 . 1 . | . . . . . . . . | 5 . 6 . 5 4 3 . | 4 - . . 2 . 1 - | . . . . ,7 . 1 . | 2 . 3 . 1 . . . | . . . . . . . .' },
    { i: 'gambus', oct: -1, v: 0.38, r: 4, p: '1 . ,5 . | 1 . ,5 . | ,6 . ,5 . | 1 . ,5 . | 4 . 1 . | ,6 . ,5 . | 1 . ,5 . | ,5 . . .' },
    { i: 'rebana', v: 0.28, r: 1, p: 'D . . t . . p . D . t . p . . .' },
    { i: 'bonang', oct: 0, v: 0.16, r: 4, p: '. . . . | . . . 5 | . . . . | . . . \'1 | . . . . | . . . 4 | . . . . | . . 5 .' },
    { i: 'unggas', v: 0.05, r: 16, p: '. x . . x . . . | . . x . . . x .' },
    { i: 'takal', v: 0.06, r: 16, p: 'x . . . . . . . | . . . . x . . .' },
  ] },
  // Paya: bilah gamelan bernada rendah, air di sisi sampan dan serangga senja.
  paya: { bpm: 60, suasana: 'paya', parts: [
    { i: 'bilah', oct: -1, v: 0.4, r: 4, p: '1 . . 2 | . . 1 . | ,6 . . ,5 | . . . . | 1 . . 2 | . . 3 . | 2 . . 1 | . . . .' },
    { i: 'bonang', oct: 1, v: 0.09, r: 2, p: '. . . . . . 5 . | . . . . . . . . | . . . 6 . . . . | . . . . . . . . | . . . . . 3 . . | . . . . . . . . | . 5 . . . . . . | . . . . . . . .' },
    { i: 'dengung', oct: -2, v: 0.08, r: 16, p: '1 - - - ,6 - - -' },
    { i: 'rebana', v: 0.3, r: 4, p: 'D . . . . . . . | . . . . . . . . | D . . . . . . . | . . . . . . . .' },
  ] },
};
// Bendang (Bab 3): gambus siang yang lapang, bonang jarang dan unggas sawah.
LAGU.bendang = { bpm: 84, parts: [
  { i: 'gambus', oct: 0, v: 0.46, r: 2, p: '5 . 4 . 3 . 4 - | . . 3 2 1 . 2 . | . . . . . . . . | 3 . 4 . 5 6 5 . | 4 - . . 3 . 2 - | . . . . 1 . ,7 . | 1 . 2 . 3 . . . | . . . . . . . .' },
  { i: 'gambus', oct: -1, v: 0.34, r: 4, p: '1 . ,5 . | ,6 . ,5 . | 1 . ,5 . | 4 . 1 . | ,6 . ,5 . | 1 . ,5 . | 1 . ,5 . | ,5 . . .' },
  { i: 'rebana', v: 0.24, r: 1, p: 'D . . . t . . . D . . t . . p .' },
  { i: 'bonang', oct: 0, v: 0.14, r: 4, p: '. . . . | . . . 3 | . . . . | . . . 5 | . . . . | . . . \'1 | . . . . | . . 4 .' },
  { i: 'unggas', v: 0.06, r: 16, p: 'x . . . . x . . | . . x . . . . .' },
] };
// Jelapang: rebana pincang (satu pukulan tertinggal setiap kitaran) di atas dengung rendah; berhenti bila ikatan putus.
LAGU.jelapang = { bpm: 70, parts: [
  { i: 'rebana', v: 0.4, r: 1, p: 'D . . t . . D . . . t . D . . . | D . . t . . . . D . t . . . . .' },
  { i: 'dengung', oct: -2, v: 0.09, r: 16, p: '1 - - - 2 - - -' },
  { i: 'bilah', oct: -1, v: 0.2, r: 4, p: '1 . . . | . . 2 . | . . . . | ,7 . . . | 1 . . . | . . . . | 2 . . 1 | . . . .' },
] };
// Balai Lama (Bab 4): serunai persembahan di atas gambus rendah dan rebana dua pendek satu panjang; serunai senyap
// bila palang jatuh (acuan_lihat). Pentas: dengung dan bilah jarang. Kait: rentak titi pada rebana semasa Si Bertopeng.
LAGU.balai = { bpm: 76, parts: [
  { i: 'serunai', oct: 1, v: 0.13, r: 2, p: '1 - 2 3 4 - 3 2 | 3 - - - . . . . | 4 - 5 6 5 - 4 3 | 2 - 1 - - - . . | 5 - 4 3 4 - 5 6 | 5 - - - . . . . | 4 3 2 - 3 2 1 - | ,7 - 1 - - - . .' },
  { i: 'gambus', oct: -1, v: 0.3, r: 4, p: '1 . ,5 . | 1 . ,5 . | ,6 . ,5 . | 1 . ,5 . | 4 . 1 . | 4 . 1 . | ,6 . ,5 . | 1 . . .' },
  { i: 'rebana', v: 0.26, r: 1, p: 't . t . D - - - . . . . . . . . | t . t . D - - - . . . . . . p .' },
] };
LAGU.pentas = { bpm: 60, parts: [
  { i: 'dengung', oct: -2, v: 0.09, r: 16, p: '1 - - - 2 - - -' },
  { i: 'bilah', oct: -1, v: 0.18, r: 4, p: '1 . . . | . . . . | 2 . . . | . . . . | ,7 . . . | . . . . | 1 . . . | . . . .' },
] };
LAGU.kait = { bpm: 72, parts: [
  { i: 'rebana', v: 0.46, r: 1, p: 't . t . D - - - . . . . . . . . | t . t . D - - - . . . . D . . .' },
  { i: 'dengung', oct: -2, v: 0.1, r: 16, p: '1 - - - 2 - - -' },
  { i: 'bilah', oct: -1, v: 0.16, r: 4, p: '1 . . 2 | . . . . | 1 . . ,7 | . . . . | 1 . . 2 | . . 3 . | 2 . . 1 | . . . .' },
] };
// Jeti Lama (Bab 5): gambus perlahan seperti dayung, bonang jarang di hujung frasa, gong kecil. Gua dan kolam: dengung
// rendah dan bilah bergema yang naik turun seperti air pasang.
LAGU.jeti = { bpm: 64, parts: [
  { i: 'gambus', oct: 0, v: 0.4, r: 2, p: '1 . . 2 3 . 2 . | 1 - - - . . . . | ,6 . . ,7 1 . 2 . | 3 - - - . . . . | 4 . . 3 2 . 1 . | 2 - - - . . ,7 . | 1 . . . ,6 . ,5 . | ,6 - - - . . . .' },
  { i: 'gambus', oct: -1, v: 0.3, r: 4, p: '1 . . . | ,5 . . . | ,6 . . . | 1 . . . | 4 . . . | ,5 . . . | ,6 . . . | 1 . . .' },
  { i: 'bonang', oct: 0, v: 0.12, r: 4, p: '. . . . | . . . 5 | . . . . | . . . 3 | . . . . | . . . 2 | . . . . | . . . 1' },
  { i: 'gong', oct: -2, v: 0.12, r: 32, p: '1 . . .' },
] };
LAGU.gua = { bpm: 56, parts: [
  { i: 'dengung', oct: -2, v: 0.1, r: 16, p: '1 - - - ,7 - - -' },
  { i: 'bilah', oct: -1, v: 0.2, r: 4, p: '1 . . . | . . 3 . | . . . . | 2 . . . | ,7 . . . | . . . . | 1 . . 2 | . . . .' },
  { i: 'bonang', oct: 1, v: 0.06, r: 2, p: '. . . . . . 5 . | . . . . . . . . | . . . . . . . . | . . 3 . . . . .' },
] };
// Lapisan tempur: rebana berat dan serunai, ikut tempo lagu yang sedang dimainkan.
export const TEMPUR = { parts: [
  { i: 'rebana', v: 0.62, r: 1, p: 'D . t D . t p . D . t . D D t . | D . t D . t p . D t D t p p t t' },
  { i: 'serunai', oct: 1, v: 0.16, r: 2, p: '5 - 6 5 4 - 3 4 | 5 - - - . . . . | 5 - 6 \'1 6 - 5 4 | 3 - 2 - 1 - - -' },
  { i: 'dengung', oct: -2, v: 0.07, r: 16, p: '1 - ,6 -' },
] };

const kss = new Map(); // buffer petikan, satu bagi setiap frekuensi
function pluckBuffer(ctx, f) {
  const key = `${ctx.sampleRate}:${f.toFixed(2)}`;
  if (kss.has(key)) return kss.get(key);
  const sr = ctx.sampleRate, len = Math.floor(sr * 1.6), N = Math.max(2, Math.round(sr / f)), b = ctx.createBuffer(1, len, sr), y = b.getChannelData(0);
  let seed = Math.round(f * 1000) | 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < N; i++) y[i] = rnd() * (0.6 + 0.4 * Math.sin((i / N) * Math.PI)); // petikan plektrum
  for (let i = N; i < len; i++) y[i] = 0.497 * (y[i - N] + y[i - N - 1 < 0 ? 0 : i - N - 1]);
  kss.set(key, b); return b;
}
let noiseBuf = null;
function noise(ctx) {
  if (noiseBuf?.sampleRate === ctx.sampleRate) return noiseBuf;
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  let s = 7; for (let i = 0; i < d.length; i++) d[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return (noiseBuf = b);
}
const env = (ctx, out, t, v, a, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; };
const osc = (ctx, type, f, t, end, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); o.connect(to); return o; };
function burst(ctx, t, d, type, f, q, to) {
  const s = ctx.createBufferSource(), bq = ctx.createBiquadFilter(); s.buffer = noise(ctx); bq.type = type; bq.frequency.value = f; bq.Q.value = q;
  s.connect(bq).connect(to); s.start(t, (t * 7.31) % 1.5); s.stop(t + d); return s;
}

// Alat: (ctx, out, masa, frekuensi, kuat, tempoh)
export const ALAT = {
  gambus(ctx, out, t, f, v, d) {
    const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = pluckBuffer(ctx, f); lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(1400, t + 0.5);
    body.type = 'peaking'; body.frequency.value = 380; body.Q.value = 1.2; body.gain.value = 6;
    g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0.0001, t + Math.max(0.25, d), 0.12);
    s.connect(lp).connect(body).connect(g).connect(out); s.start(t); s.stop(t + Math.min(1.6, d + 0.8));
  },
  // bonang: periuk gangsa, separa harmonik + sedikit 'ombak' (denyut) dari dua nada yang hampir sama
  bonang(ctx, out, t, f, v) {
    const g = env(ctx, out, t, v, 0.004, 1.6);
    for (const [k, a] of [[1, 1], [2.32, 0.3], [4.25, 0.12]]) { const m = ctx.createGain(); m.gain.value = a; m.connect(g); osc(ctx, 'sine', f * k, t, t + 1.7, m); }
    const w = ctx.createGain(); w.gain.value = 0.5; w.connect(g); osc(ctx, 'sine', f + 2.2, t, t + 1.7, w);
  },
  bilah(ctx, out, t, f, v) {
    const g = env(ctx, out, t, v, 0.006, 2.6);
    for (const [k, a] of [[1, 1], [2.76, 0.22], [5.4, 0.07]]) { const m = ctx.createGain(); m.gain.value = a; m.connect(g); osc(ctx, 'sine', f * k, t, t + 2.7, m); }
    const w = ctx.createGain(); w.gain.value = 0.6; w.connect(g); osc(ctx, 'sine', f * 1.006, t, t + 2.7, w);
  },
  dengung(ctx, out, t, f, v, d) {
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(1.5, d * 0.3)); g.gain.setTargetAtTime(0.0001, t + d - 0.3, 0.4);
    lp.connect(g).connect(out); osc(ctx, 'triangle', f, t, t + d + 1.5, lp); osc(ctx, 'sine', f * 1.5, t, t + d + 1.5, lp).detune.value = 4;
  },
  rebana(ctx, out, t, kind, v) {
    if (kind === 'D') { // dum: kulit kambing dalam, nada jatuh
      const g = env(ctx, out, t, v, 0.003, 0.32), o = osc(ctx, 'sine', 120, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(58, t + 0.16);
      burst(ctx, t, 0.03, 'lowpass', 600, 0.7, env(ctx, out, t, v * 0.4, 0.002, 0.03));
    } else if (kind === 't') { // tak: tepi rebana
      burst(ctx, t, 0.07, 'bandpass', 2300, 1.6, env(ctx, out, t, v * 0.9, 0.001, 0.06));
      osc(ctx, 'sine', 420, t, t + 0.05, env(ctx, out, t, v * 0.3, 0.001, 0.04));
    } else if (kind === 'p') { // pak: tamparan tengah
      burst(ctx, t, 0.12, 'bandpass', 950, 1.1, env(ctx, out, t, v * 0.8, 0.002, 0.1));
      osc(ctx, 'sine', 210, t, t + 0.12, env(ctx, out, t, v * 0.35, 0.002, 0.09));
    }
  },
  gong(ctx, out, t, f, v) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 6); g.connect(out);
    for (const [k, a] of [[1, 1], [1.012, 0.8], [2.01, 0.25], [2.98, 0.12]]) { const m = ctx.createGain(); m.gain.value = a; m.connect(g); osc(ctx, 'sine', f * k, t, t + 6.1, m); }
    burst(ctx, t, 0.05, 'lowpass', 300, 0.7, env(ctx, out, t, v * 0.5, 0.002, 0.05));
  },
  // serunai: buluh berganda yang sengau, vibrato masuk selepas nada stabil
  serunai(ctx, out, t, f, v, d) {
    const g = ctx.createGain(), bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), dep = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.9; lp.type = 'lowpass'; lp.frequency.value = 3600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + d * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.08);
    bp.connect(lp).connect(g).connect(out);
    lfo.frequency.value = 5.6; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.4, d));
    lfo.connect(dep); lfo.start(t); lfo.stop(t + d + 0.1);
    for (const [type, k] of [['sawtooth', 1], ['square', 1.004]]) { const o = osc(ctx, type, f * k * 0.97, t, t + d + 0.1, bp); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.05); dep.connect(o.frequency); }
  },
  unggas(ctx, out, t, f, v) { // dua kicauan pendek
    for (const k of [0, 0.11]) { const g = env(ctx, out, t + k, v, 0.005, 0.07), o = osc(ctx, 'sine', 2600 + (t * 131) % 700, t + k, t + k + 0.09, g); o.frequency.exponentialRampToValueAtTime(3900, t + k + 0.06); }
  },
  takal(ctx, out, t, f, v) { // takal perigi berkeriut
    const g = env(ctx, out, t, v, 0.05, 0.45), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6; bp.connect(g);
    const o = osc(ctx, 'sawtooth', 210, t, t + 0.55, bp); o.frequency.linearRampToValueAtTime(260, t + 0.2); o.frequency.linearRampToValueAtTime(190, t + 0.5);
  },
};

// bunyi suasana berterusan: pulangkan fungsi henti. Dalam game kini sandaran sahaja (fail rakaman dalam js/audio.js).
export const SUASANA = {
  paya(ctx, out, t) {
    const air = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ga = ctx.createGain(), lfo = ctx.createOscillator(), dl = ctx.createGain();
    air.buffer = noise(ctx); air.loop = true; lp.type = 'lowpass'; lp.frequency.value = 380; ga.gain.value = 0.05;
    lfo.frequency.value = 0.23; dl.gain.value = 0.035; lfo.connect(dl).connect(ga.gain); air.connect(lp).connect(ga).connect(out);
    const ser = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gs = ctx.createGain(), tr = ctx.createOscillator(), dt = ctx.createGain();
    ser.buffer = noise(ctx); ser.loop = true; bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 9; gs.gain.value = 0.012;
    tr.frequency.value = 23; dt.gain.value = 0.011; tr.connect(dt).connect(gs.gain); ser.connect(bp).connect(gs).connect(out);
    const all = [air, lfo, ser, tr]; all.forEach((n) => n.start(t));
    return (at) => all.forEach((n) => n.stop(at));
  },
};

// Penjadual: satu instance bagi setiap lagu yang sedang berbunyi; tukar lagu dengan pudar silang.
export class Muzik {
  constructor(ctx, out, { suasana = true } = {}) {
    const lim = ctx.createDynamicsCompressor(); // penghad lembut: lapisan tempur + gong tak pecah
    lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.005; lim.release.value = 0.25; lim.connect(out);
    Object.assign(this, { ctx, out: lim, now: null, old: [], fight: false, suasana });
  }

  play(name, fade = 1.4) {
    if (this.now?.name === name) return;
    const { ctx } = this, t = ctx.currentTime + 0.05;
    if (this.now) this.stop(this.now, fade);
    if (!LAGU[name]) { this.now = null; return; }
    const g = ctx.createGain(), lay = ctx.createGain(); g.connect(this.out); lay.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + (this.old.length ? fade : 0.4));
    lay.gain.value = this.fight ? 1 : 0.0001;
    const base = ctx.createGain(); base.connect(g); base.gain.value = this.fight ? 0.5 : 1;
    const def = LAGU[name], amb = this.suasana && def.suasana ? SUASANA[def.suasana](ctx, base, t) : null;
    this.now = { name, def, g, base, lay, amb, step: 0, next: t, dur: 60 / def.bpm / 4, parts: def.parts.map((p) => ({ ...p, tk: tokens(p.p) })), fx: TEMPUR.parts.map((p) => ({ ...p, tk: tokens(p.p) })) };
  }

  stop(inst, fade) {
    const t = this.ctx.currentTime;
    inst.g.gain.cancelScheduledValues(t); inst.g.gain.setValueAtTime(inst.g.gain.value || 1, t); inst.g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    inst.amb?.(t + fade + 0.1); inst.end = t + fade; this.old.push(inst);
  }

  // lapisan tempur hidup/mati (bos dekat)
  combat(on) {
    if (this.fight === on) return; this.fight = on;
    const n = this.now; if (!n) return;
    const t = this.ctx.currentTime;
    n.fadeUntil = on ? Infinity : t + 2.5;
    for (const [node, v] of [[n.lay, on ? 1 : 0.0001], [n.base, on ? 0.5 : 1]]) { node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(node.gain.value, t); node.gain.exponentialRampToValueAtTime(v, t + (on ? 0.6 : 2.5)); }
  }

  // Jadualkan nota sehingga `until` (saat dalam masa AudioContext)
  schedule(until = this.ctx.currentTime + 0.3) {
    this.old = this.old.filter((o) => o.end > this.ctx.currentTime);
    const n = this.now; if (!n) return;
    if (n.next < this.ctx.currentTime - 0.2) n.next = this.ctx.currentTime + 0.02; // tab tertidur: jangan curah nota tertunggak
    while (n.next < until) {
      this.fire(n.parts, n.step, n.next, n.dur, n.base);
      if (this.fight || n.next < (n.fadeUntil || 0)) this.fire(n.fx, n.step, n.next, n.dur, n.lay);
      n.step++; n.next += n.dur;
    }
  }

  fire(parts, step, t, dur, out) {
    for (const p of parts) {
      if (step % p.r) continue;
      const i = (step / p.r) % p.tk.length, tok = p.tk[i];
      if (tok === '.' || tok === '-') continue;
      let hold = 1; while (p.tk[(i + hold) % p.tk.length] === '-' && hold < p.tk.length) hold++;
      const d = hold * p.r * dur;
      if (p.i === 'rebana') ALAT.rebana(this.ctx, out, t, tok, p.v);
      else if (tok === 'x') ALAT[p.i](this.ctx, out, t, 0, p.v, d);
      else { const m = tok.match(/^([',]*)(\d)$/); if (!m) continue; const sh = [...m[1]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0); ALAT[p.i](this.ctx, out, t, hz(+m[2], (p.oct || 0) + sh), p.v, d); }
    }
  }

  // detik pendek (sandaran fail sting): menang bonang naik + gong, misi bilah menutup frasa, petunjuk dua nada, pengsan gong + turun
  sting(name) {
    const { ctx, out } = this, t = ctx.currentTime + 0.05;
    if (name === 'menang') { [1, 3, 5].forEach((d, k) => ALAT.bonang(ctx, out, t + k * 0.14, hz(d, 0), 0.3)); ALAT.bonang(ctx, out, t + 0.42, hz(1, 1), 0.35); ALAT.gong(ctx, out, t + 0.42, hz(1, -2), 0.45); }
    else if (name === 'misi') { [5, 6].forEach((d, k) => ALAT.bilah(ctx, out, t + k * 0.3, hz(d, -1), 0.3)); ALAT.bilah(ctx, out, t + 0.6, hz(1, 0), 0.35); }
    else if (name === 'petunjuk') { ALAT.bilah(ctx, out, t, hz(5, 0), 0.22); ALAT.bilah(ctx, out, t + 0.4, hz(2, 0), 0.22); }
    else if (name === 'pengsan') { ALAT.gong(ctx, out, t, hz(1, -2), 0.4); [3, 2, 1].forEach((d, k) => ALAT.serunai(ctx, out, t + 0.5 + k * 0.7, hz(d, 0), 0.08, 0.6)); }
  }
}

// Rakam satu lagu ke AudioBuffer (untuk semakan pemilik). `fight`: [mula, tamat] lapisan tempur dalam saat.
// Masa konteks luar talian dipalsukan supaya penjadual sama seperti dalam game boleh dipakai terus.
export function rakam(name, secs, { fight = null, sr = 44100, sting = null } = {}) {
  const ctx = new OfflineAudioContext(1, Math.ceil(sr * secs), sr), bus = ctx.createGain(), clock = { t: 0 };
  bus.gain.value = 0.6; bus.connect(ctx.destination);
  Object.defineProperty(ctx, 'currentTime', { get: () => clock.t });
  const m = new Muzik(ctx, bus); m.play(name, 0.1);
  for (; clock.t < secs; clock.t += 0.05) {
    if (fight) m.combat(clock.t >= fight[0] && clock.t < fight[1]);
    if (sting && Math.abs(clock.t - sting[1]) < 0.025) m.sting(sting[0]);
    m.schedule(clock.t + 0.1);
  }
  return ctx.startRendering();
}
