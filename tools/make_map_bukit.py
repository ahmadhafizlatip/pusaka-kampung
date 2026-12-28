"""Jana data/map_bukit.json dan data/map_asing.json (Bab 6: Bayang Hari Ketujuh). Ikut reka-bab3-6.md, Fasa 6.

Petak 48 x 48, asal (0,0) kiri atas, timur +x, selatan +y, pusat petak (16x+8, 16y+8), julat termasuk hujung.
Tile: R dinding batu (pejal)  r lantai gua  ~ air dalam (pejal)  e jambatan papan  o batu rata dasar perigi
Dua ruang: Perut Bukit (x4-43 y22-43: ukiran atuk, tiga penahan sepanjang y30) dan dasar perigi (x9-38 y3-20:
batu mata air, tiga tiang, tuil, sampan di air timur, galeri Tok dan Din di seberang salur y4).
Jeti asing (24 x 14): latar adegan selepas kredit sahaja, tiada pintu keluar.
"""
import json, random
from collections import deque
from pathlib import Path

random.seed(66)
N, T = 48, 16
g = [["R"] * N for _ in range(N)]
W = lambda x: x * T + 8  # pusat petak dalam unit dunia


def fill(x0, x1, y0, y1, t):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = t


# ---- Perut Bukit ----
fill(23, 25, 40, 47, "r")                    # lorong masuk dari pintu bukit (Jeti Lama)
fill(17, 31, 33, 43, "r")                    # dewan ukiran atuk (24,37)
fill(5, 43, 29, 32, "r")                     # cabang sepanjang y30 ke tiga penahan
fill(5, 13, 23, 35, "r")                     # ceruk barat: penahan (9,30), penunggu batu (8,25)
fill(35, 43, 23, 35, "r")                    # ceruk timur: penahan (39,30), penunggu batu (40,25)
for x, y in ((5, 23), (13, 23), (5, 35), (13, 35), (35, 23), (43, 23), (35, 35), (43, 35), (17, 43), (31, 43), (17, 33), (31, 33)):
    g[y][x] = "R"                            # sudut dibulatkan
fill(20, 28, 20, 27, "~")                    # lubang air di bawah jambatan
fill(23, 25, 19, 28, "e")                    # jambatan (24,30) -> (24,19), ditahan pintu utara (24,28)
# ---- dasar perigi ----
fill(10, 36, 5, 19, "O")                     # lantai dasar perigi: papak batu dalam gelang
for x, y in ((10, 5), (11, 5), (10, 6), (36, 5), (35, 5), (36, 6), (10, 19), (11, 19), (10, 18), (36, 19), (35, 19), (36, 18)):
    g[y][x] = "R"
fill(10, 37, 4, 4, "~")                      # salur di kaki galeri
fill(12, 36, 2, 3, "r")                      # galeri Tok dan Din (adegan sahaja; di seberang salur)
fill(37, 38, 4, 14, "~")                     # air luar arena: sampan (37,9) dan salur gua ke timur
fill(39, 42, 8, 10, "~")
fill(23, 25, 19, 19, "e")

objs = []


def add(t, x, y, **k):
    objs.append({"type": t, "x": round(x), "y": round(y), **k})


# Perut Bukit
add("ukiran_atuk", W(24), W(37) - 4)                         # ukiran atuk: tuil, dua anak panah air
for nama, x in (("barat", 9), ("pusat", 24), ("timur", 39)):
    add("penahan", W(x), W(30) - 4, penahan=f"penahan_{nama}")  # ikatan berpintal masuk ke batu
add("pintu_utara", W(24), W(28) - 2, hilang="tiga_ikat")     # pintu ditolak air selepas tiga penahan lepas
for x, y, t in ((7, 33, 0), (11, 27, 45), (37, 27, 90), (41, 33, 45), (19, 35, 0), (29, 41, 90), (21, 31, 45), (28, 31, 0)):
    add("batu_lumut", W(x), W(y), turn=t)                    # batu lembap
for x, y in ((6, 31), (12, 29), (36, 32), (42, 29), (18, 40), (30, 36), (14, 32), (34, 29)):
    add("kulat", W(x), W(y), turn=random.randrange(0, 360, 45))   # kulat gading menandakan cabang
