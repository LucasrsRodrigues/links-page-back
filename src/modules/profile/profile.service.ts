import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { CreateProfileDto, UpdateProfileDto } from './dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProfileService {
  constructor(private prisma: PrismaService) { }

  async create(userId: string, createProfileDto: CreateProfileDto) {
    // Verificar se usuário já tem perfil
    const existingProfile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException('User already has a profile');
    }

    return this.prisma.profile.create({
      data: {
        ...createProfileDto,
        userId,
      },
    });
  }

  async findByUserId(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      // Criar perfil padrão se não existir
      return this.create(userId, {
        isPublic: true,
      });
    }

    return profile;
  }

  async findByUsername(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include: {
        profile: true,
        links: {
          where: { isActive: true },
          orderBy: { position: 'asc' },
          select: {
            id: true,
            title: true,
            url: true,
            description: true,
            icon: true,
            color: true,
            clicks: true,
            position: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    console.log("====> Opcao 1")
    console.log(JSON.stringify(user, null, 2))
    console.log("====> Opcao 1")

    // 🚀 SE PROFILE NÃO EXISTE, CRIAR AUTOMATICAMENTE
    let profile = user.profile;

    // if (!user.profile || !user.profile.isPublic) {
    //   throw new NotFoundException('Profile not found or private');
    // }

    if (!profile) {
      console.log(`🚀 Criando profile automático para usuário: ${username}`);
      profile = await this.prisma.profile.create({
        data: {
          userId: user.id,
          isPublic: true, // Profile padrão sempre público
        },
      });
    }

    if (!profile.isPublic) {
      throw new NotFoundException('Profile is private');
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      bio: user.bio,
      avatar: user.avatar,
      theme: user.theme,
      profile: user.profile,
      links: user.links,
    };
  }

  async findByCustomUrl(customUrl: string) {
    const profile = await this.prisma.profile.findFirst({
      where: {
        customUrl,
        isPublic: true,
      },
      include: {
        user: {
          include: {
            links: {
              where: { isActive: true },
              orderBy: { position: 'asc' },
              select: {
                id: true,
                title: true,
                url: true,
                description: true,
                icon: true,
                color: true,
                clicks: true,
                position: true,
              },
            },
          },
        },
      },
    });


    console.log("====> Opcao 2")
    console.log(JSON.stringify(profile, null, 2))
    console.log("====> Opcao 2")

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return {
      id: profile.user.id,
      username: profile.user.username,
      name: profile.user.name,
      bio: profile.user.bio,
      avatar: profile.user.avatar,
      theme: profile.user.theme,
      profile: {
        id: profile.id,
        title: profile.title,
        description: profile.description,
        customUrl: profile.customUrl,
        metaTitle: profile.metaTitle,
        metaDesc: profile.metaDesc,
        favicon: profile.favicon,
        isPublic: profile.isPublic,
      },
      links: profile.user.links,
    };
  }

  async update(userId: string, updateProfileDto: UpdateProfileDto) {
    // Verificar se perfil existe
    await this.findByUserId(userId);

    return this.prisma.profile.update({
      where: { userId },
      data: updateProfileDto,
    });
  }

  async remove(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    console.log("====> Opcao 3")
    console.log(JSON.stringify(profile, null, 2))
    console.log("====> Opcao 3")


    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return this.prisma.profile.delete({
      where: { userId },
    });
  }

  async togglePublic(userId: string) {
    const profile = await this.findByUserId(userId);

    return this.prisma.profile.update({
      where: { userId },
      data: {
        isPublic: !profile.isPublic,
      },
    });
  }

  async checkCustomUrl(customUrl: string, excludeUserId?: string) {
    const profile = await this.prisma.profile.findFirst({
      where: {
        customUrl: customUrl,
        ...(excludeUserId && { userId: { not: excludeUserId } }),
      },
    });

    return !!profile;
  }

  async setCustomUrl(userId: string, customUrl: string) {
    // Verificar se URL já está em uso
    const urlExists = await this.checkCustomUrl(customUrl, userId);

    if (urlExists) {
      throw new ConflictException('Custom URL already in use');
    }

    const profile = await this.findByUserId(userId);

    return this.prisma.profile.update({
      where: { userId },
      data: {
        customUrl: customUrl,
      },
    });
  }

  async updateSEO(userId: string, seoData: { metaTitle?: string; metaDesc?: string; favicon?: string }) {
    const profile = await this.findByUserId(userId);

    return this.prisma.profile.update({
      where: { userId },
      data: seoData,
    });
  }
}