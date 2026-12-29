// Ujian penerimaan Bab 6 (Bayang Hari Ketujuh): peta Perut Bukit dan dasar perigi, pintu jeti berpalang hingga amaran
// Tok, ukiran atuk, tiga penahan bebas urutan (semua enam urutan, muat pada setiap serat), Tok dan Din di galeri, satu Din
// dan satu kedai, pengakuan (nama sebenar hanya selepas topeng jatuh, langkau merekod identiti sama), Waris Tambang tiga
// babak (kait dan hentak, tiga tiang, cap), pengsan setiap babak dengan "Cuba lagi" dan "Pulang", senjata permulaan dan
// gear terbaik, ganjaran sekali, muat selepas cap pecah (adegan tuil), kemenangan tanpa kejar, simpang, kredit, jeti
// selepas kredit, dunia selepas tamat, slot lagu, kamera tidak berpusing dalam dialog dan kembali selepas adegan.
// Guna: buka http://127.0.0.1:8141, mula game, kemudian: (await import('/tools/test_bab6.js')).run()
import { prep, upto, press, frames, through, stand } from './test_bab12.js';
import { sedia } from './bot.js';
import { SUSUN } from '../js/peta.js';

const R = () => window.__rpg;
const SECRET = /awang/i;
const B6 = ['amaran', 'turun_atuk', 'tiga_ikat', 'muka_buka', 'galah_lumpuh', 'cap_pecah', 'perigi_pulang'];
const c = (x) => x * 16 + 8; // pusat petak
const PENAHAN = ['penahan_barat', 'penahan_pusat', 'penahan_timur'];
const urutan = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => urutan([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

export function run() {
  try { return jalankan(); } catch (e) { return `RALAT ${e.stack}\n${(window.__b6out || []).join('\n')}`; }
}
function jalankan() {
  sedia(R());
  const { game: g, ui, view, adegan, kredit } = R(), m = g.misi, S = g.story, out = (window.__b6out = []), info = [];
  const ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const npc = (id, map = g.mapId) => g.worlds[map].npcs.find((n) => n.id === id);
  const god = { on: false };
  const upd = (n, input = {}) => { for (let i = 0; i < n; i++) { if (god.on) g.player.hp = g.maxHp; g.update(1 / 60, { x: 0, y: 0, ...input }); } };
  const W = g.worlds.bukit?.map, T = (x, y) => W.ground[y][x];
  const obj = (t, f = () => true) => g.worlds.bukit.objects.filter((o) => o.type === t && f(o));
  const ev = []; const emit0 = g.emit; g.emit = (e, d) => { ev.push([e, d]); emit0.call(g, e, d); };
  const had = (e) => ev.some(([x]) => x === e);
  const tk = S.titik, w = () => g.waris, BW = g.bal.enemies.waris_tambang, WR = BW.waris;
  const tunggu = (f, n = 1200) => { for (let i = 0; i < n && !f(); i++) upd(1); return f(); };
  const arena = (id, x = c(24), y = c(15), extra = {}) => { prep({ done: upto(id), map: 'bukit', x, y, ...extra }); g.enemies = g.enemies.filter((e) => e.type === 'waris_tambang'); upd(1); };
  const teksSkrin = () => { ui.openPanel('jurnal'); let s = ''; for (const t of ['utama', 'sampingan', 'petunjuk']) { ui.tab = t; ui.render(); s += document.getElementById('panel').textContent; } ui.closePanel(); ui.hud(); return s + document.querySelector('.quest').textContent + document.getElementById('boss').textContent; };
  g.rand = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  // 1. struktur cerita, peta dan imbangan
  const i0 = m.mainLine.indexOf('cincin_padan');
  ok(m.mainLine.slice(i0 + 1).join() === B6.join(), `urutan Bab 6 ${m.mainLine.slice(i0 + 1)}`);
  ok(m.quests.bab6?.perlu.join() === 'bab5' && m.quests.bab6.pemberi === 'tok' && m.quests.bab6.bab === 'Bab 6 · Bayang Hari Ketujuh', 'misi Bab 6');
  ok(m.quests.s_pesan?.perluLangkah === 'amaran' && m.quests.s_pesan.pemberi === 'makkiah', 'sampingan Pesan terakhir atuk');
  const clues = ['p.tempoh', 'p.saluran', 'p.wajah', 'p.kemenangan', 'p.lolos', 'p.tuil'];
  ok(clues.every((id) => S.petunjuk.some((x) => x.id === id)) && new Set(S.petunjuk.map((x) => x.id)).size === S.petunjuk.length, 'petunjuk Bab 6');
  ok(W && W.ground.length === 48 && W.ground.every((r) => r.length === 48) && W.siang && W.hari === 7 && W.name === 'Perut Bukit', 'peta bukit 48 × 48, siang, hari 7');
  ok(W.spawn.x === c(24) && W.spawn.y === c(42) && T(24, 42) === 'r' && T(24, 37) === 'r', 'tiba (24,42), ukiran (24,37)');
  ok(tk.ukiran.x === c(24) && tk.ukiran.y === c(37) && PENAHAN.every((id, i) => tk[id].x === c([9, 24, 39][i]) && tk[id].y === c(30)), 'titik ukiran dan tiga penahan (9,30) (24,30) (39,30)');
  ok([[9, 30], [24, 30], [39, 30]].every(([x, y]) => T(x, y) === 'r') && [19, 24, 28].every((y) => T(24, y) === 'e'), 'cabang y30, jambatan (24,30) ke (24,19)');
  ok([[24, 10], [24, 17], [24, 8], [16, 14], [24, 6], [32, 14], [12, 11]].every(([x, y]) => T(x, y) === 'O') && T(24, 4) === '~' && T(24, 3) === 'r' && T(37, 9) === '~', 'dasar perigi x9-38 y3-20, salur y4, galeri y3, air sampan');
  const tiang = obj('tiang_arena');
  ok(tiang.map((o) => `${o.tiang}@${(o.x - 8) / 16},${(o.y - 8) / 16}`).sort().join() === 'tiang_barat@16,14,tiang_timur@32,14,tiang_utara@24,6', 'tiga tiang (16,14) (24,6) (32,14)');
  ok(obj('tuil_perigi')[0]?.x === c(12) - 4 && obj('sampan')[0]?.x === c(37) + 4 && obj('batu_mata_air')[0]?.x === c(24) && obj('kulat').length >= 3 && obj('batu_lumut').length >= 3, 'tuil, sampan, batu mata air, kulat, batu lembap');
  ok(tk.batu.x === c(24) && tk.batu.y === c(17) && W.boss.type === 'waris_tambang' && W.boss.x === c(24) && W.boss.y === c(8), 'titik pengakuan (24,17), lawan (24,8)');
  ok(W.enemies.map((e) => `${e.type}@${(e.x - 8) / 16},${(e.y - 8) / 16}:${e.selepas}`).join() === 'batu_hidup@8,25:amaran,batu_hidup@40,25:amaran', 'penunggu batu di ceruk (8,25) (40,25)');
  const BH = g.bal.enemies.batu_hidup;
  ok([BH.hp, BH.atk, BH.speed, BH.sight, BH.radius, BH.xp, BH.gold[0], BH.respawn].join('/') === '72/15/29/54/9/16/4/45' && BH.leash === 56 && BH.drops[0].join() === 'ubat_akar,0.18' && BH.serang.radius === 34 && BH.serang.wind === 1.2 && BH.serang.rest === 1.6, 'imbangan batu_hidup');
  ok([BW.hp, BW.atk, BW.speed, BW.radius, BW.xp, BW.gold[0], BW.respawn].join('/') === '360/20/46/8/100/45/0' && BW.boss && !BW.drops.length, 'imbangan Waris Tambang');
  ok(WR.tarik === 48 && WR.hentak === 46 && WR.angkat === 1 && WR.rehat === 1.8 && WR.kunci === 0.75 && WR.terkam === 1.25 && WR.laju === 300 && WR.lorong === 18 && WR.atkTerkam === 21 && WR.balik === 2 && WR.cap === 2.8, 'corak Waris Tambang');
  const A = g.worlds.asing?.map;
  ok(A && A.adegan && A.ground.length === 24 && g.worlds.asing.objects.some((o) => o.type === 'sampan' && o.x === c(12) && o.y === c(8)) && g.worlds.asing.objects.some((o) => o.type === 'papan_terbalik') && !A.exits?.length, 'jeti asing 24 × 14: sampan (12,8), papan terbalik');
  ok(SUSUN.bukit && !SUSUN.asing, 'skrin peta: Perut Bukit, tiada jeti asing');

  // 2. amaran Tok (tiada menu Urusan), pintu jeti ke bukit berpalang hingga amaran, kemudian masuk berjalan kaki
  const JW = g.worlds.jeti.map, keB = JW.exits.find((x) => x.to === 'bukit'), keJ = W.exits.find((x) => x.to === 'jeti');
  ok(keB && keB.needs === 'turun_atuk' && keB.kunci && keB.tx === W.spawn.x && keB.ty === W.spawn.y && keJ && W.exits.length === 1, 'pintu jeti ke bukit dan lorong pulang');
  const jalan = (x, y, dx, dy, n = 120) => { Object.assign(g.player, { x, y }); const id = g.mapId; for (let i = 0; i < n && g.mapId === id; i++) upd(1, { x: dx, y: dy }); };
  prep({ done: upto('amaran'), map: 'jeti' }); ev.length = 0; jalan(keB.x, keB.y + 40, 0, -1);
  ok(g.mapId === 'jeti' && ev.find(([e]) => e === 'exitLocked')?.[1]?.kunci === keB.kunci, `pintu bukit berpalang sebelum amaran: ${g.mapId}`);
  prep({ done: upto('amaran') });
  stand(npc('tok')); press('KeyE');
  const tokL = []; for (let i = 0; i < 20 && ui.dialog; i++) { ok(!ui.choosing, 'tiada menu Urusan semasa amaran'); tokL.push(ui.line?.text); press('KeyE'); }
  ok(m.done('amaran') && tokL.some((t) => /tujuh hari/.test(t)) && m.main.step.id === 'turun_atuk', `amaran Tok: ${tokL.length} baris`);
  ok(g.pintuKe('bukit')?.to === 'jeti' && g.pintuKe('bukit', 'jeti') === keB, 'penanda ke pintu bukit');
  prep({ done: upto('turun_atuk'), map: 'jeti' }); ev.length = 0; jalan(keB.x, keB.y + 40, 0, -1);
  ok(g.mapId === 'bukit' && g.player.x === W.spawn.x && g.player.y === W.spawn.y && g.jelajah.has('bukit') && had('jumpa'), `masuk Perut Bukit berjalan kaki: ${g.mapId}`);
  ok(g.kawasan === 'bukit' && !g.blocked(g.player.x, g.player.y, 5), 'kawasan Perut Bukit');
  jalan(keJ.x, keJ.y - 30, 0, 1); ok(g.mapId === 'jeti', `pulang ke jeti ${g.mapId}`);
  prep({ done: upto('turun_atuk'), map: 'jeti' }); ok(g.rupa(g.objects.find((o) => o.type === 'pintu_bukit')) === 'pintu_bukit_buka', 'pintu bukit terbuka');

  // 3. ukiran atuk
  prep({ done: upto('turun_atuk'), map: 'bukit' });
  stand(tk.ukiran); press('KeyE'); const uk = []; for (let i = 0; i < 10 && ui.dialog; i++) { uk.push(R().insets.name); press('KeyE'); }
  ok(m.done('turun_atuk') && uk.includes('ukiran') && m.main.step.id === 'tiga_ikat', `ukiran atuk: ${uk}`);
  ok(m.petunjuk.has('p.tempoh') || m.petunjuk.has('p.saluran'), 'petunjuk dari ukiran');

  // 4. tiga penahan: serat terurai satu demi satu, bebas urutan, ulang E, muat pada setiap serat
  const urai = (id) => { stand(tk[id]); for (let n = 0; n < 6 && !m.sasaranOf('tiga_ikat').includes(id) && !m.done('tiga_ikat'); n++) { press('KeyE'); if (ui.dialog) through(); } };
  const rupaP = (id) => g.rupa(g.objects.find((o) => o.penahan === id));
  for (const order of urutan(PENAHAN)) {
    prep({ done: upto('tiga_ikat'), map: 'bukit' }); g.enemies = [];
    for (const id of order) urai(id);
    ok(m.done('tiga_ikat') && PENAHAN.every((id) => rupaP(id) === 'penahan0'), `urutan ${order}`);
  }
  prep({ done: upto('tiga_ikat'), map: 'bukit' }); g.enemies = []; ev.length = 0;
  stand(tk.penahan_timur); ok(rupaP('penahan_timur') === 'penahan3', 'penahan berpintal tiga');
  press('KeyE'); ok(m.aras.penahan_timur === 1 && rupaP('penahan_timur') === 'penahan2' && had('urai') && !ui.dialog, 'serat pertama terurai');
  { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); ok(m.aras.penahan_timur === 1 && rupaP('penahan_timur') === 'penahan2', 'muat selepas serat 1'); }
  press('KeyE'); { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); ok(m.aras.penahan_timur === 2, 'muat selepas serat 2'); }
  press('KeyE'); through(); ok(m.sasaranOf('tiga_ikat').includes('penahan_timur') && m.aras.penahan_timur === undefined && rupaP('penahan_timur') === 'penahan0', 'serat ketiga: penahan lepas');
  press('KeyE'); ok(!ui.dialog && m.sasaranOf('tiga_ikat').length === 1, 'E berulang pada penahan yang lepas tidak berubah');
  { const s = JSON.parse(JSON.stringify(g.save())); s.misi.aras = { penahan_barat: 7, penahan_timur: 1, penahan_x: 2, penahan_pusat: 2 }; g.load(s); ok(m.aras.penahan_barat === undefined && m.aras.penahan_timur === undefined && m.aras.penahan_x === undefined && m.aras.penahan_pusat === 2, `serat rosak dibuang: ${JSON.stringify(m.aras)}`); }
  urai('penahan_barat'); ok(!m.done('tiga_ikat') && g.blocked(c(24), c(28) - 2, 5), 'pintu utara masih tertutup');
  urai('penahan_pusat'); ok(m.done('tiga_ikat') && !g.blocked(c(24), c(28) - 2, 5) && m.main.step.id === 'muka_buka', 'air menolak pintu utara, jambatan terbuka');

  // 5. Tok dan Din di galeri; satu Din, satu kedai; Waris bertopeng menunggu tanpa menyerang
  const dinBadan = () => Object.entries(g.worlds).flatMap(([id, x]) => (g.mapId === id ? g.npcs : x.npcs).filter((n) => n.id === 'din' && n.sprite !== 'corong').map(() => id));
  const kedaiDin = () => Object.entries(g.worlds).flatMap(([id, x]) => (g.mapId === id ? g.npcs : x.npcs).filter((n) => (n.id === 'din' || n.id === 'peti_bekal') && n.shop).map((n) => `${n.id}@${id}`));
  for (const id of ['tiga_ikat', 'muka_buka', 'perigi_pulang']) { prep({ done: upto(id), map: 'kampung' }); for (const k of Object.keys(g.worlds)) g.enter(k, g.worlds[k].map.spawn.x, g.worlds[k].map.spawn.y); g.enter('kampung', 237, 522); ok(dinBadan().length === 1, `satu Din sebelum ${id}: ${dinBadan()}`); }
  prep({ done: upto('muka_buka'), map: 'bukit', x: c(24), y: c(19) });
  ok(npc('tok', 'bukit') && npc('din', 'bukit') && npc('tok', 'bukit').y < c(4) && !g.worlds.kampung.npcs.some((n) => n.id === 'tok'), 'Tok dan Din di galeri, Tok tiada di kampung');
  ok(!g.worlds.jeti.npcs.some((n) => n.id === 'din' && n.sprite === 'din') && g.worlds.jeti.npcs.some((n) => n.sprite === 'corong'), 'Din meninggalkan jeti, suara dari corong');
  ok(!!w() && !w().fasa && !g.bossNear, 'Waris bertopeng menunggu di batu');
  Object.assign(g.player, { x: c(24), y: c(12) }); const hpW = g.player.hp; upd(240); ok(!w().fasa && g.player.hp === hpW && !g.akhir, 'tiada serangan sebelum pengakuan');
  // tiada nama dalang sebelum topeng jatuh (setiap langkah Bab 6 hingga muka_buka)
  for (const id of B6.slice(0, 4)) { prep({ done: upto(id), map: 'bukit', x: c(24), y: c(19) }); ok(!SECRET.test(teksSkrin()), `tiada nama sebelum ${id}`); }
  const visible = JSON.stringify([S.misi, S.petunjuk, S.quest, S.titik, S.adegan, Object.values(S.reaksi), Object.values(S.npcs).map((n) => [n.name, n.shop, n.lines]), BW.name]);
  ok(!SECRET.test(visible), 'tiada nama dalang dalam data dipapar');

  // 6. pengakuan: ketuk, cantuman, topeng jatuh; nama sebenar hanya selepas baris topeng; simpan selepas dialog
  prep({ done: upto('muka_buka'), map: 'bukit' }); const a0 = view.cam.a;
  stand(tk.batu); press('KeyE');
  ok(adegan.on && adegan.key === 'dedah', 'adegan pengakuan bermula');
  const lines = []; let namaAwal = true;
  for (let i = 0; i < 20 && ui.dialog; i++) { const l = ui.line; lines.push([l.who, R().insets.name, adegan.fasa, l.text]); if (!m.dedah && SECRET.test(l.who + l.text + document.getElementById('dialog').textContent)) namaAwal = false; frames(2); press('KeyE'); }
  const iT = lines.findIndex(([, , f]) => f === 'topeng');
  ok(namaAwal && iT > 0 && lines.slice(0, iT).every(([who, , , t]) => !SECRET.test(who + t)), 'nama tersembunyi sebelum topeng jatuh');
  ok(lines.some(([who]) => who === 'Awang') && lines.slice(iT).some(([, , , t]) => /Awang/.test(t)), `nama sebenar selepas topeng: ${lines.map(([w]) => w)}`);
  ok(['ketuk', 'cincin_cantum', 'muka_topeng', 'cap_tekan', 'muka_waris'].every((s) => lines.some(([, x]) => x === s)), 'sisipan ketuk, cantuman, topeng, cap, wajah');
  ok(!adegan.on && m.done('muka_buka') && m.dedah && g.save().misi.dedah === true && view.cam.a === a0 && view.focus === null, 'identiti disimpan, kamera kembali');
  ok(SECRET.test(teksSkrin()) || m.petunjuk.has('p.wajah'), 'jurnal boleh menyebut nama selepas pengakuan');
  // langkau: identiti sama
  prep({ done: upto('muka_buka'), map: 'bukit' }); stand(tk.batu); press('KeyE'); press('KeyE'); adegan.finish();
  ok(m.done('muka_buka') && m.dedah && g.save().misi.dedah === true && !adegan.on && view.focus === null, 'langkau merekod identiti sama');
  { const s = JSON.parse(JSON.stringify(g.save())); delete s.misi.dedah; g.load(s); ok(m.dedah, 'muat simpanan lama selepas pengakuan: dedah'); }

  // 7. babak 1: kait dan hentak
  arena('galah_lumpuh', c(24), c(22)); ev.length = 0;
  ok(!!w() && !w().fasa, 'Waris menunggu sehingga pemain masuk dasar perigi');
  Object.assign(g.player, { x: c(24), y: c(17) }); upd(2); ok(w().fasa && w().babak === 1 && w().hp === 360 && g.akhir && g.bossNear === w() && had('warisMula'), 'babak 1 bermula');
  ok(tunggu(() => w().fasa === 'bidik') && tunggu(() => w().fasa === 'kait') && had('siul'), 'bidik kait 1 s, siul');
  { const p = g.player; Object.assign(p, { x: w().act.from.x + w().act.dir[0] * 100, y: w().act.from.y + w().act.dir[1] * 100, inv: 0 }); const hp1 = p.hp, d0 = Math.hypot(p.x - w().x, p.y - w().y);
    ok(tunggu(() => w().fasa === 'angkat', 60) && had('tarik'), 'kait menarik');
    upd(20); const d1 = Math.hypot(p.x - w().x, p.y - w().y);
    ok(d0 - d1 > 20 && d0 - d1 <= WR.tarik + 4 && p.hp === hp1, `tarikan ${(d0 - d1).toFixed(0)} unit (≤ 48) tanpa kerosakan`); info.push(`tarik ${(d0 - d1).toFixed(0)}`);
    ok(w().act?.r === 46, 'bulatan hentak jejari 46');
    p.inv = 0; const tD = w().t; ok(tunggu(() => had('dentum'), 120) && p.hp < hp1 && Math.abs(w().t - 0) < 0.05, `dentum selepas 1 s (${tD.toFixed(2)}) kena: ${hp1}→${p.hp}`);
    ok(tunggu(() => w().fasa === 'rehat', 5) && tunggu(() => w().fasa === 'bidik', 200) && Math.abs(w().t) < 0.05, 'rehat 1.8 s, ulang'); }
  // elak bulatan: tiada kerosakan
  god.on = false; ev.length = 0; tunggu(() => w().fasa === 'angkat'); Object.assign(g.player, { x: w().x + 90, y: w().y + 30, inv: 0 }); { const hp2 = g.player.hp; tunggu(() => had('dentum'), 120); ok(g.player.hp === hp2, 'keluar bulatan: tiada kerosakan'); }
  // HP habis: baki kerosakan dihentikan, babak 2
  w().hp = 5; Object.assign(g.player, { x: w().x, y: w().y + 20 }); g.player.atk += 200; g.strike(w(), 1); g.player.atk -= 200;
  ok(w().babak === 2 && w().hp === 0 && w().fasa === 'balik' && ui.dialog && /tiang/.test(ui.line?.text || ''), `babak 2: ${w().babak} hp ${w().hp}`); through();
  ok(document.getElementById('bosspip') && !document.getElementById('bosspip').hidden, 'bar bertukar ke tiga simpul');

  // 8. babak 2: tiga tiang
  god.on = true; ev.length = 0;
  const pusat = () => w().home;
  const antara = (o) => { const P = pusat(), dx = o.x - P.x, dy = o.y - P.y, l = Math.hypot(dx, dy), k = l > 60 ? l - 34 : l + 22; return { x: P.x + (dx / l) * k, y: P.y + (dy / l) * k }; }; // tiang utara terlalu dekat: berdiri di belakangnya
  // kena pemain dahulu: 21 ATK, terkam berhenti
  tunggu(() => w().fasa === 'garis'); Object.assign(g.player, { ...antara(g.objects.find((o) => o.tiang === 'tiang_barat')), inv: 0 }); god.on = false; g.player.hp = g.maxHp;
  { const hp3 = g.player.hp; ok(tunggu(() => w().fasa === 'pulih', 200) && hp3 - g.player.hp > 0 && w().act?.fase === 'henti', `terkam kena pemain dahulu: ${hp3}→${g.player.hp}`); }
  ok(!w().patah.length && m.count('galah_lumpuh') === 0, 'tiang tidak patah bila pemain kena dahulu');
  god.on = true;
  // garis dikunci pada 0.75 s, terkam pada 1.25 s
  ok(tunggu(() => w().fasa === 'garis'), `garis semula: ${w()?.fasa} ${w()?.babak} ${g.mapId}`);
  ok(tunggu(() => w().act?.fase === 'kunci'), `kunci: ${w()?.fasa}`); const tK = w().t, dK = w().act?.dir.join();
  Object.assign(g.player, { x: g.player.x + 40 }); upd(5); ok(w().act?.dir.join() === dK && Math.abs(tK - WR.kunci) < 0.05, `garis dikunci pada ${tK.toFixed(2)} s`);
  ok(tunggu(() => w().fasa === 'terkam', 60) && had('derap') && had('garisKunci') && Math.abs(w().t) < 0.05, 'derap, terkam 1.25 s');
  info.push(`kunci ${tK.toFixed(2)}`);
  // dua kali gagal: petua
  ev.length = 0; Object.assign(g.player, { x: c(20), y: c(18) }); for (let i = 0; i < 3 && !had('petua'); i++) { tunggu(() => w().fasa === 'garis'); Object.assign(g.player, { x: c(30), y: c(18) }); tunggu(() => w().fasa === 'pulih' || w().fasa === 'sangkut', 300); }
  ok(had('petua') && ev.find(([e]) => e === 'petua')[1] === S.quest.find((q) => q.id === 'galah_lumpuh').petua, 'petua selepas dua kali gagal');
  // berdiri antara dia dengan tiang: kait tersangkut, simpul putus, tunggul rata
  for (const id of ['tiang_barat', 'tiang_timur', 'tiang_utara']) {
    const o = g.objects.find((x) => x.tiang === id);
    for (let n = 0; n < 6 && !w().patah.includes(id) && !m.done('galah_lumpuh'); n++) {
      tunggu(() => w().fasa === 'garis'); Object.assign(g.player, { ...antara(o), inv: 0 });
      tunggu(() => w().act?.fase === 'kunci', 80); const d = w().act?.dir || [0, 1]; Object.assign(g.player, { x: g.player.x - d[1] * 30, y: g.player.y + d[0] * 30 }); // ke tepi bila garis berhenti
      tunggu(() => ['sangkut', 'pulih'].includes(w().fasa), 200);
    }
    ok(w().patah.includes(id) || m.done('galah_lumpuh'), `${id} patah`);
    ok(g.rupa(o) === 'tunggul' && !g.blocked(o.x, o.y, 4), `${id}: tunggul rata, boleh dilalui`);
  }
  ok(m.done('galah_lumpuh') && had('tiangPatah'), 'galah_lumpuh: tiga simpul');
  if (ui.dialog) through();

  // 9. babak 3: cap; satu hayunan satu kepingan tanpa mengira ATK; masa tamat: hentak, retak kekal
  ev.length = 0; ok(tunggu(() => w().fasa === 'cap', 400) && w().babak === 3 && had('capNaik'), 'cap diangkat');
  const hayun = () => { for (let i = 0; i < 60 && g.player.cool > 0; i++) upd(1); Object.assign(g.player, { x: w().x + w().face[0] * 16, y: w().y + w().face[1] * 16, face: [-w().face[0], -w().face[1]] }); press('Space'); upd(1); };
  g.player.atk += 900; hayun(); g.player.atk -= 900;
  ok(m.count('cap_pecah') === 1 && had('capRetak'), `ATK besar tetap satu kepingan: ${m.count('cap_pecah')}`);
  g.strike(w(), 1); ok(m.count('cap_pecah') === 1, 'pukulan kedua dalam hayunan yang sama tidak dikira');
  ok(tunggu(() => w().fasa === 'angkat', 300) && had('capTurun') && m.count('cap_pecah') === 1, 'cap diturunkan bila masa tamat, retak kekal');
  ok(tunggu(() => w().fasa === 'cap' && !!w().cap, 300) && w().cap.n === 1, 'cap dibuka semula dengan retak');
  // pengsan babak 3: Cuba lagi di kaki jambatan, babak 3 semula tanpa ulang pengakuan
  god.on = false; ev.length = 0; g.player.hp = 1; g.player.inv = 0; tunggu(() => had('die'), 900);
  ok(had('die') && ev.find(([e]) => e === 'die')[1].pilih && ui.choosing && ui.dialog.choice.map((x) => x.label).join() === 'Cuba lagi,Pulang', 'pengsan babak 3: Cuba lagi / Pulang');
  through('Cuba lagi'); ok(g.mapId === 'bukit' && g.player.x === W.arena.kaki[0] && g.player.y === W.arena.kaki[1] && m.done('muka_buka') && m.done('galah_lumpuh') && !adegan.on, 'Cuba lagi: kaki jambatan');
  upd(2); ok(w().babak === 3 && g.rupa(g.objects.find((o) => o.tiang === 'tiang_barat')) === 'tunggul', 'sambung babak 3, tiang kekal tunggul');
  god.on = true; tunggu(() => w().fasa === 'cap', 600);
  const g0 = g.player.gold, x0 = g.player.xp, l0 = g.player.level;
  for (let k = 0; k < 6 && !m.done('cap_pecah'); k++) { if (w().fasa !== 'cap') tunggu(() => w().fasa === 'cap', 600); hayun(); }
  ok(m.done('cap_pecah') && w().fasa === 'kalah' && !g.akhir && had('capPecah'), 'cap pecah: semua bahaya berhenti');
  ok(g.player.gold === g0 + 45 && (g.player.xp !== x0 || g.player.level !== l0), `ganjaran sekali: syiling ${g.player.gold - g0}`);
  ok(ui.dialog && /Cap pecah/.test(ui.line?.text || ''), 'baris cap pecah');
  // simpan dua kali: ganjaran sekali
  { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); g.load(JSON.parse(JSON.stringify(g.save()))); ok(g.player.gold === g0 + 45, 'muat dua kali: ganjaran tidak berulang'); }

  // 10. pengsan babak 1 dan 2: Pulang dan Cuba lagi; titik sambung
  arena('galah_lumpuh', c(24), c(17)); god.on = false; ev.length = 0; upd(2); g.player.hp = 1; g.player.inv = 0; tunggu(() => had('die'), 900);
  ok(ui.choosing && ev.find(([e]) => e === 'die')[1].pilih, 'pengsan babak 1: pilihan');
  through('Pulang'); ok(g.mapId === 'kampung' && !ui.dialog && m.done('muka_buka') && !m.done('galah_lumpuh'), 'Pulang: ke kampung membeli bekal, pengakuan tidak diulang');
  arena('galah_lumpuh', c(24), c(17)); upd(2); w().hp = 1; tunggu(() => w().fasa === 'bidik'); g.strike(w(), 1); through(); god.on = true;
  tunggu(() => w().fasa === 'garis'); Object.assign(g.player, antara(g.objects.find((o) => o.tiang === 'tiang_utara'))); tunggu(() => w().act?.fase === 'kunci'); { const d = w().act?.dir || [0, 1]; Object.assign(g.player, { x: g.player.x - d[1] * 30, y: g.player.y + d[0] * 30 }); } tunggu(() => w().patah.length > 0, 300);
  ok(w().patah.length === 1 && m.count('galah_lumpuh') === 1, 'satu simpul putus');
  god.on = false; ev.length = 0; g.player.hp = 1; g.player.inv = 0; tunggu(() => had('die'), 900); through('Cuba lagi'); upd(2);
  ok(w().babak === 1 && w().hp === 360 && !w().patah.length && m.count('galah_lumpuh') === 0 && g.objects.filter((o) => o.type === 'tiang_arena').every((o) => g.rupa(o) !== 'tunggul'), 'pengsan babak 2: sambung dari babak 1, tiang tegak');
  // keluar arena: kembali ke titik simpan
  god.on = true; tunggu(() => w().fasa === 'bidik'); Object.assign(g.player, { x: c(24), y: c(31) }); upd(2);
  ok(!w().fasa && had('warisBalik'), 'keluar arena: Waris kembali ke batu');

  // 11. senjata permulaan dan gear terbaik: cap tetap tiga hayunan
  for (const [tag, atk] of [['permulaan', 3], ['terbaik', 40]]) {
    arena('cap_pecah', c(24), c(15)); god.on = true; g.player.atk = atk; upd(2); tunggu(() => w().fasa === 'cap', 600);
    let n = 0; for (let k = 0; k < 9 && !m.done('cap_pecah'); k++) { if (w().fasa !== 'cap') tunggu(() => w().fasa === 'cap', 600); hayun(); n++; }
    ok(m.done('cap_pecah') && n === 3, `${tag}: cap pecah dalam ${n} hayunan`); if (ui.dialog) through();
  }
  arena('galah_lumpuh', c(24), c(15)); god.on = true; upd(2); g.player.atk = 3; const hpB = w().hp; tunggu(() => w().fasa === 'rehat'); Object.assign(g.player, { x: w().x, y: w().y + 18, face: [0, -1] }); press('Space'); upd(1);
  ok(w().hp < hpB, `senjata permulaan melukai babak 1: ${hpB}→${w().hp}`); god.on = false;

  // 12. muat selepas cap pecah: adegan tuil bermula sendiri; kemenangan tanpa kejar; simpang; cincin; kredit
  prep({ done: upto('perigi_pulang'), map: 'kampung' }); const a1 = view.cam.a; frames(2);
  ok(adegan.on && adegan.key === 'menang' && g.mapId === 'bukit' && Math.abs(g.player.x - (c(12) - 4) - 12) < 20, `muat selepas cap pecah: adegan tuil ${adegan.key} ${g.mapId}`);
  const ml = []; for (let i = 0; i < 20 && ui.dialog; i++) { ml.push([adegan.fasa, g.mapId, ui.line.text, view.cam.a]); ok(!ui.choosing && !document.querySelector('#pilihan button')?.textContent.match(/kejar/i), 'tiada butang kejar'); frames(20); press('KeyE'); }
  ok(['tuil', 'naik', 'tali', 'selekoh', 'simpang', 'bayang'].every((f) => ml.some(([x]) => x === f)), `fasa kemenangan: ${[...new Set(ml.map(([f]) => f))]}`);
  ok(ml.some(([f, map]) => f === 'simpang' && map === 'kampung') && ml.some(([, , t]) => /racun paya/.test(t)) && ml.every(([, , , a]) => a === a1), 'simpang: Tok menamakan pelaku; kamera tidak berpusing');
  ok(ml.some(([, , t]) => /serpihan|cincin/i.test(t)), 'cincin diserahkan');
  ok(m.done('perigi_pulang') && m.penutup === 'kredit' && g.save().misi.penutup === 'kredit' && !adegan.on && view.focus === null, 'perigi_pulang, kredit tertunda disimpan');
  frames(2); ok(kredit.on && !document.getElementById('kredit').hidden && R().audio().want === 'kredit', `kredit bermula, lagu kredit: ${R().audio().want}`);
  ok(SECRET.test(document.getElementById('kredit').textContent), 'kredit menyebut nama sebenar');
  // muat semasa kredit: kredit semula
  { const s = JSON.parse(JSON.stringify(g.save())); kredit.tamat(); adegan.finish(); g.load(s); frames(2); ok(kredit.on && m.penutup === 'kredit', 'muat semasa kredit tertunda: kredit semula'); }
  press('Escape'); frames(2);
  ok(!kredit.on && adegan.on && adegan.key === 'pasca' && g.mapId === 'asing' && m.penutup === 'pasca' && g.player.sembunyi, 'Langkau kredit: jeti asing');
  ok(adegan.props().some((p) => p.name === 'waris_tambang_duduk') && g.objects.some((o) => o.type === 'papan_terbalik'), 'sampan, papan diterbalikkan');
  frames(60 * 3); ok(R().insets.name === 'mata_air', 'lumpur disapu dari tanda mata air kedua');
  ok(!g.props().some((o) => o.mark), 'tiada penanda misi baharu');
  frames(60 * 6); ok(!adegan.on && g.mapId === 'kampung' && m.penutup === null && !g.player.sembunyi && g.save().misi.penutup === null && view.focus === null, 'kawalan pulih di kampung');
  { const s = JSON.parse(JSON.stringify(g.save())); g.load(s); frames(2); ok(!kredit.on && !adegan.on, 'muat selepas kredit: tiada kredit'); }
  // langkau jeti asing
  prep({ done: m.mainLine, map: 'kampung' }); m.penutup = 'pasca'; frames(2); ok(adegan.key === 'pasca', 'muat: jeti asing tertunda'); document.getElementById('langkaukredit').click(); frames(1);
  ok(!adegan.on && g.mapId === 'kampung' && m.penutup === null, 'Langkau jeti asing');

  // 13. dunia selepas tamat: Din menjaga kedai paya, satu kedai, Tok di kampung, topeng di bibir perigi, reaksi
  prep({ done: m.mainLine, map: 'kampung' }); frames(2);
  ok(/^Cerita selesai/.test(ui.endText()) && !m.main, `hujung: ${ui.endText()}`);
  for (const k of Object.keys(g.worlds)) if (!g.worlds[k].map.adegan) g.enter(k, g.worlds[k].map.spawn.x, g.worlds[k].map.spawn.y);
  g.enter('kampung', 237, 522);
  ok(dinBadan().join() === 'paya' && kedaiDin().join() === 'din@paya', `satu Din, satu kedai: ${dinBadan()} ${kedaiDin()}`);
  ok(npc('tok', 'kampung'), 'Tok pulang ke kampung');
  g.enter('bukit', W.spawn.x, W.spawn.y); upd(2); ok(!g.npcs.length && !g.enemies.some((e) => e.type === 'waris_tambang') && !g.objects.some((o) => o.type === 'sampan' && g.active(o)), 'bukit tanpa Tok, Din, Waris dan sampan'); g.enter('kampung', 237, 522);
  ok(g.props().some((o) => o.sprite === 'topeng_ombak' || o.name === 'topeng_ombak' || o.id === 'topeng_perigi') || g.objects.some((o) => o.type === 'topeng_ombak'), 'topeng di bibir perigi');
  for (const id of ['tok', 'makkiah', 'inah', 'pakbesi', 'salmah', 'nek']) { const r = S.reaksi[id]?.find(([s]) => s === 'perigi_pulang'); ok(r && g.reaksi(id) === r[1], `reaksi ${id} selepas tamat`); }
  ok(g.bual(g.worlds.kampung.npcs.find((n) => n.id === 'jali'))?.selepas === 'perigi_pulang', 'Pak Jali bual selepas tamat');
  prep({ done: m.mainLine, map: 'paya', x: 528, y: 200 }); stand(npc('din')); press('KeyE');
  ok(ui.dialog && (ui.choosing || /./.test(ui.line?.text || '')), 'Din di paya boleh dibual'); through();

  // 14. kamera: dialog NPC tidak berpusing di bukit; lagu ikut detik
  prep({ done: upto('muka_buka'), map: 'bukit', x: c(24), y: c(19) }); const din = npc('din'); const a2 = view.cam.a;
  Object.assign(g.player, { x: din.x, y: din.y + 30 }); stand(din); press('KeyE'); const dialogOn = !!ui.dialog; press('KeyQ'); press('KeyR'); press('KeyR'); frames(30);
  ok(!dialogOn || view.cam.a === a2, `kamera kekal dalam dialog NPC: ${a2}→${view.cam.a}`); through();
  const lagu = (n = 40) => { frames(n); return R().audio().want; };
  prep({ done: upto('tiga_ikat'), map: 'bukit' }); g.enemies = []; ok(lagu() === 'perigi', `lagu Perut Bukit: ${R().audio().want}`);
  prep({ done: upto('muka_buka'), map: 'bukit' }); stand(tk.batu); press('KeyE'); ok(lagu() === 'dedah', `lagu pengakuan: ${R().audio().want}`); adegan.finish();
  arena('galah_lumpuh', c(24), c(17)); god.on = true; ok(lagu() === 'akhir', `lagu pertarungan akhir: ${R().audio().want}`); god.on = false;

  // 15. sampingan Pesan terakhir atuk: dua lipatan, Mak Kiah, ganjaran sekali
  prep({ done: upto('turun_atuk'), map: 'kampung' }); const qm = g.npcs.find((n) => n.id === 'makkiah');
  stand(qm); press('KeyE'); const sp = []; for (let i = 0; i < 12 && ui.dialog; i++) { if (ui.choosing) { const k = ui.dialog.choice.findIndex((x) => /Pesan|surat|Terima/i.test(x.label)); ui.pick(k >= 0 ? k : ui.dialog.choice.length - 1); R().tick(1 / 60); continue; } sp.push(R().insets.name); press('KeyE'); }
  ok(m.done('pesan_mula') && sp.includes('lipat'), `pesan_mula: ${m.done('pesan_mula')} ${sp}`);
  stand(tk.bibir_perigi); press('KeyE'); const sp2 = []; for (let i = 0; i < 8 && ui.dialog; i++) { sp2.push(R().insets.name); press('KeyE'); }
  ok(m.done('pesan_lipat') && sp2.includes('lipat_cantum'), `lipatan dicantum: ${sp2}`);

  g.emit = emit0; g.rand = Math.random; sedia(R());
  return out.length ? out.join('\n') : `ok: peta bukit + dasar perigi + jeti asing, pintu berpalang hingga amaran, ukiran, penahan 6 urutan + muat setiap serat, Tok/Din galeri + satu Din, pengakuan (nama selepas topeng, langkau, simpan), babak 1 [${info}] kait/hentak/elak, babak 2 tiang/petua/kena dahulu, babak 3 cap satu hayunan, pengsan 3 babak (Cuba lagi/Pulang), senjata permulaan dan terbaik, ganjaran sekali, muat selepas pecah, kemenangan, kredit + jeti asing + muat, dunia selepas tamat, kamera, lagu, sampingan`;
}
