# Génère les placeholders pixel de la maquette (carte, Pablo, icônes) en PNG base64 -> sprites.json
import random, base64, io, json
from PIL import Image

random.seed(7)
W, H = 240, 144
img = Image.new("RGB", (W, H))
P = img.load()
def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: P[x, y] = hx(c) if isinstance(c, str) else c
def rect(x, y, w, h, c):
    for i in range(x, x+w):
        for j in range(y, y+h): put(i, j, c)

# --- herbe de base avec bruit
GR = ["#4a7a2c", "#467529", "#4f8030", "#3f6b25", "#5b8c34"]
for x in range(W):
    for y in range(H):
        r = random.random()
        put(x, y, GR[0] if r < .55 else GR[1] if r < .75 else GR[2] if r < .9 else GR[3] if r < .97 else GR[4])
# touffes d'herbe
for _ in range(260):
    x, y = random.randrange(W), random.randrange(H)
    put(x, y, "#6b9a3a"); put(x, y-1, "#5b8c34")

# --- sol de forêt (gauche)
for x in range(0, 82):
    for y in range(H):
        if random.random() < .5: put(x, y, random.choice(["#2f4f1f", "#35582200"[:7], "#3a5f25"]))

# --- rivière sinueuse
import math
for y in range(H):
    cx = 88 + int(3*math.sin(y/9))
    for x in range(cx-5, cx+5):
        d = abs(x-cx)
        put(x, y, "#2a5d7a" if d > 2 else "#3a77a0")
    put(cx-6, y, "#7a6a48"); put(cx+5, y, "#7a6a48")
    if random.random() < .25: put(cx + random.randint(-2, 2), y, "#6fb0d0")

# --- chemins de terre
def path(x, y, w, h):
    for i in range(x, x+w):
        for j in range(y, y+h):
            put(i, j, random.choice(["#8a6a43", "#8a6a43", "#7a5c38", "#9c7b50"]))
path(60, 74, 180, 7)          # chemin horizontal principal
path(134, 20, 6, 120)         # chemin vertical village
path(140, 30, 70, 5)          # vers le marché
# pont
for x in range(80, 98):
    for y in range(72, 83):
        put(x, y, "#6a4a2a" if (x % 3) else "#4a3220")
for x in range(80, 98): put(x, 72, "#3a2618"); put(x, 82, "#3a2618")

# --- arbres (forêt dense)
def tree(x, y, s=1.0):
    put(x, y+9, "#3a2618"); rect(x-1, y+6, 3, 5, "#4a3020"); put(x+1, y+7, "#5c3c26")
    r = int(6*s)
    for i in range(-r, r+1):
        for j in range(-r, r+1):
            d = (i*i + j*j) ** .5
            if d <= r:
                c = "#1f4a1e" if (i+j) > r*0.6 or d > r-1 else "#2e6127"
                if i + j < -r*0.5 and d < r-1: c = "#3f7a30"
                if i + j < -r*1.0 and d < r-2: c = "#58923a"
                if random.random() < .08: c = "#1a3d18"
                put(x+i, y+j, c)
spots = []
for _ in range(60):
    x, y = random.randrange(4, 78), random.randrange(4, 140)
    if 62 < y < 92 and x > 50: continue   # clairière près du pont
    if 28 < x < 50 and 36 < y < 58: continue  # clairière 2
    spots.append((y, x))
for y, x in sorted(spots): tree(x, y, random.uniform(.8, 1.15))

# --- buissons de plantes récoltables
def bush(x, y, special=False):
    leaf = "#6cc040" if special else "#4f9a30"
    for i, j in [(0,0),(1,0),(-1,0),(0,-1),(1,-1),(-1,-1),(0,-2),(2,0),(-2,0),(1,-2),(-1,1),(1,1),(0,1)]:
        put(x+i, y+j, random.choice([leaf, "#3f8a2a", leaf]))
    put(x, y-3, "#9ad860" if special else "#7ab850"); put(x+2, y-1, "#9ad860" if special else "#7ab850")
    put(x-2, y+2, "#2a4a1a"); put(x+2, y+2, "#2a4a1a")
for (x, y, s) in [(62, 68, True), (70, 88, False), (56, 86, True), (36, 44, True), (42, 52, False), (32, 50, False)]:
    bush(x, y, s)

# --- village : sol brûlé
for _ in range(9):
    cx, cy = random.randrange(108, 175), random.randrange(18, 135)
    for i in range(-9, 10):
        for j in range(-6, 7):
            if i*i/81 + j*j/36 < 1 and random.random() < .8:
                put(cx+i, cy+j, random.choice(["#3a3330", "#2b2523", "#4a4038", "#55503a"]))

