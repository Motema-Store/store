# Évolutions d’API depuis la conception initiale

- Authentification OTP avec renvoi du code en mode simulé (`OTP_DEV_CODE`).
- Inscription publique d’un éditeur : `POST /dev/accounts`.
- Création d’application avec identifiant de paquet optionnel généré par le serveur.
- Sponsoring : options, demande, annulation côté éditeur ; liste et modification côté admin.
- Validation et coupure des campagnes, calcul du début selon l’occupation.
- Visuel de sponsoring 16:9 obligatoire côté serveur (image ou vidéo).
- Ajout d’administrateurs : `POST /admin/team`.
- Téléchargement avec reprise HTTP Range.
- Suspension : toute application non publiée est exclue de l’accueil, de la recherche et du billet de téléchargement.
