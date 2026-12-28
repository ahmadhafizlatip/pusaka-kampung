"""Aset Bab 6 (Bayang Hari Ketujuh) dalam gaya AD01: warna asas rata, tona dipilih semasa dibakar.

Guna: python tools/make_bab6.py
Seperti make_bab5.py: PNG ke assets/sprites/ dan senarai sendiri assets/sprites/bab6.json (dimuat oleh js/stacks.js).
Semua jalur `late`. Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis >= 2 px.
Tiada warna baharu: semua bahan memakai tona sedia ada dalam TONA (js/stacks.js).
"""
import json

import make_sprites as ms
from ad01 import (BATU, BATU_D, BATU_L, BIRU, EMAS, EMAS_D, EMAS_L, GADING, GELAP, HITAM, KAYU, KAYU_D, KAYU_L, KULIT,
                  KULIT_D, NILA, SEMAK, SEMAK_D, rr)
from ad01_liar import lengkung, tiub

HUJAN, HUJAN_D = (60, 60, 80), (35, 35, 50)                              # kain hujan (sama dengan Bab 4)
GUA, GUA_D = (40, 91, 115), (24, 51, 76)                                 # air gua (Bab 5)
LUMPUR = (106, 80, 64)
TALI, TALI_D = (201, 173, 127), (143, 117, 83)                           # serat penahan: tona guni Bab 3
RAMBUT = (52, 40, 38)                                                    # rambut pendayung (ad01 penduduk_paya)
BESI, BESI_D = (163, 149, 138), (101, 94, 100)


# ---- Waris Tambang · 30×40×36: kain hujan Si Bertopeng, tudung jatuh ke bahu, wajah pendayung terbuka ----

def waris(Vol, name, pose="idle"):
    v = Vol(30, 40, 36)
    X, Y = 14.5, 17.5
    duduk = pose == "duduk"
    st = {"walk0": 2, "walk1": -2}.get(pose, 0)
    if not duduk:
        for s, k in ((-1, st), (1, -st)):
            rr(v, X + s * 2.5, Y + k + .5, 2.1, 3, 0, 0, GELAP)
            rr(v, X + s * 2.5, Y + k, 2, 2, 1, 4, HUJAN_D)
    lo = 7 if duduk else 0                                   # duduk di sampan: badan lebih rendah
    for z in range(3, 22 - lo):
        r = 5.4 + (21 - lo - z) * .12
        rr(v, X, Y, r, r * .8, z, z, HUJAN, 2.6)
    on = v.a[..., 3] > 0
    v.put(on & (v.z % 5 == 0) & (v.z < 20 - lo) & (v.y > Y + 2), HUJAN_D)
    v.put(on & (v.z >= 17 - lo) & (v.z <= 20 - lo) & (v.x <= X - 3) & (v.y > Y - 2) & (v.y < Y + 3), GADING)  # tampalan putih bahu
    h = 21 - lo
    rr(v, X, Y - 2, 6.4, 3.2, h - 1, h + 1, HUJAN, 2.4)      # tudung jatuh di belakang bahu
    rr(v, X, Y, 4.6, 4.4, h, h + 6, KULIT, 3)                 # kepala terbuka
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= h + 5) & (v.y < Y + 4), RAMBUT)
    v.put(on & (v.z >= h + 2) & (v.y < Y - 2), RAMBUT)
    for s in (-1, 1):
        v.box(X + s * 2 - .5, X + s * 2 + .5, Y + 4, Y + 4, h + 3, h + 3, HITAM)   # mata
    v.box(X - 1, X + 1, Y + 4, Y + 4, h + 1, h + 1, KULIT_D)                       # mulut terkatup
    if pose == "potong":  # tali dilepas: tangan kanan ke depan memegang pisau kecil
        rr(v, X + 5, Y + 4, 1.8, 3, h - 7, h - 4, HUJAN, 2.3)
        v.box(X + 5, X + 5, Y + 7, Y + 11, h - 5, h - 5, BESI)
        v.box(X + 4, X + 6, Y + 7, Y + 7, h - 6, h - 4, KAYU_D)
    elif pose == "duduk":  # pengayuh melintang di riba
        v.box(X - 12, X + 12, Y + 3, Y + 4, h - 6, h - 5, KAYU)
        v.box(X + 10, X + 14, Y + 2, Y + 5, h - 6, h - 5, KAYU_L)
    elif pose == "cap":   # tangan kiri diangkat ke depan, cap emas di tapak
        rr(v, X - 5, Y + 4, 1.8, 3.2, h - 4, h + 1, HUJAN, 2.3)
        rr(v, X - 5, Y + 8, 2.6, 1, h - 2, h + 2, EMAS, 2.2)
        v.box(X - 5, X - 5, Y + 9, Y + 9, h - 1, h + 1, EMAS_D)
    elif pose == "angkat":  # galah ditarik tegak ke atas, kait di atas kepala
        rr(v, X + 6, Y + 1, 1.8, 2, h - 6, h + 3, HUJAN, 2.3)
        v.box(X + 6, X + 7, Y + 1, Y + 2, h - 8, 35, KAYU)
        v.box(X + 4, X + 8, Y + 1, Y + 3, 33, 34, BESI_D)
    elif pose in ("bidik", "terkam"):  # galah condong / dilempar ke depan, kait di hujung
        rr(v, X + 5, Y + 4, 1.8, 3, h - 7, h - 4, HUJAN, 2.3)
        n = 39 if pose == "terkam" else 30
        z = h - 6 if pose == "terkam" else h - 2
        v.box(X + 4, X + 5, Y + 4, Y + n, z, z + 1, KAYU)
        v.box(X + 3, X + 6, Y + n - 2, Y + n, z - 2, z - 1, BESI)
    else:
        rr(v, X + 6, Y + 1, 1.8, 2, 10, 18, HUJAN, 2.3)
        v.box(X + 7, X + 8, Y + 2, Y + 3, 0, 33, KAYU)
        tiub(v, lengkung((X + 7.5, Y + 2.5, 33), (X + 7.5, Y + 5, 35), (X + 7.5, Y + 5.5, 31), 10), .8, BESI)
    if pose != "cap":
        rr(v, X - 6, Y + 1, 1.8, 2, h - 11, h - 3, HUJAN, 2.3)
        rr(v, X - 6, Y + 1.5, 1.4, 1.4, h - 12, h - 12, KULIT_D)
    v.save(name, tona=1)


