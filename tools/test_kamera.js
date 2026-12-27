// Ujian kamera semasa dialog: bercakap dengan NPC tidak memusing atau mengalih kamera. Sudut Q/R pemain dan
// kedudukan kamera kekal semasa dan selepas dialog, pada setiap 8 sudut, di setiap peta. Adegan titi (fokus
// berskrip) juga kembali kepada sudut pemain sendiri selepas tamat.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_kamera.js')).run()
import { prep, press, frames, stand, through, upto } from './test_bab12.js';

const R = () => window.__rpg;
const Q = Math.PI / 4;

export function run() {
  const { game: g, ui, view, adegan } = R(), out = [], keep = g.save(), info = [];
  const ok = (c, msg) => { if (!c) out.push(`GAGAL: ${msg}`); };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  // tetapkan sudut melalui Q/R sebenar supaya sasaran dalaman main.js sama dengan sudut pemain
  const turnTo = (k) => { for (let n = 0; n < 16 && Math.round(view.cam.a / Q) !== k; n++) { press(Math.round(view.cam.a / Q) < k ? 'KeyR' : 'KeyQ'); frames(50); } };

  let n = 0;
  for (const map of ['kampung', 'paya', 'bendang']) {
    prep({ done: upto('tamat'), map });
    for (const npc of g.npcs.filter((o) => !o.hide)) {
      for (const k of [1, 5]) {
        if (ui.dialog) through('Kembali');
        turnTo(k);
        stand(npc); g.player.face = [0, -1]; frames(20);
        if (g.nearby()?.o !== npc) continue;
        const a0 = view.cam.a, x0 = view.cam.x, y0 = view.cam.y;
        press('KeyE');
        if (!ui.dialog) continue;
        n++;
        frames(60);
        ok(near(view.cam.a, a0), `${map} ${npc.id} sudut ${k}: kamera berpusing semasa dialog ${a0.toFixed(3)} -> ${view.cam.a.toFixed(3)}`);
        ok(Math.hypot(view.cam.x - x0, view.cam.y - y0) < 1, `${map} ${npc.id} sudut ${k}: kamera beralih ke NPC`);
        if (g.map.siang) { press('KeyQ'); press('KeyR'); frames(30); ok(near(view.cam.a, a0), `${map} ${npc.id} sudut ${k}: Q/R memusing kamera semasa dialog`); } // peta siang: Q/R dikunci semasa dialog
        through('Kembali'); frames(90);
        if (!ui.dialog && !ui.panel) ok(near(view.cam.a, a0), `${map} ${npc.id} sudut ${k}: sudut selepas dialog ${view.cam.a.toFixed(3)} bukan ${a0.toFixed(3)}`);
        if (ui.panel) ui.closePanel();
        press('KeyR'); frames(90); ok(near(view.cam.a, a0 + Q), `${map} ${npc.id}: R tidak berfungsi selepas dialog`);
      }
    }
  }
  ok(n >= 20, `hanya ${n} dialog NPC diuji`);
  info.push(`${n} dialog`);

  // adegan titi: fokus berskrip, kemudian sudut pemain kekal
  prep({ done: upto('titi_bekas'), map: 'paya', x: 384, y: 440 });
  g.enemies = g.enemies.filter((e) => Math.hypot(e.x - 384, e.y - 440) > 200); // katak dan ular berdekatan boleh menolak hero selepas adegan
  turnTo(3); const a1 = view.cam.a;
  if (ui.dialog) through('Kembali'); if (ui.panel) ui.closePanel(); Object.assign(g.player, { x: 384, y: 440, moving: false }); // tiada dialog/panel tertinggal sebelum E
  const pra = JSON.stringify([g.nearby()?.kind, g.player.x, g.player.y, !!ui.dialog, ui.panel, view.cam.a, document.querySelector('#peta:not([hidden])')?.id]);
  press('KeyE'); ok(adegan.on, `adegan titi tidak mula ${pra}`);
  for (let i = 0; i < 12 && adegan.on; i++) { press('KeyE'); frames(20); }
  frames(120);
  ok(!adegan.on && !view.focus && near(view.cam.a, a1), `adegan titi: sudut ${view.cam.a.toFixed(3)} bukan ${a1.toFixed(3)}`);
  ok(Math.hypot(view.cam.x - g.player.x, view.cam.y - g.player.y) < 1, 'adegan titi: kamera tidak kembali ke hero');

  g.load(keep);
  return out.length ? out.join('\n') : `ok (${info.join(', ')})`;
}
