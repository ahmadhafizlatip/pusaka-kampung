// Ujian kawalan sentuh dan landskap: susun atur HUD tanpa pertindihan, sasaran sentuh >= 48 px, kayu bedik terapung
// (zon mati, arah, dasar di bawah ibu jari), Serang ditahan bersama kayu bedik (dua jari), ilmu/Pulih/Elak/Cakap,
// keadaan ditekan, getar, kawalan disembunyikan semasa dialog/panel, panel muat dalam skrin, dan pusingan #layar
// bila telefon dipegang tegak (koordinat sentuhan dipetakan semula). Pada desktop: kawalan sentuh tersembunyi, tiada pusingan.
// Guna: buka http://127.0.0.1:8123 dengan emulasi peranti sentuh (DevTools → Toggle device toolbar, contoh 844x390
// landskap atau 390x844 tegak), mula game, kemudian: (await import('/tools/test_sentuh.js')).run()
// Juga boleh dijalankan pada desktop biasa (bahagian sentuh dilangkau, semakan desktop sahaja).
import { sedia } from './bot.js';
import { layar } from '../js/layar.js';

const R = () => window.__rpg;
const $ = (id) => document.getElementById(id);
const nampak = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
const tindih = (a, b, m = 0) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;

// titik permainan -> titik skrin (songsang layar.titik), supaya PointerEvent tiruan sama dengan sentuhan sebenar
const skrin = (x, y) => (layar.putar ? [innerWidth - y, x] : [x, y]);
function sentuh(el, jenis, x, y, id = 7) {
  const [cx, cy] = skrin(x, y);
  const e = new PointerEvent(jenis, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 7, clientX: cx, clientY: cy });
  el.dispatchEvent(e); return e;
}
const pusat = (el) => { const r = layar.kotak(el); return [r.left + r.width / 2, r.top + r.height / 2]; };

