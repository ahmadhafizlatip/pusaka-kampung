// Peraturan game sahaja: tiada DOM, tiada canvas. Senang diuji atau dipindah ke engine lain.
const SOLID = {
  house_red: { hw: 24, hl: 19 }, house_blue: { hw: 24, hl: 19 }, fence: { hw: 9, hl: 3 }, anvil: { r: 9 },
  palm: { r: 4 }, tree: { r: 5 }, tree_dark: { r: 5 }, rock: { r: 8 }, bush: { r: 6 }, well: { r: 12 },
  pillar: { r: 8 }, pillar_broken: { r: 8 }, lamp: { r: 3 }, chest: { r: 8 },
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Game {
  constructor({ map, story, balance, items, skills }, emit = () => {}, rand = Math.random) {
    Object.assign(this, { map, story, bal: balance, items, skills, emit, rand });
    this.objects = map.objects.map((o) => ({ ...o, turn: ((o.turn || 0) * Math.PI) / 180, solid: SOLID[o.type] }));
    this.npcs = map.npcs.map((n) => ({ ...n, ...story.npcs[n.id], face: [0, 1], solid: { r: 6 } }));
    this.reset();
  }

  reset() {
    const p = this.bal.player;
    this.player = { ...this.map.spawn, face: [0, 1], hp: p.hp, maxHp: p.hp, atk: p.atk, level: 1, xp: 0, gold: 0, upgrades: 0,
      energy: p.energy, bag: { parang_lama: 1, kuih: 2 }, equip: { weapon: 'parang_lama', armor: null, charm: null },
      moving: false, walk: 0, attackT: 0, cool: 0, inv: 0, ghost: 0, dash: null, spinT: 0, cds: {}, kx: 0, ky: 0 };
    this.stage = 0; this.progress = 0; this.time = 0; this.pickups = []; this.waves = [];
    this.enemies = this.map.enemies.map((e) => this.spawn(e));
    this.objects.forEach((o) => { if (o.type === 'chest') o.open = false; });
  }

  save() {
    const { hp, maxHp, atk, level, xp, gold, upgrades, x, y, bag, equip } = this.player;
    return { v: 2, player: { hp, maxHp, atk, level, xp, gold, upgrades, x, y, bag: { ...bag }, equip: { ...equip } }, stage: this.stage, progress: this.progress };
  }

  load(s) {
    if (s?.v !== 1 && s?.v !== 2) return false;
    this.reset();
    Object.assign(this.player, s.player);
    this.stage = s.stage; this.progress = s.progress;
    const q = this.story.quest;
    if (s.v === 1 && this.stage > q.findIndex((x) => x.type === 'open')) { this.player.atk -= 2; this.gain('keris_pusaka'); this.use('keris_pusaka'); } // simpanan lama: +2 kini datang dari keris
    const chest = this.objects.find((o) => o.type === 'chest');
    chest.open = this.stage > q.findIndex((x) => x.type === 'open');
    this.maybeSpawnBoss();
    return true;
  }

  // jumlah satu sifat (atk, def, hp, regen, skill) daripada semua kelengkapan
  bonus(k) { return Object.values(this.player.equip).reduce((n, id) => n + (this.items[id]?.[k] || 0), 0); }
  get atk() { return this.player.atk + this.bonus('atk'); }
  get def() { return this.bonus('def'); }
  get maxHp() { return this.player.maxHp + this.bonus('hp'); }

  gain(id, n = 1) { this.player.bag[id] = (this.player.bag[id] || 0) + n; }

  // Pakai kelengkapan atau guna barang. Pulangkan false kalau tak ada kesan.
  use(id) {
    const p = this.player, it = this.items[id];
    if (!it || !p.bag[id]) return false;
    if (it.slot) {
      p.equip[it.slot] = p.equip[it.slot] === id && it.slot !== 'weapon' ? null : id;
      p.hp = Math.min(p.hp, this.maxHp); this.emit('equip', id);
      return true;
    }
    if (!((it.heal && p.hp < this.maxHp) || (it.energy && p.energy < this.bal.player.energy))) return false;
    p.hp = Math.min(this.maxHp, p.hp + (it.heal || 0)); p.energy = Math.min(this.bal.player.energy, p.energy + (it.energy || 0));
    if (!--p.bag[id]) delete p.bag[id];
    this.emit('use', it);
    return true;
  }

  buy(id) {
    const p = this.player, it = this.items[id], cost = id === 'asah' ? this.shopCost : it?.price;
    if (!cost || p.gold < cost || (it?.slot && p.bag[id])) return false;
    p.gold -= cost;
    if (id === 'asah') { p.upgrades++; p.atk += this.bal.shop.atk; } else this.gain(id);
    this.emit('buy', id);
    return true;
  }

  get quest() { return this.story.quest[this.stage] || null; }
  get xpNeed() { return this.bal.level.xpBase + (this.player.level - 1) * this.bal.level.xpStep; }
  get shopCost() { return this.bal.shop.base + this.player.upgrades * this.bal.shop.step; }

  spawn(e) {
    const b = this.bal.enemies[e.type];
    return { type: e.type, x: e.x, y: e.y, home: { x: e.x, y: e.y }, hp: b.hp, maxHp: b.hp, face: [0, 1], vx: 0, vy: 0, kx: 0, ky: 0,
      hop: this.rand() * 1.2, z: 0, hurt: 0, dead: 0, slam: null, slamCd: 2.5 };
  }

  maybeSpawnBoss() {
    if (this.quest?.type === 'kill' && this.quest.target === 'boss' && !this.enemies.some((e) => e.type === 'boss'))
      this.enemies.push(this.spawn(this.map.boss));
  }

  advance(n = 1) {
    const q = this.quest;
    if (!q) return;
    this.progress += n;
    if (this.progress < (q.count || 1)) return this.emit('quest');
    if (q.gold) this.player.gold += q.gold;
    if (q.item) { this.gain(q.item); this.use(q.item); }
    this.stage++; this.progress = 0;
    this.maybeSpawnBoss();
    this.emit('quest', { done: true });
  }

  blocked(x, y, r) {
    const t = this.map.tile, g = this.map.ground;
    for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const c = g[Math.floor((y + dy) / t)]?.[Math.floor((x + dx) / t)];
      if (!c || c === '~') return true;
    }
    for (const list of [this.objects, this.npcs]) for (const o of list) {
      const s = o.solid;
      if (!s || Math.abs(o.x - x) > 60 || Math.abs(o.y - y) > 60) continue;
      if (s.r) { if (Math.hypot(o.x - x, o.y - y) < s.r + r) return true; continue; }
      const c = Math.cos(o.turn), n = Math.sin(o.turn), dx = x - o.x, dy = y - o.y;
      const lx = Math.abs(dx * c + dy * n), ly = Math.abs(-dx * n + dy * c);
      if (Math.hypot(Math.max(0, lx - s.hw), Math.max(0, ly - s.hl)) < r) return true;
    }
    return false;
  }

  move(o, dx, dy, r) {
    const stuck = this.blocked(o.x, o.y, r); // jangan terperangkap kalau dah bertindih
    if (stuck || !this.blocked(o.x + dx, o.y, r)) o.x += dx;
    if (stuck || !this.blocked(o.x, o.y + dy, r)) o.y += dy;
  }

  update(dt, input) {
    this.time += dt;
    const p = this.player, b = this.bal.player;
    const len = Math.hypot(input.x, input.y);
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
    p.energy = Math.min(b.energy, p.energy + b.regen * (1 + this.bonus('regen')) * dt);
    p.ghost = Math.max(0, p.ghost - dt); p.spinT = Math.max(0, p.spinT - dt);
    if (input.dodge) this.dodge(input);
    if (input.skill) this.cast(input.skill);
    p.moving = len > 0.15 && !p.dash;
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
    if (input.attack && p.cool <= 0 && !p.dash && p.spinT <= 0) this.attack();
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.enemies = this.enemies.filter((e) => !(e.dead && (e.type === 'boss' || e.temp)));
    this.updateWaves(dt);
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
    for (const e of this.enemies) {
      if (e.dead) continue;
      const r = this.bal.enemies[e.type].radius, d = dist(e, p);
      if (d > b.reach + r) continue;
      const cos = ((e.x - p.x) * p.face[0] + (e.y - p.y) * p.face[1]) / (d || 1);
      if (d > r + 6 && cos < Math.cos(b.arc)) continue;
      this.strike(e, 1);
    }
  }

  strike(e, power, from = this.player) {
    const d = dist(e, from) || 1, crit = this.rand() < 0.12;
    const dmg = Math.round((this.atk + this.rand() * 2) * power * (crit ? 1.8 : 1)), k = e.type === 'boss' ? 50 : 210;
    e.hp -= dmg; e.hurt = 0.18;
    e.kx = ((e.x - from.x) / d) * k; e.ky = ((e.y - from.y) / d) * k;
    this.emit('hit', { e, dmg, crit });
    if (e.hp <= 0) this.kill(e);
  }

  dodge(input) {
    const p = this.player, c = this.bal.player.dodge, l = Math.hypot(input.x, input.y);
    if (p.dash || p.spinT > 0) return;
    if (p.energy < c.cost) return this.emit('tired');
    p.energy -= c.cost; p.ghost = c.safe; p.attackT = 0; p.kx = p.ky = 0;
    const dir = l > 0.15 ? [input.x / l, input.y / l] : p.face;
    p.face = [...dir]; p.dash = { dir, speed: c.speed, t: c.time };
    this.emit('dodge');
  }

  // 'ok' | 'locked' | 'cooldown' | 'energy'
  skillState(s) {
    const p = this.player;
    return p.level < s.level ? 'locked' : p.cds[s.id] > 0 ? 'cooldown' : p.energy < s.cost ? 'energy' : 'ok';
  }

  cast(id) {
    const p = this.player, s = this.skills.find((x) => x.id === id), st = this.skillState(s);
    if (p.dash || p.spinT > 0) return;
    if (st !== 'ok') return this.emit(st === 'energy' ? 'tired' : st, s);
    p.energy -= s.cost; p.cds[id] = s.cooldown; p.attackT = 0;
    const power = s.power * (1 + this.bonus('skill'));
    this.emit('skill', s);
    if (id === 'spin') {
      p.spinT = 0.34;
      for (const e of this.enemies) if (!e.dead && dist(e, p) < s.radius + this.bal.enemies[e.type].radius) this.strike(e, power);
    } else if (id === 'dash') {
      p.ghost = s.time + 0.1; p.dash = { dir: [...p.face], speed: s.speed, t: s.time, power, width: s.width, hit: new Set() };
    } else {
      p.attackT = this.bal.player.attackTime; p.cool = this.bal.player.cooldown;
      this.waves.push({ x: p.x + p.face[0] * 10, y: p.y + p.face[1] * 10, dir: [...p.face], t: s.life, speed: s.speed, radius: s.radius, power, hit: new Set() });
    }
  }

  sweep(o, r) {
    for (const e of this.enemies) if (!e.dead && !o.hit.has(e) && dist(e, o) < r + this.bal.enemies[e.type].radius) { o.hit.add(e); this.strike(e, o.power, o); }
  }

  updateDash(dt) {
    const p = this.player, d = p.dash, t = Math.min(dt, d.t), n = Math.ceil((d.speed * t) / 4) || 1;
    for (let i = 0; i < n; i++) { // langkah kecil supaya tak tembus pagar
      this.move(p, (d.dir[0] * d.speed * t) / n, (d.dir[1] * d.speed * t) / n, this.bal.player.radius);
      if (d.hit) { d.x = p.x; d.y = p.y; this.sweep(d, d.width); }
    }
    if ((d.t -= dt) <= 0) p.dash = null;
  }

  updateWaves(dt) {
    for (const w of this.waves) { w.x += w.dir[0] * w.speed * dt; w.y += w.dir[1] * w.speed * dt; w.t -= dt; this.sweep(w, w.radius); }
    this.waves = this.waves.filter((w) => w.t > 0);
  }

  hurt(raw, from) {
    const p = this.player, dmg = Math.max(1, raw - this.def), d = dist(p, from) || 1;
    p.hp -= dmg; p.inv = this.bal.player.invuln;
    p.kx = ((p.x - from.x) / d) * 190; p.ky = ((p.y - from.y) / d) * 190;
    this.emit('hurt', { dmg });
    if (p.hp <= 0) this.die();
  }

  kill(e) {
    const b = this.bal.enemies[e.type], p = this.player;
    e.dead = 0.001; e.kx = e.ky = 0;
    const n = b.gold[0] + Math.floor(this.rand() * (b.gold[1] - b.gold[0] + 1));
    for (let i = 0; i < n; i++) this.drop('coin', e);
    for (const [id, chance] of e.temp ? [] : b.drops) {
      const owned = this.items[id].slot && (p.bag[id] || this.pickups.some((c) => c.type === id));
      if (!owned && this.rand() < chance) this.drop(id, e);
    }
    this.emit('kill', e);
    p.xp += b.xp;
    while (p.xp >= this.xpNeed) {
      p.xp -= this.xpNeed; p.level++;
      p.maxHp += this.bal.level.hp; p.atk += this.bal.level.atk; p.hp = this.maxHp;
      this.emit('level', this.skills.find((s) => s.level === p.level));
    }
    if (this.quest?.type === 'kill' && this.quest.target === e.type) this.advance();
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
    if (e.dead) {
      e.dead += dt;
      if (b.respawn && e.dead > b.respawn && dist(e.home, p) > 170) Object.assign(e, this.spawn({ type: e.type, ...e.home }));
      return;
    }
    e.hurt = Math.max(0, e.hurt - dt);
    this.knock(e, dt, b.radius * 0.7);
    const d = dist(e, p), far = dist(e, e.home);
    if (b.slam && this.updateSlam(e, b, d, far, dt)) return;
    e.hop -= dt;
    if (e.hop <= 0) { // lompat sekali, rehat sekejap
      e.hop = 1.0 + this.rand() * 0.25;
      let tx, ty, s = b.speed * 1.7;
      if (d < b.sight && far < 190) { tx = p.x - e.x; ty = p.y - e.y; }
      else if (far > 40) { tx = e.home.x - e.x; ty = e.home.y - e.y; }
      else { const a = this.rand() * 7; tx = Math.cos(a); ty = Math.sin(a); s *= 0.5; }
      const l = Math.hypot(tx, ty) || 1;
      e.face = [tx / l, ty / l]; e.vx = e.face[0] * s; e.vy = e.face[1] * s;
    }
    const air = (e.hop - 0.45) / 0.55; // >0 semasa di udara
    e.z = air > 0 && air < 1 ? Math.sin(air * Math.PI) * (e.type === 'boss' ? 12 : 7) : 0;
    if (air > 0 && air < 1) this.move(e, e.vx * dt, e.vy * dt, b.radius * 0.7);
    if (d < b.radius + 5 && p.inv <= 0 && p.ghost <= 0) this.hurt(b.atk, e);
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

  die() {
    const p = this.player, lost = Math.floor(p.gold / 2);
    p.gold -= lost; p.hp = this.maxHp; p.energy = this.bal.player.energy; p.inv = 2; p.dash = null; p.spinT = 0; p.kx = p.ky = 0;
    Object.assign(p, this.map.spawn, { face: [0, 1] });
    const boss = this.enemies.find((e) => e.type === 'boss');
    this.enemies = this.enemies.filter((e) => !e.temp); this.waves = [];
    if (boss) boss.raged = false;
    if (boss) Object.assign(boss, this.spawn(this.map.boss));
    this.emit('die', { lost });
  }

  nearby() {
    const p = this.player;
    let best = null, bd = 28;
    const see = (o, kind) => { const d = dist(o, p); if (d < bd) { bd = d; best = { kind, o }; } };
    this.npcs.forEach((n) => see(n, 'npc'));
    this.objects.forEach((o) => { if (o.type === 'chest' && !o.open) see(o, 'chest'); });
    return best;
  }

  // Pulangkan dialog { name, lines, after?, choice? } untuk dipaparkan UI
  interact() {
    const t = this.nearby(), q = this.quest;
    if (!t) return null;
    if (t.kind === 'chest') {
      if (q?.type !== 'open' || q.target !== t.o.id) return { name: 'Peti', lines: ['Peti ni terkunci oleh kuasa lendir.'] };
      return { name: 'Peti Pusaka', lines: q.lines, before: () => { t.o.open = true; }, after: () => this.advance() };
    }
    const n = t.o, p = this.player, d = dist(n, p) || 1;
    n.face = [(p.x - n.x) / d, (p.y - n.y) / d]; p.face = [-n.face[0], -n.face[1]];
    if (q?.type === 'talk' && q.target === n.id) return { name: n.name, lines: q.lines, after: () => this.advance() };
    if (n.heal) return { name: n.name, lines: n.lines, after: () => { p.hp = this.maxHp; p.energy = this.bal.player.energy; this.emit('heal'); } };
    if (n.shop) return { name: n.name, lines: n.lines, after: () => this.emit('shop') };
    if (n.id === 'tok' && q?.reminder) return { name: n.name, lines: q.reminder };
    return { name: n.name, lines: n.lines };
  }
}
