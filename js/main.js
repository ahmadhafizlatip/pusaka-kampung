import { Game } from './game.js';
import { loadStacks, lightOf, LEGACY } from './stacks.js';
import { loadRupa } from './pakaian.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { UI, clueToast } from './ui.js';
import { Sisipan } from './sisipan.js';
import { Adegan } from './adegan.js';
import { play, unlock, toggleMute, isMuted, song, combat, sting, duck, volume, setVolume, state, langkah, suasana, duckSuasana } from './audio.js';
import { Intro } from './intro.js';
import { Peta } from './peta.js';
import { layar, skrinPenuh, getar } from './layar.js';
import { Kredit } from './kredit.js';
import { kualiti, pasangKualiti } from './kualiti.js';

const $ = (id) => document.getElementById(id), KEY = 'pusaka-kampung-save';
const json = async (n) => { const r = await fetch(`data/${n}.json`); if (!r.ok) throw new Error(`data/${n}.json: ${r.status}`); return r.json(); };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storan disekat */ } } };

async function boot() {
  const [kampung, paya, bendang, balai, jeti, bukit, asing, story, balance, items, skills, guru, hidup, { stacks, bakeNext }] = await Promise.all([json('map'), json('map_paya'), json('map_bendang'), json('map_balai'), json('map_jeti'), json('map_bukit'), json('map_asing'), json('story'), json('balance'), json('items'), json('skills'), json('guru'), json('kampung'),
    loadStacks((p) => { $('loadfill').style.width = `${p * 100}%`; }, (n) => n.startsWith('hero_'))]);
  const pakaian = await loadRupa(stacks);
  const game = new Game({ maps: { kampung, paya, bendang, balai, jeti, bukit, asing }, story, balance, items, skills, guru, kampung: hidup }, (ev, d) => on(ev, d)), view = new Renderer($('game'), stacks, kampung), input = new Input(), ui = new UI(game, stacks, pakaian);
  input.toWorld = (x, y) => view.unproject(x, y); // klik tetikus: hadap titik di bawah kursor
  const light = () => (view.map.siang ? lightOf(view.cam.a) : LEGACY);
  const dress = () => pakaian.wear(game.player.equip, light()); // rupa hero ikut kelengkapan semasa
  dress();
  let playing = false, target = 0, saveT = 0;
  let intro = null, talking = false;
  const insets = new Sisipan(), adegan = new Adegan({ game, view, ui, play, insets, onEnd: (key) => { if (key === 'menang') mulaKredit(); } });
  const kredit = new Kredit($('kredit'), game);
  // Bab 6 penutup: kredit (lagu kredit), kemudian adegan jeti asing; keadaan tertunda disimpan (misi.penutup) supaya muat semula menyambung
  function mulaKredit() { game.player.moving = false; song('kredit'); kredit.mula(() => { game.misi.penutup = 'pasca'; persist(); mulaPasca(); }); }
  function mulaPasca() {
    $('kredit').hidden = false; $('kredit').classList.add('pasca'); $('kredit').style.opacity = '1';
    adegan.pasca(() => { game.misi.penutup = null; $('kredit').hidden = true; $('kredit').classList.remove('pasca'); dress(); persist(); song(lagu()); ui.toast('Cerita selesai · Bebas meneroka'); });
  }
  $('langkaukredit').onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); if (kredit.on) kredit.tamat(); else if (adegan.key === 'pasca') adegan.finish(); };
  ui.onLine = (l) => { insets.set(l?.sisipan || null); adegan.line(l); if (l?.bunyi) [].concat(l.bunyi).forEach(play); }; // sisipan, fasa adegan dan bunyi ikut baris dialog
  $('langkauadegan').onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); adegan.finish(); };
  // lagu ikut kawasan (Sarang Buaya dan Kolam Belut ada lagu sendiri, lapis tempur ialah lapis bos); jelapang tegang sehingga ikatan Penjaga Sekam putus
  // Balai: serunai persembahan sehingga palang jatuh (acuan_lihat), kemudian pentas tanpa serunai; rentak titi semasa kait
  // Jeti Lama: gambus dayung; gua bergema; kolam tegang sehingga Belut Gergasi tumpas, kemudian lagu gua
  // Bab 6: perut bukit dan dasar perigi = slot perigi, pengakuan = dedah, pertarungan akhir = akhir; jeti asing = kredit
  const lagu = () => {
    if (game.mapId === 'bukit') return adegan.key === 'dedah' ? 'dedah' : game.akhir ? 'akhir' : 'perigi';
    if (game.mapId === 'asing') return 'kredit';
    if (game.mapId === 'balai') return !game.misi.done('acuan_lihat') ? 'balai' : game.tempur ? 'kait' : 'pentas';
    const k = game.kawasan; return k === 'jelapang' && game.misi.done('sekam_jatuh') ? 'bendang' : k === 'kolam' && game.misi.done('belut_jatuh') ? 'gua' : k;
  };
  const persist = () => store.set(game.save());

  const raung = (type) => ({ buaya: 'buaya', penjaga_sekam: 'sekam', belut_gergasi: 'debur' })[type] || 'raung'; // bos mengamuk atau tumpas
  function on(ev, d) {
    const p = game.player;
    if (['swing', 'hurt', 'heal', 'level', 'dodge', 'charge', 'slam'].includes(ev)) play(ev);
    if (ev === 'kill' && !balance.enemies[d.type].boss) play(d.type.startsWith('jerami') ? 'jerami' : d.type === 'tikus_padi' ? 'tikus' : balance.enemies[d.type].serang ? 'rebah' : 'kill'); // sasaran latihan, tikus, haiwan liar rebah, lendir dan katak pecah
    if (ev === 'hit') play(d.crit ? 'hitkuat' : 'hit');
    if (ev === 'pickup') play(d.type === 'coin' ? 'syiling' : 'pickup');
    if (ev === 'hit') { view.text(d.e.x, d.e.y, `${d.dmg}${d.crit ? '!' : ''}`, d.crit ? '#ffd34d' : '#ffffff'); view.shake = Math.max(view.shake, d.crit ? 3 : 1.5); }
    if (ev === 'hurt') { view.text(p.x, p.y, `-${d.dmg}`, '#ff6b74', 32); view.shake = 4; }
    if (ev === 'kill') { const b = balance.enemies[d.type]; view.burst(d.x, d.y, b.color, b.boss ? 50 : 14); if (b.boss) { play(raung(d.type)); combat(0, true); sting('menang'); } }
    if (ev === 'charge') duck(0.25, 0.8); // senyap seketika sebelum terkam/hentak: amaran jelas
    if (ev === 'level') { view.text(p.x, p.y, 'NAIK TAHAP!', '#ffd34d', 36); view.burst(p.x, p.y, '#ffd34d', 20); ui.toast(d.mata ? `Mata latihan +${d.mata}. Tekan I, tab Stat` : 'Naik tahap'); persist(); }
    if (ev === 'heal') { view.text(p.x, p.y, 'HP penuh', '#8ff0a0', 32); persist(); }
    if (ev === 'dodge') view.burst(p.x, p.y, '#e0cb8e', 5, 1);
    if (ev === 'skill') { play(d.id); if (d.id === 'spin') { view.ring(p.x, p.y, d.radius, '#cfe6f2'); view.ring(p.x, p.y, d.radius - 7, '#ffffff', 0.28); } }
    if (ev === 'slam') { view.shake = 7; view.ring(d.x, d.y, balance.enemies.boss.slam.radius, '#e0c4f4', 0.4); view.burst(d.x, d.y, '#8d909c', 26, 2); }
    if (ev === 'rage') play(raung(d.type));
    if (ev === 'rage') ui.toast(`${balance.enemies[d.type].name} mengamuk!`);
    if (ev === 'dizzy') { play('pening'); view.shake = 5; view.burst(d.x, d.y, '#857a72', 16, 2); view.text(d.x, d.y, 'Pening!', '#ffd34d', 30); }
    if (ev === 'spit') play('spit');
    if (ev === 'amaran') { play(balance.enemies[d.type].serang.bunyi); duck(0.4, 0.5); } // haiwan liar: amaran berbentuk di tanah + satu bunyi
    if (ev === 'liarSerang' && d.type === 'bara_ukir') { play('letup'); view.shake = 3; view.ring(d.x, d.y, balance.enemies.bara_ukir.serang.radius, '#fc9650', 0.35); view.burst(d.x, d.y, '#fc9650', 14, 3); view.burst(d.x, d.y, '#ffe481', 6, 2); }
    // Si Bertopeng (Bab 4): siulan bila lorong dikunci, percikan bila dipukul, kiraan elak, kait tersangkut pada palang
    if (ev === 'siul') { play('siul'); duck(0.5, 0.4); }
    if (ev === 'percik') { play('percik'); view.burst(d.x + d.face[0] * 6, d.y + d.face[1] * 6, '#ffe481', 6, 4); view.text(d.x, d.y, 'Tertepis', '#cfe6f2', 34); }
    if (ev === 'elak') view.text(p.x, p.y, `Elak ${d.n}/${d.of}`, '#ffd34d', 36);
    if (ev === 'sangkut') { play('patah'); view.shake = 4; view.burst(d.x, d.y, '#ebaf2c', 12, 3); view.burst(d.x, d.y, '#dcc8b2', 8, 2); }
    if (ev === 'lolos') { play('pintu'); view.burst(d.x, d.y, '#7bd9cb', 10, 2); }
    if (ev === 'kaitAdegan') { p.moving = false; adegan.mula('palang', { focus: d, onDone: () => game.mulaKait() }); play('talk'); }
    if (ev === 'salahSusun') play('no');
    // Bab 5: palang gua (takuk naik setiap E), Belut Gergasi (riak, sambar, terdampar, timbul, selam)
    if (ev === 'tuil') { play(d.n === d.mahu ? 'palang' : 'tuil'); view.text(d.x, d.y - 14, `Aras ${d.n} / Tanda ${d.mahu}`, d.n === d.mahu ? '#ffd34d' : '#fff3d6', 30); if (d.n !== d.mahu) ui.toast(`Aras ${d.n} / Tanda ${d.mahu}`); }
    if (ev === 'riak') { play('riak'); duck(0.5, 0.6); }
    if (ev === 'riakKunci') play('desis');
    if (ev === 'sambar') { play('sambar'); view.burst(d.x, d.y, '#609ca6', 10, 2); }
    if (ev === 'terdampar') { play('debur'); view.shake = 4; view.burst(d.ke.x, d.ke.y, '#fff3d6', 14, 3); view.burst(d.ke.x, d.ke.y, '#609ca6', 10, 2); view.text(d.ke.x, d.ke.y, 'Terdampar!', '#ffd34d', 34); }
    if (ev === 'selam') { play('selam'); view.burst(d.x, d.y, '#609ca6', 8, 1); }
    if (ev === 'liarSerang' && d.type === 'beruang_liar') { play('hentak'); view.shake = 4; view.burst(d.x + d.face[0] * 20, d.y + d.face[1] * 20, '#857a72', 12, 2); }
    if (ev === 'bahan') { play('bahan'); view.burst(d.x, d.y, '#fff3d6', 8); ui.toast(`Dapat ${items[d.id].name}${d.n > 1 ? ` ×${d.n}` : ''} (Beg → Bahan)`); }
    if (ev === 'petunjuk') { play('petunjuk'); sting('petunjuk'); ui.toast('Petunjuk baharu'); persist(); }
    if (ev === 'splat') view.burst(d.x, d.y, '#9be04a', 5, 8);
    if (ev === 'collect') { play('teratai'); view.burst(d.x, d.y, '#fae4b9', 14); ui.toast('Dapat teratai'); }
    if (ev === 'exitLocked') play('kunci');
    if (ev === 'exitLocked') ui.toast(d?.kunci || 'Jalan ini belum boleh dilalui.');
    if (ev === 'jumpa') { ui.toast(`${d.zon ? d.nama : game.map.hari ? `${game.map.name} · Hari ${game.map.hari}` : game.map.name} · peta dikemas kini (M)`); persist(); }
    if (ev === 'map') { pakaian.forget(); kualiti.tenang(); scene(); play('pagar'); if (game.map.name) ui.toast(game.map.hari ? `${game.map.name} · Hari ${game.map.hari}` : game.map.name); song(kredit.on ? 'kredit' : lagu()); persist(); }
    if (ev === 'tired') { play('no'); view.text(p.x, p.y, 'Penat', '#9fd4ea', 32); }
    if (ev === 'locked') { play('no'); ui.toast(`${d.name}: belajar daripada ${ui.guruName(d)}`); }
    if (ev === 'guru') ui.openPanel('guru', d);
    if (ev === 'busy') { play('no'); ui.toast('Selesaikan pertarungan dahulu'); }
    if (ev === 'latihan') { ui.closePanel(); ui.toast(skills.find((s) => s.id === d.id).cuba); persist(); }
    if (ev === 'latihanUlang') ui.toast('Belum kena semua. Cuba lagi.');
    if (ev === 'latihanKeluar') ui.toast('Latihan ditangguh. Cakap dengan guru untuk sambung.');
    if (ev === 'learn') { const i = p.slot.indexOf(d.id); play('ilmu'); view.text(p.x, p.y, d.name, '#ffd34d', 36); view.burst(p.x, p.y, '#ffd34d', 24); ui.toast(i >= 0 ? `Ilmu baru: ${d.name} (kekunci ${i + 1})` : `Ilmu baru: ${d.name}. Pasang di Beg → Ilmu (tekan I)`); persist(); }
    if (ev === 'latihanKurang') ui.toast(`Syarat ${d.name} tak cukup lagi. Tiada bahan atau syiling ditolak.`);
    if (ev === 'slot') { play('pickup'); persist(); }
    if (ev === 'tetikusKosong') { play('no'); ui.toast('Klik kanan belum ada ilmu. Pasang di Beg → Ilmu (tekan I)'); }
    if (ev === 'serong') { view.ring(d.x, d.y, d.r, '#e0cb8e', 0.22); view.burst(d.x, d.y, '#c47d38', 6, 1); }
    if (ev === 'patuk') view.burst(d.x, d.y, '#c5bc59', 5, 6);
    if (ev === 'tepis') { play('tangkis'); view.shake = 3; view.ring(d.x, d.y, d.r, '#ffd34d', 0.3); view.text(p.x, p.y, 'Tepis!', '#ffd34d', 34); }
    if (ev === 'paut') { view.ring(d.x, d.y, d.r, '#6e8c44', 0.5); view.ring(d.x, d.y, d.r - 5, '#e2ac54', 0.4); }
    if (ev === 'train') { play('quest'); persist(); }
    if (ev === 'pickup' && d.type !== 'coin') ui.toast(`Dapat ${items[d.type].name}${items[d.type].slot ? '. Tekan I untuk pakai' : ''}`);
    if (ev === 'use') { play('heal'); view.text(p.x, p.y, d.heal ? `+${d.heal}` : 'Segar!', '#8ff0a0', 32); }
    if (ev === 'equip') { play('talk'); dress(); persist(); }
    if (ev === 'buy') { play('beli'); persist(); }
    if (ev === 'shop') ui.openPanel('shop', d);
    if (ev === 'sold') { play('syiling'); ui.toast(d.resit); persist(); } // tolak stok, tambah wang dan simpan dalam transaksi yang sama
    if (ev === 'makan') { play('makan'); view.text(p.x, p.y, d.f.heal ? `+${d.f.heal}` : 'Kenyang!', '#8ff0a0', 32); persist(); }
    if (ev === 'makanTamat') { ui.toast(`Kesan ${d.name} tamat`); persist(); }
    if (ev === 'bunyi' && !ui.busy) play(d);
    if (ev === 'quest') { // selepas dialog tutup: petunjuk baharu, kemudian ganjaran sebenar
      if (d?.step.type === 'aktifkan') { if (!d.step.senyap) play('pintu'); view.burst(p.x + p.face[0] * 14, p.y + p.face[1] * 14, '#7bd9cb', 10, 2); }
      if (d?.done && (d.step.type === 'kill' || d.step.type === 'bertahan') && d.step.lines && !ui.dialog) { game.player.moving = false; ui.open({ name: '', lines: d.step.lines, after: d.step.papar ? () => ui.toast(d.step.papar) : null }); } // contoh sekam_jatuh: narasi selepas tumbang
      if (d?.done) {
        if (d.finished) sting('misi'); else play('quest'); // misi selesai: detik muzik
        const msg = [d.clues?.length && clueToast(d.clues), d.reward?.item && `Dapat ${items[d.reward.item].name}`, d.reward?.gold && `+${d.reward.gold} syiling`];
        const next = game.misi.main?.misi; // tamat Bab 2: tajuk bab seterusnya; bab terakhir yang dipasang: penamat sementara
        msg.push(d.step.id === 'tamat' ? (next ? next.bab : ui.endText()) : d.finished?.jenis === 'utama' && !next ? ui.endText() : d.finished ? `Misi selesai: ${d.finished.tajuk}` : !msg.some(Boolean) && 'Quest dikemas kini');
        if (d.step.id !== 'tamat' && d.finished?.jenis === 'utama' && next) msg.push(next.bab); // bab seterusnya sudah dipasang: tajuknya
        ui.toasts(msg);
      }
      persist();
    }
    if (ev === 'pin') persist();
    if (ev === 'salin') { play('quest'); ui.toast('Salinan bukti disimpan'); persist(); }
    if (ev === 'lingkar') play('beras');
    if (ev === 'denyut') { play('denyut'); view.shake = 6; view.ring(d.e.x, d.e.y, 120, '#ffe481', 0.45); view.burst(d.e.x, d.e.y, '#ebaf2c', 24, 3); if (!d.kena) view.text(p.x, p.y, 'Terlindung', '#fff3d6', 32); view.text(d.e.x, d.e.y, 'Lemah!', '#ffd34d', 40); }
    if (ev === 'die') { play('pengsan'); sting('pengsan'); ui.toast(d.lost ? `Kau pengsan. Hilang ${d.lost} syiling.` : 'Kau pengsan. Orang kampung bawa balik.'); view.cam.x = p.x; view.cam.y = p.y; persist(); }
    if (ev === 'die' && d.pilih) { // Bab 6: sambung di kaki jambatan tanpa ulang pengakuan, atau pulang membeli bekal
      const A = game.map.arena, S = game.worlds.kampung.map.spawn; p.moving = false;
      ui.open({ name: '', lines: ['Kau pengsan di dasar perigi. Air masih belum naik.'], choice: [
        { label: 'Cuba lagi', pick: () => { Object.assign(p, { x: A.kaki[0], y: A.kaki[1], face: [0, -1] }); view.cam.x = p.x; view.cam.y = p.y; return null; } },
        { label: 'Pulang', pick: () => { game.enter('kampung', S.x, S.y); return null; }, back: true }] });
    }
    // Bab 6: penahan berurai, Waris Tambang (kait, tarik, hentak, tiga tiang, cap), kemenangan
    if (ev === 'urai') { play(d.n < d.of ? 'urai' : 'putus'); view.text(d.x, d.y - 12, `Serat ${d.n}/${d.of}`, d.n < d.of ? '#fff3d6' : '#ffd34d', 30); view.burst(d.x, d.y, '#e2ac54', 5, 6); }
    if (ev === 'warisMula') { play('logam'); duck(0.5, 0.6); }
    if (ev === 'warisBalik') ui.toast('Dia kembali ke batu. Masuk semula ke dasar perigi bila sedia.');
    if (ev === 'tarik') { play('tarik'); view.text(p.x, p.y, 'Ditarik!', '#cfe6f2', 32); }
    if (ev === 'angkat') { play('desir'); duck(0.4, 0.5); }
    if (ev === 'dentum') { play('dentum'); view.shake = 7; view.ring(d.x, d.y, balance.enemies.waris_tambang.waris.hentak, '#e0c4f4', 0.4); view.burst(d.x, d.y, '#a3958a', 22, 2); }
    if (ev === 'babak') { play('logam'); game.player.moving = false; ui.open({ name: '', lines: story.adegan.tiang }); }
    if (ev === 'garisKunci') play('desis');
    if (ev === 'derap') play('derap');
    if (ev === 'terkam') { play('terkam'); view.burst(d.x, d.y, '#dcc8b2', 8, 1); }
    if (ev === 'tiangPatah') { play('runtuh'); play('patah'); view.shake = 6; view.burst(d.x, d.y, '#a3958a', 22, 3); view.burst(d.x, d.y, '#e2ac54', 8, 4); view.text(d.x, d.y, 'Simpul putus!', '#ffd34d', 40); }
    if (ev === 'petua') ui.toast(d);
    if (ev === 'capNaik') { play('logam'); duck(0.5, 0.5); }
    if (ev === 'capRetak') { play('retak_logam'); view.shake = 3; view.burst(d.e.x, d.e.y, '#ebaf2c', 10, 18); view.ring(d.e.x, d.e.y, 26, '#ffd34d', 0.3); } // kiraan pada pip bos (tanpa teks terapung)
    if (ev === 'capTurun') { play('no'); ui.toast('Cap diturunkan. Elak hentakan, dia akan angkat semula.'); }
    if (ev === 'capPecah') { play('pecah'); combat(false); sting('menang'); view.shake = 8; view.burst(d.x, d.y, '#73ffe4', 30, 20); view.burst(d.x, d.y, '#ffe481', 24, 16); view.ring(d.x, d.y, 60, '#73ffe4', 0.6); }
  }
  function scene() { // tukar peta: kamera terus ke hero, skrin pudar masuk
    view.setMap(game.map); view.cam.x = game.player.x; view.cam.y = game.player.y;
    $('fade').getAnimations().forEach((a) => a.cancel()); $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 500);
  }
  ui.onTalk = () => play('talk');
  // klik butang menu, tetapan dan panel (bukan butang sentuh/ilmu HUD, yang sudah berbunyi melalui aksi)
  addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.closest('#touch, #skills')) play('klik'); }, true);

  // langkah kaki ikut kitaran jalan hero (dua langkah setiap pusingan p.walk) dan jubin di bawahnya
  let jejak = 0;
  function kaki() {
    const p = game.player, n = Math.floor(p.walk / Math.PI);
    if (n !== jejak && p.moving) { const T = game.map.tile; langkah(game.map.ground[Math.floor(p.y / T)]?.[Math.floor(p.x / T)]); }
    jejak = n;
  }
  // suasana: Kampung siang, Paya senja, Sarang Buaya (tanah sarang di selatan paya), Bendang dan Jelapang (Bab 3), Balai Lama (Bab 4)
  // Balai Lama: api sehingga pam ditarik. Jeti Lama: tali tambatan tegang berkeriut sehingga putus, kemudian titisan; gua dan kolam bergema
  // Perut Bukit: titisan gua dan air di balik pintu; dasar perigi: gema air dari atas. Jeti asing (selepas kredit): jeti.
  const kawasan = () => { const k = game.kawasan; return game.mapId === 'balai' ? (game.misi.done('pam_air') ? 'balai' : 'balai_api') : k === 'jeti' ? (game.misi.done('sampan_lepas') ? 'jeti' : 'jeti_tali') : k === 'kolam' ? 'gua' : game.mapId === 'asing' ? 'jeti' : k; };
  const peta = new Peta(game, $('peta'), $('petacv'), $('petaket'));
  $('petatutup').onclick = (e) => { e.stopPropagation(); peta.close(); };

  let hudT = 0, musikT = 0;
  function tick(dt) {
    if (setting && input.hit('Escape', 'KeyO')) closeSettings();
    else if (setting) { /* permainan berhenti semasa tetapan dibuka */ }
    else if (peta.on) { if (input.hit('KeyM', 'Escape')) peta.close(); peta.draw(dt); } // skrin peta: permainan berhenti
    else if (kredit.on) { kredit.update(dt); if (input.hit('Escape', 'Enter', 'Space', 'KeyE')) kredit.tamat(); } // kredit: permainan berhenti
    else if (intro) {
      intro.update(dt);
      if (input.hit('Escape', 'Enter', 'Space', 'KeyE')) intro.skip();
      drawIntro();
      if (intro.done) endIntro();
    } else if (playing) {
      if (input.hit('KeyO')) openSettings();
      if (view.talk && !ui.dialog) view.talk = null; // dialog tamat: NPC kembali kepada arah sebenar
      const locked = (!!ui.dialog && !!game.map.siang) || !!ui.panel; // beg dibuka: kamera dunia tidak berpusing
      if (!locked && input.hit('KeyQ')) target -= Math.PI / 4;
      if (!locked && input.hit('KeyR')) target += Math.PI / 4;
      if (input.hit('KeyM') && !ui.dialog && !ui.panel && !adegan.on) peta.open();
      if (!adegan.on && !ui.dialog && !ui.panel) { // Bab 6: penutup tertunda (muat semula) dan adegan tuil selepas cap pecah
        const pen = game.misi.penutup, ms = game.misi.main?.step;
        if (pen === 'kredit') mulaKredit();
        else if (pen === 'pasca') mulaPasca();
        else if (ms?.id === 'perigi_pulang') { game.player.moving = false; adegan.start(ms); play('talk'); }
      }
      if (talking !== !!ui.dialog) { talking = !!ui.dialog; duck(talking ? (adegan.on ? 0.3 : 0.55) : 1); } // dialog mudah dibaca; adegan lebih senyap
      combat(game.bossNear ? 2 : game.fighting ? 1 : 0); // lapis tempur: musuh memburu, lebih penuh bila bos
      if ((musikT -= dt) <= 0) { musikT = 0.5; song(lagu()); } // tukar lagu bila masuk atau keluar jelapang dan sarang
      if (adegan.on && input.hit('Escape')) adegan.finish(); // Langkau
      else if (ui.choosing) { // menu Urusan
        if (input.hit('KeyS', 'ArrowDown', 'KeyD', 'ArrowRight')) ui.choiceMove(1);
        else if (input.hit('KeyW', 'ArrowUp', 'KeyA', 'ArrowLeft')) ui.choiceMove(-1);
        else if (input.hit('KeyE', 'Space', 'Enter')) ui.pick(ui.choiceIndex());
        else if (input.hit('Escape')) ui.pick(ui.dialog.choice.length - 1);
      } else if (ui.dialog) {
        if (input.hit('KeyE', 'Space', 'Enter')) ui.next();
      } else if (adegan.on) { /* adegan tanpa dialog (selepas kredit): tiada kawalan */
      } else if (ui.panel) {
        if (ui.key(input)) { /* kedai: tab Jual, kuantiti dan pengesahan */ }
        else if (input.hit('KeyI', 'Escape') || (ui.panel === 'jurnal' && input.hit('KeyL'))) ui.closePanel();
        else if (input.hit('KeyA', 'ArrowLeft')) ui.tabMove(-1);
        else if (input.hit('KeyD', 'ArrowRight')) ui.tabMove(1);
        else if (input.hit('KeyQ')) ui.rotate(-1);
        else if (input.hit('KeyR')) ui.rotate(1);
        else if (input.hit('KeyE') && document.activeElement?.closest('#panel')) document.activeElement.click();
        else if (input.hit('KeyS', 'ArrowDown')) ui.focusMove(1);
        else if (input.hit('KeyW', 'ArrowUp')) ui.focusMove(-1);
      } else if (input.hit('KeyI')) {
        game.player.moving = false; ui.openPanel('bag');
      } else if (input.hit('KeyL')) {
        game.player.moving = false; ui.openPanel('jurnal');
      } else {
        if (input.hit('Digit4') && !game.quickHeal()) { play('no'); ui.toast(game.healCount ? 'Darah dah penuh' : 'Kuih dan ubat dah habis'); }
        if (input.hit('Tab') && game.kampung) game.kampung.lagi(); // tukar sasaran bila banyak berdekatan
        const near = game.nearby(), d = input.hit('KeyE', 'Enter') && game.interact();
        if (d?.adegan) { game.player.moving = false; adegan.start(d.step); play('talk'); }
        else if (d) {
          if (game.map.siang && near.kind === 'npc') view.talk = near.o; // kamera kekal pada sudut Q/R pemain; NPC sahaja menoleh (render npcTurn)
          game.player.moving = false; ui.open(d); play(near?.kind !== 'chest' ? 'talk' : d.name === 'Peti Lama' ? 'peti' : 'kunci');
        } else { game.update(dt, input.world(view.cam.a)); kaki(); }
      }
      if ((saveT += dt) > 10) { saveT = 0; persist(); }
    } else { game.time += dt; target += dt * 0.12; }
    input.flush();
    view.cam.a += (target - view.cam.a) * (1 - Math.exp(-9 * dt));
    if (Math.abs(target - view.cam.a) < 0.002) view.cam.a = target;
    const f = 1 - Math.exp(-8 * dt), fo = view.focus || game.player; view.cam.x += (fo.x - view.cam.x) * f; view.cam.y += (fo.y - view.cam.y) * f;
    suasana(intro ? null : kawasan()); duckSuasana(adegan.on ? 0.45 : 1);
    insets.update(dt); adegan.update(dt);
    view.update(dt); view.draw(game); insets.draw(view); bakeNext(playing ? 3 : 6); // skrin tajuk: lebih masa membakar sudut
    kualiti.pantau(playing && !setting && !peta.on); // Auto: turun ke Rendah bila FPS rendah
    if (playing) { ui.hud(); if ((hudT -= dt) <= 0) { hudT = 0.4; view.hud = [...document.querySelectorAll('.stats, .quest, #skills, #skills button, .corner, #touch button')].map((e) => layar.kotak(e)); } }
  }

  function mute() { const m = toggleMute(); $('mute').textContent = m ? 'Bunyi: tutup' : 'Bunyi: buka'; }
  $('mute').textContent = isMuted() ? 'Bunyi: tutup' : 'Bunyi: buka'; $('mute').onclick = (e) => { unlock(); mute(); e.target.blur(); };

  // ---- tetapan bunyi: muzik dan kesan bunyi berasingan, disimpan dalam localStorage ----
  let setting = false;
  for (const k of ['muzik', 'sfx', 'suasana']) {
    const r = $(`v${k}`), show = () => { $(`o${k}`).textContent = `${r.value}%`; };
    r.value = Math.round(volume()[k] * 100); show();
    r.oninput = () => { unlock(); setVolume(k, r.value / 100); show(); if (k === 'sfx') play('talk'); };
  }
  function openSettings() { setting = true; game.player.moving = false; $('tetapan').hidden = false; $('vmuzik').focus(); }
  function closeSettings() { setting = false; $('tetapan').hidden = true; document.activeElement?.blur(); }
  // skrin sentuh: getar butang dan skrin penuh (kunci landskap bila disokong)
  const sentuhTeks = () => { $('getar').textContent = `Getar: ${getar.on ? 'buka' : 'tutup'}`; $('penuh').textContent = document.fullscreenElement ? 'Keluar skrin penuh' : 'Skrin penuh'; };
  $('getar').onclick = () => { getar.on = !getar.on; getar.pendek(20); sentuhTeks(); };
  $('penuh').onclick = async () => { await skrinPenuh(!document.fullscreenElement); sentuhTeks(); };
  $('penuh').hidden = !document.fullscreenEnabled; addEventListener('fullscreenchange', sentuhTeks); sentuhTeks();
  pasangKualiti({ view, toast: (t) => ui.toast(t) });
  $('ttutup').onclick = closeSettings; $('opentetapan').onclick = (e) => { e.target.blur(); openSettings(); }; $('ttajuk').onclick = () => { unlock(); openSettings(); };

  // ---- pembukaan ----
  function drawIntro() {
    const c = $('introcv'), W = view.low.width, H = view.low.height, k = view.scale / view.dpr;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = `${W * k}px`; c.style.height = `${H * k}px`; }
    intro.draw(c.getContext('2d'), W, H); c.style.opacity = intro.cover; $('intro').style.background = `rgba(13,10,18,${intro.cover})`;
    const tx = intro.text, s = $('sari');
    if (s.dataset.i !== String(intro.line)) { s.dataset.i = intro.line; s.textContent = tx ? tx[1] : ''; s.classList.toggle('atuk', !!tx?.[2]); s.getAnimations().forEach((a) => a.cancel()); s.animate([{ opacity: 0 }, { opacity: 1 }], 600); }
  }
  function endIntro() { // langkau atau tamat biasa: keadaan misi yang sama (main baharu, jumpa Tok)
    intro = null; $('intro').hidden = true; input.keys.clear(); input.held = false;
    song(lagu()); enterPlay();
  }
  $('langkau').onpointerdown = (e) => { e.preventDefault(); intro?.skip(); };

  function start(saved) {
    unlock(); if (layar.sentuh) skrinPenuh(); // telefon: skrin penuh + kunci landskap (dipanggil dalam klik Sambung/Main baru)
    if (!saved || !game.load(saved)) game.reset(); dress(); persist(); // simpanan lama terus ditulis semula dalam versi baharu
    target = Math.round(view.cam.a / (Math.PI / 4)) * (Math.PI / 4); if (!saved) target = Math.round(target / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 4; // permainan baharu bermula serong
    view.talk = null; scene(); $('title').hidden = true; document.activeElement?.blur();
    if (!saved) { // main baharu: pembukaan dahulu, kamera sudah pada sudut serong Simpang Perigi
      view.cam.a = target; intro = new Intro(stacks, play); $('intro').hidden = false; $('sari').dataset.i = ''; song('pembukaan'); drawIntro(); return;
    }
    song(lagu()); enterPlay();
    if (game.ringkasan?.length) ui.toasts(['Jurnal dikemas kini', clueToast(game.ringkasan)]); // simpanan lama: ringkasan bukti tanpa ulang adegan
  }
  function enterPlay() { playing = true; $('hud').hidden = false; }
  view.cam.x = game.player.x; view.cam.y = game.player.y;
  const old = store.get(), saved = Game.canLoad(old) ? old : null;
  song('tema'); // dimainkan selepas interaksi pertama
  const first = () => { unlock(); removeEventListener('pointerdown', first); removeEventListener('keydown', first); };
  addEventListener('pointerdown', first); addEventListener('keydown', first);
  $('loading').hidden = true; $('menu').hidden = false; $('continue').hidden = !saved;
  $('continue').onclick = () => start(store.get());
  $('new').onclick = () => { if (!saved || confirm('Mula semula? Simpanan lama akan dipadam.')) start(null); };
  addEventListener('resize', () => view.resize());
  addEventListener('pagehide', () => { if (playing) persist(); });

  let last = performance.now();
  requestAnimationFrame(function loop(now) { tick(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now; requestAnimationFrame(loop); });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__rpg = { game, view, input, ui, tick, pakaian, dress, stacks, adegan, insets, peta, kredit, get intro() { return intro; }, get playing() { return playing; }, kualiti(p) { if (p) kualiti.pilih(p); return kualiti.aktif; }, mula() { start(null); endIntro(); }, audio: state }; // untuk ujian tempatan
}
boot().catch((e) => { console.error(e); $('loading').textContent = `Gagal muat game: ${e.message}`; });
