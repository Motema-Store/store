import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { one, query } from '../db/pool';
import { introuvable } from '../common/errors';
import { parse } from '../common/zod';

@Injectable()
export class MeService {
  async modifier(utilisateurId: string, brut: unknown) {
    const d = parse(z.object({ nom: z.string().min(1).max(80).optional() }), brut);
    await query(`update utilisateur set nom = coalesce($2, nom) where id = $1`, [utilisateurId, d.nom ?? null]);
    return this.compte(utilisateurId);
  }

  async compteCourant(id: string) {
    return this.compte(id);
  }

  private async compte(id: string) {
    const u = await one<any>(`select * from utilisateur where id = $1`, [id]);
    if (!u) throw introuvable('Ce compte');
    return { id: u.id, telephone: u.telephone, nom: u.nom, statut: u.statut, creeLe: u.cree_le };
  }

  async profil(utilisateurId: string) {
    const p = await one<any>(`select * from utilisateur where id = $1`, [utilisateurId]);
    const r = p?.preferences ?? {};
    return {
      nom: p?.nom ?? null,
      email: r.email ?? null,
      ville: r.ville ?? null,
      pays: r.pays ?? 'RDC',
      profession: r.profession ?? null,
      adresse: r.adresse ?? null,
      secteurId: r.secteurId ?? null,
      centresInteret: r.centresInteret ?? [],
      jeux: r.jeux ?? null,
      misAJourLe: r.misAJourLe ?? null,
    };
  }

  async remplacerProfil(utilisateurId: string, brut: unknown) {
    const d = parse(
      z.object({
        email: z.string().email().max(120).nullable().optional(),
        ville: z.string().max(80).nullable().optional(),
        pays: z.string().max(60).nullable().optional(),
        profession: z.string().max(80).nullable().optional(),
        adresse: z.string().max(200).nullable().optional(),
        secteurId: z.string().uuid().nullable().optional(),
        centresInteret: z.array(z.string().max(40)).max(8).optional(),
        jeux: z.boolean().nullable().optional(),
      }),
      brut,
    );
    await query(
      `update utilisateur set preferences = preferences || $2::jsonb where id = $1`,
      [utilisateurId, JSON.stringify({ ...d, misAJourLe: new Date().toISOString() })],
    );
    return this.profil(utilisateurId);
  }

  async preferences(utilisateurId: string) {
    const u = await one<any>(`select preferences from utilisateur where id = $1`, [utilisateurId]);
    const p = u?.preferences ?? {};
    return {
      notifications: p.notifications ?? { nouveautes: true, misesAJour: true, signalements: true },
      wifiSeulementAuDela: p.wifiSeulementAuDela ?? 20,
      personnalisation: p.personnalisation ?? true,
    };
  }

  async remplacerPreferences(utilisateurId: string, brut: unknown) {
    const d = parse(
      z.object({
        notifications: z.object({
          nouveautes: z.boolean(), misesAJour: z.boolean(), signalements: z.boolean(),
        }).partial().optional(),
        wifiSeulementAuDela: z.number().int().min(0).max(1000).optional(),
        personnalisation: z.boolean().optional(),
      }),
      brut,
    );
    await query(`update utilisateur set preferences = preferences || $2::jsonb where id = $1`,
      [utilisateurId, JSON.stringify(d)]);
    return this.preferences(utilisateurId);
  }

  async favoris(utilisateurId: string) {
    const rows = await query(
      `select a.id, a.nom, a.slug, a.package_name, a.rubrique, a.resume, a.icone_url,
              v.version_name, v.taille_octets
       from favori f join application a on a.id = f.application_id
       left join lateral (
         select version_name, taille_octets from version
         where application_id = a.id and statut = 'PUBLIEE' order by version_code desc limit 1
       ) v on true
       where f.utilisateur_id = $1 and a.statut = 'PUBLIEE'
       order by f.ajoute_le desc`,
      [utilisateurId],
    );
    return {
      data: rows.map((a: any) => ({
        id: a.id, nom: a.nom, slug: a.slug, packageName: a.package_name, rubrique: a.rubrique,
        resume: a.resume, iconeUrl: a.icone_url, versionNom: a.version_name,
        tailleOctets: Number(a.taille_octets ?? 0),
      })),
    };
  }

  async poserFavori(utilisateurId: string, brut: unknown) {
    const { applicationId, favori } = parse(
      z.object({ applicationId: z.string().uuid(), favori: z.boolean() }), brut,
    );
    const a = await one(`select 1 from application where id = $1 and statut = 'PUBLIEE'`, [applicationId]);
    if (!a) throw introuvable('Cette application');
    if (favori) {
      await query(`insert into favori (utilisateur_id, application_id) values ($1,$2) on conflict do nothing`,
        [utilisateurId, applicationId]);
    } else {
      await query(`delete from favori where utilisateur_id = $1 and application_id = $2`,
        [utilisateurId, applicationId]);
    }
  }

  async telechargements(utilisateurId: string) {
    const rows = await query(
      `select t.id, t.horodatage, t.octets, a.id as app_id, a.nom, a.slug, a.icone_url, t.version_id
       from telechargement t
       join version v on v.id = t.version_id
       join application a on a.id = v.application_id
       where t.utilisateur_id = $1 order by t.horodatage desc limit 50`,
      [utilisateurId],
    );
    return {
      data: rows.map((t: any) => ({
        id: t.id,
        application: { id: t.app_id, nom: t.nom, slug: t.slug, iconeUrl: t.icone_url },
        versionId: t.version_id, horodatage: t.horodatage, octets: Number(t.octets ?? 0),
      })),
    };
  }

  async notifications(utilisateurId: string, limit = 20) {
    const rows = await query(
      `select * from notification where utilisateur_id = $1 order by cree_le desc limit $2`,
      [utilisateurId, Math.min(Number(limit) || 20, 100)],
    );
    return {
      data: rows.map((n: any) => ({
        id: n.id, type: n.type, titre: n.titre, corps: n.corps,
        applicationId: n.application_id, creeLe: n.cree_le, lu: n.lu,
      })),
      page: { hasMore: false, nextCursor: null, total: rows.length },
    };
  }

  async signaler(utilisateurId: string, brut: unknown) {
    const d = parse(
      z.object({
        applicationId: z.string().uuid(),
        motif: z.enum(['CONTENU', 'SECURITE', 'USURPATION', 'DYSFONCTIONNEMENT', 'AUTRE']),
        message: z.string().max(1000).optional(),
      }),
      brut,
    );
    const a = await one(`select 1 from application where id = $1`, [d.applicationId]);
    if (!a) throw introuvable('Cette application');
    const s = await one<any>(
      `insert into signalement (application_id, utilisateur_id, motif, message)
       values ($1,$2,$3,$4) returning *`,
      [d.applicationId, utilisateurId, d.motif, d.message ?? null],
    );
    return this.signalement(s!);
  }

  private signalement(s: any) {
    return {
      id: s.id, statut: s.statut, motif: s.motif, applicationId: s.application_id,
      message: s.message, creeLe: s.cree_le, traiteLe: s.traite_le,
    };
  }

  async suivreSignalement(utilisateurId: string, id: string) {
    const s = await one<any>(
      `select * from signalement where id = $1 and utilisateur_id = $2`, [id, utilisateurId],
    );
    if (!s) throw introuvable('Ce signalement');
    return this.signalement(s);
  }
}
