// Le scénario : une fonction par scène, puis dessiner(ctx, t) choisit la bonne. t va de 0 à 60 s.
const COUPES = [0, 6, 18, 27, 33, 39, 47.25, 50.25, 51.75, 54, 56.25];
const RIDEAUX = [6, 18, 27, 33, 39];              // ensuite, ça part en vrille : coupes franches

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
// 39-47,25 s : le gâteau et la chanson... jusqu'au CROC
function scGateau(t) {
  const T = t + 39; decorFinal(t); for (const [a, x, y, k] of FEUX) feu(T - a, x, y, [C.pastis, C.lagon, C.rose][k]);
  mer(750, t, ['#c9446a', '#7b3a8c', '#3a3a99'], 10, 40); reflets(960, 772, 520, 260, t, 'rgba(255,210,63,.65)');
  const gob = prog(t, 7.1, 7.85), gx = 960, gz = mix(1500, 690, sortie(gob)) , croc = doux(prog(t, 7.95, 8.2));
  const e = elast(prog(t, .2, 1.4)), z = 1 + .16 * doux(prog(t, 7.5, 13)), b = Math.sin(t * 2.1);
  c.save(); c.translate(960, 600); c.scale(z, z); c.translate(-960, -600);
  const gy = mix(1500, 850, e) + b * 14, r = b * .025; if (gob > 0) gueule(gx, gz + 40, 1.75, 1 - croc, t, false); gateau(960, gy, .92, r, t, prog(t, 1.5, 4.5));
  // Thomas danse au sommet, au milieu des bougies
  thomas(960 + r * 390, gy - 372 - pulse(t) * 16, r + Math.sin(t * TAU / 1.5) * .07, .72, t, { flex: .35 + .3 * pulse(t), bras: 1, verreMain: true, plancheOn: false });
  const saut = (x, d, s) => { const p = ((t + d) % 3) / 1.4; if (p < 1) sardine(x + (p - .5) * 330 * s, 850 - Math.sin(p * Math.PI) * 330, .3, t, (p - .5) * 1.7 * s); }; saut(330, 0, 1); 
  c.save(); c.translate(L, 0); c.scale(-1, 1); saut(330, 1.5, 1); c.restore();
  cigale(400, 800 - pulse(t) * 26, 1.05, t, -.15 + Math.sin(t * 8.4) * .12); cigale(1520, 800 - pulse(t + .19) * 26, 1.05, t, .15 - Math.sin(t * 8.4) * .12); 
  planchette(400, 880, t); planchette(1520, 880, t + 1); c.restore();
  if (gob > 0) { gueule(gx, gz + 40, 1.75, 1 - croc, t, true); gerbe(700, 960, t - 7.1, 30, 1200, C.ecume, 3); gerbe(1220, 960, t - 7.1, 30, 1200, C.ecume, 9); }
  mer(925, t, ['rgba(43,28,94,.93)', '#1d1450'], 14, 70);
  // karaoké
  const l = PAROLES.findIndex((p, i) => T < (PAROLES[i + 1] ? PAROLES[i + 1][0].t - .1 : 60)); if (T > 39.7 && l >= 0) { c.font = '92px "Lilita One"'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const w = PAROLES[l].reduce((s, p) => s + c.measureText(p.s).width, 0); let x = 960 - w / 2;
    PAROLES[l].forEach(p => { const d = T - p.t, h = d > 0 ? Math.exp(-d * 6) * 24 : 0; c.strokeStyle = C.nuit; c.lineWidth = 18; c.strokeText(p.s, x, 1030 - h); c.fillStyle = d > 0 ? C.pastis : C.ecume; c.fillText(p.s, x, 1030 - h); x += c.measureText(p.s).width; }); }
}
function planchette(x, y, t) { dans(x, y + Math.sin(t * 2.4) * 8, Math.sin(t * 2) * .05, 1, () => planche(250)); }

