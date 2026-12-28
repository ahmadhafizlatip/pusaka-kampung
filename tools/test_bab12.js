// Ujian penerimaan skrip misi Bab 1-2 (Bab 3 dalam test_bab3.js): sampingan, bukti, menu Urusan, adegan titi, simpanan lama, tiada nama dalang.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_bab12.js')).run()
// prep({ done, map, x, y, pin }) dan press() juga dipakai untuk tangkapan skrin.
import { STAGE_LAMA } from '../js/misi.js';

const R = () => window.__rpg;
const SECRET = /awang/i;
const KEY = 'pusaka-kampung-save';

// keadaan v3 terus: langkah selesai, peta dan kedudukan hero
export function prep({ done = [], map = 'kampung', x, y, pin = null, kiraan = {}, bag, gold = 0 } = {}) {
  const { game: g, view, ui } = R();
  if (R().adegan.on) R().adegan.finish(); if (R().peta?.on) R().peta.close(); if (ui.dialog) ui.close(); if (ui.panel) ui.closePanel();
  ui.queue = []; clearTimeout(ui.toastT); document.getElementById('toast').classList.remove('on');
  g.reset();
  const s = g.save(), m = g.misi;
  s.misi = { selesai: done, kiraan, ganjaran: done.filter((id) => m.steps[id].gold || m.steps[id].item), petunjuk: [], pin };
  s.map = map; s.player.gold = gold; if (bag) s.player.bag = bag;
  if (x != null) { s.player.x = x; s.player.y = y; } else Object.assign(s.player, g.worlds[map].map.spawn);
  g.load(s); view.setMap(g.map); view.cam.x = g.player.x; view.cam.y = g.player.y; view.focus = null;
  return g;
}
export const upto = (id) => { const L = R().game.misi.mainLine; return L.slice(0, L.indexOf(id)); }; // semua langkah utama sebelum id
export function press(code = 'KeyE', n = 1) { for (let i = 0; i < n; i++) { R().input.pressed.add(code); R().tick(1 / 60); } }
export function frames(n, dt = 1 / 60) { for (let i = 0; i < n; i++) R().tick(dt); }
// habiskan dialog semasa; menu: pilih label (lalai Kembali)
// buka menu Urusan dengan E dan pilih label, tanpa menghabiskan dialog seterusnya
export function choose(label) { const { ui } = R(); for (let n = 0; n < 4 && !ui.choosing; n++) press('KeyE'); /* lalu baris pembuka, contoh sebutan gerai Mak Kiah */ const i = ui.dialog?.choice?.findIndex((x) => x.label === label) ?? -1; if (i >= 0) ui.pick(i); return i >= 0; }
export function through(label) {
  const { ui } = R();
  for (let n = 0; ui.dialog && n < 30; n++) {
    if (ui.choosing) { const c = ui.dialog.choice, i = c.findIndex((x) => x.label === label); ui.pick(i >= 0 ? i : c.length - 1); R().tick(1 / 60); continue; }
    press('KeyE');
  }
}
// berdiri di depan NPC (sedikit di selatan) atau titik
export function stand(o, dy = 14) { const p = R().game.player; p.x = o.x; p.y = o.y + dy; p.moving = false; R().view.cam.x = p.x; R().view.cam.y = p.y; }
const npc = (id) => R().game.npcs.find((n) => n.id === id);

