// CONCEPT 4 : CHASSE AUX ORBES. Des orbes invisibles flottent autour de toi.
// Le téléphone vibre de plus en plus vite quand tu vises dans la bonne direction.
const SceneOrbes = (() => {
  const TOTAL = 5;
  let W, H, trouves = 0, orbe = null, sonar = 0, prise = 0, eclats = [], temps = 0, vue = [0, 0], flux = null, video, debut = 0, fin = 0;

  function entrer() { trouves = 0; orbe = null; prise = 0; vue = [0, 0]; debut = temps; fin = 0; }

  // Direction (dans la pièce) vers laquelle regarde le dos du téléphone
  function regard(R) {
    if (!R) return vue;
    const f = [-R[0][2], -R[1][2], -R[2][2]];
    return [Math.atan2(f[0], f[1]), Math.asin(Math.max(-1, Math.min(1, f[2])))];
  }
  // Place une orbe ailleurs que devant soi : entre 50 et 150 degrés sur le côté
  function placer(R) {
    const [lacet] = regard(R), cote = Math.random() < 0.5 ? -1 : 1;
    orbe = { a: lacet + cote * (0.9 + Math.random() * 1.7), e: -0.3 + Math.random() * 0.75, teinte: 20 + trouves * 62 };
  }
  // Projette l'orbe sur l'écran. "ecart" = angle en radians entre l'orbe et le centre
  function projeter(R) {
    const ce = Math.cos(orbe.e), d = [Math.sin(orbe.a) * ce, Math.cos(orbe.a) * ce, Math.sin(orbe.e)];
    let x, y, z;
    if (R) [x, y, z] = [0, 1, 2].map(j => R[0][j] * d[0] + R[1][j] * d[1] + R[2][j] * d[2]);
    else {
      const a = orbe.a - vue[0], cv = Math.cos(vue[1]), sv = Math.sin(vue[1]);
      const av = Math.cos(a) * ce, ht = Math.sin(orbe.e);
      x = Math.sin(a) * ce; y = ht * cv - av * sv; z = -(av * cv + ht * sv);
    }
    const f = H * 0.85;
    return { x: W / 2 + x / Math.max(0.05, -z) * f, y: H / 2 - y / Math.max(0.05, -z) * f,
      ecart: Math.acos(Math.max(-1, Math.min(1, -z))), sensX: x, sensY: -y, devant: z < 0 };
  }

  function maj(dt, capt, doigt) {
    temps += dt;
    eclats.forEach(e => { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; });
    eclats = eclats.filter(e => e.t < 1.1);
    if (fin) return;
    const R = capt.actifs ? capt.R : null;
    if (!R && doigt.pose) { vue[0] -= doigt.dx * 0.006; vue[1] = Math.max(-1, Math.min(1, vue[1] + doigt.dy * 0.006)); }
    if (!orbe) placer(R);
    const p = projeter(R);
    orbe.p = p;

    if (p.ecart < 0.13) {
      // Accrochée : grondement qui monte jusqu'à la capture
      prise += dt / 1.1;
      Haptique.gronder(0.15 + prise * 0.6, 70 + prise * 110);
      sonar -= dt;
      if (sonar <= 0) { sonar = 0.12 - prise * 0.06; Haptique.coup(0.25 + prise * 0.5, 180, 0.04); }
      if (prise >= 1) capturer(p);
      return;
    }
    prise = Math.max(0, prise - dt * 2);
    Haptique.gronder(0);
    sonar -= dt;
    if (sonar <= 0) {
      const proche = 1 - p.ecart / Math.PI;               // 1 = pile dessus
      sonar = 0.1 + (1 - proche) * 1.5;
      Haptique.coup(0.12 + proche * proche * 0.5, 90 + proche * 130, 0.05);
      orbe.pulse = 1;
    }
    orbe.pulse = Math.max(0, (orbe.pulse || 0) - dt * 4);
  }

  function capturer(p) {
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 7, v = 80 + Math.random() * 480;
      eclats.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, teinte: orbe.teinte, r: 3 + Math.random() * 8 });
    }
    Haptique.gronder(0);
    Haptique.jouer({ notes: () => [[0, 1, 60, 0.35], [140, 0.5, 170, 0.06], [220, 0.4, 210, 0.05], [290, 0.3, 260, 0.04]] });
    trouves++; prise = 0; orbe = null; sonar = 0.8;
    if (trouves >= TOTAL) fin = temps - debut;
  }

  function dessiner(c, w, h, capt) {
    if (flux) c.clearRect(0, 0, W, H);      // la caméra est affichée derrière le canvas
    else decor(c, regard(capt.actifs ? capt.R : null));

    if (orbe && orbe.p && orbe.p.devant && orbe.p.ecart < 0.6) {
      const { x, y, ecart } = orbe.p, vis = Math.min(1, (0.6 - ecart) * 3), r = W * (0.11 + prise * 0.05) * (1 + Math.sin(temps * 5) * 0.05);
      c.globalAlpha = vis;
      const halo = c.createRadialGradient(x, y, 0, x, y, r * 2.4), t = orbe.teinte;
      halo.addColorStop(0, `hsla(${t},100%,75%,.85)`); halo.addColorStop(1, `hsla(${t},100%,60%,0)`);
      c.fillStyle = halo; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill();
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.05, x, y, r);
      g.addColorStop(0, '#fff'); g.addColorStop(0.35, `hsl(${t},100%,72%)`); g.addColorStop(1, `hsl(${t + 35},85%,42%)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.globalAlpha = 1;
    }
    for (const e of eclats) { c.globalAlpha = 1 - e.t / 1.1; c.fillStyle = `hsl(${e.teinte},100%,72%)`; c.beginPath(); c.arc(e.x, e.y, e.r, 0, 7); c.fill(); }
    c.globalAlpha = 1;

    // Viseur : il grossit à chaque impulsion, et se remplit pendant la capture
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    const rv = W * 0.17 + (orbe?.pulse || 0) * 16;
    if (!fin) {
      c.globalAlpha = 0.65; c.beginPath(); c.arc(W / 2, H / 2, rv, 0, 7); c.stroke(); c.globalAlpha = 1;
      if (prise > 0) { c.lineWidth = 9; c.beginPath(); c.arc(W / 2, H / 2, rv, -Math.PI / 2, -Math.PI / 2 + prise * 2 * Math.PI); c.stroke(); }
    }
    c.fillStyle = '#fff'; c.textAlign = 'center';
    c.font = '700 26px Unbounded, sans-serif';
    c.fillText(fin ? 'Toutes trouvées' : `${trouves} / ${TOTAL}`, W / 2, fin ? H / 2 - 8 : H * 0.8);
    if (fin) c.fillText(fin.toFixed(1) + ' s', W / 2, H / 2 + 34);
  }

  // Ciel étoilé qui tourne avec le téléphone, pour sentir l'espace autour de soi
  const etoiles = Array.from({ length: 170 }, (_, i) => ({ a: (i * 1.7321) % 6.283, e: ((i * 0.618) % 1) * 2.4 - 1.2, r: 1 + (i % 4) * 0.7 }));
  function decor(c, [lacet, haut]) {
    const g = c.createLinearGradient(0, -haut * H * 0.5, 0, H + haut * H * 0.5);
    g.addColorStop(0, '#2b1257'); g.addColorStop(0.55, '#a02c74'); g.addColorStop(1, '#ff8a5c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffe9d6';
    const f = H * 0.85;
    for (const s of etoiles) {
      const d = Math.atan2(Math.sin(s.a - lacet), Math.cos(s.a - lacet));
      if (Math.abs(d) < 0.9) { c.beginPath(); c.arc(W / 2 + d * f, H / 2 - (s.e - haut) * f, s.r, 0, 7); c.fill(); }
    }
  }

  function couperCamera() {
    if (flux) flux.getTracks().forEach(t => t.stop());
    flux = null;
    if (video) { video.srcObject = null; video.hidden = true; }
  }
  // Affiche ce que filme la caméra arrière : les orbes flottent alors dans ta pièce
  async function camera() {
    if (fin) return entrer();
    if (flux) return couperCamera();
    video = document.getElementById('camera');
    try {
      const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (App.scene !== api) return f.getTracks().forEach(t => t.stop());
      flux = f; video.srcObject = f; video.hidden = false; await video.play();
    } catch (e) { couperCamera(); App.message('Caméra indisponible ici. Ouvre la page dans Safari et autorise-la.'); }
  }

  const api = { nom: 'Orbes', aide: 'Vise autour de toi. Plus ça vibre vite, plus tu chauffes', texte: '#fff',
    taille: (w, h) => { W = w; H = h; }, entrer, sortir: couperCamera, maj, dessiner, action: camera,
    libelle: () => fin ? 'Rejouer' : flux ? 'Couper la caméra' : 'Activer la caméra' };
  return api;
})();
