import { Injectable, Inject, Logger, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  constructor(
    @Inject('REDIS_CLIENT') private readonly redisClient: Redis,
  ) { }

  async onModuleDestroy() {
    await this.redisClient.disconnect();
  }

  // Operações básicas
  async get(key: string): Promise<string | null> {
    return this.redisClient.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.redisClient.setex(key, ttl, value);
    } else {
      await this.redisClient.set(key, value);
    }
  }

  async del(key: string): Promise<number> {
    return this.redisClient.del(key);
  }

  // Operações de hash
  async hget(key: string, field: string): Promise<string | null> {
    return this.redisClient.hget(key, field);
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    return this.redisClient.hset(key, field, value);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.redisClient.hgetall(key);
  }

  // Operações de lista
  async lpush(key: string, ...values: string[]): Promise<number> {
    return this.redisClient.lpush(key, ...values);
  }

  async rpop(key: string): Promise<string | null> {
    return this.redisClient.rpop(key);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return this.redisClient.lrange(key, start, stop);
  }

  // Operações de conjunto
  async sadd(key: string, ...members: string[]): Promise<number> {
    return this.redisClient.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.redisClient.smembers(key);
  }

  // Pub/Sub
  async publish(channel: string, message: string): Promise<number> {
    return this.redisClient.publish(channel, message);
  }

  async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
    const subscriber = this.redisClient.duplicate();
    await subscriber.subscribe(channel);
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel === channel) {
        callback(message);
      }
    });
  }

  // Operações de busca
  async keys(pattern: string): Promise<string[]> {
    return this.redisClient.keys(pattern);
  }

  async exists(key: string): Promise<number> {
    return this.redisClient.exists(key);
  }

  async ttl(key: string): Promise<number> {
    return this.redisClient.ttl(key);
  }

  // // Pipeline para operações em batch
  // async pipeline(operations: Array<{ command: string, args: any[] }>): Promise<any[]> {
  //   const pipeline = this.redisClient.pipeline();

  //   operations.forEach(({ command, args }) => {
  //     (pipeline as any)[command](...args);
  //   });

  //   return pipeline.exec();
  // }

  // // Transações
  // async multi(operations: Array<{ command: string, args: any[] }>): Promise<any[]> {
  //   const multi = this.redisClient.multi();

  //   operations.forEach(({ command, args }) => {
  //     (multi as any)[command](...args);
  //   });

  //   return multi.exec();
  // }
}