import { Module } from '@nestjs/common';
import { PublicationService } from './publication.service';
import { PublicationScheduler } from './publication.scheduler';

@Module({
  providers: [PublicationService, PublicationScheduler],
  exports: [PublicationService, PublicationScheduler],
})
export class PublicationModule {}
