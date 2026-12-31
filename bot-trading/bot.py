"""Le bot à règles fixes (gratuit) et son score de confiance.

À chaque clôture de bougie, trois signaux votent -1 (baisse), 0 (neutre) ou +1 (hausse) :
  - tendance : moyenne mobile rapide au-dessus ou au-dessous de la lente ;
  - élan     : le prix a-t-il nettement bougé récemment, comparé à son agitation normale ;
  - excès    : RSI. Trop monté = -1 (risque de repli), trop baissé = +1 (rebond possible).
Somme >= 2 : acheter. Somme <= -1 : vendre. Sinon : ne rien changer.
Aucun calcul ne regarde après la bougie en cours.
"""
from math import sqrt

GRILLE = [dict(rapide=r, lente=l, elan=e, k=k)
          for r, l in ((12, 48), (24, 96), (48, 192), (96, 288), (144, 576))
          for e in (12, 48, 144) for k in (0.5, 1.0, 1.5)]
GROSSE, PETITE = 0.80, 0.40     # taille d'achat : grosse si marché calme, petite s'il est agité


def _ema(x, n):
    a, m, out = 2 / (n + 1), x[0], []
    for v in x:
        m += a * (v - m)
        out.append(m)
    return out


def indicateurs(bougies, p):
    """Calcule tout, bougie par bougie, uniquement avec le passé."""
    c = [b.c for b in bougies]
    r = [0.0] + [y / x - 1 for x, y in zip(c, c[1:])]
    rapide, lente = _ema(c, p["rapide"]), _ema(c, p["lente"])
    vol_courte = [sqrt(v) for v in _ema([x * x for x in r], 12)]
    vol_longue = [sqrt(v) for v in _ema([x * x for x in r], 864)]
    hausse, baisse = _ema([max(x, 0) for x in r], 27), _ema([max(-x, 0) for x in r], 27)
    out = []
    for i in range(len(c)):
        e = p["elan"]
        elan = c[i] / c[i - e] - 1 if i >= e else 0.0
        seuil = p["k"] * vol_longue[i] * sqrt(e)
        rsi = 100 * hausse[i] / (hausse[i] + baisse[i]) if hausse[i] + baisse[i] else 50.0
        votes = (1 if rapide[i] > lente[i] else -1,
                 1 if elan > seuil else -1 if elan < -seuil else 0,
                 1 if rsi < 30 else -1 if rsi > 70 else 0)
        ratio = vol_courte[i] / vol_longue[i] if vol_longue[i] else 1.0
        out.append(dict(votes=votes, ecart=rapide[i] / lente[i] - 1, elan=elan, rsi=rsi, agitation=ratio))
    return out


def confiance(votes, agitation, enjeu):
    """Score de 0 à 100. On retire des points pour trois raisons mesurables :
      jusqu'à 40 : signaux qui se contredisent (autant de votes pour que contre = 40) ;
      jusqu'à 30 : agitation anormale (1x la normale = 0 point, 3x ou plus = 30) ;
      jusqu'à 30 : grosse position en jeu (80 % du compte = 30)."""
    plus, moins = votes.count(1), votes.count(-1)
    contra = 40 * min(plus, moins) / max(plus, moins, 1)
    agit = 30 * min(max((agitation - 1) / 2, 0), 1)
    gros = 30 * min(enjeu / GROSSE, 1)
    return 100 - contra - agit - gros, dict(contradiction=round(contra), agitation=round(agit), enjeu=round(gros))


def decisions(ind, plage):
    """Suit le bot sur une plage. Renvoie {i: (ordre, taille, confiance, détail)}.

    L'ordre n'apparaît qu'au moment où le signal CHANGE ; le reste du temps le bot attend.
    La position suivie ici est celle, théorique, du bot : ainsi les moments d'hésitation
    dépendent du marché seulement, et sont les mêmes pour toutes les versions comparées."""
    pos, out = 0.0, {}
    for i in plage:
        d = ind[i]
        somme, ordre, taille = sum(d["votes"]), "attendre", 0.0
        if pos == 0 and somme >= 2:
            ordre, taille = "acheter", GROSSE if d["agitation"] < 1 else PETITE
        elif pos > 0 and somme <= -1:
            ordre, taille = "vendre", 1.0
        enjeu = taille if ordre == "acheter" else pos
        conf, detail = confiance(d["votes"], d["agitation"], enjeu)
        pos = taille if ordre == "acheter" else 0.0 if ordre == "vendre" else pos
        out[i] = (ordre, taille, conf, detail)
    return out


def hesitations(dec, seuil, pause):
    """Moments où la confiance passe sous le seuil, espacés d'au moins `pause` bougies."""
    out, dernier = set(), None
    for i, (_, _, conf, _) in dec.items():
        if conf < seuil and (dernier is None or i - dernier >= pause):
            out.add(i)
            dernier = i
    return out
