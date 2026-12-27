"""Guru dan haiwan liar AD01 (reka-guru-raksasa.md). Dipanggil oleh make_sprites.py.

Setiap model guna isipadu tetap bagi semua posenya sendiri. Warna disimpan sebagai tona ASAS;
js/stacks.js memilih bayang/asas/terang ikut cahaya dunia dan melukis garis luar #302023.
Paksi: x = kanan, y = depan (+y), z = atas.
"""
import numpy as np

from ad01 import (BATU, BULUH, BULUH_D, EMAS, EMAS_D, GADING, HITAM, GELAP, KAYU, KAYU_D, KULIT,
                  MANGGIS, orang, rr, tudung)

ANJING = (196, 125, 56)          # bayang #854824, terang #F0B65D
BERUANG = (64, 52, 58)           # bayang #231E25, terang #655256
ULAR = (133, 131, 49)            # bayang #434322, terang #C5BC59
ULAR_D = (67, 67, 34)            # jalur leher: tona bayang dicat terus
MADU = BULUH                     # muncung beruang
HIJAU_TUA = (74, 104, 52)        # baju Pak Jali
TEAL = (58, 150, 146)            # tudung Cik Seri
MANGGIS_D = (106, 38, 62)
GETAH = (40, 30, 34)             # hujung tongkat bergetah hitam


def tiub(v, pts, r, col):
    """Badan bulat mengikut titik (x, y, z); r boleh berubah ikut titik."""
    rs = np.broadcast_to(np.asarray(r, float), (len(pts),))
    for (x, y, z), q in zip(pts, rs):
        v.put((v.x - x) ** 2 + (v.y - y) ** 2 + ((v.z - z) * 1.15) ** 2 <= q * q, col)


def lengkung(p0, p1, p2, n=40):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * np.array(p0) + 2 * (1 - t) * t * np.array(p1) + t * t * np.array(p2)


def depan(v):
    """voxel di permukaan depan (+y): tiada voxel di hadapannya."""
    on = v.a[..., 3] > 0
    ahead = np.zeros_like(on)
    ahead[:, :-1, :] = on[:, 1:, :]
    return on & ~ahead


# ---- Anjing liar · 16×26×18 · jejari 5 ----

def anjing(Vol, name, pose="idle"):
    v = Vol(16, 26, 18)
    X = 7.5
    lo = {"warn": 2, "squash": 1}.get(pose, 0)  # badan merendah dua lapisan semasa amaran
    lunge = pose == "attack"
    # kaki: 2×2, berselang semasa lari; terjah = kaki depan ke depan, kaki belakang ke belakang
    for s in (-1, 1):
        for i, ly in enumerate((7, 17)):
            k = 0
            if pose == "walk0":
                k = 2 if (s > 0) == (i == 1) else -2
            elif pose == "walk1":
                k = -2 if (s > 0) == (i == 1) else 2
            if lunge:
                k = 4 if i else -4
            top = 6 - lo
            lift = 1 if (pose.startswith("walk") and k > 0) else 0
            v.box(X + s * 2.5 - 1, X + s * 2.5, ly + k - 1, ly + k, lift, top, ANJING)
            v.box(X + s * 2.5 - 1, X + s * 2.5, ly + k - 1, ly + k + .4, lift, lift, GADING)  # tapak cerah
    # badan
    by, ry = (13, 9) if lunge else (12.5, 7)
    rr(v, X, by, 3.6, ry, 6 - lo, 10 - lo, ANJING, 2.6)
    on = v.a[..., 3] > 0
    v.put(on & (v.z == 6 - lo) & (abs(v.x - X) <= 2), GADING)  # perut cerah
    # kepala dan muncung (squash: kepala tunduk)
    hy = 22 if lunge else 21
    hz = 9 - lo - (1 if pose == "squash" else 0) - (1 if lunge else 0)
    rr(v, X, hy, 3.2, 2.6, hz, hz + 5, ANJING, 2.4)
    v.box(X - 1, X + 1, hy + 2, hy + 3.9, hz, hz + 2, ANJING)
    v.box(X - 1, X + 1, hy + 3.5, hy + 3.9, hz + 1, hz + 2, HITAM)  # hidung
    for s in (-1, 1):
        v.box(X + s * 1.9 - .5, X + s * 1.9 + .5, hy + 2, hy + 2.5, hz + 3, hz + 4, HITAM)  # mata
    # tekak krim di depan dada
    on = v.a[..., 3] > 0
    v.put(on & (v.y >= hy - 4) & (v.y <= hy + 1) & (v.z <= hz + 1) & (v.z >= 6 - lo) & (abs(v.x - X) <= 2.2), GADING)
    # telinga segi tiga; amaran: mendatar ke belakang
    for s in (-1, 1):
        ex = X + s * 2
        if pose in ("warn", "attack"):
            v.box(ex - .8, ex + .8, hy - 3, hy - 1, hz + 5, hz + 5, ANJING)
        else:
            v.box(ex - 1, ex + 1, hy - 1, hy, hz + 6, hz + 6, ANJING)
            v.box(ex - .5, ex + .5, hy - 1, hy, hz + 7, hz + 8, ANJING)
            v.box(ex - .5, ex + .5, hy, hy, hz + 6, hz + 6, GELAP)  # dalam telinga
    # ekor melengkung; amaran dan terjah: lurus dan kaku
    ty = by - ry + 1
    if pose in ("warn", "attack"):
        pts = lengkung((X, ty, 9 - lo), (X, ty - 3, 9.5 - lo), (X, 1.5, 10 - lo), 20)
    else:
        w = {"walk0": 1, "walk1": -1}.get(pose, 0)
        pts = lengkung((X, ty, 9 - lo), (X + w, 1, 13 - lo), (X + w * 1.5, 4, 16 - lo), 30)
    tiub(v, pts, 1.15, ANJING)
    tiub(v, pts[-6:], 1.15, GADING)  # hujung ekor krim
    v.save(name, tona=1)


