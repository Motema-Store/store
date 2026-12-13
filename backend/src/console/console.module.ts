import { Global, Module } from '@nestjs/common';
import { ConsoleAuthService } from './console.service';
import { ConsoleController } from './console.controller';
import { ConsoleGuard } from './console.guard';

@Global()
@Module({
  controllers: [ConsoleController],
  providers: [ConsoleAuthService, ConsoleGuard],
  exports: [ConsoleAuthService, ConsoleGuard],
})
export class ConsoleModule {}
