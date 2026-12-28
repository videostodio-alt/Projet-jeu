"""Fausses IA gratuites : elles servent à tester le code et à fabriquer la version C."""
import hashlib
import json
import random

from reglages import DELAI_HASARD

# Hypothèses pour ESTIMER le coût avant d'avoir la clé (pas des mesures) :
SORTIE_SUPPOSEE = [600, 1200, 2500, 10000]    # tokens de réponse + réflexion, par niveau
ESCALADE_SUPPOSEE = [0.20, 0.25, 0.30, 0.0]
CAR_PAR_TOKEN = 2.2                           # beaucoup de chiffres : peu de caractères par token


def simulateur(escalade=ESCALADE_SUPPOSEE, graine=0):
    """Répond toujours pareil à la même question, comme le ferait une réponse gardée sur disque."""
    def appeler(niv, sys, texte, sch):
        k = ["Haiku", "Sonnet", "Opus", "Opus max"].index(niv["nom"])
        r = random.Random(hashlib.sha256(f"{graine}{k}{texte}".encode()).hexdigest())
        action = "escalader" if r.random() < escalade[k] else r.choice(["acheter", "vendre", "attendre"])
        taille = r.randint(10, 100) if action in ("acheter", "vendre") else 0
        rep = dict(action=action, taille_pct=taille, confiance=r.randint(20, 90),
                   raison="Réponse de test, inventée par le simulateur.")
        return dict(texte=json.dumps(rep), arret="end_turn", latence=[4, 10, 25, 120][k],
                    usage=dict(input_tokens=int((len(sys) + len(texte)) / CAR_PAR_TOKEN),
                               output_tokens=SORTIE_SUPPOSEE[k]))
    return appeler


def au_hasard(graine):
    """Version C : action au hasard (1 chance sur 3 chacune), taille au hasard."""
    r = random.Random(graine)

    def avis(version, nom, i, compte):
        return r.choice(["acheter", "vendre", "attendre"]), r.randint(1, 100) / 100, DELAI_HASARD
    return avis
