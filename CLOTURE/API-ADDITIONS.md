# Endpoints ajoutés depuis le contrat initial

## Développeur

- `POST /v1/dev/accounts` — inscription publique d’un éditeur
- `GET /v1/dev/sponsoring/options` — rangs, catégories, disponibilités, durées
- `GET /v1/dev/sponsorings` — demandes et campagnes de l’éditeur
- `POST /v1/dev/sponsorings` — demande avec visuel 16:9 obligatoire
- `DELETE /v1/dev/sponsorings/:id` — annulation d’une demande en attente

## Administration

- `GET /v1/admin/sponsorings` — liste et filtres des campagnes
- `PUT /v1/admin/sponsorings/:id` — approuver, refuser, couper, modifier dates/rang/catégorie
- `POST /v1/admin/team` — créer un administrateur ou super administrateur

## Comportements ajoutés

- `POST /v1/dev/apps` accepte un `packageName` absent : le serveur le génère.
- `POST /v1/auth/otp/request` renvoie `_devCode` lorsque `OTP_DEV_CODE=on`.
- Téléchargement avec `Range` pour la reprise.
