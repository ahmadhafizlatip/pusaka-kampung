// Ujian empat ilmu guru Jali dan Seri: syarat, bayar hanya bila lulus, latihan, kesan Serong/Patuk/Tepis/Paut, slot ilmu.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_ilmu.js')).run()
export function run() {
  const R = window.__rpg, g = R.game, out = [], keep = g.save(), rand = g.rand;
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const at = (stage, extra = {}) => {
    g.reset(); const s = g.save(); s.misi = g.misi.fromStage(g.stageOf(stage), 0); s.map = 'kampung';
    Object.assign(s.player, { x: 224, y: 536, level: 5, maxHp: 50, hp: 50, atk: 6 }, extra); g.load(s);
  };
  const step = (n, input = {}) => { for (let i = 0; i < n; i++) g.update(1 / 60, { x: 0, y: 0, ...input }); };
  const npc = (id) => g.worlds.kampung.npcs.find((n) => n.id === id);
  const sk = (id) => g.skills.find((s) => s.id === id);
  const jali = npc('jali'), seri = npc('seri');
  const ids = (n) => g.lessons(n).map((s) => s.id).join(',');
  const lawan = (type, x, y) => { const e = g.spawn({ type, x, y }); g.enemies.push(e); return e; };
  g.rand = () => 0.5; // tiada kritikal (DEX 3: 12%), kerosakan tetap

  // 1. guru, syarat dan Paut tersembunyi (bab3.surat belum wujud dalam cerita)
  ok(jali?.guru && seri?.guru, 'Jali/Seri bukan guru');
  ok(ids(jali) === 'serong,tepis', `ilmu Jali: ${ids(jali)}`);
  ok(ids(seri) === 'patuk', `ilmu Seri (Paut mesti tersembunyi): ${ids(seri)}`);
  ok(!g.misi.steps['bab3.surat'] && sk('paut').perlu[0].misi === 'bab3.surat', 'Paut tidak dikunci pada bab3.surat');
  ok(g.bahanPerlu('taring_anjing') === 4 && g.bahanPerlu('kulit_ular') === 3 && g.bahanPerlu('bulu_beruang') === 2, `bahanPerlu termasuk Paut: ${g.bahanPerlu('taring_anjing')}/${g.bahanPerlu('kulit_ular')}/${g.bahanPerlu('bulu_beruang')}`);
  at('lendir'); ok(!g.have(sk('serong').perlu), 'Serong terbuka sebelum lapor');
  at('pulang', { stat: { str: 3, agi: 4, dex: 3, vit: 3, sem: 3, tuah: 3 }, gold: 10, bag: { parang_lama: 1, taring_anjing: 2 } });
  ok(!g.have(sk('serong').perlu) && !g.learn(jali, 'serong'), 'Serong dengan 2/3 taring');
  g.player.bag.taring_anjing = 3; g.player.stat.agi = 3; g.player.equip.capal = 'capal_titi'; g.player.bag.capal_titi = 1;
  ok(!g.have(sk('serong').perlu), 'AGI pakaian dikira sebagai stat latihan');
  g.player.stat.agi = 4; ok(g.have(sk('serong').perlu), 'Serong: syarat cukup tapi ditolak');
  ok(g.lessons(jali).length === 2 && !g.have(sk('tepis').perlu), 'Tepis terbuka sebelum rawat');

  // 2. bayar hanya bila lulus: mula, gagal, keluar dan dua tekan pantas tidak caj
  const gold0 = g.player.gold;
  ok(g.learn(jali, 'serong'), 'Serong tak boleh mula'); ok(!g.learn(jali, 'serong'), 'dua tekan Belajar pantas');
  ok(g.player.bag.taring_anjing === 3 && g.player.gold === gold0, 'bahan ditolak semasa mula');
  ok(g.latihan?.id === 'serong' && g.slotNow[0] === 'serong' && g.player.slot[0] === 'spin', `butang 1 latihan: ${g.slotNow}`);
  const dummy = g.enemies.find((e) => e.latih);
  g.cast('dash'); ok(g.latihan.tries === 0, 'ilmu lain dikira'); g.player.dash = null; g.player.ilmuT = 0; g.player.cds = {};
  g.update(1 / 60, { x: 0, y: 0, skill: 0 }); ok(g.latihan.tries === 1, 'butang 1 tak guna Serong semasa latihan');
  step(80); ok(!g.player.ilmu.includes('serong') || dummy.by === 1, 'keadaan latihan');
  const lulus1 = g.player.ilmu.includes('serong');
  ok(lulus1, `Serong latihan tak lulus (sasaran ${Math.round(Math.hypot(dummy.x - g.player.x, dummy.y - g.player.y))} unit)`);
  ok(g.player.bag.taring_anjing === undefined && g.player.gold === gold0 - 3, `caj Serong sekali: taring ${g.player.bag.taring_anjing}, syiling ${gold0 - g.player.gold}`);
  ok(g.player.slot.join() === 'spin,dash,wave', 'HUD diganti tanpa persetujuan');
  // gagal dan keluar: tiada caj
  at('teratai', { stat: { str: 4, agi: 3, dex: 4, vit: 3, sem: 3, tuah: 3 }, gold: 20, bag: { parang_lama: 1, kulit_ular: 2, bulu_beruang: 1 } });
  g.misi.selesai.add('nek'); g.learn(seri, 'patuk'); g.player.face = [...g.player.face];
  const sasar = g.enemies.filter((e) => e.latih); g.player.face = [-g.player.face[0], -g.player.face[1]];
  g.cast('patuk'); step(80); ok(!g.player.ilmu.includes('patuk') && g.player.bag.kulit_ular === 2 && g.player.gold === 20, 'gagal latihan Patuk caj');
  ok(sasar.every((e) => !e.dead && e.hp === 1), 'sasaran tak berdiri semula');
  g.player.x += 200; step(2); ok(!g.latihan && g.player.bag.kulit_ular === 2 && g.player.gold === 20, 'keluar latihan caj');
  // bahan dijual semasa latihan: tiada caj, tiada ilmu
  g.player.x -= 200; g.learn(seri, 'patuk'); const t0 = g.enemies.filter((e) => e.latih); g.player.bag.kulit_ular = 1;
  g.player.face = [(t0[0].x - g.player.x) / Math.hypot(t0[0].x - g.player.x, t0[0].y - g.player.y), (t0[0].y - g.player.y) / Math.hypot(t0[0].x - g.player.x, t0[0].y - g.player.y)];
  g.cast('patuk'); step(80); ok(!g.player.ilmu.includes('patuk') && g.player.bag.kulit_ular === 1 && g.player.gold === 20, 'Patuk lulus tanpa bahan cukup');
  g.player.bag.kulit_ular = 2; g.player.cds = {}; g.learn(seri, 'patuk'); g.cast('patuk'); step(80);
  ok(g.player.ilmu.includes('patuk') && !g.player.bag.kulit_ular && g.player.gold === 16, `Patuk latihan (2 sasaran sebaris): ilmu ${g.player.ilmu}, kulit ${g.player.bag.kulit_ular}, syiling ${g.player.gold}`);
  ok(g.player.xp === 0, 'XP latihan');
  // Tepis: tongkat berbalut bulu, tiada HP hilang
  g.misi.selesai.add('rawat'); const hp0 = g.player.hp; g.learn(jali, 'tepis');
  const tk = g.enemies.find((e) => e.type === 'jerami_tongkat'); ok(tk, 'tiada tongkat latihan');
  let n = 0; while (!g.player.ilmu.includes('tepis') && n++ < 600) { if (tk.act?.fase === 'amaran' && tk.act.t > 0.5 && g.skillState(sk('tepis')) === 'ok' && !g.player.tepis) g.update(1 / 60, { x: 0, y: 0, skill: 0 }); else step(1); }
  ok(g.player.ilmu.includes('tepis'), 'Tepis latihan tak lulus');
  ok(g.player.hp === hp0, `HP hilang dalam latihan Tepis: ${hp0 - g.player.hp}`);
  ok(!g.player.bag.bulu_beruang && g.player.gold === 10, `caj Tepis: bulu ${g.player.bag.bulu_beruang}, syiling ${g.player.gold}`);

  // 3. Serong: langkah 20 ke kanan (lalai) atau kiri ikut input, kebal 0.14 s, berhenti di pagar/air
  at('pulang'); g.player.ilmu.push('serong'); g.enemies = []; Object.assign(g.player, { x: 224, y: 536, face: [0, 1], energy: 100 });
  g.cast('serong'); ok(Math.abs(g.player.ghost - 0.14) < 1e-9, 'kebal Serong'); step(16);
  ok(Math.abs(g.player.x - (224 - 20)) < 1.5 && Math.abs(g.player.y - 536) < 1, `Serong lalai kanan (menghadap +y): ${g.player.x.toFixed(1)},${g.player.y.toFixed(1)}`);
  Object.assign(g.player, { x: 224, y: 536, face: [0, 1] }); g.player.cds = {}; g.cast('serong', { x: 1, y: 0 }); step(16);
  ok(Math.abs(g.player.x - 244) < 1.5, `Serong kiri ikut input: ${g.player.x.toFixed(1)}`);
  const fence = g.objects.find((o) => o.type === 'fence' && Math.abs(o.turn) < 0.01);
  if (fence) { Object.assign(g.player, { x: fence.x, y: fence.y - 12, face: [-1, 0] }); g.player.cds = {}; g.cast('serong'); step(16); ok(g.player.y < fence.y - 3 - 4, `Serong tembus pagar: ${g.player.y.toFixed(1)} vs ${fence.y}`); }
  // potong ke depan ×1.15 dalam jejari 26
  const sl = lawan('slime', 204, 556); g.enemies = [sl]; Object.assign(g.player, { x: 224, y: 536, face: [0, 1], energy: 100 }); g.player.cds = {};
  const hpS = sl.hp; g.cast('serong'); step(16); ok(hpS - sl.hp === Math.round((g.atk + 1) * 1.15), `potong Serong ${hpS - sl.hp} (jangka ${Math.round((g.atk + 1) * 1.15)})`);
  // tiada kebal bertindan dengan elak; satu ilmu pada satu masa
  g.player.cds = {}; g.player.energy = 100; g.cast('serong'); const e1 = g.player.energy; g.dodge({ x: 1, y: 0 }); g.cast('spin');
  ok(g.player.energy === e1 && !g.player.cds.spin, 'elak atau ilmu kedua semasa Serong'); step(30);

  // 4. Patuk: dua tikaman ×0.75 berselang 0.16 s, maksimum ×1.5 setiap musuh, tiada kebal
  at('nek'); g.player.ilmu.push('patuk'); const sp = lawan('slime', 224, 566); sp.hp = sp.maxHp = 99; g.enemies = [sp];
  Object.assign(g.player, { x: 224, y: 536, face: [0, 1], energy: 100 }); const one = Math.round((g.atk + 1) * 0.75);
  g.cast('patuk'); ok(99 - sp.hp === one && g.player.ghost === 0, `tikaman pertama ${99 - sp.hp}`); sp.kx = sp.ky = 0; sp.x = 224; sp.y = 566;
  step(8); ok(99 - sp.hp === one, 'tikaman kedua terlalu awal'); step(4); ok(99 - sp.hp === one * 2, `dua tikaman ${99 - sp.hp} (jangka ${one * 2})`);
  const far = lawan('slime', 224, 536 + 35 + 7 + 3); g.enemies = [far]; g.player.cds = {}; g.player.energy = 100; g.cast('patuk'); ok(far.hp === far.maxHp, 'Patuk melebihi jarak 35');
  // pagar masa: serangan biasa dan ilmu lain disekat semasa Patuk
  step(30); g.player.cds = {}; g.player.energy = 100; g.cast('patuk'); g.cast('spin'); ok(!g.player.cds.spin, 'dua ilmu serentak'); step(30);

  // 5. Tepis: kurangkan satu serangan depan 60% selepas DEF (min 1) dan balas kipas ×1.9; belakang dan kawasan tidak
  at('khabar'); g.player.ilmu.push('tepis'); const bear = g.enemies.find((e) => e.type === 'beruang_liar'); g.enemies = [bear];
  Object.assign(g.player, { x: bear.x, y: bear.y + 30, face: [0, -1], energy: 100, hp: 50, inv: 0 }); bear.atkCd = 0; bear.hp = bear.maxHp;
  const raw = Math.max(0, g.bal.enemies.beruang_liar.atk - g.def), cut = Math.max(1, Math.round(raw * 0.4));
  step(2); n = 0; while (bear.act && n++ < 300) { if (bear.act.fase === 'amaran' && bear.act.t > 0.7 && !g.player.tepis && g.skillState(sk('tepis')) === 'ok') g.cast('tepis'); g.player.inv = Math.min(g.player.inv, 0); step(1); }
  ok(50 - g.player.hp === cut, `Tepis: kerosakan ${50 - g.player.hp} (jangka ${cut} daripada ${raw})`);
  ok(bear.maxHp - bear.hp === Math.round((g.atk + 1) * 1.9), `balas Tepis ${bear.maxHp - bear.hp} (jangka ${Math.round((g.atk + 1) * 1.9)})`);
  // belakang: tidak dikurangkan
  bear.act = null; bear.atkCd = 0; Object.assign(g.player, { x: bear.x, y: bear.y + 30, face: [0, 1], hp: 50, inv: 0, energy: 100, kx: 0, ky: 0 }); g.player.cds = {};
  step(2); n = 0; while (bear.act && n++ < 300) { if (bear.act.fase === 'amaran' && bear.act.t > 0.7 && !g.player.tepis && g.skillState(sk('tepis')) === 'ok') g.cast('tepis'); step(1); }
  ok(50 - g.player.hp === raw, `Tepis serangan belakang: ${50 - g.player.hp}`);
  // gagal tetap guna tenaga
  g.player.cds = {}; g.player.energy = 100; g.cast('tepis'); ok(g.player.energy === 100 - sk('tepis').cost, 'Tepis tak guna tenaga'); step(40);
  // gelombang kawasan bos tidak ditepis
  ok(!/pukulDepan/.test(g.updateSlam.toString()), 'hentak bos melalui Tepis');

  // 6. Paut (data sahaja, terkunci): satu hentaman ×1.25, musuh biasa perlahan 35% selama 2 s, bos tidak
  at('pulang'); g.player.ilmu.push('paut'); const ps = lawan('slime', 224, 564), pb = lawan('boss', 224, 570); ps.hp = ps.maxHp = 99; g.enemies = [ps, pb];
  Object.assign(g.player, { x: 224, y: 536, face: [0, 1], energy: 100 }); const bh = pb.hp; g.cast('paut');
  ok(99 - ps.hp === Math.round((g.atk + 1) * 1.25) && pb.hp < bh, `Paut kena: ${99 - ps.hp}, bos ${bh - pb.hp}`);
  ok(ps.lambat === 2 && !pb.lambat, 'Paut perlahan bos atau tak perlahan lendir');

  // 7. slot ilmu: Beg → Ilmu, tiada pendua, luar tempur, simpan/muat, simpanan rosak
  at('nek'); g.player.ilmu = ['spin', 'dash', 'wave', 'serong']; g.enemies = [];
  ok(!g.setSlot(0, 'patuk'), 'pasang ilmu yang belum dipelajari');
  ok(g.setSlot(1, 'serong') && g.player.slot.join() === 'spin,serong,wave', `pasang Serong: ${g.player.slot}`);
  ok(g.setSlot(0, 'serong') && g.player.slot.join() === 'serong,spin,wave', `tukar tempat tanpa pendua: ${g.player.slot}`);
  g.player.cds = { serong: 2.5 }; g.update(1 / 60, { x: 0, y: 0, skill: 0 }); ok(g.player.cds.serong < 2.5 && g.player.energy === g.bal.player.energy, 'sela ikut ID: butang 1 guna ilmu dalam sela');
  g.player.cds = {}; g.player.energy = 100; g.update(1 / 60, { x: 0, y: 0, skill: 0 }); ok(g.player.cds.serong === sk('serong').cooldown, 'butang 1 tak guna slot');
  step(30); lawan('slime', g.player.x + 20, g.player.y); ok(!g.setSlot(2, 'serong') && g.player.slot[2] === 'wave', 'tukar slot semasa tempur');
  g.enemies = []; const sv = JSON.parse(JSON.stringify(g.save())); ok(sv.player.slot.join() === 'serong,spin,wave', 'slot tak disimpan');
  g.load(sv); ok(g.player.slot.join() === 'serong,spin,wave' && g.player.ilmu.includes('spin'), 'slot hilang selepas muat');
  sv.player.slot = ['spin', 'spin', 'bukan']; g.load(sv); ok(g.player.slot.join() === 'spin,dash,wave', `slot rosak: ${g.player.slot}`);
  delete sv.player.slot; g.load(sv); ok(g.player.slot.join() === 'spin,dash,wave', 'simpanan tanpa slot');

  g.rand = rand; g.load(keep);
  return out.length ? out.join('\n') : 'ok: syarat, bayar bila lulus, latihan, serong, patuk, tepis, paut (terkunci), slot ilmu';
}
