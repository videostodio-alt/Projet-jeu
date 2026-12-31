"""Télécharge les prix chez Yahoo et les nettoie. Un prix manquant est SUPPRIMÉ, jamais inventé."""
import json
import time
import urllib.request
from collections import namedtuple

from reglages import BOUGIE, DOSSIER, PART_REGLAGE, PRODUITS

Bougie = namedtuple("Bougie", "t o h l c")   # heure de début, ouverture, haut, bas, clôture
NAVIGATEUR = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"


def telecharger():
    (DOSSIER / "donnees").mkdir(exist_ok=True)
    for s in PRODUITS:
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{s}?range=60d&interval=5m"
        req = urllib.request.Request(url, headers={"User-Agent": NAVIGATEUR})
        brut = urllib.request.urlopen(req, timeout=60).read()
        (DOSSIER / "donnees" / f"{s}.json").write_bytes(brut)
        time.sleep(1)


def nettoyer(brut):
    """Garde seulement les bougies complètes et cohérentes, dans l'ordre."""
    r = brut["chart"]["result"][0]
    q = r["indicators"]["quote"][0]
    fin = r["meta"].get("regularMarketTime", r["timestamp"][-1])
    sortie = []
    for t, o, h, l, c in zip(r["timestamp"], q["open"], q["high"], q["low"], q["close"]):
        if None in (o, h, l, c) or min(o, h, l, c) <= 0:
            continue                     # trou dans les données
        if t % BOUGIE or t + BOUGIE > fin:
            continue                     # bougie encore en cours : elle n'est pas finie
        if sortie and t <= sortie[-1].t:
            continue                     # doublon
        sortie.append(Bougie(t, o, h, l, c))
    return sortie


def charger():
    """Renvoie {produit: [bougies]} sur la période commune aux quatre produits."""
    tout = {}
    for s in PRODUITS:
        f = DOSSIER / "donnees" / f"{s}.json"
        if not f.exists():
            raise SystemExit("Données absentes : lance d'abord  python3 donnees.py")
        tout[s] = nettoyer(json.loads(f.read_text()))
    return tout


def periode(tout):
    """Début commun, coupure à 60 %, fin commune (en secondes Unix)."""
    debut = max(b[0].t for b in tout.values())
    fin = min(b[-1].t for b in tout.values())
    coupure = int(debut + (fin - debut) * PART_REGLAGE) // 3600 * 3600
    return debut, coupure, fin


def indices(bougies, t0, t1):
    """Numéros des bougies telles que t0 <= t < t1."""
    ids = [i for i, b in enumerate(bougies) if t0 <= b.t < t1]
    return range(ids[0], ids[-1] + 1)


if __name__ == "__main__":
    telecharger()
    for s, b in charger().items():
        sauts = max((abs(y.c / x.c - 1), y.t) for x, y in zip(b, b[1:]))
        print(f"{s}: {len(b)} bougies, plus gros saut entre deux clôtures {sauts[0]:.1%} "
              f"({time.strftime('%d/%m %H:%M', time.gmtime(sauts[1]))} UTC)")
