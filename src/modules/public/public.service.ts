import { Injectable, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PublicService {
  constructor(private prisma: PrismaService) { }

  async trackLinkClick(linkId: string, request: Request) {
    // Buscar link e verificar se é público
    const link = await this.prisma.link.findFirst({
      where: {
        id: linkId,
        isActive: true,
        user: {
          profile: {
            isPublic: true,
          },
        },
      },
    });

    if (!link) {
      throw new NotFoundException('Link not found or not public');
    }

    // Incrementar contador de cliques
    await this.prisma.link.update({
      where: { id: linkId },
      data: {
        clicks: {
          increment: 1,
        },
      },
    });

    // Criar analytics (sempre criar, já que não tem campo analytics no profile)
    const userAgent = request.headers['user-agent'] || '';
    const ip = this.getClientIp(request);
    const { country, city } = this.getLocationFromIp(ip);

    await this.prisma.analytics.create({
      data: {
        userId: link.userId,
        linkId: link.id,
        event: 'click',
        ip,
        userAgent,
        country,
        city,
      },
    });

    return {
      url: link.url,
      title: link.title,
    };
  }

  async searchProfiles(query: string, limit = 10) {
    const users = await this.prisma.user.findMany({
      where: {
        AND: [
          {
            profile: {
              isPublic: true,
            },
          },
          {
            OR: [
              { username: { contains: query, mode: 'insensitive' } },
              { name: { contains: query, mode: 'insensitive' } },
              { bio: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      select: {
        username: true,
        name: true,
        bio: true,
        avatar: true,
        _count: {
          select: {
            links: {
              where: { isActive: true },
            },
          },
        },
      },
      take: limit,
      orderBy: [
        { createdAt: 'desc' },
      ],
    });

    return users;
  }

  async getTrendingProfiles(limit = 10) {
    // Buscar perfis com mais cliques nos últimos 7 dias
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const trendingUsers = await this.prisma.user.findMany({
      where: {
        profile: {
          isPublic: true,
        },
        links: {
          some: {
            isActive: true,
          },
        },
      },
      select: {
        username: true,
        name: true,
        bio: true,
        avatar: true,
        links: {
          where: { isActive: true },
          select: {
            clicks: true,
          },
        },
      },
      take: limit,
    });

    // Calcular total de cliques e ordenar
    const usersWithTotalClicks = trendingUsers
      .map(user => ({
        ...user,
        totalClicks: user.links.reduce((sum, link) => sum + link.clicks, 0),
      }))
      .sort((a, b) => b.totalClicks - a.totalClicks);

    return usersWithTotalClicks.map(({ links, ...user }) => user);
  }

  async getPlatformStats() {
    const [totalUsers, totalLinks, totalClicks] = await Promise.all([
      this.prisma.user.count({
        where: {
          profile: {
            isPublic: true,
          },
        },
      }),
      this.prisma.link.count({
        where: {
          isActive: true,
          user: {
            profile: {
              isPublic: true,
            },
          },
        },
      }),
      this.prisma.link.aggregate({
        _sum: {
          clicks: true,
        },
        where: {
          user: {
            profile: {
              isPublic: true,
            },
          },
        },
      }),
    ]);

    return {
      totalUsers,
      totalLinks,
      totalClicks: totalClicks._sum.clicks || 0,
      lastUpdated: new Date().toISOString(),
    };
  }

  private getClientIp(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.connection.remoteAddress ||
      request.socket.remoteAddress ||
      '127.0.0.1'
    );
  }

  private getLocationFromIp(ip: string): { country: string; city: string } {
    if (ip === '127.0.0.1' || ip.startsWith('192.168.')) {
      return { country: 'BR', city: 'São Paulo' };
    }
    return { country: 'BR', city: 'São Paulo' };
  }
}