# ---- Topeng ombak yang jatuh · 12×10×4: gading, dua lengkung ombak ----

def topeng_ombak(Vol):
    v = Vol(12, 10, 4)
    rr(v, 5.5, 4.5, 5, 4.2, 0, 1, GADING, 2.6)
    for x in range(1, 11):
        v.box(x, x, 2 + (x % 4 in (0, 1)), 2 + (x % 4 in (0, 1)), 2, 2, NILA)
        v.box(x, x, 6 + ((x + 2) % 4 in (0, 1)), 6 + ((x + 2) % 4 in (0, 1)), 2, 2, BIRU)
    for s in (-1, 1):
        v.box(5.5 + s * 2.5 - .5, 5.5 + s * 2.5 + .5, 4, 4, 0, 2, HITAM)   # lubang mata
        v.a[(v.y == 4) & (abs(v.x - (5.5 + s * 2.5)) <= .5)] = 0
    v.save("topeng_ombak", tona=2)


# ---- Ukiran atuk · 34×12×32: dinding batu, sampan dan tiga simpul diukir, mata air di bawah ----

def ukiran_atuk(Vol):
    v = Vol(34, 12, 32)
    v.box(0, 33, 2, 9, 0, 31, BATU_D)
    v.box(2, 31, 9, 10, 2, 29, BATU)
    on = v.a[..., 3] > 0
    face = on & (v.y == 10)
    v.put(face & (v.z >= 18) & (v.z <= 19) & (abs(v.x - 16.5) < 10 - (v.z - 18) * 2), KAYU_D)   # sampan
    v.put(face & (v.z == 20) & (abs(v.x - 22) < 1), KAYU_D)
    for i, x in enumerate((8, 16, 25)):                       # tiga simpul
        v.put(face & ((v.x - x) ** 2 + (v.z - 11) ** 2 <= 6) & ((v.x - x) ** 2 + (v.z - 11) ** 2 >= 2), TALI_D)
    v.put(face & (v.z >= 4) & (v.z <= 6) & (abs(v.x - 16.5) <= 3), GUA)                        # mata air
    v.put(face & (v.z == 26) & (v.x % 3 == 0) & (abs(v.x - 16.5) < 12), BATU_L)                # tulisan pudar
    v.box(0, 33, 0, 1, 0, 2, LUMPUR)
    v.save("ukiran_atuk", tona=2)


