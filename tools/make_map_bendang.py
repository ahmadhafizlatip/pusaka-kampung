"""Jana data/map_bendang.json (Bab 3: Bendang Tiga Parit dan Jelapang). Ikut reka-bab3-6.md, Fasa 3.

Petak 48 x 48, asal (0,0) kiri atas, timur +x, selatan +y, pusat petak (16x+8, 16y+8), julat termasuk hujung.
Tile: x sempadan pejal  X dinding jelapang (pejal)  h sawah  b batas  , jalan  q parit (air)  = titi  j lantai jelapang
Jalan selebar tiga petak, gerak x dahulu kemudian y, titi bila melintas parit.
"""
import json, math, random
from collections import deque
from pathlib import Path

random.seed(33)
N, T = 48, 16
g = [["x"] * N for _ in range(N)]
W = lambda x: x * T + 8  # pusat petak dalam unit dunia


def fill(x0, x1, y0, y1, t, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only:
                g[y][x] = t


# zon
fill(4, 43, 21, 43, "h")                      # Bendang Tiga Parit
fill(12, 35, 4, 19, "j")                      # Jelapang
for y in (27, 33):                            # batas melintang dan menegak
    fill(4, 43, y, y, "b")
for x in (17, 29):
    fill(x, x, 21, 43, "b")
for x in (11, 23, 35):                        # tebing parit
    fill(x - 1, x + 1, 21, 37, "b")
    fill(x, x, 22, 36, "q")                   # parit x11, x23, x35, y22-36


def road(pts):
    """Jalan tiga petak: x dahulu kemudian y; air jadi titi."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for d in (-1, 0, 1):
                lay(x, y0 + d)
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for d in (-1, 0, 1):
                lay(x1 + d, y)


def lay(x, y):
    g[y][x] = "=" if g[y][x] in "q=" else ","


road([(24, 42), (24, 38), (11, 34), (11, 29), (35, 29), (35, 23), (23, 23)])
fill(25, 28, 37, 39, ",")                     # laman Salmah dan buku timbang (27,38)
fill(23, 25, 42, 47, ",")                     # lorong masuk x23-25 dari y42 hingga tepi selatan (jalan ke Kampung)
fill(22, 24, 20, 21, "=")                     # titi dari roda ke jelapang (23,18)
for y in range(N):                            # dinding jelapang: sempadan yang bersentuh lantai
    for x in range(N):
        if g[y][x] == "x" and any(0 <= y + b < N and 0 <= x + a < N and g[y + b][x + a] == "j" for a in (-1, 0, 1) for b in (-1, 0, 1)):
            g[y][x] = "X"

objs = []


def add(t, x, y, **k):
    objs.append({"type": t, "x": round(x), "y": round(y), **k})


# ---- Bendang ----
add("pintu_limpah", W(11), 28 * T, alur="alur_b")          # pintu limpah barat (11,29): mulut parit di tepi utara titi
add("pintu_limpah", W(35), 28 * T, alur="alur_t")          # pintu limpah timur (35,29)
for x, y, a in ((7.6, 24.6, "alur_b"), (14.4, 25.2, "alur_b"), (39.4, 24.6, "alur_t"), (32.6, 25.2, "alur_t")):
    add("genangan", x * T, y * T, alur=a, turn=random.choice((0, 90)))  # limpahan ke sawah, hilang bila pintunya ditutup
add("roda", W(23), 22.25 * T)                               # roda (23,23): satah roda ikut arus utara-selatan
add("gandar", W(24) + 5, 22.25 * T)                          # gandar roda menghala ke tebing timur; simpul (25,23) tergantung di hujungnya
add("takuk", W(23), W(36))                                  # tiang takuk di hujung parit tengah, dekat Salmah
add("buku_timbang", W(27), W(38) - 6)                       # buku timbang (27,38)
add("papan", W(21) + 6, W(44), turn=90)                     # papan tanda di tepi lorong: ke Kampung

# ---- Jelapang ----
add("pintu_jelapang", W(23), 20 * T, until="sekam_jatuh")   # pintu arena: buka selepas arus_roda, kekal selepas menang
for x in (18, 29):
    for y in (9, 15):
        add("tiang_jelapang", W(x), W(y))
add("chest", W(23), W(6), id="petak", rupa="petak", rupaBuka="petak_buka", kata="Buka petak kering")
for x, y, t in ((14.6, 5.3, 0), (16.8, 5.1, 45), (19.4, 5.4, 90), (27.6, 5.4, 0), (30.2, 5.1, 135), (32.8, 5.3, 45),
                (13.1, 10.6, 90), (13.2, 13.8, 0), (34.0, 11.4, 45), (34.1, 16.6, 90)):
    add("guni_tampal", x * T, y * T, turn=t)
for x in range(12, 36, 2):                                  # dinding papan rendah
    add("dinding_jelapang", (x + 1) * T, 4 * T - 3)
    if not 22 <= x <= 24:
        add("dinding_jelapang", (x + 1) * T, 20 * T + 3)
for y in range(4, 20, 2):
    add("dinding_jelapang", 12 * T - 3, (y + 1) * T, turn=90)
    add("dinding_jelapang", 36 * T + 3, (y + 1) * T, turn=90)

# padi bertingkat di sawah, jauh dari jalan, titik dan NPC
keep = [(W(24), W(38)), (W(27), W(38)), (W(23), W(23)), (W(25), W(23)), (W(11), W(29)), (W(35), W(29)), (W(6), W(26)), (W(40), W(33))]
for y in range(21, 44):
    for x in range(4, 44):
        if g[y][x] != "h" or (x + 2 * y) % 3:
            continue
        if any(g[y + b][x + a] in ",=q" for a in (-1, 0, 1) for b in (-1, 0, 1) if 0 <= y + b < N and 0 <= x + a < N):
            continue
        px, py = W(x) + random.uniform(-3, 3), W(y) + random.uniform(-3, 3)
        if any(math.hypot(px - a, py - b) < 22 for a, b in keep):
            continue
        add("padi", px, py, turn=random.randrange(0, 360, 45))

# pokok di sempadan (pejal oleh tile), membingkai sawah seperti lakaran
taken = [(o["x"], o["y"]) for o in objs if o["type"] != "padi"]
trees = ["palm", "pisang", "pisangb", "tree", "tree_dark", "bush", "palm", "pisang"]
made = tries = 0
while made < 64 and tries < 20000:
    tries += 1
    x, y = random.uniform(0.6, N - 0.6), random.uniform(0.6, N - 0.6)
    cx, cy = int(x), int(y)
    if g[cy][cx] != "x":
        continue
    # dekat zon sahaja (dalam 4 petak), tidak menutup lorong masuk
    if not any(0 <= cy + b < N and 0 <= cx + a < N and g[cy + b][cx + a] in "hb,=j" for a in range(-4, 5) for b in range(-4, 5)):
        continue
    if 20 <= cx <= 28 and cy >= 43:
        continue
    if any(math.hypot(x * T - a, y * T - b) < 26 for a, b in taken):
        continue
    add(random.choice(trees), x * T, y * T, turn=random.randrange(0, 360, 45))
    taken.append((x * T, y * T)); made += 1

liar = [("tikus_padi", 6, 26), ("tikus_padi", 40, 33)]
data = {
    "siang": True, "name": "Bendang Tiga Parit", "hari": 3, "tile": T, "ground": ["".join(r) for r in g],
    "spawn": {"x": W(24), "y": W(42)}, "masuk": {"x": W(24), "y": W(42)},
    "larang": ",=", "zon": {"jelapang": [12 * T, 4 * T, 36 * T, 20 * T]},
    "exits": [{"x": W(24), "y": 47 * T + 8, "r": 18, "to": "kampung", "tx": 40, "ty": 32 * T}], "objects": objs, "npcs": [{"id": "salmah", "x": W(24), "y": W(38)}],
    "enemies": [{"type": t, "x": W(x), "y": W(y)} for t, x, y in liar],
    "boss": {"type": "penjaga_sekam", "x": W(23), "y": W(12)},
}

# semua tempat penting boleh dicapai dari pintu masuk (tanpa pintu jelapang; pintu dibuka selepas arus_roda)
walk = lambda c: c not in "xXq"
seen, q = {(24, 42)}, deque([(24, 42)])
while q:
    x, y = q.popleft()
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c = (x + a, y + b)
        if c not in seen and 0 <= c[0] < N and 0 <= c[1] < N and walk(g[c[1]][c[0]]):
            seen.add(c); q.append(c)
for x, y in [(24, 39), (27, 39), (11, 30), (35, 30), (23, 24), (25, 24), (23, 13), (23, 7), (24, 47), (6, 26), (40, 33), (18, 10), (29, 16)]:
    assert (x, y) in seen, ("tak boleh dicapai", x, y)
for x, y in [(11, 29), (35, 29), (23, 23), (25, 23), (27, 38), (23, 6)]:  # titik interaksi: satu petak bebas di selatan
    assert walk(g[y + 1][x]), ("titik tanpa ruang selatan", x, y)
Path(__file__).resolve().parents[1].joinpath("data/map_bendang.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek,", sum(o["type"] == "padi" for o in objs), "padi"); print("\n".join(data["ground"]))
