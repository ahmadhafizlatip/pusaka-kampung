"""Aset Bab 4 (Topeng di Balai Lama) dalam gaya AD01: warna asas rata, tona dipilih semasa dibakar.

Guna: python tools/make_bab4.py
Seperti make_bab3.py: PNG ke assets/sprites/ dan senarai sendiri assets/sprites/bab4.json (dimuat oleh js/stacks.js).
Semua jalur `late`. Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis >= 2 px.
Warna baharu (bata, kayu hangus, kain hujan, api) ada tiga tona dalam TONA (js/stacks.js).
"""
import json

import numpy as np

import make_sprites as ms
from ad01 import (AIR, BATU, BATU_D, BIRU, BULUH, BULUH_D, EMAS, EMAS_D, GADING, GELAP, HITAM, KAYU, KAYU_D, KAYU_L,
                  KULIT, KULIT_D, MANGGIS, NILA, SEMAK, SEMAK_D, orang, rr)
from ad01_liar import lengkung, tiub

BATA, BATA_D, BATA_L = (190, 80, 44), (122, 48, 41), (252, 150, 80)      # bata bilik acuan: be502c / 7a3029 / fc9650
HANGUS, HANGUS_D = (88, 64, 70), (50, 38, 50)                            # kayu pentas hangus: 584046 / 322632
HUJAN, HUJAN_D = (60, 60, 80), (35, 35, 50)                              # kain hujan gelap Si Bertopeng: 3c3c50 / 232332
API, API_L = (252, 150, 80), (255, 228, 129)                             # api tikar: fc9650 (ramp be502c..ffe481)
RAMBUT = (52, 40, 38)
BESI, BESI_D = (163, 149, 138), (101, 94, 100)


# ---- Inah: baju gading, apron hijau daun, rambut bersanggul ----

def sanggul(v, X, Y, h):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h + 1) & (v.z <= h + 7), RAMBUT)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1) & (v.z >= h + 3) & (v.z <= h + 7), RAMBUT)
    rr(v, X, Y - .3, 6.4, 5.2, h + 6, h + 8, RAMBUT, 3)
    rr(v, X, Y - .6, 4.6, 3.8, h + 9, h + 9, RAMBUT, 2.6)
    m = v.a[..., 3] > 0
    v.put(m & (v.y > Y + 3) & (v.z == h + 7) & ((v.x + v.z) % 3 == 0), (40, 30, 30))   # garis sikat ke belakang
    rr(v, X, Y - 5.2, 2.6, 2.2, h + 4, h + 8, RAMBUT, 2.2)                              # sanggul
    v.box(X - 3, X + 3, Y - 6, Y - 6, h + 6, h + 6, BULUH)                              # cucuk sanggul buluh


def apron(tunjuk):
    def f(v, X, Y, h):
        for z in range(3, 12):                                    # apron di depan, dari dada hingga lutut
            w = 3.4 if z > 7 else 4
            v.box(X - w, X + w, Y + 3, Y + 4.4, z, z, SEMAK)
        v.box(X - 4, X + 4, Y + 3, Y + 4.4, 3, 3, SEMAK_D)
        v.box(X - 1, X + 1, Y + 4, Y + 4.4, 7, 9, SEMAK_D)         # poket pahat
        v.box(X + 0, X + 0, Y + 4, Y + 5, 9, 11, KAYU_L)          # hulu pahat
        if tunjuk:  # lengan kanan menunjuk ke depan separas bahu
            v.box(X + 5, X + 7, Y, Y + 8, 10, 11, GADING)
            v.box(X + 5, X + 7, Y + 8, Y + 10, 10, 11, KULIT)
    return f


def inah(Vol):
    for name, t in (("inah", False), ("inah_tunjuk", True)):
        orang(Vol, name, GADING, SEMAK_D, SEMAK, sanggul, labuh=True, pendek=(9,), alat=apron(t), attack=t)


# ---- dua pekerja bengkel: baju kerja, kain ikat kepala ----

def ikat(KAIN):
    def f(v, X, Y, h):
        m = v.a[..., 3] > 0
        v.put(m & (v.y < Y - 1) & (v.z >= h + 2) & (v.z <= h + 7), RAMBUT)
        rr(v, X, Y - .3, 6.5, 5.3, h + 5, h + 7, KAIN, 3)
        rr(v, X, Y - .4, 5, 4, h + 8, h + 8, RAMBUT, 2.6)
        v.box(X - 1, X + 1, Y - 6.5, Y - 5.5, h + 3, h + 6, KAIN)    # simpul di belakang
    return f


