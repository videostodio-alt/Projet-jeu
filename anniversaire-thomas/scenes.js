// Le scénario : une fonction par scène, puis dessiner(ctx, t) choisit la bonne. t va de 0 à 60 s.
const COUPES = [0, 6, 18, 27, 33, 39, 52.5];

// 0-6 s : lever de soleil sur le Vieux-Port
function scMarseille(t) {
  const k = sortie(prog(t, 0, 5));
  fond(teinte('#ff8f7a', '#ffc25e', k), '#ffe9b0', 0, 760);
  soleil(700, mix(860, 430, k), 190, t, { rayons: '#fff3c4', a: .5 * k });
  nuage(250 + t * 14, 250, 1.1); nuage(1700 - t * 10, 170, .9);
  collines(720, t, '#f0a07a', '#cf6d55', true, t * 8);
  facades(-60, 742, 8, 1.05, 2); facades(1560 - t * 4, 742, 6, .95, 7);
  mer(740, t, ['#2aa9dd', C.mer, '#1167c4', C.bleu], 7, 30); reflets(700, 765, 330, 290, t, 'rgba(255,240,168,.8)');
  pointu(330 + t * 12, 850, 1.1, t); pointu(1420 - t * 10, 930, 1.5, t, C.lagon);
  for (let i = 0; i < 5; i++) gabian(200 + i * 330 + t * 70, 330 + Math.sin(i * 3) * 110, .55 + .1 * (i % 3), t);
  etiquette('Marseille, un matin…', 960, 160, t - .6, { taille: 62, fin: 2.3 });
  if (t > 3.1) { etiquette('Peuchère, il se passe quelque chose !', 960, 160, t - 3.2, { taille: 62, fondCol: C.pastis }); }
  // la vague monte au premier plan
  const m = doux(prog(t, 4, 6)) * 620; mer(H + 60 - m, t, ['#7fe6e4', C.lagon, C.mer], 46, 90);
}

// 6-18 s : Thomas dans le tube
function scVague(t) {
  fond('#ff7a5c', '#ffd98a', 0, 900); soleil(1420, 400, 230, t, { rayons: '#ffb35c', a: .55 });
  collines(860, t, '#f29b78', '#c8604e', true, 60 + t * 22); mer(850, t, ['#2aa9dd', C.mer], 10, 60);
  for (let i = 0; i < 3; i++) gabian(1350 + i * 190 - t * 24, 210 + i * 70, .7, t);
  const z = 1 + .05 * Math.sin(t * .6) + pulse(t) * .008;
  c.save(); c.translate(1000, 640); c.scale(z, z); c.rotate(Math.sin(t * .9) * .015); c.translate(-1000, -640);
  grandeVague(t);
  const av = sortie(prog(t, 0, 1.6)), bosse = Math.sin(t * 1.9), x = mix(700, 1085, av) + bosse * 95, y = 815 - Math.abs(bosse) * 26 + Math.sin(t * 5) * 6 - (1 - av) * 60;
  for (let i = 0; i < 40; i++) { const p = (hasard(i) + t * 2.2) % 1; rond(x - 120 - p * 330, y + 22 - Math.sin(p * 3) * 90 * hasard(i * 3) + p * 20, 26 * (1 - p) + 5, i % 3 ? C.ecume : '#cdf3f2'); }  // sillage
  thomas(x, y, -.12 - Math.cos(t * 1.9) * .16, 1.28, t, { flex: .55 + .35 * Math.sin(t * 3.8), bras: .4 + .4 * Math.sin(t * 1.9), verreMain: t > 6 });
  c.restore();
  if (t < 6) { lettrage('THOMAS', 1390, 250, 250, { dt: t - .75, t, onde: 8, max: 900, rot: -.05, sortie: prog(t, 5.7, 6) }); etiquette('le minot de la Bonne Mère', 1430, 375, t - 1.9, { taille: 46, fin: 3.8 }); }
  else { lettrage('51 ANS', 1420, 250, 240, { dt: t - 6, t, onde: 8, max: 850, rot: .04, col: C.corail }); etiquette(t < 9 ? 'et il renverse pas une goutte !' : 'tranquille, comme Baptiste', 1420, 380, t < 9 ? t - 6.9 : t - 9, { taille: 46, rot: .03 }); }
}

