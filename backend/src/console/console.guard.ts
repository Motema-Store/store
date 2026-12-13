import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { ApiError } from '../common/errors';

export const ROLES = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles);

@Injectable()
export class ConsoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const entete: string = req.headers.authorization ?? '';
    if (!entete.startsWith('Bearer ')) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentification requise', 'Jeton de console absent.');
    }
    let payload: any;
    try {
      payload = jwt.verify(entete.slice(7), config.jwtSecret);
    } catch {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentification requise', 'Jeton de console invalide ou expiré.');
    }
    if (payload.aud !== 'console') {
      throw new ApiError(403, 'FORBIDDEN', 'Jeton refusé', 'Ce jeton n’est pas un jeton de console.');
    }
    req.compte = { id: payload.sub, role: payload.role, editeurId: payload.editeur ?? null, nom: payload.nom };

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (roles?.length && !roles.includes(payload.role)) {
      throw new ApiError(403, 'FORBIDDEN', 'Rôle insuffisant', 'Votre rôle ne permet pas cette action.');
    }
    return true;
  }
}
