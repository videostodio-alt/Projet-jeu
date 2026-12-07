"""Visuels de l'écran clicker : décor de la clairière, produit par palier, icônes des employés.
Usage : python3 clicker.py   (écrit dans ../../assets)"""
import math, os
from pixel import Canvas, hx, mix, shade
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets")

# ---------------------------------------------------------------- décor 192x120
def clairiere():
    W, H = 192, 120
    c = Canvas(W, H, "#000000", seed=21)
    r = c.rng
    SKY = ["#f6c27a", "#f0a868", "#e08a5c", "#b86a5a"]
    for y in range(H):  # fond de forêt : lumière dorée qui traverse
        for x in range(W):
            t = y / 60
            i = min(len(SKY) - 2, int(t * (len(SKY) - 1))); f = t * (len(SKY) - 1) - i
            c.put(x, y, SKY[i + 1] if c.dither(x, y, min(1, f)) else SKY[i])
    def treeline(base, amp, col, hi, seed):
        for x in range(W):
            h = int(base - amp * abs(math.sin(x * .09 + seed)) - amp * .5 * abs(math.sin(x * .23 + seed * 2)))
            for y in range(h, H): c.put(x, y, col)
            c.put(x, h, hi)
    treeline(54, 18, "#6a5a4a", "#8a7058", 1)
    treeline(64, 14, "#3e4a34", "#56623e", 4)
    # troncs en arrière-plan
    for k in range(14):
        x = r.randrange(0, W); w = r.randint(2, 5)
        c.rect(x, 20 + r.randint(0, 20), w, 80, "#2a2a22")
        c.rect(x, 20, 1, 80, "#3a3a2c")
    treeline(78, 10, "#2a3a24", "#3e5a2e", 7)
    # rayons de lumière obliques
    for k in range(5):
        x0 = 20 + k * 38 + r.randint(-6, 6)
        for y in range(0, 100):
            for w_ in range(6):
                x = x0 + w_ + y * .45
                c.blend(x, y, "#ffe8a8", .10 * (1 - y / 100))
    # sol herbeux de la clairière
    for y in range(84, H):
        t = (y - 84) / (H - 84)
        for x in range(W):
            base = mix("#4f7a2c", "#2f4a1c", t)
            n = r.random()
            c.put(x, y, shade(base, 1.12) if n < .12 else shade(base, .85) if n < .3 else base)
    for _ in range(160):  # brins d'herbe
        x, y = r.randrange(W), r.randrange(86, H)
        for k in range(r.randint(2, 4)): c.put(x, y - k, r.choice(["#6a9a3a", "#7aaa44", "#5a8a32"]))
    # fleurs
    for _ in range(18):
        x, y = r.randrange(W), r.randrange(88, H)
        c.put(x, y, r.choice(["#f0e0a0", "#e86a8a", "#f6f0e8"]))
    # souche au centre (le produit sera posé dessus)
    cx, top = 96, 92
    c.ellipse(cx, top + 14, 26, 5, "#1a2a12")  # ombre
    for y in range(top, top + 14):
        for x in range(cx - 20, cx + 21):
            k = (x - cx + 20) / 40
            col = "#5a3a22" if k < .2 else "#7a5232" if k < .7 else "#4a2e1a"
            if (x * 7 + y) % 9 == 0: col = shade(col, .8)
            c.put(x, y, col)
    c.ellipse(cx, top, 20, 5, "#b08a5a")
    c.ellipse(cx, top, 15, 3.6, "#c8a06a")
    c.ellipse(cx, top, 9, 2.2, "#b08a5a")
    c.ellipse(cx, top, 3, 1, "#c8a06a")
    c.glow(cx, top - 10, 34, "#fff0c0", .22)
    # vignette
    for y in range(H):
        for x in range(W):
            d = math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2))
            if d > .8: c.blend(x, y, "#100808", min(.6, (d - .8) * 1.5))
    return c.save(os.path.join(OUT, "scenes", "clairiere.png"))

