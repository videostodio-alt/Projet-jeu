// Améliorations achetables une seule fois.
// si : condition d'apparition. effets : liste d'effets appliqués une fois achetée.
// Types de conditions : voir js/engine/conditions.js. Types d'effets : voir js/engine/effects.js.
export default [
  { id: "panier", nom: "Panier tressé", icone: "assets/icons/main.png", cout: 60,
    desc: "Toucher rapporte 2× plus.", si: { clicsMin: 20 }, effets: [{ multClic: 2 }] },
  { id: "gants", nom: "Gants de jardin", icone: "assets/icons/main.png", cout: 600,
    desc: "Toucher rapporte encore 2× plus. Maman les a cousus.", si: { clicsMin: 150 }, effets: [{ multClic: 2 }] },
  { id: "chanson", nom: "Chanson de travail", icone: "assets/icons/cueilleur.png", cout: 150,
    desc: "Les cueilleurs vont 2× plus vite. Personne ne connaît les paroles.", si: { possede: { cueilleur: 5 } },
    effets: [{ multBatiment: { cueilleur: 2 } }] },
  { id: "sabots", nom: "Sabots neufs", icone: "assets/icons/cueilleur.png", cout: 1500,
    desc: "Les cueilleurs vont encore 2× plus vite.", si: { possede: { cueilleur: 20 } },
    effets: [{ multBatiment: { cueilleur: 2 } }] },
  { id: "lunettes", nom: "Lunettes de Doña Rosa", icone: "assets/icons/trieuse.png", cout: 1200,
    desc: "Les trieuses vont 2× plus vite. Elle voit enfin ce qu'elle juge.", si: { possede: { trieuse: 5 } },
    effets: [{ multBatiment: { trieuse: 2 } }] },
  { id: "bouche_a_oreille", nom: "Bouche-à-oreille", icone: "assets/icons/main.png", cout: 5000,
    desc: "Chaque toucher rapporte aussi 1 % de ton revenu par seconde.", si: { argentTotalMin: 2500 },
    effets: [{ clicPartRevenu: 0.01 }] },
  { id: "palier_feuilles", nom: "Palier 2 : Feuilles triées", icone: "assets/icons/palier.png", cout: 3000,
    desc: "On ne vend plus la plante entière. Tous les gains ×3.", si: { tout: [{ argentTotalMin: 1500 }, { possede: { trieuse: 1 } }] },
    effets: [{ palier: "feuilles" }] },
];
