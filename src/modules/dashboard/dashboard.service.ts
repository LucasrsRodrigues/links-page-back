import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async getDashboardStats(userId: string) {
    // const cacheKey = `dashboard:stats:${userId}`;
    // const cached = await this.cacheManager.get(cacheKey);

    // if (cached) {
    //   return cached;
    // }

    const [
      totalLinks,
      activeLinks,
      totalClicks,
      recentClicks,
      topLinks,
      analytics
    ] = await Promise.all([
      this.prisma.link.count({ where: { userId } }),
      this.prisma.link.count({ where: { userId, isActive: true } }),
      this.prisma.link.aggregate({
        where: { userId },
        _sum: { clicks: true },
      }),
      this.prisma.analytics.count({
        where: {
          userId,
          event: 'click',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // últimos 7 dias
          },
        },
      }),
      this.prisma.link.findMany({
        where: { userId, isActive: true },
        orderBy: { clicks: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          url: true,
          clicks: true,
          icon: true,
          color: true,
        },
      }),
      this.getAnalyticsOverview(userId),
    ]);

    const stats = {
      totalLinks: Number(totalLinks),
      activeLinks: Number(activeLinks),
      totalClicks: Number(totalClicks._sum.clicks || 0),
      recentClicks: Number(recentClicks),
      topLinks: topLinks.map(link => ({
        ...link,
        clicks: Number(link.clicks)
      })),
      analytics,
      growthRate: await this.calculateGrowthRate(userId),
    };

    // Cache por 5 minutos
    // await this.cacheManager.set(cacheKey, stats, 300000);

    return stats;
  }

  async getAnalyticsOverview(userId: string) {
    try {
      // const cacheKey = `analytics:overview:${userId}`;
      // const cached = await this.cacheManager.get(cacheKey);

      // if (cached) {
      //   return cached;
      // }

      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const [rawDailyStats, topCountries, rawDeviceStats] = await Promise.all([
        this.prisma.$queryRaw`
        SELECT 
          DATE(created_at) as date,
          COUNT(CASE WHEN event = 'click' THEN 1 END) as clicks,
          COUNT(CASE WHEN event = 'view' THEN 1 END) as views
        FROM analytics 
        WHERE user_id = ${userId} 
          AND created_at >= ${thirtyDaysAgo}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `,
        this.prisma.analytics.groupBy({
          by: ['country'],
          where: {
            userId,
            country: { not: null },
            createdAt: { gte: thirtyDaysAgo },
          },
          _count: true,
          orderBy: { _count: { country: 'desc' } },
          take: 10,
        }),
        this.prisma.$queryRaw`
        SELECT 
          CASE 
            WHEN user_agent ILIKE '%Mobile%' THEN 'Mobile'
            WHEN user_agent ILIKE '%Tablet%' THEN 'Tablet'
            ELSE 'Desktop'
          END as device_type,
          COUNT(*) as count
        FROM analytics 
        WHERE user_id = ${userId}
          AND created_at >= ${thirtyDaysAgo}
          AND user_agent IS NOT NULL
        GROUP BY device_type
      `,
      ]);
      // Converter BigInt para Number nas queries raw
      const dailyStats = (rawDailyStats as any[]).map(stat => ({
        ...stat,
        clicks: Number(stat.clicks),
        views: Number(stat.views)
      }));

      const deviceStats = (rawDeviceStats as any[]).map(stat => ({
        ...stat,
        count: Number(stat.count)
      }));

      // Converter BigInt no groupBy
      const formattedTopCountries = topCountries.map(country => ({
        country: country.country,
        count: Number(country._count)
      }));

      const overview = {
        dailyStats,
        topCountries: formattedTopCountries,
        deviceStats,
      };

      return overview;
    } catch (error) {
      console.error('Error in getAnalyticsOverview:', error);
      return {
        dailyStats: [],
        topCountries: [],
        deviceStats: [],
      };
    }
  }

  async calculateGrowthRate(userId: string) {
    const now = new Date();
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [currentWeek, previousWeek] = await Promise.all([
      this.prisma.analytics.count({
        where: {
          userId,
          event: 'click',
          createdAt: { gte: lastWeek },
        },
      }),
      this.prisma.analytics.count({
        where: {
          userId,
          event: 'click',
          createdAt: { gte: twoWeeksAgo, lt: lastWeek },
        },
      }),
    ]);

    const currentWeekNum = Number(currentWeek);
    const previousWeekNum = Number(previousWeek);

    if (previousWeekNum === 0) return currentWeekNum > 0 ? 100 : 0;

    return ((currentWeekNum - previousWeekNum) / previousWeekNum) * 100;
  }

  async getRecentActivity(userId: string, limit: number = 20) {
    const activity = await this.prisma.analytics.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        event: true,
        linkId: true,
        country: true,
        city: true,
        createdAt: true,
      },
    });

    return activity;
  }

  async invalidateUserCache(userId: string) {
    const patterns = [
      `dashboard:stats:${userId}`,
      `analytics:overview:${userId}`,
      `recent:activity:${userId}:*`,
      `links:user:${userId}`,
    ];

    for (const pattern of patterns) {
      if (pattern.includes('*')) {
        continue;
      }
    }
  }
}