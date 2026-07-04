import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomBytes } from 'crypto';

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly CSRF_TOKEN_LENGTH = 32;
  private readonly CSRF_COOKIE_NAME = 'XSRF-TOKEN';
  private readonly CSRF_HEADER_NAME = 'x-xsrf-token';
  private readonly SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

  use(req: Request, res: Response, next: NextFunction) {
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

    const cookieToken = req.cookies?.[this.CSRF_COOKIE_NAME];
    const headerToken = req.headers[this.CSRF_HEADER_NAME] as string;

    if (!cookieToken || !headerToken) {
      return next();
    }

    if (cookieToken !== headerToken) {
      res.status(403).json({
        success: false,
        error: {
          statusCode: 403,
          message: 'CSRF token mismatch',
          timestamp: new Date().toISOString(),
          path: req.url,
        },
      });
      return;
    }

    next();
  }

  private generateToken(): string {
    return randomBytes(this.CSRF_TOKEN_LENGTH).toString('hex');
  }
}
