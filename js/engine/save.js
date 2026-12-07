// Sauvegarde locale (localStorage), avec version pour migrer les anciennes sauvegardes.
import { VERSION_ETAT, etatInitial } from "./state.js";
const CLE = "epopee-pablo-save";

export function charger(reg) {
  const base = etatInitial(reg);
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return base;
    const s = migrer(JSON.parse(brut));
    // fusion : de nouveaux bâtiments ajoutés dans data/ apparaissent à 0
    return { ...base, ...s, batiments: { ...base.batiments, ...s.batiments },
             palier: reg.palier(s.palier) ? s.palier : base.palier,
             ameliorations: (s.ameliorations ?? []).filter((id) => reg.amelioration(id)) };
  } catch (e) {
    console.warn("Sauvegarde illisible, nouvelle partie", e);
    return base;
  }
}
function migrer(s) {
  // Exemple pour plus tard : if (s.version === 1) { ...; s.version = 2; }
  s.version = VERSION_ETAT;
  return s;
}
export function sauver(s) {
  try { localStorage.setItem(CLE, JSON.stringify({ ...s, sauveLe: Date.now() })); return true; }
  catch { return false; }
}
export function effacer() { try { localStorage.removeItem(CLE); } catch {} }
