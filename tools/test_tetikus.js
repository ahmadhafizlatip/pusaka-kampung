// Ujian kawalan tetikus: klik kiri serang (hadap kursor), klik kanan ilmu pilihan, ikatan di Beg → Ilmu, HUD,
// simpanan v5 (dan v4 lama tanpa `tetikus`), menu konteks disekat, klik pada panel/sentuhan tidak menyerang.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_tetikus.js')).run()
export function run() {
  const R = window.__rpg, g = R.game, I = R.input, V = R.view, out = [], keep = g.save(), rand = g.rand;
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const P = () => g.player, cv = document.getElementById('game');
  const at = (extra = {}) => { g.reset(); const s = g.save(); s.misi = g.misi.fromStage(g.stageOf('nek'), 0); s.map = 'kampung'; Object.assign(s.player, { x: 224, y: 536, level: 5 }, extra); g.load(s); g.enemies = []; };
  const lawan = (type, x, y) => { const e = g.spawn({ type, x, y }); g.enemies.push(e); return e; };
  const step = (input = {}) => g.update(1 / 60, { x: 0, y: 0, ...input });
  const klik = (target, button, x, y, extra = {}) => target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button, clientX: x, clientY: y, ...extra }));
  const lepas = () => dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
  // titik dunia -> piksel CSS, guna anjakan lukisan terakhir (sama dengan yang dipakai unproject)
  const skrin = (x, y, z = 10) => { const [X, Y] = V.project(x, y), k = V.scale, [dx, dy] = V.last, dpr = window.devicePixelRatio || 1; return [(X * k + dx) / dpr, ((Y - z) * k + dy) / dpr]; };
  g.rand = () => 0.5; // tiada kritikal

  // 1. permainan baharu dan simpanan v5
  g.reset(); ok(P().tetikus === null, `baharu: tetikus ${P().tetikus}`);
  ok(g.save().v === 5 && 'tetikus' in g.save().player, `simpanan v${g.save().v} tanpa tetikus`);

  // 2. ikat ilmu: hanya yang dipelajari, bebas daripada slot 1-3
  at({ ilmu: ['spin', 'dash', 'wave', 'serong'] });
  ok(!g.setTetikus('patuk') && P().tetikus === null, 'ikat ilmu yang belum dipelajari');
  ok(g.setTetikus('serong') && P().tetikus === 'serong' && P().slot.join() === 'spin,dash,wave', `ikat Serong: ${P().tetikus} slot ${P().slot}`);
  ok(g.setTetikus('spin') && P().tetikus === 'spin' && P().slot.join() === 'spin,dash,wave', 'ilmu yang sama di slot 1 dan klik kanan');
  lawan('slime', P().x + 20, P().y); ok(!g.setTetikus('dash') && P().tetikus === 'spin', 'tukar klik kanan semasa tempur');
  g.enemies = [];

  // 3. klik kanan guna ilmu terikat; kosong: amaran, tiada ilmu
  P().cds = {}; P().energy = 100; step({ tetikus: true }); ok(P().cds.spin === g.skills.find((s) => s.id === 'spin').cooldown, 'klik kanan tak guna Libasan Pusing');
  let kosong = 0; const em = g.emit; g.emit = (e, d) => { if (e === 'tetikusKosong') kosong++; em(e, d); };
  g.setTetikus(null); P().cds = {}; P().spinT = 0; step({ tetikus: true }); g.emit = em;
  ok(kosong === 1 && !P().cds.spin, `klik kanan kosong: amaran ${kosong}, sela ${P().cds.spin}`);

  // 4. klik kiri: hadap kursor sebelum serang, walaupun sedang menghadap/bergerak ke arah lain
  at(); const x0 = P().x, y0 = P().y, timur = lawan('slime', x0 + 16, y0), barat = lawan('slime', x0 - 16, y0);
  P().face = [-1, 0]; step({ attack: true, aim: { x: x0 + 40, y: y0 } });
  ok(timur.hp < timur.maxHp && barat.hp === barat.maxHp, `hadap kursor: timur ${timur.hp}/${timur.maxHp} barat ${barat.hp}/${barat.maxHp}`);
  ok(Math.abs(P().face[0] - 1) < 1e-6, `arah selepas klik ${P().face}`);
  P().cool = 0; step({ x: 0, y: 1, attack: true, aim: { x: P().x - 40, y: P().y } }); ok(P().face[0] < -0.99, `gerak tidak menukar arah serangan tetikus: ${P().face}`);
  P().cool = 0; P().face = [0, 1]; step({ attack: true }); ok(P().face[1] === 1, 'Space tanpa tetikus mengubah arah');
  // Pecut ikut kursor
  g.enemies = []; P().ilmu = ['dash']; g.setTetikus('dash'); P().cds = {}; P().energy = 100; P().face = [1, 0];
  step({ tetikus: true, aim: { x: P().x, y: P().y - 50 } }); ok(P().dash && P().dash.dir[1] < -0.99, `Pecut klik kanan ke kursor: ${P().dash?.dir}`);
  P().dash = null; P().ghost = 0;

  // 5. simpanan: kekal, v4 lama, rosak
  const sv = JSON.parse(JSON.stringify(g.save())); g.load(sv); ok(P().tetikus === 'dash', `tetikus hilang selepas muat: ${P().tetikus}`);
  const v4 = JSON.parse(JSON.stringify(sv)); v4.v = 4; delete v4.player.tetikus; ok(g.load(v4) && P().tetikus === null && P().ilmu.join() === 'dash' && g.save().v === 5, `v4 lama: ${P().tetikus} ${P().ilmu} v${g.save().v}`);
  v4.player.tetikus = 'dash'; g.load(v4); ok(P().tetikus === null, 'v4 dengan medan tetikus asing tidak dikosongkan');
  sv.player.tetikus = 'bukan'; g.load(sv); ok(P().tetikus === null, `tetikus rosak: ${P().tetikus}`);
  sv.player.tetikus = 'patuk'; g.load(sv); ok(P().tetikus === null, 'tetikus ilmu belum dipelajari');

  // 6. Input sebenar: kanvas sahaja, menu konteks disekat, sentuhan diabaikan, papan kekunci tidak berubah
  I.flush(); I.mouseHeld = false; R.tick(1 / 60);
  const [hx, hy] = skrin(P().x + 30, P().y), w0 = V.unproject(hx, hy);
  ok(Math.hypot(w0.x - P().x - 30, w0.y - P().y) < 2, `unproject tidak songsang project: ${w0.x - P().x},${w0.y - P().y}`);
  for (const a of [Math.PI / 4, -Math.PI / 2]) { const ca = V.cam.a; V.cam.a = a; const [sx, sy] = skrin(P().x, P().y - 25), w = V.unproject(sx, sy); V.cam.a = ca; ok(Math.hypot(w.x - P().x, w.y - P().y + 25) < 2, `unproject pada sudut ${a}`); }
  const cm = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }); cv.dispatchEvent(cm); ok(cm.defaultPrevented, 'menu konteks kanvas tidak disekat');
  klik(cv, 0, hx, hy); let w = I.world(V.cam.a); lepas();
  ok(w.attack && w.aim && Math.hypot(w.aim.x - P().x - 30, w.aim.y - P().y) < 3 && !w.tetikus, `klik kiri kanvas: ${JSON.stringify(w)}`);
  I.flush(); w = I.world(V.cam.a); ok(!w.attack && !w.aim, 'klik kiri kekal selepas lepas');
  klik(cv, 2, hx, hy); w = I.world(V.cam.a); ok(w.tetikus && !w.attack && w.aim, `klik kanan kanvas: ${JSON.stringify(w)}`); I.flush();
  klik(cv, 0, hx, hy); I.flush(); w = I.world(V.cam.a); ok(w.attack && w.aim, 'tahan klik kiri tidak berulang'); lepas(); I.flush();
  for (const id of ['hud', 'panel', 'dialog', 'skills']) { const el = document.getElementById(id); klik(el, 0, hx, hy); klik(el, 2, hx, hy); w = I.world(V.cam.a); lepas(); ok(!w.attack && !w.tetikus && !w.aim, `klik pada #${id} menyerang`); I.flush(); }
  cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: hx, clientY: hy })); klik(cv, 0, hx, hy); w = I.world(V.cam.a); lepas();
  ok(!w.attack && !w.aim, 'mousedown tiruan selepas sentuhan menyerang'); I.flush(); I.touchT = -1e9;
  I.pressed.add('Space'); w = I.world(V.cam.a); ok(w.attack && !w.aim && !w.tetikus, 'Space berubah'); I.flush();
  I.pressed.add('Digit2'); w = I.world(V.cam.a); ok(w.skill === 1 && !w.tetikus, 'kekunci 2 berubah'); I.flush();
  I.held = true; w = I.world(V.cam.a); ok(w.attack && !w.aim, 'butang sentuh Serang berubah'); I.held = false;

  // 7. melalui tick sebenar: klik kiri pada kanvas menumbangkan lendir di bawah kursor; panel terbuka: tiada serangan
  at(); const L = lawan('slime', P().x - 18, P().y + 4); P().face = [1, 0]; I.flush(); R.tick(1 / 60);
  const [lx, ly] = skrin(L.x, L.y); klik(cv, 0, lx, ly); R.tick(1 / 60); lepas();
  ok(L.hp < L.maxHp && P().face[0] < 0, `tick: klik kiri tidak kena lendir (${L.hp}/${L.maxHp}, hadap ${P().face})`);
  R.ui.openPanel('bag'); const hp1 = L.hp; P().cool = 0; klik(cv, 0, lx, ly); R.tick(1 / 60); lepas(); R.tick(1 / 60);
  ok(L.hp === hp1, 'klik kanvas semasa Beg dibuka menyerang'); R.ui.closePanel();

  // 8. UI: Beg → Ilmu, Pilih slot, Klik kanan: Pasang; HUD tunjuk ilmu terikat
  at({ ilmu: ['spin', 'dash', 'wave', 'serong'] }); R.ui.openPanel('bag'); R.ui.tab = 'ilmuku'; R.ui.render();
  const baris = () => [...document.querySelectorAll('#items .item')];
  baris().find((r) => r.textContent.includes(g.skills.find((s) => s.id === 'serong').name)).querySelector('button').click();
  const kk = baris().find((r) => r.classList.contains('klik'));
  ok(kk && kk.textContent.includes('Klik kanan'), 'tiada baris Klik kanan selepas Pilih slot');
  kk?.querySelector('button').click(); ok(P().tetikus === 'serong', `butang Pasang klik kanan: ${P().tetikus}`);
  ok(document.querySelector('#items .note').textContent.includes(`Klik kanan ${g.skills.find((s) => s.id === 'serong').name}`), 'nota butang tiada klik kanan');
  R.ui.closePanel(); R.ui.hud();
  const hb = document.getElementById('tetikus');
  ok(hb.dataset.id === 'serong' && hb.querySelector('small').textContent === g.skills.find((s) => s.id === 'serong').name && hb.querySelector('kbd canvas'), `HUD klik kanan: ${hb.dataset.id} "${hb.querySelector('small').textContent}"`);
  g.setTetikus(null); R.ui.hud(); ok(hb.querySelector('small').textContent === 'Beg → Ilmu' && hb.querySelector('kbd canvas'), 'HUD klik kanan kosong / ikon tetikus hilang');

  g.rand = rand; g.load(keep); I.flush(); I.mouseHeld = false;
  return out.length ? out.join('\n') : 'ok: klik kiri hadap kursor, klik kanan ilmu terikat, Beg → Ilmu, HUD, simpanan v5/v4, menu konteks, klik UI dan sentuhan diabaikan';
}
