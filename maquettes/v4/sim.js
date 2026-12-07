// MAQUETTE v4 — simulation de l'entreprise vivante, partagée par les deux styles.
// Le style de rendu est choisi par <html data-style="illustre|pixel"> ; les renderers sont dans render-*.js.
"use strict";
const W = 360, LH = 180, GROUND = 150;

// Les étages de l'entreprise, de haut en bas.
const LEVELS = [
  { id: "cueillette", nom: "Cueillette", travail: "cueilleur", role: "Cueilleurs", prix: 0, revenu: 0.6, coutEmb: 12 },
  { id: "tri", nom: "Tri des feuilles", travail: "trieuse", role: "Trieuses", prix: 110, revenu: 2.2, coutEmb: 110 },
  { id: "sechage", nom: "Séchoirs", travail: "secheur", role: "Sécheurs", prix: 1300, revenu: 9, coutEmb: 1300 },
  { id: "atelier", nom: "Atelier", travail: "artisan", role: "Artisans", prix: 14000, revenu: 40, coutEmb: 14000 },
  { id: "quai", nom: "Quai de chargement", travail: "chargeur", role: "Chargeurs", prix: 160000, revenu: 180, coutEmb: 160000 },
];
const ETAPES = {
  1: { argent: 18, ouverts: 1, travailleurs: [0, 0, 0, 0, 0], porteurs: [0, 0, 0, 0] },
  2: { argent: 2480, ouverts: 2, travailleurs: [3, 2, 0, 0, 0], porteurs: [1, 0, 0, 0] },
  3: { argent: 1.84e6, ouverts: 5, travailleurs: [6, 4, 3, 2, 3], porteurs: [2, 2, 1, 2] },
};

const S = { argent: 0, ouverts: 1, travailleurs: [], porteurs: [], choisi: 0, etape: 3 };
let ents = [], pops = [], camion = null, t0 = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];

// Points d'intérêt de chaque étage (coordonnées locales, y = sol).
const POI = {
  buissons: [70, 112, 154, 196, 238],
  caisseHaut: 292,
  table: [96, 128, 160, 192, 224, 256],
  sechoirs: [92, 150, 208, 266],
  atelierPorte: 104, machine: 238,
  pileQuai: 74, camionQuai: 250,
};
const cote = (i) => (i % 2 === 0 ? "droite" : "gauche");
function cheminPorteur(i) {
  const d = cote(i) === "droite";
  const xin = d ? 296 : 64, bord = d ? 336 : 24, alt = d ? 316 : 44;
  const y0 = i * LH + GROUND, y1 = (i + 1) * LH + GROUND;
  const pts = [[xin, y0], [bord, y0]];
  for (let k = 1; k < 4; k++) pts.push([k % 2 ? alt : bord, y0 + (k * LH) / 4]);
  pts.push([bord, y1], [xin, y1]);
  return pts;
}
const longueur = (pts) => pts.slice(1).reduce((t, p, k) => t + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0);
function surChemin(pts, d) {
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, Math.sign(b[0] - a[0])];
    d -= l;
  }
  const z = pts[pts.length - 1]; return [z[0], z[1], 0];
}

