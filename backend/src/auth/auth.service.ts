import { randomInt, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { config, enProduction } from '../config';
import { one, query } from '../db/pool';
import { ApiError, nonAuthentifie, tropDeRequetes, validation } from '../common/errors';
import { SmsService } from '../sms/sms.service';
import { egalConstant, hashCode, hashRefresh, nouveauRefresh, signAccess } from './tokens';

export const schemaTelephone = z
  .string()
  .regex(/^\+[1-9][0-9]{7,14}$/, 'Format attendu : +243812345678');

export const schemaAppareil = z.object({
  modele: z.string().min(1).max(80),
  niveauApi: z.number().int().min(21).max(40),
  abi: z.enum(['arm64-v8a', 'armeabi-v7a', 'x86_64']),
  densite: z.string().max(20).optional(),
  langue: z.string().max(8).optional(),
  empreinte: z.string().max(120).optional(),
});

type Utilisateur = { id: string; telephone: string; nom: string | null; statut: string; cree_le: Date };

@Injectable()
export class AuthService {
  constructor(private readonly sms: SmsService) {}

  async demanderCode(brut: unknown) {
    const { telephone } = z.object({ telephone: schemaTelephone, langue: z.enum(['fr']).default('fr') })
      .parse(brut) as { telephone: string };

    const jour = await one<{ n: string }>(
      `select count(*)::text as n from otp_challenge
       where telephone = $1 and cree_le > now() - interval '24 hours'`,
      [telephone],
    );
    if (Number(jour?.n ?? 0) >= config.otp.plafondJour) {
      throw tropDeRequetes(3600, 'Plafond de dix envois par jour atteint pour ce numéro.');
    }

    const dernier = await one<{ secondes: string }>(
      `select extract(epoch from now() - cree_le)::text as secondes from otp_challenge
       where telephone = $1 order by cree_le desc limit 1`,
      [telephone],
    );
    if (dernier && Number(dernier.secondes) < config.otp.renvoiApres) {
      const reste = Math.ceil(config.otp.renvoiApres - Number(dernier.secondes));
      throw tropDeRequetes(reste, `Un code a déjà été envoyé ; nouvel envoi possible dans ${reste} s.`);
    }

    const id = randomUUID();
    const code = String(randomInt(0, 10 ** config.otp.longueur)).padStart(config.otp.longueur, '0');
    const expireLe = new Date(Date.now() + config.otp.duree * 1000);

    await query(
      `insert into otp_challenge (id, telephone, code_hash, expire_le) values ($1, $2, $3, $4)`,
      [id, telephone, hashCode(code, id), expireLe],
    );

    try {
      await this.sms.envoyer({
        destinataire: telephone,
        message: `Motema Store : votre code est ${code}. Il expire dans 5 minutes.`,
        reference: id,
      });
    } catch (e) {
      // Sans envoi, le code ne sert à rien : on retire le challenge.
      await query(`delete from otp_challenge where id = $1`, [id]);
      throw e;
    }

    // En développement seulement : le code est renvoyé pour la recette.
    // En production, il part uniquement par SMS.
    // Le code n'est renvoyé que si la passerelle est simulée : en production
    // avec un vrai fournisseur, il ne quitte jamais le serveur.
    const montrerCode = process.env.OTP_DEV_CODE === 'on'
      || (config.env !== 'production' && process.env.SMS_PROVIDER !== 'thelingate');

    return {
      challengeId: id,
      expiresAt: expireLe.toISOString(),
      resendAfter: config.otp.renvoiApres,
      ...(montrerCode ? { _devCode: code } : {}),
    };
  }

  async verifierCode(brut: unknown) {
    const { challengeId, code, appareil } = z
      .object({
        challengeId: z.string().uuid(),
        code: z.string().regex(/^[0-9]{6}$/, 'Six chiffres attendus'),
        appareil: schemaAppareil,
      })
      .parse(brut);

    const ch = await one<any>(
      `select id, telephone, code_hash, essais, utilise, expire_le from otp_challenge where id = $1`,
      [challengeId],
    );
    if (!ch) throw nonAuthentifie('Code inconnu ; demandez-en un nouveau.');
    if (ch.utilise) throw nonAuthentifie('Code déjà utilisé ; demandez-en un nouveau.');
    if (new Date(ch.expire_le) < new Date()) throw nonAuthentifie('Code expiré ; demandez-en un nouveau.');
    if (ch.essais >= config.otp.essais) throw nonAuthentifie('Trop d’essais ; demandez un nouveau code.');

    if (!egalConstant(hashCode(code, challengeId), ch.code_hash)) {
      const restants = config.otp.essais - ch.essais - 1;
      await query(`update otp_challenge set essais = essais + 1 where id = $1`, [challengeId]);
      throw nonAuthentifie(
        restants > 0 ? `Code incorrect. ${restants} essai(s) restant(s).` : 'Code incorrect. Demandez un nouveau code.',
      );
    }

    await query(`update otp_challenge set utilise = true where id = $1`, [challengeId]);

    const existant = await one<Utilisateur>(`select * from utilisateur where telephone = $1`, [ch.telephone]);
    let utilisateur = existant;
    let nouveau = false;
    if (!utilisateur) {
      utilisateur = await one<Utilisateur>(
        `insert into utilisateur (telephone) values ($1) returning *`,
        [ch.telephone],
      );
      nouveau = true;
    }
    if (utilisateur!.statut === 'SUSPENDU') {
      throw new ApiError(403, 'FORBIDDEN', 'Compte suspendu', 'Ce compte ne peut plus se connecter.');
    }

    await query(
      `insert into appareil (utilisateur_id, modele, niveau_api, abi, densite, langue, empreinte)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [utilisateur!.id, appareil.modele, appareil.niveauApi, appareil.abi,
       appareil.densite ?? null, appareil.langue ?? null, appareil.empreinte ?? null],
    );

    return { ...(await this.ouvrirSession(utilisateur!)), nouveau };
  }

  private async ouvrirSession(utilisateur: Utilisateur) {
    const refresh = nouveauRefresh();
    const session = await one<{ id: string }>(
      `insert into session (utilisateur_id, refresh_hash, expire_le)
       values ($1, $2, now() + ($3 || ' seconds')::interval) returning id`,
      [utilisateur.id, hashRefresh(refresh), String(config.refreshTtl)],
    );
    const accessToken = signAccess(utilisateur.id, session!.id);
    return {
      accessToken,
      refreshToken: refresh,
      expiresIn: config.accessTtl,
      utilisateur: {
        id: utilisateur.id,
        telephone: utilisateur.telephone,
        nom: utilisateur.nom,
        statut: utilisateur.statut,
        creeLe: utilisateur.cree_le,
      },
    };
  }

  async renouveler(brut: unknown) {
    const { refreshToken } = z.object({ refreshToken: z.string().min(20) }).parse(brut);
    const s = await one<any>(
      `select s.id, s.utilisateur_id, s.expire_le, s.revoque_le, u.statut, u.telephone, u.nom, u.cree_le
       from session s join utilisateur u on u.id = s.utilisateur_id
       where s.refresh_hash = $1`,
      [hashRefresh(refreshToken)],
    );
    if (!s || s.revoque_le || new Date(s.expire_le) < new Date()) {
      throw nonAuthentifie('Session expirée ; reconnectez-vous.');
    }
    if (s.statut === 'SUSPENDU') throw new ApiError(403, 'FORBIDDEN', 'Compte suspendu');

    await query(`update session set revoque_le = now() where id = $1`, [s.id]);
    return this.ouvrirSession({
      id: s.utilisateur_id, telephone: s.telephone, nom: s.nom, statut: s.statut, cree_le: s.cree_le,
    });
  }

  async enregistrerAppareil(utilisateurId: string, a: any) {
    const d = z.object({
      modele: z.string().min(1).max(80),
      niveauApi: z.number().int().min(21).max(40),
      abi: z.enum(['arm64-v8a', 'armeabi-v7a', 'x86_64']),
      densite: z.string().max(20).optional(),
      langue: z.string().max(8).optional(),
      empreinte: z.string().max(120).optional(),
    }).parse(a);
    const row = await one<{ id: string }>(
      `insert into appareil (utilisateur_id, modele, niveau_api, abi, densite, langue, empreinte)
       values ($1,$2,$3,$4,$5,$6,$7) returning id`,
      [utilisateurId, d.modele, d.niveauApi, d.abi, d.densite ?? null, d.langue ?? null, d.empreinte ?? null],
    );
    return row!.id;
  }

  async fermer(sessionId: string) {
    await query(`update session set revoque_le = now() where id = $1 and revoque_le is null`, [sessionId]);
  }

  async moi(utilisateurId: string) {
    const u = await one<Utilisateur>(`select * from utilisateur where id = $1`, [utilisateurId]);
    if (!u) throw nonAuthentifie('Compte introuvable.');
    return { id: u.id, telephone: u.telephone, nom: u.nom, statut: u.statut, creeLe: u.cree_le };
  }
}
