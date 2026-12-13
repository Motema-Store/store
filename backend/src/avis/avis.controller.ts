import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { UtilisateurGuard } from '../auth/guard';
import { AvisService } from './avis.service';

@Controller()
export class AvisController {
  constructor(private readonly avis: AvisService) {}

  @Get('apps/:appId/avis')
  lister(@Param('appId') appId: string) {
    return this.avis.lister(appId);
  }

  @Post('apps/:appId/avis')
  @UseGuards(UtilisateurGuard)
  creer(@Req() req: Request, @Param('appId') appId: string, @Body() body: unknown) {
    return this.avis.creer((req as any).utilisateur.sub, appId, body);
  }
}
