import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { one, query } from '../db/pool';
import { ApiError, introuvable, validation } from '../common/errors';
import { parse } from '../common/zod';

type Ligne = {
  id: string; parent_id: string | null; note: number | null; texte: string | null;
  cree_le: Date; auteur: string; utilisateur_id: string;
};

@Injectable()
export class AvisService {
  private noeud(r: Ligne) {
    return {
      id: r.id,
      parentId: r.parent_id,
      auteur: r.auteur,
      utilisateurId: r.utilisateur_id,
      note: r.note === null ? null : Number(r.note),
      texte: r.texte,
      creeLe: r.cree_le,
      reponses: [] as any[],
    };
  }

  async lister(appId: string) {
    const app = await one(`select id from application where id = $1 and statut = 'PUBLIEE'`, [appId]);
    if (!app) throw introuvable('Cette application');
    const rows = await query<Ligne>(
      `select av.id, av.parent_id, av.note, av.texte, av.cree_le, av.utilisateur_id,
              coalesce(nullif(u.nom, ''), 'Utilisateur Motema') as auteur
       from avis av join utilisateur u on u.id = av.utilisateur_id
       where av.application_id = $1 and not av.masque
       order by av.cree_le asc`,
      [appId],
    );
    const parId = new Map<string, any>();
    for (const r of rows) parId.set(r.id, this.noeud(r));
    const racines: any[] = [];
    for (const r of rows) {
      const n = parId.get(r.id);
      if (r.parent_id && parId.has(r.parent_id)) {
        parId.get(r.parent_id).reponses.push(n);
      } else {
        racines.push(n);
      }
    }
    racines.sort((a, b) => new Date(b.creeLe).getTime() - new Date(a.creeLe).getTime());
    const avecNote = racines.filter((r) => r.note !== null);
    const note = avecNote.length
      ? Math.round((avecNote.reduce((s, r) => s + r.note, 0) / avecNote.length) * 10) / 10
      : 0;
    return { note, nombre: racines.length, avis: racines };
  }


  private async leMien(utilisateurId: string, appId: string, avisId: string) {
    const a = await one<{ id: string; utilisateur_id: string; parent_id: string | null }>(
      `select id, utilisateur_id, parent_id from avis where id = $1 and application_id = $2 and not masque`,
      [avisId, appId],
    );
    if (!a) throw introuvable('Cet avis');
    if (a.utilisateur_id !== utilisateurId) {
      throw new ApiError(403, 'AVIS_PAS_A_VOUS', 'Action refusée',
        'Vous ne pouvez modifier que vos propres avis.');
    }
    return a;
  }

  async modifier(utilisateurId: string, appId: string, avisId: string, brut: unknown) {
    const d = parse(
      z.object({
        note: z.number().int().min(1).max(5).optional(),
        texte: z.string().trim().max(2000).optional(),
      }),
      brut,
    );
    const a = await this.leMien(utilisateurId, appId, avisId);
    if (a.parent_id && d.note) {
      throw validation({ note: 'Une réponse ne porte pas de note.' });
    }
    const r = await one<Ligne>(
      `update avis set note = coalesce($2, note), texte = coalesce($3, texte)
       where id = $1
       returning id, parent_id, note, texte, cree_le, utilisateur_id,
         (select coalesce(nullif(nom, ''), 'Utilisateur Motema') from utilisateur where id = $4) as auteur`,
      [avisId, d.note ?? null, d.texte && d.texte.length ? d.texte : null, utilisateurId],
    );
    return this.noeud(r!);
  }

  async supprimer(utilisateurId: string, appId: string, avisId: string) {
    await this.leMien(utilisateurId, appId, avisId);
    await query('delete from avis where id = $1', [avisId]);
    return { supprime: true };
  }

  async creer(utilisateurId: string, appId: string, brut: unknown) {
    const d = parse(
      z.object({
        note: z.number().int().min(1).max(5).optional(),
        texte: z.string().trim().max(2000).optional(),
        parentId: z.string().uuid().optional(),
      }),
      brut,
    );
    const app = await one(`select id from application where id = $1 and statut = 'PUBLIEE'`, [appId]);
    if (!app) throw introuvable('Cette application');
    const recent = await one<{ n: string }>(
      `select count(*)::text as n from avis
       where utilisateur_id = $1 and cree_le > now() - interval '1 hour'`,
      [utilisateurId],
    );
    if (Number(recent?.n ?? 0) >= 10) {
      throw new ApiError(429, 'TROP_DE_COMMENTAIRES', 'Trop de messages',
        'Dix avis ou réponses par heure au maximum. Réessayez plus tard.');
    }

    if (d.parentId) {
      const parent = await one(
        `select id from avis where id = $1 and application_id = $2 and not masque`,
        [d.parentId, appId],
      );
      if (!parent) throw introuvable('Ce commentaire');
      if (!d.texte) throw validation({ texte: 'La réponse ne peut pas être vide.' });
    } else if (!d.note) {
      throw validation({ note: 'Choisissez une note de 1 à 5 cœurs.' });
    }

    try {
      const r = await one<Ligne>(
        `insert into avis (application_id, utilisateur_id, parent_id, note, texte)
         values ($1, $2, $3, $4, $5)
         returning id, parent_id, note, texte, cree_le, utilisateur_id,
           (select coalesce(nullif(nom, ''), 'Utilisateur Motema') from utilisateur where id = $2) as auteur`,
        [appId, utilisateurId, d.parentId ?? null, d.parentId ? null : d.note ?? null,
         d.texte && d.texte.length ? d.texte : null],
      );
      return this.noeud(r!);
    } catch (e: any) {
      if (e?.code === '23505') {
        throw new ApiError(409, 'DEJA_NOTE', 'Vous avez déjà noté cette application',
          'Une seule note par application ; vous pouvez modifier votre avis plus tard.');
      }
      throw e;
    }
  }
}
