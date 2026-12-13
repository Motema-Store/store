// Données de présentation et de mise en avant pour la démonstration.
// Idempotent : relançable sans doublon (les captures sont remplacées).
import 'dotenv/config';
import pg from 'pg';

const APPS = [
  ['lipa', 'Lipa'],
  ['easystock', 'EasyStock'],
  ['immatrdc', 'ImmatRDC'],
  ['lenga', 'Lenga'],
  ['biso-learn', 'Biso Learn'],
  ['mokili-quest', 'Mokili Quest'],
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await client.query('begin');
  let rang = 1;
  for (const [slug] of APPS) {
    const logo = `/v1/assets/logos/${slug}.png`;
    const banniere = `/v1/assets/bannieres/${slug}.png`;
    const video = '/v1/assets/videos/presentation.mp4';
    const r = await client.query(
      `update application set icone_url = $1, banniere_url = $2, video_url = $3,
         promotion_rang = $4, promotion_jusqu = now() + interval '90 days', maj_le = now()
       where slug = $5 returning id`,
      [logo, banniere, video, rang, slug],
    );
    if (r.rowCount === 0) { console.log('absent', slug); rang++; continue; }
    const id = r.rows[0].id;
    await client.query('delete from capture where application_id = $1', [id]);
    for (let i = 1; i <= 3; i++) {
      await client.query(
        `insert into capture (application_id, url, ordre, format, largeur, hauteur)
         values ($1, $2, $3, 'PHONE', 1080, 1920)`,
        [id, `/v1/assets/captures/${slug}-${i}.png`, i - 1],
      );
    }
    console.log('ok', slug, 'rang', rang);
    rang++;
  }
  await client.query('commit');
} catch (e) {
  await client.query('rollback');
  console.error(e);
  process.exitCode = 1;
} finally {
  await client.end();
}
