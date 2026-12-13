import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { one, query } from '../db/pool';
import { ApiError, introuvable } from '../common/errors';
import { parse } from '../common/zod';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class DownloadService {
  constructor(private readonly storage: StorageService) {}

  async billet(appId: string, versionId: string, abi?: string) {
    const v = await one<any>(
      `select v.*, a.statut as app_statut, a.nom, a.slug
       from version v join application a on a.id = v.application_id
       where v.id = $1 and a.id = $2`,
      [versionId, appId],
    );
    if (!v) throw introuvable('Cette version');
    if (v.statut !== 'PUBLIEE') {
      throw new ApiError(410, 'APP_SUSPENDED', 'Version retirée', 'Cette version n’est plus servie.');
    }
    if (v.app_statut === 'SUSPENDUE') {
      throw new ApiError(410, 'APP_SUSPENDED', 'Application retirée', 'Cette application a été retirée du catalogue.');
    }
    const artefacts = await query(`select * from artefact where version_id = $1 order by cree_le`, [versionId]);
    if (!artefacts.length) throw introuvable('Aucun paquet');

    return {
      versionId,
      empreinteCertificat: v.empreinte_certificat ?? 'non-verifie',
      empreinteSha256: artefacts[0].sha256,
      paquets: artefacts.map((a: any) => ({
        nom: a.type === 'AAB' ? 'base.apk (splits générés)' : 'base.apk',
        url: this.storage.urlLecture(a.url_objet, 900),
        tailleOctets: Number(a.taille_octets),
        sha256: a.sha256,
      })),
      expireLe: new Date(Date.now() + 900_000).toISOString(),
    };
  }

  async majDisponibles(appId: string, versions: string) {
    const couples = (versions ?? '').split(',').map((c) => c.trim()).filter(Boolean);
    const data: any[] = [];
    for (const couple of couples) {
      const [pkg, code] = couple.split(':');
      const v = await one<any>(
        `select v.*, a.id as app_id from version v join application a on a.id = v.application_id
         where a.id = $1 and a.package_name = $2 and v.statut = 'PUBLIEE'
         order by v.version_code desc limit 1`,
        [appId, pkg],
      );
      if (v && Number(code) < v.version_code) {
        data.push({
          applicationId: v.app_id, versionInstallee: Number(code),
          versionDisponible: v.version_code, tailleOctets: Number(v.taille_octets ?? 0),
          obligatoire: false,
        });
      }
    }
    return { data };
  }

  async enregistrer(utilisateurId: string | null, brut: unknown) {
    const d = parse(
      z.object({ versionId: z.string().uuid(), appareilId: z.string().uuid(), octets: z.number().int().min(0) }),
      brut,
    );
    const v = await one(`select 1 from version where id = $1 and statut = 'PUBLIEE'`, [d.versionId]);
    if (!v) throw introuvable('Cette version');

    const deja = await one(
      `select 1 from telechargement
       where version_id = $1 and appareil_id = $2 and horodatage > now() - interval '24 hours'`,
      [d.versionId, d.appareilId],
    );
    const t = await one<any>(
      `insert into telechargement (utilisateur_id, appareil_id, version_id, octets)
       values ($1,$2,$3,$4) returning id`,
      [utilisateurId, d.appareilId, d.versionId, d.octets],
    );
    return { telechargementId: t!.id, compte: !deja };
  }
}
