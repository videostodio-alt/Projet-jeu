# [Nom du jeu]

## Concept
[2-3 phrases : type de jeu, objectif, ce qui le rend fun]

## Stack
- Front : HTML / CSS / JavaScript vanilla (pas de framework sauf si on le décide)
- Données partagées : Firebase (plan gratuit, Realtime Database ou Firestore)
- Hébergement : Netlify
- Pas de backend maison, pas de Cloud Functions (plan gratuit uniquement)

## Structure
- index.html : page principale
- css/ : styles
- js/game.js : logique du jeu
- js/firebase.js : tout ce qui touche à Firebase (et rien d'autre)
- js/ui.js : affichage et menus
(Un fichier = un rôle. Garder les fichiers courts.)

## Règles de travail
- Une tâche à la fois. Expliquer le plan avant de modifier plusieurs fichiers.
- Ne modifier que les fichiers nécessaires, ne pas réécrire un fichier entier pour un petit changement.
- Code simple et commenté en français, on est deux étudiants et on veut comprendre.
- Ne jamais mettre de clés secrètes dans le code (le repo est public). Les règles de sécurité Firebase doivent être strictes.
- Une branche par personne ou par fonctionnalité, on fusionne quand ça marche.
- Après chaque étape qui marche : proposer un message de commit.

## Lancer le jeu
[ex : ouvrir index.html, ou `npx serve .`]

## Avancement
- [ ] Étape 1 : jeu solo qui marche
- [ ] Étape 2 : connexion Firebase
- [ ] Étape 3 : classement / stats partagées
- [ ] Étape 4 : pseudos / identification des joueurs
- [ ] Étape 5 : [multi en direct ?]
- [ ] Étape 6 : sécurité, polish, déploiement Netlify
