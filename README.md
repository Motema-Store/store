# Motema Store

**Production :** https://store.motema-technologie.com — console développeur : https://dev-store.motema-technologie.com — console admin : https://admin-store.motema-technologie.com.

Pack de clôture : `CLOTURE/README.md` (manuel utilisateur, dossier de clôture, note de version finale, captures et checklist).

- Manuel : https://store.motema-technologie.com/telechargements/MAN-001_Manuel_utilisateur.pdf
- Dossier de clôture : https://store.motema-technologie.com/telechargements/CLO-001_Dossier_de_cloture.pdf
- Note de version finale : https://store.motema-technologie.com/telechargements/REL-002_Note_de_version_finale.pdf
- Pack complet : https://store.motema-technologie.com/telechargements/Motema-Store-Cloture-1.0.0.zip


Store Android, deux consoles et API — Motema Technologies, décembre 2026.

- **Client Flutter** : catalogue public, recherche, jeux, fiches, lecteur vidéo intégré, avis en cœurs, commentaires imbriqués, téléchargement et installation.
- **Console développeur** : création en trois étapes, dépôt drag-and-drop du logo, de la vidéo et des captures téléphone/tablette, soumission et suivi.
- **Console d’administration** : file de validation, décisions motivées, éditeurs, catalogue, signalements, utilisateurs, audit.
- **API NestJS** : catalogue, OTP, éditeurs, atelier d’analyse, publication, avis, administration, stockage local.

## Accès de recette

- Web sans avertissement de certificat : `http://162.35.53.231:8000/` (le build web utilise `/v1` sur la même origine).
- HTTPS : `https://162.35.53.231:9443/` avec certificat auto-signé, à accepter une fois par navigateur.
- Un certificat reconnu exige un nom de domaine et les ports 80/443 ; la configuration Caddy est fournie dans `deploy/docker/`.

## Démarrer

```bash
# API
cd backend
cp .env.example .env
npm install
npm run build && npm run migrate && npm run seed
npm start              # http://localhost:3210/v1

# Console développeur
cd console-dev
npm install && npm run build
npm run serve          # http://localhost:3300

# Console d’administration
cd console-admin
npm install && npm run build
npm run serve          # http://localhost:3400

# Client
cd client
flutter pub get
flutter run -d chrome --dart-define=API_URL=http://127.0.0.1:3210/v1
```

Comptes de démonstration (mot de passe `Motema#2026`) : `dev@motema.cd`,
`admin@motema.cd`, `testeur@motema.cd`, `catalogue@motema.cd`, `analyste@motema.cd`.

## Organisation

```
api/          contrat OpenAPI et lecture humaine
backend/      API, migrations, seed, atelier, assets publics
client/       application Flutter (web + Android)
console-dev/  console des éditeurs
console-admin/console Motema
deploy/       services, passerelle, Docker, TLS
out/          cahier des charges, conception, backlog, note de version
recette/      plan de recette et 106 cas
```

## Points d’attention

- Le certificat TLS actuel est auto-signé (adresse IP) ; l’APK épingle ce certificat.
- Les visuels des applications de démonstration sont générés ; ils ne remplacent pas les captures réelles des éditeurs.
- Les avis sont publics ; un compte est requis pour noter, commenter et répondre. Chacun peut modifier ou supprimer son propre avis.
- La recherche accepte les fautes de frappe (trigrammes PostgreSQL) et les filtres Applications/Jeux.
- L’administration des promotions est dans `/promotions` (10 rangs maximum).
- Les promotions sont pilotées depuis la console d’administration, page **Promotions**.
- L’installation et la désinstallation Android passent par un canal natif ; elles restent à éprouver sur un appareil physique.

## Chargement web

Un écran de chargement HTML (cœur Motema, nom, barre) est affiché avant le premier rendu Flutter et retiré sur `flutter-first-frame`. Il évite la page blanche pendant le téléchargement de CanvasKit et des assets.

## Charte graphique

Le logo Motema Store est dans `client/assets/logo-motema.png`. Palette : bleu nuit `#07256B`, bleu `#016BC1`, azur `#00A5FF`, fond `#F4F8FE`. Le loader web animé (M fixe, cœur pendulaire) est dans `client/web/motema-loader.*` et le chargeur Flutter dans `client/lib/widgets/motema_loader.dart`.

## Session

Le jeton d'accès et le jeton de rafraîchissement sont conservés localement. Un 401 déclenche un rafraîchissement automatique (une seule requête de renouvellement à la fois) et la requête initiale est rejouée. Le dernier profil est mis en cache pour rester connecté hors ligne.

## Données de démonstration

Les empreintes SHA-256 et tailles des artefacts sont recalculées depuis les fichiers réels (`scripts/recalculer-empreintes.mjs`, aussi intégré au seed). Les applications de démonstration sont servies comme de vrais APK signés (`assets-public/demo-apks`) et non comme des archives factices.

## Installation Android

L’installation se fait depuis la fiche : une confirmation « Installer … ? / Oui, je confirme » précède le téléchargement, le compteur s’affiche à côté du bouton Installer, puis le programme d’installation Android s’ouvre. Au retour, un toast « Application installée » propose d’ouvrir l’application.



Le bouton Installer ouvre la page de téléchargement : le paquet démarre automatiquement, l’empreinte SHA-256 est vérifiée, puis le programme d’installation Android est ouvert automatiquement. Si Android exige l’autorisation « installer des applications inconnues », un bouton ouvre le réglage correspondant et l’installation reprend au retour dans l’application.

## Hors connexion

Le client garde en cache l’accueil, les fiches déjà ouvertes et l’historique des téléchargements. Sans réseau, les applications installées restent accessibles (ouvrir/désinstaller), les actions serveur sont désactivées et un bandeau « Mode hors ligne » propose de réessayer. Sur le web, le mode hors ligne nécessite HTTPS et le service worker ; en HTTP simple, un rechargement sans réseau ne peut pas être servi.

## API

- Swagger UI : `/v1/docs/` (servi par l’API, spécification OpenAPI 3.1 locale).
- Contrat source : `api/openapi.yaml`.

## Dépôt

`git@github.com:Motema-Store/store.git`
