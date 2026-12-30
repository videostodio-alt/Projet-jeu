// Ce que la musique ET l'image doivent partager pour rester synchronisées.
(function (g) {
  const T = 60 / 160;                       // un temps à 160 BPM
  // « Joyeux anniversaire » : [syllabe, note midi, durée en temps]. Départ sur la levée, 1 temps avant 40,5 s.
  const LIGNES = [
    [['Joy', 67, .5], ['eux ', 67, .5], ['an', 69, 1], ['ni', 67, 1], ['ver', 72, 2], ['saire', 71, 3]],
    [['Joy', 67, .5], ['eux ', 67, .5], ['an', 69, 1], ['ni', 67, 1], ['ver', 74, 2], ['saire', 72, 3]],
    [['Joy', 67, .5], ['eux ', 67, .5], ['an', 79, 1], ['ni…', 76, 1]],              // CROC : la sardine coupe la chanson à 47,25 s
  ];
  let t = 40.5 - T; const AIR = [], PAROLES = [];
  for (const l of LIGNES) PAROLES.push(l.map(([s, m, d]) => { const r = { s, t }; AIR.push([t, m, d * T]); t += d * T; return r; }));
  // Feux d'artifice : [instant, x, y, couleur]
  const FEUX = [[40.5, 380, 260, 0], [42, 1540, 220, 1], [43.5, 300, 380, 2], [45, 1620, 400, 0], [46.5, 420, 200, 1]];
  g.AIR = AIR; g.PAROLES = PAROLES; g.FEUX = FEUX;
})(typeof module !== 'undefined' ? module.exports : window);
