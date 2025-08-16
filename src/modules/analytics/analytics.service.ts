import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { CreateAnalyticsDto, UpdateAnalyticsDto } from './dto';
import { PrismaService } from '../prisma/prisma.service';

export interface TrackEventDto {
  userId: string;
  linkId?: string;
  event: 'click' | 'view' | 'share';
  ip?: string;
  userAgent?: string;
  country?: string;
  city?: string;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async create(createAnalyticsDto: CreateAnalyticsDto) {
    return this.prisma.analytics.create({
      data: createAnalyticsDto,
    });
  }

  async findAll() {
    return this.prisma.analytics.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            username: true,
            name: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const analytics = await this.prisma.analytics.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            username: true,
            name: true,
          },
        },
      },
    });

    if (!analytics) {
      throw new NotFoundException('Analytics não encontrado');
    }

    return analytics;
  }

  async update(id: string, updateAnalyticsDto: UpdateAnalyticsDto) {
    await this.findOne(id); // Verifica se existe

    return this.prisma.analytics.update({
      where: { id },
      data: updateAnalyticsDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Verifica se existe

    return this.prisma.analytics.delete({
      where: { id },
    });
  }

  async trackEvent(data: TrackEventDto) {
    // Extrair informações do user agent
    const deviceInfo = this.parseUserAgent(data.userAgent);

    // Simular geolocalização (em produção, usar serviço real)
    const geoInfo = await this.getGeoInfo(data.ip);

    return this.prisma.analytics.create({
      data: {
        ...data,
        country: geoInfo.country,
        city: geoInfo.city,
        userAgent: deviceInfo.userAgent,
      },
    });
  }

  private parseUserAgent(userAgent?: string) {
    if (!userAgent) return { userAgent: 'Unknown' };

    // Lógica simples de parsing (em produção, usar biblioteca como ua-parser-js)
    const isMobile = /Mobile|Android|iPhone|iPad/.test(userAgent);
    const isTablet = /iPad|Tablet/.test(userAgent);

    return {
      userAgent: userAgent.substring(0, 255), // Limitar tamanho
      isMobile,
      isTablet,
      isDesktop: !isMobile && !isTablet,
    };
  }

  private async getGeoInfo(ip?: string) {
    if (!ip) return { country: null, city: null };

    // TODO: Em produção, integrar com serviço de geolocalização
    // Por exemplo: MaxMind, ipapi.co, etc.
    return {
      country: 'BR', // Placeholder
      city: 'São Paulo', // Placeholder
    };
  }

  async getUserAnalytics(userId: string, days: number = 30) {
    // const cacheKey = `analytics:user:${userId}:${days}`;
    // const cached = await this.cacheManager.get(cacheKey);

    // if (cached) {
    //   return cached;
    // }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const analytics = await this.prisma.analytics.findMany({
      where: {
        userId,
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Cache por 15 minutos
    // await this.cacheManager.set(cacheKey, analytics, 900000);

    return analytics;
  }
}