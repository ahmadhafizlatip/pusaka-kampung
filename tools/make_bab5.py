"""Aset Bab 5 (Tambang Terakhir) dalam gaya AD01: warna asas rata, tona dipilih semasa dibakar.

Guna: python tools/make_bab5.py
Seperti make_bab4.py: PNG ke assets/sprites/ dan senarai sendiri assets/sprites/bab5.json (dimuat oleh js/stacks.js).
Semua jalur `late`. Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis >= 2 px.
Warna baharu (air gua, lumpur, badan belut) ada tiga tona dalam TONA (js/stacks.js).
"""
import json

import numpy as np

import make_sprites as ms
from ad01 import (BATU, BATU_D, BATU_L, BIRU, BIRU_D, BULUH, BULUH_D, EMAS, EMAS_D, EMAS_L, GADING, GELAP, HITAM, KAYU,
                  KAYU_D, KAYU_L, KASUT, KULIT, KULIT_D, NILA, SEMAK, SEMAK_D, orang, rambut, rr)
from ad01_liar import lengkung, tiub

GUA, GUA_D, GUA_L = (40, 91, 115), (24, 51, 76), (96, 156, 166)          # air gua dan belut: 285b73 / 18334c / 609ca6
LUMPUR, LUMPUR_D = (106, 80, 64), (78, 58, 50)                           # lumpur tebing: 6a5040 / 4e3a32
HUJAN, HUJAN_D = (60, 60, 80), (35, 35, 50)                              # baju hujan pendayung (sama dengan Bab 4)
LUMUT = (66, 136, 56)
PERUT = (220, 200, 178)                                                 # perut belut pucat (BATU_L)


# ---- Din: perantis muda dewasa, baju biru kerja, baju hujan labuh dilipat di lengan kiri (tampalan putih),
# selipar bertakuk ----

def din_kepala(v, X, Y, h):
    rambut((40, 32, 32))(v, X, Y, h)
    v.box(X - 6, X + 6, Y - 5, Y + 5, h + 5, h + 5, (196, 125, 56))      # ikat kepala kain perang


def lipat_hujan(v, X, Y, h):
    rr(v, X - 6.4, Y + 1.5, 2.4, 3.4, 6, 10, HUJAN, 2.4)                  # baju hujan terlipat di lengan kiri
    v.box(X - 8.5, X - 6.5, Y + 2, Y + 4, 8, 9, GADING)                  # tampalan putih bahu
    v.box(X - 8.5, X - 8.5, Y - 1, Y + 4, 6, 6, HUJAN_D)                 # lipatan
    for s in (-1, 1):                                                    # takuk pada tali selipar
        v.box(X + s * 2.5, X + s * 2.5, Y + 3, Y + 3, 0, 0, GADING)


def din(Vol):
    orang(Vol, "din", BIRU, KAYU_D, SEMAK, din_kepala, pendek=(10,), alat=lipat_hujan)


# ---- Ketam gua · 22×20×12 · jejari 8: cengkerang biru gelap berlumut, sepit putih ----

