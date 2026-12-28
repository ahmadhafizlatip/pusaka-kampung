"""Jana data/map.json. Lepas dijana, peta boleh diedit terus dengan tangan.

Tile: . rumput  , jalan  ~ air  s pasir  # lantai batu  = jambatan
"""
import json, math, random
from pathlib import Path

random.seed(7)
N = 48
g = [["." for _ in range(N)] for _ in range(N)]
river = lambda y: 26 + 2.2 * math.sin(y / 6)
for y in range(N):
    for x in range(N):
        d = abs(x - river(y))
        if d < 1.8: g[y][x] = "~"
        elif d < 2.9: g[y][x] = "s"
def path(pts):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            for a in (0, 1):
                for b in (0, 1):
                    X, Y = int(x) + a, int(y) + b
                    if g[Y][X] == "~": g[Y][X] = "="
                    elif g[Y][X] != "=": g[Y][X] = ","
path([(7, 31), (14, 31), (21, 30), (33, 30), (38, 24), (38, 13)])
path([(14, 24), (14, 38)])
for y in range(5, 14):
    for x in range(33, 44):
        if random.random() < 0.9: g[y][x] = "#"
for y in range(28, 34):
    for x in range(11, 18):
        if math.hypot(x - 14, y - 30.5) < 3.2: g[y][x] = ","

T = 16
objs = []
def add(t, x, y, **k): objs.append({"type": t, "x": round(x * T), "y": round(y * T), **k})
add("house_red", 9, 25.5); add("house_blue", 19.5, 25.5); add("house_red", 9, 37, turn=180); add("house_blue", 19.5, 37, turn=180)
add("well", 14.8, 30.9); add("anvil", 18.4, 33.2)
for x, y in ((11.5, 29), (17.8, 29), (11.5, 33.4), (23.2, 29.2), (23.2, 32.4), (30.6, 29.2), (36.6, 20), (36.6, 14.5)): add("lamp", x, y)
for x in range(4, 13): add("fence", x + .5, 41.5)
for x in range(16, 24): add("fence", x + .5, 41.5)
for x, y, t in ((34, 6, "pillar"), (43, 6, "pillar"), (34, 13, "pillar_broken"), (43, 13, "pillar"), (34, 9.5, "pillar_broken"), (43, 9.5, "pillar_broken"), (38.5, 5.4, "pillar")): add(t, x, y)
add("chest", 38.7, 7.2, id="pusaka")

taken = [(o["x"] / T, o["y"] / T, 2.8 if "house" in o["type"] else 1.2) for o in objs]
def free(x, y, r):
    X, Y = int(x), int(y)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            if 0 <= X + a < N and 0 <= Y + b < N and g[Y + b][X + a] in "~,#=": return False
    return all(math.hypot(x - a, y - b) > r + c for a, b, c in taken)
def scatter(kinds, n, zone, r):
    made = tries = 0
    while made < n and tries < 6000:
        tries += 1
        x, y = random.uniform(1, N - 1), random.uniform(1, N - 1)
        if zone(x, y) and free(x, y, r):
            add(random.choice(kinds), x, y, turn=random.randrange(0, 360, 45)); taken.append((x, y, r)); made += 1
edge = lambda x, y: min(x, y, N - x, N - y) < 2.6
village = lambda x, y: 5 < x < 23 and 22 < y < 41
scatter(["tree", "tree_dark"], 90, edge, .8)
scatter(["palm"], 16, lambda x, y: 2.6 < abs(x - river(y)) < 4.6, 1)
scatter(["tree", "tree_dark", "tree"], 44, lambda x, y: x > 30 and not (14 < y < 28 and 33 < x < 43), 1.1)
scatter(["tree", "palm"], 26, lambda x, y: x < 23 and not village(x, y), 1.1)
scatter(["bush", "rock"], 50, lambda x, y: True, .7)

# jalan ke Paya Kelip-kelip (ditambah selepas taburan supaya bahagian lain kekal)
for y in range(38, N):
    for x in (14, 15): g[y][x] = ","
objs[:] = [o for o in objs if not (12.6 < o["x"] / T < 17.4 and o["y"] / T > 38 and o["type"] != "fence")]
add("papan", 17, 44)

# AD01: simpang perigi. Objek pejal cuma bertukar rupa di tempat sama; "rumpun" tiada perlanggaran.
def tukar(x, y, t, **k):
    o = next(o for o in objs if (o["x"], o["y"]) == (x, y)); o["type"] = t; o.update(k)
