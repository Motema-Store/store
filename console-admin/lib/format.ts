export type Profil = { nom: string; role: string; email: string };

export const ROLES: Record<string, string> = {
  SUPER_ADMIN: 'Super administrateur', ADMIN: 'Administrateur',
  RESP_VALIDATION: 'Responsable de validation', TESTEUR: 'Testeur',
  MODERATEUR: 'Modérateur', CATALOGUE: 'Gestionnaire de catalogue',
  ANALYSTE: 'Analyste', EDITEUR: 'Éditeur',
};

export const MOTIFS: Record<string, string> = {
  CONFORME: 'Conforme',
  ANOMALIE_FONCTIONNELLE: 'Anomalie fonctionnelle',
  SECURITE: 'Sécurité',
  INFORMATIONS_INEXACTES: 'Informations inexactes',
  CONTENU: 'Contenu',
  DROITS: 'Droits',
};

export function libelleStatut(s: string): string {
  const table: Record<string, string> = {
    BROUILLON: 'Brouillon', SOUMISE: 'Soumise', VERIFICATION: 'Vérification',
    EN_ATTENTE: 'En attente', EN_TEST: 'En cours de test', CORRECTION: 'Correction demandée',
    APPROUVEE: 'Approuvée', PUBLIEE: 'Publiée', SUSPENDUE: 'Suspendue', REJETEE: 'Rejetée',
    ARCHIVEE: 'Archivée', EN_VALIDATION: 'En validation', RETIREE: 'Retirée',
    OUVERT: 'Ouvert', EN_EXAMEN: 'En examen', TRAITE: 'Traité', REJETE: 'Rejeté',
    VERIFIE: 'Vérifié', REFUSE: 'Refusé', NON_VERIFIE: 'Non vérifié', ACTIF: 'Actif',
  };
  return table[s] ?? s;
}

export function tonStatut(s: string): 'ok' | 'att' | 'run' | 'bad' | 'mut' {
  if (['PUBLIEE', 'APPROUVEE', 'VERIFIE', 'TRAITE', 'ACTIF', 'CONFORME'].includes(s)) return 'ok';
  if (['EN_ATTENTE', 'SOUMISE', 'OUVERT', 'EN_EXAMEN'].includes(s)) return 'att';
  if (['EN_TEST', 'VERIFICATION', 'EN_VALIDATION'].includes(s)) return 'run';
  if (['CORRECTION', 'REJETEE', 'REFUSE', 'SUSPENDUE', 'ANOMALIE', 'ECHEC'].includes(s)) return 'bad';
  return 'mut';
}

export function dateCourte(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}
