"""Prépare la page qui fait le test sans clé API :  python3 page.py
Écrit page/marche.json (prix et moments d'hésitation) et page/base.json (versions A, B, C, déjà calculées)."""
import json

from fausses_ia import CAR_PAR_TOKEN, au_hasard
from lancer import DEPART, periode_test, version
from question import consigne, question
from reglages import BOUGIE, DOSSIER, FRAIS_TESTES, NIVEAUX, TIRAGES_HASARD

FORMAT = ('\n\nRéponds avec un seul objet JSON et rien d\'autre (ni texte autour, ni balises), exactement sous cette forme :\n'
          '{"action":"%s","taille_pct":0,"confiance":50,"raison":"une phrase"}\n'
          'taille_pct et confiance sont des nombres entiers de 0 à 100.\n\n')
# Un artifact ne propose pas l'effort "max" : le dernier niveau y tourne à l'effort le plus haut permis, "high".
EFFORTS = ["medium", "medium", "medium", "high"]
SORTIES = [600, 1200, 2500, 5000]      # tokens de réponse SUPPOSÉS : un artifact ne donne pas le vrai compte


def main():
    cal, prod = periode_test()
    lignes, moments = [], []
    for s, x in prod.items():
        for i in x["plage"]:
            b, (ordre, taille, conf, detail) = x["bougies"][i], x["dec"][i]
            h = -1
            if i in x["hesite"]:
                h = len(moments)
                q = question(x["bougies"], x["ind"], i, x["dec"][i], 0.0)
                debut, fin = q.rsplit(":0}", 1)
                assert fin == "" and debut.endswith('compte"')
                moments.append(dict(produit=s, t=b.t + BOUGIE, bot=ordre, conf_bot=round(conf), pourquoi=detail, q=debut + ":@}"))
            lignes.append([s, b.t, round(b.o, 6), round(b.c, 6), ordre, taille, h])
    lignes.sort(key=lambda l: (l[1], l[0]))
    base = dict(calibrage=dict(coupure=cal["coupure"], fin=cal["fin"]), capital=DEPART, decisions=len(lignes), moments=moments,
                consignes=[consigne(k) + FORMAT % ("acheter|vendre|attendre" + ("|escalader" if k < 3 else "")) for k in range(4)],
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
    d = DOSSIER / "page"
    ecrire = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    (d / "marche.json").write_text("[\n" + ",\n".join(map(ecrire, lignes)) + "\n]")
    (d / "base.json").write_text(ecrire(base))
    print(len(lignes), "bougies,", len(moments), "moments")


if __name__ == "__main__":
    main()
