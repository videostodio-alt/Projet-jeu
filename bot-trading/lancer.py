"""Lance le test sur les 40 % de la fin.

  python3 lancer.py estimation   nombre d'appels et coût prévus (gratuit)
  python3 lancer.py simulation   tout le test avec de fausses réponses (gratuit)
  python3 lancer.py essai        5 vrais appels Haiku, pour vérifier
  python3 lancer.py reel         le vrai test, dans la limite des plafonds
"""
import json
import statistics
import sys

from bot import hesitations
from calibrer import FICHIER, preparer
from donnees import charger
from fausses_ia import au_hasard, simulateur
from ia import ArretFatal, Chaine, client_reel, cout_maximum, resultat
from moteur import Compte, acheter_garder, jouer
from question import consigne, question
from reglages import (BOUGIE, BUDGET_MAX, CAPITAL, DOSSIER, FRAIS_REFERENCE, FRAIS_TESTES, NIVEAUX,
                      PAUSE_IA, PRODUITS, TIRAGES_HASARD)

DEPART = CAPITAL * len(PRODUITS)
NB = len(NIVEAUX)


def periode_test():
    """Prépare les données de jugement avec les réglages figés."""
    cal = json.loads(FICHIER.read_text())
    prod = {}
    for s, b in charger().items():
        x = preparer(b, cal["parametres"], cal["coupure"], cal["fin"] + BOUGIE)
        x["hesite"] = hesitations(x["dec"], cal["seuil_confiance"], PAUSE_IA)
        prod[s] = x
    return cal, prod


class Courbe:
    """Valeur totale des 4 comptes, relevée une fois par heure."""
    def __init__(self, comptes):
        self.comptes, self.points, self.heure = comptes, [], None
        self.haut, self.creux = DEPART, 0.0

    def __call__(self, t, nom):
        h = t // 3600
        if h == self.heure:
            return
        self.heure = h
        v = sum(c.valeur() if c.dernier else c.cash for c in self.comptes)
        self.haut = max(self.haut, v)
        self.creux = min(self.creux, v / self.haut - 1)
        self.points.append((h * 3600, round(v, 1)))


def bilan(comptes, courbe=None):
    v = sum(c.valeur() for c in comptes.values())
    r = dict(gain=round(v - DEPART, 2), ordres=sum(c.ordres for c in comptes.values()),
             frais=round(sum(c.frais_payes for c in comptes.values()), 2),
             par_produit={s: round(c.valeur() - CAPITAL, 2) for (_, s), c in comptes.items()})
    if courbe:
        r.update(creux=round(100 * courbe.creux, 2), courbe=courbe.points + [(courbe.points[-1][0] + 3600, round(v, 1))])
    return r


def version(prod, nom, frais, avis=None, courbe=True):
    """Joue une version seule et renvoie son bilan."""
    if nom == "A":
        comptes = {("A", s): acheter_garder(x["bougies"], x["plage"], frais) for s, x in prod.items()}
        prod = {s: dict(x, dec={i: ("attendre", 0, 100, {}) for i in x["plage"]}) for s, x in prod.items()}
    else:
        comptes = {(nom, s): Compte(frais) for s in prod}
    suivi = Courbe(list(comptes.values())) if courbe else None
    jouer(prod, comptes, avis, suivi)
    return bilan(comptes, suivi)


def interroger(prod, chaine, versions=("D", "E"), maximum=None):
    """Joue D et E ensemble, dans l'ordre du temps, et note chaque décision."""
    journal = {v: {} for v in versions}

    def avis(v, nom, i, compte):
        x = prod[nom]
        if maximum is not None and len(journal[v]) >= maximum:
            raise StopIteration
        q = question(x["bougies"], x["ind"], i, x["dec"][i], compte.part_investie())
        a, part, delai, etapes = chaine.decider(q, 0 if v == "D" else NB - 1)
        journal[v][(nom, i)] = dict(action=a, part=part, delai=delai, etapes=etapes,
                                    position=round(100 * compte.part_investie()))
        return a, part, delai
    comptes = {(v, s): Compte(FRAIS_REFERENCE) for v in versions for s in prod}
    try:
        jouer(prod, comptes, avis)
    except StopIteration:
        pass
    return journal


