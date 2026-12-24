import { Injectable } from '@nestjs/common';
import { one, query } from '../db/pool';
import { ApiError, introuvable, validation } from '../common/errors';

type Filtres = {
  rubrique?: 'APPLICATION' | 'JEU';
  categorie?: string;
  secteur?: string;
  tri?: 'pertinence' | 'recentes' | 'populaires';
  cursor?: string;
  limit?: number;
};

const BASE = `
  select a.id, a.nom, a.slug, a.package_name, a.rubrique, a.resume, a.icone_url,
         a.maj_le, a.description_longue, a.statut,
         c.id as cat_id, c.libelle as cat_libelle, c.rubrique as cat_rubrique, c.parent_id as cat_parent,
         (select count(*) from application a2 where a2.categorie_id = c.id and a2.statut = 'PUBLIEE') as cat_n,
         e.id as ed_id, e.nom_public as ed_nom,
         (e.statut_verification = 'VERIFIE') as ed_verifie,
         v.version_name, v.version_code, v.taille_octets, v.min_sdk,
         a.hashtags, a.public_cible, a.video_url, a.politique_confidentialite,
         a.banniere_url, a.promotion_rang, a.ram_min_mo, a.type_ecran, a.video_url_tablette,
         (select count(*) from telechargement t join version vv on vv.id = t.version_id
           where vv.application_id = a.id) as installations,
         (select round(avg(note)::numeric, 1) from avis av
           where av.application_id = a.id and av.parent_id is null and not av.masque) as avis_note,
         (select count(*) from avis av
           where av.application_id = a.id and av.parent_id is null and not av.masque) as avis_nombre
  from application a
  join categorie c on c.id = a.categorie_id
  join editeur e on e.id = a.editeur_id
  join lateral (
    select version_name, version_code, taille_octets, min_sdk
    from version where application_id = a.id and statut = 'PUBLIEE'
    order by version_code desc limit 1
  ) v on true
`;

@Injectable()
export class CatalogService {
  private resume(r: any) {
    return {
      id: r.id,
      nom: r.nom,
      slug: r.slug,
      packageName: r.package_name,
      rubrique: r.rubrique,
      categorie: {
        id: r.cat_id,
        libelle: r.cat_libelle,
        rubrique: r.cat_rubrique,
        parentId: r.cat_parent,
        nombreApplications: Number(r.cat_n),
      },
      editeur: { id: r.ed_id, nomPublic: r.ed_nom, verifie: r.ed_verifie },
      resume: r.resume,
      iconeUrl: r.icone_url,
      banniereUrl: r.banniere_url ?? null,
      ramMinMo: r.ram_min_mo === null ? null : Number(r.ram_min_mo),
      typeEcran: r.type_ecran ?? 'TOUS',
      versionNom: r.version_name,
      versionCode: Number(r.version_code ?? 0),
      tailleOctets: Number(r.taille_octets ?? 0),
      misAJourLe: r.maj_le,
      note: Number(r.avis_note ?? 0),
      nombreAvis: Number(r.avis_nombre ?? 0),
      tags: r.hashtags ?? [],
    };
  }

  private decoderCurseur(cursor?: string) {
    if (!cursor) return null;
    try {
      const o = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (!o.m || !o.i) throw new Error();
      return { m: o.m as string, i: o.i as string };
    } catch {
      throw validation({ cursor: 'Curseur invalide.' });
    }
  }

  private encoderCurseur(m: Date | string, id: string) {
    return Buffer.from(JSON.stringify({ m, i: id })).toString('base64url');
  }

  private async selection(where: string[], args: any[], ordre: string, limite: number, curseur: any) {
    const params = [...args];
    const clauses = [...where];
    if (curseur) {
      params.push(curseur.m, curseur.i);
      clauses.push(`(a.maj_le, a.id) < ($${params.length - 1}::timestamptz, $${params.length}::uuid)`);
    }
    params.push(limite + 1);
    const sql = `${BASE} where ${clauses.join(' and ')} order by ${ordre} limit $${params.length}`;
    const lignes = await query(sql, params);
    const page = lignes.slice(0, limite);
    const suivante = lignes.length > limite;
    return {
      data: page.map((r) => this.resume(r)),
      page: {
        hasMore: suivante,
        nextCursor: suivante ? this.encoderCurseur(page[page.length - 1].maj_le, page[page.length - 1].id) : null,
        total: null,
      },
    };
  }

