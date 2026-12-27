// Ujian kelengkapan, stat dan guru: pindahan simpanan v1-v3 ke v4, formula stat, agihan dan susun semula mata,
// pakai/tanggal, syarat guru dan latihan, rupa (cache, sudut, topeng), prestasi tukar pakaian.
// Guna: buka http://127.0.0.1:8123, Sambung atau main baharu, kemudian: (await import('/tools/test_kelengkapan.js')).run()
export async function run() {
  const R = window.__rpg, g = R.game, P = () => g.player, out = [], keep = g.save();
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const old = (v, o = {}) => ({ v, player: { hp: 40, maxHp: 42, atk: 6, level: 3, xp: 4, gold: 40, upgrades: 1, x: 224, y: 536, bag: { parang_lama: 1, kuih: 2, baju_kulit: 1, azimat_darah: 1 },
    equip: { weapon: 'parang_lama', armor: 'baju_kulit', charm: 'azimat_darah' }, ...o }, stage: g.stageOf('raja'), progress: 0, map: 'kampung', taken: [],
    ...(v === 3 && { misi: g.misi.fromStage(g.stageOf('raja'), 0) }) });
  const S = g.bal.stat;

  // 1. simpanan lama: ATK/DEF/HP sama tepat sebelum agihan; mata tertunggak; ilmu ikut tahap lama; slot dipeta
  for (const v of [1, 2, 3]) for (const level of [1, 2, 3, 4, 7, 13]) {
    const s = old(v, { level, atk: 3 + level - 1 + 1, maxHp: 30 + 6 * (level - 1) }), before = { atk: s.player.atk + 0, def: 1, hp: s.player.maxHp + 12 };
    ok(g.load(JSON.parse(JSON.stringify(s))), `v${v} L${level}: gagal muat`);
    const p = P(), tag = `v${v} tahap ${level}`;
    ok(g.atk === before.atk && g.def === before.def && g.maxHp === before.hp, `${tag}: ATK/DEF/HP ${g.atk}/${g.def}/${g.maxHp} != ${before.atk}/${before.def}/${before.hp}`);
    ok(p.mata === Math.min(level, S.untilLevel) - 1, `${tag}: mata ${p.mata}`);
    const want = Object.entries(S.oldSkills).filter(([, lv]) => level >= lv).map(([id]) => id).join();
    ok(p.ilmu.join() === want, `${tag}: ilmu ${p.ilmu} != ${want}`);
    ok(p.equip.senjata === 'parang_lama' && p.equip.baju === 'baju_kulit' && p.equip.azimat === 'azimat_darah', `${tag}: slot lama ${JSON.stringify(p.equip)}`);
    ok(p.equip.kepala === 'tanjak_merah' && p.equip.pinggang === 'sampin_emas' && p.equip.capal === 'capal_kulit', `${tag}: lalai ${JSON.stringify(p.equip)}`);
    ok(['tanjak_merah', 'baju_melayu', 'sampin_emas', 'capal_kulit'].every((id) => p.bag[id] === 1), `${tag}: beg ${JSON.stringify(p.bag)}`);
    ok(STATS().every((k) => p.stat[k] === S.base), `${tag}: stat ${JSON.stringify(p.stat)}`);
    const s4 = g.save(); ok(s4.v === 5, `${tag}: versi ${s4.v}`);
    g.load(JSON.parse(JSON.stringify(s4)));
    ok(P().mata === p.mata && P().ilmu.join() === want && g.atk === before.atk, `${tag}: muat semula v4 memberi mata/ilmu berganda`);
  }
  // v1 dengan keris (peti selesai): +2 ATK lama menjadi keris, senjata kekal wajib
  g.load({ v: 1, player: { hp: 30, maxHp: 30, atk: 7, level: 2, xp: 0, gold: 0, upgrades: 0, x: 224, y: 536, bag: { parang_lama: 1 }, equip: { weapon: 'parang_lama', armor: null, charm: null } }, stage: g.stageOf('pulang'), progress: 0, map: 'kampung', taken: [] });
  ok(P().equip.senjata === 'keris_pusaka' && g.atk === 7 - 2 + 5, `v1 keris: ${P().equip.senjata} atk ${g.atk}`);
  ok(P().equip.baju === 'baju_melayu', `v1 tanpa perisai: baju ${P().equip.baju}`);
  // simpanan baharu tahap tinggi dengan ilmu kosong kekal kosong
  g.reset(); Object.assign(P(), { level: 6 }); const fresh = g.save(); g.load(fresh);
  ok(P().ilmu.length === 0, `v4 tahap 6 ilmu kosong menjadi ${P().ilmu}`);

  // 2. formula stat (lihat README)
  g.reset(); const p = P();
  const base = g.derive();
  ok(base.atk === 3 && base.maxHp === 30 && base.def === 0 && base.dodge === 22 && Math.abs(base.crit - 0.12) < 1e-9 && base.critX === 1.8 && base.regen === 24, `asas ${JSON.stringify(base)}`);
  p.mata = 11;
  ok(g.train({ str: 1 }) && g.atk === 3, 'STR 4: ATK belum naik (perlu sepasang)');
  ok(g.train({ str: 1 }) && g.atk === 4, `STR 5: ATK ${g.atk}`);
  ok(g.train({ agi: 2 }) && g.derive().dodge === 20, `AGI 5: kos elak ${g.derive().dodge}`);
  ok(g.train({ dex: 3 }) && Math.abs(g.derive().crit - 0.18) < 1e-9, `DEX 6: kritikal ${g.derive().crit}`);
  ok(g.train({ vit: 1 }) && g.maxHp === 33, `VIT 4: HP ${g.maxHp}`);
  ok(g.train({ sem: 1 }) && g.derive().regen === 25, `SEM 4: pulih ${g.derive().regen}`);
  ok(g.train({ tuah: 2 }) && Math.abs(g.derive().critX - 1.9) < 1e-9 && Math.abs(g.derive().luck - 1.2) < 1e-9 && g.derive().gold === 1, `TUAH 5: ${JSON.stringify(g.derive())}`);
  ok(p.mata === 0 && !g.train({ str: 1 }), 'mata habis mesti ditolak');
  p.mata = 20; ok(!g.train({ str: 8 }), 'had latihan 9 mesti ditolak'); ok(!g.train({ hp: 1 }), 'stat tak sah mesti ditolak');
  // had 12 dengan pakaian, lebihan tidak dikira
  p.stat.agi = 9; g.gain('sampin_paya'); g.gain('gelang_rotan'); g.use('sampin_paya'); g.use('gelang_rotan');
  ok(g.stat('agi') === 11 && g.derive().dodge === 14, `AGI 9+2: ${g.stat('agi')} elak ${g.derive().dodge}`);
  p.stat.agi = 9; g.bal.stat.cap = 10; ok(g.stat('agi') === 10 && g.statRaw('agi') === 11, 'had pakaian'); g.bal.stat.cap = S.cap;
  // susun semula: semua mata kembali, tiada berganda
  g.reset(); P().mata = 3; g.train({ str: 2, dex: 1 }); const tot = P().mata + STATS().reduce((n, k) => n + P().stat[k] - S.base, 0);
  ok(g.respec() && P().mata === tot && STATS().every((k) => P().stat[k] === S.base), 'susun semula');
  ok(!g.respec() && P().mata === tot, 'susun semula dua kali memberi mata berganda');
  // naik tahap: asas kekal (+6 HP +1 ATK) dan satu mata sehingga tahap 12
  g.reset(); const e = { type: 'slime', x: 0, y: 0, dead: 0 };
  for (let L = 1; L < 14; L++) { P().xp = g.xpNeed - 1; g.kill({ ...g.spawn({ type: 'slime', x: 9999, y: 9999 }) }); }
  ok(P().level === 14 && P().mata === 11 && g.atk === 3 + 13 && P().maxHp === 30 + 6 * 13, `naik tahap: L${P().level} mata ${P().mata} atk ${g.atk} hp ${P().maxHp}`);
  void e;

  // 3. pakai / tanggal
  g.reset();
  ok(!g.use('parang_lama'), 'senjata wajib tak boleh ditanggal');
  ok(!g.use('baju_melayu'), 'Baju Melayu ialah asas, tak boleh ditanggal');
  ok(g.use('tanjak_merah') && P().equip.kepala === null && g.use('tanjak_merah') && P().equip.kepala === 'tanjak_merah', 'tanggal/pakai kepala');
  g.award('baju_besi'); ok(P().equip.baju === 'baju_besi', 'Baju Besi terus tersarung bila Baju Melayu dipakai');
  ok(g.use('baju_besi') && P().equip.baju === 'baju_melayu', 'tanggal perisai kembali ke Baju Melayu');
  g.use('baju_besi'); g.gain('baju_kulit'); g.use('baju_kulit'); g.award('baju_sisik'); ok(P().equip.baju === 'baju_kulit', 'perisai sedia dipakai: hadiah tidak ditukar automatik');
  g.award('kelewang'); ok(P().equip.senjata === 'kelewang', 'senjata lebih kuat dipakai automatik');
  P().hp = g.maxHp; g.gain('azimat_kelip'); g.use('azimat_kelip'); P().hp = g.maxHp; g.use('azimat_kelip'); ok(P().hp === g.maxHp, 'tanggal azimat: HP dihadkan, tiada rawatan percuma');
  ok(!g.buy('songkok_lis', g.npcs.find((n) => n.id === 'pakbesi')), 'Songkok belum dijual sebelum lapor');

  // 3b. tab Semua: setiap barang kelengkapan dimiliki (semua slot) dengan ikon, nama, bonus dan tanda dipakai; klik = calon dalam Pakai
  const U = R.ui, D = document, owned = Object.keys(g.items).filter((id) => P().bag[id] && g.items[id].slot);
  U.openPanel('bag'); U.setTab('semua');
  const tiles = [...D.querySelectorAll('#items .semua .sitem')], ids = tiles.map((t) => t.dataset.id);
  ok(D.querySelector('#tabs [aria-selected="true"]')?.textContent === 'Semua', 'tab Semua tidak dipilih');
  ok(ids.length === owned.length && owned.every((id) => ids.includes(id)), `Semua: ${ids} != ${owned}`);
  ok(new Set(owned.map((id) => g.items[id].slot)).size >= 5, `Semua: slot ${[...new Set(owned.map((id) => g.items[id].slot))]}`);
  for (const t of tiles) {
    const it = g.items[t.dataset.id], on = P().equip[it.slot] === t.dataset.id;
    ok(t.querySelector('canvas') && t.querySelector('span').textContent === it.name && t.querySelector('.fx').textContent === U.effects(it), `Semua: isi ${t.dataset.id}`);
    ok(t.classList.contains('on') === on && !!t.querySelector('.dipakai') === on, `Semua: tanda dipakai ${t.dataset.id}`);
  }
  const lain = owned.find((id) => g.items[id].slot === 'baju' && P().equip.baju !== id), bajuLama = P().equip.baju;
  tiles.find((t) => t.dataset.id === lain).click();
  ok(U.tab === 'pakai' && U.slot === 'baju' && U.cand === lain && P().equip.baju === bajuLama, `klik Semua: tab ${U.tab} slot ${U.slot} calon ${U.cand}`);
  ok(D.querySelector('.plist .pitem.cand') && D.querySelector('.doll-cv'), 'klik Semua: calon dan pratonton dalam Pakai');
  [...D.querySelectorAll('#items .acts button')].find((b) => b.textContent === 'Pakai').click();
  ok(P().equip.baju === lain && !U.cand, `klik Semua lalu Pakai: baju ${P().equip.baju}`);
  U.setTab('semua'); ok(D.querySelector(`.sitem[data-id="${lain}"]`)?.classList.contains('on') && !D.querySelector(`.sitem[data-id="${bajuLama}"]`).classList.contains('on'), 'Semua: tanda dipakai dikemas kini');
  D.querySelector(`.sitem[data-id="${lain}"]`).click(); ok(U.tab === 'pakai' && U.slot === 'baju' && U.cand === null, 'klik barang dipakai: pilih slot tanpa calon');
  U.closePanel();

  // 4. guru dan latihan
  g.load({ ...old(3, { level: 1, gold: 50 }), misi: g.misi.fromStage(g.stageOf('lapor'), 0) }); P().ilmu = [];
  const besi = g.npcs.find((n) => n.id === 'pakbesi'), spin = g.skills.find((s) => s.id === 'spin');
  ok(g.skillState(spin) === 'locked', 'ilmu terkunci sebelum belajar');
  ok(!g.learn(besi, 'spin'), 'syarat lapor belum dipenuhi');
  g.advance('lapor'); g.enemies = [];
  ok(g.goods(besi).includes('songkok_lis') && g.buy('songkok_lis', besi), 'Songkok dijual selepas lapor');
  Object.assign(P(), { x: besi.x, y: besi.y + 24 });
  ok(g.learn(besi, 'spin') && g.latihan?.id === 'spin', 'mula latihan');
  ok(g.enemies.filter((x) => x.latih).length === 2 && g.skillState(spin) === 'ok', 'sasaran dan kebenaran sementara');
  const xp = P().xp, gold = P().gold;
  const dash = g.skills.find((s) => s.id === 'dash'); ok(g.skillState(dash) === 'locked', 'latihan hanya membenarkan satu ilmu');
  g.attack(); ok(g.enemies.filter((x) => x.latih && !x.dead).length === 2, 'serangan biasa tak kena sasaran latihan');
  g.cast('spin'); for (let i = 0; i < 80; i++) g.update(1 / 60, { x: 0, y: 0 });
  ok(P().ilmu.includes('spin') && !g.latihan && !g.enemies.some((x) => x.latih), `latihan selesai: ${P().ilmu}`);
  ok(P().xp === xp && P().gold === gold, 'latihan tidak memberi XP atau syiling');
  ok(!g.learn(besi, 'spin'), 'ulang latihan ilmu yang sudah tahu ditolak');
  // keluar latihan dan sambung tanpa bayar lagi (syarat bawa N barang daripada musuh)
  const limah = g.npcs.find((n) => n.id === 'limah');
  dash.perlu = [...dash.perlu, { bawa: 'kuih', n: 2 }]; g.advance('raja'); g.notify('open', 'pusaka'); g.notify('talk', 'tok');
  ok(g.misi.done('pulang') || g.misi.reached('pulang'), 'misi ke pulang');
  for (const id of ['raja', 'peti', 'pulang']) if (!g.misi.done(id)) g.advance(id, 99);
  P().bag.kuih = 2; Object.assign(P(), { x: limah.x + 24, y: limah.y }); g.enemies = g.enemies.filter((x) => !x.boss);
  ok(g.learn(limah, 'dash') && !P().bag.kuih, 'bawa 2 kuih ditolak semasa mula belajar');
  P().x += 400; g.update(1 / 60, { x: 0, y: 0 }); ok(!g.latihan && P().latih === 'dash', 'keluar: latihan ditangguh');
  P().x -= 400; ok(g.learn(limah, 'dash'), 'sambung tanpa bayar lagi'); dash.perlu.pop();
  g.cast('dash'); for (let i = 0; i < 90; i++) g.update(1 / 60, { x: 0, y: 0 });
  ok(P().ilmu.includes('dash'), `Tikaman Angin dipelajari: ${P().ilmu} ${JSON.stringify(g.latihan)}`);
  // data guru: setiap ilmu ada guru yang wujud dalam peta; langkah cerita yang belum wujud menyembunyikan baris
  for (const s of g.skills) ok(Object.values(g.worlds).some((w) => w.npcs.some((n) => n.id === s.guru && n.guru?.ajar.includes(s.id))), `guru ${s.guru} untuk ${s.id}`);
  const nek = g.worlds.paya.npcs.find((n) => n.id === 'nek'); ok(!g.gifts(nek).length || g.misi.steps.kain_lapor, 'tebusan disembunyikan bila langkah belum wujud');
  // nama dalang tidak muncul dalam data baharu yang dibaca pemain
  const read = JSON.stringify([Object.values(g.items).map((i) => [i.name, i.desc]), g.skills.map((s) => [s.name, s.ajar, s.cuba, s.perlu]), Object.values(g.guru.npc || {}).map((n) => [n.name, n.lines])]);
  ok(!/awang/i.test(read), 'nama dalang dalam data kelengkapan/guru');

  // 5. rupa: cache, set yang sama untuk semua pose, sudut dan topeng
  const K = R.pakaian, st = R.stacks;
  g.reset(); R.dress();
  for (const n of ['hero_idle', 'hero_nafas', 'hero_walk0', 'hero_walk1', 'hero_attack']) ok(K.cache.get(K.worn)[n] === st[n], `${n} merujuk set dipakai`);
  const f = st.hero_idle.frame(0.3, 1); ok(f.mask && f.shadow && f.img.width > 10, 'bingkai ada topeng dan bayang');
  // kawalan: rupa lalai + keris sama piksel dengan hero lama pada 32 sudut
  const ctl = K.set({ kepala: 'tanjak_merah', baju: 'baju_melayu', pinggang: 'sampin_emas', senjata: 'keris_pusaka' });
  let same = 0;
  for (let i = 0; i < 32; i++) for (const n of ['hero_idle', 'hero_attack']) {
    const a = ctl[n].make(i, 1), b = K.old[n].make(i, 1), da = a.img.getContext('2d').getImageData(0, 0, a.img.width, a.img.height).data, db = b.img.getContext('2d').getImageData(0, 0, b.img.width, b.img.height).data;
    if (a.x === b.x && a.y === b.y && da.length === db.length && da.every((x, j) => x === db[j])) same++;
  }
  ok(same === 64, `kawalan sama piksel ${same}/64`);
  // prestasi: 30 kali tukar baju (pakai = bina set + sudut semasa), memori cache terhad
  const looks = ['baju_kulit', 'baju_besi', 'baju_sisik', 'baju_melayu'], kepala = ['songkok_lis', 'tengkolok_senja', 'tanjak_merah'];
  for (const id of [...looks, ...kepala, 'kelewang', 'sundang_buaya', 'bengkung_manggis', 'sampin_paya']) g.gain(id);
  const t0 = performance.now(), times = [];
  for (let i = 0; i < 30; i++) {
    const t = performance.now(); g.use(looks[i % 4]); g.use(kepala[i % 3]); R.dress(); st.hero_idle.frame(R.view.cam.a, 1); st.hero_walk0.frame(R.view.cam.a, 1); times.push(performance.now() - t);
  }
  const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null;
  ok(K.cache.size <= 3, `cache ${K.cache.size}`);
  const perf = `30 tukar: purata ${(times.reduce((a, b) => a + b, 0) / 30).toFixed(1)} ms, paling lama ${Math.max(...times).toFixed(1)} ms, jumlah ${Math.round(performance.now() - t0)} ms, cache ${K.cache.size}, heap ${mem} MB`;

  g.load(keep); R.dress();
  return (out.length ? out.join('\n') : 'ok: pindahan v1-v3, formula stat, agihan, pakai/tanggal, tab Semua, guru dan latihan, rupa kawalan 64/64') + `\n${perf}`;
}
const STATS = () => ['str', 'agi', 'dex', 'vit', 'sem', 'tuah'];