// 18-27 s : la recette, 1 dose + 5 d'eau
function scPastis(t) {
  fond('#ff6a4d', '#ff9a5c'); soleil(960, 990, 10, t, { rayons: '#ffb35c', a: .4 });
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? C.ecume : C.bleu; c.beginPath(); c.moveTo(i * 216 - 10, -10); c.lineTo(i * 216 + 206, -10); c.lineTo(i * 216 + 206, 70); c.arc(i * 216 + 98, 70, 108, 0, Math.PI); c.fill(); }  // store du bar
  c.fillStyle = '#b5432f'; c.fillRect(-50, 960, L + 100, 200); c.fillStyle = C.ecume; c.fillRect(-50, 950, L + 100, 16);
  const dose = doux(prog(t, .7, 1.9)), eau = Math.max(0, (t - 2.25) / .75), pas = eau >= 5 ? 5 : Math.floor(eau) + doux(prog(eau % 1, 0, .75)), n = eau <= 0 ? 0 : Math.min(5, Math.floor(eau) + 1);
  const niv = dose * .125 + pas * .125, yb = 930, yh = 270, fort = prog(t, 6, 7), bordG = y => mix(700, 640, (yb - y) / (yb - yh)), bordD = y => L - bordG(y);
  ovale(960, 962, 330, 24, 'rgba(80,15,20,.35)');
  const ys = mix(yb, yh, niv), dedans = () => poly([[641, yh], [L - 641, yh], [L - 700, yb], [700, yb]]);
  poly([[628, yh - 8], [L - 628, yh - 8], [L - 688, yb + 18], [688, yb + 18]], 'rgba(255,255,255,.3)');
  const surf = x => ys + Math.sin(x * .013 + t * 6) * (8 + 34 * fort) + Math.sin(x * .03 - t * 8) * (4 + 8 * fort), louche = borne(pas / 1.6);
  // filets de pastis et d'eau
  const versP = t > .6 && t < 1.95, versE = eau > 0 && eau < 5 && eau % 1 < .78;
  if (niv > 0) { c.save(); dedans(); c.clip(); const p = [[1300, 1000], [620, 1000]]; for (let x = 620; x <= 1300; x += 20) p.push([x, surf(x)]);
    const g = c.createLinearGradient(0, ys, 0, yb); g.addColorStop(0, teinte('#f0a52a', '#fff0a0', louche)); g.addColorStop(1, teinte('#d9790f', '#ffd23f', louche)); poly(p, g); poly(p); c.clip();
    if (louche > 0) for (let i = 0; i < 22; i++) { const q = t * (.5 + hasard(i)) + i * 2; ovale(960 + Math.sin(q) * 250 * hasard(i * 3 + 1), mix(ys + 40, yb, (hasard(i * 7) + t * .12) % 1), 70 + 60 * hasard(i), 26 + 26 * hasard(i * 2), i % 2 ? 'rgba(255,250,205,.5)' : 'rgba(255,196,50,.35)', q * .3); }  // le pastis qui se trouble
    for (let i = 0; i < 18; i++) { const q = (hasard(i) + t * .4) % 1; rond(700 + 520 * hasard(i * 5), mix(yb, ys, q), 4 + 6 * hasard(i * 2), 'rgba(255,255,255,.7)'); } c.restore(); }
  c.save(); c.beginPath(); c.rect(0, 0, L, 948); c.clip();            // les gouttes ne traversent pas la table
  if (versP) { poly([[836, 240], [856, 236], [880, surf(870) + 10], [862, surf(870) + 10]], '#f0a52a'); gerbe(870, ys, (t * 3) % .5, 6, 260, '#f0a52a', Math.floor(t * 6)); }
  if (versE) { poly([[1072, 236], [1098, 240], [1056, surf(1050) + 10], [1030, surf(1050) + 10]], '#d8f5fb'); gerbe(1044, ys, eau % 1 * .6, 9, 330, C.ecume, n * 9); }
  c.restore();
  // glaçons
  [6, 6.375, 6.75].forEach((d, i) => { if (t < d - .3) return; const x = [790, 1130, 960][i], ch = prog(t, d - .3, d), y = ch < 1 ? mix(-150, ys, ch * ch) : surf(x) + 34; dans(x, y, i + Math.sin(t * 2 + i) * .25, 1, () => { boite(-52, -52, 104, 104, 18, 'rgba(255,255,255,.8)'); boite(-36, -38, 58, 22, 10, '#fff'); trait([[-30, 30], [32, 30], [32, -10]], 6, 'rgba(120,200,225,.8)'); }); gerbe(x, ys, t - d, 16, 700, '#fff3b0', i * 31); });
  // Thomas surfe dans son verre
  if (t > 6.6) { const q = prog(t, 6.6, 7), x = 960 + Math.sin((t - 6.6) * 2.6) * 150 * q, y = q < 1 ? mix(-200, surf(960) - 18, q * q) : surf(x) - 18; thomas(x, y, Math.atan((surf(x + 20) - surf(x - 20)) / 40) * .8, .92, t, { flex: .6 + .3 * Math.sin(t * 7), bras: .8 }); }
  poly([[660, 300], [692, 300], [728, 890], [710, 890]], 'rgba(255,255,255,.5)'); trait([[1262, 300], [1214, 880]], 9, 'rgba(255,255,255,.55)'); ovale(960, yh - 6, 333, 15, 'rgba(255,255,255,.25)'); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); boite(686, yb, 548, 24, 10, 'rgba(255,255,255,.7)');
  const eP = sortie(prog(t, .1, .6)) - doux(prog(t, 1.95, 2.3)), eE = sortie(prog(t, 1.95, 2.3)) - doux(prog(t, 6, 6.3));
  if (eP > 0) bouteille(mix(-300, 846, eP), 236, -1.15 + .7 * (1 - eP), .82, false);
  if (eE > 0) bouteille(mix(2220, 1084, eE), 236, 1.15 - .7 * (1 - eE), .82, true);
  if (t < 2.1) { lettrage('1', 330, 640, 420, { dt: t - .7, t }); etiquette('dose de pastis', 330, 740, t - 1, { taille: 52 }); }
  else if (t < 6) { lettrage('1', 330, 640, 420, { t }); etiquette('dose de pastis', 330, 740, 9, { taille: 52 }); if (n) { lettrage(String(n), 1590, 640, 420, { dt: (eau - Math.max(0, n - 1)) * .75 + .12, t, col: C.lagon }); etiquette(n > 1 ? "volumes d'eau fraîche" : "volume d'eau fraîche", 1590, 740, 9, { taille: 46, rot: .03 }); } }
  else { const g = doux(prog(t, 6.1, 6.6)); lettrage('5', mix(1590, 260, g), 640, 480, { t, onde: 10 }); lettrage('1', mix(330, 1640, g), 640, 480, { t, onde: 10 }); }
  if (t > 6.9) etiquette('1 + 5 = 51 (calcul marseillais)', 960, 1010, t - 7, { taille: 58, rot: 0 });
}

