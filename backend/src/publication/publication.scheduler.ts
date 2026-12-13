import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { query } from '../db/pool';
import { PublicationService } from './publication.service';

/**
 * Publication différée : toutes les minutes, les soumissions approuvées dont
 * l'heure est passée sont publiées. En production, cette boucle devient une
 * tâche de file (BullMQ) ; ici, elle suffit et ne dépend d'aucun service.
 */
@Injectable()
export class PublicationScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('PublicationScheduler');
  private minuteur?: NodeJS.Timeout;

  constructor(private readonly publication: PublicationService) {}

  onModuleInit() {
    if (process.env.PUBLICATION_SCHEDULER === 'off') return;
    this.minuteur = setInterval(() => this.tick().catch((e) => this.log.error(e?.message ?? e)), 60_000);
    this.minuteur.unref?.();
  }

  onModuleDestroy() {
    if (this.minuteur) clearInterval(this.minuteur);
  }

  /** Exposé pour la recette : publie ce qui est dû, tout de suite. */
  async tick() {
    const dues = await query<{ id: string }>(
      `select s.id from soumission s join decision d on d.soumission_id = s.id
       where s.statut = 'APPROUVEE' and d.publication_planifiee is not null
         and d.publication_planifiee <= now()`,
    );
    for (const d of dues) {
      await this.publication.publier(d.id, { id: 'systeme', nom: 'Planificateur' });
      this.log.log(`Publication différée : ${d.id}`);
    }
    return dues.length;
  }
}
