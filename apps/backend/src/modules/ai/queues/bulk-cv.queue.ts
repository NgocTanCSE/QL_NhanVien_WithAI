import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

/**
 * Queue for bulk CV processing (Phase 5 – queue integration).
 * Jobs are added by the controller (not implemented yet) and processed by a worker.
 */
@Injectable()
export class BulkCvQueue implements OnModuleInit {
  public queue: Queue;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const redisUrl = this.config.get<string>('REDIS_URL') || 'redis://localhost:6379';
    this.queue = new Queue('bulk-cv', { connection: redisUrl });
  }

  /** Add a new CV processing job */
  async addJob(data: any) {
    return this.queue.add('process', data);
  }
}
