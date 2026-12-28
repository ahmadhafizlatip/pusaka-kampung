// Ujian penerimaan Bab 3 (Bendang Tanpa Bayang): peta, jalan kaki Kampung-Bendang, dua pintu limpah dalam dua urutan,
// roda, Penjaga Sekam (sapuan, lingkar, denyut, perlindungan tiang, ikatan), petak kering, bab3.surat dan Paut Akar,
// dua sampingan dengan salinan awal, simpanan lama dan v5, ganjaran sekali, hujung sementara dan nama dalang tersembunyi.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_bab3.js')).run()
// Kit tanpa latihan (laju 78, jarak 27) lawan Penjaga Sekam: await (await import('/tools/test_bab3.js')).sekam()
import { STAGE_LAMA } from '../js/misi.js';
import { prep, upto, press, frames, choose, through, stand } from './test_bab12.js';
import { sedia } from './bot.js';

const R = () => window.__rpg;
const SECRET = /awang/i;
const B3 = ['tanda_air', 'dua_alur', 'arus_roda', 'sekam_jatuh', 'buka_kering', 'bab3.surat'];
const PAUT = [{ misi: 'bab3.surat', teks: 'Baca surat atuk (Bab 3)' }, { stat: 'sem', min: 5 }, { bawa: 'taring_anjing', n: 1 }, { bawa: 'kulit_ular', n: 1 }, { bawa: 'bulu_beruang', n: 1 }, { syiling: 8 }];
const c = (x) => x * 16 + 8; // pusat petak

