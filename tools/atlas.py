"""Atlas sprite: gabungkan semua jalur assets/sprites/*.png dan assets/rupa/*.png ke beberapa lembaran besar,
supaya browser memuat 2-3 fail dan bukan ~260 permintaan kecil. Piksel disalin tepat (RGBA, tanpa ubah warna).

Guna: python tools/atlas.py          bina semula assets/atlas.json + assets/atlas_<n>.png (perlu Pillow)
      python tools/atlas.py --semak  keluar dengan kod 1 kalau atlas lapuk (PNG sumber berubah, baharu atau hilang)

Jalankan semula selepas make_sprites.py, make_bab*.py, rupa.py atau kampung_hidup.py menulis PNG baharu.
Sprite yang tiada dalam atlas (contoh baru ditambah dan atlas belum dibina) tetap dimuat sebagai PNG sendiri
oleh js/stacks.js, jadi atlas lapuk tidak memecahkan permainan, tetapi rupa lama akan dipakai untuk PNG yang berubah.
"""
import glob, json, os, sys, zlib
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
LEBAR, TINGGI = 4096, 1024  # had lembaran: kecil sedikit supaya nyahkod di telefon tidak memakan memori besar sekali gus


def sumber():
    out = []
    for d in ('sprites', 'rupa'):
        for f in sorted(glob.glob(os.path.join(ASSETS, d, '*.png'))):
            out.append(f'{d}/{os.path.basename(f)}')
    return out


def crc(rel):
    with open(os.path.join(ASSETS, rel), 'rb') as f: return zlib.crc32(f.read())


def bina():
    names = sumber()
    ims = {n: Image.open(os.path.join(ASSETS, n)).convert('RGBA') for n in names}
    order = sorted(names, key=lambda n: (-ims[n].height, -ims[n].width, n))
    sheets, place = [], {}
    shelves = []  # [sheet, y, h, x]
    for n in order:
        w, h = ims[n].size
        if w > LEBAR or h > TINGGI: raise SystemExit(f'{n} terlalu besar untuk atlas ({w}x{h})')
        s = next((s for s in shelves if s[2] >= h and s[3] + w <= LEBAR), None)
        if not s:
            sh = len(sheets) - 1
            if sh < 0 or sheets[sh] + h > TINGGI: sheets.append(0); sh = len(sheets) - 1
            s = [sh, sheets[sh], h, 0]; sheets[sh] += h; shelves.append(s)
        place[n] = [s[0], s[3], s[1], w, h]; s[3] += w
    files = []
    for i, H in enumerate(sheets):
        out = Image.new('RGBA', (LEBAR, H), (0, 0, 0, 0))
        for n, (sh, x, y, w, h) in place.items():
            if sh == i: out.paste(ims[n], (x, y))
        name = f'atlas_{i}.png'; out.save(os.path.join(ASSETS, name), optimize=True); files.append(name)
    meta = {'lembar': files, 'gambar': {n: place[n] + [crc(n)] for n in sorted(place)}}
    with open(os.path.join(ASSETS, 'atlas.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('{\n "lembar": ' + json.dumps(files) + ',\n "gambar": {\n')
        f.write(',\n'.join(f'  {json.dumps(n)}: {json.dumps(v)}' for n, v in meta['gambar'].items()))
        f.write('\n }\n}\n')
    size = sum(os.path.getsize(os.path.join(ASSETS, f)) for f in files)
    print(f'{len(place)} gambar -> {len(files)} lembaran, {size / 1024:.0f} KB')


def semak():
    try:
        with open(os.path.join(ASSETS, 'atlas.json'), encoding='utf-8') as f: meta = json.load(f)
    except FileNotFoundError:
        print('atlas.json tiada: jalankan python tools/atlas.py'); return 1
    now, rec = set(sumber()), meta['gambar']
    salah = [n for n in now if n not in rec or rec[n][5] != crc(n)] + [n for n in rec if n not in now]
    if salah: print('atlas lapuk, jalankan python tools/atlas.py:', ', '.join(sorted(salah)[:20])); return 1
    print(f'atlas terkini: {len(rec)} gambar'); return 0


if __name__ == '__main__':
    sys.exit(semak() if '--semak' in sys.argv else bina())
