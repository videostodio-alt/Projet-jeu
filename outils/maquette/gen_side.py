# Décor en vue de face (side-scroller) : panorama forêt | rivière | village brûlé | marché
import random, math, json, base64, io
from PIL import Image
random.seed(11)
W, H = 360, 100
GROUND = 80
img = Image.new("RGB", (W, H)); P = img.load()
def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: P[x, y] = hx(c) if isinstance(c, str) else c
def rect(x, y, w, h, c):
    for i in range(x, x+w):
        for j in range(y, y+h): put(i, j, c)
def lerp(a, b, t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))

# ciel en bandes (dithering pixel)
top, bot = hx("#5a8ab8"), hx("#e8c89a")
for y in range(GROUND):
    t = y / GROUND
    for x in range(W):
        tt = t + (0.03 if (x + y) % 2 == 0 else 0)
        P[x, y] = lerp(top, bot, min(1, round(tt * 10) / 10))
# soleil bas
for i in range(-6, 7):
    for j in range(-6, 7):
        if i*i + j*j <= 36: put(300+i, 30+j, "#f8e0a0" if i*i+j*j > 16 else "#fff0c8")
# montagnes lointaines (Andes)
def ridge(base, amp, freq, col, seed):
    for x in range(W):
        h = base - amp*(0.6*math.sin(x*freq+seed) + 0.4*math.sin(x*freq*2.3+seed*2))
        for y in range(int(h), GROUND): put(x, y, col)
        put(x, int(h), lerp(hx(col), (255, 255, 255), .15))
ridge(42, 12, 0.03, "#7a8aa8", 1)
ridge(54, 8, 0.05, "#5a7a78", 3)
ridge(64, 5, 0.08, "#4a6a48", 5)
# fumée au-dessus du village (incendie)
for k in range(140):
    x = 205 + int(random.gauss(0, 5) + k*0.25); y = 60 - int(k*0.35) + random.randint(-2, 2)
    for i in range(-2, 3):
        for j in range(-1, 2):
            if random.random() < .6 and y+j < 62: put(x+i, y+j, random.choice(["#6a6060", "#7a7070", "#585050"]))
# sol : herbe + terre
for x in range(W):
    for y in range(GROUND, H):
        d = y - GROUND
        if d < 2: c = random.choice(["#5b8c34", "#6b9a3a", "#4f8030"])
        elif d < 4: c = random.choice(["#3f6b25", "#4a7a2c"])
        else: c = random.choice(["#6a4a2e", "#5c3f26", "#6a4a2e", "#7a5836"])
        put(x, y, c)
    if random.random() < .12: put(x, GROUND-1, "#6b9a3a")
for _ in range(40): put(random.randrange(W), random.randrange(GROUND+6, H), "#8a7a68")

# forêt : arbres de fond (sombres) puis de premier plan
def tree(x, h, r, dark=False):
    trunk = "#2e2018" if dark else "#4a3020"
    rect(x-1, GROUND-h, 3 if not dark else 2, h, trunk)
    if not dark: rect(x+1, GROUND-h, 1, h, "#5c3c26")
    cy = GROUND - h
    for i in range(-r, r+1):
        for j in range(-r, r+1):
            d = (i*i + j*j*1.3) ** .5
            if d <= r:
                if dark: c = "#1f3a1c" if random.random() > .1 else "#18301a"
                else:
                    c = "#2e6127"
                    if i + j > r*0.5 or d > r-1: c = "#1f4a1e"
                    if i + j < -r*0.4 and d < r-1: c = "#3f7a30"
                    if i + j < -r*0.9 and d < r-2: c = "#58923a"
                put(x+i, cy+j, c)
for x in range(4, 120, 9): tree(x + random.randint(-2, 2), random.randint(14, 22), random.randint(7, 9), dark=True)
for x in (10, 34, 58, 96): tree(x, random.randint(16, 22), random.randint(8, 10))
# buissons récoltables (devant)
def bush(x, special):
    leaf = "#6cc040" if special else "#4f9a30"
    for i in range(-4, 5):
        for j in range(-5, 1):
            if (i*i)/16 + (j*j)/25 <= 1: put(x+i, GROUND-1+j, random.choice([leaf, "#3f8a2a", leaf]))
    for (i, j) in [(-2, -6), (1, -7), (3, -5)]: put(x+i, GROUND-1+j, "#9ad860" if special else "#7ab850")
for x, s in [(22, False), (46, True), (78, True), (110, False)]: bush(x, s)

# rivière + pont
for x in range(124, 146):
    for y in range(GROUND, H):
        put(x, y, "#3a77a0" if y > GROUND+3 else "#2a5d7a")
        if random.random() < .08: put(x, y, "#6fb0d0")
