"""Aset AD01 Kampung hidup: dua gerai, wakaf, Kak Yam, Abang Dinan, Pak Man, Amat, Ina, Oyen, Bintik, Putih.

Dipanggil oleh make_sprites.py. Warna asas sahaja; js/stacks.js memilih tona ikut cahaya dunia.
Semua watak menghadap +y. Satu unit = satu voxel = satu unit dunia.
"""
import numpy as np
from ad01 import (rr, orang, KAYU, KAYU_D, KAYU_L, KULIT, KULIT_D, GADING, MANGGIS, KASUT, HITAM, GELAP, JANGGUT,
                  DAUN, DAUN_D, EMAS, EMAS_D, BATU, BATU_D, BATU_L, BULUH, BULUH_D, NILA)

UNGU, UNGU_L = (196, 150, 214), (232, 210, 236)       # tudung ungu muda, lis krim
KRIM = (250, 236, 206)
HIJAU_B = (40, 132, 128)                              # baju Melayu hijau kebiruan
KUNYIT, KUNYIT_D = (238, 176, 48), (190, 120, 30)
PELIKAT, PELIKAT_D = (82, 104, 74), (46, 60, 44)
BIRU_K = (128, 150, 176)                              # baju biru kelabu
COKLAT = (120, 80, 52)
UNGU_I = (150, 84, 170)                               # baju Ina
JINGGA, PUTIH, PERANG, MERAH = (232, 138, 48), (244, 240, 230), (160, 96, 52), (210, 52, 48)
KANVAS_U, KANVAS_H = (176, 108, 196), (98, 150, 60)
NIPAH, NIPAH_D = (176, 120, 40), (124, 80, 28)
PANDAN, PINK, GULA = (96, 176, 72), (240, 140, 170), (120, 70, 40)
PERIUK, PERIUK_L, WAP = (150, 156, 166), (206, 212, 220), (236, 240, 244)


def on(v):
    return v.a[..., 3] > 0


def buang(v, mask):
    v.a[mask] = 0


# ---- penutup kepala ----
def tudung_ungu(v, X, Y, h):
    """Tudung ungu muda berlis krim, labuh ke bahu."""
    kulit = on(v) & (abs(v.x - X) <= 4.6) & (v.y > Y + 1.5) & (v.z >= h + 1) & (v.z <= h + 5)
    simpan = v.a[kulit].copy()
    rr(v, X, Y - .4, 6.8, 5.7, h, h + 7, UNGU, 2.6)
    rr(v, X, Y - .6, 5.6, 4.6, h + 8, h + 8, UNGU, 2.4)
    rr(v, X, Y - .6, 3.6, 3, h + 9, h + 9, UNGU, 2)
    v.a[(abs(v.x - X) <= 4.6) & (v.y > Y + 1.5) & (v.z >= h + 1) & (v.z <= h + 5)] = 0
    v.a[kulit] = simpan
    for i, (a, b) in enumerate(((7.2, 5.2), (7.4, 5.3), (7, 5), (5.8, 4.6))):
        rr(v, X, Y, a, b, h - 1 - i, h - 1 - i, UNGU, 2.4)
    k = on(v) & (v.a[..., :3] == UNGU).all(-1)
    v.put(k & (v.y > Y + 1) & (abs(v.x - X) > 4.4) & (abs(v.x - X) < 5.6) & (v.z >= h + 1) & (v.z <= h + 5), UNGU_L)  # lis keliling muka
    v.put(k & (v.z == h - 4), UNGU_L)  # lis bawah


def semutar(v, X, Y, h):
    """Semutar kunyit bersimpul rendah di sisi."""
    RAMBUT = (52, 40, 40)
    m = on(v)
    v.put(m & (v.y < Y - 1.5) & (v.z >= h) & (v.z <= h + 5), RAMBUT)
    rr(v, X, Y - .5, 6.4, 5.2, h + 6, h + 8, KUNYIT, 3)
    rr(v, X, Y - .7, 4.6, 3.8, h + 9, h + 9, KUNYIT, 2.6)
    v.put(on(v) & (v.z == h + 6) & ((v.x + v.y) % 4 == 0) & (v.a[..., :3] == KUNYIT).all(-1), KUNYIT_D)  # lilitan
    rr(v, X + 6.6, Y - 2, 1.6, 1.6, h + 4, h + 7, KUNYIT_D, 2)  # simpul rendah di sisi
    rr(v, X + 7.4, Y - 3.2, 1, 1, h + 3, h + 4, KUNYIT, 2)
    m = on(v)
    v.put(m & (v.y > Y + 3) & (v.z == h + 1) & (abs(v.x - X) < 3) & (abs(v.x - X) > .6), HITAM)  # misai dua kelompok