def ketam(Vol, name, pose="idle"):
    v = Vol(22, 20, 12)
    X, Y = 10.5, 9
    lo = 2 if pose == "squash" else 0
    z0 = 2 if pose != "squash" else 1
    for s in (-1, 1):                                                    # tiga pasang kaki
        for i, dy in enumerate((-3, 0, 3)):
            k = (1 if (i + (pose == "walk0")) % 2 else -1) if pose.startswith("walk") else 0
            v.box(X + s * 6, X + s * 9, Y + dy + k, Y + dy + k, 0, z0 + 1, BIRU_D)
            v.box(X + s * 9, X + s * 9, Y + dy + k, Y + dy + k, 0, 0, BIRU_D)
    rr(v, X, Y, 6.5, 5, z0, z0 + 5 - lo, BIRU, 2.2)                      # cengkerang
    on = v.a[..., 3] > 0
    v.put(on & (v.z == z0 + 5 - lo) & ((v.x + v.y) % 4 == 0), LUMUT)    # lumut di belakang
    v.put(on & (v.z == z0) & (v.y > Y + 3), BIRU_D)
    for s in (-1, 1):                                                    # mata bertangkai
        v.box(X + s * 2, X + s * 2, Y + 4, Y + 4, z0 + 5 - lo, z0 + 7 - lo, HITAM)
    for s in (-1, 1):                                                    # sepit putih
        if pose == "warn":    # diangkat dan terbuka
            v.box(X + s * 5, X + s * 6, Y + 4, Y + 7, z0 + 4, z0 + 6, GADING)
            v.box(X + s * 4, X + s * 7, Y + 8, Y + 10, z0 + 7, z0 + 9, GADING)
            v.box(X + s * 4, X + s * 4, Y + 11, Y + 12, z0 + 8, z0 + 9, GADING)
            v.box(X + s * 7, X + s * 7, Y + 11, Y + 12, z0 + 8, z0 + 9, GADING)
        elif pose == "attack":  # dikatup ke depan
            v.box(X + s * 4, X + s * 5, Y + 4, Y + 12, z0 + 1, z0 + 3, GADING)
            v.box(X + s * 3, X + s * 4, Y + 13, Y + 15, z0 + 1, z0 + 3, GADING)
        else:
            v.box(X + s * 5, X + s * 7, Y + 4, Y + 8, z0, z0 + 2, GADING)
            v.box(X + s * 5, X + s * 5, Y + 9, Y + 9, z0, z0 + 2, GADING)
    v.save(name, tona=1)


# ---- Belut Gergasi · badan timbul (lengkung di atas air) dan kepala terdampar ----

def belut_badan(Vol):
    v = Vol(48, 48, 18)
    pts = lengkung((10, 6, 1), (24, 22, 16), (38, 40, 1), 60)
    tiub(v, pts, np.linspace(3.2, 4.4, len(pts)), GUA)                   # lengkung badan keluar dari air
    tiub(v, lengkung((38, 40, 1), (42, 44, 4), (34, 44, 7), 16), 2.6, GUA)  # ekor terangkat
    on = v.a[..., 3] > 0
    v.put(on & (v.z <= 3), GUA_D)                                        # bahagian basah di garis air
    v.put(on & (v.z > 3) & (((v.x * 2 + v.y) % 9) == 0), GUA_D)          # corak sisik gelap
    for (x, y, z) in pts[::3]:                                           # sirip belakang
        v.box(x, x, y, y, z + 4, z + 5, GUA_L)
    v.save("belut_gergasi", tona=1)


def belut_kepala(Vol):
    v = Vol(30, 40, 14)
    X = 14.5
    for y in range(0, 22):                                               # leher dari air (belakang, -y)
        r = 4.6 + y * .05
        rr(v, X + np.sin(y * .3) * 1.5, y, r, 1.2, 0, 2 + int(r), GUA, 2)
    for y in range(22, 38):                                              # kepala pipih, muncung ke depan
        t = (y - 22) / 16
        r = 6 * (1 - t * t * .6)
        rr(v, X, y, r, 1.2, 0, max(2, int(7 - t * 4)), GUA, 2)
    on = v.a[..., 3] > 0
    v.put(on & (v.z <= 1), PERUT)                                        # dagu pucat
    v.put(on & (v.z >= 2) & (v.y > 24) & ((v.x + v.y) % 7 == 0), GUA_D)
    for s in (-1, 1):
        v.box(X + s * 4, X + s * 4, 29, 30, 5, 6, EMAS_L)                # mata kuning
        v.box(X + s * 4, X + s * 4, 30, 30, 5, 5, HITAM)
        v.box(X + s * 5, X + s * 5, 23, 26, 2, 4, GUA_D)                 # insang
    v.box(X - 3, X + 3, 37, 38, 1, 1, GELAP)                             # mulut ternganga sedikit
    v.box(X - 2, X - 2, 36, 37, 2, 2, GADING)
    v.box(X + 2, X + 2, 36, 37, 2, 2, GADING)
    v.save("belut_gergasi_kepala", tona=1)


