import { cookies } from 'next/headers';

export const API = process.env.MOTEMA_API ?? 'http://127.0.0.1:3210/v1';
export const COOKIE = 'ms_session';

export type Reponse<T> = { statut: number; data: T | null; probleme: any | null };

export async function apiServeur<T>(chemin: string, init?: RequestInit): Promise<Reponse<T>> {
  const jeton = (await cookies()).get(COOKIE)?.value;
  const r = await fetch(`${API}${chemin}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  const texte = await r.text();
  const type = r.headers.get('content-type') ?? '';
  let data: any = null;
  try {
    data = texte ? JSON.parse(texte) : null;
  } catch {
    data = null;
  }
  const probleme = type.includes('problem+json') ? data : null;
  return { statut: r.status, data: probleme ? null : data, probleme };
}

export function libelleStatut(statut: string): string {
  const table: Record<string, string> = {
    BROUILLON: 'Brouillon',
    SOUMISE: 'Soumise',
    VERIFICATION: 'Vérification',
    EN_ATTENTE: 'En attente',
    EN_TEST: 'En cours de test',
    CORRECTION: 'Correction demandée',
    APPROUVEE: 'Approuvée',
    PUBLIEE: 'Publiée',
    SUSPENDUE: 'Suspendue',
    REJETEE: 'Rejetée',
    ARCHIVEE: 'Archivée',
    EN_VALIDATION: 'En validation',
    RETIREE: 'Retirée',
  };
  return table[statut] ?? statut;
}

export function tonStatut(statut: string): 'ok' | 'att' | 'run' | 'bad' | 'mut' {
  if (['PUBLIEE', 'APPROUVEE'].includes(statut)) return 'ok';
  if (['EN_ATTENTE', 'SOUMISE'].includes(statut)) return 'att';
  if (['EN_TEST', 'VERIFICATION', 'EN_VALIDATION'].includes(statut)) return 'run';
  if (['CORRECTION', 'REJETEE', 'SUSPENDUE'].includes(statut)) return 'bad';
  return 'mut';
}

export function dateCourte(v: string | null | undefined): string {
  if (!v) return '—';
  return new Date(v).toLocaleString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export type Application = {
  id: string; nom: string; slug: string; packageName: string; rubrique: string;
  statut: string; resume: string | null; versionNom: string | null;
  misAJourLe: string; installations30j: number;
  derniereSoumission: { id: string; reference: string; statut: string; soumiseLe: string } | null;
};

export type Soumission = {
  id: string; reference: string; statut: string; soumiseLe: string; decideeLe: string | null;
  applicationId?: string; versionId?: string; versionNom?: string;
};