// 27-33 s : la 51 déloge la 50
function scPetanque(t) {
  const imp = 2.25, d = t - imp, sec = d > 0 && d < .5 ? Math.sin(d * 70) * 22 * (1 - d * 2) : 0; c.save(); c.translate(sec, sec * .6);
  fond('#4cc3ea', '#c9f0e6', 0, 700); nuage(420 + t * 9, 190, 1); nuage(1500 + t * 6, 150, .8); collines(690, t, '#8fc9b8', '#6fae98', true, 520);
  facades(960, 700, 13, .85, 4); c.fillStyle = '#e9b36b'; c.fillRect(-60, 690, L + 120, 500); c.fillStyle = '#dc9d53'; c.fillRect(-60, 690, L + 120, 26);
  for (let i = 0; i < 70; i++) ovale(hasard(i) * L, 740 + hasard(i * 3) * 330, 5 + 7 * hasard(i * 5), 3, '#c98743');
  for (let i = 0; i < 16; i++) ovale(120 + i * 122 + Math.sin(i * 4 + t) * 16, 800 + 180 * hasard(i * 11), 105, 26, 'rgba(160,90,50,.28)');           // ombre du platane
  poly(lisse([[90, 860], [140, 700], [130, 380], [70, 100], [260, 60], [290, 380], [300, 700], [370, 860]]), '#b99f7d'); for (let i = 0; i < 9; i++) ovale(210 + Math.sin(i * 5) * 55, 210 + i * 66, 28, 17, i % 2 ? '#8f7a5d' : '#dccba8', i);
  for (let i = 0; i < 26; i++) ovale(-20 + hasard(i) * 720, -10 + hasard(i * 3) * 170, 110, 62, ['#3d9a57', '#58b465', '#2f8049'][i % 3], hasard(i * 2) * 3 + Math.sin(t * 2 + i) * .06);
  cigale(215, 520, 1.25, t, .1 + pulse(t) * .06);
  const S = 905, X = 1240; ovale(1420, S + 28, 40, 9, 'rgba(110,55,25,.4)'); rond(1420, S, 27, C.corail); rond(1412, S - 9, 8, '#ffb3a3');                 // cochonnet
  const q = prog(t, .7, imp), bx = mix(-160, X, q), by = S - 70 - Math.sin(q * Math.PI) * 620 - (1 - q) * 90;
  if (d < 0) { ovale(X, S + 32, 100, 17, 'rgba(110,55,25,.4)'); boule(X, S - 70, 104, t, '50', Math.sin(t * 9) * .05 * prog(t, 1.2, 2)); }
  else if (d < 1.4) { boule(X + d * 1500, S - 70 - d * 1300 + d * d * 900, 104, t, '50', d * 14); }
  if (d < 0) { if (q > 0) { ovale(bx, S + 34, 60 + 40 * q, 14, 'rgba(110,55,25,.3)'); for (let i = 1; i < 9; i++) { const k = Math.max(0, q - i * .022); c.globalAlpha = .5 - i * .05; rond(mix(-160, X, k), S - 70 - Math.sin(k * Math.PI) * 620 - (1 - k) * 90, 100 - i * 9, C.ecume); } c.globalAlpha = 1; boule(bx, by, 104, t, '51', q * 9); } }
  else { ovale(X, S + 32, 100, 17, 'rgba(110,55,25,.4)'); const h = Math.abs(Math.sin(Math.min(d, 1) * 3.5 * Math.PI)) * 70 * (1 - prog(d, 0, 1)) + (d > 1 ? pulse(t) * 14 : 0); boule(X, S - 70 - h, 104, t, '51', 0, { visage: true }); }
  gerbe(X, S, d, 30, 900, '#dc9d53', 77);
  if (d > 0 && d < .5) { const r = d * 2; c.globalAlpha = 1 - r; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; trait([[X + Math.cos(a) * (130 + r * 200), S - 70 + Math.sin(a) * (130 + r * 200)], [X + Math.cos(a) * (190 + r * 420), S - 70 + Math.sin(a) * (190 + r * 420)]], 16, C.pastis); } c.globalAlpha = 1; }
  c.restore();
  if (d < 0) etiquette('Pousse-toi, la 50…', 1240, 240, t - .5, { taille: 66 }); else { lettrage('CARREAU !', 1130, 400, 250, { dt: d - .05, t, onde: 8, max: 1300, rot: -.05, col: C.corail }); etiquette('la 51 prend la place, té !', 1160, 540, d - 1.1, { taille: 60 }); }
  if (d > 0 && d < .12) { c.fillStyle = `rgba(255,255,255,${1 - d / .12})`; c.fillRect(0, 0, L, H); }
}

