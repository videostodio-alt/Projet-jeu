// Démarrage : données → état → économie → interface → boucle.
import { chargerRegistre } from "./engine/registry.js";
import { charger, sauver, effacer } from "./engine/save.js";
import { creerEconomie } from "./engine/economy.js";
import { demarrerBoucle } from "./engine/loop.js";
import { creerHud } from "./ui/hud.js";
import { creerClicker } from "./ui/clicker.js";
import { creerBoutique } from "./ui/shop.js";
import { creerStats } from "./ui/stats.js";
import { creerOnglets } from "./ui/tabs.js";

const reg = chargerRegistre();
const s = charger(reg);
const eco = creerEconomie(reg, s);

let bloquerSauvegarde = false;
function reinitialiser() { bloquerSauvegarde = true; effacer(); location.reload(); }
const sauvegarde = () => { if (!bloquerSauvegarde) sauver(s); };

creerOnglets();
const vues = [creerHud(eco, s), creerClicker(reg, eco, s), creerBoutique(reg, eco, s), creerStats(eco, s, { reinitialiser })];

demarrerBoucle(reg.balance, {
  tick: (sec) => eco.tick(sec),
  rendu: () => { for (const v of vues) v.rendu(); },
});

setInterval(sauvegarde, reg.balance.sauvegardeMs);
addEventListener("pagehide", sauvegarde);
document.addEventListener("visibilitychange", () => { if (document.hidden) sauvegarde(); });

// Accès console pour tester : pablo.s.argent = 1e6
window.pablo = { reg, s, eco };
