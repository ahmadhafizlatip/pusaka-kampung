// Bakar setiap sprite stack kepada 32 sudut siap-garis-luar, supaya setiap frame cuma beberapa drawImage.
export const ANGLES = 32, SQUASH = 0.75;
const TAU = Math.PI * 2, INK = [30, 24, 40];

export class Stack {
  constructor(img, { w, l, h }) {
    if (img.width !== w * h || img.height !== l) throw new Error(`Saiz jalur tak padan: ${img.src}`);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    this.px = x.getImageData(0, 0, c.width, c.height).data;
    Object.assign(this, { w, l, h, stride: w * h, frames: [] });
    this.R = Math.ceil(Math.hypot(w, l) / 2) + 2;
    this.base = h + Math.ceil(this.R * SQUASH) + 1; // baris titik tanah
    this.nx = this.normals();
  }

  solid(x, y, z) { return x >= 0 && y >= 0 && x < this.w && y < this.l && z >= 0 && z < this.h && this.px[(y * this.stride + z * this.w + x) * 4 + 3] > 127; }

  // arah dinding setiap voxel, untuk cahaya yang ikut kamera
  normals() {
    const { w, l, h } = this, n = new Float32Array(w * l * h * 2);
    for (let z = 0, i = 0; z < h; z++) for (let y = 0; y < l; y++) for (let x = 0; x < w; x++, i += 2) {
      if (!this.solid(x, y, z)) continue;
      let a = 0, b = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && !this.solid(x + dx, y + dy, z)) { a += dx; b += dy; }
      const m = Math.hypot(a, b) || 1; n[i] = a / m; n[i + 1] = b / m;
    }
    return n;
  }

  frame(turn) {
    const i = ((Math.round((turn / TAU) * ANGLES) % ANGLES) + ANGLES) % ANGLES;
    return (this.frames[i] ||= this.bake((i / ANGLES) * TAU));
  }

  bake(t) {
    const { w, l, h, R, base, px, stride } = this, W = R * 2, H = base + Math.ceil(R * SQUASH) + 2, c = Math.cos(t), s = Math.sin(t);
    const img = new ImageData(W, H), o = img.data, cx = (w - 1) / 2, cy = (l - 1) / 2;
    const SW = W + h, shadow = new ImageData(SW, H), sh = shadow.data;
    const top = Math.ceil(R * SQUASH);
    for (let z = h - 1; z >= 0; z--) for (let gy = -top; gy <= top; gy++) {
      const Y = base + gy - z, dy = gy / SQUASH, sy = base + gy - Math.round(z * 0.22);
      for (let X = 0; X < W; X++) {
        // cuba titik lebih depan dulu: squash 0.75 melangkau satu baris setiap empat, dan mata/tingkap cuma sebaris tebal
        const dx = X - R + 0.5;
        let u, v, p = -1;
        for (const d of [dy + 0.65, dy]) {
          u = Math.round(dx * c + d * s + cx); v = Math.round(-dx * s + d * c + cy);
          if (u < 0 || v < 0 || u >= w || v >= l) continue;
          const i = (v * stride + z * w + u) * 4;
          if (px[i + 3] > 127) { p = i; break; }
        }
        if (p < 0) continue;
        sh[(sy * SW + X + Math.round(z * 0.5)) * 4 + 3] = 255;
        const q = (Y * W + X) * 4;
        if (o[q + 3]) continue;
        let k = 1.06;
        if (z < h - 1 && px[p + w * 4 + 3] > 127) { // ada voxel di atas: ini dinding
          const n = (z * w * l + v * w + u) * 2, nx = this.nx[n] * c - this.nx[n + 1] * s;
          k = 0.86 - 0.17 * nx;
        }
        o[q] = px[p] * k; o[q + 1] = px[p + 1] * k; o[q + 2] = px[p + 2] * k; o[q + 3] = 255;
      }
    }
    const edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = (y * W + x) * 4;
      if (!o[q + 3] && ((x && o[q - 1]) || (x < W - 1 && o[q + 7]) || (y && o[q - W * 4 + 3]) || (y < H - 1 && o[q + W * 4 + 3]))) edge.push(q);
    }
    for (const q of edge) { o[q] = INK[0]; o[q + 1] = INK[1]; o[q + 2] = INK[2]; o[q + 3] = 255; }
    const mk = (d) => { const e = document.createElement('canvas'); e.width = d.width; e.height = d.height; e.getContext('2d').putImageData(d, 0, 0); return e; };
    return { img: mk(img), shadow: mk(shadow) };
  }
}

export async function loadStacks(onProgress) {
  const meta = await (await fetch('assets/sprites/sprites.json')).json(), out = {}, names = Object.keys(meta);
  await Promise.all(names.map(async (n) => { const im = new Image(); im.src = `assets/sprites/${n}.png`; await im.decode(); out[n] = new Stack(im, meta[n]); }));
  const early = names.filter((n) => !meta[n].late), late = names.filter((n) => meta[n].late).flatMap((n) => Array.from({ length: ANGLES }, (_, i) => [n, i]));
  let done = 0, last = performance.now();
  for (const n of early) for (let i = 0; i < ANGLES; i++) {
    out[n].frame((i / ANGLES) * TAU); done++;
    if (performance.now() - last > 30) { onProgress(done / (early.length * ANGLES)); await new Promise((r) => setTimeout(r)); last = performance.now(); }
  }
  onProgress(1);
  // baki dibakar sedikit demi sedikit semasa main; frame() tetap bakar serta-merta kalau perlu lebih awal
  const bakeNext = () => { for (const t = performance.now(); late.length && performance.now() - t < 3;) { const [n, i] = late.shift(); out[n].frame((i / ANGLES) * TAU); } };
  return { stacks: out, bakeNext };
}
