import 'dotenv/config';
import pg from 'pg';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const apps = (await c.query(`select id, slug, nom from application where slug in ('lipa','easystock','immatrdc','lenga','biso-learn','mokili-quest') order by slug`)).rows;
const users = (await c.query(`select id from utilisateur order by cree_le limit 4`)).rows;
const noms = ['Awa N.', 'Patrick M.', 'Grâce K.', 'Jonathan B.'];
for (let i = 0; i < users.length; i++) {
  await c.query('update utilisateur set nom=$1 where id=$2', [noms[i], users[i].id]);
}
const textes = [
  ['Simple et vraiment utile.', 'Interface claire, je l’utilise chaque jour.', 'Ça marche même avec une connexion faible.'],
  ['Bon outil pour le commerce.', 'J’aimerais plus de statistiques.', 'Très pratique au quotidien.'],
  ['Les démarches sont plus claires.', 'Il manque encore quelques catégories.', 'Merci pour cette application.'],
  ['Jeu agréable et bien pensé.', 'Parfait pour apprendre le lingala.', 'Quelques niveaux en plus seraient bien.'],
  ['Les cours sont faciles à suivre.', 'Le mode hors ligne est précieux.', 'Très bonne initiative.'],
  ['Belle aventure, dépaysante.', 'Les énigmes sont bien dosées.', 'J’attends la suite.'],
];
const notes = [5, 4, 5];
for (let a = 0; a < apps.length; a++) {
  const app = apps[a];
  const racines = [];
  for (let i = 0; i < 3; i++) {
    const u = users[(a + i) % users.length];
    const r = await c.query(
      `insert into avis (application_id, utilisateur_id, note, texte) values ($1,$2,$3,$4)
       on conflict (application_id, utilisateur_id) where parent_id is null do nothing
       returning id`,
      [app.id, u.id, notes[i], textes[a][i]],
    );
    if (r.rows[0]) racines.push(r.rows[0].id);
  }
  if (app.slug === 'lipa' && racines.length > 0) {
    const r1 = await c.query(
      `insert into avis (application_id, utilisateur_id, parent_id, texte) values ($1,$2,$3,$4) returning id`,
      [app.id, users[1].id, racines[0], 'Merci, c’est exactement ce qu’il me fallait pour mes reçus.'],
    );
    await c.query(
      `insert into avis (application_id, utilisateur_id, parent_id, texte) values ($1,$2,$3,$4)`,
      [app.id, users[2].id, r1.rows[0].id, 'Et le mode hors ligne sauve vraiment la mise.'],
    );
  }
  await c.query('update application set video_url=$1 where id=$2', [`/v1/assets/videos/${app.slug}.mp4`, app.id]);
  console.log(app.slug, 'avis', racines.length);
}
await c.end();
