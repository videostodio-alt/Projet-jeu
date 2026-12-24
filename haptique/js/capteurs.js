// CAPTEURS : transforme le gyroscope et l'accéléromètre en valeurs simples.
// Sans capteurs (ordinateur, appli Claude), le doigt ou la souris les remplace.
const Capteurs = (() => {
  const etat = {
    actifs: false,
    bas: [0, -1, 0],     // où est le sol, vu du téléphone (x droite, y haut, z vers toi)
    secousse: [0, 0, 0], // mouvement de la main, en m/s²
    R: null,             // matrice de rotation téléphone -> monde
    rotation: 0          // rotation "volant" accumulée, en radians
  };

  function matrice(a, b, g) {
    const r = Math.PI / 180;
    const cA = Math.cos(a * r), sA = Math.sin(a * r);
    const cB = Math.cos(b * r), sB = Math.sin(b * r);
    const cG = Math.cos(g * r), sG = Math.sin(g * r);
    return [
      [cA * cG - sA * sB * sG, -sA * cB, cA * sG + sA * sB * cG],
      [sA * cG + cA * sB * sG, cA * cB, sA * sG - cA * sB * cG],
      [-cB * sG, sB, cB * cG]
    ];
  }

  function surOrientation(e) {
    if (e.beta === null || e.gamma === null) return;
    const R = matrice(e.alpha || 0, e.beta, e.gamma), P = etat.R;
    if (P && etat.actifs) {
      // Petite rotation depuis la mesure d'avant, autour de l'axe de l'écran
      let m10 = 0, m01 = 0;
      for (let i = 0; i < 3; i++) { m10 += P[i][1] * R[i][0]; m01 += P[i][0] * R[i][1]; }
      const d = (m10 - m01) / 2;
      if (Math.abs(d) < 0.6) etat.rotation += d;
    }
    etat.R = R;
    etat.bas = [-R[2][0], -R[2][1], -R[2][2]];
    etat.actifs = true;
  }

  function surMouvement(e) {
    const a = e.acceleration;
    // Apple compte l'accélération dans le sens inverse d'Android
    const s = window.DeviceMotionEvent.requestPermission ? -1 : 1;
    if (a && a.x !== null) etat.secousse = [s * a.x, s * a.y, s * a.z];
  }

  // À appeler dans un clic. Renvoie true si les capteurs répondent.
  async function demarrer() {
    try {
      // Sur iPhone, Safari affiche sa demande d'autorisation ici
      for (const T of [window.DeviceMotionEvent, window.DeviceOrientationEvent])
        if (T && T.requestPermission) await T.requestPermission();
    } catch (e) { /* refusé : on passera au contrôle au doigt */ }
    window.addEventListener('deviceorientation', surOrientation);
    window.addEventListener('devicemotion', surMouvement);
    for (let i = 0; i < 12 && !etat.actifs; i++) await new Promise(r => setTimeout(r, 100));
    return etat.actifs;
  }

  // Remplaçant : dx et dy vont de -1 à 1, selon la position du doigt
  function simuler(dx, dy) {
    if (etat.actifs) return;
    const roulis = dx * 0.7, pente = 0.5 + dy * 0.7;
    etat.bas = [Math.sin(roulis) * Math.cos(pente), -Math.cos(roulis) * Math.cos(pente), -Math.sin(pente)];
  }

  return { etat, demarrer, simuler };
})();
