// Adegan titi (bekas_hanyut + ketuk_titi): satu langkah titi_bekas. Salinan visual papan, sampan dan pendayung
// berasingan daripada geometri peta. "Langkau" dan tamat biasa berkongsi finish(): pulihkan keadaan, advance sekali.
// Adegan ringkas (Bab 4, palang): mula(key, { focus, onDone }) baris story.adegan[key], kamera pada `focus`,
// finish() memanggil onDone sekali (contoh memulakan kitaran Si Bertopeng), bukan advance.
const DEG = Math.PI / 180;
const SPOT = { x: 386, y: 441 }; // papan selamat dalam zon titi
const FOCUS = { bekas: { x: 395, y: 442 }, sampan: { x: 408, y: 456 }, jongket: { x: 400, y: 450 }, rata: { x: 396, y: 447 } };

export class Adegan {
  constructor({ game, view, ui, play, onEnd }) { Object.assign(this, { game, view, ui, play, onEnd, on: false, fasa: null, t: 0 }); }

  start(step) {
    if (this.on) return;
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

  // dipanggil oleh UI setiap kali baris berubah
  line(l) {
    if (!this.on || !l?.fasa) return;
    this.fasa = l.fasa; this.view.focus = { ...FOCUS[l.fasa] };
    const p = this.game.player;
    if (l.fasa === 'sampan' && !this.rang) { this.rang = true; this.play('ketuk'); }
    p.pose = l.fasa === 'jongket' ? 'hero_attack' : null; // membongkok
    this.tilt = l.fasa === 'jongket' ? 1 : 0;
  }

  update(dt) { if (this.on) this.t += dt; }

  // salinan visual untuk renderer (tiada perlanggaran)
  props() {
    if (!this.on || !this.step) return [];
    const out = [{ name: this.tilt ? 'titi_jongket' : 'titi_papan', x: 384, y: 441, turn: 0 }];
    if (this.fasa !== 'bekas') {
      const bob = Math.round(Math.sin(this.t * 2.2) * 0.6);
      out.push({ name: 'sampan', x: 426, y: 466 + bob, turn: 90 * DEG }, { name: this.game.npcs.find((n) => n.id === 'awang')?.sprite || 'awang', x: 410, y: 464 + bob, turn: 90 * DEG, z: 2 });
    }
    return out;
  }

  // satu laluan penyelesaian: langkau, tamat biasa atau tekan berulang
  finish() {
    if (!this.on) return;
    const { game, view, ui } = this;
    this.on = false; this.fasa = null;
    if (ui.dialog) ui.close();
    for (const o of this.hidden || []) delete o.hide;
    game.player.pose = null; view.focus = null; view.scene = null;
    document.getElementById('langkauadegan').hidden = true;
    if (this.step) game.advance(this.step.id); // rekod titi_bekas dan dua bukti, simpan sekali melalui peristiwa 'quest'
    else { const f = this.onDone; this.onDone = null; f?.(); }
    this.onEnd?.();
  }
}
