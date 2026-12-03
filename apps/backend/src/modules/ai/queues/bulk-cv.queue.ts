import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

/**
 * Parse redis://[user:]password@host:port/db thành RedisOptions.
 * Runtime verify (ioredis 5.x): options KHÔNG có trường `url` — truyền {url}
 * sẽ im lặng rơi về host mặc định (127.0.0.1:6379). Phải parse tường minh.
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
    // URL sai cú pháp → mặc định an toàn, vẫn khởi tạo được queue
    return { host: 'localhost', port: 6379 };
  }
}

/**
 * Queue for bulk CV processing (Phase 5 – queue integration).
 * Jobs are added by the controller (not implemented yet) and processed by a worker.
 */
@Injectable()
export class BulkCvQueue implements OnModuleInit {
  public queue: Queue;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const redisUrl =
      this.config.get<string>('REDIS_URL') || 'redis://redis:6379';
    this.queue = new Queue('bulk-cv', {
      connection: parseRedisUrl(redisUrl),
    });
  }

  /** Add a new CV processing job */
  async addJob(data: any) {
    return this.queue.add('process', data);
  }
}
