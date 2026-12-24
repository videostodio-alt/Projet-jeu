// CONCEPT 1 : EAU. L'écran est une vitre, l'eau reste horizontale dans la vraie vie.
// La bille est accrochée au téléphone : en le bougeant, on la plonge dans l'eau.
const SceneEau = (() => {
  const N = 120;                       // nombre de colonnes d'eau
  const h = new Float32Array(N);       // hauteur de chaque colonne
  const v = new Float32Array(N);       // vitesse de chaque colonne
  let W, H, L, dx, r;                  // L = largeur du bassin (diagonale de l'écran)
  let angle = 0, vAngle = 0;           // inclinaison de l'eau, avec ballottement
  let niveau = 0, neutre = null, deplacement = 0, vDeplacement = 0;
  let bille, dedans = false, doigtDedans = null, chemin = 0, bulles = [], gouttes = [], temps = 0;

  function taille(w, haut) {
    W = w; H = haut; L = Math.hypot(w, haut) * 1.1; dx = L / (N - 1);
    r = Math.min(w, haut) * 0.12;
    bille = { x: W / 2, y: H * 0.4 };
  }
  function entrer() { neutre = null; dedans = false; h.fill(0); v.fill(0); deplacement = vDeplacement = 0; }

  // Écran -> repère de l'eau (tourné pour que "bas" soit le vrai bas)
  function versEau(x, y) {
    const c = Math.cos(angle), s = Math.sin(angle), a = x - W / 2, b = y - H / 2;
    return { x: a * c + b * s, y: -a * s + b * c };
  }
  function surfaceEn(x) {
    const i = Math.max(0, Math.min(N - 1, Math.round((x + L / 2) / dx)));
    return niveau - h[i];
  }
  function pousser(x, force, largeur = 5) {
    const c = Math.round((x + L / 2) / dx);
    for (let i = -largeur; i <= largeur; i++)
      if (c + i >= 0 && c + i < N) v[c + i] += force * Math.exp(-(i * i) / (largeur * 1.5));
  }
  function eclabousser(x, y, force) {
    for (let i = 0; i < 6 + force * 26; i++)
      gouttes.push({ x: x + (Math.random() - 0.5) * r * 2, y, vx: (Math.random() - 0.5) * 420 * force,
        vy: -(120 + Math.random() * 520 * force), r: 2 + Math.random() * 5 * force });
  }

  function maj(dt, capt, doigt) {
    temps += dt;
    const [bx, by, bz] = capt.bas;
    // 1. Inclinaison : l'eau suit la gravité comme un ressort, donc elle ballotte
    if (Math.hypot(bx, by) > 0.25) {
      const cible = -Math.atan2(bx, -by);
      const ecart = Math.atan2(Math.sin(cible - angle), Math.cos(cible - angle));
      vAngle += (ecart * 60 - vAngle * 5) * dt;
      angle += vAngle * dt;
      for (let i = 0; i < N; i++) v[i] += (i / N - 0.5) * vAngle * 85 * dt;
    }
    // 2. Niveau : pencher vers l'avant ou descendre la main fait monter l'eau
    const pente = Math.atan2(-bz, Math.hypot(bx, by));
    if (neutre === null) neutre = capt.actifs ? pente : 0.5;
    if (capt.actifs) neutre += (pente - neutre) * dt * 0.02;
    const acc = Math.abs(capt.secousse[1]) > 0.35 ? capt.secousse[1] : 0;
    vDeplacement += acc * dt; vDeplacement *= Math.exp(-3 * dt);
    deplacement += vDeplacement * dt; deplacement *= Math.exp(-1.6 * dt);
    const cibleNiveau = H * 0.16 - (pente - neutre) * H * 0.85 + deplacement * H * 3.5;
    niveau += (Math.max(-H * 0.42, Math.min(H * 0.42, cibleNiveau)) - niveau) * Math.min(1, dt * 9);

    // 3. Vagues : chaque colonne est tirée par ses voisines
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < N; i++) {
        const g = h[Math.max(0, i - 1)], d = h[Math.min(N - 1, i + 1)];
        v[i] = (v[i] + (g + d - 2 * h[i]) * 0.16 - h[i] * 0.0025) * 0.994;
      }
      for (let i = 0; i < N; i++) h[i] = Math.max(-H * 0.2, Math.min(H * 0.2, h[i] + v[i]));
    }

    // 4. La bille touche-t-elle l'eau ?
    const b = versEau(bille.x, bille.y), fond = b.y + r - surfaceEn(b.x);
    const vitesse = Math.min(1, Math.abs(fond - (bille.prof ?? fond)) / dt / (H * 1.1));
    bille.prof = fond;
    if (!dedans && fond > 0) {
      dedans = true;
      const f = 0.3 + vitesse * 0.7;
      Haptique.coup(f, 120 - vitesse * 45, 0.16);       // choc de l'entrée
      Haptique.souffle(f * 0.5, 1500, 0.25 + f * 0.4);  // bruit de "plouf"
      pousser(b.x, -2 - vitesse * 6);
      eclabousser(b.x, surfaceEn(b.x), f);
    } else if (dedans && fond < -4) {
      dedans = false;
      Haptique.coup(0.25, 230, 0.05);
      // Puis des gouttes retombent, de plus en plus légères
      goutter(b.x);
      pousser(b.x, 3);
    }
    // 5. Sous l'eau : résistance sourde, proportionnelle au mouvement
    const remous = dedans ? Math.min(0.5, vitesse * 0.8 + Math.abs(vAngle) * 0.09) : 0;
    let caresse = 0;
    if (dedans && Math.random() < remous * dt * 40) bulles.push({ x: b.x + (Math.random() - 0.5) * r * 1.6, y: b.y + r * 0.5, r: 2 + Math.random() * 5 });

    // 6. Le doigt dans l'eau
    if (doigt.pose) {
      const p = versEau(doigt.x, doigt.y), s = surfaceEn(p.x), sous = p.y > s;
      const va = Math.hypot(doigt.dx, doigt.dy);
      if (doigtDedans !== null && sous !== doigtDedans) {
        Haptique.coup(0.35 + Math.min(0.5, va / 60), 170, 0.08);
        Haptique.souffle(0.25, 1900, 0.2);
        pousser(p.x, sous ? -6 : 5, 3);
        eclabousser(p.x, s, 0.25);
      }
      doigtDedans = sous;
      if (sous) {
        caresse = Math.min(0.35, va / 60);
        chemin += va;
        // Près de la surface, on sent plus de petits frissons
        const pas = 22 + Math.min(60, (p.y - s) * 0.25);
        if (chemin > pas) { chemin = 0; Haptique.coup(0.12 + caresse * 0.5, 190, 0.035); }
        if (p.y - s < 70) pousser(p.x, -va * 0.05, 3);
      }
    } else doigtDedans = null;
    Haptique.gronder(Math.max(remous, caresse), 85 + vitesse * 60);

    // 7. Particules
    for (const g of gouttes) { g.vy += 1500 * dt; g.x += g.vx * dt; g.y += g.vy * dt; }
    gouttes = gouttes.filter(g => {
      const touche = g.vy > 0 && g.y > surfaceEn(g.x);
      if (touche) pousser(g.x, -g.r * 0.12, 1);
      return !touche;
    });
    for (const p of bulles) { p.y -= 130 * dt; p.x += Math.sin(temps * 9 + p.r) * 0.6; }
    bulles = bulles.filter(p => p.y > surfaceEn(p.x));
  }

  // Après la sortie de l'eau : quelques gouttes tombent de la bille
  function goutter(x) {
    [130, 260, 430, 680, 1000].forEach((t, i) => setTimeout(() => {
      if (dedans || App.scene !== api) return;
      Haptique.coup(0.2 - i * 0.03, 300, 0.03);
      Haptique.souffle(0.08, 2400, 0.06);
      const b = versEau(bille.x, bille.y);
      gouttes.push({ x: b.x, y: b.y + r, vx: 0, vy: 40, r: 5 - i * 0.5 });
    }, t));
  }

  function tracerSurface(c, decal, ampli) {
    c.beginPath();
    c.moveTo(-L / 2, L);
    for (let i = 0; i < N; i++) c.lineTo(i * dx - L / 2, niveau - h[i] * ampli + decal + Math.sin(i * 0.17 + temps * 1.3 + decal) * 3);
    c.lineTo(L / 2, L);
    c.closePath();
  }

  function dessiner(c) {
    const ciel = c.createLinearGradient(0, 0, 0, H);
    ciel.addColorStop(0, '#ff9d6b'); ciel.addColorStop(0.55, '#ffd9a0'); ciel.addColorStop(1, '#fff0cf');
    c.fillStyle = ciel; c.fillRect(0, 0, W, H);

    c.save(); c.translate(W / 2, H / 2); c.rotate(angle);
    // Soleil posé sur l'horizon
    c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(W * 0.16, niveau - H * 0.12, W * 0.17, 0, 7); c.fill();
    // Vague de fond, légèrement décalée : donne de la profondeur
    tracerSurface(c, -16, 0.6); c.fillStyle = '#4bb8b4'; c.fill();
    c.restore();

    dessinerBille(c);

    c.save(); c.translate(W / 2, H / 2); c.rotate(angle);
    tracerSurface(c, 0, 1);
    const eau = c.createLinearGradient(0, niveau, 0, niveau + H * 0.75);
    eau.addColorStop(0, 'rgba(20,150,160,.62)'); eau.addColorStop(0.4, 'rgba(6,92,120,.8)'); eau.addColorStop(1, 'rgba(3,38,66,.96)');
    c.fillStyle = eau; c.fill();
    // Rayons de lumière dans l'eau
    c.save(); c.clip(); c.globalAlpha = 0.09; c.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * W * 0.3 + Math.sin(temps * 0.5 + i) * 26;
      c.beginPath(); c.moveTo(x, niveau - 30); c.lineTo(x + 34, niveau - 30); c.lineTo(x - 60, niveau + H); c.lineTo(x - 170, niveau + H); c.fill();
    }
    c.restore();
    // Écume le long de la surface
    c.beginPath();
    for (let i = 0; i < N; i++) c.lineTo(i * dx - L / 2, niveau - h[i] + Math.sin(i * 0.17 + temps * 1.3) * 3);
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5;
    for (const p of bulles) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.stroke(); }
    c.fillStyle = '#e9fbff';
    for (const g of gouttes) { c.beginPath(); c.arc(g.x, g.y, g.r, 0, 7); c.fill(); }
    c.restore();
  }

  function dessinerBille(c) {
    const { x, y } = bille;
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffb8a4'); g.addColorStop(0.55, '#f0503a'); g.addColorStop(1, '#8d1730');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, r * 0.86, 0.5, 1.9); c.stroke();
  }

  const api = { nom: 'Eau', aide: 'Penche le tel vers l’avant pour plonger la bille', texte: '#5b1c22',
    taille, entrer, maj, dessiner, recentrer: () => { neutre = null; deplacement = 0; } };
  return api;
})();
