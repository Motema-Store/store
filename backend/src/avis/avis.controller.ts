import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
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

  @Patch('apps/:appId/avis/:avisId')
  @UseGuards(UtilisateurGuard)
  modifier(@Req() req: Request, @Param('appId') appId: string,
    @Param('avisId') avisId: string, @Body() body: unknown) {
    return this.avis.modifier((req as any).utilisateur.sub, appId, avisId, body);
  }

  @Delete('apps/:appId/avis/:avisId')
  @HttpCode(204)
  @UseGuards(UtilisateurGuard)
  supprimer(@Req() req: Request, @Param('appId') appId: string, @Param('avisId') avisId: string) {
    return this.avis.supprimer((req as any).utilisateur.sub, appId, avisId);
  }
}