def kupiah(v, X, Y, h):
    """Kupiah putih dan janggut pendek putih."""
    RAMBUT = (150, 144, 140)
    m = on(v)
    v.put(m & (v.y < Y - 1.5) & (v.z >= h + 2) & (v.z <= h + 6), RAMBUT)
    rr(v, X, Y - .3, 6.1, 4.9, h + 7, h + 9, PUTIH, 3)
    v.put(on(v) & (v.z == h + 7) & ((v.x + v.y) % 3 == 0) & (v.a[..., :3] == PUTIH).all(-1), (214, 210, 204))  # sulam kecil
    rr(v, X, Y + 1.3, 4.6, 4.4, h - 1, h, JANGGUT, 3)
    m = on(v)
    v.put(m & (v.y > Y + 2) & (v.z == h + 1) & (abs(v.x - X) < 3.6), JANGGUT)


def songkok_hitam(v, X, Y, h):
    m = on(v)
    v.put(m & (v.y < Y - 1.5) & (v.z >= h + 1) & (v.z <= h + 5), HITAM)
    rr(v, X, Y - .4, 4.4, 3.7, h + 5, h + 7, HITAM, 3)


def ikat(v, X, Y, h):
    """Rambut Ina berikat dengan reben ungu."""
    RAMBUT = (52, 36, 36)
    m = on(v)
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 6), RAMBUT)
    v.put(m & (abs(v.x - X) > 3.6) & (v.y < Y + 1.5) & (v.z >= h + 2) & (v.z <= h + 6), RAMBUT)
    rr(v, X, Y - .2, 4.9, 4.2, h + 5, h + 7, RAMBUT, 3)
    rr(v, X, Y - 5.2, 1.6, 1.6, h + 4, h + 6, UNGU_I, 2)  # reben
    rr(v, X, Y - 6.2, 1.4, 1.4, h - 1, h + 4, RAMBUT, 2)  # ekor kuda


# ---- penjual ----
def yam(Vol):
    def kepala(lipat):
        def f(v, X, Y, h):
            tudung_ungu(v, X, Y, h)
            m = on(v)
            v.put(m & (v.y > Y + 1.8) & (abs(v.x - X) < 3.6) & (v.z >= 2) & (v.z <= 11), GADING)  # apron gading
            if lipat:  # tangan rapat di depan melipat daun
                rr(v, X, Y + 4.2, 2.4, 1.3, 7, 8, KULIT, 2)
                v.box(X - 2, X + 2, Y + 5, Y + 6, 8, 8, DAUN)
            else:  # angkat dulang kuih ke depan
                buang(v, (abs(v.x - X) > 4.9) & (v.z >= 5) & (v.z <= 11))
                for s in (-1, 1):
                    v.box(X + s * 4.6 - .6, X + s * 4.6 + .6, Y - 1, Y + 4, 11, 12, MANGGIS)
                    v.box(X + s * 4.6 - .6, X + s * 4.6 + .6, Y + 4, Y + 6, 12, 12, KULIT)
                v.box(X - 5, X + 5, Y + 6, Y + 10, 12, 12, KAYU_L)
                for i, c in enumerate((PANDAN, PINK, PANDAN, PINK)):
                    v.box(X - 4 + i * 2.2, X - 3 + i * 2.2, Y + 7, Y + 9, 13, 13, c)
        return f
    orang(Vol, "yam", MANGGIS, MANGGIS, MANGGIS, kepala(True), labuh=True)
    orang(Vol, "yam1", MANGGIS, MANGGIS, MANGGIS, kepala(False), labuh=True)


