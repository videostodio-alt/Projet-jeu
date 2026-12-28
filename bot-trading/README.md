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
| `page.py`, `modele_page.html` | fabriquent la page de résultats |
| `tests.py` | tests gratuits, dont des exemples calculés à la main |

## Lancer
```
python3 donnees.py             # télécharger les prix
python3 tests.py -v            # tests, gratuit
python3 lancer.py estimation   # appels et coût prévus, gratuit
python3 lancer.py simulation   # tout le test avec de fausses réponses, gratuit
pip install anthropic          # seulement pour les vrais appels
python3 lancer.py essai        # 5 vrais appels Haiku
python3 lancer.py reel         # le vrai test
```
La clé API n'est jamais écrite dans un fichier. Les réponses payées sont gardées dans `reponses/reel/` :
relancer ne les repaie pas.

## Simplifications à connaître
- Période commune aux quatre produits, pour que la comparaison porte sur les mêmes jours.
- Les questions sont posées avec 0,05 % de frais ; les mêmes réponses sont rejouées à 0,02 % et 0,10 %.
- Dividendes ignorés (SPY et NVDA en ont versé un petit). Pas d'écart achat/vente en plus des frais.
- La limite de perte du jour déclenche une vente à la bougie suivante : la perte finale peut dépasser un peu 3 %.
- Acheter et garder investit 100 % du compte ; le bot est plafonné à 80 %.
