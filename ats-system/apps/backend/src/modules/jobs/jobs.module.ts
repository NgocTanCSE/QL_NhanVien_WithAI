import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { AuditModule } from '../audit/audit.module';

@Module({ 
  imports: [ConfigModule, AuditModule],
  controllers: [JobsController], 
  providers: [JobsService],
  exports: [JobsService]
})
export class JobsModule {}
