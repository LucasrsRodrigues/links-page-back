import { Module, Global } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as redisStore from 'cache-manager-redis-store';

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const isProduction = configService.get('NODE_ENV') === 'production';

        return {
          store: redisStore,
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD'),
          db: configService.get('REDIS_DB', 0),
          ttl: 300,

          // Configurações de produção
          connectTimeout: 10000,
          commandTimeout: 5000,
          retryDelayOnFailover: 100,
          enableReadyCheck: true,
          maxRetriesPerRequest: 3,

          // TLS para Redis Cloud
          ...(configService.get('REDIS_TLS') && {
            tls: {
              rejectUnauthorized: false,
            },
          }),

          // Pool de conexões
          family: 4,
          keepAlive: true,

          // Configurações de cluster (se aplicável)
          enableOfflineQueue: false,
          lazyConnect: true,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule { }