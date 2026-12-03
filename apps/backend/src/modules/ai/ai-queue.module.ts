import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
// BulkCvQueue do AiModule cung cấp — module này chỉ đăng ký Worker.
import { BulkCvWorker } from './workers/bulk-cv.worker';
import { AiModule } from './ai.module';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Module that wires BullMQ queue and worker for AI bulk tasks.
 * BulkCvQueue do AiModule cung cấp (import ở dưới) — module này chỉ đăng ký Worker.
 */
@Module({
  imports: [ConfigModule, AiModule, PrismaModule],
  providers: [BulkCvWorker],
})
export class AiQueueModule {}
