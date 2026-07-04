import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { AiService } from '../ai.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BulkCvWorker implements OnModuleInit {
  private worker: Worker;

  constructor(
    private readonly config: ConfigService,
    private readonly aiService: AiService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    const redisUrl = this.config.get<string>('REDIS_URL') || 'redis://localhost:6379';
    this.worker = new Worker(
      'bulk-cv',
      async job => {
        const { cvText, jobDescription } = job.data;

        const dbJob = await this.prisma.bulkCvJob.create({
          data: {
            cvText,
            jobDescription,
            status: 'PENDING',
          },
        });

        await this.prisma.bulkCvJob.update({
          where: { id: dbJob.id },
          data: { status: 'PROCESSING' },
        });

        const parseResult = await this.aiService.parseCv(cvText);
        const scoreResult = await this.aiService.scoreMatch(jobDescription, cvText);

        await this.prisma.bulkCvJob.update({
          where: { id: dbJob.id },
          data: {
            result: { parseResult, scoreResult },
            status: 'DONE',
          },
        });

        return { parseResult, scoreResult };
      },
      { connection: redisUrl },
    );

    this.worker.on('failed', async (job, err) => {
      console.error(`Bulk CV job ${job?.id} failed:`, err);
    });
  }
}
