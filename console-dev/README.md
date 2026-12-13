# Motema — Console développeur

Next.js 15 (App Router) · React 19 · décembre 2026

La console des éditeurs : se connecter, créer une application, ouvrir une
version, téléverser un paquet, le soumettre et suivre la décision.

## Démarrer

L'API doit tourner (port 3210). Puis :

```bash
cp .env.example .env.local     # MOTEMA_API=http://127.0.0.1:3210/v1
npm install
npm run build
npm run serve                  # http://localhost:3300 — libère le port avant de démarrer
npm start                      # variante simple, si le port est libre
```

Compte de démonstration : `dev@motema.cd` / `Motema#2026`.

## Écrans

| Route | Contenu |
|---|---|
| `/login` | courriel et mot de passe, erreur explicite |
| `/` | éditeur, état de vérification, compteurs, applications, soumissions récentes |
| `/apps/new` | nom, identifiant de paquet, rubrique, catégorie, secteurs |
| `/apps/[id]` | fiche, versions tous statuts, soumissions |
| `/apps/[id]/versions/new` | assistant en quatre étapes |
| `/submissions/[id]` | contrôles, décision, observations, réponse |
| `/compte` | nom public, type, pièces déposées |

L'assistant : **informations** (version, code, Android minimum, notes) →
**paquet** (empreinte calculée dans le navigateur, URL signée, dépôt direct,
contrôle serveur) → **conformité** (cinq points de test, politique, déclaration)
→ **récapitulatif** puis envoi.

## Comment l'authentification circule

Le jeton de console n'est **jamais** exposé au JavaScript de la page :

1. `POST /api/session` appelle l'API, reçoit le jeton et le pose en cookie
   `httpOnly`, `sameSite=lax`, huit heures.
2. Les pages serveur lisent ce cookie et appellent l'API avec l'en-tête
   `Authorization`.
3. Les formulaires clients passent par `/api/proxy/…`, qui ajoute le jeton
   côté serveur.

Conséquence : une faille XSS dans la console ne donne pas le jeton. C'est aussi
pourquoi il n'y a aucun `localStorage` dans le code.

## Vérifier

```bash
node scripts/parcours-ui.mjs
```

Le script pilote un vrai navigateur : connexion, création d'une application,
téléversement d'un paquet de recette, soumission, arrivée sur la page de suivi.
Il écrit huit captures dans `captures/`.

```
OK  connexion et tableau de bord — Motema Labs
OK  application créée — /apps/<id>
OK  soumission déposée — /submissions/<id>
OK  statut affiché
OK  contrôles affichés
```

Le paquet de recette est fabriqué par `../backend/scripts/fixture-apk.mjs` :
une archive ZIP valide, avec manifeste, code et signature factices. Il sert à
éprouver la chaîne, pas à installer quoi que ce soit.

## Limites connues

- **Pas encore d'édition du profil** : nom public et description sont en
  lecture ; la route PATCH existe, l'écran viendra.
- **Pas de second facteur** à la connexion, alors que le dossier le prévoit
  pour les comptes internes.
- **Pas de centre de notifications** dans la console (l'API en produit pour les
  utilisateurs, pas pour les éditeurs).
- **Pas de gestion des captures d'écran** : les URL de captures existent dans
  l'API, l'écran de téléversement d'images n'est pas fait.
- **Aucun test de composant** : la vérification est le parcours navigateur.

## Structure

```
app/
  layout.tsx            polices, feuille globale
  page.tsx              tableau de bord
  login/page.tsx        connexion
  apps/new/page.tsx     création
  apps/[id]/page.tsx    fiche et versions
  apps/[id]/versions/new/page.tsx   assistant
  submissions/[id]/page.tsx         suivi
  compte/page.tsx       profil éditeur
  api/session/route.ts  connexion, cookie httpOnly
  api/proxy/[...]/route.ts          relais authentifié
components/
  coquille.tsx          navigation, compte, thème
  formulaire-app.tsx    création d'application
  assistant-version.tsx assistant en quatre étapes
  reponse.tsx           réponse aux observations
lib/api.ts              appels serveur, libellés, couleurs de statut
scripts/parcours-ui.mjs parcours navigateur
```