def dinan(Vol):
    def kepala(tudung):
        def f(v, X, Y, h):
            semutar(v, X, Y, h)
            m = on(v)
            lengan = m & (abs(v.x - X) > 4.9) & (v.z >= 5) & (v.z <= 9)
            v.put(lengan & (v.z <= 8), KULIT)  # lengan bersingsing
            v.put(lengan & (v.z == 9), (120, 190, 184))
            if tudung:  # buka penutup periuk sebentar
                buang(v, (v.x - X > 4.9) & (v.z >= 5) & (v.z <= 11))
                v.box(X + 5, X + 6, Y - 1, Y + 3, 11, 12, HIJAU_B)
                v.box(X + 5, X + 6, Y + 3, Y + 5, 12, 14, KULIT)
                rr(v, X + 6, Y + 6, 3, 2.4, 15, 15, PERIUK_L, 2)
                v.box(X + 6, X + 6, Y + 6, Y + 6, 16, 16, HITAM)
        return f
    corak, sampin, seluar = (176, 112, 36), (226, 178, 70), (30, 96, 96)  # sampin kotak kunyit
    orang(Vol, "dinan", HIJAU_B, seluar, sampin, kepala(False), corak=corak)
    orang(Vol, "dinan1", HIJAU_B, seluar, sampin, kepala(True), corak=corak)


