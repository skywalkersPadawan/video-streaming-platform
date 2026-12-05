import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MyListService {
  constructor(private prisma: PrismaService) {}

  private async resolveProfileId(
    userId: string,
    profileId?: string,
  ): Promise<string | null> {
    if (profileId) {
      const profile = await this.prisma.profile.findFirst({
        where: { id: profileId, userId },
        select: { id: true },
      });
      if (!profile) {
        throw new ForbiddenException('Profile not found for this user');
      }
      return profile.id;
    }

    const fallback = await this.prisma.profile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return fallback?.id ?? null;
  }

  async add(userId: string, movieId: number, profileId?: string) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    const existing = await this.prisma.myList.findFirst({
      where: { userId, profileId: resolvedProfileId, movieId },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.myList.create({
      data: { userId, profileId: resolvedProfileId, movieId },
    });
  }

  async remove(userId: string, movieId: number, profileId?: string) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    return this.prisma.myList.deleteMany({
      where: { userId, profileId: resolvedProfileId, movieId },
    });
  }

  async get(userId: string, profileId?: string) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    return this.prisma.myList.findMany({
      where: { userId, profileId: resolvedProfileId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
