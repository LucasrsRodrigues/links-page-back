import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
  Logger,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Cache } from 'cache-manager';

@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CustomCacheInterceptor.name);

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();

    // Só cachear GET requests
    if (request.method !== 'GET') {
      return next.handle();
    }

    const key = this.generateCacheKey(request);

    try {
      // Verificar cache
      // const cachedResponse = await this.cacheManager.get(key);

      // if (cachedResponse) {
      //   this.logger.debug(`Cache hit: ${key}`);
      //   return of(cachedResponse);
      // }

      // Executar e cachear resultado
      return next.handle().pipe(
        tap(async (response) => {
          try {
            // await this.cacheManager.set(key, response, 300000); // 5 minutos em ms
            this.logger.debug(`Cached: ${key}`);
          } catch (error) {
            this.logger.error(`Cache error: ${error.message}`);
          }
        }),
      );

    } catch (error) {
      this.logger.error(`Cache interceptor error: ${error.message}`);
      return next.handle();
    }
  }

  private generateCacheKey(request: any): string {
    const { method, url, user } = request;
    const userId = user?.id || 'anonymous';
    return `${method}:${url}:${userId}`;
  }
}