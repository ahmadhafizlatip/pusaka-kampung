// Bunyi dijana terus dengan WebAudio, jadi tiada fail bunyi.
let ctx = null, muted = localStorage.getItem('rpg-mute') === '1';
const SFX = {
  swing: [[420, 160, 0.09, 'triangle', 0.1]], hit: [[220, 90, 0.1, 'square', 0.09]], hurt: [[180, 60, 0.22, 'sawtooth', 0.1]],
  kill: [[300, 60, 0.2, 'square', 0.08]], pickup: [[880, 1320, 0.09, 'square', 0.05]], talk: [[330, 390, 0.05, 'square', 0.04]],
  heal: [[440, 660, 0.12, 'triangle', 0.12], [660, 990, 0.16, 'triangle', 0.12]], quest: [[523, 523, 0.1, 'square', 0.06], [659, 659, 0.1, 'square', 0.06], [784, 784, 0.22, 'square', 0.06]],
  spit: [[700, 240, 0.12, 'triangle', 0.09]], dodge: [[260, 620, 0.12, 'triangle', 0.09]], spin: [[300, 700, 0.14, 'sawtooth', 0.05], [700, 200, 0.16, 'sawtooth', 0.05]], dash: [[900, 180, 0.2, 'sawtooth', 0.06]],
  wave: [[500, 1100, 0.12, 'square', 0.05], [1100, 300, 0.25, 'triangle', 0.1]], no: [[150, 120, 0.09, 'square', 0.05]], charge: [[80, 260, 0.6, 'sawtooth', 0.06]], slam: [[120, 30, 0.35, 'square', 0.16]],
  level: [[392, 392, 0.09, 'square', 0.07], [523, 523, 0.09, 'square', 0.07], [659, 659, 0.09, 'square', 0.07], [1046, 1046, 0.28, 'square', 0.07]],
};
export const unlock = () => { ctx ||= new AudioContext(); ctx.resume(); };
export const isMuted = () => muted;
export const toggleMute = () => { muted = !muted; localStorage.setItem('rpg-mute', muted ? '1' : '0'); return muted; };
export function play(name) {
  if (!ctx || muted) return;
  let t = ctx.currentTime;
  for (const [a, b, d, type, v] of SFX[name] || []) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); t += d;
  }
}
