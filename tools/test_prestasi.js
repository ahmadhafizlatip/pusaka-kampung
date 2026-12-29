// Ujian prestasi: atlas sama piksel dengan PNG sumber, sudut dibakar malas tetapi akhirnya tepat, Tetapan Kualiti
// (Auto turun ke Rendah bila FPS rendah, Tinggi = rupa asal), suasana dan lagu dimuat ikut kawasan dan dilepaskan,
// cache misi.current(), kilauan air sama seperti imbasan penuh, dan pembetulan gegar PR #5 kekal.
// Penanda aras (masa muat, FPS, memori): python tools/prestasi.py. Bingkai beku lama lawan baharu: --banding.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_prestasi.js')).run()
import { prep, upto, frames } from './test_bab12.js';

export async function run() {
  const R = window.__rpg, { game: g, view } = R, out = [], ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); }, info = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  performance.setResourceTimingBufferSize(20000); // atlas di bawah memuat ~300 PNG; lalai 250 entri akan membuang rekod lagu
  const S = await import('/js/stacks.js'), { kualiti } = await import('/js/kualiti.js'), A = await import('/js/audio.js'), { layar } = await import('/js/layar.js');

  // 1. atlas: setiap gambar sama piksel dengan PNG sendiri; setiap sprite dan rupa ada dalam atlas
  const meta = await (await fetch('/assets/atlas.json')).json(), names = Object.keys(meta.gambar);
  const sheets = await Promise.all(meta.lembar.map(async (f) => { const im = new Image(); im.src = `/assets/${f}`; await im.decode(); return im; }));
  const read = (im, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(im, -x, -y); return x2.getImageData(0, 0, w, h).data; };
  let beza = [];
  await Promise.all(names.map(async (n) => {
    const [sh, x, y, w, h] = meta.gambar[n], im = new Image(); im.src = `/assets/${n}`; await im.decode();
    if (im.width !== w || im.height !== h) return beza.push(`${n} saiz`);
    const a = read(sheets[sh], x, y, w, h), b = read(im, 0, 0, w, h);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return beza.push(n);
  }));
  ok(!beza.length, `atlas lapuk (jalankan python tools/atlas.py): ${beza.slice(0, 8)}`);
  const spr = Object.assign({}, ...await Promise.all(['sprites', 'bab12', 'bab3', 'bab4', 'bab5', 'bab6'].map(async (n) => (await fetch(`/assets/sprites/${n}.json`)).json())));
  const tiada = Object.keys(spr).filter((n) => !meta.gambar[`sprites/${n}.png`]);
  ok(!tiada.length, `sprite tiada dalam atlas (jalankan python tools/atlas.py): ${tiada.slice(0, 8)}`);
  ok(meta.lembar.length <= 4, `atlas ${meta.lembar.length} lembaran`);
  const px = await S.pixels('sprites/house_red.png'), st0 = R.stacks.house_red;
  ok(px.width === st0.w * st0.h && px.data.every((v, i) => v === st0.px[i]), 'pixels() house_red tidak sama dengan Stack');

  // 2. sudut dibakar malas: sudut baharu dipinjam dari sudut terdekat bila had bakar serta-merta habis, kemudian tepat
  const st = R.stacks.palm, L = S.OPEN, Q = Math.PI * 2 / S.ANGLES;
  for (const k of Object.keys(st.frames)) delete st.frames[k];
  st.any = []; st.asked = new Set(); st.urg = new Set(); st.warmed = 0;
  const f0 = st.frame(0, L); // tiada langsung: dibakar serta-merta
  ok(f0 === st.frames[L], 'sudut pertama tidak dibakar serta-merta');
  S.giliran.spent = 1e9; // had bakar serta-merta bingkai ini sudah habis
  const f1 = st.frame(2 * Q, L);
  ok(f1 === f0 || f1 === st.frames[2 * 9 + L], `sudut 2: ${f1 === f0 ? 'pinjam' : 'tepat'}`);
  for (let i = 0; i < 400 && !st.frames[2 * 9 + L]; i++) R.tick(1 / 60);
  ok(st.frames[2 * 9 + L] && st.frame(2 * Q, L) === st.frames[2 * 9 + L], 'sudut 2 tidak pernah dibakar tepat');
  const nx = st.nx; ok(nx === st.nx && nx.length === st.w * st.l * st.h * 3, 'normal tidak disimpan');

  // 3. Kualiti: Tinggi = piksel peranti penuh dan zarah penuh; Rendah = dihadkan, separuh zarah; Auto turun bila FPS rendah
  const asal = kualiti.pilihan, dpr = window.devicePixelRatio || 1;
  kualiti.pilih('tinggi'); ok(view.dpr === dpr && view.canvas.width === Math.floor(layar.lebar * dpr), `Tinggi: dpr ${view.dpr} kanvas ${view.canvas.width}`);
  const seni = [view.low.width, view.low.height, view.scale];
  view.parts = []; view.burst(0, 0, '#fff', 10); ok(view.parts.length === 10, `Tinggi zarah ${view.parts.length}`);
  kualiti.pilih('rendah'); ok(view.dpr <= 1.5 && view.dpr <= dpr, `Rendah: dpr ${view.dpr}`);
  // pandangan dunia sama: kanvas seni Rendah sama saiz dengan Tinggi (beza bundar 1 piksel), skala keluaran integer
  ok(Math.abs(view.low.width - seni[0]) <= 1 && Math.abs(view.low.height - seni[1]) <= 1 && Number.isInteger(view.scale) && view.scale <= seni[2], `Rendah: kanvas seni ${view.low.width}x${view.low.height} skala ${view.scale}, Tinggi ${seni}`);
  view.parts = []; view.burst(0, 0, '#fff', 10); ok(view.parts.length === 5, `Rendah zarah ${view.parts.length}`);
  ok(document.querySelector('#kualiti [data-kualiti=rendah]').getAttribute('aria-checked') === 'true', 'butang Rendah tidak ditanda');
  document.querySelector('#kualiti [data-kualiti=tinggi]').click(); ok(kualiti.pilihan === 'tinggi' && localStorage.getItem('pusaka-kualiti') === 'tinggi', 'butang Tinggi tidak disimpan');
  kualiti.pilih('auto'); ok(kualiti.aktif === 'tinggi', 'Auto tidak bermula Tinggi');
  let t = 1000; for (let i = 0; i < 400; i++) { kualiti.pantau(true, t); t += 16.7; } ok(kualiti.aktif === 'tinggi', 'Auto turun pada 60 FPS');
  for (let i = 0; i < 400; i++) { kualiti.pantau(true, t); t += 40; }
  ok(kualiti.aktif === 'rendah' && view.dpr <= 1.5, `Auto tidak turun pada 25 FPS (${kualiti.aktif})`);
  ok(/Kualiti Rendah/.test(document.getElementById('toast').textContent), 'tiada toast bila Auto turun');
  kualiti.pilih('auto'); t = 1000; for (let i = 0; i < 400; i++) { kualiti.pantau(i % 50 !== 0, t); t += 40; } // jeda (dialog, tukar peta) mula semula kiraan
  ok(kualiti.aktif === 'tinggi', 'Auto turun walaupun kiraan sentiasa terputus');
  kualiti.pilih(asal);

  // 4. kilauan air: senarai jubin sama dengan imbasan penuh peta
  for (const map of ['kampung', 'paya', 'bendang', 'balai', 'jeti']) {
    prep({ map, done: upto('tamat') }); const G = g.map.ground, scan = [];
    for (let y = 0; y < G.length; y++) for (let x = 0; x < G.length; x++) if ('~wqa'.includes(G[y][x])) scan.push(x, y);
    ok(scan.join() === view.air.filter((_, i) => i % 4 < 2).join(), `${map}: jubin air`);
  }

  // 5. pembetulan gegar PR #5: objek pegun dan tanah bergerak serentak (beza skrin antara objek tetap) pada pecahan kamera
  prep({ map: 'kampung', done: upto('tamat') });
  for (const a of [0, Math.PI / 4, 1.1]) {
    view.cam.a = a; const ref = [];
    for (let k = 0; k < 24; k++) {
      view.cam.x = 300 + k * 0.37; view.cam.y = 400 + k * 0.29;
      const [gx, gy] = view.project(0, 0), p = g.objects.slice(0, 6).map((o) => view.project(o.x, o.y)).map(([x, y]) => [Math.round(x) - gx, Math.round(y) - gy]);
      ok(Number.isInteger(gx) && Number.isInteger(gy), `asal tanah bukan piksel penuh: ${gx},${gy}`);
      ref.push(JSON.stringify(p));
    }
    ok(new Set(ref).size === 1, `sudut ${a.toFixed(2)}: objek bergegar relatif kepada tanah`);
  }

  // 6. misi.current() disimpan sehingga langkah berubah
  const m = g.misi, c1 = m.current(); ok(m.current() === c1, 'current() dibina semula tanpa perubahan');
  const id = m.main?.step.id; if (id) { g.advance(id, m.main.step.count || 1); ok(m.current() !== c1 && !m.current().some((c) => c.step.id === id), 'current() lapuk selepas langkah selesai'); }

  // 7. bunyi: kesan pendek dimuat awal; suasana ikut kawasan, paling banyak 2 disimpan; lagu dimuat bila diminta
  A.unlock(); for (let i = 0; i < 80 && !R.audio().siap; i++) await wait(100);
  const kaw = async (map, x, y, n) => { if (g.mapId !== map) g.enter(map, x, y); Object.assign(g.player, { x, y }); R.tick(1 / 60); for (let i = 0; i < 60 && R.audio().suasana !== n; i++) { await wait(50); R.tick(1 / 60); } return R.audio().suasana; };
  for (const [map, x, y, n] of [['kampung', 224, 536, 'kampung'], ['paya', 384, 80, 'paya'], ['paya', 384, 600, 'sarang'], ['bendang', 392, 680, 'bendang'], ['jeti', 392, 680, 'jeti_tali'], ['bukit', 392, 680, 'bukit'], ['bukit', 392, 200, 'perigi']]) {
    ok(await kaw(map, x, y, n) === n, `suasana ${n}: ${R.audio().suasana}`);
    ok(R.audio().suasanaDimuat.length <= 2, `suasana disimpan ${R.audio().suasanaDimuat}`);
  }
  info.push(`suasana disimpan [${R.audio().suasanaDimuat}]`);
  const lagu = () => new Set(performance.getEntriesByType('resource').filter((e) => /\/muzik\//.test(e.name)).map((e) => e.name.split('/').pop().split('.')[0].replace(/_[ab]$/, '')));
  const B6 = ['dedah', 'akhir', 'kredit'], muat = lagu(); // perigi: lagu kawasan Perut Bukit, mungkin sudah diminta oleh gelung game di atas
  ok(!['gua', 'kolam', ...B6].some((n) => muat.has(n)), `lagu dimuat sebelum diminta: ${[...muat]}`);
  // lagu Bab 6 (pengakuan, pertarungan akhir, kredit) dimuat turun hanya bila diminta, kemudian berbunyi dari fail
  for (const n of ['perigi', ...B6]) {
    for (let i = 0; i < 100 && !(R.audio().song === n && R.audio().sumberLagu === 'fail'); i++) { A.song(n); await wait(50); }
    ok(lagu().has(n) && R.audio().song === n && R.audio().sumberLagu === 'fail', `lagu ${n} tidak dimuat bila diminta: ${R.audio().song}/${R.audio().sumberLagu}`);
  }
  info.push('lagu Bab 6 bila diminta');
  await kaw('kampung', 240, 696, 'kampung');

  // 8. Bab 6: sprite pertarungan akhir (Waris Tambang, tiang arena, batu hidup) dibakar malas dan akhirnya tepat:
  // selepas beberapa bingkai, melukis semula tidak meminta sudut baharu (tiada sudut pinjaman lagi)
  const c16 = (x) => x * 16 + 8; prep({ map: 'bukit', done: upto('galah_lumpuh'), x: c16(24), y: c16(17) }); view.cam.a = Math.PI / 4;
  for (let i = 0; i < 600 && (S.giliran.urgent.length || R.stacks.palm.queue.length || i < 30); i++) { g.player.hp = g.player.maxHp; R.tick(1 / 60); }
  const kini = view.sprites(g), b6 = kini.filter((o) => /^(waris_tambang|tiang_arena|batu_hidup|tuil_perigi|penahan)/.test(Object.keys(R.stacks).find((k) => R.stacks[k] === o.st) || ''));
  ok(b6.length > 0, 'tiada sprite Bab 6 kelihatan di dasar perigi');
  ok(!S.giliran.urgent.length && !R.stacks.palm.queue.length, `dasar perigi: sudut masih diminta selepas 600 bingkai (${S.giliran.urgent.length}/${R.stacks.palm.queue.length})`);
  prep({ map: 'kampung', done: upto('tamat') });

  return out.length ? out.join('\n') : `ok: atlas ${names.length} gambar ${meta.lembar.length} lembaran, bakar malas + pinjam sudut, Kualiti Tinggi/Rendah/Auto, air, gegar PR #5, current(), ${info.join(', ')}`;
}
