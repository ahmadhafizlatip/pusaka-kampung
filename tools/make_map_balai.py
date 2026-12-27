"""Jana data/map_balai.json (Bab 4: Topeng di Balai Lama). Ikut reka-bab3-6.md, Fasa 4.

Petak 48 x 48, asal (0,0) kiri atas, timur +x, selatan +y, pusat petak (16x+8, 16y+8), julat termasuk hujung.
Tile: x sempadan pejal (pokok)  W dinding kayu (pejal)  B dinding bata (pejal)  u papan serambi  l laluan papan
      k lantai bata bilik acuan  , lorong bata  t tangga  c lantai pentas hangus
Tiga ruang dari selatan ke utara: serambi bengkel ukir (y28-43), bilik acuan (y19-26), pentas balai (y5-17).
"""
import json, math, random
from collections import deque
from pathlib import Path

random.seed(44)
N, T = 48, 16
g = [["x"] * N for _ in range(N)]
W = lambda x: x * T + 8  # pusat petak dalam unit dunia


def fill(x0, x1, y0, y1, t):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = t


# ---- serambi bengkel ukir ----
fill(5, 42, 27, 44, "W")
fill(6, 41, 28, 43, "u")
fill(6, 41, 34, 34, "W")                    # sekatan ruang kerja; pintu selak x11-13
fill(11, 13, 34, 34, "u")
fill(23, 25, 42, 47, ",")                    # lorong masuk x23-25 dari tepi selatan (jalan dari Kampung) ke y42
for (x0, y0), (x1, y1) in [((24, 42), (24, 36)), ((24, 36), (12, 36)), ((12, 36), (12, 30)), ((12, 30), (24, 30)), ((24, 30), (24, 28))]:
    for x in range(min(x0, x1), max(x0, x1) + 1):   # laluan papan terang (visual), tiga petak
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if g[y + b][x + a] == "u":
                        g[y + b][x + a] = "l"
# ---- bilik acuan ----
fill(8, 39, 18, 27, "B")
fill(9, 38, 19, 26, "k")
fill(23, 25, 22, 27, ",")                    # lorong dari gerbang (row 27) ke pam dan acuan
for y in (22, 23, 24):                       # ceruk bara di dinding sisi
    g[y][8] = g[y][39] = "k"
# ---- pentas ----
fill(11, 36, 4, 18, "W")
fill(12, 35, 5, 17, "c")
fill(8, 39, 18, 18, "B")
fill(22, 26, 16, 21, "t")                    # tangga lima petak dari bilik ke pentas

objs = []


def add(t, x, y, **k):
    objs.append({"type": t, "x": round(x), "y": round(y), **k})


# serambi
add("papan", W(21) + 6, W(45), turn=90)               # papan tanda di tepi lorong
add("pintu_selak", W(12), W(34), until="pam_air")           # selak luar: terbuka selepas selak_buka
add("rak_topeng", W(28), 35 * T + 6)                        # rak enam ruang di sekatan
add("peti_cap", W(30), 35 * T + 10)
add("topeng_longgok", W(33) - 2, W(36), hilang="topeng_susun")   # longgok hilang bila semua tersusun
add("meja_ukir", W(35), W(40), turn=90)
add("meja_ukir", W(37), W(31))
add("kayu_ukir", W(8), W(29), turn=45)
add("kayu_ukir", W(39), W(42), turn=90)
add("kayu_ukir", W(16), W(43))
for x in range(6, 42, 2):                                    # dinding papan rendah
    if not 22 <= x <= 25:
        add("dinding_papan", (x + 1) * T, 44 * T + 8)
    if not 10 <= x <= 13:
        add("dinding_papan", (x + 1) * T, 34 * T + 8)
for y in range(28, 44, 2):
    add("dinding_papan", 5 * T + 8, (y + 1) * T, turn=90)
    add("dinding_papan", 42 * T + 8, (y + 1) * T, turn=90)
# bilik acuan
for x in range(9, 39, 2):
    if not 22 <= x <= 25:
        add("dinding_bata", (x + 1) * T, 27 * T + 8)
for y in (19, 25):
    add("dinding_bata", 8 * T + 8, (y + 1) * T, turn=90)
    add("dinding_bata", 39 * T + 8, (y + 1) * T, turn=90)
