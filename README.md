# Motema Store

Store Android, deux consoles et API — Motema Technologies, décembre 2026.

- **Client Flutter** : catalogue public, recherche, jeux, fiches, avis en cœurs, commentaires imbriqués, téléchargement et installation.
- **Console développeur** : création en trois étapes, dépôt drag-and-drop du logo, de la vidéo et des captures téléphone/tablette, soumission et suivi.
- **Console d’administration** : file de validation, décisions motivées, éditeurs, catalogue, signalements, utilisateurs, audit.
- **API NestJS** : catalogue, OTP, éditeurs, atelier d’analyse, publication, avis, administration, stockage local.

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
audit-ui/     rapport d’audit d’interface (hors application)
```

## Points d’attention

- Le certificat TLS actuel est auto-signé (adresse IP) ; l’APK épingle ce certificat.
- Les visuels des applications de démonstration sont générés ; ils ne remplacent pas les captures réelles des éditeurs.
- Les avis sont publics ; un compte est requis pour noter, commenter et répondre.
- Les promotions sont pilotées en base (`promotion_rang`, `promotion_jusqu`) ; l’écran d’administration dédié reste à faire.

## Dépôt

`git@github.com:Motema-Store/store.git`
