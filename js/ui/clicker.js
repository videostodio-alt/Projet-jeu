// La zone à toucher : gros produit, nombres flottants, petites feuilles qui volent.
import { argent } from "../engine/format.js";
import { bus } from "../engine/bus.js";

export function creerClicker(reg, eco, s) {
  const zone = document.getElementById("zone");
  const bouton = document.getElementById("produit");
  const img = bouton.querySelector("img");
  const nomPalier = document.getElementById("nom-palier");
  const fx = document.getElementById("fx");
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function majPalier() {
    const p = reg.palier(s.palier);
    img.src = p.sprite; nomPalier.textContent = `Palier ${reg.indexPalier(p.id) + 1} · ${p.nom}`;
  }

  function flottant(x, y, texte) {
    if (fx.childElementCount > 24) fx.firstElementChild.remove();
    const el = document.createElement("span");
    el.className = "flottant"; el.textContent = texte;
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px");
    el.addEventListener("animationend", () => el.remove());
    fx.append(el);
  }
  function feuilles(x, y) {
    if (reduit) return;
    for (let i = 0; i < 3; i++) {
      const el = document.createElement("i");
      el.className = "feuille";
      el.style.left = x + "px"; el.style.top = y + "px";
      el.style.setProperty("--dx", (Math.random() * 120 - 60).toFixed(0) + "px");
      el.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
      el.addEventListener("animationend", () => el.remove());
      fx.append(el);
    }
  }

  bouton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const g = eco.toucher();
    const r = zone.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    flottant(x, y - 10, "+" + argent(g));
    feuilles(x, y);
    if (!reduit) bouton.animate([{ transform: "scale(.9)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 160 });
    navigator.vibrate?.(8);
  });
  bouton.addEventListener("keydown", (e) => {   // accessibilité clavier (PC)
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault(); const g = eco.toucher();
      const r = bouton.getBoundingClientRect(), z = zone.getBoundingClientRect();
      flottant(r.left - z.left + r.width / 2, r.top - z.top, "+" + argent(g));
    }
  });

  bus.on("palier", majPalier);
  majPalier();
  return { rendu() {} };
}
