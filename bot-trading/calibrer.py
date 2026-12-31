"""Règle le bot et le seuil d'hésitation sur les premiers 60 % SEULEMENT, puis fige le tout."""
import json
import sys

from bot import GRILLE, decisions, hesitations, indicateurs
from donnees import charger, indices, periode
from moteur import Compte, jouer
from reglages import CAPITAL, CIBLE_APPELS, DOSSIER, FRAIS_REFERENCE, PAUSE_IA

FICHIER = DOSSIER / "resultats" / "calibrage.json"


def preparer(bougies, p, t0, t1):
    ind = indicateurs(bougies, p)
    plage = indices(bougies, t0, t1)
    return dict(bougies=bougies, plage=plage, ind=ind, dec=decisions(ind, plage), hesite=set())


def calibrer():
    tout = charger()
    debut, coupure, fin = periode(tout)
    essais = []
    for p in GRILLE:
        prod = {s: preparer(b, p, debut, coupure) for s, b in tout.items()}
        comptes = {("B", s): Compte(FRAIS_REFERENCE) for s in prod}
        jouer(prod, comptes)
        gain = sum(c.valeur() - CAPITAL for c in comptes.values())
        essais.append((gain, sum(c.ordres for c in comptes.values()), p, prod))
    # Un bot qui ne fait presque rien n'apprend rien : au moins 40 ordres sur la période de réglage.
    gain, ordres, p, prod = max((e for e in essais if e[1] >= 40), key=lambda e: e[0])
    total = sum(len(x["plage"]) for x in prod.values())
    part = lambda s: sum(len(hesitations(x["dec"], s, PAUSE_IA)) for x in prod.values()) / total
    seuil = max(s / 2 for s in range(0, 201) if part(s / 2) <= CIBLE_APPELS)
    return dict(debut=debut, coupure=coupure, fin=fin, parametres=p, seuil_confiance=seuil,
                gain_reglage=round(gain, 2), ordres_reglage=ordres, part_hesitation_reglage=part(seuil),
                decisions_reglage=total, combinaisons=len(GRILLE),
                gains_grille=sorted(round(e[0]) for e in essais))


if __name__ == "__main__":
    if FICHIER.exists() and "--refaire" not in sys.argv:
        raise SystemExit("Calibrage déjà figé : on n'y retouche plus.")
    r = calibrer()
    FICHIER.parent.mkdir(exist_ok=True)
    FICHIER.write_text(json.dumps(r, indent=1))
    print(json.dumps(r, indent=1))