export function run() {
  sedia(R()); // skrin tajuk, dialog atau panel yang tertinggal
  const { game: g, ui } = R(), m = g.misi, S = g.story, out = [], keep = g.save(), info = [];
  const ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const npc = (id, map = g.mapId) => g.worlds[map].npcs.find((n) => n.id === id);
  const labels = () => ui.dialog?.choice?.map((x) => x.label).join() ?? '';
  const upd = (n, input = {}) => { for (let i = 0; i < n; i++) g.update(1 / 60, { x: 0, y: 0, ...input }); };
  const W = g.worlds.bendang?.map;

  // 1. struktur cerita dan peta
  const utama = new Set(m.list.filter((q) => q.jenis === 'utama').flatMap((q) => q.sub.flatMap((x) => x.langkah)));
  ok(m.mainLine.join() === S.quest.filter((q) => utama.has(q.id)).map((q) => q.id).join(), 'mainLine ikut story.quest');
  ok(m.mainLine.slice(m.mainLine.indexOf('tamat') + 1, m.mainLine.indexOf('bab3.surat') + 1).join() === B3.join(), `urutan Bab 3 ${m.mainLine}`);
  ok(m.subs['bab3.petak']?.langkah.join() === 'buka_kering,bab3.surat' && m.quests.bab3.sub.length === 5 && m.quests.bab3.perlu.join() === 'bab2' && m.quests.bab3.pemberi === 'salmah', 'sub Bab 3');
  ok(m.quests.bab3.sub.every((s) => s.id.startsWith('bab3.') && s.tajuk === m.steps[s.langkah[0]].objective), 'tajuk sub ikut objektif pertama');
  ok(m.quests.s_kira.perluLangkah === 'tanda_air' && m.quests.s_bidan.perluLangkah === 'arus_roda' && ['s_kira', 's_bidan'].every((id) => m.quests[id].sub.length === 1 && m.quests[id].sub[0].id === `${id}.jejak`), 'sampingan Bab 3');
  const tamat = m.steps.tamat; ok(tamat.lines.length === 4 && tamat.gold === 100, 'tamat kekal 4 baris, 100 syiling');
  const clues = ['p.limpah', 'p.songsang', 'p.hulu', 'p.lakar', 'p.muatan', 'p.dakwat', 'p.bidan'];
  ok(clues.every((id) => S.petunjuk.find((x) => x.id === id)?.bukti === true) && new Set(S.petunjuk.map((x) => x.id)).size === S.petunjuk.length, 'tujuh bukti Bab 3');
  ok(S.npcs.awang.name === 'Pendayung' && S.npcs.awang.shop === 'Kedai Sampan', 'Pendayung dan Kedai Sampan');
  ok(W && W.ground.length === 48 && W.ground.every((r) => r.length === 48) && W.siang && W.hari === 3, 'peta bendang 48 × 48, siang, hari 3');
  ok(W.spawn.x === c(24) && W.spawn.y === c(42) && npc('salmah', 'bendang')?.x === c(24) && npc('salmah', 'bendang').y === c(38), 'tiba (24,42), Salmah (24,38)');
  const T = (x, y) => W.ground[y][x];
  ok([11, 23, 35].every((x) => [22, 30, 36].every((y) => 'q='.includes(T(x, y)))), 'parit x11/23/35');
  ok([[24, 42], [24, 38], [11, 34], [11, 29], [35, 29], [35, 23], [23, 23], [24, 43], [24, 44]].every(([x, y]) => ',='.includes(T(x, y))), 'jalan dan lorong masuk');
  const obj = (t, f = () => true) => g.worlds.bendang.objects.filter((o) => o.type === t && f(o));
  ok(obj('pintu_limpah').map((o) => o.x).join() === `${c(11)},${c(35)}` && obj('pintu_limpah').every((o) => o.y < c(29) && o.y >= c(27)) && S.titik.alur_b.x === c(11) && S.titik.alur_t.x === c(35) && S.titik.alur_b.y === c(29), 'pintu limpah (11,29) (35,29)');
  ok(S.titik.roda.x === c(23) && S.titik.roda.y === c(23) && S.titik.simpul.x === c(25) && S.titik.buku.x === c(27) && S.titik.buku.y === c(38), 'roda, simpul, buku timbang');
  ok(obj('tiang_jelapang').map((o) => `${(o.x - 8) / 16},${(o.y - 8) / 16}`).sort().join() === '18,15,18,9,29,15,29,9' && W.boss.x === c(23) && W.boss.y === c(12) && obj('chest', (o) => o.id === 'petak')[0]?.y === c(6), 'tiang, Penjaga, petak kering');
  const KW = g.worlds.kampung.map, keB = KW.exits.find((x) => x.to === 'bendang'), keK = W.exits.find((x) => x.to === 'kampung');
  ok(!obj('papan', (o) => o.pulang).length && obj('papan').length >= 1 && !S.jalan, 'tiada papan Pulang atau menu Ikut jalan');
  ok(keB && keB.x < 16 && keB.needs === 'tanda_air' && keB.kunci && keB.tx === W.spawn.x && keB.ty === W.spawn.y && [0, 3, 7].every((x) => ',='.includes(KW.ground[31][x]) && ',='.includes(KW.ground[32][x])), 'jalan barat Kampung ke Bendang');
  ok(keK && W.exits.length === 1 && keK.y > 46 * 16 && [44, 45, 46, 47].every((y) => T(24, y) === ',') && !g.worlds.kampung.objects.some((o) => o.x < 128 && o.y > 31 * 16 && o.y < 33 * 16 && o.solid), 'lorong selatan Bendang ke Kampung');
  const BT = g.bal.enemies.tikus_padi, BP = g.bal.enemies.penjaga_sekam;
  ok([BT.hp, BT.atk, BT.speed, BT.sight, BT.radius, BT.xp, BT.gold[0], BT.respawn].join('/') === '36/10/55/48/5/10/2/32' && BT.leash === 56 && BT.drops[0].join() === 'kuih,0.15' && BT.serang.wind === 0.7 && BT.serang.length === 36 && BT.serang.width === 10 && BT.serang.rest === 1, 'imbangan tikus_padi');
  ok([BP.hp, BP.atk, BP.speed, BP.sight, BP.radius, BP.xp, BP.gold[0], BP.respawn].join('/') === '560/14/34/180/14/80/35/0' && !BP.drops.length && BP.serang.radius === 48 && BP.serang.arc === 130 && BP.serang.wind === 0.85 && BP.serang.rest === 1, 'imbangan penjaga_sekam');
  ok(W.enemies.filter((e) => e.type === 'tikus_padi').map((e) => `${(e.x - 8) / 16},${(e.y - 8) / 16}`).join() === '6,26,40,33', 'tikus (6,26) (40,33)');

  // 2. jalan kaki: pintu barat Kampung terkunci dengan sebab sebelum tamat, terbuka selepasnya, dan lorong selatan Bendang pulang
  const ev = []; const emit0 = g.emit; g.emit = (e, d) => { ev.push([e, d]); emit0.call(g, e, d); };
  const jalan = (x, y, dx, dy, n = 90) => { Object.assign(g.player, { x, y }); for (let i = 0; i < n; i++) { const id = g.mapId; upd(1, { x: dx, y: dy }); if (g.mapId !== id) break; } };
  prep({ done: upto('tamat') }); jalan(40, 512, -1, 0);
  const kunci = ev.find(([e]) => e === 'exitLocked');
  ok(g.mapId === 'kampung' && kunci?.[1]?.kunci === keB.kunci, `pintu barat terkunci sebelum tamat: ${g.mapId} ${kunci?.[1]?.kunci}`);
  ok(!g.props().some((o) => o.id === 'pintu'), 'tiada tanda pintu sebelum langkah di bendang');
  prep({ done: upto('tanda_air') }); stand(npc('tok')); press('KeyE');
  ok(ui.line.text === S.reaksi.tok[0][1] && labels() === 'Tanya tugas,Kembali', `menu Tok ${labels()}`);
  through('Tanya tugas'); ok(m.main.step.id === 'tanda_air', 'Tanya tugas tidak maju');
  ok(g.markOf('npc', 'tok') !== 'utama', 'Tok tidak lagi ditanda');
  const tp = g.props().find((o) => o.id === 'pintu'); ok(tp?.mark === 'utama' && tp.x === keB.x && tp.y === keB.y, `tanda pintu barat ${JSON.stringify(tp)}`);
  ok(g.pintuKe('bendang') === keB && g.pintuKe('paya')?.to === 'paya', 'laluan pintu');
  ev.length = 0; jalan(40, 512, -1, 0);
  ok(g.mapId === 'bendang' && g.player.x === W.spawn.x && g.player.y === W.spawn.y && !g.blocked(g.player.x, g.player.y, 5), `jalan ke bendang ${g.mapId} ${g.player.x},${g.player.y}`);
  ok(g.kawasan === 'bendang' && g.jelajah.has('bendang') && ev.some(([e, d]) => e === 'jumpa' && d.nama === 'Bendang Tiga Parit'), 'Bendang ditemui');
  const sv = g.save(); ok(sv.jelajah.includes('bendang') && !('pulang' in sv), 'jelajah dalam simpanan'); g.load(JSON.parse(JSON.stringify(sv))); ok(g.jelajah.has('bendang') && !g.jelajah.has('jelapang') && g.mapId === 'bendang', 'jelajah selepas muat');
  ok(g.markOf('npc', 'salmah') === 'utama' && !g.props().some((o) => o.id === 'pintu'), 'tanda Salmah, tiada tanda pintu di bendang');
  jalan(keK.x, keK.y - 30, 0, 1);
  ok(g.mapId === 'kampung' && g.player.x === keK.tx && g.player.y === keK.ty && !g.blocked(g.player.x, g.player.y, 5), `lorong selatan pulang ke Kampung ${g.mapId} ${g.player.x},${g.player.y}`);
  prep({ done: upto('bab3.surat'), map: 'bendang' }); ok(g.jelajah.has('jelapang') && g.jelajah.has('sarang') && g.jelajah.has('paya'), `jelajah simpanan lama ${[...g.jelajah]}`);
  Object.assign(g.player, { x: c(24), y: c(12) }); ok(g.kawasan === 'jelapang', 'kawasan jelapang');
  g.emit = emit0;

  // 3. Salmah dan dua pintu limpah: kedua-dua urutan, ulang E, muat semula 0/2 1/2
  prep({ done: upto('tanda_air'), map: 'bendang' }); stand(npc('salmah')); press('KeyE');
  ok(ui.dialog?.lines === m.steps.tanda_air.lines, 'Salmah: tanda_air'); through(); ok(m.done('tanda_air') && m.petunjuk.has('p.limpah'), 'tanda_air selesai');
  stand(npc('salmah')); press('KeyE'); ok(ui.line.text === S.reaksi.salmah[0][1], `reaksi Salmah ${ui.line?.text}`); through('Kembali');
  for (const order of [['alur_b', 'alur_t'], ['alur_t', 'alur_b']]) {
    const tag = order.join('>');
    prep({ done: upto('dua_alur'), map: 'bendang' });
    const s0 = g.save(); s0.v = 5; g.load(JSON.parse(JSON.stringify(s0)));
    ok(m.count('dua_alur') === 0 && obj('genangan').every((o) => g.active(o)), `${tag}: 0/2 selepas muat`);
    const k0 = S.titik[order[0]], k1 = S.titik[order[1]];
    Object.assign(g.player, k0); ok(g.nearby()?.kind === 'titik' && g.nearby().o.id === order[0], `${tag}: prompt ${g.nearby()?.o?.id}`);
    ok(g.markOf('titik', g.terdekat(m.steps.dua_alur)) === 'utama', `${tag}: tanda sasaran terdekat`);
    press('KeyE'); ok(ui.line?.text === m.steps.dua_alur.kiraanLines[0][0][1], `${tag}: baris satu lagi`); through();
    ok(m.count('dua_alur') === 1 && m.sasaranOf('dua_alur').join() === order[0], `${tag}: 1/2`);
    ok(obj('genangan', (o) => o.alur === order[0]).every((o) => !g.active(o)) && obj('genangan', (o) => o.alur === order[1]).every((o) => g.active(o)), `${tag}: genangan surut sebelah`);
    for (let i = 0; i < 3; i++) { press('KeyE'); through(); }
    g.advance('dua_alur', 1, order[0]); g.advance('dua_alur', 3);
    ok(m.count('dua_alur') === 1 && !m.done('dua_alur'), `${tag}: ulang E/sasaran sama tidak dikira (${m.count('dua_alur')})`);
    ok(g.ingat(m.steps.dua_alur).endsWith('(1/2)'), `${tag}: peringatan n/N`);
    const s1 = JSON.parse(JSON.stringify(g.save())); g.load(s1); g.load(JSON.parse(JSON.stringify(g.save())));
    ok(m.count('dua_alur') === 1 && m.sasaranOf('dua_alur').join() === order[0] && !g.active(obj('genangan', (o) => o.alur === order[0])[0]), `${tag}: 1/2 selepas muat dua kali`);
    Object.assign(g.player, k1); press('KeyE'); ok(ui.line?.text === m.steps.dua_alur.kiraanLines[1][0][1], `${tag}: baris air turun`); through();
    ok(m.done('dua_alur') && m.main.step.id === 'arus_roda' && obj('genangan').every((o) => !g.active(o)), `${tag}: dua_alur selesai`);
    ok(g.rupa(obj('pintu_limpah')[0]) === 'pintu_limpah_tutup', `${tag}: rupa pintu tertutup`);
  }
  const bad = JSON.parse(JSON.stringify(g.save())); bad.misi.selesai = upto('dua_alur'); bad.misi.kiraan = { dua_alur: 2 }; bad.misi.sasaran = { dua_alur: ['alur_b', 'alur_b', 'palsu'] };
  g.load(bad); ok(m.count('dua_alur') === 1 && !m.done('dua_alur'), `simpanan rosak: sasaran unik sah sahaja (${m.count('dua_alur')})`);

  // 4. roda dan pintu jelapang
  prep({ done: upto('arus_roda'), map: 'bendang' });
  const pintu = obj('pintu_jelapang')[0]; ok(g.active(pintu), 'pintu jelapang tertutup sebelum roda');
  ok(!g.enemies.some((e) => e.type === 'penjaga_sekam'), 'Penjaga belum muncul');
  Object.assign(g.player, S.titik.roda); press('KeyE'); const slam = ui.dialog?.lines?.some((l) => l.bunyi === 'slam'); through();
  ok(m.done('arus_roda') && m.petunjuk.has('p.songsang'), 'roda: arus_roda'); ok(slam, 'roda: galah menghentam (bunyi slam)');
  ok(!g.active(pintu) && g.enemies.some((e) => e.type === 'penjaga_sekam'), 'pintu terbuka, Penjaga muncul');

  // 5. Penjaga Sekam: geometri perlindungan
  const home = W.boss, tiang = obj('tiang_jelapang');
  const behind = (t, d = 20) => { const l = Math.hypot(t.x - home.x, t.y - home.y); return { x: t.x + ((t.x - home.x) / l) * d, y: t.y + ((t.y - home.y) / l) * d }; };
  ok(tiang.every((t) => g.berlindung(behind(t), home) && g.berlindung(behind(t, 60), home)), 'bayang di belakang setiap tiang');
  ok(tiang.every((t) => !g.berlindung(behind(t, -30), home)), 'depan tiang tidak terlindung');
  ok(!g.berlindung({ x: home.x, y: home.y + 90 }, home) && !g.berlindung({ x: home.x + 150, y: home.y }, home), 'kawasan terbuka tidak terlindung');
  ok(tiang.every((t) => { const b = behind(t); const n = { x: t.x - home.x, y: t.y - home.y }, L = Math.hypot(n.x, n.y); const k = 13 * (L + 20) / L, side = { x: b.x - (n.y / L) * k, y: b.y + (n.x / L) * k }; return !g.berlindung(side, home); }), 'jejari tiang 12');
  ok(g.pelantar(behind(tiang[0])) && !g.pelantar({ x: home.x, y: c(21) }), 'zon pelantar');

  // 6. Penjaga Sekam: urutan sapu ×2, pulang, lingkar 1.6 s, denyut 19, ikatan 2.6 s ×1.6, ulang
  prep({ done: upto('sekam_jatuh'), map: 'bendang', x: home.x, y: home.y + 60 });
  g.rand = () => 0.5;
  let e = g.enemies.find((x) => x.type === 'penjaga_sekam');
  ok(e && e.x === home.x && e.y === home.y, 'Penjaga di (23,12)');
  const p = g.player, seq = [], heal = () => { p.hp = g.maxHp; p.inv = 0; };
  let amaran = 0, sapuan = 0, lingkarT = null, kenaA = null, kenaB = null, lemahSeen = 0, rehat = null, hpBoss = e.hp, cycles = 0, contact = true;
  const em = g.emit; g.emit = (ev, d) => { if (ev === 'amaran' && d === e) amaran++; if (ev === 'liarSerang' && d === e) sapuan++; em(ev, d); };
  for (let i = 0; i < 60 * 40 && cycles < 2; i++) {
    const f0 = e.fasa; upd(1);
    if (e.fasa !== f0) seq.push(e.fasa);
    if (e.fasa === 'sapu' || e.fasa === 'pulang') heal();
    if (e.fasa === 'lingkar' && f0 !== 'lingkar') { lingkarT = g.time; heal(); Object.assign(p, cycles === 0 ? { x: home.x, y: home.y + 90 } : behind(tiang[0])); }
    if (e.fasa === 'ikatan' && f0 === 'lingkar') {
      const lost = g.maxHp - p.hp; if (cycles === 0) kenaA = lost; else kenaB = lost;
      info.push(`lingkar ${(g.time - lingkarT).toFixed(2)}s`); lemahSeen = e.lemah; rehat = g.time;
      Object.assign(p, { x: e.x, y: e.y + 4 }); heal();
    }
    if (e.fasa === 'ikatan' && p.hp < g.maxHp) contact = false;
    if (f0 === 'ikatan' && e.fasa === 'sapu') { info.push(`ikatan ${(g.time - rehat).toFixed(2)}s`); cycles++; Object.assign(p, { x: home.x, y: home.y + 60 }); }
  }
  g.emit = em;
  ok(seq.slice(0, 5).join() === 'sapu,pulang,lingkar,ikatan,sapu', `urutan fasa ${seq}`);
  ok(amaran >= 4 && sapuan >= 4, `dua sapuan setiap kitaran: amaran ${amaran}, serang ${sapuan}`);
  ok(kenaA === Math.max(1, BP.sekam.denyut - g.def) && kenaB === 0, `denyut terbuka ${kenaA}, terlindung ${kenaB}`);
  ok(lemahSeen === 1.6 && contact && e.hp === hpBoss, `ikatan ×${lemahSeen}, tiada kerosakan sentuhan`);
  ok(info.filter((s) => s.startsWith('lingkar')).every((s) => Math.abs(parseFloat(s.split(' ')[1]) - 1.6) < 0.05) && info.filter((s) => s.startsWith('ikatan')).every((s) => Math.abs(parseFloat(s.split(' ')[1]) - 2.6) < 0.05), `masa ${info}`);
  // pukulan ×1.6 semasa ikatan berbanding ×1 semasa sapu
  Object.assign(e, { fasa: 'ikatan', t: 0, lemah: 1.6, act: null }); let h = e.hp; g.strike(e, 1); const dI = h - e.hp;
  Object.assign(e, { fasa: 'sapu', t: 0, lemah: 0, act: null, rest: 0 }); h = e.hp; g.strike(e, 1); const dS = h - e.hp;
  ok(dS > 0 && Math.abs(dI / dS - 1.6) < 0.25, `ikatan ${dI} vs biasa ${dS}`);
  // keluar pelantar: kembali ke pusat, HP kekal; boleh berundur sebelum bermula
  h = e.hp; Object.assign(p, { x: home.x, y: c(21) + 4 }); upd(30);
  ok(e.fasa === 'balik' || e.fasa === null, `keluar pelantar ${e.fasa}`); upd(60 * 6); ok(!e.fasa && Math.hypot(e.x - home.x, e.y - home.y) <= 3 && e.hp === h, 'kembali ke pusat, HP kekal');
  ok(!g.bossNear, 'bar bos disembunyi bila diam');
  // tewas: XP dan syiling sekali, tiada barang
  const xp0 = p.xp + p.level * 1000, coins0 = g.pickups.length; e.hp = 1; Object.assign(e, { fasa: 'ikatan', lemah: 1.6 }); g.strike(e, 1);
  const coins = g.pickups.filter((q) => q.type === 'coin').length - 0, items = g.pickups.filter((q) => q.type !== 'coin').length;
  ok(e.dead && m.done('sekam_jatuh') && coins - coins0 >= 35 && coins === 35 + g.derive().gold && !items, `ganjaran Penjaga ${coins}/${items}`);
  ok(p.xp + p.level * 1000 > xp0, 'XP Penjaga'); frames(1);
  ok(!m.steps.sekam_jatuh.lines || ui.dialog?.lines === m.steps.sekam_jatuh.lines, 'baris selepas ikatan putus'); if (ui.dialog) through();
  g.setWorld('bendang'); ok(!g.enemies.some((x) => x.type === 'penjaga_sekam'), 'Penjaga tidak muncul semula');
  const sk = g.save(); g.load(JSON.parse(JSON.stringify(sk))); ok(!g.enemies.some((x) => x.type === 'penjaga_sekam') && g.rupa(obj('roda')[0]) === 'roda', 'selepas muat: tiada Penjaga, roda berhenti');
  // semat misi lain semasa bos: HUD sahaja, bos kekal
  prep({ done: [...upto('sekam_jatuh'), 'kira_mula'], map: 'bendang', pin: 's_kira' }); ui.hud();
  ok(g.quest.id === 'kira_resit' && m.main.step.id === 'sekam_jatuh' && g.enemies.some((x) => x.type === 'penjaga_sekam'), 'semat lain semasa bos');
  g.rand = Math.random;

  // 7. petak kering dan surat
  prep({ done: upto('sekam_jatuh'), map: 'bendang', x: c(23), y: c(7) });
  ok(g.nearby()?.kind !== 'chest', 'petak tertutup sebelum Penjaga tewas');
  prep({ done: upto('buka_kering'), map: 'bendang', x: c(23), y: c(7) });
  ok(g.nearby()?.kind === 'chest' && g.nearby().o.kata === 'Buka petak kering', `petak ${g.nearby()?.kind}`);
  press('KeyE'); ok(ui.dialog?.lines === m.steps.buka_kering.lines, 'baris petak'); frames(2); ok(R().insets.name === 'surat', `sisipan ${R().insets.name}`); through();
  ok(m.done('buka_kering') && obj('chest', (o) => o.id === 'petak')[0].open && g.rupa(obj('chest', (o) => o.id === 'petak')[0]) === 'petak_buka', 'petak terbuka');

  // 8. bab3.surat dan Paut Akar
  const seri = npc('seri', 'kampung'), paut = g.skills.find((s) => s.id === 'paut');
  ok(JSON.stringify(paut.perlu) === JSON.stringify(PAUT) && paut.cost === 36 && paut.cooldown === 8 && paut.power === 1.25 && paut.slow === 0.35 && paut.slowT === 2, 'data Paut kekal');
  const bahan = { parang_lama: 1, taring_anjing: 1, kulit_ular: 1, bulu_beruang: 1 };
  prep({ done: upto('bab3.surat'), bag: bahan, gold: 8 }); g.player.stat.sem = 5;
  ok(g.lessons(seri).some((s) => s.id === 'paut') && !g.have(paut.perlu) && !g.learn(seri, 'paut'), 'Paut kelihatan tetapi terkunci sebelum surat');
  stand(npc('tok')); press('KeyE'); ok(ui.dialog?.lines === m.steps['bab3.surat'].lines, 'Tok: surat'); through();
  ok(m.done('bab3.surat') && m.petunjuk.has('p.lakar') && m.petunjuk.has('p.hulu') && m.main?.step.id === 'acuan_mula', 'bab3.surat selesai, Bab 4 bermula');
  ok(g.have(paut.perlu) && g.learn(seri, 'paut') && g.latihan?.id === 'paut', 'Paut boleh dipelajari selepas surat');
  ok(g.player.bag.taring_anjing === 1 && g.player.gold === 8, 'Paut bayar hanya bila lulus');
  g.latihan = null; ok(g.bual(seri)?.lines?.[0] === 'Kalau nak belajar Paut Akar, bawa bahan latihan.', 'bual Cik Seri selepas surat');
  stand(npc('tok')); press('KeyE'); ok(ui.line.text === S.reaksi.tok[1][1], 'reaksi Tok selepas surat'); through('Kembali');
  // hujung sementara: kembali meneroka
  ok(ui.endText().startsWith('Bab 3 selesai · '), `teks tamat ${ui.endText()}`);
  const x0 = g.player.x; upd(30, { x: 1, y: 0 }); ok(g.player.x !== x0 && !ui.dialog && !R().adegan.on, 'kawalan kembali selepas Bab 3');

  // 9. sampingan selepas air surut: salinan awal, Lihat semula, ganjaran sekali
  prep({ done: upto('arus_roda'), map: 'bendang' });
  ok(m.offered(m.quests.s_kira) && !m.offered(m.quests.s_bidan), 'Kiraan padi ditawarkan, Ikatan bidan belum');
  let salin = 0; const em2 = g.emit; g.emit = (ev, d) => { if (ev === 'salin') salin++; em2(ev, d); };
  Object.assign(g.player, S.titik.buku); ok(g.nearby()?.kind === 'titik' && g.nearby().salin, 'salinan awal buku');
  press('KeyE'); frames(2); ok(R().insets.name === 'buku', 'sisipan buku'); through(); press('KeyE'); through();
  ok(salin === 1 && m.salinan.has('kira_resit') && !m.done('kira_resit') && !m.petunjuk.has('p.dakwat'), `salinan tanpa maju (${salin})`);
  stand(npc('salmah')); ok(choose('Kiraan padi'), `Urusan Salmah ${labels()}`); through(); ok(m.done('kira_mula') && m.petunjuk.has('p.muatan'), 'kira_mula');
  Object.assign(g.player, S.titik.buku); ok(g.nearby()?.o?.kata === 'Lihat semula', `Lihat semula ${g.nearby()?.o?.kata}`);
  press('KeyE'); through(); ok(m.done('kira_resit') && !m.petunjuk.has('p.dakwat'), 'kira_resit');
  const g0 = g.player.gold; stand(npc('salmah')); choose('Kiraan padi'); through();
  ok(m.done('kira_lapor') && m.petunjuk.has('p.dakwat') && g.player.gold === g0 + 6, `Kiraan padi: +${g.player.gold - g0}`);
  let a = JSON.stringify(g.save()); g.load(JSON.parse(a)); g.load(JSON.parse(a)); g.advance('kira_lapor'); ok(JSON.stringify(g.save()) === a, 'kira_lapor: simpan dua kali');
  prep({ done: upto('sekam_jatuh'), map: 'bendang' });
  ok(m.offered(m.quests.s_bidan), 'Ikatan bidan ditawarkan selepas roda');
  Object.assign(g.player, S.titik.simpul); salin = 0; ok(g.nearby()?.salin && g.nearby().o.id === 'simpul', `salinan simpul ${g.nearby()?.o?.id}`);
  press('KeyE'); through(); ok(salin === 1 && !m.done('bidan_ambil'), 'salinan simpul tanpa maju');
  const s2 = g.save(); s2.map = 'paya'; Object.assign(s2.player, g.worlds.paya.map.spawn); g.load(s2);
  ok(m.salinan.has('bidan_ambil'), 'salinan dalam simpanan');
  stand(npc('nek')); ok(choose('Ikatan bidan'), `Urusan Nek ${labels()}`); through(); ok(m.done('bidan_mula'), 'bidan_mula');
  g.enter('bendang', S.titik.simpul.x, S.titik.simpul.y); ok(g.nearby()?.o?.kata === 'Lihat semula', 'simpul: Lihat semula');
  press('KeyE'); through(); ok(m.done('bidan_ambil'), 'bidan_ambil');
  g.enter('paya', g.worlds.paya.map.spawn.x, g.worlds.paya.map.spawn.y); const u0 = g.player.bag.ubat_akar || 0;
  stand(npc('nek')); choose('Ikatan bidan'); frames(1); for (let i = 0; i < 8 && ui.dialog; i++) { if (R().insets.name) info.push(`sisipan ${R().insets.name}`); press('KeyE'); }
  ok(m.done('bidan_buka') && m.petunjuk.has('p.bidan') && g.player.bag.ubat_akar === u0 + 1, `Ikatan bidan: ubat_akar ${g.player.bag.ubat_akar}`);
  a = JSON.stringify(g.save()); g.load(JSON.parse(a)); g.load(JSON.parse(a)); g.advance('bidan_buka'); ok(JSON.stringify(g.save()) === a, 'bidan_buka: simpan dua kali');
  g.emit = em2;

  // 10. simpanan: v1/v2 pada tamat -> tanda_air, v3/v4/v5 sebelum dan selepas tamat, Bab 3 separuh, campuran sampingan
  const player = () => ({ hp: 30, maxHp: 30, atk: 3, level: 2, xp: 0, gold: 7, upgrades: 0, x: 224, y: 536, bag: { parang_lama: 1, kuih: 2 }, equip: { weapon: 'parang_lama', armor: null, charm: null } });
  for (const v of [1, 2]) {
    g.load({ v, player: player(), stage: STAGE_LAMA.length, progress: 0, map: 'kampung', taken: [] });
    ok(g.quest?.id === 'tanda_air' && g.stage === m.mainLine.indexOf('tanda_air'), `v${v} tamat -> ${g.quest?.id}`);
    g.load({ v, player: player(), stage: STAGE_LAMA.length - 1, progress: 0, map: 'kampung', taken: [] }); ok(g.quest?.id === 'titi_bekas', `v${v} sebelum tamat -> ${g.quest?.id}`);
  }
  const v3 = { v: 3, player: player(), map: 'kampung', taken: [], misi: { selesai: upto('tanda_air'), kiraan: {}, ganjaran: ['lapor', 'peti', 'pulang', 'rawat', 'sarang', 'tamat'], petunjuk: [], pin: null } };
  for (const v of [3, 4, 5]) {
    const s = JSON.parse(JSON.stringify(v3)); s.v = v; ok(g.load(s) && g.quest.id === 'tanda_air' && g.mapId === 'kampung', `v${v} selepas tamat -> ${g.quest?.id}`);
    s.misi.selesai = upto('tamat'); s.misi.ganjaran = ['lapor', 'peti', 'pulang', 'rawat', 'sarang']; g.load(s); ok(g.quest.id === 'tamat', `v${v} sebelum tamat`);
    stand(npc('tok')); press('KeyE'); through(); ok(m.done('tamat') && g.player.gold === 107 && m.main.step.id === 'tanda_air', `v${v}: tamat bayar 100 (${g.player.gold})`);
  }
  const mid = prep({ done: [...upto('dua_alur'), 'kira_mula'], map: 'bendang' }).save(); mid.misi.sasaran = { dua_alur: ['alur_t'] }; mid.misi.kiraan = { dua_alur: 1 }; mid.misi.salinan = ['bidan_ambil'];
  g.load(JSON.parse(JSON.stringify(mid)));
  ok(g.mapId === 'bendang' && m.count('dua_alur') === 1 && m.sasaranOf('dua_alur').join() === 'alur_t' && m.salinan.has('bidan_ambil') && m.done('kira_mula'), 'v5 separuh Bab 3, campuran sampingan');
  const b1 = JSON.stringify(g.save()); g.load(JSON.parse(b1)); ok(JSON.stringify(g.save()) === b1, 'simpan/muat Bab 3 stabil');
  for (const id of ['tamat', 'kira_lapor', 'bidan_buka']) {
    prep({ done: id === 'tamat' ? upto('tamat') : [...upto('sekam_jatuh'), ...m.quests[id === 'kira_lapor' ? 's_kira' : 's_bidan'].sub[0].langkah.slice(0, -1)] });
    g.advance(id); const s = JSON.stringify(g.save()); g.load(JSON.parse(s)); g.save(); g.load(JSON.parse(s)); g.advance(id);
    ok(JSON.stringify(g.save()) === s, `${id}: ganjaran sekali selepas dua simpanan`);
  }

  // 11. haiwan liar: tikus di petak luar, berhenti di jalan dan titik interaksi, tali 56
  prep({ done: upto('arus_roda'), map: 'bendang', x: c(24), y: c(40) });
  const rats = g.enemies.filter((x) => x.type === 'tikus_padi'); ok(rats.length === 2 && rats.every((r) => r.hp === 36), 'dua tikus');
  let onRoad = 0, far = 0;
  for (const r of rats) {
    Object.assign(p, { x: r.x + 30, y: r.y }); g.rand = () => 0.5;
    for (let i = 0; i < 60 * 8; i++) { heal(); upd(1); if (',='.includes(W.ground[Math.floor(r.y / 16)][Math.floor(r.x / 16)])) onRoad++; far = Math.max(far, Math.hypot(r.x - r.home.x, r.y - r.home.y)); }
  }
  g.rand = Math.random;
  ok(!onRoad && far < BT.leash + BT.serang.length + 8, `tikus: atas jalan ${onRoad}, jauh ${far.toFixed(0)}`);
  ok(g.liarLarang(c(24), c(38)) && g.liarLarang(S.titik.roda.x, S.titik.roda.y) && !g.liarLarang(c(6), c(26)), 'larangan jalan/titik');

  // 12. nama dalang: data, NPC dan jurnal setiap langkah Bab 3
  const visible = JSON.stringify([S.misi, S.petunjuk, S.quest, S.titik, S.adegan, Object.values(S.reaksi), Object.values(S.npcs).map((n) => [n.name, n.shop, n.lines])]);
  ok(!SECRET.test(visible), 'nama dalang dalam data Bab 3');
  for (let i = m.mainLine.indexOf('tamat'); i <= m.mainLine.indexOf('muka_buka'); i++) { // Bab 6: nama sebenar hanya selepas topeng jatuh
    prep({ done: m.mainLine.slice(0, i).concat(i > m.mainLine.indexOf('arus_roda') ? ['kira_mula', 'bidan_mula'] : []), map: i > 14 && i < 19 ? 'bendang' : 'kampung' });
    ui.openPanel('jurnal');
    for (const t of ['utama', 'sampingan', 'petunjuk']) { ui.tab = t; ui.render(); ok(!SECRET.test(document.getElementById('panel').textContent), `jurnal ${t} langkah ${i}`); }
    ui.closePanel(); ui.hud(); ok(!SECRET.test(document.querySelector('.quest').textContent), `HUD langkah ${i}`);
  }
  prep({ done: upto('tanda_air'), map: 'paya' }); stand(npc('awang')); press('KeyE');
  ok(ui.dialog && !SECRET.test(ui.dialog.name + ui.line.text) && ui.dialog.name === 'Pendayung' && ui.line.text === S.reaksi.awang[0][1], `Pendayung selepas tamat: ${ui.dialog?.name}`); through('Kembali');

  g.load(keep); R().view.setMap(g.map);
  return out.length ? out.join('\n') : `ok: peta, jalan kaki barat + lorong selatan + jelajah, dua urutan pintu + ulang E + muat, roda, Penjaga [${info.slice(0, 4)}], petak, surat, Paut selepas surat, dua sampingan + salinan awal, simpanan v1-v5, tikus, tiada nama dalang`;
}

