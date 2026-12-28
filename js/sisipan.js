// Sisipan piksel misi Bab 1-2 (gaya AD01: tiga tona setiap bahan, garis luar #302023, cahaya tetap dari kiri atas).
// Dilukis dalam ruang skrin, jadi orientasinya kekal walau kamera berpusing. Tiada DOM selain kanvas yang diberi.
import { layar } from './layar.js'; // kotak HUD/dialog dalam ruang permainan (juga bila #layar dipusing)
const OUT = '#302023';
const C = {
  kayu: ['#512d25', '#91512d', '#cb8450'], getah: ['#241d24', '#2e282e', '#4c444c'], tanah: ['#873b32', '#c75c41', '#f68c61'],
  gading: ['#cbb28c', '#fae4b9', '#fff3d6'], manggis: ['#6a263e', '#913751', '#b65468'], besi: ['#655e64', '#a3958a', '#dcc8b2'],
  kulit: ['#cc845c', '#f0b280', '#ffcb9a'], kulit2: ['#a06830', '#cc845c', '#f0b280'], air: ['#15585f', '#20878a', '#2a9594'],
  emas: ['#a76218', '#ebaf2c', '#ffe481'], buluh: ['#a06830', '#e2ac54', '#f8d080'], daun: ['#265c32', '#428838', '#6cae44'],
  baju: ['#151c39', '#293d74', '#4f68a2'], baju2: ['#304a68', '#4e748e', '#7ba3b4'], batu: ['#655e64', '#a3958a', '#dcc8b2'],
};
const HULU = '#73FFE4'; // hanya pada hulu keris

// pelukis kecil: p(x, y, warna), r(x, y, w, h, warna); garis luar dijana selepas itu
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function painter(w, h) {
  const c = canvas(w, h), g = c.getContext('2d');
  const r = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  return { c, g, r, p: (x, y, col) => r(x, y, 1, 1, col) };
}
// garis luar gelap pada piksel lutsinar yang bersebelahan dengan isi (lapisan atas sahaja); tanpa getImageData
function outline(src) {
  const w = src.width, h = src.height, sil = painter(w, h), out = painter(w, h);
  sil.g.drawImage(src, 0, 0); sil.g.globalCompositeOperation = 'source-in'; sil.r(0, 0, w, h, OUT);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.g.drawImage(sil.c, dx, dy);
  out.g.drawImage(src, 0, 0);
  return out.c;
}
const layer = (base, w, h, fn) => { const l = painter(w, h); fn(l); base.g.drawImage(outline(l.c), 0, 0); };

// grid aksara -> piksel; '.' lutsinar. map: aksara -> warna
function grid(L, x, y, rows, map) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (map[ch]) L.p(x + i, y + j, map[ch]); })); }
// cap ombak 10x8: bingkai yang hilang sudut kanan atas, dua lengkung ombak
const CAP = ['LLLLLLL...', 'L.........', 'L.LL..LL.L', 'LL..LL..LL', 'L........L', 'L.LL..LL.L', 'LL..LL..LL', 'LLLLLLLLLL'];
const planks = (P, w, h, vertical) => {
  P.r(0, 0, w, h, C.kayu[1]);
  if (vertical) for (let x = 0; x < w; x += 6) { P.r(x, 0, 1, h, C.kayu[0]); P.r(x + 1, 0, 1, h, C.kayu[2]); }
  else for (let y = 0; y < h; y += 5) { P.r(0, y, w, 1, C.kayu[0]); P.r(0, y + 1, w, 1, C.kayu[2]); }
};