function nouveauTravailleur(niv, k) {
  const e = { niv, type: LEVELS[niv].travail, x: rnd(80, 260), y: niv * LH + GROUND, face: 1, anim: "idle", t: rnd(0, 5),
              etat: "choisir", minuteur: rnd(0, 1.5), porte: 0, couleur: k, id: Math.random() };
  if (e.type === "trieuse") { e.x = POI.table[k % POI.table.length]; e.anim = "work"; }
  return e;
}
function reconstruire() {
  ents = [{ niv: 0, type: "pablo", x: 180, y: GROUND, face: 1, anim: "idle", t: 0, etat: "choisir", minuteur: 0, porte: 0, couleur: 0, id: 0 }];
  for (let n = 0; n < S.ouverts; n++) for (let k = 0; k < S.travailleurs[n]; k++) ents.push(nouveauTravailleur(n, k));
  for (let i = 0; i < 4; i++) if (i + 1 < S.ouverts) for (let k = 0; k < S.porteurs[i]; k++) {
    const pts = cheminPorteur(i);
    ents.push({ type: "porteur", lien: i, pts, L: longueur(pts), d: rnd(0, longueur(pts)), sens: pick([1, -1]), x: 0, y: 0,
                face: 1, anim: "walk", t: rnd(0, 5), minuteur: 0, porte: 1, couleur: k, id: Math.random() });
  }
  camion = S.ouverts >= 5 ? { x: 430, etat: "arrive", minuteur: 0 } : null;
  if (window.Rendu) Rendu.decorChange();
}
function appliquerEtape(n) {
  const e = ETAPES[n]; S.etape = n;
  Object.assign(S, { argent: e.argent, ouverts: e.ouverts, travailleurs: [...e.travailleurs], porteurs: [...e.porteurs] });
  reconstruire(); majInterface();
}
const revenu = () => LEVELS.reduce((t, L, n) => t + (n < S.ouverts ? (S.travailleurs[n] + (n === 0 ? 1 : 0)) * L.revenu : 0), 0)
  + S.porteurs.reduce((a, b) => a + b, 0) * 0.5;

function marcher(e, cible, vit, dt) {
  const dx = cible - e.x;
  if (Math.abs(dx) < 1.5) { e.x = cible; return true; }
  e.face = Math.sign(dx); e.x += e.face * Math.min(Math.abs(dx), vit * dt); e.anim = e.porte ? "carry" : "walk";
  return false;
}
function pop(x, y, texte, couleur) { pops.push({ x, y, texte, t: 0, couleur }); }