# ---- prop jeti ----

def pondok_tambang(Vol):
    v = Vol(60, 28, 34)
    for x in (2, 27, 55):
        for y in (3, 22):
            v.box(x, x + 2, y, y + 2, 0, 9, KAYU_D)                      # tiang atas lumpur
    v.box(0, 59, 1, 26, 8, 9, KAYU)                                      # lantai
    v.box(2, 57, 1, 3, 10, 24, KAYU)                                     # dinding belakang
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= 10) & (v.x % 6 == 1), KAYU_D)
    for x in (2, 56):
        v.box(x, x + 1, 1, 24, 10, 24, KAYU_D)                           # tiang sudut
    v.box(4, 22, 3, 3, 13, 20, KAYU_L)                                   # papan senarai tambang di dinding
    for z in (14, 16, 18):
        v.box(6, 20, 4, 4, z, z, GELAP)
    v.cyl(44, 6, 3, 10, 13, GADING)                                      # gulungan tali putih
    v.cyl(44, 6, 1.5, 10, 13, KAYU_D)
    for y in range(28):                                                  # atap nipah satu cerun ke depan
        z = 30 - y * .32
        v.box(0, 59, y, y, int(z) - 1, int(z), BULUH)
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= 21) & ((v.x + v.y * 2) % 5 == 0), BULUH_D)
    v.save("pondok_tambang", tona=2)


def daftar(Vol):
    v = Vol(14, 10, 12)
    for x in (1, 11):
        v.box(x, x + 1, 2, 7, 0, 7, KAYU_D)
    v.box(0, 13, 0, 9, 8, 9, KAYU)                                       # meja kecil
    v.box(2, 11, 1, 8, 10, 10, GADING)                                   # buku daftar terbuka
    v.box(6, 7, 1, 8, 10, 11, KAYU_D)                                    # lipatan tengah
    for y in (2, 4, 6):
        v.box(3, 5, y, y, 11, 11, NILA)
        v.box(8, 10, y, y, 11, 11, NILA)
    v.save("daftar", tona=2)


def dulang(Vol):
    for name, cincin in (("dulang", False), ("dulang_cincin", True)):
        v = Vol(16, 16, 8)
        v.cyl(7.5, 7.5, 3, 0, 3, KAYU_D)                                 # kaki
        v.cyl(7.5, 7.5, 7.2, 4, 5, BULUH)                                # dulang anyaman
        v.put((v.a[..., 3] > 0) & (v.z == 5) & ((v.x + v.y) % 3 == 0), BULUH_D)
        v.cyl(7.5, 7.5, 7.2, 6, 6, BULUH_D)
        v.a[(np.hypot(v.x - 7.5, v.y - 7.5) < 6) & (v.z == 6)] = 0       # bibir dulang
        v.box(3, 6, 3, 5, 6, 6, KAYU_L)                                  # barang pulang: sikat dan cawan
        v.box(10, 12, 10, 12, 6, 7, BATU)
        if cincin:  # separuh cincin sisik dari jeriji, masih basah
            m = (np.hypot(v.x - 9, v.y - 6) <= 3.2) & (np.hypot(v.x - 9, v.y - 6) >= 1.6) & (v.x >= 9) & (v.z == 6)
            v.put(m, EMAS)
            v.put(m & ((v.x + v.y) % 2 == 0), EMAS_D)
        v.save(name, tona=2)


