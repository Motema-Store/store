
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/home/hermes/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome', headless: true, args: ['--no-sandbox','--ignore-certificate-errors'], ignoreHTTPSErrors: true, defaultViewport: { width: 1280, height: 1000 } });
const p = await b.newPage();
const erreurs = [];
p.on('requestfailed', r => erreurs.push(r.url()));
await p.goto('https://162.35.53.231:9443/api-doc/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 3000));
const t = await p.evaluate(() => document.body.innerText);
const nb = (t.match(/\b(GET|POST|PUT|PATCH|DELETE)\b/g) || []).length;
console.log('titre :', t.split('\n').find(l => l.trim().length > 3)?.slice(0, 60));
console.log('verbes HTTP visibles :', nb, '· erreurs réseau :', erreurs.length);
await p.screenshot({ path: '/home/hermes/motema/store/public/api-doc.png' });
await b.close();
