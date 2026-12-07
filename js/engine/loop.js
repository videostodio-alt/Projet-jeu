// Boucle de jeu : économie à pas fixe, rendu de l'interface à fréquence limitée.
export function demarrerBoucle({ tickMs, deltaMaxSecondes, rafraichissementUiMs }, { tick, rendu }) {
  let dernier = performance.now(), reste = 0, dernierRendu = 0;
  function frame(t) {
    let dt = Math.min(t - dernier, deltaMaxSecondes * 1000);
    dernier = t; reste += dt;
    while (reste >= tickMs) { tick(tickMs / 1000); reste -= tickMs; }
    if (t - dernierRendu >= rafraichissementUiMs) { rendu(); dernierRendu = t; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { dernier = t; frame(t); });
}
