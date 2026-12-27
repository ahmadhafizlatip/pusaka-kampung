// Papan kekunci + sentuhan. Arah dipulangkan dalam ruang dunia (ikut pusingan kamera).
export class Input {
  constructor() {
    this.keys = new Set(); this.pressed = new Set(); this.stick = [0, 0]; this.held = false;
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !e.target.closest?.('button, input')) e.preventDefault();
      if (e.code === 'Tab' && !document.querySelector('#panel:not([hidden]), #tetapan:not([hidden])')) e.preventDefault(); // Tab: sasaran lain berdekatan
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.stick = [0, 0]; this.held = false; });
    const pad = document.getElementById('pad'), nub = pad.firstElementChild;
    const drag = (e) => {
      const r = pad.getBoundingClientRect(), m = r.width / 2;
      let x = (e.clientX - r.left - m) / m, y = (e.clientY - r.top - m) / m; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      this.stick = [x, y]; nub.style.translate = `${x * m * 0.6}px ${y * m * 0.6}px`;
    };
    pad.onpointerdown = (e) => { pad.setPointerCapture(e.pointerId); drag(e); };
    pad.onpointermove = (e) => { if (pad.hasPointerCapture(e.pointerId)) drag(e); };
    pad.onpointerup = pad.onpointercancel = () => { this.stick = [0, 0]; nub.style.translate = ''; };
    for (const b of document.querySelectorAll('[data-key]')) {
      b.onpointerdown = (e) => { e.preventDefault(); this.pressed.add(b.dataset.key); if (b.dataset.key === 'Space') this.held = true; };
      b.onpointerup = b.onpointercancel = () => { this.held = false; };
    }
  }
  hit(...codes) { return codes.some((c) => this.pressed.has(c)); }
  flush() { this.pressed.clear(); }
  world(angle) {
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick[0], y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick[1];
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: x * c + y * s, y: -x * s + y * c, attack: this.keys.has('Space') || this.keys.has('KeyJ') || this.held || this.hit('Space', 'KeyJ'),
      dodge: this.hit('KeyK', 'KeyC'), skill: this.hit('Digit1') ? 0 : this.hit('Digit2') ? 1 : this.hit('Digit3') ? 2 : null }; // indeks slot ilmu (Beg → Ilmu)
  }
}
