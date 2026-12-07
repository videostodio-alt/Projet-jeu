# Scène fixe "Le village" en pixel art détaillé (vue de face, sol en profondeur), 192x200 px natifs.
import random, math, json, base64, io
from PIL import Image, ImageDraw
random.seed(3)
W, H = 192, 200
HORIZON = 112          # ligne où les façades touchent le sol
img = Image.new("RGBA", (W, H), (0, 0, 0, 255))
P = img.load()

def hx(c, a=255): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (a,)
def mix(a, b, t): return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3)) + (255,)
def sh(c, f):  # f<1 assombrit, f>1 éclaircit
    c = hx(c) if isinstance(c, str) else c
    if f < 1: return tuple(int(v*f) for v in c[:3]) + (255,)
    return tuple(int(v + (255-v)*(f-1)) for v in c[:3]) + (255,)
def put(x, y, c):
    if 0 <= x < W and 0 <= y < H: P[x, y] = hx(c) if isinstance(c, str) else c
def blend(x, y, c, a):
    if 0 <= x < W and 0 <= y < H:
        c = hx(c) if isinstance(c, str) else c
        o = P[x, y]; P[x, y] = mix(o, c, a)
def rect(x, y, w, h, c):
    for i in range(x, x+w):
        for j in range(y, y+h): put(i, j, c)
def brect(x, y, w, h, c, a):
    for i in range(x, x+w):
        for j in range(y, y+h): blend(i, j, c, a)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
def dither(x, y, t):  # True si on prend la couleur suivante
    return t * 16 > BAYER[y % 4][x % 4] + .5

# ---------- CIEL DU SOIR (dégradé tramé) ----------
SKY = ["#2a1f45", "#3d2a5c", "#5a3468", "#80406a", "#a84f62", "#d06a52", "#e88a4a", "#f2b05a"]
for y in range(HORIZON):
    t = min(.999, y / 86) * (len(SKY)-1)
    i, f = int(t), t - int(t)
    for x in range(W):
        put(x, y, SKY[min(i+1, len(SKY)-1)] if dither(x, y, f) else SKY[i])
for _ in range(26):  # étoiles
    x, y = random.randrange(W), random.randrange(28)
    put(x, y, "#f0e8ff" if random.random() < .4 else "#a898c8")
# soleil couchant + halo
for i in range(-14, 15):
    for j in range(-14, 15):
        d = math.hypot(i, j)
        if d < 8: put(150+i, 86+j, "#ffe8a8" if d < 6 else "#ffd080")
        elif d < 14: blend(150+i, 86+j, "#ffc070", .35*(1-(d-8)/6))

# ---------- MONTAGNES (3 plans) ----------
def ridge(base, amp, f, col, hi, seed, step=1):
    for x in range(W):
        h = int(base - amp*(.55*math.sin(x*f+seed) + .3*math.sin(x*f*2.7+seed*1.7) + .15*math.sin(x*f*6.1+seed)))
        for y in range(h, HORIZON): put(x, y, col)
        if hi: put(x, h, hi)
ridge(64, 16, .028, sh("#5a3a6a", 1), "#8a5a7a", 2)
ridge(76, 10, .045, sh("#3e2c52", 1), "#6a4a6a", 4)
# brume entre les plans
for y in range(78, 96):
    for x in range(W):
        if dither(x, y, (y-78)/18*.6): blend(x, y, "#e8906a", .25)
ridge(90, 7, .07, sh("#2e3a3a", 1), "#4a5a48", 9)   # collines boisées
for x in range(0, W, 3):  # cimes d'arbres sur les collines
    yy = int(90 - 7*(.55*math.sin(x*.07+9) + .3*math.sin(x*.07*2.7+9*1.7) + .15*math.sin(x*.07*6.1+9)))
    for k in range(random.randint(2, 4)): put(x+random.randint(-1, 1), yy-k, "#2a3430")

# ---------- SOL (place en terre, profondeur) ----------
for y in range(HORIZON-8, H):
    t = (y - HORIZON + 8) / (H - HORIZON + 8)
    for x in range(W):
        base = mix(hx("#5a4030"), hx("#8a6a48"), t)
        n = random.random()
        c = sh(base, .9) if n < .25 else sh(base, 1.06) if n < .32 else base
        put(x, y, c)
# pavés irréguliers plus nets au premier plan
for k in range(140):
    y = random.randint(HORIZON+20, H-2); x = random.randint(0, W-1)
    s = 1 + (y - HORIZON) // 30
    col = random.choice(["#9a7a58", "#7a5a40", "#a88a64"])
    for i in range(s+1):
        put(x+i, y, col); put(x+i, y+1, sh(col, .75))
