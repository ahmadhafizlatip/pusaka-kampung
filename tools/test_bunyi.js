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
  // suasana dimuat bila kawasan dimasuki (bukan semua semasa mula): tunggu fail siap, paling lama 3 s
  const kaw = async (map, x, y) => { if (g.mapId !== map) g.enter(map, x, y); Object.assign(g.player, { x, y }); R.tick(1 / 60); await wait(50); for (let i = 0; i < 60 && R.audio().suasanaMenunggu; i++) await wait(50); return R.audio().suasana; };
  ok(await kaw('kampung', 224, 536) === 'kampung', `kampung: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 80) === 'paya', `paya: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 600) === 'sarang', `sarang: ${R.audio().suasana}`);
  ok(await kaw('paya', 384, 120) === 'paya', `keluar sarang: ${R.audio().suasana}`);
  ok(await kaw('bendang', 392, 680) === 'bendang', `bendang: ${R.audio().suasana}`);
  ok(await kaw('bendang', 384, 200) === 'jelapang', `jelapang: ${R.audio().suasana}`);
  ok(await kaw('jeti', 392, 680) === 'jeti_tali', `jeti: ${R.audio().suasana}`);
  ok(await kaw('bukit', 392, 680) === 'bukit', `Perut Bukit: ${R.audio().suasana}`);
  ok(await kaw('bukit', 392, 200) === 'perigi', `dasar perigi: ${R.audio().suasana}`);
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

  // 7. muzik: setiap lagu fail dinyahkod dan sama panjang, lagu ikut kawasan, lapis tempur, sandaran prosedur, sting, slot Bab 6
  const { LAGU_FAIL, STING } = await import('/js/lagu.js'), until = async (f, ms = 5000) => { for (let i = 0; i < ms / 50 && !f(); i++) await wait(50); return f(); };
  const lagu = Object.keys(LAGU_FAIL).filter((n) => !LAGU_FAIL[n].kelak);
  for (const n of lagu) {
    const b = await A.muatSemulaLagu(n), d = LAGU_FAIL[n];
    ok(b?.length === d.lapis.length, `lagu ${n}: ${b?.length} lapis dinyahkod`);
    if (b) ok(b.every((x) => Math.abs(x.duration - d.saat) < 0.08 && x.numberOfChannels === 2), `lagu ${n}: tempoh ${b.map((x) => x.duration.toFixed(2))} bukan ${d.saat}`);
  }
  for (const [n, d] of Object.entries(LAGU_FAIL)) if (d.kelak) ok(LAGU_FAIL[d.ganti] && !LAGU_FAIL[d.ganti].kelak && LAGU_FAIL[d.ganti].gelung, `slot ${n}: ganti ${d.ganti} bukan gelung siap`);
  // Bab 6: setiap slot ada lagu sendiri; lapis tempur pada perigi dan akhir; dedah senyap bila topeng jatuh (28-36 s)
  for (const [n, l] of Object.entries({ perigi: 2, akhir: 2, dedah: 1, kredit: 1 })) ok(!LAGU_FAIL[n]?.kelak && LAGU_FAIL[n].lapis.length === l && LAGU_FAIL[n].gelung, `slot Bab 6 ${n}: ${JSON.stringify(LAGU_FAIL[n])}`);
  const puncak = (b, s0, s1) => { let m = 0; for (const x of b.getChannelData(0).subarray(s0 * b.sampleRate, s1 * b.sampleRate)) m = Math.max(m, Math.abs(x)); return m; };
  const dd = (await A.muatSemulaLagu('dedah'))?.[0];
  ok(dd && puncak(dd, 29, 36) < 0.003 && puncak(dd, 38, 45) > 0.05, 'dedah: tiada ruang senyap atau tema tidak kembali');
  // gelung game meminta lagu kawasan setiap 0.5 s: nyahkod dahulu, kemudian cuba semula sehingga lagu ini sempat berbunyi
  const cuba = async (n, dari) => { for (let i = 0; i < 8; i++) { if (dari === 'fail') await A.muatSemulaLagu(n); A.song(n); if (await until(() => R.audio().song === n && R.audio().sumberLagu === dari, 200)) return true; } return false; };
  for (const n of ['perigi', 'dedah', 'akhir', 'kredit']) ok(await cuba(n, 'fail'), `main ${n}: ${R.audio().song}`);
  A.lupakanLagu('akhir'); A.song('kampung'); ok(await cuba('akhir', 'prosedur'), `akhir tanpa fail: ${R.audio().sumberLagu}`);
  await A.muatSemulaLagu('akhir'); A.song('kampung');
  const dengar = async (map, x, y, n) => { await kaw(map, x, y); return until(() => R.audio().song === n && R.audio().sumberLagu === 'fail'); };
  ok(await dengar('kampung', 224, 536, 'kampung'), `lagu kampung: ${JSON.stringify([R.audio().song, R.audio().sumberLagu])}`);
  ok(await dengar('paya', 384, 80, 'paya'), `lagu paya: ${R.audio().song}`);
  ok(await dengar('paya', 384, 600, 'sarang'), `lagu sarang: ${R.audio().song}`);
  ok(await dengar('bendang', 392, 680, 'bendang'), `lagu bendang: ${R.audio().song}`);
  ok(await dengar('bendang', 384, 200, 'jelapang'), `lagu jelapang: ${R.audio().song}`);
  ok(await dengar('balai', 392, 680, 'balai'), `lagu balai: ${R.audio().song}`);
  ok(await dengar('jeti', 392, 680, 'jeti'), `lagu jeti: ${R.audio().song}`);
  ok(await dengar('jeti', 384, 340, 'gua'), `lagu gua: ${R.audio().song}`);
  ok(await dengar('jeti', 384, 160, 'kolam'), `lagu kolam (Belut Gergasi): ${R.audio().song}`);
  ok(await dengar('kampung', 240, 696, 'kampung'), `lagu pulang: ${R.audio().song}`);
  A.combat(1); ok(R.audio().tempur === 1, 'lapis tempur tidak naik');
  A.combat(0); ok(R.audio().tempur === 1, 'lapis tempur turun serta-merta (patut tunggu tenang)');
  A.combat(2); ok(R.audio().tempur === 2, 'lapis bos tidak naik');
  A.combat(0, true); ok(R.audio().tempur === 0, 'lapis tempur tidak turun bila dipaksa');
  ok(R.audio().stingSiap === Object.keys(STING).length, `sting dimuat ${R.audio().stingSiap}/${Object.keys(STING).length}`);
  A.sting('misi');
  A.lupakanLagu('kampung'); await kaw('paya', 384, 80); await until(() => R.audio().song === 'paya');
  await kaw('kampung', 240, 696); ok(await until(() => R.audio().song === 'kampung' && R.audio().sumberLagu === 'prosedur'), `lagu kampung tanpa fail: ${R.audio().sumberLagu}`);
  await A.muatSemulaLagu('kampung'); await kaw('paya', 384, 80); await until(() => R.audio().song === 'paya');
  ok(await dengar('kampung', 240, 696, 'kampung'), 'lagu kampung tidak kembali ke fail');
  ok(document.getElementById('vmuzik'), 'tiada slider Muzik dalam Tetapan');

  st = R.audio();
  return out.length ? out.join('\n') : `ok: ${Object.keys(BANK).length} bunyi dimuat, ${names.size} nama dipanggil game semua ada fail, varian/nada, ${Object.keys(T).length} jubin + ${n0} langkah berjalan, suasana kampung/paya/sarang/bendang/jelapang/jeti/bukit/perigi, lagu balai/jeti/gua/kolam, sandaran prosedur, 3 tetapan disimpan, ${lagu.length} lagu fail + lapis tempur + sting + sandaran muzik`;
}
