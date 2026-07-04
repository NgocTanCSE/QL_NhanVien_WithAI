import { Injectable, NestMiddleware, BadRequestException, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly MAX_REQUESTS = 100;
  private readonly WINDOW_SEC = 60;
  private redis: Redis | null = null;
  private fallbackStore = new Map<string, { count: number; start: number }>();

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      try {
        this.redis = new Redis(redisUrl, {
          maxRetriesPerRequest: 3,
          retryStrategy(times) {
            return Math.min(times * 200, 2000);
          },
        });
        this.redis.on('error', (err) => {
          this.logger.warn(`Redis connection error for RateLimit: ${err.message}`);
          this.redis = null;
        });
        this.logger.log('RateLimitMiddleware: Redis connected');
      } catch {
        this.logger.warn('RateLimitMiddleware: Redis unavailable, using in-memory fallback');
      }
    }
  }

  use(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || req.headers['x-forwarded-for']?.toString() || 'unknown';
    const key = `rl:${ip}`;

    if (this.redis) {
      this.redis.incr(key).then(count => {
        if (count === 1) {
          this.redis!.expire(key, this.WINDOW_SEC);
        }
        if (count > this.MAX_REQUESTS) {
          throw new BadRequestException('Too many requests - please try again later');
        }
        next();
      }).catch(err => {
        if (err instanceof BadRequestException) {
          throw err;
        }
        next();
      });
    } else {
      const now = Date.now();
      const record = this.fallbackStore.get(ip);

      if (!record) {
        this.fallbackStore.set(ip, { count: 1, start: now });
        return next();
      }

      if (now - record.start > this.WINDOW_SEC * 1000) {
        this.fallbackStore.set(ip, { count: 1, start: now });
        return next();
      }

      if (record.count >= this.MAX_REQUESTS) {
        throw new BadRequestException('Too many requests - please try again later');
      }

      record.count += 1;
      this.fallbackStore.set(ip, record);
      return next();
    }
  }
}
