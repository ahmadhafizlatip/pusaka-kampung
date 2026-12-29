// Bot ujian: main quest dari mula sampai cincin_padan (Bab 1-5) melalui input sebenar.
// Guna: buka http://127.0.0.1:8123, mula game baru, kemudian: (await import('/tools/bot.js')).run()
// run({ dodge: false }) main tanpa elak dan skill, untuk ukur kesukaran.
// Masih di skrin tajuk (contoh selepas muat semula, bila pelayar automatik menolak confirm() "Mula semula?"): sedia() mula
// permainan baharu tanpa pembukaan. Tanpa ini setiap langkah tamat masa kerana tick() tidak menggerakkan hero di luar permainan.
export function sedia(R = window.__rpg) {
  if (!R.playing) R.mula();
  if (R.adegan.on) R.adegan.finish();
  if (R.peta?.on) R.peta.close(); // skrin peta juga menghentikan permainan
  R.ui.close(); R.ui.closePanel(); R.input.stick = [0, 0]; R.input.held = false; // dialog atau panel terbuka juga menghentikan hero
  if (!R.playing) throw new Error('Bot: permainan tidak bermula');
}
export function run({ dodge = true, only = null } = {}) {
  sedia();
  const R = window.__rpg, G = R.game, P = G.player, log = (window.__botLog = []), dist = (o) => Math.hypot(o.x - P.x, o.y - P.y);
  let deaths = 0; const emit = G.emit; G.emit = (e, d) => { if (e === 'die') deaths++; emit(e, d); };
  const cell = (v) => Math.floor(v / 8), key = (a) => a[0] + a[1] * 200;
  const route = (o) => routeWith(o, 5.5) || routeWith(o, 4.5) || routeWith(o, 3.9);
  function routeWith(o, r) {
    const S = [cell(P.x), cell(P.y)], E = [cell(o.x), cell(o.y)], prev = new Map([[key(S), null]]), q = [S];
    for (const c of q) {
      if (Math.hypot(c[0] - E[0], c[1] - E[1]) < 2.6) { const p = []; for (let z = c; z; z = prev.get(key(z))) p.unshift(z); return p; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = [c[0] + a, c[1] + b];
        if (prev.has(key(m)) || G.blocked(m[0] * 8 + 4, m[1] * 8 + 4, r)) continue;
        prev.set(key(m), c); q.push(m);
      }
    }
    return null;
  }
  function step(x, y, atk) {
    const l = Math.hypot(x, y) || 1, a = R.view.cam.a, c = Math.cos(a), s = Math.sin(a);
    R.input.stick = [(x * c - y * s) / l, (x * s + y * c) / l]; R.input.held = atk; R.tick(1 / 60);
  }
  function go(get, near) {
    let path = null;
    for (let t = 0; t < 5400; t++) {
      const o = get(); if (!o || dist(o) < near) return 'ok';
      if (t % 40 === 0) path = route(o);
      if (!path) return `TIADA LALUAN hero ${P.x.toFixed(1)},${P.y.toFixed(1)} tersekat5:${G.blocked(P.x, P.y, 5)} tersekat1:${G.blocked(P.x, P.y, 1)} sasaran ${o.x.toFixed(1)},${o.y.toFixed(1)}`;
      const i = path.findIndex((p) => Math.hypot(p[0] * 8 + 4 - P.x, p[1] * 8 + 4 - P.y) < 5); if (i >= 0) path = path.slice(i + 1);
      const n = path[0] ? { x: path[0][0] * 8 + 4, y: path[0][1] * 8 + 4 } : o;
      step(n.x - P.x, n.y - P.y, G.enemies.some((e) => !e.dead && dist(e) < 34));
    }
    const o = get();
    return `TAMAT MASA hero ${P.x.toFixed(1)},${P.y.toFixed(1)}${o ? ` sasaran ${o.x.toFixed(1)},${o.y.toFixed(1)}` : ''} musuh [${G.enemies.filter((e) => !e.dead && dist(e) < 80).map((e) => `${e.type}@${Math.round(dist(e))}`)}]`;
  }
  // E sehingga dialog tamat; menu Urusan: pilih `label` (lalai Kembali), jadi tiada misi sampingan maju tanpa dipilih
  function talk(label) {
    R.input.stick = [0, 0]; R.input.held = false; R.input.pressed.add('KeyE'); R.tick(1 / 60);
    for (let n = 0; R.ui.dialog && n < 16; n++) {
      if (R.ui.choosing) { const c = R.ui.dialog.choice, i = c.findIndex((x) => x.label === label); R.ui.pick(i >= 0 ? i : c.length - 1); R.tick(1 / 60); continue; }
      R.input.pressed.add('KeyE'); R.tick(1 / 60);
    }
  }
  function hunt(type) {
    const st = G.stage, r = G.bal.enemies[type].radius;
    for (let g = 0; g < 15000 && G.stage === st; g++) {
      const e = G.enemies.filter((x) => x.type === type && !x.dead).sort((a, b) => dist(a) - dist(b))[0];
      if (!e) { step(0, 0, false); continue; }
      const d = dist(e), dx = e.x - P.x, dy = e.y - P.y;
      if (dodge) {
        if (P.hp < G.maxHp * 0.4) G.use('kuih');
        const s = e.slam;
        if (s && dist(s) < s.radius + 8) { if (s.t > 0.6 && !P.dash) R.input.pressed.add('KeyK'); step(P.x - s.x || 1, P.y - s.y, false); continue; }
        if (e.charge && !P.dash) { const c = e.charge; if (c.t > c.wind - 0.12) R.input.pressed.add('KeyK'); const sd = (P.x - e.x) * -c.dir[1] + (P.y - e.y) * c.dir[0] < 0 ? -1 : 1; step(-c.dir[1] * sd, c.dir[0] * sd, false); continue; }
        const shot = G.shots.find((q) => dist(q) < 24); if (shot && !P.dash && P.energy > 22) { R.input.pressed.add('KeyK'); step(-shot.dir[1], shot.dir[0], false); continue; }
        if (d < r + 24) for (const [k, id] of [['Digit3', 'wave'], ['Digit1', 'spin']]) if (G.skillState(G.skills.find((x) => x.id === id)) === 'ok' && P.energy > 60) { R.input.pressed.add(k); break; }
      }
      if (d > r + 45) { const v = go(() => (e.dead ? null : e), r + 43); if (v !== 'ok') return v; }
      else if (P.cool > 0.05 && d < r + 30) step(-dx, -dy, false);
      else step(dx, dy, d < r + 24);
    }
    return G.stage > st ? 'ok' : 'TAMAT MASA';
  }
  const rec = (n, v = 'ok') => log.push(`${n}: ${v} | stage ${G.stage} tahap ${P.level} hp ${P.hp}/${G.maxHp} syiling ${P.gold} atk ${G.atk} def ${G.def} ilmu ${P.ilmu.join('+') || '-'} t ${Math.round(G.time)}s pengsan ${deaths}`);
  const npc = (id) => go(() => G.npcs.find((n) => n.id === id), 22);
  const visit = (id, label) => { const v = npc(id); talk(label); rec(id, v); };
  // berguru: jalan ke guru, Belajar, kemudian lulus latihan dengan satu ilmu (sasaran disusun supaya satu tekan cukup)
  // musuh yang mengejar hero sampai ke guru (contoh katak dari teratai, sight 140) dikira bertempur dan learn() menolak:
  // tumpaskan dahulu seperti pemain sebenar, kemudian kembali ke guru
  const threat = () => G.enemies.filter((e) => { const b = G.bal.enemies[e.type]; return !e.dead && !b.still && (!b.liar || e.hunt || (e.act && e.act.fase !== 'pulih')) && dist(e) < 150; }).sort((a, b) => dist(a) - dist(b))[0];
  const kill = (e) => {
    const r = G.bal.enemies[e.type].radius;
    for (let t = 0; t < 3000 && !e.dead && dist(e) < 200; t++) {
      if (dist(e) > r + 22) { if (go(() => (e.dead || dist(e) <= r + 22 ? null : e), r + 22) !== 'ok') return; }
      else step(e.x - P.x, e.y - P.y, true);
    }
  };
  const learn = (id, guru) => {
    let v = npc(guru); talk(); R.ui.closePanel();
    for (let k = 0; k < 10 && v === 'ok' && G.fighting; k++) { const e = threat(); if (e) kill(e); else step(0, 0, false); v = npc(guru); } // musuh lain mungkin ikut semasa kembali
    const n = G.npcs.find((x) => x.id === guru), key = `Digit${G.skills.findIndex((s) => s.id === id) + 1}`;
    if (v !== 'ok' || !G.learn(n, id)) return rec(`belajar ${id}`, `GAGAL (${v}, syarat ${JSON.stringify(G.skills.find((s) => s.id === id).perlu.map((r) => G.check(r)))}${G.fighting ? `, bertempur ${threat()?.type}@${Math.round(dist(threat() || P))}` : ''})`);
    for (let i = 0; i < 6 && !P.ilmu.includes(id); i++) { R.input.pressed.add(key); for (let t = 0; t < 90 && !P.ilmu.includes(id); t++) step(0, 0, false); }
    rec(`belajar ${id}`, P.ilmu.includes(id) ? 'ok' : 'GAGAL latihan');
  };
  // adegan titi: masuk zon papan utara sarang, tekan E, ikut semua baris
  const titi = () => { const z = G.story.titik.titi_longgar, v = go(() => (G.misi.done('titi_bekas') ? null : { x: z.x, y: z.y }), 5); talk(); rec('titi_bekas', G.misi.done('titi_bekas') && !R.adegan.on ? v : 'GAGAL'); };
  const chest = (n) => { const v = go(() => G.objects.find((o) => o.type === 'chest'), 26); talk(); rec(n, v); };
  const travel = (to) => { const x = G.map.exits.find((q) => q.to === to), from = G.mapId; if (!x) throw new Error(`Bot di ${from}, bukan di peta sebelum ${to}\n${log.join('\n')}`); const v = go(() => (G.mapId === from ? x : null), 8); for (let i = 0; i < 90 && G.mapId === from; i++) step(x.x - P.x, x.y - P.y, false); rec(`ke ${to}`, G.mapId === to ? v : 'GAGAL'); };
  if (only === 'bab4') { bab4(); R.input.stick = [0, 0]; R.input.held = false; G.emit = emit; return log.join('\n'); } // mula dari keadaan semasa (contoh prep acuan_mula)
  if (only === 'bab5') { bab5(); R.input.stick = [0, 0]; R.input.held = false; G.emit = emit; return log.join('\n'); } // contoh prep aras_palang
  if (only === 'bab6') { bab6(); R.input.stick = [0, 0]; R.input.held = false; G.emit = emit; return log.join('\n'); } // contoh prep tiga_ikat
  if (only && !['bab4', 'bab6'].includes(only)) { rec(only, only === 'penjaga_sekam' ? sekam() : hunt(only)); R.input.stick = [0, 0]; R.input.held = false; G.emit = emit; return log.join('\n'); }
  visit('tok'); rec('lendir', hunt('slime')); visit('tok'); visit('pakbesi'); G.buy('baju_kulit'); G.use('baju_kulit'); R.ui.closePanel(); learn('spin', 'pakbesi');
  if (P.mata) G.train({ str: P.mata }); visit('makkiah', 'Rawatan'); rec('raja', hunt('boss'));
  chest('peti'); visit('tok'); if (G.player.equip.baju !== 'baju_besi') G.use('baju_besi'); G.use('azimat_darah'); visit('tok'); learn('dash', 'limah');
  if (P.mata) G.train({ vit: P.mata });
  travel('paya'); visit('nek'); rec('akar menutup', routeWith(G.map.boss, 3.9) ? 'BOCOR' : 'ok');
  for (let i = 0; i < 4; i++) { const h = G.herbs.sort((a, b) => dist(a) - dist(b))[0], v = go(() => h, 22); talk(); rec('teratai', v); }
  visit('nek'); R.ui.closePanel(); learn('wave', 'nek'); visit('awang'); R.ui.closePanel(); G.buy('ubat_akar'); if (P.mata) G.train({ str: P.mata }); rec('buaya', hunt('buaya')); chest('sarang'); titi(); travel('kampung'); visit('tok');
  // Bab 3: jalan barat ke Bendang, Salmah, dua pintu limpah, roda, Penjaga Sekam (berlindung di belakang tiang), petak, lorong selatan pulang, Tok
  const obj = (f) => () => G.objects.find(f);
  const periksa = (n, get, near = 20) => { const v = go(get, near); talk(); rec(n, v); };
  travel('bendang');
  visit('salmah');
  for (const a of ['alur_b', 'alur_t']) periksa(a, obj((o) => o.alur === a && o.type === 'pintu_limpah'), 22);
  const rd = G.story.titik.roda; periksa('roda', () => (G.misi.done('arus_roda') ? null : rd), 14);
  rec('penjaga_sekam', sekam()); for (let i = 0; i < 30 && !R.ui.dialog; i++) step(0, 0, false); if (R.ui.dialog) talk(); // baris selepas ikatan putus
  if (P.mata) G.train({ str: P.mata });
  periksa('petak', obj((o) => o.id === 'petak'), 26);
  travel('kampung');
  visit('tok');
  // Bab 4: Pak Besi, jalan timur ke Balai Lama, selak, pam, acuan, Si Bertopeng (dua elakan di pentas), pelan, pulang
  bab4();
  // Bab 5: jalan utara ke Jeti Lama, Din, tambatan, tiga palang, Belut Gergasi (berdiri di pelantar, pukul kepala terdampar), daftar, cincin
  bab5();
  // Bab 6: amaran Tok, jalan kaki ke Perut Bukit melalui jeti, ukiran, tiga penahan, pengakuan, Waris Tambang, tuil, kredit
  bab6();
  R.input.stick = [0, 0]; R.input.held = false; G.emit = emit;
  return log.join('\n');
  function titik(id) { return () => { const k = G.story.titik[id]; return G.mapId === k.peta ? k : null; }; }
  function buat(n, id, done, near = 14) { let v = 'ok'; for (let i = 0; i < 4 && !G.misi.done(done); i++) { v = go(titik(id), near); talk(); for (let t = 0; t < 20 && !G.misi.done(done); t++) step(0, 0, false); } rec(n, G.misi.done(done) ? v : `GAGAL (${v})`); }
  function bab5() {
    if (G.mapId !== 'jeti') travel('jeti');
    if (!G.misi.done('din_pelan')) visit('din');
    if (!G.misi.done('sampan_lepas')) buat('tambat', 'tambat', 'sampan_lepas');
    for (const id of ['palang_kiri', 'palang_tengah', 'palang_kanan']) { // ketam di ceruk berdekatan ditumpaskan dahulu
      const e = G.enemies.find((x) => x.type === 'ketam_gua' && !x.dead && Math.hypot(x.x - G.story.titik[id].x, x.y - G.story.titik[id].y) < 110); if (e) kill(e);
      let v = 'ok'; for (let i = 0; i < 8 && !G.misi.done('aras_palang') && !G.misi.sasaranOf('aras_palang').includes(id); i++) { v = go(titik(id), 14); talk(); }
      rec(id, G.misi.done('aras_palang') || G.misi.sasaranOf('aras_palang').includes(id) ? v : `GAGAL (${v})`);
    }
    for (let i = 0; i < 30 && R.ui.dialog; i++) talk();
    rec('belut_gergasi', belut()); for (let i = 0; i < 60 && !R.ui.dialog; i++) step(0, 0, false); if (R.ui.dialog) talk();
    buat('daftar', 'daftar', 'daftar_baca'); buat('cincin', 'dulang', 'cincin_padan');
    travel('kampung');
  }
  function bab6() {
    if (!G.misi.reached('turun_atuk')) { if (G.mapId !== 'kampung') travel('kampung'); visit('tok'); }
    if (G.mapId === 'kampung') travel('jeti');
    if (G.mapId === 'jeti') travel('bukit');
    if (!G.misi.done('turun_atuk')) buat('ukiran', 'ukiran', 'turun_atuk');
    for (const id of ['penahan_barat', 'penahan_timur', 'penahan_pusat']) { // penunggu batu di ceruk ditumpaskan dahulu
      const k = G.story.titik[id], e = G.enemies.find((x) => x.type === 'batu_hidup' && !x.dead && Math.hypot(x.x - k.x, x.y - k.y) < 110); if (e) kill(e);
      let v = 'ok'; for (let i = 0; i < 12 && !G.misi.done('tiga_ikat') && !G.misi.sasaranOf('tiga_ikat').includes(id); i++) { v = go(titik(id), 14); talk(); }
      rec(id, G.misi.done('tiga_ikat') || G.misi.sasaranOf('tiga_ikat').includes(id) ? v : `GAGAL (${v})`);
    }
    if (!G.misi.done('muka_buka')) { const v = go(titik('batu'), 14); talk(); for (let i = 0; i < 10 && R.adegan.on; i++) talk(); rec('pengakuan', G.misi.done('muka_buka') && G.misi.dedah && !R.adegan.on ? v : `GAGAL (${v})`); }
    rec('waris_tambang', waris());
    for (let i = 0; i < 120 && !R.adegan.on; i++) { if (R.ui.dialog) talk(); else step(0, 0, false); } // baris cap pecah, kemudian adegan tuil bermula sendiri
    for (let i = 0; i < 10 && R.adegan.on; i++) talk();
    rec('perigi_pulang', G.misi.done('perigi_pulang') && G.mapId === 'kampung' ? 'ok' : `GAGAL di ${G.mapId}`);
    let t = 0; for (; t < 60 * 40 && R.kredit.on; t++) step(0, 0, false); // kredit bergulung sampai habis
    rec('kredit', t > 60 * 20 && !R.kredit.on ? `ok ${(t / 60).toFixed(1)}s` : `GAGAL ${t}`);
    for (t = 0; t < 60 * 15 && R.adegan.on; t++) step(0, 0, false);
    rec('jeti asing', !R.adegan.on && G.mapId === 'kampung' && G.misi.penutup === null && t > 60 * 7 ? `ok ${(t / 60).toFixed(1)}s` : `GAGAL ${G.mapId} ${G.misi.penutup}`);
    rec('tamat', R.ui.endText());
  }
  // Waris Tambang: babak 1 pukul ketika bidik dan rehat, keluar bulatan semasa angkat; babak 2 berdiri antara dia dengan
  // tiang tegak (atau di belakang tiang utara), melangkah ke tepi bila garis dikunci; babak 3 pukul cap pada sisi menghadap
  function waris() {
    const W = G.bal.enemies.waris_tambang.waris, R0 = G.bal.player.radius;
    for (let t = 0; t < 30000 && !G.misi.done('cap_pecah'); t++) {
      if (R.ui.dialog) { talk(R.ui.dialog.choice ? 'Cuba lagi' : undefined); continue; }
      const e = G.waris; if (!e) return 'GAGAL tiada lawan';
      if (G.mapId !== 'bukit') return `GAGAL di ${G.mapId}`;
      if (P.hp < G.maxHp * 0.45) G.use('kuih') || G.use('ubat_akar') || G.use('air_kelapa');
      const a = e.act, d = dist(e), lari = (r) => { const l = d || 1; step((P.x - e.x) / l, (P.y - e.y) / l, false); return r; };
      if (!e.fasa) { const k = G.map.arena.kaki; step(k[0] - P.x, k[1] - 40 - P.y, false); continue; } // masuk dasar perigi
      if (a && (a.fase === 'angkat' || (a.fase === 'dentum' && a.t < 0.1)) && d < W.hentak + R0 + 10) { lari(); continue; }
      if (e.babak === 2) {
        if ((e.fasa === 'garis' && a?.fase === 'kunci') || e.fasa === 'terkam') { const side = -(P.x - a.from.x) * a.dir[1] + (P.y - a.from.y) * a.dir[0], sd = side < 0 ? -1 : 1; step(-a.dir[1] * sd, a.dir[0] * sd, false); continue; }
        const o = G.objects.filter((x) => x.type === 'tiang_arena' && !G.tiangRata(x)).sort((p, q) => Math.hypot(p.x - e.home.x, p.y - e.home.y) - Math.hypot(q.x - e.home.x, q.y - e.home.y)).reverse()[0];
        if (!o) { step(0, 0, false); continue; }
        const dx = o.x - e.home.x, dy = o.y - e.home.y, l = Math.hypot(dx, dy), k = l > 60 ? l - 34 : l + 22, spot = { x: e.home.x + (dx / l) * k, y: e.home.y + (dy / l) * k };
        if (dist(spot) > 4) { const r = route(spot), n = r?.[1] ? { x: r[1][0] * 8 + 4, y: r[1][1] * 8 + 4 } : spot; step(n.x - P.x, n.y - P.y, false); } else step(0, 0, false);
        continue;
      }
      const spot = e.fasa === 'cap' ? { x: e.x + e.face[0] * 16, y: e.y + e.face[1] * 16 } : e;
      if (dist(spot) > (e.fasa === 'cap' ? 6 : 20)) step(spot.x - P.x, spot.y - P.y, false);
      else step(e.x - P.x, e.y - P.y, P.cool <= 0);
    }
    return G.misi.done('cap_pecah') ? 'ok' : 'TAMAT MASA';
  }
  // Belut Gergasi: tunggu di tengah pelantar tengah; bila kepala terdampar, berdiri di tepi pelantar dan pukul
  function belut() {
    const st = G.stage, [cx, cy] = G.map.pelantar.pusat[1], tengah = { x: cx, y: cy };
    for (let t = 0; t < 20000 && G.stage === st; t++) {
      if (R.ui.dialog) { talk(); continue; }
      const e = G.enemies.find((x) => x.type === 'belut_gergasi' && !x.dead);
      if (P.hp < G.maxHp * 0.4) G.use('kuih') || G.use('ubat_akar');
      if (e && G.belutTimbul(e) && e.fasa === 'terdampar' || (e?.fasa === 'timbul' && e.t < 1.1)) {
        const spot = { x: e.x + e.face[0] * 22, y: e.y + e.face[1] * 22 };
        if (dist(spot) > 6 && dist(e) > 30) { const r = route(spot), n = r?.[1] ? { x: r[1][0] * 8 + 4, y: r[1][1] * 8 + 4 } : spot; step(n.x - P.x, n.y - P.y, false); }
        else step(e.x - P.x, e.y - P.y, true);
        continue;
      }
      if (dist(tengah) > 6) { const r = route(tengah), n = r?.[1] ? { x: r[1][0] * 8 + 4, y: r[1][1] * 8 + 4 } : tengah; step(n.x - P.x, n.y - P.y, false); }
      else step(0, 0, false);
    }
    return G.stage > st ? 'ok' : 'TAMAT MASA';
  }
  function bab4() {
    if (!G.misi.done('acuan_mula')) visit('pakbesi');
    if (G.mapId !== 'balai') travel('balai');
    buat('selak', 'selak', 'selak_buka'); buat('pam', 'pam', 'pam_air'); buat('acuan', 'acuan', 'acuan_lihat');
    rec('bertopeng', topeng()); for (let i = 0; i < 60 && !R.ui.dialog; i++) step(0, 0, false); if (R.ui.dialog) talk();
    buat('pelan', 'pelan', 'pelan_cantum');
    travel('kampung');
  }
  // Si Bertopeng: masuk pentas (adegan palang dilangkau dengan E), berdiri di sisi palang; bila lorong dikunci,
  // melangkah keluar lorong (tegak lurus) atau elak dengan K bila hampir tiba
  function topeng() {
    const st = G.stage, spot = { x: 330, y: 232 }; let path = null;
    for (let t = 0; t < 9000 && !G.misi.done('kait_elak'); t++) {
      if (R.adegan.on || R.ui.dialog) { talk(); if (R.adegan.on) R.adegan.finish(); continue; }
      const e = G.topeng;
      if (P.hp <= 0 || G.mapId !== 'balai') return `GAGAL pengsan/peta ${G.mapId}`;
      if (!G.pentas(P) || !e?.fasa) { // jalan selangkah demi selangkah: adegan boleh bermula sebaik masuk pentas
        if (Math.hypot(spot.x - P.x, spot.y - P.y) < 8) { step(0, 0, false); continue; }
        if (t % 40 === 0 || !path?.length) path = route(spot);
        if (!path) return `TIADA LALUAN ke pentas dari ${P.x | 0},${P.y | 0}`;
        const i = path.findIndex((q) => Math.hypot(q[0] * 8 + 4 - P.x, q[1] * 8 + 4 - P.y) < 5); if (i >= 0) path = path.slice(i + 1);
        const n = path[0] ? { x: path[0][0] * 8 + 4, y: path[0][1] * 8 + 4 } : spot; step(n.x - P.x, n.y - P.y, false); continue;
      }
      const a = e.act;
      if (e.fasa === 'kunci' && a) {
        const dx = P.x - a.from.x, dy = P.y - a.from.y, side = -dx * a.dir[1] + dy * a.dir[0], sd = side < 0 ? -1 : 1;
        if (dodge && e.t > G.bal.enemies.bertopeng.kait.bidik + G.bal.enemies.bertopeng.kait.tiba - 0.15 && Math.abs(side) < 18 && !P.dash) R.input.pressed.add('KeyK');
        const nx = -a.dir[1] * sd, ny = a.dir[0] * sd, ok = G.pentas({ x: P.x + nx * 20, y: P.y + ny * 20 });
        step(ok ? nx : -nx, ok ? ny : -ny, false);
      } else step(0, 0, false);
    }
    return G.misi.done('kait_elak') && G.stage > st ? 'ok' : 'TAMAT MASA';
  }
  // Penjaga Sekam: pukul semasa sapuan dan ikatan, elak sapuan, berlindung di belakang tiang terdekat semasa lingkar
  function sekam() {
    const st = G.stage, b = G.bal.enemies.penjaga_sekam;
    for (let g = 0; g < 20000 && G.stage === st; g++) {
      const e = G.enemies.find((x) => x.type === 'penjaga_sekam' && !x.dead);
      if (!e) { step(0, 0, false); continue; }
      if (P.hp < G.maxHp * 0.4) G.use('kuih') || G.use('ubat_akar');
      const d = dist(e), dx = e.x - P.x, dy = e.y - P.y;
      if (e.fasa === 'pulang' || e.fasa === 'lingkar') {
        const h = e.home, t = G.objects.filter((o) => o.type === 'tiang_jelapang').sort((a, c) => dist(a) - dist(c))[0];
        const l = Math.hypot(t.x - h.x, t.y - h.y), spot = { x: t.x + ((t.x - h.x) / l) * 20, y: t.y + ((t.y - h.y) / l) * 20 };
        if (dist(spot) > 3) { const r = route(spot), n = r?.[1] ? { x: r[1][0] * 8 + 4, y: r[1][1] * 8 + 4 } : spot; step(n.x - P.x, n.y - P.y, false); } else step(0, 0, false);
        continue;
      }
      if (dodge && e.act?.fase === 'amaran' && d < b.serang.radius + 10) { if (e.act.t > b.serang.wind - 0.15 && !P.dash) R.input.pressed.add('KeyK'); step(-dx, -dy, false); continue; }
      if (d > b.radius + 24) { const r = route(e), n = r?.[1] ? { x: r[1][0] * 8 + 4, y: r[1][1] * 8 + 4 } : e; step(n.x - P.x, n.y - P.y, false); }
      else step(dx, dy, true);
    }
    return G.stage > st ? 'ok' : 'TAMAT MASA';
  }
}