// 47,25-50,25 s : silence gêné. Elle a mangé le gâteau. Et Thomas.
function scSilence(t) {
  decorFinal(t); const recul = doux(prog(t, 0, .35)), retour = elast(prog(t, .45, 1.1)), b = Math.sin(t * 2.4) * 8, rot = t - 1.5, vib = prog(t, 2.25, 3) * 9;
  mer(750, t, ['#c9446a', '#7b3a8c', '#3a3a99'], 10, 40);
  cigale(300, 800, 1.05, 0, .12 * Math.sin(t * 3)); cigale(1620, 800, 1.05, 0, -.12 * Math.sin(t * 3)); planchette(300, 880, t); planchette(1620, 880, t + 1);
  if (recul < 1) { gueule(960, mix(730, 2500, recul), 1.75, 0, t, true); }
  const rote = rot > 0 && rot < .7, X = 960 + Math.sin(t * 90) * vib, Y = mix(1500, 800, retour) + b, gonfle = 1 + (rote ? .1 * Math.sin(rot * 60) : 0) - .15 * prog(t, 1.5, 1.8);
  sardineFusee(X, Y, 1.05, rote ? -.1 : 0, t, { ventre: gonfle, meche: prog(t, 2.2, 2.9), pilote: t > 2.25 });
  if (rote) for (let i = 0; i < 9; i++) { const p = (rot * 1.7 + i / 9) % 1; rond(1430 + p * 380, 770 - p * 190 + Math.sin(i * 4) * 50 * p, 16 + p * 46, 'rgba(255,248,231,.55)'); }
  if (rot > 0 && t < 2.25) { const p = rot / .75; thomas(mix(1390, 985, p), mix(760, 690, p) - Math.sin(p * Math.PI) * 480, -TAU * p, 1, t, { flex: .9, bras: 1, plancheOn: false }); }   // recraché !
  mer(925, t, ['rgba(43,28,94,.93)', '#1d1450'], 14, 70);
  gerbe(960, 940, t, 50, 1300, C.ecume, 40);
  if (t < 1.45) etiquette('… elle a mangé Thomas.', 960, 190, t - .6, { taille: 70, rot: 0 }); else if (t < 2.2) lettrage('BEUUURP', 500, 400, 230, { dt: t - 1.5, t, onde: 16, col: '#a6d94a', rot: -.08, max: 850 }); else etiquette('51 bougies dans le ventre…', 960, 190, t - 2.2, { taille: 70, fondCol: C.pastis });
}

// 50,25-51,75 s : décollage
function scDecollage(t) {
  const p = t / 1.5, cam = p * p * 2300, sec = 16 * (1 - p * .5); fond('#2b1c5e', '#2b1c5e');
  c.save(); c.translate(Math.sin(t * 83) * sec, Math.cos(t * 71) * sec + cam); decorFinal(t); mer(750, t, ['#c9446a', '#7b3a8c', '#3a3a99', '#1d1450'], 20, 90);
  for (let i = 0; i < 40; i++) { const q = prog(t, 0, .9); rond(960 + (hasard(i) - .5) * 2300 * sortie(q), 940 - hasard(i * 3) * 170, 50 + 90 * hasard(i * 7) * (.4 + q), i % 3 ? C.ecume : C.rose); } c.restore();
  espace(t, prog(p, .45, 1), 1);
  sardineFusee(960 + Math.sin(t * 60) * 7, mix(800, 740, doux(p)), mix(1.05, .7, sortie(p)), -1.2 * sortie(prog(t, 0, .5)), t, { meche: 1, feu: mix(.7, 1.5, p) });
  lettrage('ÇA POUSSE !', 960, 270, 220, { dt: t - .15, t, onde: 18, col: C.corail, pas: .02 });
}
// Fond étoilé : a = opacité, v = vitesse des étoiles filantes
function espace(t, a, v) { if (a <= 0) return; c.save(); c.globalAlpha = a; fond('#0d0830', '#3b1a6e'); for (let i = 0; i < 110; i++) { const pr = .3 + hasard(i * 3), x = hasard(i) * L, y = (hasard(i * 7) * H + t * 900 * pr * v) % (H + 200) - 100; trait([[x, y], [x, y - 90 * pr * v]], 2 + 4 * pr, i % 5 ? C.ecume : C.lagon); } c.restore(); }

