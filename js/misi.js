// Rantaian misi: misi (utama/sampingan) -> submisi -> langkah (story.quest). Tiada DOM.
// Keadaan disimpan ikut ID langkah yang tetap, jadi misi baharu boleh ditambah tanpa merosakkan simpanan lama.
export const SAVE_V = 3;
// Urutan langkah utama semasa simpanan versi 1-2 dibuat. Dibekukan: `stage` lama ialah indeks dalam senarai ini,
// bukan dalam mainLine (yang kini ada titi_bekas sebelum tamat).
export const STAGE_LAMA = ['mula', 'lendir', 'lapor', 'raja', 'peti', 'pulang', 'khabar', 'nek', 'teratai', 'rawat', 'buaya', 'sarang', 'tamat'];

export class Misi {
  constructor(story) {
    const fail = (msg) => { throw new Error(`Misi tak sah: ${msg}`); };
    this.steps = {};
    for (const s of story.quest) { if (this.steps[s.id]) fail(`langkah berganda ${s.id}`); this.steps[s.id] = s; }
    this.clues = story.petunjuk || [];
    this.list = story.misi.map((m) => ({ perlu: [], ...m, sub: m.sub.map((s, i, a) => ({ wajib: true, perlu: i ? [a[i - 1].id] : [], ...s, misi: m.id })) }));
    this.quests = {}; this.subs = {};
    for (const m of this.list) {
      if (this.quests[m.id]) fail(`misi berganda ${m.id}`);
      this.quests[m.id] = m;
      for (const s of m.sub) { if (this.subs[s.id] || this.quests[s.id]) fail(`submisi berganda ${s.id}`); this.subs[s.id] = s; }
    }
    this.owner = {}; // langkah -> submisi (tepat satu pemilik)
    for (const s of Object.values(this.subs)) for (const id of s.langkah) {
      if (!this.steps[id] || this.owner[id]) fail(`langkah ${id}`);
      this.owner[id] = s;
    }
    for (const id in this.steps) if (!this.owner[id]) fail(`langkah tanpa pemilik ${id}`);
    for (const m of this.list) {
      for (const id of m.perlu) if (!this.quests[id]) fail(`${m.id} perlu misi ${id}`);
      if (m.perluLangkah && !this.steps[m.perluLangkah]) fail(`${m.id} perlu langkah ${m.perluLangkah}`);
      if (m.perluLangkah && this.quests[this.owner[m.perluLangkah].misi] === m) fail(`${m.id} bergantung pada diri sendiri`);
    }
    // rantaian tiada gelung: misi -> misi yang diperlukan (perlu dan pemilik perluLangkah)
    const need = (m) => [...m.perlu, ...(m.perluLangkah ? [this.owner[m.perluLangkah].misi] : [])], seen = {};
    const walk = (id) => { if (seen[id] === 1) fail(`gelung pada ${id}`); if (seen[id]) return; seen[id] = 1; need(this.quests[id]).forEach(walk); seen[id] = 2; };
    this.list.forEach((m) => walk(m.id));
    for (const c of this.clues) for (const id of [c.bila, ...(c.bilaSemua || [])].filter(Boolean)) if (!this.steps[id]) fail(`petunjuk ${c.id} pada ${id}`);
    // urutan langkah misi utama, untuk alat ujian; mesti sama dengan story.quest yang ditapis kepada pemilik utama
    this.mainLine = this.list.filter((m) => m.jenis === 'utama').flatMap((m) => m.sub.flatMap((s) => s.langkah));
    const utama = story.quest.filter((q) => this.quests[this.owner[q.id].misi].jenis === 'utama').map((q) => q.id);
    if (this.mainLine.join() !== utama.join()) fail('urutan misi utama mesti sama dengan story.quest');
    for (const id of STAGE_LAMA) if (!this.steps[id]) fail(`langkah lama ${id} hilang`);
    this.reset();
  }

  reset() { this.selesai = new Set(); this.kiraan = {}; this.ganjaran = new Set(); this.petunjuk = new Set(); this.pin = null; this.sasaran = {}; this.salinan = new Set(); this.aras = {}; this.dedah = false; this.penutup = null; }

