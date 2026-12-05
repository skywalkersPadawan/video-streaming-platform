import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WatchHistoryService {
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

  async save(
    userId: string,
    movieId: number,
    progress: number,
    profileId?: string,
  ) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    const existing = await this.prisma.watchHistory.findFirst({
      where: { userId, profileId: resolvedProfileId, movieId },
    });

    if (existing) {
      return this.prisma.watchHistory.update({
        where: { id: existing.id },
        data: { progress },
      });
    }

    return this.prisma.watchHistory.create({
      data: { userId, profileId: resolvedProfileId, movieId, progress },
    });
  }

  async get(userId: string, movieId: number, profileId?: string) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    return this.prisma.watchHistory.findFirst({
      where: { userId, profileId: resolvedProfileId, movieId },
    });
  }

  async getAll(userId: string, profileId?: string) {
    const resolvedProfileId = await this.resolveProfileId(userId, profileId);

    return this.prisma.watchHistory.findMany({
      where: { userId, profileId: resolvedProfileId, progress: { gt: 0 } },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
