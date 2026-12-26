import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { one, query } from '../db/pool';
import { ApiError, introuvable } from '../common/errors';
import { parse } from '../common/zod';
import { ConsoleAuthService } from '../console/console.service';
import { StorageService } from '../storage/storage.service';
import { journaliser } from '../common/audit';
import { AtelierService } from '../atelier/atelier.service';

const schemaCompte = z.object({
  type: z.enum(['INDIVIDUEL', 'ENTREPRISE']),
  nom: z.string().min(2).max(120),
  nomPublic: z.string().min(2).max(80),
  pays: z.string().length(2),
  ville: z.string().min(2).max(60),
  adresse: z.string().max(200).optional(),
  telephone: z.string().regex(/^\+[1-9][0-9]{7,14}$/),
  email: z.string().email(),
  motDePasse: z.string().min(10, 'Dix caractères au minimum.'),
  description: z.string().max(600).optional(),
  siteInternet: z.string().url().optional(),
});

@Injectable()
export class DevService {
  constructor(
    private readonly storage: StorageService,
    private readonly consoleAuth: ConsoleAuthService,
    private readonly atelier: AtelierService,
  ) {}

  private editeurDe(compte: any): string {
    if (!compte?.editeurId) {
      throw new ApiError(403, 'FORBIDDEN', 'Compte sans éditeur',
        'Ce compte n’est rattaché à aucun éditeur.');
    }
    return compte.editeurId;
  }

  async creerCompte(brut: unknown) {
    const d = parse(schemaCompte, brut);
    const deja = await one(`select 1 from compte_console where email = lower($1)`, [d.email]);
    if (deja) throw new ApiError(409, 'PKG_TAKEN', 'Courriel déjà utilisé', 'Un compte existe pour ce courriel.');

    const editeur = await one<any>(
      `insert into editeur (type, nom_public, statut_verification, pays, ville, description, site_internet)
       values ($1,$2,'EN_ATTENTE',$3,$4,$5,$6) returning *`,
      [d.type, d.nomPublic, d.pays, d.ville, d.description ?? null, d.siteInternet ?? null],
    );
    await this.consoleAuth.creerCompteEditeur(editeur!.id, d.email, d.nom, d.motDePasse);
    await query(
      `insert into piece_editeur (editeur_id, type, url) values ($1,'RCCM','objets/pieces/a-deposer.pdf')`,
      [editeur!.id],
    );
    return this.compte(editeur!.id);
  }

  private async compte(editeurId: string) {
    const e = await one<any>(`select * from editeur where id = $1`, [editeurId]);
    if (!e) throw introuvable('Cet éditeur');
    const pieces = await query(
      `select type, etat, deposee_le from piece_editeur where editeur_id = $1 order by deposee_le`,
      [editeurId],
    );
    return {
      id: e.id,
      nomPublic: e.nom_public,
      type: e.type,
      statutVerification: e.statut_verification,
      pieces: pieces.map((p: any) => ({
        type: p.type, etat: p.etat, deposeeLe: p.deposee_le,
      })),
      motifRefus: null,
    };
  }

  moi(compte: any) {
    return this.compte(this.editeurDe(compte));
  }

  async majCompte(compte: any, brut: unknown) {
    const d = parse(
      z.object({
        nomPublic: z.string().min(2).max(80).optional(),
        description: z.string().max(600).optional(),
        siteInternet: z.string().url().optional(),
        logoUrl: z.string().url().optional(),
      }),
      brut,
    );
    const editeurId = this.editeurDe(compte);
    const e = await one<any>(`select statut_verification from editeur where id = $1`, [editeurId]);
    if (d.nomPublic && e?.statut_verification !== 'VERIFIE') {
      throw new ApiError(403, 'FORBIDDEN', 'Nom public non modifiable',
        'La modification du nom public exige un compte vérifié.');
    }
    await query(
      `update editeur set
         nom_public = coalesce($2, nom_public),
         description = coalesce($3, description),
         site_internet = coalesce($4, site_internet),
         logo_url = coalesce($5, logo_url)
       where id = $1`,
      [editeurId, d.nomPublic ?? null, d.description ?? null, d.siteInternet ?? null, d.logoUrl ?? null],
    );
    return this.compte(editeurId);
  }

  private async app(editeurId: string, appId: string) {
    const a = await one<any>(
      `select a.*, v.version_name, v.version_code
       from application a
       left join lateral (
         select version_name, version_code from version
         where application_id = a.id order by version_code desc limit 1
       ) v on true
       where a.id = $1 and a.editeur_id = $2`,
      [appId, editeurId],
    );
    if (!a) throw introuvable('Cette application');
    return a;
  }

