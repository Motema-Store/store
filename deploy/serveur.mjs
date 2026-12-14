// Publication de la plateforme Motema.
//
// Une surface par origine, chacune à la racine : plus de préfixe, donc plus de
// réécriture de HTML, plus de collision d'assets, plus de polices servies en
// HTML. Next n'est pas conçu pour vivre sous deux préfixes derrière un proxy
// qui réécrit du texte.
//
//   8000 / 8443  client Flutter à la racine, API relayée sous /v1
//   8001 / 8444  console développeur, relayée intégralement
//   8002 / 8445  console d'administration, relayée intégralement
//
// Les ports 84xx portent le TLS. Le certificat est auto-signé tant qu'aucun
// domaine n'est disponible : le trafic est chiffré, mais le navigateur affiche
// un avertissement. Sur un serveur avec domaine, Caddy obtient le certificat
// reconnu — voir docker/.
import http from 'node:http';
import https from 'node:https';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const API = process.env.API ?? 'http://127.0.0.1:3210';
const DEV = process.env.DEV ?? 'http://127.0.0.1:3300';
const ADMIN = process.env.ADMIN ?? 'http://127.0.0.1:3400';
const CLIENT = process.env.CLIENT ?? '/home/hermes/motema/store/client/build/web';
const TLS_CERT = process.env.TLS_CERT ?? '/home/hermes/motema/store/deploy/tls/cert.pem';
const TLS_KEY = process.env.TLS_KEY ?? '/home/hermes/motema/store/deploy/tls/cle.pem';


