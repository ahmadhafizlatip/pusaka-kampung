const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
const SLOT = { weapon: 'Senjata', armor: 'Baju', charm: 'Azimat' };
const TABS = [['utama', 'Utama'], ['sampingan', 'Sampingan'], ['petunjuk', 'Petunjuk']];
const CLUE = { dilihat: 'Dilihat sendiri', dakwaan: 'Kata saksi', disahkan: 'Bukti disahkan' };

function skillIcon(id) {
  const c = el('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), dot = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 2, 2); };
  if (id === 'spin') for (let i = 0; i < 30; i++) { const a = i * 0.18; dot(7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, i > 20 ? '#fff' : i > 10 ? '#9fd4ea' : '#4791c2'); }
  if (id === 'dash') { for (let i = 0; i < 12; i++) dot(1 + i, 13 - i, i > 8 ? '#fff' : '#ced8e4'); for (let i = 0; i < 5; i++) { dot(i, 7 - i, '#67c1f0'); dot(6 + i, 14 - i, '#67c1f0'); } }
  if (id === 'wave') for (let i = -8; i <= 8; i++) { const a = i * 0.16; dot(3 + Math.cos(a) * 9, 7 + Math.sin(a) * 7, '#fff6cf'); dot(1 + Math.cos(a) * 7, 7 + Math.sin(a) * 6, '#f08c3c'); }
  return c;
}

export class UI {
  constructor(game, stacks) {
    Object.assign(this, { game, stacks, dialog: null, panel: null, toastT: 0 });
    $('dialog').onclick = () => this.next();
    $('close').onclick = () => this.closePanel();
    for (const s of game.skills) document.querySelector(`[data-skill="${s.id}"]`).prepend(skillIcon(s.id));
    $('potion').prepend(this.icon('kuih', 14));
  }

  get busy() { return !!(this.dialog || this.panel); }

  hud() {
    const { game } = this, p = game.player, q = game.quest, max = game.maxHp, E = game.bal.player.energy;
    $('hpfill').style.width = `${(Math.max(0, p.hp) / max) * 100}%`; $('xpfill').style.width = `${(p.xp / game.xpNeed) * 100}%`; $('enfill').style.width = `${(p.energy / E) * 100}%`;
    set('hptext', `${Math.max(0, p.hp)}/${max}`); set('level', `Tahap ${p.level}`); set('atk', `Serangan ${game.atk}`); set('gold', `${p.gold} syiling`);
    const m = game.misi.tracked?.misi;
    set('qtitle', m ? `${game.misi.pin ? 'Disemat: ' : ''}${m.tajuk}` : 'Quest');
    set('objective', q ? q.objective + (q.count > 1 ? ` (${game.progress}/${q.count})` : '') : 'Quest selesai. Bebas meneroka!');
    for (const s of game.skills) {
      const b = document.querySelector(`[data-skill="${s.id}"]`), st = game.skillState(s);
      if (b.dataset.state !== st) b.dataset.state = st;
      b.style.setProperty('--cd', `${((p.cds[s.id] || 0) / s.cooldown) * 100}%`);
      const n = b.querySelector('small'), t = st === 'locked' ? `Tahap ${s.level}` : s.name; if (n.textContent !== t) n.textContent = t;
    }
    const heals = game.healCount; set('kuihn', `Pulih ${heals}`); $('potion').dataset.state = heals ? 'ok' : 'energy';
    const t = !this.busy && game.nearby();
    $('prompt').hidden = !t; if (t) set('prompttext', t.kind === 'chest' ? 'Buka peti' : t.kind === 'collect' ? 'Petik teratai' : `Cakap dengan ${t.o.name}`);
    const boss = game.enemies.find((e) => game.bal.enemies[e.type].boss && !e.dead), near = boss && Math.hypot(boss.x - p.x, boss.y - p.y) < 190;
    $('boss').hidden = !near; if (near) set('bossname', game.bal.enemies[boss.type].name); if (near) $('bossfill').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
  }

  open(d) { this.dialog = { ...d, i: 0 }; d.before?.(); $('dialog').hidden = false; this.show(); }
  show() { const d = this.dialog; $('who').textContent = d.name; $('line').textContent = d.lines[d.i]; }
  next() {
    const d = this.dialog;
    if (!d) return;
    if (++d.i < d.lines.length) { this.onTalk?.(); return this.show(); }
    this.dialog = null; $('dialog').hidden = true; d.after?.();
  }

  // ---- beg dan kedai ----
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
    if (it.skill) o.push(`Kuasa skill +${it.skill * 100}%`); if (it.regen) o.push(`Pulih tenaga +${it.regen * 100}%`); if (it.heal) o.push(`Pulih ${it.heal} darah`); if (it.energy) o.push(`Pulih ${it.energy} tenaga`);
    return o.join(', ');
  }

  row(icon, title, note, effect, label, onclick, disabled) {
    const r = el('div', 'item'), t = el('div'), b = el('button', '', label);
    t.append(el('b', '', title), el('span', 'fx', effect), el('span', 'note', note));
    b.disabled = !!disabled; b.setAttribute('aria-label', `${label}: ${title}`);
    b.onclick = () => { const all = this.buttons(), i = all.indexOf(b); onclick(); this.render(); const now = this.buttons(); (now[i] && !now[i].disabled ? now[i] : now.find((x) => !x.disabled))?.focus(); };
    r.append(icon, t, b); return r;
  }
  buttons() { return [...$('items').querySelectorAll('button')]; }

  openPanel(kind, npc) { this.panel = kind; this.keeper = npc; this.tab = 'utama'; $('tabs').hidden = kind !== 'jurnal'; $('panel').hidden = false; $('items').scrollTop = 0; this.render(); this.buttons().find((b) => !b.disabled)?.focus(); }
  closePanel() { this.panel = null; $('panel').hidden = true; document.activeElement?.blur(); }
  focusMove(d) { const b = this.buttons().filter((x) => !x.disabled); if (b.length) b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }

  render() {
    const { game } = this, p = game.player, out = [];
    if (this.panel === 'jurnal') return this.journal();
    $('ptitle').textContent = this.panel === 'shop' ? this.keeper.shop : 'Beg';
    $('pstats').textContent = `Serangan ${game.atk}   Pertahanan ${game.def}   Darah ${Math.max(0, p.hp)}/${game.maxHp}   ${p.gold} syiling`;
    if (this.panel === 'shop') {
      const c = game.shopCost;
      if (this.keeper.asah) out.push(this.row(this.icon(p.equip.weapon), 'Asah senjata', 'Kekal walaupun tukar senjata.', `Serangan +${game.bal.shop.atk}`, `${c} syiling`, () => game.buy('asah'), p.gold < c));
      for (const id of this.keeper.goods) {
        const it = game.items[id], have = it.slot && p.bag[id];
        out.push(this.row(this.icon(id), it.name + (!it.slot && p.bag[id] ? ` (ada ${p.bag[id]})` : ''), it.desc, this.effects(it), have ? 'Dah ada' : `${it.price} syiling`, () => game.buy(id), have || p.gold < it.price));
      }
      if (this.keeper.asah) for (const id of Object.keys(game.items)) { // Pak Besi beli lebihan bahan sahaja
        const it = game.items[id], extra = game.lebihan(id);
        if (!it.jual || !p.bag[id]) continue;
        out.push(this.row(this.icon(id), `Jual ${it.name} (ada ${p.bag[id]})`, extra ? `Lebihan ${extra}. Bahan untuk guru disimpan.` : 'Tiada lebihan. Semua masih diperlukan guru.', 'Bahan', `+${it.jual} syiling`, () => game.sell(id), !extra));
      }
    } else for (const id of Object.keys(game.items)) if (p.bag[id]) {
      const it = game.items[id], on = it.slot && p.equip[it.slot] === id;
      if (it.bahan) { // Beg → Bahan: untuk guru, tiada beban atau pereputan
        const need = game.bahanPerlu(id);
        out.push(this.row(this.icon(id), `${it.name} x${p.bag[id]}`, `Bahan. ${it.desc}${need ? ` Guru masih perlukan ${need}.` : ''}`, '', 'Bahan', () => {}, true));
        continue;
      }
      const useless = !it.slot && !((it.heal && p.hp < game.maxHp) || (it.energy && p.energy < game.bal.player.energy));
      const r = this.row(this.icon(id), it.slot ? it.name : `${it.name} x${p.bag[id]}`, `${it.slot ? `${SLOT[it.slot]}. ` : ''}${it.desc}`, this.effects(it), on ? (it.slot === 'weapon' ? 'Dipakai' : 'Tanggal') : it.slot ? 'Pakai' : 'Guna', () => game.use(id), (on && it.slot === 'weapon') || useless);
      r.classList.toggle('on', !!on); out.push(r);
    }
    $('items').replaceChildren(...out);
  }

  // ---- jurnal ----
  tabMove(d) { const i = TABS.findIndex(([id]) => id === this.tab); this.tab = TABS[(i + d + TABS.length) % TABS.length][0]; this.render(); }

  journal() {
    const { misi } = this.game, cur = misi.current(), out = [];
    $('ptitle').textContent = 'Jurnal';
    $('tabs').replaceChildren(...TABS.map(([id, name]) => {
      const n = id === 'petunjuk' ? misi.petunjuk.size : misi.list.filter((m) => m.jenis === id && misi.questOpen(m) && !misi.questDone(m)).length;
      const b = el('button', 'small tab', n ? `${name} (${n})` : name);
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === this.tab);
      b.onclick = () => { this.tab = id; this.render(); b.blur(); };
      return b;
    }));
    const tracked = misi.tracked?.misi.id;
    $('pstats').textContent = tracked ? `Pada HUD: ${misi.quests[tracked].tajuk}` : 'Semua misi utama selesai.';
    if (this.tab === 'petunjuk') {
      for (const c of misi.clues.filter((x) => misi.petunjuk.has(x.id)).reverse()) {
        const r = el('div', `entry clue ${c.jenis}`);
        r.append(el('span', 'tag', CLUE[c.jenis]), el('p', '', c.teks), el('span', 'note', `${c.tempat} · daripada ${c.dari} · ${misi.quests[c.misi].tajuk}`));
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
    const head = el('div', 'head'), b = el('button', 'small', pinned ? 'Disemat' : 'Semat pada HUD');
    b.disabled = pinned; b.onclick = () => { this.game.pin(m.id); this.render(); };
    head.append(el('b', '', m.tajuk), b);
    r.append(head, el('span', 'note', `${m.bab} · ${done}/${need} submisi`));
    if (step) {
      r.append(el('p', 'goal', `Tujuan: ${step.objective}${step.count > 1 ? ` (${misi.count(step.id)}/${step.count})` : ''}`));
      r.append(el('span', 'note', `Tempat terakhir: ${step.tempat}`), el('span', 'note', `Maklumat daripada: ${step.dari}`));
    }
    r.append(subs);
    if (misi.pin && pinned && m.jenis !== 'utama') { const back = el('button', 'small', 'Kembali ke misi utama'); back.onclick = () => { this.game.pin(null); this.render(); }; r.append(back); }
    return r;
  }

  toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), 2400); }
}
