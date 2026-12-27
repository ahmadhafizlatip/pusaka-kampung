"""Aset AD01 (kawasan perigi, siang). Dipanggil oleh make_sprites.py.

Warna disimpan sebagai tona ASAS; js/stacks.js memilih bayang/asas/terang ikut cahaya.
Tona bayang/terang boleh dicat terus sebagai butiran (celah genting, urat kayu).
"""
import numpy as np

KAYU, KAYU_D, KAYU_L = (145, 81, 45), (81, 45, 37), (203, 132, 80)
GENTING, GENTING_D = (199, 92, 65), (135, 59, 50)
BIRU, BIRU_D = (78, 116, 142), (48, 74, 104)
BATU, BATU_D, BATU_L = (163, 149, 138), (101, 94, 100), (220, 200, 178)
AIR, AIR_D, AIR_L = (32, 135, 138), (21, 88, 95), (123, 217, 203)
NILA, NILA_D, NILA_L = (41, 61, 116), (21, 28, 57), (79, 104, 162)
TANJAK, TANJAK_D, TANJAK_L = (216, 51, 54), (131, 29, 43), (255, 105, 86)
EMAS, EMAS_D, EMAS_L = (235, 175, 44), (167, 98, 24), (255, 228, 129)
KULIT, KULIT_D = (240, 178, 128), (204, 132, 92)
GADING, MANGGIS = (250, 228, 185), (145, 55, 81)
KASUT = (104, 64, 48)
HITAM, GELAP = (46, 40, 46), (48, 32, 35)
JANGGUT = (232, 228, 220)
DAUN, DAUN_D, DAUN_L = (112, 172, 52), (56, 116, 48), (176, 214, 74)
SEMAK, SEMAK_D = (66, 136, 56), (38, 92, 50)
BULUH, BULUH_D = (226, 172, 84), (160, 104, 48)
RAYA = (232, 74, 66)


def rr(v, cx, cy, rx, ry, z0, z1, col, n=4):
    """Lapisan berbucu bulat."""
    v.put((abs((v.x - cx) / rx) ** n + abs((v.y - cy) / ry) ** n <= 1) & (v.z >= z0) & (v.z <= z1), col)


def orang(Vol, name, baju, seluar, sampin, kepala, step=0, attack=False, nafas=0, corak=None, belakang=False, labuh=False, tukul=False, pendek=(), alat=None):
    v = Vol(24, 34, 32)
    X, Y = 11.5, 15.5
    hero = name.startswith("hero")
    on = lambda: v.a[..., 3] > 0
    muka = lambda x0, x1, z0, z1, c, dy=2: v.put(on() & (v.x >= x0) & (v.x <= x1) & (v.z >= z0) & (v.z <= z1) & (v.y > Y + dy), c)
    for s, k in ((-1, step), (1, -step)):
        rr(v, X + s * 2.5, Y + k + .5, 2.1, 3.1, 0, 0, KASUT)
        rr(v, X + s * 2.5, Y + k, 2.1, 2.1, 1, 3, seluar)
        rr(v, X + s * 2.5, Y + k + .5, 2.1, 2.6, 1, 1, KASUT)
    if labuh:  # kain labuh hingga ke kasut
        rr(v, X, Y, 4.9, 3.8, 1, 4, seluar)
    u = nafas  # badan naik satu piksel, kaki kekal
    rr(v, X, Y, 5.1, 3.7, 3, 7 + u, sampin)
    if corak:
        v.put(on() & (v.z >= 3) & (v.z <= 6) & ((v.x // 2 + v.y // 2 + v.z) % 3 == 0) & (v.z % 2 == 0), corak)
    rr(v, X, Y, 4.7, 3.4, 8 + u, 12 + u, baju)
    if hero:
        muka(11, 12, 9 + u, 11 + u, EMAS)
    else:
        muka(11, 12, 9 + u, 9 + u, KAYU)
    if belakang:  # tangan di belakang badan
        for s in (-1, 1):
            rr(v, X + s * 5.7, Y - 1, 1.5, 2.3, 7 + u, 11 + u, baju)
        rr(v, X, Y - 4, 2.1, 1.4, 7 + u, 8 + u, KULIT)
    else:
        for s, k in ((-1, -step), (1, step)):
            if s > 0 and attack:
                continue
            if tukul:  # lengan bersingsing: siku ke bawah kulit
                rr(v, X + s * 5.9, Y, 1.8, 2.3, 9, 11, baju)
                rr(v, X + s * 5.9, Y, 2, 2.4, 9, 9, KAYU_L)
                rr(v, X + s * 5.9, Y + .8, 1.5, 1.9, 5, 8, KULIT)
                continue
            rr(v, X + s * 5.8, Y + k * .8, 1.6, 2.1, 7 + u, 11 + u, baju)
            rr(v, X + s * 5.8, Y + k * .8 + .3, 1.6, 1.8, 5 + u, 6 + u, KULIT)
    if hero:
        if attack:
            v.box(16, 18, Y - 1, Y + 6, 9, 11, baju)
            v.box(16, 18, Y + 6, Y + 8, 9, 11, KULIT)
            v.box(15, 19, Y + 8, Y + 9, 9, 11, EMAS)
            for y in range(25, 34):
                w = int(round(np.sin(y * 1.3) * .8))
                v.box(16.5 + w, 17.5 + w, y, y, 9, 10, (222, 230, 236))
        for i in range(6):  # keris bersarung, serong rapat di pinggang
            muka(X - 3.5 + i, X - 2.5 + i, 4 + i // 2, 5 + i // 2, KAYU_D)
        if not attack:
            v.box(X + 2, X + 4, Y + 3, Y + 4, 7, 8, KAYU_L)
    if tukul:  # tukul pendek tergantung di tangan, kepala besi separas lutut supaya muka tak tertutup
        v.box(18, 19, Y + 2, Y + 4, 5, 7, KULIT)
        v.box(18, 19, Y + 3, Y + 4, 3, 9, KAYU_L)
        v.box(17, 20, Y + 1, Y + 6, 1, 4, (150, 160, 176))
        v.box(17, 20, Y + 6, Y + 6, 1, 4, (206, 214, 222))
    h = 12 + u
    rr(v, X, Y, 6.2, 5, h, h + 7, KULIT, 3)
    for s in (-1, 1):
        rr(v, X + s * 6.4, Y - .5, 1.1, 1.5, h + 2, h + 3, KULIT)
    muka(8, 9, h + 2, h + 4, GELAP)
    muka(14, 15, h + 2, h + 4, GELAP)
    kepala(v, X, Y, h)
    if pendek:  # lebih rendah daripada Pewaris: buang lapisan badan, kaki dan tapak kekal
        v.a = np.concatenate([np.delete(v.a, list(pendek), axis=0), np.zeros((len(pendek), *v.a.shape[1:]), np.uint8)])
    if alat:  # tongkat, bakul: selepas dipendekkan supaya tak terpotong
        alat(v, X, Y, h - len(pendek))
    v.save(name, tona=1)


def tanjak(v, X, Y, h):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 6), GELAP)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1.6) & (v.z >= h + 4) & (v.z <= h + 6), GELAP)
    rr(v, X, Y - .3, 6.8, 5.6, h + 6, h + 8, TANJAK, 3)
    rr(v, X, Y - .5, 5.6, 4.5, h + 9, h + 9, TANJAK, 3)
    on = v.a[..., 3] > 0
    # satu lipatan serong
    v.put(on & (v.z >= h + 6) & (v.z <= h + 8) & (v.y > Y) & (v.z - h - 6 == np.floor((v.x - 5) / 5)), TANJAK_D)
    for i in range(7):  # satu puncak senget
        r = 3.4 - i * .42
        rr(v, X + 2.2 + i * .75, Y - 1.4, max(1, r), max(1, r * .8), h + 9 + i, h + 9 + i, TANJAK, 2)


