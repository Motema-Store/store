import { mkdir, open, copyFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pool, query } from './pool';
import { hacherMotDePasse } from '../console/console.service';

const SECTEURS = [
  ['9b0f0000-0000-4000-8000-000000000001', 'Commerce et distribution', 1],
  ['9b0f0000-0000-4000-8000-000000000002', 'Finance et comptabilité', 2],
  ['9b0f0000-0000-4000-8000-000000000003', 'Éducation et formation', 3],
  ['9b0f0000-0000-4000-8000-000000000004', 'Santé', 4],
];

const CATEGORIES = [
  ['c0000000-0000-4000-8000-000000000001', 'Finance et comptabilité', 'APPLICATION', 1],
  ['c0000000-0000-4000-8000-000000000002', 'Commerce', 'APPLICATION', 2],
  ['c0000000-0000-4000-8000-000000000003', 'Éducation', 'APPLICATION', 3],
  ['c0000000-0000-4000-8000-000000000004', 'Jeux de réflexion', 'JEU', 4],
];

const EDITEURS = [
  ['e0000000-0000-4000-8000-000000000001', 'ENTREPRISE', 'Motema Labs', 'VERIFIE', 'CD', 'Kinshasa'],
  ['e0000000-0000-4000-8000-000000000002', 'ENTREPRISE', 'Bana Studio', 'EN_ATTENTE', 'CD', 'Lubumbashi'],
];

const APPLICATIONS = [
  ['a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001',
   'cd.motema.lipa', 'Lipa', 'lipa', 'APPLICATION', 'c0000000-0000-4000-8000-000000000001',
   'Facturation, devis et reçus pour les commerces.', 'Facturation, devis et reçus pour les commerces. Travaille hors connexion et s’aligne sur la facture normalisée.', 205, 18874368],
  ['a0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001',
   'cd.motema.easystock', 'EasyStock', 'easystock', 'APPLICATION', 'c0000000-0000-4000-8000-000000000002',
   'Stock, caisse et inventaire hors connexion.', 'Stock, caisse et inventaire pour les magasins et dépôts, sur téléphone et sur poste.', 182, 12582912],
  ['a0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001',
   'cd.motema.immatrdc', 'ImmatRDC', 'immatrdc', 'APPLICATION', 'c0000000-0000-4000-8000-000000000002',
   'Démarches d’immatriculation et suivi de dossier.', 'Suivi des demandes d’immatriculation, pièces et rendez-vous.', 302, 25165824],
  ['a0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002',
   'cd.bana.bisolearn', 'Biso Learn', 'biso-learn', 'APPLICATION', 'c0000000-0000-4000-8000-000000000003',
   'Cours et exercices hors connexion.', 'Leçons, exercices et révisions téléchargeables pour travailler sans réseau.', 210, 44040192],
  ['a0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000002',
   'cd.bana.mokiliquest', 'Mokili Quest', 'mokili-quest', 'JEU', 'c0000000-0000-4000-8000-000000000004',
   'Aventure et énigmes à travers le Congo.', 'Jeu d’aventure et d’énigmes, jouable sans connexion.', 104, 88080384],
  ['a0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000002',
   'cd.bana.lenga', 'Lenga', 'lenga', 'JEU', 'c0000000-0000-4000-8000-000000000004',
   'Jeu de réflexion en lingala.', 'Jeu de réflexion et de vocabulaire en lingala et en français.', 130, 27262976],
];

