import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { HealthController } from './health.controller';
import { SmsModule } from './sms/sms.module';
import { StorageModule } from './storage/storage.module';
import { ConsoleModule } from './console/console.module';
import { DevModule } from './dev/dev.module';
import { AdminModule } from './admin/admin.module';
import { InternalModule } from './internal/internal.module';
import { MeModule } from './me/me.module';
import { DownloadModule } from './download/download.module';
import { NotificationModule } from './notification/notification.module';
import { PublicationModule } from './publication/publication.module';
import { AtelierModule } from './atelier/atelier.module';
import { AvisModule } from './avis/avis.module';

@Module({
  imports: [
    SmsModule, StorageModule, ConsoleModule, NotificationModule,
    AtelierModule, PublicationModule,
    AuthModule, CatalogModule, MeModule, DownloadModule, DevModule, AdminModule, InternalModule, AvisModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
