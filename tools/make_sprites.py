"""Bina semua sprite stack (jalur slice: tanah di kiri, atas di kanan).

Guna: python tools/make_sprites.py
Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis mesti >= 2 px.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

import ad01
import ad01_liar
import kampung_hidup

OUT = Path(__file__).resolve().parents[1] / "assets" / "sprites"
META = {}
LATE = False  # sprite kawasan kedua: dibakar perlahan-lahan semasa main


class Vol:
    def __init__(s, w, l, h):
        s.w, s.l, s.h = w, l, h
        s.a = np.zeros((h, l, w, 4), np.uint8)
        s.z, s.y, s.x = np.mgrid[0:h, 0:l, 0:w]

    def put(s, mask, col):
        s.a[mask] = (*col, 255)

    def box(s, x0, x1, y0, y1, z0, z1, col):
        s.put((s.x >= x0) & (s.x <= x1) & (s.y >= y0) & (s.y <= y1) & (s.z >= z0) & (s.z <= z1), col)

    def ell(s, cx, cy, cz, rx, ry, rz, col):
        s.put(((s.x - cx) / rx) ** 2 + ((s.y - cy) / ry) ** 2 + ((s.z - cz) / rz) ** 2 <= 1, col)

    def cyl(s, cx, cy, r, z0, z1, col):
        s.put((np.hypot(s.x - cx, s.y - cy) <= r) & (s.z >= z0) & (s.z <= z1), col)

    def save(s, name, grain=0.05, seed=1, tona=False):
        if tona:  # gaya AD01: warna rata, tona dipilih semasa dibakar dalam game
            Image.fromarray(np.concatenate(list(s.a), axis=1)).save(OUT / f"{name}.png")
            META[name] = {"w": s.w, "l": s.l, "h": s.h, "tona": tona, **({"late": 1} if LATE else {})}
            return
        rng = np.random.default_rng(seed)
        # bintik 2x2x2 supaya tekstur kekal bersih bila berpusing
        n = rng.choice([-1, 0, 0, 1], size=(s.h // 2 + 1, s.l // 2 + 1, s.w // 2 + 1))
        n = n.repeat(2, 0).repeat(2, 1).repeat(2, 2)[: s.h, : s.l, : s.w]
        ramp = 0.86 + 0.2 * (s.z / max(1, s.h - 1))
        s.a[..., :3] = np.clip(s.a[..., :3] * (ramp * (1 + n * grain))[..., None], 0, 255)
        Image.fromarray(np.concatenate(list(s.a), axis=1)).save(OUT / f"{name}.png")
        META[name] = {"w": s.w, "l": s.l, "h": s.h, **({"late": 1} if LATE else {})}


WOOD, WOOD_D, WOOD_L = (150, 96, 56), (104, 64, 42), (186, 130, 80)
GOLD, STEEL, INK = (242, 194, 72), (206, 216, 228), (38, 30, 44)
SKIN = (222, 164, 118)
STONE, STONE_D, STONE_L = (138, 142, 152), (102, 104, 120), (170, 174, 180)


def props():
    ad01.peti(Vol)  # AD01 fasa 3

    ad01.batu(Vol)
    ad01.belukar(Vol)
    ad01.pagar(Vol)

    ad01.tiang(Vol)  # AD01 fasa 3

    ad01.lampu(Vol)

    ad01.andas(Vol)

    v = Vol(10, 10, 9)
    v.put((np.hypot(v.x - 4.5, v.z - 4) <= 4) & (abs(v.y - 4.5) <= 1), GOLD)
    v.put((np.hypot(v.x - 4.5, v.z - 4) <= 1.6) & (abs(v.y - 4.5) <= 1), (202, 142, 40))
    v.save("coin", grain=0)

    v = Vol(10, 10, 8)
    v.ell(4.5, 4.5, 2.5, 4.5, 4.5, 3, (110, 178, 84))
    v.ell(4.5, 4.5, 5, 3, 3, 2, (246, 240, 224))
    v.save("kuih", grain=0)
    items()


def items():
    """Barang dibaring atas tanah; sudut yang sama jadi ikon dalam beg."""
    def blade(name, metal, hilt, guard, wavy=False, wide=1.5, length=15):
        v = Vol(20, 20, 4)
        t = (v.x - v.y) / 2 ** 0.5  # sepanjang bilah
        side = (v.x + v.y - 19) / 2 ** 0.5
        if wavy:
            side = side + np.sin(t * 1.1) * 1.3
        v.put((abs(side) <= wide) & (t > -4) & (t < length - 4) & (v.z >= 1) & (v.z <= 2), metal)
        v.put((abs(side) <= 1.5) & (t <= -4) & (t > -11) & (v.z <= 3), hilt)
        v.put((abs(side) <= 3.4) & (abs(t + 4) <= 1) & (v.z <= 3), guard)
        v.save(name, grain=0)

    blade("parang_lama", (150, 146, 142), WOOD_D, WOOD, wide=2.2, length=13)
    blade("kelewang", STEEL, WOOD, GOLD)
    blade("keris_pusaka", (255, 226, 130), (126, 48, 62), GOLD, wavy=True)
    for name, c, d in (("baju_kulit", (164, 104, 62), (112, 68, 46)), ("baju_besi", (166, 178, 194), (110, 120, 142))):
        v = Vol(20, 18, 5)
        v.box(5, 14, 2, 15, 0, 4, c)
        v.box(1, 18, 2, 7, 0, 3, c)
        v.box(8, 11, 2, 4, 2, 4, INK)
        v.box(9, 10, 5, 15, 4, 4, d)
        v.box(5, 14, 11, 12, 3, 4, d)
        v.save(name, grain=0)
    for name, c in (("azimat_angin", (94, 214, 222)), ("azimat_darah", (226, 66, 84))):
        v = Vol(16, 18, 5)
        r = np.hypot(v.x - 7.5, v.y - 6)
        v.put((r <= 6.4) & (r >= 4.4) & (v.z <= 1), WOOD_D)
        r = np.hypot(v.x - 7.5, v.y - 12)
        v.put((r <= 4.6) & (v.z <= 3), GOLD)
        v.put((r <= 2.8) & (v.z <= 4), c)
        v.save(name, grain=0)
    v = Vol(14, 14, 13)
    v.ell(6.5, 6.5, 5, 6, 6, 5.8, (104, 176, 82))
    v.box(4, 9, 4, 9, 10, 11, (246, 240, 224))
    v.box(7, 8, 6, 7, 11, 12, (232, 84, 92))
    v.save("air_kelapa", grain=0.03)


def swamp():
    ad01.makhluk_paya(Vol)  # AD01 fasa 5
    ad01.penduduk_paya(Vol)  # AD01 fasa 4
    ad01.pondok(Vol)

    W, WD, WL = (226, 230, 222), (164, 176, 180), (250, 250, 240)
    for name, step, jaw in (("buaya", 0, 0), ("buaya_walk", 3, 0), ("buaya_open", 0, 4)):
        v = Vol(34, 72, 20)
        c = 16.5
        for i, y in enumerate((22, 42)):
            for s in (-1, 1):
                k = step * s * (1 if i else -1)
                v.box(c + s * 9 - 2, c + s * 9 + 2, y - 2 + k, y + 3 + k, 0, 4, WD)
                v.box(c + s * 10 - 2, c + s * 10 + 2, y + 2 + k, y + 5 + k, 0, 1, WD)
        for y in range(2, 22):  # ekor
            r = 1.6 + (y - 2) * 0.3
            v.put((v.y == y) & (abs(v.x - c - np.sin(y * 0.3 + step) * (22 - y) * 0.16) <= r) & (v.z >= 1) & (v.z <= 3 + r), W)
        v.ell(c, 32, 5, 9, 17, 6.4, W)
        v.put((v.a[..., 3] > 0) & (v.z <= 2) & (v.y > 18) & (v.y < 48), WL)
        for y in range(6, 46, 4):  # sisik belakang
            col = v.a[:, y, 16, 3]
            top = int(np.nonzero(col)[0].max()) if col.any() else 3
            for s in (-1, 1):
                v.box(c + s * 2.5 - 1, c + s * 2.5 + 1, y, y + 1, top - 1, top + 1, WD)
        v.ell(c, 49, 6, 7.5, 6, 5, W)
        v.box(12, 21, 50, 67, 2, 4, W)  # rahang bawah
        v.box(12, 21, 50, 67, 5 + jaw, 7 + jaw, W)
        if jaw:
            v.box(13, 20, 49, 65, 5, 5, (214, 78, 92))
            for y in range(53, 67, 4):
                for x in (12, 20):
                    v.box(x, x + 1, y, y + 1, 3 + jaw, 4 + jaw, WL)
        for s in (-1, 1):
            v.ell(c + s * 4.5, 50, 10 + jaw / 2, 2.4, 2.8, 2.6, W)
            v.box(c + s * 5.5 - 1, c + s * 5.5 + 1, 51, 53, 9 + jaw // 2, 11 + jaw // 2, (222, 52, 66))
            v.box(c + s * 2.5 - .5, c + s * 2.5 + .5, 65, 66, 8 + jaw, 8 + jaw, INK)
        v.save(name, grain=0.04)

    ad01.bakau(Vol)  # AD01 fasa 5
    ad01.mensiang(Vol)
    ad01.teratai(Vol)

    ad01.papan(Vol)  # papan tanda

    ad01.akar_halang(Vol)  # AD01 fasa 5

    ad01.sampan(Vol)  # AD01 fasa 4

    v = Vol(20, 20, 4)  # sundang
    t, side = (v.x - v.y) / 2 ** 0.5, (v.x + v.y - 19) / 2 ** 0.5
    v.put((abs(side) <= 1.8 + (t + 4) * 0.13) & (t > -4) & (t < 11) & (v.z >= 1) & (v.z <= 2), (226, 232, 220))
    v.put((side > 0.8 + (t + 4) * 0.13) & (abs(side) <= 1.8 + (t + 4) * 0.13) & (t > -4) & (t < 11) & (v.z == 2), (110, 214, 186))
    v.put((abs(side) <= 1.5) & (t <= -4) & (t > -11), (70, 108, 100))
    v.put((abs(side) <= 3.6) & (abs(t + 4) <= 1), GOLD)
    v.save("sundang_buaya", grain=0)
    v = Vol(20, 18, 5)
    v.box(5, 14, 2, 15, 0, 4, W)
    v.box(1, 18, 2, 7, 0, 3, W)
    v.box(8, 11, 2, 4, 2, 4, INK)
    v.put((v.a[..., 3] > 0) & (v.y > 4) & ((v.x // 2 + v.y // 2) % 2 == 0) & (v.z >= 3), (110, 188, 172))
    v.save("baju_sisik", grain=0)
    v = Vol(16, 18, 5)
    r = np.hypot(v.x - 7.5, v.y - 6)
    v.put((r <= 6.4) & (r >= 4.4) & (v.z <= 1), (84, 118, 84))
    r = np.hypot(v.x - 7.5, v.y - 12)
    v.put((r <= 4.6) & (v.z <= 3), WOOD_L)
    v.put((r <= 2.8) & (v.z <= 4), (226, 255, 120))
    v.save("azimat_kelip", grain=0)
    v = Vol(12, 12, 13)
    v.cyl(5.5, 5.5, 5, 0, 6, (158, 82, 62))
    v.cyl(5.5, 5.5, 3, 7, 9, (158, 82, 62))
    v.cyl(5.5, 5.5, 3.6, 10, 11, (146, 206, 110))
    v.put((np.hypot(v.x - 5.5, v.y - 5.5) <= 5) & (v.z == 3), GOLD)
    v.save("ubat_akar", grain=0)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    # AD01 fasa 3: satu warna asas setiap makhluk; tona dipilih semasa dibakar
    ad01.lendir(Vol, "slime", 8, 10, (84, 200, 120))
    ad01.lendir(Vol, "slime_squash", 8, 10, (84, 200, 120), squash=1)
    ad01.lendir(Vol, "boss", 18, 21, (168, 96, 214), crown=True)
    ad01.lendir(Vol, "boss_squash", 18, 21, (168, 96, 214), crown=True, squash=1)
    ad01.semua(Vol)
    kampung_hidup.semua(Vol)  # Kampung hidup: gerai, wakaf, penduduk dan haiwan
    ad01.kelapa(Vol)  # AD01 fasa 2
    # AD01 fasa 1: dua atau tiga gumpalan daun bertingkat di atas batang bercabang
    ad01.pokok(Vol, "tree", ad01.DAUN, ((-6, 5, 25, 9.5, 5.5), (7, -4, 28, 9, 5.5), (0, 1, 35, 7.5, 5)))
    ad01.pokok(Vol, "tree_dark", ad01.SEMAK, ((-5, 4, 26, 10.5, 6), (6, -4, 33, 9, 6)))
    props()
    ad01_liar.guru(Vol)  # guru Kampung dan anjing liar (reka-guru-raksasa.md)
    ad01_liar.liar(Vol)
    ad01_liar.bahan(Vol)
    LATE = True
    swamp()
    (OUT / "sprites.json").write_text(json.dumps(META, indent=1))
    print(len(META), "sprite siap")
