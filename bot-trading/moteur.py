"""Le moteur : exécute les ordres fictifs, applique les frais et les limites de risque.

Déroulé d'une bougie :
  1. à l'ouverture, on exécute l'ordre en attente s'il est prêt ;
  2. à la clôture, on vérifie la perte du jour, puis on décide.
Une décision prise à la clôture passe donc au plus tôt à l'ouverture suivante. Si l'IA met
10 secondes à répondre, cette ouverture est déjà passée : l'ordre attend celle d'après.
"""
from reglages import BOUGIE, CAPITAL, PERTE_JOUR_MAX, POSITION_MAX


class Compte:
    def __init__(self, frais, limites=True):
        self.frais, self.limites = frais, limites
        self.cash, self.qte = CAPITAL, 0.0
        self.attente = None          # (heure à partir de laquelle on peut exécuter, action, part)
        self.jour, self.valeur_jour, self.bloque = None, CAPITAL, False
        self.dernier = None          # dernier prix connu
        self.ordres, self.frais_payes = 0, 0.0

    def valeur(self, prix=None):
        prix = prix or self.dernier
        return self.cash + (self.qte * prix if self.qte else 0.0)

    def part_investie(self):
        return self.qte * self.dernier / self.valeur() if self.qte else 0.0

    def _acheter(self, montant, prix):
        """montant = dollars à sortir, frais compris. Bridé par le cash et la taille maximum."""
        if self.limites:
            montant = min(montant, POSITION_MAX * self.valeur(prix) - self.qte * prix)
        montant = min(montant, self.cash)
        if montant < 1 or self.bloque:
            return
        brut = montant / (1 + self.frais)
        self.qte += brut / prix
        self.cash -= montant
        self.ordres += 1
        self.frais_payes += montant - brut

    def _vendre(self, part, prix):
        q = self.qte * min(max(part, 0.0), 1.0)
        if q * prix < 1:
            return
        self.qte = 0.0 if part >= 1 else self.qte - q
        self.cash += q * prix * (1 - self.frais)
        self.ordres += 1
        self.frais_payes += q * prix * self.frais

    def ouverture(self, b):
        jour = b.t // 86400
        if jour != self.jour:        # nouveau jour (UTC) : on repart de zéro pour la perte du jour
            self.jour, self.bloque = jour, False
            self.valeur_jour = self.valeur() if self.dernier else self.cash
        if self.attente and b.t >= self.attente[0]:
            _, action, part = self.attente
            self.attente = None
            if action == "acheter_cible":       # le bot vise une part du compte
                self._acheter(part * self.valeur(b.o) - self.qte * b.o, b.o)
            elif action == "acheter":           # l'IA donne une part du cash disponible
                self._acheter(part * self.cash, b.o)
            elif action == "vendre":
                self._vendre(part, b.o)

    def cloture(self, b):
        """Met à jour le prix. Renvoie False si la limite de perte du jour vient de jouer ou joue déjà."""
        self.dernier = b.c
        if self.limites and not self.bloque and self.valeur() < self.valeur_jour * (1 - PERTE_JOUR_MAX):
            self.bloque = True
            self.attente = (b.t + BOUGIE, "vendre", 1.0)
        return not self.bloque

    def programmer(self, b, action, part, delai=0.0):
        """Le dernier ordre décidé remplace celui qui attendait encore."""
        self.attente = (b.t + BOUGIE + delai, action, part)


def jouer(produits, comptes, avis=None, suivre=None):
    """Fait avancer tous les produits ensemble, dans l'ordre du temps.

    produits : {nom: dict(bougies, plage, dec, hesite)}
    comptes  : {(version, nom): Compte}
    avis     : fonction(version, nom, i, compte) -> (action, part, délai) appelée quand le bot hésite.
               Pour la version "B" (bot seul), le bot suit sa propre règle.
    suivre   : fonction(t, nom) appelée après chaque bougie (pour tracer les courbes)."""
    temps = sorted((p["bougies"][i].t, n, i) for n, p in produits.items() for i in p["plage"])
    par_produit = {n: [(v, c) for (v, m), c in comptes.items() if m == n] for n in produits}
    for t, nom, i in temps:
        p = produits[nom]
        b = p["bougies"][i]
        ordre, taille, _, _ = p["dec"][i]
        for version, c in par_produit[nom]:
            c.ouverture(b)
            if not c.cloture(b):
                continue
            if avis and version != "B" and i in p["hesite"]:
                action, part, delai = avis(version, nom, i, c)
                if action in ("acheter", "vendre"):
                    c.programmer(b, action, part, delai)
                else:
                    c.attente = None
            elif ordre == "acheter":
                c.programmer(b, "acheter_cible", taille)
            elif ordre == "vendre":
                c.programmer(b, "vendre", 1.0)
        if suivre:
            suivre(t, nom)


def acheter_garder(bougies, plage, frais):
    """Version A : tout investir à la première ouverture possible, puis ne plus toucher à rien."""
    c = Compte(frais, limites=False)
    c.programmer(bougies[plage[0]], "acheter", 1.0)
    return c
