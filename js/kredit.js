// Kredit penutup (selepas perigi_pulang): "Kampung selamat", senarai watak dan sumber, bergulung perlahan atas latar gelap.
// Tamat atau Langkau memanggil onDone sekali (adegan selepas kredit). Nama sebenar dalang dibaca dari data selepas topeng jatuh.
export const PANJANG = 26;

export class Kredit {
  constructor(root, game) { Object.assign(this, { root, game, on: false, t: 0, onDone: null }); }

  baris() {
    const n = this.game.story.npcs, nama = (id) => n[id]?.name || id, waris = this.game.misi.dedah ? n.awang.penuh : n.awang.name;
    return [
      ['h1', 'Kampung selamat'],
      ['p', 'Bayang beralih. Perigi penuh semula.'],
      ['h2', this.game.story.title],
      ['h3', 'Watak'],
      ['p', `Pewaris · ${nama('tok')} · ${nama('makkiah')} · ${nama('pakbesi')}`],
      ['p', `${nama('nek')} · ${nama('salmah')} · ${nama('inah')} · ${nama('din')}`],
      ['p', 'Pak Jali · Cik Seri · Limah'],
      ['p', `${waris}, Waris Tambang`],
      ['h3', 'Diingati'],
      ['p', 'Daud dan Aminah, keluarga penambang yang mendayung sepanjang malam banjir'],
      ['h3', 'Seni'],
      ['p', 'Piksel bertindan AD01, dilukis dengan kod'],
      ['h3', 'Bunyi'],
      ['p', 'Rakaman CC0 dari Freesound dan Kenney'],
      ['p', 'Senarai penuh dalam assets/audio/CREDITS.md'],
      ['h3', 'Muzik'],
      ['p', 'Gamelan, gambus, rebana dan serunai daripada sampel CC0'],
      ['h2', 'Terima kasih kerana bermain'],
    ];
  }

  mula(onDone) {
    const box = this.root.querySelector('.gulung');
    box.replaceChildren(...this.baris().map(([tag, teks]) => Object.assign(document.createElement(tag), { textContent: teks })));
    Object.assign(this, { on: true, t: 0, onDone });
    this.root.hidden = false; this.root.classList.remove('pasca');
    this.update(0);
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt;
    const box = this.root.querySelector('.gulung'), H = this.root.clientHeight || 600, h = box.offsetHeight || 600;
    const u = Math.min(1, Math.max(0, (this.t - 2.5) / (PANJANG - 5))); // tajuk "Kampung selamat" diam sekejap, kemudian bergulung
    box.style.transform = `translateY(${Math.round(H * 0.42 - u * (h + H * 0.1))}px)`;
    this.root.style.opacity = String(Math.min(1, this.t / 0.8));
    if (this.t >= PANJANG) this.tamat();
  }

  tamat() {
    if (!this.on) return;
    this.on = false; this.root.hidden = true;
    const f = this.onDone; this.onDone = null; f?.();
  }
}
