import { Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/errors';

export type Envoi = { destinataire: string; message: string; reference?: string };

/**
 * Passerelle SMS.
 *
 * `thelingate` envoie par HTTP. La forme exacte de la requête (chemin, en-tête
 * d'authentification, nom des champs) n'est pas publique : elle est regroupée
 * dans `entetes()` et `corps()`, deux fonctions à ajuster en un seul endroit
 * dès que la fiche du fournisseur est disponible. Le reste de l'application ne
 * connaît que `envoyer()`.
 */
@Injectable()
export class SmsService {
  private readonly log = new Logger('SMS');
  private readonly fournisseur = process.env.SMS_PROVIDER ?? 'log';
  private readonly base = process.env.SMS_BASE_URL ?? 'https://api.thelingate.com';
  private readonly chemin = process.env.SMS_SEND_PATH ?? '/api/v1/messages';
  private readonly cle = process.env.SMS_API_KEY ?? '';
  private readonly expediteur = process.env.SMS_SENDER ?? 'MOTEMA';
  private readonly delai = Number(process.env.SMS_TIMEOUT_MS ?? 8000);

  private entetes(): Record<string, string> {
    return {
      'content-type': 'application/json',
      // À ajuster selon le fournisseur : `Authorization: Bearer` ou `X-Api-Key`.
      ...(this.cle ? { authorization: `Bearer ${this.cle}` } : {}),
      'x-api-key': this.cle,
    };
  }

  private corps(e: Envoi) {
    return {
      to: e.destinataire,
      from: this.expediteur,
      message: e.message,
      reference: e.reference,
    };
  }

  async envoyer(e: Envoi): Promise<{ identifiant: string | null }> {
    if (this.fournisseur === 'log' || this.fournisseur === 'console') {
      this.log.log(`SMS simulé → ${e.destinataire} : ${e.message}`);
      return { identifiant: null };
    }

    if (!this.cle) {
      this.log.error('SMS_API_KEY absente : envoi refusé.');
      throw new ApiError(502, 'SMS_UNAVAILABLE', 'Envoi impossible',
        'La passerelle de SMS n’est pas configurée.');
    }

    let reponse: Response;
    try {
      reponse = await fetch(this.base.replace(/\/$/, '') + this.chemin, {
        method: 'POST',
        headers: this.entetes(),
        body: JSON.stringify(this.corps(e)),
        signal: AbortSignal.timeout(this.delai),
      });
    } catch (err: any) {
      this.log.error(`Passerelle injoignable : ${err?.message}`);
      throw new ApiError(502, 'SMS_UNAVAILABLE', 'Envoi impossible',
        'La passerelle de SMS n’a pas répondu.');
    }

    const texte = await reponse.text();
    if (!reponse.ok) {
      this.log.error(`Passerelle ${reponse.status} : ${texte.slice(0, 300)}`);
      throw new ApiError(502, 'SMS_UNAVAILABLE', 'Envoi impossible',
        'La passerelle de SMS a refusé le message.');
    }

    let identifiant: string | null = null;
    try {
      const json = JSON.parse(texte);
      identifiant = json.id ?? json.messageId ?? json.data?.id ?? null;
    } catch {
      identifiant = null;
    }
    return { identifiant };
  }
}
