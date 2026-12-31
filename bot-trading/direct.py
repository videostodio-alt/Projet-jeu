"""Test en direct : relève les prix et prépare page_direct/direct.json.  python3 direct.py
Seuls comptent les prix à partir du 29/12/2026 : personne ne les connaissait en écrivant la version 2."""
import json
import shutil
import time
import urllib.request

from bot import decisions, indicateurs
from calibrer import FICHIER
from consignes_v2 import consigne_direct
from donnees import NAVIGATEUR, charger, telecharger
from reglages import BOUGIE, DOSSIER, FRAIS_TESTES, NIVEAUX, PRODUITS

DEBUT = 1798502400            # 29/12/2026 00:00 UTC, ne plus changer
NOMS = {"BTC-USD": ("Bitcoin", "cryptomonnaie"), "ETH-USD": ("Ether (Ethereum)", "cryptomonnaie"),
        "SPY": ("SPDR S&P 500 ETF (SPY)", "fonds qui suit les 500 grandes entreprises américaines"),
        "NVDA": ("NVIDIA (NVDA)", "action d'entreprise")}
DELAIS = [150, 240, 290, 290]  # une recherche web prend du temps


def un_an(s):
    """Clôtures journalières sur un an, et plus haut / plus bas."""
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{s}?range=1y&interval=1d"
    r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": NAVIGATEUR}), timeout=60))
    r = r["chart"]["result"][0]
    c = [x for x in r["indicators"]["quote"][0]["close"] if x is not None]
    return c, r["meta"].get("fiftyTwoWeekHigh"), r["meta"].get("fiftyTwoWeekLow")


def main():
    telecharger()
    p = json.loads(FICHIER.read_text())["parametres"]
    mot = {1: "hausse", 0: "neutre", -1: "baisse"}
    produits = {}
    for s, b in charger().items():
        ind = indicateurs(b, p)
        plage = [i for i in range(len(b)) if b[i].t >= DEBUT]
        dec = decisions(ind, plage)
        d, prix = ind[-1], b[-1].c
        jours, haut, bas = un_an(s)
        var = lambda n: round(100 * (prix / jours[-n - 1] - 1), 1) if len(jours) > n else None
        n = 365 if "-USD" in s else 251           # les cryptos cotent tous les jours
        produits[s] = dict(
            nom=NOMS[s][0], genre=NOMS[s][1], prix=round(prix, 2), releve=b[-1].t + BOUGIE,
            contexte=dict(
                prix_actuel_dollars=round(prix, 2), plus_haut_52_semaines=haut, plus_bas_52_semaines=bas,
                variation_pct={"1 semaine": var(n // 52), "1 mois": var(n // 12), "3 mois": var(n // 4), "1 an": round(100 * (prix / jours[0] - 1), 1)},
                clotures_30_derniers_jours=[round(x, 2) for x in jours[-30:]],
                clotures_toutes_les_heures=[round(b[i].c, 2) for i in range(len(b) - 1 - 12 * 35, len(b), 12)],
                signaux_du_bot=dict(tendance=mot[d["votes"][0]], elan=mot[d["votes"][1]], exces=mot[d["votes"][2]],
                                    rsi=round(d["rsi"]), agitation_par_rapport_a_la_normale=round(d["agitation"], 1))),
            bougies=[[b[i].t, round(b[i].o, 6), round(b[i].c, 6), dec[i][0], dec[i][1]] for i in plage])
        time.sleep(1)
    niveaux = [dict(nom=n["nom"] if k < 3 else "Opus effort haut", modele=n["modele"], effort="high" if k == 3 else "medium",
                    max_appels=n["max_appels"], delai=DELAIS[k],
                    # Coût API très approximatif : 15 000 tokens lus (pages web comprises), 3 recherches à 0,01 $
                    cout=round((15000 * n["prix_entree"] + [1500, 2500, 4000, 7000][k] * n["prix_sortie"]) / 1e6 + 0.03, 4))
               for k, n in enumerate(NIVEAUX)]
    sortie = dict(debut=DEBUT, maj=int(time.time()), frais=FRAIS_TESTES, produits=produits, niveaux=niveaux,
                  consignes=[consigne_direct(k) for k in range(4)])
    d = DOSSIER / "page_direct"
    (d / "direct.json").write_text(json.dumps(sortie, ensure_ascii=False, separators=(",", ":")))
    shutil.copy(DOSSIER / "page" / "moteur.js", d / "moteur.js")
    print({s: (x["prix"], len(x["bougies"])) for s, x in produits.items()})


if __name__ == "__main__":
    main()
