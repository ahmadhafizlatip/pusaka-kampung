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


def props():
    ad01.peti(Vol)  # AD01 fasa 3

    ad01.batu(Vol)
    ad01.belukar(Vol)
    ad01.pagar(Vol)

    ad01.tiang(Vol)  # AD01 fasa 3

    ad01.lampu(Vol)

    ad01.andas(Vol)

    ad01.ganjaran(Vol)  # AD01 fasa 6: syiling, kuih dan barang beg


def swamp():
    ad01.makhluk_paya(Vol)  # AD01 fasa 5
    ad01.penduduk_paya(Vol)  # AD01 fasa 4
    ad01.pondok(Vol)

    ad01.buaya(Vol)  # AD01 fasa 6

    ad01.bakau(Vol)  # AD01 fasa 5
    ad01.mensiang(Vol)
    ad01.teratai(Vol)

    ad01.papan(Vol)  # papan tanda

    ad01.akar_halang(Vol)  # AD01 fasa 5

    ad01.sampan(Vol)  # AD01 fasa 4

    ad01.ganjaran_paya(Vol)  # AD01 fasa 6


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
