# Motema — Console d'administration

Next.js 15 (App Router) · React 19 · décembre 2026

La console de l'équipe Motema : ouvrir une soumission, l'affecter, décider,
modérer, administrer le catalogue — chaque action motivée et journalisée.

## Démarrer

L'API doit tourner (port 3210). Puis :

```bash
cp .env.example .env.local     # MOTEMA_API=http://127.0.0.1:3210/v1
npm install
npm run build
npm run serve                  # http://localhost:3400 — libère le port avant de démarrer
npm start                      # variante simple, si le port est libre
```

Comptes de démonstration (mot de passe `Motema#2026`) :

| Courriel | Rôle |
|---|---|
| admin@motema.cd | Super administrateur |
| testeur@motema.cd | Testeur |
| catalogue@motema.cd | Gestionnaire de catalogue |
| analyste@motema.cd | Analyste |

Un compte éditeur est refusé à la connexion : il a sa propre console.

## Écrans

| Route | Contenu |
|---|---|
| `/` | file en un coup d'œil : compteurs, plus anciennes, charge par testeur, dernières décisions |
| `/file` | file complète, filtres par statut, âge en heures, affectation |
| `/soumissions/[id]` | contrôles de l'atelier, points annoncés, échanges, affectation, décision |
| `/editeurs` | dossiers, vérification et refus motivés |
| `/catalogue` | catégories, secteurs, sélections ; création à chaud |
| `/signalements` | file des signalements, traitement ou rejet |
| `/utilisateurs` | recherche, suspension, réactivation |
| `/journal` | journal d'audit en ajout seul |

**La décision** propose trois issues — approuver, correction, rejet — avec un
motif imposé et un commentaire de dix caractères minimum. Une approbation peut
être planifiée ; sans date, la publication est immédiate. Le bouton reste
désactivé tant que le commentaire est trop court : on ne décide pas par accident.

## Ce que la console interdit

- **Décider sans motif** : le formulaire l'exige, l'API le vérifie.
- **Décider deux fois** : la seconde tentative répond 409.
- **Affecter à un rôle qui ne teste pas** : seuls les testeurs et responsables
  de validation apparaissent dans la liste.
- **Publier sans décision** : il n'existe aucune action de publication dans
  l'interface ; la publication est un effet de l'approbation.

## Authentification

Même schéma que la console développeur : le jeton reste dans un cookie
`httpOnly` ; les pages serveur l'ajoutent en en-tête ; les actions passent par
`/api/proxy`, qui le rajoute côté serveur. Le nom et le rôle du compte sont dans
un second cookie lisible, sans secret — uniquement pour l'affichage.

## Vérifier

```bash
node scripts/parcours-ui.mjs
```

Le script prépare une soumission par l'API (un éditeur téléverse un paquet de
recette), puis pilote un vrai navigateur : connexion, file, ouverture de la
soumission, affectation au testeur, décision d'approbation, vérification du
journal et de la publication côté catalogue public.

```
OK  connexion administrateur
OK  soumission présente dans la file
OK  contrôles affichés
OK  points de l'éditeur affichés
OK  affectation prise en compte
OK  journal : décision tracée
OK  journal : publication tracée
OK  application publiée
```

Cinq captures sont écrites dans `captures/`.

## Limites connues

- **Pas de test isolé depuis la console** : le validateur ne peut pas lancer
  l'analyse ; elle se fait à la soumission, avec les outils disponibles.
- **Pas d'écran d'édition d'une application publiée** : suspension seulement.
- **Pas de gestion des comptes de console** (créer un testeur, changer un rôle).
- **Le rapport d'analyse n'affiche pas les permissions extraites** : l'atelier
  ne les lit pas encore.
- **Pas de test de composant** : la vérification est le parcours navigateur.

## Structure

```
app/
  page.tsx                  tableau de bord
  file/page.tsx             file de validation
  soumissions/[id]/page.tsx fiche de décision
  editeurs/page.tsx         vérification des éditeurs
  catalogue/page.tsx        nœuds de catalogue
  signalements/page.tsx     modération
  utilisateurs/page.tsx     comptes utilisateurs
  journal/page.tsx          audit
  login/page.tsx            connexion (comptes internes)
  api/session/route.ts      session, cookie httpOnly
  api/proxy/[...]/route.ts  relais authentifié
components/
  coquille.tsx              navigation, compte, thème
  actions.tsx               décision, affectation, actions motivées, création de nœud
lib/
  api.ts                    appels serveur, profil
  format.ts                 libellés, couleurs de statut, rôles
scripts/parcours-ui.mjs     parcours navigateur
```
