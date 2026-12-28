// Ujian bunyi: semua fail dimuat, setiap bunyi yang dipanggil game ada fail, varian dan beza nada, langkah kaki ikut
// jubin, suasana ikut kawasan, sandaran prosedur bila fail gagal, tetapan kekuatan berasingan disimpan.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_bunyi.js')).run()
export async function run() {
  const R = window.__rpg, g = R.game, out = [], ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const A = await import('/js/audio.js'), { BANK } = await import('/js/bunyi.js'), { sedia } = await import('/tools/bot.js');
  sedia(R);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  A.unlock();
  for (let i = 0; i < 80 && !R.audio().siap; i++) await wait(100);
  let st = R.audio();
  ok(st.siap, `belum siap dimuat: ${st.dimuat}/${Object.keys(BANK).length}`);
  ok(st.gagal.length === 0, `fail gagal: ${st.gagal}`);

  // 1. setiap nama bunyi yang dipanggil game ada dalam BANK (atau sengaja prosedur sahaja)
  const src = await (await fetch('/js/main.js')).text(), names = new Set();
  for (const m of src.matchAll(/play\(([^;]*?)\)(?:;|\s*\}|,)/g)) for (const q of m[1].matchAll(/'([a-z_]+)'/g)) names.add(q[1]);
  for (const m of src.matchAll(/\[('swing'[^\]]*)\]\.includes\(ev\)\) play\(ev\)/g)) for (const q of m[1].matchAll(/'([a-z_]+)'/g)) names.add(q[1]);
  const bal = await (await fetch('/data/balance.json')).json(), kh = await (await fetch('/data/kampung.json')).json(), sk = await (await fetch('/data/skills.json')).json();
  Object.values(bal.enemies).forEach((e) => e.serang?.bunyi && names.add(e.serang.bunyi));
  JSON.stringify(kh).replace(/"bunyi":\s*"([a-z_]+)"/g, (_, n) => names.add(n));
  sk.forEach((s) => names.add(s.id));
  JSON.stringify(await (await fetch('/data/story.json')).json()).replace(/"bunyi":\s*"([a-z_]+)"/g, (_, n) => names.add(n)); // bunyi ikut baris dialog
  ['raung', 'buaya', 'sekam', 'tali', 'titis', 'riak', 'ketuk', 'langkah_rumput', 'langkah_tanah', 'langkah_batu', 'langkah_kayu', 'langkah_lumpur'].forEach((n) => names.add(n)); // pembukaan, adegan titi, langkah
  for (const n of ['coin', 'bunyi', 'ev', 'chest', 'tikus_padi']) names.delete(n); // jenis peristiwa atau musuh, bukan nama bunyi
  const tiada = [...names].filter((n) => !BANK[n]);
  ok(!tiada.length, `bunyi dipanggil tanpa fail: ${tiada}`);
  ok(names.size >= 50, `hanya ${names.size} bunyi dijumpai dalam main.js/data`);

  // 2. varian: tidak berulang berturut-turut, beza nada dalam had, kekuatan tidak melebihi v
  for (const n of ['hit', 'swing', 'langkah_rumput', 'salak']) {
    const seen = new Set(); let prev = -1, rep = 0;
    for (let i = 0; i < 60; i++) {
      const p = A.pilih(n); seen.add(p.i); if (p.i === prev) rep++; prev = p.i;
      const lim = 2 ** ((BANK[n].p ?? 0.5) / 12);
      ok(p.rate <= lim + 1e-9 && p.rate >= 1 / lim - 1e-9, `${n}: nada ${p.rate} di luar ${lim}`);
      ok(p.gain <= (BANK[n].v ?? 1) + 1e-9, `${n}: kekuatan ${p.gain} > v`);
    }
    ok(seen.size === BANK[n].n, `${n}: hanya ${seen.size}/${BANK[n].n} varian dipakai`);
    ok(rep === 0, `${n}: varian sama berturut-turut ${rep}x`);
  }

  // 3. langkah kaki ikut jubin
  const T = { '.': 'langkah_rumput', ',': 'langkah_tanah', s: 'langkah_tanah', '#': 'langkah_batu', '=': 'langkah_kayu', g: 'langkah_rumput', d: 'langkah_lumpur', p: 'langkah_lumpur', h: 'langkah_lumpur', b: 'langkah_tanah', x: 'langkah_rumput', j: 'langkah_kayu', X: 'langkah_kayu' };
  for (const [k, n] of Object.entries(T)) { await wait(130); A.langkah(k); const a = R.audio().akhir.at(-1); ok(a?.name === n && a.dari === 'fail', `jubin ${k}: ${JSON.stringify(a)} bukan ${n}`); }
  // langkah sebenar semasa berjalan di rumput Kampung
  g.reset(); g.enter('kampung', 224, 536); R.game.enemies = [];
  const before = R.audio().akhir.length; let n0 = 0;
  for (let i = 0; i < 90; i++) { R.input.stick = [1, 0]; R.tick(1 / 60); await wait(0); }
  R.input.stick = [0, 0]; R.tick(1 / 60);
  n0 = R.audio().akhir.filter((a) => a.name.startsWith('langkah_')).length;
  ok(n0 >= 2 || before === 30, `berjalan 1.5 s: ${n0} langkah`);

  // 4. suasana ikut kawasan (Kampung, Paya, Sarang Buaya)
  const kaw = async (map, x, y) => { if (g.mapId !== map) g.enter(map, x, y); Object.assign(g.player, { x, y }); R.tick(1 / 60); await wait(50); return R.audio().suasana; };
  ok(await kaw('kampung', 224, 536) === 'kampung', `kampung: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 80) === 'paya', `paya: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 600) === 'sarang', `sarang: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 120) === 'paya', `keluar sarang: ${R.audio().suasana}`);
  ok(await kaw('bendang', 392, 680) === 'bendang', `bendang: ${R.audio().suasana}`);
  ok(await kaw('bendang', 384, 200) === 'jelapang', `jelapang: ${R.audio().suasana}`);
  ok(await kaw('jeti', 392, 680) === 'jeti_tali', `jeti: ${R.audio().suasana}`);
  ok(await kaw('kampung', 240, 696) === 'kampung', `pulang: ${R.audio().suasana}`);

  // 5. sandaran: fail gagal dimuat -> bunyi prosedur lama; suasana gagal -> suasana prosedur
  A.lupakan('hit'); await wait(60); A.play('hit'); ok(R.audio().akhir.at(-1)?.dari === 'prosedur', `hit tanpa fail: ${JSON.stringify(R.audio().akhir.at(-1))}`);
  await A.muatSemula('hit'); await wait(60); A.play('hit'); ok(R.audio().akhir.at(-1)?.dari === 'fail', 'hit tidak kembali ke fail');
  A.lupakan('amb_paya'); await kaw('paya', 384, 80); ok(R.audio().suasana === 'paya', `suasana paya sandaran: ${R.audio().suasana}`);
  await A.muatSemula('amb_paya'); A.suasana('paya', true); await kaw('kampung', 240, 696);

  // 6. tetapan: tiga kekuatan berasingan, disimpan
  const v0 = A.volume();
  ok(['muzik', 'sfx', 'suasana'].every((k) => typeof v0[k] === 'number'), `tetapan: ${JSON.stringify(v0)}`);
  A.setVolume('suasana', 0.3); A.setVolume('sfx', 0.55);
  const saved = JSON.parse(localStorage.getItem('pusaka-tetapan'));
  ok(saved.suasana === 0.3 && saved.sfx === 0.55 && saved.muzik === v0.muzik, `disimpan: ${JSON.stringify(saved)}`);
  ok(document.getElementById('vsuasana'), 'tiada slider Suasana dalam Tetapan');
  A.setVolume('suasana', v0.suasana); A.setVolume('sfx', v0.sfx);

  st = R.audio();
  return out.length ? out.join('\n') : `ok: ${Object.keys(BANK).length} bunyi dimuat, ${names.size} nama dipanggil game semua ada fail, varian/nada, ${Object.keys(T).length} jubin + ${n0} langkah berjalan, suasana kampung/paya/sarang/bendang/jelapang/jeti, sandaran prosedur, 3 tetapan disimpan`;
}
