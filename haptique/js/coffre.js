// CONCEPT 3 : COFFRE. On tourne le téléphone comme un volant pour trouver 3 crans.
// Rien ne s'affiche sur le bon cran : il faut le SENTIR (vibration plus lourde).
const SceneCoffre = (() => {
  const CRANS = 40;
  let W, H, code, etape, depart, angle, cran, attente, debut, fin, ouverture, temps = 0, record = null;
  try { record = Number(localStorage.getItem('coffre-record')) || null; } catch (e) {}

  function entrer() {
    code = [];
    let c = 0;
    for (let i = 0; i < 3; i++) { c = (c + 7 + Math.floor(Math.random() * 26)) % CRANS; code.push(c); }
    etape = 0; angle = 0; cran = 0; attente = 0; ouverture = 0; debut = temps; fin = 0;
    depart = Capteurs.etat.rotation;
  }

  function maj(dt, capt, doigt) {
    temps += dt;
    if (fin) { ouverture = Math.min(1, ouverture + dt * 0.8); return; }
    // Avec capteurs on tourne le téléphone (x2,5 pour ne pas se tordre le poignet), sinon le doigt
    if (capt.actifs) { angle += (capt.rotation - depart) * 2.5; depart = capt.rotation; }
    else if (doigt.pose) angle -= doigt.dx * 0.006;

    const n = ((Math.round(angle / (2 * Math.PI) * CRANS) % CRANS) + CRANS) % CRANS;
    if (n !== cran) {
      cran = n; attente = 0;
      if (n === code[etape]) { Haptique.coup(0.95, 65, 0.2); }  // le bon : lourd et grave
      else Haptique.coup(0.16, 330, 0.022);                      // les autres : tic sec
    } else if (n === code[etape]) {
      attente += dt;
      if (attente > 0.75) valider();
    }
  }

  function valider() {
    etape++; attente = 0;
    if (etape < 3) { Haptique.jouer({ notes: () => [[0, 0.7, 110, 0.1], [90, 1, 70, 0.22]] }); return; }
    fin = temps - debut;
    if (!record || fin < record) { record = fin; try { localStorage.setItem('coffre-record', fin); } catch (e) {} }
    // Ouverture : les verrous tombent un par un, puis la porte
    Haptique.jouer({ notes: () => [0, 110, 220, 330, 440].map(t => [t, 0.6, 160, 0.07]).concat([[700, 1, 50, 0.5]]) });
  }

  function dessiner(c) {
    c.fillStyle = '#17483f'; c.fillRect(0, 0, W, H);
    // Porte en métal et rivets
    c.fillStyle = '#1f5c50'; c.beginPath(); c.roundRect(W * 0.05, H * 0.13, W * 0.9, H * 0.72, 26); c.fill();
    c.fillStyle = '#d9a441';
    for (const x of [0.1, 0.9]) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(W * x, H * (0.17 + i * 0.16), 5, 0, 7); c.fill(); }

    const R = Math.min(W * 0.38, H * 0.23), cy = H * 0.53;
    // Voyants des trois verrous
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i < etape ? '#ffd36b' : '#0d2e28';
      c.beginPath(); c.arc(W / 2 + (i - 1) * 46, cy + R + 34, 12, 0, 7); c.fill();
      c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.stroke();
    }
    c.save(); c.translate(W / 2, cy);
    // Lumière dorée derrière le cadran quand c'est ouvert
    if (ouverture) {
      const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * (1 + ouverture * 1.6));
      g.addColorStop(0, '#fff3c4'); g.addColorStop(0.5, 'rgba(255,205,90,.8)'); g.addColorStop(1, 'rgba(255,205,90,0)');
      c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2);
    }
    c.save(); c.scale(Math.max(0.001, 1 - ouverture), 1); c.rotate(-angle);
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 12;
    c.fillStyle = '#efe3c6'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = c.strokeStyle = '#21352f'; c.textAlign = 'center'; c.font = `600 ${R * 0.13}px Unbounded, sans-serif`;
    for (let i = 0; i < CRANS; i++) {
      c.save(); c.rotate(i / CRANS * 2 * Math.PI);
      c.lineWidth = i % 5 ? 2 : 5;
      c.beginPath(); c.moveTo(0, -R * 0.95); c.lineTo(0, -R * (i % 5 ? 0.88 : 0.83)); c.stroke();
      if (i % 5 === 0) c.fillText(i, 0, -R * 0.67);
      c.restore();
    }
    // Bouton en laiton strié
    c.fillStyle = '#b57f25'; c.beginPath();
    for (let i = 0; i <= 72; i++) { const q = R * (i % 2 ? 0.5 : 0.465), t = i / 72 * 2 * Math.PI; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
    c.fill();
    c.restore();
    if (!ouverture) {
      const g = c.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0.3, '#ffe3a0'); g.addColorStop(0.5, '#c8902f'); g.addColorStop(0.72, '#8a5a14');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.42, 0, 7); c.fill();
    }
    // Repère fixe
    c.fillStyle = '#ff6b4a'; c.beginPath(); c.moveTo(0, -R + 6); c.lineTo(-13, -R - 20); c.lineTo(13, -R - 20); c.fill();
    c.restore();

    c.textAlign = 'center'; c.fillStyle = fin ? '#17483f' : '#f5ead0';
    if (fin) {
      c.font = '700 34px Unbounded, sans-serif'; c.fillText(fin.toFixed(1) + ' s', W / 2, cy + 12);
    }
    c.fillStyle = '#f5ead0'; c.font = '500 15px system-ui, sans-serif';
    if (record) c.fillText('Ton record : ' + record.toFixed(1) + ' s', W / 2, cy + R + 72);
  }

  return { nom: 'Coffre', aide: 'Tourne le tel comme un volant. Reste sur le cran lourd', texte: '#f5ead0',
    taille: (w, h) => { W = w; H = h; }, entrer, maj, dessiner, action: entrer, libelle: () => fin ? 'Rejouer' : 'Nouveau code' };
})();