# ornières du chemin vers la forêt / le marché
for x in range(W):
    for y0 in (176, 184):
        y = y0 + int(2*math.sin(x/17))
        put(x, y, "#4a3424"); 
        if random.random() < .5: put(x, y+1, "#5a4030")
# touffes d'herbe sèche
for _ in range(70):
    x, y = random.randrange(W), random.randrange(HORIZON+2, H)
    if 70 < x < 125 and y > 120: continue
    for k in range(random.randint(2, 4)): put(x+random.randint(-1, 1), y-k, random.choice(["#6a7a3a", "#8a8a4a", "#5a6a30"]))

# ---------- BÂTIMENTS ----------
def tile_roof(x0, x1, y0, rows, col, dark):
    for r in range(rows):
        y = y0 + r*2
        for x in range(x0 - r, x1 + r):
            put(x, y, col if (x + r) % 4 else dark); put(x, y+1, dark)
def window(x, y, w=6, h=8, lit=False, shutter="#2e6a4a", burnt=False):
    rect(x-1, y-1, w+2, h+2, "#5a3e2a")
    inner = "#ffb048" if lit else "#1a1220"
    rect(x, y, w, h, inner)
    if lit:
        rect(x, y, w, 2, "#ffd890")
        for j in range(h+6):
            for i in range(-3, w+3): blend(x+i, y+h+1+j, "#ffb048", .18*(1-j/(h+6)))
    rect(x + w//2, y, 1, h, "#5a3e2a"); rect(x, y + h//2, w, 1, "#5a3e2a")
    if shutter:
        sc = "#2a2422" if burnt else shutter
        for sx in (x-4, x+w+1):
            rect(sx, y-1, 3, h+2, sc)
            for j in range(y, y+h, 2): put(sx+1, j, sh(sc, .7) if not burnt else "#141010")
def soot(x, y, w, h, strength=1.0):
    for i in range(x, x+w):
        for j in range(y, y+h):
            t = 1 - (j - y) / h
            a = min(.9, strength*t*.85)
            # suie tramée (motif de Bayer) plutôt que du bruit : plus propre en pixel art
            blend(i, j, "#140e0c", a if dither(i, j, (a*3) % 1) else a*.75)

# 1) Maison coloniale incendiée (gauche, 2 étages)
x0, x1, top = 0, 56, 50
wall = "#c8945a"
for x in range(x0, x1):
    for y in range(top, HORIZON):
        c = hx(wall)
        if x > x1-7: c = sh(wall, .78)
        if random.random() < .08: c = sh(c, .9)
        put(x, y, c)
rect(x0, HORIZON-5, x1, 5, "#8a5a3a")  # soubassement
for k in range(4): rect(x0, top+k*0, x1, 1, "#3a2418")
soot(x0, top, x1, 40, 1.1)
# toit effondré : poutres qui dépassent
for bx, ang in [(6, -2), (18, -1), (31, -3), (44, -1)]:
    for k in range(10):
        put(bx + k*ang//3, top - k, "#1e1410"); put(bx + 1 + k*ang//3, top - k, "#2e2018")
for x in range(x0, x1):
    for k in range(random.randint(1, 4)): put(x, top-k, random.choice(["#1a1210", "#2a1c16"]))
window(8, 60, burnt=True); window(36, 60, burnt=True)
window(8, 84, burnt=True)
# porte arrachée + braises
rect(30, 86, 12, 26, "#140c0a"); rect(29, 85, 14, 1, "#5a3e2a")
for _ in range(22):
    blend(random.randint(8, 50), random.randint(56, 110), "#ff6a20", .9)
for (ex, ey) in [(12, 66), (40, 64), (34, 104), (14, 90)]:
    for i in range(-3, 4):
        for j in range(-3, 4):
            d = math.hypot(i, j)
            if d < 3.5: blend(ex+i, ey+j, "#ff8a30", .5*(1-d/3.5))
    put(ex, ey, "#ffe080")

# 2) Chapelle au loin (plus petite, derrière), clocher abîmé
cx0 = 104
for x in range(cx0, cx0+26):
    for y in range(70, HORIZON-2):
        put(x, y, "#d8cbb8" if x < cx0+20 else "#b0a090")
rect(cx0+8, 52, 10, 18, "#d8cbb8"); rect(cx0+15, 52, 3, 18, "#b0a090")
for k in range(6): rect(cx0+8+k//2, 52-k, 10-k, 1, "#8a4a3a")
rect(cx0+11, 56, 4, 6, "#2a1c20"); put(cx0+12, 60, "#c8a040"); put(cx0+13, 60, "#c8a040")
rect(cx0+12, 42, 1, 6, "#3a2a2a"); rect(cx0+10, 44, 5, 1, "#3a2a2a")   # croix
rect(cx0+10, 92, 6, 14, "#4a3020"); rect(cx0+10, 92, 6, 1, "#6a4a2a")
soot(cx0, 70, 12, 20, .8)
tile_roof(cx0, cx0+26, 66, 2, "#9a4a32", "#6a2e22")

# 3) Cabane rebâtie de la famille de Pablo (centre)
hx0, hx1, htop = 60, 102, 78
for x in range(hx0, hx1):
    for y in range(htop, HORIZON):
        plank = (x - hx0) % 5
        c = ["#7a5434", "#8a6040", "#8a6040", "#946a46", "#5a3c26"][plank]
        if random.random() < .06: c = "#4a3020"
        put(x, y, c)
# toit en tôle ondulée rouillée
for r in range(8):
    y = htop - 8 + r
    for x in range(hx0 - 4 + (7-r)//2, hx1 + 4 - (7-r)//2):
        c = "#8a8a90" if x % 3 else "#5a5a62"
        if random.random() < .18: c = random.choice(["#9a5a30", "#7a4424"])
        put(x, y, c)
rect(hx0-4, htop, hx1-hx0+8, 1, "#3a3a40")
# porte ouverte, lumière chaude
rect(76, 90, 11, 22, "#ffb048"); rect(76, 90, 11, 2, "#ffe0a0"); rect(75, 89, 13, 1, "#3a2418"); rect(75, 89, 1, 23, "#3a2418"); rect(87, 89, 1, 23, "#3a2418")
for j in range(24):
    for i in range(-6 - j//2, 17 + j//2):
        blend(76+i, HORIZON+j, "#ffb048", .28*(1-j/24))
window(92, 88, 5, 6, lit=True, shutter=None)
rect(64, 84, 9, 6, "#d8c8a0"); rect(65, 85, 7, 1, "#8a4a3a"); rect(65, 87, 5, 1, "#8a4a3a")  # écriteau
# bidons, sacs, plante en pot
rect(62, 104, 6, 8, "#3a5a7a"); rect(62, 104, 6, 1, "#5a7a9a")
for (sx, sy) in [(96, 104), (99, 106)]:
    rect(sx, sy, 6, 6, "#c8b088"); rect(sx, sy, 6, 1, "#e0d0a8"); put(sx+2, sy+2, "#8a7050")

# 4) Maison coloniale à droite (abîmée mais debout), balcon, volets verts
rx0 = 134
for x in range(rx0, W):
    for y in range(40, HORIZON):
        c = hx("#e8b85a") if x < W-10 else sh("#e8b85a", .8)
        if random.random() < .07: c = sh(c, .92)
        put(x, y, c)
tile_roof(rx0+2, W, 34, 3, "#b0503a", "#7a3224")
rect(rx0, 40, W-rx0, 2, "#8a4a2a")
window(142, 50, lit=False); window(168, 50, lit=True)
# balcon en bois
rect(136, 66, 52, 2, "#4a2e1c"); rect(136, 60, 52, 1, "#5a3a24")
for x in range(137, 188, 3): rect(x, 61, 1, 5, "#5a3a24")
for x in (140, 160, 180): rect(x-1, 57, 3, 3, "#9a4a2a"); put(x, 56, "#d84a6a"); put(x-1, 55, "#e86a8a"); put(x+1, 56, "#6aa040")
window(146, 80, lit=True); rect(166, 82, 14, 30, "#5a3420"); rect(166, 82, 14, 2, "#7a4a2c"); put(176, 98, "#c8a040")
rect(rx0, HORIZON-5, W-rx0, 5, "#9a6a40")
soot(rx0, 40, 14, 34, .9)   # coin noirci côté incendie
# lanterne murale
rect(162, 72, 3, 4, "#2a2018"); put(163, 74, "#ffe080")
for i in range(-6, 7):
    for j in range(-6, 7):
        d = math.hypot(i, j)
        if d < 6: blend(163+i, 74+j, "#ffc060", .35*(1-d/6))

# ---------- FUMÉE (colonne qui monte de la maison brûlée) ----------
for k in range(420):
    t = random.random()
    y = int(50 - t*50); x = int(22 + t*30 + random.gauss(0, 3 + t*7))
    r = 1 + int(t*3)
    col = random.choice(["#4a3e44", "#5a4c52", "#6a5a5e"])
    for i in range(-r, r+1):
        for j in range(-r, r+1):
            if i*i + j*j <= r*r: blend(x+i, y+j, col, .10 + .12*(1-t))

# ---------- OBJETS DE LA PLACE ----------
# puits en pierre avec toit
wx, wy = 112, 138
for i in range(22):
    for j in range(12):
        c = "#8a8478" if ((i//4 + j//3) % 2) else "#9a9488"
        if i % 4 == 0 or j % 3 == 0: c = "#5e5a52"
        put(wx+i, wy+j, c)
rect(wx-1, wy-2, 24, 2, "#b0aa9c"); rect(wx+2, wy-2, 18, 1, "#2a4a5a")
rect(wx+1, wy-20, 2, 18, "#4a3020"); rect(wx+19, wy-20, 2, 18, "#4a3020")
for r in range(5): rect(wx-3+r, wy-24+r, 28-2*r, 1, "#9a4a32" if r % 2 else "#7a3424")
rect(wx+3, wy-14, 16, 1, "#6a4a2a"); rect(wx+10, wy-13, 2, 5, "#5a3a24"); rect(wx+9, wy-8, 4, 3, "#6a4a2a")
# charrette avec sacs de plantes (gauche)
cx, cy = 14, 142
rect(cx, cy, 30, 10, "#7a5232"); rect(cx, cy, 30, 2, "#9a6a42"); rect(cx+30, cy+4, 10, 2, "#5a3a24")
for k in range(4): rect(cx+2+k*7, cy-6, 6, 7, "#c8b088"); rect(cx+2+k*7, cy-6, 6, 1, "#e0d0a8"); put(cx+4+k*7, cy-7, "#6cc040"); put(cx+5+k*7, cy-8, "#4f9a30")
for wxx in (cx+5, cx+23):
    for i in range(-5, 6):
        for j in range(-5, 6):
            d = math.hypot(i, j)
            if 3.5 < d < 5.5: put(wxx+i, cy+12+j, "#3a2418")
            elif d < 1.5: put(wxx+i, cy+12+j, "#6a4a2a")
# tas de décombres fumants (droite)
for k in range(60):
    x = 150 + int(random.gauss(0, 7)); y = 150 + int(abs(random.gauss(0, 3)))
    rect(x, y, random.randint(2, 4), 1, random.choice(["#2a1c16", "#3a2820", "#1a1210"]))
for _ in range(8): put(150 + random.randint(-8, 8), 150 + random.randint(0, 3), random.choice(["#ff7a20", "#ffc040"]))
# bananier en pot (premier plan droit)
px_, py_ = 176, 168
rect(px_-4, py_, 9, 8, "#a0502e"); rect(px_-4, py_, 9, 1, "#c06a3e")
for (dx, dy, l) in [(-1, -1, 14), (1, -1, 16), (0, -1, 18)]:
    for k in range(l): put(px_+dx, py_+dy-k, "#3a6a2a")
for (ang, ln) in [(-2.4, 12), (-.7, 13), (-1.6, 10), (-2.9, 9), (-.2, 10)]:
    for k in range(ln):
        x = px_ + int(math.cos(ang)*k); y = py_ - 14 + int(math.sin(ang)*k*.6) + k*k//28
        put(x, y, "#4f8a30"); put(x, y+1, "#3a6a24"); put(x, y-1, "#6aa040")

# ---------- OMBRES DOUCES SOUS LES PERSONNAGES (posées avant eux) ----------
def shadow(x, y, w):
    for i in range(-w, w+1):
        for j in range(-2, 3):
            if (i*i)/(w*w) + (j*j)/4 <= 1: blend(x+i, y+j, "#1a1010", .45)

# ---------- PERSONNAGES ----------
def sprite(rows, pal, width):
    rows = [r.center(width, ".") for r in rows]
    im = Image.new("RGBA", (width, len(rows)), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".": im.putpixel((x, y), hx(pal[ch]))
    return im
BASE = dict(o="#1a1018", s="#c08860", S="#8f5f40", e="#1a1018", m="#7a4030")
pablo = sprite([
    "oooo", "ohhhoo", "ohHHhhho", "ohhhhhhhho", "ohssssssho", "osesssseso", "ossssssso".ljust(10, "o")[:10],
    "oSsmmsSo", "oSSSSo", "orrrrrro", "owwwwwwwwo", "oswwWwwwso", "oswwWwwwso", "oSwwwwwwSo",
    "oppppppo", "oppPPppo", "oppooppo", "oPpooPpo", "obboobbo", "oooooooo",
], dict(BASE, h="#2a1a14", H="#4a3020", r="#b83a3a", w="#e8e0cc", W="#b8ae98", p="#4a5878", P="#34405a", b="#3a2418"), 12)
mere = sprite([
    "oooo", "ohhhho", "ohhHHhho", "ohhhhhhhho", "ohsssssho".ljust(10, "o")[:10], "ohesssseho", "ohssssssho",
    "ohSmmSho", "ohSSSSho", "ohfffffho".ljust(10, "o")[:10], "ofFffffFfo", "osffffffso", "osffffffso", "oaaaaaaaao",
    "oaAaaAaaAao", "oaaaAaaaaAao", "oAaaaaAaaaAo", "oaaaaaaaaaaao".ljust(14, "o")[:14], "oooooooooooo", "obbo..obbo".replace(".", "o")[:0] or "obboobbo", "oooooooo",
], dict(BASE, h="#1e1410", H="#3a2618", f="#4a7a9a", F="#355a74", a="#c8503a", A="#e8c050", b="#3a2418"), 14)
vieux = sprite([
    "oooo", "oHHHHo", "oHhHhHho", "oooooooooooooo", "oHhHhHhHhHhHhHo"[:14], "oooooooooooooo",
    "osssssso", "oseSSeso", "osswwsso", "oSwwwwSo", "okkkkkko", "okkkkkkkko", "oskkKkkkso", "oskkKkkkso",
    "okkkkkkkko", "oppppppo", "oppooppo", "oppooppo", "obboobbo", "oooooooo",
], dict(BASE, H="#e8dcc0", h="#1a1018", w="#d8d8d0", k="#6a4a3a", K="#4a3428", p="#d8d0b8", b="#3a2418"), 16)
enfant = sprite([
    "oooo", "ohhhho", "ohhhhhho", "ohsssssho".ljust(8, "o")[:8], "oesssseo", "osssmsso", "oSSSSo",
    "oyyyyyyo", "osyyyyso", "osyyyyso", "oppppppo", "oppooppo", "obboobbo", "oooooooo",
], dict(BASE, h="#2a1a14", y="#e8c050", p="#6a4a3a", b="#3a2418"), 10)
chien = sprite([
    "oo......", "oyo.....".replace(".", "") and "oyyo", "oyyyoooooooo", "oyeyyyyyyyyyo", "oynyyyyyyyyyo",
    "ooyyYyyyyyyo", "oyyyyyyyyyyo", "oyoo....oyo".replace(".", "o")[:0] or "oyyooooooyyo", "oyyo....oyyo".replace(".", "o")[:0] or "ooo......ooo".replace(".", "o")[:0] or "oooo....oooo".replace("....", "oooo")[:0] or "oo........oo".replace(".", "o")[:0] or "oo........oo".replace("........", "oooooooo"),
], dict(BASE, y="#b08050", Y="#8a6038", e="#1a1018", n="#1a1018"), 14)

def place(im, x, y, shadow_w=None):
    if shadow_w: shadow(x + im.width//2, y + im.height - 1, shadow_w)
    img.alpha_composite(im, (x, y))
place(mere, 89, 92, 5)          # sur le seuil de la cabane
place(vieux, 132, 150, 6)       # près des décombres
place(enfant, 52, 160, 4)
place(chien, 62, 172, 6)

# ---------- LUMIÈRE GLOBALE : teinte chaude au sol, vignette ----------
for y in range(H):
    for x in range(W):
        d = math.hypot((x - W/2) / (W/2), (y - H/2) / (H/2))
        if d > .75: blend(x, y, "#0c0810", min(.55, (d - .75) * 1.2))

def b64(im):
    buf = io.BytesIO(); im.save(buf, "PNG"); return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
try: s = json.load(open("sprites.json"))
except FileNotFoundError: s = {}
s["village"] = b64(img); s["pablo_hd"] = b64(pablo); s["mere"] = b64(mere); s["vieux"] = b64(vieux)
json.dump(s, open("sprites.json", "w"))
img.resize((W*3, H*3), Image.NEAREST).save("/tmp/claude-0/s/855570216347/scratchpad/maquette/village_preview.png")
big = Image.new("RGBA", (60, 24), (60, 50, 40, 255))
for i, sp in enumerate([pablo, mere, vieux, enfant]): big.alpha_composite(sp, (i*15 if sp.width <= 15 else i*14, 2))
big.resize((600, 240), Image.NEAREST).save("/tmp/claude-0/s/855570216347/scratchpad/maquette/chars_preview.png")
print("ok")
