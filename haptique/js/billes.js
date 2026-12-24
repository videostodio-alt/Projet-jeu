// CONCEPT 2 : BILLES. Le téléphone devient une boîte, chaque choc se sent dans la main.
const SceneBilles = (() => {
  // rebond : 0 = mou, 1 = rebondit à fond. freq et duree : caractère de la vibration
  const MATIERES = [
    { nom: 'Acier', rebond: 0.55, freq: 210, duree: 0.05, tons: ['#ffffff', '#b9c4cf', '#3a4654'], fond: '#b3202c', bord: '#7d101d' },
    { nom: 'Bois', rebond: 0.32, freq: 130, duree: 0.08, tons: ['#ffe2ad', '#d08a42', '#6b3512'], fond: '#1f6b4a', bord: '#114630' },
    { nom: 'Gomme', rebond: 0.88, freq: 80, duree: 0.13, tons: ['#ffd3ec', '#ff5fae', '#9c1467'], fond: '#ffc933', bord: '#dc9a0c' }
  ];
  let m = 0, W, H, billes = [], etincelles = [];

  function taille(w, h) {
    W = w; H = h;
    const u = Math.min(w, h);
    billes = Array.from({ length: 11 }, (_, i) => ({
      x: u * (0.2 + (i % 4) * 0.2), y: h * 0.35 + Math.floor(i / 4) * u * 0.21,
      vx: 0, vy: 0, r: u * (0.058 + (i * 7 % 5) * 0.011)
    }));
  }

  function maj(dt, capt, doigt) {
    const mat = MATIERES[m];
    const gx = capt.bas[0] * 2600 - capt.secousse[0] * 170;
    const gy = -capt.bas[1] * 2600 + capt.secousse[1] * 170;
    let choc = 0, vitesse = 0;
    const pas = 3, d = dt / pas;
    for (let k = 0; k < pas; k++) {
      for (const b of billes) {
        b.vx = (b.vx + gx * d) * 0.998; b.vy = (b.vy + gy * d) * 0.998;
        // Le doigt repousse les billes
        if (doigt.pose) {
          const ex = b.x - doigt.x, ey = b.y - doigt.y, e = Math.hypot(ex, ey) || 1, z = b.r + 34;
          if (e < z) { b.vx += ex / e * (z - e) * 60 * d * 10; b.vy += ey / e * (z - e) * 60 * d * 10; }
        }
        b.x += b.vx * d; b.y += b.vy * d;
        // Parois
        const mur = (pos, vit, max) => {
          if (b[pos] < b.r) { b[pos] = b.r; if (b[vit] < 0) { choc = Math.max(choc, -b[vit]); b[vit] *= -mat.rebond; } }
          if (b[pos] > max - b.r) { b[pos] = max - b.r; if (b[vit] > 0) { choc = Math.max(choc, b[vit]); b[vit] *= -mat.rebond; } }
        };
        mur('x', 'vx', W); mur('y', 'vy', H - 76);   // le sol est juste au-dessus du menu
      }
      // Billes entre elles
      for (let i = 0; i < billes.length; i++) for (let j = i + 1; j < billes.length; j++) {
        const a = billes[i], b = billes[j], ex = b.x - a.x, ey = b.y - a.y;
        const e = Math.hypot(ex, ey) || 1, trop = a.r + b.r - e;
        if (trop <= 0) continue;
        const nx = ex / e, ny = ey / e, ma = a.r * a.r, mb = b.r * b.r, t = ma + mb;
        a.x -= nx * trop * mb / t; a.y -= ny * trop * mb / t;
        b.x += nx * trop * ma / t; b.y += ny * trop * ma / t;
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn <= 0) continue;
        const q = (1 + mat.rebond) * vn / t;
        a.vx -= q * mb * nx; a.vy -= q * mb * ny; b.vx += q * ma * nx; b.vy += q * ma * ny;
        choc = Math.max(choc, vn);
        if (vn > 350) etincelles.push({ x: a.x + nx * a.r, y: a.y + ny * a.r, t: 0, f: Math.min(1, vn / 1500) });
      }
    }
    for (const b of billes) vitesse += Math.hypot(b.vx, b.vy) / billes.length;
    // On ignore les micro-chocs des billes posées, sinon ça vibre sans arrêt
    if (choc > 130) Haptique.coup(0.08 + choc / 1700, mat.freq * (1.15 - Math.min(0.4, choc / 4000)), mat.duree);
    // Roulement continu
    Haptique.gronder(vitesse > 60 ? Math.min(0.22, vitesse / 3800) : 0, mat.freq * 0.6 + vitesse * 0.03);
    etincelles.forEach(e => { e.t += dt * 3.5; });
    etincelles = etincelles.filter(e => e.t < 1);
  }

  function dessiner(c, w, h, capt) {
    const mat = MATIERES[m];
    c.fillStyle = mat.fond; c.fillRect(0, 0, W, H);
    // Rainures du plateau
    c.strokeStyle = mat.bord; c.lineWidth = 2; c.globalAlpha = 0.45;
    for (let i = 1; i < 9; i++) { c.beginPath(); c.arc(W / 2, H / 2, i * W * 0.13, 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    // Ombres : elles glissent du côté où penche le téléphone
    c.fillStyle = 'rgba(0,0,0,.3)';
    for (const b of billes) { c.beginPath(); c.ellipse(b.x + capt.bas[0] * 14 + 4, b.y - capt.bas[1] * 14 + 5, b.r, b.r, 0, 0, 7); c.fill(); }
    for (const b of billes) {
      const g = c.createRadialGradient(b.x - b.r * 0.4, b.y - b.r * 0.45, b.r * 0.04, b.x, b.y, b.r);
      g.addColorStop(0, mat.tons[0]); g.addColorStop(0.42, mat.tons[1]); g.addColorStop(1, mat.tons[2]);
      c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
    }
    c.strokeStyle = '#fff';
    for (const e of etincelles) {
      c.globalAlpha = (1 - e.t) * e.f; c.lineWidth = 3;
      c.beginPath(); c.arc(e.x, e.y, 6 + e.t * 44, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
  }

  const api = { nom: 'Billes', aide: 'Penche et secoue la boîte', texte: '#fff', taille, entrer() {}, maj, dessiner,
    action: () => { m = (m + 1) % MATIERES.length; api.texte = m === 2 ? '#4a2500' : '#fff'; },
    libelle: () => 'Matière : ' + MATIERES[m].nom };
  return api;
})();
