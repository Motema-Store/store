import { Controller, Get, Param, Put, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { StorageService } from './storage.service';
import { query } from '../db/pool';
import { ApiError } from '../common/errors';

@Controller('storage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  /** Réception du paquet : corps binaire, taille limitée par le serveur HTTP. */
  @Put(':jeton')
  async recevoir(@Param('jeton') jeton: string, @Req() req: Request) {
    const { uploadId, chemin } = this.storage.verifier(jeton, 'u');
    const donnees = req.body as Buffer;
    if (!Buffer.isBuffer(donnees) || donnees.length === 0) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Fichier absent', 'Le corps de la requête doit être le paquet.');
    }
    const info = await this.storage.ecrire(chemin, donnees);
    await query(`update upload set statut = 'RECU', taille_octets = $2 where id = $1`, [uploadId, info.size]);
    return { recu: true, octets: info.size, uploadId };
  }

  /** Lecture locale pour la recette ; en production, le CDN sert le fichier. */
  @Get('download/:jeton')
  async telecharger(@Param('jeton') jeton: string, @Res() res: Response) {
    const { chemin } = this.storage.verifier(jeton, 'd');
    const donnees = await this.storage.lire(chemin);
    res.setHeader('content-type', 'application/octet-stream');
    res.setHeader('content-length', String(donnees.length));
    res.end(donnees);
  }
}
