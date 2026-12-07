// Constantes d'équilibrage. Modifier ici, jamais dans le moteur.
export default {
  croissanceCout: 1.15,      // chaque exemplaire coûte 15 % de plus que le précédent
  gainClicBase: 1,           // $ par toucher au départ
  tickMs: 100,               // pas fixe de la boucle économique
  sauvegardeMs: 10000,       // sauvegarde automatique
  rafraichissementUiMs: 100,
  deltaMaxSecondes: 5,       // au-delà, ce sera la progression hors-ligne (étape dédiée)
};
