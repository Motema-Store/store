import { Module } from '@nestjs/common';
import { DevController } from './dev.controller';
import { DevService } from './dev.service';
import { AtelierModule } from '../atelier/atelier.module';

@Module({ imports: [AtelierModule], controllers: [DevController], providers: [DevService] })
export class DevModule {}