# ---- Beruang liar (beruang matahari) · 26×30×30 · jejari 9 ----

def bulan(v, zc, w=5):
    """bulan sabit emas di permukaan depan dada."""
    f = depan(v)
    dx, dz = v.x - 12.5, v.z - zc
    luar = (dx / w) ** 2 + (dz / 3.2) ** 2 <= 1
    dalam = (dx / (w - 1.6)) ** 2 + ((dz - 1.6) / 2.6) ** 2 <= 1
    v.put(f & luar & ~dalam & (dz <= 1.2), EMAS)
    # dua lapis supaya kekal 2 piksel tebal walaupun sudut serong
    f2 = np.zeros_like(f)
    f2[:, :-1, :] = f[:, 1:, :]
    v.put(f2 & (v.a[..., 3] > 0) & luar & ~dalam & (dz <= 1.2), EMAS)


def kuku(v, x, y, z):
    for k in (-1.2, 0, 1.2):
        v.box(x + k - .4, x + k + .4, y, y, z, z, GADING)


def beruang(Vol, name, pose="idle"):
    v = Vol(26, 30, 30)
    X = 12.5
    if pose == "warn":  # berdiri: kaki belakang bengkok, dada terbuka, dua tapak diangkat
        for s in (-1, 1):
            rr(v, X + s * 5, 13, 2.6, 3, 0, 7, BERUANG, 2.4)
            v.box(X + s * 5 - 2, X + s * 5 + 2, 13, 16.5, 0, 1, BERUANG)
        rr(v, X, 13, 7.6, 5.6, 6, 15, BERUANG, 2.3)
        rr(v, X, 13.5, 7, 5.2, 16, 21, BERUANG, 2.3)
        rr(v, X, 14.5, 5.4, 4.4, 21, 27, BERUANG, 2.4)  # kepala
        v.box(X - 2, X + 2, 18, 20.5, 21, 24, MADU)  # muncung madu
        v.box(X - 1, X + 1, 20, 20.5, 23, 24, HITAM)
        for s in (-1, 1):
            v.box(X + s * 2.6 - .5, X + s * 2.6 + .5, 18, 18.6, 25, 25, HITAM)
            rr(v, X + s * 4.4, 14, 1.7, 1.5, 27, 29, BERUANG, 2)  # telinga bulat
            rr(v, X + s * 7.6, 16, 2, 2.2, 14, 23, BERUANG, 2.3)  # lengan diangkat
            rr(v, X + s * 7.6, 17, 2.2, 2.2, 22, 25, BERUANG, 2.3)  # tapak
            kuku(v, X + s * 7.6, 19, 25)
        bulan(v, 18, 4.6)
    else:
        lo = {"squash": 2}.get(pose, 0)
        slam = pose == "attack"
        for s in (-1, 1):
            for i, ly in enumerate((8, 20)):
                k = 0
                if pose == "walk0":
                    k = 1.5 if (s > 0) == (i == 1) else -1.5
                elif pose == "walk1":
                    k = -1.5 if (s > 0) == (i == 1) else 1.5
                if slam and i:  # dua tapak jatuh serentak jauh ke depan
                    rr(v, X + s * 5, 25.5, 2.4, 2.6, 0, 3, BERUANG, 2.3)
                    kuku(v, X + s * 5, 28, 0)
                    continue
                rr(v, X + s * 6, ly + k, 2.4, 2.6, 0, 7 - lo, BERUANG, 2.3)
                if i:
                    kuku(v, X + s * 6, ly + k + 2.5, 0)
        sh = {"walk0": 1, "walk1": -1}.get(pose, 0)  # bahu bergilir
        bz = 6 - lo - (1 if slam else 0)
        rr(v, X, 12.5, 8.2, 8, bz, bz + 9, BERUANG, 2.3)  # badan rendah memanjang
        rr(v, X + sh, 16, 7.4, 4.2, bz + 6, bz + 11, BERUANG, 2.3)  # bonggol bahu
        hy, hz = (24.5, 5) if slam else (24, 9 - lo * 2)
        rr(v, X, hy, 4.8, 3.6, hz, hz + 6, BERUANG, 2.4)  # kepala ke depan, lebih rendah daripada bahu
        rr(v, X, hy + 3.6, 2.6, 2, hz, hz + 3, MADU, 2.2)  # muncung madu
        v.box(X - 1, X + 1, hy + 5.2, hy + 5.6, hz + 2, hz + 3, HITAM)
        for s in (-1, 1):
            v.box(X + s * 2.4 - .5, X + s * 2.4 + .5, hy + 2.6, hy + 3.2, hz + 4, hz + 5, HITAM)
            rr(v, X + s * 4, hy - 1.4, 1.7, 1.5, hz + 6, hz + 8, BERUANG, 2)  # telinga bulat
        bulan(v, hz - 1 if not slam else bz + 4, 4.4)
    v.save(name, tona=1)


