import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ConsoleGuard, Roles } from '../console/console.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(ConsoleGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('users')
  @Roles('SUPER_ADMIN', 'ADMIN')
  utilisateurs(@Query('q') q?: string, @Query('statut') statut?: string) {
    return this.admin.utilisateurs(q, statut);
  }

  @Post('users/:userId/suspend')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN')
  suspendreUtilisateur(@Req() req: Request, @Param('userId') id: string, @Body() body: unknown) {
    return this.admin.suspendreUtilisateur(id, body, (req as any).compte);
  }

  @Get('publishers')
  @Roles('SUPER_ADMIN', 'ADMIN')
  editeurs(@Query('statut') statut?: string) {
    return this.admin.editeurs(statut);
  }

  @Post('publishers/:publisherId/verify')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN')
  verifier(@Req() req: Request, @Param('publisherId') id: string, @Body() body: unknown) {
    return this.admin.verifierEditeur(id, body, (req as any).compte);
  }

  @Get('submissions')
  @Roles('SUPER_ADMIN', 'ADMIN', 'RESP_VALIDATION', 'TESTEUR')
  soumissions(@Query('statut') statut?: string, @Query('affecteA') affecteA?: string) {
    return this.admin.soumissions(statut, affecteA);
  }

  @Get('submissions/:submissionId')
  @Roles('SUPER_ADMIN', 'ADMIN', 'RESP_VALIDATION', 'TESTEUR')
  detail(@Param('submissionId') id: string) {
    return this.admin.detailSoumission(id);
  }

  @Get('team')
  @Roles('SUPER_ADMIN', 'ADMIN', 'RESP_VALIDATION')
  equipe() {
    return this.admin.equipe();
  }

  @Put('submissions/:submissionId/assign')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN', 'RESP_VALIDATION')
  affecter(@Req() req: Request, @Param('submissionId') id: string, @Body() body: unknown) {
    return this.admin.affecter(id, body, (req as any).compte);
  }

  @Post('submissions/:submissionId/decision')
  @Roles('SUPER_ADMIN', 'ADMIN', 'RESP_VALIDATION')
  decider(@Req() req: Request, @Param('submissionId') id: string, @Body() body: unknown) {
    return this.admin.decider(id, body, (req as any).compte);
  }

  @Get('promotions')
  @Roles('SUPER_ADMIN', 'ADMIN')
  promotions() {
    return this.admin.promotions();
  }

  @Put('apps/:appId/promotion')
  @Roles('SUPER_ADMIN', 'ADMIN')
  promouvoir(@Req() req: Request, @Param('appId') id: string, @Body() body: unknown) {
    return this.admin.promouvoir(id, body, (req as any).compte);
  }

  @Get('avis')
  @Roles('SUPER_ADMIN', 'ADMIN', 'TESTEUR')
  avis() {
    return this.admin.avis();
  }

  @Post('avis/:avisId/masquer')
  @Roles('SUPER_ADMIN', 'ADMIN')
  masquerAvis(@Req() req: Request, @Param('avisId') id: string, @Body() body: unknown) {
    return this.admin.masquerAvis(id, body, (req as any).compte);
  }

  @Get('parametres')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  parametres() {
    return this.admin.parametres();
  }

  @Post('categories')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  creerCategorie(@Req() req: Request, @Body() body: unknown) {
    return this.admin.creerCategorie(body, (req as any).compte);
  }

  @Post('sectors')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  creerSecteur(@Req() req: Request, @Body() body: unknown) {
    return this.admin.creerSecteur(body, (req as any).compte);
  }

  @Patch('categories/:id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  modifierCategorie(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.modifierCategorie(id, body, (req as any).compte);
  }

  @Delete('categories/:id')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  supprimerCategorie(@Req() req: Request, @Param('id') id: string) {
    return this.admin.supprimerCategorie(id, (req as any).compte);
  }

  @Patch('sectors/:id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  modifierSecteur(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.modifierSecteur(id, body, (req as any).compte);
  }

  @Delete('sectors/:id')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  supprimerSecteur(@Req() req: Request, @Param('id') id: string) {
    return this.admin.supprimerSecteur(id, (req as any).compte);
  }

  @Get('catalog')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  catalogue(@Query('type') type?: string) {
    return this.admin.catalogue(type);
  }

  @Post('catalog')
  @Roles('SUPER_ADMIN', 'ADMIN', 'CATALOGUE')
  creerNoeud(@Req() req: Request, @Body() body: unknown) {
    return this.admin.creerNoeud(body, (req as any).compte);
  }

  @Get('reports')
  @Roles('SUPER_ADMIN', 'ADMIN', 'MODERATEUR')
  signalements(@Query('statut') statut?: string) {
    return this.admin.signalements(statut);
  }

  @Post('reports/:reportId/resolve')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MODERATEUR')
  traiterSignalement(@Req() req: Request, @Param('reportId') id: string, @Body() body: unknown) {
    return this.admin.traiterSignalement(id, body, (req as any).compte);
  }

  @Post('apps/:appId/suspend')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MODERATEUR')
  suspendreApp(@Req() req: Request, @Param('appId') id: string, @Body() body: unknown) {
    return this.admin.suspendreApp(id, body, (req as any).compte);
  }

  @Get('stats')
  @Roles('SUPER_ADMIN', 'ADMIN', 'ANALYSTE')
  stats(@Query('periode') periode?: string) {
    return this.admin.stats(periode);
  }

  @Get('audit')
  @Roles('SUPER_ADMIN', 'ADMIN', 'ANALYSTE')
  audit(@Query('limit') limit?: string) {
    return this.admin.audit(Number(limit) || 50);
  }

  @Get('sponsorings')
  @Roles('SUPER_ADMIN', 'ADMIN')
  sponsorings(@Query('statut') statut?: string) {
    return this.admin.sponsorings(statut);
  }

  @Put('sponsorings/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  modifierSponsoring(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.modifierSponsoring(id, body, (req as any).compte);
  }


  @Post('team')
  @Roles('SUPER_ADMIN', 'ADMIN')
  ajouterAdministrateur(@Req() req: Request, @Body() body: unknown) {
    return this.admin.ajouterAdministrateur(body, (req as any).compte);
  }


  @Get('accueil/sections')
  @Roles('SUPER_ADMIN', 'ADMIN')
  sectionsAccueil() {
    return this.admin.sectionsAccueil();
  }

  @Put('accueil/sections')
  @Roles('SUPER_ADMIN', 'ADMIN')
  enregistrerSections(@Req() req: Request, @Body() body: unknown) {
    return this.admin.enregistrerSectionsAccueil(body, (req as any).compte);
  }

  @Get('editorial/:type')
  @Roles('SUPER_ADMIN', 'ADMIN')
  elementsEditoriaux(@Param('type') type: string) {
    return this.admin.elementsEditoriaux(type);
  }

  @Post('editorial/:type')
  @Roles('SUPER_ADMIN', 'ADMIN')
  creerElementEditorial(@Req() req: Request, @Param('type') type: string, @Body() body: unknown) {
    return this.admin.creerElementEditorial(type, body, (req as any).compte);
  }

  @Put('editorial/:type/:id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  majElementEditorial(@Req() req: Request, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) {
    return this.admin.majElementEditorial(type, id, body, (req as any).compte);
  }

  @Delete('editorial/:type/:id')
  @HttpCode(204)
  @Roles('SUPER_ADMIN', 'ADMIN')
  supprimerElementEditorial(@Req() req: Request, @Param('type') type: string, @Param('id') id: string) {
    return this.admin.supprimerElementEditorial(type, id, (req as any).compte);
  }

}
