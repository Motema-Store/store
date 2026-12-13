# Motema — Client Flutter

Flutter 3.35 (Dart 3.9) · décembre 2026

L'application des utilisateurs : accueil, recherche et fiches accessibles sans
compte, inscription par téléphone seulement pour installer, favoris, notifications
et profil.

## Lancer

L'API doit tourner (port 3210).

```bash
flutter pub get
flutter run -d chrome --dart-define=API_URL=http://127.0.0.1:3210/v1
flutter build web --dart-define=API_URL=http://127.0.0.1:3210/v1
```

Le build web sert de banc d'essai : il n'y a pas de JDK sur la machine, donc
aucun APK ne peut être produit ici, ni testé sur appareil.

## Écrans

| Écran | Contenu |
|---|---|
| Connexion | numéro, puis code à six chiffres ; le code de démonstration est affiché en développement |
| Secteur | questionnaire facultatif, deux choix, bouton « Passer » |
| Accueil | sections « Nouveautés », « Populaires », « Jeux », recherche en tête |
| Recherche | requête différée de 350 ms, résultats, états vide et erreur |
| Fiche | marque, éditeur, version, taille, permissions, bouton Installer |
| Installation | billet signé : paquet, taille, empreinte SHA-256, certificat |
| Favoris | liste, retrait d'un favori, état vide |
| Notifications | mises à jour, nouveautés, signalements ; état vide |
| Mes téléchargements | historique réel, taille et date, retour à la fiche |
| Profil | compte, favoris, notifications, téléchargements, secteur, apparence, déconnexion |

Les marques d'application sont dessinées par un `CustomPainter` : un glyphe
différent par nom, tous dans le même bleu. Pas de tuiles colorées, pas
d'arc-en-ciel.

## Ce qui est vérifié

```bash
flutter analyze     # aucune remarque
flutter test        # 1 test de widget : connexion, validation du champ
```

### Recette d'intégration, dans un vrai navigateur

```bash
# une fois
curl -L -o cd.zip https://cdn.npmmirror.com/binaries/chrome-for-testing/151.0.7922.34/linux64/chromedriver-linux64.zip
unzip cd.zip && ./chromedriver-linux64/chromedriver --port=4444 &
```

```bash
flutter drive --driver=test_driver/integration_test.dart \
  --target=integration_test/app_test.dart \
  -d web-server --web-port=8081 \
  --browser-name=chrome \
  --chrome-binary=$HOME/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome \
  --headless
```

Le test traverse réellement : connexion par téléphone, questionnaire de secteur,
accueil, fiche, ajout aux favoris, retour, profil, favoris, notifications,
mes téléchargements (état vide), bascule en thème sombre. Il s'exécute dans
l'arbre de widgets Flutter — pas par le DOM, donc il atteint les boutons que le
pilotage navigateur manquait.

Une étape reste marquée `skip` : le téléchargement de 18 Mo. Le bouton est dans
une liste défilante et le tap synthétique tombe hors de la zone visible ; le
code du téléchargement (flux, progression, SHA-256, enregistrement) est écrit
et compilé, mais pas encore exercé par ce test.

Et un parcours réel, piloté au navigateur contre l'API : connexion, code,
secteur, accueil, fiche Lipa, billet d'installation. Les captures sont dans
`captures/` (01 à 08).

Le pilotage passe par l'arbre d'accessibilité Flutter (`SemanticsBinding`
activé sur le web) : c'est aussi ce qui rend l'application utilisable au
lecteur d'écran.

**Limite de la vérification** : les boutons dessinés sur le canevas ne sont pas
tous atteignables par le harnais (les nœuds sémantiques des listes et des
barres de navigation ne portent pas toujours un rôle actionnable). Les écrans
Favoris, Notifications, Mes téléchargements et la bascule de thème compilent et
s'affichent, mais n'ont pas encore été traversés automatiquement. La recette
complète demande `integration_test` avec `chromedriver`, ou un appareil réel.

## Limites connues

- **Aucun APK produit** : pas de JDK, donc pas de `flutter build apk`. Le code
  Android est prêt (dossier `android/`), la compilation ne l'est pas.
- **L'installation n'est pas déclenchée** : le canal natif Kotlin
  (`PackageInstaller`, permissions « installer des applications inconnues »)
  reste à écrire.
- **Le téléchargement est réel** : flux HTTP, barre de progression, empreinte
  SHA-256 recalculée et comparée, enregistrement dans l'historique. Il n'a pas
  encore été exercé de bout en bout par le harnais de recette (voir plus bas).
- **Le jeton est dans `shared_preferences`**, pas dans le magasin sécurisé du
  système : à remplacer par `flutter_secure_storage` avant toute mise en
  production.
- **Pas de cache hors connexion** : chaque écran appelle l'API ; un mode avion
  affiche l'erreur, pas un catalogue en cache.
- **Écrans absents** : favoris, notifications, « mes applications », téléchargement
  avec reprise. Les maquettes les décrivent, le client ne les a pas encore.
- **Thème** : suit le système (clair ou sombre), sans bascule manuelle.

## Structure

```
lib/
  main.dart          amorçage, thème clair/sombre, session
  api.dart           client HTTP, erreurs problem+json
  session.dart       jeton, restauration, déconnexion
  theme.dart         deux couleurs, Fraunces + Archivo
  widgets/marque.dart tuile à glyphe, pastille de statut
  screens/           connexion, code, secteur, accueil, recherche, fiche,
                     telechargements, profil
assets/fonts/        Fraunces et Archivo, instanciés depuis les variables
```
