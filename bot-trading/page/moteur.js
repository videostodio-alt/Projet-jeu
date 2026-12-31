// Le même moteur que moteur.py et ia.py, pour le navigateur.
// Idée : on rejoue tout le test avec les réponses déjà connues. Dès qu'une réponse manque,
// le rejeu s'arrête et dit quelle question poser. On la pose, on la garde, on rejoue.
const Moteur = (() => {
  const CAPITAL = 10000, BOUGIE = 300, POSITION_MAX = 0.8, PERTE_JOUR_MAX = 0.03;

  class Compte {
    constructor(frais) {
      Object.assign(this, { frais, cash: CAPITAL, qte: 0, attente: null, jour: null, valeurJour: CAPITAL,
        bloque: false, dernier: null, ordres: 0, fraisPayes: 0 });
    }
    valeur(prix = this.dernier) { return this.cash + (this.qte ? this.qte * prix : 0); }
    part() { return this.qte ? this.qte * this.dernier / this.valeur() : 0; }
    acheter(montant, prix) {              // montant en dollars, frais compris, bridé par les limites
      montant = Math.min(montant, POSITION_MAX * this.valeur(prix) - this.qte * prix, this.cash);
      if (montant < 1 || this.bloque) return;
      const brut = montant / (1 + this.frais);
      this.qte += brut / prix; this.cash -= montant; this.ordres++; this.fraisPayes += montant - brut;
    }
    vendre(part, prix) {
      const q = this.qte * Math.min(Math.max(part, 0), 1);
      if (q * prix < 1) return;
      this.qte = part >= 1 ? 0 : this.qte - q;
      this.cash += q * prix * (1 - this.frais); this.ordres++; this.fraisPayes += q * prix * this.frais;
    }
    ouverture(t, o) {
      const jour = Math.floor(t / 86400);
      if (jour !== this.jour) {
        this.jour = jour; this.bloque = false;
        this.valeurJour = this.dernier ? this.valeur() : this.cash;
      }
      if (!this.attente || t < this.attente[0]) return;
      const [, action, part] = this.attente;
      this.attente = null;
      if (action === 'acheter_cible') this.acheter(part * this.valeur(o) - this.qte * o, o);
      else if (action === 'acheter') this.acheter(part * this.cash, o);
      else this.vendre(part, o);
    }
    cloture(t, c) {                       // false si la limite de perte du jour bloque le compte
      this.dernier = c;
      if (!this.bloque && this.valeur() < this.valeurJour * (1 - PERTE_JOUR_MAX)) {
        this.bloque = true;
        this.attente = [t + BOUGIE, 'vendre', 1];
      }
      return !this.bloque;
    }
  }

  // lignes : [produit, t, ouverture, clôture, ordre du bot, taille, numéro d'hésitation ou -1], triées par temps
  // avis(version, h, compte) -> [action, part, délai]. Elle peut lever une erreur {manque} pour arrêter le rejeu.
  function jouer(lignes, versions, frais, avis) {
    const produits = [...new Set(lignes.map(l => l[0]))], comptes = {}, courbes = {};
    for (const v of versions) { comptes[v] = produits.map(() => new Compte(frais)); courbes[v] = []; }
    const rang = Object.fromEntries(produits.map((p, i) => [p, i]));
    const total = v => comptes[v].reduce((s, c) => s + (c.dernier ? c.valeur() : c.cash), 0);
    let heure = null, manque = null, dernierT = 0;
    try {
      for (const [p, t, o, c, ordre, taille, h] of lignes) {
        dernierT = t;
        for (const v of versions) {
          const k = comptes[v][rang[p]];
          k.ouverture(t, o);
          if (!k.cloture(t, c)) continue;
          if (h >= 0) {
            const [action, part, delai] = avis(v, h, k);
            k.attente = action === 'attendre' ? null : [t + BOUGIE + delai, action, part];
          } else if (ordre === 'acheter') k.attente = [t + BOUGIE, 'acheter_cible', taille];
          else if (ordre === 'vendre') k.attente = [t + BOUGIE, 'vendre', 1];
        }
        const n = Math.floor(t / 3600);
        if (n !== heure) { heure = n; for (const v of versions) courbes[v].push([n * 3600, total(v)]); }
      }
    } catch (e) { if (!e.manque) throw e; manque = e.manque; }
    const bilans = {};
    for (const v of versions) {
      const fin = total(v), depart = CAPITAL * produits.length;
      let haut = depart, creux = 0;
      for (const [, y] of courbes[v]) { haut = Math.max(haut, y); creux = Math.min(creux, y / haut - 1); }
      if (!manque) courbes[v].push([(heure + 1) * 3600, fin]);
      bilans[v] = { gain: fin - depart, creux: 100 * creux, courbe: courbes[v],
        ordres: comptes[v].reduce((s, c) => s + c.ordres, 0), frais: comptes[v].reduce((s, c) => s + c.fraisPayes, 0) };
    }
    return { bilans, manque, jusqua: dernierT };
  }

  // Vérifie la réponse d'un modèle. Tout ce qui n'est pas exactement le format demandé est refusé.
  function verifier(texte, niveau) {
    let r;
    try { r = JSON.parse(String(texte).trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/, '$1')); } catch { return null; }
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    if (Object.keys(r).sort().join() !== 'action,confiance,raison,taille_pct') return null;
    if (!['acheter', 'vendre', 'attendre', ...(niveau < 3 ? ['escalader'] : [])].includes(r.action)) return null;
    for (const k of ['taille_pct', 'confiance']) if (!Number.isInteger(r[k]) || r[k] < 0 || r[k] > 100) return null;
    if (typeof r.raison !== 'string' || !r.raison.trim() || r.raison.length > 600) return null;
    return r;
  }

  function avecAvis(texte, avis) {
    if (!avis.length) return texte;
    return texte + '\n\nAvis des niveaux précédents, qui ont demandé ton aide :\n' + avis.map((a, k) =>
      `- Niveau ${k + 1} : action=${a.action}, taille_pct=${a.taille_pct}, confiance=${a.confiance}, doute : ${a.raison}`).join('\n');
  }

  function resultat(etapes) {             // chaîne de réponses -> ordre. Au moindre problème : attendre.
    const delai = etapes.reduce((s, e) => s + e.latence, 0), r = etapes.at(-1).reponse;
    return !r || (r.action !== 'acheter' && r.action !== 'vendre') ? ['attendre', 0, delai] : [r.action, r.taille_pct / 100, delai];
  }

  // Monte la chaîne avec les réponses en mémoire. Réponse absente : plafond atteint -> attendre, sinon on la réclame.
  function decider(texte, dernierNiveau, connu, plafondAtteint) {
    const avis = [], etapes = [];
    for (let k = 0; k <= dernierNiveau; k++) {
      const q = avecAvis(texte, avis), r = connu(k, q);
      if (!r) {
        const raison = plafondAtteint(k);
        if (!raison) throw { manque: { niveau: k, texte: q } };
        etapes.push({ niveau: k, reponse: null, erreur: raison, latence: 0, cout: 0, cle: null });
        break;
      }
      etapes.push(r);
      if (!r.reponse || r.reponse.action !== 'escalader') break;
      avis.push(r.reponse);
    }
    return etapes;
  }
  return { Compte, jouer, verifier, decider, resultat, avecAvis, CAPITAL };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