function echapper(t) {
  return String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function origine(req) {
  return `${req.socket.encrypted ? 'https' : 'http'}://${req.headers.host ?? 'localhost'}`;
}

async function pageApplication(req, res, slug) {
  const base = origine(req);
  try {
    const r = await fetch(`${API}/v1/apps/${encodeURIComponent(slug)}`);
    if (!r.ok) throw new Error('absent');
    const a = await r.json();
    const logo = a.iconeUrl ? base + a.iconeUrl : '';
    const image = a.banniereUrl ? base + a.banniereUrl : logo;
    const description = a.descriptionLongue || a.resume || '';
    const tags = (a.tags ?? []).map((t) => `<span>#${echapper(t)}</span>`).join('');
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${echapper(a.nom)} — Motema Store</title>
<meta name="description" content="${echapper(description.slice(0, 180))}">
<meta property="og:title" content="${echapper(a.nom)} — Motema Store">
<meta property="og:description" content="${echapper(description.slice(0, 180))}">
<meta property="og:image" content="${echapper(image)}">
<meta property="og:type" content="website">
<link rel="canonical" href="${base}/app/${echapper(a.slug)}">
<style>
body{margin:0;background:#f5f7fa;color:#0a1020;font-family:Archivo,system-ui,sans-serif}
main{max-width:860px;margin:0 auto;padding:48px 24px}
header{display:flex;gap:24px;align-items:center}
img.logo{width:120px;height:120px;border-radius:26px;object-fit:cover;background:#0a1020}
h1{font-family:Georgia,serif;font-weight:400;font-size:42px;margin:0 0 6px}
p{line-height:1.6;color:#33405a}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}
.tags span{border:1px solid #cbd3e1;border-radius:999px;padding:5px 10px;font-size:12px;color:#616d7b}
.cta{display:inline-block;margin-top:18px;background:#0a1020;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px}
.note{color:#7d540f;font-size:13px;margin-top:16px}
</style></head><body><main>
<header><img class="logo" src="${echapper(logo)}" alt="${echapper(a.nom)}"><div>
<h1>${echapper(a.nom)}</h1><p>${echapper(a.resume ?? '')} · ${echapper(a.editeur?.nomPublic ?? '')}</p></div></header>
<p>${echapper(description)}</p><div class="tags">${tags}</div>
<p class="note">${a.note ? '♥ ' + a.note + '/5 · ' + a.nombreAvis + ' avis' : 'Nouvelle application'}</p>
<a class="cta" href="/">Ouvrir Motema Store</a>
</main></body></html>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' });
    res.end(html);
  } catch {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><meta charset="utf-8"><title>Application introuvable</title><p>Application introuvable. <a href="/">Retour au store</a>');
  }
}

async function sitemap(req, res) {
  const base = origine(req);
  try {
    const r = await fetch(`${API}/v1/apps?limit=100`);
    const j = await r.json();
    const urls = (j.data ?? []).map((a) => `<url><loc>${base}/app/${echapper(a.slug)}</loc></url>`).join('');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url>${urls}</urlset>`;
    res.writeHead(200, { 'content-type': 'application/xml; charset=utf-8' });
    res.end(xml);
  } catch {
    res.writeHead(503); res.end('Sitemap indisponible');
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.yaml': 'application/yaml; charset=utf-8', '.yml': 'application/yaml; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon',
  '.bin': 'application/octet-stream', '.apk': 'application/vnd.android.package-archive',
};

function relayer(req, res, base) {
  const cible = new URL(base.replace(/\/$/, '') + req.url);
  const amont = http.request(
    cible,
    {
      method: req.method,
      headers: {
        ...req.headers,
        host: cible.host,
        // Protocole réellement vu par le client : les consoles n'y marquent
        // leurs cookies Secure que si la page est en HTTPS.
        'x-forwarded-proto': req.socket.encrypted ? 'https' : 'http',
        'x-forwarded-host': req.headers.host ?? '',
      },
    },
    (reponse) => {
      res.writeHead(reponse.statusCode ?? 502, reponse.headers);
      reponse.pipe(res);
    },
  );
  amont.on('error', () => {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Service indisponible');
  });
  req.pipe(amont);
}

function propre(chemin) {
  const normalise = normalize(chemin).replace(/^(\.\.(\/|\\|$))+/, '');
  return normalise.includes('..') ? null : normalise;
}

async function fichier(relatif) {
  const sain = propre(relatif);
  if (sain === null) return null;
  let complet = join(CLIENT, sain);
  try {
    const info = await stat(complet);
    if (info.isDirectory()) complet = join(complet, 'index.html');
  } catch {
    return null;
  }
  try {
    const info = await stat(complet);
    return info.isFile() ? complet : null;
  } catch {
    return null;
  }
}

async function client(req, res) {
  const url = (req.url ?? '/').split('?')[0];
  if (url.startsWith('/v1')) return relayer(req, res, API);
  if (url.startsWith('/app/')) return pageApplication(req, res, url.slice(5));
  if (url === '/sitemap.xml') return sitemap(req, res);
  if (url === '/robots.txt') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`User-agent: *\nAllow: /\nSitemap: ${origine(req)}/sitemap.xml\n`);
    return;
  }

  const complet = (await fichier(url)) ?? (await fichier('/index.html'));
  if (!complet) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Fichier introuvable');
    return;
  }

  const extension = extname(complet).toLowerCase();
  const cache = extension === '.html' || url.endsWith('flutter_service_worker.js')
    ? 'no-store'
    : extension === '.wasm' || extension === '.woff2' || extension === '.ttf'
      ? 'public, max-age=604800'
      : 'no-cache';
  const entetes = {
    'content-type': TYPES[extension] ?? 'application/octet-stream',
    'cache-control': cache,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
  };
  // HSTS n'a de sens qu'en HTTPS, et il engage pour six mois : on ne l'envoie
  // que si le certificat servira durablement.
  if (req.socket.encrypted) entetes['strict-transport-security'] = 'max-age=15552000';
  res.writeHead(200, entetes);
  createReadStream(complet).pipe(res);
}

const dev = (req, res) => relayer(req, res, DEV);
const admin = (req, res) => relayer(req, res, ADMIN);

http.createServer(client).listen(8000, '0.0.0.0', () => console.log('client       http://0.0.0.0:8000'));
http.createServer(dev).listen(8001, '0.0.0.0', () => console.log('console dev  http://0.0.0.0:8001'));
http.createServer(admin).listen(8002, '0.0.0.0', () => console.log('console adm  http://0.0.0.0:8002'));

if (existsSync(TLS_CERT) && existsSync(TLS_KEY)) {
  const options = { cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) };
  https.createServer(options, client).listen(9443, '0.0.0.0', () => console.log('client       https://0.0.0.0:9443'));
  https.createServer(options, dev).listen(9444, '0.0.0.0', () => console.log('console dev  https://0.0.0.0:9444'));
  https.createServer(options, admin).listen(9445, '0.0.0.0', () => console.log('console adm  https://0.0.0.0:8445'));
} else {
  console.log('TLS absent : seuls les ports 8000-8002 sont ouverts');
}
