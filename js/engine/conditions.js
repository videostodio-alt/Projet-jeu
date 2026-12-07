// Registre des TYPES de conditions. Le contenu (quelles conditions, où) est dans data/.
// Ajouter un type = ajouter une fonction ici (seul cas où l'on touche au moteur).
const types = {
  argentTotalMin: (v, s) => s.totalGagne >= v,
  argentMin:      (v, s) => s.argent >= v,
  clicsMin:       (v, s) => s.clics >= v,
  possede:        (v, s) => Object.entries(v).every(([id, n]) => (s.batiments[id] ?? 0) >= n),
  palierMin:      (v, s, ctx) => ctx.indexPalier(s.palier) >= ctx.indexPalier(v),
  achete:         (v, s) => s.ameliorations.includes(v),
  tout:           (v, s, ctx) => v.every((c) => verifier(c, s, ctx)),
  unParmi:        (v, s, ctx) => v.some((c) => verifier(c, s, ctx)),
};
export const typesConditions = Object.keys(types);
export function verifier(cond, s, ctx) {
  if (!cond) return true;
  return Object.entries(cond).every(([type, v]) => types[type](v, s, ctx));
}
