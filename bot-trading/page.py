"""Fabrique la page de résultats :  python3 page.py [simulation|resultats]
Les textes (verdict, conclusion) sont écrits à la main dans resultats/textes.json après lecture des chiffres."""
import json
import sys

from reglages import DOSSIER

nom = sys.argv[1] if len(sys.argv) > 1 else "resultats"
r = json.loads((DOSSIER / "resultats" / f"{nom}.json").read_text())
if r["simule"]:
    t = "Texte de démonstration"
    r["textes"] = dict(titre="Le verdict s'affichera ici", verdict=[t], niveaux=t, hasard=t, conclusion=[t])
else:
    r["textes"] = json.loads((DOSSIER / "resultats" / "textes.json").read_text())
# Coût de chaque niveau pour la version E seule (une même question comptée une fois)
vus = {}
for j in r["journal"]:
    if j["version"] == "E":
        for e in j["etapes"]:
            vus[(j["produit"], j["t"], e["niveau"])] = e
r["cout_niveaux_E"] = [sum(e["cout"] for e in vus.values() if e["niveau"] == k) for k in range(4)]
texte = json.dumps(r, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
(DOSSIER / "resultats" / f"page_{nom}.html").write_text((DOSSIER / "modele_page.html").read_text().replace("__DONNEES__", texte))
print("Page écrite :", DOSSIER / "resultats" / f"page_{nom}.html")