def songkok(v, X, Y, h):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y + 1) & (abs(v.x - X) > 4.4) & (v.z >= h + 2) & (v.z <= h + 6), JANGGUT)
    v.put(m & (v.y < Y - 2) & (v.z >= h) & (v.z <= h + 6), JANGGUT)
    rr(v, X, Y + 1.2, 4.9, 4.6, h - 2, h, JANGGUT, 3)
    v.put((v.a[..., 3] > 0) & (v.y > Y + 2) & (v.z == h + 1) & (abs(v.x - X) < 4), JANGGUT)
    v.put((v.a[..., 3] > 0) & (v.y > Y + 2) & (v.z == h) & (abs(v.x - X) < 1), KULIT_D)
    for a in (7, 14):
        v.put((v.a[..., 3] > 0) & (v.y > Y + 2) & (v.z == h + 5) & (v.x >= a) & (v.x <= a + 2), JANGGUT)
    rr(v, X, Y - .3, 6.5, 5.3, h + 6, h + 10, HITAM, 3)


def tudung(v, X, Y, h, KAIN=(250, 206, 110), LIPAT=(222, 160, 72)):
    on = lambda: v.a[..., 3] > 0
    muka = (abs(v.x - X) <= 4.6) & (v.y > Y + 1.5) & (v.z >= h + 1) & (v.z <= h + 5)
    kulit = on() & muka
    simpan = v.a[kulit].copy()
    rr(v, X, Y - .4, 6.8, 5.7, h, h + 7, KAIN, 2.6)
    rr(v, X, Y - .6, 5.6, 4.6, h + 8, h + 8, KAIN, 2.4)
    rr(v, X, Y - .6, 3.6, 3, h + 9, h + 9, KAIN, 2)
    v.a[(abs(v.x - X) <= 4.6) & (v.y > Y + 1.5) & (v.z >= h + 1) & (v.z <= h + 5)] = 0
    v.a[kulit] = simpan
    # labuh ke bahu, meruncing di dada
    for i, (a, b) in enumerate(((7.2, 5.2), (7.4, 5.3), (7, 5), (5.8, 4.6))):
        rr(v, X, Y, a, b, h - 1 - i, h - 1 - i, KAIN, 2.4)
    rr(v, X, Y + 1, 4, 4.4, h - 5, h - 5, KAIN, 2)
    # tona kedua: keliling muka, tepi bawah dan satu lipatan serong
    k = on() & (v.a[..., :3] == KAIN).all(-1)
    v.put(k & (v.y > Y + 1) & (((abs(v.x - X) > 4.4) & (abs(v.x - X) < 5.6) & (v.z >= h + 1) & (v.z <= h + 5)) | (v.z == h)), LIPAT)
    v.put(k & ((v.z == h - 5) | (v.z == h - 4)), LIPAT)
    v.put(k & (v.y > Y + 1) & (v.z < h) & (abs((v.x - X) - (v.z - h + 3) * 1.6) < 1), LIPAT)


def tukang(v, X, Y, h):
    RAMBUT = (62, 48, 48)
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (abs(v.x - X) > 4.6) & (v.z >= h + 2) & (v.z <= h + 7), RAMBUT)
    v.put(m & (v.y < Y - 1.5) & (v.z >= h) & (v.z <= h + 7), RAMBUT)
    rr(v, X, Y - .3, 6.4, 5.2, h + 6, h + 8, RAMBUT, 3)
    rr(v, X, Y - .5, 5, 4, h + 9, h + 9, RAMBUT, 2.6)
    JANGGUT_B = (96, 68, 56)
    rr(v, X, Y + .9, 5, 4.6, h - 1, h, JANGGUT_B, 3)
    m = v.a[..., 3] > 0
    v.put(m & (v.y > Y + 2) & (v.z == h + 1) & (abs(v.x - X) < 4), JANGGUT_B)
    v.put(m & (v.y > Y + 2) & (v.z == h) & (abs(v.x - X) < 1), KULIT_D)
    for a in (7, 14):
        v.put(m & (v.y > Y + 2) & (v.z == h + 5) & (v.x >= a) & (v.x <= a + 2), RAMBUT)


def watak(Vol):
    P = dict(baju=NILA, seluar=NILA, sampin=EMAS, corak=EMAS_D, kepala=tanjak)
    orang(Vol, "hero_idle", **P)
    orang(Vol, "hero_nafas", nafas=1, **P)
    orang(Vol, "hero_walk0", step=2, **P)
    orang(Vol, "hero_walk1", step=-2, **P)
    orang(Vol, "hero_attack", step=1, attack=True, **P)
    orang(Vol, "tok", GADING, GADING, MANGGIS, songkok, corak=(196, 104, 98), belakang=True)
    orang(Vol, "makkiah", (220, 96, 128), (150, 58, 108), (220, 96, 128), tudung, corak=(246, 150, 164), labuh=True)
    orang(Vol, "pakbesi", (134, 88, 64), (66, 62, 74), (84, 62, 54), tukang, tukul=True)


def perigi(Vol):
    for f, name in enumerate(("well", "well1", "well2")):
        v = Vol(34, 30, 38)
        X, Y = 16.5, 14.5
        r = np.hypot(v.x - X, v.y - Y)
        th = np.arctan2(v.y - Y, v.x - X) + np.pi
        ring = (r <= 11.6) & (r >= 7.6)
        v.put(ring & (v.z <= 9), BATU)
        v.put((r <= 12.2) & (r >= 7.6) & (v.z >= 8) & (v.z <= 9), BATU)
        for k in range(3):  # tiga lapis, sambungan berselang
            z0 = k * 3
            v.put(ring & (v.z == z0 + 2) & (k < 2), BATU_D)
            seam = np.abs(((th * 10 / (2 * np.pi) + k * .5) % 1) - .5) > .455
            v.put((r <= 12.2) & (r >= 7.6) & seam & (v.z >= z0) & (v.z <= z0 + 2 + (k == 2)), BATU_D)
        v.put((r < 7.6) & (v.z <= 6), AIR)
        v.put((r < 7.6) & (r > 6.2) & (v.z == 6) & (v.y < Y), AIR_D)
        for x, y, w in (((-4, 2, 3), (2, 4, 2), (3, -1, 2)), ((-3, 3, 2), (3, 3, 3), (2, 0, 1)), ((-5, 1, 2), (0, 5, 3), (4, 1, 2)))[f]:
            v.box(X + x - w / 2, X + x + w / 2, Y + y, Y + y + .9, 6, 6, AIR_L)
        for s in (-1, 1):
            v.box(X + s * 12 - 1.5, X + s * 12 + 1.5, Y - 1.5, Y + 1.5, 0, 25, KAYU)
        v.put((np.hypot(v.y - Y, v.z - 17) <= 1.5) & (abs(v.x - X) <= 14.5), KAYU)
        v.put((np.hypot(v.y - Y, v.z - 17) <= 2.3) & (abs(v.x - X) <= 3.5), EMAS)
        v.put((np.hypot(v.y - Y, v.z - 17) <= 2.3) & (abs(v.x - X) <= 3.5) & (v.x % 2 == 0), EMAS_D)
        v.box(X + 14, X + 15.5, Y - .5, Y + 4, 16, 18, KAYU_L)  # engkol: sentiasa di hujung +x
        v.box(X + 14, X + 16.5, Y + 3, Y + 4.5, 15, 18, KAYU_D)
        v.box(X - .5, X + .5, Y - .5, Y + .5, 7, 16, EMAS)  # tali ke pusat air
        rr(v, X, Y, 3.1, 3.1, 8, 12, KAYU_L, 2)
        rr(v, X, Y, 3.4, 3.4, 12, 12, KAYU_D, 2)  # bibir tebal
        rr(v, X, Y, 1.9, 1.9, 12, 12, (52, 34, 34), 2)
        rr(v, X, Y, 3.1, 3.1, 9, 9, KAYU_D, 2)
        v.box(X - .5, X + .5, Y - .5, Y + .5, 12, 16, EMAS_L)
        atap(v, X, Y, 14, 7.5, 25, .62, GENTING, GENTING_D, 6, 4)
        for s in (-1, 1):  # ukiran tebar layar
            m = (abs(v.x - (X + s * 12.5)) <= .6) & (v.z >= 23) & (v.z <= 23 + .7 * (6 - abs(v.y - Y)))
            v.put(m, EMAS)
            v.put(m & (v.z > 24) & ((v.y + v.z) % 3 == 0), KAYU_D)
        v.save(name, tona=2)


