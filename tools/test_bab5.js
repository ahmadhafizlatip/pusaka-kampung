// Ujian penerimaan Bab 5 (Tambang Terakhir): peta Jeti Lama, jalan utara Kampung (berkunci dengan sebab), Din, pertukaran
// kedai (Pendayung tutup, Bekal Din di jeti dan peti layan diri di paya), tambatan sampan, palang gua bebas urutan (semua
// enam urutan, muat pada setiap takuk), air pasang, ketam gua, Belut Gergasi (air lawan pelantar, terdampar x1.5, tak
// boleh diserang ketika menyelam, keluar kolam), separuh cincin ke dulang, daftar, cantuman cincin, dua sampingan,
// simpanan v5, hujung sementara, kamera tidak berpusing dalam dialog dan nama dalang tersembunyi.
// Guna: buka http://127.0.0.1:8141, mula game, kemudian: (await import('/tools/test_bab5.js')).run()
// Kit tanpa latihan (laju 78, jarak 27) dari palang hingga belut: await (await import('/tools/test_bab5.js')).belut()
import { prep, upto, press, frames, through, stand, choose } from './test_bab12.js';
import { sedia } from './bot.js';
import { SUSUN } from '../js/peta.js';

const R = () => window.__rpg;
const SECRET = /awang/i;
const B5 = ['din_pelan', 'sampan_lepas', 'aras_palang', 'belut_jatuh', 'daftar_baca', 'cincin_padan'];
const c = (x) => x * 16 + 8; // pusat petak
const PALANG = ['palang_kiri', 'palang_tengah', 'palang_kanan'];
const urutan = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => urutan([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

export function run() {
  sedia(R());
  const { game: g, ui, view } = R(), m = g.misi, S = g.story, out = [], info = [];
  const ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const npc = (id, map = g.mapId) => g.worlds[map].npcs.find((n) => n.id === id);
  const upd = (n, input = {}) => { for (let i = 0; i < n; i++) g.update(1 / 60, { x: 0, y: 0, ...input }); };
  const W = g.worlds.jeti?.map, T = (x, y) => W.ground[y][x];
  const obj = (t, f = () => true) => g.worlds.jeti.objects.filter((o) => o.type === t && f(o));
  const ev = []; const emit0 = g.emit; g.emit = (e, d) => { ev.push([e, d]); emit0.call(g, e, d); };
  const had = (e) => ev.some(([x]) => x === e);
  const tk = S.titik;

  // 1. struktur cerita, peta dan imbangan
  const i0 = m.mainLine.indexOf('pelan_cantum');
  ok(m.mainLine.slice(i0 + 1, m.mainLine.indexOf('cincin_padan') + 1).join() === B5.join(), `urutan Bab 5 ${m.mainLine.slice(i0 + 1)}`);
  ok(m.quests.bab5?.perlu.join() === 'bab4' && m.quests.bab5.pemberi === 'din' && m.quests.bab5.bab === 'Bab 5 · Tambang Terakhir', 'misi Bab 5');
  ok(m.quests.s_baju.perluLangkah === 'din_pelan' && m.quests.s_buritan.perluLangkah === 'sampan_lepas', 'sampingan Bab 5');
  const clues = ['p.jeriji', 'p.ibu', 'p.sisik07', 'p.pinjam', 'p.loceng', 'p.banjir'];
  ok(clues.every((id) => S.petunjuk.some((x) => x.id === id && x.bukti)) && new Set(S.petunjuk.map((x) => x.id)).size === S.petunjuk.length, 'petunjuk Bab 5');
  ok(W && W.ground.length === 48 && W.ground.every((r) => r.length === 48) && W.siang && W.hari === 5 && W.name === 'Jeti Lama', 'peta jeti 48 × 48, siang, hari 5');
  ok(W.spawn.x === c(24) && W.spawn.y === c(42) && Math.abs(npc('din', 'jeti')?.x - c(24)) <= 24 && npc('din', 'jeti').y === c(38), 'tiba (24,42), Din di titian (24,38)');
  ok([[24, 42], [24, 38], [12, 36], [35, 36], [24, 30], [24, 26]].every(([x, y]) => 'em,'.includes(T(x, y))) && [[10, 22], [38, 22], [24, 20]].every(([x, y]) => 'rz'.includes(T(x, y))), 'titian, jeti, gua');
  ok([[15, 10], [24, 7], [32, 11]].every(([x, y]) => [-2, 0, 2].every((d) => T(x + d, y + d) === 'o')) && T(24, 12) === 'a' && T(20, 13) === 'a', 'kolam: tiga pelantar 5 × 5, air cetek');
  ok(tk.tambat.x === c(24) && tk.tambat.y === c(30) && tk.daftar.x === c(12) && tk.daftar.y === c(35) && tk.dulang.x === c(14) && tk.buritan.x === c(35) && tk.buritan.y === c(36), 'titik tambat, daftar, dulang, buritan');
  ok(PALANG.every((id) => tk[id].peta === 'jeti' && tk[id].y === c(22)) && obj('palang_gua').length === 3 && obj('batu_takuk').length === 3, 'tiga palang dan batu takuk');
  ok(W.boss.type === 'belut_gergasi' && W.pelantar.pusat.length === 3 && W.enemies.map((e) => `${e.type}@${(e.x - 8) / 16},${(e.y - 8) / 16}:${e.selepas}`).join() === 'ketam_gua@8,18:sampan_lepas,ketam_gua@40,18:sampan_lepas', 'belut, ketam di ceruk (8,18) (40,18)');
  const KG = g.bal.enemies.ketam_gua, BL = g.bal.enemies.belut_gergasi;
  ok([KG.hp, KG.atk, KG.speed, KG.sight, KG.radius, KG.xp, KG.gold[0], KG.respawn].join('/') === '58/13/38/52/8/14/3/40' && KG.leash === 56 && KG.drops[0].join() === 'ubat_akar,0.15' && KG.serang.wind === 0.9 && KG.serang.arc === 100 && KG.serang.radius === 32 && KG.serang.rest === 1.2, 'imbangan ketam_gua');
  ok([BL.hp, BL.atk, BL.speed, BL.radius, BL.xp, BL.gold[0], BL.respawn].join('/') === '680/21/40/14/95/40/0' && BL.boss && !BL.drops.length, 'imbangan Belut Gergasi');
  ok(BL.belut.riak === 1.2 && BL.belut.kunci === 0.7 && BL.belut.sambar === 176 && BL.belut.laju === 300 && BL.belut.lebar === 24 && BL.belut.terdampar === 2.5 && BL.belut.lemah === 1.5 && BL.belut.timbul === 1.5, 'corak belut');

  // 2. jalan utara Kampung: tertutup dengan sebab sebelum Bab 5, terbuka selepas pelan; lorong selatan pulang
  const KW = g.worlds.kampung.map, keJ = KW.exits.find((x) => x.to === 'jeti'), keK = W.exits.find((x) => x.to === 'kampung');
  ok(keJ && keJ.y < 16 && keJ.needs === 'din_pelan' && keJ.kunci && keJ.tx === W.spawn.x && keJ.ty === W.spawn.y && [0, 6, 12, 20].every((y) => KW.ground[y][14] === ',' && KW.ground[y][15] === ','), 'jalan utara Kampung ke Jeti Lama');
  ok(keK && W.exits.filter((x) => x.to !== 'bukit').length === 1 && [44, 45, 46, 47].every((y) => T(24, y) === ','), 'lorong selatan jeti');
  const jalan = (x, y, dx, dy, n = 90) => { Object.assign(g.player, { x, y }); const id = g.mapId; for (let i = 0; i < n && g.mapId === id; i++) upd(1, { x: dx, y: dy }); };
  prep({ done: upto('pelan_cantum') }); ev.length = 0; jalan(keJ.x, 40, 0, -1);
  ok(g.mapId === 'kampung' && ev.find(([e]) => e === 'exitLocked')?.[1]?.kunci === keJ.kunci, `pintu utara terkunci sebelum Bab 5: ${g.mapId}`);
  prep({ done: upto('din_pelan') });
  stand(npc('tok')); press('KeyE'); ok(/utara/.test(ui.line?.text || ''), `Tok tunjuk jalan utara: ${ui.line?.text}`); through();
  ok(g.pintuKe('jeti') === keJ && g.props().some((o) => o.id === 'pintu' && o.x === keJ.x && o.mark === 'utama'), 'tanda pintu utara');
  ev.length = 0; jalan(keJ.x, 40, 0, -1);
  ok(g.mapId === 'jeti' && g.player.x === W.spawn.x && g.player.y === W.spawn.y && g.jelajah.has('jeti') && had('jumpa'), `jalan ke Jeti ${g.mapId}`);
  ok(g.kawasan === 'jeti' && !g.blocked(g.player.x, g.player.y, 5), 'kawasan jeti');
  jalan(keK.x, keK.y - 30, 0, 1);
  ok(g.mapId === 'kampung' && g.player.x === keK.tx && g.player.y === keK.ty && !g.blocked(g.player.x, g.player.y, 5), `lorong selatan pulang ${g.mapId} ${g.player.x},${g.player.y}`);

  // 3. Din (kamera tidak berpusing semasa dialog), pertukaran kedai
  prep({ done: upto('din_pelan'), map: 'jeti' });
  ok(g.worlds.paya.npcs.some((n) => n.id === 'awang') && !g.worlds.paya.npcs.some((n) => n.id === 'peti_bekal'), 'Pendayung masih di paya sebelum Din');
  stand(npc('din')); press('KeyE');
  ok(ui.dialog?.name === 'Din' && ui.line?.text === m.steps.din_pelan.lines[0], `Din bercakap ${ui.line?.who}: ${ui.line?.text}`);
  const a0 = view.cam.a; press('KeyQ'); press('KeyR'); press('KeyQ'); frames(30); ok(Math.abs(view.cam.a - a0) < 1e-6 && ui.dialog, `kamera kekal semasa dialog Din ${a0}→${view.cam.a}`);
  through(); ok(m.done('din_pelan') && m.main.step.id === 'sampan_lepas', 'din_pelan');
  ok(!g.worlds.paya.npcs.some((n) => n.id === 'awang') && g.worlds.paya.npcs.some((n) => n.id === 'peti_bekal'), 'Pendayung tutup kedai, peti bekal di paya');
  const peti = g.worlds.paya.npcs.find((n) => n.id === 'peti_bekal'), din = npc('din');
  ok(peti.shop === 'Bekal Din' && din.shop === 'Bekal Din' && g.goods(peti).join() === S.npcs.awang.goods.join() && g.goods(din).join() === S.npcs.awang.goods.join(), 'Bekal Din: barang sama dengan kedai lama');
  ev.length = 0; stand(npc('din')); press('KeyE'); ok(choose('Kedai'), `menu Din: ${ui.dialog?.choice?.map((x) => x.label)}`); frames(1);
  ok(ev.some(([e, d]) => e === 'shop' && d.id === 'din'), 'kedai Bekal Din di jeti'); if (ui.panel) ui.closePanel();
  g.enter('paya', peti.x, peti.y + 16); ev.length = 0; stand(peti); press('KeyE'); through(); frames(1);
  ok(ev.some(([e, d]) => e === 'shop' && d.id === 'peti_bekal'), 'peti layan diri di paya membuka Bekal Din'); if (ui.panel) ui.closePanel();
  const k0 = g.player.bag.kuih || 0; g.player.gold = 50; ok(g.buy('kuih', peti) && g.player.bag.kuih === k0 + 1, 'beli kuih dari peti');
  { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); ok(g.worlds.paya.npcs.some((n) => n.id === 'peti_bekal') && !g.worlds.paya.npcs.some((n) => n.id === 'awang'), 'kedai berpindah kekal selepas muat'); }

  // 4. tambatan sampan: sampan melintang menghalang jeti; tali dipotong, sampan hanyut, lorong ke gua terbuka, ketam muncul
  prep({ done: upto('sampan_lepas'), map: 'jeti' });
  const lintang = obj('sampan', (o) => o.hilang === 'sampan_lepas')[0], hanyut = obj('sampan', (o) => o.muncul === 'sampan_lepas')[0];
  ok(g.blocked(c(24), c(29), 5) && g.active(lintang) && !g.active(hanyut), 'sampan melintang menghalang lorong');
  ok(!g.enemies.some((e) => e.type === 'ketam_gua'), 'tiada ketam sebelum tali putus');
  stand(tk.tambat); ok(g.nearby()?.kind === 'titik' && g.nearby().o.kata === tk.tambat.kata, `tambat ${g.nearby()?.kind}`);
  press('KeyE'); const sp = []; for (let i = 0; i < 10 && ui.dialog; i++) { sp.push(ui.line?.text); press('KeyE'); }
  ok(m.done('sampan_lepas') && sp.some((t) => /Kiri dua, tengah satu, kanan tiga/.test(t)), `sampan_lepas: ${sp}`);
  ok(!g.blocked(c(24), c(29), 5) && !g.active(lintang) && g.active(hanyut) && g.enemies.filter((e) => e.type === 'ketam_gua').length === 2, 'sampan hanyut, lorong terbuka, dua ketam');
  ok(g.blocked(c(24), c(19), 5), 'air pasang menutup tangga sebelum palang');

  // 5. palang gua: setiap E naik satu takuk tanpa dialog, kunci bila sama dengan tanda; semua enam urutan; muat pada setiap takuk
  const st = m.steps.aras_palang;
  let enam = 0;
  for (const turut of urutan(PALANG)) {
    prep({ done: upto('aras_palang'), map: 'jeti' }); g.enemies = [];
    for (const id of turut) {
      stand(tk[id]);
      for (let n = 0; n < 4 && !m.sasaranOf('aras_palang').includes(id); n++) { press('KeyE'); if (ui.dialog) through(); }
    }
    if (m.done('aras_palang')) enam++;
    else out.push(`GAGAL: urutan ${turut} ${m.sasaranOf('aras_palang')}`);
  }
  ok(enam === 6, `enam urutan palang: ${enam}`);
  prep({ done: upto('aras_palang'), map: 'jeti' }); g.enemies = []; ev.length = 0;
  stand(tk.palang_kanan); press('KeyE');
  ok(!ui.dialog && m.aras.palang_kanan === 1 && ev.some(([e, d]) => e === 'tuil' && d.n === 1 && d.mahu === 3), 'E pertama: aras 1 / tanda 3, tiada dialog');
  const rupa = () => g.rupa(obj('palang_gua', (o) => o.palang === 'palang_kanan')[0]);
  ok(rupa() === 'palang_gua1' && g.rupa(obj('batu_takuk', (o) => o.takuk === 'palang_kanan')[0]) === 'batu_takuk3', `rupa palang ${rupa()}`);
  for (let n = 0; n <= 2; n++) { // muat pada setiap takuk (0 dari simpanan lama tanpa takuk, kemudian 1 dan 2)
    const s = JSON.parse(JSON.stringify(g.save())); if (!n) delete s.misi.aras; g.load(s);
    ok((m.aras.palang_kanan || 0) === n && rupa() === `palang_gua${n}`, `muat pada takuk ${n}: ${m.aras.palang_kanan} ${rupa()}`);
    g.enemies = []; stand(tk.palang_kanan); press('KeyE');
  }
  const kl = []; for (let i = 0; i < 6 && ui.dialog; i++) { kl.push(ui.line?.text); press('KeyE'); }
  { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); ok(m.aras.palang_kanan === 3 && rupa() === 'palang_gua3' && m.sasaranOf('aras_palang').join() === 'palang_kanan', 'muat pada takuk 3: terkunci'); }
  ok(kl[0] === 'Aras 3 / Tanda 3' && kl.includes('[Palang terkunci.]') && m.sasaranOf('aras_palang').join() === 'palang_kanan', `kunci kanan: ${kl}`);
  stand(tk.palang_kanan); press('KeyE'); ok(!ui.dialog && m.aras.palang_kanan === 3 && rupa() === 'palang_gua3', 'palang terkunci tidak berubah');
  { const s = JSON.parse(JSON.stringify(g.save())); s.misi.aras = { palang_kiri: 9, palang_x: 1, palang_tengah: 1 }; g.load(s); ok(m.aras.palang_kiri === undefined && m.aras.palang_x === undefined && m.aras.palang_tengah === 1 && m.sasaranOf('aras_palang').join() === 'palang_kanan', `takuk rosak dibuang ${JSON.stringify(m.aras)}`); }
  ok(g.hits(m.main.step, 'titik', g.terdekat(m.main.step)) && g.petaLangkah(m.main.step) === 'jeti', 'tanda palang terdekat belum selesai');
  for (const id of ['palang_tengah', 'palang_kiri']) { stand(tk[id]); for (let n = 0; n < 4 && !m.sasaranOf('aras_palang').includes(id); n++) { press('KeyE'); if (ui.dialog) through(); } }
  ok(m.done('aras_palang') && !g.blocked(c(24), c(19), 5) && m.main.step.id === 'belut_jatuh', 'air surut, tangga terbuka');
  ok(st.lines.some((l) => /Naik atas batu/.test(l.teks || l[1] || '')), 'amaran Din: naik atas batu');

  // 6. ketam gua: amaran kipas, satu serangan
  prep({ done: upto('aras_palang'), map: 'jeti', x: c(10), y: c(20) }); const kt = g.enemies.find((e) => e.type === 'ketam_gua' && e.x < 300);
  ev.length = 0; Object.assign(g.player, { x: kt.x + 4, y: kt.y + 18, inv: 0 }); const hk = g.player.hp; upd(360);
  ok(had('amaran') && g.player.hp < hk, `ketam: amaran dan sepit ${hk}→${g.player.hp}`);

  // 7. Belut Gergasi
  prep({ done: upto('belut_jatuh'), map: 'jeti' }); g.rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const e = () => g.enemies.find((x) => x.type === 'belut_gergasi' && !x.dead);
  const P = W.pelantar.pusat;
  ok(!!e() && !e().fasa && !g.bossNear, 'belut menunggu di sarang, tiada bar');
  const tunggu = (f, n = 900) => { for (let i = 0; i < n && !f(); i++) { g.player.inv = Math.min(g.player.inv, 0.01); upd(1); } return f(); };
  // atas pelantar: tidak terkena, kepala terdampar di tepi pelantar terdekat
  Object.assign(g.player, { x: P[1][0], y: P[1][1], hp: g.maxHp }); upd(1);
  ok(e().fasa === 'selam' && g.bossNear === e(), `pertarungan bermula masuk kolam: ${e().fasa}`);
  ok(!g.dalamAir(g.player), 'pemain di pelantar kering');
  const hpS = e().hp; g.strike(e(), 1); ok(e().hp === hpS, 'tak boleh diserang ketika menyelam');
  ok(tunggu(() => e().fasa === 'riak') && had('riak'), 'riak');
  ok(tunggu(() => e().act?.kunci) && Math.abs(e().t - BL.belut.kunci) < 0.05, `arah dikunci pada ${e().t.toFixed(2)} s`);
  const hpP = g.player.hp; ok(tunggu(() => e().fasa === 'terdampar') && g.player.hp === hpP, `pelantar melindungi kaki: HP ${hpP}→${g.player.hp}`);
  { const q = e(), h = 2.5 * 16, [cx, cy] = P[1], dx = Math.max(Math.abs(q.ke.x - cx) - h, 0), dy = Math.max(Math.abs(q.ke.y - cy) - h, 0); ok(Math.hypot(dx, dy) < 12, `kepala di tepi pelantar terdekat (${q.ke.x | 0},${q.ke.y | 0})`); }
  upd(20); g.player.atk += 40; const lemah = e().lemah, hpT = e().hp; g.strike(e(), 1); const dT = hpT - e().hp;
  ok(tunggu(() => e().fasa === 'timbul'), 'badan timbul selepas 2.5 s'); const hpU = e().hp; g.strike(e(), 1); const dU = hpU - e().hp;
  ok(lemah === 1.5 && dU > 0 && Math.abs(dT / dU - 1.5) < 0.2, `terdampar x1.5 (${dT}) timbul x1 (${dU})`);
  info.push(`terdampar ${dT} timbul ${dU}`);
  g.player.atk -= 40; ok(tunggu(() => e().fasa === 'selam'), 'menyelam semula');
  // dalam air: sambar kena
  const air = { x: c(20), y: c(13) }; Object.assign(g.player, { ...air, inv: 0 }); ev.length = 0;
  let kena = false; for (let i = 0; i < 900 && !kena; i++) { g.player.inv = 0; Object.assign(g.player, air); upd(1); kena = had('hurt'); }
  ok(kena && ev.find(([x]) => x === 'hurt')[1].dmg > 0, 'sambar kena pemain dalam air');
  // keluar kolam: belut pulang, HP kekal
  const hpK = e().hp; Object.assign(g.player, { x: c(24), y: c(23) }); upd(200);
  ok(!e().fasa && !g.bossNear && e().hp === hpK, `keluar kolam: kembali ke sarang, HP kekal ${e().hp}/${hpK}`);
  // tumpas: jeriji terangkat, serpihan ke dulang
  Object.assign(g.player, { x: P[1][0], y: P[1][1] }); tunggu(() => e()?.fasa === 'terdampar'); const g0 = g.player.gold, x0 = g.player.xp;
  e().hp = 1; g.strike(e(), 1); frames(1);
  ok(m.done('belut_jatuh') && m.petunjuk.has('p.jeriji') && g.player.gold >= g0 + 40 - 40 && g.hanyutT != null, 'belut_jatuh, p.jeriji');
  ok(g.rupa(obj('jeriji')[0]) === 'jeriji_buka' && g.rupa(obj('dulang')[0]) === 'dulang_cincin', 'jeriji terangkat, serpihan di dulang');
  ok(ui.dialog && /Jeriji terangkat/.test(ui.line?.text || ''), `narasi selepas belut: ${ui.line?.text}`); through();
  upd(30); ok(g.pickups.filter((p) => p.type === 'coin').length + (g.player.gold - g0) >= 40 && g.player.xp !== x0, 'ganjaran belut');

  // 8. daftar dan cantuman cincin: dua putaran, sisipan, hujung sementara
  prep({ done: upto('daftar_baca'), map: 'jeti' });
  stand(tk.daftar); press('KeyE'); const sd = []; for (let i = 0; i < 10 && ui.dialog; i++) { sd.push(R().insets.name, ui.line?.text); press('KeyE'); }
  ok(m.done('daftar_baca') && sd.includes('daftar') && m.petunjuk.has('p.ibu'), `daftar dibaca`);
  stand(tk.dulang); press('KeyE'); const sis = []; for (let i = 0; i < 10 && ui.dialog; i++) { if (R().insets.name) sis.push(R().insets.name); press('KeyE'); }
  ok(m.count('cincin_padan') === 1 && !m.done('cincin_padan') && sis.includes('cincin_180') && sis.includes('cincin_270'), `putaran 1: ${sis}`);
  press('KeyE'); for (let i = 0; i < 10 && ui.dialog; i++) { if (R().insets.name) sis.push(R().insets.name); press('KeyE'); }
  ok(m.done('cincin_padan') && sis.includes('cincin_cantum') && m.petunjuk.has('p.sisik07'), `cantum: ${[...new Set(sis)]}`);
  ok(m.main?.step.id === 'amaran' && /^Bab 5 selesai/.test(ui.endText()) && g.rupa(obj('dulang')[0]) === null, `hujung sementara: ${ui.endText()}`);
  Object.assign(g.player, { x: W.spawn.x, y: W.spawn.y }); upd(30, { y: 1 }); ok(!g.blocked(g.player.x, g.player.y, 5), 'bebas meneroka selepas tamat');
  stand(npc('din')); press('KeyE'); ok(ui.line?.text === g.reaksi('din'), `reaksi Din ${ui.line?.text}`); through();

  // 9. sampingan: Baju pinjam (selepas din_pelan), Nama di buritan (selepas sampan_lepas)
  prep({ done: upto('sampan_lepas'), map: 'jeti' });
  ok(m.current().some((x) => x.misi.id === 's_baju') && !m.current().some((x) => x.misi.id === 's_buritan'), 'Baju pinjam ditawar, buritan belum');
  stand(npc('din')); press('KeyE'); through('Baju pinjam'); ok(m.done('baju_mula') && m.petunjuk.has('p.pinjam'), 'baju_mula');
  stand(tk.jejak); press('KeyE'); through(); ok(m.done('baju_jejak'), 'baju_jejak');
  const gb = g.player.gold; stand(tk.loceng); press('KeyE'); through();
  ok(m.done('baju_tali') && g.player.gold === gb + 8 && m.petunjuk.has('p.loceng') && g.rupa(obj('loceng')[0]) === 'loceng_tali', `baju_tali +8 (${g.player.gold - gb})`);
  { const a = JSON.stringify(g.save()); g.load(JSON.parse(a)); g.load(JSON.parse(a)); g.advance('baju_tali'); ok(JSON.stringify(g.save()) === a && g.player.gold === gb + 8, 'baju_tali: simpan dua kali, ganjaran sekali'); }
  prep({ done: upto('aras_palang'), map: 'jeti' }); g.enemies = [];
  ok(m.current().some((x) => x.misi.id === 's_buritan'), 'Nama di buritan ditawar selepas sampan');
  stand(npc('din')); press('KeyE'); through('Nama di buritan'); ok(m.done('nama_mula'), 'nama_mula');
  stand(tk.buritan); press('KeyE'); through(); ok(m.done('nama_lap') && m.petunjuk.has('p.banjir') && g.rupa(obj('buritan')[0]) === 'buritan_bersih', 'nama_lap');
  const ak = g.player.bag.air_kelapa || 0; stand(npc('din')); press('KeyE'); through('Nama di buritan');
  ok(m.done('nama_lapor') && (g.player.bag.air_kelapa || 0) === ak + 1, `nama_lapor: air kelapa ${(g.player.bag.air_kelapa || 0) - ak}`);

  // 10. simpanan v5 pada setiap langkah Bab 5; jelajah lama; skrin peta
  for (const id of B5) {
    prep({ done: upto(id), map: id === 'din_pelan' ? 'kampung' : 'jeti' }); const s = JSON.parse(JSON.stringify(g.save())); delete s.jelajah; s.v = 5; delete s.misi.aras; g.load(s);
    ok(g.quest?.id === id && (id === 'din_pelan' || g.jelajah.has('jeti')) && (B5.indexOf(id) < 2 || g.jelajah.has('gua')), `v5 ${id}: ${g.quest?.id} jelajah ${[...g.jelajah]}`);
  }
  ok(SUSUN.jeti && SUSUN.jeti[1] < SUSUN.kampung[1] && g.worlds.jeti, 'skrin peta: Jeti Lama di utara Kampung');
  prep({ done: upto('cincin_padan'), map: 'jeti', x: c(24), y: c(10) }); ok(g.kawasan === 'kolam' && g.jelajah.has('kolam'), `kawasan kolam ${g.kawasan}`);
  Object.assign(g.player, { x: c(20), y: c(22) }); upd(1); ok(g.kawasan === 'gua', `kawasan gua ${g.kawasan}`);
  press('KeyM'); frames(2); ok(R().peta.on && R().peta.dikenal('jeti'), 'peta dibuka di jeti'); const petaTeks = document.getElementById('peta').textContent; press('KeyM');

  // 11. tiada nama dalang pada permukaan
  const visible = JSON.stringify([S.misi, S.petunjuk, S.quest, S.titik, S.adegan, Object.values(S.reaksi), Object.values(S.npcs).map((n) => [n.name, n.shop, n.lines]), BL.name, KG.name, petaTeks]);
  ok(!SECRET.test(visible), 'tiada nama dalang');
  g.emit = emit0; g.rand = Math.random; sedia(R());
  return out.length ? out.join('\n') : `ok: peta, jalan utara + lorong selatan, Din + kamera kekal, Bekal Din (jeti + peti paya), tambatan, palang 6 urutan + muat setiap takuk, ketam, belut [${info}] air/pelantar/selam/keluar kolam/tumpas, daftar, cincin 2 putaran, hujung sementara, dua sampingan + ganjaran sekali, simpanan v5, peta, tiada nama dalang`;
}

// Kit tanpa latihan (tiada ilmu, laju 78, jarak pukul 27) dari palang hingga cincin (ketam gua dan Belut Gergasi): masa dan pengsan
export async function belut() {
  sedia(R());
  const { game: g } = R(), b = await import('./bot.js');
  prep({ done: upto('aras_palang'), map: 'jeti' }); g.player.ilmu = []; g.bal.player.speed = 78; g.bal.player.reach = 27;
  const t0 = g.time; let pengsan = 0; const emit = g.emit; g.emit = (e, d) => { if (e === 'die') pengsan++; emit.call(g, e, d); };
  const v = b.run({ only: 'bab5', dodge: false }); g.emit = emit;
  return `${v}\nkit tanpa latihan: ${(g.time - t0).toFixed(0)} s, pengsan ${pengsan}`;
}
