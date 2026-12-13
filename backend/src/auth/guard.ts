import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { nonAuthentifie } from '../common/errors';
import { verifyAccess } from './tokens';

@Injectable()
export class UtilisateurGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const entete: string = req.headers.authorization ?? '';
    if (!entete.startsWith('Bearer ')) throw nonAuthentifie('En-tête Authorization absent.');
    const payload = verifyAccess(entete.slice(7));
    req.utilisateur = payload;
    return true;
  }
}
