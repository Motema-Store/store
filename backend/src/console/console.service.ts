import { Injectable } from '@nestjs/common';
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config';
import { one, query } from '../db/pool';
import { ApiError } from '../common/errors';

export function hacherMotDePasse(motDePasse: string): string {
  const sel = randomBytes(16).toString('hex');
  const hash = scryptSync(motDePasse, sel, 64).toString('hex');
  return `scrypt$${sel}$${hash}`;
}

export function verifierMotDePasse(motDePasse: string, stocke: string): boolean {
  const [, sel, hash] = stocke.split('$');
  if (!sel || !hash) return false;
  const calcule = scryptSync(motDePasse, sel, 64);
  const attendu = Buffer.from(hash, 'hex');
  return calcule.length === attendu.length && timingSafeEqual(calcule, attendu);
}

export type CompteConsole = {
  id: string;
  email: string;
  nom: string;
  role: string;
  editeur_id: string | null;
};

@Injectable()
export class ConsoleAuthService {
  async connexion(brut: unknown) {
    const { email, motDePasse } = z
      .object({ email: z.string().email(), motDePasse: z.string().min(8) })
      .parse(brut);

    const compte = await one<any>(`select * from compte_console where email = lower($1)`, [email]);
    if (!compte || !compte.actif || !verifierMotDePasse(motDePasse, compte.mot_de_passe_hash)) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Connexion refusée',
        'Courriel ou mot de passe incorrect.');
    }

    const jeton = jwt.sign(
      { sub: compte.id, role: compte.role, editeur: compte.editeur_id, aud: 'console' },
      config.jwtSecret,
      { expiresIn: 8 * 3600 },
    );

    return {
      accessToken: jeton,
      expiresIn: 8 * 3600,
      compte: { id: compte.id, email: compte.email, nom: compte.nom, role: compte.role,
                editeurId: compte.editeur_id },
    };
  }

  /** Crée un compte de console rattaché à un éditeur (appelé par /dev/accounts). */
  async creerCompteEditeur(editeurId: string, email: string, nom: string, motDePasse: string) {
    const id = randomUUID();
    await query(
      `insert into compte_console (id, editeur_id, email, nom, role, mot_de_passe_hash)
       values ($1,$2,lower($3),$4,'EDITEUR',$5)`,
      [id, editeurId, email, nom, hacherMotDePasse(motDePasse)],
    );
    return id;
  }

  async creerCompteInterne(email: string, nom: string, role: string, motDePasse: string) {
    const id = randomUUID();
    await query(
      `insert into compte_console (id, email, nom, role, mot_de_passe_hash)
       values ($1, lower($2), $3, $4, $5) on conflict (email) do nothing`,
      [id, email, nom, role, hacherMotDePasse(motDePasse)],
    );
  }
}
