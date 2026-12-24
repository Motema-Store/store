# Mise en production Motema Store — VPS 67.211.222.139

## État inspecté

- Ubuntu 26.04.1 LTS, 15 Go de RAM, 312 Go de disque (3 Go utilisés).
- Ports 80 et 443 joignables depuis Internet (testés avec des listeners temporaires).
- Docker 29.10.2 et Docker Compose v5.8.1 installés ; Git 2.53 installé.
- Aucun service métier ne tourne encore. Aucun contenu dans `/opt`, `/srv`, `/var/www`.
- Le dépôt Docker existe dans `deploy/docker/` : PostgreSQL, API, console développeur, console admin, client Flutter et Caddy dans un seul `docker compose up -d --build`.

## Bloquants à fournir

1. **Noms de domaine** : trois noms doivent pointer en A vers `67.211.222.139` :
   - le client + API sous `/v1` (ex. `store.motema-technologie.com`) ;
   - la console développeur (ex. `dev.motema-technologie.com`) ;
   - la console administrateur (ex. `admin.motema-technologie.com`).
   `motema-technologie.com` et `www` pointent actuellement vers `185.26.106.234` (site Apache existant). Ne pas les basculer sans décider si le site actuel doit être remplacé ou si le store reste sur un sous-domaine.
2. **Accès GitHub** : le dépôt `Motema-Store/store` est privé (404 public). Ajouter la clé publique de déploiement suivante comme « deploy key » en lecture :
   `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJgbsFEOhJiUTPKBlimYRwnDLSwIT1em6R7Zg+Cq9v6Z motema-store-vps-67.211.222.139`
3. **Secrets `.env`** : `POSTGRES_PASSWORD`, `JWT_SECRET`, `OTP_SECRET`, `INTERNAL_SECRET`, `STORAGE_SECRET`. Jamais dans Git.
4. **SMS de production** : spécification exacte de l’API Thelingate (URL de base, en-tête d’authentification, champs `to/from/message`, format de réponse) + `SMS_API_KEY`, `SMS_SENDER`. Sans cela, l’OTP reste en mode journal et personne ne peut se connecter.
5. **Premier administrateur** : adresse e-mail et mot de passe fort à créer. Le seed de démonstration crée `admin@motema.cd` avec un mot de passe connu : à ne pas utiliser en production.
6. **Keystore Android de production** : confirmer le keystore et les mots de passe pour signer l’APK de production et garantir les mises à jour. Le keystore de test actuel ne doit pas signer la version distribuée.
7. **Sauvegardes** : destination hors VPS (S3, autre serveur, etc.) et rétention souhaitée.

## Mise en ligne

```bash
mkdir -p /opt/motema && cd /opt/motema
git clone git@github.com:Motema-Store/store.git .
cd deploy/docker
cp .env.example .env
# renseigner les noms d'hôte et les secrets
docker compose up -d --build
docker compose ps
```

Premier démarrage : Caddy demande les certificats, l’API applique les migrations. Créer ensuite l’administrateur et les données de départ avec un script dédié (pas `seed.js` en production).

## Plan de recette

1. `docker compose ps` : aucun service en `Restarting`.
2. `curl -s https://<store>/v1/health` → 200 ; `/login` des deux consoles → 200.
3. Certificat valide et renouvellement Caddy (aucun avertissement navigateur).
4. Connexion OTP réelle sur téléphone avec SMS Thelingate.
5. Parcours développeur : créer une application, première version, téléverser un APK, demander un sponsoring.
6. Parcours admin : approuver la demande, vérifier la visibilité dans l’accueil, couper la campagne.
7. Télécharger l’APK, vérifier SHA-256, installer, vérifier le badge de téléchargement et le filtre « installées ».
8. Vérifier qu’une application passée en `SUSPENDUE` disparaît de l’accueil et de la recherche et que son billet renvoie 410.
9. `./sauvegarde.sh` : dump PostgreSQL + archive du stockage, restauration testée.
10. Redémarrage du VPS : les conteneurs reviennent seuls et le site répond.