const ART = {
  // keris dalam peti: bilah berluk, ganja emas, hanya hulu berkilau
  keris(P, t) {
    planks(P, 24, 16, false); P.r(0, 12, 24, 4, C.kayu[0]);
    layer(P, 24, 16, (L) => grid(L, 0, 5, [
      '...................hhh.',
      '..............gG..hhhhh',
      '.ss...ss...ssdgg.hhh.h.',
      'sSSSSSSSSSSSsdgghhh....',
      '.ddd..ddd..dddgg.......',
      '..............yg.......',
    ], { S: C.besi[2], s: C.besi[1], d: C.besi[0], g: C.emas[1], G: C.emas[2], y: C.emas[0], h: HULU }));
    const k = Math.floor(t * 3) % 3; // kilau kecil sekeliling hulu sahaja
    P.p([22, 16, 23][k], [3, 4, 9][k], HULU);
  },
  // getah hitam di bawah penutup peti, cap ombak sumbing sudut kanan atas
  cap(P) {
    planks(P, 24, 16, true);
    layer(P, 24, 16, (L) => {
      L.r(5, 2, 14, 12, C.getah[1]); L.r(4, 3, 16, 10, C.getah[1]); L.r(7, 14, 6, 1, C.getah[1]); L.p(16, 14, C.getah[1]); // titis
      L.r(4, 12, 16, 1, C.getah[0]); L.r(5, 13, 14, 1, C.getah[0]); L.r(5, 2, 12, 1, C.getah[2]);
      grid(L, 7, 4, CAP, { L: C.getah[2] });
    });
  },
  // penutup bekas racun (tanah liat, dilihat dari atas) dengan kesan cap yang sama
  bekas(P) {
    P.r(0, 0, 24, 16, C.air[0]); P.r(0, 12, 24, 4, C.kayu[1]); P.r(0, 12, 24, 1, C.kayu[2]);
    layer(P, 24, 16, (L) => {
      L.r(5, 1, 14, 14, C.tanah[1]); L.r(4, 2, 16, 12, C.tanah[1]); L.r(3, 4, 18, 8, C.tanah[1]);
      L.r(5, 1, 14, 1, C.tanah[2]); L.r(3, 4, 1, 7, C.tanah[2]); L.r(4, 2, 1, 2, C.tanah[2]);
      L.r(5, 14, 14, 1, C.tanah[0]); L.r(20, 4, 1, 8, C.tanah[0]); L.r(19, 12, 1, 2, C.tanah[0]);
      grid(L, 7, 4, CAP, { L: C.tanah[0] });
      L.r(19, 9, 3, 4, C.gading[1]); L.p(19, 9, C.gading[2]); L.r(20, 9, 1, 4, C.manggis[1]); // hujung kain pembalut
    });
  },
  // timba: tali naik tiga piksel antara dua tiang; jalur getah pada bahagian tali yang terendam
  timba(P, t) {
    const up = Math.min(3, Math.floor(t / 0.2));
    P.r(0, 0, 24, 16, C.batu[0]); for (let y = 4; y < 11; y += 3) for (let x = 4 + (y % 2) * 3; x < 20; x += 6) P.r(x, y, 4, 1, C.batu[1]); // dinding batu perigi
    P.r(4, 11, 16, 5, C.air[1]); P.r(4, 11, 16, 1, C.air[2]); P.r(4, 14, 16, 2, C.air[0]);
    layer(P, 24, 16, (L) => {
      L.r(1, 1, 3, 15, C.kayu[1]); L.r(1, 1, 1, 15, C.kayu[2]); L.r(3, 1, 1, 15, C.kayu[0]);
      L.r(20, 1, 3, 15, C.kayu[1]); L.r(20, 1, 1, 15, C.kayu[2]); L.r(22, 1, 1, 15, C.kayu[0]);
      L.r(4, 1, 16, 2, C.kayu[1]); L.r(4, 1, 16, 1, C.kayu[2]);
    });
    const end = 12 - up; // hujung tali (atas timba); jalur gelap 3 piksel yang tadi di bawah air
    for (let y = 3; y < end; y++) P.p(12, y, y >= end - 3 ? C.getah[1] : C.gading[y % 2 ? 1 : 0]);
    P.p(11, end - 2, C.getah[2]);
    layer(P, 24, 16, (L) => { L.r(10, end, 5, 3, C.kayu[1]); L.r(10, end, 5, 1, C.kayu[2]); L.r(10, end + 2, 5, 1, C.kayu[0]); L.r(12, end - 1, 1, 1, C.besi[1]); });
    if (up === 3 && Math.floor(t * 4) % 2) P.p(13, 12, C.air[2]); // titis
  },
  // serpihan kayu 7x4 di atas batu: lengkung cerah dan dua takuk
  serpih(P) {
    P.r(0, 0, 11, 8, C.batu[0]); P.r(0, 6, 11, 2, C.batu[1]); P.p(1, 1, C.batu[1]); P.p(9, 2, C.batu[1]);
    layer(P, 11, 8, (L) => grid(L, 2, 2, ['.bbbbb.', 'bLLbbbb', 'LbbLLbb', 'dd.d.dd'], { b: C.kayu[1], L: C.kayu[2], d: C.kayu[0] }));
  },
  // torehan dua alur dan mata pahat bertakuk: pahat meluncur dan sejajar sendiri
  pahat(P, t) {
    const u = Math.min(1, t / 0.8), dx = Math.round((1 - u) * 7);
    P.r(0, 0, 24, 16, '#2a2230');
    layer(P, 24, 16, (L) => grid(L, 1, 3, [
      'bbbLLbbbbbbb',
      'bbLbbLbbLLbb',
      'bLbbbbLLbbLb',
      'bbbbbbbbdddd',
      'bbbbbbbbbbbb',
      'bbbbbbbbbbbb',
      'bbbbbbbbdddd',
      'bbbbbbbbbbbb',
      'kkkkkkkkkkkk',
    ], { b: C.kayu[1], L: C.kayu[2], d: C.kayu[0], k: C.kayu[0] }));
    layer(P, 24, 16, (L) => grid(L, 12 + dx, 4, [
      '.SSSkkkkk',
      '.sssbbbbb',
      'ssssbbbbb',
      '.sssbbbbb',
      '.sssbbbbb',
      'ssssbbbbb',
      '.dddkkkkk',
    ], { S: C.besi[2], s: C.besi[1], d: C.besi[0], b: C.kayu[1], k: C.kayu[0] }));
    if (u >= 1 && Math.floor(t * 3) % 2) { P.p(13, 5, C.emas[2]); P.p(13, 10, C.emas[2]); }
  },
  // guni gading dua jalur manggis, satu benang putus; cebisan pembalut bertemu tepi koyak yang bergerigi
  guni(P, t) {
    const u = Math.min(1, t / 0.7), dx = Math.round((1 - u) * 6), ext = [12, 11, 11, 12, 12, 11, 12, 11, 11, 12, 11, 12];
    const col = (y) => (y === 3 || y === 8 ? C.manggis[2] : y === 4 || y === 9 ? C.manggis[1] : y === 0 ? C.gading[2] : y === 11 ? C.gading[0] : C.gading[1]);
    P.r(0, 0, 24, 16, '#2a2230');
    layer(P, 24, 16, (L) => {
      for (let y = 0; y < 12; y++) for (let x = 1; x <= ext[y]; x++) L.p(x, 2 + y, col(y));
      if (u < 1) { L.p(ext[6] + 1, 8, C.gading[2]); L.p(ext[6] + 2, 9, C.gading[2]); } // benang putus
    });
    layer(P, 24, 16, (L) => { for (let y = 1; y < 11; y++) for (let x = ext[y] + 1 + dx; x <= 20 + dx; x++) L.p(x, 2 + y, col(y)); });
    if (u >= 1 && Math.floor(t * 3) % 2) { P.p(13, 0, C.emas[2]); P.p(13, 15, C.emas[2]); }
  },
  // bubu di bawah titi: mulut menghadap hulu (kiri), simpul dan daun tertarik ke hulu, pancang senget
  bubu(P) {
    P.r(0, 0, 24, 16, C.air[1]); for (let y = 2; y < 16; y += 4) for (let x = (y * 3) % 7; x < 24; x += 7) P.r(x, y, 3, 1, C.air[2]); P.r(0, 14, 24, 2, C.air[0]);
    layer(P, 24, 16, (L) => grid(L, 0, 3, [
      '....................k...',
      '....................kk..',
      '....bbbbbbbbbbbbbbb..k..',
      '...bbBBBBgBBBBgBBBBb.k..',
      'GG.b..bbbgbbbbgbbbbbtkk.',
      'gtttt.bbbgbbbbgbbbbbt.k.',
      'G..b..bbbgbbbbgbbbbb..k.',
      '...bbdddddgddddgdddd..kk',
      '....bbbbbbbbbbbbbbb....k',
    ], { b: C.buluh[1], B: C.buluh[2], d: C.buluh[0], g: C.getah[1], G: C.daun[2], t: C.gading[1], k: C.kayu[1] }));
  },
  // cincin mengetuk kayu: 0, 0.24 dan 0.52 saat, geseran panjang hingga 1.05 saat; ulang tanpa bunyi
  ketuk(P, t) {
    const c = t % 2.2, tap = (s) => c >= s && c < s + 0.1, scrape = c >= 0.52 && c < 1.05, down = tap(0) || tap(0.24) || scrape;
    const sx = scrape ? Math.round(((c - 0.52) / 0.53) * 6) : c >= 1.05 ? 6 : 0, hx = (c < 0.24 ? 3 : c < 0.52 ? 6 : 9) + sx, hy = down ? 6 : 3;
    P.r(0, 0, 24, 16, C.air[0]); P.r(0, 0, 24, 1, C.air[1]);
    layer(P, 24, 16, (L) => { L.r(0, 11, 24, 5, C.kayu[1]); L.r(0, 11, 24, 1, C.kayu[2]); L.r(0, 15, 24, 1, C.kayu[0]); });
    // rentak: dua titik dan satu garis, menyala ikut masa (nampak walau tanpa bunyi)
    const lit = (s) => (c >= s ? C.emas[2] : C.besi[0]);
    P.r(1, 1, 2, 2, lit(0)); P.r(4, 1, 2, 2, lit(0.24)); P.r(7, 1, 6, 2, C.besi[0]); P.r(7, 1, c >= 0.52 ? Math.min(6, 1 + Math.round(((c - 0.52) / 0.53) * 5)) : 0, 2, C.emas[2]);
    // kesan pada kayu: dua pendek, satu panjang
    if (c >= 0.02) P.p(3, 11, C.emas[2]);
    if (c >= 0.26) P.p(6, 11, C.emas[2]);
    if (c >= 0.54) P.r(9, 11, sx + 1, 1, C.emas[2]);
    layer(P, 24, 16, (L) => {
      L.r(hx + 4, hy, 24 - hx - 4, 3, C.baju2[1]); L.r(hx + 4, hy, 24 - hx - 4, 1, C.baju2[2]);
      grid(L, hx, hy, ['.kkkk', 'kkKkk', 'kkkkk', 'r.kk.', 'r....'], { k: C.kulit2[1], K: C.kulit2[2], r: C.emas[1] });
      L.p(hx, hy + 4, C.emas[2]);
    });
    if (tap(0) || tap(0.24)) { const x = tap(0) ? 3 : 6; P.p(x - 1, 9, C.emas[2]); P.p(x + 1, 9, C.emas[2]); }
    if (scrape) for (let i = 0; i < 3; i++) P.p(hx - 1 - i, 10 - (i % 2), C.besi[2]);
  },
  // tangan bercincin menyambar pergelangan Pewaris
  pegang(P, t) {
    const u = Math.min(1, t / 0.35), dx = Math.round((1 - u) * 5), dy = -Math.round((1 - u) * 4);
    P.r(0, 0, 24, 16, C.air[0]); P.r(0, 13, 24, 3, C.kayu[1]); P.r(0, 13, 24, 1, C.kayu[2]);
    layer(P, 24, 16, (L) => grid(L, 0, 8, [
      'bbbbbbbkkkkkk...',
      'BBBBBBBkKKKkkkk.',
      'bbbbbbbkkkkkkk..',
      'dddddddkkkkk....',
    ], { b: C.baju[1], B: C.baju[2], d: C.baju[0], k: C.kulit[1], K: C.kulit[2] }));
    layer(P, 24, 16, (L) => grid(L, 7 + dx, 1 + dy, [
      '.........cccccc',
      '........cccccCc',
      '.......cccccCcc',
      '.....ccccccCcc.',
      '...kkkkkcccc...',
      '..kkKkkkk......',
      '..kkkkkkk......',
      u >= 1 ? '..k.k.k.k......' : '..kkkkkkk......',
      u >= 1 ? '..k.k.k.k......' : '...............',
      u >= 1 ? '..k.r.k.k......' : '...............',
      u >= 1 ? '...kkkkk.......' : '...............',
    ], { c: C.baju2[1], C: C.baju2[2], k: C.kulit2[1], K: C.kulit2[2], r: C.emas[1] }));
    if (u < 1) P.p(10 + dx, 8 + dy, C.emas[1]); // cincin semasa menyambar
  },
};
// ---- Bab 3 ----
Object.assign(ART, {
  // surat atuk dalam petak kering: lipatan gading bertulisan, satu tepi koyak (muka surat tercabut), sampul bertali
  surat(P) {
    planks(P, 24, 16, false); P.r(0, 12, 24, 4, C.kayu[0]);
    layer(P, 24, 16, (L) => {
      L.r(2, 2, 12, 11, C.gading[1]); L.r(2, 2, 12, 1, C.gading[2]); L.r(2, 12, 12, 1, C.gading[0]);
      for (const y of [4, 6, 8, 10]) L.r(4, y, y === 10 ? 5 : 8, 1, C.getah[1]); // tulisan atuk
      for (let y = 2; y < 13; y += 2) L.p(13, y, C.kayu[1]); // tepi koyak
      L.r(15, 5, 7, 8, C.gading[0]); L.r(15, 5, 7, 1, C.gading[1]); L.r(18, 5, 1, 8, C.buluh[0]); // sampul bertali
    });
  },
  // buku timbang: dua halaman, garis tutup dan cap penutup; satu baris dakwat melintas cap selepas ditutup
  buku(P, t) {
    planks(P, 24, 16, true);
    layer(P, 24, 16, (L) => {
      L.r(1, 2, 22, 12, C.gading[1]); L.r(11, 2, 2, 12, C.gading[0]); L.r(1, 2, 22, 1, C.gading[2]);
      for (const y of [4, 6, 8]) { L.r(3, y, 6, 1, C.getah[2]); L.r(14, y, 6, 1, C.getah[2]); }
      L.r(14, 9, 7, 1, C.getah[1]); // garis tutup
      L.r(16, 10, 5, 3, C.manggis[1]); L.r(16, 10, 5, 1, C.manggis[2]); // cap penutup
    });
    if (t > 0.6) { const on = Math.floor(t * 3) % 2; P.r(14, 11, 8, 1, on ? C.emas[1] : C.getah[0]); } // baris tambahan melintas cap
  },
  // simpul sumpah pada gandar: ketat, hujung tegang menurun ke bawah batas
  simpul(P) {
    P.r(0, 0, 24, 16, C.daun[0]); P.r(0, 11, 24, 5, C.kayu[0]);
    layer(P, 24, 16, (L) => {
      L.r(0, 4, 24, 3, C.kayu[1]); L.r(0, 4, 24, 1, C.kayu[2]); // gandar
      L.r(9, 3, 6, 5, C.buluh[1]); L.r(9, 3, 6, 1, C.buluh[2]); L.r(11, 5, 2, 1, C.buluh[0]); // gumpal ketat
      for (let i = 0; i < 7; i++) L.r(14 + i, 8 + i, 2, 1, C.buluh[1]); // hujung tegang
    });
  },
  // simpul rawatan Nek: gelung longgar, hujung bebas di luar
  simpul_rawat(P) {
    P.r(0, 0, 24, 16, C.daun[0]); P.r(0, 11, 24, 5, C.kayu[0]);
    layer(P, 24, 16, (L) => {
      L.r(0, 4, 24, 3, C.kayu[1]); L.r(0, 4, 24, 1, C.kayu[2]);
      L.r(7, 2, 10, 1, C.buluh[1]); L.r(7, 8, 10, 1, C.buluh[1]); L.r(7, 2, 1, 7, C.buluh[1]); L.r(16, 2, 1, 7, C.buluh[1]); // gelung longgar
      L.r(17, 8, 5, 1, C.buluh[2]); L.r(21, 9, 1, 3, C.buluh[1]); // hujung luar
    });
  },
});
// ---- Bab 4 ----
// nombor dagu 3x5 (1-7), dibaca dari atas ke bawah
const DIGIT = { 1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], 2: ['xx.', '..x', '.x.', 'x..', 'xxx'], 3: ['xx.', '..x', '.x.', '..x', 'xx.'], 4: ['x.x', 'x.x', 'xxx', '..x', '..x'],
  5: ['xxx', 'x..', 'xx.', '..x', 'xx.'], 6: ['.xx', 'x..', 'xx.', 'x.x', '.x.'], 7: ['xxx', '..x', '.x.', '.x.', '.x.'] };
