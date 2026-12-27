// Ujian Kampung hidup: jual, perlindungan, makan di gerai, fasa suara, simpanan dan laluan.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_kampung.js')).run()
// Bahan haiwan (taring_anjing dan lain-lain) dimock di sini sehingga cabang raksasa-guru digabung.
export function run() {
  const R = window.__rpg, g = R.game, K = g.kampung, out = [], keep = g.save(), items0 = { ...g.items }, skills0 = g.skills;
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const SECRET = /awang/i;
  const MOCK = { taring_anjing: { name: 'Taring anjing', bahan: true, jual: 1, desc: 'mock' }, bulu_beruang: { name: 'Gumpal bulu beruang', bahan: true, jual: 2, desc: 'mock' }, kulit_ular: { name: 'Kulit salin ular', bahan: true, jual: 1, desc: 'mock' } };
  for (const [k, v] of Object.entries(MOCK)) if (!g.items[k]) g.items[k] = v;
  const fresh = (bag = {}, gold = 24, extra = {}) => {
    g.reset();
    Object.assign(g.player, { gold, bag: { parang_lama: 1, tanjak_merah: 1, baju_melayu: 1, sampin_emas: 1, capal_kulit: 1, kuih: 2, ...bag }, ...extra });
    K.nonce++;
  };
  let n = 0;

  // ---- 1. jual 2 daripada 6 taring di Pak Besi ----
  fresh({ taring_anjing: 6 });
  let s = K.status('pakbesi', 'taring_anjing');
  ok(s.reserve === 4 && s.max === 2 && s.price === 1, `taring simpan/boleh jual ${s.reserve}/${s.max}`);
  let r = K.jual('pakbesi', 'taring_anjing', 2, K.nonce); n++;
  ok(r.ok && g.player.gold === 26 && g.player.bag.taring_anjing === 4, `jual 2 taring: ${JSON.stringify(r)}`);
  ok(r.resit === 'Terjual 2 taring · +2 syiling', `resit ${r.resit}`);
  g.load(JSON.parse(JSON.stringify(g.save())));
  ok(g.player.gold === 26 && g.player.bag.taring_anjing === 4, 'baki selepas muat semula');
  // ---- 2. kuantiti dan semakan tak sah ----
  fresh({ taring_anjing: 6 });
  for (const q of [0, -1, 1.5, 3, NaN, '2']) { r = K.jual('pakbesi', 'taring_anjing', q, K.nonce); ok(!r.ok, `kuantiti ${q} diterima`); n++; }
  const old = K.nonce; r = K.jual('pakbesi', 'taring_anjing', 1, old); r = K.jual('pakbesi', 'taring_anjing', 1, old); n += 2;
  ok(!r.ok && r.why === 'ulang' && g.player.bag.taring_anjing === 5, 'dua tekan pantas');
  r = K.jual('yam', 'taring_anjing', 1, K.nonce); ok(!r.ok && g.player.bag.taring_anjing === 5, 'pembeli salah (Kak Yam terima taring)'); n++;
  r = K.jual('tok', 'kuih', 1, K.nonce); ok(!r.ok, 'kedai tak wujud'); n++;
  g.player.bag.taring_anjing = 4; r = K.jual('pakbesi', 'taring_anjing', 1, K.nonce); ok(!r.ok && r.why === 'Disimpan untuk guru', 'stok berubah sebelum sahkan'); n++;
  // ---- 3. bahan guru selepas setiap latihan, termasuk Paut belum dibuka ----
  const cases = [[[], 4, 3, 2], [['serong'], 1, 3, 2], [['serong', 'patuk'], 1, 1, 2], [['serong', 'patuk', 'tepis'], 1, 1, 1], [['serong', 'patuk', 'tepis', 'paut'], 0, 0, 0]];
  for (const [ilmu, t, k, b] of cases) {
    fresh({ taring_anjing: 3, kulit_ular: 3, bulu_beruang: 2 }, 0, { ilmu });
    const st = ['taring_anjing', 'kulit_ular', 'bulu_beruang'].map((id) => K.status('pakbesi', id));
    ok(st[0].reserve === t && st[1].reserve === k && st[2].reserve === b, `simpan guru ${ilmu.join('+') || 'tiada'}: ${st.map((x) => x.reserve)}`);
    ok(st.every((x) => x.max === Math.max(0, x.owned - x.reserve)), `boleh jual ${ilmu.join('+')}`);
  }
  fresh({ taring_anjing: 3 }, 0, { ilmu: ['serong'] }); ok(K.status('pakbesi', 'taring_anjing').max === 2, 'Serong dipelajari, 3 taring: 2 boleh jual');
  fresh({ kulit_ular: 2 }); ok(K.status('awang', 'kulit_ular').reason === 'Disimpan untuk guru', 'had sama di kedai sampan');

  // ---- 4. perlindungan ----
  fresh({ keris_pusaka: 1, sundang_buaya: 1, azimat_kelip: 1, azimat_angin: 1, baju_besi: 1, baju_sisik: 1, baju_kulit: 1, kelewang: 1 });
  Object.assign(g.player.equip, { senjata: 'kelewang', baju: 'baju_kulit', azimat: 'azimat_angin' });
  const want = { tanjak_merah: 'Barang pusaka', baju_melayu: 'Barang pusaka', sampin_emas: 'Barang pusaka', capal_kulit: 'Barang pusaka', keris_pusaka: 'Barang pusaka', sundang_buaya: 'Barang pusaka', parang_lama: 'Barang pusaka', azimat_kelip: 'Barang pusaka', azimat_angin: 'Barang pusaka', baju_besi: 'Barang pusaka', baju_sisik: 'Barang pusaka', baju_kulit: 'Sedang dipakai', kelewang: 'Sedang dipakai' };
  for (const [id, why] of Object.entries(want)) { s = K.status('pakbesi', id); ok(s.reason === why, `${id}: ${s.reason}`); r = K.jual('pakbesi', id, 1, K.nonce); ok(!r.ok, `${id} terjual`); n++; }
  ok(K.status('pakbesi', 'teratai').reason === 'Barang pusaka', 'teratai');
  ok(K.status('pakbesi', 'ubat_akar').reason, 'ubat akar diterima Pak Besi');
  g.player.bag.baju_kulit = 2; s = K.status('pakbesi', 'baju_kulit');
  ok(!s.reason && s.max === 1 && s.price === 10, `salinan tambahan baju kulit ${JSON.stringify(s)}`);
  ok(!K.terakhir('pakbesi', 'baju_kulit', 1), 'salinan tambahan bukan terakhir');
  r = K.jual('pakbesi', 'baju_kulit', 1, K.nonce); n++; ok(r.ok && g.player.bag.baju_kulit === 1 && g.player.equip.baju === 'baju_kulit', 'jual salinan tambahan, yang dipakai kekal');
  fresh({ baju_kulit: 1 }); ok(K.terakhir('pakbesi', 'baju_kulit', 1), 'baju kulit terakhir perlu pengesahan');
  // senarai dibenarkan: harga = separuh harga beli dibundar ke bawah, sama di semua kedai; tiada untung berulang
  const price = {};
  for (const [shop, L] of Object.entries(K.d.jual)) for (const [id, v] of Object.entries(L)) {
    if (id === '_') continue;
    if (price[id] != null) ok(price[id] === v, `${id} harga berbeza antara kedai`); price[id] = v;
    const it = items0[id]; if (it?.price) ok(v === Math.floor(it.price / 2), `${shop}.${id} ${v} bukan separuh ${it.price}`);
  }
  for (const npc of g.npcs.filter((x) => x.shop)) for (const id of npc.goods || []) ok(!price[id] || price[id] < g.items[id].price, `untung berulang ${id}`);
  // TUAH dan kesan makanan tak ubah kadar jualan
  fresh({ kuih: 3 }, 30); K.makanSekarang(g.npcs.find((x) => x.id === 'yam'), 'onde');
  ok(K.status('yam', 'kuih').price === 2, 'TUAH mengubah harga jual');

  // ---- 5. makan di gerai ----
  const yam = g.npcs.find((x) => x.id === 'yam'), dinan = g.npcs.find((x) => x.id === 'dinan'), E = g.bal.player.energy;
  fresh({}, 100, { hp: 29 }); let pv = K.preview('nasi_telur');
  ok(pv.teks.startsWith('HP 29/30 → 33/33') && pv.teks.includes('VIT 3 → 4') && pv.teks.endsWith('90 s'), `pratonton nasi telur: ${pv.teks}`);
  K.makanSekarang(dinan, 'nasi_telur'); ok(g.player.hp === 33 && g.maxHp === 33 && g.player.gold === 93, `29/30 → ${g.player.hp}/${g.maxHp}`);
  g.update(89.5, { x: 0, y: 0 }); ok(K.makan, 'tamat terlalu awal');
  g.update(1, { x: 0, y: 0 }); ok(!K.makan && g.player.hp === 30 && g.maxHp === 30, `tamat: ${g.player.hp}/${g.maxHp}`);
  fresh({}, 100); K.makanSekarang(dinan, 'nasi_ayam'); ok(g.atk === 4, `nasi ayam STR 3→5 ATK ${g.atk}`); ok(K.bolehMakan(dinan, 'nasi_ayam') === 'aktif', 'beli semula semasa aktif');
  const before = g.player.gold; ok(K.makanSekarang(dinan, 'nasi_ayam') === 'aktif' && g.player.gold === before, 'wang dipotong semasa aktif');
  fresh({}, 100); K.makanSekarang(yam, 'lapis'); g.update(48, { x: 0, y: 0 });
  ok(Math.ceil(K.makan.t) === 42, `baki lapis ${K.makan.t}`);
  K.makanSekarang(yam, 'ketayap'); ok(K.makan.id === 'ketayap' && K.makan.t === 90, 'ganti kesan');
  // semua enam: kesan segera dan stat
  const expect = { ketayap: ['agi', 0, 18], lapis: ['dex', 6, 0], onde: ['tuah', 0, 12], nasi_telur: ['vit', 10, 0], nasi_ayam: ['str', 8, 15], nasi_kacang: ['sem', 0, 25] };
  for (const [id, [k, hp, en]] of Object.entries(expect)) {
    fresh({}, 100, { hp: 10, energy: 20 }); const npc = K.d.makan[id].dari === 'yam' ? yam : dinan, p = K.preview(id);
    ok(p.stats[0].k === k && p.stats[0].to > p.stats[0].from, `${id} stat`);
    K.makanSekarang(npc, id); ok(g.player.hp === Math.min(g.maxHp, 10 + hp) && Math.round(g.player.energy) === Math.min(E, 20 + en), `${id} segera hp ${g.player.hp} tenaga ${g.player.energy}`);
    ok(g.player.gold === 100 - K.d.makan[id].price, `${id} harga`);
  }
  const beza = (id, k) => { fresh({}, 100); const a = g.derive()[k]; K.makanSekarang(K.d.makan[id].dari === 'yam' ? yam : dinan, id); return g.derive()[k] - a; };
  ok(Math.abs(beza('lapis', 'crit') - 0.02) < 1e-9, 'lapis kritikal +2');
  ok(beza('ketayap', 'dodge') === -1, 'ketayap elak jimat 1');
  ok(beza('onde', 'gold') === 0 && Math.abs(beza('onde', 'luck') - 0.1) < 1e-9 && Math.abs(beza('onde', 'critX') - 0.05) < 1e-9, 'onde TUAH');
  ok(beza('nasi_kacang', 'regen') === 1, 'nasi kacang pulih +1/s');
  // jumlah latihan + pakaian + makanan dihadkan 12; STR ganjil: +2 hanya naik satu ke had, ATK ikut formula
  fresh({}, 100); g.player.stat.str = 11; let pv2 = K.preview('nasi_ayam'); ok(pv2.stats[0].to === 12, `STR had 12: ${pv2.stats[0].to}`);
  fresh({}, 100); g.player.stat.str = 4; pv2 = K.preview('nasi_ayam'); ok(pv2.atk1 - pv2.atk0 === 1, `STR genap 4→6 ATK +1: ${pv2.teks}`);
  fresh({}, 100); g.player.stat.tuah = 4; ok(beza2('onde', 'gold', { tuah: 4 }) === 1, 'TUAH 4→5 melintas ambang syiling');
  function beza2(id, k, st) { fresh({}, 100); Object.assign(g.player.stat, st); const a = g.derive()[k]; K.makanSekarang(yam, id); return g.derive()[k] - a; }
  // makanan tidak dikira untuk syarat guru
  fresh({}, 100); K.makanSekarang(yam, 'ketayap'); ok(g.player.stat.agi === g.bal.stat.base, 'makanan mengubah stat latihan');
  // HP dan tenaga penuh: masih ada manfaat stat; pada had 12: tiada manfaat, wang tak dipotong
  fresh({}, 100); ok(K.bolehMakan(yam, 'lapis') === 'ok', 'HP penuh tapi stat naik');
  g.player.stat.sem = 12; ok(K.bolehMakan(dinan, 'nasi_kacang') === 'sia' && K.makanSekarang(dinan, 'nasi_kacang') === 'sia' && g.player.gold === 100, 'had 12 tanpa manfaat');
  fresh({}, 3); ok(K.makanSekarang(yam, 'lapis') === 'syiling' && g.player.gold === 3, 'syiling tak cukup');
  // pengsan, Kampung–Paya, simpanan
  fresh({}, 100); K.makanSekarang(yam, 'lapis'); g.die(); ok(!K.makan, 'pengsan memadam kesan');
  fresh({}, 100); K.makanSekarang(dinan, 'nasi_telur'); g.update(10, { x: 0, y: 0 }); g.enter('paya', 384, 80); g.update(5, { x: 0, y: 0 });
  ok(K.makan && Math.round(K.makan.t) === 75, `kesan di Paya ${K.makan?.t}`);
  const sv = JSON.parse(JSON.stringify(g.save())); g.reset(); g.load(sv); ok(K.makan?.id === 'nasi_telur' && Math.round(K.makan.t) === 75 && g.maxHp === 33, 'kesan selepas muat semula');
  const lama = { ...sv }; delete lama.kampung; g.load(lama); ok(!K.makan && g.maxHp === 30, 'simpanan lama bermula kosong');
  // dialog menjeda masa (Game.update tidak dipanggil semasa dialog/panel)
  g.enter('kampung', 224, 536); fresh({}, 100); K.makanSekarang(yam, 'lapis'); R.ui.open({ name: 'x', lines: ['a'] }); for (let i = 0; i < 60; i++) R.tick(1 / 60);
  ok(K.makan.t === 90, `masa berjalan semasa dialog ${K.makan.t}`); R.ui.next(); for (let i = 0; i < 5; i++) R.tick(1 / 60);
  // Bekalan biasa tidak menggantikan kesan
  g.player.hp = 10; g.use('kuih'); ok(K.makan?.id === 'lapis', 'kuih biasa mengganti kesan');

  // ---- 6. suara A-D dan tiada bocoran ----
  const stages = { A: [], B: ['mula', 'lendir', 'lapor', 'raja', 'peti'], C: ['mula', 'lendir', 'lapor', 'raja', 'peti', 'pulang', 'khabar'], D: g.misi.mainLine };
  for (const [f, done] of Object.entries(stages)) {
    g.reset(); g.misi.load({ selesai: done }); ok(K.fasa() === f, `fasa ${f}: ${K.fasa()}`);
    for (const id of Object.keys(K.d.suara)) {
      const a = K.baris(id), b = K.baris(id), c = K.baris(id);
      ok(a === K.d.suara[id][f] && b === K.d.suara[id].ulang && c === a, `${id} ${f} silih ganti`);
    }
  }
  ok(!SECRET.test(JSON.stringify([K.d.suara, K.d.makan, K.d.makkiahSebut, K.d.pendek, Object.values(K.d.npc).map((x) => [x.name, x.shop])])), 'nama dalang dalam teks kampung'); // ID kedai awang kekal (dalaman)
  g.reset(); g.misi.load({ selesai: stages.C });
  for (const id of Object.keys(K.d.suara)) ok(!/jernih|dah elok|nampak balik/.test(K.d.suara[id].C), `${id}: air pulih sebelum sarang`);

  // ---- 7. Mak Kiah sebut gerai sekali ----
  g.reset(); g.misi.load({ selesai: ['mula'] }); const mk = g.npcs.find((x) => x.id === 'makkiah');
  Object.assign(g.player, { x: mk.x, y: mk.y + 14 }); let d = g.interact(); ok(d.lines.includes(K.d.makkiahSebut), 'Mak Kiah sebut gerai');
  d = g.interact(); ok(!d.lines.includes(K.d.makkiahSebut), 'Mak Kiah sebut dua kali');
  ok(g.load(JSON.parse(JSON.stringify(g.save()))) && K.sebut, 'sebutan disimpan');

  // ---- 8. keutamaan sasaran: misi dan servis dahulu ----
  g.reset(); Object.assign(g.player, { x: 162, y: 466 }); let t = g.nearby(); // antara Ina dan Mak Kiah
  ok(t?.o.id === 'makkiah' && t.others.includes('Ina'), `keutamaan: ${t?.o.id} ${t?.others}`);
  Object.assign(g.player, { x: 200, y: 452 }); t = g.nearby(); ok(t?.o.id === 'tok', `Tok dahulu (misi): ${t?.o.id}`);
  Object.assign(g.player, { x: 168, y: 392 }); t = g.nearby(); ok(t?.o.id === 'yam', `meja kuih buka kedai Kak Yam: ${t?.o.id}`);
  Object.assign(g.player, { x: 280, y: 392 }); t = g.nearby(); ok(t?.o.id === 'dinan', `meja nasi buka kedai Abang Dinan: ${t?.o.id}`);
  Object.assign(g.player, { x: 152, y: 560 }); t = g.nearby(); ok(t?.o.id === 'pakman' && K.label(t) === 'Sembang dengan Pak Man', `Pak Man dari selatan: ${t?.o.id}`);
  Object.assign(g.player, { x: 216, y: 392 }); t = g.nearby(); ok(K.label({ o: g.npcs.find((x) => x.id === 'oyen') }) === 'Sapa Oyen', 'label haiwan');

  const limah = g.npcs.find((x) => x.id === 'limah');
  if (limah) { g.reset(); Object.assign(g.player, { x: limah.x - 8, y: limah.y - 8 }); t = g.nearby(); ok(t?.o.id === 'limah', `Limah didahulukan berbanding Putih: ${t?.o.id}`); }
  // ---- 9. laluan dari titik mula dan jalan utara ke semua sasaran ----
  g.reset();
  const goals = [...g.npcs.filter((x) => x.kampung || ['tok', 'makkiah', 'pakbesi', 'limah'].includes(x.id)), { id: 'jali', x: 104, y: 520 }, { id: 'seri', x: 280, y: 632 },
    ...g.objects.filter((o) => o.penjual).map((o) => ({ id: o.id, x: o.x, y: o.y + 14 }))];
  for (const from of [g.map.spawn, { x: 232, y: 300 }]) for (const o of goals) ok(route(g, from, o, o.id === 'pakman' ? 14 : 22), `tiada laluan ${Math.round(from.x)},${Math.round(from.y)} → ${o.id}`);
  // jalan 14–15 dan laluan ke jambatan tidak disekat oleh prop baharu
  for (let y = 24 * 16; y < 30 * 16; y += 8) ok(!g.blocked(15 * 16, y, 5), `jalan lajur 15 disekat di ${y}`);

  for (const k of Object.keys(MOCK)) if (!items0[k]) delete g.items[k];
  g.skills = skills0; g.load(keep);
  return out.length ? out.join('\n') : `ok: ${n} percubaan jual, 6 hidangan, ${Object.keys(K.d.suara).length} suara x 4 fasa, ${goals.length * 2} laluan`;
}

function route(g, from, to, near) {
  const c = (v) => Math.floor(v / 8), key = (x, y) => x + y * 400, S = [c(from.x), c(from.y)], seen = new Set([key(...S)]), q = [S];
  for (const [x, y] of q) {
    if (Math.hypot(x * 8 + 4 - to.x, y * 8 + 4 - to.y) < near) return true;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a, Y = y + b;
      if (seen.has(key(X, Y)) || g.blocked(X * 8 + 4, Y * 8 + 4, 5)) continue;
      seen.add(key(X, Y)); q.push([X, Y]);
    }
  }
  return false;
}
