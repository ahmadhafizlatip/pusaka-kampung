"""Rupa Pewaris: badan + bahagian kelengkapan bagi setiap pose, dalam grid hero yang sama (24 x 34 x 32).

Guna: python tools/rupa.py   (selepas make_sprites.py; tidak mengubah assets/sprites)

Setiap bahagian ialah voxel yang ditulis TERAKHIR oleh slot itu semasa hero dibina dalam konteks lalai
(kepala tanjak_merah, baju baju_melayu, pinggang sampin_emas, senjata keris_pusaka). Badan pula dibina sendiri,
lengkap. js/pakaian.js menindan jalur ikut LAPIS (badan -> pinggang -> baju -> senjata -> kepala) sebelum Stack
membina normal, tona dan garis luar, jadi gabungan kawalan sama voxel demi voxel dengan hero_* lama (diuji di bawah).

Paksi: x kanan, y depan (+y), z atas. Pusat badan X=11.5, Y=15.5. Kepala bermula h = 12 + nafas.
Had: z < 32 (penutup kepala), y < 34 (bilah). Warna ialah tona ASAS (lihat TONA dalam js/stacks.js).
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

import ad01 as A
from ad01 import rr
from make_sprites import Vol

OUT = Path(__file__).resolve().parents[1] / "assets" / "rupa"
POSES = (("idle", {}), ("nafas", {"nafas": 1}), ("walk0", {"step": 2}), ("walk1", {"step": -2}), ("attack", {"step": 1, "attack": True}))
LAPIS = ("badan", "pinggang", "baju", "senjata", "kepala")
LALAI = {"kepala": "tanjak_merah", "baju": "baju_melayu", "pinggang": "sampin_emas", "senjata": "keris_pusaka"}
X, Y = 11.5, 15.5

# bahan baharu (tona asas; bayang/terang ditambah dalam TONA js/stacks.js)
KELULI, KELULI_D, KELULI_L = (140, 156, 176), (86, 100, 122), (196, 208, 220)
PAYA, PAYA_D, PAYA_L = (40, 140, 132), (22, 84, 86), (96, 190, 170)
MANGGIS_D = (106, 38, 62)
BATU = A.BATU
BILAH = (222, 230, 236)


class Rekod(Vol):
    """Vol yang mencatat slot terakhir menulis setiap voxel."""
    def __init__(s):
        super().__init__(24, 34, 32)
        s.milik = np.full((32, 34, 24), -1, np.int8)
        s.slot = 0

    def put(s, mask, col):
        super().put(mask, col)
        s.milik[mask] = s.slot


def hero(kit, step=0, attack=False, nafas=0, hanya=None):
    """Bina hero ikut urutan ad01.orang(). kit: slot -> id. hanya: bina slot ini sahaja (badan berdiri sendiri)."""
    v, u = Rekod(), nafas
    on = lambda: v.a[..., 3] > 0
    muka = lambda x0, x1, z0, z1, c, dy=2: v.put(on() & (v.x >= x0) & (v.x <= x1) & (v.z >= z0) & (v.z <= z1) & (v.y > Y + dy), c)
    ctx = dict(v=v, u=u, h=12 + u, step=step, attack=attack, muka=muka, on=on)

    def lapis(slot, fn=None):
        if hanya is not None and slot not in hanya:
            return False
        v.slot = LAPIS.index(slot)
        if fn:
            fn(**ctx)
        return True

    if lapis("badan"):  # kaki, kasut, kain dalam nila (nampak bila pinggang kosong atau bengkung)
        for s, k in ((-1, step), (1, -step)):
            rr(v, X + s * 2.5, Y + k + .5, 2.1, 3.1, 0, 0, A.KASUT)
            rr(v, X + s * 2.5, Y + k, 2.1, 2.1, 1, 3, A.NILA)
            rr(v, X + s * 2.5, Y + k + .5, 2.1, 2.6, 1, 1, A.KASUT)
        rr(v, X, Y, 5.1, 3.7, 3, 7 + u, A.NILA)
    lapis("pinggang", PINGGANG[kit["pinggang"]])
    lapis("baju", BAJU[kit["baju"]][0])
    if lapis("badan"):  # lengan nila kekal untuk semua baju
        for s, k in ((-1, -step), (1, step)):
            if s > 0 and attack:
                continue
            rr(v, X + s * 5.8, Y + k * .8, 1.6, 2.1, 7 + u, 11 + u, A.NILA)
            rr(v, X + s * 5.8, Y + k * .8 + .3, 1.6, 1.8, 5 + u, 6 + u, A.KULIT)
        if attack:
            v.box(16, 18, Y - 1, Y + 6, 9, 11, A.NILA)
            v.box(16, 18, Y + 6, Y + 8, 9, 11, A.KULIT)
    lapis("senjata", SENJATA[kit["senjata"]])
    if BAJU[kit["baju"]][1]:
        lapis("baju", BAJU[kit["baju"]][1])  # bahagian atas lengan (bahu)
    h = 12 + u
    if lapis("badan"):  # kepala, telinga, mata, rambut pendek
        rr(v, X, Y, 6.2, 5, h, h + 7, A.KULIT, 3)
        for s in (-1, 1):
            rr(v, X + s * 6.4, Y - .5, 1.1, 1.5, h + 2, h + 3, A.KULIT)
        muka(8, 9, h + 2, h + 4, A.GELAP)
        muka(14, 15, h + 2, h + 4, A.GELAP)
        rambut(v, h)
    if kit.get("kepala"):
        lapis("kepala", KEPALA[kit["kepala"]])
    return v


def rambut(v, h):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 7), A.GELAP)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1.6) & (v.z >= h + 4) & (v.z <= h + 7), A.GELAP)
    v.put(m & (v.z >= h + 7), A.GELAP)


# ---------------- kepala ----------------
def tanjak_merah(v, h, **_):
    A.tanjak(v, X, Y, h)


def songkok_lis(v, h, **_):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 6), A.GELAP)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1.6) & (v.z >= h + 4) & (v.z <= h + 6), A.GELAP)
    rr(v, X, Y - .3, 6.6, 5.4, h + 6, h + 11, A.HITAM, 3)  # silinder rata, lebih rendah daripada puncak tanjak
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= h + 6) & (v.z <= h + 7) & ((abs(v.x - X) > 5.2) | (abs(v.y - Y + .3) > 4)), A.TANJAK)  # lis merah dua baris


def tengkolok_senja(v, h, **_):
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 6), A.GELAP)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1.6) & (v.z >= h + 4) & (v.z <= h + 6), A.GELAP)
    rr(v, X, Y - .3, 7, 5.7, h + 6, h + 9, A.MANGGIS, 3)
    for i in range(5):  # lipatan kedua naik serong ke kanan belakang
        rr(v, X + 1 + i * .6, Y - 1 - i * .3, 6 - i * .7, 4.6 - i * .5, h + 10 + i, h + 10 + i, A.MANGGIS, 2.6)
    on = v.a[..., 3] > 0
    v.put(on & (v.z >= h + 6) & (v.z <= h + 12) & (v.y > Y) & (v.z - h - 6 == np.floor((v.x - 3) / 3)), A.EMAS)  # tepi emas serong
    v.put(on & (v.z == h + 9) & (v.y < Y - 2), MANGGIS_D)  # lipatan belakang


# ---------------- baju: (badan, bahu selepas lengan) ----------------
def baju_melayu(v, u, muka, **_):
    rr(v, X, Y, 4.7, 3.4, 8 + u, 12 + u, A.NILA)
    muka(11, 12, 9 + u, 11 + u, A.EMAS)


def baju_kulit(v, u, muka, on, **_):
    rr(v, X, Y, 4.7, 3.4, 8 + u, 12 + u, A.NILA)
    rr(v, X, Y, 5.0, 3.7, 8 + u, 12 + u, A.KAYU)  # sikap kulit terbuka di depan
    v.put(on() & (v.z >= 8 + u) & (v.z <= 12 + u) & (v.y > Y + 1) & (abs(v.x - X) < 1.6), A.NILA)
    for x in (8, 14):
        muka(x, x + 1, 10 + u, 10 + u, A.KAYU_L, 3)
    muka(11, 12, 9 + u, 11 + u, A.EMAS, 3)


def baju_besi(v, u, muka, **_):
    rr(v, X, Y, 5.0, 3.7, 8 + u, 12 + u, KELULI)
    muka(8, 15, 8 + u, 8 + u, KELULI_D, 3)  # tepi bawah plat dada


def bahu_besi(v, u, **_):
    for s in (-1, 1):
        rr(v, X + s * 5.7, Y, 2.4, 2.8, 11 + u, 12 + u, KELULI_L)


def baju_sisik(v, u, on, **_):
    rr(v, X, Y, 4.9, 3.6, 8 + u, 12 + u, A.GADING)
    z = v.z - 8 - u
    v.put(on() & (z >= 0) & (z <= 4) & (v.a[..., :3] == A.GADING).all(-1) & (z % 2 == 0) & (((v.x + v.y) // 2 + z // 2) % 2 == 0), BATU)


BAJU = {"baju_melayu": (baju_melayu, None), "baju_kulit": (baju_kulit, None), "baju_besi": (baju_besi, bahu_besi), "baju_sisik": (baju_sisik, None)}


# ---------------- pinggang ----------------
def sampin_emas(v, u, on, **_):
    rr(v, X, Y, 5.1, 3.7, 3, 7 + u, A.EMAS)
    v.put(on() & (v.z >= 3) & (v.z <= 6) & ((v.x // 2 + v.y // 2 + v.z) % 3 == 0) & (v.z % 2 == 0), A.EMAS_D)


def bengkung_manggis(v, u, on, **_):
    rr(v, X, Y, 5.2, 3.8, 5, 7 + u, A.MANGGIS)
    v.put(on() & (v.a[..., :3] == A.MANGGIS).all(-1) & (v.z == 6) & ((v.x + v.y) % 4 < 2), MANGGIS_D)  # jalur bertindih
    v.box(16, 17, Y - 1, Y + 1, 3, 7 + u, A.MANGGIS)  # simpul sisi dan hujung tergantung
    v.box(16, 17, Y - 1, Y + 1, 6, 6, MANGGIS_D)


def sampin_paya(v, u, on, muka, **_):
    rr(v, X, Y, 5.1, 3.7, 3, 7 + u, PAYA)
    v.put(on() & (v.a[..., :3] == PAYA).all(-1) & (v.z == 5) & ((v.x + v.y) % 3 == 0), PAYA_D)
    for x in (7, 15):
        muka(x, x + 1, 3, 4, PAYA_L)


PINGGANG = {"sampin_emas": sampin_emas, "bengkung_manggis": bengkung_manggis, "sampin_paya": sampin_paya}


# ---------------- senjata: bersarung di pinggang, dihunus semasa menyerang ----------------
def keris_pusaka(v, attack, muka, **_):
    if attack:
        v.box(15, 19, Y + 8, Y + 9, 9, 11, A.EMAS)
        for y in range(25, 34):
            w = int(round(np.sin(y * 1.3) * .8))
            v.box(16.5 + w, 17.5 + w, y, y, 9, 10, BILAH)
    for i in range(6):  # sarung serong rapat di pinggang
        muka(X - 3.5 + i, X - 2.5 + i, 4 + i // 2, 5 + i // 2, A.KAYU_D)
    if not attack:
        v.box(X + 2, X + 4, Y + 3, Y + 4, 7, 8, A.KAYU_L)


def parang_lama(v, attack, muka, **_):
    if attack:
        v.box(16, 18, Y + 8, Y + 9, 9, 11, A.KAYU_D)  # hulu kayu, tiada pelindung
        v.box(16, 18, 25, 33, 9, 10, (150, 146, 142))  # bilah lebar, hujung rata
    muka(X - 4, X + 2, 5, 6, A.KAYU)  # sarung kayu polos, mendatar
    if not attack:
        v.box(X + 2, X + 4, Y + 3, Y + 4, 5, 6, A.KAYU_D)


def kelewang(v, attack, muka, **_):
    if attack:
        v.box(15, 19, Y + 8, Y + 9, 9, 11, A.EMAS)  # hulu loyang
        for y in range(25, 34):
            w = int(round((y - 25) ** 2 / 28))  # satu lengkung
            v.box(16.5 + w, 17.5 + w, y, y, 9, 10, BILAH)
    for i in range(8):  # sarung panjang serong ke kiri
        muka(X - 5.5 + i, X - 4.5 + i, 3 + i // 2, 4 + i // 2, A.KAYU)
    muka(X - 5.5, X - 4.5, 3, 4, A.EMAS)
    if not attack:
        v.box(X + 2, X + 4, Y + 3, Y + 4, 7, 8, A.EMAS)


def sundang_buaya(v, attack, muka, **_):
    if attack:
        v.box(15, 19, Y + 8, Y + 9, 9, 11, A.EMAS_D)
        for y in range(25, 34):
            r = .6 + 1.6 * np.sin(np.pi * (y - 24) / 10)  # bilah berbentuk daun
            v.box(17 - r, 17 + r, y, y, 9, 10, (244, 246, 240))
    for i in range(6):  # sarung gelap lebar
        muka(X - 3.5 + i, X - 1.5 + i, 3 + i // 2, 5 + i // 2, A.HITAM)
    if not attack:
        v.box(X + 2, X + 4, Y + 3, Y + 4, 7, 8, A.KAYU_L)


SENJATA = {"parang_lama": parang_lama, "kelewang": kelewang, "keris_pusaka": keris_pusaka, "sundang_buaya": sundang_buaya}
KEPALA = {"tanjak_merah": tanjak_merah, "songkok_lis": songkok_lis, "tengkolok_senja": tengkolok_senja}
SLOT = {**{k: "kepala" for k in KEPALA}, **{k: "baju" for k in BAJU}, **{k: "pinggang" for k in PINGGANG}, **{k: "senjata" for k in SENJATA}}


def jalur(a):
    return np.concatenate(list(a), axis=1)  # (34, 24*32, 4)


def bahagian(item, pose):
    kit = {**LALAI, SLOT[item]: item}
    v = hero(kit, **pose)
    a = v.a.copy()
    a[v.milik != LAPIS.index(SLOT[item])] = 0
    return a


def badan(pose):
    return hero(LALAI, hanya=("badan",), **pose).a


def gabung(kit, pose):
    """Sama seperti js/pakaian.js: tindan ikut LAPIS."""
    out = badan(pose).copy()
    parts = {SLOT[i]: bahagian(i, pose) for i in kit.values() if i}
    for slot in LAPIS[1:]:
        if slot in parts:
            p = parts[slot]
            m = p[..., 3] > 0
            out[m] = p[m]
    return out


def lama(pose):
    """hero_* asal daripada ad01.orang()."""
    got = {}

    class V(Vol):
        def save(s, name, **k):
            got["a"] = s.a

    A.orang(V, "hero", baju=A.NILA, seluar=A.NILA, sampin=A.EMAS, corak=A.EMAS_D, kepala=A.tanjak, **pose)
    return got["a"]


# ---------------- ikon beg (barang baharu; tona=1 seperti keris_pusaka, baju_kulit dalam sprites.json) ----------------
def ikon():
    out = {}

    def simpan(name, v):
        Image.fromarray(jalur(v.a)).save(OUT / f"ikon_{name}.png")
        out[name] = {"w": v.w, "l": v.l, "h": v.h, "tona": 1}  # AD01: tiga tona seperti ikon beg dalam sprites.json

    v = Vol(18, 18, 8)  # tanjak terlipat
    v.put((np.hypot(v.x - 8.5, v.y - 9) <= 7) & (v.z <= 2), A.TANJAK)
    for i in range(5):
        v.put((np.hypot(v.x - 10 - i * .7, v.y - 8) <= 4 - i * .6) & (v.z == 3 + i), A.TANJAK)
    v.put((np.hypot(v.x - 8.5, v.y - 9) <= 7) & (v.z == 2) & (v.x - v.y > 2) & (v.x - v.y < 4), A.TANJAK_D)
    simpan("tanjak_merah", v)
    v = Vol(18, 18, 8)
    v.put((np.hypot(v.x - 8.5, v.y - 8.5) <= 6.5) & (v.z <= 6), A.HITAM)
    v.put((np.hypot(v.x - 8.5, v.y - 8.5) <= 6.5) & (np.hypot(v.x - 8.5, v.y - 8.5) > 5) & (v.z <= 1), A.TANJAK)
    simpan("songkok_lis", v)
    v = Vol(18, 18, 9)
    v.put((np.hypot(v.x - 8.5, v.y - 9) <= 7) & (v.z <= 2), A.MANGGIS)
    for i in range(5):
        v.put((np.hypot(v.x - 10 - i * .6, v.y - 8 + i * .3) <= 5 - i * .7) & (v.z == 3 + i), A.MANGGIS)
    v.put((v.a[..., 3] > 0) & (abs(v.x - v.y - 1) < 1), A.EMAS)
    simpan("tengkolok_senja", v)
    v = Vol(20, 18, 5)  # baju melayu dibentang (sama bentuk ikon baju lama)
    v.box(5, 14, 2, 15, 0, 4, A.NILA)
    v.box(1, 18, 2, 7, 0, 3, A.NILA)
    v.box(8, 11, 2, 4, 2, 4, A.GELAP)
    v.box(9, 10, 6, 12, 4, 4, A.EMAS)
    simpan("baju_melayu", v)
    for name, c, d in (("sampin_emas", A.EMAS, A.EMAS_D), ("bengkung_manggis", A.MANGGIS, MANGGIS_D), ("sampin_paya", PAYA, PAYA_L)):
        v = Vol(20, 14, 4)
        v.box(2, 17, 3, 10, 0, 2, c)
        v.put((v.a[..., 3] > 0) & ((v.x // 2 + v.y // 2) % 3 == 0) & (v.z == 2), d)
        if name == "bengkung_manggis":
            v.box(14, 17, 8, 13, 0, 3, c)
        simpan(name, v)
    v = Vol(16, 16, 4)
    r = np.hypot(v.x - 7.5, v.y - 7.5)
    v.put((r <= 6.6) & (r >= 4.8) & (v.z <= 1), A.KAYU_L)
    v.put((r <= 5.2) & (r >= 3.6) & (v.z >= 2) & (v.z <= 3), A.KAYU)
    simpan("gelang_rotan", v)
    for name, sole, tali in (("capal_kulit", A.KAYU, A.KAYU_D), ("capal_titi", A.HITAM, A.SEMAK)):
        v = Vol(18, 18, 4)
        for x0 in (4.5, 12.5):
            v.put((((v.x - x0) / 2.6) ** 2 + ((v.y - 9) / 6.4) ** 2 <= 1) & (v.z <= 1), sole)
            v.put((abs(v.x - x0) <= 2.4) & (abs((v.y - 9) - (v.x - x0)) <= .8) & (v.z == 2), tali)
            v.put((abs(v.x - x0) <= 2.4) & (abs((v.y - 9) + (v.x - x0)) <= .8) & (v.z == 2), tali)
        simpan(name, v)
    return out


# ---------------- sprite tambahan: guru baharu dan sasaran latihan (gaya AD01, tona=1) ----------------
def semutar(v, X, Y, h):
    """Ikat kepala kain manggis dengan simpul di belakang, rambut disanggul."""
    m = v.a[..., 3] > 0
    v.put(m & (v.y < Y - 1) & (v.z >= h) & (v.z <= h + 7), A.GELAP)
    v.put(m & (abs(v.x - X) > 5) & (v.y < Y + 1.6) & (v.z >= h + 4) & (v.z <= h + 7), A.GELAP)
    rr(v, X, Y - .2, 6.7, 5.5, h + 5, h + 7, A.MANGGIS, 3)
    rr(v, X, Y - .4, 5.2, 4.2, h + 8, h + 8, A.GELAP, 3)
    v.box(X - 1, X + 1, Y - 7, Y - 5, h + 4, h + 7, A.MANGGIS)  # simpul
    v.box(X - 1, X, Y - 7, Y - 6, h, h + 3, A.MANGGIS)  # hujung kain
    on = v.a[..., 3] > 0
    v.put(on & (v.z == h + 6) & (v.y > Y + 1) & ((v.x + v.z) % 4 == 0), MANGGIS_D)


def tambahan():
    out = {}

    class V(Vol):
        def save(s, name, tona=1, **k):
            Image.fromarray(jalur(s.a)).save(OUT / f"{name}.png")
            out[name] = {"w": s.w, "l": s.l, "h": s.h, "tona": tona}

    A.orang(V, "limah", A.HITAM, A.HITAM, A.MANGGIS, semutar, corak=A.EMAS)
    v = V(14, 14, 22)  # sasaran jerami: tiang kayu, berkas jerami, dua ikatan
    v.cyl(6.5, 6.5, 1.2, 0, 21, A.KAYU)
    v.put(((v.x - 6.5) ** 2 + (v.y - 6.5) ** 2) / 4.6 ** 2 + ((v.z - 13) / 7) ** 2 <= 1, A.BULUH)
    v.put((v.a[..., 3] > 0) & ((v.z == 10) | (v.z == 16)) & (np.hypot(v.x - 6.5, v.y - 6.5) > 2), A.KAYU_D)
    v.box(6, 7, 5, 8, 19, 21, A.KAYU)
    v.save("jerami", tona=1)
    return out


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    rows = lambda f: np.concatenate([jalur(f(p)) for _, p in POSES], axis=0)
    Image.fromarray(rows(badan)).save(OUT / "badan.png")
    for item in SLOT:
        Image.fromarray(rows(lambda p: bahagian(item, p))).save(OUT / f"{item}.png")
    # kawalan: gabungan lalai mesti sama voxel demi voxel dengan hero_* lama
    for n, p in POSES:
        assert np.array_equal(gabung(LALAI, p), lama(p)), f"rupa kawalan tak sama: {n}"
    meta = {"w": 24, "l": 34, "h": 32, "tona": 1, "pose": [n for n, _ in POSES], "lapis": LAPIS, "bahagian": SLOT, "ikon": ikon(), "sprite": tambahan()}
    (OUT / "rupa.json").write_text(json.dumps(meta, indent=1))
    print(len(SLOT), "bahagian x", len(POSES), "pose; kawalan sama dengan hero lama")