  private async resumeApp(a: any) {
    const derniere = await one<any>(
      `select s.id, s.reference, s.statut, s.soumise_le, s.decidee_le, s.application_id, s.version_id
       from soumission s where s.application_id = $1 order by s.soumise_le desc limit 1`,
      [a.id],
    );
    const cat = await one<any>(`select * from categorie where id = $1`, [a.categorie_id]);
    const ed = await one<any>(`select * from editeur where id = $1`, [a.editeur_id]);
    const v = await one<any>(
      `select * from version where application_id = $1 and statut = 'PUBLIEE' order by version_code desc limit 1`,
      [a.id],
    );
    return {
      id: a.id,
      nom: a.nom,
      slug: a.slug,
      packageName: a.package_name,
      rubrique: a.rubrique,
      statut: a.statut,
      categorie: cat ? { id: cat.id, libelle: cat.libelle, rubrique: cat.rubrique,
                         parentId: cat.parent_id, nombreApplications: 0 } : null,
      editeur: ed ? { id: ed.id, nomPublic: ed.nom_public,
                      verifie: ed.statut_verification === 'VERIFIE' } : null,
      resume: a.resume,
      iconeUrl: a.icone_url,
      tags: a.hashtags ?? [],
      versionNom: v?.version_name ?? null,
      tailleOctets: Number(v?.taille_octets ?? 0),
      misAJourLe: a.maj_le,
      installations30j: 0,
      derniereSoumission: derniere
        ? { id: derniere.id, reference: derniere.reference, statut: derniere.statut,
            applicationId: derniere.application_id, versionId: derniere.version_id,
            soumiseLe: derniere.soumise_le, decideeLe: derniere.decidee_le }
        : null,
    };
  }

  async listerApps(compte: any) {
    const editeurId = this.editeurDe(compte);
    const rows = await query(`select * from application where editeur_id = $1 order by maj_le desc`, [editeurId]);
    return { data: await Promise.all(rows.map((r) => this.resumeApp(r))) };
  }