add("pam", W(24), 24.875 * T)                                # pam tangan di tengah lorong
add("acuan", W(24), 20.875 * T)                              # acuan ombak di kaki tangga
add("pelan_dinding", W(29), 19 * T + 4)                      # pelan terkoyak dipaku di dinding belakang acuan
for x, y, t in ((14, 20, 0), (19, 25, 90), (30, 21, 45), (34, 25, 0), (16, 24, 90)):
    add("tikar_balai", W(x), W(y), turn=t)
    add("api", W(x), W(y), until="acuan_lihat", turn=t)    # api di atas tikar: padam selepas pam_air
add("rak_acuan", W(12), 19 * T + 6)
add("rak_acuan", W(35), 19 * T + 6)
# pentas
add("pintu_pentas", W(24), W(18), until="kait_elak")        # terbuka selepas acuan_lihat, kekal terbuka
add("palang", W(24), W(12))                                  # palang jatuh: penahan kait
add("pintu_air", W(24), 4 * T + 10)
add("tirai", W(14), 5 * T + 4)
add("tirai", W(33), 5 * T + 4, turn=180)
for x in range(12, 36, 2):
    if not 22 <= x <= 25:
        add("dinding_papan", (x + 1) * T, 4 * T + 8)
for y in range(5, 17, 2):
    add("dinding_papan", 11 * T + 8, (y + 1) * T, turn=90)
    add("dinding_papan", 36 * T + 8, (y + 1) * T, turn=90)
for x, y in ((15, 14), (32, 15), (17, 7), (31, 8)):
    add("papan_hangus", W(x), W(y), turn=random.randrange(0, 180, 45))

# pokok di luar bangunan (tile x), tidak menutup lorong masuk
taken = [(o["x"], o["y"]) for o in objs]
trees = ["palm", "pisang", "tree", "tree_dark", "bush", "palm"]
made = tries = 0
while made < 40 and tries < 20000:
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

liar = [("bara_ukir", 12, 23), ("bara_ukir", 35, 23)]
data = {
    "siang": True, "name": "Balai Lama", "hari": 4, "tile": T, "ground": ["".join(r) for r in g],
    "spawn": {"x": W(24), "y": W(42)}, "masuk": {"x": W(24), "y": W(42)},
    "larang": ",lt", "zon": {"pentas": [12 * T, 5 * T, 36 * T, 18 * T]},
    "exits": [{"x": W(24), "y": 47 * T + 8, "r": 18, "to": "kampung", "tx": 46 * T, "ty": 31 * T}], "objects": objs, "npcs": [{"id": "inah", "x": W(22), "y": W(36)}],
    "enemies": [{"type": t, "x": W(x), "y": W(y), "selepas": "selak_buka"} for t, x, y in liar],
    "boss": {"type": "bertopeng", "x": W(24), "y": W(9)},
}

# semua tempat penting boleh dicapai dari pintu masuk (pintu objek diabaikan; dibuka mengikut cerita)
walk = lambda c: c not in "xWB"
seen, q = {(24, 42)}, deque([(24, 42)])
while q:
    x, y = q.popleft()
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c = (x + a, y + b)
        if c not in seen and 0 <= c[0] < N and 0 <= c[1] < N and walk(g[c[1]][c[0]]):
            seen.add(c); q.append(c)
for x, y in [(22, 37), (12, 36), (28, 36), (30, 36), (11, 31), (13, 31), (10, 40), (14, 40), (24, 25), (24, 21), (12, 23), (35, 23),
             (24, 16), (24, 13), (24, 10), (24, 9), (24, 5), (24, 44), (24, 47)]:
    assert (x, y) in seen, ("tak boleh dicapai", x, y)
for x, y in [(12, 36), (28, 36), (30, 36), (24, 25), (24, 21), (24, 10)]:  # titik interaksi: satu petak bebas di selatan
    assert walk(g[y + 1][x]), ("titik tanpa ruang selatan", x, y)
assert all(g[y][x] in "cl,utk" for x, y in [(24, 42), (24, 9)])
Path(__file__).resolve().parents[1].joinpath("data/map_balai.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek"); print("\n".join(data["ground"]))
