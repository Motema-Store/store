import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ConsoleGuard } from '../console/console.guard';
import { DevService } from './dev.service';

@Controller()
export class DevController {
  constructor(private readonly dev: DevService) {}

  /** Création de compte : publique, c'est la porte d'entrée des éditeurs. */
  @Post('dev/accounts')
  creerCompte(@Body() body: unknown) {
    return this.dev.creerCompte(body);
  }

  @Get('dev/me')
  @UseGuards(ConsoleGuard)
  moi(@Req() req: Request) {
    return this.dev.moi((req as any).compte);
  }

  @Patch('dev/me')
  @UseGuards(ConsoleGuard)
  majCompte(@Req() req: Request, @Body() body: unknown) {
    return this.dev.majCompte((req as any).compte, body);
  }

  @Get('dev/apps')
  @UseGuards(ConsoleGuard)
  apps(@Req() req: Request) {
    return this.dev.listerApps((req as any).compte);
  }

  @Post('dev/assets')
  @UseGuards(ConsoleGuard)
  asset(@Req() req: Request, @Body() body: unknown) {
    return this.dev.enregistrerAsset((req as any).compte, body);
  }

  @Post('dev/videos')
  @UseGuards(ConsoleGuard)
  video(@Req() req: Request, @Body() body: unknown) {
    return this.dev.enregistrerVideo((req as any).compte, body);
  }

  @Post('dev/apps')
  @UseGuards(ConsoleGuard)
  creerApp(@Req() req: Request, @Body() body: unknown) {
    return this.dev.creerApp((req as any).compte, body);
  }

  @Get('dev/apps/:appId')
  @UseGuards(ConsoleGuard)
  detailApp(@Req() req: Request, @Param('appId') appId: string) {
    return this.dev.detailApp((req as any).compte, appId);
  }

  @Patch('dev/apps/:appId')
  @UseGuards(ConsoleGuard)
  majApp(@Req() req: Request, @Param('appId') appId: string, @Body() body: unknown) {
    return this.dev.majApp((req as any).compte, appId, body);
  }

  @Post('dev/apps/:appId/versions')
  @UseGuards(ConsoleGuard)
  creerVersion(@Req() req: Request, @Param('appId') appId: string, @Body() body: unknown) {
    return this.dev.creerVersion((req as any).compte, appId, body);
  }

  @Delete('dev/apps/:appId/versions/:versionId')
  @UseGuards(ConsoleGuard)
  async supprimerVersion(
    @Req() req: Request, @Param('appId') appId: string, @Param('versionId') versionId: string,
  ) {
    await this.dev.supprimerVersion((req as any).compte, appId, versionId);
  }

  @Post('dev/versions/:versionId/upload-url')
  @UseGuards(ConsoleGuard)
  urlEnvoi(@Req() req: Request, @Param('versionId') versionId: string, @Body() body: unknown) {
    return this.dev.urlEnvoi((req as any).compte, versionId, body);
  }

  @Post('dev/versions/:versionId/upload-complete')
  @HttpCode(200)
  @UseGuards(ConsoleGuard)
  completer(@Req() req: Request, @Param('versionId') versionId: string, @Body() body: unknown) {
    return this.dev.completerEnvoi((req as any).compte, versionId, body);
  }

  @Post('dev/versions/:versionId/submit')
  @HttpCode(202)
  @UseGuards(ConsoleGuard)
  soumettre(@Req() req: Request, @Param('versionId') versionId: string, @Body() body: unknown) {
    return this.dev.soumettre((req as any).compte, versionId, body);
  }

  @Get('dev/submissions')
  @UseGuards(ConsoleGuard)
  soumissions(@Req() req: Request, @Query('statut') statut?: string) {
    return this.dev.listerSoumissions((req as any).compte, statut);
  }

  @Get('dev/submissions/:submissionId')
  @UseGuards(ConsoleGuard)
  detail(@Req() req: Request, @Param('submissionId') id: string) {
    return this.dev.detailSoumission((req as any).compte, id);
  }

  @Post('dev/submissions/:submissionId/messages')
  @UseGuards(ConsoleGuard)
  repondre(@Req() req: Request, @Param('submissionId') id: string, @Body() body: unknown) {
    return this.dev.repondre((req as any).compte, id, body);
  }

  @Get('dev/sponsoring/options')
  @UseGuards(ConsoleGuard)
  optionsSponsoring(@Req() req: Request) {
    return this.dev.optionsSponsoring((req as any).compte);
  }

  @Get('dev/sponsorings')
  @UseGuards(ConsoleGuard)
  mesSponsorings(@Req() req: Request) {
    return this.dev.listerSponsoring((req as any).compte);
  }

  @Post('dev/sponsorings')
  @HttpCode(201)
  @UseGuards(ConsoleGuard)
  demanderSponsoring(@Req() req: Request, @Body() body: unknown) {
    return this.dev.demanderSponsoring((req as any).compte, body);
  }

  @Delete('dev/sponsorings/:id')
  @UseGuards(ConsoleGuard)
  annulerSponsoring(@Req() req: Request, @Param('id') id: string) {
    return this.dev.annulerSponsoring((req as any).compte, id);
  }

}