def rejouer(journal, niveau_max=NB - 1):
    """Rejoue les réponses déjà obtenues, en coupant la chaîne à `niveau_max` (gratuit)."""
    def avis(v, nom, i, compte):
        d = journal.get((nom, i))
        return resultat(d["etapes"][:niveau_max + 1])[:3] if d else ("attendre", 0.0, 0.0)
    return avis


def cout_version(journal):
    """Coût de l'IA si cette version tournait seule (une même question n'est comptée qu'une fois)."""
    vus = {e["cle"]: e["cout"] for d in journal.values() for e in d["etapes"]}
    return sum(vus.values())


def tout_calculer(prod, cal, chaine, simule):
    journal = interroger(prod, chaine)
    couts = {"A": 0, "B": 0, "C": 0, "D": cout_version(journal["D"]), "E": cout_version(journal["E"])}
    sortie = dict(simule=simule, calibrage=cal, capital=DEPART, couts_ia=couts, depense_totale=chaine.total,
                  decisions=sum(len(x["plage"]) for x in prod.values()),
                  hesitations={s: len(x["hesite"]) for s, x in prod.items()}, frais={}, niveaux=[], journal=[])
    for f in FRAIS_TESTES:
        r = {"A": version(prod, "A", f), "B": version(prod, "B", f)}
        tirages = sorted((version(prod, "C", f, au_hasard(g), courbe=False)["gain"], g) for g in range(TIRAGES_HASARD))
        gains = [g for g, _ in tirages]
        r["C"] = version(prod, "C", f, au_hasard(tirages[TIRAGES_HASARD // 2][1]))   # tirage du milieu, pour la courbe
        r["C"].update(gain=round(statistics.median(gains), 2), moyenne=round(statistics.mean(gains), 2),
                      p05=gains[10], p95=gains[-11], tirages=gains)
        for v in "DE":
            r[v] = version(prod, v, f, rejouer(journal[v]))
            net = r[v]["gain"] - couts[v]
            r[v]["bat_hasard_pct"] = round(100 * sum(net > g for g in gains) / len(gains), 1)
        for v in r:
            r[v]["gain_apres_ia"] = round(r[v]["gain"] - couts[v], 2)
        r["etages"] = [version(prod, "E", f, rejouer(journal["E"], k), courbe=False)["gain"] for k in range(NB)]
        sortie["frais"][str(f)] = r
    # Bilan par niveau, sur tous les appels distincts (D et E confondus)
    distincts = {e["cle"]: e for v in "DE" for d in journal[v].values() for e in d["etapes"]}
    for k, niv in enumerate(NIVEAUX):
        es = [e for e in distincts.values() if e["niveau"] == k]
        ok = [e["reponse"] for e in es if e["reponse"]]
        compte = lambda a: sum(x["action"] == a for x in ok)
        sortie["niveaux"].append(dict(
            nom=niv["nom"], modele=niv["modele"], effort=niv["effort"], max_appels=niv["max_appels"],
            appels=chaine.appels[k], cout=round(sum(e["cout"] for e in es), 6),
            actions={a: compte(a) for a in ("acheter", "vendre", "attendre", "escalader")},
            echecs=sum(e["reponse"] is None for e in es),
            latence=round(statistics.median([e["latence"] for e in es if e["latence"]] or [0]), 1)))
    for v in "DE":
        for (s, i), d in journal[v].items():
            x = prod[s]
            sortie["journal"].append(dict(
                version=v, produit=s, t=x["bougies"][i].t + BOUGIE, position=d["position"],
                bot=x["dec"][i][0], conf_bot=round(x["dec"][i][2]), pourquoi=x["dec"][i][3],
                action=d["action"], part=round(100 * d["part"]), delai=round(d["delai"], 1),
                etapes=[dict(niveau=e["niveau"], reponse=e["reponse"], erreur=e["erreur"], cout=e["cout"]) for e in d["etapes"]]))
    sortie["journal"].sort(key=lambda d: (d["t"], d["produit"], d["version"]))
    return sortie


def estimation(prod, cal):
    nb = {s: len(x["hesite"]) for s, x in prod.items()}
    total = sum(len(x["plage"]) for x in prod.values())
    print(f"Décisions du bot sur la période de jugement : {total}")
    print(f"Hésitations : {nb} = {sum(nb.values())}, soit {sum(nb.values()) / total:.2%} (limite 2 %)")
    print("\nPar niveau d'escalade supposé (moyenne de 20 simulations gratuites) :")
    import shutil
    for titre, esc in (("prudent  (10 % / 15 % / 20 %)", [.10, .15, .20, 0]), ("central  (20 % / 25 % / 30 %)", [.20, .25, .30, 0]),
                       ("extrême  (60 % / 60 % / 60 %)", [.6, .6, .6, 0])):
        appels, couts = [0] * NB, [0.0] * NB
        for g in range(20):
            d = DOSSIER / "reponses" / "simulation" / "estim"
            shutil.rmtree(d, ignore_errors=True)
            c = Chaine(simulateur(esc, g), d)
            interroger(prod, c)
            for k in range(NB):
                appels[k] += c.appels[k] / 20
                couts[k] += sum(r["cout"] for r in c.memoire.values() if r["niveau"] == k) / 20
        print(f"  {titre} : " + " ; ".join(f"{NIVEAUX[k]['nom']} {appels[k]:.0f} appels {couts[k]:.3f} $" for k in range(NB)) + f" ; total {sum(couts):.2f} $")
    x = prod["BTC-USD"]
    i = min(x["hesite"])
    q = question(x["bougies"], x["ind"], i, x["dec"][i], 0.4)
    pire = [n["max_appels"] * cout_maximum(n, consigne(k) + q) for k, n in enumerate(NIVEAUX)]
    print("\nPire cas théorique (tous les appels permis, réponses les plus longues) : "
          + " ; ".join(f"{n['nom']} {p:.2f} $" for n, p in zip(NIVEAUX, pire)) + f" ; total {sum(pire):.2f} $, coupé à {BUDGET_MAX:.2f} $")
    print("\n--- Exemple de question ---\n" + consigne(0) + "\n\n" + q)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode not in ("estimation", "simulation", "essai", "reel"):
        raise SystemExit(__doc__)
    cal, prod = periode_test()
    if mode == "estimation":
        estimation(prod, cal)
        sys.exit()
    faux = mode == "simulation"
    chaine = Chaine(simulateur() if faux else client_reel(), DOSSIER / "reponses" / ("simulation/tout" if faux else "reel"))
    try:
        if mode == "essai":
            for (s, i), d in interroger(prod, chaine, ("D",), 5)["D"].items():
                print(s, json.dumps({k: v for k, v in d["etapes"][0].items() if k != "cle"}, ensure_ascii=False))
        else:
            r = tout_calculer(prod, cal, chaine, faux)
            f = DOSSIER / "resultats" / ("simulation.json" if faux else "resultats.json")
            f.write_text(json.dumps(r, ensure_ascii=False, separators=(",", ":")))
            for frais, x in r["frais"].items():
                print(frais, {v: (x[v]["gain"], x[v]["gain_apres_ia"]) for v in "ABCDE"}, "étages", x["etages"])
            for n in r["niveaux"]:
                print(n)
    except ArretFatal as e:
        print("ARRÊT :", e)
    print(f"Appels : {chaine.appels}  Dépense totale : {chaine.total:.4f} $")
