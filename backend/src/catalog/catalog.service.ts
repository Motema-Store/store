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

  async accueil(secteur?: string, rubrique: 'APPLICATION' | 'JEU' = 'APPLICATION') {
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

    // --- Sections de la page d'accueil -------------------------------------
    // Chaque section est autonome : le client la masque si elle est vide.
    const remonter = (rows: any[]) => rows.map((r) => this.resume(r));

    const populaires = await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
       order by installations desc, a.maj_le desc limit 12`,
    );
    const recommandees = await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
       order by (select round(avg(note)::numeric, 1) from avis av
                 where av.application_id = a.id and av.parent_id is null and not av.masque) desc nulls last,
                installations desc, a.maj_le desc limit 12`,
    );
    const tendances = await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
       order by (select count(*) from telechargement t join version vv on vv.id = t.version_id
                 where vv.application_id = a.id and t.horodatage > now() - interval '7 days') desc,
                a.maj_le desc limit 12`,
    );
    const tendancesActives = tendances.filter(
      (r: any) => Number(r.installations ?? 0) > 0,
    );
    // Tendances : uniquement ce qui a réellement bougé ces sept derniers jours.
    const tendancesSept = tendancesActives.length > 0 ? await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
         and exists (select 1 from telechargement t join version vv on vv.id = t.version_id
           where vv.application_id = a.id and t.horodatage > now() - interval '7 days')
       order by (select count(*) from telechargement t join version vv on vv.id = t.version_id
                 where vv.application_id = a.id and t.horodatage > now() - interval '7 days') desc,
                a.maj_le desc limit 12`,
    ) : [];

    const productivite = await one<{ id: string }>(
      `select id from categorie where libelle = 'Productivité' and rubrique = 'APPLICATION' limit 1`,
    );
    const appsProductivite = productivite ? await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.categorie_id = $1
       order by installations desc, a.maj_le desc limit 12`,
      [productivite.id],
    ) : [];

    const nouveautes = await query(
      `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
       order by a.maj_le desc, a.id desc limit 12`,
    );

    // Sélections éditoriales : pilotées depuis l'administration.
    const selections = await query(
      `select s.id, s.libelle,
              (select count(*) from selection_application sa where sa.selection_id = s.id) as n
         from selection s where s.actif order by s.ordre, s.libelle`,
    );
    const sections: any[] = [];

    if (recommandees.length > 0) {
      sections.push({ titre: 'Recommandé pour vous', type: 'RECOMMANDE', explication: null,
        elements: remonter(recommandees) });
    }
    if (appsProductivite.length > 0) {
      sections.push({ titre: 'Productivité', type: 'CATEGORIE', explication: null,
        elements: remonter(appsProductivite) });
    }
    if (populaires.length > 0) {
      sections.push({ titre: 'Applications populaires', type: 'POPULAIRE', explication: null,
        elements: remonter(populaires) });
      sections.push({
        titre: 'Meilleurs classements', type: 'CLASSEMENT', explication: null,
        elements: remonter(populaires).slice(0, 10).map((a: any, i: number) => ({ ...a, rang: i + 1 })),
      });
    }
    if (tendancesSept.length > 0) {
      sections.push({ titre: 'Tendances du moment', type: 'TENDANCE', explication: null,
        elements: remonter(tendancesSept) });
    }
    for (const sel of selections) {
      const apps = await query(
        `${BASE} where a.statut = 'PUBLIEE'
           and a.id in (select application_id from selection_application where selection_id = $1)
         order by (select ordre from selection_application where selection_id = $1
                   and application_id = a.id) asc limit 12`,
        [sel.id],
      );
      if (apps.length === 0) continue;
      sections.push({ titre: sel.libelle, type: 'EDITORIAL', explication: 'Sélection Motema',
        elements: remonter(apps) });
    }
    if (promotions.length > 0) {
      sections.push({ titre: 'Sponsorisé · Recommandations', type: 'SPONSORISE',
        explication: null, elements: promotions });
    }
    const categories = await query(
      `select c.id, c.libelle, c.rubrique, c.ordre,
              count(a.id) filter (where a.statut = 'PUBLIEE')::int as nombre_applications
         from categorie c left join application a on a.categorie_id = c.id
        where c.rubrique = $1
        group by c.id, c.libelle, c.rubrique, c.ordre
       having count(a.id) filter (where a.statut = 'PUBLIEE') > 0
        order by c.ordre, c.libelle`,
      [rubrique],
    );
    const categoriesGarnies = await query(
      `select c.id, c.libelle, count(a.id)::int as n
         from categorie c join application a on a.categorie_id = c.id
        where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION'
        group by c.id, c.libelle having count(a.id) >= 3
        order by count(a.id) desc, c.libelle limit 4`,
    );
    for (const c of categoriesGarnies) {
      if (c.libelle === 'Productivité') continue; // déjà servie plus haut
      const appsCategorie = await query(
        `${BASE} where a.statut = 'PUBLIEE' and a.rubrique = 'APPLICATION' and a.categorie_id = $1
         order by installations desc, a.maj_le desc limit 12`,
        [c.id],
      );
      if (appsCategorie.length === 0) continue;
      sections.push({ titre: c.libelle, type: 'CATEGORIE', explication: null,
        elements: remonter(appsCategorie) });
    }
    if (categories.length > 0) {
      sections.push({
        titre: "Catégories d'applications", type: 'CATEGORIES', explication: null,
        elements: categories.map((c: any) => ({
          id: c.id, libelle: c.libelle, rubrique: c.rubrique,
          nombreApplications: Number(c.nombre_applications),
        })),
      });
    }
    if (nouveautes.length > 0) {
      sections.push({ titre: 'Nouveautés', type: 'NOUVEAU', explication: null,
        elements: remonter(nouveautes) });
    }

    // Événements et offres : seuls les actifs dans leur fenêtre de dates.
    const avecApp = async (lignes: any[]) => {
      const resultat: any[] = [];
      for (const r of lignes) {
        let application: any = null;
        if (r.application_id) {
          const a = await one(`${BASE} where a.id = $1 and a.statut = 'PUBLIEE'`, [r.application_id]);
          if (a) application = this.resume(a);
        }
        resultat.push({
          id: r.id, titre: r.titre, description: r.description,
          debutLe: r.debut_le, finLe: r.fin_le, mediaUrl: r.media_url,
          reduction: r.reduction ?? null, application,
        });
      }
      return resultat;
    };
    const evenements = (await avecApp(await query(
      `select id, titre, description, application_id, media_url, debut_le, fin_le
         from evenement where actif and debut_le <= now() and fin_le > now()
        order by fin_le asc limit 12`,
    ))).filter((e: any) => !e.application || e.application.rubrique === rubrique);
    if (evenements.length > 0) {
      sections.push({ titre: 'Événements en cours', type: 'EVENEMENT', explication: null,
        elements: evenements });
    }
    const offres = (await avecApp(await query(
      `select id, titre, description, application_id, media_url, reduction, debut_le, fin_le
         from offre where actif and debut_le <= now() and fin_le > now()
        order by fin_le asc limit 12`,
    ))).filter((e: any) => !e.application || e.application.rubrique === rubrique);
    if (offres.length > 0) {
      sections.push({ titre: 'Offres pour vous', type: 'OFFRE', explication: null,
        elements: offres });
    }

    // Ordre et visibilité des sections : réglés depuis l'administration.
    const reglages = await query(`select titre, ordre, visible from section_accueil`);
    const parTitre = new Map(reglages.map((r: any) => [r.titre, r]));
    const rang = (t: string) => parTitre.get(t)?.ordre ?? 100;
    const sectionsOrdonnees = sections
      .filter((x: any) => parTitre.get(x.titre)?.visible !== false)
      .map((x: any, i: number) => ({ x, ordre: rang(x.titre), i }))
      .sort((a: any, b: any) => a.ordre - b.ordre || a.i - b.i)
      .map((e: any) => e.x);

    return { promotions, colonnes, sections: sectionsOrdonnees, categories: categories.map((c: any) => ({
      id: c.id, libelle: c.libelle, rubrique: c.rubrique,
      nombreApplications: Number(c.nombre_applications),
    })) };
  }

  /// Dernière version publiée d'un paquet : sert à la mise à jour de
  /// l'application elle-même (contrôle OTA au démarrage).
  async versionMobile(paquet: string) {
    if (!paquet) throw validation({ paquet: 'Nom de paquet requis.' });
    const a = await one<any>(
      `select a.id, a.nom, a.slug, v.id as version_id, v.version_name, v.version_code,
              v.notes, v.taille_octets
         from application a
         join lateral (
           select * from version where application_id = a.id and statut = 'PUBLIEE'
           order by version_code desc limit 1
         ) v on true
        where a.package_name = $1 and a.statut = 'PUBLIEE' limit 1`,
      [paquet],
    );
    if (!a) return { disponible: false };
    return {
      disponible: true,
      applicationId: a.id,
      nom: a.nom,
      slug: a.slug,
      versionId: a.version_id,
      versionNom: a.version_name,
      versionCode: Number(a.version_code),
      tailleOctets: Number(a.taille_octets ?? 0),
      notes: a.notes ?? null,
    };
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
