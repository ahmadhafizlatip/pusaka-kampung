// Adegan titi (bekas_hanyut + ketuk_titi): satu langkah titi_bekas. Salinan visual papan, sampan dan pendayung
// berasingan daripada geometri peta. "Langkau" dan tamat biasa berkongsi finish(): pulihkan keadaan, advance sekali.
// Adegan ringkas (Bab 4, palang): mula(key, { focus, onDone }) baris story.adegan[key], kamera pada `focus`,
// finish() memanggil onDone sekali (contoh memulakan kitaran Si Bertopeng), bukan advance.
const DEG = Math.PI / 180;
const SPOT = { x: 386, y: 441 }; // papan selamat dalam zon titi
const FOCUS = { bekas: { x: 395, y: 442 }, sampan: { x: 408, y: 456 }, jongket: { x: 400, y: 450 }, rata: { x: 396, y: 447 } };
// Bab 6 (peta bukit, petak): fokus kamera ikut fasa baris. Kamera hanya beralih; sudut Q/R pemain tidak diubah.
const W = (x) => x * 16 + 8;
const FOKUS6 = { lawan: [24, 8], batu: [24, 10.5], galeri: [24, 3.5], cap: [24, 9], topeng: [25, 3.5], tuil: [13.5, 11], naik: [20, 11], tali: [35.5, 9], selekoh: [36, 7] };
const PERIGI = { x: 237, y: 494 }, SIMPANG = { x: 237, y: 522 }, TOK = { x: 208, y: 457.6 };
const SAMPAN = { x: W(37) + 4, y: W(9) };

export class Adegan {
  constructor({ game, view, ui, play, onEnd, insets }) { Object.assign(this, { game, view, ui, play, onEnd, insets, on: false, fasa: null, t: 0 }); }

  start(step) {
    if (this.on) return;
    if (step.adegan !== 'titi') return this.skrip(step);
    const { game, view, ui } = this, p = game.player;
    Object.assign(this, { on: true, step, fasa: 'bekas', t: 0, tilt: 0, rang: false });
    Object.assign(p, { ...SPOT, face: [1, 0], moving: false, kx: 0, ky: 0, dash: null, attackT: 0, spinT: 0 });
    // sembunyikan NPC dan sampan asal sepanjang adegan
    this.hidden = [...game.npcs.filter((n) => n.id === 'awang'), ...game.objects.filter((o) => o.type === 'sampan')];
    for (const o of this.hidden) o.hide = true;
    view.focus = { ...FOCUS.bekas }; view.scene = this;
    document.getElementById('langkauadegan').hidden = false;
    ui.open({ name: '', lines: game.story.adegan.titi, after: () => this.finish() });
  }

  mula(key, { focus = null, onDone = null } = {}) {
    if (this.on) return;
    const { game, view, ui } = this;
    Object.assign(this, { on: true, step: null, key, onDone, fasa: null, t: 0, hidden: [] });
    Object.assign(game.player, { moving: false, kx: 0, ky: 0, dash: null, attackT: 0, spinT: 0 });
    view.focus = focus ? { x: (focus.x + game.player.x) / 2, y: (focus.y + game.player.y) / 2 } : null;
    document.getElementById('langkauadegan').hidden = false;
    ui.open({ name: '', lines: game.story.adegan[key], after: () => this.finish() });
  }

  // Bab 6: pengakuan (dedah) dan kemenangan (menang: tuil, tali, simpang). Satu dialog; fasa baris menggerakkan kamera
  // dan prop. Langkau dan tamat biasa sama-sama melalui finish(), yang merekod langkah sekali (advance).
  skrip(step) {
    const { game, view, ui } = this, p = game.player;
    Object.assign(this, { on: true, step, key: step.adegan, fasa: null, t: 0, ft: 0, hidden: [] });
    Object.assign(p, { moving: false, kx: 0, ky: 0, dash: null, attackT: 0, spinT: 0 });
    if (this.key === 'menang') {
      if (game.mapId !== 'bukit') game.enter('bukit', W(13) + 4, W(11));
      Object.assign(p, { x: W(13) + 4, y: W(11), face: [-1, 0] }); // tangan pada tuil
      this.hidden = [...game.enemies.filter((e) => game.bal.enemies[e.type].waris), ...game.objects.filter((o) => o.type === 'sampan')];
      for (const o of this.hidden) o.hide = true;
    }
    view.scene = this; view.focus = null;
    document.getElementById('langkauadegan').hidden = false;
    ui.open({ name: '', lines: game.story.adegan[this.key], after: () => this.finish() });
  }
  line6(l) {
    const { game, view } = this;
    if (l?.dedah) game.misi.dedah = true; // nama sebenar pada bingkai ini sahaja (disimpan bila dialog tamat)
    const f = l?.fasa;
    if (!f || f === this.fasa) return;
    this.fasa = f; this.ft = 0;
    if (f === 'tuil') { game.player.pose = 'hero_attack'; this.play('tuil'); }
    if (f === 'simpang') this.keSimpang();
    if (f === 'bayang') view.ring(PERIGI.x, PERIGI.y, 26, '#ffe481', 0.9);
    const F = FOKUS6[f];
    view.focus = F ? { x: W(F[0]), y: W(F[1]) } : f === 'simpang' || f === 'bayang' ? { ...PERIGI } : null;
  }
  // potong ke Simpang Perigi: Mak Kiah menimba, Tok dan Din (prop adegan) di bibir perigi
  keSimpang() {
    const { game } = this, p = game.player;
    for (const o of this.hidden) delete o.hide;
    this.hidden = []; p.pose = null;
    if (game.mapId !== 'kampung') game.enter('kampung', SIMPANG.x, SIMPANG.y);
    Object.assign(p, { ...SIMPANG, face: [0, -1], moving: false });
  }

