// Lembaran semakan sprite: (await import('/tools/lihat.js')).sheet([[['hero_idle', putar, kamera], ...], ...], skala). Darjah.
export function sheet(rows, k = 6) {
  document.getElementById('sheet')?.remove();
  if (!rows) return;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.id = 'sheet'; c.width = innerWidth; c.height = innerHeight; c.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:100vh';
  g.imageSmoothingEnabled = false; g.fillStyle = '#85ad48'; g.fillRect(0, 0, c.width, c.height);
  let y = 4;
  for (const r of rows) {
    let x = 4, mh = 0;
    for (const [n, t, a] of r) {
      const s = window.__rpg.view.stacks[n], f = s.make(((Math.round((t + a) / 11.25) % 32) + 32) % 32, ((Math.round(a / 45) % 8) + 8) % 8), w = f.img.width, h = f.img.height;
      g.drawImage(f.img, x, y, w * k, h * k); x += w * k + 12; mh = Math.max(mh, h * k);
    }
    y += mh + 8;
  }
  document.body.append(c);
}
