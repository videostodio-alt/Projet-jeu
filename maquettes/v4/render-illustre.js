// MAQUETTE v4 — rendu « illustré » : formes vectorielles lisses, dégradés doux, ombres.
"use strict";
const Rendu = (() => {
  const cv = document.getElementById("scene"), ctx = cv.getContext("2d");
  let s = 1, dpr = 1, fond = null;
  const H = LH * 5;
  const C = {
    ciel1: "#7cc8ee", ciel2: "#ffe3b3", soleil: "#fff4c8", mont1: "#9fb3d9", mont2: "#7f97c6",
    herbe: "#7cc46a", herbeClair: "#a5dc7c", herbeFonce: "#4f9a4e", terre: "#c98a52", terre2: "#a96b3c", terre3: "#7c4b28",
    bois: "#b47a44", bois2: "#8a5a30", tole: "#c3ccd4", tole2: "#97a3ad", ombre: "rgba(40,25,10,.18)",
  };
  const P = { peau: ["#e0a57a", "#c98a5e", "#a8704a", "#8a5a3a"], tee: ["#e8574a", "#3f8fd2", "#f2b23a", "#58b26a", "#9b6bd1", "#f07aa6", "#2fb7b0", "#ef8a3a"] };

  function taille() {
    const w = cv.parentElement.clientWidth; dpr = Math.min(2, devicePixelRatio || 1);
    s = w / W; cv.style.width = w + "px"; cv.style.height = w * (H / W) + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * (H / W) * dpr);
    fond = null;
  }
  addEventListener("resize", taille);

  // ---------- primitives ----------
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const circ = (c, x, y, r, col) => ell(c, x, y, r, r, col);
  function nuage(c, x, y, k) { c.fillStyle = "rgba(255,255,255,.85)"; for (const [dx, dy, r] of [[0, 0, 10], [12, -5, 12], [25, 0, 9], [12, 4, 10]]) { c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, 7); c.fill(); } }
  function arbre(c, x, y, k, f1 = "#4f9a4e", f2 = "#6fbf5f") {
    c.fillStyle = C.bois2; rr(c, x - 2.5 * k, y - 18 * k, 5 * k, 18 * k, 2); c.fill();
    for (const [dx, dy, r, col] of [[0, -30, 15, f1], [-10, -22, 11, f1], [10, -22, 11, f1], [-3, -33, 10, f2], [6, -27, 7, f2]]) circ(c, x + dx * k, y + dy * k, r * k, col);
  }
  function buisson(c, x, y) {
    ell(c, x, y + 1, 18, 4, C.ombre);
    for (const [dx, dy, r, col] of [[-10, -8, 9, "#3f8a45"], [10, -8, 9, "#3f8a45"], [0, -13, 11, "#4fa652"], [-5, -16, 6, "#6cc063"], [7, -15, 5, "#6cc063"]]) circ(c, x + dx, y + dy, r, col);
    for (const [dx, dy] of [[-8, -10], [4, -6], [9, -14], [-2, -18]]) circ(c, x + dx, y + dy, 1.8, "#e0453a");
  }
  function sol(c, y0, hautVert = true) {
    // coupe du terrain : surface herbeuse puis couches de terre (on voit la tranche de la terrasse)
    const g = c.createLinearGradient(0, y0 + GROUND, 0, y0 + LH);
    g.addColorStop(0, C.terre); g.addColorStop(.5, C.terre2); g.addColorStop(1, C.terre3);
    c.fillStyle = g; c.fillRect(0, y0 + GROUND, W, LH - GROUND);
    c.fillStyle = "rgba(255,255,255,.08)"; for (let k = 0; k < 3; k++) c.fillRect(0, y0 + GROUND + 10 + k * 7, W, 1.5);
    for (let k = 0; k < 14; k++) ell(c, (k * 53) % W + 8, y0 + GROUND + 12 + (k * 7) % 14, 3 + (k % 3), 2, "rgba(0,0,0,.12)");
    c.fillStyle = C.herbe; rr(c, -4, y0 + GROUND - 3, W + 8, 9, 4); c.fill();
    c.fillStyle = C.herbeClair; c.fillRect(0, y0 + GROUND - 3, W, 2);
  }
  function fondTerrasse(c, y0, teinte) {
    const g = c.createLinearGradient(0, y0, 0, y0 + GROUND);
    g.addColorStop(0, teinte[0]); g.addColorStop(1, teinte[1]);
    c.fillStyle = g; c.fillRect(0, y0, W, GROUND);
    // lisière de forêt au fond : une rangée de feuillages, plus sombre en haut (la pente monte)
    for (let k = 0; k < 16; k++) { const x = k * 24 + (k % 3) * 5, r = 16 + (k * 7) % 9; circ(c, x, y0 + 26 + (k % 2) * 8, r, "rgba(30,80,40,.28)"); }
    for (let k = 0; k < 12; k++) { const x = 12 + k * 31 + (k % 2) * 9, r = 11 + (k * 5) % 6; circ(c, x, y0 + 44 + (k % 3) * 5, r, "rgba(60,120,60,.22)"); }
  }
  function escalier(c, i) {
    const pts = cheminPorteur(i);
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = "#8a5a30"; c.lineWidth = 15; c.beginPath(); pts.slice(1, -1).forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = "#d9a86c"; c.lineWidth = 11; c.stroke();
    c.strokeStyle = "rgba(120,70,30,.35)"; c.lineWidth = 1.2; c.setLineDash([2, 4]); c.stroke(); c.setLineDash([]);
  }
  function enseigne(c, x, y, texte) {
    c.font = "700 9px Fredoka, sans-serif"; const w = c.measureText(texte).width + 14;
    c.fillStyle = C.bois2; c.fillRect(x - 1, y, 2, 16);
    c.fillStyle = "#fff6e4"; rr(c, x - w / 2, y - 12, w, 15, 5); c.fill();
    c.strokeStyle = C.bois2; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = "#5a3a1e"; c.textAlign = "center"; c.fillText(texte, x, y - 1.5);
  }

  // ---------- décor fixe ----------
  function dessinerFond() {
    fond = document.createElement("canvas"); fond.width = cv.width; fond.height = cv.height;
    const c = fond.getContext("2d"); c.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
    // Étage 0 : ciel, montagnes, collines
    let g = c.createLinearGradient(0, 0, 0, GROUND); g.addColorStop(0, C.ciel1); g.addColorStop(1, C.ciel2);
    c.fillStyle = g; c.fillRect(0, 0, W, GROUND);
    circ(c, 300, 38, 22, "rgba(255,240,190,.5)"); circ(c, 300, 38, 15, C.soleil);
    nuage(c, 40, 30, 1); nuage(c, 190, 22, .8);
    c.fillStyle = C.mont1; c.beginPath(); c.moveTo(0, 110); c.lineTo(70, 58); c.lineTo(130, 96); c.lineTo(200, 50); c.lineTo(280, 100); c.lineTo(360, 70); c.lineTo(360, 150); c.lineTo(0, 150); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(200, 50); c.lineTo(214, 60); c.lineTo(204, 62); c.lineTo(196, 58); c.lineTo(186, 60); c.fill();
    c.fillStyle = "#8cc77a"; c.beginPath(); c.moveTo(0, 125); c.bezierCurveTo(90, 95, 160, 120, 230, 105); c.bezierCurveTo(290, 95, 330, 110, 360, 104); c.lineTo(360, 150); c.lineTo(0, 150); c.fill();
    arbre(c, 26, GROUND, 1.1); arbre(c, 330, GROUND - 2, .9);
    for (const x of POI.buissons) buisson(c, x, GROUND);
    // caisse de dépôt en haut de l'escalier
    for (const [dx, dy] of [[0, 0], [12, 0], [6, -10]]) { c.fillStyle = C.bois; rr(c, POI.caisseHaut - 6 + dx, GROUND - 10 + dy, 11, 10, 1.5); c.fill(); c.strokeStyle = C.bois2; c.lineWidth = 1; c.stroke(); }
    sol(c, 0);
    enseigne(c, 52, 22, "Cueillette");

    const teintes = [["#9ed38a", "#6fb466"], ["#86c27a", "#5aa35a"], ["#7ab26f", "#4f9450"], ["#6ea567", "#478a4a"]];
    for (let n = 1; n < 5; n++) {
      const y0 = n * LH; fondTerrasse(c, y0, teintes[n - 1]);
      c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(0, y0, W, 6); // ombre de la terrasse du dessus
      if (n === 1) { // hangar de tri
        c.fillStyle = C.bois2; for (const x of [80, 280]) c.fillRect(x, y0 + 62, 5, GROUND - 62);
        g = c.createLinearGradient(0, y0 + 48, 0, y0 + 66); g.addColorStop(0, C.tole); g.addColorStop(1, C.tole2);
        c.fillStyle = g; c.beginPath(); c.moveTo(66, y0 + 66); c.lineTo(84, y0 + 44); c.lineTo(276, y0 + 44); c.lineTo(296, y0 + 66); c.fill();
        c.strokeStyle = "rgba(0,0,0,.12)"; c.lineWidth = 1; for (let x = 74; x < 292; x += 7) { c.beginPath(); c.moveTo(x, y0 + 66); c.lineTo(x + 8, y0 + 46); c.stroke(); }
        // tas de feuilles
        for (const [x, r] of [[110, 12], [245, 10]]) { ell(c, x, y0 + GROUND - 2, r + 2, 3, C.ombre); ell(c, x, y0 + GROUND - 6, r, 7, "#5cae4c"); ell(c, x - 3, y0 + GROUND - 9, r * .6, 4, "#7cc85e"); }
        enseigne(c, 180, y0 + 30, "Tri des feuilles");
      }
      if (n === 2) { // séchoirs
        for (const x of POI.sechoirs) {
          c.fillStyle = C.bois2; c.fillRect(x - 20, y0 + 92, 3, GROUND - 92); c.fillRect(x + 17, y0 + 92, 3, GROUND - 92);
          for (let r = 0; r < 4; r++) {
            const yy = y0 + 96 + r * 12; c.fillStyle = C.bois; c.fillRect(x - 20, yy, 40, 2.2);
            for (let k = 0; k < 7; k++) ell(c, x - 16 + k * 5.4, yy + 4, 2.2, 3.4, r % 2 ? "#6fae4a" : "#8cbf52");
          }
        }
        enseigne(c, 180, y0 + 30, "Séchoirs");
      }
      if (n === 3) { // atelier
        c.fillStyle = "#e6c79a"; rr(c, 60, y0 + 70, 110, GROUND - 70, 3); c.fill();
        c.fillStyle = "#d2ad7c"; c.fillRect(140, y0 + 70, 30, GROUND - 70);
        c.fillStyle = "#b9533b"; c.beginPath(); c.moveTo(52, y0 + 74); c.lineTo(115, y0 + 42); c.lineTo(178, y0 + 74); c.fill();
        c.fillStyle = "#8f8f96"; c.fillRect(146, y0 + 36, 10, 26);
        c.fillStyle = "#6b4426"; rr(c, POI.atelierPorte - 9, y0 + 108, 18, GROUND - 108, [6, 6, 0, 0]); c.fill();
        c.fillStyle = "#ffd98a"; rr(c, 72, y0 + 88, 16, 12, 2); c.fill();
        // établi de la machine (la roue est animée)
        c.fillStyle = C.bois2; c.fillRect(POI.machine - 22, y0 + 128, 44, 6); c.fillRect(POI.machine - 20, y0 + 134, 4, 16); c.fillRect(POI.machine + 16, y0 + 134, 4, 16);
        enseigne(c, 250, y0 + 30, "Atelier");
      }
      if (n === 4) { // quai
        c.fillStyle = "#c9b79a"; c.fillRect(0, y0 + GROUND - 2, W, 4);
        c.fillStyle = "#9a8d7a"; rr(c, 20, y0 + 120, 90, 30, 3); c.fill();
        for (const [x, y] of [[34, 108], [50, 108], [42, 96], [66, 108], [82, 108], [74, 96]]) { c.fillStyle = C.bois; rr(c, x, y0 + y, 14, 12, 2); c.fill(); c.strokeStyle = C.bois2; c.lineWidth = 1; c.stroke(); }
        // panneau drôle
        c.fillStyle = C.bois2; c.fillRect(300, y0 + 92, 3, 58);
        c.fillStyle = "#f2c84b"; rr(c, 270, y0 + 74, 64, 24, 4); c.fill();
        c.fillStyle = "#5a3a1e"; c.font = "700 7.5px Fredoka, sans-serif"; c.textAlign = "center";
        c.fillText("EXPORT", 302, y0 + 84); c.fillText("DE BANANES", 302, y0 + 93);
        enseigne(c, 180, y0 + 30, "Quai de chargement");
      }
      sol(c, y0);
    }
    for (let i = 0; i < 4; i++) escalier(c, i);
    // étages fermés : voile + cadenas
    for (let n = S.ouverts; n < 5; n++) {
      const y0 = n * LH;
      c.fillStyle = "rgba(40,30,20,.62)"; c.fillRect(0, y0, W, LH);
      c.fillStyle = "#fff6e4"; rr(c, 110, y0 + 62, 140, 52, 10); c.fill();
      c.fillStyle = "#5a3a1e"; c.textAlign = "center";
      c.font = "700 12px Fredoka, sans-serif"; c.fillText("🔒 " + LEVELS[n].nom, 180, y0 + 84);
      c.font = "600 10px Fredoka, sans-serif"; c.fillText(n === S.ouverts ? "Toucher pour ouvrir · " + fmt(LEVELS[n].prix) + " $" : "Bientôt…", 180, y0 + 101);
    }
  }

  // ---------- personnages ----------
  function perso(c, e) {
    const x = e.x, y = e.y, f = e.face || 1, ph = e.t * 9;
    const peau = P.peau[(e.couleur + (e.type === "trieuse" ? 1 : 0)) % 4], tee = e.type === "pablo" ? "#f3efe4" : P.tee[(e.couleur * 3 + e.type.length) % P.tee.length];
    const marche = e.anim === "walk" || e.anim === "carry";
    ell(c, x, y + 1, 8, 2.4, C.ombre);
    // jambes
    const j = marche ? Math.sin(ph) * 3.2 : 0;
    c.strokeStyle = e.type === "trieuse" ? "#3a3f5c" : "#3d4f7a"; c.lineWidth = 3.2; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 2, y - 9); c.lineTo(x - 2 + j, y - 1); c.moveTo(x + 2, y - 9); c.lineTo(x + 2 - j, y - 1); c.stroke();
    c.fillStyle = "#4a3020"; ell(c, x - 2 + j + f, y - .5, 2.2, 1.2, "#4a3020"); ell(c, x + 2 - j + f, y - .5, 2.2, 1.2, "#4a3020");
    // corps
    const bob = marche ? Math.abs(Math.sin(ph)) * 1 : 0, pick = e.anim === "pick" ? 3 + Math.sin(e.t * 6) : 0;
    const yb = y - bob;
    if (e.type === "trieuse") { c.fillStyle = "#c8503a"; c.beginPath(); c.moveTo(x - 6, yb - 6); c.lineTo(x + 6, yb - 6); c.lineTo(x + 4, yb - 14); c.lineTo(x - 4, yb - 14); c.fill(); }
    c.fillStyle = tee; rr(c, x - 5, yb - 20 + pick * .5, 10, 12, 4); c.fill();
    c.fillStyle = "rgba(0,0,0,.12)"; rr(c, x + 1, yb - 20 + pick * .5, 4, 12, [0, 4, 4, 0]); c.fill();
    if (e.type === "pablo") { c.fillStyle = "#d6372e"; c.fillRect(x - 4, yb - 20, 8, 2.5); }
    // bras
    c.strokeStyle = peau; c.lineWidth = 2.6;
    const ep = [x - 4.5 * f, yb - 18 + pick * .5], ep2 = [x + 4.5 * f, yb - 18 + pick * .5];
    c.beginPath();
    if (e.porte) { c.moveTo(...ep); c.lineTo(x - 4 * f, yb - 29); c.moveTo(...ep2); c.lineTo(x + 4 * f, yb - 29); }
    else if (e.anim === "pick") { const k = Math.sin(e.t * 7) * 2; c.moveTo(...ep2); c.lineTo(x + 9 * f, yb - 8 + k); c.moveTo(...ep); c.lineTo(x - 2 * f, yb - 10); }
    else if (e.anim === "work") { const k = Math.sin(e.t * 8) * 2.5; c.moveTo(...ep2); c.lineTo(x + 10 * f, yb - 14 + k); c.moveTo(...ep); c.lineTo(x + 8 * f, yb - 13 - k); }
    else if (e.anim === "flip") { const k = Math.sin(e.t * 5) * 4; c.moveTo(...ep2); c.lineTo(x + 7 * f, yb - 25 + k); c.moveTo(...ep); c.lineTo(x + 3 * f, yb - 25 - k); }
    else { const k = marche ? Math.sin(ph) * 3 : 0; c.moveTo(...ep2); c.lineTo(x + 5 * f - k, yb - 9); c.moveTo(...ep); c.lineTo(x - 5 * f + k, yb - 9); }
    c.stroke();
    // tête
    const hy = yb - 25 + pick;
    circ(c, x, hy, 5, peau);
    circ(c, x + 2.4 * f, hy - .3, .8, "#2a1a10");
    c.fillStyle = "rgba(220,90,80,.35)"; circ(c, x + 1.5 * f, hy + 2, 1.2, "rgba(220,90,80,.35)");
    // coiffes
    if (e.type === "pablo") { c.fillStyle = "#2a1a10"; c.beginPath(); c.arc(x, hy - 1, 5.2, Math.PI, 0); c.fill(); }
    else if (e.type === "trieuse") { c.fillStyle = "#d6372e"; c.beginPath(); c.arc(x, hy - .5, 5.6, Math.PI * .95, Math.PI * 2.05); c.fill(); circ(c, x - 5 * f, hy + 1, 1.8, "#d6372e"); }
    else if (e.type === "artisan" || e.type === "chargeur") { c.fillStyle = e.type === "artisan" ? "#f2b23a" : "#3f8fd2"; c.beginPath(); c.arc(x, hy - 1.5, 5.2, Math.PI, 0); c.fill(); c.fillRect(x - (f < 0 ? 8 : -3), hy - 2, 5, 1.6); }
    else { // chapeau de paille (cueilleurs, porteurs, sécheurs)
      ell(c, x, hy - 3.2, 9, 2.2, "#e8c97a"); ell(c, x, hy - 5.5, 4.6, 3.2, "#efd590");
      c.fillStyle = "#5a3a1e"; c.fillRect(x - 4.6, hy - 4.4, 9.2, 1.2);
    }
    // charges
    if (e.porte) {
      if (e.type === "porteur" || e.type === "cueilleur" || e.type === "pablo") { ell(c, x, hy - 9, 8, 5, "#e2cfa2"); ell(c, x - 2, hy - 11, 4, 2, "#f0e2bf"); c.fillStyle = "#9a7a48"; c.fillRect(x - 1, hy - 14.5, 2, 3); circ(c, x + 3, hy - 13, 1.6, "#6cc063"); }
      else { c.fillStyle = C.bois; rr(c, x - 7, hy - 16, 14, 10, 1.5); c.fill(); c.strokeStyle = C.bois2; c.lineWidth = 1; c.stroke(); }
    }
    if ((e.type === "cueilleur" || e.type === "pablo") && !e.porte) { // panier à la hanche
      c.fillStyle = "#c48a4a"; rr(c, x - 9 * f - 3, yb - 12, 7, 6, 2); c.fill();
      for (let k = 0; k < (e.panier || 0); k++) circ(c, x - 9 * f - 1 + k * 1.5, yb - 12.5, 1.6, "#6cc063");
    }
  }

  function camionDessin(c, x, y) {
    ell(c, x, y + 1, 40, 4, C.ombre);
    c.fillStyle = "#e8574a"; rr(c, x - 36, y - 34, 50, 28, 4); c.fill();
    c.fillStyle = "#c9443a"; c.fillRect(x - 36, y - 12, 50, 6);
    c.fillStyle = "#f6efe2"; rr(c, x + 14, y - 26, 24, 20, [6, 8, 2, 2]); c.fill();
    c.fillStyle = "#8fd0f0"; rr(c, x + 20, y - 23, 13, 9, 3); c.fill();
    c.fillStyle = "#fff"; c.font = "700 7px Fredoka, sans-serif"; c.textAlign = "center"; c.fillText("BANANES", x - 11, y - 18);
    for (const wx of [x - 24, x + 26]) { circ(c, wx, y - 4, 6, "#2d2d33"); circ(c, wx, y - 4, 2.6, "#c3ccd4"); }
  }

  let roue = 0;
  function dessiner(t) {
    if (!fond) dessinerFond();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fond, 0, 0);
    ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
    // éléments animés du décor
    if (S.ouverts > 3) {
      const y0 = 3 * LH; roue += 0.04;
      ctx.save(); ctx.translate(POI.machine, y0 + 116); ctx.rotate(roue);
      ctx.strokeStyle = "#5a5a62"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.stroke();
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12 * Math.cos(k), 12 * Math.sin(k)); ctx.stroke(); }
      ctx.restore();
      for (let k = 0; k < 5; k++) { const p = (t * .35 + k / 5) % 1; circ(ctx, 151 + Math.sin(p * 6 + k) * 4, y0 + 34 - p * 34, 4 + p * 6, `rgba(230,230,235,${.55 * (1 - p)})`); }
    }
    if (camion) camionDessin(ctx, camion.x, 4 * LH + GROUND);
    if (S.ouverts > 1) { // table de tri devant les trieuses (dessinée après pour passer devant)
      for (const e of [...ents].filter((e) => e.type !== "trieuse").sort((a, b) => a.y - b.y)) if (e.y < LH * 1.5 || e.y > LH * 2) perso(ctx, e);
      for (const e of ents.filter((e) => e.type === "trieuse")) perso(ctx, e);
      const y0 = LH; ctx.fillStyle = "#c48a4a"; rr(ctx, 84, y0 + 137, 192, 6, 2); ctx.fill();
      ctx.fillStyle = C.bois2; ctx.fillRect(90, y0 + 143, 4, 7); ctx.fillRect(266, y0 + 143, 4, 7);
      for (let k = 0; k < 10; k++) ell(ctx, 98 + k * 18, y0 + 136, 4, 2, k % 2 ? "#6fbf52" : "#8ccf62");
      for (const e of ents.filter((e) => e.type !== "trieuse" && e.y >= LH * 1.5 && e.y <= LH * 2)) perso(ctx, e);
    } else for (const e of [...ents].sort((a, b) => a.y - b.y)) perso(ctx, e);
    // bulles de gain
    ctx.textAlign = "center";
    for (const p of pops) {
      const a = Math.min(1, 2 * (1.4 - p.t)), y = p.y - p.t * 22;
      ctx.globalAlpha = a; ctx.font = `700 ${p.couleur ? 13 : 10}px Fredoka, sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(60,35,15,.8)"; ctx.strokeText(p.texte, p.x, y);
      ctx.fillStyle = p.couleur ? "#ffd34a" : "#fff"; ctx.fillText(p.texte, p.x, y);
    }
    ctx.globalAlpha = 1;
  }
  taille();
  return { dessiner, decorChange: () => (fond = null) };
})();