def pekerja(Vol):
    for name, baju, kain in (("pekerja_a", BIRU, EMAS), ("pekerja_b", (196, 125, 56), MANGGIS)):
        orang(Vol, name, baju, KAYU_D, KAYU, ikat(kain), pendek=(10,))
        orang(Vol, name + "_jalan", baju, KAYU_D, KAYU, ikat(kain), step=2, pendek=(10,))


# ---- Si Bertopeng · 30×40×36 · jejari 8: kain hujan bertudung, tampalan putih di bahu, topeng ombak, galah berkait ----

def bertopeng(Vol, name, pose="idle"):
    v = Vol(30, 40, 36)
    X, Y = 14.5, 17.5
    st = {"walk0": 2, "walk1": -2}.get(pose, 0)
    for s, k in ((-1, st), (1, -st)):                       # kaki dan capal gelap
        rr(v, X + s * 2.5, Y + k + .5, 2.1, 3, 0, 0, GELAP)
        rr(v, X + s * 2.5, Y + k, 2, 2, 1, 4, HUJAN_D)
    for z in range(3, 22):                                  # kain hujan labuh mengembang ke bawah
        r = 5.4 + (21 - z) * .12
        rr(v, X, Y, r, r * .8, z, z, HUJAN, 2.6)
    on = v.a[..., 3] > 0
    v.put(on & (v.z % 5 == 0) & (v.z < 20) & (v.y > Y + 2), HUJAN_D)    # lipatan kain
    v.put(on & (v.z >= 17) & (v.z <= 20) & (v.x <= X - 3) & (v.y > Y - 2) & (v.y < Y + 3), GADING)  # tampalan putih bahu kiri
    for i in range(3):
        v.put(on & (v.z == 18 + i) & (v.x == X - 5 + i) & (v.y > Y - 2) & (v.y < Y + 3), BATU_D)    # jahitan tampalan
    h = 21
    rr(v, X, Y, 5.6, 4.8, h, h + 6, KULIT_D, 3)              # kepala
    rr(v, X, Y - .5, 6.6, 5.8, h + 1, h + 8, HUJAN, 2.6)     # tudung
    rr(v, X, Y - 1, 4.6, 4, h + 9, h + 10, HUJAN, 2.2)
    v.a[(abs(v.x - X) <= 4.2) & (v.y > Y + 1.5) & (v.z >= h + 1) & (v.z <= h + 6)] = 0
    for z in range(h + 1, h + 7):                            # topeng ombak gading di muka
        v.box(X - 4, X + 4, Y + 4, Y + 5, z, z, GADING)
    for x in range(-4, 5):                                   # dua lengkung ombak biru di dahi dan pipi
        z = h + 5 + (1 if x % 4 in (0, 1) else 0)
        v.box(X + x, X + x, Y + 5, Y + 5, z, z, NILA)
        z = h + 2 + (1 if (x + 2) % 4 in (0, 1) else 0)
        v.box(X + x, X + x, Y + 5, Y + 5, z, z, BIRU)
    for s in (-1, 1):
        v.box(X + s * 2 - .5, X + s * 2 + .5, Y + 5, Y + 5, h + 3, h + 4, HITAM)   # lubang mata
    # lengan dalam kain dan galah berkait (+y = depan)
    if pose == "warn":    # galah diangkat tinggi ke belakang, hujung kait di atas kepala
        rr(v, X + 6, Y, 1.8, 2, 14, 22, HUJAN, 2.3)
        pts = lengkung((X + 7, Y + 2, 16), (X + 6, Y - 6, 27), (X + 4, Y - 12, 35), 30)
        tiub(v, pts, .8, KAYU)
        tiub(v, lengkung((X + 4, Y - 12, 35), (X + 2, Y - 14, 33), (X + 3, Y - 13, 30), 10), .7, BESI)
    elif pose == "attack":  # galah dilempar lurus ke depan, kait di hujung
        rr(v, X + 5, Y + 4, 1.8, 3, 14, 17, HUJAN, 2.3)
        v.box(X + 4, X + 5, Y + 4, Y + 39, 15, 16, KAYU)
        v.box(X + 3, X + 6, Y + 37, Y + 39, 13, 14, BESI)
        v.box(X + 3, X + 4, Y + 36, Y + 37, 11, 13, BESI)
    else:  # galah tegak di tangan kanan, kait di atas
        rr(v, X + 6, Y + 1, 1.8, 2, 10, 18, HUJAN, 2.3)
        v.box(X + 7, X + 8, Y + 2, Y + 3, 0, 33, KAYU)
        tiub(v, lengkung((X + 7.5, Y + 2.5, 33), (X + 7.5, Y + 5, 35), (X + 7.5, Y + 5.5, 31), 10), .8, BESI)
    rr(v, X - 6, Y + 1, 1.8, 2, 10, 18, HUJAN, 2.3)          # lengan kiri
    rr(v, X - 6, Y + 1.5, 1.4, 1.4, 9, 9, KULIT_D)
    v.save(name, tona=1)


