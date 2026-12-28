import { SLOTS, STATS } from './game.js';
import { OPEN } from './stacks.js';
import { Kedai, ikonMangkuk } from './kedai.js';
import { KOD } from './kampung.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
const DOLL = { w: 38, h: 41, x: 19, y: 35 }; // kanvas pratonton kelengkapan: saiz dan titik kaki hero (lihat .doll-cv dalam style.css)
const SLOT = { kepala: 'Kepala', baju: 'Baju', pinggang: 'Pinggang', senjata: 'Senjata', azimat: 'Azimat', capal: 'Capal' };
const STAT = { str: ['STR', 'Kekuatan'], agi: ['AGI', 'Ketangkasan'], dex: ['DEX', 'Ketepatan'], vit: ['VIT', 'Ketahanan'], sem: ['SEM', 'Semangat'], tuah: ['TUAH', 'Tuah'] };
const TABS = [['utama', 'Utama'], ['sampingan', 'Sampingan'], ['petunjuk', 'Petunjuk']];
const CLUE = { dilihat: 'Dilihat sendiri', dakwaan: 'Kata saksi', disahkan: 'Bukti disahkan' };
const WHO = { P: 'Pewaris', N: '' }; // P = Pewaris, N = narasi tanpa nama
// satu baris dialog: "teks" (penutur lalai), [penutur, teks, sisipan?] atau { who, teks, sisipan }
export const lineOf = (l, name) => (typeof l === 'string' ? { who: name, text: l } : Array.isArray(l) ? { who: WHO[l[0]] ?? l[0], text: l[1], sisipan: l[2] || null } : { ...l, who: WHO[l.who] ?? l.who, text: l.teks });
// Notifikasi bukti: "Petunjuk baharu" + nama pendek, beberapa serentak digabung
export const clueToast = (cs) => (cs.length === 1 ? `Petunjuk baharu: ${cs[0].tajuk}` : `Petunjuk baharu ×${cs.length}: ${cs.map((c) => c.tajuk).join(' · ')}`);

function skillIcon(id) {
  const c = el('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), dot = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 2, 2); };
  if (id === 'spin') for (let i = 0; i < 30; i++) { const a = i * 0.18; dot(7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, i > 20 ? '#fff' : i > 10 ? '#9fd4ea' : '#4791c2'); }
  if (id === 'dash') { for (let i = 0; i < 12; i++) dot(1 + i, 13 - i, i > 8 ? '#fff' : '#ced8e4'); for (let i = 0; i < 5; i++) { dot(i, 7 - i, '#67c1f0'); dot(6 + i, 14 - i, '#67c1f0'); } }
  if (id === 'wave') for (let i = -8; i <= 8; i++) { const a = i * 0.16; dot(3 + Math.cos(a) * 9, 7 + Math.sin(a) * 7, '#fff6cf'); dot(1 + Math.cos(a) * 7, 7 + Math.sin(a) * 6, '#f08c3c'); }
  if (id === 'serong') { for (let i = 0; i < 6; i++) dot(2 + i, 12 - i * 0.4, '#c47d38'); for (let i = 0; i < 8; i++) dot(7 + i * 0.4, 12 - i * 1.4, i > 5 ? '#fff' : '#ced8e4'); } // langkah sisi, potong naik
  if (id === 'patuk') for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) dot(2 + i * 2, 4 + k * 6 + (i > 3 ? (i - 3) * (k ? -0.5 : 0.5) : 0), i > 3 ? '#fff' : '#c5bc59'); // dua tikaman
  if (id === 'tepis') { for (let i = -5; i <= 5; i++) { const a = i * 0.22; dot(3 + Math.cos(a) * 9, 7 + Math.sin(a) * 9, '#655256'); } for (let i = 0; i < 5; i++) dot(8 + i, 7, '#ffd34d'); } // kipas tepis, balas
  if (id === 'paut') for (let i = 0; i < 24; i++) { const a = i * 0.27; dot(7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, i % 3 ? '#4a6834' : '#e2ac54'); } // gelung serat
  return c;
}

// ikon tetikus kecil (8x11 piksel): badan kertas, butang kanan emas = ilmu klik kanan
export function ikonTetikus() {
  const c = el('canvas'); c.width = 8; c.height = 11; const g = c.getContext('2d');
  const rows = ['.KKKKKK.', 'KPPKGGGK', 'KPPKGGGK', 'KPPKGGGK', 'KKKKKKKK', 'KPPPPPPK', 'KPPPPPPK', 'KPPPPPPK', 'KPPPPPSK', '.KPPPSK.', '..KKKK..'];
  const col = { K: '#1e1828', P: '#f7ecd2', G: '#ffd34d', S: '#cfc4da' };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } }));
  c.className = 'tikus'; return c;
}

export class UI {
  constructor(game, stacks, pakaian) {
    Object.assign(this, { game, stacks, pakaian, dialog: null, panel: null, toastT: 0, queue: [] });
    $('dialog').onclick = (e) => { if (!e.target.closest('#pilihan')) this.next(); };
    $('close').onclick = () => this.closePanel();
    $('potion').prepend(this.icon('kuih', 14));
    $('tetikus').querySelector('kbd').append(ikonTetikus());
    this.kedai = new Kedai(this); $('items').tabIndex = -1;
    $('makan').prepend(ikonMangkuk());
  }

