# Benchmark UI/UX et axes d’amélioration — Motema Store

> Évaluation qualitative de conception, à partir des parcours publics de Google Play, l’App Store, Microsoft Store et de l’état actuel de Motema Store. Les notes sont des indices de comparaison, pas des mesures instrumentées.

## 1. Synthèse

| Axe | Google Play | App Store | Microsoft Store | Motema Store |
|---|---:|---:|---:|---:|
| Identité visuelle | 4,5 | 4,8 | 4,0 | **4,5** |
| Animations et micro-interactions | 4,3 | 4,5 | 3,8 | **3,0** |
| Fiche application | 4,6 | 4,8 | 4,0 | **4,0** |
| Parcours d’installation | 4,3 | 4,4 | 4,2 | **4,0** |
| Découverte et curation | 4,9 | 4,9 | 3,8 | **3,0** |
| Personnalisation | 4,8 | 4,6 | 4,0 | **2,5** |
| Accessibilité | 4,4 | 4,7 | 4,4 | **3,0** |
| Performance perçue | 4,4 | 4,6 | 4,0 | **3,5** |
| Console éditeur | 4,3 | 4,5 | 4,0 | **3,5** |
| **Moyenne indicative** | **4,5** | **4,6** | **4,0** | **3,5** |

Motema est déjà fort sur l’identité (logo, palette, loader) et sur l’installation directe avec vérification d’empreinte. Les écarts principaux sont la **découverte**, la **personnalisation**, le **système d’animation** et l’**accessibilité du mouvement**.

## 2. Ce que font les grands stores

### Google Play
- Accueil personnalisé, collections éditoriales, événements, onglets Jeux et Enfants.
- Fiches riches : aperçus, vidéo, « À propos », sécurité des données, avis, applications similaires.
- Installation : Play Protect, progression, reprise, mises à jour automatiques.
- Mouvement discret mais partout : Material 3, transitions de conteneur, retour prédictif, skeletons, états pressés.
- Force : discovery et écosystème. Limite : densité et surcharge promotionnelle.

### Apple App Store
- Onglet Today éditorialisé, histoires, événements in-app, sélections humaines.
- Fiche très typographiée, aperçus, confidentialité, notes et avis, compatibilité.
- Micro-interactions sobres : grandes titres, transitions fluides, retours haptiques.
- Force : curation et finition. Limite : écosystème fermé.

### Microsoft Store
- Design Fluent, cohérence Windows, exigences système, winget/MSIX, bibliothèque.
- Installation et mises à jour solides sur desktop, informations techniques claires.
- Force : clarté et gestion logicielle. Limite : découverte et émotion moins fortes.

## 3. Forces et écarts de Motema Store

### Forces à conserver
- Logo et palette bleu nuit / bleu / azur immédiatement reconnaissables.
- Loader M + cœur pendulaire : signature de marque, déjà au-dessus de plusieurs petits stores.
- Fiche compacte : bouton rond, aperçus, vidéo, description, informations techniques repliées.
- Installation directe avec confirmation, progression, vérification SHA-256 et action Ouvrir.
- Session persistante avec renouvellement automatique et cache hors ligne.
- Spécificités locales : applications congolaises, cœurs à la place des étoiles, téléphone/tablette, français.

### Écarts principaux
1. **Pas de système de mouvement transversal** : le loader et le carrousel animent, mais les navigations, listes, images et états utilisent surtout les transitions par défaut.
2. **Peu de skeletons** : les écrans montrent encore des chargeurs globaux alors que les grands stores gardent la structure de la page et animent le contenu.
3. **Découverte faible** : pas d’équivalent de Today/collections éditoriales, pas de « Pour vous » lisible, peu de curation humaine.
4. **Personnalisation embryonnaire** : les recommandations existent, mais l’accueil n’explique pas pourquoi un contenu est proposé.
5. **Galerie d’aperçus perfectible** : pas de transition partagée carte → plein écran, pas de zoom pincé, pas de fermeture par glissement.
6. **Accessibilité du mouvement** : le loader Flutter tourne toujours ; le `prefers-reduced-motion` web ralentit mais ne supprime pas l’animation.
7. **Consoles** : fonctionnelles et désormais compactes, mais encore loin du niveau de finition d’un outil éditeur mature (états vides, transitions, feedback de validation).

## 4. Axes d’amélioration des animations

### 4.1 Créer un système, pas des animations isolées
Utiliser des tokens communs :

| Token | Durée | Usage |
|---|---:|---|
| Instant | 80 ms | changement d’état, couleur, ripple |
| Rapide | 140 ms | bouton, cœur, puce |
| Standard | 220 ms | onglet, dialogue, toast |
| Lent | 320 ms | navigation, ouverture de fiche |
| Célébration | 420 ms | confirmation d’installation, nouveau favori |

Courbes : `easeOutCubic` pour les entrées, `easeInCubic` pour les sorties, courbe « emphasised » `cubic-bezier(0.2, 0, 0, 1)` pour les navigations. Une seule durée par intention.

