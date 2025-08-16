import { CacheService } from '@/modules/cache/cache.service';
import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus';

@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  constructor(private readonly cacheService: CacheService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const testKey = 'health_check';
      const testValue = Date.now().toString();

      await this.cacheService.set(testKey, testValue, 10);
      const result = await this.cacheService.get(testKey);

      if (result === testValue) {
        await this.cacheService.del(testKey);
        return this.getStatus(key, true, { status: 'connected' });
      }

      throw new Error('Redis read/write test failed');

    } catch (error) {
      throw new HealthCheckError('Redis check failed', this.getStatus(key, false, { error: error.message }));
    }
  }
}