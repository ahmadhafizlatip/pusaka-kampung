"""Jana data/map_jeti.json (Bab 5: Tambang Terakhir). Ikut reka-bab3-6.md, Fasa 5.

Petak 48 x 48, asal (0,0) kiri atas, timur +x, selatan +y, pusat petak (16x+8, 16y+8), julat termasuk hujung.
Tile: x sempadan pejal (pokok)  ~ air dalam (pejal)  m lumpur tebing  e papan jeti  , lorong tanah
      r lantai gua  R dinding gua (pejal)  z tangga batu  a air cetek kolam (boleh dilalui)  o pelantar kering
Tiga ruang dari selatan ke utara: Jeti Lama (y27-43), gua pasang surut (y17-25), kolam belut (y4-15).
"""
import json, math, random
from collections import deque
from pathlib import Path

random.seed(55)
N, T = 48, 16
g = [["x"] * N for _ in range(N)]
W = lambda x: x * T + 8  # pusat petak dalam unit dunia


def fill(x0, x1, y0, y1, t):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = t


# ---- Jeti Lama ----
fill(5, 42, 27, 33, "~")                     # sungai di depan jeti
fill(5, 42, 34, 43, "m")                     # tebing lumpur
fill(9, 15, 32, 33, "m")                     # tebing menonjol di bawah pondok
fill(7, 41, 37, 39, "e")                     # titian papan melintang (y38)
fill(28, 32, 37, 39, "m")                    # papan reput: dua jejak di lumpur (30,38)
fill(11, 13, 34, 36, "e")                    # cabang ke pondok
fill(34, 36, 35, 36, "e")                    # cabang ke buritan
fill(23, 25, 26, 36, "e")                    # jeti tambang ke pintu gua (tambatan sampan di 24,29)
fill(23, 25, 40, 47, ",")                    # lorong dari tepi selatan (jalan dari Kampung)
# ---- gua pasang surut ----
fill(4, 43, 16, 26, "R")
fill(5, 42, 17, 25, "r")
fill(22, 26, 26, 26, "r")                    # mulut gua
fill(23, 25, 26, 26, "e")
for x, y in ((5, 17), (6, 17), (42, 17), (41, 17), (5, 25), (42, 25)):
    g[y][x] = "R"                            # sudut gua dibulatkan
fill(23, 25, 16, 21, "z")                    # tangga batu ke kolam (ditenggelami air pasang sehingga palang selaras)
# ---- kolam belut ----
fill(9, 38, 3, 16, "R")
fill(10, 37, 4, 15, "a")
for cx, cy in ((15, 10), (24, 7), (32, 11)):  # tiga pelantar kering 5 x 5
    fill(cx - 2, cx + 2, cy - 2, cy + 2, "o")
fill(23, 25, 16, 16, "z")

objs = []


def add(t, x, y, **k):
    objs.append({"type": t, "x": round(x), "y": round(y), **k})


# jeti
add("papan", W(21) + 6, W(45), turn=90)
add("pondok_tambang", W(12), 32 * T + 10)                   # pondok tambang atas tebing
add("daftar", W(12), 34 * T + 12)                           # meja daftar di serambi pondok
add("dulang", W(14) + 2, 34 * T + 12)                       # dulang barang pulang
add("loceng", W(31) + 4, 36 * T + 4)                        # tiang loceng, tali putus
add("buritan", W(35), 34 * T + 10)                          # buritan sampan lama terbalik, senarai banjir
add("tambat", W(22) + 6, W(30))                             # tiang tambatan di tepi jeti
add("sampan", W(24), W(29), turn=90, hilang="sampan_lepas")   # sampan melintang: hanyut bila tali putus
add("sampan", W(31), 29 * T + 4, turn=60, muncul="sampan_lepas")
for x, y in ((22.4, 27), (22.4, 33), (25.6, 27), (25.6, 33), (6.6, 36.6), (41.4, 36.6), (10.6, 34.3), (36.6, 34.6)):
    add("tiang_jeti", x * T + 8, y * T + 8)
add("air_pasang", W(24), 16 * T + 48, hide=True, hilang="aras_palang")   # air pasang menutup tangga (pejal; dilukis dalam render.js)
# gua
for nama, x in (("kiri", 10), ("tengah", 21), ("kanan", 38)):
    add("palang_gua", W(x), 21 * T + 6, palang=f"palang_{nama}")
    add("batu_takuk", W(x), 20 * T + 2, takuk=f"palang_{nama}")
