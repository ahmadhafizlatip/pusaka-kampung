"""Penanda aras prestasi: masa muat, muat turun, FPS, masa kerja setiap bingkai, memori dan sampah (GC).

Perlu Python Playwright dan Google Chrome (channel="chrome"): pip install playwright
Guna: python tools/prestasi.py [--root FOLDER] [--port 8160] [--out hasil.json] [--profil desktop,mudah4x,...] [--saat 6]
      python tools/prestasi.py --banding FOLDER_LAMA   (bingkai beku: piksel kanvas seni sama dengan binaan lama?)

Profil: desktop (1920x1080, CPU 1x), desktop4x (CPU 4x), mudah4x / mudah6x (telefon landskap 915x412 DPR 2.625, sentuh, CPU 4x / 6x).
Babak (setiap satu: --panas saat (lalai 2) selepas masuk, kemudian --saat diukur dengan bingkai sebenar requestAnimationFrame):
  kampung   Kampung siang, penduduk dan NPC, hero berjalan dalam bulatan, kamera dipusing (Q/R) setiap 2 s
  paya      Paya waktu senja (gelap, kelip-kelip, kolam cahaya), hero berjalan
  bos       Buaya Putih di sarang paya, hero menyerang terus
  bendang   Bendang Tiga Parit, hero berjalan
  bukit     Perut Bukit (Bab 6): gua gelap, batu hidup, hero berjalan
  akhir     Pertarungan akhir Waris Tambang di dasar perigi (Bab 6), hero menyerang terus
Masa kerja = masa panggilan requestAnimationFrame permainan (tick + lukis), diukur dengan performance.now().
Sampah: performance.memory (--enable-precise-memory-info), jumlah kenaikan heap = peruntukan, setiap jatuhan > 256 KB = GC.
"""
import argparse, json, os, statistics, subprocess, sys, time
from playwright.sync_api import sync_playwright

PROFIL = {
    'desktop': dict(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1, cpu=1),
    'desktop4x': dict(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1, cpu=4),
    'mudah4x': dict(viewport={'width': 915, 'height': 412}, device_scale_factor=2.625, is_mobile=True, has_touch=True, cpu=4),
    'mudah6x': dict(viewport={'width': 915, 'height': 412}, device_scale_factor=2.625, is_mobile=True, has_touch=True, cpu=6),
}

# dipasang sebelum skrip permainan: setiap panggilan requestAnimationFrame diukur, dan audio yang dinyahkod dikira
INIT = r"""
(() => {
  const raf = window.requestAnimationFrame.bind(window), pf = window.__pf = { on: false, work: [], ts: [], heap: [], drive: null, pcm: 0, pcmN: 0 };
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (pf.drive) try { pf.drive(t); } catch (e) { pf.err = String(e); }
    const a = performance.now(); cb(t); const b = performance.now();
    if (pf.on) { pf.work.push(b - a); pf.ts.push(t); pf.heap.push(performance.memory ? performance.memory.usedJSHeapSize : 0); }
  });
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { const d = AC.prototype.decodeAudioData; AC.prototype.decodeAudioData = function (...a) { return d.apply(this, a).then((b) => { pf.pcm += b.length * b.numberOfChannels * 4; pf.pcmN++; return b; }); }; }
})();
"""

