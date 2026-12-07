// MAQUETTE v4 — rendu « pixel art » : résolution interne 240×600, agrandie sans lissage.
"use strict";
const Rendu = (() => {
  const K = 2 / 3, PW = 240, PH = 600, PL = LH * K, PG = Math.round(GROUND * K);
  const cv = document.getElementById("scene"), ctx = cv.getContext("2d");
  cv.width = PW; cv.height = PH;
  function taille() { const w = cv.parentElement.clientWidth; cv.style.width = w + "px"; cv.style.height = w * (PH / PW) + "px"; }
  addEventListener("resize", () => { taille(); tailleCalque(); });
  let fond = null, graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const X = (x) => Math.round(x * K), Y = (y) => Math.round(y * K);

  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const tram = (x, y, t) => t * 16 > BAYER[y & 3][x & 3] + .5;
  function px(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  function r(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function disque(c, cx, cy, rad, col, ombre, lumiere) {
    for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) {
      const d = Math.hypot(i, j); if (d > rad + .3) continue;
      let k = col; if (ombre && i + j > rad * .45) k = ombre; if (lumiere && i + j < -rad * .6 && d < rad - 1) k = lumiere;
      px(c, cx + i, cy + j, k);
    }
  }
  function degrade(c, y0, y1, cols) {
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / (y1 - y0)) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(t)), f = t - i;
      for (let x = 0; x < PW; x++) px(c, x, y, tram(x, y, f) ? cols[i + 1] : cols[i]);
    }
  }
  // Les textes ne sont pas dessinés dans le pixel art (illisibles en si petit) :
  // on les note ici et on les dessine nets sur un calque haute résolution posé par-dessus.
  const calque = document.createElement("canvas"), cctx = calque.getContext("2d");
  calque.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;image-rendering:auto";
  const boite = document.createElement("div"); boite.style.position = "relative";
  cv.before(boite); boite.append(cv, calque);   // le calque suit exactement la scène
  let fixes = [], mobiles = [];
  function texteNet(c, s, x, y, col, taille = 8, contour = null) {
    (c === ctx ? mobiles : fixes).push({ s, x, y, col, taille, contour });
  }
  function texte(c, s, x, y, col, taille = 8, contour = "#24160e") {
    texteNet(c, s, x, y, col, taille, contour);
  }

  // ---------- décor ----------
  function arbre(c, x, y, h, rad) {
    r(c, x - 1, y - h, 3, h, "#5a3a22"); px(c, x + 1, y - h + 2, "#7a5232");
    disque(c, x, y - h - rad + 3, rad, "#3f7f3a", "#2e6130", "#5aa046");
    disque(c, x - rad + 2, y - h + 1, rad - 2, "#3f7f3a", "#2e6130", "#5aa046");
    disque(c, x + rad - 2, y - h + 1, rad - 2, "#3f7f3a", "#2e6130", "#5aa046");
  }
  function buisson(c, x, y) {
    r(c, x - 9, y, 18, 1, "#2a4a1c");
    disque(c, x - 5, y - 4, 4, "#3f8a3a", "#2e6a2c", "#5aa84a"); disque(c, x + 5, y - 4, 4, "#3f8a3a", "#2e6a2c", "#5aa84a");
    disque(c, x, y - 7, 5, "#4a9a42", "#357a32", "#6cc058");
    for (const [i, j] of [[-4, -6], [3, -3], [5, -8], [-1, -10]]) { px(c, x + i, y + j, "#d8402e"); px(c, x + i + 1, y + j, "#f0704a"); }
  }
  function sol(c, y0) {
    const g = y0 + PG;
    for (let y = g; y < y0 + PL; y++) for (let x = 0; x < PW; x++) {
      const t = (y - g) / (PL - PG);
      let col = t < .35 ? "#b07440" : t < .7 ? "#94603a" : "#734828";
      if (tram(x, y, ((t * 3) % 1) * .5)) col = t < .35 ? "#94603a" : t < .7 ? "#734828" : "#5a361c";
      px(c, x, y, col);
    }
    for (let k = 0; k < 22; k++) { const x = Math.floor(alea() * PW), y = g + 5 + Math.floor(alea() * (PL - PG - 6)); r(c, x, y, 3, 2, "#8a7a68"); px(c, x, y, "#a8987e"); }
    r(c, 0, g - 2, PW, 3, "#5aa046"); r(c, 0, g - 2, PW, 1, "#86c85e"); r(c, 0, g + 1, PW, 1, "#3e6a2a");
    for (let x = 0; x < PW; x += 2 + Math.floor(alea() * 4)) px(c, x, g - 3, "#6cb050");
  }
  function escalier(c, i) {
    const pts = cheminPorteur(i).slice(1, -1).map(([x, y]) => [x * K, y * K]);
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let s = 0; s <= n; s++) { const x = Math.round(ax + ((bx - ax) * s) / n), y = Math.round(ay + ((by - ay) * s) / n); r(c, x - 5, y - 1, 10, 3, "#6a4224"); }
    }
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let s = 0; s <= n; s++) { const x = Math.round(ax + ((bx - ax) * s) / n), y = Math.round(ay + ((by - ay) * s) / n); r(c, x - 4, y, 8, 1, y % 4 ? "#d9a86c" : "#b07a44"); }
    }
  }
  function panneau(c, x, y, s) {
    c.font = `700 8px "Pixelify Sans", monospace`; const w = Math.ceil(c.measureText(s).width) + 8;
    r(c, x - 1, y, 2, 10, "#5a3a22");
    r(c, x - w / 2 - 1, y - 11, w + 2, 12, "#24160e"); r(c, x - w / 2, y - 10, w, 10, "#e8d4a8"); r(c, x - w / 2, y - 10, w, 1, "#fff0c8"); r(c, x - w / 2, y - 1, w, 1, "#b8986a");
    texteNet(c, s, x, y - 2.5, "#4a2e16", 7.5);
  }
  function caisse(c, x, y) { r(c, x, y, 9, 8, "#24160e"); r(c, x + 1, y + 1, 7, 6, "#b07a44"); r(c, x + 1, y + 1, 7, 1, "#d09a5a"); r(c, x + 1, y + 4, 7, 1, "#8a5a30"); }

  function dessinerFond() {
    graine = 7; fixes = [];
    fond = document.createElement("canvas"); fond.width = PW; fond.height = PH;
    const c = fond.getContext("2d");
    // étage 0 : ciel du matin, montagnes, collines
    degrade(c, 0, PG, ["#5aa8e0", "#7cc0ea", "#a8d6ee", "#f2dcb0", "#f6c890"]);
    disque(c, 200, 26, 9, "#fff2c0"); for (let i = 0; i < 30; i++) px(c, 200 + Math.round(13 * Math.cos(i)), 26 + Math.round(13 * Math.sin(i)), "#fff8dc");
    for (const [x, y] of [[30, 20], [130, 14]]) { r(c, x, y, 18, 3, "#ffffff"); r(c, x + 3, y - 2, 10, 2, "#ffffff"); r(c, x + 1, y + 3, 16, 1, "#d8e8f4"); }
    for (let x = 0; x < PW; x++) {
      const h1 = Math.round(58 - 20 * Math.abs(Math.sin(x * .018 + .6)) - 8 * Math.abs(Math.sin(x * .05)));
      for (let y = h1; y < PG; y++) px(c, x, y, y < h1 + 3 && h1 < 40 ? "#f4f4fa" : tram(x, y, .3) ? "#7f97c6" : "#8ea6d2");
      const h2 = Math.round(78 - 6 * Math.sin(x * .03 + 2) - 3 * Math.sin(x * .11));
      for (let y = h2; y < PG; y++) px(c, x, y, y === h2 ? "#9ad070" : tram(x, y, .4) ? "#6fae58" : "#7cbc62");
    }
    arbre(c, 16, PG, 8, 8); arbre(c, 222, PG - 1, 7, 7);
    for (const x of POI.buissons) buisson(c, X(x), PG);
    caisse(c, X(POI.caisseHaut) - 6, PG - 8); caisse(c, X(POI.caisseHaut) + 3, PG - 8); caisse(c, X(POI.caisseHaut) - 2, PG - 16);
    sol(c, 0);
    panneau(c, 34, 16, "Cueillette");

    const fonds = [["#8cc878", "#6aae5e"], ["#7cba6c", "#5a9e54"], ["#70ad66", "#4e914c"], ["#64a05e", "#448446"]];
    for (let n = 1; n < 5; n++) {
      const y0 = Math.round(n * PL);
      degrade(c, y0, y0 + PG, fonds[n - 1]);
      for (let k = 0; k < 18; k++) disque(c, k * 14 + (k % 3) * 3, y0 + 12 + (k % 2) * 5, 9 + (k % 3), "#3e7a3c", "#2e6430");
      for (let k = 0; k < 14; k++) disque(c, 6 + k * 18 + (k % 2) * 4, y0 + 26 + (k % 3) * 3, 6, "#4f8e46", "#3e7a3c");
      r(c, 0, y0, PW, 2, "#24160e");
      const g = y0 + PG;
      if (n === 1) { // hangar de tri
        for (const x of [54, 186]) r(c, x, y0 + 42, 3, PG - 42, "#5a3a22");
        for (let j = 0; j < 14; j++) { const w = 120 + j * 2; r(c, 120 - w / 2, y0 + 30 + j, w, 1, j % 3 ? "#b8c4cc" : "#8a96a0"); }
        for (let x = 58; x < 184; x += 5) r(c, x, y0 + 30, 1, 14, "#9aa6b0");
        r(c, 46, y0 + 44, 148, 1, "#5a6670");
        disque(c, 74, g - 4, 5, "#4f9a40", "#3a7a30", "#7cc85e"); disque(c, 164, g - 3, 4, "#4f9a40", "#3a7a30", "#7cc85e");
        panneau(c, 120, y0 + 22, "Tri des feuilles");
      }
      if (n === 2) { // séchoirs
        for (const xx of POI.sechoirs) {
          const x = X(xx);
          r(c, x - 14, y0 + 60, 2, PG - 60, "#5a3a22"); r(c, x + 12, y0 + 60, 2, PG - 60, "#5a3a22");
          for (let k = 0; k < 4; k++) {
            const y = y0 + 62 + k * 8; r(c, x - 14, y, 28, 1, "#8a5a30");
            for (let i = 0; i < 6; i++) { r(c, x - 12 + i * 4, y + 1, 2, 3, k % 2 ? "#5aa040" : "#7ab84a"); px(c, x - 12 + i * 4, y + 1, "#9ad060"); }
          }
        }
        panneau(c, 120, y0 + 22, "Séchoirs");
      }
      if (n === 3) { // atelier
        r(c, 40, y0 + 46, 74, PG - 46, "#24160e"); r(c, 41, y0 + 47, 72, PG - 47, "#e0bc88");
        for (let y = y0 + 50; y < g; y += 4) for (let x = 42 + ((y >> 2) % 2) * 4; x < 112; x += 8) r(c, x, y, 6, 1, "#ceA672".toLowerCase());
        r(c, 94, y0 + 47, 19, PG - 47, "#c8a070");
        for (let j = 0; j < 22; j++) r(c, 76 - j * 1.9, y0 + 25 + j, j * 3.8 + 2, 1, j % 2 ? "#a8432e" : "#c0563a");
        r(c, 96, y0 + 22, 7, 18, "#24160e"); r(c, 97, y0 + 23, 5, 17, "#8a8a92"); r(c, 97, y0 + 23, 5, 1, "#b0b0b8");
        r(c, X(POI.atelierPorte) - 6, y0 + 72, 12, PG - 72, "#24160e"); r(c, X(POI.atelierPorte) - 5, y0 + 73, 10, PG - 73, "#6a4426");
        r(c, 48, y0 + 58, 11, 8, "#24160e"); r(c, 49, y0 + 59, 9, 6, "#ffcc66"); r(c, 49, y0 + 59, 9, 2, "#fff0a8");
        r(c, X(POI.machine) - 15, y0 + 85, 30, 4, "#5a3a22"); r(c, X(POI.machine) - 14, y0 + 89, 2, 11, "#5a3a22"); r(c, X(POI.machine) + 12, y0 + 89, 2, 11, "#5a3a22");
        panneau(c, 170, y0 + 22, "Atelier");
      }
      if (n === 4) { // quai
        r(c, 12, y0 + 80, 62, PG - 80, "#24160e"); r(c, 13, y0 + 81, 60, PG - 81, "#a89a86"); r(c, 13, y0 + 81, 60, 1, "#c8baa6");
        for (const [x, y] of [[20, 72], [30, 72], [40, 72], [50, 72], [25, 64], [35, 64], [45, 64]]) caisse(c, x, y0 + y);
        r(c, 200, y0 + 60, 2, PG - 60, "#5a3a22");
        r(c, 178, y0 + 46, 46, 18, "#24160e"); r(c, 179, y0 + 47, 44, 16, "#f2c84b"); r(c, 179, y0 + 47, 44, 1, "#fff0a0");
        texteNet(c, "EXPORT DE", 201, y0 + 55, "#4a2e16", 7); texteNet(c, "BANANES", 201, y0 + 62, "#4a2e16", 7);
        panneau(c, 120, y0 + 22, "Quai de chargement");
      }
      sol(c, y0);
    }
    for (let i = 0; i < 4; i++) escalier(c, i);
    for (let n = S.ouverts; n < 5; n++) {
      const y0 = Math.round(n * PL);
      c.fillStyle = "rgba(20,12,8,.68)"; c.fillRect(0, y0, PW, Math.ceil(PL));
      r(c, 60, y0 + 40, 120, 36, "#24160e"); r(c, 61, y0 + 41, 118, 34, "#3a2416"); r(c, 62, y0 + 42, 116, 32, "#e8d4a8");
      r(c, 62, y0 + 42, 116, 1, "#fff0c8");
      texte(c, "FERMÉ : " + LEVELS[n].nom, 120, y0 + 55, "#4a2e16", 8, "#e8d4a8");
      texte(c, n === S.ouverts ? "Ouvrir · " + fmt(LEVELS[n].prix) + " $" : "Bientôt…", 120, y0 + 68, "#8a5a30", 8, "#e8d4a8");
    }
  }

  // ---------- sprites des personnages (générés puis mis en cache) ----------
  const cache = new Map();
  const PEAUX = ["#e0a57a", "#c98a5e", "#a8704a", "#8a5a3a"];
  const TEES = ["#d8503e", "#3f7fc2", "#e8a830", "#4f9e58", "#8a5fc0", "#e0709a", "#2fa7a0", "#e0803a"];
  function sprite(e, frame) {
    const cle = [e.type, e.couleur, e.anim, frame, e.porte, e.face, e.panier || 0].join();
    if (cache.has(cle)) return cache.get(cle);
    const sc = document.createElement("canvas"); sc.width = 17; sc.height = 25;
    const c = sc.getContext("2d");
    const peau = PEAUX[(e.couleur + (e.type === "trieuse" ? 1 : 0)) % 4], ombrePeau = "#8a5a3a";
    const tee = e.type === "pablo" ? "#ece6d6" : TEES[(e.couleur * 3 + e.type.length) % TEES.length];
    const tee2 = "rgba(0,0,0,.25)", pant = "#3a4a72", cx = 8;
    const marche = e.anim === "walk" || e.anim === "carry";
    const f2 = frame % 2;
    // jambes
    if (e.type === "trieuse") { r(c, cx - 3, 17, 7, 4, "#c0463a"); r(c, cx - 3, 17, 7, 1, "#e0604a"); r(c, cx - 2, 21, 2, 2, "#4a2e1a"); r(c, cx + 1, 21, 2, 2, "#4a2e1a"); }
    else {
      const a = marche ? (f2 ? 1 : -1) : 0;
      r(c, cx - 2 + a, 18, 2, 4, pant); r(c, cx + 1 - a, 18, 2, 4, pant);
      r(c, cx - 2 + a, 22, 2, 1, "#2a1a10"); r(c, cx + 1 - a, 22, 2, 1, "#2a1a10");
      r(c, cx - 2, 17, 5, 1, "#2a2030");
    }
    // torse
    r(c, cx - 2, 12, 5, 5, tee); r(c, cx + 2, 12, 1, 5, tee2);
    if (e.type === "pablo") r(c, cx - 2, 12, 5, 1, "#d6372e");
    // bras
    const bras = (x, y0, y1, col = peau) => { r(c, x, y0, 1, y1 - y0 + 1, col); px(c, x, y0, tee); };
    if (e.porte) { bras(cx - 3, 6, 13); bras(cx + 3, 6, 13); }
    else if (e.anim === "pick") { bras(cx - 3, 12, 15); px(c, cx + 3, 12, tee); px(c, cx + 4, 13 + f2, peau); px(c, cx + 5, 14 + f2, peau); px(c, cx + 5, 15 + f2, peau); }
    else if (e.anim === "work") { bras(cx - 3, 12, 15); px(c, cx + 3, 12, tee); r(c, cx + 3, 14 - f2, 3, 1, peau); r(c, cx + 2, 15 + f2 - 1, 1, 1, peau); }
    else if (e.anim === "flip") { bras(cx - 3, 7 + f2 * 2, 13); bras(cx + 3, 9 - f2 * 2, 13); }
    else { const a = marche ? (f2 ? 1 : 0) : 0; bras(cx - 3, 12 + a, 16 + a); bras(cx + 3, 13 - a, 17 - a); }
    // tête
    r(c, cx - 2, 7, 5, 5, peau); r(c, cx + 2, 8, 1, 4, ombrePeau); px(c, cx + 1, 9, "#2a1a10"); px(c, cx, 11, ombrePeau);
    // coiffes
    if (e.type === "pablo") { r(c, cx - 2, 6, 5, 2, "#2a1a10"); px(c, cx - 2, 8, "#2a1a10"); px(c, cx - 1, 5, "#2a1a10"); }
    else if (e.type === "trieuse") { r(c, cx - 3, 6, 7, 2, "#d6372e"); px(c, cx - 3, 8, "#d6372e"); r(c, cx - 4, 8, 1, 2, "#b02a22"); }
    else if (e.type === "artisan" || e.type === "chargeur") { const col = e.type === "artisan" ? "#e8a830" : "#3f7fc2"; r(c, cx - 2, 5, 5, 2, col); r(c, cx + 2, 7, 3, 1, col); }
    else { r(c, cx - 5, 6, 11, 1, "#e0c070"); r(c, cx - 2, 4, 5, 2, "#f0d68a"); r(c, cx - 2, 5, 5, 1, "#6a4426"); }
    // charge
    if (e.porte) {
      if (e.type === "porteur" || e.type === "cueilleur" || e.type === "pablo") { r(c, cx - 4, 1, 9, 4, "#dcc89a"); r(c, cx - 3, 1, 4, 1, "#f0e2bf"); r(c, cx + 3, 2, 1, 3, "#b8a070"); px(c, cx, 0, "#6cc058"); px(c, cx + 1, 0, "#4f9a40"); }
      else { r(c, cx - 4, 0, 9, 5, "#b07a44"); r(c, cx - 4, 0, 9, 1, "#d09a5a"); r(c, cx - 4, 2, 9, 1, "#8a5a30"); }
    } else if (e.type === "cueilleur" || e.type === "pablo") {
      r(c, cx - 6, 14, 3, 3, "#c48a4a"); px(c, cx - 5, 14, "#a06a30");
      for (let k = 0; k < (e.panier || 0); k++) px(c, cx - 6 + k, 13, "#6cc058");
    }
    // miroir selon la direction
    let out = sc;
    if (e.face < 0) { out = document.createElement("canvas"); out.width = 17; out.height = 25; const o = out.getContext("2d"); o.translate(17, 0); o.scale(-1, 1); o.drawImage(sc, 0, 0); }
    // contour sombre automatique
    const oc = out.getContext("2d"), img = oc.getImageData(0, 0, 17, 25), d = img.data, src = new Uint8ClampedArray(d);
    for (let y = 0; y < 25; y++) for (let x = 0; x < 17; x++) {
      const i = (y * 17 + x) * 4; if (src[i + 3]) continue;
      const voisin = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < 17 && yy < 25 && src[(yy * 17 + xx) * 4 + 3] > 100; });
      if (voisin) { d[i] = 36; d[i + 1] = 22; d[i + 2] = 14; d[i + 3] = 255; }
    }
    oc.putImageData(img, 0, 0);
    cache.set(cle, out); return out;
  }
  function perso(e) {
    const x = X(e.x), y = Y(e.y);
    const frame = Math.floor(e.t * (e.anim === "walk" || e.anim === "carry" ? 8 : 3));
    ctx.fillStyle = "rgba(20,30,10,.35)"; ctx.fillRect(x - 4, y, 9, 1); ctx.fillRect(x - 3, y + 1, 7, 1);
    ctx.drawImage(sprite(e, frame), x - 8, y - 23);
  }
  function camionDessin(x) {
    const y = Math.round(4 * PL + PG);
    r(ctx, x - 26, y, 54, 2, "rgba(20,30,10,.35)");
    r(ctx, x - 25, y - 24, 36, 19, "#24160e"); r(ctx, x - 24, y - 23, 34, 17, "#d8503e"); r(ctx, x - 24, y - 23, 34, 1, "#f0806a"); r(ctx, x - 24, y - 9, 34, 3, "#b03a2e");
    r(ctx, x + 10, y - 18, 16, 14, "#24160e"); r(ctx, x + 11, y - 17, 14, 12, "#ece6d6"); r(ctx, x + 15, y - 15, 8, 5, "#6fb0d8"); r(ctx, x + 15, y - 15, 8, 1, "#a8d8f0");
    texteNet(ctx, "BANANES", x - 7, y - 12, "#ffffff", 7);
    for (const wx of [x - 16, x + 17]) { r(ctx, wx - 4, y - 6, 8, 8, "#24160e"); r(ctx, wx - 3, y - 5, 6, 6, "#3a3a42"); r(ctx, wx - 1, y - 3, 2, 2, "#b0b0b8"); }
  }

  let angle = 0;
  function dessiner(t) {
    if (!fond) dessinerFond();
    mobiles = [];
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fond, 0, 0);
    if (S.ouverts > 3) { // roue de la machine + fumée de la cheminée
      const y0 = Math.round(3 * PL), mx = X(POI.machine), my = y0 + 77; angle += .05;
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; px(ctx, mx + Math.round(8 * Math.cos(a)), my + Math.round(8 * Math.sin(a)), "#4a4a52"); }
      for (let s = 0; s < 3; s++) for (let q = 0; q < 8; q++) { const a = angle + (s * Math.PI) / 3; px(ctx, mx + Math.round(q * Math.cos(a)), my + Math.round(q * Math.sin(a)), "#6a6a72"); px(ctx, mx - Math.round(q * Math.cos(a)), my - Math.round(q * Math.sin(a)), "#6a6a72"); }
      r(ctx, mx - 1, my - 1, 3, 3, "#b0b0b8");
      for (let k = 0; k < 5; k++) { const p = (t * .35 + k / 5) % 1, rad = 2 + Math.round(p * 4); if (p < .85) disque(ctx, 100 + Math.round(Math.sin(p * 6 + k) * 3), y0 + 20 - Math.round(p * 22), rad, p < .5 ? "#d8d8e0" : "#b8b8c4"); }
    }
    if (camion) camionDessin(X(camion.x));
    const devant = (e) => e.type !== "trieuse" && e.y >= LH * 1.5 && e.y <= LH * 2;
    for (const e of [...ents].filter((e) => !devant(e)).sort((a, b) => a.y - b.y)) perso(e);
    if (S.ouverts > 1) { // table de tri devant les trieuses
      const y0 = Math.round(PL);
      r(ctx, 56, y0 + 91, 130, 4, "#24160e"); r(ctx, 57, y0 + 91, 128, 3, "#c48a4a"); r(ctx, 57, y0 + 91, 128, 1, "#e0a868");
      r(ctx, 60, y0 + 95, 2, 5, "#5a3a22"); r(ctx, 180, y0 + 95, 2, 5, "#5a3a22");
      for (let k = 0; k < 14; k++) r(ctx, 62 + k * 9, y0 + 90, 3, 1, k % 2 ? "#5aa040" : "#8acc5a");
    }
    for (const e of ents.filter(devant)) perso(e);
    for (const p of pops) { texte(ctx, p.texte, X(p.x), Y(p.y) - p.t * 14, p.couleur ? "#ffd34a" : "#ffffff", p.couleur ? 10 : 8); mobiles[mobiles.length - 1].alpha = Math.min(1, 2 * (1.4 - p.t)); }
    dessinerTextes();
  }
  let ech = 1;
  function tailleCalque() {
    const w = cv.parentElement.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    calque.width = Math.round(w * dpr); calque.height = Math.round(w * (PH / PW) * dpr);
    calque.style.width = w + "px"; calque.style.height = w * (PH / PW) + "px"; ech = (w / PW) * dpr;
  }
  function dessinerTextes() {
    cctx.clearRect(0, 0, calque.width, calque.height);
    cctx.textAlign = "center"; cctx.textBaseline = "alphabetic"; cctx.lineJoin = "round";
    for (const l of [...fixes, ...mobiles]) {
      cctx.globalAlpha = l.alpha ?? 1;
      cctx.font = `700 ${l.taille * ech}px "Pixelify Sans", monospace`;
      if (l.contour) { cctx.lineWidth = 3 * ech / 1.6; cctx.strokeStyle = l.contour; cctx.strokeText(l.s, l.x * ech, l.y * ech); }
      cctx.fillStyle = l.col; cctx.fillText(l.s, l.x * ech, l.y * ech);
    }
    cctx.globalAlpha = 1;
  }
  taille(); tailleCalque();
  return { dessiner, decorChange: () => (fond = null) };
})();
