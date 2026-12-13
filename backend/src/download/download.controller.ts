import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { UtilisateurGuard } from '../auth/guard';
import { DownloadService } from './download.service';

@Controller()
export class DownloadController {
  constructor(private readonly downloads: DownloadService) {}

  @Get('apps/:appId/versions/:versionId/artifact')
  billet(
    @Param('appId') appId: string,
    @Param('versionId') versionId: string,
    @Query('abi') abi?: string,
  ) {
    return this.downloads.billet(appId, versionId, abi);
  }

  @Get('apps/:appId/updates')
  @UseGuards(UtilisateurGuard)
  maj(@Param('appId') appId: string, @Query('versions') versions = '') {
    return this.downloads.majDisponibles(appId, versions);
  }

  @Post('downloads')
  @UseGuards(UtilisateurGuard)
  enregistrer(@Req() req: Request, @Body() body: unknown) {
    return this.downloads.enregistrer((req as any).utilisateur.sub, body);
  }
}
