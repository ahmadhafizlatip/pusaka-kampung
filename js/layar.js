// Skrin sentuh sentiasa landskap. Telefon dipegang tegak (potret) dan orientasi tidak dapat dikunci (contoh iOS Safari,
// atau Android sebelum skrin penuh): #layar dipusing 90° ikut jam dengan CSS (style.css, blok "landskap sentuh"),
// jadi susun atur landskap kekal sama. Ruang permainan = ruang #layar sebelum dipusing; fungsi di sini menukar
// koordinat skrin (clientX/Y, getBoundingClientRect) kepada ruang permainan. Desktop dan landskap biasa: tiada pusingan.
const tegak = matchMedia('(pointer: coarse) and (orientation: portrait)'), sentuh = matchMedia('(pointer: coarse)');

export const layar = {
  get putar() { return tegak.matches; },
  get sentuh() { return sentuh.matches; },
  get lebar() { return tegak.matches ? innerHeight : innerWidth; },
  get tinggi() { return tegak.matches ? innerWidth : innerHeight; },
  // titik skrin -> titik permainan. rotate(90deg) translateY(-100%): skrin (sx, sy) = (innerWidth - y, x)
  titik(cx, cy) { return tegak.matches ? [cy, innerWidth - cx] : [cx, cy]; },
  // kotak elemen dalam ruang permainan (bentuk sama dengan DOMRect: left, top, right, bottom, width, height)
  kotak(el) {
    const r = el.getBoundingClientRect();
    if (!tegak.matches) return r;
    const left = r.top, top = innerWidth - r.right, width = r.height, height = r.width;
    return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top };
  },
};

// skrin penuh + kunci landskap (Android Chrome dan lain-lain yang menyokong). Gagal secara senyap: pusingan CSS sebagai sandaran.
export async function skrinPenuh(on = true) {
  try {
    if (!on) { if (document.fullscreenElement) await document.exitFullscreen(); return; }
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation?.lock?.('landscape');
  } catch { /* tidak disokong atau ditolak */ }
}

// getar pendek semasa butang sentuh ditekan (Tetapan → Getar); disimpan dalam localStorage
const GETAR = 'pusaka-kampung-getar';
export const getar = {
  get on() { try { return localStorage.getItem(GETAR) !== '0'; } catch { return true; } },
  set on(v) { try { localStorage.setItem(GETAR, v ? '1' : '0'); } catch { /* storan disekat */ } },
  pendek(ms = 10) { if (this.on) navigator.vibrate?.(ms); },
};
