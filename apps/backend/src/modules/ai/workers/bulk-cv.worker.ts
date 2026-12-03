import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker } from 'bullmq';
import { AiService } from '../ai.service';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Parse redis://[user:]password@host:port/db thành RedisOptions.
 * Runtime verify (ioredis 5.x): options KHÔNG có trường `url` — truyền {url}
 * sẽ im lặng rơi về host mặc định (127.0.0.1:6379). Phải parse tường minh.
 * (Helper inline — file dùng chung không thuộc owner list.)
 */
function parseRedisUrl(rawUrl: string): {
  host: string;
  port: number;
  password?: string;
  db?: number;
} {
  try {
    const u = new URL(rawUrl);
    const dbPath = u.pathname && u.pathname !== '/' ? u.pathname.slice(1) : '';
    const db = dbPath ? parseInt(dbPath, 10) : 0;
    return {
      host: u.hostname || 'localhost',
      port: u.port ? parseInt(u.port, 10) : 6379,
      password: u.password ? decodeURIComponent(u.password) : undefined,
      db: Number.isFinite(db) && db >= 0 ? db : 0,
    };
  } catch {
    return { host: 'localhost', port: 6379 };
  }
}

@Injectable()
export class BulkCvWorker implements OnModuleInit {
  private worker: Worker;

  constructor(
    private readonly config: ConfigService,
    private readonly aiService: AiService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    const redisUrl =
      this.config.get<string>('REDIS_URL') || 'redis://redis:6379';
    this.worker = new Worker(
      'bulk-cv',
      async (job) => {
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
        const scoreResult = await this.aiService.scoreMatch(
          jobDescription,
          cvText,
        );

        await this.prisma.bulkCvJob.update({
          where: { id: dbJob.id },
          data: {
            result: { parseResult, scoreResult },
            status: 'DONE',
          },
        });

        return { parseResult, scoreResult };
      },
      { connection: parseRedisUrl(redisUrl) },
    );

    // Lỗi kết nối redis chỉ log warning — KHÔNG để crash process (kể cả lúc test e2e
    // không có redis): retry nền diễn ra im lặng qua 'error' event.
    this.worker.on('error', (err) => {
      console.warn(
        '[BulkCvWorker] redis error (sẽ tự retry):',
        err?.message || err,
      );
    });

    this.worker.on('failed', (job, err) => {
      console.error(`Bulk CV job ${job?.id} failed:`, err);
    });
  }
}
