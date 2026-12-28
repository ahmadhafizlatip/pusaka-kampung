// Kualiti grafik (Tetapan): Auto (lalai), Tinggi, Rendah. Disimpan dalam localStorage.
// Tinggi: rupa asal sepenuhnya. Rendah: kanvas keluaran lebih kecil (DPR dihadkan 1.5 di telefon, 1 di desktop; kanvas
// seni dan pandangan dunia kekal sama), separuh zarah dan kelip-kelip, dua lagu sahaja disimpan dinyahkod.
// Auto bermula Tinggi dan turun ke Rendah (sekali setiap sesi) bila purata FPS di bawah 40 selama 4 saat bermain.
const KEY = 'pusaka-kualiti', PILIHAN = ['auto', 'tinggi', 'rendah'];
const AMBANG = 40, TETINGKAP = 4000, TENANG = 3000; // FPS, ms diukur, ms diabaikan selepas mula/tukar peta (bakar sudut)
const simpanan = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const mudah = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; // telefon/tablet

export const kualiti = {
  pilihan: PILIHAN.includes(simpanan()) ? simpanan() : 'auto',
  turun: false, // Auto sudah turun ke Rendah dalam sesi ini
  dengar: [],
  get aktif() { return this.pilihan === 'auto' ? (this.turun ? 'rendah' : 'tinggi') : this.pilihan; },
  get rendah() { return this.aktif === 'rendah'; },
  dpr() { const d = window.devicePixelRatio || 1; return this.rendah ? Math.min(d, mudah ? 1.5 : 1) : d; },
  zarah(n) { return this.rendah ? Math.ceil(n / 2) : n; },
  pilih(p) {
    if (!PILIHAN.includes(p)) return;
    const was = this.aktif; this.pilihan = p; this.turun = false; this.t = null;
    try { localStorage.setItem(KEY, p); } catch { /* storan disekat */ }
    if (this.aktif !== was) this.dengar.forEach((f) => f(this.aktif, false));
  },
  // dipanggil setiap bingkai: main = sedang bermain (bukan tajuk, peta, tetapan, dialog yang menghentikan dunia)
  pantau(main, now = performance.now()) {
    if (this.pilihan !== 'auto' || this.turun || !main || document.hidden) { this.t = null; return; }
    if (this.t == null || now - this.last > 1000) { this.t = now + TENANG; this.n = 0; this.last = now; return; } // mula semula selepas jeda
    this.last = now;
    if (now < this.t) return;
    this.n++;
    if (now - this.t < TETINGKAP) return;
    const fps = (this.n * 1000) / (now - this.t);
    if (fps < AMBANG) { this.turun = true; this.dengar.forEach((f) => f('rendah', true)); }
    this.t = now; this.n = 0;
  },
  tenang() { this.t = null; }, // tukar peta, buka panel: bingkai pertama selepas itu tidak dikira
};

// Butang Kualiti dalam Tetapan; view.resize() bila piksel peranti berubah; toast bila Auto turun sendiri
export function pasangKualiti({ view, toast }) {
  const box = document.getElementById('kualiti'), out = document.getElementById('okualiti');
  const show = () => {
    for (const b of box.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.kualiti === kualiti.pilihan));
    out.textContent = kualiti.pilihan === 'auto' ? (kualiti.rendah ? 'Rendah' : 'Tinggi') : '';
  };
  box.onclick = (e) => { const b = e.target.closest('button[data-kualiti]'); if (b) { kualiti.pilih(b.dataset.kualiti); show(); } };
  kualiti.dengar.push((aktif, auto) => { view.resize(); show(); if (auto) toast('Kualiti Rendah dipilih sebab permainan perlahan. Tukar di Tetapan.'); });
  show();
}
