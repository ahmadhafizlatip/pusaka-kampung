import { SQUASH } from './stacks.js';

const PAL = {
  '.': ['#6fae5a', '#79b861', '#66a354'], ',': ['#cfa76c', '#d8b279', '#c49b61'], s: ['#e0cb8e', '#e8d59b', '#d6bf80'],
  '#': ['#8d909c', '#989ba6', '#7f828f'], '~': ['#3f86b8', '#4791c2', '#3a7dae'], '=': ['#9a6840', '#a87448', '#85573a'],
};
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const turnOf = (f) => Math.atan2(-f[0], f[1]); // sprite menghadap +y

export class Renderer {
  constructor(canvas, stacks, map) {
    Object.assign(this, { canvas, stacks, map, cam: { x: 0, y: 0, a: 0 }, shake: 0, parts: [], texts: [], rings: [] });
    this.out = canvas.getContext('2d');
    this.low = document.createElement('canvas'); this.g = this.low.getContext('2d');
    this.shade = document.createElement('canvas'); this.sg = this.shade.getContext('2d');
    this.ground = this.paintGround();
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    this.canvas.width = W; this.canvas.height = H;
    this.scale = Math.max(1, Math.round(Math.sqrt(W * H) / 270));
    for (const c of [this.low, this.shade]) { c.width = Math.ceil(W / this.scale) + 2; c.height = Math.ceil(H / this.scale) + 2; }
  }

