import { Injectable, Inject, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  // Operações básicas
  async get<T>(key: string): Promise<T | undefined> {
    try {
      const result = await this.cacheManager.get<T>(key);

      if (result) {
        this.logger.debug(`Cache HIT: ${key}`);
      } else {
        this.logger.debug(`Cache MISS: ${key}`);
      }
      return result;
    } catch (error) {
      this.logger.error(`Cache GET error for key ${key}: ${error.message}`);
      return undefined;
    }
  }

  async set(key: string, value: any, ttl: number = 300): Promise<void> {
    try {
      await this.cacheManager.set(key, value, ttl);
      this.logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`);
    } catch (error) {
      this.logger.error(`Cache SET error for key ${key}: ${error.message}`);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.cacheManager.del(key);
      this.logger.debug(`Cache DELETE: ${key}`);
    } catch (error) {
      this.logger.error(`Cache DELETE error for key ${key}: ${error.message}`);
    }
  }

  async clear(): Promise<void> {
    try {
      await this.cacheManager.reset();
      this.logger.debug('Cache CLEARED');
    } catch (error) {
      this.logger.error(`Cache CLEAR error: ${error.message}`);
    }
  }

  // Operações avançadas
  async mget(keys: string[]): Promise<any[]> {
    try {
      const results = await Promise.all(
        keys.map(key => this.cacheManager.get(key))
      );
      return results;
    } catch (error) {
      this.logger.error(`Cache MGET error: ${error.message}`);
      return [];
    }
  }

  async mset(keyValuePairs: Array<{ key: string, value: any, ttl?: number }>): Promise<void> {
    try {
      await Promise.all(
        keyValuePairs.map(({ key, value, ttl = 300 }) =>
          this.cacheManager.set(key, value, ttl)
        )
      );
    } catch (error) {
      this.logger.error(`Cache MSET error: ${error.message}`);
    }
  }

  // Cache condicional
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = 300
  ): Promise<T> {
    try {
      let result = await this.get<T>(key);

      if (!result) {
        result = await factory();
        await this.set(key, result, ttl);
      }

      return result;
    } catch (error) {
      this.logger.error(`Cache getOrSet error for key ${key}: ${error.message}`);
      return factory();
    }
  }

  // Invalidação por padrão (Redis específico)
  async invalidateByPattern(pattern: string): Promise<void> {
    try {
      // Isso requer acesso direto ao cliente Redis
      const redisClient = (this.cacheManager.store as any).getClient();

      if (redisClient && redisClient.keys) {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
          await redisClient.del(...keys);
          this.logger.debug(`Invalidated ${keys.length} keys matching pattern: ${pattern}`);
        }
      }
    } catch (error) {
      this.logger.error(`Pattern invalidation error for ${pattern}: ${error.message}`);
    }
  }
}