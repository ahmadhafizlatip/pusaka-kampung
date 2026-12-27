// Panel kedai dengan tab Beli dan Jual, serta "Makan sekarang" di gerai. Logik peraturan dalam kampung.js.
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ikon hidangan: piksel kecil dilukis terus (tiada stack untuk makanan yang dimakan di gerai)
const HIDANG = {
  ketayap: [['#428838', 2, 6, 12, 5], ['#70ac34', 2, 6, 12, 2], ['#fae4b9', 12, 7, 2, 3]],
  lapis: [['#f08caa', 3, 4, 10, 2], ['#fae4b9', 3, 6, 10, 2], ['#f08caa', 3, 8, 10, 2], ['#fae4b9', 3, 10, 10, 2]],
  onde: [['#428838', 3, 6, 4, 4], ['#428838', 9, 6, 4, 4], ['#70ac34', 6, 3, 4, 4], ['#fff3d6', 4, 6, 1, 1], ['#fff3d6', 10, 6, 1, 1], ['#fff3d6', 7, 3, 1, 1]],
  nasi_telur: [['#428838', 2, 9, 12, 4], ['#fff3d6', 4, 5, 8, 5], ['#ebaf2c', 7, 6, 3, 3], ['#d83336', 11, 8, 2, 2]],
  nasi_ayam: [['#428838', 2, 9, 12, 4], ['#fff3d6', 4, 5, 6, 5], ['#c75c41', 9, 4, 5, 5], ['#d83336', 3, 8, 2, 2]],
  nasi_kacang: [['#428838', 2, 9, 12, 4], ['#fff3d6', 4, 5, 8, 5], ['#a76218', 5, 4, 2, 2], ['#a76218', 9, 5, 2, 2], ['#d83336', 11, 8, 2, 2]],
};
export function ikonMakan(id, size = 24) {
  const c = el('canvas', 'icon'); c.width = c.height = 16; const g = c.getContext('2d');
  g.fillStyle = '#302023'; g.fillRect(1, 12, 14, 3); g.fillStyle = '#cfc4da'; g.fillRect(2, 12, 12, 2); // piring
  for (const [col, x, y, w, h] of HIDANG[id] || []) { g.fillStyle = col; g.fillRect(x, y, w, h); }
  c.style.width = c.style.height = `${size * 2}px`;
  return c;
}
// ikon mangkuk untuk HUD
export function ikonMangkuk() {
  const c = el('canvas', 'mangkuk'); c.width = 10; c.height = 8; const g = c.getContext('2d');
  g.fillStyle = '#fae4b9'; g.fillRect(2, 0, 6, 2); g.fillStyle = '#302023'; g.fillRect(0, 2, 10, 1); g.fillStyle = '#ebaf2c'; g.fillRect(1, 3, 8, 2); g.fillStyle = '#a76218'; g.fillRect(2, 5, 6, 2); g.fillRect(3, 7, 4, 1);
  return c;
}
// barang tanpa sprite (bahan haiwan sebelum cabang raksasa-guru digabung): ikon bungkusan ringkas
function ikonBarang(ui, id) {
  if (ui.stacks[id]) return ui.icon(id);
  const c = el('canvas', 'icon'), g = c.getContext('2d'); c.width = c.height = 16;
  const col = { taring_anjing: '#fff3d6', bulu_beruang: '#4c444c', kulit_ular: '#a3958a' }[id] || '#cfc4da';
  g.fillStyle = '#302023'; g.fillRect(4, 3, 8, 11); g.fillStyle = col; g.fillRect(5, 4, 6, 9); g.fillStyle = '#302023'; g.fillRect(7, 6, 2, 5);
  return c;
}
const kunci = () => { const s = el('span', 'kunci', ''); s.setAttribute('aria-label', 'Terkunci'); return s; };

export class Kedai {
  constructor(ui) { Object.assign(this, { ui, sel: null, qty: 1, sahkan: null, sibuk: false, pesan: '', buka: false }); }
  get game() { return this.ui.game; }
  get K() { return this.game.kampung; }
  get keeper() { return this.ui.keeper; }
  get bolehJual() { return !!this.K?.d.jual[this.keeper?.id]; }

  get tab() { return this.ui.tab; }
  open() { Object.assign(this, { sel: null, qty: 1, sahkan: null, sibuk: false, pesan: '', buka: false }); this.nonce = this.K?.nonce; }

  pindah(id) {
    this.ui.tab = id; this.sahkan = null; this.buka = false; this.qty = 1;
    if (id === 'jual') {
      const list = this.K.senarai(this.keeper.id);
      this.sel = list.find((s) => !s.reason)?.id || list[0]?.id || null;
      if (!list.some((s) => !s.reason)) this.pesan = this.K.d.suara[this.keeper.id]?.tiada || '';
    }
    this.ui.render();
    if (id === 'beli') this.ui.buttons().find((b) => !b.disabled && !b.classList.contains('tab'))?.focus(); else $('items').focus();
  }

