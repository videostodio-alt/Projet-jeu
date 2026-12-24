// TEST : quatre essais, du plus simple au plus dur, pour savoir ce que cet iPhone accepte.
(() => {
  const $ = id => document.getElementById(id);
  let dernier = null, chemin = 0, horloge;
  $('ouvrir-test').addEventListener('click', () => {
    Haptique.demarrer(); $('test').hidden = false;
    // Infos utiles pour comprendre une panne
    $('infos').textContent = 'Interrupteur natif : ' + ('switch' in document.createElement('input') ? 'oui' : 'non')
      + ' · Page intégrée : ' + (window.self !== window.top ? 'oui' : 'non')
      + ' · Zone tactile : ' + ($('frotter').querySelector('[data-haptic-drag]') ? 'oui' : 'non');
  });
  $('fermer-test').addEventListener('click', () => { $('test').hidden = true; clearInterval(horloge); Haptique.activerZone(null); });

  // Essai 2 : simple bouton
  Haptique.bouton($('taper'));
  // Essai 3 : un tic tous les 30 pixels parcourus
  const frotter = Haptique.preparerZone($('frotter')), tenir = Haptique.preparerZone($('tenir'));
  let n3 = 0, n4 = 0;
  $('frotter').addEventListener('pointerdown', e => { dernier = [e.clientX, e.clientY]; chemin = 0; Haptique.activerZone(frotter); });
  $('frotter').addEventListener('pointermove', e => {
    if (!dernier) return;
    chemin += Math.hypot(e.clientX - dernier[0], e.clientY - dernier[1]);
    dernier = [e.clientX, e.clientY];
    if (chemin > 30) { chemin = 0; Haptique.tic(0.6); $('n3').textContent = ++n3; }
  });
  // Essai 4 : un tic toutes les demi-secondes, doigt immobile
  $('tenir').addEventListener('pointerdown', () => {
    Haptique.activerZone(tenir); clearInterval(horloge);
    horloge = setInterval(() => { Haptique.tic(0.6); $('n4').textContent = ++n4; }, 500);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => {
    $('frotter').addEventListener(n, () => { dernier = null; });
    $('tenir').addEventListener(n, () => clearInterval(horloge));
  });
})();
