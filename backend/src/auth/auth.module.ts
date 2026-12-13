import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UtilisateurGuard } from './guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, UtilisateurGuard],
  exports: [UtilisateurGuard],
})
export class AuthModule {}
