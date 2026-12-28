// Papan kekunci + sentuhan + tetikus. Arah dipulangkan dalam ruang dunia (ikut pusingan kamera).
// Tetikus hanya pada kanvas game: klik kiri serang (tahan = berulang, seperti Space), klik kanan ilmu pilihan (Beg → Ilmu).
// Klik pada panel, dialog, menu atau HUD tidak sampai ke kanvas, jadi tidak menyerang.
import { layar, getar } from './layar.js';

const MATI = 0.18; // zon mati kayu bedik (nisbah jejari dasar)

export class Input {
  constructor() {
    this.keys = new Set(); this.pressed = new Set(); this.stick = [0, 0]; this.held = false;
    this.mouse = null; this.mouseHeld = false; this.aimed = false; this.toWorld = null; // toWorld(clientX, clientY) -> {x, y}: dipasang oleh main.js
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !e.target.closest?.('button, input')) e.preventDefault();
      if (e.code === 'Tab' && !document.querySelector('#panel:not([hidden]), #tetapan:not([hidden])')) e.preventDefault(); // Tab: sasaran lain berdekatan
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.lepasPad?.(); this.stick = [0, 0]; this.held = false; this.mouseHeld = false; });
    const cv = document.getElementById('game');
    this.touchT = -1e9; // sentuhan juga menghantar mousedown tiruan: abaikan supaya kawalan sentuh kekal sama
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') this.touchT = performance.now(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', (e) => {
      if (performance.now() - this.touchT < 1000 || (e.button !== 0 && e.button !== 2)) return;
      e.preventDefault(); document.activeElement?.blur?.(); // butang HUD yang terfokus tidak menelan Space/E selepas ini
      this.mouse = [e.clientX, e.clientY]; this.aimed = true;
      if (e.button === 0) { this.pressed.add('Mouse0'); this.mouseHeld = true; } else this.pressed.add('Mouse2');
    });
    addEventListener('mousemove', (e) => { this.mouse = [e.clientX, e.clientY]; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseHeld = false; });
    // kayu bedik terapung: sentuh di mana-mana dalam zon kiri, dasar muncul di bawah ibu jari; zon mati di tengah
    // koordinat melalui layar.titik/kotak supaya betul juga bila #layar dipusing (telefon dipegang tegak)
    const pad = document.getElementById('pad'), dasar = pad.firstElementChild, nub = dasar.firstElementChild;
    let pusat = null, jari = null;
    const jejari = () => dasar.offsetWidth / 2 || 60;
    const tarik = (e) => {
      const [px, py] = layar.titik(e.clientX, e.clientY), m = jejari();
      let x = (px - pusat[0]) / m, y = (py - pusat[1]) / m; const l = Math.hypot(x, y);
      const k = l < MATI ? 0 : Math.min(1, (l - MATI) / (1 - MATI)) / l; // zon mati, kemudian 0..1 licin
      this.stick = [x * k, y * k]; const v = Math.min(l, 1) / (l || 1);
      nub.style.translate = `${Math.round(x * v * m * 0.5)}px ${Math.round(y * v * m * 0.5)}px`;
    };
    const lepasPad = () => { jari = null; pusat = null; this.stick = [0, 0]; nub.style.translate = ''; dasar.style.left = dasar.style.top = ''; pad.classList.remove('aktif'); };
    pad.onpointerdown = (e) => {
      if (jari !== null) return;
      e.preventDefault(); jari = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch { /* penunjuk tiruan (ujian) */ }
      const z = layar.kotak(pad), m = jejari(), [px, py] = layar.titik(e.clientX, e.clientY);
      const x = Math.min(Math.max(px - z.left, m), z.width - m), y = Math.min(Math.max(py - z.top, m), z.height - m); // dasar kekal dalam zon
      pusat = [z.left + x, z.top + y]; dasar.style.left = `${x - m}px`; dasar.style.top = `${y - m}px`; pad.classList.add('aktif'); tarik(e);
    };
    pad.onpointermove = (e) => { if (e.pointerId === jari) tarik(e); };
    pad.onpointerup = pad.onpointercancel = (e) => { if (e.pointerId === jari) lepasPad(); };
    this.lepasPad = lepasPad;
    for (const b of document.querySelectorAll('[data-key]')) {
      const sentuh = !!b.closest('#touch, #skills'), lepas = () => { b.classList.remove('tekan'); if (b.dataset.key === 'Space') this.held = false; };
      b.onpointerdown = (e) => {
        e.preventDefault(); this.pressed.add(b.dataset.key); if (b.dataset.key === 'Space') this.held = true;
        if (sentuh) { b.classList.add('tekan'); if (e.pointerType !== 'mouse') getar.pendek(); }
      };
      b.onpointerup = b.onpointercancel = b.onpointerleave = lepas;
    }
  }
  hit(...codes) { return codes.some((c) => this.pressed.has(c)); }
  flush() { this.pressed.clear(); this.aimed = false; }
  world(angle) {
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick[0], y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick[1];
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: x * c + y * s, y: -x * s + y * c, attack: this.keys.has('Space') || this.keys.has('KeyJ') || this.held || this.mouseHeld || this.hit('Space', 'KeyJ', 'Mouse0'),
      dodge: this.hit('KeyK', 'KeyC'), skill: this.hit('Digit1') ? 0 : this.hit('Digit2') ? 1 : this.hit('Digit3') ? 2 : null, // indeks slot ilmu (Beg → Ilmu)
      tetikus: this.hit('Mouse2'), aim: (this.aimed || this.mouseHeld) && this.mouse && this.toWorld ? this.toWorld(...this.mouse) : null }; // titik dunia di bawah kursor
  }
}
