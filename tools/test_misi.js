// Ujian sistem misi: pindah simpanan versi 1-2 pada setiap langkah, ganjaran sekali sahaja, jurnal tanpa spoiler.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_misi.js')).run()
export function run() {
  const R = window.__rpg, g = R.game, m = g.misi, Q = g.story.quest, N = m.mainLine.length, out = [];
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const idx = (id) => g.stageOf(id), keep = g.save();
  const player = (gold = 7) => ({ hp: 30, maxHp: 30, atk: 3, level: 2, xp: 0, gold, upgrades: 0, x: 224, y: 536, bag: { parang_lama: 1, kuih: 2 }, equip: { weapon: 'parang_lama', armor: null, charm: null } });
  const SECRET = /awang/i;

  // 1. simpanan versi 1 dan 2 pada setiap langkah, termasuk selepas tamat Bab 2
  for (let st = 0; st <= N; st++) for (const v of [1, 2]) {
    const q = Q[st], prog = q?.count > 1 ? q.count - 1 : 0, map = st > idx('nek') && st < N ? 'paya' : 'kampung', tag = `v${v} stage ${st} (${q?.id || 'tamat'})`;
    ok(g.load({ v, player: player(), stage: st, progress: prog, map, taken: q?.id === 'teratai' ? ['teratai0', 'teratai1', 'teratai2'] : [] }), `${tag}: gagal muat`);
    ok(g.stage === st, `${tag}: stage ${g.stage}`);
    ok((g.quest?.id || null) === (q?.id || null), `${tag}: langkah ${g.quest?.id}`);
    ok(g.progress === prog, `${tag}: kiraan ${g.progress}`);
    ok(g.mapId === map, `${tag}: peta ${g.mapId}`);
    for (const w of Object.values(g.worlds)) for (const o of w.objects) if (o.type === 'chest') ok(o.open === st > Q.findIndex((x) => x.type === 'open' && x.target === o.id), `${tag}: peti ${o.id}`);
    ok(g.worlds.paya.objects.find((o) => o.until).until === 'buaya' && g.active(g.worlds.paya.objects.find((o) => o.until)) === st < idx('buaya'), `${tag}: akar`);
    ok(m.reached('nek') === st >= idx('nek'), `${tag}: jalan ke paya`);
    ok(m.questDone(m.quests.bab1) === st >= idx('khabar') && m.questDone(m.quests.bab2) === st >= N, `${tag}: misi induk`);
    ok(m.petunjuk.size === g.story.petunjuk.filter((c) => st > idx(c.bila)).length, `${tag}: petunjuk ${m.petunjuk.size}`);
    if (v === 1) ok((g.player.bag.keris_pusaka > 0) === st > idx('peti'), `${tag}: keris v1`);
    const s3 = g.save(); ok(s3.v === 3, `${tag}: versi simpanan ${s3.v}`);
    g.load(JSON.parse(JSON.stringify(s3)));
    ok(g.stage === st && g.progress === prog && (g.quest?.id || null) === (q?.id || null), `${tag}: muat semula v3`);
  }

  // 2. ganjaran sekali sahaja: simpan sebelum ganjaran, tuntut, muat semula selepas ganjaran
  for (const id of Q.filter((x) => x.gold || x.item).map((x) => x.id)) {
    const step = Q.find((x) => x.id === id);
    g.load({ v: 2, player: player(0), stage: idx(id), progress: 0, map: 'kampung', taken: [] });
    const before = g.save(), bag = { ...g.player.bag };
    g.advance(id, step.count || 1); const gold = g.player.gold, item = step.item && g.player.bag[step.item];
    ok(gold === (step.gold || 0), `${id}: syiling ${gold}`); if (step.item) ok(item === (bag[step.item] || 0) + 1, `${id}: item ${item}`);
    g.advance(id); ok(g.player.gold === gold, `${id}: ganjaran berganda`);
    const after = g.save(); g.load(after); g.advance(id); ok(g.player.gold === gold, `${id}: ganjaran berganda selepas muat`);
    g.load(before); ok(g.player.gold === 0 && g.quest.id === id, `${id}: simpanan sebelum ganjaran`);
    g.advance(id, step.count || 1); ok(g.player.gold === (step.gold || 0), `${id}: ganjaran selepas muat simpanan lama`);
  }

  // 3. semat pada HUD kembali ke misi utama bila misi itu selesai
  g.load({ v: 2, player: player(), stage: idx('pulang'), progress: 0, map: 'kampung', taken: [] });
  g.pin('bab1'); ok(m.pin === null, 'semat misi utama semasa sepatutnya kekal ikut misi utama');
  m.pin = 'bab1'; g.advance('pulang'); ok(m.pin === null && m.tracked.misi.id === 'bab2', 'semat tak kembali ke misi utama');

  // 4. tiada nama dalang dalam data misi atau jurnal yang dibaca pemain
  ok(!SECRET.test(JSON.stringify([g.story.misi, g.story.petunjuk, Q])), 'nama dalang dalam data misi');
  for (let st = 0; st <= N; st++) {
    g.load({ v: 2, player: player(), stage: st, progress: 0, map: 'kampung', taken: [] });
    R.ui.openPanel('jurnal');
    for (const t of ['utama', 'sampingan', 'petunjuk']) { R.ui.tab = t; R.ui.render(); ok(!SECRET.test(document.getElementById('panel').textContent), `jurnal ${t} stage ${st}`); }
    R.ui.closePanel(); R.ui.hud(); ok(!SECRET.test(document.querySelector('.quest').textContent), `HUD stage ${st}`);
  }

  g.load(keep);
  return out.length ? out.join('\n') : `ok: ${(N + 1) * 2} simpanan lama, ${Q.filter((x) => x.gold || x.item).length} ganjaran, jurnal ${N + 1} langkah`;
}
