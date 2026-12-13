
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/home/hermes/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome', headless: true, args:['--no-sandbox'] });
const p = await b.newPage();
await p.goto('http://127.0.0.1:3300/login', { waitUntil: 'networkidle0' });
const r = await p.evaluate(async () => {
  const rep = await fetch('/api/session', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'dev@motema.cd', motDePasse: 'Motema#2026' }),
  });
  return { statut: rep.status, corps: (await rep.text()).slice(0, 400) };
});
console.log(JSON.stringify(r, null, 2));
await b.close();