# dasar perigi
add("batu_mata_air", W(24), W(10))                           # batu tengah rata (tidak pejal)
for nama, x, y in (("barat", 16, 14), ("utara", 24, 6), ("timur", 32, 14)):
    add("tiang_arena", W(x), W(y), tiang=f"tiang_{nama}")
add("tuil_perigi", W(12) - 4, W(11))
add("sampan", W(37) + 4, W(9), turn=0, hilang="perigi_pulang")
add("topeng_ombak", W(22), W(3) - 4, muncul="muka_buka", hilang="perigi_pulang")   # topeng di kaki Din

T6 = lambda nama, x: {"type": "batu_hidup", "x": W(x), "y": W(25), "selepas": "amaran"}
PUSAT = [W(24), W(10)]
data = {
    "siang": True, "name": "Perut Bukit", "hari": 7, "tile": T, "ground": ["".join(r) for r in g],
    "spawn": {"x": W(24), "y": W(42)}, "masuk": {"x": W(24), "y": W(42)},
    "larang": ",e", "zon": {"perigi": [10 * T, 5 * T, 37 * T, 20 * T], "perut": [4 * T, 22 * T, 44 * T, 44 * T]},
    "arena": {"pusat": PUSAT, "kaki": [W(24), W(19) - 2], "tepi": [10 * T + 6, 5 * T + 6, 37 * T - 6, 20 * T - 6]},
    "exits": [{"x": W(24), "y": 47 * T + 8, "r": 18, "to": "jeti", "tx": W(35), "ty": 5 * T + 8}], "objects": objs,
    "npcs": [],
    "enemies": [T6("barat", 8), T6("timur", 40)],
    "boss": {"type": "waris_tambang", "x": W(24), "y": W(8)},
}

walk = lambda c: c not in "R~"
seen, q = {(24, 42)}, deque([(24, 42)])
while q:
    x, y = q.popleft()
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c = (x + a, y + b)
        if c not in seen and 0 <= c[0] < N and 0 <= c[1] < N and walk(g[c[1]][c[0]]):
            seen.add(c); q.append(c)
for x, y in [(24, 38), (9, 31), (24, 31), (39, 31), (8, 25), (40, 25), (24, 19), (24, 17), (12, 11), (16, 15), (32, 15), (24, 8), (24, 47)]:
    assert (x, y) in seen, ("tak boleh dicapai", x, y)
assert (24, 3) not in seen and (37, 9) not in seen, "galeri dan sampan mesti di luar jangkauan"
for x, y in [(24, 37), (9, 30), (24, 30), (39, 30), (24, 17)]:  # titik: satu petak bebas di selatan
    assert walk(g[y + 1][x]), ("titik tanpa ruang selatan", x, y)
root = Path(__file__).resolve().parents[1]
root.joinpath("data/map_bukit.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek bukit"); print("\n".join(data["ground"]))

# ---- jeti asing selepas kredit: 24 x 14, sampan (12,8), papan tempat duduk diterbalikkan (12,7) ----
A = [["~"] * 24 for _ in range(24)]   # 24 x 14 dilukis; baris 14-23 air supaya peta segi empat sama (render)
for y in range(0, 6):
    for x in range(24):
        A[y][x] = "m" if y >= 3 else "x"
for x in range(9, 16):
    for y in range(3, 7):
        A[y][x] = "e"                        # jeti kecil yang asing
aobj = [{"type": "sampan", "x": W(12), "y": W(8), "turn": 90}, {"type": "papan_terbalik", "x": W(12), "y": W(7) - 6, "turn": 0}]
for x, y in ((8.6, 6.6), (15.4, 6.6), (8.6, 3.4), (15.4, 3.4)):
    aobj.append({"type": "tiang_jeti", "x": round(x * T + 8), "y": round(y * T + 8)})
for x in (2, 5, 19, 22):
    aobj.append({"type": "bakau", "x": W(x), "y": W(1), "turn": 45 * x % 360})
asing = {"siang": True, "adegan": True, "name": "", "tile": T, "ground": ["".join(r) for r in A], "spawn": {"x": W(12), "y": W(4)}, "masuk": {"x": W(12), "y": W(4)},
         "objects": aobj, "npcs": [], "enemies": [], "exits": []}
root.joinpath("data/map_asing.json").write_text(json.dumps(asing, indent=1))
print("\n".join(asing["ground"]))
