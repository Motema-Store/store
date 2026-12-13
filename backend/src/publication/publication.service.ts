import { Injectable } from '@nestjs/common';
import { one, pool, query } from '../db/pool';
import { ApiError } from '../common/errors';
import { journaliser } from '../common/audit';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class PublicationService {
  constructor(private readonly notifications: NotificationService) {}

  /**
   * Publie une soumission approuvée. Idempotent : un second appel ne change
   * rien et le signale. C'est le seul chemin de publication (RM-08).
   */
  async publier(soumissionId: string, acteur: { id: string; nom: string }) {
    const s = await one<any>(
      `select s.id, s.statut, s.version_id, s.application_id, d.resultat,
              a.nom as app_nom
       from soumission s left join decision d on d.soumission_id = s.id
       join application a on a.id = s.application_id
       where s.id = $1`,
      [soumissionId],
    );
    if (!s) throw new ApiError(404, 'NOT_FOUND', 'Soumission introuvable');
    if (s.statut === 'PUBLIEE') return { publiee: true, dejaPubliee: true };
    if (s.resultat !== 'APPROUVER') {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Publication refusée',
        'Aucune décision d’approbation pour cette soumission.');
    }

    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(`update version set statut = 'PUBLIEE', publiee_le = now() where id = $1`, [s.version_id]);
      await client.query(`update application set statut = 'PUBLIEE', maj_le = now() where id = $1`, [s.application_id]);
      await client.query(`update soumission set statut = 'PUBLIEE' where id = $1`, [soumissionId]);
      await client.query('commit');
    } catch (e) {
      await client.query('rollback');
      throw e;
    } finally {
      client.release();
    }

    await journaliser(
      { id: acteur.id, nom: acteur.nom, type: 'CONSOLE' },
      'publication',
      'soumission',
      soumissionId,
      { statut: s.statut },
      { statut: 'PUBLIEE' },
    );

    const destinataires = await this.notifications.notifierNouveaute(
      s.application_id,
      `${s.app_nom} a été mise à jour`,
      'Une nouvelle version est disponible. Vos applications seront mises à jour à la prochaine ouverture.',
    );

    return { publiee: true, dejaPubliee: false, destinataires };
  }
}