// topeng persembahan ikut nombor dagu: warna dan satu ciri (sama dengan label pilihan di rak)
const TOPENG = { 1: ['emas', 'senyum'], 2: ['getah', 'kening'], 3: ['gading', 'misai'], 4: ['air', 'bulat'], 5: ['manggis', 'taring'], 6: ['daun', 'tanduk'] };
function topeng(L, x, y, n) {
  const [c, ciri] = TOPENG[n], k = C[c];
  grid(L, x, y, ['.bbb.', 'bBbbb', 'bebeb', 'bbbbb', 'bdddb', '.ddd.'], { b: k[1], B: k[2], d: k[0], e: OUT });
  if (ciri === 'senyum') { L.p(x + 1, y + 4, OUT); L.p(x + 3, y + 4, OUT); L.p(x + 2, y + 5, OUT); }
  if (ciri === 'kening') L.r(x, y + 1, 5, 1, C.getah[0]);
  if (ciri === 'misai') { L.r(x, y + 4, 2, 1, C.getah[1]); L.r(x + 3, y + 4, 2, 1, C.getah[1]); }
  if (ciri === 'bulat') { L.r(x, y + 1, 2, 2, C.gading[2]); L.r(x + 3, y + 1, 2, 2, C.gading[2]); L.p(x + 1, y + 2, OUT); L.p(x + 4, y + 2, OUT); }
  if (ciri === 'taring') { L.p(x + 1, y + 5, C.gading[2]); L.p(x + 3, y + 5, C.gading[2]); }
  if (ciri === 'tanduk') { L.p(x, y - 1, C.buluh[2]); L.p(x + 4, y - 1, C.buluh[2]); }
}
// keping pelan 10x10: garis biru masuk dari tepi kiri (baris 4) dan berakhir di perigi; diputar 0/90/180/270
const KEPING_A = ['gggggggggg', 'gggggggggg', 'jjgggggggg', 'jjBBBBBBBB', 'jjgggggggB', 'gggggggggB', 'gggggggggB', 'gggggggggg', 'gggggggggg', 'gggggggggg'];
const KEPING_B = ['gggggggggg', 'gggggggggg', 'gggggggggg', 'BBBBBBgggg', 'gggggBgggg', 'gggggBBBgg', 'gggggggBgg', 'ggggggpppg', 'ggggggpBpg', 'ggggggpppg'];
const putar = (rows, q) => { let r = rows; for (let i = 0; i < q; i++) r = r[0].split('').map((_, x) => r.map((row) => row[x]).reverse().join('')); return r; };
const pelan = (q) => (P, t) => {
  P.r(0, 0, 24, 16, C.kayu[0]); for (let y = 2; y < 16; y += 4) P.r(0, y, 24, 1, C.kayu[1]); // dinding papan bilik acuan
  const map = { g: C.gading[1], B: C.baju[2], j: C.kayu[2], p: C.batu[1] };
  layer(P, 24, 16, (L) => { grid(L, 1, 3, KEPING_A, map); for (let y = 3; y < 13; y += 2) L.p(10, y, C.gading[0]); }); // tepi koyak kanan
  const dx = q ? 1 : 0, ok = q === 0 && t > 0.4;
  layer(P, 24, 16, (L) => { grid(L, 11 + dx, 3, putar(KEPING_B, q), map); for (let y = 4; y < 13; y += 2) L.p(11 + dx, y, C.gading[0]); });
  if (ok && Math.floor(t * 3) % 2) { P.p(11, 6, C.emas[2]); P.p(10, 6, C.emas[2]); } // garis bersambung berkilau
};
Object.assign(ART, {
  // cincin sisik terbelah dua: separuh di atas papan pentas, separuh lagi hanyut di air pintu
  cincin(P, t) {
    P.r(0, 0, 14, 16, C.kayu[1]); for (let y = 0; y < 16; y += 5) { P.r(0, y, 14, 1, C.kayu[0]); P.r(0, y + 1, 14, 1, C.kayu[2]); }
    P.r(14, 0, 10, 16, C.air[1]); for (let y = 3; y < 16; y += 4) P.r(15 + (y % 3), y, 4, 1, C.air[2]);
    layer(P, 24, 16, (L) => grid(L, 2, 4, ['..eee...', '.eEsEe..', 'eE....e.', 'es......', 'eE....e.', '.eEsEe..', '..eee...'], { e: C.emas[1], E: C.emas[2], s: C.emas[0] }));
    const bob = Math.round(Math.sin(t * 2.4)), drift = Math.min(3, Math.floor(t * 1.5));
    layer(P, 24, 16, (L) => grid(L, 16 + drift, 5 + bob, ['ee..', '.Ee.', '..e.', '.se.', 'ee..'], { e: C.emas[1], E: C.emas[2], s: C.emas[0] }));
  },
  pelan_180: pelan(2), pelan_270: pelan(3), pelan_cantum: pelan(0),
  // rak enam ruang (atas) dan longgok topeng berangka di dagu (bawah). Argumen = bilangan yang sudah tersusun.
  rak(P, t, arg) {
    const n = Math.max(0, Math.min(6, arg | 0));
    planks(P, 40, 24, false); P.r(0, 11, 40, 13, C.kayu[0]); P.r(0, 11, 40, 1, C.kayu[1]);
    layer(P, 40, 24, (L) => { L.r(1, 1, 38, 9, C.kayu[2]); for (let i = 0; i < 6; i++) L.r(3 + i * 6, 2, 5, 7, C.kayu[0]); });
    layer(P, 40, 24, (L) => { for (let i = 0; i < n; i++) topeng(L, 3 + i * 6, 2, i + 1); });
    const sisa = [3, 5, 1, 6, 4, 2].filter((k) => k > n); // longgok ikut susunan pilihan
    layer(P, 40, 24, (L) => sisa.forEach((k, i) => { const x = 2 + i * 6; topeng(L, x, 13, k); grid(L, x + 1, 19, DIGIT[k], { x: C.gading[2] }); }));
    if (n === 6 && Math.floor(t * 2) % 2) P.r(37, 3, 1, 5, C.emas[2]); // ruang ketujuh kosong
  },
});
// ---- Bab 5 ----
DIGIT[0] = ['xxx', 'x.x', 'x.x', 'x.x', 'xxx']; DIGIT[8] = ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'];
C.lumpur = ['#4e3a32', '#6a5040', '#7d6048']; C.guaair = ['#18334c', '#285b73', '#609ca6'];
// separuh cincin sisik 8x15 (kanan = dari jeriji, angka 7; kiri = yang disimpan Pewaris, angka 0); satu sisik di
// hujung atas setiap muka patahan, jadi bersambung merentasi rekahan bila dicantum
const separuh = (kanan) => Array.from({ length: 15 }, (_, j) => Array.from({ length: 8 }, (_, i) => {
  const dx = kanan ? i + 0.5 : i - 7.5, dy = j - 7, r = Math.hypot(dx, dy), d = DIGIT[kanan ? 7 : 0], u = kanan ? i - 1 : i - 4, v = j - 5;
  if (r >= 4.4 && r <= 7.4) return (kanan ? i === 0 : i === 7) && j <= 1 ? 's' : dy < -3 ? 'E' : dy > 4 ? 'S' : 'e';
  return u >= 0 && u < 3 && v >= 0 && v < 5 && d[v][u] === 'x' ? 'd' : '.';
}).join(''));
const CINCIN_KIRI = separuh(false), CINCIN_KANAN = separuh(true);
const cincin2 = (q) => (P, t) => {
  P.r(0, 0, 24, 16, C.buluh[0]); for (let y = 1; y < 16; y += 3) for (let x = (y % 2) * 2; x < 24; x += 4) P.r(x, y, 2, 1, C.buluh[1]); // dulang anyaman
  const map = { e: C.emas[1], E: C.emas[2], S: C.emas[0], s: C.emas[2], d: C.emas[0] };
  layer(P, 24, 16, (L) => grid(L, 3, 1, CINCIN_KIRI, map));
  const rows = putar(CINCIN_KANAN, q), ok = q === 0 && t > 0.4;
  layer(P, 24, 16, (L) => grid(L, q ? (q === 3 ? 12 : 13) : 11, q === 3 ? 5 : 1, rows, { ...map, s: ok && Math.floor(t * 3) % 2 ? '#fff3d6' : C.emas[2] }));
};
Object.assign(ART, {
  cincin_180: cincin2(2), cincin_270: cincin2(3), cincin_cantum: cincin2(0),
  // daftar tambang: halaman kiri bertulis, kanan dua baris serahan cincin 07 dan 08
  daftar(P, t) {
    P.r(0, 0, 24, 16, C.kayu[0]);
    layer(P, 24, 16, (L) => { L.r(1, 1, 11, 14, C.gading[1]); L.r(12, 1, 11, 14, C.gading[1]); L.r(11, 1, 2, 14, C.gading[0]); for (let y = 3; y < 14; y += 2) L.r(3, y, 7, 1, C.baju[1]); });
    layer(P, 24, 16, (L) => {
      [[0, 7, 2], [0, 8, 9]].forEach(([a, c, y]) => { grid(L, 14, y, DIGIT[a], { x: C.baju[0] }); grid(L, 18, y, DIGIT[c], { x: C.baju[0] }); });
      if (Math.floor(t * 2) % 2) L.r(13, 7, 9, 1, C.emas[1]); // garis bawah pada 07
    });
  },
  // dua jejak di lumpur: kasut basah (tumit bulat) lurus ke gua, selipar bertakuk menindihnya dan membelok ke loceng
  jejak(P) {
    P.r(0, 0, 24, 16, C.lumpur[1]); for (let i = 0; i < 18; i++) P.p((i * 7) % 24, (i * 5) % 16, i % 2 ? C.lumpur[2] : C.lumpur[0]);
    layer(P, 24, 16, (L) => { for (let i = 0; i < 4; i++) { const x = 5 + (i % 2) * 3, y = 12 - i * 4; L.r(x, y, 2, 3, C.lumpur[0]); L.r(x, y - 1, 2, 1, C.getah[1]); } });
    layer(P, 24, 16, (L) => { for (let i = 0; i < 4; i++) { const x = 6 + (i % 2) * 3 + Math.max(0, i - 1) * 4, y = 11 - i * 3; L.r(x, y, 3, 2, C.getah[1]); L.p(x + 1, y + 1, C.gading[0]); } });
    P.r(20, 1, 2, 6, C.kayu[1]); P.r(19, 5, 4, 2, C.emas[1]); // kaki loceng
  },
  // palang dan batu takuk: argumen dua digit "n m" (aras palang, tanda batu)
  aras(P, t, arg = '00') {
    const n = +arg[0] || 0, m = +arg[1] || 0;
    P.r(0, 0, 24, 16, C.guaair[0]); P.r(0, 13, 24, 3, C.guaair[1]);
    layer(P, 24, 16, (L) => { L.r(2, 1, 7, 14, C.batu[1]); for (let k = 0; k < m; k++) L.r(3, 11 - k * 3, 5, 1, C.gading[2]); }); // batu takuk
    layer(P, 24, 16, (L) => { L.r(13, 1, 1, 14, C.kayu[0]); L.r(20, 1, 1, 14, C.kayu[0]); for (let k = 0; k < 4; k++) L.p(21, 13 - k * 3, k <= n ? C.gading[2] : C.batu[0]); L.r(12, 12 - n * 3, 10, 2, n === m && Math.floor(t * 3) % 2 ? C.emas[2] : C.kayu[2]); });
  },
});
// ---- Bab 6 ---- sisipan 48x32: saiz fizikal sama dengan 24x16, piksel separuh (SIZE di bawah)
C.hujan = ['#232332', '#3c3c50', '#5e5e78']; C.rambut = ['#2e282e', '#342826', '#4c444c']; C.tali = ['#8f7553', '#c9ad7f', '#e8d4a8'];
C.kuning = ['#b0843a', '#e8be5c', '#f8dc8c']; // baju kuning pendayung
const BASAH = C.guaair[2]; // kilau air pada kain hujan yang basah
// tona ikut cahaya dunia dari kiri atas; nx, ny = kedudukan dalam bentuk (-1..1)
const tona = (ramp, nx, ny) => { const d = -0.6 * nx - 0.8 * ny; return d > 0.42 ? ramp[2] : d < -0.3 ? ramp[0] : ramp[1]; };
// bujur berlorek; isi(x, y, nx, ny) boleh pulangkan false (kosong), true (tona biasa) atau warna lain
const bujur = (L, cx, cy, rx, ry, ramp, isi) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    if (nx * nx + ny * ny > 1) continue;
    const c = isi ? isi(x, y, nx, ny) : true;
    if (c) L.p(x, y, c === true ? tona(ramp, nx, ny) : c);
  }
};
// titik garis lurus dan lingkaran untuk ukiran
const garis = (...pts) => { const o = []; for (let k = 0; k + 3 < pts.length; k += 2) { const [x0, y0, x1, y1] = pts.slice(k, k + 4), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) o.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]); } return o; };
const gelang = (cx, cy, rx, ry) => { const o = []; for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (Math.abs(Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) - 1) < 0.62 / ry) o.push([x, y]); return o; };
const lingkar = (cx, cy, r, w = 0.62) => { const o = []; for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - r) < w) o.push([x, y]); return o; };
// kepala anak panah di hujung (x, y) menghala (dx, dy)
const panah = (x, y, dx, dy) => { const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, o = [[x, y]]; for (const s of [1, -1]) for (let i = 1; i <= 2; i++) o.push([Math.round(x - (ux - s * uy) * i * 0.75), Math.round(y - (uy + s * ux) * i * 0.75)]); return o; };
// ukiran pada batu/kayu: alur gelap, tepi kanan bawah alur kena cahaya
const ukir = (P, pts, ramp = C.batu) => { const s = new Set(pts.map(([x, y]) => `${x},${y}`)); for (const [x, y] of pts) if (!s.has(`${x + 1},${y + 1}`)) P.p(x + 1, y + 1, ramp[2]); for (const [x, y] of pts) P.p(x, y, ramp[0]); };
// tanda mata air seperti pada batu perigi: cakera batu, gelang biru tua, pusat biru dengan kilau kiri atas
const tanda = (L, cx, cy, R, redup = false) => bujur(L, cx, cy, R, R, C.batu, (x, y, nx, ny) => {
  const d = Math.hypot(nx, ny) * R;
  if (d < R * 0.4) return !redup && Math.hypot(x + 0.5 - (cx - R * 0.15), y + 0.5 - (cy - R * 0.15)) < 0.8 ? C.guaair[2] : C.guaair[1];
  return Math.abs(d - R * 0.68) < 0.72 ? C.guaair[0] : true;
});
const BUSUK = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0; // hingar tetap ikut piksel