// 51,75-54 s : la Canebière a un programme spatial
function scEspace(t) {
  espace(t, 1, .5); const p = t / 2.25;
  boule(330, 900 + p * 90, 400, t, '51', -.25 + t * .12);                                                             // la Terre est une boule
  c.save(); c.translate(0, 110);
  rond(1600, 250, 170, '#ffe9a8'); for (const [x, y, r] of [[1540, 200, 32], [1660, 300, 44], [1620, 160, 20], [1520, 310, 18]]) rond(x, y, r, '#eccb7a');
  trait([[1690, 105], [1690, -20]], 9, '#eee'); poly([[1694, -20], [1840, 12], [1694, 62]], C.lagon); c.font = '44px Shrikhand'; c.fillStyle = C.ecume; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('51', 1735, 18); c.restore();
  // la Bonne Mère a décollé aussi
  const by = mix(1350, -500, p * p * .6 + p * .4); dans(1330, by, .1 + Math.sin(t * 9) * .02, 1, () => { [[C.corail, 1], [C.ambre, .7], [C.pastis, .4]].forEach(([col, k]) => poly(lisse([[-140 * k, 40], [-90 * k, 190 * k + 50], [0, (380 + 60 * Math.sin(t * 47)) * k + 40], [90 * k, 190 * k + 50], [140 * k, 40]]), col)); bonneMere(0, 0, 1.15); });
  const astro = (x, y, r) => { cigale(x, y, 1.1, t, r); c.save(); ovale(x + Math.sin(r) * 34, y - Math.cos(r) * 34, 62, 56, 'rgba(190,240,255,.3)'); c.lineWidth = 7; c.strokeStyle = C.ecume; c.stroke(); c.restore(); };
  astro(1660 - t * 30, 690 + t * 20, t * 1.6); astro(700 + t * 50, 190, -t * 1.3); pointu(1720 - t * 40, 960, 1, t); 
  const x = mix(420, 1120, p); sardineFusee(x, 640 - Math.sin(p * 3) * 130 + Math.sin(t * 7) * 14, .8, -.25 + Math.sin(t * 5) * .1, t, { meche: 1, feu: 1 });
  etiquette('Allô Houston ? Ici la Canebière.', 1230, 985, t - .25, { taille: 70, fondCol: C.pastis, rot: -.02 });
}

// 54-56,25 s : pétage de plombs. 17 Thomas + 17 sardines + 17 cigales = 51
function scFada(t) {
  const n = Math.floor(t / .375), pal = ['#7b3a8c', C.bleu, '#0f8f9c', '#c9446a', '#3a3a99', '#d9622f'], k = pulse(t);
  c.fillStyle = pal[n % 6]; c.fillRect(0, 0, L, H); c.save(); c.translate(960, 540); c.rotate(Math.sin(t * 2) * .12);
  for (let a = 9; a > 0; a--) { const r = ((a + t * 2.2) % 9) * 150, q = a % 3; c.save(); c.rotate(t * (a % 2 ? 1 : -1) * .8); c.beginPath(); for (let i = 0; i <= 90; i++) { const g = i / 90 * TAU, R = r * (1 + .09 * Math.sin(g * 9)); c.lineTo(Math.cos(g) * R, Math.sin(g) * R); } c.closePath(); c.lineWidth = 26 + r * .05; c.strokeStyle = [C.pastis, C.lagon, C.rose][q]; c.stroke(); c.restore(); }
  for (let i = 0; i < 51; i++) { const type = i % 3, a = Math.floor(i / 3) / 17 * TAU + t * [1.1, -1.4, 1.7][type], r = [790, 560, 370][type] * (1 + .13 * Math.sin(t * 6 + type * 2)); const x = Math.cos(a) * r, y = Math.sin(a) * r * .8;
    if (type === 0) thomas(x, y, a + Math.PI / 2, .62 + k * .1, t + i, { flex: .5, bras: 1 }); else if (type === 1) sardine(x, y, .24 + k * .04, t + i, a + Math.PI / 2); else cigale(x, y, .75 + k * .15, t, a + t * 3); }
  c.restore(); boule(960, 540, 210 + k * 34, t, '51', Math.sin(t * 8) * .3, { visage: true });
  const mots = ['FADA !', 'OH FAN !', 'AÏOLI !', 'TÉ !', 'PEUCHÈRE !', 'THOMAS !']; lettrage(mots[n % 6], 960, 640, 330, { dt: t - n * .375 + .12, t, onde: 20, pas: .008, rot: (n % 2 ? 1 : -1) * .09, col: n % 2 ? C.pastis : C.ecume });
}

