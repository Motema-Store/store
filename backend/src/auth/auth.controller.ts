import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { UtilisateurGuard } from './guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('otp/request')
  @HttpCode(202)
  demander(@Body() body: unknown) {
    return this.auth.demanderCode(body);
  }

  @Post('otp/verify')
  @HttpCode(200)
  verifier(@Body() body: unknown) {
    return this.auth.verifierCode(body);
  }

  @Post('refresh')
  @HttpCode(200)
  renouveler(@Body() body: unknown) {
    return this.auth.renouveler(body);
  }

  @Post('device')
  @HttpCode(201)
  @UseGuards(UtilisateurGuard)
  async appareil(@Req() req: Request, @Body() body: any) {
    const u = (req as any).utilisateur as { sub: string };
    const a = body?.appareil ?? {};
    const id = await this.auth.enregistrerAppareil(u.sub, a);
    return { appareilId: id };
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(UtilisateurGuard)
  async fermer(@Req() req: Request) {
    const u = (req as any).utilisateur as { sid: string };
    await this.auth.fermer(u.sid);
  }
}