for x, y in ((184, 464), (285, 464), (184, 534), (371, 467), (371, 518)): tukar(x, y, "pelita")
tukar(203, 408, "pisangb", turn=0); tukar(204, 565, "semak")
tukar(345, 538, "pisang", turn=0, r=6); tukar(88, 488, "raya")
for x, y in ((196, 440), (262, 452), (176, 478), (272, 520), (262, 556), (326, 466)): add("rumpun", x / T, y / T, turn=(x * 7) % 360 // 45 * 45)

# jalan barat ke Bendang Tiga Parit (Bab 3): jalan sedia ada (baris 31-32) disambung ke tepi peta; pokok di lorong
# dibuang. Ditambah selepas taburan supaya objek lain kekal.
for y in (31, 32):
    for x in range(0, 8): g[y][x] = ","
objs[:] = [o for o in objs if not (o["x"] / T < 8 and 30.2 < o["y"] / T < 33.8 and o["type"] in ("tree", "tree_dark", "palm", "bush", "rock"))]
add("papan", 2.4, 30.1)
# jalan timur ke Balai Lama (Bab 4): dari hujung jalan seberang jambatan (baris 30-31) terus ke tepi timur, lalu hutan lendir
for y in (30, 31):
    for x in range(33, 48): g[y][x] = ","
objs[:] = [o for o in objs if not (o["x"] / T > 33 and 29.2 < o["y"] / T < 32.8 and o["type"] in ("tree", "tree_dark", "palm", "bush", "rock"))]
add("papan", 45.6, 29.1)
# jalan utara ke Jeti Lama (Bab 5): jalan perigi (lajur 14-15) disambung dari baris 24 ke tepi utara; pokok di lorong dibuang
for y in range(0, 24):
    for x in (14, 15): g[y][x] = ","
objs[:] = [o for o in objs if not (12.6 < o["x"] / T < 17.4 and o["y"] / T < 24.5 and o["type"] in ("tree", "tree_dark", "palm", "bush", "rock"))]
add("papan", 16.8, 1.9)

data = {
    "siang": True,
    "name": "Kampung", "exits": [{"x": 15 * T, "y": 47 * T, "r": 18, "to": "paya", "tx": 24 * T, "ty": 5 * T, "needs": "nek", "kunci": "Jalan ke paya. Tok Penghulu belum bagi kau ke sana."},
              {"x": 6, "y": 32 * T, "r": 18, "to": "bendang", "tx": 24 * T + 8, "ty": 42 * T + 8, "needs": "tanda_air", "kunci": "Jalan ke Bendang Tiga Parit. Selesaikan urusan di paya dahulu."},
              {"x": 48 * T - 6, "y": 31 * T, "r": 18, "to": "balai", "tx": 24 * T + 8, "ty": 42 * T + 8, "needs": "selak_buka", "kunci": "Jalan ke Balai Lama. Belum ada urusan di sana."},
              {"x": 15 * T, "y": 6, "r": 18, "to": "jeti", "tx": 24 * T + 8, "ty": 42 * T + 8, "needs": "din_pelan", "kunci": "Jalan ke Jeti Lama. Belum ada sebab ke sana."}],
    "tile": T, "ground": ["".join(r) for r in g], "spawn": {"x": 14 * T, "y": 33.5 * T}, "objects": objs,
    "npcs": [{"id": "tok", "x": 13 * T, "y": 28.6 * T}, {"id": "makkiah", "x": 10.2 * T, "y": 30 * T}, {"id": "pakbesi", "x": 18.4 * T, "y": 31.6 * T}],
    "enemies": [{"type": "slime", "x": round(x * T), "y": round(y * T)} for x, y in ((32, 27), (35, 31), (39, 28), (41, 24), (35, 21), (40, 19), (36, 17), (33, 35), (39, 36), (8, 12), (14, 9), (18, 16))],
    "boss": {"type": "boss", "x": 38.7 * T, "y": 10.5 * T},
}
# haiwan liar (reka-guru-raksasa.md; Pak Jali dan Cik Seri dalam data/guru.json): rumput lapang, pusat petak = 16 x indeks + 8, tambahan sahaja
data["enemies"] += [{"type": t, "x": x * T + 8, "y": y * T + 8, "selepas": s} for t, x, y, s in (
    ("anjing_liar", 6, 18, "lapor"), ("anjing_liar", 12, 18, "lapor"), ("anjing_liar", 19, 17, "lapor"), ("beruang_liar", 35, 25, "pulang"), ("beruang_liar", 40, 16, "pulang"))]
Path(__file__).resolve().parents[1].joinpath("data/map.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek")
