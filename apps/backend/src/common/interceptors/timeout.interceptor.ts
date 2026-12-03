import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  // Configured default timeout is 60 seconds.
  // We use 60s instead of standard 10s because AI Analysis (Gemini/ChatGPT) and Cloud Storage uploads can be slow.
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      timeout(60000),
      catchError((err) => {
        if (err instanceof TimeoutError) {
          return throwError(
            () =>
              new RequestTimeoutException(
                'Yêu cầu xử lý quá thời gian chờ (Timeout 60s). Vui lòng thử lại sau.',
              ),
          );
        }
        return throwError(() => err);
      }),
    ) as any;
  }
}