  // dipanggil oleh UI.render() untuk panel 'shop'; pulangkan senarai elemen
  render(out) {
    const { game } = this, p = game.player;
    $('pstats').textContent = `${p.gold} syiling   Serangan ${game.atk}   Darah ${Math.max(0, p.hp)}/${game.maxHp}${this.pesan ? `\n${this.keeper.name}: “${this.pesan}”` : ''}`;
    if (this.tab === 'jual' && this.bolehJual) out.push(this.jualView());
    else this.beliView(out);
    if (this.sahkan) out.push(this.sahkanView());
  }

  beliView(out) {
    const { game, ui, K } = this, p = game.player, k = this.keeper;
    if (k.asah) { const c = game.shopCost; out.push(ui.row(ui.icon(p.equip.senjata || p.equip.weapon), 'Asah senjata', 'Kekal walaupun tukar senjata.', `Serangan +${game.bal.shop.atk}`, `${c} syiling`, () => game.buy('asah'), p.gold < c)); }
    for (const id of game.goods ? game.goods(k) : k.goods || []) {
      const it = game.items[id], have = it.slot && p.bag[id];
      out.push(ui.row(ui.icon(id), it.name + (!it.slot && p.bag[id] ? ` (ada ${p.bag[id]})` : ''), it.desc, ui.effects(it), have ? 'Dah ada' : `${it.price} syiling`, () => game.buy(id, k), have || p.gold < it.price));
    }
    for (const id of (K && k.makan) || []) {
      const f = K.d.makan[id], pv = K.preview(id), st = K.bolehMakan(k, id);
      const label = st === 'aktif' ? `Masih berkesan (${Math.ceil(K.makan.t)} s)` : st === 'sia' ? 'Tiada manfaat' : `Makan sekarang · ${f.price} syiling`;
      const r = ui.row(ikonMakan(id), f.name, `${f.desc} Dimakan di gerai, tiada stok beg.`, pv.teks, label, () => this.makan(id), st !== 'ok');
      r.classList.add('hidang'); out.push(r);
    }
  }
  makan(id) {
    const { K } = this, lama = K.makan;
    if (lama && lama.id !== id) {
      this.sahkan = { teks: `Ganti kesan ${lama.name} yang berbaki ${Math.ceil(lama.t)} s?`, ya: 'Ganti', buat: () => K.makanSekarang(this.keeper, id) };
      return;
    }
    K.makanSekarang(this.keeper, id);
  }

