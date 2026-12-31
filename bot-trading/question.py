"""Fabrique la question posée à l'IA, et vérifie sa réponse.
L'IA ne voit ni le nom du produit, ni la date, ni le vrai prix : tout est ramené à une base 100."""
import json

from reglages import FRAIS_REFERENCE, NIVEAUX, PAUSE_IA, PERTE_JOUR_MAX, POSITION_MAX

ACTIONS = ["acheter", "vendre", "attendre", "escalader"]


def schema(niveau):
    """Format JSON imposé. Le dernier niveau n'a pas le droit d'escalader."""
    actions = ACTIONS if niveau < len(NIVEAUX) - 1 else ACTIONS[:3]
    return {"type": "object", "additionalProperties": False,
            "required": ["action", "taille_pct", "confiance", "raison"],
            "properties": {"action": {"type": "string", "enum": actions},
                           "taille_pct": {"type": "integer"}, "confiance": {"type": "integer"},
                           "raison": {"type": "string"}}}


def verifier(texte, niveau):
    """Renvoie la réponse si elle est parfaite, sinon None."""
    try:
        r = json.loads(texte)
    except (TypeError, ValueError):
        return None
    if not isinstance(r, dict) or set(r) != {"action", "taille_pct", "confiance", "raison"}:
        return None
    if r["action"] not in schema(niveau)["properties"]["action"]["enum"]:
        return None
    for k in ("taille_pct", "confiance"):
        if type(r[k]) is not int or not 0 <= r[k] <= 100:
            return None
    if not isinstance(r["raison"], str) or not 0 < len(r["raison"].strip()) <= 600:
        return None
    return r


def consigne(niveau):
    """Consigne fixe. Elle est identique pour les versions D et E, afin de partager les réponses."""
    dernier = niveau == len(NIVEAUX) - 1
    fin = ("Tu es le dernier niveau : tu dois trancher entre acheter, vendre et attendre."
           if dernier else
           "Si tu ne peux vraiment pas trancher, réponds « escalader » : un modèle plus puissant sera "
           "consulté. L'escalade coûte cher : ne la demande que si un avis plus poussé a de vraies "
           "chances de changer la décision. « attendre » est une bonne réponse, souvent la meilleure.")
    return f"""Tu aides un petit bot de trading dans une simulation : l'argent est fictif et aucun ordre réel ne part.
Le bot suit des règles fixes et te consulte seulement quand il hésite. Tu décides pour un seul produit, à l'achat seulement, sans levier.

Actions possibles :
- acheter : taille_pct = part du cash disponible à investir (0 à 100).
- vendre : taille_pct = part de la position actuelle à vendre (0 à 100).
- attendre : garder la position telle quelle ; l'ordre proposé par le bot est annulé. taille_pct = 0.
{'' if dernier else '- escalader : taille_pct = 0.' + chr(10)}
{fin}

À savoir :
- Ta décision reste en place jusqu'au prochain changement de signal du bot ou jusqu'à sa prochaine hésitation (au plus tôt dans {PAUSE_IA} bougies).
- Chaque ordre coûte {FRAIS_REFERENCE:.2%} du montant. Il passe à l'ouverture d'une bougie suivante, pas au prix affiché.
- Le code plafonne la position à {POSITION_MAX:.0%} du compte et vend tout si la perte du jour atteint {PERTE_JOUR_MAX:.0%}.
- confiance : de 0 à 100, à quel point tu es sûr. raison : une seule phrase courte, en français simple."""


def question(bougies, ind, i, decision, part_investie):
    """Tout ce que l'IA voit, calculé avec les bougies 0 à i seulement (rien après la décision)."""
    ordre, taille, conf, detail = decision
    base = bougies[i].c
    n = lambda x: round(100 * x / base, 2)
    recentes = bougies[max(0, i - 23):i + 1]
    heures = [n(bougies[j].c) for j in range(i - 12 * 47, i + 1, 12) if j >= 0]
    d = ind[i]
    mot = {1: "hausse", 0: "neutre", -1: "baisse"}
    donnees = {
        "prix_actuel": 100,
        "24_dernieres_bougies_de_5_min_[haut,bas,cloture]": [[n(b.h), n(b.l), n(b.c)] for b in recentes],
        "clotures_toutes_les_12_bougies_(48_points)": heures,
        "indicateurs": {
            "tendance": mot[d["votes"][0]], "ecart_moyennes_pct": round(100 * d["ecart"], 2),
            "elan": mot[d["votes"][1]], "elan_pct": round(100 * d["elan"], 2),
            "exces": mot[d["votes"][2]], "rsi": round(d["rsi"]),
            "agitation_par_rapport_a_la_normale": round(d["agitation"], 1)},
        "bot": {"ordre_propose": ordre, "taille_pct": round(100 * taille), "confiance": round(conf),
                "points_perdus": detail},
        # arrondi à 10 % : des situations presque identiques donnent la même question
        "position_actuelle_pct_du_compte": round(10 * part_investie) * 10,
    }
    return "Le bot hésite. Voici les données (base 100 = prix actuel, de la plus ancienne à la plus récente) :\n" + \
        json.dumps(donnees, ensure_ascii=False, separators=(",", ":"))


def avec_avis(texte, avis):
    """Niveau suivant : mêmes données, plus l'avis et le doute des niveaux précédents."""
    if not avis:
        return texte
    lignes = [f"- Niveau {k + 1} : action={a['action']}, taille_pct={a['taille_pct']}, "
              f"confiance={a['confiance']}, doute : {a['raison']}" for k, a in enumerate(avis)]
    return texte + "\n\nAvis des niveaux précédents, qui ont demandé ton aide :\n" + "\n".join(lignes)