def loceng(Vol):
    for name, tali in (("loceng", False), ("loceng_tali", True)):
        v = Vol(14, 10, 32)
        v.box(1, 2, 4, 5, 0, 31, KAYU_D)                                 # tiang
        v.box(1, 12, 4, 5, 29, 30, KAYU)                                 # palang atas
        v.cyl(9.5, 4.5, 2.6, 21, 26, EMAS)                               # loceng tembaga
        v.cyl(9.5, 4.5, 3.2, 21, 21, EMAS_D)
        v.box(9, 10, 4, 5, 27, 28, EMAS_D)
        if tali:
            v.box(9, 9, 4, 4, 6, 20, GADING)                             # tali baru disambung
            v.box(8, 10, 4, 4, 6, 6, GADING)
        else:
            v.box(9, 9, 4, 4, 17, 20, GADING)                            # tali putus pendek
            v.box(10, 10, 4, 4, 16, 16, GADING)
        v.save(name, tona=2)


def buritan(Vol):
    for name, bersih in (("buritan", False), ("buritan_bersih", True)):
        v = Vol(40, 14, 16)
        for x in range(40):                                              # buritan sampan lama terbalik, papan nama di sisi
            t = abs(x - 19.5) / 20
            z = int(12 * (1 - t ** 2))
            v.box(x, x, 2, 11, 0, z, KAYU)
        on = v.a[..., 3] > 0
        v.put(on & (v.z % 4 == 0), KAYU_D)
        v.box(4, 35, 12, 12, 1, 10, KAYU_L)                              # papan senarai banjir (selatan)
        for z, w in ((9, 28), (7, 24), (5, 26)):
            v.box(6, 6 + w, 13, 13, z, z, GELAP)                         # nama mangsa yang selalu dibaca
        if bersih:
            v.box(8, 30, 13, 13, 2, 2, EMAS_D)                           # baris paling bawah: dua nama penambang
            v.box(8, 9, 13, 13, 3, 3, EMAS_D)
        else:
            v.box(4, 35, 13, 13, 0, 3, LUMPUR)                           # lumpur menutup baris bawah
            v.put((v.a[..., 3] > 0) & (v.y == 13) & (v.z <= 3) & ((v.x * 3 + v.z) % 5 == 0), LUMPUR_D)
        v.save(name, tona=2)


def tambat(Vol):
    v = Vol(10, 10, 16)
    v.cyl(4.5, 4.5, 2.2, 0, 15, KAYU_D)
    v.cyl(4.5, 4.5, 2.6, 15, 15, KAYU)
    for z in (9, 11):
        v.cyl(4.5, 4.5, 2.8, z, z, GADING)                               # tali putih dililit
    v.box(6, 9, 4, 5, 10, 10, GADING)                                    # hujung tali ke haluan
    v.save("tambat", tona=2)


def tiang_jeti(Vol):
    v = Vol(8, 8, 14)
    v.cyl(3.5, 3.5, 2.4, 0, 13, KAYU_D)
    v.cyl(3.5, 3.5, 2.6, 0, 1, LUMPUR_D)
    v.cyl(3.5, 3.5, 2.4, 13, 13, KAYU)
    v.save("tiang_jeti", tona=2)


# ---- prop gua ----

def palang_gua(Vol):
    for n in range(4):
        v = Vol(16, 10, 26)
        v.box(1, 14, 2, 8, 0, 3, BATU_D)                                 # tapak batu
        for x in (2, 12):
            v.box(x, x + 1, 4, 6, 3, 22, KAYU_D)                         # rel tuil
        z = 4 + n * 5
        v.box(1, 14, 3, 7, z, z + 2, KAYU)                               # palang naik satu takuk setiap E
        v.box(6, 9, 7, 8, z, z + 2, KAYU_L)                              # pemegang
        for k in range(4):                                               # takuk pada rel
            v.box(14, 14, 5, 5, 5 + k * 5, 5 + k * 5, GADING if k <= n else BATU)
        v.save(f"palang_gua{n}", tona=2)