  async creerApp(compte: any, brut: unknown) {
    const editeurId = this.editeurDe(compte);
    const d = parse(
      z.object({
        nom: z.string().min(2).max(60),
        packageName: z.string().regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/).optional(),
        rubrique: z.enum(['APPLICATION', 'JEU']),
        categorieId: z.string().uuid(),
        descriptionCourte: z.string().max(80).optional(),
        iconeUrl: z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu').optional(),
        ramMinMo: z.number().int().min(512).max(16384).optional(),
        typeEcran: z.enum(['TOUS', 'TELEPHONE', 'TABLETTE']).optional(),
        videoUrl: z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu').optional(),
        captures: z.array(z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu')).max(8).optional(),
        capturesTablette: z.array(z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu')).max(8).optional(),
        hashtags: z.array(z.string().max(24)).max(12).optional(),
        secteurs: z.array(z.string().uuid()).optional(),
      }),
      brut,
    );
    const base = d.nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let slug = base;
    let n = 2;
    while (await one(`select 1 from application where slug = $1`, [slug])) {
      slug = `${base}-${n++}`;
    }
    let packageName = d.packageName;
    if (!packageName) {
      const ed = await one<{ nom_public: string }>(`select nom_public from editeur where id = $1`, [editeurId]);
      const norm = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'app';
      const edPart = norm(ed?.nom_public ?? 'editeur');
      const appPart = norm(slug.replace(/-/g, '_'));
      packageName = `cd.${edPart}.${appPart}`;
      let suffixe = 2;
      while (await one(`select 1 from application where package_name = $1`, [packageName])) {
        packageName = `cd.${edPart}.${appPart}_${suffixe++}`;
      }
    } else {
      const pris = await one(`select 1 from application where package_name = $1`, [packageName]);
      if (pris) {
        throw new ApiError(409, 'PKG_TAKEN', 'Identifiant de paquet déjà pris',
          'Ce paquet appartient à une autre application, publiée ou non.');
      }
    }
    const a = await one<any>(
      `insert into application (editeur_id, package_name, nom, slug, rubrique, categorie_id, resume, icone_url, video_url, ram_min_mo, type_ecran, hashtags, statut)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,'BROUILLON') returning *`,
      [editeurId, packageName, d.nom, slug, d.rubrique, d.categorieId, d.descriptionCourte ?? null, d.iconeUrl ?? null, d.videoUrl ?? null, d.ramMinMo ?? 2048, d.typeEcran ?? 'TOUS', JSON.stringify(d.hashtags ?? [])],
    );
    for (const s of d.secteurs ?? []) {
      await query(`insert into application_secteur (application_id, secteur_id) values ($1,$2)
                   on conflict do nothing`, [a!.id, s]);
    }
    let ordre = 0;
    for (const url of d.captures ?? []) {
      await query(`insert into capture (application_id, url, ordre, format, largeur, hauteur)
                   values ($1,$2,$3,'PHONE',1080,1920)`, [a!.id, url, ordre++]);
    }
    ordre = 0;
    for (const url of d.capturesTablette ?? []) {
      await query(`insert into capture (application_id, url, ordre, format, largeur, hauteur)
                   values ($1,$2,$3,'TABLET',2048,1536)`, [a!.id, url, ordre++]);
    }
    return this.resumeApp(a);
  }

  async majApp(compte: any, appId: string, brut: unknown) {
    const editeurId = this.editeurDe(compte);
    const a = await this.app(editeurId, appId);
    const d = parse(
      z.object({
        nom: z.string().min(2).max(60).optional(),
        descriptionCourte: z.string().max(80).optional(),
        descriptionLongue: z.string().max(4000).optional(),
        hashtags: z.array(z.string().max(24)).max(12).optional(),
        politiqueConfidentialite: z.string().url().optional(),
        videoUrl: z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu').optional(),
        publicCible: z.string().max(120).optional(),
        secteurs: z.array(z.string().uuid()).optional(),
        iconeUrl: z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu').optional(),
        ramMinMo: z.number().int().min(512).max(16384).optional(),
        typeEcran: z.enum(['TOUS', 'TELEPHONE', 'TABLETTE']).optional(),
        captures: z.array(z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu')).max(8).optional(),
        capturesTablette: z.array(z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu')).max(8).optional(),
        permissions: z
          .array(z.object({
            nom: z.string().max(120),
            libelle: z.string().max(80).optional(),
            usage: z.string().max(160).optional(),
          }))
          .max(30)
          .optional(),
      }),
      brut,
    );
    await query(
      `update application set
         nom = coalesce($2, nom),
         resume = coalesce($3, resume),
         description_longue = coalesce($4, description_longue),
         hashtags = coalesce($5::jsonb, hashtags),
         politique_confidentialite = coalesce($6, politique_confidentialite),
         video_url = coalesce($7, video_url),
         public_cible = coalesce($8, public_cible),
         icone_url = coalesce($9, icone_url),
         ram_min_mo = coalesce($10, ram_min_mo),
         type_ecran = coalesce($11::text, type_ecran),
         maj_le = now()
       where id = $1`,
      [a.id, d.nom ?? null, d.descriptionCourte ?? null, d.descriptionLongue ?? null,
       d.hashtags ? JSON.stringify(d.hashtags) : null,
       d.politiqueConfidentialite ?? null, d.videoUrl ?? null, d.publicCible ?? null,
       d.iconeUrl ?? null, d.ramMinMo ?? null, d.typeEcran ?? null],
    );
    if (d.captures) {
      await query(`delete from capture where application_id = $1 and format = 'PHONE'`, [a.id]);
      let ordre = 0;
      for (const url of d.captures) {
        await query(`insert into capture (application_id, url, ordre, format, largeur, hauteur)
                     values ($1,$2,$3,'PHONE',1080,1920)`, [a.id, url, ordre++]);
      }
    }
    if (d.capturesTablette) {
      await query(`delete from capture where application_id = $1 and format = 'TABLET'`, [a.id]);
      let ordre = 0;
      for (const url of d.capturesTablette) {
        await query(`insert into capture (application_id, url, ordre, format, largeur, hauteur)
                     values ($1,$2,$3,'TABLET',2048,1536)`, [a.id, url, ordre++]);
      }
    }
    if (d.permissions) {
      await query(`delete from permission_app where application_id = $1`, [a.id]);
      for (const p of d.permissions) {
        await query(
          `insert into permission_app (application_id, nom, libelle, usage) values ($1,$2,$3,$4)`,
          [a.id, p.nom, p.libelle ?? null, p.usage ?? null],
        );
      }
    }
    if (d.secteurs) {
      await query(`delete from application_secteur where application_id = $1`, [a.id]);
      for (const s of d.secteurs) {
        await query(`insert into application_secteur (application_id, secteur_id) values ($1,$2)
                     on conflict do nothing`, [a.id, s]);
      }
    }
    return this.resumeApp(await this.app(editeurId, appId));
  }


  /** Reçoit un logo ou une capture déjà compressé par le navigateur. */
  async enregistrerAsset(compte: any, brut: unknown) {
    this.editeurDe(compte); // un compte éditeur actif seulement
    const d = parse(
      z.object({
        type: z.enum(['image/png', 'image/jpeg', 'image/webp']),
        data: z.string().min(32).max(8_000_000),
        nom: z.string().max(120).optional(),
      }),
      brut,
    );
    const octets = Buffer.from(d.data, 'base64');
    if (octets.length === 0 || octets.length > 5 * 1024 * 1024) {
      throw new ApiError(413, 'ASSET_TOO_LARGE', 'Visuel trop lourd',
        'Le visuel doit peser moins de 5 Mo après compression.');
    }
    const png = octets.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const jpg = octets.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    const webp = octets.subarray(0, 4).toString('ascii') === 'RIFF' && octets.subarray(8, 12).toString('ascii') === 'WEBP';
    if ((d.type === 'image/png' && !png) || (d.type === 'image/jpeg' && !jpg) || (d.type === 'image/webp' && !webp)) {
      throw new ApiError(422, 'ASSET_INVALID', 'Fichier illisible',
        'Le contenu ne correspond pas au format annoncé.');
    }
    const ext = d.type === 'image/png' ? 'png' : d.type === 'image/jpeg' ? 'jpg' : 'webp';
    const dossier = join(process.cwd(), 'assets-public', 'uploads');
    await mkdir(dossier, { recursive: true });
    const nom = `${randomUUID()}.${ext}`;
    await writeFile(join(dossier, nom), octets);
    const base = (process.env.PUBLIC_BASE_URL ?? 'http://localhost:3210').replace(/\/$/, '');
    return { url: `${base}/v1/assets/uploads/${nom}`, octets: octets.length, type: d.type };
  }


  /** Reçoit une vidéo de présentation (drag and drop du navigateur). */
  async enregistrerVideo(compte: any, brut: unknown) {
    this.editeurDe(compte);
    const d = parse(
      z.object({
        type: z.enum(['video/mp4', 'video/webm', 'video/quicktime']),
        data: z.string().min(64).max(30_000_000),
        nom: z.string().max(160).optional(),
      }),
      brut,
    );
    const octets = Buffer.from(d.data, 'base64');
    if (octets.length === 0 || octets.length > 20 * 1024 * 1024) {
      throw new ApiError(413, 'VIDEO_TOO_LARGE', 'Vidéo trop lourde',
        'La vidéo doit peser moins de 20 Mo.');
    }
    const mp4 = octets.subarray(4, 8).toString('ascii') === 'ftyp';
    const webm = octets.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if ((d.type === 'video/webm' && !webm) || (d.type !== 'video/webm' && !mp4)) {
      throw new ApiError(422, 'VIDEO_INVALID', 'Vidéo illisible',
        'Le contenu ne correspond pas au format annoncé.');
    }
    const ext = d.type === 'video/webm' ? 'webm' : d.type === 'video/quicktime' ? 'mov' : 'mp4';
    const dossier = join(process.cwd(), 'assets-public', 'videos', 'uploads');
    await mkdir(dossier, { recursive: true });
    const nom = `${randomUUID()}.${ext}`;
    await writeFile(join(dossier, nom), octets);
    const base = (process.env.PUBLIC_BASE_URL ?? 'http://localhost:3210').replace(/\/$/, '');
    return { url: `${base}/v1/assets/videos/uploads/${nom}`, octets: octets.length, type: d.type };
  }

  async detailApp(compte: any, appId: string) {
    const editeurId = this.editeurDe(compte);
    const a = await this.app(editeurId, appId);
    const versions = await query(
      `select v.*, (select count(*) from soumission s where s.version_id = v.id) as soumissions
       from version v where v.application_id = $1 order by v.version_code desc`,
      [a.id],
    );
    const soumissions = await query(
      `select s.*, v.version_name from soumission s join version v on v.id = s.version_id
       where s.application_id = $1 order by s.soumise_le desc limit 20`,
      [a.id],
    );
    const captures = await query(
      `select url, format from capture where application_id = $1 order by ordre`,
      [a.id],
    );
    return {
      ...(await this.resumeApp(a)),
      videoUrl: a.video_url ?? null,
      videoUrlTablette: a.video_url_tablette ?? null,
      descriptionLongue: a.description_longue ?? null,
      captures: captures.filter((x: any) => x.format !== 'TABLET').map((x: any) => x.url),
      capturesTablette: captures.filter((x: any) => x.format === 'TABLET').map((x: any) => x.url),
      versions: versions.map((v: any) => ({
        ...this.versionResume(v),
        nombreSoumissions: Number(v.soumissions),
        creeLe: v.cree_le,
      })),
      soumissions: soumissions.map((s: any) => ({
        ...this.soumissionResume(s), versionNom: s.version_name,
      })),
    };
  }

  async creerVersion(compte: any, appId: string, brut: unknown) {
    const editeurId = this.editeurDe(compte);
    const a = await this.app(editeurId, appId);
    const d = parse(
      z.object({
        versionName: z.string().min(1).max(20),
        versionCode: z.number().int().min(1),
        minSdk: z.number().int().min(26),
        targetSdk: z.number().int().optional(),
        notes: z.string().max(500).optional(),
        abis: z.array(z.enum(['arm64-v8a', 'armeabi-v7a', 'x86_64'])).optional(),
        langues: z.array(z.string().max(8)).optional(),
      }),
      brut,
    );
    const max = await one<{ m: number }>(
      `select coalesce(max(version_code), 0) as m from version where application_id = $1`, [a.id],
    );
    if (d.versionCode <= Number(max!.m)) {
      throw new ApiError(409, 'VERSION_CONFLICT', 'Code de version déjà utilisé',
        `Le code ${d.versionCode} n’est pas supérieur au dernier code du paquet (${max!.m}).`);
    }
    const v = await one<any>(
      `insert into version (application_id, version_name, version_code, min_sdk, cible_sdk, notes)
       values ($1,$2,$3,$4,$5,$6) returning *`,
      [a.id, d.versionName, d.versionCode, d.minSdk, d.targetSdk ?? null, d.notes ?? null],
    );
    return this.versionResume(v);
  }

  private versionResume(v: any) {
    return {
      id: v.id, versionNom: v.version_name, versionCode: v.version_code,
      minSdk: v.min_sdk, tailleOctets: Number(v.taille_octets ?? 0),
      publieeLe: v.publiee_le, notes: v.notes, statut: v.statut,
    };
  }

  async supprimerVersion(compte: any, appId: string, versionId: string) {
    const editeurId = this.editeurDe(compte);
    const a = await this.app(editeurId, appId);
    const v = await one<any>(`select * from version where id = $1 and application_id = $2`, [versionId, a.id]);
    if (!v) throw introuvable('Cette version');
    if (v.statut !== 'BROUILLON') {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Suppression refusée',
        'Seule une version jamais soumise peut être supprimée.');
    }
    await query(`delete from version where id = $1`, [versionId]);
  }

  private async version(compte: any, versionId: string) {
    const editeurId = this.editeurDe(compte);
    const v = await one<any>(
      `select v.*, a.id as app_id from version v join application a on a.id = v.application_id
       where v.id = $1 and a.editeur_id = $2`,
      [versionId, editeurId],
    );
    if (!v) throw introuvable('Cette version');
    return v;
  }

  async urlEnvoi(compte: any, versionId: string, brut: unknown) {
    const v = await this.version(compte, versionId);
    if (v.statut !== 'BROUILLON') {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Téléversement refusé', 'Cette version n’est plus un brouillon.');
    }
    const d = parse(
      z.object({
        sha256: z.string().regex(/^[a-f0-9]{64}$/, 'Empreinte au format hexadécimal minuscule.'),
        tailleOctets: z.number().int().positive().max(2147483648),
        contentType: z.enum(['application/vnd.android.package-archive', 'application/octet-stream'])
          .optional(),
      }),
      brut,
    );
    const uploadId = (await one<{ id: string }>(
      `insert into upload (version_id, sha256, taille_octets, chemin, content_type, expire_le)
       values ($1,$2,$3,'', $4, now() + interval '1 hour') returning id`,
      [v.id, d.sha256, d.tailleOctets, d.contentType ?? 'application/octet-stream'],
    ))!.id;
    const chemin = this.storage.cheminPour(v.id, uploadId);
    await query(`update upload set chemin = $2 where id = $1`, [uploadId, chemin]);
    const expireLe = new Date(Date.now() + 3600_000);
    return {
      uploadId,
      url: this.storage.urlEnvoi(uploadId, chemin, expireLe),
      methode: 'PUT',
      entetes: { 'content-type': d.contentType ?? 'application/octet-stream' },
      expireLe: expireLe.toISOString(),
    };
  }

  async completerEnvoi(compte: any, versionId: string, brut: unknown) {
    const v = await this.version(compte, versionId);
    const { uploadId } = parse(z.object({ uploadId: z.string().uuid() }), brut);
    const u = await one<any>(`select * from upload where id = $1 and version_id = $2`, [uploadId, v.id]);
    if (!u) throw introuvable('Ce téléversement');
    if (u.statut === 'CONFIRME') throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Déjà confirmé');
    if (u.statut !== 'RECU') {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Fichier absent',
        'Le fichier n’a pas encore été reçu sur le stockage.');
    }

    let donnees: Buffer;
    try {
      donnees = await this.storage.lire(u.chemin);
    } catch {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Fichier introuvable');
    }
    const sha = createHash('sha256').update(donnees).digest('hex');
    if (sha !== u.sha256) {
      await query(`update upload set statut = 'EXPIRE' where id = $1`, [uploadId]);
      throw new ApiError(422, 'SIG_MISMATCH', 'Empreinte différente',
        'Le fichier reçu ne correspond pas à l’empreinte annoncée ; rien n’est conservé.');
    }

    const type = (u.content_type ?? '').includes('android.package-archive') ? 'APK' : 'AAB';
    const a = await one<any>(
      `insert into artefact (version_id, type, sha256, taille_octets, url_objet)
       values ($1,$2,$3,$4,$5) returning *`,
      [v.id, type, sha, donnees.length, u.chemin],
    );
    await query(`update upload set statut = 'CONFIRME' where id = $1`, [uploadId]);
    await query(
      `update version set taille_octets = $2, empreinte_certificat = coalesce(empreinte_certificat, 'non-verifie')
       where id = $1`,
      [v.id, donnees.length],
    );
    return {
      id: a!.id, type: a!.type, sha256: a!.sha256, tailleOctets: Number(a!.taille_octets),
      url: this.storage.urlLecture(u.chemin),
    };
  }

  async soumettre(compte: any, versionId: string, brut: unknown) {
    const v = await this.version(compte, versionId);
    const d = parse(
      z.object({
        declarationDroits: z.literal(true),
        pointsDeTest: z.array(z.string().min(3).max(120)).max(5).optional(),
      }),
      brut,
    );
    const deja = await one(`select 1 from soumission where version_id = $1`, [v.id]);
    if (deja) throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Version déjà soumise');

    const artefact = await one<any>(`select * from artefact where version_id = $1`, [v.id]);
    const dernierPublie = await one<{ m: number }>(
      `select coalesce(max(version_code), 0) as m from version
       where application_id = $1 and statut = 'PUBLIEE'`,
      [v.application_id],
    );

    if (!artefact) {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Paquet absent',
        'Téléversez le paquet et confirmez son empreinte avant de soumettre.');
    }
    if (v.version_code <= Number(dernierPublie!.m)) {
      throw new ApiError(409, 'VERSION_CONFLICT', 'Code de version insuffisant');
    }

    const ref = (await one<{ r: string }>(
      `select 'SUB-' || to_char(now(),'YYYY') || '-' || lpad(nextval('soumission_seq')::text, 4, '0') as r`,
    ))!.r;

    const s = await one<any>(
      `insert into soumission (reference, application_id, version_id, statut, points_de_test)
       values ($1,$2,$3,'SOUMISE',$4) returning *`,
      [ref, v.application_id, v.id, JSON.stringify(d.pointsDeTest ?? [])],
    );
    await query(`update version set statut = 'EN_VALIDATION' where id = $1`, [v.id]);

    const rapport = await this.atelier.executer(s!.id);
    const apres = await one<any>(`select statut from soumission where id = $1`, [s!.id]);
    if (apres?.statut === 'SOUMISE') {
      await query(`update soumission set statut = 'EN_ATTENTE' where id = $1`, [s!.id]);
      s!.statut = 'EN_ATTENTE';
    } else {
      s!.statut = apres?.statut ?? 'CORRECTION';
    }

    await journaliser(
      { id: compte.id, nom: compte.nom ?? 'Éditeur', type: 'CONSOLE' },
      'soumission', 'soumission', s!.id, null, { statut: s!.statut },
    );

    return this.soumissionResume(s);
  }

