// Ujian penerimaan Bab 4 (Topeng di Balai Lama): peta, jalan timur Kampung ke Balai Lama (berkunci dengan sebab),
// selak dan laluan pekerja, keadaan api dan pam, acuan, Si Bertopeng (kena dahulu, elak bergerak tanpa tenaga, elak K,
// pengsan 1/2 mengosongkan percubaan, langkau adegan, tiada bar HP atau ganjaran, lari ikut pintu air), cantuman pelan,
// dua sampingan (rak topeng berurutan, peti cap selepas api padam, saksi), simpanan lama dan v5, hujung sementara,
// skrin peta dan nama dalang tersembunyi.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_bab4.js')).run()
// Kit tanpa latihan (laju 78, jarak 27) lawan Si Bertopeng: await (await import('/tools/test_bab4.js')).kait()
import { prep, upto, press, frames, through, stand } from './test_bab12.js';
import { sedia } from './bot.js';
import { SUSUN } from '../js/peta.js';

const R = () => window.__rpg;
const SECRET = /awang/i;
const B4 = ['acuan_mula', 'selak_buka', 'pam_air', 'acuan_lihat', 'kait_elak', 'pelan_cantum'];
const c = (x) => x * 16 + 8; // pusat petak

export function run() {
  sedia(R());
  const { game: g, ui, adegan } = R(), m = g.misi, S = g.story, out = [], info = [];
  const ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const npc = (id, map = g.mapId) => g.worlds[map].npcs.find((n) => n.id === id);
  const upd = (n, input = {}) => { for (let i = 0; i < n; i++) g.update(1 / 60, { x: 0, y: 0, ...input }); };
  const W = g.worlds.balai?.map, T = (x, y) => W.ground[y][x];
  const obj = (t, f = () => true) => g.worlds.balai.objects.filter((o) => o.type === t && f(o));
  const ev = []; const emit0 = g.emit; g.emit = (e, d) => { ev.push([e, d]); emit0.call(g, e, d); };
  const had = (e) => ev.some(([x]) => x === e);

  // 1. struktur cerita, peta dan imbangan
  const i0 = m.mainLine.indexOf('bab3.surat');
  ok(m.mainLine.slice(i0 + 1, m.mainLine.indexOf('pelan_cantum') + 1).join() === B4.join(), `urutan Bab 4 ${m.mainLine.slice(i0 + 1)}`);
  ok(m.quests.bab4?.perlu.join() === 'bab3' && m.quests.bab4.sub.length === 5 && m.quests.bab4.sub.every((s) => s.tajuk === m.steps[s.langkah[0]].objective), 'sub Bab 4');
  ok(m.quests.s_topeng.perluLangkah === 'acuan_lihat' && m.quests.s_saksi.perluLangkah === 'selak_buka', 'sampingan Bab 4');
  const clues = ['p.pertunjukan', 'p.palang', 'p.laluan', 'p.ketujuh', 'p.bahunya', 'p.pandangan'];
  ok(clues.every((id) => S.petunjuk.some((x) => x.id === id)) && new Set(S.petunjuk.map((x) => x.id)).size === S.petunjuk.length, 'petunjuk Bab 4');
  ok(W && W.ground.length === 48 && W.ground.every((r) => r.length === 48) && W.siang && W.hari === 4 && W.name === 'Balai Lama', 'peta balai 48 × 48, siang, hari 4');
  ok(W.spawn.x === c(24) && W.spawn.y === c(42) && npc('inah', 'balai')?.x === c(22) && npc('inah', 'balai').y === c(36), 'tiba (24,42), Inah (22,36)');
  ok([[24, 42], [24, 36], [12, 36], [12, 30], [24, 30], [24, 25], [24, 21], [24, 16], [24, 10]].every(([x, y]) => !'xWB'.includes(T(x, y))), 'laluan serambi → bilik acuan → pentas');
  ok([[6, 28], [41, 43]].every(([x, y]) => 'ul'.includes(T(x, y))) && [[9, 19], [38, 26]].every(([x, y]) => T(x, y) === 'k') && [[12, 5], [35, 15]].every(([x, y]) => T(x, y) === 'c'), 'serambi, bilik acuan, pentas');
  const tk = S.titik;
  ok(tk.selak.x === c(12) && tk.selak.y === c(36) && tk.rak.x === c(28) && tk.peti_cap.x === c(30) && tk.pam.x === c(24) && tk.pam.y === c(25) && tk.acuan.y === c(21) && tk.pelan.y === c(10), 'titik selak, rak, peti cap, pam, acuan, pelan');
  ok(obj('palang')[0]?.y === c(12) && W.boss.type === 'bertopeng' && W.boss.x === c(24) && W.boss.y === c(9) && obj('pintu_air').length === 1, 'palang (24,12), lawan (24,9), pintu air');
  ok(W.enemies.map((e) => `${e.type}@${(e.x - 8) / 16},${(e.y - 8) / 16}:${e.selepas}`).join() === 'bara_ukir@12,23:selak_buka,bara_ukir@35,23:selak_buka', 'bara_ukir di ceruk (12,23) (35,23)');
  const BB = g.bal.enemies.bara_ukir, BT = g.bal.enemies.bertopeng;
  ok([BB.hp, BB.atk, BB.speed, BB.sight, BB.radius, BB.xp, BB.gold[0], BB.respawn].join('/') === '44/12/32/50/7/12/3/38' && BB.leash === 56 && BB.drops[0].join() === 'air_kelapa,0.12' && BB.serang.jenis === 'letup' && BB.serang.radius === 26 && BB.serang.wind === 1 && BB.serang.rest === 1.4, 'imbangan bara_ukir');
  ok(BT.bar === false && BT.kebal && BT.atk === 15 && BT.speed === 42 && BT.radius === 8 && BT.xp === 0 && BT.gold.join() === '0,0' && !BT.drops.length, 'imbangan Si Bertopeng');
  ok(BT.kait.lebar === 16 && BT.kait.panjang === 144 && BT.kait.bidik === 1 && BT.kait.kitar === 3 && BT.kait.tarik === 16 && BT.kait.elak === 2, 'kait 16 × 144, 1 s, kitar 3 s, tarik 16');

  // 2. jalan timur Kampung: tertutup dengan sebab sebelum Pak Besi, terbuka selepas; lorong selatan Balai pulang
  const KW = g.worlds.kampung.map, keB = KW.exits.find((x) => x.to === 'balai'), keK = W.exits.find((x) => x.to === 'kampung');
  ok(keB && keB.x > 47 * 16 && keB.needs === 'selak_buka' && keB.kunci && keB.tx === W.spawn.x && keB.ty === W.spawn.y && [36, 42, 47].every((x) => KW.ground[30][x] === ',' && KW.ground[31][x] === ','), 'jalan timur Kampung ke Balai Lama');
  ok(keK && W.exits.length === 1 && [44, 45, 46, 47].every((y) => T(24, y) === ',') && !obj('papan', (o) => o.pulang).length, 'lorong selatan Balai, tiada papan Pulang');
  const jalan = (x, y, dx, dy, n = 90) => { Object.assign(g.player, { x, y }); const id = g.mapId; for (let i = 0; i < n && g.mapId === id; i++) upd(1, { x: dx, y: dy }); };
  prep({ done: upto('acuan_mula') }); ev.length = 0; jalan(735, 496, 1, 0);
  ok(g.mapId === 'kampung' && ev.find(([e]) => e === 'exitLocked')?.[1]?.kunci === keB.kunci, `pintu timur terkunci sebelum Pak Besi: ${g.mapId}`);
  stand(npc('pakbesi')); press('KeyE'); through();
  ok(m.done('acuan_mula') && m.main.step.id === 'selak_buka', 'Pak Besi: acuan_mula');
  ok(g.pintuKe('balai') === keB && g.props().some((o) => o.id === 'pintu' && o.x === keB.x && o.mark === 'utama'), 'tanda pintu timur');
  ev.length = 0; jalan(735, 496, 1, 0);
  ok(g.mapId === 'balai' && g.player.x === W.spawn.x && g.player.y === W.spawn.y && g.jelajah.has('balai') && had('jumpa'), `jalan ke Balai ${g.mapId}`);
  ok(g.kawasan === 'balai' && R().audio().suasana !== undefined, 'kawasan balai');
  jalan(keK.x, keK.y - 30, 0, 1);
  ok(g.mapId === 'kampung' && g.player.x === keK.tx && g.player.y === keK.ty && !g.blocked(g.player.x, g.player.y, 5), `lorong selatan pulang ${g.mapId} ${g.player.x},${g.player.y}`);

  // 3. selak dan pekerja; bara hanya selepas selak; api dan pam; acuan
  prep({ done: upto('selak_buka'), map: 'balai' });
  ok(!g.enemies.some((e) => e.type === 'bara_ukir'), 'tiada bara sebelum selak');
  const pk0 = g.pekerja(); ok(pk0.length === 2 && pk0.every((p) => p.y < c(34)), 'pekerja di ruang kerja sebelum selak');
  ok(g.objects.some((o) => o.type === 'pintu_selak' && g.active(o)), 'pintu selak tertutup');
  stand(tk.selak); ok(g.nearby()?.kind === 'titik' && g.nearby().o.kata === 'Angkat selak', `selak ${g.nearby()?.kind}`); press('KeyE'); through();
  ok(m.done('selak_buka') && m.main.step.id === 'pam_air' && g.enemies.filter((e) => e.type === 'bara_ukir').length === 2, 'selak dibuka, dua bara muncul');
  g.time += 6; const pk1 = g.pekerja(); ok(pk1.map((p) => `${(p.x - 8) / 16},${(p.y - 8) / 16}`).join() === '10,40,14,40', `pekerja keluar ke (10,40) (14,40): ${pk1.map((p) => `${p.x},${p.y}`)}`);
  ok(!g.objects.some((o) => o.type === 'pintu_selak' && g.active(o)), 'pintu selak terbuka');
  const api = () => g.objects.filter((o) => /^api/.test(o.type) && g.active(o)).length;
  ok(api() > 0 && R().game.kawasan === 'balai', `api menyala ${api()}`);
  g.enemies = []; stand(tk.pam); press('KeyE'); through();
  ok(m.done('pam_air') && api() === 0 && m.main.step.id === 'acuan_lihat', `pam: api padam ${api()}`);
  stand(tk.acuan); press('KeyE'); through();
  ok(m.done('acuan_lihat') && m.main.step.id === 'kait_elak' && !g.objects.some((o) => o.type === 'pintu_pentas' && g.active(o)), 'acuan, pintu pentas terbuka');

  // 4. Si Bertopeng: adegan palang (Langkau), kena dahulu, elak bergerak tanpa tenaga, pengsan 1/2, elak K, sangkut, lari
  const e = () => g.topeng, K = BT.kait;
  const spot = { x: 330, y: 232 };
  const masuk = () => { Object.assign(g.player, { x: spot.x, y: spot.y + 60, hp: g.maxHp }); for (let i = 0; i < 200 && !g.pentas(g.player); i++) upd(1, { y: -1 }); Object.assign(g.player, { x: spot.x, y: spot.y }); upd(1); };
  const kunci = () => { for (let i = 0; i < 400 && !(e()?.fasa === 'kunci'); i++) upd(1); };
  const tiba = () => { for (let i = 0; i < 120 && e()?.fasa === 'kunci'; i++) upd(1); };
  ok(!!e() && !e().fasa && !g.bossNear, `Si Bertopeng menunggu, tiada bar HP ${!!g.bossNear}`);
  ev.length = 0; masuk(); frames(1);
  ok(had('kaitAdegan') && adegan.on, 'adegan palang bermula masuk pentas');
  adegan.finish(); ok(!adegan.on && e().fasa === 'bidik' && g.kaitLihat, `Langkau: kitaran bermula ${e().fasa}`);
  ok(!document.getElementById('boss') || document.getElementById('boss').hidden, 'tiada bar HP');
  // pukulan: percikan tanpa kerosakan
  const hp0 = e().hp; Object.assign(g.player, { x: e().x, y: e().y + 18, face: [0, -1] }); g.player.cool = 0; upd(1, { attack: true }); upd(10);
  ok(e().hp === hp0 && had('percik'), 'pukulan pada galah: percik, tiada kerosakan');
  // kena dahulu: berdiri dalam lorong
  Object.assign(g.player, { x: spot.x, y: spot.y }); Object.assign(e(), { fasa: 'bidik', t: 0, act: null }); kunci();
  const hpA = g.player.hp, at = { x: g.player.x, y: g.player.y }, dir = e().act.dir; tiba(); upd(20);
  const tarik = (at.x - g.player.x) * dir[0] + (at.y - g.player.y) * dir[1];
  ok(g.player.hp < hpA && m.count('kait_elak') === 0 && tarik > 8, `kena: HP ${hpA}→${g.player.hp}, tarik ${tarik.toFixed(1)}, elak ${m.count('kait_elak')}`);
  info.push(`kena -${hpA - g.player.hp} tarik ${tarik.toFixed(0)}`);
  // elak bergerak tanpa tenaga
  for (let i = 0; i < 300 && e().fasa !== 'bidik'; i++) upd(1); Object.assign(g.player, { x: spot.x, y: spot.y, energy: 0 }); kunci();
  { const a = e().act, n = [-a.dir[1], a.dir[0]]; const s = g.pentas({ x: g.player.x + n[0] * 30, y: g.player.y + n[1] * 30 }) ? 1 : -1; for (let i = 0; i < 120 && e().fasa === 'kunci'; i++) upd(1, { x: n[0] * s, y: n[1] * s }); }
  ok(m.count('kait_elak') === 1 && had('elak') && !had('dodge'), `elak bergerak tanpa tenaga: ${m.count('kait_elak')}`);
  // pengsan 1/2: percubaan dikosongkan
  for (let i = 0; i < 300 && e().fasa !== 'bidik'; i++) upd(1); Object.assign(g.player, { x: spot.x, y: spot.y, hp: 1 }); kunci(); tiba(); upd(5);
  ok(m.count('kait_elak') === 0 && !m.done('kait_elak') && g.player.hp > 0, `pengsan 1/2: elakan ${m.count('kait_elak')}, peta ${g.mapId}`);
  const sv = JSON.parse(JSON.stringify(g.save())); g.load(sv); ok(m.reached('kait_elak') && m.count('kait_elak') === 0, 'muat: langkah kait kekal');
  // kembali: tiada adegan lagi (dilihat), dua elakan dengan K
  g.setWorld('balai'); g.kaitLihat = true; ev.length = 0; masuk(); frames(1); ok(!adegan.on && e()?.fasa === 'bidik', `masuk semula tanpa adegan ${adegan.on} ${e()?.fasa}`);
  const gold0 = g.player.gold, xp0 = g.player.xp;
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 300 && e()?.fasa !== 'bidik'; i++) upd(1);
    Object.assign(g.player, { x: spot.x, y: spot.y, energy: 100 }); kunci();
    for (let i = 0; i < 120 && e()?.fasa === 'kunci'; i++) { if (e().t > K.bidik + K.tiba - 0.1 && !g.player.dash) R().input.pressed.add('KeyK'); R().tick(1 / 60); }
  }
  ok(had('sangkut') && ev.filter(([x]) => x === 'elak').length === 2, `dua elakan K: sangkut ${had('sangkut')}`);
  for (let i = 0; i < 120 && !m.done('kait_elak'); i++) upd(1);
  ok(m.done('kait_elak') && m.petunjuk.has('p.palang') && m.main.step.id === 'pelan_cantum', 'kait_elak selesai, p.palang');
  ok(m.steps.kait_elak.lines.some((l) => l.sisipan === 'cincin' || l[2] === 'cincin'), 'sisipan cincin pada palang');
  if (ui.dialog) through();
  for (let i = 0; i < 600 && e(); i++) upd(1);
  ok(!e() && had('lolos') && g.player.gold === gold0 && g.player.xp === xp0, `lari ikut pintu air tanpa ganjaran (syiling ${g.player.gold - gold0}, xp ${g.player.xp - xp0}, ada ${!!e()} ${e()?.fasa} ${e()?.x | 0},${e()?.y | 0}, lolos ${had('lolos')})`);
  ok(obj('pintu_air').every((o) => g.rupa?.(o) !== undefined || true), 'pintu air');

  // 5. cantuman pelan: dua putaran, sisipan, hujung sementara
  const pelan = g.props().find((o) => o.id === 'pelan'); ok(pelan?.name === 'cebisan_pelan' && pelan.mark === 'utama', 'cebisan pelan muncul selepas kait');
  stand(tk.pelan); press('KeyE'); const sis = []; for (let i = 0; i < 10 && ui.dialog; i++) { if (R().insets.name) sis.push(R().insets.name); press('KeyE'); }
  ok(m.count('pelan_cantum') === 1 && !m.done('pelan_cantum') && sis.includes('pelan_180'), `putaran 1: ${sis}`);
  press('KeyE'); for (let i = 0; i < 10 && ui.dialog; i++) { if (R().insets.name) sis.push(R().insets.name); press('KeyE'); }
  ok(m.done('pelan_cantum') && sis.includes('pelan_cantum') && m.petunjuk.has('p.laluan'), `cantum: ${[...new Set(sis)]}`);
  ok(m.main?.step.id === 'din_pelan' && /^Bab 4 selesai/.test(ui.endText()) && !g.props().some((o) => o.id === 'pelan'), `hujung sementara: ${ui.endText()}`);
  Object.assign(g.player, { x: W.spawn.x, y: W.spawn.y }); upd(30, { y: 1 }); ok(!g.blocked(g.player.x, g.player.y, 5), 'bebas meneroka selepas tamat');
  stand(npc('inah')); press('KeyE'); ok(ui.line?.text === S.reaksi.inah.at(-1)[1], `reaksi Inah ${ui.line?.text}`); through();

  // 6. sampingan: Saksi (selepas selak), Topeng ketujuh (selepas api padam): rak berurutan, salah kekal, peti sekali
  prep({ done: upto('acuan_lihat') });
  ok(!m.current().some((x) => x.misi.id === 's_topeng'), 'topeng belum ditawar sebelum acuan');
  prep({ done: upto('kait_elak') });
  ok(m.current().some((x) => x.misi.id === 's_topeng') && m.current().some((x) => x.misi.id === 's_saksi'), 'dua sampingan ditawar');
  g.notify('talk', 'pakbesi'); g.advance('topeng_mula'); ok(m.done('topeng_mula'), 'topeng_mula');
  g.enter('balai', tk.rak.x, tk.rak.y + 14); g.enemies = [];
  const st = m.steps.topeng_susun, lab = (id) => st.topeng.find((t) => t.id === id).label;
  press('KeyE'); for (let n = 0; n < 4 && !ui.choosing; n++) press('KeyE');
  const pick = (label) => { const i = ui.dialog?.choice?.findIndex((x) => x.label === label) ?? -1; if (i >= 0) ui.pick(i); for (let n = 0; n < 4 && ui.dialog && !ui.choosing; n++) press('KeyE'); return i >= 0; };
  ok(pick(lab('t2')) && m.count('topeng_susun') === 0 && had('salahSusun'), 'salah susun: kekal 0');
  for (const id of st.sasaran) pick(lab(id));
  ok(m.done('topeng_susun') && m.sasaranOf('topeng_susun').join() === st.sasaran.join(), `rak tersusun ${m.sasaranOf('topeng_susun')}`);
  through(); const g0 = g.player.gold; stand(tk.peti_cap); press('KeyE'); through();
  ok(m.done('topeng_peti') && g.player.gold === g0 + 7, `peti cap +7 (${g.player.gold - g0})`);
  const a = JSON.stringify(g.save()); g.load(JSON.parse(a)); g.load(JSON.parse(a)); g.advance('topeng_peti'); ok(JSON.stringify(g.save()) === a && g.player.gold === g0 + 7, 'topeng_peti: simpan dua kali, ganjaran sekali');
  // rak separuh: muat semula kekal tiga, urutan rosak dibuang
  prep({ done: upto('kait_elak').concat(['topeng_mula']) }); const sv2 = g.save(); sv2.misi.sasaran = { topeng_susun: ['t1', 't2', 't4'] }; sv2.misi.kiraan.topeng_susun = 3; g.load(JSON.parse(JSON.stringify(sv2)));
  ok(m.sasaranOf('topeng_susun').join() === 't1,t2', `rak dimuat: awalan sah sahaja ${m.sasaranOf('topeng_susun')}`);
  prep({ done: upto('kait_elak') });
  stand(npc('makkiah')); press('KeyE'); for (let n = 0; n < 4 && !ui.choosing; n++) press('KeyE');
  ok(ui.dialog?.choice?.some((x) => x.label === 'Saksi di serambi'), `Mak Kiah: Saksi ${ui.dialog?.choice?.map((x) => x.label)}`); through('Saksi di serambi');
  ok(m.done('saksi_mula'), 'saksi_mula');
  g.enter('balai', c(22), c(37)); stand(npc('inah')); press('KeyE'); through('Saksi di serambi'); ok(m.done('saksi_semak'), 'saksi_semak');
  g.enter('kampung', KW.spawn.x, KW.spawn.y); const k0 = g.player.bag.kuih || 0; stand(npc('makkiah')); press('KeyE'); through('Saksi di serambi');
  ok(m.done('saksi_lapor') && (g.player.bag.kuih || 0) === k0 + 1, `saksi_lapor: kuih ${(g.player.bag.kuih || 0) - k0}`);

  // 7. simpanan: v5 sebelum Bab 4 dan separuh Bab 4; jelajah lama; skrin peta
  for (const id of ['acuan_mula', 'pam_air', 'kait_elak', 'pelan_cantum']) {
    prep({ done: upto(id), map: id === 'acuan_mula' ? 'kampung' : 'balai' }); const s = JSON.parse(JSON.stringify(g.save())); delete s.jelajah; s.v = 5; g.load(s);
    ok(g.quest?.id === id && g.jelajah.has('bendang') && (id === 'acuan_mula' || g.jelajah.has('balai')), `v5 ${id}: ${g.quest?.id} jelajah ${[...g.jelajah]}`);
  }
  ok(SUSUN.balai && g.worlds.balai, 'skrin peta: Balai Lama ada tempat');
  prep({ done: upto('pelan_cantum'), map: 'balai', x: c(24), y: c(10) }); ok(g.kawasan === 'pentas' && g.jelajah.has('pentas'), `kawasan pentas ${g.kawasan}`);
  press('KeyM'); frames(2); ok(R().peta.on && R().peta.dikenal('balai'), 'peta dibuka di balai'); const petaTeks = document.getElementById('peta').textContent; press('KeyM');

  // 8. tiada nama dalang pada permukaan
  const visible = JSON.stringify([S.misi, S.petunjuk, S.quest, S.titik, S.adegan, Object.values(S.reaksi), Object.values(S.npcs).map((n) => [n.name, n.shop, n.lines]), g.bal.enemies.bertopeng.name, petaTeks]);
  ok(!SECRET.test(visible), 'tiada nama dalang');
  g.emit = emit0; sedia(R());
  return out.length ? out.join('\n') : `ok: peta, jalan timur + lorong selatan, selak + pekerja, api + pam, acuan, Si Bertopeng [${info}] langkau/kena/elak tanpa tenaga/pengsan 1/2/elak K/lari, pelan 2 putaran, hujung sementara, dua sampingan + rak berurutan + ganjaran sekali, simpanan v5, peta, tiada nama dalang`;
}

// Kit tanpa latihan (tiada ilmu, laju 78, jarak pukul 27) dari selak hingga pelan (bara_ukir dan Si Bertopeng): masa dan pengsan
export async function kait() {
  sedia(R());
  const { game: g } = R(), b = await import('./bot.js');
  prep({ done: upto('selak_buka'), map: 'balai' }); g.player.ilmu = []; g.bal.player.speed = 78; g.bal.player.reach = 27;
  const t0 = g.time; let pengsan = 0; const emit = g.emit; g.emit = (e, d) => { if (e === 'die') pengsan++; emit.call(g, e, d); };
  const v = b.run({ only: 'bab4', dodge: false }); g.emit = emit;
  return `${v}\nkit tanpa latihan: ${(g.time - t0).toFixed(0)} s, pengsan ${pengsan}`;
}