  // kedai: tab Jual, kuantiti dan pengesahan menggunakan papan kekunci sendiri
  key(input) { return this.panel === 'shop' && !!this.game.kampung && this.kedai.key(input); }
  // kesan makanan: kod stat dan baki masa (HUD dan Beg)
  makanTeks(panjang) {
    const m = this.game.kampung?.makan;
    if (!m) return '';
    const st = Object.entries(m.stat).map(([k, v]) => `${KOD[k]} +${v}`).join(' '), t = `${Math.ceil(m.t)} s`;
    return panjang ? `Makan: ${m.name} · ${st} · ${t}` : `${st} · ${t}`;
  }

  guruName(s) { const n = Object.values(this.game.worlds).flatMap((w) => w.npcs).find((x) => x.id === s.guru); return n ? n.name.replace(/^Guru Silat /, '') : 'guru'; }

  get busy() { return !!(this.dialog || this.panel); }

  hud() {
    const { game } = this, p = game.player, q = game.quest, max = game.maxHp, E = game.bal.player.energy;
    $('hpfill').style.width = `${(Math.max(0, p.hp) / max) * 100}%`; $('xpfill').style.width = `${(p.xp / game.xpNeed) * 100}%`; $('enfill').style.width = `${(p.energy / E) * 100}%`;
    set('hptext', `${Math.max(0, p.hp)}/${max}`); set('level', `Tahap ${p.level}`); set('atk', `Serangan ${game.atk}`); set('gold', `${p.gold} syiling`);
    const m = game.misi.tracked?.misi;
    set('qtitle', m ? `${game.misi.pin ? 'Disemat: ' : ''}${m.tajuk}` : 'Quest');
    set('objective', q ? q.objective + (q.count > 1 ? ` (${game.progress}/${q.count})` : '') : this.endText());
    for (const i of [0, 1, 2, 'tetikus']) { // butang ikut slot ilmu dan klik kanan (Beg → Ilmu); sela tersimpan ikut ID ilmu
      const b = document.querySelector(`[data-slot="${i}"]`), id = i === 'tetikus' ? p.tetikus : game.slotNow[i], s = game.skills.find((x) => x.id === id), st = s ? game.skillState(s) : 'locked';
      if (b.dataset.id !== (id || '')) { b.dataset.id = id || ''; b.querySelector(':scope > canvas')?.remove(); b.prepend(skillIcon(id)); }
      if (b.dataset.state !== st) b.dataset.state = st;
      b.style.setProperty('--cd', `${s ? ((p.cds[s.id] || 0) / s.cooldown) * 100 : 0}%`);
      const n = b.querySelector('small'), t = !s ? (i === 'tetikus' ? 'Beg → Ilmu' : 'Kosong') : st === 'locked' ? `Guru: ${this.guruName(s)}` : s.name; if (n.textContent !== t) n.textContent = t;
    }
    const heals = game.healCount; set('kuihn', `Pulih ${heals}`); $('potion').dataset.state = heals ? 'ok' : 'energy';
    const t = !this.busy && game.nearby();
    $('prompt').hidden = !t; if (t) set('prompttext', (t.kind === 'chest' ? t.o.kata || 'Buka peti' : t.kind === 'collect' ? 'Petik teratai' : t.kind === 'titik' ? t.o.kata : game.kampung?.label(t) || `Cakap dengan ${t.o.name}`) + (t.others?.length ? ` · Tab: ${t.others[0]}` : ''));
    const mk = this.makanTeks(); $('makan').hidden = !mk; if (mk) set('makantext', mk);
    const eb = $('ebtn'), verb = (t?.kind === 'titik' || t?.kind === 'chest') && t.o.kata ? t.o.kata.split(' ')[0] : 'Cakap'; if (eb && eb.textContent !== verb) eb.textContent = verb; // butang sentuh ikut kata kerja
    const boss = game.bossNear, near = !!boss;
    $('boss').hidden = !near; if (near) set('bossname', game.bal.enemies[boss.type].name); if (near) $('bossfill').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    // Waris Tambang: bar HP (babak 1), kemudian tiga simpul tiang (babak 2) dan tiga kepingan cap (babak 3)
    const pip = near && boss.babak > 1 ? (boss.babak === 2 ? 3 - (boss.patah?.length || 0) : 3 - game.misi.count('cap_pecah')) : null, pb = $('bosspip');
    pb.hidden = pip === null; $('bossfill').parentElement.hidden = pip !== null;
    if (pip !== null && pb.dataset.k !== `${boss.babak}:${pip}`) { pb.dataset.k = `${boss.babak}:${pip}`; pb.replaceChildren(...[0, 1, 2].map((i) => el('i', i < pip ? '' : i === pip ? 'patah baru' : 'patah'))); pb.title = boss.babak === 2 ? 'Simpul tiang' : 'Kepingan cap'; }
  }

  // penamat sementara: bab utama terakhir yang selesai (sehingga bab seterusnya dipasang, pemain kembali meneroka)
  endText() {
    const m = this.game.misi, last = m.list.filter((q) => q.jenis === 'utama' && m.questDone(q)).at(-1), bab = last ? last.bab.split(' · ')[0] : 'Bab 2';
    if (last && last === m.list.filter((q) => q.jenis === 'utama').at(-1)) return 'Cerita selesai · Bebas meneroka'; // bab terakhir (Bab 6)
    return m.sideLeft.length ? `${bab} selesai · Misi sampingan masih boleh dibuat` : `${bab} selesai · Bebas meneroka`;
  }