# ---- Ular tedung · 18×26×20 · jejari 5 ----

def ular(Vol, name, pose="idle"):
    v = Vol(18, 26, 20)
    X = 8.5
    sway = {"walk0": 1.2, "walk1": -1.2}.get(pose, 0)
    ditekan = pose == "warn"  # gelung dimampatkan satu lapisan
    cy = 9.5
    t = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    z0 = 1.4 - (0.5 if ditekan else 0)
    bawah = [(X + sway * .4 + np.cos(a) * 5.6, cy + np.sin(a) * 5.2, z0) for a in t]
    tiub(v, bawah, 1.9, ULAR)
    on = v.a[..., 3] > 0
    ang = np.arctan2(v.y - cy, v.x - X)
    v.put(on & ((np.floor(ang * 5 / np.pi) % 2) == 0), ULAR_D)  # jalur gelang gelap di gelung bawah
    tiub(v, [(X + sway * .2 + np.cos(a) * 3.2, cy + np.sin(a) * 3, z0 + (2.4 if ditekan else 3)) for a in t], 1.7, ULAR)
    tiub(v, lengkung((X - 5, cy - 2, 1), (X - 4 - sway * 2, 2.5, 1), (X + 1 + sway * 2, 1.2, 1), 20), np.linspace(1.5, 1.05, 20), ULAR)  # ekor
    if pose == "attack":  # patuk: kepala jauh ke depan, ekor kekal bertapak
        neck, head = lengkung((X, cy + 2, 4), (X, 16, 10), (X, 21, 6), 30), (X, 23, 6)
    elif pose == "squash":  # tarik balik
        neck, head = lengkung((X, cy + 2, 4), (X, 11.5, 10), (X, 13.5, 9), 24), (X, 15, 9)
    elif ditekan:
        neck, head = lengkung((X, cy + 2, 4), (X, 12, 13), (X, 13.5, 16), 30), (X, 15.4, 16.6)
    else:
        neck, head = lengkung((X + sway * .5, cy + 2, 4), (X + sway, 12, 11), (X + sway * .5, 13.5, 14), 30), (X + sway * .5, 15.4, 14.4)
    tiub(v, neck, 1.7, ULAR)
    if ditekan:  # leher mengembang dua piksel setiap sisi: kipas nipis di belakang kepala
        for x, y, z in neck[10:]:
            v.put((abs(v.x - x) <= 3.7) & (abs(v.y - y + .4) <= .9) & (abs(v.z - z) <= .6), ULAR)
    hx, hy, hz = head
    rr(v, hx, hy, 2.2, 2.8, hz - 1, hz + 1, ULAR, 2.2)
    for s in (-1, 1):
        v.box(hx + s * 1.7 - .4, hx + s * 1.7 + .4, hy + .6, hy + 1.3, hz + 1, hz + 1, HITAM)
    # leher krim berjalur gelap di bahagian depan
    f = depan(v)
    neckm = np.zeros_like(f)
    for x, y, z in neck[4:]:
        neckm |= (abs(v.x - x) <= (3.2 if ditekan else 1.8)) & (abs(v.z - z) <= .8) & (abs(v.y - y) <= 2.2)
    cream = f & neckm & (abs(v.x - hx) <= (2.4 if ditekan else 1.3)) & (v.z > 3)
    v.put(cream, GADING)
    v.put(cream & (v.z % 3 == 0), ULAR_D)
    v.save(name, tona=1)


