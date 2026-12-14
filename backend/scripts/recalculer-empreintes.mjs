// Recalcule les empreintes et tailles des artefacts stockés sur disque.
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query(
  `select ar.id, ar.version_id, ar.url_objet, a.nom, v.version_name
   from artefact ar join version v on v.id = ar.version_id
   join application a on a.id = v.application_id`,
);
for (const r of rows) {
  const chemin = join(process.cwd(), 'storage', r.url_objet);
  try {
    const octets = readFileSync(chemin);
    const sha = createHash('sha256').update(octets).digest('hex');
    const taille = statSync(chemin).size;
    await client.query(`update artefact set sha256 = $2, taille_octets = $3 where id = $1`, [r.id, sha, taille]);
    await client.query(`update version set taille_octets = $2 where id = $1`, [r.version_id, taille]);
    console.log('ok', r.nom, r.version_name, sha.slice(0, 16), taille);
  } catch (e) {
    console.log('absent', r.nom, r.url_objet, e.message);
  }
}
await client.end();