  private soumissionResume(s: any) {
    return {
      id: s.id, reference: s.reference, statut: s.statut,
      applicationId: s.application_id, versionId: s.version_id,
      applicationNom: s.app_nom ?? null, applicationIcone: s.app_icone ?? null,
      soumiseLe: s.soumise_le, decideeLe: s.decidee_le,
    };
  }

  async listerSoumissions(compte: any, statut?: string) {
    const editeurId = this.editeurDe(compte);
    const rows = await query(
      `select s.*, a.nom as app_nom, a.icone_url as app_icone
         from soumission s join application a on a.id = s.application_id
       where a.editeur_id = $1 ${statut ? 'and s.statut = $2' : ''}
       order by s.soumise_le desc`,
      statut ? [editeurId, statut] : [editeurId],
    );
    return { data: rows.map((r) => this.soumissionResume(r)) };
  }

  async detailSoumission(compte: any, id: string) {
    const editeurId = this.editeurDe(compte);
    const s = await one<any>(
      `select s.* from soumission s join application a on a.id = s.application_id
       where s.id = $1 and a.editeur_id = $2`,
      [id, editeurId],
    );
    if (!s) throw introuvable('Cette soumission');
    const controles = await query(`select * from controle where soumission_id = $1 order by execute_le`, [id]);
    const decision = await one<any>(`select * from decision where soumission_id = $1`, [id]);
    const messages = await query(`select * from message_soumission where soumission_id = $1 order by cree_le`, [id]);
    return {
      ...this.soumissionResume(s),
      controles: controles.map((c: any) => ({
        id: c.id, type: c.type, verdict: c.verdict, details: c.details,
        rapportUrl: c.rapport_url, executeLe: c.execute_le, dureeMs: c.duree_ms,
      })),
      decision: decision
        ? { id: decision.id, resultat: decision.resultat, motifCode: decision.motif_code,
            commentaire: decision.commentaire, decideurId: decision.decideur_id,
            decideeLe: decision.decidee_le, publicationPlanifiee: decision.publication_planifiee }
        : null,
      messages: messages.map((m: any) => ({
        id: m.id, auteur: m.auteur_type, corps: m.corps, creeLe: m.cree_le,
      })),
      pointsDeTest: s.points_de_test ?? [],
    };
  }