rect(122, GROUND-2, 26, 3, "#6a4a2a"); rect(122, GROUND-2, 26, 1, "#8a6a43")
for x in range(122, 148, 5): rect(x, GROUND-6, 1, 5, "#4a3220")
rect(122, GROUND-6, 26, 1, "#4a3220")
for x in (124, 144): rect(x, GROUND+1, 2, 19, "#3a2618")

# maisons de face
def house(x, w, burnt):
    wall, sh = ("#4a403a", "#2e2826") if burnt else ("#c9a27a", "#b38a62")
    hgt = 20
    rect(x, GROUND-hgt, w, hgt, wall); rect(x+w-3, GROUND-hgt, 3, hgt, sh)
    if burnt:
        for k in range(w):  # toit effondré, découpe irrégulière
            rect(x+k, GROUND-hgt-random.randint(0, 3), 1, 3, "#1a1412")
        for _ in range(30): put(x+random.randrange(w), GROUND-hgt+random.randrange(hgt), random.choice(["#1a1412", "#2b2523", "#d0562a", "#f0a040"]))
        rect(x+w//2-2, GROUND-9, 5, 9, "#1a1210"); rect(x+3, GROUND-15, 4, 4, "#1a1210")
    else:
        for k in range(6): rect(x-2+k, GROUND-hgt-1-k, w+4-2*k, 1, "#9c4a2e" if k % 2 == 0 else "#7d3a24")
        rect(x+w//2-2, GROUND-9, 5, 9, "#5a3a22"); rect(x+3, GROUND-15, 4, 4, "#2a3a4a")
house(152, 26, True); house(214, 24, True)
# cabane de Pablo (rafistolée)
rect(184, GROUND-14, 20, 14, "#8a6a43")
for k in range(0, 20, 3): rect(184+k, GROUND-14, 1, 14, "#6a4a2a")
for k in range(4): rect(183+k, GROUND-15-k, 22-2*k, 1, "#a08a60" if k % 2 else "#8a7a50")
rect(192, GROUND-8, 4, 8, "#3a2618")
# puits
rect(242, GROUND-6, 10, 6, "#8a8478"); rect(242, GROUND-6, 10, 1, "#a8a296")
rect(242, GROUND-14, 1, 8, "#4a3020"); rect(251, GROUND-14, 1, 8, "#4a3020"); rect(241, GROUND-15, 12, 2, "#6a4a2a")

# marché : étals de face
def stall(x, c1, c2):
    for i in range(24):
        for j in range(5): put(x+i, GROUND-24+j, c1 if (i//4) % 2 == 0 else c2)
    for i in range(0, 24, 4): put(x+i+1, GROUND-19, c1); put(x+i+2, GROUND-19, c1)
    rect(x+1, GROUND-19, 1, 19, "#4a3020"); rect(x+22, GROUND-19, 1, 19, "#4a3020")
    rect(x, GROUND-9, 24, 3, "#8a6a43"); rect(x+1, GROUND-6, 22, 6, "#6a4a2a")
    for k in range(6): put(x+3+k*3, GROUND-10, random.choice(["#d8a830", "#b83a3a", "#6cc040", "#e07a30"])); put(x+4+k*3, GROUND-10, random.choice(["#d8a830", "#6cc040"]))
for x in range(262, 360):
    for y in range(GROUND, GROUND+3):
        put(x, y, "#9a948a" if (x//3) % 2 else "#8a8478")
stall(268, "#b83a3a", "#e8dcc0"); stall(300, "#d8a830", "#3f7a30"); stall(332, "#3a77a0", "#e8dcc0")
for (x, h) in [(258, 6), (262, 4)]:
    rect(x, GROUND-h, 5, h, "#8a6a43"); rect(x, GROUND-h, 5, 1, "#a07a50")

def sprite(rows, pal):
    h, w = len(rows), len(rows[0]); im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        assert len(row) == w
        for x, ch in enumerate(row):
            if ch != ".": im.putpixel((x, y), hx(pal[ch]) + (255,))
    return im
# marchande au marché
vendor = sprite([
    "...kkkk...", "..kHHHHk..", ".kHhHhHhk.", "kkkkkkkkkk", ".kssssssk.", ".ksessesk.",
    ".kssssssk.", "..kSSSSk..", ".kRRRRRRk.", "kRRrRRrRRk", "ksRRRRRRsk", ".kRRRRRRk.",
    ".kRRRRRRk.", ".kRRRRRRk.", "..kb..bk..", "..kk..kk..",
], dict(k="#1a1210", H="#e8dcc0", h="#1a1210", s="#9a6440", S="#7a4a2a", e="#1a1010", R="#c0503a", r="#e8c050", b="#3a2618"))
def b64(im):
    buf = io.BytesIO(); im.save(buf, "PNG"); return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
s = json.load(open("sprites.json"))
s["scene"] = b64(img); s["vendor"] = b64(vendor)
json.dump(s, open("sprites.json", "w"))
img.resize((W*3, H*3), Image.NEAREST).save("scene_preview.png")
print("ok")
