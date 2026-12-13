# Docker — mise en production sur un autre serveur

Tout est ici : base, API, deux consoles, client Flutter, et Caddy qui obtient
les certificats. Trois noms d'hôte, trois certificats reconnus, renouvelés
automatiquement.

## Ce qu'il faut avant de lancer

1. **Docker et Docker Compose** sur le serveur.
2. **Un nom de domaine** avec trois enregistrements `A` pointant vers l'IP :

   | Nom | Vers |
   |---|---|
   | `app.example.cd` | l'IP du serveur |
   | `dev.example.cd` | la même IP |
   | `admin.example.cd` | la même IP |

3. **Les ports 80 et 443 ouverts** — les deux. Caddy en a besoin pour la
   validation Let's Encrypt (défi HTTP-01) puis pour servir le site.

Sans domaine, Caddy crée son propre certificat : le trafic est chiffré, mais le
navigateur affiche un avertissement. Ce n'est pas une mise en production.

## Lancer

```bash
cp .env.example .env
# renseigner les quatre secrets :
openssl rand -base64 32     # une fois pour chacun
docker compose up -d --build
docker compose ps
```

Premier lancement : Caddy demande les certificats (environ trente secondes),
l'API applique ses migrations au démarrage (`dist/db/migrate.js` avant
`main.js`), puis les comptes de démonstration sont à créer une fois :

```bash
docker compose exec api node dist/db/seed.js
```

## Vérifier

```bash
curl -s https://app.example.cd/v1/health
curl -s -o /dev/null -w '%{http_code}\n' https://dev.example.cd/login
curl -s -o /dev/null -w '%{http_code}\n' https://admin.example.cd/login
echo | openssl s_client -connect app.example.cd:443 2>/dev/null | openssl x509 -noout -dates
```

## Où vivent les choses

| Élément | Emplacement |
|---|---|
| Base PostgreSQL | volume `base` |
| Paquets APK et rapports | volume `storage` |
| Certificats et état Caddy | volumes `caddy` et `caddy_config` |
| Configuration | `.env` (jamais dans l'image) |

Les migrations s'appliquent seules au démarrage : un redéploiement de l'API
suffit à mettre la base à niveau. Aucune migration destructive n'est écrite ;
une migration déjà appliquée n'est jamais modifiée.

## Mettre à jour

```bash
git pull
docker compose up -d --build api dev admin web
docker compose ps        # aucun service en « restarting »
```

Si la base change : `docker compose exec api node dist/db/migrate.js` est déjà
exécuté par le conteneur API au démarrage.

## Sauvegarder

```bash
./sauvegarde.sh /mnt/sauvegardes
```

Écrit un `pg_dump` compressé et une archive des paquets, garde sept jours.
**À copier hors du serveur** : une sauvegarde sur le disque qu'elle protège ne
protège rien. Restauration :

```bash
gunzip -c base-AAAAMMJJ-HHMM.sql.gz | docker compose exec -T base psql -U motema motema_store
```

## Certificats — ce qu'il faut savoir

- Caddy les obtient et les renouvelle seul, sans cron ni intervention.
- Le renouvellement se fait trente jours avant l'expiration ; le renouvellement
  échoue si les ports 80/443 sont fermés au moment venu.
- En cas de blocage : `docker compose logs web | grep -i acme`.
- Pour un domaine derrière un pare-feu qui ferme le port 80, remplacer le défi
  par DNS-01 (Caddy sait le faire avec un module du fournisseur DNS) ou passer
  en `tls internal` pour un certificat local.

## Avant d'ouvrir au public

- [ ] Changer les quatre secrets de `.env` et créer les comptes réels
      (les comptes de démonstration ont un mot de passe connu).
- [ ] Renseigner `SMS_PROVIDER` et la clé de la passerelle, sinon les codes
      d'inscription restent dans les journaux.
- [ ] Vérifier que `storage` grossit sur un disque suffisant : 500 applications
      à six versions et 35 Mo représentent environ 105 Go.
- [ ] Mettre la sauvegarde en cron quotidien et la copier hors site.
- [ ] Restreindre `admin.example.cd` à un réseau de confiance, ou exiger un
      second facteur (prévu au dossier de conception, non implémenté).
- [ ] Vérifier le renouvellement des certificats après trente jours.
