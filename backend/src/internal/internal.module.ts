import { Module } from '@nestjs/common';
import { InternalController } from './internal.controller';
import { PublicationModule } from '../publication/publication.module';

@Module({ imports: [PublicationModule], controllers: [InternalController] })
export class InternalModule {}
