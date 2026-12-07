// Employés et installations : produisent de l'argent par seconde.
// visibleSi (facultatif) : condition pour apparaître dans la liste ; par défaut, apparaît
// quand le total gagné atteint la moitié du coût de base.
export default [
  { id: "cueilleur", nom: "Cueilleur", icone: "assets/icons/cueilleur.png",
    desc: "Un voisin ruiné, un panier, beaucoup de bonne volonté.", coutBase: 12, revenu: 0.15 },
  { id: "trieuse", nom: "Trieuse", icone: "assets/icons/trieuse.png",
    desc: "Sépare les belles feuilles des moches. Juge aussi les gens.", coutBase: 110, revenu: 1.2 },
  { id: "sechoir", nom: "Séchoir", icone: "assets/icons/sechoir.png",
    desc: "Du bois, de la ficelle et le soleil de la vallée.", coutBase: 1300, revenu: 9 },
  { id: "atelier", nom: "Atelier", icone: "assets/icons/atelier.png",
    desc: "Une cabane, une cheminée. Ne posez pas de questions.", coutBase: 14000, revenu: 55 },
  { id: "camionnette", nom: "Camionnette", icone: "assets/icons/camionnette.png",
    desc: "Démarre une fois sur deux. Livre trois fois sur deux.", coutBase: 160000, revenu: 320 },
  { id: "entrepot", nom: "Entrepôt", icone: "assets/icons/entrepot.png",
    desc: "Officiellement : stockage de bananes.", coutBase: 2000000, revenu: 1800 },
];
