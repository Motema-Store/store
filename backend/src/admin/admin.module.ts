import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PublicationModule } from '../publication/publication.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [PublicationModule, NotificationModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
