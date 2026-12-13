import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ConsoleAuthService } from './console.service';

@Controller('console')
export class ConsoleController {
  constructor(private readonly auth: ConsoleAuthService) {}

  @Post('sessions')
  @HttpCode(200)
  connexion(@Body() body: unknown) {
    return this.auth.connexion(body);
  }
}
