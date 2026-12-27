"""Prop baharu misi Bab 1-2 (gaya AD01: warna asas rata, tona dipilih semasa dibakar).

Guna: python tools/make_bab12.py
Fail berasingan daripada make_sprites.py supaya kerja AD01 lain tidak bertembung. Menulis PNG ke
assets/sprites/ dan senarai sendiri assets/sprites/bab12.json (dimuat oleh js/stacks.js selepas sprites.json).
Paksi: x = kanan, y = depan (+y), z = atas.
"""
import json

import numpy as np

import make_sprites as ms

KAYU = (145, 81, 45)      # 91512d: bayang 512d25, terang cb8450
BULUH = (226, 172, 84)    # e2ac54
GETAH = (46, 40, 46)      # 2e282e
GADING = (250, 228, 185)  # fae4b9
MANGGIS = (145, 55, 81)   # 913751
TANAH = (199, 92, 65)     # c75c41 tanah liat
BESI = (163, 149, 138)    # a3958a kepala paku


def serpih(Vol):
    """Serpihan kayu 7 x 4: satu lengkung ombak timbul (dapat tona terang) dan dua takuk di tepi bawah."""
    v = Vol(7, 4, 2)
    v.box(0, 6, 0, 3, 0, 0, KAYU)
    for x, y in ((1, 2), (2, 1), (3, 1), (4, 2), (5, 2)):
        v.box(x, x, y, y, 1, 1, KAYU)
    for x in (2, 4):  # dua takuk
        v.a[:, 3, x] = 0
    v.a[:, 0, 0] = 0
    v.a[:, 0, 6] = 0
    v.save("serpih_ombak", tona=2)


def bubu(Vol):
    """Bubu buluh 9 x 5 terbaring, mulut di -x, dua gelung gelap, tali terurai di hujung +x."""
    v = Vol(11, 5, 5)
    r = np.hypot(v.y - 2, v.z - 2)
    body = (v.x >= 0) & (v.x <= 8) & (r <= 2.3 - np.clip((v.x - 5) * 0.25, 0, 1))
    v.put(body, BULUH)
    v.a[body & (r <= 1.2) & (v.x <= 1)] = 0  # mulut berongga
    for x in (3, 6):
        v.put((v.x == x) & body & (r >= 1.3), GETAH)
    v.box(9, 10, 2, 2, 1, 1, GADING)  # tali terurai
    v.box(10, 10, 3, 3, 0, 0, GADING)
    v.save("bubu_retak", tona=2)


def bekas(Vol):
    """Bekas tanah liat kecil, penutup kain gading berjalur manggis."""
    v = Vol(7, 7, 8)
    v.ell(3, 3, 2.5, 3.2, 3.2, 2.8, TANAH)
    v.cyl(3, 3, 1.8, 4, 5, TANAH)
    v.cyl(3, 3, 2.4, 6, 7, GADING)
    v.put((np.hypot(v.x - 3, v.y - 3) <= 2.4) & (v.z == 6) & (abs(v.x - 3) <= 0.5), MANGGIS)
    v.save("bekas_racun", tona=2)


def papan(Vol):
    """Papan titi longgar untuk adegan sahaja: rata, dan terjongket 2 piksel di hujung timur. Paku di hujung barat."""
    for name, lift in (("titi_papan", 0), ("titi_jongket", 2)):
        v = Vol(30, 8, 4)
        for x in range(30):
            z = round(lift * x / 29)
            v.box(x, x, 0, 7, z, z + 1, KAYU)
        for y in (2, 5):
            v.box(2, 2, y, y, 2, 2, BESI)
        v.save(name, tona=2)


if __name__ == "__main__":
    ms.META.clear()
    serpih(ms.Vol)
    bubu(ms.Vol)
    bekas(ms.Vol)
    papan(ms.Vol)
    (ms.OUT / "bab12.json").write_text(json.dumps(ms.META, indent=1))
    print(len(ms.META), "prop bab 1-2 siap")
