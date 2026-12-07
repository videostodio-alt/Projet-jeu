// L'état du jeu : un seul objet sérialisable. Tout ce qui doit être sauvegardé est ici.
export const VERSION_ETAT = 1;
export function etatInitial(reg) {
  return {
    version: VERSION_ETAT,
    argent: 0,
    totalGagne: 0,
    clics: 0,
    gainsClics: 0,
    batiments: Object.fromEntries(reg.buildings.map((b) => [b.id, 0])),
    ameliorations: [],
    palier: reg.tiers[0].id,
    debutPartie: Date.now(),
    introVue: false,
  };
}
