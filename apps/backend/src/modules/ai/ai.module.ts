import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { BulkCvQueue } from './queues/bulk-cv.queue';

@Module({
  imports: [ConfigModule],
  // BulkCvQueue đăng ký TẠI ĐÂY vì AiController inject nó (DI resolve từ module chứa
  // controller). AiQueueModule import AiModule để dùng lại provider này —
  // tránh đăng ký 2 instance queue trong cùng process.
  providers: [AiService, BulkCvQueue],
  controllers: [AiController],
  exports: [AiService, BulkCvQueue],
})
export class AiModule {}
