// Kampung hidup: jual di kedai, makan di gerai, suara penduduk dan haiwan jinak. Tiada DOM.
// Data dalam data/kampung.json. Game memanggil kaitan kecil (add, update, pengsan, save/load, nearby, interact).
export const KOD = { str: 'STR', agi: 'AGI', dex: 'DEX', vit: 'VIT', sem: 'SEM', tuah: 'TUAH' };
const STATS = Object.keys(KOD);
const hashId = (s) => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 9973; return n / 9973; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Kampung {
  constructor(game, data) {
    Object.assign(this, { g: game, d: data, kali: {}, nonce: 1, sebut: false, alt: 0, bunyiT: 0, lalu: {} });
    this.S = { ...data.stat, ...(game.bal.stat || {}) };
    const w = game.worlds.kampung;
    if (!w) return;
    for (const p of data.props) w.objects.push({ ...p, turn: ((p.turn || 0) * Math.PI) / 180, solid: data.solid[p.type] || null });
    for (const [id, n] of Object.entries(data.npc)) {
      if (w.npcs.some((o) => o.id === id)) continue;
      w.npcs.push({ id, ...n, face: [...n.face], home: [...n.face], solid: n.solid === undefined ? { r: 6 } : n.solid, kampung: true });
    }
    this.vendors = Object.fromEntries(w.npcs.filter((n) => n.kampung && n.shop).map((n) => [n.id, n]));
  }

  reset() { this.kali = {}; this.sebut = false; this.alt = 0; this.nonce++; }
  save() { const m = this.g.player.makan; return { makan: m ? { id: m.id, t: Math.round(m.t * 10) / 10 } : null, sebut: this.sebut }; }
  load(s = {}) {
    const m = s?.makan, ok = m && this.d.makan[m.id] && Number.isFinite(m.t) && m.t > 0;
    this.g.player.makan = ok ? { id: m.id, t: Math.min(m.t, this.d.masaMakan) } : null; // simpanan lama: tiada kesan makanan
    this.sebut = !!s?.sebut;
  }

  // ---- fasa cerita A-D, daripada langkah utama yang selesai ----
  fasa() { const m = this.g.misi, f = this.d.fasa; return m.done(f.D) ? 'D' : m.done(f.C) ? 'C' : m.done(f.B) ? 'B' : 'A'; }
  // satu baris setiap interaksi; kali kedua baris ulangan, bersilih ganti
  baris(id) {
    const s = this.d.suara[id], k = (this.kali[id] = (this.kali[id] || 0) + 1);
    return k % 2 ? s[this.fasa()] : s.ulang;
  }
  // Mak Kiah menyebut gerai sekali sahaja selepas rawatan
  sebutan(n) { if (n.id !== 'makkiah' || this.sebut) return []; this.sebut = true; return [this.d.makkiahSebut]; }

  // ---- penyesuai stat ----
  // Mod teras (cabang kelengkapan): game.derive() dan player.stat wujud, makanan ditambah ke stat sebelum had.
  // Mod asas (main sekarang): semua stat = asas, kesan diterbitkan di sini dengan formula yang sama.
  get teras() { return typeof this.g.derive === 'function' && !!this.g.player.stat; }
  statNow(k, extra = {}) {
    const S = this.S, p = this.g.player;
    if (this.teras) return this.g.stat(k, p.equip, this.tambah(p.stat, extra));
    return Math.min(S.cap, S.base + (extra[k] || 0));
  }
  tambah(stat, extra) { const o = { ...stat }; for (const k of STATS) if (extra[k]) o[k] = (o[k] ?? this.S.base) + extra[k]; return o; }
  // nilai terbitan daripada stat (mod asas sahaja); sama dengan Game.derive dalam cabang kelengkapan
  terbit(extra = {}) {
    const S = this.S, d = (k) => this.statNow(k, extra) - S.base;
    return { atk: Math.floor(d('str') / S.strPer), maxHp: S.vitHp * d('vit'), dodge: -S.agiDodge * d('agi'), crit: S.dexCrit * d('dex'), critX: S.tuahCritX * d('tuah'),
      regen: S.semRegen * d('sem'), luck: S.tuahDrop * d('tuah'), gold: Math.floor(d('tuah') / S.tuahGoldPer) };
  }
  get makan() { const m = this.g.player.makan; return m && this.d.makan[m.id] ? { ...this.d.makan[m.id], id: m.id, t: m.t } : null; }
  // tambahan semasa daripada makanan untuk kaitan dalam Game (mod asas). Mod teras: derive() sendiri membaca makanan.
  add(k) {
    const m = this.makan;
    if (!m || this.teras) return 0;
    if (this.cache?.id !== m.id) { const a = this.terbit(m.stat), b = this.terbit(); this.cache = { id: m.id, v: Object.fromEntries(Object.keys(a).map((x) => [x, a[x] - b[x]])) }; }
    return this.cache.v[k] || 0;
  }
  // stat makanan yang sedang aktif (untuk derive() mod teras selepas cabang kelengkapan digabung)
  statMakan() { return this.makan?.stat || {}; }

  // ---- makan di gerai ----
  // Pratonton hasil sebenar sebelum bayar. Kalau ada kesan lain, ia ditamatkan dahulu (bukan ditindan).
  preview(id) {
    const f = this.d.makan[id], g = this.g, p = g.player, E = g.bal.player.energy;
    if (!f) return null;
    const lama = this.makan, sama = lama?.id === id;
    // nilai tanpa sebarang makanan (kesan lama ditamatkan dahulu), kemudian dengan hidangan ini
    const nilai = (extra) => (this.teras ? g.derive(p.equip, this.tambah(p.stat, extra)) : { maxHp: g.maxHp - this.add('maxHp') + this.terbit(extra).maxHp, atk: g.atk - this.add('atk') + this.terbit(extra).atk });
    const v0 = nilai({}), v1 = nilai(f.stat), now = this.terbit(), after = this.terbit(f.stat);
    const max0 = v0.maxHp, max1 = v1.maxHp, atk0 = v0.atk, atk1 = v1.atk, hp0 = Math.max(1, Math.min(p.hp, max0));
    const hp1 = Math.min(max1, hp0 + (f.heal || 0)), en0 = p.energy, en1 = Math.min(E, en0 + (f.energy || 0));
    const stats = Object.keys(f.stat).map((k) => ({ k, kod: KOD[k], from: this.statNow(k), to: this.statNow(k, f.stat) }));
    const naik = stats.some((s) => s.to > s.from), guna = naik || hp1 > hp0 || max1 > max0 || en1 > Math.floor(en0);
    const bit = [];
    if (f.heal || max1 !== max0) bit.push(`HP ${hp0}/${max0} → ${hp1}/${max1}`);
    if (f.energy) bit.push(`Tenaga ${Math.floor(en0)} → ${Math.floor(en1)}`);
    for (const s of stats) bit.push(`${s.kod} ${s.from} → ${s.to}`);
    if (f.stat.str) bit.push(atk1 > atk0 ? `Serangan ${atk0} → ${atk1}` : 'Serangan tak berubah');
    if (f.stat.dex && naik) bit.push(`Kritikal +${Math.round((after.crit - now.crit) * 100)}%`);
    if (f.stat.agi && naik) bit.push(`Elak jimat ${now.dodge - after.dodge} tenaga`);
    if (f.stat.sem && naik) bit.push(`Pulih +${after.regen - now.regen} tenaga/s`);
    if (naik) bit.push(`${this.d.masaMakan} s`);
    return { id, f, hp0, hp1, max0, max1, en0, en1, atk0, atk1, stats, naik, guna, sama, lama: sama ? null : lama, teks: bit.join(' · ') };
  }
  // 'ok' | 'aktif' | 'syiling' | 'sia' (tiada manfaat) | 'tiada'
  bolehMakan(npc, id) {
    const f = this.d.makan[id];
    if (!f || !npc?.makan?.includes(id)) return 'tiada';
    if (this.makan?.id === id) return 'aktif';
    if (this.g.player.gold < f.price) return 'syiling';
    return this.preview(id).guna ? 'ok' : 'sia';
  }
  makanSekarang(npc, id) {
    const st = this.bolehMakan(npc, id);
    if (st !== 'ok') return st;
    const p = this.g.player, f = this.d.makan[id], E = this.g.bal.player.energy;
    if (this.makan) this.tamat(false);
    p.gold -= f.price; p.makan = { id, t: this.d.masaMakan }; this.cache = null;
    p.hp = Math.min(this.g.maxHp, p.hp + (f.heal || 0)); // had naik dahulu (VIT), barulah pulih
    p.energy = Math.min(E, p.energy + (f.energy || 0));
    this.g.emit('makan', { id, f });
    return 'ok';
  }
  // tamat atau ganti: HP semasa dihadkan kepada had baharu tanpa menambah, minimum 1
  tamat(emit = true) {
    const p = this.g.player, m = this.makan;
    if (!m) return;
    p.makan = null; this.cache = null;
    p.hp = Math.max(1, Math.min(p.hp, this.g.maxHp));
    if (emit) this.g.emit('makanTamat', m);
  }
  pengsan() { const p = this.g.player; p.makan = null; this.cache = null; }

  // ---- jual ----
  harga(shop, id) { const L = this.d.jual[shop], v = L?.[id]; return this.g.items[id] && Number.isInteger(v) && v > 0 ? v : 0; }
  dipakai(id) { return Object.values(this.g.player.equip).filter((x) => x === id).length; }
  // bahan guru: jumlah keperluan semua ilmu yang belum dipelajari (termasuk yang belum dibuka)
  bahanIlmu() {
    const out = {}, ilmu = this.g.player.ilmu || [], dariSkill = {};
    for (const s of this.g.skills) { const b = s.bahan || (s.perlu || []).filter((r) => r.bawa).reduce((o, r) => ({ ...o, [r.bawa]: (o[r.bawa] || 0) + (r.n || 1) }), {}); if (Object.keys(b).length) dariSkill[s.id] = b; }
    const semua = { ...Object.fromEntries(Object.entries(this.d.guruBahan).filter(([k]) => k !== '_')), ...dariSkill }; // skills.json didahulukan
    for (const [sid, b] of Object.entries(semua)) if (!ilmu.includes(sid)) for (const [id, n] of Object.entries(b)) out[id] = (out[id] || 0) + n;
    return out;
  }
  simpan(id) { return this.bahanIlmu()[id] || 0; }
  dilindungMisi(id) {
    return this.g.misi.current().some(({ step: s }) => (s.target === id && ['bawa', 'beri', 'serah', 'collect'].includes(s.type)) || (s.lindung || []).includes(id));
  }
  pusaka(id) {
    const it = this.g.items[id];
    return !it || this.d.kunci.includes(id) || !!(it.pusaka || it.misi || it.unik || it.latihan || it.asal) || this.dilindungMisi(id) || (!it.price && !it.bahan && !this.d.bahanTetap.includes(id));
  }
  // Status satu barang di satu kedai. reason: null kalau boleh dijual.
  status(shop, id) {
    const p = this.g.player, owned = p.bag[id] || 0, eq = this.dipakai(id), price = this.harga(shop, id), reserve = this.simpan(id);
    const free = Math.max(0, owned - eq), max = Math.max(0, free - reserve);
    let reason = null;
    if (this.pusaka(id)) reason = 'Barang pusaka';
    else if (!price) reason = 'Kedai ini tak menerima barang ini';
    else if (free <= 0 && eq > 0) reason = 'Sedang dipakai';
    else if (max <= 0 && reserve > 0) reason = 'Disimpan untuk guru';
    else if (max <= 0) reason = 'Kedai ini tak menerima barang ini';
    return { id, owned, eq, price, reserve, free, max: reason ? 0 : max, reason };
  }
  senarai(shop) {
    const ids = Object.keys(this.g.items).filter((id) => this.g.player.bag[id] > 0);
    return ids.map((id) => this.status(shop, id)).sort((a, b) => (!!a.reason - !!b.reason));
  }
  // salinan terakhir pakaian biasa: minta pengesahan
  terakhir(shop, id, n) { const it = this.g.items[id], s = this.status(shop, id); return !!it?.slot && s.owned - n <= 0; }
  pendek(id) { return this.d.pendek[id] || this.g.items[id]?.name.toLowerCase() || id; }
  // Satu transaksi: semak semula kedai, ID, kuantiti, stok dan perlindungan; tolak stok, tambah wang, simpan sekali.
  // nonce: cegah dua tekan pantas (tekan kedua membawa nonce lama).
  jual(shop, id, n, nonce) {
    const fail = (why) => ({ ok: false, why });
    if (nonce !== this.nonce) return fail('ulang');
    if (!this.d.jual[shop] || !this.g.items[id]) return fail('kedai');
    if (!Number.isInteger(n) || n < 1) return fail('kuantiti');
    const s = this.status(shop, id);
    if (s.reason) return fail(s.reason);
    if (n > s.max) return fail('stok');
    const p = this.g.player, it = this.g.items[id];
    if (['senjata', 'weapon'].includes(it.slot)) { const ada = Object.entries(p.bag).filter(([k]) => ['senjata', 'weapon'].includes(this.g.items[k]?.slot)).reduce((a, [, c]) => a + c, 0); if (ada - n < 1) return fail('senjata'); }
    this.nonce++;
    p.bag[id] -= n; if (!p.bag[id]) delete p.bag[id];
    const gain = n * s.price; p.gold += gain;
    const r = { ok: true, shop, id, n, gain, gold: p.gold, resit: `Terjual ${n} ${this.pendek(id)} · +${gain} syiling` };
    this.g.emit('sold', r);
    return r;
  }

  // ---- interaksi dan keutamaan sasaran ----
  // calon tambahan: meja gerai membuka kedai penjualnya
  near(see) { for (const o of this.g.objects) if (o.penjual && this.vendors[o.penjual] && this.g.mapId === 'kampung') see(o, 'npc', 26, this.vendors[o.penjual]); }
  rank(t) {
    const m = this.g.misi, n = t.o;
    if (t.kind !== 'npc') return 0;
    if (m.find('talk', n.id).length) return 0; // misi utama dahulu
    if (n.heal || n.shop || n.guru || !n.kampung) return 1;
    return n.jenis === 'haiwan' ? 3 : 2;
  }
  // pilih sasaran: keutamaan, kemudian jarak. Tab menukar kepada nama lain berdekatan.
  pick(all) {
    const seen = new Map();
    for (const t of all) { const k = t.o.id || t.o; if (!seen.has(k) || seen.get(k).d > t.d) seen.set(k, t); }
    const list = [...seen.values()].sort((a, b) => this.rank(a) - this.rank(b) || a.d - b.d);
    if (!list.length) { this.alt = 0; return null; }
    const key = list.map((t) => t.o.id || t.kind).join();
    if (key !== this.altKey) { this.altKey = key; this.alt = 0; }
    const best = list[this.alt % list.length];
    return { kind: best.kind, o: best.o, others: list.filter((t) => t !== best).map((t) => t.o.name || 'Peti') };
  }
  lagi() { this.alt++; }
  label(t) { const n = t.o; return n.jenis === 'haiwan' ? `Sapa ${n.name}` : n.jenis === 'penduduk' ? `Sembang dengan ${n.name}` : null; }
  dialog(n) {
    if (!n.kampung) return null;
    const g = this.g, line = this.baris(n.id);
    if (n.shop) return { name: n.name, lines: [line], after: () => g.emit('shop', n) };
    return { name: n.name, lines: [line] };
  }

  // ---- gerak kecil: dua atau tiga pose, fasa berbeza setiap watak ----
  kitar(n) { const P = n.pose; return P.every[0] + (P.every[1] - P.every[0]) * hashId(n.id); }
  pose(n, t, diam) {
    const P = n.pose;
    if (!P || diam) return n.sprite;
    const L = this.kitar(n), u = (t + hashId(n.id + 'f') * L) % L, act = P.frames.slice(1);
    return u < P.hold ? act[Math.min(act.length - 1, Math.floor((u / P.hold) * act.length))] : P.frames[0];
  }
  // hiasan yang bergerak: gasing Amat (tarik, berputar 3 s, senget), uncang Ina, wap periuk
  objPose(o, t) {
    if (o.type === 'gerai_nasi') return Math.floor(t * 2.2) % 2 ? 'gerai_nasi1' : 'gerai_nasi';
    return o.type;
  }
  hiasan(t, diam) {
    const out = [], g = this.g;
    if (g.mapId !== 'kampung') return out;
    const amat = g.npcs.find((n) => n.id === 'amat'), ina = g.npcs.find((n) => n.id === 'ina');
    for (const o of g.objects) if (o.type === 'gasing' && amat) {
      const L = this.kitar(amat), u = (t + hashId('amatf') * L) % L, hold = amat.pose.hold, spin = !diam?.has('amat') && u >= hold && u < hold + 3;
      out.push({ name: spin ? 'gasing' : 'gasing_senget', o, turn: spin ? t * 40 : 0.7, z: 0 });
    }
    if (ina) {
      const L = this.kitar(ina), u = (t + hashId('inaf') * L) % L, up = !diam?.has('ina') && u < ina.pose.hold ? Math.sin((u / ina.pose.hold) * Math.PI) * 4 : 0;
      out.push({ name: 'uncang', o: { x: ina.x - 5, y: ina.y + 2 }, turn: 0, z: 9 + Math.round(up) });
    }
    return out;
  }

  // ---- kemas kini (hanya semasa kawalan aktif: dialog, panel dan adegan menjeda Game.update) ----
  update(dt) {
    const g = this.g, p = g.player;
    if (p.makan && !g.latihan) { p.makan.t -= dt; if (p.makan.t <= 0) this.tamat(); }
    if (g.mapId !== 'kampung') return;
    this.bunyiT = Math.max(0, this.bunyiT - dt);
    for (const n of g.npcs) {
      if (!n.kampung) continue;
      if (n.home && dist(n, p) > 44) n.face = [...n.home]; // pulang ke arah asal selepas bersembang
      if (!n.pose || !n.bunyi) continue;
      const L = this.kitar(n), u = (g.time + hashId(n.id + 'f') * L) % L, on = u < n.pose.hold;
      if (on && !this.lalu[n.id] && this.bunyiT <= 0 && dist(n, p) < 72) { this.bunyiT = 1.5; g.emit('bunyi', n.bunyi); } // satu bunyi setempat setiap kali
      this.lalu[n.id] = on;
    }
  }
}
