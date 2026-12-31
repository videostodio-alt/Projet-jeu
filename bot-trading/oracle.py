"""Expérience : un bot qui TRICHE et voit les 6 prochaines bougies. Quel est le gain maximum ?
   python3 oracle.py          (gratuit, aucune IA)

À chaque clôture, l'oracle connaît les H bougies suivantes. Il calcule la meilleure suite d'achats et
de ventes sur cette fenêtre, frais compris, fait seulement le premier geste, puis recommence à la bougie
d'après avec une bougie de plus en vue. Au-delà de la fenêtre il ne sait rien : il suppose que le prix
ne bougera plus.

Deux façons d'exécuter, avec un ordre au maximum par bougie :
  - "ouverture" : au prix d'ouverture, comme toutes les autres versions du projet ;
  - "extremes"  : achat au plus bas et vente au plus haut de la bougie. C'est le plafond absolu.
Tout est calculé en logarithmes : des gains qui se multiplient deviennent une simple addition."""
from math import log

from lancer import periode_test
from moteur import Compte
from reglages import CAPITAL, FRAIS_TESTES

INFINI = 10 ** 9


def prix(b, mode):
    """(prix d'achat, prix de vente) possibles dans la bougie."""
    return (b.l, b.h) if mode == "extremes" else (b.o, b.o)


def premier_geste(fenetre, investi, frais, mode):
    """Meilleur geste pour la première bougie de la fenêtre. Renvoie la nouvelle situation (True = investi)."""
    cash, titres = 0.0, log(fenetre[-1].c)       # valeur, à la fin de la fenêtre, de 1 $ et de 1 titre
    geste = investi
    for b in reversed(fenetre):                  # on part de la fin et on remonte le temps
        achat, vente = prix(b, mode)
        acheter = titres - log(achat * (1 + frais))
        vendre = cash + log(vente * (1 - frais))
        geste = (titres >= vendre) if investi else (acheter > cash)
        cash, titres = max(cash, acheter), max(titres, vendre)
    return geste


def jouer_oracle(bougies, horizon, frais, mode="ouverture"):
    """Renvoie (valeur finale pour 1 $, liste des ordres). Première décision à la clôture de la bougie 0."""
    cash, qte, ordres = 1.0, 0.0, []
    n = len(bougies)
    if horizon >= n:                             # voit tout : un seul calcul suffit pour toute la période
        gestes = plan_complet(bougies[1:], frais, mode)
    for i in range(1, n):
        investi = qte > 0
        veut = gestes[i - 1] if horizon >= n else premier_geste(bougies[i:i + horizon], investi, frais, mode)
        achat, vente = prix(bougies[i], mode)
        if veut and not investi:
            qte, cash = cash / (1 + frais) / achat, 0.0
            ordres.append((i, "acheter"))
        elif investi and not veut:
            cash, qte = qte * vente * (1 - frais), 0.0
            ordres.append((i, "vendre"))
    return cash + qte * bougies[-1].c, ordres


def plan_complet(bougies, frais, mode):
    """Meilleur plan quand on connaît TOUTE la période : situation voulue à chaque bougie."""
    cash, titres, choix = 0.0, log(bougies[-1].c), []
    for b in reversed(bougies):
        achat, vente = prix(b, mode)
        acheter, vendre = titres - log(achat * (1 + frais)), cash + log(vente * (1 - frais))
        choix.append((acheter > cash, titres >= vendre))
        cash, titres = max(cash, acheter), max(titres, vendre)
    investi, plan = False, []
    for depuis_cash, depuis_titres in reversed(choix):
        investi = depuis_titres if investi else depuis_cash
        plan.append(investi)
    return plan


def avec_moteur(bougies, ordres, frais, limites):
    """Repasse les mêmes ordres dans le vrai moteur du projet (contrôle, et effet des limites de risque)."""
    c, voulu = Compte(frais, limites), dict(ordres)
    for i, b in enumerate(bougies):
        c.ouverture(b)
        if c.cloture(b) and i + 1 in voulu:
            c.programmer(b, voulu[i + 1], 1.0)
    return c.valeur() / CAPITAL


if __name__ == "__main__":
    _, prod = periode_test()
    B = {s: [x["bougies"][i] for i in x["plage"]] for s, x in prod.items()}
    dollars = lambda v: f"{v:,.0f} $".replace(",", " ")
    print("Départ : 10 000 $ par produit, 40 000 $ en tout. Du 4 au 28 décembre.\n")
    for mode in ("ouverture", "extremes"):
        for f in FRAIS_TESTES:
            r = {s: jouer_oracle(b, 6, f, mode) for s, b in B.items()}
            print(f"6 bougies, {mode}, frais {f:.2%} : total {dollars(sum(CAPITAL * v for v, _ in r.values()))} | "
                  + " ; ".join(f"{s} {dollars(CAPITAL * v)} ({len(o)} ordres)" for s, (v, o) in r.items()))
    f = 0.0005
    r = {s: jouer_oracle(b, 6, f) for s, b in B.items()}
    for lim in (False, True):
        print(f"Contrôle par le vrai moteur, limites de risque {'actives' if lim else 'coupées'} : "
              + dollars(sum(CAPITAL * avec_moteur(B[s], o, f, lim) for s, (_, o) in r.items())))
    print("\nSelon le nombre de bougies vues (frais 0,05 %, à l'ouverture) :")
    for h in (1, 2, 3, 6, 12, 24, INFINI):
        v = [jouer_oracle(b, h, f) for b in B.values()]
        print(f"  {'toute la période' if h == INFINI else h} : {dollars(CAPITAL * sum(x for x, _ in v))} ({sum(len(o) for _, o in v)} ordres)")
