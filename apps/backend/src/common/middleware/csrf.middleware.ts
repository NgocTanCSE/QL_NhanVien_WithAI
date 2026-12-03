import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomBytes } from 'crypto';
import { config } from '../../config';

// Host của BFF proxy (apps/api) mà backend nhận request qua — origin của nó là
// "same-origin của hệ thống" → phải nằm trong allowlist. (Nếu set BACKEND_PUBLIC_ORIGIN
// thì origin FE backend nhận được sẽ là origin này thay vì FRONTEND_URL.)
const BFF_HOSTS = (process.env.BFF_HOSTS || 'localhost:3001,127.0.0.1:3001')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean)
  .flatMap((h) => [`http://${h}`, `https://${h}`]);

/**
 * CSRF fail-closed (thiết kế CSỐT):
 *
 * SAFE_METHOD (GET/HEAD/OPTIONS): set cookie XSRF-TOKEN (random 32 bytes, httpOnly=false) rồi next().
 *
 * UNSAFE_METHOD (POST/PUT/PATCH/DELETE):
 *  1) sec-fetch-site === 'cross-site'      → 403 (trước hết).
 *  2) CÓ origin (Origin header hoặc xuất phát từ Referer) → origin phải nằm trong
 *     allowlist [FRONTEND_URL, CORS_ORIGINS, origin của chính backend này] → không → 403.
 *     Browser KHÔNG BAO GIỜ giả mạo được Origin → chặn được CSRF từ site khác.
 *  3) CÓ cookie XSRF-TOKEN → header x-xsrf-token PHẢI tồn tại và giống cookie → sai/thiếu → 403.
 *     KHÔNG có cookie (lần đầu, chưa từng GET backend) → bỏ qua so sánh (không chặn login lần đầu).
 *  4) Không origin/referer/sfs (server-to-server từ BFF/axios, không phải trình duyệt)
 *     → chấp nhận (BFF là same-origin, đã verify JWT bằng Bearer).
 */
@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly CSRF_TOKEN_LENGTH = 32;
  private readonly CSRF_COOKIE_NAME = 'XSRF-TOKEN';
  private readonly CSRF_HEADER_NAME = 'x-xsrf-token';
  private readonly SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

  use(req: Request, res: Response, next: NextFunction) {
    // --- SAFE_METHOD: giữ nguyên behavior hiện tại ---
    if (this.SAFE_METHODS.includes(req.method)) {
      const token = this.generateToken();
      res.cookie(this.CSRF_COOKIE_NAME, token, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
      return next();
    }

    // --- UNSAFE_METHOD: fail-closed ---
    const originHeader = this.header(req.headers.origin);
    const refererHeader = this.header(req.headers.referer);
    const sfs = this.header(req.headers['sec-fetch-site']);
    const origin = originHeader || this.originOf(refererHeader);

    // Rule 1: chặn mọi request cross-site ngay lập tức.
    if (sfs === 'cross-site') {
      return this.reject(req, res, 'CSRF: cross-site request rejected');
    }

    // Rule 2: browser request (có origin) → origin phải thuộc allowlist.
    if (origin) {
      if (!this.getAllowedOrigins(req).includes(this.normalizeOrigin(origin))) {
        return this.reject(req, res, 'CSRF origin not allowed');
      }

      // Rule 3: CÓ cookie → header phải tồn tại và khớp.
      // KHÔNG có cookie (người dùng lần đầu) → bỏ qua so sánh cookie/header.
      const cookieToken = this.readCookie(
        req.headers.cookie,
        this.CSRF_COOKIE_NAME,
      );
      if (cookieToken !== undefined) {
        const headerToken = this.header(req.headers[this.CSRF_HEADER_NAME]);
        if (!headerToken || headerToken !== cookieToken) {
          return this.reject(req, res, 'CSRF token mismatch');
        }
      }

      return next();
    }

    // Rule 4: không origin/referer/sfs → server-to-server (BFF proxy / axios server-side).
    // Không phải CSRF từ trình duyệt → chấp nhận (đã verify JWT Bearer).
    next();
  }

  /** Allowlist origin được phép: FRONTEND_URL + CORS_ORIGINS + origin của chính request này + origin BFF proxy. */
  private getAllowedOrigins(req: Request): string[] {
    const host = typeof req.get === 'function' ? req.get('host') : undefined;
    const selfOrigin = req.protocol && host ? `${req.protocol}://${host}` : '';
    const list = [
      config.frontendUrl,
      ...config.corsOrigins,
      selfOrigin,
      config.hfSpaceUrl,
      ...BFF_HOSTS,
    ];
    return list
      .filter((o): o is string => Boolean(o))
      .map((o) => this.normalizeOrigin(o))
      .filter(Boolean);
  }

  private normalizeOrigin(origin: string): string {
    return origin.trim().replace(/\/+$/, '');
  }

  private originOf(referer: string | undefined): string | null {
    if (!referer) return null;
    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }

  /** Express có thể trả string | string[] cho header. */
  private header(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) return value[0];
    return value;
  }

  private reject(req: Request, res: Response, message: string) {
    res.status(403).json({
      success: false,
      error: {
        statusCode: 403,
        message,
        timestamp: new Date().toISOString(),
        path: req.url,
      },
    });
    return;
  }

  private readCookie(
    cookieHeader: string | undefined,
    name: string,
  ): string | undefined {
    if (!cookieHeader) return undefined;
    for (const part of cookieHeader.split(';')) {
      const eq = part.indexOf('=');
      if (eq === -1) continue;
      if (part.slice(0, eq).trim() === name) {
        return decodeURIComponent(part.slice(eq + 1).trim());
      }
    }
    return undefined;
  }

  private generateToken(): string {
    return randomBytes(this.CSRF_TOKEN_LENGTH).toString('hex');
  }
}