# ---- Penahan · 16×16×28: tiang batu dengan ikatan berpintal ke dalam; penahanN = N lilitan belum terurai ----

def penahan(Vol, n):
    v = Vol(16, 16, 28)
    X = Y = 7.5
    rr(v, X, Y, 4, 4, 0, 27, BATU_D, 2.4)
    rr(v, X, Y, 5.5, 5.5, 0, 2, BATU, 2.4)
    for i in range(3):
        z = 7 + i * 6
        if i < n:  # serat berpintal: gelang tebal bergaris
            rr(v, X, Y, 5.4, 5.4, z, z + 3, TALI, 2.2)
            on = v.a[..., 3] > 0
            v.put(on & (v.z >= z) & (v.z <= z + 3) & ((v.x + v.y + v.z) % 3 == 0) & (abs(v.x - X) + abs(v.y - Y) > 4), TALI_D)
        else:      # terurai: hujung serat terkulai ke lantai
            v.box(X + 4, X + 5, Y + 4, Y + 5, 0, z, TALI_D)
    if n == 0:
        v.box(X - 6, X + 6, Y + 5, Y + 7, 0, 0, TALI)          # serat longgar di lantai
    v.save(f"penahan{n}", tona=2)


def pintu_utara(Vol):
    v = Vol(54, 14, 30)
    for x in (0, 49):
        v.box(x, x + 4, 2, 12, 0, 29, BATU_D)
    v.box(0, 53, 2, 12, 25, 29, BATU)
    v.box(5, 48, 5, 9, 0, 24, BATU)                           # batu sumbat ditahan air
    on = v.a[..., 3] > 0
    v.put(on & (v.y == 9) & ((v.x + v.z * 3) % 11 == 0), BATU_D)
    v.put(on & (v.y == 9) & (v.z <= 3), GUA)                   # air merembes di kaki
    v.save("pintu_utara", tona=2)


def tiang_arena(Vol):
    v = Vol(18, 18, 34)
    rr(v, 8.5, 8.5, 5, 5, 0, 33, KAYU_D, 2.6)
    rr(v, 8.5, 8.5, 7, 7, 0, 2, BATU_D, 2.4)
    on = v.a[..., 3] > 0
    v.put(on & (v.z % 8 == 4) & (v.z > 3), KAYU)               # gelang ikatan lama
    for z in (12, 24):
        rr(v, 8.5, 8.5, 5.6, 5.6, z, z + 1, TALI_D, 2.6)
    v.save("tiang_arena", tona=2)
    v = Vol(18, 18, 6)
    rr(v, 8.5, 8.5, 7, 7, 0, 2, BATU_D, 2.4)
    rr(v, 8.5, 8.5, 5, 5, 3, 4, KAYU_D, 2.6)
    v.box(5, 12, 8, 9, 5, 5, KAYU_L)                           # bekas patah, rata
    v.save("tunggul", tona=2)


def tuil_perigi(Vol):
    v = Vol(14, 14, 26)
    v.box(2, 11, 2, 11, 0, 4, BATU_D)
    v.box(5, 8, 5, 8, 5, 8, BESI_D)
    tiub(v, lengkung((6.5, 6.5, 8), (6.5, 9, 17), (6.5, 11, 24), 20), .9, KAYU)
    v.box(5, 8, 10, 12, 23, 25, KAYU_L)                        # pemegang licin
    v.save("tuil_perigi", tona=2)


def batu_mata_air(Vol):
    v = Vol(28, 24, 6)
    rr(v, 13.5, 11.5, 13, 11, 0, 3, BATU_D, 2.4)
    rr(v, 13.5, 11.5, 11, 9, 4, 4, BATU, 2.4)
    on = v.a[..., 3] > 0
    v.put(on & (v.z == 4) & (((v.x - 13.5) ** 2 + (v.y - 11.5) ** 2) < 10), GUA)               # tanda mata air
    v.put(on & (v.z == 4) & (abs(((v.x - 13.5) ** 2 + (v.y - 11.5) ** 2) ** .5 - 6) < .6), GUA_D)
    v.save("batu_mata_air", tona=2)


