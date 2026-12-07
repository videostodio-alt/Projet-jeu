// Registre des TYPES d'effets. Un effet modifie l'objet "modifs" recalculé à partir de l'état,
// ou l'état lui-même pour les effets ponctuels (ex. changer de palier).
const types = {
  multClic:       (v, m) => { m.multClic *= v; },
  clicPartRevenu: (v, m) => { m.clicPartRevenu += v; },
  multBatiment:   (v, m) => { for (const [id, x] of Object.entries(v)) m.multBatiment[id] = (m.multBatiment[id] ?? 1) * x; },
  multGlobal:     (v, m) => { m.multGlobal *= v; },
  palier:         () => {}, // appliqué à l'achat (voir economy.acheterAmelioration)
};
export const typesEffets = Object.keys(types);
export function appliquer(effet, modifs) {
  for (const [type, v] of Object.entries(effet)) types[type](v, modifs);
}