def house(x, y, burnt=False):
    wall, wsh, roof, rsh = ("#4a403a", "#2e2826", "#2a2220", "#1a1412") if burnt else ("#c9a27a", "#b38a62", "#9c4a2e", "#7d3a24")
    rect(x, y+6, 20, 12, wall); rect(x+14, y+6, 6, 12, wsh)
    for k in range(7):  # toit en escalier
        rect(x-1+k, y+6-k, 22-2*k, 1, roof if k % 2 == 0 else rsh)
    rect(x+8, y+11, 4, 7, "#1a1210" if burnt else "#5a3a22")
    rect(x+2, y+9, 3, 3, "#1a1210" if burnt else "#2a3a4a")
    if burnt:
        for _ in range(14):
            put(x+random.randrange(0, 20), y+random.randrange(0, 18), random.choice(["#1a1412", "#1a1412", "#d0562a", "#f0a040"]))
        rect(x+5, y, 10, 3, "#2b2523")  # toit effondré
house(108, 14, True); house(148, 46, True); house(108, 92, True); house(150, 100, True)
# cabane de Pablo (reconstruite, bric-à-brac)
rect(110, 50, 16, 10, "#8a6a43"); rect(110, 50, 16, 1, "#6a4a2a")
for k in range(4): rect(109+k, 49-k, 18-2*k, 1, "#a08a60" if k % 2 else "#8a7a50")
rect(116, 54, 3, 6, "#3a2618"); put(112, 53, "#2a3a4a"); put(113, 53, "#2a3a4a")
# puits
rect(152, 80, 8, 6, "#8a8478"); rect(153, 81, 6, 4, "#2a5d7a"); rect(151, 76, 1, 5, "#4a3020"); rect(160, 76, 1, 5, "#4a3020"); rect(151, 76, 10, 1, "#6a4a2a")

