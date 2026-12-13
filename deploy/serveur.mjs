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
