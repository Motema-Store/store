import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { UtilisateurGuard } from '../auth/guard';
import { MeService } from './me.service';

@Controller('me')
@UseGuards(UtilisateurGuard)
export class MeController {
  constructor(private readonly me: MeService) {}

  private id(req: Request) {
    return (req as any).utilisateur.sub as string;
  }

  @Get()
  compte(@Req() req: Request) {
    return this.me.compteCourant(this.id(req));
  }

  @Patch()
  modifier(@Req() req: Request, @Body() body: unknown) {
    return this.me.modifier(this.id(req), body);
  }

  @Get('profile')
  lireProfil(@Req() req: Request) {
    return this.me.profil(this.id(req));
  }

  @Put('profile')
  profil(@Req() req: Request, @Body() body: unknown) {
    return this.me.remplacerProfil(this.id(req), body);
  }

  @Get('favorites')
  favoris(@Req() req: Request) {
    return this.me.favoris(this.id(req));
  }

  @Put('favorites')
  @HttpCode(204)
  poserFavori(@Req() req: Request, @Body() body: unknown) {
    return this.me.poserFavori(this.id(req), body);
  }

  @Get('downloads')
  telechargements(@Req() req: Request) {
    return this.me.telechargements(this.id(req));
  }

  @Put('preferences')
  preferences(@Req() req: Request, @Body() body: unknown) {
    return this.me.remplacerPreferences(this.id(req), body);
  }

  @Get('notifications')
  notifications(@Req() req: Request) {
    return this.me.notifications(this.id(req));
  }

  @Post('reports')
  signaler(@Req() req: Request, @Body() body: unknown) {
    return this.me.signaler(this.id(req), body);
  }

  @Get('reports/:reportId')
  suivre(@Req() req: Request, @Param('reportId') id: string) {
    return this.me.suivreSignalement(this.id(req), id);
  }
}
