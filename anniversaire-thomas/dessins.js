// Boîte à dessins : tout ce qui se dessine sur le canvas (1920 x 1080), sans notion de scénario.
const L = 1920, H = 1080, TAU = Math.PI * 2;
const C = { nuit: '#0a2a5e', bleu: '#1155b8', mer: '#1389d6', lagon: '#27c3d9', ecume: '#fff8e7', pastis: '#ffd23f', ambre: '#f29a1f', corail: '#ff5a43', rose: '#ff8f7a', ocre: '#e8a657', peau: '#d98e5f' };
let c;                                                   // contexte 2D courant

// --- Petits outils de calcul ---
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => borne((t - a) / (b - a));       // avancement de 0 à 1 entre deux instants
const doux = x => x * x * (3 - 2 * x);
const sortie = x => 1 - (1 - x) ** 3;
const elast = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2 ** (-9 * x) * Math.sin((x * 9 - .75) * TAU / 3) * 1;
const hasard = n => { const s = Math.sin(n * 127.1 + 51) * 43758.5453; return s - Math.floor(s); };
const pulse = t => Math.exp(-((t / .375) % 1) * 4);       // petit coup à chaque temps
const teinte = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], k)))})`; };

// --- Formes de base ---
function poly(pts, col) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } }
function rond(x, y, r, col) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = col; c.fill(); }
function ovale(x, y, a, b, col, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); if (col) { c.fillStyle = col; c.fill(); } }
function trait(pts, l, col) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = l; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
function boite(x, y, w, h, r, col) { c.beginPath(); c.roundRect(x, y, w, h, r); if (col) { c.fillStyle = col; c.fill(); } }
function fond(a, b, y0 = 0, y1 = H) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-300, y0 - (y0 ? 0 : 300), L + 600, y1 - y0 + 300); }
function dans(x, y, rot, s, f, sy = s) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, sy); f(); c.restore(); }
// Courbe lisse passant par des points (Catmull-Rom), renvoie une liste de points
function lisse(p, n = 14) {
  const r = [];
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d;
    for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); r.push([f(0), f(1)]); } }
  r.push(p[p.length - 1]); return r;
}

// --- Lettrage : lettres épaisses qui surgissent une à une ---
function lettrage(txt, x, y, taille, o = {}) {
  const { dt = 9, col = C.pastis, ombre = C.nuit, prof = .1, police = 'Shrikhand', pas = .035, onde = 0, rot = 0, max = 1720, contour = C.ecume, t = 0, sortie: so = 0 } = o;
  c.save(); c.font = `${taille}px ${police}`; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  const total = c.measureText(txt).width, e = Math.min(1, max / total);
  c.translate(x, y); c.rotate(rot); c.scale(e * (1 - so), e * (1 - so)); c.lineJoin = 'round';
  const L2 = [...txt].map((ch, i, a) => ({ ch, x: c.measureText(a.slice(0, i).join('')).width + c.measureText(ch).width / 2 - total / 2, k: elast(prog(dt, i * pas, i * pas + .6)), dy: onde * Math.sin(t * 5 + i * .55) })).filter(l => l.k > .01);
  const passe = f => L2.forEach(l => { c.save(); c.translate(l.x, l.dy); c.scale(l.k, l.k); f(l); c.restore(); });
  const P = taille * prof;
  c.strokeStyle = c.fillStyle = ombre; c.lineWidth = taille * .13;
  for (let i = 6; i > 0; i--) passe(l => { c.strokeText(l.ch, P * i / 6, P * i / 6); });
  if (contour) { c.strokeStyle = contour; c.lineWidth = taille * .1; passe(l => c.strokeText(l.ch, 0, 0)); }
  c.fillStyle = col; passe(l => c.fillText(l.ch, 0, 0));
  c.restore();
}
// Bandeau de légende, façon étiquette collée
function etiquette(txt, x, y, dt, { fondCol = C.ecume, col = C.nuit, taille = 52, rot = -.03, fin = 99 } = {}) {
  const k = elast(prog(dt, 0, .5)) * (1 - prog(dt, fin, fin + .2)); if (k <= 0) return;
  dans(x, y, rot, k, () => { c.font = `${taille}px "Lilita One"`; const w = c.measureText(txt).width + taille * 1.3, h = taille * 1.65;
    boite(-w / 2 + 9, -h / 2 + 9, w, h, 14, 'rgba(10,42,94,.55)'); boite(-w / 2, -h / 2, w, h, 14, fondCol);
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, taille * .04); });
}

// --- Décor ---
function soleil(x, y, r, t, { col = C.pastis, rayons = '#ffe58a', lattes = false, a = .5 } = {}) {
  c.save(); c.globalAlpha = a; c.fillStyle = rayons; c.beginPath();
  for (let i = 0; i < 18; i++) { const q = i / 18 * TAU + t * .12; c.moveTo(x, y); c.lineTo(x + Math.cos(q) * 2300, y + Math.sin(q) * 2300); c.lineTo(x + Math.cos(q + TAU / 36) * 2300, y + Math.sin(q + TAU / 36) * 2300); c.closePath(); }
  c.fill(); c.restore();
  c.save(); c.beginPath();
  if (lattes) { let yy = y - r; for (let i = 0; i < 8; i++) { const h = r * .33 - i * r * .03; c.rect(x - r, yy, 2 * r, h); yy += h + i * r * .016; } } else c.rect(x - r, y - r, 2 * r, 2 * r);
  c.clip(); const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#fff0a8'); g.addColorStop(.5, col); g.addColorStop(1, lattes ? C.corail : col); rond(x, y, r, g); c.restore();
}
function nuage(x, y, s, col = C.ecume) { dans(x, y, 0, s, () => { rond(-90, 0, 45, col); rond(-30, -35, 62, col); rond(45, -22, 52, col); rond(100, 5, 38, col); boite(-135, 0, 275, 44, 22, col); }); }
// Notre-Dame de la Garde, « la Bonne Mère », avec ses rayures et sa statue dorée
function bonneMere(x, y, s, clair = '#fff1d6', sombre = '#d9825b') {
  dans(x, y, 0, s, () => {
    const raye = (a, b, w, h) => { for (let i = 0; i < h / 14; i++) { c.fillStyle = i % 2 ? sombre : clair; c.fillRect(a, b + i * 14, w, Math.min(14, h - i * 14) + .6); } };
    poly([[-200, 60], [-170, 0], [170, 0], [200, 60]], sombre); c.fillStyle = clair; c.fillRect(-172, -6, 344, 12);
    raye(-40, -86, 180, 86); poly([[-46, -86], [146, -86], [130, -108], [-30, -108]], sombre);        // nef
    raye(78, -140, 60, 40); ovale(108, -140, 34, 36, sombre); rond(108, -180, 5, C.pastis);             // dôme
    raye(-112, -210, 74, 210); c.fillStyle = C.nuit; for (const [a, b] of [[-98, -190], [-70, -190], [-98, -130], [-70, -130]]) { boite(a, b, 16, 34, 8, C.nuit); }
    c.fillStyle = clair; c.fillRect(-120, -218, 90, 12); raye(-100, -262, 50, 46); boite(-92, -290, 34, 30, 4, sombre);
    ovale(-75, -318, 13, 30, C.pastis); rond(-75, -352, 9, C.pastis); rond(-60, -334, 7, C.pastis); poly([[-88, -300], [-62, -300], [-58, -286], [-92, -286]], C.pastis);
  });
}
function collines(y, t, col1, col2, avecEglise = true, px = 0) {
  poly([[-100, y], [-100, y - 90], ...lisse([[-100, y - 90], [160, y - 170], [380, y - 110], [620, y - 210], [900, y - 90], [1200, y - 150], [1500, y - 70], [1800, y - 190], [2050, y - 110]]).map(([a, b]) => [a - px * .5, b]), [2050, y]], col1);
  if (avecEglise) { poly([...lisse([[1080 - px, y], [1250 - px, y - 120], [1400 - px, y - 205], [1560 - px, y - 205], [1700 - px, y - 110], [1900 - px, y]])], col2); bonneMere(1480 - px, y - 205, .72); }
}
// Façades du Vieux-Port
function facades(x, y, n, s = 1, g0 = 0) {
  const cols = ['#f6c177', '#ef9a6b', '#fbe0a8', '#e77f5f', '#f4b183', '#fff0cf'];
  dans(x, y, 0, s, () => { let xx = 0; for (let i = 0; i < n; i++) { const w = 74 + hasard(i + g0) * 34, h = 130 + hasard(i * 3 + g0) * 80;
    c.fillStyle = cols[(i * 5 + g0) % 6]; c.fillRect(xx, -h, w + 1, h); poly([[xx - 5, -h], [xx + w + 5, -h], [xx + w - 4, -h - 18], [xx + 4, -h - 18]], '#c9553d');
    for (let r = 0; r < Math.floor((h - 40) / 40); r++) for (let q = 0; q < 3; q++) { const wx = xx + 12 + q * (w - 24) / 3; c.fillStyle = '#28609b'; c.fillRect(wx, -h + 16 + r * 40, 12, 22); c.fillStyle = i % 2 ? '#3aa7a0' : '#8fc7e8'; c.fillRect(wx - 5, -h + 16 + r * 40, 5, 22); c.fillRect(wx + 12, -h + 16 + r * 40, 5, 22); }
    c.fillStyle = i % 2 ? C.corail : C.bleu; c.fillRect(xx + 6, -34, w - 12, 9); c.fillStyle = 'rgba(10,42,94,.45)'; c.fillRect(xx + 12, -25, w - 24, 25); xx += w; } });
}
// Pointu : la barque marseillaise
function pointu(x, y, s, t, col = C.corail) { dans(x, y + Math.sin(t * 2 + x) * 6, Math.sin(t * 1.7 + x) * .05, s, () => {
  trait([[0, -10], [0, -190]], 8, '#6b3d23'); poly([[8, -185], [118, -50], [8, -40]], C.ecume); poly([[8, -92], [83, -92], [100, -70], [8, -66]], col);
  poly(lisse([[-120, -34], [-90, 20], [0, 34], [90, 20], [128, -44], [60, -20], [0, -14], [-60, -18], [-120, -34]]), col); trait(lisse([[-110, -16], [0, 6], [116, -24]]), 7, C.ecume); }); }
function mer(y, t, cols, amp = 14, v = 60) { cols.forEach((col, i) => { const yy = y + i * (H - y) / cols.length, p = [[L + 100, H + 200], [-100, H + 200]];
  for (let x = -100; x <= L + 100; x += 40) p.push([x, yy + Math.sin(x * .011 + t * v / 30 + i * 2) * amp * (1 + i * .5) + Math.sin(x * .023 - t * 1.4 + i) * amp * .5]); poly(p, col); }); }
function reflets(x, y, w, h, t, col = 'rgba(255,248,231,.7)') { for (let i = 0; i < 16; i++) { const k = i / 16, l = w * (.25 + k) * (.5 + .5 * Math.sin(t * 3 + i * 2.1)); boite(x - l / 2 + Math.sin(i * 7) * 30 * k, y + k * h, l, 5 + k * 9, 6, col); } }
function gabian(x, y, s, t) { const a = Math.sin(t * 9 + x) * 26; dans(x, y, 0, s, () => { trait(lisse([[-80, -a], [-40, -28 - a * .4], [0, 0], [40, -28 - a * .4], [80, -a]]), 12, C.ecume); trait([[-80, -a], [-66, -a * .9 - 8]], 12, '#566'); trait([[80, -a], [66, -a * .9 - 8]], 12, '#566'); ovale(4, 5, 24, 11, C.ecume); poly([[26, 0], [44, 6], [26, 10]], C.ambre); }); }

// --- Personnages et objets ---
function genou(a, b, l1, l2, sens) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .1, Math.hypot(dx, dy) || 1), q = Math.acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * sens + Math.atan2(dy, dx); return [a[0] + Math.cos(q) * l1, a[1] + Math.sin(q) * l1]; }
function verre(x, y, s, rot = 0) { dans(x, y, rot, s, () => { poly([[-24, -36], [24, -36], [19, 34], [-19, 34]], 'rgba(255,255,255,.55)'); poly([[-22, -20], [22, -20], [18, 30], [-18, 30]], '#ffe67a'); boite(-14, -26, 15, 15, 3, '#fffbe0'); boite(3, -22, 14, 14, 3, '#fffbe0'); }); }
function planche(l = 300) { ovale(0, 0, l / 2, 17, '#e8a02c'); ovale(0, -5, l / 2 - 2, 15, C.pastis); c.save(); ovale(0, -5, l / 2 - 2, 15); c.clip(); c.fillStyle = C.corail; c.fillRect(l * .22, -30, 14, 60); c.fillRect(l * .3, -30, 8, 60); c.fillStyle = C.bleu; c.fillRect(-l * .35, -30, 24, 60); c.restore(); poly([[-l * .4, 8], [-l * .34, 8], [-l * .4, 38]], C.corail); }
// Thomas : bob jaune, lunettes noires, maillot 51. flex = flexion des jambes, verreMain = l'apéro à la main
function thomas(x, y, rot, s, t, { flex = .5, bras = 0, verreMain = false, plancheOn = true, face = 1 } = {}) {
  dans(x, y, rot, s, () => {
    if (plancheOn) planche(320);
    const o = Math.sin(t * 8) * 5, pg = [-66, -18], pd = [68, -18], ha = [-8, -128 + flex * 46 + o], ep = [ha[0] + 24 + flex * 14, ha[1] - 100 + flex * 8], P = C.peau;
    const jambe = (p, sens, col) => { const g = genou(ha, p, 66, 66, sens); trait([ha, g, p], 28, col); trait([ha, [mix(ha[0], g[0], .9), mix(ha[1], g[1], .9)]], 40, sens > 0 ? '#e14430' : C.corail); trait([p, [p[0] + 22, p[1] + 3]], 20, col); };
    const mg = [ep[0] - 108, ep[1] + 20 - bras * 100 + Math.sin(t * 6) * 16], md = [ep[0] + 104, ep[1] + 6 - bras * 90 + Math.cos(t * 6) * 14];
    const b = (m, sens, col) => { const g = genou(ep, m, 60, 60, sens); trait([ep, g, m], 21, col); trait([ep, [mix(ep[0], g[0], .6), mix(ep[1], g[1], .6)]], 30, C.lagon); rond(m[0], m[1], 14, col); };
    b(mg, -1, '#c67c4f'); jambe(pg, 1, '#c67c4f'); jambe(pd, -1, P);
    trait([ha, ep], 62, C.ecume);                                                             // maillot
    const a = Math.atan2(ep[1] - ha[1], ep[0] - ha[0]) + Math.PI / 2;
    dans(mix(ha[0], ep[0], .55), mix(ha[1], ep[1], .55), a, 1, () => { c.fillStyle = C.lagon; c.fillRect(-31, -46, 62, 14); c.fillStyle = C.bleu; c.font = '46px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('51', 0, 0); });
    b(md, 1, P); if (verreMain) verre(md[0] + 4, md[1] - 34, 1.15, Math.sin(t * 6) * .08);
    dans(ep[0] + 10, ep[1] - 58, Math.sin(t * 8) * .04, 1, () => {                              // tête
      trait([[-6, 30], [-4, 10]], 24, '#c67c4f'); ovale(0, 0, 34, 37, P); ovale(-30, 6, 8, 11, '#c67c4f');
      boite(-8, -12, 25, 19, 7, '#14202e'); boite(17, -12, 20, 19, 7, '#14202e'); trait([[-30, -6], [36, -6]], 5, '#14202e'); trait([[-2, -8], [6, -8]], 4, '#7fd4ff');
      c.beginPath(); c.arc(12, 11, 14, .1, Math.PI * .85); c.closePath(); c.fillStyle = '#fff'; c.fill();
      poly([[-30, -18], [-24, -54], [24, -54], [31, -18]], C.pastis); c.fillStyle = C.bleu; c.fillRect(-29, -30, 59, 11); ovale(0, -18, 47, 10, '#f3b81f'); });
  });
}
function cigale(x, y, s, t, rot = 0) { dans(x, y, rot, s, () => { const v = Math.sin(t * 50) * .05;
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) trait([[q * 14, -10 + i * 16], [q * 42, -16 + i * 22], [q * 50, i * 24]], 5, '#4b3a22');
  ovale(0, 26, 22, 48, '#7a5a2e'); for (let i = 0; i < 4; i++) { c.fillStyle = '#a87c3c'; c.fillRect(-20 + i * 2, 14 + i * 13, 40 - i * 4, 5); }
  for (const q of [-1, 1]) { dans(q * 14, -8, q * (-.22 + v), 1, () => { ovale(q * 10, 48, 18, 64, 'rgba(214,240,235,.85)'); trait([[0, 0], [q * 10, 100]], 3, '#8fb7a8'); trait([[q * 5, 30], [q * 20, 70]], 2, '#8fb7a8'); }); }
  ovale(0, -20, 28, 22, '#94703a'); ovale(0, -40, 32, 16, '#7a5a2e'); rond(-28, -44, 10, C.corail); rond(28, -44, 10, C.corail); rond(-31, -47, 3, '#fff'); rond(25, -47, 3, '#fff'); }); }
function sardine(x, y, s, t, rot = 0) { dans(x, y, rot, s, () => { const q = Math.sin(t * 7) * 26;
  poly([[-370, 0], [-500, -100 + q], [-458, q * .6], [-500, 100 + q]], '#4a7fa8');
  poly([[-60, -105], [40, -178], [80, -96]], '#4a7fa8'); poly([[-80, 100], [0, 160], [30, 96]], '#4a7fa8');
  const corps = lisse([[-400, 0], [-200, -88], [80, -118], [300, -80], [420, 8], [300, 84], [80, 118], [-200, 78], [-400, 0]]); poly(corps, '#dcecf2'); c.save(); poly(corps); c.clip();
  poly([[-420, -140], [430, -140], [430, -20], [200, -34], [-100, -28], [-420, 4]], '#3c78ad'); poly([[-420, 0], [-100, -30], [200, -36], [430, -22], [430, -6], [200, -16], [-100, -8], [-420, 14]], C.lagon);
  for (let i = 0; i < 7; i++) rond(-240 + i * 68, -46, 11, C.nuit); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(-290 + i * 56 + j * 26, 18 + j * 28, 22, -1.1, 1.1); c.lineWidth = 4; c.strokeStyle = '#a9c8d6'; c.stroke(); } c.restore();
  c.beginPath(); c.arc(232, 0, 88, -1.05, 1.05); c.lineWidth = 8; c.strokeStyle = '#8fb3c4'; c.stroke(); rond(338, -24, 25, '#fff'); rond(345, -20 + Math.sin(t * 3) * 4, 13, '#14202e'); rond(349, -26, 4, '#fff'); trait([[312, -58], [360, -50]], 8, C.nuit); trait(lisse([[418, 14], [388, 26], [366, 22]]), 7, '#3c5f78'); }); }
function boule(x, y, r, t, num, rot, { visage = false } = {}) {
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#c9d6de'); g.addColorStop(1, '#5d7484'); rond(x, y, r, g);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); dans(x, y, rot, r / 100, () => { for (const q of [-78, -64, 64, 78]) trait([[-110, q], [110, q]], 5, 'rgba(20,45,65,.45)'); if (!visage) { c.font = '92px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.nuit; c.fillText(num, 0, 4); } });
  c.restore();
  if (visage) dans(x, y, 0, r / 100, () => { c.font = '66px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.nuit; c.fillText(num, 0, -46); boite(-58, -14, 52, 36, 12, '#14202e'); boite(6, -14, 52, 36, 12, '#14202e'); trait([[-70, -8], [70, -8]], 8, '#14202e'); trait([[-44, -4], [-28, -4]], 6, '#7fd4ff'); c.beginPath(); c.arc(0, 36, 28, .15, Math.PI - .15); c.closePath(); c.fillStyle = '#fff'; c.fill(); });
}
function bouteille(x, y, rot, s, eau) { dans(x, y, rot, s, () => {              // goulot à l'origine, corps vers le haut
  const v = eau ? 'rgba(190,236,250,.9)' : '#e8941c', o = eau ? '#8fd3ea' : '#c06f0d';
  poly(lisse([[-22, 0], [-24, -110], [-84, -190], [-88, -300], [-88, -520], [88, -520], [88, -300], [84, -190], [24, -110], [22, 0]], 6), v); poly([[40, -200], [66, -210], [66, -505], [40, -505]], o); trait([[-62, -230], [-62, -480]], 12, 'rgba(255,255,255,.6)');
  boite(-28, -40, 56, 34, 6, eau ? C.bleu : C.nuit);
  dans(0, -365, eau ? -Math.PI / 2 : Math.PI / 2, 1, () => { boite(-90, -90, 180, 180, 4, eau ? C.ecume : C.bleu); if (!eau) boite(-90, -66, 180, 132, 0, C.pastis); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = eau ? C.bleu : C.corail; c.font = eau ? '56px "Lilita One"' : '116px Shrikhand'; c.fillText(eau ? 'EAU' : '51', 0, eau ? -14 : 6); if (eau) { c.font = '34px "Lilita One"'; c.fillText('fraîche', 0, 34); } }); }); }
function feu(dt, x, y, col) { if (dt < 0 || dt > 1.9) return; const p = sortie(prog(dt, 0, 1.3)), a = 1 - prog(dt, 1, 1.9); c.save(); c.globalAlpha = a;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) { const q = i / 20 * TAU + k * .16, r = p * (250 - k * 75), r0 = r * (.55 + .4 * prog(dt, .3, 1.4)), g = dt * dt * 45; trait([[x + Math.cos(q) * r0, y + Math.sin(q) * r0 + g], [x + Math.cos(q) * r, y + Math.sin(q) * r + g]], 7 - k, k === 1 ? C.ecume : col); }
  if (dt < .15) rond(x, y, 42 * (1 - dt / .15), '#fff3c4'); c.restore(); }
function gerbe(x, y, dt, n, force, col = C.ecume, g0 = 0) { if (dt < 0 || dt > 1.8) return; for (let i = 0; i < n; i++) { const q = -Math.PI * (.12 + .76 * hasard(i + g0)), v = force * (.35 + .65 * hasard(i * 3 + g0)); rond(x + Math.cos(q) * v * dt, y + Math.sin(q) * v * dt + 900 * dt * dt, (7 + 16 * hasard(i * 7 + g0)) * (1 - dt / 1.8), i % 4 ? col : '#9fe6f0'); } }

// La sardine après le gâteau : gros ventre, réacteur à bougies, et Thomas sur le dos
function sardineFusee(x, y, s, rot, t, { ventre = 1, meche = 0, feu: f = 0, pilote = true } = {}) { dans(x, y, rot, s, () => {
  if (f > 0) { [['#ff5a43', 1], [C.ambre, .74], [C.pastis, .5], [C.ecume, .26]].forEach(([col, k], i) => { const l = f * k * (520 + 90 * Math.sin(t * 41 + i)); poly(lisse([[-400, -84 * k], [-500, -120 * k], [-430 - l * .6, -60 * k + Math.sin(t * 37) * 16], [-430 - l, Math.sin(t * 53 + i) * 30], [-430 - l * .6, 60 * k], [-500, 120 * k], [-400, 84 * k]]), col); });
    for (let i = 0; i < 16; i++) { const p = (hasard(i) + t * 2.4) % 1; rond(-640 - p * 700, (hasard(i * 3) - .5) * (120 + p * 330), 14 + p * 44, i % 2 ? 'rgba(255,248,231,.5)' : 'rgba(255,143,122,.5)'); } }
  if (ventre) { ovale(20, 62, 285, 178 * ventre, '#a9c8d6'); ovale(20, 54, 280, 174 * ventre, '#dcecf2'); }
  sardine(0, 0, 1, t); 
  if (meche > 0) for (let k = 0; k < 51; k++) { const a = k * 2.4, r = Math.sqrt(k / 51), fx = 20 + Math.cos(a) * r * 235, fy = 92 + Math.sin(a) * r * 105, v = meche * (1 + .3 * Math.sin(t * 19 + k)); ovale(fx, fy, 9 * meche, 19 * v, '#ff8a1f'); ovale(fx, fy + 4, 5 * meche, 10 * v, '#fff3a0'); }
  if (pilote) thomas(20, -120, 0, .95, t, { flex: .8, bras: .8, plancheOn: false }); }); }
// Gueule grande ouverte vue de face, qui monte du fond ; ouv : 1 ouverte, 0 fermée. devant = mâchoires seules
function gueule(x, y, s, ouv, t, devant) { dans(x, y, 0, s, () => {
  if (!devant) { ovale(0, -20, 330, 120, '#6b1430'); return; }
  for (const q of [-1, 1]) { c.save(); c.scale(q, 1); dans(300, 60, ouv * .55, 1, () => {
    const m = lisse([[0, 60], [30, -120], [-30, -330], [-170, -470], [-300, -520], [-300, -300], [-300, 60]]); const pied = q < 0 ? '#3c78ad' : '#dcecf2'; poly(m, pied); if (q < 0) { rond(-90, -190, 62, '#fff'); rond(-105, -205, 32, '#14202e'); rond(-92, -222, 10, '#fff'); trait([[-160, -290], [-30, -262]], 20, C.nuit); }
    for (let i = 0; i < 6; i++) poly([[-300, -490 + i * 82], [-300, -425 + i * 82], [-352, -458 + i * 82]], C.ecume); }); c.restore(); }
  poly([[-330, 30], [0, 70], [0, 1500], [-330, 1500]], '#3c78ad'); poly([[330, 30], [0, 70], [0, 1500], [330, 1500]], '#dcecf2'); poly(lisse([[-40, 60], [-15, 400], [-40, 900], [-20, 1500]]).concat([[45, 1500], [45, 60]]), C.lagon); }); }

// La grande vague : bandes de couleur entre une courbe intérieure (le tube) et une extérieure
function grandeVague(t, k = 1) {
  const w = (a, f, p) => Math.sin(t * f + p) * a;
  const I = lisse([[2200, 905], [1700, 915], [1220, 905], [900, 850], [742, 690], [716, 500], [810, 350 + w(8, 3, 0)], [1000, 300 + w(10, 3, 1)], [1180, 350 + w(14, 3, 2)], [1268, 455 + w(18, 3, 2.4)]], 12);
  const O = lisse([[2200, 1300], [1600, 1300], [900, 1300], [330, 1180], [190, 860], [270, 480], [500, 200 + w(8, 2, 0)], [840, 80 + w(10, 2, 1)], [1140, 190 + w(12, 3, 2)], [1268, 455 + w(18, 3, 2.4)]], 12);
  poly([[-200, 1300], ...lisse([[-200, 700 + w(16, 2, 3)], [120, 560], [360, 330], [600, 160]]), [620, 1300]], '#0b3f8f');
  poly([[-200, 1300], ...lisse([[-200, 830 + w(14, 2.4, 1)], [120, 720], [300, 560], [430, 400]]), [700, 1300]], C.nuit);
  const B = i => I.map((p, j) => { const q = i + (i > 0 && i < 1 ? Math.sin(j * .16 - t * 7 + i * 9) * .02 : 0); return [mix(p[0], O[j][0], q), mix(p[1], O[j][1], q)]; });
  const cols = ['#7fe6e4', C.lagon, C.mer, '#1a6fd0', C.bleu, '#0b3f8f'], lim = [0, .12, .3, .5, .68, .86, 1];
  cols.forEach((col, i) => poly([...B(lim[i]), ...B(lim[i + 1]).reverse()], col));
  for (let i = 0; i < 26; i++) { const kk = .06 + hasard(i) * .85, l = B(kk), n = l.length, d = Math.floor((hasard(i * 5) + t * (.55 + .3 * hasard(i * 2))) % 1 * n), e = Math.min(n - 1, d + 9); if (e - d > 2) trait(l.slice(d, e), 5 + 4 * hasard(i * 9), 'rgba(255,248,231,.75)'); }  // eau qui remonte
  const n = O.length; for (let i = 0; i < 44; i++) { const j = Math.floor(n * (.58 + .42 * i / 43)), p = O[Math.min(n - 1, j)]; rond(p[0] + Math.sin(i * 5 + t * 6) * 9, p[1] + Math.cos(i * 3 + t * 7) * 9, 20 + 16 * hasard(i) + i * .32, i % 3 ? C.ecume : '#cdf3f2'); }   // écume de la lèvre
  for (let i = 0; i < 34; i++) { const p = (hasard(i) + t * (.9 + hasard(i * 3) * .6)) % 1; rond(1240 + (hasard(i * 7) - .35) * 150 + p * 60, 470 + p * p * 420, 15 * (1 - p * .6), i % 3 ? C.ecume : '#9fe6f0'); }
  return I;
}
// Rideau de vague entre deux scènes : p va de -1 (rien) à 0 (tout couvert) à 1 (rien)
function rideau(p, t) { if (p <= -1 || p >= 1) return; ['#7fe6e4', C.lagon, C.mer, C.bleu, C.nuit].reverse().forEach((col, i, a) => { const r = i * 110, tete = p < 0 ? mix(-600, L + 750, doux(p + 1)) + 450 - r : L + 1200, queue = p > 0 ? mix(-900, L + 200, doux(p)) + r : -900;
  const bord = (x, s) => { const q = []; for (let y = -60; y <= H + 60; y += 30) q.push([x + Math.sin(y * .006 + t * 5 + i) * 60 - Math.abs(Math.sin(y * .02 + t * 3)) * 46 * s, y]); return q; }; const T = bord(tete, 1); poly([...T, ...bord(queue, -1).reverse()], col); if (p < 0 && i === 0) T.forEach(([x, y], j) => rond(x, y, 24 + 16 * hasard(j), C.ecume)); }); }
