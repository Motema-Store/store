import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

const APPS = [
  ['biso-learn', 210], ['easystock', 182], ['immatrdc', 302],
  ['lenga', 130], ['lipa', 205], ['mokili-quest', 104],
];
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
for (const [slug, code] of APPS) {
  const rel = `objets/${slug}-${code}.apk`;
  const path = join(process.cwd(), 'storage', rel);
  const octets = readFileSync(path);
  const sha = createHash('sha256').update(octets).digest('hex');
  const taille = statSync(path).size;
  const r = await client.query(
    `select ar.id, ar.version_id from application a
     join version v on v.application_id = a.id
     join artefact ar on ar.version_id = v.id
     where a.slug = $1 and v.version_code = $2`,
    [slug, code],
  );
  for (const row of r.rows) {
    await client.query(
      `update artefact set type = 'APK', sha256 = $2, taille_octets = $3, url_objet = $4 where id = $1`,
      [row.id, sha, taille, rel],
    );
    await client.query(`update version set taille_octets = $2 where id = $1`, [row.version_id, taille]);
    console.log('ok', slug, code, sha.slice(0, 16), taille);
  }
}
await client.end();
