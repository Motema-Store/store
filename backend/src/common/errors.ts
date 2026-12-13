export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly title: string,
    public readonly detail?: string,
    public readonly fields?: Record<string, string>,
    public readonly headers?: Record<string, string>,
  ) {
    super(title);
  }
}

export const introuvable = (quoi: string) =>
  new ApiError(404, 'NOT_FOUND', 'Ressource introuvable', `${quoi} n'existe pas ou n'est pas accessible.`);

export const nonAuthentifie = (detail = 'Jeton absent, expiré ou révoqué.') =>
  new ApiError(401, 'UNAUTHENTICATED', 'Authentification requise', detail);

export const validation = (fields: Record<string, string>) =>
  new ApiError(422, 'VALIDATION_FAILED', 'Donnée invalide', 'Un ou plusieurs champs sont refusés.', fields);

export const tropDeRequetes = (retryAfter: number, detail: string) =>
  new ApiError(429, 'RATE_LIMITED', 'Débit dépassé', detail, undefined, {
    'Retry-After': String(retryAfter),
  });