  // Selepas kredit: jeti asing tanpa dialog. Sampan, papan duduk terbalik, peta dua mata air dan jari menyapu lumpur pada
  // tanda kedua. Tamat atau Langkau: kembali ke Simpang Perigi.
  pasca(onDone) {
    if (this.on) return;
    const { game, view } = this;
    Object.assign(this, { on: true, step: null, key: 'pasca', onDone, fasa: 'pasca', t: 0, ft: 0, hidden: [] });
    game.enter('asing', W(12), W(2));
    Object.assign(game.player, { moving: false, sembunyi: true, face: [0, 1] });
    view.scene = this; view.focus = { x: W(12), y: W(7) };
  }

  // dipanggil oleh UI setiap kali baris berubah
  line(l) {
    if (this.on && (this.key === 'dedah' || this.key === 'menang')) return this.line6(l);
    if (!this.on || !l?.fasa) return;
    this.fasa = l.fasa; this.view.focus = { ...FOCUS[l.fasa] };
    const p = this.game.player;
    if (l.fasa === 'sampan' && !this.rang) { this.rang = true; this.play('ketuk'); }
    p.pose = l.fasa === 'jongket' ? 'hero_attack' : null; // membongkok
    this.tilt = l.fasa === 'jongket' ? 1 : 0;
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt; this.ft += dt;
    if (this.key === 'pasca') { // 0-2 s sampan, 2-7.5 s peta dua mata air, tamat 8.5 s
      this.insets?.set(this.t > 2 && this.t < 7.6 ? 'mata_air' : null);
      if (this.t > 8.5) this.finish();
    }
  }
  // paras air naik setapak demi setapak semasa tuil ditahan (render)
  get air() { return this.key === 'menang' && ['naik', 'tali', 'selekoh'].includes(this.fasa) ? Math.min(4, Math.floor((this.fasa === 'naik' ? this.ft : 9) / 0.6)) : 0; }

  // salinan visual untuk renderer (tiada perlanggaran)
  props() {
    if (this.on && ['dedah', 'menang', 'pasca'].includes(this.key)) return this.props6();
    if (!this.on || !this.step) return [];
    const out = [{ name: this.tilt ? 'titi_jongket' : 'titi_papan', x: 384, y: 441, turn: 0 }];
    if (this.fasa !== 'bekas') {
      const bob = Math.round(Math.sin(this.t * 2.2) * 0.6);
      out.push({ name: 'sampan', x: 426, y: 466 + bob, turn: 90 * DEG }, { name: this.game.npcs.find((n) => n.id === 'awang')?.sprite || 'awang', x: 410, y: 464 + bob, turn: 90 * DEG, z: 2 });
    }
    return out;
  }

  props6() {
    const { game } = this, out = [], k = this.key, f = this.fasa;
    if (k === 'dedah' && game.misi.dedah) out.push({ name: 'topeng_ombak', x: W(25) - 6, y: W(3) - 2, turn: 0.5 });
    if (k === 'menang' && game.mapId === 'bukit') { // sampan menunggu, kemudian meluncur ke salur gua di timur dan membelok
      const u = f === 'selekoh' ? Math.min(1, this.ft / 2.4) : 0, bob = Math.round(Math.sin(this.t * 2.2) * 0.6);
      const x = SAMPAN.x + u * 70, y = SAMPAN.y + bob, turn = (u * 90 * Math.PI) / 180;
      if (u < 1) out.push({ name: 'sampan', x, y, turn }, { name: 'waris_tambang' + (f === 'tali' && this.ft < 0.6 ? '_potong' : ''), x: x - Math.sin(turn) * 4, y: y + Math.cos(turn) * 4, turn: turn + Math.PI, z: 2 });
    }
    if (k === 'menang' && game.mapId === 'kampung') {
      out.push({ name: 'tok', ...TOK, turn: 0.4 }, { name: 'din', x: PERIGI.x + 20, y: PERIGI.y + 14, turn: -0.9 });
      const letak = game.story.adegan.menang.findIndex((l) => l.bunyi === 'jatuh'); // Din meletakkan topeng di bibir perigi
      if ((this.ui.dialog?.i ?? 99) >= letak) out.push({ name: 'topeng_ombak', x: 252, y: 486, turn: 0.5 });
    }
    if (k === 'pasca') out.push({ name: 'waris_tambang_duduk', x: W(12), y: W(8) + 6, turn: Math.PI, z: 2 });
    return out;
  }

  // satu laluan penyelesaian: langkau, tamat biasa atau tekan berulang
  finish() {
    if (!this.on) return;
    const { game, view, ui } = this, key = this.key;
    this.on = false; this.fasa = null;
    if (ui.dialog) ui.close();
    for (const o of this.hidden || []) delete o.hide;
    game.player.pose = null; game.player.sembunyi = false; view.focus = null; view.scene = null;
    document.getElementById('langkauadegan').hidden = true;
    if (key === 'dedah') game.misi.dedah = true; // dilangkau: identiti sama direkod
    if (key === 'menang' && game.mapId !== 'kampung') this.keSimpang(); // dilangkau sebelum simpang
    if (key === 'pasca') { this.insets?.set(null); game.enter('kampung', SIMPANG.x, SIMPANG.y); Object.assign(game.player, { face: [0, -1] }); }
    this.key = null;
    if (this.step) game.advance(this.step.id); // rekod titi_bekas dan dua bukti, simpan sekali melalui peristiwa 'quest'
    else { const f = this.onDone; this.onDone = null; f?.(); }
    this.onEnd?.(key);
  }
}