for x, y, t in ((7, 24, 0), (40, 24, 90), (15, 18, 45), (32, 18, 0), (28, 24, 90)):
    add("batu_lumut", W(x), W(y), turn=t)
# kolam
add("jeriji", W(24), 3 * T + 14)                            # jeriji salur dari balai (terangkat selepas belut tumpas)
add("pintu_bukit", W(35), 3 * T + 14)                       # pintu pintasan ke bukit (Bab 6)
for x, y in ((12, 5), (36, 14), (19, 14), (29, 5)):
    add("batu_lumut", W(x), W(y), turn=45)

# pokok di luar jeti dan gua (tile x), tidak menutup lorong masuk
taken = [(o["x"], o["y"]) for o in objs]
trees = ["bakau", "bakau_tua", "tree_dark", "bush", "palm", "bakau"]
made = tries = 0
while made < 46 and tries < 20000:
    tries += 1
    x, y = random.uniform(0.6, N - 0.6), random.uniform(0.6, N - 0.6)
    cx, cy = int(x), int(y)
    if g[cy][cx] != "x" or any(0 <= cy + b < N and 0 <= cx + a < N and g[cy + b][cx + a] != "x" for a in (-1, 0, 1) for b in (-1, 0, 1)):
        continue
    if 20 <= cx <= 28 and cy >= 43:
        continue
    if any(math.hypot(x * T - a, y * T - b) < 30 for a, b in taken):
        continue
    add(random.choice(trees), x * T, y * T, turn=random.randrange(0, 360, 45))
    taken.append((x * T, y * T)); made += 1

PELANTAR = [[W(15), W(10)], [W(24), W(7)], [W(32), W(11)]]
data = {
    "siang": True, "name": "Jeti Lama", "hari": 5, "tile": T, "ground": ["".join(r) for r in g],
    "spawn": {"x": W(24), "y": W(42)}, "masuk": {"x": W(24), "y": W(42)},
    "larang": ",ez", "zon": {"kolam": [10 * T, 4 * T, 38 * T, 16 * T], "gua": [5 * T, 16 * T, 43 * T, 27 * T]},
    "pelantar": {"pusat": PELANTAR, "separuh": 2.5 * T},
    "exits": [{"x": W(24), "y": 47 * T + 8, "r": 18, "to": "kampung", "tx": 15 * T, "ty": 3 * T},
              {"x": W(35), "y": 4 * T + 8, "r": 14, "to": "bukit", "tx": W(24), "ty": W(42), "needs": "turun_atuk",   # pintasan dua hala (Bab 6)
               "kunci": "Pintu ke bukit berpalang dari dalam."}], "objects": objs,
    "npcs": [{"id": "din", "x": W(24) - 24, "y": W(38)}],
    "enemies": [{"type": "ketam_gua", "x": W(x), "y": W(y), "selepas": "sampan_lepas"} for x, y in ((8, 18), (40, 18))],
    "boss": {"type": "belut_gergasi", "x": W(24), "y": W(12)},
}

# semua tempat penting boleh dicapai dari pintu masuk (sampan dan air pasang diabaikan; dibuka mengikut cerita)
walk = lambda c: c not in "xR~"
seen, q = {(24, 42)}, deque([(24, 42)])
while q:
    x, y = q.popleft()
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c = (x + a, y + b)
        if c not in seen and 0 <= c[0] < N and 0 <= c[1] < N and walk(g[c[1]][c[0]]):
            seen.add(c); q.append(c)
for x, y in [(22, 38), (12, 35), (14, 35), (29, 38), (31, 37), (35, 36), (24, 30), (10, 22), (21, 22), (38, 22), (8, 18), (40, 18),
             (24, 16), (24, 12), (15, 10), (24, 7), (32, 11), (24, 47)]:
    assert (x, y) in seen, ("tak boleh dicapai", x, y)
for x, y in [(12, 35), (14, 35), (29, 38), (31, 37), (35, 36), (24, 30), (10, 22), (21, 22), (38, 22)]:  # titik: satu petak bebas di selatan
    assert walk(g[y + 1][x]), ("titik tanpa ruang selatan", x, y)
Path(__file__).resolve().parents[1].joinpath("data/map_jeti.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek"); print("\n".join(data["ground"]))
