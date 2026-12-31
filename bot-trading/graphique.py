"""Compare toutes les techniques sur un graphique :  python3 graphique.py   (écrit page_voyant/courbes.json)
La courbe de l'IA vient de resultats/courbe_ia_v1.json, calculée avec les vraies réponses de Haiku."""
import json

from fausses_ia import au_hasard
from lancer import Courbe, DEPART, periode_test, version
from moteur import Compte
from oracle import jouer_oracle
from reglages import BOUGIE, CAPITAL, DOSSIER, FRAIS_REFERENCE, TIRAGES_HASARD


def chanceux(b, frais):
    """Un seul achat et une seule vente, à l'ouverture, aux meilleurs moments possibles."""
    bas, meilleur, plan = 1, 1.0, []
    for i in range(2, len(b)):
        gain = b[i].o / b[bas].o * (1 - frais) / (1 + frais)
        if gain > meilleur:
            meilleur, plan = gain, [(bas, "acheter"), (i, "vendre")]
        if b[i].o < b[bas].o:
            bas = i
    return plan


def rejouer(B, plans):
    """Passe des ordres connus d'avance dans le moteur, sans limite de risque. Renvoie (courbe, gain, ordres)."""
    comptes = {s: Compte(FRAIS_REFERENCE, limites=False) for s in B}
    suivi = Courbe(list(comptes.values()))
    voulus = {s: dict(p) for s, p in plans.items()}
    for t, s, i in sorted((x.t, s, i) for s, b in B.items() for i, x in enumerate(b)):
        c, x = comptes[s], B[s][i]
        c.ouverture(x)
        c.cloture(x)
        if i + 1 in voulus[s]:
            c.programmer(x, voulus[s][i + 1], 1.0)
        suivi(t, s)
    fin = sum(c.valeur() for c in comptes.values())
    return suivi.points + [(suivi.points[-1][0] + 3600, round(fin, 1))], fin - DEPART, sum(c.ordres for c in comptes.values())


if __name__ == "__main__":
    _, prod = periode_test()
    B = {s: [x["bougies"][i] for i in x["plage"]] for s, x in prod.items()}
    f, series = FRAIS_REFERENCE, []
    ajoute = lambda cle, nom, courbe, gain, ordres: series.append(
        dict(cle=cle, nom=nom, gain=round(gain, 2), ordres=ordres, valeurs=[round(v) for _, v in courbe]))
    c, g, o = rejouer(B, {s: jouer_oracle(b, 6, f)[1] for s, b in B.items()})
    temps = [t for t, _ in c]
    ajoute("V", "Voyant (6 bougies)", c, g, o)
    plans = {s: chanceux(b, f) for s, b in B.items()}
    ajoute("L", "Investisseur chanceux", *rejouer(B, plans))
    # Version 1 du hasard : aux moments d'hésitation du bot
    tirages = sorted((version(prod, "C", f, au_hasard(k), courbe=False)["gain"], k) for k in range(TIRAGES_HASARD))
    for cle, nom, r in (("C", "Bot + hasard (médian)", version(prod, "C", f, au_hasard(tirages[TIRAGES_HASARD // 2][1]))),
                        ("B", "Bot seul", version(prod, "B", f)), ("A", "Acheter et garder", version(prod, "A", f))):
        ajoute(cle, nom, r["courbe"], r["gain"], r["ordres"])
    ia = json.loads((DOSSIER / "resultats" / "courbe_ia_v1.json").read_text())
    ajoute("E", "Bot + IA (version 1)", ia["courbe"], ia["gain"], ia["ordres"])
    assert all(len(s["valeurs"]) == len(temps) for s in series)
    trades = [dict(produit=s, achat=B[s][p[0][0]].t, vente=B[s][p[1][0]].t,
                   gain=round(100 * (B[s][p[1][0]].o / B[s][p[0][0]].o * (1 - f) / (1 + f) - 1), 1)) for s, p in plans.items()]
    d = DOSSIER / "page_voyant"
    d.mkdir(exist_ok=True)
    (d / "courbes.json").write_text(json.dumps(dict(temps=temps, series=series, chanceux=trades), ensure_ascii=False, separators=(",", ":")))
    print([(s["nom"], s["gain"], s["ordres"]) for s in series], trades, "meilleur tirage", tirages[-1][0], BOUGIE and len(temps))
