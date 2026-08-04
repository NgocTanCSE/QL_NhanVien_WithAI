import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BulkCvQueue } from './queues/bulk-cv.queue';
import { BulkCvWorker } from './workers/bulk-cv.worker';
import { AiModule } from './ai.module';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Module that wires BullMQ queue and worker for AI bulk tasks.
 */
@Module({
  imports: [ConfigModule, AiModule, PrismaModule],
  providers: [BulkCvQueue, BulkCvWorker],
  exports: [BulkCvQueue],
})
export class AiQueueModule {}