  async lister(f: Filtres) {
    const limite = Math.min(Math.max(Number(f.limit ?? 20) || 20, 1), 100);
    if (f.limit !== undefined && (Number.isNaN(Number(f.limit)) || Number(f.limit) < 1 || Number(f.limit) > 100)) {
      throw validation({ limit: 'Entre 1 et 100.' });
    }
    const where = [`a.statut = 'PUBLIEE'`];
    const args: any[] = [];
    if (f.rubrique) {
      if (!['APPLICATION', 'JEU'].includes(f.rubrique)) throw validation({ rubrique: 'APPLICATION ou JEU.' });
      args.push(f.rubrique);
      where.push(`a.rubrique = $${args.length}`);
    }
    if (f.categorie) {
      args.push(f.categorie);
      where.push(`c.id = $${args.length}`);
    }
    const ordre =
      f.tri === 'recentes' ? 'a.maj_le desc, a.id desc' : 'a.maj_le desc, a.id desc';
    return this.selection(where, args, ordre, limite, this.decoderCurseur(f.cursor));
  }

  async fiche(slug: string) {
    const r = await one(`${BASE} where a.slug = $1 and a.statut in ('PUBLIEE', 'SUSPENDUE')`, [slug]);
    if (!r) throw introuvable('Cette application');
    if (r.statut === 'SUSPENDUE') {
      throw new ApiError(410, 'APP_SUSPENDED', 'Application retirée', 'Cette application a été retirée du catalogue.');
    }
    const [captures, permissions, secteurs, similaires] = await Promise.all([
      query(`select url, format from capture where application_id = $1 order by ordre`, [r.id]),
      query(`select nom, libelle, usage from permission_app where application_id = $1 order by nom`, [r.id]),
      query(`select s.id, s.libelle from application_secteur asx join secteur s on s.id = asx.secteur_id
             where asx.application_id = $1 order by s.ordre`, [r.id]),
      query(`${BASE} where a.statut = 'PUBLIEE' and a.id <> $1 and a.rubrique = $2
             order by (select count(*) from jsonb_array_elements_text(a.hashtags) t
                       where t in (select jsonb_array_elements_text(a2.hashtags)
                                   from application a2 where a2.id = $1)) desc,
                      (a.categorie_id = $3) desc, a.maj_le desc, a.id desc limit 6`,
            [r.id, r.rubrique, r.cat_id]),
    ]);
    return {
      ...this.resume(r),
      descriptionLongue: r.description_longue,
      captures: captures.filter((x: any) => x.format !== 'TABLET').map((x: any) => x.url),
      capturesTablette: captures.filter((x: any) => x.format === 'TABLET').map((x: any) => x.url),
      videoUrlTablette: r.video_url_tablette ?? null,
      similaires: similaires.map((x: any) => this.resume(x)),
      videoUrl: r.video_url ?? null,
      hashtags: r.hashtags ?? [],
      secteurs: secteurs.map((x: any) => ({ id: x.id, libelle: x.libelle })),
      publicCible: r.public_cible ?? null,
      versionMinAndroid: r.min_sdk ? String(r.min_sdk) : null,
      abis: [],
      langues: ['fr'],
      permissions: permissions.map((p: any) => ({ nom: p.nom, libelle: p.libelle, usage: p.usage })),
      politiqueConfidentialite: r.politique_confidentialite ?? null,
      installations: Number(r.installations ?? 0),
      note: Number(r.avis_note ?? 0),
      nombreAvis: Number(r.avis_nombre ?? 0),
      statut: r.statut,
    };
  }