// topeng ombak: gading, lengkung ombak nila di dahi, lubang mata, lengkung biru di pipi (sama seperti sprite topeng_ombak)
const topengOmbak = (L, cx, cy, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  for (let y = Math.floor(cy - 9); y <= cy + 9; y++) for (let x = Math.floor(cx - 9); x <= cx + 9; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, lx = c * dx + s * dy, ly = -s * dx + c * dy;
    if ((lx / 6.4) ** 2 + (ly / 7.8) ** 2 > 1) continue;
    const w = Math.sin(lx * 1.1) * 1.2, ombak1 = Math.abs(ly - (-4.4 + w)) < 0.95, ombak2 = Math.abs(ly - (3.4 + w)) < 0.95; // dua ombak selari
    const mata = ly > -2.2 && ly < 0 && Math.abs(Math.abs(lx) - 2.5) < 1.25;
    L.p(x, y, mata ? OUT : ombak1 ? C.baju[1] : ombak2 ? C.baju2[1] : tona(C.gading, dx / 6.4, dy / 7.8));
  }
};
// Waris Tambang dada ke atas di gua: kain hujan bertampal putih di bahu kiri, kolar baju kuning pendayung,
// rambut pendek gelap. buka = tudung basah jatuh ke belakang dan wajah terbuka; jika tidak, tudung menutup kepala.
function waris6(P, t, buka, sungai) {
  P.r(0, 0, 48, 32, C.guaair[0]);
  for (let i = 0; i < 5; i++) P.r((i * 17 + 5) % 46, (i * 7 + 3) % 22, 1, 2, C.guaair[1]); // titis pada dinding gua
  if (sungai) { P.r(0, 22, 48, 10, C.guaair[1]); for (let i = 0; i < 6; i++) P.r((i * 19 + Math.floor(t * 6)) % 46, 23 + ((i * 5) % 8), 3, 1, C.guaair[2]); } // air sungai di selekoh
  else { P.r(0, 28, 48, 4, C.batu[0]); P.r(0, 28, 48, 1, C.batu[1]); }
  layer(P, 48, 32, (L) => {
    bujur(L, 21, 35, 17, 11, C.hujan, (x, y) => (y === 30 && x % 5 === 2 ? C.hujan[0] : true));
    L.r(7, 26, 6, 4, C.gading[1]); L.r(7, 26, 6, 1, C.gading[2]); L.r(7, 27, 1, 3, C.gading[2]); L.r(12, 27, 1, 3, C.gading[0]); L.r(8, 29, 4, 1, C.gading[0]); // tampalan putih bahu
    L.p(9, 26, C.gading[0]); L.p(11, 28, C.gading[0]); // jahitan
    L.p(30, 27, BASAH);
    if (buka) { // tudung jatuh, bergulung di belakang tengkuk
      bujur(L, 21, 23.5, 11, 4.2, C.hujan, (x, y) => (y === 24 && x > 12 && x < 30 && x % 3 ? C.hujan[0] : true));
      L.p(14, 21, BASAH); L.p(15, 21, BASAH); L.p(29, 22, BASAH);
    } else { bujur(L, 21, 12.5, 10.5, 12, C.hujan); L.p(14, 3, BASAH); L.p(13, 4, BASAH); L.p(12, 8, BASAH); } // tudung menutup kepala
  });
  for (let k = 0; k < 2; k++) { const y = 26 + ((t * 7 + k * 3) % 6); if (buka) P.p(k ? 31 : 11, Math.floor(y), BASAH); } // titis dari tudung
  layer(P, 48, 32, (L) => { // leher dan kolar baju kuning dalam bukaan kain hujan
    L.r(18, 18, 7, 6, C.kulit[1]); L.r(22, 18, 3, 6, C.kulit[0]); L.r(18, 18, 7, 1, C.kulit[0]);
    for (let j = 0; j < 5; j++) { const h = 5 - j, y = 23 + j; L.r(21 - h, y, 2 * h + 1, 1, C.kuning[1]); L.p(21 - h, y, C.kuning[2]); L.p(21 + h, y, C.kuning[0]); if (h > 2) L.r(23 - h, y, 2 * h - 3, 1, j < 2 ? C.kulit[0] : C.kuning[0]); }
  });
  if (!buka) { layer(P, 48, 32, (L) => { bujur(L, 21, 12.5, 7.4, 8.6, null, () => C.hujan[0]); topengOmbak(L, 21, 12.6); }); return; }
  layer(P, 48, 32, (L) => { // kepala: rambut pendek, kening turun ke tengah, mulut terkatup rapat
    L.r(12, 12, 1, 3, C.kulit[1]); L.p(12, 12, C.kulit[2]); L.r(29, 12, 1, 3, C.kulit[0]); // telinga
    bujur(L, 21, 12, 7.5, 8.8, C.kulit, (x, y, nx, ny) => {
      const tepi = Math.abs(x + 0.5 - 21) > 5.2 ? 11 : 8;
      return y < tepi - (x % 3 === 0 ? 1 : 0) ? tona(C.rambut, nx, ny) : true;
    });
    L.p(17, 5, BASAH); L.p(18, 4, BASAH); // rambut basah
    for (const [x, y] of [[16, 10], [17, 10], [18, 11], [19, 11], [23, 11], [24, 11], [25, 10], [26, 10]]) L.p(x, y, C.rambut[0]); // kening tegang
    L.p(21, 10, C.kulit[0]); L.p(21, 11, C.kulit[0]); // kerut antara kening
    L.p(16, 12, C.gading[2]); L.p(17, 12, OUT); L.p(18, 12, OUT); L.p(23, 12, OUT); L.p(24, 12, OUT); L.p(25, 12, C.gading[1]); // mata memandang ke kiri
    for (const x of [17, 18, 24, 25]) L.p(x, 13, C.kulit[0]); // lingkar penat bawah mata
    L.p(20, 13, C.kulit[2]); L.p(20, 14, C.kulit[2]); L.p(22, 14, C.kulit[0]); L.p(22, 15, C.kulit[0]); L.p(20, 16, C.kulit2[0]); L.p(22, 16, C.kulit2[0]); // hidung
    L.r(19, 18, 5, 1, C.kulit2[0]); L.p(18, 19, C.kulit[0]); L.p(24, 19, C.kulit[0]); // mulut rapat, hujung turun
  });
}
// surat lipat atuk (dakwat nila): tuil dengan dua batang anak panah yang terputus di tepi koyak.
// cantum: lipatan diletak pada ukiran bibir perigi, kepala panah ke gua (bawah) dan naik ke perigi (atas).
const lipat = (cantum) => (P, t) => {
  P.r(0, 0, 48, 32, C.batu[1]); P.r(0, 30, 48, 2, C.batu[0]);
  for (let i = 0; i < 26; i++) { const x = BUSUK(i, 3) % 48, y = BUSUK(i, 7) % 32; P.p(x, y, i % 2 ? C.batu[0] : C.batu[2]); }
  if (cantum) {
    const tebal = (pts) => [...pts, ...pts.map(([x, y]) => [x, y + 1])];
    ukir(P, tebal([...garis(25, 12, 31, 12, 38, 7), ...panah(39, 6, 1, -1)]));
    ukir(P, tebal([...garis(25, 20, 31, 20, 38, 25), ...panah(39, 26, 1, 1)]));
    ukir(P, [...garis(41, 5, 41, 9, 47, 9), ...lingkar(44, 4.5, 2.6, 0.5).filter(([, y]) => y < 6)]); // perigi kecil
    ukir(P, garis(41, 31, 41, 26, 43, 24, 46, 24));
    P.r(42, 26, 5, 6, C.batu[0]); P.r(43, 25, 3, 1, C.batu[0]); // mulut gua
  }
  layer(P, 48, 32, (L) => {
    L.r(3, 3, 22, 26, C.gading[1]); L.r(3, 3, 22, 1, C.gading[2]); L.r(3, 3, 1, 26, C.gading[2]); L.r(3, 28, 22, 1, C.gading[0]);
    for (let y = 3; y < 29; y++) { const e = BUSUK(1, y) % 3; L.r(25, y, e - 1 > 0 ? 1 : 0, 1, C.gading[1]); if (e === 0) L.p(24, y, C.gading[0]); } // tepi koyak
    L.r(13, 4, 1, 24, C.gading[0]); L.r(14, 4, 1, 24, C.gading[2]); L.r(4, 15, 20, 1, C.gading[0]); // kesan lipatan
    const ink = C.baju[1];
    L.r(6, 24, 7, 2, ink); L.r(9, 9, 1, 15, ink); L.r(8, 6, 3, 3, ink); L.p(9, 7, C.gading[1]); // tuil: tiang, tombol, tapak
    for (const [x, y] of garis(10, 16, 15, 16, 18, 12, 25, 12)) L.p(x, y, ink);
    for (const [x, y] of garis(15, 16, 18, 20, 25, 20)) L.p(x, y, ink);
    L.p(10, 21, ink); L.p(11, 21, ink); L.p(11, 22, ink); // pemberat
  });
  if (cantum && t > 0.4 && Math.floor(t * 3) % 2) for (const y of [12, 20]) { P.p(24, y, C.emas[2]); P.p(25, y, C.emas[2]); }
};
Object.assign(ART, {
  // ukiran atuk di dinding perut bukit: enam garis hari dan matahari ketujuh, perigi, sampan dengan tiga tali bersimpul
  // masuk ke batu, tanda mata air pada batu itu dan air merembes di bawahnya
  ukiran(P, t) {
    P.r(0, 0, 48, 32, C.batu[1]);
    for (let i = 0; i < 40; i++) { const x = BUSUK(i, 11) % 48, y = BUSUK(i, 5) % 32; P.p(x, y, i % 3 ? C.batu[0] : C.batu[2]); }
    P.r(0, 30, 48, 2, C.batu[0]);
    const pts = [];
    for (let i = 0; i < 6; i++) pts.push(...garis(3 + i * 2, 3, 3 + i * 2, 7));
    pts.push(...lingkar(18, 5, 2), ...garis(18, 1, 18, 1, 21, 2, 21, 2, 22, 5, 22, 5)); // matahari hari ketujuh
    pts.push(...gelang(11, 15, 6, 2.2), ...garis(5, 16, 5, 24, 17, 24, 17, 16), ...gelang(11, 24, 6, 2.2).filter(([, y]) => y > 24)); // perigi: bibir bujur dan dinding
    pts.push(...garis(8, 19, 14, 19).filter(([x]) => x % 2)); // susunan batu perigi
    pts.push(...garis(19, 9, 14, 14)); // bayang sampai ke bibir perigi
    pts.push(...garis(23, 5, 26, 8, 40, 8, 43, 5), ...garis(23, 5, 43, 5)); // sampan
    pts.push(...garis(31, 1, 33, 5)); // dayung
    for (const [x0, x1] of [[28, 30], [33, 33], [38, 36]]) pts.push(...garis(x0, 9, Math.round((x0 + x1) / 2), 15, x1, 20), ...lingkar(Math.round((x0 + x1) / 2) + 0.5, 15.5, 1.2, 0.5)); // tiga tali bersimpul
    pts.push(...garis(25, 21, 41, 21, 41, 29, 25, 29, 25, 21)); // batu
    ukir(P, pts);
    layer(P, 48, 32, (L) => tanda(L, 33, 25.5, 3.4));
    const k = Math.floor(t * 2.5) % 4;
    P.r(30, 30, 7, 1, C.guaair[1]); P.r(31, 31, 5, 1, C.guaair[0]); P.p(31 + k, 30, C.guaair[2]); // air merembes
  },
  lipat: lipat(false), lipat_cantum: lipat(true),
  muka_topeng(P, t) { waris6(P, t, false); },
  // topeng terlepas: wajah sebenar Waris Tambang; topeng jatuh berpusing ke lantai (0.5 s).
  // arg 'selekoh': wajah yang Din nampak dari tebing semasa sampan membelok (tiada topeng, air di belakang)
  muka_waris(P, t, arg) {
    if (arg === 'selekoh') return waris6(P, t, true, true);
    const u = Math.min(1, t / 0.5), x = 21 + 19 * u, y = 12.6 + 12.4 * u * u, a = -0.45 * u;
    waris6(P, t, true);
    if (u === 1) P.r(34, 30, 13, 1, C.hujan[0]); // bayang topeng di lantai
    layer(P, 48, 32, (L) => topengOmbak(L, x, y, a));
  },
  // tangan berlengan kain hujan menekan cap emas ke tanda mata air; air di salur kekal beku
  cap_tekan(P, t) {
    const d = t < 0.4 ? -3 : 0;
    P.r(0, 0, 48, 32, C.batu[0]); for (let i = 0; i < 30; i++) P.p(BUSUK(i, 2) % 48, BUSUK(i, 9) % 32, C.batu[1]);
    P.r(36, 0, 12, 32, C.guaair[1]); P.r(36, 0, 1, 32, C.guaair[0]); for (let y = 3; y < 32; y += 5) P.r(39, y, 6, 1, C.guaair[2]); // salur: garis beku
    layer(P, 48, 32, (L) => tanda(L, 21, 18, 11, true));
    layer(P, 48, 32, (L) => {
      CAP.forEach((row, j) => [...row].forEach((ch, i) => {
        const luar = (j === 0 && i >= 7) || (j === 1 && i === 9);
        if (ch === 'L') L.p(16 + i, 14 + j + d, j === 0 || i === 0 ? C.emas[2] : j === 7 || i === 9 ? C.emas[0] : C.emas[1]);
        else if (!luar) L.p(16 + i, 14 + j + d, C.emas[0]);
      }));
    });
    layer(P, 48, 32, (L) => {
      for (let i = 0; i < 4; i++) bujur(L, 3 + i * 2.6, 2 + i * 2.6 + d, 4, 3.4, C.hujan);
      bujur(L, 14, 14 + d, 3.6, 3.2, C.kulit);
      for (let k = 0; k < 3; k++) { L.r(15, 12 + k * 2 + d, 4, 1, C.kulit[1]); L.p(18, 12 + k * 2 + d, C.kulit[0]); } // jari di tepi cap
      L.r(13, 17 + d, 3, 1, C.kulit[0]);
    });
    if (!d && Math.floor(t * 4) % 2) P.p(25, 15, C.gading[2]);
  },
  // selepas kredit: papan terbalik berukir peta dua tanda mata air. Tanda pertama (perigi) jelas; jari menyapu
  // lumpur dari tanda kedua yang sama rupanya.
  mata_air(P, t) {
    planks(P, 48, 32, false);
    for (const [x, y] of [[2, 3], [45, 3], [2, 28], [45, 28]]) { P.p(x, y, C.besi[1]); P.p(x + 1, y + 1, C.besi[0]); } // paku
    ukir(P, garis(17, 13, 20, 15, 23, 15, 27, 17, 29, 19).filter((_, i) => i % 3 !== 2), C.kayu); // laluan bertitik
    ukir(P, [...lingkar(11, 11, 6.6, 0.5), ...lingkar(35, 19, 6.6, 0.5)], C.kayu); // alur bulat tempat tanda
    layer(P, 48, 32, (L) => { tanda(L, 11, 11, 5.6); tanda(L, 35, 19, 5.6); });
    const u = Math.min(1, Math.max(0, (t - 0.6) / 3.4)), sapu = 24 + Math.round(u * 21);
    for (let y = 9; y < 30; y++) for (let x = 24; x < 47; x++) {
      const nx = (x + 0.5 - 35) / 10.5, ny = (y + 0.5 - 19) / 9, r = nx * nx + ny * ny + (BUSUK(x, y) % 7) * 0.03;
      if (r > 1) continue;
      if (x >= sapu) P.p(x, y, BUSUK(x, y) % 11 === 0 ? C.lumpur[2] : tona(C.lumpur, nx, ny));
      else if (r > 0.82 && BUSUK(y, x) % 3 === 0) P.p(x, y, C.lumpur[0]); // calit di tepi
    }
    if (u > 0 && t < 4.6) layer(P, 48, 32, (L) => { // lengan kain hujan dari bawah kanan, telunjuk di hujung sapuan
      const fx = sapu, fy = 18 + Math.round(Math.sin(t * 9) * 2) + (u === 1 ? Math.round((t - 4) * 20) : 0);
      for (let i = 0; i < 5; i++) bujur(L, fx + 3 + i * 1.6, fy + 4 + i * 2.6, 3.2, 3, C.hujan);
      bujur(L, fx + 2, fy + 1.5, 2.6, 2.2, C.kulit); L.r(fx - 1, fy, 3, 1, C.kulit[1]); L.p(fx - 1, fy, C.lumpur[0]);
    });
    if (u === 1 && Math.floor(t * 3) % 2) P.p(33, 17, C.gading[2]);
  },
});
const SIZE = { serpih: [11, 8], rak: [40, 24] };
for (const n of ['ukiran', 'lipat', 'lipat_cantum', 'muka_topeng', 'muka_waris', 'cap_tekan', 'mata_air']) SIZE[n] = [48, 32];
// sisipan berpasangan dengan label tetap
const SET = {
  dua_simpul: [['simpul_rawat', 'Rawatan'], ['simpul', 'Sumpah']],
  dua_cap: [['cap', 'Peti'], ['bekas', 'Bekas']],
  bubu: [['bubu', null, ['Hulu', 'Hilir']]],
};

