"""Petite bibliothèque de dessin pixel art partagée par tous les scripts de outils/art."""
import math, random
from PIL import Image

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

def hx(c, a=255):
    if isinstance(c, tuple): return c if len(c) == 4 else c + (a,)
    return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (a,)

def mix(a, b, t):
    a, b = hx(a), hx(b)
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)

def shade(c, f):
    c = hx(c)
    if f < 1: return tuple(int(v * f) for v in c[:3]) + (255,)
    return tuple(int(v + (255 - v) * (f - 1)) for v in c[:3]) + (255,)

class Canvas:
    def __init__(self, w, h, bg=(0, 0, 0, 0), seed=1):
        self.w, self.h = w, h
        self.img = Image.new("RGBA", (w, h), hx(bg) if bg != (0, 0, 0, 0) else bg)
        self.P = self.img.load()
        self.rng = random.Random(seed)

    def inside(self, x, y): return 0 <= x < self.w and 0 <= y < self.h
    def put(self, x, y, c):
        x, y = int(x), int(y)
        if self.inside(x, y): self.P[x, y] = hx(c)
    def get(self, x, y): return self.P[int(x), int(y)]
    def blend(self, x, y, c, a):
        x, y = int(x), int(y)
        if not self.inside(x, y) or a <= 0: return
        o = self.P[x, y]
        if o[3] == 0: self.P[x, y] = hx(c)[:3] + (int(255 * min(1, a)),); return
        self.P[x, y] = mix(o, c, min(1, a))[:3] + (o[3],)
    def rect(self, x, y, w, h, c):
        for i in range(int(x), int(x + w)):
            for j in range(int(y), int(y + h)): self.put(i, j, c)
    def dither(self, x, y, t): return t * 16 > BAYER[int(y) % 4][int(x) % 4] + .5
    def ellipse(self, cx, cy, rx, ry, c, ang=0.0):
        ca, sa = math.cos(ang), math.sin(ang)
        R = int(max(rx, ry)) + 1
        for i in range(-R, R + 1):
            for j in range(-R, R + 1):
                u = i * ca + j * sa; v = -i * sa + j * ca
                if (u / rx) ** 2 + (v / ry) ** 2 <= 1: self.put(cx + i, cy + j, c)
    def glow(self, cx, cy, r, c, a):
        for i in range(-r, r + 1):
            for j in range(-r, r + 1):
                d = math.hypot(i, j)
                if d < r: self.blend(cx + i, cy + j, c, a * (1 - d / r))
    def outline(self, col="#1a1018"):
        """Contour 1 px autour des pixels opaques (pour les sprites)."""
        src = self.img.copy(); S = src.load()
        for x in range(self.w):
            for y in range(self.h):
                if S[x, y][3]: continue
                if any(0 <= x+dx < self.w and 0 <= y+dy < self.h and S[x+dx, y+dy][3] > 128
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    self.P[x, y] = hx(col)
    def paste(self, other, x, y): self.img.alpha_composite(other.img if isinstance(other, Canvas) else other, (int(x), int(y)))
    def save(self, path): self.img.save(path); return path

def sprite(rows, pal, width=None):
    """Sprite à partir de lignes de caractères ('.' = transparent). Lignes centrées sur `width`."""
    width = width or max(len(r) for r in rows)
    rows = [r.center(width, ".") for r in rows]
    c = Canvas(width, len(rows))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".": c.put(x, y, pal[ch])
    return c