# ---- Bara ukir · 16×16×18 · jejari 7: serpihan ukiran hangus yang membara, berpusing ----

def bara(Vol, name, pose="idle"):
    v = Vol(16, 16, 18)
    X, Y = 7.5, 7.5
    lo = {"warn": 0, "squash": 3}.get(pose, 0)
    z0 = {"walk0": 4, "walk1": 3, "attack": 2, "squash": 1}.get(pose, 3)
    big = 1.15 if pose in ("warn", "attack") else 1
    rr(v, X, Y, 5 * big, 4.6 * big, z0, z0 + 9 - lo, HANGUS, 2.2)            # bongkah kayu berukir
    on = v.a[..., 3] > 0
    v.put(on & ((v.x + v.z * 2) % 5 == 0), HANGUS_D)                          # alur ukiran
    a = {"walk0": 0, "walk1": 1}.get(pose, 0)
    v.put(on & (((v.x + v.y + v.z + a) % 6) == 0) & (v.z > z0), API)          # rekahan membara
    if pose in ("warn", "attack"):
        v.put(on & (((v.x - v.y + v.z) % 4) == 0), API_L)
    rr(v, X, Y, 2.2, 2.2, z0 + 9 - lo, z0 + 11 - lo, API, 2)                 # lidah api kecil di atas
    v.box(X, X, Y, Y, z0 + 12 - lo, z0 + 13 - lo, API_L)
    for s in (-1, 1):
        v.box(X + s * 2, X + s * 2, Y + 4 * big, Y + 4 * big, z0 + 5, z0 + 6, API_L)  # dua mata bara
    v.save(name, tona=1)


# ---- prop serambi ----

def pintu_selak(Vol):
    v = Vol(48, 6, 26)
    for x in (0, 45):
        v.box(x, x + 2, 1, 4, 0, 25, KAYU_D)
    v.box(3, 44, 2, 3, 0, 22, KAYU)
    v.put((v.a[..., 3] > 0) & (v.x % 6 == 2) & (v.x > 2) & (v.x < 45), KAYU_D)
    v.box(1, 46, 4, 5, 11, 13, KAYU_L)                       # selak melintang di luar (selatan)
    for x in (6, 40):
        v.box(x, x + 2, 4, 5, 9, 15, BESI_D)                 # pemegang besi
    v.save("pintu_selak", tona=2)