// 33-39 s : la sardine qui a bouché le port
function scSardine(t) {
  const q = prog(t, 1.2, 4.8), s = mix(q, doux(q), .35), px = mix(190, 1730, s), py = 760 - Math.sin(q * Math.PI) * 480;
  fond('#1fa6dd', '#ffe3a0', 0, 760); c.save(); const z = 1 + .1 * Math.sin(q * Math.PI); c.translate(960, 420); c.scale(z, z); c.translate(-960 - (px - 960) * .05, -420);
  soleil(960, 330, 240, t, { rayons: '#fff3c4', a: .45 }); nuage(300, 270, 1); nuage(1650, 330, .9); collines(745, t, '#7cc4c9', '#4f9fb0', false);
  facades(-90, 752, 8, 1, 3); facades(1230, 752, 9, 1, 9);
  mer(745, t, ['#2aa9dd', C.mer], 8, 40);
  // les deux forts de part et d'autre de la passe
  for (const m of [0, 1]) { c.save(); if (m) { c.translate(L, 0); c.scale(-1, 1); } poly([[-300, 1000], [-300, 640], [330, 640], [365, 1000]], '#e6b27a'); poly([[235, 1000], [225, 640], [330, 640], [365, 1000]], '#c98a58'); c.fillStyle = '#f7d3a0'; c.fillRect(-300, 626, 645, 22); if (!m) { poly([[70, 640], [76, 400], [206, 400], [214, 640]], '#f0c48e'); poly([[160, 640], [158, 400], [206, 400], [214, 640]], '#c98a58'); c.fillStyle = '#f7d3a0'; c.fillRect(62, 386, 156, 24); boite(112, 460, 22, 50, 11, C.nuit); } for (let i = 0; i < 4; i++) boite(-20 + i * 70, 700, 20, 44, 10, 'rgba(10,42,94,.7)'); c.restore(); }
  sardine(975, 800 + Math.sin(t * 5) * 10 + pulse(t) * 6, 1.5, t, Math.sin(t * 4) * .025);
  mer(890, t, ['rgba(39,195,217,.88)', C.mer, C.bleu], 18, 80);
  poly([[-200, 1200], ...lisse([[-200, 700], [40, 760], [180, 800], [330, 850], [520, 930], [760, 1010], [1050, 1100]]), [1050, 1200]], '#0f78cf'); trait(lisse([[-200, 700], [40, 760], [180, 800], [330, 850], [520, 930]]), 26, C.ecume);
  for (let i = 0; i < 26; i++) { const k = q - i * .012; if (q > 0 && q < 1 && k > 0) { const kk = mix(k, doux(k), .35); rond(mix(190, 1730, kk) + (hasard(i) - .5) * 50, 775 - Math.sin(k * Math.PI) * 480 + (hasard(i * 3) - .3) * 60 + i * 3, 17 - i * .5, i % 3 ? C.ecume : '#9fe6f0'); } }
  const arr = prog(t, 0, 1.2); thomas(q > 0 ? px : mix(-180, 190, arr), q > 0 ? (q < 1 ? py : 850 + Math.sin(t * 9) * 8) : mix(660, 770, arr), q > 0 ? -.35 * (1 - q) + .1 * q - TAU * doux(prog(q, .15, .85)) : .3, 1.1, t, { flex: .9 - .5 * Math.sin(q * Math.PI), bras: .9 * Math.sin(q * Math.PI) });
  gerbe(1730, 890, t - 4.8, 46, 1150, C.ecume, 12); c.restore();
  if (t < 2.7) etiquette('La sardine a encore bouché le port !', 960, 130, t - .4, { taille: 60 }); else etiquette('Thomas ? Il passe au-dessus.', 960, 130, t - 2.8, { taille: 66, fondCol: C.pastis });
}

