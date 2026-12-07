// Listes Équipe (bâtiments) et Améliorations, générées à partir des données.
// On reconstruit le HTML seulement quand la liste change ; sinon on met à jour les états.
import { argent, parSeconde, nombre } from "../engine/format.js";

const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function creerBoutique(reg, eco, s) {
  const listeB = document.getElementById("liste-equipe");
  const listeA = document.getElementById("liste-amelio");
  const pastille = document.getElementById("pastille-amelio");
  let cleB = "", cleA = "";

  function renduEquipe() {
    const visibles = reg.buildings.filter((b, i) => eco.batimentVisible(b, i));
    const suivant = reg.buildings.find((b, i) => !eco.batimentVisible(b, i));
    const cle = visibles.map((b) => b.id + s.batiments[b.id]).join() + (suivant?.id ?? "");
    if (cle !== cleB) {
      cleB = cle;
      listeB.innerHTML = visibles.map((b) => `
        <button class="carte" data-batiment="${b.id}">
          <img src="${b.icone}" alt="">
          <span class="infos"><b>${echapper(b.nom)}</b><small>${echapper(b.desc)}</small>
            <small class="prod"></small></span>
          <span class="droite"><span class="nb">${s.batiments[b.id]}</span><span class="prix"></span></span>
        </button>`).join("")
        + (suivant ? `<div class="carte mystere"><span class="q">?</span><span class="infos"><b>???</b><small>Gagne encore un peu…</small></span></div>` : "");
    }
    for (const el of listeB.querySelectorAll("[data-batiment]")) {
      const b = reg.batiment(el.dataset.batiment), c = eco.cout(b);
      el.querySelector(".prix").textContent = argent(c);
      el.querySelector(".prod").textContent = s.batiments[b.id]
        ? `${parSeconde(eco.revenuBatiment(b))} au total` : `+${parSeconde(eco.revenuUnitaire(b))} chacun`;
      el.classList.toggle("trop-cher", s.argent < c);
    }
  }

  function renduAmelio() {
    const dispo = reg.upgrades.filter(eco.ameliorationDisponible).sort((a, b) => a.cout - b.cout);
    const cle = dispo.map((u) => u.id).join();
    if (cle !== cleA) {
      cleA = cle;
      listeA.innerHTML = dispo.length ? dispo.map((u) => `
        <button class="carte" data-amelio="${u.id}">
          <img src="${u.icone}" alt="">
          <span class="infos"><b>${echapper(u.nom)}</b><small>${echapper(u.desc)}</small></span>
          <span class="droite"><span class="prix">${argent(u.cout)}</span></span>
        </button>`).join("")
        : `<p class="vide">Rien pour l'instant. Continue à cueillir, quelqu'un aura bien une idée.</p>`;
    }
    let abordables = 0;
    for (const el of listeA.querySelectorAll("[data-amelio]")) {
      const ok = s.argent >= reg.amelioration(el.dataset.amelio).cout;
      el.classList.toggle("trop-cher", !ok); if (ok) abordables++;
    }
    pastille.textContent = abordables ? nombre(abordables) : "";
    pastille.hidden = !abordables;
  }

  listeB.addEventListener("click", (e) => {
    const el = e.target.closest("[data-batiment]");
    if (el && eco.acheterBatiment(el.dataset.batiment)) { renduEquipe(); el.animate?.([{ transform: "scale(.97)" }, { transform: "none" }], { duration: 120 }); }
  });
  listeA.addEventListener("click", (e) => {
    const el = e.target.closest("[data-amelio]");
    if (el && eco.acheterAmelioration(el.dataset.amelio)) renduAmelio();
  });

  return { rendu() { renduEquipe(); renduAmelio(); } };
}
