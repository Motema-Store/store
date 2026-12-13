import { cookies } from 'next/headers';
import type { Profil } from './format';

export * from './format';

export const API = process.env.MOTEMA_API ?? 'http://127.0.0.1:3210/v1';
export const COOKIE = 'ms_admin';

export async function profil(): Promise<Profil | null> {
  const brut = (await cookies()).get('ms_admin_profil')?.value;
  if (!brut) return null;
  try {
    return JSON.parse(decodeURIComponent(brut));
  } catch {
    return null;
  }
}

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
  try { data = texte ? JSON.parse(texte) : null; } catch { data = null; }
  const probleme = type.includes('problem+json') ? data : null;
  return { statut: r.status, data: probleme ? null : data, probleme };
}
