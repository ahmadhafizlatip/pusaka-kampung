// Ujian skrin peta dan jalan kaki antara kawasan: M dan butang Peta buka/tutup, permainan berhenti semasa peta dibuka,
// kabus kawasan belum ditemui, jelajah ikut kawasan yang dimasuki, sasaran misi dan pemain pada peta, laluan pintu
// ke peta lain, dan tiada nama dalang.
// Guna: buka http://127.0.0.1:8123, mula game, kemudian: (await import('/tools/test_peta.js')).run()
import { prep, upto, press, frames } from './test_bab12.js';
import { sedia } from './bot.js';
import { KAWASAN } from '../js/game.js';
import { SUSUN } from '../js/peta.js';

const R = () => window.__rpg;
const SECRET = /awang/i;

export function run() {
  sedia(R());
  const { game: g, ui, peta } = R(), out = [];
  const ok = (v, msg) => { if (!v) out.push(`GAGAL: ${msg}`); };
  const el = (id) => document.getElementById(id);

  // 1. M membuka dan menutup; permainan berhenti; tidak dibuka semasa dialog
  prep({ done: [] });
  press('KeyM'); ok(peta.on && !el('peta').hidden, 'M buka peta');
  const at = { x: g.player.x, y: g.player.y }, t0 = g.time; R().input.stick = [1, 0]; frames(30); R().input.stick = [0, 0];
  ok(g.player.x === at.x && g.time === t0, `permainan berhenti semasa peta dibuka ${g.player.x - at.x}`);
  ok(el('petacv').width > 0 && el('petaket').textContent.includes('Kampung'), `keterangan peta: ${el('petaket').textContent}`);
  press('KeyM'); ok(!peta.on && el('peta').hidden, 'M tutup peta');
  press('KeyM'); press('Escape'); ok(!peta.on, 'Escape tutup peta');
  const btn = document.querySelector('.corner [data-key="KeyM"]'); ok(btn && btn.textContent.startsWith('Peta'), 'butang Peta di HUD (juga untuk sentuh)');
  press('KeyM'); el('petatutup').click(); ok(!peta.on, 'butang Tutup');
  const tok = g.npcs.find((n) => n.id === 'tok'); Object.assign(g.player, { x: tok.x, y: tok.y + 16 }); press('KeyE');
  ok(ui.dialog, 'dialog Tok terbuka'); press('KeyM'); ok(!peta.on, 'M tidak buka peta semasa dialog'); sedia(R());

  // 2. kabus: permulaan hanya Kampung; Paya dan Bendang berkabus (bersebelahan), sasaran misi di Kampung
  prep({ done: [] });
  ok([...g.jelajah].join() === 'kampung' && peta.dikenal('kampung') && !peta.dikenal('paya') && !peta.dikenal('bendang') && peta.nampak('paya') && peta.nampak('bendang'), `jelajah awal ${[...g.jelajah]}`);
  ok(peta.sasaran()?.peta === 'kampung', `sasaran awal ${JSON.stringify(peta.sasaran())}`);

  // 3. jelajah: masuk Paya, Sarang, Bendang, Jelapang; toast sekali; disimpan dan dimuat
  const ev = []; const emit0 = g.emit; g.emit = (e, d) => { ev.push(e); emit0.call(g, e, d); };
  prep({ done: upto('nek') });
  const x = g.map.exits.find((e) => e.to === 'paya'); Object.assign(g.player, { x: x.x, y: x.y - 4 }); g.update(1 / 60, { x: 0, y: 1 });
  ok(g.mapId === 'paya' && g.jelajah.has('paya') && ev.includes('jumpa'), `masuk paya ${g.mapId} ${[...g.jelajah]}`);
  ok(!g.jelajah.has('sarang'), 'sarang belum ditemui');
  ev.length = 0; Object.assign(g.player, { x: 384, y: 600 }); g.update(1 / 60, { x: 0, y: 0 });
  ok(g.kawasan === 'sarang' && g.jelajah.has('sarang') && ev.filter((e) => e === 'jumpa').length === 1, `sarang ${g.kawasan}`);
  ev.length = 0; g.update(1 / 60, { x: 0, y: 0 }); ok(!ev.includes('jumpa'), 'toast sekali sahaja');
  const sv = JSON.parse(JSON.stringify(g.save())); g.load(sv); ok(g.jelajah.has('sarang') && g.jelajah.has('paya') && !g.jelajah.has('bendang'), `jelajah dimuat ${[...g.jelajah]}`);
  g.emit = emit0;

  // 4. laluan pintu: langkah di bendang dari paya → pintu ke kampung dahulu; sasaran berkabus di tengah peta belum ditemui
  prep({ done: upto('tanda_air'), map: 'paya' });
  ok(g.pintuKe('bendang')?.to === 'kampung', `laluan paya → bendang ${g.pintuKe('bendang')?.to}`);
  ok(g.props().some((o) => o.id === 'pintu' && o.mark === 'utama'), 'tanda pintu paya');
  ok(!peta.dikenal('bendang') && peta.sasaran()?.peta === 'bendang', 'sasaran pada peta bendang berkabus');
  press('KeyM'); frames(3); ok(peta.on, 'peta dibuka di paya'); press('KeyM');
  prep({ done: upto('khabar') }); ok(g.pintuKe('paya') === null, 'pintu paya berkunci tiada laluan');

  // 5. susun atur: setiap peta dunia ada tempat; tiada nama dalang pada nama kawasan dan keterangan
  ok(Object.keys(g.worlds).every((id) => SUSUN[id] || g.worlds[id].map.adegan), `susun atur ${Object.keys(g.worlds)}`);
  ok(Object.values(KAWASAN).every((k) => g.worlds[k.peta]), 'kawasan ikut peta');
  prep({ done: upto('bab3.surat'), map: 'bendang' }); press('KeyM'); frames(2);
  ok(!SECRET.test(JSON.stringify(KAWASAN) + el('petaket').textContent + el('peta').textContent), 'tiada nama dalang');
  press('KeyM'); sedia(R());
  return out.length ? out.join('\n') : 'ok: M/butang/Escape, berhenti, tiada semasa dialog, kabus, jelajah + toast sekali + simpanan, laluan pintu, sasaran berkabus, susun atur, tiada nama dalang';
}