  async accueil(secteur?: string) {
    const pubsActives = await query(
      `${BASE} where a.statut = 'PUBLIEE'
         and exists (select 1 from sponsoring sp where sp.application_id = a.id
           and sp.type = 'CARROUSEL' and sp.statut in ('APPROUVE','ACTIF')
           and sp.debut_le <= now() and sp.fin_le > now())
       order by (select min(sp.rang) from sponsoring sp where sp.application_id = a.id
           and sp.type = 'CARROUSEL' and sp.statut in ('APPROUVE','ACTIF')
           and sp.debut_le <= now() and sp.fin_le > now()) asc limit 10`,
    );
    const pubsLegacy = await query(
      `${BASE} where a.statut = 'PUBLIEE'
         and a.promotion_rang is not null
         and (a.promotion_jusqu is null or a.promotion_jusqu > now())
       order by a.promotion_rang asc, a.maj_le desc limit 10`,
    );
    const pubs = pubsActives.length > 0 ? pubsActives : pubsLegacy;
    const medias = pubsActives.length > 0 ? await query(
      `select distinct on (application_id) application_id, media_url, media_type
         from sponsoring where type = 'CARROUSEL' and statut in ('APPROUVE','ACTIF')
           and debut_le <= now() and fin_le > now() and media_url is not null
         order by application_id, rang asc`,
    ) : [];
    const mediaParApp = new Map(medias.map((m: any) => [m.application_id, m]));
    const promotions = pubs.map((r) => ({
      ...this.resume(r), promotionRang: Number(r.promotion_rang),
      mediaUrl: mediaParApp.get(r.id)?.media_url ?? null,
      mediaType: mediaParApp.get(r.id)?.media_type ?? null,
    }));
    const parColonne = Math.ceil(promotions.length / 2);
    const colonnes = [promotions.slice(0, parColonne), promotions.slice(parColonne)]
      .filter((c) => c.length > 0);

    const nouveautes = await this.selection([`a.statut = 'PUBLIEE'`], [], 'a.maj_le desc, a.id desc', 6, null);
    const jeux = await this.selection(
      [`a.statut = 'PUBLIEE'`, `a.rubrique = 'JEU'`], [], 'a.maj_le desc, a.id desc', 6, null,
    );
    const populaires = await query(
      `${BASE} where a.statut = 'PUBLIEE'
       order by (select count(*) from telechargement t join version vv on vv.id = t.version_id
                 where vv.application_id = a.id) desc, a.maj_le desc limit 6`,
    );
    const selection = await query(
      `${BASE} where a.statut = 'PUBLIEE'
       order by (select round(avg(note)::numeric, 1) from avis av
                 where av.application_id = a.id and av.parent_id is null and not av.masque) desc nulls last,
                installations desc, a.maj_le desc limit 6`,
    );
    const coupsCoeur = await query(
      `${BASE} where a.statut = 'PUBLIEE'
       order by (select count(*) from favori f where f.application_id = a.id) desc,
                installations desc, a.maj_le desc limit 6`,
    );

    const sections: any[] = [
      { titre: 'Applications', type: 'EDITORIAL', explication: 'Sélection Motema',
        elements: selection.map((r) => this.resume(r)) },
      { titre: 'Coups de cœur', type: 'COUP_DE_COEUR', explication: 'Les plus ajoutés aux favoris',
        elements: coupsCoeur.map((r) => this.resume(r)) },
      { titre: 'Jeux', type: 'CATEGORIE' as const, explication: 'À jouer maintenant', elements: jeux.data },
      { titre: 'Nouveautés', type: 'NOUVEAU' as const, explication: null, elements: nouveautes.data },
      { titre: 'Populaires cette semaine', type: 'POPULAIRE' as const, explication: null,
        elements: populaires.map((r) => this.resume(r)) },
    ];

    // Une publicité glissée par catégorie : on prend la première promotion disponible
    // qui n'a pas encore été placée dans les colonnes du haut.
    const cats = await query(
      `select c.id, c.libelle, count(a.id)::int as n
         from categorie c join application a on a.categorie_id = c.id
        where c.rubrique = 'APPLICATION' and a.statut = 'PUBLIEE'
        group by c.id, c.libelle having count(a.id) > 0
        order by c.libelle asc limit 4`,
    );
    for (const c of cats) {
      const deja = promotions.map((p) => p.id);
      const pubCat = await one(
        `${BASE} where a.statut = 'PUBLIEE' and a.categorie_id = $1
           and exists (select 1 from sponsoring sp where sp.application_id = a.id
             and sp.type = 'CATEGORIE' and sp.categorie_id = $1
             and sp.statut in ('APPROUVE','ACTIF') and sp.debut_le <= now() and sp.fin_le > now())
         limit 1`,
        [c.id],
      );
      if (!pubCat) continue;
      const elements = await query(
        `${BASE} where a.statut = 'PUBLIEE' and a.categorie_id = $1 order by a.maj_le desc limit 6`,
        [c.id],
      );
      const pubResume = this.resume(pubCat);
      sections.push({
        titre: c.libelle, type: 'CATEGORIE', explication: null,
        elements: elements.map((r) => this.resume(r)),
        publicite: pubResume,
      });
    }
    return { promotions, colonnes, sections };
  }