function maj(dt) {
  S.argent += revenu() * dt;
  for (const e of ents) {
    e.t += dt; e.minuteur -= dt;
    if (e.type === "porteur") {
      if (e.minuteur > 0) { e.anim = "idle"; continue; }
      e.d += e.sens * 30 * dt;
      if (e.d >= e.L) { e.d = e.L; e.sens = -1; e.porte = 0; e.minuteur = 0.6; pop(...surChemin(e.pts, e.L).slice(0, 2), "+1 sac"); }
      if (e.d <= 0) { e.d = 0; e.sens = 1; e.porte = 1; e.minuteur = 0.8; }
      const [x, y, f] = surChemin(e.pts, e.d); e.x = x; e.y = y; if (f) e.face = f; e.anim = e.porte ? "carry" : "walk";
      continue;
    }
    const sol = e.niv * LH + GROUND; e.y = sol;
    switch (e.type) {
      case "pablo": case "cueilleur":
        if (e.etat === "choisir") { e.cible = pick(POI.buissons) + rnd(-6, 6); e.etat = "aller"; }
        else if (e.etat === "aller") { if (marcher(e, e.cible, 24, dt)) { e.etat = "cueillir"; e.minuteur = rnd(1.4, 2.4); e.anim = "pick"; } }
        else if (e.etat === "cueillir") { e.anim = "pick"; if (e.minuteur <= 0) { e.panier = (e.panier || 0) + 1; e.etat = e.panier >= 3 ? "deposer" : "choisir"; } }
        else if (e.etat === "deposer") { e.porte = 1; if (marcher(e, POI.caisseHaut - 14, 24, dt)) { e.porte = 0; e.panier = 0; e.etat = "pause"; e.minuteur = 0.6; e.anim = "idle"; pop(e.x, sol - 30, "+" + (e.type === "pablo" ? 2 : 1) + " $"); } }
        else if (e.etat === "pause" && e.minuteur <= 0) e.etat = "choisir";
        break;
      case "trieuse":
        e.anim = "work"; e.face = 1;
        if (e.minuteur <= 0) { e.minuteur = rnd(2.5, 4.5); if (Math.random() < .4) pop(e.x, sol - 34, "trié !"); }
        break;
      case "secheur":
        if (e.etat === "choisir") { e.cible = pick(POI.sechoirs); e.etat = "aller"; }
        else if (e.etat === "aller") { if (marcher(e, e.cible, 20, dt)) { e.etat = "retourner"; e.minuteur = rnd(1.5, 2.5); } }
        else if (e.etat === "retourner") { e.anim = "flip"; if (e.minuteur <= 0) e.etat = "choisir"; }
        break;
      case "artisan":
        if (e.etat === "choisir") { e.etat = "versMachine"; e.porte = 1; }
        else if (e.etat === "versMachine") { if (marcher(e, POI.machine - 18, 22, dt)) { e.porte = 0; e.etat = "travail"; e.minuteur = 2.2; } }
        else if (e.etat === "travail") { e.anim = "work"; e.face = 1; if (e.minuteur <= 0) { e.etat = "versPorte"; e.porte = 1; } }
        else if (e.etat === "versPorte") { if (marcher(e, POI.atelierPorte + 14, 22, dt)) { e.porte = 0; e.etat = "pause"; e.minuteur = 1; e.anim = "idle"; } }
        else if (e.etat === "pause" && e.minuteur <= 0) e.etat = "choisir";
        break;
      case "chargeur": {
        const pret = camion && camion.etat === "attend";
        if (!pret) { if (marcher(e, POI.pileQuai + 20 + e.couleur * 16, 26, dt)) { e.anim = "idle"; e.face = 1; e.porte = 0; } break; }
        if (e.etat !== "versCamion" && e.etat !== "retour") e.etat = "versCamion";
        if (e.etat === "versCamion") { e.porte = 1; if (marcher(e, POI.camionQuai - 30, 34, dt)) { e.porte = 0; e.etat = "retour"; camion.charge = (camion.charge || 0) + 1; } }
        else if (marcher(e, POI.pileQuai + 14, 34, dt)) e.etat = "versCamion";
        break;
      }
    }
  }
  if (camion) {
    camion.minuteur -= dt;
    if (camion.etat === "arrive") { camion.x -= 70 * dt; if (camion.x <= POI.camionQuai) { camion.x = POI.camionQuai; camion.etat = "attend"; camion.minuteur = 7; camion.charge = 0; } }
    else if (camion.etat === "attend" && camion.minuteur <= 0) camion.etat = "part";
    else if (camion.etat === "part") { camion.x -= 90 * dt; if (camion.x < -140) { camion.etat = "pause"; camion.minuteur = 2.5; const g = 5000 + (camion.charge || 0) * 1200; S.argent += g; pop(80, 4 * LH + 100, "+" + fmt(g) + " $", "or"); } }
    else if (camion.etat === "pause" && camion.minuteur <= 0) { camion.x = 430; camion.etat = "arrive"; }
  }
  for (const p of pops) p.t += dt;
  pops = pops.filter((p) => p.t < 1.4);
}

