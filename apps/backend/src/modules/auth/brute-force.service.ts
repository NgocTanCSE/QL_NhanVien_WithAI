import {
  Injectable,
  HttpException,
  HttpStatus,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class BruteForceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BruteForceService.name);
  private redis: Redis | null = null;
  private readonly MAX_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_SEC = 15 * 60;
  private readonly KEY_PREFIX = 'brute:';
  private fallbackStore = new Map<
    string,
    { count: number; lockedUntil: number }
  >();

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const redisUrl = this.config.get<string>('REDIS_URL');
    if (redisUrl) {
      try {
        this.redis = new Redis(redisUrl, {
          maxRetriesPerRequest: 3,
          retryStrategy(times) {
            return Math.min(times * 200, 2000);
          },
        });
        this.redis.on('error', (err) => {
          this.logger.warn(
            `Redis connection error for BruteForce: ${err.message}`,
          );
          this.redis = null;
        });
        this.logger.log('BruteForceService: Redis connected');
      } catch {
        this.logger.warn(
          'BruteForceService: Redis unavailable, using in-memory fallback',
        );
      }
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit();
    }
  }

  private getKey(email: string): string {
    return `${this.KEY_PREFIX}${email}`;
  }

  async check(email: string): Promise<void> {
    if (this.redis) {
      const key = this.getKey(email);
      const lockedUntil = await this.redis.get(`${key}:locked`);
      if (lockedUntil && parseInt(lockedUntil) > Date.now()) {
        const remainingMinutes = Math.ceil(
          (parseInt(lockedUntil) - Date.now()) / 60000,
        );
        throw new HttpException(
          `Tai khoan bi khoa tam thoi. Vui long thu lai sau ${remainingMinutes} phut.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } else {
      const attempt = this.fallbackStore.get(email);
      if (attempt && attempt.lockedUntil > Date.now()) {
        const remainingMinutes = Math.ceil(
          (attempt.lockedUntil - Date.now()) / 60000,
        );
        throw new HttpException(
          `Tai khoan bi khoa tam thoi. Vui long thu lai sau ${remainingMinutes} phut.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }
  }

  async recordFailure(email: string): Promise<void> {
    if (this.redis) {
      const key = this.getKey(email);
      const count = await this.redis.incr(`${key}:count`);
      if (count === 1) {
        await this.redis.expire(`${key}:count`, this.LOCKOUT_DURATION_SEC);
      }
      if (count >= this.MAX_ATTEMPTS) {
        const lockedUntil = Date.now() + this.LOCKOUT_DURATION_SEC * 1000;
        await this.redis.set(
          `${key}:locked`,
          lockedUntil.toString(),
          'PX',
          this.LOCKOUT_DURATION_SEC * 1000,
        );
        await this.redis.del(`${key}:count`);
      }
    } else {
      const attempt = this.fallbackStore.get(email) || {
        count: 0,
        lockedUntil: 0,
      };
      attempt.count += 1;
      if (attempt.count >= this.MAX_ATTEMPTS) {
        attempt.lockedUntil = Date.now() + this.LOCKOUT_DURATION_SEC * 1000;
        attempt.count = 0;
      }
      this.fallbackStore.set(email, attempt);
    }
  }

  async reset(email: string): Promise<void> {
    if (this.redis) {
      const key = this.getKey(email);
      await this.redis.del(`${key}:count`, `${key}:locked`);
    } else {
      this.fallbackStore.delete(email);
    }
  }
}
