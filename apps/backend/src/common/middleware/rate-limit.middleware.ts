import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';
import { config } from '../../config';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly MAX_REQUESTS = 100;
  private readonly MAX_TRACKED_IPS = 5000; // trần số IP theo dõi trong 1 cửa sổ
  private readonly WINDOW_SEC = 60;
  private redis: Redis | null = null;
  private fallbackStore = new Map<string, { count: number; start: number }>();

  constructor() {
    const redisUrl = config.redis.url;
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
            `Redis connection error for RateLimit: ${err.message}`,
          );
          this.redis = null;
        });
        this.logger.log('RateLimitMiddleware: Redis connected');
      } catch {
        this.logger.warn(
          'RateLimitMiddleware: Redis unavailable, using in-memory fallback',
        );
      }
    }
  }

  use(req: Request, res: Response, next: NextFunction) {
    const ip =
      req.ip || req.headers['x-forwarded-for']?.toString() || 'unknown';
    const key = `rl:${ip}`;

    if (this.redis) {
      this.redis
        .incr(key)
        .then((count) => {
          if (count === 1) {
            this.redis.expire(key, this.WINDOW_SEC);
          }
          if (count > this.MAX_REQUESTS) {
            res.status(429).json({
              success: false,
              error: {
                statusCode: 429,
                message: 'Too many requests - please try again later',
              },
            });
            return;
          }
          next();
        })
        .catch(() => next());
    } else {
      const now = Date.now();
      const record = this.fallbackStore.get(ip);

      // Hết hạn thì xoá; đồng thời dọn dẹp định kỳ để Map không tăng vô hạn theo IP (Q-PRF-18)
      if (record && now - record.start > this.WINDOW_SEC * 1000) {
        this.fallbackStore.delete(ip);
      }
      this.sweepExpired(now);

      const fresh = this.fallbackStore.get(ip);
      if (!fresh) {
        this.fallbackStore.set(ip, { count: 1, start: now });
        return next();
      }

      if (fresh.count >= this.MAX_REQUESTS) {
        // Trả 429 qua response (throw trong middleware không qua HttpExceptionFilter chuẩn)
        res.status(429).json({
          success: false,
          error: {
            statusCode: 429,
            message: 'Too many requests - please try again later',
          },
        });
        return;
      }

      fresh.count += 1;
      this.fallbackStore.set(ip, fresh);
      return next();
    }
  }

  /** Dọn record hết hạn khi map vượt ngưỡng — chống memory leak theo IP. */
  private sweepExpired(now: number) {
    if (this.fallbackStore.size <= this.MAX_TRACKED_IPS) return;
    for (const [k, v] of this.fallbackStore) {
      if (now - v.start > this.WINDOW_SEC * 1000) this.fallbackStore.delete(k);
    }
    // Vẫn quá to sau khi dọn → chặn nhận IP mới (giữ entry cũ, không phình thêm)
    if (this.fallbackStore.size > this.MAX_TRACKED_IPS * 2) {
      this.fallbackStore.clear();
    }
  }
}
