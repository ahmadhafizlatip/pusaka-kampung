// Ujian tekanan: lawan buaya berkali-kali, pastikan ia tak pernah masuk air atau keluar sarang.
export async function run(n = 12) {
  const { run: bot, sedia } = await import('/tools/bot.js'), R = window.__rpg, g = R.game, draw = R.view.draw, out = [];
  R.view.draw = () => {};
  for (let i = 0; i < n; i++) {
    sedia(R); // skrin tajuk, dialog atau panel yang tertinggal: bot tak bergerak dan setiap pusingan TAMAT MASA
    g.reset(); const s = g.save(); s.misi = g.misi.fromStage(g.stageOf('buaya'), 0); s.map = 'paya';
    Object.assign(s.player, { level: 5, maxHp: 54, hp: 54, atk: 7, x: 384, y: 480, bag: { ...s.player.bag, keris_pusaka: 1, baju_besi: 1, azimat_kelip: 1 }, equip: { ...s.player.equip, senjata: 'keris_pusaka', baju: 'baju_besi', azimat: 'azimat_kelip' }, ilmu: ['spin', 'dash', 'wave'], mata: 0 });
    g.load(s);
    let died = 0, wet = 0; const em = g.emit, up = g.updateCharger;
    g.emit = (e, x) => { if (e === 'die') died++; em(e, x); };
    g.updateCharger = function (e, ...a) { const r = up.call(this, e, ...a); if (this.blocked(e.x, e.y, 1)) wet++; return r; };
    const t = g.time, r = bot({ dodge: i % 3 > 0, only: 'buaya' }); delete g.updateCharger; g.emit = em;
    out.push(`${i % 3 ? 'elak' : 'tanpa'} ${died}x ${Math.round(g.time - t)}s${wet ? ` AIR:${wet}` : ''}${r.includes(': ok') ? '' : ' GAGAL ' + r}`);
  }
  R.view.draw = draw; return out.join('\n');
}