export function run() {
  const { game: g, ui, adegan } = R(), m = g.misi, S = g.story, out = [], keep = g.save(), info = [];
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const side = m.list.filter((q) => q.jenis === 'sampingan' && /^Bab [12] /.test(q.bab)), sideSteps = side.flatMap((q) => q.sub.flatMap((s) => s.langkah));

  // Bab 1-2 sahaja: langkah utama hingga tamat, petunjuk yang dibuka oleh langkah Bab 1-2 (Bab 3: test_bab3.js)
  const L12 = m.mainLine.slice(0, m.mainLine.indexOf('tamat') + 1), B3 = new Set(m.list.filter((q) => /^Bab [3-9] /.test(q.bab)).flatMap((q) => q.sub.flatMap((s) => s.langkah)));
  const C12 = S.petunjuk.filter((c) => ![c.bila, ...(c.bilaSemua || [])].some((id) => B3.has(id)));
  // 1. struktur
  ok(S.quest.filter((q) => !B3.has(q.id)).length === 26 && L12.length === 14 && sideSteps.length === 12, `bilangan langkah ${S.quest.length}/${L12.length}/${sideSteps.length}`);
  ok(L12.join() === [...STAGE_LAMA.slice(0, 12), 'titi_bekas', 'tamat'].join() && m.mainLine.slice(14).every((id) => B3.has(id)), `urutan utama ${m.mainLine}`);
  ok(new Set(S.petunjuk.map((c) => c.id)).size === S.petunjuk.length && C12.length === 20, `petunjuk unik, Bab 1-2: ${C12.length}`);
  ok(side.length === 4 && side.every((q) => q.sub.length === 1 && q.sub[0].id === `${q.id}.jejak` && q.sub[0].tajuk === q.tajuk), 'empat sampingan .jejak');
  ok(m.subs['bab2.lapor'].tajuk === 'Periksa titi dan lapor kepada Tok', 'tajuk bab2.lapor');
  const visible = JSON.stringify([S.misi, S.petunjuk, S.quest, S.titik, S.adegan]);
  ok(!SECRET.test(visible), 'nama dalang dalam teks misi/petunjuk/adegan');
  const gold = sideSteps.reduce((n, id) => n + (m.steps[id].gold || 0), 0), items = sideSteps.map((id) => m.steps[id].item).filter(Boolean);
  ok(gold === 10 && items.sort().join() === 'air_kelapa,kuih' && items.reduce((n, id) => n + g.items[id].price, 0) + gold === 19, `ganjaran sampingan ${gold} ${items}`);

  // 2. cerita tanpa sampingan: 14 langkah ikut turutan, 12 bukti, ganjaran asal sekali
  prep();
  const seen = [];
  for (let i = 0; i < 40 && g.misi.main && !m.done('tamat'); i++) { const st = g.misi.main.step; seen.push(st.id); g.advance(st.id, st.count || 1); }
  ok(seen.join() === L12.join(), `turutan utama ${seen}`);
  ok(m.petunjuk.size === 12, `bukti utama ${m.petunjuk.size}`);
  ok(g.player.gold === 165 && g.player.bag.keris_pusaka === 1 && g.player.bag.azimat_kelip === 1 && g.player.bag.sundang_buaya === 1, `ganjaran utama ${g.player.gold} ${JSON.stringify(g.player.bag)}`);
  ok(ui.endText() === 'Bab 2 selesai · Misi sampingan masih boleh dibuat', 'teks tamat berbaki');
  ok(S.quest.find((q) => q.id === 'tamat').lines.every((l) => !/Terima kasih sebab main/.test(JSON.stringify(l))), 'ucapan tamat sementara diganti');
  for (const id of L12) g.advance(id); ok(g.player.gold === 165, 'ganjaran utama berganda');

  // 3. sampingan dalam urutan bercampur dan selepas tamat
  const order = [
    ['timba sebelum peti', ['mula'], ['timba_mula', 'timba_tarik', 'timba_lapor'], () => { ok(!m.petunjuk.has('p.getah'), 'p.getah terlalu awal'); g.advance('lendir', 5); for (const id of ['lapor', 'raja', 'peti']) g.advance(id); ok(m.petunjuk.has('p.getah'), 'p.getah selepas peti'); }],
    ['timba selepas peti', upto('pulang'), ['timba_mula', 'timba_tarik'], () => ok(m.petunjuk.has('p.getah') && m.petunjuk.has('p.tali'), 'p.getah serentak')],
    ['kain sebelum bubu', upto('tamat'), ['kain_mula', 'kain_padan', 'kain_lapor', 'bubu_mula', 'bubu_periksa', 'bubu_lapor'], null],
  ];
  for (const [tag, done, steps, after] of order) {
    prep({ done });
    for (const id of steps) { const r = g.misi.hit(id); ok(r?.done, `${tag}: ${id} tak maju`); }
    after?.();
  }
  prep({ done: L12 });
  ok(side.every((q) => m.offered(q)), 'semua sampingan ditawarkan selepas tamat');
  let toastClues = 0; const em = g.emit; g.emit = (e, d) => { if (e === 'quest' && d?.clues) toastClues += d.clues.length; em(e, d); };
  for (const id of ['bubu_mula', 'pahat_mula', 'timba_mula', 'bubu_periksa', 'kain_mula', 'timba_tarik', 'pahat_ambil', 'kain_padan', 'bubu_lapor', 'timba_lapor', 'pahat_padan', 'kain_lapor']) g.advance(id);
  g.emit = em;
  ok(m.selesai.size === 26, `26 langkah ${m.selesai.size}`); ok(m.petunjuk.size === 20, `20 petunjuk ${m.petunjuk.size}`); // tanda_air (Bab 3) belum dibuat
  ok(toastClues === 8, `notifikasi bukti sampingan ${toastClues}`); // p.getah dikira sekali
  ok(g.player.gold === 10 && g.player.bag.kuih === 3 && g.player.bag.air_kelapa === 1, `ganjaran sampingan ${g.player.gold} ${JSON.stringify(g.player.bag)}`);
  ok(ui.endText() === 'Bab 2 selesai · Bebas meneroka', 'teks tamat tanpa baki');
  for (const id of sideSteps) g.advance(id); ok(g.player.gold === 10, 'ganjaran sampingan berganda');

  // 4. menu Urusan: tiada langkah sampingan maju tanpa dipilih
  prep({ done: ['mula'], x: 163, y: 494 });
  stand(npc('makkiah')); press('KeyE');
  for (let i = 0; i < 3 && ui.dialog && !ui.choosing; i++) press('KeyE'); // sebutan gerai Mak Kiah (sekali) sebelum menu
  ok(ui.choosing && ui.dialog.choice.map((c) => c.label).join() === 'Timba yang tenggelam,Rawatan,Kembali', `menu Mak Kiah ${ui.dialog?.choice?.map((c) => c.label)}`);
  ok(ui.dialog.lines[0] === S.sembang.makkiah.lendir, 'baris Mak Kiah ikut langkah');
  g.player.hp = 3; through('Rawatan'); ok(g.player.hp === g.maxHp && !m.done('timba_mula'), 'Rawatan tanpa maju');
  press('KeyE'); through('Kembali'); ok(!m.done('timba_mula') && !ui.dialog, 'Kembali tanpa maju');
  press('KeyE'); press('KeyS'); g.player.hp = 3; press('KeyE'); ok(!ui.dialog && g.player.hp === g.maxHp && !m.done('timba_mula'), 'papan kekunci: S kemudian E pilih Rawatan');
  press('KeyE'); press('Escape'); ok(!ui.dialog && !m.done('timba_mula'), 'papan kekunci: Esc = Kembali');
  press('KeyE'); through('Timba yang tenggelam'); ok(m.done('timba_mula'), 'pilih timba maju');
  prep({ done: upto('tamat'), map: 'paya' }); stand(npc('nek')); press('KeyE');
  ok(ui.choosing && ['Kain hanyut', 'Bubu terbalik', 'Rawatan', 'Kembali'].every((l) => ui.dialog.choice.some((c) => c.label === l)), `dua tawaran Nek ${ui.dialog?.choice?.map((c) => c.label)}`);
  through('Kembali'); ok(!m.done('kain_mula') && !m.done('bubu_mula'), 'Nek tanpa maju');
  prep({ done: upto('pulang'), gold: 40 }); stand(npc('pakbesi')); press('KeyE');
  ok(ui.dialog?.choice?.map((c) => c.label).join() === 'Mata pahat,Kedai,Kembali', `menu Pak Besi ${ui.dialog?.choice?.map((c) => c.label)}`);
  through('Kedai'); ok(ui.panel === 'shop' && !m.done('pahat_mula'), 'kedai Pak Besi'); ui.closePanel();
  prep({ done: upto('buaya'), map: 'paya' }); stand(npc('awang')); press('KeyE'); through(); ok(ui.panel === 'shop' && ui.keeper.id === 'awang', 'kedai pendayung'); ui.closePanel();
  prep({ done: upto('lendir') }); stand(npc('tok')); press('KeyE');
  ok(ui.dialog?.choice?.map((c) => c.label).join() === 'Tanya tugas,Kembali' && ui.line.text === S.sembang.tok.lendir, 'Tok: Tanya tugas');
  through('Tanya tugas'); ok(!ui.dialog && m.main.step.id === 'lendir', 'peringatan tanpa maju');
  // talk utama didahulukan walaupun ada tawaran
  prep({ done: upto('lapor'), kiraan: {} }); g.advance('lendir', 5); stand(npc('tok')); press('KeyE'); ok(!ui.choosing && ui.dialog?.lines === m.steps.lapor.lines, 'talk utama dahulu'); through();
  // semat ketika tempur/peti/menyeberang/lapor: HUD sahaja
  prep({ done: upto('raja').concat(['timba_mula']), pin: 's_timba' });
  ok(g.quest.id === 'timba_tarik' && m.main.step.id === 'raja' && g.markOf('titik', 'well') === 'semat', 'semat timba semasa raja');
  g.advance('raja'); g.advance('peti'); ok(g.quest.id === 'timba_tarik' && !m.done('timba_tarik'), 'semat kekal, tiada maju');
  g.notify('talk', 'tok'); g.advance('pulang'); ok(m.done('pulang') && !m.done('timba_tarik'), 'lapor Tok tidak sentuh sampingan');
  // sematan tidak mengubah reaksi penduduk: baris ikut misi.main
  stand(npc('makkiah')); press('KeyE'); ok(ui.line.text === S.sembang.makkiah.khabar, 'baris ikut utama walau disemat'); through('Kembali');

  // 5. titik: andas boleh dipilih walau Pak Besi paling dekat; semua titik boleh dicapai dari tanah dipijak
  prep({ done: upto('pulang').concat(['pahat_mula', 'pahat_ambil']) });
  Object.assign(g.player, { x: 294, y: 514 });
  ok(g.nearby()?.kind === 'titik' && g.nearby().o.id === 'anvil', `andas dekat Pak Besi ${g.nearby()?.kind}`);
  prep({ done: m.mainLine.slice() }); // pintu yang dibuka ikut cerita (contoh Balai Lama) sudah terbuka
  for (const [id, k] of Object.entries(S.titik)) if (k.peta) {
    g.setWorld(k.peta); const spots = [];
    const T = g.map.tile, N = g.map.ground.length;
    for (let y = 0; y < N * T; y += 4) for (let x = 0; x < N * T; x += 4) {
      const inside = k.zon ? x >= k.zon[0] && x < k.zon[2] && y >= k.zon[1] && y < k.zon[3] : Math.hypot(x - k.x, y - k.y) < 26;
      if (inside && !g.blocked(x, y, 5)) spots.push([x, y]);
    }
    // laluan dari titik mula peta ke salah satu tempat berdiri
    const sp = g.map.spawn, cell = (v) => Math.floor(v / 8), key = (a, b) => a * 1000 + b, want = new Set(spots.map(([x, y]) => key(cell(x), cell(y)))), seenC = new Set([key(cell(sp.x), cell(sp.y))]), q = [[cell(sp.x), cell(sp.y)]];
    let found = false;
    for (let i = 0; i < q.length && !found; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = [q[i][0] + a, q[i][1] + b], kk = key(...c);
      if (seenC.has(kk) || g.blocked(c[0] * 8 + 4, c[1] * 8 + 4, 4.5)) continue;
      seenC.add(kk); q.push(c); if (want.has(kk)) { found = true; break; }
    }
    ok(spots.length && found, `titik ${id} tak boleh dicapai (${spots.length} tempat)`);
    info.push(`${id}:${spots.length}`);
  }

  // 6. adegan titi
  const store = () => localStorage.getItem(KEY);
  let writes = 0; const set = localStorage.setItem.bind(localStorage);
  const titi = S.titik.titi_longgar, before = upto('titi_bekas');
  for (const [tag, x, y] of [['lajur barat dari utara', 372, 434], ['lajur timur dari selatan', 396, 446]]) {
    prep({ done: before, map: 'paya', x, y: y - 20 });
    ok(!g.nearby() || g.nearby().kind !== 'titik', `${tag}: prompt sebelum zon`);
    g.player.y = y; ok(g.nearby()?.kind === 'titik' && g.nearby().o.kata === 'Periksa bekas', `${tag}: prompt dalam zon`);
    g.player.y = y + (y < 440 ? -20 : 20); ok(g.nearby()?.kind !== 'titik', `${tag}: batal sebelum E`); g.player.y = y;
    const at = { ...g.player }; frames(240); Object.assign(g.player, { x: at.x, y: at.y }); const cam = R().view.cam.a, hp = g.player.hp; // kamera sudah tetap
    localStorage.setItem = (k, v) => { if (k === KEY) writes++; set(k, v); }; writes = 0;
    press('KeyE'); ok(adegan.on && ui.dialog && document.getElementById('langkauadegan').hidden === false, `${tag}: adegan mula`);
    ok(npc('awang').hide && g.objects.find((o) => o.type === 'sampan').hide, `${tag}: NPC/sampan asal disembunyi`);
    press('KeyE', 3); ok(adegan.fasa === 'sampan' && R().insets.name === 'ketuk', `${tag}: fasa sampan ${adegan.fasa}`);
    const enemies = JSON.stringify(g.enemies.map((e) => [e.x, e.y, e.hp])); frames(90);
    ok(JSON.stringify(g.enemies.map((e) => [e.x, e.y, e.hp])) === enemies && g.player.hp === hp, `${tag}: bahaya dibekukan`);
    press('KeyE'); ok(adegan.fasa === 'jongket' && g.player.pose === 'hero_attack', `${tag}: jongket`);
    press('KeyE', 2); press('KeyE', 2); frames(30);
    localStorage.setItem = set;
    ok(!adegan.on && !ui.dialog && m.done('titi_bekas') && m.petunjuk.has('p.bekas') && m.petunjuk.has('p.ketuk'), `${tag}: selesai`);
    ok(!npc('awang').hide && !g.objects.find((o) => o.type === 'sampan').hide && !g.player.pose && !R().view.focus && document.getElementById('langkauadegan').hidden, `${tag}: keadaan dipulihkan`);
    ok(R().view.cam.a === cam && writes >= 1, `${tag}: kamera ${R().view.cam.a} simpan ${writes}`);
    ok(m.offered(m.quests.s_kain) && !g.player.bag.kain && !g.player.bag.botol, `${tag}: akses Kain hanyut, tiada barang beg`);
    ok(g.nearby()?.kind !== 'titik', `${tag}: tiada prompt selepas siap`);
  }
  // langkau, tekan berulang, Esc
  prep({ done: before, map: 'paya', x: 384, y: 440 });
  localStorage.setItem = (k, v) => { if (k === KEY) writes++; set(k, v); }; writes = 0;
  press('KeyE'); press('KeyE'); document.getElementById('langkauadegan').click(); press('KeyE', 4); press('Escape', 2);
  localStorage.setItem = set;
  ok(!adegan.on && m.done('titi_bekas') && m.petunjuk.size === 12 && writes === 1, `langkau: simpan ${writes} petunjuk ${m.petunjuk.size}`);
  ok(!R().insets.name, 'sisipan ditutup selepas langkau');
  prep({ done: before, map: 'paya', x: 384, y: 440 }); press('KeyE'); press('Escape'); press('KeyE', 3);
  ok(!adegan.on && !ui.dialog && m.done('titi_bekas'), 'Esc langkau, E berulang tiada adegan kedua');
  // muat semula sebelum selesai: mula semula di papan selamat; selepas selesai: tiada ulang
  prep({ done: before, map: 'paya', x: 384, y: 440 }); press('KeyE', 2);
  const mid = g.save(); adegan.finish(); g.load(mid); R().view.setMap(g.map);
  ok(!m.done('titi_bekas') && g.nearby()?.kind === 'titik' && !g.blocked(g.player.x, g.player.y, 5), 'muat semula semasa adegan');
  press('KeyE'); through(); const doneSave = g.save(); g.load(doneSave);
  ok(m.done('titi_bekas') && g.nearby()?.kind !== 'titik' && m.petunjuk.size === 12, 'muat semula selepas adegan');
  // pengsan sebelum tiba: balik ke titik mula paya, boleh datang dari mana-mana arah
  prep({ done: before, map: 'paya', x: 384, y: 400 }); g.die();
  ok(g.mapId === 'paya' && !m.done('titi_bekas') && m.main.step.id === 'titi_bekas', 'pengsan sebelum titi');
  g.player.x = 384; g.player.y = 444; ok(g.nearby()?.kind === 'titik', 'kembali selepas pengsan');
  // Tok tidak bayar tamat selagi titi_bekas belum selesai; sarang sahaja selesai -> arah ke L walau di kampung
  prep({ done: before, x: 208, y: 472 }); stand(npc('tok')); press('KeyE');
  ok(ui.line.text === S.sembang.tok.titi_bekas && g.player.gold === 0, 'Tok menunggu titi_bekas'); through('Kembali');
  ok(g.quest.tempat === titi_text() && g.quest.objective.includes('titi utara sarang'), 'objektif ke L dari kampung');
  function titi_text() { return S.quest.find((q) => q.id === 'titi_bekas').tempat; }

  // 7. simpanan lama: v1/v2 setiap indeks, v3 sebelum dan selepas tamat, kiraan separuh, ganjaran dua kali muat
  const player = (gold = 7) => ({ hp: 30, maxHp: 30, atk: 3, level: 2, xp: 0, gold, upgrades: 0, x: 224, y: 536, bag: { parang_lama: 1, kuih: 2 }, equip: { weapon: 'parang_lama', armor: null, charm: null } });
  for (let st = 0; st <= 13; st++) for (const v of [1, 2]) {
    const prog = STAGE_LAMA[st] === 'lendir' ? 3 : STAGE_LAMA[st] === 'teratai' ? 2 : 0;
    ok(g.load({ v, player: player(), stage: st, progress: prog, map: 'kampung', taken: prog === 2 ? ['teratai0', 'teratai1'] : [] }), `v${v}/${st} muat`);
    ok(st < 12 ? g.quest.id === STAGE_LAMA[st] : st === 12 ? g.quest.id === 'titi_bekas' : g.quest.id === 'tanda_air', `v${v}/${st} langkah ${g.quest?.id}`);
    if (prog) ok(g.progress === prog, `v${v}/${st} kiraan ${g.progress}`);
    ok(m.done('titi_bekas') === (st === 13), `v${v}/${st} titi_bekas`);
    ok(st === 13 ? g.ringkasan.map((c) => c.id).sort().join() === 'p.bekas,p.cap,p.ketuk' : st > 4 ? g.ringkasan.map((c) => c.id).join() === 'p.cap' : !g.ringkasan.length, `v${v}/${st} ringkasan ${g.ringkasan.map((c) => c.id)}`);
    const a = g.save(); g.load(a); const b = g.save(); g.load(b);
    ok(JSON.stringify(g.save()) === JSON.stringify(a), `v${v}/${st} muat dua kali berubah`);
  }
  // v3 lama (sebelum titi_bekas wujud) selepas tamat: tanda selesai, ringkasan tanpa hadiah
  const old3 = { v: 3, player: { ...player(165), bag: { parang_lama: 1, keris_pusaka: 1, sundang_buaya: 1, azimat_kelip: 1 } }, map: 'kampung', taken: [],
    misi: { selesai: STAGE_LAMA, kiraan: {}, ganjaran: ['lapor', 'peti', 'pulang', 'rawat', 'sarang', 'tamat'], petunjuk: ['p.lendir', 'p.raja', 'p.keris', 'p.tuan', 'p.keruh', 'p.buaya', 'p.akar', 'p.terlerai', 'p.jernih'], pin: 'bab2' } };
  g.load(JSON.parse(JSON.stringify(old3)));
  ok(m.done('titi_bekas') && g.misi.main?.step.id === 'tanda_air' && m.petunjuk.size === 12 && g.player.gold === 165 && g.ringkasan.length === 3, `v3 lama selepas tamat ${g.ringkasan.map((c) => c.id)}`);
  g.advance('titi_bekas'); g.advance('tamat'); ok(g.player.gold === 165, 'v3 lama: tiada hadiah berulang');
  const old3b = JSON.parse(JSON.stringify(old3)); old3b.misi.selesai = STAGE_LAMA.slice(0, 12); old3b.misi.ganjaran = ['lapor', 'peti', 'pulang', 'rawat', 'sarang']; old3b.misi.pin = null;
  g.load(old3b); ok(g.quest.id === 'titi_bekas' && !m.done('titi_bekas'), 'v3 lama sebelum tamat: arah ke titi');
  // v4 dari main (kelengkapan, sebelum titi_bekas wujud): sama, tanpa pindahan stat berulang
  const v4 = g.save(); v4.v = 4; delete v4.player.tetikus; v4.misi = JSON.parse(JSON.stringify(old3.misi)); g.load(v4); const st4 = JSON.stringify(g.player.stat);
  ok(m.done('titi_bekas') && g.misi.main?.step.id === 'tanda_air' && g.ringkasan.length === 3 && g.save().v === 5, `v4 selepas tamat ${g.ringkasan.map((c) => c.id)}`);
  g.load(g.save()); ok(JSON.stringify(g.player.stat) === st4, 'v4: stat kekal');
  // simpan selepas setiap ganjaran sampingan dan muat dua kali
  prep({ done: L12 });
  for (const id of ['timba_mula', 'timba_tarik', 'timba_lapor', 'pahat_mula', 'pahat_ambil', 'pahat_padan', 'kain_mula', 'kain_padan', 'kain_lapor', 'bubu_mula', 'bubu_periksa', 'bubu_lapor']) {
    g.advance(id); const a = JSON.stringify(g.save()); g.load(JSON.parse(a)); g.load(JSON.parse(a)); g.advance(id);
    ok(JSON.stringify(g.save()) === a, `${id}: simpan/muat berubah`);
  }
  ok(g.player.gold === 10 && m.petunjuk.size === 20, `sampingan selepas muat ${g.player.gold} ${m.petunjuk.size}`);

  // 8. teks pemain: jurnal, HUD, toast dan dialog sampingan pada setiap langkah tanpa nama dalang
  const scan = (tag) => {
    ui.openPanel('jurnal');
    for (const t of ['utama', 'sampingan', 'petunjuk']) { ui.tab = t; ui.render(); ok(!SECRET.test(document.getElementById('panel').textContent), `jurnal ${t} ${tag}`); }
    ui.closePanel(); ui.hud(); ok(!SECRET.test(document.querySelector('.quest').textContent), `HUD ${tag}`);
  };
  for (let i = 0; i <= m.mainLine.indexOf('muka_buka'); i++) { prep({ done: m.mainLine.slice(0, i).concat(i > 7 ? ['bubu_mula', 'bubu_periksa'] : []) }); scan(`langkah ${i}`); }
  prep({ done: [...m.mainLine.slice(0, m.mainLine.indexOf('muka_buka')), ...sideSteps] }); scan('semua'); // Bab 6: nama sebenar hanya selepas topeng jatuh
  const toasts = []; const t0 = ui.toasts.bind(ui); ui.toasts = (l) => { toasts.push(...l.filter(Boolean)); };
  prep({ done: upto('titi_bekas'), map: 'paya', x: 384, y: 440 }); press('KeyE'); through(); prep({ done: m.mainLine.slice(0, 13).concat(['titi_bekas']) });
  ui.toasts = t0; ok(toasts.length && toasts.every((s) => !SECRET.test(s)) && toasts.some((s) => s.startsWith('Petunjuk baharu ×2')), `toast adegan ${toasts}`);
  ok(S.adegan.titi.every((l) => l.who !== 'awang') && S.adegan.titi.filter((l) => l.who === 'Pendayung').length === 2, 'penutur adegan Pendayung');

  g.load(keep); R().view.setMap(g.map);
  return out.length ? out.join('\n') : `ok: 26 langkah, 20 petunjuk, menu Urusan, titik [${info}], adegan titi 2 lajur + langkau + muat semula + pengsan, 28 simpanan lama + v3 + v4, tiada nama dalang`;
}
