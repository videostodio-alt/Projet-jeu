// Onglets du bas.
export function creerOnglets() {
  const boutons = [...document.querySelectorAll(".nav [data-onglet]")];
  function ouvrir(id) {
    for (const b of boutons) b.setAttribute("aria-selected", b.dataset.onglet === id);
    for (const p of document.querySelectorAll(".panneau")) p.hidden = p.id !== "p-" + id;
  }
  for (const b of boutons) b.addEventListener("click", () => ouvrir(b.dataset.onglet));
  ouvrir("equipe");
}