  async rechercher(q: string, f: { rubrique?: string; secteur?: string; cursor?: string; limit?: string }) {
    const terme = (q ?? '').trim();
    if (terme.length < 1 || terme.length > 80) {
      throw validation({ q: 'Entre 1 et 80 caractères.' });
    }
    const limite = Math.min(Math.max(Number(f.limit ?? 20) || 20, 1), 100);
    const where = [
      `a.statut = 'PUBLIEE'`,
      `(a.nom ilike $1 or a.slug ilike $1 or coalesce(a.resume,'') ilike $1 or e.nom_public ilike $1
        or exists (select 1 from jsonb_array_elements_text(a.hashtags) h where h ilike $1))`,
    ];
    if (f.rubrique) {
      if (!['APPLICATION', 'JEU'].includes(f.rubrique)) throw validation({ rubrique: 'APPLICATION ou JEU.' });
      where.push(`a.rubrique = '${f.rubrique === 'JEU' ? 'JEU' : 'APPLICATION'}'`);
    }
    const exact = await this.selection(
      where, [`%${terme}%`],
      `(case when a.nom ilike $1 then 4 else 0 end
        + case when exists (select 1 from jsonb_array_elements_text(a.hashtags) h where h ilike $1) then 2 else 0 end
        + case when coalesce(a.resume,'') ilike $1 then 1 else 0 end) desc,
       (a.nom = '${terme.replace(/'/g, "''")}') desc, a.maj_le desc, a.id desc`,
      limite, this.decoderCurseur(f.cursor),
    );
    if (exact.data.length > 0) return exact;

    // Aucun résultat littéral : on tente les trigrammes (fautes de frappe).
    const flou = [`a.statut = 'PUBLIEE'`,
      `(similarity(a.nom, $1) > 0.2 or similarity(coalesce(a.resume, ''), $1) > 0.15
        or similarity(e.nom_public, $1) > 0.2 or a.nom % $1
        or exists (select 1 from jsonb_array_elements_text(a.hashtags) h where similarity(h, $1) > 0.3))`];
    if (f.rubrique) {
      if (!['APPLICATION', 'JEU'].includes(f.rubrique)) throw validation({ rubrique: 'APPLICATION ou JEU.' });
      flou.push(`a.rubrique = '${f.rubrique === 'JEU' ? 'JEU' : 'APPLICATION'}'`);
    }
    return this.selection(
      flou, [terme],
      `greatest(similarity(a.nom, $1), similarity(coalesce(a.resume, ''), $1),
                similarity(e.nom_public, $1)) desc, a.maj_le desc`,
      limite, null,
    );
  }

  async versions(appId: string) {
    const app = await one(`select id from application where id = $1 and statut = 'PUBLIEE'`, [appId]);
    if (!app) throw introuvable('Cette application');
    const rows = await query(
      `select id, version_name, version_code, min_sdk, taille_octets, publiee_le, notes, statut
       from version where application_id = $1 and statut = 'PUBLIEE' order by version_code desc`,
      [appId],
    );
    return {
      data: rows.map((v: any) => ({
        id: v.id, versionNom: v.version_name, versionCode: v.version_code, minSdk: v.min_sdk,
        tailleOctets: Number(v.taille_octets ?? 0), publieeLe: v.publiee_le, notes: v.notes, statut: v.statut,
      })),
    };
  }

  async editeur(id: string) {
    const e = await one<any>(`select * from editeur where id = $1`, [id]);
    if (!e) throw introuvable('Cet éditeur');
    const apps = await query(`${BASE} where a.editeur_id = $1 and a.statut = 'PUBLIEE' order by a.maj_le desc`, [id]);
    return {
      id: e.id, nomPublic: e.nom_public, verifie: e.statut_verification === 'VERIFIE',
      description: e.description, siteInternet: e.site_internet, logoUrl: e.logo_url,
      applications: apps.map((a) => this.resume(a)),
    };
  }

  async categories(rubrique?: string) {
    const rows = await query(
      `select c.id, c.libelle, c.rubrique, c.parent_id,
              (select count(*) from application a where a.categorie_id = c.id and a.statut='PUBLIEE') as n
       from categorie c
       ${rubrique ? 'where c.rubrique = $1' : ''}
       order by c.ordre, c.libelle`,
      rubrique ? [rubrique] : [],
    );
    return {
      data: rows.map((r) => ({
        id: r.id, libelle: r.libelle, rubrique: r.rubrique,
        parentId: r.parent_id, nombreApplications: Number(r.n),
      })),
    };
  }

  async secteurs() {
    const rows = await query(`select id, libelle from secteur where actif order by ordre, libelle`);
    return { data: rows.map((r) => ({ id: r.id, libelle: r.libelle })) };
  }
}
