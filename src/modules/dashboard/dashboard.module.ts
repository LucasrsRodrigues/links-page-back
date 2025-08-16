import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { LinksModule } from '../links/links.module';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
  imports: [LinksModule, AnalyticsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule { }