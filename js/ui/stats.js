// Onglet Stats : chiffres de la partie + réinitialisation (double toucher, pas de confirm()).
import { argent, nombre } from "../engine/format.js";
export function creerStats(eco, s, { reinitialiser }) {
  const el = document.getElementById("stats");
  const btn = document.getElementById("reset");
  let arme = null;
  btn.addEventListener("click", () => {
    if (arme) { clearTimeout(arme); reinitialiser(); return; }
    btn.textContent = "Sûr ? Toucher encore pour tout effacer";
    btn.classList.add("danger");
    arme = setTimeout(() => { arme = null; btn.textContent = "Recommencer une partie"; btn.classList.remove("danger"); }, 3000);
  });
  return {
    rendu() {
      const duree = Math.floor((Date.now() - s.debutPartie) / 60000);
      const employes = Object.values(s.batiments).reduce((a, b) => a + b, 0);
      el.innerHTML = [
        ["Argent gagné au total", argent(s.totalGagne)],
        ["Gagné en touchant", argent(s.gainsClics)],
        ["Touchers", nombre(s.clics)],
        ["Employés et installations", nombre(employes)],
        ["Améliorations", nombre(s.ameliorations.length)],
        ["Temps de jeu", duree < 60 ? `${duree} min` : `${Math.floor(duree / 60)} h ${duree % 60} min`],
      ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
    },
  };
}
