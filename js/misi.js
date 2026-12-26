// Rantaian misi: misi (utama/sampingan) -> submisi -> langkah (story.quest). Tiada DOM.
// Keadaan disimpan ikut ID langkah yang tetap, jadi misi baharu boleh ditambah tanpa merosakkan simpanan lama.
export const SAVE_V = 3;

export class Misi {
  constructor(story) {
    this.steps = Object.fromEntries(story.quest.map((s) => [s.id, s]));
    this.clues = story.petunjuk || [];
    this.list = story.misi.map((m) => ({ perlu: [], ...m, sub: m.sub.map((s, i, a) => ({ wajib: true, perlu: i ? [a[i - 1].id] : [], ...s, misi: m.id })) }));
    this.quests = Object.fromEntries(this.list.map((m) => [m.id, m]));
    this.subs = Object.fromEntries(this.list.flatMap((m) => m.sub.map((s) => [s.id, s])));
    this.owner = {}; // langkah -> submisi
    for (const s of Object.values(this.subs)) for (const id of s.langkah) {
      if (!this.steps[id] || this.owner[id]) throw new Error(`Langkah misi tak sah: ${id}`);
      this.owner[id] = s;
    }
    // urutan langkah misi utama, untuk pemindahan simpanan versi 1-2 (stage) dan alat ujian
    this.mainLine = this.list.filter((m) => m.jenis === 'utama').flatMap((m) => m.sub.flatMap((s) => s.langkah));
    if (this.mainLine.join() !== story.quest.map((q) => q.id).join()) throw new Error('Urutan misi utama mesti sama dengan story.quest');
    this.reset();
  }

  reset() { this.selesai = new Set(); this.kiraan = {}; this.ganjaran = new Set(); this.petunjuk = new Set(); this.pin = null; }

  done(id) { return this.selesai.has(id); }
  subDone(s) { return s.langkah.every((id) => this.done(id)); }
  questDone(m) { return m.sub.filter((s) => s.wajib).every((s) => this.subDone(s)); }
  questOpen(m) { return m.perlu.every((id) => this.questDone(this.quests[id])); }
  subOpen(s) { return this.questOpen(this.quests[s.misi]) && !this.subDone(s) && s.perlu.every((id) => this.subDone(this.subs[id])); }

  // semua langkah yang sedang berjalan: satu bagi setiap submisi yang terbuka, misi utama dahulu
  current() {
    const out = [];
    for (const jenis of ['utama', 'sampingan']) for (const m of this.list) if (m.jenis === jenis && this.questOpen(m) && !this.questDone(m))
      for (const s of m.sub) if (this.subOpen(s)) out.push({ misi: m, sub: s, step: this.steps[s.langkah.find((id) => !this.done(id))] });
    return out;
  }
  find(type, target) { return this.current().filter((c) => c.step.type === type && c.step.target === target); }
  // langkah ini sudah bermula atau selesai
  reached(id) { return this.done(id) || this.current().some((c) => c.step.id === id); }
  get main() { return this.current().find((c) => c.misi.jenis === 'utama') || null; }
  // objektif pada HUD: misi yang disemat kalau masih berjalan, kalau tidak kembali ke misi utama
  get tracked() { return (this.pin && this.current().find((c) => c.misi.id === this.pin)) || this.main; }
  count(id) { return this.kiraan[id] || 0; }

  // Tambah kiraan langkah. Pulangkan apa yang berlaku supaya Game boleh beri ganjaran (sekali sahaja).
  hit(id, n = 1) {
    const st = this.steps[id];
    if (!st || !this.current().some((c) => c.step === st)) return null; // hanya langkah yang sedang berjalan
    this.kiraan[id] = this.count(id) + n;
    if (this.kiraan[id] < (st.count || 1)) return { step: st };
    delete this.kiraan[id]; this.selesai.add(id);
    const reward = this.ganjaran.has(id) || !(st.gold || st.item) ? null : { gold: st.gold || 0, item: st.item || null };
    if (reward) this.ganjaran.add(id);
    const clues = this.unlockClues(), m = this.quests[this.owner[id].misi];
    if (this.pin && this.questDone(this.quests[this.pin])) this.pin = null;
    return { step: st, done: true, reward, clues, finished: this.questDone(m) ? m : null };
  }

  unlockClues() { return this.clues.filter((c) => !this.petunjuk.has(c.id) && this.done(c.bila)).map((c) => (this.petunjuk.add(c.id), c)); }

  save() { return { selesai: [...this.selesai], kiraan: { ...this.kiraan }, ganjaran: [...this.ganjaran], petunjuk: [...this.petunjuk], pin: this.pin }; }

  load(s) {
    this.reset();
    const known = (id) => !!this.steps[id];
    for (const id of s.selesai || []) if (known(id)) this.selesai.add(id);
    for (const [id, n] of Object.entries(s.kiraan || {})) if (known(id) && !this.done(id) && n > 0) this.kiraan[id] = n;
    for (const id of s.ganjaran || []) if (known(id)) this.ganjaran.add(id);
    for (const id of s.petunjuk || []) if (this.clues.some((c) => c.id === id)) this.petunjuk.add(id);
    this.pin = this.quests[s.pin] ? s.pin : null;
    this.unlockClues(); // petunjuk wajib tetap ada walaupun simpanan lama tak merekodkannya
  }

  // simpanan versi 1-2: `stage` ialah indeks dalam urutan misi utama, `progress` kiraan langkah semasa
  fromStage(stage, progress) {
    const n = Math.max(0, Math.min(stage | 0, this.mainLine.length)), done = this.mainLine.slice(0, n), cur = this.mainLine[n];
    return { selesai: done, kiraan: cur && progress > 0 ? { [cur]: progress } : {}, ganjaran: done.filter((id) => this.steps[id].gold || this.steps[id].item), petunjuk: [], pin: null };
  }
}
