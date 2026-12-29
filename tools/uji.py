"""Jalankan semua ujian dalam browser (tools/test_*.js) dan bot tanpa tetingkap, satu halaman baharu setiap ujian.

Perlu Python Playwright dan Google Chrome (channel="chrome"): pip install playwright
Guna: python tools/uji.py [--root FOLDER] [--port 8150] [nama ...]   contoh: python tools/uji.py test_kamera bot
Keluar dengan kod 1 kalau mana-mana ujian melaporkan GAGAL, ralat atau TAMAT MASA.
"""
import argparse, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

# (nama, ungkapan JS yang memulangkan teks keputusan[, tetapan konteks pelayar: saiz skrin, sentuh])
UJIAN = [
    ('test_bab12', "(await import('/tools/test_bab12.js')).run()"),
    ('test_bab3', "(await import('/tools/test_bab3.js')).run()"),
    ('test_bab3.sekam', "(await import('/tools/test_bab3.js')).sekam()"),
    ('test_bab4', "(await import('/tools/test_bab4.js')).run()"),
    ('test_bab4.kait', "(await import('/tools/test_bab4.js')).kait()"),
    ('test_bab5', "(await import('/tools/test_bab5.js')).run()"),
    ('test_bab5.belut', "(await import('/tools/test_bab5.js')).belut()"),
    ('test_bab6', "(await import('/tools/test_bab6.js')).run()"),
    ('test_boss', "(await import('/tools/test_boss.js')).run()"),
    ('test_bunyi', "(await import('/tools/test_bunyi.js')).run()"),
    ('test_ilmu', "(await import('/tools/test_ilmu.js')).run()"),
    ('test_kamera', "(await import('/tools/test_kamera.js')).run()"),
    ('test_kampung', "(await import('/tools/test_kampung.js')).run()"),
    ('test_kelengkapan', "(await import('/tools/test_kelengkapan.js')).run()"),
    ('test_liar', "(await import('/tools/test_liar.js')).run()"),
    ('test_misi', "(await import('/tools/test_misi.js')).run()"),
    ('test_peta', "(await import('/tools/test_peta.js')).run()"),
    ('test_tetikus', "(await import('/tools/test_tetikus.js')).run()"),
    ('test_sentuh', "(await import('/tools/test_sentuh.js')).run()"),
    ('test_sentuh.landskap', "(await import('/tools/test_sentuh.js')).run()", dict(viewport={'width': 844, 'height': 390}, device_scale_factor=3, is_mobile=True, has_touch=True)),
    ('test_sentuh.tegak', "(await import('/tools/test_sentuh.js')).run()", dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)),
    ('test_prestasi.sentuh', "(await import('/tools/test_prestasi.js')).run()", dict(viewport={'width': 915, 'height': 412}, device_scale_factor=2.625, is_mobile=True, has_touch=True)),
    ('test_prestasi.dpr133', "(await import('/tools/test_prestasi.js')).run()", dict(viewport={'width': 1920, 'height': 1080}, device_scale_factor=4 / 3)),  # DPR pecahan (Android 1.333): Tinggi tetap skala penuh
    ('test_prestasi', "(await import('/tools/test_prestasi.js')).run()"),
    ('bot', "(await import('/tools/bot.js')).run()"),
]
GAGAL = re.compile(r'GAGAL|TAMAT MASA|TIADA LALUAN|Error|ralat', re.I)


def main():
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--port', type=int, default=8150)
    ap.add_argument('nama', nargs='*')
    a = ap.parse_args()
    pilih = [u for u in UJIAN if not a.nama or u[0] in a.nama or u[0].split('.')[0] in a.nama]
    pilih = [u for u in pilih if os.path.exists(os.path.join(a.root, 'tools', u[0].split('.')[0] + '.js'))]
    srv = subprocess.Popen([sys.executable, os.path.join(a.root, 'tools', 'serve.py'), str(a.port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    buruk = 0
    if os.path.exists(os.path.join(a.root, 'tools', 'atlas.py')) and not a.nama:  # atlas sprite terkini dengan PNG sumber
        r = subprocess.run([sys.executable, os.path.join(a.root, 'tools', 'atlas.py'), '--semak'], capture_output=True, text=True)
        buruk += r.returncode != 0
        print(f"{'GAGAL' if r.returncode else 'lulus'}  atlas  {r.stdout.strip()}", flush=True)
    if not a.nama:  # setiap tools/test_*.js mesti ada dalam UJIAN (ujian bab baharu tidak terlepas tanpa disedari)
        ada = {u[0].split('.')[0] for u in UJIAN}
        hilang = sorted(f[:-3] for f in os.listdir(os.path.join(a.root, 'tools')) if re.fullmatch(r'test_\w+\.js', f) and f[:-3] not in ada)
        buruk += bool(hilang)
        print(f"{'GAGAL' if hilang else 'lulus'}  senarai  {'tiada dalam UJIAN (tools/uji.py): ' + ', '.join(hilang) if hilang else 'semua tools/test_*.js disenaraikan'}", flush=True)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel='chrome', args=['--autoplay-policy=no-user-gesture-required'])
            for nama, js, *kw in pilih:
                ctx = b.new_context(**(kw[0] if kw else {'viewport': {'width': 1280, 'height': 720}}))
                pg = ctx.new_page(); pg.set_default_timeout(900_000)
                err = []
                pg.on('pageerror', lambda e: err.append(str(e)))
                pg.on('dialog', lambda d: d.accept())
                pg.goto(f'http://127.0.0.1:{a.port}/')
                pg.wait_for_function('window.__rpg && !document.getElementById("menu").hidden')
                pg.keyboard.press('Shift')  # interaksi pertama: buka audio
                t = time.time()
                try:
                    out = pg.evaluate(f"async () => {{ window.__rpg.mula(); const r = await {js}; return typeof r === 'string' ? r : JSON.stringify(r, null, 1); }}")
                except Exception as e:  # noqa: BLE001
                    out = f'Error: {e}'
                out = str(out) + (''.join(f'\npageerror: {x}' for x in err))
                bad = bool(GAGAL.search(out)) or bool(err)
                buruk += bad
                print(f"{'GAGAL' if bad else 'lulus'}  {nama}  ({time.time() - t:.0f} s)", flush=True)
                if len(out) > 4000: out = out[:1500] + '\n…\n' + out[-2500:]  # bot: awal dan hujung perjalanan
                print('   ' + out.replace('\n', '\n   '), flush=True)
                ctx.close()
            b.close()
    finally:
        srv.terminate()
    print(f'{len(pilih) - buruk}/{len(pilih)} lulus')
    sys.exit(1 if buruk else 0)


if __name__ == '__main__':
    main()
