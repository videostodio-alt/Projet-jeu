# Bot de trading fictif avec chaîne d'IA

Argent 100 % fictif : aucun ordre réel, aucun courtier. Ce dossier est indépendant du jeu.

## L'idée
Un bot à règles fixes décide toutes les 5 minutes. Quand son score de confiance est trop bas, il demande
un avis à Haiku. Si Haiku ne sait pas trancher, **le code** interroge Sonnet, puis Opus, puis Opus à effort maximum.
Au moindre problème (réponse invalide, délai, plafond), le bot attend.

## Les fichiers
| Fichier | Rôle |
|---|---|
| `reglages.py` | tous les réglages : frais, limites de risque, plafonds, prix des modèles |
| `donnees.py` | télécharge et nettoie les prix Yahoo |
| `bot.py` | les signaux, le score de confiance, les hésitations |
| `moteur.py` | exécute les ordres fictifs et impose les limites de risque |
| `question.py` | ce que l'IA voit, et la vérification de sa réponse |
| `ia.py` | l'escalade, les plafonds, le coût réel, la mémoire sur disque |
| `fausses_ia.py` | fausses IA gratuites (tests et version C) |
| `calibrer.py` | règle le bot sur les premiers 60 %, puis fige le résultat |
| `lancer.py` | lance le test |
| `page.py` | prépare les données de la page |
| `page/index.html`, `page/moteur.js` | la page qui fait le test et montre les résultats |
| `tests.py`, `tests_page.js` | tests gratuits, dont des exemples calculés à la main |

## Deux façons de faire le test
**1. Sans clé API (celle qu'on utilise).** La page `page/` pose les questions aux vrais modèles avec le compte
Claude de la personne qui l'ouvre dans claude.ai. Elle contient le même moteur, en JavaScript.
```
python3 donnees.py             # télécharger les prix
python3 tests.py -v            # tests du code Python
python3 lancer.py simulation   # tout le test avec de fausses réponses
python3 page.py                # prépare les données de la page
node tests_page.js             # vérifie que la page calcule exactement comme Python
```
Différences avec l'API : pas d'effort « max » (le dernier niveau est Opus à l'effort « high »), pas de vrai compte
de tokens (le coût affiché est une estimation), et le format JSON est demandé puis vérifié par le code.

**2. Avec une clé API (facultatif, payant).** `python3 lancer.py estimation`, puis `essai`, puis `reel`.
La clé n'est jamais écrite dans un fichier.

## Version 2 : une IA qui prend position
En version 1, l'IA était consultée à des moments où le bot ne voulait rien faire : elle ne changeait presque rien.
- **En direct** (`python3 direct.py`, dossier `page_direct/`) : une décision par jour et par produit, avec le nom, les chiffres,
  l'histoire et l'actualité trouvée sur le web. Jugée seulement sur les prix à partir du 29/12/2026. C'est le vrai test.
- **Essai** (`python3 page.py v2`, dossier `page_v2/`) : mêmes dates de décembre, données anonymes, IA consultée à chaque ordre
  voulu par le bot et une fois par jour. Les résultats de décembre étaient déjà connus : cet essai ne prouve rien.
- Les consignes sont dans `consignes_v2.py`.
- Pour avancer le test en direct, relancer `python3 direct.py`, puis republier `page_direct/direct.json`.

## Expérience : et si le bot voyait l'avenir ?
`python3 oracle.py` calcule le gain maximum d'un bot qui triche et connaît les 6 prochaines bougies.
C'est un plafond théorique, impossible à atteindre en vrai.
`python3 graphique.py` compare le voyant, un investisseur chanceux et les autres techniques (page `page_voyant/`).

## Simplifications à connaître
- Période commune aux quatre produits, pour que la comparaison porte sur les mêmes jours.
- Les questions sont posées avec 0,05 % de frais ; les mêmes réponses sont rejouées à 0,02 % et 0,10 %.
- Dividendes ignorés (SPY et NVDA en ont versé un petit). Pas d'écart achat/vente en plus des frais.
- La limite de perte du jour déclenche une vente à la bougie suivante : la perte finale peut dépasser un peu 3 %.
- Acheter et garder investit 100 % du compte ; le bot est plafonné à 80 %.
