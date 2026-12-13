# Contrat d'interface — Motema Store

Version 1.1.0 · décembre 2026 · OpenAPI 3.1

Ce dossier contient le contrat entre l'application Android, les deux consoles web
et le moteur. Il découle de `MOT-TECH-001` (section 5) et couvre les exigences
EF-101 à EF-604 de `MOT-CDC-001`.

| Fichier | Rôle |
|---|---|
| `openapi.yaml` | La source. C'est elle qui fait foi. |
| `index.html` | Lecture humaine du contrat, hors ligne, générée depuis le YAML. |
| `build_api_doc.py` | Régénère `index.html` après modification du YAML. |
| `.redocly.yaml` | Règles de validation. |

## Vérifier

```bash
npx @redocly/cli lint openapi.yaml
```

Le contrat passe l'ensemble `recommended` de Redocly sans erreur ni
avertissement. Toute modification se valide avant d'être transmise.

## Régénérer la lecture humaine

```bash
python3 build_api_doc.py      # écrit index.html, polices incluses
```

## Utiliser

Générer un client depuis le contrat plutôt que de recopier les routes à la main :

```bash
npx @openapitools/openapi-generator-cli generate \
  -i openapi.yaml -g typescript-fetch -o clients/web
npx @openapitools/openapi-generator-cli generate \
  -i openapi.yaml -g kotlin -o clients/android
```

Un client généré vaut mieux qu'un client écrit : les changements de contrat
apparaissent à la compilation, pas en production.

## Ce que le contrat fixe

- **62 opérations** sous `/v1`, huit domaines, deux publics.
- **Deux jetons** : `utilisateur` (audience `app`, 15 min) et `console`
  (audience `console`, 8 h, second facteur). Aucune route n'accepte les deux.
- **Pagination par curseur** : `cursor` / `limit`, réponse `{data, page}`.
- **Erreurs en `application/problem+json`** (RFC 9457) avec un code stable
  (`PKG_TAKEN`, `VERSION_CONFLICT`, `SIG_MISMATCH`, `TRANSITION_FORBIDDEN`…).
- **Idempotence** : `Idempotency-Key` sur le téléchargement, la soumission, la
  décision, la publication.
- **Téléversement en deux temps** : URL signée, dépôt direct dans le stockage
  objet, puis confirmation et vérification de l'empreinte. Un paquet peut peser
  deux gigaoctets ; il ne traverse jamais l'API.
- **Aucune route ne publie** : la publication est un effet d'une décision, et
  `/internal/publish` refuse une soumission sans approbation (RM-08).

## Trois écarts assumés par rapport au dossier de conception v1.0

1. L'envoi direct du paquet (`POST /dev/versions/{id}/upload`) est remplacé par
   `upload-url` puis `upload-complete`. Un envoi de 2 Go à travers un processus
   HTTP immobilise un travailleur pendant plusieurs minutes et empêche la reprise.
2. La suppression d'une version jamais soumise
   (`DELETE /dev/apps/{appId}/versions/{versionId}`) manquait, alors que EF-207
   l'exige.
3. Les paramètres de chemin portent un nom explicite (`{appId}`, `{versionId}`,
   `{submissionId}`) au lieu de `{id}` partout, pour que les clients générés
   produisent des signatures lisibles.
4. La version 1.1 ajoute `POST /console/sessions` : la 1.0 décrivait la création
   d'un compte éditeur sans décrire sa connexion. C'est pourtant par là que tout
   passe.
5. Elle ajoute aussi `GET /dev/apps/{appId}`, `GET /admin/submissions/{id}` et
   `GET /admin/team` : sans elles, les deux consoles ne pouvaient ni lister les
   versions d'un brouillon, ni ouvrir une soumission, ni l'affecter.

Ces trois points sont reportés dans `MOT-TECH-001` (section 5), qui cite
désormais cinquante-six opérations et pointe vers ce contrat.

## Ce que le contrat ne couvre pas encore

- Le paiement et les achats intégrés (hors périmètre v1, section 9 du CDC).
- Les avis et notes (hors périmètre v1 ; le champ `note` existe et vaut `null`).
- L'administration de la distribution de Motema Store lui-même (Play, site).
- La console interne de gestion des comptes de console : elle réutilise
  `/admin/audit` et les rôles, mais mérite ses propres routes en v1.1.

## Auteur

Équipe technique Motema · api@motema.cd
