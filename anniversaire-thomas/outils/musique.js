// Fabrique la musique (surf-rock) échantillon par échantillon, sans aucun fichier audio externe.
// Usage : node outils/musique.js sortie.wav   (puis conversion en mp3 avec ffmpeg)
const fs = require('fs');
const FE = 44100, DUREE = 60, N = FE * DUREE;
const TEMPS = 60 / 160, MES = TEMPS * 4;            // un temps, une mesure (1,5 s)
const nouv = () => new Float32Array(N);
const sec = nouv(), reverbe = nouv(), basse = nouv(), droite = nouv();
let g = 51;                                          // hasard reproductible
const alea = () => ((g = (g * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// --- Instruments ---------------------------------------------------------
// Corde pincée (Karplus-Strong) : une boucle de bruit qui s'adoucit toute seule
function corde(t, midi, duree, vol, { doux = .5, garde = .997, sortie = sec, rev = .5, glisse = 0 } = {}) {
  const L = FE / hz(midi), n0 = Math.floor(t * FE), n = Math.floor(duree * FE), T = 4096, b = new Float32Array(T);
  let w = 0, lp = 0;
  for (let i = 0; i < L; i++) { lp += (alea() - lp) * .75; b[i] = lp; }
  w = Math.ceil(L);
  for (let i = 0; i < n && n0 + i < N; i++) {
    const LL = L * 2 ** (-glisse * Math.min(1, i / n) / 12) - .5;
    const p = w - LL, k = Math.floor(p), f = p - k;
    const at = q => b[((q % T) + T) % T];
    const a = at(k) * (1 - f) + at(k + 1) * f, c = at(k - 1) * (1 - f) + at(k) * f;
    const v = (a * (1 - doux) + c * doux) * garde;
    b[w % T] = v; w++;
    const e = Math.min(1, i / 40) * Math.min(1, (n - i) / 500);
    const s = Math.tanh(v * 2.6) * vol * e;
    if (n0 + i >= 0) { sortie[n0 + i] += s; reverbe[n0 + i] += s * rev; }
  }
}
const guitare = (t, m, d, v = .3, o = {}) => corde(t, m, d, v, { doux: .32, garde: .9975, rev: .75, ...o });
// Trémolo à la surf : la même note re-piquée en doubles croches
function tremolo(t, m, d, v = .27) {
  const pas = TEMPS / 4, n = Math.round(d / pas);
  for (let i = 0; i < n; i++) guitare(t + i * pas, m, pas * 1.25, v * (i % 2 ? .75 : 1));
}
const bas = (t, m, d, v = .5) => corde(t, m, d, v, { doux: .5, garde: .995, sortie: basse, rev: 0 });
function onde(t, d, vol, fn, rev = .2) {            // générateur libre
  const n0 = Math.floor(t * FE), n = Math.floor(d * FE);
  for (let i = 0; i < n && n0 + i < N; i++) { const s = fn(i / FE, i / n) * vol; sec[n0 + i] += s; reverbe[n0 + i] += s * rev; }
}
function bruit(t, d, vol, f1, f2, env, rev = .2) {  // bruit filtré passe-bande, f1 -> f2
  let l = 0, b = 0;
  onde(t, d, vol, (s, p) => { const f = 2 * Math.sin(Math.PI * Math.min(.16, (f1 + (f2 - f1) * p) / FE)); l += f * b; const h = alea() - l - .6 * b; b += f * h; return b * env(p, s); }, rev);
}
const dec = k => (p, s) => Math.exp(-s * k);
const caisse = (t, v = .9) => onde(t, .28, v, s => Math.sin(2 * Math.PI * (48 * s + 9 * (1 - Math.exp(-s * 30)))) * Math.exp(-s * 13), .03);
const claire = (t, v = .5) => { bruit(t, .22, v * .9, 2600, 1800, dec(19), .35); onde(t, .12, v * .6, s => Math.sin(2 * Math.PI * 195 * s) * Math.exp(-s * 28), .2); };
const tom = (t, f, v = .6) => onde(t, .35, v, s => Math.sin(2 * Math.PI * (f * s + 3 * (1 - Math.exp(-s * 25)))) * Math.exp(-s * 10), .3);
const charley = (t, v = .1) => bruit(t, .06, v, 7000, 7000, dec(60), .05);
const crash = (t, v = .3) => bruit(t, 2.2, v, 6500, 5000, dec(2.2), .3);
const orgue = (t, notes, d, v = .035) => notes.forEach(m => onde(t, d, v, (s, p) => {
  const f = hz(m) * (1 + .004 * Math.sin(40 * s)); let x = 0; for (const h of [1, 2, 3, 4, 6]) x += Math.sin(2 * Math.PI * f * h * s) / h; return x * Math.min(1, s * 200, (d - s) * 60); }, .4));
const ping = (t, f, v, k = 9) => onde(t, .9, v, s => (Math.sin(2 * Math.PI * f * s) + .6 * Math.sin(2 * Math.PI * f * 2.76 * s) + .3 * Math.sin(2 * Math.PI * f * 5.4 * s)) * Math.exp(-s * k), .5);

// --- Batterie surf : boum tchac-tchac boum tchac ---------------------------
function batterie(m, { fin = false } = {}) {
  const t = m * MES;
  caisse(t); claire(t + TEMPS); claire(t + TEMPS * 1.5, .42); caisse(t + TEMPS * 2); caisse(t + TEMPS * 2.5, .6);
  if (!fin) claire(t + TEMPS * 3); else for (let i = 0; i < 8; i++) (i < 4 ? claire : (x, v) => tom(x, 210 - i * 16, v))(t + TEMPS * 2 + i * TEMPS / 4, .35 + i * .05);
  for (let i = 0; i < 8; i++) charley(t + i * TEMPS / 2, i % 2 ? .07 : .12);
}
const bassline = (m, f) => [0, 0, 7, 0, 12, 0, 7, 10].forEach((d, i) => bas(m * MES + i * TEMPS / 2, f + d, TEMPS / 2, i ? .42 : .55));

// --- Morceau --------------------------------------------------------------
// Intro (0-6 s) : arpège au lever du soleil, puis grande glissade
[57, 64, 69, 72, 76, 72].forEach((m, i) => guitare(.75 + i * TEMPS, m, 2, .2));
[55, 62, 67, 71].forEach((m, i) => guitare(3 + i * TEMPS, m, 1.6, .22));
for (let i = 0; i < 12; i++) claire(4.5 + i * TEMPS / 3, .1 + i * .035);
guitare(4.5, 81, 1.5, .5, { glisse: 29, rev: 1 }); guitare(4.52, 76, 1.5, .4, { glisse: 29, rev: 1 });
// Thème A : cadence andalouse La m - Sol - Fa - Mi
const themeA = [[69, 2], [71, 1], [72, 1], [76, 3], [74, 1], [74, 2], [72, 1], [71, 1], [67, 4], [69, 2], [72, 1], [77, 1], [76, 2], [72, 2], [68, 1], [71, 1], [74, 1], [77, 1], [76, 4]];
const rac = [45, 45, 43, 43, 41, 41, 40, 40];
function theme(m0, notes, oct = 0) { let t = m0 * MES; for (const [m, d] of notes) { tremolo(t, m + oct, d * TEMPS); t += d * TEMPS; } }
crash(6); theme(4, themeA); rac.forEach((r, i) => { bassline(4 + i, r - 12 + (r < 41 ? 12 : 0)); batterie(4 + i, { fin: i % 4 === 3 }); });
// Le pastis (18-27 s) : apéro, on se calme
crash(18, .2);
[[45, [69, 72, 76]], [45, [69, 72, 76]], [38, [69, 74, 77]], [45, [69, 72, 76]], [41, [69, 72, 77]], [40, [68, 71, 76]]].forEach(([r, acc], i) => {
  const t = (12 + i) * MES;
  [0, 1.5, 2, 3.5].forEach(b => bas(t + b * TEMPS, r - 12 + (r < 41 ? 12 : 0), TEMPS * .9, .5));
  [1, 3].forEach(b => { orgue(t + b * TEMPS, acc, .14, .05); claire(t + b * TEMPS, .22); }); caisse(t, .7); caisse(t + TEMPS * 2, .6);
  for (let k = 0; k < 8; k++) charley(t + k * TEMPS / 2, .08);
  [0, 1, 2, 1].forEach((k, j) => guitare(t + (j + .5) * TEMPS, acc[k], .5, .16));
});
for (let i = 0; i < 8; i++) tom(26.25 + i * TEMPS / 4, 120 + i * 14, .3 + i * .04);
// La pétanque (27-33 s) : suspense... CLANG... reprise
crash(27, .2);
for (let i = 0; i < 12; i++) { bas(27 + i * TEMPS / 2, 40 - 12 + 12, .15, .4); guitare(27 + i * TEMPS / 2, 52 + (i >> 2), .1, .22); }
[3150, 4210, 2380].forEach((f, i) => ping(29.25, f, .16, 6 + i * 2)); caisse(29.25, 1); crash(29.25, .3);
guitare(30, 76, 2, .3); guitare(30, 71, 2, .25); guitare(30, 68, 2, .25);
[20, 21].forEach(m => { bassline(m, 40); batterie(m, { fin: m === 21 }); }); theme(20, [[76, 1], [77, 1], [76, 1], [74, 1], [71, 1], [74, 1], [77, 1], [80, 1]]);
// Le grand saut (33-39 s)
crash(33); theme(22, [[81, 2], [83, 1], [84, 1], [83, 2], [79, 2], [81, 2], [77, 2], [79, 1], [77, 1], [74, 1], [71, 1]]);
[45, 43, 41, 43].forEach((r, i) => { bassline(22 + i, r - 12); batterie(22 + i, { fin: i === 3 }); });
// Roulement (39-40,5 s) puis "Joyeux anniversaire" en Do, version surf (domaine public)
crash(39, .35); bassline(26, 43 - 12); for (let i = 0; i < 16; i++) (i < 8 ? claire : (t, v) => tom(t, 230 - i * 9, v))(39 + i * TEMPS / 4, .15 + i * .03);
const air = require('../partition.js').AIR;
air.forEach(([t, m, d]) => { d >= TEMPS * 1.5 ? tremolo(t, m, d, .3) : guitare(t, m, d * 1.1, .5); guitare(t, m - 12, d, .25); });
[[36, [60, 64, 67]], [43, [59, 62, 67]], [43, [59, 62, 67]], [36, [60, 64, 67]]].forEach(([r, a], i) => {
  const m = 27 + i; bassline(m, r > 40 ? r - 12 : r); batterie(m, { fin: i % 4 === 3 }); if (i % 4 === 0) crash(m * MES);
  [1, 1.5, 3].forEach(b => orgue(m * MES + b * TEMPS, a, .15, .05)); });
// 46,5 s : reprise... coupée net par la sardine à 47,25 s (la bande qui s'arrête)
crash(46.5); caisse(46.5); claire(46.875); bas(46.5, 36, .7, .5);
caisse(47.25, 1); tom(47.25, 70, .9); guitare(47.27, 72, .7, .5, { glisse: 34, rev: 0 });
onde(47.95, .1, .1, (s, p) => Math.sin(2 * Math.PI * 660 * s) * (1 - p)); onde(48.3, .1, .1, (s, p) => Math.sin(2 * Math.PI * 550 * s) * (1 - p));
onde(48.75, .7, .55, (s, p) => { const ph = 2 * Math.PI * (92 * s - 28 * s * s) + 1.6 * Math.sin(2 * Math.PI * 27 * s); let x = 0; for (let h = 1; h < 9; h++) x += Math.sin(ph * h) / h; return x * Math.sin(Math.PI * p) ** .6 * (.7 + .3 * Math.sin(2 * Math.PI * 21 * s)); }, .5);   // le rot
for (let i = 0; i < 12; i++) claire(49.5 + i * TEMPS / 6, .06 + i * .035);                      // la mèche
// 50,25 s : décollage
caisse(50.25, 1); crash(50.25, .5); bruit(50.25, 3.9, .5, 250, 2600, p => Math.min(1, p * 9) * (1 - p) ** .6, .3);
for (let i = 0; i < 16; i++) { guitare(50.25 + i * TEMPS / 4, 57 + i, .12, .4); guitare(50.25 + i * TEMPS / 4, 64 + i, .12, .25); } for (let i = 0; i < 8; i++) (i % 2 ? claire : caisse)(50.25 + i * TEMPS / 2, .7);
// 51,75 s : l'espace, l'air au thérémine
{ let t = 51.75, f0 = hz(79); [[79, .5], [79, .5], [91, 1], [88, 1], [84, 1], [84, 1], [83, 1], [81, 2]].forEach(([m, d]) => { const D = d * 2.25 / 8, f1 = hz(m), a = f0; let ph = 0;
  onde(t, D, .2, (s, p) => { ph += 2 * Math.PI * (a + (f1 - a) * Math.min(1, s * 14)) * (1 + .018 * Math.sin(38 * s)) / FE; return (Math.sin(ph) + .25 * Math.sin(2 * ph)) * Math.min(1, s * 150, (D - s) * 150); }, 1); f0 = f1; t += D; });
  for (let i = 0; i < 12; i++) bas(51.75 + i * TEMPS / 2, i % 2 ? 48 : 36, .16, .5); for (let i = 0; i < 6; i++) caisse(51.75 + i * TEMPS, .6); }
// 54 s : pétage de plombs, l'air deux fois trop vite, et un demi-ton plus haut la deuxième fois
crash(54, .5); for (const k of [0, 1]) { let t = 54 + k * 1.125; for (const [m, d] of [[77, .5], [77, .5], [76, 1], [72, 1], [74, 2], [72, 1]]) { for (const o of [0, 12, 7]) guitare(t, m + k + o, d * .19, o === 7 ? .12 : .34); t += d * .1875; } }
for (let i = 0; i < 12; i++) { caisse(54 + i * TEMPS / 2, .7); claire(54 + (i + .5) * TEMPS / 2, .45); bas(54 + i * TEMPS / 2, 36 + (i > 5) + (i % 2) * 12, .17, .5); if (i % 2 === 0) orgue(54 + i * TEMPS / 2, [60, 66, 72].map(m => m + i), .12, .04); }
// 56,25 s : retour au bar, l'air de rien... puis ta-daam
caisse(56.25, 1); ping(56.25, 1760, .2, 5); [60, 64, 67].forEach((m, i) => guitare(56.3 + i * .05, m, 2, .16));
[[57.75, [55, 59, 62, 67]], [58.125, [55, 59, 65, 71]], [58.5, [48, 60, 64, 67, 72]]].forEach(([t, a], j) => { a.forEach((m, i) => guitare(t + i * .012, m, j > 1 ? 1.5 : .3, .24)); caisse(t, .8); if (j > 1) { crash(t, .35); bas(t, 36, 1.4, .6); } });

// --- Bruitages ------------------------------------------------------------
const cloche = (p) => Math.sin(Math.PI * p);
for (const [t, d, v] of [[0, 3.4, .5], [2.6, 3.4, .5], [47.4, 2.4, .3]]) bruit(t, d, v, 350, 900, p => cloche(p) ** 2, .1);   // vagues
function cigales(t, d, v) { bruit(t, d, v, 5600, 5600, (p, s) => Math.min(1, s * 2, (d - s) * 2) * (.35 + .65 * (Math.sin(2 * Math.PI * 22 * s) > 0)) * (.6 + .4 * Math.sin(2 * Math.PI * 1.3 * s)), .05); }
cigales(0, 6, .11); cigales(27, 2.2, .1); cigales(29.7, 3, .05); cigales(47.7, .9, .13); cigales(56.4, 3.6, .1);
for (const t of [1.2, 1.7, 3.6, 48.1]) onde(t, .4, .06, (s, p) => { const ph = 2 * Math.PI * (1500 * s - 700 * s * s); return (Math.sin(ph) + .5 * Math.sin(2 * ph)) * cloche(p); }, .8);   // gabians
for (const c of [6, 18, 27, 33, 39]) bruit(c - .55, 1.1, .5, 500, 3200, p => cloche(p) ** 2, .2);           // rideau de vague
bruit(18.5, 1.6, .22, 900, 1500, p => cloche(p) ** .5, .1);
for (let i = 0; i < 5; i++) { bruit(20.25 + i * .75, .6, .28, 700, 1700, p => cloche(p) ** .5, .1); ping(20.25 + i * .75, 880 * 2 ** ([0, 2, 4, 7, 9][i] / 12), .1, 7); }
for (const [t, f] of [[24, 2300], [24.375, 2700], [24.75, 2500]]) { ping(t, f, .12, 14); bruit(t, .4, .3, 1200, 500, dec(8)); }
bruit(34.1, 1.6, .3, 600, 3500, p => p * (1 - p) * 4, .4); bruit(37.8, 1.2, .8, 900, 300, dec(4), .3); caisse(37.8, 1);
for (const [t] of require('../partition.js').FEUX) { onde(t, .5, .5, s => Math.sin(2 * Math.PI * (60 * s + 3 * (1 - Math.exp(-s * 20)))) * Math.exp(-s * 8), .5); bruit(t + .05, .9, .1, 5000, 3000, (p, s) => Math.exp(-s * 4) * (alea() > .4 ? 1.6 : .2), .4); }
ping(57, 2093, .15, 4); bruit(46.2, 1, .5, 200, 700, p => p, .2); bruit(47.5, .8, .5, 900, 300, dec(5), .3);

// --- Réverbe à ressort (peignes + passe-tout) et mixage ----------------------
function peigne(x, d, g2) { const y = nouv(); let l = 0; for (let i = 0; i < N; i++) { const r = i >= d ? y[i - d] : 0; l += (r - l) * .55; y[i] = x[i] + l * g2; } return y; }
function tout(x, d, g2) { const y = nouv(); for (let i = 0; i < N; i++) { const a = i >= d ? x[i - d] : 0, b = i >= d ? y[i - d] : 0; y[i] = -g2 * x[i] + a + g2 * b; } return y; }
const canal = ds => { const s = nouv(); for (const d of ds) { const c = peigne(reverbe, d, .8); for (let i = 0; i < N; i++) s[i] += c[i] * .1; } return tout(tout(s, 556, .5), 225, .5); };
const rg = canal([1557, 1617, 1491, 1422]), rd = canal([1580, 1640, 1514, 1445]);
let max = 0; const G = nouv(), D = nouv();
for (let i = 0; i < N; i++) {
  const fin = Math.min(1, (N - i) / (FE * 1.2)), m = sec[i] * .8 + basse[i] * .75;
  G[i] = Math.tanh((m + rg[i]) * .95) * fin; D[i] = Math.tanh((m + rd[i]) * .95) * fin; max = Math.max(max, Math.abs(G[i]), Math.abs(D[i]));
}
const o = Buffer.alloc(44 + N * 4);
o.write('RIFF', 0); o.writeUInt32LE(36 + N * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22);
o.writeUInt32LE(FE, 24); o.writeUInt32LE(FE * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { o.writeInt16LE(G[i] / max * 31000 | 0, 44 + i * 4); o.writeInt16LE(D[i] / max * 31000 | 0, 46 + i * 4); }
fs.writeFileSync(process.argv[2], o); console.log('ok, crête', max.toFixed(2));
