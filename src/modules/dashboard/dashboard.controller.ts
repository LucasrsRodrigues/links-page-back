import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
  ParseIntPipe,
  UseInterceptors
} from '@nestjs/common';
import {
  ApiTags,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery
} from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomCacheInterceptor } from '../../common/interceptors/cache.interceptor';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private dashboardService: DashboardService) { }

  @Get('stats')
  @UseInterceptors(CustomCacheInterceptor)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiResponse({ status: 200, description: 'Estatísticas do dashboard' })
  async getDashboardStats(@Request() req) {
    return this.dashboardService.getDashboardStats(req.user.id);
  }

  @Get('analytics')
  @UseInterceptors(CustomCacheInterceptor)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiResponse({ status: 200, description: 'Visão geral das analytics' })
  async getAnalyticsOverview(@Request() req) {
    return this.dashboardService.getAnalyticsOverview(req.user.id);
  }

  @Get('activity')
  @UseInterceptors(CustomCacheInterceptor)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Atividade recente' })
  async getRecentActivity(
    @Request() req,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.dashboardService.getRecentActivity(req.user.id, limit);
  }
}