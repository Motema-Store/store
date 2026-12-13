import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { ApiError } from '../common/errors';

export type AccessPayload = { sub: string; sid: string; aud: 'app' };

export function signAccess(utilisateurId: string, sessionId: string): string {
  return jwt.sign({ sub: utilisateurId, sid: sessionId, aud: 'app' }, config.jwtSecret, {
    expiresIn: config.accessTtl,
  });
}

export function verifyAccess(jeton: string): AccessPayload {
  try {
    const p = jwt.verify(jeton, config.jwtSecret) as any;
    if (p.aud !== 'app') throw new Error('audience');
    return { sub: p.sub, sid: p.sid, aud: 'app' };
  } catch (e: any) {
    if (e?.name === 'TokenExpiredError') {
      throw new ApiError(401, 'TOKEN_EXPIRED', 'Jeton expiré', 'Le jeton d’accès a expiré ; renouvelez-le.');
    }
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentification requise', 'Jeton invalide.');
  }
}

export const nouveauRefresh = () => crypto.randomBytes(32).toString('base64url');

export const hashRefresh = (jeton: string) =>
  crypto.createHash('sha256').update(jeton).digest('hex');

export const hashCode = (code: string, challengeId: string) =>
  crypto.createHmac('sha256', config.otpSecret).update(`${challengeId}:${code}`).digest('hex');

export function egalConstant(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