# ---- Pak Man duduk di bibir wakaf ----
def pak_man(Vol):
    for name, ayun in (("pakman", 0), ("pakman1", 1)):
        v = Vol(24, 34, 30)
        X, Y = 11.5, 13.5  # pinggul di belakang titik tapak (di atas bangku)
        for s in (-1, 1):
            a = ayun if s > 0 else 0
            rr(v, X + s * 2.4, Y + 4.5, 1.9, 4.2, 4, 6, PELIKAT, 2.6)  # peha
            for z in range(0, 5):  # betis tergantung, sebelah diayun ke depan
                rr(v, X + s * 2.4, Y + 8 + a * (4 - z) * .6, 1.6, 1.4, z, z, KULIT if z > 0 else KASUT, 2)
        rr(v, X, Y, 5, 3.6, 4, 7, PELIKAT, 3)
        v.put(on(v) & (v.a[..., :3] == PELIKAT).all(-1) & (((v.x // 2) + (v.y // 2)) % 2 == 0), PELIKAT_D)  # kotak pelikat
        rr(v, X, Y, 4.6, 3.3, 8, 12, BIRU_K, 3)
        v.box(X, X + 1, Y + 3, Y + 3, 9, 11, PUTIH)  # butang
        for s in (-1, 1):  # tangan di atas lutut
            rr(v, X + s * 5.6, Y + .5, 1.5, 2, 7, 11, BIRU_K, 2)
            v.box(X + s * 4.4 - .6, X + s * 4.4 + .6, Y + 3, Y + 6, 6, 7, KULIT)
        h = 12
        rr(v, X, Y, 6, 4.8, h, h + 7, KULIT, 3)
        for s in (-1, 1):
            rr(v, X + s * 6.2, Y - .5, 1.1, 1.5, h + 2, h + 3, KULIT, 2)
        m = on(v)
        for x0 in (8, 14):
            v.put(m & (v.x >= x0) & (v.x <= x0 + 1) & (v.z >= h + 3) & (v.z <= h + 4) & (v.y > Y + 2), GELAP)
        kupiah(v, X, Y, h)
        v.save(name, tona=1)


# ---- kanak-kanak (sekitar 0.68 tinggi Pewaris) ----
def budak(v, X, Y, baju, bawah, kepala, duduk=False, tangan=None):
    if duduk:  # bersimpuh: kain krim terlipat di bawah badan
        rr(v, X, Y + 1, 4.6, 4.4, 0, 2, bawah, 3)
        rr(v, X, Y - 1.5, 2.6, 2, 0, 0, KULIT, 2)  # tumit
        z0 = 3
    else:
        for s in (-1, 1):
            rr(v, X + s * 1.8, Y + .4, 1.5, 2.1, 0, 0, KASUT, 2)
            rr(v, X + s * 1.8, Y, 1.5, 1.6, 1, 3, bawah, 2)
        z0 = 4
    rr(v, X, Y, 3.7, 2.8, z0, z0 + 4, baju, 3)
    v.box(X, X + 1, Y + 2.6, Y + 2.6, z0 + 2, z0 + 3, KUNYIT_D if baju == KUNYIT else (110, 56, 130))
    for s in (-1, 1):
        if tangan and s > 0:
            continue
        rr(v, X + s * 4.4, Y, 1.2, 1.6, z0 + 1, z0 + 4, baju, 2)
        rr(v, X + s * 4.4, Y + .2, 1.2, 1.4, z0, z0, KULIT, 2)
    if tangan:
        tangan(v, X, Y, z0)
    h = z0 + 5
    rr(v, X, Y, 4.6, 3.9, h, h + 5, KULIT, 3)
    rr(v, X, Y, 3.8, 3.2, h + 6, h + 6, KULIT, 3)
    m = on(v)
    for x0 in (X - 2.5, X + 1.5):
        v.put(m & (v.x >= x0) & (v.x <= x0 + 1) & (v.z >= h + 2) & (v.z <= h + 3) & (v.y > Y + 2), GELAP)
    kepala(v, X, Y, h)


def amat(Vol):
    def tarik(v, X, Y, z0):  # tangan kanan ke depan menarik tali gasing
        v.box(X + 3.6, X + 4.6, Y, Y + 5, z0 + 3, z0 + 4, KUNYIT)
        v.box(X + 3.6, X + 4.6, Y + 5, Y + 6, z0 + 3, z0 + 3, KULIT)
        for i in range(6):
            v.box(X + 4, X + 4, Y + 6 + i, Y + 6 + i, max(0, z0 + 2 - i), max(0, z0 + 2 - i), KAYU_L)
    for name, t in (("amat", None), ("amat1", tarik)):
        v = Vol(18, 24, 21)
        budak(v, 8.5, 10.5, KUNYIT, COKLAT, songkok_hitam, tangan=t)
        v.save(name, tona=1)


def ina(Vol):
    def lambung(v, X, Y, z0):  # tangan kanan terangkat melambung uncang
        v.box(X + 3.6, X + 4.6, Y, Y + 2, z0 + 3, z0 + 8, UNGU_I)
        v.box(X + 3.6, X + 4.6, Y + 2, Y + 3, z0 + 8, z0 + 9, KULIT)
    for name, t in (("ina", None), ("ina1", lambung)):
        v = Vol(18, 24, 18)
        budak(v, 8.5, 11.5, UNGU_I, KRIM, ikat, duduk=True, tangan=t)
        v.save(name, tona=1)


# ---- haiwan jinak (0.25 hingga 0.48 tinggi Pewaris) ----
def oyen(Vol):
    for name, k in (("oyen", 0), ("oyen1", 1), ("oyen2", 2)):
        v = Vol(14, 18, 13)
        X, Y = 6.5, 8.5
        rr(v, X, Y - 1, 3.4, 3.6, 0, 4, JINGGA, 2.4)  # punggung duduk
        rr(v, X, Y + 1.2, 2.4, 2, 3, 7, JINGGA, 2.4)  # dada
        v.put(on(v) & (v.y > Y + 1.8) & (v.z >= 2) & (v.z <= 7) & (abs(v.x - X) < 1.8), PUTIH)  # dada putih
        for s in (-1, 1):  # kaki depan
            if k == 1 and s > 0:
                continue
            v.box(X + s * 1.3 - .5, X + s * 1.3 + .5, Y + 2.4, Y + 3.2, 0, 3, PUTIH)
        rr(v, X, Y + 1.6, 2.8, 2.5, 7, 10, JINGGA, 2.4)  # kepala
        for s in (-1, 1):
            v.box(X + s * 1.8 - .5, X + s * 1.8 + .5, Y + 1, Y + 1.8, 11, 12, JINGGA)  # telinga
        m = on(v)
        v.put(m & (v.y > Y + 3.4) & (v.z == 9) & (abs(abs(v.x - X) - 1.2) < .6), GELAP)  # mata
        v.put(m & (v.y > Y + 3.4) & (v.z == 8) & (abs(v.x - X) < .6), PINK)
        if k == 1:  # basuh muka: kaki diangkat ke pipi
            v.box(X + 1.4, X + 2.4, Y + 3, Y + 4, 5, 8, PUTIH)
        # ekor lentik dari belakang
        tail = [(X + 2.6, Y - 3.6, 1), (X + 3.2, Y - 4.4, 2), (X + 3.4, Y - 4.8, 3), (X + 3.2, Y - 4.6, 4), (X + 2.6, Y - 4.2, 5)]
        if k == 2:
            tail = [(X + 2.6, Y - 3.6, 1), (X + 3.6, Y - 4, 2), (X + 4.6, Y - 3.6, 3), (X + 5.2, Y - 2.8, 4), (X + 5.4, Y - 2, 5)]
        for x, y, z in tail:
            v.box(x - .5, x + .5, y - .5, y + .5, z, z, JINGGA if z < 5 else PUTIH)
        v.save(name, tona=1)


def bintik(Vol):
    for name, patuk in (("bintik", 0), ("bintik1", 1)):
        v = Vol(14, 18, 12)
        X, Y = 6.5, 8.5
        for s in (-1, 1):
            v.box(X + s * 1.2 - .4, X + s * 1.2 + .4, Y, Y, 0, 2, EMAS)
        BULU, SAYAP = (184, 108, 56), (120, 64, 36)
        rr(v, X, Y - .8, 3, 3.8, 2, 6, BULU, 2.2)  # badan
        rr(v, X, Y - 4, 1.3, 1.4, 6, 9, SAYAP, 2)  # ekor tegak
        v.put(on(v) & (abs(v.x - X) > 2) & (v.z >= 3) & (v.z <= 5) & (v.y < Y + 1), SAYAP)  # sayap
        hy, hz = (Y + 4, 2) if patuk else (Y + 2.6, 6)
        rr(v, X, hy, 1.7, 1.7, hz, hz + 3, BULU, 2)  # kepala
        v.box(X - .5, X + .5, hy + 1.6, hy + 2.8, hz + 1, hz + 1, EMAS)  # paruh
        v.box(X - .5, X + .5, hy - 1, hy + 1, hz + 4, hz + 5, MERAH)  # jambul kecil
        v.box(X - .5, X + .5, hy + 1.4, hy + 1.8, hz, hz, MERAH)  # pial
        m = on(v)
        v.put(m & (abs(abs(v.x - X) - 1.4) < .6) & (v.z == hz + 2) & (v.y > hy), GELAP)
        v.save(name, tona=1)


def putih(Vol):
    HITAM_K = (40, 36, 40)
    for name, k in (("putih", 0), ("putih1", 1)):
        v = Vol(14, 24, 16)
        X, Y = 6.5, 11
        for sx in (-1, 1):
            for sy in (-1, 1):
                v.box(X + sx * 1.8 - .5, X + sx * 1.8 + .5, Y + sy * 4 - .5, Y + sy * 4 + .5, 0, 0, HITAM_K)
                v.box(X + sx * 1.8 - .5, X + sx * 1.8 + .5, Y + sy * 4 - .5, Y + sy * 4 + .5, 1, 5, PUTIH)
        rr(v, X, Y, 3.2, 6, 5, 9, PUTIH, 2.6)  # badan
        v.box(X - .5, X + .5, Y - 6.8, Y - 6, 8, 10, PUTIH)  # ekor pendek
        hy, hz = (Y + 6.6, 9) if k == 0 else (Y + 6.8, 8)
        rr(v, X, hy, 1.9, 2.6, hz, hz + 4, PUTIH, 2.2)  # kepala
        v.box(X - .6, X + .6, hy + 1.6, hy + 2.2, hz - 1, hz - 1, PUTIH)  # janggut
        for s in (-1, 1):
            ez = hz + 3 if (k == 1 and s > 0) else hz + 2
            v.box(X + s * 2.6 - .6, X + s * 2.6 + .6, hy - .8, hy + .4, ez, ez + 1, HITAM_K)  # telinga hitam
            v.box(X + s * 1 - .4, X + s * 1 + .4, hy - 1, hy - .4, hz + 5, hz + 6, BATU_L)  # tanduk pendek
        m = on(v)
        v.put(m & (abs(abs(v.x - X) - 1.1) < .5) & (v.z == hz + 3) & (v.y > hy), GELAP)
        v.save(name, tona=1)


# ---- gerai: meja (tapak) dan kanopi berasingan supaya kanopi sahaja dipudarkan ----
GW, GL, GH = 26, 16, 27


def meja(v, kain, garis):
    X0, X1, Y0, Y1 = 3, 22, 3, 12  # meja 20 x 10
    for x in (X0, X1):  # dua tiang belakang sahaja
        v.box(x, x + 1, Y0, Y0 + 1, 0, 24, KAYU)
    for x in (X0, X1):  # kaki depan pendek
        v.box(x, x + 1, Y1 - 1, Y1, 0, 8, KAYU_D)
    v.box(X0, X1 + 1, Y0, Y1, 9, 9, KAYU)
    v.box(X0, X1 + 1, Y0, Y1, 10, 10, KAYU_L)
    v.box(X0 + 1, X1, Y1, Y1 + 1, 5, 10, kain)  # kain depan
    v.put((v.y >= Y1) & (v.y <= Y1 + 1) & (v.z == 6) & (v.x > X0) & (v.x < X1 + 1), garis)
    v.box(X0 + 1, X1, Y0 + 2, Y0 + 2, 1, 1, KAYU_D)  # palang bawah


def gerai_kuih(Vol):
    v = Vol(GW, GL, GH)
    meja(v, KRIM, KANVAS_U)
    # dulang: ketayap hijau bergulung, lapis merah jambu, onde bulat; bungkus daun di sudut
    v.box(5, 11, 5, 10, 11, 11, BULUH)
    for i in range(3):
        v.box(5 + i * 2, 6 + i * 2, 6, 9, 12, 13, PANDAN)
        v.box(5 + i * 2, 6 + i * 2, 7, 8, 13, 13, KRIM)
    v.box(13, 19, 5, 10, 11, 11, BULUH)
    for i in range(3):
        v.box(14 + i * 2, 15 + i * 2, 6, 9, 12, 12, PINK)
        v.box(14 + i * 2, 15 + i * 2, 6, 9, 13, 13, (250, 200, 214))
        v.box(14 + i * 2, 15 + i * 2, 6, 9, 14, 14, PINK)
    for x, y in ((8, 3.6), (11, 3.6), (14, 3.6)):  # onde bulat di belakang
        rr(v, x, y + .6, 1.2, 1.2, 11, 12, PANDAN, 2)
    for x in (20, 21):  # bekal berbungkus daun
        v.box(x, x, 9, 11, 11, 12, DAUN_D)
    v.save("gerai_kuih", tona=2)


def gerai_nasi(Vol):
    for f, name in enumerate(("gerai_nasi", "gerai_nasi1")):
        v = Vol(GW, GL, GH)
        meja(v, KRIM, KANVAS_H)
        rr(v, 8.5, 7.5, 3.4, 3.2, 11, 16, PERIUK, 2.6)  # periuk kelabu
        rr(v, 8.5, 7.5, 3, 2.8, 17, 17, PERIUK_L, 2.4)
        v.box(8, 9, 7, 8, 18, 18, HITAM)
        for x, y, z in (((8, 7, 20), (10, 8, 22)), ((9, 8, 19), (7, 7, 21), (9, 7, 23)))[f]:  # wap dua bingkai
            v.box(x, x + 1, y, y, z, z + 1, WAP)
        for i, x in enumerate((14, 17, 20)):  # tiga bungkus daun segi tiga
            for z in range(3):
                w = 1.6 - z * .55
                v.box(x - w, x + w, 6 + z * .3, 9 - z * .3, 11 + z, 11 + z, DAUN if z < 2 else DAUN_D)
        rr(v, 14, 11, 1.4, 1, 11, 11, MERAH, 2)  # sambal di tepi
        v.save(name, tona=2)


def kanopi(Vol, name, warna):
    v = Vol(GW, GL, GH)
    for z in range(21, 27):  # bumbung condong ke depan, sekitar 24 x 14
        y0 = 1 + (26 - z) * 0
        yd = (z - 21) * 1.2
        v.put((v.x >= 1) & (v.x <= 24) & (v.y >= 1 + yd * .5) & (v.y <= 14 - yd) & (v.z == z),
              warna if True else KRIM)
    m = on(v)
    v.put(m & (((v.x - 1) // 3) % 2 == 1), KRIM)  # jalur kanvas
    for x in range(1, 25):  # jumbai depan berombak
        d = 1 + (x % 3 == 1)
        c = KRIM if ((x - 1) // 3) % 2 else warna
        v.box(x, x, 14, 14, 21 - d, 20, c)
    v.save(name, tona=2)


def gerai(Vol):
    gerai_kuih(Vol)
    gerai_nasi(Vol)
    kanopi(Vol, "gerai_kuih_atap", KANVAS_U)
    kanopi(Vol, "gerai_nasi_atap", KANVAS_H)


# ---- wakaf: empat tiang, atap nipah kunyit gelap, bangku tinggi 5, tapak 24 x 14 ----
def wakaf(Vol):
    v = Vol(30, 20, 31)
    X0, X1, Y0, Y1 = 3, 26, 3, 16
    v.box(X0, X1, Y0, Y1, 4, 4, KAYU)  # lantai bangku
    v.box(X0, X1, Y0, Y1, 5, 5, KAYU_L)
    v.put((v.z == 5) & (v.x % 3 == 0) & (v.x >= X0) & (v.x <= X1) & (v.y >= Y0) & (v.y <= Y1), KAYU)  # bilah papan
    for x in (X0, X1 - 1):
        for y in (Y0, Y1 - 1):
            v.box(x, x + 1, y, y + 1, 0, 21, KAYU_D)  # tiang
            v.box(x, x + 1, y, y + 1, 0, 0, BATU)  # alas batu
    v.box(X0, X1, Y0, Y0, 6, 9, KAYU)  # sandaran belakang
    v.box(X0, X1, Y0, Y0, 8, 8, KAYU_L)
    for z in range(21, 31):  # atap limas nipah
        k = (z - 21) * 1.3
        v.put((v.x >= 0 + k) & (v.x <= 29 - k) & (v.y >= 0 + k * .7) & (v.y <= 19 - k * .7) & (v.z == z), NIPAH)
    m = on(v) & (v.z >= 21)
    v.put(m & ((v.z + (v.x // 2)) % 3 == 0), NIPAH_D)  # lapis nipah
    v.save("wakaf", tona=2)


def hiasan(Vol):
    v = Vol(6, 6, 6)  # gasing tegak
    for z in range(6):
        r = (0.6, 1.6, 2.4, 2.4, 1.4, 0.6)[z]
        v.cyl(2.5, 2.5, r, z, z, KAYU_L if z in (2, 3) else KAYU)
    v.put(on(v) & (v.z == 3) & (v.x % 2 == 0), MERAH)
    v.save("gasing", tona=2)
    v = Vol(8, 6, 4)  # gasing tumbang, senget
    for x in range(6):
        r = (0.6, 1.4, 2.2, 2.2, 1.4, 0.6)[x]
        v.put((abs(v.x - 1 - x) < .5) & (np.hypot(v.y - 2.5, v.z - 1.6) <= r), KAYU_L if x in (2, 3) else KAYU)
    v.save("gasing_senget", tona=2)
    v = Vol(12, 10, 2)  # tikar kecil dan batu seremban
    v.box(0, 11, 0, 9, 0, 0, BULUH)
    v.put((v.z == 0) & ((v.x + v.y) % 4 == 0), BULUH_D)
    for (x, y, c) in ((3, 3, DAUN), (6, 5, PUTIH), (8, 2, PINK), (4, 7, KUNYIT)):
        v.box(x, x + 1, y, y + 1, 1, 1, c)
    v.save("tikar", tona=2)
    v = Vol(3, 3, 2)  # uncang batu seremban
    v.box(0, 2, 0, 2, 0, 1, (214, 74, 90))
    v.save("uncang", tona=2)


def semua(Vol):
    gerai(Vol)
    wakaf(Vol)
    hiasan(Vol)
    yam(Vol)
    dinan(Vol)
    pak_man(Vol)
    amat(Vol)
    ina(Vol)
    oyen(Vol)
    bintik(Vol)
    putih(Vol)
