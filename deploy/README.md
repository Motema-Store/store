# Motema Store — mise en ligne

Voir le plan de production VPS et la liste des prérequis dans `PROD-MOTEMA.md`.

La plateforme tourne sur le VPS, sur **un seul port** : `8000`.

| Adresse | Contenu |
|---|---|
| `http://162.35.53.231:8000/` | Client Flutter (web) |
| `http://162.35.53.231:8000/v1/` | API (relayée vers `127.0.0.1:3210`) |
| `http://162.35.53.231:8001/` | Console développeur |
| `http://162.35.53.231:8002/` | Console d'administration |
| `https://162.35.53.231:9443/` | Client Flutter en TLS |
| `https://162.35.53.231:9444/` | Console développeur en TLS |
| `https://162.35.53.231:9445/` | Console d'administration en TLS |

Le TLS est servi sur 9443–9445 par le même processus. Le certificat est
**auto-signé** (SAN = adresse IP) : le trafic est chiffré, mais le navigateur
affiche un avertissement tant qu'aucun domaine n'existe. Un certificat reconnu
exige un nom de domaine et les ports 80/443 — voir `docker/`, où Caddy les
obtient et les renouvelle seul.

Une surface par origine, chacune à la racine. C'est le point qui a demandé le
plus d'itérations : servir deux consoles sous des préfixes d'un même hôte
obligeait à réécrire leur HTML, donc leurs chemins d'assets et leurs polices —
trois défauts pour un. Chacune a maintenant son port.

Comptes de démonstration, mot de passe `Motema#2026` : `dev@motema.cd`
(éditeur), `admin@motema.cd` (super administrateur).

## Comment c'est fait

Quatre services systemd utilisateur, qui redémarrent au boot :

| Service | Port | Rôle |
|---|---|---|
| `motema-api` | 3210 (interne) | API NestJS, `.env` en 0600 |
| `motema-console-dev` | 3300 (interne) | Next.js, `basePath: /dev` |
| `motema-console-admin` | 3400 (interne) | Next.js, `basePath: /admin` |
| passerelle | 8000 (**public**) | `deploy/serveur.mjs` : fichiers du client + relais |

La passerelle est écrite en Node plutôt qu'en nginx : la machine n'a ni nginx
ni compilateur, et elle ne fait que servir des fichiers et relayer des requêtes.
`deploy/nginx-motema.conf` reste fourni pour un serveur qui en disposerait.

Les consoles n'ont plus de `basePath` : elles vivent à la racine de leur port et
la passerelle relaie tout, sans réécrire un octet. Le client Flutter est compilé
avec `API_URL=http://162.35.53.231:8000/v1` ; comme il est servi depuis la même
origine, il n'y a aucun CORS à gérer.

**Cookies et HTTPS.** Le cookie de session n'est marqué `Secure` que si la
requête arrive en HTTPS (`x-forwarded-proto`). En HTTP, un cookie `Secure` est
rejeté par le navigateur : la connexion répondait 200 et l'écran restait bloqué
sur la page de connexion. En attendant un certificat, le cookie circule sans
`Secure` — acceptable sur un réseau de recette, pas au-delà.

## Commandes

```bash
cd deploy
./demarrer.sh     # (re)démarre la passerelle
./arreter.sh
./etat.sh         # quatre lignes : api, client, console, admin
```

```bash
systemctl --user restart motema-api motema-console-dev motema-console-admin
journalctl --user -u motema-api -n 50
```

Journaux : `backend/logs/api.log`, `console-dev/logs/console.log`,
`console-admin/logs/console.log`, `public/logs/passerelle.log`.

## Ce qui manque pour une vraie mise en service

- **HTTPS.** L'accès est en clair sur le port 8000. Aucun certificat n'est
  possible sans nom de domaine ; il faut en réserver un et le faire pointer ici.
- **Le port 80 est fermé** sur cette machine. Le site n'est joignable que par
  `adresse:8000` tant que le fournisseur ne l'a pas ouvert.
- **SMS réels.** `SMS_PROVIDER=log` : le code est écrit dans le journal et
  renvoyé par l'API en développement. Il faut la fiche technique Thelingate.
- **APK.** Aucun build Android n'est produit ; l'installation reste impossible
  depuis le téléphone.
- **Copies de sauvegarde.** Aucune n'est en place. La base et les paquets
  vivent sur un seul disque, sans copie hors site.
- **Ce VPS héberge aussi deux autres applications** (MAGISTRAT, AMANDE KIN) et
  leurs bases. Tout partage le même disque : une seule panne les touche toutes.

## Règle à ne pas enfreindre

**Un seul propriétaire par port.** L'API a bouclé 425 fois en redémarrage parce
qu'un processus lancé à la main tenait le port 3210 : le service systemd
échouait en `EADDRINUSE`, tandis que l'ancien processus répondait — la
plateforme semblait fonctionner. Après tout lancement manuel, vérifier avec
`fuser 3210/tcp` et repasser la main à systemd.

## Ce qui a été appris en publiant

Trois défauts n'apparaissaient qu'en configuration réelle :

1. **Next derrière un sous-chemin.** Sans `basePath`, ses fichiers et ses appels
   partaient à la racine du site et se perdaient.
2. **Un `fetch` relatif depuis `/dev`.** Le formulaire de connexion appelait
   `/api/session`, que la passerelle envoyait au client Flutter : il recevait du
   HTML au lieu du JSON de session.
3. **Deux passerelles empilées**, comme pour les consoles : le script de
   démarrage qui tue par PID ne suffisait pas, il libère maintenant le port.
