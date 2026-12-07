# CLAUDE.md — L'épopée de Pablo

## Équipe
Projet fait à deux (Zelda et Mario), avec Claude.

## Règles de travail
- Une tâche à la fois. Expliquer le plan avant de modifier plusieurs fichiers.
- Ne modifier que les fichiers nécessaires, ne pas réécrire un fichier entier pour un petit changement.
- Code simple et commenté en français : on est deux étudiants et on veut comprendre.
- **Le dépôt est public** : ne jamais mettre de clé secrète dans le code. Les règles de sécurité Firebase doivent être strictes.
- Une branche par personne ou par fonctionnalité ; on fusionne dans `main` quand ça marche.
- Après chaque étape qui marche : proposer un message de commit.
- On avance par petites étapes testables : une étape = une chose visible à vérifier sur un téléphone.
- On valide le plan d'une étape avec Zelda et Mario avant de la coder.

## Statut
- [x] Concept, maquettes, plan validés
- [x] **Le jeu est un clicker/idle au format iPhone.** La scène du village de la maquette v3 sert à l'**intro cinématique**
- [x] Étapes 0 à 3 faites : socle, écran clicker, employés et revenu par seconde, sauvegarde locale
- Version jouable publiée (artefact privé, pour tester sur téléphone) : https://claude.ai/artifact/DZHJrQ7p6RZKJa8eTLi9G2
- [ ] Étape 4 suivante : intro cinématique
- [ ] Mise en ligne Netlify (avec le compte de l'équipe)

---

## Concept
- **Nom (provisoire)** : L'épopée de Pablo
- **Genre** : **clicker / idle solo** au format iPhone (dans l'esprit des jeux incrémentaux, avec un design à nous), plus un classement partagé et des stats mondiales.
- **Structure** : une **intro cinématique** animée en pixel art (le village avant et après l'incendie), puis l'**écran de jeu clicker**. Plus tard, d'autres cinématiques courtes aux moments clés de l'histoire.
- **Stack** : HTML / CSS / JavaScript vanilla (modules ES, pas de framework sauf décision commune), Firebase (plan gratuit Spark : Firestore ou Realtime Database), Netlify. **Pas de backend maison, pas de Cloud Functions** (plan gratuit uniquement).
- **Style** : pixel art détaillé et réaliste, police pixel, `image-rendering: pixelated` partout. On ne fait jamais de lissage ni de coins arrondis.
- **Niveau graphique exigé** : au moins celui des exemples fournis par l'équipe : scènes riches en détails, éclairage (torches, fenêtres allumées, halos), profondeur, ambiance par lieu et par heure, personnages contourés et ombrés, ombres au sol, cadres dorés pour les éléments d'interface. Tout est dessiné par Claude (voir « Graphismes »).
- **Cinématiques** : scènes fixes en 2D de face (comme le village de la maquette v3), animées : personnages qui marchent, feu, fumée, dialogues. On peut toujours les passer.
- **Plateforme** : **mobile d'abord**, **vertical uniquement**. Le PC sera adapté plus tard.

### Histoire
- Pablo a 15 ans. Sa famille de cultivateurs pauvres vit dans un village colombien.
- **Intro** : un méga-incendie détruit les maisons et les récoltes de tout le village. La cause reste inconnue : c'est un mystère révélé plus tard.
- Pablo ramasse des plantes en forêt et les vend au marché. Il découvre qu'une plante se vend bien mieux que les autres et a des effets « spéciaux ».
- Au début, le joueur doit sentir qu'il fait le bien : il nourrit sa famille, emploie des villageois ruinés, et les clients sont plus heureux.
- **Puis ça dérape**, progressivement : l'argent, les rivaux et les choix de Pablo changent le village et ses proches.
- **Ton** : humoristique et décalé, même quand l'histoire s'assombrit. Les **PNJ sont drôles** : chacun a un tic, une obsession ou une phrase fétiche, et les dialogues sont courts et percutants (format mobile).

### Règles de contenu (à respecter dans tout le code et les textes)
- Le jeu **ne nomme JAMAIS** le produit.
- Le raffinage reste **abstrait** : on n'utilise que des noms de paliers, de machines et des icônes. Aucun vrai procédé, ingrédient ni produit chimique.

### Gameplay (clicker)
- **Écran principal** :
  - le **gros produit** au centre d'une scène, qu'on touche pour gagner de l'argent (nombres qui s'envolent, petites feuilles) ;
  - en dessous, les listes **Équipe** (employés et installations qui rapportent par seconde) et **Améliorations** (achat unique), puis **Stats**.
- **Économie** :
  - 1 seule monnaie (le $) ;
  - le coût d'un employé augmente de 15 % à chaque achat ;
  - les améliorations multiplient le toucher, un type d'employé ou tout.
- **Paliers du produit** : ce sont des améliorations spéciales qui changent le sprite et multiplient tous les gains. Noms provisoires : plante sauvage → feuilles triées → extrait I → extrait II → … → cristal pur.
- **Équipe** (provisoire) : cueilleur → trieuse → séchoir → atelier → camionnette → entrepôt → … jusqu'à l'espace.
- **Actions à la main** : toucher reste toujours possible, mais devient vite négligeable face aux employés.
- **Classement** et stats mondiales : le détail est décidé plus tard.

## Mobile d'abord (règles d'interface)
- Tout est conçu pour un téléphone en **portrait, 360 à 430 px de large**. Le PC n'est qu'un écran plus grand.
- Disposition de haut en bas : **HUD** (argent, revenu/s) → **zone à toucher** (décor + produit + palier) → **contenu de l'onglet** (défilable) → **barre d'onglets en bas** (Équipe, Améliorations, Stats ; plus tard Journal, Classement).
- Toucher le produit : `pointerdown` (réaction immédiate), `touch-action: manipulation` partout pour éviter le zoom au double toucher.
- Zones tactiles **≥ 48 px**. Pas de survol (hover) nécessaire pour comprendre quelque chose.
- On utilise `100dvh` et `env(safe-area-inset-*)` (encoches), on bloque le zoom involontaire, et on tient compte de l'orientation.
- Performance mobile : interface DOM mise à jour 10 fois par seconde au maximum ; listes reconstruites seulement quand elles changent ; effets limités en nombre. Les cinématiques utilisent un `<canvas>` en 192 × 200 px agrandi.
- Sauvegarde fréquente (`visibilitychange` / `pagehide`), car sur mobile la page peut être tuée à tout moment.
- Plus tard : installable en PWA (manifest + icône), éventuellement hors-ligne.

## Graphismes : Claude dessine tout
- Tous les visuels (décors, personnages, icônes, interface) sont **produits par Claude** avec des scripts Python + Pillow dans `outils/art/`. Chaque script exporte des PNG dans `assets/`.
- Les scripts sont **déterministes** (graine fixe) : relancer un script redonne exactement la même image. On ne retouche jamais un PNG à la main : on modifie le script.
- Niveau visé : celui de la maquette v3, puis plus haut à chaque scène : lumières, matières, détails d'ambiance, PNJ expressifs.
- Conventions : scène de cinématique de **192 × 200 px**, décor de la zone à toucher de **192 × 120 px**, produit de **40 × 40 px**. Personnages d'environ **12 × 20 px**, avec contour sombre, ombrage d'un côté et ombre au sol. Icônes de **12 à 16 px**. Une palette commune par lieu et par moment de la journée.
- Animations : feuilles de sprites (marche ~4 images, attente ~2 images), décrites en données.

---

## Architecture : le contenu est dans les données, pas dans le moteur
Le jeu va beaucoup grossir (événements, animations, zones, conquête spatiale). Règle d'or :
**ajouter un palier, un employé, une machine, un lieu ou un événement = ajouter une entrée dans `data/`, sans toucher à `js/engine/`.**

- Le **moteur** ne connaît que des concepts génériques : *ressource*, *machine* (entrée → sortie à un débit), *employé* (fait tourner un rôle), *lieu*, *condition*, *effet*, *événement*.
- Les **données** décrivent tout le contenu concret, avec des identifiants texte (`"feuilles"`, `"cueilleur"`, `"foret"`).
- Les **conditions** et les **effets** sont de petits objets déclaratifs interprétés par le moteur, par exemple :
  `{ si: { argentMin: 5000 }, alors: [{ debloquer: "lieu:ville" }, { message: "intro_ville" }] }`.
  Un *nouveau type* de condition ou d'effet = une fonction ajoutée dans un registre (`conditions.js` / `effets.js`). C'est le seul cas où on touche au moteur.
- Au démarrage, `registry.js` charge et **valide** toutes les données : identifiants uniques, références existantes. En cas d'erreur, il affiche un message clair dans la console.
- Les modules communiquent par un petit **bus d'événements** (`bus.emit("vente", …)`). L'interface, les stats et Firebase écoutent sans que le moteur les connaisse.
- L'état du jeu est **un seul objet sérialisable** (`state`), sauvegardé dans `localStorage` avec un numéro de version pour migrer les anciennes sauvegardes.
- La logique (tick économique) est séparée de l'affichage (rendu canvas + interface DOM). Le tick tourne à pas fixe, ce qui permet de calculer facilement la progression hors-ligne.
- Les nombres sont formatés via une seule fonction (`1,2 k`, `3,4 M`, `5,6 Md`…).

### Structure de fichiers
C'est le principe « un fichier = un rôle, fichiers courts » de départ, découpé plus finement pour que le contenu reste dans `data/`. Tout ce qui touche à Firebase ira dans `js/net/` (et rien d'autre).
```
/
├─ index.html               # écran de jeu (mobile d'abord)
├─ maquette.html            # maquette v3 (référence visuelle, scène du village)
├─ netlify.toml
├─ css/
│  ├─ base.css              # variables, polices pixel, règles de base
│  └─ ui.css                # HUD, zone à toucher, cartes, onglets
├─ js/
│  ├─ main.js               # démarrage : données → état → économie → interface → boucle
│  ├─ engine/               # MOTEUR GÉNÉRIQUE : aucun contenu en dur
│  │  ├─ registry.js        # charge + valide data/*
│  │  ├─ state.js           # état initial (un seul objet sérialisable)
│  │  ├─ economy.js         # coûts, revenus, toucher, achats
│  │  ├─ conditions.js      # registre des types de conditions
│  │  ├─ effects.js         # registre des types d'effets
│  │  ├─ loop.js            # boucle (tick fixe + rendu limité)
│  │  ├─ save.js            # localStorage + versions
│  │  ├─ bus.js             # émetteur d'événements
│  │  └─ format.js          # nombres à la française (k, M, Md…)
│  ├─ ui/                   # interface DOM générée à partir des données
│  │  ├─ hud.js  clicker.js  shop.js  stats.js  tabs.js
│  ├─ cinematic/            # (étape 4) lecteur de cinématiques canvas
│  └─ net/                  # (phase B) Firebase
├─ data/                    # TOUT LE CONTENU (modules ES : `export default [...]`)
│  ├─ tiers.js              # paliers du produit
│  ├─ buildings.js          # employés et installations
│  ├─ upgrades.js           # améliorations (conditions + effets)
│  ├─ balance.js            # constantes d'équilibrage
│  └─ story.js              # (étape 4) cinématiques et dialogues
├─ assets/                  # PNG générés par outils/art (ne pas retoucher à la main)
│  ├─ scenes/  sprites/  icons/
└─ outils/
   ├─ art/                  # pixel.py (bibliothèque) + un script par lot d'images (clicker.py…)
   └─ maquette/             # générateur de maquette.html
```

### Firebase (prévu)
- Auth **anonyme** et pseudo choisi par le joueur.
- Firestore :
  - `players/{uid}` : pseudo, fortune, palier max, date de mise à jour.
  - `stats/global` : compteurs mondiaux, incrémentés.
- Écritures **groupées** (toutes les ~60 s ou à certains paliers), jamais à chaque tick, pour rester dans les quotas gratuits.
- Règles de sécurité : un joueur n'écrit que son propre document, et la fortune ne peut que suivre une croissance plausible. On peut limiter la triche, pas l'empêcher totalement.

### Lancer le jeu
Les modules ES ne marchent pas en ouvrant `index.html` directement (`file://`). Il faut un petit serveur, puis ouvrir http://localhost:3000 (ou :8000) :
- `npx serve .`
- ou `python3 -m http.server`

Pour régénérer les images : `cd outils/art && python3 clicker.py` (Pillow requis : `pip install pillow`).

---

## Plan d'étapes
Correspondance avec l'avancement de départ : étape 1 « jeu solo qui marche » = phase A ; étapes 2 à 4 (Firebase, classement, pseudos) = phase B ; étape 5 (multi en direct) = plus tard ; étape 6 (sécurité, polish, Netlify) = étape 9 + phase B.

Chaque étape se termine par un test sur un vrai téléphone.

**Phase A : jeu solo jouable**
0. ✅ **Socle** : `index.html` mobile, CSS pixel, modules ES, `netlify.toml`.
1. ✅ **Écran clicker** : HUD, décor de la clairière, gros produit à toucher, gains flottants.
2. ✅ **Équipe** : employés décrits dans `data/buildings.js`, coût croissant, revenu par seconde, boucle à pas fixe.
3. ✅ **Sauvegarde** : `localStorage` (toutes les 10 s, et quand on quitte l'appli) + Recommencer (double toucher). Améliorations et 2 paliers en données.
4. **Intro cinématique** : la scène du village animée (avant l'incendie → incendie → lendemain), dialogues drôles, bouton Passer, jouée une fois. `data/story.js` décrit les plans.
5. **Gains hors-ligne** : au retour, résumé « Pendant ton absence… » (avec plafond).
6. **Contenu** : paliers 3 à 5, plus d'employés et d'améliorations, et le décor qui évolue avec le palier.
7. **Journal et PNJ** : messages drôles déclenchés par des conditions (premier cueilleur, palier…), onglet Journal.
8. **Événements aléatoires** : un visiteur ou un client spécial apparaît quelques secondes ; le toucher donne un bonus.
9. **Mise en ligne Netlify** (compte de l'équipe) + PWA installable sur l'écran d'accueil de l'iPhone.

**Phase B : en ligne** (le classement est à préciser avant)

10. Firebase : auth anonyme et pseudo.
11. Envoi du score (groupé) et règles de sécurité.
12. Onglet Classement.
13. Stats mondiales.

**Phase C : grossir** : nouveaux paliers, lieux et cinématiques (dérapage de l'histoire, mystère de l'incendie… jusqu'à l'espace), sons, version PC.
