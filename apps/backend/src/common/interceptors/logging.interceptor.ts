import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const requestId = randomUUID();
    const { method, url, body, query, params } = request;
    const startTime = Date.now();

    request['requestId'] = requestId;
    response.setHeader('X-Request-Id', requestId);

    const sanitizedBody = this.sanitizeBody(body);

    this.logger.log(
      `[${requestId}] ${method} ${url} - Query: ${JSON.stringify(query)} Params: ${JSON.stringify(params)}` +
        (Object.keys(sanitizedBody).length > 0
          ? ` Body: ${JSON.stringify(sanitizedBody)}`
          : ''),
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const statusCode = response.statusCode;
          this.logger.log(
            `[${requestId}] ${method} ${url} ${statusCode} - ${duration}ms`,
          );
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          const statusCode = err.status || 500;
          this.logger.error(
            `[${requestId}] ${method} ${url} ${statusCode} - ${duration}ms - ${err.message}`,
          );
        },
      }),
    );
  }

  private sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') return {};
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'cvBinary',
      'offerFileBinary',
    ];
    const sanitized = { ...body };
    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    }
    return sanitized;
  }
}