# --- marché (haut droite) : pavés
for x in range(180, 236):
    for y in range(8, 64):
        c = "#9a948a" if (x//4 + y//4) % 2 else "#8a8478"
        if x % 4 == 0 or y % 4 == 0: c = "#6e695f"
        put(x, y, c)
def stall(x, y, c1, c2):
    for i in range(18):
        for j in range(5): put(x+i, y+j, c1 if (i//3) % 2 == 0 else c2)
    rect(x, y+5, 18, 1, "#3a2618")
    rect(x+1, y+6, 1, 9, "#4a3020"); rect(x+16, y+6, 1, 9, "#4a3020")
    rect(x+1, y+10, 16, 4, "#6a4a2a"); rect(x+1, y+10, 16, 1, "#8a6a43")
    for k in range(4): put(x+3+k*4, y+9, random.choice(["#d8a830", "#b83a3a", "#6cc040", "#e07a30"]))
stall(186, 14, "#b83a3a", "#e8dcc0"); stall(210, 14, "#d8a830", "#3f7a30"); stall(186, 40, "#3a77a0", "#e8dcc0")
for (x, y) in [(212, 44), (218, 46), (212, 50)]:
    rect(x, y, 6, 5, "#8a6a43"); rect(x, y, 6, 1, "#a07a50"); put(x+2, y+2, "#5a3a22")

# --- zone verrouillée (bas droite) : bâtiments gris + brouillard
for x in range(180, 240):
    for y in range(92, 144):
        put(x, y, random.choice(["#5a5a5a", "#555", "#606060"][:2] and ["#5a5a5a", "#555555", "#606060"]))
for (x, y, w, h) in [(186, 100, 14, 30), (204, 96, 12, 40), (220, 104, 16, 26)]:
    rect(x, y, w, h, "#3a3d44")
    for i in range(x+2, x+w-2, 3):
        for j in range(y+3, y+h-2, 4): put(i, j, "#c8b860" if random.random() < .3 else "#22252a")
for x in range(176, 240):
    for y in range(88, 144):
        r, g, b = P[x, y]
        a = .55 if (x > 182 and y > 92) else .3
        P[x, y] = (int(r*(1-a)+30*a), int(g*(1-a)+28*a), int(b*(1-a)+40*a))

# --- sprites à partir de matrices
def sprite(rows, pal):
    h, w = len(rows), len(rows[0])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        assert len(row) == w, (row, len(row))
        for x, ch in enumerate(row):
            if ch != ".": im.putpixel((x, y), hx(pal[ch]) + (255,))
    return im

pablo = sprite([
    "...kkkk...",
    "..khhhhk..",
    ".khhhhhhk.",
    ".khsssshk.",
    ".ksessesk.",
    ".kssssssk.",
    "..kSSSSk..",
    ".kttttttk.",
    "kttTttTttk",
    "ksTttttTsk",
    "ksktttTksk",
    ".kppppppk.",
    ".kpPkkPpk.",
    ".kpk..kpk.",
    ".kbk..kbk.",
    ".kkk..kkk.",
], dict(k="#1a1210", h="#2a1a10", s="#b07850", S="#8a5a38", e="#1a1010",
        t="#d8d0b8", T="#b0a890", p="#3a4a6a", P="#2a3550", b="#3a2618"))

icons_pal = dict(k="#1a1210", g="#3f8a2a", G="#6cc040", l="#9ad860", d="#2a5a1a", b="#6a4a2a",
                 j="#a8c8c8", J="#d8f0f0", y="#c8b860", Y="#e8d890", w="#f4f4f0", W="#ffffff", c="#c8d8e8", C="#9ab0c8")
tiers = {
 "t1": ["....kk......", "...kGGk.....", "..kGlGGk.kk.", "..kGGgGkkGGk", "...kGgkkGlGk",
        "....kgkGGgk.", ".kk.kgkkkk..", "kGGkkgk.....", "kGlGGgk.....", ".kkGGgk.....", "....kbbk....", "...kbbbbk..."],
 "t2": ["............", "..kk...kk...", ".kGlk.kGlk..", ".kGGGkGGGk..", "..kGgGGgk...", "...kGgGk.kk.",
        "..kkkgkkkGlk", ".kGlGgGGGGk.", ".kGGGgGggk..", "..kkkbkkk...", "....kbk.....", "....kkk....."],
 "t3": ["....kkkk....", "....kbbk....", "...kkkkkk...", "..kjJjjjjk..", "..kJggggjk..", "..kjgGggjk..",
        "..kjggggjk..", "..kjggggjk..", "..kjjjjjjk..", "...kkkkkk...", "............", "............"],
 "t4": ["....kkkk....", "....kbbk....", "...kkkkkk...", "..kjJjjjjk..", "..kJyyyyjk..", "..kjyYyyjk..",
        "..kjyyyyjk..", "..kjyyyyjk..", "..kjjjjjjk..", "...kkkkkk...", "............", "............"],
 "t5": [".....kk.....", "....kWck....", "...kWwcCk...", "..kWwwcCCk..", ".kWwwwcCCCk.", "kWwwwwcCCCCk",
        ".kcccccCCCk.", "..kccccCCk..", "...kcccCk...", "....kcCk....", ".....kk.....", "............"],
}
lock = sprite(["..kkkk..", ".kyyyyk.", ".ky..yk.", "kkkkkkkk", "kYyyyyyk", "kyyk kyk".replace(" ", "y"), "kyyyyyyk", "kkkkkkkk"], icons_pal)

def worker(hat, shirt, tool):
    return sprite([
        "...kkkkkk...",
        "..kHhHhHhk..",
        "kkHhHhHhHhkk",
        "kHHHHHHHHHHk",
        ".kkssssssk..",
        "..ksesseSk..",
        "..kssssssk..",
        "...kSSSSk...",
        "..kttttttk..",
        ".kttttttttk.",
        ".ksttttttsk" + tool,
        "..kkkkkkkk..",
    ], dict(k="#1a1210", H=hat[0], h=hat[1], s="#b07850", S="#8a5a38", e="#1a1010", t=shirt, b="#6a4a2a", g="#6cc040", m="#d8a830"))
workers = {
 "cueilleur": worker(("#e8dcc0", "#1a1210"), "#4f7a9a", "g"),
 "transfo": worker(("#8a6a43", "#6a4a2a"), "#9a5a3a", "b"),
 "vendeur": worker(("#e8dcc0", "#b83a3a"), "#5a7a3a", "m"),
}

def b64(im):
    buf = io.BytesIO(); im.save(buf, "PNG"); return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
out = {"map": b64(img), "pablo": b64(pablo), "lock": b64(lock)}
out.update({k: b64(sprite(v, icons_pal)) for k, v in tiers.items()})
out.update({k: b64(v) for k, v in workers.items()})
json.dump(out, open("sprites.json", "w"))
img.resize((W*4, H*4), Image.NEAREST).save("map_preview.png")
print({k: len(v) for k, v in out.items()})