// Le gâteau : 23 + 17 + 11 = 51 bougies, on a compté
const ETAGES = [[0, 330, 150, 23, '#ffb3a3'], [-150, 235, 130, 17, C.ecume], [-280, 145, 110, 11, '#ffb3a3']];
function gateau(x, y, s, rot, t, allume) {
  dans(x, y, rot, s, () => {
    dans(0, 26, 0, 1, () => { ovale(0, 14, 560, 40, '#d98f22'); ovale(0, 0, 560, 38, C.pastis); c.save(); ovale(0, 0, 560, 38); c.clip(); c.fillStyle = C.corail; c.fillRect(400, -50, 34, 100); c.fillRect(452, -50, 14, 100); c.fillStyle = C.bleu; c.fillRect(-440, -50, 34, 100); c.restore(); });
    let num = 0;
    ETAGES.forEach(([yy, r, h, n, col], e) => { const ry = r * .17;
      boite(-r, yy - h, 2 * r, h, 0, col); ovale(0, yy, r, ry, col); c.save(); c.beginPath(); c.rect(r * .45, yy - h, r, h + ry); c.clip(); ovale(0, yy, r, ry, 'rgba(190,50,60,.22)'); c.fillStyle = 'rgba(190,50,60,.22)'; c.fillRect(0, yy - h, r, h); c.restore();
      const gl = e === 1 ? C.lagon : C.pastis; for (let i = 0; i < 11; i++) { const a = Math.PI * i / 10, gx = -Math.cos(a) * r * .95, gy = yy - h + Math.sin(a) * ry; trait([[gx, gy], [gx, gy + 24 + 26 * hasard(i + e * 20)]], r * .16, gl); }
      ovale(0, yy - h, r, ry, gl); if (e === 0) { for (let i = -2; i <= 2; i++) dans(i * 120, yy - 30 + ry * Math.cos(i * .75) * .8, i * .1, .115, () => sardine(0, 0, 1, t + i)); }
      if (e === 1) { c.font = '74px Shrikhand'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.bleu; c.fillText('51', 0, yy - 38 + ry * .8); }
      const b = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + .13; b.push([Math.cos(a) * r * .87, yy - h + Math.sin(a) * ry * .8, num++]); } b.sort((p, o) => p[1] - o[1]);
      b.forEach(([bx, by, k]) => { boite(bx - 5, by - 46, 10, 46, 3, k % 3 ? (k % 3 > 1 ? C.corail : C.bleu) : '#fff'); if (k / 51 < allume) { const f = 1 + .25 * Math.sin(t * 17 + k * 3); ovale(bx + Math.sin(t * 9 + k) * 1.5, by - 60, 8, 15 * f, '#ff8a1f'); ovale(bx, by - 57, 4.5, 8 * f, '#fff3a0'); } }); });
  });
}
function decorFinal(t) {
  fond('#2b1c5e', '#ff6f59', 0, 760); for (let i = 0; i < 60; i++) rond(hasard(i) * L, hasard(i * 3) * 360, 1.5 + 2 * hasard(i * 7) * (1 + Math.sin(t * 4 + i)), 'rgba(255,248,231,.8)');
  soleil(960, 610, 300, t, { rayons: '#ff9a5c', lattes: true, a: .28 }); collines(760, t, '#7a3a72', '#4d2560', true, 0);
}
// 39-52,5 s : le gâteau et la chanson
function scGateau(t) {
  const T = t + 39; decorFinal(t); for (const [a, x, y, k] of FEUX) feu(T - a, x, y, [C.pastis, C.lagon, C.rose][k]);
  mer(750, t, ['#c9446a', '#7b3a8c', '#3a3a99'], 10, 40); reflets(960, 772, 520, 260, t, 'rgba(255,210,63,.65)');
  const e = elast(prog(t, .2, 1.4)), z = 1 + .16 * doux(prog(t, 7.5, 13)), b = Math.sin(t * 2.1);
  c.save(); c.translate(960, 600); c.scale(z, z); c.translate(-960, -600);
  const gy = mix(1500, 850, e) + b * 14, r = b * .025; gateau(960, gy, .92, r, t, prog(t, 1.5, 4.5));
  // Thomas danse au sommet, au milieu des bougies
  thomas(960 + r * 390, gy - 372 - pulse(t) * 16, r + Math.sin(t * TAU / 1.5) * .07, .72, t, { flex: .35 + .3 * pulse(t), bras: 1, verreMain: true, plancheOn: false });
  const saut = (x, d, s) => { const p = ((t + d) % 3) / 1.4; if (p < 1) sardine(x + (p - .5) * 330 * s, 850 - Math.sin(p * Math.PI) * 330, .3, t, (p - .5) * 1.7 * s); }; saut(330, 0, 1); 
  c.save(); c.translate(L, 0); c.scale(-1, 1); saut(330, 1.5, 1); c.restore();
  cigale(400, 800 - pulse(t) * 26, 1.05, t, -.15 + Math.sin(t * 8.4) * .12); cigale(1520, 800 - pulse(t + .19) * 26, 1.05, t, .15 - Math.sin(t * 8.4) * .12); 
  planchette(400, 880, t); planchette(1520, 880, t + 1); c.restore();
  mer(925, t, ['rgba(43,28,94,.93)', '#1d1450'], 14, 70);
  // karaoké
  const l = PAROLES.findIndex((p, i) => T < (PAROLES[i + 1] ? PAROLES[i + 1][0].t - .1 : 60)); if (T > 39.7 && l >= 0) { c.font = '92px "Lilita One"'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const w = PAROLES[l].reduce((s, p) => s + c.measureText(p.s).width, 0); let x = 960 - w / 2;
    PAROLES[l].forEach(p => { const d = T - p.t, h = d > 0 ? Math.exp(-d * 6) * 24 : 0; c.strokeStyle = C.nuit; c.lineWidth = 18; c.strokeText(p.s, x, 1030 - h); c.fillStyle = d > 0 ? C.pastis : C.ecume; c.fillText(p.s, x, 1030 - h); x += c.measureText(p.s).width; }); }
}
function planchette(x, y, t) { dans(x, y + Math.sin(t * 2.4) * 8, Math.sin(t * 2) * .05, 1, () => planche(250)); }

