# Tâches Motema Store

## Fait
- [x] Nouveau logo Motema Store intégré au client (accueil, connexion, chargement), à l'APK, au web (icônes, favicon, manifest), à iOS et aux deux consoles.
- [x] Charte graphique alignée sur le logo : bleu nuit `#07256B`, bleu `#016BC1`, azur `#00A5FF`, fonds `#F4F8FE`.
- [x] Loader animé du M avec cœur pendulaire intégré au démarrage web et aux états de chargement Flutter (ancien cœur simple retiré).
- [x] Session persistante, renouvellement automatique du jeton, fonctionnement hors ligne avec profil en cache.
- [x] Confirmation d'installation dans l'application, compteur sur la fiche, toast de fin avec action Ouvrir.
- [x] Empreintes des artefacts recalculées et APK de démonstration installables.

## Animations — P0 livré
- [x] Tokens de mouvement et transitions de pages douces.
- [x] Skeletons sur Accueil, Recherche, Fiche, Favoris, Mes applications, Notifications et Jeux.
- [x] Cœur favori animé, bouton Installer avec transition progression → coche, cartes avec appui.
- [x] Respect de `prefers-reduced-motion` / `disableAnimations` : loader, carrousel et squelettes.
- [x] Galerie avec pincement pour zoomer.

## Animations — P1 livré
- [x] Galerie plein écran : transition partagée, pincement, compteur, fermeture par glissement.
- [x] Carrousel : pause au toucher, échelle et opacité au défilement, inertie.
- [x] Toasts flottants, retours animés et micro-interactions des consoles (cartes, boutons, lignes, états vides avec logo).
- [x] Journalisation locale des performances de démarrage et de téléchargement.

## Animations — P2 livré
- [x] Accueil éditorial : Sélection Motema, Coups de cœur, Événements (promotions), en plus des sections existantes.
- [x] Recommandations expliquées : la section indique pourquoi (« Parce que « Lipa » parle de #… »).
- [x] États vides illustrés et animés (favoris, notifications), bandeau hors ligne animé, haptique à l’installation.
- [x] PWA : manifest complété (scope, langue, display_override) et coque mise en cache par le service worker Flutter.
- [x] Reprise de téléchargement par requête Range quand le serveur la prend en charge.

## Sponsoring / publicités
- [x] Table `sponsoring` (carrousel 1–10 et catégorie), demandes éditeurs, validation admin, dates, durée, statut, gratuité.
- [x] Console développeur : page Sponsoring, packs carrousel/catégorie, durée, début estimé selon l’occupation, annulation d’une demande.
- [x] Console admin : liste exhaustive, filtres, approbation, refus, arrêt immédiat, modification du rang, des dates, de la durée et de la catégorie.
- [x] Accueil : utilise les campagnes actives ; repli sur les anciens rangs manuels s’il n’y en a pas.
- [x] Paiements désactivés : toutes les demandes sont gratuites pour l’instant.

## Téléchargements et installations
- [x] Registre local des applications téléchargées depuis Motema Store ; la liste « installées » filtre les APK du téléphone.
- [x] Badge animé sur l’onglet « À moi » avec le nombre de téléchargements en cours.
- [x] Section « Téléchargements en cours » dans Mes applications, avec % et statut pour chaque application.
- [x] Vérifié : une application suspendue disparaît de l’accueil, de la recherche et de la fiche ; le billet de téléchargement renvoie 410.

## À faire
- [x] Fiche application : logo, nom et cœur à gauche, petit bouton Installer rond à droite ; aperçus puis vidéo puis description ; informations techniques tout en bas, petites et repliées avec Voir plus / Voir moins.
- [x] Console développeur : enregistrer l'application et sa première version en une seule validation, puis gérer les versions suivantes.
- [x] Consoles développeur et administrateur : réduire les espaces, marges et interlignes, compacter les écrans.
- [x] Écran de connexion : espace resserré.
- [x] Référentiels indexés dans `REFERENTIELS.md` (CDC, dossier technique, backlog, OpenAPI, note de version).