# ---- Guru Kampung ----

def semutar(v, X, Y, h):
    """semutar zaitun rendah bersimpul sisi, rambut dan misai kelabu."""
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (abs(v.x - X) > 4.6) & (v.z >= h + 2) & (v.z <= h + 5), BATU)  # rambut kelabu di sisi
    v.put(m & (v.y < Y - 1.5) & (v.z >= h + 1) & (v.z <= h + 5), BATU)
    rr(v, X, Y - .3, 6.8, 5.6, h + 5, h + 7, ULAR, 3)
    rr(v, X, Y - .4, 5.8, 4.6, h + 8, h + 8, ULAR, 2.6)
    on = v.a[..., 3] > 0
    v.put(on & (v.z == h + 6) & (v.y > Y + 1) & ((v.x + v.z) % 4 == 0) & (v.a[..., :3] == ULAR).all(-1), ULAR_D)  # lilitan
    v.box(X + 6, X + 8, Y - 1, Y + 1, h + 5, h + 7, ULAR)  # simpul sisi
    v.box(X + 7, X + 8, Y - 1.5, Y - .5, h + 2, h + 4, ULAR)  # hujung kain
    m = v.a[..., 3] > 0
    for a, b in ((8.5, 10.5), (12.5, 14.5)):  # misai dua kelompok
        v.put(m & (v.y > Y + 2) & (v.z >= h) & (v.z <= h + 1) & (v.x >= a) & (v.x <= b), BATU)