  async repondre(compte: any, id: string, brut: unknown) {
    const editeurId = this.editeurDe(compte);
    const s = await one<any>(
      `select s.* from soumission s join application a on a.id = s.application_id
       where s.id = $1 and a.editeur_id = $2`,
      [id, editeurId],
    );
    if (!s) throw introuvable('Cette soumission');
    if (['PUBLIEE', 'REJETEE', 'ARCHIVEE'].includes(s.statut)) {
      throw new ApiError(409, 'TRANSITION_FORBIDDEN', 'Soumission close',
        'Une soumission close n’accepte plus de réponse.');
    }
    const { corps } = parse(z.object({ corps: z.string().min(1).max(2000) }), brut);
    const m = await one<any>(
      `insert into message_soumission (soumission_id, auteur_type, auteur_id, corps)
       values ($1,'EDITEUR',$2,$3) returning *`,
      [id, compte.id, corps],
    );
    return { id: m!.id, auteur: 'EDITEUR', corps: m!.corps, creeLe: m!.cree_le };
  }

  // ------------------------------------------------------------ sponsoring
  private async debutSlot(
    type: 'CARROUSEL' | 'CATEGORIE', rang: number | null, categorieId: string | null, exclure?: string,
  ): Promise<Date> {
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

  async optionsSponsoring(compte: any) {
    this.editeurDe(compte);
    const carrousel: any[] = [];
    for (let rang = 1; rang <= 10; rang++) {
      const debut = await this.debutSlot('CARROUSEL', rang, null);
      carrousel.push({ rang, prochaineDisponibilite: debut, occupe: debut > new Date() });
    }
    const categories = await query(
      `select c.id, c.libelle, count(a.id)::int as n
         from categorie c join application a on a.categorie_id = c.id
        where c.rubrique = 'APPLICATION' and a.statut = 'PUBLIEE'
        group by c.id, c.libelle having count(a.id) > 0 order by c.libelle`,
    );
    const cats: any[] = [];
    for (const c of categories) {
      const debut = await this.debutSlot('CATEGORIE', null, c.id);
      cats.push({ id: c.id, libelle: c.libelle, applications: Number(c.n), prochaineDisponibilite: debut });
    }
    return { carrousel, categories: cats, paiementsActifs: false, gratuit: true, prixCentimes: 0,
      durees: [7, 15, 30, 60, 90] };
  }

  async listerSponsoring(compte: any) {
    const editeurId = this.editeurDe(compte);
    const rows = await query(
      `select sp.*, a.nom as app_nom, a.slug as app_slug, a.icone_url as app_icone,
              c.libelle as cat_libelle
         from sponsoring sp join application a on a.id = sp.application_id
         left join categorie c on c.id = sp.categorie_id
        where sp.editeur_id = $1 order by sp.cree_le desc limit 100`,
      [editeurId],
    );
    return { data: rows.map((r: any) => ({
      id: r.id, applicationId: r.application_id, application: r.app_nom, slug: r.app_slug,
      iconeUrl: r.app_icone, type: r.type, rang: r.rang, categorieId: r.categorie_id,
      categorie: r.cat_libelle, dureeJours: r.duree_jours, statut: r.statut,
      debutLe: r.debut_le, finLe: r.fin_le, prixCentimes: r.prix_centimes, gratuit: r.gratuit,
      mediaUrl: r.media_url, mediaType: r.media_type, mediaLargeur: r.media_largeur,
      mediaHauteur: r.media_hauteur, motif: r.motif, creeLe: r.cree_le,
    })), paiementsActifs: false };
  }

  async demanderSponsoring(compte: any, brut: unknown) {
    const editeurId = this.editeurDe(compte);
    const d = parse(z.object({
      applicationId: z.string().uuid(),
      type: z.enum(['CARROUSEL', 'CATEGORIE']),
      rang: z.number().int().min(1).max(10).optional(),
      categorieId: z.string().uuid().optional(),
      dureeJours: z.number().int().min(1).max(365),
      mediaUrl: z.string().max(500).refine((v) => v.startsWith('http') || v.startsWith('/v1/assets/'), 'URL ou chemin /v1/assets attendu'),
      mediaType: z.enum(['IMAGE', 'VIDEO']),
      mediaLargeur: z.number().int().min(1).max(10000),
      mediaHauteur: z.number().int().min(1).max(10000),
    }), brut);
    if (Math.abs(d.mediaLargeur / d.mediaHauteur - 16 / 9) > 0.02) {
      throw new ApiError(422, 'FORMAT_MEDIA', 'Format 16:9 requis',
        'Le visuel du sponsoring doit être au format 16:9 (par exemple 1280 × 720 ou 1920 × 1080).');
    }
    const app = await one<any>(
      `select id from application where id = $1 and editeur_id = $2 and statut = 'PUBLIEE'`,
      [d.applicationId, editeurId],
    );
    if (!app) throw introuvable('Cette application publiée');
    if (d.type === 'CARROUSEL' && !d.rang) {
      throw new ApiError(422, 'RANG_REQUIS', 'Rang requis', 'Choisissez un rang de carrousel entre 1 et 10.');
    }
    if (d.type === 'CATEGORIE') {
      if (!d.categorieId) throw new ApiError(422, 'CATEGORIE_REQUISE', 'Catégorie requise', 'Choisissez une catégorie.');
      const cat = await one(`select id from categorie where id = $1`, [d.categorieId]);
      if (!cat) throw introuvable('Cette catégorie');
    }
    const rang = d.type === 'CARROUSEL' ? d.rang! : null;
    const cat = d.type === 'CATEGORIE' ? d.categorieId! : null;
    const debut = await this.debutSlot(d.type, rang, cat);
    const fin = new Date(debut.getTime() + d.dureeJours * 86400000);
    const r = await one<any>(
      `insert into sponsoring (application_id, editeur_id, type, rang, categorie_id, duree_jours,
                               statut, debut_le, fin_le, prix_centimes, gratuit,
                               media_url, media_type, media_largeur, media_hauteur)
       values ($1,$2,$3,$4,$5,$6,'DEMANDE',$7,$8,0,true,$9,$10,$11,$12) returning *`,
      [d.applicationId, editeurId, d.type, rang, cat, d.dureeJours, debut, fin,
       d.mediaUrl, d.mediaType, d.mediaLargeur, d.mediaHauteur],
    );
    return {
      id: r!.id, statut: r!.statut, debutLe: r!.debut_le, finLe: r!.fin_le,
      dureeJours: r!.duree_jours, gratuit: true, prixCentimes: 0,
      message: 'Demande enregistrée. L’administration validera le placement.',
    };
  }

  async annulerSponsoring(compte: any, id: string) {
    const editeurId = this.editeurDe(compte);
    const r = await one<any>(
      `update sponsoring set statut = 'ANNULE', decide_le = now(), motif = 'Annulée par l’éditeur'
       where id = $1 and editeur_id = $2 and statut = 'DEMANDE' returning id`,
      [id, editeurId],
    );
    if (!r) throw new ApiError(409, 'ANNULATION_IMPOSSIBLE', 'Annulation impossible',
      'Seule une demande en attente peut être annulée.');
    return { id: r.id, statut: 'ANNULE' };
  }

}