  // ---- tab Jual: kiri senarai, kanan butiran, bawah Jual N dan Batal ----
  jualView() {
    const { K, game } = this, shop = this.keeper.id, list = K.senarai(shop), wrap = el('div', `jual${this.buka ? ' buka' : ''}`), left = el('div', 'senarai');
    left.setAttribute('role', 'listbox'); left.setAttribute('aria-label', 'Barang dalam beg');
    if (!list.some((s) => !s.reason)) left.append(el('p', 'empty', 'Tiada barang yang boleh dijual di sini.'));
    for (const s of list) {
      const it = game.items[s.id], r = el('div', `pilih${s.id === this.sel ? ' on' : ''}${s.reason ? ' kunci-on' : ''}`);
      r.setAttribute('role', 'option'); r.setAttribute('aria-selected', s.id === this.sel); r.dataset.id = s.id;
      r.append(ikonBarang(this.ui, s.id), el('b', '', it.name), s.reason ? kunci() : el('span', 'n', String(s.owned)));
      r.onclick = () => { this.pilih(s.id); this.buka = true; this.ui.render(); };
      left.append(r);
    }
    wrap.append(left, this.butiran(list.find((s) => s.id === this.sel)));
    return wrap;
  }
  butiran(s) {
    const { game } = this, p = game.player, box = el('div', 'butiran');
    if (!s) { box.append(el('p', 'empty', 'Pilih barang untuk dijual.')); return box; }
    const it = game.items[s.id], head = el('div', 'head');
    const t = el('div'); t.append(el('b', '', it.name), el('span', 'note', `Dimiliki: ${s.owned}${s.eq ? ' (1 dipakai)' : ''}`));
    head.append(ikonBarang(this.ui, s.id), t); box.append(head);
    if (s.reason) {
      const r = el('p', 'sebab'); r.append(kunci(), document.createTextNode(` ${s.reason}`)); box.append(r);
      if (s.reason === 'Disimpan untuk guru') box.append(el('span', 'note', `Disimpan untuk guru: ${s.reserve}`));
      box.append(el('span', 'note', it.desc));
    } else {
      if (s.reserve) box.append(el('span', 'note', `Disimpan untuk guru: ${s.reserve}`));
      box.append(el('span', 'note', `Boleh jual: ${s.max}`));
    }
    const q = Math.max(1, Math.min(this.qty, s.max || 1)), kira = el('div', 'kira'), minus = el('button', 'qty', '−'), plus = el('button', 'qty', '+');
    minus.setAttribute('aria-label', 'Kurang satu'); plus.setAttribute('aria-label', 'Tambah satu');
    minus.disabled = !!s.reason || q <= 1; plus.disabled = !!s.reason || q >= s.max;
    minus.onclick = () => this.ubah(-1); plus.onclick = () => this.ubah(1);
    kira.append(minus, el('b', 'q', String(s.reason ? 0 : q)), plus); box.append(kira);
    if (!s.reason) {
      box.append(el('p', 'jumlah', `${q} × ${s.price} = ${q * s.price} syiling`), el('p', 'baki', `Baki ${p.gold} → ${p.gold + q * s.price}`));
    }
    const act = el('div', 'aksi'), jual = el('button', 'ya', s.reason ? 'Jual' : `Jual ${q}`), batal = el('button', '', 'Batal');
    jual.disabled = !!s.reason || this.sibuk; jual.onclick = () => this.cuba();
    batal.onclick = () => this.batal();
    act.append(jual, batal); box.append(act);
    return box;
  }
  pilih(id) { if (id !== this.sel) { this.sel = id; this.qty = 1; } }
  ubah(d) { const s = this.K.status(this.keeper.id, this.sel); this.qty = Math.max(1, Math.min(s.max || 1, this.qty + d)); this.ui.render(); }
  batal() { this.buka = false; this.qty = 1; this.ui.render(); $('items').focus(); }
  // tekan Jual: salinan terakhir pakaian perlu disahkan dahulu (Batal sebagai fokus awal)
  cuba() {
    if (this.sibuk || !this.sel) return;
    const shop = this.keeper.id, s = this.K.status(shop, this.sel), q = Math.max(1, Math.min(this.qty, s.max));
    if (s.reason) return this.segar();
    if (this.K.terakhir(shop, this.sel, q)) {
      const it = this.game.items[this.sel];
      this.sahkan = { teks: `Jual ${it.name} terakhir dengan harga ${q * s.price} syiling?`, ya: 'Jual', buat: () => this.jual(q) };
      return this.ui.render();
    }
    this.jual(q);
  }
  jual(q) {
    this.sibuk = true;
    const r = this.K.jual(this.keeper.id, this.sel, q, this.nonce);
    this.nonce = this.K.nonce; this.sibuk = false; this.qty = 1;
    if (r.ok) this.pesan = this.K.d.suara[this.keeper.id]?.jual || '';
    this.segar();
    return r;
  }
  segar() { this.nonce = this.K.nonce; this.ui.render(); if (this.tab === 'jual') $('items').focus(); } // tanpa pindahan, pilihan kekal

  sahkanView() {
    const box = el('div', 'sahkan'), act = el('div', 'aksi'), ya = el('button', 'ya', this.sahkan.ya), no = el('button', '', 'Batal');
    box.setAttribute('role', 'alertdialog'); box.append(el('p', '', this.sahkan.teks), act); act.append(ya, no);
    ya.onclick = () => { const s = this.sahkan; this.sahkan = null; s.buat(); this.segar(); };
    no.onclick = () => { this.sahkan = null; this.segar(); };
    setTimeout(() => no.focus());
    return box;
  }

  // Papan kekunci. Pulangkan true kalau kekunci digunakan di sini.
  key(input) {
    const a = document.activeElement, native = a?.tagName === 'BUTTON' && $('panel').contains(a);
    if (this.sahkan) {
      if (input.hit('Escape')) { this.sahkan = null; this.segar(); return true; }
      if (input.hit('KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight')) { const b = [...$('panel').querySelectorAll('.sahkan button')]; b[(b.indexOf(a) + 1) % b.length]?.focus(); return true; }
      if (input.hit('KeyE') && native) { a.click(); return true; }
      return input.hit('Enter', 'KeyI', 'Tab', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'); // Enter: butang yang difokus (pelayar)
    }
    if (input.hit('Tab') && this.ui.tabsFor()) { this.ui.tabMove(1); return true; }
    if (this.tab !== 'jual' || !this.bolehJual) return false;
    if (input.hit('Escape') && this.buka) { this.batal(); return true; }
    if (input.hit('Enter') && native) return true;
    const list = this.K.senarai(this.keeper.id), i = list.findIndex((s) => s.id === this.sel);
    if (input.hit('KeyS', 'ArrowDown', 'KeyW', 'ArrowUp') && list.length) {
      const d = input.hit('KeyS', 'ArrowDown') ? 1 : -1;
      this.pilih(list[(i + d + list.length) % list.length].id); this.ui.render();
      $('items').querySelector('.pilih.on')?.scrollIntoView({ block: 'nearest' });
      return true;
    }
    if (input.hit('KeyA', 'ArrowLeft')) { this.ubah(-1); return true; }
    if (input.hit('KeyD', 'ArrowRight')) { this.ubah(1); return true; }
    if (input.hit('KeyE', 'Enter')) { if (native) a.click(); else this.cuba(); return true; }
    return false;
  }
}