  open(d) { this.dialog = { ...d, i: 0 }; d.before?.(); $('dialog').hidden = false; this.show(); }
  get line() { const d = this.dialog; return d ? this.game.namai(lineOf(d.lines[d.i], d.name)) : null; } // {A}: nama sebenar hanya selepas topeng jatuh
  get choosing() { const d = this.dialog; return !!(d?.choice && d.i === d.lines.length - 1); }
  show() {
    const d = this.dialog, l = this.line;
    $('who').textContent = l.who; $('who').hidden = !l.who; $('dialog').classList.toggle('narasi', !l.who); $('line').textContent = l.text;
    const box = $('pilihan'); box.hidden = !this.choosing; $('more').hidden = this.choosing;
    if (this.choosing) {
      box.replaceChildren(...d.choice.map((c, i) => { const b = el('button', 'small', c.label); b.onclick = (e) => { e.stopPropagation(); this.pick(i); }; return b; }));
      box.firstElementChild.focus();
    }
    this.onLine?.(l, d);
  }
  next() {
    const d = this.dialog;
    if (!d || this.choosing) return;
    if (++d.i < d.lines.length) { this.onTalk?.(); return this.show(); }
    this.close(); d.after?.();
  }
  close() { this.dialog = null; $('dialog').hidden = true; $('pilihan').replaceChildren(); this.onLine?.(null, null); }
  // menu Urusan: pilih satu; pilihan boleh pulangkan dialog seterusnya
  pick(i) {
    const c = this.dialog?.choice?.[i];
    if (!c || !this.choosing) return;
    this.close(); document.activeElement?.blur();
    const nd = c.pick(); if (nd) { this.onTalk?.(); this.open(nd); }
  }
  choiceMove(k) { const b = [...$('pilihan').querySelectorAll('button')]; if (b.length) b[(b.indexOf(document.activeElement) + k + b.length) % b.length].focus(); }
  choiceIndex() { return Math.max(0, [...$('pilihan').querySelectorAll('button')].indexOf(document.activeElement)); }

  // ---- beg, kedai dan guru ----
  icon(id, size = 24) {
    const f = this.stacks[id].frame(0).img, k = el('canvas', 'icon'), x = f.getContext('2d').getImageData(0, 0, f.width, f.height).data;
    let a = f.width, b = f.height, c = 0, d = 0; // potong ruang kosong
    for (let i = 3, n = 0; i < x.length; i += 4, n++) if (x[i]) { const X = n % f.width, Y = Math.floor(n / f.width); a = Math.min(a, X); c = Math.max(c, X); b = Math.min(b, Y); d = Math.max(d, Y); }
    k.width = k.height = size; k.getContext('2d').drawImage(f, a, b, c - a + 1, d - b + 1, Math.round((size - (c - a + 1)) / 2), Math.round((size - (d - b + 1)) / 2), c - a + 1, d - b + 1);
    return k;
  }

  effects(it) {
    const o = [];
    if (it.atk) o.push(`Serangan +${it.atk}`); if (it.def) o.push(`Pertahanan +${it.def}`); if (it.hp) o.push(`Darah +${it.hp}`);
    for (const [k, v] of Object.entries(it.stat || {})) o.push(`${STAT[k][0]} +${v}`);
    if (it.skill) o.push(`Kuasa ilmu +${Math.round(it.skill * 100)}%`); if (it.regen) o.push(`Pulih tenaga +${Math.round(it.regen * 100)}%`); if (it.heal) o.push(`Pulih ${it.heal} darah`); if (it.energy) o.push(`Pulih ${it.energy} tenaga`);
    return o.join(', ') || (it.slot ? 'Tiada bonus' : '');
  }

  row(icon, title, note, effect, label, onclick, disabled) {
    const r = el('div', 'item'), t = el('div'), b = el('button', '', label);
    t.append(el('b', '', title), el('span', 'fx', effect), el('span', 'note', note));
    b.disabled = !!disabled; b.setAttribute('aria-label', `${label}: ${title}`);
    b.onclick = () => this.act(b, onclick);
    r.append(icon, t, b); return r;
  }
  // jalankan tindakan, lukis semula, kekalkan fokus pada butang sama (atau yang terdekat)
  act(b, fn) { const all = this.buttons(), i = all.indexOf(b); fn(); this.render(); const now = this.buttons(); (now[i] && !now[i].disabled ? now[i] : now.find((x) => !x.disabled))?.focus(); }
  buttons() { return [...$('panel').querySelectorAll('#items button, #tabs button')].filter((b) => b.offsetParent !== null); }
  btn(label, fn, cls = 'small', disabled = false) { const b = el('button', cls, label); b.disabled = !!disabled; b.onclick = () => this.act(b, fn); return b; }

  openPanel(kind, npc) {
    this.panel = kind; this.keeper = npc; this.tab = { jurnal: 'utama', bag: 'pakai', shop: 'beli', guru: 'ilmu' }[kind];
    if (kind === 'shop') this.kedai.open();
    this.slot = 'baju'; this.cand = null; this.turn = 1; this.alloc = {};
    $('panel').classList.toggle('wide', kind === 'bag'); $('panel').hidden = false; $('items').scrollTop = 0;
    this.render(); this.buttons().find((b) => !b.disabled && !b.classList.contains('tab'))?.focus();
  }
  closePanel() { this.panel = null; this.cand = null; $('panel').hidden = true; $('panel').classList.remove('wide'); document.activeElement?.blur(); this.pakaian?.forget(); }
  focusMove(d) { const b = this.buttons().filter((x) => !x.disabled && !x.classList.contains('tab')); if (b.length) b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }

  tabsFor() {
    if (this.panel === 'jurnal') return TABS;
    if (this.panel === 'bag') return [['pakai', 'Pakai'], ['semua', 'Semua'], ['stat', this.game.player.mata ? `Stat (${this.game.player.mata})` : 'Stat'], ['bekalan', 'Bekalan'], ['ilmuku', 'Ilmu']];
    if (this.panel === 'shop') { const T = [['beli', 'Beli'], ...(this.kedai.bolehJual ? [['jual', 'Jual']] : []), ...(this.keeper.guru ? [['ilmu', 'Ilmu']] : [])]; return T.length > 1 ? T : null; }
    return null;
  }
  tabMove(d) { const T = this.tabsFor(); if (!T) return; const i = T.findIndex(([id]) => id === this.tab); this.setTab(T[(i + d + T.length) % T.length][0]); }
  setTab(id) { this.alloc = {}; this.cand = null; this.pilih = null; if (this.panel === 'shop') return this.kedai.pindah(id); this.tab = id; this.render(); }
  drawTabs() {
    const T = this.tabsFor(); $('tabs').hidden = !T;
    if (!T || this.panel === 'jurnal') return;
    $('tabs').replaceChildren(...T.map(([id, name]) => {
      const b = el('button', 'small tab', name); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === this.tab);
      b.onclick = () => { this.setTab(id); b.blur(); }; return b;
    }));
  }
  rotate(d) { if (this.panel === 'bag' && this.tab === 'pakai') { this.turn = (this.turn + d + 8) % 8; this.preview(); } }

  render() {
    const { game } = this, p = game.player;
    this.drawTabs();
    if (this.panel === 'jurnal') return this.journal();
    if (this.panel === 'bag') return this.bag();
    if (this.panel === 'guru' || this.tab === 'ilmu') return this.guru();
    const out = [];
    $('ptitle').textContent = this.keeper.shop;
    if (game.kampung) { this.kedai.render(out); return $('items').replaceChildren(...out); } // Beli (termasuk makan di gerai) dan Jual
    $('pstats').textContent = `Serangan ${game.atk}   Pertahanan ${game.def}   Darah ${Math.max(0, p.hp)}/${game.maxHp}   ${p.gold} syiling`;
    const c = game.shopCost;
    if (this.keeper.asah) out.push(this.row(this.icon(p.equip.senjata), 'Asah senjata', 'Kekal walaupun tukar senjata.', `Serangan +${game.bal.shop.atk}`, `${c} syiling`, () => game.buy('asah'), p.gold < c));
    for (const id of game.goods(this.keeper)) {
      const it = game.items[id], have = it.slot && p.bag[id];
      out.push(this.row(this.icon(id), it.name + (!it.slot && p.bag[id] ? ` (ada ${p.bag[id]})` : ''), `${it.slot ? `${SLOT[it.slot]}. ` : ''}${it.desc}`, this.effects(it), have ? 'Dah ada' : `${it.price} syiling`, () => game.buy(id, this.keeper), have || p.gold < it.price));
    }
    $('items').replaceChildren(...out);
  }

  // ---- kelengkapan (paper-doll) ----
  bag() {
    const { game } = this, p = game.player;
    $('ptitle').textContent = 'Kelengkapan';
    $('pstats').textContent = `Tahap ${p.level}   ${p.gold} syiling${p.mata ? `   Mata latihan ${p.mata}` : ''}`;
    if (this.tab === 'stat') return this.stats();
    if (this.tab === 'bekalan') return this.supplies();
    if (this.tab === 'ilmuku') return this.ilmuku();
    if (this.tab === 'semua') return this.semua();
    const eq = p.equip, slot = this.slot, cand = this.cand ?? eq[slot], wrap = el('div', 'doll'), fig = el('div', 'figure'), pick = el('div', 'pick');
    for (const s of SLOTS) {
      const id = s === slot ? cand : eq[s], b = el('button', `slot s-${s}`);
      b.append(id ? this.icon(id, 22) : el('i', 'kosong', '·'), el('small', '', SLOT[s]));
      b.classList.toggle('focus', s === slot); b.classList.toggle('empty', !id); b.setAttribute('aria-label', `${SLOT[s]}: ${id ? game.items[id].name : 'kosong'}`);
      b.onclick = () => { this.slot = s; this.cand = null; this.render(); $('items').querySelector(`.s-${s}`)?.focus(); };
      fig.append(b);
    }
    const cv = el('canvas', 'doll-cv'); cv.width = DOLL.w; cv.height = DOLL.h; this.cv = cv;
    const turn = el('div', 'turn'); turn.append(this.btn('↺', () => this.rotate(-1)), el('span', 'k', 'Q  Pusing  R'), this.btn('↻', () => this.rotate(1)));
    fig.append(cv, turn);
    // senarai barang bagi slot ini
    pick.append(el('b', 'ptitle2', SLOT[slot]));
    const own = Object.keys(game.items).filter((id) => p.bag[id] && game.items[id].slot === slot), list = el('div', 'plist');
    for (const id of own) {
      const it = game.items[id], r = el('button', 'pitem');
      r.append(this.icon(id, 24), el('span', '', it.name), el('small', 'fx', id === eq[slot] ? '✓ dipakai' : this.effects(it)));
      r.classList.toggle('on', id === eq[slot]); r.classList.toggle('cand', id === cand && id !== eq[slot]);
      r.onclick = () => { this.cand = id; if (slot === 'senjata' && id !== eq.senjata) this.swing = performance.now(); this.render(); list.children[own.indexOf(id)]?.focus?.(); };
      list.append(r);
    }
    if (!own.length) list.append(el('p', 'note', 'Tiada barang untuk slot ini.'));
    pick.append(list);
    if (!this.pakaian?.meta.bahagian[cand] && (slot === 'azimat' || slot === 'capal')) pick.append(el('p', 'note', 'Ikon dan stat sahaja. Tidak mengubah rupa.'));
    const next = { ...eq, [slot]: cand }, diff = this.compare(game.derive(), game.derive(next), eq, next);
    pick.append(el('p', 'cmp', cand === eq[slot] ? (cand ? game.items[cand].desc : 'Slot kosong.') : diff || 'Tiada perubahan stat.'));
    const acts = el('div', 'acts');
    if (cand && cand !== eq[slot]) acts.append(this.btn('Pakai', () => { game.use(cand); this.cand = null; }, 'small gold-b'), this.btn('Batal', () => { this.cand = null; }));
    else if (cand && slot !== 'senjata' && cand !== 'baju_melayu') acts.append(this.btn('Tanggal', () => { game.use(cand); this.cand = null; }));
    pick.append(acts);
    wrap.append(fig, pick);
    const line = el('div', 'statline');
    for (const k of STATS) { const s = el('span'); s.append(el('b', '', STAT[k][0]), ` ${game.stat(k)}`); line.append(s); }
    line.append(el('span', 'mata', p.mata ? `Mata baki ${p.mata}` : ''));
    $('items').replaceChildren(wrap, line);
    this.preview();
  }

  // semua kelengkapan dimiliki, ikut slot; klik = pilih sebagai calon dalam Pakai (pratonton + banding + butang Pakai)
  semua() {
    const { game } = this, p = game.player, eq = p.equip, out = [];
    for (const s of SLOTS) {
      const own = Object.keys(game.items).filter((id) => p.bag[id] && game.items[id].slot === s);
      const row = el('div', 'sgroup'), tiles = el('div', 'sgrid');
      row.append(el('b', 'sslot', `${SLOT[s]} (${own.length})`), tiles); out.push(row);
      if (!own.length) tiles.append(el('p', 'note', 'Tiada barang.'));
      for (const id of own) {
        const it = game.items[id], on = eq[s] === id, r = el('button', `pitem sitem${on ? ' on' : ''}`);
        r.dataset.id = id; r.setAttribute('aria-label', `${it.name}, ${SLOT[s]}${on ? ', dipakai' : ''}. ${this.effects(it)}`);
        r.append(this.icon(id, 24), el('span', '', it.name), el('small', 'fx', this.effects(it)));
        if (on) r.append(el('i', 'dipakai', '✓'));
        r.onclick = () => this.pilihSemua(id); r.title = on ? 'Dipakai' : 'Pilih untuk dipakai';
        tiles.append(r);
      }
    }
    const grid = el('div', 'semua'); grid.append(...out);
    $('items').replaceChildren(grid);
  }
  pilihSemua(id) {
    const it = this.game.items[id], eq = this.game.player.equip;
    this.tab = 'pakai'; this.slot = it.slot; this.cand = id === eq[it.slot] ? null : id;
    if (it.slot === 'senjata' && this.cand) this.swing = performance.now();
    this.render(); $('items').querySelector('.pitem.cand, .pitem.on')?.focus();
  }

  compare(a, b, e0, e1) {
    const o = [], f = (n, k, fmt = (x) => x, inv = false) => { if (a[k] !== b[k]) o.push(`${n} ${fmt(a[k])} → ${fmt(b[k])} (${(b[k] > a[k]) !== inv ? '▲' : '▼'})`); };
    f('Serangan', 'atk'); f('Pertahanan', 'def'); f('Darah', 'maxHp'); f('Kritikal', 'crit', (x) => `${Math.round(x * 100)}%`); f('Gandaan kritikal', 'critX', (x) => `×${x.toFixed(2)}`);
    f('Kos elak', 'dodge', (x) => x, true); f('Pulih tenaga', 'regen', (x) => `${x.toFixed(1)}/s`); f('Kuasa ilmu', 'skill', (x) => `+${Math.round(x * 100)}%`);
    for (const k of STATS) { const x = this.game.stat(k, e0), y = this.game.stat(k, e1); if (x !== y) o.push(`${STAT[k][0]} ${x} → ${y}`); }
    return o.join('\n');
  }

  // pratonton daripada stack pakaian sebenar (atau calon); senjata baharu: pose serang sekali. Kanvas dipotong rapat
  // pada sempadan hero (serangan senjata terpanjang x -18..17, tanjak y -34, bayang +5); CSS membesarkan ikut gandaan bulat.
  preview() {
    const cv = this.cv; if (!cv || !this.pakaian || !cv.isConnected) return;
    const eq = { ...this.game.player.equip, [this.slot]: this.cand ?? this.game.player.equip[this.slot] }, s = this.pakaian.set(eq);
    const atk = this.swing && performance.now() - this.swing < 650, f = s[atk ? 'hero_attack' : 'hero_idle'].frame((this.turn / 8) * Math.PI * 2, OPEN), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#00000044'; g.beginPath(); g.ellipse(DOLL.x, DOLL.y, 13, 5, 0, 0, 7); g.fill();
    g.drawImage(f.img, DOLL.x + f.x, DOLL.y + f.y);
    clearTimeout(this.swingT); if (atk) this.swingT = setTimeout(() => this.preview(), 680);
  }

  stats() {
    const { game } = this, p = game.player, S = game.bal.stat, used = Object.values(this.alloc).reduce((a, b) => a + b, 0), left = p.mata - used;
    const st = { ...game.statMakan() }; for (const [k, v] of Object.entries(this.alloc)) st[k] += v; // termasuk kesan makanan gerai
    const D0 = game.derive(), D1 = game.derive(p.equip, st), out = [];
    for (const k of STATS) {
      const r = el('div', 'srow'), bonus = game.statBonus(k), raw = game.statRaw(k, p.equip, st), add = this.alloc[k] || 0;
      const name = el('div'); name.append(el('b', '', `${STAT[k][0]} ${STAT[k][1]}`), el('span', 'note', this.statNote(k, D1, st)));
      const food = st[k] - p.stat[k] - add;
      const val = el('div', 'sval', `${p.stat[k]}${add ? `+${add}` : ''}${bonus ? ` (+${bonus} pakaian)` : ''}${food ? ` (+${food} makanan)` : ''} = ${Math.min(raw, S.cap)}${raw > S.cap ? ` (lebih ${raw - S.cap} tak dikira)` : ''}`);
      const minus = this.btn('−', () => { this.alloc[k] = add - 1; if (!this.alloc[k]) delete this.alloc[k]; }, 'small', !add);
      const plus = this.btn('+', () => { this.alloc[k] = add + 1; }, 'small', left <= 0 || p.stat[k] + add >= S.train);
      minus.setAttribute('aria-label', `Kurang ${STAT[k][1]}`); plus.setAttribute('aria-label', `Tambah ${STAT[k][1]}`);
      r.append(name, val, minus, plus); out.push(r);
    }
    const sum = el('p', 'cmp', used ? this.compare(D0, D1, p.equip, p.equip).split('\n').filter((x) => !STATS.some((k) => x.startsWith(STAT[k][0] + ' '))).join('\n') || 'Kesan kecil: lihat catatan setiap stat.' : `Mata baki ${p.mata}. Satu mata setiap tahap sehingga tahap ${S.untilLevel}. Had latihan ${S.train}, had dengan pakaian ${S.cap}.`);
    const acts = el('div', 'acts');
    acts.append(this.btn(`Sahkan${used ? ` (${used})` : ''}`, () => { if (game.train(this.alloc)) this.alloc = {}; }, 'small gold-b', !used), this.btn('Batal', () => { this.alloc = {}; }, 'small', !used));
    if (this.makanTeks(true)) out.push(el('p', 'note', `${this.makanTeks(true)}. Tidak dikira untuk syarat guru.`));
    out.push(sum, acts);
    $('items').replaceChildren(...out);
  }

  statNote(k, D, st) {
    const S = this.game.bal.stat, d = this.game.stat(k, undefined, st) - S.base;
    if (k === 'str') { const r = d % S.strPer; return `Serangan ${D.atk}${r ? ` · lagi ${S.strPer - r} mata untuk +1` : ''}`; }
    if (k === 'agi') return `Kos elak ${D.dodge}${D.dodge <= S.dodgeMin ? ' (minimum)' : ''}`;
    if (k === 'dex') return `Kritikal ${Math.round(D.crit * 100)}%${D.crit >= S.critMax ? ' (maksimum)' : ''}`;
    if (k === 'vit') return `Darah maksimum ${D.maxHp}`;
    if (k === 'sem') return `Pulih tenaga ${D.regen.toFixed(1)}/s`;
    return `Gandaan kritikal ×${D.critX.toFixed(2)} · barang jatuh ×${D.luck.toFixed(1)} · syiling +${D.gold}`;
  }

  supplies() {
    const { game } = this, p = game.player, out = [];
    for (const id of Object.keys(game.items)) if (p.bag[id] && !game.items[id].slot) {
      const it = game.items[id], useless = !((it.heal && p.hp < game.maxHp) || (it.energy && p.energy < game.bal.player.energy));
      if (it.bahan) { // bahan untuk guru: tiada beban atau pereputan; lebihan boleh dijual (kedai, tab Jual)
        const need = game.bahanPerlu(id);
        out.push(this.row(this.icon(id), `${it.name} x${p.bag[id]}`, `${it.desc}${need ? ` Guru masih perlukan ${need}.` : ' Lebihan boleh dijual di kedai.'}`, '', 'Bahan', () => {}, true));
        continue;
      }
      out.push(this.row(this.icon(id), `${it.name} x${p.bag[id]}`, it.desc, this.effects(it), 'Guna', () => game.use(id), useless));
    }
    if (!out.length) out.push(el('p', 'empty', 'Tiada bekalan. Beli kuih di kedai.'));
    $('items').replaceChildren(...out);
  }

  // Beg → Ilmu: pilih ilmu yang dipelajari, kemudian slot 1-3. Ilmu yang diganti masih diketahui.
  ilmuku() {
    const { game } = this, p = game.player, out = [], nama = (id) => game.skills.find((s) => s.id === id)?.name || 'Kosong', busy = game.fighting;
    out.push(el('p', 'note', `Butang: ${p.slot.map((id, i) => `${i + 1} ${nama(id)}`).join(' · ')} · Klik kanan ${nama(p.tetikus)}${busy ? '. Tukar di luar tempur sahaja.' : ''}`));
    const pilih = this.pilih && p.ilmu.includes(this.pilih) ? game.skills.find((s) => s.id === this.pilih) : null;
    if (pilih) {
      for (let i = 0; i < 3; i++) {
        const cur = p.slot[i], j = p.slot.indexOf(pilih.id), same = cur === pilih.id;
        const note = same ? 'Sudah di slot ini.' : !cur ? 'Slot kosong.' : j >= 0 ? `Bertukar tempat: ${nama(cur)} ke slot ${j + 1}.` : `Ganti ${nama(cur)}. Ilmu itu masih diketahui.`;
        out.push(this.row(skillIcon(cur), `Slot ${i + 1}: ${nama(cur)}`, note, '', same ? 'Dipasang' : 'Pasang', () => { if (game.setSlot(i, pilih.id)) this.pilih = null; }, same || busy));
      }
      { // klik kanan: bebas daripada slot 1-3, jadi ilmu yang sama boleh ada di kedua-duanya
        const cur = p.tetikus, same = cur === pilih.id, r = this.row(ikonTetikus(), `Klik kanan: ${nama(cur)}`, same ? 'Sudah di klik kanan.' : !cur ? 'Klik kanan kosong. Klik kiri kekal serangan biasa.' : `Ganti ${nama(cur)}. Slot 1-3 tidak berubah.`, '', same ? 'Dipasang' : 'Pasang', () => { if (game.setTetikus(pilih.id)) this.pilih = null; }, same || busy);
        r.classList.add('klik'); out.push(r);
      }
      out.push(this.btn('Batal', () => { this.pilih = null; }));
    } else {
      for (const s of game.skills.filter((x) => p.ilmu.includes(x.id))) {
        const i = p.slot.indexOf(s.id);
        const di = [i >= 0 && `Slot ${i + 1}`, p.tetikus === s.id && 'Klik kanan'].filter(Boolean).join(' · ');
        out.push(this.row(skillIcon(s.id), s.name, di || 'Tidak dipasang. Masih diketahui.', `${s.cost} tenaga · sela ${s.cooldown} s`, 'Pilih slot', () => { this.pilih = s.id; }, busy));
      }
      if (!p.ilmu.length) out.push(el('p', 'empty', 'Belum ada ilmu. Berguru dengan orang kampung.'));
    }
    for (const r of out) r.querySelector?.('canvas')?.classList.add('icon');
    if (p.tetikus && !pilih) out.push(this.btn('Kosongkan klik kanan', () => game.setTetikus(null), 'small', busy));
    $('items').replaceChildren(...out);
  }

  // ---- guru: ilmu, syarat, tebusan, susun semula mata ----
  need(r) {
    const { game } = this, p = game.player, it = (id) => game.items[id]?.name || id;
    if (r.misi) return r.teks || 'Langkah cerita';
    if (r.stat) return `${STAT[r.stat][0]} latihan ${r.min} (kini ${p.stat[r.stat]})`;
    if (r.tahap) return `Tahap ${r.tahap}`;
    if (r.milik) return `Miliki ${it(r.milik)}`;
    if (r.bawa) { const n = r.n || 1, ada = p.bag[r.bawa] || 0, cari = game.items[r.bawa]?.cari; return `${it(r.bawa)} ${Math.min(ada, n)}/${n}${cari && ada < n ? ` · ${cari}` : ''}`; }
    if (r.syiling) return `${r.syiling} syiling`;
    return '?';
  }
  guru() {
    const { game } = this, p = game.player, n = this.keeper, out = [];
    $('ptitle').textContent = n.shop && this.panel === 'shop' ? n.shop : `Berguru: ${n.name}`;
    $('pstats').textContent = `Ilmu: ${p.ilmu.length ? p.ilmu.map((id) => game.skills.find((s) => s.id === id)?.name).join(', ') : 'belum ada'}   ${p.gold} syiling`;
    for (const s of game.lessons(n)) {
      const known = p.ilmu.includes(s.id), cont = p.latih === s.id, ok = known || cont || game.have(s.perlu);
      const req = (s.perlu || []).map((r) => `${game.check(r) || cont ? '✓' : '✗'} ${this.need(r)}`).join('\n') || 'Tiada syarat';
      const lulus = s.bayar === 'lulus', note = lulus && !known ? `${req}\nBahan dan syiling ditolak hanya bila latihan berjaya.` : req;
      const r = this.row(skillIcon(s.id), s.name, note, s.ajar[0], known ? 'Sudah tahu' : cont ? 'Sambung' : lulus ? 'Cuba' : 'Belajar', () => game.learn(n, s.id), known || !ok);
      r.querySelector('canvas').classList.add('icon'); out.push(r);
    }
    for (const g of game.gifts(n)) {
      const it = game.items[g.item], ok = game.have(g.perlu);
      out.push(this.row(this.icon(g.item), it.name, (g.perlu || []).map((r) => `${game.check(r) ? '✓' : '✗'} ${this.need(r)}`).join('\n'), this.effects(it), 'Tebus', () => game.redeem(n, g.item), !ok));
    }
    if (n.guru?.susun) {
      const back = STATS.reduce((a, k) => a + p.stat[k] - game.bal.stat.base, 0);
      out.push(this.row(el('i', 'icon'), 'Susun semula mata latihan', 'Semua mata latihan kembali ke baki. Ilmu kekal. Di luar tempur sahaja.', back ? `${back} mata dipulangkan` : 'Tiada mata diagih', 'Susun', () => game.respec(), !back || game.fighting));
    }
    if (!out.length) out.push(el('p', 'empty', 'Belum ada ilmu untuk diajar.'));
    $('items').replaceChildren(...out);
  }

  // ---- jurnal ----

  journal() {
    const { misi } = this.game, cur = misi.current(), out = [];
    $('ptitle').textContent = 'Jurnal';
    $('tabs').replaceChildren(...TABS.map(([id, name]) => {
      const n = id === 'petunjuk' ? misi.petunjuk.size : misi.list.filter((m) => m.jenis === id && misi.questOpen(m) && !misi.questDone(m)).length; // termasuk tawaran
      const b = el('button', 'small tab', n ? `${name} (${n})` : name);
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === this.tab);
      b.onclick = () => { this.tab = id; this.render(); b.blur(); };
      return b;
    }));
    const tracked = misi.tracked?.misi.id;
    $('pstats').textContent = tracked ? `Pada HUD: ${misi.quests[tracked].tajuk}` : this.endText();
    if (this.tab === 'petunjuk') {
      for (const c of misi.clues.filter((x) => misi.petunjuk.has(x.id)).reverse()) {
        const r = el('div', `entry clue ${c.jenis}`);
        r.append(el('span', 'tag', CLUE[c.jenis]), el('p', '', this.game.teks(c.teks)), el('span', 'note', `${c.tempat} · daripada ${c.dari} · ${misi.quests[c.misi].tajuk}`));
        out.push(r);
      }
      if (!out.length) out.push(el('p', 'empty', 'Belum ada petunjuk. Dengar cerita orang kampung.'));
    } else {
      const list = misi.list.filter((m) => m.jenis === this.tab && misi.questOpen(m));
      for (const m of list.filter((x) => !misi.questDone(x))) out.push(this.questCard(m, cur.filter((c) => c.misi === m), tracked === m.id));
      for (const m of list.filter((x) => misi.questDone(x)).reverse()) {
        const r = el('div', 'entry done'); r.append(el('b', '', `✓ ${m.tajuk}`), el('span', 'note', `${m.bab} · selesai`)); out.push(r);
      }
      if (!out.length) out.push(el('p', 'empty', this.tab === 'sampingan' ? 'Tiada misi sampingan buat masa ini.' : 'Tiada misi.'));
    }
    $('items').replaceChildren(...out);
  }

  questCard(m, cur, pinned) {
    const { misi } = this.game, step = cur[0]?.step, r = el('div', 'entry'), subs = el('ol', 'subs');
    const done = m.sub.filter((s) => s.wajib && misi.subDone(s)).length, need = m.sub.filter((s) => s.wajib).length;
    for (const s of m.sub) {
      const now = cur.some((c) => c.sub === s), li = el('li', misi.subDone(s) ? 'ok' : now ? 'now' : 'later');
      const c = now && step.count > 1 ? ` (${misi.count(step.id)}/${step.count})` : '';
      li.textContent = `${misi.subDone(s) ? '✓' : now ? '▸' : '·'} ${s.tajuk}${c}`; subs.append(li);
    }
    const offer = m.jenis !== 'utama' && misi.offered(m), head = el('div', 'head'), b = el('button', 'small', pinned ? 'Disemat' : 'Semat pada HUD');
    if (offer) r.classList.add('tawaran');
    b.disabled = pinned; b.onclick = () => { this.game.pin(m.id); this.render(); };
    head.append(el('b', '', m.tajuk), b);
    if (offer) head.prepend(el('i', 'simpul'));
    r.append(head, el('span', 'note', offer ? `${m.bab} · Tawaran daripada ${this.game.story.npcs[m.pemberi]?.name || 'penduduk'} · boleh diabaikan` : `${m.bab} · ${done}/${need} submisi`));
    if (step) {
      r.append(el('p', 'goal', `Tujuan: ${step.objective}${step.count > 1 ? ` (${misi.count(step.id)}/${step.count})` : ''}`));
      r.append(el('span', 'note', `Tempat terakhir: ${step.tempat}`), el('span', 'note', `Maklumat daripada: ${step.dari}`));
    }
    r.append(subs);
    if (misi.pin && pinned && m.jenis !== 'utama') { const back = el('button', 'small', 'Kembali ke misi utama'); back.onclick = () => { this.game.pin(null); this.render(); }; r.append(back); }
    return r;
  }

  toast(s) { this.queue = []; clearTimeout(this.toastT); this.show1(s); }
  // beberapa notifikasi berturut-turut (petunjuk, kemudian ganjaran), tiada yang ditindih
  toasts(list) { const run = !this.queue.length && !$('toast').classList.contains('on'); this.queue.push(...list.filter(Boolean)); if (run) this.show1(this.queue.shift()); }
  show1(s) {
    if (document.body.classList.contains('sisipan')) { this.toastT = setTimeout(() => this.show1(s), 300); return; } // jangan tindih sisipan
    const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { t.classList.remove('on'); if (this.queue.length) this.toastT = setTimeout(() => this.show1(this.queue.shift()), 220); }, 2400);
  }
}
