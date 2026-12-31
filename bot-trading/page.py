"""Prépare la page qui fait le test sans clé API :  python3 page.py        (version 1, dans page/)
                                                python3 page.py v2     (essai version 2, dans page_v2/)
Écrit marche.json (prix et moments où l'IA est consultée) et base.json (versions A, B, C, déjà calculées)."""
import json
import shutil
import sys

from consignes_v2 import consigne_essai
from fausses_ia import CAR_PAR_TOKEN, au_hasard
from lancer import DEPART, periode_test, version
from question import consigne, question
from reglages import BOUGIE, DOSSIER, FRAIS_TESTES, NIVEAUX, PAUSE_IA, TIRAGES_HASARD

FORMAT = ('\n\nRéponds avec un seul objet JSON et rien d\'autre (ni texte autour, ni balises), exactement sous cette forme :\n'
          '{"action":"%s","taille_pct":0,"confiance":50,"raison":"une phrase"}\n'
          'taille_pct et confiance sont des nombres entiers de 0 à 100.\n\n')
# Un artifact ne propose pas l'effort "max" : le dernier niveau y tourne à l'effort le plus haut permis, "high".
EFFORTS = ["medium", "medium", "medium", "high"]
SORTIES = [600, 1200, 2500, 5000]      # tokens de réponse SUPPOSÉS : un artifact ne donne pas le vrai compte


def moments_v2(x):
    """Version 2 : l'IA est consultée à chaque ordre voulu par le bot, et une fois par jour (15 h UTC)."""
    out = {i for i in x["plage"] if x["dec"][i][0] != "attendre"}
    jours = set()
    for i in x["plage"]:
        jour, heure = divmod(x["bougies"][i].t, 86400)
        if heure >= 15 * 3600 and jour not in jours:
            jours.add(jour)
            if not any(abs(i - j) < PAUSE_IA for j in out):
                out.add(i)
    return out


def main(v2=False):
    cal, prod = periode_test()
    if v2:
        for x in prod.values():
            x["hesite"] = moments_v2(x)
    lignes, moments = [], []
    for s, x in prod.items():
        for i in x["plage"]:
            b, (ordre, taille, conf, detail) = x["bougies"][i], x["dec"][i]
            h = -1
            if i in x["hesite"]:
                h = len(moments)
                q = question(x["bougies"], x["ind"], i, x["dec"][i], 0.0)
                if v2:
                    q = q.replace("Le bot hésite. Voici", "Voici", 1)
                debut, fin = q.rsplit(":0}", 1)
                assert fin == "" and debut.endswith('compte"')
                moments.append(dict(produit=s, t=b.t + BOUGIE, bot=ordre, conf_bot=round(conf), pourquoi=detail, q=debut + ":@}"))
            lignes.append([s, b.t, round(b.o, 6), round(b.c, 6), ordre, taille, h])
    lignes.sort(key=lambda l: (l[1], l[0]))
    base = dict(calibrage=dict(coupure=cal["coupure"], fin=cal["fin"]), capital=DEPART, decisions=len(lignes), moments=moments,
                version=2 if v2 else 1,
                consignes=[consigne_essai(k) for k in range(4)] if v2 else [consigne(k) + FORMAT % ("acheter|vendre|attendre" + ("|escalader" if k < 3 else "")) for k in range(4)],
                car_par_token=CAR_PAR_TOKEN, frais={},
                niveaux=[dict({c: n[c] for c in ("nom", "modele", "max_appels", "prix_entree", "prix_sortie", "delai")},
                              effort=e, sortie=t) for n, e, t in zip(NIVEAUX, EFFORTS, SORTIES)])
    base["niveaux"][3]["nom"] = "Opus effort haut"
    for f in FRAIS_TESTES:
        tirages = sorted((version(prod, "C", f, au_hasard(g), courbe=False)["gain"], g) for g in range(TIRAGES_HASARD))
        gains = [g for g, _ in tirages]
        c = version(prod, "C", f, au_hasard(tirages[TIRAGES_HASARD // 2][1]))
        c.update(gain=round((gains[99] + gains[100]) / 2, 2), tirages=gains)
        base["frais"][str(f)] = dict(A=version(prod, "A", f), B=version(prod, "B", f), C=c)
    d = DOSSIER / ("page_v2" if v2 else "page")
    d.mkdir(exist_ok=True)
    if v2:                              # même page et même moteur que la version 1
        for f in ("index.html", "moteur.js"):
            shutil.copy(DOSSIER / "page" / f, d / f)
    ecrire = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    (d / "marche.json").write_text("[\n" + ",\n".join(map(ecrire, lignes)) + "\n]")
    (d / "base.json").write_text(ecrire(base))
    print(len(lignes), "bougies,", len(moments), "moments")


if __name__ == "__main__":
    main("v2" in sys.argv[1:])
