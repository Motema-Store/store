import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pool } from './pool';

function dossierMigrations(): string {
  const compile = join(__dirname, 'migrations');
  if (existsSync(compile)) return compile;
  // exécution depuis les sources (scripts npm run migrate:src)
  return join(__dirname, '..', '..', 'src', 'db', 'migrations');
}

async function main() {
  const dossier = dossierMigrations();
  const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.sql')).sort();

  await pool.query(
    `create table if not exists schema_migrations (
       version text primary key,
       applied_at timestamptz not null default now()
     )`,
  );

  for (const fichier of fichiers) {
    const deja = await pool.query('select 1 from schema_migrations where version = $1', [fichier]);
    if (deja.rowCount) {
      console.log(`= ${fichier} déjà appliquée`);
      continue;
    }
    const sql = readFileSync(join(dossier, fichier), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(sql);
      await client.query('insert into schema_migrations(version) values ($1)', [fichier]);
      await client.query('commit');
      console.log(`+ ${fichier}`);
    } catch (e) {
      await client.query('rollback');
      console.error(`! ${fichier}`, e);
      process.exitCode = 1;
      return;
    } finally {
      client.release();
    }
  }
  await pool.end();
}

main();