async function main() {
  for (const [id, libelle, ordre] of SECTEURS) {
    await query(`insert into secteur (id, libelle, ordre) values ($1,$2,$3) on conflict (libelle) do nothing`,
      [id, libelle, ordre]);
  }
  for (const [id, libelle, rubrique, ordre] of CATEGORIES) {
    await query(`insert into categorie (id, libelle, rubrique, ordre) values ($1,$2,$3,$4)
                 on conflict (id) do nothing`, [id, libelle, rubrique, ordre]);
  }
  for (const [id, type, nom, statut, pays, ville] of EDITEURS) {
    await query(`insert into editeur (id, type, nom_public, statut_verification, pays, ville)
                 values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing`,
      [id, type, nom, statut, pays, ville]);
  }
  for (const a of APPLICATIONS) {
    const [id, ed, pkg, nom, slug, rubrique, cat, resume, longue, code, taille] = a as any;
    await query(
      `insert into application (id, editeur_id, package_name, nom, slug, rubrique, categorie_id,
                                resume, description_longue, icone_url, video_url, banniere_url, statut, maj_le)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'PUBLIEE', now() - ($13 || ' hours')::interval)
       on conflict (package_name) do nothing`,
      [id, ed, pkg, nom, slug, rubrique, cat, resume, longue,
       `/v1/assets/logos/${slug}.png`, `/v1/assets/videos/${slug}.mp4`, `/v1/assets/bannieres/${slug}.png`,
       String((code % 40) + 1)],
    );
    for (let i = 1; i <= 3; i++) {
      await query(
        `insert into capture (application_id, url, ordre, format)
         select $1, $2, $3, 'PHONE' where not exists
           (select 1 from capture where application_id = $1 and format = 'PHONE' and ordre = $3)`,
        [id, `/v1/assets/captures/${slug}-${i}.png`, i - 1],
      );
      await query(
        `insert into capture (application_id, url, ordre, format)
         select $1, $2, $3, 'TABLET' where not exists
           (select 1 from capture where application_id = $1 and format = 'TABLET' and ordre = $3)`,
        [id, `/v1/assets/captures/${slug}-t${i}.png`, i - 1],
      );
    }
    await query(
      `insert into version (application_id, version_name, version_code, min_sdk, cible_sdk,
                            taille_octets, empreinte_certificat, statut, publiee_le)
       values ($1,$2,$3,26,35,$4,$5,'PUBLIEE', now() - interval '2 days')
       on conflict (application_id, version_code) do nothing`,
      [id, `1.${code % 9}.0`, code, taille, '00:11:22:33:44:55:66:77:88:99:aa:bb:cc:dd:ee:ff'],
    );
    const v = await query(`select id from version where application_id = $1 and version_code = $2`, [id, code]);
    if (v[0]) {
      await query(
        `insert into artefact (version_id, type, sha256, taille_octets, url_objet)
         select $1, 'APK', repeat('0', 64), $2, $3
         where not exists (select 1 from artefact where version_id = $1)`,
        [v[0].id, taille, `objets/${slug}-${code}.apk`],
      );
      // Fichier creux de la taille annoncée : la recette peut vraiment le servir.
      const racine = process.env.STORAGE_DIR ?? join(process.cwd(), 'storage');
      const chemin = join(racine, 'objets', `${slug}-${code}.apk`);
      await mkdir(dirname(chemin), { recursive: true });
      const demo = join(process.cwd(), 'assets-public', 'demo-apks', `${slug}-${code}.apk`);
      if (existsSync(demo)) {
        await copyFile(demo, chemin);
      } else {
        const f = await open(chemin, 'w');
        await f.truncate(Number(taille));
        await f.close();
      }
      const octets = await readFile(chemin);
      const sha = createHash('sha256').update(octets).digest('hex');
      await query(
        `update artefact set type = 'APK', sha256 = $2, taille_octets = $3, url_objet = $4 where version_id = $1`,
        [v[0].id, sha, octets.length, `objets/${slug}-${code}.apk`],
      );
      await query(`update version set taille_octets = $2 where id = $1`, [v[0].id, octets.length]);
    }
  }
  const comptes = [
    ['c0000000-0000-4000-8000-000000000001', 'admin@motema.cd', 'Awa Nsimba', 'SUPER_ADMIN', null],
    ['c0000000-0000-4000-8000-000000000002', 'testeur@motema.cd', 'Jean Mbuyi', 'TESTEUR', null],
    ['c0000000-0000-4000-8000-000000000003', 'catalogue@motema.cd', 'Sarah Ilunga', 'CATALOGUE', null],
    ['c0000000-0000-4000-8000-000000000004', 'analyste@motema.cd', 'Paul Kabeya', 'ANALYSTE', null],
    ['c0000000-0000-4000-8000-000000000005', 'dev@motema.cd', 'Motema Labs', 'EDITEUR',
     'e0000000-0000-4000-8000-000000000001'],
  ];
  const hash = hacherMotDePasse('Motema#2026');
  for (const [id, email, nom, role, editeur] of comptes) {
    await query(
      `insert into compte_console (id, editeur_id, email, nom, role, mot_de_passe_hash)
       values ($1,$2,$3,$4,$5,$6) on conflict (email) do nothing`,
      [id, editeur, email, nom, role, hash],
    );
  }
  const dejaPromus = await query(
    `select count(*)::int as n from application where promotion_rang is not null`,
  );
  if (Number(dejaPromus[0]?.n ?? 0) === 0) {
    const promus = await query(
      `select id from application where statut = 'PUBLIEE' order by maj_le desc limit 6`,
    );
    for (let i = 0; i < promus.length; i++) {
      await query(`update application set promotion_rang = $2 where id = $1`, [promus[i].id, String(i + 1)]);
    }
  }
  console.log('Jeu de démonstration en place.');
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
