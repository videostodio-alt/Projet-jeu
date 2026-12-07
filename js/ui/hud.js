import { argent, parSeconde } from "../engine/format.js";
export function creerHud(eco, s) {
  const elArgent = document.getElementById("argent"), elRevenu = document.getElementById("revenu");
  return {
    rendu() {
      elArgent.textContent = argent(s.argent);
      elRevenu.textContent = parSeconde(eco.revenuParSeconde());
    },
  };
}
