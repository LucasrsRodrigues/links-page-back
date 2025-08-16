import { Controller, Get, Post, Delete, Param, Body } from '@nestjs/common';
import { CacheService } from './cache.service';

@Controller('cache')
export class CacheController {
  constructor(private readonly cacheService: CacheService) { }

  @Get('test')
  async testCache() {
    const key = 'test_key';
    const value = { message: 'Hello Redis!', timestamp: Date.now() };

    await this.cacheService.set(key, value, 60);
    const result = await this.cacheService.get(key);

    return {
      set: value,
      get: result,
      success: JSON.stringify(value) === JSON.stringify(result),
    };
  }

  @Get('stats')
  async getCacheStats() {
    // Implementar estatísticas do Redis
    return {
      status: 'connected',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('set/:key')
  async setCache(@Param('key') key: string, @Body() body: any) {
    await this.cacheService.set(key, body, 300);
    return { message: `Cache set for key: ${key}` };
  }

  @Get('get/:key')
  async getCache(@Param('key') key: string) {
    const result = await this.cacheService.get(key);
    return { key, value: result };
  }

  @Delete('del/:key')
  async deleteCache(@Param('key') key: string) {
    await this.cacheService.del(key);
    return { message: `Cache deleted for key: ${key}` };
  }

  @Delete('clear')
  async clearCache() {
    await this.cacheService.clear();
    return { message: 'Cache cleared' };
  }
}