# persediaan setiap babak dan pemandu input setiap bingkai (dijalankan dalam halaman)
BABAK = {
    'kampung': r"""async () => {
      const R = window.__rpg, T = await import('/tools/test_bab12.js'); T.prep({ map: 'kampung', done: T.upto('tamat') });
      const g = R.game, p = g.player, o = { x: p.x, y: p.y }; let n = 0, last = 0;
      window.__pf.drive = (t) => { const a = t / 1400; R.input.stick = [Math.cos(a) * 0.9, Math.sin(a) * 0.9]; p.hp = p.maxHp;
        if (t - last > 2000) { last = t; R.input.pressed.add(n++ % 4 < 2 ? 'KeyR' : 'KeyQ'); } };
    }""",
    'paya': r"""async () => {
      const R = window.__rpg, T = await import('/tools/test_bab12.js'); T.prep({ map: 'paya', done: T.upto('buaya') });
      const p = R.game.player;
      window.__pf.drive = (t) => { const a = t / 1600; R.input.stick = [Math.cos(a), Math.sin(a) * 0.8]; p.hp = p.maxHp; };
    }""",
    'bos': r"""async () => {
      const R = window.__rpg, g = R.game; if (R.adegan.on) R.adegan.finish(); R.ui.close(); R.ui.closePanel();
      g.reset(); const s = g.save(); s.misi = g.misi.fromStage(g.stageOf('buaya'), 0); s.map = 'paya';
      Object.assign(s.player, { level: 5, maxHp: 54, hp: 54, atk: 7, x: 384, y: 480, bag: { ...s.player.bag, keris_pusaka: 1 }, equip: { ...s.player.equip, senjata: 'keris_pusaka' } });
      g.load(s); R.view.setMap(g.map); R.view.cam.x = g.player.x; R.view.cam.y = g.player.y;
      const p = g.player;
      window.__pf.drive = () => { const b = g.enemies.find((e) => e.type === 'buaya' && !e.dead); p.hp = p.maxHp;
        if (b) { b.hp = Math.max(b.hp, 200); const dx = b.x - p.x, dy = b.y - p.y, l = Math.hypot(dx, dy) || 1, c = Math.cos(R.view.cam.a), s = Math.sin(R.view.cam.a);
          const x = dx / l, y = dy / l; R.input.stick = l > 26 ? [x * c - y * s, x * s + y * c] : [0, 0]; R.input.held = true; } };
    }""",
    'bendang': r"""async () => {
      const R = window.__rpg, T = await import('/tools/test_bab12.js'); T.prep({ map: 'bendang', done: T.upto('tamat') });
      const p = R.game.player;
      window.__pf.drive = (t) => { const a = t / 1500; R.input.stick = [Math.cos(a), Math.sin(a)]; p.hp = p.maxHp; };
    }""",
    'bukit': r"""async () => {
      const R = window.__rpg, T = await import('/tools/test_bab12.js'); T.prep({ map: 'bukit', done: T.upto('tiga_ikat') });
      const p = R.game.player;
      window.__pf.drive = (t) => { const a = t / 1500; R.input.stick = [Math.cos(a), Math.sin(a) * 0.8]; p.hp = p.maxHp; };
    }""",
    'akhir': r"""async () => {
      const R = window.__rpg, g = R.game, T = await import('/tools/test_bab12.js'), c = (x) => x * 16 + 8;
      T.prep({ map: 'bukit', done: T.upto('galah_lumpuh'), x: c(24), y: c(17) }); // masuk dasar perigi: Waris Tambang mula
      const p = g.player;
      window.__pf.drive = () => { const w = g.waris; p.hp = p.maxHp;
        if (w && !w.dead) { w.hp = Math.max(w.hp, 120); const dx = w.x - p.x, dy = w.y - p.y, l = Math.hypot(dx, dy) || 1, c = Math.cos(R.view.cam.a), s = Math.sin(R.view.cam.a);
          const x = dx / l, y = dy / l; R.input.stick = l > 26 ? [x * c - y * s, x * s + y * c] : [0, 0]; R.input.held = true; } };
    }""",
}

STAT = r"""() => {
  const R = window.__rpg, st = Object.values(R.view.stacks); let f = 0, px = 0;
  const seen = new Set();
  for (const s of st) for (const k in s.frames) { const v = s.frames[k]; if (seen.has(v)) continue; seen.add(v); f++; px += v.img.width * v.img.height + v.shadow.width * v.shadow.height; }
  return { frames: f, canvasMB: px * 4 / 1048576, heapMB: performance.memory.usedJSHeapSize / 1048576, kualiti: R.kualiti ? R.kualiti() : null };
}"""


def ringkas(pf, saat):
    w, ts, heap = pf['work'], pf['ts'], pf['heap']
    if len(ts) < 2: return {}
    dur = (ts[-1] - ts[0]) / 1000
    gap = [b - a for a, b in zip(ts, ts[1:])]
    alloc, gc = 0, 0
    for a, b in zip(heap, heap[1:]):
        if b >= a: alloc += b - a
        elif a - b > 262144: gc += 1
    q = statistics.quantiles(w, n=100)
    return dict(fps=round((len(ts) - 1) / dur, 1), kerja_p50=round(q[49], 2), kerja_p95=round(q[94], 2), kerja_maks=round(max(w), 1),
                bingkai_p95=round(statistics.quantiles(gap, n=100)[94], 1), panjang50=sum(1 for x in w if x > 50), lewat=sum(1 for x in gap if x > 34),
                alloc_mb_s=round(alloc / dur / 1048576, 2), gc=gc, bingkai=len(ts))


def muat(b, base, prof):
    """Masa ke menu, bait dimuat turun (sebelum dan selepas audio dibuka), PCM audio dinyahkod."""
    kw = {k: v for k, v in prof.items() if k != 'cpu'}
    ctx = b.new_context(**kw); pg = ctx.new_page(); pg.add_init_script(INIT)
    cdp = ctx.new_cdp_session(pg); cdp.send('Network.enable'); cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': prof['cpu']})
    jumlah = {'b': 0, 'n': 0, 'jenis': {}}
    url = {}
    cdp.on('Network.responseReceived', lambda e: url.__setitem__(e['requestId'], e['response']['url']))
    def siap(e):
        u = url.get(e['requestId'], ''); jumlah['b'] += e['encodedDataLength']; jumlah['n'] += 1
        j = 'audio' if '/audio/' in u else 'sprite' if u.endswith('.png') else 'json' if u.endswith('.json') else 'kod'
        jumlah['jenis'][j] = jumlah['jenis'].get(j, 0) + e['encodedDataLength']
    cdp.on('Network.loadingFinished', siap)
    t = time.time(); pg.goto(base); pg.wait_for_function('window.__rpg && !document.getElementById("menu").hidden', timeout=300_000)
    menu = time.time() - t
    sebelum = dict(bait=jumlah['b'], minta=jumlah['n'], jenis=dict(jumlah['jenis']))
    pg.keyboard.press('Shift'); pg.evaluate('() => window.__rpg.mula()')
    t = time.time()
    while time.time() - t < 25 and not pg.evaluate('() => window.__rpg.audio().siap'): time.sleep(0.25)
    time.sleep(1.0)  # bunyi kawasan yang dimuat malas
    audio = pg.evaluate('() => ({ pcmMB: window.__pf.pcm / 1048576, n: window.__pf.pcmN, dimuat: window.__rpg.audio().dimuat })')
    return pg, ctx, cdp, dict(menu_s=round(menu, 2), sebelum_main=sebelum, selepas_audio=dict(bait=jumlah['b'], minta=jumlah['n'], jenis=dict(jumlah['jenis'])), audio=audio)


def jalan(a):
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', args=['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'])
        base = f'http://127.0.0.1:{a.port}/'
        for nama in a.profil.split(','):
            prof = PROFIL[nama]
            pg, ctx, cdp, m = muat(b, base, prof)
            m['gpu'] = pg.evaluate("() => { const g = document.createElement('canvas').getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : null; }")
            hasil = {'muat': m, 'babak': {}}
            print(nama, json.dumps(m), flush=True)
            for bb in a.babak.split(','):
                pg.evaluate(BABAK[bb]); pg.evaluate('(k) => window.__rpg.kualiti && window.__rpg.kualiti(k)', a.kualiti); time.sleep(a.panas)
                pg.evaluate('() => { gc && gc(); Object.assign(window.__pf, { work: [], ts: [], heap: [], on: true }); }')
                s0 = pg.evaluate(STAT)
                time.sleep(a.saat)
                pf = pg.evaluate('() => { const p = window.__pf; p.on = false; return { work: p.work, ts: p.ts, heap: p.heap, err: p.err || null }; }')
                s1 = pg.evaluate(STAT)
                r = ringkas(pf, a.saat); r.update(heap_mb=round(s1['heapMB'], 1), sudut_dibakar=s1['frames'], kanvas_mb=round(s1['canvasMB'], 1), kualiti=s1['kualiti'], ralat=pf['err'])
                hasil['babak'][bb] = r
                if a.gambar: pg.screenshot(path=os.path.join(a.gambar, f'{a.label}_{nama}_{bb}.png'))
                print(' ', bb, json.dumps(r), flush=True)
            pg.evaluate('() => { window.__pf.drive = null; }')
            out[nama] = hasil
            ctx.close()
        b.close()
    return out


# ---- bingkai beku: lukis keadaan tetap (tanpa zarah, gegar, masa) dan bandingkan piksel kanvas seni ----
BEKU = r"""async ([map, a, done, x, y]) => {
  const R = window.__rpg, T = await import('/tools/test_bab12.js'), r = Math.random; let q = 1; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; // musuh dan zarah: rawak tetap
  T.prep({ map, done: T.upto(done), x: x ?? undefined, y: y ?? undefined }); Math.random = r;
  const v = R.view, g = R.game; v.cam.a = a; R.kualiti && R.kualiti('tinggi');
  for (const st of Object.values(v.stacks)) for (let i = 0; i < 32; i++) for (const l of [1, 8, Math.round(a / (Math.PI / 4)) % 8]) st.make(i, l); // semua sudut cahaya ini siap: tiada bingkai sementara
  g.time = 12.5; v.parts = []; v.texts = []; v.rings = []; v.shake = 0; v.seen = g.time; v.fade = new Map();
  Math.random = () => 0.5; v.draw(g); Math.random = r;
  const d = v.g.getImageData(0, 0, v.low.width, v.low.height).data; let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
  return { w: v.low.width, h: v.low.height, hash: h >>> 0, url: v.low.toDataURL() };
}"""
BEKU_BABAK = [('kampung', 0.7853981633974483, 'tamat'), ('kampung', 2.356194490192345, 'tamat'), ('paya', 0, 'buaya'), ('bendang', 0.7853981633974483, 'tamat'), ('balai', 0.7853981633974483, 'tamat'), ('jeti', 0, 'tamat'),
              ('bukit', 0.7853981633974483, 'tiga_ikat'), ('bukit', 0, 'galah_lumpuh', 392, 200), ('asing', 0.7853981633974483, 'tamat')]  # Bab 6: Perut Bukit, Dasar Perigi, jeti asing


def beku(port, label, gambar):
    res = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        ctx = b.new_context(viewport={'width': 1280, 'height': 720}); pg = ctx.new_page()
        pg.goto(f'http://127.0.0.1:{port}/'); pg.wait_for_function('window.__rpg && !document.getElementById("menu").hidden', timeout=300_000)
        pg.evaluate('() => window.__rpg.mula()')
        for m, a, d, *xy in BEKU_BABAK:
            r = pg.evaluate(BEKU, [m, a, d, *(xy or [None, None])]); res.append(r)
            if gambar:
                import base64
                open(os.path.join(gambar, f'beku_{label}_{m}_{round(a * 57.3)}.png'), 'wb').write(base64.b64decode(r['url'].split(',')[1]))
        b.close()
    return res


def pelayan(root, port):
    s = subprocess.Popen([sys.executable, os.path.join(root, 'tools', 'serve.py'), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0); return s


def main():
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--port', type=int, default=8160)
    ap.add_argument('--out')
    ap.add_argument('--label', default='kini')
    ap.add_argument('--gambar', help='folder tangkapan skrin')
    ap.add_argument('--profil', default='desktop,desktop4x,mudah4x,mudah6x')
    ap.add_argument('--babak', default='kampung,paya,bos,bendang')
    ap.add_argument('--saat', type=float, default=6)
    ap.add_argument('--kualiti', default='tinggi', help='auto, tinggi atau rendah (binaan yang ada Tetapan Kualiti sahaja); dipilih semula setiap babak')
    ap.add_argument('--panas', type=float, default=2, help='saat selepas babak disediakan sebelum diukur (20+ = keadaan stabil)')
    ap.add_argument('--banding', help='folder binaan lama: bandingkan bingkai beku piksel demi piksel')
    a = ap.parse_args()
    if a.gambar: os.makedirs(a.gambar, exist_ok=True)
    if a.banding:
        s1, s2 = pelayan(a.root, a.port), pelayan(a.banding, a.port + 1)
        try: baru, lama = beku(a.port, 'baru', a.gambar), beku(a.port + 1, 'lama', a.gambar)
        finally: s1.terminate(); s2.terminate()
        beza = 0
        for (m, ang, *_), x, y in zip(BEKU_BABAK, baru, lama):
            sama = x['hash'] == y['hash'] and x['w'] == y['w']
            beza += not sama
            print(f"{'sama ' if sama else 'BEZA '} {m} {round(ang * 57.3)} darjah  {x['w']}x{x['h']}  {x['hash']:08x} / {y['hash']:08x}")
        sys.exit(1 if beza else 0)
    s = pelayan(a.root, a.port)
    try: out = jalan(a)
    finally: s.terminate()
    if a.out:
        with open(a.out, 'w', encoding='utf-8') as f: json.dump(out, f, indent=1)


if __name__ == '__main__':
    main()