  done(id) { return this.selesai.has(id); }
  subDone(s) { return s.langkah.every((id) => this.done(id)); }
  questDone(m) { return m.sub.filter((s) => s.wajib).every((s) => this.subDone(s)); }
  questOpen(m) { return m.perlu.every((id) => this.questDone(this.quests[id])) && (!m.perluLangkah || this.done(m.perluLangkah)); }
  subOpen(s) { return this.questOpen(this.quests[s.misi]) && !this.subDone(s) && s.perlu.every((id) => this.subDone(this.subs[id])); }
  // misi terbuka yang belum disentuh langsung: dipapar sebagai tawaran
  offered(m) { return this.questOpen(m) && !m.sub.some((s) => s.langkah.some((id) => this.done(id) || this.kiraan[id])); }

  // semua langkah yang sedang berjalan: satu bagi setiap submisi yang terbuka, misi utama dahulu
  // Hasil bergantung pada `selesai` sahaja (Set yang hanya ditambah, atau diganti baharu), jadi disimpan sehingga ia berubah:
  // render memanggil ini berkali-kali setiap bingkai (tanda NPC dan prop). Jangan ubah tatasusunan yang dipulangkan.
  current() {
    const S = this.selesai;
    if (this.cur && this.cur.S === S && this.cur.n === S.size) return this.cur.out;
    const out = [];
    for (const jenis of ['utama', 'sampingan']) for (const m of this.list) if (m.jenis === jenis && this.questOpen(m) && !this.questDone(m))
      for (const s of m.sub) if (this.subOpen(s)) out.push({ misi: m, sub: s, step: this.steps[s.langkah.find((id) => !this.done(id))] });
    this.cur = { S, n: S.size, out };
    return out;
  }
  find(type, target) { return this.current().filter((c) => c.step.type === type && c.step.target === target); }
  // langkah ini sudah bermula atau selesai
  reached(id) { return this.done(id) || this.current().some((c) => c.step.id === id); }
  get main() { return this.current().find((c) => c.misi.jenis === 'utama') || null; }
  // objektif pada HUD: misi yang disemat kalau masih berjalan, kalau tidak kembali ke misi utama
  get tracked() { return (this.pin && this.current().find((c) => c.misi.id === this.pin)) || this.main; }
  // misi sampingan yang belum selesai (termasuk yang belum dibuka)
  get sideLeft() { return this.list.filter((m) => m.jenis === 'sampingan' && this.questOpen(m) && !this.questDone(m)); }
  count(id) { return this.kiraan[id] || 0; }
  // langkah `aktifkan` (contoh dua_alur): sasaran unik yang sudah diaktifkan; ulang E pada sasaran sama tidak dikira
  sasaranOf(id) { return this.sasaran[id] || []; }

  // Tambah kiraan langkah. Pulangkan apa yang berlaku supaya Game boleh beri ganjaran (sekali sahaja).
  hit(id, n = 1, sasaran = null) {
    const st = this.steps[id];
    if (!st || !this.current().some((c) => c.step === st)) return null; // hanya langkah yang sedang berjalan
    if (st.sasaran) { // satu kiraan bagi setiap sasaran unik
      if (!st.sasaran.includes(sasaran) || this.sasaranOf(id).includes(sasaran)) return null;
      if (st.urut && st.sasaran[this.sasaranOf(id).length] !== sasaran) return null; // urut: hanya sasaran seterusnya
      this.sasaran[id] = [...this.sasaranOf(id), sasaran]; n = 1;
    }
    this.kiraan[id] = this.count(id) + n;
    if (this.kiraan[id] < (st.count || 1)) return { step: st };
    delete this.kiraan[id]; this.selesai.add(id);
    const reward = this.ganjaran.has(id) || !(st.gold || st.item) ? null : { gold: st.gold || 0, item: st.item || null };
    if (reward) this.ganjaran.add(id);
    const clues = this.unlockClues(), m = this.quests[this.owner[id].misi];
    if (this.pin && this.questDone(this.quests[this.pin])) this.pin = null;
    return { step: st, done: true, reward, clues, finished: this.questDone(m) ? m : null };
  }

  // petunjuk terbuka bila langkah `bila` selesai, dan semua dalam `bilaSemua` (ikut apa-apa urutan).
  // Tanpa kedua-duanya = pemerhatian (contoh p.tongkat): hanya dibuka oleh Game.observe, tidak automatik.
  ready(c) { return !!(c.bila || c.bilaSemua) && (!c.bila || this.done(c.bila)) && (c.bilaSemua || []).every((id) => this.done(id)); }
  unlockClues() { return this.clues.filter((c) => !this.petunjuk.has(c.id) && this.ready(c)).map((c) => (this.petunjuk.add(c.id), c)); }

