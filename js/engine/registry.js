// Charge et valide tout le contenu de data/. Une erreur de données = message clair, pas un bug silencieux.
import tiers from "../../data/tiers.js";
import buildings from "../../data/buildings.js";
import upgrades from "../../data/upgrades.js";
import balance from "../../data/balance.js";
import { typesConditions } from "./conditions.js";
import { typesEffets } from "./effects.js";

function verifierIdsUniques(liste, nom, erreurs) {
  const vus = new Set();
  for (const x of liste) {
    if (!x.id) erreurs.push(`${nom} : une entrée n'a pas d'id`);
    else if (vus.has(x.id)) erreurs.push(`${nom} : id en double « ${x.id} »`);
    vus.add(x.id);
  }
}
function verifierCondition(cond, ou, ctx, erreurs) {
  if (!cond) return;
  for (const [type, v] of Object.entries(cond)) {
    if (!typesConditions.includes(type)) erreurs.push(`${ou} : type de condition inconnu « ${type} »`);
    if (type === "possede") for (const id of Object.keys(v)) if (!ctx.batiments.has(id)) erreurs.push(`${ou} : bâtiment inconnu « ${id} »`);
    if (type === "tout" || type === "unParmi") v.forEach((c) => verifierCondition(c, ou, ctx, erreurs));
  }
}

export function chargerRegistre() {
  const erreurs = [];
  verifierIdsUniques(tiers, "tiers", erreurs);
  verifierIdsUniques(buildings, "buildings", erreurs);
  verifierIdsUniques(upgrades, "upgrades", erreurs);
  const ctx = { batiments: new Set(buildings.map((b) => b.id)), paliers: new Set(tiers.map((t) => t.id)) };
  for (const b of buildings) {
    if (!(b.coutBase > 0) || !(b.revenu >= 0)) erreurs.push(`buildings « ${b.id} » : coutBase/revenu invalides`);
    verifierCondition(b.visibleSi, `buildings « ${b.id} »`, ctx, erreurs);
  }
  for (const u of upgrades) {
    verifierCondition(u.si, `upgrades « ${u.id} »`, ctx, erreurs);
    for (const e of u.effets ?? []) for (const [type, v] of Object.entries(e)) {
      if (!typesEffets.includes(type)) erreurs.push(`upgrades « ${u.id} » : type d'effet inconnu « ${type} »`);
      if (type === "multBatiment") for (const id of Object.keys(v)) if (!ctx.batiments.has(id)) erreurs.push(`upgrades « ${u.id} » : bâtiment inconnu « ${id} »`);
      if (type === "palier" && !ctx.paliers.has(v)) erreurs.push(`upgrades « ${u.id} » : palier inconnu « ${v} »`);
    }
  }
  if (erreurs.length) {
    console.error("Erreurs dans data/ :\n- " + erreurs.join("\n- "));
    throw new Error(`${erreurs.length} erreur(s) dans les données, voir la console`);
  }
  return {
    tiers, buildings, upgrades, balance,
    batiment: (id) => buildings.find((b) => b.id === id),
    amelioration: (id) => upgrades.find((u) => u.id === id),
    palier: (id) => tiers.find((t) => t.id === id),
    indexPalier: (id) => tiers.findIndex((t) => t.id === id),
  };
}