def rak_topeng(Vol):
    WARNA = {1: EMAS, 2: HITAM, 3: GADING, 4: BIRU, 5: MANGGIS, 6: SEMAK}
    for n in (0, 1, 2, 3):
        v = Vol(40, 8, 24)
        for x in (0, 37):
            v.box(x, x + 2, 0, 7, 0, 23, KAYU_D)
        for z in (2, 12, 22):
            v.box(0, 39, 0, 7, z, z + 1, KAYU)
        v.box(3, 36, 0, 0, 2, 23, KAYU_D)                    # papan belakang
        for i in range(6):                                   # enam ruang (dua tingkat × tiga)
            row, col = divmod(i, 3)
            x0, z0 = 5 + col * 11, 14 - row * 10
            v.box(x0 - 1, x0 + 7, 1, 1, z0 - 1, z0 + 7, KAYU_L if i // 2 >= n else KAYU)
            if i < n * 2:                                    # topeng tergantung, nombor dagu ikut urutan
                c = WARNA[i + 1]
                rr(v, x0 + 3, 2.5, 3, 1.6, z0, z0 + 6, c, 2.2)
                v.box(x0 + 1, x0 + 1, 3, 4, z0 + 4, z0 + 4, HITAM)
                v.box(x0 + 5, x0 + 5, 3, 4, z0 + 4, z0 + 4, HITAM)
        v.save("rak_topeng" + (str(n) if n else ""), tona=2)


def topeng_longgok(Vol):
    v = Vol(16, 14, 8)
    for cx, cy, z, c in ((5, 5, 0, GADING), (10, 6, 0, MANGGIS), (7, 10, 0, SEMAK), (11, 10, 1, EMAS), (4, 9, 2, BIRU), (8, 6, 3, HITAM)):
        rr(v, cx, cy, 3, 2.4, z, z + 1, c, 2.2)
        v.box(cx - 1, cx - 1, cy + 1, cy + 1, z + 1, z + 1, HITAM)
        v.box(cx + 1, cx + 1, cy + 1, cy + 1, z + 1, z + 1, HITAM)
    v.save("topeng_longgok", tona=2)


def peti_cap(Vol):
    v = Vol(18, 14, 14)
    v.box(1, 16, 2, 12, 0, 6, KAYU)
    v.box(1, 16, 2, 12, 0, 0, KAYU_D)
    v.box(3, 14, 4, 10, 6, 6, GELAP)                         # isi kosong
    v.box(1, 16, 0, 1, 6, 13, KAYU)                          # penutup terbuka (tegak di belakang)
    v.box(7, 9, 1, 2, 3, 6, BESI)                            # kunci terumpil, bengkok
    v.box(8, 10, 2, 3, 6, 7, BESI_D)
    v.box(10, 12, 12, 13, 4, 5, KAYU_L)                      # kesan cungkil di bibir
    v.box(5, 8, 6, 8, 6, 6, (110, 70, 40))                   # bekas cap tembaga di dasar
    v.save("peti_cap", tona=2)


def meja_ukir(Vol):
    v = Vol(30, 16, 12)
    for x in (1, 26):
        for y in (1, 12):
            v.box(x, x + 2, y, y + 2, 0, 7, KAYU_D)
    v.box(0, 29, 0, 15, 8, 9, KAYU)
    v.box(0, 29, 0, 15, 9, 9, KAYU_L)
    rr(v, 10, 8, 5, 3.4, 10, 11, BULUH, 2.2)                 # kayu separuh diukir
    v.box(7, 13, 7, 9, 11, 11, BULUH_D)
    for x, c in ((20, BESI), (23, BESI_D), (26, BESI)):      # pahat
        v.box(x, x, 3, 9, 10, 10, KAYU_L)
        v.box(x, x, 10, 12, 10, 10, c)
    v.save("meja_ukir", tona=2)


def kayu_ukir(Vol):
    v = Vol(12, 12, 8)
    for cy, z in ((3, 0), (8, 0), (5.5, 3)):
        v.put((np.hypot(v.y - cy, v.z - z - 1.5) <= 2.4) & (v.x >= 1) & (v.x <= 10), KAYU)
        v.put((np.hypot(v.y - cy, v.z - z - 1.5) <= 1) & ((v.x == 1) | (v.x == 10)), BULUH)   # hujung terang
    v.save("kayu_ukir", tona=2)


def dinding(Vol, name, col, dark, light):
    v = Vol(32, 4, 16)
    v.box(0, 31, 1, 2, 0, 14, col)
    if name == "dinding_bata":
        on = v.a[..., 3] > 0
        v.put(on & (v.z % 3 == 0), dark)
        v.put(on & (v.z % 3 != 0) & ((v.x + (v.z // 3 % 2) * 4) % 8 == 0), dark)
    else:
        v.put((v.a[..., 3] > 0) & (v.x % 8 == 7), dark)
    v.box(0, 31, 0, 3, 14, 15, light)
    v.save(name, tona=2)


# ---- prop bilik acuan ----

def pam(Vol):
    v = Vol(14, 14, 24)
    v.box(1, 12, 1, 12, 0, 4, BATA)                          # tapak bata
    v.box(1, 12, 1, 12, 4, 4, BATA_D)
    v.box(4, 9, 4, 9, 5, 18, BESI_D)                         # badan pam
    v.box(4, 9, 4, 9, 18, 19, BESI)
    v.box(6, 7, 9, 13, 12, 13, BESI)                         # muncung ke depan
    v.box(6, 7, 12, 13, 10, 11, BESI_D)
    v.box(6, 7, 0, 5, 20, 21, KAYU)                          # pemegang tuas ke belakang
    v.box(6, 7, 0, 1, 16, 21, KAYU_L)
    v.box(4, 9, 11, 13, 5, 7, AIR)                           # baldi air di bawah muncung
    v.save("pam", tona=2)


def acuan(Vol):
    v = Vol(16, 16, 14)
    v.box(2, 13, 2, 13, 0, 6, KAYU_D)                        # bangku
    v.box(1, 14, 1, 14, 7, 11, KAYU)                         # blok acuan
    v.box(3, 12, 3, 12, 11, 11, KAYU_L)
    for x in range(3, 13):                                   # lekuk ombak berukir
        y = 6 + (1 if x % 4 in (0, 1) else 0)
        v.box(x, x, y, y, 11, 11, GELAP)
        v.box(x, x, y + 4, y + 4, 11, 11, GELAP)
    v.box(10, 12, 3, 5, 11, 11, (110, 70, 40))               # tanda Pak Besi: sudut kanan atas berpahat
    v.put((v.a[..., 3] > 0) & (v.z <= 9) & (v.y >= 13) & ((v.x * 3 + v.z) % 7 == 0), HANGUS_D)   # jelaga
    v.save("acuan", tona=2)


def pelan_dinding(Vol):
    v = Vol(22, 3, 16)
    v.box(0, 9, 1, 1, 2, 14, GADING)                         # keping kiri
    v.box(12, 21, 1, 1, 1, 13, GADING)                       # keping kanan (senget)
    for x in range(0, 9):
        v.box(x, x, 0, 0, 9, 9, NILA)
    for z in range(4, 10):
        v.box(15, 15, 0, 0, z, z, NILA)
    v.box(4, 5, 0, 0, 13, 14, BESI_D)                        # paku
    v.box(16, 17, 0, 0, 12, 13, BESI_D)
    v.put((v.a[..., 3] > 0) & (v.x == 10), GADING)
    v.save("pelan_dinding", tona=2)


def tikar(Vol):
    for name, hangus in (("tikar_balai", False), ("tikar_hangus", True)):
        v = Vol(26, 18, 1)
        v.box(0, 25, 0, 17, 0, 0, BULUH)
        on = v.a[..., 3] > 0
        v.put(on & ((v.x + v.y) % 4 == 0), BULUH_D)          # anyaman
        if hangus:
            d = np.hypot((v.x - 13) / 11, (v.y - 9) / 7) + np.sin(v.x * 1.3) * .08 + np.cos(v.y * 1.7) * .08
            v.put(on & (d < .95), HANGUS)
            v.put(on & (d < .6), HANGUS_D)
            v.a[(d < .3) & ((v.x + v.y) % 3 == 0)] = 0      # berlubang
        v.save(name, tona=2)


def api(Vol):
    for f, name in enumerate(("api", "api1", "api2")):
        v = Vol(22, 16, 14)
        rng = np.random.default_rng(40 + f)
        for i in range(7):
            cx, cy = 4 + i * 2.4 + rng.uniform(-1, 1), 5 + (i % 3) * 2.6 + rng.uniform(-1, 1)
            h = 5 + (i * 3 + f * 2) % 6
            for z in range(h):
                r = 1.8 * (1 - z / (h + 1)) + .6
                c = API if z < h * .5 else EMAS if z < h * .8 else API_L
                rr(v, cx + np.sin(z * .7 + f + i) * .7, cy, r, r, z, z, c, 2)
        v.save(name, tona=2)


def rak_acuan(Vol):
    v = Vol(36, 8, 20)
    for x in (0, 33):
        v.box(x, x + 2, 0, 7, 0, 19, KAYU_D)
    for z in (1, 9, 17):
        v.box(0, 35, 0, 7, z, z + 1, KAYU)
    for x in (4, 12, 20, 27):                                # acuan kayu tersusun
        v.box(x, x + 5, 2, 6, 3, 7, KAYU_L)
        v.box(x + 1, x + 4, 6, 6, 4, 6, GELAP)
    for x in (6, 16, 25):
        v.box(x, x + 4, 2, 6, 11, 14, BULUH)
    v.put((v.a[..., 3] > 0) & ((v.x * 5 + v.z * 3) % 11 == 0), HANGUS_D)   # jelaga api
    v.save("rak_acuan", tona=2)


# ---- prop pentas ----

def pintu_pentas(Vol):
    v = Vol(80, 6, 28)
    for x in (0, 77):
        v.box(x, x + 2, 1, 4, 0, 27, HANGUS_D)
    v.box(3, 76, 2, 3, 0, 24, HANGUS)
    v.put((v.a[..., 3] > 0) & (v.x % 7 == 3) & (v.x > 2) & (v.x < 77), HANGUS_D)
    v.box(3, 76, 1, 4, 24, 25, KAYU)
    v.box(39, 40, 1, 4, 0, 24, GELAP)                        # celah dua daun pintu
    v.save("pintu_pentas", tona=2)


def palang(Vol):
    v = Vol(48, 10, 10)
    for x in range(48):
        z = 1 + x * 6 // 48                                 # hujung timur tersangkut lebih tinggi
        v.box(x, x, 3, 6, z, z + 3, HANGUS)
    on = v.a[..., 3] > 0
    v.put(on & (v.x % 9 == 4), HANGUS_D)
    v.put(on & (v.z >= 5) & (v.x > 30) & ((v.x + v.y) % 3 == 0), KAYU)    # kayu asal di bawah jelaga
    v.box(44, 47, 2, 7, 0, 7, BATU_D)                        # bongkah penahan
    v.save("palang", tona=2)


def pintu_air(Vol):
    for name, tutup in (("pintu_air", False), ("pintu_air_tutup", True)):
        v = Vol(40, 6, 26)
        for x in (0, 37):
            v.box(x, x + 2, 1, 4, 0, 25, KAYU_D)
        v.box(0, 39, 1, 4, 22, 25, KAYU)
        if tutup:
            for x in range(3, 37, 4):
                v.box(x, x + 2, 2, 3, 0, 21, KAYU)
            v.box(3, 36, 1, 4, 10, 11, KAYU_L)
        else:
            v.box(3, 36, 0, 0, 0, 1, AIR)                    # air di bawah pintu
            v.box(3, 36, 4, 5, 0, 0, AIR)
            v.box(3, 36, 3, 3, 18, 21, KAYU)                 # pintu terangkat
        v.save(name, tona=2)


def tirai(Vol):
    v = Vol(18, 6, 32)
    v.box(0, 17, 1, 2, 30, 31, KAYU)                         # kayu tirai
    for z in range(30):
        w = 3 + (30 - z) * .2 if z > 8 else 9 - z * .3       # kain ditarik ke tepi, diikat
        v.box(0, w, 1, 4, z, z, MANGGIS)
    on = v.a[..., 3] > 0
    v.put(on & (v.x % 3 == 0), (106, 38, 62))
    v.box(0, 7, 0, 5, 8, 9, EMAS)                            # tali pengikat
    v.save("tirai", tona=2)


def papan_hangus(Vol):
    v = Vol(18, 8, 3)
    v.box(0, 17, 2, 5, 0, 1, HANGUS)
    v.put((v.a[..., 3] > 0) & (v.x % 5 == 2), HANGUS_D)
    v.box(12, 17, 0, 1, 0, 0, HANGUS_D)
    v.save("papan_hangus", tona=2)


def cebisan_pelan(Vol):
    v = Vol(16, 12, 2)
    v.box(0, 6, 1, 10, 0, 0, GADING)
    v.box(8, 15, 2, 11, 0, 0, GADING)
    for x in range(0, 7):
        v.box(x, x, 5, 5, 1, 1, NILA)
    for y in range(3, 8):
        v.box(11, 11, y, y, 1, 1, NILA)
    v.box(13, 14, 8, 9, 1, 1, BATU)                          # tanda perigi
    v.save("cebisan_pelan", tona=2)


if __name__ == "__main__":
    ms.META.clear()
    ms.LATE = True
    inah(ms.Vol)
    pekerja(ms.Vol)
    for p in ("idle", "walk0", "walk1", "warn", "attack"):
        bertopeng(ms.Vol, "bertopeng" + ("" if p == "idle" else "_" + p), p)
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash"):
        bara(ms.Vol, "bara_ukir" + ("" if p == "idle" else "_" + p), p)
    for f in (pintu_selak, rak_topeng, topeng_longgok, peti_cap, meja_ukir, kayu_ukir, pam, acuan, pelan_dinding, tikar, api, rak_acuan,
              pintu_pentas, palang, pintu_air, tirai, papan_hangus, cebisan_pelan):
        f(ms.Vol)
    dinding(ms.Vol, "dinding_papan", KAYU_D, GELAP, KAYU)
    dinding(ms.Vol, "dinding_bata", BATA, BATA_D, BATA_L)
    (ms.OUT / "bab4.json").write_text(json.dumps(ms.META, indent=1))
    print(len(ms.META), "jalur bab 4 siap")
