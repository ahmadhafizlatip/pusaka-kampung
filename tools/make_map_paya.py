"""Jana data/map_paya.json (Paya Kelip-kelip).

Tile: g lumut  d lumpur  w air paya  = titi  p tanah arena
"""
import json, math, random
from collections import deque
from pathlib import Path

random.seed(21)
N, T = 48, 16
AX, AY = 24, 37  # tengah sarang buaya
noise = lambda x, y: math.sin(x * .43 + 1) + math.sin(y * .37 + 2) + math.sin((x + y) * .29) + math.sin((x - y) * .33 + 4)
g = [["w" if noise(x, y) > .9 or min(x, y, N - 1 - x, N - 1 - y) < 2 else "g" for x in range(N)] for y in range(N)]

def disc(cx, cy, r, t):
    for y in range(N):
        for x in range(N):
            if math.hypot(x + .5 - cx, y + .5 - cy) < r: g[y][x] = t
def path(pts):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            for a in (0, 1):
                for b in (0, 1):
                    X, Y = int(x) + a, int(y) + b
                    if g[Y][X] == "w": g[Y][X] = "="
                    elif g[Y][X] == "g": g[Y][X] = "d"

disc(24, 9, 7, "g"); disc(15, 9.5, 5, "g"); disc(33, 9.5, 5, "g")
spots = [(7, 22), (41, 20), (24.5, 23), (38, 33)]
for x, y in spots: disc(x, y, 4, "w"); disc(x, y, 2.9, "g")
disc(AX, AY, 9.6, "w"); disc(AX, AY, 7, "p")
path([(23, 0), (23, 10)]); path([(15, 11), (33, 11)]); path([(23, 10), (23, 34)])
path([(23, 18), (7, 21)]); path([(23, 18), (40, 19)]); path([(40, 19), (37, 32)])
for y in range(int(AY - 6.4), 35):  # hujung titi masuk ke arena
    for x in (23, 24): g[y][x] = "p"

objs = []
def add(t, x, y, **k): objs.append({"type": t, "x": round(x * T), "y": round(y * T), **k})
add("house_attap", 14, 7); add("sampan", 38, 8.8, turn=20); add("papan", 26.6, 4)
for x, y in ((21.6, 7), (26.6, 11), (18, 12.8), (30, 12.8), (22, 17), (26, 26.4), (22, 26.4), (18.6, 34), (29.4, 34), (18.6, 40.4), (29.4, 40.4)): add("lamp", x, y)
add("akar", 24, 28.4, until="buaya"); add("chest", 24, 41.6, id="sarang")
taken = [(o["x"] / T, o["y"] / T, 3 if o["type"] in ("house_attap", "sampan") else 1.1) for o in objs]
taken += [(x, y, 1.4) for x, y in spots] + [(24, 5, 2), (17.5, 10.6, 1.4), (33, 10, 1.4)]
def scatter(kinds, n, ok, r):
    made = tries = 0
    while made < n and tries < 9000:
        tries += 1
        x, y = random.uniform(.6, N - .6), random.uniform(.6, N - .6)
        if ok(x, y) and all(math.hypot(x - a, y - b) > r + c for a, b, c in taken):
            add(random.choice(kinds), x, y, turn=random.randrange(0, 360, 45)); taken.append((x, y, r)); made += 1
near = lambda x, y, s, r=1: any(g[min(N - 1, max(0, int(y) + b))][min(N - 1, max(0, int(x) + a))] in s for a in range(-r, r + 1) for b in range(-r, r + 1))
inside = lambda x, y: math.hypot(x - AX, y - AY) < 10
scatter(["bakau", "bakau_tua"], 60, lambda x, y: g[int(y)][int(x)] == "w" and not near(x, y, "=dp") and not inside(x, y), 1.15)
scatter(["bakau", "bakau_tua"], 26, lambda x, y: g[int(y)][int(x)] == "g" and not near(x, y, "=d", 2), 1.4)
scatter(["mensiang"], 46, lambda x, y: g[int(y)][int(x)] == "w" and not near(x, y, "="), .8)
scatter(["rock", "bush"], 12, lambda x, y: g[int(y)][int(x)] == "g" and not near(x, y, "=d"), .8)

enemies = [("katak", 9, 20.4), ("lumpur", 13, 20), ("katak", 39.6, 22), ("lumpur", 34, 19), ("lumpur", 30, 18.6), ("katak", 26, 21.6), ("lumpur", 24, 20), ("katak", 39.4, 31.4), ("lumpur", 38.6, 27), ("lumpur", 17, 19.4)]
data = {
    "name": "Paya Kelip-kelip", "tile": T, "ground": ["".join(r) for r in g], "spawn": {"x": 20 * T, "y": 11.6 * T},
    "mood": {"tint": "#9a9ccb", "light": "#ffd9a0", "edge": "#2d5f69", "fireflies": 70},
    "exits": [{"x": 24 * T, "y": 1.6 * T, "r": 18, "to": "kampung", "tx": 15 * T, "ty": 43.5 * T}],
    "objects": objs, "npcs": [{"id": "nek", "x": 17.5 * T, "y": 10.6 * T}, {"id": "awang", "x": 33 * T, "y": 10 * T}],
    "collect": [{"id": f"teratai{i}", "type": "teratai", "x": round(x * T), "y": round(y * T)} for i, (x, y) in enumerate(spots)],
    "enemies": [{"type": t, "x": round(x * T), "y": round(y * T)} for t, x, y in enemies],
    "boss": {"type": "buaya", "x": AX * T, "y": 38 * T},
}
# ular tedung di semak bakau (reka-guru-raksasa.md), muncul selepas nek; tambahan sahaja
liar = [("ular", 18, 17, "nek"), ("ular", 20, 24, "nek"), ("ular", 37, 23, "nek")]
data["enemies"] += [{"type": t, "x": x * T + 8, "y": y * T + 8, "selepas": s} for t, x, y, s in liar]
# semua tempat penting mesti boleh dicapai dari pintu masuk
seen, q = {(24, 5)}, deque([(24, 5)])
while q:
    x, y = q.popleft()
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c = (x + a, y + b)
        if c not in seen and 0 <= c[0] < N and 0 <= c[1] < N and g[c[1]][c[0]] != "w": seen.add(c); q.append(c)
for x, y in spots + [(24, 38), (17.5, 10.6), (33, 10)] + [(a, b) for _, a, b in enemies] + [(a, b) for _, a, b, _ in liar]:
    assert (int(x), int(y)) in seen, ("tak boleh dicapai", x, y)
Path(__file__).resolve().parents[1].joinpath("data/map_paya.json").write_text(json.dumps(data, indent=1))
print(len(objs), "objek"); print("\n".join(data["ground"]))
