
import puppeteer from 'puppeteer-core';
const C = '/home/hermes/motema/store/client/captures/';
const b = await puppeteer.launch({ executablePath: '/home/hermes/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'], defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2 } });
const p = await b.newPage();
const d = (ms) => new Promise(r => setTimeout(r, ms));
const texte = () => p.evaluate(() => document.body.innerText);
const clicPar = async (mode, v) => {
  const r = await p.evaluate((mode, v) => {
    const n = [...document.querySelectorAll('flt-semantics')].find(e => {
      const t = (e.textContent||'').trim();
      if (mode === 'texte') return t.includes(v);
      if (mode === 'bouton') return e.getAttribute('role')==='button' && t.includes(v);
      return false;
    });
    if (!n) return null; const r = n.getBoundingClientRect();
    return { x: r.x + r.width/2, y: r.y + r.height/2 };
  }, mode, v);
  if (!r) { console.log('introuvable', v); return false; }
  await p.mouse.click(r.x, r.y); return true;
};
await p.goto('http://127.0.0.1:3500', { waitUntil: 'networkidle2', timeout: 60000 });
await d(4000);
const sel = 'input[aria-label="Numéro de téléphone"]';
await p.waitForSelector(sel); await p.click(sel); await d(200);
await p.keyboard.type('848201511', { delay: 40 });
await clicPar('bouton', 'Recevoir le code');
await p.waitForFunction(() => document.body.innerText.includes('Six chiffres'), { timeout: 25000 });
await d(700);
const code = ((await texte()).match(/le code est (\d{6})/) || [])[1];
await p.waitForSelector('input'); await p.click('input'); await d(200);
await p.keyboard.type(code, { delay: 40 });
await clicPar('bouton', 'Vérifier');
await p.waitForFunction(() => /secteur|Bonsoir|Bonjour/i.test(document.body.innerText), { timeout: 25000 });
await d(1200);
if (/secteur/i.test(await texte())) await clicPar('bouton', 'Passer');
await p.waitForFunction(() => document.body.innerText.includes('Nouveautés'), { timeout: 25000 });
await d(2000);

await clicPar('texte', 'Profil');
await p.waitForFunction(() => document.body.innerText.includes('Apparence'), { timeout: 20000 });
await d(1000);
await p.screenshot({ path: C + '13-profil.png' });
await clicPar('texte', 'Favoris');
await d(2200);
await p.screenshot({ path: C + '14-favoris.png' });
await p.goBack(); await d(800);
await clicPar('texte', 'Notifications');
await d(2200);
await p.screenshot({ path: C + '15-notifications.png' });
await p.goBack(); await d(800);
await clicPar('texte', 'Mes téléchargements');
await d(2200);
await p.screenshot({ path: C + '16-mes-applis.png' });
await p.goBack(); await d(800);
await clicPar('texte', 'Apparence');
await d(1200);
await clicPar('texte', 'Sombre');
await d(1600);
await p.screenshot({ path: C + '17-sombre.png' });
console.log('profil :', (await texte()).replace(/\s+/g,' ').slice(0, 80));
await b.close();
