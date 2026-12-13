import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

process.env.DATABASE_URL =
  process.env.DATABASE_URL_TEST ?? 'postgres://postgres@127.0.0.1:5432/motema_store_test';

execFileSync('node', ['dist/db/migrate.js'], { env: process.env, stdio: 'ignore' });

const { pool, query } = await import('../dist/db/pool.js');
const { PublicationService } = await import('../dist/publication/publication.service.js');
const { NotificationService } = await import('../dist/notification/notification.service.js');

const publication = new PublicationService(new NotificationService());
const acteur = { id: 'c0000000-0000-4000-8000-000000000001', nom: 'Test' };

async function preparer() {
  await query(`truncate table soumission, version, application, editeur, journal_audit, compte_console restart identity cascade`);
  await query(
    `insert into compte_console (id, email, nom, role, mot_de_passe_hash)
     values ('c0000000-0000-4000-8000-000000000001','test@motema.cd','Test','SUPER_ADMIN','x')`);
  const ed = await query(
    `insert into editeur (type, nom_public, statut_verification) values ('ENTREPRISE','Test','VERIFIE') returning id`);
  const cat = await query(
    `insert into categorie (libelle, rubrique) values ('Test','APPLICATION') returning id`);
  const app = await query(
    `insert into application (editeur_id, package_name, nom, slug, rubrique, categorie_id, statut)
     values ($1,'cd.test.app','Test','test','APPLICATION',$2,'BROUILLON') returning id`,
    [ed[0].id, cat[0].id]);
  const v = await query(
    `insert into version (application_id, version_name, version_code, min_sdk, statut)
     values ($1,'1.0.0',1,26,'EN_VALIDATION') returning id`, [app[0].id]);
  const s = await query(
    `insert into soumission (reference, application_id, version_id, statut)
     values ('SUB-TEST-0001',$1,$2,'EN_ATTENTE') returning id`, [app[0].id, v[0].id]);
  return { appId: app[0].id, versionId: v[0].id, soumissionId: s[0].id };
}

test('publication : refusée sans décision d’approbation', async () => {
  const { soumissionId } = await preparer();
  await assert.rejects(
    () => publication.publier(soumissionId, acteur),
    (e) => e.code === 'TRANSITION_FORBIDDEN' || e.code === 'TRANSITION_FORBIDDEN',
  );
  const s = await query(`select statut from soumission where id = $1`, [soumissionId]);
  assert.equal(s[0].statut, 'EN_ATTENTE');
});

test('publication : approuvée, idempotente', async () => {
  const { appId, versionId, soumissionId } = await preparer();
  await query(
    `insert into decision (soumission_id, resultat, motif_code, commentaire, decideur_id)
     values ($1,'APPROUVER','CONFORME','Test de publication.','c0000000-0000-4000-8000-000000000001')`,
    [soumissionId]);

  const premier = await publication.publier(soumissionId, acteur);
  assert.equal(premier.publiee, true);
  assert.equal(premier.dejaPubliee, false);

  const second = await publication.publier(soumissionId, acteur);
  assert.equal(second.dejaPubliee, true);

  const app = await query(`select statut from application where id = $1`, [appId]);
  const v = await query(`select statut from version where id = $1`, [versionId]);
  const s = await query(`select statut from soumission where id = $1`, [soumissionId]);
  assert.equal(app[0].statut, 'PUBLIEE');
  assert.equal(v[0].statut, 'PUBLIEE');
  assert.equal(s[0].statut, 'PUBLIEE');

  const audit = await query(`select action from journal_audit where cible_id = $1`, [soumissionId]);
  assert.ok(audit.length >= 1, 'la publication est journalisée');

  await pool.end();
});
