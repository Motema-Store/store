import { Injectable } from '@nestjs/common';
import { query } from '../db/pool';

@Injectable()
export class NotificationService {
  async notifier(
    utilisateurId: string, type: 'NOUVEAUTE' | 'MISE_A_JOUR' | 'SIGNALEMENT' | 'SYSTEME',
    titre: string, corps: string, applicationId?: string,
  ) {
    await query(
      `insert into notification (utilisateur_id, type, titre, corps, application_id)
       values ($1,$2,$3,$4,$5)`,
      [utilisateurId, type, titre, corps, applicationId ?? null],
    );
  }

  /** Nouveauté ou mise à jour : prévient ceux qui ont l'application en favori. */
  async notifierNouveaute(applicationId: string, titre: string, corps: string) {
    const abonnes = await query<{ utilisateur_id: string }>(
      `select f.utilisateur_id from favori f
       join utilisateur u on u.id = f.utilisateur_id
       where f.application_id = $1 and u.statut = 'ACTIF'`,
      [applicationId],
    );
    for (const a of abonnes) {
      await this.notifier(a.utilisateur_id, 'MISE_A_JOUR', titre, corps, applicationId);
    }
    return abonnes.length;
  }

  /** Traitement d'un signalement : l'auteur est prévenu, sans nom de modérateur. */
  async notifierSignalement(utilisateurId: string, applicationId: string, statut: string) {
    await this.notifier(
      utilisateurId, 'SIGNALEMENT', 'Votre signalement a été traité',
      `Statut : ${statut.toLowerCase()}. Aucune autre information ne sera communiquée.`,
      applicationId,
    );
  }
}
