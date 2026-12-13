import { createHmac, randomUUID } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ApiError } from '../common/errors';

const RACINE = process.env.STORAGE_DIR ?? join(process.cwd(), 'storage');
const SECRET = process.env.STORAGE_SECRET ?? 'dev-storage-secret-a-changer';
const BASE_PUBLIQUE = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3210';

function signer(charge: string) {
  return createHmac('sha256', SECRET).update(charge).digest('base64url');
}

@Injectable()
export class StorageService {
  /** Jeton d'envoi, valable une heure, lié à un upload précis. */
  jetonEnvoi(uploadId: string, chemin: string, expireLe: Date) {
    const charge = Buffer.from(
      JSON.stringify({ k: 'u', u: uploadId, c: chemin, e: expireLe.getTime() }),
    ).toString('base64url');
    return `${charge}.${signer(charge)}`;
  }

  /** Jeton de lecture, plus court, pour la recette locale. */
  jetonLecture(chemin: string, expireLe: Date) {
    const charge = Buffer.from(
      JSON.stringify({ k: 'd', c: chemin, e: expireLe.getTime() }),
    ).toString('base64url');
    return `${charge}.${signer(charge)}`;
  }

  verifier(jeton: string, attendu: 'u' | 'd'): { uploadId?: string; chemin: string } {
    const [charge, signature] = jeton.split('.');
    if (!charge || !signature || signer(charge) !== signature) {
      throw new ApiError(403, 'FORBIDDEN', 'Lien invalide', 'Ce lien a été altéré ou n’est pas le nôtre.');
    }
    let data: any;
    try {
      data = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8'));
    } catch {
      throw new ApiError(403, 'FORBIDDEN', 'Lien invalide');
    }
    if (data.k !== attendu) throw new ApiError(403, 'FORBIDDEN', 'Lien invalide');
    if (Date.now() > data.e) throw new ApiError(410, 'NOT_FOUND', 'Lien expiré', 'Demandez un nouveau lien.');
    return { uploadId: data.u, chemin: data.c };
  }

  urlEnvoi(uploadId: string, chemin: string, expireLe: Date) {
    return `${BASE_PUBLIQUE}/v1/storage/${this.jetonEnvoi(uploadId, chemin, expireLe)}`;
  }

  urlLecture(chemin: string, ttlSecondes = 900) {
    return `${BASE_PUBLIQUE}/v1/storage/download/${this.jetonLecture(chemin, new Date(Date.now() + ttlSecondes * 1000))}`;
  }

  cheminPour(versionId: string, uploadId: string) {
    return join('paquets', versionId, `${uploadId}.bin`);
  }

  async ecrire(chemin: string, donnees: Buffer) {
    const complet = join(RACINE, chemin);
    await mkdir(dirname(complet), { recursive: true });
    await writeFile(complet, donnees);
    return stat(complet);
  }

  async lire(chemin: string) {
    return readFile(join(RACINE, chemin));
  }

  nouveauChemin(versionId: string) {
    return this.cheminPour(versionId, randomUUID());
  }
}
