// Ujian guru dan haiwan liar: syarat muncul, bahan, muncul semula, simpanan, jual lebihan, amaran, kawasan larangan, dialog.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_liar.js')).run()
export function run() {
  const R = window.__rpg, g = R.game, out = [], keep = g.save(), rand = g.rand;
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const at = (stage, map = 'kampung', extra = {}) => {
    g.reset(); const s = g.save(); s.misi = g.misi.fromStage(g.stageOf(stage), 0); s.map = map;
    Object.assign(s.player, { x: 224, y: 536, level: 3, maxHp: 42, hp: 42, atk: 5 }, extra); g.load(s);
  };
  const of = (type) => g.enemies.filter((e) => e.type === type);
  const step = (n, input = {}) => { for (let i = 0; i < n; i++) g.update(1 / 60, { x: 0, y: 0, ...input }); };

  // 1. syarat muncul: anjing selepas lapor, beruang selepas pulang, ular (Paya) selepas nek
  at('lapor'); ok(of('anjing_liar').length === 0, 'anjing muncul sebelum lapor');
  g.advance('lapor'); ok(of('anjing_liar').length === 3, `anjing selepas lapor: ${of('anjing_liar').length}`);
  ok(of('beruang_liar').length === 0, 'beruang sebelum pulang');
  at('khabar'); ok(of('beruang_liar').length === 2 && of('anjing_liar').length === 3, 'beruang selepas pulang');
  at('teratai', 'paya'); ok(of('ular').length === 3, `ular di paya: ${of('ular').length}`);
  at('khabar', 'paya'); ok(of('ular').length === 0, 'ular sebelum nek');

  // 2. bahan: 1 dijamin + peluang; TUAH dihadkan 50%; tidak dikira dalam objektif lendir
  at('lendir'); g.advance('lendir', 0); g.misi.selesai.add('lapor'); g.syncLiar();
  const dog = of('anjing_liar')[0], gold = g.player.gold, xp = g.player.xp;
  g.rand = () => 0.99; g.kill(dog); ok(g.player.bag.taring_anjing === 1, `taring dijamin: ${g.player.bag.taring_anjing}`);
  ok(g.player.gold === gold && g.pickups.filter((c) => c.type === 'coin').length === 1, 'syiling anjing 1');
  ok(g.player.xp === xp + 5 || g.player.level > 3, 'XP anjing 5');
  ok(g.misi.count('lendir') === 0, 'anjing dikira sebagai lendir');
  g.rand = () => 0.2; g.kill(of('anjing_liar')[1]); ok(g.player.bag.taring_anjing === 3, `peluang kedua 25%: ${g.player.bag.taring_anjing}`);
  g.player.stat.tuah = 12; g.rand = () => 0.4; g.kill(of('anjing_liar')[2]); ok(g.player.bag.taring_anjing === 5, `TUAH 12 tak naikkan peluang kedua: ${g.player.bag.taring_anjing}`); // 0.25 x 1.9 = 0.475
  g.player.stat.tuah = 3; const D = g.derive; g.derive = (...a) => ({ ...D.apply(g, a), luck: 9 }); g.rand = () => 0.55; g.loot(dog, 'taring_anjing', 0.25); ok(g.player.bag.taring_anjing === 6, 'had 50% peluang kedua'); g.derive = D; g.rand = rand;

  // 3. muncul semula: kekal mati selepas simpan/muat dan tukar peta, muncul selepas 26 s bila pemain jauh
  const s1 = g.save(); ok(Object.keys(s1.liar).length === 3, `rekod mati: ${JSON.stringify(s1.liar)}`);
  g.load(JSON.parse(JSON.stringify(s1))); ok(of('anjing_liar').every((e) => e.dead), 'anjing hidup semula melalui muat semula');
  g.enter('paya', 384, 80); g.enter('kampung', 240, 696); ok(of('anjing_liar').every((e) => e.dead), 'anjing hidup semula melalui tukar peta');
  Object.assign(g.player, { x: 240, y: 696 }); step(60 * 27); ok(of('anjing_liar').every((e) => !e.dead), 'anjing tak muncul semula selepas 26 s');
  ok(Object.keys(g.save().liar).length === 0, 'rekod mati tak dibuang');

  // 4. Pak Besi beli lebihan sahaja (kedai Kampung hidup); harga tetap
  g.player.bag.taring_anjing = 5; const perlu = g.bahanPerlu('taring_anjing'), g0 = g.player.gold;
  let sold = 0; while (g.kampung.jual('pakbesi', 'taring_anjing', 1, g.kampung.nonce).ok) sold++;
  ok(sold === Math.max(0, 5 - perlu) && g.player.gold === g0 + sold, `jual lebihan: ${sold} (perlu ${perlu})`);
  ok((g.player.bag.taring_anjing || 0) === Math.min(5, perlu), 'bahan diperlukan terjual');

  // 5. amaran: arah dikunci, satu hentaman sekali, tiada kerosakan sentuhan, elak menghindar
  at('khabar'); const bear = of('beruang_liar')[0]; g.enemies = [bear];
  Object.assign(g.player, { x: bear.home.x, y: bear.home.y + 30, hp: 42, inv: 0 }); bear.atkCd = 0; step(2);
  ok(bear.act?.fase === 'amaran', `beruang tak beri amaran: ${bear.act?.fase}`);
  const dir = [...bear.act.dir]; g.player.x += 12; step(10); ok(bear.act.dir[0] === dir[0] && bear.act.dir[1] === dir[1], 'arah amaran berubah');
  g.player.x -= 12; const hp0 = g.player.hp; step(50);
  ok(hp0 - g.player.hp === 0, 'kerosakan semasa amaran');
  let n = 0; while (bear.act?.fase !== 'pulih' && n++ < 60) { g.player.inv = 0; step(1); }
  ok(hp0 - g.player.hp === 12, `beruang ATK 12 sekali: ${hp0 - g.player.hp}`);
  const hp1 = g.player.hp; g.player.inv = 0; step(30); ok(g.player.hp === hp1, 'kerosakan sentuhan semasa pulih');
  g.player.equip.baju = 'baju_besi'; g.player.bag.baju_besi = 1; Object.assign(g.player, { x: bear.x, y: bear.y + 30, hp: 42, kx: 0, ky: 0 }); bear.act = null; bear.atkCd = 0; step(2); n = 0;
  while (bear.act && n++ < 200) { g.player.inv = 0; step(1); } ok(42 - g.player.hp === 9, `Baju Besi: pukulan beruang ${42 - g.player.hp}`);
  bear.act = null; bear.atkCd = 0; Object.assign(g.player, { x: bear.x, y: bear.y + 30, hp: 42, kx: 0, ky: 0, inv: 0 }); step(2); n = 0; // elak pada saat akhir: kebal, tiada kerosakan
  while (bear.act?.fase === 'amaran' && n++ < 200) { if (bear.act.t > 0.95 && !g.player.dash) g.dodge({ x: 1, y: 0 }); step(1); }
  step(20); ok(g.player.hp === 42, `elak tak menghindar hempas: ${42 - g.player.hp}`);

  // 6. tunggu corak musuh lain dalam 48 unit selesai
  at('khabar'); const [b1, b2] = of('beruang_liar'); g.enemies = [b1, b2];
  Object.assign(b2, { x: b1.x + 20, y: b1.y }); b1.act = { fase: 'amaran', t: 0, dir: [0, 1], hit: false }; b2.atkCd = 0;
  Object.assign(g.player, { x: b2.x, y: b2.y + 25 }); g.updateLiar(b2, g.bal.enemies.beruang_liar, 25, 0, 1 / 60);
  ok(!b2.act, 'amaran bertindih dengan musuh lain');

  // 7. kawasan larangan: anjing tak ikut pemain ke laman Pak Jali, kembali selepas 72 unit
  at('raja'); const d2 = of('anjing_liar')[0]; g.enemies = [d2]; const jali = g.npcs.find((x) => x.id === 'jali');
  let near = 1e9, far = 0;
  for (let t = 0; t < 60 * 12; t++) { const k = t / (60 * 12); Object.assign(g.player, { x: d2.home.x + (jali.x - d2.home.x) * k, y: d2.home.y + (jali.y - d2.home.y) * k, hp: 42, inv: 1 }); step(1); near = Math.min(near, Math.hypot(d2.x - jali.x, d2.y - jali.y)); far = Math.max(far, Math.hypot(d2.x - d2.home.x, d2.y - d2.home.y)); }
  ok(near >= 40, `anjing masuk laman Pak Jali: ${near.toFixed(0)}`); ok(far < 72 + 40, `anjing terlalu jauh dari sarang: ${far.toFixed(0)}`);

  // 8. guru: tempat, arah, dialog ikut langkah, pemerhatian tongkat sekali, tiada nama dalang
  at('mula'); const J = g.npcs.find((x) => x.id === 'jali'), S = g.npcs.find((x) => x.id === 'seri');
  ok(J.x === 104 && J.y === 520 && J.face[0] === 1 && S.x === 280 && S.y === 632 && S.face[1] < 0 && S.face[0] < 0, 'tempat/arah guru');
  ok(g.npcSprite(J) === 'jali', 'tongkat bergetah sebelum lapor');
  at('raja'); ok(g.npcSprite(J) === 'jali_getah' && /getah pokok/i.test(g.bual(J).lines.join(' ')), 'getah tongkat selepas lapor');
  at('pulang'); Object.assign(g.player, { x: J.x + 14, y: J.y }); const d = g.interact();
  ok(d.lines.some((l) => /retak/.test(l)) && d.lines.some((l) => /melekit/.test(l)), 'periksa tongkat selepas peti'); d.after?.();
  ok(g.misi.petunjuk.has('p.tongkat') && g.misi.clues.find((c) => c.id === 'p.tongkat').jenis === 'dilihat', 'pemerhatian tongkat tak direkod');
  ok(!g.interact().lines.some((l) => /retak/.test(l)), 'periksa tongkat berulang');
  const s2 = g.save(); g.load(s2); ok(g.misi.petunjuk.has('p.tongkat'), 'pemerhatian hilang selepas muat');
  ok(!g.story.petunjuk.some((c) => c.id === 'p.tongkat'), 'story.petunjuk diubah');
  at('teratai'); ok(/Nek yang pilih tempatnya/.test(g.bual(S).lines.join(' ')), 'Cik Seri selepas nek');
  g.misi.selesai.add('bubu_lapor'); ok(/simpul/.test(g.bual(S).lines.join(' ')), 'Cik Seri selepas bubu_lapor');
  ok(!/awang|pendayung|cincin/i.test(JSON.stringify([J.bual, J.periksa, S.bual, g.misi.clues.find((c) => c.id === 'p.tongkat')])), 'nama dalang atau petunjuk cincin dalam dialog guru');

  // 9. ular yang berehat dekat Nek tidak menyekat belajar (bot: belajar wave); ular yang memburu menyekat
  at('buaya', 'paya'); const nek = g.npcs.find((n) => n.id === 'nek'), ul = of('ular')[0];
  Object.assign(g.player, { x: nek.x, y: nek.y + 20 }); Object.assign(ul, { x: nek.x + 60, y: nek.y + 100, hunt: false, act: null });
  g.enemies = g.enemies.filter((e) => e === ul || Math.hypot(e.x - g.player.x, e.y - g.player.y) > 160);
  ok(!g.fighting, 'ular berehat 115 unit dikira bertempur');
  const pw = g.skills.find((s) => s.id === 'wave'); g.gain('keris_pusaka');
  ok(g.learn(nek, 'wave'), 'tak boleh belajar Semangat Keris dengan ular berehat berdekatan'); g.endLatihan();
  ul.hunt = true; ok(g.fighting, 'ular memburu tidak dikira bertempur'); ul.hunt = false; ul.act = { fase: 'amaran', t: 0, dir: [0, -1] }; ok(g.fighting, 'ular beri amaran tidak dikira bertempur');
  // ular yang mematuk ketika pemain lalu, kemudian pulih 106 unit di belakang semasa pemain sampai di Nek: bukan bertempur
  Object.assign(ul, { x: nek.x + 30, y: nek.y + 120, hunt: true, pulang: false, act: { fase: 'pulih', t: 0, dir: [0, -1], hit: true } });
  step(1); ok(ul.act?.fase === 'pulih' && !ul.hunt && !g.fighting, `ular pulih jauh dikira bertempur (hunt ${ul.hunt})`);
  ok(g.learn(nek, 'wave'), 'tak boleh belajar Semangat Keris dengan ular pulih jauh'); g.endLatihan();
  Object.assign(g.player, { x: ul.x, y: ul.y - 30 }); ul.act = { fase: 'pulih', t: 0, dir: [0, -1], hit: true }; step(1);
  ok(ul.hunt && g.fighting, 'ular pulih di sebelah pemain tidak dikira bertempur');

  g.rand = rand; g.load(keep);
  return out.length ? out.join('\n') : 'ok: muncul, bahan, muncul semula, simpanan, jual, amaran, kawasan, guru';
}
