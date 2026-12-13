import test from 'node:test';
import assert from 'node:assert/strict';
import { fabriquerApk } from '../scripts/fixture-apk.mjs';
import { listerZip, aBlocSignature } from '../dist/atelier/zip.js';
import { hacherMotDePasse, verifierMotDePasse } from '../dist/console/console.service.js';
import { hashCode } from '../dist/auth/tokens.js';
import { StorageService } from '../dist/storage/storage.service.js';

test('archive : lecture des entrées', () => {
  const entrees = listerZip(fabriquerApk());
  const noms = entrees.map((e) => e.nom).sort();
  assert.deepEqual(noms, ['AndroidManifest.xml', 'META-INF/CERT.RSA', 'classes.dex']);
});

test('archive : un fichier quelconque est refusé', () => {
  assert.throws(() => listerZip(Buffer.from('ceci n\'est pas un zip')), /archive/i);
});

test('signature : le bloc v2/v3 est détecté, son absence aussi', () => {
  assert.equal(aBlocSignature(fabriquerApk()), true);
  assert.equal(aBlocSignature(fabriquerApk({ avecSignature: false })), false);
});

test('mot de passe : scrypt vérifie, avec sel unique', () => {
  const a = hacherMotDePasse('Motema#2026');
  const b = hacherMotDePasse('Motema#2026');
  assert.notEqual(a, b, 'deux hachages du même mot de passe diffèrent par le sel');
  assert.equal(verifierMotDePasse('Motema#2026', a), true);
  assert.equal(verifierMotDePasse('motema#2026', a), false);
});

test('code OTP : HMAC stable, et lié au challenge', () => {
  const ch1 = '11111111-1111-4111-8111-111111111111';
  const ch2 = '22222222-2222-4222-8222-222222222222';
  assert.equal(hashCode('123456', ch1), hashCode('123456', ch1));
  assert.notEqual(hashCode('123456', ch1), hashCode('123456', ch2));
  assert.notEqual(hashCode('123456', ch1), hashCode('123457', ch1));
});

test('jetons de stockage : aller-retour, altération, expiration', () => {
  const storage = new StorageService();
  const chemin = 'paquets/version/upload.bin';
  const jeton = storage.jetonEnvoi('upload-1', chemin, new Date(Date.now() + 60_000));
  const lu = storage.verifier(jeton, 'u');
  assert.equal(lu.chemin, chemin);
  assert.equal(lu.uploadId, 'upload-1');

  const altere = jeton.slice(0, -2) + (jeton.endsWith('aa') ? 'bb' : 'aa');
  assert.throws(() => storage.verifier(altere, 'u'), /invalide|altéré/i);

  const expire = storage.jetonEnvoi('upload-2', chemin, new Date(Date.now() - 1000));
  assert.throws(() => storage.verifier(expire, 'u'), /expiré/i);

  assert.throws(() => storage.verifier(jeton, 'd'), /invalide/i);
});