export class Sisipan {
  constructor() { this.name = null; this.t = 0; }
  set(name) { if (name !== this.name) { this.name = name; this.t = 0; } }
  update(dt) { if (this.name) this.t += dt; }

  // Lukis pada kanvas output (piksel peranti), skala integer. Utamakan ruang di atas subjek (tengah skrin: hero
  // atau fokus adegan) supaya peti/papan/sampan kekal nampak; elak panel HUD dan butang Langkau. Kalau ruang
  // terlalu sempit, letak di atas kotak dialog.
  draw(view) {
    document.body.classList.toggle('sisipan', !!this.name);
    if (!this.name) return;
    const o = view.out, W = view.canvas.width, H = view.canvas.height, dpr = view.dpr || window.devicePixelRatio || 1; // view.dpr: dihadkan pada Kualiti Rendah
    const parts = SET[this.name] || [[this.name]], sizes = parts.map(([n]) => SIZE[n.split(':')[0]] || [24, 16]); // nama:arg (contoh rak:3)
    const box = document.getElementById('dialog'), skip = document.getElementById('langkauadegan');
    const dtop = (box && !box.hidden ? layar.kotak(skip && !skip.hidden ? skip : box).top * dpr : H * 0.75);
    const blocks = [...document.querySelectorAll('.stats, .quest, .corner, #boss:not([hidden])')].map((e) => layar.kotak(e)).filter((r) => r.width).map((r) => [r.left * dpr, r.right * dpr, r.bottom * dpr]);
    const pad = Math.round(12 * dpr), label = parts.some(([, c, sd]) => c || sd) ? Math.round(20 * dpr) : 0, gap = Math.round(18 * dpr), b = Math.round(3 * dpr);
    const wide = sizes.reduce((n, [w]) => n + w, 0), tall = Math.max(...sizes.map(([, h]) => h)), most = Math.round(Math.min(24, (14 * 24) / Math.max(...sizes.map(([w]) => w))) * dpr);
    const subject = (view.last?.[1] ?? 0) + Math.round(view.low.height * 0.56) * view.scale - 36 * view.scale; // atas kepala hero
    // skala terbesar yang muat dalam jalur [lo, hi] (mendatar) antara halangan atas dan `bottom`; `at` = sisi yang dirapatkan
    const span = (k) => wide * k + gap * (parts.length - 1) + b * 4;
    const fit = (bottom, lo = pad, hi = W - pad, at = 'tengah') => {
      for (let k = most; k >= 3; k--) {
        const w = span(k), x0 = at === 'kiri' ? hi - w : at === 'kanan' ? lo : (W - w) / 2, x1 = x0 + w;
        const top = Math.max(pad, ...blocks.filter(([l, r]) => r > x0 && l < x1).map(([, , btm]) => btm + pad));
        if (w <= hi - lo && bottom - label - tall * k - b * 2 >= top) return { k, x0, top };
      }
      return null;
    };
    const kOf = (f) => (f ? f.k : 0), low = dtop - pad, floor = Math.max(6, kOf(fit(low)) * 0.6);
    let bottom = subject - pad, f = fit(bottom), x;
    if (kOf(f) < floor) { // tiada ruang atas kepala: cuba sebelah hero (tidak menutup badan/kaki), baru atas kotak dialog
      const clear = Math.round(18 * view.scale), mid = W / 2;
      const sides = [fit(low, pad, mid - clear, 'kiri'), fit(low, mid + clear, W - pad, 'kanan')].filter(Boolean).sort((a, c) => c.k - a.k);
      if (sides[0] && sides[0].k >= floor) {
        f = sides[0];
        const want = subject + Math.round(20 * view.scale) + Math.round((label + tall * f.k) / 2); // tengah inset sejajar badan hero
        bottom = Math.max(f.top + label + tall * f.k + b * 2, Math.min(low, want));
      } else { bottom = low; f = fit(bottom) || { k: 3, x0: (W - span(3)) / 2 }; }
    }
    const k = f.k;
    x = Math.round(f.x0 + b * 2);
    const y = Math.round(bottom - label - b * 2 - tall * k);
    o.imageSmoothingEnabled = false; o.textAlign = 'center'; o.textBaseline = 'alphabetic';
    o.font = `700 ${Math.round(14 * dpr)}px ui-monospace, Consolas, monospace`;
    this.box = [x - b * 2, y - b * 2, wide * k + gap * (parts.length - 1) + b * 4, tall * k + b * 4 + label]; // untuk ujian
    for (let i = 0; i < parts.length; i++) {
      const [n, cap, sides] = parts[i], [w, h] = sizes[i], P = painter(w, h);
      const [base, arg] = n.split(':'); ART[base](P, this.t, arg);
      const X = x, Y = y + (tall - h) * k, e = Math.ceil(dpr);
      o.fillStyle = '#1e1828'; o.fillRect(X - b * 2, Y - b * 2, w * k + b * 4, h * k + b * 4);
      o.fillStyle = '#f7ecd2'; o.fillRect(X - b, Y - b, w * k + b * 2, h * k + b * 2);
      o.fillStyle = OUT; o.fillRect(X - e, Y - e, w * k + e * 2, h * k + e * 2);
      o.drawImage(P.c, X, Y, w * k, h * k);
      const txt = (str, tx) => { o.lineWidth = 4 * dpr; o.strokeStyle = '#1e1828'; o.strokeText(str, tx, Y + h * k + b * 2 + label - 4 * dpr); o.fillStyle = '#f7ecd2'; o.fillText(str, tx, Y + h * k + b * 2 + label - 4 * dpr); };
      if (cap) txt(cap, X + (w * k) / 2);
      if (sides) { txt(sides[0], X + Math.round(w * k * 0.15)); txt(sides[1], X + Math.round(w * k * 0.85)); }
      x += w * k + gap;
    }
  }
}

// ikon di atas NPC/titik (dalam kanvas seni rendah): simpul gading = tawaran, penunjuk gading = misi sampingan disemat
export function ikon(g, kind, X, Y) {
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  if (kind === 'tawaran') { // simpul 7x7
    px(-3, 0, 7, 7, OUT); px(-4, 1, 9, 5, OUT); px(-2, -1, 5, 9, OUT);
    px(-3, 1, 2, 2, C.gading[1]); px(0, 1, 2, 2, C.gading[1]); px(-3, 4, 2, 2, C.gading[1]); px(0, 4, 2, 2, C.gading[1]);
    px(-1, 3, 1, 1, C.gading[0]); px(-3, 1, 1, 1, C.gading[2]); px(0, 1, 1, 1, C.gading[2]);
    return;
  }
  // penunjuk: berlian kecil ke bawah
  px(-3, 0, 7, 5, OUT); px(-2, 5, 5, 2, OUT); px(-1, 7, 3, 2, OUT);
  px(-2, 1, 5, 3, C.gading[1]); px(-1, 4, 3, 2, C.gading[1]); px(0, 6, 1, 2, C.gading[0]); px(-2, 1, 2, 1, C.gading[2]);
}
