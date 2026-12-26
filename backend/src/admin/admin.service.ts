import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { one, query } from '../db/pool';
import { ApiError, introuvable } from '../common/errors';
import { parse } from '../common/zod';
import { journaliser } from '../common/audit';
import { PublicationService } from '../publication/publication.service';
import { NotificationService } from '../notification/notification.service';
import { hacherMotDePasse } from '../console/console.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly publication: PublicationService,
    private readonly notifications: NotificationService,
  ) {}

  private acteur(compte: any) {
    return { id: compte.id, nom: compte.nom ?? compte.email ?? 'Console', type: 'CONSOLE' as const };
  }

  async utilisateurs(q?: string, statut?: string, limit = 50) {
    const args: any[] = [];
    const where: string[] = [];
    if (q) {
      args.push(`%${q}%`);
      where.push(`(telephone ilike $${args.length} or nom ilike $${args.length})`);
    }
    if (statut) {
      args.push(statut);
      where.push(`statut = $${args.length}`);
    }
    args.push(Math.min(Number(limit) || 50, 100));
    const rows = await query(
      `select u.*, (select count(*) from appareil a where a.utilisateur_id = u.id) as appareils,
              (select count(*) from telechargement t where t.utilisateur_id = u.id) as telechargements
       from utilisateur u
       ${where.length ? 'where ' + where.join(' and ') : ''}
       order by cree_le desc limit $${args.length}`,
      args,
    );
    return {
      data: rows.map((u: any) => ({
        id: u.id,
        telephone: u.telephone.slice(0, 5) + '•••' + u.telephone.slice(-2),
        nom: u.nom, statut: u.statut, creeLe: u.cree_le,
        appareils: Number(u.appareils), telechargements: Number(u.telechargements),
        dernierAcces: null,
      })),
    };
  }

  async suspendreUtilisateur(id: string, brut: unknown, compte: any) {
    const { suspendu, motif } = parse(
      z.object({ suspendu: z.boolean(), motif: z.string().min(3).max(500) }), brut,
    );
    const u = await one<any>(`select * from utilisateur where id = $1`, [id]);
    if (!u) throw introuvable('Ce compte');
    await query(`update utilisateur set statut = $2 where id = $1`, [id, suspendu ? 'SUSPENDU' : 'ACTIF']);
    if (suspendu) await query(`update session set revoque_le = now() where utilisateur_id = $1 and revoque_le is null`, [id]);
    await journaliser(this.acteur(compte), suspendu ? 'utilisateur.suspendre' : 'utilisateur.reactiver',
      'utilisateur', id, { statut: u.statut }, { statut: suspendu ? 'SUSPENDU' : 'ACTIF', motif });
  }

  async editeurs(statut?: string) {
    const rows = await query(
      `select e.*, (select count(*) from piece_editeur p where p.editeur_id = e.id) as pieces_n
       from editeur e ${statut ? 'where e.statut_verification = $1' : ''}
       order by e.cree_le desc`,
      statut ? [statut] : [],
    );
    return {
      data: rows.map((e: any) => ({
        id: e.id, nomPublic: e.nom_public, type: e.type, statut: e.statut_verification,
        pieces: [], telephoneVerifie: true, emailVerifie: true,
      })),
    };
  }

  async verifierEditeur(id: string, brut: unknown, compte: any) {
    const { decision, motif } = parse(
      z.object({ decision: z.enum(['VERIFIE', 'REFUSE']), motif: z.string().min(3).max(500) }), brut,
    );
    const e = await one<any>(`select * from editeur where id = $1`, [id]);
    if (!e) throw introuvable('Cet éditeur');
    await query(`update editeur set statut_verification = $2 where id = $1`, [id, decision]);
    await journaliser(this.acteur(compte), `editeur.${decision.toLowerCase()}`, 'editeur', id,
      { statut: e.statut_verification }, { statut: decision, motif });
  }

  async soumissions(statut?: string, affecteA?: string) {
    const args: any[] = [];
    const where: string[] = [];
    if (statut) { args.push(statut); where.push(`s.statut = $${args.length}`); }
    if (affecteA) { args.push(affecteA); where.push(`s.testeur_id = $${args.length}`); }
    const rows = await query(
      `select s.*, a.nom as app_nom, a.icone_url as app_icone, e.nom_public as ed_nom, c.nom as testeur_nom,
              extract(epoch from now() - s.soumise_le) / 3600 as age_heures
       from soumission s
       join application a on a.id = s.application_id
       join editeur e on e.id = a.editeur_id
       left join compte_console c on c.id = s.testeur_id
       ${where.length ? 'where ' + where.join(' and ') : ''}
       order by s.soumise_le asc`,
      args,
    );
    return {
      data: rows.map((s: any) => ({
        id: s.id, reference: s.reference, statut: s.statut,
        applicationId: s.application_id, versionId: s.version_id,
        soumiseLe: s.soumise_le, decideeLe: s.decidee_le,
        applicationNom: s.app_nom, applicationIcone: s.app_icone ?? null, editeurNom: s.ed_nom,
        affecteA: s.testeur_id ? { id: s.testeur_id, nom: s.testeur_nom } : null,
        ageHeures: Math.round(Number(s.age_heures)),
      })),
    };
  }

  async detailSoumission(id: string) {
    const s = await one<any>(
      `select s.*, a.nom as app_nom, a.slug, a.package_name, e.nom_public as ed_nom,
              v.version_name, v.version_code, v.min_sdk, c.nom as testeur_nom
       from soumission s
       join application a on a.id = s.application_id
       join editeur e on e.id = a.editeur_id
       join version v on v.id = s.version_id
       left join compte_console c on c.id = s.testeur_id
       where s.id = $1`,
      [id],
    );
    if (!s) throw introuvable('Cette soumission');
    const controles = await query(`select * from controle where soumission_id = $1 order by execute_le`, [id]);
    const decision = await one<any>(`select * from decision where soumission_id = $1`, [id]);
    const messages = await query(`select * from message_soumission where soumission_id = $1 order by cree_le`, [id]);
    const equipe = await this.equipe();
    return {
      id: s.id, reference: s.reference, statut: s.statut,
      applicationId: s.application_id, versionId: s.version_id,
      soumiseLe: s.soumise_le, decideeLe: s.decidee_le,
      applicationNom: s.app_nom, slug: s.slug, packageName: s.package_name,
      editeurNom: s.ed_nom, versionNom: s.version_name, versionCode: s.version_code, minSdk: s.min_sdk,
      affecteA: s.testeur_id ? { id: s.testeur_id, nom: s.testeur_nom } : null,
      pointsDeTest: s.points_de_test ?? [],
      controles: controles.map((c: any) => ({
        id: c.id, type: c.type, verdict: c.verdict, details: c.details,
        rapportUrl: c.rapport_url, executeLe: c.execute_le, dureeMs: c.duree_ms,
      })),
      decision: decision ? {
        id: decision.id, resultat: decision.resultat, motifCode: decision.motif_code,
        commentaire: decision.commentaire, decideurId: decision.decideur_id,
        decideeLe: decision.decidee_le, publicationPlanifiee: decision.publication_planifiee,
      } : null,
      messages: messages.map((m: any) => ({
        id: m.id, auteur: m.auteur_type, corps: m.corps, creeLe: m.cree_le,
      })),
      equipe: equipe.data,
    };
  }

  async equipe() {
    const rows = await query(
      `select id, nom, email, role from compte_console
       where actif and role <> 'EDITEUR' order by role, nom`,
    );
    return { data: rows };
  }

  async affecter(id: string, brut: unknown, compte: any) {
    const { testeurId } = parse(z.object({ testeurId: z.string().uuid() }), brut);
    const s = await one<any>(`select * from soumission where id = $1`, [id]);
    if (!s) throw introuvable('Cette soumission');
    const t = await one<any>(`select * from compte_console where id = $1 and actif`, [testeurId]);
    if (!t || !['TESTEUR', 'RESP_VALIDATION'].includes(t.role)) {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Compte inadapté', 'Le compte visé n’a pas le rôle testeur.');
    }
    await query(`update soumission set testeur_id = $2, affectee_le = now(), statut = 'EN_TEST'
                 where id = $1 and statut in ('EN_ATTENTE','EN_TEST')`, [id, testeurId]);
    await journaliser(this.acteur(compte), 'soumission.affecter', 'soumission', id,
      { testeur: s.testeur_id }, { testeur: testeurId });
  }

  async decider(id: string, brut: unknown, compte: any) {
    const { resultat, motifCode, commentaire, publicationPlanifiee } = parse(
      z.object({
        resultat: z.enum(['APPROUVER', 'CORRECTION', 'REJETER']),
        motifCode: z.enum(['CONFORME', 'ANOMALIE_FONCTIONNELLE', 'SECURITE', 'INFORMATIONS_INEXACTES', 'CONTENU', 'DROITS']),
        commentaire: z.string().min(10).max(2000),
        publicationPlanifiee: z.string().datetime().optional(),
      }),
      brut,
    );
    const s = await one<any>(`select * from soumission where id = $1`, [id]);
    if (!s) throw introuvable('Cette soumission');
    if (['PUBLIEE', 'REJETEE', 'ARCHIVEE', 'CORRECTION', 'APPROUVEE'].includes(s.statut)) {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Soumission déjà décidée');
    }

    const d = await one<any>(
      `insert into decision (soumission_id, resultat, motif_code, commentaire, decideur_id, publication_planifiee)
       values ($1,$2,$3,$4,$5,$6) returning *`,
      [id, resultat, motifCode, commentaire, compte.id, publicationPlanifiee ?? null],
    );
    const statut = resultat === 'APPROUVER' ? 'APPROUVEE' : resultat === 'CORRECTION' ? 'CORRECTION' : 'REJETEE';
    await query(`update soumission set statut = $2, decidee_le = now() where id = $1`, [id, statut]);
    if (statut !== 'APPROUVEE') {
      await query(`update version set statut = 'BROUILLON' where id = $1`, [s.version_id]);
    }
    await journaliser(this.acteur(compte), `decision.${resultat.toLowerCase()}`, 'soumission', id,
      { statut: s.statut }, { statut, motifCode });

    const differe = publicationPlanifiee && new Date(publicationPlanifiee).getTime() > Date.now();
    if (resultat === 'APPROUVER' && !differe) {
      await this.publication.publier(id, { id: compte.id, nom: compte.nom ?? 'Console' });
    }

    return {
      id: d!.id, resultat: d!.resultat, motifCode: d!.motif_code, commentaire: d!.commentaire,
      decideurId: d!.decideur_id, decideeLe: d!.decidee_le, publicationPlanifiee: d!.publication_planifiee,
    };
  }


  async promotions() {
    const rows = await query(
      `select a.id, a.nom, a.slug, a.icone_url, a.promotion_rang, a.promotion_jusqu,
              (select count(*) from avis v where v.application_id = a.id and v.parent_id is null) as avis
       from application a where a.statut = 'PUBLIEE'
       order by coalesce(a.promotion_rang, 999), a.nom`,
    );
    return { data: rows.map((r: any) => ({
      id: r.id, nom: r.nom, slug: r.slug, iconeUrl: r.icone_url,
      rang: r.promotion_rang === null ? null : Number(r.promotion_rang),
      jusqua: r.promotion_jusqu, avis: Number(r.avis),
    })) };
  }

  async promouvoir(id: string, brut: unknown, compte: any) {
    const d = parse(
      z.object({
        rang: z.number().int().min(1).max(10).nullable(),
        jusqua: z.string().datetime().nullable(),
      }),
      brut,
    );
    const a = await one(`select id, nom from application where id = $1 and statut = 'PUBLIEE'`, [id]);
    if (!a) throw introuvable('Cette application');
    if (d.rang !== null) {
      const pris = await one(
        `select nom from application where promotion_rang = $1 and id <> $2
           and (promotion_jusqu is null or promotion_jusqu > now()) limit 1`,
        [d.rang, id],
      );
      if (pris) throw new ApiError(409, 'RANG_PRIS', 'Rang déjà occupé',
        `Le rang ${d.rang} est déjà attribué à ${pris.nom}.`);
    }
    await query(
      `update application set promotion_rang = $2, promotion_jusqu = $3, maj_le = now() where id = $1`,
      [id, d.rang, d.jusqua],
    );
    await journaliser(this.acteur(compte), 'application.promotion', 'application', id,
      { rang: d.rang, jusqua: d.jusqua });
    return { id, nom: a.nom, rang: d.rang, jusqua: d.jusqua };
  }



  async avis() {
    const rows = await query(
      `select av.id, av.note, av.texte, av.cree_le, av.masque, av.parent_id,
              coalesce(nullif(u.nom, ''), 'Utilisateur Motema') as auteur,
              a.nom as application, a.slug
       from avis av join utilisateur u on u.id = av.utilisateur_id
       join application a on a.id = av.application_id
       order by av.cree_le desc limit 200`,
    );
    return { data: rows.map((r: any) => ({
      id: r.id, note: r.note === null ? null : Number(r.note), texte: r.texte,
      creeLe: r.cree_le, masque: r.masque, parentId: r.parent_id,
      auteur: r.auteur, application: r.application, slug: r.slug,
      applicationIcone: r.app_icone ?? null,
    })) };
  }

  async masquerAvis(id: string, brut: unknown, compte: any) {
    const d = parse(z.object({ masque: z.boolean() }), brut);
    const r = await one(`update avis set masque = $2 where id = $1 returning id`, [id, d.masque]);
    if (!r) throw introuvable('Cet avis');
    await journaliser(this.acteur(compte), d.masque ? 'avis.masquer' : 'avis.retablir', 'avis', id, {});
    return { id, masque: d.masque };
  }

  async parametres() {
    const [cats, secteurs, selections] = await Promise.all([
      query(`select c.id, c.libelle, c.rubrique, c.parent_id, c.ordre,
                    (select count(*) from application a where a.categorie_id = c.id) as n
             from categorie c order by c.rubrique, c.ordre, c.libelle`),
      query(`select s.id, s.libelle, s.actif, s.ordre,
                    (select count(*) from application_secteur x where x.secteur_id = s.id) as n
             from secteur s order by s.ordre, s.libelle`),
      query(`select s.id, s.libelle, s.ordre,
                    (select count(*) from selection_application x where x.selection_id = s.id) as n
             from selection s order by s.ordre, s.libelle`),
    ]);
    return {
      categories: cats.map((c: any) => ({
        id: c.id, libelle: c.libelle, rubrique: c.rubrique, parentId: c.parent_id,
        ordre: c.ordre, nombreApplications: Number(c.n),
      })),
      secteurs: secteurs.map((s: any) => ({
        id: s.id, libelle: s.libelle, actif: s.actif, ordre: s.ordre,
        nombreApplications: Number(s.n),
      })),
      selections: selections.map((s: any) => ({
        id: s.id, libelle: s.libelle, ordre: s.ordre, nombreApplications: Number(s.n),
      })),
      systeme: {
        environnement: process.env.NODE_ENV ?? 'development',
        versionApi: '1.0.0',
        stockageMaxMo: 2048,
        otpParJour: 10,
        otpEssais: 5,
        promotionsMax: 10,
      },
    };
  }

  async creerCategorie(brut: unknown, compte: any) {
    const d = parse(z.object({
      libelle: z.string().trim().min(2).max(60),
      rubrique: z.enum(['APPLICATION', 'JEU']),
      parentId: z.string().uuid().nullable().optional(),
    }), brut);
    const ordre = await one<{ n: string }>(`select coalesce(max(ordre), 0) + 10 as n from categorie`);
    const r = await one(
      `insert into categorie (libelle, rubrique, parent_id, ordre) values ($1,$2,$3,$4) returning id`,
      [d.libelle, d.rubrique, d.parentId ?? null, Number(ordre?.n ?? 0)],
    );
    await journaliser(this.acteur(compte), 'categorie.creer', 'categorie', r!.id, d);
    return { id: r!.id, ...d };
  }

  async creerSecteur(brut: unknown, compte: any) {
    const d = parse(z.object({ libelle: z.string().trim().min(2).max(60) }), brut);
    try {
      const ordre = await one<{ n: string }>(`select coalesce(max(ordre), 0) + 10 as n from secteur`);
      const r = await one(
        `insert into secteur (libelle, ordre) values ($1,$2) returning id`,
        [d.libelle, Number(ordre?.n ?? 0)],
      );
      await journaliser(this.acteur(compte), 'secteur.creer', 'secteur', r!.id, d);
      return { id: r!.id, libelle: d.libelle };
    } catch (e: any) {
      if (e?.code === '23505') throw new ApiError(409, 'SECTEUR_EXISTE', 'Secteur déjà présent', 'Ce libellé existe déjà.');
      throw e;
    }
  }


  async modifierCategorie(id: string, brut: unknown, compte: any) {
    const d = parse(z.object({
      libelle: z.string().trim().min(2).max(60).optional(),
      rubrique: z.enum(['APPLICATION', 'JEU']).optional(),
      ordre: z.number().int().min(0).max(9999).optional(),
    }), brut);
    const r = await one(
      `update categorie set libelle = coalesce($2, libelle), rubrique = coalesce($3, rubrique),
         ordre = coalesce($4, ordre) where id = $1 returning id`,
      [id, d.libelle ?? null, d.rubrique ?? null, d.ordre ?? null],
    );
    if (!r) throw introuvable('Cette catégorie');
    await journaliser(this.acteur(compte), 'categorie.modifier', 'categorie', id, d);
    return { id };
  }

  async supprimerCategorie(id: string, compte: any) {
    const n = await one<{ n: string }>(`select count(*)::text as n from application where categorie_id = $1`, [id]);
    if (Number(n?.n ?? 0) > 0) {
      throw new ApiError(409, 'CATEGORIE_UTILISEE', 'Catégorie utilisée',
        'Déplacez les applications de cette catégorie avant de la supprimer.');
    }
    try {
      await query(`delete from categorie where id = $1`, [id]);
    } catch (e: any) {
      if (e?.code === '23503') throw new ApiError(409, 'CATEGORIE_UTILISEE', 'Catégorie utilisée', 'Une sous-catégorie ou une application la référence.');
      throw e;
    }
    await journaliser(this.acteur(compte), 'categorie.supprimer', 'categorie', id, {});
    return { supprime: true };
  }

  async modifierSecteur(id: string, brut: unknown, compte: any) {
    const d = parse(z.object({
      libelle: z.string().trim().min(2).max(60).optional(),
      actif: z.boolean().optional(),
      ordre: z.number().int().min(0).max(9999).optional(),
    }), brut);
    const r = await one(
      `update secteur set libelle = coalesce($2, libelle), actif = coalesce($3, actif),
         ordre = coalesce($4, ordre) where id = $1 returning id`,
      [id, d.libelle ?? null, d.actif ?? null, d.ordre ?? null],
    );
    if (!r) throw introuvable('Ce secteur');
    await journaliser(this.acteur(compte), 'secteur.modifier', 'secteur', id, d);
    return { id };
  }

  async supprimerSecteur(id: string, compte: any) {
    const n = await one<{ n: string }>(`select count(*)::text as n from application_secteur where secteur_id = $1`, [id]);
    if (Number(n?.n ?? 0) > 0) {
      throw new ApiError(409, 'SECTEUR_UTILISE', 'Secteur utilisé',
        'Retirez ce secteur des applications avant de le supprimer.');
    }
    await query(`delete from secteur where id = $1`, [id]);
    await journaliser(this.acteur(compte), 'secteur.supprimer', 'secteur', id, {});
    return { supprime: true };
  }

  async catalogue(type?: string) {
    const data: any[] = [];
    if (!type || type === 'CATEGORIE') {
      const cats = await query(
        `select c.*, (select count(*) from application a where a.categorie_id = c.id) as n
         from categorie c order by c.rubrique, c.ordre`,
      );
      data.push(...cats.map((c: any) => ({
        id: c.id, type: 'CATEGORIE', libelle: c.libelle, parentId: c.parent_id,
        rubrique: c.rubrique, ordre: c.ordre, nombreApplications: Number(c.n),
      })));
    }
    if (!type || type === 'SECTEUR') {
      const sec = await query(`select * from secteur order by ordre`);
      data.push(...sec.map((s: any) => ({
        id: s.id, type: 'SECTEUR', libelle: s.libelle, parentId: null,
        rubrique: null, ordre: s.ordre, nombreApplications: 0,
      })));
    }
    if (!type || type === 'SELECTION') {
      const sel = await query(`select * from selection order by ordre`);
      data.push(...sel.map((s: any) => ({
        id: s.id, type: 'SELECTION', libelle: s.libelle, parentId: null,
        rubrique: null, ordre: s.ordre, nombreApplications: 0,
      })));
    }
    return { data };
  }

  async creerNoeud(brut: unknown, compte: any) {
    const d = parse(
      z.object({
        type: z.enum(['CATEGORIE', 'SECTEUR', 'SELECTION']),
        libelle: z.string().min(2).max(80),
        parentId: z.string().uuid().optional(),
        rubrique: z.enum(['APPLICATION', 'JEU']).optional(),
      }),
      brut,
    );
    let n: any;
    if (d.type === 'CATEGORIE') {
      n = await one<any>(
        `insert into categorie (libelle, rubrique, parent_id, ordre)
         values ($1, coalesce($2,'APPLICATION'), $3, 99) returning *`,
        [d.libelle, d.rubrique ?? null, d.parentId ?? null],
      );
    } else if (d.type === 'SECTEUR') {
      n = await one<any>(`insert into secteur (libelle, ordre) values ($1, 99) returning *`, [d.libelle]);
    } else {
      n = await one<any>(`insert into selection (libelle, ordre) values ($1, 99) returning *`, [d.libelle]);
    }
    await journaliser(this.acteur(compte), 'catalogue.creer', d.type.toLowerCase(), n!.id, null, { libelle: d.libelle });
    return {
      id: n!.id, type: d.type, libelle: n!.libelle, parentId: n!.parent_id ?? null,
      rubrique: n!.rubrique ?? null, ordre: n!.ordre, nombreApplications: 0,
    };
  }

  async signalements(statut?: string) {
    const rows = await query(
      `select s.*, a.nom as app_nom, a.icone_url as app_icone,
              (select count(*) from signalement s2 where s2.application_id = s.application_id and s2.motif = s.motif) as groupe
       from signalement s join application a on a.id = s.application_id
       ${statut ? 'where s.statut = $1' : ''}
       order by s.cree_le desc`,
      statut ? [statut] : [],
    );
    return {
      data: rows.map((s: any) => ({
        id: s.id, statut: s.statut, motif: s.motif, applicationId: s.application_id,
        message: s.message, creeLe: s.cree_le, traiteLe: s.traite_le,
        applicationNom: s.app_nom, applicationIcone: s.app_icone ?? null,
        groupe: Number(s.groupe), gravite: 'MOYENNE',
      })),
    };
  }

  async traiterSignalement(id: string, brut: unknown, compte: any) {
    const { statut, motif } = parse(
      z.object({ statut: z.enum(['TRAITE', 'REJETE']), motif: z.string().min(3).max(500) }), brut,
    );
    const s = await one<any>(`select * from signalement where id = $1`, [id]);
    if (!s) throw introuvable('Ce signalement');
    await query(
      `update signalement set statut = $2, traite_le = now(), traite_par = $3 where id = $1`,
      [id, statut, compte.id],
    );
    await journaliser(this.acteur(compte), `signalement.${statut.toLowerCase()}`, 'signalement', id,
      { statut: s.statut }, { statut, motif });
    await this.notifications.notifierSignalement(s.utilisateur_id, s.application_id, statut);
  }

  async suspendreApp(id: string, brut: unknown, compte: any) {
    const { suspendue, motif } = parse(
      z.object({ suspendue: z.boolean(), motif: z.string().min(3).max(500) }), brut,
    );
    const a = await one<any>(`select * from application where id = $1`, [id]);
    if (!a) throw introuvable('Cette application');
    await query(`update application set statut = $2, maj_le = now() where id = $1`,
      [id, suspendue ? 'SUSPENDUE' : 'PUBLIEE']);
    await journaliser(this.acteur(compte), suspendue ? 'application.suspendre' : 'application.reintegrer',
      'application', id, { statut: a.statut }, { statut: suspendue ? 'SUSPENDUE' : 'PUBLIEE', motif });
  }

  async stats(periode = '30j') {
    const jours = periode === '7j' ? 7 : periode === '90j' ? 90 : 30;
    const [comptes, attente, delai, top] = await Promise.all([
      query(`select
        (select count(*) from utilisateur) as utilisateurs,
        (select count(*) from editeur) as editeurs,
        (select count(*) from application where statut='PUBLIEE' and rubrique='APPLICATION') as apps,
        (select count(*) from application where statut='PUBLIEE' and rubrique='JEU') as jeux,
        (select count(*) from telechargement where horodatage > now() - ($1 || ' days')::interval) as telechargements`,
        [String(jours)]),
      one<{ n: string }>(`select count(*)::text as n from soumission where statut in ('EN_ATTENTE','EN_TEST')`),
      one<{ h: number | null }>(
        `select percentile_cont(0.5) within group (order by extract(epoch from decidee_le - soumise_le)/3600) as h
         from soumission where decidee_le is not null`),
      query(`select a.id, a.nom, count(t.id) as n from telechargement t
             join version v on v.id = t.version_id join application a on a.id = v.application_id
             group by a.id, a.nom order by n desc limit 5`),
    ]);
    const c: any = comptes[0] ?? {};
    return {
      periode: `${jours}j`,
      utilisateurs: Number(c.utilisateurs ?? 0),
      editeurs: Number(c.editeurs ?? 0),
      applicationsPubliees: Number(c.apps ?? 0),
      jeuxPublies: Number(c.jeux ?? 0),
      telechargements: Number(c.telechargements ?? 0),
      soumissionsEnAttente: Number(attente?.n ?? 0),
      delaiMedianHeures: delai?.h == null ? null : Math.round(Number(delai.h) * 10) / 10,
      topTelechargements: top.map((t: any) => ({ applicationId: t.id, nom: t.nom, telechargements: Number(t.n) })),
    };
  }

  async audit(limit = 50) {
    const rows = await query(`select * from journal_audit order by horodatage desc limit $1`, [Math.min(Number(limit) || 50, 200)]);
    return {
      data: rows.map((r: any) => ({
        id: Number(r.id),
        acteur: { id: r.acteur_id, nom: r.acteur_nom, type: r.acteur_type },
        action: r.action, cible: r.cible_id,
        avant: r.avant, apres: r.apres, horodatage: r.horodatage,
      })),
    };
  }


  private async debutSlot(type: string, rang: number | null, categorieId: string | null, exclure?: string): Promise<Date> {
    const args: any[] = [type];
    let sql = `select max(fin_le) as fin from sponsoring
               where type = $1 and statut in ('APPROUVE','ACTIF') and fin_le > now() and `;
    if (type === 'CARROUSEL') { args.push(rang); sql += `rang = $${args.length}`; }
    else { args.push(categorieId); sql += `categorie_id = $${args.length}`; }
    if (exclure) { args.push(exclure); sql += ` and id <> $${args.length}`; }
    const r = await one<any>(sql, args);
    const maintenant = new Date();
    const debut = r?.fin ? new Date(r.fin) : maintenant;
    return debut > maintenant ? debut : maintenant;
  }

  // ------------------------------------------------------------ sponsoring
  async sponsorings(statut?: string) {
    const args: any[] = [];
    let where = '';
    if (statut) { args.push(statut); where = `where sp.statut = $1`; }
    const rows = await query(
      `select sp.*, a.nom as app_nom, a.slug as app_slug, a.icone_url as app_icone,
              e.nom_public as ed_nom, c.libelle as cat_libelle
         from sponsoring sp
         join application a on a.id = sp.application_id
         join editeur e on e.id = sp.editeur_id
         left join categorie c on c.id = sp.categorie_id
         ${where}
        order by sp.cree_le desc limit 300`,
      args,
    );
    return { data: rows.map((r: any) => ({
      id: r.id, applicationId: r.application_id, application: r.app_nom, slug: r.app_slug,
      iconeUrl: r.app_icone, editeur: r.ed_nom, type: r.type, rang: r.rang,
      categorieId: r.categorie_id, categorie: r.cat_libelle, dureeJours: r.duree_jours,
      statut: r.statut, debutLe: r.debut_le, finLe: r.fin_le,
      prixCentimes: r.prix_centimes, gratuit: r.gratuit, motif: r.motif, creeLe: r.cree_le,
      mediaUrl: r.media_url, mediaType: r.media_type, mediaLargeur: r.media_largeur,
      mediaHauteur: r.media_hauteur, decideLe: r.decide_le,
    })), promotionsMax: 10, paiementsActifs: false };
  }

  async modifierSponsoring(id: string, brut: unknown, compte: any) {
    const d = parse(z.object({
      statut: z.enum(['DEMANDE', 'APPROUVE', 'ACTIF', 'TERMINE', 'REFUSE', 'ANNULE']).optional(),
      rang: z.number().int().min(1).max(10).nullable().optional(),
      categorieId: z.string().uuid().nullable().optional(),
      dureeJours: z.number().int().min(1).max(365).optional(),
      debutLe: z.string().datetime().nullable().optional(),
      finLe: z.string().datetime().nullable().optional(),
      motif: z.string().max(500).optional(),
    }), brut);
    const sp = await query(
      `select * from sponsoring where id = $1`, [id],
    );
    if (!sp[0]) throw introuvable('Ce sponsoring');
    const r = sp[0];
    const statut = d.statut ?? r.statut;
    const duree = d.dureeJours ?? r.duree_jours;
    const rang = d.rang === undefined ? r.rang : d.rang;
    const cat = d.categorieId === undefined ? r.categorie_id : d.categorieId;
    const type = r.type;
    if (type === 'CARROUSEL' && (rang === null || rang < 1 || rang > 10)) {
      throw new ApiError(422, 'RANG_INVALIDE', 'Rang invalide', 'Le rang doit être compris entre 1 et 10.');
    }
    if (type === 'CATEGORIE' && !cat) {
      throw new ApiError(422, 'CATEGORIE_REQUISE', 'Catégorie requise', 'Ce sponsoring doit avoir une catégorie.');
    }
    let debut: Date | null = d.debutLe !== undefined
      ? (d.debutLe ? new Date(d.debutLe) : null)
      : (r.debut_le ? new Date(r.debut_le) : null);
    let fin: Date | null = d.finLe !== undefined
      ? (d.finLe ? new Date(d.finLe) : null)
      : (r.fin_le ? new Date(r.fin_le) : null);
    const actif = statut === 'APPROUVE' || statut === 'ACTIF';
    if (actif) {
      if (d.debutLe === undefined && d.finLe === undefined && d.dureeJours === undefined) {
        debut = await this.debutSlot(type, rang, cat, id);
        fin = new Date(debut.getTime() + duree * 86400000);
      } else {
        if (!debut) debut = new Date();
        if (!fin || d.dureeJours !== undefined) {
          fin = new Date(debut.getTime() + duree * 86400000);
        }
      }
    }
    if (statut === 'TERMINE' && d.finLe === undefined) fin = new Date();
    await query(
      `update sponsoring set statut = $2, rang = $3, categorie_id = $4, duree_jours = $5,
              debut_le = $6, fin_le = $7, motif = coalesce($8, motif),
              decide_le = case when $2 in ('APPROUVE','ACTIF','TERMINE','REFUSE','ANNULE') then now() else decide_le end
       where id = $1`,
      [id, statut, rang, cat, duree, debut, fin, d.motif ?? null],
    );
    await journaliser(this.acteur(compte), 'sponsoring.modifier', 'sponsoring', id,
      { statut, rang, categorieId: cat, dureeJours: duree, debutLe: debut, finLe: fin });
    return { id, statut, rang, categorieId: cat, dureeJours: duree, debutLe: debut, finLe: fin,
      gratuit: true, prixCentimes: 0 };
  }


  async ajouterAdministrateur(brut: unknown, compte: any) {
    const d = parse(z.object({
      nom: z.string().trim().min(2).max(100),
      email: z.string().email(),
      motDePasse: z.string().min(10, 'Dix caractères au minimum.'),
      role: z.enum(['ADMIN', 'SUPER_ADMIN']).default('ADMIN'),
    }), brut);
    if (d.role === 'SUPER_ADMIN' && compte?.role !== 'SUPER_ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Action réservée', 'Seul un super administrateur peut créer un super administrateur.');
    }
    const existe = await one(`select 1 from compte_console where email = lower($1)`, [d.email]);
    if (existe) throw new ApiError(409, 'EMAIL_TAKEN', 'Courriel déjà utilisé', 'Un compte existe déjà avec ce courriel.');
    const id = randomUUID();
    await query(
      `insert into compte_console (id, email, nom, role, mot_de_passe_hash, actif)
       values ($1, lower($2), $3, $4, $5, true)`,
      [id, d.email, d.nom, d.role, hacherMotDePasse(d.motDePasse)],
    );
    await journaliser(this.acteur(compte), 'console.administrateur.creer', 'compte_console', id,
      null, { email: d.email, nom: d.nom, role: d.role });
    return { id, email: d.email, nom: d.nom, role: d.role };
  }


  // ---------------------------------------------------- événements et offres
  private tableEditoriale(type: string): 'evenement' | 'offre' {
    if (type !== 'evenement' && type !== 'offre') throw introuvable('Cette ressource');
    return type;
  }

  private schemaEditorial() {
    return z.object({
      titre: z.string().min(2).max(120),
      description: z.string().max(500).optional().nullable(),
      applicationId: z.string().uuid().optional().nullable(),
      mediaUrl: z.string().max(500).optional().nullable(),
      reduction: z.string().max(40).optional().nullable(),
      debutLe: z.string().datetime(),
      finLe: z.string().datetime(),
      actif: z.boolean().default(true),
    });
  }

  async elementsEditoriaux(type: string) {
    const table = this.tableEditoriale(type);
    const lignes = await query(
      `select e.*, a.nom as app_nom, a.slug as app_slug, a.icone_url as app_icone
         from ${table} e left join application a on a.id = e.application_id
        order by e.fin_le desc limit 100`,
    );
    return { data: lignes.map((r: any) => ({
      id: r.id, titre: r.titre, description: r.description,
      applicationId: r.application_id ?? null, applicationNom: r.app_nom ?? null,
      applicationIcone: r.app_icone ?? null,
      applicationSlug: r.app_slug ?? null, reduction: r.reduction ?? null,
      mediaUrl: r.media_url ?? null, debutLe: r.debut_le, finLe: r.fin_le,
      actif: r.actif, expire: new Date(r.fin_le).getTime() <= Date.now(),
    })) };
  }

  async creerElementEditorial(type: string, brut: unknown, compte: any) {
    const table = this.tableEditoriale(type);
    const d = parse(this.schemaEditorial(), brut);
    if (new Date(d.finLe) <= new Date(d.debutLe)) {
      throw new ApiError(422, 'DATES_INVALIDES', 'Dates invalides', 'La fin doit être postérieure au début.');
    }
    const id = randomUUID();
    if (table === 'offre') {
      await query(
        `insert into offre (id, titre, description, application_id, media_url, reduction, debut_le, fin_le, actif)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [id, d.titre, d.description ?? null, d.applicationId ?? null, d.mediaUrl ?? null,
         d.reduction ?? null, d.debutLe, d.finLe, d.actif],
      );
    } else {
      await query(
        `insert into evenement (id, titre, description, application_id, media_url, debut_le, fin_le, actif)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, d.titre, d.description ?? null, d.applicationId ?? null, d.mediaUrl ?? null,
         d.debutLe, d.finLe, d.actif],
      );
    }
    await journaliser(this.acteur(compte), `${table}.creer`, table, id, null,
      { titre: d.titre, debutLe: d.debutLe, finLe: d.finLe });
    return { id };
  }

  async majElementEditorial(type: string, id: string, brut: unknown, compte: any) {
    const table = this.tableEditoriale(type);
    const d = parse(this.schemaEditorial(), brut);
    if (new Date(d.finLe) <= new Date(d.debutLe)) {
      throw new ApiError(422, 'DATES_INVALIDES', 'Dates invalides', 'La fin doit être postérieure au début.');
    }
    const existe = await one(`select id from ${table} where id = $1`, [id]);
    if (!existe) throw introuvable('Ce contenu');
    if (table === 'offre') {
      await query(
        `update offre set titre = $2, description = $3, application_id = $4, media_url = $5,
                reduction = $6, debut_le = $7, fin_le = $8, actif = $9 where id = $1`,
        [id, d.titre, d.description ?? null, d.applicationId ?? null, d.mediaUrl ?? null,
         d.reduction ?? null, d.debutLe, d.finLe, d.actif],
      );
    } else {
      await query(
        `update evenement set titre = $2, description = $3, application_id = $4, media_url = $5,
                debut_le = $6, fin_le = $7, actif = $8 where id = $1`,
        [id, d.titre, d.description ?? null, d.applicationId ?? null, d.mediaUrl ?? null,
         d.debutLe, d.finLe, d.actif],
      );
    }
    await journaliser(this.acteur(compte), `${table}.modifier`, table, id, null,
      { titre: d.titre, debutLe: d.debutLe, finLe: d.finLe, actif: d.actif });
    return { id, titre: d.titre };
  }

  async supprimerElementEditorial(type: string, id: string, compte: any) {
    const table = this.tableEditoriale(type);
    const existe = await one(`select id, titre from ${table} where id = $1`, [id]);
    if (!existe) throw introuvable('Ce contenu');
    await query(`delete from ${table} where id = $1`, [id]);
    await journaliser(this.acteur(compte), `${table}.supprimer`, table, id,
      { titre: existe.titre }, null);
    return;
  }

  // ------------------------------------------------------ sections de l'accueil
  async sectionsAccueil() {
    const lignes = await query(`select titre, ordre, visible from section_accueil order by ordre, titre`);
    return { data: lignes };
  }

  async enregistrerSectionsAccueil(brut: unknown, compte: any) {
    const d = parse(z.object({
      sections: z.array(z.object({
        titre: z.string().min(2).max(120),
        ordre: z.number().int().min(0).max(999),
        visible: z.boolean(),
      })).min(1),
    }), brut);
    for (const s of d.sections) {
      await query(
        `insert into section_accueil (titre, ordre, visible) values ($1, $2, $3)
         on conflict (titre) do update set ordre = excluded.ordre, visible = excluded.visible`,
        [s.titre, s.ordre, s.visible],
      );
    }
    await journaliser(this.acteur(compte), 'accueil.sections', 'section_accueil', '', null,
      { nombre: d.sections.length });
    return { data: d.sections };
  }

}
