# Motema Store — API

NestJS 11 · PostgreSQL 18 · décembre 2026

Le backend couvre **les 62 opérations du contrat** (`api/openapi.yaml`, v1.1) :
inscription par code, catalogue, téléchargement signé, console éditeur,
atelier d'analyse, validation, décisions, publication immédiate ou différée,
administration, notifications, journal d'audit.

## Démarrer

```bash
cp .env.example .env
npm install
npm run build          # compile et copie les migrations
npm run migrate
npm run seed
npm start              # http://localhost:3210/v1
```

Comptes de démonstration (mot de passe `Motema#2026`) :

| Courriel | Rôle |
|---|---|
| admin@motema.cd | SUPER_ADMIN |
| testeur@motema.cd | TESTEUR |
| catalogue@motema.cd | CATALOGUE |
| analyste@motema.cd | ANALYSTE |
| dev@motema.cd | ÉDITEUR (Motema Labs) |

## Vérifier

```bash
npm run smoke   # 15 contrôles du socle
npm run e2e     # 64 contrôles : édition → atelier → décision → publication
npm test        # 8 tests unitaires + publication sur base de test
```

## Passerelle SMS

`SMS_PROVIDER=log` en développement : le code est journalisé et renvoyé dans
`_devCode`. `SMS_PROVIDER=thelingate` envoie par HTTP.

La forme exacte de la requête du fournisseur n'est pas publique. Elle est
regroupée dans **deux fonctions** de `src/sms/sms.service.ts` :

- `entetes()` — aujourd'hui `Authorization: Bearer` **et** `X-Api-Key` ;
- `corps()` — aujourd'hui `{to, from, message, reference}`.

`SMS_SEND_PATH` et `SMS_SENDER` suffisent à ajuster le reste. Si l'envoi
échoue, le challenge est supprimé et la réponse est un `502 SMS_UNAVAILABLE` :
aucun code fantôme ne reste en base.

## Atelier d'analyse

À chaque soumission, le paquet est ouvert et contrôlé :

- archive ZIP lisible, nombre d'entrées ;
- `AndroidManifest.xml` et `.dex` présents (ou `BundleConfig.pb` pour un AAB) ;
- signature v1 détectée par `META-INF/*.RSA|DSA|EC`, bloc v2/v3 par la marque
  `APK Sig Block 42` ;
- empreinte SHA-256 recalculée et comparée à celle annoncée ;
- rapport JSON écrit dans le stockage et rattaché au contrôle (`rapportUrl`).

Un échec fait passer la soumission en **CORRECTION** avec un message système.
Un paquet non signé est arrêté : c'est vérifié par la recette.

**Ce qui n'est pas fait, et ne doit pas être maquillé** : la vérification
cryptographique de la signature (il faut `apksigner`), l'analyse antivirus
(aucun moteur installé — le contrôle est enregistré `NON_EXECUTE`, il éclaire la
décision sans la bloquer) et la génération de splits (`bundletool` absent).

## Ce que la recette prouve

```
OK  connexion console administrateur
OK  création du compte éditeur
OK  identifiant de paquet unique
OK  code de version croissant
OK  URL de téléversement signée
OK  réception du paquet — 2048 octets
OK  empreinte vérifiée, artefact enregistré
OK  empreinte différente refusée — 422 SIG_MISMATCH
OK  soumission acceptée — EN_ATTENTE
OK  double soumission refusée
OK  jeton éditeur refusé sur /admin — 403
OK  décision d'approbation
OK  application publiée — version 1.0.0
OK  suspension → fiche 410, absente du catalogue
OK  billet de téléchargement → 18 Mo servis
OK  déduplication du téléchargement sur 24 h
OK  recherche par mot, recherche vide refusée
OK  renvoi de code immédiat refusé — 429
OK  paquet non signé arrêté en analyse — CORRECTION
OK  rapport d'analyse joint + message système
OK  approbation différée : rien n'est publié avant l'heure
OK  publication par le service interne (signature HMAC)
OK  signalement traité, auteur notifié
OK  journal d'audit : décision, publication, affectation
```

## Décisions d'implémentation

- **Le code ne sort jamais en clair de la base** : HMAC-SHA256 de
  `challengeId:code`, cinq essais, cinq minutes, dix envois par jour.
- **Sessions de console** : mot de passe scrypt, jeton d'audience `console`,
  huit heures. Un jeton d'application sur `/admin` répond 403, et l'inverse.
- **Téléversement en deux temps** : URL signée HMAC (une heure), dépôt direct,
  confirmation. L'empreinte est recalculée serveur ; un écart supprime le fichier.
- **Publication impossible sans décision** : `/internal/publish` vérifie la
  décision d'approbation ; l'appel est signé (HMAC + horodatage).
- **Publication différée** : une décision peut fixer une heure ; une boucle
  minute publie ce qui est dû, sans redémarrage.
- **Notifications** : publication → utilisateurs qui ont l'application en favori ;
  signalement clos → son auteur, sans nom de modérateur.
- **Débit** : 600 requêtes/min par adresse, 30/min sur l'envoi de codes,
  `Retry-After` fourni.
- **Erreurs** : `application/problem+json` (RFC 9457), codes stables,
  `requestId` dans chaque réponse.

## Limites connues

- **Signature non vérifiée cryptographiquement** : détection de structure
  seulement. `empreinte_certificat` vaut `non-verifie`.
- **Aucun antivirus branché** : contrôle `SECURITE` en `NON_EXECUTE`, visible
  dans le détail de la soumission et dans le rapport.
- **AAB non découpé** : le billet renvoie l'artefact unique ; `bundletool` à
  intégrer.
- **Notifications** : stockées et lisibles par l'API, sans envoi push (FCM).
- **Débit limité en mémoire** : par processus. Redis à la mise à l'échelle.
- **Publication différée par boucle interne** : BullMQ quand il y aura plusieurs
  instances.
- **Pas de tests de charge** : la volumétrie cible du dossier n'est pas éprouvée.

## Structure

```
src/
  auth/         OTP, sessions, jetons, appareils
  console/      connexion des consoles, garde de rôle
  catalog/      accueil, liste, fiche, recherche, catégories, éditeurs
  me/           profil, préférences, favoris, notifications, signalements
  download/     billets signés, mises à jour, comptage
  dev/          comptes éditeurs, applications, versions, téléversement, soumission
  atelier/      lecture ZIP, signature, rapport d'analyse
  admin/        file, décisions, éditeurs, catalogue, signalements, stats, audit
  publication/  publication idempotente, planificateur, notifications
  internal/     retours de l'atelier, publication, réindexation
  storage/      dépôt et liens signés
  sms/          passerelle SMS, adaptateur unique
  db/           pool, migrations versionnées, jeu de démonstration
tests/          rules.test.mjs (pur), publication.test.mjs (base de test)
scripts/        smoke.mjs, e2e.mjs, fixture-apk.mjs
```

## Suite

1. **Console développeur** (le front) : tableau de bord, formulaire de
   soumission, suivi — branchée sur ces routes.
2. **Atelier complet** : `apksigner`, `bundletool`, ClamAV ou VirusTotal,
   émulateur — puis verdict de sécurité bloquant.
3. **Client Flutter** : inscription, accueil, fiche, canal natif limité à
   `PackageInstaller`.