// ----- Interface (HUD + carte de l'étage choisi) -----
function fmt(n) {
  if (n < 1000) return n.toFixed(n < 10 && n % 1 ? 1 : 0).replace(".", ",");
  if (n < 1e6) return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const u = [" M", " Md", " Bn"], i = Math.min(2, Math.floor(Math.log10(n) / 3) - 2);
  return (n / 10 ** ((i + 2) * 3)).toFixed(2).replace(".", ",") + u[i];
}
const $ = (s) => document.querySelector(s);
function majInterface() {
  const n = S.choisi, L = LEVELS[n], ouvert = n < S.ouverts;
  $("#carte-nom").textContent = L.nom;
  $("#carte-niv").textContent = ouvert ? `Étage ${n + 1}` : "Fermé";
  $("#carte-stats").innerHTML = ouvert
    ? `${S.travailleurs[n] + (n === 0 ? 1 : 0)} ${L.role.toLowerCase()} · ${n < 4 && n + 1 < S.ouverts ? S.porteurs[n] + " porteur(s) vers le bas" : "—"} · <b>${fmt((S.travailleurs[n] + (n === 0 ? 1 : 0)) * L.revenu)} $/s</b>`
    : `Ouvrir cet étage pour embaucher des ${L.role.toLowerCase()}.`;
  const b1 = $("#btn-embaucher"), b2 = $("#btn-porteur");
  if (!ouvert) {
    const prochain = n === S.ouverts;
    b1.textContent = prochain ? `Ouvrir · ${fmt(L.prix)} $` : "Ouvre d'abord l'étage du dessus"; b1.disabled = !prochain || S.argent < L.prix;
    b2.hidden = true;
  } else {
    b1.textContent = `Embaucher · ${fmt(L.coutEmb * 1.15 ** S.travailleurs[n])} $`; b1.disabled = S.argent < L.coutEmb * 1.15 ** S.travailleurs[n] || S.travailleurs[n] >= 8;
    b2.hidden = !(n < 4 && n + 1 < S.ouverts);
    b2.textContent = `+ Porteur · ${fmt(50 * 3 ** n * 1.2 ** S.porteurs[n])} $`; b2.disabled = S.porteurs[n] >= 4 || S.argent < 50 * 3 ** n * 1.2 ** S.porteurs[n];
  }
  for (const c of document.querySelectorAll("[data-etape]")) c.setAttribute("aria-pressed", +c.dataset.etape === S.etape);
}
function majHud() { $("#argent").textContent = fmt(S.argent) + " $"; $("#revenu").textContent = "+" + fmt(revenu()) + " $/s"; }

function demarrer() {
  const scene = $("#scene");
  for (const c of document.querySelectorAll("[data-etape]")) c.addEventListener("click", () => appliquerEtape(+c.dataset.etape));
  $("#btn-embaucher").addEventListener("click", () => {
    const n = S.choisi, L = LEVELS[n];
    const prix = n >= S.ouverts ? L.prix : L.coutEmb * 1.15 ** S.travailleurs[n];
    if (S.argent < prix || n > S.ouverts || (n < S.ouverts && S.travailleurs[n] >= 8)) return; // pas assez d'argent
    if (n >= S.ouverts) { S.argent -= L.prix; S.ouverts++; S.travailleurs[n] = 1; reconstruire(); pop(180, n * LH + 90, "Étage ouvert !", "or"); }
    else { S.argent -= L.coutEmb * 1.15 ** S.travailleurs[n]; S.travailleurs[n]++; const e = nouveauTravailleur(n, S.travailleurs[n] - 1); e.x = cote(n - 1) === "droite" ? 300 : 60; ents.push(e); pop(e.x, n * LH + 110, "Bienvenue !", "or"); }
    majInterface();
  });
  $("#btn-porteur").addEventListener("click", () => {
    const n = S.choisi, prix = 50 * 3 ** n * 1.2 ** S.porteurs[n];
    if (S.argent < prix || S.porteurs[n] >= 4) return;
    S.argent -= prix; S.porteurs[n]++; reconstruire(); majInterface();
  });
  scene.addEventListener("pointerdown", (ev) => {
    const r = scene.getBoundingClientRect();
    const wx = ((ev.clientX - r.left) / r.width) * W, wy = ((ev.clientY - r.top) / r.height) * (LH * 5);
    S.choisi = Math.max(0, Math.min(4, Math.floor(wy / LH)));
    if (S.choisi === 0) { S.argent += 1; pop(wx, wy - 6, "+1 $"); }
    majInterface();
  });
  appliquerEtape(3);
  let dernier = performance.now(), iu = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - dernier) / 1000); dernier = t;
    maj(dt); Rendu.dessiner(t / 1000);
    if ((iu += dt) > 0.2) { iu = 0; majHud(); majInterface(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