  paintGround() {
    const { ground, tile: T } = this.map, n = ground.length, c = document.createElement('canvas');
    c.width = c.height = n * T;
    const g = c.getContext('2d');
    // sempadan tile digoyang sedikit supaya tak nampak petak; jambatan dan batu kekal lurus
    const at = (x, y) => ground[Math.min(n - 1, Math.max(0, y))][Math.min(n - 1, Math.max(0, x))];
    for (let y = 0; y < n * T; y += 2) for (let x = 0; x < n * T; x += 2) {
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      let k = at(tx, ty);
      if (k !== '=' && k !== '#') {
        const wob = at(Math.floor((x + Math.sin(y * 0.19) * 3 + (hash(x, y) - 0.5) * 3) / T), Math.floor((y + Math.sin(x * 0.17) * 3 + (hash(y, x) - 0.5) * 3) / T));
        if (wob !== '=' && wob !== '#') k = wob;
      }
      const p = PAL[k], patch = hash(x >> 3, y >> 3), h = hash(x + 9, y + 5);
      let col = h < 0.05 ? p[1] : h > 0.95 ? p[2] : patch > 0.82 && k === '.' ? p[1] : p[0];
      if (k === '#' && (x % T === 0 || y % T === 0)) col = p[2];
      if (k === '=') col = x % 8 === 0 ? p[2] : (x >> 3) % 2 ? p[0] : p[1];
      g.fillStyle = col; g.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 2600; i++) { // rumput dan bunga kecil
      const x = Math.floor(hash(i, 1) * n * T), y = Math.floor(hash(i, 2) * n * T);
      if (at(Math.floor(x / T), Math.floor(y / T)) !== '.') continue;
      if (i % 9 === 0) { g.fillStyle = ['#f6e27a', '#f4f0ea', '#f08ca0'][i % 3 === 0 ? (i / 9) % 3 : 0]; g.fillRect(x, y, 2, 2); }
      else { g.fillStyle = '#5a9649'; g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y + 1, 1, 2); }
    }
    return c;
  }

  project(x, y) {
    const dx = x - this.cam.x, dy = y - this.cam.y, c = Math.cos(this.cam.a), s = Math.sin(this.cam.a);
    return [this.low.width / 2 + dx * c - dy * s, this.low.height * 0.54 + (dx * s + dy * c) * SQUASH];
  }

  burst(x, y, col, n = 10, z = 6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 20 + Math.random() * 50; this.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 30 + Math.random() * 50, t: 0.5 + Math.random() * 0.3, col, s: Math.random() < 0.4 ? 3 : 2 }); }
  }
  ring(x, y, r, col, time = 0.35) { this.rings.push({ x, y, r, col, time, t: 0 }); }
  text(x, y, str, col = '#fff', z = 26) { this.texts.push({ x, y, z, str, col, t: 0.9 }); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 14);
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 190 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } p.t -= dt; }
    this.parts = this.parts.filter((p) => p.t > 0);
    for (const t of this.texts) { t.t -= dt; t.z += dt * 16; }
    this.texts = this.texts.filter((t) => t.t > 0);
    for (const q of this.rings) q.t += dt / q.time;
    this.rings = this.rings.filter((q) => q.t < 1);
  }

  sprites(game) {
    const list = [], a = this.cam.a, p = game.player, step = Math.floor(p.walk) % 4;
    const push = (name, o, turn, z = 0, extra) => {
      const [x, y] = this.project(o.x, o.y), st = this.stacks[name], m = st.R + st.h;
      if (x < -m || y < -m || x > this.low.width + m || y > this.low.height + m + st.h) return;
      list.push({ st, x, y, z, f: st.frame(turn + a), ...extra });
    };
    for (const o of game.objects) push(o.type === 'chest' && o.open ? 'chest_open' : o.type, o, o.turn);
    for (const n of game.npcs) push(n.sprite, n, turnOf(n.face), 0, { mark: game.quest?.type === 'talk' && game.quest.target === n.id });
    for (const e of game.enemies) if (!e.dead) push(e.type + (e.slam && !e.slam.from ? '_squash' : e.z > 0 ? '' : e.hop < 0.18 || e.hop > 0.9 ? '_squash' : ''), e, turnOf(e.face), e.z, { white: e.hurt > 0.06, bar: e.hp < e.maxHp && e.type !== 'boss' ? e.hp / e.maxHp : 0 });
    // bayang dodge/tikaman
    if (p.dash) for (const k of [3, 2, 1]) push('hero_walk0', { x: p.x - p.dash.dir[0] * k * 9, y: p.y - p.dash.dir[1] * k * 9 }, turnOf(p.face), 0, { alpha: 0.5 - k * 0.12, noShadow: true });
    for (const c of game.pickups) push(c.type, c, game.time * 3, 2 + Math.abs(Math.sin(game.time * 4 + c.x)) * 3 + Math.max(0, 0.35 - c.t) * 30);
    const spin = p.spinT > 0 ? (p.spinT / 0.34) * Math.PI * 4 : 0;
    const pose = p.attackT > 0 || spin || p.dash?.hit ? 'hero_attack' : p.moving ? ['hero_walk0', 'hero_idle', 'hero_walk1', 'hero_idle'][step] : 'hero_idle';
    push(pose, p, turnOf(p.face) - spin, p.moving && step % 2 ? 1 : 0, { hero: true, hide: p.inv > 0 && Math.floor(game.time * 14) % 2 === 0 });
    return list.sort((q, r) => q.y - r.y);
  }

  draw(game) {
    const { g, sg, low, shade, cam } = this, W = low.width, H = low.height;
    g.imageSmoothingEnabled = false;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2f5e4b'; g.fillRect(0, 0, W, H);
    const c = Math.cos(cam.a), s = Math.sin(cam.a), [ox, oy] = this.project(0, 0);
    g.setTransform(c, s * SQUASH, -s, c * SQUASH, ox, oy); g.drawImage(this.ground, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    // kilauan air
    const T = this.map.tile, G = this.map.ground;
    g.fillStyle = '#9fd4ea';
    for (let y = 0; y < G.length; y++) for (let x = 0; x < G.length; x++) if (G[y][x] === '~') {
      const h = hash(x, y), ph = (game.time * 0.35 + h) % 1;
      if (ph > 0.55) continue;
      const [X, Y] = this.project((x + 0.3 + hash(y, x) * 0.4) * T, (y + ph) * T);
      if (X > 0 && Y > 0 && X < W && Y < H) g.fillRect(Math.round(X), Math.round(Y), 2 + Math.round(Math.sin(ph * 5.7) * 4), 1);
    }
    const list = this.sprites(game);
    sg.clearRect(0, 0, W, H);
    for (const o of list) if (!o.noShadow) sg.drawImage(o.f.shadow, Math.round(o.x) - o.st.R, Math.round(o.y) - o.st.base);
    g.globalAlpha = 0.27; g.drawImage(shade, 0, 0); g.globalAlpha = 1;
    for (const e of game.enemies) if (e.slam && !e.dead) this.telegraph(e.slam, game);
    for (const q of this.rings) this.circle(q.x, q.y, q.r * (0.35 + 0.65 * q.t), q.col, q.t < 0.5 ? 3 : 2);
    this.slash(game);
    for (const w of game.waves) this.wave(w);
    for (const o of list) this.blit(o, game);
    const hero = list.find((o) => o.hero); // nampak samar bila terlindung
    if (hero && !hero.hide) { g.globalAlpha = 0.3; this.blit({ ...hero, mark: false }, game); g.globalAlpha = 1; }
    for (const p of this.parts) { const [x, y] = this.project(p.x, p.y); g.fillStyle = p.col; g.fillRect(Math.round(x), Math.round(y - p.z), p.s, p.s); }

    const o = this.out, k = this.scale, j = this.shake;
    const dx = Math.round((this.canvas.width - W * k) / 2 + (Math.random() - 0.5) * j * k), dy = Math.round((this.canvas.height - H * k) / 2 + (Math.random() - 0.5) * j * k);
    o.imageSmoothingEnabled = false; o.drawImage(low, dx, dy, W * k, H * k);
    o.textAlign = 'center'; o.font = `800 ${7 * k}px ui-monospace, Consolas, monospace`; o.lineWidth = k * 1.6; o.strokeStyle = '#1e1828'; o.lineJoin = 'round';
    for (const t of this.texts) { const [x, y] = this.project(t.x, t.y); o.globalAlpha = Math.min(1, t.t * 3); o.fillStyle = t.col; o.strokeText(t.str, x * k + dx, (y - t.z) * k + dy); o.fillText(t.str, x * k + dx, (y - t.z) * k + dy); }
    o.globalAlpha = 1;
  }

  blit(o, game) {
    if (o.hide) return;
    const { g } = this, x = Math.round(o.x) - o.st.R, y = Math.round(o.y - o.z) - o.st.base;
    if (o.white) g.filter = 'brightness(2.4)';
    if (o.alpha) g.globalAlpha = o.alpha;
    g.drawImage(o.f.img, x, y);
    if (o.alpha) g.globalAlpha = 1;
    if (o.white) g.filter = 'none';
    const X = Math.round(o.x);
    if (o.bar) { const Y = Math.round(o.y) - o.st.h - 9; g.fillStyle = '#1e1828'; g.fillRect(X - 9, Y, 18, 4); g.fillStyle = '#e8505b'; g.fillRect(X - 8, Y + 1, Math.ceil(16 * o.bar), 2); }
    if (o.mark) { const Y = Math.round(o.y) - 42 + Math.round(Math.sin(game.time * 4) * 2); g.fillStyle = '#1e1828'; g.fillRect(X - 3, Y - 1, 6, 13); g.fillStyle = '#ffd34d'; g.fillRect(X - 2, Y, 4, 7); g.fillRect(X - 2, Y + 8, 4, 3); }
  }

  circle(x, y, r, col, size = 2) {
    const { g } = this, n = Math.ceil(r * 2.6); g.fillStyle = col;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, [X, Y] = this.project(x + Math.cos(a) * r, y + Math.sin(a) * r); g.fillRect(Math.round(X), Math.round(Y), size, size); }
  }

  telegraph(s, game) {
    const { g } = this, c = game.bal.enemies.boss.slam, u = Math.min(1, s.t / (c.charge + c.leap)), [X, Y] = this.project(s.x, s.y);
    for (const [r, a] of [[s.radius, 0.22], [s.radius * u, 0.4]]) { // penuh bila raja mendarat
      g.globalAlpha = a; g.fillStyle = '#e8303c';
      for (let y = -Math.floor(r * SQUASH); y <= r * SQUASH; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (y / SQUASH) ** 2))); g.fillRect(Math.round(X) - w, Math.round(Y) + y, w * 2, 1); }
    }
    g.globalAlpha = 1; this.circle(s.x, s.y, s.radius, '#ff5a5f', 2);
  }

  wave(w) {
    const { g } = this, mid = Math.atan2(w.dir[1], w.dir[0]);
    for (const [r, col] of [[w.radius - 4, '#f08c3c'], [w.radius - 2, '#ffd34d'], [w.radius, '#fff6cf']]) for (let i = -9; i <= 9; i++) {
      const a = mid + i * 0.14, k = 1 - Math.abs(i) / 26, [X, Y] = this.project(w.x + Math.cos(a) * r * k, w.y + Math.sin(a) * r * k);
      g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y) - 8, 2, 2);
    }
  }

  slash(game) {
    const p = game.player;
    if (p.attackT <= 0) return;
    const { g } = this, b = game.bal.player, prog = 1 - p.attackT / b.attackTime, mid = Math.atan2(p.face[1], p.face[0]);
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      if (u > prog * 1.5 || u < prog * 1.5 - 0.8) continue;
      for (const r of [b.reach - 5, b.reach - 2, b.reach + 1]) {
        const ang = mid - b.arc + u * b.arc * 2, [x, y] = this.project(p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r);
        g.fillStyle = r > b.reach ? '#ffffff' : '#cfe6f2'; g.fillRect(Math.round(x), Math.round(y) - 9, 2, 2);
      }
    }
  }
}