// Kit tanpa latihan selepas Bab 2: tahap 7, tiada ilmu atau mata latihan, keris + baju besi + azimat kelip, laju 78 dan jarak pukul 27.
// Bot berlindung di belakang tiang semasa lingkar; `tanpa` tidak mengelak sapuan. Catat masa dan punca pengsan.
export async function sekam(n = 6) {
  const { run: bot } = await import('/tools/bot.js'), R = window.__rpg, g = R.game, draw = R.view.draw, out = [];
  R.view.draw = () => {};
  for (let i = 0; i < n; i++) {
    sedia(R); g.reset(); const s = g.save(), L = g.misi.mainLine; s.misi = { selesai: L.slice(0, L.indexOf('sekam_jatuh')), kiraan: {}, ganjaran: [], petunjuk: [], pin: null }; s.map = 'bendang';
    Object.assign(s.player, { level: 7, maxHp: 66, hp: 66, atk: 9, x: 376, y: 300, bag: { ...s.player.bag, keris_pusaka: 1, baju_besi: 1, azimat_kelip: 1, kuih: 2 }, equip: { ...s.player.equip, senjata: 'keris_pusaka', baju: 'baju_besi', azimat: 'azimat_kelip' }, ilmu: [], mata: 0 });
    g.load(s);
    const why = []; let died = 0; const em = g.emit; let last = null;
    g.emit = (e, x) => { if (e === 'hurt') last = g.enemies.find((q) => q.type === 'penjaga_sekam')?.fasa === 'ikatan' ? 'denyut' : 'sapuan'; if (e === 'denyut' && x.kena) last = 'denyut'; if (e === 'die') { died++; why.push(last); } em(e, x); };
    const t = g.time, r = bot({ dodge: i % 2 > 0, only: 'penjaga_sekam' }); g.emit = em;
    out.push(`${i % 2 ? 'elak' : 'tanpa'} ${died}x${why.length ? ` (${why})` : ''} ${Math.round(g.time - t)}s${r.includes(': ok') ? '' : ' GAGAL ' + r}`);
  }
  sedia(R); R.view.draw = draw; return out.join('\n');
}
