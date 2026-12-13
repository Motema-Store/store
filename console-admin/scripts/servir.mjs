// Démarre la console en libérant d'abord le port : plus jamais deux serveurs
// Next empilés, plus jamais de build périmé servi.
import { execSync, spawn } from 'node:child_process';
import { openSync } from 'node:fs';

const port = process.argv[2] ?? '3400';

try {
  execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' });
  console.log(`port ${port} libéré`);
} catch {
  console.log(`port ${port} déjà libre`);
}
await new Promise((r) => setTimeout(r, 800));

const journal = openSync(`./next-${port}.log`, 'w');
const enfant = spawn('npx', ['next', 'start', '-p', port], {
  detached: true,
  stdio: ['ignore', journal, journal],
});
enfant.unref();

// Attendre que le port réponde vraiment, puis donner le PID qui écoute.
let ecoute = 'inconnu';
for (let i = 0; i < 20; i++) {
  await new Promise((r) => setTimeout(r, 500));
  try {
    ecoute = execSync(`fuser ${port}/tcp 2>/dev/null`, { encoding: 'utf8' }).trim() || 'inconnu';
    if (ecoute !== 'inconnu') break;
  } catch {
    /* pas encore prêt */
  }
}
console.log(`console prête sur ${port} · processus ${ecoute} · journal next-${port}.log`);
