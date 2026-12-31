"""Tous les réglages au même endroit. Argent 100 % fictif : aucun ordre réel n'est envoyé."""
from pathlib import Path

DOSSIER = Path(__file__).parent
PRODUITS = ["BTC-USD", "ETH-USD", "SPY", "NVDA"]
CAPITAL = 10_000.0            # dollars fictifs par produit
BOUGIE = 300                  # une bougie = 5 minutes = 300 secondes
PART_REGLAGE = 0.60           # 60 % pour régler, 40 % pour juger

FRAIS_TESTES = [0.0002, 0.0005, 0.0010]   # 0,02 % / 0,05 % / 0,10 % par ordre
FRAIS_REFERENCE = 0.0005                  # frais utilisés pour poser les questions à l'IA

# --- Limites de risque : imposées par le code, l'IA ne peut pas les dépasser ---
POSITION_MAX = 0.80           # jamais plus de 80 % du compte investi par un achat
PERTE_JOUR_MAX = 0.03         # -3 % dans la journée : on vend tout, plus d'achat jusqu'au lendemain

# --- Hésitation ---
PAUSE_IA = 12                 # au moins 12 bougies (1 h) entre deux questions sur un même produit
CIBLE_APPELS = 0.008          # on vise 0,8 % des décisions (la limite demandée est 2 %)

# --- Les 4 niveaux d'IA. Prix en $ par million de tokens, lus le 28/12/2026 sur
# https://platform.claude.com/docs/en/about-claude/pricing
# "effort" : medium est la valeur normale (par défaut) de ces modèles.
NIVEAUX = [
    dict(nom="Haiku",    modele="claude-haiku-5-5",  effort="medium", max_appels=200,
         prix_entree=0.10, prix_sortie=0.50,  max_tokens=3000,  delai=60),
    dict(nom="Sonnet",   modele="claude-sonnet-5-6", effort="medium", max_appels=40,
         prix_entree=2.00, prix_sortie=10.00, max_tokens=4000,  delai=120),
    dict(nom="Opus",     modele="claude-opus-5-6",   effort="medium", max_appels=10,
         prix_entree=4.00, prix_sortie=20.00, max_tokens=7000,  delai=240),
    dict(nom="Opus max", modele="claude-opus-5-6",   effort="max",    max_appels=3,
         prix_entree=4.00, prix_sortie=20.00, max_tokens=20000, delai=600),
]
BUDGET_MAX = 5.00             # dollars réels, pour tout le test

TIRAGES_HASARD = 200
DELAI_HASARD = 10.0           # secondes : la fausse IA "réfléchit" aussi un peu