# ---------------------------------------------------------------- produits 40x40
def leaf(c, x, y, ln, wd, ang, col="#4f9a30"):
    """Feuille ovale ombrée, avec nervure, orientée selon ang."""
    ca, sa = math.cos(ang), math.sin(ang)
    for i in range(-ln - 1, ln + 2):
        for j in range(-ln - 1, ln + 2):
            u = i * ca + j * sa; v = -i * sa + j * ca
            if u < 0: continue
            prof = math.sin(math.pi * u / ln) * wd if u <= ln else -1
            if abs(v) <= prof:
                lit = v < 0
                col2 = shade(col, 1.18) if lit else shade(col, .82)
                if abs(v) < .6: col2 = shade(col, .7)
                if lit and u < ln * .5 and abs(v) > prof * .5: col2 = shade(col, 1.32)
                c.put(x + i, y + j, col2)

def produit_plante():
    c = Canvas(40, 40, seed=5)
    # panier tressé
    for y in range(28, 38):
        for x in range(9, 31):
            if (x - 20) ** 2 / 121 + (y - 28) ** 2 / 110 > 1: continue
            col = "#a8783e" if (x + (y // 2) * 2) % 4 < 2 else "#8a5e2c"
            if y % 2 == 0: col = shade(col, .9)
            c.put(x, y, col)
    c.rect(9, 27, 22, 2, "#c89a58")
    # tiges
    for (x0, x1, top) in [(20, 16, 10), (20, 24, 8), (20, 20, 5), (20, 12, 15), (20, 28, 14)]:
        for k in range(28 - top):
            t = k / max(1, 28 - top)
            c.put(round(x0 + (x1 - x0) * t), 28 - k, "#3a6a24")
    # feuilles
    for (x, y, ang, ln) in [(16, 11, -2.3, 9), (24, 9, -.7, 9), (20, 6, -1.57, 8), (12, 16, -2.8, 8), (28, 15, -.25, 8),
                            (14, 20, 2.9, 7), (26, 20, .2, 7), (19, 14, -1.9, 7), (22, 14, -1.1, 7)]:
        leaf(c, x, y, ln, 3.2, ang)
    # petites baies
    for (x, y) in [(18, 18), (23, 19), (21, 21)]:
        c.put(x, y, "#c83a2a"); c.put(x + 1, y, "#e85a3a"); c.put(x, y + 1, "#8a2a1a")
    c.outline()
    return c.save(os.path.join(OUT, "sprites", "produit_1.png"))

def produit_feuilles():
    c = Canvas(40, 40, seed=6)
    # plateau de tri en bois
    c.ellipse(20, 32, 17, 5, "#6a4424"); c.ellipse(20, 31, 16, 4, "#9a6a3a"); c.ellipse(20, 31, 13, 3, "#b07c46")
    # bouquet de feuilles triées, en éventail depuis un même point
    for ang, ln, col in [(-2.75, 13, "#3f8a2a"), (-.4, 13, "#3f8a2a"), (-2.3, 15, "#4a9030"),
                         (-.85, 15, "#4a9030"), (-1.9, 17, "#56a238"), (-1.25, 17, "#56a238"), (-1.57, 19, "#62b040")]:
        leaf(c, 20, 28, ln, 2.6, ang, col)
    # lien de ficelle autour des tiges
    c.rect(18, 25, 5, 2, "#e8dcc0"); c.put(17, 27, "#e8dcc0"); c.put(23, 27, "#e8dcc0"); c.put(22, 28, "#c8bca0")
    # deux feuilles posées à plat devant
    leaf(c, 8, 32, 9, 2.4, -.15, "#3f8a2a"); leaf(c, 23, 33, 9, 2.4, .1, "#4a9030")
    c.outline()
    return c.save(os.path.join(OUT, "sprites", "produit_2.png"))

# ---------------------------------------------------------------- icônes 16x16
def icon(name, draw):
    c = Canvas(16, 16, seed=hash(name) % 1000)
    draw(c); c.outline()
    return c.save(os.path.join(OUT, "icons", name + ".png"))

def head(c, skin="#c08860", hair="#2a1a14"):
    c.rect(5, 6, 6, 6, skin); c.rect(5, 6, 6, 2, hair); c.put(6, 9, "#1a1018"); c.put(9, 9, "#1a1018")
    c.rect(5, 11, 6, 1, shade(skin, .8))

def i_cueilleur(c):
    head(c); c.rect(2, 5, 12, 1, "#e8dcc0"); c.rect(4, 3, 8, 2, "#e8dcc0")
    for x in range(2, 14, 2): c.put(x, 5, "#1a1018")
    c.rect(4, 12, 8, 4, "#4f7a9a"); c.rect(10, 11, 5, 4, "#a8783e"); c.put(11, 10, "#6cc040"); c.put(13, 10, "#4f9a30")

def i_trieuse(c):
    head(c, "#a87050"); c.rect(4, 4, 8, 3, "#c8503a"); c.put(12, 6, "#c8503a"); c.put(12, 7, "#c8503a")
    c.rect(4, 12, 8, 4, "#d8a830"); c.rect(1, 13, 5, 2, "#9a6a3a"); c.put(2, 12, "#6cc040"); c.put(4, 12, "#6cc040")

def i_sechoir(c):
    c.rect(2, 3, 1, 12, "#5a3a22"); c.rect(13, 3, 1, 12, "#5a3a22")
    for y in (4, 8, 12):
        c.rect(2, y, 12, 1, "#8a6040")
        for x in range(3, 13, 2): c.put(x, y + 1, "#5aa838"); c.put(x, y + 2, "#3f8a2a")

def i_atelier(c):
    c.rect(2, 7, 12, 8, "#9a6a40"); c.rect(11, 7, 3, 8, "#7a5232")
    for k in range(4): c.rect(1 + k, 6 - k, 14 - 2 * k, 1, "#8a8a90")
    c.rect(11, 1, 2, 4, "#5a5a62"); c.put(12, 0, "#9a9aa0")
    c.rect(6, 10, 4, 5, "#3a2418"); c.rect(3, 9, 2, 2, "#ffb048")

def i_camionnette(c):
    c.rect(1, 6, 9, 6, "#c8503a"); c.rect(10, 8, 5, 4, "#e8dcc0"); c.rect(11, 9, 3, 2, "#6fb0d0")
    c.rect(2, 4, 7, 2, "#a8783e"); c.put(3, 3, "#6cc040"); c.put(6, 3, "#4f9a30")
    for x in (4, 12): c.rect(x - 1, 12, 3, 3, "#1a1018"); c.put(x, 13, "#8a8a90")

def i_entrepot(c):
    c.rect(1, 6, 14, 9, "#8a8478"); c.rect(1, 6, 14, 1, "#a8a296")
    for k in range(3): c.rect(2 + k, 5 - k, 12 - 2 * k, 1, "#7a3424")
    c.rect(5, 9, 6, 6, "#5a5a62")
    for y in range(9, 15, 2): c.rect(5, y, 6, 1, "#3a3a40")

def i_main(c):  # icône des améliorations de clic
    c.rect(5, 6, 6, 8, "#c08860"); c.rect(5, 2, 2, 5, "#c08860"); c.rect(8, 4, 2, 3, "#c08860"); c.rect(11, 5, 2, 4, "#c08860")
    c.rect(5, 12, 6, 2, "#8f5f40")

def i_palier(c):
    for y in range(16):
        w = 7 - abs(y - 7)
        if w > 0: c.rect(8 - w, y, 2 * w, 1, "#e8c050" if y < 8 else "#c89a30")
    c.put(7, 4, "#fff0a0"); c.put(6, 6, "#fff0a0")

if __name__ == "__main__":
    for d in ("scenes", "sprites", "icons"): os.makedirs(os.path.join(OUT, d), exist_ok=True)
    print(clairiere()); print(produit_plante()); print(produit_feuilles())
    for n, f in [("cueilleur", i_cueilleur), ("trieuse", i_trieuse), ("sechoir", i_sechoir), ("atelier", i_atelier),
                 ("camionnette", i_camionnette), ("entrepot", i_entrepot), ("main", i_main), ("palier", i_palier)]:
        print(icon(n, f))
