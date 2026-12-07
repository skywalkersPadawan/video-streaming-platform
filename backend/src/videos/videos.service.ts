import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VideosService {
  constructor(private prisma: PrismaService) {}

  async createVideo(data: {
    title: string;
    description: string;
    videoUrl: string;
    thumbnail: string;
  }) {
    return this.prisma.video.create({
      data,
    });
  }

  async getVideos(page = 1, limit = 10) {
    const safePage = Math.max(1, Number.isFinite(page) ? page : 1);
    const safeLimit = Math.min(
      100,
      Math.max(1, Number.isFinite(limit) ? limit : 10),
    );

    const videos = await this.prisma.video.findMany({
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
    });

    return videos.map((video) => ({
      ...video,
      streamUrl: video.videoUrl,
    }));
  }

  async countVideos() {
    return this.prisma.video.count();
  }

  async getVideoById(id: string) {
    const video = await this.prisma.video.findUnique({
      where: { id },
    });

    if (!video) {
      throw new NotFoundException(`Video ${id} not found`);
    }

    return {
      ...video,
      streamUrl: video.videoUrl,
    };
  }
}
