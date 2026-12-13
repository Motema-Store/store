// Parcours réel dans la console, au navigateur : connexion, création,
// téléversement d'un paquet, soumission. Écrit des captures au passage.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fabriquerApk } from '../../backend/scripts/fixture-apk.mjs';
import puppeteer from 'puppeteer-core';

const BASE = process.env.CONSOLE ?? 'http://127.0.0.1:3300';
const CHROME = process.env.CHROME ?? '/home/hermes/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome';
const CAPTURES = new URL('../captures/', import.meta.url).pathname;
mkdirSync(CAPTURES, { recursive: true });

const paquet = new URL('../recette.apk', import.meta.url).pathname;
writeFileSync(paquet, fabriquerApk());

const suffixe = Date.now().toString().slice(-5);
let ok = 0, ko = 0;
const lignes = [];
const verifier = (nom, cond, detail = '') => {
  cond ? ok++ : ko++;
  const l = `${cond ? 'OK ' : 'ÉCHEC'} ${nom}${detail ? ' — ' + detail : ''}`;
  lignes.push(l);
  if (!cond) console.log(l);
};

const navigateur = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,1000'],
  defaultViewport: { width: 1440, height: 1000 },
});
const page = await navigateur.newPage();
const etape = (m) => console.log('· ' + m);
const apresChargement = async () => {
  await page.waitForFunction(
    () => window.next !== undefined || document.querySelector('[data-hydrated]') !== null,
    { timeout: 15000 },
  ).catch(() => {});
  await new Promise((r) => setTimeout(r, 1200));
};
page.on('console', (m) => { if (m.type() === 'error') console.log('navigateur:', m.text().slice(0, 200)); });
page.on('response', (r) => { if (r.status() >= 400) console.log('   HTTP', r.status(), r.url().replace(BASE, '')); });
page.on('pageerror', (e) => console.log('   erreur JS:', e.message.slice(0, 200)));

try {
  // 1. Connexion
  etape('connexion');
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('form');
  await apresChargement();
  await page.screenshot({ path: CAPTURES + '01-connexion.png' });
  await page.type('input[type=email]', 'dev@motema.cd');
  await page.type('input[type=password]', 'Motema#2026');
  const attenteSession = page.waitForResponse((r) => r.url().includes('/api/session'), { timeout: 20000 });
  await page.click('button[type=submit]');
  try {
    const rep = await attenteSession;
    console.log('   /api/session →', rep.status(), (await rep.text()).slice(0, 200));
  } catch {
    console.log('   /api/session : aucune réponse');
  }
  await page.waitForFunction(
    () => location.pathname === '/' && document.body.innerText.includes('Vos applications'),
    { timeout: 30000 },
  );
  const h1 = await page.$eval('h1', (e) => e.textContent ?? '');
  verifier('connexion et tableau de bord', /Motema Labs/.test(h1), h1.trim());
  await page.screenshot({ path: CAPTURES + '02-tableau-de-bord.png', fullPage: true });

  // 2. Création d'application
  etape('tableau de bord chargé');
  await page.goto(`${BASE}/apps/new`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('form');
  await apresChargement();
  await page.type('input[placeholder="Lipa"]', `Agenda ${suffixe}`);
  await page.type('input[placeholder="cd.motema.lipa"]', `cd.studiotest.ui${suffixe}`);
  await page.type('input[placeholder^="Facturation"]', 'Agenda et rappels hors connexion.');
  await page.screenshot({ path: CAPTURES + '03-nouvelle-application.png', fullPage: true });
  await page.click('button[type=submit]');
  await page.waitForFunction(
    () => /^\/apps\/[0-9a-f-]{36}$/.test(location.pathname),
    { timeout: 30000 },
  );
  const urlApp = page.url();
  verifier('application créée', /\/apps\/[0-9a-f-]{36}$/.test(urlApp), urlApp.replace(BASE, ''));

  // 3. Assistant de version — étape 1
  etape('application créée');
  await page.goto(urlApp + '/versions/new', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('form');
  await apresChargement();
  await page.screenshot({ path: CAPTURES + '04-version-etape-1.png', fullPage: true });
  await Promise.all([
    page.waitForSelector('input[type=file]', { timeout: 15000 }),
    page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Continuer'))?.click()),
  ]);

  // 4. Étape 2 — fichier
  etape('étape 1 validée');
  await page.screenshot({ path: CAPTURES + '05-version-paquet.png', fullPage: true });
  const champ = await page.$('input[type=file]');
  await champ.uploadFile(paquet);
  await page.waitForSelector('textarea', { timeout: 60000 });

  // 5. Étape 3 — conformité
  etape('paquet déposé');
  await page.waitForSelector('textarea', { timeout: 30000 });
  await page.type('textarea', 'créer un rendez-vous\nvue du jour hors connexion');
  await page.type('input[type=url]', 'https://motema.cd/confidentialite');
  await page.click('input[type=checkbox]');
  await page.screenshot({ path: CAPTURES + '06-version-conformite.png', fullPage: true });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Continuer')?.click());

  // 6. Étape 4 — récapitulatif et envoi
  etape('conformité validée');
  await page.waitForFunction(() => document.body.innerText.includes('Soumettre à validation'), { timeout: 15000 });
  await page.screenshot({ path: CAPTURES + '07-version-recapitulatif.png', fullPage: true });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Soumettre à validation'))?.click());
  await page.waitForFunction(
    () => /^\/submissions\/[0-9a-f-]{36}$/.test(location.pathname),
    { timeout: 30000 },
  );
  const urlSoumission = page.url();
  const texte = await page.evaluate(() => document.body.innerText);
  verifier('soumission déposée', /\/submissions\/[0-9a-f-]{36}$/.test(urlSoumission), urlSoumission.replace(BASE, ''));
  verifier('statut affiché', /En attente|Correction demandée/.test(texte));
  verifier('contrôles affichés', texte.includes('Contrôles'));
  await page.screenshot({ path: CAPTURES + '08-soumission.png', fullPage: true });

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
