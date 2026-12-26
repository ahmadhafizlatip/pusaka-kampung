"""Bina semua sprite stack (jalur slice: tanah di kiri, atas di kanan).

Guna: python tools/make_sprites.py
Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis mesti >= 2 px.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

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

    def save(s, name, grain=0.05, seed=1):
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


def human(name, shirt, pants, hat=None, hair=INK, step=0, attack=False, scarf=None, sash=None, sword=False, beard=None):
    v = Vol(22, 34, 26)
    X, Y = 3, 11  # badan di tengah isipadu
    b = lambda x0, x1, y0, y1, z0, z1, c: v.box(X + x0, X + x1, Y + y0, Y + y1, z0, z1, c)
    for x0, s in ((4, step), (8, -step)):
        b(x0, x0 + 3, 4 + s, 7 + s, 0, 1, INK if not scarf else shirt)
        b(x0, x0 + 3, 4 + s, 7 + s, 2, 6, pants)
    b(4, 11, 3, 8, 7, 14, shirt)
    if scarf:
        b(3, 12, 2, 9, 2, 8, pants)
    if sash:
        b(4, 11, 3, 8, 7, 9, sash)
        b(3, 12, 2, 9, 7, 8, sash)
    # tangan
    b(2, 3, 4 - step, 7 - step, 9, 14, shirt)
    b(2, 3, 4 - step, 7 - step, 7, 8, SKIN)
    if attack:
        b(12, 13, 5, 12, 11, 13, shirt)
        b(12, 13, 11, 13, 11, 13, SKIN)
        b(11, 14, 14, 14, 10, 13, GOLD)
        b(12, 13, 15, 22, 11, 12, STEEL)
    else:
        b(12, 13, 4 + step, 7 + step, 9, 14, shirt)
        b(12, 13, 4 + step, 7 + step, 7, 8, SKIN)
        if sword:
            b(12, 13, 7, 9, 7, 8, GOLD)
            b(12, 13, 10, 16, 6, 7, STEEL)
    # kepala
    b(4, 11, 2, 9, 15, 22, SKIN)
    b(5, 6, 9, 9, 17, 19, INK)
    b(9, 10, 9, 9, 17, 19, INK)
    if scarf:
        b(3, 12, 1, 6, 13, 23, scarf)
        b(3, 12, 1, 9, 21, 23, scarf)
        b(3, 4, 1, 9, 13, 23, scarf)
        b(11, 12, 1, 9, 13, 23, scarf)
        b(4, 11, 3, 9, 13, 15, scarf)
    else:
        b(3, 12, 1, 4, 17, 23, hair)
        b(4, 11, 2, 9, 21, 23, hair)
        b(3, 3, 1, 6, 19, 23, hair)
        b(12, 12, 1, 6, 19, 23, hair)
    if beard:
        b(5, 10, 8, 10, 14, 16, beard)
    if hat == "songkok":
        b(3, 12, 1, 9, 21, 25, (30, 28, 40))
    elif hat == "tanjak":
        b(3, 12, 1, 10, 20, 22, (196, 52, 58))
        b(3, 12, 10, 10, 21, 21, GOLD)
        b(8, 12, 2, 7, 23, 25, (222, 74, 70))
    v.save(name, grain=0.025)


def humans():
    hero = dict(shirt=(44, 112, 168), pants=(52, 58, 92), hat="tanjak", sash=GOLD, sword=True)
    human("hero_idle", **hero)
    human("hero_walk0", step=2, **hero)
    human("hero_walk1", step=-2, **hero)
    human("hero_attack", step=1, attack=True, **hero)
    human("tok", (238, 234, 220), (122, 60, 78), hat="songkok", hair=(200, 200, 206), beard=(226, 226, 230), sash=(122, 60, 78))
    human("makkiah", (220, 96, 128), (150, 58, 108), scarf=(250, 206, 110))
    human("pakbesi", (118, 78, 58), (66, 62, 74), hair=(48, 38, 40), sash=(70, 52, 46), beard=(48, 38, 40))


def slime(name, r, h, col, dark, light, crown=False, squash=0):
    size = 2 * r + 4
    v = Vol(size, size, h + 3 + (7 if crown else 0))
    c = (size - 1) / 2
    rr, hh = r + squash, h - squash * 2
    v.ell(c, c, hh * 0.3, rr, rr, hh * 0.7, dark)
    v.ell(c, c, hh * 0.42, rr - 0.4, rr - 0.4, hh * 0.58, col)
    v.ell(c - r * 0.3, c - r * 0.2, hh * 0.72, r * 0.45, r * 0.45, hh * 0.3, light)
    e = max(1, r // 5)
    # mata tertanam di permukaan depan
    for sx in (-1, 1):
        cx = c + sx * r * 0.38
        eye = (abs(v.x - cx) <= e) & (v.z >= hh * 0.36) & (v.z <= hh * 0.36 + 2 * e + 1) & (v.y > c + r * 0.45)
        v.put(eye & (v.a[..., 3] > 0), INK)
    if crown:
        top = int(hh * 0.94)
        ring = np.hypot(v.x - c, v.y - c)
        v.put((ring <= 7.5) & (ring >= 5) & (v.z >= top) & (v.z <= top + 3), GOLD)
        spikes = (abs(v.x - c) < 1.6) | (abs(v.y - c) < 1.6)
        v.put((ring <= 7.5) & (ring >= 5) & spikes & (v.z > top + 3) & (v.z <= top + 6), GOLD)
    v.save(name, grain=0.02)


def house(name, wall, roof, roof_d):
    v = Vol(60, 52, 54)
    for x in (9, 28, 47):
        for y in (9, 24, 39):
            v.box(x, x + 3, y, y + 3, 0, 8, WOOD_D)
            v.box(x - 1, x + 4, y - 1, y + 4, 0, 1, STONE)
    v.box(6, 53, 6, 45, 8, 10, WOOD_D)
    v.box(8, 51, 8, 39, 11, 28, wall)
    for x in range(8, 52, 6):  # papan dinding
        m = (v.x == x) & (v.z >= 11) & (v.z <= 28) & (v.a[..., 3] > 0) & (v.y >= 8) & (v.y <= 39)
        v.put(m, tuple(int(c * 0.84) for c in wall))
    for x in (8, 50):
        for y in (8, 38):
            v.box(x, x + 1, y, y + 1, 11, 28, WOOD_D)
    # pintu, tingkap
    v.box(25, 34, 39, 39, 11, 24, WOOD_D)
    v.box(27, 32, 39, 39, 11, 22, (72, 44, 38))
    for x in (12, 40):
        v.box(x, x + 7, 39, 39, 16, 24, WOOD_L)
        v.box(x + 1, x + 6, 39, 39, 17, 23, (255, 222, 130))
    for x in (8, 51):
        v.box(x, x, 18, 27, 16, 24, WOOD_L)
        v.box(x, x, 19, 26, 17, 23, (255, 222, 130))
    v.box(24, 35, 8, 8, 16, 24, WOOD_L)
    v.box(25, 34, 8, 8, 17, 23, (90, 120, 150))
    # tangga
    for i in range(5):
        v.box(25, 34, 46 + i, 47 + i, 0, 9 - 2 * i, WOOD_L if i % 2 else WOOD)
    # bumbung limas: rabung sepanjang x
    for i in range(24):
        z = 28 + i
        y0, y1 = 2 + i, 45 - i
        x0, x1 = 3 + i // 3, 56 - i // 3
        if y0 > y1:
            break
        v.box(x0, x1, y0, y1, z, z, roof_d if i % 4 == 0 else roof)
    v.box(9, 50, 22, 25, 49, 51, roof_d)
    for x in (8, 49):  # tunjuk langit
        v.box(x, x + 2, 22, 25, 49, 53, GOLD)
    v.save(name, grain=0.04)


def palm():
    v = Vol(48, 48, 50)
    c = 23.5
    for z in range(38):
        b = 4 * (z / 37) ** 2
        v.put((np.hypot(v.x - c - b, v.y - c) <= (3.2 if z < 4 else 2.2)) & (v.z == z), WOOD_D if z % 5 == 0 else (168, 126, 84))
    tx = c + 4
    for k in range(8):
        a = k * np.pi / 4 + 0.2
        for t in np.linspace(0, 1, 60):
            r = 19 * t
            z = 40 + 6 * np.sin(t * 2.4) - 11 * t * t
            wid = 3.1 * np.sin(np.pi * min(1, t * 0.86 + 0.12)) + 0.8
            px, py = tx + np.cos(a) * r, c + np.sin(a) * r
            m = (np.hypot(v.x - px, v.y - py) <= wid) & (abs(v.z - z) <= 1)
            v.put(m, (70, 152, 72) if k % 2 else (98, 180, 78))
    for dx, dy in ((3, 0), (-3, 1), (0, 3), (0, -3)):
        v.ell(tx + dx, c + dy, 37, 2.4, 2.4, 2.4, (128, 84, 48))
    v.save("palm", grain=0.05)


def tree(name, a, b, d):
    v = Vol(36, 36, 44)
    c = 17.5
    v.cyl(c, c, 3.4, 0, 20, WOOD_D)
    v.cyl(c, c, 5, 0, 2, WOOD_D)
    v.ell(c, c, 25, 15, 15, 10, d)
    v.ell(c - 5, c + 4, 28, 10, 10, 9, a)
    v.ell(c + 6, c - 3, 29, 10, 10, 9, a)
    v.ell(c, c, 34, 10.5, 10.5, 8.5, b)
    v.save(name, grain=0.1, seed=4)


def props():
    for name, opened in (("chest", False), ("chest_open", True)):
        v = Vol(20, 18, 18)
        v.box(2, 17, 4, 14, 0, 7, WOOD)
        if opened:
            v.box(4, 15, 6, 12, 4, 7, (54, 34, 38))
            v.box(5, 14, 7, 11, 4, 5, GOLD)
            v.box(2, 17, 2, 4, 7, 15, WOOD)
            v.box(2, 17, 2, 4, 14, 15, GOLD)
        else:
            v.box(2, 17, 4, 14, 8, 10, WOOD_L)
            v.box(2, 17, 6, 12, 11, 12, WOOD_L)
            v.box(2, 17, 4, 14, 7, 7, WOOD_D)
            v.box(8, 11, 14, 15, 5, 9, GOLD)
        for x in (2, 16):
            m = (v.x >= x) & (v.x <= x + 1) & (v.a[..., 3] > 0)
            v.put(m, GOLD)
        v.save(name, grain=0.03)

    v = Vol(20, 18, 13)
    v.ell(9.5, 8.5, 1, 9, 7.5, 6, STONE)
    v.ell(7, 8, 3, 5.5, 5, 5, STONE_L)
    v.save("rock", grain=0.07)

    v = Vol(18, 18, 12)
    v.ell(8.5, 8.5, 4, 8, 8, 6.5, (62, 134, 72))
    v.ell(7, 8, 6, 5.5, 5.5, 5, (94, 168, 80))
    for x, y, z in ((4, 6, 9), (11, 5, 8), (8, 11, 9), (13, 11, 6), (4, 12, 6)):
        v.box(x, x + 1, y, y + 1, z, z + 1, (238, 84, 104))
    v.save("bush", grain=0.09)

    v = Vol(18, 6, 12)
    for x in (1, 14):
        v.box(x, x + 2, 1, 4, 0, 11, WOOD_D)
    v.box(0, 17, 2, 3, 3, 4, WOOD_L)
    v.box(0, 17, 2, 3, 7, 8, WOOD_L)
    v.save("fence")

    v = Vol(28, 28, 34)
    c = 13.5
    r = np.hypot(v.x - c, v.y - c)
    v.put((r <= 11) & (r >= 7.5) & (v.z <= 9), STONE)
    v.put((r <= 11.6) & (r >= 7.5) & (v.z >= 9) & (v.z <= 10), STONE_L)
    v.put((r < 7.5) & (v.z <= 6), (64, 140, 190))
    for x in (3, 22):
        v.box(x, x + 2, 12, 15, 10, 25, WOOD_D)
    v.box(3, 24, 13, 14, 20, 21, WOOD)
    for i in range(8):
        v.box(1, 26, 4 + i, 23 - i, 25 + i, 25 + i, (180, 82, 62) if i % 3 else (142, 60, 54))
    v.save("well")

    for name, h, top in (("pillar", 34, True), ("pillar_broken", 17, False)):
        v = Vol(16, 16, h)
        v.box(1, 14, 1, 14, 0, 3, STONE_D)
        v.cyl(7.5, 7.5, 5, 4, h - 1, STONE)
        v.put((np.hypot(v.x - 7.5, v.y - 7.5) <= 5) & (v.z % 8 == 7), STONE_D)
        if top:
            v.box(1, 14, 1, 14, h - 4, h - 1, STONE_L)
        else:
            v.a[(v.z > h - 6) & (v.x + v.y > 14)] = 0
        v.put((v.a[..., 3] > 0) & (v.x < 6) & (v.y > 8) & (v.z < 9), (88, 134, 82))
        v.save(name, grain=0.06)

    v = Vol(12, 12, 26)
    v.box(5, 6, 5, 6, 0, 18, WOOD_D)
    v.box(4, 7, 4, 7, 0, 2, STONE)
    v.box(3, 8, 3, 8, 17, 18, INK)
    v.box(4, 7, 4, 7, 19, 22, (255, 212, 104))
    v.box(3, 8, 3, 8, 23, 24, (178, 62, 58))
    v.save("lamp", grain=0)

    v = Vol(26, 20, 20)  # gerai besi: andas di atas tunggul
    v.cyl(12.5, 9.5, 6, 0, 7, WOOD_D)
    v.box(8, 17, 7, 12, 8, 10, (84, 88, 104))
    v.box(4, 21, 6, 13, 11, 14, (116, 122, 140))
    v.save("anvil", grain=0.03)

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
    M = ((134, 116, 84), (88, 74, 62), (178, 160, 118))
    slime("lumpur", 9, 11, *M)
    slime("lumpur_squash", 9, 11, *M, squash=1)
    human("nek", (120, 168, 120), (70, 96, 92), scarf=(226, 226, 214))
    human("awang", (232, 190, 92), (72, 84, 116), hair=(52, 40, 38), sash=(168, 62, 58))
    house("house_attap", (150, 112, 78), (172, 146, 92), (126, 102, 66))

    for name, q in (("katak", 0), ("katak_squash", 1)):
        v = Vol(22, 22, 14)
        c, G, D, L = 10.5, (214, 104, 60), (150, 58, 56), (250, 196, 104)
        for s in (-1, 1):
            v.ell(c + s * 7, c - 3, 2.5, 3, 5, 3, D)
            v.box(c + s * 6 - 1, c + s * 6 + 1, 15, 18, 0, 1, D)
        v.ell(c, c, 4 - q * 0.5, 7.4 + q * 0.5, 8, 5 - q, G)
        v.ell(c, c + 3, 2.5, 5.5, 5.5, 3, L)
        for s in (-1, 1):
            v.ell(c + s * 4, c + 4, 8 - q, 2.6, 2.6, 3, G)
            v.put((abs(v.x - c - s * 4) <= 1) & (v.y >= c + 5) & (v.z >= 7 - q) & (v.z <= 9 - q) & (v.a[..., 3] > 0), INK)
        for x, y in ((7, 6), (13, 8), (9, 11)):
            v.put((abs(v.x - x) <= 1) & (abs(v.y - y) <= 1) & (v.z > 5) & (v.a[..., 3] > 0), D)
        v.save(name, grain=0.02)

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

    for name, a, b, seed in (("bakau", (64, 128, 88), (100, 160, 92), 2), ("bakau_tua", (52, 100, 92), (78, 132, 104), 3)):
        v = Vol(42, 42, 44)
        c = 20.5
        for k in range(7):  # akar jangkang
            t = k * 2 * np.pi / 7 + seed
            for u in np.linspace(0, 1, 30):
                r, z = 13 * u, 15 * (1 - u * u)
                v.put((np.hypot(v.x - c - np.cos(t) * r, v.y - c - np.sin(t) * r) <= 1.5) & (abs(v.z - z) <= 1.2), (116, 84, 66))
        v.cyl(c, c, 3, 13, 28, WOOD_D)
        v.ell(c, c, 31, 18, 18, 6, tuple(int(q * 0.72) for q in a))
        v.ell(c - 7, c + 5, 34, 11, 11, 6, a)
        v.ell(c + 8, c - 4, 35, 11, 11, 6, a)
        v.ell(c, c, 38, 11, 11, 5, b)
        v.save(name, grain=0.1, seed=seed)

    v = Vol(18, 18, 20)  # mensiang
    rng = np.random.default_rng(5)
    for i in range(16):
        x, y, h = rng.integers(2, 15), rng.integers(2, 15), rng.integers(9, 17)
        v.box(x, x + 1, y, y + 1, 0, h, (120, 158, 84) if i % 2 else (88, 128, 80))
        if i % 3 == 0:
            v.box(x, x + 1, y, y + 1, h, h + 3, (134, 82, 54))
    v.save("mensiang")

    v = Vol(20, 20, 11)  # teratai
    c = 9.5
    v.cyl(c, c, 9, 0, 1, (70, 146, 98))
    for r0, z0, n, col in ((6, 3, 8, (232, 112, 168)), (4, 5, 6, (250, 168, 204))):
        for k in range(n):
            t = k * 2 * np.pi / n
            v.ell(c + np.cos(t) * r0 * 0.7, c + np.sin(t) * r0 * 0.7, z0, 2.4, 2.4, 2.6, col)
    v.cyl(c, c, 1.8, 3, 8, GOLD)
    v.save("teratai", grain=0)

    v = Vol(26, 8, 22)  # papan tanda
    v.box(11, 14, 2, 4, 0, 21, WOOD_D)
    v.box(1, 24, 4, 6, 9, 18, WOOD_L)
    v.box(1, 24, 6, 6, 9, 9, WOOD_D)
    v.box(5, 20, 5, 6, 15, 16, WOOD_D)
    v.box(5, 16, 5, 6, 12, 13, WOOD_D)
    v.save("papan")

    v = Vol(44, 18, 26)  # akar penghalang
    rng = np.random.default_rng(9)
    for k in range(9):
        x0, w, h, ph = rng.uniform(4, 40), rng.uniform(4, 11), rng.uniform(12, 23), rng.uniform(5, 12)
        for u in np.linspace(0, np.pi, 50):
            v.put(np.sqrt((v.x - x0 - np.cos(u) * w) ** 2 + (v.y - ph - np.sin(u * 2) * 3) ** 2 + (v.z - np.sin(u) * h) ** 2) <= 2.1, (112, 78, 98) if k % 2 else (84, 58, 82))
    for k in range(12):
        x, y, z = rng.integers(3, 40), rng.integers(3, 14), rng.integers(4, 20)
        v.put((abs(v.x - x) <= 1) & (abs(v.y - y) <= 1) & (abs(v.z - z) <= 1) & (v.a[..., 3] > 0), (170, 232, 90))
    v.save("akar")

    v = Vol(22, 54, 12)  # sampan
    for y in range(54):
        t = abs(y - 26.5) / 27
        w, z = 9.5 * (1 - t ** 3), int(5 * t ** 3)
        s = (v.y == y) & (abs(v.x - 10.5) <= w)
        v.put(s & (v.z >= z) & (v.z <= z + 5), WOOD)
        v.put(s & (v.z == z + 5), WOOD_L)
        if t < 0.88:
            v.a[(v.y == y) & (abs(v.x - 10.5) <= w - 2) & (v.z >= z + 2)] = 0
    for y in (16, 34):
        v.box(3, 18, y, y + 3, 4, 5, WOOD_L)
    v.save("sampan")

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
    humans()
    G = ((84, 200, 120), (44, 142, 104), (164, 240, 160))
    P = ((168, 96, 214), (110, 58, 164), (216, 160, 244))
    slime("slime", 8, 10, *G)
    slime("slime_squash", 8, 10, *G, squash=1)
    slime("boss", 18, 21, *P, crown=True)
    slime("boss_squash", 18, 21, *P, crown=True, squash=1)
    house("house_red", (214, 170, 116), (186, 78, 62), (140, 54, 54))
    house("house_blue", (222, 206, 172), (66, 112, 142), (46, 80, 112))
    palm()
    tree("tree", (72, 150, 78), (112, 184, 84), (46, 112, 76))
    tree("tree_dark", (46, 118, 92), (74, 148, 98), (32, 84, 78))
    props()
    LATE = True
    swamp()
    (OUT / "sprites.json").write_text(json.dumps(META, indent=1))
    print(len(META), "sprite siap")
