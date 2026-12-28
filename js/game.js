// Peraturan game sahaja: tiada DOM, tiada canvas. Senang diuji atau dipindah ke engine lain.
import { Misi, SAVE_V } from './misi.js';
import { Kampung } from './kampung.js';

export const SAVE = 5; // versi simpanan permainan (format misi kekal SAVE_V); v5 menambah `tetikus` (ilmu klik kanan)
export const SLOTS = ['kepala', 'baju', 'pinggang', 'senjata', 'azimat', 'capal'];
export const STATS = ['str', 'agi', 'dex', 'vit', 'sem', 'tuah'];
const LAMA = { weapon: 'senjata', armor: 'baju', charm: 'azimat' }; // slot simpanan v1-v3
const SLOT_MULA = ['spin', 'dash', 'wave']; // tiga butang ilmu HUD; ilmu baharu dipasang melalui Beg → Ilmu
const MULA = { kepala: 'tanjak_merah', baju: 'baju_melayu', pinggang: 'sampin_emas', senjata: 'parang_lama', azimat: null, capal: 'capal_kulit' };

const SOLID = {
  house_red: { hw: 24, hl: 19 }, house_blue: { hw: 24, hl: 19 }, fence: { hw: 9, hl: 3 }, anvil: { r: 9 },
  palm: { r: 4 }, tree: { r: 5 }, tree_dark: { r: 5 }, rock: { r: 8 }, bush: { r: 6 }, well: { r: 12 },
  house_attap: { hw: 24, hl: 19 }, sampan: { hw: 10, hl: 25 }, papan: { hw: 11, hl: 3 }, akar: { hw: 20, hl: 7 }, bakau: { r: 8 }, bakau_tua: { r: 8 },
  pillar: { r: 8 }, pillar_broken: { r: 8 }, lamp: { r: 3 }, pelita: { r: 3 }, pisang: { r: 8 }, pisangb: { r: 8 }, raya: { r: 6 }, semak: { r: 8 }, chest: { r: 8 },
  roda: { hw: 3, hl: 14 }, pintu_limpah: { r: 4 }, takuk: { r: 3 }, buku_timbang: { r: 7 }, pintu_jelapang: { hw: 24, hl: 4 }, tiang_jelapang: { r: 9 }, guni_tampal: { r: 7 }, // Bab 3
  pintu_selak: { hw: 24, hl: 4 }, rak_topeng: { hw: 20, hl: 4 }, peti_cap: { r: 7 }, topeng_longgok: { r: 6 }, meja_ukir: { hw: 14, hl: 7 }, kayu_ukir: { r: 5 }, // Bab 4
  pam: { r: 7 }, acuan: { r: 6 }, rak_acuan: { hw: 18, hl: 4 }, pintu_pentas: { hw: 40, hl: 4 }, palang: { hw: 22, hl: 3 },
  pondok_tambang: { hw: 30, hl: 13 }, daftar: { r: 6 }, dulang: { r: 6 }, loceng: { r: 4 }, buritan: { hw: 20, hl: 7 }, tambat: { r: 4 }, tiang_jeti: { r: 4 }, // Bab 5
  air_pasang: { hw: 24, hl: 48 }, palang_gua: { r: 6 }, batu_takuk: { r: 6 }, batu_lumut: { r: 7 }, jeriji: { hw: 24, hl: 6 }, pintu_bukit: { hw: 20, hl: 6 },
  ukiran_atuk: { hw: 16, hl: 5 }, penahan: { r: 7 }, pintu_utara: { hw: 26, hl: 6 }, tiang_arena: { r: 9 }, tuil_perigi: { r: 6 }, kulat: { r: 3 }, // Bab 6
};
const PEJAL = 'xXWBR'; // tile sempadan pejal, dinding jelapang (Bab 3), dinding kayu dan bata balai (Bab 4), dinding gua (Bab 5)
// Kawasan untuk skrin peta dan suasana: peta, segi empat dalam peta (unit dunia) bagi sub-kawasan, langkah yang
// membuktikan pemain pernah ke situ (simpanan lama tanpa rekod jelajah). Sub-kawasan didahulukan.
export const KAWASAN = {
  kampung: { peta: 'kampung', nama: 'Kampung' },
  sarang: { peta: 'paya', nama: 'Sarang Buaya', zon: [256, 464, 512, 720], selepas: 'buaya' },
  paya: { peta: 'paya', nama: 'Paya Kelip-kelip', selepas: 'nek' },
  jelapang: { peta: 'bendang', nama: 'Jelapang', zon: 'jelapang', selepas: 'sekam_jatuh' }, // zon peta (pelantar)
  bendang: { peta: 'bendang', nama: 'Bendang Tiga Parit', selepas: 'tanda_air' },
  pentas: { peta: 'balai', nama: 'Pentas', zon: 'pentas', selepas: 'kait_elak' },
  balai: { peta: 'balai', nama: 'Balai Lama', selepas: 'selak_buka' },
  kolam: { peta: 'jeti', nama: 'Kolam Belut', zon: 'kolam', selepas: 'aras_palang' },
  gua: { peta: 'jeti', nama: 'Gua Pasang Surut', zon: 'gua', selepas: 'sampan_lepas' },
  jeti: { peta: 'jeti', nama: 'Jeti Lama', selepas: 'din_pelan' },
  perigi: { peta: 'bukit', nama: 'Dasar Perigi', zon: 'perigi', selepas: 'tiga_ikat' },
  bukit: { peta: 'bukit', nama: 'Perut Bukit', selepas: 'turun_atuk' },
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Game {
  constructor({ maps, story, balance, items, skills, guru = {}, kampung = null }, emit = () => {}, rand = Math.random) {
    Object.assign(this, { story, bal: balance, items, skills, guru, emit, rand });
    this.misi = new Misi(story);
    this.misi.clues = [...this.misi.clues, ...(guru?.petunjuk || []).map((c) => ({ ...c, bila: null }))]; // pemerhatian: dibuka bila diperiksa sahaja; story.petunjuk tak diubah
    this.worlds = {};
    const extra = Object.entries(guru.npc || {}); // NPC baharu (guru) ditambah ikut data, tanpa mengubah peta
    for (const [id, map] of Object.entries(maps)) this.worlds[id] = {
      map,
      objects: map.objects.map((o) => ({ ...o, turn: ((o.turn || 0) * Math.PI) / 180, solid: o.r ? { r: o.r } : SOLID[o.type] })),
      npcs: [...map.npcs.map((n) => ({ ...n, ...story.npcs[n.id] })), ...extra.filter(([, n]) => n.map === id).map(([k, n]) => ({ id: k, ...n })),
        ...Object.entries(story.npcs).filter(([k, n]) => n.peta === id && !map.npcs.some((m) => m.id === k)).map(([k, n]) => ({ id: k, ...n })),
        ...Object.entries(story.npcs).flatMap(([k, n]) => (n.lain || []).filter((l) => l.peta === id).map((l) => ({ id: k, ...n, lain: null, ...l })))]
        .map((n) => ({ ...n, ...(guru.guru?.[n.id] && { guru: guru.guru[n.id] }), face: n.face || [0, 1], solid: { r: 6 } })),
    };
    this.kampung = kampung ? new Kampung(this, kampung) : null; // gerai, jual beli, penduduk (data/kampung.json)
    this.reset();
  }

  setWorld(id) {
    this.latihan = null; this.mapId = id; this.syncNpc(); Object.assign(this, this.worlds[id]);
    this.enemies = [];
    this.pickups = []; this.waves = []; this.shots = [];
    this.syncLiar();
    this.maybeSpawnBoss();
  }

  // Musuh peta yang syaratnya dipenuhi (haiwan liar: `selepas` langkah misi). Dipanggil semula bila misi maju.
  // Haiwan yang mati kekal mati sehingga masa muncul semula tamat, walaupun tukar peta atau muat semula.
  syncLiar() {
    this.map.enemies.forEach((m, i) => {
      const key = `${this.mapId}:${i}`;
      if ((m.selepas && !this.misi.done(m.selepas)) || this.enemies.some((e) => e.key === key)) return;
      const e = this.spawn({ ...m, key }), b = this.bal.enemies[m.type], t = this.mati[key];
      if (t != null && this.time - t < b.respawn) e.dead = Math.max(0.001, this.time - t);
      this.enemies.push(e);
    });
  }

  // NPC yang muncul atau hilang ikut langkah (Bab 5: Pendayung tutup kedai, peti bekal Din di paya; Bab 6: `keluar` [dari, hingga]
  // untuk Tok yang turun ke galeri). Senarai diubah
  // di tempat supaya rujukan this.npcs kekal sah; `semua` disimpan sekali, selepas penduduk kampung ditambah.
  syncNpc() {
    for (const w of Object.values(this.worlds)) {
      w.semua ||= [...w.npcs];
      const ada = w.semua.filter((n) => (!n.muncul || this.misi.done(n.muncul)) && !(n.hilang && this.misi.done(n.hilang)) && !(n.keluar && this.misi.done(n.keluar[0]) && !this.misi.done(n.keluar[1])));
      if (ada.length !== w.npcs.length || ada.some((n, i) => w.npcs[i] !== n)) w.npcs.splice(0, w.npcs.length, ...ada);
    }
  }

  // kawasan semasa pemain (sub-kawasan dahulu)
  get kawasan() {
    const p = this.player, inZ = (z) => { z = typeof z === 'string' ? this.map.zon?.[z] : z; return !!z && p.x >= z[0] && p.x < z[2] && p.y >= z[1] && p.y < z[3]; };
    return Object.entries(KAWASAN).find(([, k]) => k.peta === this.mapId && (!k.zon || inZ(k.zon)))?.[0] || this.mapId;
  }
  // rekod kawasan yang ditemui (skrin peta): sekali bagi setiap kawasan
  jumpa() {
    const k = this.kawasan;
    if (this.jelajah.has(k) || !KAWASAN[k]) return;
    this.jelajah.add(k); this.emit('jumpa', KAWASAN[k]);
  }
  // laluan pintu dari peta ini ke peta lain (BFS ikut pintu keluar yang terbuka); pulangkan pintu pertama
  pintuKe(to, from = this.mapId) {
    if (!to || to === from) return null;
    const seen = new Set([from]), q = [[from, null]];
    for (const [id, first] of q) for (const x of this.worlds[id].map.exits || []) {
      if (seen.has(x.to) || (x.needs && !this.misi.reached(x.needs))) continue;
      const f = first || x;
      if (x.to === to) return f;
      seen.add(x.to); q.push([x.to, f]);
    }
    return null;
  }

  enter(id, x, y) {
    Object.assign(this.player, { x, y, dash: null, kx: 0, ky: 0 });
    this.setWorld(id); this.emit('map');
  }

  // Untuk alat ujian: kedudukan dalam urutan misi utama (sama dengan `stage` simpanan versi 2).
  stageOf(id) { return this.misi.mainLine.indexOf(id); }
  get stage() { return this.misi.mainLine.filter((id) => this.misi.done(id)).length; }
  // halangan dengan `until` hilang bila langkah itu bermula
  active(o) { return (!o.until || !this.misi.reached(o.until)) && !(o.hilang && this.misi.done(o.hilang)) && !(o.muncul && !this.misi.done(o.muncul)) && !(o.type === 'genangan' && this.alurTutup(o.alur)); }
  // pintu limpah (sasaran langkah aktifkan) sudah ditutup: sasaran itu direkod, atau langkahnya selesai
  alurTutup(id) {
    if (!id) return false;
    const st = Object.values(this.misi.steps).find((q) => q.sasaran?.includes(id));
    return !!st && (this.misi.done(st.id) || this.misi.sasaranOf(st.id).includes(id));
  }
  // rupa objek ikut keadaan dunia (null = rupa biasa / gerak dalam render.js)
  rupa(o) {
    if (o.type === 'chest') return o.open ? o.rupaBuka || 'chest_open' : o.rupa || 'chest';
    if (o.type === 'pintu_limpah' && this.alurTutup(o.alur)) return 'pintu_limpah_tutup';
    if (o.type === 'roda' && this.misi.done('sekam_jatuh')) return 'roda'; // roda berhenti selepas ikatan putus
    if (o.type === 'tikar_balai' && this.misi.done('pam_air')) return 'tikar_hangus';
    if (o.type === 'rak_topeng') { const n = this.misi.done('topeng_susun') ? 6 : this.misi.sasaranOf('topeng_susun').length; return n ? `rak_topeng${Math.ceil(n / 2)}` : 'rak_topeng'; } // dua topeng satu tingkat
    if (o.type === 'palang_gua') return `palang_gua${this.aras(o.palang)}`; // Bab 5: tinggi palang ikut takuk semasa
    if (o.type === 'batu_takuk') return `batu_takuk${this.tuilStep(o.takuk)?.aras[o.takuk] ?? 1}`;
    if (o.type === 'dulang') return this.misi.done('belut_jatuh') && !this.misi.done('cincin_padan') ? 'dulang_cincin' : null;
    if (o.type === 'jeriji' && this.misi.done('belut_jatuh')) return 'jeriji_buka';
    if (o.type === 'buritan' && this.misi.done('nama_lap')) return 'buritan_bersih';
    if (o.type === 'loceng' && this.misi.done('baju_tali')) return 'loceng_tali';
    if (o.type === 'penahan') { const st = this.misi.steps.tiga_ikat; return `penahan${this.misi.done('tiga_ikat') || this.misi.sasaranOf('tiga_ikat').includes(o.penahan) ? 0 : st.urai - (this.misi.aras[o.penahan] || 0)}`; } // Bab 6: serat terurai satu demi satu
    if (o.type === 'tiang_arena' && this.tiangRata(o)) return 'tunggul';
    if (o.type === 'pintu_bukit' && this.misi.reached('turun_atuk')) return 'pintu_bukit_buka';
    if (o.type === 'pintu_air' && this.misi.done('kait_elak') && !this.enemies.some((e) => this.bal.enemies[e.type].kait && !e.dead)) return 'pintu_air_tutup';
    return null;
  }
  get herbs() {
    const want = new Set(this.misi.current().filter((c) => c.step.type === 'collect').map((c) => c.step.target));
    return want.size ? (this.map.collect || []).filter((c) => want.has(c.type) && !this.taken.includes(c.id)) : [];
  }

  reset() {
    this.misi.reset(); this.taken = []; this.map = this.worlds.kampung.map;
    const p = this.bal.player;
    this.player = { ...this.map.spawn, face: [0, 1], hp: p.hp, maxHp: p.hp, atk: p.atk, level: 1, xp: 0, gold: 0, upgrades: 0,
      energy: p.energy, bag: { parang_lama: 1, tanjak_merah: 1, baju_melayu: 1, sampin_emas: 1, capal_kulit: 1, kuih: 2 }, equip: { ...MULA },
      stat: Object.fromEntries(STATS.map((k) => [k, this.bal.stat.base])), mata: 0, ilmu: [], latih: null, guruMata: [], slot: [...SLOT_MULA], tetikus: null,
      moving: false, walk: 0, attackT: 0, cool: 0, inv: 0, ghost: 0, dash: null, spinT: 0, ilmuT: 0, tepis: null, patuk: null, cds: {}, kx: 0, ky: 0, makan: null };
    this.time = 0; this.mati = {}; this.latihan = null; this.jelajah = new Set(['kampung']); this.kampung?.reset();
    this.keluarT = null; this.kaitLihat = false; this.kaitTunggu = false; // Bab 4: pekerja berjalan keluar (sesi ini sahaja), adegan palang
    this.syncChests();
    this.setWorld('kampung');
  }

  syncChests() {
    for (const w of Object.values(this.worlds)) for (const o of w.objects)
      if (o.type === 'chest') o.open = this.story.quest.some((q) => q.type === 'open' && q.target === o.id && this.misi.done(q.id));
  }

  static canLoad(s) { return [1, 2, 3, 4, SAVE].includes(s?.v) && !!s.player; }

  save() {
    const { hp, maxHp, atk, level, xp, gold, upgrades, x, y, bag, equip, stat, mata, ilmu, latih, guruMata, slot, tetikus } = this.player;
    return { v: SAVE, player: { hp, maxHp, atk, level, xp, gold, upgrades, x, y, bag: { ...bag }, equip: { ...equip }, stat: { ...stat }, mata, ilmu: [...ilmu], latih, guruMata: [...guruMata], slot: [...slot], tetikus },
      map: this.mapId, taken: [...this.taken], misi: this.misi.save(), liar: this.liarSave(), jelajah: [...this.jelajah], ...(this.kampung && { kampung: this.kampung.save() }) };
  }

  // baki saat sebelum setiap haiwan liar yang mati muncul semula
  liarSave() {
    const out = {};
    for (const [key, t] of Object.entries(this.mati)) {
      const type = this.worlds[key.split(':')[0]]?.map.enemies[key.split(':')[1]]?.type, left = type ? this.bal.enemies[type].respawn - (this.time - t) : 0;
      if (left > 0) out[key] = Math.ceil(left);
    }
    return out;
  }

  load(s) {
    if (!Game.canLoad(s)) return false;
    this.reset();
    const fresh = this.player;
    Object.assign(this.player, s.player);
    this.taken = [...(s.taken || [])];
    let fresh2;
    if (s.v >= SAVE_V) fresh2 = this.misi.load(s.misi || {});
    else { // pindah simpanan versi 1-2: satu `stage` linear menjadi keadaan setiap misi
      fresh2 = this.misi.load(this.misi.fromStage(s.stage, s.progress)).filter((c) => c.bukti); // simpanan tanpa jurnal: ringkas bukti baharu sahaja
    }
    for (const [key, left] of Object.entries(s.liar || {})) {
      const type = this.worlds[key.split(':')[0]]?.map.enemies[key.split(':')[1]]?.type;
      if (type && left > 0) this.mati[key] = this.time - (this.bal.enemies[type].respawn - left);
    }
    for (const st of Object.values(this.misi.steps)) if (st.type === 'bertahan') delete this.misi.kiraan[st.id]; // elakan dikira bagi satu percubaan sahaja
    this.ringkasan = fresh2; // petunjuk yang terbuka semasa muat, untuk satu notifikasi ringkas
    if (s.v < 4) this.migrate(fresh);
    if (s.v < 5) this.player.tetikus = null; // v4 -> v5: klik kanan belum dipasang
    if (s.v === 1 && this.misi.done('peti')) { this.player.atk -= 2; this.gain('keris_pusaka'); this.use('keris_pusaka'); } // simpanan lama: +2 kini datang dari keris
    this.tidy(fresh);
    this.kampung?.load(s.kampung); // kesan makanan dan sebutan Mak Kiah; simpanan lama bermula kosong
    this.syncChests();
    this.setWorld(this.worlds[s.map] ? s.map : 'kampung');
    this.jelajah = new Set(['kampung', ...this.jelajahLama(), ...(s.jelajah || []).filter((k) => KAWASAN[k])]);
    this.jelajah.add(this.kawasan);
    return true;
  }
  // simpanan tanpa rekod jelajah (sebelum skrin peta): kawasan yang pasti sudah dilalui ikut kemajuan misi
  jelajahLama() {
    const m = this.misi;
    return Object.entries(KAWASAN).filter(([, k]) => k.selepas && m.done(k.selepas)).map(([id]) => id);
  }

  // Simpanan v1-v3 -> v4, sekali sahaja. ATK dan HP asas tersimpan (termasuk asahan) dikekalkan, mata tertunggak
  // diberi ikut tahap, ilmu yang sudah terbuka ikut tahap lama dipindah, slot lama dipeta ke slot badan.
  migrate(fresh) {
    const p = this.player, old = p.equip || {}, eq = { ...MULA, azimat: null };
    for (const [a, b] of Object.entries(LAMA)) if (old[a]) eq[b] = old[a];
    p.equip = eq;
    for (const id of ['tanjak_merah', 'baju_melayu', 'sampin_emas', 'capal_kulit']) if (!p.bag[id]) this.gain(id);
    p.stat = { ...fresh.stat }; p.guruMata = []; p.latih = null;
    p.mata = (Math.min(p.level, this.bal.stat.untilLevel) - 1) * this.bal.stat.perLevel;
    p.ilmu = Object.entries(this.bal.stat.oldSkills).filter(([, lv]) => p.level >= lv).map(([id]) => id);
  }

  // simpanan rosak atau separa: setiap slot wujud, senjata wajib, barang dipakai mesti ada dalam beg
  tidy(fresh) {
    const p = this.player;
    p.equip = Object.fromEntries(SLOTS.map((k) => { const id = p.equip?.[k]; return [k, id && this.items[id]?.slot === k ? id : null]; }));
    for (const id of Object.values(p.equip)) if (id && !p.bag[id]) this.gain(id);
    if (!p.equip.senjata) { p.equip.senjata = 'parang_lama'; if (!p.bag.parang_lama) this.gain('parang_lama'); }
    if (!p.equip.baju && p.bag.baju_melayu) p.equip.baju = 'baju_melayu';
    p.stat = { ...fresh.stat, ...p.stat }; p.ilmu = [...new Set(p.ilmu || [])]; p.guruMata = [...(p.guruMata || [])];
    p.mata = Math.max(0, p.mata | 0);
    // slot ilmu: tepat tiga, ID sah, tiada pendua; slot rosak kembali ke lalai
    const ok = Array.isArray(p.slot) && p.slot.length === 3 && p.slot.every((id) => id === null || this.skills.some((x) => x.id === id)) && new Set(p.slot.filter(Boolean)).size === p.slot.filter(Boolean).length;
    p.slot = ok ? [...p.slot] : [...SLOT_MULA];
    if (!p.ilmu.includes(p.tetikus) || !this.skills.some((x) => x.id === p.tetikus)) p.tetikus = null; // klik kanan: hanya ilmu yang dipelajari
  }

  // ---- stat ----
  // jumlah satu sifat (atk, def, hp, regen, skill) daripada semua kelengkapan
  bonus(k, equip = this.player.equip) { return Object.values(equip).reduce((n, id) => n + (this.items[id]?.[k] || 0), 0); }
  statBonus(k, equip = this.player.equip) { return Object.values(equip).reduce((n, id) => n + (this.items[id]?.stat?.[k] || 0), 0); }
  // nilai berkesan = latihan + pakaian, dihadkan; mentah = sebelum had (untuk papar lebihan)
  statRaw(k, equip, stat = this.player.stat) { return stat[k] + this.statBonus(k, equip); }
  stat(k, equip, stat) { return Math.min(this.bal.stat.cap, this.statRaw(k, equip, stat)); }
  // Semua nilai tempur daripada stat + kelengkapan. Formula dalam data/balance.json (stat) dan README.
  // Lalai: stat latihan + kesan makanan gerai (kampung.js), kemudian pakaian dan had. Syarat guru membaca player.stat sahaja.
  derive(equip = this.player.equip, stat = this.statMakan()) {
    const S = this.bal.stat, d = (k) => this.stat(k, equip, stat) - S.base, p = this.player, b = this.bal.player;
    return {
      atk: p.atk + this.bonus('atk', equip) + Math.floor(d('str') / S.strPer),
      def: this.bonus('def', equip),
      maxHp: p.maxHp + this.bonus('hp', equip) + S.vitHp * d('vit'),
      dodge: Math.max(S.dodgeMin, b.dodge.cost - S.agiDodge * d('agi')),
      crit: Math.min(S.critMax, S.critBase + S.dexCrit * d('dex')),
      critX: S.critX + S.tuahCritX * d('tuah'),
      regen: (b.regen + S.semRegen * d('sem')) * (1 + this.bonus('regen', equip)),
      luck: 1 + S.tuahDrop * d('tuah'),
      gold: Math.floor(d('tuah') / S.tuahGoldPer),
      skill: this.bonus('skill', equip),
    };
  }
  statMakan() { const p = this.player, f = this.kampung?.statMakan(); return f && Object.keys(f).length ? this.kampung.tambah(p.stat, f) : p.stat; }
  get atk() { return this.derive().atk; }
  get def() { return this.derive().def; }
  get maxHp() { return this.derive().maxHp; }

  // Agih mata latihan: { str: 1, ... }. Pulangkan false kalau melebihi baki atau had latihan.
  train(add) {
    const p = this.player, S = this.bal.stat, n = Object.values(add).reduce((a, b) => a + b, 0);
    if (n <= 0 || n > p.mata || Object.entries(add).some(([k, v]) => !STATS.includes(k) || v < 0 || p.stat[k] + v > S.train)) return false;
    for (const [k, v] of Object.entries(add)) p.stat[k] += v;
    p.mata -= n; p.hp = Math.min(p.hp, this.maxHp);
    this.emit('train', add);
    return true;
  }
  // susun semula di Pak Besi, di luar tempur: semua mata latihan kembali ke baki, tiada mata tambahan
  // dalam pertarungan: musuh hidup dalam 150 unit. Haiwan liar hanya dikira bila memburu, memberi amaran atau menghentam;
  // yang berehat di sarang (contoh ular 112 unit dari Nek) atau sedang pulih jauh daripada pemain tidak menyekat belajar atau tukar slot.
  get fighting() {
    const p = this.player;
    return this.enemies.some((e) => { const b = this.bal.enemies[e.type]; return !e.dead && !b.still && (!b.liar || e.hunt || (e.act && e.act.fase !== 'pulih')) && Math.hypot(e.x - p.x, e.y - p.y) < 150; });
  }
  respec() {
    const p = this.player, S = this.bal.stat, back = STATS.reduce((n, k) => n + p.stat[k] - S.base, 0);
    if (!back || this.fighting) return false;
    for (const k of STATS) p.stat[k] = S.base;
    p.mata += back; p.hp = Math.min(p.hp, this.maxHp);
    this.emit('train', null);
    return true;
  }

  gain(id, n = 1) { this.player.bag[id] = (this.player.bag[id] || 0) + n; }

  // Pakai kelengkapan atau guna barang. Pulangkan false kalau tak ada kesan.
  // Tekan barang yang sedang dipakai = tanggal (senjata wajib; baju kembali kepada Baju Melayu).
  use(id) {
    const p = this.player, it = this.items[id];
    if (!it || !p.bag[id]) return false;
    if (it.slot) {
      const off = p.equip[it.slot] === id, base = it.slot === 'baju' && p.bag.baju_melayu ? 'baju_melayu' : null;
      if (off && (it.slot === 'senjata' || id === base)) return false;
      p.equip[it.slot] = off ? base : id;
      p.hp = Math.min(p.hp, this.maxHp); this.emit('equip', id);
      return true;
    }
    if (!((it.heal && p.hp < this.maxHp) || (it.energy && p.energy < this.bal.player.energy))) return false;
    p.hp = Math.min(this.maxHp, p.hp + (it.heal || 0)); p.energy = Math.min(this.bal.player.energy, p.energy + (it.energy || 0));
    if (!--p.bag[id]) delete p.bag[id];
    this.emit('use', it);
    return true;
  }

  buy(id, from = null) {
    const p = this.player, it = this.items[id], cost = id === 'asah' ? this.shopCost : it?.price;
    if (!cost || p.gold < cost || (it?.slot && p.bag[id])) return false;
    if (id !== 'asah' && from && !this.goods(from).includes(id)) return false;
    p.gold -= cost;
    if (id === 'asah') { p.upgrades++; p.atk += this.bal.shop.atk; } else this.gain(id);
    this.emit('buy', id);
    return true;
  }

  // langkah misi yang dipapar pada HUD (disemat, atau misi utama)
  get quest() { return this.misi.tracked?.step || null; }
  get progress() { const q = this.quest; return q ? this.misi.count(q.id) : 0; }
  get xpNeed() { return this.bal.level.xpBase + (this.player.level - 1) * this.bal.level.xpStep; }
  get shopCost() { return this.bal.shop.base + this.player.upgrades * this.bal.shop.step; }

  spawn(e) {
    const b = this.bal.enemies[e.type];
    return { type: e.type, key: e.key, x: e.x, y: e.y, home: { x: e.x, y: e.y }, act: null, atkCd: 1 + this.rand(), pulang: false, moving: false, hp: b.hp, maxHp: b.hp, face: [0, 1], vx: 0, vy: 0, kx: 0, ky: 0,
      hop: this.rand() * 1.2, z: 0, hurt: 0, dead: 0, slam: null, slamCd: 2.5, charge: null, chargeCd: 2, rest: 0, raged: false, shootCd: 1 + this.rand() * 1.5, aim: false, walk: 0, fasa: null, t: 0, sapu: 0, kejar: 0, lemah: 0 };
  }

  maybeSpawnBoss() {
    const type = this.map.boss?.type, b = type && this.bal.enemies[type], m = this.misi;
    // Waris Tambang berdiri di batu mata air dari tiga_ikat (bertopeng, tidak menyerang) hingga adegan menang
    const want = b?.waris ? m.done('tiga_ikat') && !m.done('perigi_pulang') : type && (m.find('kill', type).length || m.find('bertahan', type).length);
    if (want && !this.enemies.some((e) => e.type === type)) { const e = this.spawn(this.map.boss); if (b.waris) { e.patah = []; if (m.done('cap_pecah')) e.fasa = 'kalah'; } this.enemies.push(e); }
    if (b?.waris && !want) this.enemies = this.enemies.filter((e) => e.type !== type);
  }

  // beri item quest; pakai terus kalau slot kosong (Baju Melayu dikira kosong) atau senjatanya lebih kuat
  award(id) {
    const slot = this.items[id].slot, cur = this.player.equip[slot], old = this.items[cur];
    this.gain(id);
    if (slot && cur !== id && (!old || cur === 'baju_melayu' || (slot === 'senjata' && (old.atk || 0) < this.items[id].atk))) this.use(id);
  }

  // Majukan satu langkah. Ganjaran direkod ikut ID langkah, jadi tak boleh dituntut dua kali.
  advance(id = this.quest?.id, n = 1, sasaran = null) {
    const r = this.misi.hit(id, n, sasaran);
    if (!r) return;
    if (!r.done) return this.emit('quest', r);
    if (id === 'selak_buka') this.keluarT = this.time; // dua pekerja mula berjalan keluar
    if (r.reward?.gold) this.player.gold += r.reward.gold;
    if (r.reward?.item) this.award(r.reward.item);
    if (r.reward && r.step.xp) this.gainXp(r.step.xp); // Bab 6: XP bos dibayar sekali pada cap_pecah (lawan tidak tumpas)
    if (id === 'belut_jatuh') this.hanyutT = this.time; // serpihan cincin hanyut dari jeriji ke dulang pondok
    if (id === 'muka_buka') this.misi.dedah = true; // identiti direkod walaupun adegan dilangkau
    if (id === 'cap_pecah') { const w = this.waris; if (w) Object.assign(w, { fasa: 'kalah', act: null, cap: null }); this.emit('capPecah', w || this.player); }
    if (id === 'perigi_pulang') this.misi.penutup = 'kredit'; // kredit tertunda sehingga adegan selepas kredit tamat atau dilangkau
    this.syncChests(); this.syncNpc(); this.syncLiar(); this.maybeSpawnBoss();
    this.emit('quest', r);
  }
  // peristiwa dunia dikongsi oleh semua misi yang menunggunya
  notify(type, target) { for (const c of this.misi.find(type, target)) this.advance(c.step.id); }

  // ---- guru dan syarat (data/guru.json, data/skills.json) ----
  // Satu syarat = satu kunci: { misi }, { stat, min }, { tahap }, { milik }, { bawa, n }, { syiling }.
  // bawa dan syiling ditolak semasa mula belajar; yang lain disemak sahaja.
  known(r) { return !r.misi || !!this.misi.steps[r.misi]; } // langkah yang belum wujud dalam cerita: baris disembunyikan
  check(r) {
    const p = this.player;
    if (r.misi) return this.misi.done(r.misi);
    if (r.stat) return p.stat[r.stat] >= r.min;
    if (r.tahap) return p.level >= r.tahap;
    if (r.milik) return !!p.bag[r.milik];
    if (r.bawa) return (p.bag[r.bawa] || 0) >= (r.n || 1);
    if (r.syiling) return p.gold >= r.syiling;
    return false;
  }
  have(list = []) { return list.every((r) => this.check(r)); }
  goods(npc) { return [...(npc.goods || []), ...(this.guru.kedai?.[npc.id] || []).filter((g) => (g.perlu || []).every((r) => this.known(r)) && this.have(g.perlu)).map((g) => g.item)]; }
  // ilmu dan tebusan yang ditawarkan seorang guru (baris disembunyikan kalau langkah ceritanya belum wujud)
  lessons(npc) { return (npc.guru?.ajar || []).map((id) => this.skills.find((s) => s.id === id)).filter((s) => s && (s.perlu || []).every((r) => this.known(r))); }
  gifts(npc) { return (npc.guru?.tebus || []).filter((g) => (g.perlu || []).every((r) => this.known(r)) && !this.player.bag[g.item]); }
  teach(npc) { return this.lessons(npc).some((s) => !this.player.ilmu.includes(s.id)) || this.gifts(npc).some((g) => this.have(g.perlu)) || !!npc.guru?.susun; }

  // barang percuma sekali daripada guru (contoh Tengkolok Senja)
  redeem(npc, id) {
    const g = this.gifts(npc).find((x) => x.item === id);
    if (!g || !this.have(g.perlu)) return false;
    this.award(id); this.emit('buy', id);
    return true;
  }

  // Belajar: semak syarat, tolak bawaan/syiling sekali, kemudian latihan selamat. Hanya kejayaan latihan menambah ilmu.
  // Ilmu `bayar: "lulus"` (guru Jali dan Seri): semak semula dan tolak bahan serta syiling hanya bila latihan berjaya.
  learn(npc, id) {
    const s = this.lessons(npc).find((x) => x.id === id), p = this.player;
    if (!s || p.ilmu.includes(id) || this.latihan) return false;
    if (this.fighting) { this.emit('busy'); return false; }
    if (s.bayar === 'lulus') { if (!this.have(s.perlu)) return false; } // bayar hanya bila latihan lulus
    else if (p.latih !== id) { // sudah bayar dahulu: sambung tanpa bayar lagi
      if (!this.have(s.perlu)) return false;
      this.pay(s); p.latih = id;
    }
    this.startLatihan(npc, s);
    return true;
  }

  pay(s) { const p = this.player; for (const r of s.perlu || []) { if (r.bawa) { p.bag[r.bawa] -= r.n || 1; if (!p.bag[r.bawa]) delete p.bag[r.bawa]; } if (r.syiling) p.gold -= r.syiling; } }

  // butang HUD sekarang: semasa latihan ilmu yang belum dipasang, butang 1 dipinjam sementara untuk ilmu itu
  get slotNow() { const L = this.latihan, s = this.player.slot; return L && !s.includes(L.id) ? [L.id, s[1], s[2]] : s; }

  // Beg → Ilmu: pasang ilmu yang sudah dipelajari pada slot 0-2. Ilmu yang sudah dalam slot lain bertukar tempat (tiada pendua).
  setSlot(i, id) {
    const p = this.player;
    if (!(i >= 0 && i < 3) || !p.ilmu.includes(id)) return false;
    if (this.fighting || p.ilmuT > 0 || p.dash) { this.emit('busy'); return false; }
    const j = p.slot.indexOf(id);
    if (j === i) return true;
    if (j >= 0) p.slot[j] = p.slot[i];
    p.slot[i] = id; this.emit('slot', { i, id });
    return true;
  }

  // Beg → Ilmu: ilmu klik kanan (tetikus). Bebas daripada slot 1-3, jadi ilmu yang sama boleh ada di kedua-duanya.
  setTetikus(id) {
    const p = this.player;
    if (id !== null && !p.ilmu.includes(id)) return false;
    if (this.fighting || p.ilmuT > 0 || p.dash) { this.emit('busy'); return false; }
    if (p.tetikus !== id) { p.tetikus = id; this.emit('slot', { i: 'tetikus', id }); }
    return true;
  }

  // tetikus: hadap ke titik dunia di bawah kursor (klik kiri/kanan), sama seperti hadap ikut arah gerak
  aimAt(a) {
    const p = this.player, dx = a.x - p.x, dy = a.y - p.y, l = Math.hypot(dx, dy);
    if (l > 2) p.face = [dx / l, dy / l];
  }

  startLatihan(npc, s) {
    const p = this.player, L = s.latihan || {}, n = L.sasaran || 1, gap = L.jarak || 22;
    let dir = p.face, best = -1; // arah yang lapang untuk sasaran
    for (let k = 0; k < 8; k++) {
      const a = Math.atan2(p.face[1], p.face[0]) + (k * Math.PI) / 4, d = [Math.cos(a), Math.sin(a)];
      const free = [1, 2, 3].filter((m) => !this.blocked(p.x + d[0] * gap * m, p.y + d[1] * gap * m, 6)).length;
      if (free > best) { best = free; dir = d; } if (free === 3) break;
    }
    p.face = [...dir]; p.energy = this.bal.player.energy; p.cds[s.id] = 0;
    const side = [-dir[1], dir[0]], step = this.skills.find((x) => x.id === 'serong')?.step || 20; // kanan pemain
    const at = (i) => L.susun === 'serong' ? [dir[0] * gap + side[0] * step, dir[1] * gap + side[1] * step]
      : L.susun === 'tongkat' ? [dir[0] * gap, dir[1] * gap]
      : L.susun === 'bulat' ? [Math.cos((i / n) * Math.PI * 2) * gap, Math.sin((i / n) * Math.PI * 2) * gap]
      : [dir[0] * gap * (i + (L.susun === 'jauh' ? 2 : 1)), dir[1] * gap * (i + (L.susun === 'jauh' ? 2 : 1))];
    for (let i = 0; i < n; i++) { const [x, y] = at(i); this.enemies.push(Object.assign(this.spawn({ type: L.susun === 'tongkat' ? 'jerami_tongkat' : 'jerami', x: p.x + x, y: p.y + y }), { temp: true, latih: true })); }
    this.latihan = { id: s.id, guru: npc.id, tries: 0, t: 0, x: p.x, y: p.y };
    this.emit('latihan', this.latihan);
  }

  endLatihan() { if (!this.latihan) return; this.latihan = null; this.enemies = this.enemies.filter((e) => !e.latih); }

  // satu percubaan: semua sasaran mesti tumbang oleh satu ilmu yang sama; kalau tak, sasaran berdiri semula
  updateLatihan(dt) {
    const L = this.latihan, p = this.player;
    if (!L) return;
    if (Math.hypot(p.x - L.x, p.y - L.y) > 170) { this.endLatihan(); return this.emit('latihanKeluar'); } // boleh sambung kemudian
    if (L.t <= 0 || (L.t -= dt) > 0) return;
    const t = this.enemies.filter((e) => e.latih);
    if (t.every((e) => e.dead && e.by === L.tries)) {
      const s = this.skills.find((x) => x.id === L.id);
      if (s.bayar === 'lulus') {
        if (!this.have(s.perlu)) { this.endLatihan(); return this.emit('latihanKurang', s); } // bahan dijual atau dibelanja semasa latihan: tiada caj
        this.pay(s);
      }
      p.ilmu.push(L.id); p.latih = null; p.energy = this.bal.player.energy; p.cds[L.id] = 0;
      this.endLatihan(); this.emit('learn', s);
    } else { for (const e of t) Object.assign(e, { hp: 1, dead: 0, by: -1, act: null, atkCd: 1.2 }); this.emit('latihanUlang'); }
  }

  pin(id) { this.misi.pin = id && id !== this.misi.main?.misi.id ? id : null; this.emit('pin'); }

  blocked(x, y, r, air = false) { // air: peluru boleh lalu atas air
    const t = this.map.tile, g = this.map.ground;
    for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const c = g[Math.floor((y + dy) / t)]?.[Math.floor((x + dx) / t)];
      if (!c || PEJAL.includes(c) || (!air && (c === '~' || c === 'w' || c === 'q'))) return true;
    }
    for (const list of [this.objects, this.npcs]) for (const o of list) {
      const s = o.solid;
      if (!s || !this.active(o) || Math.abs(o.x - x) > 60 || Math.abs(o.y - y) > 60 || (o.type === 'tiang_arena' && this.tiangRata(o))) continue;
      if (s.r) { if (Math.hypot(o.x - x, o.y - y) < s.r + r) return true; continue; }
      const c = Math.cos(o.turn), n = Math.sin(o.turn), dx = x - o.x, dy = y - o.y;
      const lx = Math.abs(dx * c + dy * n), ly = Math.abs(-dx * n + dy * c);
      if (Math.hypot(Math.max(0, lx - s.hw), Math.max(0, ly - s.hl)) < r) return true;
    }
    return false;
  }

  move(o, dx, dy, r) {
    // kalau badan dah tersangkut di tepi, guna badan lebih kecil; bebas bergerak hanya kalau titik tengah pun tersekat
    if (this.blocked(o.x, o.y, r)) r *= 0.4;
    const stuck = this.blocked(o.x, o.y, r);
    if (stuck || !this.blocked(o.x + dx, o.y, r)) o.x += dx;
    if (stuck || !this.blocked(o.x, o.y + dy, r)) o.y += dy;
  }

  update(dt, input) {
    this.time += dt;
    const p = this.player, b = this.bal.player;
    const len = Math.hypot(input.x, input.y);
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
    p.energy = Math.min(b.energy, p.energy + this.derive().regen * dt);
    this.kampung?.update(dt);
    p.ghost = Math.max(0, p.ghost - dt); p.spinT = Math.max(0, p.spinT - dt); p.ilmuT = Math.max(0, p.ilmuT - dt);
    if (p.tepis && (p.tepis.t -= dt) <= 0) p.tepis = null;
    if (p.patuk && (p.patuk.t -= dt) <= 0) { this.patukSekali(p.patuk); p.patuk = null; }
    if (input.dodge) this.dodge(input);
    if (input.aim && !p.dash) this.aimAt(input.aim); // klik tetikus: hadap kursor sebelum ilmu (Pecut ikut arah ini)
    const sk = input.tetikus ? p.tetikus : typeof input.skill === 'number' ? this.slotNow[input.skill] : input.skill; // input: indeks slot 0-2 (atau ID terus untuk alat ujian)
    if (sk) this.cast(sk, input);
    else if (input.tetikus) this.emit('tetikusKosong');
    p.moving = len > 0.15 && !p.dash && !p.tepis; // Tepis: kaki tertanam sepanjang tahan
    if (p.dash) this.updateDash(dt);
    if (p.moving) {
      const k = Math.min(1, len) / len;
      p.face = [input.x / len, input.y / len];
      const s = b.speed * (p.attackT > 0 ? 0.35 : 1);
      this.move(p, input.x * k * s * dt, input.y * k * s * dt, b.radius);
      p.walk += dt * 8;
    }
    this.knock(p, dt, b.radius);
    p.attackT = Math.max(0, p.attackT - dt); p.cool = Math.max(0, p.cool - dt); p.inv = Math.max(0, p.inv - dt);
    if (input.aim && !p.dash) this.aimAt(input.aim); // gerak tidak mengubah arah serangan tetikus
    if (input.attack && p.cool <= 0 && !p.dash && p.spinT <= 0 && p.ilmuT <= 0) this.attack();
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.mulaPentas();
    this.enemies = this.enemies.filter((e) => !(e.dead && (this.bal.enemies[e.type].boss || (e.temp && !e.latih))));
    this.updateWaves(dt); this.updateShots(dt); this.updateLatihan(dt);
    const home = this.mapId;
    this.checkExits();
    this.jumpa();
    if (this.mapId !== home) return;
    for (const c of this.pickups) {
      c.t += dt;
      if (c.t > 0.35 && dist(c, p) < 26) { const d = dist(c, p) || 1, m = Math.min(d, 130 * dt); c.x += ((p.x - c.x) / d) * m; c.y += ((p.y - c.y) / d) * m; }
      if (c.t > 0.35 && dist(c, p) < 9) {
        c.gone = true;
        if (c.type === 'coin') p.gold++;
        else this.gain(c.type);
        this.emit('pickup', c);
      }
    }
    this.pickups = this.pickups.filter((c) => !c.gone && c.t < 40);
  }

  checkExits() {
    let inside = false;
    for (const x of this.map.exits || []) if (dist(x, this.player) < x.r) {
      inside = true;
      if (!x.needs || this.misi.reached(x.needs)) return this.enter(x.to, x.tx, x.ty);
      if (!this.warned) this.emit('exitLocked', x);
    }
    this.warned = inside;
  }

  updateShots(dt) {
    const p = this.player;
    for (const s of this.shots) {
      s.x += s.dir[0] * s.speed * dt; s.y += s.dir[1] * s.speed * dt; s.t -= dt;
      if (this.blocked(s.x, s.y, 2, true)) s.t = 0;
      else if (dist(s, p) < 8 && p.ghost <= 0 && p.inv <= 0) { s.t = 0; this.hurt(s.atk, s); }
      if (s.t <= 0) this.emit('splat', s);
    }
    this.shots = this.shots.filter((s) => s.t > 0);
  }

  // ubat paling kecil yang cukup, kalau tiada guna yang paling besar
  quickHeal() {
    const miss = this.maxHp - this.player.hp, own = Object.keys(this.player.bag).filter((id) => this.items[id].heal).sort((a, b) => this.items[a].heal - this.items[b].heal);
    return this.use(own.find((id) => this.items[id].heal >= miss) || own.at(-1));
  }
  get healCount() { return Object.entries(this.player.bag).reduce((n, [id, c]) => n + (this.items[id].heal ? c : 0), 0); }

  knock(o, dt, r) {
    if (!o.kx && !o.ky) return;
    this.move(o, o.kx * dt, o.ky * dt, r);
    const f = Math.exp(-9 * dt); o.kx *= f; o.ky *= f;
    if (Math.hypot(o.kx, o.ky) < 4) o.kx = o.ky = 0;
  }

  attack() {
    const p = this.player, b = this.bal.player;
    p.attackT = b.attackTime; p.cool = b.cooldown;
    this.emit('swing');
    this.hayun = (this.hayun || 0) + 1; this.biasa = true; // Bab 6: cap hanya pecah oleh serangan biasa, satu kepingan setiap hayunan
    for (const e of this.enemies) {
      if (e.dead || this.bal.enemies[e.type].still) continue; // sasaran latihan hanya kena ilmu
      const r = this.bal.enemies[e.type].radius, d = dist(e, p);
      if (d > b.reach + r) continue;
      const cos = ((e.x - p.x) * p.face[0] + (e.y - p.y) * p.face[1]) / (d || 1);
      if (d > r + 6 && cos < Math.cos(b.arc)) continue;
      this.strike(e, 1);
    }
    this.biasa = false;
  }

  strike(e, power, from = this.player) {
    if (this.bal.enemies[e.type].kebal) { e.hurt = 0.1; return this.emit('percik', e); } // Si Bertopeng: galah menepis, tiada kerosakan
    if (this.bal.enemies[e.type].belut && !this.belutTimbul(e)) return; // Belut Gergasi: tidak boleh diserang ketika menyelam
    if (this.bal.enemies[e.type].waris && this.warisTepis(e)) return;
    const D = this.derive(), d = dist(e, from) || 1, crit = this.rand() < D.crit;
    const b = this.bal.enemies[e.type], weak = e.rest > 0 ? b.charge?.weak ?? 1 : e.lemah || 1; // lebih sakit semasa pening atau ikatan terjulur
    const dmg = Math.round((D.atk + this.rand() * 2) * power * weak * (crit ? D.critX : 1)), k = b.still || e.act?.fase === 'serang' ? 0 : b.knock ?? (b.boss ? 50 : 210);
    if (b.still && this.latihan) e.by = this.latihan.tries;
    e.hp -= dmg; e.hurt = 0.18;
    e.kx = ((e.x - from.x) / d) * k; e.ky = ((e.y - from.y) / d) * k;
    this.emit('hit', { e, dmg, crit });
    if (b.waris && e.hp <= 0) return this.wBabak2(e); // sempadan babak: baki kerosakan dihentikan
    if (e.hp <= 0) this.kill(e);
  }

  dodge(input) {
    const p = this.player, c = this.bal.player.dodge, l = Math.hypot(input.x, input.y), cost = this.derive().dodge;
    if (p.dash || p.spinT > 0 || p.ilmuT > 0) return; // tiada kebal bertindan dengan ilmu
    if (p.energy < cost) return this.emit('tired');
    p.energy -= cost; p.ghost = c.safe; p.attackT = 0; p.kx = p.ky = 0;
    const dir = l > 0.15 ? [input.x / l, input.y / l] : p.face;
    p.face = [...dir]; p.dash = { dir, speed: c.speed, t: c.time };
    this.emit('dodge');
  }

  // 'ok' | 'locked' | 'cooldown' | 'energy'. Ilmu mesti dipelajari daripada guru; semasa latihan, satu ilmu itu dibenarkan sementara.
  knows(id) { return this.player.ilmu.includes(id) || this.latihan?.id === id; }
  skillState(s) {
    const p = this.player;
    return !this.knows(s.id) ? 'locked' : p.cds[s.id] > 0 ? 'cooldown' : p.energy < s.cost ? 'energy' : 'ok';
  }

  cast(id, input = {}) {
    const p = this.player, s = this.skills.find((x) => x.id === id), st = s && this.skillState(s);
    if (!s || p.dash || p.spinT > 0 || p.ilmuT > 0) return; // satu ilmu pada satu masa
    if (st !== 'ok') return this.emit(st === 'energy' ? 'tired' : st, s);
    p.energy -= s.cost; p.cds[id] = s.cooldown; p.attackT = 0;
    const power = s.power * (1 + this.bonus('skill'));
    if (this.latihan) { this.latihan.tries++; this.latihan.t = 1.1; }
    this.emit('skill', s);
    if (id === 'spin') {
      p.spinT = 0.34;
      for (const e of this.enemies) if (!e.dead && dist(e, p) < s.radius + this.bal.enemies[e.type].radius) this.strike(e, power);
    } else if (id === 'dash') {
      p.ghost = s.time + 0.1; p.dash = { dir: [...p.face], speed: s.speed, t: s.time, power, width: s.width, hit: new Set() };
    } else if (id === 'serong') { // langkah sisi (kiri/kanan ikut input, lalai kanan), kemudian potong ke depan
      const f = p.face, l = Math.hypot(input.x || 0, input.y || 0), x = l > 0.15 ? (f[0] * input.y - f[1] * input.x) / l : 0;
      const side = x < -0.3 ? [f[1], -f[0]] : [-f[1], f[0]]; // [-fy, fx] = kanan (paksi y ke bawah)
      p.ghost = s.safe; p.ilmuT = s.time + 0.12; p.kx = p.ky = 0;
      p.dash = { dir: side, speed: s.step / s.time, t: s.time, serong: { power, radius: s.radius } };
    } else if (id === 'patuk') { // dua tikaman lurus; tiada kebal
      p.attackT = this.bal.player.attackTime; p.cool = s.gap + 0.12; p.ilmuT = s.gap + 0.06;
      const t = { power, length: s.length, width: s.width, t: s.gap };
      this.patukSekali(t); p.patuk = t;
    } else if (id === 'tepis') { // tahan; satu pukulan depan dikurangkan dan dibalas
      p.ilmuT = s.hold; p.tepis = { t: s.hold, power, kurang: s.kurang, arc: s.arc, radius: s.radius };
    } else if (id === 'paut') { // gelung serat di depan: satu hentaman, musuh biasa diperlahan
      const c = { x: p.x + p.face[0] * s.ahead, y: p.y + p.face[1] * s.ahead };
      p.attackT = this.bal.player.attackTime; p.cool = this.bal.player.cooldown; p.ilmuT = 0.2;
      for (const e of this.enemies) if (!e.dead && dist(e, c) < s.radius + this.bal.enemies[e.type].radius) {
        if (!this.bal.enemies[e.type].boss) e.lambat = s.slowT;
        this.strike(e, power, c);
      }
      this.emit('paut', { ...c, r: s.radius });
    } else {
      p.attackT = this.bal.player.attackTime; p.cool = this.bal.player.cooldown;
      this.waves.push({ x: p.x + p.face[0] * 10, y: p.y + p.face[1] * 10, dir: [...p.face], t: s.life, speed: s.speed, radius: s.radius, power, hit: new Set() });
    }
  }

  sweep(o, r) {
    for (const e of this.enemies) if (!e.dead && !o.hit.has(e) && dist(e, o) < r + this.bal.enemies[e.type].radius) { o.hit.add(e); this.strike(e, o.power, o); }
  }

  // Patuk: satu tikaman lorong (panjang × lebar) dari pemain ke arah hadapan
  patukSekali(t) {
    const p = this.player, [fx, fy] = p.face;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const r = this.bal.enemies[e.type].radius, dx = e.x - p.x, dy = e.y - p.y, along = dx * fx + dy * fy, side = Math.abs(dx * fy - dy * fx);
      if (along > -r && along < t.length + r && side < t.width / 2 + r) this.strike(e, t.power);
    }
    this.emit('patuk', { x: p.x + fx * t.length, y: p.y + fy * t.length });
  }

  // Serong: selepas langkah sisi, satu potongan ke depan
  serongPotong(o) {
    const p = this.player, b = this.bal.player;
    p.attackT = b.attackTime; p.cool = Math.max(p.cool, 0.2);
    for (const e of this.enemies) {
      if (e.dead) continue;
      const r = this.bal.enemies[e.type].radius, d = dist(e, p);
      if (d > o.radius + r) continue;
      if (d > r + 6 && ((e.x - p.x) * p.face[0] + (e.y - p.y) * p.face[1]) / (d || 1) < Math.cos(b.arc)) continue;
      this.strike(e, o.power);
    }
    this.emit('serong', { x: p.x, y: p.y, r: o.radius });
  }

  // Tepis: pukulan dari depan (dalam kipas) semasa tahan, belum digunakan
  tepisKena(from) {
    const p = this.player, T = p.tepis, d = dist(p, from) || 1;
    return !!T && !T.used && ((from.x - p.x) * p.face[0] + (from.y - p.y) * p.face[1]) / d >= Math.cos((T.arc * Math.PI) / 360);
  }
  // satu pukulan depan musuh: Tepis kurangkan selepas DEF dan balas dalam kipas; latihan tiada kehilangan HP
  pukulDepan(e, raw) {
    const p = this.player, T = p.tepis, ok = this.tepisKena(e);
    if (ok) {
      T.used = true; p.tepis = null; p.ilmuT = 0;
      for (const o of this.enemies) {
        if (o.dead) continue;
        const r = this.bal.enemies[o.type].radius, d = dist(o, p);
        if (d < T.radius + r && (d < r + 4 || ((o.x - p.x) * p.face[0] + (o.y - p.y) * p.face[1]) / d >= Math.cos((T.arc * Math.PI) / 360))) this.strike(o, T.power);
      }
      this.emit('tepis', { x: p.x, y: p.y, r: T.radius });
    }
    if (e.latih) { p.inv = Math.max(p.inv, 0.3); return; }
    this.hurt(raw, e, ok ? 1 - T.kurang : 1);
  }

  updateDash(dt) {
    const p = this.player, d = p.dash, t = Math.min(dt, d.t), n = Math.ceil((d.speed * t) / 4) || 1;
    for (let i = 0; i < n; i++) { // langkah kecil supaya tak tembus pagar
      this.move(p, (d.dir[0] * d.speed * t) / n, (d.dir[1] * d.speed * t) / n, this.bal.player.radius);
      if (d.hit) { d.x = p.x; d.y = p.y; this.sweep(d, d.width); }
    }
    if ((d.t -= dt) <= 0) { p.dash = null; if (d.serong) this.serongPotong(d.serong); }
  }

  updateWaves(dt) {
    for (const w of this.waves) { w.x += w.dir[0] * w.speed * dt; w.y += w.dir[1] * w.speed * dt; w.t -= dt; this.sweep(w, w.radius); }
    this.waves = this.waves.filter((w) => w.t > 0);
  }

  hurt(raw, from, k = 1) {
    const p = this.player, dmg = Math.max(1, Math.round(Math.max(0, raw - this.def) * k)), d = dist(p, from) || 1;
    p.hp -= dmg; p.inv = this.bal.player.invuln;
    p.kx = ((p.x - from.x) / d) * 190; p.ky = ((p.y - from.y) / d) * 190;
    this.emit('hurt', { dmg });
    if (p.hp <= 0) this.die();
  }

  kill(e) {
    const b = this.bal.enemies[e.type], p = this.player;
    e.dead = 0.001; e.kx = e.ky = 0; e.slam = e.charge = null;
    const D = this.derive(), n = b.gold[0] + Math.floor(this.rand() * (b.gold[1] - b.gold[0] + 1)) + (b.gold[1] ? D.gold : 0);
    for (let i = 0; i < n; i++) this.drop('coin', e);
    for (const [id, chance] of e.temp ? [] : b.drops) {
      const owned = this.items[id].slot && (p.bag[id] || this.pickups.some((c) => c.type === id));
      if (!owned && this.rand() < chance * D.luck) this.drop(id, e);
    }
    if (b.bahan && !e.temp) this.loot(e, ...b.bahan);
    if (b.liar && e.key) this.mati[e.key] = this.time;
    this.emit('kill', e);
    this.gainXp(b.xp);
    this.notify('kill', e.type);
  }

  gainXp(n) {
    const p = this.player;
    p.xp += n;
    while (p.xp >= this.xpNeed) { // asas tahap kekal (+HP, +ATK); mata latihan bebas sehingga tahap had
      p.xp -= this.xpNeed; p.level++;
      p.maxHp += this.bal.level.hp; p.atk += this.bal.level.atk;
      const pts = p.level <= this.bal.stat.untilLevel ? this.bal.stat.perLevel : 0;
      p.mata += pts; p.hp = this.maxHp;
      this.emit('level', { mata: pts });
    }
  }

  drop(type, e) {
    for (let i = 0; i < 8; i++) {
      const a = this.rand() * 7, r = 4 + this.rand() * 14, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
      if (!this.blocked(x, y, 3)) return this.pickups.push({ type, x, y, t: 0 });
    }
    this.pickups.push({ type, x: e.x, y: e.y, t: 0 });
  }

  updateEnemy(e, dt) {
    const b = this.bal.enemies[e.type], p = this.player;
    if (b.still) { e.hurt = Math.max(0, e.hurt - dt); if (e.dead) e.dead += dt; else if (b.serang) this.updatePukul(e, b, dt); return; } // sasaran latihan
    if (e.lambat > 0 && !e.dead) { e.lambat -= dt; dt *= 0.65; } // Paut: musuh biasa perlahan 35%
    if (e.dead) {
      e.dead += dt;
      if (b.respawn && e.dead > b.respawn && dist(e.home, p) > 170) { Object.assign(e, this.spawn({ type: e.type, key: e.key, ...e.home })); delete this.mati[e.key]; }
      return;
    }
    e.hurt = Math.max(0, e.hurt - dt);
    if (b.belut) return this.updateBelut(e, b, dist(e, p), dt);
    if (b.waris) return this.updateWaris(e, b, dist(e, p), dt);
    this.knock(e, dt, b.charge ? 10 : b.radius * 0.7); // mesti sama dengan radius gerakan
    const d = dist(e, p), far = dist(e, e.home);
    if (b.sekam) return this.updateSekam(e, b, d, dt);
    if (b.kait) return this.updateKait(e, b, d, dt);
    if (b.serang) return this.updateLiar(e, b, d, far, dt);
    if (b.charge) return this.updateCharger(e, b, d, dt);
    if (b.shoot && this.updateShooter(e, b, d, dt)) return;
    if (b.slam && this.updateSlam(e, b, d, far, dt)) return;
    e.hop -= dt;
    if (e.hop <= 0) { // lompat sekali, rehat sekejap
      e.hop = 1.0 + this.rand() * 0.25;
      let tx, ty, s = b.speed * 1.7;
      if (d < b.sight && far < 190) {
        tx = p.x - e.x; ty = p.y - e.y;
        if (b.shoot && d < 75) { tx = -tx; ty = -ty; } // penembak jaga jarak
        else if (b.shoot && d < 115) [tx, ty] = [-ty, tx];
      }
      else if (far > 40) { tx = e.home.x - e.x; ty = e.home.y - e.y; }
      else { const a = this.rand() * 7; tx = Math.cos(a); ty = Math.sin(a); s *= 0.5; }
      const l = Math.hypot(tx, ty) || 1;
      e.face = [tx / l, ty / l]; e.vx = e.face[0] * s; e.vy = e.face[1] * s;
    }
    const air = (e.hop - 0.45) / 0.55; // >0 semasa di udara
    e.z = air > 0 && air < 1 ? Math.sin(air * Math.PI) * (e.type === 'boss' ? 12 : 7) : 0;
    if (air > 0 && air < 1) this.move(e, e.vx * dt, e.vy * dt, b.radius * 0.7);
    this.touch(e, b, d);
  }

  touch(e, b, d) { if (d < b.radius + 5 && this.player.inv <= 0 && this.player.ghost <= 0) this.pukulDepan(e, b.atk); }

  // Katak: berhenti, kembungkan badan, kemudian ludah. Pulangkan true semasa membidik.
  updateShooter(e, b, d, dt) {
    const c = b.shoot, p = this.player;
    if (d > b.sight && !e.aim) return false;
    e.shootCd -= dt;
    if (e.shootCd > c.aim || (!e.aim && e.z > 0)) return false;
    e.aim = true; e.z = 0; e.face = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)];
    if (e.shootCd <= 0) {
      e.aim = false; e.shootCd = c.every; e.hop = 0.5;
      this.shots.push({ x: e.x + e.face[0] * 9, y: e.y + e.face[1] * 9, dir: [...e.face], speed: c.speed, t: c.life, atk: c.atk });
      this.emit('spit', e);
    }
    this.touch(e, b, d);
    return true;
  }

  // Buaya: tanda lorong di tanah, terkam lurus, kemudian pening. Bila mengamuk, terkam dua kali.
  updateCharger(e, b, d, dt) {
    if (dist(e, e.home) > 200 || this.blocked(e.x, e.y, 1)) Object.assign(e, { x: e.home.x, y: e.home.y, charge: null, chargeCd: 2 }); // jangan sampai hilang dari sarang
    const c = b.charge, p = this.player;
    if (e.rest > 0) { e.rest -= dt; return this.touch(e, b, d); }
    if (e.hp < e.maxHp / 2 && !e.raged) { e.raged = true; this.emit('rage', e); }
    const s = e.charge;
    if (!s) {
      if (d < b.sight) {
        const k = 1 - Math.exp(-5 * dt), l = d || 1;
        let fx = e.face[0] + ((p.x - e.x) / l - e.face[0]) * k, fy = e.face[1] + ((p.y - e.y) / l - e.face[1]) * k;
        const m = Math.hypot(fx, fy) || 1; e.face = [fx / m, fy / m];
        if (d > b.radius + 8) { this.move(e, e.face[0] * b.speed * dt, e.face[1] * b.speed * dt, 10); e.walk += dt * 6; }
        if ((e.chargeCd -= dt) <= 0) this.startCharge(e, c, c.wind, e.raged ? 1 : 0);
      }
      return this.touch(e, b, d);
    }
    s.t += dt;
    if (s.t < s.wind) return this.touch(e, b, d);
    const step = c.speed * dt, x = e.x, y = e.y;
    this.move(e, s.dir[0] * step, s.dir[1] * step, 10);
    s.gone += step;
    if (dist(e, p) < b.radius + c.width * 0.5 && p.ghost <= 0 && p.inv <= 0) this.hurt(c.atk, e);
    if (s.gone < c.length && Math.hypot(e.x - x, e.y - y) > step * 0.3) return;
    e.charge = null;
    if (s.chain) return this.startCharge(e, c, c.chainWind, s.chain - 1);
    e.rest = c.rest; e.chargeCd = c.every; this.emit('dizzy', e);
  }

  startCharge(e, c, wind, chain) {
    const p = this.player, d = dist(e, p) || 1, dir = [(p.x - e.x) / d, (p.y - e.y) / d];
    e.face = [...dir]; e.charge = { t: 0, wind, dir, chain, gone: 0 };
    this.emit('charge', e);
  }

  // Raja: tanda bulatan di tanah, lompat, hentam. Pulangkan true semasa serangan berjalan.
  updateSlam(e, b, d, far, dt) {
    const c = b.slam, p = this.player, rage = e.hp < e.maxHp / 2;
    if (rage && !e.raged) {
      e.raged = true; this.emit('rage', e);
      for (let i = 0; i < c.adds; i++) {
        const a = (i / c.adds) * Math.PI * 2, x = e.x + Math.cos(a) * 34, y = e.y + Math.sin(a) * 34;
        if (!this.blocked(x, y, 6)) this.enemies.push(Object.assign(this.spawn({ type: 'slime', x, y }), { temp: true }));
      }
    }
    const s = e.slam;
    if (!s) {
      e.slamCd -= dt;
      if (e.slamCd > 0 || d > b.sight || far > 190) return false;
      let x = p.x, y = p.y; // cari tempat mendarat yang muat badan
      for (let i = 0; i < 12 && this.blocked(x, y, 11); i++) { x += (e.x - x) * 0.15; y += (e.y - y) * 0.15; }
      e.slam = { t: 0, x, y, from: null, radius: c.radius }; e.z = 0;
      this.emit('charge', e);
      return true;
    }
    s.t += dt;
    if (s.t < c.charge) return true;
    s.from ||= { x: e.x, y: e.y };
    const u = Math.min(1, (s.t - c.charge) / c.leap);
    e.x = s.from.x + (s.x - s.from.x) * u; e.y = s.from.y + (s.y - s.from.y) * u; e.z = Math.sin(u * Math.PI) * 44;
    if (u < 1) return true;
    e.slam = null; e.z = 0; e.hop = 1; e.vx = e.vy = 0; e.slamCd = rage ? c.rageEvery : c.every;
    this.emit('slam', e);
    if (dist(e, p) < c.radius && p.ghost <= 0 && p.inv <= 0) this.hurt(c.atk, e);
    return true;
  }

  // ---- Penjaga Sekam (Bab 3): dua sapuan galah, kembali ke pusat, lingkar sekam dan denyut, ikatan terjulur ----
  // Tiada kerosakan sentuhan. Denyut kena seluruh pelantar kecuali bayang di belakang tiang (garis pusat ke pemain).
  // fasa: null diam (boleh berundur), 'sapu', 'pulang', 'lingkar', 'ikatan', 'balik' (pemain keluar pelantar)
  pelantar(o) { const Z = this.map.zon?.jelapang; return !Z || (o.x >= Z[0] && o.x < Z[2] && o.y >= Z[1] && o.y < Z[3]); }
  berlindung(o, c, r = this.bal.enemies.penjaga_sekam?.sekam.tiang || 12) {
    const vx = o.x - c.x, vy = o.y - c.y, L = vx * vx + vy * vy || 1;
    return this.objects.some((q) => {
      if (q.type !== 'tiang_jelapang') return false;
      const t = ((q.x - c.x) * vx + (q.y - c.y) * vy) / L;
      return t > 0 && t < 1 && Math.hypot(c.x + vx * t - q.x, c.y + vy * t - q.y) < r;
    });
  }
  updateSekam(e, b, d, dt) {
    const S = b.sekam, p = this.player, a = e.act, home = e.home;
    const walk = (tx, ty, sp) => { const l = Math.hypot(tx - e.x, ty - e.y) || 1; e.face = [(tx - e.x) / l, (ty - e.y) / l]; this.move(e, e.face[0] * sp * dt, e.face[1] * sp * dt, b.radius * 0.7); e.moving = true; e.walk += (dt * sp) / 7; return l; };
    e.moving = false;
    if (e.fasa && e.fasa !== 'balik' && (!this.pelantar(p) || p.hp <= 0)) Object.assign(e, { fasa: 'balik', act: null, lemah: 0 }); // pemain keluar: kembali, HP kekal
    if (!e.fasa || e.fasa === 'balik') {
      if (dist(e, home) > 3) walk(home.x, home.y, b.speed * 1.6); else if (e.fasa) e.fasa = null;
      if (this.pelantar(p) && d < S.jaga) Object.assign(e, { fasa: 'sapu', sapu: 0, kejar: 0, act: null, lemah: 0 });
      return;
    }
    if (e.fasa === 'sapu') {
      if (a) {
        a.t += dt;
        const s = b.serang;
        if (a.fase === 'amaran') { if (a.t >= s.wind) { a.fase = 'serang'; a.t = 0; a.from = { x: e.x, y: e.y }; this.emit('liarSerang', e); } return; }
        if (a.fase === 'serang') { if (!a.hit && this.liarKena(e, b, a)) { a.hit = true; this.pukulDepan(e, b.atk); } if (a.t >= s.time) { a.fase = 'pulih'; a.t = 0; } return; }
        if (a.t >= s.rest) { e.act = null; if (++e.sapu >= S.sapu) e.fasa = 'pulang'; }
        return;
      }
      if (d <= b.serang.radius * 0.75 || e.kejar >= S.kejar) { // dekat, atau sudah lama mengejar: sapu juga
        const dir = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)];
        e.face = [...dir]; e.act = { fase: 'amaran', t: 0, dir, hit: false }; e.kejar = 0;
        return this.emit('amaran', e);
      }
      e.kejar += dt; walk(p.x, p.y, b.speed);
      return;
    }
    if (e.fasa === 'pulang') { if (walk(home.x, home.y, b.speed * 1.6) < 3) { Object.assign(e, { fasa: 'lingkar', t: 0, x: home.x, y: home.y }); this.emit('lingkar', e); } return; }
    e.t += dt;
    if (e.fasa === 'lingkar' && e.t >= S.lingkar) {
      const kena = this.pelantar(p) && !this.berlindung(p, e);
      if (kena) this.hurt(S.denyut, e);
      Object.assign(e, { fasa: 'ikatan', t: 0, lemah: S.lemah });
      this.emit('denyut', { e, kena });
    } else if (e.fasa === 'ikatan' && e.t >= S.ikatan) Object.assign(e, { fasa: 'sapu', t: 0, sapu: 0, kejar: 0, lemah: 0 });
  }
  // bos berdekatan dan sedang bertarung (Penjaga Sekam diam tidak dikira): bar HP dan lapisan muzik tempur
  get bossNear() {
    const p = this.player, e = this.enemies.find((x) => this.bal.enemies[x.type].boss && !x.dead);
    const b = e && this.bal.enemies[e.type];
    return e && b.bar !== false && Math.hypot(e.x - p.x, e.y - p.y) < 190 && (!(b.sekam || b.belut || b.waris) || (e.fasa && e.fasa !== 'kalah')) ? e : null;
  }
  // Si Bertopeng sedang menyerang (lagu kait; tiada bar HP atau lapisan tempur)
  get tempur() { return this.enemies.some((e) => this.bal.enemies[e.type].kait && !e.dead && ['bidik', 'kunci', 'undur', 'sangkut'].includes(e.fasa)); }

  // ---- Si Bertopeng (Bab 4): tiada bar HP, tiada ganjaran. Kitaran 3 s: bidik ikut pemain (1 s), kunci lorong 16 lebar,
  // kait tiba 0.6 s kemudian, kemudian berundur ke pintu air dan kembali. Dalam lorong = 15 + tarikan 16 unit ke arahnya;
  // di luar lorong atau sedang kebal (elak) = satu elakan. Dua elakan: kait tersangkut pada palang, cincin terbelah, dia lari.
  // fasa: null (diam), 'bidik', 'kunci', 'undur', 'sangkut', 'lari'
  pentas(o) { const Z = this.map.zon?.pentas; return !!Z && o.x >= Z[0] && o.x < Z[2] && o.y >= Z[1] && o.y < Z[3] - 16; }
  get topeng() { return this.enemies.find((e) => this.bal.enemies[e.type].kait && !e.dead) || null; }
  // masuk pentas semasa langkah bertahan: adegan rentak sekali (Langkau), kemudian kitaran bermula; ulang terus selepas pengsan
  mulaPentas() {
    const e = this.topeng, p = this.player;
    if (!e || e.fasa || !this.pentas(p) || !this.misi.find('bertahan', e.type).length) return;
    if (this.kaitLihat) this.mulaKait();
    else if (!this.kaitTunggu) { this.kaitTunggu = true; p.moving = false; this.emit('kaitAdegan', e); }
  }
  mulaKait() { const e = this.topeng; this.kaitLihat = true; this.kaitTunggu = false; if (e && !e.fasa) Object.assign(e, { fasa: 'bidik', t: 0, act: null }); }
  // titik tersangkut pada palang paling dekat dengan lorong kait
  palangDi(e, dir) {
    const q = this.objects.find((o) => o.type === 'palang');
    if (!q) return { x: e.x + dir[0] * 40, y: e.y + dir[1] * 40 };
    const t = Math.max(0, ((q.x - e.x) * dir[0] + (q.y - e.y) * dir[1]));
    return { x: Math.max(q.x - 20, Math.min(q.x + 20, e.x + dir[0] * t)), y: q.y };
  }
  updateKait(e, b, d, dt) {
    const K = b.kait, p = this.player, home = e.home, st = this.misi.find('bertahan', e.type)[0]?.step;
    const walk = (tx, ty, sp) => { const l = Math.hypot(tx - e.x, ty - e.y) || 1; if (l > 1) { e.face = [(tx - e.x) / l, (ty - e.y) / l]; this.move(e, e.face[0] * Math.min(l, sp * dt), e.face[1] * Math.min(l, sp * dt), 4); e.moving = true; e.walk += (dt * sp) / 7; } return l; };
    e.moving = false;
    if (e.fasa === 'lari') { // keluar ikut pintu air, hilang tanpa ganjaran
      const q = this.objects.find((o) => o.type === 'pintu_air') || home;
      if (walk(q.x, q.y + 12, b.speed * 1.5) < 3) { e.dead = 0.001; e.fasa = null; this.emit('lolos', e); } // pintu dalam dinding utara: hilang di ambangnya
      return;
    }
    if (e.fasa === 'sangkut') {
      e.t += dt;
      if (e.t >= 0.9 && st) { e.fasa = 'lari'; e.act = null; this.advance(st.id); } // langkah selesai: baris dan sisipan cincin, kemudian dia lari
      return;
    }
    if (!e.fasa || !st) { if (Math.hypot(e.x - home.x, e.y - home.y) > 3) walk(home.x, home.y, b.speed); return; }
    if (!this.pentas(p) || p.hp <= 0) { Object.assign(e, { fasa: null, act: null, t: 0 }); return; } // keluar pentas: dia kembali ke tempat
    e.t += dt;
    const l = d || 1, aim = [(p.x - e.x) / l, (p.y - e.y) / l];
    if (e.fasa === 'bidik') {
      e.face = aim; e.act = { fase: 'bidik', dir: aim, from: { x: e.x, y: e.y }, panjang: Math.max(K.panjang, d + 12), t: e.t };
      if (e.t >= K.bidik) { e.fasa = 'kunci'; e.act.fase = 'kunci'; this.emit('siul', e); }
      return;
    }
    const a = e.act;
    if (e.fasa === 'kunci') {
      a.t = e.t;
      if (e.t < K.bidik + K.tiba) return;
      const R = this.bal.player.radius, dx = p.x - a.from.x, dy = p.y - a.from.y, along = dx * a.dir[0] + dy * a.dir[1], side = Math.abs(-dx * a.dir[1] + dy * a.dir[0]);
      const dalam = along > -R && along < a.panjang + R && side < K.lebar / 2 + R;
      if (dalam && p.inv <= 0 && p.ghost <= 0) {
        this.hurt(b.atk, e);
        if (!e.fasa) return; // pengsan: die() sudah menetapkan semula pertarungan
        { p.kx = -a.dir[0] * K.tarik * 9; p.ky = -a.dir[1] * K.tarik * 9; } // ditarik ke arahnya (knock reput 9/s)
        this.emit('kaitKena', e);
      } else if (this.misi.count(st.id) + 1 >= K.elak) {
        Object.assign(e, { fasa: 'sangkut', t: 0 }); a.fase = 'sangkut'; a.sangkut = this.palangDi(e, a.dir);
        this.emit('elak', { e, n: K.elak, of: K.elak }); this.emit('sangkut', a.sangkut);
        return;
      } else { this.advance(st.id); this.emit('elak', { e, n: this.misi.count(st.id), of: K.elak }); }
      e.fasa = 'undur'; a.fase = 'tarik';
      return;
    }
    if (e.fasa === 'undur') { // berundur ke arah pintu air, kemudian melangkah kembali
      if (e.t < K.bidik + K.tiba + 0.3) a.t = e.t; else e.act = null;
      if (e.t < K.bidik + K.tiba + 0.8) walk(home.x, home.y - 22, b.speed); else walk(home.x, home.y, b.speed);
      if (e.t >= K.kitar) Object.assign(e, { fasa: 'bidik', t: 0, act: null });
    }
  }

  // ---- Waris Tambang (Bab 6): dasar perigi, tiga babak ----
  // Sebelum pengakuan: berdiri bertopeng di batu, tidak menyerang. Pertarungan bermula bila pemain masuk arena selepas muka_buka.
  // Babak 1 (HP 360): bidik kait 1 s, kait menarik hingga 48 unit tanpa kerosakan (berhenti di halangan), bulatan hentak 46 dikunci,
  //   dentum selepas 1 s (ATK 20), rehat 1.8 s. HP habis: baki kerosakan dihentikan, babak 2.
  // Babak 2 (tiga simpul, galah_lumpuh 3): dari pusat garis terkam melalui pemain, kunci 0.75 s, derap, terkam 1.25 s pada 300
  //   hingga tiang pertama di laluan (kait tersangkut, simpul putus, tiang jadi tunggul) atau tepi arena; kena pemain dahulu:
  //   21 ATK dan terkam berhenti. Kembali ke pusat selepas 2 s. Dua kali gagal: petua.
  // Babak 3 (cap_pecah 3): cap diangkat 2.8 s; satu serangan biasa = satu kepingan (paling banyak satu setiap hayunan). Masa tamat:
  //   hentak babak 1 sekali, kemudian cap dibuka semula; retakan kekal. Kepingan ketiga: semua bahaya berhenti ('kalah').
  // Titik sambung: sebelum galah (HP penuh, tiang tegak), selepas galah_lumpuh (babak 3, tunggul). Keluar arena = mula semula.
  perigiArena(o) { const Z = this.map.zon?.perigi; return !!Z && o.x >= Z[0] && o.x < Z[2] && o.y >= Z[1] && o.y < Z[3]; }
  get waris() { return this.enemies.find((e) => this.bal.enemies[e.type].waris && !e.dead) || null; }
  get akhir() { const e = this.waris; return !!e && !!e.fasa && e.fasa !== 'kalah'; }
  tiangRata(o) { return this.misi.done('galah_lumpuh') || !!this.waris?.patah?.includes(o.tiang); }
  warisTepis(e) {
    if (e.babak === 3 && e.fasa === 'cap' && this.biasa && e.capHayun !== this.hayun) { // cap: satu kepingan setiap hayunan
      e.capHayun = this.hayun; e.hurt = 0.18;
      const st = this.misi.find('bertahan', e.type)[0]?.step;
      if (st?.id === 'cap_pecah') { const n = this.misi.count(st.id) + 1; this.emit('capRetak', { e, n, of: st.count }); this.advance(st.id); }
      return true;
    }
    if (e.babak === 1 && e.fasa && e.fasa !== 'balik') return false; // babak 1: HP
    e.hurt = 0.1; this.emit('percik', e); return true; // galah menepis
  }
  wMula(e) {
    Object.assign(e, { babak: this.misi.done('galah_lumpuh') ? 3 : 1, fasa: 'balik', t: 0, act: null, hp: e.maxHp, patah: [], gagal: 0, petua: false, cap: null });
    this.emit('warisMula', e);
  }
  wReset(e) {
    Object.assign(e, this.spawn(this.map.boss), { patah: [] });
    for (const id of ['galah_lumpuh', 'cap_pecah']) delete this.misi.kiraan[id];
  }
  wBabak2(e) { e.hp = 0; Object.assign(e, { babak: 2, fasa: 'balik', t: 0, act: null }); this.emit('babak', { e, n: 2 }); }
  // panjang lorong terkam: tiang tegak pertama dalam laluan (kait tersangkut) atau tepi arena
  wLorong(e, dir) {
    const [x0, y0, x1, y1] = this.map.arena.tepi, W = this.bal.enemies[e.type].waris;
    const ke = (v, a, b) => (v > 0 ? b / v : v < 0 ? a / v : Infinity);
    let best = { jauh: Math.max(0, Math.min(ke(dir[0], x0 - e.x, x1 - e.x), ke(dir[1], y0 - e.y, y1 - e.y))), tiang: null };
    for (const o of this.objects) if (o.type === 'tiang_arena' && !this.tiangRata(o)) {
      const dx = o.x - e.x, dy = o.y - e.y, along = dx * dir[0] + dy * dir[1], side = Math.abs(-dx * dir[1] + dy * dir[0]);
      if (along > 0 && side < W.lorong / 2 + W.tiang && along - W.tiang < best.jauh) best = { jauh: Math.max(0, along - W.tiang), tiang: o.tiang };
    }
    return best;
  }
  wGagal(e) {
    const W = this.bal.enemies[e.type].waris;
    e.gagal++; Object.assign(e, { fasa: 'pulih', t: 0 });
    if (e.gagal >= W.petua && !e.petua) { e.petua = true; this.emit('petua', this.misi.steps.galah_lumpuh.petua); }
  }
  updateWaris(e, b, d, dt) {
    const W = b.waris, p = this.player, m = this.misi, R = this.bal.player.radius;
    const walk = (tx, ty, sp) => { const l = Math.hypot(tx - e.x, ty - e.y) || 1; if (l > 1) { e.face = [(tx - e.x) / l, (ty - e.y) / l]; this.move(e, e.face[0] * Math.min(l, sp * dt), e.face[1] * Math.min(l, sp * dt), 4); e.moving = true; e.walk += (dt * sp) / 7; } return l; };
    e.moving = false;
    if (e.fasa === 'kalah') return;
    if (!e.fasa) { // menunggu di batu; boleh berundur sebelum bertarung
      if (Math.hypot(e.x - e.home.x, e.y - e.home.y) > 3) walk(e.home.x, e.home.y, b.speed); else e.face = [0, 1];
      if (m.done('muka_buka') && !m.done('cap_pecah') && this.perigiArena(p) && p.hp > 0 && !this.henti) this.wMula(e);
      return;
    }
    if (!this.perigiArena(p) || p.hp <= 0) { this.wReset(e); this.emit('warisBalik', e); return; } // keluar arena: kembali ke titik simpan
    e.t += dt;
    const l = d || 1, aim = [(p.x - e.x) / l, (p.y - e.y) / l];
    if (e.fasa === 'balik') {
      e.act = null; if (m.done('galah_lumpuh')) e.babak = 3;
      if (walk(e.home.x, e.home.y, b.speed * 1.4) < 3) { Object.assign(e, { fasa: e.babak === 1 ? 'bidik' : e.babak === 2 ? 'garis' : 'cap', t: 0, cap: null }); if (e.fasa === 'cap') this.emit('capNaik', e); }
      return;
    }
    // babak 1: kait dan hentak (hentak juga diulang bila cap sempat diturunkan)
    if (e.fasa === 'bidik') {
      e.face = aim; e.act = { fase: 'bidik', dir: aim, from: { x: e.x, y: e.y }, panjang: W.panjang, t: e.t };
      if (e.t >= W.bidik) { Object.assign(e, { fasa: 'kait', t: 0 }); e.act.fase = 'kunci'; this.emit('siul', e); }
      return;
    }
    if (e.fasa === 'kait') {
      if (e.t < W.tiba) return;
      const a = e.act, dx = p.x - a.from.x, dy = p.y - a.from.y, along = dx * a.dir[0] + dy * a.dir[1], side = Math.abs(-dx * a.dir[1] + dy * a.dir[0]);
      if (along > -R && along < a.panjang + R && side < W.lebar / 2 + R && p.ghost <= 0) { // ditarik ke arahnya tanpa kerosakan, berhenti di halangan (knock)
        const k = Math.min(W.tarik, Math.max(0, along - b.radius - R - 6)); p.kx = -a.dir[0] * k * 9; p.ky = -a.dir[1] * k * 9; a.tarik = k; this.emit('tarik', e);
      }
      a.fase = 'tarik'; Object.assign(e, { fasa: 'angkat', t: 0 }); e.act = { fase: 'angkat', x: e.x, y: e.y, r: W.hentak, t: 0, dir: a.dir, from: a.from, panjang: a.panjang, tarikT: 0.25, tarik: a.tarik };
      this.emit('angkat', e);
      return;
    }
    if (e.fasa === 'angkat') {
      e.act.t = e.t;
      if (e.t < W.angkat) return;
      this.emit('dentum', e);
      if (Math.hypot(p.x - e.x, p.y - e.y) < W.hentak + R && p.ghost <= 0 && p.inv <= 0) { this.hurt(b.atk, e); if (!e.fasa) return; }
      Object.assign(e, { fasa: 'rehat', t: 0 }); e.act = { fase: 'dentum', x: e.x, y: e.y, r: W.hentak, t: 0 };
      return;
    }
    if (e.fasa === 'rehat') {
      if (e.act) { e.act.t = e.t; if (e.t > 0.35) e.act = null; }
      e.face = aim;
      if (e.t >= W.rehat) { Object.assign(e, { fasa: e.babak === 3 ? 'cap' : 'bidik', t: 0, act: null }); if (e.fasa === 'cap') this.emit('capNaik', e); }
      return;
    }
    // babak 2: tiga tiang
    if (e.fasa === 'garis') {
      if (e.t < W.kunci) e.face = aim;
      const L = this.wLorong(e, e.face);
      e.act = { fase: e.t < W.kunci ? 'garis' : 'kunci', dir: [...e.face], from: { x: e.x, y: e.y }, jauh: L.jauh, tiang: L.tiang, t: e.t, gone: 0 };
      if (e.t >= W.kunci && !e.kunci) { e.kunci = true; this.emit('garisKunci', e); }
      if (e.t >= W.terkam - 0.3 && !e.derap) { e.derap = true; this.emit('derap', e); }
      if (e.t >= W.terkam) { Object.assign(e, { fasa: 'terkam', t: 0, kunci: false, derap: false }); e.act.fase = 'terkam'; this.emit('terkam', e); }
      return;
    }
    if (e.fasa === 'terkam') {
      const a = e.act, want = Math.min(a.jauh, W.laju * e.t), dx = p.x - a.from.x, dy = p.y - a.from.y, along = dx * a.dir[0] + dy * a.dir[1], side = Math.abs(-dx * a.dir[1] + dy * a.dir[0]);
      if (p.ghost <= 0 && p.inv <= 0 && side < W.lorong / 2 + R && along > a.gone - R && along < want + b.radius + R) { // pemain di laluan dahulu
        const g = Math.max(a.gone, Math.min(want, along - b.radius - R)); a.gone = g; e.x = a.from.x + a.dir[0] * g; e.y = a.from.y + a.dir[1] * g; a.fase = 'henti';
        this.hurt(W.atkTerkam, e); if (!e.fasa) return;
        this.wGagal(e); return;
      }
      a.gone = want; e.x = a.from.x + a.dir[0] * want; e.y = a.from.y + a.dir[1] * want;
      if (want < a.jauh) return;
      a.fase = 'henti';
      if (a.tiang) { // kait tersangkut pada tiang: satu simpul putus, tiang jadi tunggul rata
        e.patah.push(a.tiang); const o = this.objects.find((x) => x.tiang === a.tiang);
        Object.assign(e, { fasa: 'sangkut', t: 0, gagal: 0 }); this.emit('tiangPatah', o || e);
        const st = m.find('bertahan', e.type)[0]?.step; if (st?.id === 'galah_lumpuh') this.advance(st.id);
      } else this.wGagal(e);
      return;
    }
    if (e.fasa === 'sangkut' || e.fasa === 'pulih') { if (e.t > 0.5) e.act = null; if (e.t >= W.balik) Object.assign(e, { fasa: 'balik', t: 0 }); return; }
    // babak 3: cap
    if (e.fasa === 'cap') {
      e.face = aim; e.act = null; e.cap = { t: e.t, n: m.count('cap_pecah') };
      if (e.t >= W.cap) { e.cap = null; Object.assign(e, { fasa: 'angkat', t: 0 }); e.act = { fase: 'angkat', x: e.x, y: e.y, r: W.hentak, t: 0 }; this.emit('capTurun', e); }
    }
  }

  // ---- Belut Gergasi (Bab 5): kolam air cetek dengan tiga pelantar kering ----
  // fasa: null (diam di sarang), 'selam' (berenang ke tempat 140-176 dari pemain, tak boleh diserang), 'riak' (1.2 s, arah
  // dikunci pada 0.7 s), 'sambar' (176 unit pada laju 300, lebar 24; kena hanya kalau pemain berdiri dalam air),
  // 'terdampar' (kepala di tepi pelantar terdekat dengan pemain, 2.5 s, x1.5), 'timbul' (1.5 s, x1), kemudian selam semula.
  // Pemain keluar kolam: belut kembali ke sarang, HP kekal.
  kolam(o) { const Z = this.map.zon?.kolam; return !!Z && o.x >= Z[0] && o.x < Z[2] && o.y >= Z[1] && o.y < Z[3]; }
  jubin(x, y) { const T = this.map.tile; return this.map.ground[Math.floor(y / T)]?.[Math.floor(x / T)]; }
  dalamAir(o) { return this.jubin(o.x, o.y) === 'a'; }
  belutTimbul(e) { return e.fasa === 'terdampar' || e.fasa === 'timbul'; }
  // titik air betul-betul di tepi pelantar yang paling dekat dengan o
  tepiPelantar(o) {
    const P = this.map.pelantar, h = P.separuh;
    let best = null, bd = Infinity;
    for (const [cx, cy] of P.pusat) {
      let qx = Math.max(cx - h, Math.min(cx + h, o.x)), qy = Math.max(cy - h, Math.min(cy + h, o.y)), nx = o.x - qx, ny = o.y - qy;
      if (!nx && !ny) { // di atas pelantar: sisi paling dekat
        const s = [[o.x - (cx - h), -1, 0], [cx + h - o.x, 1, 0], [o.y - (cy - h), 0, -1], [cy + h - o.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        [nx, ny] = [s[1], s[2]]; if (nx) qx = cx + nx * h; else qy = cy + ny * h;
      }
      const l = Math.hypot(nx, ny) || 1, d = Math.hypot(o.x - qx, o.y - qy);
      if (d < bd) { bd = d; best = { x: qx + (nx / l) * 9, y: qy + (ny / l) * 9, face: [-nx / l, -ny / l] }; }
    }
    return best;
  }
  // tempat timbul seterusnya: air cetek 140-176 unit dari pemain, jauh dari pelantar
  belutTempat(e, B) {
    const p = this.player, Z = this.map.zon.kolam;
    for (let i = 0; i < 24; i++) {
      const a = this.rand() * Math.PI * 2, r = B.jarak[0] + this.rand() * (B.jarak[1] - B.jarak[0]), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (x < Z[0] + 12 || x > Z[2] - 12 || y < Z[1] + 12 || y > Z[3] - 12) continue;
      if ([[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].every(([u, v]) => this.jubin(x + u, y + v) === 'a')) return { x, y };
    }
    return { ...e.home };
  }
  updateBelut(e, b, d, dt) {
    const B = b.belut, p = this.player, a = e.act;
    e.moving = false;
    if (!this.kolam(p) || p.hp <= 0) { // pemain keluar kolam: kembali ke sarang
      if (e.fasa) { Object.assign(e, { fasa: null, act: null, lemah: 0, t: 0 }); this.emit('belutBalik', e); }
      const l = dist(e, e.home), s = Math.min(l, B.renang * dt);
      if (l > 1) { e.x += ((e.home.x - e.x) / l) * s; e.y += ((e.home.y - e.y) / l) * s; }
      return;
    }
    if (!e.fasa) Object.assign(e, { fasa: 'selam', t: 0, lemah: 0, act: null, ke: this.belutTempat(e, B) });
    e.t += dt;
    if (e.fasa === 'selam') {
      const l = dist(e, e.ke), s = Math.min(l, B.renang * dt);
      if (l > 1) { e.face = [(e.ke.x - e.x) / l, (e.ke.y - e.y) / l]; e.x += e.face[0] * s; e.y += e.face[1] * s; e.moving = true; }
      else if (e.t >= B.selam) {
        const dir = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)];
        Object.assign(e, { fasa: 'riak', t: 0, face: dir, act: { fase: 'riak', dir, from: { x: e.x, y: e.y }, t: 0, kunci: false } });
        this.emit('riak', e);
      }
      return;
    }
    if (e.fasa === 'riak') {
      a.t = e.t;
      if (e.t < B.kunci) { a.dir = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)]; e.face = a.dir; } // ikut pemain sehingga dikunci
      else if (!a.kunci) { a.kunci = true; this.emit('riakKunci', e); }
      if (e.t >= B.riak) { Object.assign(a, { fase: 'sambar', gone: 0, hit: false }); Object.assign(e, { fasa: 'sambar', t: 0 }); this.emit('sambar', e); }
      return;
    }
    if (e.fasa === 'sambar') {
      const want = Math.min(B.sambar, B.laju * e.t), n = Math.max(1, Math.ceil((want - a.gone) / 3)), q = (want - a.gone) / n;
      for (let i = 0; i < n && !a.stop; i++) {
        const x = e.x + a.dir[0] * q, y = e.y + a.dir[1] * q;
        if (this.jubin(x + a.dir[0] * 6, y + a.dir[1] * 6) !== 'a') { a.stop = true; break; } // kepala sampai ke pelantar atau dinding
        e.x = x; e.y = y; a.gone += q;
      }
      const R = this.bal.player.radius, dx = p.x - a.from.x, dy = p.y - a.from.y, along = dx * a.dir[0] + dy * a.dir[1], side = Math.abs(-dx * a.dir[1] + dy * a.dir[0]);
      if (!a.hit && this.dalamAir(p) && p.inv <= 0 && p.ghost <= 0 && along > -R && along < a.gone + b.radius + R && side < B.lebar / 2 + R) {
        a.hit = true; this.hurt(b.atk, e);
        if (!e.fasa) return; // pengsan: die() sudah menetapkan semula pertarungan
      }
      if (a.stop || want >= B.sambar) {
        const q2 = this.tepiPelantar(p);
        Object.assign(e, { fasa: 'terdampar', t: 0, lemah: B.lemah, dari: { x: e.x, y: e.y }, ke: q2, face: q2.face, act: null });
        this.emit('terdampar', e);
      }
      return;
    }
    if (e.fasa === 'terdampar') {
      const u = Math.min(1, e.t / 0.3); // menggelepar ke tepi pelantar
      e.x = e.dari.x + (e.ke.x - e.dari.x) * u; e.y = e.dari.y + (e.ke.y - e.dari.y) * u;
      if (e.t >= B.terdampar) { Object.assign(e, { fasa: 'timbul', t: 0, lemah: 0 }); this.emit('timbul', e); }
      return;
    }
    if (e.fasa === 'timbul' && e.t >= B.timbul) { Object.assign(e, { fasa: 'selam', t: 0, lemah: 0, ke: this.belutTempat(e, B) }); this.emit('selam', e); }
  }

  // ---- Haiwan liar: jaga kawasan, amaran berbentuk di tanah, satu serangan, pulih ----
  // fase: amaran (arah dikunci) -> serang (satu sasaran kena sekali) -> pulih. Tiada kerosakan sentuhan.
  // tongkat latihan Tepis: angkat (amaran), jatuh, rehat; tidak bergerak dan tidak mencederakan
  updatePukul(e, b, dt) {
    const s = b.serang, p = this.player, a = e.act, d = dist(e, p);
    e.atkCd = (e.atkCd ?? 1.2) - dt;
    if (!a) {
      if (e.atkCd > 0 || d > s.reach + b.radius + 10) return;
      const dir = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)];
      e.face = [...dir]; e.act = { fase: 'amaran', t: 0, dir, hit: false }; e.atkCd = s.every;
      return this.emit('amaran', e);
    }
    a.t += dt;
    if (a.fase === 'amaran') { if (a.t >= s.wind) { a.fase = 'serang'; a.t = 0; a.from = { x: e.x, y: e.y }; } return; }
    if (a.fase === 'serang') {
      if (!a.hit && this.liarKena(e, b, a)) { a.hit = true; this.liarHurt(e, b, a); }
      if (a.t >= s.time) { a.fase = 'pulih'; a.t = 0; }
      return;
    }
    if (a.t >= s.rest) e.act = null;
  }

  updateLiar(e, b, d, far, dt) {
    const s = b.serang, p = this.player, a = e.act;
    e.atkCd -= dt; e.moving = false;
    if (a) {
      a.t += dt; e.hunt = !e.pulang && d < b.sight + 24 && p.hp > 0; // masih memburu semasa corak serangan; pemain yang sudah jauh tidak lagi diburu
      if (a.fase === 'amaran') {
        if (a.t >= s.wind) { a.fase = 'serang'; a.t = 0; a.from = { x: e.x, y: e.y }; a.gone = 0; this.emit('liarSerang', e); }
        return;
      }
      if (a.fase === 'serang') {
        if (s.jenis === 'terjah') { // terjah lurus; berhenti di tebing, pagar dan objek
          const want = Math.min(s.length, (s.length * a.t) / s.time), step = want - a.gone, n = Math.max(1, Math.ceil(step / 3));
          for (let i = 0; i < n && !a.stop; i++) {
            const x = e.x, y = e.y, q = step / n;
            if (this.liarLarang(e.x + a.dir[0] * q, e.y + a.dir[1] * q)) { a.stop = true; break; }
            this.move(e, a.dir[0] * q, a.dir[1] * q, b.radius * 0.7);
            if (Math.hypot(e.x - x, e.y - y) < q * 0.3) a.stop = true;
          }
          a.gone = want;
        }
        if (!a.hit && this.liarKena(e, b, a)) { a.hit = true; this.liarHurt(e, b, a); }
        if (a.t >= s.time) { a.fase = 'pulih'; a.t = 0; this.emit('liarPulih', e); }
        return;
      }
      if (a.t >= s.rest) e.act = null; // pulih: pemain boleh membalas
      return;
    }
    if (e.pulang && far < 6) e.pulang = false;
    if (!e.pulang && far > (b.leash || 72)) e.pulang = true; // kembali selepas mengejar 72 unit dari sarang
    const see = !e.pulang && d < b.sight + (e.hunt ? 24 : 0) && p.hp > 0;
    e.hunt = see;
    if (see && d < s.reach + b.radius && e.atkCd <= 0 && !this.liarSibuk(e)) {
      const dir = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)];
      e.face = [...dir]; e.act = { fase: 'amaran', t: 0, dir, hit: false }; e.atkCd = s.every; // jarak minimum antara mula serangan
      this.emit('amaran', e);
      return;
    }
    let tx = 0, ty = 0, sp = b.speed;
    if (see) { if (d > s.reach + b.radius - 3) { tx = p.x - e.x; ty = p.y - e.y; } else e.face = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)]; }
    else if (e.pulang || far > 20) { tx = e.home.x - e.x; ty = e.home.y - e.y; }
    else { // bersiar perlahan dekat sarang
      e.hop -= dt;
      if (e.hop <= 0) { e.hop = 1.6 + this.rand() * 2; const r = this.rand() * 7; e.wander = this.rand() < 0.45 ? null : [Math.cos(r), Math.sin(r)]; }
      if (e.wander) { [tx, ty] = e.wander; sp *= 0.4; }
    }
    const l = Math.hypot(tx, ty);
    if (l > 0.5) {
      const k = Math.min(1, 1 - Math.exp(-8 * dt)), fx = e.face[0] + (tx / l - e.face[0]) * k, fy = e.face[1] + (ty / l - e.face[1]) * k, m = Math.hypot(fx, fy) || 1;
      e.face = [fx / m, fy / m];
      const nx = e.x + (tx / l) * sp * dt, ny = e.y + (ty / l) * sp * dt;
      if (!this.liarLarang(nx, ny) || e.pulang) { this.move(e, (tx / l) * sp * dt, (ty / l) * sp * dt, b.radius * 0.7); e.moving = true; e.walk += dt * sp / 7; }
      else if (see) e.pulang = true; // jangan ikut pemain masuk laman, titi atau pintu
      else e.wander = null;
    }
  }

  // kawasan larangan haiwan: laman NPC, titi, pintu keluar, sarang bos, peti misi
  liarLarang(x, y) {
    const t = this.map.ground[Math.floor(y / this.map.tile)]?.[Math.floor(x / this.map.tile)];
    if (t === '=' || t === '#' || (this.map.larang || '').includes(t)) return true; // larang: jalan peta (Bab 3)
    if (Object.values(this.story.titik || {}).some((k) => k.peta === this.mapId && Math.hypot(k.x - x, k.y - y) < 30)) return true; // titik interaksi
    if (this.npcs.some((n) => Math.hypot(n.x - x, n.y - y) < 44)) return true;
    if ((this.map.exits || []).some((q) => Math.hypot(q.x - x, q.y - y) < q.r + 40)) return true;
    if (this.map.boss && Math.hypot(this.map.boss.x - x, this.map.boss.y - y) < 90) return true;
    return this.objects.some((o) => o.type === 'chest' && Math.hypot(o.x - x, o.y - y) < 36);
  }

  // musuh lain dalam 48 unit sedang menyerang: tunggu corak itu selesai
  liarSibuk(e) {
    return this.enemies.some((o) => o !== e && !o.dead && dist(o, e) < 48 && (o.act || o.slam || o.charge || o.aim));
  }

  // kawasan hentaman ikut jenis: lorong terjah, kipas hempas, lorong patuk
  liarKena(e, b, a) {
    const p = this.player, s = b.serang, R = this.bal.player.radius;
    if (p.ghost > 0 || p.inv > 0) return false;
    const dx = p.x - (a.from?.x ?? e.x), dy = p.y - (a.from?.y ?? e.y), along = dx * a.dir[0] + dy * a.dir[1], side = Math.abs(-dx * a.dir[1] + dy * a.dir[0]);
    if (s.jenis === 'terjah') return along > -R && along < a.gone + b.radius + R && side < s.width / 2 + R;
    if (s.jenis === 'patuk') return along > -R && along < Math.min(1, a.t / s.time) * s.length + b.radius + R && side < s.width / 2 + R;
    const dd = Math.hypot(dx, dy); // hempas: kipas depan
    return dd < s.radius + R && (dd < b.radius || along / (dd || 1) >= Math.cos((s.arc * Math.PI) / 360));
  }

  // satu-satunya laluan kerosakan haiwan liar; serangan depan boleh ditepis (ilmu Tepis)
  liarHurt(e, b, a) { this.pukulDepan(e, b.atk); }

  // bahan: 1 dijamin, satu lagi dengan peluang asas digandakan TUAH (had 50%). Terus ke Beg.
  loot(e, id, chance) {
    const n = 1 + (this.rand() < Math.min(0.5, chance * this.derive().luck) ? 1 : 0);
    this.gain(id, n);
    this.emit('bahan', { id, n, x: e.x, y: e.y });
  }

  // jumlah bahan yang masih diperlukan oleh ilmu yang belum dipelajari (syarat `bawa`, termasuk ilmu yang belum dibuka)
  bahanPerlu(id) { return this.skills.filter((s) => !this.player.ilmu.includes(s.id)).flatMap((s) => s.perlu || []).filter((r) => r.bawa === id).reduce((n, r) => n + (r.n || 1), 0); }

  // dialog guru ikut kemajuan: entri terakhir dalam `bual` yang langkah `selepas`-nya selesai
  bual(n) {
    let out = null;
    for (const b of n.bual || []) if (!b.selepas || this.misi.done(b.selepas)) out = b;
    return out;
  }
  // rupa NPC ikut kemajuan (contoh: hujung tongkat bergetah selepas lapor)
  npcSprite(n) {
    let s = n.sprite;
    for (const [step, name] of n.rupa || []) if (this.misi.done(step)) s = name;
    return s;
  }
  // pemerhatian: rekod jurnal 'dilihat sendiri' sahaja, dibuka sekali bila pemain memeriksa
  observe(id) {
    const c = this.misi.clues.find((x) => x.id === id);
    if (!c || this.misi.petunjuk.has(id)) return;
    this.misi.petunjuk.add(id); this.emit('petunjuk', c);
  }

  // ---- Bab 3+: reaksi penduduk dan peringatan ----
  // baris terakhir dalam story.reaksi yang langkahnya selesai (null kalau tiada)
  reaksi(id) { let out = null; for (const [s, l] of this.story.reaksi?.[id] || []) if (this.misi.done(s)) out = l; return out; }
  // peringatan tugas: objektif tepat dengan kiraan unik
  ingat(st) { return `${st.objective}${st.count > 1 ? ` (${this.misi.count(st.id)}/${st.count})` : ''}`; }
  die() {
    const p = this.player, lost = Math.floor(p.gold / 2);
    this.kampung?.pengsan(); // pengsan memadam kesan makanan
    p.gold -= lost; p.hp = this.maxHp; p.energy = this.bal.player.energy; p.inv = 2; p.dash = null; p.spinT = 0; p.ilmuT = 0; p.tepis = p.patuk = null; p.kx = p.ky = 0;
    Object.assign(p, this.map.spawn, { face: [0, 1] });
    const boss = this.enemies.find((e) => this.bal.enemies[e.type].boss);
    this.endLatihan();
    this.enemies = this.enemies.filter((e) => !e.temp); this.waves = []; this.shots = [];
    for (const e of this.enemies) if (e.act) { e.act = null; e.atkCd = 2; }
    if (boss) Object.assign(boss, this.spawn(this.map.boss), this.bal.enemies[boss.type].waris ? { patah: [] } : {});
    for (const st of Object.values(this.misi.steps)) if (st.type === 'bertahan') delete this.misi.kiraan[st.id]; // pengsan: elakan bermula semula
    this.kaitTunggu = false;
    const pilih = this.mapId === 'bukit' && this.misi.done('muka_buka') && !this.misi.done('cap_pecah'); // Bab 6: Cuba lagi di kaki jambatan, atau Pulang
    this.emit('die', { lost, pilih });
  }

  // titik periksa/padan bagi langkah yang sedang berjalan, pada peta ini sahaja. Didahulukan atas NPC (andas di sebelah Pak Besi).
  // langkah aktifkan: sasaran yang belum diaktifkan sahaja
  sasaranLagi(st) { return st.type === 'aktifkan' ? st.sasaran.filter((id) => !this.misi.sasaranOf(st.id).includes(id)) : (st.type === 'periksa' || st.type === 'padan') ? [st.target] : []; }
  // Bukti sampingan sebelum tugas diterima: salinan awal tanpa maju (sekali direkod). Selepas terima: "Lihat semula".
  salinanAwal() {
    const out = [], m = this.misi;
    for (const q of m.list) if (q.jenis === 'sampingan' && q.salinan && m.offered(q))
      for (const id of q.sub.flatMap((s) => s.langkah)) { const st = m.steps[id]; if ((st.type === 'periksa' || st.type === 'padan') && !st.urut && this.story.titik?.[st.target]?.peta) out.push(st); }
    return out;
  }
  spot() {
    const p = this.player, m = this.misi;
    let best = null, bd = 28;
    const cand = [...m.current().flatMap((c) => this.sasaranLagi(c.step).map((id) => [c.step, id, false])), ...this.salinanAwal().map((st) => [st, st.target, true])];
    for (const [st, id, salin] of cand) {
      const k = this.story.titik?.[id];
      if (!k || k.peta !== this.mapId) continue;
      const o = { id, ...k, ...(!salin && m.salinan.has(st.id) && { kata: 'Lihat semula' }) }, hit = { kind: 'titik', o, step: st, salin };
      if (k.zon) { const [x0, y0, x1, y1] = k.zon; if (p.x >= x0 && p.x < x1 && p.y >= y0 && p.y < y1) return hit; continue; }
      const d = dist(k, p); if (d < bd && !(salin && this.npcs.some((n) => dist(n, p) < d))) { bd = d; best = hit; } // salinan awal tidak merampas NPC yang lebih dekat
    }
    return best;
  }

  nearby() {
    const p = this.player, all = [], s = this.spot();
    if (s) return s;
    let best = null, bd = 28;
    const see = (o, kind, r = 28, as = o) => { const d = dist(o, p); if (d < r) all.push({ kind, o: as, d }); if (d < bd && as === o) { bd = d; best = { kind, o }; } };
    this.npcs.forEach((n) => see(n, 'npc'));
    this.objects.forEach((o) => { if (o.type === 'chest' && !o.open && (!o.rupa || this.misi.find('open', o.id).length)) see(o, 'chest'); }); // petak: hanya bila langkahnya berjalan
    this.herbs.forEach((o) => see(o, 'collect'));
    if (!this.kampung) return best;
    this.kampung.near(see); // meja gerai membuka kedai penjualnya
    return this.kampung.pick(all); // misi utama dan servis dahulu, kemudian penduduk dan haiwan
  }

  // Pulangkan dialog { name, lines, after?, choice? } untuk dipaparkan UI
  interact() {
    const t = this.nearby();
    if (!t) return null;
    if (t.kind === 'collect') { this.taken.push(t.o.id); this.emit('collect', t.o); this.notify('collect', t.o.type); return null; }
    if (t.kind === 'titik') {
      const st = t.step, k = t.o;
      if (k.x != null) { const d = Math.hypot(k.x - this.player.x, k.y - this.player.y) || 1; this.player.face = [(k.x - this.player.x) / d, (k.y - this.player.y) / d]; }
      if (t.salin) return { name: '', lines: st.lines, after: () => { if (!this.misi.salinan.has(st.id)) { this.misi.salinan.add(st.id); this.emit('salin', st); } } };
      if (st.adegan) return { adegan: st.adegan, step: st }; // adegan berskrip: main.js yang jalankan, kemudian advance
      if (st.aras) return this.tuil(st, k);
      if (st.urai) return this.urai(st, k);
      if (st.type === 'aktifkan') return { name: '', lines: st.kiraanLines[this.misi.sasaranOf(st.id).length], after: () => this.advance(st.id, 1, k.id) };
      if (st.urut) return this.susun(st);
      if (st.kiraanLines && this.misi.count(st.id) < st.count - 1) return { name: '', lines: st.kiraanLines[this.misi.count(st.id)], after: () => this.advance(st.id) }; // putar pelan: satu suku setiap E
      return { name: '', lines: this.linesOf(st), after: () => this.advance(st.id) };
    }
    if (t.kind === 'chest') {
      const q = this.misi.find('open', t.o.id)[0]?.step;
      if (!q) return { name: 'Peti', lines: ['Peti ni terkunci oleh satu kuasa ganjil.'] };
      return { name: t.o.rupa ? '' : 'Peti Lama', lines: q.lines, before: () => { t.o.open = true; }, after: () => this.advance(q.id) };
    }
    const n = t.o, p = this.player, d = dist(n, p) || 1;
    const toward = [(p.x - n.x) / d, (p.y - n.y) / d]; p.face = [-toward[0], -toward[1]];
    if (!n.tetap) n.face = toward; // Pak Man kekal duduk menghadap selatan
    return this.talkTo(n);
  }

  // Nama dalang dalam data ditulis {A} / {AS} (tiada di mana-mana permukaan sebelum topeng jatuh). Selepas misi.dedah:
  // nama sebenar dari story.npcs.awang; sebelum itu "Si Bertopeng".
  teks(t) {
    if (typeof t !== 'string' || !t.includes('{A')) return t;
    const a = this.story.npcs.awang, buka = this.misi.dedah;
    return t.replace(/\{AS\}/g, buka ? a.penuh : 'Si Bertopeng').replace(/\{A\}/g, buka ? a.sebenar : 'Si Bertopeng');
  }
  namai(l) { return l && { ...l, who: this.teks(l.who), text: this.teks(l.text) }; }
  // baris langkah ikut keadaan (pesan_akhir: sebelum atau selepas menang)
  linesOf(st) { let out = st.lines; for (const [id, l] of st.linesJika || []) if (this.misi.done(id)) out = l; return out; }
  // Penahan (Bab 6): setiap E meleraikan satu serat; serat terakhir melepaskan ikatan (bebas urutan). Serat disimpan dalam misi.aras.
  urai(st, k) {
    const m = this.misi, n = Math.min(st.urai, (m.aras[k.id] || 0) + 1);
    m.aras[k.id] = n; this.emit('urai', { id: k.id, x: k.x, y: k.y, n, of: st.urai });
    if (n < st.urai) return null;
    return { name: '', lines: st.kiraanLines[m.sasaranOf(st.id).length], after: () => { delete m.aras[k.id]; this.advance(st.id, 1, k.id); } };
  }

  // Palang gua (Bab 5): setiap E menaikkan satu takuk 0 -> 1 -> 2 -> 3 -> 0, tanpa dialog. Takuk sama dengan tanda pada
  // batu di belakangnya: palang terkunci (bebas urutan). Takuk setiap palang disimpan (misi.aras).
  tuilStep(id) { return Object.values(this.misi.steps).find((q) => q.aras?.[id] != null) || null; }
  aras(id) { const st = this.tuilStep(id); return st && (this.misi.done(st.id) || this.misi.sasaranOf(st.id).includes(id)) ? st.aras[id] : this.misi.aras[id] || 0; }
  tuil(st, k) {
    const m = this.misi, n = ((m.aras[k.id] || 0) + 1) % 4, mahu = st.aras[k.id];
    m.aras[k.id] = n;
    this.emit('tuil', { id: k.id, x: k.x, y: k.y, n, mahu });
    if (n !== mahu) return null;
    const akhir = m.sasaranOf(st.id).length + 1 >= st.count;
    return { name: '', lines: [{ who: 'N', teks: `Aras ${n} / Tanda ${mahu}`, sisipan: `aras:${n}${mahu}` }, { who: 'N', teks: '[Palang terkunci.]', bunyi: 'palang', sisipan: `aras:${n}${mahu}` }, ...(akhir ? st.lines : [])],
      after: () => this.advance(st.id, 1, k.id) };
  }

  // Rak topeng (langkah padan `urut`): pilih topeng seterusnya ikut nombor dagu. Salah = kekal di tempat, cuba lagi.
  // Topeng yang sudah disusun disimpan sebagai sasaran berurutan; sisipan rak:n menunjukkan n ruang terisi.
  susun(st, salah = false) {
    const m = this.misi, ada = m.sasaranOf(st.id), n = ada.length, rak = `rak:${n}`;
    const lines = [salah ? { who: 'N', teks: 'Semak nombor di dagu.', sisipan: rak } : { who: 'N', teks: `Rak enam ruang. ${n ? `${n} topeng sudah tersusun. ` : ''}Topeng mana ke ruang ${n + 1}?`, sisipan: rak }];
    const pilih = st.topeng.filter((t) => !ada.includes(t.id)).map((t) => ({ label: t.label, pick: () => {
      if (t.id !== st.sasaran[n]) { this.emit('salahSusun', t); return this.susun(st, true); }
      this.advance(st.id, 1, t.id);
      return m.done(st.id) ? { name: '', lines: st.lines } : this.susun(st);
    } }));
    return { name: '', lines, choice: [...pilih, { label: 'Kembali', pick: () => null, back: true }] };
  }

  // pekerja serambi: di dalam ruang kerja sebelum selak, berjalan keluar 4 s selepas selak dibuka, kemudian kekal di luar
  pekerja() {
    if (this.mapId !== 'balai') return [];
    const L = [['pekerja_a', [[11, 31], [12, 34], [12, 37], [10, 40]]], ['pekerja_b', [[13, 31], [12, 34.5], [12, 37.5], [14, 40]]]], W = (v) => v * 16 + 8;
    const keluar = this.misi.done('selak_buka'), u = !keluar ? 0 : this.keluarT == null ? 1 : Math.min(1, (this.time - this.keluarT - 0.4) / 4);
    return L.map(([name, pts], i) => {
      const k = Math.max(0, u) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), f = k - j, a = pts[j], b = pts[j + 1];
      const x = W(a[0] + (b[0] - a[0]) * f), y = W(a[1] + (b[1] - a[1]) * f), jalan = u > 0 && u < 1;
      const turn = jalan ? Math.atan2(-(b[0] - a[0]), b[1] - a[1]) : !keluar ? Math.PI : i ? -Math.PI / 4 : Math.PI / 4;
      return { id: name, name: jalan && Math.floor(this.time * 6) % 2 ? `${name}_jalan` : name, x, y, turn, z: jalan ? Math.floor(this.time * 6) % 2 : 0 };
    });
  }

  // Talk utama didahulukan. Kalau tiada, baris penduduk ikut langkah utama aktif, dan menu Urusan bila ada lebih
  // daripada satu urusan. Langkah sampingan hanya maju bila dipilih.
  talkTo(n) {
    const p = this.player, main = this.misi.main, ms = main?.step;
    if (ms?.type === 'talk' && ms.target === n.id) return { name: n.name, lines: this.linesOf(ms), after: () => this.advance(ms.id) };
    if (this.latihan?.guru === n.id) return { name: n.name, lines: [this.skills.find((s) => s.id === this.latihan.id).cuba], after: () => this.emit('latihan', this.latihan) };
    const kd = this.kampung?.dialog(n); // penduduk dan haiwan kampung: baris sendiri
    if (kd) return kd;
    const sem = this.story.sembang?.[n.id], line = this.reaksi(n.id) ?? sem?.[ms?.id || 'selesai'] ?? (this.misi.done('tamat') ? sem?.selesai : null); // Bab 3+: baris terakhir yang syaratnya selesai
    const lines = [...(line ? [line] : n.lines), ...(n.heal && this.kampung?.sebutan(n) || [])], urusan = [];
    for (const c of this.misi.current()) if (c.misi.jenis === 'sampingan') {
      const st = c.step, k = this.story.titik?.[st.target];
      if (st.type === 'talk' && st.target === n.id) urusan.push({ label: c.misi.tajuk, misi: c.misi.id, pick: () => ({ name: n.name, lines: this.linesOf(st), after: () => this.advance(st.id) }) });
      else if (st.type === 'padan' && k?.via === n.id) urusan.push({ label: `${c.misi.tajuk} · ${k.kata}`, misi: c.misi.id, pick: () => ({ name: '', lines: st.lines, after: () => this.advance(st.id) }) });
      else if (c.misi.pemberi === n.id) urusan.push({ label: c.misi.tajuk, misi: c.misi.id, pick: () => ({ name: n.name, lines: [st.objective] }) });
    }
    const teach = n.guru && this.teach(n), heal = () => { p.hp = this.maxHp; p.energy = this.bal.player.energy; this.emit('heal'); };
    const b = n.bual && this.bual(n), look = n.periksa && this.misi.done(n.periksa.selepas) && !this.misi.petunjuk.has(n.periksa.id) ? n.periksa : null;
    if (b && !urusan.length) return { name: n.name, lines: look ? [...b.lines, ...look.lines] : b.lines, after: look || teach ? () => { if (look) this.observe(look.id); if (teach) this.emit('guru', n); } : null };
    const service = n.heal ? { label: 'Rawatan', pick: () => (heal(), teach && this.emit('guru', n), null) } : n.shop ? { label: 'Kedai', pick: () => (this.emit('shop', n), null) }
      : teach ? { label: 'Ilmu', pick: () => (this.emit('guru', n), null) } : null;
    const reminder = ms?.reminder && (ms.guide || 'tok') === n.id ? (ms.reminder === true ? [this.ingat(ms)] : ms.reminder) : null;
    if (urusan.length || reminder) {
      const choice = [...urusan, ...(service ? [service] : []), ...(reminder ? [{ label: 'Tanya tugas', pick: () => ({ name: n.name, lines: reminder }) }] : []), { label: 'Kembali', pick: () => null, back: true }];
      return { name: n.name, lines, choice };
    }
    if (service) return { name: n.name, lines, after: () => service.pick() };
    return { name: n.name, lines };
  }

  // Tanda di atas NPC/titik: 'utama' (seru emas), 'semat' (satu penunjuk misi sampingan yang disemat), 'tawaran' (simpul gading)
  hits(step, kind, id) {
    if (!step) return false;
    if (kind === 'npc') return (step.type === 'talk' && step.target === id) || (step.type === 'padan' && this.story.titik?.[step.target]?.via === id);
    if (step.type === 'aktifkan') return this.terdekat(step) === id; // n/N: tanda pada sasaran belum selesai yang terdekat
    return (step.type === 'periksa' || step.type === 'padan') && step.target === id;
  }
  terdekat(st) {
    const p = this.player; let best = null, bd = Infinity;
    for (const id of this.sasaranLagi(st)) { const k = this.story.titik?.[id]; if (k?.peta === this.mapId && dist(k, p) < bd) { bd = dist(k, p); best = id; } }
    return best;
  }
  // peta tempat langkah ini dibuat (null = tiada pada peta)
  petaLangkah(st) {
    const W = Object.entries(this.worlds);
    if (st.type === 'talk') return W.find(([, w]) => w.npcs.some((n) => n.id === st.target))?.[0] || null;
    if (st.type === 'kill' || st.type === 'bertahan') return W.find(([, w]) => w.map.boss?.type === st.target || w.map.enemies.some((e) => e.type === st.target))?.[0] || null;
    if (st.type === 'open') return W.find(([, w]) => w.objects.some((o) => o.id === st.target))?.[0] || null;
    return this.story.titik?.[st.type === 'aktifkan' ? st.sasaran[0] : st.target]?.peta || null;
  }
  markOf(kind, id) {
    const m = this.misi, t = m.tracked, ms = m.main?.step;
    if (this.hits(ms, kind, id)) return 'utama';
    // penunjuk luar peta: pintu keluar pertama di laluan ke peta langkah itu
    if (kind === 'pintu' && ms && this.pintuKe(this.petaLangkah(ms)) === id) return 'utama';
    if (m.pin && t && t.misi.jenis !== 'utama' && this.hits(t.step, kind, id)) return 'semat';
    if (kind === 'npc' && m.current().some((c) => c.misi.jenis !== 'utama' && m.offered(c.misi) && this.hits(c.step, kind, id))) return 'tawaran';
    return null;
  }

  // objek visual baharu (tiada perlanggaran) dan tanda titik: ikut peta dan kemajuan; name null = tanda sahaja
  props() {
    const out = [...this.pekerja()];
    for (const x of this.map.exits || []) { const mark = this.markOf('pintu', x); if (mark) out.push({ id: 'pintu', name: null, x: x.x, y: x.y, mark }); }
    for (const [id, k] of Object.entries(this.story.titik || {})) {
      if (k.peta !== this.mapId || (k.muncul && !this.misi.done(k.muncul)) || (k.hilang && this.misi.done(k.hilang))) continue;
      const mark = this.markOf('titik', id);
      if (k.sprite || mark) out.push({ id, name: k.sprite || null, x: k.sx ?? k.x, y: k.sy ?? k.y, turn: ((k.turn || 0) * Math.PI) / 180, mark });
    }
    return out;
  }
}