def batu_takuk(Vol):
    for n in (1, 2, 3):
        v = Vol(16, 6, 24)
        rr(v, 7.5, 3, 7, 2.6, 0, 22, BATU, 2.4)                          # papak batu berlumut
        on = v.a[..., 3] > 0
        v.put(on & (v.z <= 4) & ((v.x + v.z) % 3 == 0), LUMUT)
        for k in range(n):                                               # takuk timbul putih: tanda pasang
            v.box(4, 11, 5, 5, 6 + k * 5, 7 + k * 5, BATU_L)
            v.box(3, 3, 5, 5, 6 + k * 5, 7 + k * 5, GADING)
        v.box(1, 14, 5, 5, 6 + n * 5 + 2, 6 + n * 5 + 2, GUA_L)          # garis air lama di atas takuk teratas
        v.save(f"batu_takuk{n}", tona=2)


def batu_lumut(Vol):
    v = Vol(16, 14, 8)
    rr(v, 7.5, 6.5, 7, 6, 0, 4, BATU_D, 2.4)
    rr(v, 6.5, 6, 5, 4.5, 5, 6, BATU, 2.4)
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= 4) & ((v.x * 2 + v.y) % 5 < 2), LUMUT)
    v.save("batu_lumut", tona=2)


def jeriji(Vol):
    for name, buka in (("jeriji", False), ("jeriji_buka", True)):
        v = Vol(48, 8, 28)
        for x in (0, 44):
            v.box(x, x + 3, 1, 6, 0, 27, BATU_D)                         # bingkai batu
        v.box(0, 47, 1, 6, 24, 27, BATU)
        z0 = 14 if buka else 0
        for x in range(5, 43, 4):
            v.box(x, x + 1, 3, 4, z0, 23, BATU_D if buka else (101, 94, 100))   # jeriji besi
        v.box(4, 43, 3, 4, z0 + 4, z0 + 5, BATU)
        if buka:
            v.box(4, 43, 2, 5, 0, 1, GUA)                                # air mengalir di bawah
            v.box(4, 43, 6, 7, 0, 0, GUA_L)
        v.save(name, tona=2)


def pintu_bukit(Vol):
    v = Vol(40, 8, 28)
    for x in (0, 36):
        v.box(x, x + 3, 1, 6, 0, 27, BATU_D)
    v.box(0, 39, 1, 6, 24, 27, BATU)
    v.box(4, 35, 3, 4, 0, 23, KAYU_D)                                    # pintu kayu tertutup ke bukit
    v.put((v.a[..., 3] > 0) & (v.y >= 3) & (v.y <= 4) & (v.x > 3) & (v.x < 36) & (v.x % 5 == 0), GELAP)
    v.box(4, 35, 4, 5, 11, 12, BATU_D)                                   # palang besi
    v.save("pintu_bukit", tona=2)


def peti_bekal(Vol):
    v = Vol(18, 14, 14)
    v.box(1, 16, 2, 12, 0, 8, KAYU)
    v.box(1, 16, 2, 12, 0, 0, KAYU_D)
    v.box(1, 16, 2, 12, 8, 9, KAYU_L)                                    # penutup
    v.box(3, 9, 12, 13, 3, 7, GADING)                                    # kertas harga ditulis Din
    for z in (4, 6):
        v.box(4, 8, 13, 13, z, z, NILA)
    v.box(11, 14, 12, 13, 2, 5, BATU_D)                                  # tabung duit
    v.box(12, 13, 13, 13, 5, 5, GELAP)
    v.box(4, 7, 5, 8, 10, 11, (176, 214, 74))                            # bungkus daun di atas
    v.box(10, 13, 5, 8, 10, 12, BULUH)
    v.save("peti_bekal", tona=2)


if __name__ == "__main__":
    ms.META.clear()
    ms.LATE = True
    din(ms.Vol)
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash"):
        ketam(ms.Vol, "ketam_gua" + ("" if p == "idle" else "_" + p), p)
    for f in (belut_badan, belut_kepala, pondok_tambang, daftar, dulang, loceng, buritan, tambat, tiang_jeti,
              palang_gua, batu_takuk, batu_lumut, jeriji, pintu_bukit, peti_bekal):
        f(ms.Vol)
    (ms.OUT / "bab5.json").write_text(json.dumps(ms.META, indent=1))
    print(len(ms.META), "jalur bab 5 siap")