def kulat(Vol):
    v = Vol(10, 10, 7)
    for (x, y, h, r) in ((3, 3, 5, 2.4), (6.5, 5.5, 3, 2), (3.5, 7, 2, 1.6)):
        v.box(x - .5, x + .5, y - .5, y + .5, 0, h - 1, GADING)
        rr(v, x, y, r, r, h, h + 1, GADING, 2.2)
        v.put((v.a[..., 3] > 0) & (v.z == h) & (abs(v.x - x) + abs(v.y - y) > r), BATU_L)
    v.save("kulat", tona=2)


# ---- Penunggu Batu · 22×22×18 · jejari 9: bahu bertingkat, lumut di atas ----

def batu_hidup(Vol, name, pose="idle"):
    v = Vol(22, 22, 20)
    X, Y = 10.5, 10.5
    lo = 3 if pose == "squash" else 0
    up = 3 if pose == "warn" else 0
    st = {"walk0": 1, "walk1": -1}.get(pose, 0)
    for s in (-1, 1):
        rr(v, X + s * 4, Y + s * st, 2.6, 2.6, 0, 3, BATU_D, 2.4)
    rr(v, X, Y, 7, 6, 3, 10 - lo, BATU, 2.4)                   # badan
    rr(v, X, Y - 1, 5.4, 4.6, 11 - lo, 14 - lo, BATU, 2.4)     # bahu kedua
    for s in (-1, 1):                                          # bahu bertingkat, terangkat semasa amaran
        rr(v, X + s * 7, Y, 2.8, 3.4, 7 + up - lo, 11 + up - lo, BATU_D, 2.4)
    if pose == "attack":
        for s in (-1, 1):
            rr(v, X + s * 8, Y + 3, 3, 3, 0, 2, BATU_D, 2.4)
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= 13 - lo) & ((v.x * 2 + v.y) % 5 < 2), SEMAK)
    v.put(on & (v.z >= 3) & (v.z <= 5) & (v.y > Y + 4), SEMAK_D)
    for s in (-1, 1):
        v.box(X + s * 2, X + s * 2, Y + 6, Y + 6, 8 - lo, 8 - lo, EMAS_L if pose == "warn" else GADING)   # mata
    v.save(name, tona=1)


def papan_terbalik(Vol):
    v = Vol(20, 10, 4)
    v.box(1, 18, 2, 7, 0, 1, KAYU)
    v.box(1, 18, 2, 7, 2, 2, KAYU_D)                           # sisi bawah papan tanda, kini di atas
    v.box(3, 7, 3, 6, 0, 0, LUMPUR)
    v.save("papan_terbalik", tona=2)


def corong(Vol):
    v = Vol(14, 14, 26)
    rr(v, 6.5, 6.5, 2, 2, 0, 18, BESI_D, 2.4)
    for z in range(18, 25):
        r = 2 + (z - 18) * .7
        rr(v, 6.5, 6.5 + (z - 18) * .4, r, r, z, z, BESI, 2.4)
    v.a[(abs(v.x - 6.5) + abs(v.y - 9) < 3) & (v.z >= 22)] = 0  # mulut corong
    v.box(5, 8, 5, 8, 0, 1, BATU_D)
    v.save("corong", tona=2)


def pintu_bukit_buka(Vol):
    v = Vol(40, 8, 28)
    for x in (0, 36):
        v.box(x, x + 3, 1, 6, 0, 27, BATU_D)
    v.box(0, 39, 1, 6, 24, 27, BATU)
    v.box(4, 6, 1, 7, 0, 23, KAYU_D)                           # daun pintu terbuka ke dalam, rapat ke tiang
    v.box(6, 33, 7, 7, 0, 0, LUMPUR)
    v.save("pintu_bukit_buka", tona=2)


if __name__ == "__main__":
    ms.META.clear()
    ms.LATE = True
    for p in ("idle", "walk0", "walk1", "bidik", "angkat", "terkam", "cap", "potong", "duduk"):
        waris(ms.Vol, "waris_tambang" + ("" if p == "idle" else "_" + p), p)
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash"):
        batu_hidup(ms.Vol, "batu_hidup" + ("" if p == "idle" else "_" + p), p)
    for n in range(4):
        penahan(ms.Vol, n)
    for f in (topeng_ombak, ukiran_atuk, pintu_utara, tiang_arena, tuil_perigi, batu_mata_air, kulat, papan_terbalik, corong,
              pintu_bukit_buka):
        f(ms.Vol)
    (ms.OUT / "bab6.json").write_text(json.dumps(ms.META, indent=1))
    print(len(ms.META), "jalur bab 6 siap")
