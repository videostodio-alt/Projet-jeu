// Règles économiques génériques : coûts, revenus, achats. Aucun contenu en dur.
import { verifier } from "./conditions.js";
import { appliquer } from "./effects.js";
import { bus } from "./bus.js";

export function creerEconomie(reg, s) {
  let modifs = null;
  const ctx = reg;

  function recalculer() {
    modifs = { multClic: 1, clicPartRevenu: 0, multBatiment: {}, multGlobal: 1 };
    for (const id of s.ameliorations) for (const e of reg.amelioration(id)?.effets ?? []) appliquer(e, modifs);
    modifs.multGlobal *= reg.palier(s.palier).multiplicateur;
    bus.emit("modifs");
  }

  const cout = (b, n = s.batiments[b.id]) => Math.ceil(b.coutBase * reg.balance.croissanceCout ** n);
  const revenuUnitaire = (b) => b.revenu * (modifs.multBatiment[b.id] ?? 1) * modifs.multGlobal;
  const revenuBatiment = (b) => revenuUnitaire(b) * s.batiments[b.id];
  const revenuParSeconde = () => reg.buildings.reduce((t, b) => t + revenuBatiment(b), 0);
  const gainClic = () => reg.balance.gainClicBase * modifs.multClic * modifs.multGlobal + modifs.clicPartRevenu * revenuParSeconde();

  function gagner(montant) { s.argent += montant; s.totalGagne += montant; }

  function toucher() {
    const g = gainClic();
    gagner(g); s.clics++; s.gainsClics += g;
    bus.emit("toucher", g);
    return g;
  }

  function batimentVisible(b, i) {
    if (s.batiments[b.id] > 0 || i < 2) return true;
    return b.visibleSi ? verifier(b.visibleSi, s, ctx) : s.totalGagne >= b.coutBase * 0.5;
  }

  function acheterBatiment(id) {
    const b = reg.batiment(id), c = cout(b);
    if (s.argent < c) return false;
    s.argent -= c; s.batiments[id]++;
    bus.emit("achat:batiment", { id, nombre: s.batiments[id] });
    return true;
  }

  const ameliorationDisponible = (u) => !s.ameliorations.includes(u.id) && verifier(u.si, s, ctx);

  function acheterAmelioration(id) {
    const u = reg.amelioration(id);
    if (!ameliorationDisponible(u) || s.argent < u.cout) return false;
    s.argent -= u.cout; s.ameliorations.push(id);
    for (const e of u.effets ?? []) if (e.palier) { s.palier = e.palier; bus.emit("palier", e.palier); }
    recalculer();
    bus.emit("achat:amelioration", { id });
    return true;
  }

  function tick(secondes) { const r = revenuParSeconde(); if (r > 0) gagner(r * secondes); }

  recalculer();
  return { cout, revenuUnitaire, revenuBatiment, revenuParSeconde, gainClic, toucher, tick,
           batimentVisible, acheterBatiment, ameliorationDisponible, acheterAmelioration, recalculer };
}
