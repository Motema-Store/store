import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { one, query } from '../db/pool';
import { StorageService } from '../storage/storage.service';
import { aBlocSignature, listerZip } from './zip';

export type RapportAnalyse = {
  horodatage: string;
  tailleOctets: number;
  sha256: string;
  archive: { lisible: boolean; entrees: number; erreur?: string };
  android: { manifeste: boolean; dex: boolean; bundle: boolean };
  signature: { v1: boolean; v2ouV3: boolean };
  securite: { moteur: string; verdict: 'CONFORME' | 'ANOMALIE' | 'NON_EXECUTE'; detail: string };
  erreurs: string[];
  avertissements: string[];
};

/**
 * Atelier de validation : ce qui peut être vérifié sans Java ni émulateur.
 * La vérification cryptographique de signature et l'analyse antivirus
 * demandent des outils absents de la machine ; elles sont déclarées comme
 * non exécutées, jamais simulées.
 */
@Injectable()
export class AtelierService {
  private readonly log = new Logger('Atelier');

  constructor(private readonly storage: StorageService) {}

  analyser(donnees: Buffer, attendu: 'APK' | 'AAB'): RapportAnalyse {
    const erreurs: string[] = [];
    const avertissements: string[] = [];
    const rapport: RapportAnalyse = {
      horodatage: new Date().toISOString(),
      tailleOctets: donnees.length,
      sha256: createHash('sha256').update(donnees).digest('hex'),
      archive: { lisible: false, entrees: 0 },
      android: { manifeste: false, dex: false, bundle: false },
      signature: { v1: false, v2ouV3: false },
      securite: { moteur: 'aucun', verdict: 'NON_EXECUTE', detail: 'Aucun moteur antivirus configuré sur cette instance.' },
      erreurs,
      avertissements,
    };

    let entrees: { nom: string; taille: number }[] = [];
    try {
      entrees = listerZip(donnees);
      rapport.archive = { lisible: true, entrees: entrees.length };
    } catch (e: any) {
      rapport.archive = { lisible: false, entrees: 0, erreur: e?.message ?? 'archive illisible' };
      erreurs.push('Le fichier n’est pas une archive Android lisible.');
      return rapport;
    }

    const noms = entrees.map((e) => e.nom);
    rapport.android.manifeste =
      noms.includes('AndroidManifest.xml') || noms.includes('base/manifest/AndroidManifest.xml');
    rapport.android.dex = noms.some((n) => n.endsWith('.dex'));
    rapport.android.bundle = noms.includes('BundleConfig.pb') || noms.includes('base/manifest/AndroidManifest.xml');

    rapport.signature.v1 = noms.some((n) => /^META-INF\/.*\.(RSA|DSA|EC)$/i.test(n));
    rapport.signature.v2ouV3 = aBlocSignature(donnees);

    if (attendu === 'AAB' && !rapport.android.bundle) {
      erreurs.push('Le fichier n’a pas la structure d’un AAB (BundleConfig.pb absent).');
    }
    if (attendu === 'APK' && !noms.includes('AndroidManifest.xml')) {
      erreurs.push('AndroidManifest.xml absent : ce n’est pas un APK.');
    }
    if (!rapport.android.dex && attendu === 'APK' && !rapport.android.dex) {
      erreurs.push('Aucun fichier .dex : l’application ne contient pas de code.');
    }
    if (!rapport.signature.v1 && !rapport.signature.v2ouV3) {
      erreurs.push('Aucune signature détectée (ni META-INF, ni bloc v2/v3).');
    }
    if (rapport.signature.v1 && !rapport.signature.v2ouV3) {
      avertissements.push('Signature v1 seule : Android 11 et suivants exigent v2 ou v3.');
    }
    if (!rapport.signature.v1 && rapport.signature.v2ouV3) {
      avertissements.push('Bloc v2/v3 présent, signature v1 absente : Android 6 et antérieurs refuseront le paquet.');
    }
    if (donnees.length > 512 * 1024 * 1024) {
      avertissements.push('Paquet supérieur à 512 Mo : à découper en splits.');
    }

    return rapport;
  }

  /**
   * Exécute l'analyse sur la soumission, écrit le rapport et enregistre les
   * contrôles. Le verdict de sécurité reste NON_EXECUTE tant qu'aucun moteur
   * n'est branché : il ne bloque pas la décision, il l'éclaire.
   */
  async executer(soumissionId: string) {
    const s = await one<any>(
      `select s.id, s.version_id, v.version_code, v.min_sdk, a.package_name,
              (select type from artefact where version_id = s.version_id order by cree_le limit 1) as type,
              (select url_objet from artefact where version_id = s.version_id order by cree_le limit 1) as chemin
       from soumission s join version v on v.id = s.version_id
       join application a on a.id = s.application_id
       where s.id = $1`,
      [soumissionId],
    );
    if (!s?.chemin) return null;

    let donnees: Buffer;
    try {
      donnees = await this.storage.lire(s.chemin);
    } catch {
      await query(
        `insert into controle (soumission_id, type, verdict, details) values ($1,'AUTO','ECHEC',$2)`,
        [soumissionId, JSON.stringify({ erreurs: ['paquet introuvable sur le stockage'] })],
      );
      await query(`update soumission set statut = 'CORRECTION' where id = $1`, [soumissionId]);
      return null;
    }

    const rapport = this.analyser(donnees, s.type === 'AAB' ? 'AAB' : 'APK');
    const cheminRapport = `rapports/${soumissionId}.json`;
    await this.storage.ecrire(cheminRapport, Buffer.from(JSON.stringify(rapport, null, 2)));
    const urlRapport = this.storage.urlLecture(cheminRapport, 7 * 24 * 3600);

    const verdict = rapport.erreurs.length ? 'ECHEC' : 'CONFORME';
    await query(
      `insert into controle (soumission_id, type, verdict, details, rapport_url, rapport_chemin)
       values ($1,'AUTO',$2,$3,$4,$5)`,
      [soumissionId, verdict, JSON.stringify(rapport), urlRapport, cheminRapport],
    );
    await query(
      `insert into controle (soumission_id, type, verdict, details)
       values ($1,'SECURITE',$2,$3)`,
      [soumissionId, rapport.securite.verdict === 'ANOMALIE' ? 'ANOMALIE' : 'CONFORME',
       JSON.stringify(rapport.securite)],
    );

    if (rapport.erreurs.length) {
      await query(`update soumission set statut = 'CORRECTION' where id = $1`, [soumissionId]);
      await query(
        `insert into message_soumission (soumission_id, auteur_type, corps) values ($1,'SYSTEME',$2)`,
        [soumissionId, 'Analyse du paquet en échec : ' + rapport.erreurs.join(' ')],
      );
    }
    return rapport;
  }
}
