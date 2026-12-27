import { Game } from './game.js';
import { loadStacks } from './stacks.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { play, unlock, toggleMute, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id), KEY = 'pusaka-kampung-save';
const json = async (n) => { const r = await fetch(`data/${n}.json`); if (!r.ok) throw new Error(`data/${n}.json: ${r.status}`); return r.json(); };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storan disekat */ } } };

async function boot() {
  const [kampung, paya, story, balance, items, skills, { stacks, bakeNext }] = await Promise.all([json('map'), json('map_paya'), json('story'), json('balance'), json('items'), json('skills'), loadStacks((p) => { $('loadfill').style.width = `${p * 100}%`; })]);
  const game = new Game({ maps: { kampung, paya }, story, balance, items, skills }, (ev, d) => on(ev, d)), view = new Renderer($('game'), stacks, kampung), input = new Input(), ui = new UI(game, stacks);
  let playing = false, target = 0, saveT = 0, home = null; // home: sudut asal semasa kamera dialog
  const persist = () => store.set(game.save());

  function on(ev, d) {
    const p = game.player;
    if (['swing', 'hurt', 'pickup', 'heal', 'level', 'kill', 'hit', 'dodge', 'charge', 'slam'].includes(ev)) play(ev);
    if (ev === 'hit') { view.text(d.e.x, d.e.y, `${d.dmg}${d.crit ? '!' : ''}`, d.crit ? '#ffd34d' : '#ffffff'); view.shake = Math.max(view.shake, d.crit ? 3 : 1.5); }
    if (ev === 'hurt') { view.text(p.x, p.y, `-${d.dmg}`, '#ff6b74', 32); view.shake = 4; }
    if (ev === 'kill') { const b = balance.enemies[d.type]; view.burst(d.x, d.y, b.color, b.boss ? 50 : 14); }
    if (ev === 'level') { view.text(p.x, p.y, 'NAIK TAHAP!', '#ffd34d', 36); view.burst(p.x, p.y, '#ffd34d', 20); if (d) ui.toast(`Skill baru: ${d.name} (kekunci ${skills.indexOf(d) + 1})`); }
    if (ev === 'heal') { view.text(p.x, p.y, 'HP penuh', '#8ff0a0', 32); persist(); }
    if (ev === 'dodge') view.burst(p.x, p.y, '#e0cb8e', 5, 1);
    if (ev === 'skill') { play(d.id); if (d.id === 'spin') { view.ring(p.x, p.y, d.radius, '#cfe6f2'); view.ring(p.x, p.y, d.radius - 7, '#ffffff', 0.28); } }
    if (ev === 'slam') { view.shake = 7; view.ring(d.x, d.y, balance.enemies.boss.slam.radius, '#e0c4f4', 0.4); view.burst(d.x, d.y, '#8d909c', 26, 2); }
    if (ev === 'rage') ui.toast(`${balance.enemies[d.type].name} mengamuk!`);
    if (ev === 'dizzy') { play('slam'); view.shake = 5; view.burst(d.x, d.y, '#857a72', 16, 2); view.text(d.x, d.y, 'Pening!', '#ffd34d', 30); }
    if (ev === 'spit') play('spit');
    if (ev === 'splat') view.burst(d.x, d.y, '#9be04a', 5, 8);
    if (ev === 'collect') { play('pickup'); view.burst(d.x, d.y, '#faa8cc', 14); ui.toast('Dapat teratai'); }
    if (ev === 'exitLocked') ui.toast('Jalan ke paya. Tok Penghulu belum bagi kau ke sana.');
    if (ev === 'map') { scene(); play('talk'); ui.toast(game.map.name); persist(); }
    if (ev === 'tired') { play('no'); view.text(p.x, p.y, 'Penat', '#9fd4ea', 32); }
    if (ev === 'locked') { play('no'); ui.toast(`${d.name} dibuka pada tahap ${d.level}`); }
    if (ev === 'pickup' && d.type !== 'coin') ui.toast(`Dapat ${items[d.type].name}${items[d.type].slot ? '. Tekan I untuk pakai' : ''}`);
    if (ev === 'use') { play('heal'); view.text(p.x, p.y, d.heal ? `+${d.heal}` : 'Segar!', '#8ff0a0', 32); }
    if (ev === 'equip') { play('talk'); persist(); }
    if (ev === 'buy') { play('quest'); persist(); }
    if (ev === 'shop') ui.openPanel('shop', d);
    if (ev === 'quest') { if (d?.done) { play('quest'); ui.toast(!game.quest ? 'Kau pahlawan kampung!' : d.finished ? `Misi selesai: ${d.finished.tajuk}` : 'Quest dikemas kini'); } persist(); }
    if (ev === 'pin') persist();
    if (ev === 'die') { ui.toast(d.lost ? `Kau pengsan. Hilang ${d.lost} syiling.` : 'Kau pengsan. Orang kampung bawa balik.'); view.cam.x = p.x; view.cam.y = p.y; persist(); }
  }
  function scene() { // tukar peta: kamera terus ke hero, skrin pudar masuk
    view.setMap(game.map); view.cam.x = game.player.x; view.cam.y = game.player.y;
    $('fade').getAnimations().forEach((a) => a.cancel()); $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 500);
  }
  ui.onTalk = () => play('talk');

  let hudT = 0, back = false; // kamera sedang kembali: kawalan terus ikut sudut asal, bukan sudut pertengahan
  function tick(dt) {
    if (playing) {
      if (home !== null && !ui.dialog) { target = home; home = null; view.talk = null; back = true; } // dialog tamat: pulihkan sudut
      const locked = !!ui.dialog && !!game.map.siang;
      if (!locked && input.hit('KeyQ')) target -= Math.PI / 4;
      if (!locked && input.hit('KeyR')) target += Math.PI / 4;
      if (input.hit('KeyM')) mute();
      if (ui.dialog) {
        if (input.hit('KeyE', 'Space', 'Enter')) ui.next();
      } else if (ui.panel) {
        if (input.hit('KeyI', 'Escape') || (ui.panel === 'jurnal' && input.hit('KeyL'))) ui.closePanel();
        else if (ui.panel === 'jurnal' && input.hit('KeyA', 'ArrowLeft')) ui.tabMove(-1);
        else if (ui.panel === 'jurnal' && input.hit('KeyD', 'ArrowRight')) ui.tabMove(1);
        else if (input.hit('KeyS', 'ArrowDown')) ui.focusMove(1);
        else if (input.hit('KeyW', 'ArrowUp')) ui.focusMove(-1);
      } else if (input.hit('KeyI')) {
        game.player.moving = false; ui.openPanel('bag');
      } else if (input.hit('KeyL')) {
        game.player.moving = false; ui.openPanel('jurnal');
      } else {
        if (input.hit('Digit4') && !game.quickHeal()) { play('no'); ui.toast(game.healCount ? 'Darah dah penuh' : 'Kuih dan ubat dah habis'); }
        const near = game.nearby(), d = input.hit('KeyE', 'Enter') && game.interact();
        if (d) {
          if (game.map.siang && near.kind === 'npc') { home = target; view.talk = near.o; target = view.talkAngle(game, near.o, target); back = false; }
          game.player.moving = false; ui.open(d); play('talk'); } else game.update(dt, input.world(back ? target : view.cam.a));
      }
      if ((saveT += dt) > 10) { saveT = 0; persist(); }
    } else { game.time += dt; target += dt * 0.12; }
    input.flush();
    view.cam.a += (target - view.cam.a) * (1 - Math.exp(-9 * dt));
    if (Math.abs(target - view.cam.a) < 0.002) { view.cam.a = target; back = false; }
    const f = 1 - Math.exp(-8 * dt); view.cam.x += (game.player.x - view.cam.x) * f; view.cam.y += (game.player.y - view.cam.y) * f;
    view.update(dt); view.draw(game); bakeNext();
    if (playing) { ui.hud(); if ((hudT -= dt) <= 0) { hudT = 0.4; view.hud = [...document.querySelectorAll('.stats, .quest, #skills, .corner')].map((e) => e.getBoundingClientRect()); } }
  }

  function mute() { const m = toggleMute(); $('mute').textContent = m ? 'Bunyi: tutup' : 'Bunyi: buka'; }
  $('mute').textContent = isMuted() ? 'Bunyi: tutup' : 'Bunyi: buka'; $('mute').onclick = (e) => { mute(); e.target.blur(); };
  function start(saved) {
    unlock(); if (!saved || !game.load(saved)) game.reset(); persist(); // simpanan lama terus ditulis semula dalam versi baharu
    target = Math.round(view.cam.a / (Math.PI / 4)) * (Math.PI / 4); if (!saved) target = Math.round(target / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 4; // permainan baharu bermula serong
    home = null; view.talk = null; scene();
    playing = true; $('title').hidden = true; $('hud').hidden = false; document.activeElement?.blur();
  }
  view.cam.x = game.player.x; view.cam.y = game.player.y;
  const old = store.get(), saved = Game.canLoad(old) ? old : null;
  $('loading').hidden = true; $('menu').hidden = false; $('continue').hidden = !saved;
  $('continue').onclick = () => start(store.get());
  $('new').onclick = () => { if (!saved || confirm('Mula semula? Simpanan lama akan dipadam.')) start(null); };
  addEventListener('resize', () => view.resize());
  addEventListener('pagehide', () => { if (playing) persist(); });

  let last = performance.now();
  requestAnimationFrame(function loop(now) { tick(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now; requestAnimationFrame(loop); });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__rpg = { game, view, input, ui, tick }; // untuk ujian tempatan
}
boot().catch((e) => { console.error(e); $('loading').textContent = `Gagal muat game: ${e.message}`; });