// 56,25-60 s : en fait, tout ça se passait dans un verre
function scVerre(t) {
  const z = mix(7, 1, sortie(prog(t, 0, .9))), vx = 1390, vy = 800; c.save(); c.translate(mix(960, vx, prog(z, 7, 1)), mix(540, vy, prog(z, 7, 1))); c.scale(z, z); c.translate(-vx, -vy);
  fond('#ff6a4d', '#ff9a5c'); soleil(960, 990, 10, t, { rayons: '#ffb35c', a: .4 });
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? C.ecume : C.bleu; c.beginPath(); c.moveTo(i * 216 - 10, -10); c.lineTo(i * 216 + 206, -10); c.lineTo(i * 216 + 206, 40); c.arc(i * 216 + 98, 40, 108, 0, Math.PI); c.fill(); }
  // la cigale patronne du bar, lunettes et tout
  const h = Math.sin(t * 2.2) * 8; cigale(1390, 500 + h, 4.6, t * .15, Math.sin(t * 1.6) * .02); for (const q of [-1, 1]) { boite(1390 + q * 78 - 66, 270 + h, 132, 82, 24, '#14202e'); trait([[1390 + q * 78 - 40, 292 + h], [1390 + q * 78 - 8, 292 + h]], 9, '#7fd4ff'); } trait([[1300, 284 + h], [1480, 284 + h]], 12, '#14202e'); trait(lisse([[1345, 392 + h], [1390, 408 + h], [1440, 384 + h]]), 10, C.ecume);
  c.fillStyle = '#b5432f'; c.fillRect(-50, 960, L + 100, 200); c.fillStyle = C.ecume; c.fillRect(-50, 950, L + 100, 16);
  // le verre, avec l'univers entier dedans
  poly([[1195, 600], [1585, 600], [1550, 960], [1230, 960]], 'rgba(255,255,255,.35)'); c.save(); poly([[1205, 660], [1575, 660], [1545, 945], [1235, 945]]); c.clip();
  const g = c.createLinearGradient(0, 660, 0, 945); g.addColorStop(0, '#fff0a0'); g.addColorStop(1, C.pastis); const s = [[1600, 960], [1190, 960]]; for (let x = 1190; x <= 1600; x += 15) s.push([x, 684 + Math.sin(x * .03 + t * 6) * 9]); poly(s, g);
  for (let i = 0; i < 16; i++) { const q = (hasard(i) + t * .3) % 1; rond(1225 + 330 * hasard(i * 5), mix(945, 690, q), 3 + 5 * hasard(i), 'rgba(255,255,255,.8)'); }
  boule(1290, 895, 34, t, '51', t); const a = t * 2.2; sardineFusee(1390 + Math.cos(a) * 75, 815 + Math.sin(a) * 38, .14, a + Math.PI / 2 > 0 ? Math.sin(a) * .5 - .1 : 0, t, { meche: 1, feu: .9 }); c.restore();
  ovale(1390, 602, 195, 13, 'rgba(255,255,255,.3)'); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); trait([[1228, 640], [1252, 920]], 10, 'rgba(255,255,255,.6)');
  for (const q of [-1, 1]) { trait(lisse([[1390 + q * 120, 480 + h], [1390 + q * 262, 640 + h * .5], [1390 + q * 186, 775]]), 30, '#4b3a22'); rond(1390 + q * 184, 775, 22, '#7a5a2e'); }
  c.restore();
  lettrage('Joyeux anniversaire', 560, 350, 150, { dt: t - .6, t, onde: 6, col: C.ecume, contour: null, max: 940, pas: .015 });
  lettrage('THOMAS', 560, 600, 280, { dt: t - 1, t, onde: 9, max: 940, rot: -.03 });
  etiquette('51 ans, et complètement fada', 560, 740, t - 1.5, { taille: 54, fondCol: C.pastis, rot: -.03 });
  etiquette('Bon, tu le bois ou tu le surfes ?', 1390, 1015, t - 1.9, { taille: 52, rot: 0 });
  const f = prog(t, 3.3, 3.7); if (f > 0) { c.beginPath(); c.rect(-10, -10, L + 20, H + 20); c.arc(1390, 800, 1500 * (1 - doux(f)), 0, TAU, true); c.fillStyle = C.nuit; c.fill(); }      // fermeture en rond, façon cartoon
}

const SCENES = [scMarseille, scVague, scPastis, scPetanque, scSardine, scGateau, scSilence, scDecollage, scEspace, scFada, scVerre];
// Trame de points d'imprimerie, posée par-dessus tout pour le côté sérigraphie
let trame; function poserTrame() { if (!trame) { const k = document.createElement('canvas'); k.width = k.height = 12; const x = k.getContext('2d'); x.fillStyle = 'rgba(10,42,94,.07)'; for (const [a, b] of [[3, 3], [9, 9]]) { x.beginPath(); x.arc(a, b, 1.9, 0, TAU); x.fill(); } trame = c.createPattern(k, 'repeat'); } c.fillStyle = trame; c.fillRect(0, 0, L, H); }
function dessiner(ctx, t) {
  c = ctx; t = borne(t, 0, 59.99); let i = COUPES.length - 1; while (t < COUPES[i]) i--;
  c.save(); c.beginPath(); c.rect(0, 0, L, H); c.clip(); SCENES[i](t - COUPES[i]);
  for (const k of RIDEAUX) rideau((t - k) / .5, t);
  poserTrame(); c.restore();
}