def atap(v, X, Y, hx, hy, z0, cerun, col, dark, tile, course):
    d = abs(v.y - Y)
    top = z0 + (hy - d) * cerun
    m = (abs(v.x - X) <= hx) & (d <= hy) & (v.z <= top) & (v.z > top - 3)
    v.put(m, col)
    row = np.floor((hy - d) / course)
    pudar = (np.floor((v.x + row * (tile // 2)) / tile) * 7 + row * 5 + (v.y > Y) * 3) % 11 < 3  # sesetengah genting lebih muda
    v.put(m & pudar, tuple(min(255, int(c * 1.05)) for c in col))
    v.put(m & (np.floor((hy - d) % course) == 0) & (d < hy - 1), dark)
    v.put(m & ((v.x + row * (tile // 2)) % tile == 0) & (np.floor((hy - d) % course) == 1) & (d > 2), dark)
    rid = z0 + hy * cerun
    v.put((abs(v.x - X) <= hx + .5) & (d <= 1.5) & (v.z >= rid - 1) & (v.z <= rid + 1), col)
    v.put((abs(v.x - X) <= hx) & (d <= 1.5) & (v.z == np.floor(rid + 1)) & (v.x % tile == 0), dark)


def rumah(Vol, name, dinding, col, dark, hias=False):
    v = Vol(60, 52, 56)
    for x in (9, 28, 47):
        for y in (9, 24, 40):
            v.box(x, x + 3, y, y + 3, 0, 9, KAYU)
            v.box(x - 1, x + 4, y - 1, y + 4, 0, 2, BATU)
    v.box(6, 53, 6, 45, 9, 11, KAYU)
    v.box(8, 51, 8, 35, 12, 31, dinding)
    on = v.a[..., 3] > 0
    gelap = tuple(int(c * .8) for c in dinding)
    v.put(on & (v.z >= 12) & (v.z <= 31) & (((v.x % 5 == 0) & ((v.y <= 8) | (v.y >= 35))) | ((v.y % 5 == 0) & ((v.x <= 8) | (v.x >= 51)))), gelap)
    for x in (8, 50):
        for y in (8, 34):
            v.box(x, x + 1, y, y + 1, 12, 31, KAYU)
    v.box(24, 35, 35, 36, 12, 27, KAYU)
    v.box(26, 33, 36, 36, 12, 25, KAYU_D)
    tingkap = lambda x0, x1, y0, y1: (v.box(x0, x1, y0, y1, 17, 26, KAYU), v.box(x0 + (x1 > x0 + 2), x1 - (x1 > x0 + 2), y0 + (y1 > y0 + 2), y1 - (y1 > y0 + 2), 18, 25, (92, 70, 66)))
    for x in (12, 40):
        tingkap(x, x + 8, 36, 36)
        tingkap(x, x + 8, 7, 7)
    for x in (7, 52):
        tingkap(x, x, 17, 26)
    for x in (12, 16, 44, 48):  # jejari tingkap
        v.box(x, x, 36, 36, 18, 25, KAYU_L)
    # serambi: tiang dan selusur di kiri kanan tangga sahaja
    for x in (7, 22, 36, 51):
        v.box(x, x + 1, 43, 44, 12, 25 if x in (7, 51) else 18, KAYU)
    for x0, x1 in ((7, 23), (36, 52)):
        v.box(x0, x1, 43, 44, 16, 17, KAYU_L)
    for i in range(5):
        v.box(25, 34, 45 + i, 47 + i, 0, 10 - 2 * i, KAYU_L)
        v.box(25, 34, 47 + i, 47 + i, 0, 9 - 2 * i, KAYU)
    rr(v, 18.5, 48, 3.4, 3.4, 0, 5, (176, 100, 66), 2)  # tempayan
    rr(v, 18.5, 48, 2.4, 2.4, 6, 7, (176, 100, 66), 2)
    rr(v, 18.5, 48, 1.6, 1.6, 7, 7, AIR_D, 2)
    # tebar layar segi tiga
    Y = 23
    for x in (5, 54):
        m = (abs(v.x - x) <= 1) & (v.z >= 29) & (v.z <= 29 + 18 - abs(v.y - Y))
        v.put(m, KAYU_L)
        v.put(m & ((v.y - 23) % 4 == 0), KAYU)
        if hias:  # kekisi serong berbingkai
            v.put(m, (112, 66, 48))
            v.put(m & (((v.y + v.z) % 5 < 2) | ((v.y - v.z) % 5 < 2)), KAYU_L)
            v.put(m & ((v.z <= 30) | (v.z >= 45 - abs(v.y - Y))), KAYU)
        else:
            v.put(m & (abs(v.y - Y) + abs(v.z - 38) <= 3), EMAS)
    if hias:  # bidai buluh separuh terbuka
        def bidai(x0, x1, y0, y1):
            v.box(x0, x1, y0, y1, 23, 28, BULUH)
            v.put((v.x >= x0) & (v.x <= x1) & (v.y >= y0) & (v.y <= y1) & (v.z >= 23) & (v.z <= 28) & (v.z % 3 == 0), BULUH_D)
            v.box(x0, x1, y0, y1, 22, 22, KAYU)
        bidai(5, 6, 15, 28)
        bidai(53, 54, 15, 28)
        bidai(10, 22, 5, 6)
    atap(v, 29.5, Y, 28, 21.5, 27, .98, col, dark, 8, 5)
    v.save(name, tona=2)


def pelita(Vol):
    v = Vol(20, 12, 28)
    v.box(10, 15, 3, 8, 0, 3, BATU)
    v.box(11, 13, 4, 6, 4, 21, KAYU)
    v.box(3, 13, 4, 6, 19, 20, KAYU)
    v.box(9, 10, 5, 5, 18, 18, KAYU)
    rr(v, 4.5, 5, 1.2, 1.2, 18, 19, EMAS_D, 2)
    rr(v, 4.5, 5, 2.6, 2.6, 17, 17, EMAS_D, 2)
    rr(v, 4.5, 5, 2.4, 2.4, 12, 16, (255, 236, 150), 2)
    rr(v, 4.5, 5, 2.8, 2.8, 10, 11, EMAS_D, 2)
    v.save("pelita", tona=2)


def daun(v, seed):
    # tompok daun muda di permukaan semak
    rng = np.random.default_rng(seed)
    n = (rng.random((v.h // 2 + 1, v.l // 2 + 1, v.w // 2 + 1)) < .3).repeat(2, 0).repeat(2, 1).repeat(2, 2)[: v.h, : v.l, : v.w]
    v.put(n & (v.a[..., :3] == SEMAK).all(-1), DAUN)


def bunga(v, pts):
    for x, y, z in pts:
        v.ell(x, y, z, 2.3, 2.3, 1.7, RAYA)
        v.box(x, x, y, y, z + 1, z + 2, EMAS)


def tumbuhan(Vol):
    # pisang + raya + pagar buluh; tiga rangka ayunan hujung daun
    for f, name in enumerate(("pisang", "pisang1", "pisang2", "pisangb", "pisangb1", "pisangb2")):
        B = f >= 3  # variasi kedua: batang dan daun lebih tinggi, bunga dan pagar lain susunan
        f %= 3
        T = 5 if B else 0
        v = Vol(46, 46, 42)
        X = Y = 22.5
        for z in range(14 + T):
            rr(v, X, Y, 2.6 - z * .04, 2.6 - z * .04, z, z, (150, 172, 82), 2)
        ay = (0, 1.6, -1.6)[f]
        for k, a in enumerate((.8, 2.1, 3.2, 4.4, 5.6) if B else (.35, 1.4, 2.55, 3.7, 4.75, 5.7)):
            L = (15 if k % 2 else 17) if B else 16 if k % 2 else 18
            dx, dy = np.cos(a), np.sin(a)
            for t in np.linspace(0, 1, 70):
                r, z = L * t, 13 + T + (16 if B else 13) * np.sin(t * 2.35) - 7 * t * t + (k % 2) * 2 + ay * t ** 3
                w = 3.9 * np.sin(np.pi * min(1, t * .9 + .07)) ** .7
                px, py = X + dx * r - dy * ay * t ** 3, Y + dy * r + dx * ay * t ** 3
                along, side = (v.x - px) * dx + (v.y - py) * dy, -(v.x - px) * dy + (v.y - py) * dx
                belah = (t > .5) & ((np.floor(t * 70) % 11) < 2)  # hujung terbelah
                m = (abs(along) <= .8) & (abs(side) <= (w * .45 if belah else w)) & (abs(v.z - z + abs(side) * .35) <= .9)
                v.put(m, DAUN)
                v.put(m & (abs(side) <= .7), DAUN_L)
                v.put(m & (abs(side) > 1) & (int(t * 70) % 6 == 0), DAUN_D)
        for x, y, r, h in (((12, 26, 5, 8), (21, 31, 6, 5), (32, 30, 5, 5), (31, 18, 6, 7)) if B else ((14, 28, 6, 6), (29, 29, 6.5, 7), (22, 32, 6, 5), (30, 17, 5, 6), (15, 17, 5, 5))):
            v.ell(x, y, 1, r, r * .9, h, SEMAK)
        daun(v, 6)
        bunga(v, ((10, 28, 9), (14, 24, 10), (33, 20, 9)) if B else ((13, 32, 7), (30, 34, 7), (34, 26, 8)))
        tiang = (8, 16, 24) if B else (8, 17, 27, 36)
        for x in tiang:
            v.box(x, x + 1, 38, 39, 0, 11, BULUH)
            v.box(x, x + 1, 38, 39, 7, 7, BULUH_D)
        for z in (4, 9):
            v.box(6, 27 if B else 39, 39, 40, z, z + 1, BULUH)
            for x in tiang:
                v.box(x, x + 1, 40, 40, z, z + 1, BULUH_D)
        v.save(name, tona=2)

    for name in ("semak", "raya"):  # semak: tanpa bunga, untuk dekat titik mula supaya tanjak pemain menonjol
        v = Vol(20, 20, 12)
        for x, y, r, h in ((7, 9, 6, 7), (13, 11, 6, 6), (10, 6, 5, 9)):
            v.ell(x, y, 1, r, r * .9, h, SEMAK)
        daun(v, 8)
        if name == "raya":
            bunga(v, ((6, 14, 7), (15, 15, 5), (11, 6, 10)))
        v.save(name, tona=2)

    v = Vol(14, 14, 7)  # rumpun rendah tepi jalan
    rng = np.random.default_rng(3)
    for i in range(13):
        x, y, h = rng.integers(2, 11), rng.integers(2, 11), rng.integers(2, 6)
        v.box(x, x + 1, y, y, 0, h, SEMAK if i % 3 else DAUN)
    v.save("rumpun", tona=2)


def semua(Vol):
    watak(Vol)
    perigi(Vol)
    rumah(Vol, "house_red", (226, 178, 118), GENTING, GENTING_D, hias=True)
    rumah(Vol, "house_blue", (232, 208, 164), BIRU, BIRU_D)
    pelita(Vol)
    tumbuhan(Vol)


# ---- Fasa 1: teras kampung dan pintu selatan ----

def lobus(v, cx, cy, cz, R, rz, col):
    """Gumpalan daun bertingkat tebal: setiap tingkat rata di atas, jadi tona jatuh sebagai satah bersih, bukan jalur."""
    z0, z1 = int(round(cz - rz)), int(round(cz + rz))
    tiers = ((z0, z0 + 1, .72), (z0 + 2, z1 - 3, 1.0), (z1 - 2, z1, .66))
    for a, b, k in tiers:
        if b < a:
            continue
        d = np.hypot(v.x - cx, v.y - cy) / (R * k)
        v.put((d <= 1) & (v.z >= a) & (v.z <= b), col)


def pokok(Vol, name, daun, lobes):
    v = Vol(36, 36, 44)
    c = 17.5
    v.cyl(c, c, 3.2, 0, 11, KAYU)
    v.cyl(c, c, 4.4, 0, 1, KAYU)  # banir pendek
    for dx, dy in ((-6, 4), (6, -3)):  # cabang pendek bercabang dua di atas pangkal yang sama
        for z in range(9, 22):
            u = (z - 9) / 12
            v.put((np.hypot(v.x - c - dx * u, v.y - c - dy * u) <= 2.1 - u * .5) & (v.z == z), KAYU)
    for cx, cy, cz, R, rz in lobes:
        lobus(v, c + cx, c + cy, cz, R, rz, daun)
    v.save(name, tona=2)


def pagar(Vol):
    v = Vol(18, 6, 12)
    for x in (1, 14):
        v.box(x, x + 2, 1, 4, 0, 11, KAYU)
        v.box(x, x + 2, 1, 4, 11, 11, KAYU_L)  # kepala tiang
    for z in (3, 7):
        v.box(0, 17, 2, 3, z, z + 1, KAYU)
        v.box(0, 17, 2, 3, z + 1, z + 1, KAYU_L)  # tepi atas pucat
    for x in (1, 14):  # satu sambungan gelap setiap tiang
        v.box(x + 1, x + 1, 4, 4, 7, 8, KAYU_D)
    v.save("fence", tona=2)


def batu(Vol):
    v = Vol(20, 18, 13)
    dx, dy = v.x - 9.5, v.y - 8.5
    # tapak bersegi, dinding curam (tirus 1 piksel setiap 2 lapis), atas rata: tiga satah jelas
    inset = v.z / 2.2
    kaki = (np.abs(dx) * .8 + np.abs(dy) * .45 <= 8 - inset * .8) & (np.abs(dy) <= 7.5 - inset * .6) & (dx * .55 - dy * .9 <= 7 - inset)
    v.put(kaki & (v.z <= 7), BATU)
    v.put(kaki & (v.z >= 8) & (v.z <= 9) & (dx < 2.5) & (dy < 3), BATU)  # bongkah atas di belakang kiri
    v.save("rock", tona=2)


def belukar(Vol):
    # rendah dan berkelompok (semak lebih tinggi dan bulat); daun muda supaya beza daripada semak
    v = Vol(18, 18, 12)
    for x, y, r, h in ((6, 7, 4.6, 6), (12, 6, 4.2, 5), (11, 12, 4.8, 7), (5, 12, 3.8, 5)):
        lobus(v, x, y, h / 2, r, h / 2 + .5, DAUN)
    for x, y, z in ((5, 6, 6), (12, 12, 7), (4, 13, 5)):
        v.box(x, x + 1, y, y + 1, z, z + 1, RAYA)
    v.save("bush", tona=2)


def papan(Vol):
    v = Vol(26, 8, 22)
    v.box(11, 14, 2, 4, 0, 21, KAYU)
    v.box(11, 14, 2, 4, 21, 21, KAYU_L)
    v.box(1, 24, 4, 6, 9, 18, KAYU)
    v.box(1, 24, 4, 6, 18, 18, KAYU_L)  # tepi atas pucat
    v.box(1, 24, 6, 6, 9, 9, KAYU_D)
    v.box(5, 20, 5, 6, 15, 16, KAYU_D)  # tulisan kekal
    v.box(5, 16, 5, 6, 12, 13, KAYU_D)
    v.save("papan", tona=2)


def andas(Vol):
    v = Vol(26, 20, 20)
    v.cyl(12.5, 9.5, 6, 0, 7, KAYU)
    v.put((np.hypot(v.x - 12.5, v.y - 9.5) <= 6) & (v.z == 7) & (np.hypot(v.x - 12.5, v.y - 9.5) > 4.5), KAYU_D)  # gelang tunggul
    v.box(9, 16, 7, 12, 8, 10, BIRU)  # pinggang
    v.box(6, 18, 6, 13, 11, 14, BIRU)  # muka
    for i in range(6):  # tanduk meruncing ke +x
        w = 3.4 - i * .55
        v.box(19 + i, 19 + i, 9.5 - w, 9.5 + w, 12 + (i > 3), 14, BIRU)
    v.box(3, 5, 7, 12, 12, 14, BIRU)  # ekor segi empat
    v.save("anvil", tona=2)


# ---- Fasa 2: pinggir kampung, kebun kelapa, sungai dan jambatan ----

def kelapa(Vol):
    v = Vol(48, 48, 50)
    c = 23.5
    for z in range(38):  # batang ramping bersegmen, condong sedikit ke +x
        b = 4 * (z / 37) ** 2
        r = 2.6 if z < 3 else 1.7
        v.put((np.hypot(v.x - c - b, v.y - c) <= r) & (v.z == z), KAYU_D if z % 4 == 3 else KAYU)
    tx = c + 4
    for k in range(6):  # pelepah berasingan: atas daun, bawah daun gelap, anak daun bertangga
        a = k * 2 * np.pi / 6 + .35
        dx, dy = np.cos(a), np.sin(a)
        for t in np.linspace(.08, 1, 70):
            r = 19 * t
            z = 41 + 5 * np.sin(t * 2.2) - 15 * t * t
            wid = (2.1 * np.sin(np.pi * min(1, t * .86 + .12)) + .5) * (1 if int(t * 14) % 2 else .55)
            px, py = tx + dx * r, c + dy * r
            m = np.hypot(v.x - px, v.y - py) <= wid
            v.put(m & (np.abs(v.z - round(z)) < .5), DAUN)
            v.put(m & (np.abs(v.z - round(z) + 1) < .5), SEMAK)
    for ddx, ddy in ((2.5, 1.5), (-1.5, 2), (0, -2.5), (-2, -1)):  # tandan kelapa padat di bawah mahkota
        v.ell(tx + ddx - .5, c + ddy, 35, 2, 2, 2, KAYU)
    v.save("palm", tona=2)


def lampu(Vol):
    # lampu tiang: tiang kayu, teras emas kecil dalam bingkai; beza daripada pelita yang tergantung
    v = Vol(12, 12, 26)
    v.box(4, 7, 4, 7, 0, 2, BATU)
    v.box(5, 6, 5, 6, 3, 18, KAYU)
    v.box(3, 8, 3, 8, 17, 18, KAYU)
    for x in (3, 8):
        for y in (3, 8):
            v.box(x, x, y, y, 19, 22, KAYU)
    v.box(4, 7, 4, 7, 19, 22, EMAS)
    v.box(3, 8, 3, 8, 23, 23, KAYU)
    v.box(4, 7, 4, 7, 24, 24, KAYU)
    v.save("lamp", tona=2)


# ---- Fasa 3: laluan tempur dan runtuhan timur laut ----

def tiang(Vol):
    # tiang batu bersegi lapan: satah lebar, sambungan gelap sahaja; tiang patah berhujung bertangga
    for name, h, utuh in (("pillar", 34, True), ("pillar_broken", 17, False)):
        v = Vol(16, 16, h)
        dx, dy = np.abs(v.x - 7.5), np.abs(v.y - 7.5)
        v.box(1, 14, 1, 14, 0, 2, BATU)  # tapak
        v.box(2, 13, 2, 13, 3, 3, BATU)
        segi = (dx <= 5) & (dy <= 5) & (dx + dy <= 7)
        v.put(segi & (v.z >= 4) & (v.z <= h - 1), BATU)
        v.put(segi & (v.z % 8 == 3) & (v.z > 4) & (v.z < h - 5), BATU_D)  # sambungan blok
        if utuh:
            v.box(2, 13, 2, 13, h - 4, h - 3, BATU)  # kepala dua tingkat
            v.box(1, 14, 1, 14, h - 2, h - 1, BATU)
        else:
            # patah serong bertangga: tinggi turun dua lapis setiap tiga piksel ke arah +x+y
            atas = h - 1 - 2 * np.maximum(0, (v.x + v.y - 9) // 3)
            v.a[(v.z > atas) & (v.z >= 6)] = 0
            v.box(10, 13, 11, 14, 3, 4, BATU)  # serpihan di tapak
        v.put((v.a[..., 3] > 0) & (v.x < 6) & (v.y > 9) & (v.z <= 5), SEMAK)  # lumut di kaki
        v.save(name, tona=2)


def peti(Vol):
    # sisi kayu, sambungan gelap, kancing emas; engsel dan tapak sama seperti dahulu
    for name, buka in (("chest", False), ("chest_open", True)):
        v = Vol(20, 18, 18)
        v.box(2, 17, 4, 14, 0, 7, KAYU)
        v.box(2, 17, 4, 14, 0, 0, KAYU_D)
        if buka:
            v.box(4, 15, 6, 12, 4, 7, GELAP)
            v.box(5, 14, 7, 11, 4, 5, EMAS)  # syiling di dalam
            v.box(2, 17, 2, 4, 7, 15, KAYU)  # penutup tegak di engsel belakang
            v.box(2, 17, 2, 4, 14, 15, EMAS)
            v.box(2, 17, 2, 4, 8, 8, KAYU_D)
        else:
            v.box(2, 17, 4, 14, 7, 7, KAYU_D)  # celah penutup
            v.box(2, 17, 4, 14, 8, 10, KAYU)
            v.box(2, 17, 6, 12, 11, 12, KAYU)
            v.box(2, 17, 6, 12, 12, 12, KAYU_L)  # tepi atas pucat
            v.box(8, 11, 14, 15, 5, 9, EMAS)  # kancing
        bucu = ((v.x <= 3) | (v.x >= 16)) & ((v.y <= 5) | (v.y >= 13))  # sudut emas kecil; sisi kekal kayu
        v.put(bucu & (v.a[..., 3] > 0) & ((v.z <= 1) | (v.z >= 6)), EMAS)
        v.save(name, tona=2)


def lendir(Vol, name, r, h, col, crown=False, squash=0):
    # kubah bertingkat tebal (atas rata) supaya tona jatuh sebagai satah; tiada kilat dicat
    size = 2 * r + 4
    v = Vol(size, size, h + 3 + (7 if crown else 0))
    c = (size - 1) / 2
    rr_, hh = r + squash, h - squash * 2
    t = 3 if r > 12 else 2  # tebal setiap tingkat
    mid, rz = hh * .3, hh * .7
    v.put((np.hypot(v.x - c, v.y - c) <= rr_ * .86) & (v.z == 0), col)
    for z0 in range(1, hh, t):  # profil kubah seperti badan lama, tetapi setiap tingkat rata di atas
        u = max(0, (z0 + t / 2 - mid) / rz)
        k = np.sqrt(max(0, 1 - u * u))
        if k > .2:
            v.put((np.hypot(v.x - c, v.y - c) <= rr_ * k) & (v.z >= z0) & (v.z <= min(hh - 1, z0 + t - 1)), col)
    e = max(1, r // 5)
    for sx in (-1, 1):  # mata tertanam di permukaan depan
        cx = c + sx * r * 0.38
        eye = (abs(v.x - cx) <= e) & (v.z >= hh * 0.36) & (v.z <= hh * 0.36 + 2 * e + 1) & (v.y > c + r * 0.45)
        v.put(eye & (v.a[..., 3] > 0), HITAM)
    if crown:
        top = hh - 1
        ring = np.hypot(v.x - c, v.y - c)
        band = (ring <= 7.5) & (ring >= 5)
        v.put(band & (v.z >= top) & (v.z <= top + 3), EMAS)
        spikes = (abs(v.x - c) < 1.6) | (abs(v.y - c) < 1.6)
        v.put(band & spikes & (v.z > top + 3) & (v.z <= top + 6), EMAS)
    v.save(name, tona=2)


# ---- Fasa 4: pintu masuk Paya dan petempatan ----

def rambut(col):
    def k(v, X, Y, h):  # rambut pendek tanpa janggut, ikut bentuk kepala Pak Besi
        m = v.a[..., 3] > 0
        v.put(m & (v.y < Y - 1) & (abs(v.x - X) > 4.6) & (v.z >= h + 2) & (v.z <= h + 7), col)
        v.put(m & (v.y < Y - 1.5) & (v.z >= h) & (v.z <= h + 7), col)
        rr(v, X, Y - .3, 6.4, 5.2, h + 6, h + 8, col, 3)
        rr(v, X, Y - .5, 5, 4, h + 9, h + 9, col, 2.6)
        for a in (7, 14):
            v.put((v.a[..., 3] > 0) & (v.y > Y + 2) & (v.z == h + 5) & (v.x >= a) & (v.x <= a + 2), col)
    return k


def penduduk_paya(Vol):
    # Nek Siti: tudung putih, baju hijau, kain labuh; Awang: baju kuning, seluar biru, sampin merah
    putih = lambda v, X, Y, h: tudung(v, X, Y, h, (226, 226, 214), (178, 180, 170))
    orang(Vol, "nek", (120, 168, 120), (70, 96, 92), (120, 168, 120), putih, labuh=True, belakang=True)
    orang(Vol, "awang", (232, 190, 92), (72, 84, 116), (168, 62, 58), rambut((52, 40, 38)))


def pondok(Vol):
    # rumah atap nipah: tiang kayu, dinding papan, bumbung jerami bertingkat; tapak sama seperti dahulu
    v = Vol(60, 52, 54)
    for x in (9, 28, 47):
        for y in (9, 24, 39):
            v.box(x, x + 3, y, y + 3, 0, 9, KAYU)
    v.box(6, 53, 6, 45, 9, 10, KAYU)
    v.box(6, 53, 45, 45, 9, 9, KAYU_D)
    v.box(8, 51, 8, 39, 11, 28, KAYU)
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= 11) & (v.z <= 28) & (((v.x % 6 == 2) & ((v.y <= 8) | (v.y >= 39))) | ((v.y % 6 == 2) & ((v.x <= 8) | (v.x >= 51)))), KAYU_D)
    for x in (8, 50):
        for y in (8, 38):
            v.box(x, x + 1, y, y + 1, 11, 28, KAYU_L)
    v.box(25, 34, 39, 40, 11, 24, KAYU_L)  # pintu
    v.box(27, 32, 40, 40, 11, 22, GELAP)
    for x in (12, 40):  # tingkap bercahaya suam
        v.box(x, x + 7, 39, 40, 16, 23, KAYU_L)
        v.box(x + 1, x + 6, 40, 40, 17, 22, (255, 222, 130))
    for x in (7, 52):
        v.box(x, x, 18, 27, 16, 23, KAYU_L)
        v.box(x, x, 19, 26, 17, 22, (255, 222, 130))
    for i in range(5):  # tangga
        v.box(25, 34, 46 + i, 47 + i, 0, 9 - 2 * i, KAYU_L if i % 2 else KAYU)
    Y = 23.5
    for x in (8, 51):  # tebar layar anyaman buluh
        m = (abs(v.x - x) <= 1) & (v.z >= 29) & (v.z <= 27 + (20 - abs(v.y - Y)) * .95)
        v.put(m, BULUH)
        v.put(m & ((v.z % 3 == 0) | ((v.y + v.z) % 6 == 0)), BULUH_D)
    # bumbung jerami: cerun berbaris, cucur bertingkat di bawah (satu lapis terjulur lebih jauh)
    atap(v, 29.5, Y, 27, 20, 30, 1.0, BULUH, BULUH_D, 64, 4)
    d = abs(v.y - Y)
    cucur = (abs(v.x - 29.5) <= 28) & (d > 17) & (d <= 23) & (v.z >= 27 + (23 - d) * 1.0) & (v.z <= 29 + (23 - d) * 1.0)
    v.put(cucur, BULUH)
    v.put(cucur & (v.z <= 27 + (23 - d) * 1.0 + .5), BULUH_D)
    v.save("house_attap", tona=2)


def sampan(Vol):
    v = Vol(22, 54, 12)
    for y in range(54):
        t = abs(y - 26.5) / 27
        w, z = 9.5 * (1 - t ** 3), int(5 * t ** 3)
        s = (v.y == y) & (abs(v.x - 10.5) <= w)
        v.put(s & (v.z >= z) & (v.z <= z + 5), KAYU)
        v.put(s & (v.z >= z + 4) & (v.z <= z + 5), KAYU_L)  # bibir terang
        if t < 0.88:
            dalam = (v.y == y) & (abs(v.x - 10.5) <= w - 2)
            v.a[dalam & (v.z >= z + 2)] = 0
            v.put(dalam & (v.z == z + 1), GELAP)  # lubang gelap
    for y in (16, 34):  # dua bangku
        v.box(3, 18, y, y + 2, 4, 5, KAYU)
    v.save("sampan", tona=2)


# ---- Fasa 5: bakau, kolam teratai dan titian ----

def kubah(v, cx, cy, rx, ry, hh, col, t=2, z0=0):
    """Kubah bertingkat tebal (atas rata) dengan tapak bujur."""
    mid, rz = hh * .3, hh * .7
    v.put((((v.x - cx) / (rx * .86)) ** 2 + ((v.y - cy) / (ry * .86)) ** 2 <= 1) & (v.z == z0), col)
    for a in range(1, hh, t):
        u = max(0, (a + t / 2 - mid) / rz)
        k = np.sqrt(max(0, 1 - u * u))
        if k > .2:
            v.put((((v.x - cx) / (rx * k)) ** 2 + ((v.y - cy) / (ry * k)) ** 2 <= 1) & (v.z >= z0 + a) & (v.z <= z0 + min(hh - 1, a + t - 1)), col)


def bakau(Vol):
    # bakau: akar jangkang ramping; bakau tua: akar lebar bersilang. Daun gelap, hujung terang sedikit.
    for name, n, reach, tebal, lobes, tips, seed in (
            ("bakau", 6, 13, 1.1, ((0, 0, 30, 13, 4.5), (-7, 5, 34, 8.5, 4), (7, -4, 35, 8.5, 4)), ((-6, 6, 38), (6, -3, 39)), 2),
            ("bakau_tua", 10, 18.5, 1.5, ((0, 0, 30, 16, 5), (-8, 6, 35, 10, 4.5), (8, -5, 36, 10, 4.5), (2, 1, 39, 8, 4)), ((-7, 7, 39),), 3)):
        v = Vol(42, 42, 44)
        c = 20.5
        for k in range(n):  # akar melengkung dari batang ke air, celah air kekal terbuka
            t = k * 2 * np.pi / n + seed + (k % 2) * .25
            far = reach * (1 if k % 2 == 0 else .78)
            for u in np.linspace(0, 1, 40):
                r, z = 2.5 + far * u, 15 * (1 - u * u) + (k % 3)
                sx = c + np.cos(t + (u * .5 if name == "bakau_tua" else 0)) * r
                sy = c + np.sin(t + (u * .5 if name == "bakau_tua" else 0)) * r
                v.put((np.hypot(v.x - sx, v.y - sy) <= tebal) & (abs(v.z - z) <= 1), KAYU)
        v.cyl(c, c, 2.6 if name == "bakau" else 3.2, 12, 28, KAYU)
        v.put((np.hypot(v.x - c, v.y - c) <= 3.3) & (v.z % 5 == 0) & (v.z >= 13) & (v.z <= 27), KAYU_D)
        for dx, dy, cz, R, rz in lobes:
            lobus(v, c + dx, c + dy, cz, R, rz, SEMAK)
        for dx, dy, z in tips:  # hujung pucuk muda, kecil
            lobus(v, c + dx, c + dy, z + 1, 3.2, 1.5, DAUN)
        v.save(name, tona=2)


def mensiang(Vol):
    # tiga rumpun bilah bertangga; celah di antara rumpun supaya air kelihatan
    v = Vol(18, 18, 20)
    for cx, cy, top in ((5, 6, 16), (12, 5, 13), (9, 12, 18)):
        for i, (dx, dy) in enumerate(((0, 0), (1, 1), (-1, 1), (1, -1), (0, 2))):
            h = top - i * 2
            v.box(cx + dx, cx + dx, cy + dy, cy + dy, 0, h, SEMAK if i % 2 else DAUN)
        v.box(cx, cx + 1, cy, cy, top + 1, top + 3, KAYU)  # kepala buah
    v.save("mensiang", tona=2)


def teratai(Vol):
    # daun gelap bertakuk, kelopak krim padat, putik emas kecil
    v = Vol(20, 20, 11)
    c = 9.5
    ang = np.arctan2(v.y - c, v.x - c)
    pad = (np.hypot(v.x - c, v.y - c) <= 8.6) & ~((ang > .9) & (ang < 1.5))
    v.put(pad & (v.z <= 1), SEMAK)
    v.put(pad & (v.z == 1) & (np.hypot(v.x - c, v.y - c) > 7.6), SEMAK_D)
    for r0, z0, n, rr_ in ((3.4, 2, 6, 2.1), (1.8, 4, 5, 1.7)):
        for k in range(n):
            t = k * 2 * np.pi / n + z0
            v.put((np.hypot(v.x - c - np.cos(t) * r0, v.y - c - np.sin(t) * r0) <= rr_) & (v.z >= z0) & (v.z <= z0 + 2), GADING)
    v.box(9, 10, 9, 10, 6, 7, EMAS)
    v.save("teratai", tona=2)


def akar_halang(Vol):
    # tumbuhan akar ungu yang padat merentang laluan selatan; tunas hijau bercahaya kekal
    v = Vol(44, 18, 26)
    rng = np.random.default_rng(9)
    for k in range(14):
        x0, w, h, ph = rng.uniform(4, 40), rng.uniform(4, 10), rng.uniform(10, 23), rng.uniform(5, 12)
        for u in np.linspace(0, np.pi, 50):
            v.put(np.sqrt((v.x - x0 - np.cos(u) * w) ** 2 + (v.y - ph - np.sin(u * 2) * 3) ** 2 + (v.z - np.sin(u) * h) ** 2) <= 2.1, MANGGIS if k % 3 == 0 else (92, 48, 74))
    v.box(2, 41, 5, 12, 0, 2, (92, 48, 74))  # tapak berselirat rapat
    for k in range(12):
        x, y, z = rng.integers(3, 40), rng.integers(3, 14), rng.integers(4, 20)
        v.put((abs(v.x - x) <= 1) & (abs(v.y - y) <= 1) & (abs(v.z - z) <= 1) & (v.a[..., 3] > 0), (170, 232, 90))
    v.save("akar", tona=2)


def makhluk_paya(Vol):
    LUMPUR = (150, 112, 74)  # lumpur suam
    for name, q in (("lumpur", 0), ("lumpur_squash", 1)):
        v = Vol(22, 22, 14)
        kubah(v, 10.5, 10.5, 9 + q, 9 + q, 11 - 2 * q, LUMPUR)
        for sx in (-1, 1):  # mata
            cx = 10.5 + sx * 3.4
            v.put((abs(v.x - cx) <= 1) & (v.z >= 4) & (v.z <= 6) & (v.y > 14) & (v.a[..., 3] > 0), HITAM)
        for x, y in ((7, 8), (13, 6)):  # gelembung di atas
            v.box(x, x + 1, y, y + 1, 9 - 2 * q, 10 - 2 * q, LUMPUR)
        v.save(name, tona=2)
    for name, q in (("katak", 0), ("katak_squash", 1)):  # badan daun sejuk, perut krim
        v = Vol(22, 22, 14)
        c = 10.5
        for s in (-1, 1):
            kubah(v, c + s * 7, c - 3, 3, 5, 4, SEMAK)  # kaki belakang
            v.box(c + s * 6 - 1, c + s * 6 + 1, 15, 18, 0, 1, SEMAK)
        kubah(v, c, c, 7.4 + q * .5, 8, 9 - 2 * q, DAUN)
        v.put((v.a[..., 3] > 0) & (v.z <= 2) & (v.y > c + 3), GADING)
        for s in (-1, 1):
            kubah(v, c + s * 4, c + 4, 2.6, 2.6, 3, DAUN, z0=7 - 2 * q)
            v.put((abs(v.x - c - s * 4) <= 1) & (v.y >= c + 5) & (v.z >= 8 - 2 * q) & (v.z <= 9 - 2 * q) & (v.a[..., 3] > 0), HITAM)
        v.save(name, tona=2)



# ---------------- AD01 fasa 6: Sarang Buaya dan ganjaran ----------------
KELULI, KELULI_D = (140, 156, 176), (86, 100, 122)  # keluli: ramp kelengkapan dalam TONA (sama seperti tools/rupa.py)
PAYA, PAYA_D = (40, 140, 132), (22, 84, 86)  # kain/logam paya
ANGIN = (58, 150, 146)  # batu azimat angin: ramp hijau air guru
GIGI = (255, 243, 214)  # gigi krim, satu tona di atas sisik
MULUT = (178, 74, 70)  # merah pudar


def buaya(Vol):
    """Buaya Putih: sisik krim dengan rabung dan kaki kelabu batu (sama dengan Baju Sisik Putih).

    Bentuk, rahang, kaki dan arah muka sama seperti jalur lama; hanya warna bahan.
    """
    for name, step, jaw in (("buaya", 0, 0), ("buaya_walk", 3, 0), ("buaya_open", 0, 4)):
        v = Vol(34, 72, 20)
        c = 16.5
        for i, y in enumerate((22, 42)):
            for s in (-1, 1):
                k = step * s * (1 if i else -1)
                v.box(c + s * 9 - 2, c + s * 9 + 2, y - 2 + k, y + 3 + k, 0, 4, BATU)
                v.box(c + s * 10 - 2, c + s * 10 + 2, y + 2 + k, y + 5 + k, 0, 1, BATU)
        for y in range(2, 22):  # ekor
            r = 1.6 + (y - 2) * 0.3
            v.put((v.y == y) & (abs(v.x - c - np.sin(y * 0.3 + step) * (22 - y) * 0.16) <= r) & (v.z >= 1) & (v.z <= 3 + r), GADING)
        v.ell(c, 32, 5, 9, 17, 6.4, GADING)
        v.put((v.a[..., 3] > 0) & (v.z <= 2) & (v.y > 18) & (v.y < 48), BATU)  # perut gelap di tanah
        for y in range(6, 46, 4):  # rabung sisik belakang
            col = v.a[:, y, 16, 3]
            top = int(np.nonzero(col)[0].max()) if col.any() else 3
            for s in (-1, 1):
                v.box(c + s * 2.5 - 1, c + s * 2.5 + 1, y, y + 1, top - 1, top + 1, BATU)
        v.ell(c, 49, 6, 7.5, 6, 5, GADING)
        v.box(12, 21, 50, 67, 2, 4, GADING)  # rahang bawah
        v.box(12, 21, 50, 67, 5 + jaw, 7 + jaw, GADING)
        if jaw:
            v.box(13, 20, 49, 65, 5, 5, MULUT)
            for y in range(53, 67, 4):
                for x in (12, 20):
                    v.box(x, x + 1, y, y + 1, 3 + jaw, 4 + jaw, GIGI)
        for s in (-1, 1):
            v.ell(c + s * 4.5, 50, 10 + jaw / 2, 2.4, 2.8, 2.6, GADING)
            v.box(c + s * 5.5 - 1, c + s * 5.5 + 1, 51, 53, 9 + jaw // 2, 11 + jaw // 2, TANJAK)  # mata merah sumpahan
            v.box(c + s * 2.5 - .5, c + s * 2.5 + .5, 65, 66, 8 + jaw, 8 + jaw, HITAM)
        v.save(name, tona=2)


def ganjaran(Vol):
    """Ganjaran dan barang beg: bentuk lama, bahan AD01 tiga tona (logam, kain, kayu).

    Barang dibaring atas tanah; frame(0) yang sama jadi ikon dalam beg. tona=1 untuk barang leper (butiran halus kekal), tona=2 untuk barang bulat.
    """
    v = Vol(10, 10, 9)
    v.put((np.hypot(v.x - 4.5, v.z - 4) <= 4) & (abs(v.y - 4.5) <= 1), EMAS)
    v.put((np.hypot(v.x - 4.5, v.z - 4) <= 1.6) & (abs(v.y - 4.5) <= 1), EMAS_D)
    v.save("coin", tona=1)

    v = Vol(10, 10, 8)
    v.ell(4.5, 4.5, 2.5, 4.5, 4.5, 3, DAUN)  # bungkus daun
    v.ell(4.5, 4.5, 5, 3, 3, 2, GADING)
    v.save("kuih", tona=2)  # bulat: buang bintik tunggal

    def blade(name, metal, hilt, guard, wavy=False, wide=1.5, length=15):
        v = Vol(20, 20, 4)
        t = (v.x - v.y) / 2 ** 0.5  # sepanjang bilah
        side = (v.x + v.y - 19) / 2 ** 0.5
        if wavy:
            side = side + np.sin(t * 1.1) * 1.3
        v.put((abs(side) <= wide) & (t > -4) & (t < length - 4) & (v.z >= 1) & (v.z <= 2), metal)
        v.put((abs(side) <= 1.5) & (t <= -4) & (t > -11) & (v.z <= 3), hilt)
        v.put((abs(side) <= 3.4) & (abs(t + 4) <= 1) & (v.z <= 3), guard)
        v.save(name, tona=1)

    blade("parang_lama", BATU, KAYU_D, KAYU, wide=2.2, length=13)  # besi lama kusam
    blade("kelewang", KELULI, KAYU, EMAS)
    blade("keris_pusaka", EMAS, MANGGIS, EMAS_D, wavy=True)
    for name, c, d in (("baju_kulit", KAYU, KAYU_D), ("baju_besi", KELULI, KELULI_D)):
        v = Vol(20, 18, 5)
        v.box(5, 14, 2, 15, 0, 4, c)
        v.box(1, 18, 2, 7, 0, 3, c)
        v.box(8, 11, 2, 4, 2, 4, HITAM)
        v.box(9, 10, 5, 15, 4, 4, d)
        v.box(5, 14, 11, 12, 3, 4, d)
        v.save(name, tona=1)
    for name, c in (("azimat_angin", ANGIN), ("azimat_darah", TANJAK)):
        v = Vol(16, 18, 5)
        r = np.hypot(v.x - 7.5, v.y - 6)
        v.put((r <= 6.4) & (r >= 4.4) & (v.z <= 1), KAYU)  # tali
        r = np.hypot(v.x - 7.5, v.y - 12)
        v.put((r <= 4.6) & (v.z <= 3), EMAS)
        v.put((r <= 2.8) & (v.z <= 4), c)
        v.save(name, tona=1)
    v = Vol(14, 14, 13)
    v.ell(6.5, 6.5, 5, 6, 6, 5.8, DAUN)  # kelapa muda
    v.box(4, 9, 4, 9, 10, 11, GADING)
    v.box(7, 8, 6, 7, 11, 12, TANJAK)  # straw
    v.save("air_kelapa", tona=2)  # bulat: buang bintik tunggal


def ganjaran_paya(Vol):
    v = Vol(20, 20, 4)  # sundang
    t, side = (v.x - v.y) / 2 ** 0.5, (v.x + v.y - 19) / 2 ** 0.5
    v.put((abs(side) <= 1.8 + (t + 4) * 0.13) & (t > -4) & (t < 11) & (v.z >= 1) & (v.z <= 2), KELULI)
    v.put((side > 0.8 + (t + 4) * 0.13) & (abs(side) <= 1.8 + (t + 4) * 0.13) & (t > -4) & (t < 11) & (v.z == 2), PAYA)  # mata hijau air
    v.put((abs(side) <= 1.5) & (t <= -4) & (t > -11), PAYA_D)
    v.put((abs(side) <= 3.6) & (abs(t + 4) <= 1), EMAS)
    v.save("sundang_buaya", tona=1)
    v = Vol(20, 18, 5)  # sisik buaya putih: krim dengan petak batu, sama seperti rupa dipakai
    v.box(5, 14, 2, 15, 0, 4, GADING)
    v.box(1, 18, 2, 7, 0, 3, GADING)
    v.box(8, 11, 2, 4, 2, 4, HITAM)
    v.put((v.a[..., 3] > 0) & (v.y > 4) & ((v.x // 2 + v.y // 2) % 2 == 0) & (v.z >= 3), BATU)
    v.save("baju_sisik", tona=1)
    v = Vol(16, 18, 5)
    r = np.hypot(v.x - 7.5, v.y - 6)
    v.put((r <= 6.4) & (r >= 4.4) & (v.z <= 1), SEMAK)
    r = np.hypot(v.x - 7.5, v.y - 12)
    v.put((r <= 4.6) & (v.z <= 3), KAYU_L)
    v.put((r <= 2.8) & (v.z <= 4), (226, 255, 120))  # cahaya kelip kekal terang
    v.save("azimat_kelip", tona=1)
    v = Vol(12, 12, 13)
    v.cyl(5.5, 5.5, 5, 0, 6, GENTING)  # tempayan tanah liat
    v.cyl(5.5, 5.5, 3, 7, 9, GENTING)
    v.cyl(5.5, 5.5, 3.6, 10, 11, DAUN)
    v.put((np.hypot(v.x - 5.5, v.y - 5.5) <= 5) & (v.z == 3), EMAS)
    v.save("ubat_akar", tona=2)  # bulat: buang bintik tunggal