export function run() {
  sedia(R());
  const { game: g, input: I, ui } = R(), out = [], ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const W = layar.lebar, H = layar.tinggi;
  R().tick(1 / 60);

  // 0. pusingan: hanya pada skrin sentuh yang dipegang tegak; ruang permainan sentiasa landskap pada sentuh
  const tf = getComputedStyle($('layar')).transform;
  ok(layar.putar === (layar.sentuh && innerHeight > innerWidth), `putar ${layar.putar} tidak ikut orientasi ${innerWidth}x${innerHeight}`);
  ok(layar.putar ? tf !== 'none' : tf === 'none', `transform #layar: ${tf}`);
  if (layar.sentuh) ok(W >= H, `ruang permainan sentuh bukan landskap: ${W}x${H}`);
  const cv = $('game'); ok(Math.abs(parseFloat(cv.style.width) - W) < 1.5 && Math.abs(parseFloat(cv.style.height) - H) < 1.5, `kanvas ${cv.style.width} x ${cv.style.height} bukan ${W}x${H}`);
  for (const [x, y] of [[10, 20], [W - 5, H / 2]]) { const [a, b] = layar.titik(...skrin(x, y)); ok(Math.abs(a - x) < 0.01 && Math.abs(b - y) < 0.01, `titik(${x},${y}) -> ${a},${b}`); }
  const rq = layar.kotak($('hud').querySelector('.stats')); ok(rq.left < W / 2 && rq.top < H / 2, `stat bukan di kiri atas ruang permainan: ${rq.left},${rq.top}`);

  if (!layar.sentuh) { // desktop: kawalan sentuh tersembunyi, susun atur lama
    ok(!nampak($('pad')) && !nampak(document.querySelector('#touch .btns')), 'kawalan sentuh kelihatan pada desktop');
    ok(getComputedStyle($('skills')).display === 'flex' && getComputedStyle(document.querySelector('.corner')).bottom === '15px' || innerWidth <= 1000, 'HUD desktop berubah');
    ok(document.querySelector('#tetapan .sentuh') && !nampak(document.querySelector('#tetapan .sentuh')), 'butang Getar/Skrin penuh kelihatan pada desktop');
    return out.length ? out.join('\n') : `ok (desktop ${innerWidth}x${innerHeight}): tiada kawalan sentuh, tiada pusingan`;
  }

  // 1. susun atur: semua butang sentuh >= 48 px, dalam skrin, tidak bertindih sesama sendiri atau dengan panel HUD
  const butang = [...document.querySelectorAll('#touch button, #skills button, .corner button')].filter(nampak);
  ok(butang.length >= 13, `hanya ${butang.length} butang sentuh kelihatan`);
  for (const b of butang) {
    const r = layar.kotak(b), n = b.getAttribute('aria-label') || b.textContent.trim() || b.dataset.key;
    ok(r.width >= 47.5 && r.height >= 47.5, `${n}: sasaran ${r.width.toFixed(0)}x${r.height.toFixed(0)} < 48`);
    ok(r.left >= 0 && r.top >= 0 && r.right <= W + 0.5 && r.bottom <= H + 0.5, `${n}: di luar skrin ${r.left.toFixed(0)},${r.top.toFixed(0)}`);
  }
  // bulat: jarak pusat sekurang-kurangnya jumlah jejari (tiada tindihan bentuk)
  const bulat = butang.filter((b) => !b.closest('.corner'));
  for (let i = 0; i < bulat.length; i++) for (let j = i + 1; j < bulat.length; j++) {
    const a = layar.kotak(bulat[i]), b = layar.kotak(bulat[j]), d = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2);
    ok(d >= (a.width + b.width) / 2 + 2, `${bulat[i].textContent.trim() || bulat[i].dataset.key} dan ${bulat[j].textContent.trim() || bulat[j].dataset.key} bertindih (${d.toFixed(0)} px)`);
  }
  const panel = ['.stats', '.quest', '.corner'].map((s) => [s, layar.kotak(document.querySelector(s))]);
  for (const b of bulat) for (const [s, p] of panel) ok(!tindih(layar.kotak(b), p), `${b.textContent.trim() || b.dataset.key} bertindih dengan ${s}`);
  ok(!tindih(panel[0][1], panel[2][1]) && !tindih(panel[1][1], panel[2][1]) && !tindih(panel[0][1], panel[1][1]), 'panel stat, menu dan quest bertindih');
  // kiri: kayu bedik; kanan: Serang, Elak, Cakap, ilmu
  const [sx] = pusat(document.querySelector('[data-key=Space]')), [jx] = pusat($('pad').firstElementChild);
  ok(jx < W * 0.3 && sx > W * 0.75, `kayu bedik ${jx.toFixed(0)} / Serang ${sx.toFixed(0)} bukan di ibu jari kiri/kanan`);
  for (const k of ['KeyK', 'KeyE', 'Digit1', 'Digit2', 'Digit3', 'Digit4']) ok(pusat(document.querySelector(`#touch [data-key=${k}], #skills [data-key=${k}]`))[0] > W * 0.55, `${k} bukan di sebelah kanan`);
  // prompt E (bila dekat NPC) tidak bertindih dengan butang
  const tok = g.npcs.find((n) => n.id === 'tok'); Object.assign(g.player, { x: tok.x, y: tok.y + 16 }); ui.hud();
  ok(nampak($('prompt')), 'prompt E tidak muncul dekat Tok');
  for (const b of bulat) ok(!tindih(layar.kotak(b), layar.kotak($('prompt'))), `prompt bertindih dengan ${b.textContent.trim() || b.dataset.key}`);
  const sel = getComputedStyle($('layar')).getPropertyValue('--sa-b'); ok(sel !== '', 'inset selamat --sa-b tiada');

  // 2. kayu bedik terapung: dasar muncul di bawah ibu jari, zon mati, arah, lepas = berhenti
  const pad = $('pad'), dasar = pad.firstElementChild, z = layar.kotak(pad), m = dasar.offsetWidth / 2;
  ok(m * 2 >= 96, `dasar kayu bedik ${m * 2}px`);
  const tx = z.left + z.width * 0.6, ty = z.top + z.height * 0.5;
  sentuh(pad, 'pointerdown', tx, ty); const [bx, by] = pusat(dasar);
  ok(Math.hypot(bx - tx, by - ty) < 2 && pad.classList.contains('aktif'), `dasar tidak di bawah ibu jari: ${bx.toFixed(0)},${by.toFixed(0)} lawan ${tx.toFixed(0)},${ty.toFixed(0)}`);
  ok(I.stick[0] === 0 && I.stick[1] === 0, `sentuh awal menggerakkan: ${I.stick}`);
  sentuh(pad, 'pointermove', tx + m * 0.1, ty); ok(I.stick[0] === 0, `zon mati: ${I.stick}`);
  sentuh(pad, 'pointermove', tx + m * 2, ty); ok(Math.abs(I.stick[0] - 1) < 1e-6 && Math.abs(I.stick[1]) < 1e-6, `kanan penuh: ${I.stick}`);
  sentuh(pad, 'pointermove', tx, ty - m * 0.59); ok(I.stick[1] < -0.45 && I.stick[1] > -0.55 && I.stick[0] === 0, `separuh atas: ${I.stick}`);
  // ruang dunia: kayu bedik ke atas skrin = ke atas skrin pada sudut kamera semasa
  const a = R().view.cam.a, w = I.world(a), c = Math.cos(a), s = Math.sin(a);
  ok(Math.abs(w.x - I.stick[1] * s) < 1e-6 && Math.abs(w.y - I.stick[1] * c) < 1e-6, `world() ${w.x},${w.y}`);
  // dua jari: tahan Serang sambil bergerak, lepas kayu bedik tidak melepaskan Serang
  const serang = document.querySelector('#touch [data-key=Space]'), [ax, ay] = pusat(serang);
  sentuh(serang, 'pointerdown', ax, ay, 9); ok(I.held && I.world(a).attack && serang.classList.contains('tekan'), 'Serang ditahan tidak menyerang');
  ok(I.stick[1] < -0.45, 'jari kedua mengubah kayu bedik');
  sentuh(pad, 'pointerup', tx, ty); ok(I.stick[0] === 0 && I.stick[1] === 0 && !pad.classList.contains('aktif') && dasar.style.left === '', `lepas kayu bedik: ${I.stick}`);
  ok(I.held, 'lepas kayu bedik melepaskan Serang');
  sentuh(serang, 'pointerup', ax, ay, 9); ok(!I.held && !serang.classList.contains('tekan'), 'lepas Serang');
  // tepi zon: dasar kekal dalam zon
  sentuh(pad, 'pointerdown', z.left + 2, z.bottom - 2); const rb = layar.kotak(dasar);
  ok(rb.left >= z.left - 0.5 && rb.bottom <= z.bottom + 0.5, `dasar keluar zon: ${rb.left},${rb.bottom}`); sentuh(pad, 'pointerup', z.left + 2, z.bottom - 2);
  // permainan sebenar: hero bergerak ke kanan skrin
  Object.assign(g.player, { x: 224, y: 536 }); I.flush(); g.enemies = []; const x0 = g.player.x, y0 = g.player.y; R().view.cam.a = 0;
  sentuh(pad, 'pointerdown', tx, ty); sentuh(pad, 'pointermove', tx + m * 2, ty); for (let i = 0; i < 30; i++) R().tick(1 / 60);
  ok(Math.hypot(g.player.x - x0, g.player.y - y0) > 5, `hero tidak bergerak dengan kayu bedik (${(g.player.x - x0).toFixed(1)},${(g.player.y - y0).toFixed(1)})`);
  sentuh(pad, 'pointerup', tx, ty);

  // 3. butang: ilmu, Pulih, Elak, Cakap, menu; getar pendek bila dibenarkan
  const getar = []; const asal = navigator.vibrate; navigator.vibrate = (ms) => { getar.push(ms); return true; };
  for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyK', 'KeyE', 'KeyQ', 'KeyR']) {
    const b = document.querySelector(`#touch [data-key=${k}], #skills [data-key=${k}]`), [px, py] = pusat(b);
    I.flush(); sentuh(b, 'pointerdown', px, py, 11); ok(I.hit(k) && b.classList.contains('tekan'), `butang ${k}`); sentuh(b, 'pointerup', px, py, 11); ok(!b.classList.contains('tekan'), `${k} kekal ditekan`);
  }
  ok(getar.length === 8 && getar.every((x) => x > 0 && x <= 20), `getar: ${getar}`);
  localStorage.setItem('pusaka-kampung-getar', '0'); getar.length = 0;
  sentuh(serang, 'pointerdown', ax, ay, 12); sentuh(serang, 'pointerup', ax, ay, 12); ok(getar.length === 0, 'getar ditutup tetapi masih bergetar');
  localStorage.removeItem('pusaka-kampung-getar'); navigator.vibrate = asal; I.flush(); I.held = false;
  const sk = document.querySelector('#skills [data-slot="0"]');
  sk.style.setProperty('--cd', '40%'); ok(getComputedStyle(sk, '::before').backgroundImage.includes('conic-gradient'), 'gelang sela ilmu tiada'); sk.style.setProperty('--cd', '0%');
  ok(document.querySelector('.corner [data-key=KeyM]').textContent.startsWith('Peta'), 'butang Peta');

  // 4. dialog dan panel: kawalan disembunyikan; dialog tidak bertindih dengan stat/quest; panel muat dalam skrin
  Object.assign(g.player, { x: tok.x, y: tok.y + 16 }); I.flush(); R().input.pressed.add('KeyE'); R().tick(1 / 60); ok(ui.dialog, 'dialog Tok tidak terbuka');
  ok(!nampak(serang) && !nampak(pad) && !nampak(document.querySelector('#skills [data-slot="0"]')), 'kawalan kelihatan semasa dialog');
  const dg = layar.kotak($('dialog')); ok(dg.bottom <= H && dg.left >= 0 && dg.right <= W, `dialog keluar skrin: ${JSON.stringify(dg)}`);
  for (const [s, p] of panel.slice(0, 2)) ok(!tindih(dg, p), `dialog bertindih dengan ${s}`);
  ui.close(); R().tick(1 / 60);
  for (const [p, tab] of [['bag', null], ['bag', 'semua'], ['bag', 'stat'], ['bag', 'ilmuku'], ['jurnal', null]]) {
    ui.openPanel(p); if (tab) { ui.tab = tab; ui.render(); } const r = layar.kotak($('panel'));
    ok(r.top >= 0 && r.left >= 0 && r.bottom <= H + 0.5 && r.right <= W + 0.5, `panel ${p}/${tab} keluar skrin: ${r.top.toFixed(0)}..${r.bottom.toFixed(0)} / ${H}`);
    const it = $('items'); ok(getComputedStyle(it).overflowY === 'auto', `${p}/${tab}: senarai tidak boleh ditatal`);
    ok(!nampak(serang), `kawalan kelihatan semasa panel ${p}`); ui.closePanel();
  }
  R().peta.open(); R().peta.draw(0); const rp = layar.kotak($('peta')), rc = layar.kotak($('petacv'));
  ok(rp.top >= 0 && rp.bottom <= H + 0.5 && rp.right <= W + 0.5 && rc.height >= 150, `peta: ${rp.top.toFixed(0)}..${rp.bottom.toFixed(0)}, kanvas ${rc.height.toFixed(0)} px`); R().peta.close();
  $('opentetapan').dispatchEvent(new MouseEvent('click', { bubbles: true })); const rt = layar.kotak($('tetapan'));
  ok(nampak(document.querySelector('#tetapan .sentuh')) && rt.bottom <= H + 0.5 && rt.top >= 0, 'Tetapan: butang Getar/Skrin penuh atau saiz');
  $('ttutup').click();

  return out.length ? out.join('\n') : `ok (${layar.putar ? 'tegak, dipusing' : 'landskap'} ${innerWidth}x${innerHeight}, ruang ${W}x${H}): ${butang.length} butang >= 48 px tanpa tindihan, kayu bedik terapung + zon mati, dua jari, getar, dialog/panel/peta muat`;
}
