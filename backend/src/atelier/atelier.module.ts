import { Module } from '@nestjs/common';
import { AtelierService } from './atelier.service';
import { StorageModule } from '../storage/storage.module';

@Module({ imports: [StorageModule], providers: [AtelierService], exports: [AtelierService] })
export class AtelierModule {}