### 4.2 Continuité de navigation
- **Logo de l’application** : `Hero` partagé de la carte vers la fiche, avec fondu du nom.
- **Ouverture de fiche** : transition conteneur (la carte s’agrandit devient la fiche), 280–320 ms ; repli : fondu + glissement de 12 px.
- **Onglets** : fondu croisé de 160–180 ms, sans mouvement horizontal si l’utilisateur change d’onglet dans le désordre.
- **Retour** : animation inverse exacte ; sur Android, respecter le retour prédictif.

### 4.3 Micro-interactions à fort rendement
- **Bouton Installer rond** : pression à 0,96, puis transformation en anneau de progression, puis coche qui se dessine. C’est déjà la pièce maîtresse de la fiche.
- **Cœur favori** : battement 1 → 1,25 → 1 sur ressort 320 ms, haptique léger, sans confettis.
- **Cartes** : élévation et échelle 0,98 à l’appui ; halo azur très discret, jamais d’ombre lourde.
- **Dialogues et toasts** : échelle 0,96 → 1 + fondu 180 ms ; toasts qui glissent de 16 px, 220 ms.
- **Puces et segments** : indicateur qui glisse au lieu de changer brutalement ; croix de fermeture animée.
- **Favoris / téléchargements** : apparition en fondu + glissement de 8 px, décalage de 25 ms entre éléments, limité aux 6 premiers.

### 4.4 Chargements
- Remplacer les chargeurs plein écran par des **skeletons** qui reprennent la forme des cartes, titres et images.
- Garder le loader M + cœur pour le démarrage à froid, l’ouverture de session et les Plein écran uniquement.
- Images : fondu de 180 ms, largeur de décodage limitée (`cacheWidth`) pour éviter les images couteuses.
- Vidéo : afficher une affiche et un bouton de lecture animé avant chargement.

### 4.5 Galerie et vidéo
- Aperçu → plein écran avec `Hero` et fond assombri animé.
- `InteractiveViewer` pour le pincement, double-tap pour zoomer, glissement vers le bas pour fermer.
- Compteur d’images animé et indicateur de page.
- Vidéo : bouton lecture qui se réduit, contrôles qui apparaissent en fondu ; pas de lecture sonore automatique.

### 4.6 Carrousel et accueil
- Physique de défilement naturelle avec arrêt sur carte, échelle 0,96 → 1 et léger parallaxe de l’image.
- Pause automatique au toucher, indicateur de position, reprise après 5 s.
- Limiter l’auto-défilement aux promotions ; les contenus éditoriaux ne doivent pas bouger tout seuls.

### 4.7 Accessibilité et performance
- Respecter `MediaQuery.disableAnimations` : pas d’auto-défilement, pas de battement, transitions en fondu court.
- Le chargeur Flutter ne doit pas tourner en boucle si le mode « réduire les animations » est actif.
- Web : `prefers-reduced-motion: reduce` doit arrêter le pendule, pas seulement le ralentir.
- Animer uniquement `transform` et `opacity` ; éviter les `BackdropFilter`, grands flous et ombres animées.
- Mesurer en mode profil sur un téléphone d’entrée de gamme : objectif 60 fps stable, < 1 % de frames perdues.
- Découper les zones qui s’animent (`RepaintBoundary`) ; ne jamais animer une liste entière.

### 4.8 Signature Motema
Le battement cardiaque est déjà la signature : le réserver aux moments émotionnels — favori, succès d’installation, nouveau badge — et non à chaque transition. Le M pendulaire reste le visage des chargements longs. Cette retenue rendra l’ensemble plus premium que des animations partout.

## 5. Feuille de route

### P0 — rapide, fort impact (1 à 2 semaines)
- Tokens de durée/courbe et thème de transitions de pages.
- `Hero` logo/nom carte → fiche.
- Bouton Installer : anneau de progression → coche ; cœur favori animé.
- Skeletons sur Accueil, Recherche, Fiche et Mes applications.
- Respect de `disableAnimations` dans le loader et le carrousel.

### P1 — perception premium (2 à 4 semaines)
- Galerie plein écran avec `Hero`, pincement et fermeture par glissement.
- Micro-interactions des cartes, onglets, dialogues et toasts.
- Carrousel avec inertie, parallaxe et pause au toucher.
- Transitions des consoles éditeur et états vides illustrés.
- Journalisation des performances de démarrage et des téléchargements.

### P2 — différenciation (1 à 2 mois)
- Accueil éditorial « Sélection Motema », collections et événements.
- Recommandations expliquées (« parce que vous avez installé… »).
- Animations Rive/Lottie pour les états vides, l’installation réussie et le mode hors ligne.
- PWA web avec coque hors ligne et reprise de téléchargement.

## 6. Indicateurs à suivre

- Temps jusqu’à la première image utile sur mobile et web.
- Frames perdues en mode profil (< 1 %).
- Taux d’installation réussie et taux d’abandon après confirmation.
- Temps entre le clic Installer et le début de la progression (< 300 ms perçu).
- Taux d’activation des notifications, favoris et avis.
- Accessibilité : focus visible, libellés, contraste, mode mouvement réduit.

## 7. Ce qu’il ne faut pas copier

- La densité promotionnelle de Google Play et ses carrousels qui défilent partout.
- Les confettis et animations 3D décoratives sans fonction.
- Les transitions longues (> 400 ms) qui ralentissent les tâches répétées.
- Un accueil qui cache la recherche ou l’installation derrière trop de contenu éditorial.
