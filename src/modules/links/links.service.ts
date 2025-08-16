import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLinkDto, UpdateLinkDto } from './dto';
import { LinkData } from './interfaces/link.interface';

@Injectable()
export class LinksService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async create(userId: string, createLinkDto: CreateLinkDto) {
    const maxPosition = await this.prisma.link.findFirst({
      where: { userId },
      orderBy: { position: 'desc' },
      select: { position: true },
    });

    const link = await this.prisma.link.create({
      data: {
        ...createLinkDto,
        userId,
        position: (maxPosition?.position || 0) + 1,
      },
    });

    // Invalidar cache do usuário
    await this.invalidateUserLinksCache(userId);

    return link;
  }

  async findAllByUser(userId: string, includeInactive: boolean = false): Promise<LinkData[]> {
    // const cacheKey = `links:user:${userId}:${includeInactive}`;
    // const cachedLinks = await this.cacheManager.get<LinkData[]>(cacheKey);

    // if (cachedLinks) {
    //   return cachedLinks;
    // }

    const whereClause = includeInactive
      ? { userId }
      : { userId, isActive: true };

    const links = await this.prisma.link.findMany({
      where: whereClause,
      orderBy: { position: 'asc' },
      // Separar include e _count
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
          },
        },
      },
    });

    // Buscar contagem de analytics separadamente para cada link
    const linksWithCount = await Promise.all(
      links.map(async (link) => {
        const analyticsCount = await this.prisma.analytics.count({
          where: {
            linkId: link.id,
            event: 'click',
          },
        });

        return {
          ...link,
          _count: {
            Analytics: analyticsCount,
          },
        };
      })
    );

    // Cache por 5 minutos
    // await this.cacheManager.set(cacheKey, linksWithCount, 300000);

    return linksWithCount as any;
  }

  async findOne(id: string, userId?: string): Promise<LinkData> {
    // const cacheKey = `link:${id}`;
    // const cachedLink = await this.cacheManager.get<LinkData>(cacheKey);

    // if (cachedLink) {
    //   if (userId && cachedLink.userId !== userId) {
    //     throw new ForbiddenException('Acesso negado');
    //   }
    //   return cachedLink;
    // }

    const link = await this.prisma.link.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
          },
        },
      },
    });

    if (!link) {
      throw new NotFoundException('Link não encontrado');
    }

    // Buscar contagem de analytics separadamente
    const analyticsCount = await this.prisma.analytics.count({
      where: {
        linkId: id,
        event: 'click',
      },
    });

    const linkWithCount: any = {
      ...link,
      _count: {
        Analytics: analyticsCount,
      },
    };

    // Cache por 10 minutos
    // await this.cacheManager.set(cacheKey, linkWithCount, 600000);

    if (userId && link.userId !== userId) {
      throw new ForbiddenException('Acesso negado');
    }

    return linkWithCount;
  }


  async update(id: string, userId: string, updateLinkDto: UpdateLinkDto) {
    await this.findOne(id, userId); // Verifica se existe e se pertence ao usuário

    const updatedLink = await this.prisma.link.update({
      where: { id },
      data: updateLinkDto,
    });

    // Invalidar caches relacionados
    await Promise.all([
      // this.cacheManager.del(`link:${id}`),
      this.invalidateUserLinksCache(userId),
    ]);

    return updatedLink;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId); // Verifica se existe e se pertence ao usuário

    const deletedLink = await this.prisma.link.delete({
      where: { id },
    });

    // Invalidar caches relacionados
    await Promise.all([
      // this.cacheManager.del(`link:${id}`),
      this.invalidateUserLinksCache(userId),
    ]);

    return deletedLink;
  }

  async reorder(userId: string, linkIds: string[]) {
    // Verificar se todos os links pertencem ao usuário
    const userLinks = await this.prisma.link.findMany({
      where: {
        userId,
        id: { in: linkIds }
      },
      select: { id: true }
    });

    if (userLinks.length !== linkIds.length) {
      throw new ForbiddenException('Alguns links não pertencem ao usuário');
    }

    const transactions = linkIds.map((linkId, index) =>
      this.prisma.link.update({
        where: { id: linkId, userId },
        data: { position: index + 1 },
      }),
    );

    const result = await this.prisma.$transaction(transactions);

    // Invalidar cache do usuário
    await this.invalidateUserLinksCache(userId);

    return result;
  }

  async incrementClick(id: string) {
    return this.prisma.link.update({
      where: { id },
      data: { clicks: { increment: 1 } },
    });
  }

  async getDetailedStats(id: string, userId: string) {
    // const cacheKey = `link:stats:${id}`;
    // const cachedStats = await this.cacheManager.get(cacheKey);

    // if (cachedStats) {
    //   return cachedStats;
    // }

    const link = await this.findOne(id, userId);

    const [recentClicks, topCountries, deviceStats] = await Promise.all([
      this.prisma.analytics.findMany({
        where: { linkId: id, event: 'click' },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          createdAt: true,
          country: true,
          city: true,
          userAgent: true,
        },
      }),
      this.prisma.analytics.groupBy({
        by: ['country'],
        where: { linkId: id, event: 'click', country: { not: null } },
        _count: true,
        orderBy: { _count: { country: 'desc' } },
        take: 5,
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
        WHERE link_id = ${id} AND event = 'click'
        GROUP BY device_type
      `,
    ]);

    const stats = {
      link: {
        id: link.id,
        title: link.title,
        url: link.url,
        clicks: link.clicks,
      },
      recentClicks,
      topCountries,
      deviceStats,
      totalClicks: link.clicks,
    };

    // Cache por 15 minutos
    // await this.cacheManager.set(cacheKey, stats, 900000);

    return stats;
  }

  async toggleActive(id: string, userId: string) {
    const link = await this.findOne(id, userId);

    const updatedLink = await this.prisma.link.update({
      where: { id },
      data: { isActive: !link.isActive },
    });

    // Invalidar caches relacionados
    await Promise.all([
      // this.cacheManager.del(`link:${id}`),
      this.invalidateUserLinksCache(userId),
    ]);

    return updatedLink;
  }

  async duplicateLink(id: string, userId: string) {
    const originalLink = await this.findOne(id, userId);

    // Obter próxima posição
    const maxPosition = await this.prisma.link.findFirst({
      where: { userId },
      orderBy: { position: 'desc' },
      select: { position: true },
    });

    const duplicatedLink = await this.prisma.link.create({
      data: {
        title: `${originalLink.title} (Cópia)`,
        url: originalLink.url,
        description: originalLink.description,
        icon: originalLink.icon,
        color: originalLink.color,
        userId,
        position: (maxPosition?.position || 0) + 1,
      },
    });

    // Invalidar cache do usuário
    await this.invalidateUserLinksCache(userId);

    return duplicatedLink;
  }

  async getLinkAnalytics(id: string, userId: string, days: number = 30) {
    await this.findOne(id, userId); // Verificar se existe e pertence ao usuário

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const analytics = await this.prisma.analytics.findMany({
      where: {
        linkId: id,
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        event: true,
        createdAt: true,
        country: true,
        city: true,
        userAgent: true,
      },
    });

    // Agrupar por dia
    const dailyStats = await this.prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        COUNT(CASE WHEN event = 'click' THEN 1 END) as clicks,
        COUNT(CASE WHEN event = 'view' THEN 1 END) as views
      FROM analytics 
      WHERE link_id = ${id} 
        AND created_at >= ${startDate}
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;

    return {
      analytics,
      dailyStats,
      totalEvents: analytics.length,
      totalClicks: analytics.filter(a => a.event === 'click').length,
      totalViews: analytics.filter(a => a.event === 'view').length,
    };
  }

  private async invalidateUserLinksCache(userId: string) {
    const patterns = [
      `links:user:${userId}:true`,
      `links:user:${userId}:false`,
    ];

    for (const pattern of patterns) {
      // await this.cacheManager.del(pattern);
    }
  }
}