def tongkat(getah):
    def f(v, X, Y, h):
        on = v.a[..., 3] > 0
        kain = on & (v.z >= 3) & (v.z <= 7) & ((v.a[..., :3] == EMAS).all(-1) | (v.a[..., :3] == EMAS_D).all(-1))
        v.put(kain & (v.z == 3), HIJAU_TUA)  # sampin hingga lutut, seluar hijau di bawah
        v.put(kain & (v.z > 3), EMAS)
        v.put(kain & (v.z > 3) & (((v.x // 2) + (v.y // 2) + (v.z >= 6)) % 2 == 0), EMAS_D)  # petak kunyit
        x0 = X + 7.6  # dua piksel dari betis
        v.box(x0, x0 + 1, Y + 1, Y + 2, 0, 17, KAYU)
        v.box(x0 - 1, x0, Y + 1, Y + 2, 17, 19, KAYU)  # cabang pendek
        v.box(x0 + 1, x0 + 2, Y + 1, Y + 2, 16, 18, KAYU_D)
        v.box(x0 - 1.4, x0 + .2, Y + .4, Y + 2.6, 8, 10, KULIT)  # genggaman
        if getah:
            v.box(x0, x0 + 1, Y + 1, Y + 2, 0, 1, GETAH)
    return f


def bakul(v, X, Y, h):
    """bakul buluh bulat di pinggul kanan, tali ke bahu."""
    rr(v, X - 7.4, Y + 1, 2.6, 2.6, 3, 7, BULUH, 2)
    on = v.a[..., 3] > 0
    v.put(on & (np.hypot(v.x - (X - 7.4), v.y - (Y + 1)) <= 2.7) & (v.z >= 3) & (v.z <= 7) & ((v.z + v.x + v.y) % 3 == 0), BULUH_D)
    rr(v, X - 7.4, Y + 1, 2.8, 2.8, 7, 7, BULUH_D, 2)  # bibir bakul
    v.box(X - 7, X - 6, Y + 3, Y + 3, 7, 11, BULUH_D)


def kain_seri(v, X, Y, h):
    bakul(v, X, Y, h)
    on = v.a[..., 3] > 0
    v.put(on & (v.z == 1) & (v.a[..., :3] == GADING).all(-1), MANGGIS_D)  # jalur bawah gelap


def tudung_seri(v, X, Y, h):
    tudung(v, X, Y, h, KAIN=TEAL, LIPAT=GADING)  # lis gading di keliling muka dan tepi bahu


def guru(Vol):
    P = dict(baju=HIJAU_TUA, seluar=HIJAU_TUA, sampin=EMAS, kepala=semutar, pendek=(10,))
    orang(Vol, "jali", alat=tongkat(False), **P)
    orang(Vol, "jali_getah", alat=tongkat(True), **P)
    orang(Vol, "seri", MANGGIS, GADING, MANGGIS, tudung_seri, labuh=True, pendek=(9, 11), alat=kain_seri)


def liar(Vol):
    for p in ("idle", "walk0", "walk1", "warn", "attack", "squash"):
        suf = "" if p == "idle" else "_" + p
        anjing(Vol, "anjing_liar" + suf, p)
        beruang(Vol, "beruang_liar" + suf, p)
        ular(Vol, "ular" + suf, p)


def bahan(Vol):
    """ikon bahan untuk Beg (gaya item lama, tiada tona)."""
    v = Vol(10, 12, 5)  # taring melengkung
    for i in range(9):
        r = 1.6 - i * .15
        v.put((np.hypot(v.x - (3 + i * .45 + (i / 8) ** 2 * 2), v.y - (2 + i)) <= max(.7, r)) & (v.z <= 2), (246, 238, 214))
    v.box(2, 4, 1, 2, 0, 2, (196, 170, 140))
    v.save("taring_anjing", grain=0)
    v = Vol(12, 12, 7)  # gumpal bulu
    rng = np.random.default_rng(4)
    for k in range(14):
        x, y = rng.uniform(3, 9), rng.uniform(3, 9)
        v.box(x - 1, x, y - 1, y, 0, rng.integers(2, 6), (64, 52, 58) if k % 3 else (101, 82, 86))
    v.box(4, 7, 5, 6, 4, 4, EMAS)
    v.save("bulu_beruang", grain=0)
    v = Vol(14, 10, 5)  # gulungan kulit salin
    v.put((np.hypot(v.y - 5, v.z - 2) <= 2.4) & (v.x >= 2) & (v.x <= 11), (197, 188, 89))
    v.put((np.hypot(v.y - 5, v.z - 2) <= 1.2) & (v.x >= 2) & (v.x <= 11), (133, 131, 49))
    v.put((v.a[..., 3] > 0) & ((v.x + v.y) % 3 == 0), (230, 220, 160))
    v.save("kulit_ular", grain=0)
