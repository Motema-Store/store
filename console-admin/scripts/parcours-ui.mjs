// Parcours réel dans la console d'administration : une soumission préparée par
// l'API, puis affectée et décidée au navigateur. Écrit des captures au passage.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fabriquerApk } from '../../backend/scripts/fixture-apk.mjs';
import puppeteer from 'puppeteer-core';

const BASE = process.env.CONSOLE ?? 'http://127.0.0.1:3400';
const API = process.env.API ?? 'http://127.0.0.1:3210/v1';
const CHROME = process.env.CHROME ?? '/home/hermes/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome';
const CAPTURES = new URL('../captures/', import.meta.url).pathname;
mkdirSync(CAPTURES, { recursive: true });

let ok = 0, ko = 0;
const lignes = [];
const verifier = (nom, cond, detail = '') => {
  cond ? ok++ : ko++;
  const l = `${cond ? 'OK ' : 'ÉCHEC'} ${nom}${detail ? ' — ' + detail : ''}`;
  lignes.push(l);
  if (!cond) console.log(l);
};

async function appel(methode, chemin, corps, jeton) {
  const r = await fetch(API + chemin, {
    method: methode,
    headers: {
      ...(corps ? { 'content-type': 'application/json' } : {}),
      ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const t = await r.text();
  return { statut: r.status, data: t ? JSON.parse(t) : null };
}

// --- Préparation par l'API : un éditeur soumet une version
const suffixe = Date.now().toString().slice(-5);
const session = await appel('POST', '/console/sessions', { email: 'dev@motema.cd', motDePasse: 'Motema#2026' });
const D = session.data.accessToken;
const cats = await appel('GET', '/categories');
const app = await appel('POST', '/dev/apps', {
  nom: `Revue ${suffixe}`, packageName: `cd.motema.revue${suffixe}`, rubrique: 'APPLICATION',
  categorieId: cats.data.data[0].id, descriptionCourte: 'Préparée pour la recette de la console.',
}, D);
const v = await appel('POST', `/dev/apps/${app.data.id}/versions`, {
  versionName: '1.0.0', versionCode: 100, minSdk: 26, notes: 'Version de recette.',
}, D);
const paquet = fabriquerApk();
const sha = createHash('sha256').update(paquet).digest('hex');
const url = await appel('POST', `/dev/versions/${v.data.id}/upload-url`, {
  sha256: sha, tailleOctets: paquet.length, contentType: 'application/vnd.android.package-archive',
}, D);
const depot = await fetch(url.data.url, {
  method: 'PUT', headers: { 'content-type': 'application/vnd.android.package-archive' }, body: paquet,
});
if (!depot.ok) throw new Error('dépôt du paquet impossible');
await appel('POST', `/dev/versions/${v.data.id}/upload-complete`, { uploadId: url.data.uploadId }, D);
const soumission = await appel('POST', `/dev/versions/${v.data.id}/submit`, {
  declarationDroits: true, pointsDeTest: ['créer un élément', 'vue hors connexion'],
}, D);
if (soumission.statut !== 202) throw new Error('soumission non créée : ' + JSON.stringify(soumission.data));
const reference = soumission.data.reference;

// --- Parcours navigateur
const navigateur = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  defaultViewport: { width: 1440, height: 1000 },
  protocolTimeout: 120000,
});
const page = await navigateur.newPage();

const attendre = async () => {
  await page.waitForFunction(
    () => window.next !== undefined, { timeout: 15000 },
  ).catch(() => {});
  await new Promise((r) => setTimeout(r, 900));
};

try {
  // 1. Connexion
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('form');
  await attendre();
  await page.type('input[type=email]', 'admin@motema.cd');
  await page.type('input[type=password]', 'Motema#2026');
  await page.click('button[type=submit]');
  await page.waitForFunction(
    () => location.pathname === '/' && document.body.innerText.includes('File de validation'),
    { timeout: 30000 },
  );
  const h1 = await page.$eval('h1', (e) => e.textContent ?? '');
  verifier('connexion administrateur', /File de validation/.test(h1), h1.trim());
  await page.screenshot({ path: CAPTURES + '01-tableau-de-bord.png', fullPage: true });

  // 2. La file contient la soumission préparée
  await page.goto(`${BASE}/file`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('table');
  const texteFile = await page.evaluate(() => document.body.innerText);
  verifier('soumission présente dans la file', texteFile.includes(reference), reference);

  // 3. Ouvrir la soumission
  await page.evaluate((ref) => {
    const cellule = [...document.querySelectorAll('td')].find((t) => t.textContent?.includes(ref));
    const ligne = cellule?.closest('tr');
    const lien = ligne?.querySelector('a');
    if (lien) lien.click();
  }, reference);
  await page.waitForFunction(
    () => /^\/soumissions\/[0-9a-f-]{36}$/.test(location.pathname),
    { timeout: 20000 },
  );
  await page.waitForSelector('select');
  await attendre();
  await page.screenshot({ path: CAPTURES + '02-soumission.png', fullPage: true });

  const texteDetail = await page.evaluate(() => document.body.innerText);
  verifier('contrôles affichés', /Signature .* v2\/v3 oui/i.test(texteDetail) || texteDetail.includes('Archive lisible'));
  verifier('points de l’éditeur affichés', texteDetail.toLowerCase().includes('hors connexion'));

  // 4. Affectation au testeur
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Affecter')?.click();
  });
  await new Promise((r) => setTimeout(r, 1200));
  const apresAffect = await page.evaluate(() => document.body.innerText);
  verifier('affectation prise en compte', /Actuellement :/.test(apresAffect));

  // 5. Décision : approbation motivée
  await page.evaluate(() => {
    const radios = [...document.querySelectorAll('input[type=radio]')];
    if (radios[0]) radios[0].click();
  });
  await page.type('textarea', 'Parcours vérifiés, paquet conforme, empreinte contrôlée. Publication acceptée.');
  await page.screenshot({ path: CAPTURES + '03-decision.png', fullPage: true });
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Enregistrer la décision'))?.click();
  });
  await page.waitForFunction(() => location.pathname === '/file', { timeout: 30000 });
  await attendre();
  await page.screenshot({ path: CAPTURES + '04-file-apres.png', fullPage: true });

  // 6. Journal
  await page.goto(`${BASE}/journal`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('table');
  const texteJournal = await page.evaluate(() => document.body.innerText);
  verifier('journal : décision tracée', texteJournal.includes('decision.approuver'));
  verifier('journal : publication tracée', texteJournal.includes('publication'));
  await page.screenshot({ path: CAPTURES + '05-journal.png', fullPage: true });

  // 7. L'application est publiée côté catalogue public
  const fiche = await appel('GET', `/apps/${app.data.slug}`);
  verifier('application publiée', fiche.statut === 200 && fiche.data?.statut === 'PUBLIEE',
    `statut ${fiche.data?.statut ?? fiche.statut}`);

  console.log(lignes.join('\n'));
  console.log(`\n${ok} réussis, ${ko} échoués`);
  process.exitCode = ko === 0 ? 0 : 1;
} catch (e) {
  console.error('Parcours interrompu :', e?.message);
  await page.screenshot({ path: CAPTURES + '99-echec.png', fullPage: true }).catch(() => {});
  console.log(lignes.join('\n'));
  process.exitCode = 1;
} finally {
  await navigateur.close();
}
