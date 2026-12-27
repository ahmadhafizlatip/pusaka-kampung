"""Aset Bab 3 (Bendang Tiga Parit dan Jelapang) dalam gaya AD01: warna asas rata, tona dipilih semasa dibakar.

Guna: python tools/make_bab3.py
Fail berasingan daripada make_sprites.py (seperti make_bab12.py). Menulis PNG ke assets/sprites/ dan senarai
sendiri assets/sprites/bab3.json (dimuat oleh js/stacks.js). Semua jalur `late`: dibakar perlahan-lahan semasa main,
jadi muat awal Kampung tidak bertambah. Paksi: x = kanan, y = depan (+y), z = atas. Bahagian nipis >= 2 px.
Warna baharu (kain kuning pudar, guni, bulu tikus) ada tiga tona dalam TONA (js/stacks.js).
"""
import json

import numpy as np

import make_sprites as ms
from ad01 import (AIR, BATU, BATU_D, BIRU, BULUH, BULUH_D, DAUN, DAUN_D, EMAS, EMAS_D, GADING, GELAP, HITAM, KAYU,
                  KAYU_D, KAYU_L, KULIT, KULIT_D, MANGGIS, NILA, orang, rr, tudung)
from ad01_liar import lengkung, tiub

KUNING = (216, 188, 114)  # kain kepala kuning pudar: bayang a3864a, terang f2dc9c
KUNING_D = (163, 134, 74)
GUNI = (201, 173, 127)    # guni: bayang 8f7553, terang e8d4a8
GUNI_D = (143, 117, 83)
TIKUS = (140, 110, 82)    # bulu tikus padi: bayang 5a4636, terang b89a78
TIKUS_D = (90, 70, 54)
LUBANG = (36, 28, 34)


# ---- Salmah: baju nila, kain kepala kuning pudar, dacing di tangan ----

def dacing(angkat):
    def f(v, X, Y, h):
        z = h + 1 if angkat else 8          # angkat: separas bahu, muka kekal nampak
        x = X + 6
        if angkat:  # lengan bawah naik ke batang dacing
            v.box(x - 1, x, Y, Y + 1, 7, z, KULIT)
        v.box(x - 1, x, Y + 1, Y + 9, z, z, KAYU_L)              # batang
        v.box(x - 1, x, Y + 2, Y + 3, z - 2, z - 1, BATU)        # batu timbang dekat tangan
        v.box(x - 1, x, Y + 8, Y + 8, z - 3, z - 1, GADING)      # tali
        v.box(x - 2, x + 1, Y + 7, Y + 9, z - 4, z - 4, EMAS)    # piring
    return f


def salmah(Vol):
    kain = lambda v, X, Y, h: tudung(v, X, Y, h, KUNING, KUNING_D)
    for name, up in (("salmah", False), ("salmah_angkat", True)):
        orang(Vol, name, NILA, BIRU, NILA, kain, labuh=True, pendek=(10,), alat=dacing(up))


# ---- Tikus padi · 12×20×12 · jejari 5: telinga bulat, ekor tegak ----

def tikus(Vol, name, pose="idle"):
    v = Vol(12, 20, 12)
    X = 5.5
    lo = {"warn": 1, "squash": 2}.get(pose, 0)
    lunge = pose == "attack"
    for s in (-1, 1):
        for i, ly in enumerate((7, 12)):
            k = 0
            if pose == "walk0":
                k = 1 if (s > 0) == (i == 1) else -1
            elif pose == "walk1":
                k = -1 if (s > 0) == (i == 1) else 1
            if lunge:
                k = 2 if i else -2
            v.box(X + s * 2 - .5, X + s * 2 + .5, ly + k - .5, ly + k + .5, 0, 1, KULIT_D)
    by = 10.5 if lunge else 9.5
    rr(v, X, by, 3.2, 4.6 + (1 if lunge else 0), 1, 5 - lo // 2, TIKUS, 2.4)
    on = v.a[..., 3] > 0
    v.put(on & (v.z == 1) & (abs(v.x - X) <= 1.5), GADING)  # perut pucat
    hy, hz = (16, 2) if lunge else (15 - lo * .5, 3 - (1 if pose == "squash" else 0))
    rr(v, X, hy, 2.3, 2.4, hz, hz + 3, TIKUS, 2.4)
    v.box(X - .5, X + .5, hy + 2, hy + 2.6, hz + 1, hz + 1, KULIT)  # hidung merah jambu
    for s in (-1, 1):
        v.box(X + s * 1.4 - .5, X + s * 1.4 + .5, hy + 1.5, hy + 1.9, hz + 2, hz + 2, HITAM)  # mata
        ey = hy - (1.5 if pose in ("warn", "attack") else .5)
        rr(v, X + s * 2.4, ey, 1.3, 1, hz + 4, hz + 5, TIKUS, 2)   # telinga bulat
        v.box(X + s * 2.4 - .5, X + s * 2.4 + .5, ey + .6, ey + .9, hz + 4, hz + 4, KULIT)
    # ekor tegak dari pinggul; amaran: kaku lurus ke atas, cicit
    ty = by - 4.6
    if pose in ("warn", "attack"):
        pts = lengkung((X, ty, 3), (X, ty - .5, 7), (X, ty - .8, 11), 16)
    else:
        w = {"walk0": 1, "walk1": -1}.get(pose, 0)
        pts = lengkung((X, ty, 3), (X + w, ty - 2.5, 6), (X + w, ty - 1.5, 10 - lo), 16)
    tiub(v, pts, .8, KULIT_D)
    v.save(name, tona=1)


# ---- Penjaga Sekam · 44×32×40 · jejari 14: badan guni, pinggang tali hitam, galah ----

def penjaga(Vol, name, pose="idle"):
    v = Vol(44, 32, 40)
    X, Y = 21.5, 15.5
    up = 2 if pose == "warn" else 0                      # angkat bahu
    lo = {"squash": 2, "lingkar": 3, "ikatan": 2}.get(pose, 0)
    st = {"walk0": 1, "walk1": -1}.get(pose, 0)
    for s in (-1, 1):  # dua kaki guni pendek
        rr(v, X + s * 4, Y + s * st, 2.6, 2.8, 0, 4, GUNI_D, 2.4)
    rr(v, X, Y, 8.6, 7.2, 3, 15 - lo, GUNI, 2.2)        # guni bawah
    rr(v, X, Y + .5, 7.6, 6.4, 16 - lo + up, 25 - lo + up, GUNI, 2.2)  # guni atas (dada)
    on = v.a[..., 3] > 0
    # tampalan: kain nila dan manggis, dua jahitan gelap
    v.put(on & (abs(v.x - (X - 4)) <= 1.8) & (abs(v.z - 9) <= 1.8) & (v.y > Y + 3), NILA)
    v.put(on & (abs(v.x - (X + 3)) <= 1.6) & (abs(v.z - (20 - lo + up)) <= 1.6) & (v.y > Y + 3), MANGGIS)
    v.put(on & (v.z == 13 - lo) & ((v.x + v.y) % 3 == 0), GUNI_D)
    # pinggang tali hitam: dua lilit
    v.put(on & (v.z >= 15 - lo) & (v.z <= 16 - lo + (1 if up else 0)), HITAM)
    hz = 26 - lo + up
    rr(v, X, Y + 1, 5, 4.6, hz, hz + 6, GUNI, 2.4)       # kepala guni terikat
    v.box(X - .5, X + .5, Y, Y + 1, hz + 7, hz + 9, GUNI_D)  # simpul kepala
    for s in (-1, 1):
        v.box(X + s * 2 - .5, X + s * 2 + .5, Y + 5, Y + 5.6, hz + 2, hz + 3, LUBANG)  # dua lubang mata
    # lengan jerami-guni dan galah
    if pose == "warn":    # galah diangkat ke belakang bahu
        for s in (-1, 1):
            rr(v, X + s * 9, Y, 2, 2, 19 + up, 24 + up, GUNI_D, 2.3)
        v.box(X - 14, X + 14, Y - 4, Y - 3, 27, 28, KAYU)
    elif pose == "attack":  # sapuan: galah melintang jauh ke kanan, separas pinggang
        rr(v, X + 9, Y + 2, 2, 2.4, 14, 19, GUNI_D, 2.3)
        rr(v, X - 9, Y, 2, 2, 15, 20, GUNI_D, 2.3)
        v.box(X + 8, X + 22, Y + 2, Y + 3, 14, 15, KAYU)
        v.box(X - 8, X + 8, Y + 2, Y + 3, 14, 15, KAYU)
    elif pose == "lingkar":  # mencangkung, lengan terbuka, galah di tanah
        for s in (-1, 1):
            rr(v, X + s * 10, Y + 1, 2, 2, 11, 14, GUNI_D, 2.3)
        v.box(X - 16, X + 16, Y + 8, Y + 9, 0, 1, KAYU)
    else:  # biasa, rehat, ikatan: galah menyerong di tangan kanan
        rr(v, X + 9, Y + 1, 2, 2, 13 - lo, 20 - lo, GUNI_D, 2.3)
        rr(v, X - 9, Y, 2, 2, 13 - lo, 20 - lo, GUNI_D, 2.3)
        for i in range(24):
            z = 2 + i * 1.3 if pose != "squash" else 1 + i * .3
            v.box(X + 9, X + 10, Y + 3 + i * .35, Y + 4 + i * .35, z, z + 1, KAYU)
    if pose == "ikatan":  # tali terjulur dari pinggang ke tanah di depan, simpul emas terdedah
        pts = lengkung((X, Y + 7, 15 - lo), (X + 2, Y + 13, 6), (X + 6, Y + 15.5, 1), 30)
        tiub(v, pts, 1, HITAM)
        v.box(X - 1, X + 1, Y + 7, Y + 8, 14 - lo, 16 - lo, EMAS)
    v.save(name, tona=1)


# ---- Prop bendang ----

def roda(Vol):
    """Roda air: satah y-z (ikut arus parit), 8 bilah; tiga bingkai berpusing 15 darjah."""
    for f, name in enumerate(("roda", "roda1", "roda2")):
        v = Vol(6, 34, 30)
        cy, cz = 16.5, 13
        dy, dz = v.y - cy, v.z - cz
        r = np.hypot(dy, dz)
        a = np.arctan2(dz, dy) - f * np.pi / 12
        rim = (r >= 12.4) & (r <= 14.4) & (v.x >= 1) & (v.x <= 4)
        v.put(rim, KAYU)
        v.put((r <= 2.2) & (v.x >= 0) & (v.x <= 5), KAYU_D)                 # hab
        for k in range(8):
            t = k * np.pi / 4
            d = np.abs(np.sin(a - t)) * r
            v.put((d <= .9) & (np.cos(a - t) > 0) & (r <= 13) & (v.x >= 2) & (v.x <= 3), KAYU)   # jejari
            bil = (d <= 1.1) & (np.cos(a - t) > 0) & (r >= 12) & (r <= 16.4) & (v.x >= 0) & (v.x <= 5)
            v.put(bil, KAYU_L)                                               # bilah
        v.put((v.a[..., 3] > 0) & (v.z <= 1), AIR)                          # basah di paras air
        v.save(name, tona=2)


def gandar(Vol):
    """Gandar roda ke tiang timur; simpul diambil daripadanya (prop titik `simpul`)."""
    v = Vol(26, 6, 18)
    v.box(0, 25, 2, 3, 12, 13, KAYU_D)       # gandar
    v.box(21, 24, 1, 4, 0, 14, KAYU)          # tiang penyangga
    v.box(20, 25, 0, 5, 14, 15, KAYU_L)
    v.box(21, 24, 1, 4, 0, 1, BATU)
    v.save("gandar", tona=2)


def simpul(Vol):
    v = Vol(8, 8, 16)
    rr(v, 3.5, 3.5, 2.4, 2.4, 11, 14, BULUH, 2.2)       # gumpal simpul
    v.box(3, 4, 3, 4, 15, 15, BULUH_D)
    pts = lengkung((3.5, 4.5, 11), (4.5, 6, 6), (6, 7, 0), 18)  # hujung tegang menurun ke bawah batas
    tiub(v, pts, .8, BULUH)
    v.save("simpul", tona=2)


def pintu_limpah(Vol):
    """Pintu limpah merentas parit (16 px): dua tiang, palang, papan pintu. Buka: air menerjah di bawah papan."""
    for name, buka in (("pintu_limpah", True), ("pintu_limpah_tutup", False)):
        v = Vol(22, 6, 18)
        for x in (0, 19):
            v.box(x, x + 2, 1, 4, 0, 17, KAYU)
        v.box(0, 21, 1, 4, 16, 17, KAYU_L)
        z0 = 9 if buka else 0
        v.box(3, 18, 2, 3, z0, z0 + 7, KAYU)
        v.box(3, 18, 2, 3, z0 + 7, z0 + 7, KAYU_L)
        v.box(9, 12, 2, 3, z0 + 8, 15, KAYU_D)                 # batang angkat
        v.box(8, 13, 1, 4, 18 - 1, 17, EMAS_D)                 # pemutar
        if buka:
            v.box(3, 18, 0, 5, 0, 3, AIR)
            v.box(5, 16, 0, 5, 4, 4, GADING)                   # buih
        v.save(name, tona=2)


def genangan(Vol):
    v = Vol(40, 28, 1)
    dx, dy = (v.x - 19.5) / 19, (v.y - 13.5) / 13
    n = np.sin(v.x * .5) * .08 + np.cos(v.y * .7) * .08
    v.put(dx ** 2 + dy ** 2 <= .9 + n, AIR)
    v.save("genangan", tona=2)


def takuk(Vol):
    v = Vol(6, 6, 24)
    v.box(1, 4, 1, 4, 0, 23, KAYU)
    v.box(1, 4, 1, 4, 23, 23, KAYU_L)
    for z in (5, 9):
        v.box(1, 4, 4, 4, z, z, KAYU_D)       # takuk bawah
    v.box(1, 4, 1, 4, 14, 15, KAYU_D)          # kesan basah banjir kekal
    v.box(1, 4, 4, 4, 16, 16, EMAS)            # takuk banjir
    v.box(1, 4, 1, 4, 0, 1, AIR)
    v.save("takuk", tona=2)


def buku_timbang(Vol):
    v = Vol(16, 12, 10)
    for x in (2, 12):
        for y in (2, 8):
            v.box(x, x + 1, y, y + 1, 0, 5, KAYU_D)
    v.box(0, 15, 0, 11, 6, 7, KAYU)
    v.box(0, 15, 0, 11, 7, 7, KAYU_L)
    v.box(3, 12, 3, 9, 8, 8, GADING)           # buku terbuka
    v.box(7, 8, 3, 9, 8, 8, GUNI_D)            # lipatan tengah
    for y in (4, 6, 8):
        v.box(4, 6, y, y, 8, 8, HITAM)
        v.box(9, 11, y, y, 8, 8, HITAM)
    v.box(13, 14, 2, 3, 8, 9, BATU)            # batu timbang
    v.save("buku_timbang", tona=2)


# ---- Prop jelapang ----

def pintu_jelapang(Vol):
    v = Vol(48, 6, 26)
    for x in (0, 45):
        v.box(x, x + 2, 1, 4, 0, 25, KAYU_D)
    v.box(3, 44, 2, 3, 0, 22, KAYU)
    v.put((v.a[..., 3] > 0) & (v.x % 6 == 2) & (v.x > 2) & (v.x < 45), KAYU_D)   # papan menegak
    for z in (5, 16):
        v.box(3, 44, 1, 4, z, z + 1, KAYU_L)                                   # palang
    v.box(22, 25, 0, 5, 9, 12, HITAM)                                          # ikatan tali di tengah
    v.save("pintu_jelapang", tona=2)


def tiang_jelapang(Vol):
    v = Vol(10, 10, 44)
    v.box(0, 9, 0, 9, 0, 3, BATU)
    v.box(1, 8, 1, 8, 4, 4, BATU_D)
    v.box(2, 7, 2, 7, 5, 43, KAYU)
    v.put((v.a[..., 3] > 0) & (v.z > 5) & (v.z % 9 == 0), KAYU_D)
    v.box(1, 8, 1, 8, 40, 41, KAYU_L)          # kepala tiang
    v.save("tiang_jelapang", tona=2)


def guni_tampal(Vol):
    v = Vol(16, 14, 12)
    for cx, cy, h in ((5, 6, 9), (11, 8, 8), (8, 4, 6)):
        rr(v, cx, cy, 3.8, 3.4, 0, h, GUNI, 2.2)
        v.box(cx - .5, cx + .5, cy - .5, cy + .5, h + 1, h + 2, GUNI_D)
    on = v.a[..., 3] > 0
    v.put(on & (abs(v.x - 5) <= 1.4) & (abs(v.z - 5) <= 1.4) & (v.y > 8), NILA)
    v.put(on & (abs(v.x - 12) <= 1.2) & (abs(v.z - 4) <= 1.2) & (v.y > 10), MANGGIS)
    v.save("guni_tampal", tona=2)


def petak(Vol):
    for name, buka in (("petak", False), ("petak_buka", True)):
        v = Vol(22, 18, 12)
        v.box(1, 20, 2, 15, 0, 0, KAYU_D)                       # bingkai lantai
        if buka:
            v.box(4, 17, 5, 12, 0, 0, LUBANG)                   # ruang kering
            v.box(8, 13, 7, 10, 1, 1, GADING)                   # sampul surat
            v.box(10, 11, 7, 10, 1, 1, BULUH_D)                 # tali sampul
            v.box(1, 20, 0, 1, 0, 9, KAYU)                      # papan penutup tegak di belakang
            v.box(1, 20, 0, 1, 9, 9, KAYU_L)
            rr(v, 18.5, 14.5, 3, 2.6, 0, 6, GUNI, 2.2)          # guni ditolak ke tepi
        else:
            v.box(2, 19, 3, 14, 1, 1, KAYU)
            v.put((v.a[..., 3] > 0) & (v.z == 1) & (v.x % 4 == 1), KAYU_D)
            v.box(12, 15, 3, 14, 2, 2, KAYU_L)                  # satu papan terangkat sedikit
            rr(v, 6, 8, 3.6, 3.2, 2, 9, GUNI, 2.2)              # guni di atas
            rr(v, 9, 12, 3, 2.6, 2, 7, GUNI, 2.2)
            v.put((v.a[..., 3] > 0) & (abs(v.x - 6) <= 1.2) & (abs(v.z - 6) <= 1.2) & (v.y > 10), NILA)
        v.save(name, tona=2)


def dinding_jelapang(Vol):
    """Dinding papan rendah 32 px; celah antara papan membiarkan jalur cahaya masuk."""
    v = Vol(32, 4, 12)
    v.box(0, 31, 1, 2, 0, 10, KAYU)
    v.a[2:10, :, 7::8] = 0                     # celah cahaya
    v.box(0, 31, 0, 3, 10, 11, KAYU_L)         # bendul atas
    v.box(0, 31, 1, 2, 0, 1, KAYU_D)
    v.save("dinding_jelapang", tona=2)


def padi(Vol):
    """Rumpun padi: enam tunas hijau 2 px, tangkai emas tunduk. padi1: hujung condong satu piksel (geseran)."""
    for f, name in enumerate(("padi", "padi1")):
        v = Vol(12, 12, 12)
        for i, (x, y, h) in enumerate(((3, 3, 8), (7, 2, 9), (9, 6, 8), (6, 6, 10), (2, 8, 7), (7, 9, 8))):
            for z in range(h):
                s = (f if z > h * .55 else 0) + (1 if z > h * .8 and i % 2 else 0)
                v.box(x + s, x + s + 1, y, y + 1, z, z, DAUN if z > 1 else DAUN_D)
            hx = x + f + 1
            v.box(hx, hx + 1, y, y + 1, h - 1, h, EMAS)       # tangkai emas
            v.box(hx + 1, hx + 1, y, y + 1, h - 2, h - 2, EMAS_D)
        v.save(name, tona=2)


if __name__ == "__main__":
    ms.META.clear()
    ms.LATE = True
    salmah(ms.Vol)
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash"):
        tikus(ms.Vol, "tikus_padi" + ("" if p == "idle" else "_" + p), p)
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash", "lingkar", "ikatan"):
        penjaga(ms.Vol, "penjaga_sekam" + ("" if p == "idle" else "_" + p), p)
    for f in (roda, gandar, simpul, pintu_limpah, genangan, takuk, buku_timbang, pintu_jelapang, tiang_jelapang, guni_tampal, petak, dinding_jelapang, padi):
        f(ms.Vol)
    (ms.OUT / "bab3.json").write_text(json.dumps(ms.META, indent=1))
    print(len(ms.META), "jalur bab 3 siap")