// 52,5-60 s : l'affiche finale
function scAffiche(t) {
  const T = t + 52.5; decorFinal(t + 13.5); for (const [a, x, y, k] of FEUX) feu(T - a, x, y, [C.pastis, C.lagon, C.rose][k]);
  mer(770, t, ['#c9446a', '#7b3a8c', '#3a3a99', '#1d1450'], 14, 40); reflets(960, 795, 520, 250, t, 'rgba(255,210,63,.65)');
  const s = 1 + pulse(t) * .012 * (t < 3 ? 1 : 0); c.save(); c.translate(960, 430); c.scale(s, s); c.translate(-960, -430);
  lettrage('Joyeux anniversaire', 960, 260, 190, { dt: t - .1, t, onde: 7, col: C.ecume, contour: null, max: 1500, prof: .08 });
  lettrage('THOMAS', 960, 560, 340, { dt: t - .7, t, onde: 9, max: 1500, rot: -.025, pas: .07 }); c.restore();
  const v = Math.sin(t * 2) * 10; thomas(250 + Math.sin(t * .8) * 30, 925 + v, Math.sin(t * 1.6) * .1, .92, t, { flex: .5 + .2 * Math.sin(t * 4), bras: .85, verreMain: true }); 
  if (t > .9) { const k = elast(prog(t, .9, 1.7)); sardine(1610, 875 - v, .5 * k, t, -.15 + Math.sin(t * 2) * .06); }
  mer(905, t, ['rgba(39,120,200,.92)', C.bleu, C.nuit], 16, 60);
  etiquette('51 ans, et toujours sur la vague', 960, 700, t - 1.9, { taille: 64, fondCol: C.pastis, rot: -.02 });
  // les deux verres trinquent à 57 s
  const k = sortie(prog(t, 3.3, 4.3)), choc = doux(prog(t, 4.2, 4.5)), re = Math.exp(-Math.max(0, t - 4.5) * 5) * Math.sin(Math.max(0, t - 4.5) * 26) * .1;
  if (k > 0) { const e = mix(150, 62, choc); verre(960 - e, mix(1250, 880, k), 2.5, mix(0, .2, choc) + re); verre(960 + e, mix(1250, 880, k), 2.5, mix(0, -.2, choc) - re); gerbe(960, 800, t - 4.5, 22, 620, '#ffe67a', 5); }
  etiquette('Allez, à la tienne !', 960, 1015, t - 4.6, { taille: 60, rot: 0 });
  const n = prog(t, 7, 7.5); if (n > 0) { c.fillStyle = `rgba(10,20,50,${n * .85})`; c.fillRect(0, 0, L, H); }
}

const SCENES = [scMarseille, scVague, scPastis, scPetanque, scSardine, scGateau, scAffiche];
// Trame de points d'imprimerie, posée par-dessus tout pour le côté sérigraphie
let trame; function poserTrame() { if (!trame) { const k = document.createElement('canvas'); k.width = k.height = 12; const x = k.getContext('2d'); x.fillStyle = 'rgba(10,42,94,.07)'; for (const [a, b] of [[3, 3], [9, 9]]) { x.beginPath(); x.arc(a, b, 1.9, 0, TAU); x.fill(); } trame = c.createPattern(k, 'repeat'); } c.fillStyle = trame; c.fillRect(0, 0, L, H); }
function dessiner(ctx, t) {
  c = ctx; t = borne(t, 0, 59.99); let i = COUPES.length - 1; while (t < COUPES[i]) i--;
  c.save(); c.beginPath(); c.rect(0, 0, L, H); c.clip(); SCENES[i](t - COUPES[i]);
  for (const k of COUPES.slice(1)) rideau((t - k) / .5, t);
  poserTrame(); c.restore();
}
