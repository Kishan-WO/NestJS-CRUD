import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

interface AuthRequest extends Request {
  user?: {
    id?: string;
  };
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  //context -> contains request and response objects
  //control -> route handler executes

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<AuthRequest>();

    const method = request.method;
    const url = request.url;

    const userAgent = request.get('user-agent') ?? 'unknown';
    const userId = request.user?.id ?? 'unauthenticated';

    this.logger.log(`
        [${method} ${url} - User: ${userId} - User-Agent ${userAgent}]
    `);
    const startTime = Date.now();
    // tap operator allows us to perform side effects
    return next.handle().pipe(
      tap({
        next: (data) => {
          const endTime = Date.now();
          const duration = endTime - startTime;

          this.logger.log(`
            [${method} ${url} - ${duration}ms - Response size - ${JSON.stringify(data)?.length || 0} bytes] 
          `);
        },
        error: (error) => {
          const duration = Date.now() - startTime;

          const message =
            error instanceof Error ? error.message : 'Unknown error';

          this.logger.log(
            `[${method} ${url} - ${duration}ms - Error ${message}]`,
          );
        },
      }),
    );
  }
}