  save() { return { selesai: [...this.selesai], kiraan: { ...this.kiraan }, ganjaran: [...this.ganjaran], petunjuk: [...this.petunjuk], pin: this.pin, sasaran: Object.fromEntries(Object.entries(this.sasaran).map(([k, v]) => [k, [...v]])), salinan: [...this.salinan], aras: { ...this.aras }, dedah: this.dedah, penutup: this.penutup }; }

  // Pulangkan petunjuk yang baru terbuka semasa muat (contoh: simpanan lama sebelum titi_bekas wujud) untuk ringkasan.
  load(s) {
    this.reset();
    const known = (id) => !!this.steps[id];
    for (const id of s.selesai || []) if (known(id)) this.selesai.add(id);
    for (const id of s.ganjaran || []) if (known(id)) this.ganjaran.add(id);
    // simpanan sebelum adegan titi: Bab 2 dah tamat, jadi titi_bekas dikira selesai tanpa ulang adegan atau hadiah
    if (this.done('tamat')) this.selesai.add('titi_bekas');
    for (const [id, n] of Object.entries(s.kiraan || {})) if (known(id) && !this.done(id) && n > 0) this.kiraan[id] = n;
    for (const id of s.petunjuk || []) if (this.clues.some((c) => c.id === id)) this.petunjuk.add(id);
    // sasaran unik: hanya ID sah dan tanpa pendua; kiraan langkah yang belum selesai ikut bilangan sasaran
    for (const [id, list] of Object.entries(s.sasaran || {})) {
      const st = this.steps[id];
      let ok = st?.sasaran && Array.isArray(list) ? [...new Set(list)].filter((x) => st.sasaran.includes(x)) : [];
      if (st?.urut) { const n = ok.findIndex((x, i) => x !== st.sasaran[i]); if (n >= 0) ok = ok.slice(0, n); } // urut: awalan yang betul sahaja
      if (!ok.length) continue;
      this.sasaran[id] = ok;
      if (!this.done(id)) this.kiraan[id] = ok.length;
    }
    for (const id of Object.keys(this.kiraan)) if (this.steps[id].sasaran && !this.sasaran[id]) delete this.kiraan[id]; // kiraan tanpa sasaran: tidak sah
    for (const id of s.salinan || []) if (known(id)) this.salinan.add(id); // salinan bukti awal sampingan (tanpa maju)
    // takuk palang (Bab 5): hanya palang yang dikenali, nombor bulat 0-3
    // serat penahan (Bab 6): penahan yang belum dilepaskan, 0 hingga urai-1
    for (const [id, n] of Object.entries(s.aras || {})) {
      const tuil = Object.values(this.steps).some((q) => q.aras?.[id] != null), urai = Object.values(this.steps).find((q) => q.urai && q.sasaran.includes(id));
      if (Number.isInteger(n) && n >= 0 && (tuil ? n <= 3 : urai && n < urai.urai && !this.sasaranOf(urai.id).includes(id) && !this.done(urai.id))) this.aras[id] = n;
    }
    // Bab 6: identiti dalang (topeng jatuh) dan penutup tertunda (kredit, kemudian adegan selepas kredit)
    this.dedah = !!s.dedah || this.done('muka_buka');
    this.penutup = this.done('perigi_pulang') && ['kredit', 'pasca'].includes(s.penutup) ? s.penutup : null;
    this.pin = this.quests[s.pin] ? s.pin : null;
    return this.unlockClues(); // petunjuk wajib tetap ada walaupun simpanan lama tak merekodkannya
  }

  // simpanan versi 1-2: `stage` ialah indeks dalam STAGE_LAMA, `progress` kiraan langkah semasa
  fromStage(stage, progress) {
    const n = Math.max(0, Math.min(stage | 0, STAGE_LAMA.length)), done = STAGE_LAMA.slice(0, n), cur = STAGE_LAMA[n];
    return { selesai: done, kiraan: cur && progress > 0 ? { [cur]: progress } : {}, ganjaran: done.filter((id) => this.steps[id].gold || this.steps[id].item), petunjuk: [], pin: null };
  }
}
